/* GENERAL / Asset 02 — deterministic 8-direction machine-gun infantry animation renderer.
   512x512 source frames. Transparent runtime; white-background export.
   No flags, marks, words, or ground shadows. Fixed orthographic camera, elevation 45 degrees. */
(function(root){
'use strict';
const N=512,ANCHOR=330,S=160,E=Math.SQRT1_2,TAU=Math.PI*2;
const counts=Object.freeze({idle:4,walk:8,run:8,fire:6,death:8});
const dirs=Object.freeze(['N','NE','E','SE','S','SW','W','NW']);
const cache=new Map();
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,s)=>a.map(v=>v*s),dot=(a,b)=>a.reduce((r,v,i)=>r+v*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=a=>mul(a,1/(Math.hypot(...a)||1));
const mix=(a,b,t)=>add(mul(a,1-t),mul(b,t));
const colors={cloth:[81,91,56],seam:[55,64,42],pants:[76,84,53],leather:[84,65,44],strap:[139,112,72],pack:[113,105,65],roll:[121,116,79],boot:[60,46,34],steel:[61,69,49],rim:[43,51,37],skin:[173,130,96],wood:[119,75,42],gun:[50,55,49],buck:[146,142,117]};
function render(dir,state,frame,white=false,team=null){
 if(!Object.hasOwn(counts,state))throw Error('Unknown animation');
 dir=((Math.round(dir)%8)+8)%8;frame=((Math.floor(frame)%counts[state])+counts[state])%counts[state];
 const cv=document.createElement('canvas');cv.width=cv.height=N;const g=cv.getContext('2d');
 if(white){g.fillStyle='#fff';g.fillRect(0,0,N,N);}
 const faces=[],ang=dir*Math.PI/4,c=Math.cos(ang),s=Math.sin(ang);
 const phase=TAU*frame/counts[state],moving=state==='walk'||state==='run',run=state==='run';
 const gait=moving?Math.sin(phase):0,op=moving?Math.cos(phase):0,fire=state==='fire',death=state==='death';
 const collapse=death?Math.min(1,Math.max(0,(frame-1)/5)):0,fall=collapse*1.47;
 const bob=moving?(run?.07:.035)*(1-Math.cos(phase*2))/2:state==='idle'?.009*Math.sin(phase):0;
 const lean=run?.22:state==='walk'?.09:fire?.11:.03;
 const recoil=fire?[0,.035,.012,.045,.012,0][frame]:0;
 const lift=(v)=>{let [x,y,z]=v;x*=1.18;z*=0.93;y+=Math.max(0,z-.80)*0.06*(moving?1:.45);v=[x,y,z];const a=z*Math.sin(fall),b=z*Math.cos(fall);y=y*Math.cos(fall)-a+.75*Math.sin(fall);z=b+v[1]*Math.sin(fall)+.06*collapse;
 return [x*c+y*s,x*s-y*c,z];};
 const project=a=>[N/2+a[0]*S,ANCHOR+(a[1]*E-a[2]*E)*S,a[1]*E+a[2]*E];
 let propTransform=null;
 function face(points,col){const world=points.map(p=>lift(propTransform?propTransform(p):p)),a=world[0],b=world[1],d=world[2];const normal=norm(cross(sub(b,a),sub(d,a)));const view=[0,E,E];if(dot(normal,view)<0)return;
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
 const hipZ=.91+bob,hip=[0,0,hipZ],chest=[0,lean*.58,1.34+bob],neck=[0,lean*.95,1.55+bob],head=[0,lean+.015,1.67+bob];
 // Legs: opposite strides, articulated knee/ankle, leather boots and gaiters.
 for(const sign of [-1,1]){
  const step=gait*sign*(run?.41:.25),up=moving?Math.max(0,op*sign)*(run?.20:.105):0;
  const h=[sign*.105,0,hipZ],k=[sign*.115,step*.48+.065,.49+bob*.4+up*.38],a=[sign*.12,step,.13+up];
  link(h,k,.103,.092,colors.pants);link(k,a,.077,.077,colors.pants);ell(k,.083,.084,.092,colors.cloth);
  link(mix(k,a,.60),a,.078,.072,colors.boot);
  ell([a[0],a[1]+.075,a[2]-.055],.087,.157,.07,colors.boot);
  box([a[0],a[1]+.065,a[2]-.105],.14,.23,.035,colors.seam);
 }
 ell(hip,.202,.127,.155,colors.cloth);
 // Jacket: volumes, waist belt, buttons, pockets, shoulder straps and field gear.
 ell(chest,.226,.151,.274,colors.cloth,[0,lean,.98],10,16);
 ell([0,.01,hipZ+.13],.197,.136,.055,colors.leather);
 box([0,.137,hipZ+.13],.063,.025,.049,colors.buck);
 for(const x of [-.104,.104]){
  box([x,.141,1.31+bob],.116,.035,.115,colors.cloth);box([x,.16,1.355+bob],.116,.025,.032,colors.seam);
  box([x,.132,hipZ+.1],.092,.072,.12,colors.pack);
  link([x*1.25,.11,1.49+bob],[x*.78,.15,1.19+bob],.025,.016,colors.strap);
 }
 for(let j=0;j<4;j++)ell([0,.151,1.15+j*.07+bob],.012,.013,.012,colors.buck);
 // Back pack, blanket roll, straps, canteen and shovel.
 ell([0,-.175,1.32+bob],.193,.126,.22,colors.pack);
 ell([0,-.196,1.54+bob],.222,.091,.085,colors.roll,[1,0,0],8,14);
 for(const x of [-.12,.12]){box([x,-.282,1.32+bob],.026,.022,.32,colors.strap);box([x,-.275,1.54+bob],.026,.036,.13,colors.leather);}
 ell([.213,-.055,hipZ+.09],.087,.071,.11,colors.steel);
 link([-.20,-.16,1.01+bob],[-.20,-.24,1.35+bob],.019,.019,colors.wood);
 box([-.20,-.245,1.37+bob],.091,.036,.12,colors.steel);
 // Neck, ears, face and curved steel helmet.
 ell(neck,.073,.07,.095,colors.skin);
 ell(head,.098,.093,.137,colors.skin,[0,.07,1],10,16);
 for(const x of [-.098,.098])ell([x,head[1],head[2]-.015],.027,.032,.041,colors.skin);
 ell([0,head[1]+.092,head[2]-.021],.026,.041,.035,colors.skin);
 for(const x of [-.036,.036])ell([x,head[1]+.081,head[2]+.018],.014,.017,.009,colors.leather);
 ell([0,head[1]+.076,head[2]-.059],.028,.012,.007,colors.leather);
 ell([0,head[1]-.008,head[2]+.066],0.148,0.139,0.096,colors.steel,[0,0,1],10,20);
 ell([0,head[1]+.003,head[2]+.015],0.165,0.152,0.035,colors.rim,[0,0,1],5,20);
 // Arms: carry rifle across chest, shoulder it for firing, recoil then recover.
 const aim=fire?[.75,1,1,1,1,.75][frame]:.12;
 const stock=[.145,.10+aim*.06-recoil,1.16+bob+aim*.20], muzzle=[-.14*(1-aim),.89-recoil,1.07+bob+aim*.31];
 const right=mix(stock,muzzle,.22),left=mix(stock,muzzle,.57);
 for(const [sign,hand] of [[1,right],[-1,left]]){
  const sh=[sign*.217,lean*.54,1.46+bob],el=[sign*(.26-aim*.025),.13+aim*.09,1.19+bob+aim*.12];
  ell(sh,.095,.095,.105,colors.cloth);link(sh,el,.087,.083,colors.cloth);link(el,hand,.066,.062,colors.cloth);ell(hand,.047,.05,.052,colors.skin);
 }
 // Larger cosmetic game prop, anchored to the carrying pose.
 const propPivot=mix(stock,muzzle,.30),propAxis=norm(sub(muzzle,stock));
 const enlargeProp=p=>{const q=sub(p,propPivot),along=mul(propAxis,dot(q,propAxis));return add(propPivot,add(mul(along,1.28),mul(sub(q,along),1.45)));};
 propTransform=enlargeProp;
 // Heavier automatic weapon: distinctive receiver, magazine, folded support and ammunition pouch.
 const receiver=mix(stock,muzzle,.43),front=mix(stock,muzzle,.72),v=norm(sub(muzzle,stock));
 link(stock,mix(stock,muzzle,.29),.053,.041,colors.wood);
 link(mix(stock,muzzle,.23),mix(stock,muzzle,.63),.052,.043,colors.gun);
 link(mix(stock,muzzle,.55),mix(stock,muzzle,.86),.033,.031,colors.steel);
 link(mix(stock,muzzle,.82),muzzle,.019,.019,colors.gun);
 ell(receiver,.052,.059,.047,colors.steel);
 box([receiver[0],receiver[1],receiver[2]-.10],.095,.12,.19,colors.gun);
 for(let j=0;j<4;j++)box([receiver[0]-.047,receiver[1]-.04+j*.022,receiver[2]-.10],.008,.007,.15,colors.steel);
 for(const sign of [-1,1])link([front[0]+sign*.03,front[1],front[2]-.025],[front[0]+sign*.065,front[1]-.14,front[2]-.09],.014,.014,colors.gun);
 propTransform=null;
 box([-.224,-.025,hipZ+.10],.13,.19,.21,colors.pack);
 box([-.224,-.025,hipZ+.21],.14,.20,.035,colors.leather);
 propTransform=enlargeProp;
 if(fire&&(frame===1||frame===3)){ell(add(muzzle,mul(v,.08)),.046,.046,.102,[255,168,49],v,5,8);ell(add(muzzle,mul(v,.13)),.024,.024,.13,[255,243,170],v,5,8);}
 propTransform=null;

 // Distinct heavy infantry silhouette: large satchels and crossed chest straps.
 for(const side of [-1,1]){box([side*.235,-.06,1.17+bob],.17,.23,.26,colors.pack);box([side*.235,-.06,1.31+bob],.18,.24,.04,colors.leather);link([side*.17,.16,1.48+bob],[-side*.10,.19,1.13+bob],.036,.026,colors.strap);}
 if(team===0||team===1){const mark=team===0?[66,158,255]:[245,76,68];ell([0,head[1]+.003,head[2]+.032],.167,.154,.025,mark,[0,0,1],5,20);for(const side of [-1,1])ell([side*.235,lean*.54+.024,1.42+bob],.099,.098,.033,mark);box([0,-.309,1.36+bob],.19,.025,.068,mark);}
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
function draw(g,dir,state,frame,scale=104,team=null){scale*=185/160;g.drawImage(sprite(dir,state,frame,team),-scale/2,-ANCHOR/N*scale,scale,scale);}
function sheet(dir,white=true){
 const out=document.createElement('canvas');out.width=8*N;out.height=5*N;const g=out.getContext('2d');if(white){g.fillStyle='white';g.fillRect(0,0,out.width,out.height);}
 Object.entries(counts).forEach(([state,n],row)=>{for(let i=0;i<n;i++)g.drawImage(render(dir,state,i,false),i*N,row*N);});return out;
}
root.GeneralAsset02=Object.freeze({counts,dirs,render,sprite,direction,draw,sheet,sourceSize:N});
})(window);