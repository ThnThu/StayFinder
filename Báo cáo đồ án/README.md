# StayFinder — kết nối frontend và backend

Frontend đang được phục vụ trực tiếp bởi Express; frontend tải dữ liệu qua API và không còn dùng `localStorage` làm nguồn dữ liệu nghiệp vụ. Trình duyệt chỉ lưu JWT đăng nhập.

## Chạy dự án trên Windows

1. Cài Node.js 20 trở lên và MySQL.
2. Tạo database theo `Database/travel.sql`.
3. Mở terminal trong thư mục `Backend` và chạy `npm install`.
4. Sao chép `.env.example` thành `.env`, cập nhật thông tin MySQL và đặt `JWT_SECRET` thành chuỗi ngẫu nhiên dài.
5. Chạy `npm start` trong `Backend`.
6. Mở `http://localhost:3000`.

**Cảnh báo:** `Database/travel.sql` có lệnh `DROP DATABASE IF EXISTS travel`, sẽ xóa database `travel` hiện có trước khi tạo lại. Chỉ chạy trên database đồ án mới hoặc sau khi đã sao lưu.

## Cấu trúc mã nguồn

```
Backend/
  server.js            khởi động Express, header bảo mật, nén gzip, phục vụ frontend
  db.js                pool MySQL (mysql2, Prepared Statement)
  lib/                 errors.js (lỗi HTTP) · validate.js (kiểm tra đầu vào) · security.js (header, gzip, rate limit)
  middleware/          auth.js (JWT + phân quyền) · error.js (xử lý lỗi tập trung)
  services/            truy vấn dùng chung: tìm phòng, đơn đặt phòng, chuẩn hóa trạng thái
  routes/              auth · rooms · bookings · payments · reviews · admin · bootstrap (gộp ở api.js)
  tests/               payment.test.js (kiểm thử cổng thanh toán giả lập, chạy bằng `node tests/payment.test.js`)
Front-end/Frontend/    index.html, css/, js/ (data → ui → pages-* → app)
Database/              travel.sql (schema + dữ liệu mẫu), queries_tieu_bieu.sql (SQL cho báo cáo), migration_thanh_toan_gia_lap.sql
docs/                  API.md · MINH_CHUNG.md · LIGHTHOUSE.md · DOI_CHIEU_YEU_CAU_BAO_CAO.md · BAO_CAO_RAN_SOAT_TAI_LIEU.md
```

## Cổng thanh toán giả lập

Khách bấm **Thanh toán** trong "Chuyến đi của tôi" → hệ thống tạo phiên và mở trang cổng thanh toán: xem lại mã đơn, chỗ ở, ngày, số đêm/khách, tổng tiền; chọn phương thức hiện có (hoặc QR minh họa), nhập thẻ thử + OTP thử rồi bấm **Xác nhận thanh toán**. Có nút **Quay lại** để hủy phiên; đơn vẫn giữ chỗ tới hạn.

| Thẻ thử nghiệm (OTP `123456`) | Kết quả |
|---|---|
| `9704000000000018` | Thành công (mã `00`), đơn chuyển `da_xac_nhan`, có mã giao dịch |
| `9704000000000026` | Thất bại (mã `51`): không đủ số dư |
| `9704000000000034` | Thất bại (mã `62`): thẻ bị khóa |

Không có tiền thật, không gọi dịch vụ ngoài, không lưu số thẻ/OTP. CSDL đang chạy cần nâng cấp một lần: `mysql -u <user> -p <db> < Database/migration_thanh_toan_gia_lap.sql` (chỉ thêm cột `thanh_toan.ma_giao_dich`). Nếu nạp lại `Database/travel.sql` thì bản mới đã gồm cột này.

## Tài khoản demo

Các tài khoản được tạo từ `Database/travel.sql`:

| Vai trò | Email | Mật khẩu |
| --- | --- | --- |
| Khách | `an.tran@gmail.com` | `antran1703` |
| Nhà cung cấp | `bixedo.e@gmail.com` | `bibanhbao3012` |
| Quản trị | `admin@example.com` | `admin123@` |

## Luồng đã nối

- Đăng nhập/đăng ký, JWT, hồ sơ và mật khẩu băm bcrypt.
- Tìm phòng, xem tiện nghi/dịch vụ, đánh giá và khoảng ngày đã giữ.
- Đặt phòng có kiểm tra sức chứa, ngày trùng, giữ phòng 30 phút; thanh toán mô phỏng và hủy theo chính sách API.
- Nhà cung cấp đăng/sửa phòng và xem các lượt đã xác nhận (không duyệt hoặc hủy đơn).
- Quản trị quản lý người dùng (đổi vai trò, khóa/mở khóa, xóa), trạng thái phòng, duyệt phòng, kiểm duyệt đánh giá, CRUD tiện nghi và dịch vụ.

API được gộp ở `Backend/routes/api.js` và triển khai trong `Backend/routes/*`; mô tả nghiệp vụ tham khảo ở `docs/API.md`. Các tài liệu thiết kế gốc (`SRS.md`, `define problem.md`, `RATIFICATION.md`) được giữ nguyên; các tài liệu hướng dẫn/minh chứng đã được rà soát, đối chiếu mã nguồn (chi tiết tại `docs/BAO_CAO_RAN_SOAT_TAI_LIEU.md`).
