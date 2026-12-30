from pathlib import Path
import hashlib
if hashlib.sha256(Path("baseline/index.html").read_bytes()).hexdigest()!="b965d765aaa185caa8390e032c112fd7f285380627f605ae19f5a9455faacef2": raise SystemExit("本編が変更されています。差分と置換位置を確認してください。")
src=Path('baseline/index.html').read_text().splitlines()
def put(i,j,t):
 src[i-1]=t
 for n in range(i,j):src[n]=''
put(54,54,'<script src="../town.js"></script><script src="../walk.js"></script><script src="../sprites.js"></script><script>')
src[54]+='\n'+Path('adapter.js').read_text()
src[54]+='\n'+Path('migration.js').read_text()
put(63,63,'')
put(95,95,"const SAVE_KEY='komichi-life-iso-trial-v1';")
src[100]=src[100].replace('REVISION=16','REVISION=301')
src[127]+="""
residentialPlots.forEach(p=>Object.assign(p,spot((PLOT_NUMBER[p.id]-1)%5)));
const locs={cafe:6,shop:5,bookshop:7,plaza:16,'bench-river':12,'bench-path':8,bridge:19,'flower-west':14,'flower-east':17,'flower-south':20,'wisteria-walk':16};
places.forEach(p=>{if(p.id in locs)Object.assign(p,spot(locs[p.id]))});
PAINTED_WALK_SPOTS.forEach((p,i)=>Object.assign(p,i===7?xy(384,176):i===0?xy(480,380):spot([16,16,20,17,19,18,19,1][i])));
PAINTED_FLOWER_SPOTS.forEach((p,i)=>Object.assign(p,spot([17,20,14][i])));
"""
src[599]+=""" 
for(let id of ['shop','cafe','bookshop']){let p=spot(locs[id]);Object.assign(WORLD_BUILDINGS[id],p,{door:{x:p.x,minY:p.y,maxY:p.y,halfWidth:12}})}
"""
put(648,650,"""const CAFE_SEATS=[14,15].map(j=>({...spot(j),face:iso.places[j].face}));
const TOWN_EXIT_WAYPOINTS=[704,720,736,752].map(x=>xy(x,384)),CAFE_GATEWAY=xy(416,400);""")
src[650]+=""" 
WORLD_STREET_FURNITURE.benches=[8,10,12].map(j=>({...spot(j),id:'bench'+j}));WORLD_STREET_FURNITURE.lamps=[];
"""
put(663,663,'')
put(702,710,'function isBlockedByStructure(x,y){return !iso.pass(...uv(x,y))}')
put(1071,1088,"""const destination=nodeXY(snap(950-panX,1350-panY));""")
put(1982,2001,'function drawWorld(){isoDraw()}')
put(2260,2260,"const BENCH_SIT_FACING=['left','right','right'];")
put(2698,2702,"""function homeEntrance(home){return home?spot(((PLOT_NUMBER[home.mapPlotId]||1)-1)%5):null}
function homeApproachPoints(home){return [homeEntrance(home)]}""")
put(2915,2967,"""
function roadRoute(x,y,X,Y){return isoRoute(x,y,X,Y)}
if(previousTownRevision!==TOWN_LAYOUT_REVISION){zoom=3.25;panX=0;panY=0}
chars.forEach((p,i)=>{
 if(['home','sleep'].includes(p.action)&&p.phaseState==='staying'){let h=homeEntrance(homes[householdForResident(p).homeId]);Object.assign(p,h,{tx:h.x,ty:h.y});return}
 if(p.action==='workOutside'){Object.assign(p,TOWN_EXIT_WAYPOINTS[3]);return}
 if(previousTownRevision!==TOWN_LAYOUT_REVISION||p.needsPositionRepair){
 if(migrateShift(p,i))return;
 let h=xy(272+32*(i%10),384);Object.assign(p,h,{tx:h.x,ty:h.y,phaseState:'idle',action:'idle',stay:0,benchSeat:null,cafeSeat:null,socialPartnerId:null,routePoints:[],routeIndex:0,activity:'街で過ごしている',nextActionRetrySeconds:0});delete p.needsPositionRepair
 }else if(p.phaseState==='moving'){let t=nodeXY(snap(p.tx,p.ty));p.tx=t.x;p.ty=t.y;p.routePoints=isoRoute(p.x,p.y,t.x,t.y);p.routeIndex=1}
});
""")
put(2969,2975,"function paintedActivityDestination(x,y,p){return p.shoppingTrip||p.errandTrip?spot(5):nodeXY(snap(x,y))}")
put(3069,3076,"""const end=nodeXY(snap(targetX,targetY));p.tx=targetX=end.x;p.ty=targetY=end.y;p.benchExit=null;
p.routePoints=isoRoute(p.x,p.y,targetX,targetY);""")
src[3055]=src[3055].replace("{if(kind==='date')","{if(['cafe','date'].includes(kind)&&cafeOccupancy(p)>=2)return false;if(kind==='date')")
put(3179,3179," if(building){Object.assign(p,spot(locs[building.id]));p.tx=p.x;p.ty=p.y}")
put(3419,3423,""" const seats=Array.from({length:6},(_,i)=>({...spot(8+i),bench:Math.floor(i/2),slot:i%2}));""")
put(3546,3546,'function ySafe(y){return y}')
put(3646,3649,'function mainRoadMeetingBlocked(x,y){let [u,v]=uv(x,y);return v>=348&&v<=420}')
put(3664,3699,"""function findSocialMeetingPoints(a,b,avoid){
 for(let [i,j] of Math.random()<.5?[[16,20],[17,21]]:[[17,21],[16,20]]){
 let first=spot(i),second=spot(j);if(chars.some(p=>p!==a&&p!==b&&[first,second].some(q=>Math.hypot(p.tx-q.x,p.ty-q.y)<30)))continue;
 return {first,second}}return null
}""")
put(4154,4226,Path('traffic.js').read_text())
src[4112-1]=src[4112-1]
src[4353]=src[4353].replace('panX=450-place.x;panY=720-place.y','panX=950-place.x;panY=1350-place.y')
s='\n'.join(src).replace('<script src="assets/sprites-data.js"></script>','').replace('湖畔の広場','さくら公園').replace('湖畔','川辺').replace('湖の橋','石橋').replace('大きな木を囲む円形広場','噴水を囲む円形広場').replace("komichi-life-images","komichi-life-iso-images").replace("const homeLayoutVersion=10;","const homeLayoutVersion=301;").replace('const spriteH=60*tall','const spriteH=(interiorHomeId?60:seated||p.phaseState===\'staying\'&&[\'cafe\',\'date\'].includes(p.action)?49:65)*tall')
s=s.replace('データの保存・復旧','試験版の保存・復旧').replace('<title>','<title>統合試験版 · ')
s=s.replace("if(number===5)return '夜玖の家';","").replace("番号は街の地図にも表示されます。","試験版では11戸で5つの玄関を共用しています。")
Path("dist/life").mkdir(exist_ok=True)
s=s.replace("if(seat>=0){setAction(p,i,'date'","if(seat>=0&&cafeOccupancy(p)<2){setAction(p,i,'date'").replace('function stepResidents(dt){chars.forEach((p,i)=>stepResidentReplay(p,i,dt))}', 'function stepResidents(dt){chars.forEach((p,i)=>stepResidentReplay(p,i,dt))}')
s=s.replace('if(partner&&partner.action===\'social\'&&partner.socialPartnerId===p.id&&Math.hypot(partner.x-p.x,partner.y-p.y)<=90)',"if(partner&&partner.action==='social'&&partner.socialPartnerId===p.id&&Math.hypot(partner.x-p.x,partner.y-p.y)<=90&&Math.hypot(p.tx-p.x,p.ty-p.y)<12)")
s=s.replace('zoom=1;panX=0;panY=0','zoom=.74;panX=0;panY=0').replace('zoom=3.25;panX=0;panY=0','zoom=3.25;panX=105;panY=90')
s=s.replace("const hasSave=loadGame();avatarIdbOpen();","const hasSave=loadGame();if(!hasSave&&!saveWritesBlocked){chars.forEach(p=>p.homeId='home');restoreRelationships(null,bond)}avatarIdbOpen();")
s=s.replace("const homeIds=[...new Set(chars.map(p=>householdForResident(p).homeId))]","const homeIds=[...new Set(chars.map(p=>!saved&&p.homeId?p.homeId:householdForResident(p).homeId))]")
s=s.replace("document.getElementById('placeTitle').textContent='街'","document.getElementById('placeTitle').textContent='街・統合試験'").replace('id="placeTitle">街<','id="placeTitle">街・統合試験<')
s=s.replace('石段の上にある小さな商店','大通りの小さな商店').replace('id="openSavePanel">試験版の保存・復旧','id="openSavePanel">データの保存・復旧')
s=s.replace('class="residentTools">','class="residentTools"><a style="padding:8px;color:#556646" href="../">歩行試験に戻る</a>')
s=s.replace("if(number===5)return '夜玖の家';","").replace("番号は街の地図にも表示されます。","試験版では11戸で5つの玄関を共用しています。")
Path("dist/life").mkdir(exist_ok=True)
s=s.replace("editingHomeKey='';houseNumberView=true;\n  panelEl.classList.remove('show');updateHousePeekButton();drawWorld();","showDoors();")
s=s.replace("if(t!=='homes'){houseNumberView=false;", "if(t!=='homes'){endPeek();")
s=s.replace("houseNumberView=false;showTab('homes',true)","endPeek();showTab('homes',true);drawWorld()")
s=s.replace('class="homeCardButtons"><button class="actionBtn homeEnterButton"', '''class="homeCardButtons" style="grid-template-columns:1fr 1fr 1.2fr"><button class="actionBtn homeLocate" data-n="'+entry.number+'">玄関へ</button><button class="actionBtn homeEnterButton"''')
s=s.replace("body.querySelectorAll('.homeEnterButton')","body.querySelectorAll('.homeLocate').forEach(b=>b.onclick=()=>showDoors(Number(b.dataset.n)));\n body.querySelectorAll('.homeEnterButton')")
s=s.replace('view:{zoom,panX,panY}','view:peekCamera||{zoom,panX,panY}')
def patch(a,b):
 global s
 if s.count(a)!=1: raise ValueError(a)
 s=s.replace(a,b)
