# SOFTWARE REQUIREMENTS SPECIFICATION (SRS)
# ỨNG DỤNG TÌM KIẾM VÀ ĐẶT CHỖ Ở DU LỊCH

**Phiên bản:** 2.2  
**Trạng thái:** Draft – đã chốt OQ-15…OQ-18 ngày 2026-11-12, sẵn sàng trình nhóm ratification  
**Backend:** Node.js  
**Database:** MySQL  
**Frontend:** HTML5, CSS3, JavaScript, Bootstrap

**Lịch sử thay đổi:**

| Phiên bản | Ngày | Nội dung |
|---|---|---|
| 2.1 | 2026-11-12 | Bản dự thảo trước khi rà soát chéo với Define Problem và Constitution |
| 2.2 | 2026-11-12 | Chuyển sang luồng thanh toán trước – giữ phòng; bỏ Provider xác nhận/từ chối đơn; bỏ trạng thái `REJECTED`, `REFUND_PENDING`, `SUSPENDED`; hủy đơn trực tiếp, hoàn tiền tự động; bổ sung quy tắc hết hạn giữ phòng (FR08–FR11, FR14–FR15, FR19, BR05–BR14, §6, §9.2, §10–§11) |
| 2.2 (bổ sung) | 2026-11-12 | Chốt OQ-15 (giữ phòng cố định 30 phút), OQ-16 (hoàn tiền 100%/50%/0% theo mốc 48h/24h), OQ-17 (tự động COMPLETED sau check-out), OQ-18 (Admin override Cancel/Refund khi tranh chấp, không sửa chi tiết booking) |

> **Lưu ý về trạng thái tài liệu:** Đây là bản Draft. Theo Constitution V, các quy tắc trong tài liệu này chỉ trở thành yêu cầu đã xác nhận sau khi nhóm ratification (xem `RATIFICATION.md`).

---

# 1. GIỚI THIỆU CHUNG

## 1.1. Mục đích tài liệu

Tài liệu mô tả các yêu cầu chức năng, yêu cầu phi chức năng, quy tắc nghiệp vụ và yêu cầu kỹ thuật của website tìm kiếm và đặt chỗ ở du lịch.

Tài liệu được sử dụng làm cơ sở cho quá trình phân tích, thiết kế, phát triển, kiểm thử và nghiệm thu hệ thống.

## 1.2. Mục tiêu hệ thống

Website hỗ trợ khách hàng tìm kiếm, lựa chọn và đặt chỗ ở phù hợp với nhu cầu du lịch. Đồng thời, hệ thống cung cấp công cụ để nhà cung cấp đăng tải và quản lý cơ sở lưu trú, phòng và đơn đặt phòng.

Các loại hình lưu trú:
- Khách sạn (Hotel).
- Homestay.
- Resort.
- Căn hộ du lịch (Apartment).

## 1.3. Đối tượng sử dụng

**Customer – Khách hàng:** Tìm kiếm, xem thông tin, đặt phòng, thanh toán mô phỏng, quản lý đơn và đánh giá.

**Provider – Nhà cung cấp:** Đăng ký tài khoản, chờ Admin phê duyệt, quản lý cơ sở lưu trú, phòng và giá; theo dõi (chỉ đọc) các đơn đặt phòng đã xác nhận thuộc cơ sở của mình sau khi được phê duyệt.

**Admin – Quản trị viên:** Quản lý tài khoản, phê duyệt nhà cung cấp, kiểm duyệt cơ sở lưu trú, giám sát đơn đặt phòng và nội dung hệ thống.

## 1.4. Phạm vi hệ thống

Hệ thống gồm hai khu vực giao diện chính:

### A. Customer Interface
- Trang chủ.
- Đăng ký, đăng nhập.
- Tìm kiếm và lọc chỗ ở.
- Xem chi tiết cơ sở lưu trú.
- Đặt phòng.
- Thanh toán mô phỏng.
- Quản lý đơn đặt phòng.
- Đánh giá và bình luận.

### B. Management Interface

**Provider Dashboard:**
- Quản lý thông tin cơ sở lưu trú.
- Quản lý phòng, giá, số lượng và tiện nghi.
- Theo dõi đơn đặt phòng đã xác nhận (chỉ đọc).

**Admin Dashboard:**
- Quản lý tài khoản.
- Phê duyệt tài khoản Provider.
- Kiểm duyệt cơ sở lưu trú.
- Giám sát đơn đặt phòng.
- Quản lý đánh giá và bình luận.

## 1.5. Phạm vi không bao gồm

- Tích hợp cổng thanh toán trực tuyến thực tế.
- Kết nối ngân hàng hoặc xử lý giao dịch tiền thật.
- Đồng bộ dữ liệu với nền tảng đặt phòng bên ngoài.
- Phát triển ứng dụng di động riêng biệt.
- Tích hợp bản đồ và định vị nâng cao.

---

# 2. YÊU CẦU CHỨC NĂNG

## 2.1. Quản lý tài khoản và xác thực

