/* ===================== قواعد المباراة: مواجهة الفرق + التدريب + خلفية القائمة ===================== */
const Match={
  mode:'demo', actors:[], bots:[], score:{red:0,blue:0}, time:0, limit:25, live:false, sounds:false, feed:[], endT:0,
  spawnPoint(team){
    if(this.mode==='conquest'&&this.live){ const p=Conquest.spawnPoint(team); if(p) return p; }
    const list=Bases.live()?Bases.spawns(team):World.spawns[team]; let best=list[0], bd=-1;
    for(const s of list){ let d=50; for(const a of this.actors) if(a.alive) d=Math.min(d,Math.hypot(a.x-s[0],a.z-s[1])*(a.team===team?3:1)); d+=Math.random(); if(d>bd){ bd=d; best=s; } }
    return best;
  },
  clear(){ this.actors=[]; this.bots=[]; this.feed=[]; this.score={red:0,blue:0}; this.live=false; this.sounds=false; this.endT=0; Projectiles.list.length=0; Trails.list.length=0; FX.clear(); Marks.reset(); Pad.close(); Boom.shock=Boom.flash=Boom.glow=0; Conquest.zones=[]; this.mode='demo'; HUD.feed(); Targets.reset(); Player.vehicle=null; Player.bandages=3; Player.vehicleKills=0; Sound.stopAllShots(); Vehicles.hudMode(null); },
  addBots(red,blue){ const names=BOTNAMES.slice().sort(()=>Math.random()-0.5); let i=0;
    for(const [team,n] of [['red',red],['blue',blue]]) for(let k=0;k<n;k++){ const b=new Bot(names[i++],team); this.bots.push(b); this.actors.push(b); } },
  /* بوتات تتقاتل خلف القائمة الرئيسية */
  demo(){ this.clear(); this.mode='demo'; World.load(Profile.d.map); Vehicles.reset('demo'); this.addBots(4,4); this.live=true; },
  rules(){ return {tanks:Profile.d.tanks,jets:Profile.d.jets}; },
  startTDM(choice){
    this.clear(); this.mode='tdm'; World.load(Profile.d.map); Vehicles.reset('tdm',this.rules());
    const team=choice==='auto'?(Math.random()<0.5?'red':'blue'):choice, size=Profile.d.players/2;
    this.limit=Profile.d.limit; this.time=Profile.d.minutes*60; this.sounds=true;
    Object.assign(Player,{team,kills:0,deaths:0,score:0,name:Profile.d.name});
    this.actors.push(Player); this.spawnPlayer();
    /* البوتات تكمل الفريقين بالتساوي */
    this.addBots(size-(team==='red'?1:0),size-(team==='blue'?1:0));
    Weapons.reset(); this.live=true;
  },
  startConquest(choice){
    this.clear(); this.mode='conquest'; World.load(Profile.d.map); Vehicles.reset('tdm',this.rules()); Conquest.reset(); Conquest.target=Profile.d.target; this.sounds=true;
    const team=choice==='auto'?(Math.random()<0.5?'red':'blue'):choice, size=Profile.d.players/2;
    this.limit=Profile.d.target; this.time=0;
    Object.assign(Player,{team,kills:0,deaths:0,score:0,name:Profile.d.name});
    this.actors.push(Player); this.spawnPlayer();
    this.addBots(size-(team==='red'?1:0),size-(team==='blue'?1:0));
    Weapons.reset(); this.live=true;
  },
  startTraining(){ this.clear(); this.mode='training'; World.load('city'); Vehicles.reset('training'); this.time=90; this.live=true; this.sounds=true;
    Object.assign(Player,{team:'red',kills:0,deaths:0,score:0,name:Profile.d.name}); Player.place(-2,20,0); Player.protect=0; Weapons.reset(); },
  /* مباراة أونلاين: اللاعبون الحقيقيون فقط، والسيرفر هو من يقرر الصحة والنقاط والوقت */
  startOnline(m){
    this.clear(); this.mode='online'; const room=m.room||{}; World.load(room.map||'city'); Vehicles.reset('online',{tanks:room.tanks??6,jets:room.jets??6}); this.limit=m.limit; this.time=m.time; this.score=m.score||{red:0,blue:0}; this.sounds=true;
    Object.assign(Player,{kills:0,deaths:0,score:0,name:Profile.d.name}); this.actors.push(Player);
    const own=Bases.on?this.spawnPoint(Player.team):m.spawn; Player.place(own[0],own[1],Player.team==='red'?-Math.PI/2:Math.PI/2); Weapons.reset(); this.live=true;
    for(const a of Net.others.values()){ Object.assign(a,{stance:'stand',aimY:1.2,alive:true,hp:100,kills:0,deaths:0,score:0,vehicle:null,die:0,net:null,y:-50});
      this.bots.push(a); this.actors.push(a); if(a instanceof Bot){ a.spawn(); a.respawn=1e9; } }
    (m.vehicles||[]).forEach(([hp,dead,driver,stored],i)=>{ const v=Vehicles.all[i]; if(stored) return; if(v.stored) Pad.deploy(v); v.hp=hp; if(dead){ v.dead=true; if(v.kind==='jet') v.state='wreck'; }
      const a=driver&&Net.others.get(driver); if(a){ v.driver=a; v.empty=false; a.vehicle=v; } });
  },
  spawnPlayer(){ const s=this.spawnPoint(Player.team); Player.place(s[0],s[1],Player.team==='red'?-Math.PI/2:Math.PI/2); Player.protect=2; Player.respawn=0; Weapons.reset(); Input.aim=false; },
  damage(a,dmg,by,head){
    if(!a.alive||a.protect>0||!this.live||Bases.shield(a,by)) return false;
    if(this.mode==='online'){ if(by===Player){ Net.hit(a,dmg,head); return a!==Player; } if(Net.mine(by)) Net.hit(a,dmg,head,by.id); return false; }
    a.hp-=dmg; a.hurtT=0;
    if(a===Player){ Sound.play('hurt'); Player.shake=Math.min(0.06,Player.shake+0.025); HUD.damage(by);
      if(Settings.d.vibrate&&navigator.vibrate) try{ navigator.vibrate(25); }catch(_){} }
    else { a.flash=0.6; if(!a.target&&by.alive&&Math.abs(a.x)<World.NH-2){ a.path=World.path(a.x,a.z,by.x,by.z); } }
    if(a.hp<=0) this.kill(a,by,head);
    return true;
  },
  kill(a,by,head){
    a.alive=false; a.hp=0; a.deaths++; a.respawn=4; a.die=0;
    if(by!==a){ by.kills++; by.score+=head?120:100; if(this.mode==='tdm') this.score[by.team]++; }
    else if(this.mode==='tdm') a.score=Math.max(0,a.score-50);
    if(this.mode!=='demo'){ this.feed.push({a:by,b:a,head,t:5}); if(this.feed.length>4) this.feed.shift(); HUD.feed(); }
    if(by===Player&&a!==Player){ Sound.play('kill'); Profile.d.kills++; Profile.addXP(head?120:100); }
    if(a===Player){ Player.killer=by; Input.resetToggles(); Weapons.reloading=false; Weapons.swapping=false; Weapons.burstLeft=0; }
  },
  update(dt){
    for(const b of this.bots) b.update(dt);
    for(let i=this.feed.length-1;i>=0;i--) if((this.feed[i].t-=dt)<=0){ this.feed.splice(i,1); HUD.feed(); }
    if(!this.live){ if(this.endT>0){ this.endT-=dt; if(this.winner===Player.team&&Math.random()<0.5) FX.confetti(); } return; }
    if(this.mode==='tdm'){
      this.time-=dt;
      if(!Player.alive){ Player.respawn-=dt; if(Player.respawn<=0) this.spawnPlayer(); }
      if(this.time<=0||this.score.red>=this.limit||this.score.blue>=this.limit) this.finish();
    } else if(this.mode==='conquest'){
      this.time+=dt;
      if(!Player.alive){ Player.respawn-=dt; if(Player.respawn<=0) this.spawnPlayer(); }
      Conquest.update(dt);
      if(this.score.red>=this.limit||this.score.blue>=this.limit) this.finish();
    } else if(this.mode==='training'){
      if(!Player.alive){ Player.respawn-=dt; if(Player.respawn<=0){ Player.place(-2,20,0); Weapons.reset(); } }
      this.time-=dt; if(this.time<=0) this.finishTraining();
    }
  },
  finish(){
    this.live=false; this.time=Math.max(0,this.time);
    const r=this.score.red, b=this.score.blue; this.winner=r===b?'draw':r>b?'red':'blue';
    const won=this.winner===Player.team, gain=won?300:this.winner==='draw'?150:80;
    if(won) Profile.d.wins++; Profile.addXP(gain);
    for(const a of this.bots) a.target=null;
    Input.resetToggles(); Sound.play(won||this.winner==='draw'?'win':'lose'); UI.results(gain);
    this.endT=4;
  },
  finishTraining(){
    this.live=false; const best=Math.max(Profile.d.best||0,Targets.hits), acc=Weapons.shots?Math.min(100,Math.round(Targets.hits/Weapons.shots*100)):0;
    Profile.d.best=best; Profile.save(); Input.resetToggles(); Sound.play('win'); UI.trainingEnd(Targets.hits,acc,best);
  }
};
