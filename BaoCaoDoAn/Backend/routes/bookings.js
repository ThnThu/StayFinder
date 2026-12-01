/* Đặt phòng -> thanh toán mô phỏng -> hủy/hoàn tiền. Các thao tác ghi dùng transaction + khóa dòng (FOR UPDATE). */
const express = require('express');
const { wrap, invalid, missing, forbidden, conflict } = require('../lib/errors');
const v = require('../lib/validate');
const { authenticate, requireRole } = require('../middleware/auth');
const { pool, BLOCKING, normalizeBookings } = require('../services/common');
const { bookingRows } = require('../services/bookings');
const payGateway = require('../lib/payment');

const router = express.Router();
const dayMs = 86400000;

// POST /api/bookings -- tạo đơn, giữ phòng 30 phút
router.post('/bookings', authenticate, requireRole('khach'), wrap(async (req, res) => {
  const b = req.body || {};
  const ma_phong = v.id(b.ma_phong, 'Mã phòng');
  if (!v.isDate(b.ngay_nhan_phong) || !v.isDate(b.ngay_tra_phong)) throw invalid('Ngày đặt phòng không đúng định dạng YYYY-MM-DD');
  if (b.ngay_tra_phong <= b.ngay_nhan_phong) throw invalid('Ngày trả phòng phải sau ngày nhận phòng');
  if (b.ngay_nhan_phong < new Date().toISOString().slice(0, 10)) throw invalid('Ngày nhận phòng không được ở quá khứ');
  const so_khach = v.id(b.so_khach, 'Số khách');
  const phuong_thuc = v.oneOf(b.phuong_thuc, v.PHUONG_THUC, 'Phương thức thanh toán');

  await normalizeBookings();
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [rooms] = await conn.execute('SELECT * FROM phong WHERE ma_phong=? FOR UPDATE', [ma_phong]); // khóa dòng chống đặt trùng đồng thời
    const room = rooms[0];
    if (!room) throw missing('Không tìm thấy phòng');
    if (room.trang_thai_duyet !== 'da_duyet' || room.trang_thai !== 'con_trong') throw conflict('Phòng không khả dụng trong khoảng thời gian đã chọn');
    if (so_khach > room.suc_chua) throw invalid('Số khách vượt quá sức chứa của phòng');
    const [busy] = await conn.execute(
      `SELECT d.ma_dat_phong FROM dat_phong d WHERE d.ma_phong=? AND ${BLOCKING} AND d.ngay_nhan_phong<? AND d.ngay_tra_phong>? LIMIT 1`,
      [room.ma_phong, b.ngay_tra_phong, b.ngay_nhan_phong]);
    if (busy.length) throw conflict('Phòng không khả dụng trong khoảng thời gian đã chọn');
    const nights = Math.round((Date.parse(`${b.ngay_tra_phong}T00:00:00Z`) - Date.parse(`${b.ngay_nhan_phong}T00:00:00Z`)) / dayMs);
    const [r] = await conn.execute(
      "INSERT INTO dat_phong(ma_nguoi_dung,ma_phong,ngay_nhan_phong,ngay_tra_phong,so_khach,trang_thai,han_giu_phong) VALUES(?,?,?,?,?,'cho_thanh_toan',DATE_ADD(NOW(),INTERVAL 30 MINUTE))",
      [req.user.ma_nguoi_dung, room.ma_phong, b.ngay_nhan_phong, b.ngay_tra_phong, so_khach]);
    const [pay] = await conn.execute(
      "INSERT INTO thanh_toan(ma_dat_phong,so_tien,so_tien_hoan,phuong_thuc,trang_thai) VALUES(?,?,0,?,'chua_thanh_toan')",
      [r.insertId, Number(room.gia_phong) * nights, phuong_thuc]);
    await conn.commit();
    const [[booking]] = await conn.execute('SELECT * FROM dat_phong WHERE ma_dat_phong=?', [r.insertId]);
    const [[payment]] = await conn.execute('SELECT * FROM thanh_toan WHERE ma_thanh_toan=?', [pay.insertId]);
    res.status(201).json({ booking, payment });
  } catch (e) { await conn.rollback().catch(() => {}); throw e; } finally { conn.release(); }
}));

