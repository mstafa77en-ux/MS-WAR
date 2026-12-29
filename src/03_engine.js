/* ===================== محرك الرسم (WebGL): خامات، لمعان وخشونة، ظلال ناعمة، ضباب ===================== */
const canvas=$('gl');
const gl=canvas.getContext('webgl',{antialias:true,alpha:false,stencil:true,powerPreference:'high-performance'});
if(!gl){ $('lpct').textContent='هذا المتصفح لا يدعم WebGL'; throw new Error('no webgl'); }
/* أرقام الخامات: 0 عادي، 1 مضيء، 2 طابوق، 3 تراب، 4 خرسانة، 5 خشب، 6 صفيح، 7 إسفلت، 8 معدن مطلي، 9 زجاج، 10 عشب، 11 ظل ناعم، 12 دخان تكاثف */
const VS=`attribute vec3 p; attribute vec3 n; attribute vec3 c; attribute float m;
uniform mat4 uVP,uM; varying vec3 vP,vN,vC,vO; varying float vm;
void main(){ vec4 w=uM*vec4(p,1.0); vP=w.xyz; vO=p; vN=mat3(uM)*n; vC=c; vm=m; gl_Position=uVP*w; }`;
const FS=`#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec3 vP,vN,vC,vO; varying float vm;
uniform vec3 uEye,uSun,uFog,uSunC,uAmb; uniform float uWet, uFogD,uAlpha,uFlash,uTexOn,uScale,uRefl,uShadow,uHalf;
uniform sampler2D uTex,uLight;
#if Q>0
uniform sampler2D uSmap; uniform mat4 uL; uniform float uSmapOn,uTexel,uNB;
float depthAt(vec2 p){ return dot(texture2D(uSmap,p).rgb,vec3(1.0,1.0/255.0,1.0/65025.0)); }
/* ظل الشمس الحقيقي: خريطة عمق للمدينة تُرسم مرة واحدة */
float sunShadow(vec3 N){
  vec3 q=(uL*vec4(vP+(N+uSun*0.43)*uNB,1.0)).xyz*0.5+0.5;
  if(q.x<0.0||q.x>1.0||q.y<0.0||q.y>1.0) return 0.0;
  float z=q.z-0.00045;
#if Q>1
  float s=0.0; for(int i=0;i<4;i++){ vec2 o=vec2(i<2?-0.7:0.7,(i==0||i==2)?-0.7:0.7); s+=step(depthAt(q.xy+o*uTexel),z); } return s*0.25;
#else
  return step(depthAt(q.xy),z);
#endif
}
#endif
float h(vec2 p){ return fract(sin(dot(p,vec2(12.99,78.23)))*43758.5); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
void main(){
  if(vm>12.5&&vm<13.5){ float r=length(vN.xy); float n=noise(vN.xy*3.0+vC.r*7.0); float a=vN.z*(1.0-smoothstep(0.35,1.0,r+(n-0.5)*0.45)); float ff=1.0-exp(-pow(length(vP-uEye)*uFogD*0.6,2.0)); gl_FragColor=vec4(mix(vC*(0.82+0.3*n+0.1*vN.y),uFog,ff),a); return; }
  if(vm>10.5&&vm<12.5){
    if(vm<11.5){ float r=pow(abs(vC.x),4.0)+pow(abs(vC.y),4.0); gl_FragColor=vec4(0.02,0.03,0.07,uAlpha*(1.0-smoothstep(0.2,1.0,r))); return; }
    float f=1.0-exp(-pow(length(vP-uEye)*uFogD*0.5,2.0)); gl_FragColor=vec4(mix(vec3(0.97,0.97,1.0),uFog,f),vC.r*uAlpha); return;
  }
  vec3 col=vC; vec3 N=normalize(vN); vec3 V=normalize(uEye-vP);
  float spec=0.08, gloss=10.0, refl=0.0, tex=1.0;
  if(uTexOn>0.5){
    vec2 uv=abs(N.y)>0.5 ? vP.xz : (abs(N.x)>0.5 ? vP.zy : vP.xy);
    tex=texture2D(uTex,uv*uScale).r; col*=tex*1.18;
#if Q>0
    /* طبقة ثانية أدق تكسر تكرار الخامة */
    col*=0.88+0.24*noise(uv*0.55)*noise(uv*0.13+7.0)+0.1*noise(uv*9.0)-0.02;
#endif
#if Q>1
    /* نتوءات السطح من نفس الخامة */
    if(length(uEye-vP)<45.0){
      float dx=texture2D(uTex,(uv+vec2(0.035,0.0))*uScale).r-tex, dy=texture2D(uTex,(uv+vec2(0.0,0.035))*uScale).r-tex;
      vec3 T=abs(N.y)>0.5?vec3(1,0,0):(abs(N.x)>0.5?vec3(0,0,1):vec3(1,0,0)), B=abs(N.y)>0.5?vec3(0,0,1):vec3(0,1,0);
      N=normalize(N-(T*dx+B*dy)*1.6);
    }
#endif
  }
  if(vm>19.5){
#if Q==0
    /* الخفيفة: لمعان الخامة فقط مع حبيبة واحدة */
    col*=0.9+0.2*noise(vec2(vO.z*14.0,(vO.x+vO.y)*200.0));
    if(vm<20.5){ spec=0.55; gloss=34.0; refl=0.2; } else if(vm<21.5){ spec=0.14; gloss=12.0; } else if(vm<22.5){ spec=0.35; gloss=26.0; } else if(vm<23.5){ spec=0.2; gloss=16.0; }
    else if(vm<24.5){ spec=0.8; gloss=50.0; refl=0.38; } else if(vm<25.5){ col=mix(col,vec3(0.45,0.3,0.75),0.35); spec=1.0; gloss=90.0; refl=0.45; } else { spec=0.03; }
#else
    /* خامات المعدات: الإحداثيات من المجسم نفسه فتبقى ثابتة عليه */
    float n1=noise(vO.zy*55.0+vO.x*31.0), n2=noise(vec2(vO.z*14.0,(vO.x+vO.y)*420.0));
    if(vm<20.5){ col*=0.84+0.2*n1+0.18*n2; float w=smoothstep(0.76,0.94,noise(vO.zy*23.0+vO.x*47.0))*smoothstep(0.5,0.8,n1); col=mix(col,vec3(0.5,0.52,0.55),w*0.5); spec=0.55+w*0.4; gloss=34.0; refl=0.22; }
    else if(vm<21.5){ col*=0.9+0.2*noise(vO.xz*330.0+vO.y*290.0); spec=0.14; gloss=12.0; refl=0.04; }
    else if(vm<22.5){ float grain=noise(vec2(vO.z*9.0,(vO.y*1.3+vO.x)*150.0)+noise(vO.zy*12.0)*2.0); col*=0.68+0.6*grain; spec=0.38; gloss=26.0; refl=0.08; }
    else if(vm<23.5){ col*=0.87+0.2*n1+0.08*noise(vO.zy*260.0); float w=smoothstep(0.83,0.96,noise(vO.zy*31.0+vO.x*57.0)); col=mix(col,vec3(0.46,0.45,0.4),w*0.45); spec=0.2; gloss=16.0; refl=0.07; }
    else if(vm<24.5){ col*=0.88+0.24*n2; spec=0.85; gloss=52.0; refl=0.42; }
    else if(vm<25.5){ float fr=pow(1.0-max(dot(N,V),0.0),2.0); col=mix(col*0.6,vec3(0.5,0.28,0.8),clamp(fr*1.2+0.3*noise(vO.xy*22.0),0.0,0.8)); spec=1.0; gloss=90.0; refl=0.5; }
    else { col*=0.8+0.3*noise(vO.xy*260.0)*noise(vO.zy*260.0)+0.1*n1; spec=0.03; gloss=6.0; }
#endif
  }
  else if(vm>1.5){
    if(vm<2.5){ spec=0.04; gloss=6.0; }
    else if(vm<3.5){ spec=0.0; }
    else if(vm<4.5){ spec=0.1; gloss=14.0; }
    else if(vm<5.5){ spec=0.07; gloss=10.0; }
    else if(vm<6.5){ spec=0.45; gloss=28.0; refl=0.12; }
    else if(vm<7.5){ spec=0.16*tex; gloss=20.0; }
    else if(vm<8.5){
      /* معدن مطلي: خدوش وتآكل خفيف وتفاوت في الطلاء */
      float a=noise(vO.xy*38.0+vO.z*17.0), b=noise(vO.zy*90.0+vO.x*51.0);
      float wear=smoothstep(0.8,0.95,b)*smoothstep(0.55,0.8,a);
      col*=0.86+0.24*noise(vO.xz*7.0+vO.y*5.0);
      col=mix(col,vec3(0.55,0.56,0.58),wear*0.55);
      spec=0.45+wear*0.5; gloss=36.0; refl=0.16+wear*0.2;
    }
    else if(vm<9.5){ spec=1.0; gloss=110.0; refl=0.62; col*=0.85+0.3*noise(floor(vP.xz*0.8)+floor(vP.y*0.7)); }
    else { spec=0.0; col*=0.85+0.3*noise(vP.xz*3.0); }
  }
  float sh=0.0;
  if(uShadow>0.0 && vP.y<0.3 && N.y>0.6) sh=texture2D(uLight,(vP.xz+uHalf)/(2.0*uHalf)).r*uShadow;
#if Q>0
  if(uSmapOn>0.5){ float cast_=sunShadow(N)*0.92; sh=max(sh*0.45,cast_); }
#endif
#if Q>1
  /* برك ماء صغيرة على الإسفلت تعكس السماء */
  if(vm>6.5&&vm<7.5&&vP.y<0.3&&N.y>0.6){ float wet=smoothstep(0.62,0.72,noise(vP.xz*0.23)*0.75+noise(vP.xz*1.1)*0.25); col*=1.0-wet*0.45; refl=wet*0.75; spec=mix(spec,0.9,wet); gloss=mix(gloss,90.0,wet); N=normalize(mix(N,vec3(0,1,0),wet)); }
#endif
  float d=max(dot(N,uSun),0.0)*(1.0-sh);
  /* ضوء سماء أزرق من فوق، ونور مرتد دافئ من الأرض، وعتمة خفيفة أسفل الجدران */
  vec3 sky=mix(vec3(0.31,0.27,0.22),vec3(0.46,0.57,0.80),N.y*0.5+0.5);
  float ao=abs(N.y)<0.5&&vm<19.5?mix(0.74,1.0,smoothstep(0.0,1.5,vP.y)):1.0;
  float wet=uWet*step(0.7,N.y)*step(vm,19.5);
  col*=1.0-0.3*wet;
  vec3 lit=col*(sky*uAmb*(1.0-sh*0.3)*ao+uSunC*d*0.78);
  if(uRefl>0.0){
    lit+=vec3(1.0,0.9,0.7)*pow(max(dot(N,normalize(uSun+V)),0.0),gloss)*spec*(1.0-sh);
    if(refl>0.0){ vec3 R=reflect(-V,N);
      vec3 env=R.y>0.0 ? mix(uFog,vec3(0.25,0.45,0.8),clamp(R.y*1.8,0.0,1.0)) : mix(uFog,vec3(0.16,0.15,0.15),clamp(-R.y*3.0,0.0,1.0));
      float fr=0.25+0.75*pow(1.0-max(dot(N,V),0.0),3.0);
      lit=mix(lit,env,refl*fr); }
  }
  /* أرض مبتلة تعكس السماء */
  if(wet>0.0){ float fr=pow(1.0-max(dot(N,V),0.0),3.0), pud=smoothstep(0.55,0.75,noise(vP.xz*0.35)); lit=mix(lit,uFog*1.12,clamp(0.08+fr*0.6+pud*0.22,0.0,0.75)); }
  /* حافة ضوء تفصل المعدات عن الخلفية */
  if(vm>19.5) lit+=vec3(0.42,0.52,0.72)*pow(1.0-max(dot(N,V),0.0),3.0)*0.3*(N.y*0.5+0.5);
  /* تدرج سينمائي: تباين ولون أغنى بدون حرق الإضاءة */
  lit=mix(lit,lit*lit*(3.0-2.0*lit),0.28*step(max(lit.r,max(lit.g,lit.b)),1.0));
  lit=mix(vec3(dot(lit,vec3(0.3,0.59,0.11))),lit,1.08);
  if(vm>0.5 && vm<1.5) lit=vC;
  lit=uFlash<0.0 ? lit*(1.0+uFlash) : mix(lit,vec3(1.0),uFlash);
  /* ضباب جوي: يزداد بالمسافة ويخف مع الارتفاع */
  float dist=length(vP-uEye);
  float f=(1.0-exp(-pow(dist*uFogD,1.6)))*clamp(1.15-vP.y*0.012,0.25,1.0);
  gl_FragColor=vec4(mix(lit,uFog,f),uAlpha);
}`;
function program(vs,fs,attrs){
  const p=gl.createProgram(); if(attrs) attrs.forEach((n,i)=>gl.bindAttribLocation(p,i,n));
  for(const [type,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
    const s=gl.createShader(type); gl.shaderSource(s,src); gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    gl.attachShader(p,s);
  }
  gl.linkProgram(p); if(!gl.getProgramParameter(p,gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  return p;
}
/* ثلاث نسخ من المظلّل: خفيفة ومتوسطة وعالية، حتى لا يدفع الموبايل الضعيف ثمن المؤثرات */
const HIGHP=gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER,gl.HIGH_FLOAT).precision>0;
const A={p:0,n:1,c:2,m:3};
const UNIFORMS=['uVP','uM','uEye','uSun','uFog','uFogD','uAlpha','uFlash','uTexOn','uScale','uTex','uLight','uRefl','uShadow','uHalf','uSmap','uL','uSmapOn','uTexel','uNB','uSunC','uAmb','uWet'];
const variants={}; let prog, U;
function useQuality(q){
  if(!HIGHP) q=0;
  let v=variants[q];
  if(!v){ const p=program(VS,'#define Q '+q+'\n'+FS,['p','n','c','m']), u={}; for(const n of UNIFORMS) u[n]=gl.getUniformLocation(p,n);
    gl.useProgram(p); gl.uniform1i(u.uTex,0); gl.uniform1i(u.uLight,1); gl.uniform1i(u.uSmap,2); v=variants[q]={p,u}; }
  prog=v.p; U=v.u; gl.useProgram(prog);
}
useQuality(0);
const skyProg=program(`attribute vec2 p; varying vec2 v; void main(){ v=p; gl_Position=vec4(p,0.0,1.0); }`,
`precision mediump float; varying vec2 v; uniform vec3 uF,uR,uU,uSun,uFog; uniform vec2 uT; uniform float uClouds,uTime,uOver;
float h(vec2 p){ return fract(sin(dot(p,vec2(12.99,78.23)))*43758.5); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
void main(){ vec3 d=normalize(uF+uR*v.x*uT.x+uU*v.y*uT.y);
 vec3 c=mix(uFog,vec3(0.20,0.40,0.76),pow(clamp(d.y*1.7,0.0,1.0),0.7));
 if(uClouds>0.5 && d.y>0.02){ vec2 q=d.xz/(d.y+0.18)*1.6+uTime*0.008;
   float n=noise(q)*0.55+noise(q*2.3)*0.3+noise(q*5.1)*0.15;
   c=mix(c,vec3(1.0,0.95,0.9),smoothstep(0.52,0.82,n)*clamp(d.y*5.0,0.0,1.0)*0.8); }
 if(uOver>0.0){ vec2 q=d.xz/(abs(d.y)+0.22)*1.2+uTime*0.015; float n=noise(q)*0.65+noise(q*2.7)*0.35; c=mix(c,uFog*(0.82+0.36*n),uOver*(uOver>0.5?1.0:smoothstep(0.0,0.3,d.y))); }
 float s=max(dot(d,uSun),0.0); c+=vec3(1.0,0.82,0.52)*(pow(s,700.0)*1.3+pow(s,10.0)*0.24)*(1.0-uOver);
 gl_FragColor=vec4(c,1.0); }`);
const SU={}; for(const n of ['uF','uR','uU','uSun','uFog','uT','uClouds','uTime','uOver']) SU[n]=gl.getUniformLocation(skyProg,n);
const skyP=gl.getAttribLocation(skyProg,'p');
const skyBuf=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,skyBuf); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
gl.useProgram(prog);

/* ===================== باني المجسمات ===================== */
const xfP=(m,p)=>m?[m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12], m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13], m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14]]:p;
const norm=v=>{ const l=Math.hypot(v[0],v[1],v[2])||1; return [v[0]/l,v[1]/l,v[2]/l]; };
const xfN=(m,n)=>m?norm([m[0]*n[0]+m[4]*n[1]+m[8]*n[2], m[1]*n[0]+m[5]*n[1]+m[9]*n[2], m[2]*n[0]+m[6]*n[1]+m[10]*n[2]]):n;
class Geo{
  constructor(){ this.a=[]; }
  v(p,n,c,m){ this.a.push(p[0],p[1],p[2],n[0],n[1],n[2],c[0],c[1],c[2],m); }
  tri(p,n,c,m){ for(let i=0;i<3;i++) this.v(p[i],n,c,m); }
  quad(q,c,m){ const u=[q[1][0]-q[0][0],q[1][1]-q[0][1],q[1][2]-q[0][2]], w=[q[2][0]-q[0][0],q[2][1]-q[0][1],q[2][2]-q[0][2]];
    const n=norm([u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]]);
    this.tri([q[0],q[1],q[2]],n,c,m); this.tri([q[0],q[2],q[3]],n,c,m); }
  box(x,y,z,sx,sy,sz,c,m=0,ao=false,xf=null){
    const X=sx/2,Y=sy/2,Z=sz/2;
    let v=[[-X,-Y,-Z],[X,-Y,-Z],[X,Y,-Z],[-X,Y,-Z],[-X,-Y,Z],[X,-Y,Z],[X,Y,Z],[-X,Y,Z]].map(p=>[p[0]+x,p[1]+y,p[2]+z]);
    if(xf) v=v.map(p=>xfP(xf,p));
    for(const f of [[4,5,6,7],[1,0,3,2],[5,1,2,6],[0,4,7,3],[7,6,2,3],[0,1,5,4]]){
      const start=this.a.length; this.quad(f.map(i=>v[i]),c,m);
      if(ao) for(let i=start;i<this.a.length;i+=10) if(this.a[i+1]<y-Y+0.01&&Math.abs(this.a[i+4])<0.5){ this.a[i+6]*=0.6; this.a[i+7]*=0.6; this.a[i+8]*=0.65; }
    }
    return this;
  }
  /* بثق مقطع جانبي [z,y] على المحور x مع حواف مشطوفة */
  prism(prof,x0,x1,c,m=0,xf=null,b=0){
    const n=prof.length; let cz=0,cy=0; for(const p of prof){ cz+=p[0]/n; cy+=p[1]/n; }
    const ring=(x,k)=>prof.map(p=>{ const dz=p[0]-cz, dy=p[1]-cy, l=Math.hypot(dz,dy)||1, s=Math.max(0,1-k/l); return xfP(xf,[x,cy+dy*s,cz+dz*s]); });
    const rings=b>0?[ring(x0,b),ring(x0+b,0),ring(x1-b,0),ring(x1,b)]:[ring(x0,0),ring(x1,0)];
    const mid=xfP(xf,[(x0+x1)/2,cy,cz]);
    const out=(q)=>{ const u=[q[1][0]-q[0][0],q[1][1]-q[0][1],q[1][2]-q[0][2]], w=[q[2][0]-q[0][0],q[2][1]-q[0][1],q[2][2]-q[0][2]];
      let N=norm([u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]]);
      if(N[0]*(q[0][0]-mid[0])+N[1]*(q[0][1]-mid[1])+N[2]*(q[0][2]-mid[2])<0) N=[-N[0],-N[1],-N[2]]; return N; };
    for(let r=0;r<rings.length-1;r++) for(let i=0;i<n;i++){ const j=(i+1)%n, q=[rings[r][i],rings[r][j],rings[r+1][j],rings[r+1][i]], N=out(q);
      this.tri([q[0],q[1],q[2]],N,c,m); this.tri([q[0],q[2],q[3]],N,c,m); }
    for(const R of [rings[0],rings[rings.length-1]]) for(let i=1;i<n-1;i++){ const q=[R[0],R[i],R[i+1]]; this.tri(q,out(q),c,m); }
    return this;
  }
  /* جسم دوراني أملس: prof قائمة [موضع على المحور، نصف القطر] */
  lathe(x,y,z,prof,c,m=0,seg=10,sx=1,sy=1,axis='z',xf=null){
    const P=(k,a)=>{ const [e,r]=prof[k], u=Math.cos(a)*r*sx, w=Math.sin(a)*r*sy;
      return axis==='z'?[x+u,y+w,z+e]:axis==='y'?[x+u,y+e,z+w]:[x+e,y+w,z+u]; };
    const N=(k,a)=>{ const i=Math.max(0,k-1), j=Math.min(prof.length-1,k+1), de=prof[j][0]-prof[i][0], dr=prof[j][1]-prof[i][1];
      const l=Math.hypot(de,dr)||1, rad=Math.abs(de)/l, ax=-dr/l*Math.sign(de||1), u=Math.cos(a)*rad/sx, w=Math.sin(a)*rad/sy;
      return norm(axis==='z'?[u,w,ax]:axis==='y'?[u,ax,w]:[ax,w,u]); };
    const V=(k,a)=>this.v(xfP(xf,P(k,a)),xfN(xf,N(k,a)),c,m);
    for(let k=0;k<prof.length-1;k++) for(let i=0;i<seg;i++){ const a=i/seg*6.28318, b=(i+1)/seg*6.28318;
      V(k,a); V(k,b); V(k+1,b); V(k,a); V(k+1,b); V(k+1,a); }
    for(const k of [0,prof.length-1]){ if(prof[k][1]<0.002) continue;
      const dir=k?Math.sign(prof[k][0]-prof[k-1][0]):Math.sign(prof[0][0]-prof[1][0]);
      const n=xfN(xf,axis==='z'?[0,0,dir]:axis==='y'?[0,dir,0]:[dir,0,0]), e=prof[k][0];
      const o=xfP(xf,axis==='z'?[x,y,z+e]:axis==='y'?[x,y+e,z]:[x+e,y,z]);
      for(let i=0;i<seg;i++) this.tri([o,xfP(xf,P(k,i/seg*6.28318)),xfP(xf,P(k,(i+1)/seg*6.28318))],n,c,m); }
    return this;
  }
  cyl(x,y,z,r,len,c,m=0,axis='z',seg=10,xf=null){ return this.lathe(x,y,z,[[-len/2,r],[len/2,r]],c,m,seg,1,1,axis,xf); }
  ball(x,y,z,rx,ry,rz,c,m=0,seg=10,xf=null){ const prof=[]; for(let i=0;i<=6;i++){ const a=-Math.PI/2+i/6*Math.PI; prof.push([Math.sin(a)*ry,Math.cos(a)*rx]); }
    return this.lathe(x,y,z,prof,c,m,seg,1,rz/rx,'y',xf); }
  mesh(dynamic){ const b=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,b);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(this.a),dynamic?gl.DYNAMIC_DRAW:gl.STATIC_DRAW); return {b,n:this.a.length/10}; }
}
function bindMesh(b){ gl.bindBuffer(gl.ARRAY_BUFFER,b);
  gl.vertexAttribPointer(A.p,3,gl.FLOAT,false,40,0); gl.vertexAttribPointer(A.n,3,gl.FLOAT,false,40,12);
  gl.vertexAttribPointer(A.c,3,gl.FLOAT,false,40,24); gl.vertexAttribPointer(A.m,1,gl.FLOAT,false,40,36); }
