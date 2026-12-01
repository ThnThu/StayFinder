/*
 * Kiểm tra dữ liệu đầu vào ở phía server (không tin dữ liệu từ trình duyệt).
 * Mọi hàm đều ném lỗi 400 (invalid) khi dữ liệu sai, nên route chỉ cần gọi.
 */
const { invalid } = require('./errors');

const LOAI_PHONG = ['Khách sạn', 'Homestay', 'Villa', 'Resort', 'Căn hộ'];
const TRANG_THAI_PHONG = ['con_trong', 'ngung_cho_thue', 'bao_tri'];
const TRANG_THAI_DUYET = ['cho_duyet', 'da_duyet', 'tu_choi'];
const PHUONG_THUC = ['tien_mat', 'the', 'chuyen_khoan', 'vi_dien_tu'];
const VAI_TRO = ['khach', 'nha_cung_cap', 'quan_tri'];
const GIOI_TINH = ['nam', 'nu', 'khac'];

const isStr = v => typeof v === 'string';
const positiveInt = v => /^\d+$/.test(String(v)) && Number(v) > 0 && Number.isSafeInteger(Number(v));
const isDate = v =>
  isStr(v) && /^\d{4}-\d{2}-\d{2}$/.test(v) &&
  new Date(`${v}T00:00:00Z`).toISOString().slice(0, 10) === v;

/** Chuỗi bắt buộc, đã trim, độ dài 1..max. */
function text(value, label, max) {
  if (!isStr(value) || !value.trim()) throw invalid(`${label} không được để trống`);
  const v = value.trim();
  if (v.length > max) throw invalid(`${label} tối đa ${max} ký tự`);
  return v;
}
/** Chuỗi tùy chọn: rỗng/undefined -> null. */
function optText(value, label, max) {
  if (value === undefined || value === null || value === '') return null;
  if (!isStr(value)) throw invalid(`${label} không hợp lệ`);
  const v = value.trim();
  if (v.length > max) throw invalid(`${label} tối đa ${max} ký tự`);
  return v || null;
}
function id(value, label = 'Mã') {
  if (!positiveInt(value)) throw invalid(`${label} không hợp lệ`);
  return Number(value);
}
function oneOf(value, list, label) {
  if (!list.includes(value)) throw invalid(`${label} không hợp lệ`);
  return value;
}
function email(value) {
  const v = text(value, 'Email', 120).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) throw invalid('Email không đúng định dạng');
  return v;
}
function password(value) {
  if (!isStr(value) || value.length < 6) throw invalid('Mật khẩu phải có ít nhất 6 ký tự');
  if (value.length > 72) throw invalid('Mật khẩu tối đa 72 ký tự'); // giới hạn của bcrypt
  return value;
}
function phone(value) {
  const v = optText(value, 'Số điện thoại', 20);
  if (v !== null && !/^[0-9+ ]{9,15}$/.test(v)) throw invalid('Số điện thoại phải gồm 9–15 chữ số');
  return v;
}
function optDate(value, label) {
  if (value === undefined || value === null || value === '') return null;
  if (!isDate(value)) throw invalid(`${label} không đúng định dạng YYYY-MM-DD`);
  return value;
}
function money(value, label, { min = 0, max = 1e10 } = {}) {
  const n = Number(value);
  if (value === '' || value === null || !Number.isFinite(n) || n < min || n > max) throw invalid(`${label} không hợp lệ`);
  return n;
}
/** Danh sách mã (tiện nghi/dịch vụ) gửi lên khi lưu phòng. */
function idList(list, label) {
  if (list === undefined || list === null) return [];
  if (!Array.isArray(list) || list.length > 100) throw invalid(`${label} không hợp lệ`);
  return [...new Set(list.map(x => id(x, label)))];
}
/** Escape ký tự đặc biệt của LIKE để người dùng không dùng % và _ làm wildcard. */
const likeEscape = s => String(s).replace(/[\\%_]/g, c => '\\' + c);

/** Dữ liệu phòng dùng chung cho POST và PUT /rooms. */
function roomBody(b = {}) {
  const hinh = optText(b.hinh_anh, 'Đường dẫn ảnh', 255);
  if (hinh && !/^(https?:\/\/|\/|[\w./-]+$)/i.test(hinh)) throw invalid('Đường dẫn ảnh không hợp lệ');
  return {
    ten_phong: text(b.ten_phong, 'Tên phòng', 150),
    loai_phong: oneOf(b.loai_phong, LOAI_PHONG, 'Loại phòng'),
    thanh_pho: text(b.thanh_pho, 'Thành phố', 80),
    dia_chi: text(b.dia_chi, 'Địa chỉ', 255),
    gia_phong: money(b.gia_phong, 'Giá phòng', { min: 1, max: 1e9 }),
    suc_chua: (() => { const n = id(b.suc_chua, 'Sức chứa'); if (n > 50) throw invalid('Sức chứa tối đa 50 khách'); return n; })(),
    trang_thai: b.trang_thai === undefined ? undefined : oneOf(b.trang_thai, TRANG_THAI_PHONG, 'Trạng thái phòng'),
    mo_ta: optText(b.mo_ta, 'Mô tả', 5000),
    hinh_anh: hinh,
    tien_nghi_ids: idList(b.tien_nghi_ids, 'Tiện nghi'),
    dich_vu_ids: idList(b.dich_vu_ids, 'Dịch vụ'),
  };
}

module.exports = {
  LOAI_PHONG, TRANG_THAI_PHONG, TRANG_THAI_DUYET, PHUONG_THUC, VAI_TRO, GIOI_TINH,
  isStr, isDate, positiveInt, text, optText, id, oneOf, email, password, phone, optDate,
  money, idList, likeEscape, roomBody,
};
