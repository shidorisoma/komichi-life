// Regression tests for features ported from the Space version (街 ドット絵版):
// seasons + deterministic weather, offline progress, personal purchases,
// house numbers, and speed/pause persistence.
const fs=require('fs'),vm=require('vm'),noop=()=>{};
const src=['assets/v3/town.js','assets/v3/walk.js','assets/room-images.js'].map(f=>fs.readFileSync(require('path').join(__dirname,'..',f),'utf8').replace('const catalog=','var catalog=')).join('\n')+'\n'+fs.readFileSync(require('path').join(__dirname,'..','index.html'),'utf8').split('<script>')[1].split('</script>')[0];new Function(src);
const ctx=new Proxy({measureText:s=>({width:s.length*7}),createPattern:()=>({setTransform:noop}),createLinearGradient:()=>({addColorStop:noop}),createRadialGradient:()=>({addColorStop:noop})},{get:(o,k)=>o[k]||noop,set:(o,k,v)=>(o[k]=v,true)});
const els=new Map();function el(id){if(!els.has(id))els.set(id,{id,clientWidth:390,clientHeight:844,style:{},classList:{toggle:noop,add:noop,remove:noop,contains:()=>false},getContext:()=>ctx,addEventListener:noop,setAttribute:noop,querySelectorAll:()=>[],querySelector:()=>el('child'),appendChild:noop,textContent:'',innerHTML:''});return els.get(id)};
const storage={};const b={console:{...console,warn:noop},Math,Date,Set,Map,WeakMap,JSON,Number,String,Object,Array,Infinity,performance:{now:()=>0},document:{getElementById:el,createElement:()=>el('created'+Math.random()),querySelectorAll:()=>[],querySelector:()=>el('query'),addEventListener:noop,body:el('body')},window:{addEventListener:noop},localStorage:{getItem:k=>storage[k]||null,setItem:(k,v)=>storage[k]=v,removeItem:k=>delete storage[k]},sessionStorage:{getItem:()=>null,setItem:noop,removeItem:noop},Image:class{constructor(){this.complete=false}},ResizeObserver:class{observe(){}},devicePixelRatio:1,requestAnimationFrame:noop,setInterval:noop,setTimeout:noop,clearTimeout:noop,DOMMatrix:class{scale(){return this}},alert:noop,confirm:()=>true,location:{reload:noop}};
function loadModel(preserve=false){
 if(!preserve)for(const key of Object.keys(storage))delete storage[key];
 vm.createContext(b);
 const exported='globalThis.qa={mapTransform,chatClear,residentDepth,sceneryDepth,isOutdoorResident,uv,xy,isoRoute,availableBenchSeats,chars,addResident,advanceOneMinute,tickLife,stepResidents,offlineReplayMinutes,buyPersonalItem,maybeUsePurchasedItem,householdPurchasedItems,householdForResident,PERSONAL_PURCHASE_CATALOG,seasonLabel,updateWeather,PLOT_NUMBER,homeNumber,homeDefaultName,homeCardEntries,ensureHomeForPlot,renameHome,residentHomeOptions,renderHomeList,homeEntrance,updateHomeDetails,getHomes:()=>homes,getPanelBody:()=>document.getElementById(\'panelBody\').innerHTML,getHousePeek:()=>houseNumberView,renderHomeSheet,roomImageFor,residentsInsideHome,householdPurchasedItems,setInterior:v=>{interiorHomeId=v},setRoomImages:(id,data)=>{ROOM_IMAGE_DATA[id]=data},setSheetTab:v=>{homeSheetTab=v},showTab,addDiary,getDiary:()=>diary,homeComboKey,trafficStep,gates,setAction,iso,HOME_SPOT,houseBadgePoint,POND,pondDist,backdropScatter,STREAM,streamV,streamHalf,streamDist,waterDist,bankDist,confluencePaint,vegClearOfWater,layers,crossings,residentialPlots,PAINTED_WALK_SPOTS,PAINTED_FLOWER_SPOTS,town,serializeCurrentSave,paintedTownArt,getClock:()=>({hour,minute,day,calendarDay,weatherType}),setClock:(h,m,d)=>{hour=h;minute=m;if(d!==undefined)calendarDay=d},setPaused:v=>{paused=v},setSpeed:v=>{speedMul=v},setReplaying:v=>{replaying=v},getFocusDoor:()=>focusDoor,showDoors,drawDoorNumbers,doorNumberBadgeLayout,households};})();';
 vm.runInContext(src.replace(/\}\)\(\);\s*$/,exported),b);b.qa.paintedTownArt.complete=true;b.qa.paintedTownArt.naturalWidth=1122;b.qa.paintedTownArt.naturalHeight=1402;return b.qa;
}

