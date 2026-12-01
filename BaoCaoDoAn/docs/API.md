# API Contract - Ứng dụng tìm kiếm và đặt chỗ ở du lịch

Tài liệu này là hợp đồng giữa Frontend và Backend, dựa trên `Database/travel.sql` (schema đã chuẩn hóa) và `Front-end/Frontend/js/app.js`.

## 1. Quy ước chung

- **Base URL:** `/api`
- **Định dạng:** JSON (`Content-Type: application/json; charset=utf-8`)
- **Xác thực:** JWT Bearer token, gửi qua header:
  - `Authorization: Bearer <token>`
- **Tên trường:** dùng đúng tên cột trong SQL (ví dụ: `ma_nguoi_dung`, `ma_phong`, `trang_thai_duyet`, `han_giu_phong`, ...). Không trả về `mat_khau` trong response.
- **Định dạng ngày/giờ:**
  - `DATE`: `YYYY-MM-DD` (ví dụ: `2026-12-25`)
  - `DATETIME`: `YYYY-MM-DD HH:mm:ss` (ví dụ: `2026-12-25 14:00:00`)
  - `TIMESTAMP`: `YYYY-MM-DD HH:mm:ss` hoặc chuỗi thời gian tương đương do server trả về
- **Phân quyền:** mỗi endpoint ghi rõ quyền truy cập: `công khai`, `khach`, `nha_cung_cap`, `quan_tri` (hoặc kết hợp). Yêu cầu xác thực nhưng không đủ quyền → `403`.
- **Phân trang:** API **không phân trang** (trả về toàn bộ kết quả phù hợp với truy vấn/bộ lọc).

### 1.1. Endpoint hệ thống và đồng bộ dữ liệu (tóm tắt)

| Endpoint | Quyền | Hành vi thực tế |
|---|---|---|
| `GET /api/health` | công khai | Chạy `SELECT 1`; trả `{ "ok": true }` nếu CSDL kết nối được. |
| `GET /api/bootstrap` | `optionalAuth` | Trả một snapshot theo quyền: `nguoi_dung`, `phong`, `dat_phong`, `thanh_toan`, `danh_gia`, `tien_nghi`, `phong_tien_nghi`, `dich_vu`, `phong_dich_vu`, `blocked`, `me`. Đây là nguồn dữ liệu chính của frontend. Lưu ý: endpoint **GET này có ghi CSDL** vì gọi chuẩn hóa trạng thái đơn (§3). |
| `POST /api/auth/logout` | — | **Không tồn tại.** Đăng xuất là thao tác client: xóa JWT khỏi `localStorage`. |
- **Định dạng lỗi:** mọi lỗi trả về JSON dạng:
```json
{ "error": "Thông báo lỗi" }
```
> Các trường bổ sung như `ma_phan_hoi` có trong kết quả thành công của cổng thanh toán; ở phản hồi lỗi, bộ xử lý lỗi tập trung chỉ trả `{ "error": ... }` (mã `51`/`62`/`13` nằm trong chuỗi thông báo).
- **Mã lỗi sử dụng:** `400`, `401`, `402`, `403`, `404`, `409`, `429` (kèm thông báo cụ thể theo từng endpoint/tình huống). `402` chỉ phát sinh ở cổng thanh toán giả lập (thẻ/OTP thử bị từ chối); `429` khi vượt giới hạn tần suất hoặc phiên thanh toán bị khóa sau 3 lần thử sai (xem §8.2.1).

## 2. Quy tắc nghiệp vụ (bắt buộc)

### 2.1. Phòng và hiển thị công khai
- **Công khai** (không gửi token hoặc gửi token `khach`) chỉ thấy phòng có `trang_thai_duyet = 'da_duyet'`.
- `GET /api/rooms` và `GET /api/rooms/:id` dùng `optionalAuth`: **Admin** thấy mọi phòng, **Nhà cung cấp** thấy phòng `da_duyet` cộng với phòng của chính mình ở mọi trạng thái duyệt (`cho_duyet`, `da_duyet`, `tu_choi`); các vai trò còn lại chỉ thấy phòng `da_duyet`.
- Kiểm tra tình trạng/khả dụng đặt phòng dựa trên `trang_thai` phòng (ví dụ: `con_trong`) và các đơn đặt trùng lịch theo quy tắc giữ phòng bên dưới.

### 2.2. Tạo đơn và giữ phòng
- Khi tạo đơn đặt phòng:
  - `dat_phong.trang_thai = 'cho_thanh_toan'`
  - `dat_phong.han_giu_phong = NOW() + 30 phút`
  - Kiểm tra `so_khach <= suc_chua` của phòng.
  - Kiểm tra trùng lịch: chỉ tính các đơn có `trang_thai = 'da_xac_nhan'` **hoặc** (`trang_thai = 'cho_thanh_toan'` **và** `han_giu_phong` còn hạn, tức `han_giu_phong > NOW()`).
  - Hai khoảng thời gian trùng nhau khi: `ngay_nhan_phong_moi < ngay_tra_phong_cu` **và** `ngay_tra_phong_moi > ngay_nhan_phong_cu`.
- Khi tạo đơn, tạo/cập nhật bản ghi `thanh_toan` tương ứng với `trang_thai = 'chua_thanh_toan'`, `so_tien` = `gia_phong * số_đêm`, `so_tien_hoan = 0`.
- **Thanh toán khi đơn đã quá hạn giữ phòng** (`han_giu_phong <= NOW()` và đơn chưa được xác nhận): trả `409`, đồng thời chuyển `dat_phong.trang_thai = 'het_han'`.

### 2.3. Hủy đơn
- **Hủy đơn `da_xac_nhan`:**
  - Chỉ **chủ đơn** (khách đã đặt) được thực hiện.
  - Chỉ được hủy khi còn **>= 24 giờ** trước thời điểm check-in (**14:00:00 ngày `ngay_nhan_phong`**).
  - Chính sách hoàn tiền (tính theo khoảng thời gian còn lại đến check-in 14:00):
    - **> 48 giờ:** hoàn **100%** (`so_tien_hoan = so_tien`).
    - **>= 24 giờ và <= 48 giờ:** hoàn **50%** (`so_tien_hoan = so_tien * 0.5`).
    - **< 24 giờ:** không cho phép khách hủy (trả `409`).
  - Khi hủy hợp lệ: `dat_phong.trang_thai = 'da_huy'`, ghi `ly_do_huy` (nếu có), cập nhật `thanh_toan.so_tien_hoan` và `thanh_toan.trang_thai = 'da_hoan_tien'`.
- **Hủy đơn `cho_thanh_toan`:**
  - `dat_phong.trang_thai = 'da_huy'`.
  - `thanh_toan.trang_thai` giữ nguyên `chua_thanh_toan`, **không hoàn tiền** (`so_tien_hoan` không phát sinh).
- **Admin can thiệp (đã triển khai một phần, xem §12):** `POST /api/bookings/:ma_dat_phong/cancel` cũng nhận token `quan_tri`; Admin bỏ qua điều kiện 24 giờ và được hoàn **100%** nếu đơn đã `da_thanh_toan`. Lý do hủy là tùy chọn (`ly_do_huy`, tối đa 255 ký tự); hệ thống **chưa** bắt buộc lý do, **chưa** lưu lịch sử can thiệp và **chưa** cho Admin chọn tỷ lệ hoàn khác 100%. Admin không có endpoint sửa chi tiết booking.

### 2.4. Quyền xem đơn của nhà cung cấp
- Nhà cung cấp **chỉ đọc** danh sách đơn có trạng thái `da_xac_nhan` hoặc `hoan_tat` thuộc các phòng của mình.
- **Không có endpoint** xác nhận/từ chối đơn cho nhà cung cấp.

### 2.5. Tài khoản bị khóa và đánh giá bị ẩn
- Tài khoản có `bi_khoa = 1`: bị `403` ở **mọi request có token** (không chỉ đăng nhập).
- Đánh giá có `an = 1`: **không trả ra công khai** (ví dụ: danh sách đánh giá phòng, chi tiết phòng). Admin vẫn có thể quản lý/ẩn-hiện.

## 3. Cơ chế hết hạn và hoàn tất (không có tác vụ nền)

