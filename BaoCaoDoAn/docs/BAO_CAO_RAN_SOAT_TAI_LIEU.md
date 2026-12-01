# Báo cáo rà soát và đồng bộ tài liệu dự án StayFinder

**Ngày rà soát:** 2026-11-28  
**Phạm vi:** 11 tệp Markdown trong gói tài liệu, đối chiếu với mã nguồn Front-end, Back-end, CSDL, hợp đồng API và kết quả kiểm thử.  
**Ràng buộc đã tuân thủ:** chỉ sửa tài liệu; không sửa mã nguồn, không chạy migration, không đổi schema, không xóa tài liệu gốc. Bản sao gốc được giữ tại `/tmp/opencode/stayfinder-doc-backup/`.

---

## 1. Phạm vi, nguồn căn cứ và cách rà soát

### 1.1. Tài liệu đã đọc và đối chiếu

| Nhóm | Tệp | Kết quả |
|---|---|---|
| Gốc / hướng dẫn | `README.md` | Đã cập nhật (cấu trúc `routes/`, `tests/`, migration, trạng thái tài liệu) |
| Thiết kế | `Define problem va design/define problem.md` | **Giữ nguyên** |
| Thiết kế | `Define problem va design/RATIFICATION.md` | **Giữ nguyên** |
| Thiết kế | `Wireframe/SRS.md` | **Giữ nguyên** |
| Đối chiếu đề cương | `docs/DOI_CHIEU_YEU_CAU_BAO_CAO.md` | Đã cập nhật |
| Hợp đồng API | `docs/API.md` | Đã cập nhật |
| Minh chứng | `docs/MINH_CHUNG.md` | Đã cập nhật |
| Hiệu năng | `docs/LIGHTHOUSE.md` | **Giữ nguyên** |
| Hướng dẫn | `Backend/README.md` | Đã cập nhật (thêm mục kiểm thử) |
| Hướng dẫn | `Database/README.md` | Đã cập nhật (thêm migration và trạng thái) |
| Hướng dẫn | `Front-end/Frontend/README.md` | Đã cập nhật (thêm cổng thanh toán giả lập) |

Nguồn sự thật: `Backend/server.js` (`app.use('/api', api)`), `Backend/routes/*.js`, `Backend/lib/payment.js`, `Backend/lib/validate.js`, `Backend/services/*.js`, `Backend/tests/payment.test.js`, `Backend/package.json`, `Database/travel.sql`, `Database/migration_thanh_toan_gia_lap.sql`, `Front-end/Frontend/js/*.js`, `Front-end/Frontend/index.html`.

### 1.2. Phương pháp

1. Đọc toàn bộ tài liệu, lập danh sách phát hiện sai lệch.
2. Phân tích mã nguồn Back-end/CSDL và Front-end độc lập (hai lượt kiểm tra chéo), sau đó đọc trực tiếp các tệp then chốt để xác nhận.
3. Chạy lại bộ kiểm thử thanh toán trong bộ nhớ (`node tests/payment.test.js`) — không đụng tới MySQL, không chạy migration.
4. Chỉ sửa tài liệu khi có căn cứ trực tiếp từ code/DB/test; nếu thiết kế và code mâu thuẫn thì **ghi lại cả hai**, không tự chọn nguồn và không sửa quyết định đã chốt.
5. Quét lại toàn bộ tài liệu một lượt trước khi kết luận (xem mục 9).

---

## 2. Đối chiếu sự thật đã xác minh (source of truth)

