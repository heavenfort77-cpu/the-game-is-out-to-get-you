# captions and end card in the game's own font (Ark Pixel, OFL; atlas from the build), nearest-neighbour scaled
import re, json
from PIL import Image, ImageEnhance
H = open('/home/claude/the-game-is-out-to-get-you/builds/e4b/index.html').read()
m = re.search(r'"font":\{"first":(\d+),"h":(\d+),"w":\[([0-9,]+)\]', H)
FIRST, FH, WS = int(m.group(1)), int(m.group(2)), [int(x) for x in m.group(3).split(',')]
ATL = Image.open('/home/claude/the-game-is-out-to-get-you/builds/e4b/assets/font_ark10.png').convert('RGBA')
OFF = [0]
for w in WS: OFF.append(OFF[-1] + w)
def text_img(s, scale, rgb):
    w = sum(WS[ord(ch) - FIRST] for ch in s)
    im = Image.new('RGBA', (w, FH), (0, 0, 0, 0)); x = 0
    for ch in s:
        i = ord(ch) - FIRST; g = ATL.crop((OFF[i], 0, OFF[i] + WS[i], FH)); im.alpha_composite(g, (x, 0)); x += WS[i]
    a = im.split()[3]; col = Image.new('RGBA', im.size, rgb + (255,)); col.putalpha(a)
    return col.resize((w * scale, FH * scale), Image.NEAREST)
def bar(lines, path, scale=4):
    im = Image.new('RGBA', (1920, 184), (0, 0, 0, 0)); ims = [text_img(s, scale, c) for s, c in lines]
    tot = sum(t.width for t in ims) + 6 * scale * (len(ims) - 1); x = (1920 - tot) // 2
    for t in ims: im.alpha_composite(t, (x, (184 - t.height) // 2)); x += t.width + 6 * scale
    im.save(path)
WHITE, RED, GOLD = (240, 232, 220), (255, 51, 85), (240, 184, 72)
print('atlas', ATL.size, 'sum widths', OFF[-1])
bar([('You are Kaymuse, the Demon Lord.', WHITE)], 'cap1.png')
bar([('Spikes. Turrets. Skeletons that never quit.', WHITE)], 'cap2.png')
bar([('Spend every point of cruelty you have.', WHITE)], 'cap3.png')
bar([('He deserves it.', WHITE)], 'cap4.png')
bar([('Probably.', RED)], 'cap5.png')
# end card: the title art darkened, then the lines
bg = Image.open('frames/A/00270.jpg').convert('RGB'); from PIL import ImageFilter
bg = ImageEnhance.Brightness(bg.filter(ImageFilter.GaussianBlur(10))).enhance(0.22)
card = Image.new('RGB', (1920, 1080), (0, 0, 0)); card.paste(bg, (128, 64))
card = card.convert('RGBA')
def center(t, y): card.alpha_composite(t, ((1920 - t.width) // 2, y))
center(text_img('THE GAME IS', 5, WHITE), 300)
center(text_img('OUT TO GET YOU', 9, GOLD), 400)
center(text_img('Build the cruellest dungeon you can.', 4, WHITE), 620)
center(text_img('What could possibly go wrong?', 4, RED), 700)
center(text_img('Play it on itch.io', 3, WHITE), 860)
card.convert('RGB').save('endcard.png')
# preview: build frame + caption at full size
f = Image.new('RGB', (1920, 1080), (0, 0, 0)); f.paste(Image.open('frames/C/00330.jpg'), (128, 64)); f = f.convert('RGBA'); f.alpha_composite(Image.open('cap2.png'), (0, 896)); f.convert('RGB').save('look2.jpg', quality=90)
