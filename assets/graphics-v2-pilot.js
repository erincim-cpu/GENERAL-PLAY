/* Local pilot pack import. Files remain in the browser. */
(function(root){
'use strict';
const dirs=['N','NE','E','SE','S','SW','W','NW'],TYPES=['rifle','mg','at','storm','cav','gun','mortar','atgun','aa','acar','ltank','mtank','heavy','fighter','bomber','zeppelin'],MAX=40*1024*1024;
function indexZip(bytes){
 const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),u16=p=>v.getUint16(p,true),u32=p=>v.getUint32(p,true);
 let end=-1;for(let p=bytes.length-22;p>=Math.max(0,bytes.length-65557);p--)if(u32(p)===0x06054b50&&p+22+u16(p+20)===bytes.length){end=p;break;}
 if(end<0||u16(end+4)||u16(end+6)||u16(end+8)!==u16(end+10))throw Error('ZIP geçersiz.');
 const n=u16(end+10),size=u32(end+12),start=u32(end+16);if(n>300||start+size>end)throw Error('ZIP dizini geçersiz.');
 let p=start;const map=new Map();
 for(let j=0;j<n;j++){
  if(p+46>start+size||u32(p)!==0x02014b50)throw Error('ZIP kaydı bozuk.');
  const flags=u16(p+8),method=u16(p+10),crc=u32(p+16),compressed=u32(p+20),plain=u32(p+24),len=u16(p+28),extra=u16(p+30),comment=u16(p+32),off=u32(p+42);
  if(p+46+len+extra+comment>start+size)throw Error('ZIP adı bozuk.');
  const parts=new TextDecoder().decode(bytes.subarray(p+46,p+46+len)).split('/');const name=parts.pop().toUpperCase(),type=parts.length?parts.at(-1).toLowerCase():'rifle';p+=46+len+extra+comment;
  const dir=name.replace(/\.WEBP$/,'');if(!dirs.includes(dir)||!name.endsWith('.WEBP')||!TYPES.includes(type))continue;const id=type+'/'+dir;
  if(map.has(id)||flags&1||![0,8].includes(method)||plain>MAX||compressed>MAX||off+30>start||u32(off)!==0x04034b50)throw Error('ZIP atlas kaydı desteklenmiyor.');
  const begin=off+30+u16(off+26)+u16(off+28);if(begin+compressed>start)throw Error('ZIP atlas verisi eksik.');
  map.set(id,{method,plain,crc,data:bytes.subarray(begin,begin+compressed)});
 }
 if(!map.size)throw Error('ZIP içinde WebP atlası bulunamadı.');for(const t of TYPES){const n=dirs.filter(d=>map.has(t+'/'+d)).length;if(n!==0&&n!==8)throw Error(t+': sekiz yön gerekli.');}return map;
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
  if(im.naturalWidth===1024&&im.naturalHeight===640)return blob;
  if(im.naturalWidth!==2048||im.naturalHeight!==1280)throw Error('Atlas 2048 × 1280 veya 1024 × 640 olmalı.');
  const cv=document.createElement('canvas');cv.width=1024;cv.height=640;const g=cv.getContext('2d');
  g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
  for(let r=0;r<5;r++)for(let c=0;c<8;c++)g.drawImage(im,c*256,r*256,256,256,c*128,r*128,128,128);
  const result=await new Promise(ok=>cv.toBlob(ok,'image/webp',.92));if(!result)throw Error('Atlas işlenemedi.');return result;
 }finally{URL.revokeObjectURL(url);}
}
let packs=new Map(),enabled=false,trial=new Map();
const DB='general-v2-local',STORE='packs',KEY='all-v2';
function dbOpen(){return new Promise((ok,bad)=>{const req=indexedDB.open(DB,1);req.onupgradeneeded=()=>{req.result.createObjectStore(STORE);};req.onsuccess=()=>ok(req.result);req.onerror=()=>bad(req.error);req.onblocked=()=>bad(Error('Depolama kilitli'));});}
async function stored(write,value,key=KEY){const db=await dbOpen();try{return await new Promise((ok,bad)=>{const tx=db.transaction(STORE,write?'readwrite':'readonly'),store=tx.objectStore(STORE),req=write?store.put(value,key):store.get(key);tx.oncomplete=()=>ok(req.result);tx.onerror=()=>bad(tx.error);tx.onabort=()=>bad(tx.error);});}finally{db.close();}}
function config(t,p){root.GeneralGraphicsV2.register(t,{cell:128,anchor:330/512,urls:enabled?p.urls:Array(8).fill(null)});}
function toggle(on){enabled=!!on&&packs.size>0;for(const [t,p] of packs)config(t,p);if(enabled)for(const t of packs.keys())root.GeneralGraphicsV2.request(t,3);return enabled;}
async function install(data){
 if(!data||typeof data!=='object')throw Error('Paket geçersiz.');
 const next=new Map();
 try{for(const [t,blobs] of Object.entries(data)){if(!TYPES.includes(t)||!Array.isArray(blobs)||blobs.length!==8||blobs.some(b=>!(b instanceof Blob)))throw Error('Geçersiz atlas: '+t);next.set(t,{blobs,urls:blobs.map(b=>URL.createObjectURL(b))});}}
 catch(e){for(const p of next.values())p.urls.forEach(u=>URL.revokeObjectURL(u));throw e;}
 if(!next.size)throw Error('Boş paket.');
 for(const [t,p] of next){const old=packs.get(t);packs.set(t,p);if(old)old.urls.forEach(u=>URL.revokeObjectURL(u));}
 toggle(true);
}
async function restore(){const saved=await stored(false);if(saved){await install(saved);return true;}const old=await stored(false,null,'rifle-v1');if(old){await install({rifle:old});return true;}return false;}
async function decodePack(files,progress=()=>{}){
 let map;if(files.length===1&&/\.zip$/i.test(files[0].name))map=await unpack(files[0]);
 else {map=new Map();for(const f of files){const n=f.name.replace(/\.webp$/i,'').toUpperCase();if(dirs.includes(n))map.set('rifle/'+n,f);}}
 const data={};let done=0;
 for(const t of TYPES){const found=dirs.filter(d=>map.has(t+'/'+d));if(!found.length)continue;if(found.length!==8)throw Error(t+': sekiz yön gerekli.');data[t]=[];for(const d of dirs){data[t].push(await optimize(map.get(t+'/'+d)));progress(++done,map.size);}}
 return data;
}
async function load(files,progress=()=>{}){const data=await decodePack(files,progress);endTrial();await install(data);try{await stored(true,Object.fromEntries([...packs].map(([t,p])=>[t,p.blobs])));return true;}catch(e){return false;}}
function endTrial(){for(const [t,p] of trial){const base=packs.get(t);if(base)config(t,base);else root.GeneralGraphicsV2.register(t,{cell:128,anchor:330/512,urls:Array(8).fill(null)});p.urls.forEach(u=>URL.revokeObjectURL(u));}trial.clear();}
async function loadTrial(file,progress=()=>{}){const data=await decodePack([file],progress);const types=Object.keys(data);if(!types.length||types.some(t=>!['rifle','mg','at','storm','cav','gun','mortar','atgun','aa','acar','ltank','mtank','heavy','fighter','bomber','zeppelin'].includes(t)))throw Error('V4 testinde 16 prototip birliğin atlasları kullanılabilir.');const next=new Map();try{for(const t of types)next.set(t,{urls:data[t].map(b=>URL.createObjectURL(b))});}catch(e){for(const p of next.values())p.urls.forEach(u=>URL.revokeObjectURL(u));throw e;}for(const [t,p] of next){const old=trial.get(t);root.GeneralGraphicsV2.register(t,{cell:128,anchor:330/512,urls:p.urls});trial.set(t,p);if(old)old.urls.forEach(u=>URL.revokeObjectURL(u));root.GeneralGraphicsV2.request(t,3);}return trial.size;}
root.GeneralPilot=Object.freeze({load,loadTrial,endTrial,toggle,indexZip,crc32,get trialCount(){return trial.size;},get ready(){return packs.size>0;},get enabled(){return enabled;},get count(){return packs.size;}});
function panel(){
 const wrap=document.getElementById('v2Panel'),menu=document.getElementById('v2MenuBtn'),battle=document.getElementById('v2BattleBtn');
 const trialInput=document.getElementById('v4Files'),trialOff=document.getElementById('v4Off'),autoOn=document.getElementById('v4AutoOn'),autoOff=document.getElementById('v4AutoOff'),autoStatus=document.getElementById('v4AutoStatus'),cacheReset=document.getElementById('v4CacheReset'),auto=root.GeneralV4Auto;
 const input=document.getElementById('v2Files'),status=document.getElementById('v2Status'),button=document.getElementById('v2Toggle'),close=document.getElementById('v2Close');
 if(!wrap||!menu||!battle||!input||!status||!button||!close)return;
 if(!root.GeneralGraphicsV2){status.textContent='V2 motoru yüklenemedi. Sayfayı yenileyin.';return;}
 let busy=false;
 function sync(){const v=auto?.snapshot();for(const t of [menu,battle]){t.textContent=v?.enabled&&(v.ready||!v.error)?(v.ready?'V5 '+v.types+'/16':'V5 hazırlanıyor'):trial.size?'V4 TEST '+trial.size:enabled?'V2 '+packs.size+'/16':'V1 · V2 yükle';t.setAttribute('aria-expanded',String(!wrap.hidden));}button.textContent='V2 grafikleri etkinleştir';button.disabled=busy||!root.GeneralPilot.ready||enabled||trial.size>0||!!v?.enabled;if(trialInput)trialInput.disabled=busy;if(trialOff)trialOff.disabled=busy||!trial.size;if(autoOn)autoOn.disabled=busy||!!(v?.enabled&&!v.error);if(autoOff)autoOff.disabled=!v?.enabled;if(autoStatus)autoStatus.textContent=!v?'V4 motoru yüklenemedi.':v.enabled?'V5.0 · '+v.ready+' yön bellekte · '+v.saved+'/256 takım/yön kayıtlı · '+v.restored+' kayıt açıldı · '+v.generated+' yeni üretildi. '+(v.active?'İşleniyor: '+v.active+'. ':'')+(v.failed?v.failed+' yön açılamadı. ':'')+(v.error?v.error+' ':'')+(v.diskError?v.diskError+' ':'')+'Eksik yönlerde V2/V1.':'Otomatik V4 kapalı. Önceki grafikler kullanılıyor.';if(cacheReset)cacheReset.disabled=!v||!!v.active||!!v.pending;}
 root.addEventListener('general-v4-status',sync);
 if(cacheReset)cacheReset.onclick=async()=>{if(!auto||auto.snapshot().active||auto.snapshot().pending)return;cacheReset.disabled=true;const ok=await auto.resetDisk();sync();status.textContent=ok?'V4 yerel kayıtları temizlendi; V2 kayıtları korunuyor.':'V4 kayıtları silinemedi.';};
 if(autoOn)autoOn.onclick=()=>{if(busy)return;endTrial();auto?.setEnabled(true);sync();};
 if(autoOff)autoOff.onclick=()=>{auto?.setEnabled(false);endTrial();sync();};
 function setOpen(open){wrap.hidden=!open;sync();}
 menu.onclick=battle.onclick=e=>{e.stopPropagation();setOpen(wrap.hidden);};
 close.onclick=e=>{e.stopPropagation();setOpen(false);};
 wrap.addEventListener('pointerdown',e=>e.stopPropagation());
 battle.addEventListener('pointerdown',e=>e.stopPropagation());
 input.onchange=async()=>{if(busy||!input.files.length)return;busy=true;input.disabled=true;sync();status.textContent='Atlaslar kontrol ediliyor…';try{auto?.setEnabled(false);const saved=await load([...input.files],(n,total)=>status.textContent='Atlaslar: '+n+'/'+total);status.textContent='V2 aktif · '+packs.size+'/16 birlik. '+(saved?'Kaydedildi.':'Tarayıcı kaydı yapılamadı.');}catch(e){status.textContent=e.message;}finally{busy=false;input.disabled=false;input.value='';sync();}};
 if(trialInput)trialInput.onchange=async()=>{if(busy||!trialInput.files.length)return;busy=true;input.disabled=true;sync();try{auto?.setEnabled(false);const n=await loadTrial(trialInput.files[0],(a,b)=>status.textContent='V4 atlas: '+a+'/'+b);status.textContent='V4 geçici test · '+n+' birlik. V2 kayıtları değişmedi.';}catch(e){status.textContent=e.message;}finally{busy=false;input.disabled=false;trialInput.value='';sync();}};
 if(trialOff)trialOff.onclick=e=>{e.stopPropagation();if(busy)return;endTrial();status.textContent='V4 test kapatıldı. Önceki grafikler geri geldi.';sync();};
 button.onclick=e=>{e.stopPropagation();const on=toggle(true);status.textContent=on?'V2 aktif · '+packs.size+'/16 birlik':'V1 aktif';sync();};
 busy=true;input.disabled=true;status.textContent='Kayıtlı V2 paketi kontrol ediliyor…';sync();
 (async()=>{
  try{await restore();}catch(e){/* Local storage is optional. */}
  if(packs.size<16){
   status.textContent='Sunucudaki V2 paketi kontrol ediliyor…';
   try{
    const res=await fetch('general-v2.zip',{cache:'no-cache'});
    if(!res.ok)throw Error('Sunucu paketi henüz yüklenmemiş.');
    const blob=await res.blob();
    if(blob.size>MAX)throw Error('Sunucu paketi çok büyük.');
    await load([new File([blob],'general-v2.zip',{type:'application/zip'})],(n,total)=>{status.textContent='V2 otomatik yükleniyor: '+n+'/'+total;});
   }catch(e){status.textContent='V2 sunucu paketi açılamadı. ZIP dosyasını seçin.';return;}
  }
  status.textContent='V2 aktif · '+packs.size+'/16 birlik otomatik açıldı.';
 })().finally(()=>{busy=false;input.disabled=false;if(packs.size<16&&!auto?.enabled)setOpen(true);sync();});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',panel);else panel();
})(window);
