import test from 'node:test';
import assert from 'node:assert/strict';
import {createIntroAudio} from '../src/introAudio.js';
import {stat} from 'node:fs/promises';
test('one original cue, gesture start, reset, mute, tab pause/resume', async()=>{
 const events=[];const media={currentTime:5,load(){events.push('load')},play(){events.push('play');return Promise.resolve()},pause(){events.push('pause')}};
 const a=createIntroAudio(()=>media);assert.deepEqual(events,['load']);assert.equal(media.loop,false);assert.equal(media.volume,.70);a.start();assert.deepEqual(events,['load','pause','play']);assert.equal(media.currentTime,0);a.toggle();assert.equal(media.muted,true);a.pause();a.resume(6);assert.equal(media.currentTime,6);a.stop();assert.equal(media.currentTime,0);const n=events.length;a.resume(14);assert.equal(events.length,n);a.start();assert.equal(events.at(-1),'play');assert.ok((await stat(new URL('../public/audio/big-bang.mp3',import.meta.url))).size>100000);
});
test('missing audio support never prevents visual startup',()=>{const a=createIntroAudio(()=>{throw Error('unavailable')});a.start();a.stop();a.toggle();a.pause();a.resume(2);});

test('audio clock follows playback despite slow frames, including mute and end',()=>{
 const media={readyState:4,paused:true,currentTime:0,play(){this.paused=false;return Promise.resolve()},pause(){this.paused=true}};
 const a=createIntroAudio(()=>media);a.start();media.currentTime=6.5;assert.equal(a.sync(2,.1),6.5);a.toggle();media.currentTime=13.8;assert.equal(a.sync(6.5,.1),13.8);media.ended=true;assert.equal(a.sync(13.8,.1),14);a.stop();
});
test('fallback uses uncapped elapsed time and never blocks on absent audio',()=>{
 const a=createIntroAudio(()=>{throw Error('unavailable')});a.start();assert.equal(a.sync(2,1.2),3.2);assert.equal(a.sync(13,3),14);
});
test('buffering preserves sync and stalled initial playback fails open',()=>{
 const media={readyState:0,paused:true,currentTime:0,play(){return Promise.resolve()},pause(){this.paused=true}};const a=createIntroAudio(()=>media);a.start();assert.equal(a.sync(0,.5),0);assert.equal(a.sync(0,1),1.5);assert.equal(a.sync(1.5,.5),2);
});
