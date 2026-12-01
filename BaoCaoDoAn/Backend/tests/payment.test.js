// Kiểm thử LOGIC cổng thanh toán giả lập bằng CSDL giả trong bộ nhớ và bcrypt giả.
// Chạy: cd Backend && node tests/payment.test.js
// (không cần MySQL; KHÔNG kiểm tra cú pháp SQL thật nên vẫn phải test với MySQL/MariaDB thật).
const path = require('path'), Module = require('module');
const B = path.join(__dirname, '..');
process.env.JWT_SECRET = 'test-secret-test-secret-123456';

// stub bcrypt (bản nhị phân trong zip là của Windows)
const origLoad = Module._load;
Module._load = function (req, ...a) { return req === 'bcrypt' ? { hash: async x => x, compare: async () => true } : origLoad.call(this, req, ...a); };

// --- CSDL giả ---
const now = () => Date.now();
let st;
const fresh = () => ({
  nguoi_dung: [{ ma_nguoi_dung: 1, vai_tro: 'khach', bi_khoa: 0 }, { ma_nguoi_dung: 2, vai_tro: 'khach', bi_khoa: 0 }, { ma_nguoi_dung: 5, vai_tro: 'quan_tri', bi_khoa: 0 }],
  phong: [{ ma_phong: 3, ten_phong: 'Superior ven sông' }],
  dat_phong: [
    { ma_dat_phong: 1, ma_nguoi_dung: 1, ma_phong: 3, ngay_nhan_phong: '2027-01-10', ngay_tra_phong: '2027-01-13', so_khach: 2, trang_thai: 'cho_thanh_toan', han_giu_phong: now() + 30 * 60e3 },
    { ma_dat_phong: 2, ma_nguoi_dung: 1, ma_phong: 3, ngay_nhan_phong: '2027-02-10', ngay_tra_phong: '2027-02-12', so_khach: 2, trang_thai: 'cho_thanh_toan', han_giu_phong: now() - 60e3 },
    { ma_dat_phong: 3, ma_nguoi_dung: 2, ma_phong: 3, ngay_nhan_phong: '2027-03-10', ngay_tra_phong: '2027-03-12', so_khach: 2, trang_thai: 'cho_thanh_toan', han_giu_phong: now() + 30 * 60e3 },
    { ma_dat_phong: 4, ma_nguoi_dung: 1, ma_phong: 3, ngay_nhan_phong: '2027-04-10', ngay_tra_phong: '2027-04-12', so_khach: 2, trang_thai: 'cho_thanh_toan', han_giu_phong: now() + 30 * 60e3 },
  ],
  thanh_toan: [1, 2, 3, 4].map(i => ({ ma_thanh_toan: i, ma_dat_phong: i, so_tien: 1950000, so_tien_hoan: 0, phuong_thuc: 'the', ngay_thanh_toan: null, trang_thai: 'chua_thanh_toan', ma_giao_dich: null })),
});
const clone = o => JSON.parse(JSON.stringify(o));
function run(sql, p) {
  const s = sql.replace(/\s+/g, ' ').trim();
  let m;
  if (/^SELECT ma_nguoi_dung,vai_tro,bi_khoa FROM nguoi_dung/.test(s)) return [st.nguoi_dung.filter(u => u.ma_nguoi_dung === p[0])];
  if (/^UPDATE dat_phong SET trang_thai='het_han' WHERE trang_thai='cho_thanh_toan' AND han_giu_phong<=NOW\(\)/.test(s)) { st.dat_phong.forEach(d => { if (d.trang_thai === 'cho_thanh_toan' && d.han_giu_phong <= now()) d.trang_thai = 'het_han'; }); return [{}]; }
  if (/^UPDATE dat_phong SET trang_thai='hoan_tat'/.test(s)) return [{}];
  if (/^SELECT d\.ma_dat_phong, d\.ma_nguoi_dung.*FROM dat_phong d JOIN phong/.test(s)) {
    const d = st.dat_phong.find(x => x.ma_dat_phong === p[0]); if (!d) return [[]];
    const t = st.thanh_toan.find(x => x.ma_dat_phong === d.ma_dat_phong), ph = st.phong.find(x => x.ma_phong === d.ma_phong);
    return [[{ ...d, ten_phong: ph.ten_phong, so_tien: t.so_tien, phuong_thuc: t.phuong_thuc, tt_thanh_toan: t.trang_thai,
      so_dem: 3, so_khach: d.so_khach, giay_con_lai: d.han_giu_phong ? Math.floor((d.han_giu_phong - now()) / 1000) : null }]];
  }
  if (/^SELECT \*, \(han_giu_phong IS NOT NULL AND han_giu_phong <= NOW\(\)\) AS qua_han FROM dat_phong WHERE ma_dat_phong=\? FOR UPDATE/.test(s)) {
    const d = st.dat_phong.find(x => x.ma_dat_phong === p[0]); return [d ? [{ ...d, qua_han: d.han_giu_phong != null && d.han_giu_phong <= now() ? 1 : 0 }] : []];
  }
  if (/^SELECT \* FROM dat_phong WHERE ma_dat_phong=\? FOR UPDATE$/.test(s)) return [st.dat_phong.filter(x => x.ma_dat_phong === p[0]).map(clone)];
  if (/^SELECT \* FROM thanh_toan WHERE ma_dat_phong=\?( FOR UPDATE)?$/.test(s)) return [st.thanh_toan.filter(x => x.ma_dat_phong === p[0]).map(clone)];
  if (/^SELECT \* FROM dat_phong WHERE ma_dat_phong=\?$/.test(s)) return [st.dat_phong.filter(x => x.ma_dat_phong === p[0]).map(clone)];
  if ((m = /^UPDATE dat_phong SET trang_thai='het_han' WHERE ma_dat_phong=\?$/.exec(s))) { st.dat_phong.find(x => x.ma_dat_phong === p[0]).trang_thai = 'het_han'; return [{}]; }
  if (/^UPDATE dat_phong SET trang_thai='da_xac_nhan', ?han_giu_phong=NULL WHERE ma_dat_phong=\?$/.test(s)) { const d = st.dat_phong.find(x => x.ma_dat_phong === p[0]); d.trang_thai = 'da_xac_nhan'; d.han_giu_phong = null; return [{}]; }
  if (/^UPDATE thanh_toan SET trang_thai='da_thanh_toan', ngay_thanh_toan=NOW\(\), ma_giao_dich=\?, phuong_thuc=COALESCE\(\?,phuong_thuc\) WHERE ma_dat_phong=\?$/.test(s)) {
    const t = st.thanh_toan.find(x => x.ma_dat_phong === p[2]);
    if (st.thanh_toan.some(x => x.ma_giao_dich === p[0])) throw Object.assign(new Error('dup'), { code: 'ER_DUP_ENTRY' });
    t.trang_thai = 'da_thanh_toan'; t.ma_giao_dich = p[0]; t.ngay_thanh_toan = '2026-11-28 15:00:00';
    if (p[1]) t.phuong_thuc = p[1];
    return [{}];
  }
  throw new Error('FAKE DB: câu SQL chưa được hỗ trợ: ' + s);
}
let snap = null;
const conn = { execute: async (s, p) => run(s, p), beginTransaction: async () => { snap = clone(st); }, commit: async () => { snap = null; }, rollback: async () => { if (snap) { st = snap; snap = null; } }, release() {} };
const fakePool = { execute: async (s, p) => run(s, p), getConnection: async () => conn };
require.cache[path.join(B, 'db.js')] = { id: 'db', filename: path.join(B, 'db.js'), loaded: true, exports: fakePool };

