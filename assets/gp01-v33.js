/* GP01 V3.3 isolated graphics adapter. Combat simulation remains unchanged. */
(function(root){
'use strict';
const dirs=['N','NE','E','SE','S','SW','W','NW'],teams=['blue_gray','khaki'];
const counts={idle:4,walk:8,run:8,fire:6,reload:6,hit:4,death:6},rows=Object.keys(counts);
const C=128,MAX=12*1024*1024,expected=new Set(teams.flatMap(t=>dirs.map(d=>'gp01/'+t+'/'+d+'.webp')));
let pack=null,busy=false;
function unpack(bytes){
 if(bytes.length>MAX||bytes.length<22)throw Error('GP01 ZIP boyutu geçersiz.');
 const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),u16=p=>v.getUint16(p,true),u32=p=>v.getUint32(p,true);
 let end=-1;for(let p=bytes.length-22;p>=Math.max(0,bytes.length-65557);p--)if(u32(p)===0x06054b50&&p+22+u16(p+20)===bytes.length){end=p;break;}
 if(end<0||u16(end+4)||u16(end+6)||u16(end+8)!==u16(end+10))throw Error('ZIP geçersiz.');
 const n=u16(end+10),start=u32(end+16),size=u32(end+12);if(n>80||start+size>end)throw Error('ZIP dizini geçersiz.');
 const out=new Map();let p=start;
 for(let i=0;i<n;i++){
  if(p+46>start+size||u32(p)!==0x02014b50)throw Error('ZIP kayıt hatası.');
  const flags=u16(p+8),method=u16(p+10),crc=u32(p+16),compressed=u32(p+20),plain=u32(p+24),len=u16(p+28),extra=u16(p+30),comment=u16(p+32),off=u32(p+42);
  if(p+46+len+extra+comment>start+size)throw Error('ZIP ad hatası.');
  const name=new TextDecoder().decode(bytes.subarray(p+46,p+46+len));p+=46+len+extra+comment;
  if(!expected.has(name))continue;
  if(out.has(name)||flags&1||method!==0||plain!==compressed||plain>1024*1024||off+30>start||u32(off)!==0x04034b50)throw Error('GP01 sıkıştırılmamış ZIP gerekli.');
  const begin=off+30+u16(off+26)+u16(off+28);if(begin+plain>start)throw Error('Eksik GP01 verisi.');
  const data=bytes.subarray(begin,begin+plain);
  if(!root.GeneralPilot||root.GeneralPilot.crc32(data)!==crc)throw Error('GP01 CRC hatası.');
  out.set(name,data);
 }
 if(out.size!==16)throw Error('Her ordu için sekiz yön gerekli.');
 return out;
}
async function decode(data){
 const url=URL.createObjectURL(new Blob([data],{type:'image/webp'}));
 try{const im=new Image();im.decoding='async';await new Promise((ok,bad)=>{im.onload=ok;im.onerror=()=>bad(Error('GP01 WebP açılamadı.'));im.src=url;});
 if(im.naturalWidth!==8*C||im.naturalHeight!==7*C)throw Error('GP01 atlas ölçüsü hatalı.');
 return im;}finally{URL.revokeObjectURL(url);}
}
async function load(file,progress=()=>{}){
 if(busy)throw Error('Yükleme sürüyor.');busy=true;
 try{if(file.size>MAX)throw Error('GP01 ZIP çok büyük.');const files=unpack(new Uint8Array(await file.arrayBuffer())),next=[[],[]];let done=0;
 for(let t=0;t<2;t++)for(let d=0;d<8;d++){next[t][d]=await decode(files.get('gp01/'+teams[t]+'/'+dirs[d]+'.webp'));progress(++done,16);}
 pack=next;return true;}finally{busy=false;}
}
function draw(g,team,dir,state,frame){
 if(!pack||!Object.hasOwn(counts,state))return false;
 const n=counts[state],f=Math.max(0,Math.min(n-1,Math.floor(frame)||0)),d=((Math.round(dir)%8)+8)%8,im=pack[team?1:0][d],s=73;
 if(!im)return false;
 g.drawImage(im,f*C,rows.indexOf(state)*C,C,C,-s/2,-s*.875,s,s);return true;
}
function select(u,T,live,ft,dur,rate){
 const ht=T-(u.hitT??-9);let state='idle',elapsed=T,fps=4;
 if(live&&ht>=0&&ht<.32){state='hit';elapsed=ht;fps=12.5;}
 else if(live&&ft>=0&&ft<dur){state='fire';elapsed=ft;fps=6/dur;}
 else if(live&&u.mv){state=u.sl||T-(u._a01moving??T)<.45?'walk':'run';fps=state==='walk'?8:12;elapsed=Math.max(0,T-(u._a01moving??T));}
 else if(live&&ft>=dur&&ft<rate&&rate>dur){state='reload';elapsed=ft-dur;fps=6/Math.max(.01,rate-dur);}
 const n=counts[state],i=Math.max(0,Math.floor(elapsed*fps));
 return [state,['idle','walk','run'].includes(state)?i%n:Math.min(n-1,i)];
}
function live(g,u,T,live,dir,ft,dur,rate){if(!pack)return false;const [state,frame]=select(u,T,live,ft,dur,rate);return draw(g,u.team,dir,state,frame);}
function dead(g,d,dir){return draw(g,d.team,dir,'death',Math.min(5,Math.floor(Math.max(0,d.t)*6/.8)));}
function panel(){
 const el=document.getElementById('v2Panel');if(!el)return;
 const wrap=document.createElement('div');wrap.innerHTML='<hr><b>GP01 V3.3 · İki ordu / 7 animasyon</b><p role="status">Aday grafik paketi seçilmedi.</p><input type="file" accept=".zip"><button type="button">GP01 kapat</button>';
 el.prepend(wrap);const status=wrap.querySelector('p'),input=wrap.querySelector('input'),off=wrap.querySelector('button');
 input.setAttribute('aria-label','GP01 V3.3 grafik ZIP paketi');
 input.onchange=async()=>{const file=input.files[0];if(!file)return;input.disabled=off.disabled=true;
 try{await load(file,(n,total)=>status.textContent='GP01 yükleniyor '+n+'/'+total);status.textContent='GP01 aktif · 2 ordu · 7 animasyon (bu oturum).';}
 catch(e){status.textContent=e.message+(pack?' Önceki GP01 korunuyor.':' Eski grafikler korunuyor.');}
 finally{input.disabled=off.disabled=false;input.value='';}};
 off.onclick=()=>{pack=null;status.textContent='GP01 kapalı. Önceki grafikler aktif.';};
}
root.GeneralGP01=Object.freeze({load,draw,live,dead,select,unpack,counts,get ready(){return !!pack;}});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',panel);else panel();
})(window);
