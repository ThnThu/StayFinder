const { pool, placeholders } = require('./common');

/** Danh sách đơn kèm phòng, thanh toán và cờ đã đánh giá. `where` chỉ là mảnh SQL cố định do route cung cấp. */
async function bookingRows(where, values = []) {
  const [rows] = await pool.execute(
    `SELECT d.*,p.ten_phong,p.thanh_pho,p.gia_phong,p.hinh_anh,p.loai_phong,u.ho_ten ten_khach
       FROM dat_phong d JOIN phong p USING(ma_phong) JOIN nguoi_dung u USING(ma_nguoi_dung)
       ${where} ORDER BY d.ngay_tao DESC,d.ma_dat_phong DESC`, values);
  if (!rows.length) return [];
  const ids = rows.map(x => x.ma_dat_phong), marks = placeholders(ids);
  const [[pays], [reviews]] = await Promise.all([
    pool.execute(`SELECT * FROM thanh_toan WHERE ma_dat_phong IN (${marks})`, ids),
    pool.execute(`SELECT ma_dat_phong,ma_danh_gia FROM danh_gia WHERE ma_dat_phong IN (${marks})`, ids),
  ]);
  return rows.map(row => ({
    ...row,
    phong: { ma_phong: row.ma_phong, ten_phong: row.ten_phong, thanh_pho: row.thanh_pho, gia_phong: Number(row.gia_phong), hinh_anh: row.hinh_anh, loai_phong: row.loai_phong },
    thanh_toan: pays.find(p => p.ma_dat_phong === row.ma_dat_phong) || null,
    da_danh_gia: reviews.some(r => r.ma_dat_phong === row.ma_dat_phong),
  }));
}

module.exports = { bookingRows };
