/* ===================== اللمس والتحكم (متعدد الأصابع) ===================== */
const stage=$('stage'), hud=$('hud');
let VW=1, VH=1, rotated=false;
const localXY=e=>rotated ? [e.clientY, window.innerWidth-e.clientX] : [e.clientX, e.clientY];
const Input={
  mx:0, my:0, lookX:0, lookY:0, fire:false, jump:false, run:false, reload:false, swap:false, aim:false, use:false, heal:false, vfire:false, vrocket:false, vreload:false, boost:false,
  pointers:new Map(), keys:{},
  init(){
    const joy=$('joy'), knob=$('knob');
    const moveJoy=(p,x,y)=>{ const R=p.R; let dx=x-p.cx, dy=y-p.cy; const l=Math.hypot(dx,dy); if(l>R){dx*=R/l;dy*=R/l;}
      knob.style.transform=`translate(${dx/p.k}px,${dy/p.k}px)`; const m=Math.min(l/R,1); if(m<0.12){this.mx=this.my=0;return;}
      this.mx=dx/Math.min(l,R)*m; this.my=-dy/Math.min(l,R)*m; };
    hud.addEventListener('pointerdown',e=>{
      if(Game.state!=='play'||HudEdit.on) return;
      e.preventDefault(); Sound.init();
      try{ hud.setPointerCapture(e.pointerId); }catch(_){}
      const [x,y]=localXY(e), el=e.target.closest('.btn');
      let p={type:'look',x,y};
      if(el){
        p={type:el.id,x,y,el};
        if(el.id==='fire'){ this.fire=true; el.classList.add('on'); }
        if(el.id==='jump'){ this.jump=true; el.classList.add('on'); }
        if(el.id==='run'){ this.run=!this.run; el.classList.toggle('on',this.run); }
        if(el.id==='aim'){ this.aim=!this.aim; el.classList.toggle('on',this.aim); }
        if(el.id==='reload') this.reload=true;
        if(el.id==='swap') this.swap=true;
        if(el.id==='use') this.use=true;
        if(el.id==='heal') this.heal=true;
        if(el.id==='vfire'){ this.vfire=true; el.classList.add('on'); }
        if(el.id==='vboost'){ this.boost=true; el.classList.add('on'); }
        if(el.id==='vrocket') this.vrocket=true;
        if(el.id==='vreload') this.vreload=true;
        if(el.id==='vscope'){ Vehicles.sight=!Vehicles.sight; el.classList.toggle('on',Vehicles.sight); }
        if(el.id==='mark') Marks.pick();
        if(el.id==='crouch'||el.id==='prone') Stance.toggle(el.id);
        if(el.id==='board_v') Vehicles.requestBoard();
        if(el.id==='vexit') Vehicles.requestExit();
        if(el.id==='pause') UI.pause();
      } else if(x<VW*0.42 && y>VH*0.25 && ![...this.pointers.values()].some(q=>q.type==='joy')){
        const k=joy.getBoundingClientRect(), size=joy.offsetWidth, sc=(rotated?k.height:k.width)/size||1;
        const custom=Settings.d.layout.joy;
        let cx=clamp(x,size*sc/2+10,VW*0.42), cy=clamp(y,size*sc/2+10,VH-size*sc/2-10);
        /* العصا تنتقل تحت الإصبع */
        joy.style.left=(cx-size/2)+'px'; joy.style.top=(cy-size/2)+'px'; joy.style.bottom='auto';
        p={type:'joy',cx,cy,R:56*sc,k:sc}; moveJoy(p,x,y);
      }
      this.pointers.set(e.pointerId,p);
    });
    hud.addEventListener('pointermove',e=>{
      const p=this.pointers.get(e.pointerId); if(!p) return; e.preventDefault();
      const [x,y]=localXY(e);
      if(p.type==='joy') moveJoy(p,x,y);
      else if(p.type==='look'||p.type==='fire'||p.type==='vfire'||p.type==='vrocket'||p.type==='vboost'){ this.lookX+=x-p.x; this.lookY+=y-p.y; p.x=x; p.y=y; }
    });
    const end=e=>{
      const p=this.pointers.get(e.pointerId); if(!p) return; this.pointers.delete(e.pointerId);
      if(p.type==='joy'){ this.mx=this.my=0; knob.style.transform=''; HudEdit.apply(); }
      const still=n=>[...this.pointers.values()].some(q=>q.type===n);
      if(p.type==='fire'&&!still('fire')){ this.fire=false; p.el.classList.remove('on'); }
      if(p.type==='jump'&&!still('jump')){ this.jump=false; p.el.classList.remove('on'); }
      if(p.type==='vfire'&&!still('vfire')){ this.vfire=false; p.el.classList.remove('on'); }
      if(p.type==='vboost'&&!still('vboost')){ this.boost=false; p.el.classList.remove('on'); }
    };
    for(const n of ['pointerup','pointercancel','lostpointercapture']) hud.addEventListener(n,end);
    document.addEventListener('contextmenu',e=>e.preventDefault());
    /* لوحة المفاتيح للتجربة على الحاسوب */
    const key=(e,v)=>{ if(Game.state!=='play') return; this.keys[e.code]=v; if(e.code==='Space')this.jump=v; if(e.code==='KeyF'){ this.fire=v; this.vfire=v; } if(e.code==='ShiftLeft') this.boost=v;
      if(v&&e.code==='KeyH')this.heal=true; if(v&&e.code==='KeyT')Marks.pick(); if(v&&e.code==='KeyC')Stance.toggle('crouch'); if(v&&e.code==='KeyZ')Stance.toggle('prone'); if(v&&e.code==='KeyX')this.vrocket=true; if(v&&e.code==='KeyG')this.vreload=true; if(v&&e.code==='KeyB'){ Player.vehicle?Vehicles.requestExit():Vehicles.requestBoard(); }
      if(v&&e.code==='KeyR')this.reload=true; if(v&&e.code==='KeyQ')this.swap=true; if(v&&e.code==='KeyE')this.use=true; if(v&&e.code==='KeyV')this.aim=!this.aim; if(v&&e.code==='Escape')UI.pause(); };
    addEventListener('keydown',e=>key(e,true)); addEventListener('keyup',e=>key(e,false));
    addEventListener('blur',()=>this.release()); document.addEventListener('visibilitychange',()=>{ this.release(); if(document.hidden&&Game.state==='play') UI.pause(); });
  },
  release(){ this.pointers.clear(); this.keys={}; this.fire=this.jump=this.vfire=this.boost=false; for(const id of ['vfire','vboost']) $(id).classList.remove('on'); this.mx=this.my=0; this.lookX=this.lookY=0; $('fire').classList.remove('on'); $('jump').classList.remove('on'); $('knob').style.transform=''; },
  resetToggles(){ this.release(); this.run=this.aim=this.reload=this.swap=this.use=this.heal=this.vrocket=false; $('run').classList.remove('on'); $('aim').classList.remove('on'); },
  axis(){ const k=this.keys; let x=this.mx+(k.KeyD?1:0)-(k.KeyA?1:0), y=this.my+(k.KeyW?1:0)-(k.KeyS?1:0);
    const l=Math.hypot(x,y); if(l>1){x/=l;y/=l;} return [x,y]; }
};
/* محرر واجهة التحكم: سحب وتكبير وشفافية لكل زر */
const HudEdit={
  on:false, sel:null, ids:['joy','fire','jump','run','reload','swap','aim','use','pause','heal','mark','board_v','vexit','vfire','vrocket','vboost','vreload','vscope','crouch','prone'], drag:null,
  apply(){
    const s=Settings.d;
    for(const id of this.ids){ const el=$(id), c=s.layout[id]||{}, size=el.offsetWidth||parseFloat(getComputedStyle(el).width)||60;
      if(c.x!==undefined){ el.style.left=(c.x*VW-size/2)+'px'; el.style.top=(c.y*VH-(el.offsetHeight||size)/2)+'px'; el.style.right=el.style.bottom='auto'; }
      else el.style.left=el.style.top=el.style.right=el.style.bottom='';
      el.style.scale=s.btnScale*(c.s||1); el.style.opacity=c.a!==undefined?c.a:s.btnAlpha;
    }
  },
  open(){ this.on=true; this.sel=null; UI.show('editor'); hud.hidden=false; hud.classList.add('editing'); this.back=Player.vehicle&&Player.vehicle.kind; this.show(false); },
  /* المحرر يعرض مجموعة واحدة كل مرة: المشي أو المركبة */
  veh:false,
  show(veh){ this.veh=veh; Vehicles.hudMode(veh?'jet':null); $('use').hidden=veh; $('board_v').hidden=false; $('mark').hidden=false; $('edMode').textContent=t(veh?'walkBtns':'vehBtns'); this.apply(); },
  close(){ this.on=false; hud.classList.remove('editing'); $('use').hidden=true; $('board_v').hidden=true; $('mark').hidden=true; Vehicles.hudMode(Player.vehicle&&Player.vehicle.kind); Settings.save(); for(const id of this.ids) $(id).classList.remove('sel'); },
  select(id){ this.sel=id; for(const i of this.ids) $(i).classList.toggle('sel',i===id); const c=Settings.d.layout[id]||{}; $('edS').value=c.s||1; $('edA').value=c.a!==undefined?c.a:Settings.d.btnAlpha; },
  set(k,v){ if(!this.sel) return; const L=Settings.d.layout; (L[this.sel]||(L[this.sel]={}))[k]=v; this.apply(); },
  init(){
    hud.addEventListener('pointerdown',e=>{ if(!this.on) return; const el=e.target.closest('.btn,#joy'); if(!el) return; e.preventDefault(); this.select(el.id); this.drag=e.pointerId; try{ hud.setPointerCapture(e.pointerId); }catch(_){} });
    hud.addEventListener('pointermove',e=>{ if(!this.on||this.drag!==e.pointerId) return; const [x,y]=localXY(e); this.set('x',clamp(x/VW,0.04,0.96)); this.set('y',clamp(y/VH,0.07,0.93)); });
    for(const n of ['pointerup','pointercancel']) hud.addEventListener(n,()=>this.drag=null);
    $('edS').addEventListener('input',e=>this.set('s',+e.target.value));
    $('edA').addEventListener('input',e=>this.set('a',+e.target.value));
    $('edMode').addEventListener('click',()=>{ Sound.play('uiClick'); this.select(null); this.show(!this.veh); });
    $('edReset').addEventListener('click',()=>{ Settings.d.layout={}; Sound.play('uiBack'); this.apply(); });
  }
};
