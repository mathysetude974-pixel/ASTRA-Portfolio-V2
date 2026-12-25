// Shared by the tests: 3D lettering decoded as floats, camera projection, fake audio context.
import {readFileSync} from 'node:fs';
const url=f=>new URL('../public/type/'+f,import.meta.url),head=JSON.parse(readFileSync(url('type.json'))),bin=readFileSync(url('type.bin'));
export const sets=head.sets;
// Positions in units of the line's own scale, as the vertex shader sees them.
export function letters(set,key){const m=head.sets[set][key],out=[];for(let i=0;i<m.n;i++){const o=m.v+i*12;out.push([0,2,4].map(k=>bin.readInt16LE(o+k)/32767*head.unit).concat([8,9,10].map(k=>bin.readInt8(o+k)/127)));}return out;}
// Side faces exist (their normals lean slightly forward where the bevel starts).
export const extruded=v=>v.some(p=>p[2]<-.01)&&v.some(p=>Math.abs(p[5])<.4);
export const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
export function fakeAudio(){const log={sources:[],gains:[],contexts:0,panners:[]},param=(v=0)=>({value:v,setTargetAtTime(x){this.value=x;},setValueAtTime(x){this.value=x;},cancelScheduledValues(){}}),node=o=>({connect(){},disconnect(){},...o});
 const ctx={currentTime:1,destination:{},listener:Object.fromEntries(['positionX','positionY','positionZ','forwardX','forwardY','forwardZ','upX','upY','upZ'].map(k=>[k,param()])),createGain(){const g=node({gain:param()});log.gains.push(g);return g;},createPanner(){const p=node({positionX:param(),positionY:param(),positionZ:param()});log.panners.push(p);return p;},createBufferSource(){const s=node({playbackRate:param(1),start(){this.started=true;log.sources.push(this);},stop(){this.stopped=true;}});return s;},decodeAudioData:async b=>b,resume:async()=>{},suspend:async()=>{}};
 return {log,ctx,makeContext:()=>{log.contexts++;return ctx;}};}
export const settle=()=>new Promise(r=>setTimeout(r,5));
