"""The tune, hops, landings and little chimes under pets chatting.  python duo_sound.py REEL OUT.wav  (reads REEL.js, REEL-shots.json and work/REEL/talk.wav)"""
import sys, re, json, wave, subprocess, numpy as np
NAME = sys.argv[1]; C = json.load(open(NAME + '-shots.json')); JS = open(NAME + '.js', encoding='utf-8').read(); SR, D = 48000, C['dur']; N = int(SR * D); mus = np.zeros((N, 2)); fx = np.zeros((N, 2)); rng = np.random.default_rng(7)
def put(b, t, s, g=1, pan=0):
    i = int(t * SR); s = s[:max(0, N - i)]; b[i:i + len(s), 0] += s * g * (1 - max(0, pan)); b[i:i + len(s), 1] += s * g * (1 + min(0, pan))
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def pluck(m, d=1.1, bright=.3): t = np.arange(int(SR * d)) / SR; f = hz(m); return (np.sin(2 * np.pi * f * t) * np.exp(-t * 5) + bright * np.sin(4 * np.pi * f * t) * np.exp(-t * 9) + .12 * np.sin(2 * np.pi * f * 3.98 * t) * np.exp(-t * 22)) * np.minimum(1, t / .003) * np.minimum(1, (d - t) / .08)
def pad(m, d): t = np.arange(int(SR * d)) / SR; f = hz(m); return (np.sin(2 * np.pi * f * t) + .3 * np.sin(2 * np.pi * f * 1.004 * t)) * np.sin(np.pi * np.clip(t / d, 0, 1)) ** .6
def tick(): n = int(SR * .035); x = np.diff(rng.normal(0, 1, n + 1)); return x * np.exp(-np.arange(n) / SR * 130)
CH = [[41, 65, 69, 72, 76], [40, 64, 67, 71, 74], [38, 62, 65, 69, 72], [43, 62, 65, 71, 74]]; beat = C.get('beat', .57); bar = 0; t = 0.0      # about 105 to the minute, F G-ish and warm
NEW = C.get('marks')
if NEW: import tune; mus = tune.make(D, NEW)
while not NEW and t < D - .3:
    c, night = CH[bar % 4], t > C.get('soft', 999); soft = .55 if night else 1
    put(mus, t, pluck(c[0], 1.3, .12), .34 * soft); put(mus, t + beat * 2, pluck(c[0] + 7, 1.0, .12), .22 * soft); put(mus, t, pad(c[1], beat * 4.3), .045); put(mus, t, pad(c[3], beat * 4.3), .035)
    for i, k in enumerate([1, 3, 2, 4, 3, 2, 4, 2]):
        if night and i % 2: continue
        s = t + i * beat / 2 + (.045 if i % 2 else 0)
        if s < D - .4: put(mus, s, pluck(c[k] + (12 if i in (3, 6) else 0)), .15 * soft * (1.2 if i % 4 == 0 else .8), (.35 if i % 2 else -.35))
        if s < C.get('soft', 999) and i % 2: put(mus, s, tick(), .02, .2)
    t += beat * 4; bar += 1
def sweep(f0, f1, d, dec=16): t = np.arange(int(SR * d)) / SR; f = f0 * (f1 / f0) ** (t / d); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * dec) * np.minimum(1, t / .004)
def hush(d, peak=.5): n = int(SR * d); x = rng.normal(0, 1, n); x = np.convolve(x, np.ones(10) / 10, "same") - np.convolve(x, np.ones(150) / 150, "same"); return x * np.interp(np.arange(n) / n, [0, peak, 1], [0, 1, 0]) ** 1.5
HOPS = [(float(a), float(b), min(1.3, max(.35, float(h) / 300))) for a, b, h in re.findall(r"\[([\d.]+), ([\d.]+), '[sp]', [-\d.]+, [-\d.]+, [\d.]+, (\d+)(?:, 1)?\]", JS)]
for a, b, g in HOPS: put(fx, a, sweep(300, 720, .16, 13), .24 * g); put(fx, b, sweep(210, 90, .13, 24), .42 * g)
for a in [q[0] for q in C['shots'][1:]]: put(fx, a - .2, hush(.42), .22)
for a, b in C.get('typing', []):
    for i in range(int((b - a) / .125)): put(fx, a + i * .125 + rng.uniform(0, .03), tick(), .07 + rng.random() * .03, rng.uniform(-.3, .3))
sp = lambda at, ns, g=.13, st=.07: [put(fx, at + i * st, pluck(m, .9), g, (-1) ** i * .3) for i, m in enumerate(ns)]
for n, at in enumerate(re.findall(r"\[([\d.]+), \d+, \['", JS)): sp(float(at), ([[79, 83, 86, 91], [83, 86, 90, 95], [74, 79, 83, 86]] if NEW else [[77, 81, 84, 89], [81, 84, 88, 93], [72, 77, 81, 84]])[n % 3], .12)
sp(C['land'], [79, 83, 86, 91, 95] if NEW else [77, 81, 84, 89, 93], .15); NEW or sp(D - .9, [84, 81, 77], .08, .12)
v = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", f'../work/{NAME}/talk.wav', "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True).stdout, np.float32).reshape(-1, 2)[:N].astype(float); v = np.pad(v, ((0, N - len(v)), (0, 0)))
env = np.convolve(np.abs(v).mean(1), np.ones(7200) / 7200, "same"); duck = 1 - .5 * np.clip(env / .05, 0, 1); ends = np.minimum(1, np.minimum(np.arange(N) / (SR * .05), (N - np.arange(N)) / (SR * .9)))[:, None]
db = lambda x: 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9); talk = env > .02; bed = mus * duck[:, None] * ends; bed *= 10 ** ((db(v[talk]) - 17 - db(bed[talk])) / 20); fx *= .42 * 10 ** ((db(v[talk]) + 20) / 20) / .9
print("voice", round(db(v[talk]), 1), "music under it", round(db(bed[talk]), 1), "hops peak", round(20 * np.log10(np.abs(fx).max()), 1)); o = v + bed + fx * ends; o = np.tanh(o / .95) * .95 if np.abs(o).max() > .95 else o
with wave.open(sys.argv[2], "wb") as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(o, -1, 1) * 32767).astype("<i2").tobytes())