const assert=require('assert').strict;let failures=0;
function test(name,fn){try{fn();console.log('PASS',name)}catch(e){failures++;console.error('FAIL',name,e.message)}}
const UNITS=['apartment-12','apartment-13','apartment-14'];

test('apartment units are 12-14 with dedicated entrances at places 53-55',()=>{
 const q=loadModel();
 assert.equal(q.HOME_SPOT.slice(11).join(','),'53,54,55');
 UNITS.forEach((id,k)=>{
  assert.equal(q.PLOT_NUMBER[id],12+k);
  const place=q.iso.places[53+k];
  assert.equal(place.apartmentUnit,12+k);
  assert(place.door,'unit '+(12+k)+' has its own door');
  const entrance=q.homeEntrance({mapPlotId:id});
  const node=q.iso.point(place.i),expected=q.xy(...node);assert.deepEqual([entrance.x,entrance.y],[expected.x,expected.y]);
 });
 const entrances=UNITS.map(id=>q.homeEntrance({mapPlotId:id}));
 assert.equal(new Set(entrances.map(p=>p.x+','+p.y)).size,3,'three distinct entrances, no shared door');
 const entries=q.homeCardEntries().filter(e=>e.plot);
 assert.equal(entries.length,14);
 assert.equal(entries.slice(11).map(e=>e.number).join(','),'12,13,14');
 assert.equal(entries.slice(11).map(e=>e.plot.id).join(','),UNITS.join(','));
});

test('every apartment entrance routes to all homes and facilities on passable ground',()=>{
 const q=loadModel();
 for(const spotIndex of [53,54,55]){
  for(const target of [...q.HOME_SPOT,5,6,7,37,38,39,40,41,42]){
   const route=q.iso.path(q.iso.places[spotIndex].i,q.iso.places[target].i);
   const endpoint=q.iso.point(q.iso.places[target].i);
   let prev=q.iso.point(q.iso.places[spotIndex].i);
   if(q.iso.places[spotIndex].i!==q.iso.places[target].i)assert(route.length>0,'route exists '+spotIndex+'->'+target);
   for(const point of route){assert(q.iso.clear(prev[0],prev[1],point[0],point[1]),'segment crosses blocked ground '+spotIndex+'->'+target);prev=point}
   assert.deepEqual(Array.from(prev),Array.from(endpoint),'route reaches requested endpoint');
  }
 }
});

test('residents in different units are not shown in neighbouring units',()=>{
 const q=loadModel();
 const third=q.addResident({name:'三人目'});
 const residents=[q.chars[0],q.chars[1],third];
 const homes=UNITS.map(id=>q.ensureHomeForPlot(id));
 homes.forEach((home,k)=>q.updateHomeDetails(home.id,home.name,[residents[k].id]));
 residents.forEach((p,k)=>{
  const entrance=q.homeEntrance(homes[k]);
  Object.assign(p,{x:entrance.x,y:entrance.y,tx:entrance.x,ty:entrance.y,action:'home',phaseState:'staying'});
 });
 homes.forEach((home,k)=>{
  assert.equal(q.residentsInsideHome(home.id).map(p=>p.id).join(','),residents[k].id,'unit '+(12+k)+' shows only its own resident');
  q.setInterior(home.id);q.renderHomeSheet();
  const html=q.getPanelBody();
  assert(html.includes(residents[k].name),'own resident pill in unit '+(12+k));
  residents.forEach((p,j)=>{if(j!==k)assert(!html.includes('>'+p.name+'</b>'),'neighbour '+p.name+' not shown in unit '+(12+k))});
 });
});

test('cohabitation and separation keep unit membership separate',()=>{
 const q=loadModel();
 const [a,b]=q.chars;
 const unit12=q.ensureHomeForPlot('apartment-12'),unit13=q.ensureHomeForPlot('apartment-13');
 q.updateHomeDetails(unit12.id,unit12.name,[a.id,b.id]);
 [a,b].forEach(p=>{const e=q.homeEntrance(unit12);Object.assign(p,{x:e.x,y:e.y,tx:e.x,ty:e.y,action:'home',phaseState:'staying'})});
 assert.equal(q.residentsInsideHome(unit12.id).map(p=>p.id).sort().join(','),[a.id,b.id].sort().join(','),'both shown while cohabiting');
 q.updateHomeDetails(unit13.id,unit13.name,[b.id]);
 const e=q.homeEntrance(unit13);for(let n=0;n<500&&b.phaseState==='moving';n++)q.stepResidents(.5);
 assert.equal(b.phaseState,'staying');assert(Math.hypot(b.x-e.x,b.y-e.y)<.01,'b reaches the new door');
 assert.equal(q.residentsInsideHome(unit12.id).map(p=>p.id).join(','),a.id,'separation removes b from unit 12');
 assert.equal(q.residentsInsideHome(unit13.id).map(p=>p.id).join(','),b.id,'b now inside unit 13 only');
});

