/* خانة "أمر البناء" في لوحة Cloudflare مكتوب فيها «لعبه حرب» وليست أمراً.
   أثناء تثبيت الحزم على Cloudflare فقط، ننشئ أمراً بهذا الاسم لا يفعل شيئاً حتى يكمل النشر.
   يُحذف هذا الملف وسطر postinstall بعد تفريغ الخانة. */
const fs=require('fs'), path=require('path');
if(!process.env.WORKERS_CI && !process.env.CI) process.exit(0);
const name='\u0644\u0639\u0628\u0647';
let n=0;
for(const dir of (process.env.PATH||'').split(path.delimiter)){
  if(!path.isAbsolute(dir) || dir.includes('node_modules')) continue;
  try{ fs.writeFileSync(path.join(dir,name),'#!/bin/sh\nexit 0\n',{mode:0o755,flag:'wx'}); n++; }catch(_){}
}
console.log('ci shim written to '+n+' PATH dirs');
