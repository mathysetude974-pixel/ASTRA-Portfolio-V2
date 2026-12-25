// Every sound of the journey behind one volume, one mute and one audio context.
import {createIntroAudio} from './introAudio.js';
import {createGalaxyAudio} from './galaxyAudio.js';
import {createTravelAudio} from './travelAudio.js';
import {createSaturnAudio} from './saturnAudio.js';
import {createJupiterTravelAudio} from './jupiterTravelAudio.js';
import {createJupiterAudio} from './jupiterAudio.js';
import {createInnerPlanetAudio} from './innerPlanetAudio.js';
import {createDescentAudio} from './descentAudio.js';
import {createBeachAudio} from './beachAudio.js';
import {createGardenSound} from './garden/sound.js';
export function createSound(volume=1,muted=false){
 let ctx,master;
 // The controllers connect to ctx.destination: shadowing it with a gain gives all of them the same volume control.
 const makeContext=()=>{if(!ctx){ctx=new (globalThis.AudioContext||globalThis.webkitAudioContext)();master=ctx.createGain();master.gain.value=volume;master.connect(ctx.destination);Object.defineProperty(ctx,'destination',{value:master});}return ctx;};
 const intro=createIntroAudio(),make=f=>f({makeContext});
 const [galaxy,travel,saturn,jupiterTravel,jupiter,inner,descent,beach,garden]=[createGalaxyAudio,createTravelAudio,createSaturnAudio,createJupiterTravelAudio,createJupiterAudio,createInnerPlanetAudio,createDescentAudio,createBeachAudio,createGardenSound].map(make),all=[galaxy,travel,saturn,jupiterTravel,jupiter,inner,descent,beach,garden];
 intro.volume(volume);if(muted){intro.toggle();all.forEach(a=>a.setMuted(true));}
 return {intro,garden,get muted(){return muted;},
  unlock(){all.forEach(a=>a.unlock());},
  toggle(){muted=intro.toggle();all.forEach(a=>a.setMuted(muted));return muted;},
  volume(v){volume=v;intro.volume(v);if(master)master.gain.setTargetAtTime(v,ctx.currentTime,.05);},
  visibility(hidden){all.forEach(a=>a.visibility?.(hidden));},
  stop(){intro.stop();all.forEach(a=>a.stop());},
  update({time,journey,goal,velocity,dt,walked,presence,camera}){
   const j=presence||walked!=null?6:journey;galaxy.update(time,j,goal);travel.update(time,j,velocity);saturn.update(time,j);jupiterTravel.update(time,j,velocity);jupiter.update(time,j);inner.update(time,j,velocity);descent.update(time,walked==null?journey:6,velocity);beach.update(walked,dt);garden.update(presence,camera,time);}};
}