### FR01 – Đăng ký tài khoản

Hệ thống cho phép người dùng đăng ký tài khoản bằng:
- Họ và tên.
- Email.
- Số điện thoại.
- Mật khẩu.
- Vai trò đăng ký.

Yêu cầu xử lý:
- Các trường bắt buộc không được để trống.
- Email phải đúng định dạng và không trùng lặp.
- Mật khẩu phải đáp ứng yêu cầu bảo mật.
- Dữ liệu phải được kiểm tra trước khi lưu.

Đối với tài khoản Customer:
- Sau khi đăng ký thành công, tài khoản được phép sử dụng các chức năng dành cho khách hàng theo trạng thái tài khoản.

Đối với tài khoản Provider:
- Sau khi đăng ký, tài khoản được tạo với trạng thái PENDING.
- Provider phải chờ Admin phê duyệt.
- Khi được APPROVED, Provider mới được sử dụng các chức năng quản lý.
- Nếu bị REJECTED, tài khoản không được sử dụng chức năng quản lý dành cho Provider.

**Acceptance Criteria:**
- Email đã tồn tại không được đăng ký lại.
- Thông tin không hợp lệ phải hiển thị thông báo lỗi.
- Provider mới đăng ký không được truy cập chức năng quản lý trước khi được duyệt.
- Trạng thái tài khoản phải được lưu trong cơ sở dữ liệu.

### FR02 – Đăng nhập và đăng xuất

- Đăng nhập bằng email và mật khẩu.
- Hệ thống xác thực thông tin tài khoản.
- Chuyển người dùng đến giao diện tương ứng với vai trò.
- Người dùng có thể đăng xuất.

**Acceptance Criteria:**
- Thông tin hợp lệ cho phép đăng nhập.
- Thông tin không hợp lệ phải hiển thị thông báo phù hợp.
- Provider chưa được phê duyệt không được truy cập Provider Dashboard.
- Người dùng không thể truy cập chức năng ngoài quyền hạn.

### FR03 – Quản lý thông tin cá nhân

- Xem thông tin tài khoản.
- Cập nhật họ tên và số điện thoại.
- Quản lý thông tin cá nhân.

---

## 2.2. Trang chủ

### FR04 – Hiển thị trang chủ

Trang chủ hiển thị:
- Thông tin giới thiệu website.
- Thanh tìm kiếm.
- Địa điểm nổi bật.
- Cơ sở lưu trú nổi bật.

**Acceptance Criteria:**
- Các thành phần chính được hiển thị đầy đủ.
- Người dùng có thể thực hiện tìm kiếm.
- Chỉ hiển thị cơ sở lưu trú được Admin phê duyệt và đang được phép công khai.

---

## 2.3. Tìm kiếm và lọc chỗ ở

### FR05 – Tìm kiếm chỗ ở

Khách hàng có thể tìm kiếm theo:
- Địa điểm.
- Ngày nhận phòng.
- Ngày trả phòng.
- Số lượng khách.
- Loại hình lưu trú.

### FR06 – Lọc và sắp xếp

Hệ thống hỗ trợ:
- Lọc theo khoảng giá.
- Lọc theo loại hình lưu trú.
- Sắp xếp theo giá.

**Acceptance Criteria:**
- Kết quả phù hợp với điều kiện tìm kiếm.
- Ngày trả phòng phải sau ngày nhận phòng.
- Số lượng khách phải là số nguyên dương.
- Giá thấp nhất không được lớn hơn giá cao nhất.
- Nếu không có kết quả, hệ thống hiển thị thông báo phù hợp.

---

## 2.4. Chi tiết cơ sở lưu trú

### FR07 – Xem thông tin chi tiết

Thông tin hiển thị:
- Tên cơ sở.
- Hình ảnh.
- Địa chỉ.
- Loại hình lưu trú.
- Mô tả.
- Danh sách phòng.
- Giá phòng.
- Sức chứa.
- Tiện nghi.
- Đánh giá và bình luận.

**Acceptance Criteria:**
- Thông tin phải tương ứng với cơ sở được lựa chọn.
- Không hiển thị cơ sở chưa được phê duyệt hoặc đã bị ẩn.
- Khách hàng có thể xem thông tin phòng trước khi đặt.

---

## 2.5. Đặt phòng và thanh toán mô phỏng

### FR08 – Tạo đơn đặt phòng

Khách hàng có thể:
- Chọn cơ sở lưu trú.
- Chọn một loại phòng.
- Chọn số lượng phòng thuộc loại phòng đã chọn.
- Chọn ngày nhận phòng.
- Chọn ngày trả phòng.
- Nhập số lượng khách.
- Nhập thông tin khách hàng.
- Gửi yêu cầu đặt phòng.

