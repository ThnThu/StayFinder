# Chương 7 – Đánh giá Lighthouse: hướng dẫn đo và các thay đổi đã thực hiện

> Điểm số phải do nhóm tự đo và chụp ảnh. Tài liệu này **không** ghi sẵn điểm để tránh số liệu không thật.

## 1. Cách đo (để "trước" và "sau" cùng điều kiện – yêu cầu của báo cáo)
1. Chạy server: `cd Backend && npm start`, mở `http://localhost:3000` bằng Chrome ở **cửa sổ ẩn danh** (tắt extension).
2. F12 → tab **Lighthouse** → chọn đủ 4 mục (Performance, Accessibility, Best Practices, SEO).
3. Chọn **cùng một chế độ** cho cả hai lần đo: ví dụ *Mobile* + *Navigation*. Ghi rõ trang đo (ví dụ trang chủ `/` và trang chi tiết `/#phong-1`) và phiên bản Chrome.
4. **Lần đo "trước"**: dùng bản code gốc (file `Front-end/frontend_baocaolan1.zip` hoặc bản gốc nhóm đã nộp) → chụp ảnh. **Lần đo "sau"**: dùng bản code hiện tại → chụp ảnh. Mỗi bản đo 3 lần, lấy giá trị trung vị.

| Tiêu chí | Trước tối ưu | Sau tối ưu |
|---|---|---|
| Performance | … | … |
| Accessibility | … | … |
| Best Practices | … | … |
| SEO | … | … |

## 2. Các vấn đề của bản gốc và cách đã sửa (dùng cho mục 7.6, 7.7)

| # | Vấn đề Lighthouse thường báo ở bản gốc | Nhóm | Đã sửa như thế nào (tệp) |
|---|---|---|---|
| 1 | *Document does not have a meta description* | SEO | Thêm `<meta name="description">`, Open Graph, `theme-color` (`index.html`) |
| 2 | Tiêu đề trang không đổi khi chuyển trang | SEO / A11y | `setTitle()` đặt `document.title` theo từng route (`js/app.js`) |
| 3 | Thiếu `robots.txt`, favicon (404 làm giảm Best Practices) | SEO / BP | Thêm `robots.txt`, `sitemap.xml`, `favicon.svg` |
| 4 | *Eliminate render-blocking resources*: Google Fonts và 6 thẻ `<script>` chặn hiển thị | Performance | Font nạp không chặn (`media="print"` → `all`, `js/boot.js`); mọi script thêm `defer` (`index.html`) |
| 5 | Ảnh hero 1800px, chất lượng 85 (LCP lớn) | Performance | Giảm còn 1200px, q=70 (`css/style.css`) |
| 6 | *Enable text compression*, *Efficient cache policy* | Performance | Middleware nén gzip và `Cache-Control` cho CSS/JS/ảnh (`Backend/lib/security.js`, `server.js`) |
| 7 | *Background and foreground colors do not have a sufficient contrast ratio* (chữ xám `#71818a`, `#839097`, teal `#16877d` ≈ 3.3–4.4:1) | Accessibility | Đổi sang màu đạt ≥ 4.5:1 (`css/style.css`) |
| 8 | *Form elements do not have associated labels* / `aria-label="loai"` khó hiểu ở bộ lọc | Accessibility | Nhãn tiếng Việt cho các `<select>` lọc (`FILTER_LABEL`) |
| 9 | Tab không có `aria-selected`; hộp thoại không có tên, không giữ focus | Accessibility | `aria-selected` (`pages-account.js`), `aria-labelledby` + bẫy focus + trả focus (`js/ui.js`) |
| 10 | Không có liên kết "bỏ qua điều hướng", focus không chuyển vào nội dung khi đổi trang | Accessibility | `.skip-link`, `#app.focus()` sau khi điều hướng |
| 11 | Thiếu header bảo mật / `X-Powered-By` lộ Express | Best Practices | `securityHeaders` (CSP, nosniff, X-Frame-Options…), `app.disable('x-powered-by')` |
| 12 | CORS mở cho mọi nguồn (`cors()`) | Best Practices | Chỉ bật CORS khi khai báo `CORS_ORIGIN` trong `.env` |
| 13 | *LCP request discovery* + *Network dependency tree*: hero do JS dựng sau khi gọi API, ảnh nền chỉ được tải sau cùng (LCP ≈ 2,8 s) | Performance | Hero dựng sẵn trong `index.html`; `<link rel="preload" fetchpriority="high">` cho ảnh hero (bản 800px cho mobile); bỏ `crossorigin` thừa ở preconnect ảnh (`index.html`, `css/style.css`) |
| 14 | *Layout shift culprits*: CLS ≈ 0,9 vì `<main>` ban đầu chỉ có một dòng chữ, footer bị đẩy xuống khi nội dung xuất hiện | Performance | Khung trang chủ dựng sẵn + `min-height` giữ chỗ cho `#app` và danh sách phòng (`index.html`, `css/style.css`, `js/app.js`) |
| 15 | *Forced reflow*: `scrollTo`/`focus` chạy ngay sau khi gán `innerHTML` ở lần dựng đầu | Performance | Bỏ `scrollTo`/`focus` ở lần dựng đầu tiên (`js/app.js`) |

Mục 7.6 yêu cầu giải thích tối thiểu 3 vấn đề: nên chọn các dòng 1, 4, 7 (hoặc 6, 9) và trích đúng đoạn code tương ứng + ảnh Lighthouse trước/sau.

## 3. Giới hạn cần nêu thật trong báo cáo
- Ứng dụng là SPA dựng nội dung bằng JavaScript nên SEO nội dung từng phòng bị hạn chế (crawler cần chạy JS; URL dạng `#hash`). Hướng cải thiện: server-side rendering hoặc URL thật cho từng phòng.
- Ảnh hero tải từ Unsplash (bên thứ ba) nên Performance phụ thuộc mạng; có thể thay bằng ảnh WebP lưu cục bộ.
- Không bắt buộc đạt 100 điểm; quan trọng là giải thích được nguyên nhân và thay đổi.
