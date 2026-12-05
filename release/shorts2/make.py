# Shorts2 (2026-12-05, owner 13:19): three YouTube Shorts from the capture2.js frames, 1080x1920, 30 fps, game font (Ark Pixel, OFL).
#   A hidden: twist hidden, motion from frame 1, montage 6 s, loops (no still end card)
#   B reveal: twist shown on purpose (betrayal cutscene, card, climb); music switches at the throw
#   C song:   twist hidden; the lyrics of "Smile for the Spikes" as karaoke captions (word times from a speech-to-text pass),
#             cuts on the bar line after the test (152 bpm), no zoom pulse (owner 14:36)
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
# owner 14:43 "all three need Kaymuse on the throne to sell the objective": 1 s of hits as the hook, then the throne room (iris in 2x,
# push-in, her line typing; frames before the "Tap or press Enter" prompt), then the build montage
HOOK = clip('D', 95, 124)
THRONE = clip('I', 49, 72, 2.0) + clip('I', 73, 118)
CHOSEN = 'Another Hero. Another "chosen one".'

if 'A' in WHICH:
    # A: twist hidden. 1 s of hits, Kaymuse on her throne, montage 6 s from the drop, the test, loops back to the hits
    t1 = len(HOOK) / FPS; t2 = t1 + len(THRONE) / FPS; t3 = t2 + 6.0; t4 = t3 + 210 / FPS
    srcs = HOOK + THRONE + clip('C', 1, 360, 2.0) + clip('D', 41, 250)
    caps = [(0, t1, 'He deserves it.', WHITE, 5, CAP_Y), (t1, t2, CHOSEN, WHITE, 5, CAP_Y), (t2, t2 + 3.0, 'Build the cruellest dungeon you can.', WHITE, 5, CAP_Y),
            (t2 + 3.0, t3, 'Spikes. Turrets. Skeletons that never quit.', WHITE, 5, CAP_Y), (t3, t3 + 4.2, 'He deserves it.', WHITE, 5, CAP_Y),
            (t3 + 4.2, 99, 'Probably.', RED, 6, CAP_Y), (t3 + 4.2, 99, 'Free on itch.io & OpenGame', WHITE, 4, CAP_Y + 130), (t3 + 4.2, 99, 'Links on my channel', GOLD, 3, CAP_Y + 200)]
    render('A_twist_hidden', srcs, caps, 'full', music(SPIKES, DROP - t2))

if 'B' in WHICH:
    # B: twist reveal (owner asked). Hits, her throne, build, test, LOCK & ARM, the Blue Ranger's betrayal, the pit card, the climb
    pre = HOOK + THRONE; t1 = len(HOOK) / FPS; t2 = len(pre) / FPS
    mont = clip('C', 1, 360, 3.0); test = clip('D', 160, 239); lock = clip('E', 1, 40); walk = clip('F', 1, 60, 2.0); talk = clip('F', 65, 124)
    throw = clip('F', 161, 224); warm = clip('F', 255, 299); card = clip('F', 321, 350); climb = clip('H', 1, 200) + clip('G', 110, 199)
    srcs = pre + mont + test + lock + walk + talk + throw + warm + card + climb
    t3 = t2 + len(mont) / FPS; t4 = t3 + len(test) / FPS; t5 = t4 + len(lock) / FPS
    T_SW = t5 + (len(walk) + len(talk)) / FPS            # the throw starts: music switches here
    T_CL = T_SW + (len(throw) + len(warm) + len(card)) / FPS  # the climb starts
    caps = [(0, t1, 'He deserves it.', WHITE, 5, CAP_Y), (t1, t2, CHOSEN, WHITE, 5, CAP_Y), (t2, t3, 'Build a dungeon to kill the Hero.', WHITE, 5, CAP_Y),
            (t3, t4, 'Test it on him. He deserves it.', WHITE, 5, CAP_Y), (t4, t5, 'Send him in.', GOLD, 5, CAP_Y),
            (T_SW - 2.0, T_SW, '"Relax, Your Darkness. Go with the flow."', WHITE, 4, CAP_Y), (T_SW, T_SW + len(throw) / FPS, 'Wait.', RED, 6, CAP_Y),
            (T_SW + len(throw) / FPS, T_SW + (len(throw) + len(warm)) / FPS, '"Mm. Still warm."', WHITE, 5, CAP_Y),
            (T_SW + (len(throw) + len(warm)) / FPS, T_CL, 'He throws you down your own pit.', RED, 5, CAP_Y),
            (T_CL, T_CL + 3.4, 'Every trap you built...', WHITE, 5, CAP_Y), (T_CL + 3.4, T_CL + 6.67, '...was for you.', RED, 6, CAP_Y),
            (T_CL + 6.67, 99, 'Free on itch.io & OpenGame', WHITE, 4, CAP_Y), (T_CL + 6.67, 99, 'Links on my channel', GOLD, 3, CAP_Y + 70)]
    def aud(a, dur):
        return ['ffmpeg', '-v', 'error', '-y', '-ss', '%.3f' % (DROP - t2), '-t', '%.3f' % T_SW, '-i', SPIKES, '-ss', '0', '-t', '%.3f' % (dur - T_SW), '-i', CORON,
                '-filter_complex', '[0]afade=t=out:st=%.3f:d=0.12[a];[1]afade=t=out:st=%.3f:d=0.25[b];[a][b]concat=n=2:v=0:a=1' % (T_SW - 0.12, dur - T_SW - 0.25),
                '-c:a', 'aac', '-b:a', '192k', a]
    render('B_twist_reveal', srcs, caps, 'full', aud)

