/* ===================== المعدات الستة (بترتيب الصور من 1 إلى 6) وسلاح القنص ===================== */
const WEAPONS={
  ak:{ n:['AK-47','AK-47'], num:1, dmg:24, vdmg:4, delay:0.1, mag:30, reload:2.1, speed:170, color:[1,0.8,0.35], kick:1.2, shake:0.015, spread:0.013, zoom:3, scope:'acog', sn:['منظار 4× بسهم أحمر','4x chevron'], muzzle:-0.78, auto:true },
  shotgun:{ n:['شوزن','Pump shotgun'], num:2, dmg:14, vdmg:1.5, pellets:8, delay:0.9, mag:6, reload:2.4, speed:110, color:[1,0.7,0.3], kick:3, shake:0.045, spread:0.06, zoom:1.4, scope:'holo', sn:['نقطة حمراء بحلقة','Holo ring'], muzzle:-0.72 },
  rpg:{ n:['RPG-7','RPG-7'], num:3, dmg:130, vdmg:420, delay:1, mag:1, reload:2.8, speed:48, gravity:2, splash:5, size:0.16, color:[1,0.6,0.2], kick:2.8, shake:0.055, spread:0, zoom:2.5, scope:'pgo', sn:['منظار قاذف أخضر مع المسافة','Launcher optic'], muzzle:-0.92, kind:'rocket' },
  at4:{ n:['AT4','AT4'], num:4, dmg:150, vdmg:500, delay:1.2, mag:1, reload:3.6, speed:70, gravity:1.5, splash:4.2, size:0.14, color:[1,0.75,0.35], kick:3.2, shake:0.06, spread:0, zoom:2, scope:'ring', sn:['حلقات برتقالية مع المسافة','Ring sight'], muzzle:-0.62, kind:'rocket', slow:0.9 },
  grenade:{ n:['قنبلة M26','M26 grenade'], num:5, dmg:140, vdmg:220, delay:1.1, mag:4, reload:2.5, speed:21, gravity:14, splash:6, size:0.13, color:[0.3,0.36,0.2], kick:0, shake:0.01, spread:0, zoom:1.3, scope:'arc', sn:['أقواس رمي مع المسافة','Throw sight'], muzzle:-0.4, kind:'grenade' },
  minigun:{ n:['ميني كن','Minigun'], num:6, dmg:13, vdmg:3, delay:0.055, mag:150, reload:4.2, speed:170, color:[1,0.85,0.4], kick:0.45, shake:0.011, spread:0.032, zoom:1.8, scope:'web', sn:['شبكة دائرية مضادة','Spider ring'], muzzle:-0.93, auto:true, slow:0.72, spin:0.35 },
  sniper:{ n:['قنّاص M24','M24 sniper'], num:7, dmg:92, vdmg:10, delay:1.5, mag:5, reload:3.4, speed:340, color:[1,0.9,0.6], kick:3.4, shake:0.05, spread:0.05, ads:0.02, zoom:1.6, scope:'iron', sn:['تصويب حديدي','Iron sights'], muzzle:-1.12, slow:0.92, range:500 }
};
for(const [id,w] of Object.entries(WEAPONS)){ w.id=id; w.gravity=w.gravity||0; w.splash=w.splash||0; w.size=w.size||0.045; w.pellets=w.pellets||1; }
const WEAPON_IDS=Object.keys(WEAPONS);
const DEFAULT_LOADOUT=['ak','shotgun','rpg'];
/* «أصلي» = ألوان الصور المرجعية، والبقية تلوين يُفتح بالتقدم */
const SKINS={ steel:{lv:1}, desert:{lv:2,metal:[0.62,0.52,0.34],wood:[0.5,0.38,0.22]}, crimson:{lv:3,metal:[0.4,0.08,0.09],wood:[0.14,0.1,0.1]}, arctic:{lv:4,metal:[0.78,0.82,0.88],wood:[0.45,0.5,0.58]}, gold:{lv:6,metal:[0.9,0.7,0.22],wood:[0.3,0.14,0.08]} };
const FXCOL={ std:{lv:1,c:null}, violet:{lv:2,c:[0.75,0.4,1]}, lime:{lv:4,c:[0.6,1,0.15]} };
const colorOf=w=>(FXCOL[Profile.d.fx]||{}).c||w.color;

