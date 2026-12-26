/* ===================== 2. الرياضيات ===================== */
const M = {
  id(){ return new Float32Array([1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]); },
  mul(a,b){ const o=new Float32Array(16); for(let c=0;c<4;c++)for(let r=0;r<4;r++){ let s=0; for(let k=0;k<4;k++) s+=a[k*4+r]*b[c*4+k]; o[c*4+r]=s; } return o; },
  t(x,y,z){ const m=M.id(); m[12]=x; m[13]=y; m[14]=z; return m; },
  s(x,y,z){ const m=M.id(); m[0]=x; m[5]=y; m[10]=z; return m; },
  rx(a){ const m=M.id(),c=Math.cos(a),s=Math.sin(a); m[5]=c; m[6]=s; m[9]=-s; m[10]=c; return m; },
  ry(a){ const m=M.id(),c=Math.cos(a),s=Math.sin(a); m[0]=c; m[2]=-s; m[8]=s; m[10]=c; return m; },
  rz(a){ const m=M.id(),c=Math.cos(a),s=Math.sin(a); m[0]=c; m[1]=s; m[4]=-s; m[5]=c; return m; },
  chain(...l){ return l.reduce((a,b)=>M.mul(a,b)); },
  persp(fov,asp,n,f){ const t=1/Math.tan(fov/2),m=new Float32Array(16); m[0]=t/asp; m[5]=t; m[10]=(f+n)/(n-f); m[11]=-1; m[14]=2*f*n/(n-f); return m; }
};

