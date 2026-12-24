const assert=require("node:assert/strict"),fs=require('fs'),vm=require('vm');
let box={window:{}};vm.runInNewContext(fs.readFileSync("assets/episode-audio.js","utf8"),box);
const pack=box.window.EpisodeAudio;
const all=require("../tools/dialogue061.json").concat(require("../tools/alternatives.json"));
const night=require("../assets/night-story.js");
assert.equal(Object.keys(pack.voices).length,48);
assert.equal(Object.keys(pack.four).length,81);
for(const [id,role,text] of all){
 const name='voice_'+id+'.ogg';
 if(id.startsWith('four_')){assert.equal(pack.four[text][0],name);assert(pack.four[text][1]>250)}
 else if(id.includes("_alt_")){const [key,index]=id.split("_alt_");assert.equal(pack.voices[id],name);assert.equal(night.scenes[key].answers[index],text)}
 else{const [key,index]=id.split('_');assert.equal(pack.voices[id],name);assert.equal(night.scenes[key].lines[index].text,text)}
 assert(fs.statSync("assets/audio/"+name).size>500)
}
console.log("PASS 129 episode voice assignments");
