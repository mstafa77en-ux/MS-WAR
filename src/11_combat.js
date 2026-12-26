/* ===================== القتال: الأشعة، المقذوفات، الجسيمات، أهداف التدريب ===================== */
const Combat={
  /* شعاع ضد الجدران والأهداف والمقاتلين (خصوم مطلق النار فقط) */
  ray(o,d,max,owner){
    let hit=World.ray(o,d,max), best=hit?hit.t:max;
    for(const a of Match.actors){
      if(!a.alive||a===owner||a.vehicle||(owner&&a.team===owner.team)||Math.abs(a.x-o[0])>max+2||Math.abs(a.z-o[2])>max+2) continue;
      let k=null, head=false;
      /* الرأس كرة */
      const S=STANCE[a.stance||'stand'], bw=a.stance==='prone'?0.6:0.36, hx=a.x-o[0], hy=a.y+S.head-o[1], hz=a.z-o[2], tc=hx*d[0]+hy*d[1]+hz*d[2], q=hx*hx+hy*hy+hz*hz-tc*tc;
      if(q<0.052){ const th=tc-Math.sqrt(0.052-q); if(th>0&&th<best){ k=th; head=true; } }
      /* الجسم صندوق */
      let t0=0,t1=best,miss=false; const mn=[a.x-bw,a.y,a.z-bw], mx=[a.x+bw,a.y+S.body,a.z+bw];
      for(let i=0;i<3;i++){ if(Math.abs(d[i])<1e-8){ if(o[i]<mn[i]||o[i]>mx[i]){miss=true;break;} continue; }
        let u=(mn[i]-o[i])/d[i], v=(mx[i]-o[i])/d[i]; if(u>v){const s=u;u=v;v=s;} if(u>t0)t0=u; if(v<t1)t1=v; if(t0>t1){miss=true;break;} }
      if(!miss&&t0<best&&(k===null||t0<k)){ k=t0; head=false; }
      if(k!==null){ best=k; hit={t:k,point:[o[0]+d[0]*k,o[1]+d[1]*k,o[2]+d[2]*k],actor:a,head,normal:[-d[0],0,-d[2]],target:null}; }
    }
    /* المركبات: صناديق موجَّهة. تمر الطلقات من مركبات الزملاء، والحطام يحجبها */
    for(const v of Vehicles.all){
      if(owner&&(v===owner||v===owner.vehicle||(!v.dead&&v.team===owner.team))) continue;
      const k=Vehicles.rayHit(v,o,d,best);
      if(k!==null){ best=k; hit={t:k,point:[o[0]+d[0]*k,o[1]+d[1]*k,o[2]+d[2]*k],vehicle:v,normal:[-d[0],-d[1],-d[2]],target:null}; }
    }
    return hit;
  }
};
const Projectiles={
  list:[],
  spawn(p,v,w,owner,color,homing){ const b={p:p.slice(),v:v.slice(),w,owner,color,homing,life:w.id==='shotgun'?0.4:w.kind==='grenade'?2.2:3.5};
    /* صاروخ اللاعب نحو المركبة المحددة بالمربع */
    if(owner===Player&&w.kind==='rocket'&&Marks.armed()&&Marks.sel&&!Marks.sel.dead){ b.homing=Marks.sel; b.seek=true; b.life=9; }
    this.list.push(b); Trails.add(b); return b; },
  update(dt){
    for(let i=this.list.length-1;i>=0;i--){
      const b=this.list[i]; b.life-=dt;
      if(b.seek){ if(b.homing&&!b.homing.dead){ if(Seek.step(b,dt)) this.list.splice(i,1); continue; } b.seek=false; b.homing=null; }
      b.v[1]-=b.w.gravity*dt;
      const T=b.homing; if(T&&!T.dead){ const d=[T.x-b.p[0],T.y+1.2-b.p[1],T.z-b.p[2]], l=Math.hypot(...d)||1, s0=Math.hypot(...b.v), k=Math.min(1,dt*3); for(let j=0;j<3;j++) b.v[j]=lerp(b.v[j],d[j]/l*s0,k); }
      const sp=Math.hypot(...b.v)||0.001, dir=b.v.map(v=>v/sp);
      const hit=Combat.ray(b.p,dir,sp*dt,b.owner);
      if(hit){
        /* القنبلة ترتد عن الجدران والأرض وتنفجر بعد انتهاء فتيلها، أو فور لمسها خصماً */
        if(b.w.kind==='grenade'&&!hit.actor&&!hit.vehicle&&b.life>0){ const n=hit.normal, dot=b.v[0]*n[0]+b.v[1]*n[1]+b.v[2]*n[2]; for(let j=0;j<3;j++){ b.v[j]=(b.v[j]-2*dot*n[j])*0.45; b.p[j]=hit.point[j]+n[j]*0.06; } continue; }
        Trails.push(b.trail,hit.point); this.impact(hit,b); this.list.splice(i,1); continue; }
      for(let k=0;k<3;k++) b.p[k]+=b.v[k]*dt;
      Trails.push(b.trail,b.p);
      if(b.w.kind==='rocket') FX.smoke(b.p,0.22,0.7,[0.72,0.7,0.68]);
      if(b.life<=0){ if(b.w.splash) this.impact({point:b.p.slice(),normal:[0,1,0]},b); this.list.splice(i,1); }
    }
  },
  impact(hit,b){
    const w=b.w, mine=b.owner===Player||(b.owner===Player.vehicle&&!!Player.vehicle);
    if(b.ghost){ /* طلقة لاعب آخر: مؤثرات فقط، والضرر يقرره جهازه عبر السيرفر */
      FX.burst(hit.point,hit.normal,b.color,5,4); if(w.splash) Boom.at(hit.point,w.splash); return; }
    Net.weapon=w.id;
    const p=hit.point.map((v,i)=>v+hit.normal[i]*0.05);
    FX.burst(p,hit.normal,hit.actor?[1,0.8,0.3]:w.kind==='grenade'?[1,0.65,0.2]:b.color,hit.vehicle?5:7,4);
    if(hit.vehicle){ const v=hit.vehicle; if(!v.dead&&v.team!==b.owner.team){ Vehicles.damage(v,w.vdmg||0,b.owner); if(mine) HUD.marker(); } if(!w.splash) Sound.at('clang',p[0],p[2],1,p[1]); }
    let got=false, head=false;
    if(hit.target){ Targets.hit(hit.target); got=mine; }
    if(hit.actor&&!w.splash){ const scale=b.owner.isPlayer?1:0.5; if(Match.damage(hit.actor,w.dmg*(hit.head?1.6:1)*scale,b.owner,hit.head)){ got=mine; head=hit.head&&mine; } }
    if(w.splash){
      Boom.at(p,w.splash);
      for(const v of Vehicles.all){ if(v===hit.vehicle||v.dead||v.team===b.owner.team) continue; const l=Math.hypot(v.x-p[0],v.y+1.2-p[1],v.z-p[2]); if(l<w.splash) Vehicles.damage(v,(w.vdmg||0)*(1-l/w.splash)*0.6,b.owner); }
      for(const q of World.targets){ const d=[q.x-p[0],q.y-p[1],q.z-p[2]], l=Math.hypot(...d);
        if(q.down<=0&&l<w.splash){ const wall=l>0.1&&World.ray(p,d.map(v=>v/l),l-0.05); if(!wall||wall.target===q){ Targets.hit(q); got=got||mine; } } }
      for(const a of Match.actors){ if(!a.alive||a.vehicle||(a.team===b.owner.team&&a!==b.owner)) continue;
        const d=[a.x-p[0],a.y+(a.stance&&a.stance!=='stand'?STANCE[a.stance].aim:0.9)-p[1],a.z-p[2]], l=Math.hypot(...d); if(l>=w.splash) continue;
        const wall=l>0.6&&World.ray(p,d.map(v=>v/l),l-0.3); if(wall&&!wall.target) continue;
        const dmg=w.dmg*(hit.actor===a?1:1-l/w.splash*0.75)*(a===b.owner?0.35:b.owner.isPlayer?1:0.55);
        if(Match.damage(a,dmg,b.owner,false)&&mine&&a!==Player) got=true; }
    } else if(!hit.actor&&!hit.vehicle) Sound.at('impact',p[0],p[2]);
    if(got){ Sound.play(head?'head':'ding'); HUD.marker(); }
    if(!hit.target&&!hit.actor&&!hit.vehicle) FX.mark(p,b.color);
  }
};
const FX={
  list:[], puffs:[], marks:[], buf:null,
  fires:[],
  clear(){ this.list.length=this.puffs.length=this.marks.length=this.fires.length=0; },
  fire(p,size,life=0.45){ if(Settings.d.effects!=='off'&&this.fires.length<40) this.fires.push({p:p.slice(),size,life,max:life}); },
  get max(){ const e=Settings.d.effects; return e==='off'?0:e==='full'&&Settings.d.quality!=='low'?260:80; },
  add(p,v,c,size,life,grav=9){ if(this.list.length<this.max) this.list.push({p:p.slice(),v:v.slice(),c,size,life,max:life,grav}); },
  smoke(p,size,life,c=[0.55,0.55,0.58]){ if(this.puffs.length<this.max/3) this.puffs.push({p:p.slice(),size,life,max:life,c}); },
  burst(p,n,c,count,speed){ if(Settings.d.effects!=='full') count=Math.ceil(count/3); for(let i=0;i<count;i++){ const v=[0,1,2].map(k=>n[k]*speed*0.5+(Math.random()-0.5)*speed); this.add(p,v,i%3?c:[1,1,0.9],0.04+Math.random()*0.05,0.2+Math.random()*0.35); } },
  mark(p,c){ this.marks.push({p,c,life:5}); if(this.marks.length>24) this.marks.shift(); },
  /* قصاصات ملونة عند الفوز */
  confetti(){ const n=Settings.d.effects==='full'?14:Settings.d.effects==='lite'?5:0; for(let i=0;i<n;i++){ const f=forward(Player.yaw,0); this.add([Player.x+f[0]*5+(Math.random()-0.5)*7,4.5,Player.z+f[2]*5+(Math.random()-0.5)*7],[(Math.random()-0.5),-0.5,(Math.random()-0.5)],[[1,0.2,0.2],[0.2,0.5,1],[1,0.85,0.2],[0.3,1,0.5]][i%4],0.09,2.6,0.8); } },
  update(dt){
    for(let i=this.list.length-1;i>=0;i--){ const q=this.list[i]; q.life-=dt; if(q.life<=0){ this.list.splice(i,1); continue; } q.v[1]-=q.grav*dt; for(let k=0;k<3;k++) q.p[k]+=q.v[k]*dt; }
    for(let i=this.puffs.length-1;i>=0;i--){ const q=this.puffs[i]; q.life-=dt; q.p[1]+=dt*0.7; if(q.life<=0) this.puffs.splice(i,1); }
    for(let i=this.fires.length-1;i>=0;i--){ const q=this.fires[i]; q.life-=dt; q.p[1]+=dt*0.8; if(q.life<=0) this.fires.splice(i,1); }
    for(let i=this.marks.length-1;i>=0;i--) if((this.marks[i].life-=dt)<=0) this.marks.splice(i,1);
  },
  flush(g){ if(!g.a.length) return 0; if(!this.buf) this.buf=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,this.buf); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(g.a),gl.DYNAMIC_DRAW); return g.a.length/10; },
  render(){
    let g=new Geo();
    const cube=(p,s,c)=>g.box(p[0],p[1],p[2],s,s,s,c,1);
    for(const q of this.list) cube(q.p,q.size*Math.min(1,q.life/q.max*1.5),q.c);
    for(const m of this.marks) cube(m.p,0.1*Math.min(1,m.life),[0.06+m.c[0]*0.2,0.06+m.c[1]*0.2,0.07+m.c[2]*0.2]);
    for(const b of Projectiles.list){ if(!b.seek){ cube(b.p,b.w.size*1.2,[1,0.95,0.55]); continue; }
      const s=Math.hypot(...b.v)||1; for(let k=0;k<6;k++) cube(b.p.map((q,i)=>q-b.v[i]/s*k*0.42),k===0?0.4:k===5?0.72:0.55,k===0?[1,0.25,0.15]:k===5?[1,0.8,0.2]:[0.85,0.87,0.9]); }
    let n=this.flush(g); if(n) draw({b:this.buf,n});
    /* دخان ونار: لوحات ناعمة تواجه الكاميرا */
    const sprite=(p,s,col,al)=>{ const R=this.right, U=this.up; for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]) g.v([p[0]+(R[0]*u+U[0]*v)*s,p[1]+(R[1]*u+U[1]*v)*s,p[2]+(R[2]*u+U[2]*v)*s],[u,v,al],col,13); };
    if(this.puffs.length){ g=new Geo(); for(const q of this.puffs){ const age=1-q.life/q.max; sprite(q.p,q.size*(1+age*1.8),q.c,(1-age)*0.55); }
      n=this.flush(g); blend(true); draw({b:this.buf,n}); blend(false); }
    if(this.fires.length){ g=new Geo(); for(const q of this.fires){ const k=q.life/q.max; sprite(q.p,q.size*(1.6-k*0.7),[1,0.45+k*0.3,0.12],k); sprite(q.p,q.size*0.6*(1.4-k),[1,0.9,0.6],k); }
      n=this.flush(g); blend(true,true); draw({b:this.buf,n}); blend(false); }
  },
  right:[1,0,0], up:[0,1,0]
};
const Targets={
  face:null, stand:null, hits:0, time:0,
  build(){
    let g=new Geo(); [[0.68,[0.95,0.95,0.93]],[0.53,[0.9,0.2,0.15]],[0.37,[0.95,0.95,0.93]],[0.22,[0.9,0.2,0.15]],[0.09,[1,0.82,0.2]]].forEach(([r,c],i)=>g.cyl(0,0,0,r,0.08+i*0.012,c,0,'z',20));
    this.face=g.mesh();
    g=new Geo(); g.box(0,0.5,0,0.12,1,0.12,[0.3,0.3,0.34]); g.box(0,0.04,0,0.8,0.08,0.5,[0.3,0.3,0.34]); this.stand=g.mesh();
    /* أهداف متحركة: تنزلق ذهاباً وإياباً */
    for(const [x,z,ax,az,sp] of [[-2,-20,4,0,1.1],[-25,37,6,0,0.8],[20,6,5,0,1.5],[0,40,4,0,1.8]]) World.targets.push({x,y:1.5,z,yaw:0,down:0,flash:0,nx:0,nz:1,r:0.68,move:{x,z,ax,az,sp}});
  },
  reset(){ this.hits=0; this.time=0; for(const q of World.targets){ q.down=0; q.flash=0; } HUD.hits(0); },
  hit(q){ if(q.down>0) return; q.down=3; q.flash=0.18; if(Match.mode==='training'){ this.hits++; HUD.hits(this.hits); Profile.addXP(5); } },
  update(dt){ this.time+=dt; for(const q of World.targets){ q.down=Math.max(0,q.down-dt); q.flash=Math.max(0,q.flash-dt); const m=q.move; if(m&&q.down<=0){ const s=Math.sin(this.time*m.sp); q.x=m.x+m.ax*s; q.z=m.z+m.az*s; } } },
  render(){
    for(const q of World.targets){
      const k=q.down>0?ease(clamp((3-q.down)/0.25,0,1))*ease(clamp(q.down/0.4,0,1)):0;
      const hinge=q.y-0.68, base=q.y>3?2.4:0;
      draw(this.stand,M.chain(M.t(q.x,base,q.z),M.ry(q.yaw),M.s(1,hinge-base,1)));
      draw(this.face,M.chain(M.t(q.x,hinge,q.z),M.ry(q.yaw),M.rx(-k*1.5),M.t(0,0.68,0)),1,q.flash*4);
    }
  }
};
