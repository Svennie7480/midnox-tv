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
      window._newAudio=[]; Math.random=()=>0.1234;
      window.ImmersionNative={isTv:()=>true,sessionStatus:()=>'{"running":false}',voiceReady:()=>false,stopVoice:()=>{},
        audioSet:(ch,name)=>{window._newAudio.push(name);return true},audioStop:()=>{},audioVolume:()=>{},light:()=>{},takeVotes:()=>"[]"};
      // Deterministic keyboard interaction: no timers racing the test.
      localStorage.setItem("midnox.immersion.settings",JSON.stringify({pressure:true,cinemaAuto:false,motion:true,shocks:true}));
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
    await select("horror-start:");
    await select("horror-mode:normal");
    const read=()=>p.evaluate(()=>JSON.parse(localStorage.getItem(Abyss.KEY)));
    await select("station-action:search");
    await select("station-move:corridor");
    assert(await p.locator(".horror-view").isVisible());
    assert(await p.locator(".horror-creature").evaluate(e=>e.complete&&e.naturalWidth>0));
    assert(await p.locator(".horror-creature").evaluate(e=>getComputedStyle(e).animationName!=="none"));
    assert(await p.evaluate(()=>window._newAudio.includes("fx_glass.ogg")),"new effect requested");
    await p.waitForTimeout(1200);
    const before=(await read()).horror.active.remaining;
    assert(before<35,"timer ticks");
    await press("Escape");
    const paused=(await read()).horror.active.remaining;
    await p.waitForTimeout(1300);
    assert.equal((await read()).horror.active.remaining,paused,"menu pauses countdown");
    await press("Escape");
    const first=(await read()).horror.active;
    await select("horror-answer:"+((first.target[0]+1)%4));
    const wrong=(await read()).horror.active;
    assert(wrong.errors===1&&wrong.remaining<=paused-4);
    await p.reload();
    await select("resume:");
    assert(await p.locator(".horror-view").isVisible());
    assert.equal((await read()).horror.active.errors,1);
    assert((await read()).horror.active.remaining<=wrong.remaining);
    // Use real settings controls for the rest of the full run.
    await press("Escape");
    await select("settings:");
    await select("toggle:pressure");
    await select("toggle:shocks");
    await select("toggle:motion");
    await select("close:");
    assert.equal(await p.locator("#horrorClock").count(),0);
    assert.equal(await p.locator(".horror-creature").evaluate(e=>getComputedStyle(e).animationName),"none");
    const seen=new Set(), finale=new Set();
    async function horror(){
      const st=await read(), a=st.horror.active;
      if(!a)return;
      if(a.id==="signal"||a.id==="sacrifice"||a.id==="silence")finale.add(a.id);else seen.add(a.id);
      if(a.result===null){
        if(a.id==="sacrifice")await select("horror-answer:crew");
        else for(const n of a.target.slice(a.cursor))await select("horror-answer:"+n);
      }
      assert.equal(await focused(),"horror-next:");
      await select("horror-next:");
    }
    await horror();
    async function events(){
      for(let i=0;i<5;i++){
        const st=await read();
        if(st.horror.active){await horror();continue}
        const e=st.station.event;if(!e)return;
        const opts=await p.evaluate(()=>AbyssSurvival.eventOptions(JSON.parse(localStorage.getItem(Abyss.KEY))));
        const list={leak:["seal","isolate"],blackout:["power","dark"],contact:["hide"],panic:["support"],jam:["repair","wait"]}[e.id];
        const id=list.find(k=>opts.some(o=>o.id===k&&o.enabled)); assert(id);
        await select("station-choice:"+id);
      }
      throw Error("event loop");
    }
    const act=async key=>{await events();await select(key);await events()};
    async function puzzle(){
      await act("station-action:puzzle");
      const q=(await read()).station.puzzle;
      if(q.id==="reactor"){
        const queue=[{a:[0,0,0,0],steps:[]}], visited=new Set();let solution;
        while(queue.length){const node=queue.shift(),k=node.a.join("");if(k===q.target.join("")){solution=node.steps;break}
          if(visited.has(k))continue;visited.add(k);
          for(let i=0;i<4;i++){let b=node.a.slice();b[i]^=1;b[(i+1)%4]^=1;queue.push({a:b,steps:[...node.steps,i]})}}
        assert(solution);for(let n of solution)await select("station-puzzle:"+n);
      }else for(const digit of q.target)await select("station-puzzle:"+digit);
      await act("station-puzzle:submit");
    }
    await act("station-action:search");
    await act("station-move:reactor");await act("station-action:search");await puzzle();
    await act("station-move:corridor");await act("station-move:dock");await act("station-action:search");
    await act("station-item:oxygen");
    await act("station-move:corridor");await act("station-move:lab");await act("station-action:search");
    await act("station-move:archive");await act("station-action:search");await puzzle();
    assert.equal(seen.size,3,"all three surprise events");
    await select("station-return:");
    assert(await p.locator(".dialogue").isVisible());
    let epilogues=0,steps=0;
    while(!(await p.locator(".end").count())&&steps++<140){
      if(await p.locator(".horror-view").count()){
        if(!finale.size){
          await p.locator(".horror-creature").evaluate(e=>e.decode ? e.decode() : Promise.resolve());
          await p.waitForTimeout(300);
          await p.screenshot({path:"/tmp/abyss-horror-tv.png",fullPage:true});
          await p.setViewportSize({width:390,height:844});
          assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"portrait overflow");
          await p.screenshot({path:"/tmp/abyss-horror-mobile.png",fullPage:true});
          await p.setViewportSize({width:1920,height:1080});
        }
        await horror();
      }else if(await p.locator(".taskbox").count()){
        const d=await p.evaluate(()=>Abyss.taskDef(JSON.parse(localStorage.getItem(Abyss.KEY))));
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
      }else if(await p.locator('[data-action="epilogue-next"]').count()){
        epilogues++;await select("epilogue-next:");
      }else if(await p.locator('[data-action="next"]:enabled').count())await select("next:");
      else {
        const first=await p.locator('[data-action="choose"]').first().getAttribute("data-id");
        await select("choose:"+first);
      }
    }
    assert.equal(finale.size,3,"three new finale phases");
    assert.equal(epilogues,3);
    const end=await read();
    assert(end.ended&&end.ending&&end.horror.finalDone);
    assert(await p.locator(".horror-report").isVisible());
    assert(end.station.achievements.includes("horror_final"));
    assert.deepEqual(errors,[]);
    console.log("HORROR UI PASS:",presses,"D-pad/Enter presses, timer, pause, reload, motion/shock settings,",
      "3 encounters, full story, 3-stage climax, original epilogue and TV/portrait layout");
  } finally { if(browser)await browser.close();server.close() }
})().catch(err=>{console.error(err);process.exit(1)});
