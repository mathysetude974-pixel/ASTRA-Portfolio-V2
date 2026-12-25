import {audioFetch} from './preload.js';
import {marsSpeed} from './route4.js';
import {moonSpeed,earthSpeed} from './route5.js';
import {createTravelAudio} from './travelAudio.js';
import {createJupiterAudio} from './jupiterAudio.js';
const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
const planets=[{name:'mars',stage:3,level:.63},{name:'moon',stage:4,level:.60},{name:'earth',stage:5,level:.64}];
export function innerPlanetGain(time,journey,stage,level=.63){
 if(!Number.isFinite(journey)||time<14)return 0;
 return level*ease((journey-stage+.24)/.24)*(1-ease((journey-stage-.08)/.31));
}
export function innerTravelMix(time,journey,velocity){
 const stage=Math.floor(journey),p=journey-stage;
 if(time<14||stage<2||stage>4||!Number.isFinite(velocity)||!Number.isFinite(journey)||p<=0)return {rush:0,harmonic:0,rate:1};
 const speed=[marsSpeed,moonSpeed,earthSpeed][stage-2](p)*Math.abs(velocity);
 const moving=ease(Math.abs(velocity)/.12),edge=ease(p/.065)*(1-ease((p-.94)/.06)),intensity=ease(speed/105);
 return {rush:edge*moving*(.20+.60*intensity),harmonic:edge*moving*(.12+.56*ease((p-.18)/.46)),rate:.86+.30*intensity};
}
export function createInnerPlanetAudio({makeContext=()=>new (globalThis.AudioContext||globalThis.webkitAudioContext)(),load=name=>audioFetch('audio/'+name+'.ogg').then(r=>{if(!r.ok)throw Error(name);return r.arrayBuffer();})}={}){
 // One additional context shared across all four controllers, not four contexts.
 let ctx;const shared=()=>ctx??(ctx=makeContext());
 const travel=createTravelAudio({makeContext:shared,load,prefix:'travel',mix:innerTravelMix});
 const ambiences=planets.map(({name,stage,level})=>createJupiterAudio({makeContext:shared,load:()=>load(name+'-ambience'),gainFor:(t,j)=>innerPlanetGain(t,j,stage,level)}));
 const all=[travel,...ambiences];
 return {unlock(){all.forEach(a=>a.unlock());},stop(){all.forEach(a=>a.stop());},setMuted(v){all.forEach(a=>a.setMuted(v));},visibility(v){all.forEach(a=>a.visibility(v));},update(t,j,v){travel.update(t,j,v);ambiences.forEach(a=>a.update(t,j));}};
}
