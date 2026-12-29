/* ===================== أصوات الرمي: تُحسب مرة واحدة داخل الجهاز، قريبة وبعيدة لكل سلاح ناري =====================
   القريب: طقّة حادة (1–9 كيلوهرتز) تخمد بسرعة مع دفعة واطية. البعيد: دوي مكتوم مع صدى متأخر. */
const Guns={
  /* crack/body: [قص واطي، قص عالي، زمن الخمود، القوة] · thump: [تردد بداية، نهاية، خمود، قوة] · tail: [قص عالي، خمود، قوة] */
  K:{ ak:{len:0.55,crack:[2800,9500,0.011,1.05],body:[1400,5200,0.040,0.95],thump:[180,70,0.028,0.26],tail:[3600,0.11,0.2],mech:[0.034,0.09]},
      minigun:{len:0.3,crack:[3000,9500,0.007,0.9],body:[1400,5200,0.024,0.85],thump:[200,85,0.02,0.22],tail:[3400,0.07,0.14]},
      sniper:{len:1.3,crack:[2200,10000,0.013,1.0],body:[500,3000,0.085,0.95],thump:[125,38,0.13,0.95],tail:[1400,0.42,0.34],mech:[0.62,0.14,0.78]},
      shotgun:{len:0.9,crack:[1600,7000,0.014,0.9],body:[300,2400,0.085,1.0],thump:[105,36,0.11,1.0],tail:[900,0.24,0.3],mech:[0.5,0.2,0.64]} },
  cache:{},
  has(id){ return !!this.K[id]; },
  buffer(ctx,id,far){
    const key=id+(far?'_far':''); if(this.cache[key]) return this.cache[key];
    const d=this.render(ctx.sampleRate,id,far), b=ctx.createBuffer(1,d.length,ctx.sampleRate); b.getChannelData(0).set(d); return this.cache[key]=b;
  },
  render(sr,id,far){
    const p=this.K[id], heavy=id==='sniper'?1.5:id==='shotgun'?1.25:id==='minigun'?0.6:1;
    const n=Math.ceil(sr*(far?1.1*heavy:p.len)), out=new Float32Array(n);
    let seed=id.length*7919+(far?131:17); const rnd=()=>{ seed=(seed*1664525+1013904223)>>>0; return seed/2147483648-1; };
    const lp=fc=>{ const a=1-Math.exp(-6.2832*fc/sr); let y1=0,y2=0; return x=>{ y1+=a*(x-y1); y2+=a*(y1-y2); return y2; }; };
    const hp=fc=>{ const f=lp(fc); return x=>x-f(x); };
    /* طبقة ضجيج مرشّحة تبدأ عند t0 */
    const layer=(lo,hi,tau,g,t0=0,att=0.0004)=>{ const H=hp(lo), L=lp(hi), s=Math.floor(t0*sr); for(let i=s;i<n;i++){ const t=(i-s)/sr, e=Math.min(1,t/att)*Math.exp(-t/tau); if(t>tau*7) break; out[i]+=H(L(rnd()))*e*g*2.2; } };
    const thump=(f0,f1,tau,g,t0=0)=>{ const s=Math.floor(t0*sr); let ph=0; for(let i=s;i<n;i++){ const t=(i-s)/sr; if(t>tau*7) break; ph+=6.2832*(f1+(f0-f1)*Math.exp(-t/tau))/sr; out[i]+=Math.sin(ph)*Math.min(1,t/0.0015)*Math.exp(-t/tau)*g; } };
    if(!far){
      const [a,b,c,t,w,m]=[p.crack,p.body,p.thump,p.tail,null,p.mech];
      layer(a[0],a[1],a[2],a[3]*1.35); layer(b[0],b[1],b[2],b[3]); thump(c[0],c[1],c[2],c[3]); layer(250,t[0],t[1],t[2],0.012,0.004);
      layer(1200,5200,0.02,0.28,0.028);                       /* ارتداد قصير عن الأرض */
      if(m){ layer(1800,6000,0.012,m[1],m[0]); if(m[2]) layer(1500,5000,0.014,m[1],m[2]); }
    } else {
      layer(90,1100,0.035*heavy,1.5,0,0.004); thump(95*(id==='minigun'?1.4:1),40,0.11*heavy,0.85); layer(60,480,0.28*heavy,0.75,0.02,0.02);
      layer(90,800,0.07*heavy,0.6,0.19,0.01); layer(70,520,0.12*heavy,0.36,0.43,0.02);
    }
    let peak=0; for(const v of out) if(Math.abs(v)>peak) peak=Math.abs(v);
    const k=(far?0.85:id==='minigun'?0.7:0.95)/(peak||1), drive=far?1.3:1.8, norm_=Math.tanh(drive), fade=Math.floor(sr*0.03);
    for(let i=0;i<n;i++){ out[i]=Math.tanh(out[i]*k*drive)/norm_*(far?0.85:0.95); if(i>n-fade) out[i]*=(n-i)/fade; }
    return out;
  }
};
