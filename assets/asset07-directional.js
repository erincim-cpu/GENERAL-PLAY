/* GENERAL / Asset 07 — deterministic 8-direction mortar crew animation renderer.
   512x512 source frames. Transparent runtime; white-background export.
   No flags, marks, words, or ground shadows. Fixed orthographic camera, elevation 45 degrees. */
(function(root){
'use strict';
const N=512,ANCHOR=320,S=140,E=Math.SQRT1_2,TAU=Math.PI*2;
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
 // Period-inspired fictional mortar silhouette and a single uniformed crew member.
 const paint=[91,99,76],metal=[58,65,55],rim=[119,126,99];
 const bob=moving?(run?.07:.035)*(1-Math.cos(phase*2))/2:.008*Math.sin(phase);
 const crouch=moving?0:fire?.30:.22,down=collapse*.6;
 const z=1+bob-crouch-down;
 const bx=moving?.30:.43,by=moving?-.24:-.38;
 const hip=[bx,by,z-.1],chest=[bx,by+.04,z+.33],head=[bx,by+.07,z+.68];
 // Kneeling/standing transition, alternating leg poses for movement.
 for(const side of [-1,1]){
  const stride=moving?Math.sin(phase+(side===1?0:Math.PI))*(run?.30:.20):side*.08;
  const step=moving?Math.max(0,Math.cos(phase+(side===1?0:Math.PI)))*.13:0;
  const h=[bx+side*.10,by,z-.1],k=[bx+side*.13,by+stride*.45+.14,Math.max(.14,.48-crouch*.6+step-down*.5)],f=[bx+side*.13,by+stride-.06,.10+step];
  link(h,k,.098,.088,colors.pants);link(k,f,.068,.065,colors.boot);
  ell([f[0],f[1]+.055,f[2]-.035],.078,.12,.065,colors.boot);
 }
 ell(hip,.19,.12,.13,colors.pants);
 ell(chest,.21,.14,.25,colors.cloth,[0,.10,1],10,16);
 ell([bx,by,z+.02],.20,.14,.045,colors.leather);
 box([bx,by+.145,z+.02],.065,.027,.04,colors.buck);
 for(const side of [-1,1]){
  box([bx+side*.10,by+.15,z+.29],.09,.035,.12,colors.cloth);
  box([bx+side*.12,by+.14,z+.04],.09,.06,.12,colors.pack);
 }
 ell([bx,by-.15,z+.31],.16,.11,.18,colors.pack);
 ell([bx,by-.16,z+.49],.18,.07,.065,colors.roll,[1,0,0]);
 ell([bx,by+.05,z+.54],.067,.067,.09,colors.skin);
 ell(head,.096,.09,.126,colors.skin,[0,.04,1],10,16);
 ell([bx,head[1]+.084,head[2]-.023],.024,.034,.029,colors.skin);
 ell([bx,head[1]-.005,head[2]+.059],.123,.116,.10,colors.steel,[0,0,1],10,20);
 ell([bx,head[1],head[2]+.015],.14,.137,.025,colors.rim,[0,0,1],5,20);
 // Compact game-art prop. During movement the piece travels alongside the crew.
 const mx=-.22,my=moving?.04:.27;
 const base=[mx,my,.085+bob*(moving?1:0)],top=[mx,my+.29,1.04-collapse*.40],v=norm(sub(top,base));
 ell([mx,my,.08],.29,.28,.06,paint,[0,0,1],6,16);
 ell([mx,my,.15],.12,.11,.075,metal);
 link(base,top,.071,.071,paint);
 ell(top,.086,.086,.033,rim,v,8,16);
 ell(add(top,mul(v,.023)),.045,.045,.009,[36,39,32],v,6,16);
 for(const side of [-1,1])link([mx+side*.045,my+.13,.57],[mx+side*.22,my+.28,.10],.027,.027,metal);
 box([-.30,-.45,.14],.36,.31,.27,colors.pack);
 box([-.30,-.45,.29],.38,.33,.035,colors.leather);
 const reach=fire?[.2,.65,1,.65,.3,.1][frame]:0;
 const left=[bx-.21,by+.17,z+.24+reach*.19],right=[bx+.17,by+.22,z+.20+reach*.20];
 for(const [side,hand] of [[-1,left],[1,right]]){
  const sh=[bx+side*.20,by+.04,z+.45],el=[bx+side*.24,by+.10,z+.25];
  link(sh,el,.083,.079,colors.cloth);link(el,hand,.062,.058,colors.cloth);ell(hand,.046,.047,.046,colors.skin);
 }
 if(fire&&frame===3){ell(add(top,mul(v,.12)),.095,.095,.15,[255,165,54],v,6,10);ell(add(top,mul(v,.18)),.043,.043,.14,[255,238,159],v,6,10);}
 if(death&&frame>2){box([-.51,-.45,.08],.17,.12,.13,metal);ell([-.19,.10,.21],.10,.10,.10,[53,52,44]);}
 if(team===0||team===1){const mark=team===0?[66,158,255]:[245,76,68];box([-.30,-.612,.19],.25,.018,.075,mark);box([-.30,-.288,.19],.25,.018,.075,mark);ell([bx,head[1],head[2]+.030],.141,.138,.022,mark,[0,0,1],5,20);}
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
root.GeneralAsset07=Object.freeze({counts,dirs,render,sprite,direction,draw,sheet,sourceSize:N});
})(window);