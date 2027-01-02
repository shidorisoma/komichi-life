// Regression tests for features ported from the Space version (街 ドット絵版):
// seasons + deterministic weather, offline progress, personal purchases,
// house numbers, and speed/pause persistence.
const fs=require('fs'),vm=require('vm'),noop=()=>{};
const src=['assets/v3/town.js','assets/v3/walk.js'].map(f=>fs.readFileSync(require('path').join(__dirname,'..',f),'utf8').replace('const catalog=','var catalog=')).join('\n')+'\n'+fs.readFileSync(require('path').join(__dirname,'..','index.html'),'utf8').split('<script>')[1].split('</script>')[0];new Function(src);
const ctx=new Proxy({measureText:s=>({width:s.length*7}),createPattern:()=>({setTransform:noop}),createLinearGradient:()=>({addColorStop:noop}),createRadialGradient:()=>({addColorStop:noop})},{get:(o,k)=>o[k]||noop,set:(o,k,v)=>(o[k]=v,true)});
const els=new Map();function el(id){if(!els.has(id))els.set(id,{id,clientWidth:390,clientHeight:844,style:{},classList:{toggle:noop,add:noop,remove:noop,contains:()=>false},getContext:()=>ctx,addEventListener:noop,setAttribute:noop,querySelectorAll:()=>[],querySelector:()=>el('child'),appendChild:noop,textContent:'',innerHTML:''});return els.get(id)};
const storage={};const b={console:{...console,warn:noop},Math,Date,Set,Map,WeakMap,JSON,Number,String,Object,Array,Infinity,performance:{now:()=>0},document:{getElementById:el,createElement:()=>el('created'+Math.random()),querySelectorAll:()=>[],querySelector:()=>el('query'),addEventListener:noop,body:el('body')},window:{addEventListener:noop},localStorage:{getItem:k=>storage[k]||null,setItem:(k,v)=>storage[k]=v,removeItem:k=>delete storage[k]},sessionStorage:{getItem:()=>null,setItem:noop,removeItem:noop},Image:class{constructor(){this.complete=false}},ResizeObserver:class{observe(){}},devicePixelRatio:1,requestAnimationFrame:noop,setInterval:noop,setTimeout:noop,clearTimeout:noop,DOMMatrix:class{scale(){return this}},alert:noop,confirm:()=>true,location:{reload:noop}};
function loadModel(){
 for(const key of Object.keys(storage))delete storage[key];
 vm.createContext(b);
 const exported='globalThis.qa={mapTransform,chatClear,residentDepth,sceneryDepth,isOutdoorResident,uv,xy,isoRoute,availableBenchSeats,chars,addResident,advanceOneMinute,tickLife,stepResidents,offlineReplayMinutes,buyPersonalItem,maybeUsePurchasedItem,householdPurchasedItems,householdForResident,PERSONAL_PURCHASE_CATALOG,seasonLabel,updateWeather,PLOT_NUMBER,homeNumber,homeDefaultName,homeCardEntries,ensureHomeForPlot,renameHome,residentHomeOptions,renderHomeList,homeEntrance,updateHomeDetails,getHomes:()=>homes,getPanelBody:()=>document.getElementById(\'panelBody\').innerHTML,getHousePeek:()=>houseNumberView,renderHomeSheet,roomImageFor,residentsInsideHome,householdPurchasedItems,setInterior:v=>{interiorHomeId=v},setRoomImages:(id,data)=>{ROOM_IMAGE_DATA[id]=data},setSheetTab:v=>{homeSheetTab=v},showTab,addDiary,getDiary:()=>diary,homeComboKey,trafficStep,gates,setAction,iso,HOME_SPOT,houseBadgePoint,POND,pondDist,backdropScatter,STREAM,streamV,streamHalf,streamDist,waterDist,bankDist,confluencePaint,vegClearOfWater,layers,crossings,residentialPlots,PAINTED_WALK_SPOTS,PAINTED_FLOWER_SPOTS,town,serializeCurrentSave,paintedTownArt,getClock:()=>({hour,minute,day,calendarDay,weatherType}),setClock:(h,m,d)=>{hour=h;minute=m;if(d!==undefined)calendarDay=d},setPaused:v=>{paused=v},setSpeed:v=>{speedMul=v},setReplaying:v=>{replaying=v}};})();';
 vm.runInContext(src.replace(/\}\)\(\);\s*$/,exported),b);b.qa.paintedTownArt.complete=true;b.qa.paintedTownArt.naturalWidth=1122;b.qa.paintedTownArt.naturalHeight=1402;return b.qa;
}
const assert=require('assert').strict;let failures=0;
function test(name,fn){try{fn();console.log('PASS',name)}catch(e){failures++;console.error('FAIL',name,e.message)}}

test('season cycles every 7 days',()=>{
 const q=loadModel();
 const seasons=[0,7,14,21,28].map(d=>{q.setClock(12,0,d);return q.seasonLabel()});
 assert.deepEqual(seasons,['春','夏','秋','冬','春']);
});

test('weather is deterministic from the day number',()=>{
 const q=loadModel();
 const run=()=>{const out=[];for(let d=0;d<28;d++){q.setClock(0,0,d);q.updateWeather();out.push(q.getClock().weatherType)}return out};
 assert.deepEqual(run(),run());
});

test('offline progress rules match the Space version',()=>{
 const q=loadModel();
 assert.equal(q.offlineReplayMinutes(74),0,'under 75s is ignored');
 assert.equal(q.offlineReplayMinutes(75),5);
 assert.equal(q.offlineReplayMinutes(6*3600),1440,'6 real hours = 1 game day');
 assert.equal(q.offlineReplayMinutes(90*86400),30*1440,'capped at 30 days');
 q.setPaused(true);
 assert.equal(q.offlineReplayMinutes(6*3600),0,'paused towns do not advance');
});

