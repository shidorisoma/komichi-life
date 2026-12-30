from release import build,here
from pathlib import Path
import sys
dest=Path(sys.argv[1]).resolve()
build(dest,here.parent)
page=(dest/'index.html').read_text().replace('komichi-life-','komichi-rc-simulation-')
(dest/'index.html').write_text(page)
(dest/'seed.html').write_text("""<!doctype html><meta charset="utf-8"><p>準備中</p><script>
const canvas=document.createElement('canvas');canvas.width=canvas.height=4;
const img=canvas.toDataURL();
const r=indexedDB.open('komichi-rc-simulation-images',1);
r.onupgradeneeded=()=>r.result.createObjectStore('images');
r.onsuccess=()=>{
 const tx=r.result.transaction('images','readwrite'),s=tx.objectStore('images');
 for(const k of ['avatar:nagisumi','standing:yaku','room:home:normal'])s.put(img,k);
 tx.oncomplete=()=>{
  r.result.close();
  localStorage.setItem('komichi-rc-simulation-save-v1',JSON.stringify({version:5,townLayoutRevision:16,residents:[{id:'nagisumi',name:'凪澄',money:8321,avatarStored:true,homeId:'home'},{id:'yaku',name:'夜玖',money:5302,standingStored:true,homeId:'home'}],paused:true,furnitureWorld:{homes:{home:{id:'home',name:'ふたりの家'}}},clock:{calendarDay:9,hour:13,minute:13,day:3}}));
  location.replace('./')
 }
};
</script>""")
