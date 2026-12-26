/* ===================== طور احتلال المناطق A–E ===================== */
const Conquest={
  R:9, CAP:8, zones:[], mesh:null, acc:0, target:300, goals:new Map(),
  COL:{ none:[0.86,0.86,0.82], red:[0.95,0.2,0.16], blue:[0.18,0.5,1] },
  LETTERS:{ A:['01110','10001','11111','10001','10001'], B:['11110','10001','11110','10001','11110'], C:['01111','10000','10000','10000','01111'], D:['11110','10001','10001','10001','11110'], E:['11111','10000','11110','10000','11111'] },
  build(){
    const M_={};
    for(const [k,c] of Object.entries(this.COL)){
      let g=new Geo(); const R=this.R, N=48;
      for(let i=0;i<N;i++){ const a=i/N*6.283, b=(i+1)/N*6.283, P=(t,r,y)=>[Math.cos(t)*r,y,Math.sin(t)*r];
        g.quad([P(a,R-0.45,0.07),P(b,R-0.45,0.07),P(b,R,0.07),P(a,R,0.07)],c,1); if(i%3===0) g.quad([P(a,R-2,0.065),P(b,R-2,0.065),P(b,R-1.75,0.065),P(a,R-1.75,0.065)],c,1); }
      const ring=g.mesh();
      g=new Geo(); for(let i=0;i<6;i++){ const u=0.12+i*0.36, wave=Math.sin(i*1.1)*0.08; g.box(u+0.18,wave,wave*1.6,0.37,1.25-i*0.03,0.05,c,1); }
      const flag=g.mesh();
      const letters={}; for(const [id,rows] of Object.entries(this.LETTERS)){ g=new Geo(); rows.forEach((row,y)=>[...row].forEach((ch,x)=>{ if(ch==='1') g.box((x-2)*0.34,(2-y)*0.34,0,0.33,0.33,0.16,c,1); })); letters[id]=g.mesh(); }
      M_[k]={ring,flag,letters};
    }
    const g=new Geo(); g.cyl(0,3,0,0.09,6,[0.75,0.77,0.8],8,'y',8); g.cyl(0,0.2,0,0.55,0.4,[0.45,0.42,0.38],4,'y',12); g.ball(0,6.1,0,0.16,0.16,0.16,[1,0.8,0.25],1,6);
    M_.pole=g.mesh(); this.mesh=M_;
  },
  reset(){ this.zones=(World.zones||[]).map(z=>Object.assign({},z,{owner:null,team:null,p:0,contested:false,spin:0,n:{red:0,blue:0}})); this.acc=0; this.goals=new Map(); },
  inside(z,a){ return a.alive&&Math.hypot(a.x-z.x,a.z-z.z)<this.R&&(!a.vehicle||a.vehicle.kind==='tank'); },
  update(dt){
    for(const z of this.zones){
      z.n={red:0,blue:0}; for(const a of Match.actors) if(this.inside(z,a)) z.n[a.team]++;
      const {red,blue}=z.n; z.contested=red>0&&blue>0;
      const team=red&&!blue?'red':blue&&!red?'blue':null, before=z.p, was=z.owner;
      if(team){
        const rate=dt/this.CAP*Math.min(2.5,0.5+0.5*z.n[team]);
        if(z.owner===team){ z.p=Math.max(0,z.p-rate*2); }
        else if(z.team&&z.team!==team){ z.p-=rate; if(z.p<=0){ z.p=0; z.team=team; } }        /* الخصم يمسح تقدم الفريق الآخر أولاً */
        else { z.team=team; z.p=Math.min(1,z.p+rate); if(z.p>=1){ if(z.owner){ z.owner=null; z.p=0; } else { z.owner=team; z.p=0; z.team=null; } } }
      } else if(!z.contested) z.p=Math.max(0,z.p-dt/this.CAP*0.35);
      if(Math.abs(z.p-before)>1e-5) z.spin+=dt*(2+z.p*5); else z.spin=approach(z.spin,Math.round(z.spin/6.283)*6.283,3,dt);
      if(z.owner!==was){
        const name=t('zone')+' '+z.id; if(z.owner){ this.note(`${name} — ${t(z.owner)}`,z.owner); Sound.play(z.owner===Player.team?'capture':'lost'); if(Player.alive&&this.inside(z,Player)&&z.owner===Player.team){ Player.score+=200; Profile.addXP(60); } }
        else this.note(`${name} — ${t('neutralized')}`,'none');
      }
    }
    /* النقاط: كل منطقة مملوكة تعطي نقطة كل ثانيتين */
    this.acc+=dt; while(this.acc>=2){ this.acc-=2; for(const z of this.zones) if(z.owner) Match.score[z.owner]=Math.min(this.target,Match.score[z.owner]+1); }
  },
  note(text,team){ const el=$('cnote'); el.textContent=text; el.style.color=team==='none'?'#fff':TEAMS[team].css; el.style.opacity=1; this.noteT=2.6; },
  /* نقطة إعادة الإحياء: أقرب منطقة مملوكة للجبهة وبدون خصوم حولها، وإلا القاعدة */
  spawnPoint(team){
    const own=this.zones.filter(z=>z.owner===team&&!Match.actors.some(a=>a.alive&&a.team!==team&&Math.hypot(a.x-z.x,a.z-z.z)<30)), other=this.zones.filter(z=>z.owner!==team);
    if(!own.length||!other.length||Math.random()<0.2) return null;
    const d=z=>Math.min(...other.map(o=>Math.hypot(o.x-z.x,o.z-z.z))), z=own.sort((a,b)=>d(a)-d(b))[0];
    for(let i=0;i<24;i++){ const a=Math.random()*6.283, r=10+Math.random()*7, x=z.x+Math.cos(a)*r, q=z.z+Math.sin(a)*r; if(!World.hitsBox(x-0.6,0.1,q-0.6,x+0.6,1.8,q+0.6)) return [x,q]; }
    return null;
  },
  /* هدف البوت: منطقة ليست لفريقه أو تحت الهجوم، مع توزيع الفريق على أكثر من منطقة */
  goal(bot){
    let g=this.goals.get(bot);
    const need=z=>z.owner!==bot.team||z.n[bot.team==='red'?'blue':'red']>0||z.team&&z.team!==bot.team;
    if(!g||(!need(g)&&Math.random()<0.6)){
      let list=this.zones.filter(need); if(!list.length) list=this.zones;
      const load=z=>[...this.goals.values()].filter((q,i)=>q===z&&[...this.goals.keys()][i].team===bot.team).length;
      const cost=z=>Math.hypot(z.x-bot.x,z.z-bot.z)+load(z)*55+Math.random()*40;
      g=list.map(z=>[cost(z),z]).sort((a,b)=>a[0]-b[0])[0][1]; this.goals.set(bot,g);
    }
    const a=Math.random()*6.283, r=Math.random()*this.R*0.7; return [g.x+Math.cos(a)*r,g.z+Math.sin(a)*r];
  },
  render(cam){
    const M_=this.mesh;
    for(const z of this.zones){
      const key=z.owner||'none', far=Math.hypot(z.x-cam.x,z.z-cam.z);
      if(far>300) continue;
      draw(M_[key].ring,M.t(z.x,0,z.z)); draw(M_.pole,M.t(z.x,0,z.z));
      /* العلم يدور ويتلوّن تدريجياً بلون الفريق الزاحف */
      const fm=M.chain(M.t(z.x,5.3,z.z),M.ry(z.spin+Math.sin(Game.time*2.2+z.x)*0.12));
      draw(M_[key].flag,fm);
      const lm=M.chain(M.t(z.x,7.6+Math.sin(Game.time*1.6+z.z)*0.12,z.z),M.ry(Math.atan2(cam.x-z.x,cam.z-z.z)),M.s(far>60?1+Math.min(1.4,(far-60)/80):1,far>60?1+Math.min(1.4,(far-60)/80):1,1));
      draw(M_[key].letters[z.id],lm);
      if(z.team&&z.p>0.01&&z.team!==z.owner){
        blend(true); draw(M_[z.team].flag,M.mul(fm,M.s(1.004,1.004,1.3)),z.p); draw(M_[z.team].ring,M.t(z.x,0.004,z.z),z.p); draw(M_[z.team].letters[z.id],M.mul(lm,M.s(1.01,1.01,1.1)),z.p); blend(false);
      }
    }
  },
  noteT:0,
  /* شريط المناطق أعلى الشاشة، وشريط الاستحواذ، وأسهم بعيدة لكل منطقة */
  hud(dt){
    if((this.noteT-=dt)<=0) $('cnote').style.opacity=0;
    const zc=$('zones'); if(zc.children.length!==this.zones.length) zc.innerHTML=this.zones.map(z=>`<b><span>${z.id}</span></b>`).join('');
    let here=null;
    this.zones.forEach((z,i)=>{ const el=zc.children[i], own=z.owner?TEAMS[z.owner].css:'#8d93a0', cap=z.team?TEAMS[z.team].css:own, p=Math.round(z.p*100);
      el.style.background=`conic-gradient(${cap} ${p}%, ${own} 0)`; el.classList.toggle('fight',z.contested);
      if(Player.alive&&this.inside(z,Player)) here=z; });
    $('capbox').hidden=!here;
    if(here){ const z=here, mine=z.owner===Player.team&&!z.contested&&z.p<0.01;
      HUD.set('captext',`${t('zone')} ${z.id} — ${z.contested?t('contested'):mine?t('held'):z.team&&z.team!==Player.team?t('clearing'):z.owner&&z.owner!==Player.team?t('neutralizing'):t('capturing')}`);
      const u=$('capbar'); u.style.width=(mine?100:z.p*100)+'%'; u.style.background=z.contested?'#ffb23a':TEAMS[mine?z.owner:z.team||Player.team].css; }
  },
  markers(vp){
    const box=$('zmarks'), used=[]; if(box.children.length!==this.zones.length) box.innerHTML=this.zones.map(()=>'<div></div>').join('');
    this.zones.forEach((z,i)=>{ const el=box.children[i], d=Math.hypot(z.x-Player.x,z.z-Player.z);
      const q=project(vp,z.x,9.6,z.z); el.hidden=d<this.R+3||Game.state==='results'; if(el.hidden) return;
      const c=clampScreen(q,26); if(c[0]>VW*0.73){ c[0]=VW*0.73; c[2]=true; } /* بعيداً عن أزرار اليمين */
      for(let k=0;k<5&&used.some(u=>Math.abs(u[0]-c[0])<26&&Math.abs(u[1]-c[1])<30);k++) c[1]+=30; used.push(c);
      el.innerHTML=`<b>${z.id}</b><small>${Math.round(d)}m</small>`; el.style.color=z.owner?TEAMS[z.owner].css:'#fff'; el.style.transform=`translate(${c[0]}px,${c[1]}px) translate(-50%,-50%)`; el.classList.toggle('edge',c[2]); });
  }
};
/* إسقاط نقطة على الشاشة، وحصرها داخل الإطار إن كانت خارجه */
const project=(vp,x,y,z)=>{ const w=vp[3]*x+vp[7]*y+vp[11]*z+vp[15], a=Math.max(Math.abs(w),0.001), s=w>0.3?1:-1;
  return [((vp[0]*x+vp[4]*y+vp[8]*z+vp[12])/a*0.5*s*(s<0?-1:1)+0.5)*VW, (0.5-(vp[1]*x+vp[5]*y+vp[9]*z+vp[13])/a*0.5)*VH, w>0.3]; };
const clampScreen=(q,m)=>{ let [x,y,front]=q; const top=VH*0.2, bottom=VH*0.62; let edge=!front;
  if(!front){ x=x<VW/2?m:VW-m; y=VH*0.4; } if(x<m){ x=m; edge=true; } if(x>VW-m){ x=VW-m; edge=true; } if(y<top){ y=top; edge=true; } if(y>bottom){ y=bottom; edge=true; } return [x,y,edge]; };
