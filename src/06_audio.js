/* ===================== الصوت: مولّد بالكود، يتغير تدريجياً مع المسافة، مع صدى ومجموعات مستقلة ===================== */
const Sound={
  ctx:null, noise:null, bus:{}, out:null, timer:null, beat:0, loops:null, recent:[],
  groups:['music','ui','move','weapon','hit','explosion','vehicle','tracks','air','city','result'],
  matchBus:null, live:new Set(), shots:new Map(),
  init(){
    if(this.ctx){ this.ctx.resume(); return; }
    const AC=window.AudioContext||window.webkitAudioContext; if(!AC) return;
    /* مخزن صوت أكبر قليلاً: يمنع التقطيع على الموبايلات المتوسطة */
    let c; try{ c=new AC({latencyHint:'balanced'}); }catch(_){ c=new AC(); } this.ctx=c;
    /* أندرويد يوقف الصوت أحياناً (إشعار أو مكالمة): أي لمسة ترجّعه */
    addEventListener('pointerdown',()=>{ if(c.state!=='running'&&!document.hidden) c.resume(); },true);
    const n=c.sampleRate; this.noise=c.createBuffer(1,n,c.sampleRate);
    const d=this.noise.getChannelData(0); for(let i=0;i<n;i++) d[i]=Math.random()*2-1;
    this.master=c.createGain();
    /* محدِّد يمنع تراكم أصوات اللاعبين من تجاوز المستوى العام */
    const comp=c.createDynamicsCompressor(); comp.threshold.value=-10; comp.ratio.value=14; comp.knee.value=6; comp.attack.value=0.003; this.master.connect(comp); comp.connect(c.destination);
    this.matchBus=c.createGain(); this.matchBus.connect(this.master);
    for(const g of this.groups){ this.bus[g]=c.createGain(); this.bus[g].connect(g==='ui'||g==='music'?this.master:this.matchBus); }
    /* صدى الشارع قصير، وصدى الساحة أطول */
    this.echo=[[0.11,0.28,2600],[0.24,0.34,1800]].map(([time,fb,cut])=>{ const inp=c.createGain(), dl=c.createDelay(1), f=c.createBiquadFilter(), g=c.createGain();
      dl.delayTime.value=time; f.type='lowpass'; f.frequency.value=cut; g.gain.value=fb; inp.connect(dl); dl.connect(f); f.connect(g); g.connect(dl); f.connect(this.matchBus); return inp; });
    this.apply(); this.startLoops(); Clips.decodeAll(); Sfx.decode();
    this.timer=setInterval(()=>this.music(),420);
    document.addEventListener('visibilitychange',()=>{ document.hidden?c.suspend():c.resume(); });
  },
  level(g){ const s=Settings.d; return s.mute[g]?0:(s.vol[g]??1)*(g==='music'?s.music:s.sfx); },
  apply(){ if(!this.ctx) return; this.master.gain.value=Settings.d.master; for(const g of this.groups) this.bus[g].gain.value=this.level(g); },
  env(vol,dur,delay,g){ const e=this.ctx.createGain(), t=this.ctx.currentTime+delay; e.gain.setValueAtTime(Math.max(0.001,vol),t); e.gain.exponentialRampToValueAtTime(0.001,t+dur); e.connect(this.out||this.bus[g]); return [e,t]; },
  tone(g,f0,f1,dur,vol,type='square',delay=0){ const [e,t]=this.env(vol,dur,delay,g), o=this.ctx.createOscillator(); o.type=type;
    o.frequency.setValueAtTime(f0,t); o.frequency.exponentialRampToValueAtTime(f1,t+dur); o.connect(e); this.track(o); o.start(t); o.stop(t+dur); },
  hiss(g,freq,dur,vol,delay=0,type='lowpass'){ const [e,t]=this.env(vol,dur,delay,g), s=this.ctx.createBufferSource(), f=this.ctx.createBiquadFilter();
    s.buffer=this.noise; s.loop=true; f.type=type; f.frequency.value=freq; s.connect(f); f.connect(e); this.track(s,g); s.start(t,Math.random()*0.4); s.stop(t+dur); },
  track(node,g){ this.live.add(node); node.onended=()=>this.live.delete(node); },
  /* إيقاف أصوات المباراة (قائمة الإيقاف) وإرجاعها */
  matchAudio(on){ if(!this.ctx) return; if(!on){ Sfx.stopFar(); this.stopAllShots(); for(const n of this.live) try{ n.stop(); }catch(_){} this.live.clear(); } this.matchBus.gain.value=on?1:0; },
  /* سلسلة مكانية: مستوى + مرشح حدة + اتجاه + صدى */
  chain(group){ const c=this.ctx, inp=c.createGain(), lp=c.createBiquadFilter(), sends=[]; lp.type='lowpass'; inp.connect(lp);
    let pan=null, tail=lp; if(c.createStereoPanner){ pan=c.createStereoPanner(); lp.connect(pan); tail=pan; } tail.connect(this.bus[group]);
    for(const e of this.echo){ const g=c.createGain(); g.gain.value=0; tail.connect(g); g.connect(e); sends.push(g); }
    return {inp,lp,pan,sends,group}; },
  place(ch,h,vol,smooth){ const set=(p,v)=>smooth?p.setTargetAtTime(v,this.ctx.currentTime,0.06):(p.value=v);
    set(ch.inp.gain,h.gain*vol); set(ch.lp.frequency,h.cut); if(ch.pan) set(ch.pan.pan,h.pan);
    ch.sends.forEach((s,i)=>set(s.gain,Settings.d.echo?h.wet*(i?this.open:1-this.open)*this.level(ch.group):0)); },
  /* صوت إطلاق سلاح: المقطع المرفوع إن وُجد، وإلا الصوت المؤقت الخاص بهذا السلاح فقط */
  shot(w,key,x,y,z){
    if(!this.ctx||Match.mode==='demo') return; const mine=key==='player', now=this.ctx.currentTime, buf=Clips.buf[w.id];
    const h=mine?{gain:1,cut:20000,pan:0,wet:0.08}:this.hear(x,y,z,10);
    /* أصوات اللاعب المرفقة (ما لم يرفع مقطعاً لهذا السلاح من الإعدادات) */
    if(!buf){
      if(!mine&&h.d>48&&key.team!==Player.team&&Sfx.farShot(w.auto)) return;
      if(Sfx.has(w.id)){
        if(!mine){ if(h.gain<0.015) return; this.recent=this.recent.filter(t=>now-t<0.25); if(this.recent.length>14) return; this.recent.push(now); }
        Sfx.shot(w.id,key,mine?{gain:1,pan:0}:h); return; } }
    if(!mine&&h.gain<0.015) return;
    const loop=buf&&w.auto&&buf.duration>0.45; let S=this.shots.get(key);
    if(S&&(S.id!==w.id||(S.loop&&!loop))){ this.stopShot(key); S=null; }
    if(loop){
      if(!S){ if(this.shots.size>=10&&!mine) return; const ch=this.chain('weapon'); this.place(ch,h,0.9); const src=this.ctx.createBufferSource(); src.buffer=buf; src.loop=true;
          const env=this.ctx.createGain(); env.gain.setValueAtTime(0,now); env.gain.linearRampToValueAtTime(1,now+0.015); src.connect(env); env.connect(ch.inp); src.start();
          S={id:w.id,loop:true,src,env,ch}; this.shots.set(key,S); }
      else this.place(S.ch,h,0.9,true);
      S.until=now+w.delay*(mine?2:2.4); return;
    }
    if(!mine){ this.recent=this.recent.filter(t=>now-t<0.25); if(this.recent.length>14) return; this.recent.push(now); }
    const ch=this.chain('weapon'); this.place(ch,h,0.9);
    if(buf){ const src=this.ctx.createBufferSource(); src.buffer=buf; const env=this.ctx.createGain(); src.connect(env); env.connect(ch.inp); this.track(src); src.start();
      if(w.auto){ this.stopShot(key); this.shots.set(key,{id:w.id,src,env,ch,until:now+Math.max(w.delay*2,buf.duration)}); } }
    else { this.out=ch.inp; this.play('w_'+w.id); this.out=null; }
  },
  stopShot(key){ const S=this.shots.get(key); if(!S) return; this.shots.delete(key); const t=this.ctx.currentTime, ak=S.m&&S.m.tail, fade=ak?0.008:0.04; S.env.gain.cancelScheduledValues(t); S.env.gain.setValueAtTime(S.env.gain.value,t); S.env.gain.linearRampToValueAtTime(0,t+fade); try{ S.src.stop(t+fade+0.01); }catch(_){} if(ak) Sfx.tail(S); },
  stopAllShots(){ for(const k of [...this.shots.keys()]) this.stopShot(k); },
  music(){
    if(!this.ctx||this.ctx.state!=='running'||this.level('music')===0) return;
    const i=this.beat++, roots=[55,55,65.4,49], r=roots[(i>>3)%4], v=Game.state==='play'?0.35:1;
    if(i%8===0){ this.tone('music',r*2,r*2,3.2,0.09*v,'sawtooth'); this.tone('music',r*3,r*3,3.2,0.05*v,'triangle'); }
    if(i%2===0) this.tone('music',r*1.5,r*0.5,0.25,0.22*v,'sine'); else this.hiss('music',6000,0.05,0.04*v);
    if(Game.state!=='play'&&i%4===3) this.tone('music',r*8*[1,1.2,1.5,1.33][(i>>2)%4],r*8,0.35,0.04,'triangle');
  },
  /* خصائص السمع من موقع: الشدة، حدة الصوت، الاتجاه، مقدار الصدى — كلها دوال متصلة في المسافة */
  hear(x,y,z,ref=9){
    const dx=x-Player.x, dy=y-(Player.y+1.6), dz=z-Player.z, d=Math.hypot(dx,dy,dz);
    const side=(dx*Math.cos(Player.yaw)-dz*Math.sin(Player.yaw))/(Math.hypot(dx,dz)||1);
    return { d, gain:1/(1+Math.pow(d/ref,1.7)), cut:350+15000*Math.exp(-d/22), pan:clamp(side*Math.min(1,d/4),-0.9,0.9), wet:clamp((d-5)/55,0,0.65) };
  },
  /* 0 = شارع بين مبانٍ، 1 = ساحة مفتوحة */
  openness(){
    let open=0; const o=[Player.x,Player.y+1.6,Player.z];
    for(let k=0;k<6;k++){ const a=k*1.047, h=World.ray(o,[Math.cos(a),0,Math.sin(a)],30); open+=(h?h.t:30)/30; }
    return clamp((open/6-0.25)*1.6,0,1);
  },
  open:0.5,
  at(name,x,z,vol=1,y=1.2){
    if(!this.ctx) return;
    const now=this.ctx.currentTime; this.recent=this.recent.filter(t=>now-t<0.25); if(this.recent.length>14) return; this.recent.push(now);
    if(Match.mode==='demo') return;
    const step=name.startsWith('step_'), h=this.hear(x,y,z,step?5:name==='boom'||name==='bigboom'?22:name==='flyby'?30:name==='cannon'?20:9);
    if(h.gain*vol<0.015) return;
    const c=this.ctx, inp=c.createGain(), lp=c.createBiquadFilter();
    lp.type='lowpass'; lp.frequency.value=h.cut; inp.gain.value=h.gain; inp.connect(lp);
    let tail=lp; if(c.createStereoPanner){ const p=c.createStereoPanner(); p.pan.value=h.pan; lp.connect(p); tail=p; }
    const group=step?'move':name==='boom'||name==='bigboom'?'explosion':name==='impact'||name==='clang'?'hit':name==='flyby'?'air':'weapon';
    tail.connect(this.bus[group]);
    if(Settings.d.echo&&h.wet>0.01) this.echo.forEach((e,i)=>{ const send=c.createGain(); send.gain.value=h.wet*(i?this.open:1-this.open)*this.level(group); tail.connect(send); send.connect(e); });
    this.out=inp; this.play(name,vol); this.out=null;
  },
  step(surface,vol){
    const H=(f,d,v,delay,type)=>this.hiss('move',f,d,v*vol,delay,type), T=(a,b,d,v,type)=>this.tone('move',a,b,d,v*vol,type), j=0.9+Math.random()*0.2;
    switch(surface){
      case 'asphalt': H(750*j,0.07,0.2); T(95*j,50,0.06,0.09,'sine'); break;
      case 'concrete': H(1900*j,0.045,0.14); H(500,0.07,0.12); break;
      case 'gravel': H(3200*j,0.05,0.1,0,'bandpass'); H(2100*j,0.07,0.12,0.04,'bandpass'); break;
      case 'grass': H(380*j,0.13,0.2); H(5200,0.09,0.025,0,'highpass'); break;
      case 'metal': H(2600,0.04,0.1); T(430*j,400,0.16,0.06,'triangle'); T(1120*j,1100,0.1,0.025,'sine'); break;
      case 'wood': T(190*j,110,0.09,0.16,'triangle'); H(900,0.05,0.09); break;
    }
  },
  play(name,vol=1){
    if(!this.ctx||vol<0.02) return; const T=(...a)=>this.tone(...a), H=(...a)=>this.hiss(...a), v=vol, W='weapon';
    if(name.startsWith('step_')) return this.step(name.slice(5),v*(this.out?2.2:1));
    switch(name){
      /* أصوات مؤقتة مولّدة بالكود: واحد مختلف لكل سلاح إلى أن يُرفع مقطعه */
      case 'w_sniper': this.hiss('weapon',5200,0.09,0.7,0,'highpass'); this.tone('weapon',190,38,0.42,0.55,'sawtooth'); this.hiss('weapon',1400,0.55,0.45,0.02); this.tone('weapon',900,300,0.05,0.2,'square',0.55); break;
      case 'w_ak': H(W,5200,0.03,0.6*v,0,'highpass'); H(W,2200,0.13,0.65*v); T(W,210,48,0.13,0.45*v,'square'); T(W,85,40,0.16,0.35*v,'sine'); H(W,800,0.34,0.22*v,0.03); break;
      case 'w_shotgun': H(W,5000,0.04,0.6*v,0,'highpass'); H(W,1400,0.4,0.95*v); T(W,110,26,0.42,0.65*v,'sine'); T(W,240,50,0.14,0.35*v,'square'); H(W,600,0.55,0.3*v,0.06); H(W,3200,0.05,0.22*v,0.52); H(W,1800,0.06,0.22*v,0.66); break;
      case 'w_rpg': H(W,3500,0.1,0.75*v); T(W,140,35,0.35,0.55*v,'sine'); H(W,900,1.1,0.65*v,0.04,'bandpass'); T(W,95,48,0.8,0.3*v,'sawtooth'); H(W,450,1.0,0.3*v,0.1); break;
      case 'w_at4': H(W,7000,0.06,0.9*v,0,'highpass'); H(W,500,0.75,1*v); T(W,70,22,0.7,0.75*v,'sine'); T(W,180,40,0.18,0.4*v,'square'); H(W,1800,0.6,0.3*v,0.09); break;
      case 'w_grenade': T(W,2900,2600,0.05,0.12*v,'triangle'); H(W,5000,0.03,0.2*v,0.04,'highpass'); H(W,800,0.22,0.3*v,0.08,'bandpass'); break;
      case 'w_minigun': H(W,4500,0.04,0.38*v); T(W,360,110,0.05,0.2*v,'sawtooth'); T(W,100,55,0.06,0.2*v,'sine'); break;
      case 'cannon': H('weapon',500,0.9,0.9*v); T('weapon',65,25,0.7,0.6*v,'sine'); H('weapon',4000,0.08,0.5*v); break;
      case 'pulse': T('weapon',1500,260,0.1,0.2*v,'sawtooth'); T('weapon',2400,700,0.07,0.1*v,'square'); H('weapon',3500,0.04,0.2*v,0,'highpass'); break;
      case 'vdoor': H('move',1600,0.09,0.3*v,0,'bandpass'); T('move',210,90,0.14,0.22*v,'triangle'); T('move',720,480,0.07,0.08*v,'square',0.22); H('move',900,0.12,0.22*v,0.24); T('move',60,140,0.5,0.1*v,'sawtooth',0.3); break;
      case 'vmg': H('weapon',2000,0.09,0.4*v); T('weapon',140,50,0.08,0.25*v,'square'); break;
      case 'rocket': H('weapon',1600,1.1,0.55*v,0,'bandpass'); H('weapon',5000,0.12,0.3*v); break;
      case 'clang': T('hit',900,640,0.14,0.14*v,'triangle'); H('hit',5000,0.04,0.25*v); break;
      case 'bigboom': H('explosion',3000,0.18,0.7*v); H('explosion',420,1.6,0.9*v); T('explosion',90,22,1.3,0.6*v,'sine'); H('explosion',1500,0.5,0.3*v,0.25); break;
      case 'capture': [523,659,784,1047].forEach((f,i)=>T('result',f,f,0.16,0.16*v,'triangle',i*0.1)); break;
      case 'lost': [392,311,233].forEach((f,i)=>T('result',f,f,0.2,0.16*v,'sawtooth',i*0.14)); break;
      case 'mark': T('ui',1300,1300,0.05,0.14*v,'square'); T('ui',1750,1750,0.07,0.14*v,'square',0.07); break;
      case 'bandage': H('move',3000,0.12,0.12*v,0,'highpass'); H('move',2200,0.14,0.14*v,0.18,'highpass'); T('move',520,780,0.25,0.1*v,'sine',0.34); break;
      case 'flyby': H('air',1400,2.2,0.7*v,0,'bandpass'); H('air',450,2.8,0.8*v,0.1); T('air',520,90,2.4,0.16*v,'sawtooth'); break;
      /* أصوات الأزرار: إلكترونية عسكرية قصيرة وخافتة */
      case 'uiClick': H('ui',5200,0.018,0.11,0,'highpass'); T('ui',1250,900,0.045,0.07,'square'); T('ui',320,180,0.06,0.09,'triangle'); break;
      case 'uiBack': H('ui',3000,0.02,0.09,0,'highpass'); T('ui',700,380,0.07,0.08,'square'); T('ui',240,120,0.08,0.09,'triangle',0.035); break;
      case 'uiGo': H('ui',4500,0.03,0.12,0,'highpass'); T('ui',520,520,0.06,0.09,'square'); T('ui',1040,1040,0.1,0.08,'square',0.07); T('ui',130,65,0.18,0.14,'sine'); break;
      case 'b_trigger': H('ui',3800,0.014,0.07,0,'highpass'); T('ui',420,260,0.025,0.035,'square'); break;
      case 'b_move': T('ui',240,150,0.055,0.11,'triangle'); H('ui',1400,0.03,0.06,0,'bandpass'); break;
      case 'b_weapon': H('ui',2600,0.022,0.13,0,'bandpass'); T('ui',520,340,0.03,0.07,'square'); H('ui',3400,0.022,0.11,0.055,'bandpass'); break;
      case 'b_view': T('ui',620,1500,0.09,0.06,'triangle'); T('ui',1900,1900,0.03,0.035,'square',0.085); break;
      case 'b_vehicle': T('ui',150,90,0.11,0.13,'sawtooth'); H('ui',900,0.09,0.07,0.02,'bandpass'); T('ui',760,760,0.04,0.05,'square',0.09); break;
      case 'b_arm': T('ui',980,980,0.035,0.07,'square'); T('ui',1470,1470,0.05,0.07,'square',0.05); T('ui',190,100,0.08,0.1,'triangle'); break;
      case 'b_med': T('ui',660,660,0.08,0.07,'sine'); T('ui',990,990,0.12,0.06,'sine',0.06); break;
      case 'impact': H('hit',1800,0.08,0.14*v); break;
      case 'boom': H('explosion',4000,0.05,0.6*v,0,'highpass'); H('explosion',2500,0.14,0.65*v); H('explosion',500,0.9,0.85*v); T('explosion',110,24,0.8,0.6*v,'sine'); H('explosion',220,1.3,0.45*v,0.15); break;
      case 'ding': T('hit',1200,1200,0.1,0.12,'triangle'); T('hit',1800,1800,0.16,0.1,'triangle',0.05); break;
      case 'head': T('hit',2200,2200,0.14,0.16,'triangle'); H('hit',8000,0.05,0.2); break;
      case 'hurt': T('hit',180,70,0.18,0.25,'sawtooth'); H('hit',600,0.15,0.3); break;
      case 'kill': T('result',660,660,0.09,0.15,'square'); T('result',990,990,0.16,0.15,'square',0.09); break;
      case 'win': [523,659,784,1047].forEach((f,i)=>T('result',f,f,0.5,0.18,'triangle',i*0.16)); break;
      case 'lose': [392,349,311,233].forEach((f,i)=>T('result',f,f*0.96,0.55,0.18,'sawtooth',i*0.22)); break;
      case 'reload': T(W,300,200,0.06,0.12*v); H(W,2500,0.06,0.2*v,0.55); T(W,400,900,0.2,0.08*v,'triangle',0.9); H(W,4000,0.05,0.25*v,1.2); break;
      case 'swap': H('move',1200,0.22,0.14*v,0,'bandpass'); T('move',220,520,0.18,0.08*v,'sine'); break;
      case 'equip': T('move',660,990,0.09,0.12*v,'triangle'); T('move',1320,1320,0.12,0.07*v,'sine',0.07); break;
      case 'healStart': H('move',2600,0.16,0.14*v,0,'highpass'); T('move',420,520,0.2,0.08*v,'sine'); break;
      case 'wrap': H('move',1800,0.2,0.12*v,0,'bandpass'); T('move',600,700,0.08,0.05*v,'sine',0.05); break;
      case 'jump': H('move',700,0.12,0.15*v); break;
      case 'land': H('move',350,0.18,0.4*v); break;
      case 'heal': T('move',500,1000,0.3,0.14,'sine'); break;
      case 'empty': T(W,150,100,0.05,0.1); break;
    }
  },
  /* أصوات مستمرة: محرك لكل دبابة وطائرة، وأجواء المدينة */
  startLoops(){
    const c=this.ctx;
    const noise=(type,freq,q=1)=>{ const s=c.createBufferSource(), f=c.createBiquadFilter(); s.buffer=this.noise; s.loop=true; f.type=type; f.frequency.value=freq; f.Q.value=q; s.connect(f); s.start(0,Math.random()); return f; };
    const osc=(type,freq,vol,to)=>{ const o=c.createOscillator(), g=c.createGain(); o.type=type; o.frequency.value=freq; g.gain.value=vol; o.connect(g); g.connect(to); o.start(); return o; };
    const emitter=group=>{ const inp=c.createGain(), lp=c.createBiquadFilter(), g=c.createGain(); lp.type='lowpass'; g.gain.value=0; inp.connect(lp); lp.connect(g);
      let pan=null; if(c.createStereoPanner){ pan=c.createStereoPanner(); g.connect(pan); pan.connect(this.bus[group]); } else g.connect(this.bus[group]);
      return {inp,lp,g,pan}; };
    const tanks=Vehicles.tanks.slice(0,7).map((t,i)=>{ const e=emitter('vehicle'), k=emitter('tracks'); const a=osc('sawtooth',36+i*2,0.5,e.inp), b=osc('square',54+i*3,0.18,e.inp);
      const r=c.createGain(); r.gain.value=0.5; noise('lowpass',200).connect(r); r.connect(e.inp);
      const clank=c.createGain(); clank.gain.value=0.3; noise('bandpass',2100,7).connect(clank); clank.connect(k.inp); const lfo=osc('square',9,0.28,clank.gain);
      return Object.assign(e,{a,b,lfo,k,base:36+i*2}); });
    const jets=Vehicles.jets.slice(0,7).map((j,i)=>{ const e=emitter('air'); const r=c.createGain(); r.gain.value=0.9; noise('bandpass',700,0.6).connect(r); r.connect(e.inp);
      const a=osc('sawtooth',180+i*6,0.07,e.inp), b=osc('sine',1400+i*40,0.035,e.inp); return Object.assign(e,{a,b,base:180+i*6}); });
    const wind=c.createGain(), traffic=c.createGain(); wind.gain.value=0.05; traffic.gain.value=0.09;
    noise('lowpass',420).connect(wind); wind.connect(this.bus.city); noise('lowpass',150).connect(traffic); traffic.connect(this.bus.city); osc('sine',0.07,0.035,traffic.gain);
    this.loops={tanks,jets,city:[wind,traffic],t:0,horn:6};
  },
  update(dt){
    const L=this.loops; if(!L) return;
    Sfx.update();
    for(const [key,S] of this.shots) if(this.ctx.currentTime>S.until) this.stopShot(key);
    L.t+=dt; if(L.t<0.08) return; const step=L.t; L.t=0;
    const now=this.ctx.currentTime, set=(p,v)=>p.setTargetAtTime(v,now,0.12);
    const k=Game.state==='play'?1:Game.state==='pause'?0:Game.state==='loadout'?0:0.3;
    this.open=approach(this.open,this.openness(),2,step);
    const move=(e,h,vol,cut)=>{ set(e.g.gain,h.gain*vol*k); set(e.lp.frequency,Math.min(cut,h.cut)); if(e.pan) set(e.pan.pan,h.pan); };
    /* المركبات أكثر من قنوات الصوت: تُعطى القنوات لمركبة اللاعب ثم الأقرب */
    const near=list=>list.filter(q=>!q.dead&&!(q.empty&&q.kind==='jet'&&Player.vehicle!==q)).sort((a,b)=>(Player.vehicle===a?-1:Math.hypot(a.x-Player.x,a.z-Player.z))-(Player.vehicle===b?-1:Math.hypot(b.x-Player.x,b.z-Player.z)));
    const tn=near(Vehicles.tanks), jn=near(Vehicles.jets);
    L.tanks.forEach((e,i)=>{ const t=tn[i]; if(!t){ set(e.g.gain,0); set(e.k.g.gain,0); return; }
      const mine=Player.vehicle===t, h=mine?{gain:0.55,cut:2600,pan:0}:this.hear(t.x,1.5,t.z,10), rev=clamp(Math.abs(t.v)/8,0,1);
      move(e,h,(t.empty&&!mine?0:0.4+rev*0.25),2600); const pit=t.apc?2.3:1; set(e.a.frequency,e.base*pit*(1+rev*(t.apc?0.8:0.45))); set(e.b.frequency,e.base*1.5*pit*(1+rev*(t.apc?0.8:0.45)));
      set(e.k.g.gain,t.apc?0:h.gain*rev*0.7*k); set(e.k.lp.frequency,Math.min(6000,h.cut)); if(e.k.pan) set(e.k.pan.pan,h.pan); set(e.lfo.frequency,4+rev*16); });
    L.jets.forEach((e,i)=>{ const j=jn[i], mine=!!j&&Player.vehicle===j; if(!j){ set(e.g.gain,0); return; }
      const h=mine?{gain:0.4,cut:3500,pan:0}:this.hear(j.x,j.y,j.z,40), v=j.vel||[0,0,0], dx=Player.x-j.x, dy=Player.y-j.y, dz=Player.z-j.z, radial=(v[0]*dx+v[1]*dy+v[2]*dz)/(Math.hypot(dx,dy,dz)||1);
      const doppler=mine?1+(j.speed-32)/150:clamp(1+radial/340,0.65,1.5); move(e,h,0.6,5000); set(e.a.frequency,e.base*doppler); set(e.b.frequency,(1400+i*40)*doppler); });
    for(const [i,g] of L.city.entries()) if(i===0) set(g.gain,0.035+this.open*0.04);
    L.horn-=step;
    if(L.horn<=0&&k>0){ L.horn=7+Math.random()*9;
      if(Math.random()<0.5){ this.tone('city',370,368,0.3,0.035,'square'); this.tone('city',466,462,0.3,0.03,'square'); }
      else for(let i=0;i<3;i++) this.tone('city',2600+Math.random()*500,3400,0.09,0.02,'sine',i*0.14); }
  }
};
