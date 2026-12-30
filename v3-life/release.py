"""Generate a separate, non-live Pages candidate. Refuse existing output directories."""
from pathlib import Path
import re,shutil,sys
here=Path(__file__).resolve().parent
def build(out,main):
 if out.exists():raise FileExistsError(out)
 for a,b in [('index.html','baseline/index.html'),('assets/sprites-data.js','dist/sprites.js')]:
  if (main/a).read_bytes()!=(here/b).read_bytes():raise ValueError('Review changed main: '+a)
 s=(here/'dist/life/index.html').read_text()
 def patch(a,b):
  nonlocal s
  if a not in s:raise ValueError(a)
  s=s.replace(a,b)
 patch('統合試験版 · 街','こみちライフ')
 patch('街・統合試験','こみちライフ')
 patch('komichi-life-iso-trial-v1','komichi-life-v3-save-v1')
 patch('komichi-life-iso-images','komichi-life-v3-images')
 patch('komichi-iso-skip-replay','komichi-v3-skip-replay')
 patch('komichi-life-trial-','komichi-life-v3-')
 patch('試験版では11戸','この街では11戸')
 patch('端末内の試験版画像','端末内の街の画像')
 patch('試験版の保存・復旧','街の保存・復旧')
 patch('試験版の街','現在の街')
 patch("'試験版':'旧マップ'","'新しい街':'旧マップ'")
 s=re.sub('試験版の書き出しには.*?戻さないでください。','画像込みで保存します（上限32MiB）。新しい街のファイルは旧版に戻さないでください。',s)
 patch('src="../town.js"','src="./assets/v3/town.js"')
 patch('src="../walk.js"','src="./assets/v3/walk.js"')
 patch('src="../sprites.js"','src="./assets/sprites-data.js"')
 s=re.sub(r'<a [^>]*href="\.\./">歩行試験に戻る</a>','',s)
 helper=(here/'legacy-export.html').read_text().split('function openOld(){')[1].split('const button=')[0]
 patch('function renderSavePanel(){','function openOld(){'+helper+(here/'move.js').read_text()+'\nfunction renderSavePanel(){')
 patch('mountStorage(body);',"""if(hasOldTown()){
  const b=document.createElement('button');b.className='actionBtn';b.textContent='旧版から引き継ぐ';b.onclick=()=>moveDialog(false);body.appendChild(b)
 }
 mountStorage(body);""")
 patch('const hasSave=loadGame();','let awaitingChoice=false;const hasSave=loadGame();')
 patch('saveReady=true;saveGame();','awaitingChoice=!hasSave&&!saveWritesBlocked&&hasOldTown()&&typeof HTMLDialogElement!=="undefined";if(awaitingChoice)paused=true;saveReady=true;saveGame();')
 patch('if(replaying)return false;','if(replaying||awaitingChoice)return false;')
 patch("showTab('walk',true);\nc.addEventListener('click'", "showTab('walk',true);if(awaitingChoice)moveDialog(true);\nc.addEventListener('click'")
 patch('async function restoreImages(raw){','async function restoreImages(raw,beforeCommit=null){')
 patch('commitSaveImport(JSON.stringify(d),true)',"if(beforeCommit){beforeCommit();d.savedAt=Date.now()}commitSaveImport(JSON.stringify(d),true)")
 patch('</head>',"""<style>
 #townMove{width:min(90vw,410px);max-height:80dvh;border:0;border-radius:22px;background:#fffaf0;color:#574438;padding:22px;overflow:auto;box-shadow:0 12px 50px #4b301b35}
 #townMove::backdrop{background:#412e205c}
 #townMove h2{font-size:21px;margin:.4em 0}
 #townMove p{white-space:pre-line;line-height:1.6;font-size:14px}
 #townMove [hidden]{display:none}#townMove #leaveOld{background:#eee8db;color:#574438}
 </style></head>""")
 if any(x in s for x in ['試験','../','komichi-life-iso','komichi-iso-','komichi-life-trial-']):raise ValueError('preview references')
 (out/'assets/v3').mkdir(parents=True)
 for f in ['town.js','walk.js']:shutil.copyfile(here/'dist'/f,out/'assets/v3'/f)
 shutil.copyfile(here/'dist/sprites.js',out/'assets/sprites-data.js')
 shutil.copyfile(here/'legacy-export.html',out/'legacy-export.html')
 (out/'index.html').write_text(s)
if __name__=='__main__':build(Path(sys.argv[1]).resolve(),Path(sys.argv[2]).resolve() if len(sys.argv)>2 else here.parent)
