/* Đăng ký, đăng nhập, hồ sơ cá nhân. */
const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { wrap, invalid, forbidden, conflict, unauth } = require('../lib/errors');
const v = require('../lib/validate');
const { authenticate } = require('../middleware/auth');
const { pool, publicUser, userById } = require('../services/common');
const { rateLimit } = require('../lib/security');

const router = express.Router();
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 30, message: 'Quá nhiều lần thử, vui lòng đợi 15 phút' });
const sign = user => jwt.sign({ ma_nguoi_dung: user.ma_nguoi_dung }, process.env.JWT_SECRET, { expiresIn: '8h' });

// POST /api/auth/register -- xác thực dữ liệu -> băm mật khẩu -> INSERT (prepared) -> trả JWT
router.post('/register', authLimiter, wrap(async (req, res) => {
  const b = req.body || {};
  const ho_ten = v.text(b.ho_ten, 'Họ tên', 100);
  const email = v.email(b.email);
  const mat_khau = v.password(b.mat_khau);
  const so_dien_thoai = v.phone(b.so_dien_thoai);
  const ngay_sinh = v.optDate(b.ngay_sinh, 'Ngày sinh');
  if (ngay_sinh && ngay_sinh > new Date().toISOString().slice(0, 10)) throw invalid('Ngày sinh không được ở tương lai');
  const gioi_tinh = b.gioi_tinh ? v.oneOf(b.gioi_tinh, v.GIOI_TINH, 'Giới tính') : null;
  const vai_tro = v.oneOf(b.vai_tro ?? 'khach', ['khach', 'nha_cung_cap'], 'Vai trò'); // không cho tự đăng ký quản trị
  const hash = await bcrypt.hash(mat_khau, 10);
  try {
    const [r] = await pool.execute(
      'INSERT INTO nguoi_dung(ho_ten,email,mat_khau,so_dien_thoai,ngay_sinh,gioi_tinh,vai_tro) VALUES(?,?,?,?,?,?,?)',
      [ho_ten, email, hash, so_dien_thoai, ngay_sinh, gioi_tinh, vai_tro]);
    const user = await userById(r.insertId);
    res.status(201).json({ token: sign(user), user: publicUser(user) });
  } catch (e) {
    if (e.code === 'ER_DUP_ENTRY') throw conflict('Email đã được sử dụng');
    throw e;
  }
}));

// POST /api/auth/login
router.post('/login', authLimiter, wrap(async (req, res) => {
  const { email, mat_khau } = req.body || {};
  if (!v.isStr(email) || !v.isStr(mat_khau) || !email || !mat_khau) throw invalid('Thiếu email hoặc mật khẩu');
  const [rows] = await pool.execute('SELECT * FROM nguoi_dung WHERE email=?', [email.trim().toLowerCase()]);
  const user = rows[0];
  if (!user || !(await bcrypt.compare(mat_khau, user.mat_khau))) throw unauth('Email hoặc mật khẩu không đúng');
  if (user.bi_khoa) throw forbidden('Tài khoản đã bị khóa');
  res.json({ token: sign(user), user: publicUser(user) });
}));

router.get('/me', authenticate, wrap(async (req, res) => {
  res.json({ user: publicUser(await userById(req.user.ma_nguoi_dung)) });
}));

// PUT /api/auth/me -- chỉ cho sửa các trường được phép (không đổi email/vai trò)
router.put('/me', authenticate, wrap(async (req, res) => {
  const b = req.body || {};
  if ('email' in b || 'vai_tro' in b) throw invalid('Không được phép thay đổi email hoặc vai_tro');
  const sets = [], values = [];
  if (b.ho_ten !== undefined) { sets.push('ho_ten=?'); values.push(v.text(b.ho_ten, 'Họ tên', 100)); }
  if (b.so_dien_thoai !== undefined) { sets.push('so_dien_thoai=?'); values.push(v.phone(b.so_dien_thoai)); }
  if (b.ngay_sinh !== undefined) { sets.push('ngay_sinh=?'); values.push(v.optDate(b.ngay_sinh, 'Ngày sinh')); }
  if (b.gioi_tinh !== undefined) { sets.push('gioi_tinh=?'); values.push(b.gioi_tinh ? v.oneOf(b.gioi_tinh, v.GIOI_TINH, 'Giới tính') : null); }
  if (b.mat_khau) { sets.push('mat_khau=?'); values.push(await bcrypt.hash(v.password(b.mat_khau), 10)); }
  if (sets.length) {
    // Tên cột trong `sets` là hằng số trong code, không lấy từ người dùng.
    await pool.execute(`UPDATE nguoi_dung SET ${sets.join(',')} WHERE ma_nguoi_dung=?`, [...values, req.user.ma_nguoi_dung]);
  }
  res.json({ user: publicUser(await userById(req.user.ma_nguoi_dung)) });
}));

module.exports = router;
