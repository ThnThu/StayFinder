USE travel;
SET SQL_SAFE_UPDATES = 0;

UPDATE phong SET hinh_anh = 'images/p1.jpg' WHERE ma_phong = 1;
UPDATE phong SET hinh_anh = 'images/p2.jpg' WHERE ma_phong = 2;
UPDATE phong SET hinh_anh = 'images/p3.jpg' WHERE ma_phong = 3;
UPDATE phong SET hinh_anh = 'images/p4.jpg' WHERE ma_phong = 4;
UPDATE phong SET hinh_anh = 'images/p5.jpg' WHERE ma_phong = 5;
UPDATE phong SET hinh_anh = 'images/p6.jpg' WHERE ma_phong = 6;
UPDATE phong SET hinh_anh = 'images/p7.jpg' WHERE ma_phong = 7;
UPDATE phong SET hinh_anh = 'images/p8.jpg' WHERE ma_phong = 8;

SELECT ma_phong, ten_phong, hinh_anh FROM phong;