test('replaying one day advances clock, diaries and life',()=>{
 const q=loadModel();
 q.addResident({name:'リク',hobbies:'釣り',workStyle:'fixed',jobTitle:'商店'});
 q.setClock(15,25,2);q.setReplaying(true);
 for(let m=0;m<1440;m++){q.advanceOneMinute();q.tickLife();q.stepResidents(1)}
 const clock=q.getClock();
 assert.equal(clock.calendarDay,3);
 assert.equal(clock.hour,15);assert.equal(clock.minute,25);
 for(const p of q.chars){
  assert(Number.isFinite(p.x)&&Number.isFinite(p.y)&&Number.isFinite(p.money),p.name+' stays valid');
  assert(q.getDiary().some(d=>d.text.includes(p.name)),p.name+' has log entries');
 }
});

test('personal purchase catalog has 41 items across 6 categories',()=>{
 const q=loadModel();
 assert.equal(q.PERSONAL_PURCHASE_CATALOG.length,41);
 const categories=new Set(q.PERSONAL_PURCHASE_CATALOG.map(i=>i.category));
 assert.deepEqual([...categories].sort(),['ご褒美','家具','本','服','趣味','雑貨'].sort());
 for(const item of q.PERSONAL_PURCHASE_CATALOG){
  assert(item.price>=400&&item.price<=14800,item.name+' price in range');
  if(item.category==='ご褒美')assert(item.uses>=2,item.name+' has uses');
 }
});

test('buying a personal item charges, lists and ledgers it',()=>{
 const q=loadModel(),buyer=q.chars[0];buyer.money=30000;
 const item=q.buyPersonalItem(buyer);
 assert(item,'purchase succeeds');
 assert.equal(buyer.money,30000-item.price);
 const homeId=q.householdForResident(buyer).homeId;
 const list=q.householdPurchasedItems(homeId);
 assert.equal(list.length,1);
 assert.equal(list[0].name,item.name);
 assert.equal(list[0].buyerName,buyer.name);
 assert(buyer.moneyHistory.some(h=>h.description==='商店で買った『'+item.name+'』'),'ledger entry exists');
});

test('buying refuses when the reserve would break',()=>{
 const q=loadModel(),buyer=q.chars[0];buyer.money=3200;
 assert.equal(q.buyPersonalItem(buyer),null);
 assert.equal(buyer.money,3200);
});

test('treats are consumed at home and disappear when finished',()=>{
 const q=loadModel(),p=q.chars[0];
 const homeId=q.householdForResident(p).homeId;
 const list=q.householdPurchasedItems(homeId);
 list.push({name:'ケーキ',category:'ご褒美',price:900,buyerId:p.id,buyerName:p.name,day:0,time:'12:00',usesLeft:2,use:'ケーキを切り分けて食べている'});
 const originalRandom=Math.random;
 Math.random=()=>0; // always use, always pick index 0
 try{
  q.maybeUsePurchasedItem(p);
  assert.equal(list.length,1);assert.equal(list[0].usesLeft,1);
  q.maybeUsePurchasedItem(p);
  assert.equal(list.length,0,'finished treat leaves the list');
 }finally{Math.random=originalRandom}
});

test('house numbers match the Space version reading order',()=>{
 const q=loadModel();
 assert.equal(q.PLOT_NUMBER['north-west'],1);
 assert.equal(q.PLOT_NUMBER['north-center'],2);
 assert.equal(q.PLOT_NUMBER['pergola-home'],5);
 assert.equal(q.PLOT_NUMBER['east-south'],11);
 assert.equal(q.PLOT_NUMBER['apartment-12'],12);
 assert.equal(q.PLOT_NUMBER['apartment-13'],13);
 assert.equal(q.PLOT_NUMBER['apartment-14'],14);
 assert.equal(Object.keys(q.PLOT_NUMBER).length,14);
 const homes=Object.values(q.getHomes());
 for(const home of homes){
  if(home.mapPlotId)assert.equal(q.homeNumber(home),q.PLOT_NUMBER[home.mapPlotId]);
 }
});

test('renaming a house trims to 30 chars and empty restores the default',()=>{
 const q=loadModel();
 const home=Object.values(q.getHomes())[0];
 const members=q.chars.filter(p=>q.householdForResident(p).homeId===home.id).map(p=>p.id);
 q.updateHomeDetails(home.id,'あ'.repeat(40),members);
 assert.equal(home.name.length,30);
 q.updateHomeDetails(home.id,'   ',members);
 assert.equal(home.name,q.homeDefaultName(home));
});

test('home tab lists all 14 fixed houses in number order',()=>{
 const q=loadModel();
 const entries=q.homeCardEntries().filter(entry=>entry.plot);
 assert.equal(entries.length,14);
 assert.equal(entries.map(entry=>entry.number).join(','),'1,2,3,4,5,6,7,8,9,10,11,12,13,14');
 assert.equal(entries[0].name,'凪澄の家');
 assert.equal(entries[1].name,'2番の家');
 assert.equal(entries[4].name,'夜玖の家');
 assert(entries.some(entry=>entry.members.length===0),'vacant houses are listed too');
});

test('home tab renders Space-format cards without management controls',()=>{
 const q=loadModel();
 q.renderHomeList();
 const html=q.getPanelBody();
 assert(html.includes('この街には14軒の家（集合住宅の3戸を含みます）があり、それぞれに玄関があります。家を選ぶと、その家の中を覗けます。'));
 assert(html.includes('地図で番号を見る'));
 assert.equal((html.match(/class="homeCard"/g)||[]).length,14);
 assert.equal((html.match(/⌂ 中を見る/g)||[]).length,14);
 assert.equal((html.match(/名前を変更/g)||[]).length,14);
 assert(html.includes('空き家'));
 for(const forbidden of ['家の管理','お家探し','この家を削除','この場所へ引っ越す','入居者（0人でも保存できます）']){
  assert(!html.includes(forbidden),forbidden+' is not in the home tab');
 }
});

