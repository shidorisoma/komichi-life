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
let raw=old("chars[0].money=12345;chars[1].profile.detail='test';serializeCurrentSave()");
storage['komichi-life-iso-trial-v1']=raw;
let e=boot(src);console.log(e('chars.map(p=>[p.name,p.money,p.homeId,p.x,p.y,p.phaseState])'));assert.equal(e('chars[0].money'),12345);assert.equal(e('chars[1].profile.detail'),'test');
console.log(e('Object.keys(homes)'));e('drawWorld()');
e('globalThis.counts={};globalThis.bad=[]');e(`for(let n=0;n<86400;n++){stepResidents(1/60);if(n%60===0){advanceOneMinute();tickLife()}for(let p of chars){counts[p.action]=(counts[p.action]||0)+1;if(isOutdoorResident(p)&&isBlockedByStructure(p.x,p.y)&&bad.length<10)bad.push([n,p.action,...uv(p.x,p.y).map(x=>+x.toFixed(2)),p.routeIndex,...uv(p.tx,p.ty)])}}`);console.log(e('[counts,bad,chars.map(p=>[p.name,p.activity,p.money]),diary.length]'));
assert.equal(e('bad.length'),0);
let data=e('serializeCurrentSave()');storage['komichi-life-iso-trial-v1']=data;let e2=boot(src);assert.equal(e2('chars[0].money'),e('chars[0].money'));assert.equal(e2('diary.length'),e('diary.length'));assert.equal(e2('JSON.stringify(furniture)'),e('JSON.stringify(furniture)'));
delete storage['komichi-life-iso-trial-v1'];delete storage['komichi-life-iso-trial-v1.backup'];let fresh=boot(src);console.log(fresh('chars.map(p=>[p.homeId,p.name])'));fresh("chars.forEach((p,i)=>setAction(p,i,'home',0,0,'帰宅中','自宅','sit',100));for(let n=0;n<800;n++)stepResidents(.05)");console.log(fresh("residentsInsideHome('home').map(p=>p.name)"));assert.equal(fresh("residentsInsideHome('home').length"),2);
fresh("enterHomeFromList(homes.home);drawWorld()");console.log('Home, migration and reload OK')
