DROP DATABASE IF EXISTS travel;
CREATE DATABASE travel
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;
USE travel;

-- 1. Người dùng (khách, nhà cung cấp, quản trị viên)
CREATE TABLE nguoi_dung (
    ma_nguoi_dung INT UNSIGNED NOT NULL AUTO_INCREMENT,
    ho_ten        VARCHAR(100) NOT NULL,
    email         VARCHAR(120) NOT NULL,
    mat_khau      VARCHAR(255) NOT NULL,          -- lưu mật khẩu đã băm (bcrypt/argon2)
    so_dien_thoai VARCHAR(20),
    ngay_sinh     DATE,
    gioi_tinh     ENUM('nam','nu','khac'),
    vai_tro       ENUM('khach','nha_cung_cap','quan_tri') NOT NULL DEFAULT 'khach',
    bi_khoa       TINYINT(1) NOT NULL DEFAULT 0,
    ngay_tao      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (ma_nguoi_dung),
    UNIQUE KEY uq_nguoi_dung_email (email)
) ENGINE=InnoDB;

-- 2. Phòng / chỗ ở do nhà cung cấp đăng
CREATE TABLE phong (
    ma_phong         INT UNSIGNED NOT NULL AUTO_INCREMENT,
    ma_nha_cung_cap  INT UNSIGNED NOT NULL,
    ten_phong        VARCHAR(150) NOT NULL,
    loai_phong       VARCHAR(50)  NOT NULL,        -- khách sạn, homestay, villa, căn hộ...
    thanh_pho        VARCHAR(80)  NOT NULL,
    dia_chi          VARCHAR(255) NOT NULL,
    gia_phong        DECIMAL(12,0) NOT NULL,       -- VND / đêm
    suc_chua         TINYINT UNSIGNED NOT NULL,
    trang_thai       ENUM('con_trong','ngung_cho_thue','bao_tri') NOT NULL DEFAULT 'con_trong',
    trang_thai_duyet ENUM('cho_duyet','da_duyet','tu_choi') NOT NULL DEFAULT 'cho_duyet',
    mo_ta            TEXT,
    hinh_anh         VARCHAR(255),
    PRIMARY KEY (ma_phong),
    CONSTRAINT fk_phong_nha_cung_cap FOREIGN KEY (ma_nha_cung_cap)
        REFERENCES nguoi_dung (ma_nguoi_dung) ON DELETE CASCADE,
    CONSTRAINT chk_phong_gia CHECK (gia_phong > 0),
    CONSTRAINT chk_phong_suc_chua CHECK (suc_chua > 0)
) ENGINE=InnoDB;

-- 3. Đặt phòng
CREATE TABLE dat_phong (
    ma_dat_phong    INT UNSIGNED NOT NULL AUTO_INCREMENT,
    ma_nguoi_dung   INT UNSIGNED NOT NULL,
    ma_phong        INT UNSIGNED NOT NULL,
    ngay_nhan_phong DATE NOT NULL,
    ngay_tra_phong  DATE NOT NULL,
    so_khach        TINYINT UNSIGNED NOT NULL,
    trang_thai      ENUM('cho_thanh_toan','da_xac_nhan','da_huy','hoan_tat','het_han') NOT NULL DEFAULT 'cho_thanh_toan',
    han_giu_phong   DATETIME NULL,
    ly_do_huy       VARCHAR(255) NULL,
    ngay_tao        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (ma_dat_phong),
    CONSTRAINT fk_dat_phong_nguoi_dung FOREIGN KEY (ma_nguoi_dung) REFERENCES nguoi_dung (ma_nguoi_dung),
    CONSTRAINT fk_dat_phong_phong FOREIGN KEY (ma_phong) REFERENCES phong (ma_phong),
    CONSTRAINT chk_dat_phong_ngay CHECK (ngay_tra_phong > ngay_nhan_phong),
    CONSTRAINT chk_dat_phong_so_khach CHECK (so_khach > 0)
) ENGINE=InnoDB;

