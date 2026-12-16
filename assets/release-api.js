import {URL_BASE,PUBLIC_KEY,BUCKET} from './release-config.js';
export async function api(path,{token,method='GET',body,headers={}}={}){
  const r=await fetch(URL_BASE+path,{method,cache:'no-store',headers:{apikey:PUBLIC_KEY,...(token?{Authorization:'Bearer '+token}:{}),...(body!==undefined?{'Content-Type':'application/json'}:{}),...headers},body:body===undefined?undefined:JSON.stringify(body)});
  const text=await r.text();let data;try{data=JSON.parse(text);}catch{data=text;}
  if(!r.ok)throw Error(data?.message||data?.msg||data?.error_description||`HTTP ${r.status}`);return data;
}
export async function currentRelease(){const rows=await api('/rest/v1/oven_app_release?id=eq.1&select=version_code,version_name,object_path,size_bytes,sha256,published_at');return rows[0]||null;}
export function apkUrl(path,download=false){if(!/^releases\/\d+-[a-f0-9-]{36}\.apk$/.test(path))throw Error('Ruta APK inválida');return URL_BASE+'/storage/v1/object/public/'+BUCKET+'/'+path+(download?'?download=OVEN.apk':'');}
export async function login(email,password){return api('/auth/v1/token?grant_type=password',{method:'POST',body:{email,password}});}
export async function rpc(name,token,body={}){return api('/rest/v1/rpc/'+name,{method:'POST',token,body});}
export async function uploadApk(file,path,token,progress){
  const base=URL_BASE.replace('.supabase.co','.storage.supabase.co');
  const headers={Authorization:'Bearer '+token,apikey:PUBLIC_KEY,'Tus-Resumable':'1.0.0'};
  const metadata={bucketName:BUCKET,objectName:path,contentType:'application/vnd.android.package-archive',cacheControl:'60'};
  const init=await fetch(base+'/storage/v1/upload/resumable',{method:'POST',headers:{...headers,'Upload-Length':String(file.size),'Upload-Metadata':Object.entries(metadata).map(([k,v])=>k+' '+btoa(v)).join(',')}});
  if(!init.ok)throw Error('No se pudo iniciar la subida (HTTP '+init.status+').');
  const location=init.headers.get('Location');if(!location)throw Error('Servidor no devolvió la ubicación de subida.');
  const target=new URL(location,base);if(![new URL(base).origin,new URL(URL_BASE).origin].includes(target.origin))throw Error('Ubicación de subida inesperada.');
  let offset=0,retries=0;const chunk=6*1024*1024;
  while(offset<file.size){
    try{
      const end=Math.min(offset+chunk,file.size);const r=await fetch(target,{method:'PATCH',headers:{...headers,'Upload-Offset':String(offset),'Content-Type':'application/offset+octet-stream'},body:file.slice(offset,end)});
      if(!r.ok)throw Error('HTTP '+r.status);const next=Number(r.headers.get('Upload-Offset'));if(next!==end)throw Error('Respuesta de subida inválida');offset=next;retries=0;progress(offset/file.size);
    }catch(e){if(++retries>3)throw e;await new Promise(r=>setTimeout(r,750*retries));const h=await fetch(target,{method:'HEAD',headers});const n=Number(h.headers.get('Upload-Offset'));if(!h.ok||!Number.isInteger(n)||n<offset||n>file.size)throw e;offset=n;progress(offset/file.size);}
  }
}
export async function deletePaths(paths,token){if(!paths.length)return;const deleted=await api('/storage/v1/object/'+BUCKET,{method:'DELETE',token,body:{prefixes:paths}});if(!Array.isArray(deleted)||deleted.length<paths.length)throw Error('Storage no confirmó todas las eliminaciones. Comprueba el bucket.');return deleted;}
export async function oldPaths(token,current){const list=await api('/storage/v1/object/list/'+BUCKET,{method:'POST',token,body:{prefix:'releases',limit:100,offset:0,sortBy:{column:'name',order:'asc'}}});return list.map(x=>'releases/'+x.name).filter(p=>/^releases\/\d+-[a-f0-9-]{36}\.apk$/.test(p)&&p!==current.object_path&&Number(p.split('/')[1].split('-')[0])<=current.version_code);}
