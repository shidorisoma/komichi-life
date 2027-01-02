const fs=require('fs'),vm=require('vm'),noop=()=>{};
const src=['assets/v3/town.js','assets/v3/walk.js'].map(f=>fs.readFileSync(require('path').join(__dirname,'..',f),'utf8').replace('const catalog=','var catalog=')).join('\n')+'\n'+fs.readFileSync(require('path').join(__dirname,'..','index.html'),'utf8').split('<script>')[1].split('</script>')[0];new Function(src);
const ctx=new Proxy({measureText:s=>({width:s.length*7}),createPattern:()=>({setTransform:noop}),createLinearGradient:()=>({addColorStop:noop}),createRadialGradient:()=>({addColorStop:noop})},{get:(o,k)=>o[k]||noop,set:(o,k,v)=>(o[k]=v,true)});
const els=new Map();function el(id){if(!els.has(id))els.set(id,{id,clientWidth:390,clientHeight:844,style:{},classList:{toggle:noop,add:noop,remove:noop,contains:()=>false},getContext:()=>ctx,addEventListener:noop,setAttribute:noop,querySelectorAll:()=>[],querySelector:()=>el('child'),appendChild:noop});return els.get(id)};
const intervals=new Map();let intervalId=0;let testNow=0;const storage={};const b={console,Math,Date,Set,Map,WeakMap,JSON,Number,String,Object,Array,Infinity,performance:{now:()=>testNow},document:{getElementById:el,createElement:()=>el('created'),querySelectorAll:()=>[],querySelector:()=>el('query'),addEventListener:noop,body:el('body')},window:{addEventListener:noop},localStorage:{getItem:k=>storage[k]||null,setItem:(k,v)=>storage[k]=v},Image:class{constructor(){this.complete=false}},ResizeObserver:class{observe(){}},devicePixelRatio:1,requestAnimationFrame:noop,setInterval:(fn,ms)=>{const id=++intervalId;intervals.set(id,{fn,ms});return id},clearInterval:id=>intervals.delete(id),setTimeout:noop,clearTimeout:noop,DOMMatrix:class{scale(){return this}},alert:noop,confirm:()=>true};


