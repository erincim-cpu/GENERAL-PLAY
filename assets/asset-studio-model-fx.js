/* V3.9 deterministic cosmetic destruction effects for transparent sprite baking. */
(function(root){
'use strict';
function effectPlan(box,frame,count,intensity=1){
 const t=Math.max(0,Math.min(1,frame/Math.max(1,count-1))),a=Math.max(0,Math.min(1,intensity)),w=box.right-box.left+1,h=box.bottom-box.top+1;
 const x=(box.left+box.right)/2,y=box.top+h*.42;
 const smoke=[];
 if(t>0&&a>0)for(let i=0;i<7;i++){
  const q=Math.max(0,t-i*.075);if(!q)continue;
  const r=Math.min(39,Math.max(4,w*(.035+q*.085))),cx=x+Math.sin(i*2.3+q*4)*w*.10*q,cy=y-h*(.14+q*.67)-i*2;
  smoke.push({x:Math.max(r+3,Math.min(509-r,cx)),y:Math.max(r+3,Math.min(509-r,cy)),r,alpha:a*Math.min(.48,q*.75)*(.9-i*.065)});
 }
 return {dark:a*t*.63,flash:a*Math.max(0,1-Math.abs(t-.28)/.24)*.85,smoke,x,y,t};
}
function paint(g,source,s,f,n,intensity){
 g.clearRect(0,0,512,512);g.drawImage(source,0,0,512,512);
 if(s!=='death'||!f||!intensity)return;
 const data=g.getImageData(0,0,512,512).data;let left=512,top=512,right=-1,bottom=-1;
 for(let y=0;y<512;y++)for(let x=0;x<512;x++)if(data[(y*512+x)*4+3]>24){left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);}
 if(right<left)return;
 const p=effectPlan({left,right,top,bottom},f,n,intensity);
 g.save();g.globalCompositeOperation='source-atop';g.fillStyle='rgba(35,29,23,'+p.dark+')';g.fillRect(0,0,512,512);g.restore();
 if(p.flash>0){const r=Math.min(35,Math.max(6,(right-left)*.12)),x=Math.max(r+3,Math.min(509-r,p.x)),y=Math.max(r+3,Math.min(509-r,p.y));const gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,'rgba(255,236,156,'+p.flash+')');gr.addColorStop(.35,'rgba(242,120,38,'+p.flash*.7+')');gr.addColorStop(1,'rgba(115,48,19,0)');g.fillStyle=gr;g.fillRect(x-r,y-r,2*r,2*r);}
 for(const q of p.smoke){const gr=g.createRadialGradient(q.x,q.y,0,q.x,q.y,q.r);gr.addColorStop(0,'rgba(48,44,39,'+q.alpha+')');gr.addColorStop(.5,'rgba(73,67,59,'+q.alpha*.65+')');gr.addColorStop(1,'rgba(80,75,69,0)');g.fillStyle=gr;g.fillRect(q.x-q.r,q.y-q.r,2*q.r,2*q.r);}
}
root.GeneralModelFX=Object.freeze({effectPlan,paint});
})(window);