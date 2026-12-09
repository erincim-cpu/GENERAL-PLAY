/* V3.5 material and lighting comparison, experimental export only. */
(function(){
'use strict';
const R=window.GeneralTankRig;if(!R)return;
const p=document.createElement('section');p.className='panel';
p.innerHTML='<h2>V3.5 · Tank malzeme ve hareket laboratuvarı</h2><p>Üç tank sınıfı, 45° sabit kamera, malzeme tabanlı ışık ve aşınma. V3.4 ile aynı pozda karşılaştır. Henüz fotoğraf gerçekliğinde PBR dokuları değildir. Gövdeyi döndür, tareti ayrı nişanla, namluyu kaldır ve paletleri ayrı çalıştır. Savaş motorunu etkilemez.</p><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,180px),1fr));gap:12px;margin:12px 0"><div id="rigClassicWrap"><small>V3.4 · Eski ışık</small><canvas id="rigClassic" width="512" height="512" aria-label="Eski tank ışıklandırması"></canvas></div><div><small>V3.5 · Yeni malzeme ve ışık</small><canvas id="rigCanvas" width="512" height="512" aria-label="Yeni tank ışıklandırması"></canvas></div></div><div class="controls"><label>Işık ortamı<select id="rigLight"><option value="studio">Stüdyo</option><option value="field">Saha</option><option value="overcast">Bulutlu</option></select></label><label>Aşınma <span id="rigWeatherValue">55%</span><input type="range" id="rigWeather" min="0" max="100" value="55"></label><label style="flex-direction:row;align-items:center"><input type="checkbox" id="rigCompare" checked> V3.4 karşılaştır</label></div><div class="controls"><label>Tank sınıfı<select id="rigModel"><option value="ltank">11 · Hafif tank</option><option value="mtank" selected>12 · Orta tank</option><option value="heavy">13 · Ağır tank</option></select></label><label style="flex-direction:row;align-items:center"><input type="checkbox" id="rigDetail" checked> Zırh ve aşınma detayları</label></div><div class="controls" id="rigAngles"></div><div class="controls" style="margin-top:10px"><label>Animasyon<select id="rigState"><option value="idle">Bekleme</option><option value="walk">İlerleme</option><option value="run">Hızlı ilerleme</option><option value="fire">Ateş</option><option value="death">İmha</option></select></label><button id="rigPlay" type="button">Oynat</button><button id="rigNext" type="button">Sonraki kare</button><button id="rigReset" type="button">Sıfırla</button><button id="rigPng" type="button">512 px PNG indir</button></div><p id="rigStatus" role="status"></p><div class="controls"><button id="rigExport" type="button">8 yönlü prototip ZIP indir</button><button id="rigCancel" type="button" disabled>İptal</button></div><progress id="rigProgress" max="272" value="0" style="width:100%;margin-top:10px"></progress><p id="rigExportStatus" role="status">Paket 272 kare içerir. Yalnızca seçilen tank için; oyun grafiğini kendiliğinden değiştirmez.</p><small>Palet hızı: negatif değer geri, pozitif ileri. Taret açısı gövdeye göre ölçülür. Geri tepme kaydırıcısı otomatik ateş hareketine eklenen manuel görsel kontroldür. Bu laboratuvar gerçekçi sprite paketi oluşturduğunu iddia etmez.</small>';
document.querySelector('main').insertBefore(p,document.getElementById('videoPanel'));
const el=id=>document.getElementById(id),ctx=el('rigCanvas').getContext('2d'),classicCtx=el('rigClassic').getContext('2d');
const specs=[['hullYaw','Gövde yönü',0,315,45,45,'°'],['turretYaw','Taret dönüşü',-180,180,5,0,'°'],['pitch','Namlu yükselişi',-10,25,1,5,'°'],['leftSpeed','Sol palet',-4,4,1,1,'×'],['rightSpeed','Sağ palet',-4,4,1,1,'×'],['recoil','Manuel geri tepme',0,100,5,0,'%']];
const inputs={};for(const [id,name,min,max,step,value,suffix] of specs){const l=document.createElement('label'),out=document.createElement('span'),inp=document.createElement('input');inp.type='range';inp.min=min;inp.max=max;inp.step=step;inp.value=value;inp.setAttribute('aria-label',name);l.append(out,inp);el('rigAngles').append(l);inputs[id]={inp,out,name,value,suffix};inp.addEventListener('input',()=>render());}
let frame=0,left=0,right=0,playing=false,last=0,exporting=false,cancel=false;
function value(k){return Number(inputs[k].inp.value)}
function state(){return el('rigState').value}
function model(){return el('rigModel').value}
function details(){return el('rigDetail').checked}
function settings(){return {model:model(),detail:details(),light:el('rigLight').value,weather:Number(el('rigWeather').value)/100};}
function render(){for(const {inp,out,name,suffix} of Object.values(inputs))out.textContent=name+' · '+inp.value+suffix;const s=state(),n=R.counts[s];frame%=n;const yaw=value('hullYaw'),recoil=value('recoil')/100,auto=s==='fire'?[0,.025,.10,.13,.05,0][frame]/.13:0;
 const opts={...settings(),hullYaw:yaw,turretYaw:value('turretYaw'),pitch:value('pitch'),leftTrack:left,rightTrack:right,recoil:Math.max(recoil,auto)};
 const im=R.render(yaw/45,s,frame,false,null,opts);
 el('rigWeatherValue').textContent=el('rigWeather').value+'%';el('rigClassicWrap').hidden=!el('rigCompare').checked;
 if(el('rigCompare').checked){classicCtx.clearRect(0,0,512,512);classicCtx.drawImage(R.render(yaw/45,s,frame,false,null,{...opts,shading:'classic'}),0,0);}
 ctx.clearRect(0,0,512,512);ctx.drawImage(im,0,0);el('rigStatus').textContent=R.dirs[Math.round(yaw/45)%8]+' · '+(frame+1)+' / '+n+' kare · 512 × 512 · Prosedürel test modeli';}
function advance(){frame=(frame+1)%R.counts[state()];if(state()==='walk'||state()==='run'){const speed=state()==='run'?2:1;left=(left+value('leftSpeed')*speed/40)%1;right=(right+value('rightSpeed')*speed/40)%1;}render();}
function play(on){playing=on;el('rigPlay').textContent=on?'Duraklat':'Oynat';last=0;}
el('rigPlay').onclick=()=>play(!playing);el('rigNext').onclick=()=>{play(false);advance();};
el('rigState').onchange=el('rigModel').onchange=()=>{frame=0;left=right=0;render();};el('rigDetail').onchange=el('rigLight').onchange=el('rigCompare').onchange=el('rigWeather').oninput=render;
el('rigReset').onclick=()=>{play(false);for(const q of Object.values(inputs))q.inp.value=q.value;el('rigState').value='idle';el('rigLight').value='studio';el('rigWeather').value='55';el('rigCompare').checked=true;frame=0;left=right=0;render();};
el('rigPng').onclick=()=>{el('rigCanvas').toBlob(b=>{if(!b)return;const url=URL.createObjectURL(b),a=document.createElement('a');a.href=url;a.download=model()+'-v35-prototype-'+state()+'-'+frame+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),3000);},'image/png');};
function exportControls(on){for(const control of p.querySelectorAll('button,select,input'))control.disabled=on;el('rigCancel').disabled=!on;}
el('rigCancel').onclick=()=>{cancel=true;el('rigCancel').disabled=true;};
el('rigExport').onclick=async()=>{
 if(exporting)return;exporting=true;cancel=false;play(false);exportControls(true);const t=model(),opts=settings(),files=[],csize=256,pr=el('rigProgress'),status=el('rigExportStatus');pr.value=0;
 try{
  for(let di=0;di<8;di++){
   const atlas=cv(csize*8,csize*5),g=atlas.getContext('2d');let ri=0;
   for(const [st,n] of Object.entries(R.counts)){
    for(let f=0;f<n;f++){
     if(cancel)throw Error('İşlem iptal edildi; paket kaydedilmedi.');
     const frame=R.render(di,st,f,false,null,{...opts,pitch:5});
     g.drawImage(frame,f*csize,ri*csize,csize,csize);
     pr.value++;status.textContent=t+' · '+R.dirs[di]+' · '+pr.value+'/272 kare';
     await new Promise(ok=>setTimeout(ok,0));
    }ri++;
   }
   validate(atlas);
   const b=await blob(atlas,'image/webp');
   files.push({name:t+'/'+R.dirs[di]+'.webp',bytes:new Uint8Array(await b.arrayBuffer())});
  }
  if(cancel)throw Error('İşlem iptal edildi; paket kaydedilmedi.');
  const z=zipStore(files);if(z.length>40*1024*1024)throw Error('Paket 40 MB sınırını aşıyor.');
  download(new Blob([z],{type:'application/zip'}),'general-'+t+'-v35-prototype.zip');
  status.textContent='272 kare · 8 atlas · 2048 × 1280 WebP. ZIP hazır; deneysel model. Oyuna yüklemek isteğe bağlı.';
 }catch(e){status.textContent=e.message;}finally{exporting=false;exportControls(false);}
};
function tick(t){if(playing&&!document.hidden&&t-last>=125){last=t;advance();}requestAnimationFrame(tick);}
render();requestAnimationFrame(tick);
})();
