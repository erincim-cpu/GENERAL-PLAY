// GENERAL V8.2 combat smoke/regression tests. Run: node tests/combat.test.cjs
function run(E) {
  const assert=(ok,msg)=>{if(!ok)throw new Error(msg);};
  const init=(mode,seed,deck,lvl=0)=>({mode,seed,deck,lvl,lv0:Object.fromEntries(deck.map(k=>[k,1])),tcard:'wire'});
  const start=I=>{E.startBattle(I);E.B.sim=true;};
  let duels=0, matches=0, ticks=0, replayChecks=0;
  function step(){
    E.update(E.STEP);ticks++;
    assert(E.B.hp.every(Number.isFinite),'Invalid base HP');
    for(const u of E.B.units)assert([u.x,u.y,u.hp,u.cool].every(Number.isFinite),'Invalid unit state');
    for(const b of E.B.shots)assert([b.x,b.y,b.life,b.dmg].every(Number.isFinite),'Invalid projectile state');
  }
  function verifyReplay(I){
    const r=E.replay(I,E.B.log,E.B.tick);
    assert(r.hash===E.stateHash(E.B),'Replay state mismatch');
    assert(r.tick===E.B.tick&&r.ended===E.B.ended&&r.winner===E.B.winner,'Replay result mismatch');
    replayChecks++;
  }
  for(const seed of [1,42,2026])for(const lane of [0,1,2]){
    const I=init('pvp',seed,['rifle']);
    start(I);
    for(const t of [0,1])assert(E.cmd(t,'d','rifle',lane),'Deployment failed');
    const units=E.B.units.slice(),x=units.map(u=>u.x),hp=units.map(u=>u.hp);
    let moved=[false,false],fired=[false,false],damaged=[false,false];
    for(let j=0;j<1800&&!E.B.ended;j++){
      step();
      units.forEach((u,i)=>{
        moved[i] ||= Math.abs(u.x-x[i])>.5;
        fired[i] ||= Number.isFinite(u.fireT);
        damaged[i] ||= u.hp<hp[i];
      });
    }
    assert(moved.every(Boolean),'Movement failure, lane '+lane);
    assert(fired.every(Boolean),'Firing failure, lane '+lane);
    assert(damaged.every(Boolean),'Damage failure, lane '+lane);
    verifyReplay(I);duels++;
  }
  const deck=['rifle','mg','ltank','heavy','bomber'];
  for(const seed of [7,42,2026])for(const mode of ['camp','pvp']){
    const I=init(mode,seed,deck,49);
    start(I);
    for(let j=0;j<9000&&!E.B.ended;j++){
      if(j%90===0){
        E.cmd(0,'d',deck[(j/90)%deck.length],(j/90)%3);
        if(mode==='pvp')E.cmd(1,'d',deck[((j/90)+1)%deck.length],(j/90)%3);
      }
      step();
    }
    verifyReplay(I);matches++;
  }
  // Force a natural victory with a weak opposing base, not by calling finish().
  for(const t of [0,1]){
    start(init('pvp',42,['rifle']));
    E.B.hp[1-t]=1;
    E.B.bcool[1-t]=1000;
    assert(E.cmd(t,'d','rifle',1),'Victory setup failed');
    for(let j=0;j<3600&&!E.B.ended;j++)step();
    assert(E.B.ended&&!E.B.running&&E.B.winner===t,'Battle did not end correctly');
    const energy=E.B.en.slice(),n=E.B.units.length;
    assert(!E.cmd(t,'d','rifle',1),'Deployment accepted after victory');
    assert(E.B.en.join()===energy.join()&&E.B.units.length===n,'Post-victory command changed state');
  }
  return {duels,matches,ticks,replayChecks,victoryChecks:2};
}
if(typeof require==='function'&&typeof module!=='undefined'&&require.main===module){
  const fs=require('node:fs'),path=require('node:path');
  const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
  const source=html.match(/<script id="motor">([\s\S]*?)<\/script>/);
  if(!source)throw new Error('Embedded engine not found');
  const engine={exports:{}};
  new Function('module',source[1])(engine);
  console.log(run(engine.exports));
}
if(typeof module!=='undefined')module.exports=run;
