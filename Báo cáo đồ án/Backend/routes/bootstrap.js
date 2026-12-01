/* GET /api/bootstrap: gói dữ liệu ban đầu cho frontend, lọc theo quyền của phiên đăng nhập. */
const express = require('express');
const { wrap } = require('../lib/errors');
const { optionalAuth } = require('../middleware/auth');
const { pool, publicUser, userById, normalizeBookings, placeholders } = require('../services/common');
const { searchRooms } = require('../services/rooms');
const { bookingRows } = require('../services/bookings');

const router = express.Router();

async function visibleUsers(user) {
  if (user?.vai_tro === 'quan_tri') {
    const [r] = await pool.execute('SELECT ma_nguoi_dung,ho_ten,email,so_dien_thoai,ngay_sinh,gioi_tinh,vai_tro,bi_khoa,ngay_tao FROM nguoi_dung ORDER BY ma_nguoi_dung');
    return r;
  }
  // Người khác chỉ thấy tên/vai trò của chủ phòng, người đánh giá và (với nhà cung cấp) khách đã đặt phòng của mình.
  const [users] = await pool.execute(
    `SELECT DISTINCT u.ma_nguoi_dung,u.ho_ten,u.vai_tro FROM nguoi_dung u WHERE
       u.ma_nguoi_dung IN (SELECT ma_nha_cung_cap FROM phong WHERE trang_thai_duyet='da_duyet') OR
       u.ma_nguoi_dung IN (SELECT g.ma_nguoi_dung FROM danh_gia g JOIN dat_phong d USING(ma_dat_phong) JOIN phong p USING(ma_phong) WHERE g.an=0 AND p.trang_thai_duyet='da_duyet') OR
       u.ma_nguoi_dung IN (SELECT d.ma_nguoi_dung FROM dat_phong d JOIN phong p USING(ma_phong) WHERE p.ma_nha_cung_cap=? AND d.trang_thai IN ('da_xac_nhan','hoan_tat'))`,
    [user?.vai_tro === 'nha_cung_cap' ? user.ma_nguoi_dung : 0]);
  if (user) {
    const me = await userById(user.ma_nguoi_dung);
    if (!users.some(u => u.ma_nguoi_dung === me.ma_nguoi_dung)) users.push(publicUser(me));
  }
  return users;
}

async function visibleBookings(user) {
  if (user?.vai_tro === 'quan_tri') return bookingRows('');
  if (user?.vai_tro === 'khach') return bookingRows('WHERE d.ma_nguoi_dung=?', [user.ma_nguoi_dung]);
  if (user?.vai_tro === 'nha_cung_cap')
    return bookingRows("JOIN phong owned ON owned.ma_phong=d.ma_phong WHERE owned.ma_nha_cung_cap=? AND d.trang_thai IN ('da_xac_nhan','hoan_tat')", [user.ma_nguoi_dung]);
  return [];
}

router.get('/bootstrap', optionalAuth, wrap(async (req, res) => {
  await normalizeBookings();
  const rooms = await searchRooms({}, req.user);
  const [users, bookings, [[tien_nghi], [dich_vu]]] = await Promise.all([
    visibleUsers(req.user), visibleBookings(req.user),
    Promise.all([pool.execute('SELECT * FROM tien_nghi ORDER BY ma_tien_nghi'), pool.execute('SELECT * FROM dich_vu ORDER BY ma_dich_vu')]),
  ]);
  const roomIds = rooms.map(r => r.ma_phong);
  let phong_tien_nghi = [], phong_dich_vu = [], danh_gia = [], blocked = [];
  if (roomIds.length) {
    const q = placeholders(roomIds);
    [[phong_tien_nghi], [phong_dich_vu], [danh_gia], [blocked]] = await Promise.all([
      pool.execute(`SELECT * FROM phong_tien_nghi WHERE ma_phong IN (${q})`, roomIds),
      pool.execute(`SELECT * FROM phong_dich_vu WHERE ma_phong IN (${q})`, roomIds),
      pool.execute(`SELECT g.*,u.ho_ten,d.ma_phong FROM danh_gia g JOIN dat_phong d USING(ma_dat_phong) JOIN nguoi_dung u ON u.ma_nguoi_dung=g.ma_nguoi_dung WHERE g.an=0 AND d.ma_phong IN (${q})`, roomIds),
      pool.execute(`SELECT ma_phong,ngay_nhan_phong,ngay_tra_phong FROM dat_phong WHERE ma_phong IN (${q}) AND ngay_tra_phong>CURDATE() AND (trang_thai='da_xac_nhan' OR (trang_thai='cho_thanh_toan' AND han_giu_phong>NOW()))`, roomIds),
    ]);
  }
  res.json({ data: {
    nguoi_dung: users, phong: rooms,
    dat_phong: bookings.map(({ phong, thanh_toan, da_danh_gia, ten_khach, ...b }) => b),
    thanh_toan: bookings.map(b => b.thanh_toan).filter(Boolean),
    danh_gia, tien_nghi, phong_tien_nghi, dich_vu, phong_dich_vu, blocked,
    me: req.user ? publicUser(await userById(req.user.ma_nguoi_dung)) : null,
  } });
}));

module.exports = router;
