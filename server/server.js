/* سيرفر MS WAR: يقدّم صفحة اللعبة ويدير الغرف عبر WebSocket. بدون أي مكتبات خارجية. */
'use strict';
const http=require('http'), fs=require('fs'), path=require('path'), zlib=require('zlib'), crypto=require('crypto');
const PORT=process.env.PORT||8080;
const MAX_ROOMS=40, MAX_PLAYERS=20, TEAM=10;

/* ---------- حسابات اللاعبين: ملف على القرص (في Cloudflare تُحفظ داخل Durable Object) ---------- */
const DBF=process.env.DB_FILE||path.join(__dirname,'accounts.json');
const DB={ all:[], save(a){ if(!this.all.includes(a)) this.all.push(a); try{ fs.writeFileSync(DBF,JSON.stringify(this.all)); }catch(e){ console.error(e.message); } } };
try{ DB.all=JSON.parse(fs.readFileSync(DBF,'utf8')); }catch(_){}

/* ---------- صفحة اللعبة ---------- */
const file=['index.html','../dist/index.html'].map(f=>path.join(__dirname,f)).find(f=>fs.existsSync(f));
const page=file?fs.readFileSync(file):Buffer.from('MS WAR server is running. index.html is missing.');
const gz=zlib.gzipSync(page);
const server=http.createServer((req,res)=>{
  if(req.url==='/health'){ res.writeHead(200,{'content-type':'text/plain'}); return res.end('ok '+rooms.size); }
  if(req.url.split('?')[0]==='/version.json'){ let v='{}'; try{ v=fs.readFileSync(path.join(__dirname,'version.json')); }catch(_){} res.writeHead(200,{'content-type':'application/json','cache-control':'no-cache'}); return res.end(v); }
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
  const bye=()=>{ if(!clients.delete(c)) return; drop(c); sock.destroy(); };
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
      const now=Date.now(); if(now-c.window>1000){ c.window=now; c.msgs=0; } if(++c.msgs>600) return bye();
      try{ onMessage(c,JSON.parse(text)); }catch(e){ console.error('bad message',e.message); }
    }
  });
  sock.on('close',bye); sock.on('error',bye); sock.on('end',bye);
});
const clients=new Set();
setInterval(()=>{ const now=Date.now(); for(const c of clients) if(now-c.seen>60000){ clients.delete(c); drop(c); c.sock.destroy(); } },10000);

/* ---------- قواعد اللعبة (القيم مطابقة لملفات اللعبة) ---------- */
const WPN={ ak:[24,4,0.1,1], shotgun:[14,1.5,0.9,8], rpg:[130,420,1,1], at4:[150,500,1.2,1], grenade:[140,220,1.1,1], minigun:[13,3,0.055,1], sniper:[92,10,1.5,1], vmg:[16,5,0.11,1], vrocket:[130,340,1.6,1] };
/* مواقع البداية لكل خريطة */
const side=(x,zs)=>({red:zs.map(z=>[-x+(z%2)*2,z]),blue:zs.map(z=>[x+(z%2)*2,z])});
const CITY=[[-69,-3],[-69,0],[-69,3],[-66,-2],[-66,2],[-69,8],[-69,-8],[-72,4],[-72,-4],[-66,6]];
const SPAWNS={ city:{red:CITY,blue:CITY.map(([x,z])=>[-x,z])}, desert:side(170,[-6,-3,0,3,6,9,-9,12,-12,15]), snow:side(165,[-9,-6,-3,0,3,6,9,12,-12,15]) };
/* نسخة اللعبة المطلوبة للأونلاين (الخرائط الجديدة ما تعرفها النسخ القديمة) */
const MIN_V=9;
/* المركبات بنفس ترتيب اللعبة: 0-2 دبابات حمراء، 3-5 دبابات زرقاء، 6-8 طائرات حمراء، 9-11 طائرات زرقاء */
/* 12-23: مخزن مربع الظهور (دبابات ثم طائرات، أحمر ثم أزرق) */
const newVehicles=(tanks=6,jets=6)=>Array.from({length:24},(_,i)=>{ const pool=i>=12, kind=(pool?Math.floor((i-12)/3)%2===0:i<6)?'tank':'jet', team=(pool?i>=18:Math.floor(i/3)%2)?'blue':'red';
  const off=(pool?(i-12)%3+3:[1,2,0][i%3])>=(kind==='tank'?tanks:jets);
  return {i,kind,team,hp:kind==='tank'?1000:500,dead:off,off,stored:pool||off,driver:null,pos:null}; });