const express = require(B + '/node_modules/express'), jwt = require(B + '/node_modules/jsonwebtoken');
const app = express(); app.use(express.json());
app.use('/api', require(B + '/routes/api')); app.use(require(B + '/middleware/error'));
const pay = require(B + '/lib/payment');

(async () => {
  const srv = app.listen(0); const port = srv.address().port;
  const tok = id => jwt.sign({ ma_nguoi_dung: id }, process.env.JWT_SECRET);
  const call = async (method, url, token, body) => {
    const r = await fetch(`http://127.0.0.1:${port}/api${url}`, { method, headers: { 'content-type': 'application/json', ...(token ? { authorization: 'Bearer ' + token } : {}) }, body: body ? JSON.stringify(body) : undefined });
    return { s: r.status, j: await r.json().catch(() => ({})) };
  };
  let pass = 0, fail = 0;
  const t = (name, cond, extra) => { cond ? pass++ : fail++; console.log((cond ? 'ĐẠT     ' : 'KHÔNG ĐẠT ') + name + (cond ? '' : '  -> ' + JSON.stringify(extra))); };
  const U1 = tok(1), U2 = tok(2), ADM = tok(5);
  const GOOD = { so_the: '9704 0000 0000 0018', otp: '123456' };
  st = fresh();

  // ---- checkout
  let r = await call('POST', '/payments/checkout', null, { ma_dat_phong: 1 }); t('checkout không token -> 401', r.s === 401, r);
  r = await call('POST', '/payments/checkout', ADM, { ma_dat_phong: 1 }); t('checkout bằng admin -> 403', r.s === 403, r);
  r = await call('POST', '/payments/checkout', U1, { ma_dat_phong: 'abc' }); t('checkout mã đơn sai -> 400', r.s === 400, r);
  r = await call('POST', '/payments/checkout', U1, { ma_dat_phong: 99 }); t('checkout đơn không tồn tại -> 404', r.s === 404, r);
  r = await call('POST', '/payments/checkout', U1, { ma_dat_phong: 3 }); t('checkout đơn của người khác -> 403 (IDOR)', r.s === 403, r);
  r = await call('POST', '/payments/checkout', U1, { ma_dat_phong: 2 }); t('checkout đơn đã hết hạn giữ phòng -> 409', r.s === 409, r);
  const c1 = await call('POST', '/payments/checkout', U1, { ma_dat_phong: 1 });
  t('checkout hợp lệ -> 201 + session + mã giao dịch', c1.s === 201 && c1.j.session && /^SF\d{14}[0-9A-F]{6}$/.test(c1.j.ma_giao_dich) && c1.j.so_tien === 1950000, c1);
  t('checkout trả số đêm/số khách để hiển thị', c1.j.so_dem === 3 && c1.j.so_khach === 2, c1.j);
  t('checkout có danh sách thẻ thử + OTP', c1.j.the_thu?.length === 3 && c1.j.otp_thu === '123456', c1.j);
  const S1 = c1.j.session;

  // ---- confirm: chữ ký / chủ phiên / dữ liệu
  r = await call('POST', '/payments/confirm', U1, { ...GOOD, session: S1 + 'x' }); t('session bị sửa -> 400', r.s === 400, r);
  const [body, mac] = S1.split('.'); const forged = JSON.parse(Buffer.from(body, 'base64url')); forged.a = 1000;
  r = await call('POST', '/payments/confirm', U1, { ...GOOD, session: Buffer.from(JSON.stringify(forged)).toString('base64url') + '.' + mac }); t('sửa số tiền trong session (giữ chữ ký cũ) -> 400', r.s === 400, r);
  r = await call('POST', '/payments/confirm', U2, { ...GOOD, session: S1 }); t('dùng session của người khác -> 403', r.s === 403, r);
  r = await call('POST', '/payments/confirm', U1, { session: S1, so_the: '', otp: '' }); t('thiếu thẻ/OTP -> 400', r.s === 400, r);
  r = await call('POST', '/payments/confirm', U1, { ...GOOD, session: pay.signSession({ b: 1, u: 1, a: 1950000, t: 'SFEXPIRED', e: Date.now() - 1000 }) }); t('session hết hạn -> 409', r.s === 409, r);
  r = await call('POST', '/payments/confirm', U1, { ...GOOD, session: pay.signSession({ b: 1, u: 1, a: 5, t: 'SFAMOUNT', e: Date.now() + 60000 }) }); t('số tiền session lệch đơn -> 400', r.s === 400 && /không khớp/.test(r.j.error), r);
  t('đơn chưa bị đổi sau các lần thử lỗi', st.dat_phong[0].trang_thai === 'cho_thanh_toan' && st.thanh_toan[0].trang_thai === 'chua_thanh_toan', st);

  // ---- confirm: thẻ thất bại + khóa phiên
  r = await call('POST', '/payments/confirm', U1, { session: S1, so_the: '9704000000000026', otp: '123456' }); t('thẻ không đủ số dư -> 402 mã 51', r.s === 402 && /mã 51/.test(r.j.error), r);
  r = await call('POST', '/payments/confirm', U1, { session: S1, so_the: '9704000000000034', otp: '123456' }); t('thẻ bị khóa -> 402 mã 62', r.s === 402 && /mã 62/.test(r.j.error), r);
  r = await call('POST', '/payments/confirm', U1, { session: S1, so_the: '9704000000000018', otp: '000000' }); t('OTP sai -> 402 mã 13, hết lượt', r.s === 402 && /mã 13/.test(r.j.error) && /khóa/.test(r.j.error), r);
  r = await call('POST', '/payments/confirm', U1, { ...GOOD, session: S1 }); t('sau 3 lần sai: phiên bị khóa -> 429 (dù nhập đúng)', r.s === 429, r);
  t('đơn vẫn chưa thanh toán khi bị khóa', st.thanh_toan[0].trang_thai === 'chua_thanh_toan');

  // ---- thành công + chống lặp
  const c2 = await call('POST', '/payments/checkout', U1, { ma_dat_phong: 1 }); const S2 = c2.j.session;
  t('tạo phiên mới sau khi bị khóa -> 201, mã giao dịch khác', c2.s === 201 && c2.j.ma_giao_dich !== c1.j.ma_giao_dich, c2);
  r = await call('POST', '/payments/confirm', U1, { ...GOOD, session: S2, phuong_thuc: 'vi_dien_tu' });
  t('thanh toán thành công -> 200, mã phản hồi 00', r.s === 200 && r.j.ma_phan_hoi === '00', r);
  t('phương thức chọn trên giao diện được lưu (đã validate)', r.j.payment?.phuong_thuc === 'vi_dien_tu', r.j.payment);
  t('đơn -> da_xac_nhan, hết hạn giữ phòng', r.j.booking?.trang_thai === 'da_xac_nhan' && r.j.booking?.han_giu_phong === null, r.j.booking);
  t('thanh toán -> da_thanh_toan + lưu đúng mã giao dịch', r.j.payment?.trang_thai === 'da_thanh_toan' && r.j.payment?.ma_giao_dich === c2.j.ma_giao_dich && r.j.payment?.ngay_thanh_toan, r.j.payment);
  const before = JSON.stringify(st);
  r = await call('POST', '/payments/confirm', U1, { ...GOOD, session: S2 });
  t('gửi lặp cùng phiên -> 200 (idempotent), dữ liệu không đổi', r.s === 200 && JSON.stringify(st) === before, r);
  r = await call('POST', '/payments/checkout', U1, { ma_dat_phong: 1 }); t('thanh toán lại đơn đã trả -> 400', r.s === 400, r);

  // ---- phiên còn hạn nhưng đơn hết hạn giữ phòng giữa chừng
  const c4 = await call('POST', '/payments/checkout', U1, { ma_dat_phong: 4 });
  st.dat_phong[3].han_giu_phong = now() - 1000;
  r = await call('POST', '/payments/confirm', U1, { ...GOOD, session: c4.j.session });
  t('đơn hết hạn giữ phòng giữa chừng -> 409 và đơn thành het_han', r.s === 409 && st.dat_phong[3].trang_thai === 'het_han' && st.thanh_toan[3].trang_thai === 'chua_thanh_toan', { r, d: st.dat_phong[3] });

  // ---- hủy tại cổng + endpoint cũ
  st = fresh(); const c5 = await call('POST', '/payments/checkout', U1, { ma_dat_phong: 1 });
  r = await call('POST', '/payments/cancel', U1, { session: c5.j.session }); t('hủy tại cổng -> 200 mã 24', r.s === 200 && r.j.ma_phan_hoi === '24', r);
  t('hủy tại cổng: đơn vẫn chờ thanh toán', st.dat_phong[0].trang_thai === 'cho_thanh_toan');
  r = await call('POST', '/payments/cancel', U2, { session: c5.j.session }); t('hủy bằng session người khác -> 403', r.s === 403, r);
  // ---- Endpoint gốc vẫn dùng được, kể cả kết quả thất bại để thử lại
  st = fresh();
  r = await call('POST', '/bookings/1/pay', U1, {});
  t('endpoint cũ /bookings/:id/pay vẫn thanh toán được -> 200', r.s === 200 && r.j.thanh_cong === true && r.j.payment?.trang_thai === 'da_thanh_toan', r);
  st = fresh();
  r = await call('POST', '/bookings/1/pay', U1, { ket_qua: 'that_bai' });
  t('endpoint cũ: mô phỏng thất bại -> 200, không đổi trạng thái', r.s === 200 && r.j.thanh_cong === false && /thử lại/.test(r.j.ly_do) && st.dat_phong[0].trang_thai === 'cho_thanh_toan' && st.thanh_toan[0].trang_thai === 'chua_thanh_toan', r);
  r = await call('POST', '/bookings/1/pay', U1, {});
  t('endpoint cũ: thanh toán lại sau thất bại -> thành công', r.s === 200 && r.j.thanh_cong === true && r.j.payment?.trang_thai === 'da_thanh_toan', r);
  st = fresh(); st.dat_phong[3].han_giu_phong = now() - 1000;
  r = await call('POST', '/bookings/4/pay', U1, {}); t('endpoint cũ: đơn hết hạn -> 409', r.s === 409, r);
  r = await call('POST', '/bookings/3/pay', U1, {}); t('endpoint cũ: đơn của người khác -> 403', r.s === 403, r);
  st = fresh();
  r = await call('POST', '/bookings/1/pay', U1, {});
  const again = await call('POST', '/bookings/1/pay', U1, {});
  t('endpoint cũ: thanh toán đơn đã trả -> 400', r.s === 200 && again.s === 400 && st.thanh_toan[0].trang_thai === 'da_thanh_toan', again);

  console.log(`\nKết quả: ${pass} đạt / ${fail} không đạt`);
  srv.close(); process.exit(fail ? 1 : 0);
})().catch(e => { console.error('LỖI HARNESS', e); process.exit(2); });
