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
 const exported='globalThis.qa={mainRoadMeetingBlocked,findSocialMeetingPoints,natureBlocksMovement,loop,chars,homes,roadNodes,roadRoute,isBlockedByStructure,residentialPlots,homeEntrance,homeApproachPoints,homeExteriorGeometry,homeSouthRoadNode,drawWorld,artPoint,nativePoint,syncHomePlaces,WORLD_STREET_FURNITURE,PAINTED_PLOTS,PAINTED_OCCLUDERS,paintedTownArt,setAction,availableBenchSeats,deleteHome,updateHomeDetails,households,places,rooms,getFurniture:()=>furniture,getErrors:()=>lastFrameErrorCount,advanceGameClock,getClock:()=>({hour,minute,calendarDay}),recoverResidentFromFailedRoute,waitForSocialPartner,householdForResident,startSocialVisit,relationshipFor,finishSocialPair,validateSocialPairs,relocateHome,movementSegmentClear,isOutdoorResident,setGoal:v=>{sharedGoal=v},getGoal:()=>sharedGoal,getDiary:()=>diary,saveGame,hour,minute,calendarDay,zoom,panX,panY};})();';
 vm.runInContext(src.replace(/\}\)\(\);\s*$/,exported),b);b.qa.paintedTownArt.complete=true;b.qa.paintedTownArt.naturalWidth=1122;b.qa.paintedTownArt.naturalHeight=1402;return b.qa;
}
const assert=require('assert').strict;let failures=0,checks=0;
function test(name,run){if(process.env.CASE&&!name.includes(process.env.CASE))return;try{run();checks++;console.log('PASS',name)}catch(error){failures++;console.error('FAIL',name,error.message)}}
function setup(){const q=loadModel();q.chars.forEach(p=>{p.action='workOutside';p.phaseState='staying';p.stay=1e9;p.passing=null;p.benchExit=null;p.benchSeat=null});return q}
function place(q,p,x,y){Object.assign(p,{...q.artPoint(x,y),action:'walk',phaseState:'staying',stay:1e9,routePoints:[],routeIndex:0});}
function advance(q,seconds,until=()=>false){let frames=0;for(let t=80;t<=seconds*1000;t+=80){const before=q.chars.map(p=>({x:p.x,y:p.y,out:q.isOutdoorResident(p)}));q.loop(t);frames++;
 for(let i=0;i<q.chars.length;i++)for(let j=i+1;j<q.chars.length;j++){
  const a=q.chars[i],b=q.chars[j];if(!q.isOutdoorResident(a)||!q.isOutdoorResident(b))continue;
  const now=Math.hypot(a.x-b.x,a.y-b.y);
  // Passing through each other while moving is allowed; only residents who
  // have both stopped must not end up on top of each other.
  if(before[i].out&&before[j].out&&['staying','idle'].includes(a.phaseState)&&['staying','idle'].includes(b.phaseState))assert(now>=21.99,'Stopped pedestrians overlapped '+a.id+' / '+b.id+' distance '+now);
 }
 if(until())break;}assert.equal(q.getErrors(),0);return frames}