test('old saves without apartment homes keep the 11 houses and gain vacant units',()=>{
 let q=loadModel();
 const before=q.homeCardEntries().filter(e=>e.plot).slice(0,11).map(e=>[e.number,e.name,e.members.map(p=>p.id).join(',')]);
 const data=JSON.parse(q.serializeCurrentSave());
 for(const home of Object.values(data.furnitureWorld.homes||{}))assert(!UNITS.includes(home.mapPlotId),'fresh save has no apartment home yet');
 storage['komichi-life-v3-save-v1']=JSON.stringify(data);q=loadModel(true);
 const entries=q.homeCardEntries().filter(e=>e.plot);
 assert.equal(JSON.stringify(entries.slice(0,11).map(e=>[e.number,e.name,e.members.map(p=>p.id).join(',')])),JSON.stringify(before),'existing 11 unchanged');
 assert(entries.slice(11).every(e=>e.members.length===0),'units start vacant');
 const home=q.ensureHomeForPlot('apartment-13');
 const saved=JSON.parse(q.serializeCurrentSave());
 assert.equal(saved.furnitureWorld.homes[home.id].mapPlotId,'apartment-13','unit survives serialization');
 assert.equal(q.homeEntrance(saved.furnitureWorld.homes[home.id]).x,q.homeEntrance(home).x,'entrance resolves from saved mapPlotId');
});

test('badges and door view cover units 12-14',()=>{
 const q=loadModel();
 const points=[11,12,13].map(i=>q.houseBadgePoint(i));
 assert.equal(new Set(points.map(p=>p.x+','+p.y)).size,3,'unit badges are distinct');
 points.forEach((p,k)=>{
  const entrance=q.homeEntrance({mapPlotId:UNITS[k]});
  assert.equal(p.x,entrance.x,'badge '+(12+k)+' above its own entrance');
  assert(p.y<entrance.y,'badge '+(12+k)+' sits above the door');
 });
 for(let i=0;i<3;i++)for(let j=i+1;j<3;j++)
  assert(Math.hypot(points[i].x-points[j].x,points[i].y-points[j].y)>60,'unit badges '+(12+i)+' and '+(12+j)+' do not overlap');
 q.showDoors(13);
 assert.equal(q.getFocusDoor(),12,'map door view can focus unit 13');
 const fs=require('fs'),path=require('path');
 const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
 assert(html.includes('i<HOME_SPOT.length'),'door numbers draw for every home');
});

test('phone overview numbers remain distinct at actual fitted zoom, and keep their anchors when zoomed in',()=>{
 const q=loadModel(),anchors=q.HOME_SPOT.map((_,i)=>q.houseBadgePoint(i));
 const both=[...anchors,...q.HOME_SPOT.map(i=>q.xy(...q.iso.point(q.iso.places[i].i)))];
 const spanX=Math.max(...both.map(p=>p.x))-Math.min(...both.map(p=>p.x));
 const spanY=Math.max(...both.map(p=>p.y))-Math.min(...both.map(p=>p.y));
 for(const width of [320,390,720]){
  const scale=Math.min((width-116)/spanX,844*.48/(spanY+180)),points=q.doorNumberBadgeLayout(scale);
  for(let i=0;i<points.length;i++)for(let j=i+1;j<points.length;j++)
   assert(Math.hypot(points[i].x-points[j].x,points[i].y-points[j].y)*scale>=23.99,'number overlap '+width+'px '+(i+1)+'/'+(j+1));
  for(let i=0;i<points.length;i++)assert(Math.hypot(points[i].x-anchors[i].x,points[i].y-anchors[i].y)*scale<35,'badge wandered too far from its home');
 }
 const close=q.doorNumberBadgeLayout(.6);
 close.forEach((p,i)=>assert(Math.hypot(p.x-anchors[i].x,p.y-anchors[i].y)<.01,'zoomed badge retains anchor'));
});
if(failures){console.error(failures+' apartment test(s) failed');process.exit(1)}
console.log('PASS apartments: dedicated entrances, separation, cohabitation, save compatibility, badges');
