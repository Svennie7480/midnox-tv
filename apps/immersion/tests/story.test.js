const A=require("node:assert/strict"),D=require("../assets/story");
let seen=new Set(),ends=new Map(),paths=0;
function walk(s,depth){A(depth<25,"cycle");D.validate(s);seen.add(s.scene);if(s.ended){A(s.ending);ends.set(s.ending.key,(ends.get(s.ending.key)||0)+1);paths++;return;}
let sc=D.current(s);A(sc.lines.length>0&&sc.choices.length>0);while(D.advance(s)){}for(let c of sc.choices){let next=JSON.parse(JSON.stringify(s));D.choose(next,c.id);walk(next,depth+1)}}
walk(D.create(),0);A.equal(seen.size,Object.keys(D.scenes).length);A(ends.size>=5);A(paths>500);
let s=D.create();A.throws(()=>D.choose(s,"listen"));while(D.advance(s)){}A.throws(()=>D.choose(s,"bad"));D.choose(s,"listen");A.equal(s.scene,"signal");A.equal(s.knowledge,1);
let copy=D.validate(JSON.parse(JSON.stringify(s)));A.deepEqual(copy,s);A.throws(()=>D.validate({}));console.log("STORY PASS ·",paths,"complete decision paths ·",seen.size,"scenes · endings",Object.fromEntries(ends));
