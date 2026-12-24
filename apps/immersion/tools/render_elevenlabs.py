#!/usr/bin/env python3
"""Render ABYSS German dialogue and short original sound effects using the user's own ElevenLabs account.
No credentials in source or logging. Default invocation is a no-cost dry run.
Requires Python 3, Node, FFmpeg and ffprobe. Use --generate only when authorized.
"""
import argparse,json,os,pathlib,re,subprocess,tempfile,urllib.request,urllib.error,urllib.parse,sys
ROOT=pathlib.Path(__file__).resolve().parents[1]
ROLES={"mara":("female",.63,.18),"jonas":("male",.50,.24),"lia":("female",.48,.24),"echo":("female",.82,.05),"control":("male",.63,.1)}
EFFECTS={
 "sfx_signal":(3,"Three distant clear underwater sonar reply notes, subtle metal resonance, ominous deep ocean film sound, no music no voices"),
 "sfx_blackout":(4,"A fictional underwater sci-fi station powers down: descending generator hum, low electrical click, machinery falls silent. No explosion, no music, no voices"),
 "sfx_door":(4,"Heavy futuristic watertight metal research station door, mechanical rolling latch, restrained deep metallic rumble. No music, no voices"),
 "sfx_contact":(5,"Mysterious deep-ocean bioluminescent creature sound, complex gentle underwater resonant call, beautiful and distant rather than aggressive, no words no music"),
 "sfx_radio":(3,"Short radio channel opens, soft band-limited crackle and communication roger tone, ends in squelch. No speech, no music"),
 "sfx_dock":(5,"Small deep sea research submersible detaches from docking bay, gentle motor ramps up, underwater bubbles, cinematic, no voices or music"),
 "sfx_ascent":(5,"Submersible ascends through water, expanding distant bubbles and subtle propeller hum, quiet cinematic ambience, no voices no music"),
 "sfx_warning":(3,"Fictional soft science fiction system warning tone, subdued low intermittent descending beeps, not a real emergency siren, no speech music or harsh noise")
}
def story():
 raw=subprocess.check_output(["node","-e","const a=require('./assets/story.js'); console.log(JSON.stringify(a.scenes))"],cwd=ROOT,text=True)
 return [(f"{scene}_{i}",line["speaker"],line["text"]) for scene,s in json.loads(raw).items() for i,line in enumerate(s["lines"])]
def request(api,path,data=None):
 request=urllib.request.Request("https://api.elevenlabs.io"+path, headers={"xi-api-key":api,"Content-Type":"application/json","Accept":"application/json" if data is None else "audio/mpeg"},data=(json.dumps(data,ensure_ascii=False).encode("utf-8") if data is not None else None),method="POST" if data is not None else "GET")
 try:
  with urllib.request.urlopen(request,timeout=100) as response:
   return response.read(),response.headers.get("character-cost")
 except urllib.error.HTTPError as ex:
  status=""
  try:
   detail=json.load(ex).get("detail",{});candidate=detail.get("status","") if isinstance(detail,dict) else ""
   if re.fullmatch(r"[a-z_]{1,60}",str(candidate)):status=" ("+candidate+")"
  except Exception:pass
  raise RuntimeError(f"ElevenLabs HTTP {ex.code}{status}; stopped. Check API permissions, available credits and voice IDs. No automatic POST retry.") from None
 except urllib.error.URLError:
  raise RuntimeError("ElevenLabs could not be reached. No automatic POST retry.") from None
def voices(api):
 override={r:os.environ.get("ELEVENLABS_"+r.upper()+"_VOICE_ID","").strip() for r in ROLES}
 for v in override.values():
  if v and not re.fullmatch(r"[A-Za-z0-9_-]{10,100}",v):raise RuntimeError("Invalid voice ID override")
 if all(override.values()) and len(set(override.values()))==len(override):return override
 result=json.loads(request(api,"/v2/voices?page_size=100")[0]);items=[v for v in result.get("voices",[]) if v.get("voice_id") and v.get("category") in ("premade","generated","professional","cloned",None)]
 chosen={r:v for r,v in override.items() if v}
 if len(set(chosen.values()))!=len(chosen):raise RuntimeError("Voice overrides must assign distinct IDs")
 used=set(chosen.values())
 for role,(gender,_,_) in ROLES.items():
  if role in chosen:continue
  # Only available account voices; favor preset voices to avoid unreviewed private clones.
  pool=[v for v in items if v["voice_id"] not in used and v.get("category") in ("premade",None) and (v.get("labels") or {}).get("gender","").lower()==gender]
  if not pool:raise RuntimeError(f"No unused preset {gender} voice for {role}; configure ELEVENLABS_{role.upper()}_VOICE_ID in repository variables, using licensed voices.")
  def score(v):
   label=v.get("labels") or {};language=str(label.get("language","")).lower()
   return (3 if language in ("de","german") else 0)+(2 if "german" in str(label.get("accent","")).lower() else 0)+(1 if label.get("use_case") in ("narration","conversational","characters_animation") else 0)
  voice=sorted(pool,key=score,reverse=True)[0];chosen[role]=voice["voice_id"];used.add(voice["voice_id"])
 return chosen
