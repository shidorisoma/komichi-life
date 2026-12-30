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
function send(p,s,t,kind='walk'){
 Object.assign(p,s,{phaseState:'moving',action:kind,tx:t.x,ty:t.y,routePoints:isoRoute(s.x,s.y,t.x,t.y),routeIndex:1,stay:999,trafficWait:0})
}
let result=[];
for(const dt of [1/60,.08,1]){
 for(let k=0;k<2;k++){
 let r=[[xy(208,384),xy(336,384)],[xy(272,320),xy(272,448)]];
 chars.forEach((p,i)=>send(p,...r[i^k]));
 let min=Infinity;
 for(let n=0;n<6/dt;n++){stepResidents(dt);min=Math.min(min,Math.hypot(chars[0].x-chars[1].x,chars[0].y-chars[1].y))}
 result.push(min);
 if(dt<1&&min<28)throw Error("crossing gap "+min);
 if(chars.some(p=>p.phaseState!=='staying'))throw Error('stuck crossing');
 }
}
while(chars.length<6)chars.push({...chars[0],id:'q'+chars.length});
for(let j=0;j<8;j++){
 chars.forEach((p,i)=>send(p,spot(j),spot(16+i)));
 let departed=new Set();
 for(let n=0;n<1100;n++){
 stepResidents(.08);
 let here=chars.filter(p=>Math.hypot(p.x-spot(j).x,p.y-spot(j).y)<12&&!insideQueue.has(p));
 if(here.length>1)throw Error('overlap '+j);
 chars.forEach(p=>{if(!insideQueue.has(p))departed.add(p)});
 }
 if(departed.size!==6||chars.some(p=>p.phaseState!=='staying'))throw Error('blocked '+j)
}
return result})()`))
assert.equal(sim(`(()=>{
 const before=[panX,panY,zoom].join();
 for(let w of [320,375,390,430,768]){
  W=w;H=812;showDoors();
  for(let i=0;i<5;i++){
   const p=spot(i),screenX=W/2+(p.x+panX-950)*Math.min(W/2000,H/2800)*zoom;
   if(screenX<38||screenX>W-38)return false
  }
  for(let n=1;n<=11;n++){
   showDoors(n);
   if(spot((n-1)%5).x+panX!==950)return false
  }
  endPeek();if([panX,panY,zoom].join()!==before)return false
 }
 return true
})()`),true)
