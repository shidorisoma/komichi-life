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
 const exported='globalThis.qa={chars,addResident,homes,households,householdForResident,householdPurchasedItems,canBuyFacilityGoods,buyFacilityGoods,consumePurchasedFood,expireFacilityGoods,goodsStamp,ownedPurchasedItems,transferPurchasedItem,findOwnedGift,assignResidentHome,syncHomePlaces,tryExecutePairInstruction,relationshipFor,getDiary:()=>diary,saveGame,serializeCurrentSave,tickLife,renderHomeSheet,setInterior:v=>{interiorHomeId=v},setSheetTab:v=>{homeSheetTab=v},getPanelBody:()=>document.getElementById(\'panelBody\').innerHTML,setClock:(h,m,d)=>{hour=h;minute=m;if(d!==undefined)calendarDay=d},paintedTownArt};})();';
 vm.runInContext(src.replace(/\}\)\(\);\s*$/,exported),b);b.qa.paintedTownArt.complete=true;b.qa.paintedTownArt.naturalWidth=1122;b.qa.paintedTownArt.naturalHeight=1402;return b.qa;
}
const assert=require('assert').strict;let failures=0;
function test(name,fn){try{fn();console.log('PASS',name)}catch(e){failures++;console.error('FAIL',name,e.message)}}

