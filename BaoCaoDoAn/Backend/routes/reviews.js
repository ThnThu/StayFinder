/* Đánh giá: chỉ chủ đơn đã hoàn tất mới được đánh giá, mỗi đơn một đánh giá. */
const express = require('express');
const { wrap, invalid, forbidden, conflict } = require('../lib/errors');
const v = require('../lib/validate');
const { authenticate, requireRole } = require('../middleware/auth');
const { pool, normalizeBookings } = require('../services/common');

const router = express.Router();

router.post('/reviews', authenticate, requireRole('khach'), wrap(async (req, res) => {
  const b = req.body || {};
  const ma_dat_phong = v.id(b.ma_dat_phong, 'Mã đơn');
  const xep_hang = Number(b.xep_hang);
  if (!Number.isInteger(xep_hang) || xep_hang < 1 || xep_hang > 5) throw invalid('Xếp hạng phải từ 1 đến 5');
  const binh_luan = v.optText(b.binh_luan, 'Bình luận', 2000) ?? '';
  await normalizeBookings();
  const [[order]] = await pool.execute("SELECT * FROM dat_phong WHERE ma_dat_phong=? AND ma_nguoi_dung=? AND trang_thai='hoan_tat'", [ma_dat_phong, req.user.ma_nguoi_dung]);
  if (!order) throw forbidden('Chỉ chủ đơn đã hoàn tất mới được đánh giá');
  try {
    const [r] = await pool.execute('INSERT INTO danh_gia(ma_nguoi_dung,ma_dat_phong,xep_hang,binh_luan) VALUES(?,?,?,?)', [req.user.ma_nguoi_dung, ma_dat_phong, xep_hang, binh_luan]);
    const [[review]] = await pool.execute('SELECT * FROM danh_gia WHERE ma_danh_gia=?', [r.insertId]);
    res.status(201).json({ review });
  } catch (e) {
    if (e.code === 'ER_DUP_ENTRY') throw conflict('Bạn đã đánh giá lượt đặt này');
    throw e;
  }
}));

router.get('/reviews', wrap(async (req, res) => {
  if (!req.query.ma_phong) throw invalid('Thiếu mã phòng');
  const [reviews] = await pool.execute(
    'SELECT g.*,u.ho_ten FROM danh_gia g JOIN dat_phong d USING(ma_dat_phong) JOIN nguoi_dung u ON u.ma_nguoi_dung=g.ma_nguoi_dung WHERE d.ma_phong=? AND g.an=0 ORDER BY g.ngay_tao DESC',
    [v.id(req.query.ma_phong, 'Mã phòng')]);
  res.json({ reviews });
}));

module.exports = router;
