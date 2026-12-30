const $=id=>document.getElementById(id),c=$('view'),g=c.getContext('2d'),imgs={},sprites={},base=document.createElement('canvas'),bg=base.getContext('2d');
let sim=makeTown(town,catalog),paused=false,speed=1,follow=0,trace=false,scale=1,cx=902,cy=430,w,h,fit,ratio,ready=false,full=false;
const proj=(x,y)=>[town.origin.x+x-y,town.origin.y+(x+y)/2],spriteData=window.__SPRITE_DATA__;
base.width=town.width;base.height=town.height;
function load(src){return new Promise((res,rej)=>{let i=new Image;i.onload=()=>res(i);i.onerror=rej;i.src=src})}
function put(ctx,o){let [x,y]=proj(o.x,o.y),a=sim.by.get(o.id).anchor;ctx.drawImage(imgs[o.id],Math.round(x-a.x),Math.round(y-a.y))}
function resize(){w=c.clientWidth;h=c.clientHeight;ratio=Math.min(2,devicePixelRatio||1);c.width=w*ratio;c.height=h*ratio;fit=Math.min(w/base.width,h/base.height);if(full)scale=fit;else if(!ready)scale=Math.min(2,Math.max(1.15,w/750));g.imageSmoothingEnabled=false}
function pose(p){
 let d=sim.places[p.goal],x=p.x,y=p.y,frame='stand-'+p.dir,ht=p.kind==='nagisumi'?48:42,dy=0,depth=x+y;
 if(p.phase==='walk')frame='walk-'+p.dir+'-'+(Math.floor(p.steps/5)%4);
 if(p.phase==='enter'||p.phase==='exit'){let t=Math.min(1,p.time/.45);if(p.phase==='exit')t=1-t;y+=(d.door[1]-y)*t;frame=p.phase==='enter'?'stand-back':'stand-front';depth=x+y+18}
 if(p.phase==='sit'){[x,y]=d.seat;frame='sit-'+d.face;ht=p.kind==='nagisumi'?37:33;dy=d.owner===table?(d.face==="right"?1:0):3;depth=d.owner.x+d.owner.y+85}
 if(Math.abs(x-272)<10&&Math.abs(y-496)<32)dy=-Math.round(10*(1-Math.pow((y-496)/32,2)));
 if(Math.abs(y-688)<10&&Math.abs(x-528)<32)dy=-5;
 let [sx,sy]=proj(x,y);
 if(p.phase==='sit'){let [ax,ay]=proj(p.x,p.y),f=Math.max(0,1-p.time/.32,1-(8-p.time)/.32);sx+=(ax-sx)*f;sy+=(ay-sy)*f;if(f>.45){frame='stand-'+d.face;ht=p.kind==='nagisumi'?48:42}}return {p,d,x,y,sx,sy:sy+dy,depth,frame,ht}
}
function drawPerson(a){
 let {sx,sy,p,frame,ht,d}=a;if(p.phase==='inside')return;
 let im=sprites[p.kind][frame],sw=Math.round(ht*im.width/im.height);
 if(p.phase!=='sit'){g.fillStyle='#5d412b40';g.beginPath();g.ellipse(sx,sy-1,8,3,0,0,Math.PI*2);g.fill()}
 g.drawImage(im,Math.round(sx-sw/2),Math.round(sy-ht),sw,ht);
 if(p.phase==='sit'&&d.owner===table&&d.face==='right'){let [x,y]=proj(table.x,table.y);g.save();g.beginPath();g.rect(x-32,y-39,65,33);g.clip();put(g,table);g.restore()}
}
const table=sim.objects.find(o=>o.id==='terrace-inward'),bridges=sim.objects.filter(o=>o.id.startsWith('bridge'));
const drawables=sim.objects.filter(o=>!bridges.includes(o)).map(o=>({o,depth:o.x+o.y+(/^(house|shop|bookshop|cafe)/.test(o.id)?0:o.id==='fountain'?6:0)}));
function status(p){let d=sim.places[p.goal];return d.name+({walk:'へ移動中',enter:'に入る',exit:'から出る',inside:'に滞在中',sit:'で休憩中',wait:'で散歩中'}[p.phase])}
function draw(){
 let poses=sim.agents.map(pose);
 if(follow!==null){let a=poses[follow];cx=a.sx+(a.d.owner===table&&a.p.phase==='sit'?(a.d.face==='right'?34:-32):0);cy=a.sy-19}
 g.setTransform(ratio,0,0,ratio,0,0);g.fillStyle='#eaddc6';g.fillRect(0,0,w,h);g.translate(w/2,h/2);g.scale(scale,scale);g.translate(-cx,-cy);g.drawImage(base,0,0);
 if(trace)for(let [i,a]of poses.entries()){if(a.p.phase!=='walk')continue;g.beginPath();g.moveTo(a.sx,a.sy);for(let v of a.p.path)g.lineTo(...proj(...v));g.lineWidth=3;g.strokeStyle=i?'#833c7b':'#146d60';g.stroke()}
 for(let item of [...drawables,...poses].sort((a,b)=>a.depth-b.depth)){if(item.o)put(g,item.o);else drawPerson(item)}
 for(let o of bridges){let [x,y]=proj(o.x,o.y),stone=o.id.includes('stone');if(!poses.some(a=>Math.abs(a.x-o.x)<36&&Math.abs(a.y-o.y)<36))continue;
 g.save();g.beginPath();g.moveTo(x-55,y+4+(stone?27:-27));g.lineTo(x+55,y+4+(stone?-27:27));g.lineTo(x+55,y+60);g.lineTo(x-55,y+60);g.closePath();g.clip();put(g,o);g.restore()}
 poses.forEach(({p},i)=>{let b=$('p'+i),label=b.querySelector('small'),v=status(p);if(label.textContent!==v)label.textContent=v;b.setAttribute('aria-pressed',follow===i)});
}
function overview(){full=true;follow=null;scale=fit;cx=base.width/2;cy=base.height/2}
function zoom(r,x=w/2,y=h/2){let prev=scale;scale=Math.max(fit,Math.min(5,scale*r));full=false;cx+=(x-w/2)*(1/prev-1/scale);cy+=(y-h/2)*(1/prev-1/scale);if(scale===fit)overview()}
const touches=new Map;function gesture(){let [a,b]=touches.values();return b?[(a[0]+b[0])/2,(a[1]+b[1])/2,Math.hypot(a[0]-b[0],a[1]-b[1])]:[...a,0]}
c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);touches.set(e.pointerId,[e.offsetX,e.offsetY])};
c.onpointermove=e=>{if(!touches.has(e.pointerId))return;let [x,y,d]=gesture();touches.set(e.pointerId,[e.offsetX,e.offsetY]);let [u,v,l]=gesture();follow=null;full=false;cx=Math.max(0,Math.min(base.width,cx+(x-u)/scale));cy=Math.max(0,Math.min(base.height,cy+(y-v)/scale));if(d&&l)zoom(l/d,u,v)};
c.onlostpointercapture=c.onpointerup=c.onpointercancel=e=>touches.delete(e.pointerId);
c.onwheel=e=>{e.preventDefault();follow=null;zoom(Math.exp(-e.deltaY*.001),e.offsetX,e.offsetY)};
$('all').onclick=overview;$('plus').onclick=()=>zoom(1.4);$('minus').onclick=()=>zoom(1/1.4);
$('speed').onclick=()=>{speed=speed===1?2:speed===2?4:1;$('speed').textContent=speed+'倍'};
$('pause').onclick=()=>{paused=!paused;$('pause').textContent=paused?'再開':'一時停止'};
$('trace').onclick=()=>{trace=!trace;$('trace').setAttribute('aria-pressed',trace)};
sim.agents.forEach((p,i)=>{let b=$('p'+i);b.querySelector('img').src=spriteData[p.kind]['stand-front'];b.onclick=()=>{follow=i;full=false;scale=Math.max(1.8,scale)}});
let choices=[8,10,12,14,16,17,5,6,7,0,1,2,3,4];for(let i of choices)$('target').add(new Option(sim.places[i].name,i));
$('send').onclick=()=>{let j=+$('target').value;sim.ask(j);if(paused)$('pause').click()};
$('reset').onclick=()=>{sim=makeTown(town,catalog);follow=0;full=false;scale=1.45;if(paused)$('pause').click()};
window.addEventListener('resize',resize);resize();
async function start(){
 await Promise.all([...catalog.map(async a=>imgs[a.id]=await load(a.src)),...sim.agents.map(async p=>{sprites[p.kind]={};await Promise.all(Object.entries(spriteData[p.kind]).map(async ([k,v])=>sprites[p.kind][k]=await load(v)))})]);
 for(let o of [...sim.ground,...bridges])put(bg,o);
 ready=true;$('msg').textContent='';let last=0;
 function loop(t){if(t-last>=32){if(!paused)sim.tick(Math.min(.1,(t-last)/1000)*speed);last=t;draw()}requestAnimationFrame(loop)}
 requestAnimationFrame(loop)
}
start().catch(e=>{$('msg').textContent='読み込みに失敗しました。再読み込みしてください';console.error(e)})
