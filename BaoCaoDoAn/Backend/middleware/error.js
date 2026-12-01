/* Bộ xử lý lỗi tập trung: mọi lỗi trả về JSON { error }. Lỗi hệ thống (500) không lộ chi tiết ra ngoài. */
function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  let status = err.status || err.statusCode || 500;
  if (err.type === 'entity.parse.failed') status = 400;       // JSON gửi lên bị lỗi cú pháp
  if (err.type === 'entity.too.large') status = 413;

  if (status >= 500) {
    console.error(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl}`, err);
    return res.status(status).json({ error: 'Lỗi máy chủ nội bộ' });
  }
  const message = err.type === 'entity.parse.failed' ? 'Dữ liệu JSON không hợp lệ' : (err.message || 'Yêu cầu không hợp lệ');
  res.status(status).json({ error: message });
}

module.exports = errorHandler;
