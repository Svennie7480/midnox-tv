const D=require('../assets/night-story'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const films=Object.keys(D.scenes).filter(x=>D.scenes[x].film);
const lines=new Set;
for (let branch of ['generator','labor','isolate'])for(let a of [0,1])for(let b of [0,1]){
 let s=D.create(0);
 function pick(i){s.line=D.current(s).lines.length-1;D.choose(s,D.current(s).choices[i].id)}
 s.scene=D.scenes[branch].choices[0].next;
 pick(a);pick(b);assert.equal(s.scene,'hydrophone');
 s.scene='medbay';pick(0);assert(D.current(s).answers);
 lines.add(D.current(s).lines[0].text);pick(0);assert.equal(s.scene,'message');
}
assert.equal(lines.size,12);
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox']});
 try{
 const page=await browser.newPage({viewport:{width:1280,height:720}});
 let errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('file://'+require('path').resolve(__dirname,'../assets/episodes.html'));
 await page.addInitScript(()=>{let [k,s]=JSON.parse(window.name);localStorage.setItem(k,JSON.stringify(s));localStorage.setItem("midnox.immersion.settings",JSON.stringify({voice:false,music:false,effects:false}))});
 for(let scene of films){
  let s=D.create(0);s.scene=scene;
  await page.evaluate(data=>window.name=JSON.stringify(data),[D.KEY,s]);
  await page.reload();await page.click('[data-action=resume]');
  assert(await page.isVisible('#nightFilm'));await page.waitForTimeout(300);
  if(['tram','beacon','nursery','spring'].includes(scene))await page.screenshot({path:'/tmp/'+scene+'.jpg'});
  await page.click('[data-action=next]');assert.equal(await page.innerText('.dialogue'),D.current(s).lines[1].text);
 }
 assert.deepEqual(errors,[]);console.log('PASS',films.length,'animated scenes and',lines.size,'distinct memories');
 }finally{await browser.close()}
})()
