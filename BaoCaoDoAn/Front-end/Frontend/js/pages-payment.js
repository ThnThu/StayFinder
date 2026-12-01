/* Cổng thanh toán GIẢ LẬP: trang nhập thẻ thử + OTP thử và trang biên lai. Dữ liệu phiên lấy từ POST /api/payments/checkout. */
(function () {
  /** Mã QR minh họa, tạo hoàn toàn bằng SVG trên trình duyệt: không chứa link, không gọi dịch vụ ngoài. */
  function demoQr(seed) {
    let h = 2166136261;
    for (const ch of String(seed || 'stayfinder')) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
    const rnd = () => { h = (Math.imul(h, 1664525) + 1013904223) >>> 0; return h / 4294967296; };
    const N = 21, dark = [];
    const inFinder = (x, y) =>
      (x < 8 && y < 8) || (x > N - 9 && y < 8) || (x < 8 && y > N - 9);
    const finderDark = (x, y) => {
      const ox = x > N - 9 ? N - 7 : 1, oy = y > N - 9 ? N - 7 : 1;
      const dx = x - ox, dy = y - oy;
      const ring = Math.max(Math.abs(dx), Math.abs(dy));
      return ring === 2 || ring === 0 || (Math.abs(dx) <= 1 && Math.abs(dy) <= 1);
    };
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const on = inFinder(x, y) ? finderDark(x, y) : rnd() > 0.52;
      if (on) dark.push(`<rect x="${x}" y="${y}" width="1" height="1"/>`);
    }
    return `<svg class="qr-art" viewBox="0 0 ${N} ${N}" role="img" aria-label="Mã QR giả lập, chỉ để minh họa giao diện">
      <rect width="${N}" height="${N}" fill="#fff"/>${dark.join('')}</svg>`;
  }

  Pages['thanh-toan'] = id => {
    const c = S.checkout;
    if (!c || c.ma_dat_phong !== id) {
      return empty('Phiên thanh toán không còn hiệu lực. Hãy chọn lại đơn cần thanh toán.', '<a class="btn" href="#tai-khoan">Về chuyến đi của tôi</a>');
    }
    const cards = c.the_thu.map(t => `<tr><td class="num">${esc(t.so_the)}</td><td>${esc(t.ket_qua)}</td></tr>`).join('');
    const het = new Date(c.het_han_luc), hh = `${pad(het.getHours())}:${pad(het.getMinutes())}`;
    // Bốn phương thức có sẵn trong hệ thống; "QR" chỉ là cách trình bày của chuyển khoản.
    const methods = Object.entries(L.phuong_thuc).map(([k, label]) =>
      `<label class="pay-method"><input type="radio" name="phuong_thuc" value="${k}" ${k === c.phuong_thuc ? 'checked' : ''}>${esc(label)}</label>`).join('') +
      `<label class="pay-method"><input type="radio" name="phuong_thuc" value="chuyen_khoan" data-qr="1">Quét mã QR <span class="muted small">(minh họa)</span></label>`;
    return `<div class="page-head"><h1 style="font-size:2rem">Cổng thanh toán</h1>
      <p><span class="chip warn" role="note">MÔ PHỎNG · Không phát sinh giao dịch thật</span></p></div>
    <div class="layout" style="grid-template-columns:repeat(auto-fit,minmax(300px,1fr))">
      <section class="panel stack" aria-label="Thông tin đơn hàng">
        <h2 style="font-size:1.15rem">Thông tin đơn hàng</h2>
        <div class="list">
          <div class="item"><span>Mã đặt phòng</span><b>#${c.ma_dat_phong}</b></div>
          <div class="item"><span>Chỗ ở</span><b>${esc(c.ten_phong)}</b></div>
          <div class="item"><span>Nhận phòng</span><b class="num">${fmtDate(c.ngay_nhan_phong)}</b></div>
          <div class="item"><span>Trả phòng</span><b class="num">${fmtDate(c.ngay_tra_phong)}</b></div>
          <div class="item"><span>Số đêm / số khách</span><b class="num">${c.so_dem} đêm · ${c.so_khach} khách</b></div>
          <div class="item"><span>Mã giao dịch</span><b class="num">${esc(c.ma_giao_dich)}</b></div>
        </div>
        <div class="total"><span>Tổng tiền (lấy từ hệ thống)</span><span class="num">${vnd(c.so_tien)}</span></div>
        <p class="muted small">Phiên thanh toán hết hạn lúc ${hh}. Bạn có thể hủy và tạo lại nếu cần.</p>
      </section>
      <form class="panel stack" id="payForm" data-form="payConfirm" autocomplete="off">
        <h2 style="font-size:1.15rem">Phương thức &amp; xác nhận</h2>
        <div class="f">Phương thức thanh toán<div class="checks">${methods}</div></div>
        <div id="payQr" class="pay-qr" hidden>
          ${demoQr(c.ma_giao_dich)}
          <p class="pay-qr-note"><b>QR GIẢ LẬP</b> — Mã này chỉ để minh họa giao diện. Không mở bằng ứng dụng ngân hàng, không chuyển tiền thật.</p>
        </div>
        <label class="f">Số thẻ thử nghiệm<input name="so_the" inputmode="numeric" autocomplete="off" maxlength="23" placeholder="9704 0000 0000 0018" required></label>
        <label class="f">Mã OTP thử nghiệm<input name="otp" inputmode="numeric" autocomplete="off" maxlength="6" placeholder="6 chữ số" required></label>
        <div id="payErr"></div>
        <div class="row"><button class="btn sun" type="submit" id="payBtn">Xác nhận thanh toán ${vnd(c.so_tien)}</button>
          <button class="btn ghost" type="button" data-act="payCancel">Quay lại</button></div>
        <details><summary class="small muted" style="cursor:pointer">Thẻ thử nghiệm (OTP: ${esc(c.otp_thu)})</summary>
          <div class="tablewrap"><table><thead><tr><th>Số thẻ</th><th>Kết quả mô phỏng</th></tr></thead><tbody>${cards}</tbody></table></div>
          <p class="muted small">Nhập sai quá 3 lần thì phiên bị khóa; hãy quay lại và tạo giao dịch mới. Đơn vẫn được giữ chỗ đến hạn.</p>
        </details>
      </form>
    </div>`;
  };

  Pages['thanh-toan-thanh-cong'] = () => {
    const r = S.receipt;
    if (!r || !r.payment) {
      return empty('Không có biên lai để hiển thị.', '<a class="btn" href="#tai-khoan">Về chuyến đi của tôi</a>');
    }
    const p = r.payment, b = r.booking, room = DB.room(b.ma_phong);
    const when = p.ngay_thanh_toan ? `${fmtDate(p.ngay_thanh_toan)} ${String(p.ngay_thanh_toan).slice(11, 16)}` : '';
    return `<div class="page-head"><h1 style="font-size:2rem">Thanh toán thành công</h1>
      <p class="muted">Đơn đặt phòng của bạn đã được xác nhận. Đây là biên lai giao dịch mô phỏng.</p></div>
    <section class="panel stack" style="max-width:620px" aria-label="Biên lai">
      <div class="list">
        <div class="item"><span>Mã giao dịch</span><b class="num">${esc(p.ma_giao_dich || '')}</b></div>
        <div class="item"><span>Kết quả</span><b>${esc(r.ma_phan_hoi)} · ${esc(r.thong_bao)}</b></div>
        <div class="item"><span>Mã đặt phòng</span><b>#${b.ma_dat_phong}</b></div>
        <div class="item"><span>Chỗ ở</span><b>${esc(room ? room.ten_phong : '')}</b></div>
        <div class="item"><span>Thời gian lưu trú</span><b class="num">${fmtDate(b.ngay_nhan_phong)} → ${fmtDate(b.ngay_tra_phong)} · ${nights(b.ngay_nhan_phong, b.ngay_tra_phong)} đêm</b></div>
        <div class="item"><span>Số khách</span><b>${b.so_khach}</b></div>
        <div class="item"><span>Phương thức</span><b>${esc(L.phuong_thuc[p.phuong_thuc] || p.phuong_thuc)}</b></div>
        <div class="item"><span>Thời điểm thanh toán</span><b class="num">${esc(when)}</b></div>
      </div>
      <div class="total"><span>Đã thanh toán</span><span class="num">${vnd(p.so_tien)}</span></div>
      <div class="row"><a class="btn" href="#tai-khoan">Xem chuyến đi của tôi</a><a class="btn ghost" href="#trang-chu">Về trang chủ</a></div>
    </section>`;
  };
})();