| Chủ đề | Kết quả xác minh | Căn cứ |
|---|---|---|
| Tiền tố API | Mọi route nằm sau `/api`; `GET /api/health` đăng ký trực tiếp; `/api/*` không khớp → `404` JSON | `server.js:38-42`, `middleware/error.js` |
| Định dạng lỗi | Bộ xử lý tập trung **chỉ** trả `{ "error": ... }`; `ma_phan_hoi` có trong kết quả thành công, không có trong body lỗi | `middleware/error.js:12-14`, `routes/payments.js:13,76` |
| Số lượng route | 45 handler bao gồm health (10 room/danh mục, 5 booking, 3 payment, 4 auth, 2 review, 1 bootstrap, 19 admin/provider) | `routes/api.js:5-11` và các `routes/*.js` |
| Đăng ký | Trả `{ token, user }` (tài liệu cũ chỉ ghi `user`); vai trò tự đăng ký chỉ `khach`/`nha_cung_cap`; bcrypt cost 10; JWT 8h | `routes/auth.js:12-37` |
| Phân quyền phòng | `GET /api/rooms`, `GET /api/rooms/:id` dùng `optionalAuth`: admin thấy mọi phòng, provider thấy phòng mình + `da_duyet`, còn lại chỉ `da_duyet` | `routes/rooms.js:12,32-48`, `services/rooms.js:25-29` |
| Sửa/xóa/đổi trạng thái phòng | Chủ sở hữu **hoặc admin** (`DELETE`, `PATCH .../trang-thai`); sửa phòng `da_duyet` → quay lại `cho_duyet` | `routes/rooms.js:65-100` |
| Đặt phòng | Transaction + `SELECT ... FOR UPDATE`; `cho_thanh_toan`, `han_giu_phong = NOW()+30 phút`; chặn trùng lịch theo `BLOCKING` | `routes/bookings.js:13-48`, `services/common.js:22` |
| Hết hạn / hoàn tất | **Không có cron**; chuẩn hóa lười trong `bootstrap`, danh sách, checkout, review, thống kê; hết hạn 30 phút → `het_han`, quá 12:00 ngày trả → `hoan_tat` | `services/common.js:24-28` |
| Hủy đơn | Cho `khach` **và** `quan_tri`; hoàn 100% (>48h), 50% (24–48h), admin bỏ qua 24h và hoàn 100%; route hủy **không** gọi chuẩn hóa | `routes/bookings.js:114-141` |
| Thanh toán giả lập | `checkout → confirm → cancel`; HMAC-SHA256; thẻ `...0018/0026/0034`, OTP `123456`; 3 lần sai → `429`; thất bại → `402` không ghi DB; thành công ghi `ma_giao_dich`, idempotent | `lib/payment.js`, `routes/payments.js:24-121`, `tests/payment.test.js` |
| CSDL | `travel.sql` đã có `thanh_toan.ma_giao_dich` + `_unique key`; migration chỉ dành cho DB cũ, chạy 1 lần; không migration nào được thực thi trong đợt này | `travel.sql:64-79`, `migration_thanh_toan_gia_lap.sql:1-7` |
| Frontend | SPA hash-route, tải snapshot `GET /api/bootstrap`, lọc/sắp xếp **tại trình duyệt**; các trang thanh toán dùng state trong bộ nhớ | `js/data.js`, `js/pages-public.js`, `js/pages-payment.js` |
| Kiểm thử | `node tests/payment.test.js` → **38 đạt / 0 không đạt**; `package.json` chỉ có `npm start`, không có `npm test`; CSDL giả, không test SQL thật | `Backend/package.json:6-8`, lần chạy lại ngày 2026-11-28 |
| Trạng thái phê duyệt | `SRS.md` là Draft v2.2; `RATIFICATION.md` ghi "chưa được ratification", chữ ký để trống | `Wireframe/SRS.md:4-18`, `RATIFICATION.md:5,110,121-141` |

---

## 3. Phân loại chức năng (A–E)

**Định nghĩa:** **A** = triển khai + có kiểm thử; **B** = triển khai nhưng chưa kiểm thử đầy đủ; **C** = làm một phần; **D** = chưa triển khai; **E** = ngoài phạm vi / giới hạn cố ý.

