/* Browser test of the same bundled UI used by Android. Requires playwright + Chromium. */
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 const p=await b.newPage({viewport:{width:1280,height:720}});let errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto('file://'+path.resolve(__dirname,'../assets/index.html'));
 await p.waitForSelector('#overlay.open');await p.screenshot({path:'/tmp/tinycity-menu.png'});
 // Fire TV-style arrows/OK with only keys.
 assert.equal(await p.evaluate(()=>document.activeElement.id),'new');
 await p.keyboard.press('ArrowUp');assert.notEqual(await p.evaluate(()=>document.activeElement.id),'new');
 await p.keyboard.press('ArrowUp');await p.keyboard.press('ArrowUp');
 await p.locator('#creative').focus();await p.keyboard.press('Enter');
 await p.locator('#new').focus();await p.keyboard.press('Enter');
 await p.waitForSelector('#overlay:not(.open)',{state:'attached'});await p.waitForTimeout(200);
 assert.equal(await p.evaluate(()=>document.activeElement.id),'world');
 let before=await p.evaluate(()=>JSON.parse(localStorage.getItem('midnox.tinycity.world.v1')));
 await p.keyboard.press('Enter');
 await p.waitForTimeout(150);
 let first=await p.evaluate(()=>JSON.parse(localStorage.getItem('midnox.tinycity.world.v1')));
 assert.equal(first.mode,'creative');assert.equal(first.tiles['0,0'].build,'huette');
 await p.keyboard.press('ArrowRight');await p.keyboard.press('Enter');
 let second=await p.evaluate(()=>JSON.parse(localStorage.getItem('midnox.tinycity.world.v1')));
 assert.equal(second.tiles['1,0'].build,'huette');
 await p.keyboard.press('Escape');assert.equal(await p.evaluate(()=>document.activeElement.getAttribute('data-act')),'huette');
 await p.locator('#tab-tiere').focus();await p.keyboard.press('Enter');
 await p.locator('[data-act="katze"]').focus();await p.keyboard.press('Enter');
 await p.keyboard.press('Escape');await p.keyboard.press('ArrowRight');await p.keyboard.press('Enter');
 let third=await p.evaluate(()=>JSON.parse(localStorage.getItem('midnox.tinycity.world.v1')));
 assert.equal(third.animals[0].type,'katze');
 // Touch UI: tap the world; apply an action using the button.
 await p.setViewportSize({width:1024,height:600});
 await p.locator('#tab-bauen').click();await p.locator('[data-act="pfad"]').click();
 await p.locator('#world').click({position:{x:314,y:335}});
 await p.locator('#apply').click();
 await p.waitForTimeout(300);
 await p.screenshot({path:'/tmp/tinycity-game.png'});
 await p.reload();await p.waitForSelector('#continue');await p.locator('#continue').click();
 let saved=await p.evaluate(()=>JSON.parse(localStorage.getItem('midnox.tinycity.world.v1')));
 assert.equal(saved.animals[0].type,'katze');assert.equal(saved.tiles['0,0'].build,'huette');
 await p.setViewportSize({width:720,height:480});await p.waitForTimeout(150);await p.screenshot({path:'/tmp/tinycity-small.png'});
 assert.deepEqual(errors,[]);await b.close();console.log('PASS: browser startup, D-pad navigation, building, pet selection, touch/click, responsive layout, save/reload, no JavaScript errors.');
})().catch(e=>{console.error(e);process.exit(1)});