-- 4. Thanh toán (mỗi đặt phòng có tối đa một thanh toán)
CREATE TABLE thanh_toan (
    ma_thanh_toan   INT UNSIGNED NOT NULL AUTO_INCREMENT,
    ma_dat_phong    INT UNSIGNED NOT NULL,
    so_tien         DECIMAL(12,0) NOT NULL,
    so_tien_hoan    DECIMAL(12,0) NOT NULL DEFAULT 0,
    phuong_thuc     ENUM('tien_mat','the','chuyen_khoan','vi_dien_tu') NOT NULL,
    ngay_thanh_toan DATETIME NULL,
    trang_thai      ENUM('chua_thanh_toan','da_thanh_toan','da_hoan_tien') NOT NULL DEFAULT 'chua_thanh_toan',
    ma_giao_dich    VARCHAR(40) NULL,                -- mã giao dịch của cổng giả lập (NULL nếu chưa thanh toán)
    PRIMARY KEY (ma_thanh_toan),
    UNIQUE KEY uq_thanh_toan_dat_phong (ma_dat_phong),
    UNIQUE KEY uq_thanh_toan_giao_dich (ma_giao_dich),
    CONSTRAINT fk_thanh_toan_dat_phong FOREIGN KEY (ma_dat_phong) REFERENCES dat_phong (ma_dat_phong),
    CONSTRAINT chk_thanh_toan_so_tien CHECK (so_tien > 0),
    CONSTRAINT chk_thanh_toan_so_tien_hoan CHECK (so_tien_hoan >= 0)
) ENGINE=InnoDB;

-- 5. Đánh giá (mỗi đặt phòng có tối đa một đánh giá)
CREATE TABLE danh_gia (
    ma_danh_gia   INT UNSIGNED NOT NULL AUTO_INCREMENT,
    ma_nguoi_dung INT UNSIGNED NOT NULL,
    ma_dat_phong  INT UNSIGNED NOT NULL,
    xep_hang      TINYINT UNSIGNED NOT NULL,
    binh_luan     TEXT,
    an            TINYINT(1) NOT NULL DEFAULT 0,
    ngay_tao      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (ma_danh_gia),
    UNIQUE KEY uq_danh_gia_dat_phong (ma_dat_phong),
    CONSTRAINT fk_danh_gia_nguoi_dung FOREIGN KEY (ma_nguoi_dung) REFERENCES nguoi_dung (ma_nguoi_dung),
    CONSTRAINT fk_danh_gia_dat_phong FOREIGN KEY (ma_dat_phong)
        REFERENCES dat_phong (ma_dat_phong) ON DELETE CASCADE,
    CONSTRAINT chk_danh_gia_xep_hang CHECK (xep_hang BETWEEN 1 AND 5)
) ENGINE=InnoDB;

-- 6. Tiện nghi và bảng nối phòng - tiện nghi (n-n)
CREATE TABLE tien_nghi (
    ma_tien_nghi  INT UNSIGNED NOT NULL AUTO_INCREMENT,
    ten_tien_nghi VARCHAR(80) NOT NULL,
    mo_ta         VARCHAR(255),
    PRIMARY KEY (ma_tien_nghi),
    UNIQUE KEY uq_tien_nghi_ten (ten_tien_nghi)
) ENGINE=InnoDB;

