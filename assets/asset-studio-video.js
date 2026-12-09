/* Asset Studio V3.1: local frame extraction and chroma-key pipeline. */
(function(root){
'use strict';
function keyPixels(data,rgb,tolerance,feather=12){
 const [r,g,b]=rgb,lo=Math.max(0,tolerance-feather),hi=tolerance+feather;
 for(let i=0;i<data.length;i+=4){
  const dist=Math.hypot(data[i]-r,data[i+1]-g,data[i+2]-b);
  const a=dist<=lo?0:dist>=hi?1:(dist-lo)/(hi-lo||1);
  data[i+3]=Math.round(data[i+3]*a);
 }
 return data;
}
function bounds(data,w,h){
 let l=w,t=h,r=-1,b=-1;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(data[(y*w+x)*4+3]>16){l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x);b=Math.max(b,y);}
 return r<0?null:{x:l,y:t,w:r-l+1,h:b-t+1};
}
function samples(start,end,count){
 if(!Number.isFinite(start)||!Number.isFinite(end)||start<0||end<=start||!Number.isInteger(count)||count<1||count>8)throw Error('Geçersiz kare aralığı.');
 return Array.from({length:count},(_,i)=>start+(end-start)*i/count);
}
function transform(b,scale,cell=128,anchor=330/512){
 return {x:(cell-b.w*scale)/2,y:cell*anchor-b.h*scale,w:b.w*scale,h:b.h*scale};
}
function sharedScale(boxes,cell=128,height=0.58){
 return Math.min(cell*0.88/Math.max(...boxes.map(b=>b.w)),cell*height/Math.max(...boxes.map(b=>b.h)));
}
function parseColor(s){return [1,3,5].map(i=>parseInt(s.slice(i,i+2),16));}
function eventWait(el,name,action,timeout=12000){
 return new Promise((ok,bad)=>{
  let timer;const cleanup=()=>{clearTimeout(timer);el.removeEventListener(name,done);el.removeEventListener('error',fail);};
  const done=()=>{cleanup();ok();},fail=()=>{cleanup();bad(Error('Video okunamadı: '+name));};
  el.addEventListener(name,done,{once:true});el.addEventListener('error',fail,{once:true});
  timer=setTimeout(fail,timeout);try{action();}catch(e){cleanup();bad(e);}
 });
}
async function seek(video,time){
 if(Math.abs(video.currentTime-time)<0.0001&&video.readyState>=2)return;
 await eventWait(video,'seeked',()=>{video.currentTime=time;});
}
function capture(source,settings){
 const w=source.videoWidth||source.naturalWidth||source.width,h=source.videoHeight||source.naturalHeight||source.height;
 if(!w||!h)throw Error('Kaynak boyutu okunamadı.');
 const k=Math.min(1,768/Math.max(w,h)),c=cv(Math.max(1,Math.round(w*k)),Math.max(1,Math.round(h*k))),g=c.getContext('2d',{willReadFrequently:true});
 g.drawImage(source,0,0,c.width,c.height);
 const p=g.getImageData(0,0,c.width,c.height);
 if(settings.key)keyPixels(p.data,settings.rgb,settings.tol,settings.feather);
 const b=bounds(p.data,c.width,c.height);if(!b)throw Error('Karakter bulunamadı. Renk eşiğini azalt.');
 if(b.x===0||b.y===0||b.x+b.w===c.width||b.y+b.h===c.height)throw Error('Nesne veya kalan arka plan kaynak kenarına değiyor. Düz renk arka plan / tam görünür karakter kullan.');
 g.putImageData(p,0,0);
 return {c,b};
}
function renderFrames(items,height){
 const scale=sharedScale(items.map(v=>v.b),C,height);
 return items.map(({c,b})=>{const out=cv(C,C),g=out.getContext('2d'),p=transform(b,scale,C);g.imageSmoothingQuality='high';g.drawImage(c,b.x,b.y,b.w,b.h,p.x,p.y,p.w,p.h);inspect(g,0,0,C);return out;});
}
root.GeneralSpriteTools=Object.freeze({keyPixels,bounds,samples,transform,sharedScale});
let url=null,staged=null,loading=false,refUrl=null;
const video=$('localVideo'),stage=$('videoStrip').getContext('2d');
const say=(t,err=false)=>{$('videoStatus').textContent=t;$('videoStatus').className=err?'warn':'ok';};
function invalidate(){staged=null;stage.clearRect(0,0,768,96);refresh();}
function refresh(){
 video.controls=!loading;
 const valid=video.readyState>=2&&Number.isFinite(video.duration)&&video.duration>0;
 $('extractVideo').disabled=loading||busy||!valid;
 $('applyVideo').disabled=loading||busy||!staged||staged.t!==u()||staged.di!==d()||staged.st!==s();
 $('downloadVideoFrames').disabled=loading||busy||!staged;
 for(const id of ['videoFile','videoStart','videoEnd','keyEnabled','keyColor','keyTol','keyFeather','spriteHeight','referenceFile','refClear'])$(id).disabled=loading||busy;
}
function settings(){return {key:$('keyEnabled').checked,rgb:parseColor($('keyColor').value),tol:+$('keyTol').value,feather:+$('keyFeather').value};}
$('videoFile').onchange=async e=>{
 const f=e.target.files[0];e.target.value='';if(!f||loading||busy)return;
 if(f.size>150*1024*1024){say('Video 150 MB sınırını aşıyor.',true);return;}
 loading=true;invalidate();refresh();
 try{
  video.pause();video.removeAttribute('src');video.load();if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(f);
  await eventWait(video,'loadeddata',()=>{video.src=url;video.load();});
  if(!Number.isFinite(video.duration)||video.duration<=0)throw Error('Video süresi okunamadı.');
  $('videoStart').value=0;$('videoEnd').value=Math.min(video.duration,2).toFixed(3);
  $('videoStart').max=$('videoEnd').max=video.duration;say('Video hazır: '+video.duration.toFixed(2)+' sn. Bir hareket döngüsü seç.');
 }catch(e){say(e.message,true);video.removeAttribute('src');video.load();if(url)URL.revokeObjectURL(url);url=null;}
 finally{loading=false;refresh();}
};
for(const id of ['videoStart','videoEnd','keyEnabled','keyColor','keyTol','keyFeather','spriteHeight'])$(id).onchange=invalidate;
for(const id of ['unit','dir','state'])$(id).addEventListener('change',()=>{invalidate();});
$('extractVideo').onclick=async()=>{
 if(loading||busy||!video.duration)return;
 const t=u(),di=d(),st=s(),start=+$('videoStart').value,end=+$('videoEnd').value,count=n(),cfg=settings(),height=+$('spriteHeight').value/100;
 if(end>video.duration+0.0005){say('Bitiş video süresini aşamaz.',true);return;}
 loading=true;invalidate();busy=true;status();refresh();
 try{
  video.pause();const times=samples(start,Math.min(end,video.duration),count),items=[];
  for(let i=0;i<times.length;i++){say('Kare '+(i+1)+' / '+count+' işleniyor…');await seek(video,times[i]);items.push(capture(video,cfg));}
  const frames=renderFrames(items,height);staged={t,di,st,frames};stage.clearRect(0,0,768,96);
  frames.forEach((f,i)=>stage.drawImage(f,i*96,0,96,96));say(count+' kare hazır. Ön izlemeyi incele ve uygula. Tüm kareler aynı ölçekle hizalandı.');
 }catch(e){say(e.message,true);}
 finally{loading=false;busy=false;status();refresh();}
};
$('applyVideo').onclick=()=>{
 if(loading||busy||!staged||staged.t!==u()||staged.di!==d()||staged.st!==s())return;
 const {t,di,st,frames}=staged,old=rec(t,di),c=cv(8*C,5*C),g=c.getContext('2d'),row=states.indexOf(st);
 if(old)g.drawImage(old.cv,0,0);g.clearRect(0,row*C,8*C,C);
 frames.forEach((f,i)=>g.drawImage(f,i*C,row*C));packs.set(key(t,di),{cv:c,rows:new Set([...(old?.rows||[]),st])});
 changed();say('Kareler '+dirs[di]+' / '+st+' animasyonuna aktarıldı.');refresh();
};
$('downloadVideoFrames').onclick=async()=>{
 if(!staged||loading||busy)return;const job=staged;loading=true;refresh();
 try{const files=[];for(let i=0;i<job.frames.length;i++){const b=await blob(job.frames[i]);files.push({name:job.st+'-'+String(i+1).padStart(2,'0')+'.png',bytes:new Uint8Array(await b.arrayBuffer())});}download(new Blob([zipStore(files)],{type:'application/zip'}),job.t+'-'+dirs[job.di]+'-'+job.st+'-frames.zip');say('Şeffaf PNG kare paketi indirildi.');}catch(e){say(e.message,true);}finally{loading=false;refresh();}
};
$('referenceFile').onchange=e=>{
 const f=e.target.files[0];e.target.value='';if(!f)return;
 if(f.size>16*1024*1024){say('Referans 16 MB sınırını aşıyor.',true);return;}
 if(refUrl)URL.revokeObjectURL(refUrl);refUrl=URL.createObjectURL(f);
 $('referencePreview').src=refUrl;$('referencePreview').hidden=false;$('referenceNote').textContent='Görsel referans seçildi. Harici AI aracına bu resmi de yükle. Bu yalnızca görsel referanstır, AI kimlik kilidi değildir.';
};
$('refClear').onclick=()=>{if(refUrl)URL.revokeObjectURL(refUrl);refUrl=null;$('referencePreview').removeAttribute('src');$('referencePreview').hidden=true;$('referenceNote').textContent='Referans seçilmedi.';};
window.addEventListener('pagehide',()=>{if(url)URL.revokeObjectURL(url);if(refUrl)URL.revokeObjectURL(refUrl);});
window.addEventListener('studio-status',refresh);
refresh();
})(window);