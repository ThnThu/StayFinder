/* CRUD phòng + tra cứu công khai (danh sách, chi tiết, thành phố, tiện nghi, dịch vụ). */
const express = require('express');
const { wrap, forbidden, conflict, invalid } = require('../lib/errors');
const v = require('../lib/validate');
const { authenticate, optionalAuth, requireRole } = require('../middleware/auth');
const { pool, roomById } = require('../services/common');
const { roomLinks, saveRoomLinks, searchRooms } = require('../services/rooms');

const router = express.Router();

// ---- READ ----
router.get('/rooms', optionalAuth, wrap(async (req, res) => res.json({ rooms: await searchRooms(req.query, req.user) })));

router.get('/rooms/cities', wrap(async (req, res) => {
  const [rows] = await pool.execute("SELECT DISTINCT thanh_pho FROM phong WHERE trang_thai_duyet='da_duyet' ORDER BY thanh_pho");
  res.json({ cities: rows.map(x => x.thanh_pho) });
}));
router.get('/tien-nghi', wrap(async (req, res) => {
  const [tien_nghi] = await pool.execute('SELECT * FROM tien_nghi ORDER BY ma_tien_nghi');
  res.json({ tien_nghi });
}));
router.get('/dich-vu', wrap(async (req, res) => {
  const [dich_vu] = await pool.execute('SELECT * FROM dich_vu ORDER BY ma_dich_vu');
  res.json({ dich_vu });
}));
// Khai báo /rooms/mine TRƯỚC /rooms/:id để không bị bắt nhầm tham số.
router.get('/rooms/mine', authenticate, requireRole('nha_cung_cap'), wrap(async (req, res) => {
  const [rooms] = await pool.execute('SELECT * FROM phong WHERE ma_nha_cung_cap=? ORDER BY ma_phong DESC', [req.user.ma_nguoi_dung]);
  res.json({ rooms });
}));

router.get('/rooms/:id', optionalAuth, wrap(async (req, res) => {
  const id = v.id(req.params.id, 'Mã phòng');
  const room = await roomById(id);
  const u = req.user;
  const canSee = room.trang_thai_duyet === 'da_duyet' || u?.vai_tro === 'quan_tri' ||
    (u?.vai_tro === 'nha_cung_cap' && u.ma_nguoi_dung === room.ma_nha_cung_cap);
  if (!canSee) throw forbidden('Không có quyền truy cập phòng này');
  const links = await roomLinks(pool, id);
  const [reviews] = await pool.execute(
    'SELECT g.*,u.ho_ten FROM danh_gia g JOIN dat_phong d USING(ma_dat_phong) JOIN nguoi_dung u ON u.ma_nguoi_dung=g.ma_nguoi_dung WHERE d.ma_phong=? AND g.an=0 ORDER BY g.ngay_tao DESC', [id]);
  const [dates] = await pool.execute(
    "SELECT ngay_nhan_phong,ngay_tra_phong FROM dat_phong WHERE ma_phong=? AND ngay_tra_phong>CURDATE() AND (trang_thai='da_xac_nhan' OR (trang_thai='cho_thanh_toan' AND han_giu_phong>NOW()))", [id]);
  const [[stats]] = await pool.execute(
    'SELECT AVG(g.xep_hang) diem_trung_binh,COUNT(g.ma_danh_gia) so_danh_gia FROM danh_gia g JOIN dat_phong d USING(ma_dat_phong) WHERE d.ma_phong=? AND g.an=0', [id]);
  const [owner] = await pool.execute('SELECT ma_nguoi_dung,ho_ten FROM nguoi_dung WHERE ma_nguoi_dung=?', [room.ma_nha_cung_cap]);
  res.json({ room: { ...room, ...stats, nha_cung_cap: owner[0], ...links, danh_gia: reviews, khoang_ngay_da_dat: dates } });
}));

