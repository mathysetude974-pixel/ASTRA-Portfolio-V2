import test from 'node:test';import assert from 'node:assert/strict';
import {innerPlanetGain,innerTravelMix,createInnerPlanetAudio} from '../src/innerPlanetAudio.js';
import {stat} from 'node:fs/promises';
test('all three travel rails have audible acceleration, reverse symmetry and silence at stops',()=>{
 for(let stage=2;stage<=4;stage++){for(const p of [.15,.3,.5,.75,.9]){const a=innerTravelMix(20,stage+p,.2);assert.ok(a.rush>.15);assert.ok(a.harmonic>0);assert.deepEqual(a,innerTravelMix(20,stage+p,-.2));assert.equal(innerTravelMix(20,stage+p,0).rush,0);}assert.equal(innerTravelMix(20,stage,.2).rush,0);}
 assert.equal(innerTravelMix(20,5.4,.3).rush,0);assert.equal(innerTravelMix(10,3.5,.3).rush,0);
});
test('all three scores fade in and out with no gap at approaching stops',()=>{
 for(let s=3;s<=5;s++){assert.equal(innerPlanetGain(20,s,s),.63);assert.equal(innerPlanetGain(20,s-.3,s),0);assert.ok(innerPlanetGain(20,s-.15,s)>0);assert.ok(innerPlanetGain(20,s+.2,s)>0);assert.equal(innerPlanetGain(20,s+.5,s),0);for(let j=s-.20;j<s;j+=.005){assert.ok(innerPlanetGain(20,j,s)+innerTravelMix(20,j,.2).harmonic>.1);}}
});
test('shared Web Audio context, five files loaded, loop playback, controls and reset',async()=>{
 let contexts=0;const requests=[],gains=[],sources=[];const ctx={currentTime:1,createGain(){const g={gain:{value:0,setTargetAtTime(v){this.value=v},setValueAtTime(v){this.value=v},cancelScheduledValues(){}},connect(){}};gains.push(g.gain);return g;},createBufferSource(){const s={playbackRate:{setTargetAtTime(){}},start(){this.started=true},stop(){this.stopped=true},connect(){},disconnect(){}};sources.push(s);return s;},decodeAudioData:async b=>b,resume:async()=>{},suspend:async()=>{}};
 const a=createInnerPlanetAudio({makeContext:()=>{contexts++;return ctx},load:async name=>{requests.push(name);return {name}}});a.unlock();await new Promise(r=>setImmediate(r));assert.equal(contexts,1);assert.equal(requests.length,5);assert.deepEqual(new Set(requests),new Set(['travel-rush','travel-harmonic','mars-ambience','moon-ambience','earth-ambience']));
 for(let i=0;i<3;i++){a.update(20,2.5+i,.2);assert.ok(gains[0].value>0);a.update(20,3+i,0);assert.equal(gains[0].value,0);assert.ok(gains[i+2].value>.5);}
 assert.equal(sources.length,5);assert.ok(sources.every(s=>s.loop&&s.started));a.setMuted(true);assert.ok(gains.every(g=>g.value===0));a.setMuted(false);assert.ok(gains[4].value>.5);a.visibility(true);a.visibility(false);a.stop();assert.ok(sources.every(s=>s.stopped));assert.ok(gains.every(g=>g.value===0));
});
test('three distinct score assets exist',async()=>{for(const name of ['mars','moon','earth'])assert.ok((await stat(new URL('../public/audio/'+name+'-ambience.ogg',import.meta.url))).size>100000);});