Quy định:
- Một đơn đặt phòng chỉ được áp dụng cho một loại phòng.
- Không hỗ trợ chọn nhiều loại phòng khác nhau trong cùng một đơn.
- Khách hàng phải đăng nhập trước khi đặt phòng.
- Hệ thống phải kiểm tra khả dụng của phòng ngay khi tạo đơn.
- Số lượng khách không được vượt quá sức chứa theo số phòng đã chọn.
- Ngày nhận phòng không được nằm trong quá khứ.
- Ngày trả phòng phải sau ngày nhận phòng.

Khi yêu cầu hợp lệ:
- Hệ thống tạo đơn đặt phòng.
- Đơn có trạng thái PENDING_PAYMENT và giữ số phòng đã chọn trong thời gian chờ thanh toán.
- Thông tin đơn được lưu vào MySQL.
- Nếu khách hàng không thanh toán trong thời hạn giữ phòng **cố định 30 phút kể từ khi tạo đơn** (đã chốt – OQ-15), đơn tự động hủy (auto-cancel) sang trạng thái EXPIRED và nhả phòng.

**Acceptance Criteria:**
- Không tạo đơn nếu dữ liệu không hợp lệ.
- Không tạo đơn vượt quá số phòng khả dụng.
- Đơn mới được lưu thành công với trạng thái PENDING_PAYMENT.
- Mỗi đơn chỉ liên kết với một loại phòng.
- Phòng của đơn PENDING_PAYMENT được tính là đã bị chiếm cho đến khi thanh toán hoặc hết hạn.

### FR09 – Trạng thái đặt phòng do hệ thống xử lý

Provider có quyền:
- Xem danh sách đơn đặt phòng thuộc cơ sở của mình.
- Xem chi tiết đơn.
- Theo dõi các đơn đã CONFIRMED để chuẩn bị phục vụ.

Provider **không** có quyền xác nhận hoặc từ chối đơn đặt phòng.

Hệ thống tự động xử lý:
- Kiểm tra khả dụng khi tạo đơn; nếu không còn đủ phòng, không tạo đơn.
- Kiểm tra lại khả dụng khi khách hàng thanh toán; nếu không còn đủ phòng, không ghi nhận thanh toán thành công.
- Khi thanh toán thành công, đơn chuyển CONFIRMED.
- Khi hết thời hạn giữ phòng mà chưa thanh toán, đơn chuyển EXPIRED và nhả phòng.

### FR10 – Thanh toán mô phỏng

Hệ thống cung cấp chức năng mô phỏng thanh toán, không kết nối ngân hàng và không thực hiện giao dịch tiền thật.

Quy trình:
- Khách hàng xem thông tin và tổng chi phí của đơn.
- Khách hàng thực hiện thao tác thanh toán mô phỏng.
- Hệ thống kiểm tra trạng thái đơn trước khi cho phép thanh toán.
- Hệ thống kiểm tra lại khả dụng phòng trước khi ghi nhận thanh toán.
- Hệ thống cập nhật trạng thái thanh toán theo kết quả mô phỏng.

Các trạng thái thanh toán:
- UNPAID: Chưa thanh toán.
- PAID: Đã thanh toán mô phỏng.
- REFUNDED: Đã ghi nhận hoàn tiền mô phỏng.

**Acceptance Criteria:**
- Chỉ cho phép thanh toán đơn đang PENDING_PAYMENT và chưa hết thời hạn giữ phòng.
- Không cho phép thanh toán đơn đã EXPIRED, CANCELLED hoặc COMPLETED.
- Không ghi nhận thanh toán thành công nếu thao tác mô phỏng thất bại.
- Thanh toán thành công chuyển đơn sang CONFIRMED.
- Không có giao dịch ngân hàng hoặc tiền thật.
- Trạng thái thanh toán được lưu và liên kết với đơn đặt phòng.

### FR11 – Quản lý đơn đặt phòng của khách hàng

Khách hàng có thể:
- Xem danh sách đơn.
- Xem chi tiết đơn.
- Theo dõi trạng thái.
- Hủy đơn theo điều kiện nghiệp vụ.

Điều kiện hủy:
- Đơn PENDING_PAYMENT có thể được hủy.
- Đơn CONFIRMED được phép hủy nếu thời điểm hủy trước giờ nhận phòng ít nhất 24 giờ.
- Đơn EXPIRED, CANCELLED hoặc COMPLETED không được hủy thêm.
- Khách hàng hủy trực tiếp, không cần Admin phê duyệt.
- Nếu đơn đã PAID và được hủy hợp lệ, hệ thống tự động ghi nhận REFUNDED và tính số tiền hoàn theo BR10.

Quy tắc hoàn tiền mô phỏng (đã chốt – OQ-16):

| Thời điểm hủy so với giờ check-in | Tỷ lệ hoàn |
|---|---|
| Trước check-in hơn 48 giờ | 100% tổng giá đơn |
| Từ 24 giờ đến 48 giờ trước check-in | 50% tổng giá đơn |
| Dưới 24 giờ trước check-in | 0% (không được tự hủy; chỉ Admin override khi có tranh chấp – OQ-18) |

