// Run: node tools/energy-regression.cjs
// Headless engine only; not a mobile browser or multiplayer network test.
const fs=require('node:fs');
const path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const motor=html.match(/<script id="motor">([\s\S]*?)<\/script>/);
if(!motor)throw new Error('Missing battle engine');
const E=new Function(motor[1]+'\nreturn ENGINE;')();
function run(E) {
  const results=[];
  const check=(name,ok)=>{if(!ok)throw new Error(name);results.push(name);};
  const lv0=Object.fromEntries(E.ORDER.map(k=>[k,1]));
  const pvp={mode:'pvp',seed:42,lv0,tcard:'wire'};
  const start=(i=pvp)=>{E.startBattle(i);E.B.sim=true;};
  const ticks=n=>{for(let i=0;i<n&&!E.B.ended;i++)E.update(E.STEP);};
  const valid=()=>E.B.en.every(x=>Number.isInteger(x)&&x>=0&&x<=10);
  const cards=[...Object.values(E.types),...Object.values(E.TERR)];
  check('20 integer card costs within 1..10',cards.length===20&&cards.every(x=>Number.isInteger(x.cost)&&x.cost>=1&&x.cost<=10));
  start();check('Starting energy 4/4',E.B.en.join()==='4,4');
  ticks(119);check('No early energy credit',E.B.en[0]===4);
  ticks(1);check('Energy after four seconds',E.B.en[0]===5);
  ticks(6000);check('Energy cap and fractional reset',E.B.en.join()==='10,10'&&E.B.enFrac.join()==='0,0');
  start();E.cmd(0,'d','heavy',1);check('Unaffordable card rejected',E.B.en[0]===4&&E.B.units.length===0);
  E.cmd(0,'d','mg',1);check('Deployment costs three',E.B.en[0]===1&&E.B.units.length===1);
  const x=E.B.units[0].x;ticks(90);check('Unit moves',E.B.units[0].x>x);
  start();E.cmd(0,'e');check('Supply costs three',E.B.en[0]===1&&E.B.eco[0]===2);
  ticks(100);check('Supply accelerates generation',E.B.en[0]===2);
  start();E.cmd(0,'t','wire',1);check('Terrain spends two and consumes one use',E.B.en[0]===2&&E.B.tLeft[0]===2);
  start({mode:'camp',lvl:0,seed:42,lv0,tcard:'wire',boost:true});check('Fuel adds two',E.B.en.join()==='6,4');
  const cases=[];
  for(const lvl of [0,19,49,99]){
    start({mode:'camp',lvl,seed:42,lv0,tcard:'wire'});
    let count=0,fire=false,range=true;
    E.H.meta=(t,k)=>{if(t===1&&k==='dep')count++;};
    for(let i=0;i<3600&&!E.B.ended;i++){
      if(i%180===0)E.cmd(0,'d','rifle',(i/180)%3);
      E.update(E.STEP);range&&=valid();fire||=E.B.shots.length>0;
    }
    cases.push({level:lvl+1,seconds:Math.round(E.B.time),aiDeploys:count,fire,range,hp:E.B.hp.map(Math.round)});
  }
  E.H.meta=()=>{};
  check('AI deployment, firing and energy in four campaign simulations',cases.every(x=>x.range&&x.aiDeploys>0&&x.fire));
  const log=[[0,0,'d','mg',1],[0,1,'d','rifle',1],[120,1,'d','rifle',0]];
  const a=E.replay(pvp,log,1800),b=E.replay(pvp,log,1800);
  check('Deterministic replay',a.hash===b.hash);
  return {passed:results.length,results,cases,replayHash:a.hash};
}
console.log(JSON.stringify(run(E),null,2));
