/* Trang công khai: trang chủ, tìm phòng, chi tiết phòng, đăng nhập, đăng ký. */
const Pages={};
const S={search:null,next:null};

function roomCard(p){
  const rt=DB.rating(p.ma_phong), na=DB.amenities(p.ma_phong).length, ns=DB.services(p.ma_phong).length, st=L.phong[p.trang_thai];
  return `<a class="room-card" href="#phong-${p.ma_phong}"><div class="room-photo">${art(p)}<span class="room-status ${p.trang_thai!=='con_trong'?'maintenance':''}">${esc(st[0])}</span></div>
    <div class="room-body">
      <div class="room-location">${ico('pin')} ${esc(p.dia_chi)}</div>
      <div class="room-titleline"><h3>${esc(p.ten_phong)}</h3><span class="room-type">${esc(p.loai_phong)}</span></div>
      <div class="room-description">${esc(p.mo_ta||'Thông tin đang được cập nhật.')}</div>
      <div class="room-facts"><span>${ico('users')} ${p.suc_chua} khách</span><span>${ico('check')} ${na} tiện nghi</span><span>${ico('food')} ${ns} dịch vụ</span>${stars(rt.avg)}</div>
      <div class="room-bottom"><div class="room-price num">${vnd(p.gia_phong)}<small> / đêm</small></div><span class="detail-btn">Chi tiết →</span></div>
    </div></a>`;
}

function filterRooms(s){
  const q=s.q.trim().toLowerCase();
  return DB.data.phong.filter(p=>{
    if(p.trang_thai==='ngung_cho_thue') return false;
    if(s.tt&&p.trang_thai!==s.tt) return false;
    if(s.thanh_pho&&p.thanh_pho!==s.thanh_pho) return false;
    if(q&&!(p.thanh_pho+' '+p.dia_chi+' '+p.ten_phong).toLowerCase().includes(q)) return false;
    if(s.loai&&p.loai_phong!==s.loai) return false;
    if(s.khach&&p.suc_chua<Number(s.khach)) return false;
    if(s.gia_max&&p.gia_phong>Number(s.gia_max)) return false;
    if(s.tien_nghi&&!DB.amenities(p.ma_phong).some(a=>String(a.ma_tien_nghi)===s.tien_nghi)) return false;
    if(s.nhan&&s.tra&&s.tra>s.nhan&&!DB.isFree(p.ma_phong,s.nhan,s.tra)) return false;
    return true;
  }).sort((a,b)=>s.sort==='asc'?a.gia_phong-b.gia_phong:s.sort==='desc'?b.gia_phong-a.gia_phong:DB.rating(b.ma_phong).avg-DB.rating(a.ma_phong).avg||a.ma_phong-b.ma_phong);
}
const FILTER_LABEL={loai:'Lọc theo loại chỗ ở',tt:'Lọc theo trạng thái',gia_max:'Lọc theo mức giá tối đa',tien_nghi:'Lọc theo tiện nghi',sort:'Sắp xếp kết quả'};
const newSearch=()=>({q:'',thanh_pho:'',nhan:'',tra:'',khach:'',loai:'',tt:'',gia_max:'',tien_nghi:'',sort:'default'});
S.search=newSearch();

