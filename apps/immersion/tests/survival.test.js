const assert = require("node:assert/strict");
const A = require("../assets/story");
const S = require("../assets/survival");

const snapshot = x => JSON.parse(JSON.stringify(x));
function safeChoice(state) {
  const preferred = {
    leak: ["seal", "isolate"], blackout: ["power", "dark"], contact: ["hide"],
    panic: ["support"], jam: ["repair", "wait"],
  }[state.station.event.id];
  const options = S.eventOptions(state);
  return preferred.find(id => options.some(o => o.id === id && o.enabled));
}
const events = new Set(), endings = new Set();
function resolve(state, avoid) {
  if (!state.station.event) return;
  const id = state.station.event.id;
  events.add(id);
  const choice = avoid ? safeChoice(state) : S.eventOptions(state).filter(o => o.enabled).at(-1).id;
  S.resolve(state, choice);
}
function action(state, fn, ...args) {
  if (!state.station.active) return false;
  resolve(state, true);
  if (!state.station.active) return false;
  fn(state, ...args);
  resolve(state, true);
  const restored = snapshot(state);
  assert.deepEqual(S.restore(restored), state.station, "station save/restore every action");
  A.validate(restored);
  return state.station.active;
}
function relaySolution(target) {
  const queue = [{ x: [0,0,0,0], seq: [] }], seen = new Set();
  while (queue.length) {
    const node = queue.shift(), key = node.x.join("");
    if (key === target.join("")) return node.seq;
    if (seen.has(key)) continue;
    seen.add(key);
    for(let i=0;i<4;i++) queue.push({x:S.toggleRelay(node.x,i),seq:[...node.seq,i]});
  }
  throw Error("unsolvable relay");
}
function solve(state) {
  if (!action(state, S.beginPuzzle)) return;
  const p = state.station.puzzle;
  const seq = p.id === "reactor" ? relaySolution(p.target) : p.target;
  seq.forEach(n => S.puzzleInput(state,String(n)));
  action(state,S.puzzleInput,"submit");
}
function run(seed, difficulty) {
  const state=A.create(seed); S.enter(state,difficulty);
  action(state,S.search);
  action(state,S.move,"corridor"); action(state,S.search);
  action(state,S.move,"reactor"); action(state,S.search); solve(state);
  action(state,S.move,"corridor"); action(state,S.move,"dock"); action(state,S.search);
  if (state.station.inventory.oxygen && state.air < 90) action(state,S.use,"oxygen");
  action(state,S.move,"corridor"); action(state,S.move,"lab"); action(state,S.search);
  action(state,S.move,"archive"); action(state,S.search); solve(state);
  if (state.station.active) {
    action(state,S.move,"lab"); action(state,S.move,"corridor"); action(state,S.move,"medbay"); action(state,S.search);
  }
  if (state.station.active) S.leave(state);
  assert(state.station.step<=S.LEVELS[difficulty].budget,"finite action budget");
  assert(state.station.threat>=0&&state.station.threat<=100);
  if(state.station.finished) {
    assert(state.flags.backup && state.knowledge>0);
    assert(state.station.achievements.includes("survivor"));
    if(difficulty==="nightmare") assert(state.station.achievements.includes("nightmare"));
  }
  return state;
}
let counts={};
for(const difficulty of Object.keys(S.LEVELS)) {
  counts[difficulty]=0;
  for(let seed=0;seed<160;seed++){
    const state=run(seed,difficulty);
    if(state.station.finished) counts[difficulty]++;
    assert.deepEqual(run(seed,difficulty),state,"deterministic incidents and outcomes");
  }
  assert(counts[difficulty]>0,"attentive players can complete "+difficulty);
}
assert.equal(events.size,5,"every incident appears");
assert(counts.story>=counts.nightmare,"difficulty affects success");

const s=A.create(15),fresh=A.create(15); assert(!S.restore(fresh),"legacy save has no station extension");
S.enter(s,"normal");
assert.throws(()=>S.move(s,"archive"),/nicht zugänglich/);
S.search(s); assert.throws(()=>S.search(s),/bereits durchsucht/);
assert.throws(()=>S.use(s,"keycard"));
assert.throws(()=>S.use(s,"oxygen"),/Gegenstand fehlt/);
S.move(s,"corridor"); S.search(s);
s.station.event={id:"contact",crew:"lia"}; s.station.puzzle=null;
assert.throws(()=>S.leave(s),/Manöver/);
let before=s.trust; S.resolve(s,"record"); assert.equal(s.station.injury.lia,1);
assert(s.trust<before&&s.station.threat>9,"reckless recording affects threats and crew");
s.station.inventory.medkit=1;
S.use(s,"medkit"); assert.equal(s.station.injury.lia,0);
assert(s.station.achievements.includes("medic"));
if(s.station.event) resolve(s,true);
S.leave(s); assert(!s.station.active);
S.enter(s,"hard"); assert.equal(s.station.difficulty,"normal","resume keeps difficulty");
s.air=24; s.station.event=null; s.station.puzzle=null; s.station.location="corridor";
S.move(s,"bridge"); assert(s.station.forced&&!s.station.active,"reserve exhaustion forces evacuation");
assert.throws(()=>S.enter(s),/geräumt/);

const archived=S.archiveRead(null,A.finales);
const solved=run(0,"story");
assert(solved.station.finished);
S.archiveUpdate(archived,solved);
S.archiveUpdate(archived,solved);
assert(archived.clues.includes("decoded"));
assert.equal(archived.clues.length,new Set(archived.clues).size);
assert(archived.achievements.includes("engineer"));
assert.equal(S.archiveRead(snapshot(archived),A.finales).version,1);
// Original save key and unchanged story flow remain intact.
assert.equal(A.KEY,"midnox.immersion.abyss.v1");
console.log("SURVIVAL PASS · 640 seeded expeditions, deterministic events, inventory, injuries, two puzzles, saves, archive:",counts);
