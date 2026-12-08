/* GENERAL / Asset 14 — deterministic 8-direction vintage biplane game-art renderer.
   512x512 source frames. Transparent runtime; white-background export.
   No flags, marks, words, or ground shadows. Fixed orthographic camera, elevation 45 degrees. */
(function(root){
'use strict';
const N=512,ANCHOR=270,S=92,E=Math.SQRT1_2,TAU=Math.PI*2;
const counts=Object.freeze({idle:4,walk:8,run:8,fire:6,death:8});
const dirs=Object.freeze(['N','NE','E','SE','S','SW','W','NW']);
const cache=new Map();
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,s)=>a.map(v=>v*s),dot=(a,b)=>a.reduce((r,v,i)=>r+v*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=a=>mul(a,1/(Math.hypot(...a)||1));
const mix=(a,b,t)=>add(mul(a,1-t),mul(b,t));
const colors={cloth:[119,113,79],seam:[87,82,59],pants:[108,105,75],leather:[84,65,44],strap:[139,112,72],pack:[138,122,85],roll:[154,141,108],boot:[60,46,34],steel:[82,88,73],rim:[62,67,57],skin:[173,130,96],wood:[119,75,42],gun:[50,55,49],buck:[146,142,117]};
function render(dir,state,frame,white=false){
 if(!Object.hasOwn(counts,state))throw Error('Unknown animation');
 dir=((Math.round(dir)%8)+8)%8;frame=((Math.floor(frame)%counts[state])+counts[state])%counts[state];
 const cv=document.createElement('canvas');cv.width=cv.height=N;const g=cv.getContext('2d');
 if(white){g.fillStyle='#fff';g.fillRect(0,0,N,N);}
 const faces=[],ang=dir*Math.PI/4,c=Math.cos(ang),s=Math.sin(ang);
 const phase=TAU*frame/counts[state],moving=state==='walk'||state==='run',run=state==='run';
 const gait=moving?Math.sin(phase):0,op=moving?Math.cos(phase):0,fire=state==='fire',death=state==='death';
 const collapse=death?Math.min(1,frame/7):0;
 const bank=death?collapse*1.05:moving?.12*Math.sin(phase):.035*Math.sin(phase);
 const pitch=death?-collapse*.48:run?.07:0;
 const lift=(v)=>{let [x,y,z]=v;const zz=z-.48;
 const xx=x*Math.cos(bank)+zz*Math.sin(bank);z=zz*Math.cos(bank)-x*Math.sin(bank);
 const yy=y*Math.cos(pitch)-z*Math.sin(pitch);z=y*Math.sin(pitch)+z*Math.cos(pitch)+.48;x=xx;y=yy;
 return [x*c+y*s,x*s-y*c,z];};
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
 // Fictional early aviation biplane; exterior illustrative geometry only.
 const cloth=death?[112,99,74]:[159,146,108],olive=[94,104,77],metal=[68,73,64],wood=[106,78,46],dark=[43,46,39],edge=[182,169,130];
 const tone=death?olive:cloth;
 // Fuselage, rounded engine cover and cockpit.
 ell([0,-.19,.50],.23,.22,1.15,tone,[0,1,0],12,24);
 ell([0,.74,.50],.25,.25,.28,olive,[0,1,0],10,20);
 ell([0,.98,.50],.20,.20,.05,metal,[0,1,0],8,20);
 ell([0,-.28,.68],.15,.21,.07,dark,[0,0,1],8,16);
 ell([0,-.31,.75],.083,.075,.10,wood);
 ell([0,-.31,.81],.09,.082,.055,olive);
 // Two wings, with rounded tips and fabric rib accents.
 function wing(z,span,depth,y){
  const shape=[[-span,y-depth*.30,z],[-span*.92,y-depth*.5,z],[span*.92,y-depth*.5,z],[span,y-depth*.30,z],[span,y+depth*.30,z],[span*.92,y+depth*.5,z],[-span*.92,y+depth*.5,z],[-span,y+depth*.30,z]];
  const lo=shape.map(p=>[p[0],p[1],p[2]-.035]),hi=shape.map(p=>[p[0],p[1],p[2]+.035]);
  face([...lo].reverse(),tone);face(hi,tone);
  for(let i=0;i<lo.length;i++){const j=(i+1)%lo.length;face([lo[i],lo[j],hi[j],hi[i]],olive);}
  for(let i=-5;i<=5;i++)box([i*span/6,y,z+.04],.018,depth*.75,.009,edge);
 }
 wing(.33,1.68,.62,.08);wing(.99,1.82,.66,.12);
 for(const side of [-1,1]){
  for(const y of [-.10,.31])link([side*1.05,y,.37],[side*1.10,y,.94],.025,.025,wood);
  link([side*.23,.24,.64],[side*.38,.23,.96],.022,.022,metal);
  link([side*.24,-.08,.64],[side*.38,-.11,.96],.022,.022,metal);
  link([side*.30,-.10,.37],[side*1.10,.29,.95],.008,.008,metal);
  link([side*1.05,-.10,.37],[side*.38,.29,.95],.008,.008,metal);
  link([side*.12,.30,.34],[side*.34,.38,.07],.025,.025,metal);
  ell([side*.34,.38,.09],.11,.11,.045,dark,[1,0,0],8,16);
 }
 link([-.34,.38,.09],[.34,.38,.09],.022,.022,metal);
 wing(.51,.56,.43,-1.02);
 const fin=[[0,-1.30,.53],[0,-.78,.53],[0,-.95,.99],[0,-1.22,.93]];
 face(fin,olive);face([...fin].reverse(),olive);
 // Animated propeller drawn in the plane of rotation.
 const prop=phase*(run?3:2)+frame*.33;
 for(const side of [-1,1]){
  const v=[Math.cos(prop)*side,0,Math.sin(prop)*side];
  link([0,1.04,.50],add([0,1.04,.50],mul(v,.43)),.038,.019,wood);
 }
 ell([0,1.07,.50],.064,.065,.064,metal);
 // Small stylized light effect only, for the game's existing attack state.
 if(fire&&(frame===1||frame===3||frame===5)){
  for(const side of [-1,1])ell([side*.13,.79,.69],.065,.13,.055,[255,189,67]);
 }
 if(death&&frame>2){ell([-.27,.13,.53],.15,.20,.12,dark);}
 faces.sort((a,b)=>a.depth-b.depth);
 for(const f of faces){g.beginPath();f.pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();g.fillStyle=f.color;g.strokeStyle=f.color;g.lineWidth=.55;g.fill();g.stroke();}
 return cv;
}
function sprite(dir,state,frame){
 const key=dir+':'+state+':'+frame;if(cache.has(key))return cache.get(key);
 const source=render(dir,state,frame),small=document.createElement('canvas');small.width=small.height=128;
 small.getContext('2d').drawImage(source,0,0,128,128);cache.set(key,small);
 return small;
}
function direction(dx,dy,fallback=0){return Math.hypot(dx,dy)<.03?fallback:(Math.round(Math.atan2(dx,-dy)/(Math.PI/4))+8)%8;}
function draw(g,dir,state,frame,scale=104){g.drawImage(sprite(dir,state,frame),-scale/2,-ANCHOR/N*scale,scale,scale);}
function sheet(dir,white=true){
 const out=document.createElement('canvas');out.width=8*N;out.height=5*N;const g=out.getContext('2d');if(white){g.fillStyle='white';g.fillRect(0,0,out.width,out.height);}
 Object.entries(counts).forEach(([state,n],row)=>{for(let i=0;i<n;i++)g.drawImage(render(dir,state,i,false),i*N,row*N);});return out;
}
root.GeneralAsset14=Object.freeze({counts,dirs,render,sprite,direction,draw,sheet,sourceSize:N});
})(window);