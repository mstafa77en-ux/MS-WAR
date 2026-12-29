/* ===================== أجواء الخرائط: حطام محترق، ثلج وغبار وأوراق ومطر، دخان ونار، وإضاءة كل خريطة ===================== */
/* ---------- الحطام: سيارات ودبابات وطائرات محروقة (مواقع ثابتة لكل خريطة، لها تصادم وظل) ---------- */
Object.assign(World,{
  burns:[],
  wrecks(g,gd,o){
    let seed=o.seed; const rnd=(a=0,b=1)=>{ seed=(seed*1664525+1013904223)>>>0; return a+(b-a)*(seed/4294967296); };
    const C=this.colliders, char=[0.085,0.075,0.07], soot=[0.16,0.14,0.13], rust=[0.27,0.14,0.08], ash=[0.11,0.1,0.09];
    this.burns=[];
    const col=(x,y,z,sx,sy,sz)=>{ this.boxes.push([x,y,z,sx,sy,sz]); C.push({min:[x-sx/2,y,z-sz/2],max:[x+sx/2,y+sy,z+sz/2]}); };
    const free=(x,z,hx,hz)=>{
      if(o.avoid&&o.avoid(x,z,Math.max(hx,hz))) return false;
      const near=(p,r)=>p.some(q=>Math.hypot(q[0]-x,q[1]-z)<r+Math.max(hx,hz));
      if(near((this.zones||[]).map(q=>[q.x,q.z]),10)||near((this.stations||[]).map(q=>[q.x,q.z]),5)||near(this.spawns.red,12)||near(this.spawns.blue,12)) return false;
      const veh=this.veh||{tank:Vehicles.TANK_AT,jet:Vehicles.JET_AT}, spots=[...veh.tank,...veh.jet]; if(near(spots,8)||near(spots.map(q=>[-q[0],q[1]]),8)) return false;
      for(const s of [-1,1]) for(const dx of [-1,1]) for(const dz of [-1,1]) if(this.height(x+dx*hx,z+dz*hz)>0.12) return false;
      return !C.some(b=>b.max[1]>0.06&&x+hx+1.6>b.min[0]&&x-hx-1.6<b.max[0]&&z+hz+1.6>b.min[2]&&z-hz-1.6<b.max[2]);
    };
    const scorch=(x,z,r)=>{ const n=10; for(let i=0;i<n;i++){ const a=i/n*6.283, b=(i+1)/n*6.283, ra=r*(0.8+0.35*Math.sin(i*2.7+x)), rb=r*(0.8+0.35*Math.sin((i+1)%n*2.7+x)); g.tri([[x,0.05,z],[x+Math.cos(b)*rb,0.05,z+Math.sin(b)*rb],[x+Math.cos(a)*ra,0.05,z+Math.sin(a)*ra]],[0,1,0],ash,3); } };
    const bits=(x,z,r,n)=>{ for(let i=0;i<n;i++){ const a=rnd(0,6.28), d=rnd(r*0.5,r), s=rnd(0.12,0.45); gd.box(0,0,0,s*1.6,s*0.3,s,rnd()<0.5?char:rust,8,false,M.chain(M.t(x+Math.cos(a)*d,s*0.18,z+Math.sin(a)*d),M.ry(rnd(0,6)),M.rz(rnd(-0.5,0.5)))); } };
    const KINDS={
      car(T,B){ B(0,0.62,0,1.9,0.55,4.1,rust); B(0,0.93,1.35,1.8,0.12,1.3,char,M.rx(0.22)); B(0,0.95,-1.55,1.8,0.1,0.9,soot);
        for(const s of [-0.85,0.85]) for(const z of [-0.95,0.05,0.8]) B(s,1.22,z,0.09,0.62,0.09,char); B(0,1.55,-0.08,1.82,0.09,1.85,soot,M.rz(0.04));
        B(0,0.98,-0.3,1.5,0.35,0.5,char); for(const [a,b,f] of [[-0.95,1.35,0],[0.95,1.35,0],[-0.95,-1.35,0],[0.95,-1.35,1]]) if(f) T.cyl(a+0.7,0.12,b-0.4,0.42,0.3,char,0,'y',10); else T.cyl(a,0.34,b,0.36,0.28,char,0,'x',10); },
      tank(T,B){ for(const s of [-1.45,1.45]){ B(s,0.55,0,0.62,0.95,6.2,char); for(let i=-2;i<=2;i++) T.cyl(s*1.23,0.46,i*1.2,0.4,0.14,soot,8,'x',10); }
        B(0,0.98,0,2.5,0.85,5.6,soot); B(0,1.28,2.6,2.5,0.5,1.1,rust,M.rx(0.45));
        const tur=M.chain(M.t(0.35,1.82,-0.5),M.ry(0.7),M.rz(0.16),M.rx(-0.05)); T.box(0,0,0,2.2,0.75,2.6,char,8,false,tur); T.box(0,0.48,-0.4,0.9,0.22,0.9,soot,8,false,tur);
        T.cyl(0,-0.02,2.5,0.14,2.5,soot,8,'z',10,tur); T.cyl(0,-0.34,4.2,0.14,1.3,rust,8,'z',10,M.chain(tur,M.rx(0.1))); T.box(-1.9,0.12,2.3,0.6,0.12,3,rust,8,false,M.ry(0.35)); },
      plane(T,B){ const f=M.chain(M.t(0,1.05,0),M.rx(0.1),M.rz(0.09)); T.lathe(0,0,0,[[-4.6,0.45],[-3.4,0.85],[-0.8,1.0],[1.8,0.9],[3.8,0.5],[5.1,0.08]],soot,8,12,1,1,'z',f);
        T.ball(0,0.75,1.9,0.5,0.45,1.2,char,9,10,f); T.cyl(0,0,-4.75,0.5,0.35,char,8,'z',12,f);
        T.box(3.0,-0.25,-0.5,4.4,0.18,2.1,rust,8,false,M.chain(f,M.rz(-0.16),M.ry(0.25))); T.box(-1.9,-0.3,-0.4,2.0,0.2,1.9,char,8,false,M.chain(f,M.rz(0.2)));
        T.box(-5.4,0.1,2.2,3.6,0.14,1.6,soot,8,false,M.chain(M.ry(0.9),M.rz(0.04))); T.box(0,1.45,-3.7,0.16,1.9,1.3,rust,8,false,M.chain(f,M.rx(-0.3))); for(const s of [-1,1]) T.box(s*1.5,0.1,-4,2,0.13,0.9,soot,8,false,M.chain(f,M.ry(s*0.35))); }
    };
    /* الأبعاد للتصادم: [نصف العرض، نصف الطول، الارتفاع] */
    const DIM={car:[1.05,2.15,1.25],tank:[1.8,3.15,1.95],plane:[1.1,4.9,1.9]};
    for(const [kind,count,range,burning] of o.list){
      let made=0;
      for(let i=0;i<count*220&&made<count;i++){
        const x=rnd(-range,range), z=rnd(-range,range), turn=(rnd(0,4)|0), [w,l,h]=DIM[kind], hx=turn%2?l:w, hz=turn%2?w:l;
        if(!free(x,z,hx,hz)) continue;
        const R=M.chain(M.t(x,0,z),M.ry(turn*1.5708));
        const put=geo=>({ box:(a,b,c,sx,sy,sz,col_,m=8,ao=false,xf=null)=>geo.box(a,b,c,sx,sy,sz,col_,m,ao,xf?M.mul(R,xf):R),
          cyl:(a,b,c,r,len,col_,m=0,axis='z',seg=10,xf=null)=>geo.cyl(a,b,c,r,len,col_,m,axis,seg,xf?M.mul(R,xf):R),
          lathe:(a,b,c,prof,col_,m,seg,sx,sy,axis,xf)=>geo.lathe(a,b,c,prof,col_,m,seg,sx,sy,axis,xf?M.mul(R,xf):R),
          ball:(a,b,c,rx,ry,rz,col_,m,seg,xf)=>geo.ball(a,b,c,rx,ry,rz,col_,m,seg,xf?M.mul(R,xf):R) });
        const T=put(g);
        /* صندوق بموضعه الخاص؛ التحويل الإضافي يدور حول مركزه */
        KINDS[kind](T,(a,b,c,sx,sy,sz,col_,rot)=>g.box(0,0,0,sx,sy,sz,col_,8,false,rot?M.chain(R,M.t(a,b,c),rot):M.chain(R,M.t(a,b,c))));
        col(x,0,z,hx*2,h,hz*2);
        scorch(x,z,Math.max(hx,hz)+1.4); bits(x,z,Math.max(hx,hz)+2.6,14);
        if(made<burning) this.burns.push({x,y:h+0.05,z,s:kind==='car'?0.8:1.2});
        made++;
      }
    }
  },
  /* مواقع الحطام لكل خريطة */
  cityWrecks(g,gd){
    const targets=[[-2,6],[3,-14],[-29.5,39],[-20.5,39],[-38,39],[-12,39],[-2,-20],[-25,37],[20,6],[0,40],[-40,-21],[-26,-31],[22.5,-30],[30,35],[-15,-40],[44,10],[0,-44]];
    const road=(x,z,r)=>{ const band=(v,c)=>Math.abs(Math.abs(v)-c)<6+r; return (Math.abs(x)<6+r||Math.abs(z)<6+r)||band(x,105)||band(z,105)||band(x,118)||[175,240].some(c=>band(x,c)||band(z,c))||targets.some(q=>Math.hypot(q[0]-x,q[1]-z)<5+r); };
    this.wrecks(g,gd,{seed:61229,avoid:road,list:[['car',4,48,2],['car',7,135,2],['tank',4,135,2],['plane',3,140,1]]});
  },
  desertWrecks(g,gd){ this.wrecks(g,gd,{seed:61230,list:[['tank',4,95,2],['tank',4,215,2],['plane',4,200,2],['car',6,120,3]]}); },
  snowWrecks(g,gd,roadDist){ this.wrecks(g,gd,{seed:61231,avoid:(x,z,r)=>roadDist(x,z)<6+r,list:[['car',6,110,3],['tank',5,190,3],['plane',3,230,2],['car',3,280,1]]}); }
});

