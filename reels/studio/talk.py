"""Pets' talk: python talk.py DIR OUT.wav  -  reads DIR/cast.json [[file, pet, gap before (s, may be negative)], ...], lifts each voice to pet size, trims and lays the lines into one chat; writes OUT.wav + OUT.json (line times)."""
import sys, json, wave, subprocess, numpy as np
SR = 48000; d, out = sys.argv[1:3]; LIFT = dict(pip=3.6, river=2.0, luna=2.2, pebble=1.5, solara=3.0, cappi=1.5); PACE = dict(pip=1.13, river=1.17, luna=.98, pebble=.98, solara=1.04, cappi=.97)
def tight(a, keep=.13):  # long pauses inside a line shrink to a breath
    n = 480; e = np.sqrt(np.convolve(a * a, np.ones(n) / n, "same")) > .010; out, i, k = [], 0, int(keep * SR)
    while i < len(a):
        j = i
        while j < len(a) and e[j] == e[i]: j += 1
        s = a[i:j].copy()
        if not e[i] and len(s) > k and i and j < len(a): h = k // 2; x = np.linspace(1, 0, 240); L, R = s[:h].copy(), s[-h:].copy(); L[-240:] *= x; R[:240] *= x[::-1]; s = np.concatenate([L, R])
        out.append(s); i = j
    return np.concatenate(out)
def take(f, pet):
    r = 2 ** (LIFT[pet] / 12); a = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", f, "-af", f"aresample={SR},asetrate={int(SR * r)},aresample={SR},atempo={PACE[pet] / r:.4f},highpass=f=110", "-ac", "1", "-f", "f32le", "-"], capture_output=True).stdout, np.float32).astype(float)
    n = 480; e = np.sqrt(np.convolve(a * a, np.ones(n) / n, "same")); on = np.where(e > .012)[0]; a = a[max(0, on[0] - 1400):on[-1] + 2600].copy(); a = tight(a); f = np.linspace(0, 1, 500); a[:500] *= f; a[-1400:] *= np.linspace(1, 0, 1400); return a / np.sqrt((a[np.abs(a) > .02] ** 2).mean()) * .16
t, lines, o, solo = .25, [], np.zeros(SR * 70), {}
for f, pet, gap in json.load(open(d + "/cast.json")):
    a = take(f"{d}/{f}.wav", pet); t = max(0, t + gap); i = int(t * SR); o[i:i + len(a)] += a; solo.setdefault(pet, np.zeros(SR * 70))[i:i + len(a)] += a; lines.append([f, pet, round(t, 2), round(t + len(a) / SR, 2)]); t += len(a) / SR
o = np.tanh(o[:int((t + .3) * SR)] * 1.1) * .9; w = wave.open(out, "wb"); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((o * 32767).astype("<i2").tobytes()); w.close()
def mouth(a):  # how open each pet's mouth is, 30 times a second
    a = a[:int((t + .3) * SR)]; r = np.array([np.sqrt((a[max(0, i * 1600 - 400):i * 1600 + 2000] ** 2).mean()) for i in range(len(a) // 1600)]); db = 20 * np.log10(r + 1e-6); top = np.percentile(db[db > -60], 95); return [round(float(v), 2) for v in np.clip((db - top + 22) / 22, 0, 1)]
json.dump({"lines": lines, "mouth": {k: mouth(v) for k, v in solo.items()}}, open(out.replace(".wav", ".json"), "w")); [print(*l) for l in lines]
