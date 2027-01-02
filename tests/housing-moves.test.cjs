// Regression tests for features ported from the Space version (街 ドット絵版):
// seasons + deterministic weather, offline progress, personal purchases,
// house numbers, and speed/pause persistence.
const fs=require('fs'),vm=require('vm'),noop=()=>{};
const src=['assets/v3/town.js','assets/v3/walk.js'].map(f=>fs.readFileSync(require('path').join(__dirname,'..',f),'utf8').replace('const catalog=','var catalog=')).join('\n')+'\n'+fs.readFileSync(require('path').join(__dirname,'..','index.html'),'utf8').split('<script>')[1].split('</script>')[0];new Function(src);
const ctx=new Proxy({measureText:s=>({width:s.length*7}),createPattern:()=>({setTransform:noop}),createLinearGradient:()=>({addColorStop:noop}),createRadialGradient:()=>({addColorStop:noop})},{get:(o,k)=>o[k]||noop,set:(o,k,v)=>(o[k]=v,true)});
const els=new Map();function el(id){if(!els.has(id))els.set(id,{id,clientWidth:390,clientHeight:844,style:{},classList:{toggle:noop,add:noop,remove:noop,contains:()=>false},getContext:()=>ctx,addEventListener:noop,setAttribute:noop,querySelectorAll:()=>[],querySelector:()=>el('child'),appendChild:noop,textContent:'',innerHTML:''});return els.get(id)};
const storage={};const b={console:{...console,warn:noop},Math,Date,Set,Map,WeakMap,JSON,Number,String,Object,Array,Infinity,performance:{now:()=>0},document:{getElementById:el,createElement:()=>el('created'+Math.random()),querySelectorAll:()=>[],querySelector:()=>el('query'),addEventListener:noop,body:el('body')},window:{addEventListener:noop},localStorage:{getItem:k=>storage[k]||null,setItem:(k,v)=>storage[k]=v,removeItem:k=>delete storage[k]},sessionStorage:{getItem:()=>null,setItem:noop,removeItem:noop},Image:class{constructor(){this.complete=false}},ResizeObserver:class{observe(){}},devicePixelRatio:1,requestAnimationFrame:noop,setInterval:noop,setTimeout:noop,clearTimeout:noop,DOMMatrix:class{scale(){return this}},alert:noop,confirm:()=>true,location:{reload:noop}};
function loadModel(preserve=false){
 if(!preserve)for(const key of Object.keys(storage))delete storage[key];
 vm.createContext(b);
 const exported='globalThis.qa={chars,addResident,homes,households,householdForResident,householdPurchasedItems,canBuyFacilityGoods,buyFacilityGoods,consumePurchasedFood,expireFacilityGoods,goodsStamp,ownedPurchasedItems,transferPurchasedItem,findOwnedGift,assignResidentHome,requestResidentMove,processPendingHousingMove,considerAutonomousHousing,setHousingPreference,housingEligible,housingPreference,housingRouteDistance,housingCommuteTarget,syncResidentHomeDestination,homeEntrance,homeCardEntries,ensureHomeForPlot,homeMembers,residentsInsideHome,getFurniture:()=>furniture,rooms,householdFoodStore,chooseRoutine,stepResidentReplay,setAction,movementSegmentClear,isoRoute,iso,uv,completeWork,startWork,exitFacilityWork,syncHomePlaces,tryExecutePairInstruction,relationshipFor,getDiary:()=>diary,saveGame,serializeCurrentSave,tickLife,renderHomeSheet,setInterior:v=>{interiorHomeId=v},setSheetTab:v=>{homeSheetTab=v},getPanelBody:()=>document.getElementById(\'panelBody\').innerHTML,setClock:(h,m,d)=>{hour=h;minute=m;if(d!==undefined)calendarDay=d},paintedTownArt};})();';
 vm.runInContext(src.replace(/\}\)\(\);\s*$/,exported),b);b.qa.paintedTownArt.complete=true;b.qa.paintedTownArt.naturalWidth=1122;b.qa.paintedTownArt.naturalHeight=1402;return b.qa;
}
const assert=require('assert').strict;let failures=0;
function test(name,fn){try{fn();console.log('PASS',name)}catch(e){failures++;console.error('FAIL',name,e.message)}}


