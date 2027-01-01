/* ===================== اللاعب ===================== */
const HEAL_TIME=3;
const Player={
  vehicle:null, bandages:3, healT:0, vehicleKills:0, name:'', team:'red', hp:100, alive:true, kills:0, deaths:0, score:0, protect:0, respawn:0, hurtT:9, isPlayer:true,
  x:-2, y:0, z:20, vx:0, vy:0, vz:0, yaw:0, pitch:0, ground:true, moving:0, running:false, aim:0,
  stance:'stand', prevStance:'stand', aimY:1.2, bob:0, land:0, landV:0, stepOff:0, shake:0, half:0.36, height:1.75, eye:1.6,
  place(x,z,yaw){ this.vehicle=null; Object.assign(this,{x,y:World.height(x,z)+0.001,z,yaw,pitch:0,vx:0,vy:0,vz:0,ground:true,land:0,landV:0,stepOff:0,shake:0,aim:0,hp:100,alive:true,hurtT:9,healT:0,climb:null,canClimb:false}); Stance.reset(); },
  free(x,y,z){ const h=this.half; return !World.hitsBox(x-h,y,z-h,x+h,y+this.height,z+h); },
  moveAxis(k,d){
    if(!d) return;
    const h=this.half, n={x:this.x,y:this.y,z:this.z}; n[k]+=d;
    const b=World.hitsBox(n.x-h,n.y,n.z-h,n.x+h,n.y+this.height,n.z+h);
    if(!b){ this[k]=n[k]; return; }
    const rise=b.max[1]-this.y;
    if(this.ground&&rise>0&&rise<=CONFIG.stepHeight&&this.free(n.x,b.max[1]+0.001,n.z)){ this[k]=n[k]; this.stepOff-=rise; this.y=b.max[1]+0.001; return; }
    const i=k==='x'?0:2; const edge=d>0?b.min[i]-h-0.001:b.max[i]+h+0.001;
    if(Math.abs(edge-this[k])<=Math.abs(d)+0.01 && this.free(k==='x'?edge:this.x,this.y,k==='z'?edge:this.z)) this[k]=edge;
  },
  update(dt){
    this.protect=Math.max(0,this.protect-dt); this.hurtT+=dt;
    /* لا تعافي تلقائي: العلاج بالضمادات فقط */
    if(this.vehicle){ this.climb=null; this.canClimb=false; this.healT=0; this.lastLook=[Input.lookX,Input.lookY]; this.aim=0; this.shake=approach(this.shake,0,12,dt); this.running=false; this.moving=0; Input.jump=Input.heal=Input.use=false; return; }
    if(this.climb){ /* أثناء التسلق: النظر فقط، والسلاح على جنب */
      if(!this.alive) this.climb=null;
      else { const s=CONFIG.lookSpeed; this.yaw-=Input.lookX*s*Settings.d.sensX; this.pitch=clamp(this.pitch-Input.lookY*s*Settings.d.sensY,-1.45,1.45); this.lastLook=[Input.lookX,Input.lookY]; Input.lookX=Input.lookY=0;
        Input.jump=Input.heal=Input.use=false; this.aim=0; this.moving=0; this.canClimb=false; Climb.step(this,dt);
        this.landV+=(-this.land*160-this.landV*18)*dt; this.land=clamp(this.land+this.landV*dt,-0.35,0.15); this.stepOff=approach(this.stepOff,0,14,dt); this.shake=approach(this.shake,0,12,dt); return; } }
    if(Input.heal){ Input.heal=false; this.heal(); }
    if(this.healT>0) this.healStep(dt);
    /* القفز وأنت منخفض يوقّفك أولاً */
    if(Input.jump&&this.stance!=='stand'){ Input.jump=false; if(Stance.fits('stand')){ this.prevStance='stand'; Stance.set('stand'); } }
    this.eye=approach(this.eye,STANCE[this.stance].eye,12,dt);
    const w=Weapons.cfg, wantAim=this.alive&&!this.healT&&Input.aim&&!Weapons.reloading&&!Weapons.swapping;
    this.aim=clamp(this.aim+(wantAim?dt:-dt)*7,0,1);
    const sens=CONFIG.lookSpeed/lerp(1,Optics.zoom(w),this.aim);
    if(this.alive){ this.yaw-=Input.lookX*sens*Settings.d.sensX; this.pitch=clamp(this.pitch-Input.lookY*sens*Settings.d.sensY,-1.45,1.45); }
    this.lastLook=[Input.lookX,Input.lookY]; Input.lookX=Input.lookY=0;
    let [ax,ay]=Input.axis(); if(!this.alive){ ax=ay=0; }
    this.running=(Input.run||Input.keys.ShiftLeft||Input.keys.ShiftRight)&&ay>0.3&&this.aim<0.3&&this.stance==='stand'&&!this.healT;
    const sp=(this.running?CONFIG.runSpeed:CONFIG.walkSpeed)*(w.slow||1)*STANCE[this.stance].speed*lerp(1,0.6,this.aim)*(this.healT?0.55:1), s=Math.sin(this.yaw), c=Math.cos(this.yaw);
    const rate=this.ground?14:4;
    this.vx=approach(this.vx,(-s*ay+c*ax)*sp,rate,dt); this.vz=approach(this.vz,(-c*ay-s*ax)*sp,rate,dt);
    const px=this.x, pz=this.z, ph=World.height(px,pz);
    this.moveAxis('x',this.vx*dt); this.moveAxis('z',this.vz*dt);
    /* حاجز قاعدة الخصم */
    if(Bases.blocked(this.team,this.x,this.z,0.4)&&!Bases.blocked(this.team,px,pz,0.4)){ this.x=px; this.z=pz; Bases.warn('baseSafe'); }
    if(World.terr){ let h=World.height(this.x,this.z); const run=Math.hypot(this.x-px,this.z-pz);
      /* منحدر أشد من قدرة اللاعب يوقفه */
      if(h>this.y&&run>1e-4&&(h-ph)/run>1.25){ this.x=px; this.z=pz; h=ph; }
      if(h>this.y){ this.y=h+0.001; if(!this.ground){ this.ground=true; this.vy=0; } }
      else if(this.ground&&this.vy<=0&&this.y-h<0.6&&this.y-ph<0.05&&this.free(this.x,h+0.001,this.z)) this.y=h+0.001; }
    /* أمام حاجز: القفز يصير تسلقاً */
    const ledge=this.alive?Climb.find(this):null; this.canClimb=!!ledge;
    if(Input.jump&&ledge){ Input.jump=false; Climb.start(this,ledge); return; }
    /* مشى من فوق حاجز أو سطح واطي: ينزل بحركة بدل السقوط المفاجئ */
    if(this.ground&&this.vy<=0&&this.alive&&this.stance==='stand'&&this.y>0.6&&!World.hitsBox(this.x-this.half,this.y-0.08,this.z-this.half,this.x+this.half,this.y,this.z+this.half)){
      const low=Climb.floor(this), drop=this.y-low;
      if(drop>=0.7&&drop<=2.6&&this.free(this.x,low+0.002,this.z)){ Climb.start(this,{x:this.x,y:low+0.001,z:this.z}); return; } }
    if(Input.jump&&this.ground&&this.alive){ this.vy=CONFIG.jumpSpeed; this.ground=false; Sound.play('jump'); this.landV+=0.5; }
    this.vy-=CONFIG.gravity*dt;
    const ny=this.y+this.vy*dt, h=this.half;
    const b=World.hitsBox(this.x-h,ny,this.z-h,this.x+h,ny+this.height,this.z+h), gy=World.height(this.x,this.z);
    if(!b&&World.terr&&ny<=gy){ if(!this.ground&&this.vy<-3){ this.landV+=this.vy*0.22; Sound.play('land'); } this.y=gy+0.001; this.ground=true; this.vy=0; }
    else if(!b){ this.y=ny; this.ground=false; }
    else if(this.vy<0){ const impact=-this.vy; this.y=b.max[1]; if(!this.ground&&impact>3){ this.landV-=impact*0.22; Sound.play('land'); } this.ground=true; this.vy=0; }
    else this.vy=0;
    /* شبكة أمان: لا يمكن السقوط خارج الخريطة */
    const E=World.HALF-0.5;
    if(this.y<-1||Math.abs(this.x)>E||Math.abs(this.z)>E){ this.x=clamp(this.x,-E,E); this.z=clamp(this.z,-E,E); this.y=Math.max(this.y,0); this.vy=0; }
    const hs=Math.hypot(this.vx,this.vz);
    this.moving=approach(this.moving,this.ground?clamp(hs/CONFIG.walkSpeed,0,1):0,10,dt);
    const prev=this.bob; if(this.ground) this.bob+=hs*dt*(this.running?1.45:1.8);
    if(this.ground&&hs>1.5&&Math.floor(prev/Math.PI)!==Math.floor(this.bob/Math.PI)) Sound.play('step_'+World.surface(this.x,this.y,this.z));
    this.landV+=(-this.land*160-this.landV*18)*dt; this.land=clamp(this.land+this.landV*dt,-0.35,0.15);
    this.stepOff=approach(this.stepOff,0,14,dt); this.shake=approach(this.shake,0,12,dt);
    /* محطة الإسعاف: زر التفاعل يظهر بالقرب منها */
    const st=World.stations.find(q=>Math.hypot(q.x-this.x,q.z-this.z)<2.2);
    if(!HudEdit.on) $('use').hidden=!(st&&this.alive);
    if(Input.use){ Input.use=false; if(st&&this.alive){ if(Match.mode!=='online') this.hp=100; Weapons.refill(); Sound.play('heal'); } }
  },
  /* ضمادة واحدة ترجع الصحة كاملة بعد انتهاء الحركة؛ لا تُستهلك إن أُلغيت أو كانت الصحة كاملة */
  heal(){ if(!this.alive||this.healT>0||this.bandages<=0||this.hp>=100) return false;
    this.healT=0.001; Input.fire=false; Input.reload=false; Weapons.reloading=false; Weapons.burstLeft=0; HUD.ammo(); Sound.play('healStart'); return true; },
  healStep(dt){
    if(!this.alive||this.hp>=100||Input.fire||Input.reload||Input.swap||Weapons.swapping){ this.healT=0; return; }
    const prev=this.healT; this.healT+=dt;
    if(Math.floor(prev/0.75)!==Math.floor(this.healT/0.75)&&this.healT<HEAL_TIME-0.3) Sound.play('wrap');
    if(this.healT<HEAL_TIME) return;
    this.healT=0;
    if(Match.mode==='online'){ Net.send({t:'heal'}); return; } /* السيرفر يعالج ويرد */
    this.bandages--; this.hp=100; Sound.play('bandage'); },
  camera(){
    if(this.vehicle) return Vehicles.camera(this.vehicle);
    const bobY=Math.abs(Math.sin(this.bob))*(this.running?0.085:0.05)*this.moving*(1-this.aim*0.8);
    const sh=this.shake, dead=this.alive?0:clamp((4-this.respawn)/0.5,0,1);
    const c=this.climb, ck=c?clamp(c.t/c.dur,0,1):0, dip=c?Math.sin(ck*Math.PI):0, lean=c?Math.sin(ck*Math.PI*2)*(c.up?0.055:0.03):0;
    return { x:this.x, y:this.y+this.eye+bobY+this.land*0.6+this.stepOff-dead*1.25, z:this.z,
      yaw:this.yaw+(Math.random()-0.5)*sh, pitch:this.pitch+(Math.random()-0.5)*sh+sh*0.4-dip*(c&&c.up?0.2:0.14),
      roll:Math.sin(this.bob)*(this.running?0.012:0.005)*this.moving+dead*0.5+lean };
  }
};
const forward=(yaw,pitch)=>[-Math.sin(yaw)*Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw)*Math.cos(pitch)];
