/* ===================== شخصيات الفريقين (مجسمات وأنميشن) وذكاء البوتات ===================== */
/* مربع ظل ناعم الحواف (خامة 11) */
function softQuad(){ const g=new Geo(); for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]) g.v([u,0,v],[0,1,0],[u,v,0],11); return g.mesh(); }
const TEAMS={ red:{c:[0.74,0.14,0.11],u:[0.42,0.14,0.12],css:'#ff4a3d'}, blue:{c:[0.12,0.42,0.95],u:[0.11,0.2,0.43],css:'#3d9bff'} };
const Soldiers={
  mesh:{}, shadow:null,
  build(){
    for(const team in TEAMS){
      const {c,u}=TEAMS[team], vest=[0.17,0.18,0.2], skin=[0.72,0.5,0.37], boot=[0.1,0.09,0.09], pad=[0.24,0.25,0.28];
      const make=fn=>{ const g=new Geo(); fn(g); return g.mesh(); };
      /* علامة الأحمر معيّن، وعلامة الأزرق شريطان */
      const badge=(g,z)=>{ if(team==='red') g.box(0,0,0,0.11,0.11,0.012,[1,1,1],1,false,M.chain(M.t(0,0.37,z),M.rz(Math.PI/4))); else for(const y of [0.33,0.41]) g.box(0,y,z,0.16,0.04,0.012,[1,1,1],1); };
      const P=this.mesh[team]={}, Y=(g,prof,col,m=0,sx=1,sz=1,x=0,z=0)=>g.lathe(x,0,z,prof,col,m,9,sx,sz,'y');
      P.torso=make(g=>{ Y(g,[[0,0.16],[0.12,0.165],[0.2,0.15]],pad,0,1.15,0.75); Y(g,[[0.14,0.14],[0.34,0.19],[0.5,0.21],[0.58,0.15],[0.62,0.07]],u,0,1.18,0.68);
        g.prism([[-0.165,0.18],[-0.18,0.42],[-0.13,0.53],[-0.1,0.18]],-0.17,0.17,vest,0,null,0.035); g.prism([[0.1,0.18],[0.17,0.22],[0.17,0.48],[0.12,0.53]],-0.17,0.17,vest,0,null,0.035);
        for(const x of [-0.11,0,0.11]){ g.box(x,0.22,-0.19,0.085,0.11,0.055,pad); g.box(x,0.28,-0.19,0.09,0.02,0.062,vest); }
        g.prism([[0.16,0.24],[0.27,0.27],[0.27,0.47],[0.17,0.5]],-0.14,0.14,pad,8,null,0.03); g.cyl(0.1,0.55,0.2,0.012,0.22,pad,8,'y',6); badge(g,-0.184); badge(g,0.274);
        for(const x of [-0.27,0.27]){ g.ball(x,0.5,0,0.105,0.085,0.125,c,8,8); } Y(g,[[0.58,0.068],[0.66,0.06]],skin);
        g.cyl(0,0.1,-0.13,0.012,0.3,c,8,'x',6); for(const x of [-0.17,0.17]) g.box(x,0.08,0,0.07,0.1,0.11,vest); });
      P.head=make(g=>{ g.ball(0,0.11,0,0.105,0.135,0.115,skin,0,10);
        g.lathe(0,0.17,0,[[-0.015,0.152],[0.02,0.15],[0.08,0.128],[0.125,0.085],[0.145,0.01]],u,8,12,0.97,1.08,'y'); g.lathe(0,0.17,0,[[-0.012,0.156],[0.012,0.155]],c,8,12,0.97,1.08,'y');
        g.prism([[-0.128,0.09],[-0.138,0.12],[-0.115,0.155],[-0.08,0.155],[-0.08,0.09]],-0.092,0.092,[0.1,0.16,0.22],9,null,0.015); g.box(0,0.122,-0.14,0.15,0.014,0.004,c,1);
        g.prism([[-0.11,-0.01],[-0.125,0.05],[-0.08,0.075],[-0.02,0.03],[-0.05,-0.02]],-0.075,0.075,vest,0,null,0.02); g.cyl(0,0.02,-0.12,0.028,0.04,pad,8,'z',8);
        for(const x of [-0.12,0.12]){ g.cyl(x,0.11,0.01,0.05,0.045,vest,8,'x',8); g.cyl(x*1.2,0.11,0.01,0.022,0.012,c,1,'x',8); } });
      P.thigh=make(g=>{ Y(g,[[-0.44,0.072],[-0.22,0.092],[-0.04,0.108],[0.04,0.09]],u); g.box(0,-0.2,-0.085,0.12,0.15,0.04,pad); g.box(0.085,-0.19,0,0.04,0.13,0.11,vest); });
      P.shin=make(g=>{ g.ball(0,-0.015,-0.055,0.075,0.085,0.055,vest,8,8); Y(g,[[-0.38,0.062],[-0.14,0.082],[0.02,0.07]],u); Y(g,[[-0.45,0.083],[-0.36,0.08],[-0.3,0.068]],boot);
        g.prism([[-0.2,-0.48],[-0.2,-0.43],[-0.08,-0.38],[0.08,-0.38],[0.09,-0.48]],-0.085,0.085,boot,0,null,0.025); g.box(0,-0.485,-0.055,0.18,0.025,0.3,[0.04,0.04,0.04]); });
      P.arm=make(g=>{ Y(g,[[-0.29,0.052],[-0.14,0.064],[0.0,0.076],[0.04,0.055]],u); Y(g,[[-0.14,0.072],[-0.08,0.074]],c,8); });
      P.fore=make(g=>{ Y(g,[[-0.24,0.04],[-0.08,0.062],[0.02,0.053]],u); g.ball(0,0,0,0.056,0.056,0.056,pad,8,8); g.ball(0,-0.275,0,0.048,0.062,0.055,boot,0,8); g.box(0,-0.215,0,0.1,0.035,0.11,vest); });
    }
    this.shadow=softQuad();
  },
  /* s: {x,y,z,yaw,pitch,team,phase,walk,runW,air,die,kick,wid} */
  draw(s){
    const P=this.mesh[s.team], w=s.walk||0, run=s.runW||0, air=s.air||0, ph=s.phase||0, die=ease(clamp(s.die||0,0,1));
    const amp=w*lerp(0.55,0.9,run), sn=Math.sin(ph), breathe=Math.sin(Game.time*2+s.x)*0.008*(1-w);
    let root=M.chain(M.t(s.x,s.y+die*0.14,s.z),M.ry(s.yaw),M.rx(die*1.5));
    const low=s.stance==='crouch'?1:0, flat=s.stance==='prone';
    if(flat&&!die) root=M.chain(M.t(s.x,s.y+0.27,s.z),M.ry(s.yaw),M.rx(-1.5),M.t(0,-0.85,0));
    const hipY=0.9+Math.abs(Math.cos(ph))*0.045*w-air*0.03-low*0.38;
    const hips=M.chain(root,M.t(0,hipY,0));
    const torso=M.chain(hips,M.rx(-run*0.22-w*0.04),M.ry(sn*0.08*amp));
    draw(P.torso,M.mul(torso,M.t(0,breathe,0)),1,s.flash||0);
    const head=M.chain(torso,M.t(0,0.62+breathe,0),M.rx(clamp(s.pitch||0,-0.6,0.6)+(flat?1.2:0))); draw(P.head,head,1,s.flash||0);
    for(const k of [-1,1]){
      const sw=sn*k*amp, thigh=M.chain(hips,M.t(k*0.11,0.02,0),M.rx(sw+air*(k>0?0.7:0.25)+low*(k>0?1.35:0.35)));
      draw(P.thigh,thigh); draw(P.shin,M.chain(thigh,M.t(0,-0.43,0),M.rx(-(Math.max(0,Math.cos(ph)*k)*amp*1.5+air*(k>0?1.1:0.6)+die*0.3*(k+1)+low*(k>0?1.6:1.5)))));
    }
    /* الذراعان تمسكان السلاح وتتبعان التصويب */
    const aim=clamp(s.pitch||0,-1,1)-run*0.35;
    const gun=M.chain(torso,M.t(0.1,0.36,-0.3-(s.kick||0)*0.05),M.rx(aim),M.ry(run*0.5));
    const armR=M.chain(torso,M.t(0.29,0.48,0),M.rx(0.55+aim*0.5),M.rz(0.12)); draw(P.arm,armR); draw(P.fore,M.chain(armR,M.t(0,-0.28,0),M.rx(1.1)));
    const armL=M.chain(torso,M.t(-0.29,0.48,0),M.rx(1.0+aim*0.6),M.rz(0.5)); draw(P.arm,armL); draw(P.fore,M.chain(armL,M.t(0,-0.28,0),M.rx(0.75)));
    const wp=ViewModel.parts[s.wid||'ak'].lod; const gm=M.chain(gun,M.s(1.05,1.05,1.05)); draw(wp.body,gm); draw(wp.mag,gm);
  },
  shadowAt(x,y,z){ draw(this.shadow,M.chain(M.t(x-0.25,y+0.055,z-0.22),M.s(0.75,1,0.75)),0.42); }
};
const BOTNAMES=['صقر','ذيب','رعد','برق','نمر','شاهين','فهد','عقاب','ليث','سيف','نسر','غيث','أسد','حوت','ضبع','جمر','سهم','درع','نجم','بحر','فجر','جبل'];
class Bot{
  constructor(name,team){ Object.assign(this,{name,team,kills:0,deaths:0,score:0,isPlayer:false,half:0.34,height:1.75}); this.spawn(); }
  spawn(){
    const s=Match.spawnPoint(this.team);
    Object.assign(this,{x:s[0],y:World.height(s[0],s[1])+0.001,z:s[1],yaw:this.team==='red'?-Math.PI/2:Math.PI/2,pitch:0,vy:0,hp:100,alive:true,protect:1.5,die:0,phase:Math.random()*6,walk:0,runW:0,air:0,kick:0,flash:0,path:[],think:Math.random()*0.4,target:null,seen:0,cool:0,stuck:0,side:Math.random()<0.5?-1:1,hurtT:9,
      wid:['ak','ak','ak','ak','shotgun','shotgun','minigun','rpg','sniper'][Math.random()*9|0]}); this.ammo=WEAPONS[this.wid].mag;
  }
  free(x,z){ const h=this.half; return !Bases.blocked(this.team,x,z,0.4)&&!World.hitsBox(x-h,this.y+0.05,z-h,x+h,this.y+this.height,z+h); }
  canSee(a){ const o=[this.x,this.y+1.55,this.z], d=[a.x-o[0],a.y+(a.aimY||1.2)-o[1],a.z-o[2]], l=Math.hypot(...d); if(l>(this.wid==='sniper'?95:World.name==='city'?48:65)) return false;
    const h=World.ray(o,d.map(v=>v/l),l); return !h||!!h.target; }
  update(dt){
    this.kick=approach(this.kick,0,14,dt); this.flash=Math.max(0,this.flash-dt*6); this.protect=Math.max(0,this.protect-dt); this.hurtT+=dt;
    if(!this.alive){ this.die+=dt*2.2; this.respawn-=dt; if(this.respawn<=0) this.spawn(); return; }
        this.cool-=dt; this.think-=dt;
    if(this.think<=0){
      this.think=0.3+Math.random()*0.2;
      let best=null, bd=1e9;
      for(const a of Match.actors){ if(!a.alive||a.vehicle||a.team===this.team||Bases.sheltered(a)) continue; const d=Math.hypot(a.x-this.x,a.z-this.z); if(d<bd&&this.canSee(a)){ bd=d; best=a; } }
      if(best!==this.target){ this.target=best; this.seen=0; }
      /* خارج شبكة التنقّل (القواعد البعيدة): يمشي بالطريق من البوابة لوسط الخريطة */
      if(!best&&!this.path.length&&(Math.abs(this.x)>World.NH-2||Bases.owner(this.x,this.z))) this.path=Bases.lane(this.x,this.z,Math.min(World.NH-8,Bases.cx-Bases.HU-14));
      if(!best&&Match.mode==='conquest'){ if(!this.path.length){ const [gx,gz]=Conquest.goal(this); if(Math.hypot(gx-this.x,gz-this.z)>2.5) this.path=World.path(this.x,this.z,gx,gz); } }
      else if(!best&&!this.path.length){
        const foe=this.team==='red'?'blue':'red', enemies=Match.actors.filter(a=>a.alive&&a.team===foe&&!Bases.sheltered(a));
        let gx,gz; if(enemies.length&&Math.random()<0.7){ const e=enemies[Math.random()*enemies.length|0]; gx=e.x; gz=e.z; } else { gx=Math.random()*130-65; gz=Math.random()*130-65; }
        this.path=World.path(this.x,this.z,gx,gz);
      }
    }
    let dx=0, dz=0, speed=0, want=this.yaw;
    const w=WEAPONS[this.wid], tg=this.target;
    if(tg&&tg.alive){
      this.seen+=dt; const tx=tg.x-this.x, tz=tg.z-this.z, l=Math.hypot(tx,tz)||1;
      want=Math.atan2(-tx,-tz); this.pitch=Math.atan2(tg.y+1.1-(this.y+1.4),l);
      if(Math.random()<dt*0.7) this.side*=-1;
      const near=this.wid==='shotgun'?6:this.wid==='sniper'?30:11, fb=l>near+5?1:l<near-4?-0.6:0;
      dx=tx/l*fb+(-tz/l)*this.side*0.7; dz=tz/l*fb+(tx/l)*this.side*0.7; speed=2.6;
      if(this.seen>0.55&&this.cool<=0&&Math.abs(Math.atan2(Math.sin(want-this.yaw),Math.cos(want-this.yaw)))<0.25&&Match.live) this.shoot(tg,l);
    } else if(this.path.length){
      const [px,pz]=this.path[0], tx=px-this.x, tz=pz-this.z, l=Math.hypot(tx,tz);
      if(l<0.45) this.path.shift(); else { dx=tx/l; dz=tz/l; speed=Math.abs(this.x)>World.NH-10||Bases.owner(this.x,this.z)?7.5:this.path.length>8?5.4:3.6; want=Math.atan2(-tx,-tz); this.pitch=0; }
    }
    this.yaw+=Math.atan2(Math.sin(want-this.yaw),Math.cos(want-this.yaw))*Math.min(1,dt*9);
    const ox=this.x, oz=this.z;
    if(speed){ const nx=this.x+dx*speed*dt, nz=this.z+dz*speed*dt; if(this.free(nx,this.z)) this.x=nx; else this.side*=-1; if(this.free(this.x,nz)) this.z=nz; if(World.terr) this.y=World.height(this.x,this.z)+0.001; }
    const moved=Math.hypot(this.x-ox,this.z-oz)/Math.max(dt,0.001);
    if(speed&&!tg&&moved<0.6){ this.stuck+=dt; if(this.stuck>1){ this.path=[]; this.stuck=0; } } else this.stuck=0;
    this.walk=approach(this.walk,clamp(moved/3,0,1),10,dt); this.runW=approach(this.runW,moved>4.5?1:0,8,dt);
    const prev=this.phase; this.phase+=moved*dt*1.9;
    if(moved>2&&Math.floor(prev/Math.PI)!==Math.floor(this.phase/Math.PI)&&Match.sounds&&Math.hypot(this.x-Player.x,this.z-Player.z)<30) Sound.at('step_'+World.surface(this.x,this.y,this.z),this.x,this.z,0.3);
  }
  shoot(a,dist){
    const w=WEAPONS[this.wid];
    this.cool=w.auto?w.delay*1.6:w.delay*1.5; if(w.auto&&Math.random()<(w.id==='minigun'?0.05:0.12)) this.cool=0.9; if(w.kind==='rocket') this.cool=4;
    const from=[this.x-Math.sin(this.yaw)*0.55,this.y+1.38,this.z-Math.cos(this.yaw)*0.55];
    const o=[this.x,this.y+1.38,this.z]; if(World.ray(o,[(from[0]-o[0])/0.55,0,(from[2]-o[2])/0.55],0.55)) return;
    const fly=dist/(w.speed*0.75), d=[a.x-from[0],a.y+(a.aimY||1.2)-0.15-from[1]+0.5*w.gravity*fly*fly,a.z-from[2]], l=Math.hypot(...d), err=0.035+dist*0.0006+w.spread;
    for(let p=0;p<(w.pellets>1?5:1);p++) Projectiles.spawn(from,d.map(v=>(v/l+(Math.random()-0.5)*err*2)*w.speed*0.75),w,this,w.color);
    this.kick=1; this.protect=0;
    if(Net.mine(this)){ const b=Projectiles.list[Projectiles.list.length-1]; Net.shot(w.id,from,b.v,-1,false,this.id); }
    if(Match.sounds) Sound.shot(w,this,this.x,this.y+1.4,this.z);
    if(--this.ammo<=0){ this.ammo=w.mag; this.cool=w.reload; }
  }
  render(){ if(this.vehicle||this.die>2.5||(Match.mode!=="demo"&&Player.alive&&Math.hypot(this.x-Player.x,this.z-Player.z)<0.75)) return; Soldiers.draw(this); }
}
