/* ===================== إحساس الضغط على الأزرار: حركة وإضاءة وصوت حسب وظيفة الزر ===================== */
const BtnFX={
  /* أزرار اللعب فقط: أزرار القوائم تشغّل صوتها من معالج النقر نفسه */
  SND:{ fire:'b_trigger', vfire:'b_trigger', jump:'b_move', run:'b_move', crouch:'b_move', prone:'b_move',
        reload:'b_weapon', swap:'b_weapon', aim:'b_view', vscope:'b_view', use:'b_vehicle', board_v:'b_vehicle', vexit:'b_vehicle', vboost:'b_vehicle',
        vrocket:'b_arm', vreload:'b_arm', heal:'b_med', pause:'uiClick' },
  down:new Map(), last:{},
  init(){
    document.addEventListener('pointerdown',e=>{
      const el=e.target.closest&&e.target.closest('.btn,#joy,button.opt,button.big,button.card'); if(!el||el.disabled) return;
      el.classList.add('press'); this.down.set(e.pointerId,{el,t:performance.now()});
      const s=this.SND[el.id]; if(!s||Game.state!=='play'||HudEdit.on||!Sound.ctx) return;
      /* لا يتكرر نفس الصوت بسرعة عند النقر المتتالي */
      const now=performance.now(); if(now-(this.last[s]||0)<(s==='b_trigger'?600:110)) return; this.last[s]=now; Sound.play(s);
    },true);
    const up=e=>{ const d=this.down.get(e.pointerId); if(!d) return; this.down.delete(e.pointerId);
      /* تبقى الإضاءة لحظة حتى لو كانت اللمسة سريعة */
      setTimeout(()=>{ if(![...this.down.values()].some(q=>q.el===d.el)) d.el.classList.remove('press'); },Math.max(0,110-(performance.now()-d.t))); };
    for(const n of ['pointerup','pointercancel']) addEventListener(n,up,true);
  }
};
BtnFX.init();
