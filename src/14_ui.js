/* ===================== واجهة اللعب (HUD) ===================== */
const HUD={
  spread:0, hitT:0, dmgT:0, dmgFrom:null, tags:[], cache:{},
  set(id,v){ if(this.cache[id]!==v){ this.cache[id]=v; $(id).innerHTML=v; } },
  ammo(){ const w=Weapons.cfg; this.cache.count=null; $('wname').textContent=w.n[Settings.d.lang==='en'?1:0]; this.set('count',Weapons.reloading?t('reloading'):Weapons.ammo[Weapons.slot]+' / '+w.mag); },
  hits(n){ $('hits').textContent=n; },
  marker(){ this.hitT=0.2; },
  damage(by){ this.dmgT=0.7; this.dmgFrom=by; },
  feed(){ $('feed').innerHTML=Match.feed.map(f=>`<div><b style="color:${TEAMS[f.a.team].css}">${esc(f.a.name)}</b> ${f.head?'◎':'›'} <b style="color:${TEAMS[f.b.team].css}">${esc(f.b.name)}</b></div>`).join(''); },
  mode(){ const m=Match.mode; $('board').hidden=m!=='tdm'&&m!=='online'&&m!=='conquest'; $('zones').hidden=$('zmarks').hidden=m!=='conquest'; $('capbox').hidden=true; $('cnote').style.opacity=0; $('feed').classList.toggle('low',m==='conquest'); $('counts').hidden=m==='training'; $('train').hidden=m!=='training'; $('hp').hidden=false; this.cache={}; this.ammo(); },
  clock(s){ s=Math.max(0,Math.ceil(s)); return (s/60|0)+':'+String(s%60).padStart(2,'0'); },
  update(dt){
    this.spread=approach(this.spread,Player.moving*(Player.running?8:3)+Weapons.cfg.spread*180,10,dt); this.hitT=Math.max(0,this.hitT-dt); this.dmgT=Math.max(0,this.dmgT-dt);
    $('cross').style.setProperty('--gap',this.spread.toFixed(1)+'px'); $('hit').style.opacity=this.hitT>0?1:0;
    const scoped=Weapons.cfg.scope&&Player.aim>0.85; $('scope').hidden=!scoped; $('cross').hidden=scoped||!Player.alive;
    $('hurt').style.opacity=clamp(this.dmgT+(100-Player.hp)/140,0,0.9).toFixed(2);
    const by=this.dmgFrom;
    if(this.dmgT>0&&by&&by!==Player){ const a=Math.atan2(by.x-Player.x,-(by.z-Player.z))+Player.yaw; $('dir').style.transform=`rotate(${a}rad)`; $('dir').style.opacity=1; } else $('dir').style.opacity=0;
    const v=Player.vehicle, pc=v?v.hp/v.max*100:Player.hp;
    this.set('hpv',String(Math.ceil(Math.max(0,v?v.hp:Player.hp)))); $('hpbar').style.width=Math.max(0,pc)+'%';
    this.set('heal',`${t('heal')} ×${Player.bandages}`); $('heal').classList.toggle('dim',Player.bandages<=0||Player.hp>=100);
    if(v) this.set('vrocket',`${t('vrocket')}<small>${v.rockets}</small>`);
    this.set('counts',`${t('myk')} <b>${Player.kills}</b> &nbsp; ${t('myv')} <b>${Player.vehicleKills}</b>`);
    if(v){ $('cross').hidden=false; $('scope').hidden=true; }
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
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

/* ===================== القوائم ===================== */
const UI={
  screen:'loading', back:'menu', slot:0, preview:{yaw:0.7,pitch:0.15,dist:1.15,id:'ak'},
  show(name){
    this.screen=name;
    for(const el of document.querySelectorAll('.screen')) el.classList.toggle('show',el.id===name);
  },
  translate(){ document.documentElement.lang=Settings.d.lang; for(const el of document.querySelectorAll('.screen,.btn,.chip,#train')) el.dir=Settings.d.lang==='en'?'ltr':'rtl';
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
  acceptInvite(){ $('invite').hidden=true; const code=this.inv; if(Net.room&&Net.room.code===code) return; if(Game.state!=='menu'||Match.mode!=='demo') this.menu(); else Net.leaveRoom(); this.openOnline(); Net.request({t:'join',code}); },
  menu(){ Net.leaveRoom(); Sound.matchAudio(true); Game.state='menu'; hud.hidden=true; Pad.close(); Input.resetToggles(); HudEdit.close(); Match.demo(); this.profile(); this.show('menu'); },
  play(training){
    Game.state='play'; this.show('none'); hud.hidden=false; Input.resetToggles();
    training?Match.startTraining():this.teamMode==='conquest'?Match.startConquest(this.team):Match.startTDM(this.team);
    HUD.mode(); HudEdit.apply(); this.fullscreen();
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
    $('lcode').textContent=r.code;
    for(const team of ['red','blue']){ const list=r.players.filter(p=>p.team===team&&!p.bot);
      $('l_'+team).innerHTML=list.map(p=>`<div>${esc(p.name)}${p.id===r.host?' ★':''}${p.id===Net.id?' ◄':''}</div>`).join('')+(list.length<8?`<small>+${8-list.length} ${t('botsFill')}</small>`:'');
      $('j_'+team).textContent=`${t(team)} ${list.length}/8`; $('j_'+team).disabled=list.length>=8&&Player.team!==team; }
    this.fillFriends();
    $('lstart').hidden=r.host!==Net.id; $('lwait').hidden=r.host===Net.id;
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
    $('wstats').innerHTML=`<b>${w.num}. ${w.n[L]}</b>`+bar('dmg',w.dmg*w.pellets/150)+bar('rate',0.055/w.delay)+bar('mag',w.mag/150);
    const opts=(obj,key)=>Object.entries(obj).map(([k,v])=>`<button class="opt${Profile.d[key]===k?' on':''}" data-${key}="${k}" ${Profile.level<v.lv?'disabled':''}>${t(k)}${Profile.level<v.lv?`<br><small>${t('locked')} ${v.lv}</small>`:''}</button>`).join('');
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
      choice('fps',[[30,'30'],[45,'45'],[60,'60']])+choice('effects',[['full',t('full')],['lite',t('lite')],['off',t('fxOff')]])+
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
    on('bQuick',()=>{ Game.state='menu'; this.teamMode='tdm'; this.fillTeam(); this.show('team'); });
    on('bConq',()=>{ Game.state='menu'; this.teamMode='conquest'; this.fillTeam(); this.show('team'); });
    on('bTrain',()=>{ this.teamMode='tdm'; this.play(true); },'uiGo'); on('bLoad',()=>this.loadout()); on('bSet',()=>this.openSettings('menu'));
    for(const c of ['red','blue','auto']) on('t_'+c,()=>{ this.team=c; this.play(false); },'uiGo');
    /* قائمة مربع المركبات: لمسها لا يحرك النظر */
    $('vmenu').addEventListener('pointerdown',e=>e.stopPropagation());
    on('v_tank',()=>Pad.choose('tank')); on('v_jet',()=>Pad.choose('jet')); on('v_close',()=>Pad.close(),'uiBack');
    on('tBack',()=>this.show('menu'),'uiBack');
    on('lBack',()=>{ Game.state='menu'; this.show('menu'); },'uiBack');
    on('sBack',()=>{ this.show(this.back); },'uiBack');
    on('pResume',()=>this.resume(),'uiGo'); on('pSet',()=>this.openSettings('pauseM')); on('pExit',()=>this.menu(),'uiBack');
    on('pRestart',()=>this.play(Match.mode==='training'),'uiGo');
    on('rAgain',()=>this.play(Match.mode==='training'),'uiGo'); on('rMenu',()=>this.menu(),'uiBack');
    on('edDone',()=>{ const inGame=this.back==='pauseM'; HudEdit.close(); hud.hidden=!inGame; this.fillSettings(); this.show('settings'); });
    $('pname').addEventListener('change',e=>{ Profile.d.name=e.target.value.trim().slice(0,14)||'لاعب'; e.target.value=Profile.d.name; Profile.save(); });
    $('team').addEventListener('click',e=>{ const b=e.target.closest('[data-cfg]'); if(!b) return; const k=b.dataset.cfg; Profile.d[k]=k==='map'?b.dataset.v:+b.dataset.v; Profile.save(); Sound.play('uiClick'); this.fillTeam(); });
    $('loadout').addEventListener('click',e=>{
      const b=e.target.closest('button.opt'); if(!b) return; Sound.init(); Sound.play('uiClick'); const d=b.dataset;
      if(d.slot){ this.slot=+d.slot; this.preview.id=Profile.d.loadout[this.slot]; }
      if(d.w){ const L=Profile.d.loadout, j=L.indexOf(d.w); if(j>=0) L[j]=L[this.slot]; L[this.slot]=d.w; this.preview.id=d.w; }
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
    on('oCreate',()=>Net.request({t:'create',limit:Profile.d.limit,minutes:Profile.d.minutes}));
    on('oJoin',()=>{ const code=$('ocode').value.trim().toUpperCase(); if(code.length!==4){ Net.status('badCode'); return; } Net.request({t:'join',code}); });
    for(const c of ['red','blue']) on('j_'+c,()=>Net.send({t:'team',team:c}));
    on('lstart',()=>Net.send({t:'start'}),'uiGo'); on('lLeave',()=>{ Net.leaveRoom(); this.openOnline(); },'uiBack');
    body.addEventListener('input',e=>{ const g=e.target.dataset.vol; if(g){ Settings.d.vol[g]=+e.target.value; Settings.save(); Sound.apply(); return; } const k=e.target.dataset.k; if(!k) return; Settings.d[k]=+e.target.value; this.applySettings(); });
    body.addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; Sound.init(); Sound.play('uiClick'); const d=b.dataset;
      if(b.id==='sHud'){ HudEdit.open(); return; }
      if(d.pick){ const f=$('clipFile'); f.dataset.w=d.pick; f.value=''; f.click(); return; }
      if(d.unclip){ Clips.remove(d.unclip); this.fillSettings(); return; }
      if(b.id==='sReset'){ Settings.reset(); } else if(d.mute){ Settings.d.mute[d.mute]=!Settings.d.mute[d.mute]; } else if(d.k) Settings.d[d.k]=JSON.parse(d.v);
      this.applySettings(); this.translate(); this.profile(); this.fillSettings(); });
  },
  fillTeam(){ const d=Profile.d;
    const row=(k,key,list)=>`<div class="row"><span>${t(k)}</span><div>${list.map(v=>`<button class="opt${d[key]===v?' on':''}" data-cfg="${key}" data-v="${v}">${v}</button>`).join('')}</div></div>`;
    const conq=this.teamMode==='conquest'; $('tmode').textContent=t(conq?'conqT':'tdm');
    const maps=`<div class="row"><span>${t('map')}</span><div>${['city','desert'].map(v=>`<button class="opt${d.map===v?' on':''}" data-cfg="map" data-v="${v}">${t(v)}</button>`).join('')}</div></div>`;
    $('tcfg').innerHTML=conq?row('csize','csize',[4,6,8])+row('target','target',[150,300,500]):maps+row('size','size',[2,3,4,5,6,8])+row('limit','limit',[15,25,40])+row('minutes','minutes',[3,5,8]); }
};
