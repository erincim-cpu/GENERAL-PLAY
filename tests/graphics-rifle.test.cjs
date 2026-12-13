// GRAPHICS 1.1: pure pose regression checks (node tests/graphics-rifle.test.cjs)
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const sandbox = {window:{}};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../assets/asset-studio-v49-infantry.js'),'utf8'),sandbox);
const {pose} = sandbox.window.GeneralV49Infantry;
for (const state of ['walk','run']) {
  const start=pose(state,0),end=pose(state,1);
  for(const k of Object.keys(start)) start[k].forEach((v,i)=>assert.ok(Math.abs(v-end[k][i])<1e-8,k+' loop seam'));
  for(let i=0;i<=100;i++){
    const p=pose(state,i/100);
    const reach=k=>.37*Math.cos(p['thigh'+k][0])+.31*Math.cos(p['thigh'+k][0]+p['shin'+k][0]);
    assert.ok(Math.abs(p.root[1]-Math.max(reach('L'),reach('R'))-.12)<1e-8,'support leg height');
  }
}
assert.ok(pose('fire',.4).gun[2]<-.07,'recoil');
assert.ok(Math.abs(pose('fire',1).gun[2])<1e-8,'recovery');
assert.ok(pose('idle',.25).gun[1]>0,'breathing');
console.log('GRAPHICS rifle pose checks passed');
