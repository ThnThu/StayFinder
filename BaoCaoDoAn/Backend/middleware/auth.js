/* Xác thực JWT và phân quyền theo vai trò. */
const jwt = require('jsonwebtoken');
const pool = require('../db');
const { unauth, forbidden } = require('../lib/errors');

async function authenticate(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return next(unauth('Thiếu hoặc sai định dạng token xác thực'));

  let payload;
  try {
    payload = jwt.verify(header.slice(7), process.env.JWT_SECRET);
  } catch {
    return next(unauth('Token không hợp lệ hoặc đã hết hạn'));
  }
  try {
    // Luôn đọc lại DB để vai trò/khóa tài khoản có hiệu lực ngay, không tin dữ liệu trong token.
    const [rows] = await pool.execute('SELECT ma_nguoi_dung,vai_tro,bi_khoa FROM nguoi_dung WHERE ma_nguoi_dung=?', [payload.ma_nguoi_dung]);
    if (!rows[0]) return next(unauth('Token không hợp lệ hoặc đã hết hạn'));
    if (rows[0].bi_khoa) return next(forbidden('Tài khoản đã bị khóa'));
    req.user = { ma_nguoi_dung: rows[0].ma_nguoi_dung, vai_tro: rows[0].vai_tro };
    next();
  } catch (e) {
    next(e); // lỗi DB -> 500, không báo nhầm là 401
  }
}

/** Không bắt buộc đăng nhập; nếu có token thì vẫn xác thực. */
function optionalAuth(req, res, next) {
  return req.headers.authorization ? authenticate(req, res, next) : next();
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) return next(unauth());
    if (!roles.includes(req.user.vai_tro)) return next(forbidden());
    next();
  };
}

module.exports = { authenticate, optionalAuth, requireRole };
