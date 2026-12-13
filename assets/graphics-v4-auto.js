/* Automatic V4.5 sprite generation, lazy directional atlas cache.
   V4.51: coalesced scheduling and fair processing of pending atlases.
   V4.52: adjacent-direction atlas fallback prevents visual model switching during turns.
   V4.53: nearest same-team atlas for turns up to 90 degrees.
   V4.54: temporary mirrored same-team view for otherwise unsupported sharp turns.
   V4.55: angular-error-ranked normal/reflected fallback for smoother turns.
   V4.56: stable equal-angle fallback and one-shot frame clamping.
   V4.57: automatic WebGL context recovery, preserving ready and saved atlases.
   V4.58: seamless alternating tank tread cycle and eased turret/barrel recoil.
   Uses the exact model builders used by Asset Studio. No combat changes. */
(function(root){
'use strict';
const types=['rifle','mg','at','storm','cav','gun','mortar','atgun','aa','acar','ltank','mtank','heavy','fighter','bomber','zeppelin'];
const tank={ltank:'light',mtank:'medium',heavy:'heavy'},counts={idle:4,walk:8,run:8,fire:6,death:8},states=Object.keys(counts),C=128,MAX_READY=16,MAX_QUEUE=16;
const cache=new Map(),pending=new Map(),failed=new Set(),saved=new Set();const disk=root.GeneralV4Disk;let restored=0,generated=0,diskError='',diskEpoch=0;let scheduled=false,active=null,enabled=true,contextLost=false,error='',serial=0,epoch=0,enginePromise=null,engine=null,asset=null;
try{enabled=localStorage.getItem('general-graphics-choice')!=='v2';}catch(e){}
const teamId=t=>t===1||t===true?1:0,key=(t,d,team=0)=>t+':'+d+':'+teamId(team)+(['rifle','mg','at','storm'].includes(t)?':r49':tank[t]?':r58':t==='cav'?':r50':''),normalize=d=>((Math.round(d)%8)+8)%8;
const sleep=()=>new Promise(ok=>setTimeout(ok,0));
function notify(){root.dispatchEvent(new Event('general-v4-status'));}
function snapshot(){return {enabled,error,contextLost,ready:cache.size,types:new Set([...cache.values()].map(e=>e.type)).size,pending:pending.size,failed:failed.size,active:active?.type||null,saved:saved.size,restored,generated,diskError};}
function dispose(obj){if(!obj)return;const seen=new Set;obj.traverse(n=>{if(n.geometry&&!seen.has(n.geometry)){seen.add(n.geometry);n.geometry.dispose();}for(const m of Array.isArray(n.material)?n.material:[n.material])if(m&&!seen.has(m)){seen.add(m);for(const t of Object.values(m))if(t?.isTexture&&!seen.has(t)){seen.add(t);t.dispose();}m.dispose();}});}
function clearAsset(){if(asset){asset.mixer?.stopAllAction();engine?.pivot.remove(asset.holder);dispose(asset.source);asset=null;}}
function onContextLost(e){
 e.preventDefault();if(contextLost)return;
 contextLost=true;error='WebGL bağlamı geçici olarak kayboldu; hazır grafikler veya V2/V1 kullanılıyor.';
 epoch++;pending.clear();notify();
}
function onContextRestored(){
 if(!contextLost)return;
 contextLost=false;error='';failed.clear();
 if(enabled){request('rifle',3,0);request('rifle',7,1);}
 notify();
}
async function init(){
 if(engine)return engine;
 if(!enginePromise)enginePromise=(async()=>{
  const T=await import('three');
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});renderer.setPixelRatio(1);renderer.setSize(C,C,false);renderer.setClearColor(0,0);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
  const scene=new T.Scene();scene.add(new T.HemisphereLight(0xe5ecff,0x696052,2));const keyLight=new T.DirectionalLight(0xfff2dd,3.1);keyLight.position.set(-4,8,5);scene.add(keyLight);const fill=new T.DirectionalLight(0xd7e6ff,1.4);fill.position.set(5,4,-4);scene.add(fill);
  try{const {RoomEnvironment}=await import('three/addons/environments/RoomEnvironment.js');const room=new RoomEnvironment(),pm=new T.PMREMGenerator(renderer);scene.environment=pm.fromScene(room,.04).texture;room.dispose();pm.dispose();}catch(e){}
  const camera=new T.OrthographicCamera(-2,2,2,-2,.01,1000);camera.position.set(0,100,100);camera.lookAt(0,0,0);const pivot=new T.Group();scene.add(pivot);
  renderer.domElement.addEventListener('webglcontextlost',onContextLost);
  renderer.domElement.addEventListener('webglcontextrestored',onContextRestored);
  engine={T,renderer,scene,camera,pivot};return engine;
 })().catch(e=>{enginePromise=null;throw e;});
 return enginePromise;
}
function makeModel(T,type){
 if(tank[type])return root.GeneralV50Models.build(T,tank[type]);
 if(['rifle','mg','at','storm'].includes(type))return root.GeneralV49Infantry.build(T,type);
 if(['cav','gun','mortar','atgun'].includes(type))return root.GeneralV50Support.build(T,type);
 return root.GeneralV45Units.build(T,type);
}
function prepare(E,type,team){
 if(asset?.type===type&&asset.team===team)return asset;
 clearAsset();const {T,pivot,camera}=E,gltf=makeModel(T,type),source=gltf.scene;root.GeneralV48Palette.apply(T,source,type,team);source.updateMatrixWorld(true);
 const bounds=new T.Box3().setFromObject(source,true),size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3());
 if(bounds.isEmpty()||!Number.isFinite(size.length())||size.length()<1e-6){dispose(source);throw Error('Model geometrisi geçersiz');}
 const holder=new T.Group(),factor=3/Math.max(size.x,size.y,size.z);holder.scale.setScalar(factor);holder.position.set(-center.x*factor,-bounds.min.y*factor,-center.z*factor);holder.add(source);pivot.add(holder);
 const h=size.y*factor,radius=Math.hypot(size.x,size.z)*factor/2,span=Math.max(radius*2/.90,(h+radius)*Math.SQRT1_2/.60,radius*Math.SQRT1_2/.31,3.5);
 camera.left=-span/2;camera.right=span/2;camera.top=span*330/512;camera.bottom=-span*182/512;camera.updateProjectionMatrix();
 const mixer=gltf.animations.length?new T.AnimationMixer(source):null,clips=new Map(gltf.animations.map(c=>[c.name,c])),nodes=[];
 if(tank[type])source.traverse(n=>{if(n.name==='turret'||n.name==='barrel'||/^wheel_(left|right)_/.test(n.name)||n.userData?.generalTread)nodes.push({n,p:n.position.clone(),q:n.quaternion.clone()});});
 asset={type,team,source,holder,mixer,clips,nodes,span,action:null};return asset;
}
// Tank shoes alternate plain and grip meshes; even step counts keep the
// pattern identical at the loop boundary.
function tankTravel(s,f,n){return s==='walk'?6*f/n:s==='run'?12*f/n:0;}
function tankMotion(s,f,n){
 const t=f/Math.max(1,n-1),cy=f/n*Math.PI*2;
 const kick=s==='fire'?([0,.22,1,.58,.18,0][f]||0):0;
 return {yaw:s==='idle'?Math.sin(cy)*.035:0,pitch:s==='fire'?-kick*.055:0,
 recoil:kick*.085,wheel:s==='walk'?cy:s==='run'?cy*2:0,tilt:s==='death'?t*.20:0};
}
function pose(E,A,s,f,d){
 const {T,pivot,renderer,scene,camera}=E,n=counts[s];let tilt=0;
 if(A.action){A.action.stop();A.action=null;}
 if(A.mixer){const clip=A.clips.get(s);if(!clip)throw Error('Animasyon klibi eksik: '+s);A.action=A.mixer.clipAction(clip);A.action.reset();A.action.setLoop(T.LoopOnce,1);A.action.clampWhenFinished=true;A.action.play();A.mixer.setTime(clip.duration*(['idle','walk','run'].includes(s)?f/n:f/(n-1)));}
 else{
  const p=tank[A.type]?tankMotion(s,f,n):root.GeneralModelParts.phases(s,f,n);tilt=p.tilt;
  for(const {n:node,p:pos,q} of A.nodes){node.position.copy(pos);node.quaternion.copy(q);
   if(node.name==='turret')node.rotateY(p.yaw);
   else if(node.name==='barrel'){node.rotateX(p.pitch);node.position.z-=tank[A.type]?p.recoil:p.recoil*.35;}
   else if(node.userData?.generalTread){const m=node.userData.generalTread,travel=tankTravel(s,f,n),[z,y,a]=root.GeneralModelParts.treadPath(m.phase+travel/m.count,m.halfLength,m.radius);node.position.set(pos.x,m.centerY+y,z);node.rotation.set(a,0,0);}
   else node.rotateX(p.wheel);
  }
 }
 pivot.rotation.set(0,Math.PI-d*Math.PI/4,tilt,'YXZ');scene.updateMatrixWorld(true);renderer.render(scene,camera);
}
function trim(){while(cache.size>MAX_READY){const e=[...cache.values()].sort((a,b)=>a.last-b.last)[0];cache.delete(e.key);e.canvas.width=e.canvas.height=1;}}
async function refreshDisk(){if(!disk)return;try{const keys=await disk.list();saved.clear();for(const k of keys)saved.add(k);notify();}catch(e){diskError='Yerel kayıt kullanılamıyor.';notify();}}
async function restore(job){
 if(!disk)return false;
 try{const blob=await disk.get(job.key);if(!blob)return false;const url=URL.createObjectURL(blob);
 try{const image=await new Promise((ok,bad)=>{const im=new Image();im.onload=()=>ok(im);im.onerror=()=>bad(Error('Kayıt bozuk'));im.src=url;});
 if(image.naturalWidth!==C*8||image.naturalHeight!==C*5)throw Error('Kayıt boyutu hatalı');
 if(!enabled||job.epoch!==epoch)return false;
 const canvas=document.createElement('canvas');canvas.width=C*8;canvas.height=C*5;canvas.getContext('2d').drawImage(image,0,0);
 cache.set(job.key,{...job,canvas,last:++serial});saved.add(job.key);restored++;trim();return true;
 }catch(e){await disk.remove(job.key);saved.delete(job.key);return false;}finally{URL.revokeObjectURL(url);}
 }catch(e){diskError='Yerel kayıt okunamadı; grafik yeniden üretilecek.';return false;}
}
async function persist(job,canvas){if(!disk)return;const rev=diskEpoch;
 try{const blob=await new Promise(ok=>canvas.toBlob(ok,'image/png'));if(!blob||rev!==diskEpoch)return;await disk.put(job.key,blob);if(rev===diskEpoch)await refreshDisk();else await disk.remove(job.key);}catch(e){diskError='Yerel kayıt yapılamadı; oturum içi grafikler kullanılacak.';notify();}
}
async function resetDisk(){diskEpoch++;try{if(disk)await disk.clear();saved.clear();diskError='';notify();return true;}catch(e){diskError='Yerel kayıt silinemedi.';notify();return false;}}
async function build(job){
 if(await restore(job))return;
 if(!enabled||job.epoch!==epoch)return;
 if(error){failed.add(job.key);return;}
 const E=await init();if(!enabled||job.epoch!==epoch||error)return;
 const A=prepare(E,job.type,job.team),canvas=document.createElement('canvas');canvas.width=C*8;canvas.height=C*5;const g=canvas.getContext('2d',{willReadFrequently:true});
 let valid=false;
 for(const margin of ['cav','ltank','mtank','heavy'].includes(job.type)?[1.18]:[1,1.18,1.40]){const span=A.span*margin;E.camera.left=-span/2;E.camera.right=span/2;E.camera.top=span*330/512;E.camera.bottom=-span*182/512;E.camera.updateProjectionMatrix();g.clearRect(0,0,canvas.width,canvas.height);
 for(let row=0;row<states.length;row++){const s=states[row];for(let f=0;f<counts[s];f++){
  if(!enabled||job.epoch!==epoch||error){canvas.width=canvas.height=1;return;}
  pose(E,A,s,f,job.d);g.drawImage(E.renderer.domElement,f*C,row*C);await sleep();
 }}
 // Detect empty or clipped cells before exposing a new atlas.
 const pix=g.getImageData(0,0,canvas.width,canvas.height).data,W=canvas.width;
 valid=true;
 for(let row=0;row<states.length;row++)for(let f=0;f<counts[states[row]];f++){let solid=0,edge=0;for(let y=0;y<C;y++)for(let x=0;x<C;x++){const a=pix[((row*C+y)*W+f*C+x)*4+3];if(a>24){solid++;if(x===0||y===0||x===C-1||y===C-1)edge++;}}if(solid<8||edge>0)valid=false;}
 if(valid)break;
 }
 if(!valid){canvas.width=canvas.height=1;throw Error('Boş veya kenarı kesilmiş sprite: '+job.type);}
 if(!enabled||job.epoch!==epoch||error){canvas.width=canvas.height=1;return;}
 cache.set(job.key,{...job,canvas,last:++serial});trim();generated++;await persist(job,canvas);
}
function schedulePump(){
 if(scheduled||active||!enabled||!pending.size)return;
 scheduled=true;setTimeout(()=>{scheduled=false;void pump();},0);
}
async function pump(){
 if(active||!enabled||!pending.size)return;
 // Oldest surviving request first: busy units cannot indefinitely starve other atlases.
 const job=pending.values().next().value;pending.delete(job.key);active=job;notify();
 try{await build(job);}catch(e){if(job.epoch===epoch){failed.add(job.key);if(!engine){error='3B motor açılamadı: '+e.message;}else console.warn('V4 atlas fallback',job.key,e.message);}}
 finally{active=null;notify();if(enabled&&pending.size)schedulePump();else clearAsset();}
}
function request(type,d,team=0){if(!enabled||!types.includes(type))return;d=normalize(d);team=teamId(team);const k=key(type,d,team);if(contextLost&&!saved.has(k))return;if(cache.has(k)||failed.has(k)||active?.key===k)return;const old=pending.get(k);if(old){old.last=++serial;return;}if(pending.size>=MAX_QUEUE){const first=[...pending.values()].sort((a,b)=>a.last-b.last)[0];pending.delete(first.key);}pending.set(k,{key:k,type,d,team,epoch,last:++serial});schedulePump();}
// V4.55: choose the lowest angular error across same-team normal and mirrored
// candidates. Prefer a non-mirrored view at equal error; never exceed 90 degrees.
// Keep the same deterministic tie order across units and frames. Cache recency
// is for eviction only, not visual direction selection.
function bestFallback(type,d,team){
 for(let step=0;step<=2;step++){
  const directions=step===0?[d]:[normalize(d-step),normalize(d+step)];
  for(const flip of [false,true]){
   for(const facing of directions){
    const source=flip?normalize(-facing):facing;
    if((step===0&&!flip)||(flip&&source===facing))continue;
    const e=cache.get(key(type,source,team));
    if(e)return {e,flip};
   }
  }
 }
 return null;
}
function draw(g,type,d,s,f,scale,team=0){
 if(!enabled||!counts[s])return false;
 d=normalize(d);team=teamId(team);
 let e=cache.get(key(type,d,team)),flip=false;
 if(!e){
  request(type,d,team);
  const fallback=bestFallback(type,d,team);
  if(!fallback)return false;
  e=fallback.e;flip=fallback.flip;
 }
 e.last=++serial;
 const n=counts[s],i=Number.isFinite(f)?Math.floor(f):0;
 const frame=s==='fire'||s==='death'?Math.max(0,Math.min(n-1,i)):((i%n)+n)%n;
 const tuned=scale*({cav:1.10,ltank:.94,mtank:1,heavy:1.06}[type]||1);
 if(flip){g.save();g.scale(-1,1);}
 try{g.drawImage(e.canvas,frame*C,states.indexOf(s)*C,C,C,-tuned/2,-tuned*330/512,tuned,tuned);}
 finally{if(flip)g.restore();}
 return true;
}
function setEnabled(on){enabled=!!on;epoch++;pending.clear();failed.clear();if(on){if(!contextLost)error='';request('rifle',3,0);request('rifle',7,1);}try{localStorage.setItem('general-graphics-choice',enabled?'v4':'v2');}catch(e){}notify();}
root.GeneralV4Auto=Object.freeze({draw,request,setEnabled,snapshot,resetDisk,get enabled(){return enabled;}});
refreshDisk();if(enabled){request('rifle',3,0);request('rifle',7,1);}
})(window);