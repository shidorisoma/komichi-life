// Regression tests for features ported from the Space version (街 ドット絵版):
// seasons + deterministic weather, offline progress, personal purchases,
// house numbers, and speed/pause persistence.
const fs=require('fs'),vm=require('vm'),noop=()=>{};
const src=fs.readFileSync(require('path').join(__dirname,'..','index.html'),'utf8').split('<script>')[1].split('</script>')[0];new Function(src);
const ctx=new Proxy({measureText:s=>({width:s.length*7}),createPattern:()=>({setTransform:noop}),createLinearGradient:()=>({addColorStop:noop}),createRadialGradient:()=>({addColorStop:noop})},{get:(o,k)=>o[k]||noop,set:(o,k,v)=>(o[k]=v,true)});
const els=new Map();function el(id){if(!els.has(id))els.set(id,{id,clientWidth:390,clientHeight:844,style:{},classList:{toggle:noop,add:noop,remove:noop,contains:()=>false},getContext:()=>ctx,addEventListener:noop,setAttribute:noop,querySelectorAll:()=>[],querySelector:()=>el('child'),appendChild:noop,textContent:'',innerHTML:''});return els.get(id)};
const storage={};const b={console:{...console,warn:noop},Math,Date,Set,Map,WeakMap,JSON,Number,String,Object,Array,Infinity,performance:{now:()=>0},document:{getElementById:el,createElement:()=>el('created'+Math.random()),querySelectorAll:()=>[],querySelector:()=>el('query'),addEventListener:noop,body:el('body')},window:{addEventListener:noop},localStorage:{getItem:k=>storage[k]||null,setItem:(k,v)=>storage[k]=v,removeItem:k=>delete storage[k]},sessionStorage:{getItem:()=>null,setItem:noop,removeItem:noop},Image:class{constructor(){this.complete=false}},ResizeObserver:class{observe(){}},devicePixelRatio:1,requestAnimationFrame:noop,setInterval:noop,setTimeout:noop,clearTimeout:noop,DOMMatrix:class{scale(){return this}},alert:noop,confirm:()=>true,location:{reload:noop}};
function loadModel(){
 for(const key of Object.keys(storage))delete storage[key];
 vm.createContext(b);
 const exported='globalThis.qa={chars,addResident,advanceOneMinute,tickLife,stepResidents,offlineReplayMinutes,buyPersonalItem,maybeUsePurchasedItem,householdPurchasedItems,householdForResident,PERSONAL_PURCHASE_CATALOG,seasonLabel,updateWeather,PLOT_NUMBER,homeNumber,homeDefaultName,updateHomeDetails,getHomes:()=>homes,serializeCurrentSave,paintedTownArt,getClock:()=>({hour,minute,day,calendarDay,weatherType}),setClock:(h,m,d)=>{hour=h;minute=m;if(d!==undefined)calendarDay=d},setPaused:v=>{paused=v},setSpeed:v=>{speedMul=v},setReplaying:v=>{replaying=v}};})();';
 vm.runInContext(src.replace(/\}\)\(\);\s*$/,exported),b);b.qa.paintedTownArt.complete=true;b.qa.paintedTownArt.naturalWidth=1122;b.qa.paintedTownArt.naturalHeight=1402;return b.qa;
}
const assert=require('assert').strict;let failures=0;
function test(name,fn){try{fn();console.log('PASS',name)}catch(e){failures++;console.error('FAIL',name,e.message)}}

test('season cycles every 7 days',()=>{
 const q=loadModel();
 const seasons=[0,7,14,21,28].map(d=>{q.setClock(12,0,d);return q.seasonLabel()});
 assert.deepEqual(seasons,['春','夏','秋','冬','春']);
});

test('weather is deterministic from the day number',()=>{
 const q=loadModel();
 const run=()=>{const out=[];for(let d=0;d<28;d++){q.setClock(0,0,d);q.updateWeather();out.push(q.getClock().weatherType)}return out};
 assert.deepEqual(run(),run());
});

test('offline progress rules match the Space version',()=>{
 const q=loadModel();
 assert.equal(q.offlineReplayMinutes(74),0,'under 75s is ignored');
 assert.equal(q.offlineReplayMinutes(75),5);
 assert.equal(q.offlineReplayMinutes(6*3600),1440,'6 real hours = 1 game day');
 assert.equal(q.offlineReplayMinutes(90*86400),30*1440,'capped at 30 days');
 q.setPaused(true);
 assert.equal(q.offlineReplayMinutes(6*3600),0,'paused towns do not advance');
});

