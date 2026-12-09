/* GENERAL V4.2 — original articulated rifle infantry game-art pilot.
   Joint hierarchy + five baked transform animation clips; no skinned human mesh. */
(function(root){
'use strict';
const counts=Object.freeze({idle:4,walk:8,run:8,fire:6,death:8});
const durations={idle:1.4,walk:1,run:.68,fire:.75,death:1.2};
const TAU=Math.PI*2;
function pose(state,t){
 const q=Math.max(0,Math.min(1,t)),a=q*TAU,moving=state==='walk'||state==='run',running=state==='run',death=state==='death',fire=state==='fire';
 const swing=running?.70:.42,fall=death?Math.min(1,q*1.45):0,impact=fire?Math.max(0,1-Math.abs(q-.35)/.19):0;
 const r={root:[0,.80+(moving?(running?.055:.025)*Math.sin(a*2)**2:0)-fall*.48,0],torso:[running?.17:0, moving?.06*Math.sin(a):0,death?-fall*1.42:0],
 head:[death?.20*fall:0,moving?.06*Math.sin(a):.035*Math.sin(a),0],
 upperL:[-.97+impact*.09,0,-.31],upperR:[-.88+impact*.10,0,.37],
 lowerL:[-1.18+impact*.12,0,0],lowerR:[-1.36+impact*.13,0,0],
 thighL:[moving?swing*Math.sin(a):0,0,0],thighR:[moving?-swing*Math.sin(a):0,0,0],
 shinL:[moving?Math.max(0,-Math.sin(a))*(running?1.10:.66):0,0,0],shinR:[moving?Math.max(0,Math.sin(a))*(running?1.10:.66):0,0,0],
 gun:[0,0,-impact*.06]};
 if(death){r.thighL[0]=-.34*fall;r.thighR[0]=.48*fall;r.shinL[0]=.51*fall;r.shinR[0]=.39*fall;r.upperL[2]-=.65*fall;r.upperR[2]+=.6*fall;r.lowerL[0]+=.9*fall;r.lowerR[0]+=.9*fall;}
 return r;
}
function build(T){
 const root=new T.Group();root.name='V42_Rifle';root.userData.generalVariant='rifle';
 const mat=(color,roughness=.85,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
 const coat=mat(0x777960),trouser=mat(0x5d604b),leather=mat(0x4e3d2b),boot=mat(0x302c26),skin=mat(0xbc9476),steel=mat(0x50574d,.57,.45),wood=mat(0x68492f),gun=mat(0x353b35,.52,.55),cloth=mat(0x929078);
 const ball=new T.SphereGeometry(1,16,12),box=new T.BoxGeometry(1,1,1),tube=new T.CylinderGeometry(.5,.5,1,12);
 function joint(name,parent,x=0,y=0,z=0){const n=new T.Group();n.name=name;n.position.set(x,y,z);parent.add(n);return n;}
 function part(name,parent,geo,material,x,y,z,sx,sy,sz){const n=new T.Mesh(geo,material);n.name=name;n.position.set(x,y,z);n.scale.set(sx,sy,sz);parent.add(n);return n;}
 const oval=(n,p,m,x,y,z,sx,sy,sz)=>part(n,p,ball,m,x,y,z,sx,sy,sz);
 const block=(n,p,m,x,y,z,sx,sy,sz)=>part(n,p,box,m,x,y,z,sx,sy,sz);
 const pelvis=joint('p_root',root,0,.80,0);
 oval('hips',pelvis,trouser,0,.025,0,.185,.13,.115);
 const torso=joint('p_torso',pelvis,0,.05,0);
 oval('jacket',torso,coat,0,.235,0,.226,.31,.14);
 block('belt',torso,leather,0,.075,0,.38,.055,.245);
 block('buckle',torso,steel,0,.075,.128,.07,.05,.018);
 block('pack',torso,cloth,0,.26,-.18,.29,.33,.15);
 for(const side of [-1,1]){block('strap',torso,leather,side*.123,.26,.13,.034,.36,.025);block('pouch',torso,leather,side*.12,.10,.145,.10,.10,.065);}
 const head=joint('p_head',torso,0,.54,0);
 oval('neck',head,skin,0,-.008,0,.065,.075,.061);
 oval('face',head,skin,0,.11,.015,.092,.125,.09);
 oval('nose',head,skin,0,.104,.103,.023,.030,.027);
 oval('helmet',head,steel,0,.185,-.005,.119,.081,.113);
 oval('helmet_brim',head,steel,0,.146,0,.132,.025,.126);
 for(const [suffix,side] of [['L',-1],['R',1]]){
  const thigh=joint('p_thigh'+suffix,pelvis,side*.108,0,0);
  oval('upper_leg',thigh,trouser,0,-.19,0,.093,.218,.09);
  const shin=joint('p_shin'+suffix,thigh,0,-.37,0);
  oval('lower_leg',shin,trouser,0,-.15,0,.071,.179,.066);
  block('boot',shin,boot,0,-.34,.055,.135,.145,.235);
  const arm=joint('p_upper'+suffix,torso,side*.202,.402,.015);
  oval('sleeve',arm,coat,0,-.123,0,.072,.155,.077);
  const fore=joint('p_lower'+suffix,arm,0,-.235,0);
  oval('forearm',fore,coat,0,-.105,0,.055,.125,.058);
  oval('hand',fore,skin,0,-.225,0,.047,.065,.048);
 }
 const weapon=joint('p_gun',torso,.055,.32,.25);
 // Fictional rifle silhouette only, with the visible stock/body fixed to the torso pose.
 block('wood_stock',weapon,wood,0,0,.07,.07,.085,.49);
 block('receiver',weapon,gun,0,.045,.20,.065,.055,.23);
 const barrel=part('rifle_silhouette',weapon,tube,gun,0,.045,.42,.031,.40,.031);barrel.rotation.x=Math.PI/2;
 const clips=Object.keys(counts).map(state=>{
  const n=counts[state],duration=durations[state],loop=['idle','walk','run'].includes(state),samples=loop?n+1:n;
  const times=Array.from({length:samples},(_,i)=>duration*i/(samples-1)),poses=times.map(t=>pose(state,t/duration)),tracks=[];
  const names={torso:'p_torso',head:'p_head',upperL:'p_upperL',upperR:'p_upperR',lowerL:'p_lowerL',lowerR:'p_lowerR',thighL:'p_thighL',thighR:'p_thighR',shinL:'p_shinL',shinR:'p_shinR'};
  tracks.push(new T.VectorKeyframeTrack('p_root.position',times,poses.flatMap(p=>p.root)));
  tracks.push(new T.VectorKeyframeTrack('p_gun.position',times,poses.flatMap(p=>[.055,.32,.25+p.gun[2]])));
  for(const [k,name] of Object.entries(names)){const values=poses.flatMap(p=>{const e=new T.Euler(...p[k],'XYZ'),q=new T.Quaternion().setFromEuler(e);return [q.x,q.y,q.z,q.w];});tracks.push(new T.QuaternionKeyframeTrack(name+'.quaternion',times,values));}
  return new T.AnimationClip(state,duration,tracks);
 });
 const initial=pose('idle',0);
 const lookup={torso:'p_torso',head:'p_head',upperL:'p_upperL',upperR:'p_upperR',lowerL:'p_lowerL',lowerR:'p_lowerR',thighL:'p_thighL',thighR:'p_thighR',shinL:'p_shinL',shinR:'p_shinR'};
 for(const [k,name] of Object.entries(lookup))root.getObjectByName(name).rotation.set(...initial[k],'XYZ');
 return {scene:root,animations:clips};
}
root.GeneralV42Infantry=Object.freeze({counts,pose,build});
})(window);