| # | Chức năng | Nhóm | Căn cứ / giải thích |
|---|---|---|---|
| 1 | Cổng thanh toán **mô phỏng** (`checkout`/`confirm`/`cancel`, thẻ thử, OTP, 402/429, idempotent, ghi mã giao dịch) | **A** | `routes/payments.js`, `lib/payment.js`; 38/38 khẳng định trong `tests/payment.test.js` |
| 2 | Endpoint thanh toán cũ `POST /api/bookings/:id/pay` (kèm `ket_qua: "that_bai"`) | **A** | `bookings.js:65-112`; được test thành công/thất bại/hết hạn/IDOR/trả lại `400` |
| 3 | Đăng ký, đăng nhập, JWT, hồ sơ, khóa tài khoản, giới hạn tần suất | **B** | `auth.js`, `middleware/auth.js`, `lib/security.js`; chưa có test tự động |
| 4 | Tìm kiếm / lọc / sắp xếp phòng, thành phố, tiện nghi, dịch vụ | **B** | `services/rooms.js`, `rooms.js`; frontend lọc trên snapshot, chưa test |
| 5 | Chi tiết phòng (quyền xem, đánh giá, ngày bị chặn) | **B** | `rooms.js:32-48`; chưa test |
| 6 | Đặt phòng + giữ 30 phút + kiểm tra trùng lịch | **B** | `bookings.js:13-48`; chỉ một phần (hết hạn) được test gián tiếp qua luồng thanh toán |
| 7 | Hủy đơn + hoàn tiền 100%/50%, hủy của admin | **B** | `bookings.js:114-141`; **không** nằm trong bộ test |
| 8 | Đánh giá: tạo, liệt kê công khai, ẩn/hiện | **B** | `reviews.js`, `admin.js:64-82`; chưa test; xóa đánh giá → xem #23 |
| 9 | CRUD phòng, đổi trạng thái, danh sách phòng của provider | **B** | `rooms.js:26-100`; chưa test |
| 10 | Duyệt phòng (API) | **B** | `admin.js:53-59`; chưa test; từ chối qua UI → #17 |
| 11 | Quản trị người dùng (đổi vai trò, khóa/mở, xóa) | **B** | `admin.js:13-46`; chưa test |
| 12 | CRUD tiện nghi / dịch vụ | **B** | `admin.js:84-127`; chưa test |
| 13 | Thống kê admin / provider | **B** | `admin.js:129-152`; chưa test; UI tự tính từ bootstrap thay vì gọi API |
| 14 | `GET /api/bootstrap`, `GET /api/health` | **B** | `bootstrap.js`, `server.js`; chưa test tự động |
| 15 | Admin override hủy/hoàn tiền (OQ-18) | **C** | Đã cho admin hủy với hoàn 100% và bỏ qua 24h, nhưng **chưa** có endpoint riêng, lý do bắt buộc, lịch sử can thiệp hay tỷ lệ hoàn tùy chọn |
| 16 | Tự động `het_han` / `hoan_tat` (BR13–BR14) | **C** | Có chuẩn hóa lười khi gọi endpoint, **không** có cron/timer nền như SRS mô tả |
| 17 | Từ chối phòng qua giao diện admin | **C** | API nhận `tu_choi`, UI chỉ có nút "Duyệt" (`pages-manage.js:55`, `app.js:226`) |
| 18 | "Địa điểm nổi bật / cơ sở lưu trú" | **C** | Có city chips + lưới phòng; không có thực thể cơ sở lưu trú riêng |
| 19 | Hiển thị chính sách hủy/hoàn tiền trên UI | **C** | Modal chỉ nêu chung chung, không hiện mốc 24h và số tiền hoàn (`app.js:170-175`) |
| 20 | Duyệt tài khoản Provider (OQ-08, SRS FR16) | **D** | Không có cột trạng thái tài khoản, không có endpoint duyệt/từ chối provider |
| 21 | Thực thể cơ sở lưu trú, nhiều phòng cùng loại, số lượng phòng (FR13–14, BR05) | **D** | `phong` là một chỗ ở, `loai_phong` là `VARCHAR`, không có bảng/số lượng |
| 22 | Lịch sử trạng thái đơn / lịch sử phê duyệt provider (FR19, BR12, SRS §9.2) | **D** | Không có bảng `BookingStatusHistory` / `ProviderApprovalHistory` |
| 23 | Xóa đánh giá (OQ-05 giá trị tạm) | **D** | Chỉ có ẩn/hiện |
| 24 | Test tự động cho auth, phòng, hủy đơn, đánh giá, thống kê, SQL thật | **D** | `tests/` chỉ có `payment.test.js`; không có script `npm test` |
| 25 | Tích hợp cổng thanh toán thật / ngân hàng / tiền thật | **E** | `SRS.md` §1.5 và `RATIFICATION.md` §1 loại trừ; code khẳng định không gọi API ngoài |
| 26 | Provider xác nhận / từ chối / hủy đơn | **E** | SRS v2.2 đã bỏ (OQ-10); code đúng thiết kế |
| 27 | Admin sửa chi tiết booking | **E** | SRS OQ-18 cấm rõ; code không có endpoint |
| 28 | Email/SMS/push, app di động, đa ngôn ngữ, bản đồ, chat, voucher, loyalty | **E** | `RATIFICATION.md` §1 "Ngoài phạm vi" |
| 29 | Lọc theo sao (OQ-21), AI concierge, wishlist, so sánh, promo/mã giảm giá | **E** | OQ-21 chưa đưa vào phạm vi; các tính năng còn lại chỉ có trong prototype `Wireframe/index.html` (thương hiệu "STAYVISTA TRAVEL"), không có trong ứng dụng |
| 30 | Đăng xuất qua API | **E** | Không có route logout; client xóa JWT — thỏa mãn SRS FR02 bằng cơ chế client |

