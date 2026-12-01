# Database

## Tệp trong thư mục

- `travel.sql`: script khởi tạo cơ sở dữ liệu `travel` (schema + dữ liệu mẫu + truy vấn mẫu). Bản này **đã có** cột `thanh_toan.ma_giao_dich` và khóa `uq_thanh_toan_giao_dich`.
- `migration_thanh_toan_gia_lap.sql`: nâng cấp **CSDL đang chạy** cho cổng thanh toán giả lập bằng cách thêm đúng cột/khóa nói trên; chạy **đúng một lần**, chỉ khi CSDL cũ chưa có cột. **Không chạy** sau khi đã nạp lại `travel.sql` (sẽ báo trùng cột/khóa).
- `hinhanh.sql`: cập nhật đường dẫn `hinh_anh` mẫu cho các phòng 1–8 (`images/p1.jpg` … `images/p8.jpg`); không nằm trong `travel.sql`.
- `queries_tieu_bieu.sql`: các truy vấn minh chứng A1–A6, B1–B4 và ví dụ SQL Injection cho chương 5; **không** được backend gọi lúc chạy.

## Cách sử dụng

```bash
mysql -u <user> -p < Database/travel.sql
```

Script sẽ `DROP DATABASE IF EXISTS travel` rồi tạo lại toàn bộ schema và dữ liệu mẫu. Nếu muốn giữ dữ liệu cũ, **đừng nạp lại script này**; hãy chạy `migration_thanh_toan_gia_lap.sql` một lần để bổ sung cột `ma_giao_dich`.

## Lưu ý về trạng thái và thanh toán

- `dat_phong.trang_thai`: `cho_thanh_toan` → `da_xac_nhan` → `hoan_tat`; có thể chuyển sang `da_huy` hoặc `het_han`.
- `thanh_toan.trang_thai`: `chua_thanh_toan` → `da_thanh_toan` → `da_hoan_tien`.
- `thanh_toan.ma_giao_dich` lưu mã giao dịch **mô phỏng** do backend phát sinh; cổng thanh toán không lưu số thẻ hay OTP thật. Các luồng này được kiểm thử bằng `Backend/tests/payment.test.js` (CSDL giả trong bộ nhớ).

## Dữ liệu mẫu: tài khoản đăng nhập

Mật khẩu trong bảng `nguoi_dung.mat_khau` được lưu dưới dạng hash **bcrypt** (bcryptjs, cost 10). Mật khẩu gốc tương ứng để đăng nhập:

| Vai trò | Họ tên | Email | Mật khẩu gốc |
|---|---|---|---|
| Khách hàng | Nghiêm Sơn Hoàng | hoangdaiban@gmail.com | hoangbakhi5406 |
| Khách hàng | Trần Thị Diệu An | an.tran@gmail.com | antran1703 |
| Nhà cung cấp | An Khánh Huy | bixedo.e@gmail.com | bibanhbao3012 |
| Nhà cung cấp | Phạm Thu Dung | dung.pham@example.com | dungpham007 |
| Quản trị viên | Quản trị viên | admin@example.com | admin123@ |

> Lưu ý: đây chỉ là dữ liệu mẫu phục vụ phát triển/kiểm thử. Khi triển khai thực tế cần thay mật khẩu và không lưu mật khẩu gốc trong mã nguồn.
