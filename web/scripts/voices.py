"""Records lines with Kokoro. Called by make-voices.mjs: python3 -I voices.py jobs.json model-folder out-folder part parts"""
import json
import sys
from pathlib import Path

import numpy as np
import onnxruntime as ort
import soundfile as sf

jobs, model, out, part, parts = sys.argv[1:6]
model, out = Path(model), Path(out)
VOICE, SPEED, RATE = 3, 0.8, 24000  # af_heart, slower than usual, for young children
WORDS = 160  # a minute, at most

ids = {}
for line in open(model / "tokens.txt", encoding="utf-8"):
    char, n = line.rstrip("\n").rsplit(" ", 1)
    ids[char or " "] = int(n)
styles = np.fromfile(model / "voices.bin", dtype=np.float32).reshape(-1, 510, 1, 256)
opts = ort.SessionOptions()
opts.intra_op_num_threads = 1
net = ort.InferenceSession(str(model / "model.onnx"), opts, providers=["CPUExecutionProvider"])

for job in json.load(open(jobs, encoding="utf-8"))[int(part)::int(parts)]:
    toks = [ids[c] for c in job["say"] if c in ids]
    speed = SPEED
    for again in (True, False):
        x = net.run(None, {"tokens": np.array([[0, *toks, 0]], np.int64), "style": styles[VOICE][len(toks)], "speed": np.array([speed], np.float32)})[0].ravel()
        # Cut the silence at both ends.
        loud = np.flatnonzero(np.abs(x) > 0.012)
        x = x[max(0, loud[0] - RATE // 20) : loud[-1] + RATE // 6]
        pace = len(job["say"].split()) / (x.size / RATE) * 60
        if pace <= WORDS or not again:
            break
        speed = SPEED * max(0.8, WORDS / pace)
    # Give every line the same loudness.
    x = x * min(0.095 / np.sqrt(np.mean(x[np.abs(x) > 0.01] ** 2)), 0.95 / np.abs(x).max())
    fade = np.linspace(0, 1, RATE // 100)
    x[: fade.size] *= fade
    x[-fade.size :] *= fade[::-1]
    sf.write(out / (job["id"] + ".mp3"), x, RATE, format="MP3", subtype="MPEG_LAYER_III", bitrate_mode="VARIABLE", compression_level=0.6)
