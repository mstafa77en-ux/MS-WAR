/* ===================== مربعات تمييز مركبات الخصم: تظهر داخل مركبة أو مع AT4 فقط ===================== */
const Marks={
  sel:null, los:new Map(), list:[], els:[], t:0,
  reset(){ this.sel=null; this.los.clear(); this.list=[]; for(const e of this.els) e.hidden=true; $('mark').hidden=true; },
  armed(){ return Match.mode!=='demo'&&Game.state==='play'&&Player.alive&&(!!Player.vehicle||(Weapons.cfg.id==='at4'&&!Weapons.swapping&&!Input.swap)); },
  update(vp,cam,dt){
    const show=this.armed();
    if(!show&&Game.state!=='paused') this.sel=null;
    if(this.sel&&(this.sel.dead||!Vehicles.all.includes(this.sel)||this.sel.team===Player.team)) this.sel=null;
    this.list=[]; this.t-=dt; const recheck=this.t<=0; if(recheck) this.t=0.2;
    let n=0;
    if(show) for(const v of Vehicles.all){
      if(v.dead||v.team===Player.team) continue;
      const tank=v.kind==='tank', half=tank?[2,1.35,3.6]:[6.4,1.2,7], cy=tank?1.35:v.y, d=Math.hypot(v.x-cam.x,cy-cam.y,v.z-cam.z), picked=v===this.sel;
      if(d>300&&!picked) continue;
      if(recheck||!this.los.has(v)){ const o=[cam.x,cam.y,cam.z], dir=[v.x-o[0],(tank?2.1:v.y)-o[1],v.z-o[2]], l=Math.hypot(...dir); const h=World.ray(o,dir.map(q=>q/l),Math.max(0.1,l-4)); this.los.set(v,!h||!!h.target); }
      const seen=this.los.get(v); if(!seen&&!picked) continue;
      const c=Math.cos(v.yaw), s=Math.sin(v.yaw); let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9, front=true;
      for(const a of [-1,1]) for(const b of [-1,1]) for(const e of [-1,1]){ const lx=a*half[0], lz=e*half[2], q=project(vp,v.x+lx*c+lz*s,cy+b*half[1],v.z-lx*s+lz*c); if(!q[2]) front=false; x0=Math.min(x0,q[0]); x1=Math.max(x1,q[0]); y0=Math.min(y0,q[1]); y1=Math.max(y1,q[1]); }
      let w=Math.min(VW*0.6,Math.max(30,x1-x0)), h=Math.min(VH*0.6,Math.max(24,y1-y0)), cx=(x0+x1)/2, my=(y0+y1)/2, off=!front||cx<0||cx>VW||my<0||my>VH;
      if(off&&!picked) continue;
      if(off){ const p=clampScreen(project(vp,v.x,cy,v.z),30); cx=p[0]; my=p[1]; w=h=28; }
      else this.list.push({v,cx,cy:my});
      let el=this.els[n]; if(!el){ el=this.els[n]=document.createElement('div'); el.innerHTML='<i></i><i></i><i></i><i></i><span></span><em><u></u></em>'; $('vmarks').appendChild(el); }
      el.hidden=false; el.className='vbox'+(picked?' sel':'')+(seen?'':' hid')+(off?' off':''); el.style.color=picked?'#ffd21f':TEAMS[v.team].css;
      el.style.width=w+'px'; el.style.height=h+'px'; el.style.transform=`translate(${cx-w/2}px,${my-h/2}px)`;
      el.querySelector('span').textContent=(tank?t('tank'):t('jet'))+' '+Math.round(d)+'m'+(picked?' ◆':''); el.querySelector('u').style.width=Math.max(2,v.hp/v.max*100)+'%'; n++;
    }
    for(;n<this.els.length;n++) this.els[n].hidden=true;
    const btn=$('mark'), want=show&&(this.list.length>0||!!this.sel);
    if(!HudEdit.on&&btn.hidden===want){ btn.hidden=!want; HudEdit.apply(); }
    btn.classList.toggle('on',!!this.sel);
  },
  /* زر «تحديد»: أقرب مركبة خصم لمنتصف الشاشة، والضغط على المحددة نفسها يلغي */
  pick(){
    const best=this.list.slice().sort((a,b)=>Math.hypot(a.cx-VW/2,a.cy-VH/2)-Math.hypot(b.cx-VW/2,b.cy-VH/2))[0];
    this.sel=!best||best.v===this.sel?null:best.v; Sound.play(this.sel?'mark':'uiBack');
  }
};