const home=(q,p)=>q.householdForResident(p).homeId;
function vacant(q){const e=q.homeCardEntries().find(e=>e.plot&&e.members.length===0);assert(e);return e.home||q.ensureHomeForPlot(e.plot.id,{save:false})}
function inside(q,p){const door=q.homeEntrance(q.homes[home(q,p)]);Object.assign(p,door,{tx:door.x,ty:door.y,action:'home',phaseState:'staying',stay:100,homeHobby:null});return door}
function walkToDoor(q,p){
 let n=0;while(p.phaseState==='moving'&&n++<500){const before={x:p.x,y:p.y};q.stepResidentReplay(p,q.chars.indexOf(p),.5);assert(Math.hypot(p.x-before.x,p.y-before.y)<=29.5,'no teleport');assert(q.iso.pass(...q.uv(p.x,p.y)),'walkable position')}
 assert.equal(p.phaseState,'staying');const e=q.homeEntrance(q.homes[home(q,p)]);assert(Math.hypot(p.x-e.x,p.y-e.y)<.01,'arrives at own door');
}
test('manual relocation exits old home and walks, preserving purchased personal goods, money, relation and shared supplies',()=>{
 const q=loadModel(),[a,b]=q.chars;q.setClock(12,0,2);a.money=99999;
 const old=home(q,a),dest=vacant(q),d=inside(q,a);
 const flower=q.buyFacilityGoods(a,'flower-shop'),expiry=flower.expiresAt;
 const shared={name:'共有の本',category:'本'};q.householdPurchasedItems(old).push(shared);
 const store=q.householdFoodStore(a);store.foodIngredients=4;
 const money=a.money,relation=q.relationshipFor(a,b),status=relation.status;
 assert(q.requestResidentMove(a,dest.id));assert.equal(home(q,a),dest.id);assert.equal(home(q,b),old);
 assert.equal(a.money,money);assert.equal(q.relationshipFor(a,b).status,status);assert.equal(a.phaseState,'moving');
 assert.equal(a.x,d.x);assert.equal(a.y,d.y);
 assert(!q.residentsInsideHome(dest.id).includes(a));assert(q.householdPurchasedItems(dest.id).includes(flower));assert.equal(flower.expiresAt,expiry);
 assert(q.householdPurchasedItems(old).includes(shared));assert.equal(q.households['household:'+old].foodIngredients,4);
 assert(!q.households['household:'+old].residentIds.includes(a.id));assert(q.households['household:'+dest.id].residentIds.includes(a.id));
 walkToDoor(q,a);assert(q.residentsInsideHome(dest.id).includes(a));
 assert(q.requestResidentMove(a,old));walkToDoor(q,a);
 assert.equal(q.householdPurchasedItems(old).filter(x=>x===flower).length,1);assert(!q.householdPurchasedItems(dest.id).includes(flower));
});
test('moving personal furniture preserves ID and removes old room reference; shared stays',()=>{
 const q=loadModel(),p=q.chars[0],old=home(q,p),dest=vacant(q);inside(q,p);
 const personal=q.getFurniture().find(x=>x.homeId===old&&x.ownershipType==='individual'&&x.ownerId===p.id);
 const shared=q.getFurniture().find(x=>x.homeId===old&&x.ownershipType==='household');assert(personal&&shared);
 const oldRoom=personal.roomId,id=personal.instanceId;assert(q.requestResidentMove(p,dest.id));
 assert.equal(personal.homeId,dest.id);assert.equal(personal.instanceId,id);assert.equal(personal.placed,false);
 assert(!q.rooms[oldRoom].furnitureIds.includes(id));assert(q.rooms[personal.roomId].furnitureIds.includes(id));assert.equal(shared.homeId,old);
});
test('manual move during work queues, keeps prior home and job, and runs after work',()=>{
 const q=loadModel(),p=q.chars[0],old=home(q,p),dest=vacant(q);q.setClock(12,0,2);p.workStyle='none';
 p.action='workInside';p.phaseState='staying';p.workFacilityId='cafe';p.pendingWorkPay={amount:1000,description:'仕事'};
 const money=p.money;assert(q.requestResidentMove(p,dest.id));assert.equal(home(q,p),old);assert.equal(p.action,'workInside');assert.equal(p.pendingRelocationHomeId,dest.id);
 q.completeWork(p);q.exitFacilityWork(p,0);assert.equal(home(q,p),dest.id);assert.equal(p.phaseState,'moving');assert(!p.pendingRelocationHomeId);
 assert.equal(p.money,money+1000);walkToDoor(q,p);
});
test('queued relocation survives reload, same-home choice cancels without changing items',()=>{
 let q=loadModel(),p=q.chars[0];let dest=vacant(q);const old=home(q,p);
 p.action='workOutside';p.phaseState='staying';p.stay=50;assert(q.requestResidentMove(p,dest.id));q.saveGame();
 const pid=p.id,did=dest.id;q=loadModel(true);p=q.chars.find(x=>x.id===pid);assert.equal(home(q,p),old);assert.equal(p.pendingRelocationHomeId,did);
 q.requestResidentMove(p,old);assert(!p.pendingRelocationHomeId);assert.equal(home(q,p),old);
});
test('queued move is cancelled if the vacant house gains a different occupant',()=>{
 const q=loadModel(),[a,b]=q.chars,old=home(q,a),dest=vacant(q);q.setClock(12,0,2);
 a.action='workOutside';a.phaseState='staying';a.stay=100;
 assert(q.requestResidentMove(a,dest.id));
 inside(q,b);assert(q.requestResidentMove(b,dest.id));
 a.action='idle';a.phaseState='idle';q.processPendingHousingMove(a,0);
 assert.equal(home(q,a),old);assert.equal(home(q,b),dest.id);assert(!a.pendingRelocationHomeId);
 assert(q.getDiary().some(d=>d.text.includes('入居状況が変わったため見送られた')));
});
test('automatic cohabitation requires both explicit permissions, stable close bond, solo homes and reserve',()=>{
 const q=loadModel(),[a,b]=q.chars;const dest=vacant(q);q.setClock(10,0,1);
 // Establish separate households before enabling automation.
 inside(q,b);q.requestResidentMove(b,dest.id);walkToDoor(q,b);delete b.lastHousingMoveDay;
 inside(q,a);const rel=q.relationshipFor(a,b);rel.status='恋人';rel.affection=90;rel.trust=90;
 a.money=b.money=20000;
 q.setHousingPreference(a,'cohabit');q.setClock(10,0,9);q.considerAutonomousHousing();assert.notEqual(home(q,a),home(q,b));
 q.setHousingPreference(b,'cohabit');q.considerAutonomousHousing();assert.notEqual(home(q,a),home(q,b));
 q.setClock(10,0,16);b.money=0;q.considerAutonomousHousing();assert.notEqual(home(q,a),home(q,b));
 b.money=20000;q.considerAutonomousHousing();assert.equal(home(q,a),home(q,b));assert.equal(rel.status,'恋人');
 assert.equal(a.lastHousingMoveDay,16);assert.equal(b.lastHousingMoveDay,16);
 // Existing cohabitation is never dissolved automatically.
 q.setHousingPreference(a,'near-work');q.setClock(10,0,60);assert(!q.housingEligible(a,'near-work'));q.considerAutonomousHousing();assert.equal(home(q,a),home(q,b));
});
test('opted-in single resident moves only to a significantly closer vacant home',()=>{
 const q=loadModel(),p=q.chars[0];q.setClock(11,0,1);p.workStyle='fixed';p.jobTitle='パン屋勤務';p.workplace='パン屋';p.money=20000;
 const target=q.housingCommuteTarget(p);assert(target);
 const byDistance=q.homeCardEntries().filter(e=>e.members.length===0&&e.plot).map(e=>({e,d:q.housingRouteDistance(e.plot,target)})).sort((a,b)=>b.d-a.d);
 const far=q.ensureHomeForPlot(byDistance[0].e.plot.id,{save:false});inside(q,p);q.requestResidentMove(p,far.id);walkToDoor(q,p);delete p.lastHousingMoveDay;
 q.setHousingPreference(p,'near-work');q.setClock(11,0,8);
 q.considerAutonomousHousing();const after=q.housingRouteDistance(q.homeEntrance(q.homes[home(q,p)]),target);
 assert.notEqual(home(q,p),far.id);assert(after<byDistance[0].d*.65);assert.equal(q.homeMembers(home(q,p)).length,1);assert.equal(p.money,20000);
 walkToDoor(q,p);
});
test('default off, preference and cooldown stable across reload',()=>{
 let q=loadModel(),p=q.chars[0];q.setClock(10,0,6);assert.equal(q.housingPreference(p),'off');q.setHousingPreference(p,'near-work');p.lastHousingMoveDay=6;
 q.saveGame();const id=p.id;q=loadModel(true);p=q.chars.find(x=>x.id===id);
 assert.equal(q.housingPreference(p),'near-work');assert.equal(p.housingOptInDay,6);assert.equal(p.lastHousingMoveDay,6);
 const savedHome=home(q,p);q.setClock(10,0,12);q.considerAutonomousHousing();assert.equal(home(q,p),savedHome);assert(!q.housingEligible(p,'near-work'));
});
console.log(failures?failures+' FAILURES':'ALL PASS');process.exitCode=failures?1:0;
