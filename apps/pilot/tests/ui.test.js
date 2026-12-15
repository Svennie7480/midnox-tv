const assert=require("node:assert/strict");
const { chromium }=require("playwright");
const path=require("node:path");
(async()=>{
const browser=await chromium.launch({executablePath:process.env.CHROMIUM || "/usr/bin/chromium",headless:true,args:["--no-sandbox","--disable-dev-shm-usage"]});
const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1});
let errors=[];page.on("pageerror",err=>errors.push(err.message));
await page.goto("file://"+path.resolve(__dirname,"../assets/index.html"));
await page.evaluate(()=>localStorage.clear());await page.reload();
await page.locator('[data-action="day"][data-date="2026-12-15"]').count(); // run independently of system date
const today=await page.evaluate(()=>Pilot.today());
async function noOverflow(){assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"page horizontal overflow");assert(await page.evaluate(()=>[...document.querySelectorAll(".day")].every(d=>{const r=d.getBoundingClientRect();return [...d.querySelectorAll(".chip,.more-count")].every(c=>{const a=c.getBoundingClientRect();return a.bottom<=r.bottom+1&&a.left>=r.left-1&&a.right<=r.right+1})})),"calendar chip outside cell");if(await page.locator('#overlay').isVisible()){assert(await page.evaluate(()=>document.querySelector('.sheet-body').scrollWidth<=document.querySelector('.sheet-body').clientWidth+1),"sheet horizontal overflow")}}
await noOverflow();await page.screenshot({path:"/tmp/pilot-empty.png",fullPage:true});
await page.locator('[data-action="quick"][data-id="early"]').click();await page.locator('#f-name').fill("Früh 901");
await page.locator('#f-recorded').check();await page.locator('[data-modal-action="copy"]').click();
await page.locator('#f-actualStart').fill("05:15");await page.locator('#f-actualEnd').fill("13:45");await page.locator('#f-correction').fill("5");await noOverflow();
await page.locator('#modalForm button[type=submit]').click();await page.getByText("Früh 901",{exact:true}).waitFor();await page.locator('[data-action="targets"]').click();
await page.locator('#f-target').fill("160");await page.locator('#f-opening').fill("545");await page.locator('#modalForm button[type=submit]').click();
await page.locator('[data-action="quick"][data-id="night"]').click();await page.locator('#f-note').fill("Dienst über Mitternacht");await page.locator('#modalForm button[type=submit]').click();
await page.locator('[data-nav="time"]').click();await page.getByText("Stundenkonto",{exact:true}).waitFor();assert(await page.getByText("8 h 05 min",{exact:true}).count()>0);await noOverflow();await page.screenshot({path:"/tmp/pilot-time.png",fullPage:true});
await page.locator('[data-nav="plan"]').click();await page.locator('[data-action="pattern"]').click();await page.locator('[data-pattern="0"]').selectOption("late");
await page.locator('[data-modal-action="pattern-add"]').click();await page.locator('[data-pattern="1"]').selectOption("free");await page.locator('#f-rangeStart').fill(await page.evaluate(d=>Pilot.addDays(d,2),today));await page.locator('#f-rangeEnd').fill(await page.evaluate(d=>Pilot.addDays(d,7),today));await page.locator('#modalForm button[type=submit]').click();await page.locator('#overlay').waitFor({state:"hidden"});await page.screenshot({path:"/tmp/pilot-calendar.png",fullPage:true});
await page.locator('[data-nav="vacation"]').click();await page.locator('[data-action="quota"]').click();await page.locator('#f-allot').fill("30");await page.locator('#f-carry').fill("2");await page.locator('#modalForm button[type=submit]').click();await page.locator('[data-action="add-vac"]').click();await page.locator('#f-date').fill(await page.evaluate(d=>Pilot.addDays(d,10),today));await page.locator('#f-credit').fill("7,5");await page.locator('#modalForm button[type=submit]').click();await page.getByText("Urlaubsbuchungen").waitFor();await page.screenshot({path:"/tmp/pilot-vacation.png",fullPage:true});
await page.locator('[data-nav="more"]').click();await page.locator('[data-action="template-new"]').click();await page.locator('#f-name').fill("Leitstelle");await page.locator('#f-short').fill("LS");await page.locator('#f-start').fill("07:00");await page.locator('#f-end').fill("16:00");await page.locator('#modalForm button[type=submit]').click();await page.getByText("Leitstelle",{exact:true}).waitFor();
const download=page.waitForEvent("download");await page.locator('[data-action="export-json"]').click();assert((await download).suggestedFilename().endsWith(".json"));
const backup=await page.evaluate(()=>localStorage.getItem(Pilot.STORE_KEY));await page.reload();await page.locator('[data-nav="more"]').click();await page.getByText("Leitstelle",{exact:true}).waitFor();
await page.evaluate(raw=>PilotNativeImport(raw),backup);await page.locator('[data-modal-action="confirm"]').click();assert.deepEqual(JSON.parse(await page.evaluate(()=>localStorage.getItem(Pilot.STORE_KEY))),JSON.parse(backup));
for(const [w,h] of [[320,740],[768,1024],[1080,800]]){await page.setViewportSize({width:w,height:h});for(const tab of ["plan","time","vacation","more"]){await page.locator('[data-nav="'+tab+'"]').click();await noOverflow();}await page.locator('[data-nav="plan"]').click();await page.getByRole("button",{name:"Dienst hinzufügen",exact:true}).click();await noOverflow();await page.locator('#modalClose').click();}
await page.setViewportSize({width:900,height:900});await page.locator('[data-nav="plan"]').click();await page.screenshot({path:"/tmp/pilot-tablet.png",fullPage:true});assert.deepEqual(errors,[]);
await browser.close();console.log("UI PASS: calendar, editing, pattern, overtime, leave, templates, export/import, 320–1080px");
})().catch(err=>{console.error(err);process.exit(1)});
