/* V3.2: local ZIP review and sprite quality diagnostics. No AI or game changes. */
(function(){
'use strict';
const TYPES=units,MAX=40*1024*1024;
function indexZip(bytes){
 const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),u16=p=>v.getUint16(p,true),u32=p=>v.getUint32(p,true);
 let end=-1;for(let p=bytes.length-22;p>=Math.max(0,bytes.length-65557);p--)if(u32(p)===0x06054b50&&p+22+u16(p+20)===bytes.length){end=p;break;}
 if(end<0||u16(end+4)||u16(end+6)||u16(end+8)!==u16(end+10))throw Error('ZIP geçersiz.');
 const n=u16(end+10),size=u32(end+12),start=u32(end+16);if(n>300||start+size>end)throw Error('ZIP dizini geçersiz.');
 let p=start;const map=new Map();
 for(let j=0;j<n;j++){
  if(p+46>start+size||u32(p)!==0x02014b50)throw Error('ZIP kaydı bozuk.');
  const flags=u16(p+8),method=u16(p+10),crc=u32(p+16),compressed=u32(p+20),plain=u32(p+24),len=u16(p+28),extra=u16(p+30),comment=u16(p+32),off=u32(p+42);
  if(p+46+len+extra+comment>start+size)throw Error('ZIP adı bozuk.');
  const parts=new TextDecoder().decode(bytes.subarray(p+46,p+46+len)).split('/');const name=parts.pop().toUpperCase(),type=parts.length?parts.at(-1).toLowerCase():'rifle';p+=46+len+extra+comment;
  const dir=name.replace(/\.WEBP$/,'');if(!dirs.includes(dir)||!name.endsWith('.WEBP')||!TYPES.includes(type))continue;const id=type+'/'+dir;
  if(map.has(id)||flags&1||![0,8].includes(method)||plain>MAX||compressed>MAX||off+30>start||u32(off)!==0x04034b50)throw Error('ZIP atlas kaydı desteklenmiyor.');
  const begin=off+30+u16(off+26)+u16(off+28);if(begin+compressed>start)throw Error('ZIP atlas verisi eksik.');
  map.set(id,{method,plain,crc,data:bytes.subarray(begin,begin+compressed)});
 }
 if(!map.size)throw Error('ZIP içinde WebP atlası bulunamadı.');for(const t of TYPES){const n=dirs.filter(d=>map.has(t+'/'+d)).length;if(n!==0&&n!==8)throw Error(t+': sekiz yön gerekli.');}return map;
}
function crc32(data){let c=0xffffffff;for(const b of data){c^=b;for(let j=0;j<8;j++)c=(c>>>1)^((c&1)?0xedb88320:0);}return(c^0xffffffff)>>>0;}
async function unpack(file){
 if(file.size>MAX)throw Error('ZIP çok büyük.');
 const entries=indexZip(new Uint8Array(await file.arrayBuffer())),out=new Map();
 for(const [dir,e] of entries){
  let bytes=e.data;
  if(e.method===8){
   if(typeof DecompressionStream==='undefined')throw Error('Sıkıştırılmamış ZIP sürümünü veya 8 WebP dosyasını seçin.');
   const reader=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(),chunks=[];let total=0;
   try{for(;;){const r=await reader.read();if(r.done)break;total+=r.value.length;if(total>e.plain||total>MAX){await reader.cancel();throw Error('ZIP boyutu hatalı.');}chunks.push(r.value);}}finally{reader.releaseLock();}
   bytes=new Uint8Array(total);let p=0;for(const chunk of chunks){bytes.set(chunk,p);p+=chunk.length;}
  }
  if(bytes.length!==e.plain||crc32(bytes)!==e.crc)throw Error('ZIP doğrulanamadı.');
  out.set(dir,new Blob([bytes],{type:'image/webp'}));
 }return out;
}

function metrics(data,w){
 let left=w,top=w,right=-1,bottom=-1,solid=0,edge=false,h=2166136261;const sig=new Float32Array(16*16*4),samples=new Uint32Array(256);
 for(let y=0;y<w;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4,a=data[i+3];if(a>16){solid++;left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);if(x===0||y===0||x===w-1||y===w-1)edge=true;}
 for(let k=0;k<4;k++)h=Math.imul(h^(k===3||a?data[i+k]:0),16777619);
 const b=Math.floor(y*16/w)*16+Math.floor(x*16/w),j=b*4;samples[b]++;for(let k=0;k<3;k++)sig[j+k]+=data[i+k]*a/255;sig[j+3]+=a;}
 for(let j=0;j<256;j++)for(let k=0;k<4;k++)sig[j*4+k]/=Math.max(1,samples[j])*255;
 return {hash:h>>>0,solid,edge,width:right-left+1,height:bottom-top+1,bottom,sig};
}
function similarity(a,b){let diff=0,total=0;for(let i=0;i<a.sig.length;i++){diff+=Math.abs(a.sig[i]-b.sig[i]);total+=Math.max(a.sig[i],b.sig[i]);}return total?1-diff/total:0;}
function analyze(ms,w){const valid=ms.filter(m=>m.solid),hashes=new Set(valid.map(m=>m.hash)),heights=valid.map(m=>m.height),bottoms=valid.map(m=>m.bottom);
 let near=0;for(let i=1;i<ms.length;i++)if(ms[i].solid&&ms[i-1].solid&&similarity(ms[i],ms[i-1])>=.96)near++;
 return {unique:hashes.size,empty:ms.length-valid.length,opaque:ms.filter(m=>m.solid===w*w).length,edge:ms.filter(m=>m.edge).length,near,heightDelta:heights.length?(Math.max(...heights)-Math.min(...heights))/w:0,anchorDelta:bottoms.length?(Math.max(...bottoms)-Math.min(...bottoms))/w:0};
}
window.GeneralStudioAudit=Object.freeze({metrics,similarity,analyze});
if(typeof document==='undefined')return;
const panel=document.createElement('section');panel.className='panel';panel.innerHTML='<h2>V3.2 · Tank ve sprite kalite kontrolü</h2><p>ZIP içindeki seçili birliği incele. Eksik, boş, kenarı kesilen ve tekrar eden kareleri bul; yön benzerliği ve zemin hizası uyarılarını kontrol et.</p><label>Mevcut oyun ZIP paketi<input id="auditZip" type="file" accept=".zip"></label><div class="controls"><button id="auditLoad" disabled>Seçili birliği ZIP içinden aç</button><button id="auditNow">Seçili birliği denetle</button></div><p id="auditMessage" role="status">Test birliği: 12 · Orta tank. Önce ZIP veya atlas seç.</p><div id="auditResults" style="overflow-x:auto"></div><p><small>Benzerlik ve hizalama sayısal tahmindir; gerçek 45° kamera, doğru tank anatomisi ve farklı yönler insan gözüyle onaylanmalıdır. İmha pozları doğal olarak daha alçak olabilir.</small></p>';
document.querySelector('main').insertBefore(panel,document.getElementById('videoPanel'));
let zip=null;
function audit(){const t=u(),out=$('auditResults');out.replaceChildren();const table=document.createElement('table');table.style.cssText='border-collapse:collapse;width:100%;font-size:13px;text-align:left';const line=(values,header=false)=>{const tr=document.createElement('tr');for(const value of values){const td=document.createElement(header?'th':'td');td.style.cssText='padding:6px;border-bottom:1px solid #485842;white-space:nowrap';td.textContent=value;tr.append(td);}table.append(tr);};
 line(['Yön','Hareket','Farklı / toplam','Uyarı'],true);let done=0,issues=0;const still=[];
 for(let di=0;di<8;di++){const r=rec(t,di);if(!r){line([dirs[di],'—','0 / 34','Eksik yön']);continue;}
 const g=r.cv.getContext('2d');for(let ri=0;ri<states.length;ri++){const st=states[ri],n=V.counts[st];if(!r.rows.has(st)){line([dirs[di],labels[ri],'0 / '+n,'Eksik']);continue;}const ms=Array.from({length:n},(_,f)=>metrics(g.getImageData(f*C,ri*C,C,C).data,C));const a=analyze(ms,C),warn=[];done+=n;
 if(a.empty)warn.push(a.empty+' boş');if(a.opaque)warn.push(a.opaque+' opak');if(a.edge)warn.push(a.edge+' kenar');if(a.unique<n-a.empty)warn.push((n-a.empty-a.unique)+' tekrar');if(a.near)warn.push(a.near+' benzer geçiş');if(st!=='death'&&a.heightDelta>.15)warn.push('ölçek');if(st!=='death'&&a.anchorDelta>.10)warn.push('zemin');if(warn.length)issues++;
 line([dirs[di],labels[ri],a.unique+' / '+n,warn.join(', ')||'—']);if(st==='idle'&&ms[0].solid)still.push({d:dirs[di],m:ms[0]});}}
 out.append(table);const pairs=[];for(let i=0;i<still.length;i++)for(let j=i+1;j<still.length;j++){const z=similarity(still[i].m,still[j].m);if(z>=.94)pairs.push(still[i].d+' / '+still[j].d+' %'+Math.round(z*100));}
 const note=document.createElement('p');note.textContent=pairs.length?'Çok benzer yönler: '+pairs.join(' · '):'Çok benzer yön bulunmadı (yalnızca mevcut ilk bekleme kareleri karşılaştırıldı).';out.prepend(note);$('auditMessage').textContent=names[units.indexOf(t)]+' · '+done+'/272 hücre incelendi · '+issues+' animasyon satırında uyarı. Bu sonuç görsel onay değildir.';}
 $('auditNow').onclick=()=>{if(!busy)audit();};
 $('auditZip').onchange=e=>{zip=e.target.files[0]||null;$('auditLoad').disabled=!zip;$('auditMessage').textContent=zip?'ZIP seçildi. Açılacak birliği seç.':'ZIP seçilmedi.';};
 $('auditLoad').onclick=()=>{if(!zip||busy)return;const t=u();$('auditLoad').disabled=true;run(async()=>{try{const map=await unpack(zip),pending=new Map();for(let i=0;i<8;i++){const b=map.get(t+'/'+dirs[i]);if(!b)throw Error('ZIP içinde '+t+' için sekiz yön yok.');const im=await image(b);if(![1024,2048].includes(im.width)||im.height!==im.width*5/8)throw Error('Atlas boyutu hatalı: '+dirs[i]);const c=cv(8*C,5*C);c.getContext('2d').drawImage(im,0,0,c.width,c.height);pending.set(i,{cv:c,rows:new Set(states)});}for(const [i,r] of pending)packs.set(key(t,i),r);audit();msg('ZIP inceleme için açıldı. Dışa aktarma mevcut şeffaflık ve kenar kontrolünü ayrıca uygular.');}finally{$('auditLoad').disabled=!zip;}});};
 $('unit').addEventListener('change',()=>{ $('auditResults').replaceChildren();$('auditMessage').textContent='Seçili birlik: '+names[units.indexOf(u())]+'. Denetle veya ZIP içinden aç.';});
 $('unit').value='mtank';changed();
})();
