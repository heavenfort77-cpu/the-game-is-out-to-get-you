# Shorts2 (2026-12-05, owner 13:19): three YouTube Shorts from the capture2.js frames, 1080x1920, 30 fps, game font (Ark Pixel, OFL).
#   A hidden: twist hidden, motion from frame 1, montage 6 s, loops (no still end card)
#   B reveal: twist shown on purpose (betrayal cutscene, card, climb); music switches at the throw
#   C song:   twist hidden; cuts, zoom pulses and one-word captions on the beat of "Smile for the Spikes" (152 bpm)
# usage: python3 make.py <frames dir> <out dir> [A|B|C ...]
import sys, os, re, math, subprocess
import numpy as np
from PIL import Image, ImageEnhance, ImageFilter
FR, OUT = sys.argv[1], sys.argv[2]
WHICH = sys.argv[3:] or ['A', 'B', 'C']
REPO = '/home/claude/the-game-is-out-to-get-you/builds/e4b'
H = open(REPO + '/index.html').read()
m = re.search(r'"font":\{"first":(\d+),"h":(\d+),"w":\[([0-9,]+)\]', H)
FIRST, FH, WS = int(m.group(1)), int(m.group(2)), [int(x) for x in m.group(3).split(',')]
ATL = Image.open(REPO + '/assets/font_ark10.png').convert('RGBA')
OFF = [0]
for w in WS: OFF.append(OFF[-1] + w)
W, HH, FPS = 1080, 1920, 30
# Shorts safe area: captions centred, <= 860 px wide, above y 1560 (player buttons and title bar below / right)
GAME_Y, CAP_Y, CAP_W = 690, 1290, 860
WHITE, RED, GOLD = (240, 232, 220), (255, 51, 85), (240, 184, 72)
SPIKES = REPO + '/music/smile_for_the_spikes.mp3'
CORON = REPO + '/music/a_hollow_coronation.mp3'
# beat grid of Smile for the Spikes measured from the track (onset flux): 151.99 bpm, a beat at 44.202 s (the drop)
PER, DROP = 0.3948, 44.202

def tw(s): return sum(WS[ord(c) - FIRST] for c in s)
_tc = {}
def text_img(s, scale, rgb):
    k = (s, scale, rgb)
    if k in _tc: return _tc[k]
    im = Image.new('RGBA', (max(1, tw(s)), FH), (0, 0, 0, 0)); x = 0
    for ch in s:
        i = ord(ch) - FIRST; im.alpha_composite(ATL.crop((OFF[i], 0, OFF[i] + WS[i], FH)), (x, 0)); x += WS[i]
    col = Image.new('RGBA', im.size, rgb + (255,)); col.putalpha(im.split()[3])
    # 1 px dark outline at native size keeps captions readable over bright frames
    sh = Image.new('RGBA', (im.width + 2, FH + 2), (0, 0, 0, 0)); a = im.split()[3]
    blk = Image.new('RGBA', im.size, (10, 8, 14, 255)); blk.putalpha(a)
    for dx, dy in ((0, 1), (2, 1), (1, 0), (1, 2)): sh.alpha_composite(blk, (dx, dy))
    sh.alpha_composite(col, (1, 1))
    out = sh.resize((sh.width * scale, sh.height * scale), Image.NEAREST); _tc[k] = out; return out
def wrap(s, scale, maxw):
    if tw(s) * scale <= maxw: return [s]
    w = s.split(' '); best = None
    for i in range(1, len(w)):
        a, b = ' '.join(w[:i]), ' '.join(w[i:]); mm = max(tw(a), tw(b)) * scale
        if mm <= maxw and (best is None or mm < best[0]): best = (mm, [a, b])
    return best[1] if best else [s]