test('house number peek hides the list and returns to it',()=>{
 const q=loadModel();
 q.renderHomeList();
 b.document.getElementById('openHouseNumberMap').onclick();
 assert.equal(q.getHousePeek(),true);
 b.document.getElementById('housePeekReturn').onclick();
 assert.equal(q.getHousePeek(),false);
 assert(q.getPanelBody().includes('地図で番号を見る'));
});

test('renaming a vacant house persists a custom name and empty restores default',()=>{
 const q=loadModel();
 const home=q.ensureHomeForPlot('east-south');
 assert.equal(home.name,'11番の家');
 q.renameHome(home,'  湖の見える家  ');
 let entry=q.homeCardEntries().find(item=>item.plot?.id==='east-south');
 assert.equal(entry.name,'湖の見える家');
 assert.equal(entry.customName,'湖の見える家');
 q.renameHome(home,'   ');
 entry=q.homeCardEntries().find(item=>item.plot?.id==='east-south');
 assert.equal(entry.name,'11番の家');
 assert.equal(entry.customName,'');
});

test('resident edit home options cover all 14 houses',()=>{
 const q=loadModel();
 const html=q.residentHomeOptions(q.chars[0]);
 assert.equal((html.match(/<option /g)||[]).length,14);
 assert(html.includes('1番・凪澄の家'));
 assert(html.includes('5番・夜玖の家'));
 assert(html.includes('空き家'));
 assert(!html.includes('入居者：凪澄'),'editing resident is excluded from occupant labels');
});

test('new residents move into the first vacant house',()=>{
 const q=loadModel();
 const expected=q.homeCardEntries().find(entry=>entry.plot&&entry.members.length===0);
 const resident=q.addResident({name:'新規入居者'});
 const home=q.getHomes()[resident.homeId];
 assert.equal(home.mapPlotId,expected.plot.id);
 const entrance=q.homeEntrance(home);
 assert.equal(resident.x,entrance.x);
 assert.equal(resident.y,entrance.y);
});

test('home interior sheet is visible with fallback canvas and two tabs',()=>{
 const q=loadModel();
 const homeId=q.householdForResident(q.chars[0]).homeId;
 q.setClock(23,0,0);q.addDiary(q.chars[0].name+'は街を散歩した。');
 q.setClock(23,0,2);q.addDiary(q.chars[0].name+'は商店で本を買った（1,200円）。');
 q.addDiary('関係ない住人の記録。');
 const items=q.householdPurchasedItems(homeId);
 items.push({name:'古い買い物',category:'雑貨',price:900,buyerId:q.chars[0].id,buyerName:q.chars[0].name,day:0,time:'12:00'});
 items.push({name:'新しい買い物',category:'本',price:1200,buyerId:q.chars[0].id,buyerName:q.chars[0].name,day:2,time:'13:00'});
 q.setInterior(homeId);
 q.renderHomeSheet();
 let html=q.getPanelBody();
 assert(html.includes('id="interiorCanvas"'),'fallback interior canvas is in the sheet');
 assert(html.includes('部屋の絵はまだ登録されていません'));
 assert(!html.includes('homePills'),'no resident pills without a registered illustration');
 assert.equal((html.match(/data-sheet-tab=/g)||[]).length,2,'diary/items two tabs only');
 assert(!html.includes('メモ・部屋絵'),'no third memo tab');
 assert(html.includes('<summary>間取りメモ</summary>'));
 assert(html.indexOf('商店で本を買った')<html.indexOf('街を散歩した'),'per-resident log newest first');
 assert(!html.includes('関係ない住人の記録'),'other residents logs are excluded');
 assert(html.includes(q.chars[0].name+'のログ'),'log heading per resident');
 assert(/3日目（.）/.test(html),'log heading has weekday');
 q.setSheetTab('items');
 q.renderHomeSheet();
 html=q.getPanelBody();
 assert(html.indexOf('新しい買い物')<html.indexOf('古い買い物'),'purchases newest first');
 assert(html.includes('1,200円'));
 const src=require('fs').readFileSync(require('path').join(__dirname,'..','index.html'),'utf8');
 assert(!src.includes('.panel.homePanel{display:none'),'interior panel is not hidden by CSS');
 assert(src.includes('aspect-ratio:16/9'));
 assert(src.includes('height:clamp(280px,44dvh,440px)'));
 assert(src.includes('街に戻る'));
 assert(src.includes('#world{position:absolute'),'fullscreen canvas rule is scoped to the world canvas');
 assert(src.includes('#interiorCanvas{position:relative'),'interior canvas stays in scroll flow');
});

test('room illustration ladder prefers hobby, combo, empty, sleep, normal',()=>{
 const q=loadModel();
 const homeId=q.householdForResident(q.chars[0]).homeId;
 const p=q.chars[0];
 p.action='home';p.phaseState='staying';p.homeHobby={kind:'reading',room:'living',name:'読書'};
 q.setRoomImages(homeId,{normal:'normal-img',sleep:'sleep-img',empty:'empty-img',['hobby:'+p.id]:'hobby-img'});
 assert.equal(q.roomImageFor(homeId),'hobby-img');
 p.homeHobby=null;
 const comboKey=q.homeComboKey(homeId);
 q.setRoomImages(homeId,{normal:'normal-img',sleep:'sleep-img',empty:'empty-img',[comboKey]:'combo-img'});
 assert.equal(q.roomImageFor(homeId),'combo-img');
 q.setRoomImages(homeId,{normal:'normal-img',sleep:'sleep-img',empty:'empty-img'});
 assert.equal(q.roomImageFor(homeId),'normal-img');
 p.action='sleep';
 assert.equal(q.roomImageFor(homeId),'sleep-img');
 p.action='walk';p.phaseState='idle';
 assert.equal(q.roomImageFor(homeId),'empty-img');
 q.setInterior(homeId);
 q.renderHomeSheet();
 const html=q.getPanelBody();
 assert(html.includes('class="homeVisual"'));
 assert(html.includes('empty-img'));
 assert(html.includes('homePills'));
 assert(html.includes('今は誰もいません'));
});

