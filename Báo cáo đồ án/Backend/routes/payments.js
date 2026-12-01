/* Cổng thanh toán GIẢ LẬP: tạo phiên -> xác nhận bằng thẻ thử + OTP -> hủy phiên.
 * Mọi số tiền đều lấy từ CSDL; giao dịch thất bại không ghi đè trạng thái đơn/thanh toán. */
const express = require('express');
const { wrap, invalid, missing, forbidden, conflict } = require('../lib/errors');
const v = require('../lib/validate');
const { authenticate, requireRole } = require('../middleware/auth');
const { pool, normalizeBookings } = require('../services/common');
const { rateLimit } = require('../lib/security');
const pay = require('../lib/payment');

const router = express.Router();
const limiter = rateLimit({ windowMs: 60 * 1000, max: 30, message: 'Bạn thao tác quá nhanh, vui lòng thử lại sau' });
const withStatus = (status, message, extra = {}) => Object.assign(new Error(message), { status, ...extra });

/** Đọc và kiểm tra phiên: chữ ký đúng, đúng chủ phiên, còn hạn (trừ khi khách hủy phiên). */
function readSession(token, user, allowExpired = false) {
  const p = pay.verifySession(token);
  if (!p) throw invalid('Phiên thanh toán không hợp lệ');
  if (p.u !== user.ma_nguoi_dung) throw forbidden('Phiên thanh toán không thuộc về bạn');
  if (!allowExpired && p.e <= Date.now()) throw conflict('Phiên thanh toán đã hết hạn, vui lòng tạo giao dịch mới');
  return p;
}

// POST /api/payments/checkout -- tạo phiên và trả thông tin đơn để dựng giao diện thanh toán
router.post('/payments/checkout', limiter, authenticate, requireRole('khach'), wrap(async (req, res) => {
  const id = v.id(req.body?.ma_dat_phong, 'Mã đơn');
  await normalizeBookings();
  const [[row]] = await pool.execute(
    `SELECT d.ma_dat_phong, d.ma_nguoi_dung, d.ngay_nhan_phong, d.ngay_tra_phong, d.so_khach,
            d.trang_thai, p.ten_phong, t.so_tien, t.phuong_thuc, t.trang_thai AS tt_thanh_toan,
            TIMESTAMPDIFF(DAY, d.ngay_nhan_phong, d.ngay_tra_phong) AS so_dem,
            TIMESTAMPDIFF(SECOND, NOW(), d.han_giu_phong) AS giay_con_lai
     FROM dat_phong d JOIN phong p ON p.ma_phong = d.ma_phong
     JOIN thanh_toan t ON t.ma_dat_phong = d.ma_dat_phong
     WHERE d.ma_dat_phong = ?`, [id]);
  if (!row) throw missing('Không tìm thấy đơn đặt phòng');
  if (row.ma_nguoi_dung !== req.user.ma_nguoi_dung) throw forbidden('Không có quyền thanh toán đơn này');
  if (row.trang_thai === 'het_han') throw conflict('Đơn đặt phòng đã hết hạn giữ chỗ');
  if (row.trang_thai !== 'cho_thanh_toan' || row.tt_thanh_toan !== 'chua_thanh_toan') {
    throw invalid('Không thể thanh toán đơn ở trạng thái hiện tại');
  }
  const conLai = Number(row.giay_con_lai);
  if (!(conLai > 0)) throw conflict('Đơn đặt phòng đã hết hạn giữ chỗ');

  const het = Date.now() + Math.min(pay.SESSION_MS, conLai * 1000); // phiên không dài hơn hạn giữ phòng
  const ma_giao_dich = pay.newTxnCode();
  const session = pay.signSession({ b: id, u: req.user.ma_nguoi_dung, a: Number(row.so_tien), t: ma_giao_dich, e: het });
  res.status(201).json({
    session, ma_giao_dich, ma_dat_phong: id,
    so_tien: Number(row.so_tien), phuong_thuc: row.phuong_thuc,
    ten_phong: row.ten_phong,
    ngay_nhan_phong: String(row.ngay_nhan_phong).slice(0, 10),
    ngay_tra_phong: String(row.ngay_tra_phong).slice(0, 10),
    so_dem: Number(row.so_dem), so_khach: Number(row.so_khach),
    het_han_luc: new Date(het).toISOString(),
    the_thu: pay.TEST_CARDS, otp_thu: pay.OTP,
  });
}));

