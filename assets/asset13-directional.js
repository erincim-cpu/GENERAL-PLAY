/* GENERAL / Asset 13 — deterministic 8-direction heavy tank game-art renderer.
   512x512 source frames. Transparent runtime; white-background export.
   No flags, marks, words, or ground shadows. Fixed orthographic camera, elevation 45 degrees. */
(function(root){
'use strict';
const N=512,ANCHOR=320,S=90,E=Math.SQRT1_2,TAU=Math.PI*2;
const counts=Object.freeze({idle:4,walk:8,run:8,fire:6,death:8});
const dirs=Object.freeze(['N','NE','E','SE','S','SW','W','NW']);
const cache=new Map();
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,s)=>a.map(v=>v*s),dot=(a,b)=>a.reduce((r,v,i)=>r+v*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=a=>mul(a,1/(Math.hypot(...a)||1));
const mix=(a,b,t)=>add(mul(a,1-t),mul(b,t));
const colors={cloth:[119,113,79],seam:[87,82,59],pants:[108,105,75],leather:[84,65,44],strap:[139,112,72],pack:[138,122,85],roll:[154,141,108],boot:[60,46,34],steel:[82,88,73],rim:[62,67,57],skin:[173,130,96],wood:[119,75,42],gun:[50,55,49],buck:[146,142,117]};
function render(dir,state,frame,white=false,team=null){
 if(!Object.hasOwn(counts,state))throw Error('Unknown animation');
 dir=((Math.round(dir)%8)+8)%8;frame=((Math.floor(frame)%counts[state])+counts[state])%counts[state];
 const cv=document.createElement('canvas');cv.width=cv.height=N;const g=cv.getContext('2d');
 if(white){g.fillStyle='#fff';g.fillRect(0,0,N,N);}
 const faces=[],ang=dir*Math.PI/4,c=Math.cos(ang),s=Math.sin(ang);
 const phase=TAU*frame/counts[state],moving=state==='walk'||state==='run',run=state==='run';
 const gait=moving?Math.sin(phase):0,op=moving?Math.cos(phase):0,fire=state==='fire',death=state==='death';
 const collapse=death?Math.min(1,frame/6):0;
 const lift=(v)=>{let [x,y,z]=v;const tilt=collapse*.17;const xx=x*Math.cos(tilt)+z*Math.sin(tilt);z=Math.max(0,z*Math.cos(tilt)-x*Math.sin(tilt));x=xx;return [x*c+y*s,x*s-y*c,z];};
 const project=a=>[N/2+a[0]*S,ANCHOR+(a[1]*E-a[2]*E)*S,a[1]*E+a[2]*E];
 function face(points,col){const world=points.map(lift),a=world[0],b=world[1],d=world[2];const normal=norm(cross(sub(b,a),sub(d,a)));const view=[0,E,E];if(dot(normal,view)<0)return;
 const light=norm([-.55,-.38,.75]),tone=.48+.53*Math.max(0,dot(normal,light))+.10*Math.max(0,dot(normal,view));
 const pts=world.map(project),depth=pts.reduce((r,v)=>r+v[2],0)/pts.length;
 faces.push({pts,depth,color:'rgb('+col.map(v=>Math.min(255,Math.round(v*tone+7))).join(',')+')'});}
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
 // Fictional heavy tank silhouette; external stylized game art only.
 const paint=death?[68,68,57]:[83,91,67],metal=[55,61,51],track=[37,40,35],edge=[117,125,98];
 const suspension=moving?.008*Math.sin(phase*2):0;
 function hull(lo,hi,col){
  face([...lo].reverse(),col);face(hi,col);
  for(let i=0;i<lo.length;i++){let j=(i+1)%lo.length;face([lo[i],lo[j],hi[j],hi[i]],col);}
 }
 // Two continuous track outlines with moving tread links and rotating road-wheel marks.
 for(const side of [-1,1]){
  const x=side*(.88+collapse*.055),z=.40,R=.35,L=1.14;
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
   face([[x-.21,p[0],p[1]],[x+.21,p[0],p[1]],[x+.21,q[0],q[1]],[x-.21,q[0],q[1]]],track);
   for(const k of [-1,1]){
    let pts=[[x+k*.21,p[0],p[1]],[x+k*.21,q[0],q[1]],[x+k*.21,q[0]*.94,z+(q[1]-z)*.70],[x+k*.21,p[0]*.94,z+(p[1]-z)*.70]];
    face(k===1?pts:pts.reverse(),track);
   }
  }
  for(let j=0;j<44;j++){
   const p=path(j/44+(moving?frame*(run?2:1)/44:0));
   box([x,p[0],p[1]],.44,.061,.041,metal);
  }
  for(let j=0;j<7;j++){
   const y=-1.08+j*.36;
   ell([x+side*.085,y,z],.22,.22,.085,metal,[1,0,0],8,16);
   ell([x+side*.22,y,z],.145,.145,.027,paint,[1,0,0],7,16);
   for(let k=0;k<4;k++){const t=k*TAU/4+(moving?phase:0);ell([x+side*.24,y+.102*Math.sin(t),z+.102*Math.cos(t)],.017,.017,.014,edge,[1,0,0],5,8);}
  }
  box([x,0,.80],.44,2.60,.10,paint);
 }
 // Broad rectangular armored silhouette, side skirts and massive turret for a fictional game asset.
 hull([[-.78,-1.33,.48],[.78,-1.33,.48],[.78,1.33,.48],[-.78,1.33,.48]],
      [[-.69,-1.19,1.08+suspension],[.69,-1.19,1.08+suspension],[.65,.99,1.08+suspension],[-.65,.99,1.08+suspension]],paint);
 box([0,-.90,1.10],1.10,.42,.065,paint);
 for(let j=0;j<8;j++)box([-.44+j*.125,-.90,1.14],.035,.30,.025,metal);
 for(const side of [-1,1]){
  box([side*.79,-.35,.75],.13,1.46,.29,paint);
  for(let j=0;j<4;j++)box([side*.86,-.89+j*.37,.75],.025,.035,.25,metal);
  box([side*.61,-.88,1.13],.15,.42,.12,paint);
  for(let j=0;j<6;j++)ell([side*.79,-1.05+j*.40,.91],.02,.02,.02,edge);
  ell([side*.52,1.18,.85],.065,.048,.065,[182,178,139]);
 }
 box([0,1.00,1.10],.38,.06,.075,metal);
 ell([0,.08,1.14+suspension],.58,.52,.10,metal,[0,0,1],8,22);
 const turn=moving?.055*Math.sin(phase):fire?.025*Math.sin(frame):.025*Math.sin(phase);
 function turret(p){return [p[0]*Math.cos(turn)+p[1]*Math.sin(turn),-p[0]*Math.sin(turn)+p[1]*Math.cos(turn)+.08,p[2]+suspension];}
 const ring=(w,d,z)=>[[-w,-d*.75,z],[-w*.70,-d,z],[w*.70,-d,z],[w,-d*.75,z],[w,d*.70,z],[w*.72,d,z],[-w*.72,d,z],[-w,d*.70,z]].map(turret);
 hull(ring(.57,.52,1.17),ring(.49,.43,1.65),paint);
 ell(turret([-.21,-.09,1.69]),.17,.16,.07,paint,[0,0,1],8,18);
 ell(turret([.19,-.04,1.68]),.15,.14,.045,paint,[0,0,1],6,16);
 box(turret([-.21,-.09,1.76]),.12,.035,.025,metal);
 const recoil=fire?[0,.02,.10,.15,.055,0][frame]:0;
 const origin=turret([0,.40,1.40]),tip=turret([0,1.14-recoil,1.42-collapse*.18]),axis=norm(sub(tip,origin));
 link(origin,tip,.070,.070,metal);
 if(fire&&frame===2){ell(add(tip,mul(axis,.12)),.11,.11,.18,[255,165,51],axis,6,10);ell(add(tip,mul(axis,.20)),.05,.05,.17,[255,239,165],axis,6,10);}
 if(death&&frame>2){ell([-.36,.38,1.06],.25,.19,.09,[46,44,37]);box([1.19,-.52,.09],.26,.15,.09,metal);}
 if(team===0||team===1){const mark=team===0?[66,158,255]:[245,76,68];for(const side of [-1,1])box([side*.864,-.35,.77],.025,.58,.12,mark);box([0,-.90,1.15],.55,.12,.026,mark);}
 faces.sort((a,b)=>a.depth-b.depth);
 for(const f of faces){g.beginPath();f.pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();g.fillStyle=f.color;g.strokeStyle=f.color;g.lineWidth=.55;g.fill();g.stroke();}
 return cv;
}
function sprite(dir,state,frame,team=null){
 const key=dir+':'+state+':'+frame+':'+team;if(cache.has(key))return cache.get(key);
 const source=render(dir,state,frame,false,team),small=document.createElement('canvas');small.width=small.height=128;
 small.getContext('2d').drawImage(source,0,0,128,128);if(cache.size>=384)cache.delete(cache.keys().next().value);cache.set(key,small);
 return small;
}
function direction(dx,dy,fallback=0){return Math.hypot(dx,dy)<.03?fallback:(Math.round(Math.atan2(dx,-dy)/(Math.PI/4))+8)%8;}
function draw(g,dir,state,frame,scale=104,team=null){g.drawImage(sprite(dir,state,frame,team),-scale/2,-ANCHOR/N*scale,scale,scale);}
function sheet(dir,white=true){
 const out=document.createElement('canvas');out.width=8*N;out.height=5*N;const g=out.getContext('2d');if(white){g.fillStyle='white';g.fillRect(0,0,out.width,out.height);}
 Object.entries(counts).forEach(([state,n],row)=>{for(let i=0;i<n;i++)g.drawImage(render(dir,state,i,false),i*N,row*N);});return out;
}
root.GeneralAsset13=Object.freeze({counts,dirs,render,sprite,direction,draw,sheet,sourceSize:N});
})(window);