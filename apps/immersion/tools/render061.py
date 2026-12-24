"""Generate missing dialogue only after account owner approval. Run from project root."""
import argparse,json,sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
parser=argparse.ArgumentParser()
parser.add_argument('--generate',action='store_true')
parser.add_argument('--only-four',action='store_true')
args=parser.parse_args()
lines=json.loads(Path('tools/dialogue061.json').read_text())
if args.only_four:lines=[row for row in lines if row[0].startswith('four_')]
unique={(role,t) for _,role,t in lines}
print(len(unique),'new recordings,',sum(len(t) for _,t in unique),'characters')
if not args.generate:sys.exit(0)
from tools import render_elevenlabs as base
import os,json,pathlib,shutil
cast={'mara':'WQP7cQUF5aAS6Axh5yaa','jonas':'gOupLcAkjEnguROwi4oS','lia':'OZ0L6eISlOejga3XjDFt','echo':'dvbL7qkNGZY1IqPGZAjM','control':'6WwXjDDEMyNmFG95zycZ'}
dest=pathlib.Path("abyss061")
dest.mkdir(exist_ok=True)
cache={}
cost=0
for ident,role,text in lines:
 f=dest/('voice_'+ident+'.ogg')
 if f.exists() and base.duration(f)>.25:
  cache[role,text]=f
  continue
 if (role,text) in cache:
  shutil.copy(cache[role,text],f)
  continue
 _,stability,style=base.ROLES[role]
 voice=os.getenv('ELEVENLABS_'+role.upper()+'_VOICE_ID') or cast[role]
 data,bill=base.request(os.environ['ELEVENLABS_API_KEY'],'/v1/text-to-speech/'+voice+'?output_format=mp3_44100_128',{'text':text,'model_id':'eleven_multilingual_v2','voice_settings':{'stability':stability,'similarity_boost':.75,'style':style,'use_speaker_boost':True}})
 base.encode(data,f,('highpass=f=170,lowpass=f=4200,acompressor=threshold=0.09:ratio=2.5' if role=='echo' else 'highpass=f=85,lowpass=f=7000')+',loudnorm=I=-19:TP=-2:LRA=11')
 cost+=int(bill or 0)
 cache[role,text]=f
 print(ident,cost,flush=True)
print('Unique recordings',len(cache),'Character cost',cost)
