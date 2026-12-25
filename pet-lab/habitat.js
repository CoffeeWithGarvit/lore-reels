/* Living pixel habitats: one per pet, lit by the clock. draw(ctx, kind, hour 0-24, frame, page) paints W x H pixels. */
const Habitat = (() => {
  const W = 180, H = 200, HZ = 112, FRONT = 138;
  const hx = c => typeof c === 'string' ? [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)) : c;
  const mx = (a, b, k) => { a = hx(a); b = hx(b); return a.map((v, i) => v + (b[i] - v) * k); };
  const B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], bay = (x, y) => (B[(y & 3) * 4 + (x & 3)] + .5) / 16;
  const rnd = (x, y) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5; return n - Math.floor(n); };
  // hour, sky top / middle / low, light on the land, how strong, darkness
  const DAY = [[0, '#10163a', '#22306a', '#4b5f9c', '#1e3080', .52, 1], [4.6, '#161c46', '#33407c', '#6f6fa6', '#1e3080', .50, 1], [6.2, '#6f86cc', '#e3a7bd', '#ffe0b0', '#c896be', .24, .12], [8.5, '#69b0e6', '#a9d8ee', '#fbf0cf', '#ffe9c0', .10, 0], [12.5, '#4fa3e0', '#93d2ee', '#e4f4dc', '#ffffff', 0, 0], [16, '#5aa4da', '#a8d3e4', '#fbeec2', '#ffd48a', .12, 0], [18.2, '#4a3d7c', '#c95f8b', '#f9a368', '#783460', .30, .22], [19.6, '#22245a', '#5d4688', '#c57a92', '#2c3078', .44, .8], [21, '#10163a', '#22306a', '#4b5f9c', '#1e3080', .52, 1], [24, '#10163a', '#22306a', '#4b5f9c', '#1e3080', .52, 1]];
  const light = h => { h = ((h % 24) + 24) % 24; let i = 0; while (DAY[i + 1][0] <= h) i++; const a = DAY[i], b = DAY[i + 1], k = (h - a[0]) / (b[0] - a[0]); return { sky: [1, 2, 3].map(j => mx(a[j], b[j], k)), tint: mx(a[4], b[4], k), amt: a[5] + (b[5] - a[5]) * k, dark: a[6] + (b[6] - a[6]) * k }; };
  const LAND = { bright: '#b3b84c', calm: '#6fa84a', heavy: '#d6eaf8', tangled: '#5fa27c', dark: '#8a86c4', blank: '#f0d9a4' };

  function draw(ctx, kind, hour, t, page) {
    hour = ((hour % 24) + 24) % 24;
    const im = new ImageData(W, H), d = im.data, s = light(hour), low = s.sky[2], night = s.dark > .5, white = [255, 255, 255], far = mx(low, s.sky[1], .4);
    const put = (x, y, q, a = 1) => { x = Math.floor(x); y = Math.floor(y); if (x < 0 || y < 0 || x >= W || y >= H) return; const i = (y * W + x) * 4; for (let c = 0; c < 3; c++) d[i + c] = d[i + c] + (q[c] - d[i + c]) * a; d[i + 3] = 255; };
    const L = (c, haze = 0) => mx(mx(c, s.tint, s.amt), far, haze);                       // a colour in this light
    const rect = (x, y, w, h, q, a) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) put(x + i, y + j, q, a); };
    const ell = (cx, cy, rx, ry, f, a) => { for (let y = -Math.ceil(ry); y <= ry; y++) for (let x = -Math.ceil(rx); x <= rx; x++) if ((x / (rx + .3)) ** 2 + (y / (ry + .3)) ** 2 <= 1) put(cx + x, cy + y, typeof f === 'function' ? f(x / rx, y / ry, x, y) : f, a); };
    // a round leafy or rocky mass: lit from the upper left, dithered into shade
    const blob = (cx, cy, rx, ry, c, haze = 0, rough = .16) => { const hi = L(mx(c, '#fff6c8', .34), haze), md = L(c, haze), sh = L(mx(c, '#1c3a4a', .36), haze); for (let y = -ry - 2; y <= ry + 2; y++) for (let x = -rx - 2; x <= rx + 2; x++) { const q = Math.hypot(x / rx, y / ry) + (rnd((cx + x) >> 1, (cy + y) >> 1) - .5) * rough * 2; if (q > 1) continue; const v = (x / rx + y / ry * 1.3) * .5 + (bay(cx + x | 0, cy + y | 0) - .5) * .55; put(cx + x, cy + y, v < -.34 ? hi : v < .26 ? md : sh); } };
    const art = (x, y, rows, pal) => rows.forEach((r, j) => [...r].forEach((c, i) => { if (pal[c]) put(x + i, y + j, pal[c]); }));
    const glow = (cx, cy, r, c, a = .5) => { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const q = Math.hypot(x, y) / r; if (q < 1 && bay(cx + x & 3, cy + y & 3) > q * .9) put(cx + x, cy + y, hx(c), a * (1 - q)); } };
    const ground = (top, c, haze, edge = .3) => { const q = L(c, haze), e = mx(q, kind === 'heavy' ? white : [255, 250, 210], edge * (1 - s.dark * .6)), k = mx(q, [30, 30, 80], .09); for (let x = 0; x < W; x++) { const y0 = Math.floor(top(x)); for (let y = y0; y < H; y++) put(x, y, y === y0 ? e : y - y0 > 7 && bay(x, y) < Math.min(.6, (y - y0) / 34) ? k : q); } };
    const pine = (x, y, h, c, haze, snow) => { for (let j = 0; j < h; j++) { const r = (j % 5) * .75 + j * .17 + .4; for (let k = -Math.floor(r); k <= r; k++) put(x + k, y - h + j, snow && j % 5 < 2 ? L('#f6fbff', haze) : L(k < 0 ? mx(c, '#fff0be', .2) : c, haze)); } rect(x, y, 1, 2, L('#6b4a36', haze)); };
    const water = (y0, y1, c, x0 = () => 0, x1 = () => W) => { for (let y = y0; y < y1; y++) { const k = (y - y0) / (y1 - y0), q = mx(mx(L(c), s.sky[1], .34 - k * .2), [12, 30, 70], k * .12); for (let x = Math.round(x0(y)); x < x1(y); x++) { const sp = rnd((x + Math.round(Math.sin(t / 5 + y) * 2)) >> 2, y * 3 + (t >> 2) % 5); put(x, y, sp > .93 ? mx(q, white, night ? .28 : .55) : sp < .07 ? mx(q, [20, 40, 90], .12) : q); } } };
    const flicker = i => .75 + .25 * Math.sin(t * .8 + i * 2.1);

    // ---- sky ----
    for (let y = 0; y < HZ + 12; y++) for (let x = 0; x < W; x++) { let k = Math.min(.999, y / HZ) * 16; k = Math.min(16, Math.floor(k + bay(x, y))) / 16 * 2; const i = Math.min(1, Math.floor(k)); put(x, y, mx(s.sky[i], s.sky[i + 1], k - i)); }
    if (s.dark > .15) for (let i = 0; i < 120; i++) { const x = rnd(i, 1) * W | 0, y = rnd(i, 2) * HZ * .86 | 0, a = s.dark * (.35 + .65 * Math.abs(Math.sin(t / 9 + i * 1.7))) * (i % 3 ? .55 : 1); put(x, y, [255, 250, 225], a); if (i % 17 === 0) for (const [p, q] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) put(x + p, y + q, [255, 250, 225], a * .45); }
    if (kind === 'heavy' && s.dark > .3) for (let x = 0; x < W; x++) for (let b = 0; b < 2; b++) { const y0 = 44 + b * 17 + Math.sin(x / 17 + t / 26 + b * 2) * 8 + Math.sin(x / 7 - t / 40) * 2.5; for (let j = 0; j < 22; j++) if (bay(x, y0 + j | 0) < 1 - j / 22) put(x, y0 - j, hx(b ? '#8c7df0' : '#5ff0c0'), .40 * s.dark * (1 - j / 24)); }
    if (night && t % 90 < 9) { const q = t % 90; for (let i = 0; i < 9; i++) put(158 - q * 5 + i, 24 + q * 2.4 - i * .5, white, .9 - i * .1); }
    { // sun and moon travel over the right side, clear of the name and the question
      const sun = hour >= 5.6 && hour < 19.2, k = sun ? (hour - 5.6) / 13.6 : ((hour + 24 - 19.2) % 24) / 10.4, x = 104 + 62 * k | 0, y = 98 - 58 * Math.sin(k * Math.PI) | 0, r = 8, c = sun ? mx('#fff0b0', '#ffc27a', Math.abs(k - .5) * 1.5) : hx('#faf4d6');
      glow(x, y, 21, sun ? '#fff3c4' : '#c9d4ff', sun ? .75 : .45); ell(x, y, r, r, c);
      if (!sun) { ell(x + 3, y - 2, 6.6, 6.6, mx(s.sky[0], s.sky[1], y / 60)); } else ell(x - 2, y - 2, 4, 4, mx(c, white, .45));
    }
    for (let i = 0; i < 5; i++) { const r = 9 + rnd(i, 8) * 9, cx = ((rnd(i, 6) * 230 + t * (.05 + i * .012)) % (W + 60)) - 30, cy = 33 + rnd(i, 7) * 44, c1 = mx(low, white, night ? .06 : .7), c2 = mx(low, s.sky[1], .45), a = night ? .32 : .88; for (const [px, py, q] of [[0, 0, 1], [-.75, .18, .62], [.7, .15, .7], [-.2, -.3, .72]]) ell(cx + px * r | 0, cy + py * r | 0, r * q, r * q * .5, (u, v) => v < .1 ? c1 : c2, a); rect(cx - r * 1.2, cy + r * .38, r * 2.5, 2, c2, a * .8); }

    // ---- shared bits ----
    const butterfly = (i, c) => { const x = 60 + i * 34 + Math.sin(t / 13 + i * 2) * 20 | 0, y = 126 + Math.sin(t / 7 + i) * 7 + i * 5 | 0, o = t + i & 2; put(x, y, L('#3d2b3a')); for (const k of o ? [-1, 1] : [-2, -1, 1, 2]) { put(x + k, y - 1, L(c)); if (!o) put(x + k, y, L(mx(c, white, .4))); } };
    const birds = c => { for (let i = 0; i < 4; i++) { const x = (t * .5 + i * 9 + (i & 1) * 5) % (W + 60) - 30 | 0, y = 88 - i * 3 + Math.sin(t / 11 + i) * 2 | 0, u = t + i & 4 ? -1 : 1; put(x, y, c); put(x - 1, y - (u > 0), c); put(x + 1, y - (u > 0), c); put(x - 2, y - (u > 0 ? 1 : -1), c); put(x + 2, y - (u > 0 ? 1 : -1), c); } };
    const fireflies = (n, c, top = 104) => { for (let i = 0; i < n; i++) { const a = Math.max(0, Math.sin(t / 8 + i * 2.4)) * s.dark, x = rnd(i, 21) * W + Math.sin(t / 19 + i) * 7 | 0, y = top + rnd(i, 22) * 58 + Math.cos(t / 15 + i) * 4 | 0; if (a > .15) { glow(x, y, 4, c, a * .75); put(x, y, mx(c, white, .6), a); } } };
    const tuft = (x, y, c) => { for (const [o, k] of [[-2, 1], [-1, 3], [0, 2], [1, 4], [2, 2]]) for (let j = 0; j < k; j++) put(x + o, y - j, L(mx(c, '#fffab4', .12 + j * .1))); };
    const flower = (x, y, c) => { put(x, y + 1, L('#4d8a45')); put(x, y + 2, L('#4d8a45')); for (const [p, q] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) put(x + p, y + q, L(c)); put(x, y, L('#ffd95a')); };
    const stone = (x, y, r, c = '#a9adb4') => blob(x, y, r, Math.max(2, r * .62 | 0), c, 0, .06);
    const base = LAND[kind];

    // ---- each home ----
    if (kind === 'bright') { // an old oak on a golden meadow, a windmill far off
      ground(x => 103 + Math.sin(x / 26 + 1) * 6 + Math.sin(x / 9) * 1.2, mx(base, '#8fae7a', .5), .56);
      const wx = 82, wy = 113; art(wx - 3, wy - 12, ['..aaa..', '.aaaaa.', '.wwwws.', '.wwdws.', '.wwwws.', '.wwwws.', 'wwwwwss', 'wwwdwss', 'wwwdwss'].map(r => r), { a: L('#c2603a', .2), w: L('#fff1d6', .2), s: L('#dcc3a2', .2), d: night ? hx('#ffd77a') : L('#8a5b3c', .2) }); for (let b = 0; b < 4; b++) { const a = t / 16 + b * Math.PI / 2; for (let j = 1; j < 10; j++) { put(wx + Math.cos(a) * j, wy - 9 + Math.sin(a) * j, L('#fffaf0', .1)); if (j > 3) put(wx + Math.cos(a + .17) * j, wy - 9 + Math.sin(a + .17) * j, L('#ead2b0', .1)); } }
      ground(x => 114 + Math.sin(x / 21 + 3) * 5 + Math.sin(x / 7) * .8, base, .30); for (let i = 0; i < 9; i++) blob(104 + i * 10, 115 + Math.sin(i * 2) * 3 | 0, 5 + i % 3, 5, '#8aa648', .26);
      ground(x => 127 + Math.sin(x / 30) * 4, mx(base, '#d8c04c', .25), .12); for (let i = 0; i < 90; i++) { const x = rnd(i, 31) * W | 0, y = 130 + rnd(i, 32) * 10 | 0; put(x, y, L('#e9cf5e')); put(x, y - 1, L('#f5e284')); }
      for (let j = 0; j < 34; j++) { const r = 4 + (j > 27 ? (j - 27) * .9 : 0) + (j < 6 ? (6 - j) * .5 : 0); for (let x = -r; x <= r; x++) put(27 + x, 111 + j, L(x < -r * .3 ? '#a8754a' : x > r * .4 ? '#6a4430' : rnd(x, j >> 2) > .75 ? '#75503a' : '#8b5e3e')); }
      for (const [x, y, r] of [[10, 101, 13], [44, 101, 13], [27, 92, 16], [16, 90, 12], [40, 89, 12], [28, 104, 11]]) blob(x, y, r, r * .8 | 0, '#c58a36'); for (let i = 0; i < 26; i++) put(6 + rnd(i, 41) * 44, 84 + rnd(i, 42) * 24, L(i % 2 ? '#f3bd55' : '#e07a3e'));
      ell(27, 134, 5, 7, L('#4c2f28')); ell(27, 135, 3.6, 5.4, night ? mx('#ffcf6b', '#ff9d4a', .2) : L('#6d4436')); if (night) glow(27, 135, 13, '#ffcf6b', .7);
      for (let i = 0; i < 5; i++) { const x = 54 + ((rnd(i, 51) * 50 + t * .3) % 60) - 14 | 0, y = 104 + ((t * .22 + i * 13) % 42) | 0; put(x + Math.sin(t / 6 + i) * 3, y, L(i % 2 ? '#f0a848' : '#e07a3e')); }
    }
    if (kind === 'calm') { // a warm spring between bamboo, with a lantern and floating yuzu
      for (let x = 0; x < W; x++) { const y0 = 98 - Math.max(0, 30 - Math.abs(x - 84) * .72) - Math.sin(x / 8) * 1.5 | 0; for (let y = y0; y < FRONT; y++) put(x, y, y < y0 + 9 + Math.sin(x * 1.3) * 3 && y0 < 86 ? L('#ffffff', .4) : L(x < 84 ? '#8fb0c0' : '#7899b0', .5)); }
      ground(x => 106 + Math.sin(x / 15) * 3, mx(base, '#3d7a5a', .3), .42); for (let i = 0; i < 19; i++) blob(i * 10, 107 + Math.sin(i * 3) * 3 | 0, 7, 6 + i % 3, i % 4 === 1 ? '#e59ab0' : '#5d9a56', .34);
      ground(() => 118, base, .12); water(121, 146, '#58c0c4', y => 14 - Math.sin((y - 121) / 25 * Math.PI) * 14, y => 100 + Math.sin((y - 121) / 25 * Math.PI) * 74);
      for (let i = 0; i < 13; i++) stone(4 + i * 14.4 | 0, 120 + (i % 3) - 1, 5 + i % 3, i % 2 ? '#a7aab0' : '#8f959e');
      for (const [x, y, r] of [[44, 136, 6], [62, 129, 4], [86, 138, 6]]) { ell(x, y, r, r * .42, L('#4f9f58')); ell(x - 1, y - 1, r - 2, 1, L('#83c878')); put(x + r, y, L('#58c0c4')); } art(41, 129, ['..p..', '.pwp.', 'pwwwp', '.ppp.'], { p: L('#f28fb4'), w: L('#ffe1ec') });
      for (let i = 0; i < 4; i++) { const x = 30 + i * 21 + Math.sin(t / 14 + i) * 2 | 0, y = 126 + (i * 7) % 15 + (Math.sin(t / 8 + i) > 0) | 0; ell(x, y, 2, 2, L('#ffb02e')); put(x - 1, y - 1, L('#ffe08a')); put(x, y - 3, L('#4d8a45')); }
      for (let i = 0; i < 9; i++) for (let j = 0; j < 20; j++) { const x = 20 + i * 11 + Math.sin(j / 4 + t / 8 + i) * 3 | 0, y = 126 - ((j * 1.7 + t * .4 + i * 5) % 34) | 0, a = .30 * (1 - (126 - y) / 36); if (bay(x, y) < .6) { put(x, y, white, a); put(x + 1, y, white, a); } }
      art(66, 102, ['....s....', '...sss...', '.sssssss.', 'sssssssss', '..syyys..', '..syyys..', '..syyys..', '.sssssss.', '....d....', '...sd....', '...sd....', '...sd....', '..sssd...', '.sssssdd.'], { s: L('#b4b8bc'), d: L('#8d939b'), y: s.dark > .2 ? hx('#ffd77a') : L('#6d7278') }); if (s.dark > .2) glow(70, 107, 17, '#ffcf6b', .75 * flicker(1));
      for (const [x, h, w] of [[3, 86, 3], [11, 74, 3], [18, 58, 2]]) for (let j = 0; j < h; j++) { const o = Math.sin(j / 30 + t / 30) * 1.6 * j / h; for (let k = 0; k < w; k++) put(x + k + o, 146 - j, L(j % 11 === 0 ? '#4f7d3a' : k ? '#7db650' : '#a9d672')); if (j % 11 === 5 && j > 20) for (let k = 0; k < 9; k++) { put(x + w + k + o, 146 - j + k * .5, L('#8bc65a')); if (k < 6) put(x + w + k + o, 147 - j + k * .5, L('#5f9a42')); } }
      ground(x => 145 + Math.sin(x / 23 + 2) * 2, base, 0);
    }
    if (kind === 'heavy') { // an igloo with a warm window beside icy water
      for (const [c, r, f, z] of [[34, 40, 0, .6], [96, 52, 1, .52], [156, 44, 2, .58]]) for (let x = c - r * 1.5 | 0; x < c + r * 1.5; x++) { const y0 = 112 - (r - Math.abs(x - c) * .68) + rnd(x >> 1, f) * 3 | 0; for (let y = y0; y < 118; y++) put(x, y, L(x + (y - y0) * .28 < c ? '#eef7ff' : bay(x, y) > .5 ? '#a8c8e6' : '#94b8dc', z)); }
      ground(x => 113 + Math.sin(x / 22) * 3, base, .35); for (let i = 0; i < 12; i++) pine(6 + i * 15 + rnd(i, 3) * 6 | 0, 117 + rnd(i, 4) * 3 | 0, 15 + rnd(i, 5) * 12 | 0, '#4f8292', .24, true);
      water(122, 142, '#4fa4dc'); for (const [x, y, w] of [[98, 127, 11], [150, 131, 14], [122, 137, 9]]) { const b = Math.sin(t / 12 + x) > 0; art(x, y - 3 + b, [' '.repeat(3) + 'w'.repeat(w - 6), ' ' + 'w'.repeat(w - 2), 'w'.repeat(w), 'b'.repeat(w)].map(r => r), { w: L('#fbfeff'), b: L('#9cc8ea') }); }
      ground(x => x < 82 ? 129 + Math.max(0, x - 58) ** 1.35 * .24 : 145 + Math.sin(x / 20) * 1.5, base, 0, .7);
      for (let y = -23; y <= 0; y++) for (let x = -27; x <= 27; x++) if ((x / 27) ** 2 + (y / 23) ** 2 <= 1) { const row = Math.floor(-y / 5), seam = -y % 5 === 0 || (x + row * 5 + 60) % 11 === 0; put(36 + x, 138 + y, L(seam ? '#b0d0ea' : x < -8 - y * .3 ? '#ffffff' : x > 13 ? '#cfe3f4' : '#ecf6fd')); }
      ell(45, 137, 9, 11, (u, v) => L(u < -.6 ? '#ffffff' : '#bcd8ee')); ell(46, 138, 6, 8, night ? hx('#ffc66a') : L('#4a6c96')); ell(24, 126, 2.5, 2.5, s.dark > .2 ? hx('#ffd98a') : L('#6f97c0')); if (s.dark > .2) { glow(46, 137, 18, '#ffc66a', .8 * s.dark); glow(24, 126, 9, '#ffd98a', .7 * s.dark); } rect(34, 139, 26, 8, L(base));
      art(68, 131, ['..www..', '.wkwkw.', '.wwoww.', '.rrrrr.', '.wwwrw.', 'wwwwwww', 'wwwwwww'], { w: L('#ffffff'), k: L('#2b3a55'), o: L('#ff9c42'), r: L('#e8697c') });
      ground(x => 146 + Math.sin(x / 25) * 1.5, base, 0, .7);
    }
    if (kind === 'tangled') { // a waterfall, a plank bridge and a pebbly river
      ground(x => 96 + Math.sin(x / 19 + 2) * 7, mx(base, '#5b8fa0', .4), .55); ground(x => 107 + Math.sin(x / 14) * 4, mx(base, '#2f6a5a', .25), .36); for (let i = 0; i < 13; i++) pine(64 + i * 10, 113 + i % 3 * 2, 15 + rnd(i, 5) * 13 | 0, '#3c7a63', .28);
      ground(() => 119, base, .1); water(122, 147, '#43b5c2');
      for (let x = 0; x < 58; x++) { const y0 = 84 + (x > 44 ? (x - 44) ** 1.5 * .8 : 0) + rnd(x >> 2, 3) * 3 | 0; for (let y = y0; y < 133 - rnd(x >> 2, 5) * 4; y++) { const n = rnd(x >> 2, y >> 2); put(x, y, y < y0 + 4 ? L(y === y0 ? '#a6d782' : '#6fb562') : L(n > .72 ? '#a4a9ae' : n < .2 ? '#6c757f' : '#878f98')); } }
      for (let x = 20; x < 37; x++) for (let y = 86; y < 132; y++) { const n = rnd(x, (y - t * 2) >> 3); put(x, y, L(n > .66 ? '#ffffff' : n > .33 ? '#bfeaf2' : '#7fd0e0')); } for (let i = 0; i < 26; i++) { const x = 28 + (rnd(i, t >> 1) - .5) * 32 | 0; ell(x, 131 + rnd(i, 9 + (t >> 1)) * 4 | 0, 2, 1, white, .7); }
      if (!night) for (let i = 0; i < 40; i++) { const a = Math.PI * (1.02 + i / 40 * .5); ['#ff9f9f', '#ffd58a', '#fff6a0', '#a8ecb0', '#9fd0ff'].forEach((c, k) => put(60 + Math.cos(a) * (30 - k), 134 + Math.sin(a) * (30 - k), hx(c), .34)); }
      for (let i = 0; i < 9; i++) { blob(3 + i * 6.5 | 0, 85 - i % 2 * 3, 4, 4, '#6fb562'); }
      for (let x = 72; x < 180; x++) { const y = 125 - Math.sin((x - 72) / 108 * Math.PI) * 7 | 0; rect(x, y, 1, 3, L(x % 5 === 0 ? '#7a5238' : '#b98a58')); put(x, y - 7, L('#c99a66')); if (x % 14 === 2) rect(x, y - 8, 2, 11, L('#8a6040')); }
      const f = t % 48; if (f < 14) { const x = 66 + f * 1.6 | 0, y = 139 - Math.sin(f / 14 * Math.PI) * 13 | 0; art(x, y, ['o.ooo.', 'ooookO', 'o.ooo.'], { o: L('#ff9a5a'), k: L('#402a30'), O: L('#ffc08a') }); }
      for (const [x, y, r] of [[8, 144, 8], [24, 148, 5], [72, 146, 7], [84, 149, 4], [170, 145, 9]]) stone(x, y, r); blob(8, 140, 5, 2, '#6fb562');
      ground(x => 148 + Math.sin(x / 17) * 2, base, 0); for (const x of [4, 9, 172, 177]) { for (let j = 0; j < 26 + x % 5; j++) put(x + Math.sin(j / 14 + t / 16) * j / 14, 152 - j, L('#5a9a58')); rect(x + Math.sin(2 + t / 16) * 1.8 - 1, 122 - x % 5, 3, 6, L('#8a5a3a')); }
    }
    if (kind === 'dark') { // a burrow under lavender hills, with mushrooms that wake at night
      ground(x => 97 + Math.sin(x / 24 + 4) * 8, mx(base, '#6c78b8', .4), .52);
      ground(x => 111 + Math.sin(x / 19 + 1) * 5, base, .30); for (let r = 0; r < 7; r++) for (let x = 0; x < W; x++) { const y = 114 + r * 3.6 + Math.sin(x / 19 + 1 + r * .1) * 4; if ((x + r) % 3) { put(x, y, L(x + r & 1 ? '#a884e0' : '#8b6cd0', .16 - r * .02)); put(x, y - 1, L('#c8aef2', .16 - r * .02)); } }
      for (const [x, y, h] of [[92, 112, 26], [168, 114, 32]]) { rect(x, y - h * .4 | 0, 2, h * .5, L('#6e5a86', .15)); for (const [a, b, r] of [[0, -.75, .3], [-.24, -.55, .24], [.26, -.55, .24]]) blob(x + a * h | 0, y + b * h | 0, h * r | 0, h * r * .85 | 0, '#c493d8', .14); }
      ground(x => 134 - Math.max(0, 27 - (x - 34) ** 2 / 34), '#7fae84', .04); ground(x => 140 + Math.sin(x / 26) * 3, '#86b487', 0);
      for (let i = 0; i < 34; i++) { const x = 6 + rnd(i, 61) * 56 | 0; put(x, 136 - Math.max(0, 27 - (x - 34) ** 2 / 34) + rnd(i, 62) * 5, L(i % 3 ? '#e8d8ff' : '#ffe58a')); }
      ell(34, 131, 12, 13, L('#6e5a70')); ell(34, 132, 10, 11, (u, v, x) => L(x % 5 === 0 ? '#8c5b86' : '#b07aa6')); rect(20, 144, 28, 4, L('#86b487')); ell(34, 127, 3.4, 3.4, s.dark > .2 ? hx('#ffdf94') : L('#74506e')); put(41, 134, hx('#ffd95a')); if (s.dark > .2) glow(34, 127, 15, '#ffd98a', .75 * s.dark);
      rect(54, 121, 1, 24, L('#5b4a66')); rect(54, 121, 7, 1, L('#5b4a66')); art(58, 123, ['.kkk.', 'kyyyk', 'kyyyk', '.kkk.'], { k: L('#5b4a66'), y: s.dark > .2 ? hx('#ffe39a') : L('#d8d2e8') }); if (s.dark > .2) glow(60, 125, 14, '#ffe39a', .8 * s.dark * flicker(3));
      for (const [x, y, r] of [[76, 146, 5], [84, 149, 3], [10, 148, 4], [172, 147, 5]]) { rect(x - 1, y - 2, 3, 6, L('#f3ecff')); const lit = s.dark, c = mx(L('#8f7ae0'), '#8ee3ef', lit * .85); for (let j = 0; j <= r * .8; j++) for (let k = -r; k <= r; k++) if ((k / (r + .3)) ** 2 + (j / (r * .8 + .3)) ** 2 <= 1) put(x + k, y - 2 - j, (k + j * 2) % 5 === 0 ? mx(c, white, .7) : c); if (lit > .1) glow(x, y - 3, r * 3, '#8ee3ef', .6 * lit * flicker(x)); }
      ground(x => 151 + Math.sin(x / 21) * 1.5, '#86b487', 0);
    }
    if (kind === 'blank') { // a sandy bay with a lighthouse, a little sail and a sandcastle
      water(HZ - 8, 142, '#3f9fd8'); for (let x = 118; x < 180; x++) { const y0 = 104 - Math.sin((x - 118) / 62 * Math.PI) * 9 | 0; for (let y = y0; y < 106; y++) put(x, y, L('#7fae8a', .42)); }
      const bx = 100 - (t * .06) % 70, by = 111 + Math.sin(t / 9) * 1 | 0; art(bx | 0, by - 13, ['.....m.....', '....wm.....', '...wwmr....', '..wwwmrr...', '.wwwwmrrr..', 'wwwwwmrrrr.', '.....m.....', 'bbbbbbbbbbb', '.bbbbbbbbb.', '..bbbbbbb..'], { m: L('#7a5238'), w: L('#ffffff'), r: L('#ff9d8a'), b: L('#b0663e') });
      for (const [x, y, r] of [[14, 127, 13], [34, 129, 12], [48, 131, 8], [24, 123, 10]]) blob(x, y, r, r * .6 | 0, '#8d949e', .03, .08);
      for (let j = 0; j < 23; j++) { const r = 5 + j * .13; for (let x = -Math.floor(r); x <= r; x++) { const c = (j / 6 | 0) % 2 ? '#e8697c' : '#fffaf2'; put(24 + x, 104 + j, L(x > r * .4 ? mx(c, '#5a5a90', .24) : c)); } } rect(17, 102, 15, 2, L('#55607c')); rect(20, 95, 9, 7, s.dark > .2 ? hx('#ffe9a0') : L('#cfe8f4')); rect(24, 95, 1, 7, L('#55607c')); art(19, 90, ['.....r.....', '...rrrrr...', '..rrrrrrr..', '.rrrrrrrrr.', 'rrrrrrrrrrr'], { r: L('#d8566c') }); rect(23, 120, 4, 7, L('#7a5238')); rect(23, 111, 3, 4, s.dark > .2 ? hx('#ffd98a') : L('#55607c'));
      if (s.dark > .2) { const a = Math.sin(t / 22) * .16 - .10; for (let j = 6; j < 160; j++) { const w = 1 + j * .10; for (let k = -w; k <= w; k++) if (bay(24 + j, 98 + k & 3) > .35) put(24 + j, 98 + j * a + k, hx('#fff2b8'), .30 * s.dark * (1 - j / 165)); } glow(24, 98, 16, '#ffe9a0', .85 * s.dark); }
      const tide = Math.sin(t / 14) * 2, sh = x => 137 + Math.sin(x / 18 + 1) * 2.5 + tide; ground(x => sh(x), mx(base, '#b89a78', .35), 0, 0); for (let x = 0; x < W; x++) { rect(x, sh(x) - 1, 1, 2, white, .85); if (rnd(x >> 2, 4) > .4) put(x, sh(x) - 4, white, .5); } ground(x => 143 + Math.sin(x / 18 + 1) * 2.5, base, 0, .5);
      art(58, 134, ['..r.......', '..rr......', '..k.....k.', '.ccc...ccc', '.c.c.c.c.c', '.ccccccccc', '.cccddcccc', 'ccccddcccc', 'cccccccccc'].map(r => r), { r: L('#ff8f9a'), k: L('#7a5238'), c: L('#dcb878'), d: L('#a88452') });
      art(82, 148, ['...o...', '..ooo..', 'ooooooo', '.ooooo.', '.oo.oo.'], { o: L('#ff8f6a') }); art(8, 149, ['.ppp.', 'pwpwp', '.www.'], { p: L('#ffb3c6'), w: L('#fff1f4') }); art(166, 151, ['.www.', 'wlwlw', '.www.'], { w: L('#fffaf0'), l: L('#d8c4e8') });
      for (let j = 0; j < 9; j++) put(170 + j, 143 + j * .3, L('#8fb86a'));
    }

    // ---- foreground plants ----
    const fg = Math.round(kind === 'dark' ? 153 : kind === 'bright' ? 142 : 150), spots = (n, f) => { for (let i = 0; i < n; i++) f(rnd(i, 71) * W | 0, fg + rnd(i, 72) * (182 - fg) | 0, i); };
    if (kind === 'bright') { ground(x => 141 + Math.sin(x / 24 + 2) * 2, base, 0); spots(40, (x, y, i) => i % 3 ? tuft(x, y + 3, base) : flower(x, y + 2, ['#ffffff', '#ff9a6a', '#ffc93c'][i % 9 / 3 | 0])); for (const [x, y, r] of [[8, 146, 5], [58, 144, 4], [70, 148, 5], [173, 145, 5]]) { const o = Math.sin(t / 14 + x) * 1 | 0; rect(x, y, 1, 22, L('#5c8a3a')); ell(x - 3, y + 12, 2, 1, L('#7bab4a')); ell(x + 3, y + 9, 2, 1, L('#7bab4a')); ell(x + o, y, r, r, (u, v, a, b) => L((a + b) % 3 === 0 ? '#f0a020' : '#ffcf3a')); ell(x + o, y, r * .5, r * .5, L('#7a4a2a')); } }
    if (kind === 'calm' || kind === 'tangled') spots(38, (x, y, i) => i % 4 ? tuft(x, y + 3, base) : flower(x, y + 2, kind === 'calm' ? '#ffe3ee' : ['#ffd0dc', '#fff0a8'][i & 1]));
    if (kind === 'heavy') spots(46, (x, y, i) => { put(x, y, L('#ffffff')); put(x + 1, y, L(i % 3 ? '#ffffff' : '#b8d6ee')); });
    if (kind === 'dark') spots(44, (x, y, i) => i % 3 ? tuft(x, y + 3, '#86b487') : (put(x, y + 1, L('#5d8468')), put(x, y + 2, L('#5d8468')), ell(x, y - 1, 1, 1, mx(L('#b69cf0'), '#cfe4ff', s.dark * .6)), put(x, y - 3, L('#d8c8ff'))));
    if (kind === 'blank') spots(60, (x, y, i) => put(x, y, L(i % 3 ? '#dfc188' : '#fff3d0')));

    // ---- who is around at this hour ----
    if (hour > 5.2 && hour < 8 && kind !== 'heavy') for (let y = 108; y < 132; y++) for (let x = 0; x < W; x++) if (bay(x, y) < .30 + .2 * Math.sin(x / 21 + t / 20 + y / 5)) put(x, y, white, .30 * (1 - Math.abs(y - 120) / 13));
    if (kind === 'heavy') for (let i = 0; i < 46; i++) put((rnd(i, 81) * W + Math.sin(t / 12 + i) * 5 + W) % W, (rnd(i, 82) * 190 + t * (.35 + rnd(i, 83) * .5)) % 190, white, .85);
    if (!night && (kind === 'bright' || kind === 'dark' || kind === 'tangled')) { butterfly(0, { bright: '#ffffff', dark: '#ffd0f0', tangled: '#6fd8ff' }[kind]); butterfly(1, { bright: '#ff9a5a', dark: '#b8d8ff', tangled: '#ffe07a' }[kind]); }
    if (!night) birds(kind === 'blank' ? L('#ffffff') : L(hour > 17 ? '#3a2a50' : '#5a6a8a', .1));
    if (s.dark > .3 && kind !== 'heavy' && kind !== 'blank') fireflies(kind === 'dark' ? 15 : 12, kind === 'dark' ? '#a8f0ff' : '#ffe98a');

    // ---- melt into the page, pixel by pixel ----
    const P = hx(page); for (let y = 160; y < H; y++) for (let x = 0; x < W; x++) { const k = (y - 160) / (H - 164), e = k * k * (3 - 2 * k); put(x, y, P, Math.min(1, Math.max(0, Math.round((e + (bay(x, y) - .5) * .12) * 12) / 12))); }
    ctx.putImageData(im, 0, 0);
  }
  return { draw, light, W, H, FEET: 161 };
})();
if (typeof module !== 'undefined') module.exports = Habitat;
