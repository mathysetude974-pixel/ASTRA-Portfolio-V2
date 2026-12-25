// Entry point: the page works on its own; the 3D journey is added on top when the browser allows it.
import {sendContact} from './contact.js';
const $=s=>document.querySelector(s),root=document.documentElement;
const form=$('#contact-form'),status=$('#contact-status'),submit=$('#contact-submit');let sending=false;
const say=(text,type='')=>{status.textContent=text;status.classList.toggle('is-error',type==='error');status.classList.toggle('is-success',type==='success');};
form.addEventListener('submit',async e=>{e.preventDefault();if(sending)return;
 const fields=[...form.querySelectorAll('[required]')],wrong=fields.filter(f=>!f.checkValidity()||!f.value.trim());fields.forEach(f=>f.setAttribute('aria-invalid',String(wrong.includes(f))));
 if(wrong.length){const f=wrong[0];say(f.type==='email'&&f.value?'L’adresse e-mail semble incomplète.':'Il manque : '+wrong.map(w=>({name:'le nom',email:'l’e-mail',message:'le message'})[w.name]).join(', ')+'.','error');f.focus();return;}
 sending=submit.disabled=true;say('Envoi en cours…');
 try{await sendContact(Object.fromEntries(new FormData(form)));form.reset();say('Message envoyé. Merci !','success');}
 catch(error){say(error instanceof TypeError?'Connexion impossible. Réessaie ou écris directement à l’adresse ci-dessus.':error.message||'Envoi impossible. Réessaie.','error');}
 finally{sending=submit.disabled=false;}});
export function setMode(value){try{if(value==='leger')localStorage.setItem('astra-qualite','leger');else if(localStorage.getItem('astra-qualite')==='leger')localStorage.removeItem('astra-qualite');}catch{}history.replaceState(null,'',value==='leger'?'#leger':location.pathname+location.search);location.reload();}
$('#enter-3d').addEventListener('click',()=>setMode('auto'));
$('#mode-toggle').addEventListener('click',()=>setMode('leger'));
// The plain page stays usable whatever happens to the 3D scene.
export function fallback(message){root.classList.remove('immersive','opening');const p=$('#error');if(message){p.hidden=false;p.textContent=message;document.body.append(p);p.style.position='fixed';}$('#contenu').classList.remove('open');}
if(root.classList.contains('immersive')){
 const reason='Le voyage en 3D n’est pas disponible ici. Tout le contenu du portfolio est sur cette page.';
 import('./main.js').then(m=>m.start(setMode)).catch(e=>{console.error(e);fallback(reason);});
}
