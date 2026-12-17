import {URL_BASE,PUBLIC_KEY,PACKAGE} from './release-config.js';
const $=id=>document.getElementById(id), enc=new TextEncoder();
const fragment=new URLSearchParams(location.hash.slice(1)), q=new URLSearchParams(location.search);
const state=fragment.get('state')||'', pk=fragment.get('pk')||'';
const ticket=/^[A-Za-z0-9_-]{43}$/.test(state)&&/^[A-Za-z0-9_-]{300,500}$/.test(pk);
let recovery=fragment.get('type')==='recovery'?fragment.get('access_token'):null;
let mode='login';
const redirect='https://ovenws.com/auth/';
history.replaceState(null,'',location.pathname);
const b64=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const unb64=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/').padEnd(Math.ceil(s.length/4)*4,'=')),c=>c.charCodeAt(0));
function note(s){$('status').textContent=s}
function show(m){
 mode=['login','register','recover','reset'].includes(m)?m:'login';
 const reg=mode==='register', rec=mode==='recover', reset=mode==='reset';
 $('heading').textContent=({login:'Iniciar sesión',register:'Crear cuenta',recover:'Recuperar contraseña',reset:'Nueva contraseña'})[mode];
 $('intro').textContent=reset?'Elige una nueva contraseña.':rec?'Te enviaremos un enlace por correo.':reg?'Guarda tu biblioteca en cualquier dispositivo.':'Accede a tu biblioteca.';
 $('submit').textContent=({login:'Iniciar sesión',register:'Crear cuenta',recover:'Enviar enlace',reset:'Guardar contraseña'})[mode];
 for(const [row,input,on] of [['nickRow','nick',reg],['emailRow','email',!reset],['passRow','password',!rec],['confirmRow','confirm',reg||reset]]){$(row).hidden=!on;$(input).disabled=!on;$(input).required=on;}
 $('password').autocomplete=reg||reset?'new-password':'current-password';
 $('nav').hidden=reset; $('form').hidden=false; note('');
}
async function request(path,body,token,method='POST'){
 const response=await fetch(URL_BASE+'/auth/v1/'+path,{method,headers:{apikey:PUBLIC_KEY,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(body),redirect:'error',cache:'no-store'});
 const data=await response.json().catch(()=>({}));if(!response.ok)throw Error(response.status===429?'Demasiados intentos. Espera antes de volver a intentarlo.':'No se pudo completar la solicitud. Revisa los datos o vuelve a intentarlo.');return data;
}
async function handoff(session){
 if(!ticket){note('Cuenta lista. Abre OVEN, entra a Mi cuenta e inicia sesión desde allí.');$('form').hidden=true;$('nav').hidden=true;return}
 const publicKey=await crypto.subtle.importKey('spki',unb64(pk),{name:'RSA-OAEP',hash:'SHA-256'},false,['encrypt']);
 const secret=crypto.getRandomValues(new Uint8Array(32)), iv=crypto.getRandomValues(new Uint8Array(12));
 const aes=await crypto.subtle.importKey('raw',secret,'AES-GCM',false,['encrypt']);
 const ciphertext=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode(state)},aes,enc.encode(JSON.stringify({access_token:session.access_token,refresh_token:session.refresh_token})));
 const wrapped=await crypto.subtle.encrypt({name:'RSA-OAEP'},publicKey,secret);secret.fill(0);
 const payload='state='+state+'&key='+b64(wrapped)+'&iv='+b64(iv)+'&data='+b64(ciphertext);
 $('return').href='intent://auth-complete/?'+payload+'#Intent;scheme='+PACKAGE+';package='+PACKAGE+';S.browser_fallback_url='+encodeURIComponent(redirect+'complete/')+';end';
 $('alternative').href=redirect+'complete/#'+payload;
 $('return').hidden=false;$('alternative').hidden=false;$('form').remove();$('nav').hidden=true;
 note('Acceso correcto. Pulsa Abrir OVEN y confirma tu cuenta en la aplicación.');
}
$('form').addEventListener('submit',async event=>{
 event.preventDefault();const button=$('submit');if(button.disabled)return;button.disabled=true;note('Procesando…');
 try{
  const email=$('email').value.trim(),password=$('password').value;
  if(mode==='login'){if(!ticket)throw Error('Abre Mi cuenta en la aplicación para iniciar sesión.');await handoff(await request('token?grant_type=password',{email,password}));}
  else if(mode==='register'){
   if(password.length<6||password!==$('confirm').value)throw Error('Usa al menos seis caracteres y confirma la contraseña.');
   const apodo=$('nick').value.trim();if(!apodo||apodo.length>12)throw Error('Escribe un apodo de hasta 12 caracteres.');
   const session=await request('signup?redirect_to='+encodeURIComponent(redirect),{email,password,data:{apodo}});
   if(session.access_token)await handoff(session);else {show('login');note('Revisa tu correo para confirmar la cuenta. Después vuelve a OVEN.');}
  }else if(mode==='recover'){await request('recover?redirect_to='+encodeURIComponent(redirect),{email});note('Si el correo está registrado, recibirás un enlace para recuperar tu contraseña.');}
  else{if(!recovery||password.length<6||password!==$('confirm').value)throw Error('Usa al menos seis caracteres y confirma la contraseña.');await request('user',{password},recovery,'PUT');recovery=null;$('form').hidden=true;note('Contraseña actualizada. Abre OVEN e inicia sesión.');}
 }catch(e){note(e.message||'No se pudo completar el acceso. Vuelve a intentarlo.')}finally{if($('password'))$('password').value='';if($('confirm'))$('confirm').value='';button.disabled=false}
});
document.querySelectorAll('[data-mode]').forEach(b=>b.addEventListener('click',()=>show(b.dataset.mode)));
show(recovery?'reset':q.get('mode'));
if(fragment.get('error'))note('El enlace ha caducado. Solicita uno nuevo desde OVEN.');
else if(fragment.get('type')==='signup'||fragment.get('type')==='email'){$('form').hidden=true;$('nav').hidden=true;note('Correo confirmado. Vuelve a OVEN e inicia sesión.');}
else if(!ticket&&!recovery&&mode==='login'){$('form').hidden=true;note('Para conectar tu cuenta, abre OVEN y selecciona Mi cuenta.');}
