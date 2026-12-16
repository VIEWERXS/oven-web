import {currentRelease,apkUrl} from './release-api.js';
const $=id=>document.getElementById(id);
async function load(){ $('release-info').textContent='Consultando última versión…';$('apk-download').hidden=true;$('release-hash').textContent='';try{const r=await currentRelease();if(!r){$('release-info').textContent='Todavía no hay un APK publicado. Vuelve a consultar más adelante.';return;} $('release-info').textContent=`Versión ${r.version_name} · ${(r.size_bytes/1048576).toFixed(1)} MiB`;$('apk-download').href=apkUrl(r.object_path,true);$('apk-download').hidden=false;$('release-hash').textContent='SHA-256: '+r.sha256;}catch(e){$('release-info').textContent='No se pudo consultar la versión. Comprueba tu conexión y reintenta.';}}
$('retry-release').onclick=load;load();
