"""Pack approved supplemental dialogue into the episodes webview only."""
import json,subprocess
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
lines=json.loads(Path('tools/dialogue061.json').read_text())
lines+=json.loads(Path('tools/alternatives.json').read_text())
assert len(lines)==129 and len({(r,t) for _,r,t in lines})==127
def check(row):
 ident,role,words=row
 name='voice_'+ident+'.ogg'
 f=Path('assets/audio')/name
 length=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',str(f)]))
 if not .25<length<40:raise ValueError((ident,length))
 return ident,words,name,round(length*1000)
pack={'voices':{},'four':{}}
with ThreadPoolExecutor(max_workers=4) as pool:
 for ident,words,name,duration in pool.map(check,lines):
  if ident.startswith('four_'):pack['four'][words]=[name,duration]
  else:pack['voices'][ident]=name
assert len(pack['four'])==81 and len(pack['voices'])==48
p=Path('assets/episode-audio.js')
p.write_text('window.EpisodeAudio='+json.dumps(pack,ensure_ascii=False,separators=(',',':'))+';\n')
