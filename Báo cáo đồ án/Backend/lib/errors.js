/* Các hàm tạo lỗi có mã HTTP. middleware/error.js sẽ chuyển chúng thành JSON { error }. */
const make = (status, message) => Object.assign(new Error(message), { status });

module.exports = {
  invalid:   (m = 'Dữ liệu không hợp lệ')            => make(400, m),
  missing:   (m = 'Không tìm thấy dữ liệu')           => make(404, m),
  forbidden: (m = 'Không có quyền truy cập')          => make(403, m),
  conflict:  (m)                                      => make(409, m),
  unauth:    (m = 'Chưa xác thực')                    => make(401, m),
  // Bọc handler async để lỗi được chuyển cho errorHandler thay vì làm treo request.
  wrap: fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next),
};
