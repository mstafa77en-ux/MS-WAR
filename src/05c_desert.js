/* ===================== إدارة الخرائط + خريطة الصحراء ===================== */
Object.assign(World,{
  name:'city', ncs:1, NH:80, tcs:2, view:0, fog:[0.68,0.76,0.86], cache:{},
  STATE:['name','colliders','chunks','boxes','surfaces','targets','stations','spawns','grid','GN','lightmap','smap','nav','HALF','ncs','NH','tcs','view','fog','veh','zones','tnav'],
  /* تبديل الخريطة: كل خريطة تُبنى مرة واحدة ثم تبقى محفوظة */
  load(name){
    if(this.name===name) return;
    const keep={}; for(const k of this.STATE) keep[k]=this[k]; keep.tnav=Vehicles.tnav; this.cache[this.name]=keep;
    const c=this.cache[name];
    if(c){ for(const k of this.STATE) this[k]=c[k]; Vehicles.tnav=c.tnav; gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D,this.lightmap); gl.activeTexture(gl.TEXTURE0); return; }
    this.name=name; this.smap=null; this.colliders=[]; this.chunks=[]; this.boxes=[]; this.surfaces=[]; this.targets=[]; this.dynamic=[];
    this.buildDesert(); Vehicles.buildTankNav();
  },
  buildDesert(){
    const H=this.HALF=230; Object.assign(this,{ncs:2,NH:226,tcs:4,view:230,fog:[0.85,0.74,0.56],stations:[],
      zones:[{id:'A',x:-105,z:62},{id:'B',x:-55,z:-85},{id:'C',x:0,z:0},{id:'D',x:55,z:85},{id:'E',x:105,z:-62}],
      spawns:{ red:[], blue:[] },
      /* مواقع المركبات (x للأحمر سالبة، وتنعكس للأزرق): دبابتان آليتان ثم الفارغة، وكذلك الطائرات */
      veh:{ tank:[[-200,62],[-200,-66],[-178,20]], jet:[[-214,44],[-214,18],[-196,-30]] } });
    for(const s of [-1,1]) for(const z of [-6,-3,0,3,6,9,-9,12]) this.spawns[s<0?'red':'blue'].push([s*170+(z%2)*2,z]);
    let seed=20261226; const rnd=(a=0,b=1)=>{ seed=(seed*1664525+1013904223)>>>0; return a+(b-a)*(seed/4294967296); }, pick=a=>a[rnd(0,a.length)|0];
    const g=new Geo(), gd=new Geo(), C=this.colliders;
    const col=(x,y,z,sx,sy,sz)=>{ this.boxes.push([x,y,z,sx,sy,sz]); C.push({min:[x-sx/2,y,z-sz/2],max:[x+sx/2,y+sy,z+sz/2]}); };
    const solid=(x,y,z,sx,sy,sz,c,m=0)=>{ g.box(x,y+sy/2,z,sx,sy,sz,c,m,true); col(x,y,z,sx,sy,sz); };
    const flat=(x,z,sx,sz,c,y,m=3)=>g.quad([[x-sx/2,y,z+sz/2],[x+sx/2,y,z+sz/2],[x+sx/2,y,z-sz/2],[x-sx/2,y,z-sz/2]],c,m);
    const sand=[0.76,0.62,0.42], tint=k=>sand.map(v=>v*k);
    /* الأرض: قطع رمل بدرجات متفاوتة */
    for(let x=-H;x<H;x+=20) for(let z=-H;z<H;z+=20) flat(x+10,z+10,20,20,tint(rnd(0.93,1.05)),0);
    flat(0,0,1500,1500,tint(0.9),-0.06);
    C.push({min:[-H-15,-2,-H-15],max:[H+15,0,H+15]});
    /* بقع أرض متشققة وحصى وآثار */
    for(let i=0;i<520;i++){ const x=rnd(-H,H), z=rnd(-H,H); flat(x,z,rnd(2,7),rnd(2,7),tint(rnd(0.82,0.9)),0.004+(i%7)*0.0005,3); }
    for(let i=0;i<1700;i++){ const x=rnd(-H,H), z=rnd(-H,H), s=rnd(0.08,0.32); gd.box(0,0,0,s*1.4,s*0.7,s,tint(rnd(0.55,0.85)),3,false,M.chain(M.t(x,s*0.2,z),M.ry(rnd(0,6)),M.rz(rnd(-0.4,0.4)))); }
    /* شوارع ترابية تربط المناطق والقاعدتين مع أخاديد الإطارات */
    const road=(x0,z0,x1,z1,w=11)=>{ const dx=x1-x0, dz=z1-z0, L=Math.hypot(dx,dz), n=Math.ceil(L/9), ux=dx/L, uz=dz/L, px=-uz, pz=ux;
      for(let i=0;i<n;i++){ const a=i/n, b=(i+1)/n, P=(t,o,y)=>[x0+dx*t+px*o,y,z0+dz*t+pz*o];
        const strip=(o0,o1,y,c)=>g.quad([P(a,o0,y),P(a,o1,y),P(b,o1,y),P(b,o0,y)],c,3);
        strip(-w/2,w/2,0.012,[0.58,0.45,0.3]); for(const o of [-2.2,2.2]) strip(o-0.35,o+0.35,0.02,[0.46,0.35,0.23]); } };
    const Z=this.zones;
    road(-200,0,-105,62); road(-200,0,-55,-85); road(-200,0,0,0,13); road(0,0,200,0,13); road(55,85,200,0); road(105,-62,200,0);
    for(const [a,b] of [[0,3],[3,4],[4,1],[1,0],[0,2],[2,4],[1,2],[2,3]]) road(Z[a].x,Z[a].z,Z[b].x,Z[b].z,8);

    /* ---------- أنقاض مبانٍ قابلة للدخول ---------- */
    const walls=[[0.80,0.66,0.47],[0.72,0.57,0.40],[0.84,0.74,0.58],[0.66,0.55,0.44],[0.76,0.60,0.46]];
    const rubble=(x,z,r,n,c)=>{ for(let i=0;i<n;i++){ const a=rnd(0,6.28), d=rnd(0,r), s=rnd(0.15,0.75); gd.box(0,0,0,s*rnd(1,1.8),s*0.55,s,c.map(v=>v*rnd(0.7,1)),pick([2,4,3]),false,M.chain(M.t(x+Math.cos(a)*d,s*0.2,z+Math.sin(a)*d),M.ry(rnd(0,6)),M.rx(rnd(-0.5,0.5)),M.rz(rnd(-0.5,0.5)))); } };
    const ruin=(x,z,w,d,h,stairs)=>{
      const c=pick(walls), m=rnd()<0.55?2:4, T=0.45, inner=c.map(v=>v*0.8);
      (this.ruins||(this.ruins=[])).push({x,z,w,d,h,stairs:!!stairs});
      flat(x,z,w,d,[0.5,0.44,0.36],0.035,4);
      for(const [ax,side] of [[0,-1],[0,1],[1,-1],[1,1]]){
        const L=ax?d:w, off=side*((ax?w:d)/2-T/2), door=rnd()<0.8||(!ax&&side>0);
        const put=(u,len,y,hh)=>{ const px=ax?x+off:x+u, pz=ax?z+u:z+off; solid(px,y,pz,ax?T:len,hh,ax?len:T,c,m); };
        const n=Math.max(2,Math.round((L-(door?3.2:0))/2/1.8)), seg=(L-(door?3.2:0))/(door?2*n:n);
        const starts=[]; if(door) for(const s of [-1,1]) for(let i=0;i<n;i++) starts.push(s*(1.6+seg*(i+0.5))); else for(let i=0;i<n;i++) starts.push(-L/2+seg*(i+0.5));
        for(const u of starts){
          const q=rnd();
          if(q<0.09&&!stairs){ put(u,seg,0,rnd(0.25,0.4)); const px=ax?x+off:x+u, pz=ax?z+u:z+off; rubble(px,pz,1.4,6,c); continue; } /* جدار متفلش */
          const top=q<0.4?h*rnd(0.45,0.85):h;
          if(q>0.62&&top>2.6){ put(u,seg,0,1.0); put(u,seg,2.25,top-2.25); const px=ax?x+off:x+u, pz=ax?z+u:z+off; gd.box(px,1.04,pz,ax?T+0.14:seg+0.05,0.09,ax?seg+0.05:T+0.14,inner,4); } /* نافذة */
          else put(u,seg,0,Math.max(1.2,top));
          if(top<h){ const px=ax?x+off:x+u, pz=ax?z+u:z+off; for(let k=0;k<3;k++){ const s=rnd(0.2,0.5); gd.box(px+(ax?0:rnd(-seg/2,seg/2)),Math.max(1.2,top)+s*0.3,pz+(ax?rnd(-seg/2,seg/2):0),ax?T:s,s*0.7,ax?s:T,c,m); } }
        }
        if(door&&h>2.9){ put(0,3.2,2.65,0.45); }
        /* حديد تسليح بارز */
        for(let k=0;k<2;k++){ const u=rnd(-L/2,L/2), px=ax?x+off:x+u, pz=ax?z+u:z+off; if(!door||Math.abs(u)>1.8) gd.box(0,0,0,0.04,rnd(0.5,1.1),0.04,[0.28,0.18,0.14],8,false,M.chain(M.t(px,h+0.2,pz),M.rz(rnd(-0.7,0.7)),M.rx(rnd(-0.7,0.7)))); }
      }
      if(stairs){ /* درج داخلي إلى سطح نصف منهار */
        for(let i=0;i<11;i++) solid(x-w/2+0.45+1.3/2,0,z+d/2-1.75-i*0.5,1.3,(i+1)*0.32,0.5,inner,4);
        solid(x+0.65,h-0.1,z,w-2.2,0.25,d-0.9,inner,4); solid(x-w/2+1.5,h-0.1,z-d/2+1.0,2.1,0.25,1.1,inner,4);
        for(const s of [-1,1]) solid(x+0.9,h+0.15,z+s*(d/2-0.55),w-2.7,0.8,0.3,c,m);
      } else if(rnd()<0.6){ const half=rnd()<0.5?-1:1; solid(x+half*w/4,h-0.15,z,w/2,0.22,d-0.6,inner,4);
        g.box(0,0,0,w*0.4,0.18,d*0.45,inner,4,false,M.chain(M.t(x-half*w*0.2,0.9,z-d*0.18),M.rz(half*0.55))); }
      rubble(x+rnd(-w/3,w/3),z+rnd(-d/3,d/3),1.3,10,c); rubble(x+pick([-1,1])*(w/2+1),z+rnd(-d/2,d/2),2,14,c);
    };
    /* أحياء حول كل منطقة */
    for(const q of Z){
      flat(q.x,q.z,24,24,[0.6,0.5,0.36],0.03,3);
      [[-23,-17],[22,-19],[-21,19],[23,17],[0,-31],[2,32]].forEach(([dx,dz],i)=>{ const x=q.x+dx+rnd(-2,2), z=q.z+dz+rnd(-2,2); ruin(x,z,rnd(10,13),rnd(9,12),i%3===0?3.5:rnd(3.2,5.2),i%3===0); });
      /* ساتر داخل الدائرة وحولها */
      for(const [dx,dz] of [[-6,3],[6,-3]]){ solid(q.x+dx,0,q.z+dz,2.6,1.05,0.8,[0.68,0.58,0.4],3); gd.box(q.x+dx,1.14,q.z+dz,2.2,0.18,0.62,[0.6,0.51,0.35],3); }
      for(const [dx,dz] of [[-13,0],[13,2],[0,-13]]){ const x=q.x+dx, z=q.z+dz, hh=rnd(1.6,4); solid(x,0,z,0.8,hh,0.8,walls[3],4); rubble(x,z,2,8,walls[3]); }
    }
    /* بيوت متفرقة على الطرق وقرب القاعدتين */
    for(const [x,z] of [[-150,35],[-150,-40],[-125,-10],[-80,25],[-78,-35],[-28,45],[-30,-42],[28,42],[30,-45],[78,35],[80,-25],[125,10],[150,-35],[150,40],[0,135],[0,-135],[-110,-140],[110,140],[-30,150],[30,-150]])
      ruin(x+rnd(-3,3),z+rnd(-3,3),rnd(8,11),rnd(8,10),rnd(3,4.6),false);

    /* ---------- تلال رملية يمكن صعودها ---------- */
    const busy=(x,z,r)=>Z.some(q=>Math.hypot(q.x-x,q.z-z)<44+r)||(Math.abs(x)>145&&Math.abs(z)<85)||Math.abs(z)<9+r||C.some(b=>b.max[1]>0.5&&x+r>b.min[0]&&x-r<b.max[0]&&z+r>b.min[2]&&z-r<b.max[2]);
    let made=0; for(let i=0;i<900&&made<46;i++){
      const r=rnd(8,19), x=rnd(-H+r,H-r), z=rnd(-H+r,H-r), h=Math.min(3.6,r*rnd(0.14,0.24)); if(busy(x,z,r*0.8)) continue; made++;
      const N=8, S=18, k=rnd(0.93,1.04), sq=rnd(0.75,1.25), P=(i,j)=>{ const d=i/N, a=j/S*6.283, wob=1+0.12*Math.sin(a*3+x); return [x+Math.cos(a)*d*r*wob, h*Math.pow(Math.cos(d*1.5708),2)+0.01, z+Math.sin(a)*d*r*sq*wob]; };
      for(let a=0;a<N;a++) for(let j=0;j<S;j++){ const A=P(a,j), B=P(a,j+1), D=P(a+1,j), E=P(a+1,j+1), col2=tint(k*(1.02-a*0.008));
        for(const t of [[A,B,E],[A,E,D]]){ const u=[0,1,2].map(q=>t[1][q]-t[0][q]), v=[0,1,2].map(q=>t[2][q]-t[0][q]); let n=norm([u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]); if(n[1]<0) n=n.map(q=>-q); if(a>0||t[1]!==B) g.tri(t,n,col2,3); } }
      for(let y=0.34;y<h;y+=0.34){ const d=Math.acos(Math.sqrt(y/h))/1.5708, s=d*r*Math.min(1,sq)*1.45; if(s>0.8) C.push({min:[x-s/2,y-0.34,z-s/2],max:[x+s/2,y,z+s/2]}); }
    }
    /* ---------- حطام: سيارات محروقة، براميل، أعمدة، نخيل، صخور ---------- */
    const open=(x,z,r)=>!Z.some(q=>Math.hypot(q.x-x,q.z-z)<11)&&!(Math.abs(x)>150&&Math.abs(z)<80)&&!this.colliders.some(b=>b.max[1]>0&&x+r>b.min[0]&&x-r<b.max[0]&&z+r>b.min[2]&&z-r<b.max[2]);
    const scatter=(n,r,fn)=>{ for(let i=0,k=0;i<n*8&&k<n;i++){ const x=rnd(-H+5,H-5), z=rnd(-H+5,H-5); if(open(x,z,r)){ fn(x,z); k++; } } };
    scatter(26,3,(x,z)=>{ const c=pick([[0.3,0.2,0.14],[0.2,0.19,0.18],[0.42,0.3,0.2]]); solid(x,0.25,z,3.6,0.65,1.8,c,8); g.box(x-0.2,1.15,z,1.7,0.55,1.7,c.map(v=>v*0.7),8); for(const a of [-1.2,1.2]) for(const b of [-0.95,0.95]) gd.cyl(x+a,0.3,z+b,0.33,0.22,[0.06,0.06,0.06],0,'z',8); rubble(x,z,2.4,4,c); });
    scatter(70,1,(x,z)=>{ const c=pick([[0.45,0.22,0.14],[0.3,0.34,0.24],[0.5,0.42,0.2]]); g.cyl(x,0.55,z,0.4,1.1,c,6,'y',10); col(x,0,z,0.7,1.05,0.7); });
    scatter(60,2,(x,z)=>{ const s=rnd(0.7,2.4), c=tint(rnd(0.55,0.72)); g.ball(x,s*0.3,z,s,s*0.7,s*rnd(0.7,1.2),c,3,8,5); col(x,0,z,s*1.3,s*0.75,s*1.3); });
    scatter(55,1.5,(x,z)=>{ const hh=rnd(4,7), lean=rnd(-0.12,0.12), dead=rnd()<0.3; for(let i=0;i<5;i++) g.cyl(x+lean*i*hh/5,(i+0.5)*hh/5,z,0.24-i*0.02,hh/5+0.05,[0.48,0.34,0.2],5,'y',7); col(x,0,z,0.5,2.5,0.5);
      const tx=x+lean*5*hh/5; if(!dead) for(let i=0;i<7;i++){ const a=i*0.9; g.box(0,0,0,2.4,0.05,0.55,[0.36,0.5,0.22],10,false,M.chain(M.t(tx+Math.cos(a)*1.1,hh-0.15,z+Math.sin(a)*1.1),M.ry(-a),M.rz(-0.35))); } });
    for(let x=-150;x<=150;x+=26){ if(Math.abs(x)<14) continue; const fallen=rnd()<0.3, z=9;
      if(fallen){ g.box(x,0.18,z+1.5,6,0.26,0.26,[0.32,0.22,0.14],5); } else { solid(x,0,z,0.3,6.5,0.3,[0.36,0.26,0.16],5); gd.box(x,6.2,z,0.14,0.12,2,[0.32,0.22,0.14],5); } }
    /* ---------- القاعدتان ---------- */
    for(const [s,c] of [[-1,[0.85,0.16,0.14]],[1,[0.14,0.4,0.95]]]){
      for(const z of [-16,16]){ solid(s*170,0,z,14,1.3,1,[0.68,0.58,0.4],3); }
      solid(s*183,0,0,1,3,26,walls[2],4); g.box(s*182.4,3.9,0,0.14,1.8,3.2,c); solid(s*182.4,3,0,0.2,2.4,0.2,[0.3,0.3,0.32],8);
      for(let z=-48;z<60;z+=16) flat(s*206,z,20,15,[0.55,0.47,0.34],0.022,4);
      for(const z of [-13,13]){ flat(s*170,z,12,0.35,c,0.05,1); }
    }
    /* ---------- حدود الخريطة: جرف صخري، وجبال بعيدة ---------- */
    for(const s of [-1,1]) for(let i=-H+12;i<H;i+=23){ const h1=rnd(5,8), h2=rnd(5,8); solid(i,0,s*(H+3),23.2,h1,6,tint(rnd(0.6,0.72)),3); solid(s*(H+3),0,i,6,h2,23.2,tint(rnd(0.6,0.72)),3);
      g.box(i,h1+0.6,s*(H+4),15,1.4,4,tint(0.64),3); g.box(s*(H+4),h2+0.6,i,4,1.4,15,tint(0.64),3); }
    for(let i=0;i<60;i++){ const a=i/60*6.283, r=rnd(330,420), hh=rnd(18,48); g.lathe(Math.cos(a)*r,0,Math.sin(a)*r,[[0,rnd(30,55)],[hh*0.6,rnd(18,28)],[hh,rnd(8,15)],[hh+0.1,0.1]],[0.64,0.46,0.34],3,9,1,1,'y'); }
    this.finish(g,gd);
  }
});