// ---- CREATE ----
router.post('/rooms', authenticate, requireRole('nha_cung_cap'), wrap(async (req, res) => {
  const b = v.roomBody(req.body);
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [r] = await conn.execute(
      'INSERT INTO phong(ma_nha_cung_cap,ten_phong,loai_phong,thanh_pho,dia_chi,gia_phong,suc_chua,trang_thai,mo_ta,hinh_anh) VALUES(?,?,?,?,?,?,?,?,?,?)',
      [req.user.ma_nguoi_dung, b.ten_phong, b.loai_phong, b.thanh_pho, b.dia_chi, b.gia_phong, b.suc_chua, b.trang_thai || 'con_trong', b.mo_ta, b.hinh_anh]);
    await saveRoomLinks(conn, r.insertId, b.tien_nghi_ids, b.dich_vu_ids);
    await conn.commit();
    res.status(201).json({ room: await roomById(r.insertId) });
  } catch (e) { await conn.rollback(); throw e; } finally { conn.release(); }
}));

// ---- UPDATE ---- (sửa phòng đã duyệt sẽ quay lại trạng thái chờ duyệt)
router.put('/rooms/:id', authenticate, requireRole('nha_cung_cap'), wrap(async (req, res) => {
  const id = v.id(req.params.id, 'Mã phòng');
  const old = await roomById(id);
  if (old.ma_nha_cung_cap !== req.user.ma_nguoi_dung) throw forbidden('Không có quyền cập nhật phòng này');
  const b = v.roomBody(req.body);
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    await conn.execute(
      "UPDATE phong SET ten_phong=?,loai_phong=?,thanh_pho=?,dia_chi=?,gia_phong=?,suc_chua=?,trang_thai=?,trang_thai_duyet=IF(trang_thai_duyet='da_duyet','cho_duyet',trang_thai_duyet),mo_ta=?,hinh_anh=? WHERE ma_phong=?",
      [b.ten_phong, b.loai_phong, b.thanh_pho, b.dia_chi, b.gia_phong, b.suc_chua, b.trang_thai || old.trang_thai, b.mo_ta, b.hinh_anh, id]);
    await saveRoomLinks(conn, id, b.tien_nghi_ids, b.dich_vu_ids);
    await conn.commit();
    res.json({ room: await roomById(id) });
  } catch (e) { await conn.rollback(); throw e; } finally { conn.release(); }
}));

router.patch('/rooms/:id/trang-thai', authenticate, requireRole('nha_cung_cap', 'quan_tri'), wrap(async (req, res) => {
  const room = await roomById(v.id(req.params.id, 'Mã phòng'));
  if (req.user.vai_tro === 'nha_cung_cap' && room.ma_nha_cung_cap !== req.user.ma_nguoi_dung) throw forbidden('Không có quyền cập nhật phòng này');
  const trang_thai = v.oneOf(req.body?.trang_thai, v.TRANG_THAI_PHONG, 'Trạng thái phòng');
  await pool.execute('UPDATE phong SET trang_thai=? WHERE ma_phong=?', [trang_thai, room.ma_phong]);
  res.json({ room: await roomById(room.ma_phong) });
}));

// ---- DELETE ---- (phòng đã có lịch sử đặt thì không xóa)
router.delete('/rooms/:id', authenticate, requireRole('nha_cung_cap', 'quan_tri'), wrap(async (req, res) => {
  const id = v.id(req.params.id, 'Mã phòng');
  const room = await roomById(id);
  if (req.user.vai_tro === 'nha_cung_cap' && room.ma_nha_cung_cap !== req.user.ma_nguoi_dung) throw forbidden('Không có quyền xóa phòng này');
  const [[used]] = await pool.execute('SELECT COUNT(*) n FROM dat_phong WHERE ma_phong=?', [id]);
  if (used.n) throw conflict('Không thể xóa phòng đã có lịch sử đặt phòng');
  await pool.execute('DELETE FROM phong WHERE ma_phong=?', [id]);
  res.json({ message: 'Đã xóa phòng', ma_phong: id });
}));

module.exports = router;
