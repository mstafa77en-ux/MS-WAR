/* ===================== الوقفات: وقوف، قرفصاء، انبطاح ===================== */
const STANCE={
  stand:{h:1.75,eye:1.6,head:1.64,body:1.46,aim:1.2,speed:1},
  crouch:{h:1.2,eye:1.05,head:1.1,body:0.95,aim:0.75,speed:0.5},
  prone:{h:0.65,eye:0.48,head:0.45,body:0.42,aim:0.32,speed:0.22}
};
const Stance={
  set(name){ const S=STANCE[name]; Player.stance=name; Player.height=S.h; Player.aimY=S.aim; this.buttons(); },
  reset(){ Player.prevStance='stand'; Player.eye=STANCE.stand.eye; this.set('stand'); },
  fits(name){ return !World.hitsBox(Player.x-Player.half,Player.y+0.01,Player.z-Player.half,Player.x+Player.half,Player.y+STANCE[name].h,Player.z+Player.half); },
  /* الضغط على الزر نفسه مرة ثانية يرجّع الوقفة السابقة */
  toggle(name){
    if(!Player.alive||Player.vehicle) return false;
    const back=Player.stance===name, to=back?Player.prevStance:name;
    if(!this.fits(to)) return false;
    Player.prevStance=back?'stand':Player.stance; this.set(to); return true;
  },
  buttons(){ for(const n of ['crouch','prone']) $(n).classList.toggle('on',Player.stance===n); }
};

/* ===================== مربع ظهور المركبات عند القاعدة ===================== */
const Pad={
  HALF:2.6, pos:{}, meshes:{}, inside:false, open:false, msgT:0,
  /* مكان فارغ قرب قاعدة الفريق، محسوب بنفس الطريقة على كل الأجهزة */
  find(team){
    if(Bases.on&&(Match.mode==='tdm'||Match.mode==='conquest'||Match.mode==='online')) return Bases.pad(team);
    const list=World.spawns[team], bx=list.reduce((a,s)=>a+s[0],0)/list.length, bz=list.reduce((a,s)=>a+s[1],0)/list.length, m=team==='red'?1:-1, lim=World.HALF-10;
    for(let r=6;r<70;r+=2) for(let k=0;k<24;k++){
      const a=k*Math.PI/12, x=Math.round(bx+Math.cos(a)*r*m), z=Math.round(bz+Math.sin(a)*r);
      if(Math.abs(x)>lim||Math.abs(z)>lim||World.height(x,z)>0.3||World.hitsBox(x-7,0.4,z-6,x+7,3,z+6)) continue;
      if(Vehicles.all.some(v=>!v.stored&&Math.hypot(v.x-x,v.z-z)<13)) continue;
      return {x,z};
    }
    return {x:bx,z:bz};
  },
  reset(){
    this.close(); this.inside=false; this.pos={};
    if(Match.mode==='demo'&&Vehicles.mode==='demo') return;
    const dyn=World.dynamic; World.dynamic=[];
    for(const team of ['red','blue']) this.pos[team]=this.find(team);
    World.dynamic=dyn;
  },
  is(v,kind){ return kind==='apc'?!!v.apc:v.kind===kind&&!v.apc; },
  count(kind,team=Player.team){ return Vehicles.all.filter(v=>v.stored&&!v.off&&this.is(v,kind)&&v.team===team).length; },
  /* إظهار مركبة من المخزن على المربع */
  deploy(v){
    const p=this.pos[v.team]; if(!p) return;
    const yaw=v.team==='red'?-Math.PI/2:Math.PI/2;
    /* حطام قديم فوق المربع يُزال */
    for(const q of Vehicles.all) if(q.dead&&!q.stored&&Math.hypot(q.x-p.x,q.z-p.z)<7){ q.stored=true; World.dynamic=World.dynamic.filter(b=>b.owner!==q); }
    Object.assign(v,{rockets:Vehicles.RMAX,reloads:Vehicles.RELOADS,reloadT:0,stored:false,dead:false,empty:true,driver:null,hp:v.max,x:p.x,z:p.z,yaw,y:World.height(p.x,p.z)+(v.kind==='tank'?0:1.75),state:v.kind==='tank'?'ground':'parked',speed:0,v:0,turret:0,pitch:0,roll:0,deadT:0,net:null,home:{x:p.x,z:p.z,yaw}});
    v.trail.length=0;
    if(v.kind==='tank'){ Vehicles.placeBoxes(v); World.dynamic.push(...v.boxes); }
    FX.burst([v.x,1.5,v.z],[0,1,0],[1,0.85,0.3],30,9);
  },
  busy(){ const p=this.pos[Player.team]; return !p||Vehicles.all.some(v=>!v.stored&&!v.dead&&Math.hypot(v.x-p.x,v.z-p.z)<7); },
  choose(kind){
    const v=Vehicles.all.find(q=>q.stored&&!q.off&&this.is(q,kind)&&q.team===Player.team);
    if(!v) return this.message('padNone');
    if(this.busy()) return this.message('padBusy');
    Sound.play('reload');
    if(Match.mode==='online') Net.send({t:'vspawn',kind}); else this.spawnFor(v);
    this.close();
  },
  /* تظهر المركبة ويُنقل اللاعب بجانبها حتى يركبها */
  spawnFor(v){
    this.deploy(v);
    /* على بعد كافٍ لرؤية المركبة كاملة، وضمن مسافة زر الركوب */
    const h=Player.half, far=[[0,1],[0,-1],[-1,0],[1,0]].map(([ax,az])=>[v.x+ax*6.2,v.z+az*6.2]).find(([x,z])=>!World.hitsBox(x-h,0.05,z-h,x+h,1.8,z+h));
    const s=far||Vehicles.exitSpot(v); if(s){ Player.x=s[0]; Player.z=s[1]; Player.y=World.height(s[0],s[1])+0.001; Player.vx=Player.vz=0; Player.yaw=Math.atan2(-(v.x-s[0]),-(v.z-s[1])); Player.pitch=0; }
  },
  message(k){ $('vmsg').textContent=t(k); this.msgT=2.5; },
  show(){ this.open=true; $('vmsg').textContent=''; this.fill(); $('vmenu').hidden=false; },
  close(){ this.open=false; $('vmenu').hidden=true; },
  fill(){ $('v_apc').hidden=Match.mode==='online'||!Bases.on||Match.mode==='training'; for(const kind of ['tank','jet','apc']){ const n=this.count(kind), b=$('v_'+kind), s=t(kind)+' ×'+n; if(b.textContent!==s) b.textContent=s; b.disabled=!n; } },
  update(dt){
    const p=this.pos[Player.team], on=!!p&&Game.state==='play'&&Player.alive&&!Player.vehicle&&Math.abs(Player.x-p.x)<this.HALF&&Math.abs(Player.z-p.z)<this.HALF&&Player.y<1.5+World.height(p.x,p.z);
    if(on&&!this.inside) this.show(); else if(!on&&this.open) this.close();
    this.inside=on;
    if(this.open){ this.fill(); if(this.msgT>0&&(this.msgT-=dt)<=0) $('vmsg').textContent=''; }
  },
  mesh(team){
    if(this.meshes[team]) return this.meshes[team];
    const g=new Geo(), H=this.HALF, c=TEAMS[team].c, gold=[1,0.82,0.15];
    g.quad([[-H,0.07,H],[H,0.07,H],[H,0.07,-H],[-H,0.07,-H]],c.map(v=>v*0.9),1);
    for(const s of [-1,1]){ g.box(0,0.1,s*H,H*2+0.3,0.08,0.3,gold,1); g.box(s*H,0.1,0,0.3,0.08,H*2+0.3,gold,1); }
    for(const x of [-H,H]) for(const z of [-H,H]){ g.box(x,0.6,z,0.16,1.2,0.16,[0.2,0.2,0.22]); g.box(x,1.28,z,0.24,0.18,0.24,gold,1); }
    /* إشارة + في الوسط */
    g.box(0,0.09,0,2.2,0.03,0.5,[1,1,1],1); g.box(0,0.09,0,0.5,0.03,2.2,[1,1,1],1);
    return this.meshes[team]=g.mesh();
  },
  render(){ for(const team in this.pos){ const p=this.pos[team]; draw(this.mesh(team),M.t(p.x,0,p.z)); } },
  marker(vp){
    const el=$('padtag'), p=this.pos[Player.team], d=p?Math.hypot(p.x-Player.x,p.z-Player.z):0;
    const show=!!p&&Game.state==='play'&&!Player.vehicle&&d>4&&d<90, q=show&&project(vp,p.x,2.6,p.z);
    el.hidden=!show||!q[2]; if(el.hidden) return;
    el.textContent=t('padTag')+' '+Math.round(d)+'m'; el.style.transform=`translate(${q[0]}px,${q[1]}px) translate(-50%,-100%)`;
  }
};

