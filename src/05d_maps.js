/* ===================== تحميل الخرائط، التضاريس، المناطق الخارجية، وخريطة الثلج ===================== */
const MAPS={ city:{size:600}, desert:{size:840}, snow:{size:960} };
Object.assign(World,{
  terr:null, fogK:1, loadedMap:null,
  /* خريطة واحدة فقط في الذاكرة: نحرر القديمة قبل بناء المختارة */
  dispose(){
    for(const c of this.chunks) if(c.mesh) gl.deleteBuffer(c.mesh.b);
    if(this.lightmap) gl.deleteTexture(this.lightmap); if(this.smap) gl.deleteTexture(this.smap.tex);
    this.lightmap=this.smap=null; this.colliders=[]; this.chunks=[]; this.boxes=[]; this.surfaces=[]; this.targets=[]; this.dynamic=[]; this.stations=[]; this.burns=[]; this.ruins=[]; this.grid=this.nav=null; this.terr=null; this.veh=null; this.zones=[]; this.fogK=1; this.loadedMap=null;
  },
  load(name){
    if(!MAPS[name]) name='city';
    if(this.loadedMap===name) return false;
    this.dispose(); this.name=name;
    if(name==='desert') this.buildDesert(); else if(name==='snow') this.buildSnow(); else this.build();
    this.loadedMap=name; Vehicles.buildTankNav(); return true;
  },
  /* ارتفاع الأرض (صفر في المدينة والصحراء) بنفس تقسيم مثلثات المجسم */
  height(x,z){
    const T=this.terr; if(!T) return 0;
    const n=T.n, u=clamp((x+this.HALF)/T.s,0,n-1.001), v=clamp((z+this.HALF)/T.s,0,n-1.001), i=u|0, j=v|0, fx=u-i, fz=v-j, a=T.h[j*n+i], d=T.h[(j+1)*n+i+1];
    return fx>fz? a+(T.h[j*n+i+1]-a)*fx+(d-T.h[j*n+i+1])*fz : a+(d-T.h[(j+1)*n+i])*fx+(T.h[(j+1)*n+i]-a)*fz;
  },
  normalAt(x,z){ const e=2; return norm([this.height(x-e,z)-this.height(x+e,z), 2*e, this.height(x,z-e)-this.height(x,z+e)]); },
  /* أقرب تقاطع للشعاع مع التضاريس قبل المسافة max */
  rayTerrain(o,d,max){
    let prev=0;
    for(let t=0;;){
      const y=o[1]+d[1]*t, h=this.height(o[0]+d[0]*t,o[2]+d[2]*t);
      if(h>0.05&&y<h-0.02){ let a=prev, b=t; for(let k=0;k<7;k++){ const m=(a+b)/2; if(o[1]+d[1]*m<this.height(o[0]+d[0]*m,o[2]+d[2]*m)) b=m; else a=m; } return b; }
      if(t>=max) return null;
      prev=t; t=Math.min(max,t+clamp((y-h)*0.5,1.5,6));
    }
  },
  /* ---------- أدوات مشتركة للبناء ---------- */
  builder(g,gd,rnd){
    const C=this.colliders;
    const col=(x,y,z,sx,sy,sz)=>{ this.boxes.push([x,y,z,sx,sy,sz]); C.push({min:[x-sx/2,y,z-sz/2],max:[x+sx/2,y+sy,z+sz/2]}); };
    const solid=(x,y,z,sx,sy,sz,c,m=0)=>{ g.box(x,y+sy/2,z,sx,sy,sz,c,m,true); col(x,y,z,sx,sy,sz); };
    const flat=(x,z,sx,sz,c,y,m=3)=>g.quad([[x-sx/2,y,z+sz/2],[x+sx/2,y,z+sz/2],[x+sx/2,y,z-sz/2],[x-sx/2,y,z-sz/2]],c,m);
    /* مبنى خفيف للمناطق البعيدة: كتلة وشرائط شبابيك وسطح */
    const block=(x,z,w,d,h,c,roof)=>{ solid(x,0,z,w,h,d,c,2); g.box(x,h+0.2,z,w+0.5,0.4,d+0.5,roof||[0.3,0.31,0.36]);
      for(let y=1.8;y<h-0.6;y+=2.6){ gd.box(x,y,z,w+0.08,1.1,d-1.6,[0.18,0.3,0.42],9); gd.box(x,y,z,w-1.6,1.1,d+0.08,[0.18,0.3,0.42],9); }
      gd.box(x,1.05,z+d/2+0.06,1.4,2.1,0.06,[0.28,0.2,0.15],5); };
    return {col,solid,flat,block};
  },
  /* ---------- المدينة: أحياء خارجية جديدة حتى 600×600 متر ---------- */
  outer(g,gd){
    let seed=20261227; const rnd=(a=0,b=1)=>{ seed=(seed*1664525+1013904223)>>>0; return a+(b-a)*(seed/4294967296); }, pick=a=>a[rnd(0,a.length)|0];
    const {col,solid,flat,block}=this.builder(g,gd,rnd), H=this.HALF, road=[0.34,0.35,0.38], walk=[0.72,0.7,0.66];
    const lines=[-240,-175,175,240];
    for(const L of lines) for(let i=-H+10;i<H;i+=20){ flat(i,L,20,10,road,0.015,7); flat(L,i,10,20,road,0.019,7); }
    for(const L of [-6,6]) for(let i=135;i<H;i+=20) for(const s of [-1,1]){ flat(s*i,L*0,20,11,road,0.017,7); flat(L*0,s*i,11,20,road,0.021,7); }
    for(const L of lines) for(let i=-H+14;i<H;i+=16) if(!lines.some(q=>Math.abs(i-q)<9)){ flat(i,L,4,0.25,[0.95,0.82,0.3],0.032,0); flat(L,i,0.25,4,[0.95,0.82,0.3],0.032,0); }
    const pal=[[0.82,0.62,0.44],[0.6,0.66,0.7],[0.74,0.48,0.4],[0.78,0.74,0.64],[0.62,0.68,0.54],[0.66,0.58,0.72]];
    const tree=(x,z)=>{ g.cyl(x,1,z,0.22,2,[0.4,0.27,0.17],5,'y',6); col(x,0,z,0.45,2,0.45); g.lathe(x,0,z,[[1.6,0.4],[2.6,1.4],[3.6,1.1],[4.5,0.1]],pick([[0.24,0.46,0.22],[0.32,0.56,0.26]]),10,7,1,1,'y'); };
    /* خلايا 30م: كل خلية مبنى أو حديقة أو ساحة حاويات أو موقف */
    for(let x=-H+22;x<H-18;x+=31) for(let z=-H+22;z<H-18;z+=31){
      if(Math.max(Math.abs(x),Math.abs(z))<148||lines.some(q=>Math.abs(x-q)<15||Math.abs(z-q)<15)||Math.abs(x)<16||Math.abs(z)<16) continue;
      const k=rnd();
      if(k<0.56){ const w=rnd(10,17), d=rnd(10,17); flat(x,z,w+6,d+6,walk,0.024,4); block(x,z,w,d,rnd(5,rnd()<0.18?24:12),pick(pal)); }
      else if(k<0.72){ flat(x,z,26,26,[0.34,0.5,0.24],0.02,10); for(let i=0;i<7;i++) tree(x+rnd(-11,11),z+rnd(-11,11)); }
      else if(k<0.86){ flat(x,z,26,26,[0.4,0.4,0.42],0.02,4); for(let i=0;i<4;i++){ const ax=rnd()<0.5, c=pick([[0.7,0.18,0.12],[0.14,0.35,0.6],[0.8,0.6,0.1],[0.25,0.5,0.3]]), px=x-7+(i%2)*14+rnd(-2,2), pz=z-7+(i>>1)*14+rnd(-2,2); solid(px,0,pz,ax?6:2.4,2.6,ax?2.4:6,c,6); if(rnd()<0.3) solid(px,2.6,pz,ax?6:2.4,2.6,ax?2.4:6,c.map(v=>v*0.8),6); } }
      else { flat(x,z,26,22,[0.32,0.33,0.36],0.02,7); for(let i=0;i<5;i++){ const px=x-10+i*5, c=pick([[0.7,0.1,0.08],[0.1,0.25,0.55],[0.82,0.82,0.8],[0.12,0.12,0.14]]); solid(px,0.3,z,1.8,0.65,3.8,c,8); g.box(px,1.25,z,1.65,0.6,2,c.map(v=>v*0.7),8); for(const a of [-0.9,0.9]) for(const b of [-1.25,1.25]) gd.cyl(px+a,0.36,z+b,0.36,0.26,[0.07,0.07,0.08],0,'x',8); } }
    }
    /* ملعب كبير في الشمال الشرقي وخزانات وأبراج */
    for(const [x,z] of [[-270,-270],[270,270],[270,-270],[-270,270]]){ for(const a of [-4,4]) for(const b of [-4,4]) solid(x+a,0,z+b,0.7,12,0.7,[0.4,0.42,0.46],8); g.cyl(x,15,z,6,6,[0.75,0.55,0.3],6,'y',14); }
    for(let i=-H+30;i<H;i+=34){ if(Math.abs(i)<20) continue; for(const s of [-1,1]){ tree(i,s*(H-7)); tree(s*(H-7),i); } }
  },
  /* ---------- الصحراء: قرى وكثبان وصخور خارج المنطقة الأصلية ---------- */
  desertOuter(g,gd,rnd,pick,ruin,road,open){
    const {col,solid,flat,block}=this.builder(g,gd,rnd), H=this.HALF, sand=[0.76,0.62,0.42], tint=k=>sand.map(v=>v*k);
    const villages=[[-320,-250],[-60,-330],[260,-300],[330,40],[300,300],[20,330],[-290,290],[-340,60]];
    villages.forEach((v,i)=>{ const next=villages[(i+1)%villages.length]; road(v[0],v[1],next[0],next[1],9); flat(v[0],v[1],36,36,[0.6,0.5,0.36],0.028,3);
      for(const [dx,dz] of [[-22,-20],[20,-22],[-24,20],[22,22],[0,-36],[2,36],[-42,2],[40,-2]]) ruin(v[0]+dx+rnd(-3,3),v[1]+dz+rnd(-3,3),rnd(8,12),rnd(8,11),rnd(3,4.8),false);
      solid(v[0],0,v[1],3,7,3,[0.8,0.68,0.5],2); g.box(v[0],7.6,v[1],4,1,4,[0.55,0.35,0.22],4); });
    road(-200,0,-340,60,9); road(200,0,330,40,9);
    const out=(r)=>{ for(let i=0;i<12;i++){ const x=rnd(-H+12,H-12), z=rnd(-H+12,H-12); if(Math.max(Math.abs(x),Math.abs(z))>236&&open(x,z,r)) return [x,z]; } return null; };
    for(let i=0;i<170;i++){ const p=out(3); if(!p) continue; const s=rnd(1,3.4), c=tint(rnd(0.55,0.72)); g.ball(p[0],s*0.3,p[1],s,s*0.75,s*rnd(0.7,1.2),c,3,8,5); col(p[0],0,p[1],s*1.3,s*0.8,s*1.3); }
    /* جبال صخرية مسطحة القمة */
    for(let i=0;i<16;i++){ const p=out(22); if(!p) continue; const r=rnd(10,20), h=rnd(9,26); g.lathe(p[0],0,p[1],[[0,r*1.25],[h*0.35,r*0.9],[h*0.8,r*0.72],[h,r*0.6],[h+0.2,0.1]],tint(rnd(0.55,0.68)),3,10,1,1,'y'); col(p[0],0,p[1],r*1.7,h*0.8,r*1.7); }
    for(let i=0;i<110;i++){ const p=out(2); if(!p) continue; const hh=rnd(4,7); g.cyl(p[0],hh/2,p[1],0.22,hh,[0.48,0.34,0.2],5,'y',6); col(p[0],0,p[1],0.5,2.5,0.5); for(let k=0;k<6;k++) g.box(0,0,0,2.4,0.05,0.55,[0.36,0.5,0.22],10,false,M.chain(M.t(p[0]+Math.cos(k*1.05)*1.1,hh-0.15,p[1]+Math.sin(k*1.05)*1.1),M.ry(-k*1.05),M.rz(-0.35))); }
    /* واحتان */
    for(const [x,z] of [[-140,310],[190,-230]]){ flat(x,z,30,22,[0.18,0.42,0.52],0.045,9); flat(x,z,40,32,[0.38,0.48,0.24],0.035,10); }
    for(let i=0;i<900;i++){ const x=rnd(-H,H), z=rnd(-H,H); if(Math.max(Math.abs(x),Math.abs(z))>232) flat(x,z,rnd(4,14),rnd(4,14),tint(rnd(0.82,0.9)),0.004+(i%7)*0.0005,3); }
  },
  /* ---------- خريطة الثلج: جبال ووديان وقرى وبحيرة متجمدة ---------- */
  buildSnow(){
    const H=this.HALF=480; Object.assign(this,{ncs:3,NH:330,tcs:5,view:250,fog:[0.74,0.8,0.88],fogK:0.55,stations:[{x:-214,z:14},{x:214,z:-14},{x:0,z:16}],
      spawns:{red:[],blue:[]},
      zones:[{id:'A',x:-150,z:0},{id:'B',x:-60,z:-262},{id:'C',x:0,z:0},{id:'D',x:60,z:262},{id:'E',x:150,z:0}],
      veh:{ tank:[[-262,42],[-262,-42],[-236,26]], jet:[[-296,30],[-296,-30],[-280,0]] } });
    for(const s of [-1,1]) for(const z of [-9,-6,-3,0,3,6,9,12]) this.spawns[s<0?'red':'blue'].push([s*165+(z%2)*2,z]);
    let seed=20261228; const rnd=(a=0,b=1)=>{ seed=(seed*1664525+1013904223)>>>0; return a+(b-a)*(seed/4294967296); }, pick=a=>a[rnd(0,a.length)|0];
    const g=new Geo(), gd=new Geo(), C=this.colliders, {col,solid,flat,block}=this.builder(g,gd,rnd);
    /* القرى والقواعد مناطق مستوية، والطرق تشق الممرات بين الجبال */
    const flats=[[0,0,62],[-245,0,80],[245,0,80],[-60,-265,58],[190,-285,45],[60,265,58],[-190,285,45],[215,215,62],[-150,0,30],[150,0,30],[-318,0,68],[318,0,68]];
    const roads=[[-420,0,420,0],[-330,-262,330,-262],[-330,262,330,262],[-150,-262,-150,262],[0,-262,0,262],[150,-262,150,262],[190,-262,190,-285],[-190,262,-190,285],[150,215,215,215]];
    const segD=(x,z,[ax,az,bx,bz])=>{ const dx=bx-ax, dz=bz-az, k=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz),0,1); return Math.hypot(x-ax-dx*k,z-az-dz*k); };
    const hash=(i,j)=>{ const s=Math.sin(i*127.1+j*311.7)*43758.5453; return s-Math.floor(s); };
    const noise=(x,z)=>{ const i=Math.floor(x), j=Math.floor(z), fx=x-i, fz=z-j, u=fx*fx*(3-2*fx), v=fz*fz*(3-2*fz); return lerp(lerp(hash(i,j),hash(i+1,j),u),lerp(hash(i,j+1),hash(i+1,j+1),u),v); };
    const smooth=(a,b,v)=>{ const k=clamp((v-a)/(b-a),0,1); return k*k*(3-2*k); };
    const S=8, n=H*2/S+1, hm=new Float32Array(n*n);
    for(let j=0;j<n;j++) for(let i=0;i<n;i++){ const x=i*S-H, z=j*S-H, nz=noise(x/55,z/55), n2=noise(x/21+9,z/21+3);
      const ridge=c=>Math.exp(-Math.pow((z-c-(noise(x/90,c)-0.5)*40)/42,2))*(18+26*noise(x/70+c,3.3));
      let h=Math.max(ridge(-135),ridge(135),smooth(H-120,H-20,Math.max(Math.abs(x),Math.abs(z)))*(34+30*nz))+Math.max(0,noise(x/48+31,z/48+17)-0.55)*26;
      h*=0.82+0.36*n2;
      for(const [fx,fz,r] of flats) h*=smooth(r,r+48,Math.hypot(x-fx,z-fz));
      for(const r of roads) h*=smooth(14,52,segD(x,z,r));
      hm[j*n+i]=h<0.25?0:h; }
    this.terr={s:S,n,h:hm};
    C.push({min:[-H-15,-2,-H-15],max:[H+15,0,H+15]});
    flat(0,0,2400,2400,[0.7,0.74,0.82],-0.08,3);
    /* الطرق */
    for(const [ax,az,bx,bz] of roads){ const dx=bx-ax, dz=bz-az, L=Math.hypot(dx,dz), m=Math.ceil(L/10), ux=dx/L, uz=dz/L, y=Math.abs(dz)>Math.abs(dx)?0.022:0.016;
      for(let i=0;i<m;i++){ const P=(t,o,yy)=>[ax+dx*t-uz*o,yy,az+dz*t+ux*o], a=i/m, b=(i+1)/m, strip=(o0,o1,yy,c,mm)=>g.quad([P(a,o0,yy),P(a,o1,yy),P(b,o1,yy),P(b,o0,yy)],c,mm);
        strip(-5,5,y,[0.36,0.39,0.44],7); for(const o of [-5.6,5.6]) strip(o-0.7,o+0.7,y+0.006,[0.86,0.89,0.95],3); if(i%2===0) strip(-0.12,0.12,y+0.012,[0.95,0.82,0.3],0); } }
    const clear=(x,z,r)=>!roads.some(q=>segD(x,z,q)<r+7)&&!C.some(b=>b.max[1]>0.3&&x+r>b.min[0]&&x-r<b.max[0]&&z+r>b.min[2]&&z-r<b.max[2]);
    /* بيت خشبي يمكن دخوله: جدران بباب وشبابيك مضيئة وسقف مائل مغطى بالثلج */
    const woods=[[0.5,0.33,0.2],[0.42,0.27,0.18],[0.62,0.45,0.3],[0.55,0.22,0.18],[0.3,0.36,0.42]], snow=[0.9,0.93,0.98];
    const cabin=(x,z,w,d,h)=>{ const c=pick(woods), T=0.4, face=z>0?-1:1;
      for(const s of [-1,1]){ solid(x+s*(w/2-T/2),0,z,T,h,d,c,5); }
      solid(x,0,z-face*(d/2-T/2),w-2*T,h,T,c,5);
      for(const s of [-1,1]) solid(x+s*(w/4+0.4),0,z+face*(d/2-T/2),w/2-0.8,h,T,c,5);
      solid(x,2.3,z+face*(d/2-T/2),1.6,h-2.3,T,c,5); solid(x,h,z,w+0.2,0.25,d+0.2,c.map(v=>v*0.7),5);
      g.prism([[z-d/2-0.6,h+0.22],[z,h+2.3],[z+d/2+0.6,h+0.22]],x-w/2-0.45,x+w/2+0.45,snow,3);
      gd.box(x+w*0.28,h+1.9,z-d*0.18,0.6,1.3,0.6,[0.35,0.28,0.26],2);
      for(const s of [-1,1]) for(const o of [-1,1]){ gd.box(x+s*(w/2+0.01),1.55,z+o*d*0.22,0.05,0.9,1,[1,0.82,0.45],1); gd.box(x+s*(w/2+0.02),1.55,z+o*d*0.22,0.05,0.08,1.1,c.map(v=>v*0.5),5); }
      flat(x,z,w-0.8,d-0.8,[0.45,0.32,0.22],0.04,5); };
    const village=(cx,cz,count,big)=>{ let made=0; for(let i=0;i<count*9&&made<count;i++){ const x=cx+rnd(-big,big), z=cz+rnd(-big,big), w=rnd(7,10), d=rnd(7,9); if(!clear(x,z,Math.max(w,d)*0.8)||this.zones.some(q=>Math.hypot(q.x-x,q.z-z)<14)) continue; cabin(x,z,w,d,rnd(2.8,3.4)); made++;
        if(rnd()<0.7){ const fx=x+w/2+1.2; for(let k=-2;k<=2;k++) gd.box(fx,0.5,z+k*1.2,0.14,1,0.14,[0.4,0.28,0.18],5); gd.box(fx,0.8,z,0.08,0.1,4.9,[0.4,0.28,0.18],5); } } };
    village(0,0,16,52); village(-60,-265,13,50); village(60,265,13,50); village(190,-285,7,38); village(-190,285,7,38);
    /* كنيسة القرية، مبنى البلدة، برج مراقبة */
    const landmark=(x,z)=>{ if(!clear(x,z,6)) return; block(x,z,9,13,7,[0.72,0.66,0.58],snow); solid(x,0,z-9,4.5,15,4.5,[0.66,0.6,0.54],2); g.lathe(x,0,z-9,[[15,3.4],[20,0.1]],[0.35,0.4,0.55],6,8,1,1,'y'); };
    landmark(30,30); landmark(-95,-236); landmark(30,296);
    for(const [x,z] of [[-30,-30],[95,-240],[-30,235]]) if(clear(x,z,7)) block(x,z,12,10,8,[0.55,0.62,0.7],snow);
    /* القاعدتان: حظيرة وسواتر وعلم */
    for(const [s,c] of [[-1,[0.85,0.16,0.14]],[1,[0.14,0.4,0.95]]]){
      for(const z of [-22,22]) solid(s*190,0,z,1,1.3,12,[0.66,0.58,0.45],3);
      block(s*232,s*44,16,11,6,[0.45,0.5,0.56],snow); block(s*232,-s*48,10,10,5,[0.5,0.45,0.4],snow);
      solid(s*224,0,0,0.3,9,0.3,[0.3,0.3,0.32],8); g.box(s*224+1.5,8,0,2.8,1.7,0.1,c);
      for(const z of [-14,14]) flat(s*165,z,14,0.4,c,0.05,1);
      for(let z=-56;z<=56;z+=16) flat(s*300,z,30,15,[0.4,0.43,0.48],0.03,4); }
    /* بحيرة متجمدة وكوخ صيد ورصيف */
    for(let i=0;i<36;i++){ const a=i/36*6.283, b=(i+1)/36*6.283, r=t=>48+6*Math.sin(t*3), P=t=>[215+Math.cos(t)*r(t),0.05,215+Math.sin(t)*r(t)]; g.tri([[215,0.05,215],P(b),P(a)],[0,1,0],[0.5,0.68,0.8],9); }
    cabin(215,150,7,7,3); for(let i=0;i<8;i++) solid(215,0,170+i*2.4,3,0.3,2.3,[0.45,0.32,0.22],5);
    /* صخور، ثم غابات صنوبر، وحطام وأكياس رمل في نقاط القتال */
    const place=(r,maxH)=>{ for(let i=0;i<8;i++){ const x=rnd(-H+8,H-8), z=rnd(-H+8,H-8), h=this.height(x,z); if(h<maxH&&(h>0.4||(clear(x,z,r)&&!flats.some(f=>Math.hypot(x-f[0],z-f[1])<f[2]*0.7)))&&!roads.some(q=>segD(x,z,q)<9)) return [x,h,z]; } return null; };
    for(let i=0;i<260;i++){ const p=place(3,60); if(!p) continue; const s=rnd(0.8,3.6); g.ball(p[0],p[1]+s*0.25,p[2],s,s*0.75,s*rnd(0.7,1.2),[0.36,0.39,0.45],3,7,4); g.ball(p[0],p[1]+s*0.72,p[2],s*0.7,s*0.32,s*0.7,snow,3,7,3); if(p[1]<0.3) col(p[0],0,p[2],s*1.3,s*0.9,s*1.3); }
    const pine=(x,y,z,k)=>{ g.cyl(x,y+0.9*k,z,0.2*k,1.8*k,[0.33,0.22,0.15],5,'y',5); const c=pick([[0.14,0.32,0.24],[0.18,0.38,0.27],[0.12,0.28,0.22]]);
      for(const [a,b,r] of [[1.1,3.3,1.9],[2.3,4.6,1.45],[3.5,5.9,1]]){ g.lathe(x,y,z,[[a*k,r*k],[b*k,0.04]],c,10,7,1,1,'y'); gd.lathe(x,y+0.04,z,[[lerp(a,b,0.45)*k,r*0.58*k],[b*k,0.05]],snow,3,7,1,1,'y'); }
      if(y<0.3) col(x,0,z,0.45*k,2.5,0.45*k); };
    for(let i=0;i<190;i++){ const p=place(2,44); if(!p) continue; for(let j=0;j<7;j++){ const x=p[0]+rnd(-13,13), z=p[2]+rnd(-13,13), h=this.height(x,z); if(Math.abs(x)<H-4&&Math.abs(z)<H-4&&!roads.some(q=>segD(x,z,q)<9)&&(h>0.4||clear(x,z,1.5))) pine(x,h,z,rnd(0.8,1.5)); } }
    for(const q of this.zones) for(const [dx,dz] of [[-7,4],[7,-4],[2,9]]) if(clear(q.x+dx,q.z+dz,1.6)){ solid(q.x+dx,0,q.z+dz,2.6,1.05,0.8,[0.6,0.54,0.42],3); gd.box(q.x+dx,1.14,q.z+dz,2.4,0.18,0.9,snow,3); }
    for(let i=0;i<40;i++){ const p=place(3,0.2); if(!p) continue; const c=pick([[0.3,0.2,0.14],[0.2,0.22,0.24],[0.45,0.1,0.08]]); solid(p[0],0.25,p[2],3.6,0.65,1.8,c,8); g.box(p[0]-0.2,1.15,p[2],1.7,0.55,1.7,c.map(v=>v*0.7),8); gd.box(p[0]-0.2,1.47,p[2],1.8,0.1,1.8,snow,3); for(const a of [-1.2,1.2]) for(const b of [-0.95,0.95]) gd.cyl(p[0]+a,0.3,p[2]+b,0.33,0.22,[0.06,0.06,0.06],0,'z',7); }
    for(let x=-390;x<=390;x+=30){ if(flats.some(f=>Math.hypot(x-f[0],9-f[1])<20)) continue; solid(x,0,9,0.28,6.5,0.28,[0.36,0.26,0.16],5); gd.box(x,6.2,9,0.14,0.12,2,[0.32,0.22,0.14],5); }
    this.snowWrecks(g,gd,(x,z)=>Math.min(...roads.map(q=>segD(x,z,q))));
    Bases.apply(this,g,gd);
    this.finish(g,gd);
    this.terrainMesh();
  },
  /* مجسم التضاريس: قطع كبيرة تبقى مرئية من بعيد */
  terrainMesh(){
    const {s,n,h}=this.terr, H=this.HALF, step=20;
    const V=(i,j)=>{ const y=h[j*n+i], at=(a,b)=>h[clamp(b,0,n-1)*n+clamp(a,0,n-1)], nm=norm([at(i-1,j)-at(i+1,j),2*s,at(i,j-1)-at(i,j+1)]);
      const rock=clamp((0.86-nm[1])*5,0,1), k=0.94+0.06*Math.sin(i*1.7+j*2.3), c=[lerp(0.76,0.38,rock)*k,lerp(0.8,0.4,rock)*k,lerp(0.88,0.46,rock)*k];
      return {p:[i*s-H,y>0?y:-0.02,j*s-H],n:nm,c}; };
    for(let cj=0;cj<n-1;cj+=step) for(let ci=0;ci<n-1;ci+=step){
      const g=new Geo(), min=[1e9,1e9,1e9], max=[-1e9,-1e9,-1e9];
      for(let j=cj;j<Math.min(n-1,cj+step);j++) for(let i=ci;i<Math.min(n-1,ci+step);i++){
        const a=V(i,j), b=V(i+1,j), c=V(i+1,j+1), d=V(i,j+1);
        for(const v of [a,c,b,a,d,c]){ g.v(v.p,v.n,v.c,3); for(let k=0;k<3;k++){ min[k]=Math.min(min[k],v.p[k]); max[k]=Math.max(max[k],v.p[k]); } } }
      this.chunks.unshift({data:new Float32Array(g.a),m:3,det:0,far:true,terr:true,min,max,mesh:null});
    }
  }
});
