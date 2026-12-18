/* GENERAL Renderer 2.0 / optional two-army test adapter. No combat-state changes. */
(function(root){
'use strict';
const original=root.GeneralGraphicsV2,pilot=root.GeneralPilot;
if(!original||!pilot||root.GeneralRenderV2)return;
const types=['rifle','mg','at','storm','cav','gun','mortar','atgun','aa','acar','ltank','mtank','heavy','fighter','bomber','zeppelin'];
const dirs=['N','NE','E','SE','S','SW','W','NW'];
const counts={idle:4,walk:8,run:8,fire:6,death:8};const rows=Object.keys(counts);
const packs=[null,null],cache=new Map(),wrappers=new WeakMap();let enabled=false,loading=0,serial=0;
const key=(t,d,team)=>team+':'+t+'/'+dirs[d];
function clear(){for(const e of cache.values())if(e.url)URL.revokeObjectURL(e.url);cache.clear();}
async function install(team,file){
 if(team!==0&&team!==1)throw Error('Geçersiz ordu');if(!file||file.size>40*1024*1024)throw Error('Geçersiz ZIP boyutu');
 const zip=pilot.indexZip(new Uint8Array(await file.arrayBuffer()));if(zip.size!==128)throw Error('16 birlik ve 8 yön gerekli.');const pack=new Map();
 for(const t of types)for(const d of dirs){const k=t+'/'+d,e=zip.get(k);if(!e||e.method!==0||e.plain!==e.data.length||pilot.crc32(e.data)!==e.crc)throw Error('Paket doğrulanamadı: '+k);pack.set(k,new Blob([e.data],{type:'image/webp'}));}
 packs[team]=pack;clear();return pack.size;
}
function pump(){
 while(loading<2){const e=[...cache.values()].find(x=>x.state==='queued');if(!e)break;e.state='loading';loading++;const im=new Image();im.decoding='async';e.url=URL.createObjectURL(e.blob);
 const finish=ok=>{loading--;if(e.url){URL.revokeObjectURL(e.url);e.url=null;}if(cache.get(e.key)===e){e.state=ok?'ready':'failed';if(ok){e.image=im;e.last=++serial;}}trim();pump();};im.onload=()=>finish(im.naturalWidth===1024&&im.naturalHeight===640);im.onerror=()=>finish(false);im.src=e.url;
 }
}
function trim(){const ready=[...cache.values()].filter(x=>x.state==='ready').sort((a,b)=>a.last-b.last);while(ready.length>16)cache.delete(ready.shift().key);}
function request(t,d,team){const k=key(t,d,team);let e=cache.get(k);if(!e){const blob=packs[team]?.get(t+'/'+dirs[d]);if(!blob)return null;e={key:k,blob,state:'queued',last:++serial};cache.set(k,e);pump();}e.last=++serial;return e;}
function draw(ctx,t,d,state,frame,scale,team){
 if(!enabled||!types.includes(t)||!(team===0||team===1||typeof team==='boolean')||!Object.hasOwn(counts,state))return false;team=Number(team);d=((Math.round(d)%8)+8)%8;if(!Number.isFinite(d)||!Number.isFinite(frame)||!Number.isFinite(scale)||scale<=0)return false;
 const e=request(t,d,team);if(!e||e.state!=='ready')return false;const n=counts[state],f=state==='death'?Math.max(0,Math.min(n-1,Math.floor(frame))):((Math.floor(frame)%n)+n)%n;ctx.drawImage(e.image,f*128,rows.indexOf(state)*128,128,128,-scale/2,-scale*330/512,scale,scale);return true;
}
function adapt(type,legacy){const base=original.adapt(type,legacy);if(!base||!types.includes(type))return base;let m=wrappers.get(base);if(!m){m=new Map();wrappers.set(base,m);}if(m.has(type))return m.get(type);const w=Object.freeze({...base,draw(ctx,d,s,f,scale=104,team=null){if(!draw(ctx,type,d,s,f,scale,team))base.draw(ctx,d,s,f,scale,team);}});m.set(type,w);return w;}
root.GeneralGraphicsV2=Object.freeze({...original,adapt});
root.GeneralRenderV2=Object.freeze({install,draw,setEnabled(v){enabled=Boolean(v&&packs.every(Boolean));return enabled;},get enabled(){return enabled;},get loaded(){return packs.map(p=>p?.size||0);},clear(){enabled=false;packs.fill(null);clear();}});
function panel(){const target=document.getElementById('v2Panel');if(!target||document.getElementById('generalRenderV2'))return;const section=document.createElement('section');section.id='generalRenderV2';section.style.cssText='border-top:1px solid #a7cc8f;margin-top:12px;padding-top:8px';section.innerHTML='<b>Renderer 2.0 — iki ordu (geçici test)</b><p>BLUE ve RED ZIP paketlerini ayrı ayrı seçin. Mevcut grafik kayıtları değişmez.</p><label>Mavi ordu <input type="file" accept=".zip"></label><label>Kırmızı ordu <input type="file" accept=".zip"></label><div class="v2actions"><button type="button" disabled>Yeni grafikleri aç</button><button type="button">Eski grafiğe dön</button></div><p role="status">Paketler bekleniyor.</p>';target.append(section);const inputs=section.querySelectorAll('input'),buttons=section.querySelectorAll('button'),status=section.querySelector('[role=status]');
 inputs.forEach((input,team)=>{input.onchange=async()=>{const file=input.files[0];if(!file)return;input.disabled=true;status.textContent='Paket kontrol ediliyor…';try{await install(team,file);status.textContent='Mavi '+(packs[0]?'hazır':'bekliyor')+' · Kırmızı '+(packs[1]?'hazır':'bekliyor');}catch(e){status.textContent=e.message;}finally{input.disabled=false;input.value='';buttons[0].disabled=!packs.every(Boolean);}};});buttons[0].onclick=()=>{root.GeneralRenderV2.setEnabled(true);status.textContent='Renderer 2.0 aktif. Yüklenmeyen karelerde eski grafik kullanılır.';};buttons[1].onclick=()=>{root.GeneralRenderV2.setEnabled(false);status.textContent='Önceki grafik aktif.';};}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',panel);else panel();
})(window);
