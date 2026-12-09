/* V4.5 original vehicle and aviation game art, with five animation clips. */
(function(root){
'use strict';
const labels={aa:'Uçaksavar',acar:'Zırhlı araç',fighter:'Avcı uçağı',bomber:'Bombardıman uçağı',zeppelin:'Zeplin'};
const counts={idle:4,walk:8,run:8,fire:6,death:8},durations={idle:1.4,walk:1,run:.7,fire:.8,death:1.2};
function pose(type,state,t){
 const q=Math.max(0,Math.min(1,t)),a=q*Math.PI*2,move=state==='walk'||state==='run',fast=state==='run',air=['fighter','bomber','zeppelin'].includes(type),fall=state==='death'?q:0,k=state==='fire'?Math.max(0,1-Math.abs(q-.4)/.22):0;
 return {body:[0,(air?.045*Math.sin(a):move?.015*Math.sin(a*2):0)-fall*(air?.30:.04),0],
 roll:[air?fall*.55-k*.065:0,0,air?(move?.09*Math.sin(a):0)-fall*.70:fall*.18],
 turret:[0,state==='idle'?.055*Math.sin(a):0,0],equipment:[-k*.09,0,0],
 wheels:[move?a*(fast?2:1):0,0,0],
 prop:[0,0,a*(fast?2:1)],rudder:[0,.10*Math.sin(a),0],bay:[k*.52,0,0]};
}
function build(T,type){
 if(!labels[type])throw Error('Unknown unit');
 const scene=new T.Group();scene.name='V45_'+type;scene.userData.generalVariant=type;
 const material=(color,roughness=.78,metalness=.25)=>new T.MeshStandardMaterial({color,roughness,metalness});
 const paint=material(0x667253),dark=material(0x363b33,.64,.48),rim=material(0x858675,.54,.5),rubber=material(0x292b26,.95,0),glass=material(0x4b6267,.26,.25),fabric=material(0x858777,.92,0);
 const cube=new T.BoxGeometry(1,1,1),ball=new T.SphereGeometry(1,24,16),cyl=new T.CylinderGeometry(.5,.5,1,20),wheel=new T.CylinderGeometry(.5,.5,1,24);wheel.rotateZ(Math.PI/2);
 function j(n,p,x=0,y=0,z=0){const o=new T.Group();o.name=n;o.position.set(x,y,z);p.add(o);return o;}
 function m(n,p,g,mat,x,y,z,sx,sy,sz){const o=new T.Mesh(g,mat);o.name=n;o.position.set(x,y,z);o.scale.set(sx,sy,sz);p.add(o);return o;}
 const box=(n,p,mat,x,y,z,sx,sy,sz)=>m(n,p,cube,mat,x,y,z,sx,sy,sz),oval=(n,p,mat,x,y,z,sx,sy,sz)=>m(n,p,ball,mat,x,y,z,sx,sy,sz);
 const body=j('v_body',scene),roll=j('v_roll',body),rotations=[['roll',roll.name]];
 function animated(n,p,k,x,y,z){const o=j(n,p,x,y,z);rotations.push([k,n]);return o;}
 function tire(parent,side,z,id,r){const w=animated('v_wheel_'+id,parent,'wheels',side,r,z);m('tire',w,wheel,rubber,0,0,0,.18,r*2,r*2);m('hub',w,wheel,rim,Math.sign(side)*.10,0,0,.045,r*1.28,r*1.28);box('hub_mark',w,dark,Math.sign(side)*.13,r*.38,0,.027,.09,.04);}
 function prop(parent,x,y,z,id){const p=animated('v_prop_'+id,parent,'prop',x,y,z);box('blade',p,dark,0,0,0,.075,.66,.035);box('blade_tip',p,rim,0,.27,0,.077,.10,.038);oval('hub',p,rim,0,0,.025,.075,.075,.08);}
 if(type==='acar'){
  box('chassis',roll,dark,0,.42,0,1.13,.24,2.15);oval('armored_hull',roll,paint,0,.71,.04,.64,.35,1.06);
  box('hood',roll,paint,0,.75,.72,.83,.28,.68);box('visor',roll,glass,0,.94,.42,.68,.12,.10);
  for(const [i,z] of [-.75,.75].entries())for(const side of [-1,1])tire(roll,side*.64,z,i+'_'+side,.32);
  const turret=animated('v_turret',roll,'turret',0,1.02,-.15);m('turret_shell',turret,cyl,paint,0,.15,0,.65,.31,.65);
  const e=animated('v_equipment',turret,'equipment',0,.15,.31);box('front_silhouette',e,dark,0,0,.19,.07,.08,.43);
  for(const side of [-1,1])oval('lamp',roll,rim,side*.40,.66,1.04,.08,.08,.045);
 }else if(type==='aa'){
  box('platform',roll,paint,0,.38,0,1.16,.20,1.30);for(const side of [-1,1])tire(roll,side*.62,0,'aa_'+side,.30);
  for(const side of [-1,1]){const s=box('stabilizer',roll,dark,side*.52,.12,-.45,.13,.11,.92);s.rotation.y=side*.60;}
  const turret=animated('v_turret',roll,'turret',0,.49,0);m('turntable',turret,cyl,dark,0,.08,0,.85,.16,.85);
  const e=animated('v_equipment',turret,'equipment',0,.55,0);box('mount',e,paint,0,0,0,.49,.35,.45);
  for(const side of [-1,1]){const o=m('raised_silhouette',e,cyl,dark,side*.16,.31,.38,.095,.96,.095);o.rotation.x=.62;}
  box('shield',turret,paint,0,.39,.20,.74,.53,.07);
 }else if(type==='zeppelin'){
  oval('envelope',roll,fabric,0,.90,0,.57,.57,1.67);
  for(let i=0;i<9;i++)oval('envelope_seam',roll,rim,0,.90,-1.20+i*.30,.58*Math.sqrt(Math.max(.1,1-((-1.20+i*.30)/1.67)**2)),.58*Math.sqrt(Math.max(.1,1-((-1.20+i*.30)/1.67)**2)),.012);
  box('gondola',roll,dark,0,.25,.10,.36,.23,.78);box('windows',roll,glass,0,.30,.47,.28,.12,.06);
  for(const side of [-1,1]){box('engine_pod',roll,paint,side*.48,.47,-.30,.19,.20,.41);prop(roll,side*.48,.47,-.06,'z'+side);}
  const rudder=animated('v_rudder',roll,'rudder',0,.90,-1.42);box('vertical_fin',rudder,paint,0,.28,-.05,.075,.62,.45);box('horizontal_fin',rudder,paint,0,0,-.05,.96,.065,.45);
 }else{
  const b=type==='bomber',scale=b?1.26:1;
  oval('fuselage',roll,paint,0,.30,0,.20*scale,.22*scale,1.20*scale);
  oval('cockpit',roll,glass,0,.50,.14,.15*scale,.13*scale,.33*scale);
  for(const side of [-1,1]){
   const wing=box('main_wing',roll,paint,side*(b?1.03:.83),.29,.09,b?1.88:1.53,.095,b?.64:.56);wing.rotation.y=side*.10;
   const tail=box('tailplane',roll,paint,side*.36*scale,.36,-.96*scale,.70*scale,.065,.33*scale);tail.rotation.y=side*.13;
   if(b){oval('engine_nacelle',roll,dark,side*.72,.31,.32,.20,.19,.48);prop(roll,side*.72,.31,.78,'b'+side);}
  }
  if(!b)prop(roll,0,.30,1.21,'nose');
  if(b){const bay=animated('v_bay',roll,'bay',0,.13,-.18);box('underside_panel',bay,dark,0,-.025,.12,.22,.045,.42);}
  const rudder=animated('v_rudder',roll,'rudder',0,.40,-.99*scale);box('tail_fin',rudder,paint,0,.22,0,.065,.49,.37);
 }
 const clips=Object.keys(counts).map(state=>{
  const n=counts[state],loop=['idle','walk','run'].includes(state),duration=durations[state],samples=loop?n+1:n,times=Array.from({length:samples},(_,i)=>duration*i/(samples-1)),ps=times.map(t=>pose(type,state,t/duration));
  const tracks=[new T.VectorKeyframeTrack('v_body.position',times,ps.flatMap(p=>p.body))];
  for(const [k,name] of rotations){let last=null;const values=ps.flatMap(p=>{const q=new T.Quaternion().setFromEuler(new T.Euler(...p[k],'XYZ'));let v=[q.x,q.y,q.z,q.w];if(last&&v.reduce((s,x,i)=>s+x*last[i],0)<0)v=v.map(x=>-x);last=v;return v;});tracks.push(new T.QuaternionKeyframeTrack(name+'.quaternion',times,values));}
  return new T.AnimationClip(state,duration,tracks);
 });
 return {scene,animations:clips};
}
root.GeneralV45Units=Object.freeze({labels,counts,pose,build});
})(window);