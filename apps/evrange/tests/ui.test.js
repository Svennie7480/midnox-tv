const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict'),path=require('path');
(async()=>{let b=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,headless:true,args:['--no-sandbox']});
let page=await b.newPage({viewport:{width:360,height:800}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.goto('file://'+path.resolve(__dirname,'../assets/index.html'));await page.waitForSelector('#splash',{state:'hidden'});await page.screenshot({path:'/tmp/evrange-phone.png',fullPage:true});
await page.click('nav [data-page=calculator]');let acc=page.locator('input[data-p=soc]');await acc.fill('0');await acc.dispatchEvent('input');assert.match(await page.locator('#calcSummary').innerText(),/0 km/);
await acc.fill('95');await acc.dispatchEvent('input');let speed=page.locator('input[type=number][data-p=speed]');await speed.fill('130');await speed.dispatchEvent('input');assert.equal(await page.locator('input[type=range][data-p=speed]').inputValue(),'130');
await page.click('nav [data-page=garage]');await page.selectOption('#catalogChoice','byd-surf-comfort-2026');assert.equal(await page.locator('#carBattery').inputValue(),'');assert.match(await page.locator('#catalogInfo').innerText(),/43,2/);
await page.fill('#carBattery','41');await page.fill('#carReference','16');await page.click('#carForm button[type=submit]');assert.match(await page.locator('#garage').innerText(),/Dolphin Surf Comfort/);
await page.click('nav [data-page=dashboard]');assert.match(await page.locator('#dashboard').innerText(),/Dolphin Surf Comfort/);
await page.reload();await page.waitForSelector('#splash',{state:'hidden'});assert.match(await page.locator('#dashboard').innerText(),/Dolphin Surf Comfort/);
await page.click('nav [data-page=route]');await page.click('#routeWeather');assert.match(await page.locator('#routeStatus').innerText(),/zuerst/);
await page.click('nav [data-page=settings]');await page.click('#testServer');assert.match(await page.locator('#serverStatus').innerText(),/konfigurieren/);
await page.click('#switchTheme');assert.ok(await page.locator('body').evaluate(e=>e.classList.contains('light')));
for(let size of [{width:320,height:640},{width:360,height:800},{width:800,height:450},{width:1280,height:800}]){await page.setViewportSize(size);for(let n of ['dashboard','calculator','route','garage','settings']){await page.click('nav [data-page='+n+']');assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),n+' overflow '+size.width)}}
await page.click('#theme');await page.click('nav [data-page=dashboard]');await page.screenshot({path:'/tmp/evrange-tablet.png',fullPage:true});assert.deepEqual(errors,[]);await b.close();console.log('UI: 320/360/800/1280 px, 5 Ansichten, Modellwahl, Eingabe, Persistenz, Fehlerpfad, Farbschema bestanden.')})().catch(e=>{console.error(e);process.exit(1)});