- Hệ thống **không chạy tác vụ nền** để tự động cập nhật trạng thái đơn.
- **Mọi endpoint đọc hoặc ghi đơn đặt phòng** phải thực hiện bước chuẩn hóa trạng thái trước khi xử lý/trả dữ liệu:
  1. Chuyển các đơn `cho_thanh_toan` có `han_giu_phong <= NOW()` sang `het_han` (nhả giữ phòng).
  2. Chuyển các đơn `da_xac_nhan` đã quá **12:00:00 ngày `ngay_tra_phong`** sang `hoan_tat`.
- Việc chuẩn hóa áp dụng cho (nhưng không giới hạn): tạo/thanh toán/hủy/xem danh sách đơn (khách, nhà cung cấp, admin), truy vấn khả dụng phòng/phòng trống, tạo đánh giá và các thống kê liên quan đến đơn/thanh toán.

## 4. Ghi chú triển khai

- **Thứ tự khai báo route phòng:** khai báo `/rooms/mine` và `/rooms/cities` **trước** `/rooms/:ma_phong` để tránh bị bắt nhầm tham số `:ma_phong`.
- **Cấu hình pool `mysql2`:** sử dụng `dateStrings: true`, `timezone: '+07:00'`, `decimalNumbers: true`.
- **Tạo đơn đặt phòng:** thực hiện trong **transaction** với `SELECT ... FOR UPDATE` trên dòng phòng tương ứng để kiểm tra sức chứa/trùng lịch và tạo đơn/thanh toán một cách nhất quán.

## 5. Xác thực (Auth)

### 5.1. Đăng ký
- **Method/Path:** `POST /api/auth/register`
- **Quyền:** công khai
- **Request (JSON body):**
```json
{
  "ho_ten": "Nguyễn Văn A",
  "email": "a@example.com",
  "mat_khau": "matkhau123",
  "so_dien_thoai": "0900000000",
  "ngay_sinh": "2000-01-01",
  "gioi_tinh": "nam",
  "vai_tro": "khach"
}
```
- **Ghi chú request:**
  - `vai_tro` cho phép: `khach` hoặc `nha_cung_cap` (không cho tự đăng ký `quan_tri`).
  - `gioi_tinh`: `nam` | `nu` | `khac` (hoặc null/không gửi nếu không bắt buộc).
- **Response thành công (201):**
```json
{
  "token": "<jwt>",
  "user": {
    "ma_nguoi_dung": 6,
    "ho_ten": "Nguyễn Văn A",
    "email": "a@example.com",
    "so_dien_thoai": "0900000000",
    "ngay_sinh": "2000-01-01",
    "gioi_tinh": "nam",
    "vai_tro": "khach",
    "bi_khoa": 0,
    "ngay_tao": "2026-11-18 10:00:00"
  }
}
```
- **Mã lỗi:**
  - `400` `{ "error": "Thiếu thông tin bắt buộc" }` hoặc `{ "error": "Dữ liệu không hợp lệ" }`
  - `409` `{ "error": "Email đã được sử dụng" }`

### 5.2. Đăng nhập
- **Method/Path:** `POST /api/auth/login`
- **Quyền:** công khai
- **Request (JSON body):**
```json
{
  "email": "hoangdaiban@gmail.com",
  "mat_khau": "hoangbakhi5406"
}
```
- **Response thành công (200):**
```json
{
  "token": "<jwt>",
  "user": {
    "ma_nguoi_dung": 1,
    "ho_ten": "Nghiêm Sơn Hoàng",
    "email": "hoangdaiban@gmail.com",
    "so_dien_thoai": "0901000001",
    "ngay_sinh": "2000-04-05",
    "gioi_tinh": "nam",
    "vai_tro": "khach",
    "bi_khoa": 0,
    "ngay_tao": "2026-11-18 08:00:00"
  }
}
```
- **Mã lỗi:**
  - `400` `{ "error": "Thiếu email hoặc mật khẩu" }`
  - `401` `{ "error": "Email hoặc mật khẩu không đúng" }`
  - `403` `{ "error": "Tài khoản đã bị khóa" }` (khi `bi_khoa = 1`)

### 5.3. Thông tin người dùng hiện tại
- **Method/Path:** `GET /api/auth/me`
- **Quyền:** đã xác thực (`khach`, `nha_cung_cap`, `quan_tri`)
- **Request:** không có body (gửi `Authorization: Bearer <token>`)
- **Response thành công (200):**
```json
{
  "user": {
    "ma_nguoi_dung": 1,
    "ho_ten": "Nghiêm Sơn Hoàng",
    "email": "hoangdaiban@gmail.com",
    "so_dien_thoai": "0901000001",
    "ngay_sinh": "2000-04-05",
    "gioi_tinh": "nam",
    "vai_tro": "khach",
    "bi_khoa": 0,
    "ngay_tao": "2026-11-18 08:00:00"
  }
}
```
- **Mã lỗi:**
  - `401` `{ "error": "Thiếu hoặc sai định dạng token xác thực" }` hoặc `{ "error": "Token không hợp lệ hoặc đã hết hạn" }`
  - `403` `{ "error": "Tài khoản đã bị khóa" }`

### 5.4. Cập nhật thông tin người dùng hiện tại
- **Method/Path:** `PUT /api/auth/me`
- **Quyền:** đã xác thực (`khach`, `nha_cung_cap`, `quan_tri`)
- **Request (JSON body):**
```json
{
  "ho_ten": "Nghiêm Sơn Hoàng",
  "so_dien_thoai": "0901000099",
  "ngay_sinh": "2000-04-05",
  "gioi_tinh": "nam",
  "mat_khau": "matkhaumoi123"
}
```
- **Ghi chú request:**
  - Cho phép sửa: `ho_ten`, `so_dien_thoai`, `ngay_sinh`, `gioi_tinh`, `mat_khau` (tùy chọn).
  - `mat_khau` nếu có gửi phải có độ dài >= 6 ký tự; server lưu dạng hash.
  - **Không** cho phép sửa `email`, `vai_tro`.
- **Response thành công (200):**
```json
{
  "user": {
    "ma_nguoi_dung": 1,
    "ho_ten": "Nghiêm Sơn Hoàng",
    "email": "hoangdaiban@gmail.com",
    "so_dien_thoai": "0901000099",
    "ngay_sinh": "2000-04-05",
    "gioi_tinh": "nam",
    "vai_tro": "khach",
    "bi_khoa": 0,
    "ngay_tao": "2026-11-18 08:00:00"
  }
}
```
- **Mã lỗi:**
  - `400` `{ "error": "Dữ liệu không hợp lệ" }` hoặc `{ "error": "Mật khẩu phải có ít nhất 6 ký tự" }` hoặc `{ "error": "Không được phép thay đổi email hoặc vai_tro" }`
  - `401` `{ "error": "Chưa xác thực" }` hoặc `{ "error": "Token không hợp lệ hoặc đã hết hạn" }`
  - `403` `{ "error": "Tài khoản đã bị khóa" }`

## 6. Phòng (Rooms)

### 6.1. Danh sách phòng (có lọc)
- **Method/Path:** `GET /api/rooms`
- **Quyền:** dùng `optionalAuth`; phạm vi hiển thị theo §2.1 (Admin thấy mọi phòng, nhà cung cấp thấy phòng của mình ở mọi trạng thái duyệt, các vai trò còn lại chỉ thấy `da_duyet`).
- **Request (query params, tùy chọn trừ ghi chú):**
  - `q` (string, **bắt buộc hỗ trợ**): từ khóa tìm trong `thanh_pho`, `dia_chi`, `ten_phong`
  - `thanh_pho` (string)
  - `ngay_nhan_phong` (YYYY-MM-DD), `ngay_tra_phong` (YYYY-MM-DD) — dùng để lọc phòng còn trống theo quy tắc trùng lịch
  - `so_khach` (number)
  - `loai_phong` (string)
  - `gia_min`, `gia_max` (number)
  - `ma_tien_nghi` (number hoặc danh sách, ví dụ `1,2`)
  - `sort` (`asc` | `desc` | `default`): `default` = điểm trung bình giảm dần, rồi `ma_phong` tăng dần; `asc`/`desc` sắp xếp theo `gia_phong`