/* ===================== إدارة المعدات أثناء اللعب ===================== */
const SWAP_TIME=0.7;
const Weapons={
  spin:0, slot:0, equips:0, ammo:[], cool:0, reloading:false, reloadT:0, swapT:0, swapping:false, swapped:false, burstLeft:0, burstT:0, held:false, shots:0,
  get cfg(){ return WEAPONS[Profile.d.loadout[this.slot]]; },
  refill(){ this.ammo=Profile.d.loadout.map(id=>WEAPONS[id].mag); this.reloading=false; this.burstLeft=0; HUD.ammo(); },
  reset(){ this.slot=0; this.cool=0; this.swapping=true; this.swapped=true; this.swapT=SWAP_TIME/2; this.shots=0; this.refill(); },
    startReload(){ if(this.reloading||this.swapping||this.ammo[this.slot]===this.cfg.mag) return; this.reloading=true; this.reloadT=0; this.burstLeft=0; Sfx.reload()||Sound.play('reload'); HUD.ammo(); },
  update(dt){
    if(!Player.alive||Player.vehicle||Player.climb){ Input.swap=Input.reload=false; this.spin=0; Sound.stopShot('player'); return; }
    this.spin=clamp(this.spin+(Input.fire&&this.cfg.spin&&!this.reloading?dt:-dt)/(this.cfg.spin||0.35),0,1);
    if(!Input.fire||this.reloading||this.swapping) Sound.stopShot('player');
    this.cool-=dt;
    if(Input.swap){ Input.swap=false; if(!this.swapping){ this.swapping=true; this.swapped=false; this.swapT=0; this.reloading=false; this.burstLeft=0; Sound.play('swap'); } }
    if(Input.reload){ Input.reload=false; this.startReload(); }
    if(Player.healT>0) return; /* اليدان مشغولتان بالعلاج */
    if(this.swapping){ this.swapT+=dt; if(!this.swapped&&this.swapT>=SWAP_TIME/2){ this.slot=(this.slot+1)%3; this.swapped=true; HUD.ammo(); HUD.equip(); Sound.play('equip'); } if(this.swapT>=SWAP_TIME) this.swapping=false; return; }
    if(this.reloading){ this.reloadT+=dt; if(this.reloadT>=this.cfg.reload){ this.reloading=false; this.ammo[this.slot]=this.cfg.mag; HUD.ammo(); } return; }
    if(this.burstLeft>0){ this.burstT-=dt; if(this.burstT<=0){ this.burstLeft--; this.burstT=0.07; this.shoot(); } }
    /* الأسلحة غير الآلية تطلق طلقة لكل ضغطة، مع تكرار بطيء إن استمر الضغط */
    else if(Input.fire&&this.cool<=0&&(!this.cfg.spin||this.spin>=1)){
      if(this.ammo[this.slot]<=0){ this.startReload(); return; }
      this.cool=this.cfg.delay*(this.cfg.auto||!this.held?1:1.25);
      if(this.cfg.burst){ this.burstLeft=this.cfg.burst-1; this.burstT=0.07; }
      this.shoot();
    }
    this.held=Input.fire;
    if(this.ammo[this.slot]===0&&!this.reloading&&this.burstLeft<=0) this.startReload();
  },
  shoot(){
    const w=this.cfg; if(this.ammo[this.slot]<=0){ this.burstLeft=0; return; }
    const cam=Player.camera(), f=forward(Player.yaw,Player.pitch), eye=[cam.x,cam.y,cam.z], right=[Math.cos(Player.yaw),0,-Math.sin(Player.yaw)];
    const side=Player.aim>0.5?0.02:0.17;
    let from=[0,1,2].map(i=>eye[i]+f[i]*0.7+right[i]*side-(i===1?0.13:0));
    const d0=from.map((v,i)=>v-eye[i]), l0=Math.hypot(...d0);
    const range=w.range||150, aim=Combat.ray(eye,f,range,Player);
    if(Combat.ray(eye,d0.map(v=>v/l0),l0,Player) || (aim&&aim.t<1.4)) from=eye.slice();
    const to=aim?aim.point:eye.map((v,i)=>v+f[i]*range);
    const d=to.map((v,i)=>v-from[i]), l=Math.hypot(...d);
    const col=colorOf(w);
    const spread=w.ads!==undefined&&Player.aim>0.85?w.ads*0.04:w.spread*(w.pellets>1?1:(Player.aim>0.5?0.3:1)*(1+Player.moving*0.8));
    for(let p=0;p<w.pellets;p++){
      const vel=d.map(v=>(v/l+(Math.random()-0.5)*spread*2)*w.speed);
      if(w.gravity) vel[1]+=w.gravity*(l/w.speed)*0.5;
      const b=Projectiles.spawn(from,vel,w,Player,col);
      if(Match.mode==='online') Net.shot(w.id,from,vel,b.homing?b.homing.id:-1,b.seek);
    }
    this.ammo[this.slot]--; this.shots++; HUD.ammo(); Player.protect=0;
    ViewModel.fire(w); Player.shake=Math.min(Player.shake+w.shake,0.07); HUD.spread=Math.min(HUD.spread+4*w.kick,14);
    Player.pitch=clamp(Player.pitch+w.kick*0.0022,-1.45,1.45);
    if(w.kind==='rocket') Boom.launch(from,true);
    Sound.shot(w,'player');
    if(Settings.d.vibrate&&navigator.vibrate) try{ navigator.vibrate(w.kick>2?35:10); }catch(_){}
  }
};