test('log shows where and how much money was spent',()=>{
 const q=loadModel(),buyer=q.chars[0];buyer.money=30000;
 const item=q.buyPersonalItem(buyer);
 const purchaseLog=q.getDiary().find(d=>d.text.includes(item.name));
 assert(purchaseLog,'purchase is logged');
 assert.equal(purchaseLog.text,buyer.name+'は商店で'+item.name+'を買った（'+item.price.toLocaleString('ja-JP')+'円）。');
 q.addDiary(buyer.name+'の仕事が終わった。1,500円を受け取った。');
 q.showTab('memories',true);
 const html=q.getPanelBody();
 assert(html.includes('円を受け取った'),'income log is not filtered out');
 assert(html.includes('商店で'+item.name+'を買った'),'expense log shows place and item');
 assert(/1日目（.）/.test(html),'log heading has weekday');
 for(let i=0;i<250;i++)q.addDiary('記録'+i);
 q.showTab('memories',true);
 const limited=q.getPanelBody();
 assert.equal((limited.match(/class="entry"/g)||[]).length,200,'log shows at most 200 entries');
});

test('door queue waiting cannot freeze a resident forever',()=>{
 const q=loadModel(),[a,b]=q.chars,gate=q.gates[0];
 Object.assign(a,{x:gate.x,y:gate.y});
 assert(q.setAction(a,0,'bench',1229,1725,'go','sit','sit',10000));
 Object.assign(b,{x:gate.x+10,y:gate.y});
 assert(q.setAction(b,1,'walk',gate.x+400,gate.y+200,'go','rest','stand',10000));
 Object.assign(b,{x:gate.x+10,y:gate.y,phaseState:'moving'});
 for(let i=0;i<60;i++)q.trafficStep(.08);
 assert(Math.hypot(a.x-gate.x,a.y-gate.y)>1,'resident at the door eventually moves');
});

test('residents stopping at the same spot keep their distance',()=>{
 const q=loadModel(),[a,b]=q.chars;
 assert(q.setAction(a,0,'walk',929,1353,'go','rest','stand',10000));
 assert(q.setAction(b,1,'walk',929,1353,'go','rest','stand',10000));
 assert(Math.hypot(a.tx-b.tx,a.ty-b.ty)>=30,'destinations are not collapsed onto one point');
});

test('temporary default room images cover all 14 houses',()=>{
 const fs=require('fs'),path=require('path'),vm=require('vm');
 const sandbox={window:{}};vm.createContext(sandbox);
 vm.runInContext(fs.readFileSync(path.join(__dirname,'..','assets','room-images.js'),'utf8'),sandbox);
 const defaults=sandbox.window.__ROOM_IMAGE_DEFAULTS__;
 assert.equal(Object.keys(defaults).length,14,'all houses have a room image');
 for(const [plot,variants] of Object.entries(defaults)){
  assert(variants.normal&&variants.normal.startsWith('data:image/webp'),'normal image for '+plot);
 }
 assert(defaults['north-west']['combo:awake/sleep'],'house 1 keeps awake/sleep combo variants');
 const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
 assert(html.includes('assets/room-images.js'),'room images script is loaded');
});

test('speed persists and pause is not offered',()=>{
 const q=loadModel();
 q.setSpeed(9);
 const data=JSON.parse(q.serializeCurrentSave());
 assert.equal(data.speedMul,9);
 const html=fs.readFileSync(require('path').join(__dirname,'..','index.html'),'utf8');
 assert(!html.includes("paused?'Ⅱ'"),'speed button never shows pause');
 assert(!html.includes('paused=true;speedMul=1'),'speed cycle never pauses');
 assert(html.includes('.panel{overflow-x:hidden;touch-action:pan-y}'),'detail panels do not scroll sideways');
});

test('expanded town has 11 house buildings plus 3 apartment units with 14 reachable doors',()=>{
 const q=loadModel();
 const houses=q.iso.objects.filter(o=>o.id.startsWith('house-'));
 assert.equal(houses.length,11,'11 house buildings are drawn');
 const kinds=new Set(houses.map(o=>o.id));
 for(const id of ['house-blue','house-green','house-terracotta'])assert(kinds.has(id),id+' is placed');
 assert.equal(q.HOME_SPOT.length,14);
 const doors=q.HOME_SPOT.map(i=>q.iso.places[i]);
 assert(doors.every(p=>p.door),'every house spot is a door');
 assert.equal(new Set(doors.map(p=>p.i)).size,14,'doors are distinct');
 for(const door of doors)for(const target of [5,6,7])q.iso.path(door.i,q.iso.places[target].i);
 const entrances=q.residentialPlots.map(plot=>q.homeEntrance({mapPlotId:plot.id}));
 assert.equal(new Set(entrances.map(p=>p.x+','+p.y)).size,14,'each plot has its own entrance');
 assert.equal(q.gates.length,17,'door queue covers 14 homes plus shop/cafe/bookshop');
});

test('house number badges sit just above each roof',()=>{
 const q=loadModel();
 const houses=q.iso.objects.filter(o=>o.id.startsWith('house-'));
 const points=houses.map((o,i)=>{
  const a=q.iso.by.get(o.id),p=q.houseBadgePoint(i);
  // Independent recomputation of the building image top-center in world coords.
  const center=q.xy(o.x,o.y);
  assert(Math.abs(p.x-(center.x+1.5*(a.size[0]/2-a.anchor.x)))<0.01,'badge '+(i+1)+' x matches roof center');
  assert(Math.abs(p.y-(center.y-1.5*a.anchor.y))<=.76,'badge '+(i+1)+' y matches roof top');
  return p;
 });
 for(let i=0;i<11;i++)for(let j=i+1;j<11;j++)
  assert(Math.hypot(points[i].x-points[j].x,points[i].y-points[j].y)>150,'badges '+(i+1)+' and '+(j+1)+' do not overlap');
 const html=fs.readFileSync(require('path').join(__dirname,'..','index.html'),'utf8');
 assert(!html.includes('scale*68'),'no long leader-line offset remains');
 assert(html.includes('ctx.arc(0,-13,11'),'badge is a small circle above the roof');
});

