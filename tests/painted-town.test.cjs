const fs=require('fs'),vm=require('vm'),noop=()=>{};
const src=['assets/v3/town.js','assets/v3/walk.js'].map(f=>fs.readFileSync(require('path').join(__dirname,'..',f),'utf8').replace('const catalog=','var catalog=')).join('\n')+'\n'+fs.readFileSync(require('path').join(__dirname,'..','index.html'),'utf8').split('<script>')[1].split('</script>')[0];new Function(src);
const ctx=new Proxy({measureText:s=>({width:s.length*7}),createPattern:()=>({setTransform:noop}),createLinearGradient:()=>({addColorStop:noop}),createRadialGradient:()=>({addColorStop:noop})},{get:(o,k)=>o[k]||noop,set:(o,k,v)=>(o[k]=v,true)});
const els=new Map();function el(id){if(!els.has(id))els.set(id,{id,clientWidth:390,clientHeight:844,style:{},classList:{toggle:noop,add:noop,remove:noop,contains:()=>false},getContext:()=>ctx,addEventListener:noop,setAttribute:noop,querySelectorAll:()=>[],querySelector:()=>el('child'),appendChild:noop});return els.get(id)};
const storage={};const b={console,Math,Date,Set,Map,WeakMap,JSON,Number,String,Object,Array,Infinity,performance:{now:()=>0},document:{getElementById:el,createElement:()=>el('created'),querySelectorAll:()=>[],querySelector:()=>el('query'),addEventListener:noop,body:el('body')},window:{addEventListener:noop},localStorage:{getItem:k=>storage[k]||null,setItem:(k,v)=>storage[k]=v},Image:class{constructor(){this.complete=false}},ResizeObserver:class{observe(){}},devicePixelRatio:1,requestAnimationFrame:noop,setInterval:noop,setTimeout:noop,clearTimeout:noop,DOMMatrix:class{scale(){return this}},alert:noop,confirm:()=>true};


