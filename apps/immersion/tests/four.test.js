const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox']});
 try{
 const p=await browser.newPage({viewport:{width:1280,height:720}});
 let errors=[];p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
 await p.addInitScript(()=>{window.ImmersionNative={isTv:()=>true,audioSet:()=>true};localStorage.setItem("midnox.immersion.settings",JSON.stringify({voice:false}))});
 await p.goto('file://'+require('path').resolve('assets/episodes.html'));
 const click=async(...ids)=>{for(let id of ids)await p.evaluate(k=>{const el=document.querySelector('[data-action=four][data-id="'+k+'"]');if(!el)throw Error(k+" missing in "+document.body.innerText.slice(0,200));el.click()},id)};
 const st=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('midnox.immersion.four.1')));
 const shot=name=>p.screenshot({path:'/tmp/v6'+name+'.jpg'});
 await shot('home');await click('start','new','normal','auto','next','next','next','next');await shot('film');
 await p.keyboard.press('Escape');assert(await p.isVisible('#modal'));await p.keyboard.press('Enter');await click('skip');await shot('map');
 await click('r3','find','room','map','r1','find','room','map','r5','find','room','map','r2','find','find','room','map','side','u1','u0','u3','u2','skip');
 assert((await st()).tape);await click('map');
 await click('r1','find','find','room','puzzle','k0','k1','k2','k3','after','r2','puzzle');
 let s=await st();
 for(let mask=0;mask<32;mask++){
 if(s.lights.every((v,k)=>(v+[k-1,k,k+1].filter(n=>n>=0&&n<5&&(mask>>n&1)).length)%2===1)){
 for(let i=0;i<5;i++)if(mask>>i&1)await click('k'+i);break}}
 await click('after','r3','puzzle');
 let rhythm=await p.innerText('.qrow strong');
 for(let v of Array.from(rhythm).reverse())await click(v==='·'?'k1':'k0');
 await p.reload();await click('start','continue','after','skip','open','r5','find','room','puzzle','log','return');
 let n=s.n;for(let v of [1+n*3%8,2+n,9-n])await click('k'+v);
 await click('after','r4','puzzle','k'+((n+2)%4),'after','skip','keep','r6','puzzle');
 await shot("tank");
 for(let v of "01122012011220")await click("k"+v);
 await click("after","r6","final");await shot('decision');
 for(let end of ['dawn','alone','swap','home','drift']){
 await click("z"+end,"skip");assert.equal((await st()).end,end);
 if(end!=='drift'){await p.evaluate(()=>{let k='midnox.immersion.four.1',s=JSON.parse(localStorage.getItem(k));delete s.end;localStorage.setItem(k,JSON.stringify(s))});await click('exit','start','continue','r6','final')}
 }
 assert.deepEqual(errors,[]);console.log('PASS 6 puzzles, save, pause, 5 endings');
 }finally{await browser.close()}
})()