> Nhóm **A chỉ gồm thanh toán mô phỏng** vì đây là khu vực duy nhất có bộ kiểm thử tự động. Các chức năng khác dù chạy đúng vẫn xếp **B** do thiếu bằng chứng kiểm thử; không được tự nâng lên A.

---

## 4. Các tài liệu đã cập nhật (kèm căn cứ)

| Tệp | Thay đổi | Căn cứ |
|---|---|---|
| `docs/API.md` | §1 bổ sung `402`, `429` và ghi chú `ma_phan_hoi` chỉ có ở response thành công; thêm §1.1 (`health`, `bootstrap`, không có logout) | `middleware/error.js`, `server.js`, `bootstrap.js` |
| `docs/API.md` | §2.1 sửa phạm vi hiển thị phòng theo `optionalAuth` | `routes/rooms.js:12,32-48` |
| `docs/API.md` | §2.3 + §8.3: admin được hủy, bỏ qua 24h, hoàn 100%; route hủy không gọi chuẩn hóa | `routes/bookings.js:114-141` |
| `docs/API.md` | §5.1 response đăng ký thêm `token` | `routes/auth.js:26-37` |
| `docs/API.md` | §6.1/6.5/6.6 sửa quyền; §6.7 bỏ tham số lọc không có | `routes/rooms.js` |
| `docs/API.md` | §8.4 bỏ `trang_thai`; §11.1/11.3/11.5 bỏ các filter không tồn tại; §11.10 đổi response thành `{users, rooms, bookings, revenue}` và công thức doanh thu trừ hoàn tiền | `routes/bookings.js:50-53`, `routes/admin.js:14-17,49-63,129-135` |
| `docs/API.md` | §11 thêm tóm tắt `PATCH .../role`, `DELETE .../users/:id`; §12 đổi thành "Chưa làm / làm một phần"; §13 thêm dòng `402`, `429` | `routes/admin.js:18-46`, §12 trước sửa |
| `docs/MINH_CHUNG.md` | Thay toàn bộ đường dẫn cũ bằng `/api/...`; tách luồng cổng giả lập và endpoint cũ; thêm dòng test; bổ sung bảo mật thanh toán | `server.js:41`, `routes/payments.js`, `lib/payment.js`, `tests/payment.test.js` |
| `docs/DOI_CHIEU_YEU_CAU_BAO_CAO.md` | Ghi nhận các lệch thiết kế/code mà **không sửa SRS**; thêm trạng thái kiểm thử và danh sách tài liệu đã đồng bộ | `SRS.md`, `RATIFICATION.md`, kết quả chạy test |
| `Database/README.md` | Thêm `migration_thanh_toan_gia_lap.sql`, `hinhanh.sql`, `queries_tieu_bieu.sql`; thêm trạng thái `dat_phong`/`thanh_toan` và cảnh báo không chạy migration sau khi nạp `travel.sql` | `Database/*.sql`, `travel.sql:64-79` |
| `Backend/README.md` | Thêm mục "Kiểm thử": lệnh `node tests/payment.test.js`, không có `npm test`, phạm vi và kết quả 38/38 | `tests/payment.test.js:2,150`, `package.json:6-8` |
| `README.md` | Cập nhật cây thư mục (`payments`, `tests`, migration, báo cáo mới); sửa câu "giữ nguyên" cũ | `routes/api.js:5-11`, cấu trúc thư mục thực tế |
| `Front-end/Frontend/README.md` | Thêm mô tả cổng thanh toán giả lập, các hash route và giới hạn state trong bộ nhớ | `js/app.js:143-169`, `js/pages-payment.js:25-95` |
| `docs/BAO_CAO_RAN_SOAT_TAI_LIEU.md` | Tệp mới — báo cáo này | Toàn bộ đợt rà soát |

