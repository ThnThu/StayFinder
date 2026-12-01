require('dotenv').config();

const express = require('express');
const cors = require('cors');
const path = require('path');
const pool = require('./db');
const errorHandler = require('./middleware/error');
const api = require('./routes/api');
const { securityHeaders, compress } = require('./lib/security');

// Thiếu cấu hình bắt buộc thì dừng ngay, tránh chạy với secret yếu.
for (const key of ['DB_HOST', 'DB_USER', 'DB_NAME', 'JWT_SECRET']) {
  if (!process.env[key]) { console.error(`Thiếu biến môi trường ${key}. Hãy tạo Backend/.env từ .env.example`); process.exit(1); }
}
if (process.env.JWT_SECRET.length < 16) { console.error('JWT_SECRET quá ngắn (cần >= 16 ký tự).'); process.exit(1); }

const app = express();
const PORT = process.env.PORT || 3000;
const FRONTEND = path.join(__dirname, '../Front-end/Frontend');

app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(securityHeaders);
app.use(compress);
// Frontend và API cùng origin nên không cần mở CORS cho mọi nguồn; chỉ bật khi khai báo CORS_ORIGIN.
if (process.env.CORS_ORIGIN) app.use(cors({ origin: process.env.CORS_ORIGIN.split(',') }));
app.use(express.json({ limit: '100kb' }));

// Tệp tĩnh: HTML luôn kiểm tra lại, CSS/JS/ảnh được cache để lần tải sau nhanh hơn (Lighthouse: cache policy).
app.use(express.static(FRONTEND, {
  maxAge: '7d',
  setHeaders(res, file) {
    if (file.endsWith('.html')) res.setHeader('Cache-Control', 'no-cache');
    else if (/\.(css|js)$/.test(file)) res.setHeader('Cache-Control', 'public, max-age=3600, must-revalidate');
  },
}));

app.get('/api/health', async (req, res, next) => {
  try { await pool.execute('SELECT 1'); res.json({ ok: true }); } catch (err) { next(err); }
});
app.use('/api', api);
app.use('/api', (req, res) => res.status(404).json({ error: 'Không tìm thấy API' }));
app.use(errorHandler);

app.listen(PORT, () => console.log(`Server đang chạy tại http://localhost:${PORT}`));
