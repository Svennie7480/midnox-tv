/* Offline roster parsing. Never assumes a missing pause or ambiguous code. */
(function(root,factory){if(typeof module==='object')module.exports=factory(require('./model.js'));else root.Roster=factory(root.Pilot)})(this,function(P){
'use strict';
const pad=n=>String(n).padStart(2,'0');
function parse(text,month,templates){
 if(!P.parseDate(month+'-01'))throw Error('Bitte gültigen Planmonat wählen.');
 const lines=String(text).split(/\r?\n/).map(x=>x.trim()).filter(Boolean);if(lines.length>100)throw Error('Bitte maximal 100 Zeilen pro Import prüfen.');
 return lines.map((raw,i)=>{
  const row={raw,index:i,date:'',template:'',start:'',end:'',pause:'',selected:false,issue:''};
  let line=raw.replace(/[–—−]/g,'-').replace(/^(?:Mo|Di|Mi|Do|Fr|Sa|So)\.?\s+/i,'');
  let m=line.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?=\s|;|$)/);if(m){row.date=m[1]+'-'+pad(m[2])+'-'+pad(m[3]);line=line.slice(m[0].length).trim();}
  else if((m=line.match(/^(\d{1,2})[./](\d{1,2})(?:[./](\d{4}|\d{2}))?\.?(?=\s|;|$)/))){let y=m[3]?(m[3].length===2?'20'+m[3]:m[3]):month.slice(0,4);row.date=y+'-'+pad(m[2])+'-'+pad(m[1]);line=line.slice(m[0].length).trim();}
  else if((m=line.match(/^(\d{1,2})\.?(?=\s|;|$)/))){row.date=month+'-'+pad(m[1]);line=line.slice(m[0].length).trim();}
  if(!P.parseDate(row.date)){row.date='';row.issue='Datum fehlt oder ist ungültig';return row;}
  const times=[...line.matchAll(/\b(\d{1,2})[:.](\d{2})\b/g)];
  const code=line.split(/[\s;|]+/).find(x=>x&&!/^\d/.test(x))?.replace(/^[;|]+|[;|]+$/g,'')||'';
  const matches=templates.filter(t=>t.short.toUpperCase()===code.toUpperCase()||t.name.toUpperCase()===line.toUpperCase());
  if(matches.length===1)row.template=matches[0].id;
  if(times.length===2){row.start=pad(times[0][1])+':'+times[0][2];row.end=pad(times[1][1])+':'+times[1][2];const pause=line.match(/(?:pause\s*[:=]?\s*(\d{1,3})|(\d{1,3})\s*(?:min\b))/i);row.pause=pause?(pause[1]||pause[2]):'';if(!row.template&&!code)row.template='__work';if(!row.template&&/^[\s;|]*\d/.test(line))row.template='__work';}
  else if(times.length>0){row.issue='Uhrzeiten nicht eindeutig';return row;}
  const t=templates.find(t=>t.id===row.template);if(t?.kind==='work'&&!times.length){row.start=t.start;row.end=t.end;row.pause=String(t.break)}
  if(!row.template)row.issue='Kürzel nicht eindeutig – Vorlage zuordnen';else if((row.template==='__work'||t?.kind==='work')&&row.pause==='')row.issue='Pause fehlt – bitte eintragen';else if(t&&t.kind!=='work'&&times.length)row.issue='Vorlage und Uhrzeiten passen nicht zusammen';
  try{if(!row.issue)candidate(row,templates)}catch(e){row.issue=e.message}
  return row;
 });
}
function candidate(row,templates){
 if(!P.parseDate(row.date))throw Error('Datum prüfen');
 const t=templates.find(t=>t.id===row.template);if(!t&&row.template!=='__work')throw Error('Bitte Dienstvorlage auswählen');
 let e=t?P.fromTemplate(t,row.date):{id:P.id(),date:row.date,name:'Importierter Dienst',short:'D',kind:'work',color:P.COLORS[0],note:'',templateId:''};
 if(e.kind==='work'){if(row.pause==='')throw Error('Pause eingeben (auch 0 möglich)');Object.assign(e,{start:row.start,end:row.end,break:row.pause,actual:null});}
 return P.validateEntry(e);
}
function review(rows,state){const entries=[],errors=[];const existing=state.entries.slice();rows.forEach((row,i)=>{if(!row.selected)return;try{const e=candidate(row,state.templates);if(existing.some(x=>x.date===e.date))throw Error('Datum bereits belegt – vorhandener Dienst bleibt unverändert');const err=P.conflicts(existing,e);if(err)throw Error(err);existing.push(e);entries.push(e)}catch(e){errors.push({index:i,message:e.message})}});return {entries,errors}}
return {parse,candidate,review};
});