> `docs/API.md` gốc ghi các filter (`vai_tro`, `bi_khoa`, `q`, `group_by`, `from/to` cho admin...) mà code không hỗ trợ. Đây là lỗi tài liệu, đã sửa theo code; không đổi code để khớp tài liệu.

---

## 5. Tài liệu giữ nguyên và lý do

| Tệp | Lý do giữ nguyên |
|---|---|
| `Define problem va design/RATIFICATION.md` | Là biên bản phê duyệt chính thức, hiện ghi **"chưa được ratification"**, chữ ký để trống, G-01…G-09 chưa đạt. Sửa nội dung sẽ làm sai lịch sử phê duyệt. Chỉ đối chiếu và ghi vào mục 6. |
| `Wireframe/SRS.md` | Bản **Draft v2.2**, đã chốt OQ-15…OQ-18 ngày 2026-11-12 theo Constitution V; chưa ratification nên không được tự đổi yêu cầu. Mọi lệch ghi tại `docs/DOI_CHIEU_YEU_CAU_BAO_CAO.md` và mục 6. |
| `Define problem va design/define problem.md` | Đã cập nhật quyết định "thanh toán trước" ngày 2026-11-12; nội dung còn đúng phạm vi. Không có căn cứ để đổi thêm. |
| `docs/LIGHTHOUSE.md` | Điểm số để trống có chủ đích ("nhóm phải tự đo"); không có số đo mới trong gói nên không được điền. Các thay đổi đã mô tả khớp với code. |
| `Wireframe/index.html` | Là prototype thiết kế (thương hiệu khác, `STAYVISTA TRAVEL`), không phải ứng dụng chạy; giữ làm minh chứng wireframe. |
| `Database/travel.sql`, `*.sql`, PDF | Không đổi schema, không chạy migration, không thay dữ liệu mẫu theo yêu cầu. |

---

## 6. Mâu thuẫn / điểm chưa thống nhất (chỉ ra, không tự chọn)

