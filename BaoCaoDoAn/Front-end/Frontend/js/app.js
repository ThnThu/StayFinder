/* Bộ định tuyến (hash), thanh điều hướng, xử lý sự kiện và các thao tác nghiệp vụ. */
const A={acts:{},forms:{}};
const ROUTE_ROLES={'tai-khoan':['khach','nha_cung_cap','quan_tri'],'thanh-toan':['khach'],'thanh-toan-thanh-cong':['khach'],ncc:['nha_cung_cap'],'quan-tri':['quan_tri']};
const HOME={khach:'tai-khoan',nha_cung_cap:'ncc',quan_tri:'quan-tri'};

function parse(){
  const h=(location.hash||'').slice(1)||'trang-chu', m=h.match(/^(.*?)(?:-(\d+))?$/);
  let name=m[1],id=m[2]?Number(m[2]):null;
  if(name==='trang-chu') name='home';
  return {name,id};
}
function nav(){
  const me=DB.me(), {name}=parse();
  const link=(h,l,on)=>`<a href="#${h}" class="${on?'on':''}">${l}</a>`;
  let links=link('trang-chu','Khám phá',name==='home')+link('tim-phong','Chỗ ở',name==='tim-phong'||name==='phong');
  if(me?.vai_tro==='khach') links+=link('tai-khoan','Chuyến đi của tôi',name==='tai-khoan');
  if(me?.vai_tro==='nha_cung_cap') links+=link('ncc','Quản lý chỗ ở',name==='ncc');
  if(me?.vai_tro==='quan_tri') links+=link('quan-tri','Quản trị',name==='quan-tri');
  $('#nav').innerHTML=`<a class="logo" href="#trang-chu"><span class="logo-icon">S</span>stay<span>finder</span></a>
    <nav aria-label="Chính">${links}</nav>
    <div class="top-actions">${me?`<a href="#tai-khoan" class="uname"><span class="avatar">${esc(me.ho_ten.trim().slice(-1).toUpperCase())}</span><span>${esc(me.ho_ten)}</span></a><button class="btn ghost sm" data-act="logout">Đăng xuất</button>`
      :`<a class="btn ghost sm" href="#dang-ky" style="border-color:transparent">Kênh nhà cung cấp</a><a class="btn ghost sm" href="#dang-nhap">Đăng nhập</a><a class="btn sm" href="#dang-ky">Đăng ký</a>`}</div>`;
}
function route(){
  const {name,id}=parse(), me=DB.me(), roles=ROUTE_ROLES[name];
  if(roles&&(!me||!roles.includes(me.vai_tro))){
    if(!me){S.next=location.hash;location.hash='#dang-nhap';return}
    location.hash='#'+HOME[me.vai_tro];return;
  }
  if((name==='dang-nhap'||name==='dang-ky')&&me){location.hash='#'+HOME[me.vai_tro];return}
  const app=$('#app');
  // Lần đầu vào trang chủ: hero đã có sẵn trong HTML, chỉ nạp phần dữ liệu (không dựng lại -> không nhảy bố cục, không đo layout)
  if(app.dataset.shell){
    delete app.dataset.shell;
    if(name==='home'||name==='tim-phong'){
      const t=today(),r=$('#rooms');
      $('#hs-cities').innerHTML=DB.cities().map(c=>`<option value="${esc(c)}">`).join('');
      $$('#hs-nhan,#hs-tra').forEach(i=>i.min=t);
      r.removeAttribute('data-loading');r.removeAttribute('role');r.innerHTML=roomsInner();
      nav();setTitle(name,id);A._rendered=true;
      if(name==='tim-phong') r.scrollIntoView();
      return;
    }
  }
  const page=Pages[name];
  const full=name==='home'||name==='tim-phong';
  const html=page?page(id):empty('Trang này không tồn tại.','<a class="btn" href="#trang-chu">Về trang chủ</a>');
  $('#app').innerHTML=full?html:`<div class="page">${html}</div>`;
  nav();setTitle(name,id);
  // Lần dựng đầu tiên trang đang ở đầu và không cần chuyển focus: bỏ scrollTo/focus để tránh forced reflow.
  if(!A._keep&&A._rendered){window.scrollTo(0,0);if(name!=='tim-phong')$('#app').focus({preventScroll:true})} A._keep=false;A._rendered=true;
  if(name==='tim-phong') $('#rooms').scrollIntoView();
  if(name==='phong') updateSummary();
}
const rerender=()=>{A._keep=true;route()};
/* Tiêu đề trang theo route (SEO + trình đọc màn hình) */
const TITLES={home:'Tìm và đặt chỗ ở du lịch','tim-phong':'Danh sách chỗ ở','dang-nhap':'Đăng nhập','dang-ky':'Đăng ký tài khoản','tai-khoan':'Tài khoản của tôi','thanh-toan':'Cổng thanh toán giả lập','thanh-toan-thanh-cong':'Thanh toán thành công',ncc:'Quản lý chỗ ở','quan-tri':'Quản trị hệ thống'};
function setTitle(name,id){
  let t=TITLES[name]||'Không tìm thấy trang';
  if(name==='phong'){const p=DB.room(id);t=p?`${p.ten_phong} - ${p.thanh_pho}`:'Chi tiết chỗ ở'}
  document.title=`${t} | StayFinder`;
}

