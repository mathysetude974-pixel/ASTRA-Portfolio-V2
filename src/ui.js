// Interface laid over the 3D scene: sheets, stages, prompt, hints, settings, touch stick.
const $=s=>document.querySelector(s);
export const STAGES=['Galaxie','Saturne','Jupiter','Mars','Lune','Terre','Jardin','Plage'];
export const HASH={'#a-propos':'about','#competences':'skills','#projets':'projects','#parcours':'experience','#contact':'contact'};
const text=(el,v)=>{if(el.textContent!==v)el.textContent=v;};
export function createUI(on){
 const root=document.documentElement,sheet=$('#contenu'),prompt=$('#prompt'),keys=$('#keys'),veil=$('#veil'),wait=$('#wait'),shore=$('#shore'),stick=$('#stick'),stages=$('#stages'),settings=$('#settings'),sound=$('#audio-toggle');
 const coarse=matchMedia('(pointer:coarse)').matches;let open=null,back=null;
 for(const s of ['#voyage','#contenu'])$(s).toggleAttribute('data-ready',true);
 sheet.inert=true;
 stages.replaceChildren(...STAGES.map((name,i)=>{const b=document.createElement('button');b.type='button';b.innerHTML=`<span>${name}</span>`;b.setAttribute('aria-label',name);b.addEventListener('click',()=>{b.blur();on.stage(i);});return b;}));
 const ui={get open(){return open;},coarse,
  show(id,focus=true){if(!open)back=document.activeElement;open=id;sheet.querySelectorAll('.page').forEach(p=>p.classList.toggle('active',p.id===id));sheet.inert=false;sheet.classList.add('open');root.classList.add('panel-open');sheet.scrollTop=0;document.querySelectorAll('#bar [data-open]').forEach(a=>a.dataset.open===id?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current'));if(focus)$('#t-'+id).focus({preventScroll:true});history.replaceState(null,'',Object.keys(HASH).find(h=>HASH[h]===id));},
  hide(){if(!open)return;open=null;sheet.classList.remove('open');sheet.inert=true;root.classList.remove('panel-open');document.querySelectorAll('#bar [aria-current]').forEach(a=>a.removeAttribute('aria-current'));history.replaceState(null,'',location.pathname+location.search);(back?.isConnected&&back!==document.body?back:$('#cosmos')).focus?.({preventScroll:true});back=null;on.closed();},
  prompt(poi){prompt.hidden=!poi;if(poi&&prompt.dataset.id!==poi.id){prompt.dataset.id=poi.id;prompt.innerHTML=(coarse?'':'<kbd>E</kbd>')+`<span>${poi.title}</span>`;prompt.setAttribute('aria-label','Ouvrir la fiche '+poi.title);}},
  keys(mode){const k=(mode||'')+coarse;if(keys.dataset.k===k)return;keys.dataset.k=k;keys.hidden=!mode;keys.classList.remove('fade');
   const rows=mode==='garden'?(coarse?[['Marcher','manette à gauche'],['Regarder','glisse le doigt']]:[['ZQSD','marcher (WASD, flèches)'],['Souris','regarder : glisse ou clique'],['Maj','courir']]):mode==='space'?[[coarse?'Glisse':'Molette',coarse?'vers le haut pour avancer':'avancer dans l’espace']]:[];
   keys.innerHTML=rows.map(([a,b])=>`<span><kbd>${a}</kbd> ${b}</span>`).join('');},
  fadeKeys(){keys.classList.add('fade');},
  wait(message){wait.hidden=!message;if(message)text(wait,message);},
  shore(v){shore.hidden=!v;},stick(v){stick.hidden=!(v&&coarse);},
  stage(i){[...stages.children].forEach((b,k)=>k===i?b.setAttribute('aria-current','step'):b.removeAttribute('aria-current'));},
  opening(v){root.classList.toggle('opening',v);},
  sound(muted){text(sound,muted?'Son coupé':'Son actif');sound.setAttribute('aria-pressed',String(muted));},
  // Runs `change` behind a short veil, so that no jump is ever visible.
  veil(change,warm=false){veil.classList.toggle('warm',warm);veil.classList.add('on');return new Promise(r=>setTimeout(()=>{change();requestAnimationFrame(()=>requestAnimationFrame(()=>{veil.classList.remove('on');r();}));},340));}};
 document.addEventListener('click',e=>{const a=e.target.closest?.('[data-open],[data-go]');if(!a)return;e.preventDefault();a.dataset.open?on.section(a.dataset.open):on.go(a.dataset.go);});
 $('.brand').addEventListener('click',e=>{e.preventDefault();on.restart();});
 $('#panel-close').addEventListener('click',()=>ui.hide());prompt.addEventListener('click',()=>on.section(prompt.dataset.id));sound.addEventListener('click',on.sound);
 // Settings
 const quality=$('#quality'),volume=$('#volume'),calm=$('#calm');
 $('#settings-open').addEventListener('click',()=>{document.exitPointerLock?.();const s=on.settings();quality.value=s.quality;volume.value=Math.round(s.volume*100);calm.checked=s.calm;ui.note(s.note);settings.showModal();});
 ui.note=v=>text($('#quality-note'),v);
 settings.addEventListener('click',e=>{if(e.target===settings)settings.close();});
 quality.addEventListener('change',()=>on.quality(quality.value));volume.addEventListener('input',()=>on.volume(volume.value/100));calm.addEventListener('change',()=>on.calm(calm.checked));
 // Touch stick: value in [-1,1] on both axes.
 const axis=ui.axis=[0,0],knob=stick.firstElementChild;let id=null;
 const drag=e=>{const r=stick.getBoundingClientRect(),x=(e.clientX-r.left-r.width/2)/(r.width/2),y=(e.clientY-r.top-r.height/2)/(r.height/2),l=Math.max(1,Math.hypot(x,y));axis[0]=x/l;axis[1]=-y/l;knob.style.transform=`translate(${axis[0]*37}px,${-axis[1]*37}px)`;};
 const drop=e=>{if(e.pointerId!==id)return;id=null;axis.fill(0);knob.style.transform='';};
 stick.addEventListener('pointerdown',e=>{id=e.pointerId;stick.setPointerCapture(id);drag(e);e.preventDefault();});stick.addEventListener('pointermove',e=>{if(e.pointerId===id)drag(e);});stick.addEventListener('pointerup',drop);stick.addEventListener('pointercancel',drop);
 return ui;}
