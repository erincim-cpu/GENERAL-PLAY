/* V5.0 refined cavalry art and existing field-unit models. Art only. */
(function(root){
'use strict';
const counts={idle:4,walk:8,run:8,fire:6,death:8},durations={idle:1.4,walk:1,run:.7,fire:.8,death:1.2};
const labels={cav:'Süvari',gun:'Sahra topu',mortar:'Havan',atgun:'Tanksavar topu'};
const clamp=x=>Math.max(0,Math.min(1,x));
function pose(type,state,t){
 const q=clamp(t),a=q*Math.PI*2,move=state==='walk'||state==='run',fast=state==='run',fall=state==='death'?q:0,flash=state==='fire'?Math.max(0,1-Math.abs(q-.4)/.25):0;
 if(type==='cav'){
  const p={body:[0,1.02+(move?(fast?.055:.022)*Math.sin(a*2):0)-fall*.69,0],roll:[0,0,-fall*1.34],neck:[move?.12*Math.sin(a):-.035*Math.sin(a),0,0],rider:[(move?-.10*Math.sin(a):0)-flash*.16,0,fall*.25],tail:[.12*Math.sin(a),.20*Math.sin(a),0],riderArmL:[-.68-flash*.32,0,-.16],riderArmR:[-.70-flash*.36,0,.16]};
  for(let i=0;i<4;i++){const phase=(fast?[0,.55,Math.PI,Math.PI+.55]:[0,Math.PI,Math.PI*.5,Math.PI*1.5])[i],s=Math.sin(a+phase),lift=Math.max(0,-s);p['leg'+i]=[move?s*(fast?.68:.38):fall*(i%2?.6:-.6),0,0];p['shin'+i]=[move?lift*(fast?.90:.48):fall*.60,0,0];p['hoof'+i]=[move?-(p['leg'+i][0]+p['shin'+i][0])*.7:0,0,0];}
  return p;
 }
 return {body:[0,(move?.018*Math.sin(a*2):0)-fall*.06,0],roll:[0,0,fall*.19],wheelL:[move?a*(fast?2:1):0,0,0],wheelR:[move?a*(fast?2:1):0,0,0],equipment:[0,0,-flash*.065],tilt:[-flash*.065,0,fall*.12]};
}
function build(T,type){
 if(!labels[type])throw Error('Unknown unit');
 const scene=new T.Group();scene.name='V44_'+type;scene.userData.generalVariant=type;
 const mat=(color,roughness=.85,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
 const green=mat(0x697457,.7,.32),dark=mat(0x383d35,.62,.5),rim=mat(0x797b65,.65,.4),rubber=mat(0x30312a),cloth=mat(0x79775b),leather=mat(0x51412f),skin=mat(0xb38a68),horse=mat(0x74513b),mane=mat(0x392d25);
 const sphere=new T.SphereGeometry(1,type==='cav'?24:16,type==='cav'?16:12),cube=new T.BoxGeometry(1,1,1),cyl=new T.CylinderGeometry(.5,.5,1,20),wheel=new T.CylinderGeometry(.5,.5,1,24);wheel.rotateZ(Math.PI/2);
 function j(name,p,x=0,y=0,z=0){const n=new T.Group();n.name=name;n.position.set(x,y,z);p.add(n);return n;}
 function mesh(name,p,g,m,x,y,z,sx,sy,sz){const n=new T.Mesh(g,m);n.name=name;n.position.set(x,y,z);n.scale.set(sx,sy,sz);p.add(n);return n;}
 const oval=(n,p,m,x,y,z,sx,sy,sz)=>mesh(n,p,sphere,m,x,y,z,sx,sy,sz),box=(n,p,m,x,y,z,sx,sy,sz)=>mesh(n,p,cube,m,x,y,z,sx,sy,sz);
 const body=j('u_body',scene,0,type==='cav'?1.02:0,0),roll=j('u_roll',body);
 const rotations={roll:'u_roll'},positions={body:{name:'u_body',base:[0,0,0]}};
 if(type==='cav'){
  oval('horse_body',roll,horse,0,.13,0,.27,.30,.66);
  oval('horse_belly',roll,horse,0,-.015,-.02,.25,.23,.43);
  oval('horse_chest',roll,horse,0,.13,.43,.29,.36,.30);oval('horse_haunch',roll,horse,0,.15,-.43,.29,.34,.31);
  const neck=j('u_neck',roll,0,.25,.43);rotations.neck='u_neck';
  const n=oval('horse_neck',neck,horse,0,.28,.11,.17,.38,.19);n.rotation.x=.40;
  const head=oval('horse_head',neck,horse,0,.57,.28,.125,.19,.225);head.rotation.x=.25;oval('muzzle',neck,horse,0,.46,.44,.103,.092,.15);oval('horse_jaw',neck,horse,0,.45,.27,.115,.12,.15);
  for(const side of [-1,1]){oval('horse_nostril',neck,mane,side*.075,.48,.56,.028,.019,.014);box('bridle',neck,leather,side*.112,.51,.32,.022,.055,.27);}
  for(const side of [-1,1]){const ear=oval('ear',neck,horse,side*.088,.75,.23,.035,.105,.042);ear.rotation.z=side*.17;oval('eye',neck,mane,side*.132,.59,.31,.019,.023,.019);}
  oval('mane',neck,mane,0,.30,-.025,.08,.36,.095);
  const tail=j('u_tail',roll,0,.22,-.60);rotations.tail='u_tail';const tm=oval('tail',tail,mane,0,-.24,-.13,.072,.32,.085);tm.rotation.x=.5;
  for(let i=0;i<4;i++){const side=i%2?1:-1,z=i<2?.43:-.43;const l=j('u_leg'+i,roll,side*.19,-.06,z);rotations['leg'+i]=l.name;oval('horse_upper_leg',l,horse,0,-.18,0,i<2?.078:.105,.245,.093);
   oval('horse_knee',l,horse,0,-.42,0,.066,.075,.069);
   const sh=j('u_shin'+i,l,0,-.46,0);rotations['shin'+i]=sh.name;oval('horse_lower_leg',sh,horse,0,-.17,0,.045,.205,.045);const hoof=j('u_hoof'+i,sh,0,-.36,0);rotations['hoof'+i]=hoof.name;oval('horse_fetlock',hoof,horse,0,-.015,0,.045,.06,.045);box('hoof',hoof,mane,0,-.055,.025,.104,.09,.135);}
  box('saddle_blanket',roll,cloth,0,.39,-.07,.52,.07,.60);
  for(const side of [-1,1]){box('saddle_strap',roll,leather,side*.277,.17,-.05,.035,.43,.064);box('saddle_bag',roll,leather,side*.29,.30,-.35,.14,.20,.25);}oval('saddle',roll,leather,0,.43,-.07,.23,.10,.25);
  const rider=j('u_rider',roll,0,.46,-.05);rotations.rider=rider.name;
  oval('rider_coat',rider,cloth,0,.27,0,.18,.30,.12);oval('rider_head',rider,skin,0,.64,0,.093,.12,.09);oval('rider_helmet',rider,dark,0,.70,0,.13,.074,.13);
  box('rider_pack',rider,leather,0,.28,-.14,.25,.27,.12);
  for(const side of [-1,1]){const leg=oval('rider_leg',rider,cloth,side*.23,-.11,0,.087,.28,.08);leg.rotation.z=side*.45;box('rider_boot',rider,dark,side*.32,-.28,.10,.12,.17,.19);const armJoint=j('u_rider_arm'+(side<0?'L':'R'),rider,side*.18,.40,0);rotations[side<0?'riderArmL':'riderArmR']=armJoint.name;oval('rider_arm',armJoint,cloth,0,-.16,.11,.067,.20,.07);}
 }else{
  const platform=j('u_platform',roll);const e=j('u_equipment',platform,0,type==='mortar'?.35:.72,0);positions.equipment={name:e.name,base:[0,type==='mortar'?.35:.72,0]};
  const tilt=j('u_tilt',e);rotations.tilt=tilt.name;
  if(type==='mortar'){
   box('base_plate',platform,dark,0,.075,0,.79,.12,.78);const shape=mesh('angled_art_silhouette',tilt,cyl,green,0,.32,.16,.19,.85,.19);shape.rotation.x=.50;
   for(const side of [-1,1]){const s=box('support',platform,rim,side*.22,.27,.24,.075,.53,.075);s.rotation.z=side*.42;}box('equipment_crate',platform,cloth,.47,.18,-.24,.26,.30,.35);
  }else{
   const at=type==='atgun';box('carriage',platform,green,0,.46,0,.80,.24,.65);
   for(const side of [-1,1]){const tag=side<0?'L':'R',w=j('u_wheel'+tag,platform,side*.49,.40,0);rotations['wheel'+tag]=w.name;
    mesh('wheel_tire',w,wheel,rubber,0,0,0,.19,.78,.78);mesh('wheel_hub',w,wheel,green,side*.105,0,0,.04,.57,.57);for(let i=0;i<6;i++){const a=i*Math.PI/3;box('hub_mark',w,rim,side*.135,.20*Math.cos(a),.20*Math.sin(a),.035,.045,.045);}
    const support=box('rear_support',platform,green,side*.21,.20,-.64,.13,.13,1.21);support.rotation.y=side*.22;}
   if(at){box('wide_shield',tilt,green,0,.14,.03,1.06,.74,.10);box('upper_shield',tilt,green,0,.51,.01,.84,.09,.11);}else{box('compact_shield',tilt,green,0,.12,.03,.82,.53,.11);}
   const shape=mesh('fictional_front_silhouette',tilt,cyl,dark,0,.12,.52,at?.13:.18,at?1.34:1.05,at?.13:.18);shape.rotation.x=Math.PI/2;
  }
 }
 const init=pose(type,'idle',0);for(const [k,name] of Object.entries(rotations))scene.getObjectByName(name).rotation.set(...(init[k]||[0,0,0]),'XYZ');
 const clips=Object.keys(counts).map(state=>{const n=counts[state],loop=['idle','walk','run'].includes(state),duration=durations[state],samples=loop?n+1:n,times=Array.from({length:samples},(_,i)=>duration*i/(samples-1)),ps=times.map(t=>pose(type,state,t/duration)),tracks=[];
  for(const [k,name] of Object.entries(rotations)){tracks.push(new T.QuaternionKeyframeTrack(name+'.quaternion',times,ps.flatMap(p=>{const q=new T.Quaternion().setFromEuler(new T.Euler(...(p[k]||[0,0,0]),'XYZ'));return[q.x,q.y,q.z,q.w];})));}
  for(const [k,{name,base}] of Object.entries(positions))tracks.push(new T.VectorKeyframeTrack(name+'.position',times,ps.flatMap(p=>(p[k]||[0,0,0]).map((v,i)=>v+base[i]))));
  return new T.AnimationClip(state,duration,tracks);
 });
 return {scene,animations:clips};
}
root.GeneralV50Support=Object.freeze({labels,counts,pose,build});
})(window);