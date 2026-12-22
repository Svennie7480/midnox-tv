#!/usr/bin/env python3
"""Optional bounded supplemental ElevenLabs dialogue; run only after credit approval.
Existing recordings and effects are reused, never regenerated; no credential in source.
"""
import argparse,json,os,pathlib,shutil,urllib.parse
import render_elevenlabs as base
SCENES={'hydrophone','surveillance','pressure','medbay','archive','blackbox','conflict'}
def main():
 p=argparse.ArgumentParser();p.add_argument('--out',type=pathlib.Path,required=True);p.add_argument('--generate',action='store_true');a=p.parse_args()
 lines=[(id,role,text) for id,role,text in base.story() if id.rsplit('_',1)[0] in SCENES];chars=sum(len(text) for _,_,text in lines)
 if len(lines)!=21 or chars>3000:raise RuntimeError('Unexpected production scope')
 print(f'Station Zero: {len(lines)} new lines, {chars} characters. No existing clips are regenerated.',flush=True)
 if not a.generate:return
 key=os.environ.get('ELEVENLABS_API_KEY','').strip()
 if not key:raise RuntimeError('ELEVENLABS_API_KEY is missing')
 old=json.loads((base.ROOT/'assets/audio_pack.js').read_text().split('=',1)[1].strip().rstrip(';'));mapping=dict(old['voices']);fx=old['generatedEffects'];voices=base.voices(key);audio=a.out/'assets/audio';audio.mkdir(parents=True,exist_ok=True);billed=0
 try:
  for ident,role,text in lines:
   name='voice_'+ident+'.ogg';f=audio/name
   if base.duration(f)<=.25:
    _,stability,style=base.ROLES[role];data,cost=base.request(key,'/v1/text-to-speech/'+urllib.parse.quote(voices[role],safe='')+'?output_format=mp3_44100_128',{'text':text,'model_id':'eleven_multilingual_v2','voice_settings':{'stability':stability,'similarity_boost':.75,'style':style,'use_speaker_boost':True}})
    filt='highpass=f=85,lowpass=f=7000,loudnorm=I=-19:TP=-2:LRA=11'
    if role=='echo':filt='highpass=f=170,lowpass=f=4200,acompressor=threshold=0.09:ratio=2.5,loudnorm=I=-19:TP=-2:LRA=11'
    base.encode(data,f,filt);billed+=int(cost) if cost and cost.isdigit() else 0
   mapping[ident]=name;base.manifest(a.out,mapping,fx);print('Voice:',ident,flush=True)
 finally:base.manifest(a.out,mapping,fx)
 print('New clips:',len(mapping)-len(old['voices']),'reported cost headers:',billed,'(actual account billing authoritative)')
if __name__=='__main__':main()
