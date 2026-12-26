"""Phone shots for a reel: real app recordings on a tilted phone, in front of blurred rooms.
python phone3d.py plates [t,t,... | part/parts | geo]   writes work/roomie/plates/NNNNN.jpg and work/roomie/geo.json (where the phone screen is, per frame)"""
import sys, os, json, cv2, numpy as np
from concurrent.futures import ProcessPoolExecutor
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../work"); O = D + "/roomie/plates"; FPS, DUR = 30, 34.0; W, H = 1080, 1920; B = 30
# start, room, app recording, [reel second, recording second]..., (scale, left-right, top, yaw, pitch, roll) at the start and the end
SHOTS = [
 (0.00, "morning", "a_morning.clean", [(0, .1), (3.8, 2.8)],                                      (.70, 545, 520, 9, 5, -2.0), (.76, 540, 515, 3, 5, -1.0)),
 (3.62, "cafe", "a_coffee.clean", [(3.6, 1.3), (5.1, 3.2), (5.9, 4.5), (7.4, 6.3), (9.3, 8.1)],    (.76, 560, 515, -8, 5, 2.0), (.86, 545, 500, -2, 4, .6)),
 (9.08, "cafe", "a_calm.clean", [(9.0, .1), (12.20, 2.3), (12.35, 2.55), (14, 2.56)],              (.80, 535, 510, 7, 4, -1.4), (.86, 540, 500, -4, 4, .8)),
 (13.80, "morning", "a_train.clean", [(13.7, 0), (21.9, 7.9)],                                      (.76, 545, 515, -8, 5, 1.8), (.88, 540, 500, 3, 4, -.6)),
 (21.80, "night", "a_calm.clean", [(21.7, 4.0), (34.0, 16.3)],                                      (.72, 540, 520, 8, 5, -1.8), (.84, 540, 505, 0, 3, 0))]
FLAT, LAST, NAME = (0, 3, 4), 28.8, os.environ.get("REEL", "roomie")            # shots with the pet taken out of the meadow, when the last shot stops moving
if NAME != "roomie": C = json.load(open(f"{os.path.dirname(os.path.abspath(__file__))}/{NAME}-shots.json")); DUR, LAST, FLAT, SHOTS = C["dur"], C["last"], C["empty"], C["shots"]; O = f"{D}/{NAME}/plates"
ease = lambda k: (lambda k: k * k * k * (k * (k * 6 - 15) + 10))(min(1, max(0, k)))
WH = .17                                                                        # half length of the whip between two shots
def shot(t): return max(i for i, s in enumerate(SHOTS) if t >= s[0])
def geom(t):
    i = shot(t); s = SHOTS[i]; end = SHOTS[i + 1][0] if i + 1 < len(SHOTS) else LAST; k = (t - s[0]) / (end - s[0]); k = .55 * k + .45 * ease(k)
    a = [u + (v - u) * k for u, v in zip(s[4], s[5])]
    a[1] += np.sin(t * .9) * 5; a[2] += np.sin(t * 1.15 + 1) * 6; a[3] += np.sin(t * .8) * 1.1; a[4] += np.cos(t * .7) * .8; a[5] += np.sin(t * .6 + 2) * .25
    dy = 0
    if i and t < s[0] + WH: dy = (1 - (t - s[0]) / WH) ** 2 * 420
    if i + 1 < len(SHOTS) and t > end - WH: dy = -(1 - (end - t) / WH) ** 2 * 420
    return a, dy
def homog(a, dy, z=0):
    s, cx, top, yaw, pit, rol = a; y, p, r = np.radians([yaw, pit, rol]); F = 2700
    R = np.array([[np.cos(r), -np.sin(r), 0], [np.sin(r), np.cos(r), 0], [0, 0, 1]]) @ np.array([[1, 0, 0], [0, np.cos(p), -np.sin(p)], [0, np.sin(p), np.cos(p)]]) @ np.array([[np.cos(y), 0, np.sin(y)], [0, 1, 0], [-np.sin(y), 0, np.cos(y)]])
    src = np.float32([[0, 0], [1080, 0], [1080, 2400], [0, 2400]]); P = np.c_[(src - [540, 700]) * s, np.full(4, z)] @ R.T; f = F / (F + P[:, 2]); q = P[:, :2] * f[:, None] + [cx, top + 700 * s + dy]
    return cv2.getPerspectiveTransform(src, np.float32(q))
