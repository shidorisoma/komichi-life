// Keep imported images separate from the current and previous game until commit.
let imageScope='',importBusy=false;
function scopeOf(data){
 const s=data.imageScope||'';
 if(typeof s!=='string'||(s&&!/^set-[a-z0-9-]+:$/.test(s)))throw Error('scope');
 return s
}
function photos(data){return data.residents||data.chars}
function validateImages(d){
 const rows=d.roomImages??[],seen=new Set();
 if(!Array.isArray(rows))throw Error('room-data');
 for(const row of rows){
  const {home,variant,image}=row;
  if(typeof home!=='string'||!Object.hasOwn(d.furnitureWorld?.homes||{},home)||typeof variant!=='string'||!(/^(normal|sleep|empty|combo:(awake|sleep|away)(\/(awake|sleep|away))*|hobby:[^\s]+)$/.test(variant)))throw Error('room-key');
  const key=home+':'+variant;
  if(seen.has(key))throw Error('duplicate-room');seen.add(key);
  validatePhoto(image)
 }
 for(const p of photos(d))for(const field of ['avatarImage','standingImage'])if(p[field])validatePhoto(p[field])
}
function validatePhoto(v){
 if(typeof v!=='string'||!/^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/]+=*$/.test(v))throw Error('image')
}
function imageDb(){
 if(!AVATAR_IDB.ready)throw Error('画像の保存先を開けません。再読み込みしてからお試しください。');
 return AVATAR_IDB.db
}
function readImages(db,prefix,all=false){
 return new Promise((ok,no)=>{
  const tx=db.transaction('images','readonly'),out=new Map();
  const cursor=tx.objectStore('images').openCursor();
  cursor.onsuccess=()=>{let c=cursor.result;if(!c)return;
   if(typeof c.key==='string'&&c.key.startsWith(prefix)){
    const key=c.key.slice(prefix.length);
    if(key.startsWith('room:')||(all&&/^(avatar|standing):/.test(key)))out.set(key,c.value)
   }
   c.continue()
  };
  tx.oncomplete=()=>ok(out);tx.onabort=()=>no(Error('画像の読み込みに失敗しました。'))
 })
}
async function portable(raw,db=imageDb()){
 const d=JSON.parse(raw),images=await readImages(db,scopeOf(d),true);
 delete d.imageScope;
 for(const p of photos(d)){
  for(const type of ['avatar','standing']){
   if(p[type+'Stored']&&!p[type+'Image'])p[type+'Image']=images.get(type+':'+p.id);
   if(p[type+'Image'])delete p[type+'Stored']
  }
 }
 checkPortable(d);
 d.roomImages=[];
 for(const home of Object.keys(d.furnitureWorld?.homes||{})){
  const prefix='room:'+home+':';
  for(const [k,image] of images)if(k.startsWith(prefix))d.roomImages.push({home,variant:k.slice(prefix.length),image})
 }
 validateImages(d);
 const json=JSON.stringify(d);
 if(new Blob([json]).size>32*1024*1024)throw Error('画像込みで32MBを超えています。');
 return json
}
async function restoreImages(raw){
 const d=validateSaveImport(raw).data,db=imageDb();
 if(importBusy||foreignSave||replaying)throw Error('busy');
 const scope='set-'+crypto.randomUUID()+':',items=[];
 for(const r of d.roomImages||[])items.push(['room:'+r.home+':'+r.variant,r.image]);
 delete d.roomImages;d.imageScope=scope;
 for(const p of photos(d))for(const t of ['avatar','standing']){
  const field=t+'Image';
  if(!p[field])continue;
  items.push([t+':'+p.id,p[field]]);p[field]='';p[t+'Stored']=true
 }
 importBusy=true;
 try{
  for(const [,v] of items){const img=new Image();img.src=v;try{await img.decode()}catch{throw Error('decode')}}
  await new Promise((ok,no)=>{
   const tx=db.transaction('images','readwrite'),store=tx.objectStore('images');
   tx.oncomplete=()=>ok();tx.onabort=()=>no(Error('quota'));
   try{for(const [k,v] of items)store.put(v,scope+k)}catch(err){tx.abort();no(err)}
  });
  if(foreignSave||replaying)throw Error('busy');
  commitSaveImport(JSON.stringify(d),true)
 }finally{importBusy=false}
}
