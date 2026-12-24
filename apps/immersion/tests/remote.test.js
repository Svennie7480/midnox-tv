const assert = require("node:assert/strict");
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require("playwright");
const base = path.resolve(__dirname, "../assets");
const server = http.createServer((req,res) => {
  const file=path.join(base,req.url.split("?")[0]);
  if(!file.startsWith(base+path.sep)||!fs.existsSync(file)) {res.writeHead(404);res.end();return}
  res.setHeader("Content-Type",({".js":"application/javascript",".html":"text/html",".css":"text/css",
    ".ogg":"audio/ogg",".mp3":"audio/mpeg",".mp4":"video/mp4",".jpg":"image/jpeg",".png":"image/png"})[path.extname(file)]);
  fs.createReadStream(file).pipe(res);
});
const keys=["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"];

(async()=>{
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
  let browser;
  try {
    browser=await chromium.launch({executablePath:process.env.CHROMIUM,headless:true,args:["--no-sandbox","--disable-dev-shm-usage"]});
    const p=await browser.newPage({viewport:{width:1920,height:1080}});
    const errors=[];
    p.on("pageerror",e=>errors.push(e.message));
    await p.addInitScript(()=>{
      window.ImmersionNative={isTv:()=>true,sessionStatus:()=>'{"running":false}',voiceReady:()=>false,stopVoice:()=>{},
        audioSet:()=>true,audioStop:()=>{},audioVolume:()=>{},light:()=>{},takeVotes:()=>"[]"};
      // Deterministic keyboard interaction: no timers racing the test.
      localStorage.setItem("midnox.immersion.settings",JSON.stringify({pressure:false,cinemaAuto:false,motion:false}));
    });
    const textAudit=async()=>{
      const tooSmall=await p.evaluate(()=>Array.from(document.querySelectorAll("body *")).filter(e=>{
        if(e.closest("[hidden]")||e.getClientRects().length===0||getComputedStyle(e).visibility!=="visible"||
          getComputedStyle(e).opacity==="0"||e.closest('[aria-hidden="true"]'))return false;
        return Array.from(e.childNodes).some(n=>n.nodeType===3&&n.textContent.trim())||
          (e.matches("input")&&e.placeholder);
      }).map(e=>({label:e.textContent.trim().slice(0,55)||e.placeholder,cls:e.className,px:parseFloat(getComputedStyle(e).fontSize)}))
      .filter(e=>e.px<22));
      assert.deepEqual(tooSmall,[],"TV visible text under 22 CSS px");
      const size=await p.locator(".dialogue").count()?await p.locator(".dialogue").evaluate(e=>parseFloat(getComputedStyle(e).fontSize)):34;
      assert(size>=34,"dialogue below 34px");
    };
    let presses=0;
    const focused=async()=>{
      const f=await p.evaluate(()=>{
        const e=document.activeElement,r=e.getBoundingClientRect();
        return {key:e.id||e.dataset.action+":"+e.dataset.id,tag:e.tagName,disabled:e.disabled,
          visible:r.width>0&&r.height>0&&r.bottom>0&&r.top<innerHeight&&r.right>0&&r.left<innerWidth&&
            getComputedStyle(e).visibility==="visible",outline:parseFloat(getComputedStyle(e).outlineWidth)};
      });
      assert.equal(f.tag,"BUTTON","focus must remain on a button");
      assert(!f.disabled&&f.visible,"focus must be enabled and visible: "+JSON.stringify(f));
      assert(f.outline>=4,"focus outline must be at least 4px");
      return f.key;
    };
    const press=async(key)=>{
      await p.keyboard.press(key);
      presses++;
      return focused();
    };
    // Read geometry only; never click/focus with Playwright. Follow the directional
    // graph and assert that each physical keypress stays on an enabled visible button.
    async function move(target){
      for(let attempt=0;attempt<35;attempt++){
        const active=await focused();if(active===target)return;
        const graph=await p.evaluate(()=>{
          const modal=document.querySelector("#modal"),root=modal.hidden?document:modal;
          const nodes=[...root.querySelectorAll("button:not(:disabled)")].filter(e=>e.getClientRects().length).map(e=>{
            const r=e.getBoundingClientRect();return {key:e.id||e.dataset.action+":"+e.dataset.id,x:r.x+r.width/2,
              y:r.y+r.height/2,l:r.left,r:r.right,t:r.top,b:r.bottom};
          });
          return nodes;
        });
        const current=graph.find(b=>b.key===active);
        assert(current&&graph.some(b=>b.key===target),"unavailable target "+target);
        const queue=[[current,[]]],visited=new Set([current.key]);let route;
        while(queue.length){
          const [a,steps]=queue.shift();if(a.key===target){route=steps;break}
          for(const k of keys){
            const v=k==="ArrowUp"||k==="ArrowDown",sgn=k==="ArrowUp"||k==="ArrowLeft"?-1:1;
            const candidate=graph.filter(b=>b!==a).map(b=>({
              b,forward:sgn*(v?b.y-a.y:b.x-a.x),offset:Math.abs(v?b.x-a.x:b.y-a.y),
              overlap:v?Math.min(a.r,b.r)-Math.max(a.l,b.l):Math.min(a.b,b.b)-Math.max(a.t,b.t)
            })).filter(o=>o.forward>6&&(v||o.overlap>0))
              .sort((a,b)=>a.forward+a.offset*.45-b.forward-b.offset*.45)[0];
            if(candidate&&!visited.has(candidate.b.key)){visited.add(candidate.b.key);queue.push([candidate.b,[...steps,k]])}
          }
        }
        assert(route&&route.length,"D-pad cannot reach "+target+" from "+active+"; enabled: "+graph.map(x=>x.key).join(", "));
        await press(route[0]);
      }
      throw Error("navigation stuck: "+target);
    }
    const select=async(target)=>{await move(target);await press("Enter");await textAudit()};
    await p.goto("http://127.0.0.1:"+server.address().port+"/index.html");
    assert.equal(await focused(),"start:");
    await textAudit();
    await p.evaluate(()=>document.activeElement.blur());
    assert.equal(await focused(),"start:","recover lost focus");
    assert.equal(await press("ArrowDown"),"coop:");
    assert.equal(await press("ArrowUp"),"start:");
    assert(["audio","menu"].includes(await press("ArrowUp")),"header accessible from up");
    // Home layout and native back callback: pause, not exit (separate from mission run).
    await p.evaluate(()=>window.ImmersionBack());
    assert.equal(await focused(),"close:");
    await textAudit();
    await p.evaluate(()=>window.ImmersionBack());
    assert.equal(await focused(),"start:","Back closes open overlay");
    await p.evaluate(()=>window.ImmersionBack());
    await press("Enter");
    assert.equal(await focused(),"start:");
    await press("Enter");
    assert.equal(await focused(),"next:");
    await textAudit();
    const seen=new Set();let epilogues=0,steps=0;
    while(!(await p.locator(".end").count())&&steps++<120){
      if(await p.locator(".taskbox").count()){
        const d=await p.evaluate(()=>Abyss.taskDef(JSON.parse(localStorage.getItem(Abyss.KEY))));
        seen.add(d.type);
        assert((await focused()).startsWith("task:"),"new puzzle focus");
        if(d.type==="sequence"){await select("task:begin");for(const id of d.pattern)await select("task:item:"+id)}
        else if(d.type==="power"){for(const id of ["life","lock"])await select("task:item:"+id)}
        else if(d.type==="sonar"){await select("task:scan");await select("task:scan");await select("task:item:"+d.target)}
        else if(d.type==="camera"){for(const c of d.cameras)await select("task:view:"+c.id);await select("task:item:"+d.target)}
        else if(d.type==="route"){
          let queue=[[d.start]],found;
          while(queue.length){const q=queue.shift(),n=Number(q.at(-1));if(String(n)===d.goal){found=q.slice(1);break}
            for(let j=0;j<12;j++){const id=String(j);if(!q.includes(id)&&!d.blocked.includes(id)&&
              Math.abs(n%4-j%4)+Math.abs(Math.floor(n/4)-Math.floor(j/4))===1)queue.push([...q,id])}}
          assert(found);for(const id of found)await select("task:move:"+id);
        }
        await select("task:submit");
        assert(await p.locator(".task-result.fine").isVisible());
      } else if(await p.locator('[data-action="epilogue-next"]').count()){
        assert.equal(await focused(),"epilogue-next:");
        epilogues++;await press("Enter");await textAudit();
      } else if(await p.locator('[data-action="next"]:enabled').count()){
        assert.equal(await focused(),"next:");await press("Enter");await textAudit();
      } else {
        const first=await p.locator('[data-action="choose"]').first().getAttribute("data-id");
        assert.equal(await focused(),"choose:"+first);
        await press("Enter");await textAudit();
      }
    }
    assert.equal(seen.size,5,"all five challenge types");
    assert.equal(epilogues,3);
    assert(await p.locator(".end").isVisible());
    assert(await p.locator(".ending-hint").isVisible());
    assert.equal(await focused(),"restart:");
    assert.deepEqual(errors,[]);
    console.log("REMOTE PASS:",presses,"D-pad/Enter presses, five puzzle types, three epilogue scenes, TV text >=22px");
  } finally { if(browser)await browser.close();server.close() }
})().catch(err=>{console.error(err);process.exit(1)});
