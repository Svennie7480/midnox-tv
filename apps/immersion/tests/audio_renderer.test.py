import importlib.util,tempfile,pathlib,subprocess,os,sys,json
root=pathlib.Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('renderer',root/"tools/render_elevenlabs.py");mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod)
with tempfile.TemporaryDirectory() as t:
 p=pathlib.Path(t);mp3=p/"test.mp3"
 subprocess.run(["ffmpeg","-v","error","-y","-f","lavfi","-i","sine=frequency=450:duration=1","-c:a","libmp3lame",str(mp3)],check=True)
 calls=[]
 mod.story=lambda:[("intro_0","control","Test line")]
 mod.EFFECTS={"sfx_signal":(3,"Test sound")}
 mod.voices=lambda key:{"control":"mockvoice"}
 def mock(key,path,data=None):
  calls.append((path,data))
  return mp3.read_bytes(),"1"
 mod.request=mock;os.environ["ELEVENLABS_API_KEY"]="test-placeholder-not-a-credential"
 sys.argv=["render_elevenlabs.py","--generate","--out",str(p/"pack")];mod.main()
 manifest=(p/"pack/assets/audio_pack.js").read_text();assert "voice_intro_0.ogg" in manifest and "sfx_signal" in manifest
 assert len(calls)==2 and all(mod.duration(x)>.25 for x in (p/"pack/assets/audio").glob("*.ogg"))
print("RENDERER TEST PASS: simulated HTTP/audio responses, validated audio and manifest, no external API request.")