function roomsInner(){
  const s=S.search, list=filterRooms(s), dateErr=s.nhan&&s.tra&&s.tra<=s.nhan;
  const sel=(k,opts)=>`<select data-act="flt" data-k="${k}" aria-label="${FILTER_LABEL[k]||k}">${opts.map(([v,l])=>`<option value="${esc(v)}" ${String(s[k])===String(v)?'selected':''}>${esc(l)}</option>`).join('')}</select>`;
  return `<div class="section-head"><div><div class="kicker teal">KHÁM PHÁ ĐIỂM ĐẾN</div><h2>Chỗ ở dành cho bạn</h2><p class="sub">Tìm kiếm và lựa chọn nơi lưu trú phù hợp với nhu cầu.</p></div>
    <div class="filter-tools">
      ${sel('loai',[['','Tất cả loại phòng'],...LOAI.map(l=>[l,l])])}
      ${sel('tt',[['','Mọi trạng thái'],['con_trong','Còn trống']])}
      ${sel('gia_max',[['','Mọi mức giá'],[700000,'Đến 700.000 ₫'],[1500000,'Đến 1.500.000 ₫'],[3000000,'Đến 3.000.000 ₫'],[6000000,'Đến 6.000.000 ₫']])}
      ${sel('tien_nghi',[['','Mọi tiện nghi'],...DB.data.tien_nghi.map(a=>[a.ma_tien_nghi,a.ten_tien_nghi])])}
      ${sel('sort',[['default','Sắp xếp: Đề xuất'],['asc','Giá thấp đến cao'],['desc','Giá cao đến thấp']])}
    </div></div>
    <div class="chips"><button class="cbtn ${!s.thanh_pho?'selected':''}" data-act="chip" data-city="">Tất cả</button>${DB.cities().map(c=>`<button class="cbtn ${s.thanh_pho===c?'selected':''}" data-act="chip" data-city="${esc(c)}">${esc(c)}</button>`).join('')}</div>
    <div class="result-meta"><span>${list.length} lựa chọn lưu trú${s.nhan&&s.tra&&!dateErr?` còn trống ${fmtDate(s.nhan)} – ${fmtDate(s.tra)}`:''}${dateErr?' · <b style="color:var(--bad)">Ngày trả phải sau ngày nhận</b>':''}</span><button data-act="clearFilter">Đặt lại bộ lọc</button></div>
    ${list.length?`<div class="room-grid">${list.map(roomCard).join('')}</div>`:empty('Không tìm thấy chỗ ở phù hợp. Hãy thử thay đổi bộ lọc.')}`;
}
Pages.home=()=>{
  const s=S.search, t=today();
  return `<section class="hero">
    <div class="hero-copy"><div class="kicker">STAYFINDER · TRAVEL YOUR WAY</div><h1>Tìm chỗ ở lý tưởng<br><em>cho chuyến đi tiếp theo.</em></h1><p>Khám phá phòng nghỉ, homestay, villa và nhiều lựa chọn lưu trú phù hợp với hành trình của bạn.</p></div>
    <form class="search-box" data-form="homeSearch">
      <label><small>ĐIỂM ĐẾN</small><input name="q" id="hs-q" value="${esc(s.q)}" list="hs-cities" placeholder="Bạn muốn đến đâu?"><datalist id="hs-cities">${DB.cities().map(c=>`<option value="${esc(c)}">`).join('')}</datalist></label>
      <label><small>NHẬN PHÒNG</small><input type="date" name="nhan" id="hs-nhan" min="${t}" value="${s.nhan}"></label>
      <label><small>TRẢ PHÒNG</small><input type="date" name="tra" id="hs-tra" min="${t}" value="${s.tra}"></label>
      <label><small>SỐ KHÁCH</small><select name="khach" id="hs-khach">${[['','Bất kỳ'],[1,'1 khách'],[2,'2 khách'],[3,'3 khách'],[4,'4 khách'],[6,'5–6 khách'],[8,'7–8 khách']].map(([v,l])=>`<option value="${v}" ${String(s.khach)===String(v)?'selected':''}>${l}</option>`).join('')}</select></label>
      <button class="btn search-btn" type="submit">Tìm chỗ ở <b>→</b></button>
    </form>
    <div class="hero-foot">✦ Lựa chọn lưu trú từ các nhà cung cấp địa phương</div>
  </section>
  <section class="content-section" id="rooms">${roomsInner()}</section>
  <section class="feature-band"><div><div class="kicker">DÀNH CHO NHÀ CUNG CẤP</div><h2>Chia sẻ không gian.<br>Đón thêm hành trình.</h2><p>Quản lý phòng, theo dõi yêu cầu đặt phòng và cập nhật trạng thái lưu trú tại một nơi.</p><a class="btn white" href="#dang-ky">Đăng ký trở thành nhà cung cấp →</a></div>
    <div class="feature-visual"><div class="feature-circle">⌂</div><span>YOUR PLACE<br>YOUR STORY</span></div></section>`;
};
Pages['tim-phong']=Pages.home;
function refreshRooms(){const el=$('#rooms');if(el)el.innerHTML=roomsInner()}