**Acceptance Criteria:**
- Khách hàng chỉ xem được đơn thuộc tài khoản của mình.
- Hệ thống từ chối yêu cầu hủy không đáp ứng điều kiện.
- Đơn hủy hợp lệ chuyển thành CANCELLED.
- Đơn đã thanh toán được hoàn tiền mô phỏng tự động (REFUNDED) với tỷ lệ đúng theo bảng trên.
- Hệ thống cập nhật tình trạng phòng sau khi đơn bị hủy hoặc hết hạn.
- Các thay đổi được lưu vào cơ sở dữ liệu.

---

## 2.6. Đánh giá và bình luận

### FR12 – Đánh giá cơ sở lưu trú

Khách hàng có thể:
- Đánh giá từ 1 đến 5 sao.
- Viết bình luận.
- Xem đánh giá của khách hàng khác.

Quy định:
- Chỉ khách hàng có đơn COMPLETED tương ứng mới được đánh giá.
- Nội dung phải được kiểm tra trước khi lưu.

**Acceptance Criteria:**
- Điểm đánh giá phải nằm trong khoảng 1–5.
- Đánh giá hợp lệ được lưu thành công.
- Đánh giá hiển thị đúng cơ sở lưu trú.

---

# 3. YÊU CẦU QUẢN LÝ DÀNH CHO NHÀ CUNG CẤP

## FR13 – Quản lý cơ sở lưu trú

Provider đã được Admin phê duyệt có thể:
- Thêm cơ sở lưu trú.
- Xem danh sách cơ sở của mình.
- Cập nhật thông tin.
- Xóa cơ sở theo điều kiện nghiệp vụ.

Thông tin gồm:
- Tên.
- Địa chỉ.
- Loại hình.
- Mô tả.
- Hình ảnh.
- Tiện nghi.

Quy định:
- Cơ sở mới được tạo có trạng thái PENDING.
- Cơ sở chỉ được công khai sau khi Admin phê duyệt.
- Cơ sở bị REJECTED được Admin xem xét theo từng trường hợp.
- Việc chỉnh sửa hoặc gửi lại yêu cầu kiểm duyệt phải tuân theo quyết định của Admin.
- Provider chỉ quản lý cơ sở thuộc quyền sở hữu của mình.

## FR14 – Quản lý phòng và giá

Provider có thể:
- Thêm phòng.
- Cập nhật phòng.
- Xóa phòng theo điều kiện.
- Quản lý giá.
- Quản lý số lượng.
- Cập nhật tình trạng phòng (cho phép/ngừng nhận đặt).
- Cập nhật tiện nghi.

**Acceptance Criteria:**
- Giá phòng phải lớn hơn 0.
- Số lượng phòng là số nguyên không âm.
- Sức chứa là số nguyên dương.
- Phòng ở trạng thái ngừng nhận đặt không xuất hiện như lựa chọn đặt mới.
- Không được cập nhật dữ liệu gây sai lệch các đơn hiện có.

## FR15 – Theo dõi đơn đặt phòng

Provider có thể:
- Xem danh sách đơn thuộc cơ sở của mình.
- Xem chi tiết đơn.
- Theo dõi các đơn đã CONFIRMED để chuẩn bị phục vụ.

Provider **không** có quyền xác nhận, từ chối hoặc hủy đơn đặt phòng.

**Acceptance Criteria:**
- Provider chỉ xem được đơn thuộc cơ sở mình quản lý.
- Provider không thay đổi được trạng thái đơn.
- Đơn của cơ sở khác bị từ chối truy cập.

---

# 4. YÊU CẦU QUẢN TRỊ HỆ THỐNG

## FR16 – Phê duyệt tài khoản Provider

Admin có thể:
- Xem danh sách tài khoản Provider chờ phê duyệt.
- Xem thông tin đăng ký.
- Phê duyệt tài khoản.
- Từ chối tài khoản.

Trạng thái:
- PENDING: Chờ phê duyệt.
- APPROVED: Đã được phê duyệt.
- REJECTED: Bị từ chối.

**Acceptance Criteria:**
- Provider PENDING không được truy cập chức năng quản lý.
- Khi APPROVED, tài khoản được cấp quyền Provider.
- Khi REJECTED, tài khoản không được sử dụng chức năng quản lý.
- Hệ thống lưu kết quả phê duyệt.

## FR17 – Quản lý tài khoản

Admin có thể:
- Xem danh sách tài khoản.
- Xem thông tin người dùng.
- Quản lý trạng thái tài khoản.
- Quản lý tài khoản Provider.

## FR18 – Kiểm duyệt cơ sở lưu trú

Admin có thể:
- Xem danh sách cơ sở lưu trú.
- Xem thông tin chi tiết.
- Phê duyệt hoặc từ chối cơ sở.
- Xem xét từng trường hợp cơ sở bị từ chối.

Trạng thái:
- PENDING: Chờ kiểm duyệt.
- APPROVED: Được công khai.
- REJECTED: Bị từ chối.

