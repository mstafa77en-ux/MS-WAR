/* ===================== واجهة اللعب (HUD) ===================== */
const HUD={
  spread:0, hitT:0, dmgT:0, dmgFrom:null, tags:[], cache:{},
  set(id,v){ if(this.cache[id]!==v){ this.cache[id]=v; $(id).innerHTML=v; } },
  ammo(){ const w=Weapons.cfg; this.cache.count=null; $('wname').textContent=w.n[Settings.d.lang==='en'?1:0]; this.set('count',Weapons.reloading?t('reloading'):Weapons.ammo[Weapons.slot]+' / '+w.mag); },
  hits(n){ $('hits').textContent=n; },
  marker(){ this.hitT=0.2; },
  equip(){ const el=$('ammo'); el.classList.remove('equip'); void el.offsetWidth; el.classList.add('equip'); },
  healRing(){ const el=$('healring'), k=Player.alive&&!Player.vehicle&&Player.healT>0?clamp(Player.healT/HEAL_TIME,0,1):0; el.hidden=!k; if(!k) return;
    $('healarc').style.strokeDashoffset=(100*(1-k)).toFixed(1); this.set('healpct',Math.round(k*100)+'%'); this.set('healtxt',`${t('healing')}<small>${t('healCancel')}</small>`); },
  damage(by){ this.dmgT=0.7; this.dmgFrom=by; },
  feed(){ $('feed').innerHTML=Match.feed.map(f=>`<div><b style="color:${TEAMS[f.a.team].css}">${esc(f.a.name)}</b> ${f.head?'◎':'›'} <b style="color:${TEAMS[f.b.team].css}">${esc(f.b.name)}</b></div>`).join(''); },
  mode(){ const m=Match.mode; $('board').hidden=m!=='tdm'&&m!=='online'&&m!=='conquest'; $('zones').hidden=$('zmarks').hidden=m!=='conquest'; $('capbox').hidden=true; $('cnote').style.opacity=0; $('feed').classList.toggle('low',m==='conquest'); $('counts').hidden=m==='training'; $('train').hidden=m!=='training'; $('hp').hidden=false; this.cache={}; this.ammo(); },
  /* رسم المنظار حسب السلاح، ومسافة الهدف الحقيقية تحت المنتصف */
  sight(kind,dt){
    const el=$('scope'), pip=Game.lensR>0, key=kind+(pip?'@'+Math.round(Game.lensR):''); if(el.dataset.k!==key){ el.dataset.k=key; el.classList.toggle('pip',pip);
      /* داخل العدسة ثلاثية الأبعاد: علامة التصويب فقط، بلا غشاوة ولا إطار مرسوم */
      if(pip){ el.style.setProperty('--lens',(Game.lensR*2*200/194).toFixed(0)+'px'); el.innerHTML=`<svg viewBox="-100 -100 200 200"><defs><clipPath id="lensclip"><circle r="96"/></clipPath></defs><g clip-path="url(#lensclip)">${SIGHTS[kind].replace(/<rect[^>]*>/g,'').replace(/<circle r="78"[^>]*>/,'')}<circle r="93" fill="none" stroke="#000" stroke-width="9" opacity=".32"/></g></svg><b></b>`; }
      else el.innerHTML=`<svg viewBox="-100 -100 200 200"><defs><clipPath id="lensclip"><circle r="96"/></clipPath></defs><circle r="96" fill="rgba(120,170,220,.05)"/><g clip-path="url(#lensclip)">${SIGHTS[kind]}</g><circle r="97" fill="none" stroke="#0b0f17" stroke-width="4" opacity=".9"/><circle r="94.4" fill="none" stroke="#9fd0ff" stroke-width=".7" opacity=".55"/></svg><b></b>`; this.rangeT=0; }
    if(!['pgo','ring','arc','x4','x6','x8','tank','jet'].includes(kind)||(this.rangeT-=dt)>0) return;
    this.rangeT=0.2; const c=Player.camera(), hit=Combat.ray([c.x,c.y,c.z],forward(c.yaw,c.pitch),['x4','x6','x8','tank','jet'].includes(kind)?500:150,Player);
    el.lastChild.textContent=hit?Math.round(hit.t)+' m':'--- m';
  },
  clock(s){ s=Math.max(0,Math.ceil(s)); return (s/60|0)+':'+String(s%60).padStart(2,'0'); },
  update(dt){
    this.spread=approach(this.spread,Player.moving*(Player.running?8:3)+Weapons.cfg.spread*180,10,dt); this.hitT=Math.max(0,this.hitT-dt); this.dmgT=Math.max(0,this.dmgT-dt);
    $('cross').style.setProperty('--gap',this.spread.toFixed(1)+'px'); $('hit').style.opacity=this.hitT>0?1:0;
    const sk=Optics.sight(Weapons.cfg), scoped=Optics.zoomOn()&&!!sk&&Player.aim>0.85&&Player.alive;
    const lens=Pip.key(); this.healRing(); $('scope').hidden=!scoped||(!!lens&&!Game.lensR); $('cross').hidden=scoped||!Player.alive;
    if(scoped) this.sight(sk,dt);
    $('hurt').style.opacity=clamp(this.dmgT+(100-Player.hp)/140,0,0.9).toFixed(2);
    const by=this.dmgFrom;
    if(this.dmgT>0&&by&&by!==Player){ const a=Math.atan2(by.x-Player.x,-(by.z-Player.z))+Player.yaw; $('dir').style.transform=`rotate(${a}rad)`; $('dir').style.opacity=1; } else $('dir').style.opacity=0;
    const v=Player.vehicle, pc=v?v.hp/v.max*100:Player.hp;
    this.set('hpv',String(Math.ceil(Math.max(0,v?v.hp:Player.hp)))); $('hpbar').style.width=Math.max(0,pc)+'%';
    { const b=$('jump'), k=Player.canClimb, label=t(k?'climb':'jump'); if(b.textContent!==label) b.textContent=label; }
    this.set('heal',`${t('heal')} ×${Player.bandages}`); $('heal').classList.toggle('dim',Player.bandages<=0||Player.hp>=100);
    if(v){ this.set('vrocket',`${t('vrocket')}<small>${v.rockets}</small>`); $('vrocket').classList.toggle('dim',v.rockets<=0||v.reloadT>0);
      this.set('vreload',`${t('vreload')}<small>${v.reloads}</small>`); $('vreload').classList.toggle('dim',v.reloads<=0||v.rockets>=Vehicles.RMAX||v.reloadT>0);
      this.set('vstock',v.reloadT>0?`${t('vloading')} <b>${v.reloadT.toFixed(1)}</b>`:`${t('vmissiles')} <b>${v.rockets}/${Vehicles.RMAX}</b> · ${t('vrefills')} <b>${v.reloads}</b>`); }
    this.set('counts',`${t('myk')} <b>${Player.kills}</b> &nbsp; ${t('myv')} <b>${Player.vehicleKills}</b>`);
    if(v){ const on=!!lens&&Game.lensR>0; $('cross').hidden=on; $('scope').hidden=!on; if(on) this.sight(v.kind,dt); }
    if(Match.mode==='tdm'||Match.mode==='online'){ this.set('sr',String(Match.score.red)); this.set('sb',String(Match.score.blue)); this.set('clock',this.clock(Match.time)); }
    if(Match.mode==='conquest'){ this.set('sr',String(Match.score.red)); this.set('sb',String(Match.score.blue)); this.set('clock','/ '+Match.limit); }
    if(Match.mode==='training') this.set('tclock',this.clock(Match.time));
    $('dead').hidden=Player.alive||!Match.live;
    if(!Player.alive&&Match.live) this.set('dead',`${t('killedBy')} <b>${esc((Player.killer||Player).name)}</b><br>${t('respawn')} <i>${Math.ceil(Player.respawn)}</i>`);
  },
  /* أسماء الزملاء دائماً، واسم الخصم فقط حين يكون تحت التصويب ومرئياً */
  nametags(vp,cam){
    let n=0;
    const put=(x,y,z,html,color)=>{ const cw=vp[3]*x+vp[7]*y+vp[11]*z+vp[15]; if(cw<0.5) return;
      const sx=((vp[0]*x+vp[4]*y+vp[8]*z+vp[12])/cw*0.5+0.5)*VW, sy=(0.5-(vp[1]*x+vp[5]*y+vp[9]*z+vp[13])/cw*0.5)*VH;
      if(sx<0||sx>VW||sy<0||sy>VH) return;
      if(Game.lensR&&Math.hypot(sx-VW/2,sy-VH/2)>Game.lensR*0.95) return; /* خارج العدسة */
      let el=this.tags[n]; if(!el){ el=this.tags[n]=document.createElement('div'); el.className='tag'; $('tags').appendChild(el); }
      el.hidden=false; if(el.html!==html){ el.html=html; el.innerHTML=html; } el.style.color=color; el.style.transform=`translate(${sx}px,${sy}px) translate(-50%,-100%)`; n++; };
    if(Match.mode!=='demo'&&Game.state!=='results'){
      const eye=[cam.x,cam.y,cam.z], f=forward(cam.yaw,cam.pitch), aimed=Combat.ray(eye,f,90,Player);
      for(const a of Match.bots){
        if(!a.alive||a.vehicle||(a.team!==Player.team&&!(aimed&&aimed.actor===a))) continue;
        put(a.x,a.y+2.08,a.z,esc(a.name),TEAMS[a.team].css);
      }
      /* شريط صحة مستقل فوق كل مركبة */
      for(const v of Vehicles.all){
        const far=Math.hypot(v.x-cam.x,v.z-cam.z); if(v.dead||v===Player.vehicle||v.team!==Player.team||far>150||(far>55&&v.hp>=v.max)) continue;
        put(v.x,v.y+(v.kind==='tank'?3.6:2.8),v.z,`<i class="vbar"><u style="width:${Math.max(2,v.hp/v.max*100).toFixed(0)}%;background:${TEAMS[v.team].css}"></u></i>`,TEAMS[v.team].css);
      }
    }
    for(;n<this.tags.length;n++) this.tags[n].hidden=true;
  }
};
const line=(d,c,w=0.8)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
const ring=(r,c,w=0.8)=>`<circle r="${r}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
const SIGHTS={
  /* منظار الدبابة: علامة مدفع وخطوط مسافة. منظار الطائرة: دائرة تسديد سماوية */
  tank: line('M-96 0H-22M22 0H96','#8dff9a',1.1)+line('M-6 6L0 0L6 6','#8dff9a',1.6)+line('M0 12V70','#8dff9a',0.8)+line('M-12 22H12M-9 36H9M-6 50H6M-3 64H3','#8dff9a',1)+line('M-60 -5V5M-40 -4V4M40 -4V4M60 -5V5','#8dff9a',1)+line('M-70 -62H-52M-70 -62V-44M70 -62H52M70 -62V-44','#8dff9a',1.4),
  jet: ring(34,'#59f6ff',1.2)+ring(60,'#59f6ff',0.5)+`<circle r="1.8" fill="#59f6ff"/>`+line('M0 -46V-34M0 34V46M-46 0H-34M34 0H46','#59f6ff',1.4)+line('M-88 -18H-70L-64 -12M88 -18H70L64 -12M-88 18H-70L-64 12M88 18H70L64 12','#59f6ff',1),
  iron: line('M-30 12V0H-12M30 12V0H12','#0b0d12',5)+line('M0 30V2','#0b0d12',3)+`<circle cy="0" r="1.4" fill="#ffd23f"/>`,
  x1: `<circle r="2.6" fill="#ff2d20"/>`+ring(9,'#ff2d20',0.6)+`<rect x="-44" y="-36" width="88" height="72" rx="12" fill="none" stroke="#11151d" stroke-width="6"/>`,
  x2: ring(16,'#4dff7a',1.4)+`<circle r="1.8" fill="#4dff7a"/>`+line('M0 16V40M-40 0H-16M16 0H40','#4dff7a',1)+ring(78,'#05070c',5),
  x3: line('M-10 11L0 0L10 11','#ff2d20',2.6)+line('M0 14V100M-100 0H-24M24 0H100','#000',1.6)+ring(36,'#000',0.6),
  x4: line('M-100 0H100M0 -100V100','#000',0.7)+line('M-100 0H-36M36 0H100M0 36V100','#000',3)+line('M-8 14H8M-6 26H6M-4 38H4M-12 -3V3M12 -3V3M-24 -3V3M24 -3V3','#000',0.9)+`<circle r="1.3" fill="#ff2d20"/>`,
  x6: line('M-100 0H100M0 -100V100','#000',0.6)+line('M-100 0H-48M48 0H100M0 48V100','#000',3.2)+[-36,-24,-12,12,24,36].map(v=>`<circle cx="${v}" r="1.6"/><circle cy="${v}" r="1.6"/>`).join(''),
  x8: line('M-100 0H100M0 -100V100','#000',0.5)+line('M-100 0H-52M52 0H100M0 52V100M0 -100V-52','#000',3.6)+[5,10,15,20,25,30,35,40,45].map(v=>line(`M${v} -${v%10?1.5:3}V${v%10?1.5:3}M-${v} -${v%10?1.5:3}V${v%10?1.5:3}M-${v%10?1.5:3} ${v}H${v%10?1.5:3}`,'#000',0.6)).join('')+`<circle r="0.9" fill="#ff2d20"/>`,
  acog: line('M-100 0H-14M14 0H100M0 16V100','#000',1.4)+line('M-7 8L0 0L7 8','#ff2d20',2)+line('M-4 22H4M-3 32H3M-2 42H2','#000',1.2),
  holo: `<rect x="-52" y="-42" width="104" height="84" rx="20" fill="none" stroke="#11151d" stroke-width="7"/>`+ring(20,'#ff3b30',1.6)+`<circle r="1.8" fill="#ff3b30"/>`+line('M0 -26V-18M0 18V26M-26 0H-18M18 0H26','#ff3b30',1.6),
  pgo: line('M-30 0H-5M5 0H30M0 -6V6','#7dff7a',1.1)+line('M-24 -3V3M-16 -3V3M16 -3V3M24 -3V3M-10 14H10M-8 26H8M-6 38H6M0 8V46','#7dff7a',0.8)+line('M-60 55Q-30 30 -10 28M60 55Q30 30 10 28','#7dff7a',0.6),
  ring: ring(46,'#ff9a1f',2.2)+ring(20,'#ff9a1f',1)+`<circle r="1.6" fill="#ff9a1f"/>`+line('M0 -46V-28M0 28V46M-46 0H-28M28 0H46','#ff9a1f',1.6),
  arc: line('M-44 -22Q-60 0 -44 22M44 -22Q60 0 44 22','#ffd23f',2.4)+line('M-10 0H-3M3 0H10M0 -10V-3M0 3V10','#ffd23f',1.4)+line('M-18 30Q0 40 18 30','#ffd23f',1.2),
  web: ring(64,'#5fe6ff',1.4)+ring(42,'#5fe6ff',0.8)+ring(21,'#5fe6ff',0.8)+line('M0 -72V-8M0 8V72M-72 0H-8M8 0H72M-45 -45L-15 -15M15 15L45 45M45 -45L15 -15M-15 15L-45 45','#5fe6ff',0.6)+`<circle r="1.5" fill="#ff3b30"/>`
};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

/* ===================== القوائم ===================== */
const UI={
  screen:'loading', back:'menu', slot:0, preview:{yaw:0.7,pitch:0.15,dist:1.15,id:'ak'},
  show(name){
    this.screen=name;
    for(const el of document.querySelectorAll('.screen')) el.classList.toggle('show',el.id===name);
  },
  translate(){ setTimeout(()=>this.fillSetup()); document.documentElement.lang=Settings.d.lang; for(const el of document.querySelectorAll('.screen,.btn,.chip,#train,#maploading')) el.dir=Settings.d.lang==='en'?'ltr':'rtl';
    for(const el of document.querySelectorAll('[data-t]')) el.textContent=t(el.dataset.t);
    for(const el of document.querySelectorAll('[data-ph]')) el.placeholder=t(el.dataset.ph); },
  profile(){ const xp=Profile.d.xp%500; $('plevel').textContent=t('level')+' '+Profile.level; $('pxp').textContent=xp+' / 500 XP'; $('pbar').style.width=(xp/5)+'%'; $('pname').value=Profile.d.name; $('pname').readOnly=!!Account.d; },
  /* ---------- الحساب ---------- */
  showAccount(){ Game.state='menu'; $('aname').value=Profile.d.name==='لاعب'?'':Profile.d.name; $('askip').hidden=!window.PREVIEW; $('acode').value=''; $('astatus').textContent=''; this.show('account'); },
  accountDone(){ this.profile(); if(this.screen==='account') this.show('menu'); if(this.screen==='settings') this.fillSettings(); },
  accountFail(){ if(this.screen==='account') $('askip').hidden=false; },
  /* ---------- الأصدقاء والدعوات ---------- */
  fillFriends(){
    const inRoom=new Set((Net.room?Net.room.players:[]).map(p=>p.name));
    const html=Net.friends.map(f=>`<div class="friend"><i class="${f.online?'on':''}"></i><span>${esc(f.name)}</span><small>${inRoom.has(f.name)?t('inRoom'):t(f.online?'isOnline':'isOffline')}</small>`+
      `<button class="opt" data-inv="${esc(f.name)}" ${!f.online||inRoom.has(f.name)?'disabled':''}>${t('invite')}</button><button class="opt" data-unf="${esc(f.name)}" aria-label="${t('remove')}">✕</button></div>`).join('')||`<small>${t('noFriends')}</small>`;
    if(this.fhtml!==html){ this.fhtml=html; $('flist').innerHTML=html; }
  },
  showInvite(from,code){ this.inv=code; $('invtext').textContent=from+' '+t('invitesYou')+' '+code; $('invite').hidden=false; Sound.play('uiGo'); clearTimeout(this.invT); this.invT=setTimeout(()=>$('invite').hidden=true,45000); },
  acceptInvite(){ $('invite').hidden=true; const code=this.inv; if(Net.room&&Net.room.code===code) return; if(Game.state!=='menu'||Match.mode!=='demo') this.menu(); else Net.leaveRoom(); this.openOnline(); Net.request({t:'join',code,v:window.APP_VER}); },
  menu(){ Net.leaveRoom(); Sound.matchAudio(true); Game.state='menu'; hud.hidden=true; Pad.close(); Input.resetToggles(); HudEdit.close(); this.withMap(Profile.d.map,()=>{ Match.demo(); this.profile(); this.fillSetup(); this.show('menu'); }); },
  play(training){
    this.fullscreen();
    this.withMap(training?'city':Profile.d.map,()=>{
      Game.state='play'; this.show('none'); hud.hidden=false; Input.resetToggles();
      training?Match.startTraining():Profile.d.mode==='conquest'?Match.startConquest(this.team):Match.startTDM(this.team);
      HUD.mode(); HudEdit.apply();
    });
  },
  playOnline(m){
    Sound.init(); Sound.matchAudio(true); Game.state='play'; this.show('none'); hud.hidden=false; Input.resetToggles();
    Match.startOnline(m); HUD.mode(); HudEdit.apply(); this.fullscreen();
  },
  openOnline(){
    if(!Account.d&&!window.PREVIEW) return this.showAccount();
    Game.state='menu'; this.show('online'); Net.status(window.PREVIEW?'preview':''); Net.connect();
  },
  fillLobby(){
    const r=Net.room; if(!r) return;
    $('lcode').textContent=r.code; const size=r.size||8;
    for(const team of ['red','blue']){ const list=r.players.filter(p=>p.team===team&&!p.bot);
      $('l_'+team).innerHTML=list.map(p=>`<div>${esc(p.name)}${p.id===r.host?' ★':''}${p.id===Net.id?' ◄':''}</div>`).join('')+(list.length<size?`<small>+${size-list.length} ${t('botsFill')}</small>`:'');
      $('j_'+team).textContent=`${t(team)} ${list.length}/${size}`; $('j_'+team).disabled=list.length>=size&&Player.team!==team; }
    this.fillFriends();
    $('lstart').hidden=r.host!==Net.id; $('lwait').hidden=r.host===Net.id&&!r.public; $('lwait').textContent=t(r.public?'autoStart':'waitHost');
    $('linfo').textContent=`${t(r.map||'city')} — ${size*2} ${t('players')} — ${t('limit')} ${r.limit} — ${t('tank')} ${r.tanks} — ${t('jet')} ${r.jets}`;
  },
  async fullscreen(){ try{ await document.documentElement.requestFullscreen({navigationUI:'hide'}); await screen.orientation.lock('landscape'); }catch(_){} },
  pause(){ if(Game.state!=='play') return; Game.state='pause'; Input.resetToggles(); Sound.matchAudio(false); $('pRestart').hidden=Match.mode==='online'; this.show('pauseM'); },
  resume(){ Game.state='play'; Sound.matchAudio(true); this.show('none'); hud.hidden=false; },
  /* زر «رجوع» في كل قائمة، وزر الرجوع في أندرويد */
  goBack(){
    if(HudEdit.on) return $('edDone').click();
    if(!$('invite').hidden) return $('invNo').click();
    const map={team:'tBack',loadout:'lBack',settings:'sBack',online:'oBack',lobby:'lLeave',pauseM:'pResume',results:'rMenu'};
    if(map[this.screen]) $(map[this.screen]).click(); else if(Game.state==='play') this.pause();
  },
  results(gain){
    Game.state='results'; hud.hidden=true;
    const w=Match.winner, won=w===Player.team;
    $('rtitle').textContent=t(w==='draw'?'draw':won?'win':'lose'); $('rtitle').className=w==='draw'?'':won?'won':'lost';
    $('rscore').innerHTML=`<b style="color:${TEAMS.red.css}">${Match.score.red}</b> : <b style="color:${TEAMS.blue.css}">${Match.score.blue}</b> <small>+${gain} XP</small>`;
    const rows=Match.actors.slice().sort((a,b)=>b.score-a.score||a.deaths-b.deaths);
    $('rtable').innerHTML=`<tr><th>#</th><th>${t('player')}</th><th>${t('kills')}</th><th>${t('deaths')}</th><th>${t('points')}</th></tr>`+
      rows.map((a,i)=>`<tr class="${a===Player?'me':''}"><td>${i+1}</td><td style="color:${TEAMS[a.team].css}">${esc(a.name)}</td><td>${a.kills}</td><td>${a.deaths}</td><td>${a.score}</td></tr>`).join('');
    this.show('results');
  },
  trainingEnd(hits,acc,best){ Game.state='results'; hud.hidden=true; $('rtitle').textContent=t('trainEnd'); $('rtitle').className='won';
    $('rscore').innerHTML=`${t('hits')}: <b>${hits}</b>`; $('rtable').innerHTML=`<tr><th>${t('acc')}</th><th>${t('best')}</th></tr><tr><td>${acc}%</td><td>${best}</td></tr>`; this.show('results'); },
  /* شاشة التجهيزات */
  loadout(){
    Game.state='loadout'; this.preview.id=Profile.d.loadout[this.slot]; this.show('loadout'); this.fillLoadout();
  },
  fillLoadout(){
    const L=Settings.d.lang==='en'?1:0, id=this.preview.id, w=WEAPONS[id];
    $('slots').innerHTML=Profile.d.loadout.map((q,i)=>`<button class="opt${i===this.slot?' on':''}" data-slot="${i}">${t('slot')} ${i+1}<br><small>${WEAPONS[q].n[L]}</small></button>`).join('');
    $('wlist').innerHTML=Object.values(WEAPONS).map(q=>`<button class="opt wpn${q.id===id?' on':''}" data-w="${q.id}">${q.num}. ${q.n[L]}</button>`).join('');
    const bar=(k,v)=>`<div class="stat"><span>${t(k)}</span><i><u style="width:${clamp(v,0.06,1)*100}%"></u></i></div>`;
    $('wstats').innerHTML=`<b>${w.num}. ${w.n[L]}</b><div>${w.sn[L]}</div>`+bar('dmg',w.dmg*w.pellets/150)+bar('rate',0.055/w.delay)+bar('mag',w.mag/150);
    const opts=(obj,key)=>Object.entries(obj).map(([k,v])=>`<button class="opt${Profile.d[key]===k?' on':''}" data-${key}="${k}" ${Profile.level<v.lv?'disabled':''}>${t(k)}${Profile.level<v.lv?`<br><small>${t('locked')} ${v.lv}</small>`:''}</button>`).join('');
    const cur=Optics.of(id), list=COMPAT[id]||[];
    $('scopes').innerHTML=list.length?`<button class="opt${cur?'':' on'}" data-sc="">${t('noScope')}<br><small>${w.sn[L]}</small></button>`+list.map(k=>`<button class="opt${cur===k?' on':''}" data-sc="${k}">${SCOPES[k].n}<br><small>${SCOPES[k].d[L]}</small></button>`).join(''):'';
    $('scnote').textContent=list.length?(cur?t('scOn')+' '+SCOPES[cur].n:''):t('noScopes');
    $('skins').innerHTML=opts(SKINS,'skin'); $('fxs').innerHTML=opts(FXCOL,'fx');
  },
  /* إعدادات: كل خيار يطبَّق فوراً ويُحفظ */
  openSettings(from){ this.back=from; this.fillSettings(); this.show('settings'); },
  fillSettings(){
    const s=Settings.d;
    const range=(k,min,max,step)=>`<label>${t(k)}<input type="range" id="s_${k}" data-k="${k}" min="${min}" max="${max}" step="${step}" value="${s[k]}"></label>`;
    const choice=(k,list)=>`<div class="row"><span>${t(k)}</span><div>${list.map(([v,n])=>`<button class="opt${s[k]===v?' on':''}" data-k="${k}" data-v='${JSON.stringify(v)}'>${n}</button>`).join('')}</div></div>`;
    $('sbody').innerHTML=range('master',0,1,0.05)+range('music',0,1,0.05)+range('sfx',0,1,0.05)+
      `<div class="row"><span>${t('volumes')}</span></div>`+Sound.groups.map(g=>`<label><button class="opt${s.mute[g]?'':' on'}" data-mute="${g}">${t('g_'+g)}</button><input type="range" data-vol="${g}" min="0" max="1.5" step="0.05" value="${s.vol[g]??1}"></label>`).join('')+
      choice('shock',[[true,t('on')],[false,t('off')]])+choice('echo',[[true,t('on')],[false,t('off')]])+
      range('sensX',0.3,2.5,0.05)+range('sensY',0.3,2.5,0.05)+choice('vibrate',[[true,t('on')],[false,t('off')]])+
      choice('quality',[['low',t('low')],['medium',t('medium')],['high',t('high')]])+choice('models',[['low',t('low')],['medium',t('medium')],['high',t('high')]])+choice('shadows',[[true,t('on')],[false,t('off')]])+
      choice('res',[['speed',t('resSpeed')],['auto',t('resAuto')],['max',t('resMax')]])+choice('fps',[[30,'30'],[60,'60'],[90,'90'],[120,'120']])+choice('zoomfx',[['on',t('on')],['off',t('off')]])+choice('effects',[['full',t('full')],['lite',t('lite')],['off',t('fxOff')]])+
      range('btnScale',0.7,1.4,0.05)+range('btnAlpha',0.25,1,0.05)+choice('lang',[['ar','العربية'],['en','English']])+
      `<div class="row"><b>${t('clips')}</b></div>`+Object.values(WEAPONS).map(w=>`<div class="row clip"><span>${w.num}. ${w.n[s.lang==='en'?1:0]}<small>${Clips.source[w.id]?'✓ '+esc(Clips.source[w.id]==='built'?w.num+'.*':Clips.source[w.id]):t('missing')}</small></span><div><button class="opt" data-pick="${w.id}">${t('pick')}</button>${Clips.source[w.id]?`<button class="opt" data-unclip="${w.id}">${t('remove')}</button>`:''}</div></div>`).join('')+
      (Account.d?`<div class="row"><span>${t('recovery')}</span><b class="sel" dir="ltr">${Account.d.token.match(/.{4}/g).join('-')}</b></div><div class="row"><small>${t('recoveryHint')}</small></div>`:'')+
      `<div class="row"><button class="opt" id="sHud">${t('editHud')}</button><button class="opt" id="sReset">${t('reset')}</button></div>`;
  },
  applySettings(){ Settings.save(); Sound.apply(); Game.applyQuality(); HudEdit.apply(); },
  initAccount(){
    const on=(id,fn)=>$(id).addEventListener('click',()=>{ Sound.init(); Sound.play('uiClick'); fn(); });
    const make=()=>{ const name=$('aname').value.trim(); if(name.length<2){ Net.status('badName'); return; } Net.request({t:'register',name}); };
    on('acreate',make); $('aname').addEventListener('keydown',e=>{ if(e.key==='Enter') make(); });
    on('arestore',()=>{ const token=$('acode').value.toUpperCase().replace(/[^A-Z0-9]/g,''); if(token.length!==16){ Net.status('badAuth'); return; } Net.request({t:'auth',token}); });
    on('askip',()=>{ Net.queue=[]; Net.status(''); this.show('menu'); });
    on('invYes',()=>this.acceptInvite()); on('invNo',()=>$('invite').hidden=true);
    for(const id of ['invite']) $(id).addEventListener('pointerdown',e=>e.stopPropagation());
    const add=()=>{ const name=$('fname').value.trim(); if(name){ Net.raw({t:'addFriend',name}); $('fname').value=''; } };
    on('fadd',add); $('fname').addEventListener('keydown',e=>{ if(e.key==='Enter') add(); });
    $('flist').addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; Sound.play('uiClick');
      if(b.dataset.inv) Net.raw({t:'invite',name:b.dataset.inv}); else if(b.dataset.unf) Net.raw({t:'delFriend',name:b.dataset.unf}); });
  },
  init(){
    this.initAccount();
    const on=(id,fn,snd='uiClick')=>$(id).addEventListener('click',()=>{ Sound.init(); Sound.play(snd); fn(); });
    on('bQuick',()=>{ Game.state='menu'; this.fillTeam(); this.show('team'); });
    on('bRandom',()=>this.quickMatch(),'uiGo');
    on('bTrain',()=>this.play(true),'uiGo'); on('bLoad',()=>this.loadout()); on('bSet',()=>this.openSettings('menu'));
    for(const c of ['red','blue','auto']) on('t_'+c,()=>{ this.team=c; this.play(false); },'uiGo');
    /* قائمة مربع المركبات: لمسها لا يحرك النظر */
    $('vmenu').addEventListener('pointerdown',e=>e.stopPropagation());
    on('v_tank',()=>Pad.choose('tank')); on('v_jet',()=>Pad.choose('jet')); on('v_apc',()=>Pad.choose('apc')); on('v_close',()=>Pad.close(),'uiBack');
    on('tBack',()=>this.show('menu'),'uiBack');
    on('lBack',()=>{ Game.state='menu'; this.show('menu'); },'uiBack');
    on('sBack',()=>{ this.show(this.back); },'uiBack');
    on('pResume',()=>this.resume(),'uiGo'); on('pSet',()=>this.openSettings('pauseM')); on('pExit',()=>this.menu(),'uiBack');
    on('pRestart',()=>this.play(Match.mode==='training'),'uiGo');
    on('rAgain',()=>{ if(Match.mode==='online'&&Net.room){ Game.state='menu'; this.fillLobby(); this.show('lobby'); } else this.play(Match.mode==='training'); },'uiGo'); on('rMenu',()=>this.menu(),'uiBack');
    on('edDone',()=>{ const inGame=this.back==='pauseM'; HudEdit.close(); hud.hidden=!inGame; this.fillSettings(); this.show('settings'); });
    $('pname').addEventListener('change',e=>{ Profile.d.name=e.target.value.trim().slice(0,14)||'لاعب'; e.target.value=Profile.d.name; Profile.save(); });
    $('msetup').addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b||this.busy) return; Sound.init(); Sound.play('uiClick'); const d=Profile.d;
      if(b.dataset.step){ const k=b.dataset.step, up=+b.dataset.d; d[k]=k==='players'?clamp(d.players+up*2,2,20):clamp(d[k]+up,0,6); }
      else { const k=b.dataset.cfg, v=k==='map'||k==='mode'||k==='weather'?b.dataset.v:+b.dataset.v; const changed=d[k]!==v; d[k]=v; if(k==='map'&&changed) this.withMap(v,()=>Match.demo()); }
      Profile.save(); this.fillSetup(); });
    $('loadout').addEventListener('click',e=>{
      const b=e.target.closest('button.opt'); if(!b) return; Sound.init(); Sound.play('uiClick'); const d=b.dataset;
      if(d.slot){ this.slot=+d.slot; this.preview.id=Profile.d.loadout[this.slot]; }
      if(d.w){ const L=Profile.d.loadout, j=L.indexOf(d.w); if(j>=0) L[j]=L[this.slot]; L[this.slot]=d.w; this.preview.id=d.w; }
      if(d.sc!==undefined) Optics.set(this.preview.id,d.sc);
      if(d.skin){ Profile.d.skin=d.skin; ViewModel.setSkin(d.skin); }
      if(d.fx) Profile.d.fx=d.fx;
      Profile.save(); this.fillLoadout();
    });
    /* تدوير المجسم بإصبع، والتقريب بإصبعين */
    const pts=new Map(), area=$('pview'); let gap=0;
    area.addEventListener('pointerdown',e=>{ pts.set(e.pointerId,localXY(e)); try{ area.setPointerCapture(e.pointerId); }catch(_){} gap=0; });
    area.addEventListener('pointermove',e=>{ const old=pts.get(e.pointerId); if(!old) return; const now=localXY(e); pts.set(e.pointerId,now); const P=this.preview;
      if(pts.size===1){ P.yaw+=(now[0]-old[0])*0.012; P.pitch=clamp(P.pitch+(now[1]-old[1])*0.008,-0.9,0.9); }
      else { const [a,b]=[...pts.values()], g=Math.hypot(a[0]-b[0],a[1]-b[1]); if(gap) P.dist=clamp(P.dist*gap/Math.max(g,1),0.6,2); gap=g; } });
    for(const n of ['pointerup','pointercancel']) area.addEventListener(n,e=>{ pts.delete(e.pointerId); gap=0; });
    area.addEventListener('wheel',e=>{ this.preview.dist=clamp(this.preview.dist+e.deltaY*0.001,0.6,2); },{passive:true});
    $('zin').addEventListener('click',()=>this.preview.dist=clamp(this.preview.dist-0.15,0.6,2)); $('zout').addEventListener('click',()=>this.preview.dist=clamp(this.preview.dist+0.15,0.6,2));
    const body=$('sbody');
    $('clipFile').addEventListener('change',async e=>{ const f=e.target.files[0]; if(!f) return; if(!await Clips.set(e.target.dataset.w,f)) alert(t('badClip')); this.fillSettings(); });
    on('bOnline',()=>this.openOnline()); on('oBack',()=>{ Net.queue=[]; this.show('menu'); },'uiBack');
    on('oCreate',()=>Net.request(Net.roomRequest('create')));
    on('oJoin',()=>{ const code=$('ocode').value.trim().toUpperCase(); if(code.length!==4){ Net.status('badCode'); return; } Net.request({t:'join',code,v:window.APP_VER}); });
    for(const c of ['red','blue']) on('j_'+c,()=>Net.send({t:'team',team:c}));
    on('lstart',()=>Net.send({t:'start'}),'uiGo'); on('lLeave',()=>{ Net.leaveRoom(); if(Match.mode==='online') this.withMap(Profile.d.map,()=>{ Match.demo(); this.openOnline(); }); else this.openOnline(); },'uiBack');
    body.addEventListener('input',e=>{ const g=e.target.dataset.vol; if(g){ Settings.d.vol[g]=+e.target.value; Settings.save(); Sound.apply(); return; } const k=e.target.dataset.k; if(!k) return; Settings.d[k]=+e.target.value; this.applySettings(); });
    body.addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; Sound.init(); Sound.play('uiClick'); const d=b.dataset;
      if(b.id==='sHud'){ HudEdit.open(); return; }
      if(d.pick){ const f=$('clipFile'); f.dataset.w=d.pick; f.value=''; f.click(); return; }
      if(d.unclip){ Clips.remove(d.unclip); this.fillSettings(); return; }
      if(b.id==='sReset'){ Settings.reset(); } else if(d.mute){ Settings.d.mute[d.mute]=!Settings.d.mute[d.mute]; } else if(d.k) Settings.d[d.k]=JSON.parse(d.v);
      this.applySettings(); this.translate(); this.profile(); this.fillSettings(); });
  },
  fillTeam(){ const d=Profile.d, conq=d.mode==='conquest';
    $('tmode').textContent=`${t(conq?'conqT':'tdm')} — ${t(d.map)} — ${d.players} ${t('players')}`; },
  /* إعداد المباراة في القائمة الرئيسية: كل خيار يُحفظ ويُطبَّق داخل المباراة */
  fillSetup(){ const d=Profile.d, conq=d.mode==='conquest';
    const chips=(label,key,list,name)=>`<div class="mrow"><span>${t(label)}</span><div>${list.map(v=>`<button class="opt${d[key]===v?' on':''}" data-cfg="${key}" data-v="${v}">${name?name(v):v}</button>`).join('')}</div></div>`;
    const step=(label,key)=>`<div class="mrow"><span>${t(label)}</span><div dir="ltr"><button class="opt" data-step="${key}" data-d="-1">−</button><b>${d[key]}</b><button class="opt" data-step="${key}" data-d="1">+</button></div></div>`;
    $('msetup').innerHTML=chips('map','map',['city','desert','snow'],t)+(d.map==='city'?chips('weather','weather',['clear','rain'],v=>t('w'+v)):'')+chips('mode','mode',['tdm','conquest'],v=>t(v==='tdm'?'modeTdm':'modeConq'))+step('players','players')+
      (conq?chips('target','target',[150,300,500]):chips('limit','limit',[15,25,40,60])+chips('minutes','minutes',[3,5,8,12]))+step('tanksN','tanks')+step('jetsN','jets'); },
  /* تحميل الخريطة المختارة (مع رسالة، لأن البناء يأخذ لحظات) */
  withMap(name,fn){
    if(World.loadedMap===name) return fn();
    if(this.busy) return; this.busy=true; $('maploading').hidden=false;
    setTimeout(()=>{ try{ fn(); } finally{ this.busy=false; $('maploading').hidden=true; } },80);
  },
  quickMatch(){
    if(window.PREVIEW){ this.openOnline(); return; }
    if(!Account.d) return this.showAccount();
    this.openOnline(); Net.status('searching'); Net.request(Net.roomRequest('quick'));
  }
};
