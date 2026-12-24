// Port camera. Shots run on the dialogue clock and settle on a moving tableau.
window.NightFilm=(function(){
"use strict";
const screen=document.createElement("canvas"),c=screen.getContext("2d");
screen.id="nightFilm";screen.setAttribute("aria-hidden","true");screen.hidden=true;
document.querySelector(".vignette").before(screen);
const {sin,cos,PI}=Math,tau=2*PI,ice="#70f8ed",gold="#ffc96b";
let frame=0,key="",elapsed=0,previous=0,shot=0,reel="",flags={},width=0,height=0;
function line(color,w,...a){
 c.beginPath();c.moveTo(a[0],a[1]);for(let i=2;i<a.length;i+=2)c.lineTo(a[i],a[i+1]);
 c.strokeStyle=color;c.lineWidth=w;c.stroke();
}
function poly(color,...a){
 c.beginPath();c.moveTo(a[0],a[1]);for(let i=2;i<a.length;i+=2)c.lineTo(a[i],a[i+1]);
 c.closePath();c.fillStyle=color;c.fill();
}
function dot(x,y,r,col){c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,tau);c.fill()}
function light(x,y,r,col,power=1){
 c.save();c.globalAlpha*=power;c.globalCompositeOperation="lighter";
 let g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(.24,col+"60");g.addColorStop(1,col+"00");dot(x,y,r,g);c.restore();
}
function metal(col,lo,hi){
 let g=c.createLinearGradient(lo,0,hi,0);g.addColorStop(0,"#102633");g.addColorStop(.32,col);g.addColorStop(.63,"#244454");g.addColorStop(1,"#081525");return g;
}
function local(x,y,z,a,draw){c.save();c.translate(x,y);c.scale(z,z);c.rotate(a);draw();c.restore()}
function sea(t){
 let sky=c.createLinearGradient(0,-340,0,370);
 sky.addColorStop(0,"#020918");sky.addColorStop(.46,"#125168");sky.addColorStop(.78,"#062132");sky.addColorStop(1,"#020818");
 c.fillStyle=sky;c.fillRect(-1200,-560,2400,1200);
 for(let i=0;i<8;i++){
  let x=-590+i*146+42*sin(t*.17+i);
  poly("rgba(106,234,255,.035)",x,-340,x+30,-340,x-240,250,x-425,250);
 }
 for(let j=0;j<4;j++)for(let i=-16;i<16;i++){
  let x=60*i-(t*(j+1)*1.6)%60,y=75+j*40+42*sin(i*.4+j)+32*cos(i*1.6)+35*sin(i*.73);
  poly(["#104354","#0a3042","#061d2d","#031321"][j],x-95,440,x,y,x+21,y+9,x+100,440);
 }
}
function snow(t){
 for(let i=0;i<155;i++){
  let z=1+(i%6),x=(i*721.4+t*z*2)%1300-650,y=((i*317.1+3000-t*z*.9)%640+640)%640-320;
  dot(x,y,.23*z,"rgba(191,245,255,"+(.2+.12*sin(t+i))+")");
 }
}
function fry(x,y,t,z){
 local(x,y,z,.2*sin(t),()=>{
  light(0,0,19,ice,.65);dot(0,0,2.4,"#ecffff");
  for(let k=-1;k<=1;k++)line("#87eae1",.75,0,0,-6,2*sin(t*3)+k,-12,k*2+3*sin(t*3-1),-19,k*3+4*sin(t*3-2));
 });
}
function rail(t,p){
 const lift=reel==="lift",pier=reel==="pier",home=reel==="return";
 let x=(home?1:-1)*260*(1-p)+10*sin(.5*t),y=lift?-36:0;
 for(let i=-3;i<=3;i++){
  let u=220*i-65*p;
  poly("#061521",u-32,250,u-10,52,u+13,52,u+34,250);
  line("#185565",6,u-26,65,u-9,90,u-11,181);
 }
 line("#020e18",15,-800,48,800,48);line("#86d3d0",2,-800,40,800,40);
 if(pier){
  local(134,0,1,0,()=>{
   c.fillStyle=metal("#477384",-29,29);c.fillRect(-29,-145,58,200);
   for(let j=0;j<15;j++)line("#b6d6c9",2,-12,-111+j*8,3,-116+j*8);
   line(gold,2,-12,9,-12+18*p,9-6*p);light(-12+18*p,9,24,gold,1-p);
   light(0,-145,94,gold);dot(0,-145,6,"white");
  });x-=60;
 }
 local(x,y+sin(t*1.6)*2,1,0,()=>{
  for(let u of [-69,69]){dot(u,26,15,"#071522");dot(u,26,8,"#407180");dot(u,26,4,"#152638")}
  poly("#0a1a28",-104,-39,99,-39,92,22,-96,22);
  poly("#d78b30",-97,-32,95,-32,90,10,-92,10);
  line(gold,3,-105,-39,100,-39);
  for(let i=0;i<6;i++)line("#353a33",6,-80+i*11,9,-66+i*11,-31);
  c.fillStyle="#122638";c.font="bold 29px monospace";c.fillText("07",15,0);
  light(93,-16,57,gold);dot(93,-16,5,"white");
  poly("rgba(255,215,147,.11)",94,-20,340,-76,340,20,94,-13);
  if(!home){
   line("#091827",18,-9,-41,-3,-70);line("#57747b",4,-11,-64,-13,-43);
   dot(-2,-83,16,"#94764e");dot(2,-83,12,"#06172a");dot(7,-87,3,ice);
   line("#172931",10,-5,-63,16,-53,30,-74+4*sin(t));line("#172931",9,-9,-65,-29,-42);
  }else if(flags.take){
   c.fillStyle=metal(gold,-10,10);c.fillRect(-10,-83,20,44);line("#cd613b",8,-10,-80,10,-80);
  }
  if(lift||!home)for(let i=0;i<16;i++)fry(-83+i*11,24+5*sin(t*3+i),t+i,.78);
 });
 if(home)for(let i=0;i<26;i++)fry(135-i*8,52-70*p+20*sin(i*.4+t),t+i,1);
}
function bottle(x,y,z,a,t,eggs,crack){
 local(x,y,z,a,()=>{
  const shape=[-24,55,-24,-14,-9,-30,-9,-55,9,-55,9,-30,24,-14,24,55,-24,55];
  poly("rgba(57,207,204,.16)",...shape);line("#7de5de",1.6,...shape);
  line("#c3fffb",2,-18,36,-18,-11,-6,-26);line("#428c93",3,-20,49,20,49);
  line("#d69e68",12,-8,-57,8,-57);
  if(crack)line("#eefbff",1,22,-2,7,9,15,12,4,23);
  if(eggs)for(let i=0;i<64;i++){
   let u=i%8*4-14,v=Math.floor(i/8)*5+4*sin(i+t)+4;
   dot(u,v,1.5,ice);
  }else local(0,15,1,-.12,()=>{c.fillStyle="#dfc599";c.fillRect(-9,-25,18,51);line("#b0573a",3,-10,0,10,0)});
  light(4,17,50,eggs?ice:gold,.34+.14*sin(t*3));
 });
}
function garden(t,p){
 if(reel==="map"){
  local(0,0,1,.05*sin(t*.8),()=>{
   poly("#efd6a4",-139,-71,121,-81,143,57,-129,76);
   for(let i=-2;i<3;i++)line("#bfab85",1,i*48-8,-65,i*48+6,62);
   line("#8ab1ad",10,-130,46,-88,23,-25,39,42,18,124,30);
   line("#624940",3,-95,-20,-95,-40,-76,-55,-58,-40,-58,-20,-95,-20);
   for(let i=0;i<18+32*p;i++)dot(-71+i*4,-12+sin(i*.18)*16+i*.95,1.9,"#a53b22");
   light(1+128*p,5+42*p,52,gold,.52);
  });return;
 }
 const eggs=reel!=="glass",hatch=reel==="bloom";
 for(let i=-3;i<=3;i++){
  let y=24*sin(i*1.6+t*.55),z=i===0?1.32:.8/(.65+Math.abs(i)*.27);
  if(i&&reel==="glass"&&shot<2)continue;
  bottle(i*(92+42*(1-p)),y+(hatch?80*p:0),z,i*.32+.12*sin(t+i),t+i,eggs,!i&&!eggs);
 }
 if(hatch)for(let i=0;i<52;i++){
  let r=(i%7)*4+p*(50+3*i);
  fry(r*cos(i),70-p*130+r*.38*sin(i+t*.5),t+i,.8+i%4*.22);
 }
}
function coast(t,p){
 const boat=reel==="boat",swirl=reel==="swirl",dawn=reel==="dawn";
 if(dawn){light(0,40-p*84,245,"#ffab62",.75);dot(0,40-p*84,30,"#ffe7be")}
 if(!boat&&!swirl&&!dawn){
  let x=-55;
  local(x,0,1,0,()=>{
   poly(metal("#bcc7b8",-32,32),-34,86,-16,-72,16,-72,34,86);
   poly("#883936",-27,27,-23,0,23,0,27,27);
   for(let y of [-40,52])line("#121f2b",7,1,y,1,y+13);
   line("#071628",7,-32,-72,32,-72);line("#051727",4,-18,-72,-18,-101,18,-101,18,-72);
   poly("#10202a",-28,-100,0,-122,28,-100);
   let k=sin(1.25*t+shot);
   poly("rgba(254,224,153,.21)",0,-90,550*k,-145,550*k,62,0,-84);
   light(0,-87,125,gold,.85);dot(0,-87,7,"#fffae5");
  });
 }
 if(swirl||dawn)for(let i=0;i<85;i++){
  let a=i*2.4+t*.6,r=10+1.6*i;
  fry(cos(a)*r*(1+p),sin(a)*r*.58-12,t+i,.83+.4*sin(a));
 }
 if(!swirl){
  for(let i=0;i<44;i++){
   let u=sin(t+i*7)*45,v=63+i*2;
   line("rgba(135,226,228,.23)",1.4,u-i*4,v,u+95+i*2,v);
  }
  local((boat||dawn?0:148)+94*(1-p),boat?8:54,boat?1.6:.63,.07*sin(t*1.6),()=>{
   poly("#e0c599",-80,-14,81,-14,45,24,-44,24);
   poly("#977451",-44,24,8,-14,81,-14);poly("#f6e8cb",-40,-14,0,-57,43,-14);
   poly("#bba889",0,-57,43,-14,4,-14);line("#fffaeb",1,-78,-13,77,-13);
   if(shot>1&&boat)for(let i=0;i<7;i++)line("#896346",1,-22+i*3,-19,-19+i*3,-24+sin(i)*3);
  });
 }
}
function paint(t){
 let w=Math.min(1120,innerWidth),h=Math.round(innerHeight*w/innerWidth);
 if(w!==width||h!==height){screen.width=width=w;screen.height=height=h}
 c.setTransform(1,0,0,1,0,0);c.fillStyle="#031320";c.fillRect(0,0,w,h);
 let unit=Math.min(w/560,h/490),p=1-Math.pow(1-Math.min(1,t/6),3);
 c.translate(w*.5,h*.39);c.scale(unit,unit);sea(t);
 c.save();let zoom=[.85,1.13,1,.91][shot]+p*.12;
 c.scale(zoom,zoom);c.translate(6*sin(t*.42),4*cos(t*.5));
 if(["tram","pier","lift","return"].includes(reel))rail(t,p);
 else if(["glass","map","brood","bloom"].includes(reel))garden(t,p);
 else coast(t,p);
 c.restore();snow(t);
}
function play(name,index,motion,paused,f){
 cancelAnimationFrame(frame);screen.hidden=!name;
 if(!name){key="";return}
 if(key!==name+index){key=name+index;elapsed=0}
 reel=name;shot=index;flags=f;previous=performance.now();
 const still=!motion||matchMedia("(prefers-reduced-motion: reduce)").matches;
 paint(still?5:elapsed);
 function step(now){
  if(now-previous>=40){elapsed+=Math.min(.1,(now-previous)/1000);previous=now;paint(elapsed)}
  frame=requestAnimationFrame(step);
 }
 if(!still&&!paused)frame=requestAnimationFrame(step);
}
return play;
})();
