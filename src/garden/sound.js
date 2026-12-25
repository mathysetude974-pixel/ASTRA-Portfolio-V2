// Sound of the garden: breeze, stream, bamboo, birds, deer-scarer and footsteps, placed in space around the visitor.
import {audioFetch} from '../preload.js';
import {BAMBOO,GATE,groundAt} from './layout.js';
const mean=a=>[a.reduce((s,b)=>s+b.x,0)/a.length,2.4,a.reduce((s,b)=>s+b.z,0)/a.length];
// ref: distance at which the sound is at full level.
export const EMITTERS={water:{file:'garden-water',at:[13,0,3.9],level:.85,ref:2.6},bamboo:{file:'garden-bamboo',at:mean(BAMBOO),level:.75,ref:6},gate:{file:'portal-hum',at:[GATE.x,1.4,GATE.z],level:.42,ref:1.8}};
const SHISHI=[13,.6,3.9],BIRDS=['garden-bird-1','garden-bird-2','garden-bird-3'];
// Moment of the deer-scarer's impact, shared with its animation (garden.js): one cycle every 8 s, contact at 91 %.
export const shishiStruck=(before,now)=>Math.floor(now*.125-.91)>Math.floor(before*.125-.91);
export function createGardenSound({makeContext,load=name=>audioFetch('audio/'+name+'.ogg').then(r=>{if(!r.ok)throw Error(name);return r.arrayBuffer();}),random=Math.random}){
 let ctx,bus,enabled=false,muted=false,running=false,level=0,last=0,nextBird=3,sent=-1,heard=-1;const placed=new Map();const buffers={},loops=[];
 const get=name=>buffers[name]??=load(name).then(b=>ctx.decodeAudioData(b)).catch(()=>null);
 const panner=(at,ref)=>{const p=ctx.createPanner();p.panningModel='HRTF';p.distanceModel='inverse';p.refDistance=ref;p.rolloffFactor=1.35;p.maxDistance=80;[p.positionX.value,p.positionY.value,p.positionZ.value]=at;p.connect(bus);return p;};
 const gain=(v,to)=>{const g=ctx.createGain();g.gain.value=v;g.connect(to);return g;};
 async function start(){if(running||!enabled)return;running=true;for(const [file,v,at,ref] of [['garden-wind',.62],...Object.values(EMITTERS).map(e=>[e.file,e.level,e.at,e.ref])]){const b=await get(file);if(!b||!running)continue;const s=ctx.createBufferSource();s.buffer=b;s.loop=true;s.connect(gain(v,at?panner(at,ref):bus));s.start(0,random()*Math.min(4,b.duration||0));loops.push(s);}}
 async function shot(name,v,at,ref=4,rate=1){if(!enabled||muted||level<.05)return;const b=await get(name);if(!b||!running)return;const s=ctx.createBufferSource();s.buffer=b;s.playbackRate.value=rate;s.connect(gain(v,at?panner(at,ref):bus));s.start();}
 return {unlock(){if(!ctx){ctx=makeContext();bus=ctx.createGain();bus.gain.value=0;bus.connect(ctx.destination);}enabled=true;ctx.resume()?.catch?.(()=>{});},
  // presence 0..1 (fades with the landing and the gate), camera = {eye,forward,up}, t = garden clock.
  update(presence,camera,t){level=presence;if(!enabled)return;if(presence>0)start();const v=muted?0:presence*.9;if(Math.abs(v-sent)>.002||!v&&sent){bus.gain.setTargetAtTime(v,ctx.currentTime,.25);sent=v;}if(!presence||!camera){last=t;return;}
   const l=ctx.listener,{eye:e,forward:f,up:u}=camera;if(l.positionX){// Twenty times a second and only what moved: HRTF is costly to steer.
    const now=ctx.currentTime-heard>=.05,set=(p,v)=>{if(now&&Math.abs(v-(placed.get(p)??1e9))>.004){placed.set(p,v);p.setTargetAtTime(v,ctx.currentTime,.05);}};if(now)heard=ctx.currentTime;set(l.positionX,e[0]);set(l.positionY,e[1]);set(l.positionZ,e[2]);set(l.forwardX,f[0]);set(l.forwardY,f[1]);set(l.forwardZ,f[2]);set(l.upX,u[0]);set(l.upY,u[1]);set(l.upZ,u[2]);}else{l.setPosition(...e);l.setOrientation(...f,...u);}
   if(t>last&&t-last<1&&shishiStruck(last,t))shot('garden-shishi',.85,SHISHI,3.4);last=t;
   if(t>nextBird){nextBird=t+3.5+random()*8;const a=random()*6.283,d=9+random()*14,x=e[0]+Math.cos(a)*d,z=e[2]+Math.sin(a)*d;shot(BIRDS[Math.floor(random()*3)],.30+.22*random(),[x,groundAt(x,z)+5,z],7,.94+random()*.12);}},
  step(surface,run){shot(`step-${surface}-${1+Math.floor(random()*3)}`,run?.34:.23,null,0,.94+random()*.12);},
  cross(){shot('portal-cross',.55);},
  setMuted(v){muted=!!v;sent=-1;if(bus)bus.gain.setTargetAtTime(muted?0:level*.9,ctx.currentTime,.05);},
  stop(){running=false;level=0;sent=-1;loops.splice(0).forEach(s=>{try{s.stop();}catch{}});if(bus)bus.gain.value=0;}};
}