router.get('/bookings/me', authenticate, requireRole('khach'), wrap(async (req, res) => {
  await normalizeBookings();
  res.json({ bookings: await bookingRows('WHERE d.ma_nguoi_dung=?', [req.user.ma_nguoi_dung]) });
}));

// Nhà cung cấp chỉ đọc các đơn đã xác nhận / hoàn tất của phòng mình
router.get('/bookings/provider', authenticate, requireRole('nha_cung_cap'), wrap(async (req, res) => {
  await normalizeBookings();
  const values = [req.user.ma_nguoi_dung];
  let where = "JOIN phong owned ON owned.ma_phong=d.ma_phong WHERE owned.ma_nha_cung_cap=? AND d.trang_thai IN ('da_xac_nhan','hoan_tat')";
  if (req.query.ma_phong) { where += ' AND d.ma_phong=?'; values.push(v.id(req.query.ma_phong, 'Mã phòng')); }
  if (req.query.trang_thai) { where += ' AND d.trang_thai=?'; values.push(v.oneOf(req.query.trang_thai, ['da_xac_nhan', 'hoan_tat'], 'Tham số lọc')); }
  res.json({ bookings: await bookingRows(where, values) });
}));

// POST /api/bookings/:id/pay -- API thanh toán gốc, vẫn hoạt động; hỗ trợ thêm kết quả thất bại để thử lại.
// Giao diện mới dùng cổng /api/payments/*, endpoint này giữ lại cho tương thích và cho kiểm thử nhanh.
router.post('/bookings/:id/pay', authenticate, requireRole('khach'), wrap(async (req, res) => {
  const id = v.id(req.params.id, 'Mã đơn');
  const method = req.body?.phuong_thuc === undefined ? null : v.oneOf(req.body.phuong_thuc, v.PHUONG_THUC, 'Phương thức thanh toán');
  const ketQua = req.body?.ket_qua === undefined ? 'thanh_cong'
    : v.oneOf(req.body.ket_qua, ['thanh_cong', 'that_bai'], 'Kết quả thanh toán mô phỏng');
  const conn = await pool.getConnection();
  let expired = false, failed = null, ma_giao_dich = null;
  try {
    await conn.beginTransaction();
    const [[b]] = await conn.execute('SELECT * FROM dat_phong WHERE ma_dat_phong=? FOR UPDATE', [id]);
    if (!b) throw missing('Không tìm thấy đơn đặt phòng');
    if (b.ma_nguoi_dung !== req.user.ma_nguoi_dung) throw forbidden('Không có quyền thanh toán đơn này');
    const [[paymentRow]] = await conn.execute('SELECT * FROM thanh_toan WHERE ma_dat_phong=? FOR UPDATE', [id]);
    if (!paymentRow) throw missing('Không tìm thấy khoản thanh toán');
    if (b.trang_thai === 'cho_thanh_toan' && b.han_giu_phong && new Date(b.han_giu_phong) <= new Date()) {
      await conn.execute("UPDATE dat_phong SET trang_thai='het_han' WHERE ma_dat_phong=?", [id]);
      await conn.commit(); expired = true;
    } else {
      if (b.trang_thai !== 'cho_thanh_toan' || paymentRow.trang_thai !== 'chua_thanh_toan') {
        throw invalid('Không thể thanh toán đơn ở trạng thái hiện tại');
      }
      if (ketQua === 'that_bai') {
        const [[bk]] = await conn.execute('SELECT * FROM dat_phong WHERE ma_dat_phong=?', [id]);
        const [[pt]] = await conn.execute('SELECT * FROM thanh_toan WHERE ma_dat_phong=?', [id]);
        failed = { booking: bk, payment: pt };
        await conn.rollback().catch(() => {}); // thất bại: không ghi bất cứ thay đổi nào
      } else {
        ma_giao_dich = payGateway.newTxnCode();
        await conn.execute("UPDATE dat_phong SET trang_thai='da_xac_nhan',han_giu_phong=NULL WHERE ma_dat_phong=?", [id]);
        await conn.execute(
          "UPDATE thanh_toan SET trang_thai='da_thanh_toan', ngay_thanh_toan=NOW(), ma_giao_dich=?, phuong_thuc=COALESCE(?,phuong_thuc) WHERE ma_dat_phong=?",
          [ma_giao_dich, method, id]);
        await conn.commit();
      }
    }
  } catch (e) { await conn.rollback().catch(() => {}); throw e; } finally { conn.release(); }
  if (expired) throw conflict('Đơn đặt phòng đã hết hạn giữ chỗ');
  if (failed) return res.json({
    thanh_cong: false,
    ly_do: 'Giao dịch bị từ chối bởi cổng thanh toán giả lập (mã SF-DEMO-402). Đơn vẫn ở trạng thái chờ thanh toán, bạn có thể thử lại.',
    ...failed,
  });
  const [[booking]] = await pool.execute('SELECT * FROM dat_phong WHERE ma_dat_phong=?', [id]);
  const [[payment]] = await pool.execute('SELECT * FROM thanh_toan WHERE ma_dat_phong=?', [id]);
  res.json({ thanh_cong: true, thong_bao: 'Thanh toán mô phỏng thành công', ma_giao_dich, booking, payment });
}));