patch("diary:diary.slice(0,300)","diary:diary.slice(0,400)")
patch("return {data,raw:JSON.stringify(data),residents:", "checkPortable(data);return {data,raw:JSON.stringify(data),residents:")
patch("const previous=saveWritesBlocked?localStorage.getItem(SAVE_KEY):serializeCurrentSave();", """if(replaying||foreignSave)throw Error('busy');
 const previous=saveWritesBlocked?localStorage.getItem(SAVE_KEY):serializeCurrentSave(true);
 if(previous&&!saveWritesBlocked)checkPortable(JSON.parse(previous));""")
patch("let saveWritesBlocked=false","let foreignSave=false,saveWritesBlocked=false")
patch("if(event.key!==SAVE_KEY&&event.key!==null)return;", "if(event.key!==SAVE_KEY&&event.key!==null)return;foreignSave=true;")
patch("link.download='komichi-life-'","link.download='komichi-life-trial-'")
patch("バックアップをファイルに保存すると、別の端末でも街を引き継げます。ダウンロード後にファイルが保存されたことを確認してください。","試験版専用です。本編からは「現在の街を書き出す」で保存したJSONを選んでください。試験版のファイルは本編に戻さないでください。")
patch("candidate=checked;preview.textContent='住人 '+checked.residents+'人 ／ 住宅 '+checked.homes+'軒。この内容で現在の街を置き換えます。';","candidate=checked;preview.style.whiteSpace='pre-line';preview.textContent=importSummary(checked);")
patch("catch{if(token===selection)preview.textContent='読み込めませんでした。","catch(err){if(token===selection)preview.textContent=err.message==='missing-image'?'画像本体が含まれていません。元の街で画像を表示してから書き出してください。':'読み込めませんでした。")
patch("catch{preview.textContent='復元データを保存できませんでした。","catch(err){preview.textContent=err.message==='busy'?'別画面での変更または留守進行を検出しました。再読み込みしてください。':err.message==='missing-image'?'現在の街の画像の読み込みを待ってください。':'復元データを保存できませんでした。")
patch("if(file.size>10*1024*1024)","if(file.size>32*1024*1024)")
patch("else if(!r.avatarImage)delete r.avatarStored;","else if(r.avatarImage)delete r.avatarStored;")
patch("else if(!r.standingImage)delete r.standingStored;","else if(r.standingImage)delete r.standingStored;")
s=s.replace("komichi-skip-replay","komichi-iso-skip-replay")
patch("pageSuspended=true;lastSuspendedAt=Date.now();","if(pageSuspended&&lastSuspendedAt)return;pageSuspended=true;lastSuspendedAt=Date.now();")
patch("try{localStorage.removeItem(SAVE_BACKUP_KEY)}catch{}","if(!previousValid)throw Error('keep-only-backup');try{localStorage.removeItem(SAVE_BACKUP_KEY)}catch{}")
patch("if(r.avatarStored){delete r.avatarStored;", "if(r.avatarStored&&r.avatarImage){delete r.avatarStored;")
patch("if(r.standingStored){delete r.standingStored;", "if(r.standingStored&&r.standingImage){delete r.standingStored;")
patch("if(source!=='current')text=await rehydrateAvatarText(text);","""text=await rehydrateAvatarText(text);
  let parsed;try{parsed=JSON.parse(text)}catch{}
  if(parsed&&Array.isArray(parsed.residents||parsed.chars)){
   try{checkPortable(parsed)}catch{throw Error('画像をまだ読み込めません。元の端末で住人画像を確認してください。')}
  }""")