Pages.phong=(id)=>{
  const p=DB.room(id); if(!p) return empty('Không tìm thấy phòng này.','<a class="btn" href="#tim-phong">Về danh sách phòng</a>');
  const me=DB.me(), rt=DB.rating(id), am=DB.amenities(id), sv=DB.services(id), prov=DB.user(p.ma_nha_cung_cap), t=today();
  const blocked=DB.blocking(id).filter(d=>d.ngay_tra_phong>t).sort((a,b)=>a.ngay_nhan_phong.localeCompare(b.ngay_nhan_phong));
  const s=S.search, nhan=s.nhan||'', tra=s.tra||'';
  const canBook=p.trang_thai==='con_trong';
  const reviews=rt.list.map(g=>{const d=DB.get('dat_phong',g.ma_dat_phong),u=DB.user(g.ma_nguoi_dung);
    return `<div class="review"><div class="row between"><b>${esc(u?.ho_ten||'Khách')}</b><span class="muted small">${fmtDate(g.ngay_tao)}</span></div>
    <div class="rate"><i>${'★'.repeat(g.xep_hang)}</i><span class="muted" style="font-weight:400">${'★'.repeat(5-g.xep_hang)}</span></div><p style="margin-top:4px">${esc(g.binh_luan)}</p></div>`}).join('');
  let bookPanel;
  if(!canBook) bookPanel=`<div class="err">Phòng này hiện ${esc(L.phong[p.trang_thai][0].toLowerCase())} nên chưa nhận đặt.</div>`;
  else if(!me) bookPanel=`<p class="muted">Đăng nhập bằng tài khoản khách để đặt phòng.</p><a class="btn block" href="#dang-nhap" data-act="needLogin">Đăng nhập để đặt</a>`;
  else if(me.vai_tro!=='khach') bookPanel=`<p class="muted">Tài khoản ${esc(L.vai_tro[me.vai_tro].toLowerCase())} không đặt phòng. Dùng tài khoản khách để đặt.</p>`;
  else bookPanel=`<form class="stack" data-form="book" id="bookForm" data-id="${id}" data-price="${p.gia_phong}">
      <label class="f">Nhận phòng<input type="date" name="nhan" min="${t}" value="${nhan}" required></label>
      <label class="f">Trả phòng<input type="date" name="tra" min="${t}" value="${tra}" required></label>
      <label class="f">Số khách (tối đa ${p.suc_chua})<input type="number" name="khach" min="1" max="${p.suc_chua}" value="${Math.min(Number(s.khach)||1,p.suc_chua)}" required></label>
      <label class="f">Phương thức thanh toán<select name="phuong_thuc">${Object.entries(L.phuong_thuc).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></label>
      <div id="bookSummary" class="small muted">Chọn ngày để xem tổng tiền.</div>
      <div id="bookErr"></div>
      <button class="btn sun block" type="submit">Đặt phòng</button>
    </form>`;
  return `<p class="small"><a href="#tim-phong">← Quay lại tìm phòng</a></p>
  <div class="layout detail" style="margin-top:12px">
    <div class="stack" style="gap:22px">
      <div class="hero-art">${art(p).replace('class="art"','class="art" style="height:100%"')}</div>
      <div class="stack" style="gap:8px">
        <div class="row"><span class="chip">${esc(p.loai_phong)}</span>${chip(L.phong,p.trang_thai)}${stars(rt.avg)}<span class="muted small">${rt.count} đánh giá</span></div>
        <h1 style="font-size:2.1rem">${esc(p.ten_phong)}</h1>
        <div class="muted">${ico('pin')} ${esc(p.dia_chi)}</div>
        <div class="facts muted small"><span>${ico('users')} Tối đa ${p.suc_chua} khách</span><span>Chủ nhà: ${esc(prov?.ho_ten||'')}</span></div>
      </div>
      <div><h3>Mô tả</h3><p style="margin-top:6px">${esc(p.mo_ta||'Chưa có mô tả.')}</p></div>
      <div><h3 style="margin-bottom:10px">Tiện nghi</h3>${am.length?`<div class="amen">${am.map(a=>`<span title="${esc(a.mo_ta||'')}">${ico(amenIcon(a.ten_tien_nghi))}${esc(a.ten_tien_nghi)}</span>`).join('')}</div>`:'<p class="muted">Chưa có tiện nghi nào được liệt kê.</p>'}</div>
      <div><h3 style="margin-bottom:6px">Dịch vụ đi kèm</h3>${sv.length?`<div class="list">${sv.map(v=>`<div class="item"><span>${esc(v.ten_dich_vu)}</span><b class="num">${v.gia?vnd(v.gia):'Miễn phí'}</b></div>`).join('')}</div><p class="muted small">Dịch vụ tính riêng, thanh toán trực tiếp với chủ nhà.</p>`:'<p class="muted">Phòng này không có dịch vụ đi kèm.</p>'}</div>
      <div><h3 style="margin-bottom:6px">Đánh giá</h3>${reviews||'<p class="muted">Chưa có đánh giá. Khách đã ở xong có thể để lại nhận xét đầu tiên.</p>'}</div>
    </div>
    <aside class="panel stack sticky">
      <div class="num"><span style="font-family:var(--font-head);font-size:1.7rem;font-weight:800">${vnd(p.gia_phong)}</span> <span class="muted">/ đêm</span></div>
      ${bookPanel}
      ${blocked.length?`<div class="small"><b>Ngày đã có người đặt</b><div class="muted">${blocked.map(d=>`${fmtDate(d.ngay_nhan_phong)} – ${fmtDate(d.ngay_tra_phong)}`).join('<br>')}</div></div>`:''}
    </aside>
  </div>`;
};

