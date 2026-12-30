"""Build and run a root-level migration candidate in a disposable directory only."""
from pathlib import Path
from tempfile import TemporaryDirectory
import re,sys,subprocess,shutil
here=Path(__file__).resolve().parent
main=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else here.parent
def check(ok,why):
 if not ok: raise SystemExit(why)
for current,base in [('index.html','baseline/index.html'),('assets/sprites-data.js','dist/sprites.js')]:
 check((main/current).read_bytes()==(here/base).read_bytes(),current+' diverged from main: review before rebuilding')
with TemporaryDirectory() as temp:
 root=Path(temp)
 for f in ['build.py','adapter.js','traffic.js','storage.js','mobile.css','migration.js','images.js','legacy-template.html','baseline/index.html','dist/town.js','dist/walk.js','dist/sprites.js','transfer.cjs','integration.cjs']:
  (root/f).parent.mkdir(exist_ok=True,parents=True)
  shutil.copyfile(here/f,root/f)
 subprocess.run([sys.executable,'build.py'],cwd=root,check=True)
 for f in ['dist/life/index.html','legacy-export.html']:
  check((root/f).read_bytes()==(here/f).read_bytes(),'stale generated file '+f)
 original=(main/'index.html').read_text()
 page=(root/'dist/life/index.html').read_text()
 names=lambda x:set(re.findall(r'function\s+(\w+)\s*\(',x))
 check(not names(original)-names(page),'missing functions '+str(names(original)-names(page)))
 check('komichi-life-save-v1' not in page and 'komichi-life-images' not in page,'shared production storage')
 page=re.sub(r'<a [^>]*href="\.\./">歩行試験に戻る</a>','',page).replace('src="../','src="./dist/')
 check('../' not in page,'unresolved parent link')
 scripts=re.findall(r'<script src="([^"]+)"',page)
 check(len(scripts)==3 and all((root/f).is_file() for f in scripts),'invalid root script paths')
 (root/'index.html').write_text(page)
 for f in ['integration.cjs','transfer.cjs']:
  test=(root/f).read_text().replace("'dist','life','index.html'","'index.html'")
  check(test!=(root/f).read_text(),'unexpected test path')
  (root/f).write_text(test)
  subprocess.run(['node',f],cwd=root,check=True)
 print('PASS temporary root build, reproducibility, isolated keys, scripts, functions:',len(names(original)))
