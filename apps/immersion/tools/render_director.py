#!/usr/bin/env python3
"""Bounded ElevenLabs add-on production: 21 original epilogue lines and four new effects only."""
import argparse, json, os, pathlib, subprocess, sys
import render_elevenlabs as base
ROOT=pathlib.Path(__file__).resolve().parents[1]
# Infinity voice Eldrin, previously used through a radio filter for surface control;
# here unfiltered as the cinematic narrator.
NARRATOR='6WwXjDDEMyNmFG95zycZ'
FX={
 'fx_groan':(4,'Deep sea station hull flexing, restrained heavy resonant metal groan, ominous underwater structural creak, cinematic sound effect, no music no voices'),
 'fx_rushing':(5,'Fictional submersible accelerating underwater, rushing bubbles, powerful mechanical pulse, cinematic movement, no music no voices'),
 'fx_presence':(5,'Eerie distant deep sea creature calls, two resonant harmonic responses from different directions, subtle alien atmosphere, no music no speech'),
 'fx_disconnect':(4,'Science fiction control room loses signal, short radio crackle fades into sudden quiet, low electrical mechanical power down, no speech no music')}
def main():
 p=argparse.ArgumentParser();p.add_argument('--generate',action='store_true');p.add_argument('--out',type=pathlib.Path,required=True);a=p.parse_args()
 endings=json.loads(subprocess.check_output(['node','-e',"console.log(JSON.stringify(require('./assets/story.js').finales))"],cwd=ROOT,text=True));lines=[(f'{key}_{i}',b['line']) for key,e in endings.items() for i,b in enumerate(e['beats'])];chars=sum(len(t) for _,t in lines)
 if len(lines)!=21 or chars>2600 or len(FX)!=4:raise RuntimeError('Unexpected production scope')
 print(f'Director: {len(lines)} epilogue lines, {chars} characters, {len(FX)} cinematic effects',flush=True)
 if not a.generate:return
 key=os.environ.get('ELEVENLABS_API_KEY','').strip()
 if not key:raise RuntimeError('API key not supplied')
 audio=a.out/'assets/audio';audio.mkdir(parents=True,exist_ok=True);mapping={};fx=[];billed=0
 def manifest():
  (a.out/'assets/director_pack.js').write_text('window.AbyssDirectorPack='+json.dumps({'source':'elevenlabs','endingVoices':mapping,'generatedEffects':fx},separators=(',',':'))+';\n')
 try:
  for ident,text in lines:
   name='voice_epilogue_'+ident+'.ogg';f=audio/name
   if not f.exists() or base.duration(f)<=.25:
    data,cost=base.request(key,'/v1/text-to-speech/'+NARRATOR+'?output_format=mp3_44100_128',{'text':text,'model_id':'eleven_multilingual_v2','voice_settings':{'stability':.54,'similarity_boost':.75,'style':.25,'use_speaker_boost':True}})
    base.encode(data,f,'highpass=f=90,lowpass=f=7000,loudnorm=I=-18:TP=-2:LRA=11');billed+=int(cost) if cost and cost.isdigit() else 0
   mapping[ident]=name;manifest();print('Narration:',ident,flush=True)
  for ident,(secs,prompt) in FX.items():
   f=audio/(ident+'.ogg')
   if not f.exists() or base.duration(f)<=.25:
    data,cost=base.request(key,'/v1/sound-generation?output_format=mp3_44100_128',{'text':prompt,'duration_seconds':secs,'prompt_influence':.68,'model_id':'eleven_text_to_sound_v3'});base.encode(data,f,'highpass=f=45,loudnorm=I=-20:TP=-2:LRA=9');billed+=int(cost) if cost and cost.isdigit() else 0
   fx.append(ident);manifest();print('Effect:',ident,flush=True)
 finally:manifest()
 print(f'Completed {len(mapping)} epilogue clips and {len(fx)} effects, reported cost headers {billed}. Actual account billing is authoritative.')
if __name__=='__main__':
 try: main()
 except RuntimeError as err:print(str(err),file=sys.stderr);sys.exit(1)
