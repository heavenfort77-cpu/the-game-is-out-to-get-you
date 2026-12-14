#!/usr/bin/env python3
# fix2b: the Hero's lines in Piper en_US-john-medium through the h2 chain recorded in tools/voice2/hero_lines.json:
# length 1.0, rubberband pitch 1.08 formant preserved, highpass 120, treble +5 dB at 3 kHz, loudnorm -17 / -1.8. Usage: render_hero.py <model.onnx> <out dir> name=text ...
import sys, os, subprocess, wave
from piper import PiperVoice
from piper.config import SynthesisConfig
model, OUT = sys.argv[1], sys.argv[2]; os.makedirs(OUT, exist_ok=True)
v = PiperVoice.load(model)
CHAIN = "aresample=44100,rubberband=pitch=1.08:formant=preserved,highpass=f=120,treble=g=5:f=3000,loudnorm=I=-17:TP=-1.8,aresample=44100"
for arg in sys.argv[3:]:
    name, text = arg.split('=', 1)
    raw = os.path.join(OUT, name + '_raw.wav')
    with wave.open(raw, 'wb') as w: v.synthesize_wav(text, w, syn_config=SynthesisConfig(length_scale=1.0))
    mp3 = os.path.join(OUT, name + '.mp3')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', raw, '-af', CHAIN, '-ac', '1', '-b:a', '96k', mp3], check=True, stdin=subprocess.DEVNULL)
    os.remove(raw)
    d = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', mp3], capture_output=True, text=True).stdout)
    print(name, round(d, 2), flush=True)