- **Ví dụ:** `GET /api/rooms?q=Đà%20Lạt&thanh_pho=Đà%20Lạt&ngay_nhan_phong=2026-12-25&ngay_tra_phong=2026-12-28&so_khach=2&sort=default`
- **Response thành công (200):**
```json
{
  "rooms": [
    {
      "ma_phong": 1,
      "ma_nha_cung_cap": 3,
      "ten_phong": "Deluxe hướng đồi",
      "loai_phong": "Resort",
      "thanh_pho": "Đà Lạt",
      "dia_chi": "12 Trần Hưng Đạo, Đà Lạt",
      "gia_phong": 1200000,
      "suc_chua": 2,
      "trang_thai": "con_trong",
      "trang_thai_duyet": "da_duyet",
      "mo_ta": "Phòng 32 m2 nhìn ra đồi thông",
      "hinh_anh": "https://example.com/img/dalat-deluxe.jpg",
      "diem_trung_binh": 5.0,
      "so_danh_gia": 1,
      "so_tien_nghi": 3,
      "so_dich_vu": 2
    },
    {
      "ma_phong": 2,
      "ma_nha_cung_cap": 3,
      "ten_phong": "Pine Hill Villa",
      "loai_phong": "Villa",
      "thanh_pho": "Đà Lạt",
      "dia_chi": "88 Khe Sanh, Đà Lạt",
      "gia_phong": 5500000,
      "suc_chua": 8,
      "trang_thai": "con_trong",
      "trang_thai_duyet": "da_duyet",
      "mo_ta": "Villa nguyên căn cho nhóm đông",
      "hinh_anh": "https://example.com/img/dalat-villa.jpg",
      "diem_trung_binh": null,
      "so_danh_gia": 0,
      "so_tien_nghi": 2,
      "so_dich_vu": 0
    }
  ]
}
```
- **Ghi chú:** `diem_trung_binh` là `null` nếu phòng chưa có đánh giá; chỉ tính các đánh giá có `an = 0`. API không phân trang.
- **Mã lỗi:**
  - `400` `{ "error": "Tham số lọc không hợp lệ" }` (ví dụ ngày trả <= ngày nhận, so_khach <= 0, sort không hợp lệ)

### 6.2. Chi tiết phòng
- **Method/Path:** `GET /api/rooms/:ma_phong`
- **Quyền:**
  - công khai: chỉ khi `trang_thai_duyet='da_duyet'`
  - `nha_cung_cap`: xem được phòng của mình ở mọi trạng thái duyệt
  - `quan_tri`: xem được
- **Request:** không có body
- **Response thành công (200):**
```json
{
  "room": {
    "ma_phong": 1,
    "ma_nha_cung_cap": 3,
    "ten_phong": "Deluxe hướng đồi",
    "loai_phong": "Resort",
    "thanh_pho": "Đà Lạt",
    "dia_chi": "12 Trần Hưng Đạo, Đà Lạt",
    "gia_phong": 1200000,
    "suc_chua": 2,
    "trang_thai": "con_trong",
    "trang_thai_duyet": "da_duyet",
    "mo_ta": "Phòng 32 m2 nhìn ra đồi thông",
    "hinh_anh": "https://example.com/img/dalat-deluxe.jpg",
    "nha_cung_cap": {
      "ma_nguoi_dung": 3,
      "ho_ten": "An Khánh Huy"
    },
    "tien_nghi": [
      { "ma_tien_nghi": 1, "ten_tien_nghi": "Wifi miễn phí", "mo_ta": "Wifi tốc độ cao toàn khu" }
    ],
    "dich_vu": [
      { "ma_dich_vu": 1, "ten_dich_vu": "Đưa đón sân bay", "gia": 250000 }
    ],
    "danh_gia": [
      {
        "ma_danh_gia": 1,
        "ma_nguoi_dung": 1,
        "ma_dat_phong": 1,
        "xep_hang": 5,
        "binh_luan": "Phòng sạch, view đồi rất đẹp, nhân viên thân thiện.",
        "an": 0,
        "ngay_tao": "2026-10-13 10:00:00",
        "nguoi_dung": {
          "ho_ten": "Nghiêm Sơn Hoàng"
        }
      }
    ],
    "khoang_ngay_da_dat": [
      {
        "ngay_nhan_phong": "2026-12-20",
        "ngay_tra_phong": "2026-12-23"
      }
    ]
  }
}
```
- **Ghi chú:**
  - `danh_gia` công khai chỉ gồm đánh giá có `an = 0`, mỗi mục kèm `nguoi_dung { ho_ten }`.
  - `khoang_ngay_da_dat` gồm các đơn đang chặn phòng: `da_xac_nhan`, hoặc `cho_thanh_toan` còn hạn (`han_giu_phong > NOW()`), và có `ngay_tra_phong > hôm nay`.
- **Mã lỗi:**
  - `403` `{ "error": "Không có quyền truy cập phòng này" }`
  - `404` `{ "error": "Không tìm thấy phòng" }`

### 6.3. Tạo phòng
- **Method/Path:** `POST /api/rooms`
- **Quyền:** `nha_cung_cap`
- **Request (JSON body):**
```json
{
  "ten_phong": "Phòng mới",
  "loai_phong": "Homestay",
  "thanh_pho": "Đà Lạt",
  "dia_chi": "123 Đường ABC, Đà Lạt",
  "gia_phong": 800000,
  "suc_chua": 2,
  "trang_thai": "con_trong",
  "mo_ta": "Mô tả phòng",
  "hinh_anh": "https://example.com/img/room.jpg",
  "tien_nghi_ids": [1, 3],
  "dich_vu_ids": [2]
}
```
- **Ghi chú:** phòng tạo mới mặc định `trang_thai_duyet = 'cho_duyet'`.
- **Response thành công (201):**
```json
{
  "room": {
    "ma_phong": 9,
    "ma_nha_cung_cap": 3,
    "ten_phong": "Phòng mới",
    "loai_phong": "Homestay",
    "thanh_pho": "Đà Lạt",
    "dia_chi": "123 Đường ABC, Đà Lạt",
    "gia_phong": 800000,
    "suc_chua": 2,
    "trang_thai": "con_trong",
    "trang_thai_duyet": "cho_duyet",
    "mo_ta": "Mô tả phòng",
    "hinh_anh": "https://example.com/img/room.jpg"
  }
}
```
- **Mã lỗi:**
  - `400` `{ "error": "Dữ liệu phòng không hợp lệ" }`
  - `401` `{ "error": "Chưa xác thực" }`
  - `403` `{ "error": "Không có quyền truy cập" }`

### 6.4. Cập nhật phòng
- **Method/Path:** `PUT /api/rooms/:ma_phong`
- **Quyền:** `nha_cung_cap` (chỉ chủ sở hữu phòng)
- **Request (JSON body):** các trường cần cập nhật (tương tự tạo phòng)
```json
{
  "ten_phong": "Phòng mới (sửa)",
  "loai_phong": "Homestay",
  "thanh_pho": "Đà Lạt",
  "dia_chi": "123 Đường ABC, Đà Lạt",
  "gia_phong": 850000,
  "suc_chua": 2,
  "trang_thai": "con_trong",
  "mo_ta": "Mô tả cập nhật",
  "hinh_anh": "https://example.com/img/room.jpg",
  "tien_nghi_ids": [1, 3],
  "dich_vu_ids": [2]
}
```
- **Ghi chú:** nếu phòng đang ở trạng thái `trang_thai_duyet = 'da_duyet'`, sau khi cập nhật nội dung phòng thì `trang_thai_duyet` sẽ quay về `cho_duyet` (cần duyệt lại).
- **Response thành công (200):**
```json
{
  "room": {
    "ma_phong": 9,
    "ma_nha_cung_cap": 3,
    "ten_phong": "Phòng mới (sửa)",
    "loai_phong": "Homestay",
    "thanh_pho": "Đà Lạt",
    "dia_chi": "123 Đường ABC, Đà Lạt",
    "gia_phong": 850000,
    "suc_chua": 2,
    "trang_thai": "con_trong",
    "trang_thai_duyet": "cho_duyet",
    "mo_ta": "Mô tả cập nhật",
    "hinh_anh": "https://example.com/img/room.jpg"
  }
}
```
- **Mã lỗi:**
  - `400` `{ "error": "Dữ liệu phòng không hợp lệ" }`
  - `401` `{ "error": "Chưa xác thực" }`
  - `403` `{ "error": "Không có quyền cập nhật phòng này" }` hoặc `{ "error": "Tài khoản đã bị khóa" }`
  - `404` `{ "error": "Không tìm thấy phòng" }`

