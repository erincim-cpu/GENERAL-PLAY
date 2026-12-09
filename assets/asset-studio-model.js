/* V4.5 — complete sixteen-unit prototype library. */
(function(){
'use strict';
const panel=document.createElement('section');panel.className='panel';panel.id='modelLab';
panel.innerHTML='<h2>V5.0 · 16 birlik 3B laboratuvarı</h2><p>GLB veya glTF + BIN + doku dosyalarını birlikte seç. Model ve animasyonlar cihazda kalır. WebGL2 ve ilk açılışta Three.js CDN bağlantısı gerekir. Modelin mevcut animasyon klipleri veya ayrı düğümlere dayalı deneysel tank hareketleri kullanılır.</p><label>Model ve bağlı dosyalar<input id="mFiles" type="file" multiple accept=".glb,.gltf,.bin,.png,.jpg,.jpeg,.webp"></label><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,180px),1fr));gap:12px;margin:12px 0"><div id="mCompareWrap" hidden><small>V2 · İçe aktarılmış atlas</small><canvas id="mCompareCanvas" width="512" height="512"></canvas><small id="mCompareNote"></small></div><div><small>V5.0 · 3B model</small><canvas id="mCanvas" width="512" height="512" style="max-width:440px;margin:0 auto"></canvas></div></div><div class="controls"><label style="flex-direction:row;align-items:center"><input id="mCompare" type="checkbox"> V2 ile karşılaştır</label><button id="mFindV2" type="button">V2 paket inceleme bölümüne git</button><label>İmha efekti yoğunluğu (%)<input id="mFX" type="range" min="0" max="100" value="70"></label></div><p><small>İmha efektleri 2B duman ve renk katmanlarıdır. PNG ve ZIP çıktısına da uygulanır. V2 karşılaştırması için aynı birliğin paketini yukarıdaki kalite kontrol bölümünde aç.</small></p><div class="controls"><label>Birlik<select id="mUnit"></select></label><label>Yön<select id="mDir"></select></label><label>Hareket<select id="mState"></select></label><label>Modelin ön yönü<select id="mFront"><option value="0">+Z</option><option value="90">+X</option><option value="180">−Z</option><option value="270">−X</option></select></label><label>Ölçek<input id="mZoom" type="range" min="50" max="125" value="100"></label></div><div class="controls"><label>Örnek tank<select id="mDemoSelect"><option value="light">11 · Hafif tank</option><option value="medium" selected>12 · Orta tank</option><option value="heavy">13 · Ağır tank</option></select></label><button id="mDemo" type="button">Dokulu V4 tankı aç</button><button id="mOldDemo" type="button">V3.8 test modelini aç</button><button id="mLineup" type="button">3 tankı karşılaştır</button><label>Piyade sınıfı<select id="mInfantrySelect"><option value="rifle">01 · Tüfekli piyade</option><option value="mg">02 · Makineli tüfekçi</option><option value="at">03 · Tanksavar piyade</option><option value="storm">04 · Taarruz piyade</option></select></label><button id="mInfantry" type="button">Seçili piyadeyi aç</button><label>Destek birliği<select id="mSupportSelect"><option value="cav">05 · Süvari</option><option value="gun">06 · Sahra topu</option><option value="mortar">07 · Havan</option><option value="atgun">08 · Tanksavar topu</option></select></label><button id="mSupport" type="button">Seçili destek birliğini aç</button><label>Araç ve hava birliği<select id="mVehicleSelect"><option value="aa">09 · Uçaksavar</option><option value="acar">10 · Zırhlı araç</option><option value="fighter">14 · Avcı uçağı</option><option value="bomber">15 · Bombardıman uçağı</option><option value="zeppelin">16 · Zeplin</option></select></label><button id="mVehicle" type="button">Seçili araç / hava birliğini aç</button></div><div id="mLineupWrap" hidden><p><small>Aynı açı, ortak ölçek ve ışık. V5.0 modellerinin sabit poz karşılaştırması.</small></p><div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px"><div><small>11 · Hafif</small><canvas id="mLineLight" width="512" height="512"></canvas></div><div><small>12 · Orta</small><canvas id="mLineMedium" width="512" height="512"></canvas></div><div><small>13 · Ağır</small><canvas id="mLineHeavy" width="512" height="512"></canvas></div></div></div><div id="mParts"></div><div id="mClips" class="controls"></div><div class="controls"><button id="mPlay" disabled>Oynat</button><button id="mStep" disabled>Sonraki kare</button><button id="mPng" disabled>512 px PNG</button><button id="mExport" disabled>8 yönlü ZIP oluştur</button><button id="mCancel" disabled>İptal</button></div><progress id="mProgress" max="272" value="0" style="width:100%;margin:8px 0"></progress><p id="mInfo"></p><p id="mStatus" role="status">Bir model seç.</p><small>Beş harekete ayrı klip veya geçerli parça hareketi ata. Eksik hareket varsa ZIP oluşturulmaz. 45° ortografik kamera, sabit merkez, şeffaf zemin, 512 px kaynak render, 256 px oyun hücresi. Parça adları önerilir; eksen ve bağlantılar elle doğrulanır. V4.1 tanklar özgün prosedürel 3B modellerdir: 512 px renk, pürüzlülük ve kabartı haritaları, farklı taret geometrileri ve hareketli paletler. Fotoğraf gerçekliği henüz onaylanmadı. V3.8 modelleri ayrıca açılabilir.</small>';
document.querySelector('main').insertBefore(panel,document.getElementById('videoPanel'));
const el=id=>document.getElementById(id),status=t=>el('mStatus').textContent=t;
const D=['N','NE','E','SE','S','SW','W','NW'],C={idle:4,walk:8,run:8,fire:6,death:8},S=Object.keys(C),L=['Bekleme','Yürüme','Koşma','Ateş','İmha'];
units.forEach((t,i)=>el('mUnit').add(new Option(String(i+1).padStart(2,'0')+' · '+names[i],t)));el('mUnit').value='mtank';
D.forEach((d,i)=>el('mDir').add(new Option(d,i)));el('mDir').value='3';S.forEach((s,i)=>el('mState').add(new Option(L[i],s)));
for(let i=0;i<S.length;i++){const label=document.createElement('label');label.textContent=L[i]+' klibi';const select=document.createElement('select');select.id='mClip-'+S[i];select.add(new Option('Atanmamış',''));label.append(select);el('mClips').append(label);}
let T,Loader,renderer,scene,camera,pivot,model,mixer,clips=[],frame=0,playing=false,busy=false,cancel=false,last=0,span=4,resources=[],action=null,identity=0,sourceName='',rig=null,lockedType=null;
const view=el('mCanvas').getContext('2d'),comparison=el('mCompareCanvas').getContext('2d'),baked=cv(512,512),bakeCtx=baked.getContext('2d',{willReadFrequently:true});
function ready(){const yes=!!model&&!busy;for(const id of ['mPlay','mStep','mPng'])el(id).disabled=!yes;el('mExport').disabled=!yes||!S.every(available);el('mDemo').disabled=el('mOldDemo').disabled=el('mLineup').disabled=el('mInfantry').disabled=el('mSupport').disabled=el('mVehicle').disabled=busy;el('mCancel').disabled=!busy||!model;}
function lock(on){busy=on;for(const x of panel.querySelectorAll('input,select'))x.disabled=on;el('mUnit').disabled=on||!!lockedType;ready();}
async function engine(){
 if(renderer)return;
 T=await import('three');Loader=(await import('three/addons/loaders/GLTFLoader.js')).GLTFLoader;
 const r=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});r.setPixelRatio(1);r.setSize(512,512,false);r.setClearColor(0,0);r.outputColorSpace=T.SRGBColorSpace;r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.05;
 const sc=new T.Scene();sc.add(new T.HemisphereLight(0xe5ecff,0x696052,2.0));const key=new T.DirectionalLight(0xfff2dd,3.1);key.position.set(-4,8,5);sc.add(key);const fill=new T.DirectionalLight(0xd7e6ff,1.4);fill.position.set(5,4,-4);sc.add(fill);
 try{const {RoomEnvironment}=await import('three/addons/environments/RoomEnvironment.js');const room=new RoomEnvironment();const pm=new T.PMREMGenerator(r);sc.environment=pm.fromScene(room,.04).texture;room.dispose();pm.dispose();}catch(e){/* direct lights remain available */}
 const cam=new T.OrthographicCamera(-2,2,2,-2,.01,1000);cam.position.set(0,100,100);cam.lookAt(0,0,0);
 const group=new T.Group();sc.add(group);renderer=r;scene=sc;camera=cam;pivot=group;
}
function dispose(o){if(!o)return;const seen=new Set();o.traverse(n=>{if(n.geometry&&!seen.has(n.geometry)){seen.add(n.geometry);n.geometry.dispose();}for(const m of (Array.isArray(n.material)?n.material:[n.material]))if(m&&!seen.has(m)){seen.add(m);for(const x of Object.values(m))if(x?.isTexture&&!seen.has(x)){seen.add(x);x.dispose();}m.dispose();}});}
function stop(){playing=false;el('mPlay').textContent='Oynat';}
function configCamera(zoom){const size=span/(zoom/100);camera.left=-size/2;camera.right=size/2;camera.top=size*330/512;camera.bottom=-size*182/512;camera.updateProjectionMatrix();}
function useRig(s){return el('mClip-'+s).value==='@rig';}
function getClip(s){const v=el('mClip-'+s).value;return v===''||v==='@rig'?null:clips[Number(v)];}
function available(s){return useRig(s)?['ltank','mtank','heavy'].includes(el('mUnit').value)&&!!rig?.can(s):!!getClip(s);}
function pose(s,f,di,front,zoom){
 if(action){action.stop();action=null;}if(rig)rig.restore();
 const clip=getClip(s);let tilt=0;
 if(clip){action=mixer.clipAction(clip);action.reset();action.setLoop(T.LoopOnce,1);action.clampWhenFinished=true;action.play();const n=C[s],loop=s==='idle'||s==='walk'||s==='run';mixer.setTime(clip.duration*(loop?f/n:f/(n-1)));}
 if(useRig(s)&&available(s))tilt=rig.apply(s,f,C[s]);
 pivot.rotation.set(0,Math.PI-di*Math.PI/4-front*Math.PI/180,tilt,'YXZ');configCamera(zoom);scene.updateMatrixWorld(true);renderer.render(scene,camera);
 const fx=['ltank','mtank','heavy'].includes(el('mUnit').value)?Number(el('mFX').value)/100:0;window.GeneralModelFX.paint(bakeCtx,renderer.domElement,s,f,C[s],fx);
}
function draw(){if(!model||busy)return;const s=el('mState').value;frame%=C[s];pose(s,frame,+el('mDir').value,+el('mFront').value,+el('mZoom').value);view.clearRect(0,0,512,512);view.drawImage(baked,0,0);drawComparison(s,frame,+el('mDir').value);el('mInfo').textContent=sourceName+' · '+D[+el('mDir').value]+' · '+(frame+1)+' / '+C[s]+' · '+clips.length+' klip · '+(getClip(s)?getClip(s).name:useRig(s)?(available(s)?'Deneysel parça hareketi':'Parça eşleme eksik'):'Klip atanmamış: sabit model');}
function drawComparison(s,f,di){const on=el('mCompare').checked;el('mCompareWrap').hidden=!on;if(!on)return;comparison.clearRect(0,0,512,512);const r=rec(el('mUnit').value,di);
 if(!r?.rows.has(s)){el('mCompareNote').textContent='Bu yön ve hareket için V2 atlası henüz açılmadı.';return;}
 comparison.drawImage(r.cv,f*128,S.indexOf(s)*128,128,128,0,0,512,512);el('mCompareNote').textContent=D[di]+' · '+L[S.indexOf(s)]+' · '+(f+1)+' / '+C[s]+' · İçe aktarılmış atlas, özgün boyut korunur.';
}
el('mFindV2').onclick=()=>{const target=document.getElementById('auditZip');if(target){$('unit').value=el('mUnit').value;changed();target.scrollIntoView({block:'center'});}};
window.addEventListener('studio-status',()=>{if(model&&!busy)drawComparison(el('mState').value,frame,+el('mDir').value);});
for(const id of ['mCompare','mFX'])el(id).addEventListener('input',draw);
function updateClips(){for(const s of S){const sel=el('mClip-'+s);sel.replaceChildren(new Option('Atanmamış',''),new Option('Deneysel tank parça hareketi','@rig'));clips.forEach((c,i)=>sel.add(new Option((c.name||'Klip '+(i+1))+' · '+c.duration.toFixed(2)+' sn',i)));const aliases={idle:/idle|stand|wait/i,walk:/walk|move/i,run:/run|sprint/i,fire:/fire|attack|shoot/i,death:/death|die|destroy/i};const i=clips.findIndex(c=>aliases[s].test(c.name));if(i>=0)sel.value=String(i);else if(rig?.can(s)&&['ltank','mtank','heavy'].includes(el('mUnit').value))sel.value='@rig';}}
el('mFiles').onchange=e=>{const fs=[...e.target.files];e.target.value='';loadModel(fs);};
async function loadModel(fs){
 if(!fs.length||busy)return;stop();lock(true);el('mCancel').disabled=true;let urls=[],incoming=null;
 try{
  const mains=fs.filter(f=>/\.(glb|gltf)$/i.test(f.name));if(mains.length!==1)throw Error('Tam bir GLB veya bir glTF modeli seç.');if(fs.reduce((a,f)=>a+f.size,0)>100*1024*1024)throw Error('Model paketi 100 MB sınırını aşıyor.');
  status('3B motor ve model açılıyor…');await engine();const map=new Map();
  for(const f of fs){if(map.has(f.name))throw Error('Aynı adlı bağlı dosya var.');const url=URL.createObjectURL(f);urls.push(url);map.set(f.name,url);}
  const manager=new T.LoadingManager();manager.setURLModifier(url=>{if(/^(data:|blob:)/i.test(url))return url;const name=decodeURIComponent(url.split(/[?#]/)[0].split('/').pop());if(!map.has(name))throw Error('Yerel bağlı dosya eksik: '+name);return map.get(name);});
  const main=mains[0],data=/\.glb$/i.test(main.name)?await main.arrayBuffer():await main.text();
  const gltf=await new Loader(manager).parseAsync(data,'');incoming=gltf.scene;incoming.updateMatrixWorld(true);
  installModel(gltf,main.name,urls);urls=[];incoming=null;
 }catch(err){if(incoming)dispose(incoming);status('Model açılamadı: '+err.message+' · Draco/KTX2 gibi özel sıkıştırmalar bu sürümde desteklenmez.');}finally{urls.forEach(URL.revokeObjectURL);lock(false);draw();}
}
function installModel(gltf,label,nextResources=[],typeLock=null){
 const incoming=gltf.scene;incoming.updateMatrixWorld(true);
  const box=new T.Box3().setFromObject(incoming,true),size=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3());if(box.isEmpty()||!Number.isFinite(size.length())||size.length()<1e-6)throw Error('Model geometrisi bulunamadı.');
  // Preserve original node transforms for animation. Normalize in a separate parent.
  const normalizer=new T.Group(),factor=3/Math.max(size.x,size.y,size.z);normalizer.scale.setScalar(factor);normalizer.position.set(-center.x*factor,-box.min.y*factor,-center.z*factor);normalizer.add(incoming);
  const h=size.y*factor,radius=Math.hypot(size.x,size.z)*factor/2;const nextSpan=Math.max(radius*2/.90,(h+radius)*Math.SQRT1_2/.60,radius*Math.SQRT1_2/.31,3.5);
  if(action){action.stop();action=null;}if(mixer)mixer.stopAllAction();if(rig){rig.dispose();rig=null;}if(model){pivot.remove(model);dispose(model);}resources.forEach(URL.revokeObjectURL);resources=nextResources;
  model=normalizer;pivot.add(model);mixer=new T.AnimationMixer(gltf.scene);clips=gltf.animations.filter(c=>Number.isFinite(c.duration)&&c.duration>0);span=nextSpan;sourceName=label;identity++;frame=0;lockedType=typeLock;if(typeLock)el('mUnit').value=typeLock;if(['rifle','mg','at','storm','cav','gun','mortar','atgun','aa','acar','fighter','bomber','zeppelin'].includes(typeLock)){el('mParts').textContent='Model Lock: aynı eklemli model ve ekipman beş klip boyunca korunur. Parçalı 3B prototiptir; skinned mesh değildir.';}else rig=window.GeneralModelParts.create(T,gltf.scene,el('mParts'),()=>{ready();draw();});updateClips();status('Model yüklendi. Klipleri, parça eşlemesini ve ön yönü kontrol et.'); 
}
el('mDemo').onclick=async()=>{if(busy)return;const k=el('mDemoSelect').value,t={light:'ltank',medium:'mtank',heavy:'heavy'}[k];if(!t)return;stop();lock(true);el('mCancel').disabled=true;let incoming=null;
 try{status('V4 dokulu model oluşturuluyor…');await engine();const gltf=window.GeneralV50Models.build(T,k);incoming=gltf.scene;el('mUnit').value=t;el('mFront').value='0';installModel(gltf,'V5.0 '+k+' · prosedürel',[],t);incoming=null;status('Dokulu V4 tank yüklendi. Yönleri ve hareketleri incele.');}
 catch(e){if(incoming)dispose(incoming);status('V4 model açılamadı: '+e.message);}finally{lock(false);draw();}
};
el('mInfantry').onclick=async()=>{
 if(busy)return;stop();lock(true);el('mCancel').disabled=true;let incoming=null;
 try{status('Eklemli piyade ve animasyon klipleri oluşturuluyor…');await engine();const k=el('mInfantrySelect').value;const gltf=window.GeneralV49Infantry.build(T,k);incoming=gltf.scene;el('mFront').value='0';installModel(gltf,'V4.9 · '+window.GeneralV49Infantry.variants[k].label,[],k);incoming=null;el('mState').value='walk';status(window.GeneralV49Infantry.variants[k].label+' yüklendi. Beş hazır klip ve sekiz yön seçilebilir.');}
 catch(e){if(incoming)dispose(incoming);status('Piyade açılamadı: '+e.message);}finally{lock(false);draw();}
};
el('mSupport').onclick=async()=>{
 if(busy)return;stop();lock(true);el('mCancel').disabled=true;let incoming=null;
 try{await engine();const k=el('mSupportSelect').value;const gltf=window.GeneralV50Support.build(T,k);incoming=gltf.scene;el('mFront').value='0';installModel(gltf,(k==='cav'?'V5.0 · ':'V4.4 · ')+window.GeneralV50Support.labels[k],[],k);incoming=null;el('mState').value='walk';status(window.GeneralV50Support.labels[k]+' yüklendi. Beş animasyon klibi ve sekiz yön seçilebilir.');}
 catch(e){if(incoming)dispose(incoming);status('Birlik açılamadı: '+e.message);}finally{lock(false);draw();}
};
el('mVehicle').onclick=async()=>{
 if(busy)return;stop();lock(true);el('mCancel').disabled=true;let incoming=null;
 try{await engine();const k=el('mVehicleSelect').value;const gltf=window.GeneralV45Units.build(T,k);incoming=gltf.scene;el('mFront').value='0';installModel(gltf,'V4.5 · '+window.GeneralV45Units.labels[k],[],k);incoming=null;el('mState').value='walk';status(window.GeneralV45Units.labels[k]+' yüklendi. Hava birimlerinde yürüme/koşma klipleri uçuş önizlemesidir.');}
 catch(e){if(incoming)dispose(incoming);status('Birlik açılamadı: '+e.message);}finally{lock(false);draw();}
};
el('mLineup').onclick=async()=>{
 if(busy)return;stop();lock(true);el('mCancel').disabled=true;
 let saved=null,oldVisible=true,ok=false;try{
 await engine();saved=[camera.left,camera.right,camera.top,camera.bottom];oldVisible=pivot.visible;pivot.visible=false;
 const size=5.8;camera.left=-size/2;camera.right=size/2;camera.top=size*330/512;camera.bottom=-size*182/512;camera.updateProjectionMatrix();
 const direction=+el('mDir').value;
 for(const [k,id] of [['light','mLineLight'],['medium','mLineMedium'],['heavy','mLineHeavy']]){
  const obj=window.GeneralV50Models.build(T,k).scene,holder=new T.Group();
  try{obj.updateMatrixWorld(true);const box=new T.Box3().setFromObject(obj,true);const center=box.getCenter(new T.Vector3());obj.position.set(-center.x,-box.min.y,-center.z);holder.add(obj);holder.rotation.y=Math.PI-direction*Math.PI/4;scene.add(holder);scene.updateMatrixWorld(true);renderer.render(scene,camera);const g=el(id).getContext('2d');g.clearRect(0,0,512,512);g.drawImage(renderer.domElement,0,0);}
  finally{scene.remove(holder);dispose(obj);}
 }
 el('mLineupWrap').hidden=false;ok=true;status('Üç tank aynı ölçek ve '+D[direction]+' yönünde karşılaştırılıyor. Yönü değiştirip tekrar karşılaştırabilirsin.');
 }catch(e){el('mLineupWrap').hidden=true;status('Karşılaştırma açılamadı: '+e.message);}
 finally{if(saved){[camera.left,camera.right,camera.top,camera.bottom]=saved;camera.updateProjectionMatrix();pivot.visible=oldVisible;}lock(false);draw();}
};
el('mOldDemo').onclick=async()=>{if(busy)return;const k=el('mDemoSelect').value,t={light:'ltank',medium:'mtank',heavy:'heavy'}[k];if(!t)return;stop();lock(true);el('mCancel').disabled=true;
 let b;try{status('Örnek model açılıyor…');const res=await fetch('models/v38-'+k+'-demo.gltf');if(!res.ok)throw Error('Örnek model bulunamadı.');b=await res.blob();}catch(e){status(e.message);}finally{lock(false);}
 if(!b)return;el('mUnit').value=t;el('mFront').value='0';await loadModel([new File([b],'v38-'+k+'-demo.gltf',{type:'model/gltf+json'})]);};
for(const id of ['mUnit','mDir','mState','mFront','mZoom',...S.map(s=>'mClip-'+s)])el(id).addEventListener('input',()=>{frame=0;ready();draw();});
el('mPlay').onclick=()=>{if(!model||busy)return;playing=!playing;el('mPlay').textContent=playing?'Duraklat':'Oynat';last=0;};
el('mStep').onclick=()=>{stop();frame=(frame+1)%C[el('mState').value];draw();};
el('mPng').onclick=()=>{if(model&&!busy)el('mCanvas').toBlob(b=>{if(b)download(b,'general-'+el('mUnit').value+'-'+D[+el('mDir').value]+'-'+el('mState').value+'-'+frame+'.png');},'image/png');};
el('mCancel').onclick=()=>{cancel=true;el('mCancel').disabled=true;};
el('mExport').onclick=async()=>{
 if(!model||busy||!S.every(available))return;stop();cancel=false;lock(true);const id=identity,t=el('mUnit').value,front=+el('mFront').value,zoom=+el('mZoom').value,files=[],p=el('mProgress');p.value=0;
 try{for(let di=0;di<8;di++){const atlas=cv(2048,1280),g=atlas.getContext('2d');for(let ri=0;ri<S.length;ri++){const s=S[ri];for(let f=0;f<C[s];f++){
  if(cancel||identity!==id)throw Error('İptal edildi. Paket kaydedilmedi.');pose(s,f,di,front,zoom);g.drawImage(baked,f*256,ri*256,256,256);p.value++;status(D[di]+' · '+s+' · '+p.value+'/272');await new Promise(ok=>setTimeout(ok,0));
 }}validate(atlas);const b=await blob(atlas,'image/webp');files.push({name:t+'/'+D[di]+'.webp',bytes:new Uint8Array(await b.arrayBuffer())});}
 if(cancel)throw Error('İptal edildi.');const z=zipStore(files);if(z.length>40*1024*1024)throw Error('ZIP 40 MB sınırını aşıyor.');download(new Blob([z],{type:'application/zip'}),'general-'+t+'-v50-model.zip');status('8 atlas / 272 hücre · şeffaflık ve kenar kontrolü geçti. Hareket ve yönlerin görsel onayı gerekli.');
 }catch(e){status('Dışa aktarılamadı: '+e.message+' · Kenar kesiliyorsa ölçeği küçült.');}finally{lock(false);draw();}
};
function tick(t){if(playing&&!busy&&model&&!document.hidden&&t-last>=125){last=t;frame=(frame+1)%C[el('mState').value];draw();}requestAnimationFrame(tick);}
ready();requestAnimationFrame(tick);
})();
