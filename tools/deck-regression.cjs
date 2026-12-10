'use strict';
// Run: node tools/deck-regression.cjs
// Exercises the actual deck controller with a minimal mocked DOM and save/purchase/navigation dependencies.
const fs = require('node:fs');
const path = require('node:path');
function runDeckTests(html){
  const start=html.indexOf("let crSelected=null,crReplace=false;");
  const end=html.indexOf("function h65Toggle",start);
  if(start<0||end<0)throw Error("Deck controller not found");
  const source=html.slice(start,end);
  function Element(){this.children=[];this.dataset={};this.textContent="";this.className="";this.onclick=null;}
  Element.prototype.replaceChildren=function(){this.children=[]};
  Element.prototype.appendChild=function(e){this.children.push(e);return e};
  Element.prototype.querySelector=function(s){return s==="span"?this.children[0]:null};
  Element.prototype.querySelectorAll=function(s){
    return this.children.filter(e=>s==="[data-crslot]"?e.dataset.crslot!==undefined:s==="[data-crkey]"?e.dataset.crkey!==undefined:false);
  };
  Object.defineProperty(Element.prototype,"innerHTML",{set(v){this.children=[];for(const m of v.matchAll(/<button\b([^>]*)>/g)){const el=new Element();for(const a of m[1].matchAll(/data-(crslot|crkey|crterrain)="([^"]*)"/g))el.dataset[a[1]]=a[2];this.children.push(el);}}});
  const nodes={};const $=id=>nodes[id]??(nodes[id]=new Element());
  const ORDER=["a","b","c","d","e","f","g"],TORDER=["wire","fog"],DECK=5,MAXLV=10;
  const types=Object.fromEntries(ORDER.map((k,i)=>[k,{name:k,cost:i+1,cls:"inf"}]));
  const TERR={wire:{name:"wire",cost:2},fog:{name:"fog",cost:3}};
  const S={deck:ORDER.slice(0,5),tcard:"wire",towned:TORDER.slice(),unlocked:ORDER.slice(0,6),levels:{},gold:999,gems:0,cleared:20};
  let saves=0,upgraded=null;
  const env={$ ,S,DECK,MAXLV,ORDER,TORDER,types,TERR,TPORT:{wire:"",fog:""},TIER_GEMS:{},TUNLOCK:{wire:0,fog:0},TPRICE:{},PRICE:{g:100},UNLOCK_AT:{g:0},h65Class:"all",acc:x=>x,open:k=>S.unlocked.includes(k),avail:k=>k==="g",pimg:()=>"",tierOf:()=>0,save:()=>saves++,refresh:()=>{},makeCards:()=>{},deckInfo:()=>{},toast:()=>{},h65Toggle:()=>{},buy:k=>{S.unlocked.push(k);S.gold-=100},page:n=>{upgraded=n},document:{createElement:()=>new Element()}};
  let render;env.h65Render=()=>render();
  const keys=Object.keys(env);render=new Function(...keys,source+"\nreturn crRender;")(...keys.map(k=>env[k]));
  const tests=[];function check(name,v){if(!v)throw Error(name);tests.push(name);}
  function pick(k,t=false){$(t?"crTerrainGrid":"h65Grid").children.find(e=>e.dataset.crkey===k).onclick();}
  function click(label){const b=$("crActions").children.find(e=>e.textContent.startsWith(label)&&e.onclick);if(!b)throw Error("Missing action "+label);b.onclick();}
  function slot(i){$("crDeck").children.find(e=>e.dataset.crslot===String(i)).onclick();}
  render();check("six slots", $("crDeck").children.length===6);
  pick("f");click("Değiştir");slot(2);check("replacement preserves size and uniqueness",S.deck.join(",")==="a,b,f,d,e"&&saves===1);
  pick("c");click("Değiştir");click("İptal");check("cancel leaves deck unchanged",S.deck.join(",")==="a,b,f,d,e"&&saves===1);
  pick("fog",true);click("Desteye al");check("terrain changes independently",S.tcard==="fog"&&S.deck.length===5);
  pick("a");click("Çıkar");check("remove produces empty slot",S.deck.length===4&&$("crDeck").children.length===6);
  pick("c");click("Desteye al");check("add fills empty slot",S.deck.length===5&&S.deck.includes("c"));
  pick("g");click("Satın al");check("purchase delegates to buy handler",S.unlocked.includes("g")&&S.gold===899);
  pick("c");click("Geliştir");check("upgrade navigation",upgraded==="upgrade");
  return tests;
}
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
for (const name of runDeckTests(html)) console.log('PASS '+name);