// Execute the real game model with a minimal DOM; painting is visually checked
// separately in the browser. This test catches disconnected paths and save loss.
function loadModel(preserve=false){
 intervals.clear();intervalId=0;
 if(!preserve)for(const key of Object.keys(storage))delete storage[key];
 vm.createContext(b);
 const exported='globalThis.qa={loop,chars,homes,roadNodes,roadRoute,isBlockedByStructure,residentialPlots,homeEntrance,homeApproachPoints,homeExteriorGeometry,homeSouthRoadNode,drawWorld,artPoint,nativePoint,syncHomePlaces,WORLD_STREET_FURNITURE,PAINTED_PLOTS,PAINTED_OCCLUDERS,paintedTownArt,setAction,getCafeSeats:()=>CAFE_SEATS,availableBenchSeats,spot,iso,xy,uv,snap,nodeXY,movementSegmentClear,chatClear,findSocialMeetingPoints,deleteHome,updateHomeDetails,households,places,rooms,getFurniture:()=>furniture,getErrors:()=>lastFrameErrorCount,advanceGameClock,getClock:()=>({hour,minute,calendarDay}),roadJoinFollowsPaint,roadCandidates,getRoadClearanceSize:()=>commonRoadClearance.size,addResident,updateResidentDiagnostics,showTab,openPlaceResidents,suspendGame,resumeGame,getDiagnosticTimer:()=>residentDiagnosticTimer,recoverResidentFromFailedRoute,waitForSocialPartner,householdForResident,startSocialVisit,relationshipFor,finishSocialPair,validateSocialPairs,relocateHome,movementSegmentClear,isOutdoorResident,setGoal:v=>{sharedGoal=v},setPairGoal:v=>{sharedGoalPairId=v},getGoal:()=>sharedGoal,getDiary:()=>diary,saveGame,hour,minute,calendarDay,zoom,panX,panY};})();';
 vm.runInContext(src.replace(/\}\)\(\);\s*$/,exported),b);b.qa.paintedTownArt.complete=true;b.qa.paintedTownArt.naturalWidth=1122;b.qa.paintedTownArt.naturalHeight=1402;return b.qa;
}
const assert=require('assert').strict;let failures=0;
function test(name,fn){try{fn();console.log('PASS',name)}catch(e){failures++;console.error('FAIL',name,e.message)}}
test('leaving diagnostics stops its periodic updates',()=>{const q=loadModel();q.openPlaceResidents();const timer=q.getDiagnosticTimer();assert(intervals.has(timer));q.showTab('residents',true);assert.equal(q.getDiagnosticTimer(),null);assert(!intervals.has(timer));});
test('diagnostic updates suspend in the background and restart on return',()=>{const q=loadModel();q.openPlaceResidents();const timer=q.getDiagnosticTimer();q.suspendGame();assert(!intervals.has(timer));q.resumeGame();assert(q.getDiagnosticTimer()!=null);assert(intervals.has(q.getDiagnosticTimer()));});
test('six opposing walkers all finish without deadlock',()=>{const q=loadModel(),base=q.chars[0];while(q.chars.length<6){const i=q.chars.length;q.chars.push({...base,id:'traffic-'+i,name:'Traffic '+i,needs:{...base.needs},profile:{...base.profile},socialPartnerId:null,benchSeat:null,benchExit:null,passing:null})}const starts=[28,30,37,39,16,33].map(i=>q.spot(i));q.chars.forEach((p,i)=>{Object.assign(p,{x:starts[i].x,y:starts[i].y,action:'walk',phaseState:'staying',stay:10000,passing:null,benchSeat:null});const end=starts[5-i];assert(q.setAction(p,i,'walk',end.x,end.y,'go','rest','stand',10000))});for(let n=1;n<=9000&&q.chars.some(p=>p.phaseState==='moving');n++)q.loop(n*80);q.chars.forEach(p=>assert.equal(p.phaseState,'staying',p.id+' still moving at '+p.x+','+p.y));assert.equal(q.getErrors(),0);});

test('repeated resumes never duplicate diagnostic timers',()=>{const q=loadModel();q.openPlaceResidents();for(let n=0;n<5;n++){q.suspendGame();q.resumeGame();q.resumeGame();assert.equal([...intervals.values()].filter(item=>item.fn===q.updateResidentDiagnostics).length,1)}q.showTab('walk',true);assert.equal([...intervals.values()].filter(item=>item.fn===q.updateResidentDiagnostics).length,0);q.suspendGame();q.resumeGame();assert.equal(q.getDiagnosticTimer(),null);});
test('six residents run for eight game hours without errors or endless travel',()=>{let seed=7;const originalMath=b.Math,rng=Object.create(Math);rng.random=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);b.Math=rng;try{const q=loadModel();while(q.chars.length<6)assert(q.addResident({name:'長時間'+q.chars.length,hobbies:'散歩、読書',workStyle:'none'}));const progress=new Map();for(let second=1;second<=480;second++){testNow=second*1000;q.advanceGameClock();q.loop(testNow);assert.equal(q.getErrors(),0);q.chars.forEach(p=>{assert(Number.isFinite(p.x)&&Number.isFinite(p.y));const key=p.action+':'+p.tx+':'+p.ty,old=progress.get(p.id),duration=p.phaseState==='moving'&&old?.key===key?old.duration+1:0;progress.set(p.id,{key,duration});assert(duration<180,p.name+' never reached '+key)});}assert.equal(q.getClock().hour,23);assert.equal(q.getClock().minute,25);}finally{b.Math=originalMath}});
test('routes stay clear and stable when housing is synchronized',()=>{const q=loadModel(),p=q.chars[0],start=q.spot(28),target=q.spot(37);Object.assign(p,{x:start.x,y:start.y,action:'walk',phaseState:'moving',tx:target.x,ty:target.y});const before=q.roadRoute(p.x,p.y,p.tx,p.ty,null,p);assert(before.length>=2);for(let i=1;i<before.length;i++){assert(q.movementSegmentClear(before[i-1].x,before[i-1].y,before[i].x,before[i].y),'route crosses blocked ground');for(let t=0;t<=1;t+=.1){const x=before[i-1].x+(before[i].x-before[i-1].x)*t,y=before[i-1].y+(before[i].y-before[i-1].y)*t;const [u,v]=q.uv(x,y);if(q.iso.terrain.waterDist(u,v)<0)assert(q.iso.deckAt(u,v),'route crosses water off a bridge')}}q.syncHomePlaces();const after=q.roadRoute(p.x,p.y,p.tx,p.ty,null,p);assert.equal(JSON.stringify(after),JSON.stringify(before),'housing sync changed an unrelated route');});

