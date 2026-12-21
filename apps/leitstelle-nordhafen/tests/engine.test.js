const A=require("node:assert/strict"),D=require("../assets/engine");
for(let id of Object.keys(D.SCENARIOS)){
 let s=D.create(id,42),t=D.create(id,42);D.tick(s,15);D.tick(t,15);A.deepEqual(s,t);
 let e=D.active(s)[0];A(e);let budget=s.budget;
 if(e.type==="traffic"){D.act(s,e.id,"detour");A(e.mitigated);A.equal(s.budget,budget-145);A.throws(()=>D.act(s,e.id,"detour"))}
 if(e.type==="surge"){let count=s.buses.length;D.act(s,e.id,"extra");A.equal(s.buses.length,count+1);A.equal(s.budget,budget-320);D.tick(s,4);A.equal(s.buses.at(-1).phase,"dwell");}
 D.tick(s,600);A(s.finished);A.equal(s.minute,D.SCENARIOS[id].start+D.SCENARIOS[id].duration);A(s.stats.boarded>0);A(s.stats.delivered>0);A(s.stats.stops>0);A(D.ontime(s)>=0&&D.ontime(s)<=100);A(D.satisfaction(s)>=0&&D.satisfaction(s)<=100);A(s.buses.every(b=>b.passengers<=b.capacity&&b.passengers>=0));A(Object.values(s.queues).every(q=>q.count>=0&&q.wait>=0));A.throws(()=>D.act(s,e.id,"info"));A.deepEqual(D.check(JSON.parse(JSON.stringify(s))).stats,s.stats);
}
let s=D.create("morning");D.tick(s,28);let e=D.active(s).find(e=>e.type==="breakdown");A(e);let b=s.buses.find(b=>b.id===e.bus);A.equal(b.phase,"blocked");D.act(s,e.id,"technician");D.tick(s,7);A(e.resolved);A.notEqual(b.phase,"blocked");let b2=s.buses.find(b=>!b.incident);D.busAction(s,b2.id,"priority");A(b2.priority);A.throws(()=>D.busAction(s,b2.id,"priority"));A.throws(()=>D.check({}));
console.log("ENGINE PASS: deterministic simulation, all scenarios, dispatch/reserve/repair, capacities, costs, save validation and final scores");
