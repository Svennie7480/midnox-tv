/* SchichtPilot 0.5: local, deterministic analytics. Wall-clock intervals, not a payroll/legal engine. */
(function(root,factory){const api=factory(typeof module==="object"&&module.exports?require("./model"):root.Pilot);if(typeof module==="object"&&module.exports)module.exports=api;else root.PilotInsights=api})(typeof globalThis!=="undefined"?globalThis:this,function(P){
"use strict";
const DAY=1440, minute=d=>P.parseDate(d).getTime()/60000, iso=n=>new Date(n*60000).toISOString().slice(0,10), dow=d=>P.parseDate(d).getUTCDay(), weekend=d=>[0,6].includes(dow(d)), sum=(a,f)=>a.reduce((n,x)=>n+f(x),0);
const pad=n=>String(n).padStart(2,"0");
const cfg=s=>P.cleanInsights(s.settings.insights);
function easter(y){ // Gregorian computus
 const a=y%19,b=Math.floor(y/100),c=y%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),v=h+l-7*m+114;
 return y+"-"+pad(Math.floor(v/31))+"-"+pad(v%31+1);
}
function holidays(year,c){
 year=Number(year);const map=new Map();
 if(c.region!=="custom"){
  for(const [d,name] of [["01-01","Neujahr"],["05-01","Tag der Arbeit"],["10-03","Tag der Deutschen Einheit"],["12-25","1. Weihnachtstag"],["12-26","2. Weihnachtstag"]])map.set(year+"-"+d,name);
  const e=easter(year);for(const [d,name] of [[-2,"Karfreitag"],[1,"Ostermontag"],[39,"Christi Himmelfahrt"],[50,"Pfingstmontag"]])map.set(P.addDays(e,d),name);
  if(c.region==="SH"&&year>=2018)map.set(year+"-10-31","Reformationstag");
 }
 for(const d of c.extraHolidays)if(d.startsWith(String(year)+"-")&&!map.has(d))map.set(d,"Eigener Feiertag");
 return map;
}
function range(e,actual=false){const a=actual?e.actual:e;if(!a||e.kind!=="work")return null;const start=minute(e.date)+P.clock(a.start),end=minute(e.date)+P.clock(a.end)+(a.end<a.start?DAY:0);return {start,end,e,span:end-start};}
function slices(r,c,holiday){
 const ns=P.clock(c.nightStart),ne=P.clock(c.nightEnd),night=t=>ns<ne?t>=ns&&t<ne:t>=ns||t<ne,parts=[];
 for(let pos=r.start;pos<r.end;){const base=Math.floor(pos/DAY)*DAY,t=pos-base,edge=Math.min(r.end,base+DAY,...[ns,ne].filter(n=>n>t).map(n=>base+n)),date=iso(pos);parts.push({date,minutes:edge-pos,night:night(t),sunday:dow(date)===0,holiday:holiday(date)});pos=edge;}
 return parts;
}
function setOfRows(rows,kind){return new Set(rows.filter(e=>e.kind===kind).map(e=>e.date))}
function longestRun(dates){const sorted=[...dates].sort();let best=0,n=0,last=null;for(const d of sorted){n=last&&P.addDays(last,1)===d?n+1:1;best=Math.max(best,n);last=d;}return best;}
function stats(state,year){
 const y=String(year),start=y+"-01-01",end=y+"-12-31",c=cfg(state),hm=holidays(year,c),prev=Number(year)>1900?Number(year)-1:null;
 const all=state.entries.filter(e=>e.kind==="work"),work=all.filter(e=>e.date.startsWith(y+"-")),rows=state.entries.filter(e=>e.date.startsWith(y+"-")),days=setOfRows(rows,"work"),off=setOfRows(rows,"off"),sick=setOfRows(rows,"sick");
 const touched=new Set(),holidayDays=new Set(),workedWeekendDays=new Set(),nightEntries=new Set(),saturday=new Set(),sunday=new Set(),sickPast=new Set(),vacFull=new Map(),types=new Map(),codes=new Map();
 let nightMinutes=0,holidayMinutes=0,weekendMinutes=0;
 for(const e of all){if(e.date<start&&e.date!==P.addDays(start,-1)||e.date>end)continue;const r=range(e),parts=slices(r,c,d=>hm.has(d));for(const p of parts){if(!p.date.startsWith(y+"-"))continue;touched.add(p.date);if(p.night){nightMinutes+=p.minutes;nightEntries.add(e.id);}if(p.holiday){holidayMinutes+=p.minutes;holidayDays.add(p.date);}if(weekend(p.date)){weekendMinutes+=p.minutes;workedWeekendDays.add(p.date);(dow(p.date)===6?saturday:sunday).add(p.date);}}}
 for(const e of rows){if(e.kind==="vacation")vacFull.set(e.date,(vacFull.get(e.date)||0)+e.units);if(e.kind==="sick"&&e.date<=P.today())sickPast.add(e.date);}
 for(const e of work){const key=e.short+" · "+e.name;if(!codes.has(key))codes.set(key,{name:key,count:0,net:0,unknown:0});let x=codes.get(key);x.count++;if(e.pauseUnknown)x.unknown++;else x.net+=P.planMinutes(e);
  const r=range(e),isNight=slices(r,c,()=>false).some(p=>p.night),t=P.clock(e.start),kind=isNight?"Nachtanteil":t<540?"Früh (vor 9 Uhr)":t>=720?"Spät (ab 12 Uhr)":"Tag (9–12 Uhr)";types.set(kind,(types.get(kind)||0)+1);}
 const monthly=Array.from({length:12},(_,i)=>{const month=y+"-"+pad(i+1),s=P.stats(state,month),ws=s.entries.filter(e=>e.kind==="work");return {month,planned:sum(ws,e=>P.planMinutes(e)||0),span:sum(ws,e=>range(e).span),unknown:s.unknown,actual:s.actual,credits:s.credits,target:s.target,balance:s.balance,recorded:s.recorded,workDays:s.workDays,workEntries:s.workEntries};});
 let workedWeekends=0,freeWeekends=0,unknownWeekends=0;
 const knownFree=d=>!touched.has(d)&&(off.has(d)||(vacFull.get(d)||0)>=1)&&!sick.has(d);
 // Count complete Saturday/Sunday pairs inside the year; never call missing days free.
 for(let d=start;d<end;d=P.addDays(d,1)){if(dow(d)!==6)continue;const sun=P.addDays(d,1);if(touched.has(d)||touched.has(sun))workedWeekends++;else if(knownFree(d)&&knownFree(sun))freeWeekends++;else unknownWeekends++;}
 const known=work.filter(e=>!e.pauseUnknown),actual=work.filter(e=>e.actual),bySpan=work.slice().sort((a,b)=>range(a).span-range(b).span);
 const missingTargets=monthly.filter(m=>m.target===null).length,entered=monthly.filter(m=>m.target!==null),targetBalance=sum(entered,m=>m.balance);
 const currentStart=prev===null?null:prev+"-01-01",previous=prev===null?[]:all.filter(e=>e.date.startsWith(prev+"-"));
 return {year,entries:rows.length,workDays:days.size,calendarWorkDays:touched.size,workEntries:work.length,net:sum(known,P.planMinutes),span:sum(work,e=>range(e).span),actual:sum(actual,P.actualMinutes),credits:sum(monthly,m=>m.credits),recorded:actual.length,unknown:work.length-known.length,
  offDays:off.size,sickDays:sick.size,sickPast:sickPast.size,vacation:P.vacation(state,year),nightDays:nightEntries.size,nightMinutes,holidayDays:holidayDays.size,holidayMinutes,weekendDays:workedWeekendDays.size,weekendMinutes,saturdays:saturday.size,sundays:sunday.size,workedWeekends,freeWeekends,unknownWeekends,
  streak:longestRun(touched),freeStreak:longestRun(new Set([...off,...vacFull.keys()].filter(knownFree))),shortest:bySpan[0]||null,longest:bySpan[bySpan.length-1]||null,avgSpan:work.length?sum(work,e=>range(e).span)/work.length:null,avgNet:known.length?sum(known,P.planMinutes)/known.length:null,
  targetMonths:12-missingTargets,targetBalance:entered.length?targetBalance:null,missingActual:monthly.reduce((n,m)=>n+m.workEntries-m.recorded,0),
  codes:[...codes.values()].sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name)),types:[...types.entries()].map(([name,n])=>({name,n})),monthly,prev:currentStart?{year:prev,workDays:new Set(previous.map(e=>e.date)).size,net:sum(previous,e=>P.planMinutes(e)||0),actual:sum(previous,P.actualMinutes),unknown:previous.filter(e=>e.pauseUnknown).length,entries:previous.length}:null};
}
function pay(state,year,month,mode){
 const c=cfg(state),prefix=month||String(year),actual=mode==="actual",chosen=state.entries.filter(e=>e.kind==="work"&&e.date.startsWith(prefix)),maps=new Map(),isHoliday=d=>{const y=Number(d.slice(0,4));if(!maps.has(y))maps.set(y,holidays(y,c));return maps.get(y).has(d)};
 let baseMinutes=0,nightMin=0,sundayMin=0,holidayMin=0,nightCents=0,sundayCents=0,holidayCents=0,skipped=0,used=0,correction=0;
 for(const e of chosen){if(actual?!e.actual:e.pauseUnknown){skipped++;continue;}const r=range(e,actual),a=actual?e.actual:e,net=r.span-a.break,weight=net/r.span,rate=c.rateCents??0;used++;baseMinutes+=actual?P.actualMinutes(e):P.planMinutes(e);if(actual)correction+=a.correction;
  for(const p of slices(r,c,isHoliday)){const n=p.minutes*weight;
   if(p.night)nightMin+=n;if(p.sunday)sundayMin+=n;if(p.holiday)holidayMin+=n;
   let options=[["night",p.night?c.nightPct:0],["sunday",p.sunday?c.sundayPct:0],["holiday",p.holiday?c.holidayPct:0]];
   if(c.stack==="highest")options=[options.sort((a,b)=>b[1]-a[1])[0]];
   for(const [k,pct] of options){const cents=n/60*rate*pct/100;if(k==="night")nightCents+=cents;else if(k==="sunday")sundayCents+=cents;else holidayCents+=cents;}
  }
 }
 const base=c.rateCents===null?null:Math.round(baseMinutes/60*c.rateCents),night=Math.round(nightCents),sunday=Math.round(sundayCents),holiday=Math.round(holidayCents);
 return {baseMinutes,correction,nightMin,sundayMin,holidayMin,base,night,sunday,holiday,premiums:c.rateCents===null?null:night+sunday+holiday,total:base===null?null:base+night+sunday+holiday,skipped,used,totalEntries:chosen.length};
}
function rests(state,year,mode){
 const c=cfg(state),y=String(year),actual=mode==="actual",ranges=state.entries.map(e=>range(e,actual)).filter(Boolean).sort((a,b)=>a.start-b.start||a.end-b.end);let previous=null,checked=0;const warnings=[];
 for(const r of ranges){if(previous&&r.e.date.startsWith(y+"-")&&(c.includeSplit||previous.e.date!==r.e.date)){const gap=r.start-previous.end;checked++;if(gap<c.restMinutes)warnings.push({previous:previous.e,next:r.e,gap});}
  if(!previous||r.end>previous.end)previous=r;
 }
 return {checked,warnings,threshold:c.restMinutes,missing:actual?state.entries.filter(e=>e.kind==="work"&&e.date.startsWith(y+"-")&&!e.actual).length:0};
}
function vacationIdeas(state,year,budget,mode,now=P.today()){
 const c=cfg(state),y=String(year),first=y+"-01-01",last=y+"-12-31",start=first>now?first:now;if(start>last)return [];
 if(!Number.isInteger(budget)||budget<1||budget>20)throw Error("Bitte 1–20 Urlaubstage wählen.");
 const hm=holidays(year,c),days=new Map(),carry=new Set();
 for(const e of state.entries){if(!e.date.startsWith(y+"-")&&e.date!==P.addDays(first,-1))continue;if(e.kind==="work"&&e.end<e.start)carry.add(P.addDays(e.date,1));if(!e.date.startsWith(y+"-"))continue;if(!days.has(e.date))days.set(e.date,[]);days.get(e.date).push(e);}
 const dayInfo=d=>{const es=days.get(d)||[],work=es.some(e=>e.kind==="work"),sick=es.some(e=>e.kind==="sick"),vac=sum(es.filter(e=>e.kind==="vacation"),e=>e.units);if(sick||vac>0&&vac<1||work&&vac>0)return null;if(work)return {cost:1,assumed:false};if(es.some(e=>e.kind==="off")||vac===1)return {cost:0,assumed:false};if(mode==="weekdays")return {cost:weekend(d)||hm.has(d)?0:1,assumed:true};return null;};
 const ideas=[];
 for(let begin=start;begin<=last;){if(!carry.has(begin)){let cost=0,assumed=0,requests=[];const firstInfo=dayInfo(begin);if(firstInfo){for(let j=0;j<31;j++){const d=P.addDays(begin,j);if(d>last)break;const info=dayInfo(d);if(!info)break;cost+=info.cost;if(cost>budget)break;if(info.assumed)assumed++;if(info.cost)requests.push(d);const next=P.addDays(d,1),nextInfo=next<=last?dayInfo(next):null;
 if(cost>0&&j+1>cost&&(!nextInfo||nextInfo.cost||j===30))ideas.push({start:begin,end:d,days:j+1,cost,assumed,requests:[...requests]});}}}if(begin===last)break;begin=P.addDays(begin,1);}
 ideas.sort((a,b)=>b.days-a.days||a.cost-b.cost||a.assumed-b.assumed||a.start.localeCompare(b.start));
 const picked=[];for(const i of ideas){if(picked.some(x=>x.start<=i.end&&x.end>=i.start))continue;picked.push(i);if(picked.length>=6)break;}return picked;
}
return {cfg,easter,holidays,stats,pay,rests,vacationIdeas,range,slices};
});
