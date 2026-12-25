import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
test('minimal loading has exactly the bar and percentage, centered without offset',async()=>{
 const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
 const css=await readFile(new URL('../src/style.css',import.meta.url),'utf8');
 assert.match(html,/<div id="loading" role="status" aria-label="Chargement"><div class="loading-center"><div class="loading-rule" aria-hidden="true"><span id="loading-bar"><\/span><\/div><span id="percent">0%<\/span><\/div><\/div>/);
 assert.doesNotMatch(html,/loading-brand|loading-stage|class="seed"/);
 assert.match(css,/#loading\{z-index:12;background:#050608;display:grid;place-items:center\}/);
 assert.match(css,/\.loading-center\{[^}]*justify-items:center/);
 assert.doesNotMatch(css,/loading-brand|seedPulse/);assert.doesNotMatch(css.match(/^\.loading-center.*$/m)[0],/translate/);
});
