// GENERAL V8.1 AI / energy regression suite.
// Run from repository root: node tests/ai-energy.test.cjs
function run(E) {
  const assert=(ok,msg)=>{if(!ok)throw new Error(msg);};
  const decks=[
    ['rifle','mg','cav','at','ltank'],
    ['heavy','zeppelin','mtank','bomber','gun'],
    ['rifle','fighter','aa','mortar','storm'],
    ['heavy']
  ];
  const init=(mode,lvl,deck)=>({mode,lvl,deck,lv0:Object.fromEntries(deck.map(k=>[k,1])),seed:42,tcard:'wire'});
  let scenarios=0, ticks=0, deployments=0;
  for(const lvl of [0,20,49,79,99]) for(const deck of decks){
    E.startBattle(init('camp',lvl,deck));
    E.B.sim=true;
    assert(E.B.en.join()==='4,4','Unequal starting energy');
    assert(E.B.eco.join()==='1,1','Unequal starting supply');
    let count=0,spent=[0,0];
    E.H.meta=(team,kind,card)=>{
      if(kind==='dep'){
        assert(deck.includes(card),'Card outside deck');
        spent[team]+=E.types[card].cost;
        if(team===1)count++;
      }
      if(kind==='terr')spent[team]+=E.TERR[card].cost;
      if(kind==='eco')spent[team]+=[3,5,6,7][E.B.eco[team]-2];
    };
    for(let j=0;j<3600&&!E.B.ended;j++){
      if(j%90===0)E.cmd(0,'d',deck[(j/90)%deck.length],(j/90)%3);
      spent=[0,0];
      const available=E.B.en.map((n,t)=>Math.min(10,n+Math.floor(E.B.enFrac[t]+(.25+(E.B.eco[t]-1)*.05)*E.STEP+1e-9)));
      E.update(E.STEP);ticks++;
      for(let t=0;t<2;t++){
        assert(Number.isInteger(E.B.en[t])&&E.B.en[t]>=0&&E.B.en[t]<=10,'Energy range');
        assert(E.B.en[t]===available[t]-spent[t],'Energy ledger mismatch: level '+lvl+', team '+t);
      }
      if(!E.B.ended&&E.B.time-E.B.aiLastDeploy>=20){
        assert(!deck.some(k=>E.types[k].cost<=E.B.en[1]),'AI stalled with affordable card');
      }
    }
    assert(count>0,'AI never deployed: level '+lvl);
    deployments+=count;scenarios++;
  }
  E.H.meta=()=>{};
  E.startBattle(init('camp',20,['heavy']));
  E.B.sim=true;
  E.B.en[1]=0;E.B.enFrac[1]=0;E.B.aiLastDeploy=-20;
  assert(!E.cmd(1,'d','heavy',1),'Unaffordable unit accepted');
  let n=0;E.H.meta=(t,k)=>{if(t===1&&k==='dep')n++;};
  for(let j=0;j<959;j++)E.update(E.STEP);
  assert(n===0,'Watchdog deployed heavy before saving 8 energy');
  E.update(E.STEP);
  assert(n===1&&E.B.en[1]===0,'Watchdog did not pay full heavy cost');
  E.H.meta=()=>{};
  E.startBattle(init('pvp',0,['rifle']));
  E.B.sim=true;
  for(let j=0;j<1200;j++){
    E.update(E.STEP);
    assert(E.B.en[0]===E.B.en[1]&&E.B.enFrac[0]===E.B.enFrac[1],'PvP recharge mismatch');
  }
  assert(E.B.en.join()==='10,10','PvP cap mismatch');
  return {scenarios,ticks,deployments,forcedWatchdog:'pass',pvpParity:'pass'};
}
if(typeof require==='function'&&typeof module!=='undefined'&&require.main===module){
  const fs=require('node:fs');
  const path=require('node:path');
  const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
  const source=html.match(/<script id="motor">([\s\S]*?)<\/script>/);
  if(!source)throw new Error('Embedded engine not found');
  const engine={exports:{}};
  new Function('module',source[1])(engine);
  console.log(run(engine.exports));
}
if(typeof module!=='undefined')module.exports=run;
