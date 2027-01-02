// Reproduce the small down-then-back hook at conventional stone-road junctions.
// Same production terrain and route builder as the actual game, not a toy grid.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
const {town,catalog}=Function(read('assets/v3/town.js')+';return {town,catalog}')();
const html=read('index.html'),makeTown=require('../assets/v3/walk.js');
const model=Function('town','catalog','makeTown',
 html.slice(html.indexOf('const iso=makeTown('),html.indexOf('const layers='))+
 html.slice(html.indexOf('function lanePath('),html.indexOf('const gates='))+
 ';return {iso,xy,uv,isoRoute,lanePath,snap}')(town,catalog,makeTown);
const {iso,xy,uv,isoRoute,lanePath,snap}=model;
const same=(a,b)=>a[0]===b[0]&&a[1]===b[1];
const safe=points=>{for(let i=1;i<points.length;i++)assert(iso.clear(...points[i-1],...points[i]),'route crosses blocked ground: '+JSON.stringify(points.slice(i-1,i+1)))};
for(const [from,to,hook] of [[5,6,[720,188]],[1,6,[592,188]],[5,24,[720,188]],[1,24,[592,188]]]){
 const p=iso.places[from],q=iso.places[to],r=[iso.point(p.i),...lanePath(p.i,q.i).map(t=>uv(t.x,t.y))];
 assert(!r.some(t=>same(t,hook)),p.name+' → '+q.name+' still walks to the avoidable hook '+hook);
 safe(r);assert.deepEqual(r.at(-1),iso.point(q.i));
}
// Reissuing a walk just after passing a grid node must not take a step
// backwards to that node when the next waypoint is directly reachable.
const start=xy(720,125),goal=xy(...iso.point(iso.places[6].i));
assert.deepEqual(iso.point(snap(start.x,start.y)),[720,124]);
const reroute=isoRoute(start.x,start.y,goal.x,goal.y).map(t=>uv(t.x,t.y));
assert(!same(reroute[1],[720,124]),'replan unnecessarily walked backwards to snap');
safe(reroute);assert.deepEqual(reroute.at(-1),iso.point(iso.places[6].i));
// The long straight lanes on bridges, precise destinations, and all
// 3,080 pairwise route segments are checked in town-collision.test.cjs.
// Here enforce that a cheap, locally removable detour cannot survive.
let checked=0;
for(const a of iso.places)for(const b of iso.places){
 if(a===b)continue;
 const r=[iso.point(a.i),...lanePath(a.i,b.i).map(t=>uv(t.x,t.y))];
 for(let i=1;i<r.length-1;i++){
  const [p,q,s]=r.slice(i-1,i+2),dist=(u,v)=>Math.hypot(u[0]-v[0],u[1]-v[1]);
  // A 150-degree or sharper projected reversal is the visible
  // step-back hook, not a normal isometric right-angle road turn.
  const project=([u,v])=>[u-v,(u+v)/2],P=project(p),Q=project(q),S=project(s);
  const v=[Q[0]-P[0],Q[1]-P[1]],w=[S[0]-Q[0],S[1]-Q[1]];
  const d=Math.hypot(...v)*Math.hypot(...w);
  if(d>0)assert((v[0]*w[0]+v[1]*w[1])/d>=-.85,'near reversal '+[a.name,b.name,JSON.stringify([p,q,s])]);
  const total=dist(p,q)+dist(q,s);
  if(total<=40&&total-dist(p,s)>=1)assert(!iso.clear(...p,...s),'avoidable short detour remained '+[a.name,b.name,JSON.stringify([p,q,s])]);
 }
 checked++;
}
assert.equal(checked,3080);
console.log('PASS corner overshoot and mid-route resnap regression; '+checked+' routes');
// Two arbitrary mid-street starts can produce longer but completely
// removable hooks at wide intersections. They are not named landmarks.
for(const [u,v,dest] of [[567.725624,352.813302,37],[348.077918,373.085857,27]]){
 const start=xy(u,v),end=xy(...iso.point(iso.places[dest].i));
 const r=isoRoute(start.x,start.y,end.x,end.y).map(t=>uv(t.x,t.y));
 safe(r);assert.deepEqual(r.at(-1),iso.point(iso.places[dest].i));
 for(let i=1;i<r.length-1;i++){
  const [a,b,c]=r.slice(i-1,i+2).map(([u,v])=>[u-v,(u+v)/2]);
  const p=[b[0]-a[0],b[1]-a[1]],q=[c[0]-b[0],c[1]-b[1]];
  const d=Math.hypot(...p)*Math.hypot(...q);
  if(d&&Math.min(Math.hypot(...p),Math.hypot(...q))>3)
   assert((p[0]*q[0]+p[1]*q[1])/d>=-.85,'mid-street near reversal '+JSON.stringify(r.slice(i-1,i+2)));
 }
}
console.log('PASS two arbitrary mid-street routes');
// Deterministic sampling of on-road starts between grid nodes keeps
// the reroute contract in view beyond the catalogued landmarks.
const nodes=[];for(let i=0;i<iso.grid.length;i++)if(iso.grid[i])nodes.push(i);
let seed=4231,checkedStarts=0;
const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32};
for(let i=0;i<1000;i++){
 const n=nodes[Math.floor(rand()*nodes.length)],g=iso.places[Math.floor(rand()*iso.places.length)];
 const a=iso.point(n),s=[a[0]+(rand()-.5)*3,a[1]+(rand()-.5)*3];
 if(!iso.pass(...s))continue;
 const p=xy(...s),q=xy(...iso.point(g.i)),r=isoRoute(p.x,p.y,q.x,q.y).map(t=>uv(t.x,t.y));
 safe(r);assert.deepEqual(r.at(-1),iso.point(g.i));
 for(let j=1;j<r.length-1;j++){
  const [a,b,c]=r.slice(j-1,j+2).map(([u,v])=>[u-v,(u+v)/2]);
  const u=[b[0]-a[0],b[1]-a[1]],v=[c[0]-b[0],c[1]-b[1]],d=Math.hypot(...u)*Math.hypot(...v);
  if(d&&Math.min(Math.hypot(...u),Math.hypot(...v))>3)
   assert((u[0]*v[0]+u[1]*v[1])/d>=-.85,'mid-road reversal '+JSON.stringify(r.slice(j-1,j+2)));
 }
 checkedStarts++;
}
assert(checkedStarts>=950);
console.log('PASS '+checkedStarts+' sampled live positions');
