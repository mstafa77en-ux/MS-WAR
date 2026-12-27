/* ===================== الأحياء الجديدة: الطريق الدائري، المطار، المواقف، الساحات ===================== */
Object.assign(World,{
  RING:56,
  districts(g,gd,solid,flat,building,crate,barrier){
    const R=this.RING, road=[0.34,0.35,0.38], walk=[0.72,0.7,0.66], paint=[0.9,0.9,0.85];
    /* طريق دائري واسع للدبابات مع أرصفة */
    for(let i=-R+4.5;i<R-4.5-0.1;i+=(2*R-9)/8){ const L=(2*R-9)/8, c=i+L/2;
      for(const s of [-1,1]){ flat(c,s*R,L,9,road,0.016,7); flat(s*R,c,9,L,road,0.016,7);
        flat(c,s*(R-5.2),L,1.4,walk,0.022,4); flat(c,s*(R+5.2),L,1.4,walk,0.022,4); flat(s*(R-5.2),c,1.4,L,walk,0.022,4); flat(s*(R+5.2),c,1.4,L,walk,0.022,4); } }
    for(const a of [-R,R]) for(const b of [-R,R]) flat(a,b,9,9,road,0.017,7);
    for(let i=-R+8;i<R-6;i+=7) for(const s of [-1,1]){ flat(i,s*R,3,0.2,[0.95,0.82,0.3],0.031,0); flat(s*R,i,0.2,3,[0.95,0.82,0.3],0.031,0); }
    for(let i=-3.6;i<=3.6;i+=1.2) for(const s of [-1,1]) for(const h of [-6.5,6.5]){ flat(s*R+i,h,0.6,2.2,paint,0.033,0); }
    /* المطار (شمالاً): مدرج ومواقف طائرات وحظائر وبرج مراقبة */
    for(let x=-60;x<60;x+=15) flat(x+7.5,-66.5,15,8,[0.28,0.29,0.31],0.018,7);
    for(let x=-56;x<=56;x+=8) flat(x,-66.5,4,0.3,paint,0.032,0);
    for(const x of [-59,59]) for(let z=-2.8;z<=2.8;z+=1.4) flat(x,-66.5+z,2.4,0.6,paint,0.032,0);
    for(let x=-58;x<=58;x+=6) for(const z of [-70.8,-62.2]) gd.ball(x,0.12,z,0.14,0.14,0.14,[1,0.8,0.3],1,6);
    for(const x of [-40,0,26]){ /* حظيرة مفتوحة الواجهة */
      solid(x-7,0,-76,0.5,4.6,7,[0.6,0.64,0.68],6); solid(x+7,0,-76,0.5,4.6,7,[0.6,0.64,0.68],6); solid(x,0,-79.6,14.5,4.6,0.5,[0.55,0.58,0.62],6);
      for(let i=0;i<6;i++){ const a=-7+i*14/6, b=-7+(i+1)*14/6, y=u=>4.6+Math.cos(u/7*1.5708)*2.2;
        g.quad([[x+a,y(a),-72.4],[x+b,y(b),-72.4],[x+b,y(b),-79.8],[x+a,y(a),-79.8]],[0.62,0.66,0.72],6); }
      gd.box(x,4.75,-72.45,14.4,0.3,0.2,[0.9,0.7,0.2],8); for(const k of [-4,4]) gd.box(x+k,4.4,-76,0.2,0.1,6,[1,0.95,0.8],1); }
    solid(48,0,-75,3.4,11,3.4,[0.8,0.8,0.76],4); g.box(48,12.1,-75,5.4,2.2,5.4,[0.2,0.36,0.46],9); g.box(48,13.4,-75,5.8,0.35,5.8,[0.45,0.47,0.5],8);
    gd.cyl(48,15,-75,0.09,3,[0.7,0.72,0.75],8,'y',6); gd.ball(48,16.6,-75,0.2,0.2,0.2,[1,0.2,0.15],1,6);
    for(const x of [-52,-22,14]){ solid(x,0,-75,2.6,1.5,1.6,[0.85,0.65,0.15],6); gd.box(x,1.75,-75,1.4,0.5,1.2,[0.2,0.3,0.38],9); }
    /* مواقف السيارات (جنوب غرب) */
    const car=(x,z,c)=>{ solid(x,0.3,z,1.8,0.62,3.8,c,8); this.colliders.push({min:[x-0.9,0,z-1.9],max:[x+0.9,1.55,z+1.9]});
      g.prism([[-1.1,0.92],[-0.55,1.52],[0.75,1.52],[1.25,0.92]].map(p=>[z+p[0],p[1]]),x-0.82,x+0.82,c,8,null,0.08);
      gd.prism([[-1.0,0.98],[-0.54,1.45],[0.72,1.45],[1.13,0.98]].map(p=>[z+p[0],p[1]]),x-0.85,x+0.85,[0.18,0.28,0.36],9);
      for(const a of [-0.9,0.9]) for(const b of [-1.25,1.25]){ g.cyl(x+a,0.36,z+b,0.36,0.26,[0.07,0.07,0.08],0,'x',10); gd.cyl(x+a*1.02,0.36,z+b,0.17,0.27,[0.7,0.72,0.75],8,'x',8); }
      for(const s of [-0.55,0.55]){ gd.box(x+s,0.68,z-1.91,0.36,0.15,0.04,[1,0.94,0.7],1); gd.box(x+s,0.68,z+1.91,0.36,0.13,0.04,[1,0.15,0.1],1); } };
    flat(-33,70,40,16,[0.32,0.33,0.36],0.017,7);
    const cols=[[0.7,0.1,0.08],[0.1,0.25,0.55],[0.82,0.82,0.8],[0.12,0.12,0.14],[0.85,0.6,0.08],[0.2,0.45,0.3]];
    let n=0; for(let x=-50;x<=-16;x+=3.4){ flat(x-1.7,70,0.15,13,paint,0.032,0); if(n%3!==1) car(x,66+(n%2)*8,cols[n%6]); n++; }
    /* ساحة النافورة والحديقة (جنوباً) */
    flat(10,70,30,16,[0.7,0.66,0.6],0.019,4); flat(34,70,14,16,[0.34,0.5,0.24],0.02,10);
    solid(10,0,70,5,0.55,5,[0.75,0.73,0.68],4); g.box(10,0.6,70,4.2,0.02,4.2,[0.15,0.4,0.55],9); solid(10,0.55,70,0.8,1.8,0.8,[0.75,0.73,0.68],4);
    gd.lathe(10,0,70,[[2.3,0.4],[2.55,1.3],[2.65,1.35]],[0.75,0.73,0.68],4,12,1,1,'y'); gd.ball(10,3,70,0.25,0.55,0.25,[0.6,0.85,1],1);
    const tree=(x,z)=>{ solid(x,0,z,0.45,2,0.45,[0.4,0.27,0.17],5); g.ball(x,2.9,z,1.35,1.1,1.35,[0.24,0.46,0.22],10,8); gd.ball(x+0.6,3.6,z+0.2,0.9,0.8,0.9,[0.32,0.56,0.26],10,8); gd.ball(x-0.5,3.5,z-0.4,0.8,0.75,0.8,[0.3,0.52,0.24],10,8); };
    for(const [x,z] of [[29,65],[39,65],[29,75],[39,75],[-4,64],[24,76],[-4,76],[-74,72],[74,72],[-74,-72],[72,-52],[-72,-52]]) tree(x,z);
    for(const [x,z] of [[4,64],[16,64],[4,76],[16,76]]){ solid(x,0,z,2.2,0.5,0.6,[0.55,0.36,0.2],5); gd.box(x,0.85,z+0.28,2.2,0.4,0.08,[0.55,0.36,0.2],5); }
    for(const [x,c] of [[44,[0.75,0.18,0.14]],[50,[0.14,0.35,0.7]]]){ solid(x,0,68,3,1,1.4,[0.55,0.4,0.25],5); for(const k of [-1.4,1.4]) gd.cyl(x+k,1.4,68,0.06,2.8,[0.3,0.3,0.32],8,'y',6); g.prism([[66.8,2.7],[68,3.3],[69.2,2.7]],x-1.7,x+1.7,c,6); }
    /* حيّا الشرق والغرب: مبانٍ تصنع أزقة بين الطريق الدائري والسور */
    const pal=[[0.82,0.62,0.44],[0.6,0.66,0.7],[0.74,0.48,0.4],[0.78,0.74,0.64],[0.62,0.68,0.54]];
    let k=0; for(const s of [-1,1]) for(const z of [-44,-30,-17,18,31,45]){ building(s*69,z,11,9+(k%2),6+(k*3)%7,pal[k%5]); k++; }
    for(const s of [-1,1]){ for(const [z,w] of [[-12,true],[12,true]]) barrier(s*64,z,w);
      for(const z of [-37,-23.5,24.5,38]){ solid(s*77,0,z,1.6,1.2,1,[0.2,0.4,0.25],6); crate(s*62.8,z,1); } }
    /* كتل إضافية عند الزوايا */
    for(const [x,z] of [[-69,-69],[69,66],[-66,62]]){ crate(x,z,1.2); crate(x+1.25,z,1.2); crate(x+0.5,z,1.1,1.2); }
    /* مدينة بعيدة خلف السور: طبقات تختفي بالضباب */
    for(let i=0;i<84;i++){ const a=i/84*6.283, r=this.HALF*1.45+(i*29%7)*14, h=12+(i*13%29), x=Math.cos(a)*r, z=Math.sin(a)*r, w=7+(i%4)*2;
      const c=[0.4+(i%3)*0.07,0.43+(i%3)*0.05,0.52]; g.box(x,h/2,z,w,h,w,c,4); if(i%3===0) g.box(x,h+1.5,z,w*0.6,3,w*0.6,c,4);
      for(let y=3;y<h-1;y+=4) gd.box(x,y,z,w+0.1,1.2,w+0.1,[0.25,0.33,0.45],9); }
    flat(0,0,1800,1800,[0.36,0.37,0.36],-0.05,3);
    /* الأرض المفتوحة حول المدينة: طريق خارجي، ساحات قتال للدبابات، ومدارج للطائرات */
    const dirt=[0.52,0.45,0.32];
    for(let i=-105;i<105;i+=15) for(const s of [-1,1]){ flat(i+7.5,s*105,15,10,road,0.014,7); flat(s*105,i+7.5,10,15,road,0.014,7); }
    for(const s of [-1,1]){ for(const [x0,x1] of [[60,78],[78,90],[90,100]]) flat(s*(x0+x1)/2,0,x1-x0,9,road,0.015,7);
      for(let z=-48;z<48;z+=16) flat(s*118,z+8,13,16,[0.28,0.29,0.31],0.016,7); for(let z=-44;z<=44;z+=8) flat(s*118,z,0.3,4,paint,0.034,0);
      flat(0,s*92,90,14,dirt,0.011,3); flat(0,s*119,150,14,[0.34,0.46,0.24],0.012,10); }
    for(const [x,z] of [[-30,90],[5,96],[34,88],[-45,-92],[0,-90],[42,-95],[-92,70],[92,-70],[-96,-66],[96,66],[-60,93],[62,-93]]){
      solid(x,0,z,5,1.5,1.6,[0.66,0.57,0.4],3); gd.box(x,1.62,z,4.4,0.26,1.2,[0.58,0.5,0.34],3); }
    for(const [x,z] of [[-88,-92],[88,92],[-92,88],[90,-90]]) building(x,z,12,10,7,pal[(x>0?1:0)+(z>0?2:0)]);
    for(let i=-110;i<=110;i+=20) for(const s of [-1,1]){ tree(i,s*126); if(Math.abs(i)>50) tree(s*126,i); }
  },
  /* تقسيم العالم لقطع: الأساس يُرسم دائماً والتفاصيل تُحمَّل للقريبة فقط */
  finish(g,gd){
    const map=new Map();
    for(const [geo,det] of [[g,0],[gd,1]]){ const a=geo.a;
      for(let i=0;i<a.length;i+=30){
        const cx=(a[i]+a[i+10]+a[i+20])/3, cz=(a[i+2]+a[i+12]+a[i+22])/3, mat=a[i+9], m=Textures.byMat[mat]?mat:0; /* غير المزخرفة تُدمج بأمر رسم واحد */
        const far=Math.abs(cx)>this.HALF+4||Math.abs(cz)>this.HALF+4;
        const cs=80, key=(far?'f':Math.floor((cx+80)/cs)+','+Math.floor((cz+80)/cs))+':'+m+':'+det;
        let c=map.get(key); if(!c){ c={data:[],m,det,far,min:[1e9,1e9,1e9],max:[-1e9,-1e9,-1e9],mesh:null}; map.set(key,c); }
        for(let j=0;j<30;j++){ const v=a[i+j]; c.data.push(v); const axis=j%10; if(axis<3){ if(v<c.min[axis]) c.min[axis]=v; if(v>c.max[axis]) c.max[axis]=v; } }
      } }
    this.chunks=[...map.values()]; for(const c of this.chunks) c.data=new Float32Array(c.data);
    this.buildGrid(); this.buildShadows(); this.buildNav();
  },
  loaded:0,
  render(vp,cam,detailDist,far=1){
    const planes=[]; for(const [r,s] of [[0,1],[0,-1],[1,1],[1,-1],[2,1]]) planes.push([0,1,2,3].map(i=>vp[i*4+3]+s*vp[i*4+r]));
    let loaded=0;
    for(const c of this.chunks){
      const dx=Math.max(c.min[0]-cam.x,0,cam.x-c.max[0]), dz=Math.max(c.min[2]-cam.z,0,cam.z-c.max[2]), d=Math.hypot(dx,dz);
      if(!c.far&&d>this.view*far) continue; /* الخرائط الواسعة: لا يُرسم ما يختفي في الغبار */
      if(c.det){ const lim=c.far?detailDist*3:detailDist;
        if(d>lim){ if(c.mesh&&d>lim+25){ gl.deleteBuffer(c.mesh.b); c.mesh=null; } continue; } }
      if(planes.some(p=>p[0]*(p[0]>0?c.max[0]:c.min[0])+p[1]*(p[1]>0?c.max[1]:c.min[1])+p[2]*(p[2]>0?c.max[2]:c.min[2])+p[3]<0)) continue;
      if(!c.mesh){ const b=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,b); gl.bufferData(gl.ARRAY_BUFFER,c.data,gl.STATIC_DRAW); c.mesh={b,n:c.data.length/10,tex:Textures.byMat[c.m]||null}; }
      draw(c.mesh); if(c.det) loaded++;
    }
    this.loaded=loaded;
  },
  /* نوع الأرض تحت القدم (لأصوات الخطوات) */
  surface(x,y,z){
    if(this.name==='desert') return y>0.25?'concrete':'gravel';
    if(this.name==='snow') return y>this.height(x,z)+0.25?'wood':'gravel';
    if(y>0.25){ if(x>16&&x<37&&z>26&&z<38) return x<23?'metal':'concrete'; return 'wood'; }
    if(x>-45&&x<-19&&z>-36&&z<-10) return 'metal';
    let m=3, best=-1; for(const [a,b,c,d,h,t] of this.surfaces) if(x>=a&&x<=b&&z>=c&&z<=d&&h>best){ best=h; m=t; }
    return {7:'asphalt',4:'concrete',10:'grass'}[m]||'gravel';
  }
});