if 'C' in WHICH:
    # C: the first chorus of "Smile for the Spikes" (owner 14:18: captions are the lyrics). Words revealed as sung, the sung word in gold.
    # Word times: faster-whisper large-v3 on 41-58 s and medium on 38-70 s (release/shorts2/lyrics_times.json). Text: LYRICS below;
    # owner 14:40: the written lyrics (first chorus). Times: large-v3 words; line 3 from medium (8 words, matches the line)
    LYRICS = [
        (5, [('I', 42.26), ('am', 42.98), ('Kaymuse,', 43.60), ('and', 45.58), ('you', 46.00), ('will', 46.18), ('lose,', 46.42)]),
        (5, [('Every', 47.12), ('wall', 47.84), ('remembers', 48.40), ('how', 48.94), ('you', 49.36), ('fell.', 49.58)]),
        (5, [('Line', 50.28), ('up,', 51.18), ('Rangers,', 51.48), ('pick', 52.26), ('the', 52.36), ('way', 52.62), ('you', 52.80), ('bruise,', 53.04)]),
        (5, [('Your', 53.26), ('brave', 53.46), ('little', 53.88), ('hearts', 54.24), ('will', 54.70), ('break', 54.96), ('as', 55.32), ('well.', 55.82)]),
        (8, [('KAYMUSE!', 65.82)]),
        (8, [('SMILE', 66.23), ('FOR', 67.49), ('THE', 67.71), ('SPIKES!', 68.01)]),
    ]
    S0 = DROP - 6 * PER          # 41.833 s: the beat before "I am"
    NB = 70; END = S0 + NB * PER  # 69.47 s
    nfr = int(round(NB * PER * FPS))
    def lyric_line(t):
        # the line on screen at song time t: from its first word to the next line's first word (the last line to the end)
        cur = None
        for k, (sc, ws) in enumerate(LYRICS):
            nxt = LYRICS[k + 1][1][0][1] if k + 1 < len(LYRICS) else END + 1
            stop = min(nxt, ws[-1][1] + 2.2)
            if ws[0][1] <= t < stop: cur = (sc, ws)
        return cur
    def lay(sc, ws):
        # wrap words into lines no wider than CAP_W; returns [(word, x, y, start)]
        sp = tw(' ') * sc; lines, cur, wcur = [], [], 0
        for w, st in ws:
            ww = tw(w) * sc
            if cur and wcur + sp + ww > CAP_W: lines.append((cur, wcur)); cur, wcur = [], 0
            wcur += (sp if cur else 0) + ww; cur.append((w, st, ww))
        lines.append((cur, wcur)); out = []; y = CAP_Y
        for ln, lw in lines:
            x = (W - lw) // 2
            for w, st, ww in ln: out.append((w, x, y, st)); x += ww + sp
            y += (FH + 2) * sc + 14
        return out
    _lay = {}
    def karaoke(im, t):
        st = S0 + t; cur = lyric_line(st)
        if cur:
            k = id(cur[1])
            if k not in _lay: _lay[k] = lay(*cur)
            placed = [p for p in _lay[k] if p[3] <= st]
            for j, (w, x, y, s0) in enumerate(placed):
                im.alpha_composite(text_img(w, cur[0], GOLD if j == len(placed) - 1 else WHITE), (x, y))
        if st >= 68.6:
            put_lines(im, ['Free on itch.io & OpenGame'], 4, CAP_Y + 330, WHITE); put_lines(im, ['Links on my channel'], 3, CAP_Y + 400, GOLD)
    # owner 14:36 "don't pop at every frame": no zoom pulse; after the test, one cut per bar (4 beats) between longer hit stretches
    hits = [(95, 141), (200, 246), (118, 164), (230, 276), (136, 182), (160, 206), (100, 146), (244, 290), (120, 166), (210, 256)]
    # owner 14:43: Kaymuse on her throne while she sings "I am Kaymuse,"; montage to "how you fell."; the test from "Line up, Rangers"
    T_MONT, T_TEST = 45.58, 50.12; T_HITS = T_TEST + 7.0
    srcs = []
    for k in range(nfr):
        t = k / FPS; st = S0 + t; b = int(t / PER); u = t - b * PER
        if st < T_MONT:      # the tower window zoom into her throne room, her line typing
            srcs.append(('I', min(118, 25 + int((st - S0) / (T_MONT - S0) * 94))))
        elif st < T_TEST:    # "and you will lose, Every wall remembers how you fell": the build montage
            srcs.append(('C', min(360, 1 + int((st - T_MONT) / (T_TEST - T_MONT) * 360))))
        elif st < T_HITS:    # "Line up, Rangers ... break as well": the test, 1x
            srcs.append(('D', min(250, 41 + int((st - T_TEST) * FPS))))
        else:                # a hit stretch per bar to the end, cut on the bar line
            tb = st - T_HITS; bar = int(tb / (4 * PER)); ub = tb - bar * 4 * PER
            a0, a1 = hits[bar % len(hits)]; srcs.append(('D', min(a1, a0 + int(ub * FPS))))
    zoomf = None
    class _K:
        pass
    # karaoke draws through compose's extra hook: wrap compose for this render
    _compose = compose
    def compose(src, t, caps, title, zoom=1.0, extra=None):
        return _compose(src, t, caps, title, zoom, karaoke)
    render('C_lyrics', srcs, [], 'full', music(SPIKES, S0), zoomf)
