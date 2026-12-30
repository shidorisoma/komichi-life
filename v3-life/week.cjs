const fs=require('fs'),vm=require('vm'),noop=()=>{};
const src=fs.readFileSync(require('path').join(__dirname,'dist','life','index.html'),'utf8').split('<script>')[1].split('</script>')[0];new Function(src);
const ctx=new Proxy({measureText:s=>({width:s.length*7}),createPattern:()=>({setTransform:noop}),createLinearGradient:()=>({addColorStop:noop}),createRadialGradient:()=>({addColorStop:noop})},{get:(o,k)=>o[k]||noop,set:(o,k,v)=>(o[k]=v,true)});
const els=new Map();function el(id){if(!els.has(id))els.set(id,{id,clientWidth:390,clientHeight:844,style:{},classList:{toggle:noop,add:noop,remove:noop,contains:()=>false},getContext:()=>ctx,addEventListener:noop,setAttribute:noop,querySelectorAll:()=>[],querySelector:()=>el('child'),appendChild:noop,textContent:''});return els.get(id)};
const storage={};const b={console:{...console,warn:noop},Math,Date,Set,Map,WeakMap,JSON,Number,String,Object,Array,Infinity,performance:{now:()=>0},document:{getElementById:el,createElement:()=>el('created'),querySelectorAll:()=>[],querySelector:()=>el('query'),addEventListener:noop,body:el('body')},window:{addEventListener:noop},localStorage:{getItem:k=>storage[k]||null,setItem:(k,v)=>storage[k]=v},Image:class{constructor(){this.complete=false}},ResizeObserver:class{observe(){}},devicePixelRatio:1,requestAnimationFrame:noop,setInterval:noop,setTimeout:noop,clearTimeout:noop,DOMMatrix:class{scale(){return this}},alert:noop,confirm:()=>true};
const assert=require('node:assert/strict');function boot(script,iso=true){
 let v={...b,window:{...b.window}};vm.createContext(v);
 if(iso)for(let f of ['town','walk','sprites'])vm.runInContext(fs.readFileSync('dist/'+f+'.js','utf8'),v);
 vm.runInContext(script.replace(/\}\)\(\);\s*$/,'globalThis.evalGame=s=>eval(s);})();'),v);return v.evalGame}
let game=boot(src);
game("for(let i=2;i<9;i++)addResident({id:'extra'+i,name:'試験'+i,hair:'#655b4c',color:'#778768'})");
for(let day=1;day<=7;day++){
 console.log(day,game(`(()=>{
 let moves=new Set(),paused=new Map(),maxWait=0;
 for(let n=0;n<1440;n++){
  advanceOneMinute();tickLife();stepResidents(1);
  const reserved=new Set();
  for(let p of chars){
   if(!Number.isFinite(p.x+p.y+p.money))throw Error('invalid state');
   if(isOutdoorResident(p)&&isBlockedByStructure(p.x,p.y))throw Error([n,p.name,p.action,p.phaseState,...uv(p.x,p.y),...uv(p.tx,p.ty)].join(' '));
   if(p.phaseState==='moving')moves.add(p.id);
   const key=p.action==='bench'&&p.benchSeat?'b'+p.benchSeat.bench+p.benchSeat.slot:['cafe','date'].includes(p.action)?'t'+p.cafeSeat:null;
   if(key&&['moving','staying'].includes(p.phaseState)){if(reserved.has(key))throw Error('duplicate '+key);reserved.add(key)}
   maxWait=Math.max(maxWait,p.trafficWait||0)
  }
 }
 return [calendarDay,moves.size,maxWait,diary.length]
 })()`));
 storage['komichi-life-iso-trial-v1']=game('serializeCurrentSave()');game=boot(src);assert.equal(game('chars.length'),9)
}
