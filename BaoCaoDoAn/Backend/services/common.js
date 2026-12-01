/* Hàm truy vấn dùng chung. Mọi câu SQL đều dùng Prepared Statement (pool.execute + dấu ?). */
const pool = require('../db');
const { missing } = require('../lib/errors');

const publicUser = r => ({
  ma_nguoi_dung: r.ma_nguoi_dung, ho_ten: r.ho_ten, email: r.email, so_dien_thoai: r.so_dien_thoai,
  ngay_sinh: r.ngay_sinh, gioi_tinh: r.gioi_tinh, vai_tro: r.vai_tro, bi_khoa: r.bi_khoa, ngay_tao: r.ngay_tao,
});

async function userById(id, conn = pool) {
  const [rows] = await conn.execute('SELECT * FROM nguoi_dung WHERE ma_nguoi_dung=?', [id]);
  if (!rows[0]) throw missing('Không tìm thấy người dùng');
  return rows[0];
}
async function roomById(id, conn = pool) {
  const [rows] = await conn.execute('SELECT * FROM phong WHERE ma_phong=?', [id]);
  if (!rows[0]) throw missing('Không tìm thấy phòng');
  return rows[0];
}

/** Điều kiện "đơn đang chặn phòng": đã xác nhận, hoặc đang giữ chỗ còn hạn. */
const BLOCKING = "(d.trang_thai='da_xac_nhan' OR (d.trang_thai='cho_thanh_toan' AND d.han_giu_phong>NOW()))";

/** Chuẩn hóa trạng thái đơn (không có tác vụ nền): hết hạn giữ phòng, tự hoàn tất sau 12:00 ngày trả phòng. */
async function normalizeBookings(conn = pool) {
  await conn.execute("UPDATE dat_phong SET trang_thai='het_han' WHERE trang_thai='cho_thanh_toan' AND han_giu_phong<=NOW()");
  await conn.execute("UPDATE dat_phong SET trang_thai='hoan_tat' WHERE trang_thai='da_xac_nhan' AND TIMESTAMP(ngay_tra_phong,'12:00:00')<=NOW()");
}

const placeholders = list => list.map(() => '?').join(',');

module.exports = { pool, publicUser, userById, roomById, BLOCKING, normalizeBookings, placeholders };