CREATE TABLE phong_tien_nghi (
    ma_phong     INT UNSIGNED NOT NULL,
    ma_tien_nghi INT UNSIGNED NOT NULL,
    PRIMARY KEY (ma_phong, ma_tien_nghi),
    CONSTRAINT fk_ptn_phong FOREIGN KEY (ma_phong) REFERENCES phong (ma_phong) ON DELETE CASCADE,
    CONSTRAINT fk_ptn_tien_nghi FOREIGN KEY (ma_tien_nghi) REFERENCES tien_nghi (ma_tien_nghi) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 7. Dịch vụ đi kèm và bảng nối phòng - dịch vụ (n-n)
CREATE TABLE dich_vu (
    ma_dich_vu  INT UNSIGNED NOT NULL AUTO_INCREMENT,
    ten_dich_vu VARCHAR(80) NOT NULL,
    gia         DECIMAL(12,0) NOT NULL DEFAULT 0,
    PRIMARY KEY (ma_dich_vu),
    UNIQUE KEY uq_dich_vu_ten (ten_dich_vu),
    CONSTRAINT chk_dich_vu_gia CHECK (gia >= 0)
) ENGINE=InnoDB;

CREATE TABLE phong_dich_vu (
    ma_phong   INT UNSIGNED NOT NULL,
    ma_dich_vu INT UNSIGNED NOT NULL,
    PRIMARY KEY (ma_phong, ma_dich_vu),
    CONSTRAINT fk_pdv_phong FOREIGN KEY (ma_phong) REFERENCES phong (ma_phong) ON DELETE CASCADE,
    CONSTRAINT fk_pdv_dich_vu FOREIGN KEY (ma_dich_vu) REFERENCES dich_vu (ma_dich_vu) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 8. Chỉ mục phục vụ tìm kiếm
CREATE INDEX idx_phong_thanh_pho_trang_thai ON phong (thanh_pho, trang_thai, trang_thai_duyet);
CREATE INDEX idx_dat_phong_phong_trang_thai_ngay ON dat_phong (ma_phong, trang_thai, ngay_nhan_phong, ngay_tra_phong, han_giu_phong);

-- =====================================================
-- DỮ LIỆU MẪU (khóa tự tăng bắt đầu từ 1 trên CSDL mới)
-- Mật khẩu đã băm bằng bcrypt (bcryptjs, cost 10). Xem Database/README.md để biết mật khẩu gốc.
-- =====================================================
INSERT INTO nguoi_dung (ho_ten, email, mat_khau, so_dien_thoai, ngay_sinh, gioi_tinh, vai_tro, bi_khoa) VALUES
('Nghiêm Sơn Hoàng', 'hoangdaiban@gmail.com',   '$2a$10$gx.EL4EHf.g4FKKooMb2j.IWtkbCe6nUZgk/Uz.jqGVaa/T1wfHmm', '0901000001', '2000-04-05', 'nam', 'khach',         0),
('Trần Thị Diệu An',  'an.tran@gmail.com',        '$2a$10$.TBbLxGc16tuYi9zq7VOWOsg2Rw8htAYNHwjU0x5QjEZZpzYUkWA.', '0901000002', '2000-07-21', 'nu',  'khach',         0),
('An Khánh Huy',      'bixedo.e@gmail.com',       '$2a$10$p88gxxsw/QLCQWfiEE2ws.94SYDr9pOSn8xfNDRUpunM4P2bxJZxC', '0901000003', '2001-12-30', 'nam', 'nha_cung_cap',  0),
('Phạm Thu Dung',     'dung.pham@example.com',    '$2a$10$sl.6KtHQMUsgnLZ5ueYHzOHxjVaxD6hW2bAJxs0GCJ8jW5uUViltm', '0901000004', '1990-05-30', 'nu',  'nha_cung_cap',  0),
('Quản trị viên',     'admin@example.com',        '$2a$10$H4aKBX3Vxga2AvxGJmQeCewwwYxFAN.y0ZSq8b4jsBsT413XWwynC', NULL,         NULL,         NULL,  'quan_tri',      0);

INSERT INTO phong (ma_nha_cung_cap, ten_phong, loai_phong, thanh_pho, dia_chi, gia_phong, suc_chua, trang_thai, trang_thai_duyet, mo_ta, hinh_anh) VALUES
(3, 'Deluxe hướng đồi',      'Resort',   'Đà Lạt', '12 Trần Hưng Đạo, Đà Lạt', 1200000, 2, 'con_trong', 'da_duyet', 'Phòng 32 m2 nhìn ra đồi thông', 'https://example.com/img/dalat-deluxe.jpg'),
(3, 'Pine Hill Villa',       'Villa',    'Đà Lạt', '88 Khe Sanh, Đà Lạt',      5500000, 8, 'con_trong', 'da_duyet', 'Villa nguyên căn cho nhóm đông', 'https://example.com/img/dalat-villa.jpg'),
(4, 'Superior ven sông',     'Homestay', 'Hội An', '45 Bạch Đằng, Hội An',      650000, 2, 'con_trong', 'da_duyet', 'Homestay gần phố cổ',            'https://example.com/img/hoian-superior.jpg'),
(4, 'Phòng gia đình Hội An', 'Homestay', 'Hội An', '47 Bạch Đằng, Hội An',      900000, 4, 'bao_tri',   'da_duyet', 'Đang sửa chữa',                  'https://example.com/img/hoian-family.jpg'),
-- Phòng ở Kiên Giang (mã phòng 5 đến 8)
(3, 'Bungalow biển Bãi Sao',      'Resort',    'Kiên Giang', 'Bãi Sao, Phú Quốc, Kiên Giang',        1800000, 3, 'con_trong', 'da_duyet', 'Bungalow gần biển, có ban công',          'https://example.com/img/phuquoc-bungalow.jpg'),
(3, 'Villa hồ bơi Dương Đông',    'Villa',     'Kiên Giang', 'Dương Đông, Phú Quốc, Kiên Giang',     4200000, 6, 'con_trong', 'da_duyet', 'Villa riêng có hồ bơi, sức chứa 6 khách', 'https://example.com/img/phuquoc-villa.jpg'),
(4, 'Homestay trung tâm Rạch Giá', 'Homestay',  'Kiên Giang', 'Phường Vĩnh Thanh, Rạch Giá, Kiên Giang', 500000, 2, 'con_trong', 'da_duyet', 'Homestay gần chợ đêm và bến tàu',       'https://example.com/img/rachgia-homestay.jpg'),
(4, 'Phòng hướng biển Hà Tiên',   'Khách sạn', 'Kiên Giang', 'Đông Hồ, Hà Tiên, Kiên Giang',          950000, 3, 'con_trong', 'da_duyet', 'Phòng nhìn ra biển Đông Hồ',           'https://example.com/img/hatien-room.jpg');

INSERT INTO tien_nghi (ten_tien_nghi, mo_ta) VALUES
('Wifi miễn phí', 'Wifi tốc độ cao toàn khu'),
('Hồ bơi',        'Hồ bơi ngoài trời'),
('Bữa sáng',      'Buffet sáng'),
('Bãi đỗ xe',     'Bãi đỗ xe miễn phí');

INSERT INTO phong_tien_nghi (ma_phong, ma_tien_nghi) VALUES
(1, 1), (1, 2), (1, 3), (2, 1), (2, 4), (3, 1), (3, 3), (3, 4),
(5, 1), (5, 2), (5, 3), (6, 1), (6, 2), (6, 4), (7, 1), (7, 3), (8, 1), (8, 3), (8, 4);

INSERT INTO dich_vu (ten_dich_vu, gia) VALUES
('Đưa đón sân bay', 250000),
('Thuê xe máy',     150000),
('Giặt ủi',          50000);

INSERT INTO phong_dich_vu (ma_phong, ma_dich_vu) VALUES
(1, 1), (1, 3), (3, 2), (3, 3), (5, 2), (6, 1), (8, 3);

INSERT INTO dat_phong (ma_nguoi_dung, ma_phong, ngay_nhan_phong, ngay_tra_phong, so_khach, trang_thai, han_giu_phong, ly_do_huy) VALUES
(1, 1, '2026-10-10', '2026-10-12', 2, 'hoan_tat',       NULL,                                   NULL),
(2, 3, '2026-10-20', '2026-10-23', 2, 'hoan_tat',       NULL,                                   NULL),
(1, 1, '2026-12-20', '2026-12-23', 2, 'da_xac_nhan',    NULL,                                   NULL),
(2, 2, '2026-12-21', '2026-12-24', 4, 'cho_thanh_toan', DATE_ADD(NOW(), INTERVAL 30 MINUTE),    NULL),
(1, 3, '2026-11-01', '2026-11-03', 2, 'hoan_tat',       NULL,                                   NULL);

INSERT INTO thanh_toan (ma_dat_phong, so_tien, so_tien_hoan, phuong_thuc, ngay_thanh_toan, trang_thai, ma_giao_dich) VALUES
(1, 2400000,  0, 'chuyen_khoan', '2026-10-10 09:15:00', 'da_thanh_toan',  'SF20261010091500A1B2C3'),
(2, 1950000,  0, 'vi_dien_tu',   '2026-10-20 14:30:00', 'da_thanh_toan',  'SF20261020143000D4E5F6'),
(3, 3600000,  0, 'the',          '2026-11-10 10:00:00', 'da_thanh_toan',  'SF20261110100000778899'),
(4, 16500000, 0, 'chuyen_khoan', NULL,                  'chua_thanh_toan', NULL),
(5, 1300000,  0, 'chuyen_khoan', '2026-11-01 09:00:00', 'da_thanh_toan',  'SF20261101090000AABBCC');

INSERT INTO danh_gia (ma_nguoi_dung, ma_dat_phong, xep_hang, binh_luan, an) VALUES
(1, 1, 5, 'Phòng sạch, view đồi rất đẹp, nhân viên thân thiện.', 0),
(2, 2, 4, 'Homestay gần phố cổ, bữa sáng ngon nhưng phòng hơi nhỏ.', 0);

-- =====================================================
-- TRUY VẤN MẪU
-- =====================================================
-- Phòng còn trống ở Đà Lạt từ 25/12/2026 đến 28/12/2026 cho 2 khách
-- Chặn phòng có đơn da_xac_nhan hoặc đơn cho_thanh_toan còn trong hạn giữ phòng (han_giu_phong > NOW())
SELECT p.ma_phong, p.ten_phong, p.gia_phong
FROM phong p
WHERE p.thanh_pho = 'Đà Lạt'
  AND p.trang_thai = 'con_trong'
  AND p.trang_thai_duyet = 'da_duyet'
  AND p.suc_chua >= 2
  AND NOT EXISTS (
        SELECT 1 FROM dat_phong d
        WHERE d.ma_phong = p.ma_phong
          AND (
                d.trang_thai = 'da_xac_nhan'
             OR (d.trang_thai = 'cho_thanh_toan' AND d.han_giu_phong > NOW())
          )
          AND d.ngay_nhan_phong < '2026-12-28'
          AND d.ngay_tra_phong  > '2026-12-25')
ORDER BY p.gia_phong;

-- Điểm đánh giá trung bình của từng phòng (không tính đánh giá bị ẩn)
SELECT p.ma_phong, p.ten_phong,
       ROUND(AVG(g.xep_hang), 1) AS diem_trung_binh,
       COUNT(g.ma_danh_gia)      AS so_danh_gia
FROM phong p
JOIN dat_phong d ON d.ma_phong = p.ma_phong
JOIN danh_gia g  ON g.ma_dat_phong = d.ma_dat_phong
WHERE g.an = 0
GROUP BY p.ma_phong, p.ten_phong
ORDER BY diem_trung_binh DESC;

-- Doanh thu đã thanh toán của từng nhà cung cấp theo tháng
SELECT n.ma_nguoi_dung AS ma_nha_cung_cap, n.ho_ten,
       DATE_FORMAT(t.ngay_thanh_toan, '%Y-%m') AS thang,
       SUM(t.so_tien) AS doanh_thu
FROM thanh_toan t
JOIN dat_phong d  ON d.ma_dat_phong = t.ma_dat_phong
JOIN phong p      ON p.ma_phong = d.ma_phong
JOIN nguoi_dung n ON n.ma_nguoi_dung = p.ma_nha_cung_cap
WHERE t.trang_thai = 'da_thanh_toan'
GROUP BY n.ma_nguoi_dung, n.ho_ten, DATE_FORMAT(t.ngay_thanh_toan, '%Y-%m')
ORDER BY thang, doanh_thu DESC;
