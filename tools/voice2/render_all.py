#!/usr/bin/env python3
# voice2 (owner 2026-12-14 00:55 "Nicole"): Kaymuse's lines in Kokoro af_nicole, speed 0.88 (the approved sample E), through the game's chain.
# Usage: python3 render_all.py lines.json <out dir>
import sys, os, json, subprocess
import soundfile as sf
from kokoro_onnx import Kokoro
HERE = os.path.dirname(os.path.abspath(__file__))
lines = json.load(open(sys.argv[1])); OUT = sys.argv[2]; os.makedirs(OUT, exist_ok=True)
k = Kokoro(os.path.join(HERE, 'kokoro-v1.0.onnx'), os.path.join(HERE, 'voices-v1.0.bin'))
CHAIN = ("[0:a]aresample=44100,rubberband=pitch=0.8909:formant=preserved,lowpass=f=7000,asplit=2[a][b];"
         "[b]rubberband=pitch=0.5,volume=-15dB[s];[a][s]amix=inputs=2:normalize=0,"
         "aecho=0.8:0.75:70|150:0.22|0.12,loudnorm=I=-16:TP=-1.5:LRA=11,aresample=44100")
dur = {}
for name, text in lines.items():
    a, sr = k.create(text, voice='af_nicole', speed=0.88, lang='en-us')
    raw = os.path.join(OUT, name + '_raw.wav'); sf.write(raw, a, sr)
    mp3 = os.path.join(OUT, name + '.mp3')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', raw, '-filter_complex', CHAIN, '-ac', '1', '-b:a', '96k', mp3], check=True, stdin=subprocess.DEVNULL)
    os.remove(raw)
    dur[name] = round(float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', mp3], capture_output=True, text=True).stdout), 2)
    print(name, dur[name], flush=True)
json.dump(dur, open(os.path.join(OUT, 'durations_kay.json'), 'w'), indent=0)
