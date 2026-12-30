const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=fs.readFileSync('legacy-export.html','utf8').split('<script>')[1].split('</script>')[0];
const image='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
const raw=JSON.stringify({version:5,furnitureWorld:{homes:{home:{}}},residents:[{id:'a',avatarStored:true,standingStored:true}]});
const records=new Map([['avatar:a',image],['standing:a',image],['room:home:normal',image],['room:home:combo:awake/away',image],['room:unused:sleep',image]]);
const db={close(){},transaction(name,mode){
 assert.equal(name,'images');assert.equal(mode,'readonly');
 const tx={objectStore(){return {openCursor(){
 const all=[...records],r={};
 function next(){queueMicrotask(()=>{if(!all.length){tx.oncomplete();return}
 const [key,value]=all.shift();r.result={key,value,continue:next};r.onsuccess()})}
 next();return r
 }}}};return tx
}};
const ui={'#prepare':{},'#file':{},'#summary':{}};let result;
vm.runInNewContext(src,{Blob,URL:{createObjectURL(blob){result=blob;return 'blob:test'},revokeObjectURL(){}},document:{querySelector:s=>ui[s]},localStorage:{getItem(k){assert.equal(k,'komichi-life-save-v1');return raw}},indexedDB:{open(k){assert.equal(k,'komichi-life-images');let r={result:db};queueMicrotask(()=>r.onsuccess());return r}}});
(async()=>{
 await ui['#prepare'].onclick();
 assert.equal(ui['#file'].hidden,false);
 const data=JSON.parse(await result.text());assert.equal(data.roomImages.length,2);
 assert.equal(data.residents[0].avatarImage,image);assert.equal(data.residents[0].standingImage,image);
 records.delete('standing:a');await ui['#prepare'].onclick();assert.equal(ui['#file'].hidden,true);
 console.log('Legacy export: read-only, 2 portraits, 2 rooms, missing image protected')
})().catch(e=>{console.error(e);process.exitCode=1})
