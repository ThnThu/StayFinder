/* Tiện ích giao diện: định dạng, nhãn trạng thái, biểu tượng, tranh minh hoạ điểm đến, hộp thoại, thông báo. */
const $=(s,r=document)=>r.querySelector(s);
const $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const vnd=n=>Number(n||0).toLocaleString('vi-VN')+' ₫';
const pad=n=>String(n).padStart(2,'0');
const today=()=>{const d=new Date();return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`};
const addDays=(s,n)=>{const d=new Date(s+'T00:00:00');d.setDate(d.getDate()+n);return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`};
const fmtDate=s=>s?String(s).slice(0,10).split('-').reverse().join('/'):'';
const nights=(a,b)=>Math.round((new Date(b)-new Date(a))/864e5);

const L={
  dat_phong:{cho_thanh_toan:['Chờ thanh toán','warn'],da_xac_nhan:['Đã xác nhận','info'],da_huy:['Đã huỷ','bad'],hoan_tat:['Hoàn tất','ok'],het_han:['Hết hạn','bad']},
  thanh_toan:{chua_thanh_toan:['Chờ thanh toán','warn'],da_thanh_toan:['Đã thanh toán','ok'],da_hoan_tien:['Đã hoàn tiền','info']},
  phuong_thuc:{tien_mat:'Tiền mặt',the:'Thẻ',chuyen_khoan:'Chuyển khoản',vi_dien_tu:'Ví điện tử'},
  phong:{con_trong:['Còn trống','ok'],ngung_cho_thue:['Ngừng cho thuê','bad'],bao_tri:['Bảo trì','warn']},
  vai_tro:{khach:'Khách',nha_cung_cap:'Nhà cung cấp',quan_tri:'Quản trị'},
  duyet:{cho_duyet:['Chờ duyệt','warn'],da_duyet:['Đã duyệt','ok'],tu_choi:['Từ chối','bad']},
  gioi_tinh:{nam:'Nam',nu:'Nữ',khac:'Khác'}
};
const LOAI=['Khách sạn','Homestay','Villa','Resort','Căn hộ'];
const chip=(map,key)=>{const [t,c]=map[key]||[key,''];return `<span class="chip ${c}">${esc(t)}</span>`};

const ICONS={
  wifi:'<path d="M2 9a15 15 0 0 1 20 0M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0"/><circle cx="12" cy="19.5" r=".8"/>',
  pool:'<path d="M3 17c2 0 2-1.5 4.5-1.5S10 17 12 17s2-1.5 4.5-1.5S19 17 21 17M3 21c2 0 2-1.5 4.5-1.5S10 21 12 21s2-1.5 4.5-1.5S19 21 21 21M8 14V5a2 2 0 0 1 4 0M16 14V5a2 2 0 0 0-4 0M8 8h8"/>',
  food:'<path d="M5 3v8a2 2 0 0 0 2 2v8M9 3v8M7 3v6M17 21V3c-2 1-3 4-3 8h3"/>',
  car:'<path d="M4 16V11l2-5h12l2 5v5M4 16h16M4 16v2h3v-2M17 16v2h3v-2"/><circle cx="8" cy="13" r=".7"/><circle cx="16" cy="13" r=".7"/>',
  check:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  pin:'<path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.800 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
  users:'<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M16 5.2a3.2 3.2 0 0 1 0 5.6M18 14.2c2 .7 3.500 2.800 3.500 5.800"/>'
};
const ico=n=>`<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n]||ICONS.check}</svg>`;
const amenIcon=n=>{n=n.toLowerCase();return n.includes('wifi')?'wifi':n.includes('bơi')?'pool':n.includes('sáng')||n.includes('ăn')?'food':n.includes('xe')?'car':'check'};

