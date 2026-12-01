# Bảng minh chứng 3 lớp cho từng chức năng (Front-end – Back-end – Database)

Báo cáo yêu cầu mỗi chức năng quan trọng có đủ 3 minh chứng. Bảng dưới chỉ rõ cần chụp/trích **ở đâu** trong mã nguồn.
Các câu SQL kiểm tra nằm trong `Database/queries_tieu_bieu.sql` (mục A). Đường dẫn API trong bảng đã đối chiếu với `Backend/server.js` (`app.use('/api', api)`) và `docs/API.md`.
Thanh toán là **mô phỏng**: không có cổng thật, không lưu thẻ/OTP thật; minh chứng là luồng `checkout → confirm → cancel` và bản ghi `thanh_toan.ma_giao_dich`.

| Chức năng | 1. Front-end (ảnh giao diện + code) | 2. Back-end (đoạn code xử lý) | 3. Database (ảnh bản ghi) |
|---|---|---|---|
| Đăng ký | Trang `#dang-ky` (`js/pages-public.js` → `Pages['dang-ky']`), form `A.forms.register` (`js/app.js`) | `Backend/routes/auth.js` → `POST /api/auth/register` (validate, bcrypt, INSERT `?`) | SQL A1 – bảng `nguoi_dung` |
| Đăng nhập / JWT | `#dang-nhap`, `A.forms.login`; JWT lưu `localStorage` (`js/data.js`) | `routes/auth.js` → `POST /api/auth/login`; `middleware/auth.js` | `nguoi_dung` (hash bcrypt) |
| Hồ sơ cá nhân | Tab "Hồ sơ" (`pages-account.js`), `A.forms.profile` | `routes/auth.js` → `PUT /api/auth/me` | SQL A1 |
| Tìm kiếm / lọc phòng | Trang chủ + bộ lọc (`pages-public.js` → `filterRooms`, `roomsInner`); frontend lọc trên snapshot `/api/bootstrap` | `routes/rooms.js` → `GET /api/rooms` → `services/rooms.js` → `searchRooms` | SQL B1 |
| Xem chi tiết phòng | `Pages.phong` (`#phong-<id>`) | `routes/rooms.js` → `GET /api/rooms/:id` | `phong`, `phong_tien_nghi`, `phong_dich_vu` |
| **CRUD phòng** (nhà cung cấp) | Tab "Phòng của tôi", `A.acts.roomForm`/`A.forms.room` | `routes/rooms.js` → `POST/PUT/PATCH/DELETE /api/rooms` | SQL A2 |
| Đặt phòng (giữ 30 phút) | Form `#bookForm`, `A.forms.book` | `routes/bookings.js` → `POST /api/bookings` (transaction + `FOR UPDATE`) | SQL A3 (`dat_phong.han_giu_phong`) |
| **Thanh toán mô phỏng (giao diện mới)** | Nút "Thanh toán" (`pages-account.js`), trang `#thanh-toan-<id>` và biên lai `#thanh-toan-thanh-cong` (`pages-payment.js`), xử lý `A.acts.pay` / `payConfirm` / `payCancel` (`app.js`) | `routes/payments.js` → `POST /api/payments/checkout`, `/confirm`, `/cancel`; `lib/payment.js` (phiên HMAC, thẻ/OTP thử, khóa sau 3 lần sai, idempotent) | SQL A3 (`thanh_toan`: `trang_thai`, `ma_giao_dich`, `so_tien`) |
| Thanh toán đơn (endpoint cũ, giữ tương thích) | Không được giao diện hiện tại gọi | `routes/bookings.js` → `POST /api/bookings/:id/pay` (nhận `ket_qua: "that_bai"`) | SQL A3 |
| Hủy đơn & hoàn tiền | Modal `A.acts.cancelBooking` (`app.js`) | `routes/bookings.js` → `POST /api/bookings/:id/cancel` (khách + admin) | SQL A4 |
| Đánh giá | Modal `A.acts.reviewForm` (`app.js`) | `routes/reviews.js` → `POST /api/reviews`, `GET /api/reviews` | SQL A5 |
| Quản trị người dùng (đổi vai trò, **khóa/mở khóa**, xóa) | Tab "Người dùng" (`pages-manage.js`) | `routes/admin.js` → `GET /api/admin/users`, `PATCH .../role`, `PATCH .../lock`, `DELETE ...` | SQL A6 |
| Duyệt phòng | Tab "Phòng" → nút "Duyệt" | `routes/admin.js` → `PATCH /api/admin/rooms/:id/duyet` | SQL A6 |
| **Kiểm duyệt đánh giá** (ẩn/hiện) | Tab "Đánh giá" (admin) | `routes/admin.js` → `PATCH /api/admin/reviews/:id/an` | SQL A5 (cột `an`) |
| CRUD tiện nghi / dịch vụ | Tab "Danh mục" (thêm, **sửa**, xóa) | `routes/admin.js` (vòng lặp `CATALOGS`) | bảng `tien_nghi`, `dich_vu` |
| Thống kê doanh thu | Tab "Tổng quan" (tự tính từ snapshot `/api/bootstrap`) | `GET /api/provider/statistics`, `GET /api/admin/statistics` | SQL B3 |
| **Kiểm thử cổng thanh toán** | — | `Backend/tests/payment.test.js` (38 khẳng định, CSDL giả trong bộ nhớ) | `thanh_toan` (mô phỏng bằng bản ghi giả) |

