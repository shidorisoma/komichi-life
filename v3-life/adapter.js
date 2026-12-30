const iso=makeTown(town,catalog),K=1.5;
function xy(u,v){return {x:950+K*(14+u-v),y:1350+K*((u+v)/2-396)}}
function uv(x,y){let a=(x-950)/K-14,b=(y-1350)/K+396;return [b+a/2,b-a/2].map(n=>Math.round(n*1e6)/1e6)}
const walkable=[],reachable=iso.field(iso.places[0].i);
for(let n=0;n<reachable.length;n++)if(reachable[n]>=0)walkable.push(n);
function snap(x,y){
 let [u,v]=uv(x,y),i=iso.idx(u,v);
 if(reachable[i]>=0&&u>=0&&u<832)return i;
 let best=Infinity,r=iso.places[16].i;
 for(let n of walkable){let [a,b]=iso.point(n),d=(u-a)**2+(v-b)**2;if(d<best){best=d;r=n}}
 return r
}
const nodeXY=i=>xy(...iso.point(i)),spot=i=>nodeXY(iso.places[i].i);
function isoRoute(x,y,X,Y){
 let start=snap(x,y),end=snap(X,Y);
 return [{x,y},nodeXY(start),...lanePath(start,end)]
}
const layers=iso.objects.filter(o=>!o.id.startsWith('bridge')),crossings=iso.objects.filter(o=>o.id.startsWith('bridge')),art=new Map(),floor=document.createElement('canvas');floor.width=town.width;floor.height=town.height;
function paint(g,o){let a=iso.by.get(o.id).anchor;g.drawImage(art.get(o.id),town.origin.x+o.x-o.y-a.x,Math.round(town.origin.y+(o.x+o.y)/2-a.y))}
let prepared=false;
Promise.all(catalog.map(a=>new Promise((ok,no)=>{let im=new Image();im.onload=()=>{art.set(a.id,im);ok()};im.onerror=no;im.src=a.src}))).then(()=>{let g=floor.getContext('2d');for(let o of [...iso.ground,...crossings])paint(g,o);prepared=true});
const renderedResidents=new Map();
function isoDraw(){
 renderedResidents.clear();
 ctx.clearRect(0,0,W,H);if(interiorHomeId){drawHomeInterior(interiorHomeId);return}
 ctx.fillStyle='#eaddc6';ctx.fillRect(0,0,W,H);if(!prepared)return;
 ctx.save();let scale=Math.min(W/2000,H/2800)*zoom;
 ctx.translate(W/2,H/2);ctx.scale(scale,scale);ctx.translate(panX-950,panY-1350);
 function local(){ctx.translate(950,1350);ctx.scale(K,K);ctx.translate(-888,-500)}
 ctx.save();local();ctx.imageSmoothingEnabled=false;ctx.drawImage(floor,0,0);ctx.restore();
 let stack=layers.map(o=>({z:o.x+o.y,draw(){ctx.save();local();paint(ctx,o);ctx.restore()}})),labels=[];
 chars.forEach((p,i)=>{
 if(!isOutdoorResident(p)||insideQueue.has(p))return;
 let staying=p.phaseState==='staying',seat=staying&&p.action==='bench'&&p.benchSeat?iso.places[8+2*p.benchSeat.bench+p.benchSeat.slot]:staying&&['cafe','date'].includes(p.action)?iso.places[14+p.cafeSeat]:null;
 let [u,v]=uv(p.x,p.y),q={...p};
 if(seat?.seat){Object.assign(q,xy(...seat.seat));q.y+=p.action==='bench'?-12:0}
 else if(Math.abs(u-272)<9&&Math.abs(v-496)<32)q.y-=15*(1-((v-496)/32)**2);
 else if(Math.abs(v-688)<9&&Math.abs(u-528)<32)q.y-=7;
 if(staying&&p.action==='walk'&&[5,7].some(j=>Math.hypot(p.x-spot(j).x,p.y-spot(j).y)<2))return;
 renderedResidents.set(i,q);labels.push(q);stack.push({z:seat?.owner?seat.owner.x+seat.owner.y+85:u+v,draw(){drawChar(q,i,false);p.spriteDir=q.spriteDir}})
 });
 stack.sort((a,b)=>a.z-b.z).forEach(o=>o.draw());
 for(let o of crossings){ctx.save();local();let x=902+o.x-o.y,y=104+(o.x+o.y)/2,b=o.id.endsWith('y')?27:-27;ctx.beginPath();ctx.moveTo(x-55,y+4+b);ctx.lineTo(x+55,y+4-b);ctx.lineTo(x+55,y+60);ctx.lineTo(x-55,y+60);ctx.closePath();ctx.clip();paint(ctx,o);ctx.restore()}
 if(hour>=18||hour<7){ctx.fillStyle='rgba(33,39,80,'+(.34*(hour>=18?Math.min(1,(hour-18)/3):Math.min(1,(7-hour)/2)))+')';ctx.fillRect(-4000,-4000,10000,10000)}
 labels.forEach(drawCharLabel);
 if(houseNumberView)drawDoorNumbers(scale);
 ctx.restore()
}
let peekCamera=null,focusDoor=-1;
function showDoors(number=0){
 if(!peekCamera)peekCamera={zoom,panX,panY};
 interiorHomeId='';homeListOpen=false;editingHomeKey='';houseNumberView=true;
 focusDoor=number?(number-1)%5:-1;
 const a=spot(0),b=spot(4),middle=focusDoor<0?{x:(a.x+b.x)/2,y:(a.y+b.y)/2}:spot(focusDoor);
 panX=950-middle.x;panY=1350-middle.y+110;
 const fit=Math.min((W-116)/(b.x-a.x),H*.48/(b.y-a.y+180));
 zoom=focusDoor<0?Math.min(5.5,fit/Math.min(W/2000,H/2800)):4;
 document.getElementById('panel').classList.remove('show');updateHousePeekButton();drawWorld()
}
function endPeek(){
 if(peekCamera){({zoom,panX,panY}=peekCamera);peekCamera=null}
 focusDoor=-1;houseNumberView=false
}
function drawDoorNumbers(scale){
 for(let i=0;i<5;i++){
  const p=spot(i),active=i===focusDoor;
  const numbers=[i+1,i+6,i+11].filter(n=>n<=11).join('・');
  ctx.save();ctx.translate(p.x,p.y);ctx.scale(1/scale,1/scale);
  const h=34+Math.min(42,scale*68)+(i%2?0:W<500?74:35),w=i===0?74:54;
  ctx.strokeStyle='#845732';ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(0,-h);ctx.lineTo(0,0);ctx.stroke();
  ctx.fillStyle=active?'#8d4026':'#fff8ea';roundRect(-w/2,-h-23,w,25,10);ctx.fill();ctx.stroke();
  ctx.fillStyle=active?'#fff8ea':'#563826';ctx.textAlign='center';ctx.font='bold 13px sans-serif';ctx.fillText(numbers,0,-h-6);ctx.restore()
 }
}
function tappedResident(x,y){
 const s=Math.min(W/2000,H/2800)*zoom;
 let best=-1,score=Infinity;
 for(const [i,q] of renderedResidents){
  if(chars[i]?.id!==q.id)continue;
  const dx=x-(W/2+(q.x+panX-950)*s),dy=y-(H/2+(q.y+panY-1350)*s);
  const h=(q.phaseState==='staying'&&['bench','cafe','date'].includes(q.action)?49:65)*(q.scale||1);
  const body=Math.hypot(dx,Math.max(0,-h*s-dy,dy));
  const name=Math.hypot(dx,dy-35*s);
  const d=Math.min(body,name);
  if(d<=Math.max(22,23*s)&&d<score){score=d;best=i}
 }
 return best
}
