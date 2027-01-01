/* ===================== الإعدادات والملف الشخصي (تُحفظ محلياً) واللغة ===================== */
/* داخل التطبيق نحفظ نسخة ثانية في أندرويد حتى لا يضيع الحساب والإعدادات بعد التحديث */
const Store={ get(k){ try{ let v=localStorage.getItem('mswar_'+k); if(v===null&&window.Native) v=Native.load('mswar_'+k)||null; return JSON.parse(v); }catch(_){ return null; } },
  set(k,v){ const s=JSON.stringify(v); try{ localStorage.setItem('mswar_'+k,s); }catch(_){} try{ if(window.Native) Native.save('mswar_'+k,s); }catch(_){} } };
const DEFAULTS={ master:0.8, music:0.5, sfx:0.9, mute:{}, sensX:1, sensY:1, vibrate:true, quality:'low', models:'low', shock:true, shadows:true, echo:true, vol:{}, ver:4, fps:120, res:'auto', btnScale:1, btnAlpha:0.85, lang:'ar', effects:'full', zoomfx:'on', layout:{} };
const Settings={
  d:null,
  load(){ const old=Store.get('settings')||{}; this.d=Object.assign(JSON.parse(JSON.stringify(DEFAULTS)),old);
    /* الإصدار الأثقل رسومياً يبدأ على المنخفضة حتى للإعدادات المحفوظة سابقاً */
    if(!(old.ver>=3)) this.d.quality='low';
    if(old.ver!==4){ this.d.fps=120; this.d.res='auto'; this.d.ver=4; } },
  save(){ Store.set('settings',this.d); },
  reset(){ this.d=JSON.parse(JSON.stringify(DEFAULTS)); this.save(); }
};
const Profile={
  d:null,
  load(){ this.d=Object.assign({name:'لاعب',xp:0,loadout:['ak','shotgun','rpg'],skin:'steel',fx:'std',wins:0,kills:0,size:4,limit:25,minutes:5,map:'city',weather:'clear',mode:'tdm',tanks:6,jets:6,att:{},csize:6,target:300},Store.get('profile')||{});
    if(!this.d.v8){ this.d.v8=1; this.d.size=8; }
    if(!this.d.players) this.d.players=Math.min(20,Math.max(2,this.d.size*2||16));
    this.d.loadout=this.d.loadout.filter(id=>WEAPONS[id]); if(this.d.loadout.length!==3) this.d.loadout=DEFAULT_LOADOUT.slice(); if(this.d.arsenal!==2){ this.d.arsenal=2; this.d.skin='steel'; } },
  save(){ Store.set('profile',this.d); },
  get level(){ return 1+Math.floor(this.d.xp/500); },
  addXP(n){ this.d.xp+=n; this.save(); }
};
const STR={
  zoomfx:['تأثير التكبير','Zoom effect'], healing:['جارٍ العلاج','Healing'], healCancel:['اضغط إطلاق للإلغاء','Fire to cancel'],
  play:['العب (ضد بوتات)','Play (vs bots)'], quickm:['مباراة عشوائية','Quick match'], rooms:['غرف أونلاين','Online rooms'], mode:['الطور','Mode'], players:['عدد اللاعبين','Players'], tanksN:['دبابات كل فريق','Tanks per team'], jetsN:['طائرات كل فريق','Jets per team'], snow:['الثلج','Snow'], weather:['الجو','Weather'], wclear:['صافي','Clear'], wrain:['مطر','Rain'], modeTdm:['مواجهة','Deathmatch'], modeConq:['احتلال','Conquest'],
  loadingMap:['جارٍ تحميل الخريطة…','Loading map…'], searching:['ندوّر على غرفة…','Finding a room…'], autoStart:['تبدأ تلقائياً خلال ثوانٍ','Starts automatically in a few seconds'], onlineNote:['الأونلاين: طور المواجهة فقط. الإعدادات (الخريطة والعدد والمركبات) من القائمة الرئيسية.','Online: deathmatch only. Map, players and vehicles come from the main menu.'],
  scope:['المنظار (ركّب أو شيل)','Scope (attach or remove)'], noScope:['بدون — الأصلي','None — factory'], scOn:['مركّب:','Attached:'], noScopes:['القنبلة اليدوية ما تقبل منظار','Grenades take no scope'],
  quick:['لعب سريع','Quick play'], training:['تدريب','Training'], loadout:['التجهيزات','Loadout'], settings:['الإعدادات','Settings'],
  teamTitle:['اختر فريقك','Choose your team'], red:['الفريق الأحمر','Red team'], blue:['الفريق الأزرق','Blue team'], auto:['تلقائي','Auto'],
  tdm:['مواجهة الفرق ضد بوتات (بدون إنترنت)','Team deathmatch vs bots (offline)'], size:['لاعبو كل فريق','Players per team'], limit:['هدف النقاط','Score limit'], minutes:['الدقائق','Minutes'],
  back:['رجوع','Back'], level:['المستوى','Level'], name:['اسم اللاعب','Player name'],
  fire:['إطلاق','Fire'], jump:['قفز','Jump'], climb:['تسلق','Climb'], run:['ركض','Run'], reload:['تعبئة','Reload'], swap:['تبديل','Swap'], aim:['منظار','Aim'], use:['تفاعل','Use'],
  reloading:['تعبئة…','Reloading…'], paused:['إيقاف مؤقت','Paused'], resume:['متابعة','Resume'], exit:['خروج للقائمة','Main menu'], restart:['إعادة التحدي','Restart'],
  hits:['الإصابات','Hits'], acc:['الدقة','Accuracy'], time:['الوقت','Time'], best:['أفضل نتيجة','Best'], trainEnd:['انتهى التحدي','Challenge over'],
  respawn:['تعود خلال','Respawn in'], killedBy:['أقصاك','Eliminated by'], win:['انتصار','Victory'], lose:['خسارة','Defeat'], draw:['تعادل','Draw'],
  player:['اللاعب','Player'], kills:['إقصاءات','Kills'], deaths:['مرات الإقصاء','Deaths'], points:['النقاط','Points'], again:['مباراة جديدة','Play again'],
  master:['الصوت العام','Master volume'], music:['الموسيقى','Music'], sfx:['المؤثرات','Effects volume'], sensX:['الحساسية الأفقية','Horizontal sensitivity'], sensY:['الحساسية العمودية','Vertical sensitivity'],
  vibrate:['الاهتزاز','Vibration'], quality:['جودة الرسومات','Graphics'], low:['خفيفة','Light'], medium:['متوسطة','Medium'], high:['عالية','High'], fps:['حد الإطارات','Frame cap'],
  btnScale:['حجم الأزرار','Button size'], btnAlpha:['شفافية الأزرار','Button opacity'], lang:['اللغة','Language'], effects:['المؤثرات البصرية','Visual effects'], full:['كاملة','Full'], lite:['مخففة','Reduced'],
  models:['جودة المجسمات','Model detail'], shadows:['الظلال','Shadows'], echo:['صدى الصوت','Echo'], fxOff:['متوقفة','Off'], volumes:['مستوى كل مجموعة صوت','Volume per sound group'], g_vehicle:['الدبابات','Tanks'], g_air:['الطائرات','Jets'], g_city:['المدينة','City'],
  on:['يعمل','On'], off:['متوقف','Off'], muteT:['مجموعات الصوت','Sound groups'], g_music:['الموسيقى','Music'], g_ui:['القوائم','Menus'], g_move:['الخطوات والقفز','Movement'], g_weapon:['المعدات','Weapons'], g_hit:['الإصابات','Hits'], g_result:['الفوز والخسارة','Results'], g_tracks:['الجنازير','Tracks'], g_explosion:['الانفجارات','Explosions'],
  heal:['علاج','Heal'], board_v:['اركب','Board'], vexit:['انزل','Exit'], vrocket:['صاروخ','Rocket'], vfire:['إطلاق','Fire'], vboost:['اندفاع','Boost'], vreload:['تعبئة','Reload'], vscope:['سكوب','Scope'], vmissiles:['صواريخ','Missiles'], vrefills:['تعبئات','Refills'], vloading:['جاري التعبئة','Reloading'],
  myk:['قتلاي','My kills'], myv:['مركبات دمرتها','Vehicles destroyed'],
  accTitle:['إنشاء حساب','Create your account'], accHint:['اكتب اسمك. الاسم ينحجز إلك وحدك.','Enter your name. It will be reserved for you.'], accMake:['إنشاء الحساب','Create account'], haveAcc:['عندي حساب من قبل','I already have an account'], restore:['استرجاع','Restore'], recovery:['رمز استرجاع الحساب','Account recovery code'], recoveryHint:['احفظه. تحتاجه إذا حذفت اللعبة أو بدّلت الجهاز، ولا تنطيه لأحد.','Keep it private. You need it after reinstalling.'], playOffline:['العب بدون إنترنت الآن','Play offline for now'],
  nameTaken:['الاسم مستخدم، اختار اسم ثاني','That name is taken, choose another'], badName:['اكتب اسم من 2 إلى 14 حرف أو رقم','Use 2 to 14 letters or numbers'], badAuth:['رمز الاسترجاع غير صحيح','Wrong recovery code'], tooMany:['محاولات كثيرة، أعد فتح اللعبة','Too many attempts'], elsewhere:['انفتح حسابك على جهاز ثاني','Your account was opened on another device'],
  friends:['الأصدقاء','Friends'], fname:['اسم صديقك','Friend name'], addFriend:['إضافة','Add'], invite:['دعوة','Invite'], invited:['انرسلت الدعوة','Invite sent'], noUser:['ماكو لاعب بهذا الاسم','No player with that name'], selfFriend:['هذا اسمك إنت','That is your own name'], friendsFull:['قائمة الأصدقاء ممتلئة','Friend list is full'], offline:['صديقك مو متصل هسه','Your friend is offline'], isOnline:['متصل','online'], isOffline:['غير متصل','offline'], inRoom:['بالغرفة','in room'], noFriends:['أضف صديقك باسمه حتى تگدر تدعوه','Add a friend by name to invite them'], invitesYou:['يدعوك للغرفة','invites you to room'], accept:['قبول','Accept'], decline:['رفض','Decline'], botsFill:['بوت','bots'], teamFull:['الفريق ممتلئ','Team is full'],
  online:['أونلاين','Online'], create:['إنشاء غرفة','Create room'], join:['انضمام','Join'], code:['رمز الغرفة','Room code'], start:['ابدأ المباراة','Start match'], leave:['مغادرة','Leave'], waitHost:['بانتظار صاحب الغرفة حتى يبدأ','Waiting for the host to start'], connecting:['جارٍ الاتصال… أول اتصال قد يأخذ دقيقة','Connecting… the first time can take a minute'], netLost:['انقطع الاتصال بالسيرفر','Lost connection to the server'], netFail:['تعذّر الاتصال بالسيرفر','Could not reach the server'], badCode:['ماكو غرفة بهذا الرمز','No room with that code'], full_room:['الغرفة ممتلئة','Room is full'],
  clips:['مقاطع أصوات الأسلحة','Weapon sound clips'], missing:['مقطع ناقص (صوت مؤقت)','Clip missing (temporary sound)'], pick:['اختر ملف','Choose file'], remove:['حذف','Remove'], badClip:['تعذّر قراءة الملف الصوتي','Could not read that audio file'],
  editHud:['ترتيب الأزرار','Edit controls'], reset:['استعادة الافتراضي','Restore defaults'], done:['حفظ','Save'], editHint:['اسحب أي زر. اضغط عليه لتغيير حجمه وشفافيته.','Drag any button. Tap it to resize or fade it.'],
  slot:['الخانة','Slot'], skin:['المظهر','Finish'], fx:['لون المؤثرات','Effect color'], locked:['يفتح في المستوى','Unlocks at level'], rotate:['اسحب لتدوير المجسم','Drag to rotate'],
  energy:['طاقة','Energy'], plasma:['بلازما','Plasma'], launch:['قاذفات','Launchers'], dmg:['الضرر','Damage'], rate:['السرعة','Rate'], mag:['المخزن','Magazine'],
  steel:['فولاذي','Steel'], desert:['صحراوي','Desert'], crimson:['قرمزي','Crimson'], arctic:['قطبي','Arctic'], gold:['ذهبي','Gold'], std:['أصلي','Standard'], violet:['بنفسجي','Violet'], lime:['ليموني','Lime'],
  loading:['جارٍ التحميل','Loading'], conquest:['احتلال المناطق','Conquest'], conqT:['خمس مناطق A–E ضد بوتات (بدون إنترنت)','Five zones A–E vs bots (offline)'], target:['نقاط الفوز','Winning score'], csize:['لاعبو كل فريق','Players per team'], map:['الخريطة','Map'], city:['المدينة','City'], desert:['الصحراء','Desert'],
  zone:['المنطقة','Zone'], capturing:['جارٍ الاستحواذ','Capturing'], neutralizing:['إسقاط علم الخصم','Neutralizing'], clearing:['مسح تقدم الخصم','Reverting enemy progress'], contested:['متنازع عليها','Contested'], held:['تحت سيطرتكم','Held by your team'], neutralized:['صارت محايدة','now neutral'],
  crouch:['قرفصاء','Crouch'], prone:['انبطاح','Prone'], padTitle:['اختر مركبة','Choose a vehicle'], padTag:['مربع المركبات','Vehicle pad'], padNone:['خلصت هذا النوع','None of this type left'], padBusy:['المربع مشغول، أبعد المركبة اللي عليه','The pad is occupied'], close:['إغلاق','Close'],
  shock:['تشوش الشاشة عند الانفجار','Blast screen distortion'], mark:['تحديد','Mark'], tank:['دبابة','Tank'], apc:['مدرعة','APC'], baseSafe:['قاعدة العدو محمية','Enemy base is protected'], baseOut:['اطلع من قاعدتك حتى تصيب','Leave your base to deal damage'], res:['الدقة','Resolution'], resSpeed:['سرعة','Speed'], resAuto:['تلقائية','Auto'], resMax:['قصوى','Maximum'], jet:['طائرة','Jet'], preview:['الأونلاين لا يعمل داخل صفحة المعاينة. استعمل التطبيق أو رابط السيرفر.','Online does not work in this preview. Use the app or the server link.'], sounds:['الأصوات','Sounds'], walkBtns:['أزرار المشي','Walking buttons'], vehBtns:['أزرار المركبة','Vehicle buttons'], tap:['اضغط للدخول','Tap to enter']
};
const t=k=>(STR[k]||[k,k])[Settings.d.lang==='en'?1:0];
