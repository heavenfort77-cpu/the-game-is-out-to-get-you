# gameplay1 (2026-12-07, owner 14:54 "generate this as a gameplay to post on YouTube short, youtube and tiktok"; footage "mixed",
# twist "Reveal everywhere"). Sources: the owner's phone recording (old build: shows Erase; used for intro, Test on Hero, LOCK & ARM,
# the betrayal, the climb and the death card) + capture_build.js frames from the current build (the build montage: Remove, fit tiles).
#   V: vertical 1080x1920 for YouTube Shorts and TikTok (one file), about 36 s, music beds, loops back to its opener.
#   Y: YouTube 1920x1080, about 2.5 min, the recording's own game audio (music bed under the captured build montage).
# usage: python3 make.py <recording.mp4> <capture dir with C/> <out dir> [V] [Y]
import sys, os, re, subprocess
import numpy as np
from PIL import Image, ImageEnhance, ImageFilter
REC, CAP, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
WHICH = sys.argv[4:] or ['V', 'Y']
REPO = '/home/claude/the-game-is-out-to-get-you/builds/e4b'
H = open(REPO + '/index.html').read()
m = re.search(r'"font":\{"first":(\d+),"h":(\d+),"w":\[([0-9,]+)\]', H)
FIRST, FH, WS = int(m.group(1)), int(m.group(2)), [int(x) for x in m.group(3).split(',')]
ATL = Image.open(REPO + '/assets/font_ark10.png').convert('RGBA')
OFF = [0]
for w in WS: OFF.append(OFF[-1] + w)
FPS = 30
# the game canvas inside the phone recording (2340x1080; a grey Chrome bar sits above it)
CROP = (228, 90, 1980, 990)
WHITE, RED, GOLD = (240, 232, 220), (255, 51, 85), (240, 184, 72)
SPIKES = REPO + '/music/smile_for_the_spikes.mp3'
CORON = REPO + '/music/a_hollow_coronation.mp3'
# the drop of Smile for the Spikes (shorts2 beat grid)
DROP = 44.202

