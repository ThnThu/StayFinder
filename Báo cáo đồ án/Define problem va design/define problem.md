
# DEFINE PROBLEM
## Đề tài: Ứng dụng tìm kiếm và đặt chỗ ở du lịch kết nối khách hàng với nhà cung cấp dịch vụ

**Lịch sử thay đổi:** 2026-11-12 – Cập nhật theo quyết định nhóm: Customer thanh toán trước, đơn PENDING_PAYMENT giữ phòng; Provider không xác nhận/từ chối đơn mà chỉ theo dõi (chỉ đọc); hủy đơn trực tiếp và hoàn tiền mô phỏng tự động (§2.2, §4.1, FR12, BR5–BR6).

---

## 1. Problem Statement – Phát biểu bài toán

Hiện nay, nhu cầu tìm kiếm và đặt chỗ ở phục vụ du lịch ngày càng tăng. Tuy nhiên, khách hàng thường gặp khó khăn trong việc tìm kiếm nơi lưu trú phù hợp với ngân sách, vị trí, tiện nghi và nhu cầu cá nhân.

Bên cạnh đó, các nhà cung cấp dịch vụ lưu trú gặp khó khăn trong việc quảng bá cơ sở, cập nhật thông tin phòng, quản lý tình trạng phòng và tiếp nhận yêu cầu đặt chỗ từ khách hàng.

Vì vậy, cần xây dựng một ứng dụng web nhằm kết nối khách hàng với các nhà cung cấp dịch vụ lưu trú, hỗ trợ quá trình tìm kiếm, lựa chọn, đặt chỗ và quản lý dịch vụ trên cùng một nền tảng.

Hệ thống hướng đến việc đơn giản hóa quy trình đặt chỗ cho khách hàng, đồng thời cung cấp công cụ quản lý hiệu quả cho nhà cung cấp.

---

## 2. Target Users – Đối tượng sử dụng

Hệ thống có ba nhóm người dùng chính:

### 2.1. Khách hàng (Customer)

Là những người có nhu cầu tìm kiếm và đặt chỗ ở phục vụ du lịch.

Nhu cầu:
- Tìm kiếm chỗ ở theo địa điểm, ngày nhận phòng và ngày trả phòng.
- Lọc chỗ ở theo giá, loại hình lưu trú và tiện nghi.
- Xem thông tin chi tiết, hình ảnh và đánh giá.
- Gửi yêu cầu đặt phòng.
- Theo dõi trạng thái và lịch sử đặt phòng.
- Đánh giá dịch vụ sau khi sử dụng.

### 2.2. Nhà cung cấp dịch vụ (Provider)

Là cá nhân hoặc tổ chức sở hữu, kinh doanh các dịch vụ lưu trú như khách sạn, homestay, resort và căn hộ du lịch.

Nhu cầu:
- Đăng ký tài khoản nhà cung cấp.
- Đăng tải và quản lý thông tin cơ sở lưu trú.
- Quản lý hình ảnh, loại phòng, giá và số lượng phòng.
- Cập nhật tình trạng phòng.
- Theo dõi đơn đặt phòng đã xác nhận thuộc cơ sở của mình (chỉ đọc).
- Theo dõi hoạt động kinh doanh và đơn đặt phòng.

### 2.3. Quản trị viên (Admin)

Là người chịu trách nhiệm quản lý và kiểm soát hoạt động của hệ thống.

Nhu cầu:
- Quản lý tài khoản khách hàng và nhà cung cấp.
- Kiểm duyệt thông tin cơ sở lưu trú.
- Quản lý nội dung và đánh giá.
- Theo dõi hoạt động của hệ thống.
- Xử lý các nội dung vi phạm quy định.

---

## 3. Goals – Mục tiêu hệ thống

- Xây dựng nền tảng web kết nối khách hàng với nhà cung cấp dịch vụ lưu trú.
- Hỗ trợ khách hàng tìm kiếm và lựa chọn chỗ ở phù hợp.
- Cung cấp quy trình gửi và xử lý yêu cầu đặt phòng trực tuyến.
- Hỗ trợ nhà cung cấp quản lý cơ sở lưu trú, phòng và đơn đặt phòng.
- Cung cấp công cụ quản trị nhằm kiểm soát và duy trì hoạt động hệ thống.
- Xây dựng giao diện trực quan, thân thiện và dễ sử dụng.
- Đảm bảo hệ thống có khả năng hiển thị tốt trên máy tính và thiết bị di động.

---

## 4. Scope – Phạm vi dự án

### 4.1. Trong phạm vi (In Scope)

**A. Giao diện người dùng (Customer Interface)**

- Trang chủ giới thiệu và tìm kiếm chỗ ở.
- Đăng ký, đăng nhập và quản lý tài khoản.
- Tìm kiếm chỗ ở theo địa điểm.
- Lọc và sắp xếp theo giá, loại hình và tiện nghi.
- Xem thông tin chi tiết cơ sở lưu trú.
- Gửi yêu cầu đặt phòng.
- Theo dõi và quản lý lịch sử đặt phòng.
- Đánh giá và nhận xét dịch vụ.

**B. Giao diện quản lý (Management Interface)**

