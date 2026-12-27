#!/usr/bin/env python3
"""يولّد worker/index.js (سيرفر Cloudflare) من قواعد server/server.js حتى تبقى القواعد بمكان واحد."""
import pathlib
root=pathlib.Path(__file__).resolve().parent.parent
src=(root/'server/server.js').read_text(encoding='utf-8')
a=src.index('/* ---------- قواعد اللعبة'); b=src.index('server.listen(')
rules=src[a:b]
head="""/* ملف مولَّد بواسطة tools/make_worker.py — لا تعدّله يدوياً */
/* سيرفر MS WAR على Cloudflare: كل الغرف داخل Durable Object واحد */
function createGame(DB){
const clients=new Set(), timers=[], MAX_ROOMS=40, MAX_PLAYERS=20, TEAM=10;
const crypto={randomInt:n=>Math.floor(globalThis.crypto.getRandomValues(new Uint32Array(1))[0]/4294967296*n)};
/* المؤقتات تعمل فقط حين يوجد لاعبون */
const jobs=[], every=(fn,ms)=>jobs.push([fn,ms]);
"""
tail="""
function attach(ws){
  const c={room:null,p:null,seen:Date.now(),msgs:0,window:Date.now(),
    send(o){ try{ ws.send(JSON.stringify(o)); }catch(_){} }, close(){ try{ ws.close(1000,'bye'); }catch(_){} }};
  clients.add(c);
  if(!timers.length) for(const [fn,ms] of jobs) timers.push(setInterval(fn,ms));
  const bye=()=>{ if(!clients.delete(c)) return; drop(c); c.close(); if(!clients.size){ timers.forEach(clearInterval); timers.length=0; } };
  ws.addEventListener('message',e=>{
    const now=Date.now(); c.seen=now; if(now-c.window>1000){ c.window=now; c.msgs=0; }
    if(typeof e.data!=='string'||e.data.length>8192||++c.msgs>600) return bye();
    try{ onMessage(c,JSON.parse(e.data)); }catch(err){ console.error('bad message',err.message); }
  });
  ws.addEventListener('close',bye); ws.addEventListener('error',bye);
  c.bye=bye;
}
every(()=>{ const now=Date.now(); for(const c of clients) if(now-c.seen>60000) c.bye(); },10000);
return {attach,rooms,clients,timers};
}

export class Lobby{
  /* الحسابات محفوظة بتخزين الـ Durable Object وتبقى بعد إعادة النشر */
  constructor(state){
    state.blockConcurrencyWhile(async()=>{
      const all=await state.storage.list({prefix:'a:'});
      this.game=createGame({all:[...all.values()],save:a=>{ state.storage.put('a:'+a.key,a); }});
    });
  }
  fetch(){
    const [client,server]=Object.values(new WebSocketPair());
    server.accept(); this.game.attach(server);
    return new Response(null,{status:101,webSocket:client});
  }
}
export default {
  async fetch(request,env){
    const url=new URL(request.url);
    if(url.pathname==='/ws'){
      if((request.headers.get('Upgrade')||'').toLowerCase()!=='websocket') return new Response('expected websocket',{status:426});
      return env.LOBBY.get(env.LOBBY.idFromName('main')).fetch(request);
    }
    if(url.pathname==='/health') return new Response('ok');
    return env.ASSETS.fetch(request);
  }
};
"""
import re
# نقل مؤقت اللقطات إلى every
old="setInterval(()=>{\n  const now=Date.now();\n  for(const r of rooms.values()){"
assert old in rules
rules=rules.replace(old,"every(()=>{\n  const now=Date.now();\n  for(const r of rooms.values()){")
assert 'setInterval' not in rules
(root/'worker/index.js').write_text(head+rules+tail,encoding='utf-8')
print('worker/index.js')
