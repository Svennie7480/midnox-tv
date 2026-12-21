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
let vm=D.create("morning");D.tick(vm,9);let ve=D.active(vm)[0];D.act(vm,ve.id,"marshal");
A.equal(vm.vm.phase,"enroute");A.equal(vm.budget,1705);
A.throws(()=>D.act(vm,ve.id,"marshal"));D.act(vm,ve.id,"report");
D.tick(vm,vm.vm.eta-vm.minute);A.equal(vm.vm.phase,"onsite");A(ve.inspected);
D.act(vm,ve.id,"release");A(ve.mitigated);A.equal(vm.stats.vmActions,1);D.tick(vm,6);
A(ve.resolved);A.equal(vm.vm.phase,"returning");D.tick(vm,3);A.equal(vm.vm.phase,"free");
A(vm.radio.some(m=>m.clip==="onsite_traffic"));A(vm.radio.some(m=>m.clip==="free"));
let ignored=D.create("storm");D.tick(ignored,25);A(ignored.stats.escalations>0);A(D.active(ignored).some(e=>e.escalated));A(ignored.radio.some(m=>m.clip==="urgent"));
let old=D.create("morning");delete old.vm;delete old.radio;delete old.radioSeq;delete old.extraFollowing;delete old.stats.escalations;delete old.stats.vmActions;delete old.alarmPause;D.check(old);A.equal(old.vm.phase,"free");A.equal(old.radioSeq,0);D.tick(old,12);A(old.radio.length>0);
console.log("RADIO ENGINE PASS: allocation, reports, arrival, approval, resolution, escalation and save migration");
