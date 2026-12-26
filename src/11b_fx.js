/* ===================== الانفجارات، تشوش الشاشة، وآثار المقذوفات المضيئة ===================== */
const Boom={
  shock:0, flash:0, glow:0,
  /* كل انفجار: وميض ونار وغبار ودخان وصوت واهتزاز؛ والقريب منه يشوّش الرؤية مؤقتاً */
  at(p,r,opts={}){
    const desert=World.name==='desert', dust=desert?[0.8,0.66,0.45]:[0.62,0.57,0.5];
    FX.fire(p,r*0.34,0.4); FX.fire([p[0],p[1]+0.4,p[2]],r*0.5,0.14);
    for(let i=0;i<8;i++) FX.smoke(p.map(v=>v+(Math.random()-0.5)*r*0.45),0.5+Math.random()*0.6,1.5,[0.24,0.21,0.19]);
    if(p[1]<4) for(let i=0;i<10;i++){ const a=i*0.63; FX.smoke([p[0]+Math.cos(a)*r*0.45,0.3,p[2]+Math.sin(a)*r*0.45],0.7+Math.random()*0.5,2,dust); }
    FX.burst(p,[0,1,0],[1,0.75,0.25],opts.big?34:18,10);
    const d=Math.hypot(p[0]-Player.x,p[1]-Player.y-1,p[2]-Player.z), near=clamp(1-(d-r)/(r*2.2),0,1);
    if(Game.state==='play'&&Player.alive){
      if(d<180) Player.shake=Math.min(0.075,Player.shake+(near>0?0.02+near*0.045:0.006*(1-d/180)+0.002));
      if(Settings.d.shock&&near>0){ this.shock=Math.max(this.shock,near); this.flash=Math.max(this.flash,near*0.55); if(Settings.d.vibrate&&navigator.vibrate) try{ navigator.vibrate(20+near*60|0); }catch(_){} }
    }
    if(!opts.silent) Sound.at(opts.big?'bigboom':'boom',p[0],p[2],1,p[1]);
  },
  /* وميض أصفر خيالي عند إطلاق صاروخ */
  launch(from,mine){ FX.fire(from,1.1,0.16); FX.burst(from,[0,0.5,0],[1,0.85,0.2],14,6); if(mine) this.glow=1; },
  update(dt){
    this.shock=Math.max(0,this.shock-dt*0.85); this.flash=Math.max(0,this.flash-dt*3); this.glow=Math.max(0,this.glow-dt*4);
    const on=Settings.d.shock&&Game.state==='play', s=on?this.shock:0, blur=s>0.03?`blur(${(s*2.6).toFixed(1)}px) saturate(${(1-s*0.6).toFixed(2)})`:'';
    if(canvas.style.filter!==blur) canvas.style.filter=blur;
    $('shock').style.opacity=(s*0.9).toFixed(2); $('flash').style.opacity=on?this.flash.toFixed(2):0; $('glow').style.opacity=Game.state==='play'?(this.glow*0.6).toFixed(2):0;
  }
};
/* ذيل أصفر كالمذنب خلف كل مقذوف، يتلاشى تدريجياً */
const Trails={
  list:[],
  add(b){ const big=b.w.kind==='rocket', T={pts:[{p:b.p.slice(),t:0}],life:big?0.55:b.w.kind==='grenade'?0.3:0.09,w:big?0.34:b.w.kind==='grenade'?0.09:0.045,done:false}; b.trail=T; this.list.push(T); if(this.list.length>140) this.list.shift(); },
  push(T,p){ T.pts.unshift({p:p.slice(),t:0}); if(T.w>0.2) FX.fire(p,T.w*1.3,0.07); /* رأس متوهج يبين حتى لو كان الصاروخ مبتعداً عنك */ },
  update(dt){ for(let i=this.list.length-1;i>=0;i--){ const T=this.list[i]; for(const q of T.pts) q.t+=dt; while(T.pts.length&&T.pts[T.pts.length-1].t>T.life+(T.pts.length<3?0.05:0)) T.pts.pop(); if(!T.pts.length) this.list.splice(i,1); } },
  render(cam){
    if(!this.list.length) return; const g=new Geo(), up=[0,1,0];
    for(const T of this.list) for(let i=0;i<T.pts.length-1;i++){
      const A=T.pts[i], B=T.pts[i+1], a=A.p, b=B.p, d=[a[0]-b[0],a[1]-b[1],a[2]-b[2]], e=[cam.x-a[0],cam.y-a[1],cam.z-a[2]];
      let s=[d[1]*e[2]-d[2]*e[1],d[2]*e[0]-d[0]*e[2],d[0]*e[1]-d[1]*e[0]]; const l=Math.hypot(...s); if(l<1e-5) continue; s=s.map(v=>v/l);
      const ka=clamp(1-A.t/T.life,0,1), kb=clamp(1-B.t/T.life,0,1);
      for(const [width,col] of [[T.w,[1,0.66,0.05]],[T.w*0.4,[1,0.95,0.6]]]){
        const P=(p,k,sg)=>[p[0]+s[0]*sg*width*(0.25+k*0.75),p[1]+s[1]*sg*width*(0.25+k*0.75),p[2]+s[2]*sg*width*(0.25+k*0.75)], ca=col.map(v=>v*ka), cb=col.map(v=>v*kb);
        const q=[[P(a,ka,-1),ca],[P(a,ka,1),ca],[P(b,kb,1),cb],[P(a,ka,-1),ca],[P(b,kb,1),cb],[P(b,kb,-1),cb]];
        for(const [p,c] of q) g.v(p,up,c,1);
      }
    }
    if(!g.a.length) return; const n=FX.flush(g); blend(true,true); draw({b:FX.buf,n}); blend(false);
  }
};