def rr(w, h, r, S=2): m = np.zeros((h * S, w * S), np.uint8); r *= S; cv2.rectangle(m, (r, 0), (w * S - r, h * S), 255, -1); cv2.rectangle(m, (0, r), (w * S, h * S - r), 255, -1); [cv2.circle(m, c, r, 255, -1) for c in ((r, r), (w * S - r - 1, r), (r, h * S - r - 1), (w * S - r - 1, h * S - r - 1))]; return cv2.resize(m, (w, h), interpolation=cv2.INTER_AREA).astype(np.float32) / 255
def empty(f):                                                                   # the meadow without Cappi: they are out here with us
    a = f.copy(); b = a.copy(); b[660:950, 360:710] = a[660:950, 630:980]; b[606:660, 410:550] = a[606:660, 270:410]; b[606:660, 550:690] = a[606:660, 270:410]; return np.where(MIX, b, a)
_r = np.random.default_rng(3); _x = np.arange(180); _p = np.minimum(np.clip((_x * 6 - 360) / 54, 0, 1), np.clip((708 - _x * 6) / 20, 0, 1)); MIX = np.zeros((2400, 1080, 1), bool); MIX[606:950] = np.kron(_r.random((58, 180)) < _p, np.ones((6, 6), bool))[:344, :, None]   # pixel-sized, so the join melts into the art
rooms, body = {}, None
def room(n):
    if n not in rooms:
        a = cv2.imread(f"{D}/day/room-{n}.png"); a = a[:int(a.shape[0] * .90), int(a.shape[1] * .0):int(a.shape[1] * .90)]; a = cv2.resize(a, (1240, 2204), interpolation=cv2.INTER_AREA); a = cv2.GaussianBlur(a, (0, 0), 8).astype(np.float32); a = 255 * (a / 255) ** (.80 if n != "night" else .70); a = a * (1.13 if n != "night" else 1.0)
        g = np.linspace(0, 1, 2204)[:, None, None]; rooms[n] = np.uint8(np.clip(a * (1 - .08 * np.exp(-((g - .16) / .13) ** 2)), 0, 255))
    return rooms[n]
