// Rebuild only routes whose destinations changed with the map.
function migrateShift(p,i){
 const start=xy(272+32*(i%10),384);
 const destination=({home:()=>homeEntrance(homes[householdForResident(p).homeId]),workExit:()=>TOWN_EXIT_WAYPOINTS[3],workEnter:()=>TOWN_EXIT_WAYPOINTS[0],work:()=>spot(locs[p.workFacilityId]??16),workInside:()=>spot(locs[p.workFacilityId]??16)})[p.action];
 if(!destination||(p.action==='home'&&!p.workHomeShift))return false;
 const to=destination();if(!to)return false;
 const moving=p.phaseState==='moving';
 const from=moving?(p.action==='workEnter'?TOWN_EXIT_WAYPOINTS[3]:start):to;
 Object.assign(p,from,{tx:to.x,ty:to.y,routePoints:moving?isoRoute(from.x,from.y,to.x,to.y):[],routeIndex:moving?1:0});
 delete p.needsPositionRepair;return true
}
function importSummary(checked){
 const d=checked.data,rs=d.residents||d.chars,clock=d.clock;
 const rows=[(d.townLayoutRevision===301?'試験版':'旧マップ')+' ／ 住人 '+rs.length+'人 ／ 住宅 '+checked.homes+'戸'];
 if(clock)rows.push((Number(clock.calendarDay||0)+1)+'日目 '+[clock.hour,clock.minute].map(n=>String(n||0).padStart(2,'0')).join(':'));
 for(const p of rs)rows.push(String(p.name||'住人').slice(0,32)+'　'+(Number.isFinite(p.money)?p.money.toLocaleString('ja-JP')+'円':'所持金未設定'));
 rows.push('関係 '+Object.keys(d.relationships||{}).length+'組 ／ ログ '+(d.diary?.length||0)+'件 ／ 思い出 '+(d.memories?.length||0)+'件');
 if(d.townLayoutRevision!==301)rows.push('屋外の座標は新しい街に合わせます。散歩や着席は再開時に選び直します。');
 rows.push('復元すると試験版の街を置き換えます。旧版のファイルには部屋絵が含まれない場合があります。');
 return rows.join('\n')
}
function checkPortable(data){
 if((data.residents||data.chars).some(r=>(r.avatarStored&&!r.avatarImage)||(r.standingStored&&!r.standingImage)))throw Error('missing-image')
}
