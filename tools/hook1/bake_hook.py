# hook1: puts art/hook1/hook_px.py's sheet into the game: builds/e4b/assets/hook_atlas.png and the "hk" entry (and the file name) of
# index.html's ART-INDEX block. Usage: python3 tools/hook1/bake_hook.py <hook_px out dir>
import json, os, re, shutil, sys
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))) + '/builds/e4b/'
D = sys.argv[1].rstrip('/') + '/'
J = json.load(open(D + 'hook.json')); shutil.copy(D + 'hook.png', ROOT + 'assets/hook_atlas.png')
src = open(ROOT + 'index.html', encoding='utf-8').read()
a, b = src.index('/*ART-INDEX-START*/'), src.index('/*ART-INDEX-END*/'); blk = src[a:b]
if 'hook_atlas' not in blk: blk = blk.replace('"assets/dungeon2_atlas.png"]', '"assets/dungeon2_atlas.png","assets/hook_atlas.png"]')
blk = re.sub(r'    "hk": .*\n', '', blk); blk = blk.replace('    "spr": {', '    "hk": ' + json.dumps(J, separators=(',', ':')) + ',\n    "spr": {', 1)
open(ROOT + 'index.html', 'w', encoding='utf-8').write(src[:a] + blk + src[b:])
print('hook_atlas in, %d sprites' % len(J))
