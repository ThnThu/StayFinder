-- =====================================================================
-- CÁC CÂU LỆNH SQL TIÊU BIỂU (dùng cho báo cáo mục 5.3 và ảnh minh chứng "Kết quả Database")
-- Chạy sau khi đã nạp Database/travel.sql:  USE travel;
-- Trong backend, giá trị người dùng luôn truyền qua dấu ? (Prepared Statement); ở đây dùng giá trị mẫu để chạy trực tiếp.
-- =====================================================================
USE travel;

-- ---- A. Minh chứng cho từng chức năng (chụp kết quả sau khi thao tác trên giao diện) ----
-- A1. Đăng ký: bản ghi người dùng mới, mật khẩu đã băm bcrypt (bắt đầu bằng $2a$/$2b$)
SELECT ma_nguoi_dung, ho_ten, email, LEFT(mat_khau, 7) AS mat_khau_bam, vai_tro, ngay_tao
FROM nguoi_dung ORDER BY ma_nguoi_dung DESC LIMIT 3;

-- A2. Đăng phòng (CRUD phòng): phòng mới ở trạng thái chờ duyệt + tiện nghi liên kết
SELECT p.ma_phong, p.ten_phong, p.gia_phong, p.trang_thai, p.trang_thai_duyet,
       GROUP_CONCAT(t.ten_tien_nghi SEPARATOR ', ') AS tien_nghi
FROM phong p
LEFT JOIN phong_tien_nghi pt ON pt.ma_phong = p.ma_phong
LEFT JOIN tien_nghi t        ON t.ma_tien_nghi = pt.ma_tien_nghi
GROUP BY p.ma_phong ORDER BY p.ma_phong DESC LIMIT 5;

-- A3. Đặt phòng + thanh toán: đơn giữ chỗ 30 phút và khoản thanh toán tương ứng
SELECT d.ma_dat_phong, d.ma_nguoi_dung, d.ma_phong, d.ngay_nhan_phong, d.ngay_tra_phong,
       d.trang_thai, d.han_giu_phong, t.so_tien, t.phuong_thuc, t.trang_thai AS tt_thanh_toan
FROM dat_phong d JOIN thanh_toan t USING (ma_dat_phong)
ORDER BY d.ma_dat_phong DESC LIMIT 5;

-- A4. Hủy đơn + hoàn tiền
SELECT d.ma_dat_phong, d.trang_thai, d.ly_do_huy, t.so_tien, t.so_tien_hoan, t.trang_thai
FROM dat_phong d JOIN thanh_toan t USING (ma_dat_phong) WHERE d.trang_thai = 'da_huy';

-- A5. Đánh giá
SELECT g.ma_danh_gia, g.ma_dat_phong, g.xep_hang, g.binh_luan, g.an FROM danh_gia g ORDER BY g.ma_danh_gia DESC;

-- A6. Quản trị: tài khoản bị khóa, phòng chờ duyệt
SELECT ma_nguoi_dung, ho_ten, vai_tro, bi_khoa FROM nguoi_dung WHERE bi_khoa = 1;
SELECT ma_phong, ten_phong, trang_thai_duyet FROM phong WHERE trang_thai_duyet <> 'da_duyet';

-- ---- B. Truy vấn tiêu biểu của hệ thống (tương ứng câu lệnh trong Backend/services/rooms.js) ----
-- B1. Tìm phòng trống theo thành phố, ngày, sức chứa, giá (loại các phòng bị đơn khác chặn)
SELECT p.ma_phong, p.ten_phong, p.gia_phong
FROM phong p
WHERE p.trang_thai_duyet = 'da_duyet' AND p.trang_thai = 'con_trong'
  AND p.thanh_pho = 'Đà Lạt' AND p.suc_chua >= 2 AND p.gia_phong <= 3000000
  AND NOT EXISTS (
        SELECT 1 FROM dat_phong d
        WHERE d.ma_phong = p.ma_phong
          AND (d.trang_thai = 'da_xac_nhan' OR (d.trang_thai = 'cho_thanh_toan' AND d.han_giu_phong > NOW()))
          AND d.ngay_nhan_phong < '2026-12-25' AND d.ngay_tra_phong > '2026-12-22')
ORDER BY p.gia_phong;

-- B2. Điểm trung bình và số đánh giá của từng phòng (bỏ đánh giá bị ẩn)
SELECT p.ma_phong, p.ten_phong, ROUND(AVG(g.xep_hang), 2) AS diem_tb, COUNT(g.ma_danh_gia) AS so_danh_gia
FROM phong p
LEFT JOIN dat_phong d ON d.ma_phong = p.ma_phong
LEFT JOIN danh_gia g  ON g.ma_dat_phong = d.ma_dat_phong AND g.an = 0
GROUP BY p.ma_phong;

-- B3. Doanh thu đã thanh toán theo tháng của một nhà cung cấp
SELECT DATE_FORMAT(t.ngay_thanh_toan, '%Y-%m') AS thang, SUM(t.so_tien) AS doanh_thu
FROM thanh_toan t JOIN dat_phong d USING (ma_dat_phong) JOIN phong p USING (ma_phong)
WHERE p.ma_nha_cung_cap = 3 AND t.trang_thai = 'da_thanh_toan'
GROUP BY thang ORDER BY thang;

-- B4. Nhả giữ phòng quá hạn / tự hoàn tất sau 12:00 ngày trả phòng (hàm normalizeBookings)
UPDATE dat_phong SET trang_thai = 'het_han' WHERE trang_thai = 'cho_thanh_toan' AND han_giu_phong <= NOW();
UPDATE dat_phong SET trang_thai = 'hoan_tat' WHERE trang_thai = 'da_xac_nhan' AND TIMESTAMP(ngay_tra_phong, '12:00:00') <= NOW();

-- ---- C. Minh họa SQL Injection (CHỈ để giải thích trong báo cáo, không chạy trên dữ liệu thật) ----
-- Cách viết SAI (nối chuỗi): "SELECT * FROM nguoi_dung WHERE email='" + email + "'"
--   email = ' OR '1'='1   =>   SELECT * FROM nguoi_dung WHERE email='' OR '1'='1'   (trả về mọi tài khoản)
-- Cách viết ĐÚNG (Prepared Statement, Backend/routes/auth.js):
--   pool.execute('SELECT * FROM nguoi_dung WHERE email=?', [email])
--   Chuỗi ' OR '1'='1 chỉ được coi là GIÁ TRỊ của email, không bao giờ là một phần của câu lệnh => không khớp bản ghi nào.