const IDENT=M.id();
const Stats={draws:0,tris:0};
function draw(mesh,model=IDENT,alpha=1,flash=0){
  bindMesh(mesh.b); gl.uniformMatrix4fv(U.uM,false,model); gl.uniform1f(U.uAlpha,alpha); gl.uniform1f(U.uFlash,flash);
  gl.uniform1f(U.uTexOn,mesh.tex?1:0); if(mesh.tex){ gl.bindTexture(gl.TEXTURE_2D,mesh.tex.t); gl.uniform1f(U.uScale,mesh.tex.s); }
  gl.drawArrays(gl.TRIANGLES,0,mesh.n); Stats.draws++; Stats.tris+=mesh.n/3;
}
const blend=(on,additive)=>{ if(on){ gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA,additive?gl.ONE:gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); } else { gl.depthMask(true); gl.disable(gl.BLEND); } };

/* ===================== خريطة ظل الشمس (للمتوسطة والعالية) ===================== */
const SunMap={
  prog:null, L:null,
  R:110,
  compile(){ if(!this.prog){ this.prog=program('attribute vec3 p; uniform mat4 uL; void main(){ gl_Position=uL*vec4(p,1.0); }',
      'precision highp float; void main(){ vec3 e=fract(gl_FragCoord.z*vec3(1.0,255.0,65025.0)); gl_FragColor=vec4(e-e.yzz*vec3(1.0/255.0,1.0/255.0,0.0),1.0); }',['p']); this.L=gl.getUniformLocation(this.prog,'uL'); } },
  build(size,cx=0,cz=0){
    this.compile();
    const S=World.sun, R=norm([S[2],0,-S[0]]), V=[S[1]*R[2]-S[2]*R[1],S[2]*R[0]-S[0]*R[2],S[0]*R[1]-S[1]*R[0]], r=Math.min(World.HALF*1.45,this.R), ox=-(R[0]*cx+R[2]*cz)/r, oy=-(V[0]*cx+V[2]*cz)/r, oz=(S[0]*cx+S[2]*cz)/r;
    const m=new Float32Array([R[0]/r,V[0]/r,-S[0]/r,0, R[1]/r,V[1]/r,-S[1]/r,0, R[2]/r,V[2]/r,-S[2]/r,0, ox,oy,oz,1]);
    const tex=gl.createTexture(); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D,tex);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,size,size,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.NEAREST],[gl.TEXTURE_MAG_FILTER,gl.NEAREST],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D,k,v);
    const fb=gl.createFramebuffer(), rb=gl.createRenderbuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER,fb); gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);
    gl.bindRenderbuffer(gl.RENDERBUFFER,rb); gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,size,size); gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,rb);
    gl.bindTexture(gl.TEXTURE_2D,null); gl.activeTexture(gl.TEXTURE0);
    const ok=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;
    if(ok){
      gl.viewport(0,0,size,size); gl.clearColor(1,1,1,1); gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST);
      gl.useProgram(this.prog); gl.uniformMatrix4fv(this.L,false,m); for(const i of [1,2,3]) gl.disableVertexAttribArray(i); gl.enableVertexAttribArray(0);
      const b=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,b);
      for(const c of World.chunks){ if(c.far||Math.max(c.min[0]-cx,cx-c.max[0])>r||Math.max(c.min[2]-cz,cz-c.max[2])>r) continue; gl.bufferData(gl.ARRAY_BUFFER,c.data,gl.STREAM_DRAW); gl.vertexAttribPointer(0,3,gl.FLOAT,false,40,0); gl.drawArrays(gl.TRIANGLES,0,c.data.length/10); }
      gl.deleteBuffer(b);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER,null); gl.deleteFramebuffer(fb); gl.deleteRenderbuffer(rb);
    return {size,tex,m,ok,cx,cz};
  },
  /* تُبنى مرة لكل خريطة وحجم ثم تبقى محفوظة */
  get(size,x=0,z=0){ const s=World.smap; if(s&&s.size===size&&Math.hypot(x-s.cx,z-s.cz)<35) return s; if(s) gl.deleteTexture(s.tex); return World.smap=this.build(size,x,z); }
};