/* ---------- Sự kiện ---------- */
document.addEventListener('click',e=>{
  const el=e.target.closest('[data-act]'); if(!el||el.tagName==='SELECT') return;
  const f=A.acts[el.dataset.act]; if(f){f(el,e)}
});
document.addEventListener('change',e=>{
  const el=e.target;
  if(el.tagName==='SELECT'&&el.dataset.act){A.acts[el.dataset.act](el,e);return}
  if(el.closest('#bookForm')) updateSummary();
  if(el.closest('#payForm')&&el.name==='phuong_thuc'){const qr=$('#payQr');if(qr)qr.hidden=el.dataset.qr!=='1'}
  if(el.closest('.stars')) $$('.stars label').forEach(l=>l.classList.toggle('on',Number(l.dataset.v)<=Number(el.value)));
});
document.addEventListener('input',e=>{if(e.target.closest('#bookForm'))updateSummary()});
document.addEventListener('submit',e=>{
  const f=e.target.closest('[data-form]'); if(!f) return;
  e.preventDefault(); A.forms[f.dataset.form]?.(f,e);
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#modal').hidden)closeModal()});
$('#modal').addEventListener('mousedown',e=>{if(e.target.id==='modal')closeModal()});
window.addEventListener('hashchange',route);

const showErr=(id,msg)=>{const b=$('#'+id);if(b)b.innerHTML=msg?`<div class="err" role="alert">${esc(msg)}</div>`:''};

/* ---------- Tìm kiếm ---------- */
A.acts.flt=el=>{S.search[el.dataset.k]=el.value;refreshRooms()};
A.acts.chip=el=>{S.search.thanh_pho=el.dataset.city;S.search.q='';const q=$('#hs-q');if(q)q.value='';refreshRooms()};
A.acts.clearFilter=()=>{S.search=newSearch();rerender()};
A.forms.homeSearch=f=>{
  const d=formData(f);Object.assign(S.search,{q:d.q||'',thanh_pho:'',nhan:d.nhan||'',tra:d.tra||'',khach:d.khach||''});
  refreshRooms();$('#rooms').scrollIntoView({behavior:'smooth'});
};

/* ---------- Xác thực ---------- */
A.acts.needLogin=()=>{S.next=location.hash};
const apiError=(id,error)=>showErr(id,error.message||'Không kết nối được máy chủ.');
A.forms.login=async f=>{
  const d=formData(f);try{const u=await DB.login(d.email.trim(),d.mat_khau);const next=S.next;S.next=null;toast('Đăng nhập thành công');location.hash=(next&&next!=='#dang-nhap')?next:'#'+HOME[u.vai_tro];if(location.hash===next)route();}catch(error){apiError('authErr',error);}
};
A.forms.register=async f=>{
  const d=formData(f);if(d.mat_khau.length<6)return showErr('authErr','Mật khẩu cần có ít nhất 6 ký tự.');
  try{const u=await DB.register({...d,email:d.email.trim().toLowerCase()});toast('Đã tạo tài khoản');location.hash='#'+HOME[u.vai_tro];}catch(error){apiError('authErr',error);}
};
A.acts.logout=async()=>{DB.logout();await DB.refresh().catch(()=>{});toast('Đã đăng xuất');location.hash='#trang-chu';route()};
A.forms.profile=async f=>{
  const d=formData(f),me=DB.me();
  if(d.mat_khau&&d.mat_khau.length<6) return showErr('profErr','Mật khẩu mới cần có ít nhất 6 ký tự.');
  try{await DB.api('/auth/me',{method:'PUT',body:{ho_ten:d.ho_ten.trim(),so_dien_thoai:d.so_dien_thoai||null,ngay_sinh:d.ngay_sinh||null,gioi_tinh:d.gioi_tinh||null,...(d.mat_khau?{mat_khau:d.mat_khau}:{})}});await DB.refresh();toast('Đã lưu hồ sơ');rerender();}catch(error){apiError('profErr',error);}
};
A.acts.tab=async el=>{
  S.tab[el.dataset.key]=el.dataset.tab;rerender();
  if(el.dataset.key==='qt'&&el.dataset.tab==='danh-gia')await loadAdminReviews();
};
async function loadAdminReviews(){
  try{S.adminReviews=(await DB.api('/admin/reviews')).reviews;}catch(error){S.adminReviews=[];toast(error.message)}
  if(parse().name==='quan-tri')rerender();
}

/* ---------- Đặt phòng ---------- */
function updateSummary(){
  const f=$('#bookForm'); if(!f) return;
  const d=formData(f), box=$('#bookSummary'), id=Number(f.dataset.id), price=Number(f.dataset.price);
  S.search.nhan=d.nhan||S.search.nhan; S.search.tra=d.tra||S.search.tra;
  if(!d.nhan||!d.tra){box.innerHTML='Chọn ngày để xem tổng tiền.';return}
  if(d.tra<=d.nhan){box.innerHTML='<span style="color:var(--bad)">Ngày trả phải sau ngày nhận.</span>';return}
  const n=nights(d.nhan,d.tra), free=DB.isFree(id,d.nhan,d.tra);
  box.innerHTML=free?`<div class="list"><div class="item" style="padding:6px 0"><span>${vnd(price)} × ${n} đêm</span><b class="num">${vnd(price*n)}</b></div></div><div class="total"><span>Tổng</span><span class="num">${vnd(price*n)}</span></div>`
    :'<div class="err">Phòng đã có người đặt trong khoảng này. Chọn ngày khác.</div>';
}
A.forms.book=async f=>{
  const d=formData(f), id=Number(f.dataset.id), p=DB.room(id), me=DB.me(), t=today();
  if(!me||me.vai_tro!=='khach') return showErr('bookErr','Bạn cần đăng nhập bằng tài khoản khách để đặt phòng.');
  if(d.nhan<t) return showErr('bookErr','Ngày nhận phòng không được ở quá khứ.');
  if(d.tra<=d.nhan) return showErr('bookErr','Ngày trả phải sau ngày nhận.');
  if(Number(d.khach)>p.suc_chua) return showErr('bookErr',`Phòng chỉ chứa tối đa ${p.suc_chua} khách.`);
  if(p.trang_thai!=='con_trong') return showErr('bookErr','Phòng này hiện không nhận đặt.');
  if(!DB.isFree(id,d.nhan,d.tra)) return showErr('bookErr','Phòng đã có người đặt trong khoảng này. Chọn ngày khác.');
  try{await DB.api('/bookings',{method:'POST',body:{ma_phong:id,ngay_nhan_phong:d.nhan,ngay_tra_phong:d.tra,so_khach:Number(d.khach),phuong_thuc:d.phuong_thuc}});await DB.refresh();S.tab.tk='chuyen-di';toast('Đã giữ phòng. Vui lòng thanh toán để xác nhận.');location.hash='#tai-khoan';}catch(error){showErr('bookErr',error.message);}
};
/* ---------- Thanh toán qua cổng giả lập (pages-payment.js, Backend/routes/payments.js) ---------- */
A.acts.pay=async el=>{                       // 1) tạo phiên, lấy số tiền/thông tin đơn từ backend rồi mở trang cổng
  try{
    S.checkout=await DB.api('/payments/checkout',{method:'POST',body:{ma_dat_phong:Number(el.dataset.id)}});
    location.hash='#thanh-toan-'+S.checkout.ma_dat_phong;
  }catch(error){toast(error.message);await DB.refresh().catch(()=>{});rerender();}
};
A.forms.payConfirm=async f=>{                // 2) gửi thẻ thử + OTP thử; thất bại thì giữ nguyên trang để thử lại
  const d=formData(f),btn=$('#payBtn');if(!S.checkout)return;
  btn.disabled=true;showErr('payErr','');
  try{
    const r=await DB.api('/payments/confirm',{method:'POST',body:{
      session:S.checkout.session,so_the:d.so_the,otp:d.otp,phuong_thuc:d.phuong_thuc,
    }});
    S.receipt=r;S.checkout=null;S.tab.tk='chuyen-di';await DB.refresh();
    location.hash='#thanh-toan-thanh-cong';toast('Thanh toán mô phỏng thành công');
  }catch(error){
    apiError('payErr',error);btn.disabled=false;
    if(error.status===409||error.status===429){S.checkout=null;await DB.refresh().catch(()=>{});}
  }
};
A.acts.payCancel=async()=>{                  // 3) quay lại: hủy phiên, đơn vẫn giữ chỗ tới hạn
  const c=S.checkout;S.checkout=null;
  try{if(c)await DB.api('/payments/cancel',{method:'POST',body:{session:c.session}});
    toast('Đã quay lại. Đơn vẫn được giữ chỗ đến hạn thanh toán.');
  }catch(error){toast(error.message);}
  S.tab.tk='chuyen-di';location.hash='#tai-khoan';
};
A.acts.cancelBooking=el=>{
  const id=Number(el.dataset.id);
  openModal(`<h2>Huỷ đặt phòng #${id}?</h2><p class="muted" style="margin:8px 0 18px">Khoảng ngày này sẽ được mở lại cho khách khác. Khoản đã thanh toán (nếu có) chuyển sang trạng thái hoàn tiền.</p><div class="row"><button class="btn danger" data-act="doCancel" data-id="${id}">Huỷ đặt phòng</button><button class="btn ghost" data-act="closeModal">Giữ lại</button></div>`);
};
A.acts.closeModal=closeModal;
A.acts.doCancel=async el=>{try{await DB.api(`/bookings/${el.dataset.id}/cancel`,{method:'POST',body:{}});closeModal();await DB.refresh();toast('Đã huỷ đặt phòng');rerender();}catch(error){closeModal();toast(error.message);}};

A.acts.reviewForm=el=>{
  const id=Number(el.dataset.id),d=DB.get('dat_phong',id),p=DB.room(d.ma_phong);
  openModal(`<h2>Đánh giá ${esc(p.ten_phong)}</h2><form class="stack" style="margin-top:14px" data-form="review" data-id="${id}">
    <div class="f">Bạn chấm mấy sao?<div class="stars" role="radiogroup" aria-label="Số sao">${[1,2,3,4,5].map(i=>`<label data-v="${i}" class="on" title="${i} sao"><input type="radio" name="xep_hang" value="${i}" ${i===5?'checked':''}><span aria-hidden="true">★</span><span class="sr-only">${i} sao</span></label>`).join('')}</div></div>
    <label class="f">Nhận xét<textarea name="binh_luan" maxlength="1000" placeholder="Phòng sạch không, chủ nhà thế nào, có gì nên cải thiện?"></textarea></label>
    <div class="row"><button class="btn" type="submit">Gửi đánh giá</button><button type="button" class="btn ghost" data-act="closeModal">Để sau</button></div></form>`);
};
A.forms.review=async f=>{
  const d=formData(f),id=Number(f.dataset.id),b=DB.get('dat_phong',id),me=DB.me();
  if(!b||b.ma_nguoi_dung!==me.ma_nguoi_dung||b.trang_thai!=='hoan_tat'||DB.review(id)) return toast('Không thể đánh giá lượt đặt này');
  try{await DB.api('/reviews',{method:'POST',body:{ma_dat_phong:id,xep_hang:Number(d.xep_hang),binh_luan:d.binh_luan.trim()}});closeModal();await DB.refresh();toast('Cảm ơn bạn đã đánh giá');rerender();}catch(error){toast(error.message);}
};

/* ---------- Nhà cung cấp / quản trị ---------- */
A.acts.roomStatus=async el=>{try{await DB.api(`/rooms/${el.dataset.id}/trang-thai`,{method:'PATCH',body:{trang_thai:el.value}});await DB.refresh();toast('Đã cập nhật trạng thái phòng');rerender();}catch(error){toast(error.message);await DB.refresh();rerender();}};
A.acts.roomForm=el=>{
  const id=el.dataset.id?Number(el.dataset.id):null, p=id?DB.room(id):{loai_phong:'Homestay',thanh_pho:'',suc_chua:2,trang_thai:'con_trong',gia_phong:'',ten_phong:'',dia_chi:'',mo_ta:'',hinh_anh:''};
  const haveA=id?DB.amenities(id).map(a=>a.ma_tien_nghi):[], haveS=id?DB.services(id).map(a=>a.ma_dich_vu):[];
  openModal(`<h2>${id?'Sửa phòng':'Đăng phòng mới'}</h2><form class="stack" style="margin-top:14px" data-form="room" data-id="${id||''}">
    <div class="formgrid">
      <label class="f">Tên phòng<input name="ten_phong" value="${esc(p.ten_phong)}" required maxlength="150"></label>
      <label class="f">Loại chỗ ở<select name="loai_phong">${LOAI.map(l=>`<option ${p.loai_phong===l?'selected':''}>${l}</option>`).join('')}</select></label>
      <label class="f">Thành phố<input name="thanh_pho" value="${esc(p.thanh_pho)}" list="cities" required maxlength="80"><datalist id="cities">${DB.cities().map(c=>`<option value="${esc(c)}">`).join('')}</datalist></label>
      <label class="f">Địa chỉ<input name="dia_chi" value="${esc(p.dia_chi)}" required maxlength="255"></label>
      <label class="f">Giá mỗi đêm (₫)<input type="number" name="gia_phong" value="${p.gia_phong}" min="1000" step="1000" required></label>
      <label class="f">Sức chứa (khách)<input type="number" name="suc_chua" value="${p.suc_chua}" min="1" max="50" required></label>
      <label class="f">Trạng thái<select name="trang_thai">${Object.entries(L.phong).map(([k,v])=>`<option value="${k}" ${p.trang_thai===k?'selected':''}>${v[0]}</option>`).join('')}</select></label>
      <label class="f">Ảnh (đường dẫn, không bắt buộc)<input name="hinh_anh" value="${esc(p.hinh_anh)}" maxlength="255"></label>
    </div>
    <label class="f">Mô tả<textarea name="mo_ta">${esc(p.mo_ta)}</textarea></label>
    <div class="f">Tiện nghi<div class="checks">${DB.data.tien_nghi.map(a=>`<label><input type="checkbox" name="tn" value="${a.ma_tien_nghi}" ${haveA.includes(a.ma_tien_nghi)?'checked':''}>${esc(a.ten_tien_nghi)}</label>`).join('')}</div></div>
    <div class="f">Dịch vụ đi kèm<div class="checks">${DB.data.dich_vu.map(a=>`<label><input type="checkbox" name="dv" value="${a.ma_dich_vu}" ${haveS.includes(a.ma_dich_vu)?'checked':''}>${esc(a.ten_dich_vu)}</label>`).join('')}</div></div>
    <div class="row"><button class="btn" type="submit">${id?'Lưu thay đổi':'Đăng phòng'}</button><button type="button" class="btn ghost" data-act="closeModal">Đóng</button></div></form>`);
};
A.forms.room=async f=>{
  const d=formData(f),id=f.dataset.id?Number(f.dataset.id):null,me=DB.me();
  const row={ten_phong:d.ten_phong.trim(),loai_phong:d.loai_phong,thanh_pho:d.thanh_pho.trim(),dia_chi:d.dia_chi.trim(),gia_phong:Number(d.gia_phong),suc_chua:Number(d.suc_chua),trang_thai:d.trang_thai,mo_ta:d.mo_ta.trim(),hinh_anh:d.hinh_anh.trim()};
  if(row.gia_phong<=0||row.suc_chua<=0) return toast('Giá và sức chứa phải lớn hơn 0');
  const payload={...row,tien_nghi_ids:arr(d.tn).map(Number),dich_vu_ids:arr(d.dv).map(Number)};
  try{await DB.api(id?`/rooms/${id}`:'/rooms',{method:id?'PUT':'POST',body:payload});closeModal();await DB.refresh();toast(id?'Đã lưu phòng, phòng sẽ được duyệt lại':'Đã gửi phòng chờ quản trị duyệt');rerender();}catch(error){toast(error.message);}
};
A.acts.delRoom=el=>{
  const id=Number(el.dataset.id),p=DB.room(id);
  if(DB.data.dat_phong.some(d=>d.ma_phong===id)) return openModal(`<h2>Chưa xoá được phòng</h2><p class="muted" style="margin:8px 0 18px">${esc(p.ten_phong)} đã có lịch sử đặt phòng. Hãy chuyển sang "Ngừng cho thuê" để ẩn phòng khỏi trang tìm kiếm mà vẫn giữ dữ liệu.</p><div class="row"><button class="btn" data-act="hideRoom" data-id="${id}">Ngừng cho thuê</button><button class="btn ghost" data-act="closeModal">Đóng</button></div>`);
  openModal(`<h2>Xoá ${esc(p.ten_phong)}?</h2><p class="muted" style="margin:8px 0 18px">Phòng chưa có lượt đặt nào nên có thể xoá hẳn.</p><div class="row"><button class="btn danger" data-act="doDelRoom" data-id="${id}">Xoá phòng</button><button class="btn ghost" data-act="closeModal">Giữ lại</button></div>`);
};
A.acts.hideRoom=async el=>{try{await DB.api(`/rooms/${el.dataset.id}/trang-thai`,{method:'PATCH',body:{trang_thai:'ngung_cho_thue'}});closeModal();await DB.refresh();toast('Đã ngừng cho thuê');rerender();}catch(error){toast(error.message);}};
A.acts.doDelRoom=async el=>{try{await DB.api(`/rooms/${el.dataset.id}`,{method:'DELETE'});closeModal();await DB.refresh();toast('Đã xoá phòng');rerender();}catch(error){toast(error.message);}};
A.acts.userRole=async el=>{try{await DB.api(`/admin/users/${el.dataset.id}/role`,{method:'PATCH',body:{vai_tro:el.value}});await DB.refresh();toast('Đã đổi vai trò');rerender();}catch(error){toast(error.message);}};
A.acts.approveRoom=async el=>{try{await DB.api(`/admin/rooms/${el.dataset.id}/duyet`,{method:'PATCH',body:{trang_thai_duyet:el.dataset.status}});await DB.refresh();toast(el.dataset.status==='da_duyet'?'Đã duyệt phòng':'Đã cập nhật trạng thái duyệt');rerender();}catch(error){toast(error.message);}};
A.acts.delUser=el=>{
  const id=Number(el.dataset.id),u=DB.user(id);
  const used=DB.data.dat_phong.some(d=>d.ma_nguoi_dung===id)||DB.data.dat_phong.some(d=>DB.room(d.ma_phong)?.ma_nha_cung_cap===id);
  if(used) return openModal(`<h2>Chưa xoá được người dùng</h2><p class="muted" style="margin:8px 0 18px">${esc(u.ho_ten)} đang có lượt đặt phòng liên quan nên cần giữ lại để không mất lịch sử.</p><button class="btn" data-act="closeModal">Đã hiểu</button>`);
  openModal(`<h2>Xoá ${esc(u.ho_ten)}?</h2><p class="muted" style="margin:8px 0 18px">Các phòng người này đăng (nếu có) cũng bị xoá.</p><div class="row"><button class="btn danger" data-act="doDelUser" data-id="${id}">Xoá người dùng</button><button class="btn ghost" data-act="closeModal">Giữ lại</button></div>`);
};
A.acts.doDelUser=async el=>{try{await DB.api(`/admin/users/${el.dataset.id}`,{method:'DELETE'});closeModal();await DB.refresh();toast('Đã xoá người dùng');rerender();}catch(error){toast(error.message);}};
A.forms.cat=async f=>{
  const d=formData(f),t=f.dataset.t,name=d.ten.trim();
  const key=t==='tien_nghi'?'ten_tien_nghi':'ten_dich_vu';
  if(DB.data[t].some(x=>x[key].toLowerCase()===name.toLowerCase())) return toast('Tên này đã có trong danh sách');
  try{await DB.api(`/admin/${t==='tien_nghi'?'tien-nghi':'dich-vu'}`,{method:'POST',body:t==='tien_nghi'?{ten_tien_nghi:name,mo_ta:''}:{ten_dich_vu:name,gia:Number(d.gia||0)}});await DB.refresh();toast('Đã thêm');rerender();}catch(error){toast(error.message);}
};
A.acts.delCat=async el=>{
  const t=el.dataset.t,id=Number(el.dataset.id);
  try{await DB.api(`/admin/${t==='tien_nghi'?'tien-nghi':'dich-vu'}/${id}`,{method:'DELETE'});await DB.refresh();toast('Đã xoá');rerender();}catch(error){toast(error.message);}
};
A.acts.lockUser=async el=>{try{await DB.api(`/admin/users/${el.dataset.id}/lock`,{method:'PATCH',body:{bi_khoa:Number(el.dataset.lock)}});await DB.refresh();toast(Number(el.dataset.lock)?'Đã khóa tài khoản':'Đã mở khóa tài khoản');rerender();}catch(error){toast(error.message);}};
A.acts.hideReview=async el=>{try{await DB.api(`/admin/reviews/${el.dataset.id}/an`,{method:'PATCH',body:{an:Number(el.dataset.hide)}});await DB.refresh();await loadAdminReviews();toast(Number(el.dataset.hide)?'Đã ẩn đánh giá':'Đã hiện đánh giá');}catch(error){toast(error.message);}};
A.acts.editCat=el=>{
  const t=el.dataset.t,id=Number(el.dataset.id),isA=t==='tien_nghi',item=DB.data[t].find(x=>x[isA?'ma_tien_nghi':'ma_dich_vu']===id);
  openModal(`<h2>Sửa ${isA?'tiện nghi':'dịch vụ'}</h2><form class="stack" style="margin-top:14px" data-form="editCat" data-t="${t}" data-id="${id}">
    <label class="f">Tên<input name="ten" value="${esc(item[isA?'ten_tien_nghi':'ten_dich_vu'])}" required maxlength="80"></label>
    ${isA?`<label class="f">Mô tả<input name="mo_ta" value="${esc(item.mo_ta||'')}" maxlength="255"></label>`:`<label class="f">Giá (₫)<input type="number" name="gia" min="0" step="1000" value="${item.gia}"></label>`}
    <div id="catErr"></div><div class="row"><button class="btn" type="submit">Lưu</button><button type="button" class="btn ghost" data-act="closeModal">Đóng</button></div></form>`);
};
A.forms.editCat=async f=>{
  const d=formData(f),t=f.dataset.t,isA=t==='tien_nghi';
  const body=isA?{ten_tien_nghi:d.ten.trim(),mo_ta:d.mo_ta.trim()}:{ten_dich_vu:d.ten.trim(),gia:Number(d.gia||0)};
  try{await DB.api(`/admin/${isA?'tien-nghi':'dich-vu'}/${f.dataset.id}`,{method:'PUT',body});closeModal();await DB.refresh();toast('Đã cập nhật');rerender();}catch(error){showErr('catErr',error.message);}
};
A.acts.resetDemo=async()=>{await DB.refresh();toast('Đã đồng bộ dữ liệu từ máy chủ');route()};

DB.init().then(route).catch(error=>{$('#app').innerHTML=`<div class="page panel"><h2>Không kết nối được máy chủ</h2><p>${esc(error.message)}</p><p class="muted">Hãy khởi động backend, cấu hình MySQL rồi tải lại trang.</p></div>`;nav();});
