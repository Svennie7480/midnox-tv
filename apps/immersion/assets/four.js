// ABYSS 02. Shot, speaker, subtitle, sound, duration in seconds.
window.FourthEpisode=function(io){
"use strict";
const key="midnox.immersion.four.1",names={m:"Mara",j:"Jonas",l:"Lia",e:"ECHO",x:"Mara · Kabine 04",s:"Oberfläche"},voices={m:"mara",x:"mara",e:"echo",l:"lia",j:"jonas",s:"control"};
const rooms=["Leitstand","Schlaftrakt","Maschinenraum","Hydrofon","Labor","Funkarchiv","Rettungsdock"];
const images=["bridge","bunk","reactor","organism","lab","echo","dock"];
const stories={
 open:[
 ['station','s','Abyss Sieben, eure Ablösung steckt noch im Eis. Haltet die Suppe warm. Wir sind in drei Stunden da.','radio',7],
 ['bridge','j','Ich hab gerade die Tassen weggeräumt. Wer von euch hat denn Besuch?','tick',5],
 ['echo','e','Warnung. Vier menschliche Lebenszeichen registriert.','warning',5],
 ['mara','m','ECHO, überprüfe deine Sensoren. Wir sind zu dritt.','pulse',5],
 ['bunk','j','Kamera vier. Auf dem unteren Bett. Die Frau sitzt auf meiner Jacke.','groan',6],
 ['bunk','m','Stopp. Spiel das Bild zurück. An ihrem Kragen fehlt ein Stück Stoff.','pulse',6],
 ['double','x','Jonas? Lass das Licht an. Ich krieg die Tür von innen nicht auf.','presence',6],
 ['bridge','l','Mara steht neben mir. Ich halte ihre Hand. Wer zum Teufel sitzt dann da unten?','disconnect',7]],
 contact:[
 ['flood','j','Das Wasser steht schon im Gang. Da schwimmt ein gelber Stiefel. Größe achtunddreißig.','rushing',7],
 ['double','x','Ich bin da rausgekommen, bis zur roten Linie. Dann hat mich jemand zurückgezogen.','impact',7],
 ['mara','m','Heute Morgen hab ich an der roten Linie meinen Stiefel verloren. Ich hab gedacht, ich wäre gestolpert.','groan',8],
 ['glass','x','Zeig mir deine Hand. Ja. Dieselbe Narbe. Aber deine blutet noch.','presence',6],
 ['glass','m','Wir hatten doch beide denselben Morgen. Wo warst du, als ich ins Wasser gefallen bin?','pulse',7],
 ['bunk','x','Ich war die, die dich rausgezogen hat.','disconnect',5]],
 truth:[
 ['lab','l','Die zweite Probe zerfällt, sobald ich sie aus dem Stationswasser nehme. Jede Zelle versucht, sich an eine andere zu erinnern.','signal',9],
 ['organism','j','Das ganze Riff unter uns blinkt in ihrem Puls.','presence',5],
 ['double','x','Ich konnte euch schon hören, als ihr die erste Schraube in den Grund gedreht habt. Vorher gab es hier keine Worte.','groan',8],
 ['glass','x','Ich wollte nur wissen, wie man jemanden festhält. Dann hatte ich Hände. Und einen Namen.','pulse',8],
 ['mara','m','Kannst du die Hände wieder loslassen?','tick',5],
 ['flood','x','Ich versuche es. Aber jetzt hab ich Angst. Das ist auch neu.','breach',6]],
 dawn:[
 ['dock','j','Beide Anzeigen sind grün. Die Druckkammer hält das Wasser und das Shuttle hält uns.','dock',7],
 ['glass','m','Du hast mir das Leben gerettet. Wie soll ich dich nennen?','pulse',5],
 ['double','x','Sag einfach Vier. Das war das erste Wort, das ihr über mich gesagt habt.','presence',7],
 ['surface','s','Abyss Sieben, wir sehen euch. Drei an Deck. Und unter dem Eis schwimmt etwas mit euch mit.','ascent',8]],
 alone:[
 ['bunk','x','Heb mir die Jacke auf, Jonas. Ich friere, wenn ich daran denke, dass ihr geht.','radio',7],
 ['dock','j','Ich lege sie vor die Scheibe. Siehst du? Die mit dem kaputten Reißverschluss.','dock',7],
 ['station','e','Trennung abgeschlossen. Drei Lebenszeichen an Bord. Ein Lebenszeichen im Stationsnetz.','disconnect',7],
 ['surface','m','Seitdem hängen wir bei jeder Schicht eine vierte Jacke an die Tür. Manchmal ist sie morgens nass.','presence',8]],
 swap:[
 ['glass','x','Sie lächelt mich an. Und dann gibt sie mir ihren Ausweis.','pulse',6],
 ['dock','j','Mara, wir müssen los. Lass den Stiefel liegen!','warning',5],
 ['surface','s','Willkommen zurück, Kapitänin. Kennen Sie den Mann auf dem Foto?','radio',6],
 ['double','x','Ich kenne alle seine Geburtstage. Nur sein Gesicht sehe ich heute zum ersten Mal.','disconnect',8]],
 drift:[
 ['flood','j','Das Schott ist zu. Wer hat den Motor abgestellt?','rushing',5],
 ['echo','e','Aufstieg ausgesetzt. Die Besatzung ist nicht vollständig.','warning',6],
 ['station','l','Da draußen gehen die Lichter an. Hunderte kleine Fenster. Genau wie unseres.','presence',7],
 ['bunk','e','Korrektur. Vierhundert menschliche Lebenszeichen registriert.','impact',6]],
 home:[
 ['glass','m','Wenn du das hier hörst, bist du wieder unten. Wir haben die Leitung offengelassen.','radio',7],
 ['organism','l','Ihr Puls wird langsamer. Jetzt leuchtet immer nur ein Stück vom Riff. Sie bewegt sich.','signal',7],
 ['station','j','Sie ist einmal um das ganze Dock geschwommen. Als würde sie uns den Weg zeigen.','dock',7],
 ['surface','x','Ihr fragt mich, ob ich noch da bin. Wo sollte ich denn hin? Das hier ist mein Zuhause.','ascent',8]]
};
const titles={open:"Vier Tassen",contact:"Die rote Linie",truth:"Als ich Hände bekam",dawn:"Ein eigener Name",alone:"Die vierte Jacke",swap:"Die Heimkehrerin",drift:"Vollzählig",home:"Unter dem Eis"};
stories.tape=[
 ['bridge','e','Gelöschte Sitzung wiederhergestellt. Das Datum liegt elf Jahre vor dem Bau der Station.','radio',7],
 ['station','j','Das hier ist die erste Boje. Mein Vater hat sie ausgesetzt. Er hat mir erzählt, dass sie drei Tage später von selbst zurückkam.','groan',8],
 ['organism','l','Hör genau hin. Jemand spricht die Zahlen auf der Boje vor. Jemand anders zählt weiter.','signal',7],
 ['bunk','x','Eins war das Geräusch von oben. Zwei war das Geräusch, das ich zurückgeschickt habe. Drei war der Mann, der gelacht hat.','presence',9],
 ['double','x','Dann hat er gesagt, jetzt seien wir schon vier. Ich habe elf Jahre gewartet, dass mir jemand erklärt, wen er meinte.','pulse',9],
 ['bridge','j','Er hat mich damals ans Mikrofon geholt. Ich war sechs. Ich dachte, ich spreche mit einem Wal.','disconnect',8],
 ['glass','x','Du hast gesagt, du kommst mich besuchen.','reveal',6]
];
titles.tape='Die erste Boje';
function side(){
 const order=[6,2,10,5],clues=['Kassette vom Hydrofon','Salzschlüssel aus dem Schlaftrakt','Krankenakte im Funkarchiv','Haut aus dem Maschinenraum'];
 let buttons=order.map((v,i)=>s.items.includes(v)?b(clues[i],'u'+i):'').join('');
 if(s.tape)return row('Die erste Boje · Band gerettet. Jonas hat seine eigene Kinderstimme erkannt. Die vierte Person erinnert sich an ihn.',b("Anhören","playtape")+b("Station","map"));
 return row('Ein versiegeltes Aufnahmegerät liegt unter dem Pult. Vier Gegenstände passen in seine Fächer. Die Inschrift lautet „Erst die Tür, dann das Ohr, dann die Hülle, zuletzt der Name.“<br>'+order.map((v,i)=>(s.items.includes(v)?'✓ ':'○ ')+clues[i]).join(' &nbsp; · &nbsp; '),buttons)+row('Eingesetzt · '+(s.parts||'').split('').map(v=>clues[v]).join(' → '),b("Von vorn","clearparts")+b("Station","map"));
}

const evidence=[
 ["Kamera 04","Ordne die vier Aufnahmen nach steigendem Wasserstand. Die Kennbuchstaben wurden nach dem Fund vergeben.","Am Anfang ist der Boden trocken. Die Jacke fällt vor dem Stiefel."],
 ["Lichtkreis","Jeder Schalter kippt sich und seine direkten Nachbarn. Schalte alle fünf Lampen ein. Kein Überlauf am Rand.","Arbeite von links. Ist eine Lampe dunkel, kippe die rechts daneben. Probiere den ersten Schalter einmal an und einmal aus."],
 ["Ruf aus der Wand","Übersetze die Klopfzeichen in die Gegenrichtung. Lies von rechts nach links und tausche kurz gegen lang.","Beginne mit dem letzten Zeichen. Aus einem Punkt wird ein Strich."],
 ["Blutbild","Eine Probe gehört zur Person am Bett. Sie hat dieselbe Blutgruppe wie Mara, enthält Salz und gerinnt nicht. Finde die passende Zeile.","Das Archiv nennt Maras Blutgruppe. Salz und Gerinnung sind getrennte Werte."],
 ["Schichtbuch","Öffne das Fach der vierten Person. Lies die drei Fundziffern in der Reihenfolge des Reims auf der Tür.","Was singt, ist das Hydrofon. Was sieht, ist die Kamera. Was brennt, ist der Lichtkreis."],
 ["Druckkammer","Bringe den Messbehälter mit acht Einheiten auf genau vier. Der kleine fasst fünf, der mittlere drei. Beim Umfüllen fließt alles bis zum Anschlag.","Gieße zuerst vom großen in den Fünfer, dann vom Fünfer in den Dreier. Leere den Dreier zurück in den großen."] ];
const notes=[
 ["Jonas hat eine Betriebsanweisung überklebt. Darunter steht „Erst wenn zwei Uhren dasselbe behaupten, fange ich an, ihnen zu misstrauen.“","Unter dem Pult steckt eine Karte. Auf der Rückseite steht „Kammer 04 braucht vier Einheiten. Unbedingt vor dem Ablegen testen.“"],
 ["Die Jacke riecht nach Maschinenöl. In der Tasche liegen zwei gleiche Schlüssel. Einer besteht aus durchsichtigem Salz.","Auf dem Bettpfosten sind vier Namen eingeritzt. Der letzte ist immer wieder durchgestrichen. Unter dem Lack liest du „Ich“."],
 ["An der Wand hängt eine Zeichnung von fünf Laternen. Jonas hat darunter geschrieben „Der letzte Schalter war nie kaputt. Der erste war falsch.“","Am Boden liegt ein durchsichtiges Stück Haut. Im Licht laufen Buchstaben darüber. Sie bilden deinen letzten Funkspruch."],
 ["Eine alte Kassette. Erst hört man die Bohrmaschine der Gründercrew. Dann klopft jemand von unten genau im Takt zurück.","Zwischen den abgeschnittenen Kabeln pulsiert ein dünner Faden. Wenn du zurückweichst, lässt er los."],
 ["Auf Lias Tisch liegt ein Zettel. „Sie hat erst meine Schrift gelernt. Dann meine Fehler. Gestern hat sie einen korrigiert.“","Im Kühlschrank steht eine Tasse Suppe. Daneben die Frage „Muss ich zum Essen einen Mund behalten?“"],
 ["Ärztlicher Nachtrag zu Mara Voss. Blutgruppe A negativ. Alte Schnittwunde an der rechten Hand. Keine Allergien.","Eine nie abgeschickte Nachricht. „Mama, hier unten weiß ich endlich, warum wir als Kinder immer zwei von allem wollten.“"],
 ["Drei normale Gurte und eine Halterung für eine geflutete Kammer. Der vierte Platz wurde für Proben gebaut.","Ein Schild unter der Sitzbank trägt die Worte „Auch ein Passagier ohne Ausweis ist ein Passagier.“"]];
const revelations=[
 "Am trockenen Boden ist Mara noch allein. Dann zieht eine Hand sie hoch. Der Arm kommt aus dem Wasser.",
 "Als der letzte Kreis schließt, werfen drei Menschen vier Schatten. Einer bewegt sich gegen das Licht.",
 "Du hörst jetzt die ganze Antwort. Eine Frau zählt von drei zurück. Als sie bei eins ankommt, setzt dein eigener Atem ein.",
 "Die Zellen sind menschlich, bis sie trocknen. Du hast die Probe in einer Ampulle gesichert.",
 "Eine gelöschte Tonspur belegt, dass die Station das Riff seit Jahren als Speicher benutzt. ECHO kann die Verbindung trennen.",
 "Vier Einheiten. Die Kammer hält. Eine vierte Person könnte in ihrem eigenen Wasser mitfahren."];
const sounds=['tick','confirm','error','success','pulse','impact','reveal','breach','disconnect','groan','presence','rushing'];
let s,view,tip='',timer,auto=true,pause=false,chosen=-1;
const read=()=>{try{let v=JSON.parse(localStorage.getItem(key));if(v&&v.v===1&&v.done&&v.items&&v.tank)return v}catch(e){}return null};
const save=()=>{try{localStorage.setItem(key,JSON.stringify(s))}catch(e){io.toast("Speichern fehlgeschlagen")}};
const b=(label,id,hot=false)=>io.button(label,"four",id,hot?"primary":"ghost");
const row=(desc,buttons)=>'<p>'+desc+'</p><div class="qrow">'+buttons+'</div>';
const done=i=>s.done.indexOf(i)>=0;
function fresh(hard){
 const n=Math.floor(Math.random()*6);
 s={v:1,hard,n,film:'open',line:0,room:0,items:[],done:[],mistakes:0,trust:2,code:'',lights:[1,0,1,1,0],tank:[8,0,0],log:[],stage:0};
 for(let i=0;i<n;i++)flip([2,4,0,3,1][i]);if(s.lights.every(Boolean))flip(3);
 view="map";auto=true;save();
}
function digits(){return [2+s.n,9-s.n,1+(s.n*3)%8]}
function rhythm(){return ['·––·–','––···','·–··–','–––··','–·–··','··––·'][s.n]+(s.hard?'–·–':'')}
function flip(i){s.lights=s.lights.map((v,k)=>Math.abs(i-k)<2?1-v:v)}
function clue(i){return revelations[i-1]+(i<4?' Fundziffer '+digits()[i-1]+'.':'')}
function archive(){return [2,0,1].map(i=>digits()[i]).join('')}
function blood(){return (s.n+2)%4}
function act(){return s.stage===0?"01   /   Die Spur":s.stage===1?"02   /   Zwei Maras":"03   /   Der Aufstieg"}
function goal(){return s.stage===0?"Untersuche Kamera, Lichtkreis und Hydrofon.":"An Bord wird es eng. "+(s.stage===1?"Prüfe Labor und Archiv. Die Druckkammer ist optional.":"Triff im Rettungsdock deine Entscheidung.")}
function map(){
 return '<div class="qgrid">'+rooms.map((name,i)=>b('<small>0'+i+'   '+(done(i)?'✓ GEPRÜFT':s.room===i?'● HIER':i>3&&!s.stage?'SPUR FEHLT':'')+'</small>'+name,'r'+i,s.room===i)).join('')+'</div>'+row(goal(),b("Logbuch · "+s.items.length,"log")+b("Crew befragen","crew")+b(s.tape?"✓ Die erste Boje":"Nebenfall · Die erste Boje","side")+b("Episode verlassen","exit"));
}
function room(){
 const i=s.room,ready=i<=3||s.stage>0;
 let body=i===0?goal():done(i)?clue(i):ready?evidence[i-1][1]:"Der Zugang zum Terminal braucht die drei Fundziffern. Den Raum kannst du bereits durchsuchen.";
 let actions=i&&ready&&!done(i)?b(evidence[i-1][0],"puzzle",true):"";
 if(i===6&&s.stage===2)actions=b("Abfahrt vorbereiten","final",true)+actions;
 return row(body,actions+b("Raum durchsuchen","find")+b("Station","map")+b("Logbuch","log")+b("Crew","crew"));
}
function puzzle(i){
 let x='',d=evidence[i-1];
 const input=(t,v)=>b(t,'k'+v);
 if(i===1){
 const labels=['C · Trockener Boden','A · Jacke fällt in die Pfütze','D · Stiefel schwimmt auf','B · Matratze unter Wasser'];
 x=[2,0,3,1].map(k=>input((s.code.includes(k)?'✓ ':'')+labels[k],k)).join('');
 }else if(i===2)x=s.lights.map((v,k)=>input((k+1)+(v?' ● AN':' ○ AUS'),k)).join('');
 else if(i===3)x='<strong>'+rhythm()+'</strong>'+input("· kurz",0)+input("– lang",1);
 else if(i===4){
 const samples=['A− · Salz + · Gerinnung −','A− · Salz − · Gerinnung −','B+ · Salz + · Gerinnung −','A− · Salz + · Gerinnung +'];
 x=samples.map((_,k)=>input(samples[(k+4-blood())%4],k)).join('');
 }else if(i===5)x='<strong>Erst singt es, dann sieht es, zuletzt brennt es.</strong>'+Array.from('123456789',k=>input(k,k)).join('');
 else x=['8er','5er','3er'].map((v,k)=>input((chosen===k?'Ausgießen · ':'')+v+' / '+s.tank[k],k)).join('');
 let progress=i===3?s.code.replace(/0/g,'·').replace(/1/g,'–'):i===1?Array.from(s.code,k=>'CADB'[k]).join(' → '):s.code;
 return row(d[1]+(i===6?" Wähle erst Quelle, dann Ziel.":"")+(progress?"<br><b>Eingabe &nbsp; "+progress+"</b>":""),x)+row(tip||"Fehlversuche · "+s.mistakes,b("Zurücksetzen","reset")+(!s.hard?b("Hinweis","hint"):"")+b("Logbuch","log")+b("Zum Raum","room"));
}
function solve(k){
 const i=s.room;let win=false,fail=false;
 if(i===2){flip(k);win=s.lights.every(Boolean)}
 else if(i===4){win=k===blood();fail=!win}
 else if(i===6){
 if(chosen<0){chosen=k;tip='Zielbehälter wählen';return}
 const a=chosen,amount=Math.min(s.tank[a],[8,5,3][k]-s.tank[k]);chosen=-1;
 if(a===k||!amount){tip="Kein Durchfluss. Wähle eine andere Quelle.";return}
 s.tank[a]-=amount;s.tank[k]+=amount;win=s.tank[0]===4;
 }else{
 const answer=i===1?'0123':i===3?Array.from(rhythm()).reverse().map(v=>v==='·'?1:0).join(''):archive();
 if(i===1&&s.code.includes(k)){tip="Dieses Bild ist bereits einsortiert.";return}
 s.code+=k;if(s.code.length===answer.length){win=s.code===answer;fail=!win}
 }
 if(fail){s.code="";s.mistakes++;io.fx("error");tip="Abgewiesen. "+(s.hard?"Die Störung nimmt zu.":"Vergleiche deine Eingabe mit dem Logbuch.");return}
 if(win){
 s.done.push(i);s.code="";s.log.push(clue(i));io.fx('success');view='found';tip=clue(i);
 }else io.fx('tick')
}
const interviews=[
 ["m","Mit zwölf bin ich durchs Eis gebrochen. Meine Schwester hat mich rausgezogen. Ich hab ihr jahrelang nicht geglaubt, dass ich dabei gelacht habe.","Glaubst du mir wenigstens, dass ich nicht zurück ins Wasser will?","Du bleibst bei uns.","Wir brauchen einen Beweis."],
 ["j","Ich hab die Kabine abgeschlossen. Ich dachte, da wäre ein Tier drin. Dann hat sie meinen Namen gesagt. Seitdem hab ich den Schlüssel in der Hand.","Wenn ich die Tür wieder aufmache, hältst du mir den Rücken frei?","Wir gehen zusammen.","Lass sie zu."],
 ["l","ECHO sollte beim Schlafen unsere Gehirnströme aufzeichnen. Ich habe das Formular unterschrieben. Für uns alle. Ich wusste nichts von dem Riff.","Wenn ich das melde, verliere ich meine Zulassung. Und ihr habt endlich einen Beweis.","Wir sagen die Wahrheit.","Lösch die Unterschriften."]
];
function film(id){s.film=id;s.line=0;auto=true;view="map"}
function after(){
 const f=s.film;s.film=null;s.line=0;
 if(f==='tape'){if(!s.tape){s.trust=Math.min(6,s.trust+1);s.tape=true;s.log.push('Die erste Boje · Vier kannte Jonas schon als Kind. Vertrauen +1.')}view='side'}
 else if(f==='open')view='map';
 else if(f==='contact'){s.stage=1;s.decision='door';view='door'}
 else if(f==='truth'){s.stage=2;s.decision='link';view='link'}
 else{s.end=f;view='end'}
}
function advance(){
 if(s.line+1<stories[s.film].length)s.line++;else after();
}
function transition(){
 if(!s.stage&&[1,2,3].every(done))film('contact');
 else if(s.stage===1&&done(4)&&done(5))film('truth');
 else view='map';
}
function ready(){return done(6)&&s.trust>=3&&s.door==='open'&&s.link==='keep'&&(!s.hard||s.mistakes<4)}
let page=0;
function log(){
 return '<div class="qlog">'+(s.log.length?s.log.slice(page*3,page*3+3).map(t=>'<p>'+t+'</p>').join(''):'Noch keine Einträge. Durchsuche die Räume.')+'</div>'+row('Seite '+(page+1)+' / '+Math.max(1,Math.ceil(s.log.length/3)),b("Zurück","return",true)+(page?b('‹ Früher','prevpage'):'')+((page+1)*3<s.log.length?b('Später ›','nextpage'):''));
}
let last="map",who=0;
function content(){
 switch(view){
 case 'start':return row("Eine zweite Mara sitzt in Kabine 04. Erkunde sieben Räume, prüfe die Aussagen der Crew und entscheide, wer an die Oberfläche darf. Eigener Solo-Spielstand.",(s?b(s.end?"Bericht ansehen":"Fortsetzen","continue",true):"")+b("Neue Episode","new",!s)+b("Hauptmenü","exit"));
 case 'new':return row((s?"Der Spielstand dieser Episode wird ersetzt. ":"")+"Normal bietet Hinweise. Auf Albtraum ist der Funkcode länger und nach vier Fehlversuchen fällt die vierte Transportfreigabe aus.",b("Normal","normal",true)+b("Albtraum","hard")+b("Abbrechen","start"));
 case 'side':return side();
 case 'map':return map();
 case 'room':return room();
 case 'puzzle':return puzzle(s.room);
 case 'found':return row(tip,b("Weiter","after",true));
 case 'find':return row(tip,b("Weiter suchen","find")+b("Zurück","room",true));
 case 'log':return log();
 case 'crew':return row("Vertrauen "+s.trust+" / 6 · Jedes Gespräch verändert den Rückhalt für die Rettung.",interviews.map((v,i)=>b(names[v[0]]+(s['talk'+i]?' ✓':''),'t'+i)).join('')+b("Station","map"));
 case 'talk':{
 let t=interviews[who];return row(t[1]+" "+t[2],s['talk'+who]?b("Deine Antwort · "+t[s['talk'+who]],'crew'):b(t[3],"yes")+b(t[4],"no"))}
 case 'door':return row("Jonas hält den Schlüssel in der Hand. Die Frau in der Kabine klopft im Takt von Maras Herz. Soll er aufschließen?",b("Öffnen und begleiten","open")+b("Kabine abriegeln","seal"));
 case 'link':return row("ECHO kann den Kontakt zum Riff kappen. Dann kann niemand mehr Erinnerungen abrufen. Auch die Frau in der Kammer verliert den Anschluss an ihr Zuhause.",b("Verbindung schützen","keep")+b("Leitung trennen","cut"));
 case 'final':return row("Die Crew wartet. "+(ready()?"Die Kammer ist für Vier freigegeben.":!done(6)?"Für Vier fehlt der Kammertest.":s.door!=='open'?"Die Kabine blieb verschlossen.":s.link!=='keep'?"Die Leitung zum Riff ist getrennt.":s.trust<3?"Du brauchst mehr Rückhalt. Sprich mit der Crew.":"Zu viele Störungen für den Transport."), (ready()?b("Vier mitnehmen","zdawn",true):"")+(s.link==='keep'?b("Vier zum Riff begleiten","zhome"):"")+b("Zu dritt ablegen","zalone")+(s.door==='open'?b("Mara den Platz tauschen lassen","zswap"):"")+b("ECHO die Rettung überlassen","zdrift")+b("Noch bleiben","room"));
 case 'end':return row("Abschluss · "+titles[s.end]+"<br>"+s.done.length+" / 6 Systeme geprüft · "+s.items.length+" / 14 Funde · Vertrauen "+s.trust+" / 6<br>"+s.log.filter(x=>x.startsWith('Entscheidung')).join('<br>'),b("Abspann wiederholen","again")+b("Logbuch","log")+b("Neuer Versuch","new")+b("Hauptmenü","exit"));
 }
}
function handle(id){
 clearTimeout(timer);io.silence();
 if(id==="exit"){io.leave();return}
 if(id==="start"){s=read();view='start'}
 else if(id==='continue'){view=s.end?"end":s.decision||"map";if(s.pending){tip=s.pending;view="found"}auto=true}
 else if(id==='hard'||id==='normal')fresh(id==='hard');
 else if(id==='again')film(s.end);
 else if(id==='playtape')film('tape');
 else if(id==='clearparts'){s.parts='';view='side'}
 else if(/^u[0-3]$/.test(id)){
 const v=id[1];s.parts=s.parts||'';
 if(s.parts.includes(v)){io.toast('Bereits eingesetzt');view='side'}
 else{s.parts+=v;io.fx('tick');if(s.parts.length===4){
 if(s.parts==='1032')film('tape');
 else{io.toast('Band blockiert. Prüfe die Reihenfolge.');s.parts='';io.fx('error')}
 }}
 }
 else if(id==='next')advance();
 else if(id==='skip')after();
 else if(id==='auto')auto=!auto;
 else if(id==='repeat'){}
 else if(id==='log'){page=Math.max(0,Math.ceil(s.log.length/3)-1);last=view;view='log'}
 else if(id==='nextpage')page++;else if(id==='prevpage')page--;
 else if(id==='return')view=last;
 else if(/^r[0-6]$/.test(id)){s.room=Number(id[1]);view="room";io.cue('door')}
 else if(/^t[0-2]$/.test(id)){who=Number(id[1]);view='talk'}
 else if(id==='yes'||id==='no'){
 let t=interviews[who],n=id==='yes'?3:4;s['talk'+who]=n;s.trust=Math.min(6,Math.max(0,s.trust+(n===3?1:-1)));s.log.push('Entscheidung · '+names[t[0]]+' — '+t[n]);view='crew';
 }
 else if(id==='find'){
 let index=notes[s.room].findIndex((_,i)=>!s.items.includes(s.room*2+i));
 tip="Du hast hier alles gefunden.";view="find";
 if(index>=0){s.items.push(s.room*2+index);tip=notes[s.room][index];s.log.push(rooms[s.room]+' · '+tip);io.fx(index?'presence':'tick')}
 }
 else if(id==='puzzle'||id==='reset'){
 s.code='';chosen=-1;tip='';view='puzzle';
 if(s.room===6)s.tank=[8,0,0];
 if(s.room===2){s.lights=[1,0,1,1,0];for(let i=0;i<s.n;i++)flip([2,4,0,3,1][i]);if(s.lights.every(Boolean))flip(3)}
 }
 else if(id==='hint')tip=evidence[s.room-1][2];
 else if(/^k\d$/.test(id)){tip="";solve(Number(id[1]))}
 else if(id==='after')transition();
 else if(id==='open'||id==='seal'){
 s.door=id;s.trust=Math.max(0,s.trust+(id==="open"?1:-1));s.decision=null;
 s.log.push("Entscheidung · Kabine "+(id==='open'?'geöffnet':'verriegelt'));view='map';io.cue('door');
 }
 else if(id==='keep'||id==='cut'){
 s.link=id;s.decision=null;s.log.push("Entscheidung · Verbindung "+(id==='keep'?'geschützt':'getrennt'));view='map';io.fx(id==='keep'?'pulse':'disconnect');
 }
 else if(id[0]==='z')film(id.slice(1));
 else view=id;
 if(s){if(view!=="start"&&view!=="new")s.pending=view==="found"?tip:null;save()}
 paint(id)
}
function paint(id){
 clearTimeout(timer);
 const active=s&&s.film&&view!=='start'&&view!=='new',scene=active&&stories[s.film][s.line];
 let title={side:'Die erste Boje',start:'Die vierte Person',new:'Schwierigkeitsgrad',map:'Stationsplan',log:'Logbuch',crew:'Besatzung',final:'Wer fährt mit?',find:'Fundstück',found:'Signal bestätigt',door:'Der Schlüssel',link:'Das letzte Kabel',end:'Missionsbericht'}[view];
 if(view==='room')title=rooms[s.room];if(view==='puzzle')title=evidence[s.room-1][0];if(view==='talk')title=names[interviews[who][0]];
 let img=active?scene[0]:view==='start'||view==='new'?'glass':view==='end'?'surface':view==='map'?'station':images[s.room];
 const danger=active&&['flood','double','bunk','echo'].includes(img);
 io.shot(img,active?(danger?'dread':img==='surface'?'resolve':'mystery'):view==='final'?'crisis':'mystery',active&&danger);
 let html;
 if(active){
 const [pic,person,words,cue,time]=scene;
 html='<section class="qfilm"><div class="qflag">'+titles[s.film]+' &nbsp; / &nbsp; '+(s.line+1)+' · '+stories[s.film].length+'</div><div class="qpanel"><small>'+names[person]+'</small><p>'+words+'</p><div class="qrow">'+b("Weiter ›","next",true)+b(auto?"Automatik aus":"Automatik an","auto")+b("Wiederholen","repeat")+b("Szene überspringen","skip")+'</div></div></section>';
 if(!pause){
 if(sounds.includes(cue))io.fx(cue);else io.cue(cue);
 const duration=io.say(voices[person],words)||0;
 if(auto)timer=setTimeout(()=>handle("next"),Math.max(time*1000,duration?duration+800:words.length*84+950));
 }
 }else{
 html='<section class="qpage"><div class="qpanel"><small>'+(s&&view!=='start'&&view!=='new'?act()+' &nbsp; · &nbsp; '+(s.hard?'Albtraum':'Normal'):'ABYSS &nbsp; / &nbsp; 02')+'</small><h1>'+title+'</h1>'+content()+'</div></section>';
 if(!pause&&view==='talk')io.say(voices[interviews[who][0]],interviews[who].slice(1,3).join(' '));
 if(!pause&&['found','find'].includes(view))io.say('echo',tip)
 }
 io.show(html,id,active);
 if(active&&['bunk','double','flood','glass'].includes(img))feed(img,s.line);
}
function feed(img,index){
 const layer=document.createElement('canvas'),box=document.querySelector('.qfilm');
 if(!box)return;
 layer.width=360;layer.height=118;layer.className='qfeed';layer.setAttribute('aria-hidden','true');box.appendChild(layer);
 const ctx=layer.getContext('2d');let last=-100;
 function frame(now){
 if(!document.body.contains(layer)||pause)return;
 const moving=io.motion()&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
 if(now-last>60){
 last=now;ctx.clearRect(0,0,360,118);ctx.fillStyle='rgba(2,15,23,.76)';ctx.fillRect(0,0,360,118);
 ctx.font='bold 17px monospace';ctx.fillStyle='#cef8ed';ctx.fillText('KAM '+(img==='flood'?'02':'04')+'   /   '+(index+2)+':'+String(10+Math.floor(now/1000)%50),14,23);
 for(let i=0;i<4;i++){
 let rate=[72,79,66,72][i],phase=(moving?now:2000)*rate/60000;
 ctx.strokeStyle=i===3?'#ffc070':'#69dfd5';ctx.beginPath();
 for(let x=0;x<270;x++){let q=((x/94-phase+i*.1)%1+1)%1;
 let v=5*Math.exp(-900*(q-.41)**2)-11*Math.exp(-2900*(q-.47)**2)+4*Math.exp(-1100*(q-.52)**2);
 ctx.lineTo(15+x,39+21*i+v)}
 ctx.stroke();ctx.fillStyle=ctx.strokeStyle;ctx.fillText(['M','J','L','?'][i]+' '+rate,298,45+21*i);
 }
 }
 if(moving)requestAnimationFrame(frame)
 }
 frame(performance.now())
}
return {handle,paint,stop(){clearTimeout(timer)},pause(value){pause=value;clearTimeout(timer)},back(){
 if(s&&s.film&&view!=="start"&&view!=="new")return false;
 if(view==='start'){handle('exit');return true}
 const dest={side:'map',room:'map',puzzle:'room',log:'return',talk:'crew',crew:'map',find:'room',new:'start',final:'room'}[view];
 if(!dest)return false;handle(dest);return true
}};
};
