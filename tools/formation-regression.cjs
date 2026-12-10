'use strict';
// Run: node tools/formation-regression.cjs
// Headless V7.4+ combined-arms tests; not a browser/network test.
const fs=require('node:fs');
const path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const motor=html.match(/<script id="motor">([\s\S]*?)<\/script>/);
if(!motor)throw Error('Missing battle engine');
const E=new Function(motor[1]+'\nreturn ENGINE;')();
function run(E){
 const tests=[],cases=[];
 const check=(name,ok)=>{if(!ok)throw Error(name);tests.push(name)};
 const init={mode:'pvp',seed:42,lv0:Object.fromEntries(E.ORDER.map(k=>[k,1])),tcard:'wire'};
 const start=()=>{E.startBattle(init);E.B.sim=true;};
 const put=(team,key,lane,x)=>{E.B.en[team]=10;E.cmd(team,'d',key,[lane,x]);const u=E.B.units[E.B.units.length-1];u.x=x;u.y=E.LANES[lane];return u;};
 for(const team of [0,1]){
  const dir=team?-1:1,x=team?14:6;
  start();
  const tank=put(team,'heavy',1,x),rifle=put(team,'rifle',1,x-dir*.6),gun=put(team,'gun',1,x-dir*1.3),scout=put(team,'acar',1,x-dir*.8),other=put(team,'heavy',0,x+dir*.3);
  check(`Team ${team}: rifle escorts tank`,E.formationLink(rifle)?.lead===tank);
  check(`Team ${team}: artillery trails tank`,E.formationLink(gun)?.lead===tank&&E.formationLink(gun).desired>E.formationLink(rifle).desired);
  check(`Team ${team}: scouts move independently`,E.formationLink(scout)===null);
  check(`Team ${team}: follower remains mobile`,E.squadSpeed(rifle)>=.32&&E.squadSpeed(rifle)<1);
  tank.hp=0;
  check(`Team ${team}: no dead or cross-lane tank link`,E.formationLink(rifle)===null);
  tank.hp=tank.max;tank.retreatUntil=5;
  check(`Team ${team}: retreating tank not followed`,E.formationLink(rifle)===null);
  tank.retreatUntil=0;rifle.x=team?10.8:9.2;
  check(`Team ${team}: bridge releases escort constraint`,E.formationLink(rifle)===null&&E.squadSpeed(rifle)===1);
 }
 for(const lane of [0,1,2]){
  start();
  const a=put(0,'ltank',lane,6.8),b=put(1,'ltank',lane,13.2);
  put(0,'rifle',lane,5.8);put(1,'rifle',lane,14.2);put(0,'gun',lane,4.7);put(1,'gun',lane,15.3);
  let fired=false,finite=true,moved=[false,false],damage=false;
  for(let i=0;i<1800&&!E.B.ended;i++){
   E.update(E.STEP);fired||=E.B.shots.length>0;
   moved[0]||=a.x>7.1;moved[1]||=b.x<12.9;
   finite&&=E.B.units.every(u=>[u.x,u.y,u.hp].every(Number.isFinite));
   damage||=a.hp<a.max||b.hp<b.max;
  }
  check(`Lane ${lane}: both tanks advance`,moved.every(Boolean));
  check(`Lane ${lane}: firing and damage`,fired&&damage);
  check(`Lane ${lane}: finite unit state`,finite);
  cases.push({lane,time:Math.round(E.B.time),fired,damage,moved});
 }
 const log=[[0,0,'d','ltank',1],[0,1,'d','ltank',1],[120,0,'d','rifle',1],[120,1,'d','rifle',1],[600,0,'d','gun',1],[600,1,'d','gun',1]];
 const a=E.replay(init,log,2400),b=E.replay(init,log,2400);
 check('Combined arms replay remains deterministic',a.hash===b.hash);
 return {passed:tests.length,tests,cases,replayHash:a.hash};
}
console.log(JSON.stringify(run(E),null,2));