| # | Giữa | Mâu thuẫn | Xử lý trong báo cáo |
|---|---|---|---|
| 1 | SRS §9.1 / §8 dòng đầu vs code CSS | SRS ghi **Bootstrap**; code dùng CSS tự viết | Ghi mục 3.1: "HTML/CSS/JS thuần, không dùng Bootstrap". Không sửa SRS. |
| 2 | SRS FR01/FR16/OQ-08 vs CSDL | SRS yêu cầu Provider `PENDING/APPROVED/REJECTED`; code chỉ có `vai_tro` + `bi_khoa` | Xếp **D** (#20); ghi chương 8. Không thêm cột/schema. |
| 3 | SRS FR08/BR05 vs `phong` | SRS cho đặt nhiều phòng cùng loại; code một bản ghi `phong` = một chỗ ở, không có số lượng | Xếp **D** (#21); nêu hạn chế. |
| 4 | SRS FR19/BR12 vs `bookings.js` | SRS yêu cầu lý do bắt buộc + lịch sử can thiệp + không sửa chi tiết; code chỉ cho admin hủy/hoàn 100% | Xếp **C** (#15); ghi rõ phần đã có và phần thiếu. |
| 5 | SRS BR13/BR14 "tự động" vs `services/common.js` | SRS ngầm định tác vụ nền; code chuẩn hóa lười | Xếp **C** (#16); trình bày cơ chế thực tế trong chương 6, không đổi SRS. |
| 6 | SRS OQ-14 vs code sort | OQ-14 tạm ghi mặc định "giá tăng dần"; code mặc định "điểm trung bình giảm dần, rồi `ma_phong`" | OQ-14 **chưa ratification**; ghi là điểm cần nhóm xác nhận, không tự đổi code hay SRS. |
| 7 | Wireframe vs ứng dụng | Wireframe có AI concierge, wishlist, so sánh, bản đồ, voucher, thanh toán kiểu MoMo/VNPay — ứng dụng không có | Phân loại **E** (#29): prototype/tham khảo, không tính là chức năng thiếu. |
| 8 | Modal hủy UI vs chính sách backend | UI chỉ nói "khoản đã thanh toán chuyển sang hoàn tiền", không hiện mốc 24h/số tiền; backend từ chối <24h | Xếp **C** (#19) — hạn chế trình bày, không sửa code. |
| 9 | `docs/API.md` gốc vs code | Nhiều filter/query param và response shape không tồn tại | Đây là **lỗi tài liệu**, đã sửa theo code (mục 4); không phải mâu thuẫn thiết kế. |

> Không có mâu thuẫn nào bị "tự chọn nguồn" để áp đặt lên code. Các mục 1–8 được giữ nguyên hai chiều và đưa vào báo cáo để nhóm quyết định.

---

## 7. Khẳng định phạm vi thanh toán mô phỏng

- Hệ thống **KHÔNG tích hợp cổng thanh toán thật**, không kết nối ngân hàng, không xử lý tiền thật — đúng `SRS.md` §1.5 và `RATIFICATION.md` §1.
- `Backend/lib/payment.js:1-7` nêu rõ không gọi API/ngân hàng ngoài, không lưu thẻ hay OTP thật; `package.json` không có dependency gateway/HTTP client.
- Giao diện ghi rõ "MÔ PHỎNG · Không phát sinh giao dịch thật", "QR GIẢ LẬP", "biên lai giao dịch mô phỏng"; QR là SVG tự tạo trên trình duyệt, không mở bằng app ngân hàng (`js/pages-payment.js:3-23,36-37,57,80`).
- Dữ liệu thử nghiệm: OTP `123456`; thẻ `9704000000000018` → thành công, `...0026` → `51`, `...0034` → `62`; sai OTP → `13`; 3 lần sai → `429`.
- Bảo mật: phiên ký HMAC-SHA256, có hạn tối đa 15 phút (và không vượt hạn giữ phòng), kiểm tra chủ phiên; số tiền lấy từ CSDL, đối chiếu lại ở bước xác nhận; giao dịch thất bại **không** ghi đè trạng thái; gửi lặp cùng phiên trả kết quả cũ (idempotent).
- CSDL chỉ lưu `thanh_toan.ma_giao_dich` (mã mô phỏng), **không** lưu số thẻ/OTP.
- Mọi tài liệu đã được quét lại để đảm bảo không có câu nào tuyên bố thanh toán thật (xem mục 9).

---

## 8. Kết quả kiểm thử và giới hạn bằng chứng

| Hạng mục | Kết quả |
|---|---|
| Lệnh chạy | `cd Backend && node tests/payment.test.js` |
| Lần chạy trong đợt rà soát | **38 đạt / 0 không đạt** |
| Bao phủ | checkout (auth, IDOR, hạn giữ phòng, payload phiên, thẻ thử), giả mạo HMAC/sửa số tiền, phiên người khác, hết hạn, `402` (`51`/`62`/`13`), khóa `429`, tạo phiên mới, thành công + lưu phương thức, idempotent, `cancel` (`24`) không đổi trạng thái, endpoint cũ `/pay` |
| Không bao phủ | auth, CRUD phòng/tìm kiếm, tạo/hủy đơn, đánh giá, admin/provider, thống kê, **SQL thật trên MySQL/MariaDB** |
| Điều kiện test | CSDL giả trong bộ nhớ + stub `bcrypt`; không cần MySQL; không chạy migration; không đụng CSDL thật |
| Script | `package.json` chỉ có `npm start`; **không có `npm test`** — phải gọi trực tiếp |
| Frontend | Không có test tự động, không có `data-testid`; kiểm chứng bằng đọc mã nguồn + các kịch bản thủ công mô tả trong `docs/LIGHTHOUSE.md` |
| Lighthouse | `docs/LIGHTHOUSE.md` để trống điểm số đúng thiết kế; **không** tự điền số liệu |
| Migration | **Không chạy**; `travel.sql` đã chứa cột/khóa tương ứng |

---

## 9. Kiểm tra lại toàn bộ tài liệu và kết luận

### 9.1. Các lượt quét lại đã thực hiện

1. **Đường dẫn API lỗi thời:** tìm `POST /register`, `POST /login`, `PUT /me`, `GET /rooms`, `GET /me`, `/provider/statistics`, `/admin/rooms/:id/duyet` không có tiền tố `/api` → **0 kết quả sai**; các kết quả còn lại đều là `/api/...` hợp lệ.
2. **Tuyên bố thanh toán thật:** tìm `thanh toán thật`, `cổng thanh toán thật`, `tích hợp.*thanh toán`, `VNPay`, `MoMo`, `ngân hàng`, `thẻ thật`, `OTP thật` → chỉ còn các câu **phủ định/ranh giới** trong `API.md`, `MINH_CHUNG.md`, `DOI_CHIEU_YEU_CAU_BAO_CAO.md`.
3. **Tham số lọc hư:** tìm `Request (query params, tùy chọn)`, `group_by=month`, `doanh_thu_theo_thang` → chỉ còn đúng 3 chỗ có filter thật (`/bookings/provider`, `/provider/statistics`, `/admin/reviews`).
4. **Mã lỗi:** `402`, `429` đã có ở cả §1, §8.2.1 và §13 của `API.md`; response đăng ký có `token`.
5. **Tài liệu phê duyệt:** `diff` với bản sao → `SRS.md`, `define problem.md`, `RATIFICATION.md`, `LIGHTHOUSE.md` **giữ nguyên từng byte**.
6. **Test:** chạy lại `node tests/payment.test.js` → `38 đạt / 0 không đạt`.
7. **Căn cứ code:** đối chiếu chéo hai lượt phân tích Back-end/CSDL và Front-end với các tệp nguồn then chốt; các dòng trích dẫn trong báo cáo khớp.

### 9.2. Kết luận

**PASS — đã đồng bộ tài liệu với mã nguồn/CSDL/API/kiểm thử ở mức có căn cứ.**

Phạm vi PASS được hiểu cụ thể như sau:

- Các sai lệch **có căn cứ code** đã được sửa trong tài liệu hướng dẫn/đối chiếu/minh chứng.
- Các sai lệch **thuộc quyết định thiết kế chưa ratification** chỉ được ghi nhận (mục 6), không tự sửa SRS hay biên bản phê duyệt.
- Thanh toán được mô tả nhất quán là **mô phỏng** ở toàn bộ tài liệu; không có tuyên bố tích hợp cổng thật.
- Điểm **chưa đạt để hoàn thiện dự án** (không phải lỗi rà soát tài liệu, nằm ở mục 3 nhóm C/D và mục 6): duyệt tài khoản Provider, lịch sử can thiệp Admin, thực thể cơ sở lưu trú/số lượng phòng, tác vụ nền, xóa đánh giá và test tự động ngoài thanh toán. Nhóm cần đưa vào chương 8 của báo cáo đồ án thay vì coi là đã xong.

> Không đánh dấu PASS cho các chức năng nhóm B/C/D; PASS ở đây chỉ áp dụng cho **quá trình rà soát và đồng bộ tài liệu** theo các ràng buộc đã nêu.
