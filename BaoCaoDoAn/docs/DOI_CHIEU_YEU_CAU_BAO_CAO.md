# Đối chiếu mã nguồn với đề cương báo cáo đồ án

Đề cương yêu cầu 8 chương + phụ lục. Phần dưới nêu mỗi chương cần gì từ **mã nguồn** và hiện trạng sau khi chỉnh sửa.

| Chương | Yêu cầu liên quan tới code | Hiện trạng |
|---|---|---|
| 1–2 Giới thiệu, phân tích | Use case, kiến trúc, wireframe, ERD | Có `Wireframe/`, `Database/*.pdf`, `Define problem va design/` (cần đưa hình vào báo cáo) |
| 3 Front-end | Công nghệ, các trang, JS, **responsive**, minh chứng | HTML/CSS/JS thuần, SPA hash-route, 2 breakpoint (900px, 600px) – đã kiểm tra không tràn ngang ở 390px |
| 4 Back-end | Cấu trúc chương trình, request/response, nghiệp vụ, CRUD | **Đã tách** `api.js` (1 file nén dòng) thành `routes/` + `services/` + `lib/` để dễ giải thích và trích code |
| 5 CSDL & bảo mật | Sơ đồ, mô tả bảng, SQL tiêu biểu, validate, chống SQL Injection, Prepared Statements | Prepared Statements đã dùng đúng ở mọi nơi; **bổ sung** `lib/validate.js` kiểm tra tập trung, `Database/queries_tieu_bieu.sql` |
| 6 Triển khai | Cài đặt, cấu hình DB, chạy, hướng dẫn dùng | README đã cập nhật (gồm `.env.example`, `JWT_SECRET`) |
| 7 Lighthouse | Điểm trước/sau, ≥ 3 vấn đề, thay đổi cụ thể | **Đã sửa** các lỗi phổ biến (xem `docs/LIGHTHOUSE.md`); **điểm số nhóm phải tự đo** |
| 8 Kết luận | Chức năng chưa hoàn thiện, hạn chế | Xem danh sách bên dưới và bảng phân loại A–E trong `BAO_CAO_RAN_SOAT_TAI_LIEU.md` |

## Các lỗi/thiếu sót đã sửa trong mã
1. Admin không khóa/mở khóa được tài khoản, không kiểm duyệt đánh giá, không sửa tiện nghi/dịch vụ – dù `docs/API.md` và cột `bi_khoa`, `an` đã có → **đã thêm** (API + giao diện).
2. Validate đầu vào yếu: `loai_phong`, `trang_thai`, độ dài chuỗi, số điện thoại, ngày sinh, mã `:id` không kiểm tra ở server → **đã bổ sung** (`lib/validate.js`).
3. Admin có thể tự đổi vai trò của chính mình (mất quyền quản trị) → chặn.
4. Lỗi DB trong `authenticate` bị báo nhầm là 401 → trả 500 đúng bản chất.
5. Lỗi 500 trả nguyên `err.message` cho client → ẩn chi tiết, ghi log phía server.
6. Không giới hạn số lần đăng nhập, không có header bảo mật, `cors()` mở toàn bộ, thiếu kiểm tra biến môi trường khi khởi động → đã xử lý.
7. Đặt phòng không chặn ngày nhận trong quá khứ ở server (chỉ chặn ở frontend) → đã chặn.
8. Gói nộp chứa `Backend/.env` (mật khẩu MySQL, `JWT_SECRET`) và `node_modules` build cho Windows → loại khỏi gói, thêm `.gitignore`.

## Điểm lệch giữa tài liệu thiết kế và code (đã đối chiếu; giữ nguyên quyết định thiết kế)
> Không sửa `SRS.md`, `define problem.md` hay `RATIFICATION.md`: đây là bản Draft đã chốt quyết định và biên bản phê duyệt chưa ký. Mọi lệch được **ghi nhận ở đây** và trong `BAO_CAO_RAN_SOAT_TAI_LIEU.md` để trình bày ở chương 8, không tự ý đổi yêu cầu.

