const {readFileSync}=require('node:fs');
const {webcrypto}=require('node:crypto');
const {runInNewContext}=require('node:vm');
const assert=require('node:assert/strict');
const records=new Map();
let now=100000, unavailable=false;
const indexedDB={open(){
 if(unavailable) throw Error('disabled');
 const req={};
 queueMicrotask(()=>{
  req.result={close(){},transaction(){
   const tx={objectStore(){return {
    get(k){return {result:records.get(k)}},
    put(v,k){records.set(k,structuredClone(v));return {result:k}},
    delete(k){records.delete(k);return {result:undefined}}
   }}};
   queueMicrotask(()=>tx.oncomplete());return tx;
  }};
  req.onsuccess();
 });return req;
}};
const context={window:{},indexedDB,Date:{now:()=>now},Number,Promise};
runInNewContext(readFileSync('js/protected-access.js','utf8'),context);
(async()=>{
 const access=context.window.PortfolioAccess;
 assert.equal(await access.read(),null);
 const key=await webcrypto.subtle.importKey('raw',new TextEncoder().encode('test-password'),'PBKDF2',false,['deriveKey']);
 await access.remember(key);
 assert.equal(records.get('shared').expiresAt,now+15*86400000);
 assert.equal(records.get('shared').key.extractable,false);
 now+=14*86400000;
 assert.equal((await access.read()).algorithm.name,'PBKDF2');
 assert.equal(records.get('shared').expiresAt,100000+15*86400000,'return visits must not extend expiration');
 now+=86400000;
 assert.equal(await access.read(),null);assert.equal(records.size,0);
 records.set('shared',{key,expiresAt:'invalid'});assert.equal(await access.read(),null);
 unavailable=true;await access.remember(key);assert.equal(await access.read(),null);
 console.log('Passed: 15-day expiry, fixed deadline, non-extractable key storage, malformed record cleanup, storage-disabled fallback');
})().catch(e=>{console.error(e);process.exit(1)});
