const A=require("node:assert/strict"),D=require("../assets/story"),fs=require("fs"),path=require("path"),cp=require("child_process"),vm=require("vm"),base=path.resolve(__dirname,"../assets");
const context={window:{}};vm.runInNewContext(fs.readFileSync(path.join(base,"audio_pack.js"),"utf8"),context);const pack=context.window.AbyssAudioPack;
const images=[...new Set(Object.values(D.scenes).map(s=>s.img))];
const cues=["signal","blackout","door","contact","radio","dock","ascent","warning"];
function duration(f){return Number(cp.execFileSync("ffprobe",["-v","error","-show_entries","format=duration","-of","csv=p=0",path.join(base,"audio",f)],{encoding:"utf8"}))}
for(let a of images){A(duration("amb_"+a+".ogg")>10,"ambience "+a)}
for(let a of cues){A(duration("sfx_"+a+".ogg")>0.5,"cue "+a)}
for(let [id,file] of Object.entries(pack.voices)){A(/^voice_[a-z_]+_[0-9]+\.ogg$/.test(file));let parts=id.split("_");let index=Number(parts.pop());A(D.scenes[parts.join("_")].lines[index]);A(duration(file)>0.25)}
const allDialogueIds=Object.entries(D.scenes).flatMap(([scene,s])=>s.lines.map((_,i)=>scene+"_"+i));
A.equal(pack.source,"elevenlabs");
A.deepEqual(Object.keys(pack.voices).sort(),allDialogueIds.sort(),"Every story line must have a recording");
if(process.argv.includes("--require-elevenlabs")){A.equal(pack.source,"elevenlabs");const original=Object.entries(D.scenes).filter(([id])=>!["hydrophone","surveillance","pressure","medbay","archive","blackbox","conflict"].includes(id)).flatMap(([scene,s])=>s.lines.map((_,i)=>scene+"_"+i));A.equal(original.length,52);for(const id of original)A(pack.voices[id],"original dialogue preserved: "+id);if(process.argv.includes("--require-new-voices")){const ids=Object.entries(D.scenes).flatMap(([scene,s])=>s.lines.map((_,i)=>scene+"_"+i));A.deepEqual(Object.keys(pack.voices).sort(),ids.sort())}if(process.argv.includes("--require-elevenlabs-sfx"))A.deepEqual(Array.from(pack.generatedEffects).sort(),cues.map(x=>"sfx_"+x).sort(),"complete generated sound effects");}
A(duration("depth.ogg")>20);A(duration("pressure.ogg")>20);for(const n of ["title","mystery","crisis","escape","resolve","dread"])A(duration("score_"+n+".mp3")>19);for(const n of ["confirm","error","tick","impact","pulse","success","reveal","breach"])A(duration("fx_"+n+".mp3")>.15);
vm.runInNewContext(fs.readFileSync(path.join(base,"director_pack.js"),"utf8"),context);const director=context.window.AbyssDirectorPack;A.equal(director.source,"elevenlabs");const epilogueIds=Object.entries(D.finales).flatMap(([key,e])=>e.beats.map((_,i)=>key+"_"+i));A.deepEqual(Object.keys(director.endingVoices).sort(),epilogueIds.sort());for(const [id,file] of Object.entries(director.endingVoices)){A.equal(file,"voice_epilogue_"+id+".ogg");A(duration(file)>.25)}A.deepEqual(Array.from(director.generatedEffects).sort(),["fx_disconnect","fx_groan","fx_presence","fx_rushing"]);for(const n of director.generatedEffects)A(duration(n+".ogg")>2);console.log("DIRECTOR PASS: all 21 epilogue narrations and 4 cinematic SFX");
console.log("AUDIO PASS:",images.length,"ambiences,",cues.length,"effects, 6 new music loops + 8 action cues,",Object.keys(pack.voices).length,"recorded dialogue clips (complete)");

for(const name of ["corridor","organism","dock"]){const meta=JSON.parse(cp.execFileSync("ffprobe",["-v","error","-show_streams","-show_format","-of","json",path.join(base,"video",name+".mp4")],{encoding:"utf8"}));A.equal(meta.streams[0].codec_name,"h264");A(Number(meta.format.duration)>=7.9);A(meta.streams[0].width===960)}console.log("MOTION PASS · 3 offline H.264 loops");
A(duration("fx_creature.ogg") >= 7.9, "new creature effect");
for(const name of ["archive","medbay"]){
 const meta=JSON.parse(cp.execFileSync("ffprobe",["-v","error","-show_streams","-show_format","-of","json",
 path.join(base,"video",name+".mp4")],{encoding:"utf8"}));
 A.equal(meta.streams[0].codec_name,"h264"); A(Number(meta.format.duration)>=5.9);
 A.equal(meta.streams[0].width,960);
 A.equal(meta.streams.length,1,"camera loop silent (separate sound mix)");
 A(fs.statSync(path.join(base,"img",name+".jpg")).size>10000);
}
console.log("SURVIVAL MEDIA PASS: creature effect and two new cinematic camera loops");
A(duration("fx_glass.ogg") >= 4.9, "timed creature impact");
A(fs.statSync(path.join(base,"img","creature.png")).size>10000, "moving creature sprite");
console.log("HORROR MEDIA PASS: new glass impact and alpha creature asset");