test('destination snapping lands on passable ground and routes stay bounded',()=>{const q=loadModel(),p=q.chars[0],plaza=q.spot(16);for(const index of [0,5,6,7,14,16,28,33,37,40,42,52]){const target=q.spot(index),route=q.roadRoute(plaza.x,plaza.y,target.x,target.y,null,p);assert(route.length>=2,'no route to place '+index);const end=route[route.length-1];assert(!q.isBlockedByStructure(end.x,end.y),'route ends on blocked ground for place '+index);let length=0;for(let i=1;i<route.length;i++){assert(q.movementSegmentClear(route[i-1].x,route[i-1].y,route[i].x,route[i].y));length+=Math.hypot(route[i].x-route[i-1].x,route[i].y-route[i-1].y)}assert(length<Math.hypot(target.x-plaza.x,target.y-plaza.y)*4+800,'route to place '+index+' detours excessively: '+length)}const insideBuilding=q.xy(1080,640);const snapped=q.nodeXY(q.snap(insideBuilding.x,insideBuilding.y));assert(!q.isBlockedByStructure(snapped.x,snapped.y),'snap from pond center lands on blocked ground');assert.equal(q.snap(snapped.x,snapped.y),q.snap(snapped.x,snapped.y));});

test('a pair visiting the cafe together sits at the same table',()=>{
 const q=loadModel();
 const [a,b]=q.chars,cafe=q.places.find(p=>p.id==='cafe'),seats=q.getCafeSeats();
 let t=0;const run=(sec,pred)=>{const end=t+sec*1000;while(t<end){t+=100;q.loop(t);if(pred&&pred())return true}return pred?pred():true};
 const rel=q.relationshipFor(a,b);
 q.setGoal('pair-date');q.setPairGoal(rel.id);
 const start=q.spot(16);
 [a,b].forEach((p,i)=>{p.x=start.x+i*40;p.y=start.y;p.phaseState='idle';p.action='idle';assert(q.setAction(p,i,'date',cafe.x,cafe.y,'デートへ向かっている','喫茶店で過ごしている','sit',10000))});
 assert.notEqual(a.cafeSeat,b.cafeSeat,'pair takes two different chairs');
 assert.deepEqual([a.cafeSeat,b.cafeSeat].sort(),[0,1],'pair occupies both cafe seats');const third={...a,id:'cafe-third',name:'Third',socialPartnerId:null,benchSeat:null,cafeSeat:null};q.chars.push(third);assert.equal(q.setAction(third,2,'cafe',cafe.x,cafe.y,'go','sit','sit',100),false,'cafe capacity is two');q.chars.pop();
 assert(run(180,()=>a.phaseState==='staying'&&b.phaseState==='staying'),'pair arrives at the cafe');
 assert(Math.hypot(a.x-seats[a.cafeSeat].x,a.y-seats[a.cafeSeat].y)<14,'first of the pair sits at the assigned chair');
 assert(Math.hypot(b.x-seats[b.cafeSeat].x,b.y-seats[b.cafeSeat].y)<14,'second of the pair sits at the assigned chair');
 assert.equal(q.getErrors(),0);
});
test('a traveller does not finish a trip merely by passing the waiting partner',()=>{
 const q=loadModel();
 const [a,b]=q.chars;
 let t=0;const run=(sec,pred)=>{const end=t+sec*1000;while(t<end){t+=100;q.loop(t);if(pred&&pred())return true}return pred?pred():true};
 const start=q.spot(28),goal=q.spot(30);
 const route=q.roadRoute(start.x,start.y,goal.x,goal.y,null,b);
 assert(route.length>=6,'a route around the pond exists');
 const beside=route[Math.floor(route.length/3)];
 Object.assign(a,{x:beside.x,y:beside.y,tx:beside.x,ty:beside.y,action:'social',phaseState:'staying',stay:10000,socialPartnerId:b.id,stayText:'一緒に過ごしている',activity:'一緒に過ごしている'});
 Object.assign(b,{x:start.x,y:start.y,tx:goal.x,ty:goal.y,action:'social',phaseState:'moving',stay:10000,socialPartnerId:a.id,stayText:'一緒に過ごしている',activity:a.name+'のところへ向かっている',routePoints:route,routeIndex:1});
 let passedBeside=false;
 assert(run(300,()=>{if(Math.hypot(b.x-a.x,b.y-a.y)<=95&&Math.hypot(b.x-goal.x,b.y-goal.y)>95){passedBeside=true;assert.equal(b.phaseState,'moving','proximity alone finished the trip')}return b.phaseState==='staying'}),'traveller eventually arrives');
 assert(passedBeside,'test never brought the traveller beside the partner');
 assert(Math.hypot(b.x-goal.x,b.y-goal.y)<40,'traveller stops at the assigned point');
 assert.equal(q.getErrors(),0);
});

