const fs=require('fs'),assert=require('node:assert/strict'),make=require('./dist/walk.js'),town=require('./dist/town-layout.json'),assets=JSON.parse(fs.readFileSync('dist/town.js','utf8').split('const catalog=')[1].split(', town=')[0]);
let s=make(town,assets);console.log(s.places.map(p=>[p.name,s.point(p.i)]))
let n=0;
for(let a of s.places)for(let b of s.places){if(a===b)continue;let [x,y]=s.point(a.i);for(let [u,v]of s.path(a.i,b.i)){while(x!==u||y!==v){x+=Math.sign(u-x);y+=Math.sign(v-y);assert(s.pass(x,y),[x,y].join(','))}}n++}
let hits=new Set(),bridges=new Set(),both=false;for(let i=0;i<36000;i++){s.tick(.1);for(let p of s.agents){assert(s.pass(p.x,p.y),[p.x,p.y].join(','));if(p.phase==='sit'||p.phase==='inside')hits.add(p.goal);if(p.y>=480&&p.y<512&&p.x<544)bridges.add('stone');if(p.x>=512&&p.x<544&&p.y>=512)bridges.add('wood')}if(s.agents.every(p=>p.phase==='sit')){assert.notEqual(s.agents[0].goal,s.agents[1].goal);both=true}}
console.log(n,bridges,hits,both);assert.equal(bridges.size,2);assert(both);assert.equal(hits.size,12)
const original=JSON.parse(fs.readFileSync('dist/map.html','utf8').split(',m=')[1].split(',by=new Map')[0]);assert.deepEqual(original,town);
for(let j of [0,1,2,3,4,5,6,7,8,10,12,14,16,17]){
 let z=make(town,assets);z.ask(j);let done=[false,false],exited=[false,false];
 for(let t=0;t<800;t++){z.tick(.1);z.agents.forEach((p,i)=>{if(p.goal===j+(j<8?0:j<16?i:4*i)&&p.phase===(j<8?'inside':j<16?'sit':'wait'))done[i]=true;if(done[i]&&p.phase==='exit')exited[i]=true})}
 assert(done.every(Boolean),'arrival '+j);if(j<8)assert(exited.every(Boolean),'exit '+j)
}
for(let y=484;y<512;y+=4)for(let x=0;x<544;x+=4)if(Math.abs(x-272)>7)assert(!s.pass(x,y))
for(let x=512;x<544;x+=4)for(let y=512;y<864;y+=4)if(Math.abs(y-688)>7)assert(!s.pass(x,y))
console.log('8 doors, 8 seats, both bridges, pair arrivals and approved layout OK')