## Chương 5 – Bảo mật: nên trích đoạn code nào

| Mục báo cáo | Vị trí trong code |
|---|---|
| 5.4 Kiểm tra dữ liệu đầu vào | `Backend/lib/validate.js` (toàn bộ), cộng kiểm tra HTML5 ở form (`required`, `minlength`, `pattern`, `type="email"`) |
| 5.5 Nguy cơ SQL Injection | `Database/queries_tieu_bieu.sql` mục C (ví dụ `' OR '1'='1`) |
| 5.6 Biện pháp phòng chống | (1) Prepared Statement `pool.execute(sql, [values])` – `db.js`, mọi file `routes/*`, `services/*`; (2) whitelist cho `ORDER BY`, tên bảng (`services/rooms.js` → `order`, `routes/admin.js` → `CATALOGS`); (3) ép kiểu số/ngày/enum trong `validate.js`; (4) escape `%` `_` của LIKE (`likeEscape`) |
| 5.7 Minh chứng Prepared Statements | Chụp `routes/auth.js` (login: `SELECT * FROM nguoi_dung WHERE email=?`) và gửi thử `{"email":"' OR 1=1 --","mat_khau":"x"}` → trả `401`, không đăng nhập được |
| Bảo mật khác | bcrypt băm mật khẩu; JWT 8h; phân quyền `requireRole`; giới hạn tần suất đăng nhập (`lib/security.js`) và thanh toán (`routes/payments.js`, 30 lần/phút); header bảo mật (CSP, nosniff, X-Frame-Options); lỗi 500 không lộ chi tiết (`middleware/error.js`) |
| Bảo mật thanh toán mô phỏng | Phiên ký HMAC-SHA256, có hạn, gắn chủ đơn; số tiền lấy từ CSDL và đối chiếu lại ở bước xác nhận (`lib/payment.js`, `routes/payments.js`); không gửi/ghi số tiền do trình duyệt tự khai; không lưu thẻ/OTP |

Cách tự kiểm tra SQL Injection bằng `curl` (sau khi chạy server):

```bash
curl -i -X POST http://localhost:3000/api/auth/login -H "Content-Type: application/json" \
     -d "{\"email\":\"' OR 1=1 --\",\"mat_khau\":\"x\"}"        # => 401 Email hoặc mật khẩu không đúng
curl -i "http://localhost:3000/api/rooms?sort=asc;DROP%20TABLE%20phong"   # => 400 Tham số lọc không hợp lệ
```