test('pond district is inside the expanded town and backdrop stays outside',()=>{
 const q=loadModel();
 // Pond is now inside the expanded town rectangle (u 0..1664), ringed by roads.
 assert(q.POND.u-q.POND.ru>832&&q.POND.u+q.POND.ru<1664,'pond is inside the expanded town');
 assert(q.pondDist(q.POND.u,q.POND.v)===0);
 const scatter=q.backdropScatter(-1600,-1600,2400,2800);
 assert(scatter.length>50&&scatter.length<180,'backdrop vegetation is scattered at about quarter density: '+scatter.length);
 for(const o of scatter){
  assert(!(o.x>-28&&o.x<1692&&o.y>-28&&o.y<1308),'scatter stays out of the town');
  assert(q.pondDist(o.x,o.y)>=1.3,'scatter stays out of the pond');
  assert(!(o.x>=q.STREAM.fromU&&o.x<=q.STREAM.toU&&Math.abs(o.y-q.streamV(o.x))<44),'scatter stays out of the stream');
 }
 assert.deepEqual(q.backdropScatter(-1600,-1600,2400,2800),scatter,'scatter is deterministic');
 // Walkability is unchanged: every door still reaches shop, cafe and bookshop.
 for(const i of q.HOME_SPOT)for(const target of [5,6,7])q.iso.path(q.iso.places[i].i,q.iso.places[target].i);
 const html=fs.readFileSync(require('path').join(__dirname,'..','index.html'),'utf8');
 assert(html.includes('backdropPattern'),'grass backdrop is pre-rendered as a pattern');
 assert(html.includes("ctx.fillStyle='#95b356'"),'background base color is grass green, not beige');
 assert(!html.includes("ctx.fillStyle='#eaddc6'"),'beige map background is gone');
 // Stream links the town river (u=512) to the pond, crossing the east road
 // on a plank bridge; it is drawn only, so routes above still pass.
 assert(q.STREAM.fromU<=532&&q.STREAM.toU>q.POND.u-q.POND.ru,'stream runs from the river into the pond');
 assert(q.streamV(q.STREAM.bridgeU)===656,'bridge sits where the tile-row stream crosses the east road');
 assert(html.includes('imageSmoothingEnabled=false')&&html.includes('createImageData'),'pond is baked pixel by pixel at shore-tile dot density');
 assert(html.includes('0x4c,0x9c,0xba')&&html.includes('0xe5,0xcd,0xb6'),'pond palette is sampled from the shore tiles');
 assert(typeof q.waterDist==='function','water is the union of river, stream and pond');
 // Confluence stays inside its banks: grass west of the river, the
 // grass corners beside the stream mouth and the road south of the
 // stream are not water, while river, stream and pond centres are.
 assert(q.waterDist(500,656)>0,'no water west of the river bank');
 assert(q.waterDist(545,615)>0&&q.waterDist(560,620)>0,'no water on the grass corners by the stream mouth');
 assert(q.waterDist(600,688)>0,'no water on the road south of the stream');
 assert(q.waterDist(527,656)<0&&q.waterDist(600,q.streamV(600))<0&&q.waterDist(q.POND.u,q.POND.v)<0,'river, stream and pond centres are water');
 assert(!html.includes('createLinearGradient(0,0,0,380)'),'smooth pond gradient is gone');
 // T-junction tile: stream water is v 648..664, the same 16 width as
 // the river (u 520..536 in the shore-a tile), with 8-wide sand banks
 // v 640..648 / 664..672 inside the shore-a tile row at (512,640), so
 // neither bank line steps or protrudes at the confluence.
 assert(q.STREAM.v-q.STREAM.half===648&&q.STREAM.v+q.STREAM.half===664,'stream water matches river width');
 assert(q.streamHalf(512)===q.STREAM.half&&q.streamHalf(600)===q.STREAM.half,'stream arm is full width from the river');
 assert(q.waterDist(540,649)<0&&q.waterDist(540,663)<0,'stream arm fills its water row east of the bank');
 assert(q.waterDist(540,647)>0&&q.waterDist(540,665)>0&&q.waterDist(560,640)>0&&q.waterDist(560,672)>0,'no wedge or round head past the east bank');
 // Bank bands are measured from the stream/pond only, so the bank
 // lines run straight along the tile row right up to the river with
 // no bulge at the confluence (the river banks are shore tiles).
 assert(html.includes('function bankDist')&&html.includes('dBank=bankDist(u,v)'),'bank bands exclude the river distance');
 for(const v of[630,634,638,674,678,682])assert(q.bankDist(540,v)===q.bankDist(700,v),'bank line straight at v='+v);
 // Confluence box is exact rectangles, not distance bands: scan the
 // whole box and prove no sprite water exists outside the stream row
 // east of the river, the sand corner squares meet the river east
 // bank (u 536..544) at right angles, and the grass wedge tips north
 // and south of the stream are left unpainted.
 for(let u=496;u<640;u+=.5)for(let v=620;v<692;v+=.5){
  const cp=q.confluencePaint(u,v);
  if(cp==='water')assert(v>=648&&v<664&&u>=520,'sprite water only in stream rectangle at '+u+','+v);
  if(u>=544&&(v<640||v>=672))assert(cp==='none','grass wedge unpainted at '+u+','+v);
  if(u<520)assert(cp==='none','river west bank untouched at '+u+','+v);
 }
 for(const[u,v]of[[540,646],[540,642],[540,666],[540,670],[600,646],[600,666]])
  assert(q.confluencePaint(u,v)==='sand'||q.confluencePaint(u,v)==='band','sand corner/band at '+u+','+v);
 assert(q.confluencePaint(540,638)==='sand'&&q.confluencePaint(540,674)==='sand','river east sand restored beside corners');
 assert(q.confluencePaint(600,656)==='water'&&q.confluencePaint(520,656)==='water','stream rectangle filled');
 assert(html.includes('function confluencePaint'),'confluence painted as exact rectangles');
 // Bridges are repainted above the pond/stream sprite, so the wooden
 // bridge is not cut off by the water layer.
 assert(html.includes('drawImage(pondCanvas,pondBox.x,pondBox.y);for(let o of crossings)paint(ctx,o)'),'bridges draw above the water sprite');
 assert(q.crossings.length>=3&&q.crossings.every(o=>o.id.startsWith('bridge')),'bridge crossings are collected for repainting');
 // No vegetation canopy hangs over the stream, pond shore or bridges:
 // neither the town placements nor the backdrop scatter.
 const drawn=q.layers.filter(q.vegClearOfWater);
 assert(drawn.length<q.layers.length,'some town vegetation by the water is removed');
 for(const o of drawn)assert(q.vegClearOfWater(o),'drawn vegetation clears the water: '+o.id+' '+o.x+','+o.y);
 for(const o of scatter)assert(q.vegClearOfWater(o),'scatter clears the water and bridges: '+o.id+' '+o.x+','+o.y);
 assert(!drawn.some(o=>o.id==='tree-large'&&o.x===792&&o.y===747),'tree over the stone bridge is gone');
 // The two green trees east of the bench / stone bridge are felled:
 // the town placement at (790,560) and the pond-ring tree at (840,640).
 assert(!drawn.some(o=>o.id==='tree-green'&&o.x===790&&o.y===560),'tree east of the bench is felled');
 assert(!q.vegClearOfWater({id:'tree-green',x:840,y:640}),'pond-ring tree by the stream mouth is felled');
});