**Acceptance Criteria:**
- Chỉ cơ sở APPROVED được công khai.
- Kết quả kiểm duyệt được lưu.
- Khi từ chối, Admin cần ghi nhận lý do.
- Việc xử lý cơ sở REJECTED được thực hiện theo quyết định của Admin, không tự động chuyển trạng thái.

## FR19 – Giám sát đơn đặt phòng

Admin có thể:
- Xem tất cả đơn đặt phòng.
- Xem chi tiết đơn.
- Theo dõi trạng thái.
- Can thiệp trạng thái đơn khi cần thiết.

Quy định:
- Không có hàng đợi Admin duyệt yêu cầu hủy; khách hàng hủy trực tiếp theo FR11.
- Admin có quyền **override trạng thái đơn (Cancel/Refund)** khi có tranh chấp (đã chốt – OQ-18).
- Admin **không có quyền sửa chi tiết booking** (ngày ở, loại phòng, số phòng, số khách, tổng giá, thông tin khách).
- Mỗi lần can thiệp phải ghi nhận lý do.
- Hệ thống phải lưu người thực hiện, trạng thái trước đó, trạng thái sau khi thay đổi, số tiền hoàn (nếu có) và thời điểm thực hiện.
- Việc thay đổi trạng thái phải đảm bảo tính nhất quán của dữ liệu phòng và thanh toán.

**Acceptance Criteria:**
- Admin có thể xem tất cả đơn.
- Admin override được Cancel/Refund khi có tranh chấp, kèm lý do bắt buộc.
- Admin không sửa được chi tiết booking; mọi yêu cầu sửa chi tiết bị từ chối.
- Hệ thống ghi nhận lịch sử can thiệp.
- Không cho phép chuyển trạng thái tùy tiện nếu vi phạm quy tắc nghiệp vụ.
- Các thay đổi phải được lưu vào cơ sở dữ liệu.

## FR20 – Quản lý đánh giá và bình luận

Admin có thể:
- Xem danh sách đánh giá.
- Kiểm tra nội dung.
- Ẩn hoặc quản lý bình luận vi phạm.

---

# 5. QUY TẮC NGHIỆP VỤ

## BR01 – Tài khoản

Mỗi tài khoản được xác định bằng email duy nhất và có vai trò tương ứng.

## BR02 – Phê duyệt Provider

Provider chỉ được sử dụng chức năng quản lý sau khi được Admin phê duyệt.

## BR03 – Quyền sở hữu dữ liệu

Provider chỉ được thao tác trên cơ sở lưu trú và đơn đặt phòng thuộc quyền quản lý của mình.

## BR04 – Kiểm duyệt cơ sở lưu trú

Chỉ cơ sở APPROVED mới được công khai.

Cơ sở REJECTED được xử lý theo từng trường hợp bởi Admin.

## BR05 – Đặt phòng

Một đơn đặt phòng chỉ liên kết với một loại phòng.

Một đơn có thể đặt nhiều phòng cùng loại; số lượng phòng được chọn không được vượt quá số lượng còn khả dụng.

Ngày trả phòng phải sau ngày nhận phòng.

Đơn mới được tạo ở trạng thái PENDING_PAYMENT và giữ phòng cho đến khi thanh toán thành công hoặc hết thời hạn giữ phòng.

## BR06 – Kiểm tra khả dụng

Hệ thống kiểm tra số lượng phòng còn khả dụng trong toàn bộ khoảng thời gian lưu trú ngay khi tạo đơn và kiểm tra lại khi khách hàng thanh toán.

Các đơn PENDING_PAYMENT và CONFIRMED phải được tính vào số lượng phòng đã đặt.

Hệ thống phải ngăn việc đặt vượt quá số phòng thực tế, kể cả khi có nhiều yêu cầu được xử lý gần như đồng thời.

## BR07 – Trạng thái đặt phòng

Các trạng thái:
- PENDING_PAYMENT: Đã tạo đơn, đang giữ phòng, chờ thanh toán.
- CONFIRMED: Đã thanh toán thành công.
- CANCELLED: Đã hủy.
- COMPLETED: Đã hoàn thành lưu trú.
- EXPIRED: Hết thời hạn giữ phòng mà chưa thanh toán.

## BR08 – Điều kiện hủy

Đơn PENDING_PAYMENT được phép hủy.

Đơn CONFIRMED được phép hủy nếu trước giờ nhận phòng ít nhất 24 giờ.

Đơn EXPIRED, CANCELLED hoặc COMPLETED không được hủy thêm.

Khách hàng hủy trực tiếp; hệ thống không yêu cầu Admin phê duyệt yêu cầu hủy.

Tỷ lệ hoàn tiền mô phỏng khi hủy đơn đã thanh toán (đã chốt – OQ-16):
- Trước check-in hơn 48 giờ: hoàn 100% tổng giá đơn.
- Từ 24 giờ đến 48 giờ trước check-in: hoàn 50% tổng giá đơn.
- Dưới 24 giờ trước check-in: hoàn 0% và khách hàng không được tự hủy; chỉ Admin override khi có tranh chấp (BR12).

