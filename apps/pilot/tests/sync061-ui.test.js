const A=require("node:assert/strict"),http=require("node:http"),fs=require("node:fs"),path=require("node:path"),{chromium}=require("playwright");
const assets=path.resolve(__dirname,"../assets");
const server=http.createServer((req,res)=>{const f=path.join(assets,req.url.split("?")[0]);if(!f.startsWith(assets+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);res.end();return}res.setHeader("Content-Type",({".js":"application/javascript",".css":"text/css",".html":"text/html"})[path.extname(f)]||"application/octet-stream");fs.createReadStream(f).pipe(res)});
(async()=>{await new Promise(r=>server.listen(0,"127.0.0.1",r));const b=await chromium.launch({executablePath:process.env.CHROMIUM||"/usr/bin/chromium",headless:true,args:["--no-sandbox","--disable-dev-shm-usage"]});try{
const p=await b.newPage({viewport:{width:390,height:844}}),errors=[];p.on("pageerror",e=>errors.push(e.message));
await p.addInitScript(()=>{
 const today=new Date(),date=n=>{let d=new Date(today);d.setDate(d.getDate()+n);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-")};
 const key="a".repeat(64),day=date(0),d1=date(1),d2=date(2);
 const e=(id,date,changes={})=>({id,date,source:"perdis",sourceKey:key,sourceDate:date,kind:"work",name:"Dienst 15",short:"15",color:"#31b5bd",start:"08:00",end:"16:00",break:30,...changes});
 if(!localStorage.getItem("midnox.pilot.v1"))localStorage.setItem("midnox.pilot.v1",JSON.stringify({version:1,entries:[e("today",day),e("actual",d1,{actual:{start:"08:00",end:"16:00",break:30}}),e("edit",d2,{perdisEdited:true})],templates:[],settings:{}}));
 const make=start=>{const out={};for(const d of [day,d1,d2]){const m=d.slice(0,7);(out[m]??={})[d]={title:"Dienst: 15 • Zeit: "+start+" - 16:00 • Pause: 30 min",code:"15"}}return out};
 const v={enabled:true,running:false,accountKey:key,last:100,lastAttempt:100,fresh:make("09:00"),cache:make("09:00"),history:[],notifications:true,message:"Erfolgreich",hours:6};
 window.AndroidPilot={isTv:()=>false,autoStatus:()=>JSON.stringify(v),autoNow(){v.running=true;setTimeout(()=>{v.running=false;v.last++;v.lastAttempt=v.last;v.fresh=make("10:00");v.cache=v.fresh;v.message="Abruf fertig";},150);return true},widgetSync(raw){window.widget=JSON.parse(raw)}};
 window.nextSnapshot=()=>{v.last++;v.fresh=make("11:00");v.cache=v.fresh;};
});
await p.goto("http://127.0.0.1:"+server.address().port+"/index.html");
const get=id=>p.evaluate(id=>JSON.parse(localStorage.getItem("midnox.pilot.v1")).entries.find(e=>e.id===id),id);
A.equal((await get("today")).start,"09:00");A.equal((await get("actual")).start,"08:00");A.equal((await get("edit")).start,"08:00");
await p.locator('[data-action="sync-now"]').click();
await p.waitForFunction(()=>JSON.parse(localStorage.getItem("midnox.pilot.v1")).entries.find(e=>e.id==="today").start==="10:00");
A(await p.evaluate(()=>widget.some(x=>x.start==="10:00")));
await p.locator('[data-action="autosync-open"]').click();await p.locator('[data-action="sync-toggle"]').click();await p.evaluate(()=>{nextSnapshot();PilotSyncRefresh()});A.equal((await get("today")).start,"10:00");
await p.locator('[data-action="sync-toggle"]').click();A.equal((await get("today")).start,"11:00");
await p.locator('[data-nav="plan"]').click();A(await p.locator('[data-action="sync-now"]').isVisible());
A.deepEqual(errors,[]);console.log("0.6.1 UI PASS: startup auto-merge, immediate refresh, polling, widget refresh, protected entries, toggle");
}finally{await b.close();server.close()}})().catch(e=>{console.error(e);process.exit(1)});
