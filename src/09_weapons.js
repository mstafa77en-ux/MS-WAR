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

/* مجسم كل قطعة: body ثابت و mag جزء متحرك (المخزن / الرأس الصاروخي / السبطانات الدوارة / القنبلة) */
function weaponGeo(id,skin){
  const g=new Geo(), m=new Geo(), S=SKINS[skin]||{};
  const metal=S.metal||[0.33,0.34,0.36], black=[0.07,0.07,0.08], gun=S.metal||[0.16,0.16,0.18], wood=S.wood||[0.62,0.3,0.18], wood2=wood.map(v=>v*0.72), silver=S.metal||[0.62,0.63,0.62], brown=S.wood||[0.3,0.18,0.12], olive=S.metal||[0.27,0.3,0.14], olive2=olive.map(v=>v*0.7), strap=[0.45,0.36,0.22];
  const B=(x,y,z,a,b,e,col,mat=8,geo=g,xf=null)=>geo.box(x,y,z,a,b,e,col,mat,false,xf);
  const X=(prof,w,col,mat=8,bev=0.008,x=0,geo=g)=>geo.prism(prof,x-w/2,x+w/2,col,mat,null,Math.min(bev,w*0.45));
  const L=(y,prof,col,mat=8,x=0,seg=14,geo=g)=>geo.lathe(x,y,0,prof,col,mat,seg);
  const tube=(a,b,col,r=0.008,geo=g)=>{ const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]], l=Math.hypot(...d), mid=[0,1,2].map(i=>(a[i]+b[i])/2);
    const xf=M.chain(M.t(...mid),M.ry(Math.atan2(d[0],d[2])),M.rx(-Math.asin(d[1]/l))); geo.lathe(0,0,0,[[-l/2,r],[l/2,r]],col,8,6,1,1,'z',xf); };
  const ring=(cy,cz,r,col,geo=g,axis='x')=>{ for(let i=0;i<12;i++){ const a=i/12*6.283, b=(i+1)/12*6.283; tube([0,cy+Math.sin(a)*r,cz+Math.cos(a)*r],[0,cy+Math.sin(b)*r,cz+Math.cos(b)*r],col,0.006,geo); } };
  const trigger=()=>{ X([[-0.1,-0.02],[-0.09,-0.07],[-0.02,-0.075],[-0.02,-0.062],[-0.08,-0.058],[-0.086,-0.02]],0.013,gun,8,0.003); X([[-0.048,-0.02],[-0.04,-0.02],[-0.05,-0.055],[-0.06,-0.052]],0.01,black,8,0.002); };
  switch(id){
    case 'ak':
      X([[-0.3,-0.022],[-0.3,0.062],[-0.25,0.078],[0.07,0.078],[0.11,0.05],[0.11,-0.022]],0.07,metal,8,0.012);
      for(let z=-0.22;z<0.06;z+=0.055) B(0,0.082,z,0.05,0.006,0.02,gun);
      X([[0.11,0.052],[0.2,0.038],[0.4,0.02],[0.42,-0.125],[0.37,-0.13],[0.25,-0.055],[0.11,-0.02]],0.052,wood,5,0.016);
      B(0,-0.05,0.422,0.056,0.16,0.012,gun);
      X([[-0.02,-0.02],[0.045,-0.02],[0.09,-0.155],[0.04,-0.17],[0.0,-0.1]],0.042,wood2,5,0.013); trigger();
      X([[-0.5,-0.012],[-0.5,0.045],[-0.3,0.052],[-0.3,-0.02],[-0.4,-0.028]],0.066,wood,5,0.018);
      L(0.072,[[-0.49,0.022],[-0.31,0.022]],wood2,5,0,10);
      B(0,0.05,-0.305,0.076,0.06,0.05,[0.86,0.86,0.87]);
      L(0.022,[[-0.74,0.014],[-0.5,0.017]],gun); L(0.072,[[-0.6,0.009],[-0.49,0.009]],silver); L(0.022,[[-0.79,0.021],[-0.74,0.021],[-0.73,0.015]],black);
      X([[-0.67,0.02],[-0.64,0.02],[-0.648,0.115],[-0.662,0.115]],0.014,gun,8,0.002); X([[-0.33,0.075],[-0.27,0.075],[-0.275,0.105],[-0.32,0.095]],0.032,gun,8,0.003);
      B(0.04,0.02,-0.04,0.008,0.012,0.14,gun); B(0.052,0.02,0.02,0.02,0.014,0.014,gun);
      /* المخزن المنحني */
      { const curve=[[-0.19,-0.022,-0.11,-0.022],[-0.2,-0.085,-0.12,-0.082],[-0.23,-0.145,-0.152,-0.132],[-0.28,-0.195,-0.21,-0.172]];
        for(let i=0;i<3;i++){ const a=curve[i], b=curve[i+1]; X([[a[0],a[1]],[a[2],a[3]],[b[2],b[3]],[b[0],b[1]]],0.042,gun,8,0.006,0,m); }
        X([[-0.285,-0.193],[-0.21,-0.17],[-0.215,-0.185],[-0.29,-0.21]],0.048,black,8,0.003,0,m); }
      break;
    case 'shotgun':
      X([[-0.22,-0.025],[-0.22,0.072],[0.04,0.072],[0.09,0.03],[0.07,-0.03]],0.064,silver,8,0.012);
      L(0.048,[[-0.72,0.019],[-0.22,0.02]],silver); L(0.001,[[-0.66,0.019],[-0.22,0.02]],gun); L(0.048,[[-0.726,0.012],[-0.72,0.012]],black);
      B(0,0.026,-0.64,0.022,0.05,0.04,gun); B(0,0.074,-0.71,0.008,0.014,0.012,gun); B(0,0.072,-0.33,0.01,0.008,0.22,gun);
      L(0.0,[[-0.5,0.031],[-0.47,0.038],[-0.31,0.038],[-0.29,0.03]],brown,5,0,12,m); for(let i=0;i<8;i++) L(0.0,[[-0.47+i*0.022,0.041],[-0.458+i*0.022,0.041]],brown.map(v=>v*0.6),5,0,12,m);
      X([[0.07,0.03],[0.2,0.012],[0.43,-0.03],[0.44,-0.16],[0.37,-0.165],[0.2,-0.065],[0.07,-0.03]],0.054,brown,5,0.018);
      B(0,-0.095,0.442,0.058,0.14,0.012,black); trigger(); B(0.034,0.035,-0.08,0.004,0.028,0.09,black);
      break;
    case 'rpg':
      L(0.03,[[-0.62,0.034],[0.18,0.036]],gun);
      L(0.03,[[-0.5,0.045],[-0.46,0.052],[-0.16,0.052],[-0.12,0.045]],wood,5); L(0.03,[[-0.1,0.046],[0.02,0.062],[0.14,0.046]],wood,5);
      for(const z of [-0.5,-0.33,-0.13,0.14]) L(0.03,[[z-0.008,0.056],[z+0.008,0.056]],black);
      L(0.03,[[0.18,0.036],[0.27,0.05],[0.38,0.082],[0.4,0.084]],black); L(0.03,[[0.4,0.062],[0.402,0.062]],[0.01,0.01,0.01],0);
      for(const z of [-0.36,-0.1]) X([[z-0.028,-0.02],[z+0.026,-0.02],[z+0.05,-0.15],[z,-0.16]],0.036,z<-0.2?wood2:wood2,5,0.012);
      X([[-0.4,-0.005],[-0.06,-0.005],[-0.06,-0.03],[-0.38,-0.03]],0.03,black); trigger();
      B(0,0.095,-0.46,0.012,0.08,0.02,gun); B(0,0.135,-0.46,0.038,0.01,0.01,gun); B(-0.045,0.09,-0.2,0.035,0.06,0.09,black); B(-0.045,0.135,-0.2,0.012,0.035,0.012,gun);
      /* الرأس الصاروخي: يختفي بعد الإطلاق ويُركّب عند التعبئة */
      L(0.03,[[-0.92,0.006],[-0.9,0.02],[-0.82,0.064],[-0.76,0.07],[-0.7,0.05],[-0.66,0.03],[-0.62,0.03]],S.metal||[0.33,0.35,0.16],8,0,14,m); L(0.03,[[-0.945,0.008],[-0.92,0.008]],silver,8,0,8,m); L(0.03,[[-0.668,0.036],[-0.65,0.036]],black,8,0,10,m);
      break;
    case 'at4':
      L(0.04,[[-0.55,0.066],[0.3,0.066]],olive,8,0,18);
      L(0.04,[[-0.62,0.092],[-0.6,0.098],[-0.55,0.08],[-0.53,0.066]],olive,8,0,8); L(0.04,[[-0.625,0.055],[-0.62,0.055]],black,0,0,12);
      L(0.04,[[0.3,0.066],[0.34,0.1],[0.39,0.104]],olive,8,0,8); L(0.04,[[0.392,0.06],[0.395,0.06]],black,0,0,12);
      for(const z of [-0.2,0.04]) L(0.04,[[z-0.012,0.07],[z+0.012,0.07]],[0.3,0.33,0.36],8,0,18);
      L(0.04,[[-0.43,0.069],[-0.41,0.069]],[0.95,0.75,0.1],0,0,18); for(const z of [-0.4,-0.02,0.26]) L(0.04,[[z-0.015,0.072],[z+0.015,0.072]],olive2,8,0,18);
      B(0,0.118,-0.13,0.042,0.028,0.4,olive2); B(0,0.14,-0.02,0.02,0.02,0.035,[0.8,0.1,0.08]); B(0,0.14,-0.33,0.03,0.035,0.03,black); B(0,0.14,0.08,0.03,0.035,0.03,black);
      for(let i=0;i<6;i++) B(-0.067,0.055,-0.36+i*0.035,0.004,0.008,0.022,[0.85,0.85,0.7],0);
      X([[-0.04,-0.022],[0.02,-0.022],[0.045,-0.13],[0.0,-0.14]],0.034,black,8,0.01); X([[-0.36,-0.022],[-0.3,-0.022],[-0.3,-0.11],[-0.345,-0.115]],0.03,olive2,8,0.01);
      { const pts=[[0.075,-0.005,-0.45],[0.085,-0.09,-0.3],[0.085,-0.125,-0.08],[0.085,-0.1,0.12],[0.075,-0.01,0.24]]; for(let i=0;i<4;i++) tube(pts[i],pts[i+1],strap,0.009); }
      break;
    case 'grenade': {
      const R=[[-0.075,0.018],[-0.065,0.042],[-0.038,0.058],[0.0,0.062],[0.035,0.054],[0.055,0.038]];
      m.lathe(0,0,0,R,olive,8,16,1,1,'y');
      for(const y of [-0.042,-0.012,0.02,0.045]){ const r=y<-0.02?0.058:y<0.03?0.0635:0.047; m.lathe(0,0,0,[[y-0.0025,r],[y+0.0025,r]],olive2,8,16,1,1,'y'); }
      for(let i=0;i<8;i++){ const a=i*0.785; for(let k=0;k<R.length-1;k++) tube([Math.cos(a)*(R[k][1]+0.001),R[k][0],Math.sin(a)*(R[k][1]+0.001)],[Math.cos(a)*(R[k+1][1]+0.001),R[k+1][0],Math.sin(a)*(R[k+1][1]+0.001)],olive2,0.0035,m); }
      m.lathe(0,0,0,[[0.055,0.038],[0.085,0.024],[0.095,0.024]],olive,8,12,1,1,'y'); m.lathe(0,0,0,[[0.095,0.018],[0.118,0.018]],gun,8,10,1,1,'y');
      tube([0,0.116,0],[0.04,0.1,0],gun,0.008,m); tube([0.04,0.1,0],[0.068,0.03,0],gun,0.008,m); tube([0.068,0.03,0],[0.066,-0.045,0],gun,0.008,m);
      for(let i=0;i<10;i++){ const a=i*0.628, b=(i+1)*0.628; tube([-0.03+Math.cos(a)*0.026,0.105+Math.sin(a)*0.026,0.02],[-0.03+Math.cos(b)*0.026,0.105+Math.sin(b)*0.026,0.02],black,0.004,m); }
      break; }
    case 'sniper': {
      const stock=S.wood||[0.2,0.22,0.16], st2=stock.map(v=>v*0.75);
      L(0.04,[[-1.08,0.016],[-0.3,0.02]],gun); L(0.04,[[-1.14,0.026],[-1.08,0.026],[-1.075,0.018]],black); L(0.04,[[-1.141,0.01],[-1.14,0.01]],[0.01,0.01,0.01],0);
      X([[-0.3,0.0],[-0.3,0.066],[0.05,0.066],[0.08,0.03],[0.07,0.0]],0.052,metal,8,0.012); B(0,0.072,-0.12,0.024,0.008,0.3,gun);
      X([[-0.62,-0.03],[-0.62,0.028],[0.05,0.02],[0.12,-0.02],[0.05,-0.045]],0.062,stock,5,0.016);
      X([[0.08,0.03],[0.2,0.022],[0.26,0.05],[0.46,0.05],[0.47,-0.13],[0.4,-0.13],[0.24,-0.07],[0.08,-0.04]],0.052,stock,5,0.016); B(0,-0.04,0.472,0.058,0.19,0.014,black);
      X([[0.02,-0.035],[0.1,-0.03],[0.12,-0.13],[0.07,-0.14]],0.042,st2,5,0.012); trigger();
      tube([0.02,0.035,0.0],[0.075,0.02,0.02],silver,0.007); g.ball(0.08,0.016,0.023,0.015,0.015,0.015,black,8,8);
      for(const x of [-0.025,0.025]) tube([x,-0.02,-0.56],[x*3.2,-0.14,-0.5],black,0.008);
      B(0,0.072,-1.02,0.006,0.03,0.012,gun); B(0,0.07,-0.3,0.03,0.014,0.02,gun);
      X([[-0.17,-0.03],[-0.09,-0.03],[-0.09,-0.1],[-0.165,-0.105]],0.038,gun,8,0.006,0,m);
      break; }
    case 'minigun': {
      const k=S.metal||[0.06,0.06,0.07];
      for(let i=0;i<6;i++){ const a=i*1.0472, x=Math.cos(a)*0.043, y=Math.sin(a)*0.043; L(y,[[-0.84,0.013],[-0.2,0.013]],k,8,x,8,m); }
      for(const z of [-0.66,-0.55,-0.37]) L(0,[[z-0.012,0.058],[z-0.009,0.066],[z+0.009,0.066],[z+0.012,0.058]],k,8,0,16,m);
      L(0,[[-0.93,0.062],[-0.93,0.068],[-0.82,0.068],[-0.81,0.058]],k,8,0,16,m); L(0,[[-0.932,0.046],[-0.93,0.046]],[0.01,0.01,0.01],0,0,12,m);
      for(let i=0;i<6;i++){ const a=i*1.047; B(Math.cos(a)*0.069,Math.sin(a)*0.069,-0.875,0.006,0.006,0.055,silver,8,m); }
      L(0,[[-0.2,0.055],[-0.17,0.085],[0.03,0.085],[0.08,0.06]],gun,8,0,16);
      L(-0.02,[[-0.04,0.045],[0.12,0.045],[0.14,0.03]],k,8,0.1,12); L(-0.09,[[-0.12,0.035],[0.07,0.035]],k,8,0.04,10);
      for(const x of [-0.07,0.07]) B(x,0.1,-0.17,0.016,0.1,0.02,gun);
      B(0,0.155,-0.17,0.16,0.022,0.03,gun); B(0,0.09,-0.17,0.19,0.018,0.035,gun);
      X([[0.07,0.02],[0.13,0.04],[0.15,0.18],[0.11,0.19],[0.09,0.09]],0.035,black,8,0.012); B(0,0.14,0.108,0.012,0.04,0.012,[0.7,0.1,0.1]);
      for(const x of [-0.1,0.1]) tube([x,0.04,-0.14],[x,0.04,0.09],silver,0.008);
      break; }
  }
  return {g,m};
}

