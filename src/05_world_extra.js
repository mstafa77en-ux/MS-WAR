/* ===================== إضافات العالم: خامات، ظلال، تنقّل ===================== */
const Textures={
  byMat:{},
  make(draw,scale){
    const c=document.createElement('canvas'); c.width=c.height=256; const x=c.getContext('2d'); x.fillStyle='#dcdcdc'; x.fillRect(0,0,256,256); draw(x);
    const t=gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D,t); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,c);
    gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    return {t,s:scale};
  },
  /* وضوح الخامات عند النظر بزاوية مائلة (متوسطة وعالية) */
  sharpen(n){ const e=gl.getExtension('EXT_texture_filter_anisotropic'); if(!e) return; const max=gl.getParameter(e.MAX_TEXTURE_MAX_ANISOTROPY_EXT);
    for(const m of Object.values(this.byMat)){ gl.bindTexture(gl.TEXTURE_2D,m.t); gl.texParameterf(gl.TEXTURE_2D,e.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(n,max)); } gl.bindTexture(gl.TEXTURE_2D,null); },
  build(){
    let seed=7; const R=()=>(seed=(seed*16807)%2147483647)/2147483647;
    const g=v=>{v=Math.max(0,Math.min(255,v|0)); return `rgb(${v},${v},${v})`;};
    const grain=(x,n,lo,hi,sz=2)=>{ for(let i=0;i<n;i++){ x.fillStyle=g(lo+R()*(hi-lo)); x.fillRect(R()*256,R()*256,1+R()*sz,1+R()*sz); } };
    const stains=(x,n,a)=>{ for(let i=0;i<n;i++){ const px=R()*256,py=R()*256,r=12+R()*40, gr=x.createRadialGradient(px,py,0,px,py,r); gr.addColorStop(0,`rgba(60,50,40,${a})`); gr.addColorStop(1,'rgba(60,50,40,0)'); x.fillStyle=gr; x.fillRect(px-r,py-r,r*2,r*2); } };
    const crack=(x,n)=>{ x.strokeStyle='rgba(50,50,50,.5)'; x.lineWidth=1; for(let i=0;i<n;i++){ let px=R()*256,py=R()*256; x.beginPath(); x.moveTo(px,py); for(let k=0;k<6;k++){ px+=R()*24-12; py+=R()*24-6; x.lineTo(px,py); } x.stroke(); } };
    const m=this.byMat;
    m[2]=this.make(x=>{ x.fillStyle=g(175); x.fillRect(0,0,256,256); for(let r=0;r<12;r++) for(let c=-1;c<6;c++){ const bx=c*51.2+(r%2)*25.6, by=r*21.33; const v=195+R()*55; x.fillStyle=g(v); x.fillRect(bx+2,by+2,48,18); x.fillStyle=g(v-45); x.fillRect(bx+2,by+17,48,3); } grain(x,1800,150,255); stains(x,8,.18); },0.4);
    m[3]=this.make(x=>{ grain(x,4200,170,250,3); stains(x,9,.13); },0.22);
    m[4]=this.make(x=>{ grain(x,2400,195,245); stains(x,7,.11); crack(x,4); x.fillStyle=g(160); x.fillRect(0,0,256,3); x.fillRect(0,0,3,256); },0.5);
    m[5]=this.make(x=>{ for(let i=0;i<8;i++){ x.fillStyle=g(195+R()*50); x.fillRect(0,i*32,256,31); x.fillStyle=g(120); x.fillRect(0,i*32+31,256,1); } x.strokeStyle='rgba(90,70,50,.35)'; for(let i=0;i<90;i++){ const y=R()*256; x.beginPath(); x.moveTo(0,y); x.bezierCurveTo(80,y+R()*8-4,170,y+R()*8-4,256,y); x.stroke(); } },0.9);
    m[6]=this.make(x=>{ for(let i=0;i<16;i++){ const gr=x.createLinearGradient(i*16,0,i*16+16,0); gr.addColorStop(0,g(160)); gr.addColorStop(.5,g(250)); gr.addColorStop(1,g(175)); x.fillStyle=gr; x.fillRect(i*16,0,16,256); } stains(x,4,.12); grain(x,350,160,235); },0.45);
    m[7]=this.make(x=>{ x.fillStyle=g(205); x.fillRect(0,0,256,256); grain(x,9000,130,255,1.5); stains(x,8,.2); crack(x,7); },0.25);
    m[10]=this.make(x=>{ x.fillStyle=g(190); x.fillRect(0,0,256,256); for(let i=0;i<2600;i++){ x.strokeStyle=g(130+R()*125); const px=R()*256,py=R()*256; x.beginPath(); x.moveTo(px,py); x.lineTo(px+R()*4-2,py-3-R()*5); x.stroke(); } stains(x,10,.18); },0.4);
  }
};
Object.assign(World,{
  /* تفاصيل تزيد واقعية المدينة: سيارات، براميل، حاويات قمامة، أزقة، محطات إسعاف */
  stations:[{x:-6,z:-6.5},{x:6,z:36}],
  spawns:{ red:[[-69,-3],[-69,0],[-69,3],[-66,-2],[-66,2],[-69,8],[-69,-8],[-72,4]], blue:[[69,-3],[69,0],[69,3],[66,-2],[66,2],[69,8],[69,-8],[72,-4]] },
  decor(g,solid,flat){
    const car=(x,z,c,alongX=true)=>{
      const w=alongX?3.8:1.8, d=alongX?1.8:3.8;
      solid(x,0.32,z,w,0.62,d,c,0); g.box(x,0.94+0.28,z,alongX?2:1.6,0.56,alongX?1.6:2,[0.16,0.24,0.32]); g.box(x,1.55,z,alongX?1.8:1.62,0.1,alongX?1.62:1.8,c);
      this.colliders.push({min:[x-w/2,0,z-d/2],max:[x+w/2,1.55,z+d/2]}); this.boxes.push([x,0,z,w,1.3,d]);
      for(const a of [-1.2,1.2]) for(const b of [-0.88,0.88]){ const px=alongX?x+a:x+b, pz=alongX?z+b:z+a; g.cyl(px,0.34,pz,0.34,0.24,[0.08,0.08,0.09],0,alongX?'z':'y'); if(!alongX) g.box(px,0.34,pz,0.26,0.6,0.6,[0.08,0.08,0.09]); }
      for(const s of [-0.55,0.55]){ const fx=alongX?x+w/2+0.01:x+s, fz=alongX?z+s:z+d/2+0.01; g.box(fx,0.68,fz,alongX?0.04:0.36,0.16,alongX?0.36:0.04,[1,0.94,0.7],1);
        const bx=alongX?x-w/2-0.01:x+s, bz=alongX?z+s:z-d/2-0.01; g.box(bx,0.68,bz,alongX?0.04:0.36,0.14,alongX?0.36:0.04,[1,0.15,0.1],1); }
    };
    car(-18,-9,[0.72,0.12,0.1]); car(17,9,[0.1,0.28,0.62]); car(-2.6,-24,[0.85,0.85,0.83],false); car(2.6,34,[0.9,0.65,0.1],false); car(29,-7,[0.2,0.2,0.22]);
    for(const [x,z] of [[-14,-36],[-13,-36.9],[21,-20],[27,-42],[-45,28],[13,27],[-33,16],[33,-24]]){ solid(x,0,z,0.8,0.02,0.8,[0.2,0.2,0.2]); g.cyl(x,0.6,z,0.42,1.2,[0.25,0.42,0.38],6,'y',12); g.cyl(x,0.35,z,0.44,0.06,[0.15,0.15,0.16],0,'y',12); g.cyl(x,0.9,z,0.44,0.06,[0.15,0.15,0.16],0,'y',12);
      this.colliders.push({min:[x-0.4,0,z-0.4],max:[x+0.4,1.2,z+0.4]}); }
    for(const [x,z] of [[22.5,-9.6],[-30,-42],[45,-24]]){ solid(x,0,z,2.2,1.3,1.1,[0.2,0.4,0.25],6); g.box(x,1.36,z,2.3,0.12,1.2,[0.12,0.22,0.15]); }
    /* أزقة شمالية: جدران تصنع ممرات بين أجزاء المدينة */
    solid(-12,0,-23,0.6,3.4,12,[0.66,0.5,0.42],2); solid(-13,0,-44,0.6,3.4,7,[0.66,0.5,0.42],2); solid(-26,0,-41.5,12,3,0.6,[0.66,0.5,0.42],2);
    solid(44,0,-18,0.6,3,9,[0.6,0.58,0.55],4); solid(-44,0,24,7,2.6,0.6,[0.66,0.5,0.42],2); solid(-30,0,22,0.6,2.6,7,[0.66,0.5,0.42],2);
    /* خطوط عبور المشاة وأغطية المجاري */
    for(const s of [-1,1]) for(let i=-3;i<=3;i+=1.2){ flat(s*7,i,2,0.55,[0.85,0.85,0.82],0.032,0); flat(i,s*7,0.55,2,[0.85,0.85,0.82],0.032,0); }
    for(const [x,z] of [[-20,1.5],[12,-1.8],[1.8,18],[-1.5,-38]]) g.cyl(x,0.02,z,0.55,0.03,[0.3,0.3,0.32],6,'y',14);
    /* منطقتا البداية */
    for(const [sx,c] of [[-69,[0.85,0.16,0.14]],[69,[0.14,0.4,0.95]]]){
      for(const [dx,dz,w,d] of [[0,-4.6,8,0.3],[0,4.6,8,0.3],[-4,0,0.3,9.5],[4,0,0.3,9.5]]) flat(sx+dx,dz,w,d,c,0.04,1);
      const bx=sx+Math.sign(sx)*5; g.box(bx,7,0,0.12,2.6,3.2,c); g.box(bx-Math.sign(sx)*0.08,2.9,0,0.04,1,1,[1,1,1],1,false);
    }
    for(const s of this.stations){ solid(s.x,0,s.z,0.9,0.8,0.6,[0.9,0.92,0.94]); g.box(s.x,0.82,s.z,0.5,0.04,0.16,[0.1,0.9,0.4],1); g.box(s.x,0.82,s.z,0.16,0.045,0.5,[0.1,0.9,0.4],1); }
  },
  /* ظلال ناعمة: تُرسم مرة واحدة على خريطة ضوء من الأعلى ثم تُموَّه */
  lightmap:null,
  buildShadows(){
    const N=1024, H=this.HALF, k=N/(2*H), out=document.createElement('canvas'); out.width=out.height=N; const o=out.getContext('2d'), sun=this.sun;
    /* نرسم الأشكال أولاً ثم نموّه الطبقة كلها مرة واحدة: أسرع بكثير على الخرائط الكبيرة */
    const c=document.createElement('canvas'); c.width=c.height=N; const x=c.getContext('2d');
    const stamp=blur=>{ if('filter' in o) o.filter=`blur(${blur}px)`; o.drawImage(c,0,0); o.filter='none'; x.clearRect(0,0,N,N); };
    o.fillStyle='#000'; o.fillRect(0,0,N,N); o.globalCompositeOperation='lighten'; x.globalCompositeOperation='lighten';
    const P=(px,pz)=>[(px+H)*k,(pz+H)*k];
    x.fillStyle='rgb(200,200,200)';
    for(const [bx,y,bz,sx,sy,sz] of this.boxes){
      const top=y+sy; if(top<0.2||y>3) continue;
      const pts=[]; for(const h of [y,top]) for(const a of [-1,1]) for(const b of [-1,1]) pts.push([bx+a*sx/2-sun[0]/sun[1]*h, bz+b*sz/2-sun[2]/sun[1]*h]);
      pts.sort((p,q)=>p[0]-q[0]||p[1]-q[1]);
      const cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);
      const half=l=>{ const h=[]; for(const p of l){ while(h.length>1&&cr(h[h.length-2],h[h.length-1],p)<=0) h.pop(); h.push(p); } h.pop(); return h; };
      const hull=half(pts).concat(half(pts.slice().reverse()));
      x.beginPath(); hull.forEach((p,i)=>{ const q=P(...p); i?x.lineTo(...q):x.moveTo(...q); }); x.fill();
    }
    stamp(5);
    /* عتمة التلامس حول قواعد المباني */
    x.fillStyle='rgb(150,150,150)';
    for(const [bx,y,bz,sx,sy,sz] of this.boxes) if(y<0.5&&y+sy>0.5){ const [a,b]=P(bx-sx/2-0.45,bz-sz/2-0.45); x.fillRect(a,b,(sx+0.9)*k,(sz+0.9)*k); }
    stamp(this.view?3:9);
    const t=this.lightmap=gl.createTexture(); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D,t);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,out); gl.generateMipmap(gl.TEXTURE_2D); gl.activeTexture(gl.TEXTURE0);
  },
  sun:norm([0.55,0.62,0.5]),
  /* شبكة تنقّل للبوتات (خلية لكل متر) مع بحث A* */
  nav:null,
  buildNav(){
    const cs=this.ncs, H=this.NH, n=this.navN=Math.round(2*H/cs), a=new Uint8Array(n*n), y0=this.name==='desert'?0.1:0.45;
    for(let j=0;j<n;j++) for(let i=0;i<n;i++){ const x=(i+0.5)*cs-H, z=(j+0.5)*cs-H; a[j*n+i]=this.hitsBox(x-0.42,y0,z-0.42,x+0.42,1.7,z+0.42)?1:0; }
    this.nav=a;
  },
  cell(x,z){ const cs=this.ncs, H=this.NH, n=Math.round(2*H/cs); return clamp(Math.floor((z+H)/cs),0,n-1)*n+clamp(Math.floor((x+H)/cs),0,n-1); },
  path(x0,z0,x1,z1){
    const cs=this.ncs, H=this.NH, n=Math.round(2*H/cs);
    return this.astar(this.nav,n,this.cell(x0,z0),this.cell(x1,z1)).map(c=>[(c%n+0.5)*cs-H,(((c/n)|0)+0.5)*cs-H]);
  },
  /* A* على أي شبكة مربعة؛ يعيد أرقام الخلايا من بعد البداية إلى الهدف */
  astar(a,n,s,t){
    if(a[t]){ for(let r=1;r<6&&a[t];r++) for(const d of [-r,r,-r*n,r*n]) if(a[t+d]===0){ t=t+d; break; } if(a[t]) return []; }
    const G=new Float32Array(n*n).fill(1e9), from=new Int32Array(n*n).fill(-1), done=new Uint8Array(n*n), heap=[];
    const push=(c,f)=>{ heap.push([f,c]); let i=heap.length-1; while(i>0){ const p=(i-1)>>1; if(heap[p][0]<=f) break; [heap[i],heap[p]]=[heap[p],heap[i]]; i=p; } };
    const pop=()=>{ const top=heap[0], last=heap.pop(); if(heap.length){ heap[0]=last; let i=0; for(;;){ let l=i*2+1; if(l>=heap.length) break; if(l+1<heap.length&&heap[l+1][0]<heap[l][0]) l++; if(heap[l][0]>=heap[i][0]) break; [heap[i],heap[l]]=[heap[l],heap[i]]; i=l; } } return top[1]; };
    G[s]=0; push(s,0); const tx=t%n, tz=(t/n)|0;
    while(heap.length){
      const c=pop(); if(c===t) break; if(done[c]) continue; done[c]=1; const cx=c%n, cz=(c/n)|0;
      for(let dz=-1;dz<=1;dz++) for(let dx=-1;dx<=1;dx++){
        if(!dx&&!dz) continue; const nx=cx+dx, nz=cz+dz; if(nx<0||nz<0||nx>=n||nz>=n) continue; const k=nz*n+nx;
        if(a[k]||done[k]||(dx&&dz&&(a[cz*n+nx]||a[nz*n+cx]))) continue;
        const g=G[c]+(dx&&dz?1.414:1); if(g<G[k]){ G[k]=g; from[k]=c; push(k,g+Math.hypot(tx-nx,tz-nz)); }
      }
    }
    if(from[t]<0) return [];
    const out=[]; for(let c=t;c!==s&&c>=0;c=from[c]) out.push(c);
    return out.reverse();
  }
});