/* ===================== صاروخ الأركيد: يطير مرئياً نحو المركبة المحددة ويلحقها ===================== */
const Seek={
  center:T=>[T.x, T.kind==='tank'?1.5:T.y, T.z],
  steer(b,dt){
    const T=b.homing, c=this.center(T), dx=c[0]-b.p[0], dz=c[2]-b.p[2], h=Math.hypot(dx,dz);
    /* يرتفع قوساً ثم ينقضّ، حتى يعبر فوق السواتر */
    const dy=c[1]+Math.min(h*0.22,18)-b.p[1], l=Math.hypot(dx,dy,dz)||1, top=T.kind==='tank'?55:95;
    b.speed=Math.min(top,(b.speed||28)+50*dt);
    const k=h<14?1:Math.min(1,dt*5);
    for(let j=0;j<3;j++) b.v[j]=lerp(b.v[j],[dx,dy,dz][j]/l*b.speed,k);
    const s=Math.hypot(...b.v)||1, dir=b.v.map(v=>v/s), wall=h>14&&World.ray(b.p,dir,8);
    /* لا نعتبر صناديق الهدف نفسه ساتراً */
    if(wall&&!wall.target&&wall.t<h-6) b.v[1]+=140*dt;
  },
  /* يرجع true إذا انتهى الصاروخ */
  step(b,dt){
    const T=b.homing; this.steer(b,dt);
    const s=Math.hypot(...b.v)||0.001, dir=b.v.map(v=>v/s), c=this.center(T);
    let k=Vehicles.rayHit(T,b.p,dir,s*dt);
    if(k===null&&Math.hypot(c[0]-b.p[0],c[1]-b.p[1],c[2]-b.p[2])<Math.max(2.4,s*dt)) k=0;
    if(k!==null){
      const point=[0,1,2].map(i=>b.p[i]+dir[i]*k); Trails.push(b.trail,point);
      FX.fire(point,2.6,0.5); FX.burst(point,[0,1,0],[1,0.9,0.3],24,12);
      Projectiles.impact({point,normal:dir.map(v=>-v),vehicle:T},b); return true;
    }
    for(let j=0;j<3;j++) b.p[j]+=b.v[j]*dt;
    Trails.push(b.trail,b.p); FX.smoke(b.p,0.34,0.8,b.glow||[0.75,0.73,0.7]);
    if(b.life<=0){ Projectiles.impact({point:b.p.slice(),normal:[0,1,0]},b); return true; }
    return false;
  }
};
