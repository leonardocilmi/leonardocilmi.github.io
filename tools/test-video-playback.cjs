const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const code=fs.readFileSync('js/video-playback.js','utf8');
const flush=()=>new Promise(setImmediate);
function fixture({controls=false,reduced=false,result='success',deferred=false}={}) {
 const events={},docEvents={},windowEvents={},timers=new Map(),buttons=[];
 let calls=0,timerId=0,observe,loads=0;
 let rect={width:300,height:500,top:0,bottom:500};
 const sources=deferred?[{getAttribute:()=>'/preview.mp4',removeAttribute(){sources.length=0}}]:[];
 const host={classList:{add(){}},appendChild(b){buttons.push(b)}};
 const video={querySelectorAll:()=>sources,load(){loads++;this.paused=true},pause(){this.paused=true;events.pause()},readyState:4,currentTime:0,paused:true,controls,getBoundingClientRect:()=>rect,closest:()=>host,parentElement:host,getAttribute:()=>null,setAttribute(){},addEventListener:(n,f)=>events[n]=f,
 play(){calls++;if(result==='pending')return new Promise(()=>{});if(result==='reject')return Promise.reject(Error('Interrupted'));if(result==='throw')throw Error('Interrupted');return Promise.resolve().then(()=>{video.paused=false;events.playing()});}};
 if(deferred)rect={width:300,height:500,top:700,bottom:1200};
 const document={hidden:false,readyState:'complete',querySelectorAll:()=>[video],createElement:()=>({setAttribute(){},addEventListener(n,f){this[n]=f},remove(){this.removed=true}}),addEventListener(n,f){docEvents[n]=f}};
 const window={innerHeight:800,matchMedia:()=>({matches:reduced}),addEventListener(n,f){windowEvents[n]=f},IntersectionObserver:true,setTimeout(f,delay){timers.set(++timerId,{f,delay});return timerId},clearTimeout(id){timers.delete(id)}};
 vm.runInNewContext(code,{document,window,IntersectionObserver:class{constructor(f){observe=f}observe(){}},WeakSet,WeakMap,Map,Array});
 return {video,document,buttons,events,docEvents,windowEvents,timers,get loads(){return loads},set rect(v){rect=v},get calls(){return calls},set result(v){result=v},intersect(){observe([{isIntersecting:true,target:video}])},tick(delay){const entry=[...timers].find(([,v])=>v.delay===delay);assert(entry,`missing ${delay}ms timer`);timers.delete(entry[0]);entry[1].f()}};
}
(async()=>{
 let f=fixture();await flush();assert(!f.video.paused);f.video.paused=true;f.windowEvents.pageshow();await flush();assert.equal(f.calls,2,'background must resume after returning');
 f.video.paused=true;f.document.hidden=true;f.events.pause();f.document.hidden=false;f.docEvents.visibilitychange();await flush();assert.equal(f.calls,3,'visible tab must resume');
 f=fixture({controls:true});await flush();f.video.paused=true;f.intersect();f.windowEvents.pageshow();await flush();assert.equal(f.calls,1,'preserve viewer pause on native-control video');
 f=fixture({result:'reject'});await flush();assert.equal(f.buttons.length,1);f.result='success';f.tick(250);await flush();assert(!f.video.paused);assert(f.buttons[0].removed);
 f=fixture({result:'reject'});await flush();for(const delay of [250,1000,3000]){f.tick(delay);await flush()}assert.equal(f.calls,4);assert.equal(f.timers.size,0,'retries must stop');
 f.result='success';f.docEvents.pointerdown({target:{closest:()=>null}});await flush();assert(!f.video.paused,'touch recovers after bounded retry exhaustion');
 f=fixture({result:'pending'});f.tick(6000);f.result='success';f.tick(250);await flush();assert(!f.video.paused,'unsettled play request must not block recovery forever');
 f=fixture({result:'throw'});await flush();assert.equal(f.buttons.length,1);
 f=fixture({reduced:true});await flush();assert.equal(f.calls,0);assert.equal(f.buttons.length,1);f.buttons[0].click({preventDefault(){},stopPropagation(){}});await flush();assert(!f.video.paused,'explicit play works with reduced motion');
 f=fixture({controls:true,result:'reject'});await flush();assert.equal(f.buttons.length,0,'native controls provide fallback');
 f=fixture({deferred:true});await flush();assert.equal(f.loads,0);assert.equal(f.calls,0);f.rect={width:300,height:500,top:300,bottom:800};f.intersect();await flush();assert.equal(f.loads,1);assert(!f.video.paused);f.intersect();assert.equal(f.loads,1,'load each deferred source only once');
 f=fixture();await flush();f.windowEvents.pagehide();assert(f.video.paused,'pause preview before entering the back-forward cache');f.windowEvents.pageshow();await flush();assert(!f.video.paused,'resume preview on return');
 f=fixture();await flush();f.tick(2500);await flush();assert.equal(f.loads,1,'reload frozen video even when paused=false');f.tick(2500);await flush();assert.equal(f.loads,1,'only one reload per restoration');assert(f.buttons.some(b=>!b.removed),'provide a real play button if frames remain frozen');
 f=fixture();await flush();f.video.currentTime=2.5;f.tick(2500);assert.equal(f.loads,0,'never reload an advancing video');
 f=fixture();await flush();f.video.readyState=2;f.tick(2500);assert.equal(f.loads,0,'do not reset a video that is still buffering');
 f=fixture({result:'pending'});f.result='success';f.docEvents.touchend({target:{closest:()=>null}});await flush();assert(!f.video.paused,'touchend must bypass an unresolved play request');
 console.log('Passed: restored tabs, frozen-frame recovery, slow-buffer preservation, touchend activation, deferred loading, native pause, bounded retries, pending timeout, reduced motion');
})().catch(error=>{console.error(error);process.exit(1)});
