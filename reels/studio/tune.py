"""The promo's music: a slow music-box waltz with felt piano, strings and a soft bass.  tune.make(D, marks) -> stereo array.
marks: wake (piano joins), hatch (everything blooms), old (thins out to the music box), home (all of it, to the end). python tune.py OUT.wav plays a stand-in length."""
import sys, wave, numpy as np
SR = 48000; hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def env(n, a, r): t = np.arange(n) / SR; return np.minimum(1, t / a) * np.clip((n / SR - t) / r, 0, 1)
def felt(m, d, v):   # soft piano: slightly stretched partials, darker when played gently, a little felt thump
    n = int(SR * d); t = np.arange(n) / SR; f = hz(m); o = np.zeros(n)
    for k in range(1, 8):
        fk = f * k * np.sqrt(1 + .0004 * k * k)
        if fk < 9000: o += (np.sin(2 * np.pi * fk * t + k) + .6 * np.sin(2 * np.pi * fk * 1.0011 * t)) * np.exp(-t * (1.1 + .55 * k + f / 900)) * np.exp(-(k - 1) * (1.15 - .45 * v))
    th = np.random.default_rng(m).normal(0, 1, n); th = np.convolve(th, np.ones(90) / 90, "same") * np.exp(-t * 55) * 1.1; return (o + th) * env(n, .006, .25) * v
def box(m, d, v):    # music box: a bright tine that rings
    n = int(SR * d); t = np.arange(n) / SR; f = hz(m); return (np.sin(2 * np.pi * f * t) * np.exp(-t * 2.3) + .28 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 9) + .1 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t * 26)) * env(n, .0015, .3) * v
def strings(m, d, v):
    n = int(SR * d); t = np.arange(n) / SR; o = np.zeros(n)
    for c in (-.0035, -.0012, .0014, .0031):
        ph = 2 * np.pi * hz(m) * (1 + c) * t + .18 * np.sin(2 * np.pi * (4.6 + c * 90) * t)
        for k in range(1, 6): o += np.sin(k * ph + c * 999) / k ** 1.9
    return o / 4 * env(n, .9, 1.1) * v
def bass(m, d, v): n = int(SR * d); t = np.arange(n) / SR; f = hz(m); return (np.sin(2 * np.pi * f * t) + .22 * np.sin(4 * np.pi * f * t)) * np.exp(-t * 1.3) * env(n, .012, .2) * v
# G  Em  C  D | G  Bm  C  D7 | Em  Bm  C  G | Am  D  G  G ; one chord a bar, three beats
CH = [(43, 59, 62, 67), (40, 59, 64, 67), (48, 60, 64, 67), (50, 57, 62, 66), (43, 59, 62, 67), (47, 59, 62, 66), (48, 60, 64, 67), (50, 60, 62, 66), (40, 59, 64, 67), (47, 59, 62, 66), (48, 60, 64, 67), (43, 59, 62, 67), (45, 60, 64, 69), (50, 60, 62, 66), (43, 59, 62, 67), (43, 59, 62, 67)]
ME = [[(0, 79, 2), (2, 83, 1)], [(0, 81, 1.5), (1.5, 79, .5), (2, 76, 1)], [(0, 79, 3)], [(0, 74, 1), (1, 76, 1), (2, 78, 1)], [(0, 79, 2), (2, 86, 1)], [(0, 83, 1.5), (1.5, 81, .5), (2, 78, 1)], [(0, 79, 1), (1, 76, 2)], [(0, 74, 3)],
      [(0, 88, 2), (2, 86, 1)], [(0, 83, 2), (2, 78, 1)], [(0, 84, 1), (1, 83, 1), (2, 79, 1)], [(0, 83, 3)], [(0, 81, 1), (1, 84, 1), (2, 83, 1)], [(0, 81, 1.5), (1.5, 78, .5), (2, 74, 1)], [(0, 79, 3)], []]
def make(D, k, beat=.70):
    N = int(SR * (D + 4)); o = np.zeros((N, 2)); rng = np.random.default_rng(3)
    def put(t, s, pan=0):
        i = int(max(0, t) * SR); s = s[:max(0, N - i)]; o[i:i + len(s), 0] += s * np.sqrt(.5 * (1 - pan)); o[i:i + len(s), 1] += s * np.sqrt(.5 * (1 + pan))
    B = beat * 3; first = k["hatch"] % B; j = -1 if first > .05 else 0; bars = []; t = first - B
    while t < D - B: bars.append(t); t += B
    n0 = min(range(len(bars)), key=lambda i: abs(bars[i] - k["hatch"]))      # the tune's first bar lands exactly on the hatch
    for i, t in enumerate(bars):
        q = (i - n0) % 16; c, mel = CH[q], ME[q]; g = "box" if t < k["wake"] - .3 else "piano" if t < k["hatch"] - .3 else "all" if t < k["old"] - .3 else "box" if t < k["home"] - .3 else "all"; h = lambda: rng.normal(0, .009)
        for a, m, d in mel: put(t + a * beat + h(), box(m, d * beat + 1.6, .15 if g == "all" else .19), .22); g == "all" and put(t + a * beat + h(), felt(m - 12, d * beat + .9, .17), -.12)
        if g != "box":
            put(t + h(), felt(c[0], B + .5, .30), -.2)
            for a in (1, 2): [put(t + a * beat + h() + r * .012, felt(m, beat * 1.7, .13 + .02 * (a == 1)), -.25 + r * .12) for r, m in enumerate(c[1:])]
        if g == "all": put(t, bass(c[0] - (12 if c[0] > 47 else 0), B, .22)); [put(t - .3, strings(m, B + 1.0, .05), p) for m, p in zip(c[1:], (-.5, .1, .5))]
        elif t > k["old"] - 1: put(t - .3, strings(c[1], B + 1, .045), -.3); put(t - .3, strings(c[3], B + 1, .035), .3)
        else: put(t + h(), box(c[1], 2.2, .07), -.3)
    end = bars[-1] + B; [put(end + r * .06, felt(m, 4, .2), -.2 + r * .1) for r, m in enumerate((43, 59, 62, 67))]; put(end + .3, box(79, 3.5, .16), .2); put(end + .5, box(86, 3.5, .1), .2)
    n = int(SR * 2.2); w = np.random.default_rng(5).normal(0, 1, (n, 2)) * np.exp(-np.arange(n) / SR * 3.1)[:, None]; L = 1 << int(np.ceil(np.log2(N + n)))
    for ch in (0, 1): w[:, ch] = np.convolve(w[:, ch], np.ones(7) / 7, "same"); w[:, ch] /= np.sqrt((w[:, ch] ** 2).sum()); o[:, ch] += .34 * np.fft.irfft(np.fft.rfft(o[:, ch], L) * np.fft.rfft(w[:, ch], L), L)[:N]
    return o[:int(SR * D)]
if __name__ == "__main__":
    D = 68; x = make(D, dict(wake=8, hatch=26, old=50, home=57)); x *= np.minimum(1, (D - np.arange(len(x)) / SR) / 1.2)[:, None]; x *= .7 / np.abs(x).max(); w = wave.open(sys.argv[1], "wb"); w.setparams((2, 2, SR, 0, "NONE", "")); w.writeframes((x * 32767).astype("<i2").tobytes()); w.close()
