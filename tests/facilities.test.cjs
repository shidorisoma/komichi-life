const fs=require('fs'),vm=require('vm'),noop=()=>{};
const src=['assets/v3/town.js','assets/v3/walk.js'].map(f=>fs.readFileSync(require('path').join(__dirname,'..',f),'utf8').replace('const catalog=','var catalog=')).join('\n')+'\n'+fs.readFileSync(require('path').join(__dirname,'..','index.html'),'utf8').split('<script>')[1].split('</script>')[0];new Function(src);
const ctx=new Proxy({measureText:s=>({width:s.length*7}),createPattern:()=>({setTransform:noop}),createLinearGradient:()=>({addColorStop:noop}),createRadialGradient:()=>({addColorStop:noop})},{get:(o,k)=>o[k]||noop,set:(o,k,v)=>(o[k]=v,true)});
const els=new Map();function el(id){if(!els.has(id))els.set(id,{id,clientWidth:390,clientHeight:844,style:{},classList:{toggle:noop,add:noop,remove:noop,contains:()=>false},getContext:()=>ctx,addEventListener:noop,setAttribute:noop,querySelectorAll:()=>[],querySelector:()=>el('child'),appendChild:noop,textContent:''});return els.get(id)};
const storage={};const b={console:{...console,warn:noop},Math,Date,Set,Map,WeakMap,JSON,Number,String,Object,Array,Infinity,performance:{now:()=>0},document:{getElementById:el,createElement:()=>el('created'),querySelectorAll:()=>[],querySelector:()=>el('query'),addEventListener:noop,body:el('body')},window:{addEventListener:noop},localStorage:{getItem:k=>storage[k]||null,setItem:(k,v)=>storage[k]=v},Image:class{constructor(){this.complete=false}},ResizeObserver:class{observe(){}},devicePixelRatio:1,requestAnimationFrame:noop,setInterval:noop,setTimeout:noop,clearTimeout:noop,DOMMatrix:class{scale(){return this}},alert:noop,confirm:()=>true};
function loadModel(){
 for(const key of Object.keys(storage))delete storage[key];
 vm.createContext(b);
 const exported='globalThis.qa={chars,addResident,FACILITIES,facilityOpen,facilityEntrance,facilityOccupancy,facilityCanVisit,startFacilityVisit,arrive,workPlaceFor,startWork,exitFacilityWork,isOutdoorResident,serializeCurrentSave,loadGame,saveGame,paintedTownArt,setClock:(h,m)=>{hour=h;minute=m},getDiary:()=>diary,chooseRoutine,iso,sameBarGuests,ownedPurchasedItems,householdPurchasedItems,tickLife,stepResidentReplay,recordMoney,residentPlaceLabel,movementSegmentClear};})();';
 vm.runInContext(src.replace(/\}\)\(\);\s*$/,exported),b);b.qa.paintedTownArt.complete=true;b.qa.paintedTownArt.naturalWidth=1122;b.qa.paintedTownArt.naturalHeight=1402;return b.qa;
}
const assert=require('assert').strict;let failures=0;
function test(name,fn){try{fn();console.log('PASS',name)}catch(e){failures++;console.error('FAIL',name,e.message)}}
function arriveAt(q,p){p.x=p.tx;p.y=p.ty;q.arrive(p,q.chars.indexOf(p))}

test('opening hours gate every facility',()=>{
 const q=loadModel(),p=q.chars[0];p.money=99999;
 const cases=[['bakery',6,false],['bakery',7,true],['bakery',19,false],['flower-shop',8,false],['flower-shop',9,true],['library',9,true],['library',21,false],['restaurant',10,false],['restaurant',11,true],['restaurant',22,false],['bar',17,false],['bar',18,true],['bar',23,true]];
 for(const [id,h,open] of cases){q.setClock(h,0);assert.equal(q.facilityOpen(id),open,id+' at '+h);assert.equal(q.facilityCanVisit(p,id),open,id+' canVisit at '+h)}
 q.setClock(3,0);assert.equal(q.startFacilityVisit(p,0,'bakery'),false,'closed bakery cannot be started');
});

test('restaurant arrival charges once, feeds, and logs place and price',()=>{
 const q=loadModel(),p=q.chars[0];q.setClock(12,0);p.money=5000;p.needs.hunger=30;
 assert(q.startFacilityVisit(p,0,'restaurant',20));
 assert.equal(p.action,'facility');assert.equal(p.facilityId,'restaurant');assert(p.routePoints.length>=2,'route to entrance exists');
 arriveAt(q,p);
 assert.equal(p.money,3800);assert(p.needs.hunger>30);
 assert.equal(p.phaseState,'staying');assert.equal(q.isOutdoorResident(p),false,'inside is not outdoors');
 assert(q.getDiary().some(d=>d.text.includes('レストランで食事をした（1,200円）')),'diary has place and price');
});

