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
      Math.random=()=>0.1234;
      window._stationPublished=[];
      window._stationAudio=[];
      window.ImmersionNative={isTv:()=>true,sessionStatus:()=>'{"running":true,"count":1,"url":"http://192.168.10.2:1234","pin":"123456"}',
        voiceReady:()=>false,stopVoice:()=>{},audioSet:(ch,name)=>{window._stationAudio.push(name);return true},
        audioStop:()=>{},audioVolume:()=>{},light:()=>{},takeVotes:()=>"[]",publish:x=>window._stationPublished.push(JSON.parse(x))};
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
    await select("survival-start:");
    await select("survival-mode:normal");
    assert(await p.locator(".station-view").isVisible());
    assert.equal(await focused(),"station-action:search");
    await textAudit();
    await select("coop:");
    await select("close:");
    let seen=new Set(), stationActions=0;
    async function read(){return p.evaluate(()=>JSON.parse(localStorage.getItem(Abyss.KEY)))}
    async function handleEvent(){
      const st=await read(), e=st.station.event;
      if(!e)return;
      seen.add(e.id);
      const opts=await p.evaluate(()=>AbyssSurvival.eventOptions(JSON.parse(localStorage.getItem(Abyss.KEY))));
      const list={leak:["seal","isolate"],blackout:["power","dark"],contact:["hide"],panic:["support"],jam:["repair","wait"]}[e.id];
      const id=list.find(k=>opts.some(o=>o.id===k&&o.enabled));
      assert(id);
      // The three roles receive distinct hints and the phone choices match the current event.
      const published=await p.evaluate(()=>window._stationPublished.at(-1));
      assert(published&&published.turn===100000+st.station.step);
      assert.equal(Object.keys(published.clues).length,3);
      assert(published.choices.some(c=>c.id===id));
      await select("station-choice:"+id);
    }
    async function act(key){await handleEvent();await select(key);stationActions++;await handleEvent();}
    async function puzzle(){
      await act("station-action:puzzle");
      const st=await read(), q=st.station.puzzle;
      if(q.id==="reactor"){
        const queue=[{a:[0,0,0,0],steps:[]}], visited=new Set();let solution;
        while(queue.length){const node=queue.shift(),k=node.a.join("");if(k===q.target.join("")){solution=node.steps;break}
          if(visited.has(k))continue;visited.add(k);
          for(let i=0;i<4;i++){let b=node.a.slice();b[i]^=1;b[(i+1)%4]^=1;queue.push({a:b,steps:[...node.steps,i]})}
        }
        assert(solution);for(let n of solution)await select("station-puzzle:"+n);
      }else for(const digit of q.target)await select("station-puzzle:"+digit);
      await act("station-puzzle:submit");
    }
    await act("station-action:search");
    await act("station-move:corridor");
    await act("station-action:search");
    await act("station-move:reactor");await act("station-action:search");await puzzle();
    let before=await read();assert(before.station.completed.includes("reactor"));
    await p.reload();
    await select("resume:");
    assert(await p.locator(".station-view").isVisible(),"active station resumed");
    assert.deepEqual((await read()).station,before.station,"station progress after reload");
    await select("coop:"); await select("close:");
    await act("station-move:corridor");
    await act("station-move:dock");await act("station-action:search");
    await act("station-item:oxygen");
    await act("station-move:corridor");
    await act("station-move:lab");await act("station-action:search");
    await act("station-move:archive");await act("station-action:search");await puzzle();
    const st=await read();
    assert(st.station.finished&&st.station.completed.length===2);
    assert(st.flags.backup,"archive alters existing story");
    assert(seen.size>=2,"variable events encountered");
    await p.screenshot({path:"/tmp/abyss-survival-tv.png",fullPage:true});
    await p.setViewportSize({width:390,height:844});
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"portrait overflow");
    await p.screenshot({path:"/tmp/abyss-survival-mobile.png",fullPage:true});
    await p.setViewportSize({width:1920,height:1080});
    await select("archive:");
    assert(await p.getByText("Versiegelte Forschungsakte").isVisible());
    assert(await p.getByText("1 / 7").count()===0);
    await select("close:");
    await select("station-return:");
    assert(await p.locator(".dialogue").isVisible(),"return to original story");
    assert.equal(await focused(),"next:");
    assert.equal((await read()).station.active,false);
    assert.deepEqual(errors,[]);
    console.log("SURVIVAL UI PASS:",presses,"D-pad/Enter presses,",stationActions,"actions, two puzzles,",
      seen.size,"event types, persistent archive, LAN role hints, 1920px/390px and original story return");
  } finally { if(browser)await browser.close();server.close() }
})().catch(err=>{console.error(err);process.exit(1)});
