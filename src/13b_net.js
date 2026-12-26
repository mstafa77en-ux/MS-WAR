/* ===================== الأونلاين: اتصال بسيرفر الغرف (server/server.js) ===================== */
class Remote{
  constructor(id,name,team){ Object.assign(this,{id,name,team,x:0,y:-50,z:0,yaw:0,pitch:0,alive:true,hp:100,kills:0,deaths:0,score:0,walk:0,runW:0,air:0,kick:0,flash:0,die:0,phase:0,wid:'ak',vehicle:null,net:null,protect:0,half:0.34,height:1.75,isRemote:true,isPlayer:true}); }
  update(dt){
    this.kick=approach(this.kick,0,14,dt); this.flash=Math.max(0,this.flash-dt*6);
    if(!this.alive) this.die+=dt*2.2; else this.die=0;
    const n=this.net; if(!n) return;
    const ox=this.x, oz=this.z, k=Math.min(1,dt*12);
    if(Math.hypot(n[0]-this.x,n[2]-this.z)>6){ this.x=n[0]; this.y=n[1]; this.z=n[2]; }
    else { this.x=lerp(this.x,n[0],k); this.y=lerp(this.y,n[1],k); this.z=lerp(this.z,n[2],k); }
    this.yaw+=Math.atan2(Math.sin(n[3]-this.yaw),Math.cos(n[3]-this.yaw))*k; this.pitch=n[4];
    const moved=Math.hypot(this.x-ox,this.z-oz)/Math.max(dt,0.001);
    this.walk=approach(this.walk,clamp(moved/3,0,1),10,dt); this.runW=approach(this.runW,moved>5.5?1:0,8,dt);
    const prev=this.phase; this.phase+=moved*dt*1.9;
    if(this.alive&&!this.vehicle&&moved>2&&Math.floor(prev/Math.PI)!==Math.floor(this.phase/Math.PI)&&Math.hypot(this.x-Player.x,this.z-Player.z)<30) Sound.at('step_'+World.surface(this.x,this.y,this.z),this.x,this.z,0.35);
  }
  render(){ if(!this.vehicle&&this.die<=2.5&&this.y>-10) Soldiers.draw(this); }
}
const Net={
  ws:null, id:null, room:null, others:new Map(), t:0, ping:0, weapon:'ak', intent:false,
  url(){
    let s=(Settings.d.server||'').trim()||(location.protocol.startsWith('http')?location.origin:'');
    if(!s) return null;
    if(!/^\w+:\/\//.test(s)) s='https://'+s;
    return s.replace(/^http/,'ws').replace(/\/+$/,'').replace(/\/ws$/,'')+'/ws';
  },
  status(k){ $('nstatus').textContent=k?t(k):''; },
  /* فتح الاتصال ثم إرسال طلب إنشاء أو انضمام */
  open(first){
    if(window.PREVIEW){ this.status('preview'); return; }
    const url=this.url(); if(!url){ this.status('noServer'); return; }
    this.close(); this.status('connecting');
    let ws; try{ ws=this.ws=new WebSocket(url); }catch(_){ this.status('netFail'); return; }
    let opened=false; const timer=setTimeout(()=>{ if(!opened) ws.close(); },90000);
    ws.onopen=()=>{ opened=true; clearTimeout(timer); this.send(first); };
    ws.onmessage=e=>{ if(ws!==this.ws) return; let m; try{ m=JSON.parse(e.data); }catch(_){ return; } this.on(m); };
    ws.onclose=()=>{ clearTimeout(timer); if(ws!==this.ws) return; this.ws=null; const was=Match.mode==='online'||this.room;
      this.room=null; if(was){ UI.menu(); UI.openOnline(); } this.status(opened?'netLost':'netFail'); };
  },
  close(){ const ws=this.ws; this.ws=null; this.room=null; this.others.clear(); if(ws){ try{ ws.close(); }catch(_){} } },
  send(m){ if(this.ws&&this.ws.readyState===1) this.ws.send(JSON.stringify(m)); },
  actor(id){ return id===this.id?Player:this.others.get(id); },
  syncRoom(room){
    this.room=room; const seen=new Set();
    for(const p of room.players){
      if(p.id===this.id){ Player.team=p.team; continue; }
      seen.add(p.id); let a=this.others.get(p.id);
      if(!a){ a=new Remote(p.id,p.name,p.team); this.others.set(p.id,a); if(Match.mode==='online'){ Match.bots.push(a); Match.actors.push(a); } }
      a.name=p.name; a.team=p.team;
    }
    for(const [id,a] of this.others) if(!seen.has(id)){ this.others.delete(id); Match.bots=Match.bots.filter(q=>q!==a); Match.actors=Match.actors.filter(q=>q!==a); if(a.vehicle){ a.vehicle.driver=null; a.vehicle.empty=true; } }
    if(!room.started) UI.fillLobby();
  },
  on(m){
    const V=Vehicles.all;
    switch(m.t){
      case 'joined': this.id=m.id; this.status(''); this.others.clear(); this.syncRoom(m.room); UI.show('lobby'); break;
      case 'room': this.syncRoom(m.room); break;
      case 'err': this.status(m.code); break;
      case 'start': this.syncRoom(m.room); UI.playOnline(m); break;
      case 'snap': if(Match.mode!=='online') return; this.snapshot(m); break;
      case 'shot': { const a=this.others.get(m.id); if(!a||Match.mode!=='online') return; const w=this.weaponDef(m.w); if(!w) return;
        Projectiles.spawn(m.o,m.v,w,a,w.color,m.h>=0?V[m.h]:null); const b=Projectiles.list[Projectiles.list.length-1]; b.ghost=true; if(m.s&&b.homing){ b.seek=true; b.life=9; } a.kick=1;
        if(WEAPONS[m.w]) Sound.shot(w,a,m.o[0],m.o[1],m.o[2]); else Sound.at(m.w==='vrocket'?'rocket':'vmg',m.o[0],m.o[2],1,m.o[1]); break; }
      case 'hp': { const a=this.actor(m.id); if(!a) return; const lost=m.hp<a.hp; a.hp=m.hp;
        if(a===Player&&lost){ Sound.play('hurt'); Player.shake=Math.min(0.06,Player.shake+0.025); HUD.damage(this.actor(m.by)); if(Settings.d.vibrate&&navigator.vibrate) try{ navigator.vibrate(25); }catch(_){} }
        else if(lost) a.flash=0.6; break; }
      case 'kill': { const by=this.actor(m.by), a=this.actor(m.id); if(!a) return; a.alive=false; a.hp=0; a.deaths++;
        if(by&&by!==a){ by.kills++; Match.feed.push({a:by,b:a,head:m.head,t:5}); if(Match.feed.length>4) Match.feed.shift(); HUD.feed(); if(by===Player){ Sound.play('kill'); Profile.d.kills++; Profile.addXP(100); } }
        if(a===Player){ Player.killer=by||Player; Player.respawn=4; Input.resetToggles(); Weapons.reloading=false; Weapons.swapping=false; Sound.stopShot('player'); }
        break; }
      case 'spawn': { const a=this.actor(m.id); if(!a) return; a.alive=true; a.hp=100;
        if(a===Player){ Player.place(m.x,m.z,Player.team==='red'?-Math.PI/2:Math.PI/2); Weapons.reset(); Vehicles.hudMode(null); }
        else { a.die=0; a.stance='stand'; a.net=[m.x,0,m.z,a.yaw,0]; a.x=m.x; a.z=m.z; a.y=0; } break; }
      case 'boarded': { const v=V[m.v]; if(!v) return; const a=this.actor(m.id); if(a===Player) Vehicles.board(v); else if(a){ v.driver=a; v.empty=false; a.vehicle=v; } break; }
      case 'left': { const v=V[m.v]; if(!v) return; const a=this.actor(m.id); if(a&&a!==Player){ a.vehicle=null; v.driver=null; v.empty=true; v.v=0; v.net=null; if(v.kind==='jet'&&!v.dead&&v.y>2) v.state='return'; } break; }
      case 'vspawned': { const v=V[m.v]; if(!v) return; if(m.id===this.id) Pad.spawnFor(v); else Pad.deploy(v); break; }
      case 'vhp': { const v=V[m.v]; if(v){ if(m.hp<v.hp) v.flash=0.5; v.hp=m.hp; } break; }
      case 'vdead': { const v=V[m.v]; if(!v||v.dead) return; const mine=m.by===this.id; Vehicles.destroy(v,mine?Player:null);
        if(mine){ Player.vehicleKills++; Sound.play('kill'); Profile.addXP(150); } break; }
      case 'healed': Player.hp=m.hp; Player.bandages=m.n; Sound.play('bandage'); break;
      case 'end': { if(Match.mode!=='online') return; Match.score=m.score; for(const p of m.players){ const a=this.actor(p.id); if(a){ a.kills=p.k; a.deaths=p.d; a.score=p.k*100+p.vk*250; } }
        Match.live=false; const r=m.score.red,b=m.score.blue; Match.winner=r===b?'draw':r>b?'red':'blue'; const won=Match.winner===Player.team; if(won) Profile.d.wins++; const gain=won?300:100; Profile.addXP(gain);
        Input.resetToggles(); Sound.matchAudio(true); Sound.stopAllShots(); Sound.play(won||Match.winner==='draw'?'win':'lose'); UI.results(gain); this.room.started=false; break; }
    }
  },
  weaponDef(id){ return WEAPONS[id]||(id==='vmg'?Vehicles.MG:id==='vrocket'?Vehicles.ROCKET:null); },
  snapshot(m){
    Match.time=m.time; Match.score=m.score;
    for(const [id,x,y,z,yaw,pitch,wid,st] of m.p){ if(id===this.id) continue; const a=this.others.get(id); if(!a) continue; a.net=[x,y,z,yaw,pitch]; if(WEAPONS[wid]) a.wid=wid; a.stance=STANCE[st]?st:'stand'; a.aimY=STANCE[a.stance].aim; }
    for(const [i,x,y,z,yaw,pitch,roll,turret,speed] of m.v){ const v=Vehicles.all[i]; if(v&&v!==Player.vehicle&&!v.dead) v.net=[x,y,z,yaw,pitch,roll,turret,speed]; }
  },
  follow(v,dt){
    const n=v.net; if(!n) return; const k=Math.min(1,dt*10), far=Math.hypot(n[0]-v.x,n[2]-v.z)>25, L=(a,b)=>far?b:lerp(a,b,k), ang=(a,b)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*(far?1:k);
    const ox=v.x, oz=v.z; v.x=L(v.x,n[0]); v.y=L(v.y,n[1]); v.z=L(v.z,n[2]); v.yaw=ang(v.yaw,n[3]); v.pitch=n[4]; v.roll=L(v.roll,n[5]); v.turret=ang(v.turret,n[6]); v.speed=n[7];
    if(v.kind==='tank'){ v.v=n[7]; v.phase+=Math.hypot(v.x-ox,v.z-oz); } else v.state=v.y<2?'parked':'fly';
  },
  /* ---------- ما يرسله جهازي ---------- */
  update(dt){
    if(!this.ws) return;
    if((this.ping+=dt)>20){ this.ping=0; this.send({t:'ping'}); }
    if(Match.mode!=='online'||!Match.live) return;
    if((this.t+=dt)<0.066) return; this.t=0;
    const r=n=>Math.round(n*100)/100, P=Player, v=P.vehicle;
    const m={t:'state',s:[r(P.x),r(P.y),r(P.z),r(P.yaw),r(P.pitch),Profile.d.loadout[Weapons.slot],P.stance]};
    if(v) m.v=[r(v.x),r(v.y),r(v.z),r(v.yaw),r(v.pitch),r(v.roll),r(v.turret),r(v.kind==='tank'?v.v:v.speed)];
    this.send(m);
  },
  shot(w,o,vel,homing,seek){ const r=n=>Math.round(n*100)/100; this.send({t:'shot',w,o:o.map(r),v:vel.map(r),h:homing,s:!!seek}); },
  hit(a,dmg,head){ const w=this.weaponDef(this.weapon); if(!w) return; const base=w.dmg*(head?1.6:1); this.send({t:'hit',to:a===Player?this.id:a.id,w:w.id,k:Math.min(1,dmg/base),head:!!head}); },
  vhit(v,dmg){ const w=this.weaponDef(this.weapon); if(!w||!w.vdmg) return; this.send({t:'vhit',v:v.id,w:w.id,k:Math.min(1,dmg/w.vdmg)}); }
};
