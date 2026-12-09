/* V3.3 tank rig laboratory. Isolated preview; never overwrites imported V2 assets. */
(function(){
'use strict';
const R=window.GeneralTankRig;if(!R)return;
const p=document.createElement('section');p.className='panel';
p.innerHTML='<h2>V3.3 · Orta tank hareket laboratuvarı</h2><p>Bağımsız 3B parçaların 45° kamerada çalışan geometrik prototipi. Gerçekçi V2 dokusu değildir. Gövdeyi döndür, tareti ayrı nişanla, namluyu kaldır ve paletleri ayrı çalıştır. Savaş motorunu etkilemez.</p><canvas id="rigCanvas" width="512" height="512" style="max-width:420px;margin:12px auto" aria-label="Orta tank önizlemesi"></canvas><div class="controls" id="rigAngles"></div><div class="controls" style="margin-top:10px"><label>Animasyon<select id="rigState"><option value="idle">Bekleme</option><option value="walk">İlerleme</option><option value="run">Hızlı ilerleme</option><option value="fire">Ateş</option><option value="death">İmha</option></select></label><button id="rigPlay" type="button">Oynat</button><button id="rigNext" type="button">Sonraki kare</button><button id="rigReset" type="button">Sıfırla</button><button id="rigPng" type="button">512 px PNG indir</button></div><p id="rigStatus" role="status"></p><small>Palet hızı: negatif değer geri, pozitif ileri. Taret açısı gövdeye göre ölçülür. Geri tepme kaydırıcısı otomatik ateş hareketine eklenen manuel görsel kontroldür. Bu laboratuvar gerçekçi sprite paketi oluşturduğunu iddia etmez.</small>';
document.querySelector('main').insertBefore(p,document.getElementById('videoPanel'));
const el=id=>document.getElementById(id),ctx=el('rigCanvas').getContext('2d');
const specs=[['hullYaw','Gövde yönü',0,315,45,45,'°'],['turretYaw','Taret dönüşü',-180,180,5,0,'°'],['pitch','Namlu yükselişi',-10,25,1,5,'°'],['leftSpeed','Sol palet',-4,4,1,1,'×'],['rightSpeed','Sağ palet',-4,4,1,1,'×'],['recoil','Manuel geri tepme',0,100,5,0,'%']];
const inputs={};for(const [id,name,min,max,step,value,suffix] of specs){const l=document.createElement('label'),out=document.createElement('span'),inp=document.createElement('input');inp.type='range';inp.min=min;inp.max=max;inp.step=step;inp.value=value;inp.setAttribute('aria-label',name);l.append(out,inp);el('rigAngles').append(l);inputs[id]={inp,out,name,value,suffix};inp.addEventListener('input',()=>render());}
let frame=0,left=0,right=0,playing=false,last=0,dirty=false;
function value(k){return Number(inputs[k].inp.value)}
function state(){return el('rigState').value}
function render(){for(const {inp,out,name,suffix} of Object.values(inputs))out.textContent=name+' · '+inp.value+suffix;const s=state(),n=R.counts[s];frame%=n;const yaw=value('hullYaw'),recoil=value('recoil')/100,auto=s==='fire'?[0,.025,.10,.13,.05,0][frame]/.13:0;
 const im=R.render(yaw/45,s,frame,false,null,{hullYaw:yaw,turretYaw:value('turretYaw'),pitch:value('pitch'),leftTrack:left,rightTrack:right,recoil:Math.max(recoil,auto)});
 ctx.clearRect(0,0,512,512);ctx.drawImage(im,0,0);el('rigStatus').textContent=R.dirs[Math.round(yaw/45)%8]+' · '+(frame+1)+' / '+n+' kare · 512 × 512 · Prosedürel test modeli';}
function advance(){frame=(frame+1)%R.counts[state()];if(state()==='walk'||state()==='run'){const speed=state()==='run'?2:1;left=(left+value('leftSpeed')*speed/40)%1;right=(right+value('rightSpeed')*speed/40)%1;}render();}
function play(on){playing=on;el('rigPlay').textContent=on?'Duraklat':'Oynat';last=0;}
el('rigPlay').onclick=()=>play(!playing);el('rigNext').onclick=()=>{play(false);advance();};
el('rigState').onchange=()=>{frame=0;left=right=0;render();};
el('rigReset').onclick=()=>{play(false);for(const q of Object.values(inputs))q.inp.value=q.value;el('rigState').value='idle';frame=0;left=right=0;render();};
el('rigPng').onclick=()=>{el('rigCanvas').toBlob(b=>{if(!b)return;const url=URL.createObjectURL(b),a=document.createElement('a');a.href=url;a.download='12-orta-tank-v33-prototype-'+state()+'-'+frame+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),3000);},'image/png');};
function tick(t){if(playing&&!document.hidden&&t-last>=125){last=t;advance();}requestAnimationFrame(tick);}
render();requestAnimationFrame(tick);
})();
