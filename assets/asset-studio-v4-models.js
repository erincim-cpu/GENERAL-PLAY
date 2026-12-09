/* GENERAL V4.0 — original procedural art models; no external model assets. */
(function(root){
'use strict';
const variants=Object.freeze({
 light:{w:.82,l:.86,h:.86,tw:.84,tl:.82,th:.84,wheels:5,paint:'#747d49',barrel:.84},
 medium:{w:1,l:1,h:1,tw:1,tl:1,th:1,wheels:6,paint:'#606d44',barrel:1},
 heavy:{w:1.16,l:1.14,h:1.12,tw:1.15,tl:1.10,th:1.12,wheels:7,paint:'#515c3b',barrel:1.18}
});
function rng(seed){return()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
function texture(T,color,kind){
 const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d'),rnd=rng(kind==='paint'?718:839);
 g.fillStyle=color;g.fillRect(0,0,512,512);
 const im=g.getImageData(0,0,512,512);for(let i=0;i<im.data.length;i+=4){const v=(rnd()-.5)*22;for(let j=0;j<3;j++)im.data[i+j]+=v;}g.putImageData(im,0,0);
 for(let i=0;i<950;i++){const x=rnd()*512,y=rnd()*512,r=1+rnd()*8;g.fillStyle=i%3===0?'rgba(23,22,17,.16)':'rgba(162,146,107,.095)';g.fillRect(x,y,r,1+rnd()*3);}
 for(let i=0;i<85;i++){const x=rnd()*512,y=rnd()*512;g.strokeStyle=i%3===0?'rgba(108,70,39,.45)':'rgba(190,185,151,.28)';g.lineWidth=.6+rnd();g.beginPath();g.moveTo(x,y);g.lineTo(x+rnd()*24-12,y+rnd()*5-2.5);g.stroke();}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t;
}
function build(T,key){
 const v=variants[key];if(!v)throw Error('Bilinmeyen tank sınıfı');
 const group=new T.Group();group.name='V4_'+key;
 const steel=new T.MeshStandardMaterial({map:texture(T,v.paint,'paint'),metalness:.48,roughness:.74});
 const dark=new T.MeshStandardMaterial({map:texture(T,'#343934','metal'),metalness:.7,roughness:.72});
 const edge=new T.MeshStandardMaterial({color:0x73766a,metalness:.75,roughness:.48});
 const rubber=new T.MeshStandardMaterial({color:0x272824,metalness:.05,roughness:.93});
 const glass=new T.MeshStandardMaterial({color:0x444c44,metalness:.3,roughness:.28});
 const boxGeo=new T.BoxGeometry(1,1,1),cylGeo=new T.CylinderGeometry(.5,.5,1,20);
 const wheelGeo=new T.CylinderGeometry(.5,.5,1,24);wheelGeo.rotateZ(Math.PI/2);
 function part(name,geo,mat,parent,x,y,z,sx=1,sy=1,sz=1){const m=new T.Mesh(geo,mat);m.name=name;m.position.set(x,y,z);m.scale.set(sx,sy,sz);parent.add(m);return m;}
 const box=(name,parent,mat,x,y,z,w,h,l)=>part(name,boxGeo,mat,parent,x,y,z,w,h,l);
 function joint(name,parent,x,y,z){const o=new T.Group();o.name=name;o.position.set(x,y,z);parent.add(o);return o;}
 // Bevelled armor prisms: matching bottom and top rings, planar UV mapping.
 function armor(name,parent,lower,upper,y0,y1,mat){
  const p=[],uv=[];function tri(a,b,c){for(const q of [a,b,c]){p.push(...q);uv.push((q[0]+q[2]*.4)*.7,q[1]+q[2]*.7);}}
  const lo=lower.map(([x,z])=>[x,y0,z]),hi=upper.map(([x,z])=>[x,y1,z]),n=lo.length;
  for(let i=1;i<n-1;i++){tri(hi[0],hi[i+1],hi[i]);tri(lo[0],lo[i],lo[i+1]);}
  for(let i=0;i<n;i++){const j=(i+1)%n;tri(lo[i],hi[i],hi[j]);tri(lo[i],hi[j],lo[j]);}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals();return part(name,geo,mat,parent,0,0,0);
 }
 steel.side=T.DoubleSide;dark.side=T.DoubleSide;
 const hull=joint('hull',group,0,0,0);hull.scale.set(v.w,v.h,v.l);
 const turret=joint('turret',hull,0,1.04,.06);
 const outline=(w,l,bevel)=>[[-w,-l+bevel],[-w+bevel,-l],[w-bevel,-l],[w,-l+bevel],[w,l-bevel],[w-bevel,l],[-w+bevel,l],[-w,l-bevel]];
 armor('lower_armor',hull,outline(.80,1.28,.16),outline(.83,1.29,.17),.39,.70,steel);
 armor('sloped_upper_armor',hull,outline(.84,1.28,.18),outline(.66,1.03,.20),.70,1.03,steel);
 box('engine_deck',hull,steel,0,1.055,-.67,1.12,.07,.63);
 for(let i=0;i<9;i++)box('vent_'+i,hull,dark,0,1.099,-.94+i*.062,.82,.025,.031);
 for(const side of [-1,1]){
  const tag=side<0?'left':'right';
  box('fender_'+tag,hull,steel,side*.94,.69,0,.43,.085,2.48);
  box('stowage_'+tag,hull,steel,side*.65,1.02,-.33,.19,.17,.65);
  for(let i=0;i<7;i++)box('edge_rivet',hull,edge,side*.66,1.06,-.81+i*.26,.035,.025,.035);
  for(let i=0;i<v.wheels;i++){
   const w=joint('wheel_'+tag+'_'+i,hull,side*1.02,.32,-1.03+i*2.06/(v.wheels-1));
   part('rubber_rim',wheelGeo,rubber,w,0,0,0,.21,.49,.49);
   part('hub',wheelGeo,steel,w,side*.115,0,0,.045,.36,.36);
   part('hub_cap',wheelGeo,edge,w,side*.146,0,0,.035,.12,.12);
   for(let k=0;k<5;k++){const a=k*Math.PI*2/5;box('hub_bolt',w,edge,side*.151,.126*Math.cos(a),.126*Math.sin(a),.028,.032,.032);}
  }
  const L=1.03,R=.30,count=48,step=(4*L+2*Math.PI*R)/count;
  for(let j=0;j<count;j++){
   const phase=j/count,[z,y,a]=root.GeneralModelParts.treadPath(phase,L,R);
   const shoe=joint('tread_'+tag+'_'+j,hull,side*.94,.32+y,z);shoe.rotation.x=a;
   shoe.userData.generalTread={phase,halfLength:L,radius:R,centerY:.32,count,side:tag};
   box('shoe',shoe,dark,0,0,0,.35,.065,step*.96);
   box('grip',shoe,edge,0,.034,0,.30,.023,step*.32);
  }
  const lamp=part('lamp',cylGeo,glass,hull,side*.51,.84,1.18,.12,.07,.12);lamp.rotation.x=Math.PI/2;
 }
 turret.scale.set(v.tw,v.th,v.tl);
 armor('turret_shell',turret,outline(.51,.50,.16),outline(.39,.40,.14),.04,.43,steel);
 part('turret_ring',cylGeo,dark,turret,0,.025,0,.91,.08,.91);
 part('commander_hatch',cylGeo,steel,turret,-.16,.48,-.12,.31,.08,.31);
 part('hatch_rim',cylGeo,edge,turret,-.16,.445,-.12,.34,.035,.34);
 box('sight',turret,glass,.16,.45,.12,.12,.07,.15);
 const barrel=joint('barrel',turret,0,.23,.48);
 box('mantlet',barrel,steel,0,0,.025,.35,.23,.22);
 const tube=part('gun_tube',cylGeo,dark,barrel,0,0,.46*v.barrel,.105,.91*v.barrel,.105);tube.rotation.x=Math.PI/2;
 const sleeve=part('sleeve',cylGeo,steel,barrel,0,0,.19,.15,.29,.15);sleeve.rotation.x=Math.PI/2;
 const tip=part('muzzle_detail',cylGeo,edge,barrel,0,0,.90*v.barrel,.13,.09,.13);tip.rotation.x=Math.PI/2;
 return {scene:group,animations:[]};
}
root.GeneralV4Models=Object.freeze({variants,build});
})(window);