def work(ns):                                                                  # all in 8 bits, blended by OpenCV: about ten times quicker than plain numpy
    cv2.setNumThreads(1); os.makedirs(O, exist_ok=True); caps, last = {}, {}
    w, h = 1080 + 2 * B, 2400 + 2 * B; M, I = rr(w, h, 118), np.zeros((h, w), np.float32); I[B:-B, B:-B] = rr(1080, 2400, 92); rim = M - cv2.erode(M, np.ones((9, 9)), borderType=cv2.BORDER_CONSTANT, borderValue=0)
    shine = np.clip(1 - np.abs(np.add.outer(np.arange(h) * .55, np.arange(w)) - 760) / 420, 0, 1).astype(np.float32) ** 2 * 13 * I; shine = cv2.merge([np.uint8(shine + .5)] * 3)
    body = np.uint8(np.clip(np.float32([24, 20, 20]) + rim[..., None] * 120, 0, 255)); inv, M8 = 1 - I, np.uint8(cv2.GaussianBlur(M, (0, 0), .55) * 255); full = np.zeros((h, w, 3), np.uint8)
    T = np.array([[1, 0, -B], [0, 1, -B], [0, 0, 1.]]); Q = np.diag([.25, .25, 1.]); one = np.ones((H, W), np.float32); f255 = np.float32(1 / 255)
    mask = lambda HH: cv2.warpPerspective(M8, HH @ T, (W, H), flags=cv2.INTER_LINEAR).astype(np.float32) * f255
    for n in ns:
        t = n / FPS; i = shot(t); s = SHOTS[i]; key = s[2]; a, dy = geom(t); sec = float(np.interp(t, *zip(*s[3]))); fr = int(sec * 30 + .001)
        if last.get("k") != (key, fr, i in FLAT):
            still = f"{D}/{key.replace('/screen', '-app')}/stills/{fr:05d}.jpg" if os.environ.get("QUICK") else ""
            c = caps.setdefault(key, cv2.VideoCapture(f"{D}/{key}.mp4" if "/" in key else f"{D}/day/{key}.mp4"))
            if not still and int(c.get(cv2.CAP_PROP_POS_FRAMES)) != fr: c.set(cv2.CAP_PROP_POS_FRAMES, fr)
            ok, f = (True, cv2.imread(still)) if still else c.read(); assert ok and f is not None, (key, fr); full[B:-B, B:-B] = empty(f) if i in FLAT else f; tex = cv2.blendLinear(body, full, inv, I); cv2.circle(tex, (w // 2, B + 46), 17, (12, 10, 10), -1, cv2.LINE_AA)
            last = {"k": (key, fr, i in FLAT), "tex": cv2.GaussianBlur(cv2.add(tex, shine), (0, 0), .55)}
        k = 1 + .05 * (t - s[0]) / 6; R = np.float32([[k, 0, (W - 1240 * k) / 2 + np.sin(t * .5) * 12 + a[3] * 2.5], [0, k, (H - 2204 * k) / 2 + np.cos(t * .4) * 10 + dy * .28]]); img = cv2.warpAffine(room(s[1]), R, (W, H), borderMode=cv2.BORDER_REFLECT)
        sh = cv2.GaussianBlur(cv2.warpPerspective(M8, Q @ homog(a, dy + 46) @ T, (W // 4, H // 4)), (0, 0), 15); sh = 1 - .42 * f255 * cv2.resize(sh, (W, H)).astype(np.float32); img = cv2.blendLinear(img, np.zeros_like(img), sh, 1 - sh)
        for z in (34, 24, 14, 5): m = mask(homog(a, dy, z)); img = cv2.blendLinear(img, np.full_like(img, np.uint8(np.clip(np.float32([92, 98, 104]) * (1.25 - z / 60), 0, 255))), 1 - m, m)
        H0 = homog(a, dy); m = mask(H0); img = cv2.blendLinear(img, cv2.warpPerspective(last["tex"], H0 @ T, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE), 1 - m, m)
        if abs(dy) > 8: L = int(abs(dy) * .33) | 1; img = cv2.blur(cv2.blur(img, (1, L)), (3, L))
        cv2.imwrite(f"{O}/{n:05d}.jpg", img, [cv2.IMWRITE_JPEG_QUALITY, 95])
    return len(ns)
if __name__ == "__main__":
    N = int(DUR * FPS + .5); os.makedirs(O, exist_ok=True); json.dump([[round(float(v), 7) for v in homog(*geom(n / FPS)).ravel()] for n in range(N)], open(f"{D}/{NAME}/geo.json", "w"))
    A = sys.argv[2] if len(sys.argv) > 2 else ""
    if A == "geo": sys.exit(print(N, "frames placed"))                          # only where the phone is; the pictures come from elsewhere
    if "/" in A: i, n = map(int, A.split("/")); ns = list(range(N * i // n, N * (i + 1) // n))      # part i of n
    else: ns = [round(float(v) * FPS) for v in A.split(",")] if A else list(range(N))
    c = max(1, min(60, len(ns) // 4)); J = [ns[i:i + c] for i in range(0, len(ns), c)]
    with ProcessPoolExecutor(min(4, os.cpu_count())) as p: print(sum(p.map(work, J)), "plates", ns[0], "to", ns[-1])