test('insufficient funds blocks dining without charging',()=>{
 const q=loadModel(),p=q.chars[0];q.setClock(12,0);p.money=500;
 assert.equal(q.facilityCanVisit(p,'restaurant'),false);
 assert.equal(q.startFacilityVisit(p,0,'restaurant'),false);
 // Even if funds drop on the way, arrival must not charge.
 p.money=5000;assert(q.startFacilityVisit(p,0,'restaurant',20));p.money=500;arriveAt(q,p);
 assert.equal(p.money,500);assert(p.stay<=2,'leaves promptly');
});

test('closed on arrival means no charge and a prompt exit',()=>{
 const q=loadModel(),p=q.chars[0];q.setClock(21,30);p.money=5000;
 assert(q.startFacilityVisit(p,0,'restaurant',20));
 q.setClock(22,5);arriveAt(q,p);
 assert.equal(p.money,5000);assert(p.stay<=2);
 assert(q.getDiary().some(d=>d.text.includes('閉まっていた')));
});

test('library reading is free and logged with place',()=>{
 const q=loadModel(),p=q.chars[0];q.setClock(14,0);p.money=0;const mood=p.needs.mood;
 assert(q.startFacilityVisit(p,0,'library',20));arriveAt(q,p);
 assert.equal(p.money,0);assert(p.needs.mood>=mood);
 assert(q.getDiary().some(d=>d.text.includes('図書館で本を読んだ')));
});

test('bar is a night facility with its own price',()=>{
 const q=loadModel(),p=q.chars[0];q.setClock(20,0);p.money=5000;
 assert(q.startFacilityVisit(p,0,'bar',20));arriveAt(q,p);
 assert.equal(p.money,4200);
 assert(q.getDiary().some(d=>d.text.includes('バーで夜のひとときを過ごした（800円）')));
});

test('real goods transaction charges once and survives repeated arrival',()=>{
 const q=loadModel(),p=q.chars[0];q.setClock(10,0);p.money=5000;
 assert(q.startFacilityVisit(p,0,'bakery',10));arriveAt(q,p);
 const items=q.ownedPurchasedItems(p),bread=items.find(item=>item.category==='食品');
 assert(bread);assert.equal(bread.ownerId,p.id);assert.equal(p.money,5000-bread.price);
 const logs=q.getDiary().length;arriveAt(q,p);
 assert.equal(p.money,5000-bread.price);assert.equal(q.ownedPurchasedItems(p).length,1);assert.equal(q.getDiary().length,logs);
 storage['komichi-life-v3-save-v1']=q.serializeCurrentSave();assert(q.loadGame());
 const restored=q.chars.find(r=>r.id===p.id);assert.equal(restored.money,5000-bread.price);
 q.arrive(restored,0);assert.equal(restored.money,5000-bread.price);assert.equal(q.ownedPurchasedItems(restored).length,1);
});
test('real stock and affordability gate goods trips',()=>{
 const q=loadModel(),p=q.chars[0];q.setClock(10,0);p.money=0;
 assert.equal(q.facilityCanVisit(p,'bakery'),false);
 p.money=99999;
 for(let k=0;k<2;k++){assert(q.startFacilityVisit(p,0,'flower-shop',10));arriveAt(q,p);}
 assert.equal(q.ownedPurchasedItems(p).filter(x=>x.category==='花').length,2);
 assert.equal(q.facilityCanVisit(p,'flower-shop'),false);
});

test('capacity keeps facilities small',()=>{
 const q=loadModel();q.setClock(12,0);
 for(let k=0;k<4;k++){const p=q.addResident({name:'客'+k,workStyle:'none'});p.money=99999;assert(q.startFacilityVisit(p,q.chars.indexOf(p),'restaurant',20),'guest '+k)}
 const extra=q.addResident({name:'客5',workStyle:'none'});extra.money=99999;
 assert.equal(q.facilityOccupancy('restaurant'),4);
 assert.equal(q.facilityCanVisit(extra,'restaurant'),false);
});

test('new facilities can be workplaces and exit at the entrance',()=>{
 const q=loadModel(),p=q.chars[0];
 for(const [name,id] of [['パン屋','bakery'],['花屋','flower-shop'],['図書館','library'],['レストラン','restaurant'],['バー','bar']]){
  p.workplace=name;assert.equal(q.workPlaceFor(p).id,id,name);
 }
 q.setClock(10,0);p.workplace='パン屋';p.jobTitle='店員';p.workStyle='fixed';
 q.startWork(p,0,{duration:60,urgent:false});
 assert.equal(p.action,'work');assert.equal(p.workFacilityId,'bakery');
 arriveAt(q,p);assert.equal(p.action,'workInside');
 q.exitFacilityWork(p,0);
 const e=q.facilityEntrance('bakery');
 assert(Math.hypot(p.x-e.x,p.y-e.y)<1,'exits at bakery entrance');
});

