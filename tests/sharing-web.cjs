// Browser controller test with a simple simulated DOM and mocked Supabase.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('assets/sharing.js','utf8').replace(/^import .*;\n/,'');
const id='abcdef00-1234-4567-89ab-0123456789ab';
class El {
 constructor(){this.hidden=false;this.children=[];this.events={};this.classList={toggle:(n,v)=>this[n]=v,contains:n=>!!this[n]}}
 append(...nodes){this.children.push(...nodes)}
 replaceChildren(...nodes){this.children=nodes.flatMap(n=>n.fragment?n.children:[n])}
 addEventListener(n,fn){this.events[n]=fn}
}
const sample={id:'A0000000000',title:'<script>alert(1)</script>',artist:'Test',cover:'https://bad.example/track.png',dur:180};
async function run(kind,data,ok=true,android=true,valid=true){
 const els=new Map(),document={getElementById:n=>{if(!els.has(n))els.set(n,new El());return els.get(n)},createElement:()=>new El(),createDocumentFragment:()=>Object.assign(new El(),{fragment:true})};
 const requests=[];
 const context=vm.createContext({document,URLSearchParams,AbortController,location:{search:'?kind='+kind+'&id='+(valid?id:'bad')},navigator:{userAgent:android?'Android 13':'Desktop',clipboard:{writeText:async value=>requests.push(value)}},
 URL_BASE:'https://supabase.test',PUBLIC_KEY:'public',PACKAGE:'com.wolfstudios.oven.app',
 setTimeout,clearTimeout,fetch:async(url,o)=>{requests.push({url,o});return {ok,json:async()=>data}}});
 vm.runInContext(source,context);
 await new Promise(r=>setImmediate(r));
 return {els,requests};
}
(async()=>{
 let r=await run('playlist',{id,type:'playlist',live:true,content:{name:'Late Night',tracks:Array(647).fill(sample)}});
 assert.equal(r.els.get('share-content').hidden,false);assert.equal(r.els.get('tracks').children.length,647);
 const row=r.els.get('tracks').children[0];
 assert.equal(row.children[0].src,'/assets/icon.png');assert.equal(row.children[1].children[0].textContent,sample.title);
 assert(r.els.get('open-app').href.includes('package=com.wolfstudios.oven.app'));
 assert.deepEqual(JSON.parse(r.requests[0].o.body),{p_kind:'playlist',p_id:id});assert.equal(r.requests[0].o.headers.Authorization,undefined);
 await r.els.get('copy-link').events.click();assert.equal(r.requests.at(-1),'https://ovenws.com/playlist/'+id);
 r=await run('track',{id,type:'track',content:sample},true,false);assert.equal(r.els.get('share-list').hidden,true);assert.equal(r.els.get('open-app').href,'https://ovenws.com/download/');
 r=await run('album',{id,type:'album',content:{name:'Album',tracks:[sample]}});assert.equal(r.els.get('tracks').children.length,1);
 r=await run('playlist',null);assert.equal(r.els.get('share-error').hidden,false);assert.equal(r.els.get('retry').hidden,true);
 r=await run('playlist',null,false);assert.equal(r.els.get('retry').hidden,false);
 r=await run('playlist',null,true,true,false);assert.equal(r.requests.length,0);
 const route=fs.readFileSync('assets/share-route.js','utf8');let redirected=null;
 vm.runInNewContext(route,{location:{pathname:'/playlist/'+id,replace:s=>redirected=s},encodeURIComponent});assert.equal(redirected,'/share/?kind=playlist&id='+id);
 redirected=null;vm.runInNewContext(route,{location:{pathname:'/download/',replace:s=>redirected=s},encodeURIComponent});assert.equal(redirected,null);
 console.log('PASS: 647 tracks, public RPC, safe DOM rendering, Android intent, desktop fallback, copy, errors, static routing');
})().catch(e=>{console.error(e);process.exitCode=1});