### 6.5. Xóa phòng
- **Method/Path:** `DELETE /api/rooms/:ma_phong`
- **Quyền:** `nha_cung_cap` (chủ sở hữu phòng) hoặc `quan_tri`
- **Request:** không có body
- **Response thành công (200):**
```json
{ "message": "Đã xóa phòng", "ma_phong": 9 }
```
- **Mã lỗi:**
  - `401` `{ "error": "Chưa xác thực" }`
  - `403` `{ "error": "Không có quyền xóa phòng này" }`
  - `404` `{ "error": "Không tìm thấy phòng" }`
  - `409` `{ "error": "Không thể xóa phòng đã có lịch sử đặt phòng" }`

### 6.6. Đổi trạng thái phòng (vận hành)
- **Method/Path:** `PATCH /api/rooms/:ma_phong/trang-thai`
- **Quyền:** `nha_cung_cap` (chủ sở hữu phòng) hoặc `quan_tri`
- **Request (JSON body):**
```json
{ "trang_thai": "ngung_cho_thue" }
```
- **Ghi chú:** `trang_thai` hợp lệ: `con_trong`, `ngung_cho_thue`, `bao_tri`. Endpoint này **không** thay đổi `trang_thai_duyet`.
- **Response thành công (200):**
```json
{
  "room": {
    "ma_phong": 1,
    "trang_thai": "ngung_cho_thue",
    "trang_thai_duyet": "da_duyet"
  }
}
```
- **Mã lỗi:**
  - `400` `{ "error": "Trạng thái phòng không hợp lệ" }`
  - `401` `{ "error": "Chưa xác thực" }`
  - `403` `{ "error": "Không có quyền cập nhật phòng này" }`
  - `404` `{ "error": "Không tìm thấy phòng" }`

### 6.7. Danh sách phòng của tôi
- **Method/Path:** `GET /api/rooms/mine`
- **Quyền:** `nha_cung_cap`
- **Request:** không có tham số lọc (endpoint trả về toàn bộ phòng của nhà cung cấp).
- **Ghi chú:** trả về tất cả phòng thuộc nhà cung cấp đang đăng nhập ở **mọi** `trang_thai_duyet` (`cho_duyet`, `da_duyet`, `tu_choi`). API không phân trang.
- **Response thành công (200):**
```json
{
  "rooms": [
    {
      "ma_phong": 9,
      "ma_nha_cung_cap": 3,
      "ten_phong": "Phòng mới",
      "loai_phong": "Homestay",
      "thanh_pho": "Đà Lạt",
      "dia_chi": "123 Đường ABC, Đà Lạt",
      "gia_phong": 800000,
      "suc_chua": 2,
      "trang_thai": "con_trong",
      "trang_thai_duyet": "cho_duyet",
      "mo_ta": "Mô tả phòng",
      "hinh_anh": "https://example.com/img/room.jpg"
    }
  ]
}
```
- **Mã lỗi:**
  - `400` `{ "error": "Tham số lọc không hợp lệ" }`
  - `401` `{ "error": "Chưa xác thực" }`
  - `403` `{ "error": "Không có quyền truy cập" }` hoặc `{ "error": "Tài khoản đã bị khóa" }`

### 6.8. Danh sách thành phố có phòng đã duyệt
- **Method/Path:** `GET /api/rooms/cities`
- **Quyền:** công khai
- **Request:** không có tham số
- **Ghi chú:** trả về danh sách thành phố (không trùng lặp) có ít nhất một phòng `trang_thai_duyet='da_duyet'`.
- **Response thành công (200):**
```json
{
  "cities": ["Đà Lạt", "Hội An", "Kiên Giang"]
}
```
- **Mã lỗi:**
  - `400` `{ "error": "Yêu cầu không hợp lệ" }`

## 7. Tiện nghi và dịch vụ (công khai)

### 7.1. Danh sách tiện nghi
- **Method/Path:** `GET /api/tien-nghi`
- **Quyền:** công khai
- **Request:** không có tham số
- **Response thành công (200):**
```json
{
  "tien_nghi": [
    { "ma_tien_nghi": 1, "ten_tien_nghi": "Wifi miễn phí", "mo_ta": "Wifi tốc độ cao toàn khu" },
    { "ma_tien_nghi": 2, "ten_tien_nghi": "Hồ bơi", "mo_ta": "Hồ bơi ngoài trời" }
  ]
}
```
- **Mã lỗi:**
  - `400` `{ "error": "Yêu cầu không hợp lệ" }`

### 7.2. Danh sách dịch vụ
- **Method/Path:** `GET /api/dich-vu`
- **Quyền:** công khai
- **Request:** không có tham số
- **Response thành công (200):**
```json
{
  "dich_vu": [
    { "ma_dich_vu": 1, "ten_dich_vu": "Đưa đón sân bay", "gia": 250000 },
    { "ma_dich_vu": 2, "ten_dich_vu": "Thuê xe máy", "gia": 150000 }
  ]
}
```
- **Mã lỗi:**
  - `400` `{ "error": "Yêu cầu không hợp lệ" }`

## 8. Đặt phòng (Bookings)

### 8.1. Tạo đơn đặt phòng
- **Method/Path:** `POST /api/bookings`
- **Quyền:** `khach`
- **Request (JSON body):**
```json
{
  "ma_phong": 1,
  "ngay_nhan_phong": "2026-12-25",
  "ngay_tra_phong": "2026-12-28",
  "so_khach": 2,
  "phuong_thuc": "chuyen_khoan"
}
```
- **Ghi chú xử lý:**
  - Trước khi kiểm tra/tạo, thực hiện chuẩn hóa trạng thái đơn liên quan theo mục 3.
  - Tạo đơn trong transaction với `SELECT ... FOR UPDATE` trên dòng phòng (mục 4).
  - Tạo `dat_phong` với `trang_thai='cho_thanh_toan'`, `han_giu_phong = NOW() + 30 phút`, `ly_do_huy = NULL`.
  - Kiểm tra phòng tồn tại, `trang_thai_duyet='da_duyet'`, phòng ở trạng thái cho phép đặt, `so_khach <= suc_chua`, và không trùng lịch (chỉ tính `da_xac_nhan` hoặc `cho_thanh_toan` còn hạn).
  - Tạo `thanh_toan` với `trang_thai='chua_thanh_toan'`, `so_tien = gia_phong * số_đêm`, `so_tien_hoan=0`, `ngay_thanh_toan=NULL`.
- **Response thành công (201):**
```json
{
  "booking": {
    "ma_dat_phong": 6,
    "ma_nguoi_dung": 1,
    "ma_phong": 1,
    "ngay_nhan_phong": "2026-12-25",
    "ngay_tra_phong": "2026-12-28",
    "so_khach": 2,
    "trang_thai": "cho_thanh_toan",
    "han_giu_phong": "2026-11-18 10:30:00",
    "ly_do_huy": null,
    "ngay_tao": "2026-11-18 10:00:00"
  },
  "payment": {
    "ma_thanh_toan": 6,
    "ma_dat_phong": 6,
    "so_tien": 3600000,
    "so_tien_hoan": 0,
    "phuong_thuc": "chuyen_khoan",
    "ngay_thanh_toan": null,
    "trang_thai": "chua_thanh_toan"
  }
}
```
- **Mã lỗi:**
  - `400` `{ "error": "Dữ liệu đặt phòng không hợp lệ" }`
  - `400` `{ "error": "Số khách vượt quá sức chứa của phòng" }`
  - `401` `{ "error": "Chưa xác thực" }`
  - `403` `{ "error": "Không có quyền truy cập" }` hoặc `{ "error": "Tài khoản đã bị khóa" }`
  - `404` `{ "error": "Không tìm thấy phòng" }`
  - `409` `{ "error": "Phòng không khả dụng trong khoảng thời gian đã chọn" }`

