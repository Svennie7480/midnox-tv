// Local animation layer. Coordinates follow the cropped 16:9 camera plate.
window.tides=(()=>{
 const layer=document.createElement('canvas'),c=layer.getContext('2d');
 layer.id='tides';layer.setAttribute('aria-hidden','true');
 layer.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none';
 document.querySelector('.vignette').before(layer);
 let raf=0,last=0,scene='',start=0;
 const {sin,cos,PI}=Math,tau=2*PI,rand=i=>Math.abs(sin(i*42.17)*4312)%1;
 function glow(x,y,r,color){
  let g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'transparent');
  c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
 }
 function oval(x,y,w,h,color,line=false){
  c.beginPath();c.ellipse(x,y,w,h,0,0,tau);
  if(line){c.strokeStyle=color;c.stroke()}else{c.fillStyle=color;c.fill()}
 }
 function shoal(t,inside){
  for(let i=0;i<38;i++){
   let z=.35+rand(i+8)*.8,x=1060-(t*88+rand(i)*300)%1420,y=190+74*sin(t*.71+i*.32)+50*rand(i+90);
   if(inside&&(x<215||x>765||y>294||Math.abs(x-480)>210+y*.08))continue;
   c.save();c.translate(x,y);c.scale(z,z);c.rotate(-.16*cos(t*.71+i*.32));
   oval(0,0,13,3,'#02131eb0');let k=5*sin(9*t+i);
   c.beginPath();c.moveTo(9,0);c.lineTo(19,k);c.lineTo(19,-k);c.fill();c.restore()
  }
 }
 function frame(now){
  raf=requestAnimationFrame(frame);if(now-last<49)return;last=now;
  let t=(now-start)/1000,w=innerWidth,h=innerHeight,scale=Math.min(1,1100/w,720/h);
  w=Math.round(w*scale);h=Math.round(h*scale);
  if(layer.width!==w||layer.height!==h){layer.width=w;layer.height=h}
  c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,w,h);
  let z=Math.max(w/960,h/540);c.setTransform(z,0,0,z,(w-960*z)/2,(h-540*z)*.38);
  if(['bridge','surface','station'].includes(scene)){
   if(scene==='bridge'){c.save();c.beginPath();c.rect(230,81,510,190);c.clip()}
   shoal(t,scene==='bridge');
   for(let i=0;i<56;i++){
    let f=rand(i+3),x=(rand(i)*960+t*(6+f*10))%960,y=(rand(i+12)*540+540-(t*(12+f*19))%540)%540;
    oval(x+sin(i+t)*5,y,.6+f,.6+f,'#abe8f966')
   }
   if(scene==='bridge')c.restore();
   if(scene==='station'){let x=380+260*sin(t*.32);glow(x,80+16*sin(t),53,'#86f4ff70');oval(x,80+16*sin(t),7,2,'#eeffff')}
  }else if(scene==='glass'||scene==='double'){
   for(let i=1;i<=38;i++){
    let a=(t*(.09+rand(i+4)*.1)+rand(i))%1,x=(scene==='glass'?420:730)+rand(i+30)*140+sin(18*a+i)*2,y=550*a*a;
    c.fillStyle='#cef8ff24';c.fillRect(x,y-38*a,1,38*a);oval(x,y,1.6,3,'#bdf5ff88');oval(x-.4,y-1,.7,1,'white')
   }
  }else if(scene==='flood'){
   glow(480,86,180,'rgba(255,32,8,'+(.22+.16*sin(t*3))+')');
   for(let i=0;i<18;i++){
    let x=135+rand(i)*690,y=320+rand(i+6)*205,a=(t*.76+rand(i+10))%1;
    for(let d of [0,.16])if(a>d)oval(x,y,58*(a-d),10*(a-d),'rgba(255,175,141,'+.6*(1-a)+')',true)
   }
  }else if(scene==='bunk'){
   glow(274,71,77,'rgba(97,222,255,'+(.22+.18*sin(t*1.6))+')');
   c.save();c.beginPath();c.arc(274,71,40,0,tau);c.clip();oval(360-(t*58)%280,72,48,13,'#00121fe6');c.restore();
   glow(630+135*cos(t*.8),235+80*sin(t*.8),136,'#a4e7ff36')
  }else if(scene==='lab'){
   for(let i=0;i<48;i++){let a=(t*(.13+rand(i)*.21)+rand(i+4))%1,r=1+rand(i+7)*3;oval(139+rand(i+11)*200+sin(14*a+i)*5,326-a*256,r,r,'#92ffff80',true)}
  }else if(scene==='reactor'||scene==='echo'){
   let gold=scene==='reactor',x=gold?685:480,y=gold?221:270;
   for(let i=0;i<5;i++){let a=t*1.45+i*tau/5;glow(x+(gold?50:136)*cos(a),y+(gold?81:136)*sin(a),54,gold?'#ff8b235c':'#40eeff8c')}
  }
 }
 return (key,enabled)=>{
  cancelAnimationFrame(raf);layer.hidden=!enabled||!['reactor','station','bridge','lab','glass','double','flood','bunk'].includes(key);
  if(scene!==key){start=performance.now();scene=key}
  if(!layer.hidden){last=-100;frame(performance.now())}
 }
})();
