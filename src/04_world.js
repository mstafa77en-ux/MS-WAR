/* ===================== 4. العالم: الخريطة والتصادم ===================== */
const World={
  colliders:[], dynamic:[], targets:[], chunks:[], boxes:[], surfaces:[], HALF:300,
  build(){
    const H=this.HALF=300; Object.assign(this,{name:'city',ncs:1.5,NH:150,tcs:3,view:220,fog:[0.68,0.76,0.86],fogK:1,
      zones:[{id:'A',x:-112,z:66},{id:'B',x:-66,z:-112},{id:'C',x:0,z:0},{id:'D',x:66,z:112},{id:'E',x:112,z:-66}],
      stations:[{x:-6,z:-6.5},{x:6,z:36}],
      spawns:{ red:[[-69,-3],[-69,0],[-69,3],[-66,-2],[-66,2],[-69,8],[-69,-8],[-72,4]], blue:[[69,-3],[69,0],[69,3],[66,-2],[66,2],[69,8],[69,-8],[72,-4]] }});
    const g=new Geo(), gd=new Geo(), C=this.colliders;
    const col=(x,y,z,sx,sy,sz)=>this.boxes.push([x,y,z,sx,sy,sz])&&C.push({min:[x-sx/2,y,z-sz/2],max:[x+sx/2,y+sy,z+sz/2]});
    /* كتلة صلبة: x,z المركز و y القاعدة */
    const solid=(x,y,z,sx,sy,sz,c,m=0)=>{ g.box(x,y+sy/2,z,sx,sy,sz,c,m,true); col(x,y,z,sx,sy,sz); };
    const flat=(x,z,sx,sz,c,y,m=3)=>(y<0.1&&m>1&&this.surfaces.push([x-sx/2,x+sx/2,z-sz/2,z+sz/2,y,m]),0)||g.quad([[x-sx/2,y,z+sz/2],[x+sx/2,y,z+sz/2],[x+sx/2,y,z-sz/2],[x-sx/2,y,z-sz/2]],c,m);
    /* الأرض مقسّمة لقطع حتى يبقى الحساب دقيقاً */
    for(let x=-H;x<H;x+=20) for(let z=-H;z<H;z+=20) flat(x+10,z+10,20,20,[0.55,0.53,0.47],0);
    C.push({min:[-H-15,-2,-H-15],max:[H+15,0,H+15]});
    /* الطرق والأرصفة والخطوط */
    for(let x=-76;x<76;x+=19) flat(x+9.5,0,19,8,[0.36,0.37,0.4],0.012,7); flat(0,-26,8,44,[0.36,0.37,0.4],0.013,7); flat(0,26,8,44,[0.36,0.37,0.4],0.013,7);
    for(const s of [-1,1]){ for(const h of [-26,26]){ flat(s*4.5,h,1,44,[0.7,0.69,0.66],0.02,4); flat(h,s*4.5,44,1,[0.7,0.69,0.66],0.02,4); } }
    for(let i=-44;i<=44;i+=6) if(Math.abs(i)>5){ flat(i,0,2.6,0.22,[0.95,0.82,0.3],0.03,0); flat(0,i,0.22,2.6,[0.95,0.82,0.3],0.03,0); }
    /* السور الخارجي */
    for(const s of [-1,1]) for(let i=-H+13;i<H;i+=26){ solid(i,0,s*(H+0.5),26,5,1,[0.62,0.45,0.36],2); solid(s*(H+0.5),0,i,1,5,26,[0.62,0.45,0.36],2);
      g.box(i,5.15,s*(H+0.5),26.2,0.3,1.4,[0.35,0.28,0.27]); g.box(s*(H+0.5),5.15,i,1.4,0.3,26.2,[0.35,0.28,0.27]); }
    /* مبنى مغلق بنوافذ وباب */
    const building=this.building=(x,z,w,d,h,c)=>{
      solid(x,0,z,w,h,d,c,2); g.box(x,h+0.2,z,w+0.6,0.4,d+0.6,[0.3,0.31,0.36]); g.box(x,h+0.7,z,w*0.35,0.6,d*0.35,[0.45,0.47,0.52]);
      for(let y=1.9;y<h-0.8;y+=2.5){
        for(let i=-w/2+1.6;i<=w/2-1.4;i+=2.6) for(const s of [-1,1]){ const f=z+s*d/2;
          gd.box(x+i,y,f,1.35,1.3,0.08,[0.88,0.86,0.8],4); g.box(x+i,y,f+s*0.045,1.1,1.05,0.04,[0.2,0.34,0.46],9); gd.box(x+i,y,f+s*0.075,0.06,1.05,0.02,[0.3,0.32,0.34],8); gd.box(x+i,y-0.72,f+s*0.12,1.5,0.12,0.24,[0.75,0.73,0.68],4); }
        for(let i=-d/2+1.6;i<=d/2-1.4;i+=2.6) for(const s of [-1,1]){ const f=x+s*w/2;
          gd.box(f,y,z+i,0.08,1.3,1.35,[0.88,0.86,0.8],4); g.box(f+s*0.045,y,z+i,0.04,1.05,1.1,[0.2,0.34,0.46],9); gd.box(f+s*0.075,y,z+i,0.02,1.05,0.06,[0.3,0.32,0.34],8); gd.box(f+s*0.12,y-0.72,z+i,0.24,0.12,1.5,[0.75,0.73,0.68],4); }
      }
      g.box(x,1.1,z+d/2+0.07,1.5,2.2,0.06,[0.28,0.2,0.16],5); gd.box(x,2.45,z+d/2+0.5,2.4,0.12,1,[0.6,0.16,0.12],6);
      for(const k of [-1,1]){ gd.cyl(x+k*(w/2-0.12),h/2,z+d/2+0.1,0.07,h,[0.35,0.37,0.4],8,'y',6); gd.box(x+k*w*0.28,h+0.75,z-d*0.3,1,0.55,0.8,[0.62,0.64,0.66],6); }
      gd.box(x,h+0.55,z+d/2,w+0.2,0.3,0.15,[0.4,0.36,0.34],4); gd.box(x,h+0.55,z-d/2,w+0.2,0.3,0.15,[0.4,0.36,0.34],4);
    };
    building(14,-14,11,10,9,[0.86,0.66,0.44]); building(31,-14,11,10,7,[0.55,0.66,0.72]);
    building(15,-35,13,11,6.5,[0.74,0.45,0.38]); building(36,-35,10,14,11,[0.8,0.76,0.66]);
    building(-38,36,10,10,8,[0.6,0.68,0.55]);
    /* المستودع المفتوح (شمال غرب) بمدخلين وممرات داخلية */
    const W=[0.52,0.6,0.68];
    solid(-32,0,-36,26,4.4,0.6,W,6); solid(-45,0,-23,0.6,4.4,26.6,W,6); solid(-19,0,-30,0.6,4.4,12,W,6); solid(-19,0,-14,0.6,4.4,8,W,6);
    solid(-39,0,-10,12,4.4,0.6,W,6); solid(-24,0,-10,10,4.4,0.6,W,6);
    solid(-35,0,-24,0.6,3,12,[0.66,0.55,0.45],2); solid(-27,0,-20,8,2.2,0.6,[0.66,0.55,0.45],2);
    for(const x of [-42,-32,-22]) g.box(x,4.55,-23,0.5,0.3,26.6,[0.32,0.34,0.4]);
    g.box(-19,3.9,-21,0.62,1,6,[0.95,0.7,0.2]); C.push({min:[-19.31,3.4,-24],max:[-18.69,4.4,-18]});
    /* صناديق: يمكن القفز فوقها */
    const crate=(x,z,s=1.1,y=0)=>{ solid(x,y,z,s,s,s,[0.82,0.6,0.34],5); const t=[0.48,0.31,0.14], o=s/2+0.012;
      for(const k of [-1,1]){ for(const j of [-1,1]){ g.box(x+k*o,y+s/2,z+j*s*0.41,0.03,s,s*0.12,t); g.box(x+j*s*0.41,y+s/2,z+k*o,s*0.12,s,0.03,t);
        g.box(x+k*o,y+s/2+j*s*0.41,z,0.035,s*0.12,s,t); g.box(x,y+s/2+j*s*0.41,z+k*o,s,s*0.12,0.035,t); } } };
    [[-40,-31],[-38.9,-31],[-40,-29.9],[-23,-32],[-30,-14],[-28.8,-14],[-42,-15],[9,12],[10.2,12],[9,13.2],[22,9],[36,14],[37.2,14],[20,30],[-8,-10],[8,-44],[24,-24],[42,20]].forEach(p=>crate(...p));
    crate(-39.5,-30.5,1,1.1); crate(9.4,12.4,1,1.1); crate(-29.4,-14,1,1.1); crate(36.6,14,1,1.1);
    /* منصة المراقبة (جنوب شرق) مع درج */
    const D=[0.6,0.62,0.66];
    solid(30,0,32,14,2.4,12,D,4);
    for(let i=0;i<7;i++) solid(22.75-i*0.7,0,32,0.7,2.4-(i+1)*0.3,4,[0.72,0.72,0.74],0);
    solid(36.8,2.4,32,0.4,1,12,[0.95,0.7,0.2]); solid(30,2.4,37.8,13.2,1,0.4,[0.95,0.7,0.2]); solid(33,2.4,26.3,7,1,0.4,[0.95,0.7,0.2]);
    crate(33,34,1.1,2.4);
    /* حواجز خرسانية وأكياس */
    const barrier=(x,z,alongX=true)=>{ const sx=alongX?3:0.7, sz=alongX?0.7:3; solid(x,0,z,sx,1.05,sz,[0.78,0.77,0.72],3); g.box(x,1.08,z,sx+0.05,0.12,sz+0.05,[0.9,0.35,0.22]); };
    [[-12,9],[-7,14],[-16,20],[-28,9],[12,6.5],[-12,-7],[18,20],[14,42]].forEach(p=>barrier(...p));
    [[-10,28],[-20,32],[-30,28],[10,-24],[24,-4.8],[40,7]].forEach(p=>barrier(p[0],p[1],false));
    /* جدران ميدان الرماية */
    for(const x of [-34,-25,-16]) solid(x,0,31,0.5,1.4,12,[0.7,0.52,0.4],2);
    solid(-25,0,43,28,3.2,0.7,[0.56,0.42,0.34],2);
    /* نصب مركزي مضيء */
    solid(8,0,8,2.2,0.8,2.2,[0.62,0.64,0.7],4); solid(8,0.8,8,0.9,4.2,0.9,[0.35,0.38,0.46],4);
    for(const y of [1.6,2.8,4]) g.box(8,y,8,1,0.12,1,[0.25,0.9,1],1);
    g.box(8,5.3,8,0.6,0.6,0.6,[0.4,0.95,1],1);
    /* أشجار وأعمدة إنارة */
    for(const [x,z] of [[-7,-34],[-9,-44],[7,22],[7,34],[-8,40],[44,-5.5],[-42,6],[-42,16],[43,42],[26,44]]){
      solid(x,0,z,0.5,2,0.5,[0.42,0.28,0.18]); g.box(x,2.5,z,2.2,1.3,2.2,[0.27,0.52,0.29]); g.box(x,3.5,z,1.5,0.9,1.5,[0.34,0.62,0.32]); g.box(x,4.2,z,0.8,0.6,0.8,[0.42,0.7,0.36]); }
    for(const x of [-38,-22,-9,20,38]){ solid(x,0,-5.3,0.22,4.6,0.22,[0.22,0.24,0.3]); g.box(x,4.65,-4.7,0.3,0.16,1.4,[0.22,0.24,0.3]); g.box(x,4.54,-4.2,0.28,0.08,0.4,[1,0.92,0.6],1); }
    this.decor(g,solid,flat);
    this.districts(g,gd,solid,flat,building,crate,barrier);
    this.outer(g,gd);
    this.cityWrecks(g,gd);
    Bases.apply(this,g,gd);
    this.finish(g,gd);


    /* الأهداف التدريبية: الموضع، ثم اتجاه الوجه بالراديان حول y (صفر = نحو الجنوب +z) */
    const T=(x,y,z,yaw=0)=>this.targets.push({x,y,z,yaw,down:0,flash:0,nx:Math.sin(yaw),nz:Math.cos(yaw),r:0.68});
    T(-2,1.5,6); T(3,1.5,-14); T(-29.5,1.5,39); T(-20.5,1.5,39); T(-38,1.5,39); T(-12,1.5,39);
    for(const [x,z,ax,az,sp] of [[-2,-20,4,0,1.1],[-25,37,6,0,0.8],[20,6,5,0,1.5],[0,40,4,0,1.8]]) this.targets.push({x,y:1.5,z,yaw:0,down:0,flash:0,nx:0,nz:1,r:0.68,move:{x,z,ax,az,sp}});
    T(-40,1.5,-21,Math.PI/2); T(-26,1.5,-31); T(22.5,1.5,-30); T(30,4,35); T(-15,1.5,-40); T(44,1.5,10,-Math.PI/2); T(0,2,-44);
  },
  grid:null,
  buildGrid(){ const n=this.GN=Math.ceil((this.HALF+14)*2/12), g=this.grid=Array.from({length:n*n},()=>[]);
    for(const b of this.colliders){ if(b.max[1]<=0) continue; const [a,c,d,e]=this.cells(b.min[0],b.min[2],b.max[0],b.max[2]); for(let j=d;j<=e;j++) for(let i=a;i<=c;i++) g[j*n+i].push(b); } },
  cells(x0,z0,x1,z1){ const o=this.HALF+14, f=v=>clamp(Math.floor((v+o)/12),0,this.GN-1); return [f(x0),f(x1),f(z0),f(z1)]; },
  hitsBox(x0,y0,z0,x1,y1,z1,skip){
    const test=b=>x0<b.max[0]&&x1>b.min[0]&&y0<b.max[1]&&y1>b.min[1]&&z0<b.max[2]&&z1>b.min[2];
    if(y0<0) return this.colliders.find(b=>b.max[1]===0&&test(b))||null;
    const [a,c,d,e]=this.cells(x0,z0,x1,z1);
    for(let j=d;j<=e;j++) for(let i=a;i<=c;i++) for(const b of this.grid[j*this.GN+i]) if(test(b)) return b;
    for(const b of this.dynamic) if(b.owner!==skip&&test(b)) return b;
    return null;
  },
  /* شعاع ضد الجدران والأهداف؛ يعيد أقرب إصابة */
  ray(o,d,max){
    let best=max, target=null, normal=null;
    const test=b=>{
      let t0=0,t1=best,axis=1;
      for(let i=0;i<3;i++){
        if(Math.abs(d[i])<1e-8){ if(o[i]<b.min[i]||o[i]>b.max[i]) return; continue; }
        let a=(b.min[i]-o[i])/d[i], c=(b.max[i]-o[i])/d[i]; if(a>c){const s=a;a=c;c=s;}
        if(a>t0){t0=a;axis=i;} if(c<t1)t1=c; if(t0>t1) return;
      }
      if(t0<best){ best=t0; normal=[0,0,0]; normal[axis]=d[axis]>0?-1:1; }
    };
    /* الأرض */
    if(d[1]<-1e-8){ const k=Math.max(0,-o[1]/d[1]); if(k<best){ best=k; normal=[0,1,0]; } }
    /* نمر فقط على خلايا الشبكة التي يقطعها الشعاع */
    const n=this.GN, G=12, off=this.HALF+14, sx=d[0]>0?1:-1, sz=d[2]>0?1:-1, dx=Math.abs(d[0])<1e-8?1e30:G/Math.abs(d[0]), dz=Math.abs(d[2])<1e-8?1e30:G/Math.abs(d[2]);
    let cx=Math.floor((o[0]+off)/G), cz=Math.floor((o[2]+off)/G);
    let mx=dx>=1e30?1e30:((cx+(sx>0?1:0))*G-off-o[0])/d[0], mz=dz>=1e30?1e30:((cz+(sz>0?1:0))*G-off-o[2])/d[2];
    for(let k=0;k<400;k++){
      const cell=this.grid[clamp(cz,0,n-1)*n+clamp(cx,0,n-1)]; for(let i=0;i<cell.length;i++) test(cell[i]);
      const next=Math.min(mx,mz); if(next>best) break;
      if(mx<mz){ cx+=sx; mx+=dx; } else { cz+=sz; mz+=dz; }
    }
    if(this.terr){ const k=this.rayTerrain(o,d,best); if(k!==null&&k<best){ best=k; normal=this.normalAt(o[0]+d[0]*k,o[2]+d[2]*k); } }
    for(const t of this.targets){
      if(t.down>0) continue;
      const den=d[0]*t.nx+d[2]*t.nz; if(Math.abs(den)<1e-5) continue;
      const k=((t.x-o[0])*t.nx+(t.z-o[2])*t.nz)/den; if(k<0||k>=best) continue;
      const px=o[0]+d[0]*k-t.x, py=o[1]+d[1]*k-t.y, pz=o[2]+d[2]*k-t.z;
      if(px*px+py*py+pz*pz<t.r*t.r){ best=k; target=t; normal=[t.nx,0,t.nz]; }
    }
    return normal?{t:best,point:[o[0]+d[0]*best,o[1]+d[1]*best,o[2]+d[2]*best],target,normal}:null;
  }
};