test('facility state survives save and reload',()=>{
 const q=loadModel(),p=q.chars[0];q.setClock(14,0);p.money=5000;
 assert(q.startFacilityVisit(p,0,'library',20));arriveAt(q,p);
 const saved=JSON.parse(q.serializeCurrentSave());
 const savedP=saved.residents.find(r=>r.id===p.id);
 assert.equal(savedP.action,'facility');assert.equal(savedP.facilityId,'library');
 storage['komichi-life-v3-save-v1']=JSON.stringify(saved);
 assert(q.loadGame());
 const restored=q.chars.find(r=>r.id===p.id);
 assert.equal(restored.action,'facility');assert.equal(restored.facilityId,'library');
});

test('bar socialising only between staying guests, never workers',()=>{
 const q=loadModel();q.setClock(20,0);
 const a=q.chars[0],b=q.chars[1];a.money=b.money=99999;
 assert(q.startFacilityVisit(a,0,'bar',20));arriveAt(q,a);
 assert(q.startFacilityVisit(b,1,'bar',20));
 assert.equal(q.sameBarGuests(a,b),false,'still walking in');
 arriveAt(q,b);assert.equal(q.sameBarGuests(a,b),true,'both staying in the bar');
 b.action='workInside';assert.equal(q.sameBarGuests(a,b),false,'worker is not a chat partner');
 b.action='facility';b.facilityId='restaurant';assert.equal(q.sameBarGuests(a,b),false,'different facility');
});
test('arrival rechecks actual funds, failed guests remain outside, and library never buys',()=>{
 const q=loadModel(),p=q.chars[0];q.setClock(10,0);p.money=5000;
 assert(q.startFacilityVisit(p,0,'bakery',10));p.money=0;arriveAt(q,p);
 assert.equal(q.ownedPurchasedItems(p).length,0);assert.equal(p.money,0);
 assert(q.isOutdoorResident(p));assert.equal(q.facilityOccupancy('bakery'),0);
 q.setClock(14,0);p.money=99999;
 assert(q.startFacilityVisit(p,0,'library',20));arriveAt(q,p);
 assert.equal(q.ownedPurchasedItems(p).length,0);assert.equal(p.money,99999);
 assert(q.startFacilityVisit(p,0,'bookshop',10));arriveAt(q,p);
 const book=q.ownedPurchasedItems(p)[0];assert(book);assert.equal(p.money,99999-book.price);
});
test('real walking reaches all six doors, leaves through the same point, and never cuts a wall',()=>{
 const q=loadModel(),p=q.chars[0];p.money=99999;p.workStyle='none';
 for(const id of ['bakery','flower-shop','bookshop','library','restaurant','bar']){
  q.setClock(id==='bar'?20:14,0);
  assert(q.startFacilityVisit(p,0,id,10),id+' starts');
  for(let n=1;n<p.routePoints.length;n++){const a=p.routePoints[n-1],b=p.routePoints[n];assert(q.movementSegmentClear(a.x,a.y,b.x,b.y),id+' unsafe route segment')}
  let n=0;while(p.phaseState==='moving'&&n++<400)q.stepResidentReplay(p,0,.5);
  assert.equal(p.phaseState,'staying',id+' reaches');assert.equal(p.facilityId,id);assert(!q.isOutdoorResident(p));
  const door=q.facilityEntrance(id);assert(Math.hypot(p.x-door.x,p.y-door.y)<1,id+' actual door');
  p.stay=0;q.stepResidentReplay(p,0,.1);
  assert(Math.hypot(p.x-door.x,p.y-door.y)<1,id+' departure starts at door');
  assert.notEqual(p.action,'facility',id+' leaves');
 }
});
test('closed or broke bar arrivals never become guests',()=>{
 const q=loadModel(),a=q.chars[0],b=q.chars[1];q.setClock(23,50);a.money=b.money=5000;
 assert(q.startFacilityVisit(a,0,'bar',20));arriveAt(q,a);
 assert(q.startFacilityVisit(b,1,'bar',20));q.setClock(0,5);arriveAt(q,b);
 assert(q.isOutdoorResident(b));assert.equal(q.sameBarGuests(a,b),false);assert.equal(b.money,5000);
 q.setClock(20,0);assert(q.startFacilityVisit(b,1,'bar',20));b.money=0;arriveAt(q,b);
 assert(q.isOutdoorResident(b));assert.equal(q.sameBarGuests(a,b),false);assert.equal(q.facilityOccupancy('bar'),1);
});
console.log(failures?failures+' FAILURES':'ALL PASS');
process.exit(failures?1:0);
