// Painted boards of the garden: gallery panels and lantern-path plaques. Their words are read from the page itself (index.html).
import * as THREE from 'three';
import {GALLERY,SIGNS,TORII,heightAt} from './layout.js';
const read=(list,...parts)=>[...document.querySelectorAll(list)].map(e=>parts.map(p=>e.querySelector(p)?.textContent||''));
const SERIF='"Shippori Mincho"',SANS='"Inter Variable"',INK='#1d1a17',GOLD='#d9b36a',PAPER='#e9dfca';
const canvas=(w,h)=>{const c=typeof OffscreenCanvas==='undefined'?Object.assign(document.createElement('canvas'),{width:w,height:h}):new OffscreenCanvas(w,h);return [c,c.getContext('2d')];};
const spaced=(g,text,x,y,gap)=>{const w=[...text].reduce((s,c)=>s+g.measureText(c).width+gap,-gap);let p=x-w/2;const a=g.textAlign;g.textAlign='left';for(const c of text){g.fillText(c,p,y);p+=g.measureText(c).width+gap;}g.textAlign=a;};
// One restrained motif per project: an emblem, never a fake screenshot.
const MOTIFS={
 cartes(g){g.translate(512,300);for(let i=0;i<5;i++){g.save();g.rotate((i-2)*.21);g.translate(0,-30);const f=g.createLinearGradient(-90,-140,90,140);f.addColorStop(0,['#b3372a','#c96f3b','#d9a44a','#8d3b3a','#3d4c6d'][i]);f.addColorStop(1,'#221a20');g.fillStyle=f;g.strokeStyle=GOLD;g.lineWidth=4;g.beginPath();g.roundRect(-92,-150,184,268,14);g.fill();g.stroke();g.lineWidth=2;g.beginPath();g.arc(0,-20,46,0,7);g.arc(0,-20,30,0,7);g.stroke();g.restore();}},
 colonnes(g){g.translate(512,330);g.strokeStyle=g.fillStyle='#d8cfbd';g.lineWidth=5;for(let i=-2;i<=2;i++){const x=i*92;g.fillRect(x-20,-128,40,8);for(let k=-1;k<=1;k++)g.fillRect(x+k*10-3,-116,6,190);g.fillRect(x-24,80,48,8);}g.fillRect(-250,-150,500,12);g.beginPath();g.moveTo(-262,-160);g.lineTo(0,-250);g.lineTo(262,-160);g.closePath();g.stroke();g.fillRect(-262,96,524,12);g.fillStyle=GOLD;g.beginPath();g.arc(0,-192,15,0,7);g.fill();},
 ondes(g){g.translate(512,320);for(let i=1;i<8;i++){g.strokeStyle=`rgba(217,179,106,${1-i*.11})`;g.lineWidth=7-i*.6;g.beginPath();g.arc(0,60,34*i,-Math.PI*.86,-Math.PI*.14);g.stroke();}g.strokeStyle='#e9dfca';g.lineWidth=6;g.beginPath();g.moveTo(-330,120);g.bezierCurveTo(-170,10,-150,210,0,110);g.bezierCurveTo(140,20,170,200,330,90);g.stroke();g.fillStyle='#b3372a';g.beginPath();g.arc(0,60,16,0,7);g.fill();},
 volume(g){g.translate(512,290);g.strokeStyle='#cfd8e4';g.lineWidth=2.4;for(let i=1;i<9;i++){const a=i/9*Math.PI,r=170*Math.sin(a),y=-170*Math.cos(a);g.globalAlpha=.75;g.beginPath();g.ellipse(0,y,r,r*.30,0,0,7);g.stroke();}for(let i=0;i<9;i++){g.beginPath();g.ellipse(0,0,170*Math.abs(Math.cos(i/9*Math.PI)),170,0,0,7);g.stroke();}g.globalAlpha=1;for(let i=0;i<7;i++){g.fillStyle=`rgba(217,179,106,${.95-i*.13})`;const a=-.7-i*.23;g.beginPath();g.arc(Math.cos(a)*245,Math.sin(a)*150,19-i*2.2,0,7);g.fill();}}};
