/* GENERAL Graphics Engine V2 — pre-rendered sprite atlas loader.
   No combat logic; legacy renderer remains the fallback. */
(function(root){
'use strict';
const counts=Object.freeze({idle:4,walk:8,run:8,fire:6,death:8});
const dirs=Object.freeze(['N','NE','E','SE','S','SW','W','NW']);
const rows=Object.keys(counts), registry=new Map(), entries=new Map(), adapters=new Map(), MAX_READY=10, MAX_LOADING=2, PILOT_READY=8;
let active=0,serial=0;
const normalize=(dir)=>((Math.round(dir)%8)+8)%8;
const key=(type,d)=>type+':'+d;
function register(type,config){
 if(!config||!Array.isArray(config.urls)||config.urls.length!==8||!Number.isInteger(config.cell)||config.cell<64||config.cell>256||
 !Number.isFinite(config.anchor)||config.anchor<0||config.anchor>1)throw Error('Invalid atlas config');
 if(config.urls.some(x=>x!==null&&(typeof x!=='string'||!x)))throw Error('Invalid atlas URL');
 for(const [k,v] of entries)if(v.type===type)entries.delete(k);
 adapters.delete(type);registry.set(type,Object.freeze({cell:config.cell,anchor:config.anchor,urls:Object.freeze([...config.urls]),scale:config.scale||1}));
}
function trim(){
 const ready=[...entries.values()].filter(e=>e.state==='ready'&&!(e.type==='rifle'&&e.cell===128)).sort((a,b)=>a.last-b.last);
 while(ready.length>MAX_READY){const e=ready.shift();entries.delete(e.key);}
}
function pump(){
 while(active<MAX_LOADING){
  const e=[...entries.values()].find(v=>v.state==='queued');if(!e)break;
  e.state='loading';active++;
  const im=new Image();im.decoding='async';
  const done=(ok)=>{active--;if(entries.get(e.key)===e){e.state=ok?'ready':'failed';if(ok){e.image=im;e.last=++serial;}trim();}pump();};
  im.onload=()=>done(im.naturalWidth===e.cell*8&&im.naturalHeight===e.cell*5);
  im.onerror=()=>done(false);im.src=e.url;
 }
}
function request(type,d){
 const cfg=registry.get(type);d=normalize(d);
 if(!cfg||!cfg.urls[d])return null;
 const k=key(type,d);let e=entries.get(k);
 if(!e){e={key:k,type,d,url:cfg.urls[d],cell:cfg.cell,state:'queued',last:++serial};entries.set(k,e);pump();}
 e.last=++serial;return e;
}
// Team accents on imported raster infantry, clipped to the original alpha silhouette.
function teamCell(e,row,f,team,state){
 const k=row+':'+f+':'+team;const cache=e.marked||(e.marked=new Map());
 if(cache.has(k))return cache.get(k);
 const c=e.cell,cv=document.createElement('canvas');cv.width=cv.height=c;
 const g=cv.getContext('2d',{willReadFrequently:true});g.drawImage(e.image,f*c,row*c,c,c,0,0,c,c);
 if(state!=='death'){
  const data=g.getImageData(0,0,c,c).data;
  let x0=c,y0=c,x1=0,y1=0;
  for(let y=0;y<c;y++)for(let x=0;x<c;x++)if(data[(y*c+x)*4+3]>96){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}
  if(x1>x0&&y1>y0){
   const h=y1-y0,w=x1-x0,center=(x0+x1)/2;
   g.globalCompositeOperation='source-atop';g.fillStyle=team===0?'rgba(66,158,255,.93)':'rgba(245,76,68,.93)';
   // A compact upper-silhouette band, independent of the particular imported model.
   if(['rifle','mg','at','storm','cav'].includes(e.type)){g.fillRect(center-w*.24,y0+h*.16,w*.48,Math.max(3,h*.05));g.fillRect(center-w*.29,y0+h*.34,w*.58,Math.max(3,h*.045));}else{g.fillRect(center-w*.27,y0+h*.48,w*.54,Math.max(3,h*.065));}
   g.globalCompositeOperation='source-over';
  }
 }
 if(cache.size>=12)cache.delete(cache.keys().next().value);cache.set(k,cv);return cv;
}
function draw(g,type,dir,state,frame,scale,team=null){
 const cfg=registry.get(type),row=rows.indexOf(state);if(!cfg||row<0)return false;
 const e=request(type,dir);if(!e||e.state!=='ready')return false;
 const n=counts[state],f=((Math.floor(frame)%n)+n)%n,c=cfg.cell,s=scale*cfg.scale;
 if(!['fighter','bomber','zeppelin'].includes(type)&&(team===0||team===1)){try{g.drawImage(teamCell(e,row,f,team,state),-s/2,-s*cfg.anchor,s,s);return true;}catch(err){/* Keep original atlas if pixel access is unavailable. */}}
 g.drawImage(e.image,f*c,row*c,c,c,-s/2,-s*cfg.anchor,s,s);return true;
}
function adapt(type,legacy){
 if(!legacy||!registry.has(type))return legacy;
 const cached=adapters.get(type);if(cached?.legacy===legacy)return cached.wrapper;
 const wrapper=Object.freeze({...legacy,draw(g,d,s,f,scale=104,team=null){if(!draw(g,type,d,s,f,scale,team))legacy.draw(g,d,s,f,scale,team);}});adapters.set(type,{legacy,wrapper});return wrapper;
}
function status(type){
 const cfg=registry.get(type);return dirs.map((dir,d)=>({dir,state:!cfg||!cfg.urls[d]?'missing':entries.get(key(type,d))?.state||'unloaded'}));
}
root.GeneralGraphicsV2=Object.freeze({counts,dirs,register,request,draw,adapt,status,limits:Object.freeze({ready:MAX_READY,pilotReady:PILOT_READY,loading:MAX_LOADING})});
})(window);
