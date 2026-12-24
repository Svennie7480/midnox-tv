const assert = require("node:assert/strict");
const A = require("../assets/story"), S = require("../assets/survival"), H = require("../assets/horror");
const snapshot = s => JSON.parse(JSON.stringify(s));
function newHorror(seed, difficulty) {
  const s = A.create(seed);
  S.enter(s, difficulty); H.create(s);
  return s;
}
function validate(s) {
  const clone = snapshot(s);
  A.validate(clone); S.restore(clone); H.restore(clone);
  assert.deepEqual(clone, s);
}
function solve(s, priority = "crew") {
  const a = s.horror.active;
  if (a.id === "sacrifice") H.answer(s, priority);
  else a.target.slice().forEach(n => H.answer(s, String(n)));
  assert(a.result);
  validate(s);
  return H.proceed(s);
}
for (const difficulty of Object.keys(H.LIMITS)) {
  for (let seed = 0; seed < 100; seed++) {
    const s = newHorror(seed, difficulty);
    assert(!H.maybeEncounter(s));
    for (let i = 0; i < 3; i++) {
      s.station.step = s.horror.nextStep;
      assert(H.maybeEncounter(s));
      assert.equal(s.horror.active.limit, H.LIMITS[difficulty]);
      assert(!H.maybeEncounter(s));
      validate(s);
      if (s.horror.active.id === "echo" || s.horror.active.id === "pursuit") {
        assert.equal(Math.min(...s.horror.active.values), s.horror.active.values[s.horror.active.target[0]]);
      }
      assert.equal(solve(s).next, "station");
    }
    assert.equal(new Set(s.horror.seen).size, 3);
    assert(s.station.achievements.includes("horror_survivor"));
    assert(!H.maybeEncounter(s));
    S.leave(s);
    s.scene = ["hold", "escape", "emergency"][seed % 3];
    s.line = A.current(s).lines.length - 1;
    assert(H.startFinal(s, "end"));
    assert.equal(solve(s).next, "horror");
    assert.equal(solve(s, ["crew", "data", "quiet"][seed % 3]).next, "horror");
    assert.deepEqual(solve(s), { next: "mission", choice: "end" });
    assert(s.horror.finalDone && !s.horror.active);
    assert(s.station.achievements.includes("horror_final"));
    assert(!H.startFinal(s, "end"));
    validate(s);
    assert.equal(H.summary(s).climax.length, 3);
  }
}
const s = newHorror(20, "nightmare");
S.search(s); S.move(s, "corridor"); assert(H.maybeEncounter(s));
let a = s.horror.active;
let wrong = String((a.target[0] + 1) % 4);
H.answer(s, wrong, false); assert.equal(a.remaining, H.LIMITS.nightmare);
H.answer(s, wrong); assert.equal(a.remaining, H.LIMITS.nightmare - 4);
assert.equal(a.cursor, 0);
H.tick(s, a.remaining);
assert(a.result && s.station.hull < 100 && s.air < 85);
assert.throws(() => H.answer(s, wrong));
assert(!H.tick(s));
assert.equal(H.proceed(s).next, "station");
validate(s);
S.leave(s); s.scene = "escape"; s.line = A.current(s).lines.length - 1;
s.energy = 32; s.air = 32;
assert(H.startFinal(s, "end"));
for (let i = 0; i < 3; i++) {
  H.tick(s, s.horror.active.remaining); H.proceed(s);
}
assert(s.flags.finalFailure && s.air < 22 && A.ending(s).key === "lost");
assert.equal(H.summary(s).climax.filter(x => x.outcome === "failure").length, 3);
validate(s);
const normal = A.create(1); S.enter(normal); assert(!H.restore(normal)); assert(!H.maybeEncounter(normal));
const corrupt = snapshot(s); corrupt.horror.active = { id: "fake" }; assert.throws(() => H.restore(corrupt));
const archive = S.archiveRead(null, A.finales);
const complete = newHorror(4, "story"); complete.station.step = 2;
H.maybeEncounter(complete); solve(complete);
S.archiveUpdate(archive, complete); assert(archive.achievements.includes("horror_contact"));
console.log("HORROR PASS · 400 seeded full encounters and finales, 4 difficulties, timeout, injury, save/restore, archive, final consequences");
