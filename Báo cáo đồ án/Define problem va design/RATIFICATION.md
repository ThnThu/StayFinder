# GÓI TÀI LIỆU RATIFICATION
## Website Tìm Kiếm và Đặt Chỗ Ở Du Lịch

**Ngày chuẩn bị:** 2026-11-12  
**Trạng thái gói:** Sẵn sàng trình nhóm — **chưa được ratification**  
**Mục đích:** Nhóm xác nhận chính thức các quyết định nghiệp vụ trước khi chạy `/speckit.plan`.

> **Nguyên tắc:** Theo Constitution V, SRS và đặc tả chỉ trở thành yêu cầu đã xác nhận sau khi hoàn tất ratification. Không chạy `/speckit.plan` khi còn Open Questions chưa được chốt hoặc khi biên bản này chưa có chữ ký.

---

## 1. Phạm vi Ratification

| Tài liệu | Vị trí | Phiên bản / trạng thái | Vai trò trong ratification |
|---|---|---|---|
| Define Problem | `define problem.md` | Đã cập nhật 2026-11-12 | Nguồn phạm vi bài toán |
| SRS | `SRS.md` | v2.2 Draft — đã chốt OQ-15…OQ-18 | Nguồn yêu cầu chức năng/nghiệp vụ |
| Đặc tả | `specs/001-accommodation-booking-website/spec.md` | Draft — đồng bộ SRS v2.2 | Đặc tả triển khai theo Speckit |
| Checklist chất lượng | `specs/001-accommodation-booking-website/checklists/requirements.md` | Đã re-validate | Bằng chứng kiểm tra chất lượng |
| Constitution | `.specify/memory/constitution.md` | v1.0.0 — `Ratified: Pending team approval` | Governance |

**Trong phạm vi ratification:**
- 12 nhóm chức năng, 3 vai trò Customer / Provider / Admin.
- Bộ trạng thái Booking (5), Payment (3), Provider (3).
- Quy trình thanh toán trước – giữ phòng – hết hạn.
- Quy tắc hủy đơn 24 giờ, hoàn tiền mô phỏng theo mốc 48 giờ/24 giờ.
- Quyền hạn của Provider (chỉ đọc đơn) và Admin (override Cancel/Refund, không sửa chi tiết booking).
- 14 Open Questions còn lại tại Mục 4.

**Ngoài phạm vi:** thanh toán thật, email/SMS/push, ứng dụng di động riêng, đa ngôn ngữ, bản đồ, chat, voucher, loyalty.

---

## 2. Decision Log — Các quyết định đã chốt

| Mã | Quyết định | Giá trị chốt | Nguồn | Tài liệu đã cập nhật |
|---|---|---|---|---|
| OQ-01 | Bộ trạng thái Booking | 5 trạng thái: `PENDING_PAYMENT`, `CONFIRMED`, `CANCELLED`, `COMPLETED`, `EXPIRED`; bỏ `REJECTED` | Nhóm, 2026-11-12 | SRS BR07; spec BR-17 |
| OQ-02 | Luồng thanh toán | Customer thanh toán trước; `PENDING_PAYMENT` giữ phòng; thanh toán thành công → `CONFIRMED` | Nhóm, 2026-11-12 | SRS FR08–FR10; spec FR-BOOK-01/04 |
| OQ-03 | Hủy đơn | Customer hủy trực tiếp; không có hàng đợi Admin duyệt hủy | Nhóm, 2026-11-12 | SRS FR11, FR19; spec FR-CANC-01 |
| OQ-08 | Trạng thái Provider | 3 trạng thái: `PENDING`, `APPROVED`, `REJECTED`; bỏ `SUSPENDED` | Nhóm, 2026-11-12 | SRS BR02; spec BR-02 |
| OQ-10 | Quyền Provider với đơn | Chỉ xem (chỉ đọc) đơn `CONFIRMED` thuộc cơ sở mình; không xác nhận/từ chối/hủy | Nhóm, 2026-11-12 | SRS FR09, FR15; spec FR-PRVD-05, BR-09 |
| OQ-15 | Thời hạn giữ phòng | **Cố định 30 phút** kể từ khi tạo đơn `PENDING_PAYMENT`; quá hạn → auto-cancel sang `EXPIRED` + nhả phòng | Nhóm, 2026-11-12 | SRS FR08, BR13; spec FR-BOOK-01, FR-CANC-04, BR-10/18 |
| OQ-16 | Hoàn tiền mô phỏng | Hủy **> 48 giờ** trước check-in → **100%**; **24–48 giờ** → **50%**; **< 24 giờ** → **0%** | Nhóm, 2026-11-12 | SRS FR11, BR08, BR10; spec FR-CANC-03, BR-11 |
| OQ-17 | Chuyển `COMPLETED` | Tự động sau **giờ check-out ngày trả phòng** (mặc định 12:00 — OQ-11) | Nhóm, 2026-11-12 | SRS BR14; spec FR-MGBK-04, BR-17 |
| OQ-18 | Quyền Admin với đơn | Override trạng thái (**Cancel/Refund**) khi có tranh chấp, bắt buộc lý do; **không** sửa chi tiết booking | Nhóm, 2026-11-12 | SRS FR19, BR12; spec FR-ADMN-03, BR-12 |

