/* Local punch clock — no background activity needed; persists timestamps and measures elapsed time. */
(function(root,factory){const api=factory(typeof module==="object"&&module.exports?require("./model"):root.Pilot);if(typeof module==="object"&&module.exports)module.exports=api;else root.PilotPunch=api})(typeof globalThis!=="undefined"?globalThis:this,function(P){
"use strict";
function localDate(ms){const d=new Date(ms);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-")}
function localClock(ms){const d=new Date(ms);return String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0")}
function begin(state,id,now=Date.now()){if(state.settings.punch)throw Error("Eine Stempeluhr läuft bereits.");const date=localDate(now),e=id?state.entries.find(e=>e.id===id):null;if(id&&(!e||e.kind!=="work"||e.date!==date||e.actual))throw Error("Bitte einen heutigen noch nicht erfassten Dienst wählen.");state.settings.punch=P.cleanPunch({entryId:id||"",date,start:now,paused:0,pauseStart:null});}
function checked(state,now){const p=P.cleanPunch(state.settings.punch);if(!p)throw Error("Keine laufende Stempeluhr.");if(now<p.start||p.pauseStart!==null&&now<p.pauseStart||now-p.start>=86400000||now-p.start<p.paused)throw Error("Zeitabweichung oder mehr als 24 Stunden. Bitte Ist-Zeiten manuell erfassen und Stempeluhr zurücksetzen.");return p}
function pause(state,now=Date.now()){const p=checked(state,now);if(p.pauseStart!==null)throw Error("Pause läuft bereits.");p.pauseStart=now;state.settings.punch=p}
function resume(state,now=Date.now()){const p=checked(state,now);if(p.pauseStart===null)throw Error("Keine aktive Pause.");p.paused+=now-p.pauseStart;p.pauseStart=null;state.settings.punch=P.cleanPunch(p)}
function elapsed(p,now=Date.now()){if(!p)return {work:0,pause:0,total:0};const total=Math.max(0,now-p.start),pauses=Math.min(total,Math.max(0,p.paused+(p.pauseStart!==null?now-p.pauseStart:0)));return {work:total-pauses,pause:pauses,total}}
function finish(state,now=Date.now()){
 const p=checked(state,now),t=elapsed(p,now),start=localClock(p.start),end=localClock(now);
 if(t.total<60000||start===end||t.work<60000)throw Error("Mindestens eine Minute Arbeitszeit nötig. Bitte später ausstempeln.");
 const span=P.duration(start,end,0),br=Math.min(span-1,Math.round(t.pause/60000)),net=Math.round(t.work/60000),correction=net-(span-br),actual={start,end,break:br,correction};
 if(Math.abs(correction)>720||net>1440)throw Error("Uhrzeitabweichung zu groß. Bitte manuell erfassen.");
 let e=p.entryId?state.entries.find(x=>x.id===p.entryId):null;
 if(p.entryId&&(!e||e.actual||e.kind!=="work"||e.date!==p.date))throw Error("Der gewählte Dienst wurde verändert oder bereits erfasst. Bitte Ist-Zeit manuell sichern.");
 if(!e)e={date:p.date,name:"Ungeplanter Dienst",short:"ZEIT",kind:"work",start,end,break:br,color:P.COLORS[0],note:"Per Stempeluhr erfasst."};
 const out=P.upsert(state,{...e,actual});state.settings.punch=null;return out;
}
return {begin,pause,resume,elapsed,finish,localClock,localDate};
});
