/* MIDNOX EV Range • transparent engineering estimates, not vehicle certification. */
(function(root){
'use strict';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const num=(x,d,a,b)=>{if(x===null||x===undefined||x==='')return d;let n=Number(x);return Number.isFinite(n)?clamp(n,a,b):d};
const defaults={battery:40,reference:16,referenceSpeed:110,mass:1500,cda:.65,crr:.010,efficiency:.88,regen:.65,heatpump:false,soc:95,target:25,targetMode:'percent',targetKm:60,extraReserve:0,stationReserve:10,limit:80,soh:100,factor:1,speed:115,distance:250,temp:5,cabin:21,hvac:'auto',seats:0,tires:'winter',passengers:1,luggage:0,roof:false,trailer:false,road:'dry',wind:0,windDir:0,heading:0,pressure:1013,climb:0,descent:0,chargePower:50,price:.49};
function normalized(input){let d={...defaults,...input};for(const [k,min,max] of [['battery',.1,250],['reference',3,100],['referenceSpeed',30,160],['mass',700,4500],['cda',.2,2.5],['crr',.004,.04],['efficiency',.6,.98],['regen',0,.9],['soc',0,100],['target',0,100],['targetKm',0,1000],['extraReserve',0,50],['stationReserve',0,90],['limit',1,100],['soh',40,100],['factor',.4,2.5],['speed',10,160],['distance',0,5000],['temp',-50,60],['cabin',15,30],['seats',0,7],['passengers',1,9],['luggage',0,700],['wind',0,180],['windDir',0,360],['heading',0,360],['pressure',850,1100],['climb',0,20000],['descent',0,20000],['chargePower',1,350],['price',0,5]])d[k]=num(d[k],defaults[k],min,max);return d}
function consumption(raw){const p=normalized(raw),v=p.speed/3.6,r=p.referenceSpeed/3.6, mass=p.mass+(p.passengers-1)*75+p.luggage+(p.trailer?300:0), rho=p.pressure*100/(287.05*(p.temp+273.15)),theta=(p.windDir-p.heading)*Math.PI/180,wx=v+p.wind/3.6*Math.cos(theta),wy=p.wind/3.6*Math.sin(theta);
 const roll=p.crr*(p.tires==='winter'?1.09:p.tires==='all'?1.04:1)*(p.road==='wet'?1.13:p.road==='snow'?1.35:1)*(1+Math.max(0,20-p.temp)*.002);
 const force=mass*9.81*roll+.5*rho*(p.cda+(p.roof?.18:0)+(p.trailer?.53:0))*Math.max(0,wx)*Math.hypot(wx,wy);
 const theoretical=(p.mass*9.81*p.crr+.5*(101300/(287.05*293.15))*p.cda*r*r)/(36*p.efficiency)+.30/p.referenceSpeed*100;
 // Calibrate baseline driving demand; HVAC/grade added separately.
 const factor=p.reference/theoretical*p.factor;
 const aux=.3+((p.hvac==='off')?0:(p.hvac==='heat'||(p.hvac==='auto'&&p.temp<p.cabin))?clamp((p.cabin-p.temp)*.085/(p.heatpump?1.65:1),0,5):clamp((p.temp-p.cabin)*.10,0,3))+p.seats*.075;
 const traction=(force/(36*p.efficiency)+.30/p.speed*100)*factor;
 const kwh100=Math.max(2,traction+(aux-.30)/p.speed*100);
 const hours=p.distance/p.speed;
 const grade=p.distance>0?(mass*9.81*(p.climb/p.efficiency-p.descent*p.regen)/3600000):0;
 const energy=Math.max(p.distance*.02,kwh100*p.distance/100+grade);
 return {energy,hours,consumption:p.distance?energy/p.distance*100:kwh100,headwind:p.wind*Math.cos(theta),capacity:p.battery*p.soh/100,heatKw:aux-.30};
}
function plan(raw,sections,scale=1){const p=normalized(raw),segments=sections?.length?sections:[p];let rows=segments.map(s=>{let q=normalized({...p,...s});let c=consumption(q);return {...s,distance:q.distance,energy:c.energy*scale,hours:c.hours,consumption:c.consumption*scale,headwind:c.headwind}}),distance=rows.reduce((a,b)=>a+b.distance,0),energy=rows.reduce((a,b)=>a+b.energy,0),hours=rows.reduce((a,b)=>a+b.hours,0),c=distance>0?energy/distance*100:consumption(p).consumption*scale,cap=p.battery*p.soh/100,start=cap*p.soc/100,goalPct=(p.targetMode==='km'?p.targetKm*c/cap: p.target)+p.extraReserve,goal=cap*goalPct/100,threshold=cap*p.stationReserve/100,limit=cap*p.limit/100;
 let required=Math.max(0,energy+goal-start),soc=start,km=0,stops=[],possible=goalPct<=100,reason=possible?'':'Die Zielreserve überschreitet die nutzbare Akkukapazität.';
 // Ideal theoretical stops only. No location or availability guarantee.
 for(let i=0;i<rows.length&&possible;i++){let row=rows[i],left=row.energy,remaining=rows.slice(i+1).reduce((a,b)=>a+b.energy,0),segmentStart=km;let guard=0;
 while(left>1e-8){if(++guard>500){possible=false;reason='Zu viele rechnerische Ladestopps.';break}
 let final=left+remaining+goal<=soc+1e-8;
 if(final){soc-=left;left=0;break}
 let drive=Math.min(left,Math.max(0,soc-threshold));soc-=drive;left-=drive;
 if(left<=1e-8&&remaining+goal<=soc+1e-8)break;
 if(left<=1e-8&&soc>threshold+1e-8)break;
 let need=Math.min(limit,Math.max(threshold,left+remaining+goal)),added=need-soc;
 if(added<=1e-8||limit<=threshold||soc<threshold-1e-8||(segmentStart+row.distance*(1-left/row.energy))<=.001&&p.soc<p.stationReserve){possible=false;reason='Mit diesen Ladegrenzen bzw. der Startreserve ist kein regulärer Zwischenstopp planbar.';break}
 let at=segmentStart+row.distance*(1-left/row.energy);stops.push({km:at,added,arrivalPct:soc/cap*100,departurePct:need/cap*100,hours:added/p.chargePower+5/60});soc=need;
 }km+=row.distance}
 if(possible&&soc+1e-7<goal){possible=false;reason='Zielreserve ist ohne Laden am Ziel nicht erreichbar.'}
 return {distance,energy,hours,consumption:c,capacity:cap,range100:cap/c*100,rangeCurrent:start/c*100,usable:Math.max(0,start-goal)/c*100,targetPct:goalPct,noChargePct:(start-energy)/cap*100,arrivalPct:possible?soc/cap*100:null,remainingKm:possible?soc/c*100:null,required,stops,chargeHours:stops.reduce((a,b)=>a+b.hours,0),added:stops.reduce((a,b)=>a+b.added,0),cost:energy*p.price,possible,reason,rows};
}
function scenarios(p,sections){return {optimistic:plan(p,sections,.88),realistic:plan(p,sections,1),pessimistic:plan(p,sections,1.20)}}
function nearestHour(hours,epoch){if(!Array.isArray(hours)||!hours.length||epoch<hours[0].time||epoch>hours.at(-1).time+3599)return null;return hours.reduce((a,b)=>Math.abs(a.time-epoch)<=Math.abs(b.time-epoch)?a:b)}
function weatherRoute(p,segments,weather,departure){let last=[],result=null;for(let pass=0;pass<4;pass++){let time=departure,km=0,rows=[];for(let i=0;i<segments.length;i++){let s=segments[i],speed=Math.min(p.speed,s.speed||p.speed),hours=s.distance/speed;let midway=km+s.distance/2;let delays=last.filter(t=>t.km<=midway).reduce((a,b)=>a+b.hours*3600,0);let w=nearestHour(weather[i],time+hours*1800+delays);if(!w||!Number.isFinite(w.temp)||!Number.isFinite(w.wind)||!Number.isFinite(w.windDir))throw Error('Keine vollständige Wetterprognose für den Durchfahrtszeitpunkt.');rows.push({...s,speed,temp:w.temp,wind:w.wind,windDir:w.windDir,pressure:w.pressure??p.pressure,road:w.snow>0?'snow':w.rain>0||w.precip>0?'wet':'dry',forecast:w,time:time+hours*1800+delays});time+=hours*3600;km+=s.distance}
 result=plan(p,rows);if(JSON.stringify(last)===JSON.stringify(result.stops))return {rows,result,converged:true};last=result.stops}
 return {rows:result.rows,result,converged:false}}
root.EV={defaults,normalized,consumption,plan,scenarios,nearestHour,weatherRoute};if(typeof module!=='undefined')module.exports=root.EV;
})(typeof globalThis!=='undefined'?globalThis:this);
