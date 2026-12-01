/* Khu vực nhà cung cấp và quản trị. */
const monthBars=(rows,empty0)=>{
  const by={};rows.forEach(t=>{const m=String(t.ngay_thanh_toan).slice(0,7);by[m]=(by[m]||0)+Number(t.so_tien)});
  const keys=Object.keys(by).sort(); if(!keys.length) return `<p class="muted">${empty0}</p>`;
  const max=Math.max(...keys.map(k=>by[k]));
  return `<div class="bars">${keys.map(k=>`<div class="bar"><span class="num">${k.split('-').reverse().join('/')}</span><div class="track"><div class="fill" style="width:${Math.max(3,by[k]/max*100)}%"></div></div><span class="val num">${vnd(by[k])}</span></div>`).join('')}</div>`;
};
const paidOf=ids=>DB.data.thanh_toan.filter(t=>t.trang_thai==='da_thanh_toan'&&ids.includes(t.ma_dat_phong));

Pages.ncc=()=>{
  const me=DB.me(), rooms=DB.data.phong.filter(p=>p.ma_nha_cung_cap===me.ma_nguoi_dung), rid=rooms.map(p=>p.ma_phong);
  const books=DB.data.dat_phong.filter(d=>rid.includes(d.ma_phong)).sort((a,b)=>b.ma_dat_phong-a.ma_dat_phong);
  const paid=paidOf(books.map(b=>b.ma_dat_phong)), total=paid.reduce((s,t)=>s+Number(t.so_tien),0);
  const pending=books.filter(b=>b.trang_thai==='da_xac_nhan').length;
  const tab=S.tab.ncc;
  let body='';
  if(tab==='tong-quan') body=`<div class="stats">
      <div class="stat"><span class="muted small">Phòng đang đăng</span><b>${rooms.length}</b></div>
      <div class="stat"><span class="muted small">Đơn đã xác nhận</span><b>${pending}</b></div>
      <div class="stat"><span class="muted small">Tổng lượt đặt</span><b>${books.length}</b></div>
      <div class="stat"><span class="muted small">Doanh thu đã thu</span><b class="num" style="font-size:1.35rem">${vnd(total)}</b></div></div>
    <div class="panel"><h3 style="margin-bottom:14px">Doanh thu theo tháng</h3>${monthBars(paid,'Chưa có khoản thanh toán nào được ghi nhận.')}</div>`;
  if(tab==='phong') body=`<div class="row between" style="margin-bottom:14px"><p class="muted">${rooms.length} phòng của bạn</p><button class="btn" data-act="roomForm">Đăng phòng mới</button></div>
    ${rooms.length?`<div class="tablewrap"><table><thead><tr><th>Phòng</th><th>Thành phố</th><th>Giá / đêm</th><th>Sức chứa</th><th>Trạng thái</th><th></th></tr></thead><tbody>
    ${rooms.map(p=>`<tr><td><b><a href="#phong-${p.ma_phong}">${esc(p.ten_phong)}</a></b><div class="muted small">${esc(p.loai_phong)}</div></td><td>${esc(p.thanh_pho)}</td><td class="num">${vnd(p.gia_phong)}</td><td>${p.suc_chua}</td>
      <td><select data-act="roomStatus" data-id="${p.ma_phong}" aria-label="Trạng thái" style="padding:5px 8px;width:auto">${Object.entries(L.phong).map(([k,v])=>`<option value="${k}" ${p.trang_thai===k?'selected':''}>${v[0]}</option>`).join('')}</select></td>
      <td><div class="row"><button class="btn ghost sm" data-act="roomForm" data-id="${p.ma_phong}">Sửa</button><button class="btn danger sm" data-act="delRoom" data-id="${p.ma_phong}">Xoá</button></div></td></tr>`).join('')}</tbody></table></div>`
      :empty('Bạn chưa đăng phòng nào. Phòng đầu tiên chỉ mất vài phút.','<button class="btn" data-act="roomForm">Đăng phòng mới</button>')}`;
  if(tab==='dat-phong') body=books.length?`<div class="panel" style="padding:0">${books.map(d=>bookingRow(d,'ncc')).join('')}</div>`:empty('Chưa có đơn đặt phòng đã xác nhận nào cho các phòng của bạn.');
  return `<div class="page-head"><h1 style="font-size:2rem">Quản lý chỗ ở</h1><p class="muted">Phòng, lượt đặt và doanh thu của ${esc(me.ho_ten)}.</p></div>
  ${tabsHtml('ncc',[['tong-quan','Tổng quan'],['phong','Phòng của tôi'],['dat-phong',`Lượt đặt${pending?` (${pending} chờ)`:''}`]])}${body}`;
};

