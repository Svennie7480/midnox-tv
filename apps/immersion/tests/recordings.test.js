const assert=require("node:assert/strict"),{chromium}=require('playwright'),D=require('../assets/night-story');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
 try{
 const page=await browser.newPage({viewport:{width:1280,height:720}});
 let errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{
  window.played=[];window.fallbacks=[];
  window.ImmersionNative={isTv:()=>true,audioSet:()=>true,say:(token,who,words)=>{fallbacks.push(words);return false}};
  const original=HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play=function(){
   if(this.src.includes('/voice_'))this.addEventListener('playing',()=>window.played.push(this.src.split('/').pop()),{once:true});
   return original.call(this)
  }
 });
 await page.goto('file://'+require('path').resolve('assets/episodes.html'));
 const expect=async id=>{await page.waitForFunction(f=>played.includes(f),'voice_'+id+'.ogg',{timeout:8000});assert.deepEqual(await page.evaluate(()=>fallbacks),[])};
 for(const [scene,branch,left,right] of [['bell','rail','mark','take'],['spring','original','photo','guide'],['shore','boat','read','blink']]){
  for(let i=0;i<4;i++){
   const s=D.create(1);s.scene=scene;s.flags={[branch]:i<2,[left]:i===0,[right]:i===2};
   await page.evaluate(([k,v])=>localStorage.setItem(k,JSON.stringify(v)),[D.KEY,s]);
   await page.reload();await page.click('[data-action=resume]');await expect(scene+(i?'_alt_'+i:'_0'));
   await page.goto('file://'+require('path').resolve('assets/episodes.html'));
  }
 }
 for(const id of ['start','new','normal'])await page.click('[data-action=four][data-id='+id+']');
 await expect('four_0');await page.click('[data-id=next]');await expect('four_1');
 assert.deepEqual(errors,[]);console.log('PASS 12 branching answers + opening lines in Kabine 04 with real offline media playback');
 } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
