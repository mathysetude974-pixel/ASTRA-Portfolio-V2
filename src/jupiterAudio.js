import {audioFetch} from './preload.js';
// Pre-rendered original score; sample-accurate looping through Web Audio.
const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
export function jupiterGain(time,journey){
 // Crossfade with the final travel approach and retain ambience at the stop.
 if(!Number.isFinite(journey)||time<14)return 0;
 return .64*ease((journey-1.76)/.24)*(1-ease((journey-2.08)/.31));
}
export function createJupiterAudio({gainFor=jupiterGain,output=c=>c.destination,makeContext=()=>new (globalThis.AudioContext||globalThis.webkitAudioContext)(),load=()=>audioFetch('audio/jupiter-ambience.ogg').then(r=>{if(!r.ok)throw Error('ambiance indisponible');return r.arrayBuffer();})}={}){
 let ctx=null,gain=null,buffer=null,source=null,loading=false,failed=false,enabled=false,muted=false,hidden=false,target=0,lastTarget=-1;
 function silence(){if(!gain)return;try{gain.gain.cancelScheduledValues(ctx.currentTime);gain.gain.setValueAtTime(0,ctx.currentTime);}catch{}lastTarget=0;}
 function endSource(){if(source){try{source.stop();source.disconnect();}catch{}source=null;}}
 function apply(){if(!ctx||!gain||hidden||!enabled)return;const v=muted?0:target;
  if(!source&&buffer&&v>0){try{source=ctx.createBufferSource();source.buffer=buffer;source.loop=true;source.connect(gain);source.start();}catch{source=null;}}
  if(Math.abs(v-lastTarget)>.002||v===0&&lastTarget!==0){gain.gain.setTargetAtTime(v,ctx.currentTime,.16);lastTarget=v;}
 }
 function unlock(){enabled=true;if(failed)return;try{if(!ctx){ctx=makeContext();gain=ctx.createGain();gain.gain.value=0;gain.connect(output(ctx));}ctx.resume()?.catch?.(()=>{});if(!loading&&!buffer){loading=true;Promise.resolve().then(load).then(data=>ctx.decodeAudioData(data)).then(b=>{buffer=b;loading=false;apply();}).catch(()=>{loading=false;failed=true;});}else{apply();}}catch{failed=true;}}
 return {unlock,update(time,journey){target=gainFor(time,journey);apply();},setMuted(value){muted=!!value;apply();},stop(){enabled=false;target=0;silence();endSource();},visibility(value){hidden=!!value;if(!ctx)return;if(hidden){ctx.suspend()?.catch?.(()=>{});}else if(enabled){ctx.resume()?.catch?.(()=>{});apply();}}};
}
