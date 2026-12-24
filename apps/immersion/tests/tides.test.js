const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox']});
 try{
 const page=await browser.newPage({viewport:{width:1280,height:720}});
 let errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{window.ImmersionNative={isTv:()=>true,audioSet:()=>true}});
 await page.goto('file://'+require('path').resolve('assets/episodes.html'));
 const click=async(...ids)=>{for(let k of ids)await page.locator('[data-action=four][data-id="'+k+'"]').first().click()};
 await click('start','new','normal','auto');
 assert(await page.isVisible('#tides'));
 await click('next','next');
 assert((await page.locator('#motionVideo').getAttribute('src')).endsWith('echo.mp4'));
 await page.waitForFunction(()=>document.querySelector('#motionVideo').currentTime>.08,null,{timeout:10000});
 await page.keyboard.press('Escape');
 assert(await page.evaluate(()=>document.querySelector('#motionVideo').paused));
 await page.keyboard.press('Enter');await click('next','next');
 assert(await page.isVisible('#tides'));
 await page.emulateMedia({reducedMotion:'reduce'});await click('next');
 assert(!await page.isVisible('#tides'));
 assert.deepEqual(errors,[]);console.log('PASS episode 2 motion, local playback, pause, reduced motion');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
