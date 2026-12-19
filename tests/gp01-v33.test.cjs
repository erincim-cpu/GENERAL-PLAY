/* GP01 V3.3 adapter regression suite. Run: node tests/gp01-v33.test.cjs
   Synthetic stored ZIPs and mocked WebP decoding; no real-art/FPS claims. */
async function run(source) {
  let passed=0;
  const assert=(ok,msg)=>{if(!ok)throw Error(msg);};
  const check=(name,fn)=>Promise.resolve().then(fn).then(()=>{passed++;return name;});
  const results=[];
  const test=async(name,fn)=>{results.push(await check(name,fn));};
  const rejects=async(fn,pattern)=>{try{await fn();}catch(e){assert(pattern.test(e.message),e.message);return;}throw Error('Expected rejection');};
  const crc32=data=>{let c=0xffffffff;for(const b of data){c^=b;for(let j=0;j<8;j++)c=(c>>>1)^((c&1)?0xedb88320:0);}return(c^0xffffffff)>>>0;};
  const dirs=['N','NE','E','SE','S','SW','W','NW'];
  const names=['blue_gray','khaki'].flatMap(t=>dirs.map(d=>'gp01/'+t+'/'+d+'.webp'));
  function zip(list=names,opts={}){
    const chunks=[],central=[];let offset=0;
    for(const [i,name] of list.entries()){
      const n=Uint8Array.from(name,c=>c.charCodeAt(0)),data=Uint8Array.of(opts.badImage===i?0:1,i),crc=crc32(data);
      const local=new Uint8Array(30+n.length+data.length),l=new DataView(local.buffer);
      l.setUint32(0,0x04034b50,true);l.setUint16(4,20,true);l.setUint32(14,crc,true);l.setUint32(18,data.length,true);l.setUint32(22,data.length,true);l.setUint16(26,n.length,true);local.set(n,30);local.set(data,30+n.length);
      const entry=new Uint8Array(46+n.length),v=new DataView(entry.buffer);
      v.setUint32(0,0x02014b50,true);v.setUint16(4,20,true);v.setUint16(6,20,true);v.setUint16(10,opts.compressed===i?8:0,true);v.setUint32(16,opts.badCrc===i?(crc^1)>>>0:crc,true);v.setUint32(20,data.length,true);v.setUint32(24,data.length,true);v.setUint16(28,n.length,true);v.setUint32(42,offset,true);entry.set(n,46);
      chunks.push(local);central.push(entry);offset+=local.length;
    }
    const size=central.reduce((s,c)=>s+c.length,0),end=new Uint8Array(22),v=new DataView(end.buffer);
    v.setUint32(0,0x06054b50,true);v.setUint16(8,list.length,true);v.setUint16(10,list.length,true);v.setUint32(12,size,true);v.setUint32(16,offset,true);
    const out=new Uint8Array(offset+size+22);let p=0;for(const c of [...chunks,...central,end]){out.set(c,p);p+=c.length;}return out;
  }
  let seq=0;const urls=new Map();
  const root={GeneralPilot:{crc32}};
  class MockBlob{constructor(parts){this.bytes=parts[0];}}
  const url={createObjectURL(b){const id='mock:'+seq++;urls.set(id,b.bytes);return id;},revokeObjectURL(id){urls.delete(id);}};
  class MockImage{set src(id){const b=urls.get(id);this.index=b[1];this.naturalWidth=b[0]===1?1024:1;this.naturalHeight=896;this.onload();}}
  class Decoder{decode(b){return String.fromCharCode(...b);}}
  new Function('window','document','URL','Blob','Image','TextDecoder',source)(root,{readyState:'loading',addEventListener(){}},url,MockBlob,MockImage,Decoder);
  const gp=root.GeneralGP01,file=b=>({size:b.length,arrayBuffer:async()=>b.buffer});
  const states=['idle','walk','run','fire','reload','hit','death'];
  const selected=(u,T,live,ft,dur,rate)=>gp.select(u,T,live,ft,dur,rate);
  await test('inactive adapter returns false',()=>assert(!gp.ready&&!gp.draw({},0,0,'idle',0),'inactive fallback'));
  await test('valid ZIP contains all 16 atlases',()=>assert(gp.unpack(zip()).size===16,'atlas count'));
  await test('missing direction is rejected',()=>rejects(()=>gp.unpack(zip(names.slice(1))),/sekiz yön/));
  await test('duplicate direction is rejected',()=>rejects(()=>gp.unpack(zip([...names,names[0]])),/ZIP/));
  await test('CRC mismatch is rejected',()=>rejects(()=>gp.unpack(zip(names,{badCrc:0})),/CRC/));
  await test('compressed atlas is rejected',()=>rejects(()=>gp.unpack(zip(names,{compressed:0})),/ZIP/));
  await test('truncated ZIP is rejected',()=>rejects(()=>gp.unpack(zip().slice(0,-3)),/ZIP/));
  await test('load all 16 atlases atomically',async()=>{let count=0;await gp.load(file(zip()),(n,total)=>{assert(n===++count&&total===16,'progress');});assert(gp.ready&&count===16&&urls.size===0,'load');});
  await test('all 672 frame addresses match rows, directions and teams',()=>{
    let count=0;for(let t=0;t<2;t++)for(let d=0;d<8;d++)for(const [row,state] of states.entries())for(let f=0;f<gp.counts[state];f++){
      assert(gp.draw({drawImage(im,x,y,w,h){assert(im.index===t*8+d&&x===f*128&&y===row*128&&w===128&&h===128,'frame address');count++;}},t,d,state,f),'draw');
    }assert(count===672,'frame count');
  });
  await test('draw clamps frame and wraps direction',()=>{gp.draw({drawImage(im,x,y){assert(im.index===7&&x===3*128&&y===0,'clamp');}},0,-1,'idle',99);});
  await test('idle, walk, run, fire, reload, hit state selection',()=>{
    const cases=[[{},2,true,3,.4,1,'idle'],[{mv:true,_a01moving:1.8},2,true,3,.4,1,'walk'],[{mv:true,_a01moving:1},2,true,3,.4,1,'run'],[{},2,true,.1,.4,1,'fire'],[{},2,true,.6,.4,1,'reload'],[{hitT:1.9},2,true,3,.4,1,'hit'],[{mv:true},2,false,0,.4,1,'idle']];
    for(const [u,T,live,ft,dur,rate,want] of cases){const [state,f]=selected(u,T,live,ft,dur,rate);assert(state===want&&f>=0&&f<gp.counts[state],'state '+want);}
  });
  await test('death stays on final frame',()=>gp.dead({drawImage(im,x,y){assert(x===5*128&&y===6*128,'death');}},{team:1,t:8},3));
  await test('failed decode preserves previously loaded pack',async()=>{await rejects(()=>gp.load(file(zip(names,{badImage:7}))),/ölçüsü/);assert(gp.ready&&urls.size===0,'previous pack preserved');assert(gp.draw({drawImage(){}},0,0,'idle',0),'fallback pack');});
  await test('concurrent load is rejected',async()=>{const first=gp.load(file(zip()));await rejects(()=>gp.load(file(zip())),/Yükleme sürüyor/);await first;});
  return {passed,results};
}
if(typeof module!=='undefined'&&require.main===module){
  const fs=require('node:fs'),path=require('node:path');
  run(fs.readFileSync(path.join(__dirname,'../assets/gp01-v33.js'),'utf8')).then(r=>{for(const name of r.results)console.log('PASS '+name);console.log(r.passed+' tests passed');}).catch(e=>{console.error(e);process.exitCode=1;});
}