test('town expanded east around the pond with reachable shore spots',()=>{
 const q=loadModel();
 // 52x40 tiles: grass reaches tx51, floor canvas covers the wider diamond.
 const grass=q.town.placements.filter(o=>o.layer===0);
 assert.equal(Math.max(...grass.map(o=>o.x)),51*32,'grass reaches the east edge');
 assert.equal(Math.max(...grass.map(o=>o.y)),39*32,'grass reaches the south edge');
 assert(q.town.width>=3024&&q.town.height>=1624,'floor canvas covers the expanded diamond');
 assert.equal(q.iso.objects.filter(o=>o.id.startsWith('house-')).length,11,'still 11 houses');
 // Pond spots are places 28..36, on walkable tiles, reachable from every door.
 const pondSpots=[28,29,30,31,32,33,34,35,36];
 for(const t of pondSpots){
  const [x,y]=q.iso.point(q.iso.places[t].i);
  assert(q.iso.pass(x,y),'pond spot walkable: '+q.iso.places[t].name);
  assert(q.pondDist(x,y)>1,'pond spot is on land, not water: '+q.iso.places[t].name);
  for(const i of q.HOME_SPOT)q.iso.path(q.iso.places[i].i,q.iso.places[t].i);
 }
 // Stroll/flower pools include the pond district, so residents go there alone.
 const walkIds=q.PAINTED_WALK_SPOTS.map(s=>s.id);
 for(const id of ['pond-north','pond-east','pond-south','pond-west','pond-pergola','pond-northwest','pond-southwest'])
  assert(walkIds.includes(id),'stroll pool includes '+id);
 const flowerIds=q.PAINTED_FLOWER_SPOTS.map(s=>s.id);
 assert(flowerIds.includes('pond-north-park')&&flowerIds.includes('pond-south-park'),'flower pool includes pond parks');
 // New road connection tiles exist for the ring junctions.
 for(const id of ['road-3','road-7','road-8'])assert(q.iso.by.has(id),id+' in catalog');
 const html=fs.readFileSync(require('path').join(__dirname,'..','index.html'),'utf8');
 assert(html.includes('TOWN_LAYOUT_REVISION=307'),'layout revision bumped for migration');
});

test('shuffled front paths, street widths and connected walk grid',()=>{
 const q=loadModel(),m=q.iso;
 const field=m.field(m.places[0].i);
 for(let i=0;i<m.grid.length;i++)if(m.grid[i]&&field[i]<0)assert.fail('isolated '+m.point(i));
 for(const p of m.places)assert(field[p.i]>=0,p.name);
 const stops=m.places.filter(p=>p.landmark);
 assert.deepEqual(Array.from(stops,p=>p.landmark),['bakery','flower-shop','restaurant','bar','apartments','library']);
 for(const p of stops){
  const o=m.objects.find(o=>o.id===p.landmark);
  assert(!m.pass(o.x,o.y),o.id+' footprint');
  const [u,v]=m.point(p.i),box=m.by.get(o.id).footprint[0];
  assert(box.height>=68,o.id+' depth at least house-medium');
  assert(v>o.y+box.height/2&&Math.abs(u-o.x)<box.width/2,o.id+' entrance faces +y');
  for(let y=v;y<=[176,368,976,1200].find(end=>end>=v);y+=4)assert(m.pass(u,y),o.id+' clear path');
  assert(q.PAINTED_WALK_SPOTS.some(s=>s.id===o.id));
  assert(fs.existsSync(require('path').join(__dirname,'..',m.by.get(o.id).src)));
  for(const home of q.HOME_SPOT)m.path(m.places[home].i,p.i);
 }
 for(const x of [924,1004,1084])for(let y=1152;y<=1200;y+=4)assert(m.pass(x,y));
 for(const y of [176,336,976,1200]){
  for(let x=y===336?752:80;x<=1552;x+=4)assert(m.pass(x,y),'avenue '+[x,y]);
  for(const d of [-12,12])assert(m.pass(1008,y+d),'wide '+y);
 }
 for(const x of [752,1552]){
  for(let y=176;y<=1200;y+=4)assert(m.pass(x,y),'cross street '+[x,y]);
  assert(!m.pass(x+12,512),'narrow cross street');
 }
});