def duration(p):
 try:return float(subprocess.check_output(["ffprobe","-v","error","-show_entries","format=duration","-of","csv=p=0",str(p)],text=True).strip())
 except Exception:return 0
def encode(data,target,filter_):
 if len(data)<500:raise RuntimeError("Unexpected empty audio response")
 with tempfile.NamedTemporaryFile(suffix=".mp3") as raw, tempfile.NamedTemporaryFile(suffix=".ogg",dir=target.parent,delete=False) as tmp:
  raw.write(data);raw.flush();temp=pathlib.Path(tmp.name)
  try:
   subprocess.run(["ffmpeg","-v","error","-y","-i",raw.name,"-af",filter_,"-ac","1","-ar","24000","-c:a","libopus","-b:a","24k",str(temp)],check=True)
   if not .25<duration(temp)<90:raise RuntimeError("Invalid rendered duration")
   temp.replace(target)
  finally:
   if temp.exists():temp.unlink()
def manifest(out,voice_files,fx):
 path=out/"assets/audio_pack.js";path.parent.mkdir(parents=True,exist_ok=True)
 payload={"source":"elevenlabs" if voice_files else "device","voices":voice_files,"generatedEffects":fx}
 path.write_text("window.AbyssAudioPack="+json.dumps(payload,separators=(",",":"))+";\n",encoding="utf-8")
