/* Local pilot pack import. Files remain in the browser. */
(function(root){
'use strict';
const dirs=['N','NE','E','SE','S','SW','W','NW'],MAX=24*1024*1024;
function indexZip(bytes){
 const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),u16=p=>v.getUint16(p,true),u32=p=>v.getUint32(p,true);
 let end=-1;for(let p=bytes.length-22;p>=Math.max(0,bytes.length-65557);p--)if(u32(p)===0x06054b50&&p+22+u16(p+20)===bytes.length){end=p;break;}
 if(end<0||u16(end+4)||u16(end+6)||u16(end+8)!==u16(end+10))throw Error('ZIP geçersiz.');
 const n=u16(end+10),size=u32(end+12),start=u32(end+16);if(n>100||start+size>end)throw Error('ZIP dizini geçersiz.');
 let p=start;const map=new Map();
 for(let j=0;j<n;j++){
  if(p+46>start+size||u32(p)!==0x02014b50)throw Error('ZIP kaydı bozuk.');
  const flags=u16(p+8),method=u16(p+10),crc=u32(p+16),compressed=u32(p+20),plain=u32(p+24),len=u16(p+28),extra=u16(p+30),comment=u16(p+32),off=u32(p+42);
  if(p+46+len+extra+comment>start+size)throw Error('ZIP adı bozuk.');
  const name=new TextDecoder().decode(bytes.subarray(p+46,p+46+len)).split('/').pop().toUpperCase();p+=46+len+extra+comment;
  const dir=name.replace(/\.WEBP$/,'');if(!dirs.includes(dir)||!name.endsWith('.WEBP'))continue;
  if(map.has(dir)||flags&1||![0,8].includes(method)||plain>MAX||compressed>MAX||off+30>start||u32(off)!==0x04034b50)throw Error('ZIP atlas kaydı desteklenmiyor.');
  const begin=off+30+u16(off+26)+u16(off+28);if(begin+compressed>start)throw Error('ZIP atlas verisi eksik.');
  map.set(dir,{method,plain,crc,data:bytes.subarray(begin,begin+compressed)});
 }
 if(map.size!==8)throw Error('ZIP içinde 8 WebP yönü gerekli.');return map;
}
function crc32(data){let c=0xffffffff;for(const b of data){c^=b;for(let j=0;j<8;j++)c=(c>>>1)^((c&1)?0xedb88320:0);}return(c^0xffffffff)>>>0;}
async function unpack(file){
 if(file.size>MAX)throw Error('ZIP çok büyük.');
 const entries=indexZip(new Uint8Array(await file.arrayBuffer())),out=new Map();
 for(const [dir,e] of entries){
  let bytes=e.data;
  if(e.method===8){
   if(typeof DecompressionStream==='undefined')throw Error('Sıkıştırılmamış ZIP sürümünü veya 8 WebP dosyasını seçin.');
   const reader=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(),chunks=[];let total=0;
   try{for(;;){const r=await reader.read();if(r.done)break;total+=r.value.length;if(total>e.plain||total>MAX){await reader.cancel();throw Error('ZIP boyutu hatalı.');}chunks.push(r.value);}}finally{reader.releaseLock();}
   bytes=new Uint8Array(total);let p=0;for(const chunk of chunks){bytes.set(chunk,p);p+=chunk.length;}
  }
  if(bytes.length!==e.plain||crc32(bytes)!==e.crc)throw Error('ZIP doğrulanamadı.');
  out.set(dir,new Blob([bytes],{type:'image/webp'}));
 }return out;
}
async function optimize(blob){
 const url=URL.createObjectURL(blob);
 try{
  const im=await new Promise((ok,bad)=>{const im=new Image();im.onload=()=>ok(im);im.onerror=()=>bad(Error('Atlas açılamadı.'));im.src=url;});
  if(im.naturalWidth!==2048||im.naturalHeight!==1280)throw Error('Atlas 2048 × 1280 olmalı.');
  const cv=document.createElement('canvas');cv.width=1024;cv.height=640;const g=cv.getContext('2d');
  g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
  for(let r=0;r<5;r++)for(let c=0;c<8;c++)g.drawImage(im,c*256,r*256,256,256,c*128,r*128,128,128);
  const result=await new Promise(ok=>cv.toBlob(ok,'image/webp',.92));if(!result)throw Error('Atlas işlenemedi.');return result;
 }finally{URL.revokeObjectURL(url);}
}
let urls=[],enabled=false;
function toggle(on){enabled=!!on&&urls.length===8;root.GeneralGraphicsV2.register('rifle',{cell:128,anchor:330/512,urls:enabled?urls:Array(8).fill(null)});return enabled;}
async function load(files){
 let map;if(files.length===1&&/\.zip$/i.test(files[0].name))map=await unpack(files[0]);
 else {map=new Map();for(const f of files){const n=f.name.replace(/\.webp$/i,'').toUpperCase();if(dirs.includes(n))map.set(n,f);}}
 if(map.size!==8)throw Error('Sekiz yönün tümünü seçin.');
 const next=[];
 try{for(const d of dirs)next.push(URL.createObjectURL(await optimize(map.get(d))));}catch(e){next.forEach(u=>URL.revokeObjectURL(u));throw e;}
 const old=urls;urls=next;toggle(true);old.forEach(u=>URL.revokeObjectURL(u));return true;
}
root.GeneralPilot=Object.freeze({load,toggle,indexZip,crc32,get ready(){return urls.length===8;},get enabled(){return enabled;}});
function panel(){
 if(new URLSearchParams(location.search).get('graphics')!=='2')return;
 const wrap=document.createElement('div');wrap.style.cssText='position:fixed;z-index:99999;top:8px;right:8px;max-width:270px;color:#fff;background:#263127;padding:8px;border:1px solid #87977d;border-radius:8px;font:12px system-ui;';
 const title=document.createElement('button');title.textContent='V2 Grafik Testi';title.style.cssText='font:inherit;padding:6px;color:white;background:#46543f;border:1px solid #89967d;border-radius:4px;';
 const body=document.createElement('div');body.hidden=true;const input=document.createElement('input');input.type='file';input.multiple=true;input.accept='.zip,.webp';input.style.cssText='display:block;width:240px;margin:10px 0;';
 const status=document.createElement('p');status.textContent='Pilot ZIP dosyasını seçin.';status.style.margin='6px 0';
 const button=document.createElement('button');button.textContent='V1 / V2';button.disabled=true;
 const close=document.createElement('button');close.textContent='Kapat';close.onclick=()=>body.hidden=true;
 title.onclick=()=>body.hidden=!body.hidden;
 input.onchange=async()=>{input.disabled=true;button.disabled=true;status.textContent='Atlaslar kontrol ediliyor…';try{await load([...input.files]);status.textContent='V2 aktif · Tüfekli piyade';}catch(e){status.textContent=e.message;}finally{input.disabled=false;button.disabled=!root.GeneralPilot.ready;}};
 button.onclick=()=>{const on=toggle(!enabled);status.textContent=on?'V2 aktif · Tüfekli piyade':'V1 aktif';};
 body.append(input,status,button,close);wrap.append(title,body);document.body.append(wrap);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',panel);else panel();
})(window);
