const A=require("node:assert/strict"),http=require("node:http"),fs=require("node:fs"),path=require("node:path"),{chromium}=require("playwright");
const assets=path.resolve(__dirname,"../assets"),server=http.createServer((req,res)=>{const f=path.join(assets,req.url.split("?")[0]);if(!f.startsWith(assets+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);res.end();return}res.setHeader("Content-Type",({".js":"application/javascript",".css":"text/css",".html":"text/html"})[path.extname(f)]||"application/octet-stream");fs.createReadStream(f).pipe(res)});
(async()=>{await new Promise(r=>server.listen(0,"127.0.0.1",r));const b=await chromium.launch({executablePath:process.env.CHROMIUM||"/usr/bin/chromium",headless:true,args:["--no-sandbox","--disable-dev-shm-usage"]});try{
const p=await b.newPage({viewport:{width:1280,height:720}});let errors=[];p.on("pageerror",e=>errors.push(e.message));
await p.addInitScript(()=>{
 const key="a".repeat(64),e=(n,short)=>({id:"d"+n,date:"2026-12-"+n,source:"perdis",sourceKey:key,sourceDate:"2026-12-"+n,kind:"work",name:short,short,color:"#31b5bd",start:"08:00",end:"16:00",break:30});
 localStorage.setItem("midnox.pilot.v1",JSON.stringify({version:1,entries:[e(17,"313"),e(18,"802"),e(19,"307"),e(21,"107")],templates:[],settings:{}}));
 const v={enabled:true,running:false,accountKey:key,authPaused:true,message:"WebComm zeigt erneut das Anmeldeformular.",hours:6,history:[],cache:{},fresh:{}};
 const cells={"2026-12-17":{code:"821",title:"Dienst: 821 • Zeit: 08:00 - 16:00"},"2026-12-18":{code:"821",title:"Dienst: 821 • Zeit: 09:00 - 17:00"},"2026-12-19":{code:"FM",title:"Dienst: 307 • Zeit: 08:00 - 16:00"},"2026-12-21":{code:"FM",title:"Dienst: 107 • Zeit: 04:51 - 13:17"},"2026-12-28":{code:"124",title:"Dienst: 124 • Zeit: 08:00 - 16:00"},"2026-12-29":{code:"321",title:"Dienst: 321 • Zeit: 08:00 - 16:00"}};
 window.AndroidPilot={isTv:()=>true,autoStatus:()=>JSON.stringify(v),autoNow(){v.authPaused=false;v.running=true;v.message="Anmeldung prüfen …";setTimeout(()=>{v.last=Date.now();v.fresh={"2026-12":cells};v.cache=v.fresh;v.message="Anmeldung OK · Plan Januar wird gelesen …";v.monthsRun={"2026-12":"6 erkannte Dienste"};},100);return true;}};
});
await p.goto("http://127.0.0.1:"+server.address().port+"/index.html");
await p.locator('[data-action="autosync-open"]').click();A.match(await p.locator("#syncMessage").innerText(),/Anmeldeformular/);
await p.locator('[data-action="sync-now"]').click();
await p.waitForFunction(()=>JSON.parse(localStorage.getItem("midnox.pilot.v1")).entries.find(e=>e.id==="d21")?.short==="FM");
const rows=await p.evaluate(()=>JSON.parse(localStorage.getItem("midnox.pilot.v1")).entries);const code=n=>rows.find(e=>e.date==="2026-12-"+n)?.short;A.equal(code(17),"821");A.equal(code(18),"821");A.equal(code(19),"FM");A.equal(code(21),"FM");A.equal(code(28),"124");A.equal(code(29),"321");
A.match(await p.locator("#syncMessage").innerText(),/Anmeldung OK/);A.deepEqual(errors,[]);console.log("0.6.2 UI PASS: failed authentication explanation, partial current month applied while next month is still loading, screenshot regressions for 17/18/19/21/28/29");
}finally{await b.close();server.close()}})().catch(e=>{console.error(e);process.exit(1)});