/* ظل حقيقي للمعدات على نفسها وعلى اليدين (متوسطة وعالية): خريطة عمق صغيرة تُرسم كل إطار */
const GearShadow={
  size:0, tex:null, fb:null, rb:null,
  init(size){ if(this.size===size) return this.ok; if(this.tex){ gl.deleteTexture(this.tex); gl.deleteFramebuffer(this.fb); gl.deleteRenderbuffer(this.rb); }
    this.size=size; this.tex=gl.createTexture(); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D,this.tex);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,size,size,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.NEAREST],[gl.TEXTURE_MAG_FILTER,gl.NEAREST],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D,k,v);
    this.fb=gl.createFramebuffer(); this.rb=gl.createRenderbuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER,this.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,this.tex,0);
    gl.bindRenderbuffer(gl.RENDERBUFFER,this.rb); gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,size,size); gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,this.rb);
    this.ok=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE; gl.bindFramebuffer(gl.FRAMEBUFFER,null); gl.bindTexture(gl.TEXTURE_2D,null); gl.activeTexture(gl.TEXTURE0); return this.ok; },
  /* list: [[mesh,model]]، c: مركز المنطقة، r: نصف قطرها */
  apply(list,c,r,S){
    if(!this.init(Settings.d.quality==='high'?1024:512)) return;
    SunMap.compile(); S=norm(S); const R=norm([S[2],0,-S[0]]), V=[S[1]*R[2]-S[2]*R[1],S[2]*R[0]-S[0]*R[2],S[0]*R[1]-S[1]*R[0]], d=a=>a[0]*c[0]+a[1]*c[1]+a[2]*c[2];
    const L=new Float32Array([R[0]/r,V[0]/r,-S[0]/r,0, R[1]/r,V[1]/r,-S[1]/r,0, R[2]/r,V[2]/r,-S[2]/r,0, -d(R)/r,-d(V)/r,d(S)/r,1]);
    const vp=gl.getParameter(gl.VIEWPORT), main=prog;
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D,null);
    gl.bindFramebuffer(gl.FRAMEBUFFER,this.fb); gl.viewport(0,0,this.size,this.size); gl.clearColor(1,1,1,1); gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.useProgram(SunMap.prog); for(const i of [1,2,3]) gl.disableVertexAttribArray(i); gl.enableVertexAttribArray(0);
    for(const [mesh,model] of list){ gl.bindBuffer(gl.ARRAY_BUFFER,mesh.b); gl.vertexAttribPointer(0,3,gl.FLOAT,false,40,0); gl.uniformMatrix4fv(SunMap.L,false,M.mul(L,model)); gl.drawArrays(gl.TRIANGLES,0,mesh.n); }
    gl.bindFramebuffer(gl.FRAMEBUFFER,null); gl.viewport(vp[0],vp[1],vp[2],vp[3]);
    gl.useProgram(main); for(const a of Object.values(A)) gl.enableVertexAttribArray(a);
    gl.bindTexture(gl.TEXTURE_2D,this.tex); gl.activeTexture(gl.TEXTURE0);
    gl.uniformMatrix4fv(U.uL,false,L); gl.uniform1f(U.uTexel,1/this.size); gl.uniform1f(U.uNB,r*0.008); gl.uniform1f(U.uSmapOn,1);
  }
};
