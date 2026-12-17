import {URL_BASE,PUBLIC_KEY,PACKAGE} from './release-config.js';
const $=id=>document.getElementById(id);
const UUID=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const KIND=/^(track|playlist|album)$/;
const COVER=/^https:\/\/([a-z0-9-]+\.)*(mzstatic\.com|ytimg\.com|youtube\.com|dzcdn\.net|scdn\.co|googleusercontent\.com)\/[A-Za-z0-9._~/%+=:@,-]+$/;
const q=new URLSearchParams(location.search),kind=q.get('kind'),id=(q.get('id')||'').toLowerCase();
const valid=KIND.test(kind)&&UUID.test(id);
const canonical=valid?'https://ovenws.com/'+kind+'/'+id:'';
const fallback='/assets/icon.png';
const image=(url,cls='')=>{
 const img=document.createElement('img');img.alt='';img.className=cls;
 img.loading='lazy';img.decoding='async';img.referrerPolicy='no-referrer';
 img.src=typeof url==='string'&&url.length<=800&&COVER.test(url)?url:fallback;
 img.addEventListener('error',()=>{if(!img.src.endsWith(fallback))img.src=fallback},{once:true});return img;
};
function error(message,retry=false){
 $('share-loading').hidden=true;$('share-content').hidden=true;$('share-error').hidden=false;
 $('error-message').textContent=message;$('retry').hidden=!retry;
}
function duration(s){s=Math.round(Number(s));return s>0&&s<=86400?Math.floor(s/60)+':'+String(s%60).padStart(2,'0'):'—'}
function render(data){
 if(!data||data.type!==kind||data.id!==id||!data.content)throw Error('notfound');
 const c=data.content,list=kind==='track'?[c]:c.tracks;
 if(!Array.isArray(list)||list.length>2000||list.some(t=>!t||typeof t.title!=='string'))throw Error('invalid');
 const title=kind==='track'?c.title:c.name;
 if(typeof title!=='string'||!title.trim())throw Error('invalid');
 const label={track:'Canción',playlist:'Playlist',album:'Álbum'}[kind];
 document.title=title+' | OVEN';$('share-kind').textContent=label;$('share-title').textContent=title;
 $('share-meta').textContent=kind==='track'?[c.artist,c.album,duration(c.dur)].filter(Boolean).join(' · '):
  [c.artist,list.length+' '+(list.length===1?'canción':'canciones'),data.live?'Actualizada en línea':''].filter(Boolean).join(' · ');
 const covers=[...new Set(list.map(t=>t.cover).filter(x=>typeof x==='string'&&COVER.test(x)))].slice(0,4);
 const art=$('share-art');art.classList.toggle('mosaic',kind==='playlist'&&covers.length>=4);
 art.replaceChildren(...(art.classList.contains('mosaic')?covers:[covers[0]||'']).map(x=>image(x)));
 // Chrome's explicit package intent prevents other applications from hijacking the open action.
 const destination='https://ovenws.com/download/';
 const app='intent://share/'+kind+'/'+id+'#Intent;scheme=com.wolfstudios.oven.app;package='+PACKAGE+';S.browser_fallback_url='+encodeURIComponent(destination)+';end';
 $('open-app').href=app;
 if(!/Android/i.test(navigator.userAgent)){$('open-app').textContent='Descargar OVEN';$('open-app').href=destination}
 $('share-list').hidden=kind==='track';
 $('track-count').textContent=list.length+' '+(list.length===1?'canción':'canciones');
 const rows=document.createDocumentFragment();
 for(const t of list){
  const li=document.createElement('li'),info=document.createElement('div'),b=document.createElement('b'),small=document.createElement('small'),time=document.createElement('span');
  info.className='track-info';b.textContent=t.title;small.textContent=String(t.artist||'');time.className='track-duration';time.textContent=duration(t.dur);
  info.append(b,small);li.append(image(t.cover,'track-art'),info,time);rows.append(li);
 }
 $('tracks').replaceChildren(rows);
 $('share-loading').hidden=true;$('share-error').hidden=true;$('share-content').hidden=false;
}
async function load(){
 if(!valid){error('El enlace es incorrecto. Pide un enlace nuevo.');return}
 $('share-loading').hidden=false;$('share-error').hidden=true;
 const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),15000);
 try{
  const r=await fetch(URL_BASE+'/rest/v1/rpc/oven_share_get',{method:'POST',cache:'no-store',signal:ctl.signal,headers:{apikey:PUBLIC_KEY,'Content-Type':'application/json'},body:JSON.stringify({p_kind:kind,p_id:id})});
  if(!r.ok)throw Error('network');const data=await r.json();if(!data){error('El enlace fue desactivado, no existe o la playlist ya no está disponible.');return}
  render(data);
 }catch(e){error(e.message==='invalid'||e.message==='notfound'?'El contenido ya no está disponible.':'No pudimos cargar la música. Comprueba tu conexión e inténtalo de nuevo.',!['invalid','notfound'].includes(e.message))}finally{clearTimeout(timer)}
}
$('retry').addEventListener('click',load);
$('copy-link').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(canonical);$('copy-status').textContent='Enlace copiado'}catch(_){$('copy-status').textContent=canonical}});
load();