/* ---------- الأجواء المتحركة: كلها تتحرك داخل كرت الشاشة فلا تثقل المعالج ---------- */
const Atmos={
  N:3200, prog:null, U:{}, buf:null, lines:null, snd:null,
  raining(){ return World.name==='city'&&Profile.d.weather==='rain'; },
  /* ألوان الضوء والضباب لكل خريطة */
  look(){
    if(this.raining()) return {sun:[0.55,0.6,0.7],amb:[0.9,0.95,1.02],fog:[0.47,0.52,0.58],fogK:1.55,over:1,wet:1};
    if(World.name==='desert') return {sun:[1.42,1.03,0.6],amb:[1.04,0.97,0.9],fog:World.fog,fogK:1,over:0,wet:0};
    if(World.name==='snow') return {sun:[1.16,1.02,0.86],amb:[0.94,0.99,1.1],fog:World.fog,fogK:1.1,over:0.3,wet:0};
    return {sun:[1.36,1.04,0.66],amb:[0.96,0.98,1.04],fog:World.fog,fogK:1,over:0,wet:0};
  },
  init(){
    this.prog=program(`attribute vec4 s; attribute float e; uniform mat4 uVP; uniform vec3 uCam,uBox,uVel; uniform float uT,uSize,uPx,uLen; uniform mediump float uKind; varying float vA,vS,vR,vD;
void main(){ vS=s.w; vR=mod(uT*(1.5+s.w*3.0)+s.w*20.0,6.2832); vec3 p; float size=uSize*(0.6+0.8*s.w); vA=1.0;
  if(uKind<4.5){
    p=s.xyz*uBox+uVel*(0.75+0.5*s.w)*uT;
    if(uKind<0.5) p+=vec3(sin(uT*1.3+s.w*40.0),0.0,cos(uT*1.1+s.w*31.0))*0.35;
    else if(uKind>1.5&&uKind<2.5) p+=vec3(sin(uT*1.7+s.w*40.0)*0.9,sin(uT*2.3+s.w*17.0)*0.35,cos(uT*1.4+s.w*23.0)*0.9);
    p=mod(p-uCam,uBox)-uBox*0.5+uCam;
    if(uKind>3.5){ float ph=fract(uT*2.2+s.w*7.0); p.y=0.04; size=uSize*(0.3+ph); vA=1.0-ph; }
    p-=normalize(uVel+vec3(0.0,0.0001,0.0))*uLen*e;
  } else {                       /* دخان ونار من مصدر واحد: uCam موضع المصدر */
    bool fire=uKind>5.5; float ph=fract(uT*(fire?1.5:0.13)+s.w);
    vec3 spread=(s.xyz-0.5)*(fire?0.9:0.7+ph*3.0);
    p=uCam+vec3(spread.x+(fire?0.0:ph*ph*5.0),ph*(fire?1.3:10.0),spread.z+(fire?0.0:ph*ph*2.0))*uBox.x;
    size=uSize*(fire?(1.0-ph*0.6):(0.5+ph*2.6)); vA=fire?1.0-ph:(1.0-ph)*min(1.0,ph*6.0);
  }
  gl_Position=uVP*vec4(p,1.0); vD=gl_Position.w;
  if(uKind<4.5) vA*=smoothstep(0.6,2.0,vD);
  gl_PointSize=clamp(size*uPx/max(vD,0.1),1.0,220.0); }`,
`precision mediump float; uniform vec4 uCol; uniform mediump float uKind; varying float vA,vS,vR,vD;
void main(){ vec2 q=gl_PointCoord-0.5; vec3 c=uCol.rgb; float a=uCol.a*vA;
  if(uKind>2.5&&uKind<3.5){ gl_FragColor=vec4(c,a); return; }
  float r=length(q)*2.0;
  if(uKind<0.5) a*=1.0-smoothstep(0.45,1.0,r);
  else if(uKind<1.5) a*=max(0.0,1.0-r)*max(0.0,1.0-r);
  else if(uKind<2.5){ float t=vR; vec2 p=vec2(q.x*cos(t)-q.y*sin(t),q.x*sin(t)+q.y*cos(t)); p.y*=1.9+1.4*abs(sin(t*0.7)); if(length(p)>0.46) discard;
    c=vS<0.35?vec3(0.33,0.52,0.18):(vS<0.7?vec3(0.78,0.5,0.14):vec3(0.62,0.27,0.1)); c*=0.75+0.35*step(0.0,p.y); }
  else if(uKind<4.5){ q.y*=2.6; float d=length(q)*2.0; a*=smoothstep(0.55,0.75,d)*(1.0-smoothstep(0.8,1.0,d)); }
  else if(uKind<5.5) a*=1.0-smoothstep(0.3,1.0,r);
  else { a*=1.0-smoothstep(0.1,1.0,r); c=mix(c,vec3(1.0,0.92,0.6),clamp(1.0-r*1.6,0.0,1.0)); }
  if(a<0.01) discard; gl_FragColor=vec4(c,a); }`,['s','e']);
    for(const n of ['uVP','uCam','uBox','uVel','uT','uSize','uPx','uLen','uKind','uCol']) this.U[n]=gl.getUniformLocation(this.prog,n);
    let seed=90210; const r=()=>{ seed=(seed*1664525+1013904223)>>>0; return seed/4294967296; };
    const pts=new Float32Array(this.N*5), ln=new Float32Array(this.N*10);
    for(let i=0;i<this.N;i++){ const v=[r(),r(),r(),r()]; pts.set([...v,0],i*5); ln.set([...v,0],i*10); ln.set([...v,1],i*10+5); }
    this.buf=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,this.buf); gl.bufferData(gl.ARRAY_BUFFER,pts,gl.STATIC_DRAW);
    this.lines=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,this.lines); gl.bufferData(gl.ARRAY_BUFFER,ln,gl.STATIC_DRAW);
  },
  layer(kind,count,o){
    const U=this.U, line=kind===3; gl.bindBuffer(gl.ARRAY_BUFFER,line?this.lines:this.buf);
    gl.vertexAttribPointer(0,4,gl.FLOAT,false,20,0); gl.vertexAttribPointer(1,1,gl.FLOAT,false,20,16);
    gl.uniform1f(U.uKind,kind); gl.uniform3fv(U.uCam,o.at); gl.uniform3fv(U.uBox,o.box); gl.uniform3fv(U.uVel,o.vel||[0,0,0]); gl.uniform1f(U.uSize,o.size); gl.uniform1f(U.uLen,o.len||0); gl.uniform4fv(U.uCol,o.col);
    const n=Math.min(this.N,Math.round(count)); gl.drawArrays(line?gl.LINES:gl.POINTS,0,line?n*2:n);
  },
  /* تُرسم بعد العالم (وداخل العدسة أيضاً) */
  render(vp,cam,vfov,time){
    if(!this.prog) this.init();
    const q=Game.quality().q, k=[1,1.6,2.6][q], U=this.U, at=[cam.x,cam.y,cam.z], T=time%600;
    gl.useProgram(this.prog); gl.disableVertexAttribArray(2); gl.disableVertexAttribArray(3); gl.enableVertexAttribArray(0); gl.enableVertexAttribArray(1);
    gl.uniformMatrix4fv(U.uVP,false,vp); gl.uniform1f(U.uT,T); gl.uniform1f(U.uPx,canvas.height/(2*Math.tan(vfov/2)));
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    /* دخان ونار الحطام القريب */
    for(const b of World.burns){ const d=Math.hypot(b.x-cam.x,b.z-cam.z); if(d>(q?200:130)) continue;
      this.layer(5,q?22:14,{at:[b.x,b.y,b.z],box:[b.s,0,0],size:1.5*b.s,col:[0.09,0.085,0.085,0.55]});
      gl.blendFunc(gl.SRC_ALPHA,gl.ONE); this.layer(6,q?20:12,{at:[b.x,b.y,b.z],box:[b.s,0,0],size:0.85*b.s,col:[1,0.45,0.08,0.85]}); gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA); }
    if(this.raining()){
      this.layer(3,800*k,{at,box:[30,18,30],vel:[2.5,-19,1],len:0.75,size:1,col:[0.78,0.84,0.95,0.42]});
      this.layer(4,160*k,{at,box:[22,1,22],size:0.34,col:[0.85,0.9,1,0.55]});
    } else if(World.name==='snow'){
      this.layer(0,650*k,{at,box:[34,18,34],vel:[0.7,-1.25,0.35],size:0.085,col:[1,1,1,0.95]});
      this.layer(0,250*k,{at,box:[70,30,70],vel:[0.9,-1.6,0.4],size:0.16,col:[0.95,0.97,1,0.75]});
    } else if(World.name==='desert'){
      this.layer(1,48*k,{at:[cam.x,cam.y-0.4,cam.z],box:[60,7,60],vel:[5.5,0.12,2],size:5.5,col:[0.86,0.68,0.44,0.34]});
      this.layer(0,300*k,{at,box:[24,8,24],vel:[6.5,0.25,2.4],size:0.04,col:[0.62,0.47,0.29,0.85]});
    } else {
      this.layer(2,110*k,{at:[cam.x,cam.y+1,cam.z],box:[30,10,30],vel:[2.6,-0.55,1.2],size:0.19,col:[1,1,1,1]});
    }
    gl.depthMask(true); gl.disable(gl.BLEND);
    gl.useProgram(prog); for(const a of Object.values(A)) gl.enableVertexAttribArray(a);
  },
  /* صوت المطر، وتظليل حواف الشاشة حسب الخريطة */
  update(){
    const rain=this.raining(), c=Sound.ctx;
    if(c&&rain&&!this.snd){ const s=c.createBufferSource(), hp=c.createBiquadFilter(), lp=c.createBiquadFilter(), g=c.createGain(); s.buffer=Sound.noise; s.loop=true; hp.type='highpass'; hp.frequency.value=900; lp.type='lowpass'; lp.frequency.value=7000; g.gain.value=0;
      s.connect(hp); hp.connect(lp); lp.connect(g); g.connect(Sound.bus.city); s.start(); this.snd=g; }
    if(this.snd){ const v=rain?(Game.state==='play'?0.13:0.05):0; if(this.sv!==v){ this.sv=v; this.snd.gain.setTargetAtTime(v,c.currentTime,0.4); } }
    const k=rain?'rain':World.name; if(this.vig!==k){ this.vig=k; $('vig').className=k; }
  }
};
