/* ===================== المركبات: دبابات وطائرات يقودها اللاعب أو الذكاء الآلي ===================== */
/* المقدمة دائماً باتجاه -z في المجسم */
const Vehicles={
  tanks:[], jets:[], all:[], parts:{}, time:0, dust:0,
  build(){
    this.parts={}; const soft=this.soft=softQuad();
    const track=[0.09,0.09,0.1], rubber=[0.06,0.06,0.07], steel=[0.34,0.35,0.37];
    /* مسار الجنزير: مقطع بيضوي طويل، نقطة وزاوية عند المسافة s */
    const zf=-2.75, zb=2.75, yc=0.62, r=0.56, L=zb-zf, per=2*L+2*Math.PI*r;
    const at=s=>{ s=((s%per)+per)%per;
      if(s<L) return [zf+s,yc+r,0];
      if(s<L+Math.PI*r){ const a=(s-L)/r; return [zb+Math.sin(a)*r,yc+Math.cos(a)*r,a]; }
      if(s<2*L+Math.PI*r) return [zb-(s-L-Math.PI*r),yc-r,Math.PI];
      const a=Math.PI+(s-2*L-Math.PI*r)/r; return [zf+Math.sin(a)*r,yc+Math.cos(a)*r,a]; };
    const N=40, pitch=per/N;
    /* أربع لقطات لدوران الجنازير والعجلات */
    this.tracks=[0,1,2,3].map(f=>{ const g=new Geo();
      for(const side of [-1,1]){ const x=side*1.45;
        for(let i=0;i<N;i++){ const [z,y,a]=at((i+f/4)*pitch), xf=M.chain(M.t(x,y,z),M.rx(a));
          g.box(0,0,0,0.62,0.07,pitch*0.82,track,8,false,xf); g.box(0,0.05,0,0.66,0.035,pitch*0.3,steel,8,false,xf); }
        const wheel=(z,y,rad)=>{ g.cyl(x,y,z,rad,0.42,rubber,0,'x',14); g.cyl(x+side*0.02,y,z,rad*0.74,0.44,steel,8,'x',14); g.cyl(x+side*0.04,y,z,rad*0.2,0.48,track,8,'x',8);
          for(let k=0;k<6;k++){ const a=k*1.047+f*pitch/4/rad; g.cyl(x+side*0.235,y+Math.cos(a)*rad*0.46,z+Math.sin(a)*rad*0.46,rad*0.1,0.03,rubber,0,'x',6); } };
        for(let i=0;i<5;i++) wheel(-1.9+i*0.95,0.54,0.44);
        wheel(zf,yc,0.44); wheel(zb,yc,0.44); }
      return g.mesh(); });
    const star=(g,team,xf)=>{ if(team==='red') g.box(0,0,0,0.04,0.46,0.46,[1,1,1],1,false,M.mul(xf,M.rx(Math.PI/4))); else for(const y of [-0.13,0.13]) g.box(0,y,0,0.04,0.14,0.56,[1,1,1],1,false,xf); };
    for(const team of ['red','blue']){
      const body=team==='red'?[0.42,0.25,0.18]:[0.2,0.29,0.36], dark=body.map(v=>v*0.62), c=TEAMS[team].c;
      let g=new Geo(), d=new Geo();
      /* الهيكل: مقدمة مائلة وأكتاف فوق الجنازير */
      g.prism([[-3.35,1.05],[-2.5,0.55],[2.7,0.55],[3.15,0.95],[3.05,1.55],[-2.3,1.62]],-1.1,1.1,body,8,null,0.08);
      for(const s of [-1,1]){ g.prism([[-3.45,1.2],[-3.0,1.36],[3.2,1.36],[3.35,1.18],[3.2,1.46],[-2.95,1.48]],s*1.45-0.4,s*1.45+0.4,dark,8,null,0.03);
        for(let i=0;i<5;i++){ g.prism([[-2.7+i*1.1,0.86],[-1.67+i*1.1,0.86],[-1.67+i*1.1,1.34],[-2.7+i*1.1,1.34]],s*1.8-0.035,s*1.8+0.035,body,8,null,0.02); d.cyl(s*1.84,1.22,-2.6+i*1.1,0.03,0.04,steel,8,'x',6); d.cyl(s*1.84,1.22,-1.77+i*1.1,0.03,0.04,steel,8,'x',6); }
        g.box(s*1.845,1.12,0.55,0.02,0.1,2.4,c,8);
        d.box(s*0.82,1.5,-2.72,0.3,0.18,0.14,dark,8); d.box(s*0.82,1.5,-2.8,0.2,0.12,0.02,[1,0.95,0.75],1); d.box(s*1.45,1.6,1.9,0.62,0.26,1.2,dark,8); d.cyl(s*0.62,1.28,3.2,0.14,0.4,track,8,'z',10); }
      for(let i=0;i<7;i++) d.box(0,1.64,1.45+i*0.2,1.7,0.04,0.09,track,8);
      d.cyl(-0.55,1.63,-1.75,0.36,0.08,dark,8,'y',14); d.cyl(0,1.52,2.95,0.09,2.1,[0.3,0.2,0.12],5,'x',8); d.box(0.7,1.66,-1.0,0.12,0.06,2.0,steel,8);
      const hull=g.mesh(), hullD=d.mesh();
      g=new Geo(); d=new Geo();
      /* البرج والمدفع */
      g.cyl(0,0,0.1,1.15,0.16,track,8,'y',18);
      g.prism([[-1.75,0.18],[-1.15,0.72],[1.25,0.82],[1.95,0.62],[1.9,0.14],[-1.35,0.05]],-1.12,1.12,body,8,null,0.22);
      g.prism([[-2.0,0.16],[-1.8,0.62],[-1.3,0.66],[-1.2,0.14]],-0.52,0.52,dark,8,null,0.1);
      g.lathe(0,0.4,0,[[-5.3,0.11],[-3.9,0.115],[-3.82,0.17],[-3.2,0.17],[-3.12,0.125],[-1.9,0.15]],dark,8,14);
      g.lathe(0,0.4,0,[[-5.75,0.13],[-5.7,0.18],[-5.35,0.18],[-5.3,0.12]],track,8,14); d.lathe(0,0.4,0,[[-5.76,0.08],[-5.75,0.08]],[0.02,0.02,0.02],0,10);
      for(const z of [-5.62,-5.45]) for(const s of [-1,1]) d.box(s*0.17,0.4,z,0.05,0.14,0.08,[0.02,0.02,0.02],0);
      for(const s of [-1,1]){ const xf=M.t(s*1.14,0.45,0.55); star(g,team,xf); g.box(s*1.13,0.45,-0.2,0.03,0.5,0.22,c,8);
        for(let i=0;i<3;i++) d.cyl(s*1.14,0.55,-0.85-i*0.0+i*0.19,0.075,0.34,dark,8,'x',8);
        d.box(s*0.9,0.55,1.55,0.3,0.3,0.6,dark,8); d.cyl(s*0.85,1.7,1.6,0.014,1.9,track,0,'y',6); }
      g.cyl(0.5,0.9,0.55,0.4,0.2,dark,8,'y',16); g.cyl(0.5,1.04,0.55,0.3,0.09,body,8,'y',16); d.cyl(-0.55,0.88,0.3,0.32,0.08,body,8,'y',14);
      for(let i=0;i<6;i++){ const a=i*1.047; d.box(0.5+Math.cos(a)*0.37,1.03,0.55+Math.sin(a)*0.37,0.12,0.09,0.08,[0.12,0.3,0.4],9); }
      d.box(-0.6,0.95,-0.55,0.36,0.24,0.34,dark,8); d.box(-0.6,0.96,-0.73,0.26,0.14,0.02,[0.12,0.3,0.4],9);
      d.cyl(0.5,1.2,0.25,0.035,0.3,track,8,'y',6); d.box(0.5,1.36,0.2,0.14,0.14,0.4,track,8); d.cyl(0.5,1.38,-0.35,0.028,0.75,track,8,'z',8);
      d.box(0,0.55,2.12,1.7,0.42,0.34,[0.24,0.26,0.18],0); for(const x of [-0.6,0,0.6]) d.box(x,0.55,2.12,0.07,0.46,0.38,track,0);
      this.parts[team]={hull,hullD,turret:g.mesh(),turretD:d.mesh()};
    }
    this.buildApc();
    this.jetMesh={}; for(const team of ['red','blue']){
      const grey=team==='red'?[0.5,0.47,0.46]:[0.45,0.5,0.56], dark=grey.map(v=>v*0.6), c=TEAMS[team].c, g=new Geo();
      g.lathe(0,0,0,[[-7.6,0.02],[-6.4,0.34],[-5,0.6],[-2.6,0.85],[0,0.92],[3,0.86],[5.2,0.7],[5.9,0.55]],grey,8,14,1.12,0.82);
      g.lathe(0,0,0,[[-7.65,0.015],[-6.9,0.2]],dark,8,10,1.12,0.82);
      g.lathe(0,0.56,0,[[-5.1,0.02],[-4.4,0.36],[-3.3,0.5],[-2,0.42],[-1,0.05]],[0.16,0.3,0.42],9,12,0.9,1);
      /* أجنحة وذيول رفيعة */
      const wing=(pts,y,th,col,xf)=>{ const n=pts.length, A=pts.map(p=>xfP(xf,[p[0],y+th,p[1]])), B=pts.map(p=>xfP(xf,[p[0],y-th,p[1]]));
        const tri=(a,b,c)=>{ const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]], w=[c[0]-a[0],c[1]-a[1],c[2]-a[2]]; g.tri([a,b,c],norm([u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]]),col,8); };
        for(let i=1;i<n-1;i++){ tri(A[0],A[i+1],A[i]); tri(B[0],B[i],B[i+1]); }
        for(let i=0;i<n;i++){ const j=(i+1)%n; g.quad([A[i],A[j],B[j],B[i]],col,8); } };
      for(const s of [-1,1]){
        wing([[s*0.6,-3.6],[s*1.5,-1.4],[s*6.3,2.2],[s*6.3,3.3],[s*0.7,3.6]],-0.05,0.07,grey);
        wing([[s*0.6,3.6],[s*3.1,5.7],[s*3.1,6.4],[s*0.5,5.8]],-0.02,0.05,dark);
        const xf=M.chain(M.t(s*0.7,0.3,0),M.rz(-s*0.32)); wing([[0,2.4],[0,4.6],[0,5.7],[0,5.0]],0,0.001,dark,xf);
        g.prism([[2.0,0.2],[4.5,2.4],[5.7,2.4],[5.6,0.2]],-0.05,0.05,grey,8,xf,0.02); g.prism([[4.4,2.0],[4.75,2.36],[5.65,2.36],[5.65,2.0]],-0.062,0.062,c,8,xf);
        g.prism([[-2.6,-0.45],[-2.2,0.25],[2.5,0.25],[3,-0.45]],s*1.0-0.34,s*1.0+0.34,dark,8,null,0.12);
        g.lathe(s*6.35,-0.05,2.6,[[-1.7,0.01],[-1.2,0.11],[1.1,0.11],[1.25,0.08]],[0.82,0.82,0.8],8,8);
        g.lathe(s*3.3,-0.38,1.2,[[-1.6,0.01],[-1,0.19],[1.2,0.19],[1.5,0.08]],[0.75,0.76,0.74],8,8); g.box(s*3.3,-0.19,1.3,0.08,0.22,0.9,dark,8);
        g.box(s*4.3,0.035,2.5,1.0,0.02,0.34,c,1); g.lathe(s*0.5,0,0,[[5.2,0.42],[6.3,0.34]],[0.14,0.13,0.14],8,12); g.lathe(s*0.5,0,0,[[6.3,0.27],[6.34,0.27]],[1,0.55,0.2],1,10);
      }
      const flame=new Geo(); for(const s of [-1,1]){ flame.lathe(s*0.5,0,0,[[6.3,0.24],[7.1,0.17],[8.4,0.01]],[1,0.5,0.18],1,8); flame.lathe(s*0.5,0,0,[[6.3,0.12],[7.3,0.01]],[0.8,0.9,1],1,8); }
      this.jetMesh[team]={body:g.mesh(),flame:flame.mesh()};
    }
    this.trailBuf=gl.createBuffer();
    this.gear=this.makeGear();
    this.buildTankNav();
    this.reset('demo');
  },
  /* المدرعة السريعة: هيكل مدولب ثماني العجلات وبرج صغير بمدفعي نبضات */
  buildApc(){
    const rubber=[0.06,0.06,0.07], steel=[0.34,0.35,0.37], black=[0.08,0.09,0.1];
    this.apcWheels=[0,1,2,3].map(f=>{ const g=new Geo();
      for(const s of [-1,1]) for(const z of [-2.15,-0.75,0.85,2.2]){ const x=s*1.38;
        g.cyl(x,0.62,z,0.62,0.5,rubber,0,'x',14); g.cyl(x+s*0.03,0.62,z,0.34,0.52,steel,8,'x',10);
        for(let k=0;k<5;k++){ const a=k*1.2566+f*0.314; g.cyl(x+s*0.28,0.62+Math.cos(a)*0.2,z+Math.sin(a)*0.2,0.06,0.05,black,0,'x',6); } }
      return g.mesh(); });
    this.apc={};
    for(const team of ['red','blue']){
      const body=team==='red'?[0.36,0.22,0.17]:[0.18,0.26,0.34], dark=body.map(v=>v*0.6), c=TEAMS[team].c, glow=c.map(v=>Math.min(1,v*1.3));
      let g=new Geo(), d=new Geo();
      g.prism([[-3.25,1.15],[-2.2,0.7],[2.6,0.7],[3.0,1.05],[2.85,2.0],[-1.5,2.05]],-1.05,1.05,body,8,null,0.18);
      for(const s of [-1,1]){ g.box(s*1.38,1.38,0.05,0.62,0.12,5.9,dark,8); g.box(s*1.07,1.55,0.4,0.06,0.5,2.6,dark,8); g.box(s*1.11,1.72,0.4,0.02,0.07,2.4,glow,1);
        d.box(s*0.7,1.32,-2.9,0.34,0.14,0.08,[0.85,0.97,1],1); d.box(s*1.38,1.55,2.7,0.5,0.3,0.5,dark,8); for(const z of [-0.5,0.4,1.3]) d.box(s*1.09,1.75,z,0.05,0.18,0.4,[0.12,0.3,0.4],9); }
      d.box(0,2.02,-1.62,1.5,0.28,0.06,[0.12,0.32,0.45],9); d.box(0,0.95,-3.12,2.2,0.16,0.2,black,8);
      for(let i=0;i<5;i++) d.box(0,2.07,1.5+i*0.24,1.4,0.05,0.1,black,8);
      const hull=g.mesh(), hullD=d.mesh(); g=new Geo(); d=new Geo();
      g.cyl(0,0.05,0,0.85,0.14,black,8,'y',16);
      g.prism([[-1.0,0.1],[-0.55,0.62],[0.85,0.66],[1.15,0.14]],-0.72,0.72,body,8,null,0.2);
      for(const s of [-1,1]){ g.cyl(s*0.34,0.36,-1.9,0.09,2.0,black,8,'z',10); g.cyl(s*0.34,0.36,-2.9,0.14,0.2,glow,1,'z',10); for(let k=0;k<4;k++) d.cyl(s*0.34,0.36,-1.25-k*0.35,0.14,0.08,steel,8,'z',10); g.box(s*0.78,0.42,0.1,0.1,0.22,0.9,glow,1); }
      d.cyl(0.25,0.82,0.35,0.22,0.16,dark,8,'y',12); d.cyl(-0.35,1.25,0.6,0.014,1.3,black,0,'y',6); d.cyl(-0.35,1.93,0.6,0.07,0.09,glow,1,'y',8);
      this.apc[team]={hull,hullD,turret:g.mesh(),turretD:d.mesh()};
    }
  },
  makeGear(){ const g=new Geo(); g.cyl(0,0.75,0,0.08,1.1,[0.6,0.62,0.65],8,'y',8); g.cyl(0,0.3,0,0.3,0.26,[0.06,0.06,0.07],0,'x',12); return g.mesh(); },

  /* ---------- الأسلحة المركّبة على المركبات ---------- */
  MG:{ id:'vmg', dmg:16, vdmg:5, delay:0.11, speed:190, gravity:0, splash:0, size:0.06, color:[1,0.85,0.35], pellets:1 },
  ROCKET:{ id:'vrocket', dmg:130, vdmg:340, delay:1.6, speed:75, gravity:0, splash:5, size:0.2, color:[1,0.6,0.2], pellets:1, kind:'rocket' },

  RMAX:10, RELOADS:2, RELOAD_TIME:2.5, sight:false,
  /* ألوان الصواريخ الخيالية: بلازما بنفسجية للدبابة، ونوفا سماوية للطائرة */
  GLOW:{ tank:[0.78,0.3,1], jet:[0.2,0.9,1], apc:[0.3,1,0.45] }, PULSE:[0.35,1,0.85],
  /* مخزون مركبة اللاعب: التعبئة تأخذ وقتاً، وتُحسب المحاولة عند اكتمالها */
  stock(v,dt){
    if(Input.vreload){ Input.vreload=false; if(v.reloadT<=0){ if(v.reloads>0&&v.rockets<this.RMAX){ v.reloadT=this.RELOAD_TIME; Sfx.reload()||Sound.play('reload'); } else Sound.play('empty'); } }
    if(v.reloadT>0){ v.reloadT-=dt; if(v.reloadT<=0){ v.reloadT=0; v.rockets=this.RMAX; v.reloads--; Sound.play('equip'); } }
  },

  /* مواقع البداية: (الفريق، الرقم) — الثالثة من كل نوع فارغة قرب قاعدة الفريق ليركبها اللاعب */
  TANK_AT:[[-105,48],[-105,-52],[-90,12]], JET_AT:[[-118,32],[-118,8],[-112,-18]],
  reset(mode,rules){
    const R=Object.assign({tanks:6,jets:6},rules); this.mode=mode; World.dynamic=[]; const at=World.veh||{tank:this.TANK_AT,jet:this.JET_AT}; this.tanks=[]; this.jets=[]; const online=mode==='online';
    for(const team of ['red','blue']){ const m=team==='red'?1:-1, yaw=team==='red'?-Math.PI/2:Math.PI/2;
      const base=Bases.on&&(mode==='tdm'||online);
      for(let i=0;i<3;i++){
        let [tx,tz]=at.tank[i]; tx*=m; const parked=online||i===2;
        /* المركبات الواقفة تصطف داخل كراج قاعدتها، كل واحدة بموقف */
        if(base&&parked) [tx,tz]=Bases.tankAt(team,[1,2,0][i]);
        this.tanks.push(this.make('tank',team,i,tx,tz,yaw,parked&&mode!=='demo'));
        /* الأونلاين: السيرفر ما تغيّر، فموقعان من الدبابات الواقفة يصيرن مدرعات بكل الأجهزة */
        if(online&&i<2) this.toApc(this.tanks[this.tanks.length-1]);
        let [jx,jz]=at.jet[i]; jx*=m;
        if(base&&parked) [jx,jz]=Bases.jetAt(team,i);
        this.jets.push(this.make('jet',team,i,jx,jz,yaw,parked&&mode!=='demo'));
        /* ما زاد على العدد المختار يُشال من المباراة (الأرقام تبقى ثابتة للأونلاين) */
        for(const [v,n] of [[this.tanks[this.tanks.length-1],R.tanks],[this.jets[this.jets.length-1],R.jets]]) if([1,2,0][i]>=n) v.off=v.stored=v.dead=true; /* العدد القليل: أول مركبة هي الفارغة حتى اللاعب يلگاها */
      } }
    /* مخزن مربع الظهور: ثلاث دبابات وثلاث طائرات لكل فريق، بأرقام ثابتة 12-23 */
    const pool=[];
    if(mode!=='demo') for(const team of ['red','blue']) for(const kind of ['tank','jet']) for(let i=0;i<3;i++){ const v=this.make(kind,team,i+3,0,0,0,true); v.stored=v.dead=true; v.off=i+3>=(kind==='tank'?R.tanks:R.jets); pool.push(v); }
    /* بدون أونلاين: مدرعتان واقفتان بالكراج واثنتان بالمخزن لكل فريق، بعد الأرقام الأصلية */
    const extra=[];
    if(mode==='tdm'&&Bases.on&&R.tanks>0) for(const team of ['red','blue']) for(let i=0;i<4;i++){
      const stored=i>1, [x,z]=stored?[0,0]:Bases.tankAt(team,3+i), v=this.toApc(this.make('tank',team,6+i,x,z,team==='red'?-Math.PI/2:Math.PI/2,true));
      if(stored) v.stored=v.dead=true; extra.push(v); }
    this.all=[...this.tanks,...this.jets,...pool,...extra]; this.all.forEach((v,i)=>v.id=i);
    for(const v of extra) (v.stored?pool:this.tanks).push(v);
    for(const v of this.tanks){ v.y=World.height(v.x,v.z); if(v.stored) continue; this.placeBoxes(v); World.dynamic.push(...v.boxes); }
    for(const v of this.jets) if(!v.stored&&v.empty) v.y=World.height(v.x,v.z)+1.75;
    for(const v of pool) (v.kind==='tank'?this.tanks:this.jets).push(v);
    Pad.reset();
    this.near=null;
  },
  toApc(v){ v.apc=true; v.name=['مدرعة','APC'][Settings.d&&Settings.d.lang==='en'?1:0]+' '+(v.i%6+1); return v; },
  make(kind,team,i,x,z,yaw,empty){
    const tank=kind==='tank', hp=tank?1000:500;
    const v={ kind,team,i,x,z,yaw,y:0, home:{x,z,yaw}, hp,max:hp, dead:false, empty, driver:null, deadT:0, name:(tank?['دبابة','Tank']:['طائرة','Jet'])[Settings.d&&Settings.d.lang==='en'?1:0]+' '+(i+1),
      isPlayer:false, kills:0, score:0, v:0, speed:0, turret:0, aimPitch:0, phase:0, pitch:0, roll:0, vel:[0,0,0], trail:[], rockets:10, reloads:2, reloadT:0, cool:0, rcool:1+Math.random()*3, think:Math.random(), target:null, path:[], stuck:0, back:0,
      state:tank?'ground':(empty?'parked':'fly'), boxes:tank?[0,1,2].map(()=>({min:[0,0,0],max:[0,0,0],owner:null})):[] };
    for(const b of v.boxes) b.owner=v;
    if(!tank){ if(!empty){ v.y=30+i*9; v.speed=30; } else v.y=1.75; }
    return v;
  },
  placeBoxes(t){
    const fx=-Math.sin(t.yaw), fz=-Math.cos(t.yaw);
    t.boxes.forEach((b,i)=>{ const o=(i-1)*2.1, x=t.x+fx*o, z=t.z+fz*o; b.min[0]=x-1.75; b.max[0]=x+1.75; b.min[1]=World.height(x,z); b.max[1]=b.min[1]+2.5; b.min[2]=z-1.75; b.max[2]=z+1.75; });
  },

  /* ---------- الإصابة والدمار ---------- */
  /* صندوق موجّه مع اتجاه المركبة */
  rayHit(v,o,d,max){
    if(v.stored) return null;
    const tank=v.kind==='tank', half=tank?(v.apc?[1.75,1.35,3.2]:[2.0,1.45,3.6]):[2.6,1.2,6.4], cy=tank?v.y+1.35:v.y;
    const rx=o[0]-v.x, ry=o[1]-cy, rz=o[2]-v.z; if(Math.hypot(rx,ry,rz)-10>max) return null;
    const c=Math.cos(v.yaw), s=Math.sin(v.yaw), O=[rx*c-rz*s, ry, rx*s+rz*c], D=[d[0]*c-d[2]*s, d[1], d[0]*s+d[2]*c];
    let t0=0,t1=max;
    for(let i=0;i<3;i++){ if(Math.abs(D[i])<1e-8){ if(Math.abs(O[i])>half[i]) return null; continue; }
      let a=(-half[i]-O[i])/D[i], b=(half[i]-O[i])/D[i]; if(a>b){const q=a;a=b;b=q;} if(a>t0)t0=a; if(b<t1)t1=b; if(t0>t1) return null; }
    return t0<max&&t0>0?t0:null;
  },
  damage(v,dmg,by){
    if(v.dead||dmg<=0||!Match.live||Bases.shield(v,by)) return;
    if(Match.mode==='online'){ if(by===Player||by===Player.vehicle) Net.vhit(v,dmg); else if(Net.mine(by)) Net.vhit(v,dmg,by.id); return; }
    v.hp=Math.max(0,v.hp-dmg); v.flash=0.5;
    if(!v.empty&&v!==Player.vehicle&&by&&!by.dead) v.target=by.vehicle||(by.kind?by:v.target);
    if(v.hp<=0) this.destroy(v,by);
  },
  destroy(v,by){
    if(v.dead) return;
    v.dead=true; v.hp=0; v.deadT=0; v.target=null; v.v=0;
    const p=[v.x,v.y+1.4,v.z];
    Boom.at(p,8,{big:true}); FX.fire(p,3.4,0.8); for(let i=0;i<5;i++) FX.fire(p.map(q=>q+(Math.random()-0.5)*3),1.6,0.5+Math.random()*0.6);
    for(let i=0;i<14;i++) FX.smoke(p.map(q=>q+(Math.random()-0.5)*4),0.9+Math.random(),2.6,[0.16,0.15,0.14]);
    
    if(by&&(by===Player||by===Player.vehicle)&&v.team!==Player.team&&Match.mode!=='online'){ Player.vehicleKills++; Player.score+=250; Sound.play('kill'); Profile.addXP(150); }
    if(Player.vehicle===v){ this.leave(true); }
    else if(v.driver&&v.driver.isRemote) v.driver.vehicle=null;
    v.driver=null;
    if(v.kind==='jet') v.state=v.y>2.2?'falling':'wreck';
  },

  /* ---------- الركوب والنزول ---------- */
  nearest(){
    if(!Player.alive||Player.vehicle) return null;
    let best=null, bd=6.5;
    for(const v of this.all){ if(v.dead||!v.empty||v.driver||v.team!==Player.team||(v.kind==='jet'&&v.state!=='parked')) continue; const d=Math.hypot(v.x-Player.x,v.z-Player.z); if(d<bd){ bd=d; best=v; } }
    return best;
  },
  requestBoard(){ const v=this.nearest(); if(!v) return; if(Match.mode==='online') Net.send({t:'board',v:v.id}); else this.board(v); },
  board(v){
    Player.vehicle=v; v.driver=Player; v.empty=false; v.name=Player.name; Player.yaw=v.yaw; Player.pitch=-0.1; this.lookT=0; this.look=[0,0];
    Input.resetToggles(); Stance.reset(); Pad.close(); Weapons.reloading=false; Weapons.swapping=false; Sound.stopShot('player'); Sound.play('vdoor');
    if(v.kind==='jet'){ v.state='takeoff'; v.speed=0; v.pitch=0; v.roll=0; }
    this.hudMode(v.kind);
  },
  /* مكان آمن بجانب المركبة */
  exitSpot(v){
    const rx=Math.cos(v.yaw), rz=-Math.sin(v.yaw), h=Player.half;
    for(const d of [3.2,4.4,6,8]) for(const [ax,az] of [[rx,rz],[-rx,-rz],[-rz,rx],[rz,-rx]]){
      const x=v.x+ax*d, z=v.z+az*d; if(Math.abs(x)<World.HALF-2&&Math.abs(z)<World.HALF-2&&!Bases.blocked(v.team,x,z,0.4)&&!World.hitsBox(x-h,World.height(x,z)+0.05,z-h,x+h,World.height(x,z)+1.8,z+h)) return [x,z]; }
    return null;
  },
  requestExit(){ if(Player.vehicle) this.leave(false); },
  /* أرض فارغة تحت الطائرة مباشرة، أو أقرب مكان لها */
  groundSpot(x0,z0){
    const h=Player.half, E=World.HALF-2; x0=clamp(x0,-E,E); z0=clamp(z0,-E,E);
    for(let d=0;d<30;d+=1) for(let k=0;k<(d?12:1);k++){ const x=clamp(x0+Math.cos(k*0.524)*d,-E,E), z=clamp(z0+Math.sin(k*0.524)*d,-E,E); if(!Bases.blocked(Player.team,x,z,0.4)&&!World.hitsBox(x-h,World.height(x,z)+0.05,z-h,x+h,World.height(x,z)+1.8,z+h)) return [x,z]; }
    return null;
  },
  leave(destroyed){
    const v=Player.vehicle; if(!v) return;
    v.reloadT=0; /* النزول أثناء التعبئة يلغيها بلا خسارة محاولة */
    const air=v.kind==='jet'&&v.state!=='parked';
    const spot=(air?this.groundSpot(v.x,v.z):this.exitSpot(v))||[v.home.x,v.home.z+(v.home.z>0?-6:6)];
    /* الطائرة المتروكة في الجو ترجع وتهبط وحدها */
    if(air&&!v.dead) v.state='return';
    Player.vehicle=null; v.driver=null; v.v=0; v.empty=true; if(!destroyed) Sound.play('vdoor');
    Object.assign(Player,{x:spot[0],y:World.height(spot[0],spot[1])+0.001,z:spot[1],vx:0,vy:0,vz:0,ground:true,pitch:0,yaw:v.yaw});
    if(destroyed) Player.hp=Math.max(1,Math.min(Player.hp,35));
    Input.resetToggles(); this.hudMode(null);
    if(Match.mode==='online') Net.send({t:'leaveVeh',v:v.id});
  },
  hudMode(kind){
    const on=!!kind;
    for(const id of ['jump','run','aim','reload','swap','use','heal','fire','crouch','prone']) $(id).classList.toggle('veh-off',on);
    for(const id of ['vexit','vfire','vrocket','vboost','vreload','vscope']) $(id).hidden=!on||(id==='vboost'&&kind!=='jet');
    this.sight=false; $('vscope').classList.remove('on'); $('vstock').hidden=!on; Input.vreload=false;
    if($('ammo')) $('ammo').classList.toggle('veh-off',on);
    HudEdit.apply();
  },

  /* ---------- التحديث ---------- */
  update(dt){
    this.time+=dt; this.dust-=dt; const puff=this.dust<=0; if(puff) this.dust=0.14;
    const P=Player.vehicle;
    if(P&&(!Player.alive||Match.mode==='demo')) this.leave(false);
    if(Player.vehicle) this.stock(Player.vehicle,dt); else Input.vreload=false;
    for(const v of this.all){
      v.cool-=dt; v.rcool-=dt; v.flash=Math.max(0,(v.flash||0)-dt*3);
      if(v.stored) continue;
      if(v.dead){ this.updateWreck(v,dt,puff); continue; }
      const ox=v.x, oy=v.y, oz=v.z;
      if(v===Player.vehicle) v.kind==='tank'?this.driveTank(v,dt):this.flyPlayer(v,dt);
      else if(v.driver&&v.driver.isRemote) Net.follow(v,dt);
      else if(v.empty&&v.kind==='jet'&&v.state==='return') this.returnStep(v,dt);
      else if(!v.empty&&Match.mode!=='training'&&Match.mode!=='online') v.kind==='tank'?this.aiTank(v,dt):this.aiJet(v,dt);
      else v.v=0;
      if(v.kind==='jet'&&v.state!=='parked') this.keepOut(v,dt);
      if(v.kind==='tank'){
        v.y=World.height(v.x,v.z);
        this.placeBoxes(v);
        if(puff&&Math.abs(v.v)>1&&Settings.d.effects!=='off'&&Math.hypot(v.x-Player.x,v.z-Player.z)<60){ const s=Math.random()<0.5?-1.5:1.5, fx=-Math.sin(v.yaw), fz=-Math.cos(v.yaw);
          FX.smoke([v.x-fx*3-fz*s,0.2,v.z-fz*3+fx*s],0.35,1.1,[0.62,0.55,0.44]); }
        if(puff&&v.hp<v.max*0.35&&Math.random()<0.6) FX.smoke([v.x,2.4,v.z],0.4,1.4,[0.2,0.19,0.18]);
      } else {
        v.vel=[(v.x-ox)/Math.max(dt,0.001),(v.y-oy)/Math.max(dt,0.001),(v.z-oz)/Math.max(dt,0.001)];
        for(const p of v.trail) p.t+=dt;
        const last=v.trail[0];
        if(v.speed>20&&v.state!=='parked'&&(!last||last.t>0.07)){ const rx=Math.cos(v.yaw), rz=-Math.sin(v.yaw), fx=-Math.sin(v.yaw), fz=-Math.cos(v.yaw); v.trail.unshift({x:v.x-fx*6.5,y:v.y,z:v.z-fz*6.5,rx,rz,t:0}); }
        while(v.trail.length&&v.trail[v.trail.length-1].t>3.5) v.trail.pop();
        if(puff&&v.hp<v.max*0.35&&v.state!=='parked') FX.smoke([v.x,v.y,v.z],0.5,1.6,[0.2,0.19,0.18]);
      }
    }
    for(const a of Match.actors) if(a.alive&&!a.vehicle&&!a.isRemote) this.unstick(a);
    this.near=Match.mode==='demo'?null:this.nearest();
    if(!HudEdit.on){ $('board_v').hidden=!this.near; }
  },
  updateWreck(v,dt,puff){
    v.deadT+=dt;
    if(v.state==='falling'){ v.speed=approach(v.speed,8,14,dt); const E=World.HALF-4; v.x=clamp(v.x-Math.sin(v.yaw)*v.speed*dt,-E,E); v.z=clamp(v.z-Math.cos(v.yaw)*v.speed*dt,-E,E); v.y-=18*dt; v.roll+=dt*2.4; v.pitch=-0.4; const gy=World.height(v.x,v.z);
      if(puff) FX.smoke([v.x,v.y,v.z],0.8,2,[0.15,0.14,0.13]);
      if(v.y<=gy+1){ v.y=gy+1; v.state='wreck'; v.pitch=-0.08; v.roll=0.25; v.speed=0; Boom.at([v.x,gy+1.5,v.z],7,{big:true}); } }
    else if(puff&&Math.hypot(v.x-Player.x,v.z-Player.z)<90){
      FX.smoke([v.x+(Math.random()-0.5),v.y+2.2,v.z+(Math.random()-0.5)],0.6,2.8,[0.14,0.13,0.12]);
      if(v.deadT<25&&Math.random()<0.6) FX.fire([v.x+(Math.random()-0.5)*2,v.y+1.6,v.z+(Math.random()-0.5)*2],0.6,0.35); }
    /* في خلفية القائمة فقط تعود المركبات */
    if(Match.mode==='demo'&&v.deadT>14){ Object.assign(v,{dead:false,hp:v.max,x:v.home.x,z:v.home.z,yaw:v.home.yaw,state:v.kind==='tank'?'ground':'fly',y:v.kind==='tank'?0:40,speed:v.kind==='tank'?0:30,roll:0,pitch:0,path:[]}); }
  },
  /* تدفع المشاة الملتصقين بالدبابة */
  unstick(a){
    const h=a.half, inside=()=>World.dynamic.some(b=>a.x-h<b.max[0]&&a.x+h>b.min[0]&&a.y<b.max[1]&&a.z-h<b.max[2]&&a.z+h>b.min[2]);
    if(!inside()) return;
    const x=a.x, z=a.z;
    for(let d=0.2;d<6;d+=0.2) for(let k=0;k<8;k++){ a.x=clamp(x+Math.cos(k*0.785)*d,2-World.HALF,World.HALF-2); a.z=clamp(z+Math.sin(k*0.785)*d,2-World.HALF,World.HALF-2); if(!World.hitsBox(a.x-h,a.y+0.05,a.z-h,a.x+h,a.y+1.7,a.z+h)) return; }
    a.x=x; a.z=z;
  },
  /* الطائرة ما تدخل أجواء قاعدة الخصم: تُدفع للحد وتستدير */
  keepOut(j,dt){
    const m=10; if(!Bases.blocked(j.team,j.x,j.z,m)) return;
    const s=Math.sign(j.x)||1, du=Math.abs(j.x)-Bases.cx, ox=Bases.HU+m+0.2-Math.abs(du), oz=Bases.HV+m+0.2-Math.abs(j.z);
    if(ox<oz) j.x=s*(Bases.cx+(du<0?-1:1)*(Bases.HU+m+0.2)); else j.z=(j.z<0?-1:1)*(Bases.HV+m+0.2);
    const want=Math.atan2(-(s*(Bases.cx-150)-j.x),j.z); j.yaw+=Math.atan2(Math.sin(want-j.yaw),Math.cos(want-j.yaw))*Math.min(1,dt*3);
  },
  clearAt(t,x,z,yaw){
    const fx=-Math.sin(yaw), fz=-Math.cos(yaw);
    for(const o of [-2,0,2]){ const cx=x+fx*o, cz=z+fz*o; if(Math.abs(cx)>World.HALF-1.7||Math.abs(cz)>World.HALF-1.7||World.hitsBox(cx-1.6,World.height(cx,cz)+0.45,cz-1.6,cx+1.6,World.height(cx,cz)+2.2,cz+1.6,t)||Bases.blocked(t.team,cx,cz,1.7)) return false; }
    /* الدبابة لا تتسلق المنحدرات الشديدة */
    if(World.terr){ const h=World.height(x+fx*2.5,z+fz*2.5), b=World.height(x-fx*2.5,z-fz*2.5); if(Math.abs(h-b)>3.6&&Math.max(h,b)>World.height(t.x,t.z)+1) return false; }
    return true;
  },
  /* تحريك الدبابة: throttle من -1 إلى 1 ، turn موجب = يمين */
  moveTank(t,throttle,turn,dt){
    t.v=approach(t.v,throttle*(t.apc?(throttle>0?18:8):(throttle>0?9:5)),t.apc?13:7,dt);
    const yaw=t.yaw-turn*(t.apc?1.7:1.25)*dt; if(turn&&this.clearAt(t,t.x,t.z,yaw)) t.yaw=yaw;
    if(Math.abs(t.v)>0.01){ const x=t.x-Math.sin(t.yaw)*t.v*dt, z=t.z-Math.cos(t.yaw)*t.v*dt;
      if(this.clearAt(t,x,z,t.yaw)){ t.x=x; t.z=z; } else t.v=0; }
    t.phase+=(t.v+Math.abs(turn)*1.5*(Math.abs(t.v)<1?1:0))*dt;
  },
  muzzleOf(v,dir){
    if(v.kind==='jet') return [v.x+dir[0]*7.2,v.y+dir[1]*7.2-0.3,v.z+dir[2]*7.2];
    const h=Math.hypot(dir[0],dir[2])||1, l=v.apc?3.4:6.2; return [v.x+dir[0]/h*l,v.y+(v.apc?2.36:2.08)+dir[1]*3,v.z+dir[2]/h*l];
  },
  fire(v,w,dir,owner,homing){
    const from=this.muzzleOf(v,dir), err=w===this.MG?0.012:0.004, d=dir.map(q=>q+(Math.random()-0.5)*err*2);
    const vel=d.map(q=>q*w.speed);
    const glow=w===this.ROCKET?this.GLOW[v.apc?'apc':v.kind]:v.apc?this.PULSE:null;
    const b=Projectiles.spawn(from,vel,w,owner,glow||w.color,homing); if(glow) b.glow=glow;
    if(Match.mode==='online'&&owner===Player) Net.shot(w.id,from,vel,b.homing?b.homing.id:-1,b.seek);
    const mine=v===Player.vehicle, cannon=w===this.ROCKET;
    const snd=cannon?(v.kind==='tank'&&!v.apc?'cannon':'rocket'):v.apc?'pulse':'vmg';
    if(mine){ Sound.play(snd); Player.shake=Math.min(0.06,Player.shake+(cannon?0.04:0.006)); }
    else Sound.at(snd,v.x,v.z,1,v.y+1.5);
    if(v.apc) FX.burst(from,d,glow,cannon?22:4,cannon?10:5);
    if(cannon){ Boom.launch(from,mine); FX.smoke(from,0.9,1.4,[0.7,0.68,0.65]); }
  },
  /* هدف الصاروخ الموجّه: أقرب مركبة خصم ضمن مخروط التصويب */
  lockTarget(v,dir){
    let best=null, bc=0.93;
    for(const q of this.all){ if(q.dead||q.team===v.team||(q.empty&&!q.driver)) continue; const d=[q.x-v.x,q.y+1.2-v.y-1.2,q.z-v.z], l=Math.hypot(...d); if(l>170||l<8) continue; const c=(d[0]*dir[0]+d[1]*dir[1]+d[2]*dir[2])/l; if(c>bc){ bc=c; best=q; } }
    return best;
  },
  /* ---------- قيادة اللاعب ---------- */
  lookT:0, look:[0,0],
  driveTank(t,dt){
    const sens=CONFIG.lookSpeed*(this.sight?0.3:1);
    Player.yaw-=Input.lookX*sens*Settings.d.sensX; Player.pitch=clamp(Player.pitch-Input.lookY*sens*Settings.d.sensY,-0.35,0.45); Input.lookX=Input.lookY=0;
    const [ax,ay]=Input.axis();
    this.moveTank(t,ay,ax*(ay<-0.2?-1:1),dt);
    const rel=Math.atan2(Math.sin(Player.yaw-t.yaw-t.turret),Math.cos(Player.yaw-t.yaw-t.turret)); t.turret+=clamp(rel,-2.2*dt,2.2*dt);
    Player.x=t.x; Player.z=t.z; Player.y=World.height(t.x,t.z);
    this.playerFire(t);
  },
  /* اتجاه الإطلاق: نحو ما يقع تحت علامة التصويب */
  aimDir(v){
    const c=this.camera(v), f=forward(c.yaw,c.pitch), o=[c.x,c.y,c.z], skip=Math.hypot(v.x-c.x,v.y+1.5-c.y,v.z-c.z)+3, o2=[o[0]+f[0]*skip,o[1]+f[1]*skip,o[2]+f[2]*skip];
    const hit=Combat.ray(o2,f,220,Player), p=hit?hit.point:[o2[0]+f[0]*220,o2[1]+f[1]*220,o2[2]+f[2]*220];
    const from=[v.x,v.kind==='tank'?v.y+2.1:v.y,v.z], d=[p[0]-from[0],p[1]-from[1],p[2]-from[2]], l=Math.hypot(...d)||1;
    if(v.kind==='tank'){ const yaw=v.yaw+v.turret, el=clamp(Math.asin(d[1]/l),-0.14,0.45), rel=Math.atan2(-d[0],-d[2])-yaw; const use=Math.abs(Math.atan2(Math.sin(rel),Math.cos(rel)))<0.12?yaw+rel:yaw; return forward(use,el); }
    return d.map(q=>q/l);
  },
  playerFire(v){
    if(Input.vfire&&v.cool<=0){ v.cool=this.MG.delay; this.fire(v,this.MG,this.aimDir(v),Player); }
    if(Input.vrocket){ if(v.rockets<=0) Sound.play('empty');
      if(v.rockets>0&&v.reloadT<=0&&v.rcool<=0){ v.rockets--; v.rcool=this.ROCKET.delay; const dir=this.aimDir(v); this.fire(v,this.ROCKET,dir,Player,v.kind==='jet'?this.lockTarget(v,dir):null); } Input.vrocket=false; }
  },
  /* فيزياء الطائرة المشتركة */
  steerJet(j,turn,climb,speed,dt,minY){
    j.speed=approach(j.speed,speed,14,dt);
    j.yaw-=turn*1.15*dt;
    j.pitch=approach(j.pitch,climb*0.5,1.4,dt); j.roll=approach(j.roll,-turn*0.75,2.4,dt);
    j.x+=-Math.sin(j.yaw)*Math.cos(j.pitch)*j.speed*dt; j.z+=-Math.cos(j.yaw)*Math.cos(j.pitch)*j.speed*dt;
    j.y+=Math.sin(j.pitch)*j.speed*dt;
    minY+=World.height(j.x,j.z);
    if(j.y<minY){ j.y=approach(j.y,minY,12,dt); if(j.pitch<0) j.pitch=0; }
    if(j.y>85){ j.y=85; if(j.pitch>0) j.pitch=0; }
  },
  homeward(j,dt,limit){
    /* العودة التلقائية من حدود المجال الجوي */
    if(Math.abs(j.x)<limit&&Math.abs(j.z)<limit) return false;
    const want=Math.atan2(j.x,j.z), d=Math.atan2(Math.sin(want-j.yaw),Math.cos(want-j.yaw));
    this.steerJet(j,clamp(-d*2,-1,1),0,j.speed||30,dt,22); return true;
  },
  flyPlayer(j,dt){
    const sens=CONFIG.lookSpeed*(this.sight?0.35:1);
    /* السحب يدير النظر مؤقتاً ثم يعود خلف الطائرة */
    if(Input.lookX||Input.lookY){ this.look[0]=clamp(this.look[0]-Input.lookX*sens*Settings.d.sensX,-1.6,1.6); this.look[1]=clamp(this.look[1]-Input.lookY*sens*Settings.d.sensY,-0.8,0.6); this.lookT=1.2; Input.lookX=Input.lookY=0; }
    if((this.lookT-=dt)<=0){ this.look[0]=approach(this.look[0],0,2.5,dt); this.look[1]=approach(this.look[1],0,2,dt); }
    const [ax,ay]=Input.axis();
    if(j.state==='takeoff'){ j.speed=approach(j.speed,14,10,dt); j.y+=(j.y<10?9:11)*dt; j.pitch=approach(j.pitch,0.08,1,dt); j.yaw-=ax*dt; if(j.y>=22) j.state='fly'; }
    else if(j.state==='fly'){ if(!this.homeward(j,dt,World.HALF+75)) this.steerJet(j,ax,ay,Input.boost?52:30,dt,17); this.playerFire(j); }
    Player.x=j.x; Player.z=j.z; Player.y=j.y;
  },
  /* العودة إلى مكان الطائرة والهبوط */
  returnStep(j,dt){
    const dx=j.home.x-j.x, dz=j.home.z-j.z, d=Math.hypot(dx,dz);
    if(d>2){ const sp=Math.min(38,Math.max(6,d*0.9)); j.x+=dx/d*sp*dt; j.z+=dz/d*sp*dt; j.y=approach(j.y,28,14,dt); j.speed=sp; const w=Math.atan2(-dx,-dz); if(d>8) j.yaw+=Math.atan2(Math.sin(w-j.yaw),Math.cos(w-j.yaw))*Math.min(1,dt*3); j.pitch=j.roll=0; }
    else { j.x=j.home.x; j.z=j.home.z; j.speed=0; j.y-=10*dt; j.pitch=j.roll=0; if(j.y<=1.75){ j.y=1.75; j.yaw=j.home.yaw; j.state='parked'; } }
  },
  /* ---------- الذكاء الآلي: خصمه من مركبات الفريق الآخر فقط ---------- */
  pick(v){
    let best=null, bd=1e9;
    for(const q of this.all){ if(q.dead||q.team===v.team||(q.empty&&!q.driver)||Bases.sheltered(q)) continue;
      let d=Math.hypot(q.x-v.x,q.z-v.z); if(q.kind!==v.kind) d+=v.kind==='tank'?160:120; if(q===v.target) d-=25; if(d<bd){ bd=d; best=q; } }
    return best;
  },
  sees(v,q){ const o=[v.x,v.kind==='tank'?v.y+2.3:v.y,v.z], d=[q.x-o[0],(q.kind==='tank'?q.y+1.6:q.y)-o[1],q.z-o[2]], l=Math.hypot(...d); const h=World.ray(o,d.map(x=>x/l),l-3); return !h||!!h.target; },
  aiTank(t,dt){
    t.think-=dt;
    if(t.think<=0){ t.think=0.5+Math.random()*0.4; t.target=this.pick(t); const q=t.target;
      t.los=!!q&&this.sees(t,q)&&Math.hypot(q.x-t.x,q.z-t.z)<75;
      if(q&&!t.los&&(t.path.length<2||Math.random()<0.15)) t.path=this.tankPath(t.x,t.z,q.kind==='tank'?q.x:q.x*0.4,q.kind==='tank'?q.z:q.z*0.4); }
    const q=t.target;
    let throttle=0, turn=0;
    const toward=(x,z)=>{ const want=Math.atan2(t.x-x,t.z-z), d=Math.atan2(Math.sin(want-t.yaw),Math.cos(want-t.yaw)); turn=clamp(-d*2,-1,1); return Math.abs(d); };
    if(t.back>0){ t.back-=dt; throttle=-0.8; turn=t.i%2?1:-1; }
    else if(q&&t.los&&Math.hypot(q.x-t.x,q.z-t.z)<48){ /* يتوقف ويطلق */ }
    else if(t.path.length){ const [px,pz]=t.path[0]; if(Math.hypot(px-t.x,pz-t.z)<Math.max(2.5,World.tcs)) t.path.shift(); else throttle=toward(px,pz)<0.6?0.65:0.05; }
    else if(q) throttle=toward(q.x*0.6,q.z*0.6)<0.6?0.5:0.05;
    this.moveTank(t,throttle,turn,dt);
    if(throttle>0.3&&Math.abs(t.v)<0.4){ t.stuck+=dt; if(t.stuck>1.2){ t.stuck=0; t.back=1.1; t.path=[]; } } else t.stuck=0;
    if(q&&!q.dead){
      const dx=q.x-t.x, dz=q.z-t.z, l=Math.hypot(dx,dz), want=Math.atan2(-dx,-dz)-t.yaw, d=Math.atan2(Math.sin(want-t.turret),Math.cos(want-t.turret));
      t.turret+=clamp(d,-1.4*dt,1.4*dt);
      if(t.los&&Math.abs(d)<0.06&&Match.live){
        const el=Math.atan2((q.kind==='tank'?q.y+1.5:q.y)-t.y-2.1,l), lead=q.kind==='jet'?l/190:0, v=q.vel||[0,0,0];
        const ax=dx+v[0]*lead, az=dz+v[2]*lead, miss=0.025;
        const dir=forward(Math.atan2(-ax,-az)+(Math.random()-0.5)*miss*2,el+(Math.random()-0.5)*miss);
        if(q.kind==='tank'){ if(t.rcool<=0){ t.rcool=4+Math.random()*2; this.fire(t,this.ROCKET,dir,t); } }
        else if(t.cool<=0&&l<110){ t.cool=0.16; this.fire(t,this.MG,dir,t); }
      } else if(!t.los) t.turret=approach(t.turret,0,0.4,dt);
    } else t.turret=approach(t.turret,0,0.6,dt);
  },
  aiJet(j,dt){
    j.think-=dt; if(j.think<=0){ j.think=0.6+Math.random()*0.4; j.target=this.pick(j); }
    const q=j.target;
    if(this.homeward(j,dt,World.HALF+35)) return;
    let turn=0.35*(j.i%2?1:-1), climb=clamp((32+j.i*8-j.y)/20,-0.6,0.6);
    if(j.back>0){ j.back-=dt; turn=0.2; climb=clamp((50-j.y)/20,0,1); }
    else if(q){
      const dx=q.x-j.x, dz=q.z-j.z, l=Math.hypot(dx,dz)||1, ty=q.kind==='jet'?q.y:20, want=Math.atan2(-dx,-dz), d=Math.atan2(Math.sin(want-j.yaw),Math.cos(want-j.yaw));
      turn=clamp(-d*1.6,-0.85,0.85); climb=clamp((ty-j.y)/25,-0.8,0.8);
      if(l<28){ j.back=1.6+Math.random(); }
      const d3=[dx,(q.kind==='jet'?q.y:1.5)-j.y,dz], l3=Math.hypot(...d3);
      if(Math.abs(d)<0.22&&l3<130&&Match.live){
        const dir=d3.map(v=>v/l3+(Math.random()-0.5)*0.05);
        if(j.cool<=0){ j.cool=0.2; this.fire(j,this.MG,dir,j); }
        if(j.rcool<=0){ j.rcool=7+Math.random()*4; this.fire(j,this.ROCKET,dir,j,q.kind==='jet'&&Math.random()<0.5?q:null); }
      }
    }
    this.steerJet(j,turn,climb,31,dt,19);
  },
  /* شبكة تنقّل للدبابات (خلية 2م مع هامش لعرض الدبابة) */
  tnav:null,
  buildTankNav(){ const cs=World.tcs, H=World.HALF-2, n=Math.round(2*H/cs), a=this.tnav=new Uint8Array(n*n); const dyn=World.dynamic; World.dynamic=[];
    for(let j=0;j<n;j++) for(let i=0;i<n;i++){ const x=(i+0.5)*cs-H, z=(j+0.5)*cs-H; a[j*n+i]=World.hitsBox(x-2.1,0.45,z-2.1,x+2.1,2.2,z+2.1)?1:0; }
    World.dynamic=dyn; },
  tankPath(x0,z0,x1,z1){
    const cs=World.tcs, H=World.HALF-2, n=Math.round(2*H/cs), cell=(x,z)=>clamp(Math.floor((z+H)/cs),0,n-1)*n+clamp(Math.floor((x+H)/cs),0,n-1);
    return World.astar(this.tnav,n,cell(x0,z0),cell(x1,z1)).map(c=>[(c%n+0.5)*cs-H,(((c/n)|0)+0.5)*cs-H]);
  },

  /* ---------- الكاميرا والرسم ---------- */
  camera(v){
    const tank=v.kind==='tank';
    const yaw=tank?Player.yaw:v.yaw+this.look[0], pitch=tank?Player.pitch:v.pitch*0.8+this.look[1];
    if(this.sight&&v===Player.vehicle){ /* من عين المنظار: فوق البرج للدبابة، ومن المقدمة للطائرة */
      const f=forward(yaw,pitch), k=tank?0.6:6.5, sh=Player.shake*0.5;
      return {x:v.x+f[0]*k,y:v.y+(tank?3.5:0.3)+f[1]*k,z:v.z+f[2]*k,yaw:yaw+(Math.random()-0.5)*sh,pitch:pitch+(Math.random()-0.5)*sh,roll:0,fov:1.25/1.15}; }
    const dist=tank?10:17, f=forward(yaw,pitch), o=[v.x,tank?v.y+3.6:v.y+3.4,v.z];
    let p=[o[0]-f[0]*dist,o[1]-f[1]*dist+(tank?1:1.2),o[2]-f[2]*dist]; const floor=World.height(p[0],p[2])+0.8; if(p[1]<floor) p[1]=floor;
    const d=[p[0]-o[0],p[1]-o[1],p[2]-o[2]], l=Math.hypot(...d)||1, h=World.ray(o,d.map(q=>q/l),l);
    if(h){ const k=Math.max(2.5,h.t-0.4)/l; p=[o[0]+d[0]*k,o[1]+d[1]*k,o[2]+d[2]*k]; }
    const sh=Player.shake;
    return {x:p[0],y:p[1],z:p[2],yaw:yaw+(Math.random()-0.5)*sh,pitch:pitch+(Math.random()-0.5)*sh,roll:tank?0:v.roll*0.3,fov:tank?1.15:1.2+(Input.boost?0.12:0)};
  },
  render(cam){
    const limit={low:28,medium:55,high:130}[Settings.d.models], shadows=Settings.d.shadows;
    for(const t of this.tanks){
      if(t.stored||(this.sight&&t===Player.vehicle)) continue;
      const d=Math.hypot(t.x-cam.x,t.z-cam.z); if(d>230||!Game.seen(t.x,t.y+1.5,t.z,7)) continue;
      const P=this.parts[t.team], dark=t.dead?-0.72:(t.flash||0);
      const fx=-Math.sin(t.yaw)*2.5, fz=-Math.cos(t.yaw)*2.5, tilt=World.terr?Math.atan2(World.height(t.x+fx,t.z+fz)-World.height(t.x-fx,t.z-fz),5):0;
      const root=M.chain(M.t(t.x,t.y,t.z),M.ry(t.yaw),M.rx(tilt)), body=M.mul(root,M.t(0,t.dead?-0.12:Math.sin(t.phase*4)*0.012*(Math.abs(t.v)>0.5),0));
      const tur=t.dead?M.chain(body,M.t(0.25,1.55,0.5),M.ry(t.turret+0.5),M.rz(0.2),M.rx(-0.08)):M.chain(body,M.t(0,1.68,0.2),M.ry(t.turret));
      const A=t.apc?this.apc[t.team]:P, at=t.apc?M.chain(body,M.t(0,2.0,0.5),M.ry(t.turret+(t.dead?0.5:0))):tur;
      draw(t.apc?this.apcWheels[Math.floor(Math.abs(t.phase)*7)&3]:this.tracks[Math.floor(Math.abs(t.phase)*30)&3],root,1,t.dead?-0.6:0); draw(A.hull,body,1,dark); draw(A.turret,at,1,dark);
      if(d<limit){ draw(A.hullD,body,1,dark); draw(A.turretD,at,1,dark); }
      if(!t.dead&&d<45&&(t.driver||!t.empty)) Soldiers.crew(M.chain(t.apc?at:tur,M.t(t.apc?0.25:0.5,t.apc?0.42:0.62,t.apc?0.35:0.55)),t.driver?t.driver.name:t.name,t.team);
      if(shadows){ blend(true); draw(this.soft,M.chain(M.t(t.x-0.7,t.y+0.05,t.z-0.6),M.ry(t.yaw),M.s(2.7,1,4.6)),0.62); blend(false); }
    }
    for(const j of this.jets){
      if(j.stored||(this.sight&&j===Player.vehicle)) continue;
      if(Math.hypot(j.x-cam.x,j.z-cam.z)>330||!Game.seen(j.x,j.y,j.z,8)) continue;
      const J=this.jetMesh[j.team], m=M.chain(M.t(j.x,j.y,j.z),M.ry(j.yaw),M.rx(j.pitch),M.rz(j.roll));
      draw(J.body,m,1,j.dead?-0.72:(j.flash||0));
      if(j.state==='parked') for(const [a,b] of [[0,-3.5],[-1.4,1.5],[1.4,1.5]]){ const c=Math.cos(j.yaw), s=Math.sin(j.yaw); draw(this.gear,M.t(j.x+a*c+b*s,j.y-1.75,j.z-a*s+b*c)); }
      else if(!j.dead){ blend(true,true); draw(J.flame,m,0.75+Math.random()*0.25); blend(false); }
      if(shadows&&Math.abs(j.x)<128&&Math.abs(j.z)<128&&!World.terr){ blend(true); draw(this.soft,M.chain(M.t(j.x-(j.y-1.75)*0.9,0.07,j.z-(j.y-1.75)*0.8),M.ry(j.yaw),M.s(4.2,1,6.2)),0.35); blend(false); }
    }
  },
  /* آثار التكاثف خلف الطائرات */
  renderTrails(){
    if(Settings.d.effects==='off') return;
    const g=new Geo(), life=Settings.d.quality==='low'?2.5:4.5;
    for(const j of this.jets) if(!j.dead) for(let i=0;i<j.trail.length-1;i++){
      const a=j.trail[i], b=j.trail[i+1]; if(b.t>life) break;
      for(const side of [-1.1,1.1]){
        const P=(p,e)=>{ const w=0.18+p.t*0.55; return [p.x+p.rx*(side+e*w),p.y,p.z+p.rz*(side+e*w)]; }, al=p=>[0.5*(1-p.t/life)*Math.min(1,p.t*6),0,0];
        const A=P(a,-1), B=P(a,1), C=P(b,1), D=P(b,-1), ca=al(a), cb=al(b);
        for(const [p,c] of [[A,ca],[B,ca],[C,cb],[A,ca],[C,cb],[D,cb]]) g.v(p,[0,1,0],c,12);
      }
    }
    if(!g.a.length) return;
    gl.bindBuffer(gl.ARRAY_BUFFER,this.trailBuf); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(g.a),gl.DYNAMIC_DRAW);
    blend(true); draw({b:this.trailBuf,n:g.a.length/10}); blend(false);
  }
};
