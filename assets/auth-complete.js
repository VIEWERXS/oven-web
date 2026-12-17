const f=new URLSearchParams(location.hash.slice(1)), fields=['state','key','iv','data'];
if(fields.every(k=>/^[A-Za-z0-9_-]+$/.test(f.get(k)||''))&&location.hash.length<32000){
 const link=document.getElementById('open'), payload=fields.map(k=>k+'='+f.get(k)).join('&');
 link.href='com.wolfstudios.oven.app://auth-complete/?'+payload;link.hidden=false;
}
history.replaceState(null,'',location.pathname);