/* ===================== اليدان والمعدات أمام الكاميرا (مجسمات وأنميشن) ===================== */
const HANDS={ sniper:[-0.005,-0.03,-0.4], ak:[-0.005,-0.03,-0.38], shotgun:[-0.005,-0.02,-0.4], rpg:[-0.005,-0.1,-0.36], at4:[-0.01,-0.08,-0.33], grenade:[-0.1,-0.04,0.0], minigun:[-0.04,0.1,-0.17] };
const ViewModel={
  parts:{}, arms:{}, heals:{}, detail:2, skin:null, kick:0, kickV:0, flash:0, swayX:0, swayY:0, runT:0, air:0, t:0,
  build(){
    const skin=[0.74,0.5,0.36], glove=[0.12,0.13,0.16], cuff=[0.9,0.55,0.15];
    const arm=(side,sleeve,straight)=>{ const g=new Geo(); const xf=straight?M.t(0,0,0):M.chain(M.rx(0.5),M.ry(side*0.5)), C=MAT.cloth;
      g.lathe(0,0,0,[[0.09,0.038],[0.15,0.052],[0.2,0.058],[0.34,0.066],[0.46,0.07],[0.5,0.082],[0.68,0.088]],sleeve,C,18,1,1,'z',xf);
      g.lathe(0,0,0,[[0.155,0.058],[0.163,0.064],[0.192,0.067],[0.2,0.062]],cuff,C,18,1,1,'z',xf); g.lathe(0,0,0,[[0.04,0.04],[0.07,0.044],[0.12,0.048],[0.16,0.05]],skin,0,18,1,1,'z',xf);
      for(const z of [0.27,0.41]) g.lathe(0,0,0,[[z,0.064],[z+0.012,0.071],[z+0.024,0.066]],sleeve.map(v=>v*0.8),C,18,1,1,'z',xf);
      g.ball(side*0.012,-0.005,0.025,0.048,0.056,0.066,glove,C,16,xf);
      for(let i=0;i<4;i++){ const y=0.036-i*0.026; g.cyl(-side*0.035,y,-0.034,0.013,0.075,glove,C,'x',10,xf); g.cyl(-side*0.07,y,-0.012,0.012,0.045,skin,0,'z',10,xf); g.ball(-side*0.07,y,-0.035,0.013,0.013,0.013,glove,C,8,xf); g.ball(-side*0.012,y,-0.036,0.015,0.012,0.012,[0.2,0.21,0.25],MAT.poly,8,xf); }
      g.cyl(-side*0.028,0.06,0.02,0.017,0.085,glove,C,'z',10,xf); g.ball(-side*0.032,0.06,-0.028,0.017,0.016,0.022,skin,0,8,xf);
      g.box(side*0.055,0.01,0.03,0.012,0.04,0.05,[0.3,0.32,0.36],MAT.gun,false,xf); g.box(side*0.0615,0.01,0.03,0.002,0.022,0.028,[0.3,0.9,0.6],1,false,xf);
      return g.mesh(); };
    for(const [team,c] of [['red',[0.45,0.13,0.11]],['blue',[0.11,0.2,0.45]],['none',[0.27,0.33,0.25]]]){ this.arms[team]=[arm(1,c),arm(-1,c)]; this.heals[team]=[arm(1,c,true),arm(-1,c,true)]; }
    this.detail=Game.quality().q?2:1;
    this.setSkin(Profile.d.skin);
    /* لفافة العلاج: أشرطة حول الساعد ولفافة باليد */
    const band=(z,cross)=>{ const g=new Geo(), white=[0.93,0.93,0.88]; g.lathe(0,0,0,[[z,0.054],[z+0.004,0.057],[z+0.02,0.057],[z+0.024,0.054]],white,MAT.cloth,20);
      if(cross){ g.box(0,0.059,z+0.012,0.03,0.003,0.01,[0.1,0.85,0.4],1); g.box(0,0.06,z+0.012,0.01,0.003,0.024,[0.1,0.85,0.4],1); } return g.mesh(); };
    this.bands=[0,1,2,3,4].map(i=>band(0.055+i*0.022,i===4));
    { const g=new Geo(), white=[0.95,0.95,0.9]; g.cyl(0,0,0,0.034,0.05,white,MAT.cloth,'x',18); g.cyl(0,0,0,0.012,0.054,[0.5,0.52,0.55],MAT.steel,'x',12); g.cyl(0,0,0,0.035,0.012,[0.1,0.75,0.38],MAT.cloth,'x',18); this.roll=g.mesh(); }
    { const g=new Geo(); g.box(0,0,0.5,0.036,0.004,1,[0.9,0.9,0.85],MAT.cloth); this.strip=g.mesh(); }
    this.flashMesh=[]; const g=new Geo();
    for(let i=0;i<4;i++){ const xf=M.rz(i*Math.PI/4); g.box(0,0,0,0.28,0.018,0.01,[1,0.85,0.5],1,false,xf); g.box(0,0,0,0.13,0.045,0.012,[1,0.95,0.75],1,false,xf); }
    g.box(0,0,0,0.06,0.06,0.06,[1,1,0.94],1); this.flashMesh=g.mesh();
  },
  setSkin(skin){ this.skin=skin;
    const free=p=>{ gl.deleteBuffer(p.body.b); gl.deleteBuffer(p.mag.b); };
    for(const p of Object.values(this.parts)){ free(p); free(p.lod); } this.parts={};
    for(const m of Object.values(Optics.meshes)) gl.deleteBuffer(m.b); Optics.meshes={};
    const make=(id,d)=>{ const {g,m}=weaponGeo(id,skin,d); return {body:g.mesh(),mag:m.mesh()}; };
    for(const id in WEAPONS) this.parts[id]=Object.assign(make(id,this.detail),{lod:make(id,0)}); },
  /* تغيير الجودة يعيد بناء المجسمات بالدقة المناسبة */
  setDetail(d){ if(d===this.detail) return; this.detail=d; if(this.skin!==null) this.setSkin(this.skin); },
  healRender(base,aspect,team){
    const W=Weapons, q=Game.quality().q, t=Player.healT, k=clamp(t/HEAL_TIME,0,1), in_=ease(clamp(t/0.4,0,1))*(1-ease(clamp((t-HEAL_TIME+0.35)/0.35,0,1)));
    const [right,left]=this.heals[team], narrow=aspect<1.5?0.85:1;
    /* الساعد الأيسر ممدود أمام الكاميرا واليمنى تلفّ حوله */
    const F=M.chain(M.t(lerp(-0.45,0.02,in_)*narrow,lerp(-0.55,-0.128,in_),-0.52),M.ry(-1.25),M.rx(0.12),M.rz(Math.sin(this.t*3)*0.03));
    const turn=ease(clamp((t-0.35)/(HEAL_TIME-0.7),0,1))*Math.PI*2*4, z=0.06+0.1*clamp((k-0.12)/0.75,0,1);
    const hand=xfP(F,[Math.cos(turn)*0.1,Math.sin(turn)*0.1,z]), rest=[lerp(0.5,hand[0],in_),lerp(-0.6,hand[1],in_),hand[2]];
    const R=M.chain(M.t(...rest),M.ry(1.05),M.rx(0.3),M.rz(Math.sin(turn)*0.25));
    const list=[[left,F],[right,R]], n=Math.floor(clamp((k-0.1)/0.75,0,1)*5+0.001);
    for(let i=0;i<n;i++) list.push([this.bands[i],F]);
    if(k<0.9){ const rp=xfP(F,[Math.cos(turn)*0.082,Math.sin(turn)*0.082,z]), wp=xfP(F,[Math.cos(turn-1)*0.055,Math.sin(turn-1)*0.055,z]);
      list.push([this.roll,M.chain(M.t(...rp),M.ry(-1.25),M.rx(turn))]);
      const d=[wp[0]-rp[0],wp[1]-rp[1],wp[2]-rp[2]], l=Math.hypot(...d)||0.001;
      list.push([this.strip,M.chain(M.t(...rp),M.ry(Math.atan2(d[0],d[2])),M.rx(-Math.asin(clamp(d[1]/l,-1,1))),M.s(1,1,l))]); }
    if(q) GearShadow.apply(list,[0,-0.18,-0.5],0.6,[0.35,0.8,0.48]);
    for(const [mesh,m] of list) draw(mesh,m);
  },
  fire(w){ this.kickV+=w.kick*5.5; this.flash=w.kind==='grenade'?0:0.06; this.flashRot=Math.random()*3; },
  update(dt){
    this.t+=dt; this.barrel=(this.barrel||0)+Weapons.spin*dt*32;
    this.kickV+=(-this.kick*260-this.kickV*24)*dt; this.kick+=this.kickV*dt; this.flash-=dt;
    const [lx,ly]=Player.lastLook||[0,0];
    this.swayX=approach(this.swayX,clamp(-lx*0.0016,-0.05,0.05),9,dt); this.swayY=approach(this.swayY,clamp(ly*0.0016,-0.05,0.05),9,dt);
    this.stow=Player.climb?Math.min(1,(this.stow||0)+dt*6):approach(this.stow||0,0,9,dt);
    this.runT=approach(this.runT,Player.running&&Player.ground&&!Input.fire&&!Weapons.reloading?1:0,9,dt);
    this.air=approach(this.air,Player.ground?0:clamp(-Player.vy*0.012,-0.07,0.09),8,dt);
  },
  /* اليدان تمسكان الحافة: تمتدان للأمام ثم تدفعان للأسفل */
  climbRender(aspect,team){
    const c=Player.climb, k=clamp(c.t/c.dur,0,1), [right,left]=this.heals[team], narrow=aspect<1.5?0.8:1;
    const reach=ease(clamp(k/0.2,0,1)), push=ease(clamp((k-(c.up?0.3:0.55))/0.55,0,1)), y=lerp(-0.62,c.up?-0.14:-0.2,reach)-push*0.55, z=lerp(-0.55,-0.72,reach)+push*0.22;
    for(const [arm,s,lag] of [[right,1,0],[left,-1,0.05]]) draw(arm,M.chain(M.t(s*0.27*narrow,y-lag*(1-push),z),M.ry(s*0.22),M.rx(0.3+push*0.55),M.rz(-s*0.35)));
  },
  render(aspect){
    const W=Weapons, w=W.cfg, p=this.parts[w.id], m=Player.moving, r=ease(this.runT), idle=1-m, a=ease(Player.aim);
    const lens=Optics.zoomOn()&&Optics.sight(w)?a:0;
    const bs=Math.sin(Player.bob), nade=w.kind==='grenade', mini=id=>w.id===id, bc=Math.abs(Math.cos(Player.bob)), still=1-a*0.8;
    let x=lerp(0.21,0,a)+this.swayX*still + bs*0.018*m*(1+r)*still, y=lerp(-0.235,-0.19,a)+this.swayY*still + (Math.sin(this.t*1.9)*0.006*idle - bc*0.018*m*(1+r))*still + this.air*still + Player.land*0.28, z=lerp(-0.56,-0.5,a);
    /* مع العدسة تبقى القطعة ظاهرة أسفل الشاشة بملحقها */
    const pipK=Optics.zoomOn()?Optics.of(w.id):null;
    if(!pipK) y-=lens*0.072;
    else { /* مع السكوب المركّب: السلاح ينزل حتى تبقى سكته تحت إطار العدسة */
      const k=ease(clamp((Player.aim-0.45)/0.4,0,1)), mt=Optics.MOUNT[w.id], tn=Math.tan((aspect>1.2?0.95:1.2)/2), top=-(Pip.R[pipK]*1.06+0.02)*tn*-(z+mt[2]); y=lerp(y,top-(mt[1]-0.06),k); x=lerp(x,-mt[0],k); }
    let rx=(this.swayY*1.2 + Math.sin(this.t*1.9+1)*0.008*idle)*still + this.air*0.9*still, ry=this.swayX*1.4*still, rz=bs*0.02*m*still;
    x=lerp(x,0.14+bs*0.05,r); y-=0.04*r; ry+=0.75*r; rx-=0.18*r; rz+=0.22*r;
    z+=this.kick*0.11; y+=this.kick*0.015*still; rx+=this.kick*0.17*still;
    /* التجهيز: القديمة تلف وتنزل، والجديدة تطلع بارتداد ولمعة */
    let glint=0;
    if(W.swapping){ const k=clamp(W.swapT/SWAP_TIME,0,1);
      if(k<0.5){ const u=ease(k*2); y-=u*0.42; x+=u*0.12; rz-=u*0.9; ry+=u*0.6; }
      else { const u=(k-0.5)*2, o=1-(1+2.4*Math.pow(u-1,3)+1.4*Math.pow(u-1,2)); y-=o*0.42; rz+=o*0.8; ry-=o*0.7; x+=o*0.04; glint=Math.sin(Math.PI*clamp((u-0.4)/0.6,0,1))*0.32; } }
    const heal=Player.healT>0?ease(clamp(Player.healT/0.3,0,1))*(1-ease(clamp((Player.healT-HEAL_TIME+0.25)/0.25,0,1))):0;
    y-=heal*0.6; rz+=heal*0.6; rx-=heal*0.4;
    /* التسلق: السلاح يُنزل على جنب ثم يرجع لليد */
    const stow=ease(clamp(this.stow||0,0,1)); y-=stow*0.8; x+=stow*0.25; rz-=stow*0.9; ry+=stow*0.5;
    let magY=0, magZ=0, [hx,hy,hz]=HANDS[w.id];
    if(mini('minigun')){ y-=0.09; z+=0.05; }
    if(mini('at4')||mini('rpg')){ y+=0.01; z+=0.08; }
    /* رمي القنبلة: تأرجح الذراع للأمام ثم سحب قنبلة جديدة */
    let thrown=0; if(nade){ y+=0.05; z+=0.1; const k=clamp(W.cool/w.delay,0,1); thrown=k>0.35?1:0; const sw2=Math.sin(Math.min(1,(1-k)*2.2)*Math.PI)*(k>0?1:0); z-=sw2*0.28; y+=sw2*0.1; rx-=sw2*0.9; }
    if(W.reloading){
      const k=W.reloadT/w.reload, tilt=ease(clamp(k/0.18,0,1))*ease(clamp((1-k)/0.18,0,1));
      rz+=tilt*0.55; rx+=tilt*0.22; x-=tilt*0.05; y+=tilt*0.03;
      const out=ease(clamp((k-0.18)/0.22,0,1))*(1-ease(clamp((k-0.55)/0.25,0,1)));
      const up=false; magY=-out*0.34; magZ=w.id==='rpg'?-out*0.3:out*0.06;
      if(w.id==='at4'){ y-=tilt*0.3; magY=0; magZ=0; }
      if(w.id==='shotgun'){ magY=0; magZ=Math.abs(Math.sin(k*18))*0.09*tilt; }
      if(w.id==='minigun'){ magY=0; magZ=0; }
      const grab=ease(clamp((k-0.05)/0.13,0,1))*(1-ease(clamp((k-0.82)/0.12,0,1)));
      hy=lerp(hy,(up?0.14:-0.14)+magY,grab); hz=lerp(hz,(up?0.07:-0.14)+magZ,grab);
    }
    const base=M.chain(M.t(x,y,z),M.ry(ry),M.rx(rx),M.rz(rz));
    gl.uniformMatrix4fv(U.uVP,false,M.persp(aspect>1.2?0.95:1.2,aspect,0.02,10));
    gl.uniform3f(U.uEye,0,0,0); gl.uniform1f(U.uFogD,0); gl.uniform3f(U.uSun,0.35,0.8,0.48); gl.uniform1f(U.uShadow,0); gl.uniform1f(U.uSmapOn,0); gl.uniform1f(U.uRefl,1);
    const team=Match.mode==='tdm'||Match.mode==='online'||Match.mode==='conquest'?Player.team:'none', arms=this.arms[team];
    if(Player.climb){ this.climbRender(aspect,team); if(stow>0.97) return; gl.uniformMatrix4fv(U.uVP,false,M.persp(aspect>1.2?0.95:1.2,aspect,0.02,10)); }
    if(Player.healT>0&&heal>0.98){ this.healRender(base,aspect,team); return; }
    if(Game.quality().q){ const list=[[p.body,base],[arms[0],M.mul(base,M.t(0.018,-0.09,0.035))],[arms[1],M.chain(base,M.t(hx-0.02,hy,hz),M.rz(-0.25))]];
      if(!nade&&w.id!=='rpg') list.push([p.mag,M.mul(base,M.t(0,magY,magZ))]);
      const k=Pip.key()?null:Optics.of(w.id); if(k){ const mt=Optics.MOUNT[w.id]; list.push([Optics.mesh(k),M.mul(base,M.t(mt[0],mt[1],mt[2]))]); }
      GearShadow.apply(list,xfP(base,[0,0,-0.2]),0.85,[0.35,0.8,0.48]); }
    draw(p.body,base,1,glint); if(!Pip.key()) Optics.draw(w.id,base,glint);
    if(w.id==='minigun') draw(p.mag,M.chain(base,M.rz(this.barrel||0)));
    else if(w.id==='shotgun') draw(p.mag,M.mul(base,M.t(0,0,magZ+(W.cool>0.25&&W.cool<0.6?0.09:0))));
    else if(nade){ if(!thrown&&W.ammo[W.slot]>0) draw(p.mag,M.mul(base,M.t(0,magY+0.01,-0.03))); }
    else if(w.id!=='rpg'||W.ammo[W.slot]>0||W.reloading) draw(p.mag,M.mul(base,M.t(0,magY,magZ)));
    draw(arms[0],M.mul(base,M.t(0.018,-0.09,0.035)));
    draw(arms[1],M.chain(base,M.t(hx-0.02,hy,hz),M.rz(-0.25)));
    gl.uniform1f(U.uSmapOn,0);
    if(Player.healT>0) this.healRender(base,aspect,team);
    if(this.flash>0){ gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA,gl.ONE); gl.depthMask(false);
      const k=w.kick>2?1.5:1; draw(this.flashMesh,M.chain(base,M.t(0,0.04,w.muzzle-0.04),M.rz(this.flashRot),M.s(k,k,1)),clamp(this.flash/0.06,0,1));
      gl.depthMask(true); gl.disable(gl.BLEND); }
  }
};
