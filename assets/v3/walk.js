function makeTown(town,catalog){
const by=new Map(catalog.map(a=>[a.id,a])), objects=town.placements.filter(o=>o.layer===5),ground=town.placements.filter(o=>o.layer<5);
const W=416,H=328,N=W*H,grid=new Uint8Array(N),idx=(x,y)=>Math.round(x/4)+W*Math.round(y/4),point=i=>[i%W*4,Math.floor(i/W)*4];
const obstacles=objects.flatMap(o=>by.get(o.id).footprint.map(b=>[o.x+b.x,o.y+b.y,b.width,b.height,o.id]));
const paved=new Map(ground.filter(o=>o.layer==2).map(o=>[o.x/32+64*o.y/32,o.id]));
function pass(x,y){
 if(x<8||y<8||x>1656||y>1272)return false;
 const tx=x>>5,ty=y>>5,u=x%32-16,v=y%32-16,id=paved.get(tx+ty*64);
 if(ty===15&&tx<=16)return Math.abs(x-272)<=7;
 if(tx===16&&ty>=15)return Math.abs(y-688)<=7||Math.abs(y-976)<=7||Math.abs(y-1200)<=7;
 if(obstacles.some(([a,b,w,h])=>x>a-5&&x<a+w+5&&y>b-5&&y<b+h+5))return false;
 if(id==='plaza'||Math.hypot(x-272,y-688)<=140)return true;
 if(id){let mask=parseInt(id.split('-')[1],16);if(Math.abs(u)<=7&&(Math.abs(v)<=7||mask&(v>0?4:1))||Math.abs(v)<=7&&(mask&(u>0?2:8)))return true}
 return x>=376&&x<=460&&y>=410&&y<=416||x>=728&&x<=752&&y>=552&&y<=592;
}
for(let i=0;i<N;i++)grid[i]=Number(pass(...point(i)));
const places=[],add=(name,x,y,extra={})=>{let i=idx(x,y);if(!grid[i])throw Error('blocked '+name+' '+point(i));places.push({name,i,...extra})};
town.routes.forEach((r,j)=>{let [x,y]=r[0];add(['家A','家B','家C','家D','家E','ショップ','カフェ','本屋'][j],x,Math.ceil((y+7)/4)*4,{door:[x,y]})});
let bi=0;
for(let o of objects.filter(o=>o.id.startsWith('bench-')).slice(0,3)){
 let horizontal=o.id==='bench-x',name=['噴水の奥','噴水の左','川辺'][bi++];
 for(let t of [-12,12]){let x=o.x+(horizontal?t:0),y=o.y+(horizontal?0:t);add(name+'のベンチ',x+(horizontal?0:20),y+(horizontal?20:0),{seat:[x,y],face:horizontal?'left':'right',owner:o})}
}
const table=objects.find(o=>o.id==='terrace-inward');
for(let side of [-1,1])add('テラス',table.x+side*36,412,{seat:[table.x+(side<0?-40:26),table.y],owner:table,face:side<0?'right':'left'});
add('噴水前',272,780);add('桜のそば',360,620);add('木橋のたもと',572,688);add('石橋のたもと',272,452);add('噴水前',320,776);add('桜のそば',380,660);
(town.homeDoors||[]).forEach(([x,y],j)=>add('家'+'FGHIJK'[j],x,Math.ceil((y+7)/4)*4,{door:[x,y]}));
// Pond district (east expansion): shore viewpoints on the ring-road spurs,
// the east pergola and the north/south park paths. Appended after the home
// doors so every earlier place index keeps its meaning.
add('池の北岸',1104,368);add('池の東岸',1328,656);add('池の南岸',1104,912);add('池の西岸',848,688);
add('池の東の藤棚',1520,656);add('池の北の公園',1296,240);add('池の南の公園',1296,1040);
add('池の北西の岸',912,464);add('池の南西の岸',912,816);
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
