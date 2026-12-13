/* V4.7: versioned local sprite cache; independent of V2 storage. */
(function(root){
'use strict';
const DB='general-v4-atlas-cache',STORE='atlas',REV='v48-factions-r1',LIMIT=48*1024*1024;
let connection=null,available=true;
function open(){
 if(!available)return Promise.reject(Error('Yerel önbellek kullanılamıyor'));
 if(!connection)connection=new Promise((resolve,reject)=>{
  try{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains(STORE))r.result.createObjectStore(STORE,{keyPath:'id'});};r.onsuccess=()=>{r.result.onversionchange=()=>{r.result.close();connection=null;};resolve(r.result);};r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error('Önbellek kilitli'));}catch(e){reject(e);}
 }).catch(e=>{available=false;connection=null;throw e;});
 return connection;
}
async function transaction(mode,fn){const db=await open();return new Promise((resolve,reject)=>{try{const tx=db.transaction(STORE,mode),store=tx.objectStore(STORE);let result;tx.oncomplete=()=>resolve(result);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||Error('Önbellek işlemi iptal'));fn(store,v=>result=v);}catch(e){reject(e);}});}
const id=key=>REV+':'+key;
const obsolete=k=>/^v48-factions-r1:(rifle|mg|at|storm|cav|ltank|mtank|heavy):[0-7]:[01]$/.test(k)||/^v48-factions-r1:(mg|at|storm):[0-7]:[01]:r49$/.test(k);
async function get(key){return transaction('readonly',(s,done)=>{const q=s.get(id(key));q.onsuccess=()=>{const r=q.result;done(r?.blob instanceof Blob&&r.blob.size>0?r.blob:null);};});}
function prune(records,limit=LIMIT){let total=records.reduce((n,r)=>n+(r.size||0),0);const remove=[];for(const r of records.slice().sort((a,b)=>a.time-b.time)){if(r.rev!==REV||obsolete(r.id)||total>limit){remove.push(r.id);total-=r.size||0;}}return remove;}
async function put(key,blob){if(!(blob instanceof Blob)||!blob.size||blob.size>LIMIT)return false;await transaction('readwrite',(s,done)=>{const q=s.put({id:id(key),rev:REV,blob,size:blob.size,time:Date.now()});q.onsuccess=()=>{const c=s.getAll();c.onsuccess=()=>{for(const k of prune(c.result))s.delete(k);done(true);};};});return true;}
async function list(){return transaction('readonly',(s,done)=>{const q=s.getAllKeys();q.onsuccess=()=>done(q.result.filter(k=>typeof k==='string'&&k.startsWith(REV+':')&&!obsolete(k)).map(k=>k.slice(REV.length+1)));});}
async function remove(key){return transaction('readwrite',(s,done)=>{s.delete(id(key));done(true);});}
async function clear(){return transaction('readwrite',(s,done)=>{s.clear();done(true);});}
root.GeneralV4Disk=Object.freeze({get,put,list,remove,clear,prune,revision:REV,get available(){return available;}});
})(window);