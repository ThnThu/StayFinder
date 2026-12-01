const { pool, BLOCKING, placeholders } = require('./common');
const { invalid } = require('../lib/errors');
const v = require('../lib/validate');

async function roomLinks(conn, roomId) {
  const [[tien_nghi], [dich_vu]] = await Promise.all([
    conn.execute('SELECT t.ma_tien_nghi,t.ten_tien_nghi,t.mo_ta FROM tien_nghi t JOIN phong_tien_nghi p USING(ma_tien_nghi) WHERE p.ma_phong=?', [roomId]),
    conn.execute('SELECT d.ma_dich_vu,d.ten_dich_vu,d.gia FROM dich_vu d JOIN phong_dich_vu p USING(ma_dich_vu) WHERE p.ma_phong=?', [roomId]),
  ]);
  return { tien_nghi, dich_vu };
}

/** Ghi lại quan hệ n-n phòng–tiện nghi/dịch vụ (xóa cũ, thêm mới) trong cùng transaction. */
async function saveRoomLinks(conn, roomId, amenityIds, serviceIds) {
  await conn.execute('DELETE FROM phong_tien_nghi WHERE ma_phong=?', [roomId]);
  await conn.execute('DELETE FROM phong_dich_vu WHERE ma_phong=?', [roomId]);
  for (const a of amenityIds) await conn.execute('INSERT INTO phong_tien_nghi(ma_phong,ma_tien_nghi) VALUES(?,?)', [roomId, a]);
  for (const s of serviceIds) await conn.execute('INSERT INTO phong_dich_vu(ma_phong,ma_dich_vu) VALUES(?,?)', [roomId, s]);
}

/**
 * Tìm phòng có lọc. Điều kiện được ghép thành chuỗi chỉ gồm các mảnh SQL cố định;
 * mọi giá trị từ người dùng đều đi qua mảng `values` và dấu ? (chống SQL Injection).
 */
async function searchRooms(query = {}, user = null) {
  const where = [], values = [];
  if (user?.vai_tro === 'quan_tri') where.push('1=1');
  else if (user?.vai_tro === 'nha_cung_cap') { where.push("(p.trang_thai_duyet='da_duyet' OR p.ma_nha_cung_cap=?)"); values.push(user.ma_nguoi_dung); }
  else where.push("p.trang_thai_duyet='da_duyet'");

  const bad = () => invalid('Tham số lọc không hợp lệ');
  if (query.q) {
    if (!v.isStr(query.q) || query.q.length > 100) throw bad();
    where.push("(p.ten_phong LIKE ? OR p.thanh_pho LIKE ? OR p.dia_chi LIKE ?)");
    const q = `%${v.likeEscape(query.q)}%`; values.push(q, q, q);
  }
  if (query.thanh_pho) { if (!v.isStr(query.thanh_pho)) throw bad(); where.push('p.thanh_pho=?'); values.push(query.thanh_pho); }
  if (query.loai_phong) { if (!v.LOAI_PHONG.includes(query.loai_phong)) throw bad(); where.push('p.loai_phong=?'); values.push(query.loai_phong); }
  if (query.so_khach) { if (!v.positiveInt(query.so_khach)) throw bad(); where.push('p.suc_chua>=?'); values.push(Number(query.so_khach)); }
  const min = query.gia_min, max = query.gia_max;
  if (min !== undefined && min !== '') { if (!Number.isFinite(Number(min))) throw bad(); where.push('p.gia_phong>=?'); values.push(Number(min)); }
  if (max !== undefined && max !== '') { if (!Number.isFinite(Number(max))) throw bad(); where.push('p.gia_phong<=?'); values.push(Number(max)); }
  if (min !== undefined && max !== undefined && min !== '' && max !== '' && Number(min) > Number(max)) throw bad();
  if (query.ngay_nhan_phong || query.ngay_tra_phong) {
    if (!v.isDate(query.ngay_nhan_phong) || !v.isDate(query.ngay_tra_phong) || query.ngay_tra_phong <= query.ngay_nhan_phong) throw bad();
    where.push(`NOT EXISTS (SELECT 1 FROM dat_phong d WHERE d.ma_phong=p.ma_phong AND ${BLOCKING} AND d.ngay_nhan_phong<? AND d.ngay_tra_phong>?)`);
    values.push(query.ngay_tra_phong, query.ngay_nhan_phong);
  }
  if (query.ma_tien_nghi) {
    const ids = String(query.ma_tien_nghi).split(',').map(Number);
    if (ids.length > 20 || ids.some(x => !v.positiveInt(x))) throw bad();
    where.push(`(SELECT COUNT(DISTINCT pt.ma_tien_nghi) FROM phong_tien_nghi pt WHERE pt.ma_phong=p.ma_phong AND pt.ma_tien_nghi IN (${placeholders(ids)}))=?`);
    values.push(...ids, ids.length);
  }
  const sort = query.sort || 'default';
  if (!['default', 'asc', 'desc'].includes(sort)) throw bad();
  // ORDER BY chỉ lấy từ danh sách cố định, không ghép trực tiếp giá trị người dùng.
  const order = { asc: 'p.gia_phong ASC', desc: 'p.gia_phong DESC', default: 'diem_trung_binh DESC, p.ma_phong ASC' }[sort];

  const [rows] = await pool.execute(
    `SELECT p.*,
            CAST(AVG(CASE WHEN g.an=0 THEN g.xep_hang END) AS DECIMAL(4,2)) diem_trung_binh,
            COUNT(DISTINCT CASE WHEN g.an=0 THEN g.ma_danh_gia END) so_danh_gia,
            (SELECT COUNT(*) FROM phong_tien_nghi pt WHERE pt.ma_phong=p.ma_phong) so_tien_nghi,
            (SELECT COUNT(*) FROM phong_dich_vu pd WHERE pd.ma_phong=p.ma_phong) so_dich_vu
       FROM phong p
       LEFT JOIN dat_phong b ON b.ma_phong=p.ma_phong
       LEFT JOIN danh_gia g ON g.ma_dat_phong=b.ma_dat_phong
      WHERE ${where.join(' AND ')}
      GROUP BY p.ma_phong ORDER BY ${order}`, values);
  return rows.map(r => ({
    ...r, gia_phong: Number(r.gia_phong),
    diem_trung_binh: r.diem_trung_binh === null ? null : Number(r.diem_trung_binh),
    so_danh_gia: Number(r.so_danh_gia), so_tien_nghi: Number(r.so_tien_nghi), so_dich_vu: Number(r.so_dich_vu),
  }));
}

module.exports = { roomLinks, saveRoomLinks, searchRooms };
