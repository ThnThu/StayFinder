/* Khu vực tài khoản của khách: chuyến đi (đặt phòng, thanh toán, đánh giá) và hồ sơ. */
S.tab={tk:'chuyen-di',ncc:'tong-quan',qt:'tong-quan'};
const tabsHtml=(key,items)=>`<div class="tabs" role="tablist">${items.map(([k,l])=>`<button role="tab" aria-selected="${S.tab[key]===k}" class="${S.tab[key]===k?'on':''}" data-act="tab" data-key="${key}" data-tab="${k}">${l}</button>`).join('')}</div>`;

function bookingRow(d,mode){
  const p=DB.room(d.ma_phong), pay=DB.payment(d.ma_dat_phong), rv=DB.review(d.ma_dat_phong), n=nights(d.ngay_nhan_phong,d.ngay_tra_phong);
  const active=['cho_thanh_toan','da_xac_nhan'].includes(d.trang_thai);
  let acts='';
  if(mode==='khach'){
    if(pay&&pay.trang_thai==='chua_thanh_toan'&&d.trang_thai==='cho_thanh_toan') acts+=`<button class="btn sm sun" data-act="pay" data-id="${d.ma_dat_phong}">Thanh toán</button>`;
    if(active) acts+=`<button class="btn sm danger" data-act="cancelBooking" data-id="${d.ma_dat_phong}">Huỷ đặt</button>`;
    if(d.trang_thai==='hoan_tat'&&!rv) acts+=`<button class="btn sm" data-act="reviewForm" data-id="${d.ma_dat_phong}">Viết đánh giá</button>`;
  }
  const who=mode==='ncc'?DB.user(d.ma_nguoi_dung):null;
  return `<div class="booking">${art(p)}
    <div class="stack" style="gap:6px;min-width:0">
      <div class="row"><b><a href="#phong-${p.ma_phong}">${esc(p.ten_phong)}</a></b><span class="muted small">${esc(p.thanh_pho)}</span></div>
      <div class="small num">${fmtDate(d.ngay_nhan_phong)} → ${fmtDate(d.ngay_tra_phong)} · ${n} đêm${who?` · Khách: ${esc(who.ho_ten)}`:''}</div>
      <div class="row">${chip(L.dat_phong,d.trang_thai)}${pay?chip(L.thanh_toan,pay.trang_thai):''}${pay?`<span class="chip plain">${L.phuong_thuc[pay.phuong_thuc]}</span>`:''}${pay?.ma_giao_dich?`<span class="chip plain" title="Mã giao dịch">GD: ${esc(pay.ma_giao_dich)}</span>`:''}</div>
      ${rv?`<div class="small muted">${mode==='khach'?'Đánh giá của bạn':'Khách đánh giá'}: <span style="color:var(--sun)">${'★'.repeat(rv.xep_hang)}</span> ${esc(rv.binh_luan||'')}</div>`:''}
    </div>
    <div class="stack" style="align-items:flex-end;gap:8px"><b class="num">${pay?vnd(pay.so_tien):vnd(n*p.gia_phong)}</b><div class="row">${acts}</div></div></div>`;
}

Pages['tai-khoan']=()=>{
  const me=DB.me(), isGuest=me.vai_tro==='khach';
  if(!isGuest) S.tab.tk='ho-so';
  const mine=DB.data.dat_phong.filter(d=>d.ma_nguoi_dung===me.ma_nguoi_dung).sort((a,b)=>b.ngay_tao.localeCompare(a.ngay_tao)||b.ma_dat_phong-a.ma_dat_phong);
  const trips=mine.length?`<div class="panel" style="padding:0">${mine.map(d=>bookingRow(d,'khach')).join('')}</div>`:empty('Bạn chưa đặt chuyến nào. Chọn một điểm đến để bắt đầu.','<a class="btn" href="#tim-phong">Tìm phòng</a>');
  const profile=`<form class="panel stack" style="max-width:640px" data-form="profile">
    <div class="formgrid">
      <label class="f">Họ và tên<input name="ho_ten" value="${esc(me.ho_ten)}" required></label>
      <label class="f">Email<input value="${esc(me.email)}" disabled></label>
      <label class="f">Số điện thoại<input name="so_dien_thoai" value="${esc(me.so_dien_thoai)}" inputmode="tel"></label>
      <label class="f">Ngày sinh<input type="date" name="ngay_sinh" value="${esc(me.ngay_sinh)}" max="${today()}"></label>
      <label class="f">Giới tính<select name="gioi_tinh"><option value="">Không nêu</option>${Object.entries(L.gioi_tinh).map(([k,v])=>`<option value="${k}" ${me.gioi_tinh===k?'selected':''}>${v}</option>`).join('')}</select></label>
      <label class="f">Mật khẩu mới (bỏ trống nếu giữ nguyên)<input type="password" name="mat_khau" minlength="6" autocomplete="new-password"></label>
    </div><div id="profErr"></div>
    <div class="row"><button class="btn" type="submit">Lưu thay đổi</button><span class="chip plain">${L.vai_tro[me.vai_tro]}</span></div></form>`;
  return `<div class="page-head"><h1 style="font-size:2rem">Xin chào, ${esc(me.ho_ten.split(' ').slice(-1)[0])}</h1><p class="muted">${isGuest?'Quản lý chuyến đi và thông tin cá nhân.':'Thông tin cá nhân của bạn.'}</p></div>
  ${isGuest?tabsHtml('tk',[['chuyen-di',`Chuyến đi (${mine.length})`],['ho-so','Hồ sơ']]):''}
  ${S.tab.tk==='chuyen-di'?trips:profile}`;
};