patch("if(!total||replaying||saveWritesBlocked)return false;", "if(!total||replaying||saveWritesBlocked||foreignSave)return false;")
patch("try{localStorage.setItem(SAVE_KEY,snapshot);","if(foreignSave){location.reload();return}try{localStorage.setItem(SAVE_KEY,snapshot);")
patch('function migrateShift(p,i){',Path('images.js').read_text()+'\nfunction migrateShift(p,i){')
patch('loadedSaveData=data;previousTownRevision','imageScope=scopeOf(data);loadedSaveData=data;previousTownRevision')
patch('const data={version:5,stampEpoch','const data={version:5,imageScope,stampEpoch')
patch("return 'room:'+homeId", "return imageScope+'room:'+homeId")
patch("return 'avatar:'+id","return imageScope+'avatar:'+id")
patch("key=prefix+p.id","key=imageScope+prefix+p.id")
s=s.replace("avatarIdbGet('standing:'+", "avatarIdbGet(imageScope+'standing:'+")
patch("checkPortable(data);return {data,","delete data.imageScope;checkPortable(data);validateImages(data);return {data,")
patch("function commitSaveImport(raw){\n const candidate=validateSaveImport(raw);","function commitSaveImport(raw,staged=false){\n const candidate=staged?{raw}:validateSaveImport(raw);")
patch("localStorage.getItem(SAVE_KEY):serializeCurrentSave(true);","localStorage.getItem(SAVE_KEY):serializeCurrentSave(!staged);")
patch("if(previous&&!saveWritesBlocked)","if(previous&&!saveWritesBlocked&&!staged)")
patch("text=await rehydrateAvatarText(text);","text=await portable(text);")
patch("apply.onclick=()=>{\n  if(!candidate||apply.disabled)return;\n  try{commitSaveImport(candidate.raw);apply.disabled=true}","apply.onclick=async()=>{\n  if(!candidate||apply.disabled)return;\n  apply.disabled=true;input.disabled=true;preview.textContent='画像を確認しています…';\n  try{await restoreImages(candidate.raw)}")
patch("catch(err){preview.textContent=err.message==='busy'?", "catch(err){input.disabled=false;preview.textContent=err.message==='decode'?'開けない画像が含まれています。現在の街は変更していません。':err.message==='busy'?")
patch("return rows.join('\\n')","rows.splice(1,0,'アイコン '+rs.filter(p=>p.avatarImage).length+'枚 ／ 立ち絵 '+rs.filter(p=>p.standingImage).length+'枚 ／ 部屋絵 '+(d.roomImages?.length||0)+'枚');return rows.join('\\n')")
patch("現在の街を書き出す</button>","現在の街を画像込みで書き出す</button>")
patch("試験版専用です。本編からは","試験版の書き出しには部屋絵も含まれます（上限32MB）。旧本編の通常JSONには部屋絵が含まれません。本編からは")
patch("r.onsuccess=()=>{synced[p.id]=p[field]}","const value=p[field];store.transaction.oncomplete=()=>{synced[p.id]=value}")
# Keep this read-only helper outside the trial's hosted files.
helpers=Path('images.js').read_text().split('async function restoreImages')[0].replace('db=imageDb()', 'db')
helpers=helpers[:helpers.index('function imageDb()')]+helpers[helpers.index('function readImages'):]
helpers+="\nfunction checkPortable"+Path('migration.js').read_text().split('function checkPortable')[1]
Path('legacy-export.html').write_text(Path('legacy-template.html').read_text().replace('// HELPERS',helpers))
patch('</head>', '<style>'+Path('mobile.css').read_text()+'</style></head>')
patch('function renderSavePanel(){',Path('storage.js').read_text()+'\nfunction renderSavePanel(){')
patch("document.getElementById('savePanelBack').onclick=renderResidentManager;", "mountStorage(body);document.getElementById('savePanelBack').onclick=renderResidentManager;")
patch("const w=screenToWorld(pt.x,pt.y);const i=chars.findIndex(p=>isOutdoorResident(p)&&Math.hypot(p.x-w.x,p.y-w.y)<48);","const i=tappedResident(pt.x,pt.y);")
patch("e.preventDefault();c.setPointerCapture(e.pointerId);","e.preventDefault();try{c.setPointerCapture(e.pointerId)}catch{}")
start=s.index('function saveRoomImage(homeId,variant,data){',s.index('async function loadRoomImages('))
s=s[:start]+s[s.index('function processRoomImage(img)',start):]
patch('if(data){saveRoomImage(homeId,input.dataset.variant,data);renderHomeSheet()}}catch{}',"""if(!data)throw Error();saveRoomImage(homeId,input.dataset.variant,data)}catch{showSaveToast('この画像を読み込めませんでした。')}""")
patch("saveRoomImage(homeId,b.dataset.variant,'');renderHomeSheet()", "saveRoomImage(homeId,b.dataset.variant,'')")
patch('function resize(){dpr=', 'function resize(){if(W&&H&&(W!==c.clientWidth||H!==c.clientHeight))clearPointerGesture();dpr=')
Path('dist/life/index.html').write_text(s)
