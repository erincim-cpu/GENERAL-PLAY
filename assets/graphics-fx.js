/* GRAPHICS 1.3 — prioritized, bounded canvas effects. Rendering only. */
(function(root){
'use strict';
const kinds=new Set(['flash','boom','puff','dust','hit','splash']);
const clamp=v=>Math.max(0,Math.min(1,v));
const fract=v=>v-Math.floor(v);
function noise(seed,i){return fract(Math.sin(seed*12.9898+i*78.233)*43758.5453);}
function stamp(stops){
 const c=document.createElement('canvas');c.width=c.height=64;
 const g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);
 for(const [p,color] of stops)r.addColorStop(p,color);
 g.fillStyle=r;g.fillRect(0,0,64,64);return c;
}
let stamps;
function prepare(){return stamps||(stamps={
 fire:stamp([[0,'#ffffe9'],[.19,'#fff6a2'],[.45,'#ffb447'],[.76,'#e95c16aa'],[1,'#e95c1600']]),
 smoke:stamp([[0,'#776e60e8'],[.45,'#8c8375bc'],[.75,'#9b938568'],[1,'#9b938500']]),
 dust:stamp([[0,'#aa9165cc'],[.48,'#baaa8588'],[1,'#baaa8500']])
 });}
const priority=['flash','boom','hit','splash','puff','dust'];
function begin(effects){
 const groups=priority.map(()=>[]);let n=0;
 for(const f of effects){const i=priority.indexOf(f.k);if(i<0||!Number.isFinite(f.x)||!Number.isFinite(f.y)||!(f.max>0))continue;groups[i].push(f);n++;}
 const limit=72,selected=new Set();
 for(const group of groups)for(let i=group.length-1;i>=0&&selected.size<limit;i--)selected.add(group[i]);
 return {left:selected.size,selected,detail:n>40?1:n>20?3:5};
}
function draw(g,f,budget){
 if(!kinds.has(f.k))return false;
 // Handled but not drawn: do not fall back to the legacy renderer for excess particles.
 if(!budget.selected.has(f)||budget.left<=0)return true;
 budget.left--;
 const t=clamp(f.t/f.max),fade=1-t,r=Math.max(3,Math.min(90,f.r||20)),seed=f.x*.19+f.y*.37;
 const s=prepare(),base=g.globalAlpha;
 function puff(im,x,y,w,h,alpha){g.globalAlpha=base*clamp(alpha);g.drawImage(im,x-w/2,y-h/2,w,h);}
 function ray(x,y,dx,dy,color,alpha,width){g.globalAlpha=base*clamp(alpha);g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.moveTo(x,y);g.lineTo(x+dx,y+dy);g.stroke();}
 g.save();try{
 if(f.k==='flash'){
  puff(s.fire,f.x,f.y,38*fade+7,24*fade+5,fade);
  for(let i=0;i<Math.min(3,budget.detail);i++){const a=noise(seed,i)*Math.PI*2,l=(7+noise(seed,i+7)*13)*fade;ray(f.x,f.y,Math.cos(a)*l,Math.sin(a)*l,'#fff0b6',fade,1.8);}
 }else if(f.k==='boom'){
  for(let i=0;i<budget.detail;i++){const a=noise(seed,i)*Math.PI*2,spread=r*(.2+t*.95),x=f.x+Math.cos(a)*spread,y=f.y+Math.sin(a)*spread*.5-r*t*.7;const w=r*(.85+t*1.25);puff(s.smoke,x,y,w,w*.75,fade*.65);}
  puff(s.fire,f.x,f.y-r*t*.3,r*(1.2+t)*2,r*(.85+t*.5)*2,Math.max(0,1-t*2.3));
 }else if(f.k==='puff'||f.k==='dust'){
  const smoke=f.k==='puff';
  for(let i=0;i<Math.min(3,budget.detail);i++){const drift=(noise(seed,i)-.5)*(8+t*23);puff(smoke?s.smoke:s.dust,f.x+drift+t*5,f.y-(smoke?30:7)*t-i*2,10+t*24,smoke?9+t*22:5+t*9,fade*(smoke?.65:.45));}
 }else{
  const count=f.k==='hit'?Math.min(5,budget.detail):Math.min(4,budget.detail);
  for(let i=0;i<count;i++){const a=noise(seed,i)*Math.PI*2,l=4+t*(8+noise(seed,i+8)*14);const x=f.x+Math.cos(a)*l,y=f.y+Math.sin(a)*l*.7-5*Math.sin(Math.PI*t);ray(x,y,Math.cos(a)*4*fade,Math.sin(a)*4*fade,f.k==='hit'?'#ffd69b':'#65513a',fade,1.5);}
 }
 }finally{g.restore();}
 return true;
}
root.GeneralGraphicsFX=Object.freeze({begin,draw});
})(typeof window!=='undefined'?window:globalThis);