// POST /api/payments/confirm -- khách nhập thẻ thử + OTP thử; chỉ thành công mới ghi CSDL
router.post('/payments/confirm', limiter, authenticate, requireRole('khach'), wrap(async (req, res) => {
  const b = req.body || {};
  const p = readSession(b.session, req.user);
  const so_the = v.text(b.so_the, 'Số thẻ thử', 30);
  const otp = v.text(b.otp, 'Mã OTP thử', 10);
  // Phương thức chỉ được chọn trong danh sách có sẵn; QR là cách hiển thị của "chuyển khoản".
  const method = b.phuong_thuc === undefined ? null : v.oneOf(b.phuong_thuc, v.PHUONG_THUC, 'Phương thức thanh toán');
  if (pay.isLocked(p.t)) {
    throw withStatus(429, 'Phiên thanh toán đã bị khóa do nhập sai quá 3 lần. Hãy quay lại và tạo giao dịch mới.');
  }

  const verdict = pay.judge(so_the, otp);
  if (!verdict.ok) {
    const left = pay.recordFail(p.t, p.e);
    const tail = left > 0 ? ` Còn ${left} lần thử.` : ' Phiên này đã bị khóa, hãy tạo giao dịch mới.';
    throw withStatus(402, `Giao dịch thất bại (mã ${verdict.ma}): ${verdict.msg}.${tail}`, { ma_phan_hoi: verdict.ma });
  }

  const conn = await pool.getConnection();
  let expired = false;
  try {
    await conn.beginTransaction();
    const [[bk]] = await conn.execute(
      'SELECT *, (han_giu_phong IS NOT NULL AND han_giu_phong <= NOW()) AS qua_han FROM dat_phong WHERE ma_dat_phong=? FOR UPDATE', [p.b]);
    if (!bk) throw missing('Không tìm thấy đơn đặt phòng');
    if (bk.ma_nguoi_dung !== req.user.ma_nguoi_dung) throw forbidden('Không có quyền thanh toán đơn này');
    const [[tt]] = await conn.execute('SELECT * FROM thanh_toan WHERE ma_dat_phong=? FOR UPDATE', [p.b]);
    if (!tt) throw missing('Không tìm thấy khoản thanh toán');

    if (tt.trang_thai === 'da_thanh_toan' && tt.ma_giao_dich === p.t) {
      await conn.commit(); // gửi lặp cùng phiên: trả kết quả cũ, không ghi thêm
    } else if (bk.trang_thai === 'cho_thanh_toan' && bk.qua_han) {
      await conn.execute("UPDATE dat_phong SET trang_thai='het_han' WHERE ma_dat_phong=?", [p.b]);
      await conn.commit(); expired = true;
    } else {
      if (bk.trang_thai !== 'cho_thanh_toan' || tt.trang_thai !== 'chua_thanh_toan') {
        throw invalid('Không thể thanh toán đơn ở trạng thái hiện tại');
      }
      // Không tin số tiền từ trình duyệt: đối chiếu số tiền trong phiên đã ký với CSDL.
      if (Number(tt.so_tien) !== p.a) throw invalid('Số tiền thanh toán không khớp với đơn hàng');
      await conn.execute("UPDATE dat_phong SET trang_thai='da_xac_nhan', han_giu_phong=NULL WHERE ma_dat_phong=?", [p.b]);
      await conn.execute(
        "UPDATE thanh_toan SET trang_thai='da_thanh_toan', ngay_thanh_toan=NOW(), ma_giao_dich=?, phuong_thuc=COALESCE(?,phuong_thuc) WHERE ma_dat_phong=?",
        [p.t, method, p.b]);
      await conn.commit();
    }
  } catch (e) { await conn.rollback().catch(() => {}); throw e; } finally { conn.release(); }
  if (expired) throw conflict('Đơn đặt phòng đã hết hạn giữ chỗ');

  pay.clearAttempts(p.t);
  const [[booking]] = await pool.execute('SELECT * FROM dat_phong WHERE ma_dat_phong=?', [p.b]);
  const [[payment]] = await pool.execute('SELECT * FROM thanh_toan WHERE ma_dat_phong=?', [p.b]);
  res.json({ ma_phan_hoi: '00', thong_bao: verdict.msg, booking, payment });
}));

// POST /api/payments/cancel -- khách hủy tại cổng: đơn vẫn chờ thanh toán đến hết hạn giữ phòng
router.post('/payments/cancel', limiter, authenticate, requireRole('khach'), wrap(async (req, res) => {
  const p = readSession(req.body?.session, req.user, true);
  pay.clearAttempts(p.t);
  res.json({ ma_phan_hoi: '24', thong_bao: 'Bạn đã hủy giao dịch. Đơn vẫn được giữ chỗ đến hết hạn giữ phòng.' });
}));

module.exports = router;