**Bộ trạng thái canonical (dùng thống nhất trong mọi tài liệu):**

| Thực thể | Trạng thái |
|---|---|
| Booking | `PENDING_PAYMENT`, `CONFIRMED`, `CANCELLED`, `COMPLETED`, `EXPIRED` |
| Payment | `UNPAID`, `PAID`, `REFUNDED` |
| Provider | `PENDING`, `APPROVED`, `REJECTED` |
| Accommodation | `PENDING`, `APPROVED`, `REJECTED` |

---

## 3. Điểm nhóm cần xác nhận rõ khi ratification

Các điểm dưới đây **không phải lỗi tài liệu**, nhưng cần nhóm xác nhận cách diễn giải trước khi ký:

| # | Điểm cần xác nhận | Diễn giải hiện tại trong tài liệu | Ảnh hưởng nếu nhóm chọn khác |
|---|---|---|---|
| R-01 | Mốc hoàn tiền **0% (< 24 giờ)** | Customer **không được tự hủy** đơn `CONFIRMED` dưới 24 giờ (BR-08); mốc 0% chỉ đạt được khi **Admin override** (OQ-18) | Nếu muốn Customer tự hủy dưới 24 giờ, phải sửa BR-08 và luồng F5 |
| R-02 | OQ-15 dùng trạng thái `EXPIRED` cho auto-cancel | Tài liệu dùng `EXPIRED` để phân biệt với Customer hủy (`CANCELLED`) | Nếu nhóm muốn dùng `CANCELLED`, phải sửa bộ trạng thái và toàn bộ AC/SC liên quan |
| R-03 | Mốc 24 giờ và 48 giờ tính theo giờ nào | Đang dùng mặc định **check-in 14:00, check-out 12:00** (OQ-11 — **chưa chốt**) | Nếu OQ-11 đổi, mọi ví dụ tính mốc hoàn tiền và quy tắc hủy phải tính lại |
| R-04 | Admin override có được hoàn 0% / 50% / 100% tùy ý? | Tài liệu ghi Admin override Cancel/Refund khi tranh chấp, không quy định cứng tỷ lệ; đề xuất áp dụng cùng BR-11 | Cần bổ sung quy tắc nếu Admin được phép hoàn khác tỷ lệ chuẩn |
| R-05 | "Auto Cancel" của OQ-15 | Hiểu là **hệ thống tự chuyển `EXPIRED`**, không phải Customer/Admin hủy | Nếu hiểu là `CANCELLED`, xem R-02 |

---

## 4. Open Questions còn lại — PHẢI chốt trước `/speckit.plan`

**Còn 14 câu hỏi chưa chốt.** Mỗi câu cần ghi rõ: quyết định, người chốt, ngày chốt.

| Mã | Câu hỏi | Giá trị tạm áp dụng | Quyết định của nhóm |
|---|---|---|---|
| OQ-04 | Điều kiện được viết đánh giá? | Có ≥ 1 đơn `COMPLETED`; mỗi đơn đúng 1 đánh giá | ☐ Chốt: ................ |
| OQ-05 | Quyền của Admin với đánh giá? | Xem tất cả, ẩn/hiện lại, xóa | ☐ Chốt: ................ |
| OQ-06 | Provider sửa chỗ ở/loại phòng đã `APPROVED`? | Quay về `PENDING` chờ kiểm duyệt lại | ☐ Chốt: ................ |
| OQ-07 | Provider `PENDING`/`REJECTED` có đăng nhập được? | Đăng nhập được nhưng bị chặn chức năng quản lý | ☐ Chốt: ................ |
| OQ-09 | Trường dữ liệu tìm kiếm và bộ lọc? | Từ khóa, ngày, số khách; lọc giá, loại hình, tiện nghi | ☐ Chốt: ................ |
| OQ-11 | Giờ check-in/check-out chuẩn? | Check-in 14:00, check-out 12:00 | ☐ Chốt: ................ |
| OQ-12 | Admin khóa/mở tài khoản Customer; lý do khi từ chối? | Có khóa/mở; lý do bắt buộc | ☐ Chốt: ................ |
| OQ-13 | Ngôn ngữ giao diện? | Tiếng Việt | ☐ Chốt: ................ |
| OQ-14 | Tiêu chí sắp xếp kết quả? | Mặc định giá tăng dần; tùy chọn giảm dần | ☐ Chốt: ................ |
| OQ-19 | Có vai trò Guest được tìm kiếm/xem chi tiết? | Có, nhưng không đặt phòng/đánh giá | ☐ Chốt: ................ |
| OQ-20 | Admin có quản lý cơ sở lưu trú thay Provider? | Chỉ kiểm duyệt, không sửa nội dung | ☐ Chốt: ................ |
| OQ-21 | Có lọc theo xếp hạng sao? | Chưa đưa vào phạm vi | ☐ Chốt: ................ |
| OQ-22 | Mỗi đơn `COMPLETED` được viết bao nhiêu đánh giá? | Đúng 1 đánh giá | ☐ Chốt: ................ |
| OQ-23 | Loại phòng có tổng số phòng = 0? | Được hiển thị nhưng không đặt được | ☐ Chốt: ................ |

