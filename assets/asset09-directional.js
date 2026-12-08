/* GENERAL / Asset 09 — deterministic 8-direction anti-aircraft game-art renderer.
   512x512 source frames. Transparent runtime; white-background export.
   No flags, marks, words, or ground shadows. Fixed orthographic camera, elevation 45 degrees. */
(function(root){
'use strict';
const N=512,ANCHOR=320,S=115,E=Math.SQRT1_2,TAU=Math.PI*2;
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
 // Fictional period-inspired anti-aircraft game piece. Visual geometry only.
 const paint=death?[77,75,63]:[94,105,81],metal=[58,64,58],rubber=[42,43,39],edge=[133,138,110];
 const axle=.33,wheel=.31,rotation=moving?phase*(run?2:1):0;
 for(const side of [-1,1]){
  const x=side*(.55+collapse*.07);
  for(let j=0;j<24;j++){
   const t=TAU*j/24+rotation,u=TAU*(j+1)/24+rotation;
   const p=(a,r,h)=>[x+h,r*Math.sin(a),axle+r*Math.cos(a)];
   for(const h of [-.06,.06]){let q=[p(t,wheel,h),p(u,wheel,h),p(u,wheel-.065,h),p(t,wheel-.065,h)];face(h<0?q:q.reverse(),rubber);}
   face([p(t,wheel,-.06),p(t,wheel,.06),p(u,wheel,.06),p(u,wheel,-.06)],rubber);
  }
  ell([x,0,axle],.24,.24,.065,paint,[1,0,0],8,16);
  for(let j=0;j<5;j++){let t=TAU*j/5+rotation;ell([x+side*.069,.16*Math.sin(t),axle+.16*Math.cos(t)],.026,.026,.015,metal,[1,0,0],6,10);}
  ell([x+side*.07,0,axle],.085,.085,.035,edge,[1,0,0],8,14);
 }
 box([0,0,.31],.90,.82,.17,paint);
 for(const side of [-1,1]){
  link([side*.20,-.24,.31],[side*(moving?.19:.76),-.70,.10],.048,.048,metal);
  box([side*(moving?.19:.76),-.70,.08],.15,.17,.10,paint);
 }
 if(moving)box([0,-.75,.12],.42,.17,.12,metal);
 ell([0,0,.43],.37,.36,.13,paint,[0,0,1],8,20);
 box([0,0,.59],.38,.43,.27,paint);
 for(const side of [-1,1])box([side*.22,-.06,.69],.09,.40,.42,paint);
 // Raised silhouette and rhythmic arcade-style visual flashes.
 const elevation=(moving?.24:.86)-collapse*.45;
 const kick=fire?[0,.045,0,.045,0,.025][frame]:0;
 const rear=[0,-.20-kick,.73],tip=[0,.76*Math.cos(elevation)-kick,.73+.76*Math.sin(elevation)];
 const axis=norm(sub(tip,rear));
 link(rear,tip,.055,.055,metal);
 ell(tip,.071,.071,.044,metal,axis,8,16);
 box([-.23,-.04,.68],.20,.28,.26,paint);
 box([-.23,-.04,.82],.21,.29,.03,edge);
 box([.25,-.28,.50],.20,.18,.055,metal);
 link([.25,-.28,.46],[.25,-.28,.32],.04,.04,metal);
 if(fire&&(frame===1||frame===3||frame===5)){
  ell(add(tip,mul(axis,.09)),.075,.075,.12,[255,163,49],axis,6,10);
  ell(add(tip,mul(axis,.15)),.034,.034,.12,[255,238,166],axis,6,10);
 }
 if(death&&frame>2){ell([-.22,.05,.48],.16,.12,.10,[48,46,39]);box([.71,.36,.08],.16,.12,.10,metal);}
 if(team===0||team===1){const mark=team===0?[66,158,255]:[245,76,68];for(const side of [-1,1])box([side*.270,-.06,.75],.018,.28,.095,mark);box([0,.224,.61],.27,.018,.09,mark);}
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
root.GeneralAsset09=Object.freeze({counts,dirs,render,sprite,direction,draw,sheet,sourceSize:N});
})(window);