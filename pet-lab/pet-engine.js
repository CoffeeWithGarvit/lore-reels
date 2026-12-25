/*
 * Lore pet engine: turns a small pet recipe into animated pixel art.
 *
 *   PetEngine.render(recipe, stage 1-5, emotion, t 0-1) -> { w, h, d: Uint32Array (ABGR) }
 *
 * It is pure integer-buffer drawing with no browser APIs, so the same logic can be ported
 * to Kotlin (IntArray -> Bitmap). Every recipe gets every emotion and stage for free.
 */
(function (root) {
  const W = 80, H = 88, CX = 40, G = 77, TAU = Math.PI * 2;
  const FRAMES = 16, FPS = 8;

  // ---------- colour ----------
  const rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const pack = c => ((255 << 24) | (Math.round(c[2]) << 16) | (Math.round(c[1]) << 8) | Math.round(c[0])) >>> 0;
  const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  const cache = {};
  const hex = h => cache[h] || (cache[h] = pack(rgb(h)));
  // Ramp: [line, deep shadow, shadow, base, light, highlight]. Shadows drift cool, lights drift warm.
  const ramps = {};
  function ramp(h) {
    if (ramps[h]) return ramps[h];
    const c = rgb(h), lum = (c[0] * 3 + c[1] * 6 + c[2]) / 2550, cool = [46, 34, 92], warm = [255, 244, 196];
    const pale = lum > 0.8 ? 0.55 : 1, lit = c.map(v => Math.min(255, v * 1.32 + 14));
    return ramps[h] = [
      mix(c, [30, 20, 38], lum > 0.8 ? 0.56 : 0.66), mix(c, cool, 0.46 * pale), mix(c, cool, 0.23 * pale),
      c, mix(c, lit, 0.55), mix(mix(c, lit, 0.9), warm, lum < 0.45 ? 0.16 : 0.42)
    ].map(pack);
  }

  // ---------- raster ----------
  let L, T;
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const layer = () => new Uint32Array(W * H);
  const px = (x, y, c) => { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < W && y < H) L[y * W + x] = c; };
  const tone = (r, l, x, y) => r[Math.max(1, Math.min(5, Math.floor(1 + l * 5 + (BAYER[(y & 3) * 4 + (x & 3)] / 16 - 0.5) * 0.28)))];

  function xf(x, y) {
    if (T.head) {
      const dx = x - T.px, dy = y - T.py, c = Math.cos(T.tilt), s = Math.sin(T.tilt);
      x = T.px + dx * c - dy * s + T.hx; y = T.py + dx * s + dy * c + T.hy;
    }
    return [CX + (x - CX) / T.sq + T.ox, G - (G - y) * T.sq - T.hop];
  }
  // Shaded superellipse. o: rot, n (2 = round, 3+ = boxy), on (paint only over existing pixels), clip, flat, egg
  function E(x, y, rx, ry, r, o = {}) {
    [x, y] = xf(x, y);
    const a = (o.rot || 0) + (T.head ? T.tilt : 0), c = Math.cos(a), s = Math.sin(a), n = o.n || 2, R = Math.max(rx, ry) + 2;
    rx /= T.sq; ry *= T.sq;
    for (let j = Math.floor(y - R); j <= y + R; j++) for (let i = Math.floor(x - R); i <= x + R; i++) {
      if (i < 0 || j < 0 || i >= W || j >= H) continue;
      const dx = i + 0.5 - x, dy = j + 0.5 - y, v = (-dx * s + dy * c) / ry;
      const u = (dx * c + dy * s) / (rx * (o.egg && v < 0 ? 1 + 0.2 * v : 1));
      if (Math.pow(Math.abs(u), n) + Math.pow(Math.abs(v), n) > 1) continue;
      if (o.on && !L[j * W + i]) continue;
      if (o.clip && !o.clip(i, j, u, v)) continue;
      const nx = dx / R, ny = dy / R;
      L[j * W + i] = o.flat != null ? r[o.flat] : tone(r, 0.52 - (nx * 0.2 + ny * 0.62) * (o.amp || 0.8) + (o.lift || 0), i, j);
    }
  }
  function P(pts, r, o = {}) {
    const q = pts.map(p => xf(p[0], p[1])), ys = q.map(p => p[1]), xs = q.map(p => p[0]);
    const y0 = Math.min(...ys), y1 = Math.max(...ys), x0 = Math.min(...xs), x1 = Math.max(...xs);
    for (let j = Math.floor(y0); j <= y1; j++) for (let i = Math.floor(x0); i <= x1; i++) {
      let inside = false;
      for (let a = 0, b = q.length - 1; a < q.length; b = a++) {
        const [xa, ya] = q[a], [xb, yb] = q[b], X = i + 0.5, Y = j + 0.5;
        if ((ya > Y) !== (yb > Y) && X < (xb - xa) * (Y - ya) / (yb - ya) + xa) inside = !inside;
      }
      if (!inside || i < 0 || j < 0 || i >= W || j >= H || (o.on && !L[j * W + i])) continue;
      L[j * W + i] = o.flat != null ? r[o.flat] : tone(r, 0.8 - 0.6 * (j - y0) / (y1 - y0 + 1), i, j);
    }
  }
  function line(x0, y0, x1, y1, c, raw) {
    if (!raw) { [x0, y0] = xf(x0, y0); [x1, y1] = xf(x1, y1); }
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
    for (let i = 0; i <= n; i++) px(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, c);
  }
  function spr(rows, x, y, map, o = {}) {
    if (!o.raw) [x, y] = xf(x, y);
    const w = rows[0].length, x0 = Math.round(x - w / 2), y0 = Math.round(y - rows.length / 2);
    rows.forEach((row, j) => { for (let i = 0; i < w; i++) { const c = map[row[o.flip ? w - 1 - i : i]]; if (c) px(x0 + i, y0 + j, c); } });
  }
  // Draw into a fresh layer, then stamp it down with a 1px outline.
  function part(lineCol, fn) {
    const base = L; L = layer(); fn(); const s = L; L = base;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (s[i]) base[i] = s[i];
      else if (lineCol && ((x && s[i - 1]) || (x < W - 1 && s[i + 1]) || (y && s[i - W]) || (y < H - 1 && s[i + W]))) base[i] = lineCol;
    }
  }

  // ---------- tiny sprites ----------
  const EYES = {
    open:  ['..kkk..', '.kwwkk.', 'kwwwkkk', 'kwwwkkk', 'kkwkkkk', 'kkkkkkk', 'kikkwwk', '.kiiwk.', '..kkk..'],
    star:  ['..kkk..', '.kwwkk.', 'kwwwkwk', 'kwwwkkk', 'kkwkkkk', 'kkkkwkk', 'kikwwwk', '.kiiwk.', '..kkk..'],
    joy:   ['.......', '.......', '..kkk..', '.kkkkk.', 'kk...kk', 'k.....k', '.......', '.......', '.......'],
    shut:  ['.......', '.......', '.......', '.......', 'k.....k', 'kk...kk', '.kkkkk.', '.......', '.......'],
    heart: ['.......', '.rr.rr.', 'rwwrrrr', 'rwrrrrr', 'rrrrrrr', '.rrrrr.', '..rrr..', '...r...', '.......']
  };
  const MOUTH = {
    smile: ['k.k.k', '.k.k.'], open: ['kkkkkkk', '.kdddk.', '.krrrk.', '..kkk..'], frown: ['.kkk.', 'k...k'],
    flat: ['kkk'], wavy: ['.k...k.', 'k.k.k.k', '...k...'], oh: ['.kk.', 'kddk', '.kk.'], yawn: ['.kkk.', 'kdddk', 'kdrdk', 'krrrk', '.kkk.'], grit: ['kkkkkkk', 'kwkwkwk', 'kkkkkkk']
  };
  const FX = {
    spark: ['..y..', '..w..', 'ywwwy', '..w..', '..y..'], dot: ['y'], tiny: ['.y.', 'ywy', '.y.'],
    heart: ['rr.rr', 'rwrrr', 'rrrrr', '.rrr.', '..r..'], z: ['kkkk', '..k.', '.k..', 'kkkk'], zs: ['kkk', '.k.', 'kkk'],
    tear: ['.b.', 'bwb', 'bbb', '.b.'], leaf: ['.gg', 'gGg', 'gg.'], ask: ['.kkk.', 'k...k', '...k.', '..k..', '.....', '..k..'],
    bang: ['kk', 'kk', 'kk', '..', 'kk'], steam: ['.ss.', 'ssss', '.ss.'], note: ['.kkk', '.k.k', '.k.k', 'kkkk', 'kk.k'],
    knot: ['.kkk..', 'k...k.', 'k.kk.k', '.k.k.k', '..kkk.'], bubble: ['.bb.', 'bw.b', 'b..b', '.bb.'], flake: ['b.b', '.w.', 'b.b'], petal: ['.w', 'ww']
  };
  const FXC = { y: hex('#ffc93c'), w: hex('#ffffff'), r: hex('#ff5d78'), k: hex('#8d7fd0'), b: hex('#58b7ee'), g: hex('#5e9c3f'), G: hex('#a5d46a'), s: hex('#c9c4d6') };

  // ---------- emotions: each returns a pose for time t ----------
  const S = (t, f, p = 0) => Math.sin(TAU * (f * t + p));
  const EMOTIONS = {
    idle:    { label: 'Idle',     pose: t => ({ hy: S(t, 1) * .6, tail: S(t, 1) * .25, ear: t > .55 && t < .68 ? .25 : 0, eye: t > .84 && t < .92 ? 'shut' : 'open', mouth: 'smile', fx: 'element' }) },
    happy:   { label: 'Happy',    pose: t => ({ hop: Math.abs(S(t, 1)) * 3, sq: 1 + S(t, 2) * .03, tail: S(t, 2) * .5, tilt: S(t, 1) * .07, eye: 'joy', mouth: 'open', blush: 1, arm: .35, fx: 'spark' }) },
    excited: { label: 'Excited',  pose: t => ({ hop: Math.abs(S(t, 1)) * 7, sq: 1 + (Math.abs(S(t, 1)) - .45) * .13, tail: S(t, 4) * .5, ear: -.1, eye: 'star', mouth: 'open', blush: 1, arm: 1, fx: 'stars' }) },
    love:    { label: 'Loving',   pose: t => ({ hy: S(t, 2) * .7, tilt: S(t, 1) * .11, tail: S(t, 2) * .4, eye: 'heart', mouth: 'smile', blush: 1, hug: 1, fx: 'heart' }) },
    proud:   { label: 'Proud',    pose: t => ({ sq: 1.05 + S(t, 1) * .015, hy: -1.5, tail: S(t, 1) * .2, eye: 'joy', mouth: 'smile', blush: .6, arm: -.3, fx: 'crown' }) },
    calm:    { label: 'Calm',     pose: t => ({ sq: 1 + S(t, 1) * .025, hy: S(t, 1) * .8, tail: S(t, 1) * .12, eye: 'shut', mouth: 'smile', blush: .6, fx: 'leaf' }) },
    comfort: { label: 'Comforting', pose: t => ({ hx: S(t, 1), hy: 1 + S(t, 1) * .5, tilt: .13 + S(t, 1) * .04, ear: .25, tail: S(t, 1) * .15, eye: t > .8 && t < .9 ? 'shut' : 'open', mouth: 'smile', blush: .7, hug: 1, hold: 'heart', fx: 'glow' }) },
    curious: { label: 'Curious',  pose: t => ({ tilt: t < .5 ? .16 : -.12, hx: t < .5 ? 1.5 : -1.5, earOne: .5, tail: S(t, 1) * .3, eye: 'open', mouth: 'oh', fx: 'ask' }) },
    sleepy:  { label: 'Sleepy',   pose: t => ({ sq: .95 + S(t, 1) * .02, hy: 3 + S(t, 1) * .9, tilt: .1, ear: .45, tail: 0, eye: 'shut', mouth: t < .45 ? 'oh' : 'flat', fx: 'z' }) },
    cheer:   { label: 'Cheering you on', pose: t => ({ hop: Math.abs(S(t, 1)) * 4, tilt: S(t, 1) * .1, tail: S(t, 2) * .5, eye: Math.floor(t * 4) % 2 ? 'joy' : 'star', mouth: 'open', blush: 1, arm: .8 + S(t, 2) * .2, pom: 1, fx: 'cheer' }) },
    breathe: { label: 'Breathing with you', pose: t => ({ sq: 1 + S(t, 1) * .045, hy: -S(t, 1) * .8, tail: S(t, 1) * .1, eye: 'shut', mouth: S(t, 1) > 0 ? 'oh' : 'smile', blush: .7, hug: 1, fx: 'ring' }) },
    brave:   { label: 'Brave for you', pose: t => ({ sq: 1.03 + S(t, 1) * .015, hy: -1, tilt: -.06, tail: S(t, 1) * .3, eye: t > .8 && t < .9 ? 'joy' : 'star', mouth: 'smile', blush: .7, armR: .9 + S(t, 2) * .1, cape: 1, fx: 'crown' }) }
  };

  // ---------- body parts ----------
  const rotAt = (px0, py0, x, y, a) => { const c = Math.cos(a), s = Math.sin(a); return [px0 + (x - px0) * c - (y - py0) * s, py0 + (x - px0) * s + (y - py0) * c]; };

  function ears(r, C, hy, p, front) {
    const h = r.head, k = h.k || 1;
    if (r.ears === 'none') return;
    for (const s of [-1, 1]) {
      const a = s * ((p.ear || 0) * (r.ears === 'long' ? 2 : .8) - (s > 0 ? p.earOne || 0 : 0) * (r.ears === 'long' ? -1.6 : .4)), X = v => CX + s * v * k, Y = v => hy + v * k;
      if (r.ears === 'fox' || r.ears === 'cat') {
        const tall = r.ears === 'fox' ? -23 : -19, bx = X(8), by = Y(-7), q = (x, y) => rotAt(bx, by, X(x), Y(y), a);
        part(C.fur[0], () => { P([q(1.5, -9), q(12.5, tall), q(15, -2)], C.fur); if (r.ears === 'fox') P([q(8.8, tall + 7), q(12.5, tall), q(13.6, tall + 8)], C.dark, { flat: 2 }); P([q(5.5, -9), q(11.3, tall + 5), q(12.6, -5)], C.inner, { flat: 3 }); });
      } else if (r.ears === 'round') {
        const [x, y] = rotAt(X(9), Y(-5), X(h.rx * (r.earLow ? .8 : .76)), Y(-h.ry * (r.earLow ? .62 : .74)), a * .5);
        part(C.fur[0], () => { const z = r.earSize || 3.6; E(x, y, z * k, z * k, C.fur); E(x, y + .6, z * .5 * k, z * .5 * k, C.inner, { flat: 3 }); });
      } else if (r.ears === 'long') {
        const bx = X(5.5), by = Y(-9), ang = a + s * .14, len = 9.6 * k, x = bx + Math.sin(ang) * len, y = by - Math.cos(ang) * len;
        part(C.fur[0], () => { E(x, y, 4.3 * k, 11 * k, C.fur, { rot: ang }); E(x, y + 1, 2.1 * k, 7.6 * k, C.inner, { rot: ang, flat: 3 }); });
      } else if (r.ears === 'fin') {
        const bx = X(11), by = Y(-1), q = (x, y) => rotAt(bx, by, X(x), Y(y), a);
        part(C.fur[0], () => { P([q(10, -7), q(22, -11), q(19, -4), q(22, 1), q(17, 2), q(18, 7), q(11, 5)], C.acc); line(...q(12, -4), ...q(19, -8), C.acc[2]); line(...q(12, 0), ...q(18, 0), C.acc[2]); });
      }
    }
  }

  function tail(r, C, p, stage) {
    const type = r.tail, by = G - 7, wag = p.tail || 0;
    const chain = (n, a0, bend, len, rad, tip, C1, C2) => {
      let x = CX + r.body.rx * .6, y = by, a = a0;
      const pts = [];
      for (let i = 0; i < n; i++) { const k = i / (n - 1); pts.push([x, y, rad(k), k]); x += Math.cos(a) * len; y -= Math.sin(a) * len; a += bend + wag * .16; }
      part(C1[0], () => { for (const [X, Y, R, k] of pts) E(X, Y, R, R, k > tip ? C2 : C1, k > tip ? { amp: .6, lift: .14 } : {}); });
    };
    const bushy = k => 2.6 + 4.6 * Math.sin(Math.PI * Math.pow(k, .75) * .93);
    if (type === 'bushy' || type === 'flame') {
      const n = stage === 5 ? [-.5, .75, .15] : [0], tip = type === 'flame' ? C.acc : C.light;
      n.forEach(o => chain(11, .15 + o + (p.tail || 0) * .3, .16, stage > 3 ? 2.7 : 2.4, bushy, .66, C.fur, tip));
    } else if (type === 'rudder') chain(10, -.05 + wag * .3, .2, 2.3, k => 3.9 - 2.4 * k, 2, C.fur, C.fur);
    else if (type === 'puff') part(C.fur[0], () => E(CX + r.body.rx + 1 + wag, G - 6, 4.6, 4.4, C.fur));
    else if (type === 'fluke') part(C.fur[0], () => { const x = CX + r.body.rx - 1; E(x, G - 5, 7, 4, C.fur, { rot: -.3 }); E(x + 7, G - 10 + wag * 3, 2.7, 5, C.fur, { rot: .5 }); E(x + 10, G - 6 + wag * 3, 2.7, 5, C.fur, { rot: 1.2 }); });
    else if (type === 'nub') part(C.fur[0], () => E(CX + r.body.rx, G - 7, 2.5, 2.5, C.fur));
  }

  function cape(r, C, p) {
    const w = r.body.rx, y = G - 21, f = Math.sin((p.t || 0) * TAU) * 1.6;
    part(C.cloth[0], () => {
      P([[CX - w + 1, y + 3], [CX + w - 1, y + 3], [CX + w + 13 + f, G - 4], [CX + w + 5 + f, G - 6], [CX + w, G - 1], [CX - w, G - 1], [CX - w - 5 - f * .4, G - 3]], C.cloth);
      for (let i = 0; i < 9; i++) { const [a, b] = xf(CX + w + 1 + (i * 5) % 9, y + 9 + i * 2); px(a, b, C.cloth[5]); }
    });
  }

  function markings(r, C, hy, stage) {
    const m = r.mark, gl = C.glow, top = hy - r.head.ry * .56;
    if (m === 'sun') { spr(['.y...y.', '..yyy..', 'y.y.y.y', '..yyy..', '.y...y.'], CX, top + .5, { y: gl[4] }); }
    if (m === 'moon') spr(['.yy.', 'yy..', 'yy..', '.yyy'], CX, top + .5, { y: gl[3] });
    if (m === 'star') spr(['..y..', 'yyyyy', '.yyy.', '.y.y.'], CX, top + .5, { y: gl[4] });
    if (m === 'drop') spr(['.y.', 'yyy', 'yyy', '.y.'], CX, top + .5, { y: gl[4] });
    if (m === 'stripes') for (const x of [-4, 0, 4]) line(CX + x, hy - r.head.ry + 1, CX + x * .8, hy - r.head.ry + 5, C.dark[2]);
    if (m === 'spots') for (const [x, y] of [[-8, -7], [-4, -9], [6, -8], [10, -4]]) E(CX + x, hy + y, 1.4, 1.1, C.dark, { flat: 3, on: 1 });
  }
  function swirl(x, y, c, flip) { spr(['.yyyy.', 'y....y', 'y.yy.y', 'y.y..y', 'y..yy.', '.y....'], x, y, { y: c }, { flip }); }

  function face(r, C, hy, p) {
    const h = r.head, k = h.k || 1, K = hex('#2a1c28'), f = r.face;
    let my = hy + 7.5 * k, ex = 6.8 * k, ey = hy + 1.5;
    if (f === 'fox') { for (const s of [-1, 1]) E(CX + s * 9 * k, hy + 7 * k, 7.5 * k, 5.5 * k, C.light, { on: 1, lift: .22 }); E(CX, hy + 6.5 * k, 6 * k, 5 * k, C.light, { on: 1, lift: .25 }); ex = 7.4 * k; my = hy + 7.5 * k; }
    if (f === 'boxy') { E(CX, hy + 8.4 * k, 8 * k, 5.4 * k, C.dark, { n: 3, on: 1, lift: .08, amp: .5 }); ex = 8.3 * k; ey = hy - .5; my = hy + 9.6 * k; }
    if (f === 'mask') { for (const s of [-1, 1]) E(CX + s * 5 * k, hy + 1.8 * k, 6.6 * k, 7.2 * k, C.light, { on: 1, lift: .25 }); E(CX, hy + 6.5 * k, 8 * k, 5 * k, C.light, { on: 1, lift: .22 }); ex = 6.2 * k; }
    if (f === 'muzzle') { E(CX, hy + 9 * k, 12 * k, 6 * k, C.light, { on: 1, lift: .2, amp: .4 }); E(CX, hy + 5.5 * k, 5 * k, 4 * k, C.light, { on: 1, lift: .25, amp: .4 }); ex = 7.8 * k; my = hy + 7.5 * k; }
    if (f === 'puffs') { for (const s of [-1, 1]) E(CX + s * 3.4, hy + 8.6, 4.2, 3.2, C.light, { on: 1, lift: .3 }); my = hy + 9.5; }
    if (f === 'soft') my = hy + 6.5 * k;
    const cheek = C.blush, b = p.blush || 0;
    for (const s of [-1, 1]) spr(b > .5 ? ['.rrrr.', 'rrrrrr', '.rrrr.'] : ['.rrr.', 'rrrrr'], CX + s * h.rx * .66, hy + 7.4 * k, { r: b > 1 ? hex('#ee6a55') : cheek });
    // eyes
    const eye = p.eye || 'open', set = EYES[eye];
    const m = { k: K, w: hex('#ffffff'), i: C.iris, r: hex('#f0486a') };
    spr(set, CX - ex, ey, m); spr(set, CX + ex, ey, m, {});
    // nose, mouth, whiskers
    const mo = MOUTH[p.mouth || 'smile'], mm = { k: K, d: hex('#6b2434'), r: hex('#f58b93'), w: hex('#ffffff') };
    if (f === 'mask') {
      const wide = /open|yawn|oh|grit/.test(p.mouth), o = ramp('#f59a2e');
      spr(wide ? ['.kkkkk.', 'koollok', '.kdddk.', '.koook.', '..kkk..'] : ['.kkkkk.', 'koollok', '.koook.', '..kkk..'], CX, hy + 4.5 * k, { k: o[0], o: o[3], l: o[5], d: hex('#7a2333') });
      if (/frown|wavy/.test(p.mouth)) spr(['.kkk.', 'k...k'], CX, hy + 9 * k, { k: C.light[1] });
    } else {
      if (f === 'boxy') { spr(['kk...kk'], CX, hy + 5.6 * k, { k: K }); }
      else spr(f === 'soft' ? ['nnn', '.n.'] : ['nnn', 'nnn', '.n.'], CX, my - 3.5, { n: f === 'soft' ? hex('#e88a94') : K });
      spr(mo, CX, my + (mo.length > 2 ? .8 : 0), mm);
      if (f === 'muzzle' || f === 'puffs') for (const s of [-1, 1]) for (const [a, b] of [[5.5, 8.2], [7, 9.6]]) spr(['k'], CX + s * a, hy + b, { k: C.light[1] });
    }
  }

  function wear(r, C, hy, stage, p, k) {
    const top = hy - r.head.ry * k, items = stage >= 5 ? r.wear.concat(r.mythic || []) : stage >= 4 ? r.wear : [];
    for (const w of items) {
      if (w === 'sprout') part(hex('#2d4420'), () => { const g = ramp('#6fae3c'); E(CX - 4, top - 2, 4, 2.2, g, { rot: .45 }); E(CX + 4, top - 2, 4, 2.2, g, { rot: -.45 }); E(CX, top - 3.5, 1.8, 3, g); });
      if (w === 'crown') part(C.acc[0], () => { P([[CX - 8, top + 3], [CX - 9, top - 4], [CX - 5, top - 1], [CX, top - 9], [CX + 5, top - 1], [CX + 9, top - 4], [CX + 8, top + 3]], C.acc); spr(['w', 'w'], CX, top - 2, { w: C.acc[5] }); });
      if (w === 'tiara') part(C.gold[0], () => { P([[CX - 8, top + 4], [CX - 7, top + 1], [CX, top - 5], [CX + 7, top + 1], [CX + 8, top + 4], [CX, top + 1]], C.gold); spr(['.b.', 'bwb', '.b.'], CX, top - .5, { b: C.acc[3], w: C.acc[5] }); });
      if (w === 'antlers') for (const s of [-1, 1]) part(ramp('#b98a55')[0], () => { const c = ramp('#c99a62'); for (const [a, b, d, e] of [[5, 2, 9, -8], [7, -3, 13, -5], [8, -6, 6, -10], [13, -5, 14, -9]]) { line(CX + s * a, top + b, CX + s * d, top + e, c[4]); line(CX + s * a + 1, top + b, CX + s * d + 1, top + e, c[2]); } });
      if (w === 'horns') for (const s of [-1, 1]) part(C.gold[0], () => P([[CX + s * 3, top + 3], [CX + s * 8, top + 4], [CX + s * 9, top - 6]], C.gold));
      if (w === 'bird') part(hex('#8a5a12'), () => { const y = ramp('#ffd23f'), d = top - 7 + (S(p.t, 2) > 0 ? 0 : -1); E(CX + 1, d, 3.6, 3, y); E(CX - 2, d - 3, 2.4, 2.3, y); spr(['k'], CX - 2, d - 3, { k: hex('#2a1c28') }); spr(['oo'], CX - 5, d - 2, { o: hex('#f08a24') }); });
      if (w === 'flower') part(hex('#8d7a66'), () => { const x = CX + 9, y = top + 5; for (let i = 0; i < 5; i++) E(x + Math.cos(i * TAU / 5) * 2.4, y + Math.sin(i * TAU / 5) * 2.4, 1.7, 1.7, ramp('#ffffff'), { flat: 3 }); E(x, y, 1.4, 1.4, ramp('#ffc93c'), { flat: 3 }); });
      if (w === 'halo') { const y = top - 6 + S(p.t, 1); for (let a = 0; a < TAU; a += .08) { const [x1, y1] = xf(CX + Math.cos(a) * 10, y + Math.sin(a) * 2.6); px(x1, y1, C.glow[Math.sin(a) > 0 ? 4 : 2]); } }
    }
  }
  function collar(r, C, stage) {
    const has = w => stage >= 4 && r.wear.includes(w) || stage >= 5 && (r.mythic || []).includes(w), y = G - r.head.y + r.head.ry - 4, w = r.body.rx - 1;
    if (has('gem')) { for (let i = -w; i <= w; i++) { const [a, b] = xf(CX + i, y + 3 - i * i / (w * 9) + 2); px(a, b, C.gold[4]); px(a, b + 1, C.gold[2]); } part(C.gold[1], () => spr(['.b.', 'bwb', 'bbb', '.b.'], CX, y + 7.5, { b: C.acc[3], w: C.acc[5] })); }
    if (has('garland')) for (let i = -w; i <= w; i += 2) { const g = ramp('#6fae3c'); E(CX + i, y + 6 - i * i / (w * 5), 1.8, 1.5, g); if (i % 4 === 0) spr(['w'], CX + i, y + 6 - i * i / (w * 5), { w: hex('#fff6c8') }); }
    if (has('scarf')) part(C.cloth[0], () => { E(CX, y + 5, w + 1, 3, C.cloth); P([[CX + 4, y + 6], [CX + 9, y + 6], [CX + 10 + S(T.t, 1), y + 16], [CX + 5 + S(T.t, 1), y + 16]], C.cloth); });
  }

  // ---------- props ----------
  function platform(r, C) {
    const p = r.ground, y = G + 1, T0 = T; T = { sq: 1, ox: 0, hop: 0 };
    const [a, b] = { sun: ['#7a4a1e', '#5b3315'], pond: ['#7ea34a', '#7d6a4a'], ice: ['#d6f1ff', '#7fb8e0'], rock: ['#8a8f86', '#5f6660'], garden: ['#86a857', '#6d5233'], none: [] }[p] || [];
    if (a) {
      const top = ramp(a), side = ramp(b);
      if (p !== 'sun') E(CX, y + 5, 31, 4.6, ramp(p === 'garden' ? '#b9c98a' : '#57b9cf'), { flat: 4 });
      part(side[0], () => { E(CX, y + 3.5, 27, 5, side); E(CX, y, 27, 5, top, { lift: .1 }); });
      if (p === 'sun') for (const q of [24, 17]) for (let t = 0; t < TAU; t += .03) px(CX + Math.cos(t) * q, y + Math.sin(t) * q * .17, C.glow[4]);
      const at = [[-22, 1], [-17, 3], [19, 2.5], [23, 0]];
      if (p === 'pond' || p === 'rock') for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { line(CX + s * (22 + i), y, CX + s * (23 + i * 1.8), y - 9 + i * 2, ramp('#5b8d3a')[2 + i % 3], 1); }
      if (p === 'garden') at.forEach(([x, d], i) => { spr(['.w.', 'wyw', '.w.'], CX + x, y + d - 2, { w: hex('#ffffff'), y: hex('#ffc93c') }, { raw: 1 }); });
      if (p === 'ice') for (const s of [-1, 1]) part(ramp('#7cc4f0')[0], () => { P([[CX + s * 21, y + 1], [CX + s * 24, y - 9], [CX + s * 26, y + 1]], ramp('#9ad8fa')); P([[CX + s * 24, y + 2], [CX + s * 29, y - 5], [CX + s * 28, y + 2]], ramp('#9ad8fa')); });
    }
    T = T0;
  }
  const hash = (x, y) => { const n = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return n - Math.floor(n); };
  const SYMBOL = {
    sun: ['y..y..y', '.y.y.y.', '..yyy..', 'yyyyyyy', '..yyy..', '.y.y.y.', 'y..y..y'], leaf: ['gg...gg', 'ggg.ggg', '.ggggg.', '...g...', '...g...', '...g...'],
    drop: ['...y...', '..yyy..', '.yyyyy.', 'yyyyyyy', 'yyyyyyy', '.yyyyy.'], swirl: ['.yyyy..', 'y....y.', 'y.yy..y', 'y.y.y.y', 'y..y..y', '.y...y.', '..yyy..'],
    moon: ['..yyy', '.yy..', 'yy...', 'yy...', '.yy..', '..yyy'], flake: ['...y...', '.y.y.y.', '..yyy..', 'yyyyyyy', '..yyy..', '.y.y.y.', '...y...'], star: ['...y...', '..yyy..', 'yyyyyyy', '.yyyyy.', '.yy.yy.', 'y.....y']
  };
  const zig = x => ((x % 6 + 6) % 6 < 3 ? (x % 6 + 6) % 6 : 6 - (x % 6 + 6) % 6);
  function shell(r, C, cy, clip) {
    E(CX, cy, 14, 18, C.shell, { egg: 1, clip });
    E(CX, cy, 14, 18, C.shell, { egg: 1, on: 1, flat: 2, clip: (i, j, u, v) => (!clip || clip(i, j)) && hash(i >> 1, j >> 1) > .83 && u * u + v * v < .85 });
  }
  function nest(r, front) {
    const b = ramp(r.ground === 'ice' ? '#6f6a72' : '#8a5a34'), T0 = T; T = { sq: 1, ox: 0, hop: 0 };
    part(b[0], () => {
      const y = front ? G + 1 : G - 3;
      E(CX, y, 21, front ? 5.5 : 5, b, { flat: front ? null : 1, clip: front ? (i, j) => j > G - 3 + Math.abs(i - CX) * -.05 : null });
      if (front) for (let i = -18; i < 18; i += 4) { line(CX + i, G - 1 + (i & 3), CX + i + 5, G + 3, b[4], 1); line(CX + i + 4, G, CX + i, G + 4, b[1], 1); }
    });
    T = T0;
  }

  function particles(kind, r, C, t, hy, stage) {
    const put = (s, x, y, m = FXC) => spr(FX[s], x, y, m, { raw: 1 }), k = r.head.k || 1;
    const rise = (names, n, spread, h, m) => { for (let i = 0; i < n; i++) { const p = (t + i / n) % 1; if (p > .9) continue; const s = i % 2 ? 1 : -1; put(p > .72 ? (names[0] === 'heart' ? 'heart' : 'dot') : names[i % names.length], CX + s * (spread + (i * 7) % 9) + S(p, 1, i / 3) * 2, hy + 6 - p * h, m); } };
    if (kind === 'spark') rise(['tiny', 'spark'], 4, 24, 26);
    if (kind === 'stars') rise(['spark', 'tiny'], 7, 23, 36);
    if (kind === 'heart') rise(['heart'], 4, 24, 30);
    if (kind === 'crown') for (let i = 0; i < 5; i++) { const a = Math.PI * (1.15 + i * .175), on = Math.floor(t * 8 + i) % 5; put(on < 2 ? 'spark' : 'dot', CX + Math.cos(a) * 28, hy + 8 + Math.sin(a) * 30); }
    if (kind === 'leaf') for (let i = 0; i < 3; i++) { const p = (t + i / 3) % 1; put(r.element === 'flake' ? 'flake' : 'leaf', CX + (i % 2 ? 1 : -1) * 24 + S(p, 1) * 5, 10 + p * 46); }
    if (kind === 'glow') for (let i = 0; i < 3; i++) { const p = (t + i / 3) % 1; if (p < .8) put('heart', CX + 23 + i * 3 + S(p, 1) * 2, hy - p * 22); }
    if (kind === 'z') for (let i = 0; i < 3; i++) { const p = (t + i / 3) % 1; put(p < .4 ? 'zs' : 'z', CX + 19 + p * 11, hy - 8 - p * 20, { k: hex('#8f92dc') }); }
    if (kind === 'ask') { put('ask', CX + 27, hy - 14 + S(t, 2)); }
    if (kind === 'cheer') { rise(['heart'], 2, 27, 26); rise(['spark', 'tiny'], 4, 25, 34); }
    if (kind === 'ring') { const q = 27 + S(t, 1) * 5; for (let a = 0; a < 24; a++) { const g = a * TAU / 24 + t * .26; put(a % 3 ? 'dot' : 'bubble', CX + Math.cos(g) * q, G - 26 + Math.sin(g) * q, { ...FXC, y: FXC.b }); } }
    if (kind === 'element' || stage >= 5) {
      const e = r.element, n = stage >= 5 ? 6 : 3, m = { ...FXC, y: C.glow[4], w: hex('#ffffff') };
      for (let i = 0; i < n; i++) { const p = (t + i / n) % 1; if (p > .85) continue; put(p > .6 ? 'dot' : e === 'spark' ? 'tiny' : e, CX + (i % 2 ? 1 : -1) * (25 + (i * 5) % 11), G - 14 - ((i * 17) % 34) - p * 9, m); }
    }
  }

  // ---------- compose ----------
  const COLORS = r => { const c = r.colors; return { fur: ramp(c.fur), light: ramp(c.light), dark: ramp(c.dark), inner: ramp(c.inner), acc: ramp(c.accent), cloth: ramp(c.cloth || c.accent), glow: ramp(c.glow), gold: ramp('#eab54a'), pom: ramp('#ff8fb1'), hero: ramp('#f0607a'), shell: ramp(c.shell), iris: hex(c.iris || '#8a4b22'), blush: hex(c.blush || '#ff9fa6') }; };

  function render(r, stage, emotion, t, o = {}) {
    const C = COLORS(r), p = { ...EMOTIONS[emotion].pose(t), t };
    L = layer(); const out = L;
    T = { sq: 1, ox: p.ox || 0, hop: 0, tilt: 0, hx: 0, hy: 0, t };
    const headOn = (hy, k = 1) => Object.assign(T, { head: 1, px: CX, py: hy + r.head.ry * k * .8, tilt: p.tilt || 0, hx: p.hx || 0, hy: p.hy || 0 });
    const headOff = () => { T.head = 0; };
    if (o.ground !== false && stage > 2) platform(r, C);

    if (stage === 1) { // egg: emotion shows through wobble, hop and glow
      nest(r, false);
      const e = { excited: .16, happy: .1, cheer: .14, brave: .08, curious: .12, love: .08 }[emotion] || .03;
      T.hop = (p.hop || 0) * .6; T.sq = p.sq || 1;
      Object.assign(T, { head: 1, px: CX, py: G - 2, tilt: S(t, 2) * e, hx: 0, hy: 0 });
      part(C.shell[0], () => { shell(r, C, G - 18); });
      const pulse = S(t, 1) > 0; spr(SYMBOL[r.symbol], CX, G - 16, { y: C.glow[pulse ? 5 : 4], g: ramp('#6fae3c')[pulse ? 4 : 3] });
      headOff(); T.hop = 0; T.sq = 1; nest(r, true);
      particles(p.fx, r, C, t, G - 26, 1);
      return { w: W, h: H, d: out };
    }
    if (stage === 2) { // hatching: head peeks out of the shell
      nest(r, false);
      const k = .84, baby = { ...r, head: { ...r.head, rx: r.head.rx * k, ry: r.head.ry * k, k: (r.head.k || 1) * k } }, hy = G - 29;
      const cut = j => (x, y) => y > j + zig(x);
      T.hop = (p.hop || 0) * .5;
      headOn(hy, k);
      ears(baby, C, hy, p);
      part(C.fur[0], () => { E(CX, hy, baby.head.rx, baby.head.ry, C.fur, { n: r.head.n }); markings(baby, C, hy, 2); face(baby, C, hy, p); });
      if (r.ears !== 'long') { const top = hy - r.head.ry * k - 1; part(C.shell[0], () => shell(r, C, top + 14, (x, y) => y < Math.round(xf(CX, top + 1)[1]) + 3 - zig(x))); }
      headOff();
      part(C.shell[0], () => shell(r, C, G - 15, cut(G - 20)));
      for (const s of [-1, 1]) part(C.fur[0], () => E(CX + s * 7, G - 18 - Math.max(0, p.arm || 0) * 4, 3, 2.4, C.fur));
      T.hop = 0; nest(r, true); particles(p.fx, baby, C, t, hy, 2);
      return { w: W, h: H, d: out };
    }

    const b = r.body, by = G - b.ry - 1, hy = G - r.head.y - (stage - 3), has = w => stage >= 4 && r.wear.includes(w) || stage >= 5 && (r.mythic || []).includes(w);
    T.hop = p.hop || 0; T.sq = p.sq || 1;
    // contact shadow
    { const T0 = T; T = { sq: 1, ox: 0, hop: 0 }; const s = 1 - T0.hop * .05; E(CX, G, 15 * s, 2.4, ramp('#4a4038'), { flat: 2, on: o.ground !== false ? 1 : 0 }); T = T0; }
    if (has('cape') || p.cape) cape(r, has('cape') ? C : { ...C, cloth: C.hero }, p);
    tail(r, C, p, stage);
    headOn(hy); if (r.ears === 'long') ears(r, C, hy, p); headOff();
    // body
    part(C.fur[0], () => {
      E(CX, by, b.rx, b.ry, C.fur, { n: b.n });
      if (b.belly) E(CX, by + (b.belly === 'full' ? 1 : -2), b.rx * (b.belly === 'full' ? .76 : .55), b.ry * (b.belly === 'full' ? .92 : .66), C.belly || C.light, { on: 1, lift: .12 });
      if (stage >= 4 && r.swirl) { swirl(CX - b.rx + 4, by + 3, C.glow[4]); swirl(CX + b.rx - 4, by + 3, C.glow[4], 1); }
    });
    // feet
    const foot = b.foot === 'orange' ? ramp('#e8943a') : b.foot === 'dark' ? C.dark : C.fur;
    if (b.foot !== 'none') for (const s of [-1, 1]) part(foot[0], () => E(CX + s * b.rx * .55, G - 1.5, 4.6, 2.6, foot, { lift: .15 }));
    collar(r, C, stage);
    // arms
    const arm = front => {
      const flip = r.arms === 'flipper', len = flip ? 5.6 : 4.2, w = flip ? 3 : 2.9, Cc = r.arms === 'flipper' ? C.fur : C.fur;
      for (const s of [-1, 1]) {
        let x = CX + s * (b.rx - .5), y = by - 2, a = -s * .25, A = s > 0 && p.armR != null ? p.armR : p.arm || 0;
        if (!!(p.hug || A > .5) !== front) continue;
        if (A > 0) { a = -s * (.25 + A * 2.1); x += s * A * 5; y -= A * 5; } else a = -s * (.25 - A * .9);
        if (p.hug) { x = CX + s * (flip ? 6 : 5); y = by + .5; a = s * 1.05; }
        part(Cc[0], () => E(x, y, w, len, Cc, { rot: a }));
        if (p.pom) part(C.pom[0], () => { const X = x + s * 3.5, Y = y - 6; E(X, Y, 4.6, 4.4, C.pom); for (let i = 0; i < 6; i++) { const [u, v] = xf(X + Math.cos(i * TAU / 6) * 4.6, Y + Math.sin(i * TAU / 6) * 4.4); px(u, v, C.pom[4]); px(u - Math.cos(i * TAU / 6) * 3, v - Math.sin(i * TAU / 6) * 3, C.pom[5]); } });
      }
    };
    arm(false);
    // head
    headOn(hy);
    if (r.ears !== 'long') ears(r, C, hy, p);
    part(C.fur[0], () => {
      E(CX, hy, r.head.rx, r.head.ry, C.fur, { n: r.head.n });
      if (r.face === 'fox') for (const s of [-1, 1]) P([[CX + s * 14, hy + 2], [CX + s * 21.5, hy + 8], [CX + s * 11, hy + 13]], C.light);
      face(r, C, hy, p); markings(r, C, hy, stage);
      const tp = hy - r.head.ry; P([[CX - 4, tp + 3], [CX - 2, tp - 3], [CX, tp], [CX + 3, tp - 4], [CX + 4, tp + 3]], C.fur, { flat: 4 });
    });
    wear(r, C, hy, stage, p, 1);
    headOff();
    if (r.holds && stage === 3 && !p.hug && !(p.arm > .3)) part(ramp('#f0a8a0')[0], () => { const c = ramp(r.holds === 'shell' ? '#f7b9ae' : '#ffb9cf'); if (r.holds === 'shell') { E(CX, by + 1, 4.4, 3.8, c); for (const d of [-3, 0, 3]) line(CX, by + 4, CX + d, by - 1, c[2]); } else { for (let i = 0; i < 5; i++) E(CX + Math.cos(i * TAU / 5 - 1.57) * 2.4, by + 1 + Math.sin(i * TAU / 5 - 1.57) * 2.4, 1.8, 1.8, c, { flat: 3 }); E(CX, by + 1, 1.4, 1.4, ramp('#ffc93c'), { flat: 3 }); } });
    arm(true);
    if (p.hold === 'heart') part(hex('#7a2340'), () => spr(['.rr.rr.', 'rwrrrrr', 'rwrrrrr', 'rrrrrrr', '.rrrrr.', '..rrr..', '...r...'], CX, by - 1.5, FXC));
    particles(p.fx, r, C, t, hy - T.hop, stage);
    return { w: W, h: H, d: out };
  }

  // ---------- recipes ----------
  const PETS = {
    solara: { id: 'bright_001', name: 'Solara', mood: 'Bright', kind: 'Sun fox', head: { rx: 18.5, ry: 15, k: 1.2, y: 30 }, body: { rx: 10, ry: 9, belly: 'chest' }, ears: 'fox', tail: 'bushy', face: 'fox', mark: 'sun', symbol: 'sun', ground: 'sun', element: 'spark', wear: ['gem'], mythic: ['halo'], arms: 'paw',
      colors: { fur: '#fb9a35', light: '#fff1d2', dark: '#6a2f16', inner: '#ffc98a', accent: '#ffcf4a', glow: '#ffd24d', shell: '#f7a02a', iris: '#b5561b' }, stages: ['Egg', 'Kit', 'Cub', 'Sun Pup', 'Mythic'] },
    cappi: { id: 'calm_001', name: 'Cappi', mood: 'Calm', kind: 'Capybara', head: { rx: 18, ry: 15.5, n: 2.8, k: 1.2, y: 30 }, body: { rx: 12.5, ry: 9, n: 2.2, foot: 'dark' }, ears: 'round', earSize: 2.7, tail: 'nub', face: 'boxy', mark: 'none', symbol: 'leaf', ground: 'pond', element: 'leaf', swirl: 1, wear: ['sprout', 'garland'], mythic: ['bird'], arms: 'paw',
      colors: { fur: '#cd8c4b', light: '#e3b377', dark: '#8a5638', inner: '#d98d7a', accent: '#8fc24d', glow: '#ffe07a', shell: '#e6c79a' }, stages: ['Egg', 'Pup', 'Young', 'Capy', 'Mythic'] },
    pebble: { id: 'heavy_001', name: 'Pebble', mood: 'Heavy', kind: 'Penguin', head: { rx: 17.5, ry: 15, k: 1.2, y: 30 }, body: { rx: 11.5, ry: 10, belly: 'full', foot: 'orange' }, ears: 'none', tail: 'none', face: 'mask', mark: 'none', symbol: 'drop', ground: 'ice', element: 'flake', wear: ['crown'], mythic: ['cape', 'gem'], arms: 'flipper',
      colors: { fur: '#4a5580', light: '#f3f4fb', dark: '#23283f', inner: '#8a93b8', accent: '#78c4f5', cloth: '#6fb4ec', glow: '#a5e2ff', shell: '#a9dcf5', iris: '#3f6fb0' }, stages: ['Egg', 'Chick', 'Waddle', 'Diver', 'Mythic'] },
    river: { id: 'tangled_001', name: 'River', mood: 'Tangled', kind: 'River otter', head: { rx: 19, ry: 14, n: 2.15, k: 1.2, y: 30 }, body: { rx: 10, ry: 9.5, belly: 'full' }, ears: 'round', earSize: 2.4, earLow: 1, tail: 'rudder', face: 'muzzle', mark: 'none', symbol: 'swirl', ground: 'rock', element: 'bubble', wear: ['gem'], mythic: ['antlers', 'cape'], arms: 'paw', holds: 'shell',
      colors: { fur: '#a06c49', light: '#ecd0a8', dark: '#4e2f22', inner: '#c08a6c', accent: '#35c8c4', cloth: '#2fae9f', glow: '#5fe6e0', shell: '#4ab4e8', iris: '#2f7fa8' }, stages: ['Egg', 'Pup', 'Whelp', 'Current', 'Mythic'] },
    luna: { id: 'dark_001', name: 'Luna', mood: 'Dark', kind: 'Moon bunny', head: { rx: 17.5, ry: 15, k: 1.15, y: 30 }, body: { rx: 10.5, ry: 9, belly: 'chest' }, ears: 'long', tail: 'puff', face: 'soft', mark: 'moon', symbol: 'moon', ground: 'garden', element: 'petal', wear: ['gem', 'cape'], mythic: ['tiara'], arms: 'paw', holds: 'flower',
      colors: { fur: '#f4efe9', light: '#ffffff', dark: '#9a8fa8', inner: '#f3b9a2', accent: '#a9d8f0', cloth: '#d9d3ee', glow: '#e9b84d', shell: '#f1e8d8', iris: '#5b3a5e' }, stages: ['Egg', 'Kitten', 'Dusk', 'Shadow', 'Mythic'] },
    pip: { id: 'blank_001', name: 'Pip', mood: 'Blank', kind: 'Snow seal', head: { rx: 19, ry: 15.5, k: 1.2, y: 27 }, body: { rx: 14.5, ry: 8.5, foot: 'none' }, ears: 'none', tail: 'fluke', face: 'puffs', mark: 'none', symbol: 'flake', ground: 'ice', element: 'bubble', wear: ['gem', 'cape'], mythic: ['crown'], arms: 'flipper',
      colors: { fur: '#dfe8f8', light: '#ffffff', dark: '#8da0c8', inner: '#c8d6f0', accent: '#86c9f7', cloth: '#a9d2f6', glow: '#8fd0ff', shell: '#c6d5f2', iris: '#3a62a8' }, stages: ['Egg', 'Pup', 'Floe', 'Glider', 'Mythic'] }
  };

  // ---------- generator ----------
  const PARTS = {
    ears: ['fox', 'cat', 'round', 'long', 'fin', 'none'], face: ['fox', 'muzzle', 'soft', 'puffs', 'boxy', 'mask'], tail: ['bushy', 'flame', 'rudder', 'puff', 'fluke', 'nub'],
    mark: ['none', 'sun', 'moon', 'star', 'drop', 'stripes', 'spots'], wear: ['gem', 'sprout', 'crown', 'tiara', 'antlers', 'horns', 'flower', 'scarf', 'cape', 'garland', 'halo', 'bird'],
    palette: {
      Ember: ['#d9482b', '#ffe2b8', '#5a1c1c', '#ffb48a', '#ffb52e', '#ffcc55'], Moss: ['#7d9a52', '#eef0cf', '#3d4f2b', '#c9d99a', '#e58f5c', '#f7e27a'], Dusk: ['#6b5a9c', '#e9dcf7', '#33274f', '#b79bd8', '#f29bb7', '#ffd98a'],
      Tide: ['#2f8fa8', '#d9f5ee', '#17495c', '#8ad4d2', '#ff9a76', '#9af0e4'], Blossom: ['#f0a5b4', '#fff3ee', '#8c4560', '#ffd2d0', '#7fc2a0', '#fff0a0'], Slate: ['#707d8f', '#f0f2f2', '#333c4a', '#aeb9c6', '#f2c14e', '#ffe28a'],
      Honey: ['#e2ae4a', '#fff6da', '#7a4f1c', '#f3cf8c', '#6fa8dc', '#fff2a8'], Midnight: ['#363a5e', '#bfc6ea', '#1b1c33', '#7880b8', '#8ee3ef', '#d8c8ff']
    }
  };
  function recipe(o) {
    const c = PARTS.palette[o.palette], big = o.face === 'boxy';
    return { id: 'custom', name: o.name || 'New pet', mood: o.mood || 'Blank', kind: 'Custom', head: { rx: 18, ry: 15, n: big ? 2.35 : 2, k: 1.2, y: 30 }, body: { rx: big ? 12 : 10, ry: 9, belly: o.face === 'mask' ? 'full' : o.face === 'boxy' ? 0 : 'chest', foot: 0 }, ears: o.ears, face: o.face, tail: o.tail, mark: o.mark,
      symbol: { sun: 'sun', moon: 'moon', drop: 'drop' }[o.mark] || 'star', ground: o.ground || 'garden', element: 'spark', wear: [o.wear], mythic: ['halo', 'gem', 'cape'].filter(w => w !== o.wear), arms: 'paw',
      colors: { fur: c[0], light: c[1], dark: c[2], inner: c[3], accent: c[4], cloth: c[4], glow: c[5], shell: '#' + mix(rgb(c[0]), rgb(c[1]), .55).map(v => Math.round(v).toString(16).padStart(2, '0')).join('') }, stages: ['Egg', 'Hatchling', 'Young', 'Grown', 'Mythic'] };
  }
  const NAMES = ['Mochi', 'Fern', 'Biscuit', 'Nimbus', 'Tansy', 'Orbit', 'Maple', 'Juno', 'Clover', 'Sorrel', 'Pixel', 'Wisp'];
  function random(rnd = Math.random) { const pick = a => a[Math.floor(rnd() * a.length)]; return { name: pick(NAMES), ears: pick(PARTS.ears), face: pick(PARTS.face), tail: pick(PARTS.tail), mark: pick(PARTS.mark), wear: pick(PARTS.wear), palette: pick(Object.keys(PARTS.palette)), ground: pick(['sun', 'pond', 'ice', 'rock', 'garden']) }; }

  const api = { W, H, G, FRAMES, FPS, render, PETS, EMOTIONS, PARTS, recipe, random };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.PetEngine = api;
})(typeof self !== 'undefined' ? self : this);
