#!/usr/bin/env python3
"""Genera le icone Android (normale, marcia, libera) + icone PWA."""
import os, math
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RES = os.path.join(ROOT, 'android', 'app', 'src', 'main', 'res')
S = 1024

def font(sz):
    for p in ['/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',
              '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf']:
        if os.path.exists(p):
            return ImageFont.truetype(p, sz)
    return ImageFont.load_default()

def gradient(top, bottom):
    im = Image.new('RGBA', (S, S))
    d = ImageDraw.Draw(im)
    for y in range(S):
        t = y / (S - 1)
        c = tuple(int(top[i] + (bottom[i] - top[i]) * t) for i in range(3)) + (255,)
        d.line([(0, y), (S, y)], fill=c)
    return im

def draw_fg(variant):
    im = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    ink = (43, 20, 92, 255)
    # pin: diagonal golden bar with knob
    if variant == 'rot':
        gold, gold_d, gold_l = (150, 120, 50, 255), (80, 55, 15, 255), (200, 180, 120, 255)
    else:
        gold, gold_d, gold_l = (255, 204, 31, 255), (160, 100, 0, 255), (255, 242, 168, 255)
    cx, cy = S // 2, S // 2
    ang = math.radians(-28)
    L, W = 520, 70
    def rot(x, y):
        return (cx + x * math.cos(ang) - y * math.sin(ang), cy + 120 + x * math.sin(ang) + y * math.cos(ang))
    if variant == 'free':
        segs = [(-L / 2, -60), (40, L / 2)]
    else:
        segs = [(-L / 2, L / 2)]
    for a, b in segs:
        poly = [rot(a, -W / 2), rot(b, -W / 2), rot(b, W / 2), rot(a, W / 2)]
        d.polygon(poly, fill=gold, outline=gold_d)
        d.line([rot(a + 10, -W / 4), rot(b - 10, -W / 4)], fill=gold_l, width=12)
    kx, ky = rot(-L / 2, 0)
    d.ellipse([kx - 78, ky - 78, kx + 78, ky + 78], fill=gold, outline=gold_d, width=14)
    d.ellipse([kx - 30, ky - 30, kx + 30, ky + 30], fill=gold_d)
    # stickman head
    hx, hy, r = cx + 40, cy - 110, 165
    head = (240, 236, 226, 255) if variant == 'rot' else (255, 255, 255, 255)
    d.ellipse([hx - r, hy - r, hx + r, hy + r], fill=head, outline=(20, 20, 20, 255), width=26)
    blk = (20, 20, 20, 255)
    if variant == 'rot':
        for ex in (-62, 62):
            d.ellipse([hx + ex - 42, hy - 60, hx + ex + 42, hy + 30], fill=blk)
            d.ellipse([hx + ex - 9, hy - 25, hx + ex + 9, hy - 7], fill=(255, 40, 40, 255))
        for i in range(-3, 4):
            d.polygon([(hx + i * 22 - 10, hy + 70), (hx + i * 22, hy + 108), (hx + i * 22 + 10, hy + 70)], fill=blk)
        d.line([(hx - 80, hy + 70), (hx + 80, hy + 70)], fill=blk, width=10)
        d.rectangle([hx - 70, hy + 20, hx - 58, hy + 150], fill=(150, 0, 10, 255))
        d.ellipse([hx - 76, hy + 140, hx - 52, hy + 166], fill=(150, 0, 10, 255))
    elif variant == 'free':
        for ex in (-58, 58):
            d.ellipse([hx + ex - 22, hy - 50, hx + ex + 22, hy - 6], fill=blk)
        d.arc([hx - 80, hy - 30, hx + 80, hy + 100], 20, 160, fill=blk, width=18)
    else:
        for ex in (-58, 58):
            d.ellipse([hx + ex - 24, hy - 62, hx + ex + 24, hy + 8], fill=blk)
        d.ellipse([hx - 30, hy + 50, hx + 30, hy + 104], fill=blk)
        # sweat drop
        d.polygon([(hx + 150, hy - 120), (hx + 128, hy - 70), (hx + 172, hy - 70)], fill=(120, 200, 255, 255))
        d.ellipse([hx + 126, hy - 92, hx + 174, hy - 46], fill=(120, 200, 255, 255))
    # 1% badge
    bx, by = cx - 210, cy - 250
    badge = (90, 10, 10, 255) if variant == 'rot' else (232, 32, 42, 255)
    d.ellipse([bx - 105, by - 105, bx + 105, by + 105], fill=badge, outline=ink if variant != 'rot' else (0, 0, 0, 255), width=18)
    f = font(120)
    t = '1%'
    bb = d.textbbox((0, 0), t, font=f)
    d.text((bx - (bb[2] - bb[0]) / 2 - bb[0], by - (bb[3] - bb[1]) / 2 - bb[1]), t, font=f, fill=(255, 255, 255, 255))
    return im

