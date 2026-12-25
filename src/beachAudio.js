import {audioFetch} from './preload.js';
import {createJupiterAudio} from './jupiterAudio.js';
import {BEACH_LENGTH} from './beach.js';
const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
// walked: metres since the moon gate, null anywhere else.
export function beachMix(walked,elapsed=0){
 if(!Number.isFinite(walked)||walked<0)return {waves:0,wind:0,fire:0,score:0,birds:0};
 const arrival=ease((walked+.6)/2.8), nearFire=ease(walked/BEACH_LENGTH);
 // Natural ambience first; musical entrance is independent of camera movement.
 return {waves:.28*arrival,wind:.09*arrival,fire:arrival*(.12+.12*nearFire),score:.52*ease((elapsed-2.8)/6.7)*arrival,birds:.25*ease(elapsed/1.8)*arrival};
}
export function createBeachAudio({makeContext=()=>new (globalThis.AudioContext||globalThis.webkitAudioContext)(),load=name=>audioFetch('audio/'+name+'.ogg').then(r=>{if(!r.ok){console.warn('ASTRAL : fichier audio manquant : '+name);throw Error(name);}return r.arrayBuffer();})}={}){
 let ctx,master;const shared=()=>{if(!ctx){ctx=makeContext();if(ctx.createDynamicsCompressor){master=ctx.createDynamicsCompressor();master.threshold.value=-4;master.knee.value=6;master.ratio.value=8;master.attack.value=.003;master.release.value=.18;master.connect(ctx.destination);}}return ctx;};
 const names={waves:'beach-waves',wind:'beach-wind',fire:'beach-fire',score:'beach-score',birds:'beach-birds'};
 const loops=Object.entries(names).map(([key,name])=>[key,createJupiterAudio({makeContext:shared,output:c=>master||c.destination,load:()=>load(name),gainFor:(_t,g)=>g})]);
 let elapsed=0,hidden=false;
 return {unlock(){loops.forEach(([,a])=>a.unlock());},update(walked,dt=0){
 const active=Number.isFinite(walked);
 if(!active)elapsed=0;else if(!hidden&&Number.isFinite(dt))elapsed+=Math.max(0,Math.min(.1,dt));
 const mix=beachMix(walked,elapsed);loops.forEach(([key,a])=>a.update(0,mix[key]));
 },setMuted(v){loops.forEach(([,a])=>a.setMuted(v));},visibility(v){hidden=!!v;loops.forEach(([,a])=>a.visibility(v));},stop(){elapsed=0;loops.forEach(([,a])=>a.stop());}};
}