function reached(p,x,y){return p.phaseState==='staying'&&Math.hypot(p.x-x,p.y-y)<3}
test('date pair both arrive',()=>{const q=setup(),[a,b]=q.chars;place(q,a,352,545);place(q,b,872,883);q.setGoal('cafe');q.chars.forEach((p,i)=>assert(q.setAction(p,i,'date',0,0,'go','together','sit',10000)));advance(q,180,()=>q.chars.every(p=>p.phaseState==='staying'));q.chars.forEach(p=>assert.equal(p.phaseState,'staying'));});
test('social waiting does not spend the conversation before partner arrives',()=>{const q=setup(),[a,b]=q.chars;place(q,a,352,545);place(q,b,295,1207);assert(q.startSocialVisit(a,b,q.relationshipFor(a,b),a));let initial=a.stay;let sawWait=false;advance(q,180,()=>{if(a.phaseState==='staying'&&b.phaseState==='moving'){sawWait=true;assert(a.stay>=initial-.1,'Conversation timer expired while partner still walking')}return a.phaseState==='staying'&&b.phaseState==='staying'});assert(a.action==='social'&&b.action==='social','Meeting ended before both arrived');});
test('social interruption releases both routes',()=>{const q=setup(),[a,b]=q.chars;place(q,a,352,545);place(q,b,295,1207);assert(q.startSocialVisit(a,b,q.relationshipFor(a,b),a));const h=q.homes[q.householdForResident(a).homeId],door=q.homeEntrance(h);assert(q.setAction(a,0,'home',door.x,door.y,'home','home','sit',10000));assert.equal(b.socialPartnerId,null);assert.equal(b.routePoints.length,0);advance(q,180,()=>reached(a,door.x,door.y));assert(reached(a,door.x,door.y));});
test('retarget from every point of every home approach',()=>{const q=setup(),p=q.chars[0],goal=q.artPoint(352,545);const own=q.householdForResident(p).homeId;p.homeId=own;for(const id of Object.keys(q.homes))if(id!==own)delete q.homes[id];for(const plot of q.residentialPlots){const h=q.homes[q.householdForResident(p).homeId];h.mapPlotId=plot.id;h.x=plot.x;h.y=plot.y;q.syncHomePlaces();const approach=q.homeApproachPoints(h);for(let j=0;j<approach.length-1;j++){const pt={x:(approach[j].x+approach[j+1].x)/2,y:(approach[j].y+approach[j+1].y)/2};Object.assign(p,{...pt,action:'home',phaseState:'moving',tx:approach[0].x,ty:approach[0].y});assert(q.setAction(p,0,'walk',goal.x,goal.y,'walk','rest','stand',10000),'Retarget failed '+plot.id+' segment '+j)}}});
test('two housemates enter same front door',()=>{const q=setup(),[a,b]=q.chars;place(q,a,352,545);place(q,b,362,611);a.homeId=q.householdForResident(a).homeId;b.homeId=a.homeId;q.syncHomePlaces();const door=q.homeEntrance(q.homes[q.householdForResident(a).homeId]);q.chars.forEach((p,i)=>assert(q.setAction(p,i,'home',door.x,door.y,'go','home','sit',10000)));advance(q,180,()=>q.chars.every(p=>p.phaseState==='staying'));q.chars.forEach(p=>assert(reached(p,door.x,door.y)));});
test('head-on walkers pass through each other and arrive',()=>{const q=setup(),[a,b]=q.chars;place(q,a,352,545);place(q,b,352,778);const goals=[{x:b.x,y:b.y},{x:a.x,y:a.y}];q.chars.forEach((p,i)=>assert(q.setAction(p,i,'walk',goals[i].x,goals[i].y,'go','rest','stand',10000)));advance(q,180,()=>q.chars.every(p=>p.phaseState==='staying'));q.chars.forEach(p=>assert.equal(p.phaseState,'staying'));});
for(let index=0;index<3;index++)test('both seats reachable on bench '+index,()=>{const q=setup(),bench=q.WORLD_STREET_FURNITURE.benches[index];q.chars.forEach((p,i)=>{place(q,p,350+i*12,550);assert(q.setAction(p,i,'bench',bench.x+(i?17:-17),bench.y-10,'go','sit','sit',10000));p.benchSeat={bench:index,slot:i}});advance(q,180,()=>q.chars.every(p=>p.phaseState==='staying'));q.chars.forEach(p=>assert.equal(p.phaseState,'staying'));});
test('six residents share a public destination without blocking each other',()=>{const q=setup(),base=q.chars[0];while(q.chars.length<6){const i=q.chars.length;q.chars.push({...base,id:'crowd-'+i,name:'Crowd '+i,needs:{...base.needs},profile:{...base.profile}})}const nodes=[];for(const n of q.roadNodes){const art=q.nativePoint(n.x,n.y);if(art.x>240&&art.x<450&&art.y>450&&art.y<950&&nodes.every(p=>Math.hypot(p.x-n.x,p.y-n.y)>50))nodes.push(n)}assert(nodes.length>=6);const goal=q.artPoint(295,1207);q.chars.forEach((p,i)=>{Object.assign(p,{x:nodes[i].x,y:nodes[i].y,action:'walk',phaseState:'staying',stay:10000});assert(q.setAction(p,i,'walk',goal.x,goal.y,'go','rest','stand',10000),'Cannot reserve destination '+i)});advance(q,360,()=>q.chars.every(p=>p.phaseState==='staying'));if(q.chars.some(p=>p.phaseState!=='staying'))console.log(q.chars.map(p=>({id:p.id,x:p.x,y:p.y,tx:p.tx,ty:p.ty,state:p.phaseState,passing:p.passing,wait:p.trafficWait,route:p.routePoints,index:p.routeIndex})));q.chars.forEach(p=>assert.equal(p.phaseState,'staying',p.id+' stuck at '+p.x+','+p.y));for(let i=0;i<6;i++)for(let j=i+1;j<6;j++)assert(Math.hypot(q.chars[i].x-q.chars[j].x,q.chars[i].y-q.chars[j].y)>=35.9,'Stopped residents overlap');});
test('waiting meeting cancels cleanly if partner disappears',()=>{const q=setup(),[a,b]=q.chars;place(q,a,352,545);place(q,b,295,1207);assert(q.startSocialVisit(a,b,q.relationshipFor(a,b),a));Object.assign(a,{x:a.tx,y:a.ty,phaseState:'staying'});b.action='workOutside';b.phaseState='staying';advance(q,.08);assert.equal(a.socialPartnerId,null);assert.equal(a.routePoints.length,0);assert.equal(a.phaseState,'idle');});
test('unreachable rendezvous times out without rewarding an unfinished conversation',()=>{const q=setup(),[a,b]=q.chars;place(q,a,352,545);place(q,b,295,1207);const r=q.relationshipFor(a,b);assert(q.startSocialVisit(a,b,r,a));Object.assign(a,{x:a.tx,y:a.ty,phaseState:'staying'});const affection=r.affection;q.waitForSocialPartner(a,121);assert.equal(a.socialPartnerId,null);assert.equal(b.socialPartnerId,null);assert.equal(a.phaseState,'idle');assert.equal(b.phaseState,'idle');assert.equal(b.routePoints.length,0);assert.equal(r.affection,affection);});
test('bench departure resumes after reload',()=>{const q=setup(),p=q.chars[0],bench=q.WORLD_STREET_FURNITURE.benches[0],target=q.WORLD_STREET_FURNITURE.benches[2];Object.assign(p,{x:bench.x-17,y:bench.y-10,action:'bench',phaseState:'staying',benchSeat:{bench:0,slot:0}});assert(q.setAction(p,0,'bench',target.x-17,target.y-10,'go','sit','sit',10000));p.benchSeat={bench:2,slot:0};q.saveGame();const restored=loadModel(true),person=restored.chars[0];advance(restored,180,()=>person.phaseState==='staying');assert(reached(person,target.x-17,target.y-10));});
test('failed route recovery never teleports a resident to the road',()=>{const q=setup(),p=q.chars[0];place(q,p,295,1207);Object.assign(p,{action:'walk',phaseState:'moving',routePoints:[],tx:2000,ty:2000});const before={x:p.x,y:p.y};q.recoverResidentFromFailedRoute(p,0);assert(Math.hypot(p.x-before.x,p.y-before.y)<.001,'Recovery jumped '+Math.hypot(p.x-before.x,p.y-before.y)+' world units');assert(p.routePoints.length>=2||p.phaseState==='idle');});

