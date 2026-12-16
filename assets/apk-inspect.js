// Read Android's binary manifest from the ZIP central directory. No APK execution.
export async function inspectApk(file) {
  if (file.size < 22 || file.size > 50*1024*1024) throw Error('APK vacío o superior a 50 MiB.');
  const bytes=new Uint8Array(await file.arrayBuffer()), d=new DataView(bytes.buffer);
  const u16=i=>d.getUint16(i,true), u32=i=>d.getUint32(i,true);
  let e=-1; for(let i=bytes.length-22;i>=Math.max(0,bytes.length-65557);i--) if(u32(i)===0x06054b50 && i+22+u16(i+20)===bytes.length){e=i;break;}
  if(e<0 || u16(e+4)!==0 || u16(e+6)!==0) throw Error('ZIP de APK inválido.');
  let p=u32(e+16), xml=null; const dec=new TextDecoder();
  for(let n=0;n<u16(e+10);n++){
    if(u32(p)!==0x02014b50) throw Error('Directorio ZIP inválido.');
    const nl=u16(p+28), el=u16(p+30), cl=u16(p+32), name=dec.decode(bytes.subarray(p+46,p+46+nl));
    if(name==='AndroidManifest.xml'){
      const method=u16(p+10), length=u32(p+20), size=u32(p+24), local=u32(p+42);
      if(size>2*1024*1024 || u32(local)!==0x04034b50 || (u16(p+8)&1)) throw Error('Manifest inválido.');
      const start=local+30+u16(local+26)+u16(local+28);
      if(start+length>bytes.length) throw Error('Manifest truncado.');
      const compressed=bytes.slice(start,start+length);
      if(method===0) xml=compressed; else if(method===8){
        const reader=new Blob([compressed]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
        const parts=[];let total=0;while(true){const {done,value}=await reader.read();if(done)break;total+=value.length;if(total>size){await reader.cancel();throw Error('Manifest descomprimido inválido.');}parts.push(value);}xml=new Uint8Array(await new Blob(parts).arrayBuffer());
      } else throw Error('Compresión APK no compatible.');
      if(xml.length!==size) throw Error('Manifest truncado.');break;
    }p+=46+nl+el+cl;
  }
  if(!xml)throw Error('Falta AndroidManifest.xml.');
  const v=new DataView(xml.buffer,xml.byteOffset,xml.byteLength), h=i=>v.getUint16(i,true), w=i=>v.getUint32(i,true);
  if(h(0)!==3 || w(4)>xml.length)throw Error('Manifest Android no válido.');
  let strings=[];
  function len8(i){let x=xml[i++];if(x&128)x=((x&127)<<8)|xml[i++];return [x,i];}
  function len16(i){let x=h(i);i+=2;if(x&32768){x=((x&32767)<<16)|h(i);i+=2;}return [x,i];}
  for(let off=h(2);off+8<=w(4);){
    const type=h(off), header=h(off+2), sz=w(off+4);if(sz<header||header<8||off+sz>xml.length)throw Error('Manifest con estructura inválida.');
    if(type===1){const count=w(off+8), utf8=!!(w(off+16)&256), base=off+w(off+20);if(count>100000||off+header+count*4>off+sz)throw Error('Tabla de cadenas inválida.');
      strings=Array.from({length:count},(_,i)=>{let at=base+w(off+header+i*4),n;if(utf8){[,at]=len8(at);[n,at]=len8(at);return dec.decode(xml.subarray(at,at+n));}[n,at]=len16(at);return new TextDecoder('utf-16le').decode(xml.subarray(at,at+2*n));});
    }else if(type===0x102 && strings[w(off+20)]==='manifest'){
      const first=off+16+h(off+24), stride=h(off+26), count=h(off+28), result={};if(stride<20||first+stride*count>off+sz)throw Error('Atributos de manifest inválidos.');
      for(let i=0;i<count;i++){const a=first+i*stride, name=strings[w(a+4)],raw=w(a+8),type=xml[a+15],data=w(a+16);result[name]=raw!==0xffffffff?strings[raw]:type===3?strings[data]:type===16||type===17?data:null;}
      const code=Number(result.versionCode), version=String(result.versionName||'');
      if(!Number.isInteger(code)||code<1||code>2100000000||Number(result.versionCodeMajor||0)!==0||!/^\d+(\.\d+){1,7}$/.test(version))throw Error('Versión del APK inválida o no compatible.');
      const digest=await crypto.subtle.digest('SHA-256',bytes);return {packageName:result.package,versionCode:code,versionName:version,sha256:Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join(''),size:file.size};
    }off+=sz;
  }throw Error('No se encontró la identidad del APK.');
}
