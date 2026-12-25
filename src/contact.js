export const CONTACT_EMAIL='mathysroger974@gmail.com';
export const CONTACT_ENDPOINT='https://formsubmit.co/ajax/'+CONTACT_EMAIL;
export async function sendContact(data,fetcher=fetch){
 const name=String(data.name||'').trim(),email=String(data.email||'').trim(),message=String(data.message||'').trim();
 if(!name||name.length>100||!/^\S+@\S+\.\S+$/.test(email)||email.length>254||!message||message.length>3000)throw Error('Vérifie les champs du formulaire.');
 if(data._honey)throw Error('Envoi refusé.');
 const response=await fetcher(CONTACT_ENDPOINT,{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({name,email,message,_subject:'Nouveau message depuis ASTRA',_template:'table',_honey:''})});
 const result=await response.json();
 if(!response.ok||!(result.success===true||result.success==='true'))throw Error('Envoi non confirmé. Réessaie ou écris directement à l’adresse ci-dessus.');
 return result;
}
