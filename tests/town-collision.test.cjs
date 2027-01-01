// Run against the production sprites, placement overlay and lane builder.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
const {town,catalog}=Function(read('assets/v3/town.js')+';return {town,catalog}')();
const iso=require('../assets/v3/walk.js')(town,catalog),html=read('index.html');
const lanes=Function('iso','xy',html.slice(html.indexOf('function lanePath('),html.indexOf('const gates='))+';return lanePath')(iso,(x,y)=>[x,y]);
const {grid,links,point,pass,clear,terrain,places}=iso;
const field=iso.field(places[0].i);
let nodes=0,edges=0,routes=0,segments=0;
for(const o of iso.objects){
 const shapes=iso.solids.filter(s=>s.o===o);
 if(o.id.startsWith('bridge-')){
  const vertical=o.id.endsWith('-y');
  for(let d=-12;d<=12;d++){
   const x=o.x+(vertical?d:0),y=o.y+(vertical?0:d);
   assert.equal(pass(x,y),Math.abs(d)<=7,'deck '+[x,y]);
   assert(terrain.waterDist(x,y)<0);
  }
  const a=iso.idx(o.x-(vertical?0:32),o.y-(vertical?32:0));
  const b=iso.idx(o.x+(vertical?0:32),o.y+(vertical?32:0));
  const left=lanes(a,b)[0],right=lanes(b,a)[0],axis=vertical?0:1;
  assert(Math.abs(left[axis]-right[axis])>=10,'opposing lanes on '+o.id);
 }else{
  assert.equal(shapes.length>0,terrain.vegClearOfWater(o),o.id+' visible solids');
  for(const {a,b,w,h} of shapes)assert(!pass(a+w/2,b+h/2),o.id);
 }
}
assert.equal(iso.objects.filter(o=>o.id.startsWith('bridge-')).length,5);
assert.equal(iso.benchSpots.length,8);
assert.equal(new Set(places.filter(p=>p.seat).map(p=>p.i)).size,18);
for(const p of places){
 assert(field[p.i]>=0,p.name);
 if(p.seat)assert(terrain.waterDist(...p.seat)>0,p.name+' on dry land');
}
for(let i=0;i<grid.length;i++)if(grid[i]){
 const [x,y]=point(i);nodes++;
 assert(field[i]>=0&&!iso.solidAt(x,y));
 if(terrain.waterDist(x,y)<0)assert(iso.deckAt(x,y));
 for(let k=0;k<4;k++)if(links[i]&(1<<k)){
  const j=i+[1,-1,416,-416][k];
  assert(links[j]&(1<<(k^1)));assert(clear(x,y,...point(j)));edges++;
 }
}
for(const a of places)for(const b of places){
 if(a===b)continue;
 let prev=point(a.i);
 for(const next of lanes(a.i,b.i)){
  assert(clear(...prev,...next),a.name+' → '+b.name+' '+prev+' → '+next);
  prev=next;segments++;
 }
 assert.deepEqual(prev,point(b.i));routes++;
}
console.log({nodes,edges,routes,segments});