test('replaying one day advances clock, diaries and life',()=>{
 const q=loadModel();
 q.addResident({name:'リク',hobbies:'釣り',workStyle:'fixed',jobTitle:'商店'});
 q.setClock(15,25,2);q.setReplaying(true);
 for(let m=0;m<1440;m++){q.advanceOneMinute();q.tickLife();q.stepResidents(1)}
 const clock=q.getClock();
 assert.equal(clock.calendarDay,3);
 assert.equal(clock.hour,15);assert.equal(clock.minute,25);
 for(const p of q.chars){
  assert(Number.isFinite(p.x)&&Number.isFinite(p.y)&&Number.isFinite(p.money),p.name+' stays valid');
  assert((p.personalDiaries||[]).length>=1,p.name+' wrote a diary');
 }
});

test('personal purchase catalog has 41 items across 6 categories',()=>{
 const q=loadModel();
 assert.equal(q.PERSONAL_PURCHASE_CATALOG.length,41);
 const categories=new Set(q.PERSONAL_PURCHASE_CATALOG.map(i=>i.category));
 assert.deepEqual([...categories].sort(),['ご褒美','家具','本','服','趣味','雑貨'].sort());
 for(const item of q.PERSONAL_PURCHASE_CATALOG){
  assert(item.price>=400&&item.price<=14800,item.name+' price in range');
  if(item.category==='ご褒美')assert(item.uses>=2,item.name+' has uses');
 }
});

test('buying a personal item charges, lists and ledgers it',()=>{
 const q=loadModel(),buyer=q.chars[0];buyer.money=30000;
 const item=q.buyPersonalItem(buyer);
 assert(item,'purchase succeeds');
 assert.equal(buyer.money,30000-item.price);
 const homeId=q.householdForResident(buyer).homeId;
 const list=q.householdPurchasedItems(homeId);
 assert.equal(list.length,1);
 assert.equal(list[0].name,item.name);
 assert.equal(list[0].buyerName,buyer.name);
 assert(buyer.moneyHistory.some(h=>h.description==='商店で買った『'+item.name+'』'),'ledger entry exists');
});

test('buying refuses when the reserve would break',()=>{
 const q=loadModel(),buyer=q.chars[0];buyer.money=3200;
 assert.equal(q.buyPersonalItem(buyer),null);
 assert.equal(buyer.money,3200);
});

test('treats are consumed at home and disappear when finished',()=>{
 const q=loadModel(),p=q.chars[0];
 const homeId=q.householdForResident(p).homeId;
 const list=q.householdPurchasedItems(homeId);
 list.push({name:'ケーキ',category:'ご褒美',price:900,buyerId:p.id,buyerName:p.name,day:0,time:'12:00',usesLeft:2,use:'ケーキを切り分けて食べている'});
 const originalRandom=Math.random;
 Math.random=()=>0; // always use, always pick index 0
 try{
  q.maybeUsePurchasedItem(p);
  assert.equal(list.length,1);assert.equal(list[0].usesLeft,1);
  q.maybeUsePurchasedItem(p);
  assert.equal(list.length,0,'finished treat leaves the list');
 }finally{Math.random=originalRandom}
});

test('house numbers match the Space version reading order',()=>{
 const q=loadModel();
 assert.equal(q.PLOT_NUMBER['north-west'],1);
 assert.equal(q.PLOT_NUMBER['north-center'],2);
 assert.equal(q.PLOT_NUMBER['pergola-home'],5);
 assert.equal(q.PLOT_NUMBER['east-south'],11);
 assert.equal(Object.keys(q.PLOT_NUMBER).length,11);
 const homes=Object.values(q.getHomes());
 for(const home of homes){
  if(home.mapPlotId)assert.equal(q.homeNumber(home),q.PLOT_NUMBER[home.mapPlotId]);
 }
});

test('renaming a house trims to 30 chars and empty restores the default',()=>{
 const q=loadModel();
 const home=Object.values(q.getHomes())[0];
 const members=q.chars.filter(p=>q.householdForResident(p).homeId===home.id).map(p=>p.id);
 q.updateHomeDetails(home.id,'あ'.repeat(40),members);
 assert.equal(home.name.length,30);
 q.updateHomeDetails(home.id,'   ',members);
 assert.equal(home.name,q.homeDefaultName(home));
});

test('pause and speed persist in the save',()=>{
 const q=loadModel();
 q.setPaused(true);q.setSpeed(9);
 const data=JSON.parse(q.serializeCurrentSave());
 assert.equal(data.paused,true);
 assert.equal(data.speedMul,9);
});

if(failures){console.error(failures+' failures');process.exit(1)}
console.log('all space-port tests passed');
