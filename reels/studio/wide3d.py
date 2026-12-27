"""The promo's wide pictures (1920x1080): the phone glides from side to side between blurred rooms.  REEL=promo python wide3d.py plates [t,t,...]   QUICK=1 takes the phone screen from stills."""
import os, sys, json, cv2, numpy as np
from concurrent.futures import ProcessPoolExecutor
S = os.path.dirname(os.path.abspath(__file__)); D = S + "/../work"; C = json.load(open(S + "/promo-shots.json")); os.environ["REEL"] = C["app"]
from phone3d import homog, rr, B, ease
O = D + "/promo/plates"; W, H, FPS = 1920, 1080, 30; KEYS = C["phone"]; ROOMS = C["rooms"]; Q = bool(os.environ.get("QUICK"))
def geom(t):
    i = max(k for k, s in enumerate(KEYS) if t >= s[0]); a, d = KEYS[i][2:], KEYS[i][1]
    if i and t < KEYS[i][0] + d: k = ease((t - KEYS[i][0]) / d); p = KEYS[i - 1][2:]; bump = np.sin(np.pi * k); far = (a[1] - p[1]) / 900; a = [u + (v - u) * k for u, v in zip(p, a)]; a[3] += far * 16 * bump; a[2] += abs(far) * 34 * bump; a[5] += far * 2.2 * bump
    a = list(a); a[1] += np.sin(t * .9) * 6; a[2] += np.sin(t * 1.15 + 1) * 6; a[3] += np.sin(t * .8) * 1.3; a[4] += np.cos(t * .7) * .8; a[5] += np.sin(t * .6 + 2) * .3; return a
cache = {}
def room(n):
    if n not in cache:
        a = cv2.imread(f"{D}/day/room-{n}.png"); y = dict(cafe=900, morning=700, night=800)[n]; a = cv2.resize(a[y:y + 861], (2120, 1193), interpolation=cv2.INTER_CUBIC); a = cv2.GaussianBlur(a, (0, 0), 11).astype(np.float32); a = 255 * (a / 255) ** (.84 if n != "night" else .72) * (1.08 if n != "night" else 1); cache[n] = np.uint8(np.clip(a, 0, 255))
    return cache[n]
def work(ns):
    cv2.setNumThreads(1); cap = None if Q else cv2.VideoCapture(f"{D}/{C['app']}/screen.mp4"); w, h = 1080 + 2 * B, 2400 + 2 * B; M, I = rr(w, h, 118), np.zeros((h, w), np.float32); I[B:-B, B:-B] = rr(1080, 2400, 92); rim = M - cv2.erode(M, np.ones((9, 9)), borderType=cv2.BORDER_CONSTANT, borderValue=0)
    body = np.uint8(np.clip(np.float32([24, 20, 20]) + rim[..., None] * 120, 0, 255)); inv, M8 = 1 - I, np.uint8(cv2.GaussianBlur(M, (0, 0), .55) * 255); full = np.zeros((h, w, 3), np.uint8); T = np.array([[1, 0, -B], [0, 1, -B], [0, 0, 1.]]); q = np.diag([.25, .25, 1.]); f255 = np.float32(1 / 255)
    shine = np.clip(1 - np.abs(np.add.outer(np.arange(h) * .55, np.arange(w)) - 760) / 420, 0, 1).astype(np.float32) ** 2 * 13 * I; shine = cv2.merge([np.uint8(shine + .5)] * 3); mask = lambda HH: cv2.warpPerspective(M8, HH @ T, (W, H), flags=cv2.INTER_LINEAR).astype(np.float32) * f255; at = -9
    for n in ns:
        t = n / FPS; a = geom(t); i = max(k for k, s in enumerate(ROOMS) if t >= s[0]); k = 1.0 + .012 * np.sin(t * .21); R = np.float32([[k, 0, (W - 2120 * k) / 2 + np.sin(t * .5) * 10 - (a[1] - 960) * .06], [0, k, (H - 1193 * k) / 2 + np.cos(t * .4) * 9]]); img = cv2.warpAffine(room(ROOMS[i][1]), R, (W, H), borderMode=cv2.BORDER_REFLECT); m = min(1, (t - ROOMS[i][0]) / .7)
        if i and m < 1: img = cv2.addWeighted(img, float(ease(m)), cv2.warpAffine(room(ROOMS[i - 1][1]), R, (W, H), borderMode=cv2.BORDER_REFLECT), 1 - float(ease(m)), 0)
        if a[2] < 1130:
            if Q: f = cv2.imread(f"{D}/{C['app']}-app/stills/{n:05d}.jpg")
            else:
                if at != n - 1: cap.set(cv2.CAP_PROP_POS_FRAMES, n)
                f = cap.read()[1]; at = n
            assert f is not None, n; full[B:-B, B:-B] = f; tex = cv2.blendLinear(body, full, inv, I); cv2.circle(tex, (w // 2, B + 46), 17, (12, 10, 10), -1, cv2.LINE_AA); tex = cv2.GaussianBlur(cv2.add(tex, shine), (0, 0), .8)
            sh = cv2.GaussianBlur(cv2.warpPerspective(M8, q @ homog(a, 46) @ T, (W // 4, H // 4)), (0, 0), 15); sh = 1 - .42 * f255 * cv2.resize(sh, (W, H)).astype(np.float32); img = cv2.blendLinear(img, np.zeros_like(img), sh, 1 - sh)
            for z in (34, 24, 14, 5): m = mask(homog(a, 0, z)); img = cv2.blendLinear(img, np.full_like(img, np.uint8(np.clip(np.float32([92, 98, 104]) * (1.25 - z / 60), 0, 255))), 1 - m, m)
            H0 = homog(a, 0); m = mask(H0); img = cv2.blendLinear(img, cv2.warpPerspective(tex, H0 @ T, (W, H), flags=cv2.INTER_AREA, borderMode=cv2.BORDER_REPLICATE), 1 - m, m)
        cv2.imwrite(f"{O}/{n:05d}.jpg", img, [cv2.IMWRITE_JPEG_QUALITY, 95])
    return len(ns)
if __name__ == "__main__":
    N = int(C["dur"] * FPS + .5); os.makedirs(O, exist_ok=True); json.dump([[round(float(v), 7) for v in homog(geom(n / FPS), 0).ravel()] for n in range(N)], open(D + "/promo/geo.json", "w"))
    ns = [int(float(v) * FPS + .5) for v in sys.argv[2].split(",")] if len(sys.argv) > 2 else list(range(N)); c = max(1, min(60, len(ns) // 3)); J = [ns[i:i + c] for i in range(0, len(ns), c)]
    with ProcessPoolExecutor(3) as p: print(sum(p.map(work, J)), "plates")