const home=(q,p)=>q.householdForResident(p).homeId;
test('bakery makes real single-use food, charges once, owner eats it at home',()=>{
 const q=loadModel(),[p,b]=q.chars;p.money=5000;b.money=5000;q.setClock(10,0,1);
 const before=p.money,item=q.buyFacilityGoods(p,'bakery');
 assert(item&&item.category==='食品'&&item.ownerId===p.id);assert.equal(p.money,before-item.price);
 assert(q.getDiary().some(d=>d.text.includes('パン屋で'+item.name+'を買った')));
 assert(q.householdPurchasedItems(home(q,p)).includes(item));
 // A housemate does not take the owner's bread.
 b.action='home';b.phaseState='staying';b.needs.hunger=30;assert(!q.consumePurchasedFood(b));assert(q.householdPurchasedItems(home(q,p)).includes(item));
 p.action='walk';p.phaseState='staying';p.needs.hunger=30;assert(!q.consumePurchasedFood(p));
 p.action='home';const old=p.needs.hunger;assert(q.consumePurchasedFood(p));assert(p.needs.hunger>old);assert(!q.householdPurchasedItems(home(q,p)).includes(item));
 assert(!q.consumePurchasedFood(p));assert.equal(q.getDiary().filter(d=>d.text.includes('家で『'+item.name+'』を食べた')).length,1);
});
test('bakery avoids overstock and refuses unaffordable food; bookshop sells books',()=>{
 const q=loadModel(),p=q.chars[0];p.money=0;assert(!q.canBuyFacilityGoods(p,'bakery'));assert.equal(q.buyFacilityGoods(p,'bakery'),null);assert.equal(p.money,0);
 p.money=20000;assert(q.buyFacilityGoods(p,'bakery'));assert(q.buyFacilityGoods(p,'bakery'));assert(!q.canBuyFacilityGoods(p,'bakery'));assert.equal(q.buyFacilityGoods(p,'bakery'),null);
 const book=q.buyFacilityGoods(p,'bookshop');assert(book&&book.category==='本');assert(q.getDiary().some(d=>d.text.includes('本屋で'+book.name+'を買った')));
});
test('flowers wilt exactly three game days after purchase including reload',()=>{
 let q=loadModel(),p=q.chars[0];q.setClock(15,30,2);p.money=10000;
 let flower=q.buyFacilityGoods(p,'flower-shop');assert(flower&&flower.category==='花');
 const id=flower.itemId,stamp=flower.expiresAt;
 assert.equal(stamp,q.goodsStamp()+4320);assert(q.saveGame());
 q=loadModel(true);p=q.chars[0];flower=q.ownedPurchasedItems(p).find(v=>v.itemId===id);assert(flower);assert.equal(flower.expiresAt,stamp);
 q.setClock(15,29,5);q.expireFacilityGoods();assert(q.householdPurchasedItems(home(q,p)).some(i=>i.itemId===id));
 q.setClock(15,30,5);q.expireFacilityGoods();assert(!q.householdPurchasedItems(home(q,p)).some(i=>i.itemId===id));q.expireFacilityGoods();
 assert.equal(q.getDiary().filter(d=>d.text.includes('3日経って枯れ')).length,1);
});
test('owned flower transfer moves one physical object between homes and keeps its original age',()=>{
 const q=loadModel(),a=q.chars[0],b=q.addResident({name:'別の住人'});assert.notEqual(home(q,a),home(q,b));
 a.money=10000;q.setClock(11,0,1);const item=q.buyFacilityGoods(a,'flower-shop'),before=a.money,expires=item.expiresAt,id=item.itemId;
 q.setClock(11,0,2);assert(!q.transferPurchasedItem(b,a,item));assert(q.transferPurchasedItem(a,b,item));
 assert(!q.ownedPurchasedItems(a).includes(item));assert(q.ownedPurchasedItems(b).includes(item));
 assert.equal(item.itemId,id);assert.equal(item.expiresAt,expires);assert.equal(item.ownerId,b.id);assert.equal(item.buyerId,a.id);assert.equal(a.money,before);
 assert(!q.transferPurchasedItem(a,b,item),'former owner cannot gift twice');
 const all=Object.values(q.households).flatMap(h=>h.purchasedItems||[]);assert.equal(all.filter(i=>i.itemId===id).length,1);
 q.setInterior(home(q,b));q.setSheetTab('items');q.renderHomeSheet();assert(q.getPanelBody().includes(b.name+'の持ち物'));assert(q.getPanelBody().includes(a.name+'から'));
});
test('same-house gift changes owner; explicit owned goods follow a resident who moves',()=>{
 const q=loadModel(),[a,b]=q.chars,c=q.addResident({name:'新居の人'});assert.equal(home(q,a),home(q,b));
 a.money=10000;const book=q.buyFacilityGoods(a,'bookshop'),id=book.itemId;assert(q.transferPurchasedItem(a,b,book));
 assert.equal(q.ownedPurchasedItems(b).find(i=>i.itemId===id),book);assert(!q.ownedPurchasedItems(a).find(i=>i.itemId===id));
 const old=home(q,b),dest=home(q,c);assert.notEqual(old,dest);q.assignResidentHome(b,dest);q.syncHomePlaces();
 assert(!q.householdPurchasedItems(old).find(i=>i.itemId===id));assert(q.householdPurchasedItems(dest).find(i=>i.itemId===id));
});
test('named gift instruction transfers a real flower and does not buy a second one',()=>{
 const q=loadModel(),[a,b]=q.chars;a.money=10000;b.money=5000;q.setClock(10,0,1);
 const flower=q.buyFacilityGoods(a,'flower-shop'),before=a.money,expires=flower.expiresAt;
 for(const p of [a,b]){p.action='walk';p.phaseState='staying';p.money=p===a?before:5000;}
 const r=q.relationshipFor(a,b);r.pendingInstruction='gift-flower';r.pendingStamp=q.goodsStamp();
 assert(q.tryExecutePairInstruction(q.goodsStamp()));
 assert.equal(a.money,before);assert.equal(flower.ownerId,b.id);assert.equal(flower.expiresAt,expires);
 assert.equal(q.ownedPurchasedItems(b).filter(i=>i.category==='花').length,1);assert(!q.ownedPurchasedItems(a).some(i=>i.itemId===flower.itemId));
 assert.equal(r.pendingInstruction,'');
});
test('existing paid gift creates one recipient-owned item and charges the giver only once',()=>{
 const q=loadModel(),[a,b]=q.chars;q.setClock(10,0,1);a.money=10000;b.money=5000;
 for(const p of [a,b]){p.action='walk';p.phaseState='staying';}
 const r=q.relationshipFor(a,b);r.pendingInstruction='gift-book';r.pendingStamp=q.goodsStamp();
 assert(q.tryExecutePairInstruction(q.goodsStamp()));assert.equal(a.money,8800);assert.equal(b.money,5000);
 const book=q.ownedPurchasedItems(b).find(i=>i.category==='本');assert(book&&book.buyerId===a.id&&book.ownerId===b.id);assert(!q.ownedPurchasedItems(a).includes(book));
 assert(!q.tryExecutePairInstruction(q.goodsStamp()));assert.equal(a.money,8800);
});
test('food can be given like any owned item and eaten only by the new owner',()=>{
 const q=loadModel(),[a,b]=q.chars;a.money=5000;q.setClock(11,0,1);
 const bread=q.buyFacilityGoods(a,'bakery');assert(q.transferPurchasedItem(a,b,bread));
 for(const p of [a,b]){p.action='home';p.phaseState='staying';p.needs.hunger=30}
 assert(!q.consumePurchasedFood(a));assert(q.consumePurchasedFood(b));
 assert(!q.ownedPurchasedItems(b).some(i=>i.itemId===bread.itemId));
});
process.exitCode=failures?1:0;
