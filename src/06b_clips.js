/* ===================== مقاطع الأسلحة: من assets/sounds وقت البناء، أو يرفعها اللاعب وتُحفظ في الجهاز ===================== */
/* CLIP_DATA يملؤه build.py من الملفات assets/sounds/1.* إلى 6.* إن وُجدت */
const Clips={
  buf:{}, raw:{}, source:{}, db:null,
  open(){ return new Promise(res=>{ try{ const r=indexedDB.open('mswar_sounds',1); r.onupgradeneeded=()=>r.result.createObjectStore('clips'); r.onsuccess=()=>res(this.db=r.result); r.onerror=()=>res(null); }catch(_){ res(null); } }); },
  async load(){
    const fromB64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer;
    for(const id of WEAPON_IDS){ const d=(window.CLIP_DATA||{})[WEAPONS[id].num]; if(d){ this.raw[id]=fromB64(d); this.source[id]='built'; } }
    if(!await this.open()) return;
    for(const id of WEAPON_IDS) await new Promise(res=>{ const q=this.db.transaction('clips').objectStore('clips').get(id);
      q.onsuccess=()=>{ if(q.result){ this.raw[id]=q.result.data; this.source[id]=q.result.name; } res(); }; q.onerror=res; });
  },
  async decode(id){
    if(!Sound.ctx||!this.raw[id]) return false;
    try{ this.buf[id]=await new Promise((ok,no)=>Sound.ctx.decodeAudioData(this.raw[id].slice(0),ok,no)); return true; }catch(_){ delete this.buf[id]; return false; }
  },
  decodeAll(){ for(const id in this.raw) this.decode(id); },
  async set(id,file){
    Sound.init(); const data=await file.arrayBuffer(), old=this.raw[id], name=this.source[id];
    this.raw[id]=data; if(!await this.decode(id)){ if(old){ this.raw[id]=old; this.source[id]=name; this.decode(id); } else delete this.raw[id]; return false; }
    this.source[id]=file.name; if(this.db) this.db.transaction('clips','readwrite').objectStore('clips').put({name:file.name,data},id); return true;
  },
  remove(id){ Sound.stopAllShots(); delete this.raw[id]; delete this.buf[id]; delete this.source[id]; if(this.db) this.db.transaction('clips','readwrite').objectStore('clips').delete(id); }
};