def bg(variant):
    if variant == 'rot':
        im = gradient((40, 12, 18), (10, 4, 8))
        d = ImageDraw.Draw(im)
        for x, w, l in [(150, 22, 260), (380, 16, 180), (760, 26, 320), (880, 14, 150)]:
            d.rectangle([x, 0, x + w, l], fill=(110, 5, 12, 255))
            d.ellipse([x - 8, l - 14, x + w + 8, l + 22], fill=(110, 5, 12, 255))
        return im
    if variant == 'free':
        return gradient((255, 200, 150), (150, 200, 255))
    return gradient((92, 200, 255), (176, 107, 255))

def save_variant(variant, name):
    b = bg(variant)
    fg = draw_fg(variant)
    # adaptive: foreground scaled into safe zone (66%)
    fg_ad = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    small = fg.resize((int(S * 0.80), int(S * 0.80)), Image.LANCZOS)
    fg_ad.paste(small, ((S - small.width) // 2, (S - small.height) // 2), small)
    nod = os.path.join(RES, 'drawable-nodpi'); os.makedirs(nod, exist_ok=True)
    fg_ad.resize((432, 432), Image.LANCZOS).save(os.path.join(nod, name + '_fg.png'))
    b.resize((432, 432), Image.LANCZOS).convert('RGB').save(os.path.join(nod, name + '_bg.png'))
    mono = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    alpha = fg_ad.split()[3]
    mono.paste((255, 255, 255, 255), (0, 0), alpha)
    mono.resize((432, 432), Image.LANCZOS).save(os.path.join(nod, name + '_mono.png'))
    # legacy square+round PNG
    full = b.copy(); big = fg.resize((int(S * 1.0), int(S * 1.0)), Image.LANCZOS); full.alpha_composite(big, ((S - big.width) // 2, (S - big.height) // 2))
    mask = Image.new('L', (S, S), 0); ImageDraw.Draw(mask).rounded_rectangle([0, 0, S, S], radius=200, fill=255)
    rmask = Image.new('L', (S, S), 0); ImageDraw.Draw(rmask).ellipse([0, 0, S, S], fill=255)
    for dens, px in [('mdpi', 48), ('hdpi', 72), ('xhdpi', 96), ('xxhdpi', 144), ('xxxhdpi', 192)]:
        dd = os.path.join(RES, 'mipmap-' + dens); os.makedirs(dd, exist_ok=True)
        sq = Image.new('RGBA', (S, S), (0, 0, 0, 0)); sq.paste(full, (0, 0), mask)
        sq.resize((px, px), Image.LANCZOS).save(os.path.join(dd, name + '.png'))
        rd = Image.new('RGBA', (S, S), (0, 0, 0, 0)); rd.paste(full, (0, 0), rmask)
        rd.resize((px, px), Image.LANCZOS).save(os.path.join(dd, name + '_round.png'))
    any26 = os.path.join(RES, 'mipmap-anydpi-v26'); os.makedirs(any26, exist_ok=True)
    xml = ('<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n'
           '    <background android:drawable="@drawable/%s_bg" />\n    <foreground android:drawable="@drawable/%s_fg" />\n'
           '    <monochrome android:drawable="@drawable/%s_mono" />\n</adaptive-icon>\n') % (name, name, name)
    for n in (name, name + '_round'):
        open(os.path.join(any26, n + '.xml'), 'w').write(xml)
    return full

full = save_variant('normal', 'ic_launcher')
save_variant('rot', 'ic_launcher_rot')
save_variant('free', 'ic_launcher_free')
# splash logo + PWA icons + store icon
nod = os.path.join(RES, 'drawable-nodpi')
draw_fg('normal').resize((288, 288), Image.LANCZOS).save(os.path.join(nod, 'splash_logo.png'))
pwa = os.path.join(ROOT, 'web', 'pwa')
for px, n in [(192, 'icon-192.png'), (512, 'icon-512.png')]:
    full.convert('RGB').resize((px, px), Image.LANCZOS).save(os.path.join(pwa, n))
m = bg('normal'); f = draw_fg('normal').resize((int(S * 0.6),) * 2, Image.LANCZOS)
m.alpha_composite(f, ((S - f.width) // 2, (S - f.height) // 2))
m.convert('RGB').resize((512, 512), Image.LANCZOS).save(os.path.join(pwa, 'icon-maskable-512.png'))
full.convert('RGB').resize((512, 512), Image.LANCZOS).save(os.path.join(ROOT, 'icon.png'))
print('icons ok')
