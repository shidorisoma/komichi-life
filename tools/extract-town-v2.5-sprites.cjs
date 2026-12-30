const fs=require('fs'), cp=require('child_process'), path=require('path');
if(!process.argv[2])throw Error('Usage: node tools/extract-town-v2.5-sprites.cjs <approved-sheet.png> [manifest.json]');
const source=path.resolve(process.argv[2]), output=path.resolve(__dirname,'../assets/town-v2.5');
const items=[
['buildings','house-small','小型住宅',[478,122,159,123],[160,128]],
['buildings','house-medium','中型住宅',[645,103,191,143],[192,144]],
['buildings','house-large','大型住宅',[837,91,231,156],[224,160]],
['buildings','cafe','カフェ',[472,286,193,141],[192,144]],
['buildings','shop','商店',[687,286,179,139],[192,144]],
['buildings','bookshop','書店',[878,286,193,138],[192,144]],
['vegetation','tree-large','大樹',[474,508,131,118],[128,112]],
['vegetation','tree-green','青葉の木',[607,517,106,109],[112,112]],
['vegetation','tree-spring','桜',[720,507,116,118],[112,112]],
['vegetation','tree-autumn','紅葉',[842,510,114,116],[112,112]],
['vegetation','tree-winter','雪木',[961,507,113,119],[112,112]],
['vegetation','shrub','低木',[483,675,67,51],[48,40]],
['vegetation','flowers-pink','桃色の花',[560,675,76,50],[48,36]],
['vegetation','flowers-blue','青い花',[646,675,68,50],[48,36]],
['vegetation','flowers-white','白い花',[723,675,69,50],[48,36]],
['vegetation','lavender','ラベンダー',[800,672,67,53],[48,40]],
['vegetation','sunflower','ひまわり',[878,674,64,51],[48,40]],
['furniture','pergola','藤棚',[957,669,110,59],[112,64]],
['vegetation','planter-small','小花壇',[482,802,65,50],[48,36]],
['vegetation','planter-wide','長い花壇',[558,799,132,54],[96,40]],
['vegetation','planter-round','円形花壇',[706,792,86,60],[64,48]],
['vegetation','planter-barrel','樽花壇',[808,791,54,62],[40,48]],
['vegetation','planter-square','角花壇',[875,793,56,60],[40,48]],
['vegetation','pot-terracotta','植木鉢',[938,780,55,73],[40,56]],
['vegetation','pot-white','白い植木鉢',[997,780,64,73],[40,56]],
['furniture','bench-double','二人掛けベンチ',[1104,153,134,76],[96,56]],
['furniture','bench-single','一人掛けベンチ',[1256,153,87,76],[64,56]],
['furniture','umbrella-table','パラソル席',[1363,93,151,138],[112,104]],
['furniture','lamp-straight','街灯A',[1119,282,45,114],[32,80]],
['furniture','lamp-curved','街灯B',[1202,282,67,114],[48,80]],
['furniture','lamp-double','街灯C',[1302,282,75,114],[56,80]],
['furniture','notice-board','掲示板',[1396,292,121,106],[80,72]],
['furniture','sign-cafe','カフェ看板',[1094,505,76,72],[48,48]],
['furniture','sign-shop','商店看板',[1172,505,75,72],[48,48]],
['furniture','sign-books','書店看板',[1247,505,77,73],[48,48]],
['furniture','fence-wood','木柵',[279,784,124,37],[96,32]],
['furniture','fence-rope','ロープ柵',[292,748,116,33],[96,24]],
['elevation','retaining-wall','石垣',[22,657,87,78],[64,56]],
['elevation','retaining-corner','石垣角',[113,658,85,78],[64,56]],
['elevation','stairs-stone','石階段',[199,648,74,83],[64,80]],
['elevation','stairs-wood','木階段',[273,653,80,77],[64,80]],
['elevation','bridge-wood','木の橋',[17,747,113,72],[96,64]],
['elevation','bridge-stone','石の橋',[132,736,136,84],[112,72]],
];
let catalog=[];
for(const [group,id,label,rect,size] of items){
 const [x,y,w,h]=rect; const [W,H]=size;
 const raw=cp.execFileSync('magick',[source,'-crop',w+'x'+h+'+'+x+'+'+y,'+repage','-alpha','off','-depth','8','rgb:-']);
 const out=Buffer.alloc(w*h*4), seen=new Uint8Array(w*h), q=[];
 // Flood only edge-connected pale warm paper. Interior light colors remain intact.
 const isPaper=i=>{let r=raw[i*3],g=raw[i*3+1],b=raw[i*3+2];if(id==='tree-winter')return r>=233&&g>=218&&b>=196&&r-g>=4&&g-b>=8&&g-b<=35;return r>=222&&g>=205&&b>=185&&r-g>=-5&&r-g<=32&&g-b>=-4&&g-b<=37&&r-b<=57;};
 const add=i=>{if(!seen[i]&&isPaper(i)){seen[i]=1;q.push(i)}};
 for(let a=0;a<w;a++){add(a);add((h-1)*w+a)}for(let b=0;b<h;b++){add(b*w);add(b*w+w-1)}
 for(let j=0;j<q.length;j++){let i=q[j],u=i%w,v=Math.floor(i/w);if(u)add(i-1);if(u<w-1)add(i+1);if(v)add(i-w);if(v<h-1)add(i+w)}
 for(let i=0;i<w*h;i++){out[i*4]=raw[i*3];out[i*4+1]=raw[i*3+1];out[i*4+2]=raw[i*3+2];out[i*4+3]=seen[i]?0:255;}
 if(id==="bench-double"||id==="bench-single"){for(let j=0;j<h;j++)for(let i=0;i<w;i++){let k=(j*w+i)*4;if(j>h*.74 && i>w*.21 && i<w*.82)out[k+3]=0;}}
 if(id==="bridge-stone"){for(let j=0;j<h;j++)for(let i=0;i<w;i++){let k=(j*w+i)*4;if(j>h*.65 && i>w*.25 && i<w*.75 && raw[(j*w+i)*3]>210 && raw[(j*w+i)*3+1]>190)out[k+3]=0;}}
 // Remove isolated pixels and detached sheet debris by retaining largest 8-neighbor silhouette,
 // except foliage with small detached petals (keep components of >= 8 pixels near main object).
 let visited=new Uint8Array(w*h), comps=[];
 for(let i=0;i<w*h;i++)if(out[i*4+3]&&!visited[i]){let p=[i];visited[i]=1;for(let j=0;j<p.length;j++){let k=p[j],u=k%w,v=Math.floor(k/w);for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){let a=u+dx,b=v+dy;if(a<0||b<0||a>=w||b>=h)continue;let n=b*w+a;if(!visited[n]&&out[n*4+3]){visited[n]=1;p.push(n)}}}comps.push(p)}
 comps.sort((a,b)=>b.length-a.length);
 for(let p of comps.slice(1))if(p.length<Math.max(8,comps[0].length*.025))for(let i of p)out[i*4+3]=0;
 for(let i=0;i<w*h;i++)if(!out[i*4+3])out.fill(0,i*4,i*4+4);
 fs.mkdirSync(path.join(output,group),{recursive:true});
 const file=path.join(output,group,id+'.png');
 cp.execFileSync('magick',['-size',w+'x'+h,'-depth','8','rgba:-','-trim','+repage','-filter','point','-resize',(W-2)+'x'+(H-2),'-background','none','-gravity','south','-extent',W+'x'+H,'-define','png:color-type=6','PNG32:'+file],{input:out});
 catalog.push({id,group,label,file:group+'/'+id+'.png',size:[W,H],sourceRect:rect});
}
if(process.argv[3])fs.writeFileSync(process.argv[3],JSON.stringify(catalog,null,2));