/* ===================== إدارة المعدات أثناء اللعب ===================== */
const Weapons={
  spin:0, slot:0, ammo:[], cool:0, reloading:false, reloadT:0, swapT:0, swapping:false, swapped:false, burstLeft:0, burstT:0, held:false, shots:0,
  get cfg(){ return WEAPONS[Profile.d.loadout[this.slot]]; },
  refill(){ this.ammo=Profile.d.loadout.map(id=>WEAPONS[id].mag); this.reloading=false; this.burstLeft=0; HUD.ammo(); },
  reset(){ this.slot=0; this.cool=0; this.swapping=false; this.shots=0; this.refill(); },
  swapDip(){ if(!this.swapping) return 0; const k=this.swapT/0.55; return ease(k<0.5?k*2:(1-k)*2); },
  startReload(){ if(this.reloading||this.swapping||this.ammo[this.slot]===this.cfg.mag) return; this.reloading=true; this.reloadT=0; this.burstLeft=0; Sound.play('reload'); HUD.ammo(); },
  update(dt){
    if(!Player.alive||Player.vehicle){ Input.swap=Input.reload=false; this.spin=0; Sound.stopShot('player'); return; }
    this.spin=clamp(this.spin+(Input.fire&&this.cfg.spin&&!this.reloading?dt:-dt)/(this.cfg.spin||0.35),0,1);
    if(!Input.fire||this.reloading||this.swapping) Sound.stopShot('player');
    this.cool-=dt;
    if(Input.swap){ Input.swap=false; if(!this.swapping){ this.swapping=true; this.swapped=false; this.swapT=0; this.reloading=false; this.burstLeft=0; Sound.play('swap'); } }
    if(Input.reload){ Input.reload=false; this.startReload(); }
    if(this.swapping){ this.swapT+=dt; if(!this.swapped&&this.swapT>=0.275){ this.slot=(this.slot+1)%3; this.swapped=true; HUD.ammo(); } if(this.swapT>=0.55) this.swapping=false; return; }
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
  parts:{}, arms:{}, skin:null, kick:0, kickV:0, flash:0, swayX:0, swayY:0, runT:0, air:0, t:0,
  build(){
    const skin=[0.74,0.5,0.36], glove=[0.12,0.13,0.16], cuff=[0.9,0.55,0.15];
    const arm=(side,sleeve)=>{ const g=new Geo(); const xf=M.chain(M.rx(0.5),M.ry(side*0.5));
      g.lathe(0,0,0,[[0.09,0.038],[0.15,0.052],[0.2,0.058],[0.34,0.066],[0.46,0.07],[0.5,0.082],[0.68,0.088]],sleeve,0,10,1,1,'z',xf);
      g.lathe(0,0,0,[[0.155,0.063],[0.2,0.066]],cuff,8,10,1,1,'z',xf); g.lathe(0,0,0,[[0.05,0.044],[0.12,0.048]],skin,0,10,1,1,'z',xf);
      g.ball(side*0.012,-0.005,0.025,0.048,0.056,0.066,glove);
      for(let i=0;i<4;i++){ const y=0.036-i*0.026; g.cyl(-side*0.035,y,-0.034,0.013,0.075,glove,0,'x',7); g.cyl(-side*0.07,y,-0.012,0.012,0.045,skin,0,'z',7); g.ball(-side*0.07,y,-0.035,0.013,0.013,0.013,glove,0,6); }
      g.cyl(-side*0.028,0.06,0.02,0.017,0.085,glove,0,'z',8); g.ball(-side*0.032,0.06,-0.028,0.017,0.016,0.022,skin,0,6);
      g.box(side*0.055,0.01,0.03,0.012,0.04,0.05,[0.3,0.32,0.36],8);
      return g.mesh(); };
    for(const [team,c] of [['red',[0.45,0.13,0.11]],['blue',[0.11,0.2,0.45]],['none',[0.27,0.33,0.25]]]) this.arms[team]=[arm(1,c),arm(-1,c)];
    this.setSkin(Profile.d.skin);
    this.flashMesh=[]; const g=new Geo();
    for(let i=0;i<4;i++){ const xf=M.rz(i*Math.PI/4); g.box(0,0,0,0.28,0.018,0.01,[1,0.85,0.5],1,false,xf); g.box(0,0,0,0.13,0.045,0.012,[1,0.95,0.75],1,false,xf); }
    g.box(0,0,0,0.06,0.06,0.06,[1,1,0.94],1); this.flashMesh=g.mesh();
  },
  setSkin(skin){ this.skin=skin; for(const m of Object.values(this.parts)){ gl.deleteBuffer(m.body.b); gl.deleteBuffer(m.mag.b); } this.parts={};
    for(const id in WEAPONS){ const {g,m}=weaponGeo(id,skin); this.parts[id]={body:g.mesh(),mag:m.mesh()}; } },
  fire(w){ this.kickV+=w.kick*5.5; this.flash=w.kind==='grenade'?0:0.06; this.flashRot=Math.random()*3; },
  update(dt){
    this.t+=dt; this.barrel=(this.barrel||0)+Weapons.spin*dt*32;
    this.kickV+=(-this.kick*260-this.kickV*24)*dt; this.kick+=this.kickV*dt; this.flash-=dt;
    const [lx,ly]=Player.lastLook||[0,0];
    this.swayX=approach(this.swayX,clamp(-lx*0.0016,-0.05,0.05),9,dt); this.swayY=approach(this.swayY,clamp(ly*0.0016,-0.05,0.05),9,dt);
    this.runT=approach(this.runT,Player.running&&Player.ground&&!Input.fire&&!Weapons.reloading?1:0,9,dt);
    this.air=approach(this.air,Player.ground?0:clamp(-Player.vy*0.012,-0.07,0.09),8,dt);
  },
  render(aspect){
    const W=Weapons, w=W.cfg, p=this.parts[w.id], m=Player.moving, r=ease(this.runT), idle=1-m, a=ease(Player.aim);
    if(Optics.sight(w)&&Player.aim>0.85) return;
    const bs=Math.sin(Player.bob), nade=w.kind==='grenade', mini=id=>w.id===id, bc=Math.abs(Math.cos(Player.bob)), still=1-a*0.8;
    let x=lerp(0.21,0,a)+this.swayX*still + bs*0.018*m*(1+r)*still, y=lerp(-0.235,-0.19,a)+this.swayY*still + (Math.sin(this.t*1.9)*0.006*idle - bc*0.018*m*(1+r))*still + this.air*still + Player.land*0.28, z=lerp(-0.56,-0.5,a);
    let rx=(this.swayY*1.2 + Math.sin(this.t*1.9+1)*0.008*idle)*still + this.air*0.9*still, ry=this.swayX*1.4*still, rz=bs*0.02*m*still;
    x=lerp(x,0.14+bs*0.05,r); y-=0.04*r; ry+=0.75*r; rx-=0.18*r; rz+=0.22*r;
    z+=this.kick*0.11; y+=this.kick*0.015*still; rx+=this.kick*0.17*still;
    const sw=W.swapDip(); y-=sw*0.42; rx-=sw*0.9;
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
    const arms=this.arms[Match.mode==='tdm'?Player.team:'none'];
    draw(p.body,base); Optics.draw(w.id,base);
    if(w.id==='minigun') draw(p.mag,M.chain(base,M.rz(this.barrel||0)));
    else if(w.id==='shotgun') draw(p.mag,M.mul(base,M.t(0,0,magZ+(W.cool>0.25&&W.cool<0.6?0.09:0))));
    else if(nade){ if(!thrown&&W.ammo[W.slot]>0) draw(p.mag,M.mul(base,M.t(0,magY+0.01,-0.03))); }
    else if(w.id!=='rpg'||W.ammo[W.slot]>0||W.reloading) draw(p.mag,M.mul(base,M.t(0,magY,magZ)));
    draw(arms[0],M.mul(base,M.t(0.018,-0.09,0.035)));
    draw(arms[1],M.chain(base,M.t(hx-0.02,hy,hz),M.rz(-0.25)));
    if(this.flash>0){ gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA,gl.ONE); gl.depthMask(false);
      const k=w.kick>2?1.5:1; draw(this.flashMesh,M.chain(base,M.t(0,0.04,w.muzzle-0.04),M.rz(this.flashRot),M.s(k,k,1)),clamp(this.flash/0.06,0,1));
      gl.depthMask(true); gl.disable(gl.BLEND); }
  }
};
