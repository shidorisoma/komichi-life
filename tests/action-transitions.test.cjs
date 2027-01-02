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
 const exported='globalThis.qa={mainRoadMeetingBlocked,findSocialMeetingPoints,chatClear,spot,iso,xy,isoRoute,natureBlocksMovement:isBlockedByStructure,loop,chars,homes,roadNodes,roadRoute,isBlockedByStructure,residentialPlots,homeEntrance,homeApproachPoints,homeExteriorGeometry,homeSouthRoadNode,drawWorld,artPoint,nativePoint,syncHomePlaces,WORLD_STREET_FURNITURE,PAINTED_PLOTS,PAINTED_OCCLUDERS,paintedTownArt,setAction,availableBenchSeats,deleteHome,updateHomeDetails,households,places,rooms,getFurniture:()=>furniture,getErrors:()=>lastFrameErrorCount,advanceGameClock,getClock:()=>({hour,minute,calendarDay}),recoverResidentFromFailedRoute,waitForSocialPartner,householdForResident,startSocialVisit,relationshipFor,finishSocialPair,validateSocialPairs,relocateHome,movementSegmentClear,isOutdoorResident,setGoal:v=>{sharedGoal=v},getGoal:()=>sharedGoal,getDiary:()=>diary,saveGame,hour,minute,calendarDay,zoom,panX,panY};})();';
 vm.runInContext(src.replace(/\}\)\(\);\s*$/,exported),b);b.qa.paintedTownArt.complete=true;b.qa.paintedTownArt.naturalWidth=1122;b.qa.paintedTownArt.naturalHeight=1402;return b.qa;
}
const assert=require('assert').strict;let failures=0,checks=0;
function test(name,run){if(process.env.CASE&&!name.includes(process.env.CASE))return;try{run();checks++;console.log('PASS',name)}catch(error){failures++;console.error('FAIL',name,error.message)}}
function setup(){const q=loadModel();q.chars.forEach(p=>{p.action='workOutside';p.phaseState='staying';p.stay=1e9;p.passing=null;p.benchExit=null;p.benchSeat=null});return q}
function place(q,p,point){Object.assign(p,{x:point.x,y:point.y,tx:point.x,ty:point.y,action:'walk',phaseState:'staying',stay:1e9,routePoints:[],routeIndex:0});}
function advance(q,seconds,until=()=>false){let frames=0;for(let t=80;t<=seconds*1000;t+=80){const before=q.chars.map(p=>({x:p.x,y:p.y,out:q.isOutdoorResident(p)}));q.loop(t);frames++;
 for(let i=0;i<q.chars.length;i++)for(let j=i+1;j<q.chars.length;j++){
  const a=q.chars[i],b=q.chars[j];if(!q.isOutdoorResident(a)||!q.isOutdoorResident(b))continue;
  const now=Math.hypot(a.x-b.x,a.y-b.y);
  if(before[i].out&&before[j].out&&['staying','idle'].includes(a.phaseState)&&['staying','idle'].includes(b.phaseState))assert(now>=21.99,'Stopped pedestrians overlapped '+a.id+' / '+b.id+' distance '+now);
 }
 if(until())break;}assert.equal(q.getErrors(),0);return frames}