def tw(s): return sum(WS[ord(c) - FIRST] for c in s)
_tc = {}
def text_img(s, scale, rgb):
    k = (s, scale, rgb)
    if k in _tc: return _tc[k]
    im = Image.new('RGBA', (max(1, tw(s)), FH), (0, 0, 0, 0)); x = 0
    for ch in s:
        i = ord(ch) - FIRST; im.alpha_composite(ATL.crop((OFF[i], 0, OFF[i] + WS[i], FH)), (x, 0)); x += WS[i]
    col = Image.new('RGBA', im.size, rgb + (255,)); col.putalpha(im.split()[3])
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
def put_lines(im, lines, scale, y, rgb, W, gap=10):
    for ln in lines:
        t = text_img(ln, scale, rgb); im.alpha_composite(t, ((W - t.width) // 2, y)); y += t.height + gap
    return y

# ---- sources: each yields PIL frames at 30 fps ----
def rec(t0, t1, speed=1.0):
    # recording t0..t1 (s), game canvas only, played at speed
    n = int(round((t1 - t0) * FPS / speed)); x, y, w, h = CROP
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-ss', '%.3f' % t0, '-t', '%.3f' % (t1 - t0 + 0.2), '-i', REC, '-vf',
                          'crop=%d:%d:%d:%d,fps=%.4f' % (w, h, x, y, FPS / speed), '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE)
    last = None
    for _ in range(n):
        b = p.stdout.read(w * h * 3)
        if len(b) == w * h * 3: last = Image.frombuffer('RGB', (w, h), b)
        yield last
    p.stdout.close(); p.wait()
def cap(a, b, speed=1.0):
    n = int(round((b - a + 1) / speed))
    for k in range(n): yield Image.open(os.path.join(CAP, 'C', '%05d.jpg' % min(b, a + int(k * speed)))).convert('RGB')
def hold(t, secs):
    f = next(rec(t, t + 0.1));
    for _ in range(int(round(secs * FPS))): yield f
def seq_len(parts): return sum(p[1] for p in parts)
def P(gen, secs): return (gen, secs)

def bg_blur(f, W, HH):
    small = f.resize((W // 8, int(W // 8 * f.height / f.width)), Image.BILINEAR)
    sw = W // 8; sh = HH // 8
    k = max(sw / small.width, sh / small.height); s2 = small.resize((int(small.width * k) + 1, int(small.height * k) + 1), Image.BILINEAR)
    s2 = s2.crop(((s2.width - sw) // 2, (s2.height - sh) // 2, (s2.width - sw) // 2 + sw, (s2.height - sh) // 2 + sh))
    return ImageEnhance.Brightness(s2.filter(ImageFilter.GaussianBlur(3))).enhance(0.33).resize((W, HH), Image.BILINEAR).convert('RGBA')

def encode(name, W, HH, parts, overlay, audio_cmd):
    os.makedirs(OUT, exist_ok=True)
    tmp = os.path.join(OUT, name + '_v.mp4'); out = os.path.join(OUT, name + '.mp4')
    enc = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', '%dx%d' % (W, HH), '-r', str(FPS), '-i', '-',
                            '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', tmp], stdin=subprocess.PIPE)
    k = 0
    for gen, _ in parts:
        for f in gen:
            enc.stdin.write(overlay(f, k / FPS).convert('RGB').tobytes()); k += 1
    enc.stdin.close(); enc.wait()
    dur = k / FPS; aud = os.path.join(OUT, name + '_a.m4a')
    subprocess.run(audio_cmd(aud, dur), check=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', tmp, '-i', aud, '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', out], check=True)
    os.remove(tmp); os.remove(aud)
    print(name, '%.2f s' % dur, k, 'frames ->', out)

if 'V' in WHICH:
    W, HH = 1080, 1920
    # Shorts / TikTok safe area: captions centred, <= 860 px wide, above y 1560
    GAME_Y, CAP_Y, CAP_W = 690, 1290, 860
    parts = [P(rec(73.0, 74.5), 1.5),                 # hook: the dummy Hero in her lantern rings
             P(rec(0.65, 4.0), 3.35),                 # Kaymuse on her throne, her line typing
             P(cap(1, 360, 3.0), 4.0),                # build montage from the current build, 3x
             P(rec(74.5, 78.5), 4.0),                 # Test on Hero
             P(rec(152.9, 153.9), 1.0),               # LOCK & ARM window
             P(rec(153.9, 155.9, 2.0), 1.0),          # the Blue Ranger walks up, 2x
             P(rec(155.9, 163.8), 7.9),               # "Relax, Your Darkness." the throw, "Mm. Still warm."
             P(rec(164.0, 165.4), 1.4),               # imps card
             P(rec(181.0, 185.0), 4.0),               # her own imps hop at her
             P(rec(226.0, 231.0), 5.0),               # her own lantern rings
             P(rec(249.6, 251.1), 1.5),               # killed in her own room (card 250.7-251.15 by direct seeks; the file is VFR)
             P(hold(250.95, 1.9), 1.9)]               # the death card held
    T = [0]
    for p in parts: T.append(T[-1] + p[1])
    T_SW = T[6] + 2.1                                 # the throw (recording 158.0): music switches
    caps = [(T[0], T[1], 'He deserves it.', WHITE), (T[1], T[2], 'Another Hero. Another "chosen one".', WHITE),
            (T[2], T[3], 'Build a dungeon to kill the Hero.', WHITE), (T[3], T[4], 'Test it on him. He deserves it.', WHITE),
            (T[4], T[5], 'Send him in.', GOLD), (T[6] - 0.4, T_SW, 'Relax, Your Darkness. Go with the flow.', WHITE),
            (T[6] + 5.6, T[7], 'Mm. Still warm.', WHITE), (T[7], T[8], "Your imps don't know you without the crown.", WHITE),
            (T[8], T[9], 'Every trap you built...', WHITE), (T[9], T[10], '...was for you.', RED),
            (T[10], T[12], 'Killed by your own creation.', RED)]
    ends = [(T[10] + 0.6, T[12], 'Free on itch.io & OpenGame', WHITE, 4, CAP_Y + 190), (T[10] + 0.6, T[12], 'Links on my profile', GOLD, 3, CAP_Y + 260)]
    def ov(f, t):
        bg = bg_blur(f, W, HH)
        g = f.resize((W, W // 2), Image.LANCZOS); bg.paste(g, (0, GAME_Y))
        put_lines(bg, ['THE GAME IS'], 5, 300, WHITE, W); put_lines(bg, ['OUT TO GET YOU'], 7, 390, GOLD, W)
        for (a, b, s, rgb) in caps:
            if a <= t < b: put_lines(bg, wrap(s, 5, CAP_W), 5, CAP_Y, rgb, W)
        for (a, b, s, rgb, sc, y) in ends:
            if a <= t < b: put_lines(bg, [s], sc, y, rgb, W)
        return bg
    def aud(a, dur):
        t2 = T[2]
        return ['ffmpeg', '-v', 'error', '-y', '-ss', '%.3f' % (DROP - t2), '-t', '%.3f' % T_SW, '-i', SPIKES, '-t', '%.3f' % (dur - T_SW), '-i', CORON,
                '-filter_complex', '[0]afade=t=out:st=%.3f:d=0.2[a];[1]afade=t=in:d=0.2,afade=t=out:st=%.3f:d=0.4[b];[a][b]concat=n=2:v=0:a=1,loudnorm=I=-14:TP=-1.5:LRA=11[o]'
                % (T_SW - 0.2, dur - T_SW - 0.4), '-map', '[o]', '-ar', '48000', '-c:a', 'aac', '-b:a', '192k', a]
    encode('The Game Is Out To Get You - Gameplay Short (vertical)', W, HH, parts, ov, aud)

if 'Y' in WHICH:
    W, HH = 1920, 1080
    segs = [('rec', 0.65, 5.41), ('cap', 0, 12.0), ('rec', 70.4, 82.41), ('rec', 128.8, 140.81), ('rec', 152.84, 251.1), ('hold', 250.95, 3.5)]
    parts = []
    for s in segs:
        if s[0] == 'rec': parts.append(P(rec(s[1], s[2]), s[2] - s[1]))
        elif s[0] == 'cap': parts.append(P(cap(1, 360), 12.0))
        else: parts.append(P(hold(s[1], s[2]), s[2]))
    T = [0]
    for p in parts: T.append(T[-1] + p[1])
    def ov(f, t):
        bg = bg_blur(f, W, HH)
        if t >= T[5]: f = ImageEnhance.Brightness(f).enhance(0.1)
        g = f.resize((W, W // 2), Image.LANCZOS); bg.paste(g, (0, (HH - W // 2) // 2))
        if t < 3.2: put_lines(bg, ['THE GAME IS'], 6, 150, WHITE, W); put_lines(bg, ['OUT TO GET YOU'], 9, 250, GOLD, W)
        if t >= T[5] + 0.3:
            put_lines(bg, ['THE GAME IS'], 6, 250, WHITE, W); put_lines(bg, ['OUT TO GET YOU'], 9, 350, GOLD, W)
            put_lines(bg, ['Free on itch.io & OpenGame'], 5, 620, WHITE, W); put_lines(bg, ['Links in the description'], 4, 720, GOLD, W)
        return bg
    def aud(a, dur):
        # the recording's game audio for its parts (each faded 40 ms at the cut), the music file under the captured montage (level
        # matched by loudnorm on the whole), the end card on the recording's next 3.5 s faded out
        ins, fl, k = [], [], 0
        for s in segs:
            if s[0] == 'rec': ins += ['-ss', '%.3f' % s[1], '-t', '%.3f' % (s[2] - s[1]), '-i', REC]; d = s[2] - s[1]
            elif s[0] == 'cap': ins += ['-ss', '%.3f' % (DROP - 0.5), '-t', '12', '-i', SPIKES]; d = 12.0
            else: ins += ['-ss', '%.3f' % 251.1, '-t', '%.3f' % s[2], '-i', REC]; d = s[2]
            fo = 1.5 if s[0] == 'hold' else 0.04
            # measured: music file from 43.7 s mean -11.9 dB, recording 65.85-81.85 s mean -29.3 dB (whole file -26.7)
            vol = ',volume=-16dB' if s[0] == 'cap' else ''
            fl.append('[%d:a]aresample=48000,aformat=channel_layouts=stereo,afade=t=in:d=0.04,afade=t=out:st=%.3f:d=%.3f%s[s%d]' % (k, d - fo, fo, vol, k)); k += 1
        fc = ';'.join(fl) + ';' + ''.join('[s%d]' % i for i in range(k)) + 'concat=n=%d:v=0:a=1,loudnorm=I=-14:TP=-1.5:LRA=11[o]' % k
        return ['ffmpeg', '-v', 'error', '-y'] + ins + ['-filter_complex', fc, '-map', '[o]', '-ar', '48000', '-c:a', 'aac', '-b:a', '192k', a]
    encode('The Game Is Out To Get You - Gameplay (YouTube)', W, HH, parts, ov, aud)
