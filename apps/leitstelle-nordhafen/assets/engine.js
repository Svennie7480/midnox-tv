/* MIDNOX Leitstelle – original offline, deterministic operations model. Fictional city. */
(function(root,factory){if(typeof module==="object")module.exports=factory();else root.Dispatch=factory()})(typeof globalThis!=="undefined"?globalThis:this,function(){
"use strict";
const VERSION=1,STORAGE="midnox.leitstelle.nordhafen.save.v1";
const STOPS={
 hbf:{name:"Hauptbahnhof",x:48,y:54,hub:true},markt:{name:"Rathausmarkt",x:40,y:39},nord:{name:"Nordpark",x:39,y:17},klinik:{name:"Klinikum",x:62,y:14},uni:{name:"Campus",x:76,y:29},ost:{name:"Osttor",x:86,y:48},hafen:{name:"Hafenquartier",x:73,y:70},arena:{name:"Arena",x:87,y:81},sued:{name:"Südstadt",x:49,y:88},werk:{name:"Betriebshof",x:25,y:82},west:{name:"Westend",x:13,y:60},park:{name:"Stadtpark",x:16,y:30},museum:{name:"Museum",x:58,y:36},forum:{name:"Forum",x:59,y:70}
};
const LINES=[
 {id:"1",name:"Nordring",color:"#5ce1c3",stops:["hbf","markt","park","nord","klinik","museum"],minutes:[3,4,4,4,4,3],buses:3,target:9},
 {id:"3",name:"Hafenlinie",color:"#73a9ff",stops:["hbf","forum","sued","arena","hafen","ost","uni","museum"],minutes:[3,3,5,3,3,4,3,3],buses:4,target:9},
 {id:"7",name:"West–Süd",color:"#f8bf75",stops:["hbf","west","park","markt","werk","sued","forum"],minutes:[4,3,3,5,3,3,3],buses:3,target:10}
];
const SCENARIOS={
 morning:{name:"Frühspitze",subtitle:"Einsteiger · 06:30–09:00",start:390,duration:150,demand:1,budget:1800,reserve:2,drivers:2,goal:2400,events:[{at:9,type:"traffic",line:"1",stop:"markt"},{at:27,type:"breakdown",line:"3"},{at:48,type:"surge",line:"7",stop:"werk"},{at:79,type:"driver",line:"1"},{at:107,type:"traffic",line:"3",stop:"ost"}]},
 event:{name:"Arena-Ausverkauft",subtitle:"Fortgeschritten · 16:00–18:30",start:960,duration:150,demand:1.42,budget:1650,reserve:2,drivers:1,goal:3100,events:[{at:5,type:"surge",line:"3",stop:"arena"},{at:22,type:"traffic",line:"3",stop:"hafen"},{at:38,type:"driver",line:"7"},{at:62,type:"breakdown",line:"1"},{at:85,type:"surge",line:"3",stop:"arena"},{at:108,type:"traffic",line:"7",stop:"werk"}]},
 storm:{name:"Sturm über Nordhafen",subtitle:"Experte · 13:00–16:00",start:780,duration:180,demand:1.42,budget:1500,reserve:1,drivers:1,goal:3450,events:[{at:5,type:"traffic",line:"1",stop:"nord"},{at:16,type:"breakdown",line:"3"},{at:32,type:"traffic",line:"7",stop:"west"},{at:52,type:"driver",line:"1"},{at:72,type:"surge",line:"3",stop:"hbf"},{at:90,type:"breakdown",line:"7"},{at:115,type:"traffic",line:"3",stop:"ost"},{at:145,type:"surge",line:"1",stop:"klinik"}]}
};
const EXTRA={morning:[{at:33,type:"traffic",line:"7",stop:"markt"},{at:84,type:"surge",line:"3",stop:"hbf"},{at:112,type:"breakdown",line:"1"}],event:[{at:14,type:"breakdown",line:"7"},{at:29,type:"surge",line:"1",stop:"hbf"},{at:66,type:"traffic",line:"7",stop:"west"},{at:91,type:"driver",line:"3"},{at:113,type:"breakdown",line:"1"}],storm:[{at:9,type:"surge",line:"7",stop:"hbf"},{at:20,type:"driver",line:"1"},{at:40,type:"breakdown",line:"7"},{at:57,type:"traffic",line:"3",stop:"hafen"},{at:96,type:"surge",line:"1",stop:"nord"},{at:125,type:"driver",line:"7"}]};
const TYPES={traffic:{title:"Verkehrsstörung",icon:"!",severity:"warn",duration:25},breakdown:{title:"Fahrzeugstörung",icon:"×",severity:"danger",duration:28},surge:{title:"Fahrgastandrang",icon:"+",severity:"warn",duration:26},driver:{title:"Fahrerausfall",icon:"!",severity:"danger",duration:26}};
const line=id=>LINES.find(l=>l.id===id);
const clone=o=>JSON.parse(JSON.stringify(o));
const elapsed=s=>s.minute-SCENARIOS[s.scenario].start;
const time=m=>String(Math.floor(m/60)%24).padStart(2,"0")+":"+String(m%60).padStart(2,"0");
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function rand(s){s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0;return s.seed/4294967296}
function demandRand(s){s.demandSeed=(Math.imul(s.demandSeed||8675309,1664525)+1013904223)>>>0;return s.demandSeed/4294967296}
function log(s,text,type="info"){s.log.unshift({minute:s.minute,text,type});s.log=s.log.slice(0,100)}
function radio(s,speaker,text,clip){
 const m={seq:++s.radioSeq,minute:s.minute,speaker,text,clip};s.radio.unshift(m);s.radio=s.radio.slice(0,100);return m;
}
function vmLabel(s){return {free:"Einsatzbereit",enroute:"Auf Anfahrt",onsite:"Vor Ort",returning:"Auf Rückfahrt"}[s.vm.phase]}
function releaseVM(s,reason){let v=s.vm;v.phase="returning";v.eta=s.minute+3;v.eventId=null;radio(s,"Verkehrsmeister","Verstanden. "+reason+" Melde mich wieder frei.","returning")}
function vmTick(s){let v=s.vm;
 if(v.phase==="returning"&&s.minute>=v.eta){v.phase="free";v.stop=null;radio(s,"Verkehrsmeister","Verkehrsmeister wieder frei und einsatzbereit.","free");}
 if(v.phase==="enroute"&&s.minute>=v.eta){let e=eventById(s,v.eventId);if(!e||e.resolved){releaseVM(s,"Einsatz erledigt.");return;}v.phase="onsite";v.eta=null;e.inspected=true;
 radio(s,"Verkehrsmeister","Bin vor Ort: "+STOPS[e.stop].name+". "+({traffic:"Umleitung möglich.",breakdown:"Fahrzeug steht. Werkstatt erforderlich.",driver:"Ersatzpersonal erforderlich.",surge:"Einstieg muss geordnet werden."}[e.type])+" Warte auf Auftrag.","onsite_"+e.type);}
 if(v.phase==="onsite"){const e=eventById(s,v.eventId);if(!e||e.resolved)releaseVM(s,"Einsatz abgeschlossen.");}
}
function vmAct(s,e,a){let v=s.vm;
 if(a==="marshal"){
  if(v.phase!=="free"||e.mitigated||e.inspected)throw Error("Verkehrsmeister nicht verfügbar oder Einsatz bereits bearbeitet.");
  spend(s,95);e.actions.push("Verkehrsmeister");let eta=3+Math.round(Math.hypot(STOPS.werk.x-STOPS[e.stop].x,STOPS.werk.y-STOPS[e.stop].y)/22);
  s.vm={phase:"enroute",eventId:e.id,eta:s.minute+eta,stop:e.stop};radio(s,"Leitstelle","Verkehrsmeister, bitte zu "+STOPS[e.stop].name+", Linie "+e.line+". Lage prüfen.","dispatch_vm");radio(s,"Verkehrsmeister","Verstanden. Bin auf Anfahrt. Ankunft in "+eta+" Minuten.","enroute");return;
 }
 if(v.eventId!==e.id||!["enroute","onsite"].includes(v.phase))throw Error("Verkehrsmeister ist nicht für diese Meldung disponiert.");
 if(a==="report"){if(v.reported===s.minute)throw Error("Lagebericht bereits angefordert.");v.reported=s.minute;radio(s,"Leitstelle","Verkehrsmeister, bitte Lagebericht.","request");radio(s,"Verkehrsmeister",v.phase==="enroute"?"Noch auf Anfahrt. Ankunft in "+Math.max(0,v.eta-s.minute)+" Minuten.":"Bin vor Ort. Warte auf deinen Auftrag.",v.phase==="enroute"?"enroute":"report");return;}
 if(a==="release"){if(v.phase!=="onsite"||e.mitigated||!["traffic","surge"].includes(e.type))throw Error("Maßnahme erst nach passendem Lagebericht möglich.");
 e.mitigated=true;e.actions.push("Maßnahme vor Ort");s.stats.vmActions++;
 e.until=Math.min(e.until,s.minute+({traffic:5,breakdown:10,driver:12,surge:4}[e.type]));
 radio(s,"Leitstelle","Verkehrsmeister, Maßnahme vor Ort freigegeben. Bitte Rückmeldung.","approve");radio(s,"Verkehrsmeister","Verstanden. Maßnahme läuft. Melde mich nach Abschluss.","working");return;}
 if(a==="recall"){releaseVM(s,"Auftrag zurückgenommen.");return;}
 throw Error("Unbekannter Auftrag.");
}
function qkey(l,stop){return l+":"+stop}
function create(scenario="morning",seed=8675309){
 if(!SCENARIOS[scenario])throw Error("Unbekannte Schicht");
 let c=SCENARIOS[scenario],s={version:VERSION,scenario,minute:c.start,seed:seed>>>0,demandSeed:(seed^0x9e3779b9)>>>0,budget:c.budget,reserve:c.reserve,drivers:c.drivers,pause:true,speed:1,finished:false,buses:[],incidents:[],queues:{},nextBus:101,nextIncident:1,following:0,extraFollowing:0,radioSeq:0,radio:[],vm:{phase:"free",eventId:null,eta:null,stop:null},alarmPause:scenario==="morning",log:[],stats:{handled:0,boarded:0,delivered:0,stops:0,punctual:0,delay:0,abandoned:0,waitTotal:0,generated:0,costs:0,actions:0,info:0,resolved:0,events:0,skips:0,escalations:0,vmActions:0}};
 for(let l of LINES){
  for(let stop of l.stops)s.queues[qkey(l.id,stop)]={count:Math.floor(rand(s)*7)+2,wait:0};
  for(let i=0;i<l.buses;i++){let ix=Math.floor(i*l.stops.length/l.buses);s.buses.push({id:String(s.nextBus++),line:l.id,index:ix,phase:"travel",remaining:Math.max(1,l.minutes[ix]-Math.floor(rand(s)*2)),total:l.minutes[ix],due:s.minute+l.minutes[ix],capacity:66,passengers:Math.round(rand(s)*16)+7,delay:0,hold:0,priority:false,skip:false,reserve:false,ready:0,incident:null,trips:0});}
 }
 log(s,"Schicht übernommen. Alle Regelumläufe sind im Netz.","ok");radio(s,"Verkehrsmeister","Guten Morgen, Leitstelle. Verkehrsmeister einsatzbereit.","ready");return s;
}
function active(s){return s.incidents.filter(x=>!x.resolved)}
function eventById(s,id){return s.incidents.find(e=>e.id===id)}
function future(s){return SCENARIOS[s.scenario].duration-elapsed(s)}
function queueTotal(s){return Object.values(s.queues).reduce((a,q)=>a+q.count,0)}
function ontime(s){return s.stats.stops?Math.round(s.stats.punctual/s.stats.stops*100):100}
function satisfaction(s){return clamp(Math.round(100-(s.stats.abandoned/(Math.max(1,s.stats.generated)))*100*1.3-(100-ontime(s))*.25-Math.min(18,queueTotal(s)/20)),0,100)}
function score(s){return Math.max(0,Math.round(s.stats.delivered*1.1+s.stats.boarded*.15+ontime(s)*22+satisfaction(s)*12+s.budget*.1+s.stats.handled*110-(s.stats.escalations||0)*125-s.stats.abandoned*5-active(s).length*100))}
function eventText(e){const name=STOPS[e.stop]?.name||"";return e.type==="traffic"?"Behinderung im Bereich "+name+". Umläufe verlieren Zeit.":e.type==="breakdown"?"Wagen "+e.bus+" meldet eine technische Störung.":e.type==="driver"?"Wagen "+e.bus+" kann wegen fehlendem Fahrpersonal nicht weiterfahren.":"Außergewöhnlich viele Fahrgäste an der Haltestelle "+name+".";}
function spawn(s,spec){
 const cfg=TYPES[spec.type],l=line(spec.line),candidates=s.buses.filter(b=>b.line===spec.line&&!b.incident&&b.phase!=="pending");let bus=null;
 if(spec.type==="breakdown"||spec.type==="driver"){if(!candidates.length)return;bus=candidates[Math.floor(rand(s)*candidates.length)];}
 let e={id:String(s.nextIncident++),type:spec.type,line:spec.line,stop:spec.stop||l.stops[bus?.index??0],bus:bus?.id||null,created:s.minute,deadline:s.minute+(spec.type==="breakdown"||spec.type==="driver"?7:10),escalated:false,inspected:false,until:s.minute+cfg.duration,mitigated:false,info:false,resolved:false,dispatch:false,actions:[],resolution:""};
 if(bus){bus.incident=e.id;bus.phaseBefore=bus.phase;bus.phase="blocked";if(bus.passengers){let q=s.queues[qkey(bus.line,l.stops[bus.index])];if(q){q.count+=bus.passengers;q.wait+=bus.passengers*2;}bus.passengers=0;}}
 if(e.type==="surge"){let q=s.queues[qkey(e.line,e.stop)],n=35+Math.floor(rand(s)*20);q.count+=n;s.stats.generated+=n;}
 s.incidents.unshift(e);s.stats.events++;log(s,TYPES[e.type].title+" · Linie "+e.line+" – "+eventText(e),cfg.severity);radio(s,e.bus?"Wagen "+e.bus:"Fahrdienst L"+e.line,"Leitstelle, kommen! "+eventText(e),e.type);return e;
}
function finishEvent(s,e,reason){
 if(e.resolved)return;e.resolved=true;e.resolution=reason;s.stats.resolved++;if(e.mitigated||e.dispatch)s.stats.handled++;
 let b=s.buses.find(b=>b.id===e.bus);if(b&&b.incident===e.id){b.incident=null;b.phase="dwell";b.remaining=1;b.total=1;b.delay=Math.max(0,s.minute-b.due);b.due=s.minute+Math.min(b.delay,5)*-1;}
 log(s,TYPES[e.type].title+" gelöst · L"+e.line+" · "+reason,"ok");radio(s,e.bus?"Wagen "+e.bus:"Fahrdienst L"+e.line,"Meldung erledigt. "+reason+". Betrieb läuft wieder an.","resolved");
}
function segmentPenalty(s,b){
 const l=line(b.line),stop=l.stops[b.index];let n=0;
 for(let e of active(s))if(e.type==="traffic"&&e.line===b.line&&(e.stop===stop||e.stop===l.stops[(b.index+1)%l.stops.length]))n+=e.mitigated?1:e.escalated?7:4;
 return n;
}
function board(s,b){
 let l=line(b.line),stop=l.stops[b.index],q=s.queues[qkey(b.line,stop)];
 let exit=stop==="hbf"?b.passengers:Math.min(b.passengers,Math.round(b.passengers*(.20+rand(s)*.18)));
 b.passengers-=exit;s.stats.delivered+=exit;
 if(b.skip&&!STOPS[stop].hub){b.skip=false;s.stats.skips++;log(s,"Wagen "+b.id+" fährt ohne Einstieg an "+STOPS[stop].name+" vorbei.","warn");return true;}
 let take=Math.min(q.count,b.capacity-b.passengers);if(take){let wait=q.count?q.wait/q.count:0;s.stats.waitTotal+=take*wait;q.wait=Math.max(0,q.wait-wait*take);q.count-=take;b.passengers+=take;s.stats.boarded+=take;}return false;
}
function advanceBus(s,b){
 if(b.phase==="blocked"){b.delay=Math.max(0,s.minute-b.due);return;}
 if(b.phase==="pending"){if(s.minute>=b.ready){b.phase="dwell";b.remaining=1;b.total=1;b.due=s.minute;b.delay=0;board(s,b);log(s,"Wagen "+b.id+" als Verstärkung auf Linie "+b.line+" eingetroffen.","ok");}return;}
 b.remaining--;
 if(b.remaining>0){b.delay=Math.max(0,s.minute-b.due);return;}
 let l=line(b.line);
 if(b.phase==="travel"){
  b.index=(b.index+1)%l.stops.length;let late=Math.max(0,s.minute-b.due);b.delay=late;s.stats.stops++;s.stats.delay+=late;if(late<=3)s.stats.punctual++;b.trips+=b.index===0?1:0;let skipped=board(s,b);
  if(skipped){let drive=l.minutes[b.index],penalty=segmentPenalty(s,b);b.phase="travel";b.total=Math.max(1,drive+penalty-(b.priority?1:0));b.priority=false;b.remaining=b.total;b.due+=drive+1;return;}
  b.phase="dwell";b.remaining=1+b.hold;b.total=b.remaining;b.hold=0;b.due+=1;
  if(b.index===0&&b.delay>0)b.due=Math.min(s.minute+1,b.due+Math.min(3,b.delay));return;
 }
 if(b.phase==="dwell"){
  let penalty=segmentPenalty(s,b),drive=l.minutes[b.index],priority=b.priority?1:0;b.priority=false;
  b.phase="travel";b.total=Math.max(1,drive+penalty-priority);b.remaining=b.total;b.due+=drive;b.delay=Math.max(0,s.minute-(b.due-drive));return;
 }
}
function tick(s,n=1){
 n=Math.min(600,Math.max(0,Math.floor(n)));
 for(let t=0;t<n&&!s.finished;t++){
  s.minute++;let conf=SCENARIOS[s.scenario],eMin=elapsed(s);
  while(s.following<conf.events.length&&conf.events[s.following].at<=eMin){spawn(s,conf.events[s.following++]);}
  const extras=EXTRA[s.scenario];while(s.extraFollowing<extras.length&&extras[s.extraFollowing].at<=eMin){spawn(s,extras[s.extraFollowing++]);}
  vmTick(s);
  for(let e of active(s))if(!e.escalated&&!e.mitigated&&!e.dispatch&&s.minute>=e.deadline){
   e.escalated=true;s.stats.escalations++;e.until+=5;log(s,"Eskalation · L"+e.line+" · keine wirksame Maßnahme","danger");
   radio(s,e.bus?"Wagen "+e.bus:"Fahrdienst L"+e.line,"Leitstelle, dringend! Lage verschärft sich. Benötige Unterstützung.","urgent");
  }
  for(let e of active(s))if(s.minute>=e.until)finishEvent(s,e,e.mitigated||e.dispatch?"Maßnahme wirksam":"Betrieb stabilisiert");
  for(let l of LINES)for(let stop of l.stops){let q=s.queues[qkey(l.id,stop)],a=conf.demand*(STOPS[stop].hub?1.8:stop==="arena"&&s.scenario==="event"?1.5:0.59);if(active(s).some(e=>e.type==="surge"&&e.line===l.id&&e.stop===stop))a*=active(s).some(e=>e.type==="surge"&&e.line===l.id&&e.stop===stop&&e.escalated&&!e.mitigated)?5.2:3.7;
   let add=Math.floor(a)+(demandRand(s)<a%1?1:0);q.count+=add;s.stats.generated+=add;q.wait+=q.count;
   let avg=q.count?q.wait/q.count:0;const informed=active(s).some(e=>e.line===l.id&&e.info);
   if(avg>(informed?23:16)&&q.count>8){let lost=Math.min(q.count,Math.ceil(q.count*(informed?.035:.065)));q.count-=lost;q.wait=Math.max(0,q.wait-avg*lost);s.stats.abandoned+=lost;}
  }
  for(let b of s.buses)advanceBus(s,b);
  if(eMin>=conf.duration){s.finished=true;s.pause=true;log(s,"Schicht beendet. Ergebnisbericht verfügbar.","ok");}
 }
 return s;
}
function spend(s,cost){if(s.budget<cost)throw Error("Nicht genügend Einsatzbudget.");s.budget-=cost;s.stats.costs+=cost;s.stats.actions++;}
function deploy(s,e,stop){
 if(s.reserve<=0)throw Error("Keine Reservefahrzeuge verfügbar.");if(s.drivers<=0)throw Error("Kein Reservefahrer verfügbar.");spend(s,320);s.reserve--;s.drivers--;e.dispatch=true;e.actions.push("Verstärkung");
 let l=line(e.line),index=l.stops.indexOf(stop);if(index<0)index=0;s.buses.push({id:String(s.nextBus++),line:l.id,index,phase:"pending",remaining:4,total:4,due:s.minute+4,capacity:78,passengers:0,delay:0,hold:0,priority:false,skip:false,reserve:true,ready:s.minute+4,incident:null,trips:0});log(s,"Reservewagen für L"+e.line+" disponiert · Ankunft in 4 Min.","ok");
}
function act(s,id,action){
 if(s.finished)throw Error("Die Schicht ist beendet.");let e=eventById(s,id);if(!e||e.resolved)throw Error("Diese Meldung ist bereits erledigt.");
 if(["marshal","report","release","recall"].includes(action)){vmAct(s,e,action);return s;}
 if(action==="info"){if(e.info)throw Error("Fahrgastinformation bereits aktiv.");spend(s,35);e.info=true;e.actions.push("Fahrgastinfo");s.stats.info++;log(s,"Fahrgäste auf L"+e.line+" informiert; Geduld steigt.","ok");}
 else if(action==="detour"&&e.type==="traffic"){if(e.mitigated)throw Error("Umleitung bereits aktiv.");spend(s,145);e.mitigated=true;e.until=Math.min(e.until,s.minute+13);e.actions.push("Umleitung");log(s,"Umleitung auf L"+e.line+" aktiv · Verzögerung reduziert.","ok");}
 else if(action==="technician"&&e.type==="breakdown"){if(e.mitigated)throw Error("Werkstatt bereits unterwegs.");spend(s,120);e.mitigated=true;e.until=Math.min(e.until,s.minute+7);e.actions.push("Werkstatt");log(s,"Werkstatt für Wagen "+e.bus+" entsandt · Freigabe in 7 Min.","ok");}
 else if(action==="driver"&&e.type==="driver"){if(e.mitigated)throw Error("Ersatzfahrer bereits unterwegs.");if(s.drivers<=0)throw Error("Keine Reservefahrer verfügbar.");spend(s,180);s.drivers--;e.mitigated=true;e.until=Math.min(e.until,s.minute+5);e.actions.push("Ersatzfahrer");log(s,"Ersatzfahrer disponiert · Abfahrt in 5 Min.","ok");}
 else if(action==="extra"&&(e.type==="surge"||e.type==="breakdown"||e.type==="driver")){if(e.dispatch)throw Error("Verstärkung bereits bestellt.");deploy(s,e,e.stop);}
  else throw Error("Diese Maßnahme ist für die Meldung nicht verfügbar.");
 const messages={info:["Leitstelle","Fahrgastinformation veranlasst. Bitte auf aktuelle Hinweise achten.","info"],detour:["Leitstelle","Umleitung für Linie "+e.line+" freigegeben. Bitte nach Umleitungsplan fahren.","detour"],technician:["Werkstatt","Auftrag übernommen. Technik ist unterwegs zu Wagen "+e.bus+".","tech"],driver:["Leitstelle","Ersatzfahrer disponiert. Ankunft in fünf Minuten.","driver_sent"],extra:["Reservefahrer","Verstärkung übernimmt Einsatz auf Linie "+e.line+".","extra"]};
 if(messages[action])radio(s,...messages[action]);return s;
}
function busAction(s,id,action){
 if(s.finished)throw Error("Die Schicht ist beendet.");let b=s.buses.find(b=>b.id===id);if(!b||b.incident||b.phase==="pending")throw Error("Wagen ist aktuell nicht disponierbar.");
 if(action==="hold"){if(b.hold||b.phase==="dwell"&&b.remaining>1)throw Error("Warteanweisung bereits aktiv.");if(b.phase==="dwell")b.remaining+=2;else b.hold=2;log(s,"Wagen "+id+" hält 2 Minuten zusätzlich.","info");}
 else if(action==="priority"){if(b.priority)throw Error("Vorrang bereits beantragt.");spend(s,30);b.priority=true;log(s,"Vorrang für Wagen "+id+" beim nächsten Abschnitt angefordert.","ok");}
 else if(action==="skip"){let l=line(b.line),next=l.stops[(b.index+1)%l.stops.length];if(b.skip||STOPS[next].hub)throw Error("Dieser Halt kann nicht ausgelassen werden.");b.skip=true;log(s,"Wagen "+id+" lässt beim nächsten Halt den Einstieg aus.","warn");}
 else throw Error("Unbekannte Anweisung.");radio(s,"Wagen "+id,"Leitstelle, verstanden. Anweisung wird umgesetzt.","ack");return s;
}
function position(b){let l=line(b.line),a=STOPS[l.stops[b.index]],z=STOPS[l.stops[(b.index+1)%l.stops.length]],f=b.phase==="travel"?clamp(1-b.remaining/Math.max(1,b.total),0,1):0;return {x:a.x+(z.x-a.x)*f,y:a.y+(z.y-a.y)*f}}
function busLabel(b){return b.phase==="pending"?"Auf Anfahrt":b.phase==="blocked"?"Außer Betrieb":b.phase==="dwell"?"An Haltestelle":"Unterwegs"}
function nextStop(b){let l=line(b.line);return STOPS[l.stops[b.phase==="travel"?(b.index+1)%l.stops.length:b.index]]}
function check(s){if(!s||s.version!==VERSION||!SCENARIOS[s.scenario]||!Number.isInteger(s.minute)||s.minute<SCENARIOS[s.scenario].start||s.minute>SCENARIOS[s.scenario].start+SCENARIOS[s.scenario].duration||!Array.isArray(s.buses)||s.buses.length>30||!Array.isArray(s.incidents)||!s.stats||!s.queues||!s.log)throw Error("Spielstand nicht kompatibel");if(!s.buses.every(b=>line(b.line)&&Number.isInteger(b.index)&&b.index>=0&&b.index<line(b.line).stops.length&&Number.isFinite(b.remaining)&&b.capacity>0&&b.passengers>=0&&b.passengers<=b.capacity))throw Error("Spielstand beschädigt");s.radioSeq=Number.isInteger(s.radioSeq)?s.radioSeq:0;s.radio=Array.isArray(s.radio)?s.radio:[];s.vm=s.vm||{phase:"free",eventId:null,eta:null,stop:null};s.alarmPause=s.alarmPause??true;s.extraFollowing=s.extraFollowing??EXTRA[s.scenario].filter(x=>x.at<=elapsed(s)).length;s.stats.escalations=s.stats.escalations||0;s.stats.vmActions=s.stats.vmActions||0;for(let e of s.incidents){e.deadline=e.deadline??e.created+10;e.escalated=e.escalated??false;e.inspected=e.inspected??false;}s.pause=true;s.speed=[1,2,4,8].includes(s.speed)?s.speed:1;return s;}
return {VERSION,STORAGE,STOPS,LINES,SCENARIOS,TYPES,vmLabel,line,clone,elapsed,time,create,tick,active,act,busAction,queueTotal,ontime,satisfaction,score,eventText,position,busLabel,nextStop,check,qkey,future};
});
