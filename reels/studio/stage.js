/* What every reel shares: easing, the living pets and worlds, camera, room, captions. */
const Stage = (() => {
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, k) => a + (b - a) * k, TAU = Math.PI * 2;
  const ease = k => { k = clamp(k); return k * k * k * (k * (k * 6 - 15) + 10); };               // starts and stops softly
  const part = (t, a, b) => clamp((t - a) / (b - a)), out = k => 1 - Math.pow(1 - clamp(k), 4);
  const spring = (t, freq = 2.2, damp = 5.5) => t <= 0 ? 0 : 1 - Math.exp(-damp * t) * Math.cos(TAU * freq * t);
  const rnd = n => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5; return v - Math.floor(v); };
  const sheet = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

  // ---- pets: poses melt into each other instead of switching ----
  const E = PetEngine, S = (t, n) => Math.sin(t * TAU * n);
  E.EMOTIONS.wave = { pose: t => ({ hy: S(t, 1) * .5, tilt: .05 + S(t, 1) * .03, tail: S(t, 2) * .4, eye: t > .45 && t < .95 ? 'joy' : 'open', mouth: 'open', blush: 1, armR: .84 + S(t, 3) * .16, fx: 'element' }) };
  E.EMOTIONS.look = { pose: t => ({ hy: 1.2 + S(t, 1) * .5, hx: S(t, .5) * 1.4, tilt: S(t, .5) * .07, eye: t > .84 && t < .91 ? 'shut' : 'open', mouth: 'smile', blush: .5 }) };
  const REST = { sq: 1 };
  function pose(t, track) { // track: [[seconds, emotion], ...]
    let i = 0; while (i < track.length - 1 && track[i + 1][0] <= t) i++;
    const loop = (t / 2) % 1, of = e => E.EMOTIONS[e].pose(loop), now = of(track[i][1]), k = i ? ease((t - track[i][0]) / .42) : 1;
    if (k >= 1) return now;
    const was = of(track[i - 1][1]), lead = k > .5 ? now : was, p = { ...lead };
    for (const n of ['hy', 'hx', 'tilt', 'tail', 'ear', 'earOne', 'hop', 'arm', 'armR', 'sq', 'ox', 'blush']) { const a = was[n], b = now[n]; if (a == null && b == null) continue; p[n] = lerp(a ?? REST[n] ?? 0, b ?? REST[n] ?? 0, k); }
    return p;
  }
  const petSheet = {};
  function pet(name, stage, t, track, key = 'a') {
    const c = petSheet[key] ??= sheet(E.W, E.H), x = c.getContext('2d'), p = pose(t, track);
    E.EMOTIONS.now = { pose: () => p };
    const im = x.createImageData(E.W, E.H); new Uint32Array(im.data.buffer).set(E.render(E.PETS[name], stage, 'now', (t / 2) % 1, { ground: false }).d); x.putImageData(im, 0, 0);
    return c;
  }
  /** Feet stay on (x, y); u is the size of one art pixel. */
  function putPet(ctx, c, x, y, u, { sx = 1, sy = 1, rot = 0 } = {}) { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(sx, sy); ctx.imageSmoothingEnabled = false; ctx.drawImage(c, -E.W / 2 * u, -E.G * u, E.W * u, E.H * u); ctx.restore(); }

  let worldSheet; const world = (kind, hour, t, page) => { worldSheet ??= sheet(Habitat.W, Habitat.H); Habitat.draw(worldSheet.getContext('2d'), kind, hour, t * 8, page); return worldSheet; };

  // ---- camera ----
  function camera(t, keys) { let i = 0; while (i < keys.length - 1 && keys[i + 1][0] <= t) i++; const a = keys[i], b = keys[i + 1]; if (!b) return a.slice(2); const k = ease((t - a[0] - a[1]) / (b[0] - a[0] - a[1])); return a.slice(2).map((v, j) => lerp(v, b[j + 2], k)); }
  const hand = (t, seed = 0) => [Math.sin(t * .9 + seed) * 5 + Math.sin(t * 2.1 + seed * 2) * 2 + Math.sin(t * .37) * 4, Math.cos(t * .7 + seed) * 6 + Math.sin(t * 1.7 + 1 + seed) * 2.4, (Math.sin(t * .53 + seed) * .5 + Math.sin(t * 1.3 + 2) * .16) * Math.PI / 180];

  const round = (x, a, b, w, h, r) => { x.beginPath(); x.roundRect(a, b, w, h, r); };
  const glow = (x, cx, cy, r, c, a) => { const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, `rgba(${c},${a})`); g.addColorStop(.55, `rgba(${c},${a * .38})`); g.addColorStop(1, `rgba(${c},0)`); x.fillStyle = g; x.fillRect(cx - r, cy - r, r * 2, r * 2); };

  /** An evening room, far out of focus: lamp light on one side, street lights through a window on the other. */
  function room(x, t, dx, dy) {
    const g = x.createLinearGradient(0, 0, 1080, 1920); g.addColorStop(0, '#1b1a2e'); g.addColorStop(.5, '#2a2233'); g.addColorStop(1, '#3b2a2b'); x.fillStyle = g; x.fillRect(0, 0, 1080, 1920);
    glow(x, 1010 + dx * .4, 430 + dy * .4, 820, '255,176,98', .50 + Math.sin(t * 1.7) * .012); glow(x, 60 + dx * .3, 1500 + dy * .3, 760, '196,110,84', .20);
    const C = ['255,196,120', '255,150,96', '150,178,255', '255,220,170', '236,130,140'];
    x.save(); x.globalCompositeOperation = 'screen';
    for (let i = 0; i < 17; i++) { const r = 34 + rnd(i) * 78, cx = (rnd(i + 20) * .62 - .04) * 1080 + dx * (.5 + rnd(i) * .5) + Math.sin(t * .22 + i) * 12, cy = rnd(i + 40) * 1000 - 30 + dy * .6 + Math.cos(t * .19 + i * 2) * 10, a = (.07 + rnd(i + 60) * .12) * (.82 + .18 * Math.sin(t * (.7 + rnd(i)) + i * 3));
      const q = x.createRadialGradient(cx, cy, 0, cx, cy, r); q.addColorStop(0, `rgba(${C[i % 5]},${a * .75})`); q.addColorStop(.86, `rgba(${C[i % 5]},${a})`); q.addColorStop(1, `rgba(${C[i % 5]},0)`); x.fillStyle = q; x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.fill(); }
    x.restore();
  }
  /** Dust floating close to the lens, catching the lamp. */
  function motes(x, t) { x.save(); x.globalCompositeOperation = 'screen'; for (let i = 0; i < 22; i++) { const s = 8 + rnd(i + 3) * 15, cx = ((rnd(i + 9) * 1240 + t * (8 + rnd(i) * 16)) % 1240) - 80 + Math.sin(t * .8 + i) * 18, cy = 1990 - ((rnd(i + 31) * 2080 + t * (16 + rnd(i + 5) * 26)) % 2080); glow(x, cx, cy, s * 2, '255,214,160', (.10 + rnd(i + 7) * .18) * (.6 + .4 * Math.sin(t * 1.3 + i * 2))); } x.restore(); }
  let grains; function finish(x, t) {
    const g = x.createRadialGradient(540, 930, 620, 540, 960, 1240); g.addColorStop(0, 'rgba(12,8,20,0)'); g.addColorStop(1, 'rgba(12,8,20,.50)'); x.fillStyle = g; x.fillRect(0, 0, 1080, 1920);
    if (!grains) { grains = sheet(256, 256); const q = grains.getContext('2d'), im = q.createImageData(256, 256); for (let i = 0; i < 65536; i++) { const v = rnd(i) * 255; im.data.set([v, v, v, 255], i * 4); } q.putImageData(im, 0, 0); }
    x.save(); x.globalAlpha = .045; x.globalCompositeOperation = 'overlay'; const f = Math.floor(t * 15); x.translate(-rnd(f) * 256, -rnd(f + 9) * 256); x.fillStyle = x.createPattern(grains, 'repeat'); x.fillRect(0, 0, 1340, 2180); x.restore();
  }
  /** Text the way people type it into Instagram: plain, white, softly shadowed. */
  function words(x, lines, cy, size, a = 1, dy = 0, weight = 700) { x.save(); x.globalAlpha = a; x.font = `${weight} ${size}px "Segoe UI"`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.shadowColor = 'rgba(10,6,20,.62)'; x.shadowBlur = size * .34; x.shadowOffsetY = size * .05; lines.forEach((l, i) => { const y = cy + dy + (i - (lines.length - 1) / 2) * size * 1.2; x.fillText(l, 540, y); x.fillText(l, 540, y); }); x.restore(); }
  /** Captions: one soft dark tab behind each line, so they read over anything. */
  function says(x, lines, cy, size, a = 1, dy = 0) { x.save(); x.globalAlpha = a; x.font = `600 ${size}px "Segoe UI"`; x.textAlign = 'center'; x.textBaseline = 'middle'; const step = size * 1.42; lines.forEach((l, i) => { const y = cy + dy + (i - (lines.length - 1) / 2) * step, w = x.measureText(l).width + size * .9; x.fillStyle = 'rgba(22,18,34,.74)'; round(x, 540 - w / 2, y - step / 2 - .5, w, step + 1, size * .34); x.fill(); x.fillStyle = '#fff'; x.fillText(l, 540, y - size * .03); }); x.restore(); }
  return { clamp, lerp, ease, part, out, spring, rnd, sheet, pet, putPet, world, camera, hand, round, glow, room, motes, finish, words, says, TAU };
})();
