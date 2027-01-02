// Test the resident editor's real handlers, not just the data model.
// Browser/Canvas primitives are isolated test doubles; exact alpha preservation
// is also checked with real synthetic PNGs in a native Canvas review.
const fs=require('fs'),vm=require('vm'),assert=require('assert').strict,noop=()=>{};
const src=['assets/v3/town.js','assets/v3/walk.js'].map(f=>fs.readFileSync(require('path').join(__dirname,'..',f),'utf8').replace('const catalog=','var catalog=')).join('\n')+'\n'+fs.readFileSync(require('path').join(__dirname,'..','index.html'),'utf8').split('<script>')[1].split('</script>')[0];
new Function(src);
let lastCanvas;
function canvas(){
 const cv={clears:0,writes:0,width:300,height:150,source:'fixture',toDataURL:()=> 'data:image/png;base64,'+Buffer.from(cv.source).toString('base64')};
 const g=new Proxy({
  measureText:s=>({width:s.length*7}),createPattern:()=>({setTransform:noop}),createLinearGradient:()=>({addColorStop:noop}),createRadialGradient:()=>({addColorStop:noop}),
  drawImage:(img)=>{cv.source=img.source||img.src||'fixture'},clearRect:()=>{cv.clears++},putImageData:()=>{cv.writes++},
  getImageData:(x,y,w,h)=>{const data=new Uint8ClampedArray(w*h*4);for(let r=0;r<4;r++)for(let c=0;c<4;c++){if(cv.source.includes('blank')&&r===3&&c===3)continue;const u=Math.floor((c+.5)*w/4),v=Math.floor((r+.5)*h/4);data[(v*w+u)*4+3]=255}return {data}}
 },{get:(o,k)=>o[k]||noop,set:(o,k,v)=>(o[k]=v,true)});
 cv.getContext=()=>g;lastCanvas=cv;return cv
}
const els=new Map();
function el(id){
 if(!els.has(id)){
  const e={...canvas(),id,clientWidth:390,clientHeight:844,style:{},value:'',checked:false,files:[],hidden:false,disabled:false,innerHTML:'',textContent:'',
   classList:{toggle:noop,add:noop,remove:noop,contains:()=>false},addEventListener:noop,setAttribute:noop,querySelectorAll:()=>[],querySelector:()=>el('child'),appendChild:noop};
  e.elements=new Proxy({}, {get:(o,k)=>el(id+':'+String(k))});els.set(id,e);
 }return els.get(id)
}
class FakeImg{
 constructor(){this.complete=false}
 set src(value){this._src=value;const match=/(\d+)x(\d+)/.exec(value);this.naturalWidth=match?+match[1]:640;this.naturalHeight=match?+match[2]:640;this.complete=true;if(String(value).startsWith('data:test')||String(value).startsWith('data:image/png;base64,'))queueMicrotask(()=>this.onload?.())}
 get src(){return this._src}
}
class Reader{readAsDataURL(file){setTimeout(()=>{this.result=file.url;this.onload?.()},5)}}
const storage={};const fieldValues={};
const b={console,Math,Date,Set,Map,WeakMap,JSON,Number,String,Object,Array,Promise,Infinity,performance:{now:()=>0},document:{getElementById:el,createElement:t=>t==='canvas'?canvas():el('created'),querySelectorAll:()=>[],querySelector:()=>el('query'),addEventListener:noop,body:el('body')},window:{addEventListener:noop},localStorage:{getItem:k=>storage[k]||null,setItem:(k,v)=>storage[k]=String(v),removeItem:k=>delete storage[k]},Image:FakeImg,FileReader:Reader,FormData:class{get(k){return fieldValues[k]??null}getAll(){return []}},ResizeObserver:class{observe(){}},devicePixelRatio:1,requestAnimationFrame:noop,setInterval:noop,setTimeout:noop,clearTimeout:noop,DOMMatrix:class{scale(){return this}},alert:noop,confirm:()=>true};
function load(){
 vm.createContext(b);
 const exported='globalThis.qa={chars,renderResidentManager,homeCardEntries,homeEntrance,housingPreference,homes,householdForResident,relationshipFor,saveGame,avatarFrameFor,residentSpriteScale,residentHeightCm,residentHeightGuide,processAvatarImage,edit:id=>{editingResidentId=id;residentPageId=id;renderResidentManager()},getEditing:()=>editingResidentId,getViewing:()=>residentPageId};})();';
 vm.runInContext(src.replace(/\}\)\(\);\s*$/,exported),b);return b.qa
}
const key='komichi-life-v3-save-v1';
(async()=>{
 let q=load();
 assert.equal(q.residentHeightCm(q.chars[0]),195);assert.equal(q.residentHeightCm(q.chars[1]),162);
 assert(q.residentHeightGuide(195).includes('個別'));
 const transparent=new FakeImg();transparent.src='data:test640x640transparent';
 q.processAvatarImage(transparent,'sheet');
 assert.equal(lastCanvas.clears,0,'authored transparent sheet was edge-cropped');assert.equal(lastCanvas.writes,0,'authored transparent sheet pixels were rewritten');
 const initial=q.chars.length;q.renderResidentManager();el('addResidentBtn').onclick();
 assert.equal(q.chars.length,initial+1);assert.equal(q.getEditing(),q.chars.at(-1).id,'add should open editor');
 const small=q.chars.at(-1),id=small.id,home=q.householdForResident(small).homeId,other=q.chars[0].id;
 assert(el('panelBody').innerHTML.includes('avatarFrames'));
 q.edit(id);el('avatarFileInput').files=[{url:'data:test640x640small'}];
 const read=el('avatarFileInput').onchange();
 assert.equal(el('residentSaveBtn').disabled,true,'save enabled while loading');
 Object.assign(fieldValues,{name:'低身長テスト',heightCm:'149',detail:'小柄な住人'});
 el('residentForm').onsubmit({preventDefault:noop});
 assert.notEqual(small.name,'低身長テスト','pending reading allowed submit');
 await read;assert.equal(el('residentSaveBtn').disabled,false);
 assert.equal(el('avatarGridMode').value,'authored');
 assert.equal(el('avatarFrames').hidden,false,'walk preview missing');
 el('residentForm').onsubmit({preventDefault:noop});
 assert.equal(small.heightCm,149);assert.equal(small.name,'低身長テスト');assert.equal(small.avatarGridMode,'authored');
 assert(small.avatarImage.includes('data:image/png;base64,'));
 assert.equal(q.residentSpriteScale({...small,scale:1.2},{image:{}}),1,'authored sheet double-scaled');
 assert.equal(q.residentSpriteScale({...small,avatarGridMode:'legacy',scale:1.2},{image:{}}),1.2,'legacy display changed');
 const oldImage=small.avatarImage;
 q.edit(id);el('avatarFileInput').files=[{url:'data:test642x640bad'}];await el('avatarFileInput').onchange();
 assert(el('avatarImportStatus').textContent.includes('4×4'),'invalid grid not reported');
 el('avatarFileInput').files=[{url:'data:test640x640blank'}];await el('avatarFileInput').onchange();
 assert(el('avatarImportStatus').textContent.includes('16コマ'),'missing transparent cell not reported');
 el('residentForm').onsubmit({preventDefault:noop});
 assert.equal(small.avatarImage,oldImage,'rejected import replaced the original');
 q.edit(id);el('avatarFileInput').files=[{url:'data:test800x800tall'}];await el('avatarFileInput').onchange();
 el('iconFileInput').files=[{url:'data:test500x700icon'}];el('standingFileInput').files=[{url:'data:test500x700standing'}];
 await Promise.all([el('iconFileInput').onchange(),el('standingFileInput').onchange()]);
 assert(!el('residentSaveBtn').disabled,'save did not resume after simultaneous image loads');
 fieldValues.heightCm='185';fieldValues.name='長身テスト';el('residentForm').onsubmit({preventDefault:noop});
 assert.notEqual(small.avatarImage,oldImage);
 assert.equal(q.householdForResident(small).homeId,home,'changing art changed home');
 assert(q.relationshipFor(small,q.chars.find(p=>p.id===other)));
 const saved=JSON.parse(storage[key]).residents.find(p=>p.id===id);assert.equal(saved.heightCm,185);
 const finalImage=saved.avatarImage;
 assert(saved.icon&&saved.standingImage);assert.notEqual(saved.icon,saved.standingImage);
 q=load();const restored=q.chars.find(p=>p.id===id);
 assert(restored);assert.equal(restored.heightCm,185);assert.equal(restored.avatarImage,finalImage);assert.equal(restored.avatarGridMode,'authored');assert.equal(restored.icon,saved.icon);assert.equal(restored.standingImage,saved.standingImage);assert.equal(q.householdForResident(restored).homeId,home);
 q.edit(id);el('avatarFileInput').files=[{url:'data:test640x640raced'}];
 const stale=el('avatarFileInput').onchange();el('avatarClearBtn').onclick();await stale;
 el('residentForm').onsubmit({preventDefault:noop});
 assert.equal(restored.avatarImage,'','stale upload overrode clear');assert(!restored.avatarStored);
 // The real profile form commits the newly selected housing preference
 // and routes to the requested vacant residence rather than teleporting.
 q.edit(id);
 assert(el('panelBody').innerHTML.includes('name="housingPreference"'));
 const vacant=q.homeCardEntries().find(e=>e.plot&&!e.members.length);
 assert(vacant);
 const before={x:restored.x,y:restored.y};
 Object.assign(restored,{action:'idle',phaseState:'idle',workHomeShift:false});
 fieldValues.homePlot='plot:'+vacant.plot.id;fieldValues.housingPreference='near-work';
 el('residentForm').onsubmit({preventDefault:noop});
 assert.equal(q.housingPreference(restored),'near-work');
 assert.notEqual(q.householdForResident(restored).homeId,home);
 assert.equal(q.homes[q.householdForResident(restored).homeId].mapPlotId,vacant.plot.id);
 assert.equal(restored.phaseState,'moving');assert.equal(restored.x,before.x);assert.equal(restored.y,before.y);
 assert.equal(JSON.parse(storage[key]).residents.find(p=>p.id===id).housingPreference,'near-work');
 console.log('PASS resident edit housing choice and actual saved permission');
 console.log('PASS add/edit, height, pending image, 4×4 validation, previews, legacy scale, replace, save/reload, clear race');
})().catch(e=>{console.error(e);process.exit(1)});
