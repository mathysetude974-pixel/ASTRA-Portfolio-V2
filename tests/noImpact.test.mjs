import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,access} from 'node:fs/promises';
test('no impact overlay, animation, or preload; original click starts audio directly',async()=>{
 for(const path of ['index.html','src/main.js','src/preload.js','src/style.css']){
 const s=await readFile(new URL('../'+path,import.meta.url),'utf8');assert.doesNotMatch(s,/impact-frame|impactAt|updateImpact|launchImpact|createImpact|preloadImpact/);}
 const main=await readFile(new URL('../src/main.js',import.meta.url),'utf8');assert.match(main,/function begin\(\).*showGate\(\);introAudio.start\(\)/);
 await assert.rejects(access(new URL('../public/impact',import.meta.url)));
});
