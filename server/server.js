/* سيرفر MS WAR: يقدّم صفحة اللعبة ويدير الغرف عبر WebSocket. بدون أي مكتبات خارجية. */
'use strict';
const http=require('http'), fs=require('fs'), path=require('path'), zlib=require('zlib'), crypto=require('crypto');
const PORT=process.env.PORT||8080;
const MAX_ROOMS=40, MAX_PLAYERS=8;

/* ---------- صفحة اللعبة ---------- */
const file=['index.html','../dist/index.html'].map(f=>path.join(__dirname,f)).find(f=>fs.existsSync(f));
const page=file?fs.readFileSync(file):Buffer.from('MS WAR server is running. index.html is missing.');
const gz=zlib.gzipSync(page);
const server=http.createServer((req,res)=>{
  if(req.url==='/health'){ res.writeHead(200,{'content-type':'text/plain'}); return res.end('ok '+rooms.size); }
  const zip=/\bgzip\b/.test(req.headers['accept-encoding']||'');
  res.writeHead(200,Object.assign({'content-type':'text/html; charset=utf-8','cache-control':'no-cache'},zip?{'content-encoding':'gzip'}:{}));
  res.end(zip?gz:page);
});

/* ---------- WebSocket ---------- */
function frame(op,data){
  const n=data.length, head=n<126?Buffer.from([0x80|op,n]):n<65536?Buffer.from([0x80|op,126,n>>8,n&255]):Buffer.from([0x80|op,127,0,0,0,0,(n>>>24)&255,(n>>>16)&255,(n>>>8)&255,n&255]);
  return Buffer.concat([head,data]);
}
server.on('upgrade',(req,sock)=>{
  const key=req.headers['sec-websocket-key'];
  if(!key||req.url.split('?')[0]!=='/ws') return sock.destroy();
  sock.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: '+crypto.createHash('sha1').update(key+'258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64')+'\r\n\r\n');
  sock.setNoDelay(true);
  const c={sock,room:null,p:null,seen:Date.now(),msgs:0,window:Date.now(),
    send(o){ if(!sock.destroyed&&sock.writableLength<262144) sock.write(frame(1,Buffer.from(JSON.stringify(o)))); }};
  clients.add(c);
  let buf=Buffer.alloc(0), parts=[];
  const bye=()=>{ if(!clients.delete(c)) return; leave(c); sock.destroy(); };
  sock.on('data',d=>{
    buf=Buffer.concat([buf,d]); if(buf.length>65536) return bye();
    for(;;){
      if(buf.length<2) return;
      const fin=buf[0]&0x80, op=buf[0]&15, masked=buf[1]&0x80; let n=buf[1]&127, off=2;
      if(n===126){ if(buf.length<4) return; n=buf.readUInt16BE(2); off=4; } else if(n===127) return bye();
      if(!masked||n>8192) return bye();
      if(buf.length<off+4+n) return;
      const mask=buf.subarray(off,off+4), data=Buffer.from(buf.subarray(off+4,off+4+n));
      for(let i=0;i<n;i++) data[i]^=mask[i&3];
      buf=buf.subarray(off+4+n); c.seen=Date.now();
      if(op===8) return bye();
      if(op===9){ sock.write(frame(10,data)); continue; }
      if(op===10) continue;
      parts.push(data); if(parts.length>4) return bye();
      if(!fin) continue;
      const text=Buffer.concat(parts).toString(); parts=[];
      const now=Date.now(); if(now-c.window>1000){ c.window=now; c.msgs=0; } if(++c.msgs>300) return bye();
      try{ onMessage(c,JSON.parse(text)); }catch(e){ console.error('bad message',e.message); }
    }
  });
  sock.on('close',bye); sock.on('error',bye); sock.on('end',bye);
});
const clients=new Set();
setInterval(()=>{ const now=Date.now(); for(const c of clients) if(now-c.seen>60000){ clients.delete(c); leave(c); c.sock.destroy(); } },10000);

/* ---------- قواعد اللعبة (القيم مطابقة لملفات اللعبة) ---------- */
const WPN={ ak:[24,4,0.1,1], shotgun:[14,1.5,0.9,8], rpg:[130,420,1,1], at4:[150,500,1.2,1], grenade:[140,220,1.1,1], minigun:[13,3,0.055,1], vmg:[16,5,0.11,1], vrocket:[130,340,1.6,1] };
const SPAWNS={ red:[[-69,-3],[-69,0],[-69,3],[-66,-2],[-66,2],[-69,8],[-69,-8],[-72,4]], blue:[[69,-3],[69,0],[69,3],[66,-2],[66,2],[69,8],[69,-8],[72,-4]] };
/* المركبات بنفس ترتيب اللعبة: 0-2 دبابات حمراء، 3-5 دبابات زرقاء، 6-8 طائرات حمراء، 9-11 طائرات زرقاء */
/* 12-23: مخزن مربع الظهور (دبابات ثم طائرات، أحمر ثم أزرق) */
const newVehicles=()=>Array.from({length:24},(_,i)=>{ const stored=i>=12, kind=(stored?Math.floor((i-12)/3)%2===0:i<6)?'tank':'jet', team=(stored?i>=18:Math.floor(i/3)%2)?'blue':'red';
  return {i,kind,team,hp:kind==='tank'?1000:500,dead:false,stored,driver:null,pos:null}; });
