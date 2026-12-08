/* GENERAL / Asset 10 — deterministic 8-direction armored scout car game-art renderer.
   512x512 source frames. Transparent runtime; white-background export.
   No flags, marks, words, or ground shadows. Fixed orthographic camera, elevation 45 degrees. */
(function(root){
'use strict';
const N=512,ANCHOR=320,S=105,E=Math.SQRT1_2,TAU=Math.PI*2;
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
 // Fictional vintage armored scout car, for game illustration only.
 const paint=death?[78,75,63]:[100,108,79],metal=[62,68,59],rubber=[39,41,37],edge=[135,140,112],glass=[61,73,69];
 const axle=.34,wheel=.32,rotation=moving?phase*(run?2:1):0;
 // Four animated wheels and hubs.
 for(const side of [-1,1])for(const end of [-1,1]){
  const x=side*(.65+collapse*.06*(end===1?1:0)),y=end*.73;
  ell([x,y,axle],wheel,wheel,.115,rubber,[1,0,0],10,24);
  ell([x+side*.10,y,axle],.205,.205,.036,paint,[1,0,0],8,16);
  for(let j=0;j<6;j++){const t=TAU*j/6+rotation;ell([x+side*.14,y+.132*Math.sin(t),axle+.132*Math.cos(t)],.024,.024,.012,metal,[1,0,0],5,8);}
  ell([x+side*.14,y,axle],.065,.065,.028,edge,[1,0,0],7,14);
  for(let j=0;j<12;j++){const t=TAU*j/12+rotation;box([x,y+.30*Math.sin(t),axle+.30*Math.cos(t)],.12,.045,.045,metal);}
 }
 box([0,0,.37],1.07,2.03,.20,metal);
 // Angular hull, engine hood and riveted body panels.
 function hull(lo,hi,col){
  face([...lo].reverse(),col);face(hi,col);
  for(let i=0;i<lo.length;i++){const j=(i+1)%lo.length;face([lo[i],lo[j],hi[j],hi[i]],col);}
 }
 hull([[-.55,-1.02,.45],[.55,-1.02,.45],[.55,1.02,.45],[-.55,1.02,.45]],[[-.46,-.95,.94],[.46,-.95,.94],[.46,1.02,.70],[-.46,1.02,.70]],paint);
 box([0,.68,.76],.82,.64,.13,paint);
 box([0,-.24,.96],.86,.90,.17,paint);
 for(const side of [-1,1]){
  box([side*.50,-.15,.69],.055,.65,.34,paint);
  box([side*.54,-.15,.70],.025,.42,.025,metal);
  for(let j=0;j<5;j++)ell([side*.565,-.69+j*.29,.52],.018,.018,.018,edge);
  for(const end of [-1,1])box([side*.66,end*.73,.70],.32,.67,.075,paint);
  ell([side*.39,1.045,.62],.075,.045,.075,[190,184,140]);
 }
 box([0,1.045,.56],.55,.055,.27,metal);
 for(let j=0;j<7;j++)box([-.22+j*.073,1.08,.56],.024,.024,.23,edge);
 box([0,.25,.94],.50,.04,.095,glass);
 box([0,-1.055,.51],.85,.07,.085,metal);
 // Turret cap and short fictional arcade prop. No real mechanism modeled.
 ell([0,-.18,1.10],.35,.34,.18,paint,[0,0,1],8,20);
 ell([0,-.18,1.25],.27,.27,.065,paint,[0,0,1],6,20);
 const swivel=fire?Math.sin(frame*.8)*.08:moving?Math.sin(phase)*.07:0;
 const origin=[0,-.05,1.15],tip=[Math.sin(swivel)*.64,.55,1.17-collapse*.09];
 const axis=norm(sub(tip,origin));
 link(origin,tip,.035,.035,metal);
 if(fire&&(frame===1||frame===3||frame===5)){ell(add(tip,mul(axis,.09)),.065,.065,.12,[255,164,50],axis,6,10);ell(add(tip,mul(axis,.15)),.029,.029,.11,[255,240,170],axis,6,10);}
 if(death&&frame>2){ell([-.23,.35,.90],.18,.14,.07,[48,46,39]);box([.82,-.45,.08],.17,.12,.09,metal);}
 if(team===0||team===1){const mark=team===0?[66,158,255]:[245,76,68];for(const side of [-1,1])box([side*.533,-.15,.76],.023,.43,.10,mark);ell([0,-.18,1.302],.20,.195,.026,mark,[0,0,1],5,16);}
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
root.GeneralAsset10=Object.freeze({counts,dirs,render,sprite,direction,draw,sheet,sourceSize:N});
})(window);