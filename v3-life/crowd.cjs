const fs=require('fs'),vm=require('vm'),noop=()=>{};
const src=fs.readFileSync(require('path').join(__dirname,'dist','life','index.html'),'utf8').split('<script>')[1].split('</script>')[0];new Function(src);
const ctx=new Proxy({measureText:s=>({width:s.length*7}),createPattern:()=>({setTransform:noop}),createLinearGradient:()=>({addColorStop:noop}),createRadialGradient:()=>({addColorStop:noop})},{get:(o,k)=>o[k]||noop,set:(o,k,v)=>(o[k]=v,true)});
const els=new Map();function el(id){if(!els.has(id))els.set(id,{id,clientWidth:390,clientHeight:844,style:{},classList:{toggle:noop,add:noop,remove:noop,contains:()=>false},getContext:()=>ctx,addEventListener:noop,setAttribute:noop,querySelectorAll:()=>[],querySelector:()=>el('child'),appendChild:noop,textContent:''});return els.get(id)};
const storage={};const b={console:{...console,warn:noop},Math,Date,Set,Map,WeakMap,JSON,Number,String,Object,Array,Infinity,performance:{now:()=>0},document:{getElementById:el,createElement:()=>el('created'),querySelectorAll:()=>[],querySelector:()=>el('query'),addEventListener:noop,body:el('body')},window:{addEventListener:noop},localStorage:{getItem:k=>storage[k]||null,setItem:(k,v)=>storage[k]=v},Image:class{constructor(){this.complete=false}},ResizeObserver:class{observe(){}},devicePixelRatio:1,requestAnimationFrame:noop,setInterval:noop,setTimeout:noop,clearTimeout:noop,DOMMatrix:class{scale(){return this}},alert:noop,confirm:()=>true};
const assert=require('node:assert/strict');function boot(script,iso=true){
 let v={...b,window:{...b.window}};vm.createContext(v);
 if(iso)for(let f of ['town','walk','sprites'])vm.runInContext(fs.readFileSync('dist/'+f+'.js','utf8'),v);
 vm.runInContext(script.replace(/\}\)\(\);\s*$/,'globalThis.evalGame=s=>eval(s);})();'),v);return v.evalGame}
const sim=boot(src);
console.log(sim(`(()=>{
let total=0;
for(let a of iso.places)for(let b of iso.places)if(a!==b){
let f=nodeXY(a.i);
for(let t of lanePath(a.i,b.i)){
let n=Math.ceil(Math.hypot(t.x-f.x,t.y-f.y)*3);
for(let i=0;i<=n;i++){
let pos=uv(f.x+(t.x-f.x)*i/n,f.y+(t.y-f.y)*i/n);
if(!iso.pass(...pos))throw Error('bank '+pos+' '+a.name+b.name)
}f=t
}total++}
return total})()`));
console.log(sim(`(()=>{
for(let [a,b] of [[[272,452],[272,540]],[[484,688],[572,688]]]){
chars.forEach((p,i)=>{
let s=xy(...(i?b:a)),t=xy(...(i?a:b));
Object.assign(p,s,{phaseState:'moving',action:'walk',tx:t.x,ty:t.y,routePoints:isoRoute(s.x,s.y,t.x,t.y),routeIndex:1,stay:300})
});
let min=Infinity;
for(let n=0;n<300;n++){stepResidents(1/60);min=Math.min(min,Math.hypot(chars[0].x-chars[1].x,chars[0].y-chars[1].y))}
if(min<12||chars.some(p=>p.phaseState!=='staying'))throw Error('bridge '+a+' '+min)
}
while(chars.length<9)chars.push({...JSON.parse(JSON.stringify(chars[0])),id:'test'+chars.length,name:'test'+chars.length});
chars.forEach((p,i)=>Object.assign(p,xy(272+32*i,384),{phaseState:'idle',action:'idle'}));
for(let i=0;i<6;i++)if(!startBenchVisit(chars[i],i,'休憩',500,'test'))throw Error('bench '+i)
if(startBenchVisit(chars[8],8,'休憩',500,'test'))throw Error('full bench');
for(let i=6;i<9;i++){let ok=setAction(chars[i],i,'cafe',0,0,'歩行','休憩','sit',500);if(Boolean(ok)!==(i<8))throw Error('cafe '+i)}
let keys=chars.slice(0,8).map(p=>p.action+':'+JSON.stringify(p.benchSeat??p.cafeSeat));
if(new Set(keys).size!==8)throw Error(keys)
Object.assign(chars[8],{action:'home',phaseState:'staying',stay:500});
for(let n=0;n<3600;n++)stepResidents(1/60)
if(chars.some(p=>p.phaseState!=='staying'))throw Error('timeout')
setAction(chars[0],0,'home',0,0,'帰宅','家','sit',500);
if(!startBenchVisit(chars[8],8,'休憩',500,'test'))throw Error('release')
return keys})()`));
storage['komichi-life-iso-trial-v1']=sim('serializeCurrentSave()');
const restored=boot(src);
console.log(restored('chars.map(p=>[p.action,p.phaseState,p.benchSeat,p.cafeSeat])'));
assert.equal(restored('availableBenchSeats(-1).length'),0);
assert.equal(restored('cafeOccupancy(null)'),2);
assert.equal(restored('chars[8].phaseState'),'moving');
assert.equal(restored("setAction(chars[6],6,'home',0,0,'帰宅','家','sit',500);setAction(chars[0],0,'cafe',0,0,'歩行','休憩','sit',500);chars[0].cafeSeat"),0);
console.log('9 residents, seat release and reload OK');
