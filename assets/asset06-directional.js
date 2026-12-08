/* GENERAL / Asset 06 — deterministic 8-direction field artillery animation renderer.
   512x512 source frames. Transparent runtime; white-background export.
   No flags, marks, words, or ground shadows. Fixed orthographic camera, elevation 45 degrees. */
(function(root){
'use strict';
const N=512,ANCHOR=300,S=110,E=Math.SQRT1_2,TAU=Math.PI*2;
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
 // Fictional period field artillery silhouette: two spoked wheels, shield, carriage.
 const paint=death?[83,77,61]:[100,108,77], metal=[65,70,60],rubber=[45,44,39],wood=[123,101,67],edge=[136,139,109];
 const axle=.57, wheel=.55, rotation=moving?phase*(run?2:1):0;
 // Wheels built from annular panels and rotating spokes.
 for(const side of [-1,1]){
  const x=side*(.69+collapse*.10);
  for(let j=0;j<28;j++){
   const t=TAU*j/28+rotation,u=TAU*(j+1)/28+rotation;
   function rim(p,r,h){return [x+h,r*Math.sin(p),axle+r*Math.cos(p)];}
   for(const h of [-.055,.055]){let q=[rim(t,wheel,h),rim(u,wheel,h),rim(u,wheel-.09,h),rim(t,wheel-.09,h)];face(h<0?q:q.reverse(),rubber);}
   face([rim(t,wheel,-.055),rim(t,wheel,.055),rim(u,wheel,.055),rim(u,wheel,-.055)],rubber);
   face([rim(t,wheel-.09,.055),rim(t,wheel-.09,-.055),rim(u,wheel-.09,-.055),rim(u,wheel-.09,.055)],metal);
  }
  for(let j=0;j<10;j++){let t=TAU*j/10+rotation;link([x,.11*Math.sin(t),axle+.11*Math.cos(t)],[x,.47*Math.sin(t),axle+.47*Math.cos(t)],.025,.025,wood);}
  ell([x,0,axle],.10,.12,.12,metal,[1,0,0],8,14);
  ell([x+side*.085,0,axle],.055,.067,.067,edge,[1,0,0],8,12);
 }
 link([-.72,0,axle],[.72,0,axle],.055,.055,metal);
 box([0,-.10,.59],.66,.68,.18,paint);
 for(const side of [-1,1]){
  link([side*.22,-.25,.57],[side*.19,-1.25,.12],.07,.07,paint);
  box([side*.19,-1.27,.10],.18,.19,.13,metal);
 }
 box([0,-1.20,.17],.48,.15,.11,paint);
 // Shield and stylized barrel; recoil is a visual-only animation.
 const r=fire?[0,0,.12,.19,.08,0][frame]:0;
 box([0,.17,.96],1.03,.09,.69,paint);
 for(const side of [-1,1]){
  box([side*.49,.17,.96],.045,.12,.70,edge);
  for(let j=0;j<3;j++)ell([side*.43,.227,.72+j*.24],.022,.015,.022,metal);
 }
 box([0,.17,1.31],1.03,.12,.045,edge);
 const rear=[0,-.30-r,.88],front=[0,1.13-r,1.03-collapse*.20],v=norm(sub(front,rear));
 link(rear,front,.065,.065,metal);
 link(rear,mix(rear,front,.48),.105,.095,paint);
 ell(front,.084,.084,.05,metal,v,8,16);
 ell(add(front,mul(v,.034)),.045,.045,.008,[31,32,27],v,6,16);
 if(fire&&frame===2){ell(add(front,mul(v,.15)),.105,.105,.20,[255,161,47],v,6,10);ell(add(front,mul(v,.24)),.052,.052,.22,[255,235,156],v,6,10);}
 // Non-graphic damaged state: tilted carriage, darkened shield and a detached wheel hub.
 if(death&&frame>2){ell([-.44,-.16,.68],.14,.13,.08,[48,45,38]);box([.91,-.45,.10],.20,.15,.12,metal);}
 if(team===0||team===1){const mark=team===0?[66,158,255]:[245,76,68];box([0,.222,.99],.72,.016,.10,mark);box([0,.118,.99],.72,.016,.10,mark);}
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
root.GeneralAsset06=Object.freeze({counts,dirs,render,sprite,direction,draw,sheet,sourceSize:N});
})(window);