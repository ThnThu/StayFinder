# StayFinder frontend

Giao diện HTML/CSS/JavaScript thuần. Dữ liệu nghiệp vụ được tải từ backend Node.js/MySQL qua `/api`; trình duyệt chỉ lưu JWT để duy trì phiên đăng nhập.

## Chạy cùng backend

1. Cài MySQL và tạo cơ sở dữ liệu theo `Database/travel.sql`.
2. Trong `Backend`, chạy `npm install`.
3. Sao chép `Backend/.env.example` thành `Backend/.env`, rồi điền thông tin MySQL và một `JWT_SECRET` ngẫu nhiên.
4. Chạy `npm start` trong `Backend`.
5. Mở `http://localhost:3000`.

Không mở `index.html` trực tiếp bằng `file://`; backend cần phục vụ trang và API cùng origin. Nếu dùng Live Server, gọi API vẫn cần backend chạy ở cổng 3000 và cấu hình CORS.

## Tài khoản demo trong `travel.sql`

| Vai trò | Email | Mật khẩu |
| --- | --- | --- |
| Khách | `an.tran@gmail.com` | `antran1703` |
| Nhà cung cấp | `bixedo.e@gmail.com` | `bibanhbao3012` |
| Quản trị | `admin@example.com` | `admin123@` |

Mật khẩu trên chỉ là dữ liệu mẫu của đồ án. API băm mật khẩu bằng bcrypt và không trả trường `mat_khau` về trình duyệt.

## Cổng thanh toán giả lập

Từ "Chuyến đi của tôi", nút **Thanh toán** gọi `POST /api/payments/checkout`, mở trang `#thanh-toan-<id>` (`js/pages-payment.js`) để nhập thẻ thử và OTP thử, rồi gọi `POST /api/payments/confirm`; nút **Quay lại** gọi `POST /api/payments/cancel`. Đây là luồng **mô phỏng**: giao diện ghi rõ "Không phát sinh giao dịch thật", mã QR là SVG tự tạo, không tải SDK thanh toán và không gửi tiền/số thẻ thật tới bên thứ ba. Trang thanh toán và biên lai chỉ tồn tại trong bộ nhớ phiên (`S.checkout`, `S.receipt`), tải lại trang sẽ mất trạng thái hiển thị.
