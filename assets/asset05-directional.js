/* GENERAL / Asset 05 — deterministic 8-direction cavalry animation renderer.
   512x512 source frames. Transparent runtime; white-background export.
   No flags, marks, words, or ground shadows. Fixed orthographic camera, elevation 45 degrees. */
(function(root){
'use strict';
const N=512,ANCHOR=340,S=122,E=Math.SQRT1_2,TAU=Math.PI*2;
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
 const collapse=death?Math.min(1,Math.max(0,(frame-1)/5)):0,fall=collapse*1.48;
 const bob=moving?(run?.10:.035)*Math.cos(phase*2):state==='idle'?.012*Math.sin(phase):0;
 const lift=(v)=>{let [x,y,z]=v;
 // Horse and rider roll as a single grounded unit in the defeat animation.
 const xx=x*Math.cos(fall)+z*Math.sin(fall)-.85*Math.sin(fall);
 z=z*Math.cos(fall)-x*Math.sin(fall)+.42*Math.sin(fall);x=xx;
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
 // Chestnut horse: chest, barrel, hindquarters, articulated neck and head.
 const horse=[124,85,52],dark=[83,54,36],light=[151,108,68],mane=[51,38,28],hoof=[48,43,35],saddle=[74,51,34];
 const z=1.02+bob,neck=[0,.64,z+.32],head=[0,.92,z+.50+(moving?.035*Math.sin(phase):0)];
 ell([0,-.08,z],.28,.71,.33,horse,[0,1,0],12,20);
 ell([0,.43,z+.01],.27,.30,.32,light,[0,0,1],10,16);
 ell([0,-.52,z+.02],.29,.31,.31,horse,[0,0,1],10,16);
 link([0,.42,z+.10],neck,.20,.17,horse);link(neck,head,.145,.14,horse);
 ell(head,.14,.155,.19,light,[0,.75,-.66],10,16);
 ell([0,1.09,head[2]-.13],.12,.145,.105,dark,[0,1,0],8,14);
 for(const side of [-1,1]){
  link([side*.078,.82,head[2]+.11],[side*.115,.83,head[2]+.30],.045,.038,horse);
  ell([side*.125,.94,head[2]+.012],.021,.026,.023,hoof);
  ell([side*.084,1.185,head[2]-.13],.026,.018,.023,hoof);
  link([side*.132,.89,head[2]+.05],[side*.125,1.11,head[2]-.12],.014,.014,saddle);
  link([side*.123,1.10,head[2]-.1],[side*.20,.19,z+.52],.011,.011,colors.leather);
 }
 for(let j=0;j<7;j++){const t=j/6;ell([0,.40+t*.43,z+.28+t*.39],.065,.11,.085,mane);}
 const tailSway=moving?.14*Math.sin(phase):.035*Math.sin(phase);
 link([0,-.68,z+.13],[tailSway,-.95,z-.16],.075,.066,mane);
 link([tailSway,-.95,z-.16],[tailSway*1.4,-1.07,z-.61],.065,.046,mane);
 // Four independently phased legs. Walk uses staggered steps; gallop uses paired phases.
 for(const side of [-1,1])for(const front of [-1,1]){
  const phi=phase+(front===1?0:run?Math.PI*.88:Math.PI)+(side===1?(run?.58:Math.PI/2):0);
  const stride=moving?Math.sin(phi)*(run?.40:.23):0;
  const liftHoof=moving?Math.max(0,Math.cos(phi))*(run?.24:.12):0;
  const yy=front===1?.43:-.48,x=side*.205;
  const shoulder=[x,yy,z],knee=[x,yy+(front===1?.05:-.12)+stride*.48,.51+bob*.4+liftHoof*.38];
  const foot=[x,yy+stride,.105+liftHoof];
  link(shoulder,knee,front===1?.087:.12,.075,horse);
  ell(knee,.071,.076,.079,dark);link(knee,foot,.046,.049,dark);
  ell([x,foot[1]+.024,foot[2]-.036],.067,.086,.051,hoof);
 }
 // Saddle blanket, saddle, stirrups and bags; no faction markings.
 box([0,-.04,z+.25],.61,.66,.085,colors.pack);
 ell([0,-.03,z+.33],.29,.33,.12,saddle,[0,1,0],8,16);
 for(const side of [-1,1]){
  box([side*.30,-.31,z+.13],.15,.26,.29,colors.leather);
  box([side*.30,-.31,z+.28],.16,.27,.055,colors.pack);
  link([side*.28,.04,z+.31],[side*.34,.09,z-.15],.018,.018,saddle);
  ell([side*.35,.09,z-.17],.06,.092,.04,colors.steel);
 }
 // Seated rider in the same olive uniform and unmarked steel helmet as Assets 01–04.
 const lean=run?.20:state==='walk'?.07:fire?.13:0;
 const hip=[0,-.07,z+.41],chest=[0,-.07+lean,z+.77],neckR=[0,-.07+lean,z+.98],headR=[0,-.07+lean,z+1.10];
 ell(hip,.20,.13,.14,colors.pants);
 for(const side of [-1,1]){
  const knee=[side*.29,.13,z+.08],ankle=[side*.34,.045,z-.16];
  link([side*.10,-.07,z+.40],knee,.098,.092,colors.pants);
  link(knee,ankle,.071,.068,colors.boot);ell([side*.34,.11,z-.19],.083,.12,.062,colors.boot);
 }
 ell(chest,.22,.145,.245,colors.cloth,[0,lean,1],10,16);
 ell([0,-.05+lean*.4,z+.52],.20,.145,.045,colors.leather);
 box([0,.09+lean*.4,z+.52],.06,.025,.048,colors.buck);
 for(const side of [-1,1]){
  box([side*.11,.06+lean,z+.76],.105,.035,.12,colors.cloth);
  box([side*.15,-.04,z+.53],.09,.09,.11,colors.pack);
 }
 ell([0,-.23+lean,z+.77],.16,.10,.17,colors.pack);
 ell([0,-.23+lean,z+.93],.18,.07,.066,colors.roll,[1,0,0],8,14);
 ell(neckR,.071,.07,.09,colors.skin);ell(headR,.098,.091,.135,colors.skin,[0,.06,1],10,16);
 ell([0,headR[1]+.092,headR[2]-.02],.025,.04,.031,colors.skin);
 ell([0,headR[1]-.005,headR[2]+.063],.127,.121,.105,colors.steel,[0,0,1],10,20);
 ell([0,headR[1],headR[2]+.014],.142,.141,.027,colors.rim,[0,0,1],5,20);
 // Left hand holds reins; right hand performs a stylized cavalry saber swing.
 const swing=fire?[0,.45,1,.75,.32,0][frame]:0;
 const left=[-.15,.24,z+.55],right=[.27+swing*.07,.12+swing*.35,z+.56+swing*.32];
 for(const [side,hand] of [[-1,left],[1,right]]){
  const sh=[side*.20,chest[1],z+.87],el=[side*.25,.06+lean,z+.64+swing*.10*(side===1?1:0)];
  link(sh,el,.085,.081,colors.cloth);link(el,hand,.065,.062,colors.cloth);ell(hand,.045,.05,.05,colors.skin);
 }
 const tip=[right[0]+.07,right[1]+.23+swing*.29,right[2]+.40-swing*.20];
 link(right,tip,.018,.025,colors.buck);link([right[0]-.05,right[1],right[2]],[right[0]+.06,right[1],right[2]],.022,.022,saddle);
 if(team===0||team===1){const mark=team===0?[66,158,255]:[245,76,68];ell([headR[0],headR[1],headR[2]+.033],.145,.145,.025,mark,[0,0,1],5,20);for(const side of [-1,1])ell([side*.205,chest[1],z+.84],.101,.098,.032,mark);}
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
root.GeneralAsset05=Object.freeze({counts,dirs,render,sprite,direction,draw,sheet,sourceSize:N});
})(window);