// The whole journey: space (journey 0 to 5), landing (5 to 6), walk in the garden, then the beach.
import {program} from './gl.js';
import {loadSpace} from './space.js';
import {createAtmosphere} from './atmosphere.js';
import {createBeach,beachCamera,beachAdvance,BEACH_LENGTH} from './beach.js';
import {LAND_SWITCH,landing} from './route6.js';
import {scrollStep} from './route.js';
import {createPlayer} from './garden/player.js';
import {START,GATE,POIS,poiAt} from './garden/layout.js';
import {preloadAudio} from './preload.js';
import {createSound} from './sound.js';
import {createUI,HASH} from './ui.js';
import {PROFILES,ORDER,guessProfile,gpuName,createScaler} from './quality.js';
const $=s=>document.querySelector(s),duration=14,clampJourney=x=>Math.max(0,Math.min(6,x));
const store={get(k,d){try{return localStorage.getItem('astra-'+k)??d;}catch{return d;}},set(k,v){try{localStorage.setItem('astra-'+k,v);}catch{}}};
export async function start(setMode){
 const canvas=$('#cosmos'),gl=canvas.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance'});if(!gl)throw Error('WebGL 2 indisponible');
 const compile=(v,f)=>program(gl,v,f),trigger=$('#start-orb'),player=createPlayer(),keys=new Set(),pointer=[0,0],mouse=[0,0];
 let calm=store.get('calm',String(matchMedia('(prefers-reduced-motion: reduce)').matches))==='true',volume=+store.get('volume',.8);
 const sound=createSound(volume,store.get('muet','')==='1'),introAudio=sound.intro;
 let choice=store.get('qualite','auto');if(!PROFILES[choice])choice='auto';
 const guess=()=>guessProfile(gpuName(gl),matchMedia('(pointer:coarse)').matches&&Math.min(screen.width,screen.height)<1100,navigator.hardwareConcurrency);
 let profileName=choice==='auto'?guess():choice;const profile=()=>PROFILES[profileName],scaler=createScaler();
 let ready=false,started=false,place='space',time=0,last=0,waiting=0,hover=0,hoverTarget=0,journey=0,goal=0,velocity=0,returning=false;
 let space=null,air=null,beach=null,garden=null,loadingGarden=0,takeoff=null,walked=0,entry=null,busy=false,after=null,touchY=null,hinted=0,lost=false;
 const showGate=()=>{trigger.hidden=started||!ready;ui.opening(!started);};
 const unlock=()=>{sound.unlock();},locked=()=>document.pointerLockElement===canvas,unlockPointer=()=>{if(locked())document.exitPointerLock?.();};
 function begin(){if(!ready||started)return;started=true;time=0;last=0;hoverTarget=0;showGate();introAudio.start();unlock();}
 const skipIntro=()=>{introAudio.stop();started=true;showGate();time=Math.max(time,duration+2);};
 const leaveGround=()=>{place='space';takeoff=null;returning=false;keys.clear();unlockPointer();};
 function restart(){sound.stop();leaveGround();ui.hide();started=false;waiting=time=goal=journey=velocity=hover=hoverTarget=0;hinted=0;showGate();}
 const enterGarden=(x=START.x,z=START.z,yaw=START.yaw,pitch)=>{place='garden';journey=goal=6;velocity=0;takeoff=null;returning=false;player.place(x,z,yaw,pitch);};
 // Any change of place that is not a continuous movement goes through the veil.
 function jump(change,warm){if(busy)return;busy=true;ui.veil(()=>{change();busy=false;},warm);}
 function goStage(i){if(!ready)return;unlock();skipIntro();ui.hide();
  if(i===7)return whenGarden(()=>jump(()=>{place='beach';walked=0;entry={side:0,yaw:0,pitch:0};journey=goal=6;},true));
  if(i===6)return place==='space'&&journey>4.5&&!calm?(returning=false,goal=6):whenGarden(()=>jump(()=>enterGarden()));
  after=null;if(place!=='space'||calm)jump(()=>{leaveGround();journey=goal=clampJourney(i);velocity=0;});else goal=clampJourney(i);}
 // The sheet opens at once; the walk to the matching place follows when the garden is there.
 function openSection(id,travel=true){if(place==='garden'&&poiAt(player.state.x,player.state.z)?.id===id)travel=false;player.stop();keys.clear();unlockPointer();ui.show(id);if(!travel)return;
  const p=POIS.find(q=>q.id===id);whenGarden(()=>jump(()=>{if(ready)skipIntro();enterGarden(...p.view,p.yaw);}));}
 function whenGarden(f){if(garden&&ready){after=null;f();}else after=f;}
 const ui=createUI({stage:goStage,section:openSection,restart,closed(){last=0;},sound:toggleSound,
  go(){jump(()=>enterGarden(GATE.x-Math.sin(GATE.yaw)*2.4,GATE.z+Math.cos(GATE.yaw)*2.4,GATE.yaw+Math.PI),true);},
  settings:()=>({quality:choice,volume,calm,note:note()}),
  quality(v){if(v==='leger')return setMode(v);choice=v;store.set('qualite',v);useProfile(v==='auto'?guess():v);},
  volume(v){volume=v;store.set('volume',v);sound.volume(v);},calm(v){calm=v;store.set('calm',v);}});
 const note=()=>`Profil utilisé : ${profile().label}${choice==='auto'?', choisi pour cet appareil':''}. Résolution de rendu : ${Math.round(scaler.scale*100)} %.`;
 function toggleSound(){const m=sound.toggle();ui.sound(m);store.set('muet',m?'1':'');}
 ui.sound(sound.muted);
 // ---- garden loading, also used when the profile changes
 let gardenJob=Promise.resolve();
 function loadGarden(){gardenJob=gardenJob.then(async()=>{const name=profileName,old=garden;garden=null;if(old)old.dispose();loadingGarden=0;const {loadGarden:load}=await import('./garden/garden.js');const g=await load(canvas,gl,PROFILES[name],p=>{if(loadingGarden>=0)loadingGarden=p*.98;},beach.textures,()=>!started||time>=duration);await beach.ready;
   if(name!==profileName){g.dispose();return;}garden=g;scaler.reset();if(after){const f=after;after=null;f();}}).catch(e=>{console.error(e);loadingGarden=-1;});return gardenJob;}
 function useProfile(name){if(name===profileName){ui.note(note());return;}profileName=name;beach?.setDetail(name==='faible'?0:1);if(ready)loadGarden();ui.note(note());}
 // ---- frame
 function resize(){const s=place==='space'&&journey<5.3?1:scaler.scale,d=Math.min(devicePixelRatio||1,profile().dpr)*s,w=Math.max(1,Math.round(canvas.clientWidth*d)),h=Math.max(1,Math.round(canvas.clientHeight*d));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}return [w,h,d];}
 function cameraNow(){if(place==='beach')return beachCamera(walked,entry,calm?[0,0]:[mouse[0]*.13,mouse[1]*.05]);if(place==='garden')return takeoff?blend(player.camera(calm),landing(1),takeoff.q):player.camera(calm);return landing(Math.max(0,journey-5));}
 function render(){const [w,h,dpr]=resize();gl.viewport(0,0,w,h);if(!started){space.waiting(w,h,waiting,hover,mouse);return null;}
  if(place==='beach'){const c=cameraNow();beach.draw(w,h,c,time);return c;}
  const descent=Math.max(0,journey-5);
  if(place==='garden'||descent>=LAND_SWITCH){const c=cameraNow();if(garden){garden.render(w,h,c,time,{player:place==='garden'?player.state:null});gl.viewport(0,0,w,h);}else{gl.clearColor(.29,.34,.44,1);gl.clear(gl.COLOR_BUFFER_BIT);}if(place==='space'&&descent<.95)air.draw(w,h,garden?descent:.48,time,c);return c;}
  space.draw(w,h,{t:time,journey,velocity,mouse,dpr});if(descent>0)air.draw(w,h,descent,time,landing(descent));return null;}
 function walk(dt){const s=player.state,free=!ui.open&&!busy&&!$('#settings').open,k=c=>free&&keys.has(c)?1:0;
  if(k('ArrowLeft'))player.look(-1.7*dt,0);if(k('ArrowRight'))player.look(1.7*dt,0);
  const e=player.update(dt,{forward:k('KeyW')+k('ArrowUp')-k('KeyS')-k('ArrowDown')+(free?ui.axis[1]:0),side:k('KeyD')-k('KeyA')+(free?ui.axis[0]:0),run:!!(k('ShiftLeft')||k('ShiftRight'))});
  if(e.step)sound.garden.step(e.step,player.speed>3.4);if(player.speed>.6&&hinted<6&&(hinted+=dt)>=4){hinted=9;ui.fadeKeys();}
  ui.prompt(free&&!takeoff?poiAt(s.x,s.z):null);
  if(e.gate){entry=player.gateOffset();walked=0;place='beach';keys.clear();unlockPointer();sound.garden.cross();}}
 function loop(now){if(!ready||lost)return;requestAnimationFrame(loop);const wall=last?Math.max(0,(now-last)/1000):0,dt=Math.min(wall,.1);last=now;
  if(!started){waiting+=calm?0:dt;hover+=(hoverTarget-hover)*(1-Math.exp(-dt*8));render();return;}
  const a=1-Math.exp(-dt*2.5);mouse[0]+=(pointer[0]-mouse[0])*a;mouse[1]+=(pointer[1]-mouse[1])*a;
  if(place==='space'){
   // Without the garden the descent waits inside the cloud bank.
   const target=goal>5.45&&!garden?Math.min(goal,5.47):goal;
   if(calm){if(journey!==target&&!busy)jump(()=>{journey=target;velocity=0;});}else{const s=scrollStep(journey/6,velocity/6,target/6,dt);journey=s[0]*6;velocity=s[1]*6;}
   if(garden&&goal>=5.995&&journey>=5.995)enterGarden();
  }else if(place==='garden'){if(takeoff){takeoff.t+=dt;takeoff.q=calm?1:Math.min(1,takeoff.t/.7);if(takeoff.q>=1){place='space';goal=takeoff.target;journey=6;velocity=0;takeoff=null;returning=true;}}else walk(dt);
  }else walked=beachAdvance(walked,calm?1e3:dt);
  if(time<duration){if(calm)time=duration+2;else if(!document.hidden)time=introAudio.sync(time,wall,duration);}else time+=dt;
  if(garden&&!garden.primed&&time>=duration){garden.primed=true;garden.render(320,180,landing(1),time);}
  const camera=render(),grounded=place==='garden'||(place==='space'&&garden&&journey>5.5),presence=place==='garden'?1:grounded?Math.min(1,(journey-5.5)/.42):0;
  sound.update({time,journey,goal,velocity,dt,walked:place==='beach'?walked:null,presence,camera});
  if(place!=='space'||journey>LAND_SWITCH+5){scaler.frame(wall*1000);if(scaler.stuck&&choice==='auto'&&profileName!=='faible'){scaler.reset();useProfile(ORDER[ORDER.indexOf(profileName)-1]);}}
  interfaceNow();}
 function interfaceNow(){const quiet=!!ui.open||busy;if(place!=='garden')ui.prompt(null);ui.stage(place==='beach'?7:place==='garden'?6:journey>5.5?6:Math.round(journey));ui.stick(place==='garden'&&!quiet);ui.shore(place==='beach'&&walked>BEACH_LENGTH-.6);
  ui.keys(quiet?null:place==='garden'?'garden':place==='space'&&time>=duration&&journey<.06&&goal<.06?'space':null);if(place==='garden'&&hinted>=9)ui.fadeKeys();
  const wait=!garden&&(after||(place==='space'&&goal>5.45&&journey>5.3)||place==='garden');ui.wait(!wait?'':loadingGarden<0?'Le jardin n’a pas pu être chargé. Les fiches restent accessibles par le menu.':`Le jardin s’ouvre… ${Math.round(loadingGarden*100)} %`);}
 // ---- input
 const move=d=>{if(started&&time>=duration&&place==='space')goal=clampJourney(goal+d);};
 trigger.addEventListener('click',begin);for(const [n,v] of [['pointerenter',1],['pointerleave',0],['focus',1],['blur',0]])trigger.addEventListener(n,()=>hoverTarget=v);
 addEventListener('wheel',e=>{if(e.target.closest?.('.content,dialog,#bar'))return;if(!started||busy)return;const d=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?800:1);
  if(ui.open)return;if(place==='space')return move((returning?-1:1)*d/850);
  if(place==='beach'){if(d>0&&walked>=BEACH_LENGTH-.6)ui.returnShore();return;}
  if(takeoff){takeoff.target=clampJourney(takeoff.target-d/850);return;}
  // Wheel up walks on, wheel down steps back; from the entrance it leads back to space.
  if(d>0&&Math.hypot(player.state.x-START.x,player.state.z-START.z)<1.1)return takeOff(Math.min(5.98,6-d/850));player.glide(-d*.0085);},{passive:true});
 ui.returnShore=()=>document.querySelector('[data-go]').click();
 function takeOff(target){keys.clear();unlockPointer();takeoff={t:0,q:0,target};}
 canvas.addEventListener('pointermove',e=>{if(place==='garden'&&!ui.open&&(locked()||drag)){const k=e.pointerType==='touch'?.0052:locked()?.0023:-.0034;if(drag)drag.d+=Math.abs(e.movementX)+Math.abs(e.movementY);player.look(e.movementX*(e.pointerType==='touch'?-k:k),e.movementY*(e.pointerType==='touch'?k:-k));}if(!calm&&e.pointerType!=='touch'){pointer[0]=e.clientX/innerWidth*2-1;pointer[1]=1-e.clientY/innerHeight*2;}});
 let drag=null;canvas.addEventListener('pointerdown',e=>{if(ui.open){ui.hide();return;}if(e.isPrimary&&place==='garden'&&!locked()){drag={d:0,type:e.pointerType};canvas.setPointerCapture(e.pointerId);}});
 canvas.addEventListener('pointerup',()=>{if(drag&&drag.d<5&&drag.type==='mouse'&&place==='garden')canvas.requestPointerLock?.()?.catch?.(()=>{});drag=null;});canvas.addEventListener('pointercancel',()=>drag=null);
 document.addEventListener('pointerout',e=>{if(!e.relatedTarget)pointer.fill(0);});
 canvas.addEventListener('touchstart',e=>{touchY=place==='space'?e.touches[0].clientY:null;},{passive:true});canvas.addEventListener('touchmove',e=>{if(touchY===null||place!=='space')return;const y=e.touches[0].clientY;move((returning?-1:1)*(touchY-y)/420);touchY=y;},{passive:true});canvas.addEventListener('touchend',()=>touchY=null);
 addEventListener('blur',()=>keys.clear());document.addEventListener('visibilitychange',()=>{last=0;keys.clear();sound.visibility(document.hidden);if(started&&time<duration){if(document.hidden)introAudio.pause();else introAudio.resume(time);}});
 addEventListener('keyup',e=>keys.delete(e.code));
 addEventListener('keydown',e=>{if($('#settings').open||e.ctrlKey||e.metaKey||e.altKey)return;if(e.key==='Escape'&&ui.open){e.preventDefault();ui.hide();return;}if(e.target.closest?.('input,textarea,select'))return;const k=e.key.toLowerCase(),control=e.target.closest?.('button,a');
  if(k==='u'&&!e.repeat)return toggleSound();if(ui.open||!ready)return;
  if(place==='garden'&&!takeoff){if(/^(Key[WASD]|Arrow|Shift)/.test(e.code)){keys.add(e.code);if(e.code.startsWith('Arrow'))e.preventDefault();return;}if(e.code==='KeyE'&&!e.repeat){const p=poiAt(player.state.x,player.state.z);if(p){e.preventDefault();openSection(p.id,false);}return;}}
  if(e.repeat&&!k.startsWith('arrow'))return;const stage={p:1,j:2,m:3,l:4,t:5,f:6}[k];
  if(k==='r')return restart();if(stage)return goStage(stage);if(k==='s'&&place==='space')return goStage(0);
  if(place==='space'&&started){const d=['arrowdown','pagedown'].includes(k)||(k===' '&&!control)?.22:['arrowup','pageup'].includes(k)?-.22:0;if(d){e.preventDefault();move(d);}}
  if(place==='beach'&&['s','arrowdown'].includes(k))ui.returnShore();});
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;const p=$('#error');p.hidden=false;p.textContent='L’affichage 3D a été interrompu par la carte graphique. Le voyage va reprendre.';});canvas.addEventListener('webglcontextrestored',()=>location.reload());
 // ---- loading
 let shown=0;const progress=v=>{shown=Math.max(shown,Math.min(100,Math.floor(v*100)));$('#percent').textContent=shown+'%';$('#loading-bar').style.width=shown+'%';};
 const wanted=HASH[location.hash];if(wanted)openSection(wanted);else if(location.hash==='#jardin'||location.hash==='#plage')after=()=>goStage(location.hash==='#plage'?7:6);
 const audio=preloadAudio().catch(e=>console.warn(e.message));
 [space,beach]=await Promise.all([loadSpace(gl,compile,ASTRA_IMAGES,v=>progress(v*.94)),createBeach(gl,profileName==='faible'?0:1),introAudio.preload().catch(()=>{})]);
 air=createAtmosphere(gl,compile);progress(1);ready=true;showGate();if(wanted)skipIntro();render();$('#loading').hidden=true;requestAnimationFrame(loop);
 // The heavy garden is prepared while the visitor watches the opening.
 loadGarden();if(import.meta.env?.DEV||location.search==='?mesure')window.astra={draw:render,player,sound,scaler,audio,go:goStage,open:openSection,get s(){return {place,journey,goal,time,walked,garden:!!garden,loadingGarden,profileName,scale:scaler.scale,started,busy,takeoff};},get garden(){return garden;},calm:v=>calm=v,skip:skipIntro,set(j){journey=goal=j;velocity=0;}};
}
const mix=(a,b,q)=>a.map((v,i)=>v+(b[i]-v)*q),unit=v=>{const n=Math.hypot(...v);return v.map(x=>x/n);};
function blend(a,b,t){const q=t*t*(3-2*t),f=unit(mix(a.forward,b.forward,q)),r=unit([-f[2],0,f[0]]);return {eye:mix(a.eye,b.eye,q),forward:f,right:r,up:[r[1]*f[2]-r[2]*f[1],r[2]*f[0]-r[0]*f[2],r[0]*f[1]-r[1]*f[0]]};}
