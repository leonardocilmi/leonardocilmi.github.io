const {readFileSync}=require('node:fs');
const {runInNewContext}=require('node:vm');
const assert=require('node:assert/strict');
const flush=()=>new Promise(setImmediate);
function fixture(page, outcome) {
  const html=readFileSync(`${page}.html`,'utf8');
  assert(html.indexOf('classList.add("access-pending")')<html.indexOf('<body'),'hide gate before body is parsed');
  assert(html.includes('html.access-pending .utility-page-wrap { visibility: hidden; }'));
  assert(!html.includes(' autofocus '),'avoid focusing a hidden password field');
  const script=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]).find(s=>s.includes('async function restoreAccess'));
  const classes=new Set(['access-pending']);
  let finishRead, replaced=false, focused=false, forgotten=false, delays=[];
  const input={focus(){focused=true}},button={},form={querySelector:()=>button,addEventListener(){}};
  const document={documentElement:{classList:{remove:n=>classes.delete(n),add:n=>classes.add(n)}},getElementById:id=>id==='field'?input:form,querySelector:()=>({style:{}}),open(){},write(){replaced=true},close(){}};
  const access={read:()=>new Promise(resolve=>finishRead=resolve),forget:async()=>{forgotten=true}};
  const window={PortfolioAccess:outcome==='unavailable'?undefined:access,atob:s=>Buffer.from(s,'base64').toString('binary'),matchMedia:()=>({matches:false}),setTimeout(fn,ms){delays.push(ms);fn()},crypto:{subtle:{deriveKey:async()=>({}),decrypt:async()=>{
    if(outcome==='invalid')throw Object.assign(Error('invalid key'),{name:'OperationError'});
    return new TextEncoder().encode('<html><head></head><body>Content</body></html>');
  }}}};
  runInNewContext(script,{window,document,TextEncoder,TextDecoder,Uint8Array,fetch:async()=>{
    if(outcome==='network')throw Error('network unavailable');
    return {ok:true,json:async()=>({salt:'AA==',iv:'AA==',data:'AA==',kdf:{iterations:1}})};
  }});
  return {classes,resolve:()=>finishRead(outcome==='missing'?null:{}),get replaced(){return replaced},get focused(){return focused},get forgotten(){return forgotten},delays};
}
(async()=>{
 for(const page of ['ltk','meta']) {
   let f=fixture(page,'success');assert(f.classes.has('access-pending'));f.resolve();await flush();assert(f.replaced);assert(f.classes.has('access-pending'),'old gate must remain hidden through replacement');assert(!f.focused);assert.deepEqual(f.delays,[],'saved access skips exit delay');
   for(const outcome of ['missing','invalid','network','unavailable']) {
     f=fixture(page,outcome);if(outcome!=='unavailable')f.resolve();await flush();assert(!f.replaced);assert(!f.classes.has('access-pending'),`${outcome} must reveal usable form`);assert(f.focused);assert.equal(f.forgotten,outcome==='invalid');
   }
 }
 console.log('Passed: both gates stay hidden during restoration; successful access skips form and exit delay; missing, invalid, network, and unavailable-storage paths reveal the form.');
})().catch(e=>{console.error(e);process.exit(1)});
