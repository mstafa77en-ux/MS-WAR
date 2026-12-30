/* ===================== المنظار من داخل العدسة: العالم المكبّر يُرسم داخل عدسة سكوب ثلاثي الأبعاد ===================== */
const Pip={
  /* نصف قطر العدسة نسبة إلى نصف ارتفاع الشاشة */
  R:{x1:0.40,x2:0.48,x3:0.53,x4:0.58,x6:0.63,x8:0.67,tank:0.76,jet:0.72},
  zoom(k){ return k==='tank'?4.5:k==='jet'?3.2:SCOPES[k].z; },
  DIST:0.42, meshes:{}, prog:null, loc:null, o:[0,0],
  /* المنظار المركّب الذي ننظر من خلاله الآن، أو null */
  key(){ const v=Player.vehicle;
    if(v) return Vehicles.sight&&Match.mode!=='demo'&&!Game.shot&&Player.alive&&(Game.state==='play'||Game.state==='pause')?v.kind:null;
    if(Match.mode==='demo'||Game.shot||!Player.alive||Player.climb||Weapons.swapping||Player.aim<=0.85||!Optics.zoomOn()) return null;
    if(Game.state!=='play'&&Game.state!=='pause') return null; return Optics.of(Weapons.cfg.id); },
  /* اهتزاز خفيف مشترك بين إطار المنظار وفتحة العدسة */
  offset(aspect){ const tn=Math.tan((aspect>1.2?0.95:1.2)/2), k=ViewModel.kick; this.o=[ViewModel.swayX*0.25/(tn*aspect), ViewModel.swayY*0.25/tn+k*0.03]; return this.o; },
  /* فتحة دائرية في مخزن القالب، ثم مسح العمق داخلها فقط */
  begin(k){
    if(!this.prog){ this.prog=program('attribute vec2 p; void main(){ gl_Position=vec4(p,0.0,1.0); }','precision mediump float; uniform vec3 uC; void main(){ if(distance(gl_FragCoord.xy,uC.xy)>uC.z) discard; gl_FragColor=vec4(0.0); }',['p']); this.loc=gl.getUniformLocation(this.prog,'uC'); }
    const W=canvas.width, H=canvas.height, r=this.R[k]*H/2*1.015, cx=W/2*(1+this.o[0]), cy=H/2*(1+this.o[1]);
    gl.useProgram(this.prog); for(const i of [1,2,3]) gl.disableVertexAttribArray(i);
    gl.bindBuffer(gl.ARRAY_BUFFER,skyBuf); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
    gl.uniform3f(this.loc,cx,cy,r);
    gl.disable(gl.DEPTH_TEST); gl.colorMask(false,false,false,false);
    gl.enable(gl.STENCIL_TEST); gl.stencilMask(255); gl.stencilFunc(gl.ALWAYS,1,255); gl.stencilOp(gl.KEEP,gl.KEEP,gl.REPLACE);
    gl.drawArrays(gl.TRIANGLES,0,3);
    gl.colorMask(true,true,true,true); gl.stencilFunc(gl.EQUAL,1,255); gl.stencilOp(gl.KEEP,gl.KEEP,gl.KEEP);
    gl.enable(gl.SCISSOR_TEST); gl.scissor(Math.floor(cx-r),Math.floor(cy-r),Math.ceil(r*2)+2,Math.ceil(r*2)+2);
    gl.clear(gl.DEPTH_BUFFER_BIT);
  },
  end(){ gl.disable(gl.STENCIL_TEST); gl.disable(gl.SCISSOR_TEST); },
  /* إطار العدسة: نصف قطر الفتحة 1، لكل منظار شكله */
  mesh(k){
    if(this.meshes[k]) return this.meshes[k];
    const g=new Geo(), black=[0.05,0.05,0.06], body=[0.14,0.15,0.17], tan=[0.45,0.38,0.25], steel=[0.55,0.57,0.6], N=48;
    /* حلقة: مقطع [z,r] يُدار حول محور النظر */
    const ring=(prof,c,m,seg=N,turn=0)=>{ for(let j=0;j<prof.length-1;j++) for(let i=0;i<seg;i++){
      const P=(q,a)=>[Math.cos(a)*q[1],Math.sin(a)*q[1],q[0]], a=i/seg*6.28318+turn, b=(i+1)/seg*6.28318+turn;
      g.quad([P(prof[j],a),P(prof[j],b),P(prof[j+1],b),P(prof[j+1],a)],c,m); } };
    const knob=(ang,r,z,size,c=black)=>{ const x=Math.cos(ang)*r, y=Math.sin(ang)*r, xf=M.chain(M.t(x,y,z),M.rz(ang-1.5708));
      g.cyl(0,size*0.6,0,size,size*1.2,c,MAT.poly,'y',14,xf); g.cyl(0,size*1.25,0,size*0.7,size*0.16,steel,MAT.steel,'y',14,xf); };
    const spec={ x1:{out:1.1,len:0.22}, x2:{out:1.2,len:0.55}, x3:{out:1.17,len:0.5}, x4:{out:1.2,len:0.8}, x6:{out:1.17,len:1.0}, x8:{out:1.28,len:1.35}, tank:{out:1.2,len:0.7}, jet:{out:1.07,len:0.12} }[k], o=spec.out, L=spec.len;
    ring([[-L,1.0],[0,1.0]],black,MAT.poly);                               /* الجدار الداخلي */
    ring([[0,1.0],[0.03,1.035],[0.03,o-0.05],[-0.02,o]],body,MAT.gun);      /* وجه العينية */
    if(k==='x3'){ ring([[-0.02,o],[-0.02,o+0.06],[-L,o+0.06],[-L,1.0]],tan,MAT.paint,8,0.3927); ring([[0.03,o-0.05],[0.04,o]],black,MAT.poly,8,0.3927); }
    else ring([[-0.02,o],[-0.1,o+0.03],[-0.14,o-0.04],[-L+0.14,o-0.04],[-L+0.1,o+0.04],[-L,o+0.04],[-L,1.0]],body,MAT.gun);
    if(k==='x1'){ g.box(0,o+0.04,-0.1,0.7,0.09,0.24,black,MAT.poly); knob(0.45,o,-0.1,0.09); g.box(-0.34,-o+0.02,-0.1,0.16,0.3,0.2,body,MAT.gun); g.box(0.34,-o+0.02,-0.1,0.16,0.3,0.2,body,MAT.gun); }
    if(k==='x2'){ knob(1.5708,o,-0.3,0.15); knob(0,o,-0.3,0.13); g.box(0,o+0.02,-0.1,0.06,0.06,0.16,[0.3,1,0.45],1); }
    if(k==='x3'){ knob(0.0,o+0.02,-0.25,0.13,body); g.box(0,o+0.14,-0.2,0.36,0.14,0.4,black,MAT.poly); g.box(0,o+0.22,-0.05,0.14,0.05,0.08,[1,0.2,0.15],1); }
    if(k==='x4'){ g.box(0,o+0.08,-0.4,0.44,0.2,0.7,black,MAT.poly); g.box(0,o+0.19,-0.4,0.1,0.07,0.62,[1,0.55,0.1],1); knob(0.0,o,-0.45,0.12); }
    if(k==='x6'){ knob(1.5708,o,-0.4,0.17); knob(0,o,-0.4,0.17); ring([[0.05,o-0.02],[0.05,o+0.06],[-0.07,o+0.06]],black,MAT.poly); }
    if(k==='x8'){ knob(1.5708,o,-0.45,0.2); knob(0,o,-0.45,0.2); knob(3.14159,o,-0.45,0.17); ring([[0.06,o-0.04],[0.06,o+0.08],[-0.12,o+0.08]],black,MAT.poly);
      for(const s of [-1,1]) g.box(s*0.5,o+0.04,-0.16,0.06,0.1,0.1,[0.9,0.75,0.2],1); }
    if(k==='tank'){ const olive=[0.22,0.25,0.17]; g.box(0,o+0.16,-0.12,1.5,0.24,0.5,olive,MAT.paint); g.box(0,o+0.02,-0.1,1.1,0.12,0.4,black,MAT.poly);
      for(let i=0;i<12;i++){ const a=i/12*6.28318+0.26; g.cyl(Math.cos(a)*(o-0.07),Math.sin(a)*(o-0.07),0.02,0.035,0.05,steel,MAT.steel,'z',10); }
      for(const s of [-1,1]){ g.box(s*(o+0.14),-0.05,-0.14,0.26,0.8,0.3,olive,MAT.paint); g.box(s*(o+0.14),-0.55,-0.05,0.18,0.3,0.16,black,MAT.poly); } }
    if(k==='jet'){ const c2=[0.3,0.95,1]; for(const s of [-1,1]){ g.box(s*(o+0.14),-0.2,-0.08,0.09,1.7,0.12,body,MAT.gun); g.box(s*(o+0.14),0.66,-0.08,0.14,0.09,0.14,c2,1); }
      g.box(0,o+0.14,-0.1,0.7,0.08,0.14,body,MAT.gun); g.box(0,o+0.14,-0.02,0.12,0.04,0.02,c2,1); g.box(0,-o-0.2,-0.12,2.5,0.2,0.34,black,MAT.poly); }
    /* القاعدة التي تمسك المنظار بسكة السلاح */
    g.box(0,-o-0.14,-0.18,0.3,0.34,0.3,black,MAT.poly); g.box(0,-1.43,-0.18,0.8,0.14,0.34,body,MAT.gun);
    for(const s of [-1,1]) g.cyl(s*0.43,-1.43,-0.18,0.06,0.08,steel,MAT.steel,'x',12);
    return this.meshes[k]=g.mesh();
  },
  /* يُرسم بعد العدسة فوق كل شيء */
  housing(k,aspect){
    const fov=aspect>1.2?0.95:1.2, tn=Math.tan(fov/2), d=this.DIST, s=this.R[k]*tn*d;
    gl.clear(gl.DEPTH_BUFFER_BIT); useQuality(Game.quality().q); gl.enable(gl.DEPTH_TEST);
    for(const a of Object.values(A)) gl.enableVertexAttribArray(a);
    gl.uniformMatrix4fv(U.uVP,false,M.persp(fov,aspect,0.02,10));
    gl.uniform3f(U.uEye,0,0,0); gl.uniform1f(U.uFogD,0); gl.uniform3f(U.uSun,0.35,0.8,0.48); gl.uniform1f(U.uShadow,0); gl.uniform1f(U.uSmapOn,0); gl.uniform1f(U.uRefl,1);
    draw(this.mesh(k),M.chain(M.t(this.o[0]*tn*aspect*d,this.o[1]*tn*d,-d),M.s(s,s,s)),1,ViewModel.flash>0?0.08:0);
  }
};
