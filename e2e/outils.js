import {test as base,expect} from '@playwright/test';
export {expect};
// Every page fails its test on a script error, a console error or a missing file. No test ever reaches FormSubmit.
export const test=base.extend({page:async({page},use)=>{const bad=[];page.on('pageerror',e=>bad.push('script : '+e.message));page.on('console',m=>{if(m.type()==='error'&&!page.tolerate?.test(m.text()+m.location().url))bad.push('console : '+m.text());});page.on('response',r=>{if(r.status()>=400&&!page.tolerate?.test(r.url()))bad.push(r.status()+' '+r.url());});
 page.sent=[];await page.route('https://formsubmit.co/**',r=>{page.sent.push(r.request().postDataJSON());return r.fulfill({json:page.reply||{success:'true'}});});await page.route(u=>!['127.0.0.1','formsubmit.co'].includes(u.hostname)&&u.protocol.startsWith('http'),r=>{bad.push('requête extérieure : '+r.request().url());return r.abort();});
 await use(page);expect(bad).toEqual([]);}});
export const state=page=>page.evaluate(()=>({...astra.s,...Object.fromEntries(['x','z','yaw','pitch'].map(k=>[k,astra.player.state[k]]))}));
export const until=(page,js,timeout=45000)=>page.waitForFunction(`!!(${js})`,null,{timeout});
export async function open(page,{quality='moyen',path='/?mesure',garden=true}={}){await page.addInitScript(q=>{if(!localStorage.getItem('astra-qualite'))localStorage.setItem('astra-qualite',q);},quality);await page.goto(path);await until(page,'window.astra&&document.querySelector("#loading").hidden');if(garden){await page.evaluate('astra.skip()');await until(page,'astra.garden');}}
export async function land(page){await page.evaluate('astra.go(6)');await until(page,'astra.s.place==="garden"&&!astra.s.busy');await page.waitForTimeout(450);}