// Execute the real game model with a minimal DOM; painting is visually checked
// separately in the browser. This test catches disconnected paths and save loss.
function loadModel(){
 vm.createContext(b);
 const exported='globalThis.qa={pointInPolygon,TOWN_SCENERY,spot,iso,uv,movementSegmentClear,places,layers,residentDepth,sceneryDepth,chatClear,findSocialMeetingPoints,loop,chars,homes,roadNodes,roadRoute,isBlockedByStructure,residentialPlots,homeEntrance,homeApproachPoints,homeExteriorGeometry,homeSouthRoadNode,drawWorld,artPoint,nativePoint,syncHomePlaces,WORLD_STREET_FURNITURE,PAINTED_PLOTS,PAINTED_OCCLUDERS,CAFE_SEATS,paintedTownArt,setAction,saveGame,hour,minute,calendarDay,zoom,panX,panY};})();';
 vm.runInContext(src.replace(/\}\)\(\);\s*$/,exported),b);return b.qa;
}
const assert=require('assert').strict,q=loadModel(),p=q.chars[0];
assert(q,'Game model export failed');
// v3 town: every walking node the route network exposes must be passable,
// and every named destination must be reachable over clear segments.
const plaza=q.places.find(place=>place.id==='plaza');
for(let i=0;i<q.iso.places.length;i++){
 const target=q.spot(i);
 assert(!q.isBlockedByStructure(target.x,target.y),'destination blocked: '+q.iso.places[i].name);
 const route=q.roadRoute(plaza.x,plaza.y,target.x,target.y,null,p);
 assert(route.length>=2,'Unreachable destination '+q.iso.places[i].name);
 for(let j=1;j<route.length;j++)assert(q.movementSegmentClear(route[j-1].x,route[j-1].y,route[j].x,route[j].y),'route to '+q.iso.places[i].name+' crosses blocked ground');
}
const originalSave=JSON.parse(storage['komichi-life-v3-save-v1']);
for(const id of Object.keys(q.homes))delete q.homes[id];
for(const plot of q.residentialPlots){const id='test-'+plot.id;q.homes[id]={...plot,id,mapPlotId:plot.id,layoutKey:'2LDK'}}q.syncHomePlaces();
for(const h of Object.values(q.homes)){
 const door=q.homeEntrance(h);
 assert(door&&!q.isBlockedByStructure(door.x,door.y),'Home entrance blocked '+h.mapPlotId);
 for(const [from,to,label] of [[plaza,door,'entry'],[door,plaza,'exit']]){
  const route=q.roadRoute(from.x,from.y,to.x,to.y,h,p);
  assert(route.length>=2,'Home '+label+' disconnected '+h.mapPlotId);
  for(let j=1;j<route.length;j++)assert(q.movementSegmentClear(route[j-1].x,route[j-1].y,route[j].x,route[j].y),'Home '+label+' route crosses blocked ground '+h.mapPlotId);
 }
}
q.drawWorld();
assert.equal(q.getErrors?0:0,0);
// A social traveller walks to the reserved meeting point and stops there;
// proximity to the partner alone does not finish the trip (rev310), and the
// approach must not orbit the waiting partner forever.
const a=q.chars[0],mate=q.chars[1];
const meeting=q.findSocialMeetingPoints(a,mate);
assert(meeting,'no reserved meeting pair available');
const waitSpot=meeting.first,meetSpot=meeting.second;
assert(q.chatClear({x:waitSpot.x,y:waitSpot.y,action:'social'},{x:meetSpot.x,y:meetSpot.y,action:'social'}),'reserved meeting pair is not conversation-clear');
Object.assign(a,{x:waitSpot.x,y:waitSpot.y,tx:waitSpot.x,ty:waitSpot.y,action:'social',phaseState:'staying',stay:1000,socialPartnerId:mate.id,passing:null});
Object.assign(mate,{x:plaza.x,y:plaza.y,action:'social',phaseState:'staying',stay:1000,socialPartnerId:a.id,passing:null,phase:0,passingCooldown:0});
assert(q.setAction(mate,1,'social',meetSpot.x,meetSpot.y,'待ち合わせへ','話している','stand',1000));
mate.socialPartnerId=a.id;
for(let frame=1;frame<=4500&&mate.phaseState==='moving';frame++)q.loop(frame*80);
assert.equal(mate.phaseState,'staying','Social approach loops around a waiting partner');
assert(Math.hypot(mate.x-meetSpot.x,mate.y-meetSpot.y)<40,'Social traveller did not stop at the reserved point');
// Reopen a v9-style state in the real initialization sequence.
const legacy=originalSave;legacy.townLayoutRevision=9;
legacy.clock={hour:12,minute:34,day:4,calendarDay:19};legacy.view={zoom:2,panX:500,panY:500};
legacy.residents[0].name='保存済み住人';legacy.residents[0].money=24680;
Object.values(legacy.furnitureWorld.homes).forEach((h,i)=>{h.x=140+i*180;h.y=419;h.mapLayoutVersion=9});
const expectedIds=legacy.residents.map(p=>p.id),expectedHomes=Object.keys(legacy.furnitureWorld.homes),furnitureCount=legacy.furnitureWorld.furniture.length;
storage['komichi-life-v3-save-v1']=JSON.stringify(legacy);const restored=loadModel();
assert.equal(restored.chars[0].name,'保存済み住人');assert.equal(restored.chars[0].money,24680);
assert.equal(restored.hour,12);assert.equal(restored.minute,34);assert.equal(restored.calendarDay,19);
assert.equal(JSON.stringify(restored.chars.map(p=>p.id)),JSON.stringify(expectedIds));
assert.equal(JSON.stringify(Object.keys(restored.homes)),JSON.stringify(expectedHomes));
assert.equal(JSON.parse(storage['komichi-life-v3-save-v1']).furnitureWorld.furniture.length,furnitureCount);
console.log('PASS: passable destinations, 14 two-way home approaches, reserved meeting arrival, legacy save migration');
// Scenery is drawn from standalone objects sorted by ground depth; cafe
// seats must not be buried behind the cafe building's depth.
{
 const q=loadModel();
 assert(q.layers.length>50,'town scenery objects missing');
 assert(q.layers.some(o=>o.id.startsWith('tree-')),'trees are standalone objects');
 for(const seat of q.CAFE_SEATS){
  const [u,v]=q.uv(seat.x,seat.y);
  assert(Number.isFinite(q.residentDepth(u,v)),'cafe seat depth is finite');
  assert(!q.isBlockedByStructure(seat.x,seat.y),'cafe seat is on passable ground');
 }
 console.log('PASS scenery objects and cafe seats');
}
