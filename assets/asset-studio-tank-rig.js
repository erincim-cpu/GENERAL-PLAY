/* Asset Studio V3.5 — material-aware CPU shading, procedural tank geometry. No gameplay hooks. */
(function(root){
'use strict';
const N=512,ANCHOR=330,S=98,E=Math.SQRT1_2,TAU=Math.PI*2;
const counts=Object.freeze({idle:4,walk:8,run:8,fire:6,death:8});
const dirs=Object.freeze(['N','NE','E','SE','S','SW','W','NW']);
const models=Object.freeze({
 ltank:Object.freeze({w:.82,l:.84,h:.90,tw:.87,tl:.89,th:.86,barrel:.84,wheels:5,paint:[108,116,83]}),
 mtank:Object.freeze({w:1,l:1,h:1,tw:1,tl:1,th:1,barrel:1,wheels:6,paint:[91,105,76]}),
 heavy:Object.freeze({w:1.16,l:1.12,h:1.12,tw:1.15,tl:1.12,th:1.07,barrel:1.12,wheels:7,paint:[82,91,69]})
});
function noise(x,y,z,k=0){let h=Math.imul(Math.round(x*1000)+7919*k,73856093)^Math.imul(Math.round(y*1000),19349663)^Math.imul(Math.round(z*1000),83492791);h=Math.imul(h^(h>>>16),0x45d9f3b);return ((h^(h>>>16))>>>0)/4294967295;}
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,s)=>a.map(v=>v*s),dot=(a,b)=>a.reduce((r,v,i)=>r+v*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=a=>mul(a,1/(Math.hypot(...a)||1));
const mix=(a,b,t)=>add(mul(a,1-t),mul(b,t));
const lighting=Object.freeze({studio:Object.freeze({key:[-.55,-.38,.75],fill:.35,power:1.03,warm:0}),field:Object.freeze({key:[-.68,.20,.70],fill:.27,power:1.14,warm:.055}),overcast:Object.freeze({key:[-.25,-.20,.95],fill:.55,power:.72,warm:-.035})});
const sat=x=>Math.max(0,Math.min(1,x));
const linear=x=>Math.pow(sat(x/255),2.2);
function material(col,paint){
 if(col[0]>220&&col[1]>140&&col[2]<180)return {metal:0,rough:.7,emissive:true};
 if(col===paint)return {metal:.12,rough:.76};
 if(col[0]<48&&col[1]<52)return {metal:.55,rough:.91};
 if(col[0]<80&&col[1]<84)return {metal:.68,rough:.56};
 if(col[0]>110&&col[0]>col[1]+20)return {metal:.08,rough:.92};
 return {metal:.36,rough:.67};
}
// Cook–Torrance-inspired local illumination, not a full PBR renderer.
function shade(col,normal,view,light,preset,mat,wear=0,grain=0){
 if(mat.emissive)return col.map(x=>Math.round(x));
 const nv=Math.max(.001,dot(normal,view)),nl=Math.max(0,dot(normal,light)),half=norm(add(light,view)),nh=sat(dot(normal,half)),vh=sat(dot(view,half));
 const rough=Math.max(.18,Math.min(.99,mat.rough+wear*.12)),a=rough*rough,a2=a*a;
 const den=nh*nh*(a2-1)+1,D=a2/(Math.PI*den*den),k=(rough+1)**2/8;
 const G=(nv/(nv*(1-k)+k))*(nl/(nl*(1-k)+k));
 const ambient=preset.fill*(.67+.33*Math.max(0,normal[2]));
 return col.map((channel,i)=>{
  const albedo=linear(channel)*(1-wear*.10),f0=.04*(1-mat.metal)+albedo*mat.metal;
  const F=f0+(1-f0)*(1-vh)**5,spec=Math.min(.55,D*G*F/Math.max(.005,4*nv*nl));
  const direct=((1-mat.metal)*(1-F)*albedo+spec)*nl*preset.power;
  const warm=1+preset.warm*(i===0?1:i===2?-1:0);
  const radiance=Math.max(0,(ambient*albedo+direct)*warm);
  return Math.max(0,Math.min(255,Math.round(Math.pow(radiance,1/2.2)*255+grain+4)));
 });
}
const colors={cloth:[119,113,79],seam:[87,82,59],pants:[108,105,75],leather:[84,65,44],strap:[139,112,72],pack:[138,122,85],roll:[154,141,108],boot:[60,46,34],steel:[82,88,73],rim:[62,67,57],skin:[173,130,96],wood:[119,75,42],gun:[50,55,49],buck:[146,142,117]};
function render(dir,state,frame,white=false,team=null,rig={}){
 const clamp=(v,a,b,f=0)=>Number.isFinite(v)?Math.max(a,Math.min(b,v)):f;
 const yaw=clamp(rig.hullYaw,-360,360,NaN),turretYaw=clamp(rig.turretYaw,-180,180,NaN),pitch=clamp(rig.pitch,-10,25),manualRecoil=clamp(rig.recoil,0,1,NaN);
 const travelL=clamp(rig.leftTrack,-10000,10000,NaN),travelR=clamp(rig.rightTrack,-10000,10000,NaN);
 if(!Object.hasOwn(counts,state))throw Error('Unknown animation');
 const model=models[rig.model]||models.mtank,detail=rig.detail!==false;
 const modern=rig.shading!=='classic',preset=lighting[rig.light]||lighting.studio,lightDir=norm(preset.key),weather=clamp(rig.weather,0,1,.55);
 dir=((Math.round(dir)%8)+8)%8;frame=((Math.floor(frame)%counts[state])+counts[state])%counts[state];
 const cv=document.createElement('canvas');cv.width=cv.height=N;const g=cv.getContext('2d');
 if(white){g.fillStyle='#fff';g.fillRect(0,0,N,N);}
 const faces=[],ang=Number.isFinite(yaw)?yaw*Math.PI/180:dir*Math.PI/4,c=Math.cos(ang),s=Math.sin(ang);
 const phase=TAU*frame/counts[state],moving=state==='walk'||state==='run',run=state==='run';
 const gait=moving?Math.sin(phase):0,op=moving?Math.cos(phase):0,fire=state==='fire',death=state==='death';
 const collapse=death?Math.min(1,frame/6):0;
 const lift=(v)=>{let [x,y,z]=[v[0]*model.w,v[1]*model.l,v[2]*model.h];const tilt=collapse*.17;const xx=x*Math.cos(tilt)+z*Math.sin(tilt);z=Math.max(0,z*Math.cos(tilt)-x*Math.sin(tilt));x=xx;return [x*c+y*s,x*s-y*c,z];};
 const project=a=>[N/2+a[0]*S,ANCHOR+(a[1]*E-a[2]*E)*S,a[1]*E+a[2]*E];
 function face(points,col){const world=points.map(lift),a=world[0],b=world[1],d=world[2];const normal=norm(cross(sub(b,a),sub(d,a)));const view=[0,E,E];if(dot(normal,view)<0)return;
 const light=norm([-.55,-.38,.75]),tone=.48+.53*Math.max(0,dot(normal,light))+.10*Math.max(0,dot(normal,view));
 const pts=world.map(project),depth=pts.reduce((r,v)=>r+v[2],0)/pts.length;
 const base=detail?(noise(...points[0])-.5)*8:0;
 const rgb=modern?shade(col,normal,view,lightDir,preset,material(col,paint),detail?weather:0,base*(.5+weather)):col.map(v=>Math.max(0,Math.min(255,Math.round(v*tone+7+base))));
 const color='rgb('+rgb.join(',')+')';
 const area=Math.abs(pts.reduce((sum,p,i)=>{const q=pts[(i+1)%pts.length];return sum+p[0]*q[1]-q[0]*p[1];},0))/2;
 faces.push({pts,depth,color,rgb,gradient:modern&&detail&&area>400&&!material(col,paint).emissive});}
 function ell(center,rx,ry,rz,col,axis=[0,0,1],lat=8,lon=12){
  const z=norm(axis),x=norm(cross(Math.abs(z[2])>.93?[0,1,0]:[0,0,1],z)),y=cross(z,x),p=[];
  for(let j=0;j<=lat;j++){const a=Math.PI*j/lat;let row=[];for(let i=0;i<lon;i++){const b=TAU*i/lon;row.push(add(center,add(add(mul(x,rx*Math.sin(a)*Math.cos(b)),mul(y,ry*Math.sin(a)*Math.sin(b))),mul(z,rz*Math.cos(a)))));}p.push(row);}
  for(let j=0;j<lat;j++)for(let i=0;i<lon;i++){let k=(i+1)%lon;face([p[j][i],p[j+1][i],p[j+1][k],p[j][k]],col);}
 }
 function link(a,b,r1,r2,col){const v=sub(b,a);ell(mix(a,b,.5),r1,r2,Math.hypot(...v)/2+r1*.25,col,v,7,10);}
 function box(center,w,d,h,col){
  const [x,y,z]=center,vs=[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]].map(p=>[x+p[0]*w/2,y+p[1]*d/2,z+p[2]*h/2]);
  for(const f of [[3,2,1,0],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]])face(f.map(i=>vs[i]),col);
 }
 // Fictional vintage light tank, stylized external game-art geometry only.
 const paint=death?[73,73,62]:model.paint,metal=[60,68,57],track=[41,44,39],edge=[128,138,108];
 const suspension=moving?.012*Math.sin(phase*2):0;
 function hull(lo,hi,col){
  face([...lo].reverse(),col);face(hi,col);
  for(let i=0;i<lo.length;i++){let j=(i+1)%lo.length;face([lo[i],lo[j],hi[j],hi[i]],col);}
 }
 // Two continuous track outlines with moving tread links and rotating road-wheel marks.
 for(const side of [-1,1]){
  const x=side*(.76+collapse*.055),z=.36,R=.31,L=.99;
  const travel=side===-1?travelL:travelR, trackPhase=Number.isFinite(travel)?travel:(moving?frame*(run?2:1)/40:0);
  function path(t){
   let d=((t%1)+1)%1*(4*L+2*Math.PI*R);
   if(d<2*L)return [-L+d,z+R];
   d-=2*L;
   if(d<Math.PI*R){const q=d/R;return [L+R*Math.sin(q),z+R*Math.cos(q)];}
   d-=Math.PI*R;
   if(d<2*L)return [L-d,z-R];
   d-=2*L;const q=d/R;return [-L-R*Math.sin(q),z-R*Math.cos(q)];
  }
  for(let j=0;j<52;j++){
   let f=j/52,h=(j+1)/52;
   let p=path(f),q=path(h);
   face([[x-.16,p[0],p[1]],[x+.16,p[0],p[1]],[x+.16,q[0],q[1]],[x-.16,q[0],q[1]]],track);
   for(const k of [-1,1]){
    let pts=[[x+k*.16,p[0],p[1]],[x+k*.16,q[0],q[1]],[x+k*.16,q[0]*.94,z+(q[1]-z)*.70],[x+k*.16,p[0]*.94,z+(p[1]-z)*.70]];
    face(k===1?pts:pts.reverse(),track);
   }
  }
  for(let j=0;j<40;j++){
   const p=path(j/40+trackPhase);
   box([x,p[0],p[1]],.34,.055,.038,metal);
  }
  for(let j=0;j<model.wheels;j++){
   const y=-.94+j*1.88/(model.wheels-1);
   ell([x+side*.085,y,z],.22,.22,.085,metal,[1,0,0],8,16);
   ell([x+side*.171,y,z],.145,.145,.027,paint,[1,0,0],7,16);
   if(detail){ell([x+side*.196,y,z],.063,.063,.024,metal,[1,0,0],6,12);}
   for(let k=0;k<4;k++){const t=k*TAU/4+(Number.isFinite(travel)?travel*TAU*4:(moving?phase:0));ell([x+side*.19,y+.102*Math.sin(t),z+.102*Math.cos(t)],.017,.017,.014,edge,[1,0,0],5,8);}
  }
  box([x,0,.71],.35,2.32,.08,paint);
 }
 // Broader sloping silhouette and distinct hexagonal turret: fictional game art.
 hull([[-.66,-1.20,.43],[.66,-1.20,.43],[.66,1.20,.43],[-.66,1.20,.43]],
      [[-.52,-1.02,.96+suspension],[.52,-1.02,.96+suspension],[.48,.77,.96+suspension],[-.48,.77,.96+suspension]],paint);
 box([0,-.76,.98],.87,.42,.055,paint);
 for(let j=0;j<7;j++)box([-.34+j*.113,-.76,1.01],.033,.31,.025,metal);
 for(const side of [-1,1]){
  box([side*.58,-.63,.89],.16,.57,.11,paint);
  for(let j=0;j<5;j++)ell([side*.65,-.92+j*.37,.68],.018,.018,.018,edge);
  ell([side*.41,.99,.68],.058,.047,.058,[186,182,143]);
  box([side*.56,.35,.81],.15,.22,.08,metal);
 }
 box([0,.76,.98],.30,.055,.065,metal);
 if(detail){
  // World-space armour chips and hatch seams, deterministic between frames.
  for(let j=0;j<(modern?Math.round(12+weather*44):30);j++){const x=(noise(j,1,3)-.5)*.85,y=-.50+noise(j,2,4)*1.13;
   const z=.969+suspension,w=.018+noise(j,3,2)*.047;
   box([x,y,z],w,.009,.006,j%4===0?[117,85,57]:[125,132,108]);}
  for(const side of [-1,1]){box([side*.48,-.18,.97+suspension],.018,.68,.012,metal);
   for(let j=0;j<7;j++)ell([side*.46,-.45+j*.165,.986+suspension],.016,.016,.012,edge,[0,0,1],4,8);}
 }
 ell([0,.04,1.01+suspension],.46,.43,.085,metal,[0,0,1],7,22);
 const turn=Number.isFinite(turretYaw)?turretYaw*Math.PI/180:(moving?.08*Math.sin(phase):fire?.035*Math.sin(frame):.03*Math.sin(phase));
 function turret(p){const x=p[0]*model.tw,y=p[1]*model.tl;return [x*Math.cos(turn)+y*Math.sin(turn),-x*Math.sin(turn)+y*Math.cos(turn)+.04,1.04+(p[2]-1.04)*model.th+suspension];}
 const ring=(w,d,z)=>[[-w,-d*.62,z],[-w*.62,-d,z],[w*.62,-d,z],[w,-d*.62,z],[w,d*.53,z],[w*.55,d,z],[-w*.55,d,z],[-w,d*.53,z]].map(turret);
 hull(ring(.45,.43,1.04),ring(.35,.34,1.43),paint);
 ell(turret([-.14,-.09,1.46]),.15,.15,.06,paint,[0,0,1],7,16);
 ell(turret([.14,-.07,1.46]),.13,.12,.042,paint,[0,0,1],6,16);
 box(turret([-.14,-.09,1.52]),.11,.035,.026,metal);
 const recoil=Number.isFinite(manualRecoil)?manualRecoil*.13:(fire?[0,.025,.10,.13,.05,0][frame]:0);
 const elev=pitch*Math.PI/180,reach=.73*model.barrel-recoil;
 const origin=turret([0,.31,1.23]),tip=turret([0,.31+reach*Math.cos(elev),1.23+reach*Math.sin(elev)-collapse*.15]),axis=norm(sub(tip,origin));
 link(origin,tip,.055,.055,metal);
 if(detail){ell(mix(origin,tip,.18),.075,.075,.052,edge,axis,5,12);ell(mix(origin,tip,.91),.066,.066,.041,metal,axis,5,12);for(let j=0;j<10;j++){const p=turret([-.27+j*.06,-.19,1.435]);ell(p,.012,.012,.012,edge,[0,0,1],4,6);}}
 if(fire&&frame===2){ell(add(tip,mul(axis,.10)),.089,.089,.15,[255,165,51],axis,6,10);ell(add(tip,mul(axis,.18)),.039,.039,.15,[255,239,165],axis,6,10);}
 if(death&&frame>2){ell([-.31,.32,.94],.21,.18,.08,[48,46,39]);box([1.03,-.48,.09],.21,.12,.08,metal);}
 
 faces.sort((a,b)=>a.depth-b.depth);
 for(const f of faces){g.beginPath();f.pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();
 let fill=f.color;if(f.gradient&&typeof g.createLinearGradient==='function'){const xs=f.pts.map(p=>p[0]),ys=f.pts.map(p=>p[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
 if(x1-x0+y1-y0>2){const gr=g.createLinearGradient(x0,y0,x1,y1),rgb=v=>'rgb('+f.rgb.map(x=>Math.max(0,Math.min(255,Math.round(x+v)))).join(',')+')';gr.addColorStop(0,rgb(8));gr.addColorStop(.48,f.color);gr.addColorStop(1,rgb(-7-weather*5));fill=gr;}}
 g.fillStyle=fill;g.strokeStyle=f.color;g.lineWidth=.55;g.fill();g.stroke();}
 return cv;
}
root.GeneralTankRig=Object.freeze({counts,dirs,models,lighting,shade,render,sourceSize:N,anchor:ANCHOR/N});
})(window);
