/* ===================== قاعدتا الفريقين بنهايتي الخريطة: تحصينات، كراج، وحماية منطقة الظهور =====================
   u = المسافة من مركز القاعدة باتجاه وسط الخريطة ، v = المحور z */
const Bases={
  /* بعد مركز القاعدة عن وسط كل خريطة */
  CX:{ city:250, desert:372, snow:318 }, HU:38, HV:50, on:false, cx:0, warnT:0,
  s:team=>team==='red'?-1:1,
  X(team,u){ return this.s(team)*(this.cx-u); },
  inArea(x,z,m=0){ return Math.abs(Math.abs(x)-this.cx)<=this.HU+m&&Math.abs(z)<=this.HV+m; },
  owner(x,z,m=0){ return this.on&&this.inArea(x,z,m)?(x<0?'red':'blue'):null; },
  /* الحماية تعمل في المباريات فقط */
  live(){ return this.on&&Match.mode!=='demo'&&Match.mode!=='training'; },
  blocked(team,x,z,m=0){ if(!this.live()) return false; const o=this.owner(x,z,m); return !!o&&o!==team; },
  /* داخل قاعدته: لا يصيبه الخصم */
  sheltered(a){ return this.live()&&this.owner(a.x,a.z)===a.team; },
  /* هل يُلغى هذا الضرر؟ الهدف داخل قاعدته، أو المهاجم يرمي من داخل حماية قاعدته (حتى لا تُستغل) */
  shield(victim,by){
    if(!by||by===victim||!victim.team||by.team===victim.team||!this.live()) return false;
    const mine=by===Player||by===Player.vehicle;
    if(this.sheltered(victim)){ if(mine) this.warn('baseSafe'); return true; }
    if(this.sheltered(by)){ if(mine) this.warn('baseOut'); return true; }
    return false;
  },
  warn(k){ const now=performance.now(); if(now-this.warnT<2200) return; this.warnT=now; const el=$('cnote'); el.textContent=t(k); el.style.color='#ffd21f'; el.style.opacity=1;
    setTimeout(()=>{ if(el.textContent===t(k)) el.style.opacity=0; },1800); },

  /* ---------- المواقع ---------- */
  spawns(team){ return [[-8,-7],[-8,0],[-8,7],[0,-10],[0,-3],[0,4],[0,11],[-14,0]].map(([u,v])=>[this.X(team,u),v]); },
  /* كراج بخمسة مواقف، وساحة طائرات مكشوفة، ومربع اختيار المركبة أمام الكراج */
  BAY:[9,18,27,36,45],
  tankAt(team,bay){ return [this.X(team,-25),this.BAY[bay]]; },
  jetAt(team,i){ return [this.X(team,18),[-42,-29,-16][i]]; },
  pad(team){ return {x:this.X(team,6),z:27}; },
  /* طريق المشاة من القاعدة إلى وسط الخريطة على المحور z=0 */
  lane(x0,z0,edge){
    const s=Math.sign(x0), out=[], gate=this.cx-this.HU-4; let x=Math.abs(x0), z=z0;
    if(x>gate){ if(Math.abs(z)>6){ z=0; out.push([s*Math.max(x,this.cx-26),0]); } x=Math.min(gate,x-4); out.push([s*gate,0]); x=gate; }
    while(x>edge){ x=Math.max(edge,x-9); out.push([s*x,0]); }
    return out;
  },

  /* ---------- البناء ---------- */
  apply(W,g,gd){
    const cx=this.cx=this.CX[W.name]; this.on=true;
    /* تفريغ مساحة القاعدتين وممر البوابة مما بنته الخريطة، مع إبقاء الأرض */
    const gone=(x,z)=>this.inArea(x,z,3)||(Math.abs(z)<7&&Math.abs(x)>W.NH-8&&Math.abs(x)<cx);
    for(const geo of [g,gd]){ const a=geo.a, out=[]; for(let i=0;i<a.length;i+=30){ const x=(a[i]+a[i+10]+a[i+20])/3, z=(a[i+2]+a[i+12]+a[i+22])/3, y=Math.max(a[i+1],a[i+11],a[i+21]); if(y>0.06&&gone(x,z)) continue; for(let k=0;k<30;k++) out.push(a[i+k]); } geo.a=out; }
    W.colliders=W.colliders.filter(b=>b.max[1]<=0||!gone((b.min[0]+b.max[0])/2,(b.min[2]+b.max[2])/2));
    W.boxes=W.boxes.filter(b=>!gone(b[0],b[2])); W.surfaces=W.surfaces.filter(q=>!gone((q[0]+q[1])/2,(q[2]+q[3])/2));
    W.targets=W.targets.filter(q=>!gone(q.x,q.z)); if(W.burns) W.burns=W.burns.filter(q=>!gone(q.x??q[0],q.z??q[2]));
    for(const team of ['red','blue']) this.build(W,g,gd,team);
  },
  build(W,g,gd,team){
    const c=TEAMS[team].c, dark=c.map(v=>v*0.45), s=this.s(team), HU=this.HU, HV=this.HV;
    const conc=[0.6,0.61,0.6], conc2=[0.48,0.5,0.5], steel=[0.3,0.32,0.36], glass=[0.18,0.3,0.42], white=[0.95,0.96,0.98];
    const X=u=>this.X(team,u);
    const box=(u,y,v,du,dy,dv,col,m=0,geo=g)=>geo.box(X(u),y+dy/2,v,du,dy,dv,col,m,false);
    const solid=(u,y,v,du,dy,dv,col,m=3)=>{ g.box(X(u),y+dy/2,v,du,dy,dv,col,m,true); const x=X(u); W.boxes.push([x,y,v,du,dy,dv]); W.colliders.push({min:[x-du/2,y,v-dv/2],max:[x+du/2,y+dy,v+dv/2]}); };
    const floor=(u,v,du,dv,col,y,m=3)=>g.quad([[X(u)-du/2,y,v+dv/2],[X(u)+du/2,y,v+dv/2],[X(u)+du/2,y,v-dv/2],[X(u)-du/2,y,v-dv/2]],col,m);
    /* شعار الفريق: معيّن للأحمر وشريطان للأزرق، على وجه عمودي ينظر لوسط الخريطة */
    const emblem=(u,y,v,k)=>{ box(u,y-k*0.75,v,0.12,k*1.5,k*1.5,dark,0); const x=X(u)-s*0.1;
      if(team==='red') g.box(0,0,0,0.08,k*0.82,k*0.82,white,1,false,M.chain(M.t(x,y,v),M.rx(Math.PI/4))); else for(const d of [-0.24,0.24]) g.box(x,y+d*k,v,0.08,k*0.24,k*1.05,white,1); };
    /* الأرضية وحدود القاعدة الملوّنة */
    floor(0,0,HU*2,HV*2,[0.45,0.46,0.47],0.055,4);
    for(const e of [-1,1]){ floor(e*(HU+1.6),0,1.6,HV*2+4.8,c,0.075,1); floor(0,e*(HV+1.6),HU*2+4.8,1.6,c,0.075,1); }
    /* الأسوار مع بوابة أمامية واسعة للدبابات وبوابتين جانبيتين */
    const H=5, T=1.2, wall=(u,v,du,dv)=>{ solid(u,0,v,du,H,dv,conc,3); box(u,H,v,du+0.2,0.35,dv+0.2,c,0); box(u,H-1.3,v,du+0.06,0.3,dv+0.06,dark,0); };
    for(const e of [-1,1]){ wall(HU,e*(HV+10)/2,T,HV-10);
      wall((-HU+4)/2,e*HV,HU+4,T); wall((18+HU)/2,e*HV,HU-18,T);
      solid(HU,0,e*10.8,2.4,7.6,1.8,conc2,3); box(HU,7.6,e*10.8,2.8,0.4,2.2,c,0);
      for(const [a,b] of [[3.6,e*HV],[18.4,e*HV]]) solid(a,0,b,1.4,6,1.6,conc2,3); }
    wall(-HU,0,T,HV*2);
    box(HU,6.6,0,1,1,19.8,steel,6); box(HU,6.75,0,1.1,0.5,8,c,1); emblem(HU+0.6,7.1,0,1.6);
    floor(HU,0,0.6,19.6,c,0.08,1);
    /* حواجز خرسانية أمام البوابة وداخلها */
    for(const [u,v] of [[HU+7,14],[HU+7,-14],[HU+12,9],[HU+12,-9],[24,11],[24,-11]]){ solid(u,0,v,0.8,1.1,3.2,[0.72,0.71,0.67],3); box(u,1.1,v,0.9,0.14,3.3,c,0); }
    /* أبراج المراقبة الأربعة */
    for(const eu of [-1,1]) for(const ev of [-1,1]){ const u=eu*(HU-2.4), v=ev*(HV-2.4);
      solid(u,0,v,2.6,8.4,2.6,conc2,3); box(u,8.4,v,4.4,0.3,4.4,steel,6);
      for(const a of [-1,1]) for(const b of [-1,1]) box(u+a*2,8.7,v+b*2,0.18,2.3,0.18,steel,6);
      for(const a of [-1,1]){ box(u+a*2.1,8.7,v,0.14,1,4.4,dark,6); box(u,8.7,v+a*2.1,4.4,1,0.14,dark,6); }
      box(u,11,v,4.9,0.35,4.9,c,0); box(u,11.35,v,3,0.5,3,dark,0); box(u,11.85,v,0.5,0.4,0.5,[1,0.95,0.75],1); }
    /* مبنى القيادة الضخم */
    const hu=-27, hv=-27;
    solid(hu,0,hv,16,11,30,[0.55,0.56,0.55],3); solid(hu,11,hv,10,4,16,conc2,3); box(hu,11,hv,16.6,0.5,30.6,dark,0); box(hu,15,hv,10.6,0.5,16.6,c,0);
    for(const y of [2.6,5.6,8.6]) for(let v=hv-12;v<=hv+12;v+=4) if(y>3||Math.abs(v-hv)>3){ box(hu+8.04,y,v,0.08,1.4,2.2,glass,9,gd); box(hu+8.1,y-0.2,v,0.2,0.16,2.6,conc2,0,gd); }
    for(let v=hv-12;v<=hv+12;v+=4) box(hu,12.2,v*1,0.1,0.1,0.1,dark,0,gd);
    box(hu+8.06,0,hv,0.1,3.4,4.4,steel,6); box(hu+9.4,3.5,hv,2.8,0.35,6.4,c,0);
    for(const e of [-1,1]){ box(hu+8.1,0,hv+e*13.4,0.3,11,1.6,c,0); solid(hu+10.6,0,hv+e*5.5,2,1.2,2,[0.6,0.54,0.4],3); }
    emblem(hu+8.2,8.6,hv,3.2); emblem(hu+5.2,13,hv,2.2);
    box(hu-2,15.5,hv-4,0.25,6,0.25,steel,6); box(hu-2,15.5,hv+5,2.6,0.3,2.6,steel,6); box(hu-2,15.8,hv+5,0.2,1.6,0.2,steel,6); box(hu-2,17.4,hv+5,1.8,1.8,0.2,conc,6);
    /* سارية العلم */
    box(-18,0,-4,0.3,12,0.3,[0.75,0.77,0.8],8); box(-18,9.4,-1.7,0.12,2.6,4.3,c,1); emblem(-17.9,10.7,-1.7,1.3);
    /* الكراج: سقف على أعمدة، مفتوح من جهة الخروج، بخمسة مواقف متباعدة */
    const gv0=4.5, gv1=49.3, roof=6.2;
    solid(-35.6,0,(gv0+gv1)/2,1,roof,gv1-gv0,[0.5,0.53,0.56],6);
    solid(-26,0,gv0,18,roof,0.6,[0.5,0.53,0.56],6);
    for(let v=13.5;v<45;v+=9) solid(-17.2,0,v,0.5,roof,0.5,steel,6);
    box(-26,roof,(gv0+gv1)/2,19.6,0.45,gv1-gv0+0.4,[0.36,0.39,0.44],6); box(-16.6,roof-0.5,(gv0+gv1)/2,0.5,1.4,gv1-gv0+0.4,c,0); emblem(-16.2,roof+1.6,(gv0+gv1)/2,2);
    this.BAY.forEach(v=>{ floor(-25,v,13,6.6,[0.3,0.32,0.35],0.07,4); for(const e of [-1,1]) floor(-25,v+e*3.6,13,0.22,[0.95,0.82,0.3],0.085,0); floor(-18.6,v,0.5,6.6,c,0.085,1); box(-26,roof-0.12,v,6,0.1,0.3,[1,0.95,0.8],1,gd); });
    for(const v of [6,48]) for(const u of [-33,-30]) solid(u,0,v,1.1,1.1,1.1,[0.75,0.55,0.3],5);
    /* ساحة الطائرات المكشوفة */
    floor(18,-29,30,40,[0.28,0.29,0.32],0.065,7);
    for(const v of [-42,-29,-16]){ floor(18,v,9,0.3,white,0.09,0); floor(14,v,0.3,5,white,0.09,0); floor(31,v,1,8,c,0.09,1); }
    /* شعار على أرض ساحة الظهور */
    floor(-4,0,15,26,dark,0.068,1); floor(-4,0,13.6,24.6,[0.42,0.43,0.44],0.07,4);
    if(team==='red') g.quad([[X(-4)-4,0.09,0],[X(-4),0.09,4],[X(-4)+4,0.09,0],[X(-4),0.09,-4]],c,1); else for(const d of [-2,2]) floor(-4+d,0,1.6,7,c,0.09,1);
  }
};
