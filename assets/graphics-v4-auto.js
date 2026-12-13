/* Automatic V4.5 sprite generation, lazy directional atlas cache.
   Uses the exact model builders used by Asset Studio. No combat changes. */
(function(root){
'use strict';
const types=['rifle','mg','at','storm','cav','gun','mortar','atgun','aa','acar','ltank','mtank','heavy','fighter','bomber','zeppelin'];
const tank={ltank:'light',mtank:'medium',heavy:'heavy'},counts={idle:4,walk:8,run:8,fire:6,death:8},states=Object.keys(counts),C=128,MAX_READY=16,MAX_QUEUE=16;
const cache=new Map(),pending=new Map(),failed=new Set(),saved=new Set();const disk=root.GeneralV4Disk;let restored=0,generated=0,diskError='',diskEpoch=0;let active=null,enabled=true,error='',serial=0,epoch=0,enginePromise=null,engine=null,asset=null;
try{enabled=localStorage.getItem('general-graphics-choice')!=='v2';}catch(e){}
const teamId=t=>t===1||t===true?1:0,key=(t,d,team=0)=>t+':'+d+':'+teamId(team)+(['rifle','mg','at','storm'].includes(t)?':r49':['cav','ltank','mtank','heavy'].includes(t)?':r50':''),normalize=d=>((Math.round(d)%8)+8)%8;
const sleep=()=>new Promise(ok=>setTimeout(ok,0));
function notify(){root.dispatchEvent(new Event('general-v4-status'));}
function snapshot(){return {enabled,error,ready:cache.size,types:new Set([...cache.values()].map(e=>e.type)).size,pending:pending.size,failed:failed.size,active:active?.type||null,saved:saved.size,restored,generated,diskError};}
function dispose(obj){if(!obj)return;const seen=new Set;obj.traverse(n=>{if(n.geometry&&!seen.has(n.geometry)){seen.add(n.geometry);n.geometry.dispose();}for(const m of Array.isArray(n.material)?n.material:[n.material])if(m&&!seen.has(m)){seen.add(m);for(const t of Object.values(m))if(t?.isTexture&&!seen.has(t)){seen.add(t);t.dispose();}m.dispose();}});}
function clearAsset(){if(asset){asset.mixer?.stopAllAction();engine?.pivot.remove(asset.holder);dispose(asset.source);asset=null;}}
async function init(){
 if(engine)return engine;
 if(!enginePromise)enginePromise=(async()=>{
  const T=await import('three');
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});renderer.setPixelRatio(1);renderer.setSize(C,C,false);renderer.setClearColor(0,0);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
  const scene=new T.Scene();scene.add(new T.HemisphereLight(0xe5ecff,0x696052,2));const keyLight=new T.DirectionalLight(0xfff2dd,3.1);keyLight.position.set(-4,8,5);scene.add(keyLight);const fill=new T.DirectionalLight(0xd7e6ff,1.4);fill.position.set(5,4,-4);scene.add(fill);
  try{const {RoomEnvironment}=await import('three/addons/environments/RoomEnvironment.js');const room=new RoomEnvironment(),pm=new T.PMREMGenerator(renderer);scene.environment=pm.fromScene(room,.04).texture;room.dispose();pm.dispose();}catch(e){}
  const camera=new T.OrthographicCamera(-2,2,2,-2,.01,1000);camera.position.set(0,100,100);camera.lookAt(0,0,0);const pivot=new T.Group();scene.add(pivot);
  renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();error='WebGL bağlamı kayboldu; V2/V1 kullanılıyor.';epoch++;pending.clear();notify();});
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
function pose(E,A,s,f,d){
 const {T,pivot,renderer,scene,camera}=E,n=counts[s];let tilt=0;
 if(A.action){A.action.stop();A.action=null;}
 if(A.mixer){const clip=A.clips.get(s);if(!clip)throw Error('Animasyon klibi eksik: '+s);A.action=A.mixer.clipAction(clip);A.action.reset();A.action.setLoop(T.LoopOnce,1);A.action.clampWhenFinished=true;A.action.play();A.mixer.setTime(clip.duration*(['idle','walk','run'].includes(s)?f/n:f/(n-1)));}
 else{
  const p=root.GeneralModelParts.phases(s,f,n);tilt=p.tilt;
  for(const {n:node,p:pos,q} of A.nodes){node.position.copy(pos);node.quaternion.copy(q);
   if(node.name==='turret')node.rotateY(p.yaw);
   else if(node.name==='barrel'){node.rotateX(p.pitch);node.position.z-=p.recoil*.35;}
   else if(node.userData?.generalTread){const m=node.userData.generalTread,travel=s==='walk'?5*f/n:s==='run'?11*f/n:0,[z,y,a]=root.GeneralModelParts.treadPath(m.phase+travel/m.count,m.halfLength,m.radius);node.position.set(pos.x,m.centerY+y,z);node.rotation.set(a,0,0);}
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
async function pump(){
 if(active||!enabled||!pending.size)return;
 const job=[...pending.values()].sort((a,b)=>b.last-a.last)[0];pending.delete(job.key);active=job;notify();
 try{await build(job);}catch(e){if(job.epoch===epoch){failed.add(job.key);if(!engine){error='3B motor açılamadı: '+e.message;}else console.warn('V4 atlas fallback',job.key,e.message);}}
 finally{active=null;notify();if(enabled&&pending.size)setTimeout(pump,0);else clearAsset();}
}
function request(type,d,team=0){if(!enabled||!types.includes(type))return;d=normalize(d);team=teamId(team);const k=key(type,d,team);if(cache.has(k)||failed.has(k)||active?.key===k)return;const old=pending.get(k);if(old){old.last=++serial;return;}if(pending.size>=MAX_QUEUE){const first=[...pending.values()].sort((a,b)=>a.last-b.last)[0];pending.delete(first.key);}pending.set(k,{key:k,type,d,team,epoch,last:++serial});setTimeout(pump,0);}
/* Graphics & Animation 2.1: keep the same team's detailed model during small turns.
   Exact firing/death directions retain the existing fallback. No simulation changes. */
function nearbyAtlas(type,d,team){
 for(const offset of [-1,1]){
  const e=cache.get(key(type,normalize(d+offset),team));
  if(e)return e;
 }
 return null;
}
let groundShadow=null;
function drawGroundShadow(g,type,scale,state,frame){
 if(['fighter','bomber','zeppelin'].includes(type))return;
 if(!groundShadow){
  groundShadow=document.createElement('canvas');groundShadow.width=64;groundShadow.height=32;
  const x=groundShadow.getContext('2d');if(!x){groundShadow=null;return;}
  x.save();x.translate(32,16);x.scale(1,.45);
  const grad=x.createRadialGradient(0,0,2,0,0,31);
  grad.addColorStop(0,'rgba(16,13,8,0.38)');grad.addColorStop(.55,'rgba(16,13,8,0.24)');grad.addColorStop(1,'rgba(16,13,8,0)');
  x.fillStyle=grad;x.fillRect(-32,-36,64,72);x.restore();
 }
 const vehicle=['acar','ltank','mtank','heavy','gun','atgun','aa'].includes(type);
 const width=scale*(vehicle?.69:type==='cav'?.56:.34),height=width*.42;
 // The atlas foot anchor is at world y=0. Shadow stays under the ground unit.
 g.save();if(state==='death')g.globalAlpha*=Math.max(.25,1-frame*.09);
 g.drawImage(groundShadow,-width/2,-height/2+1,width,height);g.restore();
}
function draw(g,type,d,s,f,scale,team=0){
 if(!enabled||!counts[s]||!Number.isFinite(f)||!Number.isFinite(scale)||scale<=0)return false;
 d=normalize(d);team=teamId(team);let e=cache.get(key(type,d,team));
 if(!e){
  request(type,d,team);
  if(s==='idle'||s==='walk'||s==='run')e=nearbyAtlas(type,d,team);
  if(!e)return false;
 }
 e.last=++serial;
 const frame=((Math.floor(f)%counts[s])+counts[s])%counts[s];
 const tuned=scale*({cav:1.10,ltank:.94,mtank:1,heavy:1.06}[type]||1);
 drawGroundShadow(g,type,tuned,s,frame);
 g.drawImage(e.canvas,frame*C,states.indexOf(s)*C,C,C,-tuned/2,-tuned*330/512,tuned,tuned);return true;
}
function setEnabled(on){enabled=!!on;epoch++;pending.clear();failed.clear();if(on){error='';if(engine?.renderer.getContext().isContextLost()){clearAsset();engine=null;enginePromise=null;}request('rifle',3);}try{localStorage.setItem('general-graphics-choice',enabled?'v4':'v2');}catch(e){}notify();}
root.GeneralV4Auto=Object.freeze({draw,request,setEnabled,snapshot,resetDisk,get enabled(){return enabled;}});
refreshDisk();if(enabled){request('rifle',3,0);request('rifle',7,1);}
})(window);