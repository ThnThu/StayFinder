/* API-backed data layer. The browser only caches the current API response. */
(function(){
  const TOKEN_KEY='stayfinder_token_v1';
  const data={nguoi_dung:[],phong:[],dat_phong:[],thanh_toan:[],danh_gia:[],tien_nghi:[],phong_tien_nghi:[],dich_vu:[],phong_dich_vu:[],blocked:[],session:null};
  const tokenStore={get:()=>localStorage.getItem(TOKEN_KEY),set:value=>value?localStorage.setItem(TOKEN_KEY,value):localStorage.removeItem(TOKEN_KEY)};
  async function request(path,options={}){
    const headers={'content-type':'application/json',...(tokenStore.get()?{authorization:`Bearer ${tokenStore.get()}`}:{})};
    const response=await fetch(`/api${path}`,{...options,headers:{...headers,...options.headers}});
    const body=await response.json().catch(()=>({}));
    if(!response.ok){const error=new Error(body.error||`Yêu cầu thất bại (${response.status})`);error.status=response.status;throw error;}
    return body;
  }
  function replaceSnapshot(snapshot){
    for(const key of Object.keys(data)) if(Array.isArray(data[key])) data[key]=snapshot[key]||[];
    data.session=snapshot.me?.ma_nguoi_dung??null;
  }
  const PK={nguoi_dung:'ma_nguoi_dung',phong:'ma_phong',dat_phong:'ma_dat_phong',thanh_toan:'ma_thanh_toan',danh_gia:'ma_danh_gia',tien_nghi:'ma_tien_nghi',dich_vu:'ma_dich_vu'};
  const DB={
    data,
    async init(){
      try{return await DB.refresh();}
      catch(error){if(error.status===401){tokenStore.set(null);return await DB.refresh();}throw error;}
    },
    async refresh(){const result=await request('/bootstrap');replaceSnapshot(result.data);return data;},
    async api(path,options={}){return request(path,{...options,body:options.body===undefined?undefined:JSON.stringify(options.body)});},
    async login(email,password){const result=await request('/auth/login',{method:'POST',body:JSON.stringify({email,mat_khau:password})});tokenStore.set(result.token);await DB.refresh();return result.user;},
    async register(form){const result=await request('/auth/register',{method:'POST',body:JSON.stringify(form)});tokenStore.set(result.token);await DB.refresh();return result.user;},
    logout(){tokenStore.set(null);data.session=null;},
    save(){},
    reset(){return DB.refresh();},
    nextId(t){return (data[t]||[]).reduce((m,r)=>Math.max(m,r[PK[t]]||0),0)+1;},
    get(t,id){return (data[t]||[]).find(r=>r[PK[t]]===Number(id));},
    user:id=>DB.get('nguoi_dung',id),
    room:id=>DB.get('phong',id),
    me(){return data.session?DB.user(data.session):null;},
    cities(){return [...new Set(data.phong.map(p=>p.thanh_pho))];},
    rating(maPhong){const rows=data.danh_gia.filter(g=>Number(g.ma_phong)===Number(maPhong));return{count:rows.length,avg:rows.length?rows.reduce((sum,g)=>sum+Number(g.xep_hang),0)/rows.length:0,list:rows};},
    amenities(maPhong){const ids=data.phong_tien_nghi.filter(x=>x.ma_phong===Number(maPhong)).map(x=>x.ma_tien_nghi);return data.tien_nghi.filter(t=>ids.includes(t.ma_tien_nghi));},
    services(maPhong){const ids=data.phong_dich_vu.filter(x=>x.ma_phong===Number(maPhong)).map(x=>x.ma_dich_vu);return data.dich_vu.filter(t=>ids.includes(t.ma_dich_vu));},
    payment:maDat=>data.thanh_toan.find(t=>t.ma_dat_phong===Number(maDat)),
    review:maDat=>data.danh_gia.find(g=>g.ma_dat_phong===Number(maDat)),
    blocking(maPhong){return data.blocked.filter(d=>Number(d.ma_phong)===Number(maPhong));},
    isFree(maPhong,nhan,tra){return !DB.blocking(maPhong).some(d=>d.ngay_nhan_phong<tra&&d.ngay_tra_phong>nhan);},
    setLinks(){throw new Error('Quan hệ tiện nghi được lưu qua API quản lý phòng.');}
  };
  window.DB=DB;
})();
