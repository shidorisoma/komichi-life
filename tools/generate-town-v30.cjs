const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib');
const root=path.resolve(__dirname,'../assets/town-v3.0');fs.mkdirSync(root,{recursive:true});
function crc(b){let c=-1;for(const v of b){c^=v;for(let k=0;k<8;k++)c=(c>>>1)^((c&1)?0xedb88320:0)}return(c^-1)>>>0}
function chunk(t,b){let a=Buffer.from(t),n=Buffer.alloc(4),c=Buffer.alloc(4);n.writeUInt32BE(b.length);c.writeUInt32BE(crc(Buffer.concat([a,b])));return Buffer.concat([n,a,b,c])}
const rgb=s=>typeof s==='string'?s.match(/../g).map(v=>parseInt(v,16)):s;
function hash(x,y,s=0){let a=Math.imul(x+17,374761393)^Math.imul(y+31,668265263)^Math.imul(s+1,69069);a=Math.imul(a^(a>>>13),1274126177);return(a^(a>>>16))>>>0}
function img(w,h){let b=Buffer.alloc(w*h*4);return {w,h,b,put(x,y,c){x=Math.round(x);y=Math.round(y);if(x<0||y<0||x>=w||y>=h)return;let a=(y*w+x)*4;let v=rgb(c);for(let j=0;j<3;j++)b[a+j]=Math.max(0,Math.min(255,v[j]));b[a+3]=v[3]??255},
line(a,e,c,th=1){let n=Math.max(Math.abs(e[0]-a[0]),Math.abs(e[1]-a[1]),1);for(let i=0;i<=n;i++)for(let dy=0;dy<th;dy++)for(let dx=0;dx<th;dx++)this.put(a[0]+(e[0]-a[0])*i/n+dx,a[1]+(e[1]-a[1])*i/n+dy,c)},
poly(p,c,outline=null,noise=0){let x0=Math.floor(Math.min(...p.map(q=>q[0]))),x1=Math.ceil(Math.max(...p.map(q=>q[0]))),y0=Math.floor(Math.min(...p.map(q=>q[1]))),y1=Math.ceil(Math.max(...p.map(q=>q[1])));let v=rgb(c);for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){let inside=false;for(let i=0,j=p.length-1;i<p.length;j=i++){let a=p[i],b=p[j];if((a[1]>y+.5)!=(b[1]>y+.5)&&(x+.5<(b[0]-a[0])*(y+.5-a[1])/(b[1]-a[1])+a[0]))inside=!inside}if(inside){let d=noise?hash(x,y)% (2*noise+1)-noise:0;this.put(x,y,v.map(n=>n+d))}}if(outline)for(let i=0;i<p.length;i++)this.line(p[i],p[(i+1)%p.length],outline)}
}}
function png(im,file){let r=Buffer.alloc((im.w*4+1)*im.h);for(let y=0;y<im.h;y++)im.b.copy(r,y*(im.w*4+1)+1,y*im.w*4,(y+1)*im.w*4);let h=Buffer.alloc(13);h.writeUInt32BE(im.w,0);h.writeUInt32BE(im.h,4);h[8]=8;h[9]=6;fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',h),chunk('IDAT',zlib.deflateSync(r)),chunk('IEND',Buffer.alloc(0))]));}
const assets=[];
function save(group,id,label,im,anchor,extra={}){const file=group+'/'+id+'.png';png(im,path.join(root,file));assets.push({id,group,label,file,size:[im.w,im.h],anchor, ...extra});}
const grass=['95b356','a2bd62','8da94d','afc76b','8eac53','b6cd70','789747'].map(rgb);
const stone=['d5bba5','c5a991','e5cdb6','d2b49c','b99b85','a68b77'].map(rgb);
const water=['4c9cba','58a9c4','6fb5cd','3c8ead','82c8d4'].map(rgb);
function grassAt(x,y,s){let n=hash(x>>1,y>>1,s)%100;return grass[n<38?0:n<63?1:n<78?2:n<91?3:n<97?4:n<99?5:6]}
function stoneAt(x,y){let row=y>>3,dx=(x+(row%2)*4)%8,dy=y%8,n=hash((x+(row%2)*4)>>3,row)%4;if(dx===0||dy===0)return stone[5];if(dx===1&&dy===1)return stone[2];if(dx===7||dy===7)return stone[4];let j=hash(x,y)%9-4;return stone[n].map(v=>v+j)}
function waterAt(x,y,s){let n=hash(x>>1,y>>1,s)%100,w=(x+((y>>2)*7))%16;return water[(y%8===2&&w<8)?(w<2?4:2):n<10?3:n<34?1:0]}
function tile(group,id,label,fn,extra){let im=img(64,32);for(let sy=0;sy<32;sy++)for(let sx=0;sx<64;sx++){let x=Math.floor((sx-31.5)/2+(sy+.5)),y=Math.floor((sy+.5)-(sx-31.5)/2);if(x>=0&&x<32&&y>=0&&y<32){let c=fn(x,y);if(c)im.put(sx,sy,c)}}save(group,id,label,im,{x:32,y:0},{kind:'tile',...extra})}
for(let i=0;i<4;i++)tile('terrain','grass-'+i,'芝生 '+i,(x,y)=>grassAt(x,y,i),{walkable:true});
tile('terrain','plaza','広場石畳',stoneAt,{walkable:true});
for(let width of [12,24])for(let m=0;m<16;m++){function inside(x,y){let X=x-15.5,Y=y-15.5,r=width/2;return(X*X+Y*Y<=r*r)||((m&1)&&y<=16&&Math.abs(X)<r)||((m&2)&&x>=15&&Math.abs(Y)<r)||((m&4)&&y>=15&&Math.abs(X)<r)||((m&8)&&x<=16&&Math.abs(Y)<r)}
tile('terrain',(width===12?'path-':'road-')+m.toString(16),'道路 '+width+' '+m.toString(16),(x,y)=>inside(x,y)?([[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>!inside(x+a,y+b))?stone[4]:stoneAt(x,y)):null,{kind:'overlay',walkable:true,connections:m,roadWidth:width})}
for(let i=0;i<3;i++)tile('water','water-'+i,'水面 '+i,(x,y)=>waterAt(x,y,i),{walkable:false});
for(let m=1;m<16;m++)tile('water','shore-'+m.toString(16),'岸辺 '+m.toString(16),(x,y)=>{let d=Math.min(m&1?y:99,m&2?31-x:99,m&4?31-y:99,m&8?x:99);return d<3?grassAt(x,y,0):d<8?stone[hash(x>>1,y>>1)%4]:waterAt(x,y,0)},{walkable:false,landEdges:m});
// Orthographic 2:1 projection, native x-y ground units; z in screen px.
function scene(w,h,ax,ay){let im=img(w,h),P=([x,y,z=0])=>[ax+x-y,ay+(x+y)/2-z];return {im,P,face(p,c,o='785c47',n=2){im.poly(p.map(P),c,o,n)},line(a,b,c,t=1){im.line(P(a),P(b),c,t)},box(x,y,z,w,d,h,c){this.face([[x+w,y,z],[x+w,y+d,z],[x+w,y+d,z+h],[x+w,y,z+h]],c[2]);this.face([[x,y+d,z],[x+w,y+d,z],[x+w,y+d,z+h],[x,y+d,z+h]],c[1]);this.face([[x,y,z+h],[x+w,y,z+h],[x+w,y+d,z+h],[x,y+d,z+h]],c[0])}}}
const wood=['bc8c58','9a623c','805034'],trim=['f5e1c5','d9b899','bd9875'];
function house(id,label,w,d,h,roof,color,shop=false){let ax=128,ay=145,s=scene(256,224,ax,ay),x=-w/2,y=-d/2,front=d/2,right=w/2;let top=h+28;
s.box(x-3,y-3,0,w+6,d+6,5,['d8c5ab','bea58c','a98d76']);
s.box(x,y,5,w,d,h,['f5e1c5','efd3ac','cfac83']);
// side and front plinth, timber corners and courses.
s.box(x,y,5,w,d,5,['b9a28a','b59b83','9f826b']);
for(let z=16;z<h;z+=8){s.line([x,front+.2,z],[right,front+.2,z],'dbc19d');s.line([right+.2,y,z],[right+.2,front,z],'b99a78')}
for(let xx of [x+2,right-2])s.face([[xx-2,front+.5,10],[xx+2,front+.5,10],[xx+2,front+.5,h+5],[xx-2,front+.5,h+5]],'9c6948','805038',1);
for(let yy of [y+2,front-2])s.face([[right+.5,yy-2,10],[right+.5,yy+2,10],[right+.5,yy+2,h+5],[right+.5,yy-2,h+5]],'815b40','6e4c37',1);
function frontRect(l,r,b,t,c,edge='805b43'){s.face([[l,front+1,b],[r,front+1,b],[r,front+1,t],[l,front+1,t]],c,edge)}
frontRect(-10,10,6,36,'a57048');frontRect(-7,7,9,33,'805034');s.line([5,front+2,21],[6,front+2,21],'f8d284',2);
for(let cx of [-w*.32,w*.32]){frontRect(cx-8,cx+8,24,43,'b17d51');frontRect(cx-6,cx+6,26,41,'8bb3b8');s.line([cx,front+2,26],[cx,front+2,41],'f8dec1');s.line([cx-6,front+2,33],[cx+6,front+2,33],'f8dec1');}
for(let cy of [-d*.22,d*.22]){s.face([[right+1,cy-8,22],[right+1,cy+8,22],[right+1,cy+8,41],[right+1,cy-8,41]],'986846');s.face([[right+2,cy-6,25],[right+2,cy+6,25],[right+2,cy+6,38],[right+2,cy-6,38]],'729ca7');s.line([right+2,cy,25],[right+2,cy,38],'e1c6a4');}
if(shop){frontRect(-w*.36,w*.36,45,55,'8b603d');frontRect(-w*.32,w*.32,47,53,color);for(let i=0;i<5;i++)s.face([[-w*.37+i*w*.148,front+2,42],[-w*.37+(i+1)*w*.148,front+2,42],[-w*.37+(i+1)*w*.148,front+13,34],[-w*.37+i*w*.148,front+13,34]],i%2?color:'f6dfbd','996f53',1)}
let e=h+5,r=h+31,xx=x-5,rr=right+5,yy=y-5,ff=front+5;
s.face([[xx,ff,e],[rr,ff,e],[0,ff,r]],'f2d6ad','805b43',3);
 s.line([0,ff+.3,e],[0,ff+.3,r-3],'a77651',3);s.line([xx*.7,ff+.3,e+3],[0,ff+.3,r-3],'b2845e',2);s.line([rr*.7,ff+.3,e+3],[0,ff+.3,r-3],'b2845e',2);
s.face([[xx,yy,e],[0,yy,r],[0,ff,r],[xx,ff,e]],roof[0],'805040',3);
s.face([[0,yy,r],[rr,yy,e],[rr,ff,e],[0,ff,r]],roof[1],'805040',3);
for(let i=1;i<5;i++){let u=i/5,x2=rr*u,z=r+(e-r)*u;s.line([x2,yy,z],[x2,ff,z],roof[2]);for(let j=0;j<Math.ceil((d+10)/9);j++){let v=yy+j*9+(i%2)*4;if(v>ff)continue;let u0=(i-1)/5;s.line([rr*u0,v,r+(e-r)*u0],[x2,v,z],roof[2]);}}
for(let i=1;i<5;i++){let u=i/5,x2=xx*u,z=r+(e-r)*u;s.line([x2,yy,z],[x2,ff,z],roof[2]);for(let j=0;j<Math.ceil((d+10)/9);j++){let v=yy+j*9+(i%2)*4;if(v>ff)continue;let u0=(i-1)/5;s.line([xx*u0,v,r+(e-r)*u0],[x2,v,z],roof[2]);}}
s.line([0,ff+.5,e],[0,ff+.5,r-4],'a77651',2);s.line([xx*.72,ff+.5,e+2],[0,ff+.5,r-5],'b2845e',2);s.line([rr*.72,ff+.5,e+2],[0,ff+.5,r-5],'b2845e',2);s.line([xx,ff,e],[0,ff,r],'f0b29a',2);s.line([0,ff,r],[rr,ff,e],'8d4e3e',2);s.line([0,yy,r],[0,ff,r],'e69b83',2);
s.box(w*.20,-d*.27,r-8,9,9,19,['d5bd9d','d1b393','ab8b70']);s.box(w*.20-1,-d*.27-1,r+11,11,11,3,['f1d8b7','c8a589','a5816c']);
// doorway step outside
s.box(-13,front,0,26,9,4,['e8d0b0','c7a98b','af9377']);
save('buildings',id,label,s.im,{x:ax,y:ay},{kind:'sprite',footprint:[{x:x-3,y:y-3,width:w+6,height:d+7}],interactions:[{type:'door',id:'entry',point:{x:0,y:front+5},approach:{x:0,y:front+15}}],depth:'footprint-front',geometryStatus:'prototype'});
}
house('house-small','小型住宅',72,56,48,['d37a5e','bf6650','98533e'],'b56a4d');
house('house-medium','中型住宅',88,64,53,['d37a5e','bd654d','98533e'],'b56a4d');
house('house-large','大型住宅',100,72,63,['c8785c','b95f4b','914f40'],'b56a4d');
house('cafe','カフェ',90,64,56,['ba7c53','a96946','8d583e'],'b76b50',true);
house('shop','商店',88,60,55,['d68962','bb7552','945b42'],'d9a250',true);
house('bookshop','書店',88,60,55,['7e9b79','63846a','4c6857'],'789a79',true);
function oriented(kind,axis){let s=scene(160,128,80,72),turn=([x,y,z=0])=>axis==='x'?[y,x,z]:[x,y,z],face=(p,c,e,n)=>s.face(p.map(turn),c,e,n),ln=(a,b,c,t)=>s.line(turn(a),turn(b),c,t);let length=kind==='bridge'?64:48,w=kind==='bridge'?28:32;
if(kind==='bridge'){
face([[-w/2,-length/2,3],[w/2,-length/2,3],[w/2,length/2,3],[-w/2,length/2,3]],'b48753','72523b',3);
for(let y=-length/2;y<length/2;y+=5){face([[-w/2,y,4],[w/2,y,4],[w/2,y+4,4],[-w/2,y+4,4]],y%2?'c69c68':'cfa875','976d48',2)}
for(let x of [-w/2,w/2]){for(let y of [-length/2,-length/6,length/6,length/2]){ln([x,y,2],[x,y,17],'765237',3)}ln([x,-length/2,17],[x,length/2,17],'c39a65',2);ln([x,-length/2,10],[x,length/2,10],'9b724a',2)}
}else{for(let i=0;i<8;i++){let y=-length/2+i*6,z=24-i*3;face([[-w/2,y,z],[w/2,y,z],[w/2,y+6,z],[-w/2,y+6,z]],'d5bba5','a78d77',2);face([[-w/2,y+6,z],[w/2,y+6,z],[w/2,y+6,z-3],[-w/2,y+6,z-3]],'b69d87','927865');}}
let a=axis==='x'?{x:-length/2-8,y:0}:{x:0,y:-length/2-8},b=axis==='x'?{x:length/2+8,y:0}:{x:0,y:length/2+8};
save('elevation',kind+'-'+axis,(kind==='bridge'?'木橋':'石階段')+' '+axis,s.im,{x:80,y:72},{kind:'sprite',footprint:[],depth:'ground-transition',crossing:{axis,width:w-8,length},interactions:[{type:'crossing',id:'start',approach:a,point:a},{type:'crossing',id:'end',approach:b,point:b}],geometryStatus:'prototype'})
}
for(let axis of ['x','y'])for(let k of ['bridge','stairs'])oriented(k,axis);
function bench(axis){let s=scene(104,84,52,50),turn=([x,y,z=0])=>axis==='y'?[y,x,z]:[x,y,z],p=(a)=>a.map(turn),f=(a,c,e)=>s.face(p(a),c,e),l=(a,b,c,t)=>s.line(turn(a),turn(b),c,t);for(let x of [-21,21])for(let y of [-7,7])l([x,y,0],[x,y,15],'694a3a',3);
f([[-25,-9,14],[25,-9,14],[25,9,14],[-25,9,14]],'c7955f','805338');for(let y=-5;y<8;y+=5)l([-25,y,14],[25,y,14],'9c6d43');
f([[-25,-9,15],[25,-9,15],[25,-9,30],[-25,-9,30]],'cfa36f','805338');l([-25,-9,22],[25,-9,22],'9c6d43');for(let x of [-25,25])l([x,-9,30],[x,-9,0],'76513b',2);
const fp=axis==='x'?{x:-25,y:-9,width:50,height:18}:{x:-9,y:-25,width:18,height:50};let seats=[-11,11].map((x,i)=>{let a=turn([x,0]),b=turn([x,19]);return{type:'seat',id:'seat-'+i,point:{x:a[0],y:a[1]},approach:{x:b[0],y:b[1]}}});save('furniture','bench-'+axis,'二人掛けベンチ '+axis,s.im,{x:52,y:50},{kind:'sprite',footprint:[fp],interactions:seats,depth:'footprint-front',geometryStatus:'prototype'})}
bench('x');bench('y');
function lamp(){let s=scene(60,92,30,78);s.box(-6,-6,0,12,12,4,['a08a71','79634e','69523e']);s.box(-2,-2,4,4,4,49,['957b60','775c45','5e4b40']);s.box(-5,-5,53,10,10,13,['f8d787','ffdf9b','d9a15c']);s.box(-7,-7,66,14,14,3,['8d775f','715a49','5d493d']);s.face([[-7,-7,69],[7,-7,69],[0,0,77]],'a28a6c','69523e');s.face([[7,-7,69],[7,7,69],[0,0,77]],'735a46','69523e');s.face([[-7,7,69],[7,7,69],[0,0,77]],'95795f','69523e');save('furniture','lamp','街灯',s.im,{x:30,y:78},{kind:'sprite',footprint:[{x:-5,y:-5,width:10,height:10}],interactions:[],depth:'footprint-front'})}
lamp();
// Rotationally neutral plant silhouettes are re-used from the approved art, with v3 ground footprints.
const old=JSON.parse(fs.readFileSync(path.resolve(root,'../town-v2.5/catalog.json')));
for(const id of ['tree-large','tree-green','tree-spring','tree-autumn','tree-winter','shrub','flowers-pink','flowers-blue','flowers-white','lavender','sunflower','pot-terracotta','pot-white','planter-round']){let a=old.assets.find(z=>z.id===id);if(!a)continue;let r=id.startsWith('tree')?10:id.startsWith('pot')?8:12;assets.push({id,group:'vegetation',label:a.label,file:'../town-v2.5/'+a.file,size:a.size,anchor:a.anchor,kind:'sprite',footprint:[{x:-r,y:-r,width:r*2,height:r*2}],depth:'footprint-front',interactions:[],source:'approved-v2.5-reused',geometryStatus:'prototype'})}
const catalog={schemaVersion:1,styleVersion:'3.0',tileSize:32,projection:{tileWidth:64,tileHeight:32,screenX:'x-y',screenY:'(x+y)/2-z'},connectionBits:{north:1,east:2,south:4,west:8},assets};fs.writeFileSync(path.join(root,'catalog.json'),JSON.stringify(catalog,null,2)+'\n');console.log(assets.length,'catalog entries; ',assets.filter(a=>!a.file.startsWith('..')).length,'new PNGs');
