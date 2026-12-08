/* GENERAL / Asset 12 — deterministic 8-direction medium tank game-art renderer.
   512x512 source frames. Transparent runtime; white-background export.
   No flags, marks, words, or ground shadows. Fixed orthographic camera, elevation 45 degrees. */
(function(root){
'use strict';
const N=512,ANCHOR=320,S=98,E=Math.SQRT1_2,TAU=Math.PI*2;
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
 // Fictional vintage light tank, stylized external game-art geometry only.
 const paint=death?[73,73,62]:[91,105,76],metal=[60,68,57],track=[41,44,39],edge=[128,138,108];
 const suspension=moving?.012*Math.sin(phase*2):0;
 function hull(lo,hi,col){
  face([...lo].reverse(),col);face(hi,col);
  for(let i=0;i<lo.length;i++){let j=(i+1)%lo.length;face([lo[i],lo[j],hi[j],hi[i]],col);}
 }
 // Two continuous track outlines with moving tread links and rotating road-wheel marks.
 for(const side of [-1,1]){
  const x=side*(.76+collapse*.055),z=.36,R=.31,L=.99;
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
   const p=path(j/40+(moving?frame*(run?2:1)/40:0));
   box([x,p[0],p[1]],.34,.055,.038,metal);
  }
  for(let j=0;j<6;j++){
   const y=-.94+j*.376;
   ell([x+side*.085,y,z],.22,.22,.085,metal,[1,0,0],8,16);
   ell([x+side*.171,y,z],.145,.145,.027,paint,[1,0,0],7,16);
   for(let k=0;k<4;k++){const t=k*TAU/4+(moving?phase:0);ell([x+side*.19,y+.102*Math.sin(t),z+.102*Math.cos(t)],.017,.017,.014,edge,[1,0,0],5,8);}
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
 ell([0,.04,1.01+suspension],.46,.43,.085,metal,[0,0,1],7,22);
 const turn=moving?.08*Math.sin(phase):fire?.035*Math.sin(frame):.03*Math.sin(phase);
 function turret(p){return [p[0]*Math.cos(turn)+p[1]*Math.sin(turn),-p[0]*Math.sin(turn)+p[1]*Math.cos(turn)+.04,p[2]+suspension];}
 const ring=(w,d,z)=>[[-w,-d*.62,z],[-w*.62,-d,z],[w*.62,-d,z],[w,-d*.62,z],[w,d*.53,z],[w*.55,d,z],[-w*.55,d,z],[-w,d*.53,z]].map(turret);
 hull(ring(.45,.43,1.04),ring(.35,.34,1.43),paint);
 ell(turret([-.14,-.09,1.46]),.15,.15,.06,paint,[0,0,1],7,16);
 ell(turret([.14,-.07,1.46]),.13,.12,.042,paint,[0,0,1],6,16);
 box(turret([-.14,-.09,1.52]),.11,.035,.026,metal);
 const recoil=fire?[0,.025,.10,.13,.05,0][frame]:0;
 const origin=turret([0,.31,1.23]),tip=turret([0,1.04-recoil,1.25-collapse*.15]),axis=norm(sub(tip,origin));
 link(origin,tip,.055,.055,metal);
 if(fire&&frame===2){ell(add(tip,mul(axis,.10)),.089,.089,.15,[255,165,51],axis,6,10);ell(add(tip,mul(axis,.18)),.039,.039,.15,[255,239,165],axis,6,10);}
 if(death&&frame>2){ell([-.31,.32,.94],.21,.18,.08,[48,46,39]);box([1.03,-.48,.09],.21,.12,.08,metal);}
 if(team===0||team===1){const mark=team===0?[66,158,255]:[245,76,68];for(const side of [-1,1])box([side*.653,-.43,.69],.026,.52,.11,mark);box([0,-.76,1.018],.46,.11,.024,mark);}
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
root.GeneralAsset12=Object.freeze({counts,dirs,render,sprite,direction,draw,sheet,sourceSize:N});
})(window);