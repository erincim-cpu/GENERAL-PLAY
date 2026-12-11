// GENERAL V8.3 combined-arms regression. Run: node tests/ai-tactics.test.cjs
function run(E){
 const assert=(v,m)=>{if(!v)throw Error(m);};
 const deck=['rifle','mg','ltank','gun','heavy'];
 const init=()=>{E.startBattle({mode:'camp',lvl:49,deck,lv0:Object.fromEntries(deck.map(k=>[k,1])),seed:42,tcard:'wire'});E.B.sim=true;E.B.en[1]=10;};
 init();
 let p=E.aiSupport('ltank',1);assert(p&&p.first==='ltank'&&p.second==='mg','Tank escort');
 p=E.aiSupport('gun',1);assert(p&&p.first==='rifle'&&p.second==='gun','Artillery screen first');
 p=E.aiSupport('heavy',1);assert(p&&p.first==='heavy'&&p.second==='rifle','Heavy tank cap');
 E.cmd(1,'d','rifle',1);
 assert(E.aiSupport('ltank',1)===null,'Existing escort should not be duplicated');
 assert(E.aiSupport('gun',1)===null,'Existing front should not be duplicated');
 assert(E.aiAttackLane('gun')===1,'Artillery should join screened lane');
 E.B.units[0].hp=0;assert(E.aiSupport('gun',1)?.first==='rifle','Dead front must not count');
 init();E.B.plan='gun';E.B.aiT=0;E.B.L.terr=[];E.B.L.eco=1;
 let deps=[];E.H.meta=(t,k,c)=>{if(t===1&&k==='dep')deps.push(c);};
 E.update(E.STEP);assert(deps[0]==='rifle'&&E.B.aiWave?.k==='gun','Screen deployed before artillery');
 const lane=E.B.aiWave.lane;
 for(let i=0;i<180&&deps.length<2;i++)E.update(E.STEP);
 assert(deps[1]==='gun'&&E.B.units.some(u=>u.type==='gun'&&u.lane===lane),'Artillery wave same lane');
 assert(E.B.en[1]>=0&&E.B.en[1]<=10,'Energy gate');
 E.H.meta=()=>{};
 return {checks:10,result:'pass'};
}
if(require.main===module){
 const fs=require('node:fs'),path=require('node:path');
 const source=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8').match(/<script id="motor">([\s\S]*?)<\/script>/);
 const engine={exports:{}};new Function('module',source[1])(engine);console.log(run(engine.exports));
}
module.exports=run;
