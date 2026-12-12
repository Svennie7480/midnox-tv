/* MIDNOX Tiny City — pure, deterministic game model. No network or framework. */
(function(root,factory){var api=factory(); if(typeof module==='object')module.exports=api;else root.City=api;})(this,function(){
'use strict';
var ERAS=['Altsteinzeit','Jungsteinzeit','Bronzezeit','Eisenzeit','Antike','Mittelalter','Industriezeitalter','Moderne','Zukunft'];
var RES=['Holz','Stein','Früchte','Getreide','Honig','Wolle','Metall','Wissen','Münzen','Mahlzeiten','Werkzeuge','Waren','Wasser'];
var PLANTS={
  beere:{name:'Beerenstrauch',fruit:'Früchte',base:3,color:'#b55188',kind:'bush',era:0},
  apfel:{name:'Apfelbaum',fruit:'Früchte',base:5,color:'#d35b56',kind:'tree',era:0},
  blume:{name:'Wildblumen',fruit:'Früchte',base:1,color:'#e8a7e7',kind:'flower',era:0},
  weizen:{name:'Weizen',fruit:'Getreide',base:4,color:'#e5bd65',kind:'crop',era:1},
  birne:{name:'Birnbaum',fruit:'Früchte',base:5,color:'#bed069',kind:'tree',era:1}
};
var ANIMALS={
  katze:{name:'Katze',job:'Vorräte finden',resource:'Getreide',era:1,icon:'🐈'},
  hund:{name:'Hund',job:'Äste suchen',resource:'Holz',era:0,icon:'🐕'},
  affe:{name:'Affe',job:'Hohe Bäume ernten',resource:'Früchte',era:0,icon:'🐒'},
  vogel:{name:'Vogel',job:'Samen sammeln',resource:'Früchte',era:0,icon:'🐦'},
  biene:{name:'Bienenvolk',job:'Honig sammeln',resource:'Honig',era:0,icon:'🐝'},
  schaf:{name:'Schaf',job:'Wolle liefern',resource:'Wolle',era:1,icon:'🐑'},
  pferd:{name:'Pferd',job:'Holz transportieren',resource:'Holz',era:2,icon:'🐎'},
  elefant:{name:'Elefant',job:'Steine transportieren',resource:'Stein',era:2,icon:'🐘'},
  huhn:{name:'Huhn',job:'Nahrung finden',resource:'Getreide',era:1,icon:'🐔'},
  kuh:{name:'Kuh',job:'Futter sammeln',resource:'Getreide',era:1,icon:'🐄'}
};
var BUILD={
  lager:{name:'Lagerfeuer',era:0,cost:{Holz:2,Stein:2},need:'feuer',color:'#fd9e4f'},
  huette:{name:'Urhütte',era:0,cost:{Holz:4,Stein:2},color:'#ad7751'},
  pfad:{name:'Weg',era:0,cost:{},color:'#c5ac7a'},
  bruecke:{name:'Holzbrücke',era:0,cost:{Holz:3},color:'#a67b4f',water:true},
  garten:{name:'Garten',era:0,cost:{Holz:1},color:'#789e53'},
  haus:{name:'Lehmhaus',era:1,cost:{Holz:4,Stein:4},color:'#dfbb80'},
  markt:{name:'Tauschmarkt',era:1,cost:{Holz:5,Stein:3},color:'#da8764'},
  werkstatt:{name:'Werkstatt',era:2,cost:{Holz:4,Stein:5},color:'#956f62'},
  brunnen:{name:'Brunnen',era:3,cost:{Stein:5},color:'#7c9da0'},
  schule:{name:'Schule',era:4,cost:{Holz:4,Stein:6},color:'#efe0bc'},
  burg:{name:'Burgturm',era:5,cost:{Stein:10,Holz:3},color:'#a1a5b1'},
  fabrik:{name:'Fabrik',era:6,cost:{Stein:8,Metall:3},color:'#9a7b72'},
  labor:{name:'Labor',era:7,cost:{Stein:5,Metall:4},color:'#8ebec6'},
  buero:{name:'Büro & Kleiderladen',era:7,cost:{Stein:6,Metall:3},color:'#aac5da'},
  kuppel:{name:'Zukunftskuppel',era:8,cost:{Metall:8,Wissen:3},color:'#83ded3'}
};
// Production recipes: each cycle uses inputs once and fills a finite local output store.
var FACILITIES={
 lager:{desc:'Am Feuer wird aus Früchten eine warme Mahlzeit.',input:{'Früchte':2,Holz:1},output:'Mahlzeiten',amount:3,duration:3},
 garten:{desc:'Der Garten wächst mit Zeit und Pflege.',input:{},output:'Früchte',amount:3,duration:5},
 werkstatt:{desc:'Handwerk: Holz und Stein werden zu Werkzeug.',input:{Holz:2,Stein:2},output:'Werkzeuge',amount:2,duration:4},
 brunnen:{desc:'Der Brunnen füllt regelmäßig Wasservorräte.',input:{},output:'Wasser',amount:3,duration:4},
 schule:{desc:'Lernen und Lehren bringen neues Wissen.',input:{Holz:1},output:'Wissen',amount:2,duration:5},
 fabrik:{desc:'Die Fabrik verarbeitet Metall und Holz zu Handelswaren.',input:{Holz:2,Metall:2},output:'Waren',amount:4,duration:6},
 labor:{desc:'Im Labor entstehen neue Erkenntnisse.',input:{Stein:2,Werkzeuge:1},output:'Wissen',amount:4,duration:6},
 kuppel:{desc:'Die Zukunftskuppel erforscht neue Technologien.',input:{Metall:1,Werkzeuge:1},output:'Wissen',amount:5,duration:8}
};
function facility(w,x,y){var t=tile(w,x,y);if(!t||!FACILITIES[t.build])return null;if(!t.facility)t.facility={worker:null,remaining:0,stock:0,active:false,completed:0};return t.facility;}
function availableWorkers(w){var assigned={};Object.keys(w.tiles).forEach(function(k){var t=w.tiles[k];if(t.facility&&(t.facility.active||t.facility.remaining>0)&&t.facility.worker!==null)assigned[t.facility.worker]=true;});return (w.people||[]).filter(function(p){return !assigned[p.id];});}
function configureFacility(w,x,y,active){var t=tile(w,x,y),f=facility(w,x,y);if(!f)return fail('Dieses Gebäude hat keine Produktionsanlage.');if(!active){if(f.remaining>0){f.active=false;return ok('Produktion pausiert; Auftrag und Mitarbeiter bleiben erhalten.');}f.active=false;f.worker=null;return ok('Produktion beendet.');}
 if(f.active)return ok('Produktion läuft bereits.');var used={};Object.keys(w.tiles).forEach(function(k){var o=w.tiles[k].facility;if(o&&o!==f&&(o.active||o.remaining>0)&&o.worker!==null)used[o.worker]=true;});var person=(w.people||[]).find(function(p){return p.id===f.worker&&!used[p.id];})||availableWorkers(w)[0];if(!person&&w.mode!=='creative')return fail('Du brauchst einen freien Bewohner. Baue ein Wohnhaus.');f.worker=person?person.id:null;f.active=true;return ok('Produktion gestartet. Rohstoffe werden pro Auftrag verbraucht.');}
function finishFacilities(w){Object.keys(w.tiles).forEach(function(k){var t=w.tiles[k],f=t.facility,d=FACILITIES[t.build];if(!f||!d||!f.active)return;if(f.stock+d.amount>30&&f.remaining===0)return;if(f.remaining===0){if(!pay(w,d.input))return;f.remaining=d.duration;}f.remaining--;if(f.remaining===0){f.stock+=d.amount;f.completed++;if(d.output==='Wissen'){w.research++;mark(w,'forschung','forschung');}}});}
function collectFacility(w,x,y){var t=tile(w,x,y),f=facility(w,x,y);if(!f||!f.stock)return fail('Im Lager wartet noch nichts.');var d=FACILITIES[t.build],n=f.stock;add(w,d.output,n);f.stock=0;return ok('+'+n+' '+d.output+' aus dem Gebäudelager.');}
var ACH={funke:'Der erste Funke',werkzeug:'Stein auf Stein',heim:'Ein kleines Zuhause',ernten:'Grüner Daumen',tier:'Ein neuer Freund',train:'Ein gutes Team',tausch:'Ein fairer Tausch',biene:'Bienenfreund',kreuz:'Blütenzauber',zucht:'Eine neue Generation',forschung:'Wissensdurst',epoche:'Ein neues Zeitalter',job:'Karrierestart',bauen:'Kleine Welt, große Ideen',wachsen:'Die Natur findet einen Weg'};
var MILE=[
 ['werkzeug','feuer','heim','ernten'],['anbau','handel','tier'],['metall','handel','heim'],['metall','handel','heim'],['forschung','heim','handel'],['forschung','heim','handel'],['forschung','metall','heim'],['forschung','beruf','heim']
];
var TASK={werkzeug:'Steinwerkzeug herstellen',feuer:'Feuer entdecken',heim:'Wohngebäude bauen',ernten:'Pflanze ernten',anbau:'Getreide anbauen',handel:'Rohstoffe tauschen',tier:'Tier anfreunden',metall:'Metall herstellen',forschung:'Forschung durchführen',beruf:'Beruf beginnen'};
function key(x,y){return x+','+y;}
function hash(x,y,s){var h=(Math.imul(x+100,73856093)^Math.imul(y+100,19349663)^s)>>>0;h=Math.imul(h^(h>>>16),2246822507)>>>0;return ((h^(h>>>13))>>>0)/4294967296;}
function water(x,y,seed){return Math.abs(y-(Math.sin(x*.27+seed%19)*2+6))<1.05;}
function terrain(x,y,seed){if(water(x,y,seed))return 'water';var r=hash(x,y,seed);return r<.055?'rock':r<.17?'wood':r<.26?'wild':'grass';}
function newWorld(mode,era,seed){
 era=Math.max(0,Math.min(8,Number(era)||0)); var r={};RES.forEach(function(k){r[k]=0;});r.Holz=5;r.Stein=4;r['Früchte']=5;if(era>=2)r.Metall=5;if(era>=4)r.Wissen=3;if(era>=7)r['Münzen']=5;
 var w={version:1,mode:mode==='creative'?'creative':'discover',era:era,startEra:era,seed:seed||Date.now()%1000000000,day:1,tick:0,next:1,people:[{id:0,name:"Ari",x:0,y:0}],res:r,tiles:{},plants:[],animals:[],milestones:{},ach:{},research:0,clothes:false,job:false,buildCount:0,settings:{nature:true,weather:true,progress:true},cursor:{x:0,y:0},speed:1,crossPlant:null,crossAnimal:null};
 for(var i=0;i<era;i++){MILE[i].forEach(function(k){w.milestones[k]=true;});}
 // Prior knowledge stays known; each era requires its own milestones anew.
 if(era>0){w.milestones.feuer=true;w.milestones.werkzeug=true;}
 w.milestones.heim=false;w.milestones.handel=false;w.milestones.forschung=false;w.milestones.beruf=false;
 plant(w,'beere',-2,0,true,true);plant(w,'apfel',2,-2,true,true);plant(w,'blume',0,2,true,true);
 return w;
}
function ok(message){return {ok:true,message:message};}function fail(message){return {ok:false,message:message};}
function add(w,k,n){w.res[k]=(w.res[k]||0)+n;}
function pay(w,cost){if(w.mode==='creative')return true;var ks=Object.keys(cost);if(ks.some(function(k){return (w.res[k]||0)<cost[k];}))return false;ks.forEach(function(k){add(w,k,-cost[k]);});return true;}
function award(w,k){if(!w.ach[k])w.ach[k]=w.day;}
function mark(w,m,a){w.milestones[m]=true;if(a)award(w,a);}
function tile(w,x,y){return w.tiles[key(x,y)]||null;}
function ground(w,x,y){var t=tile(w,x,y);return t&&t.terrain?t.terrain:terrain(x,y,w.seed);}
function plantAt(w,x,y){return w.plants.find(function(p){return p.x===x&&p.y===y;});}
function animalAt(w,x,y){return w.animals.find(function(a){return a.x===x&&a.y===y;});}
function free(w,x,y){var t=tile(w,x,y);return ground(w,x,y)!=='water'&&!(t&&t.build)&&!plantAt(w,x,y);}
function place(w,k,x,y){var b=BUILD[k],t=tile(w,x,y);if(!b)return fail('Unbekanntes Gebäude');if(w.mode!=='creative'&&(w.era<b.era||(b.need&&!w.milestones[b.need])))return fail('Dafür fehlt noch eine Entdeckung.');if(t&&t.build||plantAt(w,x,y))return fail('Hier ist schon etwas.');if((ground(w,x,y)==='water')!==!!b.water)return fail(b.water?'Die Brücke braucht Wasser.':'Hier ist Wasser.');if(!pay(w,b.cost))return fail('Nicht genug Rohstoffe.');w.tiles[key(x,y)]={terrain:ground(w,x,y),build:k};w.buildCount++;if(['huette','haus'].indexOf(k)>=0){mark(w,'heim','heim');if(!w.people)w.people=[];if(w.people.length<40)w.people.push({id:w.next++,name:['Mika','Lina','Noa','Tilda','Jona','Sam','Nuri','Mara'][w.people.length%8],x:x,y:y});}if(w.buildCount>=5)award(w,'bauen');return ok(b.name+' gebaut!');}
function landscape(w,k,x,y){if(w.mode!=='creative')return fail('Geländeänderung ist im Kreativmodus frei.');if(['grass','water','wood','rock'].indexOf(k)<0)return fail('Unbekannter Boden.');if(plantAt(w,x,y)||animalAt(w,x,y)||tile(w,x,y)&&tile(w,x,y).build)return fail('Bitte zuerst das Feld freimachen.');w.tiles[key(x,y)]={terrain:k};return ok('Landschaft gestaltet.');}
function remove(w,x,y){var a=animalAt(w,x,y),p=plantAt(w,x,y),t=tile(w,x,y);if(a)return fail('Tiere bleiben bei dir. Wähle ein anderes Feld.');if(p){w.plants=w.plants.filter(function(v){return v.id!==p.id;});return ok('Pflanze entfernt.');}if(t&&t.build){if(t.facility&&t.facility.stock&&FACILITIES[t.build])add(w,FACILITIES[t.build].output,t.facility.stock);w.tiles[key(x,y)]={terrain:t.terrain};return ok('Gebäude entfernt; fertige Waren eingesammelt.');}return fail('Hier gibt es nichts zu entfernen.');}
function gather(w,x,y){var p=plantAt(w,x,y);if(p)return harvest(w,p.id);var g=ground(w,x,y);if(g==='water')return fail('Hier plätschert nur Wasser.');if(tile(w,x,y)&&tile(w,x,y).build)return fail('Hier steht ein Gebäude.');var k=g==='wood'?'Holz':g==='rock'?'Stein':'Früchte';var n=g==='grass'?1:3;add(w,k,n);if(g==='wood'||g==='rock')w.tiles[key(x,y)]={terrain:'grass'};var r=ok('+'+n+' '+k+(g==='wood'?' · Baum gefällt.':g==='rock'?' · Fels abgebaut.':' gesammelt.'));r.sound=g==='wood'?'chop':g==='rock'?'mine':'harvest';return r;}
function learn(w,k){if(k==='werkzeug'){if(w.milestones.werkzeug)return fail('Schon entdeckt.');if(!pay(w,{Holz:1,Stein:2}))return fail('Du brauchst 1 Holz und 2 Stein.');mark(w,k,'werkzeug');return ok('Steinwerkzeug entdeckt!');}
 if(k==='feuer'){if(w.milestones.feuer)return fail('Feuer ist schon bekannt.');if(!w.milestones.werkzeug&&w.mode!=='creative')return fail('Lerne zuerst Steinwerkzeuge.');if(!pay(w,{Holz:2,Stein:1}))return fail('Du brauchst 2 Holz und 1 Stein.');mark(w,k,'funke');return ok('Der erste Funke! Lagerfeuer sind jetzt möglich.');}
 if(k==='metall'){if(w.era<2&&w.mode!=='creative')return fail('Ab der Bronzezeit.');if(!pay(w,{Stein:3,Holz:1}))return fail('Du brauchst 3 Stein und 1 Holz.');add(w,'Metall',3);mark(w,'metall');return ok('3 Metall verarbeitet.');}return fail('Unbekannte Entdeckung.');}
function plant(w,k,x,y,initial,mature,traits){var d=PLANTS[k];if(!d)return fail('Unbekannte Pflanze.');if(!initial&&w.mode!=='creative'&&w.era<d.era)return fail('Diese Pflanze ist noch nicht entdeckt.');if(!free(w,x,y))return fail('Suche ein freies Landfeld.');if(w.plants.length>=400)return fail('Diese Welt hat bereits 400 Pflanzen.');if(!initial&&!pay(w,{'Früchte':1}))return fail('Du brauchst 1 Frucht als Saatgut.');var v={id:w.next++,type:k,x:x,y:y,growth:mature?100:12,traits:traits||{yield:1+Math.floor(hash(x,y,w.seed)*3),vigor:1+Math.floor(hash(y,x,w.seed+19)*3),color:variantColor(d.color,hash(x,y,w.seed+319))},generation:1};w.plants.push(v);if(k==='weizen')mark(w,'anbau');return ok(d.name+' gepflanzt.');}
function harvest(w,id){var p=w.plants.find(function(v){return v.id===id;});if(!p)return fail('Keine Pflanze.');if(p.growth<100)return fail('Die Pflanze wächst noch ('+Math.floor(p.growth)+' %).');var d=PLANTS[p.type],n=d.base+p.traits.yield;add(w,d.fruit,n);p.growth=40;mark(w,'ernten','ernten');return ok('+'+n+' '+d.fruit+' geerntet.');}
function pet(w,k,x,y){var d=ANIMALS[k];if(!d)return fail('Unbekanntes Tier.');if(w.mode!=='creative'&&w.era<d.era)return fail('Dieses Tier wird später entdeckt.');if(ground(w,x,y)==='water'||animalAt(w,x,y))return fail('Suche ein freies Landfeld.');if(w.animals.length>=80)return fail('Diese Welt hat bereits 80 Tiere.');if(!pay(w,{'Früchte':2}))return fail('Du brauchst 2 Früchte.');var id=w.next++;w.animals.push({id:id,type:k,name:d.name+' '+id,x:x,y:y,trust:1,trained:false,traits:{skill:1+Math.floor(hash(x,y,id)*3),speed:1+Math.floor(hash(y,x,id)*3)},generation:1});mark(w,'tier','tier');if(k==='biene')award(w,'biene');return ok(d.name+' ist jetzt dein Freund.');}
function train(w,id){var a=w.animals.find(function(v){return v.id===id;});if(!a)return fail('Wähle erst ein Tier.');if(a.trust>=3)return fail('Dieses Tier ist bereits trainiert.');if(!pay(w,{'Früchte':1}))return fail('Du brauchst eine Frucht.');a.trust++;if(a.trust>=3){a.trained=true;award(w,'train');return ok(a.name+' hat eine Aufgabe gelernt!');}return ok('Vertrauen '+a.trust+'/3');}
function emptyNear(w,x,y,animal){for(var r=1;r<=5;r++){for(var i=-r;i<=r;i++){for(var j=-r;j<=r;j++){if(Math.max(Math.abs(i),Math.abs(j))!==r)continue;var xx=x+i,yy=y+j;if(free(w,xx,yy)&&(!animal||!animalAt(w,xx,yy)))return {x:xx,y:yy};}}}return null;}
function average(a,b,seed){return Math.max(1,Math.min(5,Math.round((a+b)/2+(seed<.25?-1:seed>.75?1:0))));}
function variantColor(color,v){var n=parseInt(color.slice(1),16),d=Math.round((v-.5)*46);return '#'+[16,8,0].map(function(q){return ('0'+Math.max(0,Math.min(255,((n>>q)&255)+d)).toString(16)).slice(-2);}).join('');}
function blend(a,b){function channel(str,i){return parseInt(str.slice(i,i+2),16);}var result='#';[1,3,5].forEach(function(i){result+=('0'+Math.round((channel(a,i)+channel(b,i))/2).toString(16)).slice(-2);});return result;}
function cross(w,id){var p=w.plants.find(function(v){return v.id===id;});if(!p)return fail('Wähle eine Pflanze.');if(w.era<1&&w.mode!=='creative')return fail('Gezielte Kreuzung ist ab der Jungsteinzeit möglich.');if(!w.crossPlant||w.crossPlant===id){w.crossPlant=id;return ok('Erste Pflanze gewählt. Wähle eine zweite derselben Art.');}var a=w.plants.find(function(v){return v.id===w.crossPlant;});if(!a||a.type!==p.type){w.crossPlant=id;return fail('Nur Sorten derselben Pflanzenart kreuzen. Neue erste Pflanze gewählt.');}if(a.growth<100||p.growth<100)return fail('Beide Pflanzen müssen ausgewachsen sein.');var pos=emptyNear(w,p.x,p.y,false);if(!pos||w.plants.length>=400)return fail('Kein Platz für den Nachwuchs.');if(!pay(w,{'Früchte':2}))return fail('Du brauchst 2 Früchte.');var traits={yield:average(a.traits.yield,p.traits.yield,hash(id,a.id,w.day)),vigor:average(a.traits.vigor,p.traits.vigor,hash(a.id,id,w.day)),color:blend(a.traits.color,p.traits.color)};plant(w,p.type,pos.x,pos.y,true,false,traits);w.plants[w.plants.length-1].generation=Math.max(a.generation,p.generation)+1;w.crossPlant=null;award(w,'kreuz');return ok('Neue Sorte, Generation '+w.plants[w.plants.length-1].generation+'!');}
function breed(w,id){var p=w.animals.find(function(v){return v.id===id;});if(!p)return fail('Wähle ein Tier.');if(w.era<1&&w.mode!=='creative')return fail('Zucht ist ab der Jungsteinzeit möglich.');if(!w.crossAnimal||w.crossAnimal===id){w.crossAnimal=id;return ok('Erstes Tier gewählt. Wähle ein zweites derselben Art.');}var a=w.animals.find(function(v){return v.id===w.crossAnimal;});if(!a||a.type!==p.type){w.crossAnimal=id;return fail('Nur Tiere derselben Art. Neues erstes Tier gewählt.');}if(a.trust<2||p.trust<2)return fail('Beide Tiere brauchen Vertrauen 2.');if((a.bredDay===w.day)||(p.bredDay===w.day))return fail('Die Tiere brauchen bis morgen Ruhe.');var pos=emptyNear(w,p.x,p.y,true);if(!pos||w.animals.length>=80)return fail('Kein Platz.');if(!pay(w,{'Früchte':3}))return fail('Du brauchst 3 Früchte.');var num=w.next++;w.animals.push({id:num,type:p.type,name:ANIMALS[p.type].name+' '+num,x:pos.x,y:pos.y,trust:1,trained:false,generation:Math.max(a.generation,p.generation)+1,traits:{skill:average(a.traits.skill,p.traits.skill,hash(id,a.id,w.day)),speed:average(a.traits.speed,p.traits.speed,hash(a.id,id,w.day))}});a.bredDay=w.day;p.bredDay=w.day;w.crossAnimal=null;award(w,'zucht');return ok('Tiernachwuchs! Generation '+w.animals[w.animals.length-1].generation+'.');}
function trade(w,from,to){if(from===to||RES.indexOf(from)<0||RES.indexOf(to)<0)return fail('Wähle zwei verschiedene Rohstoffe.');if(w.mode==='creative')return ok('Im Kreativmodus sind alle Rohstoffe unbegrenzt.');if(!pay(w,(function(){var c={};c[from]=3;return c;})()))return fail('Du brauchst 3 '+from+'.');add(w,to,2);mark(w,'handel','tausch');return ok('3 '+from+' gegen 2 '+to+' getauscht.');}
function research(w){if(w.era<4&&w.mode!=='creative')return fail('Forschung beginnt in der Antike.');if(!pay(w,{Holz:2,Stein:2}))return fail('Du brauchst 2 Holz und 2 Stein.');add(w,'Wissen',2);w.research++;mark(w,'forschung','forschung');return ok('Forschung abgeschlossen! +2 Wissen.');}
function clothing(w){if(w.mode!=='creative'&&w.era<7)return fail('Ab der Moderne.');if(w.clothes)return fail('Du hast bereits passende Kleidung.');if(!pay(w,{Wolle:2}))return fail('Du brauchst 2 Wolle.');w.clothes=true;return ok('Bewerbungskleidung gefunden und angezogen.');}
function job(w){if(w.mode!=='creative'&&w.era<7)return fail('Ab der Moderne.');if(!w.clothes)return fail('Besorge zuerst passende Kleidung.');if(w.job)return fail('Du hast bereits eine Stelle.');w.job=true;mark(w,'beruf','job');return ok('Bewerbung erfolgreich! Du verdienst jetzt Münzen.');}
function remaining(w){return w.era>=8?[]:MILE[w.era].filter(function(k){return !w.milestones[k];});}
function advance(w){if(w.era>=8)return fail('Du bist bereits in der Zukunft.');if(!w.settings.progress)return fail('Epochenaufstieg ist deaktiviert.');var missing=remaining(w);if(w.mode!=='creative'&&missing.length)return fail('Noch offen: '+missing.map(function(k){return TASK[k];}).join(', '));w.era++;w.milestones.heim=false;w.milestones.handel=false;w.milestones.forschung=false;w.milestones.metall=false;w.milestones.beruf=false;award(w,'epoche');return ok('Willkommen in der '+ERAS[w.era]+'!');}
function tick(w){w.tick++;finishFacilities(w);if(!w.people)w.people=[{id:0,name:'Ari',x:0,y:0}];if(w.tick%12===0){w.day++;if(w.job)add(w,'Münzen',3);}
 var bees=w.animals.filter(function(a){return a.type==='biene';}),birds=w.animals.filter(function(a){return a.type==='vogel';});var near=function(p,list){return list.some(function(a){return Math.abs(a.x-p.x)+Math.abs(a.y-p.y)<=5;});};
 w.plants.forEach(function(p){p.growth=Math.min(100,p.growth+2+p.traits.vigor+(near(p,bees)?3:0));});
 if(w.settings.nature&&w.tick%12===0&&w.plants.length<400){var mature=w.plants.filter(function(p){return p.growth>=100;});for(var i=0;i<mature.length;i++){var p=mature[i];if(!near(p,bees)&&!near(p,birds))continue;if(hash(p.id,w.tick,w.seed)<.48){var pos=emptyNear(w,p.x,p.y,false);if(pos){plant(w,p.type,pos.x,pos.y,true,false,Object.assign({},p.traits));w.plants[w.plants.length-1].generation=p.generation+1;award(w,'wachsen');break;}}}}
 if(w.tick%4===0){w.animals.forEach(function(a){if(!a.trained)return;var d=ANIMALS[a.type];if(a.type==='affe'){var p=w.plants.find(function(p){return PLANTS[p.type].kind==='tree'&&p.growth>=100&&Math.abs(p.x-a.x)+Math.abs(p.y-a.y)<=6;});if(!p)return;p.growth=55;}add(w,d.resource,a.traits.skill);});}
}
function validate(w){var valid=!!(w&&w.version===1&&ERAS[w.era]&&w.tiles&&Array.isArray(w.plants)&&Array.isArray(w.animals)&&w.res&&w.settings&&w.ach&&w.cursor&&w.milestones);if(valid){RES.forEach(function(k){if(!Number.isFinite(w.res[k]))w.res[k]=0;});if(!w.people)w.people=[{id:0,name:'Ari',x:0,y:0}];}return valid;}
return {ERAS:ERAS,RES:RES,PLANTS:PLANTS,ANIMALS:ANIMALS,BUILD:BUILD,FACILITIES:FACILITIES,facility:facility,configureFacility:configureFacility,collectFacility:collectFacility,availableWorkers:availableWorkers,ACH:ACH,TASK:TASK,newWorld:newWorld,hash:hash,ground:ground,tile:tile,plantAt:plantAt,animalAt:animalAt,free:free,place:place,landscape:landscape,remove:remove,gather:gather,learn:learn,plant:plant,harvest:harvest,pet:pet,train:train,cross:cross,breed:breed,trade:trade,research:research,clothing:clothing,job:job,remaining:remaining,advance:advance,tick:tick,validate:validate};
});