## BR09 – Thanh toán mô phỏng

Hệ thống chỉ ghi nhận kết quả thanh toán giả lập, không kết nối ngân hàng và không xử lý tiền thật.

Chỉ đơn PENDING_PAYMENT còn trong thời hạn giữ phòng mới được thanh toán.

Thanh toán thành công chuyển đơn sang CONFIRMED.

## BR10 – Hoàn tiền mô phỏng

Nếu đơn đã PAID và được hủy hợp lệ, hệ thống tự động ghi nhận REFUNDED và tính số tiền hoàn theo tỷ lệ đã chốt (OQ-16):
- Hủy trước check-in hơn 48 giờ: hoàn 100% tổng giá đơn.
- Hủy từ 24 giờ đến 48 giờ trước check-in: hoàn 50% tổng giá đơn.
- Hủy dưới 24 giờ trước check-in: hoàn 0% (chỉ áp dụng khi Admin override – BR12).

Số tiền hoàn được lưu cùng Payment và thời điểm hoàn tiền.

## BR11 – Đánh giá

Chỉ khách hàng có đơn COMPLETED mới được đánh giá cơ sở lưu trú tương ứng.

## BR12 – Can thiệp của Admin

Admin có quyền **override trạng thái đơn (Cancel/Refund)** khi có tranh chấp (OQ-18).

Admin **không có quyền sửa chi tiết booking** (ngày ở, loại phòng, số phòng, số khách, tổng giá, thông tin khách).

Mọi thao tác phải có lý do và được lưu trong lịch sử thay đổi (người thực hiện, trạng thái trước/sau, số tiền hoàn nếu có, thời điểm).

## BR13 – Hết hạn giữ phòng

Đơn PENDING_PAYMENT quá thời hạn giữ phòng **cố định 30 phút kể từ khi tạo đơn** (đã chốt – OQ-15) mà chưa thanh toán sẽ tự động hủy (auto-cancel) sang EXPIRED và nhả phòng.

Thời hạn giữ phòng được tính từ thời điểm tạo đơn.

## BR14 – Hoàn thành lưu trú

Đơn CONFIRMED tự động chuyển COMPLETED sau giờ check-out của ngày trả phòng (đã chốt – OQ-17; giờ check-out mặc định 12:00 – OQ-11).

---

# 6. MA TRẬN PHÂN QUYỀN

| Chức năng | Customer | Provider | Admin |
|---|---|---|---|
| Đăng ký tài khoản | Có | Có | Có |
| Đăng nhập | Có | Có | Có |
| Tìm kiếm chỗ ở | Có | Có | Có |
| Đặt phòng | Có | Không | Không |
| Thanh toán mô phỏng | Có | Không | Không |
| Hủy đơn của mình | Có điều kiện | Không | Can thiệp |
| Đánh giá | Có điều kiện | Không | Quản lý |
| Quản lý cơ sở | Không | Có điều kiện | Kiểm duyệt (không sửa nội dung) |
| Quản lý phòng, giá và tình trạng phòng | Không | Có điều kiện | Không (chỉ kiểm duyệt) |
| Theo dõi đơn (chỉ đọc) | Đơn của mình | Đơn của cơ sở mình | Can thiệp |
| Phê duyệt Provider | Không | Không | Có |
| Kiểm duyệt cơ sở | Không | Không | Có |
| Quản lý tài khoản | Không | Không | Có |
| Quản lý đánh giá | Không | Không | Có |

---

# 7. YÊU CẦU PHI CHỨC NĂNG

## NFR01 – Hiệu năng

Các thao tác tìm kiếm, xem chi tiết và quản lý dữ liệu phải có thời gian phản hồi hợp lý.

## NFR02 – Bảo mật

- Mật khẩu được băm bằng thuật toán phù hợp.
- Kiểm tra quyền truy cập tại Backend.
- Không để lộ thông tin xác thực.
- Kiểm tra và xác thực dữ liệu đầu vào.
- Ngăn người dùng truy cập dữ liệu không thuộc quyền hạn.

## NFR03 – Khả năng sử dụng

Giao diện dễ hiểu, các chức năng chính dễ tìm và thông báo rõ ràng.

## NFR04 – Tương thích

Hỗ trợ Chrome, Firefox và Edge.

## NFR05 – Responsive

Giao diện thích ứng với máy tính, máy tính bảng và điện thoại.

## NFR06 – Ổn định

Hệ thống xử lý lỗi hợp lý, hạn chế mất hoặc sai lệch dữ liệu.

## NFR07 – Khả năng bảo trì

Mã nguồn được tổ chức rõ ràng, dễ chỉnh sửa và mở rộng.

---

# 8. YÊU CẦU GIAO DIỆN

## 8.1. Customer Interface

