/*
 * Các middleware bảo mật / hiệu năng viết tay để không phụ thuộc thêm thư viện:
 *  - securityHeaders: tiêu đề bảo mật HTTP (tương tự helmet) -> tăng điểm Best Practices.
 *  - compress: nén gzip phản hồi văn bản -> tăng điểm Performance.
 *  - rateLimit: giới hạn số lần gọi (chống dò mật khẩu / spam).
 */
const zlib = require('zlib');

function securityHeaders(req, res, next) {
  res.set({
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    'Cross-Origin-Opener-Policy': 'same-origin',
    // Frontend dùng JS/CSS cùng origin, font Google, ảnh Unsplash và style inline.
    'Content-Security-Policy': [
      "default-src 'self'",
      "script-src 'self'",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com",
      "img-src 'self' data: https:",
      "connect-src 'self'",
      "object-src 'none'",
      "base-uri 'self'",
      "frame-ancestors 'none'",
      "form-action 'self'",
    ].join('; '),
  });
  next();
}

const COMPRESSIBLE = /^(text\/|application\/(json|javascript)|image\/svg\+xml)/;
function compress(req, res, next) {
  if (!/\bgzip\b/.test(req.headers['accept-encoding'] || '')) return next();
  const write = res.write.bind(res), end = res.end.bind(res);
  let gz = null;
  const start = () => {
    if (gz !== null) return gz;
    const type = String(res.getHeader('Content-Type') || '');
    if (res.getHeader('Content-Encoding') || res.statusCode === 304 || !COMPRESSIBLE.test(type)) return (gz = false);
    gz = zlib.createGzip();
    res.setHeader('Content-Encoding', 'gzip');
    res.setHeader('Vary', 'Accept-Encoding');
    res.removeHeader('Content-Length');
    // Truyền áp lực ngược (backpressure) đúng cách để file lớn không bị treo:
    gz.on('data', chunk => { if (!write(chunk)) gz.pause(); });   // socket đầy -> tạm dừng bộ nén
    res.on('drain', () => gz.resume());                           // socket trống -> chạy tiếp
    gz.on('drain', () => res.emit('drain'));                      // bộ nén trống -> báo cho nguồn (pipe) gửi tiếp
    gz.on('end', () => end());
    return gz;
  };
  res.write = (chunk, enc, cb) => { const z = start(); return z ? z.write(chunk, enc, cb) : write(chunk, enc, cb); };
  res.end = (chunk, enc, cb) => {
    const z = start();
    if (!z) return end(chunk, enc, cb);
    if (chunk) z.write(chunk, enc);
    z.end();
    return res;
  };
  next();
}

function rateLimit({ windowMs, max, message }) {
  const hits = new Map();
  setInterval(() => { const now = Date.now(); for (const [k, v] of hits) if (v.reset <= now) hits.delete(k); }, windowMs).unref();
  return (req, res, next) => {
    const now = Date.now(), key = req.ip;
    let h = hits.get(key);
    if (!h || h.reset <= now) { h = { n: 0, reset: now + windowMs }; hits.set(key, h); }
    if (++h.n > max) {
      res.set('Retry-After', Math.ceil((h.reset - now) / 1000));
      return res.status(429).json({ error: message || 'Bạn thao tác quá nhanh, vui lòng thử lại sau' });
    }
    next();
  };
}

module.exports = { securityHeaders, compress, rateLimit };
