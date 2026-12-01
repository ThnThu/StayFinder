-- Nâng cấp CSDL ĐANG CHẠY cho cổng thanh toán giả lập. Chạy ĐÚNG MỘT LẦN.
-- Nếu đã nạp lại travel.sql (bản đã có cột ma_giao_dich) thì KHÔNG cần chạy file này.
-- Chỉ thêm cột/khóa, KHÔNG xóa dữ liệu, KHÔNG tạo bảng mới.
USE travel;
ALTER TABLE thanh_toan
    ADD COLUMN ma_giao_dich VARCHAR(40) NULL AFTER trang_thai,
    ADD UNIQUE KEY uq_thanh_toan_giao_dich (ma_giao_dich);