const num=(v,lim)=>typeof v==='number'&&isFinite(v)?Math.max(-lim,Math.min(lim,v)):0;
const vec=(a,len,lim)=>Array.isArray(a)&&a.length>=len?a.slice(0,len).map(v=>num(v,lim)):null;

const rooms=new Map(); let nextId=1;
const LETTERS='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const newCode=()=>{ let c; do{ c=Array.from({length:4},()=>LETTERS[crypto.randomInt(LETTERS.length)]).join(''); }while(rooms.has(c)); return c; };
const cast=(r,m,except)=>{ for(const p of r.players.values()) if(p.c!==except) p.c.send(m); };
const info=r=>({code:r.code,host:r.host,started:r.started,limit:r.limit,minutes:r.minutes,players:[...r.players.values()].map(p=>({id:p.id,name:p.name,team:p.team}))});
const announce=r=>cast(r,{t:'room',room:info(r)});

function join(c,r,name){
  const count={red:0,blue:0}; for(const p of r.players.values()) count[p.team]++;
  const p={c,id:nextId++,name:String(name||'لاعب').slice(0,14),team:count.red<=count.blue?'red':'blue'};
  reset(p); if(r.started) p.alive=false, p.back=Date.now()+1000;
  r.players.set(p.id,p); c.room=r; c.p=p; if(!r.players.has(r.host)) r.host=p.id;
  c.send({t:'joined',id:p.id,room:info(r)}); announce(r);
  if(r.started) c.send({t:'start',room:info(r),time:(r.end-Date.now())/1000,limit:r.limit,spawn:spawnOf(p),vehicles:r.vehicles.map(v=>[v.hp,v.dead,v.driver,v.stored]),score:r.score});
}
function reset(p){ Object.assign(p,{hp:100,alive:true,kills:0,deaths:0,vk:0,bandages:3,veh:null,s:null,back:0,safe:Date.now()+2000,buckets:{}}); }
const spawnOf=p=>SPAWNS[p.team][crypto.randomInt(SPAWNS[p.team].length)];
function leaveVehicle(r,p){ if(p.veh===null) return; const v=r.vehicles[p.veh]; if(v) v.driver=null; cast(r,{t:'left',id:p.id,v:p.veh}); p.veh=null; }
function leave(c){
  const r=c.room, p=c.p; if(!r) return; c.room=c.p=null;
  leaveVehicle(r,p); r.players.delete(p.id);
  if(!r.players.size) return rooms.delete(r.code);
  if(r.host===p.id) r.host=r.players.keys().next().value;
  announce(r);
}
/* حد لمعدل الإصابات حسب سرعة كل سلاح */
function allow(p,w,target){
  const [, ,delay,pellets]=WPN[w], key=w+':'+target, now=Date.now(), cap=pellets*2;
  const b=p.buckets[key]||(p.buckets[key]={n:cap,t:now});
  b.n=Math.min(cap,b.n+(now-b.t)/1000*pellets/delay*1.4); b.t=now;
  if(b.n<1) return false; b.n--; return true;
}
function hurt(r,a,dmg,by,head){
  if(!a.alive||a.veh!==null||Date.now()<a.safe) return;
  a.hp=Math.max(0,a.hp-dmg); cast(r,{t:'hp',id:a.id,hp:Math.ceil(a.hp),by:by.id});
  if(a.hp>0) return;
  a.alive=false; a.deaths++; a.back=Date.now()+4000;
  if(by!==a){ by.kills++; r.score[by.team]++; }
  cast(r,{t:'kill',id:a.id,by:by.id,head});
}
function onMessage(c,m){
  if(!m||typeof m.t!=='string') return;
  if(m.t==='ping') return;
  if(m.t==='create'){
    leave(c); if(rooms.size>=MAX_ROOMS) return c.send({t:'err',code:'full_room'});
    const r={code:newCode(),players:new Map(),host:0,started:false,limit:[15,25,40].includes(m.limit)?m.limit:15,minutes:[3,5,8].includes(m.minutes)?m.minutes:5,vehicles:newVehicles(),score:{red:0,blue:0},end:0};
    rooms.set(r.code,r); return join(c,r,m.name);
  }
  if(m.t==='join'){
    leave(c); const r=rooms.get(String(m.code||'').toUpperCase().trim());
    if(!r) return c.send({t:'err',code:'badCode'});
    if(r.players.size>=MAX_PLAYERS) return c.send({t:'err',code:'full_room'});
    return join(c,r,m.name);
  }
  const r=c.room, p=c.p; if(!r) return;
  switch(m.t){
    case 'leave': leave(c); break;
    case 'team': if(!r.started&&(m.team==='red'||m.team==='blue')){ p.team=m.team; announce(r); } break;
    case 'start':
      if(r.host!==p.id||r.started) return;
      r.started=true; r.end=Date.now()+r.minutes*60000; r.score={red:0,blue:0}; r.vehicles=newVehicles();
      for(const q of r.players.values()){ reset(q); q.c.send({t:'start',room:info(r),time:r.minutes*60,limit:r.limit,spawn:spawnOf(q),score:r.score}); }
      break;
    case 'state': {
      if(!r.started) return; const s=m.s; if(!Array.isArray(s)) return;
      p.s=[num(s[0],140),num(s[1],100),num(s[2],140),num(s[3],1e4),num(s[4],2),String(s[5]).slice(0,10),['crouch','prone'].includes(s[6])?s[6]:'stand'];
      if(p.veh!==null&&m.v){ const v=r.vehicles[p.veh], d=vec(m.v,8,1e4); if(d&&!v.dead){ d[0]=num(d[0],215); d[2]=num(d[2],215); v.pos=d; } }
      break; }
    case 'shot': { if(!r.started||!p.alive||!WPN[m.w]) return; const o=vec(m.o,3,230), v=vec(m.v,3,250); if(o&&v) cast(r,{t:'shot',id:p.id,w:m.w,o,v,h:Number.isInteger(m.h)?m.h:-1,s:!!m.s},c); break; }
    case 'hit': {
      const a=r.players.get(m.to), w=WPN[m.w]; if(!r.started||!a||!w) return;
      if(a!==p&&a.team===p.team) return;
      if(!allow(p,m.w,'p'+a.id)) return;
      const k=Math.max(0,Math.min(1,num(m.k,1))); hurt(r,a,w[0]*k*(m.head&&w[3]===1?1.6:m.head?1.6:1),p,!!m.head); break; }
    case 'vhit': {
      const v=r.vehicles[m.v], w=WPN[m.w]; if(!r.started||!v||!w||v.dead||v.stored||v.team===p.team) return;
      if(!allow(p,m.w,'v'+v.i)) return;
      v.hp=Math.max(0,v.hp-w[1]*Math.max(0,Math.min(1,num(m.k,1)))); cast(r,{t:'vhp',v:v.i,hp:v.hp});
      if(v.hp<=0){ v.dead=true; p.vk++;
        const d=v.driver&&r.players.get(v.driver);
        cast(r,{t:'vdead',v:v.i,by:p.id});
        if(d){ d.veh=null; d.hp=Math.min(d.hp,35); d.safe=Date.now()+1500; cast(r,{t:'hp',id:d.id,hp:d.hp,by:p.id}); }
        v.driver=null; }
      break; }
    case 'board': {
      const v=r.vehicles[m.v]; if(!r.started||!v||!p.alive||p.veh!==null||v.dead||v.stored||v.driver||v.team!==p.team) return;
      v.driver=p.id; p.veh=v.i; cast(r,{t:'boarded',id:p.id,v:v.i}); break; }
    case 'vspawn': { if(!r.started||!p.alive||p.veh!==null) return;
      const v=r.vehicles.find(q=>q.stored&&q.team===p.team&&q.kind===m.kind); if(!v) return;
      v.stored=false; v.pos=null; cast(r,{t:'vspawned',id:p.id,v:v.i}); break; }
    case 'leaveVeh': leaveVehicle(r,p); break;
    case 'heal': if(r.started&&p.alive&&p.bandages>0&&p.hp<100){ p.bandages--; p.hp=100; c.send({t:'healed',hp:100,n:p.bandages}); cast(r,{t:'hp',id:p.id,hp:100,by:p.id},c); } break;
  }
}
/* لقطة 15 مرة في الثانية، وإعادة الإحياء، ونهاية المباراة */
setInterval(()=>{
  const now=Date.now();
  for(const r of rooms.values()){
    if(!r.started) continue;
    for(const p of r.players.values()) if(!p.alive&&p.back&&now>=p.back){ p.alive=true; p.hp=100; p.back=0; p.safe=now+2000; const s=spawnOf(p); p.s=null; cast(r,{t:'spawn',id:p.id,x:s[0],z:s[1]}); }
    const time=Math.max(0,(r.end-now)/1000);
    cast(r,{t:'snap',time,score:r.score,p:[...r.players.values()].filter(p=>p.s).map(p=>[p.id,...p.s]),v:r.vehicles.filter(v=>v.pos).map(v=>[v.i,...v.pos])});
    if(time<=0||r.score.red>=r.limit||r.score.blue>=r.limit){
      r.started=false; cast(r,{t:'end',score:r.score,players:[...r.players.values()].map(p=>({id:p.id,k:p.kills,d:p.deaths,vk:p.vk}))}); announce(r);
    }
  }
},66);
server.listen(PORT,()=>console.log('MS WAR server on port '+PORT));