- Trang chủ.
- Đăng nhập.
- Đăng ký.
- Tìm kiếm.
- Danh sách chỗ ở.
- Chi tiết chỗ ở.
- Đặt phòng.
- Thanh toán mô phỏng.
- Quản lý tài khoản.
- Lịch sử đặt phòng.
- Đánh giá.

## 8.2. Management Interface

### Provider Dashboard
- Trang tổng quan.
- Quản lý cơ sở lưu trú.
- Quản lý phòng, giá, số lượng và tiện nghi.
- Theo dõi đơn đặt phòng đã xác nhận (chỉ đọc).

### Admin Dashboard
- Trang tổng quan.
- Quản lý tài khoản.
- Phê duyệt Provider.
- Kiểm duyệt cơ sở lưu trú.
- Quản lý đơn đặt phòng.
- Quản lý đánh giá và bình luận.

---

# 9. YÊU CẦU KỸ THUẬT

## 9.1. Công nghệ

Frontend:
- HTML5.
- CSS3.
- JavaScript.
- Bootstrap.

Backend:
- Node.js.

Database:
- MySQL.

Các thư viện và framework bổ sung cần được thống nhất trong giai đoạn thiết kế.

## 9.2. Cơ sở dữ liệu dự kiến

| Bảng | Mục đích |
|---|---|
| Users | Thông tin tài khoản, vai trò và trạng thái |
| Providers | Hồ sơ nhà cung cấp |
| Accommodations | Thông tin cơ sở lưu trú |
| Rooms | Thông tin loại phòng, giá, số lượng |
| Bookings | Đơn đặt phòng, trạng thái, thời hạn giữ phòng (30 phút) và thời điểm hoàn thành dự kiến |
| Payments | Trạng thái thanh toán mô phỏng, số tiền thanh toán, số tiền hoàn và thời điểm hoàn tiền |
| Reviews | Đánh giá và bình luận |
| Amenities | Danh mục tiện nghi |
| AccommodationAmenities | Quan hệ cơ sở lưu trú – tiện nghi |
| BookingStatusHistory | Lịch sử thay đổi trạng thái đơn |
| ProviderApprovalHistory | Lịch sử phê duyệt Provider |

Các bảng cần có khóa chính, khóa ngoại và ràng buộc dữ liệu phù hợp.

## 9.3. Quan hệ dữ liệu dự kiến

- Users – Providers: Một tài khoản Provider có hồ sơ nhà cung cấp.
- Providers – Accommodations: Một Provider quản lý nhiều cơ sở lưu trú.
- Accommodations – Rooms: Một cơ sở có nhiều loại phòng.
- Users – Bookings: Một khách hàng có nhiều đơn đặt phòng.
- Rooms – Bookings: Một loại phòng có thể xuất hiện trong nhiều đơn ở các khoảng thời gian khác nhau.
- Bookings – Payments: Một đơn có thông tin thanh toán mô phỏng.
- Users – Reviews: Một khách hàng có thể tạo nhiều đánh giá.
- Accommodations – Reviews: Một cơ sở có nhiều đánh giá.
- Bookings – BookingStatusHistory: Một đơn có nhiều bản ghi lịch sử trạng thái.

## 9.4. Yêu cầu xử lý dữ liệu

- Kết nối Node.js với MySQL.
- Hỗ trợ CRUD và truy vấn dữ liệu.
- Kiểm tra dữ liệu trước khi lưu.
- Sử dụng khóa ngoại và ràng buộc phù hợp.
- Sử dụng transaction cho các nghiệp vụ cần đảm bảo tính nhất quán.
- Lưu lịch sử thay đổi trạng thái đơn.
- Kiểm tra quyền truy cập tại Backend.

---

# 10. TIÊU CHÍ NGHIỆM THU TỔNG QUÁT

1. Người dùng đăng ký, đăng nhập và đăng xuất được.
2. Hệ thống phân quyền đúng ba vai trò.
3. Provider phải được Admin phê duyệt trước khi quản lý.
4. Khách hàng tìm kiếm, lọc và xem chi tiết chỗ ở được.
5. Khách hàng tạo được đơn với một loại phòng.
6. Hệ thống kiểm tra khả dụng khi tạo đơn và kiểm tra lại khi thanh toán.
7. Khách hàng thanh toán mô phỏng được; đơn chuyển CONFIRMED sau khi thanh toán.
8. Đơn không thanh toán trong thời hạn giữ phòng cố định 30 phút tự động chuyển EXPIRED và nhả phòng.
9. Khách hàng quản lý và hủy đơn theo điều kiện; đơn đã thanh toán được hoàn tiền mô phỏng tự động đúng tỷ lệ 100%/50%/0% theo mốc 48 giờ/24 giờ trước check-in.
10. Đơn CONFIRMED tự động chuyển COMPLETED sau giờ check-out của ngày trả phòng.
11. Provider quản lý được cơ sở, phòng, giá và theo dõi đơn (chỉ đọc).
12. Admin phê duyệt Provider và kiểm duyệt cơ sở lưu trú được.
13. Admin override được trạng thái đơn (Cancel/Refund) khi có tranh chấp, bắt buộc ghi lý do, không sửa được chi tiết booking; hệ thống lưu lịch sử.
14. Khách hàng đánh giá được sau khi hoàn thành lưu trú.
15. Dữ liệu được lưu trữ và truy xuất từ MySQL.
16. Giao diện đáp ứng trên các kích thước màn hình phổ biến.

