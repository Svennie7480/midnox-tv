const assert=require('node:assert/strict');global.window=global;require('../assets/catalog');const util=require('../assets/setup');
assert.ok(CATALOG.length>=330);
assert.equal(new Set(CATALOG.map(c=>c.id)).size,CATALOG.length);
assert.ok(new Set(CATALOG.map(c=>c.brand)).size>=40);
for(const c of CATALOG){if(c.net&&c.nominal)assert.ok(c.net<=c.nominal+.15);if(c.dataset==='gaia-charge/evdb'){assert.equal(c.quality,'upstream-verified');assert.ok(c.sources.length);assert.equal(c.license,'CC BY-SA 4.0');}}
const comfort=CATALOG.find(x=>x.id==='byd-surf-comfort-2026');let p=util.proposal(comfort);assert.equal(comfort.nominal,43.2);assert.equal(comfort.net,undefined);assert.equal(p.netKnown,false);assert.equal(p.battery,40.6);assert.ok(p.reference>10);
const known=CATALOG.find(x=>x.net&&x.wltp);p=util.proposal(known);assert.equal(p.netKnown,true);assert.equal(p.battery,known.net);
assert.ok(util.matches(CATALOG,'dolphin surf comfort','BYD').length>=2);
const no=util.proposal({brand:'Test',model:'Unknown'});assert.equal(no.battery,null);assert.equal(no.reference,null);
console.log(CATALOG.length+' Katalogvarianten: eindeutige IDs, Quellen/Kennzeichnung, Suche und explizite Modellannahmen bestanden.');
