/* ===================== شخصيات الفريقين (مجسمات وأنميشن) وذكاء البوتات ===================== */
/* مربع ظل ناعم الحواف (خامة 11) */
function softQuad(){ const g=new Geo(); for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]) g.v([u,0,v],[0,1,0],[u,v,0],11); return g.mesh(); }
const TEAMS={ red:{c:[0.74,0.14,0.11],u:[0.42,0.14,0.12],css:'#ff4a3d'}, blue:{c:[0.12,0.42,0.95],u:[0.11,0.2,0.43],css:'#3d9bff'} };
/* أربع هيئات: مقاتل، كشّاف، ثقيل، ضابط — تُختار من اسم اللاعب فتظهر نفسها على كل الأجهزة */
const LOOKS=[
  {skin:[0.72,0.5,0.37],hair:[0.09,0.06,0.04],hat:'helmet',pack:1,knee:1},
  {skin:[0.62,0.42,0.3],hair:[0.06,0.05,0.04],hat:'boonie',pack:0,knee:0,scarf:1},
  {skin:[0.8,0.6,0.46],hair:[0.16,0.1,0.05],hat:'heavy',pack:2,knee:1,plates:1},
  {skin:[0.5,0.33,0.23],hair:[0.04,0.03,0.03],hat:'beret',pack:0,knee:1,radio:1}
];
const Soldiers={
  mesh:{}, near:{}, shadow:null,
  look(s){ let h=0; for(const ch of String(s.name||'')) h=(h*31+ch.charCodeAt(0))>>>0; return h; },
  build(){ this.buildFar(); for(const team in TEAMS) this.near[team]=LOOKS.map(L=>this.buildLook(team,L)); this.shadow=softQuad(); },
  buildLook(team,L){
    const {c,u}=TEAMS[team], vest=[0.16,0.18,0.17], pad=[0.25,0.26,0.25], strap=[0.09,0.1,0.1], boot=[0.1,0.08,0.07], sole=[0.035,0.035,0.035], metal=[0.4,0.42,0.45],
      skin=L.skin, lip=[skin[0]*0.82,skin[1]*0.62,skin[2]*0.6], camo=u.map(v=>v*0.68), camo2=u.map(v=>Math.min(1,v*1.3)), glove=[0.13,0.12,0.11];
    const make=fn=>{ const g=new Geo(); fn(g); return g.mesh(); };
    const Y=(g,prof,col,m=0,sx=1,sz=1,x=0,z=0)=>g.lathe(x,0,z,prof,col,m,12,sx,sz,'y');
    /* بقع تمويه على القماش */
    const spots=(g,r,y0,y1,n,seed)=>{ for(let i=0;i<n;i++){ const a=(i*2.4+seed)%6.283, y=y0+(y1-y0)*((i*0.37+seed*0.1)%1); g.ball(Math.cos(a)*r,y,Math.sin(a)*r,0.022,0.032,0.022,i%2?camo:camo2,0,6); } };
    const badge=(g,z)=>{ if(team==='red') g.box(0,0,0,0.075,0.075,0.012,[1,1,1],1,false,M.chain(M.t(0,0.44,z),M.rz(Math.PI/4))); else for(const y of [0.41,0.47]) g.box(0,y,z,0.11,0.028,0.012,[1,1,1],1); };
    const P={};
    P.torso=make(g=>{
      Y(g,[[-0.06,0.13],[0.02,0.158],[0.12,0.15],[0.2,0.14]],u,0,1.15,0.76); Y(g,[[0.14,0.14],[0.26,0.165],[0.36,0.19],[0.46,0.208],[0.53,0.19],[0.59,0.13],[0.63,0.07]],u,0,1.18,0.68);
      /* الحزام والإبزيم والجيوب */
      Y(g,[[0.06,0.17],[0.115,0.168]],strap,0,1.16,0.79); g.box(0,0.087,-0.138,0.07,0.045,0.015,metal,8);
      for(const x of [-0.17,0.17]) g.box(x,0.07,0.02,0.07,0.1,0.11,vest);
      /* السترة: صدر وظهر مشطوفان وأشرطة كتف */
      g.prism([[-0.165,0.17],[-0.184,0.28],[-0.184,0.42],[-0.135,0.525],[-0.09,0.17]],-0.165,0.165,vest,0,null,0.035);
      g.prism([[0.09,0.17],[0.172,0.22],[0.178,0.46],[0.125,0.535]],-0.165,0.165,vest,0,null,0.035);
      for(const x of [-0.11,0.11]){ g.box(x,0.545,-0.02,0.06,0.035,0.25,strap); g.box(x,0.5,-0.14,0.055,0.09,0.025,strap); g.box(x,0.47,-0.158,0.03,0.022,0.012,metal,8); }
      for(const x of [-0.105,0,0.105]){ g.box(x,0.225,-0.2,0.084,0.115,0.05,pad); g.box(x,0.29,-0.203,0.09,0.024,0.058,vest); g.box(x,0.275,-0.232,0.022,0.018,0.008,strap); }
      g.box(-0.1,0.385,-0.19,0.1,0.065,0.018,strap);
      if(L.plates){ g.prism([[-0.2,0.3],[-0.21,0.44],[-0.16,0.5],[-0.16,0.3]],-0.12,0.12,pad,8,null,0.025); for(const x of [-0.14,0.14]) g.box(x,0.34,-0.18,0.05,0.18,0.03,strap); }
      for(const x of [-0.13,-0.075]) g.cyl(x,0.19,-0.205,0.021,0.075,[0.24,0.3,0.18],8,'y',10);
      badge(g,-0.212);
      /* حقيبة الظهر */
      if(L.pack){ const d=L.pack===2?0.15:0.11, h=L.pack===2?0.34:0.26; g.prism([[0.17,0.2],[0.17+d,0.23],[0.17+d,0.2+h],[0.18,0.24+h]],-0.135,0.135,L.pack===2?camo:pad,0,null,0.045);
        g.box(0,0.28,0.175+d,0.19,0.1,0.04,vest); g.cyl(0,0.23+h,0.23,0.055,0.25,[0.3,0.32,0.22],0,'x',10); for(const x of [-0.08,0.08]) g.box(x,0.3,0.172+d,0.028,0.22,0.012,strap); badge(g,0.2+d); }
      else { g.box(0,0.32,0.19,0.2,0.18,0.05,pad); badge(g,0.222); }
      if(L.radio){ g.box(0.17,0.4,0.16,0.07,0.13,0.06,strap); g.cyl(0.19,0.6,0.17,0.006,0.3,strap,0,'y',5); g.box(0.15,0.48,-0.165,0.05,0.085,0.045,strap); }
      for(const x of [-0.25,0.25]){ g.ball(x,0.5,0,0.092,0.088,0.115,u,0,12); if(L.plates) g.ball(x*1.1,0.525,0,0.09,0.06,0.125,pad,8,10); }
      /* الرقبة والياقة */
      Y(g,[[0.57,0.064],[0.665,0.055]],skin); Y(g,[[0.575,0.085],[0.61,0.072]],camo,0,1.05,0.95);
      if(L.scarf) Y(g,[[0.565,0.1],[0.6,0.097],[0.635,0.07]],[0.46,0.4,0.26],0,1.08,1);
      spots(g,0.17,0.04,0.14,6,1);
    });
    P.head=make(g=>{
      g.ball(0,0.118,0,0.096,0.122,0.104,skin,0,16); g.ball(0,0.066,-0.018,0.075,0.064,0.083,skin,0,12); /* الفك */
      for(const x of [-0.036,0.036]){ g.ball(x,0.13,-0.096,0.02,0.012,0.008,[0.9,0.9,0.88],0,10); g.ball(x*0.96,0.13,-0.104,0.0085,0.0085,0.004,[0.1,0.07,0.05],0,8);
        g.box(x,0.151,-0.1,0.046,0.01,0.012,L.hair); g.box(x,0.14,-0.1,0.042,0.005,0.008,skin); }
      g.prism([[-0.1,0.137],[-0.13,0.092],[-0.122,0.082],[-0.1,0.084]],-0.017,0.017,skin,0,null,0.008);
      g.box(0,0.056,-0.1,0.046,0.009,0.009,lip); g.box(0,0.045,-0.099,0.036,0.009,0.009,lip.map(v=>v*1.1));
      for(const x of [-0.099,0.099]){ g.ball(x,0.118,0.008,0.014,0.03,0.022,skin,0,8); g.ball(x*1.07,0.118,0.006,0.006,0.016,0.011,lip,0,6); }
      /* الشعر خلف الرأس وعلى الجانبين */
      g.ball(0,0.15,0.022,0.1,0.096,0.098,L.hair,0,12); for(const x of [-0.089,0.089]) g.box(x,0.128,-0.028,0.016,0.052,0.028,L.hair);
      if(L.hat==='helmet'||L.hat==='heavy'){
        const hc=L.hat==='heavy'?camo:u, k=L.hat==='heavy'?1.07:1;
        g.lathe(0,0.17,0,[[-0.002,0.13*k],[0.03,0.128*k],[0.075,0.108*k],[0.108,0.07*k],[0.124,0.008]],hc,8,16,0.98,1.1,'y');
        g.lathe(0,0.17,0,[[-0.012,0.135*k],[0.004,0.134*k]],c,8,16,0.98,1.1,'y');
        g.prism([[0.04,0.17],[0.135,0.15],[0.14,0.075],[0.09,0.07]],-0.105,0.105,hc,8,null,0.03);
        for(const x of [-0.108,0.108]){ g.cyl(x*1.04,0.112,0.012,0.046,0.04,vest,8,'x',12); g.cyl(x*1.24,0.112,0.012,0.022,0.01,c,1,'x',10); g.box(x*0.86,0.07,-0.035,0.008,0.07,0.012,strap); }
        g.box(0,0.028,-0.083,0.075,0.018,0.02,strap);
        if(L.hat==='heavy'){ g.prism([[-0.148,0.105],[-0.152,0.15],[-0.125,0.178],[-0.105,0.15],[-0.115,0.105]],-0.095,0.095,[0.1,0.2,0.28],9,null,0.012); g.prism([[-0.11,0.0],[-0.132,0.05],[-0.1,0.078],[-0.02,0.04]],-0.07,0.07,vest,8,null,0.018); }
        else { g.box(0,0.222,-0.135,0.04,0.04,0.025,strap,8); for(const x of [-0.035,0.035]){ g.cyl(x,0.215,-0.155,0.018,0.05,strap,8,'z',10); g.cyl(x,0.215,-0.182,0.012,0.006,[0.3,0.75,0.55],1,'z',10); }
          g.cyl(0.09,0.05,-0.085,0.007,0.07,strap,0,'z',6); g.ball(0.055,0.045,-0.115,0.012,0.012,0.012,strap,0,6); }
      } else if(L.hat==='boonie'){
        g.lathe(0,0.19,0,[[-0.002,0.168],[0.012,0.155],[0.016,0.11],[0.07,0.096],[0.09,0.05],[0.094,0.005]],u,0,16,1,1.06,'y'); g.lathe(0,0.19,0,[[0.018,0.112],[0.04,0.106]],c,1,16,1,1.06,'y');
      } else {
        g.ball(0.012,0.225,0.004,0.118,0.045,0.122,c,0,14); g.lathe(0,0.2,0,[[-0.005,0.104],[0.018,0.106]],strap,0,14,1,1.05,'y'); g.ball(-0.055,0.228,-0.1,0.016,0.016,0.01,[1,0.82,0.2],8,8);
        g.box(0,0.15,-0.112,0.15,0.028,0.012,[0.05,0.08,0.1],9);
      }
    });
    P.thigh=make(g=>{ Y(g,[[-0.45,0.068],[-0.34,0.078],[-0.2,0.092],[-0.05,0.106],[0.045,0.088]],u);
      g.box(0.092,-0.21,0,0.032,0.14,0.11,camo); g.box(0.108,-0.15,0,0.012,0.03,0.115,strap); g.box(0,-0.08,0,0.23,0.022,0.185,strap); spots(g,0.084,-0.38,-0.05,7,2); });
    P.shin=make(g=>{ Y(g,[[-0.36,0.056],[-0.24,0.07],[-0.12,0.083],[-0.02,0.07],[0.03,0.06]],u); spots(g,0.067,-0.3,-0.06,5,4);
      if(L.knee){ g.ball(0,-0.012,-0.056,0.066,0.078,0.046,pad,8,12); g.box(0,-0.012,-0.03,0.15,0.024,0.07,strap); }
      else g.ball(0,-0.012,0,0.071,0.06,0.072,u,0,10);
      /* جزمة برباط ونعل */
      Y(g,[[-0.45,0.079],[-0.38,0.076],[-0.31,0.067],[-0.29,0.07]],boot);
      g.prism([[-0.185,-0.468],[-0.185,-0.44],[-0.12,-0.405],[-0.02,-0.375],[0.085,-0.38],[0.095,-0.468]],-0.076,0.076,boot,0,null,0.028);
      g.box(0,-0.479,-0.045,0.165,0.024,0.29,sole); for(let i=0;i<4;i++) g.box(0,-0.416+i*0.027,-0.118+i*0.022,0.07,0.009,0.012,pad); });
    P.arm=make(g=>{ Y(g,[[-0.295,0.048],[-0.2,0.056],[-0.12,0.066],[0.0,0.074],[0.045,0.052]],u); Y(g,[[-0.135,0.071],[-0.085,0.074]],c,8); g.box(0.07,-0.19,0,0.02,0.08,0.07,camo); spots(g,0.058,-0.24,-0.02,4,3); });
    P.fore=make(g=>{ Y(g,[[-0.2,0.037],[-0.12,0.052],[-0.06,0.058],[0.02,0.05]],u); g.ball(0,0,0,0.052,0.052,0.052,u,0,10); g.ball(0,-0.01,0.035,0.04,0.048,0.026,pad,8,8);
      Y(g,[[-0.215,0.045],[-0.185,0.043]],strap); g.box(-0.044,-0.2,0,0.014,0.03,0.035,metal,8);
      /* كف بأصابع وإبهام */
      g.ball(0,-0.248,0,0.036,0.04,0.046,glove,0,10); for(let i=0;i<4;i++){ const z=-0.03+i*0.021; g.box(0,-0.29,z,0.042,0.046,0.018,glove); g.box(-0.006,-0.322,z,0.032,0.026,0.016,skin); }
      g.box(-0.036,-0.252,-0.034,0.02,0.046,0.022,glove); g.box(-0.042,-0.286,-0.04,0.017,0.028,0.019,skin); });
    return P;
  },
  buildFar(){
    for(const team in TEAMS){
      const {c,u}=TEAMS[team], vest=[0.17,0.18,0.2], skin=[0.72,0.5,0.37], boot=[0.1,0.09,0.09], pad=[0.24,0.25,0.28];
      const make=fn=>{ const g=new Geo(); fn(g); return g.mesh(); };
      /* علامة الأحمر معيّن، وعلامة الأزرق شريطان */
      const badge=(g,z)=>{ if(team==='red') g.box(0,0,0,0.11,0.11,0.012,[1,1,1],1,false,M.chain(M.t(0,0.37,z),M.rz(Math.PI/4))); else for(const y of [0.33,0.41]) g.box(0,y,z,0.16,0.04,0.012,[1,1,1],1); };
      const P=this.mesh[team]={}, Y=(g,prof,col,m=0,sx=1,sz=1,x=0,z=0)=>g.lathe(x,0,z,prof,col,m,9,sx,sz,'y');
      P.torso=make(g=>{ Y(g,[[0,0.16],[0.12,0.165],[0.2,0.15]],pad,0,1.15,0.75); Y(g,[[0.14,0.14],[0.34,0.19],[0.5,0.21],[0.58,0.15],[0.62,0.07]],u,0,1.18,0.68);
        g.prism([[-0.165,0.18],[-0.18,0.42],[-0.13,0.53],[-0.1,0.18]],-0.17,0.17,vest,0,null,0.035); g.prism([[0.1,0.18],[0.17,0.22],[0.17,0.48],[0.12,0.53]],-0.17,0.17,vest,0,null,0.035);
        for(const x of [-0.11,0,0.11]){ g.box(x,0.22,-0.19,0.085,0.11,0.055,pad); g.box(x,0.28,-0.19,0.09,0.02,0.062,vest); }
        g.prism([[0.16,0.24],[0.27,0.27],[0.27,0.47],[0.17,0.5]],-0.14,0.14,pad,8,null,0.03); g.cyl(0.1,0.55,0.2,0.012,0.22,pad,8,'y',6); badge(g,-0.184); badge(g,0.274);
        for(const x of [-0.27,0.27]){ g.ball(x,0.5,0,0.105,0.085,0.125,c,8,8); } Y(g,[[0.58,0.068],[0.66,0.06]],skin);
        g.cyl(0,0.1,-0.13,0.012,0.3,c,8,'x',6); for(const x of [-0.17,0.17]) g.box(x,0.08,0,0.07,0.1,0.11,vest); });
      P.head=make(g=>{ g.ball(0,0.11,0,0.105,0.135,0.115,skin,0,10);
        g.lathe(0,0.17,0,[[-0.015,0.152],[0.02,0.15],[0.08,0.128],[0.125,0.085],[0.145,0.01]],u,8,12,0.97,1.08,'y'); g.lathe(0,0.17,0,[[-0.012,0.156],[0.012,0.155]],c,8,12,0.97,1.08,'y');
        g.prism([[-0.128,0.09],[-0.138,0.12],[-0.115,0.155],[-0.08,0.155],[-0.08,0.09]],-0.092,0.092,[0.1,0.16,0.22],9,null,0.015); g.box(0,0.122,-0.14,0.15,0.014,0.004,c,1);
        g.prism([[-0.11,-0.01],[-0.125,0.05],[-0.08,0.075],[-0.02,0.03],[-0.05,-0.02]],-0.075,0.075,vest,0,null,0.02); g.cyl(0,0.02,-0.12,0.028,0.04,pad,8,'z',8);
        for(const x of [-0.12,0.12]){ g.cyl(x,0.11,0.01,0.05,0.045,vest,8,'x',8); g.cyl(x*1.2,0.11,0.01,0.022,0.012,c,1,'x',8); } });
      P.thigh=make(g=>{ Y(g,[[-0.44,0.072],[-0.22,0.092],[-0.04,0.108],[0.04,0.09]],u); g.box(0,-0.2,-0.085,0.12,0.15,0.04,pad); g.box(0.085,-0.19,0,0.04,0.13,0.11,vest); });
      P.shin=make(g=>{ g.ball(0,-0.015,-0.055,0.075,0.085,0.055,vest,8,8); Y(g,[[-0.38,0.062],[-0.14,0.082],[0.02,0.07]],u); Y(g,[[-0.45,0.083],[-0.36,0.08],[-0.3,0.068]],boot);
        g.prism([[-0.2,-0.48],[-0.2,-0.43],[-0.08,-0.38],[0.08,-0.38],[0.09,-0.48]],-0.085,0.085,boot,0,null,0.025); g.box(0,-0.485,-0.055,0.18,0.025,0.3,[0.04,0.04,0.04]); });
      P.arm=make(g=>{ Y(g,[[-0.29,0.052],[-0.14,0.064],[0.0,0.076],[0.04,0.055]],u); Y(g,[[-0.14,0.072],[-0.08,0.074]],c,8); });
      P.fore=make(g=>{ Y(g,[[-0.24,0.04],[-0.08,0.062],[0.02,0.053]],u); g.ball(0,0,0,0.056,0.056,0.056,pad,8,8); g.ball(0,-0.275,0,0.048,0.062,0.055,boot,0,8); g.box(0,-0.215,0,0.1,0.035,0.11,vest); });
    }
  },
  /* حالة الحركة لكل شخصية: كل انتقال يُمزج تدريجياً حتى ما يصير قطع */
  anim(s){
    const now=Game.time; let a=s.an;
    if(!a||now<a.t||now-a.t>0.4) a=s.an={t:now,x:s.x,y:s.y,z:s.z,yaw:s.yaw,seed:(this.look(s)%97)/15,fwd:0,side:0,vy:0,turn:0,crouch:s.stance==='crouch'?1:0,prone:s.stance==='prone'?1:0,air:0,land:0,sprint:0,idle:0,end:0};
    const dt=now-a.t; if(dt<=0) return a;
    const dx=s.x-a.x, dz=s.z-a.z, far=Math.hypot(dx,dz)>4, vx=far?0:dx/dt, vz=far?0:dz/dt, sy=Math.sin(s.yaw), cy=Math.cos(s.yaw), K=(k,to,r)=>a[k]+=(to-a[k])*Math.min(1,dt*r);
    K('fwd',-vx*sy-vz*cy,10); K('side',vx*cy-vz*sy,10); K('vy',far?0:(s.y-a.y)/dt,12);
    K('turn',clamp(Math.atan2(Math.sin(s.yaw-a.yaw),Math.cos(s.yaw-a.yaw))/dt,-4,4),8);
    const speed=Math.hypot(a.fwd,a.side), air=Math.abs(a.vy)>1.6&&s.y-World.height(s.x,s.z)>0.12?1:0;
    if(a.air>0.5&&!air) a.land=1;
    K('air',air,air?14:10); a.land=Math.max(0,a.land-dt*3.5);
    K('crouch',s.stance==='crouch'?1:0,8); K('prone',s.stance==='prone'?1:0,6); K('sprint',speed>6.2&&a.fwd>0?1:0,6);
    K('idle',speed<0.4&&!s.target?1:0,2); K('end',Match.endT!==0&&!Match.live?1:0,5);
    Object.assign(a,{t:now,x:s.x,y:s.y,z:s.z,yaw:s.yaw});
    return a;
  },
  /* s: {x,y,z,yaw,pitch,team,phase,walk,runW,die,kick,wid,stance,hurtT,reloadA} */
  draw(s){
    const hash=this.look(s), far=Math.hypot(s.x-this.cam.x,s.z-this.cam.z)>(Settings.d.models==='low'?15:28), P=far?this.mesh[s.team]:this.near[s.team][hash%LOOKS.length];
    const a=this.anim(s), w=s.walk||0, run=s.runW||0, ph=s.phase||0, die=ease(clamp(s.die||0,0,1)), flash=s.flash||0, T=Game.time+a.seed;
    const amp=w*lerp(0.55,0.9,run)*(1+a.sprint*0.15), sn=Math.sin(ph), cs=Math.cos(ph), breathe=Math.sin(T*2)*0.008*(1-w);
    const speed=Math.hypot(a.fwd,a.side), mf=speed>0.3?a.fwd/speed:1, ms=speed>0.3?a.side/speed:0;
    const low=a.crouch, flat=a.prone, air=a.air*(1-flat), land=Math.sin(a.land*Math.PI/2), buckle=die>0?Math.sin(die*Math.PI):0;
    const win=a.end*(Match.winner===s.team||Match.winner==='draw'?1:0), lose=a.end*(win?0:1);
    const hop=win*Math.max(0,Math.sin(T*6))*0.16, react=s.hurtT<0.3&&!die?Math.sin(s.hurtT/0.3*Math.PI):0;
    const reload=s.reloadA>0?Math.sin(clamp(Math.min(s.reloadA,0.35)/0.35,0,1)*Math.PI/2):0, fall=hash%3===0?-1:1;
    /* السقوط للأمام أو للخلف حسب الشخصية، والانبطاح ينتقل تدريجياً */
    const root=M.chain(M.t(s.x,s.y+die*0.14+flat*0.27+hop,s.z),M.ry(s.yaw),M.rx(die*1.5*fall-flat*1.5*(1-die)),M.t(0,-0.85*flat*(1-die),0));
    const hipY=0.9+Math.abs(cs)*0.045*w-air*0.03-low*0.38-land*0.13-buckle*0.2+Math.sin(T*0.9)*0.004*a.idle;
    const hips=M.chain(root,M.t(Math.sin(T*0.6)*0.015*a.idle,hipY,0),M.ry(-sn*0.07*amp*mf));
    const torso=M.chain(hips,M.rx(-run*0.18-w*0.04*mf-a.sprint*0.14-low*0.12-land*0.18+react*0.22-lose*0.22+win*0.06),M.ry(sn*0.14*amp),M.rz(clamp(a.turn*0.04,-0.12,0.12)-a.side*0.018*(1-low)+react*0.08*fall));
    draw(P.torso,M.mul(torso,M.t(0,breathe,0)),1,flash);
    const look=a.idle*Math.sin(T*0.45)*0.7*Math.sin(T*0.17+1)+clamp(a.turn*0.1,-0.4,0.4);
    draw(P.head,M.chain(torso,M.t(0,0.62+breathe,0),M.ry(look*(1-a.end)),M.rx(clamp(s.pitch||0,-0.6,0.6)*(1-a.end)+flat*1.2+react*0.25-lose*0.45+win*0.2)),1,flash);
    for(const k of [-1,1]){
      const sw=sn*k*amp, thigh=M.chain(hips,M.t(k*0.11,0.02,0),M.rz(sw*ms*0.55+k*(0.02+low*0.1+buckle*0.08)),M.rx(sw*mf+air*(k>0?0.7:0.25)+low*(k>0?1.35:0.35)+land*0.5+buckle*0.5));
      const knee=Math.max(0,cs*k*(mf<-0.3?-1:1))*amp*1.5+air*(k>0?1.1:0.6)+low*(k>0?1.6:1.5)+land*1.0+buckle*1.1+die*0.3*(k+1);
      draw(P.thigh,thigh,1,flash); const shin=M.chain(thigh,M.t(0,-0.43,0),M.rx(-knee)); draw(P.shin,shin,1,flash);
    }
    /* الذراعان والسلاح: تصويب، ركض سريع، تعبئة، احتفال وخسارة */
    const aim=clamp(s.pitch||0,-1,1)*(1-a.end)-run*0.35-lose*0.9, carry=a.sprint*(1-reload);
    const gun=win>0.5?M.chain(torso,M.t(0.3,0.86+hop*0.4,-0.06),M.rx(1.35+Math.sin(T*6)*0.15)):
      M.chain(torso,M.t(0.1-carry*0.05,0.36-carry*0.08-reload*0.06-lose*0.14,-0.3-(s.kick||0)*0.05+carry*0.03),M.rx(aim-carry*0.45-reload*0.35),M.ry(run*0.4+carry*0.55),M.rz(reload*0.5));
    const swing=Math.sin(ph)*amp*0.12;
    const armR=M.chain(torso,M.t(0.28,0.49,0),M.rx(lerp(0.55+aim*0.5-carry*0.2+swing,3.0+Math.sin(T*6)*0.2,win)),M.rz(0.12+win*0.15));
    draw(P.arm,armR,1,flash); draw(P.fore,M.chain(armR,M.t(0,-0.28,0),M.rx(lerp(1.1,0.25,win))),1,flash);
    const armL=M.chain(torso,M.t(-0.28,0.49,0),M.rx(lerp(1.0+aim*0.6-reload*0.55+reload*Math.sin(T*11)*0.25-swing,win?2.6-Math.sin(T*6)*0.5:0,win)),M.rz(0.5-reload*0.25-win*0.9));
    draw(P.arm,armL,1,flash); draw(P.fore,M.chain(armL,M.t(0,-0.28,0),M.rx(lerp(0.75+reload*0.6,0.6,win))),1,flash);
    const wp=ViewModel.parts[s.wid||'ak'].lod; const gm=M.chain(gun,M.s(1.05,1.05,1.05)); draw(wp.body,gm); draw(wp.mag,gm);
  },
  cam:{x:0,z:0},
  /* طاقم المركبة: رأس وصدر السائق ظاهران من فتحة البرج */
  crew(m,name,team){ const P=this.near[team][this.look({name})%LOOKS.length]; draw(P.torso,m); draw(P.head,M.chain(m,M.t(0,0.62,0),M.ry(Math.sin(Game.time*0.8)*0.5))); for(const k of [-1,1]){ const arm=M.chain(m,M.t(k*0.28,0.49,0),M.rx(0.9),M.rz(k*0.25)); draw(P.arm,arm); draw(P.fore,M.chain(arm,M.t(0,-0.28,0),M.rx(0.9))); } },
  shadowAt(x,y,z){ draw(this.shadow,M.chain(M.t(x-0.25,y+0.055,z-0.22),M.s(0.75,1,0.75)),0.42); }
};
const BOTNAMES=['صقر','ذيب','رعد','برق','نمر','شاهين','فهد','عقاب','ليث','سيف','نسر','غيث','أسد','حوت','ضبع','جمر','سهم','درع','نجم','بحر','فجر','جبل'];
class Bot{
  constructor(name,team){ Object.assign(this,{name,team,kills:0,deaths:0,score:0,isPlayer:false,half:0.34,height:1.75}); this.spawn(); }
  spawn(){
    const s=Match.spawnPoint(this.team);
    Object.assign(this,{x:s[0],y:World.height(s[0],s[1])+0.001,z:s[1],yaw:this.team==='red'?-Math.PI/2:Math.PI/2,pitch:0,vy:0,hp:100,alive:true,protect:1.5,die:0,reloadA:0,phase:Math.random()*6,walk:0,runW:0,air:0,kick:0,flash:0,path:[],think:Math.random()*0.4,target:null,seen:0,cool:0,stuck:0,side:Math.random()<0.5?-1:1,hurtT:9,
      wid:['ak','ak','ak','ak','shotgun','shotgun','minigun','rpg','sniper'][Math.random()*9|0]}); this.ammo=WEAPONS[this.wid].mag;
  }
  free(x,z){ const h=this.half; return !Bases.blocked(this.team,x,z,0.4)&&!World.hitsBox(x-h,this.y+0.05,z-h,x+h,this.y+this.height,z+h); }
  canSee(a){ const o=[this.x,this.y+1.55,this.z], d=[a.x-o[0],a.y+(a.aimY||1.2)-o[1],a.z-o[2]], l=Math.hypot(...d); if(l>(this.wid==='sniper'?95:World.name==='city'?48:65)) return false;
    const h=World.ray(o,d.map(v=>v/l),l); return !h||!!h.target; }
  update(dt){
    this.kick=approach(this.kick,0,14,dt); this.flash=Math.max(0,this.flash-dt*6); this.protect=Math.max(0,this.protect-dt); this.hurtT+=dt;
    if(!this.alive){ this.die+=dt*2.2; this.respawn-=dt; if(this.respawn<=0) this.spawn(); return; }
        this.cool-=dt; this.think-=dt; this.reloadA=Math.max(0,(this.reloadA||0)-dt);
    /* انتهت المباراة: يقف للاحتفال أو الحزن */
    if(!Match.live&&Match.endT!==0&&Match.mode!=='demo'){ this.target=null; this.walk=approach(this.walk,0,10,dt); this.runW=0; return; }
    if(this.think<=0){
      this.think=0.3+Math.random()*0.2;
      let best=null, bd=1e9;
      for(const a of Match.actors){ if(!a.alive||a.vehicle||a.team===this.team||Bases.sheltered(a)) continue; const d=Math.hypot(a.x-this.x,a.z-this.z); if(d<bd&&this.canSee(a)){ bd=d; best=a; } }
      if(best!==this.target){ this.target=best; this.seen=0; }
      /* خارج شبكة التنقّل (القواعد البعيدة): يمشي بالطريق من البوابة لوسط الخريطة */
      if(!best&&!this.path.length&&(Math.abs(this.x)>World.NH-2||Bases.owner(this.x,this.z))) this.path=Bases.lane(this.x,this.z,Math.min(World.NH-8,Bases.cx-Bases.HU-14));
      if(!best&&Match.mode==='conquest'){ if(!this.path.length){ const [gx,gz]=Conquest.goal(this); if(Math.hypot(gx-this.x,gz-this.z)>2.5) this.path=World.path(this.x,this.z,gx,gz); } }
      else if(!best&&!this.path.length){
        const foe=this.team==='red'?'blue':'red', enemies=Match.actors.filter(a=>a.alive&&a.team===foe&&!Bases.sheltered(a));
        let gx,gz; if(enemies.length&&Math.random()<0.7){ const e=enemies[Math.random()*enemies.length|0]; gx=e.x; gz=e.z; } else { gx=Math.random()*130-65; gz=Math.random()*130-65; }
        this.path=World.path(this.x,this.z,gx,gz);
      }
    }
    let dx=0, dz=0, speed=0, want=this.yaw;
    const w=WEAPONS[this.wid], tg=this.target;
    if(tg&&tg.alive){
      this.seen+=dt; const tx=tg.x-this.x, tz=tg.z-this.z, l=Math.hypot(tx,tz)||1;
      want=Math.atan2(-tx,-tz); this.pitch=Math.atan2(tg.y+1.1-(this.y+1.4),l);
      if(Math.random()<dt*0.7) this.side*=-1;
      const near=this.wid==='shotgun'?6:this.wid==='sniper'?30:11, fb=l>near+5?1:l<near-4?-0.6:0;
      dx=tx/l*fb+(-tz/l)*this.side*0.7; dz=tz/l*fb+(tx/l)*this.side*0.7; speed=2.6;
      if(this.seen>0.55&&this.cool<=0&&Math.abs(Math.atan2(Math.sin(want-this.yaw),Math.cos(want-this.yaw)))<0.25&&Match.live) this.shoot(tg,l);
    } else if(this.path.length){
      const [px,pz]=this.path[0], tx=px-this.x, tz=pz-this.z, l=Math.hypot(tx,tz);
      if(l<0.45) this.path.shift(); else { dx=tx/l; dz=tz/l; speed=Math.abs(this.x)>World.NH-10||Bases.owner(this.x,this.z)?7.5:this.path.length>8?5.4:3.6; want=Math.atan2(-tx,-tz); this.pitch=0; }
    }
    this.yaw+=Math.atan2(Math.sin(want-this.yaw),Math.cos(want-this.yaw))*Math.min(1,dt*9);
    const ox=this.x, oz=this.z;
    if(speed){ const nx=this.x+dx*speed*dt, nz=this.z+dz*speed*dt; if(this.free(nx,this.z)) this.x=nx; else this.side*=-1; if(this.free(this.x,nz)) this.z=nz; if(World.terr) this.y=World.height(this.x,this.z)+0.001; }
    const moved=Math.hypot(this.x-ox,this.z-oz)/Math.max(dt,0.001);
    if(speed&&!tg&&moved<0.6){ this.stuck+=dt; if(this.stuck>1){ this.path=[]; this.stuck=0; } } else this.stuck=0;
    this.walk=approach(this.walk,clamp(moved/3,0,1),10,dt); this.runW=approach(this.runW,moved>4.5?1:0,8,dt);
    const prev=this.phase; this.phase+=moved*dt*1.9;
    if(moved>2&&Math.floor(prev/Math.PI)!==Math.floor(this.phase/Math.PI)&&Match.sounds&&Math.hypot(this.x-Player.x,this.z-Player.z)<30) Sound.at('step_'+World.surface(this.x,this.y,this.z),this.x,this.z,0.3);
  }
  shoot(a,dist){
    const w=WEAPONS[this.wid];
    this.cool=w.auto?w.delay*1.6:w.delay*1.5; if(w.auto&&Math.random()<(w.id==='minigun'?0.05:0.12)) this.cool=0.9; if(w.kind==='rocket') this.cool=4;
    const from=[this.x-Math.sin(this.yaw)*0.55,this.y+1.38,this.z-Math.cos(this.yaw)*0.55];
    const o=[this.x,this.y+1.38,this.z]; if(World.ray(o,[(from[0]-o[0])/0.55,0,(from[2]-o[2])/0.55],0.55)) return;
    const fly=dist/(w.speed*0.75), d=[a.x-from[0],a.y+(a.aimY||1.2)-0.15-from[1]+0.5*w.gravity*fly*fly,a.z-from[2]], l=Math.hypot(...d), err=0.035+dist*0.0006+w.spread;
    for(let p=0;p<(w.pellets>1?5:1);p++) Projectiles.spawn(from,d.map(v=>(v/l+(Math.random()-0.5)*err*2)*w.speed*0.75),w,this,w.color);
    this.kick=1; this.protect=0;
    if(Net.mine(this)){ const b=Projectiles.list[Projectiles.list.length-1]; Net.shot(w.id,from,b.v,-1,false,this.id); }
    if(Match.sounds) Sound.shot(w,this,this.x,this.y+1.4,this.z);
    if(--this.ammo<=0){ this.ammo=w.mag; this.cool=w.reload; this.reloadA=w.reload; }
  }
  render(){ if(this.vehicle||this.die>2.5||(Match.mode!=="demo"&&Player.alive&&Math.hypot(this.x-Player.x,this.z-Player.z)<0.75)) return; Soldiers.draw(this); }
}
