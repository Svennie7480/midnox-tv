const A=require("node:assert/strict"),P=require("../assets/model"),C=require("../assets/punch");
const s=P.makeState(),start=new Date(2026,11,19,21,30).getTime(),date=C.localDate(start);
const e=P.upsert(s,{date,name:"Nacht",short:"N",kind:"work",start:"21:30",end:"05:30",break:30});
C.begin(s,e.id,start);A.throws(()=>C.begin(s,e.id,start));C.pause(s,start+2*3600000);C.resume(s,start+2.5*3600000);A.equal(C.elapsed(s.settings.punch,start+3*3600000).work,2.5*3600000);
const b=P.parseBackup(JSON.stringify(s));A.equal(b.settings.punch.paused,1800000);const saved=C.finish(b,start+8*3600000);A.equal(saved.actual.start,"21:30");A.equal(saved.actual.end,"05:30");A.equal(saved.actual.break,30);A.equal(P.actualMinutes(saved),450);A.equal(b.settings.punch,null);A.throws(()=>C.begin(b,e.id,start));
const blank=P.makeState();C.begin(blank,"",start);A.throws(()=>C.finish(blank,start+30000));C.pause(blank,start+3600000);const unplanned=C.finish(blank,start+5400000);A.equal(unplanned.name,"Ungeplanter Dienst");A.equal(P.actualMinutes(unplanned),60);
const old=P.makeState();delete old.settings.punch;delete old.settings.theme;A.equal(P.parseBackup(old).settings.theme,"system");A.equal(P.parseBackup(old).settings.punch,null);
console.log("PUNCH PASS: split pauses, overnight, recovery, existing actual protection, unplanned duty");

// Native asset allowlist must include every script referenced by index.html.
const fs=require("node:fs"),path=require("node:path"),root=path.join(__dirname,".."),index=fs.readFileSync(path.join(root,"assets/index.html"),"utf8"),native=fs.readFileSync(path.join(root,"src/de/midnox/pilot/MainActivity.java"),"utf8");for(const m of index.matchAll(/<script src="([^"]+)"/g))A(native.includes('"/assets/'+m[1]+'"'),"Missing Android asset: "+m[1]);
