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

test('three apartment units are separate residences and actual adjacent-unit transfer never teleports',()=>{
 const q=loadModel();q.setClock(13,0,4);const a=q.chars[0],b=q.chars[1],c=q.addResident({name:'検証住人',workStyle:'none'});
 const entries=q.homeCardEntries().filter(e=>e.number>=12&&e.number<=14);
 assert.equal(entries.length,3);
 const units=entries.map(e=>e.home||q.ensureHomeForPlot(e.plot.id,{save:false}));
 assert.equal(new Set(units.map(h=>h.id)).size,3);
 const doors=units.map(q.homeEntrance);
 assert.equal(new Set(doors.map(d=>d.x+','+d.y)).size,3);
 for(const [i,p] of [a,b,c].entries()){
  inside(q,p);assert(q.requestResidentMove(p,units[i].id));walkToDoor(q,p);
  assert.equal(home(q,p),units[i].id);assert.equal(q.residentsInsideHome(units[i].id).length,1);
 }
 for(const [i,p] of [a,b,c].entries())assert.equal(q.residentsInsideHome(units[i].id)[0].id,p.id);
 a.money=10000;const flower=q.buyFacilityGoods(a,'flower-shop');assert(flower);const old=doors[0];
 assert(q.requestResidentMove(a,units[1].id));assert.equal(a.phaseState,'moving');assert.equal(a.x,old.x);assert.equal(a.y,old.y);
 assert.equal(q.residentsInsideHome(units[1].id).length,1,'mover has not physically entered');
 assert(q.householdPurchasedItems(units[1].id).includes(flower));
 walkToDoor(q,a);assert.equal(q.residentsInsideHome(units[0].id).length,0);assert.equal(q.residentsInsideHome(units[1].id).length,2);
 assert(q.requestResidentMove(a,units[0].id));walkToDoor(q,a);
 assert(q.householdPurchasedItems(units[0].id).includes(flower));assert(!q.householdPurchasedItems(units[1].id).includes(flower));
});
test('apartment relocation survives save mid-route with same owner and independent unit',()=>{
 let q=loadModel();q.setClock(14,0,7);let p=q.chars[0];p.money=99999;inside(q,p);
 const entry=q.homeCardEntries().find(e=>e.number===14);assert(entry);
 const unit=q.ensureHomeForPlot(entry.plot.id,{save:false}),flower=q.buyFacilityGoods(p,'flower-shop'),expiry=flower.expiresAt;
 assert(q.requestResidentMove(p,unit.id));q.stepResidentReplay(p,0,.5);
 const id=p.id,tid=unit.id,itemId=flower.itemId;assert.equal(p.phaseState,'moving');
 q.saveGame();q=loadModel(true);p=q.chars.find(x=>x.id===id);
 assert.equal(home(q,p),tid);assert.equal(p.phaseState,'moving');assert(!q.residentsInsideHome(tid).includes(p));
 const restored=q.householdPurchasedItems(tid).find(x=>x.itemId===itemId);assert(restored);assert.equal(restored.ownerId,id);assert.equal(restored.expiresAt,expiry);
 walkToDoor(q,p);assert(q.residentsInsideHome(tid).includes(p));
 assert.equal(q.householdPurchasedItems(tid).filter(x=>x.itemId===itemId).length,1);
});
console.log(failures?failures+' FAILURES':'ALL PASS');process.exitCode=failures?1:0;
