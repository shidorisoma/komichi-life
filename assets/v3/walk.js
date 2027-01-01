function makeTown(town,catalog){
const by=new Map(catalog.map(a=>[a.id,a])), objects=town.placements.filter(o=>o.layer===5),ground=town.placements.filter(o=>o.layer<5);
// Revision 307. Keep the generated town.js immutable. Each row gives the
// centre, collision dimensions, image anchor and door approach in map units.
// Approaches are outdoor stroll stops, never home slots or indoor gates.
const east=[
 ["bakery","パン屋",888,76,86,78,87,130,872,128],
 ["flower-shop","花屋",1080,76,82,80,82,132,1080,128],
 ["restaurant","レストラン",1288,76,92,78,90,133,1296,128],
 ["bar","バー",1496,76,80,84,81,131,1496,128],
 ["apartments","集合住宅",1008,1092,240,86,177,213,1004,1152],
 ["library","図書館",1416,1080,108,96,111,164,1416,1144]
];
// Layout 307: one sampled permutation, stored by place ID so reloads,
// existing households and saves all see the same town. Keys are the
// original lots, values the buildings. Keep the cafe with its terrace,
// both large houses and the two oversized landmarks on their own lots.
const occupants={0:7,1:3,3:1,4:5,5:38,7:24,22:25,23:37,24:22,25:27,27:40,37:4,38:39,39:0,40:23};
const lots=new Map(town.routes.map((r,i)=>[i,r[0]]));
town.homeDoors.forEach((p,i)=>lots.set(22+i,p));
east.slice(0,4).forEach((row,i)=>lots.set(37+i,[row[8],116]));
const doors=new Map(lots);
const buildings=new Map();
const homeKeys=[0,1,2,3,4,22,23,24,25,26,27];
let homeIndex=0;
objects.forEach((o,i)=>{
 const key=o.id.startsWith('house-')?homeKeys[homeIndex++]:({shop:5,cafe:6,bookshop:7})[o.id];
 if(key!==undefined)buildings.set(key,i);
});
for(const [lot,key] of Object.entries(occupants)){
 const [x,y]=lots.get(+lot);
 doors.set(key,[x,y]);
 if(key>=37){
  const row=east[key-37],offset=row[8]-row[2];
  row[2]=x-offset;row[3]=y-1-row[5]/2;
  row[8]=x;row[9]=Math.ceil((y+7)/4)*4;
 }else{
  const i=buildings.get(key),o=objects[i],p=by.get(o.id).interactions[0].point;
  objects[i]={...o,x:x-Math.round(p.x),y:y-p.y};
 }
}
// The four eastern paths belong to the land. All other normal lots
// already have paths in town.js.
const paths=[];
function addApproach(u,start,end){
 paths.push([u-7,start,u+7,end]);
 for(let v=start-16;v<end-12;v+=16)
  ground.push({id:'road-5',layer:3,x:u-16,y:v});
}
for(let i=37;i<=40;i++)addApproach(lots.get(i)[0],115,176);

for(const [id,label,x,y,w,h,ax,ay,dx,dy] of east){
 by.set(id,{id,label,group:'buildings',src:'./assets/v3/east/'+id+'.png',
  anchor:{x:ax,y:ay},footprint:[{x:-w/2,y:-h/2,width:w,height:h}]});
 objects.push({id,x,y,layer:5});
 if(id==='apartments'||id==='library'){
  for(const u of id==='apartments'?[dx-80,dx,dx+80]:[dx])addApproach(u,y+h/2,1200);
 }
}
// Keep planting beds and trunks off the wider stone strips.
const moves=new Map([
 ['672,80',[672,36]],['131,315',[120,321]],
 ['797,64',[815,32]],['960,80',[992,64]],['1184,64',[1192,64]],['1440,80',[1396,64]],['1568,96',[1630,48]],
 ['1520,608',[1504,608]],['1568,544',[1600,544]],['1568,736',[1600,736]],['928,864',[958,864]],
 ['757,789',[712,750]],['752,896',[804,888]],['752,1040',[800,1032]],['960,240',[914,258]],['1184,224',[1136,256]],
 ['792,179',[802,132]],['208,1184',[208,1156]],['448,1184',[452,1152]],
 ['768,1184',[800,1156]],['64,1184',[48,1156]],['1248,192',[1248,212]],
 ['1088,1216',[1110,1236]],['1376,1216',[1340,1238]],['1504,1120',[1492,1018]],
 ['1504,1232',[1532,1236]],['960,1232',[876,1232]]
]);
objects.forEach((o,i)=>{
 const pos=moves.get(o.x+','+o.y);
 if(pos)objects[i]={...o,x:pos[0],y:pos[1]};
});
// Remove only plantings occupying new lots or their front paths.
const parcels=Array.from(buildings,([key,i])=>{
 const o=objects[i],b=by.get(o.id).footprint[0];
 return [o.id,null,o.x,o.y,b.width,b.height,null,null,doors.get(key)[0]];
}).concat(east);
for(let i=objects.length-1;i>=0;i--){
 const o=objects[i];
 if(/^(tree-|flowers-|shrub|lavender|sunflower)/.test(o.id)&&parcels.some(
  ([,,x,y,w,h,,,dx])=>Math.abs(o.x-x)<w/2+7&&Math.abs(o.y-y)<h/2+8||
    Math.abs(o.x-dx)<19&&o.y>y&&o.y<[192,384,992,1216].find(end=>end>y)))objects.splice(i,1);
}
// The x axis runs down-right on screen. Widen long avenues with two
// overlapping strips of the original 24-unit stone, leaving bridges narrow.
const avenues=new Set();
for(const o of ground.slice()){
 if(o.layer!==2||![160,320,960,1184].includes(o.y)||!o.id.startsWith('road-'))continue;
 const mask=by.get(o.id).connections;
 if((mask&10)!==10)continue;
 avenues.add(o.x/32+64*o.y/32);
 for(const offset of [-8,8])ground.push({...o,id:'road-a',layer:3,y:o.y+offset});
}
const W=416,H=328,N=W*H,grid=new Uint8Array(N),idx=(x,y)=>Math.round(x/4)+W*Math.round(y/4),point=i=>[i%W*4,Math.floor(i/W)*4];
const obstacles=objects.flatMap(o=>by.get(o.id).footprint.map(b=>[o.x+b.x,o.y+b.y,b.width,b.height,o.id]));
const paved=new Map(ground.filter(o=>o.layer==2).map(o=>[o.x/32+64*o.y/32,o.id]));
function pass(x,y){
 if(x<8||y<8||x>1656||y>1272)return false;
 const tx=x>>5,ty=y>>5,u=x%32-16,v=y%32-16,id=paved.get(tx+ty*64);
 if(ty===15&&tx<=16)return Math.abs(x-272)<=7;
 if(tx===16&&ty>=15)return Math.abs(y-688)<=7||Math.abs(y-976)<=7||Math.abs(y-1200)<=7;
 if(obstacles.some(([a,b,w,h])=>x>a-5&&x<a+w+5&&y>b-5&&y<b+h+5))return false;
 if(avenues.has(tx+ty*64)&&Math.abs(v)<=14)return true;
 if(paths.some(([a,b,c,d])=>x>=a&&x<=c&&y>=b&&y<=d))return true;
 if(id==='plaza'||Math.hypot(x-272,y-688)<=140)return true;
 if(id){let mask=parseInt(id.split('-')[1],16);if(Math.abs(u)<=7&&(Math.abs(v)<=7||mask&(v>0?4:1))||Math.abs(v)<=7&&(mask&(u>0?2:8)))return true}
 return x>=376&&x<=460&&y>=410&&y<=416||x>=728&&x<=752&&y>=552&&y<=592;
}
for(let i=0;i<N;i++)grid[i]=Number(pass(...point(i)));
const places=[],add=(name,x,y,extra={})=>{let i=idx(x,y);if(!grid[i])throw Error('blocked '+name+' '+point(i));places.push({name,i,...extra})};
town.routes.forEach((r,j)=>{let [x,y]=doors.get(j);add(['家A','家B','家C','家D','家E','ショップ','カフェ','本屋'][j],x,Math.ceil((y+7)/4)*4,{door:[x,y]})});
let bi=0;
for(let o of objects.filter(o=>o.id.startsWith('bench-')).slice(0,3)){
 let horizontal=o.id==='bench-x',name=['噴水の奥','噴水の左','川辺'][bi++];
 for(let t of [-12,12]){let x=o.x+(horizontal?t:0),y=o.y+(horizontal?0:t);add(name+'のベンチ',x+(horizontal?0:20),y+(horizontal?20:0),{seat:[x,y],face:horizontal?'left':'right',owner:o})}
}
const table=objects.find(o=>o.id==='terrace-inward');
for(let side of [-1,1])add('テラス',table.x+side*36,412,{seat:[table.x+(side<0?-40:26),table.y],owner:table,face:side<0?'right':'left'});
add('噴水前',272,780);add('桜のそば',360,620);add('木橋のたもと',572,688);add('石橋のたもと',272,452);add('噴水前',320,776);add('桜のそば',380,660);
town.homeDoors.forEach((_,j)=>{const [x,y]=doors.get(22+j);add('家'+'FGHIJK'[j],x,Math.ceil((y+7)/4)*4,{door:[x,y]})});
// Pond district (east expansion): shore viewpoints on the ring-road spurs,
// the east pergola and the north/south park paths. Appended after the home
// doors so every earlier place index keeps its meaning.
add('池の北岸',1104,368);add('池の東岸',1328,656);add('池の南岸',1104,912);add('池の西岸',848,688);
add('池の東の藤棚',1520,656);add('池の北の公園',1296,240);add('池の南の公園',1296,1040);
add('池の北西の岸',912,464);add('池の南西の岸',912,816);
for(const [landmark,label,,,,,,,x,y] of east)add(label+'前',x,y,{landmark});
const fields=new Map;
function field(goal){
 if(fields.has(goal))return fields.get(goal);
 const next=new Int32Array(N).fill(-1),q=[goal];next[goal]=goal;
 for(let k=0;k<q.length;k++){let i=q[k];for(let j of [i+1,i-1,i+W,i-W])if(grid[j]&&next[j]<0){next[j]=i;q.push(j)}}
 if(fields.size>=72)fields.clear();fields.set(goal,next);return next
}
function path(start,end){let f=field(end),i=start,out=[];if(f[start]<0)throw Error('no path '+point(start)+' '+point(end));while(i!==end){let step=f[i]-i;do{i+=step}while(i!==end&&f[i]-i===step);out.push(point(i))}return out}
const agents=['凪澄','夜玖'].map((name,i)=>({name,kind:i?'yaku':'nagisumi',x:272,y:368+i*24,dir:'left',phase:'wait',time:0,goal:-1,count:0,steps:0,visits:[]}));
const schedules=[[8,14,6,13,7,10,16,0],[9,15,5,12,7,11,17,0]];
function go(p,j){if(agents.some(b=>b!==p&&b.goal===j&&places[j].seat))return false;
 let goal=places[j];p.goal=j;p.path=path(idx(p.x,p.y),goal.i);p.phase='walk';p.time=0;return true}
function choose(p){
 let a=schedules[agents.indexOf(p)],j=p.count<a.length?a[p.count]:[0,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19][Math.floor(Math.random()*16)];
 p.count++;if(j===p.goal||agents.some(b=>b!==p&&b.goal===j&&!places[j].door))j=[16,17,18,19,20,21].find(n=>agents.every(b=>b.goal!==n));go(p,j)
}
let pair=false;function ask(j){pair=true;
 for(let p of agents)p.goal=-1;
 agents.forEach((p,i)=>{p.x=Math.round(p.x/4)*4;p.y=Math.round(p.y/4)*4;go(p,j+(places[j].seat?i:0)+(i&&j>=16&&j<=17?4:0))})
}
function tick(dt){
 if(pair&&agents.every(p=>p.phase!=='walk'&&p.phase!=='enter')){pair=false;agents.forEach(p=>p.time=0)}
 for(let p of agents){
 const dest=places[p.goal];p.time+=dt;
 if(pair&&p.phase!=='walk'&&p.phase!=='enter'){p.time=Math.min(.5,p.time);continue}
 if(p.phase==='walk'){
 let budget=dt*36;while(budget>0&&p.path.length){let [x,y]=p.path[0],dx=x-p.x,dy=y-p.y,d=Math.hypot(dx,dy),s=Math.min(d,budget);
 p.dir=dx-dy>0?'right':'left';p.steps+=s;
 if(d<=budget){p.x=x;p.y=y;p.path.shift()}else{p.x+=s*dx/d;p.y+=s*dy/d}budget-=s}
 if(!p.path.length){p.phase=dest.door?'enter':dest.seat?'sit':'wait';p.time=0;p.visits.push(p.goal);if(p.visits.length>32)p.visits.shift()}
 }else if(p.phase==='enter'&&p.time>=.45){p.phase='inside';p.time=0}
 else if(p.phase==='inside'&&p.time>=4){p.phase='exit';p.time=0}
 else if(p.phase==='exit'&&p.time>=.45||p.phase==='sit'&&p.time>=8||p.phase==='wait'&&p.time>=3)choose(p)
}}
agents.forEach(choose);
return {ask,agents,places,objects,ground,by,grid,idx,point,path,tick,go,pass,field}
}
if(typeof module!=='undefined')module.exports=makeTown;