### 8.2. Thanh toán đơn đặt phòng
- **Method/Path:** `POST /api/bookings/:ma_dat_phong/pay`
- **Quyền:** `khach` (chỉ chủ đơn)
- **Request (JSON body, tùy chọn):**
```json
{
  "phuong_thuc": "chuyen_khoan",
  "ket_qua": "thanh_cong"
}
```
- **Ghi chú xử lý:**
  - Endpoint gốc vẫn hoạt động; giao diện mới dùng cổng giả lập ở mục 8.2.1.
  - `ket_qua` (tùy chọn): `thanh_cong` (mặc định) hoặc `that_bai`. Với `that_bai`, trả `200` với `thanh_cong: false`, `ly_do` và giữ nguyên trạng thái đơn/thanh toán để khách thử lại.
  - Trước khi xử lý, thực hiện chuẩn hóa trạng thái đơn theo mục 3.
  - Nếu đơn đang `cho_thanh_toan` nhưng `han_giu_phong <= NOW()` (đã quá hạn): trả `409` và chuyển `dat_phong.trang_thai = 'het_han'`.
  - Nếu thanh toán hợp lệ: chuyển `dat_phong.trang_thai = 'da_xac_nhan'`, cập nhật `thanh_toan.trang_thai = 'da_thanh_toan'`, `thanh_toan.ngay_thanh_toan = NOW()`, lưu `thanh_toan.ma_giao_dich`. Số tiền luôn lấy từ CSDL.
- **Response thành công (200):**
```json
{
  "booking": {
    "ma_dat_phong": 6,
    "trang_thai": "da_xac_nhan"
  },
  "payment": {
    "ma_thanh_toan": 6,
    "ma_dat_phong": 6,
    "so_tien": 3600000,
    "so_tien_hoan": 0,
    "phuong_thuc": "chuyen_khoan",
    "ngay_thanh_toan": "2026-11-18 10:10:00",
    "trang_thai": "da_thanh_toan",
    "ma_giao_dich": "SF20261118101000A1B2C3"
  },
  "thanh_cong": true,
  "thong_bao": "Thanh toán mô phỏng thành công"
}
```
- **Mã lỗi:**
  - `400` `{ "error": "Không thể thanh toán đơn ở trạng thái hiện tại" }`
  - `401` `{ "error": "Chưa xác thực" }`
  - `403` `{ "error": "Không có quyền thanh toán đơn này" }` hoặc `{ "error": "Tài khoản đã bị khóa" }`
  - `404` `{ "error": "Không tìm thấy đơn đặt phòng" }`
  - `409` `{ "error": "Đơn đặt phòng đã hết hạn giữ chỗ" }`

### 8.2.1. Cổng thanh toán giả lập (giao diện mới)
Không gọi ngân hàng/API ngoài, không lưu thông tin thẻ. Số tiền lấy từ CSDL và được ký trong phiên HMAC-SHA256; trình duyệt không gửi số tiền.

| Endpoint | Mục đích |
|---|---|
| `POST /api/payments/checkout` | Tạo phiên thanh toán; trả mã đơn, tên phòng, ngày nhận/trả, số đêm, số khách, tổng tiền, phương thức, mã giao dịch, hạn phiên và danh sách thẻ thử. `201`. |
| `POST /api/payments/confirm` | Gửi `session`, `so_the`, `otp`, `phuong_thuc` (tùy chọn). Thành công: `200` + `booking`, `payment`, `ma_phan_hoi: "00"`. Thất bại: `402` + lý do, **không** đổi trạng thái đơn/thanh toán, có thể thử lại. Sai quá 3 lần: `429`, phải tạo phiên mới. |
| `POST /api/payments/cancel` | Hủy phiên, đơn vẫn `cho_thanh_toan` tới hạn giữ phòng. `200`. |

- **Quyền:** `khach`, chỉ chủ đơn; kiểm tra hạn giữ phòng và trạng thái ở cả bước checkout lẫn confirm.
- **Thẻ thử nghiệm** (OTP `123456`): `9704000000000018` → thành công; `9704000000000026` → không đủ số dư (mã `51`); `9704000000000034` → thẻ bị khóa (mã `62`).
- **QR:** giao diện có tùy chọn "Quét mã QR (minh họa)", ánh xạ tới `chuyen_khoan`; mã QR SVG tự tạo trên trình duyệt, ghi rõ đây là QR giả lập.
- **Cập nhật trạng thái** thành công dùng transaction + `FOR UPDATE` trên cả `dat_phong` và `thanh_toan`; gửi lặp cùng phiên trả kết quả cũ (idempotent). Hủy/hoàn tiền giữ nguyên nghiệp vụ cũ.
- **Lỗi:** `400` dữ liệu/phiên không hợp lệ, `401` chưa đăng nhập, `403` không phải chủ đơn/phiên, `404` không tìm thấy đơn, `409` hết hạn giữ phòng hoặc phiên, `429` thao tác quá nhanh/phiên bị khóa.

### 8.3. Hủy đơn đặt phòng
- **Method/Path:** `POST /api/bookings/:ma_dat_phong/cancel`
- **Quyền:** `khach` (chỉ chủ đơn) hoặc `quan_tri` (xem §2.3)
- **Request (JSON body, tùy chọn):**
```json
{
  "ly_do_huy": "Thay đổi kế hoạch"
}
```
- **Ghi chú xử lý:**
  - Endpoint hủy **không** gọi bước chuẩn hóa của mục 3; trạng thái được đọc trực tiếp từ CSDL trong transaction. Các endpoint đọc/danh sách khác có chuẩn hóa.
  - Đơn `cho_thanh_toan`: chuyển `dat_phong.trang_thai='da_huy'`, `thanh_toan.trang_thai` giữ `chua_thanh_toan`, không hoàn tiền.
  - Đơn `da_xac_nhan`: chỉ cho hủy khi còn >= 24 giờ trước **14:00:00 ngày `ngay_nhan_phong`**.
    - > 48 giờ: hoàn 100%, `so_tien_hoan = so_tien`, `thanh_toan.trang_thai='da_hoan_tien'`.
    - >= 24 giờ và <= 48 giờ: hoàn 50%, `so_tien_hoan = so_tien * 0.5`, `thanh_toan.trang_thai='da_hoan_tien'`.
    - < 24 giờ: từ chối `409`.
- **Response thành công (200) — hủy đơn `cho_thanh_toan`:**
```json
{
  "booking": {
    "ma_dat_phong": 6,
    "trang_thai": "da_huy",
    "ly_do_huy": "Thay đổi kế hoạch"
  },
  "payment": {
    "ma_dat_phong": 6,
    "trang_thai": "chua_thanh_toan",
    "so_tien_hoan": 0
  }
}
```
- **Response thành công (200) — hủy đơn `da_xac_nhan` (ví dụ hoàn 100%):**
```json
{
  "booking": {
    "ma_dat_phong": 3,
    "trang_thai": "da_huy",
    "ly_do_huy": "Thay đổi kế hoạch"
  },
  "payment": {
    "ma_dat_phong": 3,
    "so_tien": 3600000,
    "so_tien_hoan": 3600000,
    "trang_thai": "da_hoan_tien"
  }
}
```
- **Mã lỗi:**
  - `400` `{ "error": "Không thể hủy đơn ở trạng thái hiện tại" }`
  - `401` `{ "error": "Chưa xác thực" }`
  - `403` `{ "error": "Không có quyền hủy đơn này" }` hoặc `{ "error": "Tài khoản đã bị khóa" }`
  - `404` `{ "error": "Không tìm thấy đơn đặt phòng" }`
  - `409` `{ "error": "Chỉ được hủy đơn đã xác nhận khi còn ít nhất 24 giờ trước thời điểm check-in (14:00)" }`

### 8.4. Danh sách đơn của tôi
- **Method/Path:** `GET /api/bookings/me`
- **Quyền:** `khach`
- **Request:** không có tham số lọc
- **Ghi chú:** trước khi trả dữ liệu, thực hiện chuẩn hóa trạng thái đơn theo mục 3. API không phân trang.
- **Response thành công (200):**
```json
{
  "bookings": [
    {
      "ma_dat_phong": 5,
      "ma_nguoi_dung": 1,
      "ma_phong": 3,
      "ngay_nhan_phong": "2026-11-01",
      "ngay_tra_phong": "2026-11-03",
      "so_khach": 2,
      "trang_thai": "hoan_tat",
      "han_giu_phong": null,
      "ly_do_huy": null,
      "ngay_tao": "2026-11-18 08:00:00",
      "phong": {
        "ma_phong": 3,
        "ten_phong": "Superior ven sông",
        "thanh_pho": "Hội An",
        "gia_phong": 650000,
        "hinh_anh": "https://example.com/img/hoian-superior.jpg",
        "loai_phong": "Homestay"
      },
      "thanh_toan": {
        "ma_thanh_toan": 5,
        "so_tien": 1300000,
        "so_tien_hoan": 0,
        "phuong_thuc": "chuyen_khoan",
        "ngay_thanh_toan": "2026-11-01 09:00:00",
        "trang_thai": "da_thanh_toan"
      },
      "da_danh_gia": false
    }
  ]
}
```
- **Mã lỗi:**
  - `401` `{ "error": "Chưa xác thực" }`
  - `403` `{ "error": "Không có quyền truy cập" }` hoặc `{ "error": "Tài khoản đã bị khóa" }`

