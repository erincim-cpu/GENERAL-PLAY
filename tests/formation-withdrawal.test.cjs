// V8.4 formation and withdrawal regression.
function run(E){
 const assert=(v,m)=>{if(!v)throw Error(m);};
 const deck=['rifle','ltank','gun','heavy','fighter'];let checks=0;
 const check=(v,m)=>{assert(v,m);checks++;};
 for(const team of [0,1]){
  E.startBattle({mode:'pvp',seed:42,deck,lv0:Object.fromEntries(deck.map(k=>[k,1])),tcard:'wire'});E.B.sim=true;E.B.en[team]=10;
  E.cmd(team,'d','ltank',1);E.cmd(team,'d','gun',1);
  const [tank,gun]=E.B.units,dir=team?-1:1;
  tank.x=team?13:7;gun.x=tank.x-dir*1.3;tank.y=gun.y=7;
  check(E.formationLink(gun)?.lead===tank,'Artillery follows frontline');
  tank.hp=tank.max*.15;tank.hitT=E.B.time;
  check(E.moraleTick(tank,E.STEP),'Critical armor withdrawal');
  check(E.formationLink(gun)===null,'Retreating lead released');
  const x=tank.x;E.update(E.STEP);
  check((tank.x-x)*dir<0,'Withdrawal moves home');
  E.B.time=tank.retreatUntil+.01;tank.hitT=E.B.time;
  check(!E.moraleTick(tank,E.STEP),'Rally cooldown prevents repeated withdrawal');
  E.B.time=tank.rallyAt+.01;tank.hitT=E.B.time;
  check(E.moraleTick(tank,E.STEP),'Withdrawal available after cooldown');
  for(const type of ['heavy','fighter']){
   const u={...tank,type,fly:type==='fighter',retreatUntil:0,rallyAt:0};
   check(!E.moraleTick(u,E.STEP),'Special assault/air role preserved');
  }
 }
 return {checks,result:'pass'};
}
if(typeof require==='function'&&require.main===module){
 const fs=require('node:fs'),path=require('node:path');
 const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
 const source=html.match(/<script id="motor">([\s\S]*?)<\/script>/);
 const e={exports:{}};new Function('module',source[1])(e);console.log(run(e.exports));
}
module.exports=run;
