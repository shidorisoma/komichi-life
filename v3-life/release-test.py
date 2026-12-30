from release import build,here
from pathlib import Path
import tempfile,shutil,sys,subprocess,re
main=here.parent
def test(root):
 root.mkdir(exist_ok=False)
 build(root/'web',main)
 page=(root/'web/index.html').read_text()
 for path in re.findall(r'<script src="([^"]+)"',page):
  assert (root/'web'/path).is_file()
 for name in ('dist','baseline'):(root/name).mkdir()
 shutil.copy(main/'index.html',root/'baseline/index.html')
 for k in ['town','walk','sprites']:
  shutil.copy(root/'web/assets'/('sprites-data.js' if k=='sprites' else 'v3/'+k+'.js'),root/'dist'/(k+'.js'))
 for name in ['integration','transfer','week','junction','crowd']:
  js=(here/(name+'.cjs')).read_text().replace("'dist','life','index.html'","'web','index.html'").replace('komichi-life-iso-trial-v1','komichi-life-v3-save-v1')
  (root/'test.cjs').write_text(js)
  subprocess.run(['node','test.cjs'],cwd=root,check=True)
 js=(here/'transfer.cjs').read_text().split('storage[main]=original;')[0].replace("'dist','life','index.html'","'web','index.html'")
 js+="""
storage[main]=original;
storage[key]='trial-sentinel';
let v3=boot(src);v3('saveGame()');
assert.equal(storage[key],'trial-sentinel');assert.equal(storage[main],original);
const next=storage['komichi-life-v3-save-v1'];assert.ok(next);
const restored=boot(fs.readFileSync('baseline/index.html','utf8').split('<script>')[1].split('</script>')[0],false);
assert.equal(restored('chars[0].money'),8321);
assert.equal(storage['komichi-life-v3-save-v1'],next);
console.log('PASS v3 and trial isolated, original balance survives rollback');
"""
 (root/'rollback.cjs').write_text(js)
 subprocess.run(['node','rollback.cjs'],cwd=root,check=True)
 (root/'move.cjs').write_text(js.split('const key=')[0]+(here/'move-test.cjs').read_text())
 subprocess.run(['node','move.cjs'],cwd=root,check=True)
if __name__=='__main__':
 if len(sys.argv)>1:main=Path(sys.argv[1]).resolve()
 with tempfile.TemporaryDirectory() as d:test(Path(d)/'test')