Pages['dang-nhap']=()=>`<div class="auth panel stack"><h1 style="font-size:1.9rem">Đăng nhập</h1>
  ${S.next?'<div class="err" style="background:var(--info-bg);color:var(--info)">Đăng nhập để tiếp tục.</div>':''}
  <form class="stack" data-form="login">
    <label class="f">Email<input type="email" name="email" id="li-email" required autocomplete="username"></label>
    <label class="f">Mật khẩu<input type="password" name="mat_khau" id="li-pw" required autocomplete="current-password"></label>
    <div id="authErr"></div><button class="btn block" type="submit">Đăng nhập</button>
  </form>
  <p class="small muted">Chưa có tài khoản? <a href="#dang-ky">Đăng ký</a></p>
  <p class="small muted">Thông tin tài khoản mẫu được ghi trong README của dự án.</p></div>`;

Pages['dang-ky']=()=>`<div class="auth panel stack" style="max-width:560px"><h1 style="font-size:1.9rem">Tạo tài khoản</h1>
  <form class="stack" data-form="register">
    <div class="formgrid">
      <label class="f">Họ và tên<input name="ho_ten" required maxlength="100"></label>
      <label class="f">Email<input type="email" name="email" required maxlength="120"></label>
      <label class="f">Mật khẩu (từ 6 ký tự)<input type="password" name="mat_khau" required minlength="6"></label>
      <label class="f">Số điện thoại<input name="so_dien_thoai" inputmode="tel" pattern="[0-9+ ]{9,15}" title="9 đến 15 chữ số"></label>
      <label class="f">Ngày sinh<input type="date" name="ngay_sinh" max="${today()}"></label>
      <label class="f">Giới tính<select name="gioi_tinh"><option value="">Không nêu</option><option value="nam">Nam</option><option value="nu">Nữ</option><option value="khac">Khác</option></select></label>
    </div>
    <div class="f">Bạn đăng ký với tư cách<div class="checks"><label><input type="radio" name="vai_tro" value="khach" checked>Khách đặt phòng</label><label><input type="radio" name="vai_tro" value="nha_cung_cap">Nhà cung cấp (đăng phòng)</label></div></div>
    <div id="authErr"></div><button class="btn block" type="submit">Đăng ký</button>
  </form><p class="small muted">Đã có tài khoản? <a href="#dang-nhap">Đăng nhập</a></p></div>`;