test('cafe guests sit at separate terrace seats and can leave past each other',()=>{
 const q=loadModel();
 const [a,b]=q.chars,cafe=q.places.find(p=>p.id==='cafe'),seats=q.getCafeSeats();
 let t=0;const run=(sec,pred)=>{const end=t+sec*1000;while(t<end){t+=100;q.loop(t);if(pred&&pred())return true}return pred?pred():true};
 const start=q.spot(16);
 [a,b].forEach((p,i)=>{p.x=start.x+i*40;p.y=start.y;p.phaseState='idle';p.action='idle';assert(q.setAction(p,i,'cafe',cafe.x,cafe.y,'喫茶店へ向かっている','喫茶店で過ごしている','sit',10000))});
 assert.notEqual(a.cafeSeat,b.cafeSeat);
 assert(run(180,()=>a.phaseState==='staying'&&b.phaseState==='staying'),'both guests arrive');
 assert(Math.hypot(a.x-seats[a.cafeSeat].x,a.y-seats[a.cafeSeat].y)<14,'each guest sits at their own terrace seat');
 assert(Math.hypot(b.x-seats[b.cafeSeat].x,b.y-seats[b.cafeSeat].y)<14,'each guest sits at their own terrace seat');
 const far=a.cafeSeat===0?a:b,near=far===a?b:a,fi=q.chars.indexOf(far),plaza=q.spot(33);
 q.setAction(far,fi,'walk',plaza.x,plaza.y,'街へ向かっている','広場を散歩している','stand',20);
 assert(run(300,()=>far.phaseState==='staying'&&Math.hypot(far.x-plaza.x,far.y-plaza.y)<60),'the far guest leaves past the seated guest and arrives');
 assert.equal(near.phaseState,'staying','the seated guest is undisturbed');
 assert.equal(q.getErrors(),0);
});

process.exitCode=failures?1:0;
