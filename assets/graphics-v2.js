/* GENERAL Graphics Engine V2 — pre-rendered sprite atlas loader.
   No combat logic; legacy renderer remains the fallback. */
(function(root){
'use strict';
const counts=Object.freeze({idle:4,walk:8,run:8,fire:6,death:8});
const dirs=Object.freeze(['N','NE','E','SE','S','SW','W','NW']);
const rows=Object.keys(counts), registry=new Map(), entries=new Map(), adapters=new Map(), MAX_READY=32, MAX_LOADING=2, PILOT_READY=8;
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
function draw(g,type,dir,state,frame,scale,team=null){
 const cfg=registry.get(type),row=rows.indexOf(state);if(!cfg||row<0)return false;
 let e=request(type,dir);if(!e||e.state!=='ready'){const d=normalize(dir);e=[...entries.values()].filter(v=>v.type===type&&v.state==='ready').sort((a,b)=>Math.min(Math.abs(a.d-d),8-Math.abs(a.d-d))-Math.min(Math.abs(b.d-d),8-Math.abs(b.d-d)))[0];if(!e)return false;e.last=++serial;}
 const n=counts[state],f=((Math.floor(frame)%n)+n)%n,c=cfg.cell,s=scale*cfg.scale;
 g.drawImage(e.image,f*c,row*c,c,c,-s/2,-s*cfg.anchor,s,s);return true;
}
function adapt(type,legacy){
 if(!legacy||(!registry.has(type)&&!root.GeneralV4Auto))return legacy;
 const cached=adapters.get(type);if(cached?.legacy===legacy)return cached.wrapper;
 const wrapper=Object.freeze({...legacy,draw(g,d,s,f,scale=104,team=null){if(root.GeneralV4Auto?.draw(g,type,d,s,f,scale,team))return;if(!draw(g,type,d,s,f,scale,team))legacy.draw(g,d,s,f,scale);}});adapters.set(type,{legacy,wrapper});return wrapper;
}
function status(type){
 const cfg=registry.get(type);return dirs.map((dir,d)=>({dir,state:!cfg||!cfg.urls[d]?'missing':entries.get(key(type,d))?.state||'unloaded'}));
}
root.GeneralGraphicsV2=Object.freeze({counts,dirs,register,request,draw,adapt,status,limits:Object.freeze({ready:MAX_READY,pilotReady:PILOT_READY,loading:MAX_LOADING})});
})(window);
