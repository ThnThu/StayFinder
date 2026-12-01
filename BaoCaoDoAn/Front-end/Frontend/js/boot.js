/* Chạy sớm: bật font khi tải xong (thay cho onload inline để tuân thủ CSP) và ẩn ảnh lỗi. */
(function () {
  // Khung trang chủ dựng sẵn chỉ dùng cho trang chủ / tìm phòng; trang khác thì thay bằng dòng "đang tải".
  var app = document.getElementById('app'), h = location.hash.replace('#', '');
  if (app && app.dataset.shell && h && h !== 'trang-chu' && h !== 'tim-phong') {
    delete app.dataset.shell;
    app.innerHTML = '<p class="page muted" role="status">Đang tải dữ liệu…</p>';
  }
  var f = document.getElementById('font-css');
  if (f) {
    var on = function () { f.media = 'all'; };
    f.addEventListener('load', on);
    if (f.sheet) on();
  }
  // Ảnh minh hoạ tải lỗi thì bỏ đi, giữ tranh SVG bên dưới.
  document.addEventListener('error', function (e) {
    if (e.target && e.target.tagName === 'IMG' && e.target.closest('.art')) e.target.remove();
  }, true);
})();
