/* Khu vực quản trị + thống kê nhà cung cấp. */
const express = require('express');
const { wrap, invalid, missing, conflict } = require('../lib/errors');
const v = require('../lib/validate');
const { authenticate, requireRole } = require('../middleware/auth');
const { pool, publicUser, userById, roomById, normalizeBookings } = require('../services/common');
const { bookingRows } = require('../services/bookings');

const router = express.Router();
const admin = [authenticate, requireRole('quan_tri')];
const USER_COLS = 'ma_nguoi_dung,ho_ten,email,so_dien_thoai,ngay_sinh,gioi_tinh,vai_tro,bi_khoa,ngay_tao';

// ---------- Người dùng ----------
router.get('/admin/users', ...admin, wrap(async (req, res) => {
  const [users] = await pool.execute(`SELECT ${USER_COLS} FROM nguoi_dung ORDER BY ma_nguoi_dung`);
  res.json({ users });
}));
router.patch('/admin/users/:id/role', ...admin, wrap(async (req, res) => {
  const id = v.id(req.params.id, 'Mã người dùng');
  const vai_tro = v.oneOf(req.body?.vai_tro, v.VAI_TRO, 'Vai trò');
  if (id === req.user.ma_nguoi_dung) throw conflict('Không thể đổi vai trò của chính mình');
  await userById(id);
  await pool.execute('UPDATE nguoi_dung SET vai_tro=? WHERE ma_nguoi_dung=?', [vai_tro, id]);
  res.json({ user: publicUser(await userById(id)) });
}));
router.patch('/admin/users/:id/lock', ...admin, wrap(async (req, res) => {
  const id = v.id(req.params.id, 'Mã người dùng');
  const flag = req.body?.bi_khoa;
  if (![0, 1, true, false].includes(flag)) throw invalid('Giá trị bi_khoa không hợp lệ');
  if (id === req.user.ma_nguoi_dung) throw invalid('Không thể khóa chính mình');
  await userById(id);
  await pool.execute('UPDATE nguoi_dung SET bi_khoa=? WHERE ma_nguoi_dung=?', [flag ? 1 : 0, id]);
  res.json({ user: publicUser(await userById(id)) });
}));
router.delete('/admin/users/:id', ...admin, wrap(async (req, res) => {
  const id = v.id(req.params.id, 'Mã người dùng');
  if (id === req.user.ma_nguoi_dung) throw conflict('Không thể xóa tài khoản đang đăng nhập');
  try {
    const [r] = await pool.execute('DELETE FROM nguoi_dung WHERE ma_nguoi_dung=?', [id]);
    if (!r.affectedRows) throw missing('Không tìm thấy người dùng');
  } catch (e) {
    if (e.code === 'ER_ROW_IS_REFERENCED_2') throw conflict('Người dùng đang có dữ liệu đặt phòng liên quan, không thể xóa');
    throw e;
  }
  res.json({ message: 'Đã xóa người dùng' });
}));

// ---------- Phòng / đặt phòng / đánh giá ----------
router.get('/admin/rooms', ...admin, wrap(async (req, res) => {
  const [rooms] = await pool.execute('SELECT * FROM phong ORDER BY ma_phong');
  res.json({ rooms });
}));
router.patch('/admin/rooms/:id/duyet', ...admin, wrap(async (req, res) => {
  const id = v.id(req.params.id, 'Mã phòng');
  const status = v.oneOf(req.body?.trang_thai_duyet, v.TRANG_THAI_DUYET, 'Trạng thái duyệt');
  await roomById(id);
  await pool.execute('UPDATE phong SET trang_thai_duyet=? WHERE ma_phong=?', [status, id]);
  res.json({ room: await roomById(id) });
}));
router.get('/admin/bookings', ...admin, wrap(async (req, res) => {
  await normalizeBookings();
  res.json({ bookings: await bookingRows('') });
}));
router.get('/admin/reviews', ...admin, wrap(async (req, res) => {
  const where = [], values = [];
  if (req.query.ma_phong) { where.push('d.ma_phong=?'); values.push(v.id(req.query.ma_phong, 'Mã phòng')); }
  if (req.query.ma_nguoi_dung) { where.push('g.ma_nguoi_dung=?'); values.push(v.id(req.query.ma_nguoi_dung, 'Mã người dùng')); }
  if (req.query.an !== undefined) { where.push('g.an=?'); values.push(v.oneOf(req.query.an, ['0', '1'], 'Tham số lọc') === '1' ? 1 : 0); }
  const [reviews] = await pool.execute(
    `SELECT g.*,d.ma_phong,p.ten_phong,u.ho_ten FROM danh_gia g JOIN dat_phong d USING(ma_dat_phong) JOIN phong p ON p.ma_phong=d.ma_phong JOIN nguoi_dung u ON u.ma_nguoi_dung=g.ma_nguoi_dung
      ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY g.ngay_tao DESC`, values);
  res.json({ reviews });
}));
router.patch('/admin/reviews/:id/an', ...admin, wrap(async (req, res) => {
  const id = v.id(req.params.id, 'Mã đánh giá');
  const flag = req.body?.an;
  if (![0, 1, true, false].includes(flag)) throw invalid('Giá trị an không hợp lệ');
  const [r] = await pool.execute('UPDATE danh_gia SET an=? WHERE ma_danh_gia=?', [flag ? 1 : 0, id]);
  if (!r.affectedRows) throw missing('Không tìm thấy đánh giá');
  const [[review]] = await pool.execute('SELECT * FROM danh_gia WHERE ma_danh_gia=?', [id]);
  res.json({ review });
}));

