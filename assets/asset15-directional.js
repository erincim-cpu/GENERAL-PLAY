/* GENERAL / Asset 15 — deterministic 8-direction fictional monoplane game-art renderer.
   512x512 source frames. Transparent runtime; white-background export.
   No flags, marks, words, or ground shadows. Fixed orthographic camera, elevation 45 degrees. */
(function(root){
'use strict';
const N=512,ANCHOR=270,S=82,E=Math.SQRT1_2,TAU=Math.PI*2;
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
 const bank=death?collapse*.95:moving?.10*Math.sin(phase):.025*Math.sin(phase);
 const pitch=death?-collapse*.48:fire?[-.28,-.38,-.32,-.18,-.05,.07][frame]:run?-.20:0;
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
 // Fictional period monoplane: stylized exterior surfaces for game art.
 const olive=death?[90,85,67]:[100,113,82],metal=[68,76,66],edge=[139,151,116],dark=[43,49,44],glass=[88,118,121];
 const underside=[135,140,116];
 // Fuselage, engine cowling and glazed cockpit.
 ell([0,-.16,.48],.25,.25,1.40,olive,[0,1,0],12,26);
 ell([0,.93,.48],.27,.27,.37,olive,[0,1,0],10,22);
 ell([0,1.24,.48],.22,.22,.06,metal,[0,1,0],8,20);
 ell([0,-.22,.73],.19,.42,.19,glass,[0,0,1],10,20);
 for(let j=0;j<4;j++)box([0,-.49+j*.18,.88],.28,.022,.018,metal);
 for(const side of [-1,1])link([side*.12,-.54,.80],[side*.12,.10,.82],.012,.012,metal);
 // Broad tapered wings with distinctive bent outline and visible panel lines.
 for(const side of [-1,1]){
  const shape=[[.13,-.56,.41],[.82,-.53,.35],[1.43,-.37,.43],[2.08,-.32,.52],[2.20,-.06,.52],[2.12,.28,.52],[1.37,.47,.43],[.77,.67,.35],[.13,.69,.41]].map(([x,y,z])=>[x*side,y,z]);
  const hi=shape.map(p=>[p[0],p[1],p[2]+.055]),lo=shape.map(p=>[p[0],p[1],p[2]-.055]);
  const top=side===1?[...hi].reverse():hi;face(top,olive);face([...top].reverse(),olive);
  face(lo,underside);face([...lo].reverse(),underside);
  for(let j=0;j<hi.length;j++){let k=(j+1)%hi.length;let q=[lo[j],lo[k],hi[k],hi[j]];face(q,metal);face([...q].reverse(),metal);}
  for(let j=0;j<4;j++){const x=.86+j*.31;box([side*x,-.05,.40+(x-.86)*.10],.014,.48,.016,edge);}
  link([side*.85,.17,.33],[side*.85,.16,.09],.075,.065,metal);
  ell([side*.85,.17,.03],.17,.17,.07,dark,[1,0,0],8,16);
  ell([side*.85,.18,.14],.105,.19,.24,olive,[0,0,1],8,16);
 }
 // Tail assembly.
 box([0,-1.23,.49],1.32,.39,.065,olive);
 const fin=[[0,-1.55,.51],[0,-.94,.51],[0,-1.12,1.03],[0,-1.45,.94]];
 face(fin,olive);face([...fin].reverse(),olive);
 ell([0,-1.35,.22],.09,.09,.04,dark,[1,0,0],7,12);
 // Animated propeller, deliberately simple and unmarked.
 const prop=phase*(run?3:2)+frame*.37;
 for(let j=0;j<3;j++){
  const angle=prop+j*TAU/3,v=[Math.cos(angle),0,Math.sin(angle)];
  link([0,1.30,.48],add([0,1.30,.48],mul(v,.49)),.046,.020,metal);
 }
 ell([0,1.34,.48],.095,.11,.09,olive);
 // Cosmetic departure/release cue, without any new combat simulation.
 if(fire&&frame>=2&&frame<=4){const z=.20-(frame-2)*.16;ell([0,-.10,z],.065,.13,.065,dark,[0,1,0],6,12);}
 if(death&&frame>2)ell([-.28,.30,.55],.17,.19,.10,dark);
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
root.GeneralAsset15=Object.freeze({counts,dirs,render,sprite,direction,draw,sheet,sourceSize:N});
})(window);