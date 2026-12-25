"""python hear.py CLIP... : the words heard, their times, and how deep the voice is (runs with the Vox Images whisper setup, offline)"""
import os, sys, subprocess, numpy as np
os.environ.setdefault("HF_HUB_OFFLINE", "0" if os.environ.get("CI") else "1")
from faster_whisper import WhisperModel
m = WhisperModel("small", device="cpu", compute_type="int8", cpu_threads=4)
for f in sys.argv[1:]:
    a = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", f, "-ac", "1", "-ar", "16000", "-f", "f32le", "-"], capture_output=True).stdout, np.float32)
    seg, _ = m.transcribe(a, language="en", word_timestamps=True); w = [x for s in seg for x in s.words]
    print(f, "|", "".join(x.word for x in w)); print("   ", " ".join(f"{x.word.strip()}@{x.start:.1f}-{x.end:.1f}" for x in w))
    F = []
    for x in w:
        for t in np.arange(x.start, x.end - .05, .03):
            s = a[int(t * 16000):int(t * 16000) + 800]
            if len(s) < 800 or s.std() < .008: continue
            s = s - s.mean(); c = np.correlate(s, s, "full")[799:]; k = 32 + int(c[32:229].argmax())
            if c[k] > .5 * c[0]: F.append(16000 / k)
    print("    pitch Hz", [round(float(v)) for v in np.percentile(F, [25, 50, 75])] if F else None)
