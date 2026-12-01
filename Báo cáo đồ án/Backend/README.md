# Backend API

## Cài đặt

Yêu cầu Node.js 20+ và MySQL. Tạo database bằng `../Database/travel.sql`, rồi sao chép `.env.example` thành `.env`. Điền `DB_HOST`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` và một `JWT_SECRET` ngẫu nhiên, dài.

`travel.sql` xóa database `travel` cũ trước khi tạo schema và dữ liệu demo. Chỉ chạy trên database mới hoặc sau khi đã sao lưu. Với database đã có dữ liệu, chạy `../Database/migration_thanh_toan_gia_lap.sql` một lần để thêm cột `thanh_toan.ma_giao_dich` (không xóa dữ liệu).

Trong thư mục `Backend`, chạy:

```bash
npm install
npm start
```

Express phục vụ frontend và API cùng origin tại `http://localhost:3000`. Kiểm tra kết nối DB bằng `GET /api/health`.

## Kiểm thử

```bash
node tests/payment.test.js
```

`package.json` **chưa có script `npm test`**, phải gọi trực tiếp như trên. Bộ test dùng CSDL giả trong bộ nhớ và stub `bcrypt`, nên không cần MySQL nhưng **không kiểm tra SQL thật**; phạm vi là luồng thanh toán mô phỏng (`/api/payments/checkout|confirm|cancel` và endpoint cũ `/api/bookings/:id/pay`). Kết quả kỳ rà soát: 38 khẳng định đạt / 0 không đạt. Các chức năng khác (auth, phòng, hủy đơn, đánh giá, thống kê) chưa có test tự động.

## Kết nối frontend

- `GET /api/bootstrap` nạp dữ liệu ban đầu theo quyền của phiên.
- `POST /api/auth/register`, `POST /api/auth/login`, `GET/PUT /api/auth/me`.
- `GET /api/rooms`, `GET /api/rooms/:id`, `POST/PUT/DELETE /api/rooms` và quản lý trạng thái/duyệt.
- `POST /api/bookings`, `POST /api/bookings/:id/pay` (giữ tương thích, nhận thêm `ket_qua: "that_bai"`), `POST /api/bookings/:id/cancel`.
- Cổng thanh toán giả lập: `POST /api/payments/checkout`, `/confirm`, `/cancel` (xem chi tiết mục 8.2.1 của `../docs/API.md`).
- `POST /api/reviews`, endpoint quản trị người dùng và danh mục.

Frontend đính kèm gọi API thay cho các thao tác ghi `localStorage`. Tài liệu endpoint chi tiết hơn: `../docs/API.md`.

## Bảo mật (tóm tắt cho báo cáo chương 5)

- Mọi truy vấn dùng Prepared Statement (`pool.execute(sql, [giá_trị])`); `ORDER BY` và tên bảng chỉ lấy từ danh sách cố định.
- Kiểm tra đầu vào tập trung ở `lib/validate.js`; mật khẩu băm bcrypt; JWT hết hạn sau 8 giờ.
- Giới hạn 30 lần đăng nhập/đăng ký mỗi 15 phút mỗi IP; header CSP, `X-Content-Type-Options`, `X-Frame-Options`.
- Không commit `.env` (đã có `.gitignore`). Server từ chối khởi động nếu thiếu `JWT_SECRET` hoặc quá ngắn.

Endpoint bổ sung: `PATCH /api/admin/users/:id/lock`, `GET /api/admin/reviews`, `PATCH /api/admin/reviews/:id/an`, `PUT /api/admin/tien-nghi/:id`, `PUT /api/admin/dich-vu/:id`, `GET /api/provider/statistics`.
