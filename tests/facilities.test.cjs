const fs=require('fs'),vm=require('vm'),noop=()=>{};
const src=['assets/v3/town.js','assets/v3/walk.js'].map(f=>fs.readFileSync(require('path').join(__dirname,'..',f),'utf8').replace('const catalog=','var catalog=')).join('\n')+'\n'+fs.readFileSync(require('path').join(__dirname,'..','index.html'),'utf8').split('<script>')[1].split('</script>')[0];new Function(src);
const ctx=new Proxy({measureText:s=>({width:s.length*7}),createPattern:()=>({setTransform:noop}),createLinearGradient:()=>({addColorStop:noop}),createRadialGradient:()=>({addColorStop:noop})},{get:(o,k)=>o[k]||noop,set:(o,k,v)=>(o[k]=v,true)});
const els=new Map();function el(id){if(!els.has(id))els.set(id,{id,clientWidth:390,clientHeight:844,style:{},classList:{toggle:noop,add:noop,remove:noop,contains:()=>false},getContext:()=>ctx,addEventListener:noop,setAttribute:noop,querySelectorAll:()=>[],querySelector:()=>el('child'),appendChild:noop,textContent:''});return els.get(id)};
const storage={};const b={console:{...console,warn:noop},Math,Date,Set,Map,WeakMap,JSON,Number,String,Object,Array,Infinity,performance:{now:()=>0},document:{getElementById:el,createElement:()=>el('created'),querySelectorAll:()=>[],querySelector:()=>el('query'),addEventListener:noop,body:el('body')},window:{addEventListener:noop},localStorage:{getItem:k=>storage[k]||null,setItem:(k,v)=>storage[k]=v},Image:class{constructor(){this.complete=false}},ResizeObserver:class{observe(){}},devicePixelRatio:1,requestAnimationFrame:noop,setInterval:noop,setTimeout:noop,clearTimeout:noop,DOMMatrix:class{scale(){return this}},alert:noop,confirm:()=>true};
function loadModel(stubs){
 for(const key of Object.keys(storage))delete storage[key];
 delete b.canBuyFacilityGoods;delete b.buyFacilityGoods;
 if(stubs)Object.assign(b,stubs);
 vm.createContext(b);
 const exported='globalThis.qa={chars,addResident,FACILITIES,facilityOpen,facilityEntrance,facilityOccupancy,facilityCanVisit,startFacilityVisit,arrive,workPlaceFor,startWork,exitFacilityWork,isOutdoorResident,serializeCurrentSave,loadGame,saveGame,paintedTownArt,setClock:(h,m)=>{hour=h;minute=m},getDiary:()=>diary,chooseRoutine,iso,sameBarGuests};})();';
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

test('goods interface is called once on arrival and never double-charged here',()=>{
 let canCalls=0,buyCalls=0;
 const q=loadModel({canBuyFacilityGoods:(p,id)=>{canCalls++;return id==='bakery'},buyFacilityGoods:(p,id)=>{buyCalls++;return {name:'パン'}}});
 const p=q.chars[0];q.setClock(10,0);p.money=5000;
 assert(q.startFacilityVisit(p,0,'bakery',10));assert(canCalls>=1);
 arriveAt(q,p);
 assert.equal(buyCalls,1,'buy exactly once on arrival');
 assert.equal(p.money,5000,'this side does not charge for goods');
});

test('canBuy false blocks the goods trip; missing interface still works',()=>{
 const q1=loadModel({canBuyFacilityGoods:()=>false,buyFacilityGoods:()=>({name:'x'})});
 q1.setClock(10,0);assert.equal(q1.facilityCanVisit(q1.chars[0],'flower-shop'),false);
 const q2=loadModel();q2.setClock(10,0);const p=q2.chars[0];p.money=5000;
 assert(q2.startFacilityVisit(p,0,'flower-shop',10));arriveAt(q2,p);
 assert.equal(p.money,5000,'no interface, no charge, no crash');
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
test('arrival rechecks canBuy and library never buys',()=>{
 let buyCalls=0,can=true;
 const q=loadModel({canBuyFacilityGoods:()=>can,buyFacilityGoods:()=>{buyCalls++;return {name:'パン'}}});
 const p=q.chars[0];q.setClock(10,0);p.money=5000;
 assert(q.startFacilityVisit(p,0,'bakery',10));can=false;arriveAt(q,p);
 assert.equal(buyCalls,0,'funds/limit changed en route: no purchase');
 const q2=loadModel({canBuyFacilityGoods:()=>true,buyFacilityGoods:()=>{buyCalls++;return {name:'本'}}});
 q2.setClock(14,0);const p2=q2.chars[0];
 assert(q2.startFacilityVisit(p2,0,'library',20));arriveAt(q2,p2);
 assert.equal(buyCalls,0,'library is free reading, never a purchase');
});
console.log(failures?failures+' FAILURES':'ALL PASS');
process.exit(failures?1:0);