*Đối với nhà cung cấp (Provider):*
- Dashboard thống kê hoạt động.
- Quản lý thông tin cơ sở lưu trú.
- Thêm, sửa và xóa thông tin phòng.
- Quản lý giá và tình trạng phòng.
- Theo dõi đơn đặt phòng đã xác nhận (chỉ đọc).

*Đối với quản trị viên (Admin):*
- Dashboard tổng quan hệ thống.
- Quản lý tài khoản khách hàng và nhà cung cấp.
- Kiểm duyệt cơ sở lưu trú.
- Quản lý nội dung và đánh giá.
- Theo dõi hoạt động hệ thống.

### 4.2. Ngoài phạm vi (Out of Scope)

- Tích hợp thanh toán trực tuyến qua ngân hàng hoặc ví điện tử thực tế.
- Đồng bộ dữ liệu với các nền tảng đặt phòng bên ngoài.
- Tích hợp hệ thống quản lý khách sạn chuyên sâu.
- Phát triển ứng dụng di động riêng biệt.
- Tích hợp bản đồ và định vị nâng cao.

---

## 5. Functional Requirements – Yêu cầu chức năng

| Mã | Chức năng | Đối tượng |
|---|---|---|
| FR01 | Đăng ký, đăng nhập, đăng xuất | Tất cả |
| FR02 | Quản lý thông tin cá nhân | Customer |
| FR03 | Tìm kiếm chỗ ở | Customer |
| FR04 | Lọc và sắp xếp kết quả | Customer |
| FR05 | Xem chi tiết chỗ ở | Customer |
| FR06 | Gửi yêu cầu đặt phòng | Customer |
| FR07 | Theo dõi lịch sử đặt phòng | Customer |
| FR08 | Đánh giá và nhận xét | Customer |
| FR09 | Quản lý cơ sở lưu trú | Provider |
| FR10 | Quản lý phòng và giá | Provider |
| FR11 | Cập nhật tình trạng phòng | Provider |
| FR12 | Theo dõi đơn đặt phòng (chỉ đọc) | Provider |
| FR13 | Quản lý tài khoản | Admin |
| FR14 | Kiểm duyệt cơ sở lưu trú | Admin |
| FR15 | Quản lý nội dung và đánh giá | Admin |
| FR16 | Theo dõi hoạt động hệ thống | Admin |

---

## 6. Non-functional Requirements – Yêu cầu phi chức năng

- **Usability:** Giao diện thân thiện, bố cục rõ ràng và dễ thao tác.
- **Performance:** Tốc độ tải trang và xử lý thao tác ở mức hợp lý.
- **Security:** Bảo vệ thông tin tài khoản, phân quyền truy cập theo vai trò.
- **Compatibility:** Tương thích với các trình duyệt phổ biến.
- **Responsive:** Hiển thị phù hợp trên máy tính, máy tính bảng và điện thoại.
- **Maintainability:** Mã nguồn được tổ chức rõ ràng, thuận tiện bảo trì và mở rộng.

---

## 7. Business Rules – Quy tắc nghiệp vụ

1. Người dùng phải đăng nhập để thực hiện đặt phòng.
2. Mỗi tài khoản được phân quyền theo vai trò: Customer, Provider hoặc Admin.
3. Nhà cung cấp chỉ được quản lý các cơ sở lưu trú thuộc quyền sở hữu hoặc quản lý của mình.
4. Cơ sở lưu trú cần được Admin kiểm duyệt trước khi hiển thị công khai.
5. Khách hàng chỉ có thể đặt phòng khi phòng còn khả dụng trong khoảng thời gian yêu cầu; hệ thống kiểm tra khả dụng khi tạo đơn và kiểm tra lại khi thanh toán.
6. Khách hàng thanh toán trước; đơn chưa thanh toán ở trạng thái giữ phòng và tự động hết hạn nếu quá thời hạn thanh toán. Nhà cung cấp không xác nhận hoặc từ chối đơn đặt phòng.
7. Trạng thái đặt phòng phải được cập nhật để khách hàng theo dõi.
8. Khách hàng chỉ được đánh giá dịch vụ sau khi hoàn thành lượt lưu trú hợp lệ.

---

## 8. Expected Outcome – Kết quả mong đợi

Sau khi hoàn thành, hệ thống cung cấp hai khu vực giao diện chính:

**1. Giao diện người dùng:** Cho phép khách hàng tìm kiếm, lựa chọn, đặt chỗ ở và theo dõi các đơn đặt phòng.

**2. Giao diện quản lý:** Cung cấp khu vực quản lý riêng cho nhà cung cấp và quản trị viên, với các chức năng và quyền truy cập tương ứng.

Hệ thống hoàn thiện được quy trình kết nối giữa khách hàng và nhà cung cấp dịch vụ lưu trú, từ tìm kiếm chỗ ở đến xử lý yêu cầu đặt phòng và quản lý hoạt động trên nền tảng web.

---

## 9. Project Constraints – Ràng buộc dự án

- Dự án được thực hiện trong phạm vi môn học Lập trình Web.
- Các chức năng được triển khai theo phạm vi và thời gian thực hiện của nhóm.
- Giao diện và nghiệp vụ cần đảm bảo tính thống nhất giữa các phân hệ.
- Hệ thống ưu tiên các chức năng cốt lõi, có thể mở rộng trong tương lai.
