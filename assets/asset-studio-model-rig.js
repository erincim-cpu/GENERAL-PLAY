/* V3.8 — named-node rig mapping and authored tread paths; no geometry/UV inference. */
(function(root){
'use strict';
function guess(nodes){
 const name=n=>(n.name||'').toLowerCase().replace(/[^a-z0-9]+/g,'_');
 const find=re=>nodes.findIndex(n=>re.test(name(n)));
 const wheel=/wheel|roadwheel|idler|sprocket|teker/;
 const left=nodes.map((n,i)=>wheel.test(name(n))&&/(^|_)(left|l|sol)(_|$)/.test(name(n))?i:-1).filter(i=>i>=0);
 const right=nodes.map((n,i)=>wheel.test(name(n))&&/(^|_)(right|r|sag)(_|$)/.test(name(n))?i:-1).filter(i=>i>=0);
 return {turret:find(/(^|_)(turret|taret)(_|$)/),barrel:find(/(^|_)(barrel|namlu)(_|$)/),left,right};
}
const axisNames=['X','Y','Z'];
function treadPath(t,L,R){let d=((t%1+1)%1)*(4*L+2*Math.PI*R);if(d<2*L)return [d-L,R,0];d-=2*L;if(d<Math.PI*R){const a=d/R;return [L+R*Math.sin(a),R*Math.cos(a),a];}d-=Math.PI*R;if(d<2*L)return [L-d,-R,Math.PI];d-=2*L;const a=d/R;return [-L-R*Math.sin(a),-R*Math.cos(a),Math.PI+a];}
function trackMeta(n){const m=n.userData?.generalTread;return m&&['left','right'].includes(m.side)&&['phase','halfLength','radius','centerY','count'].every(k=>Number.isFinite(m[k]))&&m.halfLength>0&&m.radius>0&&m.count>0?m:null;}

function phases(state,f,n){const t=f/Math.max(1,n-1),cycle=f/n*Math.PI*2;
 return {yaw:state==='idle'?Math.sin(cycle)*.025:0,pitch:state==='fire'?Math.sin(Math.PI*t)*-.04:0,
 recoil:state==='fire'?[0,.025,.10,.13,.05,0][f]||0:0,
 wheel:state==='walk'?f/n*Math.PI*2:state==='run'?f/n*Math.PI*4:0,
 tilt:state==='death'?t*.20:0};}
function create(T,scene,container,onChange){
 const nodes=[];scene.traverse(n=>{if(n!==scene&&!n.isBone)nodes.push(n);});
 const originals=nodes.map(n=>({p:n.position.clone(),q:n.quaternion.clone(),s:n.scale.clone()}));
 const treads=nodes.map((n,i)=>({i,m:trackMeta(n)})).filter(x=>x.m);
 const guessed=guess(nodes),el=id=>container.querySelector('#'+id);
 container.innerHTML='<h3 style="font-size:16px">V3.8 · Parça ve palet eşleme</h3><p>Adlara göre öneri yapar. Eşleşmeleri ve yerel dönüş eksenlerini kontrol et. Tek parça modellerde otomatik ayırma yapılmaz.</p><div class="controls" id="rMap"></div><div class="controls" id="rAxes"></div><div class="controls"><label>Manuel taret (°)<input id="rYaw" type="range" min="-180" max="180" value="0"></label><label>Manuel namlu (°)<input id="rPitch" type="range" min="-20" max="30" value="0"></label><label>Geri tepme ölçeği<input id="rRecoil" type="range" min="0" max="100" value="35"></label></div><p id="rNote"></p><small>Yürüme/koşma: seçilen tekerler döner. Hazır generalTread yol verisi bulunan modellerde palet baklaları dolaşır. Sıradan tek parça palet otomatik ayrıştırılmaz. İmha taslağı tüm modelin yatmasıdır. Klip kullanıldığında bu kontroller uygulanmaz.</small>';
 function select(id,label,multi,values){const l=document.createElement('label');l.textContent=label;const s=document.createElement('select');s.id=id;s.multiple=multi;if(multi)s.size=4;else s.add(new Option('Seçilmedi','-1'));nodes.forEach((n,i)=>{const o=new Option((n.name||'(adsız)')+' · '+i,String(i));o.selected=values.includes(i);s.add(o);});if(!multi&&!values.length)s.value='-1';l.append(s);el('rMap').append(l);return s;}
 const turret=select('rTurret','Taret',false,guessed.turret<0?[]:[guessed.turret]),barrel=select('rBarrel','Namlu',false,guessed.barrel<0?[]:[guessed.barrel]),left=select('rLeft','Sol tekerler (çoklu)',true,guessed.left),right=select('rRight','Sağ tekerler (çoklu)',true,guessed.right);
 function axis(id,label,def,signs=false){const l=document.createElement('label');l.textContent=label;const s=document.createElement('select');s.id=id;for(const a of axisNames){s.add(new Option('+'+a,a));if(signs)s.add(new Option('-'+a,'-'+a));}s.value=def;l.append(s);el('rAxes').append(l);return s;}
 const yawAxis=axis('rYawAxis','Taret ekseni','Y',true),pitchAxis=axis('rPitchAxis','Namlu ekseni','X',true),recoilAxis=axis('rRecoilAxis','Namlu ileri ekseni','Z',true),wheelAxis=axis('rWheelAxis','Teker ekseni','X',true);
 const selected=s=>Array.from(s.selectedOptions).map(o=>+o.value).filter(i=>i>=0);
 function mapping(){return {turret:+turret.value,barrel:+barrel.value,left:selected(left),right:selected(right)};}
 function valid(m){const all=[m.turret,m.barrel,...m.left,...m.right].filter(i=>i>=0);return new Set(all).size===all.length;}
 function can(s){const m=mapping();if(!valid(m))return false;if(s==='idle'||s==='death')return true;if(s==='fire')return m.barrel>=0;if(s==='walk'||s==='run')return m.left.length>0&&m.right.length>0;return false;}
 function restore(){nodes.forEach((n,i)=>{const o=originals[i];n.position.copy(o.p);n.quaternion.copy(o.q);n.scale.copy(o.s);});}
 function vector(code){const a=new T.Vector3();a[code.replace('-','').toLowerCase()]=code.startsWith('-')?-1:1;return a;}
 function rotate(i,code,angle){if(i<0||!nodes[i])return;nodes[i].quaternion.multiply(new T.Quaternion().setFromAxisAngle(vector(code),angle));}
 function apply(s,f,n){
  const m=mapping();if(!valid(m))return 0;const p=phases(s,f,n);
  rotate(m.turret,yawAxis.value,p.yaw+Number(el('rYaw').value)*Math.PI/180);
  rotate(m.barrel,pitchAxis.value,p.pitch+Number(el('rPitch').value)*Math.PI/180);
  if(m.barrel>=0&&nodes[m.barrel]&&p.recoil){const b=nodes[m.barrel];const a=vector(recoilAxis.value).applyQuaternion(originals[m.barrel].q);b.position.addScaledVector(a,-p.recoil*Number(el('rRecoil').value)/100);}
  for(const i of [...m.left,...m.right])rotate(i,wheelAxis.value,p.wheel);
  for(const {i,m:meta} of treads){const travel=s==='walk'?5*f/n:s==='run'?11*f/n:0;const [z,y,a]=treadPath(meta.phase+travel/meta.count,meta.halfLength,meta.radius);const node=nodes[i];node.position.set(originals[i].p.x,meta.centerY+y,z);node.quaternion.setFromAxisAngle(vector('X'),a);}
  return p.tilt;
 }
 function refresh(){const m=mapping();el('rNote').textContent=valid(m)?'Taret: '+(m.turret>=0?'seçili':'yok')+' · Namlu: '+(m.barrel>=0?'seçili':'yok')+' · Sol/sağ teker: '+m.left.length+'/'+m.right.length+' · Hareketli palet baklası: '+treads.length:'Aynı düğüm birden fazla parçaya atanmış; düzelt.';onChange();}
 container.addEventListener('input',refresh);refresh();
 return {restore,apply,can,dispose(){container.removeEventListener('input',refresh);},mapping};
}
root.GeneralModelParts=Object.freeze({guess,phases,treadPath,create});
})(window);
