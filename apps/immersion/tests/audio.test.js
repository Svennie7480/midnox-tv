const A=require("node:assert/strict"),D=require("../assets/story"),fs=require("fs"),path=require("path"),cp=require("child_process"),vm=require("vm"),base=path.resolve(__dirname,"../assets");
const context={window:{}};vm.runInNewContext(fs.readFileSync(path.join(base,"audio_pack.js"),"utf8"),context);const pack=context.window.AbyssAudioPack;
const images=[...new Set(Object.values(D.scenes).map(s=>s.img))];
const cues=["signal","blackout","door","contact","radio","dock","ascent","warning"];
function duration(f){return Number(cp.execFileSync("ffprobe",["-v","error","-show_entries","format=duration","-of","csv=p=0",path.join(base,"audio",f)],{encoding:"utf8"}))}
for(let a of images){A(duration("amb_"+a+".ogg")>10,"ambience "+a)}
for(let a of cues){A(duration("sfx_"+a+".ogg")>0.5,"cue "+a)}
for(let [id,file] of Object.entries(pack.voices)){A(/^voice_[a-z_]+_[0-9]+\.ogg$/.test(file));let parts=id.split("_");let index=Number(parts.pop());A(D.scenes[parts.join("_")].lines[index]);A(duration(file)>0.25)}
if(process.argv.includes("--require-elevenlabs")){A.equal(pack.source,"elevenlabs");const ids=Object.entries(D.scenes).flatMap(([scene,s])=>s.lines.map((_,i)=>scene+"_"+i));A.deepEqual(Object.keys(pack.voices).sort(),ids.sort(),"complete recording manifest");if(process.argv.includes("--require-elevenlabs-sfx"))A.deepEqual(Array.from(pack.generatedEffects).sort(),cues.map(x=>"sfx_"+x).sort(),"complete generated sound effects");}
A(duration("depth.ogg")>20);A(duration("pressure.ogg")>20);
console.log("AUDIO PASS:",images.length,"ambiences,",cues.length,"effects, 2 music loops,",Object.keys(pack.voices).length,"actual recorded dialogue clips (device fallback for missing clips)");