Pages['quan-tri']=()=>{
  const D=DB.data, tab=S.tab.qt, paid=D.thanh_toan.filter(t=>t.trang_thai==='da_thanh_toan');
  let body='';
  if(tab==='tong-quan'){
    const st=Object.keys(L.dat_phong).map(k=>[k,D.dat_phong.filter(d=>d.trang_thai===k).length]), mx=Math.max(1,...st.map(x=>x[1]));
    body=`<div class="stats">
      <div class="stat"><span class="muted small">Người dùng</span><b>${D.nguoi_dung.length}</b></div>
      <div class="stat"><span class="muted small">Phòng</span><b>${D.phong.length}</b></div>
      <div class="stat"><span class="muted small">Lượt đặt</span><b>${D.dat_phong.length}</b></div>
      <div class="stat"><span class="muted small">Đã thanh toán</span><b class="num" style="font-size:1.35rem">${vnd(paid.reduce((s,t)=>s+Number(t.so_tien),0))}</b></div></div>
    <div class="layout" style="grid-template-columns:repeat(auto-fit,minmax(300px,1fr))">
      <div class="panel"><h3 style="margin-bottom:14px">Doanh thu theo tháng</h3>${monthBars(paid,'Chưa có thanh toán.')}</div>
      <div class="panel"><h3 style="margin-bottom:14px">Lượt đặt theo trạng thái</h3><div class="bars">${st.map(([k,n])=>`<div class="bar"><span>${L.dat_phong[k][0]}</span><div class="track"><div class="fill" style="width:${n/mx*100}%"></div></div><span class="val">${n}</span></div>`).join('')}</div></div></div>`;
  }
  if(tab==='nguoi-dung') body=`<div class="tablewrap"><table><thead><tr><th>Họ tên</th><th>Email</th><th>Điện thoại</th><th>Vai trò</th><th>Ngày tạo</th><th>Thao tác</th></tr></thead><tbody>
    ${D.nguoi_dung.map(u=>`<tr><td><b>${esc(u.ho_ten)}</b>${u.bi_khoa?' <span class="lock-note small">(đã khóa)</span>':''}</td><td>${esc(u.email)}</td><td>${esc(u.so_dien_thoai||'—')}</td>
    <td><select data-act="userRole" data-id="${u.ma_nguoi_dung}" aria-label="Vai trò" style="padding:5px 8px;width:auto" ${u.ma_nguoi_dung===DB.me().ma_nguoi_dung?'disabled':''}>${Object.entries(L.vai_tro).map(([k,v])=>`<option value="${k}" ${u.vai_tro===k?'selected':''}>${v}</option>`).join('')}</select></td>
    <td class="num">${fmtDate(u.ngay_tao)}</td><td>${u.ma_nguoi_dung===DB.me().ma_nguoi_dung?'':`<div class="row"><button class="btn ghost sm" data-act="lockUser" data-id="${u.ma_nguoi_dung}" data-lock="${u.bi_khoa?0:1}">${u.bi_khoa?'Mở khóa':'Khóa'}</button><button class="btn danger sm" data-act="delUser" data-id="${u.ma_nguoi_dung}">Xoá</button></div>`}</td></tr>`).join('')}</tbody></table></div>`;
  if(tab==='phong') body=`<div class="tablewrap"><table><thead><tr><th>Phòng</th><th>Chủ nhà</th><th>Thành phố</th><th>Giá / đêm</th><th>Trạng thái</th><th>Duyệt</th><th></th></tr></thead><tbody>
    ${D.phong.map(p=>`<tr><td><b><a href="#phong-${p.ma_phong}">${esc(p.ten_phong)}</a></b><div class="muted small">${esc(p.loai_phong)}</div></td><td>${esc(DB.user(p.ma_nha_cung_cap)?.ho_ten||'')}</td><td>${esc(p.thanh_pho)}</td><td class="num">${vnd(p.gia_phong)}</td>
    <td><select data-act="roomStatus" data-id="${p.ma_phong}" aria-label="Trạng thái" style="padding:5px 8px;width:auto">${Object.entries(L.phong).map(([k,v])=>`<option value="${k}" ${p.trang_thai===k?'selected':''}>${v[0]}</option>`).join('')}</select></td>
    <td>${chip(L.duyet,p.trang_thai_duyet)} ${p.trang_thai_duyet!=='da_duyet'?`<button class="btn sm" data-act="approveRoom" data-id="${p.ma_phong}" data-status="da_duyet">Duyệt</button>`:''}</td>
    <td><button class="btn danger sm" data-act="delRoom" data-id="${p.ma_phong}">Xoá</button></td></tr>`).join('')}</tbody></table></div>`;
  if(tab==='dat-phong') body=`<div class="tablewrap"><table><thead><tr><th>Mã</th><th>Khách</th><th>Phòng</th><th>Thời gian</th><th>Trạng thái</th><th>Thanh toán</th><th class="num">Số tiền</th></tr></thead><tbody>
    ${[...D.dat_phong].reverse().map(d=>{const pay=DB.payment(d.ma_dat_phong);return `<tr><td>#${d.ma_dat_phong}</td><td>${esc(DB.user(d.ma_nguoi_dung)?.ho_ten||'')}</td><td>${esc(DB.room(d.ma_phong)?.ten_phong||'')}</td><td class="num">${fmtDate(d.ngay_nhan_phong)} → ${fmtDate(d.ngay_tra_phong)}</td><td>${chip(L.dat_phong,d.trang_thai)}</td><td>${pay?chip(L.thanh_toan,pay.trang_thai)+' <span class="muted small">'+L.phuong_thuc[pay.phuong_thuc]+'</span>':'—'}</td><td class="num">${pay?vnd(pay.so_tien):'—'}</td></tr>`}).join('')}</tbody></table></div>`;
  if(tab==='danh-gia'){
    const list=S.adminReviews;
    body=!list?'<p class="muted" role="status">Đang tải đánh giá…</p>':!list.length?empty('Chưa có đánh giá nào.'):`<div class="tablewrap"><table><thead><tr><th>Phòng</th><th>Khách</th><th>Sao</th><th>Nhận xét</th><th>Hiển thị</th><th></th></tr></thead><tbody>
    ${list.map(g=>`<tr><td>${esc(g.ten_phong)}</td><td>${esc(g.ho_ten)}</td><td><span style="color:var(--sun)" aria-label="${g.xep_hang} sao">${'★'.repeat(g.xep_hang)}</span></td><td>${esc(g.binh_luan||'')}</td><td>${g.an?'<span class="chip bad">Đang ẩn</span>':'<span class="chip ok">Công khai</span>'}</td>
    <td><button class="btn ghost sm" data-act="hideReview" data-id="${g.ma_danh_gia}" data-hide="${g.an?0:1}">${g.an?'Hiện':'Ẩn'}</button></td></tr>`).join('')}</tbody></table></div>`;
  }
  if(tab==='danh-muc'){
    const block=(t,items,nameK,idK,priceK)=>`<div class="panel stack"><h3>${t==='tien_nghi'?'Tiện nghi':'Dịch vụ đi kèm'}</h3>
      <div class="list">${items.map(x=>`<div class="item"><span>${esc(x[nameK])}${priceK?` <span class="muted small num">· ${x[priceK]?vnd(x[priceK]):'Miễn phí'}</span>`:''}</span><span class="row"><button class="btn ghost sm" data-act="editCat" data-t="${t}" data-id="${x[idK]}">Sửa</button><button class="btn danger sm" data-act="delCat" data-t="${t}" data-id="${x[idK]}">Xoá</button></span></div>`).join('')}</div>
      <form class="row" data-form="cat" data-t="${t}" style="flex-wrap:nowrap"><input name="ten" placeholder="Tên mới" required aria-label="Tên mới">${priceK?'<input name="gia" type="number" min="0" step="1000" placeholder="Giá (₫)" style="max-width:130px" aria-label="Giá">':''}<button class="btn" type="submit">Thêm</button></form></div>`;
    body=`<div class="layout" style="grid-template-columns:repeat(auto-fit,minmax(300px,1fr))">${block('tien_nghi',D.tien_nghi,'ten_tien_nghi','ma_tien_nghi')}${block('dich_vu',D.dich_vu,'ten_dich_vu','ma_dich_vu','gia')}</div>`;
  }
  return `<div class="page-head"><h1 style="font-size:2rem">Quản trị hệ thống</h1><p class="muted">Toàn bộ người dùng, phòng, lượt đặt và danh mục.</p></div>
  ${tabsHtml('qt',[['tong-quan','Tổng quan'],['nguoi-dung','Người dùng'],['phong','Phòng'],['dat-phong','Đặt phòng & thanh toán'],['danh-gia','Đánh giá'],['danh-muc','Tiện nghi & dịch vụ']])}${body}`;
};