### 8.5. Danh sách đơn cho nhà cung cấp (chỉ đọc)
- **Method/Path:** `GET /api/bookings/provider`
- **Quyền:** `nha_cung_cap`
- **Request (query params, tùy chọn):** `ma_phong`, `trang_thai` (chỉ chấp nhận `da_xac_nhan` hoặc `hoan_tat`)
- **Ghi chú:** trước khi trả dữ liệu, thực hiện chuẩn hóa trạng thái đơn theo mục 3. Chỉ trả các đơn `da_xac_nhan`/`hoan_tat` thuộc phòng do nhà cung cấp sở hữu. Không có endpoint xác nhận/từ chối. API không phân trang.
- **Response thành công (200):**
```json
{
  "bookings": [
    {
      "ma_dat_phong": 3,
      "ma_nguoi_dung": 1,
      "ma_phong": 1,
      "ngay_nhan_phong": "2026-12-20",
      "ngay_tra_phong": "2026-12-23",
      "so_khach": 2,
      "trang_thai": "da_xac_nhan",
      "han_giu_phong": null,
      "ly_do_huy": null,
      "ngay_tao": "2026-11-18 08:00:00",
      "phong": {
        "ma_phong": 1,
        "ten_phong": "Deluxe hướng đồi"
      }
    }
  ]
}
```
- **Mã lỗi:**
  - `400` `{ "error": "Tham số lọc không hợp lệ" }`
  - `401` `{ "error": "Chưa xác thực" }`
  - `403` `{ "error": "Không có quyền truy cập" }` hoặc `{ "error": "Tài khoản đã bị khóa" }`

## 9. Đánh giá (Reviews)

### 9.1. Danh sách đánh giá công khai theo phòng
- **Method/Path:** `GET /api/reviews`
- **Quyền:** công khai
- **Request (query params):** `ma_phong` (bắt buộc)
- **Ví dụ:** `GET /api/reviews?ma_phong=1`
- **Response thành công (200):**
```json
{
  "reviews": [
    {
      "ma_danh_gia": 1,
      "ma_nguoi_dung": 1,
      "ma_dat_phong": 1,
      "xep_hang": 5,
      "binh_luan": "Phòng sạch, view đồi rất đẹp, nhân viên thân thiện.",
      "an": 0,
      "ngay_tao": "2026-10-13 10:00:00",
      "nguoi_dung": {
        "ma_nguoi_dung": 1,
        "ho_ten": "Nghiêm Sơn Hoàng"
      }
    }
  ]
}
```
- **Ghi chú:** chỉ trả đánh giá có `an = 0`.
- **Mã lỗi:**
  - `400` `{ "error": "Thiếu hoặc không hợp lệ tham số ma_phong" }`
  - `404` `{ "error": "Không tìm thấy phòng" }`

### 9.2. Tạo đánh giá
- **Method/Path:** `POST /api/reviews`
- **Quyền:** `khach`
- **Request (JSON body):**
```json
{
  "ma_dat_phong": 1,
  "xep_hang": 5,
  "binh_luan": "Phòng sạch, view đẹp."
}
```
- **Ghi chú xử lý:**
  - Trước khi kiểm tra điều kiện, thực hiện chuẩn hóa trạng thái đơn theo mục 3 (để đơn `da_xac_nhan` quá 12:00 ngày trả phòng được chuyển `hoan_tat`).
  - Chỉ chủ đơn được đánh giá; đơn phải ở trạng thái `hoan_tat` và hợp lệ để đánh giá.
  - Mỗi đặt phòng có tối đa 1 đánh giá.
  - Tạo đánh giá với `an = 0`.
- **Response thành công (201):**
```json
{
  "review": {
    "ma_danh_gia": 3,
    "ma_nguoi_dung": 1,
    "ma_dat_phong": 1,
    "xep_hang": 5,
    "binh_luan": "Phòng sạch, view đẹp.",
    "an": 0,
    "ngay_tao": "2026-11-18 10:20:00"
  }
}
```
- **Mã lỗi:**
  - `400` `{ "error": "Dữ liệu đánh giá không hợp lệ" }`
  - `401` `{ "error": "Chưa xác thực" }`
  - `403` `{ "error": "Không có quyền đánh giá đơn đặt phòng này" }` hoặc `{ "error": "Tài khoản đã bị khóa" }`
  - `404` `{ "error": "Không tìm thấy đơn đặt phòng" }`
  - `409` `{ "error": "Đơn đặt phòng chưa hoàn tất hoặc đã được đánh giá" }`

## 10. Nhà cung cấp (Provider)

### 10.1. Thống kê của nhà cung cấp
- **Method/Path:** `GET /api/provider/statistics`
- **Quyền:** `nha_cung_cap`
- **Request (query params, tùy chọn):** `from` (YYYY-MM-DD), `to` (YYYY-MM-DD)
- **Ghi chú:** thống kê dựa trên các phòng thuộc nhà cung cấp đang đăng nhập. Trước khi tính, thực hiện chuẩn hóa trạng thái đơn theo mục 3.
  - `so_phong`: số phòng thuộc nhà cung cấp.
  - `tong_luot_dat`: tổng số lượt đặt liên quan đến phòng của nhà cung cấp.
  - `doanh_thu_da_thanh_toan_theo_thang`: doanh thu từ `thanh_toan` có `trang_thai='da_thanh_toan'`, gộp theo tháng.
- **Response thành công (200):**
```json
{
  "statistics": {
    "so_phong": 4,
    "tong_luot_dat": 4,
    "doanh_thu_da_thanh_toan_theo_thang": [
      { "thang": "2026-10", "doanh_thu": 2400000 },
      { "thang": "2026-11", "doanh_thu": 3600000 }
    ]
  }
}
```
- **Mã lỗi:**
  - `400` `{ "error": "Tham số thống kê không hợp lệ" }`
  - `401` `{ "error": "Chưa xác thực" }`
  - `403` `{ "error": "Không có quyền truy cập" }` hoặc `{ "error": "Tài khoản đã bị khóa" }`

## 11. Quản trị (Admin)

> Tất cả endpoint trong mục này yêu cầu quyền `quan_tri`. Thiếu/sai token → `401`, không phải admin → `403`. Tài khoản bị khóa (`bi_khoa=1`) bị `403` ở mọi request có token. Các endpoint đọc/ghi đơn phải tuân thủ mục 3.
>
> **Endpoint quản trị khác đã triển khai (tóm tắt):** `PATCH /api/admin/users/:ma_nguoi_dung/role` đổi `vai_tro` (không được tự đổi chính mình); `DELETE /api/admin/users/:ma_nguoi_dung` xóa người dùng (không được tự xóa; có bản ghi liên quan khóa ngoại → `409`). Frontend dùng cả hai tại tab "Người dùng".

### 11.1. Danh sách người dùng
- **Method/Path:** `GET /api/admin/users`
- **Quyền:** `quan_tri`
- **Request:** không có tham số lọc (trả toàn bộ người dùng theo `ma_nguoi_dung` tăng dần)
- **Response thành công (200):**
```json
{
  "users": [
    {
      "ma_nguoi_dung": 1,
      "ho_ten": "Nghiêm Sơn Hoàng",
      "email": "hoangdaiban@gmail.com",
      "so_dien_thoai": "0901000001",
      "ngay_sinh": "2000-04-05",
      "gioi_tinh": "nam",
      "vai_tro": "khach",
      "bi_khoa": 0,
      "ngay_tao": "2026-11-18 08:00:00"
    }
  ]
}
```
- **Mã lỗi:** `401` `{ "error": "Chưa xác thực" }`, `403` `{ "error": "Không có quyền truy cập" }` hoặc `{ "error": "Tài khoản đã bị khóa" }`

