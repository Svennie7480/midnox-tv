from pathlib import Path
import json,subprocess
p=Path('assets/audio_pack.js')
pack=json.loads(p.read_text().split('=',1)[1].strip().rstrip(';'))
pack['four']={}
for ident,role,words in json.load(open('tools/dialogue061.json')):
 name='voice_'+ident+'.ogg'
 f=Path('assets/audio')/name
 if not f.exists() and not ident.startswith('four_'): continue
 length=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',str(f)]))
 assert .25<length<40,(ident,length)
 if ident.startswith('four_'):pack['four'][words]=[name,round(length*1000)]
 else:pack['voices'][ident]=name
assert len(pack['four'])==81
p.write_text('window.AbyssAudioPack='+json.dumps(pack,ensure_ascii=False,separators=(',',':'))+';\n')
