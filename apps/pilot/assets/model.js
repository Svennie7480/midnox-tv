/* MIDNOX SchichtPilot — local data model, no network dependencies. */
(function(root,factory){const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;else root.Pilot=api})(typeof globalThis!=="undefined"?globalThis:this,function(){
"use strict";
const VERSION=1, STORE_KEY="midnox.pilot.v1", KINDS=["work","vacation","sick","off"];
const COLORS=["#31b5bd","#eab45f","#967cf2","#56c78e","#ed8384","#8da5ba","#5993e6"];
const TEMPLATES=[
{id:"early",name:"Frühdienst",short:"F",color:COLORS[0],kind:"work",start:"05:30",end:"13:30",break:30},
{id:"late",name:"Spätdienst",short:"S",color:COLORS[1],kind:"work",start:"13:30",end:"21:30",break:30},
{id:"night",name:"Nachtdienst",short:"N",color:COLORS[2],kind:"work",start:"21:30",end:"05:30",break:30},
{id:"free",name:"Frei",short:"Frei",color:COLORS[5],kind:"off"},
{id:"vac",name:"Urlaub",short:"U",color:COLORS[3],kind:"vacation",units:1,credit:0},
{id:"sick",name:"Krank",short:"K",color:COLORS[4],kind:"sick",credit:0}
];
const clone=x=>JSON.parse(JSON.stringify(x));
function safeText(v,max=100){return String(v??"").trim().slice(0,max)}
function id(){return (typeof crypto!=="undefined"&&crypto.randomUUID)?crypto.randomUUID():Date.now().toString(36)+"-"+Math.random().toString(36).slice(2)}
function isoDate(d){return String(d.getFullYear()).padStart(4,"0")+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")}
function today(){return isoDate(new Date())}
function parseDate(s){if(typeof s!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(s))return null;const [y,m,d]=s.split("-").map(Number);if(y<1900||y>2200)return null;const date=new Date(Date.UTC(y,m-1,d));return date.getUTCFullYear()===y&&date.getUTCMonth()===m-1&&date.getUTCDate()===d?date:null}
function fromUTC(d){return d.toISOString().slice(0,10)}
function addDays(s,n){const d=parseDate(s);if(!d)throw new Error("Ungültiges Datum");d.setUTCDate(d.getUTCDate()+n);return fromUTC(d)}
function monthShift(month,n){if(!/^\d{4}-\d{2}$/.test(month)||!parseDate(month+"-01"))throw new Error("Ungültiger Monat");const d=parseDate(month+"-01");d.setUTCMonth(d.getUTCMonth()+n);return fromUTC(d).slice(0,7)}
function monthDays(month){return parseDate(monthShift(month,1)+"-01").getTime()/86400000-parseDate(month+"-01").getTime()/86400000}
function calendar(month){const first=month+"-01",dow=(parseDate(first).getUTCDay()+6)%7,days=monthDays(month),size=Math.ceil((dow+days)/7)*7;return Array.from({length:size},(_,i)=>addDays(first,i-dow))}
function clock(s){if(typeof s!=="string"||!/^([01]\d|2[0-3]):[0-5]\d$/.test(s))throw new Error("Bitte gültige Uhrzeiten eingeben.");const [h,m]=s.split(":").map(Number);return h*60+m}
function whole(n,min,max,label){if(n===""||n===null||typeof n==="boolean"||!Number.isFinite(Number(n))||!Number.isInteger(Number(n))||Number(n)<min||Number(n)>max)throw new Error(label+" ist ungültig.");return Number(n)}
function duration(start,end,brk){const a=clock(start),b=clock(end),span=(b-a+1440)%1440;if(!span)throw new Error("Beginn und Ende müssen unterschiedlich sein.");const pause=whole(brk,0,1439,"Pause");if(pause>=span)throw new Error("Die Pause muss kürzer als der Dienst sein.");return span-pause}
function hoursInput(v, max=744, min=0){if(v===null||v===undefined||String(v).trim()==="")return null;
const s=String(v).trim().replace(",",".");if(!/^-?\d+(?:\.\d{1,2})?$/.test(s))throw new Error("Bitte Stunden als Zahl eingeben (z. B. 7,5).");const num=Number(s);if(num<min||num>max)throw new Error("Stundenzahl liegt außerhalb des gültigen Bereichs.");return Math.round(num*60)}
function formatMinutes(m,sign=false){if(m==null)return "—";const v=Math.abs(Math.round(m)),prefix=m<0?"−":sign&&m>0?"+":"";return prefix+Math.floor(v/60)+" h "+String(v%60).padStart(2,"0")+" min"}
function decimalHours(m){if(m==null)return "";return String(Math.round(m/60*100)/100).replace(".",",")}
const INSIGHT_DEFAULTS={rateCents:null,nightPct:0,sundayPct:0,holidayPct:0,nightStart:"22:00",nightEnd:"06:00",stack:"sum",region:"DE",extraHolidays:[],restMinutes:660,includeSplit:false};
function cleanInsights(raw){
 const x={...clone(INSIGHT_DEFAULTS),...(raw||{})},out={};
 out.rateCents=x.rateCents===null?null:whole(x.rateCents,0,100000,"Stundenlohn (Cent)");
 for(const k of ["nightPct","sundayPct","holidayPct"])out[k]=whole(x[k],0,500,"Zuschlag");
 clock(x.nightStart);clock(x.nightEnd);if(x.nightStart===x.nightEnd)throw Error("Nachtzeit: Beginn und Ende müssen unterschiedlich sein.");
 out.nightStart=x.nightStart;out.nightEnd=x.nightEnd;
 if(!["sum","highest"].includes(x.stack)||!["DE","SH","custom"].includes(x.region))throw Error("Ungültige Zuschlags- oder Feiertagseinstellung.");
 out.stack=x.stack;out.region=x.region;
 if(!Array.isArray(x.extraHolidays)||x.extraHolidays.length>500||x.extraHolidays.some(d=>!parseDate(d)))throw Error("Ungültiges Feiertagsdatum.");
 out.extraHolidays=[...new Set(x.extraHolidays)].sort();
 out.restMinutes=whole(x.restMinutes,0,2880,"Ruhezeit-Schwelle");out.includeSplit=x.includeSplit===true;
 return out;
}
function cleanPunch(x){
 if(x==null)return null;
 if(!x||!parseDate(x.date)||typeof x.entryId!=="string"||x.entryId.length>80||!Number.isSafeInteger(x.start)||x.start<=0||!Number.isSafeInteger(x.paused)||x.paused<0||x.paused>=86400000||!(x.pauseStart===null||Number.isSafeInteger(x.pauseStart)&&x.pauseStart>=x.start))throw Error("Ungültige Stempeluhr-Sicherung.");
 return {entryId:x.entryId,date:x.date,start:x.start,paused:x.paused,pauseStart:x.pauseStart};
}
function cleanTheme(x){return ["system","light","dark"].includes(x)?x:"system"}
function makeState(){return {version:VERSION,entries:[],templates:clone(TEMPLATES),settings:{targets:{},opening:{},vacation:{},insights:cleanInsights(),theme:"system",punch:null,autoApply:true}}}
function cleanTemplate(t){
if(!t||!KINDS.includes(t.kind))throw new Error("Ungültige Vorlage.");
const result={id:safeText(t.id,80)||id(),name:safeText(t.name,50),short:safeText(t.short,5),kind:t.kind,color:COLORS.includes(t.color)?t.color:COLORS[5]};
if(!result.name||!result.short)throw new Error("Name und Kürzel fehlen.");
if(t.kind==="work"){duration(t.start,t.end,t.break);Object.assign(result,{start:t.start,end:t.end,break:Number(t.break)})}
if(t.kind==="vacation"){result.units=Number(t.units??1);if(![0.5,1].includes(result.units))throw new Error("Urlaub: 0,5 oder 1 Tag wählen.");}
if(["vacation","sick"].includes(t.kind))result.credit=whole(t.credit??0,0,1440,"Gutschrift");
return result}
function validateEntry(e){
if(!e||!parseDate(e.date)||!KINDS.includes(e.kind))throw new Error("Datum oder Diensttyp ungültig.");
const x={id:safeText(e.id,80)||id(),date:e.date,name:safeText(e.name,50),short:safeText(e.short,5),kind:e.kind,color:COLORS.includes(e.color)?e.color:COLORS[5],note:safeText(e.note,600),templateId:safeText(e.templateId,80)};
if(!x.name||!x.short)throw new Error("Name und Kürzel fehlen.");
if(e.source==='perdis'&&/^[0-9a-f]{64}$/.test(e.sourceKey||'')&&parseDate(e.sourceDate)){x.source='perdis';x.sourceKey=e.sourceKey;x.sourceDate=e.sourceDate;if(e.perdisEdited===true)x.perdisEdited=true;}
if(x.kind==="work"){duration(e.start,e.end,e.break);Object.assign(x,{start:e.start,end:e.end,break:Number(e.break),actual:null});if(e.pauseUnknown===true)x.pauseUnknown=true;
if(e.actual){const a=e.actual,base=duration(a.start,a.end,a.break),correction=whole(a.correction??0,-720,720,"Korrektur");if(base+correction<0||base+correction>1440)throw new Error("Korrigierte Ist-Zeit ungültig.");x.actual={start:a.start,end:a.end,break:Number(a.break),correction};}
}else if(x.kind==="vacation"||x.kind==="sick"){x.credit=whole(e.credit??0,0,1440,"Gutschrift");x.confirmed=e.confirmed===true;if(x.kind==="vacation"){x.units=Number(e.units??1);if(![0.5,1].includes(x.units))throw new Error("Urlaub: 0,5 oder 1 Tag wählen.");}}
return x}
function fromTemplate(t,date){return validateEntry({...clone(t),id:id(),date,templateId:t.id,note:"",actual:null,confirmed:false})}
function workRange(e,actual=false){if(e.kind!=="work"||actual&&!e.actual)return null;const a=actual?e.actual:e;const d=parseDate(e.date).getTime()/60000,start=clock(a.start),end=clock(a.end);return [d+start,d+end+(end<start?1440:0)]}
function conflicts(entries,e){
for(const x of entries){if(x.id===e.id)continue;
for(const actual of [false,true]){const a=workRange(x,actual),b=workRange(e,actual);if(a&&b&&Math.max(a[0],b[0])<Math.min(a[1],b[1]))return "Dieser Dienst überschneidet sich mit „"+x.name+"“ ("+x.date+").";}
if(x.date===e.date&&x.kind==="off"&&e.kind!=="off"||x.date===e.date&&e.kind==="off")return "Für diesen Tag ist bereits ein Dienst oder ein freier Tag eingetragen.";
if(x.date===e.date&&x.kind==="vacation"&&e.kind==="vacation"&&x.units+e.units>1)return "Maximal ein Urlaubstag pro Datum.";
if(x.date===e.date&&x.kind==="sick"&&e.kind==="sick")return "Krankheit ist bereits eingetragen.";
}
if(e.kind==="vacation"&&entries.filter(x=>x.id!==e.id&&x.date===e.date&&x.kind==="vacation").reduce((n,x)=>n+x.units,0)+e.units>1)return "Maximal ein Urlaubstag pro Datum.";
return ""}
function upsert(state,entry){const e=validateEntry(entry),error=conflicts(state.entries,e);if(error)throw new Error(error);const idx=state.entries.findIndex(x=>x.id===e.id);if(idx<0)state.entries.push(e);else state.entries[idx]=e;return e}
function datesBetween(start,end,max=366){if(!parseDate(start)||!parseDate(end)||start>end)throw new Error("Ungültiger Zeitraum.");const n=(parseDate(end)-parseDate(start))/86400000+1;if(n>max)throw new Error("Maximal "+max+" Tage auf einmal.");return Array.from({length:n},(_,i)=>addDays(start,i))}
function patternPreview(state,start,end,pattern){if(!Array.isArray(pattern)||!pattern.length||pattern.length>28)throw new Error("Muster benötigt 1–28 Positionen.");
const copy=state.entries.slice(),newEntries=[];let skipped=0,empty=0;datesBetween(start,end).forEach((date,i)=>{const tid=pattern[i%pattern.length];if(!tid){empty++;return;}const t=state.templates.find(x=>x.id===tid);if(!t)throw new Error("Eine Vorlage fehlt.");if(copy.some(x=>x.date===date)){skipped++;return;}const e=fromTemplate(t,date);if(conflicts(copy,e)){skipped++;return;}copy.push(e);newEntries.push(e)});return {entries:newEntries,skipped,empty}}
function entriesOn(state,date){return state.entries.filter(x=>x.date===date).sort((a,b)=>(a.start||"00:00").localeCompare(b.start||"00:00")||a.name.localeCompare(b.name))}
function planMinutes(e){return e.kind==="work"?(e.pauseUnknown?null:duration(e.start,e.end,e.break)):e.credit||0}
function actualMinutes(e){return e.kind==="work"&&e.actual?duration(e.actual.start,e.actual.end,e.actual.break)+e.actual.correction:0}
function stats(state,month){
const entries=state.entries.filter(x=>x.date.slice(0,7)===month),work=entries.filter(x=>x.kind==="work"),abs=entries.filter(x=>["vacation","sick"].includes(x.kind));
const planned=entries.reduce((s,e)=>s+planMinutes(e),0),actual=work.reduce((s,e)=>s+actualMinutes(e),0),credits=abs.reduce((s,e)=>s+(e.confirmed?e.credit:0),0),target=state.settings.targets[month]??null,opening=state.settings.opening[month]??null;
return {planned,actual,credits,accounted:actual+credits,target,opening,balance:target===null?null:actual+credits-target,totalBalance:target===null||opening===null?null:opening+actual+credits-target,unknown:work.filter(e=>e.pauseUnknown).length,workDays:new Set(work.map(e=>e.date)).size,workEntries:work.length,recorded:work.filter(e=>e.actual).length,unrecorded:work.filter(e=>!e.actual).length,entries}}
function vacation(state,year,now=today()){
year=String(year);const e=state.entries.filter(x=>x.kind==="vacation"&&x.date.slice(0,4)===year);const used=e.filter(x=>x.confirmed&&x.date<=now).reduce((s,x)=>s+x.units,0),planned=e.reduce((s,x)=>s+x.units,0)-used;
const cfg=state.settings.vacation[year]||{};const allot=cfg.allot??null,carry=cfg.carry??0;return {used,planned,allot,carry,remaining:allot===null?null:allot+carry-used-planned,entries:e.sort((a,b)=>a.date.localeCompare(b.date))}}
function parseBackup(raw){
let data;try{data=typeof raw==="string"?JSON.parse(raw):raw}catch{throw new Error("Ungültige JSON-Datei.")}
if(!data||data.version!==VERSION||!Array.isArray(data.entries)||!Array.isArray(data.templates)||data.entries.length>20000||data.templates.length>100)throw new Error("Keine kompatible SchichtPilot-Sicherung.");
const s=makeState();s.entries=[];s.templates=[];const tids=new Set(),ids=new Set();
for(const t of data.templates){const x=cleanTemplate(t);if(tids.has(x.id))throw new Error("Doppelte Vorlagen-ID.");tids.add(x.id);s.templates.push(x);}
for(const e of data.entries){const x=validateEntry(e);if(ids.has(x.id))throw new Error("Doppelte Dienst-ID.");ids.add(x.id);s.entries.push(x);}
const st=data.settings||{};for(const [m,v] of Object.entries(st.targets||{})){if(parseDate(m+"-01"))s.settings.targets[m]=whole(v,0,44640,"Monatssoll");}
for(const [m,v] of Object.entries(st.opening||{})){if(parseDate(m+"-01"))s.settings.opening[m]=whole(v,-600000,600000,"Anfangssaldo");}
for(const [y,v] of Object.entries(st.vacation||{})){if(/^\d{4}$/.test(y)&&Number(y)>=1900&&Number(y)<=2200){
const allot=Number(v.allot),carry=Number(v.carry??0);if(v.allot===null||!Number.isFinite(allot)||allot<0||allot>366||!Number.isFinite(carry)||carry<0||carry>366||!Number.isInteger(allot*2)||!Number.isInteger(carry*2))throw new Error("Ungültiges Urlaubskonto.");s.settings.vacation[y]={allot,carry};}}
s.settings.insights=cleanInsights(st.insights);s.settings.theme=cleanTheme(st.theme);s.settings.punch=cleanPunch(st.punch);s.settings.autoApply=st.autoApply!==false;
return s}
function csvCell(v){let s=String(v??"");if(/^[=+\-@\t\r]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'}
function csv(state,month){const rows=[["Datum","Dienst","Typ","Plan Beginn","Plan Ende","Plan Pause (min)","Plan (min)","Ist Beginn","Ist Ende","Ist Pause (min)","Korrektur (min)","Ist Arbeit (min)","Ist Gutschrift (min)","Urlaubstage","Notiz","Kürzel"]];
for(const e of stats(state,month).entries.sort((a,b)=>a.date.localeCompare(b.date)||(a.start||"").localeCompare(b.start||""))){rows.push([e.date,e.name,e.kind,e.start,e.end,e.pauseUnknown?"":e.break,planMinutes(e),e.actual?.start,e.actual?.end,e.actual?.break,e.actual?.correction,e.actual?actualMinutes(e):"",e.confirmed?e.credit||0:"",e.units??"",e.note,e.short])}
return "\uFEFF"+rows.map(r=>r.map(csvCell).join(";")).join("\r\n")}
return {VERSION,STORE_KEY,INSIGHT_DEFAULTS,cleanInsights,cleanPunch,cleanTheme,KINDS,COLORS,TEMPLATES,clone,id,today,parseDate,addDays,monthShift,calendar,monthDays,clock,duration,hoursInput,formatMinutes,decimalHours,makeState,cleanTemplate,validateEntry,fromTemplate,conflicts,upsert,datesBetween,patternPreview,entriesOn,planMinutes,actualMinutes,stats,vacation,parseBackup,csv}
});
