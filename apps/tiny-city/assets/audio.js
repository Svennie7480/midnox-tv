/* Offline original score and sound effects. User-controllable and lifecycle aware. */
(function(root){
'use strict';
var music=new Audio('audio/meadow.ogg'),musicEnabled=true,effectsEnabled=true,running=false;
music.loop=true;music.volume=.36;music.preload='auto';
var files=['chop','mine','collect','build','harvest','click','fire','factory'],sounds={};
files.forEach(function(k){var a=new Audio('audio/'+k+'.wav');a.preload='auto';a.volume=k==='click'?.25:.68;sounds[k]=a;});
function play(a){try{var p=a.play();if(p&&p.catch)p.catch(function(){});}catch(e){}}
function apply(){if(running&&musicEnabled)play(music);else music.pause();}
root.CityAudio={configure:function(settings){musicEnabled=settings.music!==false;effectsEnabled=settings.effects!==false;apply();},
 start:function(){running=true;apply();},pause:function(){running=false;apply();},effect:function(k){if(!effectsEnabled||!sounds[k])return;try{sounds[k].currentTime=0;play(sounds[k]);}catch(e){}},};
})(window);