// POST /api/bookings/:id/cancel -- khách hủy (theo chính sách hoàn tiền) hoặc quản trị hủy (hoàn 100%)
router.post('/bookings/:id/cancel', authenticate, requireRole('khach', 'quan_tri'), wrap(async (req, res) => {
  const id = v.id(req.params.id, 'Mã đơn');
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [[booking]] = await conn.execute('SELECT * FROM dat_phong WHERE ma_dat_phong=? FOR UPDATE', [id]);
    if (!booking) throw missing('Không tìm thấy đơn đặt phòng');
    if (req.user.vai_tro === 'khach' && booking.ma_nguoi_dung !== req.user.ma_nguoi_dung) throw forbidden('Không có quyền hủy đơn này');
    if (!['cho_thanh_toan', 'da_xac_nhan'].includes(booking.trang_thai)) throw invalid('Không thể hủy đơn ở trạng thái hiện tại');
    const [[payment]] = await conn.execute('SELECT * FROM thanh_toan WHERE ma_dat_phong=? FOR UPDATE', [id]);
    let refund = null;
    if (booking.trang_thai === 'da_xac_nhan' && req.user.vai_tro !== 'quan_tri') {
      const hours = (new Date(`${String(booking.ngay_nhan_phong).slice(0, 10)}T14:00:00`) - Date.now()) / 3600000;
      if (hours < 24) throw conflict('Chỉ được hủy đơn đã xác nhận khi còn ít nhất 24 giờ trước thời điểm check-in (14:00)');
      if (payment?.trang_thai === 'da_thanh_toan') refund = hours > 48 ? Number(payment.so_tien) : Number(payment.so_tien) * 0.5;
    } else if (booking.trang_thai === 'da_xac_nhan' && payment?.trang_thai === 'da_thanh_toan') {
      refund = Number(payment.so_tien);
    }
    const reason = v.optText(req.body?.ly_do_huy, 'Lý do hủy', 255);
    await conn.execute("UPDATE dat_phong SET trang_thai='da_huy',ly_do_huy=?,han_giu_phong=NULL WHERE ma_dat_phong=?", [reason, id]);
    if (refund !== null) await conn.execute("UPDATE thanh_toan SET so_tien_hoan=?,trang_thai='da_hoan_tien' WHERE ma_dat_phong=?", [refund, id]);
    await conn.commit();
    const [[b2]] = await pool.execute('SELECT * FROM dat_phong WHERE ma_dat_phong=?', [id]);
    const [[p2]] = await pool.execute('SELECT * FROM thanh_toan WHERE ma_dat_phong=?', [id]);
    res.json({ booking: b2, payment: p2 });
  } catch (e) { await conn.rollback().catch(() => {}); throw e; } finally { conn.release(); }
}));

module.exports = router;
