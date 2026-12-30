// Extra waypoints are in ground coordinates. Never cut a corner across a bank.
function lanePath(start,end){
 const out=[],raw=iso.path(start,end);
 let [a,b]=iso.point(start);
 for(const [u,v] of raw){
  let len=Math.abs(u-a)+Math.abs(v-b),dx=Math.sign(u-a),dy=Math.sign(v-b);
  if(len>=28){
   const offset=dy&&Math.abs(a-272)<=7&&Math.min(b,v)<512&&Math.max(b,v)>=480?
    6+dy*(a-272):dx&&Math.abs(b-688)<=7&&Math.min(a,u)<544&&Math.max(a,u)>=512?
    6-dx*(b-688):6;
   for(let w=offset;w>0;w-=2){
    let ok=true;
    for(let j=0;j<=len&&ok;j++){
     let d=w*Math.min(1,j/10,(len-j)/10);
     ok=iso.pass(a+dx*j-dy*d,b+dy*j+dx*d);
    }
    if(ok){out.push(xy(a+10*dx-dy*w,b+10*dy+dx*w),xy(u-10*dx-dy*w,v-10*dy+dx*w));break}
   }
  }
  out.push(xy(u,v));a=u;b=v;
 }
 return out
}
const gates=Array.from({length:8},(_,i)=>spot(i)),insideQueue=new WeakSet();
function stepResidents(dt){
 // The offline clock sends whole seconds. Use the same motion limit as a live frame.
 while(dt>1e-8){const h=Math.min(dt,.08);trafficStep(h);dt-=h}
}
function trafficStep(dt){
 const motion=chars.map(p=>{
  insideQueue.delete(p);
  if(p.phaseState!=='moving')return null;
  let t={x:p.tx,y:p.ty};
  for(let j=p.routeIndex||1;j<(p.routePoints?.length||0);j++){
   let q=p.routePoints[j];if(Math.hypot(q.x-p.x,q.y-p.y)>2){t=q;break}
  }
  const x=t.x-p.x,y=t.y-p.y,l=Math.hypot(x,y);
  if(!l)return null;
  const door=gates.find(g=>Math.hypot(g.x-p.x,g.y-p.y)<.1&&Math.hypot(g.x-p.tx,g.y-p.ty)>3);
  return {x:x/l,y:y/l,px:p.x,py:p.y,door,rate:1}
 });
 for(let i=0;i<motion.length;i++){
  const m=motion[i];if(!m)continue;
  for(let j=i+1;j<motion.length;j++){
   const q=motion[j];if(!q)continue;
   const x=q.px-m.px,y=q.py-m.py,d=Math.hypot(x,y);
   if(d>95)continue;
   if(d<29&&(m.door||q.door)){
    const waiting=m.door&&!q.door?m:q;
    waiting.rate=0;continue
   }
   const dot=q.x*m.x+q.y*m.y;
   if(dot>=.85){
    const gap=x*m.x+y*m.y;
    const rear=gap>0?m:q;
    if(Math.abs(x*rear.y-y*rear.x)<13)rear.rate=Math.min(rear.rate,Math.max(.08,(Math.abs(gap)-14)/17));
    continue
   }
   if(dot<-.84)continue;
   // Distances along each heading to the intersection of the two rays.
   const cross=m.x*q.y-m.y*q.x;
   const a=(x*q.y-y*q.x)/cross,b=(x*m.y-y*m.x)/cross;
   if(Math.min(a,b)<-36||Math.max(a,b)>65||Math.abs(a-b)>68)continue;
   const later=a>b?m:q;
   later.rate=Math.min(later.rate,Math.max(0,(Math.max(a,b)-39)/24));
  }
 }
 chars.forEach((p,i)=>{
  const m=motion[i];
  if(!m){stepResidentReplay(p,i,dt);return}
  if(m.door&&m.rate===0){insideQueue.add(p);return}
  p.trafficWait=m.rate<.2?(p.trafficWait||0)+dt:0;
  const rate=p.trafficWait>1.3?Math.max(.32,m.rate):m.rate;
  if(rate>0)stepResidentReplay(p,i,dt*rate)
 })
}
