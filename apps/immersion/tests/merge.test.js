const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox']});
 try{
 const p=await b.newPage({viewport:{width:1280,height:720}});
 p.setDefaultTimeout(6000);
 const errors=[];
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
 p.on('requestfailed',r=>{if(!r.failure().errorText.includes('ABORTED'))console.log(r.url(),r.failure())});
 await p.addInitScript(()=>{window.ImmersionNative={isTv:()=>true,audioSet:()=>true}});
 await p.goto('file://'+require('path').resolve('assets/index.html'));
 await p.screenshot({path:'/tmp/home7.jpg'});
 const click=k=>p.locator('[data-action="'+k+'"]').first().click();
 await p.locator('[data-id=night]').click();await p.waitForSelector('[data-action=next]');
 await click("next");
 await p.goto('file://'+require('path').resolve('assets/index.html'));
 await p.locator('[data-id=four]').click();await p.waitForSelector('[data-id=new]');
 await p.locator('[data-id=new]').click();await p.locator('[data-id=normal]').click();await p.waitForSelector('.qfilm');
 await p.goto('file://'+require('path').resolve('assets/index.html'));
 await click('start');await p.waitForSelector('[data-action=next]');
 let saves=await p.evaluate(()=>['night.v1','abyss.v1','four.1'].map(id=>JSON.parse(localStorage.getItem('midnox.immersion.'+id))));
 assert.equal(saves[0].line,1);assert.equal(saves[1].line,0);assert.equal(saves[2].film,'open');
 await p.goto('file://'+require('path').resolve('assets/index.html'));
 await p.locator('[data-id=night]').click();await p.waitForSelector('[data-action=next]');
 await click("next");
 assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem("midnox.immersion.night.v1")).line),2);
 await p.goto('file://'+require('path').resolve('assets/index.html'));
 const previous=require('../assets/night-story').create(12); previous.scene="nursery";
 await p.evaluate(s=>{localStorage.removeItem("midnox.immersion.night.v1");localStorage.setItem("midnox.immersion.abyss.v1",JSON.stringify(s))},previous);
 await p.goto('file://'+require('path').resolve('assets/index.html'));
 assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem("midnox.immersion.night.v1")).scene),'nursery');
 await p.locator('[data-id=night]').click();await p.waitForSelector('#nightFilm:not([hidden])');
 assert.deepEqual(errors,[]);console.log('PASS three independent saves and episode launch')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
