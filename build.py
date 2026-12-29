#!/usr/bin/env python3
"""Build index.html, sw.js and version.json from src/. Usage: python3 build.py 2026.12.29-a
Bump the version on every release: that is how installed copies notice the update."""
import json, pathlib, sys
root = pathlib.Path(__file__).parent
ver = sys.argv[1] if len(sys.argv) > 1 else json.loads((root/'version.json').read_text())['v']
src = root/'src'
game = '\n'.join((src/f).read_text() for f in ['data.js','audio.js','models.js','game.js','ui.js','ship.js','main.js'])
html = (src/'template.html').read_text().replace('__GAME__', game.replace('__VERSION__', ver)).replace('__THREE__', (src/'three.r128.html').read_text().rstrip())
(root/'index.html').write_text(html)
(root/'sw.js').write_text((src/'sw.js').read_text().replace('__VERSION__', ver))
(root/'version.json').write_text(json.dumps({'v': ver}) + '\n')
print('built', ver)
