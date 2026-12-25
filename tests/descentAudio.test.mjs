import test from 'node:test';import assert from 'node:assert/strict';
import {descentMix,createDescentAudio} from '../src/descentAudio.js';import {fakeAudio,settle} from './aide.mjs';
test('descent builds in the cloud bank, fades on landing and responds to movement in both directions',()=>{
 const silent={rush:0,harmonic:0,rate:1};for(const j of [0,4,5,6])assert.deepEqual(descentMix(20,j,.3),silent);assert.deepEqual(descentMix(12,5.5,.3),silent);
 const peak=descentMix(20,5.48,.3);assert.ok(peak.rush>.7);assert.ok(peak.rush>descentMix(20,5.1,.3).rush);assert.ok(peak.rush>descentMix(20,5.9,.3).rush);assert.equal(descentMix(20,5.48,0).rush,0);assert.deepEqual(peak,descentMix(20,5.48,-.3));
 // The garden's own ambience takes over from 5.5 (main.js): no silent gap in between.
 for(let p=.15;p<1;p+=.01){const m=descentMix(20,5+p,.2);assert.ok(m.rush+m.harmonic+Math.min(1,Math.max(0,(p-.5)/.42))>.1);}
});
test('two stems, volume, mute and reset operate',async()=>{const {log,makeContext}=fakeAudio(),names=[],a=createDescentAudio({makeContext,load:async n=>{names.push(n);return {n};}});a.unlock();await settle();assert.deepEqual(new Set(names),new Set(['descent-rush','descent-harmonic']));a.update(20,5.48,.3);assert.ok(log.gains[0].gain.value>.7&&log.gains[1].gain.value>.3);assert.ok(log.sources.every(s=>s.loop&&s.started));a.setMuted(true);assert.ok(log.gains.every(g=>g.gain.value===0));a.setMuted(false);a.update(20,6,0);assert.ok(log.gains.every(g=>g.gain.value===0));a.stop();assert.ok(log.sources.every(s=>s.stopped));});
