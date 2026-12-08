/* GENERAL / Asset 16 — deterministic 8-direction vintage airship game-art renderer.
   512x512 source frames. Transparent runtime; white-background export.
   No flags, marks, words, or ground shadows. Fixed orthographic camera, elevation 45 degrees. */
(function(root){
'use strict';
const N=512,ANCHOR=280,S=77,E=Math.SQRT1_2,TAU=Math.PI*2;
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
 const bank=death?collapse*.45:moving?.035*Math.sin(phase):.018*Math.sin(phase);
 const pitch=death?-collapse*.42:moving?.025*Math.sin(phase):0;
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
 // Fictional vintage rigid airship, unmarked fabric and exterior game-art geometry.
 const cloth=death?[130,126,108]:[180,178,157],rib=death?[105,103,92]:[152,152,134],metal=[77,85,72],dark=[48,53,46],glass=[73,100,106];
 const length=2.55,center=[0,0,.70],rad=.64;
 // Streamlined envelope formed from longitudinal panels with subtle seam shading.
 const rings=22,segments=24;
 function skin(t,p){
  const theta=Math.PI*t,rr=rad*Math.pow(Math.sin(theta),.78)*(1-.09*Math.cos(theta));
  return [rr*Math.cos(p),-length*Math.cos(theta),.70+rr*Math.sin(p)];
 }
 for(let j=0;j<rings;j++)for(let k=0;k<segments;k++){
  const t=j/rings,u=(j+1)/rings,p=k*TAU/segments,q=(k+1)*TAU/segments;
  const quad=[skin(t,p),skin(u,p),skin(u,q),skin(t,q)];
  const col=k%3===0?rib:cloth;
  face(quad,col);face([...quad].reverse(),col);
 }
 // Tail fins and slender metal trim, no letters or faction markings.
 for(const side of [-1,1]){
  const fin=[[side*.18,-1.62,.70],[side*.82,-2.04,.70],[side*.72,-2.42,.70],[side*.12,-2.34,.70]];
  face(fin,rib);face([...fin].reverse(),rib);
  link(fin[0],fin[1],.019,.019,metal);
 }
 for(const side of [-1,1]){
  const fin=[[0,-1.61,.70+side*.26],[0,-2.03,.70+side*.87],[0,-2.40,.70+side*.65],[0,-2.34,.70+side*.13]];
  face(fin,rib);face([...fin].reverse(),rib);
 }
 // Passenger/control gondola and small exterior engine pods.
 ell([0,.43,-.075],.22,.19,.64,metal,[0,1,0],10,22);
 box([0,.48,-.08],.38,.86,.20,metal);
 for(const side of [-1,1]){
  for(let j=0;j<5;j++)box([side*.195,.15+j*.15,-.025],.013,.10,.077,glass);
  for(const y of [-.77,.90]){
   link([side*.28,y,.28],[side*.53,y,-.04],.021,.021,metal);
   ell([side*.53,y,-.04],.105,.105,.27,metal,[0,1,0],8,18);
   const prop=phase*(run?3:2)+frame*.30;
   for(let k=0;k<2;k++){const p=prop+k*Math.PI;link([side*.53,y+.24,-.04],[side*.53+.22*Math.cos(p),y+.24,-.04+.22*Math.sin(p)],.026,.015,dark);}
   ell([side*.53,y+.26,-.04],.045,.045,.04,metal);
  }
 }
 // Cosmetic release cue and non-graphic damage shading, not new combat mechanics.
 if(fire&&frame>=2&&frame<=4)ell([0,.15,-.26-(frame-2)*.13],.061,.11,.061,dark,[0,1,0],6,12);
 if(death&&frame>2){
  ell([-.30,-.24,.53],.20,.31,.14,dark,[0,1,0],8,16);
  ell([.22,-.82,.54],.16,.23,.14,rib,[0,1,0],8,16);
 }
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
root.GeneralAsset16=Object.freeze({counts,dirs,render,sprite,direction,draw,sheet,sourceSize:N});
})(window);