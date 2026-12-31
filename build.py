#!/usr/bin/env python3
"""يدمج ملفات src في ملف HTML واحد: dist/index.html (للهاتف وأندرويد) و game.html (نسخة المعاينة)."""
import base64, glob, hashlib, json, os, re, shutil
root=os.path.dirname(os.path.abspath(__file__)); os.chdir(root)
clips={}
for n in range(1,7):
    for f in sorted(glob.glob('assets/sounds/%d.*'%n)):
        if f.lower().rsplit('.',1)[-1] in ('mp3','wav','ogg','m4a','aac','opus','mp4'):
            clips[n]=base64.b64encode(open(f,'rb').read()).decode(); break
# أصوات مرفقة تُدمج كما هي (بايتاتها لا تتغير)
sfx={os.path.splitext(os.path.basename(f))[0]:base64.b64encode(open(f,'rb').read()).decode() for f in sorted(glob.glob('assets/sfx/*.mp3')+glob.glob('assets/sfx/*.wav'))}
css=open('src/style.css',encoding='utf-8').read(); body=open('src/body.html',encoding='utf-8').read()
js='\n'.join(open(f,encoding='utf-8').read() for f in sorted(glob.glob('src/[0-9]*.js')))
if os.path.exists('assets/cover.jpg'):
    uri='data:image/jpeg;base64,'+base64.b64encode(open('assets/cover.jpg','rb').read()).decode()
    css+='\n#loading{background-image:url(%s);background-position:center top}\n#loading .logo{display:none}\n'%uri
icon=''
if os.path.exists('assets/icon.png'):
    icon='<link rel="icon" href="data:image/png;base64,%s">\n'%base64.b64encode(open('assets/icon.png','rb').read()).decode()
# رقم النسخة: ارفعه مع كل تحديث حتى تنزّله التطبيقات المثبتة
ver=int(open('VERSION').read()); apk_min=int(open('APK_MIN').read())
js='window.APP_VER=%d;\n'%ver+js
page=('<title>MS WAR</title>\n<meta name="claude:search" content="MS WAR لعبة تصويب ثلاثية الأبعاد باللمس من منظور الشخص الأول. فريق أحمر ضد أزرق مع بوتات، تدريب على الأهداف، دبابات وطائرات، ستة أسلحة وقيادة دبابات وطائرات وغرف أونلاين. FPS mobile team deathmatch.">\n'
      '<style>\n'+css+'</style>\n'+body+'<script>\nwindow.CLIP_DATA='+json.dumps(clips)+';\nwindow.SFX_DATA='+json.dumps(sfx)+';\n'+js+'\n</script>\n')
open('game.html','w',encoding='utf-8').write(page.replace('<script>\n','<script>\nwindow.PREVIEW=true;\n',1))
os.makedirs('dist',exist_ok=True)
open('dist/index.html','w',encoding='utf-8').write('<!doctype html>\n<html lang="ar">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">\n<meta name="mobile-web-app-capable" content="yes">\n'+icon+page+'</html>\n')
shutil.copy('dist/index.html','server/index.html')
info=json.dumps({'v':ver,'apk':apk_min,'sha256':hashlib.sha256(open('dist/index.html','rb').read()).hexdigest()})
open('dist/version.json','w').write(info); open('server/version.json','w').write(info)
print('clips:',sorted(clips) or 'none (all 6 missing)')
print('built',len(page)//1024,'KB')
