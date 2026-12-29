/* ===================== التسلق: زر القفز أمام حاجز أو جدار قصير يتسلقه، والمشي من حافة عالية ينزلك بهدوء ===================== */
const Climb={
  MAX:2.35, MIN:0.55,
  /* أعلى صندوق تحت أو فوق مربع صغير، بين الارتفاعين */
  top(x,z,r,y0,y1){
    let best=null; const [a,b,c,d]=World.cells(x-r,z-r,x+r,z+r);
    for(let j=c;j<=d;j++) for(let i=a;i<=b;i++) for(const q of World.grid[j*World.GN+i])
      if(x+r>q.min[0]&&x-r<q.max[0]&&z+r>q.min[2]&&z-r<q.max[2]&&q.max[1]>y0&&q.min[1]<y1&&(best===null||q.max[1]>best)) best=q.max[1];
    return best;
  },
  /* هل أمام اللاعب شيء يُتسلق؟ يعيد مكان الوصول أو null */
  find(P){
    if(!World.grid||!P.ground||P.stance!=='stand'||!P.alive||P.vehicle) return null;
    const fx=-Math.sin(P.yaw), fz=-Math.cos(P.yaw);
    for(let d=P.half+0.05;d<=P.half+0.75;d+=0.1){
      const h=this.top(P.x+fx*d,P.z+fz*d,0.12,P.y+this.MIN,P.y+this.MAX); if(h===null) continue;
      if(h-P.y>this.MAX||h-P.y<this.MIN) return null;
      /* فوق الحاجز مكان يكفي للوقوف، والطريق للأعلى مفتوح */
      if(!P.free(P.x,h+0.02,P.z)) return null;
      for(const extra of [0.42,0.25,0.12]){ const x=P.x+fx*(d+extra), z=P.z+fz*(d+extra); if(Math.abs(x)<World.HALF-1&&Math.abs(z)<World.HALF-1&&World.height(x,z)<h&&P.free(x,h+0.02,z)) return {x,y:h+0.001,z}; }
      return null;
    }
    return null;
  },
  /* ارتفاع ما تحت قدمي اللاعب */
  floor(P){ const b=this.top(P.x,P.z,P.half,-1,P.y+0.02); return Math.max(World.height(P.x,P.z),b===null?0:Math.min(b,P.y+0.02),0); },
  start(P,to){
    const up=to.y>P.y, h=Math.abs(to.y-P.y);
    P.climb={t:0,up,dur:up?0.5+h*0.2:0.34+h*0.14,from:{x:P.x,y:P.y,z:P.z},to};
    P.vx=P.vy=P.vz=0; P.aim=0; P.healT=0; P.running=false; Weapons.reloading=false; Weapons.burstLeft=0; HUD.ammo(); Sound.play('jump');
  },
  step(P,dt){
    const c=P.climb; c.t+=dt; const k=clamp(c.t/c.dur,0,1), f=c.from, to=c.to;
    /* الصعود: يرفع جسمه أولاً ثم يتقدم فوق الحافة. النزول: يتدلى ثم يسقط بخفة */
    const ky=c.up?ease(clamp(k/0.7,0,1)):k*k, kh=c.up?ease(clamp((k-0.45)/0.55,0,1)):ease(k);
    P.x=lerp(f.x,to.x,kh); P.z=lerp(f.z,to.z,kh); P.y=lerp(f.y,to.y,ky);
    if(k>=1){ P.climb=null; P.ground=true; P.vy=0; P.landV-=c.up?0.7:1.6; Sound.play('land'); }
  }
};
