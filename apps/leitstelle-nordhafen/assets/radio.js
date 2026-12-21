/* All resources are local. Prefer an offline German Android voice, otherwise bundled clips. */
(function(){
"use strict";
let settings={music:true,radio:true},queue=[],current=null,serial=0,ctx=null,armed=false,active=false,timer=null,clip=null;
try{Object.assign(settings,JSON.parse(localStorage.getItem("midnox.nordhafen.audio")||"{}"));if(localStorage.getItem("midnox.leitstelle.nordhafen.sound")==="off"&&!localStorage.getItem("midnox.nordhafen.audio"))settings.radio=settings.music=false}catch{}
const music=new Audio("audio/music.ogg");music.loop=true;music.preload="none";music.volume=.28;
function sync(){music.volume=current?.10:.28;if(armed&&active&&settings.music&&!document.hidden)music.play().catch(()=>{});else music.pause();}
function noise(end=false){if(!settings.radio||!armed||document.hidden)return;try{ctx=ctx||new (window.AudioContext||window.webkitAudioContext)();ctx.resume().catch(()=>{});let duration=end?.075:.16,n=Math.floor(ctx.sampleRate*duration),buf=ctx.createBuffer(1,n,ctx.sampleRate),x=buf.getChannelData(0);for(let i=0;i<n;i++)x[i]=(Math.random()*2-1)*Math.pow(1-i/n,.6);let src=ctx.createBufferSource(),bp=ctx.createBiquadFilter(),g=ctx.createGain();src.buffer=buf;bp.type="bandpass";bp.frequency.value=1700;bp.Q.value=.7;g.gain.value=.19;src.connect(bp);bp.connect(g);g.connect(ctx.destination);src.start();let o=ctx.createOscillator(),og=ctx.createGain();o.frequency.value=end?960:860;og.gain.setValueAtTime(.035,ctx.currentTime);og.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+.075);o.connect(og);og.connect(ctx.destination);o.start();o.stop(ctx.currentTime+.075)}catch{}}
function done(id){if(!current||current.id!==id)return;clearTimeout(timer);clip=null;noise(true);current=null;sync();setTimeout(next,180);}
function fallback(id){if(!current||current.id!==id)return;clearTimeout(timer);const file=current.m.clip;if(!/^[a-z_]+$/.test(file||"")){done(id);return;}clip=new Audio("audio/"+file+".ogg");clip.volume=.92;clip.onended=()=>done(id);clip.onerror=()=>done(id);timer=setTimeout(()=>{if(clip)clip.pause();done(id)},18000);clip.play().catch(()=>done(id));}
window.NordhafenSpeechResult=(id,status)=>{if(!current||current.id!==id)return;if(status==="fallback")fallback(id);else done(id)};
function next(){if(current||!active||!armed||!settings.radio||document.hidden||!queue.length)return;const m=queue.shift(),id=++serial;current={id,m};sync();noise();setTimeout(()=>{if(!current||current.id!==id)return;try{if(window.AndroidLeitstelle?.speak?.(id,m.speaker,m.text)){timer=setTimeout(()=>{window.AndroidLeitstelle?.stopSpeech?.();fallback(id)},20000);return;}}catch{}fallback(id)},140);}
function stop(){queue=[];clearTimeout(timer);if(clip){clip.pause();clip=null;}current=null;try{window.AndroidLeitstelle?.stopSpeech?.()}catch{}sync();}
function unlock(){if(!armed){armed=true;try{ctx=new(window.AudioContext||window.webkitAudioContext)();ctx.resume().catch(()=>{})}catch{}}sync();next();}
function setActive(on){active=on;if(!on)stop();else{sync();next()}}
function offer(messages){if(!settings.radio)return;queue.push(...messages);if(queue.length>18)queue=queue.slice(-18);next();}
function toggle(key){settings[key]=!settings[key];try{localStorage.setItem("midnox.nordhafen.audio",JSON.stringify(settings))}catch{}if(!settings.radio)stop();sync();return settings[key]}
document.addEventListener("visibilitychange",()=>{if(document.hidden){stop();music.pause();}else sync()});
window.Radio={unlock,setActive,offer,toggle,settings,stop,sync,playing:()=>!!current};
})();
