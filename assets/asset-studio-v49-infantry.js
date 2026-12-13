/* GENERAL V4.9 — refined infantry geometry, two-joint hand placement and ankle animation.
   Joint hierarchy + five baked transform animation clips; no skinned human mesh. */
(function(root){
'use strict';
const counts=Object.freeze({idle:4,walk:8,run:8,fire:6,death:8});
const durations={idle:1.4,walk:1,run:.68,fire:.75,death:1.2};
const TAU=Math.PI*2;
const origins={rifle:[.055,.32,.25],mg:[.035,.29,.28],at:[.13,.49,.23],storm:[.055,.32,.23]};
const gripOffsets={rifle:[[-.025,.02,.22],[.025,-.025,-.045]],mg:[[-.05,.02,.21],[.035,-.045,-.06]],at:[[-.06,-.10,.15],[.025,-.12,-.10]],storm:[[-.025,.025,.14],[.025,-.04,-.04]]};
const sub=(a,b)=>a.map((x,i)=>x-b[i]),add=(a,b)=>a.map((x,i)=>x+b[i]),mul=(a,s)=>a.map(x=>x*s),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),norm=a=>Math.hypot(...a),unit=a=>mul(a,1/Math.max(1e-9,norm(a)));
function armSolve(shoulder,target,side){const L=.235,F=.225,delta=sub(target,shoulder),d=Math.min(L+F-.001,Math.max(Math.abs(L-F)+.001,norm(delta))),axis=unit(delta),along=(L*L-F*F+d*d)/(2*d),height=Math.sqrt(Math.max(0,L*L-along*along));const hint=[side*.8,-1,.12],bend=unit(sub(hint,mul(axis,dot(hint,axis))));const elbow=add(shoulder,add(mul(axis,along),mul(bend,height))),end=add(shoulder,mul(axis,d));return {upper:unit(sub(elbow,shoulder)),lower:unit(sub(end,elbow)),end,elbow};}
function arms(T,p,key,side){const idx=side<0?0:1,shoulder=[side*.202,.402,.015],target=add(add(origins[key],gripOffsets[key][idx]),p.gun);const a=armSolve(shoulder,target,side);const down=new T.Vector3(0,-1,0);const q1=new T.Quaternion().setFromUnitVectors(down,new T.Vector3(...a.upper)),q2=new T.Quaternion().setFromUnitVectors(down,new T.Vector3(...a.lower));return [q1,q1.clone().invert().multiply(q2)];}
const variants=Object.freeze({rifle:{label:'Tüfekli piyade',stride:1,bob:1,lean:0,coat:0x777960,pack:1},mg:{label:'Makineli tüfekçi',stride:.81,bob:.7,lean:.12,coat:0x686d56,pack:1.25},at:{label:'Tanksavar piyade',stride:.88,bob:.8,lean:.05,coat:0x77745d,pack:1.12},storm:{label:'Taarruz piyade',stride:1.12,bob:1.15,lean:.17,coat:0x646957,pack:.78}});
function pose(state,t,key='rifle'){
 const v=variants[key];if(!v)throw Error('Unknown infantry');
 const q=Math.max(0,Math.min(1,t)),a=q*TAU,moving=state==='walk'||state==='run',running=state==='run',death=state==='death',fire=state==='fire';
 const swing=(running?.70:.42)*v.stride,fall=death?Math.min(1,q*1.45):0,impact=fire?Math.max(0,1-Math.abs(q-.35)/.19):0;
 const r={root:[0,.80+(moving?(running?.055:.025)*v.bob*Math.sin(a*2)**2:0)-fall*.48,0],torso:[(running?.17:0)+v.lean, moving?.06*Math.sin(a):0,death?-fall*1.42:0],
 head:[death?.20*fall:0,moving?.06*Math.sin(a):.035*Math.sin(a),0],
 upperL:[-.97+impact*.09,0,-.31],upperR:[-.88+impact*.10,0,.37],
 lowerL:[-1.18+impact*.12,0,0],lowerR:[-1.36+impact*.13,0,0],
 thighL:[moving?swing*Math.sin(a):0,0,0],thighR:[moving?-swing*Math.sin(a):0,0,0],
 shinL:[moving?Math.max(0,-Math.sin(a))*(running?1.10:.66):0,0,0],shinR:[moving?Math.max(0,Math.sin(a))*(running?1.10:.66):0,0,0],
 gun:[0,0,-impact*.06]};
 // GRAPHICS 1.2: extend the planted-foot reference gait to all four infantry classes.
 if(!death){
  if(moving){
   const stride=(running?.72:.44)*v.stride;
   const phase=Math.sin(a);
   for(const [suffix,sign] of [['L',1],['R',-1]]){
    const step=phase*sign;
    r['thigh'+suffix][0]=stride*step;
    r['shin'+suffix][0]=Math.max(0,-step)*(running?1.22:.83);
   }
   // Solve the pelvis height from the longest leg's vertical reach.
   // The planted boot remains level; the other clears the ground.
   const reach=suffix=>.37*Math.cos(r['thigh'+suffix][0])+.31*Math.cos(r['thigh'+suffix][0]+r['shin'+suffix][0]);
   r.root[1]=.80+Math.max(reach('L'),reach('R'))-.68;
   r.torso[0]=(running?.22:.07)+v.lean;
   r.torso[1]=.075*Math.sin(a);
   r.torso[2]=.035*Math.cos(a);
   r.head[1]=-.045*Math.sin(a);
   r.gun[1]=-(key==='at'?.018:key==='mg'?.035:.055)+(running?.012:.006)*v.bob*Math.cos(a*2);
  }else if(fire){
   // Anticipation, sharp recoil, damped recovery; no combat timing changes.
   const kick=q<.20?0:q<.40?(q-.20)/.20:Math.exp(-8*(q-.40))*(1-q)/.60;
   const aim=Math.sin(Math.PI*q);
   r.gun[1]=(key==='at'?.012:.035)*aim;
   r.gun[2]=-.075*kick;
   r.torso[0]=v.lean-.055*kick;
   r.head[0]=.035*aim;
  }else{
   r.torso[0]=v.lean+.018*Math.sin(a);
   r.gun[1]=.006*Math.sin(a);
  }
 }
 if(death){r.thighL[0]=-.34*fall;r.thighR[0]=.48*fall;r.shinL[0]=.51*fall;r.shinR[0]=.39*fall;r.upperL[2]-=.65*fall;r.upperR[2]+=.6*fall;r.lowerL[0]+=.9*fall;r.lowerR[0]+=.9*fall;}
 if(key==='mg'){r.upperL[0]-=.16;r.upperR[0]-=.09;r.lowerL[0]+=.16;r.lowerR[0]+=.12;r.gun[2]*=.7;}
 if(key==='at'){r.upperL[0]-=.36;r.upperR[0]-=.40;r.lowerL[0]+=.28;r.lowerR[0]+=.20;r.gun[2]*=.35;}
 if(key==='storm'){r.upperL[0]+=.10;r.upperR[0]+=.11;r.lowerL[0]-=.13;r.lowerR[0]-=.12;r.gun[2]*=.85;}
 return r;
}
function build(T,key='rifle'){
 const v=variants[key];if(!v)throw Error('Unknown infantry');
 const root=new T.Group();root.name='V49_'+key;root.userData.generalVariant=key;
 const mat=(color,roughness=.85,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
 const coat=mat(v.coat),trouser=mat(0x5d604b),leather=mat(0x4e3d2b),boot=mat(0x302c26),skin=mat(0xbc9476),steel=mat(0x50574d,.57,.45),wood=mat(0x68492f),gun=mat(0x353b35,.52,.55),cloth=mat(0x929078);
 const ball=new T.SphereGeometry(1,24,16),box=new T.BoxGeometry(1,1,1),tube=new T.CylinderGeometry(.5,.5,1,16);
 const profile=points=>new T.LatheGeometry(points.map(([r,y])=>new T.Vector2(r,y)),24);
 const jacketGeo=profile([[0,-1],[.66,-.94],[.83,-.65],[.77,-.22],[.95,.28],[1,.65],[.73,.88],[.38,1],[0,1]]),limbGeo=profile([[0,-1],[.62,-.98],[.79,-.73],[.9,-.34],[1,.13],[.86,.66],[.61,.94],[0,1]]),helmetGeo=profile([[0,-.35],[1,-.35],[1,.06],[.90,.43],[.68,.76],[.36,.95],[0,1]]);
 const fabricCanvas=document.createElement('canvas');fabricCanvas.width=fabricCanvas.height=256;const fg=fabricCanvas.getContext('2d'),im=fg.getImageData(0,0,256,256);let seed=1979;for(let y=0;y<256;y++)for(let x=0;x<256;x++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const g=130+(seed/4294967296-.5)*24+((x+y)%4===0?18:0),i=(y*256+x)*4;im.data[i]=im.data[i+1]=im.data[i+2]=g;im.data[i+3]=255;}fg.putImageData(im,0,0);const fabricMap=new T.CanvasTexture(fabricCanvas);fabricMap.wrapS=fabricMap.wrapT=T.RepeatWrapping;for(const m of [coat,trouser,cloth]){m.bumpMap=fabricMap;m.bumpScale=.007;}
 function joint(name,parent,x=0,y=0,z=0){const n=new T.Group();n.name=name;n.position.set(x,y,z);parent.add(n);return n;}
 function part(name,parent,geo,material,x,y,z,sx,sy,sz){const n=new T.Mesh(geo,material);n.name=name;n.position.set(x,y,z);n.scale.set(sx,sy,sz);parent.add(n);return n;}
 const oval=(n,p,m,x,y,z,sx,sy,sz)=>part(n,p,ball,m,x,y,z,sx,sy,sz);
 const block=(n,p,m,x,y,z,sx,sy,sz)=>part(n,p,box,m,x,y,z,sx,sy,sz);
 const pelvis=joint('p_root',root,0,.80,0);
 oval('hips',pelvis,trouser,0,.025,0,.185,.13,.115);
 const torso=joint('p_torso',pelvis,0,.05,0);
 part('jacket',torso,jacketGeo,coat,0,.235,0,.226,.285,.14);
 for(const side of [-1,1]){block('jacket_pocket',torso,coat,side*.113,.29,.136,.105,.115,.018);block('jacket_flap',torso,coat,side*.113,.345,.151,.11,.032,.018);}
 for(let i=0;i<4;i++)oval('buckle',torso,leather,0,.17+i*.063,.145,.012,.012,.008);
 block('belt',torso,leather,0,.075,0,.38,.055,.245);
 block('buckle',torso,steel,0,.075,.128,.07,.05,.018);
 block('pack',torso,cloth,0,.26,-.18,.29*v.pack,.33*v.pack,.15*v.pack);
 for(const side of [-1,1]){block('strap',torso,leather,side*.123,.26,.13,.034,.36,.025);block('pouch',torso,leather,side*.12,.10,.145,.10,.10,.065);}
 const head=joint('p_head',torso,0,.54,0);
 oval('neck',head,skin,0,-.008,0,.065,.075,.061);
 oval('face',head,skin,0,.105,.015,.083,.116,.081);
 oval('face_jaw',head,skin,0,.048,.035,.065,.062,.062);
 for(const side of [-1,1]){oval('face_ear',head,skin,side*.084,.105,.007,.017,.032,.018);oval('face_brow',head,leather,side*.033,.131,.089,.020,.005,.007);}
 oval('nose',head,skin,0,.104,.103,.023,.030,.027);
 part('helmet',head,helmetGeo,steel,0,.162,-.005,.117,.106,.114);
 oval('helmet_brim',head,steel,0,.146,0,.132,.025,.126);
 for(const [suffix,side] of [['L',-1],['R',1]]){
  const thigh=joint('p_thigh'+suffix,pelvis,side*.108,0,0);
  part('upper_leg',thigh,limbGeo,trouser,0,-.18,0,.088,.205,.082);
  const shin=joint('p_shin'+suffix,thigh,0,-.37,0);
  part('lower_leg',shin,limbGeo,trouser,0,-.15,0,.069,.179,.066);
  const ankle=joint('p_ankle'+suffix,shin,0,-.31,0);
  oval('boot',ankle,boot,0,-.035,.052,.069,.072,.124);block('boot_sole',ankle,boot,0,-.092,.057,.137,.026,.235);
  const arm=joint('p_upper'+suffix,torso,side*.202,.402,.015);
  part('sleeve',arm,limbGeo,coat,0,-.113,0,.072,.137,.073);
  const fore=joint('p_lower'+suffix,arm,0,-.235,0);
  part('forearm',fore,limbGeo,coat,0,-.105,0,.055,.125,.058);
  oval('hand',fore,skin,0,-.225,0,.047,.065,.048);
 }
 const gunOrigin=origins[key];
 const weapon=joint('p_gun',torso,...gunOrigin);
 // Fictional equipment silhouettes for visual distinction only.
 if(key==='rifle'){
  block('wood_stock',weapon,wood,0,0,.07,.07,.085,.49);
  block('receiver',weapon,gun,0,.045,.20,.065,.055,.23);
  const barrel=part('rifle_silhouette',weapon,tube,gun,0,.045,.42,.031,.40,.031);barrel.rotation.x=Math.PI/2;
 }else if(key==='mg'){
  block('long_dark_equipment',weapon,gun,0,.02,.16,.12,.12,.62);
  block('rear_stock',weapon,wood,0,0,-.19,.09,.10,.25);
  block('equipment_box',weapon,steel,-.085,-.045,.16,.16,.19,.23);
  const shape=part('long_front_silhouette',weapon,tube,gun,0,.03,.56,.065,.41,.065);shape.rotation.x=Math.PI/2;
 }else if(key==='at'){
  const shape=part('shoulder_equipment_silhouette',weapon,tube,steel,0,.03,.13,.16,.86,.16);shape.rotation.x=Math.PI/2;
  block('equipment_grip',weapon,wood,0,-.11,.19,.08,.16,.10);
  block('backpack_roll',torso,cloth,0,.46,-.20,.34,.10,.14);
 }else{
  block('compact_equipment',weapon,gun,0,.04,.12,.095,.085,.36);
  block('short_stock',weapon,wood,0,0,-.12,.075,.10,.22);
  block('equipment_pouch',weapon,steel,0,-.075,.12,.095,.16,.13);
  const shape=part('short_front_silhouette',weapon,tube,gun,0,.04,.34,.04,.20,.04);shape.rotation.x=Math.PI/2;
  for(const side of [-1,1])block('extra_pouch',torso,leather,side*.16,.19,.15,.08,.16,.06);
 }
 const clips=Object.keys(counts).map(state=>{
  const n=counts[state],duration=durations[state],loop=['idle','walk','run'].includes(state),samples=loop?n+1:n;
  const times=Array.from({length:samples},(_,i)=>duration*i/(samples-1)),poses=times.map(t=>pose(state,t/duration,key)),tracks=[];
  const names={torso:'p_torso',head:'p_head',upperL:'p_upperL',upperR:'p_upperR',lowerL:'p_lowerL',lowerR:'p_lowerR',thighL:'p_thighL',thighR:'p_thighR',shinL:'p_shinL',shinR:'p_shinR'};
  tracks.push(new T.VectorKeyframeTrack('p_root.position',times,poses.flatMap(p=>p.root)));
  tracks.push(new T.VectorKeyframeTrack('p_gun.position',times,poses.flatMap(p=>[gunOrigin[0]+p.gun[0],gunOrigin[1]+p.gun[1],gunOrigin[2]+p.gun[2]])));
  for(const [k,name] of Object.entries(names)){const values=poses.flatMap(p=>{let q;if(state!=='death'&&/^(upper|lower)[LR]$/.test(k)){q=arms(T,p,key,k.endsWith('L')?-1:1)[k.startsWith('upper')?0:1];}else q=new T.Quaternion().setFromEuler(new T.Euler(...p[k],'XYZ'));return [q.x,q.y,q.z,q.w];});tracks.push(new T.QuaternionKeyframeTrack(name+'.quaternion',times,values));}
  for(const suffix of ['L','R']){const vals=poses.flatMap(p=>{const a=state==='death'?0:-p['thigh'+suffix][0]-p['shin'+suffix][0];const q=new T.Quaternion().setFromEuler(new T.Euler(a,0,0));return[q.x,q.y,q.z,q.w];});tracks.push(new T.QuaternionKeyframeTrack('p_ankle'+suffix+'.quaternion',times,vals));}
  return new T.AnimationClip(state,duration,tracks);
 });
 const initial=pose('idle',0,key);
 const lookup={torso:'p_torso',head:'p_head',upperL:'p_upperL',upperR:'p_upperR',lowerL:'p_lowerL',lowerR:'p_lowerR',thighL:'p_thighL',thighR:'p_thighR',shinL:'p_shinL',shinR:'p_shinR'};
 for(const [k,name] of Object.entries(lookup)){const node=root.getObjectByName(name);if(/^(upper|lower)[LR]$/.test(k))node.quaternion.copy(arms(T,initial,key,k.endsWith('L')?-1:1)[k.startsWith('upper')?0:1]);else node.rotation.set(...initial[k],'XYZ');}
 return {scene:root,animations:clips};
}
root.GeneralV49Infantry=Object.freeze({counts,variants,pose,build,armSolve});
})(window);