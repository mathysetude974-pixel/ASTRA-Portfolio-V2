import {audioFetch} from './preload.js';
import {forwardSpeed} from './route.js';
const clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>{x=clamp(x);return x*x*(3-2*x);};
export function travelMix(time,journey,velocity){
 if(time<14||journey<=0||journey>=1||!Number.isFinite(velocity))return {rush:0,harmonic:0,rate:1};
 const speed=Math.abs(velocity*forwardSpeed(journey));
 const moving=ease(Math.abs(velocity)/.16),edge=ease(journey/.065)*(1-ease((journey-.94)/.06));
 const intensity=ease(speed/105);
 return {rush:edge*moving*(.12+.64*intensity),harmonic:edge*moving*(.15+.53*ease((journey-.32)/.42)),rate:.86+.30*intensity};
}
export function createTravelAudio({mix=travelMix,prefix='travel',makeContext=()=>new (globalThis.AudioContext||globalThis.webkitAudioContext)(),load=name=>audioFetch('audio/'+name+'.ogg').then(r=>{if(!r.ok)throw Error(name);return r.arrayBuffer();})}={}){
 let ctx=null,enabled=false,muted=false,hidden=false,loading=false,failed=false,desired={rush:0,harmonic:0,rate:1};
 const stems=['rush','harmonic'].map(key=>({key,buffer:null,gain:null,source:null,last:-1,rate:1}));
 function apply(){if(!ctx||!enabled||hidden)return;for(const s of stems){const value=muted?0:desired[s.key];
  if(!s.source&&s.buffer&&value>0){try{const source=ctx.createBufferSource();source.buffer=s.buffer;source.loop=true;source.connect(s.gain);source.start();s.source=source;s.rate=1;}catch{continue;}}
  if(Math.abs(value-s.last)>.002||value===0&&s.last!==0){s.gain.gain.setTargetAtTime(value,ctx.currentTime,.12);s.last=value;}
  if(s.source&&s.key==='rush'&&Math.abs(desired.rate-s.rate)>.008){s.source.playbackRate?.setTargetAtTime?.(desired.rate,ctx.currentTime,.18);s.rate=desired.rate;}
 }}
 function unlock(){enabled=true;if(failed)return;try{if(!ctx){ctx=makeContext();for(const s of stems){s.gain=ctx.createGain();s.gain.gain.value=0;s.gain.connect(ctx.destination);}}ctx.resume()?.catch?.(()=>{});if(!loading&&stems.some(s=>!s.buffer)){loading=true;Promise.all(stems.map(async s=>{if(!s.buffer)s.buffer=await ctx.decodeAudioData(await load(prefix+'-'+s.key));})).then(()=>{loading=false;apply();}).catch(()=>{loading=false;failed=true;apply();});}}catch{failed=true;}}
 function stop(){enabled=false;desired={rush:0,harmonic:0,rate:1};for(const s of stems){try{if(s.gain){s.gain.gain.cancelScheduledValues(ctx.currentTime);s.gain.gain.setValueAtTime(0,ctx.currentTime);}if(s.source){s.source.stop();s.source.disconnect();}}catch{}s.source=null;s.last=0;}}
 return {unlock,stop,update(time,journey,velocity){desired=mix(time,journey,velocity);apply();},setMuted(v){muted=!!v;apply();},visibility(v){hidden=!!v;if(!ctx)return;if(hidden)ctx.suspend()?.catch?.(()=>{});else if(enabled){ctx.resume()?.catch?.(()=>{});apply();}}};
}
