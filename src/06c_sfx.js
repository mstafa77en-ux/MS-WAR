/* ===================== أصوات اللاعب المرفقة: الملفات نفسها كما هي، بلا مرشحات ولا تغيير سرعة ولا صدى =====================
   الكود يختار فقط أي جزء من الملف يُشغَّل. */
const Sfx={
  buf:{},
  /* لكل سلاح: ملفه، ومقاطع [بداية، طول] بالثواني، أو مقطع يتكرر ما دام الرمي مستمراً */
  MAP:{ ak:{f:'ak',segs:[[1.79,0.42],[4.245,0.42],[3.292,0.3]]}, minigun:{f:'minigun',loop:[0.15,1.36]},
        shotgun:{f:'heavy',segs:[[0.11,1.6]]}, sniper:{f:'heavy',segs:[[0.11,1.66]]} },
  FAR:[1.72,30.8], far:null, farPos:1.72, n:0,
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
      if(!S){ if(Sound.shots.size>=10&&!mine) return;
        const src=c.createBufferSource(); src.buffer=this.buf[m.f]; src.loop=true; src.loopStart=m.loop[0]; src.loopEnd=m.loop[1];
        const env=c.createGain(), o=this.out(h.gain,h.pan); env.connect(o); src.connect(env); src.start(now,m.loop[0]); S={id,loop:true,src,env,o}; Sound.shots.set(key,S); }
      else S.o.gain.value=h.gain;
      S.until=now+(mine?0.12:0.16); return;
    }
    const [at,len]=m.segs[this.n++%m.segs.length], src=c.createBufferSource(); src.buffer=this.buf[m.f]; src.connect(this.out(h.gain,h.pan)); Sound.track(src); src.start(now,at,len);
  },
  reload(){ if(!Sound.ctx||!this.buf.reload) return false; const src=Sound.ctx.createBufferSource(); src.buffer=this.buf.reload; src.connect(this.out(1,0)); Sound.track(src); src.start(); return true; },
  /* رمي العدو من بعيد: ملف البعيد بمستوى كامل مهما كانت المسافة. يستمر ما دام الرمي، ويكمل من حيث وقف */
  volume(){ return Settings.d.master*Sound.level('weapon'); },
  farShot(){
    const c=Sound.ctx, now=c.currentTime; if(!this.buf.far) return false;
    if(!this.far){
      const src=c.createBufferSource(), g=c.createGain(); src.buffer=this.buf.far; src.loop=true; src.loopStart=this.FAR[0]; src.loopEnd=this.FAR[1];
      /* مباشرة إلى مكبر الصوت حتى لا يغيّره محدِّد الخلط */
      g.gain.value=this.volume(); src.connect(g); g.connect(c.destination); src.start(now,this.farPos); this.far={src,g,t:now,until:0};
    }
    this.far.until=now+1.6; return true;
  },
  stopFar(){
    const F=this.far; if(!F) return; this.far=null; const c=Sound.ctx, now=c.currentTime, [a,b]=this.FAR;
    this.farPos=a+((this.farPos-a+now-F.t)%(b-a)); F.g.gain.setValueAtTime(F.g.gain.value,now); F.g.gain.linearRampToValueAtTime(0,now+0.12); try{ F.src.stop(now+0.14); }catch(_){}
  },
  update(){ const F=this.far; if(!F) return; if(Sound.ctx.currentTime>F.until||Game.state!=='play') this.stopFar(); else F.g.gain.value=this.volume(); }
};