---

# 11. CÁC QUYẾT ĐỊNH ĐÃ CHỐT VÀ CÂU HỎI CÒN LẠI

## 11.1. Quyết định đã chốt ngày 2026-11-12

1. Đơn CONFIRMED được hủy nếu thời điểm hủy trước giờ nhận phòng ít nhất 24 giờ (quy tắc 24 giờ chính thức).
2. Khách hàng thanh toán trước; đơn PENDING_PAYMENT giữ phòng và tự động chuyển EXPIRED khi hết thời hạn.
3. Một đơn chỉ gắn với một loại phòng nhưng có thể đặt nhiều phòng cùng loại.
4. Provider không xác nhận/từ chối đơn; chỉ theo dõi đơn đã CONFIRMED thuộc cơ sở của mình.
5. Khách hàng hủy đơn trực tiếp; không có hàng đợi Admin duyệt hủy.
6. Đơn đã PAID và hủy hợp lệ được hệ thống hoàn tiền mô phỏng tự động (REFUNDED).
7. Bỏ trạng thái REJECTED khỏi Booking, bỏ REFUND_PENDING khỏi Payment, bỏ SUSPENDED khỏi trạng thái Provider.
8. **OQ-15:** Thời hạn giữ phòng cố định **30 phút** kể từ khi tạo đơn PENDING_PAYMENT; quá hạn chưa thanh toán → tự động hủy (EXPIRED) và nhả phòng.
9. **OQ-16:** Hoàn tiền mô phỏng theo mốc: hủy trước check-in **hơn 48 giờ hoàn 100%**, **24–48 giờ hoàn 50%**, **dưới 24 giờ hoàn 0%**.
10. **OQ-17:** Đơn CONFIRMED tự động chuyển **COMPLETED** sau giờ check-out của ngày trả phòng.
11. **OQ-18:** Admin có quyền **override trạng thái đơn (Cancel/Refund)** khi có tranh chấp; **không có quyền sửa chi tiết booking**.

## 11.2. Câu hỏi còn lại cần nhóm xác nhận

| Mã | Câu hỏi | Giá trị tạm áp dụng |
|---|---|---|
| OQ-04 | Điều kiện được viết đánh giá? | Có ≥ 1 đơn COMPLETED; mỗi đơn đúng 1 đánh giá |
| OQ-05 | Quyền của Admin với đánh giá? | Xem tất cả, ẩn/hiện lại, xóa |
| OQ-06 | Provider chỉnh sửa chỗ ở/loại phòng đã APPROVED? | Quay về PENDING chờ kiểm duyệt lại |
| OQ-07 | Provider PENDING/REJECTED có đăng nhập được không? | Đăng nhập được nhưng bị chặn chức năng quản lý |
| OQ-09 | Trường dữ liệu tìm kiếm và bộ lọc cụ thể? | Từ khóa, ngày, số khách; lọc giá, loại hình, tiện nghi |
| OQ-11 | Giờ check-in/check-out chuẩn? | Check-in 14:00, check-out 12:00 |
| OQ-12 | Admin khóa/mở tài khoản Customer; lý do khi từ chối? | Có khóa/mở; lý do bắt buộc |
| OQ-13 | Ngôn ngữ giao diện? | Tiếng Việt |
| OQ-14 | Tiêu chí sắp xếp kết quả tìm kiếm? | Mặc định giá tăng dần; tùy chọn giá giảm dần |
| OQ-19 | Có vai trò Guest được tìm kiếm/xem chi tiết không? | Có, nhưng không đặt phòng/đánh giá |
| OQ-20 | Admin có được quản lý cơ sở lưu trú thay Provider không? | Chỉ kiểm duyệt, không sửa nội dung |
| OQ-21 | Có lọc theo xếp hạng sao không? | Chưa đưa vào phạm vi |
| OQ-22 | Mỗi đơn COMPLETED được viết bao nhiêu đánh giá? | Đúng 1 đánh giá |
| OQ-23 | Loại phòng có tổng số phòng = 0 được hiển thị/đặt không? | Được hiển thị nhưng không đặt được |

---

# 12. KẾT LUẬN

Hệ thống là nền tảng web hỗ trợ tìm kiếm và đặt chỗ ở du lịch, kết nối khách hàng với nhà cung cấp dịch vụ lưu trú.

Sản phẩm gồm hai khu vực giao diện chính: Customer Interface và Management Interface. Các chức năng được tổ chức theo ba vai trò Customer, Provider và Admin.

Tài liệu SRS là cơ sở để triển khai các giai đoạn tiếp theo: Specify, Design, Plan, Tasks, Implementation và Testing.