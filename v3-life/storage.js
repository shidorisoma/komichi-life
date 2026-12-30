// Only imported trial generations are candidates. Never touch the original, unprefixed keys.
const sizeText=n=>n<1024?n+' B':n<1048576?(n/1024).toFixed(1)+' KiB':(n/1048576).toFixed(2)+' MiB';
function protectedSets(){
 const keep=new Set(['',imageScope]);
 if(importBusy||foreignSave||replaying||saveWritesBlocked||!saveReady)throw Error('busy');
 for(const key of [SAVE_KEY,SAVE_BACKUP_KEY,SAVE_BEFORE_IMPORT_KEY]){
  const raw=localStorage.getItem(key);
  if(raw)keep.add(scopeOf(parseSaveData(raw)));
  else if(key===SAVE_KEY)throw Error('missing save')
 }
 return keep
}
function imageInventory(remove=null){
 const keep=protectedSets(),db=imageDb();
 return new Promise((resolve,reject)=>{
  const tx=db.transaction('images',remove?'readwrite':'readonly'),store=tx.objectStore('images');
  const rows=[],stat={bytes:0,count:0,spare:0,keys:[]};
  tx.onabort=()=>reject(Error('storage'));
  tx.oncomplete=()=>resolve(stat);
  const cursor=store.openCursor();
  cursor.onsuccess=()=>{
   const cur=cursor.result;
   try{
    if(cur){
     const key=cur.key,match=typeof key==='string'&&key.match(/^(set-[a-f0-9-]{36}:)(?:avatar|standing|room):/);
     if(typeof cur.value==='string'){
      const bytes=new Blob([cur.value]).size;
      stat.bytes+=bytes;stat.count++;
      if(match&&!keep.has(match[1]))rows.push({key,scope:match[1],bytes})
     }
     cur.continue();return
    }
    const active=protectedSets();
    for(const r of rows){
     if(active.has(r.scope))continue;
     stat.keys.push(r.key);stat.spare+=r.bytes
    }
    if(remove){
     if(stat.spare!==remove.spare||JSON.stringify(stat.keys)!==JSON.stringify(remove.keys))throw Error('changed');
     for(const key of stat.keys)store.delete(key)
    }
   }catch{tx.abort()}
  }
 })
}
function mountStorage(body){
 const card=document.createElement('section');
 card.className='imageStorage';
 card.innerHTML='<strong>端末内の試験版画像</strong><p role="status">確認中…</p><button class="actionBtn" disabled>未使用の画像を整理</button>';
 const message=card.querySelector('p'),button=card.querySelector('button');
 body.appendChild(card);
 async function refresh(prefix=''){
  button.disabled=true;
  try{
   const data=await imageInventory();
   message.textContent=prefix+'全体 '+data.count+'枚（'+sizeText(data.bytes)+'） ／ 未使用 '+data.keys.length+'枚（'+sizeText(data.spare)+'）。画像データの概算です。現在の街・予備・復元前の控えは残ります。';
   button.disabled=!data.keys.length;
   button.onclick=async()=>{
    if(!confirm('どのセーブからも使われていない過去の復元画像を'+data.keys.length+'枚削除します。元に戻せません。続けますか？'))return;
    button.disabled=true;
    try{await imageInventory(data);await refresh('整理しました。')}
    catch{await refresh('保存状況が変わったため整理を中止しました。')}
   }
  }catch{message.textContent='保存データを確認できないため、画像の整理を停止しています。'}
 }
 refresh()
}
async function saveRoomImage(homeId,variant,data){
 try{
  if(foreignSave||saveWritesBlocked||importBusy)throw Error('busy');
  await new Promise((resolve,reject)=>{
   const tx=imageDb().transaction('images','readwrite'),s=tx.objectStore('images');
   tx.oncomplete=resolve;tx.onabort=()=>reject(Error('storage'));
   if(data)s.put(data,roomImageKey(homeId,variant));else s.delete(roomImageKey(homeId,variant))
  });
  const room=ROOM_IMAGE_DATA[homeId]??={};
  if(data)room[variant]=data;else delete room[variant];
  if(interiorHomeId===homeId&&tab==='home')renderHomeSheet();
  return true
 }catch{
  showSaveToast('部屋絵を変更できませんでした。保存状態と空き容量を確認してください。');
  return false
 }
}
