#!/usr/bin/env python3
"""Assembla il gioco (web/src) in un unico index.html per Android e per la versione web."""
import os, shutil
ROOT = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(ROOT, 'web', 'src')
def r(p): return open(os.path.join(SRC, p), encoding='utf8').read()
html = r('shell.html')
html = html.replace('/*ENGINE*/', r('engine.js')).replace('/*LEVELS*/', r('levels.js')).replace('/*GAME*/', r('game.js'))
targets = {
    os.path.join(ROOT, 'android', 'app', 'src', 'main', 'assets', 'www'): '',
    os.path.join(ROOT, 'web', 'dist'): '<link rel="manifest" href="manifest.webmanifest">\n<link rel="icon" href="icon-192.png">',
}
for out, extra in targets.items():
    os.makedirs(out, exist_ok=True)
    open(os.path.join(out, 'index.html'), 'w', encoding='utf8').write(html.replace('<!--MANIFEST-->', extra))
    fonts = os.path.join(ROOT, 'web', 'fonts')
    if os.path.isdir(fonts):
        shutil.copytree(fonts, os.path.join(out, 'fonts'), dirs_exist_ok=True)
pwa = os.path.join(ROOT, 'web', 'pwa')
for f in os.listdir(pwa):
    shutil.copy(os.path.join(pwa, f), os.path.join(ROOT, 'web', 'dist', f))
print('build ok', len(html))