def put_lines(im, lines, scale, y, rgb, gap=10):
    for ln in lines:
        t = text_img(ln, scale, rgb); im.alpha_composite(t, ((W - t.width) // 2, y)); y += t.height + gap
    return y

_fc = {}
def frame(seg, i):
    k = (seg, i)
    if k not in _fc:
        if len(_fc) > 64: _fc.clear()
        _fc[k] = Image.open(os.path.join(FR, seg, '%05d.jpg' % i)).convert('RGB')
    return _fc[k]
def clip(seg, a, b, speed=1.0):
    # source frames a..b inclusive, played at speed
    n = int(round((b - a + 1) / speed)); return [(seg, min(b, a + int(k * speed))) for k in range(n)]

def compose(src, t, caps, title, zoom=1.0, extra=None):
    f = frame(*src)
    small = f.resize((240, 120), Image.BILINEAR)
    bw = int(240 * 1920 / 120)
    bg = small.resize((bw // 4, 480), Image.BILINEAR).crop(((bw // 4 - 270) // 2, 0, (bw // 4 - 270) // 2 + 270, 480))
    bg = ImageEnhance.Brightness(bg.filter(ImageFilter.GaussianBlur(4))).enhance(0.33).resize((W, HH), Image.BILINEAR).convert('RGBA')
    gw = int(W * zoom); gh = gw // 2
    g = f.resize((gw, gh), Image.LANCZOS if zoom == 1.0 else Image.BILINEAR)
    bg.paste(g, ((W - gw) // 2, GAME_Y + (W // 2 - gh) // 2))
    if title == 'full':
        put_lines(bg, ['THE GAME IS'], 5, 300, WHITE); put_lines(bg, ['OUT TO GET YOU'], 7, 390, GOLD)
    elif isinstance(title, tuple):
        a, b = title
        if a: put_lines(bg, [a], 5, 300, WHITE)
        if b: put_lines(bg, [b], 7, 390, GOLD)
    for (t0, t1, s, rgb, sc, y) in caps:
        if t0 <= t < t1: put_lines(bg, wrap(s, sc, CAP_W), sc, y, rgb)
    if extra: extra(bg, t)
    return bg.convert('RGB')

def render(name, srcs, caps, title, audio_cmd, zoomf=None):
    os.makedirs(OUT, exist_ok=True)
    tmp = os.path.join(OUT, name + '_v.mp4'); out = os.path.join(OUT, name + '.mp4')
    enc = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', '%dx%d' % (W, HH), '-r', str(FPS), '-i', '-',
                            '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', tmp], stdin=subprocess.PIPE)
    for k, s in enumerate(srcs):
        t = k / FPS; ttl = title(t) if callable(title) else title
        enc.stdin.write(compose(s, t, caps, ttl, zoomf(t) if zoomf else 1.0).tobytes())
    enc.stdin.close(); enc.wait()
    dur = len(srcs) / FPS
    aud = os.path.join(OUT, name + '_a.m4a')
    subprocess.run(audio_cmd(aud, dur), check=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', tmp, '-i', aud, '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', out], check=True)
    os.remove(tmp); os.remove(aud)
    print(name, '%.2f s' % dur, len(srcs), 'frames ->', out)

def music(path, start, fade_in=0.0):
    def cmd(aud, dur):
        af = 'afade=t=out:st=%.3f:d=0.25' % (dur - 0.25)
        if fade_in: af = 'afade=t=in:d=%.2f,' % fade_in + af
        return ['ffmpeg', '-v', 'error', '-y', '-ss', '%.3f' % start, '-t', '%.3f' % dur, '-i', path, '-af', af, '-c:a', 'aac', '-b:a', '192k', aud]
    return cmd

OPEN = clip('D', 95, 155)  # the dummy Hero walking into turret fire, a skeleton and the spikes (hits 0 -> 2)

if 'A' in WHICH:
    # A: twist hidden. 2 s of hits before the drop, montage 6 s on the drop, the test, loops back to the opener
    srcs = OPEN + clip('C', 1, 360, 2.0) + clip('D', 41, 250)
    caps = [(0, 2.0, 'He deserves it.', WHITE, 5, CAP_Y), (2.0, 5.0, 'Build the cruellest dungeon you can.', WHITE, 5, CAP_Y),
            (5.0, 8.0, 'Spikes. Turrets. Skeletons that never quit.', WHITE, 5, CAP_Y), (8.0, 12.2, 'He deserves it.', WHITE, 5, CAP_Y),
            (12.2, 99, 'Probably.', RED, 6, CAP_Y), (12.2, 99, 'Play it on itch.io', WHITE, 4, CAP_Y + 130)]
    render('A_twist_hidden', srcs, caps, 'full', music(SPIKES, DROP - 2.0))

if 'B' in WHICH:
    # B: twist reveal (owner asked). Build, test, LOCK & ARM, the Blue Ranger's betrayal, the pit card, the climb through her own traps
    srcs = (OPEN + clip('C', 1, 360, 3.0) + clip('D', 160, 239) + clip('E', 1, 40) + clip('F', 1, 60, 2.0) + clip('F', 65, 124)
            + clip('F', 161, 224) + clip('F', 255, 299) + clip('F', 321, 350) + clip('H', 1, 200) + clip('G', 110, 199))
    T_SW = (len(OPEN) + 120 + 80 + 40 + 30 + 60) / FPS  # the throw starts: music switches here
    T_CL = T_SW + (64 + 45 + 30) / FPS                   # the climb starts
    caps = [(0, 2.0, 'Build a dungeon to kill the Hero.', WHITE, 5, CAP_Y), (2.0, 6.0, 'Spikes. Turrets. Skeletons.', WHITE, 5, CAP_Y),
            (6.0, 8.67, 'He deserves it.', WHITE, 5, CAP_Y), (8.67, 10.0, 'Send him in.', GOLD, 5, CAP_Y),
            (T_SW - 2.0, T_SW, '"Relax, Your Darkness. Go with the flow."', WHITE, 4, CAP_Y), (T_SW, T_SW + 64 / FPS, 'Wait.', RED, 6, CAP_Y),
            (T_SW + 64 / FPS, T_SW + 109 / FPS, '"Mm. Still warm."', WHITE, 5, CAP_Y), (T_SW + 109 / FPS, T_CL, 'He throws you down your own pit.', RED, 5, CAP_Y),
            (T_CL, T_CL + 3.4, 'Every trap you built...', WHITE, 5, CAP_Y), (T_CL + 3.4, T_CL + 6.67, '...was for you.', RED, 6, CAP_Y),
            (T_CL + 6.67, 99, 'Play it on itch.io', WHITE, 4, CAP_Y)]
    def aud(a, dur):
        return ['ffmpeg', '-v', 'error', '-y', '-ss', '%.3f' % (DROP - 2.0), '-t', '%.3f' % T_SW, '-i', SPIKES, '-ss', '0', '-t', '%.3f' % (dur - T_SW), '-i', CORON,
                '-filter_complex', '[0]afade=t=out:st=%.3f:d=0.12[a];[1]afade=t=out:st=%.3f:d=0.25[b];[a][b]concat=n=2:v=0:a=1' % (T_SW - 0.12, dur - T_SW - 0.25),
                '-c:a', 'aac', '-b:a', '192k', a]
    render('B_twist_reveal', srcs, caps, 'full', aud)

if 'C' in WHICH:
    # C: on the beat. 13 bars of 4 beats from the drop; one caption word per beat; cut and zoom pulse on every beat
    NB = 52; beat = lambda k: k * PER
    nfr = int(round(NB * PER * FPS))
    hits = [(95, 108), (118, 131), (136, 149), (100, 113), (122, 135), (262, 275), (276, 289), (140, 153)]
    srcs = []
    for k in range(nfr):
        t = k / FPS; b = int(t / PER); u = t - b * PER
        if b < 8 or b >= 40:  # bars 1-2 and 11-13: a hit window per beat
            a0, a1 = hits[b % len(hits)]; srcs.append(('D', min(a1, a0 + int(u * FPS))))
        elif b < 24:          # bars 3-6: the montage, 360 frames over 16 beats
            srcs.append(('C', min(360, 1 + int((t - beat(8)) / (16 * PER) * 360))))
        else:                 # bars 7-10: the test, 210 frames over 16 beats
            srcs.append(('D', min(250, 41 + int((t - beat(24)) / (16 * PER) * 210))))
    # bars 1-2: the title band builds word by word on the beat (no caption words there)
    words = {8: 'BUILD', 9: 'THE', 10: 'CRUELLEST', 11: 'DUNGEON', 12: 'SPIKES.', 13: 'TURRETS.', 14: 'SKELETONS.', 15: 'TAR.',
             16: 'ONE', 17: 'DUNGEON', 18: 'ONE', 19: 'HERO', 20: 'TEST', 21: 'IT', 22: 'ON', 23: 'HIM.',
             24: 'HE', 25: 'DESERVES', 26: 'IT.', 28: 'EVERY', 29: 'SINGLE', 30: 'HIT.', 32: 'HE', 33: 'DESERVES', 34: 'IT.',
             36: 'PROBABLY.', 44: 'PLAY', 45: 'IT ON', 46: 'ITCH.IO'}
    caps = []
    for b, s in words.items():
        # a word holds 1 beat (PROBABLY. a bar, the itch line to the end) and never past the next word
        hold = 4 if s == 'PROBABLY.' else (NB - b if b == 46 else 1)
        nxt = min([k for k in words if k > b], default=NB)
        col = RED if s == 'PROBABLY.' else (GOLD if b >= 44 else WHITE)
        caps.append((beat(b), beat(min(b + hold, nxt)) - 0.001, s, col, 10, CAP_Y))
    def title(t):
        b = int(t / PER)
        if b >= 8: return 'full'
        top = ' '.join(w for i, w in ((0, 'THE'), (1, 'GAME'), (2, 'IS')) if b >= i)
        bot = ' '.join(w for i, w in ((4, 'OUT'), (5, 'TO'), (6, 'GET'), (7, 'YOU')) if b >= i)
        return (top, bot)
    def zoomf(t):
        u = t - int(t / PER) * PER
        return 1.0 + 0.07 * math.exp(-u / 0.10)
    render('C_on_the_beat', srcs, caps, title, music(SPIKES, DROP), zoomf)
