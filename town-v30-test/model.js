(function(root,factory){const api=factory();if(typeof module==='object')module.exports=api;else root.TownV30=api})(typeof globalThis==='object'?globalThis:this,function(){
'use strict';
const T=32,W=27,H=25,ORIGIN={x:H*T+40,y:145},key=(x,y)=>x+','+y,dirs=[[0,-1,1],[1,0,2],[0,1,4],[-1,0,8]];
const center=(x,y)=>({x:x*T+16,y:y*T+16});
function project(x,y,z=0){return{x:ORIGIN.x+x-y,y:ORIGIN.y+(x+y)/2-z}}
function unproject(x,y,z=0){let a=x-ORIGIN.x,b=y-ORIGIN.y+z;return{x:b+a/2,y:b-a/2}}
function create(catalog){
 const byId=new Map(catalog.assets.map(a=>[a.id,a])), roads=new Map, water=new Set, plaza=new Set, objects=[], plateau=new Map;
 function road(x,y,X,Y,type='road'){while(true){let k=key(x,y);if(type==='road'||!roads.has(k))roads.set(k,type);if(x===X&&y===Y)break;if(x!==X)x+=Math.sign(X-x);else y+=Math.sign(Y-y)}}
 function add(id,x,y,extra={}){let a=byId.get(id);if(!a)throw Error('Missing '+id);let o={id:id+'-'+objects.length,a,x,y,...extra};objects.push(o);return o}
 function place(id,x,y,extra){let p=center(x,y);return add(id,p.x,p.y,extra)}
 // Main streets and garden routes. Driveway branches all reach the south entrance.
 road(1,7,25,7);road(1,15,25,15);road(3,7,3,15);road(9,7,9,15);road(20,7,20,24);road(23,7,23,15,'path');road(3,15,3,23);road(3,21,20,21);
 for(let x of [3,9,15,21])road(x,5,x,7,'path');
 for(let x of [3,9])road(x,12,x,15,'path');
 for(let x=13;x<=18;x++)for(let y=11;y<=13;y++)plaza.add(key(x,y));
 road(15,7,15,11,'path');road(15,13,15,15,'path');
 for(let x=12;x<=25;x++)for(let y=16;y<=17;y++)water.add(key(x,y));
 for(let x=12;x<=13;x++)for(let y=18;y<=24;y++)water.add(key(x,y));
 // Bridge centers sit exactly on the two-tile river width. Ground coordinates are independent of projection.
 let bridges=[];
 bridges.push(add('bridge-y',20*T+16,17*T,{transition:'bridge'}));
 bridges.push(add('bridge-x',13*T,21*T+16,{transition:'bridge'}));
 // Two small raised gardens. All elevation boundary crossings except designated stairs are blocked.
 for(let x=5;x<=7;x++)for(let y=18;y<=19;y++)plateau.set(key(x,y),24);
 for(let x=22;x<=24;x++)for(let y=20;y<=22;y++)plateau.set(key(x,y),24);
 let stairs=[];
 stairs.push(add('stairs-y',6*T+16,20*T+24,{transition:'stairs',high:-1,axis:'y'}));
 stairs.push(add('stairs-x',25*T+24,21*T+16,{transition:'stairs',high:-1,axis:'x'})); // high side west
 road(6,20,6,21,'path');road(25,21,26,21,'path');
 for(let [id,x,y] of [['house-small',3,4],['house-medium',9,4],['house-large',15,4],['cafe',21,4],['shop',3,11],['bookshop',9,11],['tree-large',12,10],['tree-spring',18,10],['tree-green',24,11],['tree-autumn',2,19],['tree-green',18,23],['tree-large',24,23],['tree-spring',6,18],['tree-green',24,20],['bench-x',14,10],['bench-y',19,12],['bench-x',16,23],['lamp',5,6],['lamp',12,6],['lamp',18,6],['lamp',24,6],['lamp',11,14],['lamp',21,14],['flowers-pink',13,10],['flowers-blue',17,10],['flowers-white',14,14],['shrub',18,14],['planter-round',16,12],['pot-terracotta',4,12],['pot-white',10,12],['sunflower',8,18],['flowers-white',5,19],['shrub',23,22]]) place(id,x,y);
 function tileHeight(x,y){return plateau.get(key(Math.floor(x/T),Math.floor(y/T)))||0}
 function cross(o,x,y){let d=o.a.crossing,along=d.axis==='x'?x-o.x:y-o.y,across=d.axis==='x'?y-o.y:x-o.x;return Math.abs(across)<=d.width/2-2&&Math.abs(along)<=d.length/2+10}
 function height(x,y){for(let o of stairs)if(cross(o,x,y)){let d=o.a.crossing,along=d.axis==='x'?x-o.x:y-o.y;return Math.max(0,Math.min(24,Math.round((1-(along+d.length/2)/d.length)*24)))}return tileHeight(x,y)}
 function blocked(x,y){if(x<5||y<5||x>W*T-5||y>H*T-5)return true;let k=key(Math.floor(x/T),Math.floor(y/T));if(water.has(k)&&!bridges.some(o=>cross(o,x,y)))return true;return objects.some(o=>(o.a.footprint||[]).some(f=>x>=o.x+f.x-3&&x<=o.x+f.x+f.width+3&&y>=o.y+f.y-3&&y<=o.y+f.y+f.height+3))}
 function canStep(a,b){if(blocked(b.x,b.y))return false;for(let i=1;i<=4;i++){let x=a.x+(b.x-a.x)*i/4,y=a.y+(b.y-a.y)*i/4;if(blocked(x,y))return false;}if(tileHeight(a.x,a.y)!==tileHeight(b.x,b.y)&&!stairs.some(o=>cross(o,a.x,a.y)&&cross(o,b.x,b.y)))return false;return Math.abs(height(a.x,a.y)-height(b.x,b.y))<=8}
 function cost(x,y){let k=key(Math.floor(x/T),Math.floor(y/T));return roads.has(k)||plaza.has(k)||bridges.some(o=>cross(o,x,y))?1:1.7}
 function route(start,end){let step=8,s={x:Math.round(start.x/step)*step,y:Math.round(start.y/step)*step},e={x:Math.round(end.x/step)*step,y:Math.round(end.y/step)*step};if(blocked(e.x,e.y)||blocked(s.x,s.y))return null;let K=p=>key(p.x,p.y),ek=K(e),sk=K(s),open=[{...s,g:0,f:0}],prev=new Map([[sk,null]]),best=new Map([[sk,0]]);while(open.length){open.sort((a,b)=>b.f-a.f);let p=open.pop(),k=K(p);if(p.g!==best.get(k))continue;if(k===ek){let out=[];while(prev.get(k)!==null){out.push(k.split(',').map(Number));k=prev.get(k)}return out.reverse().map(([x,y])=>({x,y}))}for(let [dx,dy] of dirs){let n={x:p.x+dx*step,y:p.y+dy*step},nk=K(n),g=p.g+cost(n.x,n.y);if(!canStep(p,n)||g>=(best.get(nk)??Infinity))continue;best.set(nk,g);prev.set(nk,k);open.push({...n,g,f:g+(Math.abs(e.x-n.x)+Math.abs(e.y-n.y))/step})}}return null}
 function connections(x,y){return dirs.reduce((m,[dx,dy,b])=>m|(roads.has(key(x+dx,y+dy))?b:0),0)}
 function shore(x,y){return dirs.reduce((m,[dx,dy,b])=>m|(!water.has(key(x+dx,y+dy))?b:0),0)}
 const objectDepth=o=>o.x+o.y+Math.max(0,...(o.a.footprint||[]).map(f=>f.x+f.width+f.y+f.height));
 const interactionPoints=objects.flatMap(o=>(o.a.interactions||[]).map(i=>({...i,object:o,world:{x:o.x+i.approach.x,y:o.y+i.approach.y}})));
 return {roads,water,plaza,plateau,objects,bridges,stairs,byId,blocked,route,canStep,height,tileHeight,connections,shore,objectDepth,interactionPoints};
}
return {T,W,H,ORIGIN,key,dirs,center,project,unproject,create};
});
