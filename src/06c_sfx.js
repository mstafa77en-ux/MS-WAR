/* ===================== أصوات اللاعب المرفقة: الملفات نفسها كما هي، بلا مرشحات ولا تغيير سرعة ولا صدى =====================
   الكود يختار فقط أي جزء من الملف يُشغَّل. */
const Sfx={
  buf:{},
  /* لكل سلاح: ملفه، ومقاطع [بداية، طول] بالثواني، أو مقطع يتكرر ما دام الرمي مستمراً */
  MAP:{ ak:{f:'ak',loop:[0.587,1.697],tail:1.797,end:2.15,period:0.1009}, minigun:{f:'minigun',loop:[0.15,1.36]},
        shotgun:{f:'heavy',segs:[[0.11,1.6]]}, sniper:{f:'heavy',segs:[[0.11,1.66]]} },
  /* رمي العدو من بعيد: مقطعان مقصوصان من صوت الفيديو (طلقة مفردة، ورشق صلي) بلا أي مرشح.
     الرشق: الجزء [0, FLOOP] يتكرر ما دام الرمي، ومن FTAIL آخر طلقة بذيلها الأصلي */
  FLOOP:1.395, FTAIL:1.682, far:null, ones:0, lastOne:0, n:0,
  decode(){
    for(const [k,s] of Object.entries(window.SFX_DATA||{}))
      Sound.ctx.decodeAudioData(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer,b=>this.buf[k]=b,()=>{});
  },
  has(id){ const m=this.MAP[id]; return !!(m&&this.buf[m.f]); },
  /* مخرج: مستوى واتجاه فقط */
  out(gain,pan){
    const c=Sound.ctx, g=c.createGain(); g.gain.value=gain; let tail=g;
    if(pan&&c.createStereoPanner){ const p=c.createStereoPanner(); p.pan.value=pan; g.connect(p); tail=p; }
    tail.connect(Sound.bus.weapon); return g;
  },
  shot(id,key,h){
    const m=this.MAP[id], c=Sound.ctx, now=c.currentTime, mine=key==='player';
    if(m.loop){
      let S=Sound.shots.get(key);
      if(S&&S.id!==id){ Sound.stopShot(key); S=null; }
      /* حد أعلى لأصوات اللاعبين الآخرين حتى ما يختنق صوت الموبايل */
      if(!S){ if(!mine&&[...Sound.shots.values()].filter(q=>q.other).length>=4) return;
        const src=c.createBufferSource(); src.buffer=this.buf[m.f]; src.loop=true; src.loopStart=m.loop[0]; src.loopEnd=m.loop[1];
        const env=c.createGain(), o=this.out(h.gain,h.pan); env.connect(o); src.connect(env); src.start(now,m.loop[0]); S={id,loop:true,src,env,o,t:now,other:!mine,m}; Sound.shots.set(key,S); }
      else S.o.gain.value=h.gain;
      /* مهلة تتحمل الإطارات البطيئة حتى ما ينقطع الرشق ويرجع */
      S.until=now+(mine?1.2:0.3); return;
    }
    const [at,len]=m.segs[this.n++%m.segs.length], src=c.createBufferSource(); src.buffer=this.buf[m.f]; src.connect(this.out(h.gain,h.pan)); Sound.track(src); src.start(now,at,len);
  },
  /* نهاية رشق AK: نكمل الطلقة الحالية بذيلها الأصلي من الملف، من نفس الموضع */
  tail(S){
    const m=S.m, c=Sound.ctx, now=c.currentTime, at=m.tail+((now-S.t)%m.period), src=c.createBufferSource(); src.buffer=this.buf[m.f]; src.connect(S.o); Sound.track(src); src.start(now,at,m.end-at);
  },
  reload(){ if(!Sound.ctx||!this.buf.reload) return false; const src=Sound.ctx.createBufferSource(); src.buffer=this.buf.reload; src.connect(this.out(1,0)); Sound.track(src); src.start(); return true; },
  /* رمي العدو من بعيد: ملف البعيد بمستوى كامل مهما كانت المسافة. يستمر ما دام الرمي، ويكمل من حيث وقف */
  volume(){ return Settings.d.master*Sound.level('weapon'); },
  /* مباشرة إلى مكبر الصوت حتى لا يغيّره محدِّد الخلط */
  farSource(name){ const c=Sound.ctx, src=c.createBufferSource(), g=c.createGain(); src.buffer=this.buf[name]; g.gain.value=this.volume(); src.connect(g); g.connect(c.destination); return {src,g}; },
  farShot(auto){
    const c=Sound.ctx, now=c.currentTime; if(!this.buf.far_one||!this.buf.far_burst) return false;
    if(auto){
      if(!this.far){ const F=this.farSource('far_burst'); F.src.loop=true; F.src.loopStart=0; F.src.loopEnd=this.FLOOP; F.src.start(now); this.far=F; }
      this.far.until=now+0.6;
    } else if(now-this.lastOne>0.22&&this.ones<3){ /* حد أعلى حتى لا تتكدس الطلقات ويعلگ الصوت */
      const F=this.farSource('far_one'); this.lastOne=now; this.ones++; Sound.live.add(F.src); F.src.onended=()=>{ this.ones--; Sound.live.delete(F.src); }; F.src.start(now);
    }
    return true;
  },
  /* tail: عند انتهاء الرمي نكمل بآخر طلقة وصداها. بدونه (إيقاف اللعبة) نسكت فوراً */
  stopFar(tail){
    const F=this.far; if(!F) return; this.far=null; const c=Sound.ctx, now=c.currentTime;
    F.g.gain.setValueAtTime(F.g.gain.value,now); F.g.gain.linearRampToValueAtTime(0,now+0.02); try{ F.src.stop(now+0.03); }catch(_){}
    if(tail){ const T=this.farSource('far_burst'); Sound.track(T.src); T.src.start(now,this.FTAIL); }
  },
  update(){ const F=this.far; if(!F) return; if(Game.state!=='play') this.stopFar(); else if(Sound.ctx.currentTime>F.until) this.stopFar(true); else F.g.gain.value=this.volume(); }
};
