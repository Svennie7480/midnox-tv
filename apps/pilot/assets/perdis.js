/* WebComm parsing adapted from Svennie7480/perdis-ha-integration (MIT).
   Remote HTML is parsed as inert data, never inserted into the app DOM. */
(function(root,factory){if(typeof module==='object')module.exports=factory(require('./model.js'));else root.Perdis=factory(root.Pilot)})(this,function(P){
'use strict';
const CODE={U:['Urlaub','vacation',3],UF:['Zusatzurlaub','vacation',3],F:['Frei','off',5],AB:['Arbeitsbefreiung','off',5],FA:['Überstundenabbau','off',5],FM:['Freizeitausgleich','off',5],K:['Krank mit Schein','sick',4],KOS:['Krank ohne Schein','sick',4],STR:['Streik','off',5],ET:['Entlastungstag','off',5]};
const text=(s,n=100)=>String(s??'').replace(/\s+/g,' ').trim().slice(0,n);
const pad=n=>String(n).padStart(2,'0');
function doc(html){if(typeof html!=='string'||html.length>2100000)throw Error('Ungültige oder zu große Portalseite.');return new DOMParser().parseFromString(html,'text/html')}
function normalizePortal(raw){let u;try{u=new URL(String(raw).trim())}catch{throw Error('Bitte eine vollständige HTTPS-Adresse eingeben.')};if(u.protocol!=='https:'||u.username||u.password||u.search||u.hash||!u.hostname)throw Error('Bitte eine HTTPS-Adresse ohne Zugangsdaten oder Parameter eingeben.');let path=u.pathname.replace(/\/+$/,'')||'/WebComm';if(!/^(\/[A-Za-z0-9_-]+)+$/.test(path))throw Error('Bitte WebComm-Basisadresse ohne Dateiname eingeben.');return u.origin+path;}
function loginFields(html){const d=doc(html),inputs=[...d.querySelectorAll('input[name]')],user=inputs.find(x=>/username/i.test(x.name)),pass=inputs.find(x=>/password/i.test(x.name)&&x.type==='password')||inputs.find(x=>/password/i.test(x.name));if(!user||!pass)throw Error('Anmeldefelder nicht gefunden. Prüfe, ob die URL zu einem WebComm-Portal führt.');const scope=pass.closest('form')||d;const hidden=Object.create(null);for(const x of scope.querySelectorAll('input[type="hidden"][name]'))hidden[x.name]=x.value;const button=[...scope.querySelectorAll('input[name],button[name]')].find(x=>/loginbutton/i.test(x.name));return {hidden,userField:user.name,passField:pass.name,buttonField:button?.name||'ctl00$cntMainBody$lgnView$lgnLogin$LoginButton',buttonValue:button?.value||'Anmelden'};}
function isLogin(html){const d=doc(html);return [...d.querySelectorAll('input[name]')].some(x=>/password/i.test(x.name)&&x.type==='password')&&[...d.querySelectorAll('input[name]')].some(x=>/username/i.test(x.name))}
function months(from,to){if(!P.parseDate(from+'-01')||!P.parseDate(to+'-01')||from>to)throw Error('Bitte gültigen Zeitraum wählen.');let result=[],m=from;while(m<=to){result.push(m);if(result.length>24)throw Error('Maximal 24 Monate pro Abruf.');m=P.monthShift(m,1)}return result}
function times(day,start,end){const num=s=>{const m=/^(\d{1,2}):([0-5]\d)$/.exec(s);if(!m||Number(m[1])>47)throw Error('Ungültige Uhrzeit');return +m[1]*60 + +m[2]};let a=num(start),b=num(end);if(b<=a)b+=1440;if(b-a<=0||b-a>=1440)throw Error('Ungültige Dienstlänge');const fmt=v=>pad(Math.floor(v%1440/60))+':'+pad(v%60);return {date:P.addDays(day,Math.floor(a/1440)),start:fmt(a),end:fmt(b),span:b-a};}
function parseMonth(html,month){const d=doc(html);if([...d.querySelectorAll('input[name]')].some(x=>/password/i.test(x.name)&&x.type==='password'))throw Error('Anmeldung fehlgeschlagen oder Sitzung abgelaufen.');const cells=[...d.querySelectorAll('td.calDay:not(.calOther)')],days=new Set(),rows=[],issues=[],seen=new Set();for(const cell of cells){const href=cell.querySelector('a[href]')?.getAttribute('href')||'',date=href.match(/\b(\d{4}-\d{2}-\d{2})\b/)?.[1];if(!date||!P.parseDate(date)||date.slice(0,7)!==month)continue;days.add(date);const title=cell.getAttribute('title')||'',span=text(cell.querySelector('span')?.textContent,20).toUpperCase(),key=date;if(seen.has(key))continue;let row;
 if(/Zeit\s*:/i.test(title)){const mt=title.match(/Zeit\s*:\s*(\d{1,2}:\d{2})\s*[-–—]\s*(\d{1,2}:\d{2})/i);if(!mt){issues.push(date+': Dienstzeit nicht erkannt');continue;}try{const t=times(date,mt[1],mt[2]),duty=text(title.match(/Dienst\s*:\s*([^•]+)/i)?.[1]||span||'Dienst',50),loc=text(title.match(/Anfangsort\s*:\s*([^•]+)/i)?.[1],100),description=text(title.match(/Beschreibung\s*:\s*•?\s*([^•]+)/i)?.[1],150),pm=title.match(/Pause\s*:\s*(\d{1,3})\s*(?:min\b|Minuten\b)/i);const br=pm?Number(pm[1]):0,known=!!pm&&br<t.span;row={...t,sourceDate:date,kind:'work',name:duty,short:duty.slice(0,5),color:P.COLORS[0],break:known?br:0,pauseUnknown:!known,note:[loc,description].filter(Boolean).join(' · ')};}catch(e){issues.push(date+': '+e.message);continue;}}
 else if(CODE[span]){const [name,kind,c]=CODE[span];row={date,sourceDate:date,kind,name,short:span,color:P.COLORS[c],units:1,credit:0,confirmed:false,note:''};}
 else {if(span&&/^[A-ZÄÖÜ][A-ZÄÖÜ0-9/]{0,4}$/.test(span))issues.push(date+': Unbekanntes Kürzel '+span);continue;}
 seen.add(key);rows.push(row);
 }return {month,days:days.size,rows,issues,available:days.size>0};}
function candidate(row,sourceKey){return P.validateEntry({...row,id:P.id(),source:'perdis',sourceKey,actual:null,confirmed:false})}
function samePlan(a,b){return a.date===b.date&&a.kind===b.kind&&a.short===b.short&&a.name===b.name&&(a.kind!=='work'||a.start===b.start&&a.end===b.end&&(b.pauseUnknown||!a.pauseUnknown&&a.break===b.break));}
function proposals(rows,state,sourceKey){const used=state.entries.slice();return rows.map(row=>{let entry=candidate(row,sourceKey),old=used.find(e=>e.source==='perdis'&&e.sourceKey===sourceKey&&e.sourceDate===row.sourceDate),status='new',reason='Neu',selected=true;
 if(old){if(samePlan(old,entry))return {entry:old,selected:false,status:'same',reason:'Bereits vorhanden'};
  if(old.kind!==entry.kind&&(old.actual||old.confirmed)){return {entry,selected:false,status:'conflict',reason:'Bestehende Ist-Daten – bitte manuell prüfen'};}
  status='changed';reason='Plan geändert – bewusst auswählen';selected=false;entry.id=old.id;entry.note=old.note||entry.note;entry.color=old.color;if(old.kind===entry.kind){if(entry.kind==='work'){entry.actual=old.actual;if(old.start===entry.start&&old.end===entry.end&&entry.pauseUnknown&&!old.pauseUnknown){entry.break=old.break;entry.pauseUnknown=false;}}else{entry.confirmed=old.confirmed;entry.credit=old.credit;if(entry.kind==='vacation')entry.units=old.units;}}entry=P.validateEntry(entry);
 }
 const others=used.filter(e=>e.id!==entry.id);const conflict=others.some(e=>e.date===entry.date)?'Datum bereits durch anderen Eintrag belegt':P.conflicts(others,entry);if(conflict)return {entry,selected:false,status:'conflict',reason:conflict};
 if(status==='new')used.push(entry);return {entry,selected,status,reason};});}
function apply(state,items){const copy=P.clone(state);let count=0;for(const p of items){if(!p.selected||!['new','changed'].includes(p.status))continue;const e=P.validateEntry(p.entry);if(copy.entries.some(x=>x.id!==e.id&&x.date===e.date))throw Error('Ein Datum ist inzwischen belegt. Bitte Import erneut prüfen.');P.upsert(copy,e);count++;}return {copy,count};}
// Only explicitly recognized fresh rows from the same PERDIS account are eligible.
function autoMerge(state,rows,sourceKey,today=P.today()){
 const copy=P.clone(state);let count=0,pending=0;
 if(!/^[a-f0-9]{64}$/.test(sourceKey||""))return {copy,count,pending};
 for(const row of rows){
  if(row.sourceDate<today||row.date<today)continue;
  const old=copy.entries.find(e=>e.source==="perdis"&&e.sourceKey===sourceKey&&e.sourceDate===row.sourceDate);
  const p=proposals([row],copy,sourceKey)[0];
  if(p.status==="same")continue;
  if(p.status==="conflict"||old&&(old.date<today||old.actual||old.confirmed||old.perdisEdited||old.credit>0||old.units===0.5||copy.settings.punch?.entryId===old.id)){pending++;continue;}
  try{P.upsert(copy,p.entry);count++;}catch{pending++;}
 }
 return {copy,count,pending};
}
function annual(state,year){const rows=state.entries.filter(e=>e.date.slice(0,4)===String(year)),work=rows.filter(e=>e.kind==='work'),gross=e=>P.duration(e.start,e.end,0),workDays=new Set(work.map(e=>e.date)),absence={};for(const e of rows.filter(e=>e.kind!=='work'))absence[e.short]=(absence[e.short]||0)+(e.kind==='vacation'?e.units:1);
 const monthly=Array.from({length:12},(_,i)=>{const month=year+'-'+pad(i+1),s=P.stats(state,month);return {month,days:s.workDays,gross:s.entries.filter(e=>e.kind==='work').reduce((n,e)=>n+gross(e),0),net:s.entries.filter(e=>e.kind==='work'&&!e.pauseUnknown).reduce((n,e)=>n+P.planMinutes(e),0),actual:s.actual,unknown:s.entries.filter(e=>e.kind==='work'&&e.pauseUnknown).length}});
 const known=work.filter(e=>!e.pauseUnknown),weekend=new Set(work.filter(e=>[0,6].includes(P.parseDate(e.date).getUTCDay())).map(e=>e.date)).size,records=work.slice().sort((a,b)=>gross(b)-gross(a));const actual=work.filter(e=>e.actual);
 return {workDays:workDays.size,entries:rows.length,weekend,absence,monthly,early:work.filter(e=>P.clock(e.start)<540).length,late:work.filter(e=>P.clock(e.end)>=1080&&P.clock(e.end)<1320&&e.end>e.start).length,night:work.filter(e=>P.clock(e.end)>=1320||e.end<e.start).length,gross:work.reduce((n,e)=>n+gross(e),0),net:known.reduce((n,e)=>n+P.planMinutes(e),0),unknown:work.length-known.length,actual:actual.reduce((n,e)=>n+P.actualMinutes(e),0),actualCount:actual.length,longest:records[0]||null,earliest:work.slice().sort((a,b)=>a.start.localeCompare(b.start))[0]||null,latest:work.slice().sort((a,b)=>(P.clock(b.end)+(b.end<b.start?1440:0))-(P.clock(a.end)+(a.end<a.start?1440:0)))[0]||null};}
return {CODE,normalizePortal,loginFields,isLogin,months,times,parseMonth,proposals,apply,autoMerge,annual};
});
