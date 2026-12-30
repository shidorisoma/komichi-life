const fs=require('fs'), zlib=require('zlib'), path=require('path');
const root=path.resolve(__dirname,'../assets/town-v2.5'), list=[];
function crc(b){let c=-1;for(const x of b){c^=x;for(let k=0;k<8;k++)c=(c>>>1)^((c&1)?0xedb88320:0)}return(c^-1)>>>0}
function chunk(t,b){let a=Buffer.from(t),n=Buffer.alloc(4),c=Buffer.alloc(4);n.writeUInt32BE(b.length);c.writeUInt32BE(crc(Buffer.concat([a,b])));return Buffer.concat([n,a,b,c])}
function write(g,id,label,w,h,fn,extra={}){let rows=Buffer.alloc((w*4+1)*h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){let v=fn(x,y);let i=y*(w*4+1)+1+x*4;for(let c=0;c<4;c++)rows[i+c]=v[c]??255}
 let ih=Buffer.alloc(13);ih.writeUInt32BE(w,0);ih.writeUInt32BE(h,4);ih[8]=8;ih[9]=6;fs.mkdirSync(path.join(root,g),{recursive:true});fs.writeFileSync(path.join(root,g,id+'.png'),Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',ih),chunk('IDAT',zlib.deflateSync(rows)),chunk('IEND',Buffer.alloc(0))]));list.push({id,group:g,label,file:g+'/'+id+'.png',size:[w,h],...extra})}
const rgb=s=>[...s.match(/../g)].map(x=>parseInt(x,16));
const grass=['95b356','a5bf66','8ba84e','afc86c','90ad55','bed073','789747'].map(rgb);
const stones=['d5bba5','c5a991','e5cdb6','d2b49c','b99b85','a68b77'].map(rgb);
const dirt=['e6c69b','dfba8d','eccda8','d8b58a'].map(rgb);
const water=['4c9cba','58a9c4','6fb5cd','3c8ead','82c8d4'].map(rgb);
function hash(x,y,s=0){let a=Math.imul(x+17,374761393)^Math.imul(y+31,668265263)^Math.imul(s+1,69069);a=Math.imul(a^(a>>>13),1274126177);return(a^(a>>>16))>>>0}
function grassAt(x,y,s){let near=x<3||y<3||x>28||y>28;s=near?0:s;let n=hash(Math.floor(x/2),Math.floor(y/2),s)%100;return grass[n<40?0:n<68?1:n<82?2:n<93?3:n<97?4:n<99?5:6]}
function stoneAt(x,y){let row=y>>3;let dx=(x+(row%2)*4)%8,dy=y%8;let n=hash(Math.floor((x+(row%2)*4)/8)%4,row)%4;if(dx===0||dy===0)return stones[5];if(dx===1&&dy===1)return stones[2];if(dx===7||dy===7)return stones[4];let p=stones[n],j=hash(x,y,19)%11-5;return p.map(v=>Math.max(0,Math.min(255,v+j)))}
function waterAt(x,y,s){let n=hash(x>>1,y>>1,s)%100;let wave=(x+((y>>2)*7))%16;return water[(y%8===2&&wave<8)?(wave<2?4:2):n<10?3:n<34?1:0]}
for(let i=0;i<4;i++)write('terrain','grass-'+i,'芝生 '+(i+1),32,32,(x,y)=>grassAt(x,y,i),{kind:'tile',walkable:true,terrain:'grass'});
write('terrain','dirt','土',32,32,(x,y)=>dirt[hash(x>>1,y>>1)%4],{kind:'tile',walkable:true,terrain:'dirt'});
write('terrain','paving-full','全面石畳',32,32,stoneAt,{kind:'tile',walkable:true,terrain:'paving'});
for(let m=0;m<16;m++){function inside(x,y){let X=x-15.5,Y=y-15.5;return (X*X+Y*Y<=121)||((m&1)&&y<=16&&Math.abs(X)<11)||((m&2)&&x>=15&&Math.abs(Y)<11)||((m&4)&&y>=15&&Math.abs(X)<11)||((m&8)&&x<=16&&Math.abs(Y)<11)}
write('terrain','road-'+m.toString(16),'石畳道 '+m.toString(16),32,32,(x,y)=>{if(!inside(x,y))return[0,0,0,0];if([[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>!inside(x+a,y+b)))return stones[4];return stoneAt(x,y)},{kind:'overlay',walkable:true,terrain:'road',connections:m});}
for(let i=0;i<3;i++)write('water','water-'+i,'水面 '+(i+1),32,32,(x,y)=>waterAt(x,y,i),{kind:'tile',walkable:false,terrain:'water'});
// Cardinal masks describe land bordering a water tile. Each edge profile identical for compatible tiles.
// Corner junctions with diagonal land are supported using four independently placeable overlays.
for(let m=1;m<16;m++)write('water','shore-'+m.toString(16),'岸辺 '+m.toString(16),32,32,(x,y)=>{let d=Math.min(m&1?y:99,m&2?31-x:99,m&4?31-y:99,m&8?x:99);if(d<3)return grassAt(x,y,0);if(d<8)return stones[d===3?2:d===7?5:hash(x>>1,y>>1)%4];return waterAt(x,y,0)},{kind:'tile',walkable:false,terrain:'shore',landEdges:m});
for(let i=0;i<4;i++)write('water','shore-inner-'+i,'岸の内角 '+i,32,32,(x,y)=>{let a=i===1||i===2?31-x:x,b=i>=2?31-y:y,d=Math.sqrt(a*a+b*b);if(d<4)return grassAt(x,y,0);if(d<9)return stones[hash(x>>1,y>>1)%4];return[0,0,0,0]},{kind:'overlay',walkable:false,terrain:'shore-corner',corner:['NW','NE','SE','SW'][i]});
if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(list,null,2));
