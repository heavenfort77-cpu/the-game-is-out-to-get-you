# exact1 colour-blind sample (not in the game): her spike tell, his tell now, his tell proposed (a row of 5 dots under his crown, so the
# shape differs, not only the colour), on a floor tile at play size (3x), in normal vision, deutan, protan, tritan and greyscale.
# Usage: python3 tools/exact1/cb_tell_sample.py <beat frame png from the game at 3x> <out png>
import sys
import numpy as np
from PIL import Image
ATLAS = 'assets/dungeon2_atlas.png'
im = Image.open(ATLAS).convert('RGBA')
her = im.crop((64, 176, 80, 200)); his = im.crop((96, 176, 112, 200))
a = np.asarray(his).copy(); dot = a[9:13, 2:4].copy(); new = np.zeros_like(a)
# five 2x4 dots in one row (x 1, 4, 7, 10, 13), rows 15-18: the crown's five points rise from here
for x in (1, 4, 7, 10, 13): new[15:19, x:x + 2] = dot
hisNew = Image.fromarray(new)
frame = Image.open(sys.argv[1]).convert('RGB')
# a floor tile of the room, 16 x 24 logical (the sprite's box), from the game's own frame at 3x
floor = frame.crop((2 * 48 + 48 * 13, 48 * 9 + 48 - 24, 2 * 48 + 48 * 13 + 48, 48 * 9 + 48 + 48)).resize((16, 24), Image.NEAREST)
def tile(s):
    t = floor.copy().convert('RGBA'); t.alpha_composite(s); return t.convert('RGB').resize((48, 72), Image.NEAREST)
row = [tile(her), tile(his), tile(hisNew)]
M = {'normal': np.eye(3),
     'deutan': np.array([[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.011820, 0.042940, 0.968881]]),
     'protan': np.array([[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]]),
     'tritan': np.array([[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.303900]])}
def lin(c): c = c / 255.0; return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
def srgb(c): c = np.clip(c, 0, 1); return (np.where(c <= 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055) * 255).astype(np.uint8)
def sim(img, k):
    x = lin(np.asarray(img).astype(float))
    if k == 'grey': g = srgb(x @ np.array([0.2126, 0.7152, 0.0722])); return Image.fromarray(np.stack([g] * 3, -1))
    return Image.fromarray(srgb(x @ M[k].T))
out = Image.new('RGB', (3 * 48 + 4 * 8, 5 * 72 + 4 * 8), (12, 9, 16))
for j, k in enumerate(['normal', 'deutan', 'protan', 'tritan', 'grey']):
    for i, t in enumerate(row): out.paste(sim(t, k), (i * 56, j * 80))
out.resize((out.width * 2, out.height * 2), Image.NEAREST).save(sys.argv[2])
print('columns: her tell | his tell now | his tell proposed; rows: normal, deutan, protan, tritan, grey')
