/*
 * CỔNG THANH TOÁN GIẢ LẬP (mock payment gateway).
 * Không gọi ngân hàng/API ngoài, không lưu thẻ hay OTP thật:
 *   1. Backend tạo phiên thanh toán có chữ ký HMAC-SHA256 (không sửa được số tiền ở trình duyệt).
 *   2. Khách dùng THẺ THỬ + OTP THỬ để mô phỏng thành công / thất bại.
 *   3. Chỉ kết quả thành công mới ghi đơn + thanh toán trong một transaction.
 */
const crypto = require('crypto');

const SESSION_MS = 15 * 60 * 1000;   // phiên tối đa 15 phút, đồng thời không vượt hạn giữ phòng
const MAX_ATTEMPTS = 3;              // sai quá 3 lần thì khóa phiên, phải tạo phiên mới
const OTP = '123456';                // OTP cố định CHỈ dành cho môi trường thử nghiệm

// Các số thẻ này là chuỗi thử nghiệm, không phải thẻ ngân hàng thật và không được lưu vào CSDL.
const TEST_CARDS = [
  { so_the: '9704000000000018', ket_qua: 'Thành công (OTP 123456)', ma: '00' },
  { so_the: '9704000000000026', ket_qua: 'Thất bại: không đủ số dư', ma: '51' },
  { so_the: '9704000000000034', ket_qua: 'Thất bại: thẻ bị khóa', ma: '62' },
];

// Khóa ký: ưu tiên PAYMENT_SECRET, nếu không có thì suy ra từ JWT_SECRET (đã bắt buộc lúc khởi động).
const key = () => process.env.PAYMENT_SECRET
  ? Buffer.from(process.env.PAYMENT_SECRET)
  : crypto.createHash('sha256').update('stayfinder-payment|' + process.env.JWT_SECRET).digest();
const mac = body => crypto.createHmac('sha256', key()).update(body).digest();
const b64 = s => Buffer.from(s).toString('base64url');

/** payload: { b: mã đơn, u: mã khách, a: số tiền, t: mã giao dịch, e: hạn (ms) } -> "payload.chữ_ký" */
function signSession(payload) {
  const body = b64(JSON.stringify(payload));
  return `${body}.${mac(body).toString('base64url')}`;
}

/** Trả payload nếu chữ ký đúng, ngược lại null. Việc kiểm tra hạn do route đảm nhiệm. */
function verifySession(token) {
  if (typeof token !== 'string' || token.length > 2000) return null;
  const parts = token.split('.');
  if (parts.length !== 2 || !parts[0] || !parts[1]) return null;
  const expect = mac(parts[0]);
  const got = Buffer.from(parts[1], 'base64url');
  if (got.length !== expect.length || !crypto.timingSafeEqual(got, expect)) return null;
  try {
    const p = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8'));
    return p && typeof p === 'object' && typeof p.e === 'number' &&
      Number.isSafeInteger(p.b) && Number.isSafeInteger(p.u) &&
      Number.isFinite(p.a) && typeof p.t === 'string' ? p : null;
  } catch { return null; }
}

/** Mã giao dịch duy nhất, ví dụ SF20261128233012A1B2C3. */
function newTxnCode() {
  const d = new Date(), p = n => String(n).padStart(2, '0');
  const stamp = `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
  return `SF${stamp}${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

/** Phán quyết theo thẻ thử + OTP thử. Trả { ok, ma, msg }; không lưu giá trị nhập vào. */
function judge(soThe, otp) {
  const digits = String(soThe).replace(/[\s-]/g, '');
  if (!/^\d{16,19}$/.test(digits)) return { ok: false, ma: '10', msg: 'Số thẻ thử không hợp lệ' };
  const card = TEST_CARDS.find(c => c.so_the === digits);
  if (!card) return { ok: false, ma: '10', msg: 'Thẻ này không được hỗ trợ ở môi trường thử nghiệm' };
  if (card.ma === '51') return { ok: false, ma: '51', msg: 'Tài khoản thử không đủ số dư' };
  if (card.ma === '62') return { ok: false, ma: '62', msg: 'Thẻ thử bị khóa hoặc chưa kích hoạt' };
  if (String(otp).trim() !== OTP) return { ok: false, ma: '13', msg: 'Mã OTP thử không đúng' };
  return { ok: true, ma: '00', msg: 'Giao dịch thử nghiệm thành công' };
}

// Đếm lượt nhập sai theo mã giao dịch (bộ nhớ tiến trình; đủ cho mô phỏng, không ghi CSDL).
const attempts = new Map();
setInterval(() => {
  const now = Date.now();
  for (const [t, v] of attempts) if (v.exp <= now) attempts.delete(t);
}, 60 * 1000).unref();
const failCount = t => attempts.get(t)?.n || 0;
const isLocked = t => failCount(t) >= MAX_ATTEMPTS;
function recordFail(t, exp) {
  const cur = attempts.get(t) || { n: 0, exp };
  cur.n++; attempts.set(t, cur);
  return MAX_ATTEMPTS - cur.n;
}
const clearAttempts = t => attempts.delete(t);

module.exports = {
  SESSION_MS, MAX_ATTEMPTS, OTP, TEST_CARDS,
  signSession, verifySession, newTxnCode, judge,
  isLocked, recordFail, clearAttempts,
};
