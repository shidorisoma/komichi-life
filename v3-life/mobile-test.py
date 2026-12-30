from pathlib import Path
src=Path('dist/life/index.html').read_text().replace('komichi-life-iso-','komichi-mobile-test-')
test=r"""
(async()=>{
 const check=(ok,label)=>{if(!ok)throw Error(label)};
 try{
  for(let i=0;i<100&&(!prepared||!AVATAR_IDB.ready);i++)await new Promise(r=>setTimeout(r,40))
  paused=true;saveGame();drawWorld();
  foreignSave=true;check(!await saveRoomImage('home','normal','test')&&!ROOM_IMAGE_DATA.home?.normal,'write blocked');foreignSave=false;
  const fake=()=> 'set-'+crypto.randomUUID()+':',stale=fake(),held=fake(),backup=fake();
  const key=s=>s+'room:home:normal';
  const protect=(k,s)=>localStorage.setItem(k,JSON.stringify({...JSON.parse(serializeCurrentSave()),imageScope:s}));
  const write=AVATAR_IDB.db.transaction('images','readwrite');
  for(const s of [stale,held,backup,''])write.objectStore('images').put('mock',key(s));
  protect(SAVE_BACKUP_KEY,backup);protect(SAVE_BEFORE_IMPORT_KEY,held);
  const scan=await imageInventory();
  check(scan.keys.includes(key(stale))&&!scan.keys.includes(key(held))&&!scan.keys.includes(key(backup))&&!scan.keys.includes(key('')),'protect');
  protect(SAVE_BACKUP_KEY,stale);
  let changed=false;try{await imageInventory(scan)}catch{changed=true}
  check(changed&&await avatarIdbGet(key(stale)),'race');
  protect(SAVE_BACKUP_KEY,backup);await imageInventory(await imageInventory());
  check(!await avatarIdbGet(key(stale))&&await avatarIdbGet(key(held))&&await avatarIdbGet(key(backup))&&await avatarIdbGet(key('')),'cleanup');
  const ptr=(type,id,x,y)=>c.dispatchEvent(new PointerEvent('pointer'+type,{pointerId:id,clientX:x,clientY:y,pointerType:'touch',bubbles:true}));
  zoom=2;let pt=screenToWorld(150,160);
  ptr('down',1,100,160);ptr('down',2,200,160);ptr('move',1,80,180);ptr('move',2,280,180);
  const dest=screenToWorld(180,180);
  check(Math.hypot(dest.x-pt.x,dest.y-pt.y)<.01&&zoom===4,'pinch');
  ptr('cancel',1,80,180);ptr('up',2,280,180);check(!activePointers.size,'cancel');
  chars.forEach((p,i)=>Object.assign(p,spot(8+i),{phaseState:'staying',action:'bench',benchSeat:{bench:0,slot:i}}));
  drawWorld();
  for(const [i,q] of renderedResidents){
   const s=Math.min(W/2000,H/2800)*zoom;
   check(tappedResident(W/2+(q.x+panX-950)*s,H/2+(q.y+panY-1350-20)*s)===i,'seat')
  }
  check(renderedResidents.size===2,'residents');
  showTab('residents',true);renderSavePanel();
  const panel=document.getElementById('panel');
  check(panel.scrollWidth<=panel.clientWidth+1,'overflow '+panel.scrollWidth+'/'+panel.clientWidth);
  parent.postMessage('PASS '+W+'×'+H+' 画像整理・控え保護・競合・ピンチ・座席タップ・保存画面',location.origin)
 }catch(e){parent.postMessage('FAIL '+e.message,location.origin)}
})();
"""
Path('dist/life/qa.html').write_text(src.replace('})();\n</script>',test+'})();\n</script>'))
Path('dist/screen.html').write_text("""<meta charset="utf-8"><p id="report">検証中</p><script>
let sizes=[[320,568],[390,844],[430,932],[844,390]],i=0;
function go(){let f=document.createElement('iframe');f.width=sizes[i][0];f.height=sizes[i][1];f.src='life/qa.html';document.body.append(f)}
onmessage=e=>{if(e.origin!==location.origin)return;report.textContent+=' ｜ '+e.data;if(++i<sizes.length){document.querySelector('iframe').remove();go()}};go()
</script>""")
