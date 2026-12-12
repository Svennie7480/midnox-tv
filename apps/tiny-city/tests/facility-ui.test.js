/* Browser regression test for the building menu and local audio. */
const {chromium}=require('playwright'), assert=require('node:assert/strict'), path=require('node:path');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']});
 const p=await b.newPage({viewport:{width:1280,height:720}});let errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto('file://'+path.resolve(__dirname,'../assets/index.html'));await p.locator('#creative').click();await p.locator('#new').click();
 await p.locator('[data-act="fabrik"]').click();
 await p.locator('#apply').click();
 assert.match(await p.locator('#tileName').innerText(),/Fabrik/);
 // OK on occupied tile opens the inspector; navigate controls with the remote.
 await p.locator('#mapfocus').click();await p.keyboard.press('Enter');
 assert.match(await p.locator('#overlay h1').innerText(),/Fabrik/);
 assert.equal(await p.evaluate(()=>document.activeElement.id),'toggleFacility');await p.keyboard.press('Enter');
 assert.match(await p.locator('#toggleFacility').innerText(),/Pausieren/);
 await p.waitForFunction(()=>document.querySelector('#collectFacility')&&!document.querySelector('#collectFacility').disabled,{},{timeout:16000});
 await p.locator('#collectFacility').click();
 const w=await p.evaluate(()=>JSON.parse(localStorage.getItem('midnox.tinycity.world.v1')));
 assert(w.res.Waren>=4);assert.equal(w.tiles['0,0'].facility.stock,0);
 await p.screenshot({path:'/tmp/tinycity-factory.png'});
 await p.locator('#close').click();await p.locator('#menu').click();
 await p.locator('#music').click();assert.match(await p.locator('#music').innerText(),/aus/);
 await p.locator('#effects').click();assert.match(await p.locator('#effects').innerText(),/aus/);
 assert.deepEqual(errors,[]);await b.close();console.log('PASS: existing building interaction, remote OK, factory production and collection, sound toggles, no JS errors.');
})().catch(e=>{console.error(e);process.exit(1)});
