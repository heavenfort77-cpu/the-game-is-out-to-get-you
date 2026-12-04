# YouTube Short overlays (1080x1920) in the game's own font (Ark Pixel, OFL): title band, captions, end card; plus one layout check frame
import re
from PIL import Image, ImageEnhance, ImageFilter
H = open('/home/claude/the-game-is-out-to-get-you/builds/e4b/index.html').read()
m = re.search(r'"font":\{"first":(\d+),"h":(\d+),"w":\[([0-9,]+)\]', H)
FIRST, FH, WS = int(m.group(1)), int(m.group(2)), [int(x) for x in m.group(3).split(',')]
ATL = Image.open('/home/claude/the-game-is-out-to-get-you/builds/e4b/assets/font_ark10.png').convert('RGBA')
OFF = [0]
for w in WS: OFF.append(OFF[-1] + w)
W, HH = 1080, 1920
# safe area: Shorts covers the bottom ~420 px and a right strip (x > ~950, y 1000-1750); captions stay centred, <= 860 px, above y 1560
GAME_Y = 690
CAP_Y, CAP_W = 1290, 860
WHITE, RED, GOLD = (240, 232, 220), (255, 51, 85), (240, 184, 72)
def tw(s): return sum(WS[ord(c) - FIRST] for c in s)
def text_img(s, scale, rgb):
    im = Image.new('RGBA', (tw(s), FH), (0, 0, 0, 0)); x = 0
    for ch in s:
        i = ord(ch) - FIRST; im.alpha_composite(ATL.crop((OFF[i], 0, OFF[i] + WS[i], FH)), (x, 0)); x += WS[i]
    col = Image.new('RGBA', im.size, rgb + (255,)); col.putalpha(im.split()[3])
    return col.resize((im.width * scale, FH * scale), Image.NEAREST)
def wrap(s, scale, maxw):
    # one line if it fits, else the two-line split whose longer line is shortest (no single-word orphan)
    if tw(s) * scale <= maxw: return [s]
    w = s.split(' '); best = None
    for i in range(1, len(w)):
        a, b = ' '.join(w[:i]), ' '.join(w[i:]); m = max(tw(a), tw(b)) * scale
        if m <= maxw and (best is None or m < best[0]): best = (m, [a, b])
    if best: return best[1]
    return wrap_greedy(s, scale, maxw)
def wrap_greedy(s, scale, maxw):
    words, lines, cur = s.split(' '), [], ''
    for w in words:
        t = (cur + ' ' + w).strip()
        if tw(t) * scale <= maxw: cur = t
        else: lines.append(cur); cur = w
    lines.append(cur); return lines
def layer(): return Image.new('RGBA', (W, HH), (0, 0, 0, 0))
def put_lines(im, lines, scale, y, rgb, gap=10):
    for ln in lines:
        t = text_img(ln, scale, rgb); im.alpha_composite(t, ((W - t.width) // 2, y)); y += t.height + gap
    return y
# title band (all gameplay scenes)
t = layer(); put_lines(t, ['THE GAME IS'], 5, 300, WHITE); put_lines(t, ['OUT TO GET YOU'], 7, 390, GOLD); t.save('s_title.png')
caps = [('s_cap0.png', 'Another Hero. Another "chosen one".', WHITE), ('s_cap1.png', 'Build the cruellest dungeon you can.', WHITE),
        ('s_cap2.png', 'Spikes. Turrets. Skeletons that never quit.', WHITE), ('s_cap3.png', 'He deserves it.', WHITE), ('s_cap4.png', 'Probably.', RED)]
for f, s, c in caps:
    im = layer(); put_lines(im, wrap(s, 5, CAP_W), 5, CAP_Y, c); im.save(f)
# end card
bg = Image.open('frames/A/00270.jpg').convert('RGB')
bg = bg.resize((int(bg.width * HH / bg.height), HH), Image.BILINEAR); x0 = (bg.width - W) // 2; bg = bg.crop((x0, 0, x0 + W, HH))
bg = ImageEnhance.Brightness(bg.filter(ImageFilter.GaussianBlur(24))).enhance(0.18).convert('RGBA')
y = put_lines(bg, ['THE GAME IS'], 6, 560, WHITE)
y = put_lines(bg, ['OUT TO', 'GET YOU'], 10, y + 20, GOLD, 16)
y = put_lines(bg, wrap('Build the cruellest dungeon you can.', 4, CAP_W), 4, y + 70, WHITE)
y = put_lines(bg, wrap('What could possibly go wrong?', 4, CAP_W), 4, y + 30, RED)
put_lines(bg, ['Play it on itch.io'], 4, y + 80, WHITE)
bg.convert('RGB').save('s_end.png')
# layout check frame: blurred cover background + game at full width + title + caption
f = Image.open('frames/C/00330.jpg').convert('RGB')
b = f.resize((int(f.width * HH / f.height), HH), Image.BILINEAR); x0 = (b.width - W) // 2
b = ImageEnhance.Brightness(b.crop((x0, 0, x0 + W, HH)).filter(ImageFilter.GaussianBlur(14))).enhance(0.35).convert('RGBA')
b.paste(f.resize((W, W // 2), Image.LANCZOS), (0, GAME_Y))
b.alpha_composite(Image.open('s_title.png')); b.alpha_composite(Image.open('s_cap2.png'))
b.convert('RGB').resize((540, 960)).save('s_look.jpg', quality=88)
print('ok')