// Image coordinates deliberately come from the painted scenery, rather than the
// road graph: a reachable route can still walk across a bed or visit the pier.
for(const slot of [0,1])test('garden walk follows the winding path to upper seat '+slot,()=>{
 const q=setup(),p=q.chars[0],bench=q.WORLD_STREET_FURNITURE.benches[1];place(q,p,322,956);
 assert(q.setAction(p,0,'bench',bench.x+(slot?17:-17),bench.y-10,'go','sit','sit',10000));
 let sawLowerBend=false,sawTreeWest=false,travel=0,previous={x:p.x,y:p.y};
 advance(q,180,()=>{
  const n=q.nativePoint(p.x,p.y);travel+=Math.hypot(p.x-previous.x,p.y-previous.y);previous={x:p.x,y:p.y};
  assert(!q.natureBlocksMovement(p.x,p.y,p),'Walk entered a planted bed or tree');
  if(n.y>850&&n.y<950)sawLowerBend=true;
  if(n.y>550&&n.y<720&&n.x<400)sawTreeWest=true;
  if(p.phaseState==='moving')assert.equal(p.pose,'stand','Sat before reaching the selected bench');
  return p.phaseState==='staying';
 });
 assert(reached(p,bench.x+(slot?17:-17),bench.y-10));assert(sawLowerBend&&sawTreeWest,'Skipped the painted winding path');assert(travel<4000,'Unnecessary garden detour');
});
test('lower bench departure stays standing until the upper bench',()=>{
 const q=setup(),p=q.chars[0],lower=q.WORLD_STREET_FURNITURE.benches[2],upper=q.WORLD_STREET_FURNITURE.benches[1];
 Object.assign(p,{x:lower.x-17,y:lower.y-10,action:'bench',phaseState:'staying',pose:'sit',benchSeat:{bench:2,slot:0}});
 assert(q.setAction(p,0,'bench',upper.x-17,upper.y-10,'go','sit','sit',10000));
 advance(q,180,()=>{if(p.phaseState==='moving'){assert.equal(p.pose,'stand');const n=q.nativePoint(p.x,p.y);if(n.y>700)assert(n.x<825,'Departure headed onto the pier')}return p.phaseState==='staying'});
 assert(reached(p,upper.x-17,upper.y-10));
});


test('main street rendezvous move to a meeting away from through traffic',()=>{
 const q=setup(),[a,b]=q.chars;
 for(const y of [550,611,701,778]){
  place(q,a,362,y);place(q,b,350,y+20);
  const meeting=q.findSocialMeetingPoints(a,b);assert(meeting,'No alternate meeting for '+y);
  for(const point of [meeting.first,meeting.second])assert(!q.mainRoadMeetingBlocked(point.x,point.y),'Meeting occupies the main street');
 }
});
test('saved main street meeting releases both residents without teleporting',()=>{
 const q=setup(),[a,b]=q.chars;place(q,a,352,545);place(q,b,350,550);
 for(const [p,other] of [[a,b],[b,a]])Object.assign(p,{action:'social',phaseState:'staying',socialPartnerId:other.id,tx:p.x,ty:p.y,stay:10000});
 const before=q.chars.map(p=>({id:p.id,x:p.x,y:p.y}));q.saveGame();const restored=loadModel(true);
 restored.chars.forEach((p,i)=>{assert.notEqual(p.action,'social');assert.equal(p.socialPartnerId,null);assert.equal(p.routePoints.length,0);assert.equal(p.x,before[i].x);assert.equal(p.y,before[i].y)});
});

console.log({checks,failures});process.exitCode=failures?1:0;