### 11.2. Khóa / mở khóa tài khoản
- **Method/Path:** `PATCH /api/admin/users/:ma_nguoi_dung/lock`
- **Quyền:** `quan_tri`
- **Request (JSON body):**
```json
{ "bi_khoa": 1 }
```
- **Ghi chú:** `bi_khoa = 1` (khóa), `bi_khoa = 0` (mở khóa).
- **Response thành công (200):**
```json
{
  "user": {
    "ma_nguoi_dung": 2,
    "bi_khoa": 1
  }
}
```
- **Mã lỗi:**
  - `400` `{ "error": "Giá trị bi_khoa không hợp lệ" }` hoặc `{ "error": "Không thể khóa chính mình" }`
  - `401` `{ "error": "Chưa xác thực" }`
  - `403` `{ "error": "Không có quyền truy cập" }` hoặc `{ "error": "Tài khoản đã bị khóa" }`
  - `404` `{ "error": "Không tìm thấy người dùng" }`

### 11.3. Danh sách phòng (quản trị)
- **Method/Path:** `GET /api/admin/rooms`
- **Quyền:** `quan_tri`
- **Request:** không có tham số lọc.
- **Ghi chú:** trả về phòng ở mọi trạng thái duyệt. API không phân trang.
- **Response thành công (200):**
```json
{
  "rooms": [
    {
      "ma_phong": 9,
      "ma_nha_cung_cap": 3,
      "ten_phong": "Phòng mới",
      "loai_phong": "Homestay",
      "thanh_pho": "Đà Lạt",
      "dia_chi": "123 Đường ABC, Đà Lạt",
      "gia_phong": 800000,
      "suc_chua": 2,
      "trang_thai": "con_trong",
      "trang_thai_duyet": "cho_duyet",
      "mo_ta": "Mô tả phòng",
      "hinh_anh": "https://example.com/img/room.jpg"
    }
  ]
}
```
- **Mã lỗi:**
  - `400` `{ "error": "Tham số lọc không hợp lệ" }`
  - `401` `{ "error": "Chưa xác thực" }`
  - `403` `{ "error": "Không có quyền truy cập" }` hoặc `{ "error": "Tài khoản đã bị khóa" }`

### 11.4. Duyệt phòng (kiểm duyệt)
- **Method/Path:** `PATCH /api/admin/rooms/:ma_phong/duyet`
- **Quyền:** `quan_tri`
- **Request (JSON body):**
```json
{ "trang_thai_duyet": "da_duyet" }
```
- **Ghi chú:** `trang_thai_duyet` hợp lệ: `cho_duyet`, `da_duyet`, `tu_choi`.
- **Response thành công (200):**
```json
{
  "room": {
    "ma_phong": 9,
    "trang_thai_duyet": "da_duyet"
  }
}
```
- **Mã lỗi:**
  - `400` `{ "error": "Trạng thái duyệt không hợp lệ" }`
  - `401` `{ "error": "Chưa xác thực" }`
  - `403` `{ "error": "Không có quyền truy cập" }` hoặc `{ "error": "Tài khoản đã bị khóa" }`
  - `404` `{ "error": "Không tìm thấy phòng" }`

### 11.5. Danh sách đặt phòng (quản trị)
- **Method/Path:** `GET /api/admin/bookings`
- **Quyền:** `quan_tri`
- **Request:** không có tham số lọc
- **Ghi chú:** trước khi trả dữ liệu, thực hiện chuẩn hóa trạng thái đơn theo mục 3. API không phân trang.
- **Response thành công (200):**
```json
{
  "bookings": [
    {
      "ma_dat_phong": 4,
      "ma_nguoi_dung": 2,
      "ma_phong": 2,
      "ngay_nhan_phong": "2026-12-21",
      "ngay_tra_phong": "2026-12-24",
      "so_khach": 4,
      "trang_thai": "cho_thanh_toan",
      "han_giu_phong": "2026-11-18 10:30:00",
      "ly_do_huy": null,
      "ngay_tao": "2026-11-18 10:00:00",
      "thanh_toan": {
        "ma_thanh_toan": 4,
        "so_tien": 16500000,
        "so_tien_hoan": 0,
        "trang_thai": "chua_thanh_toan"
      }
    }
  ]
}
```
- **Mã lỗi:**
  - `400` `{ "error": "Tham số lọc không hợp lệ" }`
  - `401` `{ "error": "Chưa xác thực" }`
  - `403` `{ "error": "Không có quyền truy cập" }` hoặc `{ "error": "Tài khoản đã bị khóa" }`

### 11.6. Danh sách đánh giá (quản trị)
- **Method/Path:** `GET /api/admin/reviews`
- **Quyền:** `quan_tri`
- **Request (query params, tùy chọn):** `ma_phong`, `ma_nguoi_dung`, `an` (0|1)
- **Ghi chú:** trả về **tất cả** đánh giá, bao gồm cả `an = 1`. API không phân trang.
- **Response thành công (200):**
```json
{
  "reviews": [
    {
      "ma_danh_gia": 1,
      "ma_nguoi_dung": 1,
      "ma_dat_phong": 1,
      "xep_hang": 5,
      "binh_luan": "Phòng sạch, view đồi rất đẹp, nhân viên thân thiện.",
      "an": 0,
      "ngay_tao": "2026-10-13 10:00:00"
    },
    {
      "ma_danh_gia": 2,
      "ma_nguoi_dung": 2,
      "ma_dat_phong": 2,
      "xep_hang": 2,
      "binh_luan": "Nội dung bị ẩn.",
      "an": 1,
      "ngay_tao": "2026-10-25 09:00:00"
    }
  ]
}
```
- **Mã lỗi:**
  - `400` `{ "error": "Tham số lọc không hợp lệ" }`
  - `401` `{ "error": "Chưa xác thực" }`
  - `403` `{ "error": "Không có quyền truy cập" }` hoặc `{ "error": "Tài khoản đã bị khóa" }`

### 11.7. Ẩn / hiện đánh giá
- **Method/Path:** `PATCH /api/admin/reviews/:ma_danh_gia/an`
- **Quyền:** `quan_tri`
- **Request (JSON body):**
```json
{ "an": 1 }
```
- **Ghi chú:** `an = 1` (ẩn), `an = 0` (hiện).
- **Response thành công (200):**
```json
{
  "review": {
    "ma_danh_gia": 1,
    "an": 1
  }
}
```
- **Mã lỗi:**
  - `400` `{ "error": "Giá trị an không hợp lệ" }`
  - `401` `{ "error": "Chưa xác thực" }`
  - `403` `{ "error": "Không có quyền truy cập" }` hoặc `{ "error": "Tài khoản đã bị khóa" }`
  - `404` `{ "error": "Không tìm thấy đánh giá" }`

### 11.8. CRUD tiện nghi (`tien_nghi`)

#### 11.8.1. Danh sách tiện nghi (quản trị)
- **Method/Path:** `GET /api/admin/tien-nghi`
- **Quyền:** `quan_tri`
- **Response thành công (200):**
```json
{
  "tien_nghi": [
    { "ma_tien_nghi": 1, "ten_tien_nghi": "Wifi miễn phí", "mo_ta": "Wifi tốc độ cao toàn khu" }
  ]
}
```
- **Mã lỗi:** `401` `{ "error": "Chưa xác thực" }`, `403` `{ "error": "Không có quyền truy cập" }` hoặc `{ "error": "Tài khoản đã bị khóa" }`

#### 11.8.2. Tạo tiện nghi
- **Method/Path:** `POST /api/admin/tien-nghi`
- **Quyền:** `quan_tri`
- **Request (JSON body):**
```json
{ "ten_tien_nghi": "Điều hòa", "mo_ta": "Điều hòa trong phòng" }
```
- **Response thành công (201):**
```json
{
  "tien_nghi": {
    "ma_tien_nghi": 5,
    "ten_tien_nghi": "Điều hòa",
    "mo_ta": "Điều hòa trong phòng"
  }
}
```
- **Mã lỗi:** `400` `{ "error": "Dữ liệu tiện nghi không hợp lệ" }`, `401`, `403`, `409` `{ "error": "Tiện nghi đã tồn tại" }`