test('shuffled lots preserve house identity, service doors and clear approaches',()=>{
 const q=loadModel(),m=q.iso;
 const homes=m.objects.filter(o=>o.id.startsWith('house-'));
 const keys=[...q.HOME_SPOT.slice(0,11),5,6,7]; // apartment units 12-14 share one building, checked in apartments.test.cjs
 const buildings=[...homes,...['shop','cafe','bookshop'].map(id=>m.objects.find(o=>o.id===id))];
 buildings.forEach((o,j)=>{
  const p=m.places[keys[j]],box=m.by.get(o.id).footprint[0];
  const [x,y]=m.point(p.i);
  assert(Math.abs(x-o.x)<box.width/2 && y>o.y+box.height/2,o.id+' aligned');
  assert(!m.pass(o.x,o.y),o.id+' occupied');
  const end=[176,368,976,1200].find(v=>v>=y);
  for(let v=y;v<=end;v+=4)assert(m.pass(x,v),o.id+' clear approach '+[x,v]);
 });
 assert.equal(new Set(keys.map(i=>m.places[i].i)).size,14);
 assert(homes.some(o=>o.x>850));
 assert(m.objects.some(o=>o.id==='bar'&&o.y>1000));
});
test('pond seats reserve individually and movement repairs broken plans',()=>{
 const q=loadModel(),m=q.iso,[a,b]=q.chars;
 const j=m.benchSpots[3],pos=i=>q.xy(...m.point(m.places[i].i));
 Object.assign(a,pos(j),{action:'bench',phaseState:'staying',benchSeat:{bench:3,slot:0},stay:1000});
 const free=q.availableBenchSeats(1);
 assert(!free.some(v=>v.bench===3&&v.slot===0));
 assert(free.some(v=>v.bench===3&&v.slot===1));
 const goal=pos(29);
 Object.assign(b,pos(31),{action:'walk',phaseState:'moving',tx:goal.x,ty:goal.y,routePoints:[],routeIndex:1,stay:1000});
 for(let i=0;i<1100&&b.phaseState==='moving';i++){
  const last=q.uv(b.x,b.y);
  q.trafficStep(.08);
  assert(m.pass(...q.uv(b.x,b.y)),'walkable foot position');
  assert(Math.hypot(b.x-q.xy(...last).x,b.y-q.xy(...last).y)<5,'no arrival jumps');
 }
 assert.equal(b.phaseState,'staying');assert(Math.hypot(b.x-goal.x,b.y-goal.y)<.01);
});

test('two residents can pass on the stream bridge without touching',()=>{
 const q=loadModel(),m=q.iso,[a,b]=q.chars;
 for(const [p,y,Y] of [[a,576,724],[b,724,576]]){
  const from=q.xy(752,y),to=q.xy(752,Y);
  Object.assign(p,from,{action:'walk',phaseState:'moving',tx:to.x,ty:to.y,routePoints:q.isoRoute(from.x,from.y,to.x,to.y),routeIndex:1,stay:1000});
 }
 for(let i=0;i<140;i++){
  q.trafficStep(.08);
  const [u,v]=q.uv(a.x,a.y),[x,y]=q.uv(b.x,b.y);
  assert(m.pass(u,v)&&m.pass(x,y));assert(Math.hypot(x-u,y-v)>=10);
 }
 assert.equal(a.phaseState,'staying');assert.equal(b.phaseState,'staying');
});

test('feet stay outside thresholds and roots, including the far apartment entrance',()=>{
 const q=loadModel(),m=q.iso;
 for(const o of m.objects){
  const a=m.by.get(o.id);
  if(a.group==='buildings'){
   const r=a.footprint[0],front=o.y+r.y+r.height;
   assert(!m.pass(o.x,front+10));
   for(const u of [o.x+r.x+8,o.x,o.x+r.x+r.width-8]){
    assert(q.residentDepth(u,front+16)>q.sceneryDepth(o),o.id+' front');
    assert(q.residentDepth(u,o.y+r.y-8)<q.sceneryDepth(o),o.id+' back');
   }
  }else if(o.id.startsWith('tree-')&&q.vegClearOfWater(o)){
   assert(m.solidAt(o.x+17,o.y));
   assert(q.residentDepth(o.x-18,o.y-18)<q.sceneryDepth(o));
   assert(q.residentDepth(o.x+18,o.y+18)>q.sceneryDepth(o));
  }
 }
});

test('six simultaneous departures are released separately',()=>{
 const q=loadModel(),g=q.gates[0],to=q.gates[2];
 for(let i=0;i<4;i++)q.addResident({name:'同居'+i});
 for(const p of q.chars)Object.assign(p,g,{action:'walk',phaseState:'moving',tx:to.x,ty:to.y,routePoints:q.isoRoute(g.x,g.y,to.x,to.y),routeIndex:1,stay:1000});
 const times=new Map;
 for(let k=0;k<160;k++){
  q.trafficStep(.08);
  for(const p of q.chars)if(!times.has(p)&&Math.hypot(p.x-g.x,p.y-g.y)>.1)times.set(p,k);
 }
 assert.equal(times.size,6);
 const frames=[...times.values()];
 for(let j=1;j<6;j++)assert(frames[j]-frames[j-1]>=6,frames.join(','));
});