def main():
 parser=argparse.ArgumentParser();parser.add_argument("--generate",action="store_true");parser.add_argument("--out",type=pathlib.Path,default=ROOT/"audio-pack");modes=parser.add_mutually_exclusive_group();modes.add_argument("--voices-only",action="store_true");modes.add_argument("--effects-only",action="store_true",help="Require a complete existing voice pack; never issue a TTS request");modes.add_argument("--supplement",action="store_true",help="Render only the 21 missing Station Zero lines into existing assets; require the five established voice IDs");args=parser.parse_args()
 lines=story();total=sum(len(t) for _,_,t in lines)
 if args.supplement:
  output=args.out.resolve()
  audio=output/"assets/audio"
  manifest_path=output/"assets/audio_pack.js"
  if not manifest_path.exists():raise RuntimeError("Supplement requires the original voice manifest")
  old=json.loads(manifest_path.read_text().split("=",1)[1].strip().rstrip(";"))
  missing=[(i,r,t) for i,r,t in lines if i not in old["voices"] or duration(audio/("voice_"+i+".ogg"))<=.25]
  allowed={"hydrophone","surveillance","pressure","medbay","archive","blackbox","conflict"}
  if any(i.rsplit("_",1)[0] not in allowed for i,_,_ in missing):raise RuntimeError("An original recording is missing; refusing to replace it")
  if len(missing)>21 or sum(len(t) for _,_,t in missing)>3000:raise RuntimeError("Supplement exceeds approved batch bounds")
  print(f"Station Zero: {len(missing)} missing dialogue clips; original assets untouched.")
  if not args.generate or not missing:return
  key=os.environ.get("ELEVENLABS_API_KEY","").strip()
  if not key:raise RuntimeError("Existing GitHub secret ELEVENLABS_API_KEY is required.")
  ids={r:os.environ.get("ELEVENLABS_"+r.upper()+"_VOICE_ID","").strip() for r in ROLES}
  if not all(re.fullmatch(r"[A-Za-z0-9_-]{10,100}",v) for v in ids.values()) or len(set(ids.values()))!=5:
   raise RuntimeError("Provide the five existing distinct role voice IDs; no substitute voices.")
  mapping=dict(old["voices"])
  for ident,role,text in missing:
   name="voice_"+ident+".ogg";p=audio/name
   # Existing valid audio is never replaced, even if the manifest entry was omitted.
   if duration(p)<=.25:
    _,stability,style=ROLES[role]
    payload={"text":text,"model_id":"eleven_multilingual_v2","voice_settings":{"stability":stability,"similarity_boost":.75,"style":style,"use_speaker_boost":True}}
    data,_=request(key,"/v1/text-to-speech/"+urllib.parse.quote(ids[role],safe="")+"?output_format=mp3_44100_128",payload)
    filtering="highpass=f=85,lowpass=f=7000,loudnorm=I=-19:TP=-2:LRA=11"
    if role=="control":filtering="highpass=f=380,lowpass=f=2900,acompressor=threshold=0.07:ratio=4:attack=4:release=100,loudnorm=I=-19:TP=-2:LRA=11"
    elif role=="echo":filtering="highpass=f=170,lowpass=f=4200,acompressor=threshold=0.09:ratio=2.5,loudnorm=I=-19:TP=-2:LRA=11"
    encode(data,p,filtering)
   mapping[ident]=name
   manifest(output,mapping,old["generatedEffects"])
   print("Voice:",ident,flush=True)
  return
 print(f"ABYSS: {len(lines)} dialogue clips, {total} text characters, {0 if args.voices_only else len(EFFECTS)} short sound effects.")
 if not args.generate:print("Dry run: no API request, no charges.");return
 if len(lines)>60 or total>4500 or len(EFFECTS)>8:raise RuntimeError("Pilot generation exceeds approved batch bounds")
 key=os.environ.get("ELEVENLABS_API_KEY","").strip()
 if not key:raise RuntimeError("ELEVENLABS_API_KEY is not available in the environment. No requests sent.")
 output=args.out.resolve();audio=output/"assets/audio";audio.mkdir(parents=True,exist_ok=True)
 if args.effects_only:
  if any(duration(audio/("voice_"+ident+".ogg"))<=.25 for ident,_,_ in lines):raise RuntimeError("Effects-only mode requires all voice files; no API requests made.")
  print("Existing voice pack verified. Generating only missing effects.")
  voice_ids={}
 else:
  print("Credential supplied securely. Selecting distinct available voices.")
  voice_ids=voices(key)
 # Existing files are reused only if the expected audio duration is valid. In a fresh run, none exist.
 mapping={};generated=[];billed=0
 try:
  for ident,role,text in lines:
   name="voice_"+ident+".ogg";p=audio/name
   if duration(p)<=.25:
    if args.effects_only:raise RuntimeError("Existing voice file is missing; TTS forbidden in effects-only mode.")
    _,stability,style=ROLES[role]
    # The text is original fiction; multilingual model preserves German pronunciation.
    payload={"text":text,"model_id":"eleven_multilingual_v2","voice_settings":{"stability":stability,"similarity_boost":.75,"style":style,"use_speaker_boost":True}}
    data,cost=request(key,"/v1/text-to-speech/"+urllib.parse.quote(voice_ids[role],safe="")+"?output_format=mp3_44100_128",payload)
    filtering="highpass=f=85,lowpass=f=7000,loudnorm=I=-19:TP=-2:LRA=11"
    if role=="control":filtering="highpass=f=380,lowpass=f=2900,acompressor=threshold=0.07:ratio=4:attack=4:release=100,loudnorm=I=-19:TP=-2:LRA=11"
    elif role=="echo":filtering="highpass=f=170,lowpass=f=4200,acompressor=threshold=0.09:ratio=2.5,loudnorm=I=-19:TP=-2:LRA=11"
    encode(data,p,filtering)
    if cost and cost.isdigit():billed+=int(cost)
   mapping[ident]=name;manifest(output,mapping,generated)
   if not args.effects_only:print("Voice:",ident,flush=True)
  if not args.voices_only:
   for name,(seconds,prompt) in EFFECTS.items():
    p=audio/(name+".ogg")
    if duration(p)<=.25:
     data,cost=request(key,"/v1/sound-generation?output_format=mp3_44100_128",{"text":prompt,"duration_seconds":seconds,"prompt_influence":.68,"model_id":"eleven_text_to_sound_v3"})
     encode(data,p,"highpass=f=28,loudnorm=I=-23:TP=-2:LRA=11")
     if cost and cost.isdigit():billed+=int(cost)
    generated.append(name);manifest(output,mapping,generated);print("Sound:",name,flush=True)
 finally:
  manifest(output,mapping,generated)
 print(f"Completed {len(mapping)} voices and {len(generated)} effects; reported character-cost headers total: {billed}. Actual account charges are authoritative.")
if __name__=="__main__":
 try:main()
 except RuntimeError as err:print(str(err),file=sys.stderr);sys.exit(1)
