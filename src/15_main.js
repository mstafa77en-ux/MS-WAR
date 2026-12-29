/* ===================== حلقة اللعبة والرسم ===================== */
const Game={
  state:'loading', scale:1, last:0, frames:0, ft:0, time:0, fov:1.25,
  quality(){ return {low:{q:0,max:0.85,fog:0.0068,detail:30,view:0.8,refl:0,clouds:0,smap:0,aniso:1},medium:{q:1,max:1.2,fog:0.0062,detail:60,view:1,refl:1,clouds:1,smap:1024,aniso:4},high:{q:2,max:1.7,fog:0.0056,detail:120,view:1.3,refl:1,clouds:1,smap:2048,aniso:8}}[Settings.d.quality]; },
  applyQuality(){ ViewModel.setDetail(this.quality().q?2:1); useQuality(this.quality().q); Textures.sharpen(this.quality().aniso); this.scale=Math.min(window.devicePixelRatio||1,this.quality().max); this.resize(); },
  resize(){
    const W=window.innerWidth, H=window.innerHeight; rotated=H>W;
    VW=rotated?H:W; VH=rotated?W:H;
    stage.style.width=VW+'px'; stage.style.height=VH+'px';
    stage.style.transform=rotated?`translateX(${W}px) rotate(90deg)`:'none';
    stage.style.setProperty('--vh',VH+'px');
    canvas.width=Math.round(VW*this.scale); canvas.height=Math.round(VH*this.scale);
    HudEdit.apply();
  },
  /* الكاميرا: داخل اللعب من عين اللاعب، وفي القائمة تحليق بطيء فوق المدينة */
  camera(){
    if(this.shot) return this.shot;
    if(Match.mode==='demo'){ const a=this.time*0.06; const x=Math.sin(a)*48, z=Math.cos(a)*48; return {x,y:(World.name==='snow'?24:17)+Math.sin(a*2.3)*4,z,yaw:a+0.18,pitch:-0.3,roll:0,fov:1.05}; }
    const c=Player.camera(); if(!Player.vehicle) c.fov=lerp(Player.running?1.34:1.25,1.25/Optics.zoom(Weapons.cfg),ease(Player.aim)); return c;
  },
  render(dt){
    const aspect=VW/VH, q=this.quality();
    gl.clearColor(0.07,0.1,0.17,1); gl.viewport(0,0,canvas.width,canvas.height); gl.clear(gl.DEPTH_BUFFER_BIT|gl.STENCIL_BUFFER_BIT|gl.COLOR_BUFFER_BIT);
    if(this.state==='loadout'||(this.state==='menu'&&UI.screen==='loadout')) return this.renderPreview(aspect);
    const cam=this.camera(), sun=World.sun, fog=World.fog;
    useQuality(q.q);
    const sm=q.smap&&Settings.d.shadows&&HIGHP?SunMap.get(q.smap,cam.x,cam.z):null;
    gl.viewport(0,0,canvas.width,canvas.height);
    Stats.draws=0; Stats.tris=0;
    this.fov=approach(this.fov,cam.fov,14,dt||0.016);
    const vfov=aspect>1.2?this.fov*0.96:this.fov*1.15;
    const f=forward(cam.yaw,cam.pitch), r=[Math.cos(cam.yaw),0,-Math.sin(cam.yaw)];
    const u=[r[1]*f[2]-r[2]*f[1], r[2]*f[0]-r[0]*f[2], r[0]*f[1]-r[1]*f[0]];
    gl.disable(gl.DEPTH_TEST); gl.useProgram(skyProg);
    for(const i of [1,2,3]) gl.disableVertexAttribArray(i);
    gl.bindBuffer(gl.ARRAY_BUFFER,skyBuf); gl.enableVertexAttribArray(skyP); gl.vertexAttribPointer(skyP,2,gl.FLOAT,false,0,0);
    const tn=Math.tan(vfov/2);
    gl.uniform3fv(SU.uF,f); gl.uniform3fv(SU.uR,r); gl.uniform3fv(SU.uU,u); gl.uniform3fv(SU.uSun,sun); gl.uniform3fv(SU.uFog,fog); gl.uniform2f(SU.uT,tn*aspect,tn); gl.uniform1f(SU.uClouds,q.clouds); gl.uniform1f(SU.uTime,this.time);
    gl.drawArrays(gl.TRIANGLES,0,3);
    gl.useProgram(prog); for(const a of Object.values(A)) gl.enableVertexAttribArray(a); gl.enable(gl.DEPTH_TEST);
    const view=M.chain(M.rz(-cam.roll),M.rx(-cam.pitch),M.ry(-cam.yaw),M.t(-cam.x,-cam.y,-cam.z)), vp=M.mul(M.persp(vfov,aspect,0.12,900),view);
    gl.uniformMatrix4fv(U.uVP,false,vp);
    gl.uniform3f(U.uEye,cam.x,cam.y,cam.z); gl.uniform3fv(U.uSun,sun); gl.uniform3fv(U.uFog,fog); gl.uniform1f(U.uFogD,q.fog*World.fogK);
    gl.uniform1f(U.uRefl,q.refl||Settings.d.models!=='low'?1:0); gl.uniform1f(U.uShadow,Settings.d.shadows?0.78:0); gl.uniform1f(U.uHalf,World.HALF);
    gl.uniform1f(U.uSmapOn,sm&&sm.ok?1:0); gl.uniform1f(U.uNB,0.14);
    if(sm&&sm.ok){ gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D,sm.tex); gl.activeTexture(gl.TEXTURE0); gl.uniformMatrix4fv(U.uL,false,sm.m); gl.uniform1f(U.uTexel,1/sm.size); }
    World.render(vp,cam,Settings.d.models==='high'?Math.max(q.detail,60):q.detail,q.view);
    Vehicles.render(cam);
    if(Match.mode!=='demo') Pad.render();
    if(Match.mode==='conquest') Conquest.render(cam);
    if(Settings.d.shadows){ blend(true); for(const a of Match.bots) if(a.alive&&Math.hypot(a.x-cam.x,a.z-cam.z)<60) Soldiers.shadowAt(a.x,a.y,a.z); blend(false); }
    if(Match.mode==='training') Targets.render();
    const reach=World.view*q.view, fx=-Math.sin(cam.yaw), fz=-Math.cos(cam.yaw);
    for(const b of Match.bots){ const dx=b.x-cam.x, dz=b.z-cam.z, d=Math.hypot(dx,dz); if(d>reach||(d>12&&dx*fx+dz*fz<d*0.25)) continue; b.render(); }
    if(this.extra) this.extra();
    FX.render();
    Vehicles.renderTrails();
    Trails.render(cam);
    if(Match.mode==='conquest') Conquest.markers(vp);
    Marks.update(vp,cam,dt||0.016);
    Pad.marker(vp);
    HUD.nametags(vp,cam);
    if(this.state!=='menu'&&this.state!=='results'&&Match.mode!=='demo'&&Player.alive&&!Player.vehicle&&!this.shot){ gl.clear(gl.DEPTH_BUFFER_BIT); ViewModel.render(aspect); }
  },
  renderPreview(aspect){
    const P=UI.preview, w=WEAPONS[P.id];
    useQuality(this.quality().q); for(const a of Object.values(A)) gl.enableVertexAttribArray(a); gl.enable(gl.DEPTH_TEST);
    gl.uniformMatrix4fv(U.uVP,false,M.persp(0.85,aspect,0.05,20));
    gl.uniform3f(U.uEye,0,0,0); gl.uniform1f(U.uFogD,0); gl.uniform3f(U.uSun,0.4,0.7,0.6); gl.uniform1f(U.uRefl,1); gl.uniform1f(U.uShadow,0); gl.uniform1f(U.uSmapOn,0);
    const center=w.kind==='grenade'?0:(-w.muzzle-0.25)/2;
    /* نزيح المجسم لمنتصف المساحة الظاهرة يسار قائمة الاختيار */
    const shift=-Math.tan(0.425)*aspect*Math.min(0.44,340/VW)*P.dist*(w.kind==='grenade'?0.45:1);
    const m=M.chain(M.t(shift,0,-P.dist*(w.kind==='grenade'?0.45:1)),M.rx(P.pitch),M.ry(P.yaw+1.57),M.t(0,0,center));
    if(this.quality().q){ const p=ViewModel.parts[P.id], k=Optics.of(P.id), list=[[p.body,m],[p.mag,m]]; if(k){ const mt=Optics.MOUNT[P.id]; list.push([Optics.mesh(k),M.mul(m,M.t(mt[0],mt[1],mt[2]))]); }
      GearShadow.apply(list,xfP(m,[0,0,-center]),1,[0.4,0.7,0.6]); }
    draw(ViewModel.parts[P.id].body,m); draw(ViewModel.parts[P.id].mag,m); Optics.draw(P.id,m);
  },
  step(dt){
    this.time+=dt;
    Sound.update(dt); Boom.update(dt);
    Net.update(dt);
    /* في الأونلاين المباراة لا تتوقف عند فتح القائمة */
    if(this.state==='pause'&&Match.mode!=='online') return;
    Vehicles.update(dt);
    if(this.state==='play'||(this.state==='pause'&&Match.mode==='online')){ Player.update(dt); Weapons.update(dt); ViewModel.update(dt); }
    Match.update(dt); Projectiles.update(dt); FX.update(dt); Targets.update(dt); Trails.update(dt);
    if(this.state==='play'){ HUD.update(dt); Pad.update(dt); if(Match.mode==='conquest') Conquest.hud(dt); }
  },
  loop(now){
    requestAnimationFrame(n=>this.loop(n));
    const cap=Settings.d.fps; if(cap<60&&now-this.last<1000/cap-4) return;
    const raw=(now-this.last)/1000||0.016; this.last=now;
    const dt=clamp(raw,0,0.05);
    this.step(dt); this.render(dt);
    this.frames++; this.ft+=raw;
    if(this.ft>=0.5){
      const fps=this.frames/this.ft; $('fps').textContent=Math.round(fps)+' FPS';
      this.lowT=(this.lowT||0)+this.ft; if(this.lowT<2){ this.frames=0; this.ft=0; return; } this.lowT=0;
      const max=Math.min(window.devicePixelRatio||1,this.quality().max);
      if(this.state==='play'){ if(fps<Math.min(42,cap*0.8)&&this.scale>0.6){ this.scale=Math.max(0.6,this.scale-0.12); this.resize(); }
        else if(fps>cap*0.93&&this.scale<max){ this.scale=Math.min(max,this.scale+0.06); this.resize(); } }
      this.frames=0; this.ft=0;
    }
  },
  /* تحميل حقيقي: الشريط يتقدم بعد إنجاز كل خطوة */
  async boot(){
    Settings.load(); Profile.load(); UI.translate();
    const steps=[
      ['textures',()=>Textures.build()], ['city',()=>{ const m=MAPS[Profile.d.map]?Profile.d.map:'city'; World.name=m; if(m==='desert') World.buildDesert(); else if(m==='snow') World.buildSnow(); else World.build(); World.loadedMap=m; }], ['vehicles',()=>Vehicles.build()], ['weapons',()=>ViewModel.build()], ['controls',()=>Conquest.build()], ['teams',()=>Soldiers.build()],
      ['targets',()=>Targets.build()], ['controls',()=>{ Input.init(); HudEdit.init(); UI.init(); }], ['match',()=>Match.demo()], ['sounds',()=>Clips.load()]
    ];
    const wait=()=>new Promise(r=>setTimeout(r,60));
    for(let i=0;i<steps.length;i++){ await wait(); await steps[i][1](); $('lbar').style.width=Math.round((i+1)/steps.length*100)+'%'; $('lpct').textContent=Math.round((i+1)/steps.length*100)+'%'; }
    addEventListener('resize',()=>{ Input.release(); this.resize(); }); this.applyQuality();
    canvas.addEventListener('webglcontextlost',e=>e.preventDefault());
    canvas.addEventListener('webglcontextrestored',()=>location.reload());
    requestAnimationFrame(n=>{ this.last=n; this.loop(n); });
    /* إبلاغ التطبيق أن هذه النسخة اشتغلت (وإلا يرجع للنسخة المدمجة) */
    try{ console.log('MSWAR boot v'+window.APP_VER+' kept='+(localStorage.getItem('mswar_probe')||'no')); localStorage.setItem('mswar_probe','yes'); if(window.Native) Native.booted(); }catch(_){}
    $('lenter').hidden=false;
    $('loading').addEventListener('click',()=>{ Sound.init(); Sound.play('uiGo'); UI.menu(); UI.fullscreen(); if(Account.d) Net.connect(); else UI.showAccount(); },{once:true});
  }
};
Game.boot();