// ---------- CRUD danh mục: tiện nghi, dịch vụ ----------
// Tên bảng/cột lấy từ cấu hình cố định này (không lấy từ URL) nên an toàn khi ghép vào câu SQL.
const CATALOGS = {
  'tien-nghi': {
    table: 'tien_nghi', pk: 'ma_tien_nghi', cols: 'ten_tien_nghi,mo_ta',
    parse: b => [v.text(b.ten_tien_nghi, 'Tên tiện nghi', 80), v.optText(b.mo_ta, 'Mô tả', 255)],
    set: 'ten_tien_nghi=?,mo_ta=?', marks: '?,?',
  },
  'dich-vu': {
    table: 'dich_vu', pk: 'ma_dich_vu', cols: 'ten_dich_vu,gia',
    parse: b => [v.text(b.ten_dich_vu, 'Tên dịch vụ', 80), v.money(b.gia ?? 0, 'Giá dịch vụ', { min: 0, max: 1e9 })],
    set: 'ten_dich_vu=?,gia=?', marks: '?,?',
  },
};
const dup = e => { if (e.code === 'ER_DUP_ENTRY') throw conflict('Tên này đã tồn tại'); throw e; };
for (const [path, c] of Object.entries(CATALOGS)) {
  router.get(`/admin/${path}`, ...admin, wrap(async (req, res) => {
    const [items] = await pool.execute(`SELECT * FROM ${c.table} ORDER BY ${c.pk}`);
    res.json({ items });
  }));
  router.post(`/admin/${path}`, ...admin, wrap(async (req, res) => {
    const vals = c.parse(req.body || {});
    try {
      const [r] = await pool.execute(`INSERT INTO ${c.table}(${c.cols}) VALUES(${c.marks})`, vals);
      const [[item]] = await pool.execute(`SELECT * FROM ${c.table} WHERE ${c.pk}=?`, [r.insertId]);
      res.status(201).json({ item });
    } catch (e) { dup(e); }
  }));
  router.put(`/admin/${path}/:id`, ...admin, wrap(async (req, res) => {
    const id = v.id(req.params.id);
    const vals = c.parse(req.body || {});
    try {
      const [r] = await pool.execute(`UPDATE ${c.table} SET ${c.set} WHERE ${c.pk}=?`, [...vals, id]);
      if (!r.affectedRows) throw missing();
    } catch (e) { if (e.status) throw e; dup(e); }
    const [[item]] = await pool.execute(`SELECT * FROM ${c.table} WHERE ${c.pk}=?`, [id]);
    res.json({ item });
  }));
  router.delete(`/admin/${path}/:id`, ...admin, wrap(async (req, res) => {
    const [r] = await pool.execute(`DELETE FROM ${c.table} WHERE ${c.pk}=?`, [v.id(req.params.id)]);
    if (!r.affectedRows) throw missing();
    res.json({ message: 'Đã xóa' });
  }));
}

// ---------- Thống kê ----------
router.get('/admin/statistics', ...admin, wrap(async (req, res) => {
  await normalizeBookings();
  const count = async t => (await pool.execute(`SELECT COUNT(*) total FROM ${t}`))[0][0];
  const [[revenue]] = await pool.execute("SELECT COALESCE(SUM(so_tien-so_tien_hoan),0) total FROM thanh_toan WHERE trang_thai IN ('da_thanh_toan','da_hoan_tien')");
  res.json({ users: await count('nguoi_dung'), rooms: await count('phong'), bookings: await count('dat_phong'), revenue });
}));

router.get('/provider/statistics', authenticate, requireRole('nha_cung_cap'), wrap(async (req, res) => {
  await normalizeBookings();
  const { from, to } = req.query;
  if ((from && !v.isDate(from)) || (to && !v.isDate(to)) || (from && to && from > to)) throw invalid('Tham số thống kê không hợp lệ');
  const values = [req.user.ma_nguoi_dung];
  let range = '';
  if (from) { range += ' AND DATE(t.ngay_thanh_toan)>=?'; values.push(from); }
  if (to) { range += ' AND DATE(t.ngay_thanh_toan)<=?'; values.push(to); }
  const [[rooms]] = await pool.execute('SELECT COUNT(*) n FROM phong WHERE ma_nha_cung_cap=?', [req.user.ma_nguoi_dung]);
  const [[bookings]] = await pool.execute('SELECT COUNT(*) n FROM dat_phong d JOIN phong p USING(ma_phong) WHERE p.ma_nha_cung_cap=?', [req.user.ma_nguoi_dung]);
  const [months] = await pool.execute(
    `SELECT DATE_FORMAT(t.ngay_thanh_toan,'%Y-%m') thang, SUM(t.so_tien) doanh_thu
       FROM thanh_toan t JOIN dat_phong d USING(ma_dat_phong) JOIN phong p USING(ma_phong)
      WHERE p.ma_nha_cung_cap=? AND t.trang_thai='da_thanh_toan'${range} GROUP BY thang ORDER BY thang`, values);
  res.json({ statistics: { so_phong: rooms.n, tong_luot_dat: bookings.n, doanh_thu_da_thanh_toan_theo_thang: months.map(m => ({ thang: m.thang, doanh_thu: Number(m.doanh_thu) })) } });
}));

module.exports = router;