// Arrival snaps the resident onto the assigned final tx/ty (arrive()),
// so a true arrival is within the old 3px of that assigned point - not 40px.
function reached(p,point){return p.phaseState==='staying'&&Math.hypot(p.x-point.x,p.y-point.y)<3}
test('date pair both arrive',()=>{const q=setup(),[a,b]=q.chars;place(q,a,q.spot(16));place(q,b,q.spot(28));q.setGoal('cafe');q.chars.forEach((p,i)=>assert(q.setAction(p,i,'date',0,0,'go','together','sit',10000)));const assigned=q.chars.map(p=>({x:p.tx,y:p.ty,seat:p.cafeSeat}));assert.notEqual(assigned[0].seat,assigned[1].seat,'date pair must hold two different cafe seats');advance(q,300,()=>q.chars.every((p,i)=>reached(p,assigned[i])));q.chars.forEach((p,i)=>assert(reached(p,assigned[i]),'date guest '+i+' not at assigned seat point'));});
test('social waiting does not spend the conversation before partner arrives',()=>{const q=setup(),[a,b]=q.chars;place(q,a,q.spot(28));place(q,b,q.spot(42));assert(q.startSocialVisit(a,b,q.relationshipFor(a,b),a));const assigned=q.chars.map(p=>({x:p.tx,y:p.ty}));let initial=a.stay,sawWait=false,waiter=null;advance(q,300,()=>{const waiting=q.chars.find(p=>p.phaseState==='staying'),walking=q.chars.find(p=>p.phaseState==='moving');if(waiting&&walking&&waiting!==walking){sawWait=true;waiter=waiting;const at=assigned[q.chars.indexOf(waiting)];assert(Math.hypot(waiting.x-at.x,waiting.y-at.y)<3,'Waiter is not standing at the assigned meeting point');assert(waiting.activity.includes('到着を待っている'),'Waiter does not show the waiting state: '+waiting.activity);assert(waiting.stay>=initial-.1,'Conversation timer expired while partner still walking')}return q.chars.every((p,i)=>reached(p,assigned[i]))});assert(sawWait&&waiter,'Neither resident ever actually waited for the partner');assert(a.action==='social'&&b.action==='social','Meeting ended before both arrived');q.chars.forEach((p,i)=>assert(reached(p,assigned[i]),'Social partner '+i+' not at assigned meeting point'));});
test('social interruption releases both routes',()=>{const q=setup(),[a,b]=q.chars;place(q,a,q.spot(28));place(q,b,q.spot(30));assert(q.startSocialVisit(a,b,q.relationshipFor(a,b),a));const h=q.homes[q.householdForResident(a).homeId],door=q.homeEntrance(h);assert(q.setAction(a,0,'home',door.x,door.y,'home','home','sit',10000));assert.equal(b.socialPartnerId,null);assert.equal(b.routePoints.length,0);advance(q,300,()=>reached(a,door));assert(reached(a,door));});
test('retarget from every point of every entrance approach',()=>{const q=setup(),p=q.chars[0],goal=q.spot(16),origin=q.spot(16);const entrances=[...q.residentialPlots.map(plot=>({label:'home '+plot.id,point:q.homeEntrance({mapPlotId:plot.id})})),...[5,6,7].map(i=>({label:'facility spot '+i,point:q.spot(i)})),...[37,38,39,40,41,42].map(i=>({label:'east landmark spot '+i,point:q.spot(i)}))];assert.equal(entrances.length,20,'11 homes + shop/cafe/bookshop + 6 east landmarks');let sampled=0;for(const {label,point} of entrances){const approach=q.isoRoute(origin.x,origin.y,point.x,point.y);assert(approach.length>=2,'No approach route to '+label);for(let j=0;j<approach.length-1;j++){const pt={x:(approach[j].x+approach[j+1].x)/2,y:(approach[j].y+approach[j+1].y)/2};Object.assign(p,{x:pt.x,y:pt.y,action:'walk',phaseState:'moving',tx:point.x,ty:point.y,routePoints:[],routeIndex:0});assert(q.setAction(p,0,'walk',goal.x,goal.y,'walk','rest','stand',10000),'Retarget failed '+label+' segment '+j);assert(p.routePoints.length>=2,'No route from '+label+' segment '+j);for(let i=1;i<p.routePoints.length;i++)assert(q.movementSegmentClear(p.routePoints[i-1].x,p.routePoints[i-1].y,p.routePoints[i].x,p.routePoints[i].y),'Route crosses blocked ground from '+label+' segment '+j);sampled++}}assert(sampled>=20,'Approach sampling collapsed to entrances only: '+sampled)});
test('two housemates enter same front door',()=>{const q=setup(),[a,b]=q.chars;place(q,a,q.spot(16));place(q,b,q.spot(17));a.homeId=q.householdForResident(a).homeId;b.homeId=a.homeId;q.syncHomePlaces();const door=q.homeEntrance(q.homes[q.householdForResident(a).homeId]);q.chars.forEach((p,i)=>assert(q.setAction(p,i,'home',door.x,door.y,'go','home','sit',10000)));advance(q,300,()=>q.chars.every(p=>p.phaseState==='staying'));q.chars.forEach(p=>assert(reached(p,door)));});
test('head-on walkers pass and arrive',()=>{const q=setup(),[a,b]=q.chars;place(q,a,q.spot(28));place(q,b,q.spot(30));const starts=q.chars.map(p=>({x:p.x,y:p.y})),goals=[{x:b.x,y:b.y},{x:a.x,y:a.y}];q.chars.forEach((p,i)=>assert(q.setAction(p,i,'walk',goals[i].x,goals[i].y,'go','rest','stand',10000)));const assigned=q.chars.map(p=>({x:p.tx,y:p.ty}));advance(q,300,()=>q.chars.every((p,i)=>reached(p,assigned[i])));q.chars.forEach((p,i)=>{assert(reached(p,assigned[i]),'Head-on walker '+i+' stopped away from its assigned final point');assert(Math.hypot(p.x-goals[i].x,p.y-goals[i].y)<Math.hypot(p.x-starts[i].x,p.y-starts[i].y),'Head-on walker '+i+' never crossed to the other side')});});
for(let index=0;index<8;index++)test('both seats reachable on bench '+index,()=>{const q=setup();const seats=[0,1].map(slot=>q.availableBenchSeats(0).find(s=>s.bench===index&&s.slot===slot));assert(seats.every(Boolean),'bench seats missing '+index);q.chars.forEach((p,i)=>{place(q,p,q.spot(16+i));assert(q.setAction(p,i,'bench',seats[i].x,seats[i].y,'go','sit','sit',10000));p.benchSeat={bench:index,slot:i}});advance(q,300,()=>q.chars.every(p=>p.phaseState==='staying'));q.chars.forEach((p,i)=>assert(reached(p,seats[i]),'bench '+index+' seat '+i+' not reached'));});
test('six residents share a public destination without blocking each other',()=>{const q=setup(),base=q.chars[0];while(q.chars.length<6){const i=q.chars.length;q.chars.push({...base,id:'crowd-'+i,name:'Crowd '+i,needs:{...base.needs},profile:{...base.profile},socialPartnerId:null,benchSeat:null,benchExit:null,passing:null})}const starts=[16,17,20,21,28,30].map(i=>q.spot(i)),goal=q.spot(33);q.chars.forEach((p,i)=>{place(q,p,starts[i]);assert(q.setAction(p,i,'walk',goal.x,goal.y,'go','rest','stand',10000),'Cannot reserve destination '+i)});advance(q,600,()=>q.chars.every(p=>p.phaseState==='staying'));q.chars.forEach(p=>assert.equal(p.phaseState,'staying',p.id+' stuck at '+p.x+','+p.y));for(let i=0;i<6;i++)for(let j=i+1;j<6;j++)assert(Math.hypot(q.chars[i].x-q.chars[j].x,q.chars[i].y-q.chars[j].y)>=21.99,'Stopped residents overlap');});
test('waiting meeting cancels cleanly if partner disappears',()=>{const q=setup(),[a,b]=q.chars;place(q,a,q.spot(28));place(q,b,q.spot(30));assert(q.startSocialVisit(a,b,q.relationshipFor(a,b),a));Object.assign(a,{x:a.tx,y:a.ty,phaseState:'staying'});b.action='workOutside';b.phaseState='staying';advance(q,.08);assert.equal(a.socialPartnerId,null);assert.equal(a.routePoints.length,0);assert.equal(a.phaseState,'idle');});
test('unreachable rendezvous times out without rewarding an unfinished conversation',()=>{const q=setup(),[a,b]=q.chars;place(q,a,q.spot(28));place(q,b,q.spot(30));const r=q.relationshipFor(a,b);assert(q.startSocialVisit(a,b,r,a));Object.assign(a,{x:a.tx,y:a.ty,phaseState:'staying'});const affection=r.affection;q.waitForSocialPartner(a,121);assert.equal(a.socialPartnerId,null);assert.equal(b.socialPartnerId,null);assert.equal(a.phaseState,'idle');assert.equal(b.phaseState,'idle');assert.equal(b.routePoints.length,0);assert.equal(r.affection,affection);});
test('bench departure resumes after reload',()=>{const q=setup(),p=q.chars[0];const from=q.availableBenchSeats(0).find(s=>s.bench===0&&s.slot===0),target=q.availableBenchSeats(0).find(s=>s.bench===2&&s.slot===0);Object.assign(p,{x:from.x,y:from.y,action:'bench',phaseState:'staying',benchSeat:{bench:0,slot:0}});assert(q.setAction(p,0,'bench',target.x,target.y,'go','sit','sit',10000));p.benchSeat={bench:2,slot:0};q.saveGame();const restored=loadModel(true),person=restored.chars[0];advance(restored,300,()=>person.phaseState==='staying');assert(reached(person,target));});
test('failed route recovery never teleports a resident to the road',()=>{const q=setup(),p=q.chars[0];place(q,p,q.spot(16));Object.assign(p,{action:'walk',phaseState:'moving',routePoints:[],tx:2000,ty:2000});const before={x:p.x,y:p.y};q.recoverResidentFromFailedRoute(p,0);assert(Math.hypot(p.x-before.x,p.y-before.y)<.001,'Recovery jumped');assert(p.routePoints.length>=2||p.phaseState==='idle');});
// Walking to a pond bench must stay on passable ground the whole way and
// the resident must not sit before actually reaching the selected seat.
for(const slot of [0,1])test('pond walk stays on passable ground to bench seat '+slot,()=>{
 const q=setup(),p=q.chars[0];place(q,p,q.spot(31));
 const seat=q.availableBenchSeats(0).find(s=>s.bench===7&&s.slot===slot)||q.availableBenchSeats(0).filter(s=>s.slot===slot).at(-1);
 assert(seat);assert(q.setAction(p,0,'bench',seat.x,seat.y,'go','sit','sit',10000));p.benchSeat={bench:seat.bench,slot};
 let travel=0,previous={x:p.x,y:p.y};
 advance(q,300,()=>{
  travel+=Math.hypot(p.x-previous.x,p.y-previous.y);previous={x:p.x,y:p.y};
  assert(!q.natureBlocksMovement(p.x,p.y),'Walk entered water, a building or planting');
  if(p.phaseState==='moving')assert.equal(p.pose,'stand','Sat before reaching the selected bench');
  return p.phaseState==='staying';
 });
 assert(reached(p,seat));assert(travel<6000,'Unnecessary detour '+travel);
});
test('bench transfer stays standing until the next bench',()=>{
 const q=setup(),p=q.chars[0];
 const lower=q.availableBenchSeats(0).find(s=>s.bench===2&&s.slot===0),upper=q.availableBenchSeats(0).find(s=>s.bench===1&&s.slot===0);
 Object.assign(p,{x:lower.x,y:lower.y,action:'bench',phaseState:'staying',pose:'sit',benchSeat:{bench:2,slot:0}});
 assert(q.setAction(p,0,'bench',upper.x,upper.y,'go','sit','sit',10000));p.benchSeat={bench:1,slot:0};
 advance(q,300,()=>{if(p.phaseState==='moving'){assert.equal(p.pose,'stand');assert(!q.natureBlocksMovement(p.x,p.y),'Transfer crossed blocked ground')}return p.phaseState==='staying'});
 assert(reached(p,upper));
});
test('rendezvous points are reserved, conversation-clear and off through traffic',()=>{
 const q=setup(),[a,b]=q.chars;
 for(const start of [16,28,30,37]){
  place(q,a,q.spot(start));place(q,b,q.spot(33));
  const meeting=q.findSocialMeetingPoints(a,b);assert(meeting,'No meeting pair from '+start);
  for(const point of [meeting.first,meeting.second])assert(!q.mainRoadMeetingBlocked(point.x,point.y),'Meeting occupies through traffic');
  assert(q.chatClear({x:meeting.first.x,y:meeting.first.y,action:'social'},{x:meeting.second.x,y:meeting.second.y,action:'social'}),'Meeting pair is not conversation-clear');
 }
});
test('saved non-reserved meeting replans to a reserved pair without teleporting',()=>{
 const q=setup(),[a,b]=q.chars;place(q,a,q.xy(480,380));place(q,b,q.xy(496,380));assert(q.mainRoadMeetingBlocked(a.x,a.y));
 for(const [p,other] of [[a,b],[b,a]])Object.assign(p,{action:'social',phaseState:'staying',socialPartnerId:other.id,tx:p.x,ty:p.y,stay:10000});
 const before=q.chars.map(p=>({id:p.id,x:p.x,y:p.y}));q.saveGame();const restored=loadModel(true);
 restored.chars.forEach((p,i)=>{assert.equal(p.x,before[i].x);assert.equal(p.y,before[i].y);assert(!q.mainRoadMeetingBlocked(p.tx,p.ty),'replanned target still on through traffic')});
 assert.equal(restored.chars[0].socialPartnerId,restored.chars[1].id);assert.equal(restored.chars[1].socialPartnerId,restored.chars[0].id);
 assert(restored.chars.every(p=>p.action==='social'&&p.routePoints.length>=2),'saved meeting was not replanned to a reserved pair');
});
console.log({checks,failures});process.exitCode=failures?1:0;