#### 11.8.3. Cập nhật tiện nghi
- **Method/Path:** `PUT /api/admin/tien-nghi/:ma_tien_nghi`
- **Quyền:** `quan_tri`
- **Request (JSON body):**
```json
{ "ten_tien_nghi": "Điều hòa nhiệt độ", "mo_ta": "Điều hòa hai chiều" }
```
- **Response thành công (200):**
```json
{
  "tien_nghi": {
    "ma_tien_nghi": 5,
    "ten_tien_nghi": "Điều hòa nhiệt độ",
    "mo_ta": "Điều hòa hai chiều"
  }
}
```
- **Mã lỗi:** `400` `{ "error": "Dữ liệu tiện nghi không hợp lệ" }`, `401`, `403`, `404` `{ "error": "Không tìm thấy tiện nghi" }`, `409` `{ "error": "Tiện nghi đã tồn tại" }`

#### 11.8.4. Xóa tiện nghi
- **Method/Path:** `DELETE /api/admin/tien-nghi/:ma_tien_nghi`
- **Quyền:** `quan_tri`
- **Response thành công (200):**
```json
{ "message": "Đã xóa tiện nghi", "ma_tien_nghi": 5 }
```
- **Mã lỗi:** `401`, `403`, `404` `{ "error": "Không tìm thấy tiện nghi" }`, `409` `{ "error": "Không thể xóa tiện nghi đang được sử dụng" }`

### 11.9. CRUD dịch vụ (`dich_vu`)

#### 11.9.1. Danh sách dịch vụ (quản trị)
- **Method/Path:** `GET /api/admin/dich-vu`
- **Quyền:** `quan_tri`
- **Response thành công (200):**
```json
{
  "dich_vu": [
    { "ma_dich_vu": 1, "ten_dich_vu": "Đưa đón sân bay", "gia": 250000 }
  ]
}
```
- **Mã lỗi:** `401` `{ "error": "Chưa xác thực" }`, `403` `{ "error": "Không có quyền truy cập" }` hoặc `{ "error": "Tài khoản đã bị khóa" }`

#### 11.9.2. Tạo dịch vụ
- **Method/Path:** `POST /api/admin/dich-vu`
- **Quyền:** `quan_tri`
- **Request (JSON body):**
```json
{ "ten_dich_vu": "Spa", "gia": 300000 }
```
- **Response thành công (201):**
```json
{
  "dich_vu": {
    "ma_dich_vu": 4,
    "ten_dich_vu": "Spa",
    "gia": 300000
  }
}
```
- **Mã lỗi:** `400` `{ "error": "Dữ liệu dịch vụ không hợp lệ" }`, `401`, `403`, `409` `{ "error": "Dịch vụ đã tồn tại" }`

#### 11.9.3. Cập nhật dịch vụ
- **Method/Path:** `PUT /api/admin/dich-vu/:ma_dich_vu`
- **Quyền:** `quan_tri`
- **Request (JSON body):**
```json
{ "ten_dich_vu": "Spa thư giãn", "gia": 350000 }
```
- **Response thành công (200):**
```json
{
  "dich_vu": {
    "ma_dich_vu": 4,
    "ten_dich_vu": "Spa thư giãn",
    "gia": 350000
  }
}
```
- **Mã lỗi:** `400` `{ "error": "Dữ liệu dịch vụ không hợp lệ" }`, `401`, `403`, `404` `{ "error": "Không tìm thấy dịch vụ" }`, `409` `{ "error": "Dịch vụ đã tồn tại" }`

#### 11.9.4. Xóa dịch vụ
- **Method/Path:** `DELETE /api/admin/dich-vu/:ma_dich_vu`
- **Quyền:** `quan_tri`
- **Response thành công (200):**
```json
{ "message": "Đã xóa dịch vụ", "ma_dich_vu": 4 }
```
- **Mã lỗi:** `401`, `403`, `404` `{ "error": "Không tìm thấy dịch vụ" }`, `409` `{ "error": "Không thể xóa dịch vụ đang được sử dụng" }`

### 11.10. Thống kê (quản trị)
- **Method/Path:** `GET /api/admin/statistics`
- **Quyền:** `quan_tri`
- **Request:** không có tham số lọc (không hỗ trợ `from`, `to`, `group_by`).
- **Ghi chú:** trước khi tính, thực hiện chuẩn hóa trạng thái đơn theo mục 3. Doanh thu = `SUM(so_tien - so_tien_hoan)` trên các bản ghi `thanh_toan` có `trang_thai` là `da_thanh_toan` hoặc `da_hoan_tien` (đã trừ tiền hoàn).
- **Response thành công (200):**
```json
{
  "users": 5,
  "rooms": 8,
  "bookings": 5,
  "revenue": 9250000
}
```
- **Mã lỗi:**
  - `401` `{ "error": "Chưa xác thực" }`
  - `403` `{ "error": "Không có quyền truy cập" }` hoặc `{ "error": "Tài khoản đã bị khóa" }`

> Frontend hiện **tự tính** các số liệu trên tab "Tổng quan" từ snapshot `/api/bootstrap` thay vì gọi endpoint này; endpoint vẫn sẵn sàng cho báo cáo/kiểm thử API.

## 12. Chưa làm / làm một phần

- **Admin override hủy/hoàn tiền (OQ-18) — làm một phần:** Admin đã gọi được `POST /api/bookings/:ma_dat_phong/cancel` (bỏ qua mốc 24 giờ, hoàn 100% nếu đơn đã thanh toán) nhưng **chưa** có endpoint riêng, **chưa** bắt buộc lý do, **chưa** lưu lịch sử can thiệp (người thực hiện / trạng thái trước-sau / thời điểm) và **chưa** cho chọn tỷ lệ hoàn khác 100%. Admin cũng **không** có endpoint sửa chi tiết booking (đúng SRS OQ-18).
- **Trạng thái duyệt nhà cung cấp (OQ-08 / SRS FR16) — chưa làm:** CSDL chỉ có `vai_tro` và `bi_khoa`; chưa có cột trạng thái `PENDING/APPROVED/REJECTED` cho tài khoản và chưa có endpoint duyệt/từ chối Provider. Hiện chỉ có kiểm duyệt phòng (`phong.trang_thai_duyet`) và khóa/mở khóa tài khoản.
- **Xóa đánh giá (SRS OQ-05 giá trị tạm "xóa") — chưa làm:** chỉ có ẩn/hiện (`PATCH /admin/reviews/:id/an`).
- **Thực thể cơ sở lưu trú / quản lý số lượng phòng (SRS FR13–FR14, BR05) — chưa làm:** một bản ghi `phong` tương ứng một chỗ ở, `loai_phong` là chuỗi; không có bảng cơ sở lưu trú, không có trường số lượng phòng.
- **Lịch sử trạng thái đơn / lịch sử phê duyệt Provider (SRS §9.2, FR19, BR12) — chưa làm:** không có bảng `BookingStatusHistory` hay `ProviderApprovalHistory`.
- **Tự động `hoan_tat`/`het_han` bằng tác vụ nền (SRS BR13–BR14) — làm một phần:** chỉ chuẩn hóa "lười" khi có endpoint được gọi (§3); không có cron/timer nền.

## 13. Tóm tắt mã lỗi chung

| Mã | Ý nghĩa | Ví dụ thông báo |
|---|---|---|
| 400 | Dữ liệu yêu cầu không hợp lệ/thiếu | `{ "error": "Dữ liệu không hợp lệ" }` |
| 401 | Chưa xác thực hoặc token không hợp lệ/hết hạn | `{ "error": "Token không hợp lệ hoặc đã hết hạn" }` |
| 403 | Không có quyền truy cập hoặc tài khoản bị khóa | `{ "error": "Không có quyền truy cập" }`, `{ "error": "Tài khoản đã bị khóa" }` |
| 404 | Không tìm thấy tài nguyên | `{ "error": "Không tìm thấy phòng" }` |
| 409 | Xung đột trạng thái/nghiệp vụ | `{ "error": "Phòng không khả dụng trong khoảng thời gian đã chọn" }`, `{ "error": "Đơn đặt phòng đã hết hạn giữ chỗ" }` |
| 402 | Thanh toán mô phỏng bị từ chối (thẻ/OTP thử) | `{ "error": "..." }` — mã `51` (không đủ số dư), `62` (thẻ bị khóa), `13` (OTP sai), `10` (thẻ không hợp lệ) nằm trong thông báo |
| 429 | Vượt giới hạn tần suất (30/phút với cổng thanh toán; 30/15 phút với auth) hoặc phiên bị khóa sau 3 lần thử sai | `{ "error": "Bạn thao tác quá nhanh, vui lòng thử lại sau" }` |
