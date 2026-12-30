// Loaded after the isolated VM bootstrap by release-test.py.
b.document.body.append=noop;
const oldKey='komichi-life-save-v1',newKey='komichi-life-v3-save-v1',trial='komichi-life-iso-trial-v1';
const sample=JSON.parse(old('serializeCurrentSave(true)'));
sample.residents[0].money=8321;sample.residents[0].avatarStored=true;
sample.residents[1].standingStored=true;
const pic='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
const raw=JSON.stringify(sample);
const images=new Map([['avatar:'+sample.residents[0].id,pic],['standing:'+sample.residents[1].id,pic],['room:home:normal',pic]]);
const target=new Map();
function database(records,readOnly){
 return {close(){},transaction(name,mode){
  if(readOnly)assert.equal(mode,'readonly');
  let tx={objectStore:()=>({
   openCursor(){let all=[...records],r={};
    const next=()=>queueMicrotask(()=>{if(!all.length){tx.oncomplete();return}
     let [key,value]=all.shift();r.result={key,value,continue:next};r.onsuccess()});
    next();return r},
   put(v,k){records.set(k,v)},
   get(k){let r={result:records.get(k)};queueMicrotask(()=>r.onsuccess());return r}
  })};if(mode==='readwrite')queueMicrotask(()=>tx.oncomplete?.());return tx
 }}
}
Object.assign(b,{Blob,crypto:require('node:crypto').webcrypto,HTMLDialogElement:class{},Image:class{async decode(){}},indexedDB:{open(name){
 assert(['komichi-life-images','komichi-life-v3-images'].includes(name));
 const oldDb=name==='komichi-life-images';
 let r={result:database(oldDb?images:target,oldDb)};queueMicrotask(()=>r.onsuccess());return r
}}});
b.window.location={reload(){reloaded=true}};
let reloaded=false,opened=0;
const dlg=el('dialog');dlg.showModal=()=>opened++;dlg.close=()=>{};dlg.querySelector=el;
b.document.createElement=tag=>tag==='dialog'?dlg:el('created');
const click=id=>el('#'+id).onclick();
const wait=()=>new Promise(resolve=>setImmediate(resolve));
(async()=>{
 storage[oldKey]=raw;storage[trial]='unchanged';delete storage[newKey];
 let sim=boot(src);await wait();
 assert.equal(opened,1);assert.equal(storage[newKey],undefined);
 await click('reviewOld');assert.match(el('[role=status]').textContent,/8,321/);
 assert.equal(storage[newKey],undefined);storage[oldKey]=raw+' ';
 await click('acceptOld');assert.equal(storage[newKey],undefined);assert(!reloaded);
 storage[oldKey]=raw;await click('reviewOld');await click('acceptOld');
 assert(reloaded,el('[role=status]').textContent);
 let restored=boot(src);await wait();
 assert.equal(opened,1);assert.equal(restored('chars[0].money'),8321);
 assert.equal(restored('chars[0].avatarImage'),pic);assert.equal(restored('chars[1].standingImage'),pic);
 assert.equal(await restored("loadRoomImages('home').then(()=>ROOM_IMAGE_DATA.home.normal)"),pic);
 assert.equal(storage[oldKey],raw);assert.equal(storage[trial],'unchanged');
 delete storage[newKey];delete storage[newKey+'.backup'];storage[oldKey]='broken';storage[oldKey+'.backup']=raw;
 sim=boot(src);await wait();await click('reviewOld');assert.match(el('[role=status]').textContent,/予備/);
 await click('leaveOld');assert(storage[newKey]);assert.equal(storage[oldKey],'broken');assert.equal(storage[oldKey+'.backup'],raw);
 console.log('PASS preview, concurrent edit, migration, reload, portraits, rooms, backup, start fresh')
})().catch(e=>{console.error(e);process.exitCode=1})