const LOOK=[['cartes','#231319','#3b1d1f'],['colonnes','#141c24','#25313a'],['ondes','#10201d','#1f3a33'],['volume','#141426','#2a2748']];
function panel([title,meta],i){const [c,g]=canvas(1024,736),[motif,a,b]=LOOK[i];const f=g.createRadialGradient(512,300,40,512,330,720);f.addColorStop(0,b);f.addColorStop(1,a);g.fillStyle=f;g.fillRect(0,0,1024,736);
 g.save();MOTIFS[motif](g);g.restore();const s=g.createLinearGradient(0,430,0,736);s.addColorStop(0,'rgba(0,0,0,0)');s.addColorStop(1,'rgba(0,0,0,.72)');g.fillStyle=s;g.fillRect(0,400,1024,336);
 g.textAlign='center';g.textBaseline='middle';g.fillStyle='#fff6e2';g.font=`600 74px ${SERIF}`;g.fillText(title,512,590);g.fillStyle=GOLD;g.font=`500 28px ${SANS}`;spaced(g,meta.toUpperCase(),512,662,3.2);
 g.strokeStyle='rgba(217,179,106,.65)';g.lineWidth=3;g.strokeRect(26,26,972,684);return c;}
function plaque(lines){const [c,g]=canvas(1024,538);g.fillStyle='#2b2119';g.fillRect(0,0,1024,538);for(let i=0;i<260;i++){g.fillStyle=`rgba(${i%2?0:120},${i%2?0:80},${i%2?0:45},${.02+.05*((i*37)%10)/10})`;g.fillRect(0,(i*53)%538,1024,1+(i%4));}
 g.textAlign='center';g.textBaseline='middle';const [small,big,sub]=lines;g.fillStyle=GOLD;g.font=`600 50px ${SANS}`;spaced(g,small,512,120,7);g.fillStyle=PAPER;let size=104;do g.font=`600 ${size}px ${SERIF}`;while(g.measureText(big).width>900&&(size-=4)>40);g.fillText(big,512,268);if(sub){g.fillStyle='#cdbfa4';g.font=`500 45px ${SANS}`;g.fillText(sub,512,408);}return c;}
// Lacquered plaque of the torii: the name of the place, in gold.
function emblem(){const [c,g]=canvas(512,576);g.fillStyle='#14110f';g.fillRect(0,0,512,576);g.strokeStyle=g.fillStyle=GOLD;g.lineWidth=5;g.beginPath();g.arc(256,196,92,-1.2,4.55);g.stroke();g.beginPath();g.arc(256,196,15,0,7);g.fill();g.textAlign='center';g.textBaseline='middle';g.font=`600 118px ${SERIF}`;spaced(g,'ASTRA',256,404,12);g.fillRect(196,492,120,4);return c;}
const board=(image,w,h,anisotropy)=>{const t=new THREE.CanvasTexture(image);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=anisotropy;const g=new THREE.PlaneGeometry(w,h);g.setAttribute('aData',new THREE.BufferAttribute(new Uint8Array(g.getAttribute('position').count*4).fill(255),4,true));
 // Slight self-light: the boards stay readable in the shade of their roof.
 const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({map:t,roughness:.62,emissiveMap:t,emissive:new THREE.Color(.30,.27,.22)}));m.receiveShadow=true;return m;};
export async function createSigns(anisotropy){
 await Promise.all([`600 40px ${SERIF}`,`500 30px ${SANS}`].map(f=>document.fonts.load(f,'Aé').catch(()=>{})));
 const group=new THREE.Group(),c=Math.cos(GALLERY.yaw),s=Math.sin(GALLERY.yaw);
 read('#projects article','h3','.meta').slice(0,4).forEach((p,i)=>{const u=3.375-i*2.25,v=-.098,m=board(panel(p,i),1.70,1.70*736/1024,anisotropy);m.position.set(GALLERY.x+u*c-v*s,1.48,GALLERY.z+u*s+v*c);m.rotation.y=Math.PI-GALLERY.yaw;group.add(m);});
 const texts={accueil:['BIENVENUE','Jardin d’ASTRA','Le voyage continue à pied.'],...Object.fromEntries(read('#experience li','.date','h3','p').map((e,i)=>['e'+i,e]))};
 for(const o of SIGNS){if(!texts[o.id])continue;const m=board(plaque(texts[o.id]),.78,.41,anisotropy),d=.0805;m.position.set(o.x-Math.sin(o.yaw)*d,heightAt(o.x,o.z)+.96,o.z+Math.cos(o.yaw)*d);m.rotation.y=-o.yaw;group.add(m);}
 const m=board(emblem(),.49,.551,anisotropy);m.position.set(TORII.x,heightAt(TORII.x,TORII.z)+3.70,TORII.z+.159);group.add(m);
 return group;}
