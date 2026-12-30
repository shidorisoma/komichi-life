const fs=require('fs'),vm=require('vm'),noop=()=>{};
const src=fs.readFileSync(require('path').join(__dirname,'dist','life','index.html'),'utf8').split('<script>')[1].split('</script>')[0];new Function(src);
const ctx=new Proxy({measureText:s=>({width:s.length*7}),createPattern:()=>({setTransform:noop}),createLinearGradient:()=>({addColorStop:noop}),createRadialGradient:()=>({addColorStop:noop})},{get:(o,k)=>o[k]||noop,set:(o,k,v)=>(o[k]=v,true)});
const els=new Map();function el(id){if(!els.has(id))els.set(id,{id,clientWidth:390,clientHeight:844,style:{},classList:{toggle:noop,add:noop,remove:noop,contains:()=>false},getContext:()=>ctx,addEventListener:noop,setAttribute:noop,querySelectorAll:()=>[],querySelector:()=>el('child'),appendChild:noop,textContent:''});return els.get(id)};
const storage={};const b={console:{...console,warn:noop},Math,Date,Set,Map,WeakMap,JSON,Number,String,Object,Array,Infinity,performance:{now:()=>0},document:{getElementById:el,createElement:()=>el('created'),querySelectorAll:()=>[],querySelector:()=>el('query'),addEventListener:noop,body:el('body')},window:{addEventListener:noop},localStorage:{getItem:k=>storage[k]||null,setItem:(k,v)=>storage[k]=v},Image:class{constructor(){this.complete=false}},ResizeObserver:class{observe(){}},devicePixelRatio:1,requestAnimationFrame:noop,setInterval:noop,setTimeout:noop,clearTimeout:noop,DOMMatrix:class{scale(){return this}},alert:noop,confirm:()=>true};
const assert=require('node:assert/strict');function boot(script,iso=true){
 let v={...b,window:{...b.window}};vm.createContext(v);
 if(iso)for(let f of ['town','walk','sprites'])vm.runInContext(fs.readFileSync('dist/'+f+'.js','utf8'),v);
 vm.runInContext(script.replace(/\}\)\(\);\s*$/,'globalThis.evalGame=s=>eval(s);})();'),v);return v.evalGame}
let old=boot(fs.readFileSync('baseline/index.html','utf8').split('<script>')[1].split('</script>')[0],false);
const key='komichi-life-iso-trial-v1',main='komichi-life-save-v1';
const original=old(`chars[0].money=8321;chars[0].moneyHistory=[];chars[1].profile.detail='テスト';restoreRelationships(null,bond);relationships['nagisumi-yaku'].trust=83;
chars[0].avatarImage='data:image/png;base64,ABC';chars[0].standingImage='data:image/png;base64,DEF';
Object.assign(chars[0],{action:'workInside',phaseState:'staying',workFacilityId:'shop',pendingWorkPay:{amount:123,description:'テスト'},stay:3});
addDiary('移行テスト');serializeCurrentSave(true)`);
storage[main]=original;
let f=boot(src);const before=f("serializeCurrentSave(true)");
f(`commitSaveImport(${JSON.stringify(original)})`);
assert.deepEqual(JSON.parse(storage[key+'.before-import']).residents,JSON.parse(before).residents);
let game=boot(src);
assert.equal(game('chars[0].action'),'workInside');
assert.equal(game('chars[0].money'),8321);
assert.equal(game('chars[1].profile.detail'),'テスト');
assert.equal(game("relationships['nagisumi-yaku'].trust"),83);
assert.equal(game("diary.some(d=>d.text.includes('移行テスト'))"),true);
assert.equal(game("chars[0].avatarImage"),'data:image/png;base64,ABC');
assert.equal(game('chars[0].standingImage'),'data:image/png;base64,DEF');
game('stepResidents(3.1);saveGame()');const ledger=game('chars[0].moneyHistory');assert.equal(ledger.filter(x=>x.type==='income'&&x.amount===123&&x.description==='テスト').length,1);const balance=8321+ledger.reduce((a,x)=>a+(x.type==='income'?x.amount:-x.amount),0);assert.equal(game('chars[0].money'),balance);
game=boot(src);assert.equal(game('chars[0].money'),balance);
assert.equal(game('chars[0].pendingWorkPay'),null);
let current=storage[key];
assert.throws(()=>game("commitSaveImport('bad')"));
assert.throws(()=>game("commitSaveImport(JSON.stringify({version:5,residents:[{id:'a',avatarStored:true}]}))"));
assert.equal(storage[key],current);
const write=b.localStorage.setItem;
b.localStorage.setItem=()=>{throw Error('quota')};
assert.throws(()=>game('commitSaveImport(serializeCurrentSave())'));
assert.equal(storage[key],current);b.localStorage.setItem=write;
game("foreignSave=true");assert.throws(()=>game('commitSaveImport(serializeCurrentSave())'));
storage[key+'.backup']=current;storage[key]='bad';game=boot(src);assert.equal(game('chars[0].money'),balance);
for(const raw of ['bad','{"version":6}']){
 storage[key]=raw;storage[key+'.backup']=raw==='bad'?'broken':current;
 game=boot(src);assert.equal(game('saveWritesBlocked'),true);assert.equal(game('saveGame()'),false);assert.equal(storage[key],raw)
}
assert.equal(storage[main],original);
console.log("Transfer, single payroll, images, profile, relationship, log, quota, conflict, backup, future version OK")
storage[key]='broken';storage[key+'.backup']=current;
b.localStorage.removeItem=k=>delete storage[k];b.localStorage.setItem=()=>{throw Error('full')};game=boot(src);
assert.equal(game('saveGame()'),false);assert.equal(storage[key+'.backup'],current);b.localStorage.setItem=write;
storage[key]=current;
let timers=[];b.setTimeout=(fn,ms)=>{if(ms===0)timers.push(fn)};
game=boot(src);game("paused=false");let stamp='calendarDay*1440+hour*60+minute',start=game(stamp);
assert.equal(game("maybeStartOfflineReplay(21600)"),true);
while(timers.length)timers.shift()();
assert.equal(game(stamp)-start,1440);assert.equal(game('replaying'),false);
game("paused=true");assert.equal(game("maybeStartOfflineReplay(21600)"),false);
assert.equal(storage[main],original);
console.log('Sole backup preserved. 6h offline replay = 1440 game minutes, pause respected.')
