// Read legacy storage only after the user chooses to preview the old town.
const legacyKey='komichi-life-save-v1';
function hasOldTown(){
 try{return localStorage.getItem(legacyKey)!==null||localStorage.getItem(legacyKey+'.backup')!==null}catch{return false}
}
async function inspectLegacy(){
 let data,raw,source,fromBackup=false;
 for(const key of [legacyKey,legacyKey+'.backup']){
  raw=localStorage.getItem(key);if(!raw)continue;
  try{data=parseSaveData(raw);source=key;fromBackup=key!==legacyKey;break}
  catch(error){if(error.message==='unsupported-save')throw Error('この保存形式には対応していません。旧版で確認してください。')}
 }
 if(!source)throw Error('旧版の街を読み込めません。元の端末とブラウザを確認してください。');
 if(data.imageScope||data.townLayoutRevision===301)throw Error('旧版用のデータではありません。');
 const db=await openOld();
 try{
  const json=await portable(raw,db);
  if(localStorage.getItem(source)!==raw)throw Error('旧版の街が更新されました。旧版を閉じてもう一度確認してください。');
  const checked=validateSaveImport(json);
  return {checked,source,raw,fromBackup}
 }finally{db.close()}
}
function moveDialog(initial){
 const dialog=document.createElement('dialog');
 dialog.id='townMove';
 dialog.innerHTML='<small>こみちライフ　／　街の引っ越し</small><h2>旧版の街を引き継ぐ</h2><p>このブラウザにある旧版のセーブと画像を読み取ります。旧版のタブを閉じてください。元のデータは残ります。</p><p role="status" aria-live="polite"></p><button class="actionBtn" id="reviewOld">内容を確認する</button><button class="actionBtn" id="acceptOld" hidden>この内容で引き継ぐ</button><button class="actionBtn" id="leaveOld"></button>';
 document.body.append(dialog);
 const review=dialog.querySelector('#reviewOld'),accept=dialog.querySelector('#acceptOld'),leave=dialog.querySelector('#leaveOld'),note=dialog.querySelector('[role=status]');
 leave.textContent=initial?'新しい街で始める':'戻る';
 let snapshot=null,working=false;
 const busy=v=>{working=v;review.disabled=accept.disabled=leave.disabled=v};
 dialog.oncancel=e=>{if(working||initial)e.preventDefault()};
 dialog.onclose=()=>dialog.remove();
 leave.onclick=()=>{
  if(initial){awaitingChoice=false;paused=false;saveGame();updateClock()}
  dialog.close()
 };
 review.onclick=async()=>{
  busy(true);note.textContent='住人と画像を確認しています…';
  try{
   snapshot=await inspectLegacy();
   note.textContent=(snapshot.fromBackup?'旧版の予備データを使用します。\n':'')+importSummary(snapshot.checked)+'\n旧版で保存した時刻から再開します。';
   review.hidden=true;accept.hidden=false;
   accept.textContent=initial?'この内容で引き継ぐ':'今の街をこの内容に置き換える'
  }catch(e){note.textContent=/[ぁ-ん]/.test(e.message)?e.message:'画像かセーブを読み込めません。旧版から書き出したファイルも保存・復旧で使えます。'}
  finally{busy(false)}
 };
 accept.onclick=async()=>{
  if(working||!snapshot)return;
  busy(true);
  try{
   const {source,raw,checked}=snapshot;
   note.textContent='画像を確認して、新しい街に移しています…';
   await restoreImages(checked.raw,()=>{
    if(localStorage.getItem(source)!==raw)throw Error('old-changed')
   });
   window.location.reload()
  }catch(e){
   note.textContent=e.message==='old-changed'?'旧版の街が更新されたため中止しました。もう一度確認してください。':'引き継ぎを中止しました。画像・空き容量・別のタブを確認してください。元の街はそのままです。';
   snapshot=null;accept.hidden=true;review.hidden=false;busy(false)
  }
 };
 dialog.showModal()
}