test('walkers diverging beyond an intersection do not keep yielding',()=>{
 const q=loadModel();
 for(const [i,[u,v,x,y]] of [[276,368,312,368],[272,372,272,400]].entries()){
  const from=q.xy(u,v),to=q.xy(x,y);
  assert(q.iso.clear(u,v,x,y));
  Object.assign(q.chars[i],from,{phaseState:'moving',action:'walk',tx:to.x,ty:to.y,routePoints:[from,to],routeIndex:1});
 }
 q.trafficStep(.08);
 for(const p of q.chars)assert(Math.hypot(p.x-p.routePoints[0].x,p.y-p.routePoints[0].y)>4);
});

test('opposing traffic clears all five bridge decks',()=>{
 const q=loadModel(),m=q.iso;
 for(const o of m.objects.filter(o=>o.id.startsWith('bridge-'))){
  const end=d=>o.id.endsWith('-y')?q.xy(o.x,o.y+d):q.xy(o.x+d,o.y);
  q.chars.forEach((p,i)=>{
   const d=i?32:-32,from=end(d),to=end(-d);
   Object.assign(p,from,{phaseState:'moving',action:'walk',tx:to.x,ty:to.y,routePoints:q.isoRoute(from.x,from.y,to.x,to.y),routeIndex:1,stay:1000});
  });
  for(let k=0;k<80;k++){
   q.trafficStep(.08);
   const [[x,y],[u,v]]=q.chars.map(p=>q.uv(p.x,p.y));
   assert(Math.hypot(x-u,y-v)>=10,o.id+' lane separation');
  }
  assert(q.chars.every(p=>p.phaseState==='staying'),o.id);
 }
});

if(process.env.TOWN_WEEK==='1')test('nine residents, seven simulated days',()=>{
 let seed=309;
 b.Math=Object.create(Math);
 b.Math.random=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
 const q=loadModel(),prev=new Map();
 for(let j=2;j<9;j++)q.addResident({name:'テスト'+j,...(j<5?{homePlotId:'apartment-'+(j+10)}:{})});
 const units=q.chars.slice(2,5).map(p=>q.householdForResident(p).homeId);
 assert.equal(new Set(units).size,3);assert.deepEqual(Array.from(units,id=>q.getHomes()[id].mapPlotId),['apartment-12','apartment-13','apartment-14']);
 const seen=new Set();
 assert.equal(q.chars.length,9);
 q.setClock(7,0,2);q.setReplaying(true);
 let checks=0;
 for(let i=0;i<7*1440;i++){
  q.advanceOneMinute();q.tickLife();q.stepResidents(1);
  for(const p of q.chars){
   if(!q.isOutdoorResident(p)){const id=q.householdForResident(p).homeId;if(units.includes(id)&&['home','sleep'].includes(p.action)&&p.phaseState==='staying'){const e=q.homeEntrance(q.getHomes()[id]);assert(Math.hypot(p.x-e.x,p.y-e.y)<.01,'apartment home occupancy at own door');seen.add(id)}prev.delete(p);continue}
   checks++;
   assert(q.iso.pass(...q.uv(p.x,p.y)),p.name+' blocked at minute '+i);
   const a=prev.get(p);
   const t=a&&p.phaseState==='moving'&&a.x===p.x&&a.y===p.y?a.t+1:0;
   assert(t<10,p.name+' stalled at minute '+i);
   prev.set(p,{x:p.x,y:p.y,t});
  }
 }
 assert.equal(seen.size,3,'all three apartment units used over seven days');
 console.log({checks,apartmentUnitsUsed:seen.size});
});
test('town raster, walk nodes, and scenery use one screen projection',()=>{
 const q=loadModel(),m=q.iso;
 let x=0,y=0,s=1;
 q.mapTransform({translate(a,b){x+=s*a;y+=s*b},scale(a,b){assert.equal(a,b);s*=a}});
 function check(u,v){
  const p=q.xy(u,v),fx=q.town.origin.x+u-v,fy=q.town.origin.y+(u+v)/2;
  assert(Math.abs(p.x-x-s*fx)<1e-6&&Math.abs(p.y-y-s*fy)<1e-6);
  assert.deepEqual(Array.from(q.uv(x+s*fx,y+s*fy)),[u,v]);
 }
 m.grid.forEach((pass,i)=>{if(pass)check(...m.point(i))});
 for(const o of m.objects)check(o.x,o.y);
 // Previously the screen displacement put this path on the unbridged river.
 assert(m.pass(752,616)&&!m.pass(528,616));
 assert(!m.pass(626,602));
});

test('a social pair walks to visible reserved stops even when starting close',()=>{
 const q=loadModel(),[a,b]=q.chars;
 const pos=i=>q.xy(...q.iso.point(q.iso.places[i].i));
 for(const [i,j] of [[16,20],[17,21]])assert(q.chatClear(pos(i),pos(j)));
 assert(!q.chatClear(q.xy(528,688),q.xy(524,688)));
 assert(!q.chatClear(q.xy(272,780),q.xy(320,776)));
 Object.assign(a,q.xy(272,176));Object.assign(b,q.xy(284,176));
 for(const [p,i,j] of [[a,0,16],[b,1,20]]){
  const t=pos(j);
  assert(q.setAction(p,i,'social',t.x,t.y,'go','talk','stand',1000));
 }
 a.socialPartnerId=b.id;b.socialPartnerId=a.id;
 q.trafficStep(.08);
 assert([a,b].every(p=>p.phaseState==='moving'));
 for(let n=0;n<900&&[a,b].some(p=>p.phaseState==='moving');n++)q.trafficStep(.08);
 for(const [p,i] of [[a,16],[b,20]]){
  assert.equal(p.phaseState,'staying');
  assert.equal(p.x,pos(i).x);assert.equal(p.y,pos(i).y);
 }
});
if(failures){console.error(failures+' failures');process.exit(1)}
console.log('all space-port tests passed');