const stateOf=s=>[num(s[0],500),num(s[1],160),num(s[2],500),num(s[3],1e4),num(s[4],2),String(s[5]).slice(0,10),['crouch','prone'].includes(s[6])?s[6]:'stand'];
const num=(v,lim)=>typeof v==='number'&&isFinite(v)?Math.max(-lim,Math.min(lim,v)):0;
const vec=(a,len,lim)=>Array.isArray(a)&&a.length>=len?a.slice(0,len).map(v=>num(v,lim)):null;

const rooms=new Map(); let nextId=1;
const QUICK_WAIT=8000; /* مهلة انتظار لاعبين قبل أن تبدأ الغرفة العامة */
const LETTERS='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const newCode=()=>{ let c; do{ c=Array.from({length:4},()=>LETTERS[crypto.randomInt(LETTERS.length)]).join(''); }while(rooms.has(c)); return c; };
/* ---------- الحسابات: اسم فريد لكل لاعب، ورمز سري يحفظه جهازه ---------- */
const accounts=new Map(), tokens=new Map(), online=new Map();
for(const a of DB.all){ accounts.set(a.key,a); tokens.set(a.token,a); }
const clean=n=>String(n||'').normalize('NFKC').replace(/[\u064B-\u065F\u0670\u0640\u200B-\u200F\u202A-\u202E\u2066-\u2069]/g,'').replace(/\s+/g,' ').trim();
const keyOf=n=>clean(n).replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/ /g,'').toLowerCase();
const goodName=n=>/^[\p{L}\p{N} _.\-]{2,14}$/u.test(n)&&!keyOf(n).startsWith('بوت')&&keyOf(n)!=='لاعب'&&keyOf(n).length>=2;
function login(c,a){
  const old=online.get(a.key);
  if(old&&old!==c){ old.send({t:'err',code:'elsewhere'}); leave(old); old.acc=null; }
  c.acc=a; online.set(a.key,c);
  c.send({t:'account',name:a.name,token:a.token});
}
function friendList(c){
  c.send({t:'friends',list:c.acc.friends.map(k=>accounts.get(k)).filter(Boolean).map(a=>({name:a.name,online:online.has(a.key)}))});
}
function social(c,m){
  const me=c.acc;
  if(m.t==='friends') return friendList(c);
  const key=keyOf(m.name), other=accounts.get(key);
  if(m.t==='addFriend'){
    if(!other) return c.send({t:'note',code:'noUser'});
    if(other===me) return c.send({t:'note',code:'selfFriend'});
    if(!me.friends.includes(key)){ if(me.friends.length>=50) return c.send({t:'note',code:'friendsFull'}); me.friends.push(key); DB.save(me); }
    return friendList(c);
  }
  if(m.t==='delFriend'){ me.friends=me.friends.filter(k=>k!==key); DB.save(me); return friendList(c); }
  if(m.t==='invite'){
    if(!c.room||!other) return;
    const to=online.get(key); if(!to) return c.send({t:'note',code:'offline'});
    const now=Date.now(); c.invited=c.invited||{}; if(now-(c.invited[key]||0)<3000) return; c.invited[key]=now;
    to.send({t:'invite',from:me.name,code:c.room.code}); c.send({t:'note',code:'invited'});
  }
}
const cast=(r,m,except)=>{ for(const p of r.players.values()) if(p.c!==except) p.c.send(m); };
const everyone=r=>[...r.players.values(),...r.bots.values()];
const actor=(r,id)=>r.players.get(id)||r.bots.get(id);
const humans=(r,team,except)=>[...r.players.values()].filter(p=>p.team===team&&p!==except).length;
const info=r=>({code:r.code,host:r.host,started:r.started,limit:r.limit,minutes:r.minutes,map:r.map,size:r.size,tanks:r.tanks,jets:r.jets,public:r.public,players:everyone(r).map(p=>({id:p.id,name:p.name,team:p.team,bot:!!p.bot}))});
const announce=r=>cast(r,{t:'room',room:info(r)});
const BOTS=['صقر','ذيب','رعد','برق','نمر','شاهين','فهد','عقاب','ليث','سيف','نسر','غيث','أسد','حوت','ضبع','جمر','سهم','درع','نجم','بحر','فجر','جبل'];
/* البوتات تكمل كل فريق إلى حجم الغرفة */
function fill(r){
  for(const team of ['red','blue']){
    const mine=[...r.bots.values()].filter(b=>b.team===team), need=r.size-humans(r,team);
    while(mine.length>need) r.bots.delete(mine.pop().id);
    while(mine.length<need){
      const used=new Set([...r.bots.values()].map(b=>b.name)), name='بوت '+(BOTS.find(n=>!used.has('بوت '+n))||nextId);
      const b={bot:true,id:nextId++,name,team}; reset(b); b.alive=false; b.back=Date.now()+600; r.bots.set(b.id,b); mine.push(b);
    }
  }
}

