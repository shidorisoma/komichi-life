from pathlib import Path
html=Path('dist/life/index.html').read_text().replace('komichi-life-iso-','komichi-test-photos-')
js=r"""
(async()=>{
 let report=document.createElement('p');report.style='position:fixed;inset:5%;z-index:99999;background:white;color:black;padding:20px';document.body.append(report);
 try{
  const verify=(x,msg)=>{if(!x)throw Error(msg)};
  for(let n=0;n<100&&!AVATAR_IDB.ready;n++)await new Promise(r=>setTimeout(r,40));
  const image=color=>{let c=document.createElement('canvas');c.width=8;c.height=8;let g=c.getContext('2d');g.fillStyle=color;g.fillRect(0,0,8,8);return c.toDataURL()};
  let red=image('red'),green=image('green'),stage=location.hash;
  paused=true;
  if(!stage){
   verify(await saveRoomImage('home','normal',red),'room save');
   const data=JSON.parse(await portable(serializeCurrentSave(true)));
   verify(data.roomImages.some(r=>r.image===red),'export');
   data.roomImages=['normal','sleep','empty','hobby:nagisumi','combo:awake/sleep'].map(variant=>({home:'home',variant,image:green}));
   data.residents[0].avatarImage=green;data.residents[1].standingImage=red;
   const broken=JSON.parse(JSON.stringify(data));broken.roomImages[0].image='data:image/png;base64,AAAA';
   const before=localStorage.getItem(SAVE_KEY);
   let failed=false;try{await restoreImages(JSON.stringify(broken))}catch(err){failed=err.message==='decode'}
   verify(failed&&before===localStorage.getItem(SAVE_KEY),'failed restore');
   await restoreImages(JSON.stringify(data));location.hash='restored';location.reload();return
  }
  if(stage==='#restored'){
   await hydrateAvatars();await loadRoomImages('home');
   verify(chars[0].avatarImage===green&&chars[1].standingImage===red,'avatar reload');
   verify(Object.keys(ROOM_IMAGE_DATA.home).length===5&&ROOM_IMAGE_DATA.home.normal===green,'room reload');
   const old=await portable(backupSaveText('beforeImport'));
   verify(JSON.parse(old).roomImages.some(r=>r.variant==='normal'&&r.image===red),'old images');
   await restoreImages(old);location.hash='rollback';location.reload();return
  }
  await loadRoomImages('home');verify(ROOM_IMAGE_DATA.home.normal===red,'rollback');
  report.textContent='PASS 画像の書き出し、破損時の保護、アイコン、立ち絵、部屋5種、再読込と旧画像の復元'
 }catch(e){report.textContent='FAIL '+e.message+' '+e.stack}
})();
"""
assert html.count('})();\n</script>')==1
Path('dist/life/test.html').write_text(html.replace('})();\n</script>',js+'})();\n</script>'))