/* Tranh minh hoạ theo thành phố: mỗi phòng một biến thể ổn định (seed theo mã phòng) */
let artN=0;
const rnd=seed=>{let s=seed*9301+49297;return()=>{s=(s*9301+49297)%233280;return s/233280}};
function art(room){
  const id='g'+(++artN), r=rnd(room.ma_phong||1), c=room.thanh_pho||'';
  let body='';
  if(c.includes('Lạt')){
    let trees='';
    for(let i=0;i<26;i++){const x=r()*400,y=190+r()*90,h=26+r()*34,w=h*.42;
      trees+=`<path d="M${x} ${y-h}L${x+w} ${y}L${x-w} ${y}Z" fill="${i%3?'#0F4D49':'#0A3A3A'}"/>`;}
    body=`<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F6C6B2"/><stop offset=".6" stop-color="#C9B8E0"/><stop offset="1" stop-color="#8FB7C9"/></linearGradient></defs>
    <rect width="400" height="300" fill="url(#${id})"/><circle cx="${90+r()*220}" cy="${70+r()*30}" r="26" fill="#FFF3D6" opacity=".9"/>
    <path d="M0 190Q90 140 190 180T400 160V300H0Z" fill="#6FA39B"/><path d="M0 225Q120 180 240 215T400 200V300H0Z" fill="#3F8077"/>${trees}`;
  }else if(c.includes('Hội')){
    let lan='';
    for(let i=0;i<9;i++){const x=20+i*44+r()*14,y=26+r()*70,col=['#F4B73F','#E2553F','#F7D56A'][i%3];
      lan+=`<line x1="${x}" y1="0" x2="${x}" y2="${y}" stroke="#2B2A33" stroke-width="1.5"/><ellipse cx="${x}" cy="${y+14}" rx="10" ry="14" fill="${col}"/><rect x="${x-3}" y="${y+27}" width="6" height="7" fill="#2B2A33"/>`;}
    body=`<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3C3A63"/><stop offset=".55" stop-color="#E99A57"/><stop offset="1" stop-color="#F6D189"/></linearGradient></defs>
    <rect width="400" height="300" fill="url(#${id})"/>
    <path d="M0 170h60v-26l20-12 20 12v26h50v-34l24-14 24 14v34h70v-22l22-12 22 12v22h88v50H0Z" fill="#7A4A2B"/>
    <rect y="220" width="400" height="80" fill="#2E6C73"/><path d="M0 240h400M0 262h400" stroke="#F6D189" stroke-opacity=".5" stroke-width="2" stroke-dasharray="26 18"/>${lan}`;
  }else if(c.includes('Kiên')||c.includes('Phú')){
    const sx=60+r()*280;
    body=`<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7FD3E0"/><stop offset="1" stop-color="#FFE9B5"/></linearGradient></defs>
    <rect width="400" height="300" fill="url(#${id})"/><circle cx="${sx}" cy="105" r="34" fill="#F4B73F"/>
    <rect y="150" width="400" height="150" fill="#1E8CA0"/><rect y="200" width="400" height="100" fill="#2AA6B4"/>
    <path d="M0 262Q100 238 200 262T400 250V300H0Z" fill="#F2DDAA"/>
    <path d="M${330-r()*40} 300Q${335} 210 ${320} 150" stroke="#5B3A22" stroke-width="7" fill="none"/>
    <path d="M320 150q-40-10-60 20M320 150q-10-38-48-40M320 150q30-34 66-20M320 150q40 8 50 38" stroke="#0F6B4F" stroke-width="9" stroke-linecap="round" fill="none"/>`;
  }else{
    body=`<rect width="400" height="300" fill="#BFE3DD"/><path d="M0 200Q120 130 240 190T400 170V300H0Z" fill="#0E6B66"/>`;
  }
  return `<div class="art"><svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Tranh minh hoạ ${esc(c)}">${body}</svg>${realImg(room)}</div>`;
}
function realImg(room){
  const u=room.hinh_anh||'';
  if(!/^(https?:|data:|images\/)/.test(u)||u.includes('example.com')) return '';
  return `<img src="${esc(u)}" alt="${esc(room.ten_phong)}" loading="lazy" >`;
}
const stars=n=>`<span class="rate"><i>★</i>${n?n.toFixed(1):'Mới'}</span>`;

function toast(msg){const t=$('#toast');t.textContent=msg;t.hidden=false;clearTimeout(toast._t);toast._t=setTimeout(()=>t.hidden=true,2800)}
/* Hộp thoại truy cập được: có tiêu đề (aria-labelledby), giữ focus trong hộp và trả focus về nút đã mở. */
let lastFocus=null;
function openModal(html){
  const m=$('#modal');lastFocus=document.activeElement;
  m.innerHTML=`<div class="dialog" role="dialog" aria-modal="true" aria-labelledby="dlgTitle">${html}</div>`;
  const h=$('.dialog h2',m);if(h)h.id='dlgTitle';
  m.hidden=false;const f=$('input,select,textarea,button',m);f&&f.focus();
}
function closeModal(){const m=$('#modal');m.hidden=true;m.innerHTML='';if(lastFocus&&document.contains(lastFocus))lastFocus.focus();lastFocus=null}
document.addEventListener('keydown',e=>{
  const m=$('#modal');if(e.key!=='Tab'||m.hidden)return;
  const f=$$('a[href],button:not([disabled]),input:not([disabled]),select,textarea',m);if(!f.length)return;
  const first=f[0],last=f[f.length-1];
  if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}
  else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
});
const formData=f=>{const o={};new FormData(f).forEach((v,k)=>{(k in o)?(Array.isArray(o[k])?o[k].push(v):o[k]=[o[k],v]):o[k]=v});return o};
const arr=v=>v===undefined?[]:Array.isArray(v)?v:[v];
const empty=(msg,btn)=>`<div class="empty"><p>${msg}</p>${btn||''}</div>`;