function join(c,r){
  const red=humans(r,'red'), blue=humans(r,'blue');
  const p={c,id:nextId++,name:c.acc.name,team:(red<=blue&&red<r.size)||blue>=r.size?'red':'blue'};
  reset(p); if(r.started) p.alive=false, p.back=Date.now()+1000;
  r.players.set(p.id,p); c.room=r; c.p=p; if(!r.players.has(r.host)) r.host=p.id;
  if(r.started) fill(r);
  c.send({t:'joined',id:p.id,room:info(r)}); announce(r);
  if(r.started) c.send({t:'start',room:info(r),time:(r.end-Date.now())/1000,limit:r.limit,spawn:spawnOf(r,p),vehicles:r.vehicles.map(v=>[v.hp,v.dead,v.driver,v.stored]),score:r.score});
}
function reset(p){ Object.assign(p,{hp:100,alive:true,kills:0,deaths:0,vk:0,bandages:3,veh:null,s:null,back:0,safe:Date.now()+2000,buckets:{}}); }
const spawnOf=(r,p)=>{ const l=SPAWNS[r.map][p.team]; return l[crypto.randomInt(l.length)]; };
function makeRoom(m,isPublic){
  const pick=(v,list,d)=>list.includes(v)?v:d, int=(v,a,b,d)=>Number.isInteger(v)?Math.max(a,Math.min(b,v)):d;
  const r={code:newCode(),players:new Map(),bots:new Map(),host:0,started:false,public:isPublic,auto:0,
    map:pick(m.map,['city','desert','snow'],'city'), size:Math.round(int(m.players,2,TEAM*2,16)/2), tanks:int(m.tanks,0,6,6), jets:int(m.jets,0,6,6),
    limit:pick(m.limit,[15,25,40,60],25), minutes:pick(m.minutes,[3,5,8,12],5), score:{red:0,blue:0}, end:0, botSeen:0};
  r.vehicles=newVehicles(r.tanks,r.jets); rooms.set(r.code,r); return r;
}
function begin(r){
  r.started=true; r.auto=0; r.end=Date.now()+r.minutes*60000; r.score={red:0,blue:0}; r.vehicles=newVehicles(r.tanks,r.jets);
  r.bots.clear(); fill(r); r.botSeen=Date.now();
  for(const b of r.bots.values()){ b.alive=true; b.back=0; }
  for(const q of r.players.values()){ reset(q); q.c.send({t:'start',room:info(r),time:r.minutes*60,limit:r.limit,spawn:spawnOf(r,q),score:r.score}); }
}
function leaveVehicle(r,p){ if(p.veh===null) return; const v=r.vehicles[p.veh]; if(v) v.driver=null; cast(r,{t:'left',id:p.id,v:p.veh}); p.veh=null; }
function drop(c){ if(c.acc&&online.get(c.acc.key)===c) online.delete(c.acc.key); leave(c); }
function leave(c){
  const r=c.room, p=c.p; if(!r) return; c.room=c.p=null;
  leaveVehicle(r,p); r.players.delete(p.id);
  if(!r.players.size) return rooms.delete(r.code);
  if(r.host===p.id){ r.host=r.players.keys().next().value; r.botSeen=Date.now(); }
  if(r.started) fill(r);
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
  if(m.t==='register'){
    const name=clean(m.name);
    if(!goodName(name)) return c.send({t:'err',code:'badName'});
    if(accounts.has(keyOf(name))) return c.send({t:'err',code:'nameTaken'});
    if((c.made=(c.made||0)+1)>3||accounts.size>=20000) return c.send({t:'err',code:'tooMany'});
    let token; do{ token=Array.from({length:16},()=>LETTERS[crypto.randomInt(LETTERS.length)]).join(''); }while(tokens.has(token));
    const a={key:keyOf(name),name,token,friends:[]}; accounts.set(a.key,a); tokens.set(token,a); DB.save(a);
    leave(c); return login(c,a);
  }
  if(m.t==='auth'){
    const a=tokens.get(String(m.token||'').toUpperCase().replace(/[^A-Z0-9]/g,''));
    if(!a) return c.send({t:'err',code:'badAuth'});
    leave(c); return login(c,a);
  }
  if(['create','join','quick'].includes(m.t)&&(!c.acc||!(m.v>=MIN_V))) return c.send({t:'err',code:'لازم تنزّل النسخة الجديدة من اللعبة'});
  if(!c.acc) return;
  if(['friends','addFriend','delFriend','invite'].includes(m.t)) return social(c,m);
  if(m.t==='create'){
    leave(c); if(rooms.size>=MAX_ROOMS) return c.send({t:'err',code:'full_room'});
    return join(c,makeRoom(m,false));
  }
  if(m.t==='quick'){
    leave(c);
    /* أنسب غرفة عامة بيها مكان: نفس الخريطة، ثم نفس العدد، ثم الأكثر لاعبين */
    const fit=r=>(r.map===m.map?100:0)+(r.size*2===m.players?50:0)+r.players.size;
    let r=[...rooms.values()].filter(r=>r.public&&r.players.size<r.size*2).sort((a,b)=>fit(b)-fit(a))[0];
    if(!r){ if(rooms.size>=MAX_ROOMS) return c.send({t:'err',code:'full_room'}); r=makeRoom(m,true); }
    if(!r.started&&!r.auto) r.auto=Date.now()+QUICK_WAIT;
    return join(c,r);
  }
  if(m.t==='join'){
    const r=rooms.get(String(m.code||'').toUpperCase().trim());
    if(!r) return c.send({t:'err',code:'badCode'});
    if(c.room===r) return;
    if(r.players.size>=Math.min(MAX_PLAYERS,r.size*2)) return c.send({t:'err',code:'full_room'});
    leave(c); return join(c,r);
  }
  const r=c.room, p=c.p; if(!r) return;
  switch(m.t){
    case 'leave': leave(c); break;
    case 'team': if(!r.started&&(m.team==='red'||m.team==='blue')){
      if(humans(r,m.team,p)>=r.size) return c.send({t:'note',code:'teamFull'});
      p.team=m.team; announce(r); } break;
    case 'start':
      if(r.host!==p.id||r.started) return;
      begin(r); break;
    case 'state': {
      if(!r.started) return; const s=m.s; if(!Array.isArray(s)) return;
      p.s=stateOf(s); p.at=Date.now();
      if(p.veh!==null&&m.v){ const v=r.vehicles[p.veh], d=vec(m.v,8,1e4); if(d&&!v.dead){ d[0]=num(d[0],520); d[2]=num(d[2],520); v.pos=d; } }
      break; }
    case 'bots': { if(!r.started||r.host!==p.id||!Array.isArray(m.s)) return; r.botSeen=Date.now();
      for(const s of m.s.slice(0,TEAM*2)){ if(!Array.isArray(s)) continue; const b=r.bots.get(s[0]); if(b&&b.alive) b.s=stateOf(s.slice(1)); } break; }
    case 'shot': { const q=m.from?(r.host===p.id&&r.bots.get(m.from)):p; if(!r.started||!q||!q.alive||!WPN[m.w]) return; const o=vec(m.o,3,560), v=vec(m.v,3,450); if(o&&v) cast(r,{t:'shot',id:q.id,w:m.w,o,v,h:Number.isInteger(m.h)?m.h:-1,s:!!m.s},c); break; }
    case 'hit': {
      /* from = بوت يديره جهاز صاحب الغرفة */
      const q=m.from?(r.host===p.id&&r.bots.get(m.from)):p, a=actor(r,m.to), w=WPN[m.w]; if(!r.started||!q||!a||!w) return;
      if(a!==q&&a.team===q.team) return;
      if(!allow(q,m.w,'p'+a.id)) return;
      const k=Math.max(0,Math.min(1,num(m.k,1))); hurt(r,a,w[0]*k*(m.head?1.6:1),q,!!m.head); break; }
    case 'vhit': {
      const q=m.from?(r.host===p.id&&r.bots.get(m.from)):p, v=r.vehicles[m.v], w=WPN[m.w]; if(!r.started||!q||!v||!w||v.dead||v.stored||v.team===q.team) return;
      if(!allow(q,m.w,'v'+v.i)) return;
      v.hp=Math.max(0,v.hp-w[1]*Math.max(0,Math.min(1,num(m.k,1)))); cast(r,{t:'vhp',v:v.i,hp:v.hp});
      if(v.hp<=0){ v.dead=true; q.vk++;
        const d=v.driver&&r.players.get(v.driver);
        cast(r,{t:'vdead',v:v.i,by:q.id});
        if(d){ d.veh=null; d.hp=Math.min(d.hp,35); d.safe=Date.now()+1500; cast(r,{t:'hp',id:d.id,hp:d.hp,by:q.id}); }
        v.driver=null; }
      break; }
    case 'board': {
      const v=r.vehicles[m.v]; if(!r.started||!v||!p.alive||p.veh!==null||v.dead||v.stored||v.driver||v.team!==p.team) return;
      v.driver=p.id; p.veh=v.i; cast(r,{t:'boarded',id:p.id,v:v.i}); break; }
    case 'vspawn': { if(!r.started||!p.alive||p.veh!==null) return;
      const v=r.vehicles.find(q=>q.stored&&!q.off&&q.team===p.team&&q.kind===m.kind); if(!v) return;
      v.stored=false; v.pos=null; cast(r,{t:'vspawned',id:p.id,v:v.i}); break; }
    case 'leaveVeh': leaveVehicle(r,p); break;
    case 'heal': if(r.started&&p.alive&&p.bandages>0&&p.hp<100){ p.bandages--; p.hp=100; c.send({t:'healed',hp:100,n:p.bandages}); cast(r,{t:'hp',id:p.id,hp:100,by:p.id},c); } break;
  }
}
/* لقطة 15 مرة في الثانية، وإعادة الإحياء، ونهاية المباراة */
setInterval(()=>{
  const now=Date.now();
  for(const r of rooms.values()){
    if(!r.started){ if(r.auto&&now>=r.auto) begin(r); continue; }
    /* إذا توقف جهاز صاحب الغرفة عن تحريك البوتات (التطبيق بالخلفية) ننقلها للاعب نشط */
    if(r.bots.size&&now-r.botSeen>4000){ const q=[...r.players.values()].find(q=>q.id!==r.host&&now-(q.at||0)<1000); if(q){ r.host=q.id; r.botSeen=now; announce(r); } }
    for(const p of everyone(r)) if(!p.alive&&p.back&&now>=p.back){ p.alive=true; p.hp=100; p.back=0; p.safe=now+2000; const s=spawnOf(r,p); p.s=null; cast(r,{t:'spawn',id:p.id,x:s[0],z:s[1]}); }
    const time=Math.max(0,(r.end-now)/1000);
    cast(r,{t:'snap',time,score:r.score,p:everyone(r).filter(p=>p.s).map(p=>[p.id,...p.s]),v:r.vehicles.filter(v=>v.pos).map(v=>[v.i,...v.pos])});
    if(time<=0||r.score.red>=r.limit||r.score.blue>=r.limit){
      r.started=false; cast(r,{t:'end',score:r.score,players:everyone(r).map(p=>({id:p.id,k:p.kills,d:p.deaths,vk:p.vk}))}); r.bots.clear(); if(r.public) r.auto=now+QUICK_WAIT*2; announce(r);
    }
  }
},66);
server.listen(PORT,()=>console.log('MS WAR server on port '+PORT));
