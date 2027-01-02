const fs=require('fs'),vm=require('vm'),noop=()=>{};
const src=['assets/v3/town.js','assets/v3/walk.js'].map(f=>fs.readFileSync(require('path').join(__dirname,'..',f),'utf8').replace('const catalog=','var catalog=')).join('\n')+'\n'+fs.readFileSync(require('path').join(__dirname,'..','index.html'),'utf8').split('<script>')[1].split('</script>')[0];new Function(src);
const ctx=new Proxy({measureText:s=>({width:s.length*7}),createPattern:()=>({setTransform:noop}),createLinearGradient:()=>({addColorStop:noop}),createRadialGradient:()=>({addColorStop:noop})},{get:(o,k)=>o[k]||noop,set:(o,k,v)=>(o[k]=v,true)});
const els=new Map();function el(id){if(!els.has(id))els.set(id,{id,clientWidth:390,clientHeight:844,style:{},classList:{toggle:noop,add:noop,remove:noop,contains:()=>false},getContext:()=>ctx,addEventListener:noop,setAttribute:noop,querySelectorAll:()=>[],querySelector:()=>el('child'),appendChild:noop});return els.get(id)};
let testNow=0;const storage={};const b={console,Math,Date,Set,Map,WeakMap,JSON,Number,String,Object,Array,Infinity,performance:{now:()=>testNow},document:{getElementById:el,createElement:()=>el('created'),querySelectorAll:()=>[],querySelector:()=>el('query'),addEventListener:noop,body:el('body')},window:{addEventListener:noop},localStorage:{getItem:k=>storage[k]||null,setItem:(k,v)=>storage[k]=v},Image:class{constructor(){this.complete=false}},ResizeObserver:class{observe(){}},devicePixelRatio:1,requestAnimationFrame:noop,setInterval:noop,setTimeout:noop,clearTimeout:noop,DOMMatrix:class{scale(){return this}},alert:noop,confirm:()=>true};


// Execute the real game model with a minimal DOM; painting is visually checked
// separately in the browser. This test catches disconnected paths and save loss.
function loadModel(preserve=false){
 if(!preserve)for(const key of Object.keys(storage))delete storage[key];
 vm.createContext(b);
 const exported='globalThis.qa={loop,chars,homes,roadNodes,roadRoute,isBlockedByStructure,residentialPlots,homeEntrance,homeApproachPoints,homeExteriorGeometry,homeSouthRoadNode,drawWorld,artPoint,nativePoint,syncHomePlaces,WORLD_STREET_FURNITURE,PAINTED_PLOTS,PAINTED_OCCLUDERS,paintedTownArt,setAction,availableBenchSeats,spot,iso,xy,uv,movementSegmentClear,places,deleteHome,updateHomeDetails,households,places,rooms,getFurniture:()=>furniture,getErrors:()=>lastFrameErrorCount,advanceGameClock,getClock:()=>({hour,minute,calendarDay}),remainingHomeExitPoints,stairConnectionAllowed,roadCandidates,roadJoinFollowsPaint,recoverResidentFromFailedRoute,waitForSocialPartner,householdForResident,startSocialVisit,relationshipFor,finishSocialPair,validateSocialPairs,relocateHome,movementSegmentClear,isOutdoorResident,setGoal:v=>{sharedGoal=v},getGoal:()=>sharedGoal,getDiary:()=>diary,saveGame,hour,minute,calendarDay,zoom,panX,panY};})();';
 vm.runInContext(src.replace(/\}\)\(\);\s*$/,exported),b);b.qa.paintedTownArt.complete=true;b.qa.paintedTownArt.naturalWidth=1122;b.qa.paintedTownArt.naturalHeight=1402;return b.qa;
}

const assert=require('assert').strict,q=loadModel(),p=q.chars[0];
// v3 equivalent of the old hill-stair checks: every home entrance must route
// over passable ground to shared destinations, river/pond crossings must stay
// on bridge decks, and straight shortcuts through water must be rejected.
const cafe=q.places.find(place=>place.id==='cafe'),plaza=q.places.find(place=>place.id==='plaza');
function assertRoute(from,to,label){
 const route=q.roadRoute(from.x,from.y,to.x,to.y,null,p);
 assert(route.length>=2,label+' unreachable');
 for(let i=1;i<route.length;i++){
  assert(q.movementSegmentClear(route[i-1].x,route[i-1].y,route[i].x,route[i].y),label+' crosses blocked ground at segment '+i);
  // Sample the segment: any point over water must be on a bridge deck.
  for(let t=0;t<=1;t+=.1){
   const x=route[i-1].x+(route[i].x-route[i-1].x)*t,y=route[i-1].y+(route[i].y-route[i-1].y)*t;
   const [u,v]=q.uv(x,y);
   if(q.iso.terrain.waterDist(u,v)<0)assert(q.iso.deckAt(u,v),label+' crosses water off a bridge at '+u+','+v);
  }
 }
 const end=route[route.length-1];
 assert(Math.hypot(end.x-to.x,end.y-to.y)<80,label+' route does not end at the destination');
 return route;
}
assert.equal(q.residentialPlots.length,11);
for(const plot of q.residentialPlots){
 const door=q.homeEntrance({mapPlotId:plot.id});
 assert(door&&!q.isBlockedByStructure(door.x,door.y),'entrance blocked for '+plot.id);
 assertRoute(door,cafe,'home '+plot.id+' to cafe');
 assertRoute(door,plaza,'home '+plot.id+' to plaza');
}
// East landmark fronts (bakery/flower/restaurant/bar/apartments/library) and
// pond spots are reachable from the plaza without leaving passable ground.
for(const index of [28,29,30,31,32,33,34,35,36,37,38,39,40,41,42])assertRoute(plaza,q.spot(index),'plaza to place '+index);
// Straight lines through the pond and across the river away from a bridge
// are not walkable shortcuts.
const pondWest=q.spot(31),pondEast=q.spot(29);
assert(!q.movementSegmentClear(pondWest.x,pondWest.y,pondEast.x,pondEast.y),'Shortcut through the pond allowed');
const riverWest=q.xy(480,300),riverEast=q.xy(576,300);
assert(!q.movementSegmentClear(riverWest.x,riverWest.y,riverEast.x,riverEast.y),'Shortcut across the river allowed');
assertRoute(pondWest,pondEast,'pond west to east around the shore');
console.log('PASS all 11 entrances route to cafe/plaza, pond and east places reachable, water crossings stay on bridges, water shortcuts rejected');