- `SRS.md` ghi **Bootstrap**, code dùng CSS tự viết (`Front-end/Frontend/css/style.css`) → **điểm lệch kỹ thuật**, trình bày trong mục 3.1 là "HTML/CSS/JS thuần, không dùng Bootstrap".
- `SRS.md` FR01/FR16: tài khoản Provider ở trạng thái PENDING chờ Admin duyệt; code có `vai_tro` + `bi_khoa` nhưng **không có cột trạng thái duyệt tài khoản** và không có endpoint duyệt Provider → ghi mục 8.2 là **chưa triển khai**; hiện chỉ có kiểm duyệt phòng (`phong.trang_thai_duyet`) và khóa/mở khóa.
- `SRS.md` FR08/BR05 cho phép "nhiều phòng cùng loại"; mô hình `phong` hiện tại **một phòng = một chỗ ở**, `loai_phong` là chuỗi, không có số lượng phòng → nêu trong hạn chế.
- `SRS.md` FR19/BR12 yêu cầu Admin override kèm **lý do bắt buộc và lịch sử can thiệp**; code mới dừng ở việc cho Admin gọi endpoint hủy với hoàn 100% → **làm một phần** (xem `docs/API.md` §2.3 và §12).
- `SRS.md` BR13/BR14 ghi "tự động" hết hạn/hoàn tất; code chuẩn hóa **lười** khi có endpoint được gọi, không có cron → nêu rõ cơ chế trong chương 6 (đúng hợp đồng `docs/API.md` §3).
- Thanh toán **chỉ mô phỏng** (đúng `SRS.md` §1.5): cổng `POST /api/payments/*` không gọi ngân hàng/API ngoài, thẻ và OTP thử nằm trong `Backend/lib/payment.js`. **Không được viết là tích hợp cổng thanh toán thật.**

## Trạng thái kiểm thử đã có căn cứ (đưa vào chương 7/8)
- `Backend/tests/payment.test.js`: 38 khẳng định, chạy `cd Backend && node tests/payment.test.js` (CSDL giả trong bộ nhớ, stub bcrypt) → **38 đạt / 0 không đạt** khi chạy lại trong đợt rà soát. `package.json` **không có script `npm test`**.
- Phạm vi test: mới chỉ phủ cổng thanh toán giả lập (checkout/confirm/cancel, thẻ thử, OTP, khóa sau 3 lần sai, idempotent, hết hạn giữ phòng, endpoint cũ `/bookings/:id/pay`). **Chưa** phủ đăng ký/đăng nhập, CRUD phòng, hủy đơn, đánh giá, thống kê và không kiểm tra SQL thật trên MySQL/MariaDB.
- CSDL: `travel.sql` đã có cột `thanh_toan.ma_giao_dich`; `Database/migration_thanh_toan_gia_lap.sql` chỉ dành cho CSDL đã chạy cũ, **không chạy lại** sau khi nạp `travel.sql`.

## Đã đồng bộ trong đợt rà soát
- `docs/API.md`: sửa đường dẫn/phân quyền/tham số lọc theo code, bổ sung mã `402`/`429`, response đăng ký có `token`, response thống kê admin đúng `{users, rooms, bookings, revenue}`, cập nhật mục "Chưa làm".
- `docs/MINH_CHUNG.md`: thay toàn bộ đường dẫn cũ (`/register`, `/login`, `/me`, `/bookings/:id/pay`...) bằng đường dẫn `/api/...` thực tế; tách luồng cổng giả lập và endpoint cũ; thêm dòng kiểm thử.
- `Database/README.md`, `Backend/README.md`, `README.md`, `Front-end/Frontend/README.md`: bổ sung migration/thanh toán giả lập và cách chạy test (xem chi tiết mục 4 của báo cáo rà soát).

## Phần KHÔNG nằm trong mã nguồn – nhóm phải tự làm
Trang bìa, phân công thành viên, mục lục, danh mục hình; ảnh chụp giao diện/DB/Lighthouse; điểm Lighthouse; đánh giá đóng góp từng thành viên; định dạng Word (Times New Roman 13, giãn dòng 1.3–1.5, lề trái 3cm, phải/trên/dưới 2cm, 25–40 trang); tên tệp `NhomXX_BaoCaoTongKet_Website.docx`; nộp kèm `.sql` và PDF.