---

## 5. Điều kiện Gate trước `/speckit.plan`

Chỉ chuyển sang `/speckit.plan` khi **tất cả** điều kiện sau đạt:

- [ ] **G-01** — 14 Open Questions tại Mục 4 đã được chốt và ghi vào SRS/spec.
- [ ] **G-02** — 5 điểm diễn giải R-01…R-05 đã được nhóm xác nhận.
- [ ] **G-03** — Không còn mâu thuẫn giữa Define Problem ↔ SRS ↔ spec (chạy lại cross-check).
- [ ] **G-04** — `checklists/requirements.md` được cập nhật theo số FR/AC/OQ/SC cuối cùng và tất cả mục ĐẠT.
- [ ] **G-05** — SRS được đổi trạng thái từ **Draft** sang **Approved** (hoặc phiên bản kế tiếp) với ngày ratification.
- [ ] **G-06** — `spec.md` được đổi `Status` từ **Draft** sang **Approved**.
- [ ] **G-07** — Constitution được cập nhật `Ratified: ...` (nếu nhóm quyết định ratification Constitution cùng đợt) hoặc ghi rõ Constitution vẫn pending.
- [ ] **G-08** — Biên bản Mục 6 có đủ chữ ký của các thành viên bắt buộc.
- [ ] **G-09** — Không có thay đổi phạm vi nào ngoài 12 nhóm chức năng đã thống nhất.

> **Trạng thái hiện tại:** G-01, G-02, G-05, G-06, G-07, G-08 **CHƯA ĐẠT**. Gói tài liệu đã sẵn sàng để nhóm họp, nhưng **chưa được phép** chạy `/speckit.plan`.

---

## 6. Biên bản Ratification và Chữ ký

**Thời gian họp:** ................  
**Hình thức:** ................  
**Chủ trì:** ................  
**Thư ký:** ................

| Vai trò | Họ tên | Quyết định | Chữ ký | Ngày |
|---|---|---|---|---|
| Đại diện nhóm phát triển | ................ | ☐ Approve ☐ Approve with changes ☐ Reject | ................ | ................ |
| Đại diện vai trò Customer | ................ | ☐ Approve ☐ Approve with changes ☐ Reject | ................ | ................ |
| Đại diện vai trò Provider | ................ | ☐ Approve ☐ Approve with changes ☐ Reject | ................ | ................ |
| Đại diện vai trò Admin | ................ | ☐ Approve ☐ Approve with changes ☐ Reject | ................ | ................ |
| Phụ trách kiểm thử (QA) | ................ | ☐ Approve ☐ Approve with changes ☐ Reject | ................ | ................ |
| Giảng viên / người hướng dẫn (nếu có) | ................ | ☐ Approve ☐ Approve with changes ☐ Reject | ................ | ................ |

**Ghi chú thay đổi sau ratification (nếu có):**

| # | Nội dung thay đổi | Lý do | Người duyệt | Ngày |
|---|---|---|---|---|
| 1 | ................ | ................ | ................ | ................ |
| 2 | ................ | ................ | ................ | ................ |

**Kết luận của nhóm:**

☐ **APPROVED** — đủ điều kiện chuyển sang `/speckit.plan`  
☐ **APPROVED WITH CHANGES** — cần cập nhật tài liệu theo ghi chú rồi mới chuyển  
☐ **REJECTED** — cần họp lại, chưa chuyển giai đoạn

---

## 7. Sau khi ratification

1. Cập nhật SRS: phiên bản mới, trạng thái **Approved**, ghi ngày và biên bản ratification.
2. Cập nhật `spec.md`: `Status: Approved`, bỏ các nhãn "chờ ratification".
3. Cập nhật `checklists/requirements.md`: số OQ còn lại = 0, xác nhận lại toàn bộ mục.
4. Lưu biên bản đã ký (bản scan/ảnh) kèm gói tài liệu.
5. Chạy `/speckit.plan` với đầu vào là `spec.md` đã Approved.
