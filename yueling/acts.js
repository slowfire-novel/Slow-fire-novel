'use strict';
/* acts.js: the twelve things to do, one a month, each seen through the eyes of the one doing it.
   Every scene is built in beats: what stands in front of you, what your hand does, what answers it, and the line of the fu it comes to rest on.
   ui.js supplies the hand (LF.g), the scene's own clock (A.t, A.st, A.dt), the caption (A.hud), the button's hint (A.hint), the named sounds (LF.sfx) and the camera;
   this file sets the eye and where it looks (LF.fp) and draws with the same boxes, glow points and smoke as the rest of the world. */
(function () {
const LF = window.LF, THREE = window.THREE, { M, G, Sm, E, sst, lerp, cl, hash2, gy, RIV, K, kind, I, spots, camera } = LF, { person, path, SHIRT, COAT, SKIN, PANTS, SHADOW } = LF.kit;
const TAU = Math.PI * 2, fr = x => x - Math.floor(x), ease = x => { x = cl(x, 0, 1); return x * x * (3 - 2 * x); };
const WHITE = [1, 1, 1], BLK = [.06, .06, .07], STRAW = [.86, .8, .62], WOOD = [.36, .25, .15], STONE = [.46, .45, .43], SNOW = [.95, .97, 1];
let A = null, TAP = null, REL = null, GS = null, st = 0, EYE = [0, 0, 0], F = [1, 0, 0], R = [0, 0, 1], U = [0, 1, 0];

// ---------- small tools
// the eye and what it looks at; a knock (A.shk) dies away in a third of a second
function eye(ex, ey, ez, lx, ly, lz) {
  const k = A.shk || 0; if (k > .001) { ex += Math.sin(A.t * 83) * k; ey += Math.sin(A.t * 97 + 1) * k; ez += Math.sin(A.t * 71 + 2) * k; A.shk = k * Math.exp(-A.dt * 9); }
  ey = Math.max(ey, gy(ex, ez) + .35); LF.fp = [ex, ey, ez, lx, ly, lz]; EYE = [ex, ey, ez];
  const dx = lx - ex, dy = ly - ey, dz = lz - ez, l = Math.hypot(dx, dy, dz) || 1; F = [dx / l, dy / l, dz / l];
  const rl = Math.hypot(F[0], F[2]) || 1; R = [-F[2] / rl, 0, F[0] / rl]; U = [R[1] * F[2] - R[2] * F[1], R[2] * F[0] - R[0] * F[2], R[0] * F[1] - R[1] * F[0]];
}
const vs = (r, u, f) => [EYE[0] + R[0] * r + U[0] * u + F[0] * f, EYE[1] + R[1] * r + U[1] * u + F[1] * f, EYE[2] + R[2] * r + U[2] * u + F[2] * f];   // a point given as right, up, forward of the eye
function stick(p, q, th, c) { const dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2], l = Math.hypot(dx, dy, dz) || .001; M.box((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2, l, th, th, c, -Math.atan2(dz, dx), 0, Math.asin(cl(dy / l, -1, 1))); }
const first = k => { if (A['_' + k]) return false; A['_' + k] = 1; return true; };
const go = s => { A.s = s; A.st = 0; st = 0; };   // st is the time spent in the present beat
const sfx = (n, v) => { if (LF.sfx) LF.sfx(n, v); };
const end = s => { if (first('end')) A.dur = A.t + s; };
const CN = '零一二三四五六七八九';
function cn(n) { n = Math.round(n); if (n < 10) return CN[n]; if (n < 20) return '十' + (n % 10 ? CN[n % 10] : ''); if (n < 100) return CN[(n / 10) | 0] + '十' + (n % 10 ? CN[n % 10] : ''); return '百余'; }
const V3 = new THREE.Vector3();
// where a point shows on screen. A game runs before ui.js puts the camera at the eye (the overview camera has just moved), so during a game use
// the snapshot of last frame's first-person camera, which is what the player is looking at (head turns included)
function ndc(x, y, z) { V3.set(x, y, z).project(LF.act && LF.fpSnap ? LF.fpSnap : camera); return V3.z < 1 ? [V3.x, V3.y] : null; }
const sky = (az, alt, r) => { const a = az * Math.PI / 180, b = alt * Math.PI / 180; return [EYE[0] + Math.cos(b) * Math.cos(a) * r, EYE[1] + Math.sin(b) * r, EYE[2] + Math.cos(b) * Math.sin(a) * r]; };   // az 0 is east, 90 south
// a jumping, cheering figure: person() with both arms thrown up
function cheerer(x, z, c, s, y, hd, k) { const j = Math.abs(Math.sin(A.t * 8 + k * 1.7)) * .22 * s, px = -Math.sin(hd), pz = Math.cos(hd); person(x, z, c, s, y + j, hd); for (const d of [-1, 1]) M.box(x + px * .2 * s * d, y + j + .98 * s, z + pz * .2 * s * d, .08 * s, .34 * s, .08 * s, SKIN); }
// a red-winged blackbird: black, with a red and yellow shoulder. flap null is a bird on its perch
function bird(x, y, z, hd, flap, s, show) {
  const c = Math.cos(hd), n = Math.sin(hd); M.box(x, y, z, .3 * s, .13 * s, .13 * s, BLK, -hd); M.box(x + c * .18 * s, y + .05 * s, z + n * .18 * s, .1 * s, .1 * s, .1 * s, BLK, -hd); M.box(x - c * .21 * s, y - .02 * s, z - n * .21 * s, .16 * s, .04 * s, .1 * s, BLK, -hd);
  if (flap === null) { const e = 1 + (show || 0) * .9; M.box(x + c * .04 * s, y + .05 * s, z + n * .04 * s, .1 * s * e, .06 * s * e, .16 * s * e, [.98, .1, .05], -hd); M.box(x + c * .04 * s, y + .01 * s, z + n * .04 * s, .11 * s * e, .02 * s, .165 * s * e, [.98, .84, .3], -hd); return; }
  const w = Math.sin(flap) * .9; for (const d of [-1, 1]) { const ox = -n * d, oz = c * d; M.box(x + ox * .18 * s, y + .03 * s + w * .07 * s, z + oz * .18 * s, .16 * s, .025 * s, .3 * s, BLK, -hd, d * w); M.box(x + ox * .07 * s + c * .05 * s, y + .06 * s, z + oz * .07 * s + n * .05 * s, .09 * s, .035 * s, .08 * s, [.98, .1, .05], -hd); }
}
// a ring of spray where something hits the water
function splash(x, y, z, a, big) { if (a < 0 || a > 1.6) return; const r = .25 + a * 1.3 * big, h = Math.sin(Math.min(1, a / .55) * Math.PI) * 1.5 * big, f = 1 - a / 1.6;
  for (let k = 0; k < 16; k++) { const an = k * .393 + a, sz = .07 * f + .02; M.box(x + Math.cos(an) * r * (.6 + .4 * hash2(k, 5)), y + h * (.4 + .6 * hash2(k, 6)), z + Math.sin(an) * r * (.6 + .4 * hash2(k, 7)), sz, sz, sz, [.93, .97, 1], an); }
  for (let k = 0; k < 8; k++) { const an = k * .785; M.box(x + Math.cos(an) * (r + .2), y + .03, z + Math.sin(an) * (r + .2), .3 * f + .05, .03, .1, [.86, .9, .93], -an + 1.57); } for (let k = 0; k < 4; k++) Sm.pt(x + Math.cos(k * 1.6) * r * .5, y + .2 + h * .5, z + Math.sin(k * 1.6) * r * .5, .5 * big, .93, .96, 1, f * .2); }

// ---------- 三月 惊鸟: walk into the pale reeds and the red-winged blackbirds go up
// (Gemini Neon, games round 8) a clap on the bog deck flushes the blackbirds and two ducks; they wheel over the bleached reeds and settle
function reedbirds() {   // (Wave 4, Gemini Neon) three claps, each on the reeds' tightening sway; the flock flushes on the third
  const ex = 28, ez = 32.4, y0 = gy(ex, ez), BY = LF.kit.bogY(), t = A.t, dt = A.dt;
  const GK = LF.gameKit, ezk = GK ? GK.ease('reedbirds') : 1;

  // --- 1. State and beats (0 a three-clap crescendo as the reed sway tightens, 1 the full flush, the wheel and the settling, 2 the encore and the line)
  if (first('i')) {
    A.hint = '苇摇将定，拍手三声（0/3）'; A.look = true;
    A.l = [28, y0 + 2.15, 37.2];
    A.bp = []; A.sing = t; A.nx = t + 2.4; A.wave = -9; A.clap = -9;
    A.claps = 0; A.hits = 0; A.rBeat = 0; A.inWin = false; A.waveAmp = 1; A.lastAct = 0;
    sfx('conk');
  }
  if (A.s === 0) {
    const period = [1.45, 1.15, .9][Math.min(2, A.claps)];
    A.rBeat += dt / period;
    if (A.rBeat >= 1.08) A.rBeat -= 1.08;
    const winLo = .62 / ezk;
    A.inWin = A.rBeat >= winLo && A.rBeat <= 1.05;
    if (TAP) {
      const ok = A.inWin;
      A.claps++; A.clap = t; A.lastAct = t; A.wave = t + .14;
      A.rBeat = 0; A.inWin = false;
      if (ok) {
        A.hits++;
        if (GK) GK.hit(A.claps >= 3 ? 1.2 : .85, 'tock'); else sfx('tock');
      } else {
        if (GK) GK.miss('tock'); else sfx('tock', .6);
      }
      sfx('rustle', .45 + A.claps * .18);
      if (A.claps < 3) {
        A.waveAmp = .48 + A.claps * .22;
        A.shk = .018 + A.claps * .008;
        A.hint = '苇摇渐急，再拍（' + A.claps + '/3）';
      } else {
        A.waveAmp = 1;
        go(1); A.hint = '';
      }
    } else if (t - A.lastAct > 6.5) {
      A.waveAmp = .65;
      go(1); A.hint = ''; A.clap = t;
    }
  }

  const cf = A.s === 1 ? st - .14 : -1;   // the clock after the palms meet (0.14 s of anticipation)
  if (A.s === 1 && cf >= 0 && first('hit')) {
    A.wave = t; A.shk = .038;
    sfx('tock'); sfx('rustle'); sfx('flap');
  }
  if (A.s === 1 && st > 8.6) {
    go(2); A.hud = '枯苇犹白，赤羽已鸣。'; end(5.5);
  }
  if (A.s === 2 && st > .4 && first('fin')) {
    if (GK) GK.result({ key: 'reedbirds', score: A.hits, unit: '/ 3 拍', better: 'high', ok: A.hits >= 2, line: '枯苇犹白，赤羽已鸣。' });
    A.hud = '枯苇犹白，赤羽已鸣。';
  }
  // the birds' and the ducks' sounds
  if (A.s === 0 && t > A.nx) { A.nx = t + 2.5; A.sing = t; sfx('conk'); }
  if (A.s === 1 && cf > 0) {
    for (let k = 0; k < 6; k++) if (cf > .06 + k * .26 && first('ck' + k)) sfx('check');
    if (cf > .18 && first('dk')) sfx('splash', .75);
    if (cf > .65 && first('dk2')) sfx('splash', .45);
  }
  if (A.s === 2 && st > .55 && first('s2')) { A.sing = t; sfx('conk'); }

  // --- 2. Bleached reeds, the tightening sway and each clap's ring of shock
  const perch = [], wAge = t - A.wave;
  const syncSway = A.s === 0 ? Math.sin(cl(A.rBeat, 0, 1) * Math.PI) * (.04 + A.claps * .028) : 0;
  for (let k = 0; k < 68; k++) {
    const isHero = k === 0;
    const x = isHero ? ex - .95 : 23.6 + hash2(k, 201) * 8.8;
    const z = isHero ? ez + 3.25 : 34.4 + hash2(k, 202) * 3.2;
    const y = gy(x, z), h = isHero ? 2.15 : 2.1 + hash2(k, 203) * .85;
    const dx = x - ex, dz = z - (ez + 1.0), dist = Math.hypot(dx, dz) + .001;
    let bendX = Math.sin(t * (1.25 + A.claps * .35) + k * .65) * .035 + syncSway;
    let bendZ = Math.cos(t * 1.05 + k * .5) * .02 + syncSway * .6;
    if (wAge > 0 && wAge < 2.6) {
      const front = wAge * 9.0, env = Math.exp(-Math.pow((dist - front) / 1.35, 2)) * Math.exp(-wAge * .95);
      const vib = Math.sin(wAge * 16 - dist * 1.4) * .07 * Math.exp(-wAge * 1.4);
      const push = (.24 * env + vib) * A.waveAmp;
      bendX += (dx / dist) * push; bendZ += (dz / dist) * push;
    }
    const tx = x + bendX * h, tz = z + bendZ * h;
    M.box(x + bendX * h * .5, y + h * .5, z + bendZ * h * .5, .042, h, .042, STRAW, 0, bendZ, -bendX);
    M.box(tx, y + h + .08, tz, .075, .22, .075, [.78, .72, .58], 0, bendZ, -bendX);
    if (k < 15) {
      const py = k < 3 ? y + h + .22 : y + h * (.62 + hash2(k, 204) * .22);
      perch.push([tx, py, tz]);
    }
  }
  if (A.s === 0 && perch[0]) {
    if (A.inWin) G.pt(perch[0][0], perch[0][1] + .18, perch[0][2], .48, 1, .9, .55, .75);
    if (GK) {
      const lbl = A.inWin ? ['一拍', '二拍', '三拍'][Math.min(2, A.claps)] : '待摇';
      GK.marker(perch[0][0], perch[0][1] + .36, perch[0][2], lbl, A.inWin ? '#ffe28a' : '#d8cfb8');
    }
  }

  // --- 3. Two ducks resting on open bog water, then skittering up and away on the last clap
  for (let k = 0; k < 2; k++) {
    const x0 = 26.2 + k * 1.55, z0 = 39.2 + k * 1.15;
    const u = A.s === 1 ? cf - .12 - k * .16 : -1;
    if (u < 0) {
      const bob = Math.sin(t * 2.4 + k * 2.1) * .03, yaw = -.35 + Math.sin(t * .7 + k) * .18;
      M.box(x0, BY + .08 + bob, z0, .42, .16, .2, [.44, .35, .26], yaw);
      M.box(x0 + Math.cos(yaw) * .2, BY + .18 + bob, z0 - Math.sin(yaw) * .2, .13, .13, .13, k ? [.4, .32, .22] : [.1, .38, .24], yaw);
    } else if (u < 4.6) {
      const run = Math.min(u, 1.15), lift = Math.max(0, u - 1.05);
      const x = x0 + u * 3.1, z = z0 + u * 1.65;
      const y = BY + .1 + lift * 1.35 + (u < 1.1 ? Math.abs(Math.sin(u * 20)) * .08 : 0);
      const w = Math.sin(t * 24 + k) * .85;
      M.box(x, y, z, .42, .16, .18, [.45, .36, .26], -.48);
      M.box(x + .21, y + .09, z + .1, .13, .12, .12, k ? [.4, .32, .22] : [.1, .38, .24], -.48);
      for (const d of [-1, 1]) M.box(x - .08 * d, y + .05 + w * .06, z + .18 * d, .22, .03, .32, [.52, .47, .42], -.48, d * w);
      if (run < 1.15) {
        for (let q = 0; q < 6; q++) G.pt(x - q * .28, BY + .09 + hash2(q, 51) * .12, z - q * .14 + (hash2(q, 52) - .5) * .25, .42, .92, .96, 1, .75 * (1 - q / 6));
      }
    }
  }

  // --- 4. The two-handed clap (drawn after eye(), at the end)
  const drawClap = () => {
    const ct = t - A.clap;
    if (A.clap < 0 || ct < 0 || ct > .58) return;
    const rise = sst(0, .1, ct), drop = sst(.26, .58, ct);
    const snap = sst(.1, .145, ct), open = sst(.17, .36, ct);
    const sep = .19 * (1 - snap) + .11 * open;
    const yOff = -.38 + .2 * rise - .24 * drop;
    const yaw = -Math.atan2(F[2], F[0]);
    const CUFF = [.26, .28, .32];
    for (const d of [-1, 1]) {
      const palm = vs(d * (.03 + sep), yOff, .56 - .04 * snap), fing = vs(d * (.026 + sep * .9), yOff + .1, .58 - .04 * snap);
      const arm = vs(d * (.09 + sep * 1.15), yOff - .14, .48);
      M.box(palm[0], palm[1], palm[2], .085, .095, .034, SKIN, yaw, 0, d * (.28 * (1 - snap) + .08));
      M.box(fing[0], fing[1], fing[2], .07, .09, .028, SKIN, yaw, 0, d * (.2 * (1 - snap) + .05));
      M.box(arm[0], arm[1], arm[2], .09, .18, .06, CUFF, yaw, .25, d * .35);
    }
    if (ct >= .14 && ct < .34) {
      const p = (ct - .14) / .2, r = .04 + p * .18;
      for (let q = 0; q < 8; q++) {
        const a = q * .785 + p * .5, pt = vs(Math.cos(a) * r, yOff + Math.sin(a) * r, .49);
        Sm.pt(pt[0], pt[1], pt[2], .22, .9, .88, .82, .45 * (1 - p));
      }
    }
  };

  // --- 5. Fifteen red-winged blackbirds: perched, stirring on claps one and two, flushed, wheeling, settling
  const C = [
    28 + 5.2 * Math.cos(.72 * Math.max(0, cf) + 1.85),
    BY + 2.95 + .85 * Math.sin(Math.max(0, cf) * .95),
    39.6 + 2.8 * Math.sin(.72 * Math.max(0, cf) + 1.85)
  ];
  let up = 0;
  for (let j = 0; j < 15; j++) {
    const p = perch[j];
    const d = j === 0 ? 0 : .04 + j * .055;
    const u = A.s === 1 ? cf - d : -1;
    const rise = u > 0 ? ease(u / 1.05) : 0;
    const land = u > 0 ? 1 - ease((u - 5.2 - (j % 4) * .22) / 2.0) : 0;
    const b = rise * land;
    const side = (j % 2 ? 1 : -1) * (1.2 + (j % 5) * .65);
    const fanEnv = Math.sin(Math.min(1, Math.max(0, u / 1.6)) * Math.PI);
    const ang = j * 2.35 + Math.max(0, cf) * 1.85;
    const rad = 1.6 + (j % 4) * .55;
    const ox = C[0] + Math.cos(ang) * rad + side * fanEnv * .9;
    const oy = C[1] + Math.sin(j * 1.3 + Math.max(0, cf) * 2.2) * .65 + fanEnv * .45;
    const oz = Math.max(ez + 3.4, C[2] + Math.sin(ang) * rad + fanEnv * 1.1);
    let stirY = 0, stirring = false;   // a brief flutter-hop for a few birds on claps one and two
    if (A.s === 0 && A.claps > 0 && j > 0 && j <= A.claps * 3) {
      const ct = t - A.clap - .12 - j * .04;
      if (ct > 0 && ct < .75) { stirY = Math.sin((ct / .75) * Math.PI) * (.45 + A.claps * .25); stirring = true; }
    }
    const x = lerp(p[0], ox, b), y = lerp(p[1] + stirY, oy, b), z = lerp(p[2], oz, b);
    const q = A.bp[j] || [x, y, z - 1];
    let hd = Math.atan2(z - q[2], x - q[0]);
    if (b < .02) hd = j === 0 ? Math.atan2(ez - z, ex - x) + .35 : 1.1 + j * 2.1;
    A.bp[j] = [x, y, z];
    up = Math.max(up, b);
    const heroSing = j === 0 ? .62 * sst(0, .14, t - A.sing) * (1 - sst(.55, .95, t - A.sing)) : 0;
    const bankFlash = b > .04 || stirring ? .35 + .25 * Math.max(0, Math.sin(ang + .6)) : 0;
    bird(x, y, z, hd, (b > .02 || stirring) ? t * 18 + j * 1.1 : null, j === 0 ? 1.4 : 1.45, Math.max(heroSing, bankFlash));
  }

  // --- 6. The viewing deck and its rail
  M.box(ex, y0 + 1.42, ez - .1, 2.6, .12, 2.2, WOOD);
  for (const dx of [-1.2, 1.2]) for (const dz of [-1.1, .9]) M.box(ex + dx, y0 + .9, ez + dz, .12, 1.8, .12, [.3, .21, .13]);
  M.box(ex, y0 + 2.02, ez + .95, 2.6, .08, .08, WOOD);
  M.box(ex, y0 + 1.7, ez + .95, 2.6, .06, .06, WOOD);

  // --- 7. The eye follows the wheeling flock, then rests on the hero bird against the pale reeds
  const restLook = A.s === 2 ? [perch[0][0] + .35, perch[0][1] + .05, perch[0][2] + .4] : [28, y0 + 2.15, 37.2];
  const want = up > .08 ? [C[0], C[1] - .2, C[2]] : restLook;
  for (let k = 0; k < 3; k++) A.l[k] += (want[k] - A.l[k]) * Math.min(1, dt * 2.4);
  eye(ex, y0 + 2.6, ez, A.l[0], A.l[1], A.l[2]);
  drawClap();
}

// ---------- 四月 踢球: open play. A ball is played to you, defenders close, and you have as long as it stays under your foot.
// Where the foot meets the ball decides the bend and the height, the pull decides the pace, and when you let go decides the rest: a ball met early is pulled back the way it came, a ball met late is pushed on
const KP = { g: 6, side: .42, lift: .18, dip: .08, drag: .026 };
// (2 Dec, Gemini Neon; the author: a decent kick should score about 60% of the time) the keeper reacts 0.28 s after the strike, dives at most 2.6 u/s and 1.25 from
// where he stood; two lane guards leave a channel that shifts slowly; a release just off the ball's arrival still goes goalward at 75%; shots just inside a post or the bar are nudged in
const KG = { GX: 49.9, GW: (LF.goal && LF.goal.hw) || 1.95, GH: (LF.goal && LF.goal.h) || 1.4, SX: 43.9, rz: .82, rx: .92, tz: 1.8, ta: .08, cz: .18, dv: 1.55, ds: .65, dr: .16, dh: .88, kv: 2.6, kt: .28, kr: .26, kmax: 1.25, kset: .2 };
const PLAYS = [
  { n: '回做', a: [46.6, 70.5], b: [43.9, 70], v: 3, d: 1.6, pr: [-.55, 3.7, .3], D: [[47.6, 68.7, 68.55, 0], [48.5, 71.4, 71.45, .5]] },
  { n: '倒三角', a: [49.2, 67], b: [43.9, 70.1], v: 4.2, d: .8, pr: [.55, 3.7, .1], D: [[48.1, 68.5, 68.6, .3], [48.7, 71.2, 71.4, .45]] },
  { n: '左路横传', a: [46.9, 66], b: [43.9, 70.15], v: 3.6, d: .7, pr: [.55, 3.7, 0], D: [[47.6, 68.7, 68.6, 0], [48.5, 71.2, 71.45, .75]] },
  { n: '倒三角', a: [49.2, 73], b: [43.9, 69.9], v: 4.2, d: .8, pr: [-.55, 3.7, .1], D: [[48.1, 71.5, 71.4, .3], [48.7, 68.8, 68.6, .45]] },
  { n: '右路横传', a: [46.9, 74], b: [43.9, 69.85], v: 3.6, d: .7, pr: [-.55, 3.7, 0], D: [[47.6, 71.3, 71.4, 0], [48.5, 68.8, 68.55, .75]] }];
const OWN = [[45.2, 75.2], [44.6, 64.7], [40.2, 69.4], [39.9, 70.9], [38.6, 68.6], [38.4, 71.2], [37.9, 69.9]], FOE = [[47.5, 64.6], [47.3, 75.6], [40.6, 68.2], [39.8, 71.6], [38.9, 69.6], [38.2, 72.4]], KEEP = [.82, 1, .22];
function ballStep(b, h) { const sp = Math.hypot(b.v[0], b.v[1], b.v[2]), hz = Math.hypot(b.v[0], b.v[2]) || 1e-6, nx = -b.v[2] / hz, nz = b.v[0] / hz;
  b.v[0] += (nx * b.s * KP.side - b.v[0] * KP.drag) * sp * h; b.v[2] += (nz * b.s * KP.side - b.v[2] * KP.drag) * sp * h; b.v[1] += ((b.k * KP.lift - Math.abs(b.s) * KP.dip - b.v[1] * KP.drag) * sp - KP.g) * h;
  b.p[0] += b.v[0] * h; b.p[1] += b.v[1] * h; b.p[2] += b.v[2] * h; b.s *= 1 - .18 * h; b.k *= 1 - .35 * h; }
function strike(c, aim, pw, turn, f) { const v0 = lerp(6.4, 11.6, pw) * (f || 1), el = lerp(.36, .04, (cl(c[1], -1, 1) + 1) / 2) * (.82 + .18 * pw), a = aim + c[0] * .04;
  return { v: [v0 * Math.cos(el) * Math.cos(a), v0 * Math.sin(el), v0 * Math.cos(el) * Math.sin(a)], s: cl(-c[0] + (turn || 0) * .9, -1, 1), k: cl(-c[1] * .9, -1, 1) }; }
function kick() {
  const y = gy(44.5, 70), t = A.t, dt = A.dt, GX = KG.GX, GW = KG.GW, GH = KG.GH, SX = KG.SX, EX = SX - 2.1, R = .13, KX = GX - .45;
  const setup = () => { const P = PLAYS[A.n % 5], j = hash2(A.n, 17) - .5, dx = P.b[0] - P.a[0], dz = P.b[1] + j * .12 - P.a[1], l = Math.hypot(dx, dz), v = P.v * (1 + j * .06); A.P = P; A.pv = [dx / l * v, dz / l * v];
    A.b = { p: [P.a[0], y + R, P.a[1]], v: [0, 0, 0], s: 0, k: 0 }; A.D = P.D.map(d => ({ p: [d[0], d[1]], h: [d[0], d[1]], g: d[2], w: d[3] || 0, j: -9 })); A.trk = [P.a[0], P.a[1]];
    A.kz = 70 + cl((P.a[1] - 70) * KG.kset, -.3, .3); A.k0 = A.kz; A.was = 0; A.res = null; A.kc = null; A.q = null; A.c0 = [0, 0]; A.pad = { cx: 0, cy: 0, pw: 0, on: 0 }; A.gh = !A.touched ? { c: [0, 0], aim: 0, pw: 0 } : null;
    A.hud = '第' + cn(A.n + 1) + '球 · ' + P.n + (A.goals ? ' 已进' + cn(A.goals) + '球' : ''); A.hint = '按住球，向球门拖；球到脚下松手'; };
  if (first('i')) { A.look = false; A.dur = 90; A.n = 0; A.goals = 0; A.net = 0; A.lx = GX - .3; A.lz = 70; A.ly = -.2; A.touched = 0; A.ez = LF.gameKit ? LF.gameKit.ease('m1') : 1; sfx('whistle'); setup(); }
  const b = A.b, P = A.P, D = A.D, ez = A.ez || 1;
  const off = () => [b.p[2] - 70, b.p[0] - SX, b.p[1] - y - R], can = o => Math.abs(o[0]) < KG.rz && Math.abs(o[1]) < KG.rx && o[2] < .8;
  const hand = () => { const pr = LF.padRect, Q = GS.path || []; let c = [0, 0]; if (pr) { const ux = (GS.px0 - pr.x) / pr.r, uy = (pr.y - GS.py0) / pr.r, l = Math.hypot(ux, uy); if (l < 1.3) { const f = l > 1 ? 1 / l : 1; c = [ux * f * .95, uy * f * .95]; } }
    let turn = 0; const n = Q.length; if (n > 5) { const q = Math.floor(n / 3), a1 = Math.atan2(Q[q][0] - Q[0][0], -(Q[q][1] - Q[0][1])), a2 = Math.atan2(Q[n - 1][0] - Q[n - 1 - q][0], -(Q[n - 1][1] - Q[n - 1 - q][1])); turn = cl(Math.atan2(Math.sin(a2 - a1), Math.cos(a2 - a1)), -1, 1); }
    return { c: c, aim: cl(Math.atan2(GS.dx, -GS.dy) * .7, -.55, .55), pw: cl((Math.hypot(GS.dx, GS.dy) - .03) / .3, 0, 1), turn: turn, up: GS.dy < -.03 }; };
  const meet = (H, mul) => { const o = off(), c = [cl(H.c[0] - o[0] / KG.tz, -1, 1), cl(H.c[1] - o[1] / 1.4 - o[2] * .4, -1, 1)], q = (1 - sst(.35, .85, Math.hypot(o[0], o[1] * .8))) * (1 - sst(.4, .8, o[2])), ce = Math.min(1, Math.hypot(c[0], c[1]));
    const L = strike(c, H.aim + o[0] * KG.ta, Math.max(.22, H.pw), H.turn, (.78 + .22 * q) * (1 - .1 * ce * ce) * (mul || 1)); L.v[0] += b.v[0] * .12; L.v[2] += b.v[2] * KG.cz; L.v[1] += Math.max(0, b.v[1]) * .18 + o[2] * .3; L.c = c; L.pw = H.pw; return L; };
  const say = L => { const n10 = Math.max(1, Math.round(L.pw * 10)); return (n10 >= 10 ? '十' : cn(n10)) + '成力 · ' + (L.c[0] > .3 ? '内脚背' : L.c[0] < -.3 ? '外脚背' : '正脚背') + ' · ' + (L.s > .25 ? '右弧' : L.s < -.25 ? '左弧' : '直') + ' · ' + (L.c[1] < -.35 ? '吊高' : L.c[1] > .35 ? '压低' : '半高'); };
  const shoot = L => { A.fx = [b.p[0], b.p[2]]; b.v = L.v; b.s = L.s; b.k = L.k; A.res = null; A.kt = 0; A.kc = L.c; A.bn = 0; A.k0 = A.kz; A.q = null;
    A.zc = b.p[2] + L.v[2] * (GX - b.p[0]) / Math.max(1, L.v[0]);
    A.kw = KG.kt * ez + (D.some(d => { const ax = KX - b.p[0], az = A.kz - b.p[2], u = cl(((d.p[0] - b.p[0]) * ax + (d.p[1] - b.p[2]) * az) / (ax * ax + az * az), 0, 1); return Math.hypot(b.p[0] + ax * u - d.p[0], b.p[2] + az * u - d.p[1]) < .3; }) ? .1 : 0) + (Math.abs(L.s) > .45 ? .06 : 0);
    D.forEach(d => { if (L.v[1] > 1.8) { const tt = (d.p[0] - b.p[0]) / Math.max(1, L.v[0]); if (Math.abs(b.p[2] + L.v[2] * tt - d.p[1]) < .35) d.j = t + tt - .17; } });
    go(2); A.hint = ''; A.hud = say(L); A.pad.on = 0; A.pad.cx = L.c[0]; A.pad.cy = L.c[1]; A.shk = .03 + .03 * L.pw; sfx('thud', .55 + .45 * L.pw); };
  const tall = d => KG.dh + (t > d.j && t < d.j + .35 ? .1 : 0), wide = () => KG.dr / ez;
  const fore = L => { const g = { p: b.p.slice(), v: L.v.slice(), s: L.s, k: L.k }; for (let q = 0; q < 220; q++) { const px = g.p[0], pz = g.p[2], py = g.p[1]; ballStep(g, .01); if (g.p[1] < y + R) { g.p[1] = y + R; g.v[1] = Math.abs(g.v[1]) * .45; } const tq = Math.min(q * .01, .3) * .5; for (let k = 0; k < D.length; k++) if (Math.hypot(g.p[0] - D[k].p[0] - (D[k].vx || 0) * tq, g.p[2] - D[k].p[1] - (D[k].vz || 0) * tq) < wide() + .06 && g.p[1] < y + tall(D[k]) + .1) return null; if (g.p[0] >= GX) { const f = (GX - px) / (g.p[0] - px); return [lerp(pz, g.p[2], f), lerp(py, g.p[1], f) - y]; } } return null; };
  const lose = m => { A.res = 'lost'; A.rt = t; A.hud = m; A.hint = ''; A.pad.on = 0; A.q = null; if (LF.gameKit) LF.gameKit.miss('thud'); go(3); };
  // two lane blockers with a gently shifting open channel
  const defend = f => { A.trk[0] += (b.p[0] - A.trk[0]) * Math.min(1, dt * 3.0); A.trk[1] += (b.p[2] - A.trk[1]) * Math.min(1, dt * 3.0);
    const shift = Math.sin(t * .45 + A.n * 1.4) * .32;
    D.forEach((d, k) => {
      const tx = d.h[0], tz = 70 + (d.g - 70) * (d.h[0] - SX) / (GX - SX) + shift + (A.trk[1] - 70) * .05;
      const sp = A.s === 1 && st < d.w ? 0 : (KG.ds / ez);
      const dx = tx - d.p[0], dz = tz - d.p[1], l = Math.hypot(dx, dz) || 1e-6, m = Math.min(l, sp * f * dt);
      d.p[0] += dx / l * m; d.p[1] += dz / l * m; d.vx = dx / l * Math.min(sp, l * 4); d.vz = dz / l * Math.min(sp, l * 4);
      d.hd = Math.atan2(b.p[2] - d.p[1], b.p[0] - d.p[0]); d.mv = m / Math.max(dt, 1e-4);
    }); };
  let H = null, L = null;
  if (A.s === 0) { defend(0); if (GS.down) { const H0 = hand(); A.touched = 1; A.gh = null; A.c0 = H0.c; A.pad.cx = H0.c[0]; A.pad.cy = H0.c[1]; A.pad.pw = H0.up ? H0.pw : 0; } if (st > .9) { b.v = [A.pv[0], 0, A.pv[1]]; sfx('thud', .35); go(1); } }
  else if (A.s === 1) { const sp0 = Math.hypot(b.v[0], b.v[2]); if (sp0 > 0) { const f = Math.max(0, sp0 - P.d * dt) / sp0; b.v[0] *= f; b.v[2] *= f; } b.p[0] += b.v[0] * dt; b.p[2] += b.v[2] * dt;
    defend(1); A.kz += cl(70 + cl((A.trk[1] - 70) * KG.kset, -.3, .3) - A.kz, -1.2 * dt, 1.2 * dt);
    const o = off(), ok = can(o), dS = Math.hypot(o[0], o[1]); if (ok && !A.was) { A.was = 1; sfx('tick', .5); } A.pad.on = ok ? 1 : 0;
    if (GS.down) { H = hand(); A.touched = 1; A.gh = null; L = meet(H, 1); A.pad.cx = L.c[0]; A.pad.cy = L.c[1]; A.pad.pw = H.up ? H.pw : 0; if (H.up && H.pw > .04) A.hud = say(L); A.c0 = H.c; }
    else if (A.gh) { const G = A.gh, u = sst(.45, 1.2, st);
      if ((dS < 1.6 || sp0 < .5) && (!G.set || (G.fr = (G.fr || 0) + 1) % 6 === 0)) { G.set = 1; let best = null, bd = -9, bad = null, wd = 9; for (let a = -.32; a <= .321; a += .03) for (const cx of [.4, 0, -.4]) { const C = meet({ c: [cx, .05], aim: a, pw: .9, turn: 0 }, 1), z = fore(C); if (z && Math.abs(z[0] - 70) < GW - .2 && z[1] < GH - .15) { const dd = Math.abs(z[0] - A.kz), sc = Math.min(dd, 1.4) - Math.max(0, Math.abs(z[0] - 70) - GW + .45) * 3; if (sc > bd) { bd = sc; best = { c: [cx, .05], aim: a }; } if (dd < wd) { wd = dd; bad = { c: [cx, .05], aim: a }; } } }
        const pick = (A.n === 1 ? bad : best) || { c: [0, 0], aim: A.kz > 70 ? -.22 : .22 }; G.c = pick.c; G.aim = pick.aim; }
      G.pw = .9 * u; L = meet({ c: G.c, aim: G.aim, pw: Math.max(.2, G.pw), turn: 0 }, 1); A.pad.cx = L.c[0]; A.pad.cy = L.c[1]; A.pad.pw = G.pw; H = { up: G.set && u > .3, pw: G.pw };
      if (G.set && u > .95 && ok && (dS < .2 || sp0 < .4 || (o[0] * b.v[2] + o[1] * b.v[0] > 0))) shoot(meet({ c: G.c, aim: G.aim, pw: .9, turn: 0 }, 1)); }
    else { A.pad.pw = 0; const c = meet({ c: A.c0, aim: 0, pw: .5, turn: 0 }, 1).c; A.pad.cx = c[0]; A.pad.cy = c[1]; }
    // forgiving release window (±0.18 s clean; outside it the ball still goes goalward at 75% power)
    if (A.s === 1 && REL && REL.dy < -.04 && REL.len > .06) {
      const HH = hand();
      if (ok) shoot(meet(HH, 1));
      else if (!A.was) A.q = { H: HH, t: t, win: .18 * ez };
      else shoot(meet(HH, .75));
    }
    if (A.s === 1 && A.q) {
      if (ok) shoot(meet(A.q.H, t - A.q.t <= A.q.win ? 1 : .75));
      else if (t - A.q.t > .42) { shoot(meet(A.q.H, .75)); }
    }
    if (A.s === 1) { if (A.was && !ok) lose('球滚过去了。'); else if (st > 6) lose('球没到脚下。'); } }
  else if (A.s === 2) { const n = Math.max(1, Math.ceil(dt / .01)), h = dt / n; defend(st < .3 ? .5 : 0);
    for (let q = 0; q < n; q++) { const px = b.p[0], py = b.p[1], pz = b.p[2]; ballStep(b, h);
      if (b.p[1] < y + R) { b.p[1] = y + R; if (b.v[1] < -.7) { b.v[1] *= -.45; b.v[0] *= .82; b.v[2] *= .82; b.s *= .5; if (A.bn++ < 3) sfx('thud', .3); } else { b.v[1] = 0; const hz = Math.hypot(b.v[0], b.v[2]), f = Math.max(0, hz - 2.4 * h) / (hz || 1); b.v[0] *= f; b.v[2] *= f; } }
      if (!A.res) for (let k = 0; k < D.length; k++) { const d = D[k]; if (Math.hypot(b.p[0] - d.p[0], b.p[2] - d.p[1]) < wide() && b.p[1] < y + tall(d)) { A.res = 'block'; A.bk = k; A.rt = t; b.v = [-Math.abs(b.v[0]) * .35, Math.abs(b.v[1]) * .3 + 1.2, b.v[2] * .3 + (b.p[2] - d.p[1]) * 3]; b.s = 0; if (LF.gameKit) LF.gameKit.miss('thud'); else sfx('thud', .6); break; } }
      if (!A.res && px < GX && b.p[0] >= GX) {
        const f = (GX - px) / (b.p[0] - px);
        let z = lerp(pz, b.p[2], f), yh = lerp(py, b.p[1], f) - y;
        // corner assist: a shot within 0.35 of the inside of a post or the bar is nudged 0.15 inward
        if (Math.abs(z - 70) < GW + .06 && Math.abs(z - 70) > GW - .35) z -= Math.sign(z - 70) * .15;
        if (yh < GH + .06 && yh > GH - .35) yh = Math.max(.1, yh - .15);
        const dz = Math.abs(z - 70); A.rt = t;
        if (dz < GW - .02 && yh < GH - .03) {
          const reach = (KG.kr / ez) * (1 - .42 * sst(.45, 1.05, yh)) + .04;
          if (Math.abs(z - A.kz) < reach) { A.res = 'save'; b.v = [-Math.abs(b.v[0]) * .3, 1.4, (z - A.kz) * 4]; b.s = 0; if (LF.gameKit) LF.gameKit.miss('thud'); else sfx('thud', .7); }
          else { A.res = 'goal'; A.goals++; A.net = 1; b.v[0] *= .22; b.v[2] *= .22; b.v[1] *= .3; b.s = 0; if (LF.gameKit) LF.gameKit.hit(1.2, 'net'); else sfx('net'); sfx('cheer'); }
        }
        else if ((dz < GW + .18 && yh < GH + .18) && (dz >= GW - .02 || yh >= GH - .03)) { A.res = 'post'; b.v[0] = -Math.abs(b.v[0]) * .55; if (dz < GW - .02) b.v[1] = Math.abs(b.v[1]) * .5 + .5; b.s = 0; sfx('ting'); }
        else { A.res = yh >= GH && dz < GW + .18 ? 'over' : 'wide'; if (LF.gameKit) LF.gameKit.miss('whoosh'); }
        if (A.res !== 'goal') sfx('cheer', .5);
      }
      if (A.res === 'goal' && b.p[0] > GX + .5) { b.p[0] = GX + .5; b.v[0] = 0; b.v[2] *= .5; } }
    if (!A.res && (Math.hypot(b.v[0], b.v[2]) < .25 || st > 4.5)) { A.res = 'short'; A.rt = t; if (LF.gameKit) LF.gameKit.miss('thud'); }
    if (A.res && first('say' + A.n)) A.hud = { goal: '进了。', save: '门将扑住。', post: '中柱。', wide: '偏了。', over: '高了。', block: '被后卫挡下。', short: '没踢实。' }[A.res];
    if (!A.res) { A.kt += dt; if (A.kt > A.kw) { const kv = KG.kv / ez, km = KG.kmax / ez; A.kz = cl(A.kz + cl(A.zc - A.kz, -kv * dt, kv * dt), Math.max(70 - GW + .15, A.k0 - km), Math.min(70 + GW - .15, A.k0 + km)); } }
    if (A.res && t - A.rt > 1.6) go(3); }
  else if (A.s === 3) { if (A.res === 'lost') { b.p[0] += b.v[0] * dt; b.p[2] += b.v[2] * dt; b.v[1] -= KP.g * dt; b.p[1] = Math.max(y + R, b.p[1] + b.v[1] * dt); b.v[0] *= 1 - dt; b.v[2] *= 1 - dt; defend(.5); }
    if (st > (A.res === 'lost' ? 1.6 : 1)) { A.n++; if (A.n >= (A.touched ? 5 : 3) || t > 78) { go(4); A.look = true; A.pad = null; const line = '昼则蹴鞠方酣，二十二人，喧呼越巷。'; A.hud = line; sfx('cheer', .6); end(5.5); if (LF.gameKit) LF.gameKit.result({ key: 'm1', score: A.goals, unit: '球', better: 'high', ok: A.goals >= 1, line: line }); } else { setup(); go(0); } } }
  else { const a = st * .9; b.p = [45 + Math.cos(a) * 2.2, y + R + Math.abs(Math.sin(st * 3)) * .25, 70 + Math.sin(a * 1.3) * 1.6]; }
  A.net *= Math.exp(-dt * 3);
  const party = (A.s === 2 || A.s === 3) && A.res === 'goal', bx = b.p[0], bz = b.p[2], fly = A.s === 2 && !A.res, NET = [.93, .93, .93];
  // the net behind the pitch's own posts; the far players of both sides; whoever played the ball in; the two who guard the lanes, in blue against the brick; the keeper in bright yellow
  for (let k = 0; k < 8; k++) { const z = 70 - GW + .05 + k * (GW * 2 - .1) / 7; M.box(GX + .55 + A.net * .3 * Math.exp(-Math.abs(z - bz) * 2), y + GH / 2, z, .03, GH, .03, NET); } for (let k = 1; k < 4; k++) M.box(GX + .55 + A.net * .15, y + k * GH / 4, 70, .03, .03, GW * 2, NET); for (const z of [70 - GW, 70 + GW]) M.box(GX + .28, y + GH + .02, z, .55, .03, .03, NET);
  FOE.forEach((p, k) => { const px = p[0] + Math.sin(t * .8 + k) * .22, pz = p[1] + Math.cos(t * .7 + k * 2) * .2; if (Math.hypot(px - EX, pz - 70) > 1.2) person(px, pz, SHIRT[1], .9, y, Math.atan2(bz - pz, bx - px)); });
  OWN.forEach((p, k) => { let px = p[0] + Math.sin(t * .7 + k * 3) * .22, pz = p[1] + Math.cos(t * .8 + k) * .2; if (party && k < 2) { const u = ease((t - A.rt) / 1.2); px = lerp(px, EX + 2.3 + k * .5, u); pz = lerp(pz, 68.7 + k * 2.6, u); cheerer(px, pz, SHIRT[0], .9, y, Math.atan2(70 - pz, EX - px), k); return; } if (Math.hypot(px - EX, pz - 70) > 1.2) person(px, pz, SHIRT[0], .9, y, Math.atan2(bz - pz, bx - px)); });
  if (A.s < 4 && P) { const l = Math.hypot(A.pv[0], A.pv[1]), ux = A.pv[0] / l, uz = A.pv[1] / l, away = A.s === 0 ? 0 : ease((A.s === 1 ? st : 9) / 1.2), mid = Math.abs(P.a[1] - 70) < 1; person(P.a[0] - ux * .45 + away * (mid ? .5 : -.3), P.a[1] - uz * .45 + away * (mid ? 2.2 : (P.a[1] > 70 ? .5 : -.5)), SHIRT[0], .95, y, Math.atan2(uz, ux)); }
  if (A.s < 4) D.forEach((d, k) => { const up = t > d.j && t < d.j + .35 ? Math.sin((t - d.j) / .35 * Math.PI) * .14 : 0, run = Math.min(1, (d.mv || 0) / 1.5) * Math.abs(Math.sin(t * 9 + k)) * .05;
    person(d.p[0], d.p[1], SHIRT[1], 1, y + up + run, d.hd || Math.PI); });
  if (A.s < 4) { const dv = A.s === 2 || (A.s === 3 && A.res !== 'lost') ? cl(Math.abs(A.kz - A.k0) / .4, 0, 1) : 0, sd = A.kz > A.k0 ? 1 : -1;
    if (dv < .3) person(KX, A.kz, KEEP, .95, y, Math.PI); else { M.box(KX, y + .56 - dv * .16, A.kz, .22, .6, .34, KEEP, 0, sd * dv * .95); M.box(KX, y + .2, A.kz - sd * .2 * dv, .2, .4, .3, PANTS, 0, sd * dv * .7); M.box(KX, y + .96 - dv * .32, A.kz + sd * .32 * dv, .22, .22, .22, SKIN); M.box(KX, y + .92 - dv * .26, A.kz + sd * (.36 + .28 * dv), .1, .1, .36, [.96, .96, .92]); M.box(KX, y + .015, A.kz, .3, .02, .7, SHADOW); } }
  const spin = fly ? t * (6 + 9 * Math.abs(b.s)) * (b.s < 0 ? -1 : 1) : A.s === 1 ? -t * 5 : 0, tumble = fly ? -t * 7 * (b.k || .4) : A.s === 1 ? t * 6 : 0;
  M.box(bx, y + .015, bz, .26, .02, .26, SHADOW); M.box(bx, b.p[1], bz, .26, .26, .26, WHITE, spin, tumble); M.box(bx, b.p[1], bz, .27, .09, .09, [.1, .1, .12], spin, tumble);
  if (A.s === 1 && A.pad) { const on = A.pad.on, dS = Math.hypot(bx - SX, bz - 70), r = on ? .34 : cl(dS, .34, 2.4), n = on ? 10 : 14; for (let k = 0; k < n; k++) { const a = k / n * TAU + t * (on ? 2.5 : .6); G.pt((on ? bx : SX) + Math.cos(a) * r, y + .04, (on ? bz : 70) + Math.sin(a) * r, on ? .12 : .08, 1, on ? .85 : .95, on ? .25 : .8, on ? 1 : .45); }
    if (on) { const fl = Math.hypot(F[0], F[2]) || 1, fx = F[0] / fl, fz = F[2] / fl; G.pt(bx - fx * R * 1.3 - fz * A.pad.cx * R, b.p[1] + A.pad.cy * R, bz - fz * R * 1.3 + fx * A.pad.cx * R, .1, 1, .8, .15, 1); } }
  if (L && H && H.up && H.pw > .04 && A.pad.on) { const g = { p: b.p.slice(), v: L.v.slice(), s: L.s, k: L.k }; for (let k = 0; k < 64; k++) { ballStep(g, .0125); if (g.p[1] < y + R) { g.p[1] = y + R; g.v[1] = Math.abs(g.v[1]) * .45; } if (g.p[0] > GX - .9) break; if (k % 5 === 4) { const a = 1 - sst(GX - 2.9, GX - .9, g.p[0]) * .75; G.pt(g.p[0], g.p[1], g.p[2], .2, 1, .97, .8, a); M.box(g.p[0], y + .012, g.p[2], .09, .02, .09, [.08, .22, .08]); } } }
  if (A.s === 2 && st < .22 && A.kc && A.fx) { for (let k = 0; k < 5; k++) M.box(A.fx[0] + .2 + st * 3 * hash2(k, 31), y + .1 + st * 2.4 * hash2(k, 32) - st * st * 5, A.fx[1] + (hash2(k, 33) - .5) * st * 3, .07, .04, .07, [.3, .62, .25]); M.box(A.fx[0] - .3 + st * 1.8, y + .1 + .1 * (A.kc[1] + 1), A.fx[1] + A.kc[0] * .13, .32, .13, .13, [.12, .12, .14], A.kc[0] * .5); }
  { const near = A.s === 1 ? sst(2.8, 1, Math.hypot(bx - SX, bz - 70)) : 1, w = A.s <= 1 ? lerp(.5, .2, near) : 0, tx = A.s === 2 ? GX - .3 : lerp(GX - .3, bx, w * .9), tz = A.s <= 1 ? lerp(70, bz, w) : A.s < 4 ? lerp(70, bz, .6) : 70, ty = fly ? cl((b.p[1] - y) * .5, .1, 1.1) : party ? .6 : -.2;
    A.lx += (tx - A.lx) * Math.min(1, dt * 4); A.lz += (tz - A.lz) * Math.min(1, dt * 4); A.ly += (ty - A.ly) * Math.min(1, dt * 4); }
  eye(EX, y + 1.28, 70, A.lx, y + A.ly, A.lz);
}

// ---------- 五月 抛帽: commencement on the stadium grass, the halls and the bell tower beyond
// (Gemini Neon, games round 8) organic rows in gold stoles, your own cap thrown by a drag, a friend who turns back to wave, then the four-way parting
function capsUp() {   // (Wave 4, Gemini Neon) 三、二、一, then an upward swipe on the beat: height and a golden tassel burst
  const ex = 40.9, ez = 70, y = gy(44, 70), t = A.t, dt = A.dt;
  const GK = LF.gameKit, ezk = GK ? GK.ease('capsUp') : 1;
  const GOLD = [.95, .78, .25], GOWN = [.07, .07, .09];
  const T_BEAT = 3.35;

  // --- 1. State and beats (0 the countdown and the swipe on the beat, 1 the caps up, the tassel burst, the bells, 2 the parting and the line)
  if (first('i')) {
    A.hint = '听节拍向上滑：抛帽'; A.look = false;
    A.pw = .45; A.pit = 0; A.drag = 0;
    A.onBeat = false; A.peakH = 3.7; A.burst = 0;
  }
  if (A.s === 0) {
    if (st >= .8 && first('c3')) { sfx('tick', .65); A.hint = '三…'; }
    if (st >= 1.95 && first('c2')) { sfx('tick', .8); A.hint = '二…'; }
    if (st >= 3.1 && first('c1')) { sfx('ting', .85); A.hint = '一！向上滑！'; }
    const goodWin = .55 * ezk;
    const inBeat = Math.abs(st - T_BEAT) <= goodWin;
    if (GK && st >= .8) {
      const lbl = st < 1.95 ? '三' : st < 3.1 ? '二' : '一 · 抛！';
      GK.marker(ex + 2.25, y + 1.52, ez - .88, lbl, inBeat ? '#ffe28a' : '#f4efe4');
    }
    if (REL && REL.dy < -.04) {
      const err = Math.abs(st - T_BEAT);
      const lenF = cl(REL.len / .26, .55, 1.05);
      if (err <= goodWin) {
        A.onBeat = true;
        A.pw = cl(.88 + .34 * (1 - err / goodWin) * lenF, .86, 1.28);
        A.burst = 1;
        if (GK) GK.hit(1.25, 'swish'); else sfx('swish');
        sfx('ting', .8);
      } else {
        A.onBeat = false;
        A.pw = cl(.48 + .24 * lenF, .48, .72);
        if (GK) GK.miss('swish'); else sfx('swish', .7);
      }
      A.peakH = Math.round((.82 + 6.5 * A.pw) * 10) / 10;
      go(1); A.hint = '';
    } else if (st > 5.2) {
      A.onBeat = false; A.pw = .45; A.peakH = 3.7;
      go(1); sfx('swish', .65); A.hint = '';
    }
  }
  if (A.s === 1) {
    if (st > .35 && first('ch')) sfx('cheer');
    for (let k = 0; k < 3; k++) if (st > .95 + k * .68 && first('bl' + k)) sfx('bell');
    if (st > 4.5) {
      go(2); A.look = true;
      A.hud = '是月学子毕业，抛冠于空，各散四方。';
      end(8);
    }
  }
  if (A.s === 2 && st > .5 && first('fin')) {
    if (GK) GK.result({ key: 'capsUp', score: A.peakH, unit: '米', better: 'high', ok: !!(A.onBeat && A.peakH >= 6.2), line: '是月学子毕业，抛冠于空，各散四方。' });
    A.hud = '是月学子毕业，抛冠于空，各散四方。';
  }

  // --- 2. The eye pitches up to follow the caps and the bell tower, then settles back onto the parting crowd
  const wantPit = A.s === 1 && st < 2.65 ? 1 : 0;
  A.pit += (wantPit - A.pit) * Math.min(1, dt * 2.5);
  eye(ex, y + 1.08, ez, ex + 4, y + .95 + A.pit * 3.55, ez);

  // --- 3. Your own hand and mortarboard: in the hand, the follow-through, the spinning arc, at rest on the grass
  const rawDrag = A.s === 0 && GS.down ? cl(-GS.dy / .28, 0, 1) : 0;
  A.drag += (rawDrag - A.drag) * Math.min(1, dt * 14);
  const yaw = -Math.atan2(F[2], F[0]);
  if (A.s === 0) {
    const d = A.drag, sway = Math.sin(t * 2.2) * .012;
    const dip = st >= .8 && st < 3.1 ? -Math.abs(Math.sin((st - .8) * Math.PI / 1.15)) * .03 : 0;
    const p = vs(.2, -.24 + d * .16 + sway + dip, .74 - d * .05);
    const arm = vs(.25, -.4 + d * .15 + sway + dip, .62 - d * .04);
    M.box(arm[0], arm[1], arm[2], .09, .2, .07, GOWN, yaw, .22, -.2);
    M.box(p[0], p[1] - .05, p[2], .06, .07, .06, SKIN, yaw);
    M.box(p[0], p[1] + .02, p[2], .21, .024, .21, BLK, yaw + .45, -.18 - d * .35);
    M.box(p[0] + .05, p[1] - .03, p[2] + .06, .018, .08, .018, GOLD, yaw, Math.sin(t * 3.5) * .25 + d * .4);
  } else if (A.s === 1) {
    if (st < .45) {
      const f = sst(0, .14, st) * (1 - sst(.18, .45, st));
      const arm = vs(.24, -.3 + f * .24, .62);
      M.box(arm[0], arm[1], arm[2], .09, .2, .07, GOWN, yaw, .35 - f * .5, -.15);
    }
    const u = Math.min(1, st / 2.9);
    const cx = ex + .75 + u * 1.75, cz = ez + .18 + u * .22;
    const cy = y + (u < 1 ? .82 + 6.5 * A.pw * 4 * u * (1 - u) : .03);
    if (u < 1) {
      M.box(cx, cy, cz, .38, .038, .38, BLK, st * 10, st * 7.5);
      M.box(cx + Math.cos(st * 10) * .12, cy - .05, cz + Math.sin(st * 10) * .12, .03, .11, .03, GOLD);
      if (A.burst && st > .18 && st < 2.3) {   // the golden tassel burst, for a swipe on the beat
        const bf = sst(.18, .42, st) * (1 - sst(1.5, 2.3, st));
        for (let q = 0; q < 14; q++) {
          const ang = q * .449 + st * 2.8, rad = .28 + (st - .18) * .95 * (.6 + .4 * hash2(q, 241));
          const dy = Math.sin(q * 1.9 + st * 3) * .55;
          G.pt(cx + Math.cos(ang) * rad, cy + dy, cz + Math.sin(ang) * rad, .34, 1, .84, .28, .85 * bf);
        }
      }
    } else {
      M.box(cx, y + .03, cz, .38, .038, .38, BLK, 1.1);
      M.box(cx + .12, y + .03, cz + .08, .08, .02, .025, GOLD, .4);
    }
  } else {
    M.box(ex + 2.5, y + .03, ez + .4, .38, .038, .38, BLK, 1.1);
    M.box(ex + 2.62, y + .03, ez + .48, .08, .02, .025, GOLD, .4);
  }

  // sunlit gold glints drifting through the air as the caps peak
  if (A.s === 1 && st > .45 && st < 4.2) {
    const fade = sst(.45, .9, st) * (1 - sst(3.0, 4.2, st));
    const nGlint = A.burst ? 22 : 14;
    for (let q = 0; q < nGlint; q++) {
      const gx = 42.5 + hash2(q, 231) * 7.5 + Math.sin(t * 1.4 + q) * .35;
      const gz = 66.8 + hash2(q, 232) * 6.4 + Math.cos(t * 1.2 + q) * .35;
      const gy0 = y + 2.2 + hash2(q, 233) * 3.8 - (st - .45) * .32;
      G.pt(gx, gy0, gz, A.burst ? .28 : .22, 1, .86, .42, (A.burst ? .72 : .55) * fade * (.5 + .5 * Math.sin(t * 8 + q * 2)));
    }
  }

  // --- 4. Thirty graduates: loose clusters, gold stoles, cheering arms, a friend's wave and a four-way scatter
  const DIR = [[1, .55], [-.35, 1], [.2, -1], [1, -.45]];
  for (let k = 0; k < 30; k++) {
    const isFriend = k === 0;
    let x0, z0;
    if (isFriend) { x0 = ex + 2.25; z0 = ez - .88; }
    else {
      const row = Math.floor((k - 1) / 6), col = (k - 1) % 6;
      const arc = (col - 2.5) * 1.15 + (row % 2 ? .45 : -.25);
      x0 = 43.3 + row * 1.12 + Math.abs(col - 2.5) * .22 + (hash2(k, 211) - .5) * .65;
      z0 = ez + arc + (hash2(k, 212) - .5) * .75;
    }
    let x = x0, z = z0;
    const s = isFriend ? .95 : .86 + hash2(k, 210) * .14;
    let hd = isFriend ? Math.atan2(ez - z0, ex - x0) : Math.atan2(ez - z0, ex - x0) + (hash2(k, 213) - .5) * 1.3;
    let wk = false, waving = false;
    if (A.s === 2) {
      const delay = isFriend ? 2.25 : .45 + hash2(k, 214) * 2.1;
      const u = Math.max(0, st - delay);
      const D = DIR[isFriend ? 3 : k % 4], dl = Math.hypot(D[0], D[1]);
      if (isFriend && st > .25 && st < 2.15) { waving = true; hd = Math.atan2(ez - z, ex - x); }
      if (u > 0) { x += (D[0] / dl) * u * 1.3; z += (D[1] / dl) * u * 1.3; hd = Math.atan2(D[1], D[0]); wk = true; }
    }
    const cheering = A.s === 1 && st > .28 && st < 2.85;
    const readyBob = A.s === 0 && st >= .8 && st < 3.1 ? -Math.abs(Math.sin((st - .8) * Math.PI / 1.15)) * .05 : 0;
    const jump = cheering ? Math.abs(Math.sin(t * 7.2 + k * 1.3)) * .12 : readyBob;
    const py = y + jump;
    person(x, z, BLK, s, py, wk ? hd : undefined);
    M.box(x, py + .34 * s, z, .36 * s, .5 * s, .31 * s, GOWN, hd);
    const fx = Math.cos(hd), fz = Math.sin(hd);
    M.box(x + fx * .15 * s, py + .48 * s, z + fz * .15 * s, .06 * s, .24 * s, .18 * s, GOLD, hd);
    if (cheering) {
      const pump = Math.sin(t * 11 + k * 1.7) * .18;
      for (const side of [-1, 1]) {
        const sx = -fz * side * .22 * s, sz = fx * side * .22 * s;
        M.box(x + sx, py + (.74 + pump * .3) * s, z + sz, .08 * s, .28 * s, .08 * s, GOWN, hd, side * .25, pump);
      }
    } else if (waving) {
      const wv = Math.sin(st * 11) * .45;
      const sx = -fz * .23 * s, sz = fx * .23 * s;
      M.box(x + sx, py + .78 * s, z + sz, .08 * s, .3 * s, .08 * s, GOWN, hd, .2 + wv, .15);
      M.box(x + sx, py + .95 * s, z + sz, .07 * s, .08 * s, .07 * s, SKIN, hd, .2 + wv, .15);
    }
    const tk = A.s === 1 ? st - (isFriend ? .12 : .28 + hash2(k, 215) * .52) : A.s === 2 ? 9 : -1;
    const H = (3.2 + 3.0 * hash2(k, 216)) * (A.burst ? 1.12 : 1), T2 = 1.15 + .38 * hash2(k, 217);
    if (tk < 0) {
      M.box(x, py + 1.07 * s, z, .3 * s, .035, .3 * s, BLK, hd + k);
      M.box(x + .11 * s, py + 1.0 * s, z + .11 * s, .028, .1, .028, GOLD);
    } else {
      const u = Math.min(1, tk / (2 * T2));
      const cx = x0 + (hash2(k, 218) - .5) * 1.6 * u;
      const cz = z0 + (hash2(k, 219) - .5) * 1.6 * u;
      const cy = y + (u < 1 ? 1.07 * s + H * (4 * u * (1 - u)) : .03);
      M.box(cx, cy, cz, .36, .038, .36, BLK, u < 1 ? tk * 9 : k, u < 1 ? tk * 7 : 0);
      if (u < 1) M.box(cx + Math.cos(tk * 9) * .12, cy - .06, cz + Math.sin(tk * 9) * .12, .03, .11, .03, GOLD);
      else M.box(cx + .11, y + .03, cz + .07, .07, .02, .024, GOLD, k);
    }
  }
}

// ---------- 六月 聚萤: hold, and they come to your hands; let go, and the field is full of them
// (Gemini Neon, games round 8) cupped hands that glow as they fill, fireflies that spiral in, and on letting go a wave of light across the fairway
function gather() {   // (Wave 4, Gemini Neon) the fireflies drift toward the finger; let go as the swarm pulses brightest, and they rise in a double spiral
  const ex = 62, ez = 27.5, y = gy(ex, ez), t = A.t, dt = A.dt, NF = 120;
  const GK = LF.gameKit, ezk = GK ? GK.ease('gather') : 1;

  // --- 1. State & initialization
  if (first('i')) {
    A.hint = '按住：拢萤，最盛时松手'; A.look = true;
    A.c = new Float32Array(NF);
    A.held = 0; A.hand = 0; A.open = 0; A.h = [];
    A.fx = 0; A.fy = -.29; A.pulse = 0; A.bright = false;
    A.spiral = false; A.count = 0; A.auto = false;
    const o = [];
    for (let k = 0; k < NF; k++) {
      const a = hash2(k, 221) * TAU;
      const r = 1.6 + 15.5 * hash2(k, 222) * hash2(k, 223);
      A.h.push([ex - 6.8 + Math.cos(a) * r, y + .32 + hash2(k, 224) * 2.2, ez + Math.sin(a) * r * .92]);
      o.push(k);
    }
    o.sort((p, q) => Math.hypot(A.h[p][0] - ex, A.h[p][2] - ez) - Math.hypot(A.h[q][0] - ex, A.h[q][2] - ez));
    A.rank = new Float32Array(NF);
    o.forEach((k, i) => { A.rank[k] = i; });
  }

  eye(ex, y + 1.05, ez, ex - 7, y + 1.0, ez);

  // --- 2. Hold and release (the fireflies drift toward the finger; let go at the brightest pulse for the double spiral)
  const playerHold = A.s === 0 && GS.down && GS.t > .12;
  const idleHold = A.s === 0 && !GS.down && A.idle > 5.5 && A.held < 6;
  const hold = playerHold || idleHold;
  if (idleHold) A.auto = true;
  if (playerHold) A.auto = false;
  if (A.s === 0) {
    if (hold) {
      A.held += dt;
      if (first('pf')) sfx('puff', .4);
      const wantX = playerHold ? cl(GS.x * .26, -.26, .26) : 0;   // the finger leads the cupped hands gently across the view
      const wantY = playerHold ? cl(-GS.y * .18 - .22, -.38, -.08) : -.29;
      A.fx += (wantX - A.fx) * Math.min(1, dt * 6);
      A.fy += (wantY - A.fy) * Math.min(1, dt * 6);
      A.pulse = .5 + .5 * Math.sin(A.held * 2.5 - 1.1);
      A.bright = A.held > 1.8 && A.pulse >= .74 / ezk;
      A.hint = A.bright ? '最盛！松手放萤' : '按住：拢萤，待最盛时松手';
    } else if (A.held > 1.4) {
      A.spiral = !A.auto && A.bright;
      go(1); A.hint = '';
      if (A.spiral) {
        if (GK) GK.hit(1.25, 'ting'); else sfx('ting', .8);
        sfx('swish', .55);
      } else {
        if (GK && !A.auto) GK.miss('swish'); else sfx('swish', .5);
      }
      end(9.5);
    } else {
      A.fx += (0 - A.fx) * Math.min(1, dt * 4);
      A.fy += (-.29 - A.fy) * Math.min(1, dt * 4);
      A.pulse = 0; A.bright = false;
    }
  }
  A.hand += ((hold ? 1 : 0) - A.hand) * Math.min(1, dt * 4.2);
  A.open += ((A.s === 1 && st < 1.2 ? 1 : 0) - A.open) * Math.min(1, dt * 5.5);

  // --- 3. The near fireflies spiral into the finger's cupped hands while held, and rise in a double spiral on a well-timed release
  const cup = vs(A.fx, A.fy, .76);
  if (A.s === 0 && hold && A.held > 1.2 && GK) GK.marker(cup[0], cup[1] + .18, cup[2], A.bright ? '最盛！松手' : '拢萤', A.bright ? '#e8ff7a' : '#b8d898');
  let n = 0;
  for (let k = 0; k < NF; k++) {
    const want = hold && A.held * 18 > A.rank[k] ? 1 : 0;
    A.c[k] += (want - A.c[k]) * Math.min(1, dt * (want ? 1.65 : A.s ? 2.4 : .85));
    const c = ease(A.c[k]);
    if (A.c[k] > .58) n++;
    const h = A.h[k];
    let hx = h[0] + Math.sin(t * .5 + k) * .55;
    let hy = h[1] + Math.sin(t * .8 + k * 2) * .25;
    let hz = h[2] + Math.cos(t * .45 + k * 3) * .55;
    if (A.s === 1) {
      if (A.spiral && k < 72) {   // a double, counter-turning helix rising from the hands
        const arm = k % 2 ? 1 : -1;
        const p = cl(st / 5.5, 0, 1);
        const ang = st * 2.8 * arm + (k * .22) + (arm > 0 ? 0 : Math.PI);
        const rad = .22 + p * (2.6 + (k % 5) * .35);
        const spX = cup[0] - st * .55 + Math.cos(ang) * rad * .55;
        const spY = cup[1] + .1 + st * (.62 + hash2(k, 226) * .38);
        const spZ = cup[2] + Math.sin(ang) * rad;
        const mix = sst(0, .6, st) * (1 - sst(4.8, 7.2, st));
        hx = lerp(hx, spX, mix);
        hy = lerp(hy + Math.min(2.6, st * .7), spY, mix);
        hz = lerp(hz, spZ, mix);
      } else {
        hy += Math.min(2.6, st * (.65 + hash2(k, 226) * .55));
      }
    }
    const rr = .07 + .14 * hash2(k, 225);
    const arc = Math.sin(c * Math.PI) * .35;
    const sw = t * (2.1 + A.pulse * 1.4) + k * 1.7;
    const tx = cup[0] + Math.cos(sw) * rr;
    const ty = cup[1] + .03 + Math.sin(t * 3.0 + k) * rr * .55;
    const tz = cup[2] + Math.sin(sw) * rr;
    const fx = lerp(hx, tx, c) + Math.cos(k * 2.3) * arc;
    const fy = lerp(hy, ty, c) + arc * .45;
    const fz = lerp(hz, tz, c) + Math.sin(k * 2.3) * arc;
    const blink = Math.pow(Math.max(0, Math.sin(t * (1.5 + hash2(k, 227)) + k * 1.9)), 3);
    const pulseBoost = A.s === 0 && hold ? lerp(.35, 1, A.pulse) : 1;
    const dist = Math.hypot(fx - EYE[0], fy - EYE[1], fz - EYE[2]);
    G.pt(fx, fy, fz, Math.max(.032, dist * .048) * (A.bright ? 1.2 : 1), .82, 1, .35, lerp(blink, (.5 + .5 * blink) * pulseBoost, c));
  }
  if (A.s === 0) A.count = n;

  // --- 4. The count, the result and the distant fairway's wave of light
  if (A.s === 0) {
    A.hud = n > 0 ? cn(n) : '';
  } else {
    A.hud = st < 1.35 ? A.hud : '余数之不能尽，亦不欲尽。';
    if (st > 5.8 && first('fin')) {
      if (GK) GK.result({ key: 'gather', score: A.count, unit: '只', better: 'high', ok: !!(A.spiral && A.count >= 25), line: '余数之不能尽，亦不欲尽。' });
      A.hud = '余数之不能尽，亦不欲尽。';
    }
  }
  const waveFront = A.s === 1 ? st * 24 : 0;
  for (let k = 0; k < 440; k++) {
    const x = ex - 4.5 + (hash2(k, 231) - .62) * 72;
    const z = ez + (hash2(k, 232) - .5) * 70;
    const dist = Math.hypot(x - ex, z - ez);
    // Keep ~10% softly winking before release so the dusk field feels expectant; wave-bloom the rest after
    let vis = k < 42 ? .42 : 0;
    if (A.s === 1) {
      const w = sst(dist - 8, dist + 2, waveFront);
      vis = Math.max(vis, ease(w));
    }
    if (vis < .02) continue;
    const blink = Math.pow(Math.max(0, Math.sin(t * (1.25 + hash2(k, 234)) + k * 2.3)), 3);
    const fy = gy(x, z) + .32 + hash2(k, 233) * 4.4 + (A.s === 1 ? vis * .4 : 0);
    G.pt(x + Math.sin(t * .4 + k) * .6, fy, z, cl(dist * .048, .14, 1.25), .82, 1, .35, vis * blink);
  }

  // --- 5. Articulated cupped hands (they follow the finger) and the warm glow in the palms
  const hVis = Math.max(A.hand, A.open * .85);
  if (hVis > .02) {
    const yaw = -Math.atan2(F[2], F[0]);
    const CUFF = [.14, .16, .2];
    const spread = .095 + A.open * .085;
    const yBase = -.66 + (A.fy + .63) * A.hand - .08 * A.open;
    const roll = .36 * (1 - A.open * .75);
    for (const d of [-1, 1]) {
      const palm = vs(A.fx + d * spread, yBase, .73);
      const fing = vs(A.fx + d * (spread + .025), yBase + .025, .79);
      const cuff = vs(A.fx + d * (spread + .055), yBase - .08, .64);
      M.box(palm[0], palm[1], palm[2], .11, .032, .085, SKIN, yaw, .12, d * roll);
      M.box(fing[0], fing[1], fing[2], .075, .026, .075, SKIN, yaw, .38, d * (roll + .15));
      M.box(cuff[0], cuff[1], cuff[2], .13, .055, .08, CUFF, yaw, .15, d * .18);
    }
    if (n > 0 && A.hand > .2) {
      const g = cl(n / 35, .15, 1) * A.hand * (.75 + .45 * A.pulse);
      G.pt(cup[0], cup[1] + .02, cup[2], .26 + g * .22, .85, 1, .4, .65 * g);
    }
  }

  // --- 6. Dusk grass/brush + low drifting fairway mist
  for (let k = 0; k < 24; k++) {
    const x = ex - 2.8 - hash2(k, 241) * 9.5;
    const z = ez + (hash2(k, 242) - .5) * 13;
    const w = .26 + hash2(k, 243) * .45;
    for (let q = 0; q < 3; q++) {
      M.box(x + (q - 1) * .1, gy(x, z) + w * .5, z, .05, w, .14, [.04, .09, .05], k + q, 0, (q - 1) * .45);
    }
  }
  for (let k = 0; k < 10; k++) {
    const mx = ex - 6 - hash2(k, 251) * 16 + Math.sin(t * .18 + k) * 1.2;
    const mz = ez + (hash2(k, 252) - .5) * 18 + Math.cos(t * .15 + k) * 1.0;
    Sm.pt(mx, gy(mx, mz) + .45 + hash2(k, 253) * .5, mz, 2.2 + hash2(k, 254) * 1.4, .55, .62, .72, .11);
  }

  // --- 7. Riders coming home through the woods, lamps in a line
  for (let k = 0; k < 7; k++) {
    const z = 14 + fr(t * .06 + k / 7) * 26;
    const x = 43.6 + Math.sin(z * .3) * .6;
    const yy = gy(x, z) + .8;
    const on = hash2(Math.floor(z * 1.6), 9) > .28 ? 1 : .15;
    G.pt(x, yy, z, 1.7, 1, .97, .85, .9 * on);
    G.pt(x, yy - .1, z - .9, 1, 1, .15, .1, .6 * on);
  }
}

// ---------- 七月 漂流: down the river on a tube, under the bridge, past the children on the pier
// (Gemini Neon, games round 8) the current you can feel: glints and wake, a paddling hand, the roped flotilla, the pier and the three jumpers
let RU = null;
function float() {   // (Wave 3, Gemini Neon) four river beats: two fast chutes to catch, a pier eddy to dodge, the splash zone under the jumpers
  const WY = LF.kit.WY(), t = A.t, dt = A.dt, PX = 103.5, PZ = 89;
  const GK = LF.gameKit, ezk = GK ? GK.ease('float') : 1;   // (ezk: ez is the eye's z below)
  if (!RU) {
    const near = (x, z) => {
      let b = 0, bd = 1e9;
      RIV.forEach((p, k) => {
        const d = Math.hypot(p[0] - x, p[1] - z);
        if (d < bd) { bd = d; b = k; }
      });
      return b / (RIV.length - 1);
    };
    RU = [near(111.5, 77.5), near(101.5, 97.5)];
  }

  // --- 1. State and steering (drag left/right to paddle; the four beats along the run's progress A.p)
  if (first('i')) {
    A.hint = '左右拖：划水进急流、避漩涡'; A.look = false;
    A.off = -1; A.vo = 0; A.lw = 0; A.spin = 0;
    A.sp = []; A.ps = 0; A.pdl = 0; A.pSide = 0; A.bob = 0;
    A.jt = [-1, -1, -1];
    A.p = 0; A.boost = 0; A.slow = 0; A.pts = 0;
    A.b1 = 0; A.b2 = 0; A.b3 = 0; A.b4 = 0;   // 1 chute one, 2 the eddy (1 dodged, −1 caught in it), 3 chute two, 4 the splash zone
    sfx('splash', .4);
  }
  const spd = (1 / 20.5) * (1 + A.boost * .55 - A.slow * .38);
  A.p = Math.min(1, A.p + spd * dt);
  A.boost = Math.max(0, A.boost - dt * .9);
  A.slow = Math.max(0, A.slow - dt * 1.1);
  const u = lerp(RU[0], RU[1], A.p);

  const sx = GS.down ? cl(GS.dx * 4, -1, 1) : 0;   // (Gemini) no idle drift: an untouched tube stays on its line
  A.vo += (sx * 2.4 - A.vo) * Math.min(1, dt * 2.8);
  A.off = cl(A.off + A.vo * dt, -3, 1.1);
  A.spin += (sx * .52 + (A.slow > .1 ? Math.sin(t * 14) * 1.1 : 0) - A.spin) * Math.min(1, dt * 1.8);

  const sgn = Math.abs(sx) > .22 && GS.down ? Math.sign(sx) : 0;
  if (sgn && sgn !== A.ps) { sfx('splash', .38); A.pSide = sgn; }
  A.ps = sgn;
  A.pdl += ((sgn ? 1 : 0) - A.pdl) * Math.min(1, dt * 7);

  // --- 2. Position and the eye (it glances toward the pier as you come up on the jumpers)
  const q = path(RIV, u, A.off), q2 = path(RIV, u + .02, A.off * .5);
  const hd = Math.atan2(q2[1] - q[1], q2[0] - q[0]) + A.spin * .58;
  const ex = q[0], ez = q[1];
  const waveBob = Math.sin(t * 1.7) * .03 + A.bob * Math.sin(t * 8.5) * .06;
  {
    const dp = Math.hypot(ex - PX, ez - PZ);
    const ahead = (PX - ex) * Math.cos(hd) + (PZ - ez) * Math.sin(hd);
    const want = dp < 10.5 && ahead > .5 && !(A.jt[2] > 0 && t - A.jt[2] > 2.4) ? .72 : 0;
    A.lw += (want - A.lw) * Math.min(1, dt * 1.6);
    eye(ex, WY + .65 + waveBob, ez, lerp(ex + Math.cos(hd) * 5, PX + 1.1, A.lw), WY + .52 + .36 * A.lw, lerp(ez + Math.sin(hd) * 5, PZ - .2, A.lw));
  }

  // --- 2b. The four beats: chute one, the pier-side eddy, chute two, the splash zone
  const drawChute = (p0, p1, off, done) => {   // a fast chute: white-cyan foam streaks
    const u0 = lerp(RU[0], RU[1], p0), u1 = lerp(RU[0], RU[1], p1);
    for (let k = 0; k < 5; k++) {
      const f = fr(t * 1.4 + k / 5);
      const cu = lerp(u0, u1, f);
      const cp = path(RIV, cu, off + Math.sin(k * 2.1) * .35);
      const cp2 = path(RIV, cu + .01, off);
      const chd = Math.atan2(cp2[1] - cp[1], cp2[0] - cp[0]);
      M.box(cp[0], WY + .03, cp[1], .72, .03, .16, done ? [.72, .96, .88] : [.82, .96, 1], -chd);
      G.pt(cp[0], WY + .08, cp[1], .34, .75, .96, 1, done ? .35 : .7);
    }
    if (!done && A.p < p1 && A.p > p0 - .22 && GK) {
      const mp = path(RIV, lerp(u0, u1, .35), off);
      GK.marker(mp[0], WY + .45, mp[1], '急流', '#8be6ff');
    }
  };

  drawChute(.18, .31, -2.1, A.b1);   // beat 1: chute one, on the left (p .18–.31, off −2.1)
  if (!A.b1 && A.p >= .18 && A.p <= .32 && Math.abs(A.off - (-2.1)) < .8 * ezk) {
    A.b1 = 1; A.pts++; A.boost = 1; A.bob = .7;
    if (GK) GK.hit(1.0, 'whoosh');
    A.hud = '顺急流而下，轻舟如箭！';
  }

  {   // beat 2: the eddy by the bridge pier, to dodge, on the idle line (p .42–.52, off −1.0)
    const eu = lerp(RU[0], RU[1], .47), ep = path(RIV, eu, -1.0);
    for (let k = 0; k < 8; k++) {
      const a = t * 4.2 + k * .785, r = .42 + (k % 2) * .36;
      M.box(ep[0] + Math.cos(a) * r, WY + .03, ep[1] + Math.sin(a) * r, .34, .03, .14, [.14, .24, .34], -a);
      if (k % 2 === 0) Sm.pt(ep[0] + Math.cos(a) * r, WY + .08, ep[1] + Math.sin(a) * r, .28, .85, .92, .96, .35);
    }
    if (!A.b2 && A.p > .24 && A.p < .5 && GK) GK.marker(ep[0], WY + .45, ep[1], '避漩', '#ff8c66');
    if (!A.b2 && A.p >= .43 && A.p <= .51 && Math.abs(A.off - (-1.0)) < .85 / ezk) {
      A.b2 = -1; A.slow = 1; A.bob = .9;
      if (GK) GK.miss('thud');
      A.hud = '误入回漩，船身一转！';
    } else if (!A.b2 && A.p > .52) {
      A.b2 = 1; A.pts++;
      if (GK) GK.hit(.8, 'ting');
      A.hud = '巧避回漩，水势渐平。';
    }
  }

  drawChute(.56, .68, .55, A.b3);   // beat 3: chute two, on the right (p .56–.68, off .55)
  if (!A.b3 && A.p >= .56 && A.p <= .69 && Math.abs(A.off - .55) < .75 * ezk) {
    A.b3 = 1; A.pts++; A.boost = 1; A.bob = .7;
    if (GK) GK.hit(1.0, 'whoosh');
    A.hud = '再乘急流，直奔桥墩！';
  }

  {   // beat 4: the splash zone under the jumping children (by the pier, p .72–.88, off .55)
    const su = lerp(RU[0], RU[1], .79), sp = path(RIV, su, .55);
    if (!A.b4 && A.p > .55 && A.p < .88) {
      for (let k = 0; k < 6; k++) {
        const a = t * 2.4 + k * 1.047, r = .75 + Math.sin(t * 5 + k) * .12;
        G.pt(sp[0] + Math.cos(a) * r, WY + .08, sp[1] + Math.sin(a) * r, .3, 1, .92, .62, .65);
      }
      if (GK) GK.marker(sp[0], WY + .5, sp[1], '接水花', '#ffe28a');
    }
    if (!A.b4 && A.p >= .72 && A.p <= .88 && Math.abs(A.off - .55) < .85 * ezk) {
      A.b4 = 1; A.pts++; A.bob = 1;
      if (GK) GK.hit(1.2, 'splash');
      sfx('laugh');
      A.hud = '水花扑面，满川欢笑！';
    }
  }

  // --- 3. Sunlit glints on the river and the tube's gentle wake
  for (let k = 0; k < 24; k++) {
    const gu = cl(u + .004 + hash2(k, 261) * .065, 0, .99);
    const goff = -3.4 + hash2(k, 262) * 5.8;
    const gp = path(RIV, gu, goff);
    const glint = Math.pow(Math.max(0, Math.sin(t * (2.2 + hash2(k, 263) * 2) + k * 2.1)), 4);
    if (glint > .15) G.pt(gp[0], WY + .06, gp[1], .24 + glint * .22, 1, .97, .86, .55 * glint);
  }
  for (let k = 1; k <= 4; k++) {
    const wp = path(RIV, Math.max(0, u - k * .0035), A.off + Math.sin(t * 2 + k) * .12);
    Sm.pt(wp[0], WY + .06, wp[1], .32 + k * .14, .88, .94, .98, .22 * (1 - k / 5));
  }

  // --- 4. Your own tube, shins and toes, and the sweeping paddle stroke
  const ty = WY + .14 + waveBob * .6;
  for (const a of [-1.05, -.52, 0, .52, 1.05]) M.box(ex + Math.cos(hd + a) * .6, ty, ez + Math.sin(hd + a) * .6, .36, .25, .22, [.07, .07, .08], -(hd + a + 1.5708));
  for (const d of [-1, 1]) {
    const fx = ex + Math.cos(hd + d * .17) * .98, fz = ez + Math.sin(hd + d * .17) * .98;
    stick([ex + Math.cos(hd + d * .3) * .42, ty + .16, ez + Math.sin(hd + d * .3) * .42], [fx, ty + .17, fz], .052, SKIN);
    M.box(fx, ty + .22, fz, .058, .11, .058, SKIN, -hd);
  }
  if (A.pdl > .05 && A.pSide) {
    const s = A.pSide, cyc = Math.sin(t * 7.5), reach = .24 + cyc * .22;
    const dip = Math.max(0, Math.cos(t * 7.5));
    const px = ex + R[0] * .68 * s + F[0] * reach;
    const pz = ez + R[2] * .68 * s + F[2] * reach;
    const py = WY + .18 - dip * .12;
    const sh = [ex + R[0] * .38 * s + F[0] * .08, WY + .42, ez + R[2] * .38 * s + F[2] * .08];
    stick(sh, [px, py + .06, pz], .065, SKIN);
    M.box(px, py, pz, .075, .14, .09, SKIN, -hd);
    if (dip > .2) {
      for (let k = 0; k < 5; k++) G.pt(px + Math.sin(t * 11 + k * 1.7) * .24, WY + .08 + k * .09 * dip, pz + Math.cos(t * 10 + k * 1.5) * .24, .32, .92, .97, 1, .7 * A.pdl * dip);
    }
  }

  // --- 5. The roped flotilla ahead: friends in tubes, and a cooler tube with a towel and cans
  let prev = null;
  for (let k = 1; k < 5; k++) {
    const w = path(RIV, u + .0125 * k, -1.2 + Math.sin(k * 1.9) * .9 + Math.sin(t * .3 + k) * .3);
    const by = WY + Math.sin(t * 1.6 + k) * .04 + A.bob * Math.sin(t * 9 + k) * .09;
    for (let a = 0; a < 6; a++) M.box(w[0] + Math.cos(a * 1.047) * .46, by + .13, w[1] + Math.sin(a * 1.047) * .46, .34, .24, .2, [.07, .07, .08], -(a * 1.047 + 1.5708));
    if (k === 3) {
      M.box(w[0], by + .28, w[1], .4, .3, .3, [.82, .15, .12]);
      M.box(w[0], by + .45, w[1], .42, .06, .32, WHITE);
      M.box(w[0] - .08, by + .5, w[1] + .02, .18, .04, .24, [.95, .82, .28], .2);
      M.box(w[0] + .1, by + .52, w[1] - .05, .05, .09, .05, [.18, .55, .92]);
      M.box(w[0] + .12, by + .52, w[1] + .05, .05, .09, .05, [.92, .25, .2]);
    } else {
      person(w[0], w[1], SHIRT[k + 1], .8, by - .12);
      if (A.bob > .18) {
        const wave = Math.sin(t * 11 + k) * .25;
        for (const d of [-1, 1]) M.box(w[0] + d * .17, by + .76, w[1], .07, .3, .07, SKIN, 0, wave * d, d * .25);
      }
    }
    if (prev) stick([prev[0], WY + .2, prev[1]], [w[0], WY + .2, w[1]], .03, [.82, .77, .62]);
    prev = w;
  }
  A.bob *= Math.exp(-dt * .8);

  // --- 6. The pier's footing with its damp waterline, and three children jumping one after another
  M.box(PX, WY + .24, PZ, 1.5, .48, 2.1, [.62, .62, .6]);
  M.box(PX, WY + .06, PZ, 1.54, .14, 2.14, [.36, .38, .38]);
  const dist = Math.hypot(ex - PX, ez - PZ);
  for (let k = 0; k < 3; k++) {
    const x0 = PX + .5, z0 = PZ - .7 + k * .7;
    const x1 = x0 + 1.55 + k * .32, z1 = z0 - .4 + k * .42;
    if (A.jt[k] < 0 && (dist < 5.8 - k * .8 || A.p > .68 + k * .05)) {
      A.jt[k] = t;
      if (k === 0 && !A.b4) A.hud = '童子自桥墩跃下，水花溅湿岸草。';
    }
    const tj = A.jt[k] < 0 ? -1 : t - A.jt[k];
    const KID = [[.96, .3, .2], [.98, .82, .2], [.2, .72, .92]][k];
    if (tj < 0) cheerer(x0, z0, KID, .8, WY + .47, 0, k);
    else if (tj < .25) person(x0, z0, KID, .8, WY + .47 - tj * .55);
    else if (tj < 1.05) {
      const v = (tj - .25) / .8;
      const kx = lerp(x0, x1, v), kz = lerp(z0, z1, v);
      const ky = WY + .47 + Math.sin(v * Math.PI) * 1.35 - v * .9;
      person(kx, kz, KID, .8, ky);
      M.box(kx, ky + .32, kz, .24, .22, .24, KID, v * 4);
      G.pt(kx - .12, ky + .15, kz, .22, .92, .97, 1, .6 * (1 - v));
    } else {
      if (first('sp' + k)) {
        A.sp.push([x1, z1, t]);
        sfx('splash');
        A.bob = 1;
        if (Math.hypot(ex - x1, ez - z1) < 4.8) A.shk = .045;
        if (k === 1) sfx('laugh');
      }
      if (tj > 2) {
        const sw = Math.min(1, (tj - 2) / 4);
        const sx2 = lerp(x1, x0, sw), sz = lerp(z1, z0, sw);
        const sb = Math.sin(t * 5 + k) * .025;
        M.box(sx2, WY + .08 + sb, sz, .16, .16, .16, SKIN);
        M.box(sx2, WY + .17 + sb, sz, .17, .06, .17, [.12, .1, .1]);
        Sm.pt(sx2 + .14, WY + .05, sz, .28, .9, .95, 1, .28);
      }
    }
  }

  // --- 7. Splash mist, the drenched glistening bank grass, and the closing line
  if (A.bank === undefined) {
    let bx = PX;
    while (bx > 90 && kind[I(Math.floor(bx), Math.floor(PZ))] === K.WATER) bx -= 1;
    A.bank = Math.floor(bx) + .5;
  }
  let wet = 0;
  for (const s of A.sp) {
    const a = t - s[2];
    splash(s[0], WY, s[1], a, 1.15);
    if (a > 0 && a < 1.1) {
      const p = a / 1.1;
      for (let q3 = 0; q3 < 4; q3++) {
        const ang = q3 * 1.57 + s[0];
        Sm.pt(s[0] + Math.cos(ang) * p * 1.1, WY + .25 + p * .9, s[1] + Math.sin(ang) * p * 1.1, .55 + p * .6, .92, .96, 1, .42 * (1 - p));
      }
    }
    if (a > .18 && a < 4.2) wet = Math.max(wet, 1 - a / 4.2);
  }
  for (let k = 0; k < 18; k++) {
    const x = A.bank + .15 - hash2(k, 251) * 1.25;
    const z = PZ - 2.8 + hash2(k, 253) * 5.6;
    const yy = gy(x, z);
    const sw = Math.sin(t * 1.5 + k) * .08 + wet * Math.sin(t * 13 + k * 2) * .32;
    M.box(x, yy + .28, z, .05, .56, .13, [.28, .62, .22], k, 0, sw);
    if (wet > 0) G.pt(x, yy + .52, z, .32, .92, .98, 1, wet * (.5 + .5 * Math.sin(t * 6.5 + k)));
  }

  if (A.p >= .96 && first('fin')) {
    sfx('laugh');
    if (GK) GK.result({ key: 'float', score: A.pts, unit: '/ 4 处', better: 'high', ok: A.pts >= 2, line: '一川之上，惟闻笑喧。' });
    A.hud = '一川之上，惟闻笑喧。';
    end(3.2);
  }
}

// ---------- 八月 催菌: a soaking rain, three days, and six kinds come up round the fallen log in the glade
const MUSH = ['硫磺贴于老干，叠扇橙黄。', '乳菇通体靛蓝。', '鸟巢极纤，杯如指甲。', '鹅膏独素，极端丽而潜危。', '类脐之菇，丛聚树根。', '鸡油之菌，微有杏香。'];
// (Gemini Neon, games round 8) the soaking rain, three days, and six kinds rising round the fallen log; a squirrel comes to look
function mushrooms() {   // (Wave 4, Gemini Neon) hold to rain; let go while the moisture is in the green band
  const cx = 30.5, LZ = 101.9, y = gy(30, 101), t = A.t, dt = A.dt;   // log x: 28.2..32.8, near face z: 101.9, top +.6
  const GK = LF.gameKit, ezk = GK ? GK.ease('mushrooms') : 1;
  if (first('i')) {
    A.hint = '按住：下一场透雨，适润即松'; A.look = true;
    A.wet = 0; A.rain = 0; A.g = [.07, .07, .07, .07, .07, .07];
    A.glow = 0; A.cic = 1; A.wasHold = false; A.sweet = false; A.mScore = 0; A.auto = false;
  }
  LF.mushGrow = 0;
  const camBob = A.s === 0 && A.rain > .1 ? Math.sin(t * 9) * .008 * A.rain : 0;
  eye(cx + .1, y + .9 + camBob, LZ + 2.45, cx + .1, y + .34, LZ);

  const lo = .68 / ezk, hi = Math.min(1.06, .94 * ezk);
  const playerHold = A.s === 0 && GS.down && GS.t > .1;
  const idleHold = A.s === 0 && !GS.down && A.idle > 5;
  const hold = playerHold || idleHold;
  if (idleHold) A.auto = true;
  if (playerHold) A.auto = false;
  A.rain += ((hold ? 1 : 0) - A.rain) * Math.min(1, dt * 3.2);
  A.cic = 1 - A.rain;

  if (A.s === 0) {
    if (hold) {
      A.wet += dt / 3.0;
      if (first('rn')) sfx('rain', .45);
      const inBand = A.wet >= lo && A.wet <= hi;
      A.hint = A.wet > hi ? '雨势过涝！快松手' : inBand ? '润泽正好！松手' : '按住：下一场透雨';
    } else if (A.wasHold && A.wet > .15) {
      A.sweet = !A.auto && A.wet >= lo && A.wet <= hi;
      A.mScore = Math.round(cl(100 - Math.abs(A.wet - .81) * 120, 0, 100));
      if (A.sweet) { if (GK) GK.hit(1.1, 'ting'); else sfx('ting', .7); }
      else { if (GK) GK.miss('thud'); else sfx('thud', .5); }
      go(1); A.hint = '';
    }
    if (A.wet >= 1.24) {
      A.sweet = false;
      A.mScore = Math.round(cl(100 - Math.abs(A.wet - .81) * 120, 0, 100));
      go(1); A.hint = '';
    }
    A.wasHold = playerHold;
    // the moisture bar along the top of the fallen log, its green band the sweet spot
    const bx0 = cx - 1.15, bw = 2.3, by = y + .67, bz = LZ + .18;
    const fWet = cl(A.wet / 1.24, 0, 1), fLo = lo / 1.24, fHi = hi / 1.24;
    M.box(cx, by, bz, bw, .035, .04, [.16, .14, .12]);
    M.box(bx0 + (fLo + fHi) * .5 * bw, by + .01, bz, (fHi - fLo) * bw, .045, .05, [.22, .78, .36]);
    if (fWet > .01) {
      const col = A.wet > hi ? [.95, .38, .25] : A.wet >= lo ? [.45, 1, .52] : [.42, .72, .95];
      M.box(bx0 + fWet * .5 * bw, by + .022, bz, fWet * bw, .048, .055, col);
    }
    if (GK) {
      const inBand = A.wet >= lo && A.wet <= hi;
      const lbl = A.wet > hi ? '过涝' : inBand ? '正好！松手' : '润土';
      const col = A.wet > hi ? '#ff8c66' : inBand ? '#7dff9b' : '#b8d8f0';
      GK.marker(bx0 + fWet * bw, by + .18, bz, lbl, col);
    }
  } else if (A.s === 1) {
    A.hud = st < 1.2 ? '透雨既过，一日' : st < 2.4 ? '二日' : '三日';
    if (st > 3.6) go(2);
  } else if (A.s === 2) {
    for (let j = 0; j < 6; j++) {
      const v = (st - j * 1.55) / 1.65;
      if (v > 0) {
        const pop = ease(Math.min(1, v)) * (1 + .14 * Math.sin(Math.min(1, v) * Math.PI * 2));
        A.g[j] = Math.max(A.g[j], .07 + .93 * pop * (A.sweet ? 1.08 : .9));
        if (first('m' + j)) { sfx('plop', .65); A.hud = MUSH[j]; }
      }
    }
    if (st > 10.4) go(3);
  } else {
    A.clock = lerp(10.5, 21.4, ease(Math.min(1, st / 4.2)));
    A.glow = ease(cl((st - 2.6) / 1.6, 0, 1));
    A.cic = 1 - ease(cl(st / 2.8, 0, 1));
    A.hud = st < 4.4 ? '及暮……' : st < 8 ? '入夜褶明，幽吐绿晕。' : '蕈花戢戢而竞滋。';
    end(11.5);
    if (st > 8.2 && first('fin')) {
      if (GK) GK.result({ key: 'mushrooms', score: A.mScore, unit: '分', better: 'high', ok: A.sweet, line: '蕈花戢戢而竞滋。' });
      A.hud = '蕈花戢戢而竞滋。';
    }
  }

  const w = Math.min(1, A.wet);
  // Moss along top of log (darkens as rain soaks in)
  for (let k = 0; k < 6; k++) {
    M.box(28.7 + k * .72 + hash2(k, 265) * .2, y + .61, LZ - .28 - (k % 2) * .12,
      .5, .032, .3, [lerp(.3, .15, w), lerp(.44, .34, w), lerp(.16, .12, w)], k);
  }
  // Oak foot at right & bark/leaf litter + small ferns/tufts
  M.box(32.5, y + 1.4, LZ + .35, .7, 2.8, .7, [.2, .15, .11], .2);
  M.box(32.15, y + .1, LZ + .75, .5, .2, .22, [.2, .15, .11], -.6);
  for (let k = 0; k < 16; k++) {
    const x = cx - 2.25 + hash2(k, 261) * 4.5, z = LZ + .22 + hash2(k, 262) * 1.35;
    M.box(x, y + .012, z, .22, .02, .14, k % 3 ? [.35, .24, .13] : [.46, .35, .17], k);
  }
  for (let k = 0; k < 6; k++) {
    const x = cx - 2.15 + k * .95 + hash2(k, 263) * .3, z = LZ - 1.05 - hash2(k, 264) * .5;
    for (let q = 0; q < 3; q++) {
      M.box(x + (q - 1) * .12, y + .2, z, .05, .4, .16, [.15, .36, .14], q, 0, (q - 1) * .5);
    }
  }

  // Slanted rain streaks & splash glints
  if (A.rain > .02) {
    for (let k = 0; k < 130; k++) {
      const x = cx - 2.7 + hash2(k, 271) * 5.4, z = LZ - 1.1 + hash2(k, 272) * 3.3;
      const v = fr(t * 1.85 + hash2(k, 273));
      M.box(x + v * .32, y + (1 - v) * 3.4, z, .007, .32 * A.rain, .007, [.62, .7, .78], 0, 0, .11);
      if (v > .92) {
        const sy = y + (z < LZ + .35 && x > 28.2 && x < 32.8 ? .63 : .04);
        G.pt(x + .32, sy, z, .28 + A.rain * .1, .86, .94, 1, .65 * A.rain);
      }
    }
  }
  // Wet sheen on bark & rising forest mist
  if (w > .25) {
    for (let k = 0; k < 8; k++) {
      const sh = Math.max(0, Math.sin(t * 1.9 + k * 2.1));
      G.pt(28.6 + hash2(k, 276) * 3.9, y + .62, LZ - .1 - hash2(k, 277) * .45, .24, .9, .96, 1, .52 * w * sh);
    }
  }
  if (A.s >= 1) {
    for (let k = 0; k < 10; k++) {
      const v = fr(t * .13 + k / 10);
      Sm.pt(cx - 2.1 + hash2(k, 274) * 4.2, y + .22 + v * 1.65, LZ - .6 + hash2(k, 275) * 2.1,
        1.25 + v * .9, .9, .94, .92, (A.s === 1 ? .32 : .14) * Math.sin(v * Math.PI));
    }
  }

  const g = A.g;

  // --- 1. Sulphur shelf (硫磺贴于老干，叠扇橙黄): stepped orange brackets with bright yellow margins
  {
    const gg = g[0], x = 29.25, z = LZ + .02;
    for (let k = 0; k < 4; k++) {
      const sx = (.44 - k * .055) * gg, sz = (.32 - k * .03) * gg;
      const by = y + .12 + k * .12, ox = x + (k % 2 ? .08 : -.08) * gg;
      M.box(ox, by + .018, z + .13 * gg, sx, .042, sz, [.96, .54, .1]);
      M.box(ox, by - .008, z + .15 * gg, sx + .04 * gg, .022, sz + .03 * gg, [1, .84, .28]);
    }
  }

  // --- 2. Indigo milk cap (乳菇通体靛蓝): deep cobalt-indigo cap, lighter stem, subtle central dimple
  {
    const gg = g[1], x = 29.95, z = LZ + .7;
    M.box(x, y + .09 * gg, z, .095 * gg, .18 * gg, .095 * gg, [.46, .58, .84]);
    M.box(x, y + .2 * gg, z, .34 * gg, .062 * gg, .34 * gg, [.2, .34, .74]);
    M.box(x, y + .234 * gg, z, .15 * gg, .014, .15 * gg, [.12, .22, .56]);
    // Smaller companion indigo cap beside it
    M.box(x + .33, y + .06 * gg, z + .21, .065 * gg, .12 * gg, .065 * gg, [.48, .6, .85]);
    M.box(x + .33, y + .13 * gg, z + .21, .21 * gg, .048 * gg, .21 * gg, [.22, .36, .75]);
  }

  // --- 3. Bird's nest fungi (鸟巢极纤，杯如指甲): tiny dark-rimmed cups on a forked twig
  {
    const gg = g[2], x = cx - .05, z = LZ + 1.3;
    stick([x - .32, y + .03, z - .06], [x + .34, y + .05, z + .09], .035, [.34, .26, .17]);
    stick([x + .05, y + .04, z + .01], [x + .24, y + .045, z - .09], .025, [.34, .26, .17]);
    for (let k = 0; k < 6; k++) {
      const px = x - .24 + k * .105, pz = z - .03 + k * .022;
      M.box(px, y + .072 * gg, pz, .062 * gg, .054 * gg, .062 * gg, [.58, .44, .28]);
      M.box(px, y + .098 * gg, pz, .036 * gg, .014, .036 * gg, [.12, .1, .09]);
    }
  }

  // --- 4. White amanita (鹅膏独素，极端丽而潜危): cup base, slender stalk, skirt ring & broad cap
  {
    const gg = g[3], x = 31.25, z = LZ + .6;
    M.box(x, y + .038 * gg, z, .16 * gg, .076 * gg, .16 * gg, [.86, .84, .76]); // volva cup
    M.box(x, y + .26 * gg, z, .072 * gg, .52 * gg, .072 * gg, [.98, .98, .95]); // stipe
    M.box(x, y + .36 * gg, z, .17 * gg, .022, .17 * gg, [.93, .93, .89]); // annulus ring
    M.box(x, y + .54 * gg, z, .34 * gg, .085 * gg, .34 * gg, [.99, .99, .96]); // broad cap
    M.box(x, y + .585 * gg, z, .22 * gg, .02, .22 * gg, [1, 1, .98]); // crown highlight
  }

  // --- 5. Jack-o'-lanterns (类脐之菇，丛聚树根): clustered orange-amber caps with green night gill-glow
  {
    const gg = g[4];
    for (let k = 0; k < 6; k++) {
      const x = 31.78 + (k % 3) * .165 + (k > 2 ? .04 : 0);
      const z = LZ + .84 + Math.floor(k / 3) * .21 + (k % 2) * .05;
      const sz = (.16 + .09 * hash2(k, 281)) * gg;
      M.box(x, y + sz * .5, z, .052 * gg, sz, .052 * gg, [.88, .54, .18]);
      M.box(x, y + sz + .02, z, sz * 1.28, .052 * gg, sz * 1.28, [.96, .48, .09]);
      if (A.glow > 0) {
        G.pt(x, y + sz - .015, z, .52, .28, 1, .45, A.glow * (.75 + .25 * Math.sin(t * 1.4 + k)));
      }
    }
    if (A.glow > 0) G.pt(31.96, y + .11, LZ + .95, 3.2, .24, 1, .4, A.glow * .34);
  }

  // --- 6. Chanterelles (鸡油之菌，微有杏香): wavy golden-apricot funnel caps
  {
    const gg = g[5];
    for (let k = 0; k < 5; k++) {
      const x = 30.55 + k * .145, z = LZ + .76 + (k % 2) * .15;
      const sz = (.11 + .05 * hash2(k, 282)) * gg;
      M.box(x, y + sz * .52, z, .058 * gg, sz, .058 * gg, [.98, .76, .18]);
      M.box(x, y + sz + .01, z, .17 * gg, .038 * gg, .17 * gg, [.98, .72, .14]);
      M.box(x, y + sz + .035 * gg, z, .22 * gg, .026 * gg, .2 * gg, [1, .82, .22], k * .6);
    }
  }

  // --- 7. Grey squirrel approaches the amanita, sniffs, and steps back
  if (A.s === 2 && st > 4.5 && st < 8.2) {
    const v = st - 4.5;
    const a = v < 1.2 ? v / 1.2 : v < 2.4 ? 1 : Math.max(0, 1 - (v - 2.4) / .85);
    const e = ease(a);
    const x = lerp(33.45, 31.72, e), z = LZ + 1.12 - .36 * e;
    const sniff = v > 1.2 && v < 2.4 ? Math.sin(v * 13) * .035 : 0;
    const hop = Math.abs(Math.sin(v * 9.5)) * (a < .95 ? .11 : 0);
    M.box(x, y + .1 + hop, z, .26, .14, .12, [.5, .48, .45]);
    M.box(x - .16, y + .16 + hop + sniff, z, .1, .1, .1, [.5, .48, .45]);
    M.box(x + .14, y + .22 + hop, z, .07, .24, .07, [.6, .58, .55]);
  }
}

// ---------- 九月 挥杆: the closing three of a nine-hole course threaded through the prairie and the Celery Bog, seventy-seven strokes already on the card
// (designed and written by Gemini Neon: physics GOLF_PHYS, the on-screen club strip and swing pad LF.golfUI, the state machine golf(), the drawing golfDraw())
// ---------- B1: GOLF_PHYS (pure deterministic physics, zero DOM/Three.js; shared with headless Node)
const GOLF_PHYS = (() => {
const G = 6.2, CD = 0.016, CL = 0.28, CS = 0.34, G_PUTT = 5.8, BOG_Y = 21.72, DT = 1 / 60;
// Clubs: 0 Wood(木), 1 Iron(铁), 2 Wedge(切), 3 Putter(推)
const CLUBS = [
{ id: 0, nm: '木', deg: 27, vMax: 14.0, sb: 0.35, ss: 1.00, teeOnly: true },
{ id: 1, nm: '铁', deg: 38, vMax: 10.7, sb: 0.65, ss: 0.65, teeOnly: false },
{ id: 2, nm: '切', deg: 50, vMax: 8.2, sb: 1.05, ss: 0.30, teeOnly: false },
{ id: 3, nm: '推', deg: 0, vMax: 4.2, sb: 0.00, ss: 0.00, teeOnly: false }
];
// Lie properties by ground kind: e=bounce, mu=roll friction, pwr=max outgoing factor, loftAdd=deg, sbMul=spin
function lieOf(k, K) {
const PR = K.PRAIRIE != null ? K.PRAIRIE : 17;
if (k === K.GREEN) return { nm: 'green', e: 0.34, mu: 1.15, pwr: 1.00, loftAdd: 0, sbMul: 1.0, water: false, noWood: false };
if (k === K.TURF) return { nm: 'fairway', e: 0.42, mu: 1.75, pwr: 1.00, loftAdd: 0, sbMul: 1.0, water: false, noWood: false };
if (k === K.SAND) return { nm: 'sand', e: 0.08, mu: 9.20, pwr: 0.66, loftAdd: 5, sbMul: 0.65, water: false, noWood: true };
if (k === K.REED) return { nm: 'reed', e: 0.12, mu: 7.50, pwr: 0.56, loftAdd: 6, sbMul: 0.35, water: false, noWood: true };
if (k === PR) return { nm: 'prairie', e: 0.20, mu: 4.80, pwr: 0.78, loftAdd: 2, sbMul: 0.55, water: false, noWood: true };
if (k === K.BOG || k === K.WATER) return { nm: 'water', e: 0, mu: 99, pwr: 0, loftAdd: 0, sbMul: 0, water: true, noWood: true };
if (k === K.TRAIL) return { nm: 'trail', e: 0.50, mu: 2.20, pwr: 0.92, loftAdd: 0, sbMul: 0.75, water: false, noWood: true };
return { nm: 'rough', e: 0.26, mu: 3.90, pwr: 0.85, loftAdd: 1, sbMul: 0.65, water: false, noWood: true };
}
function windVec(Ewind, ET) {
const th = -0.35 + 0.9 * Math.sin((ET || 0) * 3.1), spd = (Ewind || 0) * 2.2;
return [Math.cos(th) * spd, Math.sin(th) * spd, th, spd];
}
// Sub-voxel analytic green relief & gradient (clamped so slope < MU_GREEN everywhere)
function greenDz(x, z, hole) {
if (!hole || !hole.slope) return 0;
const du = x - hole.green[0], dv = z - hole.green[1], s = hole.slope;
if (du * du + dv * dv > 12.25) return 0;
return Math.max(-0.22, Math.min(0.22, s[0] * du + s[1] * dv + (s[2] || 0) * (du * du + dv * dv)));
}
function greenGrad(x, z, hole) {
if (!hole || !hole.slope) return [0, 0];
const du = x - hole.green[0], dv = z - hole.green[1], s = hole.slope;
if (du * du + dv * dv > 12.25) return [0, 0];
return [s[0] + 2 * (s[2] || 0) * du, s[1] + 2 * (s[2] || 0) * dv];
}
function surfY(x, z, k, env) {
if (k === env.K.BOG) return BOG_Y;
let y = env.gy(x, z);
if (k === env.K.GREEN) y += greenDz(x, z, env.hole);
return y;
}
function autoClub(dist, k, isTee, K) {   // (2 Dec) the putter from 3 units, and on the fringe from 6.2
if (k === K.GREEN) return 3;
if (k === K.SAND || k === K.REED) return 2;
if (dist <= 3.0 && !isTee) return 3;
if (dist <= 6.2 && k === K.TURF && !isTee) return 3;
if (isTee && dist > 16.5) return 0;
if (dist > 9.5) return 1;
return 2;
}
function allowedClub(cid, k, isTee, K) {
if (cid === 0) return isTee;
if ((k === K.SAND || k === K.REED) && cid !== 2) return false;
return true;
}
function sweetTime(power) { return 0.52 + 0.36 * power; }
// Create initial ball physics state from player input
function launch(pos, yaw, clubId, power, dx, holdT, kLie, isTee, K) {
const c = CLUBS[clubId], lie = lieOf(kLie, K);
const p = Math.max(0.10, Math.min(1, power));
let q = 'sweet', spd, deg, sb, ss = 0, aimOff = 0;
if (clubId === 3) {
// Putting: pure ground roll, no fat/thin penalty, gentle curve for fine short-putt touch
spd = (0.55 + 3.65 * Math.pow(p, 1.15)) * (kLie === K.GREEN ? 1.0 : 1.18);
aimOff = Math.max(-0.12, Math.min(0.12, dx)) * 0.35;
const th = yaw + aimOff;
return {
x: pos[0], y: pos[1], z: pos[2], vx: Math.cos(th) * spd, vy: 0, vz: Math.sin(th) * spd,
sb: 0, ss: 0, mode: 'roll', club: 3, quality: 'putt', done: false, holed: false,
water: false, t: 0, bounces: 0, crownCD: 0, lipCD: 0, entry: null, lastDry: [pos[0], pos[2]],
from: [pos[0], pos[2]]
};
}
const dtT = holdT - sweetTime(p);
let pMul = 1, lMul = 1, sbMul = lie.sbMul;
if (dtT < -0.16) {
const e = Math.min(1, (-dtT - 0.16) / 0.25);
pMul = 1 - 0.10 * e; lMul = 1 - 0.32 * e; sbMul *= (1 - 0.65 * e); q = 'thin';
} else if (dtT > 0.16) {
const e = Math.min(1, (dtT - 0.16) / 0.35);
pMul = 1 - 0.26 * e; lMul = 1 - 0.12 * e; q = 'fat';
}
const dead = 0.025, adx = Math.abs(dx);
const bend = adx > dead ? (dx > 0 ? 1 : -1) * Math.min(1, (adx - dead) / 0.15) : 0;
ss = bend * c.ss;
aimOff = bend * 0.06;
const pCurve = 0.28 + 0.72 * p;
spd = c.vMax * pCurve * (isTee ? 1.0 : lie.pwr) * pMul;
deg = Math.max(8, (c.deg + (isTee ? 0 : lie.loftAdd)) * lMul);
sb = c.sb * p * sbMul;
const rad = deg * Math.PI / 180, th = yaw + aimOff, vh = Math.cos(rad) * spd;
return {
x: pos[0], y: pos[1] + 0.04, z: pos[2], vx: Math.cos(th) * vh, vy: Math.sin(rad) * spd, vz: Math.sin(th) * vh,
sb, ss, mode: 'air', club: clubId, quality: q, done: false, holed: false,
water: false, t: 0, bounces: 0, crownCD: 0, lipCD: 0, entry: null, lastDry: [pos[0], pos[2]],
from: [pos[0], pos[2]]
};
}
// Advance ball by one fixed step DT; writes event flags into ev (reused by caller, zero alloc)
function step(b, wind, env, ev) {
ev.bounce = 0; ev.sand = 0; ev.water = 0; ev.trunk = 0; ev.leaves = 0; ev.lip = 0; ev.hole = 0;
if (b.done) return;
b.t += DT;
if (b.crownCD > 0) b.crownCD -= DT;
if (b.lipCD > 0) b.lipCD -= DT;
const K = env.K, pin = env.pin;
if (b.mode === 'air') {
const rvx = b.vx - wind[0], rvz = b.vz - wind[1], rvy = b.vy;
const spd = Math.hypot(rvx, rvy, rvz) || 1e-4, vh = Math.hypot(rvx, rvz) || 1e-4;
const drag = CD * spd;
const lift = CL * b.sb * vh;
// Right-hand perpendicular of heading in (+x east, +z south) is (-vz, vx)
const side = CS * b.ss * vh, rx = -rvz / vh, rz = rvx / vh;
b.vx += (-drag * rvx + side * rx) * DT;
b.vz += (-drag * rvz + side * rz) * DT;
b.vy += (-G - drag * rvy + lift) * DT;
b.sb *= (1 - 0.18 * DT);
b.ss *= (1 - 0.14 * DT);
b.x += b.vx * DT; b.y += b.vy * DT; b.z += b.vz * DT;
// Tree trunk & crown collisions
const trees = env.trees;
if (trees && b.t > 0.08) {
for (let i = 0; i < trees.length; i++) {
const tr = trees[i], dx = b.x - tr.x, dz = b.z - tr.z;
if (Math.abs(dx) > tr.r + 0.4 || Math.abs(dz) > tr.r + 0.4) continue;
const d2 = dx * dx + dz * dz;
if (b.y >= tr.y && b.y <= tr.y + tr.th && d2 < 0.062) {
const d = Math.sqrt(d2) || 0.01, nx = dx / d, nz = dz / d, dot = b.vx * nx + b.vz * nz;
if (dot < 0) {
b.vx = (b.vx - 2 * dot * nx) * 0.55;
b.vz = (b.vz - 2 * dot * nz) * 0.55;
b.vy *= 0.6;
b.x = tr.x + nx * 0.27; b.z = tr.z + nz * 0.27;
ev.trunk = 1;
}
} else if (b.crownCD <= 0) {
const cy = tr.y + tr.th + tr.r * 0.55, dy = b.y - cy, cr = tr.r * 0.92;
if (d2 + dy * dy < cr * cr) {
b.vx *= 0.46; b.vz *= 0.46; b.vy = Math.min(b.vy * 0.35, 0.5);
b.sb *= 0.2; b.ss *= 0.2; b.crownCD = 0.26;
ev.leaves = 1;
}
}
}
}
// Map bounds clamp
const N = env.N || 176;
if (b.x < 1 || b.x > N - 2 || b.z < 1 || b.z > N - 2) { b.vx *= -0.3; b.vz *= -0.3; b.x = Math.max(1, Math.min(N - 2, b.x)); b.z = Math.max(1, Math.min(N - 2, b.z)); }
// Ground impact check
const k = env.kindAt(b.x, b.z), lie = lieOf(k, K), sy = surfY(b.x, b.z, k, env);
if (b.y <= sy + 0.02) {
if (lie.water) {
b.y = sy; b.vx = b.vy = b.vz = 0; b.water = true; b.done = true; b.entry = [b.x, b.z]; ev.water = 1; return;
}
b.y = sy + 0.02; b.lastDry[0] = b.x; b.lastDry[1] = b.z;
const vyIn = -b.vy;
if (vyIn > 0.75 && b.bounces < 4 && lie.e > 0.05) {
b.bounces++;
b.vy = vyIn * lie.e;
const hKeep = k === K.GREEN ? Math.max(0.32, 0.78 - 0.36 * b.sb) : (k === K.SAND ? 0.22 : 0.68);
b.vx *= hKeep; b.vz *= hKeep; b.sb *= 0.45;
if (k !== K.GREEN && k !== K.SAND && LF.gn && LF.smooth) {   // (smooth ground, Gemini 2 Dec) a bounce on a slope kicks the ball a little downhill
const ci = Math.max(0, Math.min(LF.N - 1, b.x | 0)), cj = Math.max(0, Math.min(LF.N - 1, b.z | 0));
if (LF.smooth[LF.I(ci, cj)]) {
const n = LF.gn(b.x, b.z), kick = vyIn * (0.4 + 0.5 * lie.e);
b.vx += n[0] * kick; b.vz += n[2] * kick;
}
}
ev.bounce = Math.min(1, vyIn / 7);
if (k === K.SAND) ev.sand = 1;
} else {
b.vy = 0; b.mode = 'roll';
if (k === K.SAND) { b.vx *= 0.25; b.vz *= 0.25; ev.sand = 1; }
else if (k === K.GREEN) { b.vx *= (1 - 0.28 * b.sb); b.vz *= (1 - 0.28 * b.sb); }
ev.bounce = 0.25;
}
}
} else {
// Rolling mode
const k = env.kindAt(b.x, b.z), lie = lieOf(k, K);
if (lie.water) { b.vx = b.vy = b.vz = 0; b.water = true; b.done = true; b.entry = [b.x, b.z]; ev.water = 1; return; }
const y0 = surfY(b.x, b.z, k, env);
const ci0 = Math.max(0, Math.min(LF.N - 1, b.x | 0)), cj0 = Math.max(0, Math.min(LF.N - 1, b.z | 0)), c0 = LF.I(ci0, cj0);
let ax = 0, az = 0;
if (k === K.GREEN) {
const g = greenGrad(b.x, b.z, env.hole);
ax -= G_PUTT * g[0]; az -= G_PUTT * g[1];
} else if ((k === K.TURF || k === (K.PRAIRIE != null ? K.PRAIRIE : 17)) && LF.gn && LF.smooth && LF.smooth[c0]) {   // (smooth ground) fairways and tallgrass pull the ball downhill
const n = LF.gn(b.x, b.z), gPull = k === K.TURF ? 5.5 : 4.0;
ax += gPull * n[0]; az += gPull * n[2];
}
const sp = Math.hypot(b.vx, b.vz);
if (sp > 1e-4) {
const dec = Math.min(sp / DT, lie.mu);
ax -= (b.vx / sp) * dec; az -= (b.vz / sp) * dec;
}
b.vx += ax * DT; b.vz += az * DT;
const nx = b.x + b.vx * DT, nz = b.z + b.vz * DT;
const kn = env.kindAt(nx, nz), yn = surfY(nx, nz, kn, env);
const cin = Math.max(0, Math.min(LF.N - 1, nx | 0)), cjn = Math.max(0, Math.min(LF.N - 1, nz | 0)), cn = LF.I(cin, cjn);
const stepLim = (LF.smooth && LF.smooth[c0] && LF.smooth[cn]) ? Math.max(0.38, Math.hypot(nx - b.x, nz - b.z) * 1.8 + 0.22) : 0.38;   // a riser only where the ground really steps
// Handle voxel terrace steps cleanly
if (yn > y0 + stepLim && kn !== K.BOG && kn !== K.WATER) {
// Bounced off an upward terrace riser (round 4: a 1-unit step damps softer, a cliff still kicks back)
const damp = yn > y0 + 1.25 ? -0.32 : -0.16;
b.vx *= damp; b.vz *= damp; ev.bounce = 0.2;
} else if (yn < y0 - stepLim && kn !== K.BOG && kn !== K.WATER) {
// Rolled off a downward terrace step -> brief drop in air
b.x = nx; b.z = nz; b.y = y0 + 0.02; b.vy = -0.2; b.mode = 'air';
} else {
b.x = nx; b.z = nz; b.y = yn + 0.02;
if (!lieOf(kn, K).water) { b.lastDry[0] = b.x; b.lastDry[1] = b.z; }
}
// Cup capture & lip-out check (2 Dec: a forgiving cup, 0.22 at under 2.8)
if (pin) {
const dc = Math.hypot(b.x - pin[0], b.z - pin[1]), sp2 = Math.hypot(b.vx, b.vz);
if (dc < 0.22 && sp2 < 2.8) {
b.x = pin[0]; b.z = pin[1]; b.vx = b.vz = 0; b.holed = true; b.done = true; ev.hole = 1; return;
} else if (dc < 0.25 && sp2 >= 2.8 && sp2 < 3.6 && b.lipCD <= 0) {
const rx = (b.x - pin[0]) / (dc || 0.01), rz = (b.z - pin[1]) / (dc || 0.01);
b.vx = (b.vx * 0.55 - rz * 0.65); b.vz = (b.vz * 0.55 + rx * 0.65);
b.lipCD = 0.35; ev.lip = 1;
}
}
if (Math.hypot(b.vx, b.vz) < 0.045 && (k !== K.GREEN || Math.hypot(ax, az) < 0.25)) {
b.vx = b.vz = 0; b.done = true;
}
}
if (b.t > 12) { b.vx = b.vy = b.vz = 0; b.done = true; }
}
// Find dry drop point stepping back from water entry toward stroke origin
function waterDrop(entry, from, env) {
const dx = from[0] - entry[0], dz = from[1] - entry[1], d = Math.hypot(dx, dz) || 1;
const ux = dx / d, uz = dz / d;
for (let s = 0.6; s < d; s += 0.5) {
const px = entry[0] + ux * s, pz = entry[1] + uz * s;
if (!lieOf(env.kindAt(px, pz), env.K).water) {
// Step one more unit back if still dry, so player isn't standing in the edge
const qx = px + ux * 0.9, qz = pz + uz * 0.9;
return !lieOf(env.kindAt(qx, qz), env.K).water ? [qx, qz] : [px, pz];
}
}
return [from[0], from[1]];
}
// Partial bending putt preview (writes up to maxPts [x,y,z] into out, covering ~45% of roll)
function puttPreview(pos, yaw, power, env, out, maxPts) {
const k = env.kindAt(pos[0], pos[2]);
const sim = launch(pos, yaw, 3, power, 0, 0, k, false, env.K);
const ev = { bounce: 0, sand: 0, water: 0, trunk: 0, leaves: 0, lip: 0, hole: 0 };
const noPinEnv = { gy: env.gy, kindAt: env.kindAt, trees: null, hole: env.hole, pin: null, K: env.K, N: env.N };
const total = Math.max(12, Math.floor((0.45 + 1.55 * power) * 60 * 0.45));
const stride = Math.max(2, Math.floor(total / maxPts));
let n = 0;
for (let i = 1; i <= total && !sim.done && n < maxPts; i++) {
step(sim, [0, 0], noPinEnv, ev);
if (i % stride === 0) { out[n][0] = sim.x; out[n][1] = sim.y + 0.04; out[n][2] = sim.z; n++; }
}
return n;
}
// (2 Dec) the first ~70% of the first flight, for the dotted arc while pulling back; pre-allocated, no garbage
const _fpEv = { bounce: 0, sand: 0, water: 0, trunk: 0, leaves: 0, lip: 0, hole: 0 };
const _fpEnv = { gy: null, kindAt: null, trees: null, hole: null, pin: null, K: null, N: 176 };
const _fpB = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, sb: 0, ss: 0, mode: 'air', club: 0, quality: 'sweet', done: false, holed: false, water: false, t: 0, bounces: 0, crownCD: 0, lipCD: 0, entry: null, lastDry: [0, 0], from: [0, 0] };
const _fpX = new Float32Array(120), _fpY = new Float32Array(120), _fpZ = new Float32Array(120);
function flightPreview(pos, yaw, clubId, power, dx, holdT, kLie, isTee, wind, env, out, maxPts) {
const c = CLUBS[clubId], lie = lieOf(kLie, env.K);
const p = Math.max(0.10, Math.min(1, power));
const dtT = holdT - sweetTime(p);
let pMul = 1, lMul = 1, sbMul = lie.sbMul;
if (dtT < -0.16) { const e = Math.min(1, (-dtT - 0.16) / 0.25); pMul = 1 - 0.10 * e; lMul = 1 - 0.32 * e; sbMul *= (1 - 0.65 * e); }
else if (dtT > 0.16) { const e = Math.min(1, (dtT - 0.16) / 0.35); pMul = 1 - 0.26 * e; lMul = 1 - 0.12 * e; }
const dead = 0.025, adx = Math.abs(dx);
const bend = adx > dead ? (dx > 0 ? 1 : -1) * Math.min(1, (adx - dead) / 0.15) : 0;
const spd = c.vMax * (0.28 + 0.72 * p) * (isTee ? 1.0 : lie.pwr) * pMul;
const deg = Math.max(8, (c.deg + (isTee ? 0 : lie.loftAdd)) * lMul);
const rad = deg * Math.PI / 180, th = yaw + bend * 0.06, vh = Math.cos(rad) * spd;
_fpB.x = pos[0]; _fpB.y = pos[1] + 0.04; _fpB.z = pos[2];
_fpB.vx = Math.cos(th) * vh; _fpB.vy = Math.sin(rad) * spd; _fpB.vz = Math.sin(th) * vh;
_fpB.sb = c.sb * p * sbMul; _fpB.ss = bend * c.ss;
_fpB.mode = 'air'; _fpB.club = clubId; _fpB.done = false; _fpB.holed = false;
_fpB.water = false; _fpB.t = 0; _fpB.bounces = 0; _fpB.crownCD = 0; _fpB.lipCD = 0;
_fpB.lastDry[0] = pos[0]; _fpB.lastDry[1] = pos[2];
_fpEnv.gy = env.gy; _fpEnv.kindAt = env.kindAt; _fpEnv.trees = null;
_fpEnv.hole = env.hole; _fpEnv.pin = null; _fpEnv.K = env.K; _fpEnv.N = env.N || 176;
let tot = 0;
for (let i = 0; i < 120; i++) {
step(_fpB, wind, _fpEnv, _fpEv);
if (_fpB.mode !== 'air' || _fpB.bounces > 0 || _fpB.done) break;
_fpX[tot] = _fpB.x; _fpY[tot] = _fpB.y; _fpZ[tot] = _fpB.z;
tot++;
}
const endI = Math.max(1, Math.floor(tot * 0.70));
const n = Math.min(maxPts, endI);
for (let k = 0; k < n; k++) {
const ix = Math.min(endI - 1, Math.floor(((k + 1) / n) * endI));
out[k][0] = _fpX[ix]; out[k][1] = _fpY[ix]; out[k][2] = _fpZ[ix];
}
return tot ? n : 0;
}
return { CLUBS, BOG_Y, DT, lieOf, windVec, greenDz, greenGrad, surfY, autoClub, allowedClub, sweetTime, launch, step, waterDrop, puttPreview, flightPreview };
return { CLUBS, BOG_Y, DT, lieOf, windVec, greenDz, greenGrad, surfY, autoClub, allowedClub, sweetTime, launch, step, waterDrop, puttPreview };
})();


// ---------- B2: LF.golfUI (minimal translucent phone/desktop overlay; self-hides if golf() stops)
LF.golfUI = (() => {
let root = null, lastTick = 0, raf = 0, cb = {};
const pad = { down: false, id: -1, x0: 0, y0: 0, dx: 0, dy: 0, t0: 0, t: 0, rel: null };
let scoutHeld = false, clubEls = [], ringEl = null, dotEl = null, pickerEl = null, gridEl = null;
let full = y0px => 0.30;

function mount() {
if (root) return;
const st = document.createElement('style');
st.textContent = `
#gUI{position:fixed;inset:0;pointer-events:none;z-index:20;display:none;font-family:serif;user-select:none;-webkit-user-select:none}
#gUI .btn{pointer-events:auto;background:rgba(16,24,18,.62);color:#eef2e6;border:1px solid rgba(255,255,255,.26);border-radius:18px;padding:6px 11px;font-size:14px;backdrop-filter:blur(4px);cursor:pointer}
#gUI .btn.on{background:rgba(232,188,78,.88);color:#181a14;border-color:#fff5c2;font-weight:700}
#gUI .btn.dis{opacity:.32;pointer-events:none}
#gClubs{position:absolute;left:12px;bottom:20px;display:flex;flex-direction:column;gap:7px}
#gPad{pointer-events:auto;position:absolute;left:50%;bottom:calc(clamp(96px,30vmin,132px) - 22px);transform:translateX(-50%);width:74px;height:74px;border-radius:50%;background:radial-gradient(circle at 38% 35%,#fff,#d8dcd4 68%,#9ea59a);box-shadow:0 4px 14px rgba(0,0,0,.45),inset 0 0 0 2px rgba(255,255,255,.6);touch-action:none}
#gRing{position:absolute;inset:-10px;border-radius:50%;border:3px solid rgba(255,255,255,.35);transform:scale(.85);opacity:0;transition:border-color .06s}
#gDot{position:absolute;left:50%;top:50%;width:10px;height:10px;margin:-5px 0 0 -5px;border-radius:50%;background:#f2b632;opacity:0}
#gScout{position:absolute;right:14px;bottom:28px;width:44px;height:44px;border-radius:50%;display:grid;place-items:center;padding:0;font-size:15px}
#gPickBtn{position:absolute;right:12px;top:52px}
#gPick{pointer-events:auto;position:absolute;right:12px;top:92px;background:rgba(14,20,16,.84);border:1px solid rgba(255,255,255,.24);border-radius:12px;padding:10px;display:none;flex-direction:column;gap:6px;width:168px}
#gGrid{display:grid;grid-template-columns:repeat(3,1fr);gap:5px}
#gGrid .btn{padding:6px 0;text-align:center;border-radius:8px;font-size:13px}`;
document.head.appendChild(st);
root = document.createElement('div');
root.id = 'gUI';
root.innerHTML = `<div id="gClubs"></div><div id="gPad"><div id="gRing"></div><div id="gDot"></div></div><button id="gScout" class="btn">眺</button><button id="gPickBtn" class="btn">选穴</button><div id="gPick"><button id="gClose3" class="btn">收官三穴 (77击)</button><div id="gGrid"></div></div>`;
document.body.appendChild(root);

const clubsBox = root.querySelector('#gClubs');
clubEls = GOLF_PHYS.CLUBS.map(c => {
const b = document.createElement('button'); b.className = 'btn'; b.textContent = c.nm;
b.addEventListener('pointerdown', e => { e.stopPropagation(); cb.club && cb.club(c.id); });
clubsBox.appendChild(b); return b;
});
const padEl = root.querySelector('#gPad');
ringEl = root.querySelector('#gRing'); dotEl = root.querySelector('#gDot');
const shortSide = () => Math.min(window.innerWidth || 390, window.innerHeight || 760);
// (fix, 4 Dec) the pull that gives full power, as a fraction of the short side: 96–132 px, and never more than the room below the press point.
// Before, full power took 0.32 of the short side (125 px on a phone, 256 px in a desktop window) while the pad sat 57 px above the bottom edge,
// so a pull on the pad stopped at 45% power on a phone and 22% on a desktop: the wood went 12 and 9 of its 21.
full = y0px => { const s = shortSide(), room = (window.innerHeight || 760) - y0px - 10; return Math.max(44, Math.min(Math.max(96, Math.min(132, 0.30 * s)), room)) / s; };
padEl.addEventListener('pointerdown', e => {
e.stopPropagation(); e.preventDefault(); padEl.setPointerCapture(e.pointerId);
pad.down = true; pad.id = e.pointerId; pad.x0 = e.clientX; pad.y0 = e.clientY;
pad.dx = 0; pad.dy = 0; pad.t0 = performance.now() * 0.001; pad.t = 0; pad.rel = null;
});
padEl.addEventListener('pointermove', e => {
if (!pad.down || e.pointerId !== pad.id) return;
e.stopPropagation(); const s = shortSide();
pad.dx = (e.clientX - pad.x0) / s; pad.dy = (e.clientY - pad.y0) / s;
pad.t = performance.now() * 0.001 - pad.t0;
});
const endPad = e => {
if (!pad.down || e.pointerId !== pad.id) return;
e.stopPropagation(); pad.down = false; pad.t = performance.now() * 0.001 - pad.t0;
pad.rel = { dx: pad.dx, dy: pad.dy, t: pad.t };
};
padEl.addEventListener('pointerup', endPad); padEl.addEventListener('pointercancel', endPad);

const sc = root.querySelector('#gScout');
sc.addEventListener('pointerdown', e => { e.stopPropagation(); scoutHeld = true; sc.classList.add('on'); });
const scUp = e => { e.stopPropagation(); scoutHeld = false; sc.classList.remove('on'); };
sc.addEventListener('pointerup', scUp); sc.addEventListener('pointercancel', scUp); sc.addEventListener('pointerleave', scUp);

pickerEl = root.querySelector('#gPick'); gridEl = root.querySelector('#gGrid');
root.querySelector('#gPickBtn').addEventListener('pointerdown', e => {
e.stopPropagation(); pickerEl.style.display = pickerEl.style.display === 'flex' ? 'none' : 'flex';
});
root.querySelector('#gClose3').addEventListener('pointerdown', e => {
e.stopPropagation(); pickerEl.style.display = 'none'; cb.mode3 && cb.mode3();
});
}
function setHoles(holes) {
mount(); gridEl.innerHTML = '';
holes.forEach((h, idx) => {
const b = document.createElement('button'); b.className = 'btn'; b.textContent = (h.n || idx + 1) + '穴';
b.addEventListener('pointerdown', e => { e.stopPropagation(); pickerEl.style.display = 'none'; cb.pick && cb.pick(idx); });
gridEl.appendChild(b);
});
}
function watch() {
if (!root || root.style.display === 'none') { raf = 0; return; }
if (performance.now() - lastTick > 260) { hide(); raf = 0; return; }
raf = requestAnimationFrame(watch);
}
function sync(state) {
mount(); lastTick = performance.now();
root.style.display = state.visible ? 'block' : 'none';
if (!raf && state.visible) raf = requestAnimationFrame(watch);
clubEls.forEach((el, i) => {
el.classList.toggle('on', i === state.club);
el.classList.toggle('dis', !state.allowed[i]);
});
// Tempo ring & lateral dot visual feedback during pullback
if (state.pulling) {
const sc = 0.85 + 0.55 * state.pw;
ringEl.style.opacity = '1'; ringEl.style.transform = `scale(${sc.toFixed(2)})`;
ringEl.style.borderColor = state.sweet ? '#ffd95e' : (state.late ? '#e26a4b' : 'rgba(255,255,255,.55)');
dotEl.style.opacity = '1';
dotEl.style.transform = `translate(${(Math.max(-1, Math.min(1, state.dx * 7)) * 22).toFixed(1)}px,${(state.pw * 18).toFixed(1)}px)`;
} else { ringEl.style.opacity = '0'; dotEl.style.opacity = '0'; }
}
function consumeRel() { const r = pad.rel; pad.rel = null; return r; }
function hide() { if (root) { root.style.display = 'none'; pickerEl.style.display = 'none'; } scoutHeld = false; pad.down = false; pad.rel = null; }
function bind(handlers) { cb = handlers || {}; }
return { bind, setHoles, sync, hide, pad, consumeRel, full: y0px => full(y0px), get scout() { return scoutHeld; } };
})();


// ---------- B3: function golf() — state machine, input, physics loop, camera & unseen-hand finale
function golf() {
const P = GOLF_PHYS, N = LF.N || 176, dt = Math.min(A.dt || 0.016, 0.05), t = A.t, st = A.st;
const kindAt = (x, z) => kind[I(cl(Math.floor(x), 0, N - 1), cl(Math.floor(z), 0, N - 1))];
// Fallback 3-hole set if LF.holes has not yet been populated by core.js
const HOLES = (LF.holes && LF.holes.length) ? LF.holes : [
{ n: 16, par: 5, tee: [11, 38], green: [34, 54], pins: [[34, 54]], slope: [0.018, -0.012, 0.005], len: 33 },
{ n: 17, par: 3, tee: [46, 48], green: [34, 42], pins: [[34, 42]], slope: [-0.020, 0.015, -0.006], len: 13 },
{ n: 18, par: 4, tee: [47, 45], green: [62, 26], pins: [[62, 26]], slope: [0.022, 0.014, -0.004], len: 24 }
];
const start3Idx = Math.max(0, HOLES.length - 3);
const env = { gy, kindAt, trees: LF.trees, hole: null, pin: null, K, N };
const ev = { bounce: 0, sand: 0, water: 0, trunk: 0, leaves: 0, lip: 0, hole: 0 };

function loadHole(g, idx, resetCard, freePlay) {
g.hi = cl(idx, 0, HOLES.length - 1);
const h = HOLES[g.hi];
g.pin = (h.pins && h.pins.length) ? h.pins[Math.floor(hash2(g.hi, 41) * h.pins.length)] : h.green;
g.free = !!freePlay;
if (resetCard) { g.total = freePlay ? 0 : 77; g.scores = []; g.holedCount = 0; }
g.holeStr = 0; g.isTee = true;
const ty = gy(h.tee[0], h.tee[1]);
g.b = [h.tee[0], ty + 0.06, h.tee[1]];
g.yaw0 = Math.atan2(g.pin[1] - h.tee[1], g.pin[0] - h.tee[0]);
g.aim = 0; g.aim0 = 0; g.aimDrag = false; g.pw = 0; g.dx = 0; g.holdT = 0;
g.club = P.autoClub(Math.hypot(g.pin[0] - g.b[0], g.pin[1] - g.b[2]), K.TURF, true, K);
g.phys = null; g.trails = 0; g.fxT = -9; g.fxType = ''; g.fxPos = [0, 0, 0];
g.monT = -1; g.demoShot = 0; g.penBeat = 0;
const d0 = [Math.cos(g.yaw0), Math.sin(g.yaw0)], rt = [-d0[1], d0[0]];
const py = gy(g.pin[0], g.pin[1]) + P.greenDz(g.pin[0], g.pin[1], h);
// (2 Dec) the green peek: start above the green looking at the pin, glide back to the ball (state 7)
g.peekFrom = [g.pin[0] - d0[0] * 4.4, py + 4.4, g.pin[1] - d0[1] * 4.4];
g.peekTo = [g.b[0] - d0[0] * 1.7 + rt[0] * 0.28, g.b[1] + 1.05, g.b[2] - d0[1] * 1.7 + rt[1] * 0.28];
g.peekLk0 = [g.pin[0], py + 0.35, g.pin[1]];
g.peekLk1 = [g.b[0] + d0[0] * 7, g.b[1] + 0.35, g.b[2] + d0[1] * 7];
g.cam = g.peekFrom.slice();
g.lk = g.peekLk0.slice();
updateHud(g); go(7);
}
function updateHud(g) {
const h = HOLES[g.hi], num = h.n || (g.hi + 1);
A.hud = g.free
? `第${cn(num)}穴 ${cn(h.par)}杆 第${cn(g.holeStr + 1)}击`
: `第${cn(num)}穴 ${cn(h.par)}杆 已${cn(g.total)}击`;
}
if (first('i')) {
A.look = false; A.hint = '拖白球下拉挥杆，划屏瞄准';
const g = A.g = {
engaged: false, demo: false, hi: start3Idx, total: 77, holeStr: 0, free: false, scores: [], holedCount: 0,
b: [0, 0, 0], pin: [0, 0], yaw0: 0, aim: 0, aim0: 0, aimDrag: false, pw: 0, dx: 0, holdT: 0,
club: 0, isTee: true, phys: null, cam: [0, 0, 0], lk: [0, 0, 0], walkFrom: [0, 0, 0], walkTo: [0, 0, 0],
peekFrom: [0, 0, 0], peekTo: [0, 0, 0], peekLk0: [0, 0, 0], peekLk1: [0, 0, 0],
trail: Array.from({ length: 10 }, () => [0, 0, 0]), trailN: 0,
prevPts: Array.from({ length: 10 }, () => [0, 0, 0]), prevN: 0,
fxT: -9, fxType: '', fxPos: [0, 0, 0], monT: -1, demoShot: 0, simAcc: 0, penBeat: 0
};
LF.golfUI.setHoles(HOLES);
LF.golfUI.bind({
club: cid => {
g.engaged = true; g.demo = false;
const k = kindAt(g.b[0], g.b[2]);
if (A.s === 0 && P.allowedClub(cid, k, g.isTee, K)) g.club = cid;
},
pick: idx => { g.engaged = true; g.demo = false; loadHole(g, idx, true, true); A.hint = '选穴试打'; },
mode3: () => { g.engaged = true; g.demo = false; loadHole(g, start3Idx, true, false); A.hint = '收官三穴，七十七击起'; }
});
loadHole(g, start3Idx, true, false);
}

const g = A.g, h = HOLES[g.hi];
env.hole = h; env.pin = g.pin;
const wind = P.windVec(E.wind, E.T);
const kNow = kindAt(g.b[0], g.b[2]);
const distPin = Math.hypot(g.pin[0] - g.b[0], g.pin[1] - g.b[2]);
const yaw = g.yaw0 + g.aim, d0 = [Math.cos(yaw), Math.sin(yaw)], rt = [-d0[1], d0[0]];
let swingPose = 0; // 0..1 backswing visual

// Unseen hand trigger: untouched viewer gets a 40s 18th-hole vignette after 5.5s
const padRel = LF.golfUI.consumeRel();
const userInput = LF.golfUI.pad.down || !!padRel || GS.down || !!REL || !!TAP;
if (userInput && !g.engaged) {
g.engaged = true;
if (g.demo) { g.demo = false; loadHole(g, start3Idx, true, false); A.hint = '拖白球下拉挥杆'; }
}
if (!g.engaged && !g.demo && A.s === 0 && st > 5.5) {
g.demo = true; A.hint = '';
loadHole(g, HOLES.length - 1, false, false);
g.total = 86; updateHud(g);
}

// ---- STATE 0: ADDRESS (aim, scout, pullback) ----
let pulling = false, isSweet = false, isLate = false;
if (A.s === 0) {
// (round 4, Gemini) the unseen hand: seeded, wind-aware, never under ninety
if (g.demo) {
// Seeded, wind-aware 18th-hole choreography guaranteed to finish >= 90
const useWp = g.demoShot === 0 && h.wp && Math.hypot(g.b[0] - h.wp[0], g.b[2] - h.wp[1]) > 5;
const tgt = useWp ? h.wp : g.pin;
const dxT = tgt[0] - g.b[0] - (g.club < 3 ? wind[0] * 0.75 : 0);
const dzT = tgt[1] - g.b[2] - (g.club < 3 ? wind[1] * 0.75 : 0);
const dTgt = Math.hypot(dxT, dzT);
let wantAim = Math.atan2(dzT, dxT) - g.yaw0;
while (wantAim > Math.PI) wantAim -= 6.283185;
while (wantAim < -Math.PI) wantAim += 6.283185;

let targetP, demoDx = 0;
if (g.club === 3) {
const gr = P.greenGrad((g.b[0] + g.pin[0]) * 0.5, (g.b[2] + g.pin[1]) * 0.5, h);
const ax = g.pin[0] - g.b[0] + gr[0] * dTgt * 1.25;
const az = g.pin[1] - g.b[2] + gr[1] * dTgt * 1.25;
wantAim = Math.atan2(az, ax) - g.yaw0;
while (wantAim > Math.PI) wantAim -= 6.283185;
while (wantAim < -Math.PI) wantAim += 6.283185;
// If holing this putt would finish under 90 (total+1 <= 89), shade aim for a heartbreak lip-out
const wouldBreak90 = (g.total + 1) < 90;
if (wouldBreak90) wantAim += (dTgt < 1.5 ? 0.14 : 0.065);
const vNeed = Math.sqrt(Math.max(0.08, 2 * 1.15 * Math.max(0.2, Math.hypot(ax, az))));
targetP = cl(Math.pow(Math.max(0.06, (vNeed - 0.55) / 3.65), 1 / 1.15), 0.16, 0.94);
if (wouldBreak90 && dTgt > 1.2) targetP = cl(targetP * 0.92, 0.16, 0.88);
} else {
const lieMul = g.isTee ? 1.0 : P.lieOf(kNow, K).pwr;
const maxC = g.club === 0 ? 20.5 : (g.club === 1 ? 14.5 : 8.8);
const dNeed = dTgt / Math.max(0.5, lieMul);
targetP = cl(((dNeed / maxC) - 0.28) / 0.72, 0.30, 0.92);
// Gentle seeded fade off the 18th tee & conservative miss-side on approach so it won't dunk for 88
demoDx = g.demoShot === 0 ? 0.04 : ((g.total + 1 < 90) ? 0.035 : 0);
if (g.demoShot === 1 && (g.total + 1) < 90) wantAim += 0.04;
}

g.aim += (cl(wantAim, -0.78, 0.78) - g.aim) * Math.min(1, dt * 5);
if (st > 0.95) {
const u = cl((st - 0.95) / 0.82, 0, 1);
g.pw = targetP * ease(u); g.dx = demoDx; g.holdT = P.sweetTime(g.pw);
swingPose = g.pw;
if (u >= 1) { g.demoShot++; go(1); sfx('swish', g.club === 3 ? 0.35 : 0.8); }
}
} else {
const pyN = GS.py0 > 1.5 ? GS.py0 / (window.innerHeight || 760) : GS.py0;
const onPad = LF.golfUI.pad.down;
const lowCanvas = !onPad && GS.down && pyN > 0.58;
const fullN = LF.golfUI.full((onPad || padRel) ? LF.golfUI.pad.y0 : pyN * (window.innerHeight || 760));   // (fix, 4 Dec) a full pull always fits on the screen
if (onPad || lowCanvas) {
pulling = true; g.aimDrag = false;
const dy = onPad ? LF.golfUI.pad.dy : GS.dy, dx = onPad ? LF.golfUI.pad.dx : GS.dx;
g.holdT = onPad ? LF.golfUI.pad.t : GS.t;
const wantP = cl(dy / fullN, 0, 1);
g.pw += (wantP - g.pw) * Math.min(1, dt * 16);
g.dx += (cl(dx, -0.22, 0.22) - g.dx) * Math.min(1, dt * 16);
const dtT = g.holdT - P.sweetTime(g.pw);
isSweet = g.club === 3 || Math.abs(dtT) <= 0.16;
isLate = g.club < 3 && dtT > 0.16;
} else if (GS.down && pyN <= 0.58) {
// Upper screen: horizontal drag aims, upward drag scouts
if (!g.aimDrag) { g.aimDrag = true; g.aim0 = g.aim; }
g.aim = cl(g.aim0 - GS.dx * 1.15, -0.78, 0.78);
g.pw *= Math.exp(-dt * 8);
} else {
g.aimDrag = false; g.pw *= Math.exp(-dt * 8);
}
swingPose = g.pw;
const rel = padRel || (REL && pyN > 0.58 ? { dx: REL.dx, dy: REL.dy, t: g.holdT } : null);
if (rel && rel.dy > 0.045) {
g.pw = cl(rel.dy / fullN, 0.12, 1); g.dx = cl(rel.dx, -0.22, 0.22); g.holdT = rel.t || g.holdT;
A.hint = ''; go(1); sfx('swish', g.club === 3 ? 0.35 : 0.8);
}
}
// (2 Dec) while pulling back: the putt's curve on the green, or the first ~70% of the flight
if ((pulling || g.demo) && g.pw > 0.05) {
g.prevN = g.club === 3
? P.puttPreview(g.b, yaw, g.pw, env, g.prevPts, 6)
: P.flightPreview(g.b, yaw, g.club, g.pw, g.dx, g.holdT, kNow, g.isTee, wind, env, g.prevPts, 10);
} else {
g.prevN = 0;
}
}

// ---- STATE 1: DOWNSWING & STRIKE ----
else if (A.s === 1) {
const dur = g.club === 3 ? 0.11 : 0.14;
swingPose = g.pw * (1 - cl(st / dur, 0, 1));
if (st >= dur) {
g.phys = P.launch(g.b, yaw, g.club, g.pw, g.dx, g.holdT, kNow, g.isTee, K);
g.total++; g.holeStr++; g.isTee = false; g.trailN = 0; g.simAcc = 0;
if (g.hi === HOLES.length - 1 && g.holeStr === 1) g.monT = t; // flush monarchs on 18th tee
updateHud(g);
if (g.club === 3) sfx('tick', 0.85);
else if (g.phys.quality === 'thin') sfx('thin', 0.85);
else if (g.phys.quality === 'fat') { sfx('fat', 0.9); A.shk = 0.06; }
else { sfx('tock', 0.9); A.shk = g.club === 0 ? 0.05 : 0.03; }
if (kNow === K.SAND) { sfx('puff', 0.85); g.fxT = t; g.fxType = 'sand'; g.fxPos = g.b.slice(); }
else if (kNow === K.REED || kNow === (K.PRAIRIE || 17)) { sfx('rustle', 0.7); g.fxT = t; g.fxType = 'reed'; g.fxPos = g.b.slice(); }
else if (g.club < 3) { g.fxT = t; g.fxType = 'divot'; g.fxPos = g.b.slice(); }
go(2);
}
}

// ---- STATE 2: BALL FLIGHT & ROLL (fixed 60 Hz integration) ----
else if (A.s === 2) {
g.simAcc += dt;
while (g.simAcc >= P.DT && !g.phys.done) {
g.simAcc -= P.DT;
P.step(g.phys, wind, env, ev);
if (ev.bounce > 0.15) sfx('thud', cl(ev.bounce * 0.75, 0.2, 0.8));
if (ev.sand) { sfx('puff', 0.7); g.fxT = t; g.fxType = 'sand'; g.fxPos = [g.phys.x, g.phys.y, g.phys.z]; }
if (ev.trunk) { sfx('wood', 0.85); A.shk = 0.04; }
if (ev.leaves) { sfx('rustle', 0.75); g.fxT = t; g.fxType = 'leaf'; g.fxPos = [g.phys.x, g.phys.y, g.phys.z]; }
if (ev.lip) sfx('tick', 0.75);
if (ev.water) {
sfx('plop', 0.9); sfx('splash', 0.9);
if (LF.gameKit) LF.gameKit.miss('splash');
g.fxT = t; g.fxType = 'water'; g.fxPos = [g.phys.x, g.phys.y, g.phys.z];
}
if (ev.hole) {
sfx('plop', 0.85);
if (LF.gameKit) LF.gameKit.hit(1.2, 'ting'); else sfx('ting', 0.9);
}
}
g.b[0] = g.phys.x; g.b[1] = g.phys.y; g.b[2] = g.phys.z;
// Record short white flight trail
if (g.phys.mode === 'air' && Math.floor(g.phys.t * 22) > g.trailN && g.trailN < 10) {
g.trail[g.trailN][0] = g.b[0]; g.trail[g.trailN][1] = g.b[1]; g.trail[g.trailN][2] = g.b[2]; g.trailN++;
}
if (g.phys.done) {
if (g.phys.holed) {
if (g.demo && g.total < 90) g.total = 90; // idle viewer never contradicts the poem
g.scores.push(g.holeStr);
g.holedCount = (g.holedCount || 0) + 1;
const relPar = g.holeStr - h.par;
const tag = relPar <= -2 ? '老鹰！' : relPar === -1 ? '小鸟！' : relPar === 0 ? '标准杆。' : relPar === 1 ? '柏忌。' : `＋${relPar}。`;
A.hud = g.free ? `${cn(g.holeStr)}击 ${tag}` : `第${cn(h.n || g.hi + 1)}穴${cn(g.holeStr)}击 共${cn(g.total)}击`;
go(5);
} else if (g.phys.water) {
g.total++; g.holeStr++; g.penBeat = 1;
A.hud = `落水罚一杆 已${cn(g.total)}击`;
go(3);
} else {
g.penBeat = 0; go(3);
}
}
}

// ---- STATE 3: SETTLE / WATER DROP ----
else if (A.s === 3) {
if (st > (g.penBeat ? 1.45 : 0.65)) {
if (g.penBeat) {
const dp = P.waterDrop(g.phys.entry || [g.b[0], g.b[2]], g.phys.from, env);
g.b = [dp[0], gy(dp[0], dp[1]) + 0.04, dp[1]];
g.penBeat = 0;
}
// 9-stroke mercy cap per hole
if (g.holeStr >= 9) { g.scores.push(g.holeStr); A.hud = `九击封顶 共${cn(g.total)}击`; go(5); }
else {
const nk = kindAt(g.b[0], g.b[2]), nd = Math.hypot(g.pin[0] - g.b[0], g.pin[1] - g.b[2]);
g.yaw0 = Math.atan2(g.pin[1] - g.b[2], g.pin[0] - g.b[0]); g.aim = 0; g.pw = 0; g.dx = 0;
g.club = P.autoClub(nd, nk, false, K);
const d1 = [Math.cos(g.yaw0), Math.sin(g.yaw0)], r1 = [-d1[1], d1[0]];
const back = g.club === 3 ? 1.3 : 1.7, up = g.club === 3 ? 0.74 : 1.05;
g.walkFrom = g.cam.slice();
g.walkTo = [g.b[0] - d1[0] * back + r1[0] * 0.28, g.b[1] + up, g.b[2] - d1[1] * back + r1[1] * 0.28];
g.walkDist = Math.hypot(g.walkTo[0] - g.walkFrom[0], g.walkTo[2] - g.walkFrom[2]);
updateHud(g); go(4);
}
}
}

// ---- STATE 4: SMOOTH WALK GLIDE TO BALL ----
else if (A.s === 4) {
const wDur = g.walkDist < 6 ? 0.95 : 1.35, u = cl(st / wDur, 0, 1), w = ease(u);
const lift = g.walkDist >= 6 ? Math.sin(u * Math.PI) * 2.1 : Math.sin(u * Math.PI) * 0.2;
g.cam[0] = lerp(g.walkFrom[0], g.walkTo[0], w);
g.cam[1] = lerp(g.walkFrom[1], g.walkTo[1], w) + lift;
g.cam[2] = lerp(g.walkFrom[2], g.walkTo[2], w);
if (u >= 1) go(0);
}

// ---- STATE 5: HOLE-OUT BEAT ----
else if (A.s === 5) {
if (st > 2.3) {
if (g.free) { loadHole(g, (g.hi + 1) % HOLES.length, true, true); }
else if (g.hi < HOLES.length - 1) { loadHole(g, g.hi + 1, false, false); }
else {
// Closing 18th finished! Short sub-90 beat if under 90, then the poem's line
if (g.total < 90) { A.hud = `${cn(g.total)}击——竟减于九十！`; sfx('ting', 1); }
else { A.hud = `${cn(g.total)}击。`; }
go(6);
}
}
}

// ---- STATE 6: ROUND FINALE & POEM VERSE ----
else if (A.s === 6) {
if (st > 2.0 && first('poem')) {
const line = '独行十八穴，犹未能减于九十击焉。';
A.hud = line; A.look = true; end(7);   // (integration) the camera's slow lift keeps its seven seconds; the card shows over it
if (LF.gameKit) LF.gameKit.result({ key: 'm6', score: g.free ? g.total : g.total - 77, unit: '杆', better: 'low', ok: (g.holedCount || 0) >= 3, line: line });
}
}

// ---- STATE 7: GREEN PEEK (2 Dec: 1.2 s from above the green back to the ball; a touch skips it) ----
else if (A.s === 7) {
const u = cl(st / 1.2, 0, 1), w = ease(u), lift = Math.sin(u * Math.PI) * 1.4;
for (let i = 0; i < 3; i++) {
g.cam[i] = lerp(g.peekFrom[i], g.peekTo[i], w) + (i === 1 ? lift : 0);
g.lk[i] = lerp(g.peekLk0[i], g.peekLk1[i], w);
}
if (u >= 1 || (st > 0.14 && userInput)) go(0);
}

// ---- CAMERA CHOREOGRAPHY ----
const scout = A.s === 0 && !g.demo && (LF.golfUI.scout || (g.aimDrag && GS.dy < -0.05));
if (A.s <= 1) {
const back = g.club === 3 ? 1.3 : 1.7, up = (g.club === 3 ? 0.74 : 1.05) + (scout ? 3.4 : 0);
const wantC = [g.b[0] - d0[0] * (back + (scout ? 1.5 : 0)) + rt[0] * 0.28, g.b[1] + up, g.b[2] - d0[1] * (back + (scout ? 1.5 : 0)) + rt[1] * 0.28];
const wantL = scout ? [g.pin[0], gy(g.pin[0], g.pin[1]) + 0.4, g.pin[1]] : [g.b[0] + d0[0] * 7, g.b[1] + (g.club === 3 ? -0.05 : 0.35), g.b[2] + d0[1] * 7];
for (let i = 0; i < 3; i++) { g.cam[i] += (wantC[i] - g.cam[i]) * Math.min(1, dt * 9); g.lk[i] += (wantL[i] - g.lk[i]) * Math.min(1, dt * 9); }
} else if (A.s === 2 || A.s === 3) {
// Hold 0.45s behind strike, then glide into trailing chase & low landing angle
if (A.s === 2 && st > 0.45) {
const sp = Math.hypot(g.phys.vx, g.phys.vz);
const fx = sp > 0.4 ? g.phys.vx / sp : d0[0], fz = sp > 0.4 ? g.phys.vz / sp : d0[1];
const byG = gy(g.b[0], g.b[2]), low = g.b[1] < byG + 1.4;
const wantC = [g.b[0] - fx * (low ? 3.2 : 2.8) + rt[0] * 0.55, Math.max(byG + 0.85, g.b[1] + (low ? 0.95 : 1.1)), g.b[2] - fz * (low ? 3.2 : 2.8) + rt[1] * 0.55];
for (let i = 0; i < 3; i++) g.cam[i] += (wantC[i] - g.cam[i]) * Math.min(1, dt * 4.5);
}
for (let i = 0; i < 3; i++) g.lk[i] += (g.b[i] - g.lk[i]) * Math.min(1, dt * 8);
} else if (A.s === 4) {
const wantL = [g.b[0] + d0[0] * 4, g.b[1] + 0.3, g.b[2] + d0[1] * 4];
for (let i = 0; i < 3; i++) g.lk[i] += (wantL[i] - g.lk[i]) * Math.min(1, dt * 7);
} else if (A.s === 5 || A.s === 6) {
const lift = A.s === 6 ? ease(cl(st / 4.5, 0, 1)) : 0;
const py = gy(g.pin[0], g.pin[1]);
const wantC = [g.pin[0] - d0[0] * (3.2 + 4.5 * lift) + rt[0] * 1.1, py + 0.85 + 2.8 * lift, g.pin[1] - d0[1] * (3.2 + 4.5 * lift) + rt[1] * 1.1];
const wantL = [g.pin[0], py + 0.2 + 2.4 * lift, g.pin[1]];
for (let i = 0; i < 3; i++) { g.cam[i] += (wantC[i] - g.cam[i]) * Math.min(1, dt * 4); g.lk[i] += (wantL[i] - g.lk[i]) * Math.min(1, dt * 5); }
}
eye(g.cam[0], g.cam[1], g.cam[2], g.lk[0], g.lk[1], g.lk[2]);

// (2 Dec) the pin beacon: where the hole is and how far, whatever stands in the way; gone once you are putting
if (LF.gameKit && (A.s === 0 || A.s === 1 || A.s === 4 || A.s === 7)) {
const hideClose = kNow === K.GREEN && distPin <= 3.5;
if (!hideClose) {
const pyM = gy(g.pin[0], g.pin[1]) + P.greenDz(g.pin[0], g.pin[1], h);
LF.gameKit.marker(g.pin[0], pyM + 1.55, g.pin[1], Math.max(1, Math.round(distPin)) + ' 码', '#f4efe4');
}
}

// Sync minimal DOM UI
LF.golfUI.sync({
visible: A.s !== 6,
club: g.club,
allowed: [0, 1, 2, 3].map(id => P.allowedClub(id, kNow, g.isTee, K)),
pulling: pulling && g.pw > 0.03, pw: g.pw, dx: g.dx, sweet: isSweet, late: isLate
});

// Render scene geometry (Part B4)
golfDraw(g, h, HOLES, wind, yaw, d0, rt, swingPose, pulling, distPin, t, st);
}


// ---------- B4: golfDraw() — voxel course props, hands/clubs, slope motes, twosome, wildlife, monarchs
function golfDraw(g, h, HOLES, wind, yaw, d0, rt, swingPose, pulling, distPin, t, st) {
const P = GOLF_PHYS;
const WHT = [1, 1, 1], BLK = [.08, .08, .1], SHD = [.07, .1, .07], SKIN = [.88, .72, .58],
GREY = [.32, .34, .37], RED = [.82, .16, .14], WOOD = [.38, .25, .14], OR = [.96, .46, .08];
const byG = gy(g.b[0], g.b[2]), py = gy(g.pin[0], g.pin[1]) + P.greenDz(g.pin[0], g.pin[1], h);

// 1. Ball, shadow, tee peg (3 boxes); also during the green peek (state 7)
if ((A.s < 5 || A.s === 7) && !(g.phys && g.phys.water)) {
M.box(g.b[0], byG + 0.014, g.b[2], 0.12, 0.015, 0.12, SHD);
M.box(g.b[0], g.b[1] + 0.03, g.b[2], 0.13, 0.13, 0.13, WHT);
}
if (g.isTee && (A.s < 2 || A.s === 7)) M.box(g.b[0], byG + 0.03, g.b[2], 0.03, 0.06, 0.03, RED);

// 2. Cup with crisp white rim slivers (5 boxes) + fluttering/tended flagstick (3 boxes)
M.box(g.pin[0], py + 0.008, g.pin[1], 0.20, 0.016, 0.20, [.03, .05, .03]);
M.box(g.pin[0] + 0.105, py + 0.01, g.pin[1], 0.02, 0.016, 0.22, WHT);
M.box(g.pin[0] - 0.105, py + 0.01, g.pin[1], 0.02, 0.016, 0.22, WHT);
M.box(g.pin[0], py + 0.01, g.pin[1] + 0.105, 0.22, 0.016, 0.02, WHT);
M.box(g.pin[0], py + 0.01, g.pin[1] - 0.105, 0.22, 0.016, 0.02, WHT);
const flagOut = g.club === 3 && distPin < 3.5;
const wTh = wind[2], flut = Math.sin(t * (5 + wind[3] * 4)) * (0.06 + wind[3] * 0.08);
if (flagOut) {
// Flagstick resting neatly on the green fringe
const fx = h.green[0] + 2.4, fz = h.green[1] + 1.8, fy = gy(fx, fz) + 0.04;
M.box(fx, fy, fz, 1.3, 0.035, 0.035, WHT, 0.4);
M.box(fx + 0.55, fy + 0.01, fz - 0.1, 0.34, 0.02, 0.22, RED, 0.4);
} else {
M.box(g.pin[0], py + 0.72, g.pin[1], 0.035, 1.44, 0.035, [.92, .92, .88]);
const wx = Math.cos(wTh), wz = Math.sin(wTh);
M.box(g.pin[0] + wx * 0.16, py + 1.32, g.pin[1] + wz * 0.16, 0.26, 0.22, 0.025, RED, -wTh + flut);
M.box(g.pin[0] + wx * 0.34, py + 1.31, g.pin[1] + wz * 0.34, 0.18, 0.20, 0.025, [.9, .24, .18], -wTh + flut * 1.9);
}

// 3. Active tee markers, bench & wordless rough yardage stakes (8 boxes)
const ty = gy(h.tee[0], h.tee[1]), tYaw = Math.atan2(g.pin[1] - h.tee[1], g.pin[0] - h.tee[0]);
const tr = [-Math.sin(tYaw), Math.cos(tYaw)], mCol = h.par === 5 ? [.9, .75, .2] : (h.par === 3 ? RED : WHT);
M.box(h.tee[0] + tr[0] * 0.9, ty + 0.07, h.tee[1] + tr[1] * 0.9, 0.12, 0.12, 0.12, mCol);
M.box(h.tee[0] - tr[0] * 0.9, ty + 0.07, h.tee[1] - tr[1] * 0.9, 0.12, 0.12, 0.12, mCol);
const bx = h.tee[0] - Math.cos(tYaw) * 1.4 + tr[0] * 1.3, bz = h.tee[1] - Math.sin(tYaw) * 1.4 + tr[1] * 1.3, bny = gy(bx, bz);
M.box(bx, bny + 0.26, bz, 0.85, 0.07, 0.28, WOOD, -tYaw);
M.box(bx + tr[0] * 0.32, bny + 0.13, bz + tr[1] * 0.32, 0.08, 0.26, 0.24, WOOD, -tYaw);
M.box(bx - tr[0] * 0.32, bny + 0.13, bz - tr[1] * 0.32, 0.08, 0.26, 0.24, WOOD, -tYaw);
// Red (6u), White (11u), Blue (16u) yardage stakes along fairway edge
const stakes = [[6, RED], [11, WHT], [16, [.2, .42, .85]]];
for (let i = 0; i < stakes.length; i++) {
if (h.len < stakes[i][0] + 4) continue;
const u = 1 - stakes[i][0] / h.len;
const sx = lerp(h.tee[0], h.green[0], u) + tr[0] * 2.6, sz = lerp(h.tee[1], h.green[1], u) + tr[1] * 2.6;
M.box(sx, gy(sx, sz) + 0.24, sz, 0.06, 0.46, 0.06, stakes[i][1]);
}

// 4. Nearby other hole flags (culled within 42u, up to 12 boxes)
for (let i = 0; i < HOLES.length; i++) {
if (i === g.hi) continue;
const oh = HOLES[i], op = oh.green;
if (Math.hypot(op[0] - g.cam[0], op[1] - g.cam[2]) > 42) continue;
const oy = gy(op[0], op[1]);
M.box(op[0], oy + 0.65, op[1], 0.03, 1.3, 0.03, [.85, .85, .82]);
M.box(op[0] + Math.cos(wTh) * 0.18, oy + 1.2, op[1] + Math.sin(wTh) * 0.18, 0.28, 0.2, 0.025, [.86, .68, .18], -wTh + flut);
}

// 5. Green slope dew/grain motes + aim / partial bending putt preview (G.pt, 0 boxes)
if (distPin < 10 && A.s <= 1) {
const gr = P.greenGrad(h.green[0], h.green[1], h), gmag = Math.hypot(gr[0], gr[1]);
if (gmag > 0.004) {
const gx = -gr[0] / gmag, gz = -gr[1] / gmag, spd = 0.28 + gmag * 14;
for (let k = 0; k < 14; k++) {
const phase = fr(t * spd * 0.35 + hash2(k, 81));
const ox = (hash2(k, 82) - 0.5) * 4.2 + gx * (phase - 0.5) * 1.4;
const oz = (hash2(k, 83) - 0.5) * 4.2 + gz * (phase - 0.5) * 1.4;
const mx = h.green[0] + ox, mz = h.green[1] + oz;
const a = Math.sin(phase * Math.PI) * 0.42;
G.pt(mx, gy(mx, mz) + P.greenDz(mx, mz, h) + 0.06, mz, 0.28, 0.85, 1.0, 0.82, a);
}
}
}
if (A.s === 0 && (pulling || g.demo) && g.pw > 0.04) {   // (2 Dec) the dotted flight (or the putt's curve), fading toward its end
const isPutt = g.club === 3;
for (let k = 0; k < g.prevN; k++) {
const pt = g.prevPts[k];
const fade = 1 - k / (g.prevN + 1);
const sz = isPutt ? 0.34 : 0.38 * (0.65 + 0.35 * fade);
G.pt(pt[0], pt[1], pt[2], sz, 1, isPutt ? 0.92 : 0.88, isPutt ? 0.45 : 0.62, 0.88 * fade);
}
}
// Flight trail & ambient wind motes
if (A.s === 2) for (let k = 0; k < g.trailN; k++) G.pt(g.trail[k][0], g.trail[k][1], g.trail[k][2], 0.38, 1, 1, 1, 0.28 * (k + 1) / g.trailN);
if (wind[3] > 0.15) {
for (let k = 0; k < 6; k++) {
const ph = fr(t * 0.22 + hash2(k, 91));
const lx = g.cam[0] + d0[0] * 5 + (hash2(k, 92) - 0.5) * 8 + wind[0] * ph * 2.5;
const lz = g.cam[2] + d0[1] * 5 + (hash2(k, 93) - 0.5) * 8 + wind[1] * ph * 2.5;
Sm.pt(lx, g.cam[1] + 0.4 + Math.sin(t + k) * 0.5, lz, 0.24, 0.92, 0.72, 0.28, Math.sin(ph * Math.PI) * 0.45);
}
}

// 6. First-person hands & 4 distinct club heads (~9 boxes)
if (A.s < 2 || (A.s === 2 && st < 0.38)) {
const fol = A.s === 2 ? cl(st / 0.38, 0, 1) : 0, b = Math.max(0, swingPose), isPutt = g.club === 3;
const hh = vs(0.22, -0.29 + fol * (isPutt ? 0.03 : 0.12), 0.48);
const h2 = vs(0.18, -0.33 + fol * (isPutt ? 0.03 : 0.12), 0.44);
const hd = [
g.b[0] - d0[0] * (0.14 + (isPutt ? 0.45 : 1.05) * b) + d0[0] * fol * (isPutt ? 0.48 : 1.15) + rt[0] * (isPutt ? 0.04 : 0.52 * b + 0.03),
g.b[1] + 0.04 + (isPutt ? 0.12 * b * b : 0.95 * b * b + fol * 0.92),
g.b[2] - d0[1] * (0.14 + (isPutt ? 0.45 : 1.05) * b) + d0[1] * fol * (isPutt ? 0.48 : 1.15) + rt[1] * (isPutt ? 0.04 : 0.52 * b + 0.03)
];
stick(hh, hd, 0.032, g.club === 0 ? [.16, .16, .18] : GREY);
if (g.club === 0) M.box(hd[0], hd[1] + 0.02, hd[2], 0.17, 0.09, 0.12, [.1, .1, .13], -yaw); // oversized matte wood
else if (g.club === 1) M.box(hd[0], hd[1], hd[2], 0.13, 0.07, 0.045, [.75, .78, .82], -yaw, 0, 0.45); // chrome iron blade
else if (g.club === 2) M.box(hd[0], hd[1], hd[2], 0.14, 0.08, 0.055, [.68, .66, .62], -yaw, 0, 0.65); // wide lofted wedge
else { // mallet putter with tiny white alignment line
M.box(hd[0], hd[1], hd[2], 0.12, 0.055, 0.16, [.18, .19, .22], -yaw);
M.box(hd[0], hd[1] + 0.03, hd[2], 0.09, 0.01, 0.02, WHT, -yaw);
}
M.box(hh[0], hh[1], hh[2], 0.082, 0.095, 0.082, [.96, .96, .94]); // gloved left hand
M.box(h2[0], h2[1], h2[2], 0.082, 0.095, 0.082, SKIN); // bare right hand
}

// 7. Impact VFX: divots, sand puffs, reeds, leaves, water splash (up to 6 boxes)
const ft = t - g.fxT;
if (ft >= 0 && ft < 0.75) {
const p = g.fxPos;
if (g.fxType === 'sand') {
for (let k = 0; k < 6; k++) Sm.pt(p[0] + Math.cos(k * 1.1) * ft * 1.1, p[1] + 0.2 + ft * 0.9, p[2] + Math.sin(k * 1.1) * ft * 1.1, 0.7 + ft, 0.93, 0.89, 0.78, Math.max(0, 0.55 - ft * 0.7));
} else if (g.fxType === 'water') {
for (let k = 0; k < 8; k++) Sm.pt(p[0] + Math.cos(k * 0.78) * ft * 1.5, p[1] + 0.15 + Math.sin(ft * 4) * 0.6, p[2] + Math.sin(k * 0.78) * ft * 1.5, 0.55 + ft * 0.8, 0.88, 0.94, 0.98, Math.max(0, 0.6 - ft * 0.8));
} else {
const col = g.fxType === 'leaf' ? [.86, .52, .14] : g.fxType === 'reed' ? [.68, .62, .32] : [.28, .54, .22];
for (let k = 0; k < 5; k++) M.box(p[0] + d0[0] * ft * 2.2 * hash2(k, 211) + rt[0] * (hash2(k, 212) - 0.5) * ft * 1.4, p[1] + 0.08 + ft * 2.3 * hash2(k, 213) - ft * ft * 4.5, p[2] + d0[1] * ft * 2.2 * hash2(k, 211) + rt[1] * (hash2(k, 212) - 0.5) * ft * 1.4, 0.07, 0.03, 0.07, col);
}
}

// 8. Distant twosome ahead on the next hole (~26 boxes, distance-culled)
if (g.hi < HOLES.length - 1) {
const nh = HOLES[g.hi + 1], gx = lerp(nh.tee[0], nh.green[0], 0.65), gz = lerp(nh.tee[1], nh.green[1], 0.65);
if (Math.hypot(gx - g.cam[0], gz - g.cam[2]) < 46) {
const walk = Math.sin(t * 0.18) * 1.4, g1x = gx + walk, g1z = gz + 0.8, g2x = gx - 1.2 + walk, g2z = gz - 0.6;
person(g1x, g1z, [.22, .42, .62], 0.95, gy(g1x, g1z), 0.4);
person(g2x, g2z, [.72, .32, .26], 0.95, gy(g2x, g2z), -0.5);
M.box(g1x + 0.25, gy(g1x, g1z) + 0.42, g1z, 0.14, 0.55, 0.14, [.2, .24, .22], 0, 0.18);
M.box(g2x - 0.25, gy(g2x, g2z) + 0.42, g2z, 0.14, 0.55, 0.14, [.55, .2, .18], 0, -0.18);
}
}

// 9. Shared ground with wildlife: 3 Canada geese near bog holes / 2 deer near woods edge (12-14 boxes)
const nearBog = Math.hypot(h.green[0] - 32, h.green[1] - 44) < 22;
if (nearBog) {
for (let k = 0; k < 3; k++) {
const wx = lerp(h.tee[0], h.green[0], 0.45) + (k - 1) * 1.4 + Math.sin(t * 0.5 + k) * 0.5;
const wz = lerp(h.tee[1], h.green[1], 0.45) + 2.4 + Math.cos(t * 0.4 + k) * 0.4;
const wy = gy(wx, wz), hd = Math.sin(t * 0.3 + k);
M.box(wx, wy + 0.16, wz, 0.28, 0.16, 0.16, [.46, .4, .34], hd);
M.box(wx + Math.cos(hd) * 0.16, wy + 0.28, wz - Math.sin(hd) * 0.16, 0.06, 0.22, 0.06, BLK, hd);
M.box(wx + Math.cos(hd) * 0.19, wy + 0.38, wz - Math.sin(hd) * 0.19, 0.1, 0.07, 0.07, BLK, hd);
}
} else {
for (let k = 0; k < 2; k++) {
const dx = lerp(h.tee[0], h.green[0], 0.55) - rt[0] * (3.8 + k * 1.1), dz = lerp(h.tee[1], h.green[1], 0.55) - rt[1] * (3.8 + k * 1.1);
const dy = gy(dx, dz), hd = yaw + 1.2 + k * 0.6;
M.box(dx, dy + 0.56, dz, 0.55, 0.26, 0.22, [.58, .42, .26], -hd);
M.box(dx + Math.cos(hd) * 0.28, dy + 0.78, dz + Math.sin(hd) * 0.28, 0.12, 0.26, 0.12, [.58, .42, .26], -hd);
M.box(dx + Math.cos(hd) * 0.34, dy + 0.90, dz + Math.sin(hd) * 0.34, 0.18, 0.12, 0.12, [.52, .38, .22], -hd);
M.box(dx - 0.16, dy + 0.24, dz - 0.06, 0.06, 0.44, 0.06, [.48, .34, .2]);
M.box(dx + 0.16, dy + 0.24, dz + 0.06, 0.06, 0.44, 0.06, [.48, .34, .2]);
}
}

// 10. September monarchs resting on the 18th prairie & lifting on the drive (42-54 boxes)
const fly = (x, yy, z, hd, w, s) => {
s = s || 1;
M.box(x, yy, z, 0.12 * s, 0.02 * s, 0.025 * s, BLK, -hd);
for (const d of [-1, 1]) M.box(x - Math.sin(hd) * 0.07 * s * d * Math.cos(w), yy + 0.07 * s * Math.sin(Math.abs(w)), z + Math.cos(hd) * 0.07 * s * d * Math.cos(w), 0.11 * s, 0.012 * s, 0.14 * s, OR, -hd, d * w);
};
if (g.hi === HOLES.length - 1) {
const mcX = lerp(h.tee[0], h.green[0], 0.32) + 0.6, mcZ = lerp(h.tee[1], h.green[1], 0.32) + 1.2;
for (let k = 0; k < 14; k++) {
const mx = mcX + (hash2(k, 295) - 0.5) * 2.8, mz = mcZ + (hash2(k, 296) - 0.5) * 2.4, my = gy(mx, mz);
const tau = g.monT < 0 ? -1 : t - g.monT - hash2(k, 297) * 0.4;
if (tau < 0) fly(mx, my + 0.06, mz, k * 1.3, 1.0 + 0.35 * Math.sin(t * 1.4 + k));
else { const r = 0.5 + tau * 0.45; fly(mx + Math.cos(k + tau * 2) * r, my + 0.06 + Math.min(tau * 1.5, 3 + 3 * hash2(k, 298)), mz + Math.sin(k + tau * 2) * r + Math.max(0, tau - 1.2) * 1.7, tau * 2 + k, Math.sin(t * 19 + k) * 1.1); }
}
}
if (A.s === 6) {
const fl = Math.hypot(g.lk[0] - g.cam[0], g.lk[2] - g.cam[2]) || 1;
const fx = (g.lk[0] - g.cam[0]) / fl, fz = (g.lk[2] - g.cam[2]) / fl;
for (let k = 0; k < 16; k++) {
const v = fr(t * 0.06 + k / 16);
const x = g.cam[0] + fx * (2.5 + 4 * hash2(k, 299)) + (hash2(k, 301) - 0.5) * 5;
const z = g.cam[2] + fz * 2 - 9 + v * 18;
fly(x + Math.sin(t + k) * 0.5, g.cam[1] + 1.3 + 2.1 * hash2(k, 300) + Math.sin(t * 0.8 + k) * 0.3, z, 1.57, Math.sin(t * 16 + k) * 1.1, 2.1);
}
}
}



// ---------- 十月 生火: at the fort by the river, with flint and steel, the way it was done three hundred years ago
function campfire() {   // (Wave 3, Gemini Neon) three strikes; then pulse-blow the ember: release while it is hot, over-blowing dims it
  const fx = 40.6, fz = 128.3, y = gy(fx, fz), t = A.t, dt = A.dt;
  const GK = LF.gameKit, ez = GK ? GK.ease('campfire') : 1;

  // --- 1. State and beats (0 strike the flint three times, 1 pulse-blow the glowing ember, 2 the blaze, the companions, the line)
  if (first('i')) {
    A.hint = '划一下：打火镰'; A.look = false;
    A.k = 0; A.fl = 0; A.spk = -9; A.blow = 0;
    A.heat = 0; A.wasHold = false; A.over = 0; A.overCd = 0; A.flTime = 0;
  }
  eye(39.2, y + 1.02, 125.9, fx, y + .42, fz);   // (Gemini) from the northwest, looking southeast across the fire: the pavilion roof behind, the benches beyond the fire

  if (A.s === 0) {
    if (REL || TAP || (st > 4.5 && t - A.spk > 1.5)) {
      A.k++; A.spk = t;
      if (GK) GK.hit(.7, 'crack'); else sfx('crack');
      sfx('tick');
      if (A.k >= 3) { go(1); A.heat = .26; A.hint = '火星已着！按住轻吹，将旺即松'; }
    }
  } else if (A.s === 1) {
    const hiMax = Math.min(.9, .8 * ez);
    const hold = GS.down ? GS.t > .06 : (A.idle > 5.5 && Math.sin(t * 2.4) > 0);
    A.blow += ((hold ? 1 : 0) - A.blow) * Math.min(1, dt * 8);
    A.overCd = Math.max(0, A.overCd - dt);
    if (hold) {
      A.heat = Math.min(1, A.heat + dt * .95);
      if (A.heat <= hiMax) {
        if (A.heat >= .2) A.fl = Math.min(1, A.fl + dt * .38);
        if (first('pf') || fr(t * 2.2) < dt * 2.2) sfx('puff', .45);
        A.hint = A.heat > .55 ? '火势正旺：松手蓄火！' : '按住：轻吹';
      } else {   // over-blowing dims the ember
        A.fl = Math.max(.08, A.fl - dt * .22);
        A.hint = '吹太急！松手蓄火';
        if (A.overCd <= 0) { A.over++; A.overCd = .85; if (GK) GK.miss('puff'); else sfx('puff', .7); }
      }
    } else {
      if (A.wasHold && A.heat >= .35 && A.heat <= hiMax) {   // let go in the sweet spot: a crisp pulse
        A.fl = Math.min(1, A.fl + .15);
        if (GK) GK.hit(.95, 'whoosh'); else sfx('whoosh', .55);
      }
      A.heat = Math.max(.08, A.heat - dt * .85);
      A.fl = Math.max(.08, A.fl - dt * .04);
      A.hint = '按住：轻吹，将旺即松';
    }
    A.wasHold = hold;
    if (GK) {
      const lbl = A.heat > hiMax ? '太急！松手' : (A.heat > .55 ? '正好！松手' : '轻吹');
      const col = A.heat > hiMax ? '#a8b0b8' : (A.heat > .55 ? '#ffe28a' : '#ff9f43');
      GK.marker(fx, y + .34, fz, lbl, col);
    }
    if (A.fl >= 1) {
      A.flTime = Math.round(t * 10) / 10;
      go(2); A.hint = ''; A.look = true;
      if (GK) GK.hit(1.3, 'whoosh'); else sfx('whoosh');
      end(10);
    }
  } else {
    A.fl = 1;
    if (st > 5.5 && first('fin')) {
      if (GK) GK.result({ key: 'campfire', score: A.flTime || Math.round(t * 10) / 10, unit: '秒', better: 'low', ok: true, line: '生火而炊，竟日盘桓。' });
      A.hud = '生火而炊，竟日盘桓。';
    }
    if (hash2(Math.floor(t * 3), 301) > .62 && first('cr' + Math.floor(t * 3))) sfx('crack', .5);
  }

  const f = A.fl, burn = A.s === 2 ? ease(Math.min(1, st / 2.5)) : 0;
  const overDim = A.s === 1 && A.heat > Math.min(.9, .8 * ez);

  // --- 2. The stone ring, the kindling teepee, the tinder nest, the tripod kettle and the benches
  for (let k = 0; k < 9; k++) {
    const a = k * .698, h = .17 + hash2(k, 311) * .04;
    M.box(fx + Math.cos(a) * .66, y + h * .5, fz + Math.sin(a) * .66, .28, h, .22, STONE, a + 1.57);
  }
  for (let k = 0; k < 6; k++) {
    const a = k * 1.047 + .3, r0 = .42, r1 = .04;
    stick([fx + Math.cos(a) * r0, y + .04, fz + Math.sin(a) * r0], [fx + Math.cos(a) * r1, y + .66, fz + Math.sin(a) * r1], .075, [lerp(.4, .15, burn), lerp(.28, .1, burn), lerp(.16, .07, burn)]);
  }
  const hot = Math.max(f, A.heat);   // the tinder bed glows with the heat; grey when over-blown
  const emberCol = overDim ? [.52, .46, .42] : [lerp(.76, .98, hot), lerp(.68, .36, hot), lerp(.5, .08, hot)];
  M.box(fx, y + .07, fz, .24, .1, .24, emberCol);
  for (let k = 0; k < 4; k++) {
    const wa = k * 1.57 + .4;
    stick([fx - Math.cos(wa) * .14, y + .1, fz - Math.sin(wa) * .14], [fx + Math.cos(wa) * .14, y + .13, fz + Math.sin(wa) * .14], .02, [.78, .68, .46]);
  }
  for (let k = 0; k < 3; k++) {
    const a = k * 2.094 + .5;
    stick([fx + Math.cos(a) * 1.0, y, fz + Math.sin(a) * 1.0], [fx, y + 1.85, fz], .05, [.2, .16, .12]);
  }
  stick([fx, y + 1.85, fz], [fx, y + 1.2, fz], .02, BLK);
  M.box(fx, y + 1.02, fz, .36, .3, .36, [.09, .09, .1]);
  M.box(fx, y + 1.19, fz, .3, .03, .3, [.14, .14, .15]);
  for (let k = 0; k < 2; k++) M.box(42.5 + k * .3, y + .14, 130.3 + k * .5, 1.2, .26, .3, WOOD, .5);

  // --- 3. Flint on steel, and the shower of sparks into the tinder
  if (A.s === 0 || (A.s === 1 && st < .6)) {
    const age = t - A.spk;
    const v = cl(age / .15, 0, 1);
    const swing = age >= 0 && age < .22 ? Math.sin((age / .22) * Math.PI) : 0;
    const p = vs(-.1, -.2, .5);
    const q = vs(.1 - .14 * (1 - v) + swing * .035, -.16 - .04 * (1 - v) + swing * .03, .5);
    M.box(p[0], p[1], p[2], .055, .045, .045, [.52, .52, .55]);
    M.box(q[0], q[1], q[2], .09, .025, .02, [.15, .15, .17], 0, 0, .5 - swing * .35);
    M.box(p[0], p[1] - .055, p[2], .066, .06, .06, SKIN);
    M.box(q[0] + .025, q[1] - .05, q[2], .06, .06, .06, SKIN);
    if (age >= 0 && age < .5) {
      for (let k = 0; k < 11; k++) {
        const w = cl(age / .32 + hash2(k, 302) * .3, 0, 1);
        const sx = lerp(p[0], fx, w), sz = lerp(p[2], fz, w);
        const sy = lerp(p[1], y + .14, w) + Math.sin(w * Math.PI) * .28 * hash2(k, 303);
        G.pt(sx + (hash2(k, 304) - .5) * .22, sy, sz + (hash2(k, 305) - .5) * .22, .28, 1, .76, .28, 1 - age / .5);
      }
    }
  }

  // --- 4. Embers, smoke, dancing flame tongues, warm hearth light, kettle steam
  if (A.k >= 3 || f > 0) {
    const e = overDim ? .18 : Math.max(.25, f, A.heat * .85);
    G.pt(fx, y + .14, fz, .35 + 1.85 * Math.max(f, A.heat * .6), 1, overDim ? .55 : .38, overDim ? .45 : .08, e * (.72 + .28 * Math.sin(t * 9)));
    if (f > .35 && !overDim) {
      G.pt(fx, y + .3, fz, 3.8, 1, .45, .12, .075 * f);
      const n = Math.floor((f - .35) / .65 * 9) + 2;
      for (let k = 0; k < n; k++) {
        const v = fr(t * 1.65 + k * .21);
        const rad = .24 * (1 - v * .65) * (.7 + .3 * f);
        const ang = t * 5.5 + k * 2.1;
        G.pt(fx + Math.cos(ang) * rad, y + .16 + v * (.32 + .38 * f), fz + Math.sin(ang) * rad, .92 * (1 - v * .52), 1, .42 + .28 * hash2(k, 306), .08, .52 * (1 - v * .35));
      }
    }
    const smCount = Math.min(16, Math.floor(4 + f * 12 + (overDim ? 4 : 0)));
    for (let k = 0; k < smCount; k++) {
      const v = fr(t * (.26 + .1 * f) + k / 15);
      const driftX = Math.sin(k * 2 + v * 3) * (.15 + v * .55) - A.blow * .12 * v;
      const driftZ = Math.cos(k * 3 + v * 2) * (.15 + v * .55);
      Sm.pt(fx + driftX, y + .3 + v * (2.0 + 7.5 * f), fz + driftZ, .48 + v * (1.0 + 2.3 * f), overDim ? .72 : .6, overDim ? .7 : .58, overDim ? .68 : .55, (.12 + .24 * f + (overDim ? .12 : 0)) * (1 - v));
    }
  }
  if (A.s === 2 && st > 2.8) {
    const fade = cl((st - 2.8) / 1.2, 0, 1);
    for (let k = 0; k < 6; k++) {
      const v = fr(t * .55 + k / 6);
      Sm.pt(fx + Math.sin(t * 1.8 + k + v) * .08, y + 1.24 + v * 1.15, fz + Math.cos(t * 1.5 + k) * .08, .36 + v * .62, .96, .96, .96, .38 * fade * (1 - v));
    }
  }

  // --- 5. Six from the market walk over, sit on stools and warm their hands
  if (A.s === 2) {
    const FROM = [[36.6, 124.8], [34.5, 131.2], [33, 127.6], [45.4, 125.2], [37.5, 131.5], [45.6, 131.4]];
    const ANG = [-.85, -.25, .35, .95, 1.55, 2.15];   // (Gemini) the far arc, facing the eye
    for (let k = 0; k < 6; k++) {
      const v = ease(cl((st - .8 - k * .8) / 3, 0, 1));
      const sx = fx + Math.cos(ANG[k]) * 2.0, sz = fz + Math.sin(ANG[k]) * 2.0;
      const x = lerp(FROM[k][0], sx, v), z = lerp(FROM[k][1], sz, v);
      const hd = v < 1 ? Math.atan2(sz - FROM[k][1], sx - FROM[k][0]) : undefined;
      const yy = gy(x, z);
      if (v >= 1) {
        const bob = Math.sin(t * .85 + k) * .012;
        M.box(sx + Math.cos(ANG[k]) * .1, y + .1, sz + Math.sin(ANG[k]) * .1, .5, .2, .5, WOOD, -ANG[k]);
        person(sx, sz, k % 2 ? COAT[k] : SHIRT[k + 1], .88, y + .02 + bob);
        for (const d of [-1, 1]) {
          stick([sx - Math.sin(ANG[k]) * .18 * d, y + .68 + bob, sz + Math.cos(ANG[k]) * .18 * d],
            [sx - Math.cos(ANG[k]) * .42 - Math.sin(ANG[k]) * .12 * d, y + .62 + bob, sz - Math.sin(ANG[k]) * .42 + Math.cos(ANG[k]) * .12 * d], .07, SKIN);
        }
      } else if (st > .8 + k * .8) person(x, z, k % 2 ? COAT[k] : SHIRT[k + 1], .88, yy, hd);
    }
  }
}

// ---------- 十一月 观星: drive south, put the lights out, lean on the car, look up, then steer the 飞镜's reflection (调镜) and a four-target coda
function stargaze() {   // (调镜 round, Gemini Neon, 3 Dec) the eyepiece: drag steers the mirror's reflection onto five lit landmarks; a steady hold or a tap locks; 景 x / 5; then an unscored look at four sky targets
  const ex = 142, ez = 142, y = gy(ex, ez), t = A.t, dt = A.dt, RR = 420;
  const cam = LF.cam || LF.camera;
  const GK = LF.gameKit, ezk = GK ? GK.ease('stargaze') : 1;
  const cleanupScope = () => {
    if (A._eyeEl) { A._eyeEl.remove(); A._eyeEl = null; }
    if (LF.feijing) { LF.feijing.aim = null; LF.feijing.scopeMode = false; }
  };
  if (!LF.act) { cleanupScope(); return; }

  // --- 1. State and beats (0: lights on -> tap or idle; 1: the naked-eye 赋 sequence; 2: waved over -> mirror game -> four-target coda)
  if (first('i')) {
    A.hint = '点一下：熄灯'; A.look = true;
    A.on = 1; A.on2 = 1; A.d = -.6; A.pit = -.13;
    A.az = 199; A.alt = 51; A.vaz = 0; A.valt = 0;
    A.aimX = 90; A.aimZ = 128; A.vAimX = 0; A.vAimZ = 0;
    A.locked = {}; A.lockedCount = 0; A.holdT = 0; A.mirrorT = 0;
    A.phase = 'mirror'; A.codaT = 0; A.label = ''; A.inScope = false;
  }
  if (A.s === 0 && (TAP || st > 5.5)) {
    go(1); A.hint = ''; sfx('click');
    A.hud = '熄其灯，倚车而仰星辰。';
    end(105);
  }
  if (A.s === 1 && st > 25.5) {
    go(2); A.hud = '邻车客立小镜，招手相唤。';
    A.hint = '点一下：就镜';
  }
  if (A.s === 2 && !A.inScope && (TAP || st > 4.5)) {
    A.inScope = true; A.phase = 'mirror'; A.mirrorT = 0; A.look = false;   // (integration) the finger steers the mirror now, not the head: with look on, the view turned away from the 飞镜
    A.aimX = 90; A.aimZ = 128; A.vAimX = 0; A.vAimZ = 0; A.holdT = 0;
    A.hint = '拖曳调镜 · 点或停稳定影（0/5）';
    A.hud = '飞镜悬空，拨镜寻邑中五景。';
  }

  A.on += ((A.s === 0 ? 1 : 0) - A.on) * Math.min(1, dt * 9);
  if (A.s === 1) A.d = lerp(-.6, 1, ease(cl(st / 5.5, 0, 1)));
  LF.dark = A.d;

  // --- 2. The car you lean on, stubble in the beams, and the second car with the waving observer (ex+4, ez+12)
  M.box(ex + .75, y + .8, ez, 1.3, .1, 1.6, [.1, .11, .14]);
  M.box(ex + 1.38, y + .86, ez, .05, .03, 1.6, [.34, .4, .52]);
  for (const d of [-1, 1]) M.box(ex + .75, y + .86, ez + d * .79, 1.3, .03, .04, [.26, .31, .42]);
  M.box(ex + .75, y + .5, ez, 1.4, .5, 1.7, [.08, .09, .11]);
  M.box(ex - .9, y + .85, ez, 2, 1.2, 1.7, [.08, .09, .11]);

  for (const d of [-1, 1]) {
    G.pt(ex + 1.46, y + .62, ez + d * .6, 2.4, 1, .97, .88, A.on);
    // parking lights stay on softly when the headlights are out, so your own car reads in the mirror
    G.pt(ex + 1.44, y + .60, ez + d * .68, 1.3, 1, .68, .22, .85);
    G.pt(ex - 1.92, y + .62, ez + d * .64, 1.4, 1, .16, .12, .9);
    for (let k = 1; k < 8; k++) {
      G.pt(ex + 1.6 + k * 1.5, y + .2, ez + d * (.6 + k * .14), 2.6 + k * .7, 1, .95, .8, .55 * A.on / (1 + k * .3));
    }
  }
  for (let k = 0; k < 44; k++) {
    const x = ex + 2 + hash2(k, 311) * 11, z = ez + (hash2(k, 312) - .5) * 7;
    const lit = A.on * Math.max(0, 1 - (x - ex) / 14) * Math.max(0, 1 - Math.abs(z - ez) / 4);
    M.box(x, y + .13, z, .06, .26, .06, [lerp(.05, .85, lit), lerp(.05, .74, lit), lerp(.04, .48, lit)], k, 0, .2);
  }

  // the second car and the observer at (ex+4, ez+12) with a small tripod scope
  const ox = ex + 4, oz = ez + 12, oy = gy(ox, oz);
  const on2 = A.s === 0 || (A.s === 1 && st < 2.3) ? 1 : 0;
  if (A.s === 1 && st >= 2.3 && first('c2')) sfx('click', .4);
  A.on2 += (on2 - A.on2) * Math.min(1, dt * 9);
  M.box(ox, oy + .6, oz, 2.6, 1, 1.5, [.07, .08, .1]);
  for (const d of [-1, 1]) {
    G.pt(ox + 1.35, oy + .6, oz + d * .5, 2.2, 1, .97, .88, A.on2);
    G.pt(ox + 1.32, oy + .58, oz + d * .58, 1.1, 1, .68, .22, .75);
  }

  if (A.s >= 1) {
    const sx = ox - 1.4, sz = oz - 1.2, sy = gy(sx, sz);
    for (let k = 0; k < 3; k++) {
      const a = k * 2.094 + .4;
      stick([sx + Math.cos(a) * .26, sy, sz + Math.sin(a) * .26], [sx, sy + .68, sz], .022, [.22, .22, .25]);
    }
    stick([sx - .18, sy + .64, sz - .14], [sx + .28, sy + .82, sz + .2], .038, [.78, .82, .88]);
    const px = sx + .65, pz = sz - .35, py = gy(px, pz);
    person(px, pz, COAT[1] || [.25, .28, .35], .9, py, Math.atan2(ez - pz, ex - px));
    if (A.s === 2 && !A.inScope) {
      const wv = Math.sin(t * 9) * .35;
      stick([px, py + .68, pz], [px - .24, py + .92 + wv * .12, pz - .18], .05, SKIN);
    }
  }

  // night landmark lights, so all five read brightly inside the 飞镜's telephoto reflection
  if (A.inScope && A.phase === 'mirror') {
    // 1. the Wabash bridge (105, 89): warm deck lamps
    const by = gy(105, 89) + 2.4;
    for (let k = -3; k <= 3; k++) G.pt(105 + k * 2.6, by, 89 + (k % 2 ? 1.4 : -1.4), 2.4, 1, .84, .48, .92);
    // 2. the bell tower (79, 86): a lit belfry (~10 up) and lamps at its foot
    const ty = gy(79, 86);
    G.pt(79, ty + 10.2, 86, 4.2, 1, .88, .55, .95);
    G.pt(79, ty + 1.8, 86, 2.8, 1, .82, .48, .8);
    // 3. the farmhouse (165.5, 142.5) and the red barn (166.5, 136): lit windows and a yard lamp
    const fy = gy(165.5, 142.5);
    G.pt(164.5, fy + 2.2, 141.0, 2.6, 1, .84, .45, .95);
    G.pt(166.6, fy + 2.2, 142.5, 2.6, 1, .84, .45, .95);
    G.pt(166.5, gy(166.5, 136) + 3.2, 136.0, 3.2, 1, .58, .28, .88);
    // 4. the soccer pitch (36..54, 62..76): four corner floodlights
    for (const px of [36.5, 53.5]) for (const pz of [62.5, 75.5]) G.pt(px, gy(px, pz) + 4.8, pz, 4.6, .92, .96, 1, .92);
  }

  // --- 3. Camera, fov and the circular eyepiece mask
  if (A.inScope && cam) {
    LF.fpFov = 11 - (innerWidth < innerHeight ? 80 : 64);
    if (!A._eyeEl && typeof document !== 'undefined') {
      const el = document.createElement('div'); el.id = 'lfScope';
      el.style.cssText = 'position:fixed;inset:0;pointer-events:none;background:radial-gradient(circle at 50% 50%,transparent 34%,rgba(4,6,10,.88) 38%,#030407 41%);';
      const cvEl = LF.renderer && LF.renderer.domElement;
      if (cvEl && cvEl.parentNode) cvEl.parentNode.insertBefore(el, cvEl.nextSibling);
      else document.body.appendChild(el);
      A._eyeEl = el;
    }
  } else {
    cleanupScope();
  }

  const wantPit = A.s === 0 ? -.13 : A.s === 1 ? (st > 19 ? .98 : .66) : .62;
  A.pit += (wantPit - A.pit) * Math.min(1, dt * .9);
  if (!A.inScope) {
    eye(ex, y + 1.28, ez, ex + Math.cos(A.pit) * 10, y + 1.28 + Math.sin(A.pit) * 10, ez);
  }

  // --- 4. The naked-eye 赋 sequence (A.s === 1, unchanged)
  if (A.s === 1) {
    const tw = k => .75 + .25 * Math.sin(t * 3 + k * 2.3);
    {
      const a = ease(cl((st - 2.8) / 1.6, 0, 1));
      if (a > 0) {
        [[0, 0], [.5, .25], [.95, .1], [1.35, .5], [1.6, 1.0], [1.15, 1.15], [.75, .75]].forEach((p, k) => {
          const q = sky(22 + p[0] * 1.5, 50 + p[1] * 1.5, RR);
          G.pt(q[0], q[1], q[2], k === 3 ? 6.5 : 5, .78, .87, 1, a * tw(k));
        });
        const q = sky(23.2, 50.8, RR);
        G.pt(q[0], q[1], q[2], 26, .5, .62, 1, a * .12);
      }
      if (st > 3.2 && st < 8.2) A.hud = '昴宿如未化之霜数粒。';
    }
    for (let j = 0; j < 2; j++) {
      const a = (st - 8.8 - j * 1.9) / .75;
      if (a > 0 && a < 1.3) {
        for (let k = 0; k < 16; k++) {
          const w = a - k * .028;
          if (w < 0 || w > 1) continue;
          const q = sky(lerp(-22 + j * 14, 26 + j * 22, w), lerp(34 + j * 6, 50 - j * 14, w), RR);
          G.pt(q[0], q[1], q[2], k ? 6.5 - k * .32 : 11, 1, .97, .9, (1 - k / 16) * Math.sin(Math.min(1, w) * Math.PI) * (1 - Math.max(0, a - 1) / .3));
        }
      }
    }
    if (st > 8.5 && st < 13) A.hud = '流星自轩辕而来。';
    {
      const a = (st - 13.3) / 6;
      if (a > 0 && a < 1) {
        const q = sky(lerp(150, 12, a), 28 + 44 * Math.sin(a * Math.PI), RR);
        G.pt(q[0], q[1], q[2], 7, 1, .96, .86, Math.sin(a * Math.PI) * .95);
      }
      if (st > 13.2 && st < 19) A.hud = '碧落之间，果有居者，与月为邻。';
    }
    {
      const a = ease(cl((st - 19.3) / 2, 0, 1));
      if (a > 0) {
        for (let k = -1; k < 2; k++) {
          const q = sky(8 + k * 1.1, 76 + k * .5, RR);
          G.pt(q[0], q[1], q[2], 18 - Math.abs(k) * 5, .62, .64, .72, a * .3);
        }
        A.hud = st < 22.8 ? '当顶有灰白一片，大如指甲。' : '其光之发也，人间尚无燧人。';
      }
    }
  }

  // --- 5. The eyepiece: phase A = 调镜 (steer the 飞镜's reflection onto five landmarks); phase B = the unscored four-target coda
  if (A.inScope) {
    const sx0 = ex + 4 - 1.4 - .22, sz0 = ez + 12 - 1.2 - .17, sy0 = gy(sx0, sz0) + .86;

    if (A.phase === 'mirror') {
      const LANDMARKS = [
        { id: 'bridge', x: 105, z: 89, y: gy(105, 89) + 2, name: '长桥', line: '镜中长桥灯火，横跨大河。' },
        { id: 'tower', x: 79, z: 86, y: gy(79, 86) + 8, name: '钟楼', line: '镜中钟楼孤耸，檐灯微明。' },
        { id: 'farm', x: 166, z: 140, y: gy(166, 140) + 2, name: '农舍', line: '镜中红仓农舍，窗灯未熄。' },
        { id: 'pitch', x: 45, z: 69, y: gy(45, 69) + 1, name: '球场', line: '镜中球场四灯，照彻青茵。' },
        { id: 'car', x: 142, z: 142, y: gy(142, 142) + 1, name: '吾车', line: '镜中双车倚野，灯影正是吾辈。' }
      ];

      A.mirrorT += dt;
      // hold the scope on the 飞镜 (az 6.9, alt 47) so the hex fills ~65% of the eyepiece
      const fAz = 6.9, fAlt = 47;
      const driftAz = Math.sin(t * .7) * .12, driftAlt = Math.cos(t * .6) * .10;
      const aimPt = sky(fAz + driftAz, fAlt + driftAlt, RR);
      eye(sx0, sy0, sz0, aimPt[0], aimPt[1], aimPt[2]);

      // one-finger drag steers the metasurface's reflection across the town
      if (GS.down && GS.moved) {
        A.vAimX = GS.dx * 95;
        A.vAimZ = GS.dy * 95;
      } else {
        A.vAimX *= Math.exp(-dt * 6.5);
        A.vAimZ *= Math.exp(-dt * 6.5);
      }
      A.aimX = cl(A.aimX + A.vAimX * dt, 24, 180);
      A.aimZ = cl(A.aimZ + A.vAimZ * dt, 48, 165);

      if (LF.feijing) {
        LF.feijing.scopeMode = true;
        LF.feijing.aim = { x: A.aimX, z: A.aimZ, y: gy(A.aimX, A.aimZ) + 2.5, fov: 6.5 };
      }

      // the nearest landmark not yet locked
      let nextLm = null, nextD = 1e9;
      for (const lm of LANDMARKS) {
        if (A.locked[lm.id]) continue;
        const d = Math.hypot(lm.x - A.aimX, lm.z - A.aimZ);
        if (d < nextD) { nextD = d; nextLm = lm; }
      }

      // an edge glint toward the next landmark, on a ring around the eyepiece's centre
      if (nextLm && GK) {
        const ang = Math.atan2(nextLm.z - A.aimZ, nextLm.x - A.aimX);
        const glintPt = sky(fAz + Math.cos(ang) * 4.5, fAlt - Math.sin(ang) * 4.5, RR);
        GK.marker(glintPt[0], glintPt[1], glintPt[2], nextLm.name, nextD < 10 * ezk ? '#8ff5b0' : '#ffd95e');
      }

      // a steady 0.35 s hold close enough (or a tap within range) locks the landmark
      const lockR = 9.5 * ezk;
      if (nextLm && nextD < lockR) {
        if (!(GS.down && GS.moved)) {
          A.aimX += (nextLm.x - A.aimX) * Math.min(1, dt * 4.5);
          A.aimZ += (nextLm.z - A.aimZ) * Math.min(1, dt * 4.5);
          A.holdT += dt;
        } else {
          A.holdT = 0;
        }
        if (TAP || A.holdT >= 0.35) {
          A.locked[nextLm.id] = true;
          A.lockedCount++;
          A.holdT = 0;
          A.aimX = nextLm.x; A.aimZ = nextLm.z; A.vAimX = 0; A.vAimZ = 0;
          A.label = nextLm.line;
          A.hud = nextLm.line;
          A.hint = '拖曳调镜 · 点或停稳定影（' + A.lockedCount + '/5）';
          if (LF.feijing) LF.feijing.lockFlash = 1.0;
          if (GK) GK.hit(A.lockedCount >= 5 ? 1.25 : 0.95, 'ting'); else sfx('ting', 0.75);
        }
      } else {
        A.holdT = 0;
        if (TAP) {
          if (GK) GK.miss('thud'); else sfx('thud', 0.55);
        }
      }

      // the mirror game ends when all five are locked or after 34 s -> the result, then the unscored coda
      if ((A.lockedCount >= 5 || A.mirrorT >= 34.0) && first('fin')) {
        const ok = A.lockedCount >= 4;
        const finLine = '飞镜悬空，宝鉴分明。';
        if (GK) {
          if (ok) GK.hit(1.15, 'cheer');
          GK.result({ key: 'stargaze', score: A.lockedCount, unit: '景', better: 'high', ok, line: finLine });
        }
        A.hud = `定影 ${A.lockedCount}/5 景 · ${finLine}`;
        A.phase = 'coda';
        A.codaT = 0;
        A.az = 199.5; A.alt = 51; A.vaz = 0; A.valt = 0;
        A.hint = '拖曳：再观四象（余韵）';
        if (LF.feijing) { LF.feijing.scopeMode = false; LF.feijing.aim = null; }
        A.dur = Math.max(A.dur || 0, t + 16.0);
      }
    } else {
      // --- phase B: the unscored four-target sky coda (M31, Pleiades, Jupiter and Mars in 轩辕, Saturn)
      A.codaT += dt;
      const CODA = [
        { id: 'm31', az: 199.5, alt: 51, line: '河汉之侧，星云如卵。' },
        { id: 'pleiades', az: 108, alt: 70.5, line: '昴宿如未化之霜数粒。' },
        { id: 'jupmars', az: -7.0, alt: 13.5, line: '岁星荧惑，并照轩辕。' },
        { id: 'saturn', az: 156, alt: 26, line: '镇星贯环，其倾微侧。' }
      ];
      const angSep = (az1, alt1, az2, alt2) => {
        const r1 = az1 * Math.PI / 180, p1 = alt1 * Math.PI / 180;
        const r2 = az2 * Math.PI / 180, p2 = alt2 * Math.PI / 180;
        const c1 = Math.cos(p1), c2 = Math.cos(p2);
        const dot = c1 * Math.cos(r1) * c2 * Math.cos(r2) + c1 * Math.sin(r1) * c2 * Math.sin(r2) + Math.sin(p1) * Math.sin(p2);
        return Math.acos(cl(dot, -1, 1)) * 180 / Math.PI;
      };

      if (GS.down && GS.moved) {
        A.vaz = -GS.dx * 78;
        A.valt = -GS.dy * 62;
      } else {
        A.vaz *= Math.exp(-dt * 5.5);
        A.valt *= Math.exp(-dt * 5.5);
      }
      A.az += A.vaz * dt;
      A.alt = cl(A.alt + A.valt * dt, 4, 84);

      let snapTg = null, snapD = 1e9;
      for (const tg of CODA) {
        const d = angSep(A.az, A.alt, tg.az, tg.alt);
        if (d < snapD) { snapD = d; snapTg = tg; }
      }
      if (snapTg && snapD < 8) {
        if (TAP) { A.az = snapTg.az; A.alt = snapTg.alt; A.vaz = 0; A.valt = 0; }
        else if (!(GS.down && GS.moved) && Math.hypot(A.vaz, A.valt) < 14) {
          const daz = ((snapTg.az - A.az + 540) % 360) - 180;
          const k = Math.min(1, dt * 3.8);
          A.az += daz * k; A.alt += (snapTg.alt - A.alt) * k;
        }
      }

      const caz = A.az + Math.sin(t * .7) * .25, calt = A.alt + Math.cos(t * .62) * .20;
      const aimPt = sky(caz, calt, RR);
      eye(sx0, sy0, sz0, aimPt[0], aimPt[1], aimPt[2]);

      if (angSep(caz, calt, 199.5, 51) < 9) {
        const q = sky(199.5, 51, RR), qL = sky(198.2, 50.65, RR), qR = sky(200.8, 51.35, RR);
        G.pt(qL[0], qL[1], qL[2], 14, .82, .8, .66, .28);
        G.pt(qR[0], qR[1], qR[2], 14, .82, .8, .66, .28);
        G.pt(q[0], q[1], q[2], 18, .9, .86, .72, .42);
        G.pt(q[0], q[1], q[2], 7.5, 1, .94, .82, .85);
      }
      if (angSep(caz, calt, 108, 70.5) < 10) {
        const haze = sky(108, 70.5, RR);
        G.pt(haze[0], haze[1], haze[2], 24, .52, .68, 1, .16);
        for (let k = 0; k < 38; k++) {
          const q = sky(108 + (hash2(k, 341) - .5) * 3.4, 70.5 + (hash2(k, 342) - .5) * 2.8, RR);
          G.pt(q[0], q[1], q[2], k < 7 ? 6.2 : 3.8, .74, .86, 1, (k < 7 ? 1 : .55) * (.78 + .22 * Math.sin(t * 3.4 + k * 1.9)));
        }
      }
      if (angSep(caz, calt, -7.0, 13.5) < 9) {
        const jq = sky(-7.0, 13.5, RR);
        G.pt(jq[0], jq[1], jq[2], 12, 1, .9, .72, .95);
        for (const [mr, r, g, b, sz] of [[-7.9, .86, .88, .95, 3.3], [2.7, 1, .86, .48, 3.6], [5.1, .84, .82, .74, 3.8], [13.2, .72, .7, .68, 3.2]]) {
          const mq = sky(-7.0 + mr * .11, 13.5 - mr * .02, RR);
          G.pt(mq[0], mq[1], mq[2], sz, r, g, b, .88);
        }
        const maq = sky(-8.35, 13.15, RR), rq = sky(-4.6, 14.6, RR);
        G.pt(maq[0], maq[1], maq[2], 6.2, 1, .46, .24, .88);
        G.pt(rq[0], rq[1], rq[2], 7.5, .76, .86, 1, .85);
      }
      if (angSep(caz, calt, 156, 26) < 9) {
        const sq = sky(156, 26, RR);
        G.pt(sq[0], sq[1], sq[2], 9.5, .98, .88, .64, .92);
        for (let k = -4; k <= 4; k++) {
          if (k === 0) continue;
          const rq = sky(156 + k * .24, 26 + k * .105, RR);
          G.pt(rq[0], rq[1], rq[2], 4.2, 1, .95, .78, .78);
        }
      }
      for (const tg of CODA) {
        if (angSep(caz, calt, tg.az, tg.alt) < 4.0) { A.hud = tg.line; break; }
      }
    }
  }
}
// (integration) the eyepiece mask and the 飞镜's scope state clear whenever 观星 leaves the eyepiece or ends early
(LF.onFrame = LF.onFrame || []).push(() => {
  const active = !!(LF.act && LF.act.m === 8 && LF.act.inScope);
  const el = document.getElementById('lfScope');
  if (el && !active) el.remove();
  if (!active && LF.feijing && (LF.feijing.scopeMode || LF.feijing.aim)) {
    LF.feijing.scopeMode = false;
    LF.feijing.aim = null;
  }
});

// ---------- 十二月 呵气: outside the old depot. The play is still on; then the doors open, and nobody goes home
function breath() {   // (Wave 4, Gemini Neon) two phases: wave in three guests as the doors open, then hold to fog the air under the lamp into a plume that brings the line
  const d = spots.depot || [123, 5.45, 81.5], by = d[1] - .45, t = A.t, dt = A.dt;
  const LP = [123.1, by + 2.5, 83.2], N2 = 12;
  const GK = LF.gameKit, ezk = GK ? GK.ease('breath') : 1;

  // --- 1. State and beats (0 the play ending, then the doors open; 1 wave in three guests; 2 hold to fog the plume; 3 the line)
  if (first('i')) {
    A.hint = '按住：呵气'; A.look = true;
    A.hud = '旧驿之戏，夜夜客满。';
    A.pf = []; A.cloud = 0; A.br = 0; A.gr = []; A.grCount = 0;
    A.nx = 0; A.hold = 0; A.open = 0; A.plume = 0; A.doorT = -9;
  }
  eye(125.1, by + 1.05, 86.2, 123.2, by + 1.35, 81);

  // your own breath: hold to exhale; it rises and gathers under the lamp
  const blowing = GS.down && GS.t > .16;
  if (blowing) {
    if (first('pf' + Math.floor(A.br))) sfx('puff');
    if (t > A.nx) {
      A.nx = t + .1;
      const p = vs((hash2(A.pf.length, 361) - .5) * .07, -.13, .44);
      A.pf.push([p[0], p[1], p[2], t, F[0], F[2]]);
    }
    A.hold = GS.t;
    if (A.s === 2) {
      A.plume = Math.min(1, A.plume + dt * .48 * ezk);
      A.cloud = Math.min(1, Math.max(A.cloud, .35 + A.plume * .65));
    }
  } else if (A.hold > .45) {
    A.br++;
    A.cloud = Math.min(1, A.cloud + .15);
    A.hold = 0;
  } else {
    A.hold = 0;
    if (A.s === 2) A.plume = Math.max(0, A.plume - dt * .08);
  }

  A.pf = A.pf.filter(p => t - p[3] < 3.6);
  for (const p of A.pf) {
    const a = t - p[3], w = ease(cl((a - .9) / 2.4, 0, 1));
    const px = lerp(p[0] + p[4] * a * .72, LP[0], w);
    const py = lerp(p[1] + a * .24, LP[1] - .5, w);
    const pz = lerp(p[2] + p[5] * a * .72, LP[2], w);
    Sm.pt(px, py, pz, .05 + a * .15 + w * .48, .96, .97, 1, .32 * (1 - a / 3.6));
  }

  if (A.s === 0) {
    for (const q of [.9, 3.1]) if (st > q && first('lg' + q)) sfx('laugh', .5);
    if ((A.br >= 1 && st > 2.4) || st > 4.2) {
      go(1);
      A.doorT = t;
      A.hint = '点人：招呼三位客（0/3）';
      A.hud = '';
    }
  } else if (A.s === 1) {
    if (st > .3 && first('dr')) { sfx('door'); sfx('cheer', .5); A.open = 1; }
    A.cloud = Math.min(1, A.cloud + dt * .025);
    if (A.grCount >= 3) {
      go(2);
      A.hint = '按住：灯下呵气成团';
      if (GK) GK.hit(1.0, 'cheer'); else sfx('cheer', .5);
    } else if (st > 14.5) {
      go(2);
      A.hint = '按住：灯下呵气成团';
    }
  } else if (A.s === 2) {
    A.cloud = Math.min(1, A.cloud + dt * .02);
    if (GK) {
      const pct = Math.round(A.plume * 100);
      GK.marker(LP[0], LP[1] - .35, LP[2], pct > 0 ? '呵气 ' + pct + '%' : '按住呵气', '#dceeff');
    }
    if (A.plume >= 1) {
      go(3); A.hint = '';
      if (GK) GK.hit(1.2, 'ting'); else sfx('ting', .7);
      if (GK) GK.result({ key: 'breath', score: A.grCount, unit: '/ 3 位', better: 'high', ok: A.grCount >= 3 && A.plume >= 1, line: '既散，犹恋恋不去，灯下呵气成团。' });
      A.hud = '既散，犹恋恋不去，灯下呵气成团。';
      end(5.5);
    } else if (st > 8.5) {
      go(3); A.hint = '';
      if (GK) GK.result({ key: 'breath', score: A.grCount, unit: '/ 3 位', better: 'high', ok: false, line: '既散，犹恋恋不去，灯下呵气成团。' });
      A.hud = '既散，犹恋恋不去，灯下呵气成团。';
      end(5.5);
    }
  } else {
    A.cloud = Math.min(1, A.cloud + dt * .04);
    A.hud = '既散，犹恋恋不去，灯下呵气成团。';
  }

  // --- 2. Depot post lamp, gathered breath cloud & gentle evening snow
  M.box(LP[0], by + 1.25, LP[2], .1, 2.5, .1, [.12, .12, .13]);
  M.box(LP[0], LP[1] + .1, LP[2], .26, .3, .26, [1, .82, .5]);
  M.box(LP[0], LP[1] + .29, LP[2], .34, .06, .34, [.12, .12, .13]);
  G.pt(LP[0], LP[1] + .1, LP[2], 2.6, 1, .8, .45, 1);
  G.pt(LP[0], LP[1], LP[2], 9.2, 1, .7, .35, .24);
  G.pt(LP[0], by + .15, LP[2], 11.2, 1, .68, .34, .22);
  G.pt(LP[0] - 1.2, by + .9, LP[2] - .6, 8, 1, .68, .34, .13);
  G.pt(LP[0] + 1.2, by + .9, LP[2] + .3, 8, 1, .68, .34, .13);

  // the breath gathering into a soft cloud under the lamp (fuller as the plume grows)
  const cloudAmt = Math.max(A.cloud, A.plume);
  for (let k = 0; k < 12; k++) {
    const a = k * .524 + t * .16, r = .28 + .55 * hash2(k, 362);
    const cx = LP[0] + Math.cos(a) * r + Math.sin(t * .4 + k) * .08;
    const cy = LP[1] - .52 + Math.sin(t * .65 + k) * .11 + hash2(k, 363) * .32;
    const cz = LP[2] + Math.sin(a) * r + Math.cos(t * .35 + k) * .08;
    Sm.pt(cx, cy, cz, (.48 + .9 * hash2(k, 364)) * (.25 + cloudAmt), .96, .97, 1, .56 * cloudAmt);
  }

  // Evening snow drifting down across the depot yard
  const snowA = .75 * sst(0, 6, t);
  for (let k = 0; k < 64; k++) {
    const v = fr(t * .09 + hash2(k, 321));
    const x = 119.5 + hash2(k, 322) * 9 + Math.sin(t * .5 + k) * .32;
    const z = 79.3 + hash2(k, 323) * 8;
    Sm.pt(x, by + (1 - v) * 6, z, .11, 1, 1, 1, snowA);
  }

  // --- 3. The depot doors open, warm light spills out, twelve guests step out; a tap greets one
  const dst = A.s >= 1 ? t - A.doorT : -1;
  if (A.s >= 1 && dst > .3) {
    const op = ease(cl((dst - .3) / .6, 0, 1));
    M.box(124, by + .78, 79.06, .8 * op, 1.56, .05, [1, .82, .5]);
    G.pt(124, by + .9, 79.3, 5.4, 1, .75, .4, .48 * op);

    const pos = [];
    for (let k = 0; k < N2; k++) {
      const a = k * .524 + .3, r = .95 + 1.5 * hash2(k, 324);
      let sx = LP[0] + Math.cos(a) * r, sz = LP[2] + Math.sin(a) * r * .8;
      if (Math.hypot(sx - 125.1, sz - 86.2) < 1.7) { sx -= 1.2; sz -= .9; }
      const v = ease(cl((dst - .8 - k * .45) / 2.6, 0, 1));
      const x = lerp(124, sx, v), z = lerp(79.5, sz, v);
      pos.push([x, z, v, sx, sz]);
    }
    A.gpos = pos; A.gby = by;   // (integration) for the 看一遍 fingertip, which taps a guest who has arrived

    if (TAP) {
      let b = -1, bd = .3 * ezk;
      pos.forEach((p, k) => {
        if (p[2] < 1) return;
        const q = ndc(p[0], by + .9, p[1]);
        if (q) {
          const dd = Math.hypot(q[0] - TAP.x, (q[1] - TAP.y) * .6);
          if (dd < bd) { bd = dd; b = k; }
        }
      });
      if (b >= 0) {
        const isNew = A.gr[b] === undefined;
        A.gr[b] = t;
        if (isNew && A.s === 1) {
          A.grCount = Math.min(3, A.grCount + 1);
          A.hint = '点人：招呼三位客（' + A.grCount + '/3）';
          if (GK) GK.hit(.85, 'laugh'); else sfx('laugh');
        } else sfx('laugh');
        A.cloud = Math.min(1, A.cloud + .08);
      }
    }
    if (A.s === 1 && GK) {   // a quiet marker over one guest who has arrived and not been greeted
      for (let k = 0; k < N2; k++) {
        const p = pos[k];
        if (p[2] >= 1 && A.gr[k] === undefined) { GK.marker(p[0], by + 1.32, p[1], '招呼', '#ffe28a'); break; }
      }
    }

    pos.forEach((p, k) => {
      if (dst < .8 + k * .45) return;
      const x = p[0], z = p[1];
      const on = x > 121.5 && x < 124.5 && z > 80.6 && z < 82.4;
      const yy = by + (on ? .45 : 0);
      const g = A.gr[k] !== undefined ? t - A.gr[k] : 99;
      const hi = g < 1.6;
      const mate = pos[k % 2 ? k - 1 : k + 1];
      const hd = hi
        ? Math.atan2(86.2 - z, 125.1 - x)
        : Math.atan2(mate[4] - p[4], mate[3] - p[3]);

      if (p[2] < 1) {
        person(x, z, COAT[k % 6], .9, yy, Math.atan2(p[4] - 79.5, p[3] - 124));
        return;
      }

      const hop = hi ? Math.abs(Math.sin(g * 7)) * .1 : 0;
      person(x, z, COAT[k % 6], .9, yy + hop, hd);
      if (hi) {
        M.box(
          x - Math.sin(hd) * .2,
          yy + hop + .98,
          z + Math.cos(hd) * .2,
          .08, .34, .08,
          COAT[k % 6]
        );
      }

      // Individual exhaled breath drifting toward the lamp
      const a = fr(t * .28 + k * .37 + (hi ? g : 0));
      const big = hi ? 1.8 : 1;
      const w = ease(cl((a - .35) / .65, 0, 1));
      Sm.pt(
        lerp(x + Math.cos(hd) * (.2 + a * .3), LP[0], w * .6),
        lerp(yy + .95 + a * .5, LP[1] - .5, w * .6),
        lerp(z + Math.sin(hd) * (.2 + a * .3), LP[2], w * .6),
        (.3 + a * .7) * big,
        .95, .96, 1,
        (1 - a) * .7
      );
    });
  }
}

// ---------- 一月 拨烬: the fire was banked for the night; at first light rake the ash off, and one breath brings it back
function rake() {   // (Wave 4, Gemini Neon) the cleared ash as a percentage; each 25% brightens the coals, at 100% an ember ring lights; then blow
  const px = 84.5, pz = 49.5, y = gy(px, pz), t = A.t, dt = A.dt;
  const GK = LF.gameKit, ezk = GK ? GK.ease('rake') : 1;

  // --- 1. State and beats (0 rake the ash, 25% at a time, until the ember ring lights; 1 hold to blow; 2 the fire alive again)
  if (first('i')) {
    A.hint = '来回拖：拨开灰（0%）'; A.look = false;
    A.rk = 0; A.bl = 0; A.clock = 7.5; A.pm = 0; A.sc = 0; A.blow = 0;
    A.tier = 0; A.pct = 0; A.auto = false;
  }
  {
    const up = A.s === 2 ? ease(cl((st - 4.5) / 2.6, 0, 1)) : 0;
    eye(
      83.4, y + .82 + .2 * up, 48.4,
      lerp(px, 87.8, up), y + .1 + 1.5 * up, lerp(pz, 52.8, up)
    );
  }

  let sx = Math.sin(t * 1.1) * .15;
  if (A.s === 0) {
    if (GS.down) {
      const dm = Math.max(0, GS.moved - A.pm);
      A.pm = GS.moved;
      A.rk += dm * .62 * ezk;   // (integration) slower than the old 1.55, so the four 25% steps come one stroke after another instead of all in one swipe
      A.sc += dm;
      sx = cl(GS.dx * 4, -1, 1);
      if (A.sc > .09) { A.sc = 0; sfx('scrape'); }
    } else {
      A.pm = 0;
      if (A.idle > 4.5) {   // (integration) only after 4.5 s with no touch: a lift between strokes is not idling
        A.auto = true;
        A.rk += dt * .32;
        sx = Math.sin(t * 5);
        if (fr(t * 1.6) < dt * 1.6) sfx('scrape');
      }
    }
    A.pct = Math.min(100, Math.floor(A.rk * 100));
    const newTier = Math.min(4, Math.floor(A.pct / 25));
    if (newTier > A.tier) {
      A.tier = newTier;
      if (!A.auto && GK) GK.hit(.75 + A.tier * .12, A.tier === 4 ? 'ting' : 'crack');
      else sfx(A.tier === 4 ? 'ting' : 'crack', .6);
    }
    A.hint = '来回拖：拨开灰（' + A.pct + '%）';
    if (GK) GK.marker(px, y + .28, pz, A.pct + '%', A.tier >= 3 ? '#ff9f43' : '#d8cfc0');
    if (A.rk >= 1) {
      A.rk = 1; A.pct = 100; A.tier = 4; go(1);
      A.hint = '按住：吹';
      A.hud = '余烬犹红。';
    }
  } else if (A.s === 1) {
    const playerHold = GS.down && GS.t > .1;
    const idleHold = !GS.down && A.idle > 5;
    if (idleHold) A.auto = true;
    const hold = playerHold || idleHold;
    A.blow += ((hold ? 1 : 0) - A.blow) * Math.min(1, dt * 8);
    if (hold) {
      A.bl += dt / 2.75;
      if (fr(t * 1.5) < dt * 1.5 || first('pf')) sfx('puff', .7);
    }
    if (A.bl >= 1) {
      go(2); A.hint = ''; A.look = true;
      A.hud = '一吹复燃。';
      if (!A.auto && GK) GK.hit(1.25, 'whoosh'); else sfx('whoosh');
      end(12);
    }
  } else {
    A.bl = 1;
    A.blow *= Math.exp(-dt * 4);
    A.clock = lerp(7.5, 8.45, ease(cl(st / 10, 0, 1)));
    if (st > 5.5 && first('fin')) {
      if (GK) GK.result({ key: 'rake', score: A.pct, unit: '%', better: 'high', ok: !A.auto && A.pct >= 100, line: '先人薪尽，其火犹传。' });
      A.hud = '先人薪尽，其火犹传。';
    }
    if (hash2(Math.floor(t * 3), 331) > .65 && first('cr' + Math.floor(t * 3))) sfx('crack', .5);
  }

  const rk = A.rk, bl = A.bl, br = A.s === 1 && A.blow > .2 ? .5 + .5 * Math.sin(t * 5) : 0;
  const tierBoost = A.tier * .25;

  // --- 2. Stone ring, ash bed, coals that brighten a step at a time, the ember ring, the poker
  for (let k = 0; k < 8; k++) {
    const a = k * .785;
    M.box(px + Math.cos(a) * .66, y + .09, pz + Math.sin(a) * .66, .3, .18, .22, STONE, a + 1.57);
  }
  M.box(px, y + .02, pz, 1.1, .04, 1.1, [.08, .08, .08]);

  for (let k = 0; k < 10; k++) {
    const a = hash2(k, 341) * TAU;
    const r = .08 + hash2(k, 342) * .3;
    const e = Math.max(rk, tierBoost) * (.45 + .55 * hash2(k, 343));
    const hot = Math.min(1, e * (.55 + .45 * bl + .3 * br));
    const cx = px + Math.cos(a) * r, cz = pz + Math.sin(a) * r;
    M.box(cx, y + .06, cz, .13, .07, .11, [lerp(.14, 1, hot), lerp(.05, .22 + .35 * bl, hot), lerp(.04, .05 + .1 * bl, hot)], a);
    G.pt(cx, y + .11, cz, .92 + bl + tierBoost * .35, 1, .3 + .25 * bl, .08, hot * (.38 + .45 * bl + .2 * br) * (.8 + .2 * Math.sin(t * 6 + k)));
  }
  if (A.tier >= 4) {   // the glowing ember ring, once the ash is all cleared
    const patPulse = .72 + .28 * Math.sin(t * 5.2);
    for (let k = 0; k < 8; k++) {
      const a = k * .785 + .25, r = .26;
      G.pt(px + Math.cos(a) * r, y + .12, pz + Math.sin(a) * r, .42 + bl * .25, 1, .52 + .2 * bl, .12, .75 * patPulse);
    }
    G.pt(px, y + .13, pz, .55 + bl * .3, 1, .68, .18, .85 * patPulse);
  }

  for (let k = 0; k < 16; k++) {
    const a = hash2(k, 344) * TAU;
    const r = .06 + hash2(k, 345) * .34;
    const o = rk * (.2 + .32 * hash2(k, 346));
    const ashTone = k % 3 ? [.6, .6, .61] : [.74, .74, .75];
    M.box(
      px + Math.cos(a) * (r + o), y + .1 - .03 * rk, pz + Math.sin(a) * (r + o),
      .2 * (1 - .35 * rk), .07 * (1 - .5 * rk), .17 * (1 - .35 * rk),
      ashTone, a
    );
  }

  {
    const h = vs(.26, -.25, .48);
    const tip = [px + R[0] * sx * .42 - F[0] * .05, y + .1, pz + R[2] * sx * .42 - F[2] * .05];
    if (A.s < 2) {
      stick(h, tip, .024, [.12, .12, .13]);
      M.box(h[0], h[1], h[2], .065, .07, .065, [.3, .2, .16]);
    }
    if (A.s === 0 && GS.down && Math.abs(sx) > .1) {
      Sm.pt(tip[0], y + .2, tip[2], .48, .62, .62, .63, .3);
    }
  }

// --- 3. Sparks while fanning/blowing, then rekindled logs, flames, smoke, chimneys & morning runner
  if (A.s >= 1) {
    const n = Math.floor(bl * 8) + (br > 0 ? 5 : 0);
    for (let k = 0; k < n; k++) {
      const v = fr(t * (1.1 + hash2(k, 347)) + k * .37);
      G.pt(
        px + Math.sin(k + t) * .25 + v * .3 * Math.sin(k),
        y + .15 + v * (.7 + .9 * bl),
        pz + Math.cos(k * 2) * .25,
        .2, 1, .6, .16, (1 - v) * .8
      );
    }
  }

  if (A.s === 2) {
    const f = ease(cl(st / 2, 0, 1));
    M.box(px, y + .2, pz, .8, .15, .17, WOOD, .5);
    M.box(px, y + .3, pz, .75, .14, .16, [.4, .28, .17], -.6);
    for (let k = 0; k < 9; k++) {
      const v = fr(t * 1.6 + k * .21);
      G.pt(
        px + Math.sin(t * 9 + k) * .24 * (1 - v * .6),
        y + .3 + v * (.3 + .42 * f),
        pz + Math.cos(t * 7 + k * 2) * .24 * (1 - v * .6),
        1.0 * (1 - v * .5) * f, 1, .42 + .25 * hash2(k, 348), .08, .5
      );
    }
    G.pt(px, y + .3, pz, 4, 1, .45, .12, .08 * f);

    for (let k = 0; k < 6; k++) {
      const v = fr(t * .3 + k / 6);
      Sm.pt(px + Math.sin(k) * .2, y + .8 + v * 6, pz, .6 + v * 2, .62, .6, .58, .28 * (1 - v));
    }

    // Neighbouring chimneys start smoking one by one
    LF.chim.forEach((c, i) => {
      if (Math.hypot(c[0] - px, c[2] - pz) > 13) return;
      const on = ease(cl((st - 1.5 - (i % 5) * .9) / 2, 0, 1));
      for (let k = 0; k < 4; k++) {
        const v = fr(t * .16 + k / 4 + i * .13);
        Sm.pt(c[0] + v * 1.2, c[1] + .4 + v * 5, c[2], 1 + v * 2.2, .86, .86, .88, .32 * on * (1 - v));
      }
    });

    // An early winter runner passes along the lane with a cold-air breath puff
    if (st > 5 && st < 11) {
      const x = lerp(80, 94, (st - 5) / 6), a = fr(t * 1.4);
      person(x, 52.4, COAT[2], .95, gy(x, 52.4), 0);
      Sm.pt(
        x + .35 + a * .2,
        gy(x, 52.4) + .95 + a * .3,
        52.4,
        .22 + a * .4, .95, .96, 1, .5 * (1 - a)
      );
    }
  }
}

// ---------- 二月 滑橇: down the packed run on the west bluff and out across the frozen bog
function sled() {   // (Wave 4, Gemini Neon) after the push-off, lean into three speed strips on the snow banks; the distance and time at the stop
  const CH = LF.chute, t = A.t, dt = A.dt, hY = LF.chuteY;
  const GK = LF.gameKit, ezk = GK ? GK.ease('sled') : 1;
  const RED2 = [.78, .16, .13], SK = [[31, 42.3], [33.5, 46.2]];
  const STRIPS = [
    { x: 12.2, z: CH.z - 1.4 },
    { x: 16.8, z: CH.z + 1.4 },   // (integration) spaced out along the longer chute (it runs to x 26.5)
    { x: 21.6, z: CH.z - 1.35 }
  ];
  const kd = (x, z) => kind[I(cl(Math.floor(x), 0, LF.N - 1), cl(Math.floor(z), 0, LF.N - 1))];

  // --- 1. State and steering (push forward to launch; lean into the three snow-bank speed strips)
  if (first('i')) {
    A.hint = '向前拖：蹬出去'; A.look = false;
    A.x = 8.25; A.z = CH.z; A.v = 0; A.vz = 0;
    A.th = 0; A.roll = 0; A.wind = 0; A.air = -9;
    A.hit = [0, 0]; A.bump = -9;
    A.sHit = [0, 0, 0]; A.stripsHit = 0; A.t0 = 0; A.dist = 0; A.runTime = 0;
    A.strips = STRIPS;
  }
  const sx = GS.down ? cl(GS.dx * 4, -1, 1) : 0;

  if (A.s === 0) {
    if ((REL && REL.dy < -.04) || TAP || st > 5.5) {
      go(1); A.t0 = t; A.v = 1.75; A.hint = '左右拖：贴雪岸加速带';
      sfx('swish'); sfx('cheer', .5);
    }
  } else if (A.s === 1) {
    if (A.x < CH.x1) {
      A.v += (A.x > CH.x0 ? 3.35 : .85) * dt;
      A.x += A.v * dt;
      A.vz += (sx * 7.6 - A.vz) * Math.min(1, dt * 6.5);   // (integration) a firmer lean: at chute speed the old 4.8 could not swing bank to bank between strips
      A.z += A.vz * dt * cl(A.v / 3, 0, 1);
      A.th = Math.atan2(A.vz * .3, Math.max(1, A.v));
      const lim = CH.hw - .55;
      if (Math.abs(A.z - CH.z) > lim) {
        A.z = CH.z + Math.sign(A.z - CH.z) * lim;
        if (Math.abs(A.vz) > 1) { A.shk = .05; sfx('thud', .5); }
        A.vz *= -.3;
      }
      for (let k = 0; k < STRIPS.length; k++) {   // the three speed strips
        const sp = STRIPS[k];
        if (!A.sHit[k] && Math.abs(A.x - sp.x) < 1.15 && Math.abs(A.z - sp.z) < .88 * ezk) {
          A.sHit[k] = t; A.stripsHit++;
          A.v = Math.min(12.5, A.v + 1.65);
          if (GK) GK.hit(1.05, 'whoosh'); else sfx('whoosh');
          A.hud = '加速带 ' + A.stripsHit + '/3';
        }
      }
      if (A.air < -1 && A.x > 17.2 && A.x < 18 && A.z > CH.z + .2) {
        A.air = t; sfx('swish');
      }
    } else {
      if (first('ice')) { sfx('thud', .4); A.shk = .03; }
      A.th += sx * 1.5 * dt;
      A.v = Math.max(0, A.v - (2.25 + A.v * .15) * dt);
      if (kd(A.x + Math.cos(A.th) * 1.8, A.z + Math.sin(A.th) * 1.8) !== K.BOG) {
        let d = Math.atan2(44 - A.z, 28 - A.x) - A.th;
        d = Math.atan2(Math.sin(d), Math.cos(d));
        A.th += Math.sign(d) * Math.min(Math.abs(d), 3.4 * dt);
        if (t - A.bump > 1.5) { A.bump = t; sfx('rustle', .6); }
      }
      const nx = A.x + Math.cos(A.th) * A.v * dt, nz = A.z + Math.sin(A.th) * A.v * dt;
      if (kd(nx, nz) === K.BOG) { A.x = nx; A.z = nz; }
      else A.v *= 1 - Math.min(1, dt * 4);
      if (A.v < .4) {
        A.v = 0;
        A.dist = Math.round((A.x - 8.25) * 10) / 10;
        A.runTime = Math.round((t - A.t0) * 10) / 10;
        go(2); A.hint = ''; end(6.5);
      }
    }
    if (A.air > 0 && t - A.air > .62) { A.air = -9; A.shk = .07; sfx('thud'); }
    SK.forEach((p, k) => {
      if (!A.hit[k] && Math.hypot(A.x - p[0], A.z - p[1]) < 1.15) {
        A.hit[k] = t; sfx('laugh');
      }
    });
  } else {
    if (st > 1.3 && first('fin')) {
      sfx('cheer', .5);
      const line = '童子之橇，磨西坡光可鉴人。';
      if (GK) GK.result({ key: 'sled', score: A.dist, unit: '米', better: 'high', ok: A.stripsHit >= 2, line });
      A.hud = line + '（' + A.dist + ' 米 · ' + A.runTime + ' 秒）';
    }
    if (st > 2) A.look = true;
  }

  // --- 2. FOV, lean roll & first-person eye
  A.wind = cl(A.v / 9, 0, 1);
  LF.fpFov = 12 * A.wind;
  A.roll += ((A.s === 1 ? -sx * .16 * cl(A.v / 4, 0, 1) : 0) - A.roll) * Math.min(1, dt * 5);
  LF.fpRoll = A.roll;

  const air = A.air > 0 ? Math.sin((t - A.air) / .62 * Math.PI) * .55 : 0;
  const x = A.x, z = A.z, sy = hY(x) + air;
  const pitch = x < CH.x1 ? Math.atan2(hY(x + 1) - hY(x), 1) : 0;
  let yaw = A.th;
  if (A.s === 2) {
    let d = Math.atan2(CH.z - z, 16 - x) - A.th;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    yaw = A.th + d * ease(cl(st / 2, 0, 1));
  }
  const c = Math.cos(yaw), n = Math.sin(yaw), back = A.s === 2 ? ease(cl(st / 2, 0, 1)) : 0;
  const lookY = lerp(
    hY(x + Math.cos(A.th) * 3.2) + air * .6 + .3,
    sy + .64 + Math.tan(Math.atan2(hY(15) + .8 - sy - .64, Math.hypot(15 - x, CH.z - z))) * 4,
    back
  );
  eye(x - Math.cos(A.th) * .2, sy + .64 + Math.sin(t * 31) * .012 * A.wind, z - Math.sin(A.th) * .2, x + c * 4, lookY, z + n * 4);

  // --- 3. Sled nose, tow lines, compact phone-sized mittens & snow/ice spray
  if (A.s < 2 || st < 1) {
    const ct = Math.cos(A.th), nt = Math.sin(A.th);
    const nx = x + ct * .62, nz = z + nt * .62, ny = hY(nx) + air + .1;
    M.box(nx, ny, nz, .55, .07, .46, RED2, -A.th, 0, pitch);
    M.box(nx + ct * .3, ny + .09 + pitch * .3, nz + nt * .3, .07, .2, .46, RED2, -A.th, 0, pitch);
    for (const d of [-1, 1]) {
      const h = vs(d * .21, -.31, .52);
      M.box(h[0], h[1], h[2], .055, .055, .062, [.2, .32, .62]);
      stick(h, [nx + ct * .28 - nt * d * .2, ny + .12, nz + nt * .28 + ct * d * .2], .018, [.8, .75, .6]);
    }
  }
  if (A.s === 1 && A.v > 2) {
    const carve = Math.abs(sx) > .2 ? -Math.sign(sx) : 0;
    for (let k = 0; k < 5; k++) {
      const spx = x - Math.cos(A.th) * (.3 + k * .34);
      const spz = z - Math.sin(A.th) * (.3 + k * .34) + (carve ? carve * (.3 + k * .15) : Math.sin(k * 2) * .3);
      Sm.pt(spx, sy + .2 + k * .08, spz, 1 + k * .28, .95, .97, 1, .34 * (1 - k / 5) * A.wind * (carve ? 1.65 : 1));
    }
  }

// --- 4. The three snow-bank speed strips (the next one marked), tracks, the kicker, the spectators, the skaters
  let nextS = -1;
  for (let k = 0; k < STRIPS.length; k++) {
    if (!A.sHit[k] && A.x < STRIPS[k].x + .8) { nextS = k; break; }
  }
  for (let k = 0; k < STRIPS.length; k++) {
    const sp = STRIPS[k], spY = hY(sp.x) + .05;
    const spPitch = Math.atan2(hY(sp.x + 1) - hY(sp.x), 1);
    const done = !!A.sHit[k];
    M.box(sp.x, spY, sp.z, 1.9, .05, .95, done ? [.62, .96, .82] : [.55, .86, 1], 0, 0, spPitch);
    for (let q = -1; q <= 1; q++) G.pt(sp.x + q * .55, spY + .12, sp.z, .38, done ? .65 : .72, .95, 1, done ? .4 : .82);
    if (k === nextS && A.s === 1 && GK) GK.marker(sp.x, spY + .5, sp.z, '加速带', '#8be6ff');
  }

  for (let k = 0; k < 32; k++) {
    const X = (Math.floor(x / 1.6) + (k % 6) - 1) * 1.6 + hash2(k, 351) * .9;
    const Z = x < CH.x1
      ? CH.z + (hash2(Math.floor(X * 3), 352) - .5) * 5
      : (Math.floor(z / 1.6) + Math.floor(k / 6) - 2) * 1.6 + hash2(k + Math.floor(X), 353) * .9;
    if (X < CH.x1 || kd(X, Z) === K.BOG) {
      M.box(X, hY(X) + .02, Z, .14, .03, .1, [.8, .85, .92], k);
    }
  }

  // Sideline snow kicker on one side of the run
  M.box(17.6, hY(17.6) + .16, CH.z + 1.5, .9, .34, 2, SNOW, 0, 0, Math.atan2(hY(18.6) - hY(17.6), 1) + .35);

  // Spectators cheering along the run & two starters at the top
  for (let k = 0; k < 6; k++) {
    const kx = 10 + k * 2.9, kz = CH.z + (k % 2 ? 1 : -1) * (CH.hw + .6);
    cheerer(kx, kz, COAT[k % 6], .72, hY(kx) + .3, Math.atan2(z - kz, x - kx), k);
  }
  for (let k = 0; k < 2; k++) {
    person(6.6 + k * .5, CH.z + (k ? 1.3 : -1.2), SHIRT[k + 2], .72, gy(7, CH.z));
  }

  // Skaters out on the ice (hop & veer slightly if your sled passes close)
  SK.forEach((p, k) => {
    const hitAge = A.hit[k] ? t - A.hit[k] : 99;
    const hop = hitAge < .6 ? Math.max(0, Math.sin((hitAge / .6) * Math.PI)) * .42 : 0;
    const dodge = hitAge < 1.2 ? (k % 2 ? .85 : -.85) * Math.min(1, hitAge * 2) : 0;
    const a = t * .9 + k * 2;
    const skx = p[0] + Math.cos(a) * .5;
    const skz = p[1] + Math.sin(a) * .5 + dodge;
    person(skx, skz, COAT[k + 2], .8, hY(30) - .06 + hop, a + 1.57);
  });

  // --- 5. Run-out ice glints, follow-up sledders & closing line
  if (A.s === 2) {
    for (let k = 0; k < 14; k++) {
      const X = CH.x0 + .5 + k * .95;
      const sp = Math.max(0, Math.sin(t * 2.2 + k * 1.9));
      const gz = CH.z + (hash2(k, 353) - .5) * 4.2;
      G.pt(X, hY(X) + .1, gz, 1.2, .95, .98, 1, sp * sp * .82);
    }
    for (let k = 0; k < 2; k++) {
      const startT = .6 + k * 1.4;
      if (st > startT) {
        const v = fr((st - startT) / 3.4);
        const X = lerp(8.6, 31, v * v * .5 + v * .5);
        const Z = CH.z + (k ? 1.2 : -1.1);
        const sPitch = Math.atan2(hY(X + 1) - hY(X), 1);
        M.box(X, hY(X) + .1, Z, .8, .14, .42, SHIRT[k + 4], 0, 0, sPitch);
        person(X, Z, COAT[k + 1], .7, hY(X) + .15);
      }
    }
  }
}

// ---------- World February skiers & persistent snow tracks (Part 3)
function worldSkiers(time, target) {
  const snow = E.snow !== undefined ? E.snow : E.S;
  if (E.m !== 11 || snow < 0.2) return;
  const S = skiData();
  let W = worldSkiers._w;
  if (!W) { // One-time cache of track segments and 8 skier definitions
    const segs = [], tmp = {};
    const addXC = (tr, step) => { // Twin classic XC grooves along closed loops
      for (let s = 0; s < tr.len; s += step) {
        S.sample(tr, s, tmp);
        const rx = -tmp.tz, rz = tmp.tx;
        for (let d = -1; d <= 1; d += 2) {
          const x = tmp.x + rx * d * 0.14, z = tmp.z + rz * d * 0.14;
          segs.push([x, S.trackY(x, z), z, step * 0.96, 0.1, -tmp.th, tmp.pitch]);
        }
      }
    };
    addXC(S.bog, 2.2); addXC(S.golf, 2.4); addXC(S.woods, 2.6);
    for (let lane = 0; lane < 2; lane++) { // Two sinusoidal S-carve ribbons down the west bluff
      for (let s = 1.2; s < S.dh.len - 1.5; s += 1.6) {
        S.sample(S.dh, s, tmp);
        const ph = s * 0.34 + lane * 2.4, off = Math.sin(ph) * 1.65;
        const dOff = Math.cos(ph) * 1.65 * 0.34, rx = -tmp.tz, rz = tmp.tx;
        const x = tmp.x + rx * off, z = tmp.z + rz * off;
        segs.push([x, S.trackY(x, z), z, 1.55, 0.16, -(tmp.th + Math.atan2(dOff, 1)), tmp.pitch]);
      }
    }
    const skiers = [
      // Downhill bluff skiers: [kind(0=dh,1=xc), track, speed, phase, coatIdx, carveAmp]
      [0, S.dh, 3.6, 0.0, 0, 1.7], [0, S.dh, 3.2, 0.36, 1, -1.5], [0, S.dh, 3.9, 0.71, 2, 1.35],
      // Cross-country skiers: Bog (2), Golf Course (2), West Woods (1)
      [1, S.bog, 1.75, 0.1, 3, 0], [1, S.bog, 1.55, 0.58, 4, 0],
      [1, S.golf, 1.85, 0.2, 1, 0], [1, S.golf, 1.65, 0.72, 5, 0],
      [1, S.woods, 1.5, 0.35, 2, 0]
    ];
    const coats = [
      [0.82, 0.2, 0.18], [0.18, 0.42, 0.78], [0.22, 0.56, 0.38],
      [0.86, 0.54, 0.16], [0.58, 0.24, 0.64], [0.24, 0.58, 0.68]
    ];
    W = worldSkiers._w = {
      segs, skiers, coats, p: {},
      TRK: [0.76, 0.83, 0.92], SKI: [0.16, 0.28, 0.52], POLE: [0.22, 0.24, 0.28]
    };
  }

  const fp = LF.fp, fx = fp ? (fp.x !== undefined ? fp.x : fp[0]) : 1e9, fz = fp ? (fp.z !== undefined ? fp.z : fp[2]) : 1e9;
  const near = (x, z, r2) => ((x - target.x) ** 2 + (z - target.z) ** 2 < r2) || ((x - fx) ** 2 + (z - fz) ** 2 < r2);
  const inSkiAct = typeof A !== 'undefined' && A && A.kind === 'ski' && fp;

  // Persistent snow tracks (culled to 60 units from overview target or first-person eye)
  let boxN = 0;
  for (let i = 0; i < W.segs.length && boxN < 160; i++) {
    const g = W.segs[i];
    if (!near(g[0], g[2], 3600)) continue;
    boxN++;
    M.box(g[0], g[1], g[2], g[3], 0.03, g[4], W.TRK, g[5], 0, g[6]);
  }

  // World skiers out during daylight and early dusk
  if (E.dayl <= 0.08) return;
  for (let i = 0; i < W.skiers.length; i++) {
    const sk = W.skiers[i], isXC = sk[0] === 1, tr = sk[1];
    if (inSkiAct && !isXC) continue; // Keep bluff lane clear while player is actively skiing it
    let x, z, y, th, pitch, roll = 0, carve = 0;
    if (!isXC) {
      const cyc = tr.len + 7.0; // Brief pause behind crest trees before next run
      const s = (time * sk[2] + sk[3] * cyc) % cyc;
      if (s > tr.len) continue;
      S.sample(tr, s, W.p);
      const ph = s * 0.34 + i * 2.1, off = Math.sin(ph) * sk[5], dOff = Math.cos(ph) * sk[5] * 0.34;
      x = W.p.x - W.p.tz * off; z = W.p.z + W.p.tx * off; y = S.y(x, z);
      th = W.p.th + Math.atan2(dOff, 1); pitch = W.p.pitch; carve = dOff; roll = cl(dOff * 0.35, -0.25, 0.25);
    } else {
      const s = (time * sk[2] + sk[3] * tr.len) % tr.len;
      S.sample(tr, s, W.p);
      x = W.p.x; z = W.p.z; y = W.p.y; th = W.p.th; pitch = W.p.pitch;
    }
    if (!near(x, z, 4200)) continue;

    const ct = Math.cos(th), nt = Math.sin(th), rx = -nt, rz = ct;
    const stride = isXC ? Math.sin(time * 2.6 + i * 1.9) : 0;
    person(x, z, W.coats[sk[4]], 0.84, y, th);
    for (let d = -1; d <= 1; d += 2) { // Twin skis + angled ski poles
      const fwd = isXC ? d * stride * 0.24 : 0;
      M.box(x + ct * fwd + rx * d * 0.13, y + 0.04, z + nt * fwd + rz * d * 0.13, 0.92, 0.04, 0.1, W.SKI, -th, roll, pitch);
      const pFwd = isXC ? -d * stride * 0.22 : -0.18, pTilt = isXC ? -d * stride * 0.45 : -0.55;
      M.box(x + ct * pFwd + rx * d * 0.34, y + 0.44, z + nt * pFwd + rz * d * 0.34, 0.03, 0.78, 0.03, W.POLE, -th, 0, pTilt);
    }
    if (!isXC && Math.abs(carve) > 0.36 && ((time * 10 + i * 3) | 0) % 2 === 0) { // Subtle downhill carve puff
      const out = -Math.sign(carve);
      Sm.pt(x + rx * out * 0.32 - ct * 0.3, y + 0.16, z + rz * out * 0.32 - nt * 0.3, 0.65, 0.95, 0.97, 1, 0.22);
    }
  }
}
LF.outdoorDraw = LF.outdoorDraw || []; LF.outdoorDraw.push(function (E0, time, target) { if (!LF.act || LF.act.ride) worldSkiers(time, target); });   // (integration) skiers and their tracks all February

// (Gemini Neon, ski round 1, chat e0cf89bc5111a26e) February skiing: the shared geometry, then the game
// ---------- Shared February ski geometry, smooth heights & spline courses (Part 1)
function skiData() {
  if (skiData._d) return skiData._d;
  const N = LF.N || 176, BOG = typeof K !== 'undefined' ? K.BOG : 2;
  const CH = LF.chute || { z: 44, hw: 2.8, x0: 9, x1: 22 };
  const kd = (x, z) => kind[I(cl(Math.floor(x), 0, N - 1), cl(Math.floor(z), 0, N - 1))];
  const bogY = () => (LF.kit && LF.kit.bogY) ? LF.kit.bogY() : (LF.chuteY ? LF.chuteY(30) : gy(30, 44));
  const rawY = (x, z) => kd(x, z) === BOG ? bogY() : gy(x, z);

  // Bilinear cell-centre height so skis glide smoothly over integer voxel steps
  const bilerpY = (x, z) => {
    const fx = cl(x - 0.5, 0, N - 1.001), fz = cl(z - 0.5, 0, N - 1.001);
    const i0 = Math.floor(fx), j0 = Math.floor(fz), u = fx - i0, v = fz - j0;
    const h00 = rawY(i0 + 0.5, j0 + 0.5), h10 = rawY(i0 + 1.5, j0 + 0.5);
    const h01 = rawY(i0 + 0.5, j0 + 1.5), h11 = rawY(i0 + 1.5, j0 + 1.5);
    return lerp(lerp(h00, h10, u), lerp(h01, h11, u), v);
  };

  // Extra 4-tap smoothing off the flat bog keeps bluff/fairway slopes silky in first-person
  const y = (x, z) => {
    if (kd(x, z) === BOG) return bogY();
    const c = bilerpY(x, z);
    return c * 0.52 + (bilerpY(x + 0.8, z) + bilerpY(x - 0.8, z) + bilerpY(x, z + 0.8) + bilerpY(x, z - 0.8)) * 0.12;
  };
  const trackY = (x, z) => Math.max(rawY(x, z), y(x, z)) + 0.03; // Keeps snow tracks visible above voxel ledges

  // Bake Catmull-Rom spline into uniform arc-length Float32Arrays
  const bake = (pts, closed, step) => {
    const M = pts.length, segs = closed ? M : M - 1, sub = 14, raw = [];
    const at = (k) => pts[closed ? ((k % M) + M) % M : cl(k, 0, M - 1)];
    let tot = 0;
    for (let i = 0; i < segs; i++) {
      const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
      for (let j = 0; j < sub; j++) {
        const t = j / sub, t2 = t * t, t3 = t2 * t;
        const px = 0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
        const pz = 0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
        if (raw.length) tot += Math.hypot(px - raw[raw.length - 1][0], pz - raw[raw.length - 1][1]);
        raw.push([px, pz, tot]);
      }
    }
    const endP = closed ? pts[0] : pts[M - 1];
    tot += Math.hypot(endP[0] - raw[raw.length - 1][0], endP[1] - raw[raw.length - 1][1]);
    raw.push([endP[0], endP[1], tot]);
    const n = Math.max(4, Math.floor(tot / step)) + (closed ? 0 : 1);
    const effStep = tot / (closed ? n : n - 1);
    const sx = new Float32Array(n), sz = new Float32Array(n), sy = new Float32Array(n);
    const tx = new Float32Array(n), tz = new Float32Array(n), pitch = new Float32Array(n);
    let r = 0;
    for (let i = 0; i < n; i++) {
      const targetS = i * effStep;
      while (r < raw.length - 2 && raw[r + 1][2] < targetS) r++;
      const a = raw[r], b = raw[r + 1], f = b[2] > a[2] ? (targetS - a[2]) / (b[2] - a[2]) : 0;
      sx[i] = lerp(a[0], b[0], f); sz[i] = lerp(a[1], b[1], f); sy[i] = y(sx[i], sz[i]);
    }
    for (let i = 0; i < n; i++) {
      const p = closed ? (i - 1 + n) % n : Math.max(0, i - 1);
      const q = closed ? (i + 1) % n : Math.min(n - 1, i + 1);
      const dx = sx[q] - sx[p], dz = sz[q] - sz[p], d = Math.hypot(dx, dz) || 1;
      tx[i] = dx / d; tz[i] = dz / d; pitch[i] = Math.atan2(sy[q] - sy[p], d);
    }
    return { n, len: tot, step: effStep, closed, x: sx, z: sz, y: sy, tx, tz, pitch };
  };

  // Zero-allocation point lookup along any baked track at arc-length s
  const sample = (tr, s, out) => {
    const ss = tr.closed ? ((s % tr.len) + tr.len) % tr.len : cl(s, 0, tr.len);
    const f = ss / tr.step, i0 = Math.min(tr.n - 1, Math.floor(f)), a = f - i0;
    const i1 = tr.closed ? (i0 + 1) % tr.n : Math.min(tr.n - 1, i0 + 1);
    const ttx = lerp(tr.tx[i0], tr.tx[i1], a), ttz = lerp(tr.tz[i0], tr.tz[i1], a), tl = Math.hypot(ttx, ttz) || 1;
    out.s = ss; out.idx = i0; out.x = lerp(tr.x[i0], tr.x[i1], a); out.z = lerp(tr.z[i0], tr.z[i1], a);
    out.y = lerp(tr.y[i0], tr.y[i1], a); out.tx = ttx / tl; out.tz = ttz / tl;
    out.th = Math.atan2(out.tz, out.tx); out.pitch = lerp(tr.pitch[i0], tr.pitch[i1], a);
    return out;
  };

  // Local window projection onto a track (signed lat > 0 is right-hand side of heading)
  const nearest = (tr, px, pz, hint, out) => {
    let best = 0, bestD2 = 1e9;
    const lo = hint < 0 ? 0 : hint - 8, hi = hint < 0 ? tr.n - 1 : hint + 18;
    for (let k = lo; k <= hi; k++) {
      const i = tr.closed ? ((k % tr.n) + tr.n) % tr.n : cl(k, 0, tr.n - 1);
      const dx = px - tr.x[i], dz = pz - tr.z[i], d2 = dx * dx + dz * dz;
      if (d2 < bestD2) { bestD2 = d2; best = i; }
    }
    const dx = px - tr.x[best], dz = pz - tr.z[best];
    const along = dx * tr.tx[best] + dz * tr.tz[best];
    sample(tr, best * tr.step + along, out);
    out.lat = (px - out.x) * (-out.tz) + (pz - out.z) * out.tx;
    return out;
  };

  // West bluff downhill lane north of sled chute -> frozen Celery Bog -> snowy Golf Course loop
  const lz = CH.z - CH.hw - 3.6;
  // (ski fix, 2 Dec) the chute's snow fill stands on the bog ice from x 9.5 to 26.5 at z 40.65-47.35; the cross-country keeps two units north of it,
  // crosses the open ice at z ~38.5 (x 21-34), slips through the reeds at z ~40.3, well south of the trees at (39-40, 37-38) and joins the golf course
  const dhPts = [[5.5, lz - 2.0], [9.5, lz - 1.2], [13.8, lz + 0.6], [18.2, lz - 0.3], [22.8, 39.0], [27.5, 38.6]];
  const tourPts = dhPts.concat([
    [31.0, 38.4], [34.2, 38.7], [37.6, 40.3], [41.4, 40.0], [44.6, 36.6], [51.0, 32.8], [59.0, 30.2],
    [64.8, 24.2], [64.4, 17.2], [58.8, 13.8], [52.0, 15.2], [47.4, 21.0],
    [46.8, 27.6], [51.5, 30.8]
  ]);
  const tour = bake(tourPts, false, 1.0);
  const dh = bake(dhPts, false, 1.2);
  const bog = bake([[24, 40.5], [31, 39.8], [37.2, 42.0], [37.5, 46.5], [31, 48.2], [23.5, 47.0], [21.5, 43.5]], true, 1.4);
  const golf = bake([[47, 34], [55, 32], [63.2, 28], [64.8, 20], [60.2, 14], [52.5, 14.5], [47.8, 20], [46.2, 27.2]], true, 1.6);
  const woods = bake([[16, 94], [28, 92], [36, 100], [35, 112], [25, 116], [15, 110], [13, 100]], true, 1.6);

  // Locate downhill->bog and bog->golf arc-length milestones on tour
  let sBog = 20, sGolf = 38;
  for (let i = 0; i < tour.n; i++) {
    if (tour.x[i] >= CH.x1 + 1.5 && sBog === 20) sBog = i * tour.step;
    if (tour.x[i] >= 44.0) { sGolf = i * tour.step; break; }
  }

  // 5 alternating red/blue slalom gates along the downhill bluff section (Wave 3: 30% wider, 1.75 -> 2.28)
  const gates = [], tmp = {};
  for (let g = 0; g < 5; g++) {
    const gs = lerp(4.2, sBog - 1.8, g / 4), side = (g & 1) ? 1 : -1;
    sample(tour, gs, tmp);
    const rx = -tmp.tz, rz = tmp.tx, cx = tmp.x + rx * side * 1.1, cz = tmp.z + rz * side * 1.1;
    gates.push({
      s: gs, side, x: cx, z: cz, y: y(cx, cz),
      lx: cx - rx * 2.28, lz: cz - rz * 2.28, ly: trackY(cx - rx * 2.28, cz - rz * 2.28),
      rx: cx + rx * 2.28, rz: cz + rz * 2.28, ry: trackY(cx + rx * 2.28, cz + rz * 2.28)
    });
  }
  return (LF.ski = skiData._d = { kd, bogY, rawY, y, trackY, sample, nearest, tour, dh, bog, golf, woods, sBog, sGolf, gates });
}

// ---------- 二月 滑雪: downhill slalom on the west bluff into cross-country across the bog and golf course (Part 2)
function ski() {   // (Wave 3, Gemini Neon) downhill: gates 30% wider, the next gate bright, spray on a clean carve; cross-country: a beat ring under the ski tips (a tap as it closes = a glide burst); the run's time and gates
  const S = skiData(), T = S.tour, t = A.t, dt = A.dt, st = A.st;
  const GK = LF.gameKit, ezk = GK ? GK.ease('ski') : 1;
  const W = ski._w || (ski._w = {
    p: {}, p2: {}, trk: {}, npc: {},
    SKI_C: [0.16, 0.28, 0.52], SKI_T: [0.84, 0.66, 0.28], MITT: [0.76, 0.22, 0.18],
    POLE: [0.22, 0.24, 0.28], BASK: [0.14, 0.15, 0.18], TRK: [0.76, 0.83, 0.92],
    G_RED: [0.86, 0.2, 0.18], G_BLU: [0.18, 0.4, 0.86], G_WHT: [0.95, 0.96, 0.98],
    G_RED_HI: [1.0, 0.16, 0.14], G_BLU_HI: [0.14, 0.5, 1.0],
    COATS: [[0.22, 0.42, 0.72], [0.78, 0.26, 0.22], [0.24, 0.56, 0.42]]
  });
  if (first('i')) {
    A.kind = 'ski'; A.hint = '向上滑或轻点：撑杖出发'; A.look = false;
    A.u = 0.8; A.lat = 0; A.v = 0; A.vLat = 0; A.th = 0; A.roll = 0; A.wind = 0;
    A.kickSide = 1; A.kickT = -9; A.rhythm = 0; A.edgeSfx = -9; A.puffT = -9; A.npcHi = 0;
    A.gHit = [0, 0, 0, 0, 0]; A.gatesOk = 0;
    A.beat = 0; A.glides = 0; A.burstT = -9; A.t0 = 0; A.runTime = 0;
  }
  const p = S.sample(T, A.u, W.p);
  const sx = GS.down ? cl(GS.dx * 3.8, -1, 1) : 0;

  if (A.s === 0) {   // beat 0: ready at the west bluff's crest
    A.th = p.th;
    if ((REL && REL.dy < -0.04) || TAP || st > 5.5) {
      go(1); A.t0 = t; A.v = 2.4; A.kickT = t; A.hint = '左右拖：刻滑过门'; sfx('swish', 0.6); sfx('cheer', 0.4);
    }
  } else if (A.s === 1) {   // beat 1: carving down through five wider gates, then coasting out onto the frozen Celery Bog
    if (A.u < S.sBog) {
      const slope = Math.max(0, -p.pitch);
      A.v = cl(A.v + (1.2 + slope * 7.8 - Math.abs(sx) * 0.55) * dt, 1.8, 6.8);
      A.vLat += (sx * 4.8 - A.vLat) * Math.min(1, dt * 5.2);
      A.lat = cl(A.lat + A.vLat * dt * cl(A.v / 2.5, 0.3, 1), -3.8, 3.8);
      if (Math.abs(sx) > 0.42 && t - A.edgeSfx > 0.42) { A.edgeSfx = t; sfx('swish', 0.34 * cl(A.v / 5, 0.3, 1)); }
    } else {
      if (first('bog')) { sfx('swish', 0.45); A.shk = 0.02; }
      A.v = Math.max(0, A.v - (0.68 + A.v * 0.14) * dt);
      A.vLat += (sx * 2.4 - A.lat * 1.4 - A.vLat) * Math.min(1, dt * 4);
      A.lat = cl(A.lat + A.vLat * dt, -3.2, 3.2);
      if (A.u > S.sBog + 3 && (A.v < 2.9 || A.u > S.sBog + 11)) {
        go(2); A.hint = '光环收拢时轻点：蹬滑'; A.kickT = t - 0.85; A.beat = 0.45; A.rhythm = 0;
      }
    }
    A.u += A.v * dt;
    for (let g = 0; g < S.gates.length; g++) {
      if (!A.gHit[g] && A.u >= S.gates[g].s) {
        if (Math.abs(A.lat - S.gates[g].side * 1.1) <= 2.28 * ezk) {
          A.gHit[g] = t; A.gatesOk++; A.v = Math.min(7.4, A.v + 0.55);
          if (GK) GK.hit(0.95, 'cheer'); else sfx('cheer', 0.35);
          A.hud = '过门 ' + A.gatesOk + '/5';
        } else {
          A.gHit[g] = -1; A.v *= 0.88;
          if (GK) GK.miss('rustle'); else sfx('rustle', 0.35);
        }
      }
    }
  } else if (A.s === 2) {   // beat 2: classic kick-and-glide, with the beat ring under the ski tips
    const beatPeriod = 0.96;
    A.beat += dt / beatPeriod;
    if (A.beat >= 1.05) A.beat -= 1.05;
    const winLo = 0.58 / ezk;
    const inBeat = A.beat >= winLo && A.beat <= 1.02;
    const flick = REL && Math.abs(REL.dy) > 0.05 && Math.abs(REL.dy) > Math.abs(REL.dx) * 1.3;
    if (TAP || flick) {
      let boost = 0.9;
      if (inBeat) {
        boost = 2.45; A.glides++; A.rhythm = Math.min(4, A.rhythm + 1); A.burstT = t;
        if (GK) GK.hit(0.85, 'swish'); else sfx('swish', 0.55);
      } else {
        A.rhythm = 0;
        if (GK) GK.miss('rustle'); else sfx('rustle', 0.35);
      }
      A.kickSide = -A.kickSide; A.kickT = t; A.puffT = t; A.beat = 0;
      A.v = cl(Math.max(A.v, 0.95) + boost, 0.55, 4.75);
    }
    const targetLat = Math.abs(sx) > 0.08 ? sx * 2.2 : 0;
    A.vLat += ((targetLat - A.lat) * (Math.abs(sx) > 0.08 ? 2.6 : 1.9) - A.vLat) * Math.min(1, dt * 4.5);
    A.lat = cl(A.lat + A.vLat * dt, -2.5, 2.5);
    const offTrack = Math.abs(A.lat) > 0.55 ? 0.34 : 0;
    const slopeAcc = cl(-p.pitch * 4.6, -0.7, 1.4);
    A.v = cl(A.v + (slopeAcc - 0.38 - A.v * 0.24 - offTrack) * dt, 0.28, 4.8);
    A.u += A.v * dt;
    if (A.u > S.sGolf && first('golf')) { A.hint = '雪原长滑 · 随光环轻点'; sfx('swish', 0.35); }
    else if (st > 4.5 && A.rhythm >= 2 && A.u < S.sGolf - 2) A.hint = '';
    else if (t - A.kickT > 3.6 && A.v < 0.85) A.hint = '光环收拢时轻点：蹬滑';
    if (A.u >= T.len - 2.2) {
      A.runTime = Math.round((t - A.t0) * 10) / 10;
      go(3); A.hint = ''; end(6.5);
    }
  } else {   // beat 3: glide to a quiet stop on the fairway rise and look back toward the bluff
    A.v = Math.max(0, A.v - 1.8 * dt); A.u = Math.min(T.len, A.u + A.v * dt); A.vLat *= 1 - Math.min(1, dt * 5);
    if (st > 1.3 && first('fin')) {
      sfx('cheer', 0.45);
      const line = '双板破雪，自西坡直入高球原。';
      if (GK) GK.result({ key: 'ski', score: A.runTime || Math.round((t - A.t0) * 10) / 10, unit: '秒', better: 'low', ok: A.gatesOk >= 3 && A.glides >= 3, line });
      A.hud = line + '（过门 ' + A.gatesOk + '/5）';
    }
    if (st > 2.0) A.look = true;
  }

  // the place on the course, a smooth eye, a speed fov and the carve's roll
  S.sample(T, A.u, p);
  const p2 = S.sample(T, Math.min(T.len, A.u + 3.8), W.p2);
  const rx = -p.tz, rz = p.tx, x = p.x + rx * A.lat, z = p.z + rz * A.lat, sy = S.y(x, z);
  const pitch = Math.atan2(S.y(x + p.tx * 1.1, z + p.tz * 1.1) - sy, 1.1);
  if (A.s > 0 && A.s < 3) A.th = p.th + Math.atan2(A.vLat * 0.42, Math.max(1.4, A.v));
  A.wind = cl(A.v / 7.2, 0, 1); LF.fpFov = 10 * A.wind;
  const targRoll = A.s === 1 ? -sx * 0.2 * cl(A.v / 3.5, 0, 1) : (A.s === 2 ? -sx * 0.08 : 0);
  A.roll += (targRoll - A.roll) * Math.min(1, dt * 5.5); LF.fpRoll = A.roll;

  const kProg = cl((t - A.kickT) / 0.58, 0, 1), kPulse = Math.sin(kProg * Math.PI);
  const eyeH = (A.s === 1 && A.u < S.sBog ? 0.86 : 0.95) + (A.s === 2 ? kPulse * 0.032 : 0) + Math.sin(t * 24) * 0.008 * A.wind;
  let yaw = A.th;
  if (A.s === 3) {
    let d = Math.atan2(40 - z, 16 - x) - A.th; d = Math.atan2(Math.sin(d), Math.cos(d)); yaw = A.th + d * ease(st / 2.2);
  }
  const cy = Math.cos(yaw), ny = Math.sin(yaw), back = A.s === 3 ? ease(st / 2.2) : 0;
  const lookY = lerp(p2.y + 0.72, sy + 1.05, back);
  eye(x, sy + eyeH, z, x + cy * 4.2, lookY, z + ny * 4.2);

  // first-person twin skis with upturned tips, mittens and moving poles
  const ct = Math.cos(A.th), nt = Math.sin(A.th), srx = -nt, srz = ct;
  const edge = A.s === 1 ? sx * 0.24 * cl(A.v / 3, 0, 1) : 0;
  for (let d = -1; d <= 1; d += 2) {
    const slide = A.s === 2 ? d * A.kickSide * kPulse * 0.28 : 0, fwd = 1.04 + slide;
    const bx = x + ct * fwd + srx * d * 0.14, bz = z + nt * fwd + srz * d * 0.14, by = S.y(bx, bz) + 0.04;
    M.box(bx, by, bz, 1.38, 0.04, 0.11, W.SKI_C, -A.th, edge, pitch);
    M.box(bx + ct * 0.72, by + 0.07 + pitch * 0.72, bz + nt * 0.72, 0.24, 0.035, 0.1, W.SKI_T, -A.th, edge, pitch + 0.42);
    if (A.s < 3 || st < 1.2) {
      const arm = A.s === 2 ? -d * A.kickSide * kPulse : (A.s === 0 ? 0.35 : -0.3);
      const h = vs(d * 0.21, -0.34 + arm * 0.06, 0.43 + arm * 0.10);
      const tip = A.s === 1 ? vs(d * 0.46, -0.58, 0.18) : vs(d * 0.36, -0.76 - Math.max(0, arm) * 0.12, 0.52 + arm * 0.24);
      M.box(h[0], h[1], h[2], 0.048, 0.048, 0.058, W.MITT);
      stick(h, tip, 0.015, W.POLE);
      M.box(lerp(h[0], tip[0], 0.88), lerp(h[1], tip[1], 0.88), lerp(h[2], tip[2], 0.88), 0.08, 0.02, 0.08, W.BASK);
    }
  }

  // the cross-country beat ring, just under the ski tips
  if (A.s === 2) {
    const rcx = x + ct * 1.95, rcz = z + nt * 1.95, rcy = S.trackY(rcx, rcz) + 0.03;
    const inBeat = A.beat >= 0.58 / ezk && A.beat <= 1.02;
    const ringR = lerp(0.68, 0.2, cl(A.beat, 0, 1));
    for (let k = 0; k < 8; k++) {   // the steady inner target ring
      const a = k * 0.785;
      M.box(rcx + Math.cos(a) * 0.24, rcy, rcz + Math.sin(a) * 0.24, 0.14, 0.02, 0.03, inBeat ? [1, 0.86, 0.3] : [0.45, 0.65, 0.85], -a + 1.57);
    }
    for (let k = 0; k < 10; k++) {   // the shrinking beat ring
      const a = k * 0.628 + t * 0.8;
      G.pt(rcx + Math.cos(a) * ringR, rcy + 0.04, rcz + Math.sin(a) * ringR, inBeat ? 0.34 : 0.24, inBeat ? 1 : 0.7, inBeat ? 0.88 : 0.92, inBeat ? 0.32 : 1, inBeat ? 0.92 : 0.58);
    }
    if (t - A.burstT < 0.38) {   // a glide burst's sparkle
      const bf = 1 - (t - A.burstT) / 0.38;
      for (let k = 0; k < 6; k++) {
        const a = k * 1.047 + t * 6, br = 0.25 + (1 - bf) * 0.7;
        G.pt(rcx + Math.cos(a) * br, rcy + 0.08 + (1 - bf) * 0.2, rcz + Math.sin(a) * br, 0.36 * bf, 1, 0.92, 0.55, 0.85 * bf);
      }
    }
  }

  // powder spray on a clean carve, and the cross-country pole-plant puffs
  if (A.s === 1 && A.v > 2.2 && Math.abs(sx) > 0.25) {
    const out = -Math.sign(sx), carve = cl((Math.abs(sx) - 0.25) / 0.55, 0.25, 1);
    for (let k = 0; k < 5; k++) {
      const ox = x + srx * out * (0.26 + k * 0.22) - ct * (k * 0.24 - 0.3);
      const oz = z + srz * out * (0.26 + k * 0.22) - nt * (k * 0.24 - 0.3);
      const oy = sy + 0.14 + k * 0.11 * carve;
      Sm.pt(ox, oy, oz, 0.7 + k * 0.24, 0.95, 0.97, 1, 0.34 * carve * (1 - k / 5) * A.wind);
      if (k < 3) G.pt(ox, oy + 0.08, oz, 0.26, 0.92, 0.97, 1, 0.65 * carve * A.wind);
    }
  } else if (A.s === 2 && t - A.puffT < 0.28) {
    const side = -A.kickSide;
    Sm.pt(x + ct * 0.5 + srx * side * 0.42, sy + 0.14, z + nt * 0.5 + srz * side * 0.42, 0.65, 0.94, 0.97, 1, 0.32 * (1 - (t - A.puffT) / 0.28));
  }

  // the slalom gates on the bluff (the next one bright red or blue, with its marker)
  if (A.u < S.sBog + 14) {
    let nextG = -1;
    for (let g = 0; g < S.gates.length; g++) { if (!A.gHit[g]) { nextG = g; break; } }
    for (let g = 0; g < S.gates.length; g++) {
      const G0 = S.gates[g], isNext = g === nextG;
      const col = isNext ? ((g & 1) ? W.G_BLU_HI : W.G_RED_HI) : ((g & 1) ? W.G_BLU : W.G_RED);
      const h = isNext ? 1.62 : 1.38;
      M.box(G0.lx, G0.ly + h * 0.5, G0.lz, isNext ? 0.1 : 0.08, h, isNext ? 0.1 : 0.08, col);
      M.box(G0.rx, G0.ry + h * 0.5, G0.rz, isNext ? 0.1 : 0.08, h, isNext ? 0.1 : 0.08, col);
      M.box(G0.lx, G0.ly + h - 0.18, G0.lz, 0.4, 0.24, 0.04, isNext ? col : W.G_WHT, -p.th);
      M.box(G0.rx, G0.ry + h - 0.18, G0.rz, 0.4, 0.24, 0.04, isNext ? col : W.G_WHT, -p.th);
      if (isNext && A.s === 1) {
        const pulse = 0.72 + 0.28 * Math.sin(t * 7);
        G.pt(G0.lx, G0.ly + h + 0.1, G0.lz, 0.6, col[0], col[1], col[2], pulse);
        G.pt(G0.rx, G0.ry + h + 0.1, G0.rz, 0.6, col[0], col[1], col[2], pulse);
        if (GK) GK.marker(G0.x, G0.y + 1.45, G0.z, (g & 1) ? '蓝门' : '红门', (g & 1) ? '#6eb5ff' : '#ff6b6b');
      }
      if (A.gHit[g] > 0 && t - A.gHit[g] < 0.9) G.pt(G0.x, G0.y + 1.1, G0.z, 1.4, 1, 0.95, 0.65, 0.85 * (1 - (t - A.gHit[g]) / 0.9));
    }
  }

  // groomed twin classic tracks ahead (and flecks on the downhill)
  if (A.u < S.sBog + 4) {
    for (let k = 0; k < 18; k++) {
      const su = cl(Math.floor(A.u / 1.5) * 1.5 + (k - 2) * 1.5, 0, S.sBog + 4);
      const q = S.sample(T, su, W.trk), off = (hash2(Math.floor(su * 3), k + 41) - 0.5) * 6.5;
      const mx = q.x - q.tz * off, mz = q.z + q.tx * off;
      M.box(mx, S.trackY(mx, mz), mz, 0.22, 0.03, 0.1, W.TRK, -q.th, 0, q.pitch);
    }
  }
  const tStart = Math.max(S.sBog - 2, Math.floor((A.u - 3) / 1.6) * 1.6);
  for (let su = tStart; su < Math.min(T.len, A.u + 28); su += 1.6) {
    const q = S.sample(T, su, W.trk), qrx = -q.tz, qrz = q.tx;
    for (let d = -1; d <= 1; d += 2) {
      const gx = q.x + qrx * d * 0.14, gz = q.z + qrz * d * 0.14;
      M.box(gx, S.trackY(gx, gz), gz, 1.55, 0.03, 0.09, W.TRK, -q.th, 0, q.pitch);
    }
  }

  // a friendly skier ahead on the golf course loop, and the snow's sparkle at the stop
  const npcS = S.sGolf + 10 + (t * 0.85) % Math.max(10, T.len - S.sGolf - 14);
  const np = S.sample(T, npcS, W.npc);
  if (Math.hypot(np.x - x, np.z - z) < 34) {
    const nx = np.x - np.tz * 1.05, nz = np.z + np.tx * 1.05, nyy = S.y(nx, nz), stp = Math.sin(t * 2.8) * 0.22;
    person(nx, nz, W.COATS[2], 0.82, nyy, np.th);
    for (let d = -1; d <= 1; d += 2) {
      M.box(nx + np.tx * d * stp - np.tz * d * 0.12, nyy + 0.04, nz + np.tz * d * stp + np.tx * d * 0.12, 0.9, 0.04, 0.09, W.SKI_C, -np.th, 0, np.pitch);
    }
    if (!A.npcHi && Math.hypot(nx - x, nz - z) < 3.2) { A.npcHi = 1; sfx('cheer', 0.28); }
  }
  if (A.s === 3) {
    for (let k = 0; k < 10; k++) {
      const sp = Math.max(0, Math.sin(t * 2.2 + k * 1.9));
      const gx = x + (hash2(k, 71) - 0.5) * 16, gz = z + (hash2(k, 72) - 0.5) * 16;
      G.pt(gx, S.y(gx, gz) + 0.14, gz, 1.1, 0.95, 0.98, 1, sp * sp * 0.75);
    }
  }
}

// ---------- 滑板车: the shared e-scooters, teal, on campus and in town from March to December (the fleet is taken in for January and February).
// Ridden standing, in first person, anywhere a scooter can go: streets, paths, lawns, the woods floor, the trail by the river and over the road bridge; not into the water, the reeds, the crops, bare rock, a wall, or up the bluff
const TEAL = [.05, .6, .6], TYRE = [.07, .07, .08], BARC = [.3, .32, .35], PADC = [.76, .76, .73];
const CORRALS = [[85.5, 86.5, 0], [74.5, 44.5, 0], [64.5, 76.5, Math.PI / 2], [69.5, 96.5, Math.PI / 2], [69.5, 31.5, Math.PI / 2], [121.5, 85.5, 0], [131.5, 91.5, 0], [143.5, 104.5, Math.PI / 2], [100.5, 80.5, 0]];   // the pads where they wait, three to a pad
LF.scoot = { taken: -1, mine: null };
let RM = null;
function rideMap() {
  if (RM) return RM;
  const { N, flag, rnd, B, bridge: b, trees, F } = LF, NN = N * N, top = new Float32Array(NN), ok = new Uint8Array(NN), rg = new Float32Array(NN), solid = new Uint8Array(NN), wtop = new Float32Array(NN), obs = new Map(), RO = [];
  RO[K.ROAD] = 0; RO[K.COURT] = 0; RO[K.PAVE] = .02; RO[K.TRACK] = .05; RO[K.TRAIL] = .25; RO[K.GREEN] = .25; RO[K.TURF] = .35; RO[K.GRASS] = .45; RO[K.SAND] = .8; RO[K.WOODS] = .65; RO[K.PRAIRIE] = .6;
  for (let c = 0; c < NN; c++) { top[c] = LF.gy(c % N + .5, (c / N | 0) + .5); const r = RO[kind[c]];   // (smooth ground) the shared ground at the cell's centre
    if (r !== undefined) { ok[c] = 1; rg[c] = kind[c] === K.GRASS && (flag[c] & (F.TOWN | F.LAWN)) ? .32 : r; } }
  const decks = [{ x0: b.i0, x1: b.i1, z0: b.j + .08, z1: b.j + 1.92, y: x => b.yAt(x) + .04 }];
  const r = B.rec;   // houses, halls, walls and stands: whatever stands across most of a cell at a rider's height
  for (let q = 0; q < r.length; q += 6) { const x0 = r[q], y0 = r[q + 1], z0 = r[q + 2], x1 = r[q + 3], y1 = r[q + 4], z1 = r[q + 5];
    if (x0 >= b.i0 - .3 && x1 <= b.i1 + .3 && z0 >= b.j - .6 && z1 <= b.j + 2.6) continue;   // the road bridge is ridden on, not round
    for (let j = Math.max(0, Math.floor(z0)); j <= Math.min(N - 1, Math.floor(z1 - 1e-6)); j++) for (let i = Math.max(0, Math.floor(x0)); i <= Math.min(N - 1, Math.floor(x1 - 1e-6)); i++) {
      const c = I(i, j), g = top[c], ox = Math.min(x1, i + 1) - Math.max(x0, i), oz = Math.min(z1, j + 1) - Math.max(z0, j); if (ox * oz >= .3 && y0 < g + 1.3 && y1 > g + .35) { solid[c] = 1; wtop[c] = Math.max(wtop[c], y1); } } }
  const ob = (x, z, rr, y) => { const c = I(Math.floor(x), Math.floor(z)); let a = obs.get(c); if (!a) obs.set(c, a = []); a.push([x, z, rr, y]); };
  for (const t of trees) ob(t.x, t.z, t.type === 7 ? 1.45 : t.type === 4 ? t.r * .8 : .45 * Math.max(.8, t.r / 2.2), t.y);   // trunks; a spruce or a redbud by its low crown
  for (let c = 0; c < NN; c++) if ((flag[c] & F.SLOPE) && (flag[c] & F.RIGHT) && rnd[c] <= .016) ob(c % N + .5, (c / N | 0) + .5, .7 * (1.2 + rnd[c] * 60), top[c]);   // the boulders on the bluff
  for (const l of LF.lamps) ob(l[0], l[2], .12, l[1] - 2.45);
  for (const f of LF.fences || []) { const L = Math.hypot(f[2] - f[0], f[3] - f[1]); for (let u = 0; u <= L; u += .45) { const x = lerp(f[0], f[2], u / L), z = lerp(f[1], f[3], u / L); ob(x, z, .16, LF.gy(x, z)); } }   // the farm's fences
  RM = { top, ok, rg, solid, wtop, obs, decks };
  const flatTol = LF.SM && LF.SM.smooth ? .35 : 0;   // (smooth ground) a corral may sit on a gentle slope
  const free = (i, j) => { const c0 = I(i, j); for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const c = I(i + di, j + dj); if (!ok[c] || solid[c] || Math.abs(top[c] - top[c0]) > flatTol || kind[c] === K.ROAD) return false; }
    for (let dj = -2; dj <= 2; dj++) for (let di = -2; di <= 2; di++) { const a = obs.get(I(i + di, j + dj)); if (a && a.some(o => Math.hypot(o[0] - i - .5, o[1] - j - .5) < o[2] + .9)) return false; } return true; };
  const clear = (x, z, hd) => { for (let d = 1; d <= 5; d++) { const px = x + Math.cos(hd) * d, pz = z + Math.sin(hd) * d, c = I(Math.floor(px), Math.floor(pz)); if (!ok[c] || solid[c] || Math.abs(top[c] - top[I(Math.floor(x), Math.floor(z))]) > 1) return false; for (let dj = -2; dj <= 2; dj++) for (let di = -2; di <= 2; di++) { const a = obs.get(I(Math.floor(px) + di, Math.floor(pz) + dj)); if (a && a.some(o => Math.hypot(o[0] - px, o[1] - pz) < o[2] + .6)) return false; } } return true; };   // and the way ahead of it open, so a ride starts on a clear road
  RM.corrals = CORRALS.map(([x, z, hd]) => { let best = null, bd = 1e9; for (let dj = -5; dj <= 5; dj++) for (let di = -5; di <= 5; di++) { const i = Math.floor(x) + di, j = Math.floor(z) + dj; if (i < 3 || j < 3 || i > N - 4 || j > N - 4 || !free(i, j) || !clear(i + .5, j + .5, hd)) continue; const d = di * di + dj * dj; if (d < bd) { bd = d; best = [i + .5, j + .5]; } }
    return best && { x: best[0], z: best[1], y: top[I(best[0] | 0, best[1] | 0)], hd: hd, n: 3 }; }).filter(Boolean);
  RM.slot = (q, k) => { const sx = -Math.sin(q.hd), sz = Math.cos(q.hd), o = (k - (q.n - 1) / 2) * .45; return [q.x + sx * o, q.z + sz * o]; };
  return RM;
}
function deckAt(x, z) { for (const d of RM.decks) if (x >= d.x0 && x <= d.x1 && z >= d.z0 && z <= d.z1) return d; return null; }
// the height the wheels run on: a deck, or the ground smoothed between cells, never pulled up by a wall or down by a drop beside it
function surf(x, z) { const d = deckAt(x, z); if (d) return d.y(x); const N = LF.N, T = RM.top, u = cl(x - .5, 0, N - 1.001), w = cl(z - .5, 0, N - 1.001), i = Math.floor(u), j = Math.floor(w), fu = u - i, fw = w - j, c0 = T[I(cl(Math.floor(x), 0, N - 1), cl(Math.floor(z), 0, N - 1))], k = v => Math.abs(v - c0) > 1.05 ? c0 : v;
  return lerp(lerp(k(T[I(i, j)]), k(T[I(i + 1, j)]), fu), lerp(k(T[I(i, j + 1)]), k(T[I(i + 1, j + 1)]), fu), fw); }
// may the wheels go from one point to the next: not into what is blocked, not up a step of more than a block or down one of more than two; on and off a bridge only at its ends
function pass(x0, z0, x1, z1) { const N = LF.N; if (x1 < 1 || z1 < 1 || x1 > N - 1 || z1 > N - 1) return false;
  if (LF.plantBlock && LF.plantBlock(x1, z1)) return false;   // the plant's hall and site fence
  const d1 = deckAt(x1, z1), d0 = deckAt(x0, z0);
  if (d1) return d1 === d0 || ((x1 - d1.x0 < .8 || d1.x1 - x1 < .8) && Math.abs(d1.y(x1) - surf(x0, z0)) < 1.1);
  if (d0 && (z1 < d0.z0 || z1 > d0.z1)) return false;
  const c1 = I(Math.floor(x1), Math.floor(z1)); if (!RM.ok[c1] || RM.solid[c1]) return false;
  const c0 = I(Math.floor(x0), Math.floor(z0)); if (c0 === c1 && !d0) return true;
  const dh = RM.top[c1] - (d0 ? d0.y(x0) : RM.top[c0]); return dh < 1.05 && dh > -2.05; }
const rough = (x, z) => deckAt(x, z) ? 0 : RM.rg[I(cl(Math.floor(x), 0, LF.N - 1), cl(Math.floor(z), 0, LF.N - 1))];
function near(x, z) { const out = [], i0 = Math.floor(x), j0 = Math.floor(z), y = surf(x, z); for (let dj = -2; dj <= 2; dj++) for (let di = -2; di <= 2; di++) { const a = RM.obs.get(I(i0 + di, j0 + dj)); if (a) for (const o of a) if (Math.abs(o[3] - y) < 1.6) out.push(o); } return out; }   // only what stands at the wheels' own level: not a tree on the bank below the bridge
LF.rideMap = rideMap; LF.scooter = scooter; LF.rideMapNear = (x, z) => near(x, z).map(o => o.map(v => +v.toFixed(2)));
LF.ridePass = (x0, z0, x1, z1) => { rideMap(); return pass(x0, z0, x1, z1); }; LF.rideSurf = (x, z) => { rideMap(); return surf(x, z); };   // (wanderer, integration) the same may-I-go-there test and wheel height, for anything else that moves over the ground
// --- Veo scooter constants & shared scratch buffers (designed by Gemini Neon, round 1) ---
var SC = {
  V_MAX: 2.8, V_DOWN: 3.5, V_REV: -0.65, KMH: 24 / 2.8,
  A_MOT: 2.75, A_BRK: 4.6, A_REV: 1.6, G_SLOPE: 2.70,
  DRAG_0: 0.30, DRAG_R: 1.40, DRAG_S: 0.60, DRAG_V2: 0.06,
  WB: 0.55, STR_LO: 0.58, STR_HI: 0.20, WALK_W: 1.45,
  LEAN_K: 0.14, LEAN_MAX: 0.24, R_SC: 0.18, REV_HOLD: 0.30,
  EYE_F: -0.04, EYE_H: 0.96, BAR_F: 0.39, BAR_U: 0.76, BASE_PIT: -0.105,
  DZ_Y: 0.035, DZ_X: 0.045, FULL_UP: 0.22, FULL_DN: 0.20, FULL_X: 0.24,
  // Palette (no logos or text)
  TEAL: [.06, .73, .67], DTEAL: [.04, .52, .48], DARK: [.13, .14, .16],
  GRIP: [.10, .11, .12], METAL: [.76, .79, .82], LENS: [.95, .96, .90],
  SCR_OFF: [.05, .08, .09], SCR_ON: [.05, .18, .20], TAIL: [.90, .10, .08],
  SKIN: [.84, .67, .55], GLOVE: [.19, .20, .24], COAT: [.18, .22, .28],
  SPR_SLV: [.24, .32, .42], FAL_SLV: [.54, .26, .18],
  SHOE_W: [.22, .24, .28], SHOE_C: [.28, .20, .14],
  // (Gemini, torch round 1) a look round when stopped, and the hand torch
  LOOK_YAW: 1.40, LOOK_UP: .34, LOOK_DN: -.22, TORCH_MAX: 14.0,
  TORCH: [.46, .50, .54], BEZEL: [.68, .72, .76], TLENS: [1.0, .98, .88]   // (torch round 2) a brushed barrel that reads in the hand
};
var _p0 = [0, 0, 0], _p1 = [0, 0, 0], _p2 = [0, 0, 0], _p3 = [0, 0, 0], _p4 = [0, 0, 0], _p5 = [0, 0, 0];

// Third-person scooter (11 boxes, kickstand deploys when parked lean < -0.13)
function scooter(x, y, z, hd, lean, steer) {
  lean = lean || 0; steer = steer || 0;
  var ch = Math.cos(hd), sh = Math.sin(hd), cln = Math.cos(lean), sln = Math.sin(lean);
  var ry = -hd, sry = -(hd + steer), rx = lean;
  var cs = Math.cos(steer), ss = Math.sin(steer);
  // Local (fwd, up, right) with lean around ground contact line -> world
  function pt(o, f, u, r) {
    var up = u * cln - r * sln, rt = r * cln + u * sln;
    o[0] = x + ch * f - sh * rt; o[1] = y + up; o[2] = z + sh * f + ch * rt;
  }
  function bx(f, u, r, sx, sy, sz, c, yw) {
    pt(_p0, f, u, r); M.box(_p0[0], _p0[1], _p0[2], sx, sy, sz, c, yw, rx, 0);
  }
  bx(0, .10, 0, .44, .05, .14, SC.TEAL, ry);              // 1 deck chassis
  bx(-.01, .13, 0, .38, .015, .11, SC.DARK, ry);          // 2 grip tape
  bx(-.25, .08, 0, .16, .16, .055, SC.DARK, ry);          // 3 rear wheel
  bx(.27, .08, 0, .16, .16, .055, SC.DARK, sry);          // 4 front wheel
  bx(-.24, .175, 0, .14, .035, .07, SC.TEAL, ry);         // 5 rear fender
  bx(-.31, .175, 0, .025, .03, .045, SC.TAIL, ry);        // 6 taillight
  pt(_p0, .20, .11, 0); pt(_p1, .26, .17, 0);
  stick(_p0, _p1, .042, SC.TEAL);                         // 7 front neck
  pt(_p0, .25, .16, 0); pt(_p1, .15, .72, 0);
  stick(_p0, _p1, .045, SC.TEAL);                         // 8 main stem
  bx(.15, .72, 0, .034, .034, .34, SC.DARK, sry);         // 9 handlebar
  bx(.15 + .02 * cs, .73, .02 * ss, .08, .045, .08, SC.DARK, sry); // 10 console
  // 11 kickstand: touches ground when parked, tucked flat when upright
  pt(_p0, -.06, .08, -.065);
  if (lean < -.13) pt(_p1, -.09, 0, -.15); else pt(_p1, -.20, .085, -.072);
  stick(_p0, _p1, .018, SC.DARK);
  if (E.night > .15) {
    pt(_p0, -.33, .175, 0); G.pt(_p0[0], _p0[1], _p0[2], .22, 1, .12, .08, .65 * E.night);
  }
}

// First-person ride loop (called once per frame while riding)
function ride() {
  var rm = rideMap() || (LF.rideMap ? LF.rideMap() : null) || {};
  var dt = A.dt, keys = LF.keys || {}, cars = LF.cars || [];
  if (first('init')) {
    A.x = A.from.x; A.z = A.from.z; A.hd = A.from.hd; A.y = surf(A.x, A.z);
    A.v = 0; A.str = .18; A.lean = -.16; A.pit = 0; A.slp = 0; A.dist = 0;
    A.kt = 0; A.kb = 0; A.ks = 0; A.revT = 0; A.bellT = 0; A.bumpCd = 0; A.honkCd = 0;
    A.gauge = [0, 0, 0]; A.mini = [0, 0, 0]; A._r = {}; A.hud = ''; A.gOn = false; A.speed = 0;
    A.stopT = 0; A.accP = 0; A.headYaw = 0; A.pv = 0; A.revBeep = false;
    A.look = false; A.headPit = 0; A.lookHold = 0; A.lookDrag = false; A.wasDown = false;
    A.tapT = 0; A.torchMode = 0; A.torchOn = false; A.torchRaise = 0;
  }
  A.bumpCd = Math.max(0, A.bumpCd - dt);
  A.honkCd = Math.max(0, A.honkCd - dt);
  A.bellT = Math.max(0, A.bellT - dt);
  A.tapT = Math.max(0, A.tapT - dt);

  var thr = 0, brk = 0, strCmd = 0, viewPit = SC.BASE_PIT, r = rough(A.x, A.z);
  var snow = r < .05 ? (E.Sroad != null ? E.Sroad : E.S * .4) : E.S;
  var ch = Math.cos(A.hd), sh = Math.sin(A.hd);

  // Beat 0: unlock scan, beep, stand upright, raise gaze to road
  if (A.s === 0) {
    A.stick = false; A.hint = '解锁中…'; A.wind = 0; A.hum = 0; A.humF = 90;
    if (A.st >= .42 && first('beep')) { sfx('beep', .8); A.gOn = true; }
    var u = sst(.42, 1.12, A.st);
    A.lean = lerp(-.16, 0, u); A.str = lerp(.18, 0, u);
    viewPit = lerp(-.46, SC.BASE_PIT, u);
    if (A.st >= 1.15 || (A.st > .55 && (keys.up || (GS.down && GS.dy < -.06)))) go(1);
  } else {
    // Beat 1: active riding
    A.stick = true; A.gOn = true;
    A.hint = A.dist < 2.5 ? '上推加速，下拉刹车' : '滑板车';

    // Single tap / Space rings bell; quick double-tap (<0.36 s) toggles the hand torch
    if (TAP || keys.ring) {
      if (A.tapT > 0) {
        A.torchMode = A.torchOn ? -1 : 1;
        A.tapT = 0;
        sfx('tick', .55);
      } else {
        sfx('ring', .85);
        A.bellT = .45;
        A.tapT = .36;
      }
      keys.ring = false;
    }

    // Keyboard input ramps
    A.kt = cl(A.kt + (keys.up ? 3.2 : -5.0) * dt, 0, 1);
    A.kb = cl(A.kb + (keys.down ? 4.5 : -6.0) * dt, 0, 1);
    var kd = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
    if (kd) A.ks = cl(A.ks + kd * 3.8 * dt, -1, 1);
    else A.ks = Math.abs(A.ks) <= 5.5 * dt ? 0 : A.ks - Math.sign(A.ks) * 5.5 * dt;

    // One-finger stick: when stopped, an initial sideways drag locks to 2D head/torch look;
    // dragging up/down rides or reverses normally without interference
    if (!GS.down) { A.lookDrag = false; A.wasDown = false; }
    if (GS.down && GS.moved) {
      var dy = -GS.dy, ax = Math.abs(GS.dx), ay = Math.abs(GS.dy);
      if (!A.wasDown) {
        A.wasDown = true;
        if (Math.abs(A.v) < .05 && A.stopT > .25 && ax > SC.DZ_X && ax > ay * 1.05) A.lookDrag = true;
      }
      if (A.lookDrag) {
        var lx0 = ax > SC.DZ_X ? Math.sign(GS.dx) * cl((ax - SC.DZ_X) / (SC.FULL_X - SC.DZ_X), 0, 1) : 0;
        var ly0 = ay > SC.DZ_Y ? Math.sign(dy) * cl((ay - SC.DZ_Y) / (SC.FULL_UP - SC.DZ_Y), 0, 1) : 0;
        var lxr = lx0 * (.45 + .55 * Math.abs(lx0)), lyr = ly0 * (.45 + .55 * Math.abs(ly0));
        A.headYaw = cl(A.headYaw + lxr * 2.1 * dt, -SC.LOOK_YAW, SC.LOOK_YAW);
        A.headPit = cl(A.headPit + lyr * 1.15 * dt, SC.LOOK_DN, SC.LOOK_UP);
        A.lookHold = 1.25;
        // Pushing past the ±1.4 rad shoulder limit gently walks the scooter around
        if (Math.abs(A.headYaw) >= SC.LOOK_YAW - .02 && Math.sign(lx0) === Math.sign(A.headYaw) && Math.abs(lx0) > .55) {
          strCmd = lx0 * .55;
        }
      } else {
        if (dy > SC.DZ_Y) thr = Math.pow(cl((dy - SC.DZ_Y) / (SC.FULL_UP - SC.DZ_Y), 0, 1), 1.35);
        if (-dy > SC.DZ_Y) brk = Math.pow(cl((-dy - SC.DZ_Y) / (SC.FULL_DN - SC.DZ_Y), 0, 1), 1.35);
        if (ax > SC.DZ_X) {
          var sn = Math.sign(GS.dx) * cl((ax - SC.DZ_X) / (SC.FULL_X - SC.DZ_X), 0, 1);
          strCmd = sn * (.35 + .65 * Math.abs(sn));
        }
      }
    } else {
      thr = A.kt; brk = A.kb; strCmd = A.ks * (.4 + .6 * Math.abs(A.ks));
    }

    // Slope sampling & grip
    var grip = cl(1 - .22 * E.rain - .45 * snow - .25 * r, .32, 1);
    var rawS = cl((surf(A.x + ch * .45, A.z + sh * .45) - surf(A.x - ch * .45, A.z - sh * .45)) / .9, -.85, .85);
    A.slp += (rawS - A.slp) * Math.min(1, dt * 9);
    var sinP = A.slp / Math.sqrt(1 + A.slp * A.slp);
    A.pit = Math.atan(A.slp);

    // Reverse gate: hold back 0.30 s after stopping to kick-walk backward
    if (brk > .15 && A.v <= .04) A.revT += dt; else if (thr > .05 || brk < .08) A.revT = 0;

    // Longitudinal forces: slope, BLDC motor curve, brake/reverse, rolling + aero drag
    var acc = -SC.G_SLOPE * sinP;
    if (thr > 0 && A.v >= -.05) {
      var gov = A.v < SC.V_MAX * 1.04 ? cl(1 - .72 * (A.v / SC.V_MAX), 0, 1) : 0;
      acc += thr * SC.A_MOT * gov * (1 - .52 * r - .25 * snow);
    }
    var holdBrake = false;
    if (brk > 0) {
      if (A.v > .04) {
        acc -= brk * SC.A_BRK * grip;
        if (brk > .65 && A.v > 1.3 && grip < .72 && A.bumpCd <= 0) { sfx('swish', .35); A.bumpCd = .45; }
      } else if (A.revT > SC.REV_HOLD) {
        if (A.v > SC.V_REV) acc -= brk * SC.A_REV;
      } else { holdBrake = true; }
    }
    var drag0 = SC.DRAG_0 + SC.DRAG_R * r + SC.DRAG_S * snow;
    var drag2 = (SC.DRAG_V2 + .65 * r) * A.v * A.v + (A.v > SC.V_MAX ? .85 * (A.v - SC.V_MAX) : 0);
    if (holdBrake) {
      A.v *= Math.max(0, 1 - 14 * dt); acc = 0;
    } else if (Math.abs(A.v) > .01) {
      acc -= Math.sign(A.v) * (drag0 + drag2);
    } else if (Math.abs(acc) < drag0) {
      acc = 0; A.v = 0;
    }
    var nv = A.v + acc * dt;
    if (A.v > 0 && nv < 0 && brk > 0 && A.revT <= SC.REV_HOLD) nv = 0;
    A.v = cl(nv, SC.V_REV, SC.V_DOWN);

    // Brake dive, reverse click, downhill whoosh, and stopped shoulder-check gaze
    var dv = (A.v - A.pv) / Math.max(dt, .01); A.pv = A.v;
    A.accP += (cl(dv * .006, -.030, .022) - A.accP) * Math.min(1, dt * 8);
    if (A.revT > SC.REV_HOLD && !A.revBeep) { sfx('tick', .25); A.revBeep = true; }
    if (A.revT === 0) A.revBeep = false;
    if (A.v > 2.95 && A.bumpCd <= 0) { sfx('whoosh', .22); A.bumpCd = 1.4; }
    if (Math.abs(A.v) < .05 && thr < .05 && brk < .05) {
      A.stopT += dt;
      if (!A.lookDrag) {
        // Desktop Left/Right pans head up to ±1.4 rad when stopped, then pivots at limit
        if (A.stopT > .25 && Math.abs(strCmd) > .01) {
          A.headYaw = cl(A.headYaw + strCmd * 1.95 * dt, -SC.LOOK_YAW, SC.LOOK_YAW);
          A.lookHold = 1.25;
          if (Math.abs(A.headYaw) < SC.LOOK_YAW - .02 || Math.sign(strCmd) !== Math.sign(A.headYaw)) strCmd = 0;
          else strCmd *= .55;
        } else if (A.lookHold > 0) {
          A.lookHold = Math.max(0, A.lookHold - dt);
        } else {
          A.headYaw *= Math.max(0, 1 - 1.35 * dt);
          A.headPit *= Math.max(0, 1 - 1.6 * dt);
        }
      }
    } else {
      A.stopT = 0; A.lookHold = 0; A.lookDrag = false;
      A.headYaw *= Math.max(0, 1 - 6.5 * dt);
      A.headPit *= Math.max(0, 1 - 6.5 * dt);
    }
    viewPit = lerp(SC.BASE_PIT, -.025, sst(.45, 1.35, A.stopT)) + A.accP;

    // Steering (speed-limited bicycle model blended into low-speed foot pivot) & lean
    var maxStr = lerp(SC.STR_LO, SC.STR_HI, sst(.3, SC.V_MAX, Math.abs(A.v))) * (.72 + .28 * grip);
    A.str += (strCmd * maxStr - A.str) * Math.min(1, dt * 10);
    var omega = lerp(strCmd * SC.WALK_W, (A.v / SC.WB) * Math.tan(A.str), sst(.06, .28, Math.abs(A.v)));
    A.hd += omega * dt;
    A.lean += (cl(A.v * omega * SC.LEAN_K, -SC.LEAN_MAX, SC.LEAN_MAX) - A.lean) * Math.min(1, dt * 7);

    // Move & resolve collisions: walls/parapets -> trees/posts/animals -> cars
    ch = Math.cos(A.hd); sh = Math.sin(A.hd);
    var nx = A.x + ch * A.v * dt, nz = A.z + sh * A.v * dt;
    var bump = function (imp) {
      if (imp > .45 && A.bumpCd <= 0) {
        sfx('thud', cl(imp * .42, .25, .85));
        A.shk = Math.max(A.shk || 0, cl(imp * .028, .025, .07));
        A.bumpCd = .35;
      }
    };
    var nose = function (x, z) { return A.v <= .05 || pass(x, z, x + ch * .36, z + sh * .36); };
    if (!pass(A.x, A.z, nx, nz) || !nose(nx, nz)) {
      var px = pass(A.x, A.z, nx, A.z) && nose(nx, A.z), pz = pass(A.x, A.z, A.x, nz) && nose(A.x, nz);
      if (px && !pz) { nz = A.z; bump(Math.abs(sh * A.v)); A.v *= cl(Math.abs(ch) * .92, .2, .92); }
      else if (pz && !px) { nx = A.x; bump(Math.abs(ch * A.v)); A.v *= cl(Math.abs(sh) * .92, .2, .92); }
      else { nx = A.x; nz = A.z; bump(Math.abs(A.v)); A.v *= -.15; }
    }
    var obs = near(nx, nz);
    if (LF.roadAnimals) for (var ra = 0; ra < LF.roadAnimals.length; ra++) { var an = LF.roadAnimals[ra]; if (Math.abs(an.x - nx) < 2 && Math.abs(an.z - nz) < 2) obs.push([an.x, an.z, an.type === 'deer' ? .32 : .2, A.y]); }
    for (var i = 0; i < obs.length; i++) {
      var o = obs[i], dx = nx - o[0], dz = nz - o[1], d = Math.hypot(dx, dz), md = o[2] + SC.R_SC;
      if (d < md && d > 1e-4) {
        var ux = dx / d, uz = dz / d, tx = o[0] + ux * md, tz = o[1] + uz * md;
        if (pass(A.x, A.z, tx, tz)) { nx = tx; nz = tz; } else { nx = A.x; nz = A.z; }
        var vn = -(ch * ux + sh * uz) * A.v;
        if (vn > .12) {
          bump(vn);
          A.hd += Math.sign(-sh * ux + ch * uz || 1) * cl(vn * .14, 0, .22);
          A.v *= cl(1 - (vn / (Math.abs(A.v) + .1)) * .65, .18, .92);
        }
      }
    }
    for (var j = 0; j < cars.length; j++) {
      var c = cars[j], sameDir = ch * c[2] > .45;
      var behind = (c[0] - nx) * c[2];
      var adz = Math.abs(nz - c[1]), adx = Math.abs(nx - c[0]);
      if (sameDir && A.v > .6 && behind > .75 && behind < 3.4 && adz < .50) {
        var passZ = c[1] > 89 ? 88.95 : 89.05, wantSide = Math.sign(passZ - nz || -c[2]);
        if (Math.abs(strCmd) < .35) A.hd += wantSide * c[2] * -.42 * dt;
      }
      if (!sameDir && (nx - c[0]) * c[2] > .8 && (nx - c[0]) * c[2] < 3.6 && adz < .55 && A.honkCd <= 0) { sfx('honk', .65); A.honkCd = 2.5; }
      if (adx < .78 && adz < .41) {
        if (sameDir && behind > .25) {
          nx = c[0] - c[2] * .80;
          var slipZ = nz + Math.sign((c[1] > 89 ? 88.9 : 89.1) - nz || -c[2]) * 1.1 * dt;
          if (pass(A.x, A.z, nx, slipZ)) nz = slipZ;
          A.v = Math.min(A.v, 1.25);
        } else {
          var cx2 = nx, cz2 = nz;
          if ((.41 - adz) <= (.78 - adx) + .12) cz2 = c[1] + (nz >= c[1] ? .42 : -.42);
          else cx2 = c[0] + (nx >= c[0] ? .79 : -.79);
          if (pass(A.x, A.z, cx2, cz2)) { nx = cx2; nz = cz2; } else { nx = A.x; nz = A.z; }
          if (A.honkCd <= 0) { sfx('honk', .9); A.honkCd = 1.6; }
          bump(Math.max(Math.abs(A.v), 1.4)); A.v *= .25;
        }
      }
    }
    A.dist += Math.hypot(nx - A.x, nz - A.z);
    A.x = nx; A.z = nz; A.y = surf(A.x, A.z);
    A.wind = cl((Math.abs(A.v) - .6) / 2.6, 0, 1);
    A.hum = thr > .04 ? cl(.18 + thr * .55 + Math.abs(A.v) / SC.V_MAX * .25, 0, 1) : cl(Math.abs(A.v) / SC.V_MAX * .18, 0, .2);
    A.humF = 110 + Math.abs(A.v) * 95 + thr * 35;
  }

  // Torch state: auto on from dusk, in fog, or under woods canopy; double-tap overrides
  var inWoods = r >= .55 || (typeof kind !== 'undefined' && typeof I === 'function' && kind[I(A.x | 0, A.z | 0)] === 8);
  var autoTorch = E.night > .08 || E.dayl < .58 || E.fog > .25 || inWoods;
  A.torchOn = A.s > 0 && (A.torchMode > 0 ? true : (A.torchMode < 0 ? false : autoTorch));
  var tDark = cl(Math.max(E.night * 1.15, (1 - E.dayl) * .95, E.fog * .55, inWoods ? .55 : 0), 0, 1);
  var tLit = A.torchOn ? Math.max(A.torchMode > 0 ? .55 : 0, tDark) : 0;
  var wantRaise = (A.torchOn && (Math.abs(A.v) < .38 || Math.abs(A.headYaw) > .12 || A.lookDrag)) ? 1 : 0;
  A.torchRaise += (wantRaise - A.torchRaise) * Math.min(1, dt * 6.5);

  // Orthonormal scooter basis (F pitched, U/R rolled by lean) + surface bob
  ch = Math.cos(A.hd); sh = Math.sin(A.hd);
  var cp = Math.cos(A.pit), sp = Math.sin(A.pit), cln = Math.cos(A.lean), sln = Math.sin(A.lean);
  var Fx = ch * cp, Fy = sp, Fz = sh * cp;
  var U0x = -ch * sp, U0y = cp, U0z = -sh * sp, R0x = -sh, R0z = ch;
  var Ux = U0x * cln + R0x * sln, Uy = U0y * cln, Uz = U0z * cln + R0z * sln;
  var Rx = R0x * cln - U0x * sln, Ry = -U0y * sln, Rz = R0z * cln - U0z * sln;
  var spdF = sst(.08, 1.4, Math.abs(A.v));
  var bob = (.002 + .017 * r) * spdF * (.6 * Math.sin(A.dist * 19) + .4 * Math.sin(A.dist * 31));
  if (A.v < -.05) bob += .012 * Math.sin(A.dist * 12);

  var wp = function (o, f, u2, rt) {
    o[0] = A.x + Fx * f + Ux * u2 + Rx * rt;
    o[1] = A.y + Fy * f + Uy * u2 + Ry * rt;
    o[2] = A.z + Fz * f + Uz * u2 + Rz * rt;
  };
  var cs = Math.cos(A.str), ss = Math.sin(A.str);
  var bp = function (o, df, du, dr) { wp(o, SC.BAR_F + df * cs - dr * ss, SC.BAR_U + du + bob, df * ss + dr * cs); };

  // Camera & gaze basis: leads into turns while riding, full shoulder check + pitch when stopped
  wp(_p0, SC.EYE_F, SC.EYE_H + bob * .45, 0);
  var ex = _p0[0], ey = _p0[1], ez = _p0[2];
  var lyw = A.hd + A.str * .52 + A.lean * .38 + A.headYaw;
  var cpit = cl(A.pit * .85 + viewPit + A.headPit, -.65, .58);
  var ccy = Math.cos(lyw), csy = Math.sin(lyw), ccp = Math.cos(cpit), csp = Math.sin(cpit);
  var gFx = ccy * ccp, gFy = csp, gFz = csy * ccp;
  var gUx = -ccy * csp, gUy = ccp, gUz = -csy * csp, gRx = -csy, gRz = ccy;
  eye(ex, ey, ez, ex + gFx * 10, ey + gFy * 10, ez + gFz * 10);
  LF.fpRoll = -A.lean * .85;
  LF.fpFov = 7 * sst(.5, 3.3, A.v);

  // Publish HUD, audio, minimap, and world rider handle (including gaze/torch for animals)
  A.speed = Math.round(Math.abs(A.v) * SC.KMH);
  A.mini[0] = A.x; A.mini[1] = A.z; A.mini[2] = A.hd;
  A._r.x = A.x; A._r.z = A.z; A._r.y = A.y; A._r.hd = A.hd; A._r.v = A.v;
  A._r.torch = tLit; A._r.gYaw = lyw; A._r.gPit = cpit;
  LF.rider = A._r;

  // First-person scooter geometry (22 base boxes + 4 hand-torch boxes)
  var ry = -A.hd, sry = -(A.hd + A.str), cold = E.m === 0 || E.m >= 8, sum = E.m >= 3 && E.m <= 5;
  var handC = cold ? SC.GLOVE : SC.SKIN;
  var slvC = sum ? SC.SKIN : cold ? SC.COAT : (E.m >= 6 ? SC.FAL_SLV : SC.SPR_SLV);
  var slvTh = sum ? .032 : cold ? .046 : .038;
  wp(_p0, .46, .14 + bob, 0); bp(_p1, 0, -.01, 0); stick(_p0, _p1, .034, SC.TEAL);
  bp(_p0, 0, -.044, 0); M.box(_p0[0], _p0[1], _p0[2], .044, .038, .044, SC.DTEAL, sry, A.lean, A.pit);
  bp(_p0, 0, 0, -.148); bp(_p1, 0, 0, .148); stick(_p0, _p1, .020, SC.DARK);
  bp(_p0, 0, 0, -.112); M.box(_p0[0], _p0[1], _p0[2], .027, .027, .068, SC.GRIP, sry, A.lean, A.pit);
  bp(_p0, 0, 0, .112); M.box(_p0[0], _p0[1], _p0[2], .027, .027, .068, SC.GRIP, sry, A.lean, A.pit);
  bp(_p0, .008, .013, 0); M.box(_p0[0], _p0[1], _p0[2], .060, .022, .068, SC.DARK, sry, A.lean, A.pit);
  bp(_p0, .002, .025, 0); M.box(_p0[0], _p0[1], _p0[2], .044, .006, .054, A.gOn ? SC.SCR_ON : SC.SCR_OFF, sry, A.lean, A.pit);
  A.gauge[0] = _p0[0]; A.gauge[1] = _p0[1] + .005; A.gauge[2] = _p0[2];
  bp(_p0, .004, .017, -.066 + (A.bellT > 0 ? .004 * Math.sin(A.bellT * 60) : 0));
  M.box(_p0[0], _p0[1], _p0[2], .022, .017, .022, SC.METAL, sry, A.lean, A.pit);
  bp(_p0, .038 - brk * .018, -.003, -.096); M.box(_p0[0], _p0[1], _p0[2], .011, .009, .052, SC.METAL, sry, A.lean, A.pit);
  bp(_p0, -.016, .007 - thr * .011, .068); M.box(_p0[0], _p0[1], _p0[2], .019, .013, .022, SC.TEAL, sry, A.lean, A.pit);
  bp(_p0, .036, -.022, 0); M.box(_p0[0], _p0[1], _p0[2], .030, .028, .040, SC.DARK, sry, A.lean, A.pit);
  bp(_p0, .052, -.022, 0); M.box(_p0[0], _p0[1], _p0[2], .008, .019, .028, SC.LENS, sry, A.lean, A.pit);

  // Left hand + compact hand torch (lower-left in both 390x844 portrait and 640x430 landscape, angled into the beam)
  var tr = A.torchRaise, tYaw = lerp(A.hd + A.str, lyw + .13, tr), tPit = lerp(A.pit, cpit + .04, tr), tRoll = A.lean * (1 - tr);
  var cty = Math.cos(tYaw), sty = Math.sin(tYaw), ctp = Math.cos(tPit), stp = Math.sin(tPit);
  var tFx = cty * ctp, tFy = stp, tFz = sty * ctp;
  var tUx = -cty * stp, tUy = ctp, tUz = -sty * stp, tRx = -sty, tRz = cty;
  bp(_p4, 0, .002, -.112);
  _p5[0] = ex + gFx * .38 + gUx * (-.118) + gRx * (-.095);
  _p5[1] = ey + gFy * .38 + gUy * (-.118);
  _p5[2] = ez + gFz * .38 + gUz * (-.118) + gRz * (-.095);
  var lhX = lerp(_p4[0], _p5[0], tr), lhY = lerp(_p4[1], _p5[1], tr), lhZ = lerp(_p4[2], _p5[2], tr);
  M.box(lhX, lhY, lhZ, .042, .036, .048, handC, -tYaw, tRoll, tPit);
  M.box(lhX - tFx * .010 + tUx * .011 + tRx * .026, lhY - tFy * .010 + tUy * .011, lhZ - tFz * .010 + tUz * .011 + tRz * .026, .026, .016, .018, handC, -tYaw, tRoll, tPit);
  _p2[0] = lhX - tFx * .026 - tUx * .012 - tRx * .004;
  _p2[1] = lhY - tFy * .026 - tUy * .012;
  _p2[2] = lhZ - tFz * .026 - tUz * .012 - tRz * .004;
  wp(_p4, .04, .44, -.26);
  _p5[0] = ex + gFx * .04 + gUx * (-.30) + gRx * (-.22);
  _p5[1] = ey + gFy * .04 + gUy * (-.30);
  _p5[2] = ez + gFz * .04 + gUz * (-.30) + gRz * (-.22);
  _p3[0] = lerp(_p4[0], _p5[0], tr); _p3[1] = lerp(_p4[1], _p5[1], tr); _p3[2] = lerp(_p4[2], _p5[2], tr);
  stick(_p3, _p2, slvTh, slvC);
  // Hand torch (4 M.box: brushed barrel, flared bezel, proud lens, teal switch)
  var tcX = lhX + tUx * .024, tcY = lhY + tUy * .024, tcZ = lhZ + tUz * .024;
  M.box(tcX + tFx * .018, tcY + tFy * .018, tcZ + tFz * .018, .128, .026, .026, SC.TORCH, -tYaw, tRoll, tPit);
  M.box(tcX + tFx * .080, tcY + tFy * .080, tcZ + tFz * .080, .034, .038, .038, SC.BEZEL, -tYaw, tRoll, tPit);
  M.box(tcX + tFx * .098, tcY + tFy * .098, tcZ + tFz * .098, .012, .030, .030, A.torchOn ? SC.TLENS : SC.SCR_OFF, -tYaw, tRoll, tPit);
  M.box(tcX + tFx * .030 + tUx * .015, tcY + tFy * .030 + tUy * .015, tcZ + tFz * .030 + tUz * .015, .018, .009, .013, SC.TEAL, -tYaw, tRoll, tPit);
  var tlx = tcX + tFx * .108, tly = tcY + tFy * .108, tlz = tcZ + tFz * .108;

  // Right hand, thumb, forearm (always on throttle grip)
  bp(_p0, 0, .002, .112); M.box(_p0[0], _p0[1], _p0[2], .042, .036, .048, handC, sry, A.lean, A.pit);
  bp(_p0, -.010, .009, .084); M.box(_p0[0], _p0[1], _p0[2], .026, .016, .018, handC, sry, A.lean, A.pit);
  bp(_p2, -.026, -.012, .116); wp(_p3, .04, .44, .26); stick(_p3, _p2, slvTh, slvC);

  // Deck & staggered shoes (visible when looking down during unlock or steep drops)
  wp(_p0, .14, .085, 0); M.box(_p0[0], _p0[1], _p0[2], .40, .032, .12, SC.TEAL, ry, A.lean, A.pit);
  wp(_p0, .14, .106, 0); M.box(_p0[0], _p0[1], _p0[2], .36, .014, .10, SC.DARK, ry, A.lean, A.pit);
  var shoeC = cold ? SC.SHOE_C : SC.SHOE_W;
  wp(_p0, .21, .14, -.02); M.box(_p0[0], _p0[1], _p0[2], .16, .052, .064, shoeC, ry + .15, A.lean, A.pit);
  wp(_p0, .03, .14, .025); M.box(_p0[0], _p0[1], _p0[2], .16, .052, .064, shoeC, ry - .25, A.lean, A.pit);

  // Night headlight carpet (round 4, <= 88 G.pt)
  var lit = cl(E.night * 1.15 + E.fog * .4 + E.oc * .25, 0, 1);
  var pitC = Math.max(.72, Math.cos(A.pit));
  if (A.s === 0 && !A.gOn) {
    bp(_p0, .004, .034, lerp(-.024, .024, cl(A.st / .42, 0, 1)));
    G.pt(_p0[0], _p0[1], _p0[2], .05, .15, .95, .88, .75);
  }
  if (A.gOn) G.pt(A.gauge[0], A.gauge[1], A.gauge[2], .026, .10, .88, .80, .05 + .13 * lit);
  if (lit > .05) {
    var bhd = A.hd + A.str * .65, bch = Math.cos(bhd), bsh = Math.sin(bhd);
    var brx = -bsh, brz = bch;
    var inv0 = 1 / 1.45, inv1 = 1 / 9.2, BEAM_A = .22;
    for (var i = 0; i < 14; i++) {
      for (var c = 0; c < 5; c++) {
        var t = (i + ((c * 2) % 5) * .2) / 13.8;
        var d = 1 / (inv0 + (inv1 - inv0) * t);
        var cx = A.x + bch * d, cz = A.z + bsh * d, yCen = surf(cx, cz);
        var sz = Math.min(.18 * d, .14 + .095 * d);
        var u = (c - 2) * .5, hw = .78 * sz;
        var lx = cx + brx * (u * hw), lz = cz + brz * (u * hw), ly = surf(lx, lz);
        if (Math.abs(ly - yCen) > .75) continue;
        var cosB = d / Math.sqrt(d * d + SC.EYE_H * SC.EYE_H);
        var h = Math.min(.38, (.42 * sz) / (cosB * pitC));
        var df = cl((d - 1.45) / 7.75, 0, 1);
        var nearF = .22 + .78 * sst(0, .28, t), farF = Math.pow(1 - df * .84, 1.6);
        var latF = Math.pow(Math.cos(u * 1.24), 2);
        var a = BEAM_A * lit * nearF * farF * latF / (1 + .9 * (1 - t));
        G.pt(lx, ly + h, lz, sz, 1.0, .95, .83, a);
      }
    }
    for (var s = 0; s < 3; s++) {
      var sd = .88 + s * .54, scx = A.x + bch * sd, scz = A.z + bsh * sd, sy0 = surf(scx, scz);
      var ssz = Math.min(.17 * sd, .20 + .09 * sd), slat = .56 + s * .22;
      var scos = sd / Math.sqrt(sd * sd + SC.EYE_H * SC.EYE_H);
      var sh2 = Math.min(.30, (.42 * ssz) / (scos * pitC));
      for (var sg = -1; sg <= 1; sg += 2) {
        var slx = scx + brx * (sg * slat), slz = scz + brz * (sg * slat), sly = surf(slx, slz);
        if (sly < sy0 - .75) continue;
        var srg = rough(slx, slz);
        G.pt(slx, sly + sh2, slz, ssz, srg > .15 ? .78 : .96, srg > .15 ? .88 : .93, srg > .15 ? .62 : .84, .048 * lit * (1 - s * .18));
      }
    }
    for (var k = 0; k < 5; k++) {
      var kd = 2.4 + k * 1.45, kcx = A.x + bch * kd, kcz = A.z + bsh * kd, ky0 = surf(kcx, kcz);
      var ksz = Math.min(.17 * kd, .26 + .08 * kd), khw = .78 * Math.min(.18 * kd, .14 + .095 * kd);
      var klat = khw + .44, kcos = kd / Math.sqrt(kd * kd + SC.EYE_H * SC.EYE_H);
      var kh = Math.min(.36, (.40 * ksz) / (kcos * pitC)), ka = .072 * lit * (1 - k * .15);
      for (var kg = -1; kg <= 1; kg += 2) {
        var klx = kcx + brx * (kg * klat), klz = kcz + brz * (kg * klat), kly = surf(klx, klz);
        var kdy = kly - ky0, krg = rough(klx, klz);
        if (kdy < -.65) {
          var pl = kg * Math.min(khw + .08, .92);
          G.pt(kcx + brx * pl, ky0 + .34, kcz + brz * pl, ksz * .85, .94, .91, .80, ka * .95);
        } else if (kdy > .12) {
          G.pt(klx, ky0 + Math.min(kdy, .55) + .16, klz, ksz, .92, .90, .80, ka * .9);
        } else if (krg > .12) {
          G.pt(klx, kly + kh, klz, ksz, .76, .88, .58, ka);
        } else {
          G.pt(klx, kly + kh, klz, ksz, .96, .93, .84, ka * .55);
        }
      }
    }
    if (E.fog > .2 || E.rain > .3) {
      wp(_p0, 1.1, .64, 0); Sm.pt(_p0[0], _p0[1], _p0[2], .75, .85, .9, .9, .14 * lit * Math.max(E.fog, E.rain));
    }
    if (brk > .1) { wp(_p0, -.55, .14, 0); G.pt(_p0[0], _p0[1], _p0[2], .7, 1, .12, .08, .25 * lit); }
  }

  // Hand torch beam: raycast vs obs (trunks/posts), solid cells (walls), and surf (ground)
  // Budget: <= 38 G.pt (1 rim + 8 cone + <=21 spot + <=8 eyeshine), <= 5 Sm.pt, zero allocations
  if (tLit > .04) {
    var bPit = cpit - .025 * (1 - tr), bcp = Math.cos(bPit), bsp = Math.sin(bPit);
    var rFx = ccy * bcp, rFy = bsp, rFz = csy * bcp;
    var hitT = SC.TORCH_MAX, hitK = -1, hnx = 0, hny = 1, hnz = 0, hitR = .4;
    var rmObs = rm.obs, rmSolid = rm.solid, rmTop = rm.wtop;   // (integration) the top of the wall in a cell, not the ground under it
    var minX = Math.min(ex, ex + rFx * hitT) - .7, maxX = Math.max(ex, ex + rFx * hitT) + .7;
    var minZ = Math.min(ez, ez + rFz * hitT) - .7, maxZ = Math.max(ez, ez + rFz * hitT) + .7;
    var ha = rFx * rFx + rFz * rFz;
    if (rmObs && ha > 1e-5) {
      for (var cj = Math.max(0, Math.floor(minZ)); cj <= Math.min(LF.N - 1, Math.floor(maxZ)); cj++) for (var cix = Math.max(0, Math.floor(minX)); cix <= Math.min(LF.N - 1, Math.floor(maxX)); cix++) { var cell = rmObs.get(I(cix, cj)); if (cell) for (var oi = 0; oi < cell.length; oi++) {   // (integration) RM.obs is a Map of cells
        var ob = cell[oi], ox = ob[0], oz = ob[1];
        var ofx = ox - ex, ofz = oz - ez, hb = ofx * rFx + ofz * rFz;
        if (hb <= 0) continue;
        var or2 = ob[2] + .06, tMid = hb / ha;
        if (tMid > hitT + or2 * 1.5) continue;
        var p2 = ofx * ofx + ofz * ofz - hb * hb / ha;
        if (p2 >= or2 * or2) continue;
        var tH = tMid - Math.sqrt((or2 * or2 - p2) / ha);
        if (tH < .45 || tH >= hitT) continue;
        var hy0 = ey + rFy * tH, oy0 = ob[3] != null ? ob[3] : surf(ox, oz);
        var oTop = ob[4] || (ob[2] >= .16 ? 4.4 : 3.2);
        if (hy0 >= oy0 - .15 && hy0 <= oy0 + oTop) {
          hitT = tH; hitK = 2; hitR = ob[2];
          var ix0 = ex + rFx * tH - ox, iz0 = ez + rFz * tH - oz, il = Math.hypot(ix0, iz0) || 1;
          hnx = ix0 / il; hny = 0; hnz = iz0 / il;
        }
      }
    }}
    var ppx = ex + rFx * .35, ppy = ey + rFy * .35, ppz = ez + rFz * .35;
    var pix = ppx | 0, piz = ppz | 0;
    for (var ts = .55; ts <= hitT; ts += .25) {
      var rx2 = ex + rFx * ts, ry2 = ey + rFy * ts, rz2 = ez + rFz * ts;
      if (rx2 < 1 || rx2 > 175 || rz2 < 1 || rz2 > 175) break;
      var ix = rx2 | 0, iz = rz2 | 0;
      if (rmSolid) {
        var sIdx = typeof I === 'function' ? I(ix, iz) : (iz * 176 + ix);
        var sc = rmSolid[sIdx];
        if (sc) {
          var sTop = rmTop ? rmTop[sIdx] : (sc.top != null ? sc.top : (sc > 1 ? sc : 99));
          if (ry2 <= sTop + .05) {
            var lo = ts - .25, hi = ts;
            for (var bi = 0; bi < 3; bi++) {
              var md = .5 * (lo + hi), mx = ex + rFx * md, my = ey + rFy * md, mz = ez + rFz * md;
              var mIdx = typeof I === 'function' ? I(mx | 0, mz | 0) : ((mz | 0) * 176 + (mx | 0));
              var msc = rmSolid[mIdx], mTop = msc ? (rmTop ? rmTop[mIdx] : (msc.top != null ? msc.top : (msc > 1 ? msc : 99))) : -99;
              if (msc && my <= mTop + .05) hi = md; else lo = md;
            }
            hitT = hi; hitK = 1;
            var hx1 = ex + rFx * hi, hy1 = ey + rFy * hi, hz1 = ez + rFz * hi;
            var hix = hx1 | 0, hiz = hz1 | 0;
            var hIdx = typeof I === 'function' ? I(hix, hiz) : (hiz * 176 + hix);
            var hTop = rmSolid[hIdx] ? (rmTop ? rmTop[hIdx] : (rmSolid[hIdx].top != null ? rmSolid[hIdx].top : 99)) : sTop;
            if (ppy > hTop + .05) {
              hnx = 0; hny = 1; hnz = 0;
            } else {
              var sxN = rFx > 0 ? -1 : 1, szN = rFz > 0 ? -1 : 1;
              var xi = hix + sxN, zi = hiz + szN;
              var xIdx = typeof I === 'function' ? I(xi, hiz) : (hiz * 176 + xi);
              var zIdx = typeof I === 'function' ? I(hix, zi) : (zi * 176 + hix);
              var xOpen = !(rmSolid[xIdx] && hy1 <= (rmTop ? rmTop[xIdx] : 99) + .05);
              var zOpen = !(rmSolid[zIdx] && hy1 <= (rmTop ? rmTop[zIdx] : 99) + .05);
              var fx = rFx > 0 ? (hx1 - hix) : (1 - (hx1 - hix));
              var fz = rFz > 0 ? (hz1 - hiz) : (1 - (hz1 - hiz));
              if (xOpen && !zOpen) { hnx = sxN; hny = 0; hnz = 0; }
              else if (zOpen && !xOpen) { hnx = 0; hny = 0; hnz = szN; }
              else if (fx <= fz) { hnx = sxN; hny = 0; hnz = 0; }
              else { hnx = 0; hny = 0; hnz = szN; }
            }
            break;
          }
        }
      }
      var gsy = surf(rx2, rz2);
      if (ry2 <= gsy) {
        var glo = ts - .25, ghi = ts;
        for (var gi = 0; gi < 3; gi++) {
          var gmd = .5 * (glo + ghi);
          if (ey + rFy * gmd <= surf(ex + rFx * gmd, ez + rFz * gmd)) ghi = gmd; else glo = gmd;
        }
        hitT = ghi; hitK = 0; hnx = 0; hny = 1; hnz = 0;
        break;
      }
      ppx = rx2; ppy = ry2; ppz = rz2; pix = ix; piz = iz;
    }

    // 1 lens glow + 6 soft volumetric air-cone sprites (total torch block <= 39 G.pt with eyeshine)
    G.pt(tlx, tly, tlz, .052, 1.0, .96, .84, .38 * tLit);
    var cEnd = Math.min(hitT, 9.0), ax = ex + rFx * cEnd, ay = ey + rFy * cEnd, az = ez + rFz * cEnd;
    var airBoost = .022 + .038 * Math.max(E.fog, E.rain * .55);
    for (var ci = 0; ci < 6; ci++) {
      var cu = .10 + (ci / 5) * .78, cd = .45 + cu * (cEnd - .45);
      var csz = Math.min(.165 * cd, .065 + .072 * cd);
      var ca = airBoost * tLit * (1 - cu * .74) * sst(.04, .18, cu);
      G.pt(lerp(tlx, ax, cu), lerp(tly, ay, cu), lerp(tlz, az, cu), csz, 1.0, .96, .85, ca);
    }

    // Surface hit illumination (<= 24 G.pt): round warm wall/trunk patch, elliptical ground pool, or level-gaze ground wash
    if (hitK >= 0 && hitT < SC.TORCH_MAX) {
      var hx = ex + rFx * hitT, hy = ey + rFy * hitT, hz = ez + rFz * hitT;
      var fall = Math.pow(cl(1 - hitT / 14.5, 0, 1), 1.15) * tLit;
      if (hitK === 0 || hny > .5) {
        // 19-sprite warm ground/roof pool (1 center + 6 inner + 12 outer, stretched along grazing ray)
        var rp = cl(.34 + hitT * .095, .36, 1.55);
        for (var pi = 0; pi < 19; pi++) {
          var radF = pi === 0 ? 0 : (pi <= 6 ? .38 : .78);
          var ang = pi === 0 ? 0 : (pi <= 6 ? (pi - 1) * 1.0472 : (pi - 7) * .5236 + .2618);
          var fOff = Math.cos(ang) * radF * rp * 1.42, rOff = Math.sin(ang) * radF * rp;
          var plx = hx + ccy * fOff + gRx * rOff, plz = hz + csy * fOff + gRz * rOff;
          var ply = hitK === 0 ? surf(plx, plz) : hy;
          if (hitK === 0 && Math.abs(ply - hy) > .75) continue;
          var psd = Math.hypot(plx - ex, plz - ez);
          var psz = Math.min(.175 * psd, Math.max(.26, rp * .82));
          var pcos = Math.max(.28, psd / Math.hypot(psd, Math.max(.25, ey - ply)));
          var ph = Math.min(.36, (.42 * psz) / (pcos * pitC));
          var pw = pi === 0 ? .38 : (pi <= 6 ? .26 : .12);
          var prg = rough(plx, plz);
          G.pt(plx, ply + ph, plz, psz, prg > .15 ? .90 : 1.0, prg > .15 ? .96 : .96, prg > .15 ? .72 : .84, fall * pw);
        }
      } else {
        // 19-sprite soft round warm patch on vertical wall or trunk (sized to stay gap-free from 1 to 10+ u)
        var wsz = Math.min(.172 * hitT, .28 + .085 * hitT), rPatch = wsz * .95;
        var rw = hitK === 2 ? Math.min(rPatch, hitR * 1.15 + .07) : rPatch;
        var rh = hitK === 2 ? rPatch * 1.08 : rPatch;
        var pull = Math.min(hitT * .22, .15 + hitT * .014);
        var wtx = -hnz, wtz = hnx, bx = hx + hnx * pull, bz = hz + hnz * pull;
        for (var wi = 0; wi < 19; wi++) {
          var wr = wi === 0 ? 0 : (wi <= 6 ? .42 : .88);
          var wa = wi === 0 ? 0 : (wi <= 6 ? (wi - 1) * 1.0472 : (wi - 7) * .5236 + .2618);
          var tu = Math.cos(wa) * wr * rw, tv = Math.sin(wa) * wr * rh;
          var ww = wi === 0 ? .32 : (wi <= 6 ? .20 : .095);
          var wg = wi === 0 ? .96 : (wi <= 6 ? .94 : .90);
          var wb = wi === 0 ? .84 : (wi <= 6 ? .79 : .70);
          G.pt(bx + wtx * tu, hy + tv, bz + wtz * tu, wsz, 1.0, wg, wb, fall * ww);
        }
        // 2-sprite base bounce where wall/trunk meets the ground
        var baseY = surf(bx, bz);
        if (hy - baseY < 2.6) {
          var bsz = Math.min(.172 * hitT, .34 + hitT * .06);
          G.pt(bx + wtx * .24, baseY + .16, bz + wtz * .24, bsz, .96, .93, .80, fall * .13);
          G.pt(bx - wtx * .24, baseY + .16, bz - wtz * .24, bsz, .96, .93, .80, fall * .13);
        }
        // 3-sprite subtle lower-cone grass/road lead when hitting a distant wall or trunk
        if (hitT > 3.8 && bPit < .08) {
          var leadF = sst(.08, -.08, bPit) * tLit;
          for (var li = 0; li < 3; li++) {
            var ld = 2.3 + li * 1.35;
            if (ld >= hitT - .6) break;
            var lcx = ex + ccy * ld, lcz = ez + csy * ld, lcy = surf(lcx, lcz);
            var lsz = Math.min(.172 * ld, .22 + .095 * ld);
            var lcos = ld / Math.hypot(ld, Math.max(.25, ey - lcy));
            var lh2 = Math.min(.34, (.42 * lsz) / (lcos * pitC));
            var lrg = rough(lcx, lcz);
            G.pt(lcx, lcy + lh2, lcz, lsz, lrg > .15 ? .88 : 1.0, lrg > .15 ? .95 : .95, lrg > .15 ? .70 : .82, leadF * .14 * (1 - li * .22));
          }
        }
      }
    } else if (bPit < .14) {
      // 15-sprite staggered lower-cone ground wash when gazing level or slightly down across open ground
      var gWash = sst(.14, -.09, bPit) * tLit;
      if (gWash > .02) {
        var gInv0 = 1 / 2.4, gInv1 = 1 / 10.0;
        for (var gi2 = 0; gi2 < 5; gi2++) {
          for (var gc = 0; gc < 3; gc++) {
            var gt = (gi2 + ((gc * 2) % 3) * .33) / 4.8;
            var gd = 1 / (gInv0 + (gInv1 - gInv0) * gt);
            var gcx = ex + ccy * gd, gcz = ez + csy * gd, gy0 = surf(gcx, gcz);
            var gsz = Math.min(.175 * gd, .20 + .095 * gd);
            var gu = gc - 1, glx = gcx + gRx * (gu * .48 * gsz), glz = gcz + gRz * (gu * .48 * gsz);
            var gly = surf(glx, glz);
            if (Math.abs(gly - gy0) > .85) continue;
            var gcos = gd / Math.hypot(gd, Math.max(.25, ey - gly));
            var gh = Math.min(.36, (.42 * gsz) / (gcos * pitC));
            var gFade = (.35 + .65 * sst(0, .3, gt)) * Math.pow(1 - gt * .78, 1.35) * (gu === 0 ? 1.0 : .68);
            var grg = rough(glx, glz);
            G.pt(glx, gly + gh, glz, gsz, grg > .15 ? .88 : 1.0, grg > .15 ? .95 : .95, grg > .15 ? .70 : .83, gWash * .17 * gFade);
          }
        }
      }
    }

    // Deer & geese eyeshine inside the torch gaze cone (<= 8 G.pt)
    if (LF.roadAnimals) {
      var eyeCnt = 0;
      for (var ea = 0; ea < LF.roadAnimals.length && eyeCnt < 4; ea++) {
        var an2 = LF.roadAnimals[ea], isDeer = an2.type === 'deer';
        var eyA = surf(an2.x, an2.z) + (isDeer ? .72 : .34);
        var edx = an2.x - ex, edy = eyA - ey, edz = an2.z - ez, ed = Math.hypot(edx, edy, edz);
        if (ed < .8 || ed > SC.TORCH_MAX || ed > hitT + .85) continue;
        var cosA = (edx * rFx + edy * rFy + edz * rFz) / ed;
        if (cosA < .935) continue;
        var cf = sst(.935, .985, cosA) * cl(1 - ed / 14.5, 0, 1) * tLit;
        var eh = Math.hypot(edx, edz) || 1, es = isDeer ? .055 : .032;
        var epx = (-edz / eh) * es, epz = (edx / eh) * es, esz = .042 + .010 * ed;
        G.pt(an2.x + epx, eyA, an2.z + epz, esz, .76, 1.0, .44, .95 * cf);
        G.pt(an2.x - epx, eyA, an2.z - epz, esz, .76, 1.0, .44, .95 * cf);
        eyeCnt++;
      }
    }

    // Raindrops / snowflakes glinting inside the torch beam (5 Sm.pt)
    if (E.rain > .15 || E.S > .15) {
      var isSn = E.S > E.rain, wInt = Math.max(E.rain, E.S);
      for (var fi = 0; fi < 5; fi++) {
        var fph = fr(A.t * (isSn ? .55 : 1.7) + fi * .371);
        var fd = 1.1 + fr(fi * .618 + Math.floor(A.t * .5) * .13) * Math.min(5.2, cEnd - .9);
        var fRad = .08 + fd * .075;
        var fRt = (Math.sin(fi * 4.7 + A.t * 1.9) * .85) * fRad;
        var fUp = (.5 - fph) * fRad * 1.9;
        var fpx = ex + rFx * fd + gRx * fRt + gUx * fUp;
        var fpy = ey + rFy * fd + gUy * fUp;
        var fpz = ez + rFz * fd + gRz * fRt + gUz * fUp;
        Sm.pt(fpx, fpy, fpz, isSn ? .06 : .05, isSn ? .94 : .92, isSn ? .96 : .94, isSn ? 1.0 : .88, .32 * tLit * wInt * Math.sin(fph * 3.1416));
      }
    }
  }

  // Wheel spray in rain/snow & subtle peripheral speed wisps above 18 km/h
  if (Math.abs(A.v) > .6 && (E.rain > .2 || snow > .15)) {
    var sd2 = (A.t * 30 & 1) ? .11 : -.11;
    wp(_p0, -.32, .12, sd2);
    Sm.pt(_p0[0], _p0[1], _p0[2], .22, snow > .15 ? .92 : .75, snow > .15 ? .94 : .78, .85, .28 * Math.max(E.rain, snow));
  }
  if (A.v > 2.1 && ((A.t * 60 | 0) & 3) === 0) {
    var ws = ((A.t * 30 | 0) & 1) ? .85 : -.85;
    wp(_p0, 2.8, .45 + fr(A.t * 7.3) * .35, ws);
    Sm.pt(_p0[0], _p0[1], _p0[2], .26, .92, .94, .96, .08 * cl((A.v - 2.1) / 1.2, 0, 1));
  }
}

const ACTS = [reedbirds, kick, capsUp, gather, float, mushrooms, golf, campfire, stargaze, breath, rake, sled];
// ---------- the climbing gym in the rec centre, where 攀壁之女 works (designed and written by Gemini Neon): entry, scene switch, the room, her, climbing, sounds
var time = 0;   // (integration) the gym's own running clock, for flicker, sway and breath
var pulse = function (p, a, b, r) { return sst(a, a + r, p) * (1 - sst(b - r, b, p)); };
// Shared gym state and module constants (no per-frame allocations)
(function (LF) {
'use strict';

var GYM = LF.gymState = {
phase: 'idle', // 'idle' | 'enter' | 'inside' | 'exit'
pt: 0, // phase timer (seconds)
fade: 0, // 0..1 full-screen dim veil drawn by ui.js
doorAng: 0, // 0..1.35 rad door leaf swing
from: null, // { ride, rx, rz, rhd, tx, ty, tz }
mode: 'walk', // 'walk' | 'climb'
spot: 0, // current walk vantage index
camX: 5.0, camY: 0.88, camZ: 1.05,
yaw: 0, pitch: 0.08, // yaw 0 = south (+z), +yaw = right (-x/west)
tx: 5.0, ty: 0.88, tz: 1.05,
insideT: 0, // seconds spent inside this visit
hudT: 0, // temporary HUD message timer
hudMsg: '',
closedMsgT: 0,
npcFellOnce: false,
npcToppedOnce: false,
playerTopped: false // persists across visits; also mirrored to LF.gymTopped
};

LF.gym = false;
LF.gymFade = 0;
LF.gymTopped = false;

// Open 08:00-22:00 every month (E.clock runs 5..29)
LF.gymIsOpen = function () {
return E.clock >= 8 && E.clock < 22;
};

// Peak poem hour: August (E.m === 5), 13:00-16:00
LF.gymIsPeak = function () {
return E.m === 5 && E.clock >= 13 && E.clock <= 16;
};

// Called by ui.js each frame to decide whether to show the floating "进馆" pill.
// Returns { show, open, label }
LF.gymEntryPrompt = function (target) {
if (GYM.phase !== 'idle') return { show: false, open: false, label: '' };
var near = false;
if (LF.act && LF.act.ride && LF.rider) {
var dx = LF.rider.x - 76.0, dz = LF.rider.z - 91.0;
if (dx * dx + dz * dz < 9.0 && Math.abs(LF.rider.v || 0) < 1.8) near = true;
} else if (!LF.act && target) {
var ox = target.x - 76.0, oz = target.z - 95.0;
if (ox * ox + oz * oz < 144.0) near = true; // within 12 units of (76, 95)
}
var open = LF.gymIsOpen();
return { show: near, open: open, label: open ? '进馆' : '馆已闭' };
};

// Call from exterior LF.life() (only when !LF.gym) to draw the two north door
// leaves and warm porch glow during open hours, culled by distance.
var C_LEAF = [0.22, 0.25, 0.28], C_GLASS_OUT = [0.34, 0.44, 0.50];
var C_LEAF_OUT = [0.22, 0.24, 0.26], C_BAR_OUT = [0.76, 0.76, 0.74];
function drawOutDoorLeaf(hx, hz, dir, a, w, h) {
// dir = +1 (west hinge, closed along +x) or -1 (east hinge, closed along -x); swings outward (-z)
var ca = Math.cos(a), sa = Math.sin(a), ry = dir > 0 ? a : -a;
var cx, cz;
// Outer stile (at hinge)
cx = hx + dir * 0.035 * ca; cz = hz - 0.035 * sa;
M.box(cx, 24.72, cz, 0.07, h, 0.045, C_LEAF_OUT, ry, 0, 0);
// Meeting stile (at tip)
cx = hx + dir * (w - 0.03) * ca; cz = hz - (w - 0.03) * sa;
M.box(cx, 24.72, cz, 0.06, h, 0.045, C_LEAF_OUT, ry, 0, 0);
// Top rail, bottom kick-plate, and push-bar (open glass in between reveals lit vestibule)
cx = hx + dir * (w * 0.5) * ca; cz = hz - (w * 0.5) * sa;
M.box(cx, 24.04 + h - 0.04, cz, w, 0.08, 0.045, C_LEAF_OUT, ry, 0, 0);
M.box(cx, 24.14, cz, w, 0.20, 0.045, C_LEAF_OUT, ry, 0, 0);
M.box(cx, 24.68, cz, w * 0.76, 0.04, 0.065, C_BAR_OUT, ry, 0, 0);
}
LF.gymDrawOutsideDoor = function (target) {
var dx = target.x - 76.0, dz = target.z - 91.6;
if (dx * dx + dz * dz > 1600) return;

var a = GYM.phase === 'enter' ? GYM.doorAng : 0;
drawOutDoorLeaf(75.24, 91.50, 1, a, 0.74, 1.34);
drawOutDoorLeaf(76.76, 91.50, -1, a, 0.74, 1.34);

if (LF.gymIsOpen()) {
var g = 0.28 + 0.52 * (1 - E.dayl);
G.pt(74.92, 25.10, 91.78, 0.55, 1.0, 0.86, 0.62, g);
G.pt(77.08, 25.10, 91.78, 0.55, 1.0, 0.86, 0.62, g);
var vg = 0.36 + 0.34 * (1 - E.dayl);
G.pt(76.00, 25.24, 91.70, 0.68, 1.0, 0.89, 0.68, vg * 0.78);
G.pt(76.00, 24.64, 91.76, 1.45, 1.0, 0.86, 0.62, vg * 0.16);
}
};

// Triggered by the floating "进馆" pill OR her August medallion card's "进馆" button.
// src: 'scooter' | 'overview' | 'medallion'
LF.enterGym = function (src) {
if (GYM.phase !== 'idle') return false;
if (!LF.gymIsOpen()) {
GYM.closedMsgT = 2.6;
if (LF.toast) LF.toast('馆已闭（八时至廿二时开）');
return false;
}

var fromRide = !!(LF.act && LF.act.ride && LF.rider);
GYM.from = {
src: src || (fromRide ? 'scooter' : 'overview'),
ride: fromRide,
rx: fromRide ? LF.rider.x : 76.0,
rz: fromRide ? LF.rider.z : 89.4,
rhd: fromRide ? LF.rider.hd : -Math.PI * 0.5,
tx: LF.target ? LF.target.x : 76.0,
ty: LF.target ? LF.target.y : 24.5,
tz: LF.target ? LF.target.z : 94.0
};

GYM.phase = 'enter';
GYM.pt = 0;
GYM.doorAng = 0;
GYM.mode = 'walk';
GYM.spot = 0;
GYM.camX = 5.0; GYM.camY = 0.88; GYM.camZ = 0.45;
GYM.tx = 5.0; GYM.ty = 0.88; GYM.tz = 1.15;
GYM.yaw = 0; GYM.pitch = 0.06;
GYM.wasDown = false;
GYM.insideT = 0;
GYM.npcFellOnce = false;
GYM.npcToppedOnce = false;
GYM.hudT = 0;
GYM.hudMsg = '';
LF.fpFov = 0;

LF.act = {
gym: true,
m: E.m,
t: 0, dt: 0.016, s: 0, st: 0, dur: 99999,
look: 0,
hint: '拖：环顾 · 点地：移步 · 点岩点：攀石',
hud: ''
};
if (LF.gymResetActors) LF.gymResetActors();
if (LF.gymAudio) LF.gymAudio.sfx('gym_door', 0.72);
return true;
};

// Smooth exit (called when tapping the interior north door, X button, or Escape)
// Pass immediate=true as a safety fallback if tearing down forcibly.
LF.exitGym = function (immediate) {
if (GYM.phase === 'idle') return;
LF.fpFov = 0;
GYM.hudT = 0;
GYM.hudMsg = '';
if (LF.act) LF.act.hud = '';
if (immediate) {
if (LF.gym) LF.gymExitScene();
GYM.phase = 'idle';
GYM.fade = 0;
LF.gymFade = 0;
restoreReturnLocation();
return;
}
if (GYM.phase === 'exit') return;
GYM.phase = 'exit';
GYM.pt = 0;
GYM.mode = 'walk';
if (LF.gymAudio) {
LF.gymAudio.sfx('gym_door', 0.65);
LF.gymAudio.setDoorOpen(1.0);
}
};

// Restores scooter ride or overview after switching back to world scene
function restoreReturnLocation() {
var f = GYM.from;
LF.act = null;
LF.fp = null;
LF.fpFov = 0;
if (LF.afterGym) LF.afterGym(f);   // (integration) ui.js restores its overview controls
if (f && f.ride && LF.startRide) {
LF.startRide(76.0, 89.4, -Math.PI * 0.5);
if (LF.rider) LF.rider.v = 0;
} else if (f && LF.target) {
LF.target.set(f.tx, f.ty, f.tz);
}
}

// Called once per frame by ui.js even after exit switches back to world scene,
// so the final 0.35s fade-out completes smoothly in the outdoor world.
LF.gymStepFade = function (dt) {
if (GYM.phase === 'idle' && GYM.fade > 0) {
GYM.fade = Math.max(0, GYM.fade - dt * 2.8);
LF.gymFade = GYM.fade;
}
if (GYM.closedMsgT > 0) GYM.closedMsgT = Math.max(0, GYM.closedMsgT - dt);
};

// Handles enter/exit camera glides, door swing, fade veil, and cicada filter sweep.
// Returns true while transitioning (caller skips normal walk/climb input).
LF.gymStepTransition = function (dt) {
if (GYM.phase === 'enter') {
GYM.pt += dt;
if (GYM.pt < 0.48) {
var u = cl(GYM.pt / 0.48, 0, 1);
GYM.doorAng = sst(0.0, 0.72, u) * 1.28;
GYM.fade = sst(0.55, 1.0, u);
LF.gymFade = GYM.fade;
var ez = lerp(89.55, 91.38, u);
var ey = lerp(23.95, 24.92, sst(0.1, 0.9, u));
LF.fp = [76.0, ey, ez, 76.0, ey + 0.04, 93.6];
if (LF.gymAudio) LF.gymAudio.setDoorOpen(0.5 + 0.5 * u);
return true;
}
if (!LF.gym) {
LF.gymEnterScene();
if (LF.gymAudio) LF.gymAudio.setDoorOpen(0.0);
}
var v = cl((GYM.pt - 0.48) / 0.42, 0, 1);
GYM.doorAng = (1 - sst(0.0, 0.85, v)) * 1.28;
GYM.fade = 1 - sst(0.0, 0.85, v);
LF.gymFade = GYM.fade;
GYM.camZ = lerp(0.42, 1.15, sst(0, 1, v));
LF.fp = [GYM.camX, GYM.camY, GYM.camZ, GYM.camX, 1.35, 5.5];
if (v >= 1) {
GYM.phase = 'inside';
GYM.doorAng = 0;
GYM.fade = 0;
LF.gymFade = 0;
}
return true;
}

if (GYM.phase === 'exit') {
GYM.pt += dt;
var w = cl(GYM.pt / 0.42, 0, 1);
GYM.doorAng = sst(0.0, 0.72, w) * 1.28;
GYM.fade = sst(0.42, 1.0, w);
LF.gymFade = GYM.fade;
var cx = lerp(GYM.camX, 5.0, w), cz = lerp(GYM.camZ, 0.25, w);
LF.fp = [cx, 0.88, cz, 5.0, 0.68, -4.0];
if (w >= 1) {
LF.gymExitScene();
GYM.phase = 'idle';
GYM.doorAng = 0;
restoreReturnLocation();
}
return true;
}
return false;
};
})(window.LF = window.LF || {});

(function (LF) {
'use strict';

var gymScene = null, gymHemi = null, gymKey = null, gymFill = null;
var bgCol = new THREE.Color();

// Lazily builds the dedicated interior THREE.Scene with tight 14x14 shadow frustum
function ensureGymScene() {
if (gymScene) return gymScene;
gymScene = new THREE.Scene();
gymScene.fog = null; // no outdoor fog inside the hall

// Cool stone ceiling bounce + warm charcoal mat bounce
gymHemi = new THREE.HemisphereLight(0xdbe3ee, 0x3b342d, 0.68);
gymScene.add(gymHemi);

// Key DirectionalLight: tight 14x14 ortho frustum gives crisp shadows on holds & overhangs
gymKey = new THREE.DirectionalLight(0xfff1dc, 0.92);
gymKey.position.set(1.8, 8.5, -1.5);
gymKey.target.position.set(5.0, 1.5, 3.8);
gymKey.castShadow = true;
gymKey.shadow.mapSize.width = 1024;
gymKey.shadow.mapSize.height = 1024;
gymKey.shadow.camera.left = -7;
gymKey.shadow.camera.right = 7;
gymKey.shadow.camera.top = 7;
gymKey.shadow.camera.bottom = -7;
gymKey.shadow.camera.near = 1.0;
gymKey.shadow.camera.far = 22.0;
gymKey.shadow.bias = -0.0014;
gymKey.shadow.normalBias = 0.018;
gymScene.add(gymKey);
gymScene.add(gymKey.target);

// Local warm lamp light kept permanently in scene (intensity 0 normally so shaders never recompile)
// Illuminates the stone and mats during her smile ("若暗室之忽明一灯")
gymFill = new THREE.PointLight(0xffcb84, 0.0, 8.0, 1.5);
gymFill.position.set(3.3, 1.15, 2.0);
gymScene.add(gymFill);

LF.gymScene = gymScene;
LF.gymLights = { hemi: gymHemi, key: gymKey, fill: gymFill };
return gymScene;
}

// Exact switch-in order: create scene -> detach shared layers from world -> attach to gymScene -> flip flag
LF.gymEnterScene = function () {
var gs = ensureGymScene();
var ws = LF.scene;
if (ws) {
ws.remove(LF.mobs);
ws.remove(LF.G.m);
ws.remove(LF.Sm.m);
}
gs.add(LF.mobs);
gs.add(LF.G.m);
gs.add(LF.Sm.m);
LF.gym = true;
};

// Exact switch-out order: flip flag -> detach from gymScene -> re-attach to world scene
LF.gymExitScene = function () {
LF.gym = false;
var gs = gymScene, ws = LF.scene;
if (gs) {
gs.remove(LF.mobs);
gs.remove(LF.G.m);
gs.remove(LF.Sm.m);
}
if (ws) {
ws.add(LF.mobs);
ws.add(LF.G.m);
ws.add(LF.Sm.m);
}
};

// Replaces LF.applyEnv while inside: updates sky outside clerestory windows,
// indoor daylight/lamp balance, and sprite uPx scale.
LF.gymApplyEnv = function (pxScale) {
if (!gymScene) return;

if (LF.G && LF.G.m.material.uniforms && LF.G.m.material.uniforms.uPx) {
LF.G.m.material.uniforms.uPx.value = pxScale;
}
if (LF.Sm && LF.Sm.m.material.uniforms && LF.Sm.m.material.uniforms.uPx) {
LF.Sm.m.material.uniforms.uPx.value = pxScale;
}

var dl = E.dayl, oc = E.oc || 0, peak = LF.gymIsPeak();
var sr = lerp(0.07, peak ? 0.60 : 0.46, dl) * (1 - 0.18 * oc);
var sg = lerp(0.10, peak ? 0.77 : 0.66, dl) * (1 - 0.14 * oc);
var sb = lerp(0.19, peak ? 0.94 : 0.88, dl) * (1 - 0.10 * oc);
bgCol.setRGB(sr, sg, sb);
gymScene.background = bgCol;

gymHemi.intensity = lerp(0.50, 0.76, dl);
gymHemi.color.setRGB(lerp(0.88, 0.88, dl), lerp(0.80, 0.90, dl), lerp(0.68, 0.95, dl));
gymKey.intensity = lerp(0.66, peak ? 1.12 : 0.92, dl) * (1 - 0.15 * oc);
gymKey.color.setRGB(1.0, lerp(0.87, peak ? 0.91 : 0.96, dl), lerp(0.70, peak ? 0.73 : 0.90, dl));

if (peak) {
// Slanting afternoon sun through the west clerestory windows onto the mats
gymKey.position.set(-4.2, 7.6, 1.5);
} else {
var sunAng = cl((E.clock - 8) / 14, 0, 1);
gymKey.position.set(lerp(6.4, -2.8, sunAng), lerp(7.2, 8.6, dl), lerp(-1.8, 1.2, sunAng));
}
};
})(window.LF = window.LF || {});

(function (LF) {
'use strict';

var GYM = LF.gymState;

// Palette constants (flat untextured voxel look matching world art style)
var C_FLOOR = [0.46, 0.44, 0.41], C_CEIL = [0.34, 0.34, 0.35];
var C_TRUSS = [0.22, 0.23, 0.25], C_WALL = [0.64, 0.61, 0.56];
var C_TRIM = [0.24, 0.25, 0.27], C_MULL = [0.26, 0.27, 0.29];
var C_SLAB = [0.60, 0.56, 0.50], C_VERT = [0.53, 0.52, 0.50];
var C_OVER = [0.44, 0.43, 0.44], C_VOL = [0.47, 0.46, 0.44];
var C_MAT = [0.21, 0.24, 0.29], C_SEAM = [0.15, 0.17, 0.21];
var C_WOOD = [0.62, 0.49, 0.35], C_WOOD_D = [0.34, 0.25, 0.18];
var C_SLATE = [0.27, 0.28, 0.30], C_CHALK = [0.92, 0.91, 0.88];
var C_BUCK = [0.30, 0.33, 0.36], C_LAMP = [0.20, 0.21, 0.22];
var C_LAMP_IN = [0.96, 0.89, 0.72], C_VOTIVE = [0.48, 0.34, 0.22];
var C_TEAL_V = [0.30, 0.54, 0.58], C_VOT_OFF= [0.28, 0.26, 0.24];
var C_SHOE_A = [0.26, 0.34, 0.48], C_SHOE_B = [0.52, 0.28, 0.24];
var C_TOWEL = [0.56, 0.74, 0.80];

// Five colour-coded bouldering problems (grades by colour only; no text/numbers)
// sec: 0 south-slab, 1 south-vert, 2 south-overhang, 3 east-boulder
// Each hold: [u (x on south, z on east), y, size]
var ROUTES = LF.gymRoutes = [
{ // 0: Yellow — Slab
col: [0.92, 0.78, 0.18], east: false, snap: 0.22, pumpRate: 0.055,
holds: [
[2.75, 0.58, 0.12], [3.22, 0.62, 0.12], [2.88, 0.98, 0.12],
[3.42, 1.24, 0.11], [2.95, 1.56, 0.11], [3.50, 1.84, 0.11],
[3.12, 2.16, 0.11], [3.60, 2.46, 0.12], [3.28, 2.74, 0.14]
]
},
{ // 1: Green — Vertical + volume
col: [0.24, 0.68, 0.34], east: false, snap: 0.19, pumpRate: 0.080,
holds: [
[4.65, 0.60, 0.11], [5.15, 0.64, 0.11], [4.82, 1.02, 0.10],
[5.36, 1.32, 0.10], [4.90, 1.64, 0.10], [5.52, 1.92, 0.09],
[5.12, 2.24, 0.10], [5.62, 2.52, 0.10], [5.28, 2.78, 0.13]
]
},
{ // 2: Coral-Red — Vertical into overhang corner
col: [0.86, 0.31, 0.24], east: false, snap: 0.16, pumpRate: 0.110,
holds: [
[5.78, 0.62, 0.10], [6.22, 0.66, 0.10], [5.95, 1.04, 0.09],
[6.44, 1.32, 0.09], [6.08, 1.62, 0.09], [6.62, 1.90, 0.09],
[6.32, 2.22, 0.09], [6.78, 2.52, 0.10], [6.48, 2.78, 0.12]
]
},
{ // 3: Cobalt Blue — Overhang + roof lip
col: [0.18, 0.44, 0.86], east: false, snap: 0.135, pumpRate: 0.150,
holds: [
[7.05, 0.64, 0.09], [7.58, 0.68, 0.09], [7.22, 1.04, 0.08],
[7.78, 1.34, 0.08], [7.34, 1.66, 0.08], [7.90, 1.96, 0.08],
[7.46, 2.26, 0.09], [7.72, 2.56, 0.09], [7.42, 2.80, 0.12]
]
},
{ // 4: Bone White — East boulder wall
col: [0.91, 0.89, 0.84], east: true, snap: 0.17, pumpRate: 0.095,
holds: [
[2.65, 0.60, 0.10], [3.22, 0.64, 0.10], [2.85, 1.02, 0.10],
[3.48, 1.32, 0.10], [3.02, 1.64, 0.09], [3.68, 1.96, 0.09],
[3.24, 2.26, 0.10], [3.82, 2.52, 0.10], [3.46, 2.76, 0.13]
]
}
];

// Exact surface projection so holds, NPCs, and climbing hands sit flush on slab/vert/overhang
var _surf = { x: 0, y: 0, z: 0, nx: 0, ny: 0, nz: -1 };
LF.gymSurf = function (east, u, y) {
if (east) {
// East wall leans slightly west (-x) into the room by 8 deg
_surf.x = 9.52 - (y - 0.24) * 0.14;
_surf.y = y;
_surf.z = u;
_surf.nx = -0.99; _surf.ny = -0.14; _surf.nz = 0;
return _surf;
}
_surf.x = u; _surf.y = y;
if (u < 4.2) {
// Slab tilted +12 deg away (+z)
_surf.z = 5.25 + (y - 0.24) * 0.2126;
_surf.nx = 0; _surf.ny = 0.208; _surf.nz = -0.978;
} else if (u < 6.2) {
// Plumb vertical
_surf.z = 5.55;
_surf.nx = 0; _surf.ny = 0; _surf.nz = -1;
} else {
// Kickboard -> 23 deg overhang -> vertical headwall over roof lip
if (y < 0.74) {
_surf.z = 5.75;
_surf.nx = 0; _surf.ny = 0; _surf.nz = -1;
} else if (y <= 2.48) {
_surf.z = 5.75 - (y - 0.74) * 0.431;
_surf.nx = 0; _surf.ny = -0.396; _surf.nz = -0.918;
} else {
_surf.z = 4.66;
_surf.nx = 0; _surf.ny = 0; _surf.nz = -1;
}
}
return _surf;
};

// Walkable vantage spots for one-finger tap movement
var SPOTS = [
{ x: 5.0, y: 0.88, z: 1.15, yaw: 0.00 }, // 0: Entrance looking south at wall
{ x: 3.1, y: 0.88, z: 1.85, yaw: 0.45 }, // 1: Near front desk & nine lamps
{ x: 3.3, y: 1.12, z: 3.25, yaw: 0.00 }, // 2: Mat edge — Slab
{ x: 5.2, y: 1.12, z: 3.25, yaw: 0.00 }, // 3: Mat edge — Vertical
{ x: 7.3, y: 1.12, z: 3.15, yaw: -0.08 }, // 4: Mat edge — Overhang
{ x: 7.5, y: 1.12, z: 3.25, yaw: -1.45 }, // 5: Facing East boulder wall
{ x: 1.4, y: 0.82, z: 3.55, yaw: -1.25 } // 6: Beside west resting bench
];
LF.gymSpots = SPOTS;

// NPC climbers & resters (3 regular gym-goers)
var NPCS = [
{ // NPC 0: climbs Green Vertical, occasionally slips onto mat (~18s) for her to steady
role: 'climb', route: 1, h: 1, nextH: 2, prog: 0, state: 'climb', st: 0,
x: 5.0, y: 0.24, z: 4.5, fallY: 1.6, skin: [0.80, 0.65, 0.54],
shirt: [0.34, 0.44, 0.58], pants: [0.18, 0.19, 0.22], hair: [0.22, 0.16, 0.11]
},
{ // NPC 1: climbs Yellow Slab; completes a first top-out around t~52s for idle viewers
role: 'climb', route: 0, h: 0, nextH: 1, prog: 0, state: 'rest', st: 6.0,
x: 3.1, y: 0.24, z: 3.9, fallY: 1.2, skin: [0.86, 0.72, 0.60],
shirt: [0.68, 0.36, 0.28], pants: [0.20, 0.22, 0.24], hair: [0.10, 0.09, 0.08]
},
{ // NPC 2: resting on the west bench, rubbing chalk, watching the wall
role: 'bench', x: 0.62, y: 0.34, z: 2.85,
skin: [0.76, 0.60, 0.46], shirt: [0.32, 0.46, 0.36],
pants: [0.22, 0.21, 0.20], hair: [0.16, 0.13, 0.10]
}
];

// Reset actors cleanly on each gym entry
LF.gymResetActors = function () {
NPCS[0].state = 'climb'; NPCS[0].h = 1; NPCS[0].nextH = 2; NPCS[0].prog = 0; NPCS[0].st = 0;
NPCS[1].state = 'rest'; NPCS[1].h = 0; NPCS[1].nextH = 1; NPCS[1].prog = 0; NPCS[1].st = 4.0;
if (LF.gymResetHer) LF.gymResetHer();
if (LF.gymResetClimb) LF.gymResetClimb();
};

// --- Draw Room Static Shell + Clerestory Window Trees (~37 boxes) ---
var C_TRUNK = [0.28, 0.20, 0.14], C_CROWN = [0.22, 0.44, 0.19];
var C_OUT_PAVE = [0.56, 0.54, 0.51], C_OUT_ROAD = [0.24, 0.25, 0.27];
var C_OUT_GRASS = [0.28, 0.48, 0.22], C_OUT_HALL = [0.50, 0.30, 0.24];
var C_OUT_WIN = [0.24, 0.30, 0.36], C_OUT_POST = [0.16, 0.17, 0.19];
var C_BAR_IN = [0.76, 0.76, 0.74], C_SUN_MAT = [0.43, 0.42, 0.38];
var C_SUN_FLR = [0.66, 0.61, 0.51];
var OUT_TREES = [
[3.6, -7.2, 1.6], [5.8, -8.8, 1.7], [1.6, -5.8, 1.5],
[-4.2, 1.8, 1.8], [-4.5, 4.5, 1.7]
];
function drawInDoorLeaf(hx, hz, dir, a, w, h) {
var ca = Math.cos(a), sa = Math.sin(a), ry = dir > 0 ? a : -a;
var cx, cz;
// Outer stile (hinge), meeting stile (tip), top rail, kick rail, push-bar
cx = hx + dir * 0.032 * ca; cz = hz - 0.032 * sa;
M.box(cx, h * 0.5, cz, 0.065, h, 0.045, C_TRIM, ry, 0, 0);
cx = hx + dir * (w - 0.028) * ca; cz = hz - (w - 0.028) * sa;
M.box(cx, h * 0.5, cz, 0.055, h, 0.045, C_TRIM, ry, 0, 0);
cx = hx + dir * (w * 0.5) * ca; cz = hz - (w * 0.5) * sa;
M.box(cx, h - 0.04, cz, w, 0.08, 0.045, C_TRIM, ry, 0, 0);
M.box(cx, 0.09, cz, w, 0.18, 0.045, C_TRIM, ry, 0, 0);
M.box(cx, 0.60, cz, w * 0.76, 0.035, 0.065, C_BAR_IN, ry, 0, 0);
}
function drawOutsideBackdrop() {
var dl = E.dayl, sn = E.S || 0;
var autumn = E.m >= 7 && E.m <= 8, winter = E.m >= 9;
var lit = lerp(0.32, 1.0, dl);

C_OUT_GRASS[0] = lerp(0.28, 0.86, sn) * lit;
C_OUT_GRASS[1] = lerp(0.49, 0.88, sn) * lit;
C_OUT_GRASS[2] = lerp(0.21, 0.90, sn) * lit;
C_OUT_PAVE[0] = 0.56 * lit; C_OUT_PAVE[1] = 0.54 * lit; C_OUT_PAVE[2] = 0.51 * lit;
C_OUT_ROAD[0] = 0.24 * lit; C_OUT_ROAD[1] = 0.25 * lit; C_OUT_ROAD[2] = 0.27 * lit;
C_OUT_HALL[0] = 0.50 * lit; C_OUT_HALL[1] = 0.30 * lit; C_OUT_HALL[2] = 0.24 * lit;
C_OUT_BELL[0] = 0.54 * lit; C_OUT_BELL[1] = 0.24 * lit; C_OUT_BELL[2] = 0.19 * lit;
C_OUT_STONE[0] = 0.74 * lit; C_OUT_STONE[1] = 0.72 * lit; C_OUT_STONE[2] = 0.68 * lit;
C_OUT_COPPER[0] = 0.28 * lit; C_OUT_COPPER[1] = 0.52 * lit; C_OUT_COPPER[2] = 0.46 * lit;
C_CROWN[0] = (winter ? 0.36 : autumn ? 0.72 : 0.22) * lit;
C_CROWN[1] = (winter ? 0.35 : autumn ? 0.46 : 0.47) * lit;
C_CROWN[2] = (winter ? 0.34 : autumn ? 0.14 : 0.18) * lit;
C_OUT_WIN[0] = dl < 0.45 ? 0.82 : 0.24 * lit;
C_OUT_WIN[1] = dl < 0.45 ? 0.68 : 0.34 * lit;
C_OUT_WIN[2] = dl < 0.45 ? 0.42 : 0.42 * lit;

// Exterior landing apron and three steps down to street verge (y -1.0)
M.box(5.0, -0.50, -0.50, 3.00, 1.00, 1.00, C_OUT_PAVE);
M.box(5.0, -0.50, -1.165, 3.00, 1.00, 0.34, C_OUT_PAVE);
M.box(5.0, -0.665, -1.50, 3.00, 0.67, 0.34, C_OUT_PAVE);
M.box(5.0, -0.83, -1.835, 3.00, 0.34, 0.34, C_OUT_PAVE);

// Open green lawn across Third Street, west verge, Third Street, and campus road
M.box(4.5, -1.10, -11.0, 28.0, 0.16, 22.0, C_OUT_GRASS);
M.box(-6.0, -1.10, 2.5, 12.0, 0.16, 12.0, C_OUT_GRASS);
M.box(4.5, -1.01, -3.5, 28.0, 0.06, 2.2, C_OUT_ROAD); // Third Street
M.box(-2.4, -1.01, 2.0, 2.2, 0.06, 14.0, C_OUT_ROAD); // Campus road (west)

// Campus Bell Tower on the right edge of the lawn (world 79, 86 -> local 8.0, -6.2)
M.box(8.0, -0.55, -6.2, 1.50, 0.90, 1.50, C_OUT_STONE);
M.box(8.0, 2.10, -6.2, 1.15, 4.40, 1.15, C_OUT_BELL);
M.box(8.0, 4.70, -6.2, 1.10, 0.85, 1.10, C_OUT_STONE);
M.box(8.0, 5.55, -6.2, 0.78, 0.85, 0.78, C_OUT_COPPER);

// Brick hall to the north-west of the lawn (world x 71-73, z 80-84 -> local x 0.8, z -10.5)
M.box(0.4, 1.10, -10.6, 3.8, 4.2, 3.2, C_OUT_HALL);
M.box(0.0, 1.10, -8.96, 0.75, 1.10, 0.08, C_OUT_WIN);
M.box(1.5, 1.10, -8.96, 0.75, 1.10, 0.08, C_OUT_WIN);

// Distant hall on the far north side of the lawn (keeps center lawn open and green)
M.box(6.5, 1.00, -18.5, 9.0, 4.0, 2.2, C_OUT_HALL);

// Two streetlamps along Third Street
for (var li = 0; li < 2; li++) {
var lx = li === 0 ? 2.1 : 7.3;
M.box(lx, 0.55, -2.45, 0.10, 3.10, 0.10, C_OUT_POST);
M.box(lx, 2.08, -2.62, 0.18, 0.10, 0.34, C_OUT_POST);
if (dl < 0.55) {
G.pt(lx, 2.00, -2.74, 1.15, 1.0, 0.86, 0.58, (1 - dl) * 0.72);
}
}

// Swaying campus trees on the lawn and along the west road
var sw = Math.sin(time * 1.35) * (0.04 + 0.14 * (E.wind || 0));
for (var ti = 0; ti < OUT_TREES.length; ti++) {
var tr = OUT_TREES[ti], tx = tr[0], tz = tr[1], cr = tr[2];
var sOff = sw * (ti & 1 ? 1 : -1);
M.box(tx, 0.85, tz, 0.30, 3.7, 0.30, C_TRUNK);
M.box(tx + sOff, 3.05, tz, cr * 1.15, cr * 0.88, cr * 1.15, C_CROWN);
M.box(tx + sOff * 1.2, 4.00, tz, cr * 0.75, cr * 0.65, cr * 0.75, C_CROWN);
}
}
var C_OUT_BELL = [0.54, 0.24, 0.19], C_OUT_STONE = [0.74, 0.72, 0.68];
var C_OUT_COPPER = [0.28, 0.52, 0.46];
var C_SUN_MAT_OUT = [0.265, 0.290, 0.325], C_SUN_MAT_IN = [0.330, 0.350, 0.365];
var C_SUN_FLR_OUT = [0.520, 0.490, 0.445], C_SUN_FLR_IN = [0.585, 0.545, 0.480];
function drawRoomShell() {
drawOutsideBackdrop();

// Floor & ceiling + 4 dark steel roof trusses
M.box(5.0, -0.05, 3.0, 10.2, 0.10, 6.2, C_FLOOR);
M.box(5.0, 4.55, 3.0, 10.2, 0.10, 6.2, C_CEIL);
for (var i = 0; i < 4; i++) {
M.box(1.4 + i * 2.4, 4.22, 3.0, 0.14, 0.22, 5.9, C_TRUSS);
}

// North wall (z = 0): proportional doorway x 4.30-5.70, y 0-1.28; clerestory windows y 2.6-4.0
M.box(2.15, 1.30, -0.06, 4.30, 2.60, 0.12, C_WALL); // west-north lower
M.box(7.85, 1.30, -0.06, 4.30, 2.60, 0.12, C_WALL); // east-north lower
M.box(5.00, 1.94, -0.06, 1.40, 1.32, 0.12, C_WALL); // above door (y 1.28-2.60)
M.box(5.00, 4.25, -0.06, 10.0, 0.50, 0.12, C_WALL); // top header
M.box(0.30, 3.30, -0.06, 0.60, 1.40, 0.12, C_WALL); // piers
M.box(5.00, 3.30, -0.06, 1.40, 1.40, 0.12, C_WALL);
M.box(9.70, 3.30, -0.06, 0.60, 1.40, 0.12, C_WALL);
M.box(2.35, 3.30, -0.04, 0.08, 1.40, 0.08, C_MULL); // window mullions
M.box(7.65, 3.30, -0.04, 0.08, 1.40, 0.08, C_MULL);

// Door jambs, header, and open-frame glass leaves (swing outward toward -z)
M.box(4.28, 0.64, -0.02, 0.06, 1.28, 0.14, C_TRIM);
M.box(5.72, 0.64, -0.02, 0.06, 1.28, 0.14, C_TRIM);
M.box(5.00, 1.30, -0.02, 1.50, 0.06, 0.14, C_TRIM);
drawInDoorLeaf(4.31, -0.01, 1, GYM.doorAng, 0.68, 1.26);
drawInDoorLeaf(5.69, -0.01, -1, GYM.doorAng, 0.68, 1.26);

// West wall (x = 0): lower wall + clerestory windows y 2.6-4.0
M.box(-0.06, 1.30, 3.0, 0.12, 2.60, 6.0, C_WALL);
M.box(-0.06, 4.25, 3.0, 0.12, 0.50, 6.0, C_WALL);
M.box(-0.06, 3.30, 0.4, 0.12, 1.40, 0.8, C_WALL);
M.box(-0.06, 3.30, 5.6, 0.12, 1.40, 0.8, C_WALL);
M.box(-0.04, 3.30, 3.0, 0.08, 1.40, 0.08, C_MULL);

// South and East back shells
M.box(5.0, 2.25, 6.06, 10.0, 4.50, 0.12, C_WALL);
M.box(10.06, 2.25, 3.0, 0.12, 4.50, 6.0, C_WALL);
}

// --- Draw Bouldering Walls & Volumes (R1 Pure Bouldering, ~15 boxes) ---
function drawWalls() {
// Slab (x 2.2-4.2, +12 deg away)
M.box(3.2, 1.59, 5.56, 2.0, 2.76, 0.08, C_SLAB, 0, 0.21, 0);
M.box(3.2, 2.95, 5.91, 2.0, 0.08, 0.22, C_TRIM);

// Vertical (x 4.2-6.2, plumb) + 2 low-profile geometric volumes (flush, never block climb camera)
M.box(5.2, 1.59, 5.59, 2.0, 2.70, 0.08, C_VERT);
M.box(5.2, 2.95, 5.79, 2.0, 0.08, 0.44, C_TRIM);
M.box(4.78, 1.36, 5.52, 0.36, 0.36, 0.11, C_VOL, 0, 0.16, 0.32);
M.box(5.68, 2.04, 5.52, 0.34, 0.36, 0.11, C_VOL, 0, -0.14, -0.28);

// Overhang + Roof Lip (x 6.2-8.4)
M.box(7.3, 0.49, 5.79, 2.2, 0.50, 0.08, C_OVER);
M.box(7.3, 1.61, 5.41, 2.2, 1.91, 0.08, C_OVER, 0, -0.41, 0);
M.box(7.3, 2.48, 4.86, 2.2, 0.08, 0.46, C_OVER);
M.box(7.3, 2.71, 4.70, 2.2, 0.46, 0.08, C_VERT);
M.box(7.3, 2.95, 5.34, 2.2, 0.08, 1.36, C_TRIM);
M.box(6.2, 1.60, 5.40, 0.08, 2.72, 0.90, C_OVER);
M.box(8.4, 1.60, 5.40, 0.08, 2.72, 0.90, C_OVER);

// East bouldering face (x ~9.45, z 1.5-5.2, gentle 8 deg lean) + flush volume
M.box(9.38, 1.59, 3.35, 0.08, 2.74, 3.70, C_SLAB, 0, 0, 0.14);
M.box(9.62, 2.95, 3.35, 0.72, 0.08, 3.70, C_TRIM);
M.box(9.31, 1.62, 3.55, 0.14, 0.42, 0.46, C_VOL, 0.08, 0.22, 0.14);
}

// --- Draw Holds for all 5 routes (45 boxes) ---
function drawHolds() {
var climbing = GYM.mode === 'climb';
var cr = LF.gymClimb;
for (var ri = 0; ri < ROUTES.length; ri++) {
var rt = ROUTES[ri], hs = rt.holds;
for (var hi = 0; hi < hs.length; hi++) {
var h = hs[hi], s = LF.gymSurf(rt.east, h[0], h[1]), sz = h[2];
var hx = s.x + s.nx * (sz * 0.45);
var hy = s.y + s.ny * (sz * 0.45);
var hz = s.z + s.nz * (sz * 0.45);
M.box(hx, hy, hz, rt.east ? sz * 0.75 : sz * 1.15, sz * 0.65, rt.east ? sz * 1.15 : sz * 0.75, rt.col, 0.2 * (hi & 1), 0, 0.15 * ((hi % 3) - 1));

// Subtle chalky glint on reachable next holds while climbing
if (climbing && cr && cr.rIdx === ri && cr.state === 'climb') {
var activeCur = cr.hand === 0 ? cr.lh : cr.rh;
var otherCur = cr.hand === 0 ? cr.rh : cr.lh;
if (hi > activeCur && hi <= Math.max(activeCur, otherCur) + 2) {
var pulseA = 0.22 + 0.14 * Math.sin(time * 4.5 + hi);
G.pt(hx + s.nx * 0.06, hy, hz + s.nz * 0.06, 0.16, 1.0, 0.98, 0.92, pulseA);
}
}
}
}
}

// --- Draw Crash Mats, Front Desk, Nine Lamps (+10th), Cubbies, Bench, Pendants (~65 boxes) ---
function drawFurniture() {
// Thick crash mats + panel seams (seams sit at y 0.2475 so they read cleanly across sun patches)
M.box(5.8, 0.12, 4.10, 7.6, 0.24, 3.30, C_MAT);
M.box(8.85, 0.12, 2.05, 1.5, 0.24, 1.10, C_MAT);
M.box(4.2, 0.2475, 4.10, 0.04, 0.007, 3.28, C_SEAM);
M.box(6.2, 0.2475, 4.10, 0.04, 0.007, 3.28, C_SEAM);
M.box(8.2, 0.2475, 4.10, 0.04, 0.007, 3.28, C_SEAM);
M.box(5.8, 0.2475, 4.10, 7.58, 0.007, 0.04, C_SEAM);

// Front desk (north-west: x 1.0-2.9, z 0.95-1.45)
M.box(1.95, 0.30, 1.25, 1.85, 0.60, 0.42, C_WOOD);
M.box(1.95, 0.62, 1.25, 1.92, 0.05, 0.48, C_SLATE);
M.box(1.06, 0.30, 0.72, 0.14, 0.60, 0.70, C_WOOD);
M.box(1.28, 0.74, 1.22, 0.05, 0.20, 0.05, C_LAMP);
M.box(1.32, 0.84, 1.22, 0.14, 0.08, 0.10, C_LAMP);
G.pt(1.34, 0.80, 1.22, 0.38, 1.0, 0.88, 0.66, 0.42);
M.box(2.55, 0.66, 1.22, 0.22, 0.04, 0.14, C_WOOD_D);

// Shoe cubbies behind desk
M.box(1.95, 0.75, 0.14, 1.86, 1.50, 0.22, C_WOOD_D);
M.box(1.95, 0.50, 0.17, 1.82, 0.04, 0.22, C_WOOD);
M.box(1.95, 1.00, 0.17, 1.82, 0.04, 0.22, C_WOOD);
for (var s = 0; s < 5; s++) {
var sx = 1.22 + s * 0.36;
M.box(sx - 0.05, 0.56, 0.18, 0.08, 0.07, 0.14, (s & 1) ? C_SHOE_A : C_SHOE_B);
M.box(sx + 0.05, 0.56, 0.18, 0.08, 0.07, 0.14, (s & 1) ? C_SHOE_A : C_SHOE_B);
M.box(sx, 1.06, 0.18, 0.12, 0.07, 0.14, (s & 1) ? C_SHOE_B : C_SHOE_A);
}

// L1: The Nine Lamps (index 6 river-teal for July's woman) + 10th on player first top-out
M.box(1.95, 1.66, 0.16, 1.92, 0.05, 0.20, C_WOOD_D);
for (var li = 0; li < 10; li++) {
var lx = 1.12 + li * 0.185;
var isJuly = (li === 6), isTenth = (li === 9);
var lit = !isTenth || GYM.playerTopped;
var vCol = !lit ? C_VOT_OFF : isJuly ? C_TEAL_V : C_VOTIVE;
M.box(lx, 1.72, 0.17, 0.055, 0.075, 0.055, vCol);
if (lit) {
var flk = 0.88 + 0.12 * Math.sin(time * 3.1 + li * 1.9);
if (isJuly) {
G.pt(lx, 1.78, 0.18, 0.24, 0.24, 0.88, 0.96, 0.68 * flk);
} else {
G.pt(lx, 1.78, 0.18, 0.22, 1.00, 0.76, 0.38, 0.58 * flk);
}
}
}

// West resting bench
M.box(0.55, 0.30, 3.50, 0.56, 0.06, 2.20, C_WOOD);
M.box(0.55, 0.14, 2.55, 0.48, 0.26, 0.08, C_WOOD_D);
M.box(0.55, 0.14, 3.50, 0.48, 0.26, 0.08, C_WOOD_D);
M.box(0.55, 0.14, 4.45, 0.48, 0.26, 0.08, C_WOOD_D);

// Two chalk buckets placed cleanly off her patrol & top-out sightlines
M.box(2.35, 0.36, 3.05, 0.22, 0.24, 0.22, C_BUCK);
M.box(2.35, 0.48, 3.05, 0.16, 0.03, 0.16, C_CHALK);
M.box(7.45, 0.36, 2.58, 0.22, 0.24, 0.22, C_BUCK);
M.box(7.45, 0.48, 2.58, 0.16, 0.03, 0.16, C_CHALK);

// Six overhead pendant lamps
var lGlow = lerp(0.75, 0.32, E.dayl);
for (var px = 0; px < 3; px++) {
for (var pz = 0; pz < 2; pz++) {
var cx = 2.6 + px * 2.4, cz = 1.9 + pz * 2.2;
M.box(cx, 4.22, cz, 0.04, 0.52, 0.04, C_LAMP);
M.box(cx, 3.92, cz, 0.30, 0.14, 0.30, C_LAMP);
M.box(cx, 3.84, cz, 0.20, 0.04, 0.20, C_LAMP_IN);
G.pt(cx, 3.76, cz, 1.05, 1.0, 0.90, 0.72, lGlow);
}
}

// August peak (13:00-16:00): nested penumbra/core light patches + slanting shafts + dust motes
if (LF.gymIsPeak() && (E.oc || 0) < 0.6) {
// Floor sunlit patch (nested penumbra + core)
M.box(1.55, 0.0020, 2.05, 1.24, 0.003, 1.14, C_SUN_FLR_OUT);
M.box(1.55, 0.0045, 2.05, 0.84, 0.003, 0.76, C_SUN_FLR_IN);

// Mat sunlit patches (nested slate-tinted penumbra + core, beneath mat seams at y 0.2475)
M.box(3.35, 0.2418, 3.25, 1.56, 0.003, 1.34, C_SUN_MAT_OUT);
M.box(3.35, 0.2442, 3.25, 1.04, 0.003, 0.88, C_SUN_MAT_IN);
M.box(4.85, 0.2418, 4.35, 1.50, 0.003, 1.28, C_SUN_MAT_OUT);
M.box(4.85, 0.2442, 4.35, 0.98, 0.003, 0.84, C_SUN_MAT_IN);

// Gentle warm light bounce softening the mat patch edges
G.pt(3.35, 0.32, 3.25, 1.65, 1.0, 0.92, 0.72, 0.08);
G.pt(4.85, 0.32, 4.35, 1.60, 1.0, 0.92, 0.72, 0.08);

// Three slanting light shafts from west clerestory onto the floor & mats
for (var bi = 0; bi < 3; bi++) {
var z0 = 1.55 + bi * 1.25;
var xEnd = 3.2 + bi * 0.95;
for (var si = 0; si < 9; si++) {
var u = (si + 0.5) / 9;
var sx = lerp(0.18, xEnd, u);
var sy = lerp(3.45, 0.42, u);
var sz = z0 + u * 0.65;
var aBeam = 0.09 * Math.sin(u * Math.PI);
G.pt(sx, sy, sz, lerp(0.65, 1.35, u), 1.0, 0.92, 0.68, aBeam);
}
}
// Slowly drifting sunlit dust motes
for (var mi = 0; mi < 15; mi++) {
var f = fr(mi * 0.31 + time * 0.025);
var bIdx = mi % 3;
var mx = lerp(0.35, 3.1 + bIdx * 0.95, f) + Math.sin(time * 0.6 + mi) * 0.10;
var my = lerp(3.35, 0.45, f) + Math.cos(time * 0.5 + mi * 1.3) * 0.06;
var mz = 1.55 + bIdx * 1.25 + f * 0.65 + Math.sin(time * 0.4 + mi * 2.1) * 0.14;
var env = Math.sin(f * Math.PI);
G.pt(mx, my, mz, 0.09, 1.0, 0.95, 0.78, 0.50 * env);
Sm.pt(mx, my, mz, 0.24, 1.0, 0.93, 0.75, 0.14 * env);
}
}
}

// --- Articulated voxel climber/rester (14 boxes) ---
function drawArticulatedPerson(x, y, z, yaw, skin, shirt, pants, hair, pose, phase) {
var ca = Math.cos(yaw), sa = Math.sin(yaw);
var sit = pose === 'sit';
var py = sit ? y + 0.16 : y;
// Legs: local +x is forward along heading (cos yaw, sin yaw)
if (sit) {
M.box(x + ca * 0.13 - sa * 0.09, py - 0.04, z + sa * 0.13 + ca * 0.09, 0.32, 0.11, 0.11, pants, -yaw, 0, 0);
M.box(x + ca * 0.13 + sa * 0.09, py - 0.04, z + sa * 0.13 - ca * 0.09, 0.32, 0.11, 0.11, pants, -yaw, 0, 0);
M.box(x + ca * 0.27 - sa * 0.09, py - 0.22, z + sa * 0.27 + ca * 0.09, 0.10, 0.28, 0.10, pants, -yaw, 0, 0);
M.box(x + ca * 0.27 + sa * 0.09, py - 0.22, z + sa * 0.27 - ca * 0.09, 0.10, 0.28, 0.10, pants, -yaw, 0, 0);
} else {
var step = pose === 'climb' ? Math.sin(phase) * 0.09 : 0;
M.box(x - sa * 0.09, py + 0.22 + step, z + ca * 0.09, 0.11, 0.44, 0.11, pants, -yaw, 0, 0);
M.box(x + sa * 0.09, py + 0.22 - step, z - ca * 0.09, 0.11, 0.44, 0.11, pants, -yaw, 0, 0);
}
// Torso, head, hair (local +x forward, local +z right)
var ty = sit ? py + 0.20 : py + 0.58;
M.box(x, ty, z, 0.16, 0.34, 0.24, shirt, -yaw, 0, 0);
M.box(x, ty + 0.27, z, 0.18, 0.19, 0.18, skin, -yaw, 0, 0);
M.box(x - ca * 0.02, ty + 0.35, z - sa * 0.02, 0.20, 0.09, 0.20, hair, -yaw, 0, 0);
// Arms: rz tilts top toward/away from heading +x (reach into wall when climbing)
var armUp = pose === 'climb' ? 0.22 : pose === 'fall' ? 0.14 : -0.05;
var armFwd = pose === 'climb' ? 0.08 : sit ? 0.10 : 0.02;
var armRz = pose === 'climb' ? -0.32 : sit ? -0.35 : 0.08;
var a1 = pose === 'climb' ? Math.sin(phase) * 0.12 : 0;
var a2 = sit ? Math.sin(time * 2.2) * 0.025 : -a1;
M.box(x - sa * 0.17 + ca * armFwd, ty + armUp + a1, z + ca * 0.17 + sa * armFwd, 0.08, 0.30, 0.08, skin, -yaw, 0, armRz);
M.box(x + sa * 0.17 + ca * armFwd, ty + armUp + a2, z - ca * 0.17 + sa * armFwd, 0.08, 0.30, 0.08, skin, -yaw, 0, armRz);
}

// --- Update & Draw NPCs + July's Woman on August Afternoons ---
var C_JULY_SKIN = [0.85, 0.72, 0.62], C_JULY_TOP = [0.36, 0.62, 0.72];
var C_JULY_PANT = [0.22, 0.26, 0.32], C_JULY_HAIR = [0.09, 0.08, 0.08];

function updateAndDrawNPCs(dt) {
for (var i = 0; i < NPCS.length; i++) {
var n = NPCS[i];
if (n.role === 'bench') {
drawArticulatedPerson(n.x, n.y, n.z, 0.15, n.skin, n.shirt, n.pants, n.hair, 'sit', 0);
continue;
}

var rt = ROUTES[n.route], hs = rt.holds;
if (n.state === 'rest') {
n.st -= dt;
drawArticulatedPerson(n.x, 0.24, n.z, Math.PI * 0.5, n.skin, n.shirt, n.pants, n.hair, 'stand', 0);
if (n.st <= 0) {
n.state = 'climb'; n.h = 0; n.nextH = 1; n.prog = 0;
}
} else if (n.state === 'climb') {
n.prog += dt * (i === 0 ? 0.34 : 0.26);
if (n.prog >= 1) {
n.prog = 0;
n.h = n.nextH;
// Scripted fall for NPC 0 (~18s in) so idle viewers see her steady a fall
if (i === 0 && n.h === 5 && (!GYM.npcFellOnce || Math.sin(time * 7.3) > 0.35)) {
n.state = 'fall'; n.st = 0;
var sf = LF.gymSurf(rt.east, hs[n.h][0], hs[n.h][1]);
n.x = sf.x; n.fallY = Math.max(0.6, sf.y - 0.55); n.z = sf.z - 0.45;
GYM.npcFellOnce = true;
} else if (n.h >= hs.length - 1) {
// Reached the top!
n.state = 'top'; n.st = 0;
// For idle viewers who haven't climbed yet, NPC 1's first top-out earns her smile (~52s)
if (i === 1 && !GYM.npcToppedOnce && !GYM.playerTopped && GYM.mode === 'walk') {
GYM.npcToppedOnce = true;
if (LF.gymTriggerHerSmile) LF.gymTriggerHerSmile(n.x, 2.75, 5.4, 'npc');
}
} else {
n.nextH = n.h + 1;
}
}
var ha = hs[n.h], hb = hs[Math.min(hs.length - 1, n.nextH)];
var ux = lerp(ha[0], hb[0], sst(0, 1, n.prog));
var uy = lerp(ha[1], hb[1], sst(0, 1, n.prog));
var su = LF.gymSurf(rt.east, ux, uy);
n.x = su.x; n.z = su.z - 0.30;
drawArticulatedPerson(su.x, Math.max(0.24, su.y - 0.62), su.z - 0.24, Math.PI * 0.5, n.skin, n.shirt, n.pants, n.hair, 'climb', n.h * 1.4 + n.prog * 3.14);
} else if (n.state === 'fall') {
n.st += dt;
var fy = Math.max(0.24, n.fallY - 4.8 * n.st * n.st);
if (fy <= 0.24 && n.st < 0.65 && n.fallY > 0.25) {
n.fallY = 0.24; // landed once
if (LF.gymAudio) LF.gymAudio.sfx('mat_thud', 0.62);
for (var c = 0; c < 5; c++) Sm.pt(n.x + (c - 2) * 0.14, 0.34, n.z, 0.26, 0.92, 0.91, 0.88, 0.28);
if (LF.gymTriggerHerSteady) LF.gymTriggerHerSteady(n.x, n.z, 'npc');
}
drawArticulatedPerson(n.x, fy, n.z, -Math.PI * 0.5, n.skin, n.shirt, n.pants, n.hair, fy > 0.26 ? 'fall' : 'sit', 0);
if (n.st > 3.2) { n.state = 'rest'; n.st = 5.5; n.z = 3.9; }
} else if (n.state === 'top') {
n.st += dt;
var stp = LF.gymSurf(rt.east, hs[hs.length - 1][0], hs[hs.length - 1][1]);
drawArticulatedPerson(stp.x, 2.22, stp.z - 0.24, Math.PI * 0.5, n.skin, n.shirt, n.pants, n.hair, 'climb', 0);
if (n.st > 3.6) { n.state = 'rest'; n.st = 8.0; n.z = 3.85; }
}
}

// July's woman ("七月覆舟之女") seated quietly on the west bench during August 13:00-16:00
if (LF.gymIsPeak()) {
drawArticulatedPerson(0.62, 0.34, 4.02, -0.10, C_JULY_SKIN, C_JULY_TOP, C_JULY_PANT, C_JULY_HAIR, 'sit', 0);
// Folded pale-blue river towel & shoes beside her
M.box(0.56, 0.36, 4.38, 0.26, 0.06, 0.18, C_TOWEL);
M.box(0.84, 0.05, 4.05, 0.14, 0.08, 0.08, C_SHOE_A);
}
}

// --- Explore (Walk & Look) Controls ---
var _projV = new THREE.Vector3();
function stepWalk(dt) {
var A = LF.act;
// Finger-tracking look from press start (matches integration note #3)
if (GS && GS.down) {
if (!GYM.wasDown) {
GYM.yaw0 = GYM.yaw;
GYM.pitch0 = GYM.pitch;
GYM.wasDown = true;
}
if (!TAP) {
GYM.yaw = GYM.yaw0 - GS.dx * 2.4;
GYM.pitch = cl(GYM.pitch0 + GS.dy * 1.6, -0.55, 0.65);
}
} else {
GYM.wasDown = false;
}

// Desktop WASD / arrow movement inside room bounds
if (LF.keys) {
var sp = 1.65 * dt;
var fx = -Math.sin(GYM.yaw), fz = Math.cos(GYM.yaw);
var rx = -Math.cos(GYM.yaw), rz = -Math.sin(GYM.yaw);
var mx = 0, mz = 0;
if (LF.keys.up) { mx += fx; mz += fz; }
if (LF.keys.down) { mx -= fx; mz -= fz; }
if (LF.keys.right) { mx += rx; mz += rz; }
if (LF.keys.left) { mx -= rx; mz -= rz; }
if (mx || mz) {
GYM.tx = cl(GYM.tx + mx * sp, 1.05, 8.65);
GYM.tz = cl(GYM.tz + mz * sp, 0.85, 4.45);
GYM.ty = (GYM.tx > 2.0 && GYM.tz > 2.3) ? 1.12 : 0.88;
}
}

// Tap handling: north glass door -> exit; start hold -> climb; else advance vantage
if (TAP) {
var nx = (GS.px0 > 1.5 ? GS.px0 / innerWidth : GS.px0) * 2 - 1;
var ny = -(GS.py0 > 1.5 ? GS.py0 / innerHeight : GS.py0) * 2 + 1;
var cam = LF.camera;
var pickedRoute = -1, bestD = 0.22;
if (cam) {
_projV.set(5.0, 0.72, 0.02).project(cam);
if (_projV.z < 1 && Math.hypot(_projV.x - nx, _projV.y - ny) < 0.24 && GYM.camZ < 2.4) {
LF.exitGym(false);
return;
}
for (var ri = 0; ri < ROUTES.length; ri++) {
var rt = ROUTES[ri], h0 = rt.holds[1];
var su = LF.gymSurf(rt.east, h0[0], h0[1]);
_projV.set(su.x, su.y, su.z).project(cam);
if (_projV.z < 1) {
var d = Math.hypot(_projV.x - nx, _projV.y - ny);
if (d < bestD) { bestD = d; pickedRoute = ri; }
}
}
}
if (pickedRoute >= 0 && LF.gymStartClimb) {
LF.gymStartClimb(pickedRoute);
return;
}
GYM.spot = (GYM.spot + 1) % SPOTS.length;
var sp0 = SPOTS[GYM.spot];
GYM.tx = sp0.x; GYM.ty = sp0.y; GYM.tz = sp0.z;
}

var k = 1 - Math.exp(-dt * 5.0);
GYM.camX = lerp(GYM.camX, GYM.tx, k);
GYM.camY = lerp(GYM.camY, GYM.ty, k);
GYM.camZ = lerp(GYM.camZ, GYM.tz, k);

var lx = GYM.camX - Math.sin(GYM.yaw) * Math.cos(GYM.pitch) * 3.0;
var ly = GYM.camY + Math.sin(GYM.pitch) * 3.0;
var lz = GYM.camZ + Math.cos(GYM.yaw) * Math.cos(GYM.pitch) * 3.0;
LF.fp = [GYM.camX, GYM.camY, GYM.camZ, lx, ly, lz];
LF.fpFov = 0;
A.hint = '拖：环顾 · 点地：移步 · 点岩点：攀石';
}

// Expose brief HUD setter used by Her and Climb Mode
LF.gymHud = function (text, sec) {
GYM.hudMsg = text;
GYM.hudT = sec || 4.0;
if (LF.act) LF.act.hud = text;
};

// Main activity loop invoked by LF.runAct()
LF.gymAct = function () {
if (LF.hidePeople) LF.hidePeople(LF.gymScene);
var A = LF.act, dt = cl(A.dt || 0.016, 0.001, 0.05);
time += dt;

// Unified HUD countdown across walk, climb, fall, top-out, and exit (never sticks)
if (GYM.phase === 'exit') {
GYM.hudT = 0;
GYM.hudMsg = '';
A.hud = '';
} else if (GYM.hudT > 0) {
GYM.hudT -= dt;
A.hud = GYM.hudT > 0 ? GYM.hudMsg : '';
} else if (LF.gym && GYM.insideT < 5.5 && LF.gymIsPeak() && GYM.mode === 'walk') {
A.hud = '蝉声隔户，如渗入石。';
} else {
A.hud = '';
}

var inTrans = LF.gymStepTransition(dt);
if (!LF.gym) return;

GYM.insideT += dt;
drawRoomShell();
drawWalls();
drawHolds();
drawFurniture();
updateAndDrawNPCs(dt);
if (LF.gymUpdateAndDrawHer) LF.gymUpdateAndDrawHer(dt);

if (!inTrans) {
if (GYM.mode === 'climb' && LF.gymStepClimb) {
LF.gymStepClimb(dt);
} else {
stepWalk(dt);
}
}
};
})(window.LF = window.LF || {});

(function (LF) {
'use strict';

var GYM = LF.gymState;

// Dedicated palette for 抱石之女 (no text, no mascot stylisation)
var C_SKIN = [0.28, 0.165, 0.105]; // deep, uniform warm umber
var C_HAIR = [0.04, 0.035, 0.040]; // dense black curly hair
var C_BROW = [0.03, 0.025, 0.028]; // one unbroken dark brow
var C_EYE = [0.04, 0.035, 0.035];
var C_GLINT = [0.78, 0.72, 0.64];
var C_LIPS = [0.22, 0.115, 0.092]; // full pressed lips
var C_TEETH = [0.99, 0.97, 0.92]; // ivory flash on first top-out
var C_SHIRT = [0.18, 0.21, 0.23]; // calm slate-charcoal staff tee
var C_PANTS = [0.12, 0.12, 0.14]; // dark climbing trousers
var C_SHOE = [0.15, 0.15, 0.17];
var C_CBAG = [0.38, 0.36, 0.33]; // chalk bag at lower back

// Calm patrol waypoints along the mat edge and desk
var PATROL = [
[3.35, 2.22, 0.10], // default post: sightline to both door & wall
[5.15, 2.18, 0.00], // watching vertical wall
[2.15, 1.55, -0.35], // beside front desk
[6.55, 2.22, -0.15] // watching overhang
];

// Dense curly hair offsets (11 voxels around crown, temples, nape, shoulders)
var CURLS = [
[ 0.00, 0.095, -0.01, 0.17, 0.08, 0.17, 0.15, 0.08],
[-0.085,0.060, -0.02, 0.09, 0.11, 0.11, -0.22, 0.18],
[ 0.085,0.060, -0.02, 0.09, 0.11, 0.11, 0.22,-0.18],
[ 0.00, 0.035, -0.085,0.18, 0.13, 0.08, 0.05, 0.12],
[-0.095,-0.01, -0.04, 0.08, 0.11, 0.10, -0.30, 0.25],
[ 0.095,-0.01, -0.04, 0.08, 0.11, 0.10, 0.30,-0.25],
[-0.080,-0.08, -0.06, 0.09, 0.11, 0.09, 0.18, 0.22],
[ 0.080,-0.08, -0.06, 0.09, 0.11, 0.09, -0.18,-0.22],
[ 0.00, -0.06, -0.095,0.15, 0.14, 0.08, -0.10, 0.08],
[-0.055,-0.13, -0.075,0.09, 0.09, 0.08, 0.25,-0.12],
[ 0.055,-0.13, -0.075,0.09, 0.09, 0.08, -0.25, 0.12]
];

var _HER_O = { h: 1.1, moving: false, steady: 0, headYaw: 0, headPitch: 0 }, _HER_V = new THREE.Vector3();
var HER = LF.gymHer = {
x: 3.35, y: 0.24, z: 2.22,
yaw: 0.10, headYaw: 0, headPitch: 0,
mode: 'patrol', // 'patrol' | 'steady' | 'smile'
mt: 0,
wp: 0, waitT: 18.0,
tx: 3.35, tz: 2.22,
lookX: 5.0, lookY: 1.5, lookZ: 5.5,
steadyAmt: 0,
smileAmt: 0,
gazeT: 0,
walkPhase: 0
};

LF.gymResetHer = function () {
HER.x = 3.35; HER.y = 0.24; HER.z = 2.22;
HER.yaw = 0.10; HER.headYaw = 0; HER.headPitch = 0;
HER.mode = 'patrol'; HER.mt = 0; HER.wp = 0; HER.waitT = 16.0;
HER.tx = 3.35; HER.tz = 2.22;
HER.steadyAmt = 0; HER.smileAmt = 0; HER.gazeT = 0;
};

// Called when player or NPC falls onto the mat
LF.gymTriggerHerSteady = function (fx, fz, who) {
if (HER.mode === 'smile') return;
HER.mode = 'steady';
HER.mt = 0;
HER.tx = cl(fx - 0.58, 2.2, 8.2);
HER.tz = cl(fz - 0.35, 2.2, 4.4);
HER.lookX = fx; HER.lookY = 0.65; HER.lookZ = fz;
if (who === 'player') {
LF.gymHud('自壁坠，伸手扶之，面亦平然。', 3.8);
} else if (GYM.mode === 'walk') {
LF.gymHud('有自壁坠者，伸手扶之，面亦平然。', 3.6);
}
};

// Called on first-time top-out (player or idle-viewer NPC)
LF.gymTriggerHerSmile = function (tx, ty, tz, who) {
HER.mode = 'smile';
HER.mt = 0;
HER.lookX = tx; HER.lookY = ty; HER.lookZ = tz;
if (who === 'player') {
// Take a calm step into an unobstructed mat vantage ~2.4 units from the top-out
HER.tx = cl(tx > 8.5 ? 6.8 : tx, 3.0, 7.0);
HER.tz = cl(tz > 4.2 ? 2.75 : 2.55, 2.35, 3.35);
LF.gymHud('深色之中，皓齿一闪，若暗室之忽明一灯。', 4.0);
} else {
HER.tx = HER.x; HER.tz = HER.z;
LF.gymHud('及有人初登其顶，乃莞尔一笑。', 3.6);
}
};

function angleDiff(a, b) {
var d = (b - a + Math.PI) % (Math.PI * 2);
return d < 0 ? d + Math.PI : d - Math.PI;
}

// Helper: place a box in her local coordinate frame (local +z is where she faces, +x is her left)
function hBox(ox, oy, oz, sx, sy, sz, col, ry, rx, rz, yaw, bx, by, bz) {
var c = Math.cos(yaw), s = Math.sin(yaw);
var wx = bx + ox * c + oz * s;
var wz = bz - ox * s + oz * c;
// M.box ry turns local +x; aligning local +z forward uses ry = yaw
M.box(wx, by + oy, wz, sx, sy, sz, col, yaw + (ry || 0), rx || 0, rz || 0);
}

LF.gymUpdateAndDrawHer = function (dt) {
HER.mt += dt;
var speed = 0.45, moving = false;

if (HER.mode === 'patrol') {
HER.steadyAmt = Math.max(0, HER.steadyAmt - dt * 2.5);
HER.smileAmt = Math.max(0, HER.smileAmt - dt * 1.8);

var dx = HER.tx - HER.x, dz = HER.tz - HER.z, dist = Math.hypot(dx, dz);
if (dist > 0.06) {
moving = true;
var step = Math.min(dist, speed * dt);
HER.x += (dx / dist) * step;
HER.z += (dz / dist) * step;
var walkYaw = Math.atan2(dx, dz);
HER.yaw += angleDiff(HER.yaw, walkYaw) * Math.min(1, dt * 4.0);
HER.walkPhase += dt * 4.5;
} else {
var goalYaw = PATROL[HER.wp][2];
HER.yaw += angleDiff(HER.yaw, goalYaw) * Math.min(1, dt * 2.4);
HER.waitT -= dt;
if (HER.waitT <= 0) {
HER.wp = (HER.wp + 1) % PATROL.length;
HER.tx = PATROL[HER.wp][0];
HER.tz = PATROL[HER.wp][1];
HER.waitT = 22.0 + (HER.wp * 5.3) % 14.0;
}
}

var pdx = GYM.camX - HER.x, pdz = GYM.camZ - HER.z;
var pdist = Math.hypot(pdx, pdz);
var targetHY = 0, targetHP = 0.08;
if (GYM.mode === 'walk' && pdist < 3.6 && pdist > 0.4) {
var toP = angleDiff(HER.yaw, Math.atan2(pdx, pdz));
if (Math.abs(toP) < 1.15) {
HER.gazeT = Math.min(2.2, HER.gazeT + dt);
if (HER.gazeT < 2.0) {
targetHY = cl(toP, -0.42, 0.42);
targetHP = 0.0;
}
}
} else {
HER.gazeT = Math.max(0, HER.gazeT - dt * 0.6);
}
HER.headYaw = lerp(HER.headYaw, targetHY, Math.min(1, dt * 3.0));
HER.headPitch = lerp(HER.headPitch, targetHP, Math.min(1, dt * 3.0));

} else if (HER.mode === 'steady') {
HER.smileAmt = Math.max(0, HER.smileAmt - dt * 2.0);
var sx = HER.tx - HER.x, sz = HER.tz - HER.z, sd = Math.hypot(sx, sz);
if (sd > 0.08 && HER.mt < 1.5) {
moving = true;
var st = Math.min(sd, 0.92 * dt);
HER.x += (sx / sd) * st;
HER.z += (sz / sd) * st;
HER.yaw += angleDiff(HER.yaw, Math.atan2(sx, sz)) * Math.min(1, dt * 6.0);
HER.walkPhase += dt * 6.2;
} else {
var face = Math.atan2(HER.lookX - HER.x, HER.lookZ - HER.z);
HER.yaw += angleDiff(HER.yaw, face) * Math.min(1, dt * 5.0);
}
HER.steadyAmt = pulse(HER.mt, 0.35, 2.35, 0.45);
HER.headYaw = lerp(HER.headYaw, 0, dt * 4);
HER.headPitch = lerp(HER.headPitch, -0.18, dt * 4);
if (HER.mt > 2.9) {
HER.mode = 'patrol'; HER.mt = 0; HER.waitT = 12.0;
}

} else if (HER.mode === 'smile') {
HER.steadyAmt = Math.max(0, HER.steadyAmt - dt * 3.0);
var mx = HER.tx - HER.x, mz = HER.tz - HER.z, md = Math.hypot(mx, mz);
if (md > 0.08 && HER.mt < 1.2) {
moving = true;
var ms = Math.min(md, 0.85 * dt);
HER.x += (mx / md) * ms;
HER.z += (mz / md) * ms;
HER.walkPhase += dt * 5.2;
}
var fYaw = Math.atan2(HER.lookX - HER.x, HER.lookZ - HER.z);
HER.yaw += angleDiff(HER.yaw, fYaw) * Math.min(1, dt * 5.0);
HER.headYaw = lerp(HER.headYaw, 0, dt * 4);
HER.headPitch = lerp(HER.headPitch, 0.34, dt * 3.5);
// Timed to peak cleanly during the telephoto top-out gaze
HER.smileAmt = pulse(HER.mt, 1.05, 4.75, 0.45);
if (HER.mt > 5.4) {
HER.mode = 'patrol'; HER.mt = 0; HER.waitT = 14.0;
}
}

var onMat = HER.x > 2.05 && HER.z > 2.28;
HER.y = lerp(HER.y, onMat ? 0.24 : 0.0, Math.min(1, dt * 8));

// Warm local lamp PointLight (off to her side-front so it warms stone/mat without bleaching face)
if (LF.gymLights && LF.gymLights.fill) {
var fl = LF.gymLights.fill;
var cY = Math.cos(HER.yaw), sY = Math.sin(HER.yaw);
fl.position.set(HER.x + sY * 0.48 + cY * 0.24, HER.y + 0.94, HER.z + cY * 0.48 - sY * 0.24);
fl.intensity = HER.smileAmt * 1.95;
}

// (round 7) she is drawn as her voxel body (person 4); the smile keeps its warm lamp aura and a small flash of teeth at the mouth
_HER_O.moving = moving; _HER_O.steady = HER.steadyAmt; _HER_O.headYaw = HER.headYaw; _HER_O.headPitch = HER.headPitch; _HER_O.h = 1.1;
var rig = LF.drawPerson('climber', HER.x, HER.y, HER.z, Math.PI * 0.5 - HER.yaw, moving ? 'walk' : 'stand', HER.walkPhase, _HER_O);
var sm = HER.smileAmt;
if (sm > 0.12 && rig) {
  rig.root.updateMatrixWorld(true);
  _HER_V.set(0, 2.6, 4.3).applyMatrix4(rig.parts.head.matrixWorld);
  var hyaw = HER.yaw + HER.headYaw, cH = Math.cos(hyaw), sH = Math.sin(hyaw);
  M.box(_HER_V.x, _HER_V.y, _HER_V.z, 0.06 * Math.min(1, sm * 1.4), 0.02 * sm, 0.01, C_TEETH, hyaw);
  G.pt(_HER_V.x - sH * 0.2, _HER_V.y, _HER_V.z - cH * 0.2, 1.35, 1.0, 0.86, 0.58, sm * 0.26);
}
};
})(window.LF = window.LF || {});

(function (LF) {
'use strict';

var GYM = LF.gymState;
var C_HAND = [0.86, 0.74, 0.64], C_ARM = [0.32, 0.36, 0.42];
var C_CHALK_H = [0.94, 0.93, 0.90];

var CL = LF.gymClimb = {
rIdx: 0,
state: 'climb', // 'climb' | 'shake' | 'fall' | 'top'
st: 0,
lh: 0, rh: 1, // hold indices currently gripped by left / right hand
hand: 0, // active reaching hand: 0 left, 1 right
pump: 0, // 0..1 diegetic grip fatigue (no numeric bar)
reachU: 0, reachY: 0, // active drag offset in wall-plane units
dragging: false,
bodyU: 3.0, bodyY: 0.60,
fallY: 1.0, fallVy: 0,
snapIdx: -1
};

LF.gymResetClimb = function () {
CL.state = 'climb'; CL.st = 0; CL.pump = 0;
CL.lh = 0; CL.rh = 1; CL.hand = 0;
CL.reachU = 0; CL.reachY = 0; CL.r0u = 0; CL.r0y = 0;
CL.dragging = false; CL.wasDown = false; CL.snapIdx = -1;
CL.firstSendThisTop = false;
LF.fpFov = 0;
};

// Start climbing route rIdx (0..4)
LF.gymStartClimb = function (rIdx) {
var rt = LF.gymRoutes[rIdx] || LF.gymRoutes[0];
CL.rIdx = rIdx;
CL.state = 'climb';
CL.st = 0;
CL.lh = 0; CL.rh = 1; CL.hand = 0;
CL.pump = 0.05;
CL.reachU = 0; CL.reachY = 0; CL.dragging = false; CL.snapIdx = -1;
CL.bodyU = (rt.holds[0][0] + rt.holds[1][0]) * 0.5;
CL.bodyY = (rt.holds[0][1] + rt.holds[1][1]) * 0.5;
GYM.mode = 'climb';
if (LF.gymAudio) LF.gymAudio.sfx('chalk_slap', 0.50);
};

// Helper: exit climb back onto the mat facing the wall
LF.gymStopClimb = function () {
GYM.mode = 'walk';
LF.fpFov = 0;
GYM.hudT = 0;
GYM.hudMsg = '';
if (LF.act) LF.act.hud = '';
var rt = LF.gymRoutes[CL.rIdx];
var hs = rt.holds;
var midU = (hs[0][0] + hs[hs.length - 1][0]) * 0.5;
if (rt.east) {
GYM.tx = 7.00; GYM.ty = 1.12; GYM.tz = cl(midU, 2.3, 4.3);
GYM.yaw = -1.57;
} else {
GYM.tx = cl(midU, 2.8, 7.6); GYM.ty = 1.12; GYM.tz = 2.65;
GYM.yaw = 0.0;
}
GYM.pitch = 0.22;
GYM.camX = GYM.tx;
GYM.camY = GYM.ty;
GYM.camZ = GYM.tz;
};

// Draws both chalked hands & forearms anchored to wall holds + subtle view-space framing
function drawClimbHands(rt, activeU, activeY, tremorX, tremorY) {
var hs = rt.holds;
for (var side = 0; side < 2; side++) {
var isAct = (side === CL.hand);
var h = hs[side === 0 ? CL.lh : CL.rh];
var u = isAct ? activeU : h[0];
var y = isAct ? activeY : h[1];
if (CL.state === 'shake' && isAct) {
y -= 0.28 + Math.sin(time * 22) * 0.03;
}
var s = LF.gymSurf(rt.east, u, cl(y, 0.35, 2.88));
var hx = s.x + s.nx * 0.08 + (isAct ? tremorX : tremorX * 0.4);
var hy = s.y + s.ny * 0.08 + (isAct ? tremorY : tremorY * 0.4);
var hz = s.z + s.nz * 0.08;
// Hand with chalked fingertips
M.box(hx, hy, hz, 0.075, 0.09, 0.06, C_HAND);
M.box(hx - s.nx * 0.02, hy + 0.03, hz - s.nz * 0.02, 0.06, 0.04, 0.04, C_CHALK_H);
// Forearm angling gently back toward player's shoulder
var fx = lerp(hx, GYM.camX + (side === 0 ? 0.14 : -0.14), 0.36);
var fy = hy - 0.18;
var fz = lerp(hz, GYM.camZ, 0.36);
M.box(fx, fy, fz, 0.065, 0.26, 0.065, C_ARM, 0, 0.32, side === 0 ? 0.15 : -0.15);
}
}

LF.gymStepClimb = function (dt) {
var A = LF.act;
var rt = LF.gymRoutes[CL.rIdx], hs = rt.holds;
CL.st += dt;

// --- State: FALLING onto crash mat + Her steadying hand ---
if (CL.state === 'fall') {
LF.fpFov = 0;
if (CL.fallY > 0.56) {
CL.fallVy += 9.5 * dt;
CL.fallY = Math.max(0.56, CL.fallY - CL.fallVy * dt);
if (CL.fallY <= 0.56) {
if (LF.gymAudio) LF.gymAudio.sfx('mat_thud', 0.78);
for (var c = 0; c < 6; c++) {
Sm.pt(GYM.camX + (c - 2.5) * 0.15, 0.32, GYM.camZ, 0.30, 0.92, 0.91, 0.88, 0.30);
}
if (LF.gymTriggerHerSteady) LF.gymTriggerHerSteady(GYM.camX, GYM.camZ, 'player');
}
}
var herF = LF.gymHer;
LF.fp = [GYM.camX, CL.fallY, GYM.camZ, herF.x, herF.y + 0.78, herF.z];
A.hint = '点一下：起身';
if ((CL.st > 1.4 && TAP) || CL.st > 4.0) {
LF.gymStopClimb();
}
return;
}

// --- State: TOP-OUT cleanly over the lip -> slow telephoto gaze down at her smile ---
if (CL.state === 'top') {
var topH = hs[hs.length - 1];
var ts = LF.gymSurf(rt.east, topH[0], 2.86);
var pull = sst(0.0, 0.85, CL.st);
// Keep camera 0.56-0.72 off wall and rise above the 2.99 top lip so no hold blocks the lens
var ex = lerp(ts.x + ts.nx * 0.72, ts.x + ts.nx * 0.52, pull);
var ey = lerp(2.70, 3.18, pull);
var ez = lerp(ts.z + ts.nz * 0.72, ts.z + ts.nz * 0.52, pull);

var herT = LF.gymHer;
var lookHer = sst(0.55, 1.65, CL.st);
var lx = lerp(5.0, herT.x, lookHer);
var ly = lerp(2.45, herT.y + 0.86, lookHer);
var lz = lerp(2.1, herT.z, lookHer);
LF.fp = [ex, ey, ez, lx, ly, lz];

var totalDur = CL.firstSendThisTop ? 6.0 : 3.6;
var zoomIn = sst(0.95, 2.05, CL.st);
var zoomOut = 1 - sst(totalDur - 1.15, totalDur - 0.15, CL.st);
LF.fpFov = (CL.firstSendThisTop ? -38 : -16) * zoomIn * zoomOut;

A.hint = '点一下：下壁';
if ((CL.st > 2.6 && TAP) || CL.st > totalDur) {
LF.gymStopClimb();
}
return;
}

// --- State: SHAKE-OUT / CHALK-UP ---
if (CL.state === 'shake') {
CL.pump = Math.max(0.02, CL.pump - dt * 0.52);
if (CL.st > 0.48) { CL.state = 'climb'; CL.st = 0; }
}

// --- State: ACTIVE CLIMB ---
LF.fpFov = 0;
var curIdx = CL.hand === 0 ? CL.lh : CL.rh;
var othIdx = CL.hand === 0 ? CL.rh : CL.lh;
var curH = hs[curIdx], othH = hs[othIdx];
var dirSign = rt.east ? 1 : -1;

if (CL.state === 'climb') {
// Finger-tracking drag from press start (matches integration note #3)
if (GS && GS.down) {
if (!CL.wasDown) {
CL.r0u = CL.reachU;
CL.r0y = CL.reachY;
CL.wasDown = true;
}
CL.dragging = true;
CL.reachU = cl(CL.r0u + GS.dx * 2.4 * dirSign, -0.95, 0.95);
CL.reachY = cl(CL.r0y - GS.dy * 2.4, -0.35, 0.95);
} else {
CL.wasDown = false;
}
if (LF.keys) {
var ks = 1.2 * dt;
if (LF.keys.left) { CL.dragging = true; CL.reachU = cl(CL.reachU - ks * dirSign, -0.95, 0.95); }
if (LF.keys.right) { CL.dragging = true; CL.reachU = cl(CL.reachU + ks * dirSign, -0.95, 0.95); }
if (LF.keys.up) { CL.dragging = true; CL.reachY = cl(CL.reachY + ks, -0.35, 0.95); }
if (LF.keys.down) { CL.dragging = true; CL.reachY = cl(CL.reachY - ks, -0.35, 0.95); }
}
}

var handU = curH[0] + CL.reachU;
var handY = curH[1] + CL.reachY;

CL.snapIdx = -1;
var bestD = rt.snap;
for (var hi = 0; hi < hs.length; hi++) {
if (hi === othIdx || hi <= curIdx) continue;
var hh = hs[hi];
if (Math.hypot(hh[0] - othH[0], hh[1] - othH[1]) > 1.05) continue;
var dd = Math.hypot(hh[0] - handU, hh[1] - handY);
if (dd < bestD) { bestD = dd; CL.snapIdx = hi; }
}

if (CL.snapIdx >= 0) {
var sh = hs[CL.snapIdx], ss = LF.gymSurf(rt.east, sh[0], sh[1]);
G.pt(ss.x + ss.nx * 0.08, ss.y, ss.z + ss.nz * 0.08, 0.28, 1.0, 0.98, 0.85, 0.62);
}

if (TAP && CL.state === 'climb') {
if (curIdx <= 1 && othIdx <= 1 && CL.reachY < -0.15) {
LF.gymStopClimb();
return;
}
CL.state = 'shake'; CL.st = 0;
CL.reachU = 0; CL.reachY = 0; CL.dragging = false;
if (LF.gymAudio) LF.gymAudio.sfx('chalk_slap', 0.45);
var sc = LF.gymSurf(rt.east, curH[0], curH[1]);
for (var k = 0; k < 3; k++) Sm.pt(sc.x + sc.nx * 0.14, sc.y - 0.15, sc.z + sc.nz * 0.14, 0.18, 0.94, 0.93, 0.90, 0.30);
}

if ((REL || (LF.keys && LF.keys.ring)) && CL.dragging && CL.state === 'climb') {
CL.dragging = false;
if (CL.snapIdx >= 0) {
if (CL.hand === 0) CL.lh = CL.snapIdx; else CL.rh = CL.snapIdx;
CL.hand = 1 - CL.hand;
CL.reachU = 0; CL.reachY = 0;
CL.pump = cl(CL.pump + 0.05, 0, 0.98); // tuned grab cost (+0.05)
if (LF.gymAudio) LF.gymAudio.sfx('hold_grab', 0.65);
var sg = LF.gymSurf(rt.east, hs[CL.snapIdx][0], hs[CL.snapIdx][1]);
Sm.pt(sg.x + sg.nx * 0.10, sg.y, sg.z + sg.nz * 0.10, 0.20, 0.94, 0.93, 0.90, 0.26);

if (CL.snapIdx === hs.length - 1) {
CL.state = 'top'; CL.st = 0;
if (!GYM.playerTopped) {
GYM.playerTopped = true;
LF.gymTopped = true;
CL.firstSendThisTop = true;
if (LF.gymTriggerHerSmile) LF.gymTriggerHerSmile(sg.x, sg.y, sg.z, 'player');
} else {
CL.firstSendThisTop = false;
LF.gymHud('初登复至，默然颔首。', 3.0);
}
return;
}
} else {
CL.reachU = 0; CL.reachY = 0;
CL.pump += 0.16;
if (LF.gymAudio) LF.gymAudio.sfx('hold_grab', 0.32);
}
}

if (CL.state === 'climb') {
var stretch = Math.hypot(CL.reachU, CL.reachY);
CL.pump += dt * rt.pumpRate * (1.0 + stretch * 0.85);
if (CL.pump > 0.55 && Math.random() < dt * 4.5) {
var sd = LF.gymSurf(rt.east, handU, handY);
Sm.pt(sd.x + sd.nx * 0.12, sd.y - 0.05, sd.z + sd.nz * 0.12, 0.12, 0.93, 0.92, 0.89, 0.20);
}
if (CL.pump >= 1.0) {
CL.state = 'fall'; CL.st = 0;
CL.fallY = GYM.camY; CL.fallVy = 0.2;
return;
}
}

var midU = (hs[CL.lh][0] + hs[CL.rh][0]) * 0.5;
var midY = (hs[CL.lh][1] + hs[CL.rh][1]) * 0.5;
var bk = 1 - Math.exp(-dt * 6.5);
CL.bodyU = lerp(CL.bodyU, midU, bk);
CL.bodyY = lerp(CL.bodyY, midY, bk);

var bs = LF.gymSurf(rt.east, CL.bodyU, CL.bodyY);
var trem = CL.pump > 0.45 ? (CL.pump - 0.45) * 0.022 : 0;
var tx = Math.sin(time * 29) * trem, ty = Math.cos(time * 34) * trem;

// 0.64 units off wall keeps hands & next holds cleanly framed without grazing volumes
GYM.camX = bs.x + bs.nx * 0.64 + tx;
GYM.camY = cl(bs.y - 0.14 + ty, 0.65, 2.75);
GYM.camZ = bs.z + bs.nz * 0.64;

var ls = LF.gymSurf(rt.east, CL.bodyU + CL.reachU * 0.25, cl(CL.bodyY + 0.22, 0.85, 2.88));
LF.fp = [GYM.camX, GYM.camY, GYM.camZ, ls.x, ls.y, ls.z];

drawClimbHands(rt, handU, handY, tx, ty);
A.hint = '拖手寻点 · 松手抓握 · 轻点抖粉';
};
})(window.LF = window.LF || {});

(function (LF) {
'use strict';

var ctx = null, noiseBuf = null;
var cicOsc1 = null, cicOsc2 = null, cicLfo = null, cicNz = null;
var cicFilt = null, cicGain = null;
var hallNz = null, hallGain = null;
var doorBoost = 0, murmurT = 10.0;

function makeNoiseBuffer(c) {
var len = Math.floor(c.sampleRate * 1.5);
var buf = c.createBuffer(1, len, c.sampleRate);
var d = buf.getChannelData(0);
for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
return buf;
}

function init(audioCtx) {
if (ctx) return;
ctx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
noiseBuf = makeNoiseBuffer(ctx);

// --- Continuous cicadas node ("蝉声隔户，如渗入石") ---
// Two detuned high sawtooths AM-modulated at 16 Hz + 5.2 kHz buzz -> controllable lowpass
cicFilt = ctx.createBiquadFilter();
cicFilt.type = 'lowpass';
cicFilt.frequency.value = 6500;
cicFilt.Q.value = 1.1;

cicGain = ctx.createGain();
cicGain.gain.value = 0.0;
cicFilt.connect(cicGain);
cicGain.connect((LF.sndOut || ctx.destination));

var amGain = ctx.createGain();
amGain.gain.value = 0.55;
amGain.connect(cicFilt);

cicOsc1 = ctx.createOscillator();
cicOsc1.type = 'sawtooth';
cicOsc1.frequency.value = 4220;
var o1g = ctx.createGain(); o1g.gain.value = 0.16;
cicOsc1.connect(o1g); o1g.connect(amGain);

cicOsc2 = ctx.createOscillator();
cicOsc2.type = 'sawtooth';
cicOsc2.frequency.value = 4490;
var o2g = ctx.createGain(); o2g.gain.value = 0.14;
cicOsc2.connect(o2g); o2g.connect(amGain);

cicLfo = ctx.createOscillator();
cicLfo.frequency.value = 16.0;
var lfoG = ctx.createGain(); lfoG.gain.value = 0.35;
cicLfo.connect(lfoG); lfoG.connect(amGain.gain);

cicNz = ctx.createBufferSource();
cicNz.buffer = noiseBuf; cicNz.loop = true;
var cBp = ctx.createBiquadFilter();
cBp.type = 'bandpass'; cBp.frequency.value = 5200; cBp.Q.value = 3.2;
var cNg = ctx.createGain(); cNg.gain.value = 0.55;
cicNz.connect(cBp); cBp.connect(cNg); cNg.connect(amGain);

cicOsc1.start(); cicOsc2.start(); cicLfo.start(); cicNz.start();

// --- Continuous quiet hall air ambience ---
hallNz = ctx.createBufferSource();
hallNz.buffer = noiseBuf; hallNz.loop = true;
var hBp = ctx.createBiquadFilter();
hBp.type = 'bandpass'; hBp.frequency.value = 280; hBp.Q.value = 0.9;
hallGain = ctx.createGain(); hallGain.gain.value = 0.0;
hallNz.connect(hBp); hBp.connect(hallGain); hallGain.connect((LF.sndOut || ctx.destination));
hallNz.start();
}

function ensureRunning() {
if (!ctx) return;   // (integration) sound is off: the page's context is not made yet
if (ctx && ctx.state === 'suspended') ctx.resume();
}

// One-shot gym sound effects
function playSfx(name, vol) {
ensureRunning();
if (!ctx) return;
var now = ctx.currentTime, v = vol == null ? 0.7 : vol;

if (name === 'gym_door') {
// Metal latch click + delayed hydraulic closer seal
var n1 = ctx.createBufferSource(); n1.buffer = noiseBuf;
var f1 = ctx.createBiquadFilter(); f1.type = 'bandpass'; f1.frequency.value = 1800; f1.Q.value = 3.0;
var g1 = ctx.createGain();
g1.gain.setValueAtTime(0.18 * v, now);
g1.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
n1.connect(f1); f1.connect(g1); g1.connect((LF.sndOut || ctx.destination));
n1.start(now); n1.stop(now + 0.05);

var o1 = ctx.createOscillator(); o1.frequency.value = 120;
var og1 = ctx.createGain();
og1.gain.setValueAtTime(0.14 * v, now);
og1.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
o1.connect(og1); og1.connect((LF.sndOut || ctx.destination));
o1.start(now); o1.stop(now + 0.07);

// Delayed hydraulic shut at +0.52s
var t2 = now + 0.52;
var n2 = ctx.createBufferSource(); n2.buffer = noiseBuf;
var f2 = ctx.createBiquadFilter(); f2.type = 'lowpass';
f2.frequency.setValueAtTime(380, t2);
f2.frequency.exponentialRampToValueAtTime(90, t2 + 0.22);
var g2 = ctx.createGain();
g2.gain.setValueAtTime(0.16 * v, t2);
g2.gain.exponentialRampToValueAtTime(0.001, t2 + 0.24);
n2.connect(f2); f2.connect(g2); g2.connect((LF.sndOut || ctx.destination));
n2.start(t2); n2.stop(t2 + 0.25);

var o2 = ctx.createOscillator(); o2.frequency.value = 74;
var og2 = ctx.createGain();
og2.gain.setValueAtTime(0.18 * v, t2 + 0.04);
og2.gain.exponentialRampToValueAtTime(0.001, t2 + 0.16);
o2.connect(og2); og2.connect((LF.sndOut || ctx.destination));
o2.start(t2 + 0.04); o2.stop(t2 + 0.17);
}

else if (name === 'chalk_slap') {
// Two palm pats (0 ms, 95 ms) + high dust hiss
for (var i = 0; i < 2; i++) {
var ts = now + i * 0.095;
var nb = ctx.createBufferSource(); nb.buffer = noiseBuf;
var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 950; bp.Q.value = 1.5;
var gn = ctx.createGain();
gn.gain.setValueAtTime(0.14 * v, ts);
gn.gain.exponentialRampToValueAtTime(0.001, ts + 0.038);
nb.connect(bp); bp.connect(gn); gn.connect((LF.sndOut || ctx.destination));
nb.start(ts); nb.stop(ts + 0.042);
}
var nh = ctx.createBufferSource(); nh.buffer = noiseBuf;
var hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 2400;
var gh = ctx.createGain();
gh.gain.setValueAtTime(0.045 * v, now + 0.02);
gh.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
nh.connect(hp); hp.connect(gh); gh.connect((LF.sndOut || ctx.destination));
nh.start(now + 0.02); nh.stop(now + 0.13);
}

else if (name === 'hold_grab') {
// Gritty resin-on-skin scuff
var ng = ctx.createBufferSource(); ng.buffer = noiseBuf;
var bg = ctx.createBiquadFilter(); bg.type = 'bandpass'; bg.Q.value = 2.0;
bg.frequency.setValueAtTime(1250, now);
bg.frequency.exponentialRampToValueAtTime(680, now + 0.05);
var gg = ctx.createGain();
gg.gain.setValueAtTime(0.10 * v, now);
gg.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
ng.connect(bg); bg.connect(gg); gg.connect((LF.sndOut || ctx.destination));
ng.start(now); ng.stop(now + 0.06);
}

else if (name === 'mat_thud') {
// Soft dense foam landing thump
var om = ctx.createOscillator(); om.type = 'sine';
om.frequency.setValueAtTime(112, now);
om.frequency.exponentialRampToValueAtTime(42, now + 0.14);
var gom = ctx.createGain();
gom.gain.setValueAtTime(0.32 * v, now);
gom.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
om.connect(gom); gom.connect((LF.sndOut || ctx.destination));
om.start(now); om.stop(now + 0.17);

var nm = ctx.createBufferSource(); nm.buffer = noiseBuf;
var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 260;
var gnm = ctx.createGain();
gnm.gain.setValueAtTime(0.24 * v, now);
gnm.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
nm.connect(lp); lp.connect(gnm); gnm.connect((LF.sndOut || ctx.destination));
nm.start(now); nm.stop(now + 0.19);
}

else if (name === 'hall_murmur') {
// Faint, sparse low indoor voice/scuff envelope
var nv = ctx.createBufferSource(); nv.buffer = noiseBuf;
var fv = ctx.createBiquadFilter(); fv.type = 'bandpass'; fv.frequency.value = 270; fv.Q.value = 4.5;
var gv = ctx.createGain();
gv.gain.setValueAtTime(0.0005, now);
gv.gain.linearRampToValueAtTime(0.018 * v, now + 0.16);
gv.gain.exponentialRampToValueAtTime(0.0005, now + 0.55);
nv.connect(fv); fv.connect(gv); gv.connect((LF.sndOut || ctx.destination));
nv.start(now); nv.stop(now + 0.58);
}
}

// Smoothly sweeps cicada lowpass & hall ambience every frame
function update(dt, E, inside, doorAng) {
if (!ctx || ctx.state !== 'running') return;
var now = ctx.currentTime;
doorBoost = Math.max(0, doorBoost - dt * 1.4);
var openFrac = cl((doorAng || 0) / 1.25 + doorBoost, 0, 1);

// Late summer daytime cicada weight (June-Sept, peaking in August afternoons)
var summer = (E.m === 5) ? 1.0 : (E.m === 4 || E.m === 6) ? 0.55 : 0.0;
var heat = summer * E.dayl * (1 - 0.6 * (E.rain || 0));

// Outside: bright 6500 Hz; Inside closed: muffled 480 Hz stone-soaked hum
var targetCut = inside ? lerp(480, 3400, openFrac) : 6500;
var targetCicG = heat * (inside ? lerp(0.028, 0.068, openFrac) : (LF.gymState && LF.gymState.phase !== 'idle' ? 0.085 : 0));
cicFilt.frequency.setTargetAtTime(targetCut, now, 0.12);
cicGain.gain.setTargetAtTime(targetCicG, now, 0.12);

// Quiet indoor room tone
hallGain.gain.setTargetAtTime(inside ? 0.015 : 0.0, now, 0.15);

// Sparse distant hall talk/scuff while inside
if (inside) {
murmurT -= dt;
if (murmurT <= 0) {
murmurT = 11.0 + Math.random() * 10.0;
playSfx('hall_murmur', 0.55);
}
}
}

LF.gymAudio = {
init: init,
sfx: playSfx,
setDoorOpen: function (lvl) { doorBoost = cl(lvl, 0, 1); },
update: update
};
})(window.LF = window.LF || {});



// ---------- indoor rooms of the other indoor people (designed and written by Gemini Neon, rooms round 1): one person renderer, a room registry, and the first room, 当垆之女's eatery
// === C1: Swappable Person Renderer Registry (world heading hd: cos hd = +x, sin hd = +z) ===
// Swap any named person later via: LF.personDrawers['ladle'] = yourFineVoxelFn;
LF.personDrawers = LF.personDrawers || {};

LF.drawPerson = function (k, x, y, z, hd, pose, phase, opts) {
  if (typeof k === 'number' && LF.drawBody) return LF.drawBody(k, x, y, z, hd, pose, phase, opts);   // (round 7) the eleven voxel bodies
  var fn = LF.personDrawers[k] || LF.personDrawers.npc;
  if (fn) fn(x, y, z, hd, pose, phase, opts);
};

// Local-frame box helper for heading hd (fwd along +x, right along +z, up along +y)
function pBox(fwd, up, right, sx, sy, sz, col, hd, bx, by, bz, ry, rx, rz) {
  var c = Math.cos(hd), s = Math.sin(hd);
  M.box(bx + fwd * c - right * s, by + up, bz + fwd * s + right * c,
        sx, sy, sz, col, -hd + (ry || 0), rx || 0, rz || 0);
}

// Generic patron / coworker / listener drawer (12-14 boxes; zero allocations via opts)
var _NPC_SKIN  = [0.80, 0.66, 0.55], _NPC_SHIRT = [0.30, 0.36, 0.44];
var _NPC_PANTS = [0.18, 0.19, 0.22], _NPC_HAIR  = [0.16, 0.13, 0.10];
var _NPC_HAT   = [0.22, 0.24, 0.28], _NPC_BOWL  = [0.90, 0.88, 0.84];

LF.personDrawers.npc = function (x, y, z, hd, pose, phase, opts) {
  var o = opts || {};
  var skin  = o.skin  || _NPC_SKIN;
  var shirt = o.shirt || _NPC_SHIRT;
  var pants = o.pants || _NPC_PANTS;
  var hair  = o.hair  || _NPC_HAIR;
  var sit = pose === 'sit', walk = pose === 'walk';
  var py = sit ? y + 0.16 : y;
  var sw = walk ? Math.sin(phase) * 0.22 : 0;

  // Legs
  if (sit) {
    pBox(0.13, -0.04, -0.09, 0.32, 0.11, 0.11, pants, hd, x, py, z);
    pBox(0.13, -0.04,  0.09, 0.32, 0.11, 0.11, pants, hd, x, py, z);
    pBox(0.27, -0.22, -0.09, 0.10, 0.28, 0.10, pants, hd, x, py, z);
    pBox(0.27, -0.22,  0.09, 0.10, 0.28, 0.10, pants, hd, x, py, z);
  } else {
    pBox( sw * 0.18, 0.22, -0.085, 0.11, 0.44, 0.11, pants, hd, x, py, z, 0, 0,  sw);
    pBox(-sw * 0.18, 0.22,  0.085, 0.11, 0.44, 0.11, pants, hd, x, py, z, 0, 0, -sw);
  }

  // Torso (slightly fuller winter coat in cold months if o.coat)
  var ty = sit ? py + 0.20 : py + 0.58;
  var tDepth = o.coat ? 0.20 : 0.16, tWidth = o.coat ? 0.27 : 0.24;
  pBox(0, ty, 0, tDepth, 0.35, tWidth, shirt, hd, x, 0, z);
  if (o.apron) pBox(0.085, ty - 0.04, 0, 0.02, 0.34, 0.19, o.apron, hd, x, 0, z);

  // Head + hair or winter beanie
  var hhd = hd + (o.headYaw || 0);
  pBox(0, ty + 0.27, 0, 0.175, 0.185, 0.175, skin, hhd, x, 0, z);
  if (o.hat) {
    pBox(-0.01, ty + 0.36, 0, 0.195, 0.10, 0.195, o.hat === true ? _NPC_HAT : o.hat, hhd, x, 0, z);
  } else {
    pBox(-0.02, ty + 0.35, 0, 0.195, 0.09, 0.195, hair, hhd, x, 0, z);
  }

  // Arms (holding warm bowl or tray when o.holding)
  var armRz = o.holding ? 0.72 : (o.actAmt ? 0.65 * o.actAmt : 0.06);
  var armFwd = o.holding ? 0.12 : 0.02;
  pBox(armFwd, ty - 0.02, -0.165, 0.08, 0.29, 0.08, shirt, hd, x, 0, z, 0, 0,  armRz - sw * 0.5);
  pBox(armFwd, ty - 0.02,  0.165, 0.08, 0.29, 0.08, shirt, hd, x, 0, z, 0, 0,  armRz + sw * 0.5);
  if (o.holding) {
    pBox(0.24, ty - 0.02, 0, 0.14, 0.07, 0.14, _NPC_BOWL, hd, x, 0, z);
  }
};

// Dedicated drawer for 当垆之女 ('ladle', ~30 boxes)
// Grey crewneck sweatshirt, dark green apron, wavy dark ponytail, seasonal olive-ivory skin,
// stainless ladle, warm open smile when asking "更益一勺否？"
var _LD_SKIN  = [0.80, 0.65, 0.54]; // updated subtly by season (summer sun-ochre -> winter ivory)
var _LD_HAIR  = [0.09, 0.07, 0.06], _LD_BROW  = [0.08, 0.06, 0.05];
var _LD_EYE   = [0.07, 0.05, 0.05], _LD_GLINT = [0.92, 0.88, 0.82];
var _LD_LIPS  = [0.68, 0.38, 0.35], _LD_TEETH = [0.97, 0.96, 0.93];
var _LD_SWEAT = [0.54, 0.55, 0.56], _LD_APRON = [0.13, 0.26, 0.22];
var _LD_STRAP = [0.11, 0.22, 0.19], _LD_PANTS = [0.15, 0.16, 0.18];
var _LD_STEEL = [0.76, 0.78, 0.80], _LD_FOOD  = [0.64, 0.32, 0.14];

// (rooms round 2) // Longer, clearly readable stainless ladle reaching over the steam tray toward the player's bowl.
LF.personDrawers.ladle = function (x, y, z, hd, pose, phase, opts) {
  var o = opts || {};
  var summer = (E.m >= 3 && E.m <= 6) ? 1.0 : (E.m === 2 || E.m === 7) ? 0.5 : 0.0;
  _LD_SKIN[0] = lerp(0.84, 0.75, summer);
  _LD_SKIN[1] = lerp(0.71, 0.57, summer);
  _LD_SKIN[2] = lerp(0.61, 0.44, summer);

  var sw = pose === 'walk' ? Math.sin(phase) * 0.16 : 0;
  var scoop = o.actAmt || 0;
  var sm = o.smile || 0;

  // Legs & dark trousers
  pBox( sw * 0.14, 0.22, -0.075, 0.10, 0.44, 0.10, _LD_PANTS, hd, x, y, z, 0, 0,  sw);
  pBox(-sw * 0.14, 0.22,  0.075, 0.10, 0.44, 0.10, _LD_PANTS, hd, x, y, z, 0, 0, -sw);

  // Hips, grey crewneck sweatshirt, dark green bib apron & neck straps
  pBox(0, 0.46, 0, 0.15, 0.12, 0.22, _LD_PANTS, hd, x, y, z);
  pBox(0, 0.62, 0, 0.15, 0.28, 0.23, _LD_SWEAT, hd, x, y, z);
  pBox(0.080, 0.53, 0, 0.025, 0.39, 0.185, _LD_APRON, hd, x, y, z);
  pBox(0.076, 0.71, -0.062, 0.022, 0.10, 0.022, _LD_STRAP, hd, x, y, z);
  pBox(0.076, 0.71,  0.062, 0.022, 0.10, 0.022, _LD_STRAP, hd, x, y, z);

  // Left arm braced gently by the steam table
  pBox(0.04, 0.61, -0.15, 0.075, 0.19, 0.075, _LD_SWEAT, hd, x, y, z, 0, 0, 0.26);
  pBox(0.11, 0.50, -0.14, 0.058, 0.18, 0.058, _LD_SKIN,  hd, x, y, z, 0, 0, 0.62);

  // Right arm & gleaming stainless ladle reaching out over the tray / bowl
  var rRz  = lerp(0.68, 1.34, scoop);
  var rUp  = lerp(0.56, 0.65, scoop);
  var rFwd = lerp(0.14, 0.30, scoop);
  pBox(0.05 + scoop * 0.06, 0.63, 0.15, 0.075, 0.20, 0.075, _LD_SWEAT, hd, x, y, z, 0, 0, 0.42 + scoop * 0.48);
  pBox(rFwd, rUp, 0.12, 0.060, 0.20, 0.060, _LD_SKIN, hd, x, y, z, 0, 0, rRz);

  var lhFwd = rFwd + 0.21 + scoop * 0.16;
  var lhUp  = rUp + 0.03 + (o.ladleFull ? 0.08 : -0.04 * scoop);
  pBox(lhFwd, lhUp, 0.05, 0.34, 0.024, 0.024, _LD_STEEL, hd, x, y, z, 0.16, 0, -0.18 + scoop * 0.12);
  pBox(lhFwd + 0.16, lhUp - 0.035, 0.01, 0.105, 0.056, 0.105, _LD_STEEL, hd, x, y, z);
  if (o.ladleFull) {
    var fCol = o.ladleCol || _LD_FOOD;
    pBox(lhFwd + 0.16, lhUp - 0.002, 0.01, 0.088, 0.048, 0.088, fCol, hd, x, y, z);
  }

  // Neck, head, face
  var hhd = hd + (o.headYaw || 0);
  var hp  = o.headPitch || 0;
  pBox(0, 0.79, 0, 0.075, 0.08, 0.075, _LD_SKIN, hd, x, y, z);
  pBox(0, 0.88, 0, 0.165, 0.185, 0.165, _LD_SKIN, hhd, x, y, z, 0, 0, -hp * 0.45);

  pBox(0.084, 0.916, -0.036, 0.010, 0.012, 0.038, _LD_BROW,  hhd, x, y, z);
  pBox(0.084, 0.916,  0.036, 0.010, 0.012, 0.038, _LD_BROW,  hhd, x, y, z);
  pBox(0.084, 0.893, -0.036, 0.008, 0.016, 0.024, _LD_EYE,   hhd, x, y, z);
  pBox(0.084, 0.893,  0.036, 0.008, 0.016, 0.024, _LD_EYE,   hhd, x, y, z);
  pBox(0.087, 0.897, -0.032, 0.004, 0.008, 0.008, _LD_GLINT, hhd, x, y, z);
  pBox(0.087, 0.897,  0.040, 0.004, 0.008, 0.008, _LD_GLINT, hhd, x, y, z);

  pBox(0.085, 0.838, 0, 0.012, 0.017, 0.056 + sm * 0.014, _LD_LIPS, hhd, x, y, z);
  if (sm > 0.12) {
    pBox(0.089, 0.839, 0, 0.008, 0.016 * sm, 0.050 * Math.min(1, sm * 1.3), _LD_TEETH, hhd, x, y, z);
  }

  // Dark wavy hair & low ponytail
  pBox(-0.01,  0.965,  0.00, 0.18, 0.07, 0.18, _LD_HAIR, hhd, x, y, z);
  pBox(-0.02,  0.915, -0.085,0.12, 0.13, 0.05, _LD_HAIR, hhd, x, y, z, 0,  0.14, 0);
  pBox(-0.02,  0.915,  0.085,0.12, 0.13, 0.05, _LD_HAIR, hhd, x, y, z, 0, -0.14, 0);
  pBox(-0.095, 0.885,  0.00, 0.06, 0.15, 0.16, _LD_HAIR, hhd, x, y, z);
  pBox(-0.140, 0.825,  0.01, 0.075,0.13, 0.08, _LD_HAIR, hhd, x, y, z, 0, 0, 0.25);
  pBox(-0.165, 0.725,  0.02, 0.065,0.12, 0.07, _LD_HAIR, hhd, x, y, z, 0, 0, 0.12);
};

// (integration) the climbing gym keeps its own code path; this registry serves the other indoor rooms, with its own scene, fade and pill
// === C2: Generalised Indoor Room Registry (replaces gym-specific scene switch & entry plumbing) ===
var ROOMS = LF.rooms = {};
var ROOM_LIST = LF.roomList = [];
var ROOM_BY_PERSON = {};

var RS = LF.roomState = {
  id: null,
  def: null,
  phase: 'idle',      // 'idle' | 'enter' | 'inside' | 'exit'
  pt: 0,
  fade: 0,
  doorAng: 0,
  from: null,
  mode: 'walk',       // 'walk' or room-specific interactive mode
  spot: 0,
  camX: 0, camY: 0.88, camZ: 0,
  tx: 0, ty: 0.88, tz: 0,
  yaw: 0, pitch: 0, yaw0: 0, pitch0: 0,
  wasDown: false,
  insideT: 0,
  hudT: 0, hudMsg: '',
  closedMsgT: 0
};

LF.inRoom = false;
LF.activeRoomId = null;
LF.roomFade = 0;

var roomScene = null, roomHemi = null, roomKey = null, roomFill = null;
var roomBgCol = new THREE.Color();
var _rProjV = new THREE.Vector3();
var _promptOut = { show: false, open: false, id: null, label: '' };

function faceNormal(face) {
  // Outward unit normal in world (x, z) pointing from the door into the street
  if (face === 'N') return [ 0, -1, -Math.PI * 0.5];
  if (face === 'S') return [ 0,  1,  Math.PI * 0.5];
  if (face === 'E') return [ 1,  0,  0.0];
  return [-1, 0, Math.PI];
}

var _artRay = null, _artNdc = null;
LF.registerRoom = function (def) {
  { const own = def.onTap; def.onTap = function (nx, ny, rs) {   // (round 8) a framed picture takes the tap first
      // (fix, 2 Dec) tapRoom wants a raycaster, not the room state: passing rs threw 'intersectObjects is not a function' on every tap in a room and stopped the page
      if (LF.art && LF.art.tapRoom && LF.camera) { try { const rc = _artRay || (_artRay = new THREE.Raycaster()); (_artNdc || (_artNdc = new THREE.Vector2())).set(nx, ny); rc.setFromCamera(_artNdc, LF.camera); if (LF.art.tapRoom(nx, ny, rc)) return true; } catch (e) { console.warn('room picture tap', e); } }
      return own ? own(nx, ny, rs) : false; }; }
  ROOMS[def.id] = def;
  ROOM_LIST.push(def);
  if (def.personKey) ROOM_BY_PERSON[def.personKey] = def;
  return def;
};

// Shared lazy THREE.Scene with tight 14x14 shadow frustum and reusable lights
function ensureRoomScene() {
  if (roomScene) return roomScene;
  roomScene = new THREE.Scene();
  roomScene.fog = null;

  roomHemi = new THREE.HemisphereLight(0xdbe3ee, 0x3b342d, 0.68);
  roomScene.add(roomHemi);

  roomKey = new THREE.DirectionalLight(0xfff1dc, 0.92);
  roomKey.position.set(1.8, 8.5, -1.5);
  roomKey.target.position.set(4.0, 1.4, 3.0);
  roomKey.castShadow = true;
  roomKey.shadow.mapSize.width = 1024;
  roomKey.shadow.mapSize.height = 1024;
  roomKey.shadow.camera.left = -7;
  roomKey.shadow.camera.right = 7;
  roomKey.shadow.camera.top = 7;
  roomKey.shadow.camera.bottom = -7;
  roomKey.shadow.camera.near = 1.0;
  roomKey.shadow.camera.far = 22.0;
  roomKey.shadow.bias = -0.0014;
  roomKey.shadow.normalBias = 0.018;
  roomScene.add(roomKey);
  roomScene.add(roomKey.target);

  roomFill = new THREE.PointLight(0xffcb84, 0.0, 8.5, 1.5);
  roomFill.position.set(3.0, 1.2, 2.0);
  roomScene.add(roomFill);

  LF.roomScene = roomScene;
  LF.roomLights = { hemi: roomHemi, key: roomKey, fill: roomFill };
  return roomScene;
}

function enterRoomScene() {
  var rs = ensureRoomScene();
  var ws = LF.scene;
  if (ws) { ws.remove(LF.mobs); ws.remove(LF.G.m); ws.remove(LF.Sm.m); }
  rs.add(LF.mobs); rs.add(LF.G.m); rs.add(LF.Sm.m);
  LF.inRoom = true;
  LF.activeRoomId = RS.id;
}

function exitRoomScene() {
  LF.inRoom = false;
  LF.activeRoomId = null;
  var ws = LF.scene;
  if (roomScene) { roomScene.remove(LF.mobs); roomScene.remove(LF.G.m); roomScene.remove(LF.Sm.m); }
  if (ws) { ws.add(LF.mobs); ws.add(LF.G.m); ws.add(LF.Sm.m); }
}

// One floating pill query for ALL registered rooms (scooter stop OR overview proximity)
LF.roomEntryPrompt = function (target) {
  _promptOut.show = false; _promptOut.open = false; _promptOut.id = null; _promptOut.label = '';
  if (RS.phase !== 'idle') return _promptOut;

  var best = null, bestD2 = 1e9;
  var onScooter = !!(LF.act && LF.act.ride && LF.rider);
  var slow = onScooter && Math.abs(LF.rider.v || 0) < 1.8;

  for (var i = 0; i < ROOM_LIST.length; i++) {
    var def = ROOM_LIST[i], dr = def.door;
    var dx, dz, d2, maxD;
    if (onScooter) {
      if (!slow) continue;
      var fn = faceNormal(dr.face);
      dx = LF.rider.x - (dr.x + fn[0] * 1.1);
      dz = LF.rider.z - (dr.z + fn[1] * 1.1);
      maxD = dr.scooterDist || 3.2;
    } else if (!LF.act && target) {
      dx = target.x - (dr.overviewX != null ? dr.overviewX : dr.x);
      dz = target.z - (dr.overviewZ != null ? dr.overviewZ : dr.z);
      maxD = dr.overviewDist || 12.0;
    } else {
      continue;
    }
    d2 = dx * dx + dz * dz;
    if (d2 < maxD * maxD && d2 < bestD2) {
      bestD2 = d2;
      best = def;
    }
  }
  if (best) {
    var open = best.isOpen();
    _promptOut.show = true;
    _promptOut.open = open;
    _promptOut.id = best.id;
    _promptOut.label = open ? (best.pillLabel || '进馆') : (best.closedLabel || '已闭');
  }
  return _promptOut;
};

// Medallion portrait card helper: returns { id, label, open } if personKey has a room, else null
LF.roomForPerson = function (personKey) {
  var def = ROOM_BY_PERSON[personKey];
  if (!def) return null;
  var open = def.isOpen();
  return { id: def.id, label: open ? (def.pillLabel || '进馆') : (def.closedLabel || '已闭'), open: open };
};

// Draw animated exterior doors & porch glows for all nearby registered rooms (when outside)
LF.drawOutsideRooms = function (target) {
  for (var i = 0; i < ROOM_LIST.length; i++) {
    var def = ROOM_LIST[i];
    if (def.drawOutside) def.drawOutside(target, RS);
  }
};

LF.roomHud = function (text, sec) {
  RS.hudMsg = text;
  RS.hudT = sec || 4.0;
  if (LF.act) LF.act.hud = text;
};

LF.enterRoom = function (id, src) {
  var def = ROOMS[id];
  if (!def || RS.phase !== 'idle') return false;
  if (!def.isOpen()) {
    RS.closedMsgT = 2.6;
    if (LF.toast) LF.toast(def.closedText || '此时已闭');
    return false;
  }

  var fromRide = !!(LF.act && LF.act.ride && LF.rider);
  var dr = def.door, fn = faceNormal(dr.face);
  RS.from = {
    id: id,
    src: src || (fromRide ? 'scooter' : 'overview'),
    ride: fromRide,
    rx: fromRide ? LF.rider.x : dr.x + fn[0] * (dr.returnDist || 1.8),
    rz: fromRide ? LF.rider.z : dr.z + fn[1] * (dr.returnDist || 1.8),
    rhd: fromRide ? LF.rider.hd : fn[2],
    tx: LF.target ? LF.target.x : (dr.overviewX != null ? dr.overviewX : dr.x),
    ty: LF.target ? LF.target.y : (dr.y != null ? dr.y : gy(dr.x, dr.z)) + 0.5,
    tz: LF.target ? LF.target.z : (dr.overviewZ != null ? dr.overviewZ : dr.z)
  };

  RS.id = id;
  RS.def = def;
  RS.phase = 'enter';
  RS.pt = 0;
  RS.doorAng = 0;
  RS.mode = 'walk';
  RS.spot = 0;
  RS.wasDown = false;
  RS.insideT = 0;
  RS.hudT = 0;
  RS.hudMsg = '';
  LF.fpFov = 0;

  var ec = def.entryCam;
  RS.camX = ec.startX != null ? ec.startX : ec.x;
  RS.camY = ec.y;
  RS.camZ = ec.startZ != null ? ec.startZ : ec.z;
  RS.tx = ec.x; RS.ty = ec.y; RS.tz = ec.z;
  RS.yaw = ec.yaw; RS.pitch = ec.pitch || 0.04;

  LF.act = {
    room: id,
    gym: id === 'gym',
    m: E.m,
    t: 0, dt: 0.016, s: 0, st: 0, dur: 99999,
    look: 0,
    hint: def.hint || '拖：环顾 · 点地：移步',
    hud: ''
  };
  if (def.onEnter) def.onEnter(RS);
  if (def.doorSfx && LF.roomAudio) LF.roomAudio.sfx(def.doorSfx, 0.70);
  else if (LF.gymAudio) LF.gymAudio.sfx('gym_door', 0.70);
  return true;
};

function restoreReturnLocation() {
  var f = RS.from, def = RS.def;
  LF.act = null;
  LF.fp = null;
  LF.fpFov = 0;
  if (f && f.ride && LF.startRide) {
    if (def && def.customReturn) {
      def.customReturn(f);
    } else if (def) {
      var dr = def.door, fn = faceNormal(dr.face), d = dr.returnDist || 1.9;
      LF.startRide(dr.x + fn[0] * d, dr.z + fn[1] * d, fn[2]);
    }
    if (LF.rider) LF.rider.v = 0;
  } else {
    if (f && LF.target) LF.target.set(f.tx, f.ty, f.tz);
    if (LF.afterRoom) LF.afterRoom(f);
    else if (LF.afterGym) LF.afterGym(f);
  }
}

LF.exitRoom = function (immediate) {
  if (RS.phase === 'idle') return;
  var def = RS.def;
  LF.fpFov = 0;
  RS.hudT = 0; RS.hudMsg = '';
  if (LF.act) LF.act.hud = '';
  if (def && def.onExit) def.onExit(RS);
  if (immediate) {
    if (LF.inRoom) exitRoomScene();
    RS.phase = 'idle'; RS.id = null; RS.def = null;
    RS.fade = 0; LF.roomFade = 0;
    restoreReturnLocation();
    return;
  }
  if (RS.phase === 'exit') return;
  RS.phase = 'exit';
  RS.pt = 0;
  RS.mode = 'walk';
  if (def && def.doorSfx && LF.roomAudio) LF.roomAudio.sfx(def.doorSfx, 0.62);
  else if (LF.gymAudio) { LF.gymAudio.sfx('gym_door', 0.62); LF.gymAudio.setDoorOpen(1.0); }
};

LF.roomStepFade = function (dt) {
  if (RS.phase === 'idle' && RS.fade > 0) {
    RS.fade = Math.max(0, RS.fade - dt * 2.8);
    LF.roomFade = RS.fade;
  }
  if (RS.closedMsgT > 0) RS.closedMsgT = Math.max(0, RS.closedMsgT - dt);
};

LF.roomApplyEnv = function (pxScale) {
  if (!roomScene || !RS.def) return;
  if (LF.G && LF.G.m.material.uniforms && LF.G.m.material.uniforms.uPx) LF.G.m.material.uniforms.uPx.value = pxScale;
  if (LF.Sm && LF.Sm.m.material.uniforms && LF.Sm.m.material.uniforms.uPx) LF.Sm.m.material.uniforms.uPx.value = pxScale;
  if (RS.def.applyEnv) {
    RS.def.applyEnv(LF.roomLights, roomBgCol);
    roomScene.background = roomBgCol;
  }
};

function stepRoomTransition(dt) {
  var def = RS.def, dr = def.door, fn = faceNormal(dr.face);
  if (RS.phase === 'enter') {
    RS.pt += dt;
    if (RS.pt < 0.48) {
      var u = cl(RS.pt / 0.48, 0, 1);
      RS.doorAng = sst(0.0, 0.72, u) * 1.26;
      RS.fade = sst(0.55, 1.0, u);
      LF.roomFade = RS.fade;
      if (def.customGlide) {
        def.customGlide(u);
      } else {
        var dist = lerp(dr.glideLen || 2.0, 0.25, u);
        var by = (dr.y != null ? dr.y : gy(dr.x + fn[0] * 1.2, dr.z + fn[1] * 1.2));
        var ey = by + 0.90;
        var ex = dr.x + fn[0] * dist, ez = dr.z + fn[1] * dist;
        LF.fp = [ex, ey, ez, dr.x - fn[0] * 2.2, ey + 0.03, dr.z - fn[1] * 2.2];
      }
      return true;
    }
    if (!LF.inRoom) enterRoomScene();
    var v = cl((RS.pt - 0.48) / 0.42, 0, 1);
    RS.doorAng = (1 - sst(0.0, 0.85, v)) * 1.26;
    RS.fade = 1 - sst(0.0, 0.85, v);
    LF.roomFade = RS.fade;
    var ec = def.entryCam;
    RS.camX = lerp(ec.startX != null ? ec.startX : ec.x, ec.x, sst(0, 1, v));
    RS.camZ = lerp(ec.startZ != null ? ec.startZ : ec.z, ec.z, sst(0, 1, v));
    var lx = RS.camX - Math.sin(ec.yaw) * 3.0, lz = RS.camZ + Math.cos(ec.yaw) * 3.0;
    LF.fp = [RS.camX, ec.y, RS.camZ, lx, ec.y + 0.12, lz];
    if (v >= 1) {
      RS.phase = 'inside'; RS.doorAng = 0; RS.fade = 0; LF.roomFade = 0;
    }
    return true;
  }

  if (RS.phase === 'exit') {
    RS.pt += dt;
    var w = cl(RS.pt / 0.42, 0, 1);
    RS.doorAng = sst(0.0, 0.72, w) * 1.26;
    RS.fade = sst(0.42, 1.0, w);
    LF.roomFade = RS.fade;
    var ed = def.exitDoor;
    var cx = lerp(RS.camX, ed.x, w), cz = lerp(RS.camZ, ed.z - fn[1] * 0.25, w);
    LF.fp = [cx, 0.88, cz, ed.x + fn[0] * 4.0, 0.72, ed.z + fn[1] * 4.0];
    if (w >= 1) {
      exitRoomScene();
      RS.phase = 'idle'; RS.doorAng = 0;
      restoreReturnLocation();
      RS.id = null; RS.def = null;
    }
    return true;
  }
  return false;
}

// Shared walk & finger-following look controller for every room
function stepRoomWalk(dt) {
  var def = RS.def, A = LF.act;
  if (GS && GS.down) {
    if (!RS.wasDown) { RS.yaw0 = RS.yaw; RS.pitch0 = RS.pitch; RS.wasDown = true; }
    if (!TAP) {
      RS.yaw = RS.yaw0 - GS.dx * 2.4;
      RS.pitch = cl(RS.pitch0 + GS.dy * 1.6, -0.55, 0.65);
    }
  } else {
    RS.wasDown = false;
  }

  if (LF.keys && def.bounds) {
    var b = def.bounds, sp = 1.6 * dt;
    var fx = -Math.sin(RS.yaw), fz = Math.cos(RS.yaw);
    var rx = -Math.cos(RS.yaw), rz = -Math.sin(RS.yaw);
    var mx = 0, mz = 0;
    if (LF.keys.up)    { mx += fx; mz += fz; }
    if (LF.keys.down)  { mx -= fx; mz -= fz; }
    if (LF.keys.right) { mx += rx; mz += rz; }
    if (LF.keys.left)  { mx -= rx; mz -= rz; }
    if (mx || mz) {
      RS.tx = cl(RS.tx + mx * sp, b.x0, b.x1);
      RS.tz = cl(RS.tz + mz * sp, b.z0, b.z1);
      RS.ty = b.yAt ? b.yAt(RS.tx, RS.tz) : 0.88;
    }
  }

  if (TAP) {
    var nx = (GS.px0 > 1.5 ? GS.px0 / innerWidth : GS.px0) * 2 - 1;
    var ny = -(GS.py0 > 1.5 ? GS.py0 / innerHeight : GS.py0) * 2 + 1;
    var cam = LF.camera, ed = def.exitDoor;
    if (cam && ed) {
      _rProjV.set(ed.x, ed.y, ed.z).project(cam);
      if (_rProjV.z < 1 && Math.hypot(_rProjV.x - nx, _rProjV.y - ny) < 0.24 &&
          Math.hypot(RS.camX - ed.x, RS.camZ - ed.z) < (ed.dist || 2.5)) {
        LF.exitRoom(false);
        return;
      }
    }
    if (def.onTap && def.onTap(nx, ny, RS)) return;
    if (def.spots && def.spots.length) {
      RS.spot = (RS.spot + 1) % def.spots.length;
      var s0 = def.spots[RS.spot];
      RS.tx = s0.x; RS.ty = s0.y; RS.tz = s0.z;
    }
  }

  var k = 1 - Math.exp(-dt * 5.0);
  RS.camX = lerp(RS.camX, RS.tx, k);
  RS.camY = lerp(RS.camY, RS.ty, k);
  RS.camZ = lerp(RS.camZ, RS.tz, k);

  var lx = RS.camX - Math.sin(RS.yaw) * Math.cos(RS.pitch) * 3.0;
  var ly = RS.camY + Math.sin(RS.pitch) * 3.0;
  var lz = RS.camZ + Math.cos(RS.yaw) * Math.cos(RS.pitch) * 3.0;
  LF.fp = [RS.camX, RS.camY, RS.camZ, lx, ly, lz];
  LF.fpFov = 0;
  A.hint = def.hint || '拖：环顾 · 点地：移步';
}

// Unified activity runner called by LF.runAct() when LF.act.room is set
LF.roomAct = function () {
  if (LF.hidePeople) LF.hidePeople(LF.roomScene);   // (round 7) bodies drawn this frame show; others in this scene hide
  var A = LF.act, def = RS.def;
  if (!def) return;
  var dt = cl(A.dt || 0.016, 0.001, 0.05);
  time += dt;

  if (RS.phase === 'exit') {
    RS.hudT = 0; RS.hudMsg = ''; A.hud = '';
  } else if (RS.hudT > 0) {
    RS.hudT -= dt;
    A.hud = RS.hudT > 0 ? RS.hudMsg : '';
  } else if (LF.inRoom && def.ambientHud) {
    A.hud = def.ambientHud(RS) || '';
  } else {
    A.hud = '';
  }

  var inTrans = stepRoomTransition(dt);
  if (!LF.inRoom) return;

  RS.insideT += dt;
  if (def.drawRoom) def.drawRoom(dt, RS);
  if (!inTrans) {
    if (RS.mode !== 'walk' && def.stepMode) def.stepMode(dt, RS);
    else stepRoomWalk(dt);
  }
};

// Backwards-compatible gym entry aliases (if anything still calls LF.enterGym/exitGym)


// (Gemini Neon, rooms round 2) the eatery reworked, 歌女 and her old depot, and the rooms' shared sound
// === REPLACEMENT 2: Eatery room IIFE (replaces the C5 eatery block in acts.js; roomAudio is in Replacement 6) ===
// Fixes:
// - Steam table placed along west side (x 1.78, z 0.85-3.55) so resting camera at (4.05, 0.92, 2.15)
//   frames her at the steam table (right-center), rising steam plumes, tall south storefront windows,
//   falling winter snow, and the outdoor queue (left-center) all at once.
// - Indoor queue moved off the camera line; seated patron + dining bar + menu board fill north/east walls.
// - Center sneeze-guard post removed (end posts only); bowl & heaped ladle sit cleanly in counter frame.
// - Tapping any tray immediately scoops Scoop 1 and goes straight into "更益一勺否？" without hunting.
(function () {
  var C_FLR   = [0.56, 0.52, 0.46], C_TILE  = [0.49, 0.46, 0.41];
  var C_WALL  = [0.83, 0.78, 0.68], C_CEIL  = [0.72, 0.68, 0.62];
  var C_TRIM  = [0.22, 0.20, 0.19], C_BAR   = [0.78, 0.78, 0.76];
  var C_STEEL = [0.68, 0.71, 0.73], C_ST_DK = [0.42, 0.45, 0.48];
  var C_WOOD  = [0.58, 0.43, 0.29], C_WD_DK = [0.32, 0.23, 0.16];
  var C_RED   = [0.66, 0.16, 0.14], C_BOWL  = [0.94, 0.92, 0.88];
  var C_LAMP  = [0.18, 0.18, 0.19], C_BULB  = [1.00, 0.93, 0.76];
  var C_BOARD = [0.16, 0.19, 0.18], C_CHALK = [0.86, 0.84, 0.76];
  var C_MARIG = [0.92, 0.58, 0.12], C_VOT   = [0.84, 0.66, 0.34];
  var C_ROAD  = [0.24, 0.25, 0.27], C_GRND  = [0.34, 0.48, 0.24];
  var C_BLDG  = [0.48, 0.36, 0.28], C_WIN_O = [0.78, 0.66, 0.42];
  var C_TRUNK = [0.28, 0.21, 0.15], C_CROWN = [0.24, 0.44, 0.20];

  // Six steaming food trays running north-to-south along x = 1.78
  var TRAYS = [
    { z: 1.12, col: [0.64, 0.28, 0.14] }, // braised beef stew
    { z: 1.56, col: [0.88, 0.80, 0.48] }, // saffron rice
    { z: 2.00, col: [0.76, 0.26, 0.16] }, // red chili pork
    { z: 2.44, col: [0.34, 0.48, 0.22] }, // charred greens
    { z: 2.88, col: [0.32, 0.20, 0.14] }, // black beans
    { z: 3.32, col: [0.82, 0.56, 0.22] }  // roasted corn & chicken
  ];

  // Indoor patrons: clear of resting camera (4.05, 2.15) & counter camera (2.62, 2.35)
  var PATRONS_IN = [
    { x: 2.55, z: 3.40, hd: Math.PI, pose: 'stand', coat: true, skin: [0.78, 0.64, 0.52], shirt: [0.22, 0.25, 0.30], pants: [0.16, 0.17, 0.20], hat: [0.50, 0.20, 0.18], holding: true },
    { x: 3.32, z: 3.74, hd: 2.55,    pose: 'stand', coat: true, skin: [0.84, 0.70, 0.58], shirt: [0.28, 0.34, 0.28], pants: [0.18, 0.19, 0.21], hat: [0.22, 0.24, 0.28], holding: false },
    { x: 5.95, z: 1.40, hd: 0.0,     pose: 'sit',   coat: false,skin: [0.74, 0.58, 0.45], shirt: [0.38, 0.26, 0.22], pants: [0.15, 0.16, 0.18], hat: false, holding: false }
  ];
  // Outdoor queue along the south storefront glass (visible right through the windows!)
  var PATRONS_OUT = [
    { x: 4.15, z: 5.08, hd: 0.0, coat: true, skin: [0.82, 0.68, 0.56], shirt: [0.20, 0.26, 0.34], pants: [0.16, 0.17, 0.19], hat: [0.22, 0.22, 0.24] },
    { x: 3.25, z: 5.10, hd: 0.0, coat: true, skin: [0.76, 0.60, 0.48], shirt: [0.44, 0.24, 0.22], pants: [0.18, 0.18, 0.20], hat: [0.58, 0.48, 0.34] },
    { x: 2.35, z: 5.12, hd: 0.0, coat: true, skin: [0.86, 0.72, 0.62], shirt: [0.26, 0.34, 0.30], pants: [0.17, 0.18, 0.20], hat: [0.18, 0.22, 0.28] },
    { x: 1.45, z: 5.10, hd: 0.0, coat: true, skin: [0.72, 0.56, 0.44], shirt: [0.34, 0.28, 0.22], pants: [0.16, 0.16, 0.18], hat: [0.46, 0.18, 0.16] },
    { x: 0.65, z: 5.14, hd: 0.0, coat: true, skin: [0.83, 0.69, 0.58], shirt: [0.22, 0.28, 0.36], pants: [0.18, 0.19, 0.21], hat: [0.28, 0.32, 0.34] }
  ];
  var COWORKER_OPT = {
    skin: [0.76, 0.60, 0.48], shirt: [0.36, 0.38, 0.40], pants: [0.16, 0.17, 0.19],
    hair: [0.10, 0.08, 0.07], apron: [0.13, 0.26, 0.22], actAmt: 0.4
  };
  var LADLE_OPT = { headYaw: 0, headPitch: 0, actAmt: 0, smile: 0, ladleFull: false, ladleCol: null };

  var ET = LF.eateryState = {
    herZ: 2.35, herTz: 2.35, herHd: 0.0, herPhase: 0,
    actAmt: 0.28, smile: 0.32, ladleFull: false,
    oState: 'scoop', // 'scoop' | 'ask' | 'extra' | 'done'
    oT: 0,
    trayIdx: 2,
    bowlCols: [null, null],
    queueCount: 3,
    queueWalk: 1.0,
    idleDemoDone: false
  };

  function resetEatery() {
    ET.herZ = 2.35; ET.herTz = 2.35; ET.herHd = 0.0;
    ET.actAmt = 0.32; ET.smile = 0.32; ET.ladleFull = true;
    ET.oState = 'scoop'; ET.oT = 0; ET.trayIdx = 2;
    ET.bowlCols[0] = null; ET.bowlCols[1] = null;
    ET.queueCount = (E.m === 9 && E.clock >= 11.75 && E.clock <= 17.85) ? 3 : 2;
    ET.queueWalk = 1.0;
    ET.idleDemoDone = false;
  }

  function isPeakEatery() {
    return E.m === 9 && E.clock >= 11.75 && E.clock <= 17.85;
  }

  function drawSouthDoorLeaf(hx, hz, dir, a, w, h, baseY, col) {
    var ca = Math.cos(a), sa = Math.sin(a), ry = dir > 0 ? -a : a;
    var cx, cz;
    cx = hx + dir * 0.032 * ca; cz = hz + 0.032 * sa;
    M.box(cx, baseY + h * 0.5, cz, 0.065, h, 0.045, col, ry, 0, 0);
    cx = hx + dir * (w - 0.028) * ca; cz = hz + (w - 0.028) * sa;
    M.box(cx, baseY + h * 0.5, cz, 0.055, h, 0.045, col, ry, 0, 0);
    cx = hx + dir * (w * 0.5) * ca; cz = hz + (w * 0.5) * sa;
    M.box(cx, baseY + h - 0.04, cz, w, 0.08, 0.045, col, ry, 0, 0);
    M.box(cx, baseY + 0.09, cz, w, 0.18, 0.045, col, ry, 0, 0);
    M.box(cx, baseY + 0.60, cz, w * 0.76, 0.035, 0.065, C_BAR, ry, 0, 0);
  }

  function drawEateryOutside(target, rs) {
    var dx = target.x - 64.4, dz = target.z - 87.4;
    if (dx * dx + dz * dz > 1600) return;
    var y0 = gy(64.4, 87.4);
    var a = (rs.id === 'eatery') ? rs.doorAng : 0;
    drawSouthDoorLeaf(63.84, 87.46, 1, a, 1.12, 1.32, y0 + 0.02, C_TRIM);
    if (E.clock >= 10.5 && E.clock < 21.0) {
      var g = 0.34 + 0.42 * (1 - E.dayl);
      G.pt(64.40, y0 + 1.24, 87.26, 0.78, 1.0, 0.90, 0.68, g * 0.72);
      G.pt(64.40, y0 + 0.72, 87.28, 1.35, 1.0, 0.87, 0.64, g * 0.18);
    }
  }

  function drawEateryBackdrop(dt) {
    var dl = E.dayl, sn = E.S || (E.m === 9 ? 0.55 : 0);
    var lit = lerp(0.30, 1.0, dl);
    C_GRND[0] = lerp(0.30, 0.88, sn) * lit;
    C_GRND[1] = lerp(0.48, 0.90, sn) * lit;
    C_GRND[2] = lerp(0.22, 0.92, sn) * lit;
    C_ROAD[0] = 0.24 * lit; C_ROAD[1] = 0.25 * lit; C_ROAD[2] = 0.27 * lit;
    C_BLDG[0] = 0.48 * lit; C_BLDG[1] = 0.38 * lit; C_BLDG[2] = 0.32 * lit;
    C_CROWN[0] = (E.m >= 9 ? 0.38 : 0.24) * lit;
    C_CROWN[1] = (E.m >= 9 ? 0.37 : 0.45) * lit;
    C_CROWN[2] = (E.m >= 9 ? 0.36 : 0.19) * lit;

    M.box(3.4, -0.06, 5.2, 14.0, 0.12, 2.0, C_FLR);
    M.box(3.4, -0.08, 7.6, 22.0, 0.10, 2.6, C_ROAD);
    M.box(3.4, -0.10, 12.0, 24.0, 0.10, 8.0, C_GRND);
    M.box(3.4, 1.80, 13.8, 12.0, 4.2, 2.2, C_BLDG);
    for (var wi = 0; wi < 4; wi++) {
      M.box(0.4 + wi * 2.0, 1.55, 12.66, 0.85, 1.05, 0.08, dl < 0.5 ? C_WIN_O : C_ST_DK);
    }
    M.box(1.1, 1.45, 6.25, 0.10, 3.0, 0.10, C_LAMP);
    M.box(5.9, 1.45, 6.25, 0.10, 3.0, 0.10, C_LAMP);
    if (dl < 0.65 || E.m >= 9) {
      G.pt(1.1, 2.90, 6.40, 1.15, 1.0, 0.88, 0.62, 0.55);
      G.pt(5.9, 2.90, 6.40, 1.15, 1.0, 0.88, 0.62, 0.55);
    }
    var sw = Math.sin(time * 1.3) * 0.06;
    M.box(-0.6, 1.5, 9.6, 0.30, 3.2, 0.30, C_TRUNK);
    M.box(-0.6 + sw, 3.3, 9.6, 1.7, 1.4, 1.7, C_CROWN);
    M.box(7.4, 1.5, 9.8, 0.30, 3.2, 0.30, C_TRUNK);
    M.box(7.4 - sw, 3.3, 9.8, 1.6, 1.3, 1.6, C_CROWN);

    // Outdoor queue right outside the south storefront windows
    if (ET.queueWalk < 1.0) ET.queueWalk = Math.min(1.0, ET.queueWalk + dt * 0.45);
    var cold = E.m >= 8 || E.m <= 1;
    for (var qi = 0; qi < ET.queueCount && qi < PATRONS_OUT.length; qi++) {
      var p = PATRONS_OUT[qi];
      var isNew = qi >= ET.queueCount - 2 && ET.queueWalk < 1.0;
      var px = isNew ? lerp(p.x - 1.4, p.x, sst(0, 1, ET.queueWalk)) : p.x;
      p.coat = cold;
      LF.drawPerson('npc', px, 0.0, p.z, p.hd, isNew ? 'walk' : 'stand', time * 5.0 + qi, p);
    }

    // Crisp visible snow falling right outside the storefront glass in winter
    if (E.m >= 9 || E.m <= 1 || (E.S || 0) > 0.2) {
      for (var si = 0; si < 20; si++) {
        var f = fr(si * 0.19 + time * 0.16);
        var sx = 0.3 + ((si * 0.93) % 4.6) + Math.sin(time * 0.9 + si) * 0.16;
        var sy = lerp(2.85, 0.15, f);
        var sz = 4.85 + (si % 3) * 0.72;
        Sm.pt(sx, sy, sz, 0.14, 0.98, 0.99, 1.0, 0.65);
      }
    }
  }

  function drawEateryRoom(dt, rs) {
    drawEateryBackdrop(dt);

    // Floor, kitchen tile strip, ceiling, exterior red awning
    M.box(3.4, -0.05, 2.2, 7.0, 0.10, 4.6, C_FLR);
    M.box(1.1,  0.002, 2.2, 2.2, 0.004, 4.3, C_TILE);
    M.box(3.4,  3.45, 2.2, 7.0, 0.10, 4.6, C_CEIL);
    M.box(3.4,  2.86, 4.82, 6.8, 0.18, 0.78, C_RED);

    // North, West, East plaster walls + warm wood wainscot trim (eliminates bare beige walls)
    M.box(3.4, 1.70, -0.06, 6.8, 3.40, 0.12, C_WALL);
    M.box(-0.06, 1.70, 2.2, 0.12, 3.40, 4.4, C_WALL);
    M.box(6.86, 1.70, 2.2, 0.12, 3.40, 4.4, C_WALL);
    M.box(4.40, 0.48,  0.02, 4.60, 0.96, 0.04, C_WOOD); // north wainscot
    M.box(6.78, 0.48,  2.20, 0.04, 0.96, 4.30, C_WOOD); // east wainscot

    // South storefront wall (z = 4.4): wide windows x 0.35-4.75 (y 0.62-2.68), door x 5.10-6.20
    M.box(2.55, 0.31, 4.44, 5.10, 0.62, 0.12, C_WALL);
    M.box(0.18, 1.65, 4.44, 0.36, 2.06, 0.12, C_WALL);
    M.box(4.92, 1.65, 4.44, 0.35, 2.06, 0.12, C_WALL);
    M.box(6.50, 1.70, 4.44, 0.60, 3.40, 0.12, C_WALL);
    M.box(5.65, 2.36, 4.44, 1.10, 2.08, 0.12, C_WALL);
    M.box(3.40, 3.04, 4.44, 6.80, 0.72, 0.12, C_WALL);
    M.box(2.55, 0.64, 4.40, 4.48, 0.05, 0.14, C_WOOD);
    M.box(1.80, 1.65, 4.42, 0.07, 2.06, 0.08, C_TRIM);
    M.box(3.30, 1.65, 4.42, 0.07, 2.06, 0.08, C_TRIM);

    // South-east glass door
    M.box(5.08, 0.66, 4.42, 0.06, 1.32, 0.14, C_TRIM);
    M.box(6.22, 0.66, 4.42, 0.06, 1.32, 0.14, C_TRIM);
    M.box(5.65, 1.33, 4.42, 1.20, 0.06, 0.14, C_TRIM);
    drawSouthDoorLeaf(5.11, 4.42, 1, rs.doorAng, 1.08, 1.30, 0.0, C_TRIM);

    // West-side stainless steam table (x 1.46-2.10, z 0.84-3.60) — NO middle sneeze-guard post!
    M.box(1.78, 0.31, 2.22, 0.64, 0.62, 2.78, C_STEEL);
    M.box(2.11, 0.31, 2.22, 0.04, 0.60, 2.78, C_WOOD);
    M.box(2.18, 0.56, 2.22, 0.15, 0.03, 2.78, C_ST_DK); // customer tray rail
    // Only two end sneeze-guard posts (z 0.88 and z 3.56) so counter view is completely unobstructed
    M.box(2.04, 0.84, 0.88, 0.04, 0.44, 0.04, C_ST_DK);
    M.box(2.04, 0.84, 3.56, 0.04, 0.44, 0.04, C_ST_DK);
    M.box(1.90, 1.06, 2.22, 0.32, 0.04, 2.74, C_STEEL);
    for (var gi = 0; gi < 4; gi++) {
      G.pt(1.82, 0.98, 1.15 + gi * 0.72, 0.70, 1.0, 0.90, 0.66, 0.36);
    }

    // Six hot trays + clearly visible rising steam plumes (3 staggered wisps per tray)
    for (var ti = 0; ti < TRAYS.length; ti++) {
      var tr = TRAYS[ti];
      M.box(1.78, 0.635, tr.z, 0.46, 0.03, 0.38, C_ST_DK);
      M.box(1.78, 0.648, tr.z, 0.38, 0.025, 0.32, tr.col);
      for (var wi2 = 0; wi2 < 3; wi2++) {
        var sf = fr(time * 0.32 + ti * 0.21 + wi2 * 0.333);
        var sy = 0.70 + sf * 0.58;
        var sx = 1.78 + Math.sin(time * 1.4 + ti + wi2 * 2.1) * 0.06;
        var sz = tr.z + Math.cos(time * 1.1 + ti + wi2 * 1.7) * 0.05;
        Sm.pt(sx, sy, sz, lerp(0.20, 0.44, sf), 0.99, 0.98, 0.95, 0.38 * Math.sin(sf * Math.PI));
      }
    }

    // Kitchen back line on west wall (exhaust hood, prep table, stockpot, bowl stack, menu board)
    M.box(0.42, 2.28, 2.20, 0.82, 0.66, 3.10, C_ST_DK);
    M.box(0.38, 2.88, 2.20, 0.46, 0.56, 0.62, C_ST_DK);
    M.box(0.34, 0.31, 2.20, 0.64, 0.62, 3.30, C_STEEL);
    M.box(0.36, 0.68, 1.25, 0.30, 0.14, 0.30, C_ST_DK);
    M.box(1.66, 0.74, 0.92, 0.18, 0.22, 0.18, C_BOWL); // clean bowl stack

    // North wall dark chalkboard menu (textless chalk stripes) + hanging shelf
    M.box(3.55, 1.72, 0.04, 2.10, 0.86, 0.04, C_BOARD);
    M.box(3.55, 2.16, 0.05, 2.16, 0.04, 0.06, C_WD_DK);
    M.box(3.55, 1.28, 0.05, 2.16, 0.04, 0.06, C_WD_DK);
    for (var ci = 0; ci < 4; ci++) {
      M.box(3.10 + (ci & 1) * 0.95, 1.94 - (ci >> 1) * 0.28, 0.065, 0.68, 0.035, 0.01, C_CHALK);
    }

    // East wall dining bar, stools, warm framed panel, and December Guadalupe candle + marigold
    M.box(6.48, 0.64, 1.75, 0.48, 0.05, 2.50, C_WOOD);
    M.box(6.10, 0.22, 1.05, 0.26, 0.44, 0.26, C_WD_DK);
    M.box(6.10, 0.22, 1.85, 0.26, 0.44, 0.26, C_WD_DK);
    M.box(6.10, 0.22, 2.65, 0.26, 0.44, 0.26, C_WD_DK);
    M.box(6.48, 0.70, 1.40, 0.16, 0.07, 0.16, C_BOWL); // seated patron's bowl
    M.box(6.50, 0.71, 2.80, 0.07, 0.10, 0.07, C_VOT);  // December window-bar candle
    G.pt(6.50, 0.80, 2.80, 0.26, 1.0, 0.80, 0.42, 0.62 + 0.08 * Math.sin(time * 4.2));
    M.box(6.50, 0.70, 2.64, 0.10, 0.08, 0.10, C_MARIG);
    M.box(6.76, 1.62, 1.75, 0.04, 0.68, 1.15, C_RED);  // warm framed banner on east wall

    // Three warm ceiling pendant lamps
    for (var pi = 0; pi < 3; pi++) {
      var lz = 1.25 + pi * 1.15;
      M.box(3.40, 3.16, lz, 0.03, 0.48, 0.03, C_LAMP);
      M.box(3.40, 2.90, lz, 0.26, 0.12, 0.26, C_LAMP);
      M.box(3.40, 2.83, lz, 0.16, 0.03, 0.16, C_BULB);
      G.pt(3.40, 2.74, lz, 0.95, 1.0, 0.91, 0.72, 0.50);
    }

    // Player's ceramic bowl right on the counter rail (clearly visible in lower counter frame)
    if (rs.mode === 'order' || ET.bowlCols[0]) {
      var bx = 2.02, by = 0.62, bz = 2.35;
      M.box(bx, by, bz, 0.22, 0.09, 0.22, C_BOWL);
      if (ET.bowlCols[0]) M.box(bx - 0.02, by + 0.045, bz - 0.02, 0.14, 0.045, 0.14, ET.bowlCols[0]);
      if (ET.bowlCols[1]) {
        // Generous brimming extra scoop ("更益一勺")
        M.box(bx + 0.01, by + 0.072, bz + 0.01, 0.15, 0.06, 0.15, ET.bowlCols[1]);
      }
      if (ET.bowlCols[0]) {
        for (var bi = 0; bi < 3; bi++) {
          var bf = fr(time * 0.46 + bi * 0.333);
          Sm.pt(bx + Math.sin(time * 1.8 + bi) * 0.04, by + 0.12 + bf * 0.34, bz,
                lerp(0.14, 0.30, bf), 0.99, 0.98, 0.96, 0.42 * Math.sin(bf * Math.PI));
        }
      }
    }

    // Actors: Coworker, Indoor Patrons, and 当垆之女
    COWORKER_OPT.actAmt = 0.35 + 0.25 * Math.sin(time * 1.4);
    LF.drawPerson('npc', 1.05, 0.0, 1.28, 0.0, 'stand', time, COWORKER_OPT);

    var cold = E.m >= 8 || E.m <= 1;
    for (var ii = 0; ii < PATRONS_IN.length; ii++) {
      var ip = PATRONS_IN[ii];
      ip.coat = cold && ip.pose !== 'sit';
      LF.drawPerson('npc', ip.x, ip.pose === 'sit' ? 0.36 : 0.0, ip.z, ip.hd, ip.pose, time, ip);
    }

    // Idle viewer demo (~18s): she smiles warmly, offers a brimming scoop, and outdoor queue grows
    if (rs.mode === 'walk' && !ET.idleDemoDone && rs.insideT > 18.0) {
      ET.idleDemoDone = true;
      ET.herTz = 2.65; ET.smile = 0.95; ET.actAmt = 0.85; ET.ladleFull = true;
      if (ET.queueCount < 5) { ET.queueCount++; ET.queueWalk = 0.0; }
      if (LF.roomAudio) LF.roomAudio.sfx('ladle_scoop', 0.55);
      LF.roomHud('必视其目而问：“更益一勺否？”', 4.2);
    }

    var dz = ET.herTz - ET.herZ;
    var moving = Math.abs(dz) > 0.03;
    if (moving) {
      ET.herZ += cl(dz, -dt * 0.95, dt * 0.95);
      ET.herPhase += dt * 5.2;
    }
    if (rs.mode === 'walk') {
      if (rs.insideT > 22.5 || !ET.idleDemoDone) {
        ET.herTz = 2.35 + Math.sin(time * 0.28) * 0.38;
        ET.actAmt = lerp(ET.actAmt, 0.35 + 0.22 * Math.sin(time * 1.1), dt * 2.5);
        ET.smile = lerp(ET.smile, 0.34, dt * 1.5);
        ET.ladleFull = true;
      }
      var dPlayer = Math.hypot(rs.camX - 1.05, rs.camZ - ET.herZ);
      var toP = Math.atan2(rs.camZ - ET.herZ, rs.camX - 1.05);
      LADLE_OPT.headYaw = dPlayer < 3.6 ? cl(toP, -0.45, 0.45) : 0;
      LADLE_OPT.headPitch = 0;
    }
    LADLE_OPT.actAmt = ET.actAmt;
    LADLE_OPT.smile = ET.smile;
    LADLE_OPT.ladleFull = ET.ladleFull;
    LADLE_OPT.ladleCol = TRAYS[ET.trayIdx].col;
    LF.drawPerson('ladle', 1.05, 0.0, ET.herZ, ET.herHd, moving ? 'walk' : 'stand', ET.herPhase, LADLE_OPT);
  }

  // Interactive Counter Mode: Scoop 1 immediately -> "更益一勺否？" -> Extra scoop & growing queue
  function stepEateryOrder(dt, rs) {
    var A = LF.act;
    ET.oT += dt;

    rs.camX = lerp(rs.camX, 2.62, dt * 6.0);
    rs.camY = lerp(rs.camY, 0.96, dt * 6.0);
    rs.camZ = lerp(rs.camZ, 2.35, dt * 6.0);

    // Frames her smiling face (upper center), gleaming ladle (center), and ceramic bowl (lower center)
    var lz = lerp(2.35, ET.herZ, 0.65);
    LF.fp = [rs.camX, rs.camY, rs.camZ, 1.38, 0.72, lz];

    LADLE_OPT.headYaw = cl(Math.atan2(rs.camZ - ET.herZ, rs.camX - 1.05), -0.4, 0.4);
    LADLE_OPT.headPitch = 0.04;

    if (ET.oState === 'scoop') {
      LF.fpFov = lerp(LF.fpFov || 0, -4, dt * 4.0);
      ET.actAmt = 0.25 + 0.75 * Math.sin(cl(ET.oT / 0.85, 0, 1) * Math.PI);
      ET.ladleFull = ET.oT > 0.20 && ET.oT < 0.70;
      ET.smile = 0.60;
      A.hint = '盛饭中…';
      if (ET.oT >= 0.68 && !ET.bowlCols[0]) {
        ET.bowlCols[0] = TRAYS[ET.trayIdx].col;
        for (var k = 0; k < 4; k++) {
          Sm.pt(2.02, 0.72, 2.35 + (k - 1.5) * 0.05, 0.20, 0.99, 0.98, 0.95, 0.40);
        }
      }
      if (ET.oT >= 0.95) {
        ET.herTz = 2.35;
        ET.oState = 'ask';
        ET.oT = 0;
        LF.roomHud('必视其目而问：“更益一勺否？”', 7.0);
      }

    } else if (ET.oState === 'ask') {
      // Gentle portrait pull-in; she holds a second heaped ladle hovering warmly over your bowl
      LF.fpFov = lerp(LF.fpFov || 0, -14, dt * 3.2);
      ET.actAmt = lerp(ET.actAmt, 0.74, dt * 4.0);
      ET.ladleFull = true;
      ET.smile = lerp(ET.smile, 0.90, dt * 3.5);
      A.hint = '点一下：更益一勺 · 左拖：足矣';

      if (TAP) {
        // If player taps a specific tray, scoop that tray for the extra ladleful
        var nx = (GS.px0 > 1.5 ? GS.px0 / innerWidth : GS.px0) * 2 - 1;
        var ny = -(GS.py0 > 1.5 ? GS.py0 / innerHeight : GS.py0) * 2 + 1;
        if (LF.camera) {
          var bestD = 0.28;
          for (var ti = 0; ti < TRAYS.length; ti++) {
            _rProjV.set(1.78, 0.68, TRAYS[ti].z).project(LF.camera);
            if (_rProjV.z < 1) {
              var d = Math.hypot(_rProjV.x - nx, _rProjV.y - ny);
              if (d < bestD) { bestD = d; ET.trayIdx = ti; }
            }
          }
        }
        ET.oState = 'extra';
        ET.oT = 0;
        if (LF.roomAudio) LF.roomAudio.sfx('ladle_scoop', 0.74);
        LF.roomHud('如饭其家人，惟恐其馁。', 3.6);
      } else if (GS && GS.down && Math.abs(GS.dx) > 0.14) {
        ET.oState = 'done';
        ET.oT = 0;
        LF.roomHud('每值当直之时，门外之列，为之一长。', 3.8);
      }

    } else if (ET.oState === 'extra') {
      LF.fpFov = lerp(LF.fpFov || 0, -10, dt * 2.5);
      ET.actAmt = lerp(0.70, 1.0, Math.sin(cl(ET.oT / 0.85, 0, 1) * Math.PI));
      ET.smile = 1.0;
      if (ET.oT > 0.40 && !ET.bowlCols[1]) {
        ET.bowlCols[1] = TRAYS[ET.trayIdx].col;
        ET.ladleFull = false;
        for (var s = 0; s < 6; s++) {
          Sm.pt(2.02, 0.76, 2.35 + (s - 2.5) * 0.045, 0.24, 0.99, 0.98, 0.96, 0.44);
        }
        if (ET.queueCount < 5) { ET.queueCount = Math.min(5, ET.queueCount + 2); ET.queueWalk = 0.0; }
      }
      if (ET.oT > 1.35) {
        ET.oState = 'done';
        ET.oT = 0;
        LF.roomHud('门外之列，为之一长；列中之人，未必皆饥。', 4.4);
      }

    } else if (ET.oState === 'done') {
      LF.fpFov = lerp(LF.fpFov || 0, 0, dt * 3.0);
      ET.actAmt = lerp(ET.actAmt, 0.28, dt * 3.0);
      ET.smile = lerp(ET.smile, 0.65, dt * 2.0);
      A.hint = '点一下：端碗回看';
      if ((ET.oT > 0.9 && TAP) || ET.oT > 4.2) {
        rs.mode = 'walk';
        LF.fpFov = 0;
        rs.tx = 4.05; rs.ty = 0.92; rs.tz = 2.15;
        rs.yaw = 1.15; rs.pitch = 0.02;
      }
    }
  }

  LF.registerRoom({
    id: 'eatery',
    personKey: 'ladle',
    pillLabel: '进肆',
    closedLabel: '肆已闭',
    closedText: '肆已闭（十时半至廿一时开）',
    door: { x: 64.4, z: 87.4, face: 'S', scooterDist: 3.2, overviewX: 63.5, overviewZ: 85.5, overviewDist: 12.0, glideLen: 1.9, returnDist: 2.0 },
    isOpen: function () { return E.clock >= 10.5 && E.clock < 21.0; },
    isPeak: isPeakEatery,
    entryCam: { x: 4.05, y: 0.92, z: 2.15, startX: 5.55, startZ: 4.05, yaw: 1.15, pitch: 0.02 },
    exitDoor: { x: 5.65, y: 0.72, z: 4.40, dist: 2.8 },
    bounds: { x0: 2.55, x1: 5.85, z0: 0.85, z1: 3.95 },
    spots: [
      { x: 4.05, y: 0.92, z: 2.15, yaw: 1.15 }, // 0: Resting view (her + steam + windows + snow + queue)
      { x: 2.85, y: 0.92, z: 2.35, yaw: 1.57 }, // 1: Facing steam table directly
      { x: 3.45, y: 0.92, z: 3.45, yaw: 0.28 }, // 2: Looking out storefront glass at outdoor queue
      { x: 4.65, y: 0.92, z: 1.35, yaw: 1.85 }  // 3: Beside east dining bar & December candle
    ],
    hint: '拖：环顾 · 点地：移步 · 点菜盘：打饭',
    doorSfx: 'eatery_door',
    applyEnv: function (lights, bgCol) {
      var dl = E.dayl, oc = E.oc || 0, dec = E.m === 9;
      bgCol.setRGB(lerp(0.08, dec ? 0.58 : 0.50, dl) * (1 - 0.14 * oc),
                   lerp(0.11, dec ? 0.65 : 0.64, dl) * (1 - 0.12 * oc),
                   lerp(0.20, dec ? 0.76 : 0.84, dl) * (1 - 0.10 * oc));
      lights.hemi.intensity = lerp(0.58, 0.78, dl);
      lights.hemi.color.setRGB(0.96, 0.90, 0.78);
      lights.key.intensity = lerp(0.84, 0.98, dl);
      lights.key.color.setRGB(1.0, 0.91, 0.76);
      lights.key.position.set(5.0, 7.6, 5.0);
      lights.key.target.position.set(2.2, 0.9, 2.2);
      lights.fill.position.set(1.9, 1.18, 2.35);
      lights.fill.color.setHex(0xffd28c);
      lights.fill.intensity = 1.05;
    },
    onEnter: resetEatery,
    drawOutside: drawEateryOutside,
    ambientHud: function (rs) {
      return (rs.insideT < 5.0 && isPeakEatery() && rs.mode === 'walk') ? '河西之垆，今有此女。' : '';
    },
    drawRoom: drawEateryRoom,
    onTap: function (nx, ny, rs) {
      if (!LF.camera) return false;
      var picked = -1, bestD = 0.26;
      for (var ti = 0; ti < TRAYS.length; ti++) {
        _rProjV.set(1.78, 0.68, TRAYS[ti].z).project(LF.camera);
        if (_rProjV.z < 1) {
          var d = Math.hypot(_rProjV.x - nx, _rProjV.y - ny);
          if (d < bestD) { bestD = d; picked = ti; }
        }
      }
      if (picked < 0) {
        _rProjV.set(1.05, 0.82, ET.herZ).project(LF.camera);
        if (_rProjV.z < 1 && Math.hypot(_rProjV.x - nx, _rProjV.y - ny) < 0.24) picked = 2;
      }
      if (picked >= 0) {
        rs.mode = 'order';
        ET.trayIdx = picked;
        ET.herTz = cl(TRAYS[picked].z, 1.55, 3.05);
        ET.oState = 'scoop'; ET.oT = 0;
        ET.bowlCols[0] = null; ET.bowlCols[1] = null;
        if (LF.roomAudio) LF.roomAudio.sfx('ladle_scoop', 0.65);
        return true;
      }
      return false;
    },
    stepMode: stepEateryOrder
  });
})();
// === ADDITION 4: LF.personDrawers.singer (acts.js, right after LF.personDrawers.ladle) ===
// Dedicated swappable drawer for 歌女 ('singer', ~32 boxes).
// Cream knit cardigan, weather/mood headscarf ("头巾或裹或否，曰视天色，亦视心情"),
// luminous skin & subtle aquiline profile, gently upturned lips, hands cradling the vintage mic.
var _SG_SKIN  = [0.87, 0.73, 0.62], _SG_HAIR  = [0.08, 0.06, 0.05];
var _SG_KNIT  = [0.76, 0.66, 0.52], _SG_SHAWL = [0.80, 0.72, 0.58];
var _SG_INNER = [0.24, 0.17, 0.14], _SG_SKIRT = [0.17, 0.15, 0.14];
var _SG_EYE   = [0.06, 0.04, 0.04], _SG_GLINT = [0.94, 0.88, 0.76];
var _SG_LIPS  = [0.64, 0.34, 0.32], _SG_OPEN  = [0.30, 0.14, 0.14];

LF.personDrawers.singer = function (x, y, z, hd, pose, phase, opts) {
  var o = opts || {};
  var sing = o.singAmt || 0; // 0..1 vocal swell
  var wrapped = o.scarf != null ? o.scarf : (E.rain > 0.2 || E.oc > 0.55 || E.m >= 8);
  var sway = Math.sin(phase * 0.75) * (0.015 + 0.025 * sing);

  // Legs / long dark skirt & boots (calm, unhurried stance: "体丰而不好动")
  pBox(0, 0.22, -0.075, 0.11, 0.44, 0.11, _SG_SKIRT, hd, x, y, z);
  pBox(0, 0.22,  0.075, 0.11, 0.44, 0.11, _SG_SKIRT, hd, x, y, z);
  pBox(0, 0.38,  0.00,  0.19, 0.24, 0.27, _SG_SKIRT, hd, x, y, z);

  // Softly fuller silhouette in warm cream knit cardigan over dark inner top
  pBox(0.01, 0.61,  0.00,  0.17, 0.30, 0.24, _SG_INNER, hd, x, y, z);
  pBox(-0.02,0.58, -0.105, 0.19, 0.40, 0.11, _SG_KNIT,  hd, x, y, z);
  pBox(-0.02,0.58,  0.105, 0.19, 0.40, 0.11, _SG_KNIT,  hd, x, y, z);
  pBox(-0.07,0.58,  0.00,  0.09, 0.42, 0.28, _SG_KNIT,  hd, x, y, z);

  // Arms raised calmly in knit sleeves to hold the silver microphone
  pBox(0.07, 0.62, -0.16, 0.085, 0.19, 0.085, _SG_KNIT, hd, x, y, z, 0,  0.15, 0.58);
  pBox(0.07, 0.62,  0.16, 0.085, 0.19, 0.085, _SG_KNIT, hd, x, y, z, 0, -0.15, 0.58);
  pBox(0.17, 0.69 + sway * 0.5, -0.08, 0.070, 0.17, 0.070, _SG_KNIT, hd, x, y, z,  0.35, 0, 1.15);
  pBox(0.17, 0.65 + sway * 0.5,  0.08, 0.070, 0.17, 0.070, _SG_KNIT, hd, x, y, z, -0.35, 0, 1.05);
  pBox(0.24, 0.72 + sway * 0.5, -0.02, 0.055, 0.055, 0.055, _SG_SKIN, hd, x, y, z);
  pBox(0.24, 0.66 + sway * 0.5,  0.02, 0.055, 0.055, 0.055, _SG_SKIN, hd, x, y, z);

  // Neck, head (gently tilted up when sustaining a note)
  var hhd = hd + (o.headYaw || 0);
  var hp  = (o.headPitch || 0) + sing * 0.12;
  pBox(0, 0.79, 0, 0.078, 0.08, 0.078, _SG_SKIN, hd, x, y, z);
  pBox(0.01, 0.885 + sway, 0, 0.165, 0.185, 0.165, _SG_SKIN, hhd, x, y, z, 0, 0, -hp);

  // Subtle sculpted nose profile ("其鼻微钩，侧视若铸古钱"), long lashes, upturned smile
  pBox(0.095, 0.882 + sway, 0, 0.028, 0.044, 0.024, _SG_SKIN, hhd, x, y, z, 0, 0, 0.18);
  pBox(0.092, 0.920 + sway, -0.036, 0.010, 0.013, 0.040, _SG_HAIR, hhd, x, y, z);
  pBox(0.092, 0.920 + sway,  0.036, 0.010, 0.013, 0.040, _SG_HAIR, hhd, x, y, z);
  pBox(0.092, 0.898 + sway, -0.036, 0.012, 0.017, 0.032, _SG_EYE,  hhd, x, y, z); // long dark lashes
  pBox(0.092, 0.898 + sway,  0.036, 0.012, 0.017, 0.032, _SG_EYE,  hhd, x, y, z);
  pBox(0.096, 0.902 + sway, -0.031, 0.004, 0.007, 0.007, _SG_GLINT,hhd, x, y, z);
  pBox(0.096, 0.902 + sway,  0.041, 0.004, 0.007, 0.007, _SG_GLINT,hhd, x, y, z);
  pBox(0.092, 0.842 + sway,  0.000, 0.012, 0.018, 0.058, _SG_LIPS, hhd, x, y, z);
  if (sing > 0.12) {
    pBox(0.095, 0.840 + sway, 0.000, 0.010, 0.024 * sing, 0.038, _SG_OPEN, hhd, x, y, z);
  }

  // Hair & weather/mood headscarf ("头巾或裹或否，曰视天色，亦视心情")
  pBox(0.01,  0.962 + sway,  0.00, 0.17, 0.055, 0.17, _SG_HAIR, hhd, x, y, z);
  pBox(-0.08, 0.78  + sway,  0.00, 0.08, 0.30,  0.18, _SG_HAIR, hhd, x, y, z);
  if (wrapped) {
    // Loosely draped cream knit headscarf over crown + soft loop around neck
    pBox(-0.02, 0.975 + sway,  0.00,  0.195, 0.065, 0.215, _SG_SHAWL, hhd, x, y, z);
    pBox(-0.03, 0.885 + sway, -0.095, 0.17,  0.19,  0.045, _SG_SHAWL, hhd, x, y, z);
    pBox(-0.03, 0.885 + sway,  0.095, 0.17,  0.19,  0.045, _SG_SHAWL, hhd, x, y, z);
    pBox(-0.10, 0.875 + sway,  0.00,  0.055, 0.22,  0.21,  _SG_SHAWL, hhd, x, y, z);
    pBox( 0.02, 0.765,         0.00,  0.16,  0.075, 0.22,  _SG_SHAWL, hd,  x, y, z);
  } else {
    // Full dark wavy hair free; scarf draped loosely around shoulders
    pBox(-0.01, 0.905 + sway, -0.092, 0.13, 0.17, 0.05, _SG_HAIR,  hhd, x, y, z);
    pBox(-0.01, 0.905 + sway,  0.092, 0.13, 0.17, 0.05, _SG_HAIR,  hhd, x, y, z);
    pBox( 0.01, 0.755,         0.00,  0.18, 0.07, 0.26, _SG_SHAWL, hd,  x, y, z);
  }
};
// (rooms round 3) 营造少年, drawn the same way
// Dedicated swappable drawer for 营造少年 ('drafter', ~28 boxes).
// Slender build, crisp dark collared shirt ("领无斜褶"), brown V-neck knit vest,
// neat dark-brown hair, thin wire-rimmed glasses ("架细边之镜"), calm poised hands over the blueprint.
var _DR_SKIN  = [0.88, 0.76, 0.67], _DR_HAIR  = [0.16, 0.11, 0.08];
var _DR_SHIRT = [0.20, 0.24, 0.27], _DR_VEST  = [0.36, 0.30, 0.24];
var _DR_PANTS = [0.15, 0.16, 0.18], _DR_EYE   = [0.08, 0.07, 0.07];
var _DR_GLASS = [0.76, 0.78, 0.80], _DR_LIPS  = [0.68, 0.46, 0.43];

LF.personDrawers.drafter = function (x, y, z, hd, pose, phase, opts) {
  var o = opts || {};
  var sit = pose === 'sit';
  var py = sit ? y + 0.16 : y;
  var work = o.actAmt || 0;      // 0..1 drafting / arranging pencils
  var reachL = o.lampReach || 0; // 0..1 reaching up to click off the anglepoise lamp

  // Slender legs (seated on drafting stool or standing)
  if (sit) {
    pBox(0.13, -0.04, -0.08, 0.30, 0.10, 0.095, _DR_PANTS, hd, x, py, z);
    pBox(0.13, -0.04,  0.08, 0.30, 0.10, 0.095, _DR_PANTS, hd, x, py, z);
    pBox(0.26, -0.22, -0.08, 0.09, 0.28, 0.09,  _DR_PANTS, hd, x, py, z);
    pBox(0.26, -0.22,  0.08, 0.09, 0.28, 0.09,  _DR_PANTS, hd, x, py, z);
  } else {
    pBox(0, 0.22, -0.075, 0.095, 0.44, 0.095, _DR_PANTS, hd, x, py, z);
    pBox(0, 0.22,  0.075, 0.095, 0.44, 0.095, _DR_PANTS, hd, x, py, z);
  }

  // Lean torso: neat dark collared shirt + warm brown V-neck knit vest
  var ty = sit ? py + 0.21 : py + 0.58;
  pBox(0.00, ty,        0, 0.145, 0.33, 0.215, _DR_VEST,  hd, x, 0, z);
  pBox(0.02, ty + 0.13, 0, 0.12,  0.08, 0.11,  _DR_SHIRT, hd, x, 0, z); // crisp collar V
  pBox(0.00, ty + 0.175,0, 0.09,  0.04, 0.10,  _DR_SHIRT, hd, x, 0, z);

  // Left arm (resting steadily on blueprint / T-square)
  var lFwd = lerp(0.14, 0.20, work * 0.5);
  pBox(0.04, ty + 0.04, -0.145, 0.068, 0.19, 0.068, _DR_SHIRT, hd, x, 0, z, 0, 0, 0.48);
  pBox(lFwd, ty - 0.06, -0.115, 0.056, 0.18, 0.056, _DR_SHIRT, hd, x, 0, z, 0, 0, 1.18);
  pBox(lFwd + 0.09, ty - 0.08, -0.09, 0.052, 0.035, 0.052, _DR_SKIN, hd, x, 0, z);

  // Right arm (drafting / inserting pencil into cup / reaching up to switch off lamp)
  var rRz  = reachL > 0.05 ? lerp(1.15, 1.95, reachL) : lerp(1.08, 1.36, work);
  var rUp  = reachL > 0.05 ? lerp(-0.05, 0.24, reachL) : lerp(-0.06, 0.02, work);
  var rFwd = reachL > 0.05 ? lerp(0.15, 0.26, reachL) : lerp(0.14, 0.24, work);
  var rSide = reachL > 0.05 ? lerp(0.11, 0.22, reachL) : lerp(0.11, 0.06, work);
  pBox(0.05, ty + 0.05 + reachL * 0.06, 0.145, 0.068, 0.19, 0.068, _DR_SHIRT, hd, x, 0, z, 0, 0, 0.52 + reachL * 0.65);
  pBox(rFwd, ty + rUp, rSide, 0.056, 0.18, 0.056, _DR_SHIRT, hd, x, 0, z, 0, 0, rRz);
  pBox(rFwd + 0.08, ty + rUp + (reachL > 0.05 ? 0.06 : -0.02), rSide - 0.02, 0.052, 0.036, 0.052, _DR_SKIN, hd, x, 0, z);

  // Neck & head (clean refined features, gently inclined over drafting board)
  var hhd = hd + (o.headYaw || 0);
  var hp  = o.headPitch != null ? o.headPitch : -0.24;
  var hy  = ty + 0.27;
  pBox(0.00, ty + 0.20, 0, 0.068, 0.075, 0.068, _DR_SKIN, hd, x, 0, z);
  pBox(0.01, hy,        0, 0.155, 0.175, 0.155, _DR_SKIN, hhd, x, 0, z, 0, 0, -hp * 0.55);

  // Eyes, thin round wire-rimmed glasses ("架细边之镜"), calm mouth
  pBox(0.088, hy + 0.028, -0.034, 0.008, 0.010, 0.034, _DR_HAIR,  hhd, x, 0, z);
  pBox(0.088, hy + 0.028,  0.034, 0.008, 0.010, 0.034, _DR_HAIR,  hhd, x, 0, z);
  pBox(0.088, hy + 0.008, -0.034, 0.008, 0.014, 0.022, _DR_EYE,   hhd, x, 0, z);
  pBox(0.088, hy + 0.008,  0.034, 0.008, 0.014, 0.022, _DR_EYE,   hhd, x, 0, z);
  // Thin metallic eyeglass rims & nose bridge
  pBox(0.094, hy + 0.008, -0.034, 0.004, 0.032, 0.040, _DR_GLASS, hhd, x, 0, z);
  pBox(0.094, hy + 0.008,  0.034, 0.004, 0.032, 0.040, _DR_GLASS, hhd, x, 0, z);
  pBox(0.095, hy + 0.012,  0.000, 0.004, 0.006, 0.026, _DR_GLASS, hhd, x, 0, z);
  pBox(0.088, hy - 0.042,  0.000, 0.010, 0.012, 0.044, _DR_LIPS,  hhd, x, 0, z);

  // Neat parted dark-brown hair
  pBox( 0.00,  hy + 0.082, 0.00,  0.172, 0.062, 0.172, _DR_HAIR, hhd, x, 0, z);
  pBox(-0.072, hy + 0.020, 0.00,  0.042, 0.125, 0.165, _DR_HAIR, hhd, x, 0, z);
  pBox(-0.015, hy + 0.045,-0.082, 0.125, 0.072, 0.030, _DR_HAIR, hhd, x, 0, z);
  pBox(-0.015, hy + 0.045, 0.082, 0.125, 0.072, 0.030, _DR_HAIR, hhd, x, 0, z);
};
// === ADDITION 5: Room "depot" (歌女 — Old Depot Brick Hall, Singing & Cooling Cups, acts.js) ===
(function () {
  var C_FLR    = [0.27, 0.20, 0.15], C_STAGE  = [0.38, 0.27, 0.18];
  var C_BRICK  = [0.44, 0.24, 0.18], C_BRK_DK = [0.33, 0.18, 0.14];
  var C_CEIL   = [0.16, 0.13, 0.11], C_RAFTER = [0.21, 0.16, 0.13];
  var C_TRIM   = [0.17, 0.15, 0.14], C_BAR    = [0.74, 0.70, 0.62];
  var C_TABLE  = [0.36, 0.25, 0.17], C_CHAIR  = [0.24, 0.18, 0.14];
  var C_IRON   = [0.14, 0.14, 0.15], C_MIC    = [0.80, 0.80, 0.82];
  var C_GUIT   = [0.62, 0.36, 0.18], C_BULB   = [1.00, 0.88, 0.62];
  var C_CUP_GL = [0.72, 0.66, 0.56];
  var C_DRINK  = [0.86, 0.52, 0.16]; // shifts from warm bright amber to cool deep amber as song plays
  var C_OUT_GR = [0.26, 0.32, 0.18], C_OUT_RD = [0.22, 0.22, 0.24];
  var C_OUT_WD = [0.42, 0.32, 0.22], C_TRUNK  = [0.24, 0.18, 0.13];
  var C_CROWN  = [0.68, 0.38, 0.14], C_HOUSE  = [0.34, 0.28, 0.24];

  // Four round audience tables (table 0 at front-right is the player's open seat)
  // (rooms round 3) a clear sightline from the resting eye to the stage
  var TABLES = [
    { x: 4.85, z: 3.35, cups: [[-0.14, -0.10]] },
    { x: 3.85, z: 1.42, cups: [[-0.14, 0.10], [0.12, -0.10]] },
    { x: 5.55, z: 1.58, cups: [[-0.12, 0.08], [0.14, -0.06]] },
    { x: 3.95, z: 4.32, cups: [[0.00, -0.12], [-0.14, 0.10]] }
  ];

  var LISTENERS = [
    { x: 3.55, z: 0.96, hd: 2.45, skin: [0.82, 0.68, 0.56], shirt: [0.24, 0.26, 0.32], pants: [0.15, 0.16, 0.18], hair: [0.14, 0.11, 0.09] },
    { x: 4.38, z: 1.24, hd: 2.78, skin: [0.76, 0.61, 0.48], shirt: [0.36, 0.24, 0.20], pants: [0.16, 0.16, 0.18], hair: [0.09, 0.08, 0.07] },
    { x: 5.95, z: 1.42, hd: 2.95, skin: [0.85, 0.71, 0.60], shirt: [0.22, 0.30, 0.26], pants: [0.15, 0.16, 0.17], hair: [0.20, 0.15, 0.10] },
    { x: 3.45, z: 4.66, hd: 3.85, skin: [0.78, 0.64, 0.52], shirt: [0.28, 0.25, 0.24], pants: [0.16, 0.17, 0.19], hair: [0.12, 0.10, 0.09] },
    { x: 4.48, z: 4.62, hd: 3.55, skin: [0.83, 0.69, 0.58], shirt: [0.32, 0.28, 0.36], pants: [0.15, 0.15, 0.17], hair: [0.16, 0.12, 0.09] }
  ];
  var SINGER_OPT = { headYaw: 0, headPitch: 0, singAmt: 0, scarf: false };

  LF.depotSinging = function () { return DP.singT > 0 && DP.singT < 2.8; };   // (round 8) the depot speaker yields to her
  var DP = LF.depotState = {
    phrase: 0,        // 0..3 phrases sung
    singAmt: 0,       // 0..1 active vocal swell
    singT: 0,         // phrase timer
    cool: 0,          // 0 (fresh warm drink with rising wisps) -> 1 (cooled still glass)
    ripple: 0,        // 0..1 acoustic ring expanding from mic
    echoT: 0,         // lingering golden rafter shimmer after final phrase ("信可绕梁")
    idleSongDone: false,
    lT: 0             // listen-mode timer
  };

  function resetDepot() {
    DP.phrase = 0; DP.singAmt = 0; DP.singT = 0;
    DP.cool = 0; DP.ripple = 0; DP.echoT = 0;
    DP.idleSongDone = false; DP.lT = 0;
  }

  function isPeakDepot() {
    return E.m === 7 && E.clock >= 18.25 && E.clock <= 22.0;
  }

  function startPhrase(idx, rs) {
    DP.phrase = idx;
    DP.singT = 0.001;
    DP.ripple = 0.01;
    if (LF.roomAudio) LF.roomAudio.sfx('depot_phrase', 0.72, idx % 3);
    if (idx === 0) LF.roomHud('及其开口而歌，满座屏息。', 3.4);
    else if (idx === 1) LF.roomHud('满座之男，皆不知杯中之酒何时而凉。', 4.2);
    else if (idx >= 2) {
      DP.echoT = 4.6;
      LF.roomHud('韩娥之音，信可绕梁。', 4.6);
    }
  }

  function drawDepotSouthLeaf(hx, hz, dir, a, w, h, baseY) {
    var ca = Math.cos(a), sa = Math.sin(a), ry = dir > 0 ? -a : a;
    var cx, cz;
    cx = hx + dir * 0.032 * ca; cz = hz + 0.032 * sa;
    M.box(cx, baseY + h * 0.5, cz, 0.065, h, 0.045, C_TRIM, ry, 0, 0);
    cx = hx + dir * (w - 0.028) * ca; cz = hz + (w - 0.028) * sa;
    M.box(cx, baseY + h * 0.5, cz, 0.055, h, 0.045, C_TRIM, ry, 0, 0);
    cx = hx + dir * (w * 0.5) * ca; cz = hz + (w * 0.5) * sa;
    M.box(cx, baseY + h - 0.04, cz, w, 0.08, 0.045, C_TRIM, ry, 0, 0);
    M.box(cx, baseY + 0.10, cz, w, 0.20, 0.045, C_TRIM, ry, 0, 0);
    M.box(cx, baseY + 0.62, cz, w * 0.74, 0.035, 0.065, C_BAR, ry, 0, 0);
  }

  function drawDepotOutside(target, rs) {
    var dx = target.x - 125.8, dz = target.z - 79.4;
    if (dx * dx + dz * dz > 1600) return;
    var y0 = gy(125.8, 79.4);
    var a = (rs.id === 'depot') ? rs.doorAng : 0;
    drawDepotSouthLeaf(125.16, 79.46,  1, a, 0.62, 1.34, y0 + 0.02);
    drawDepotSouthLeaf(126.44, 79.46, -1, a, 0.62, 1.34, y0 + 0.02);
    if (E.clock >= 16 && E.clock < 23) {
      var g = 0.44 + 0.44 * (1 - E.dayl);
      G.pt(124.84, y0 + 1.12, 79.22, 0.55, 1.0, 0.82, 0.48, g);
      G.pt(126.76, y0 + 1.12, 79.22, 0.55, 1.0, 0.82, 0.48, g);
      G.pt(125.80, y0 + 1.24, 79.26, 0.85, 1.0, 0.84, 0.52, g * 0.72);
    }
  }

  function drawDepotBackdrop() {
    var dl = E.dayl, lit = lerp(0.24, 0.95, dl);
    var autumn = E.m >= 6 && E.m <= 8, winter = E.m >= 9;
    C_OUT_GR[0] = (winter ? 0.82 : 0.26) * lit;
    C_OUT_GR[1] = (winter ? 0.84 : 0.36) * lit;
    C_OUT_GR[2] = (winter ? 0.86 : 0.18) * lit;
    C_OUT_RD[0] = 0.22 * lit; C_OUT_RD[1] = 0.22 * lit; C_OUT_RD[2] = 0.24 * lit;
    C_OUT_WD[0] = 0.44 * lit; C_OUT_WD[1] = 0.33 * lit; C_OUT_WD[2] = 0.22 * lit;
    C_HOUSE[0]  = 0.36 * lit; C_HOUSE[1]  = 0.29 * lit; C_HOUSE[2]  = 0.25 * lit;
    C_CROWN[0]  = (winter ? 0.34 : autumn ? 0.76 : 0.22) * lit;
    C_CROWN[1]  = (winter ? 0.33 : autumn ? 0.40 : 0.44) * lit;
    C_CROWN[2]  = (winter ? 0.32 : autumn ? 0.12 : 0.18) * lit;

    // South paved apron, outdoor wooden platform (to west of door), east-bank street & houses
    M.box(4.5, -0.06, 6.4, 14.0, 0.12, 2.4, C_OUT_RD);
    M.box(2.8,  0.10, 7.6, 3.4,  0.22, 1.8, C_OUT_WD); // outdoor wooden platform
    M.box(4.5, -0.09, 10.6, 22.0, 0.10, 5.4, C_OUT_GR);
    M.box(4.5, -0.09, -4.6, 22.0, 0.10, 9.0, C_OUT_GR);
    M.box(2.0,  1.45, -7.8, 5.2, 3.2, 2.4, C_HOUSE);
    M.box(7.8,  1.45, -8.2, 4.6, 3.2, 2.4, C_HOUSE);
    // Warm glowing town windows & streetlamp visible through arched windows at dusk
    if (dl < 0.55) {
      G.pt(1.6, 1.5, -6.5, 0.85, 1.0, 0.80, 0.46, 0.65);
      G.pt(7.4, 1.5, -6.8, 0.85, 1.0, 0.80, 0.46, 0.65);
      G.pt(4.8, 2.2, 8.8,  1.05, 1.0, 0.82, 0.48, 0.60);
    }
    var sw = Math.sin(time * 1.2) * (0.04 + 0.12 * (E.wind || 0));
    var trees = [[1.4, -3.4], [5.0, -4.2], [8.2, -3.5], [1.2, 9.2], [8.0, 8.8]];
    for (var ti = 0; ti < trees.length; ti++) {
      var tx = trees[ti][0], tz = trees[ti][1];
      M.box(tx, 1.4, tz, 0.28, 3.2, 0.28, C_TRUNK);
      M.box(tx + sw * (ti & 1 ? 1 : -1), 3.1, tz, 1.7, 1.4, 1.7, C_CROWN);
    }
  }

  // Draws a stepped-voxel arched brick window opening along zWall (w = 1.4, y 0.8-2.9)
  function drawArchFrame(cx, zWall) {
    M.box(cx, 0.80, zWall, 1.48, 0.08, 0.16, C_TRIM); // sill
    M.box(cx - 0.72, 1.82, zWall, 0.08, 2.04, 0.16, C_TRIM);
    M.box(cx + 0.72, 1.82, zWall, 0.08, 2.04, 0.16, C_TRIM);
    // Stepped voxel arch corners
    M.box(cx - 0.54, 2.74, zWall, 0.34, 0.24, 0.16, C_BRK_DK);
    M.box(cx + 0.54, 2.74, zWall, 0.34, 0.24, 0.16, C_BRK_DK);
    M.box(cx - 0.62, 2.58, zWall, 0.18, 0.18, 0.16, C_BRK_DK);
    M.box(cx + 0.62, 2.58, zWall, 0.18, 0.18, 0.16, C_BRK_DK);
    // Fine dark iron mullions
    M.box(cx, 1.82, zWall, 0.05, 2.00, 0.06, C_TRIM);
    M.box(cx, 1.50, zWall, 1.40, 0.05, 0.06, C_TRIM);
    M.box(cx, 2.22, zWall, 1.40, 0.05, 0.06, C_TRIM);
  }

  function drawDepotRoom(dt, rs) {
    drawDepotBackdrop();

    // Advance vocal phrase & glass cooling
    if (DP.singT > 0) {
      DP.singT += dt;
      DP.singAmt = pulse(DP.singT, 0.15, 2.45, 0.35);
      DP.cool = Math.min(1.0, DP.cool + dt * 0.14);
      if (DP.ripple > 0) {
        DP.ripple += dt * 0.55;
        if (DP.ripple > 1.0) DP.ripple = 0;
      }
      if (DP.singT > 2.85) { DP.singT = 0; DP.singAmt = 0; }
    } else {
      DP.singAmt = lerp(DP.singAmt, 0, dt * 4.0);
    }
    if (DP.echoT > 0) DP.echoT = Math.max(0, DP.echoT - dt);

    // Warm dark timber floor, ceiling, exposed timber rafters
    M.box(4.5, -0.05, 2.7, 9.2, 0.10, 5.6, C_FLR);
    M.box(4.5,  4.25, 2.7, 9.2, 0.10, 5.6, C_CEIL);
    for (var ri = 0; ri < 5; ri++) {
      M.box(1.1 + ri * 1.7, 3.88, 2.7, 0.16, 0.22, 5.4, C_RAFTER);
    }
    M.box(4.5, 3.62, 2.7, 8.9, 0.10, 0.10, C_IRON); // longitudinal iron pipe

    // West stage wall & east wall (aged warm red brick + vertical pilasters)
    M.box(-0.06, 2.10, 2.7, 0.12, 4.20, 5.4, C_BRICK);
    M.box( 9.06, 2.10, 2.7, 0.12, 4.20, 5.4, C_BRICK);
    M.box( 0.04, 2.10, 1.1, 0.14, 4.20, 0.32, C_BRK_DK);
    M.box( 0.04, 2.10, 4.3, 0.14, 4.20, 0.32, C_BRK_DK);

    // North brick wall (z = 0): three tall arched windows at x 1.7, 4.5, 7.3
    M.box(4.50, 0.40, -0.06, 9.00, 0.80, 0.12, C_BRICK); // wainscot
    M.box(4.50, 3.52, -0.06, 9.00, 1.36, 0.12, C_BRICK); // upper brick header
    M.box(0.50, 1.82, -0.06, 1.00, 2.04, 0.12, C_BRICK);
    M.box(3.10, 1.82, -0.06, 1.40, 2.04, 0.12, C_BRICK);
    M.box(5.90, 1.82, -0.06, 1.40, 2.04, 0.12, C_BRICK);
    M.box(8.50, 1.82, -0.06, 1.00, 2.04, 0.12, C_BRICK);
    drawArchFrame(1.70, -0.02);
    drawArchFrame(4.50, -0.02);
    drawArchFrame(7.30, -0.02);

    // South brick wall (z = 5.4): two arched windows (x 1.7, 4.3) + double glass doors (x 6.5-7.8)
    M.box(2.90, 0.40, 5.46, 5.80, 0.80, 0.12, C_BRICK);
    M.box(0.50, 1.82, 5.46, 1.00, 2.04, 0.12, C_BRICK);
    M.box(3.00, 1.82, 5.46, 1.20, 2.04, 0.12, C_BRICK);
    M.box(5.75, 1.82, 5.46, 1.50, 2.04, 0.12, C_BRICK);
    M.box(8.40, 2.10, 5.46, 1.20, 4.20, 0.12, C_BRICK);
    M.box(7.15, 2.78, 5.46, 1.30, 2.84, 0.12, C_BRICK); // above door
    M.box(4.50, 3.52, 5.46, 9.00, 1.36, 0.12, C_BRICK);
    drawArchFrame(1.70, 5.42);
    drawArchFrame(4.30, 5.42);

    // Interior south-east glass double doors (x 6.50-7.80)
    M.box(6.48, 0.68, 5.42, 0.06, 1.36, 0.14, C_TRIM);
    M.box(7.82, 0.68, 5.42, 0.06, 1.36, 0.14, C_TRIM);
    M.box(7.15, 1.38, 5.42, 1.40, 0.06, 0.14, C_TRIM);
    drawDepotSouthLeaf(6.51, 5.42,  1, rs.doorAng, 0.63, 1.34, 0.0);
    drawDepotSouthLeaf(7.79, 5.42, -1, rs.doorAng, 0.63, 1.34, 0.0);

    // Low wooden stage (west end, x 0.1-2.5, z 1.1-4.3, top y 0.28)
    M.box(1.30, 0.14, 2.70, 2.40, 0.28, 3.20, C_STAGE);
    M.box(2.50, 0.14, 2.70, 0.06, 0.28, 3.20, C_TRIM);
    // (rooms round 3) a side-mounted boom stand, so the shaft stands beside her and not across her
    M.box(2.04, 0.30, 2.34, 0.24, 0.04, 0.24, C_IRON);
    M.box(2.04, 0.68, 2.34, 0.024, 0.74, 0.024, C_IRON);
    M.box(2.05, 1.10, 2.49, 0.020, 0.020, 0.32, C_IRON, 0, -0.32, 0);
    M.box(2.06, 1.17, 2.64, 0.062, 0.092, 0.062, C_MIC);
    // Acoustic guitar resting calmly against stage corner
    M.box(0.55, 0.56, 4.02, 0.14, 0.42, 0.28, C_GUIT, 0.25, 0, -0.15);
    M.box(0.49, 0.94, 4.02, 0.04, 0.40, 0.06, C_TABLE, 0.25, 0, -0.15);

    // Six warm bare Edison bulbs suspended from the rafters + stage key bulb
    var bulbs = [[1.95, 2.65], [3.6, 1.5], [3.6, 3.9], [5.4, 1.5], [5.4, 3.9], [7.0, 2.7]];
    for (var bi = 0; bi < bulbs.length; bi++) {
      var bx = bulbs[bi][0], bz = bulbs[bi][1];
      var by = bi === 0 ? 2.95 : 3.22;
      M.box(bx, (by + 4.2) * 0.5, bz, 0.02, 4.2 - by, 0.02, C_IRON);
      M.box(bx, by, bz, 0.08, 0.11, 0.08, C_BULB);
      G.pt(bx, by - 0.04, bz, bi === 0 ? 1.15 : 0.82, 1.0, 0.84, 0.48, bi === 0 ? 0.68 : 0.46);
    }

    // Acoustic glow ripple expanding softly when she sings + rafter echo ("信可绕梁")
    if (DP.ripple > 0) {
      var ra = 0.34 * Math.sin(DP.ripple * Math.PI);
      G.pt(2.06, 1.24, 2.65, lerp(0.30, 1.65, DP.ripple), 1.0, 0.88, 0.58, ra);
    }
    if (DP.echoT > 0) {
      var ea = cl(DP.echoT / 4.6, 0, 1) * 0.28;
      for (var ei = 0; ei < 4; ei++) {
        G.pt(2.0 + ei * 1.6, 3.55, 2.7 + Math.sin(time * 1.3 + ei) * 0.5, 1.10, 1.0, 0.86, 0.54, ea);
      }
    }

    // Audience tables, chairs, and amber drinks that visibly cool as her song unfolds
    C_DRINK[0] = lerp(0.92, 0.54, DP.cool);
    C_DRINK[1] = lerp(0.58, 0.30, DP.cool);
    C_DRINK[2] = lerp(0.18, 0.14, DP.cool);
    var steamA = (1.0 - DP.cool) * 0.34;

    for (var ti = 0; ti < TABLES.length; ti++) {
      var tb = TABLES[ti];
      M.box(tb.x, 0.56, tb.z, 0.72, 0.05, 0.72, C_TABLE);
      M.box(tb.x, 0.28, tb.z, 0.10, 0.54, 0.10, C_IRON);
      M.box(tb.x, 0.03, tb.z, 0.38, 0.05, 0.38, C_IRON);
      for (var ci = 0; ci < tb.cups.length; ci++) {
        var cx = tb.x + tb.cups[ci][0], cz = tb.z + tb.cups[ci][1];
        M.box(cx, 0.635, cz, 0.075, 0.10, 0.075, C_CUP_GL);
        M.box(cx, 0.630, cz, 0.062, 0.07, 0.062, C_DRINK);
        if (steamA > 0.03) {
          var sf = fr(time * 0.34 + ti * 0.27 + ci * 0.45);
          Sm.pt(cx, 0.72 + sf * 0.28, cz, lerp(0.09, 0.20, sf), 0.96, 0.92, 0.84, steamA * Math.sin(sf * Math.PI));
        }
        // Subtle glint on player's front cup while in walk mode to invite sitting
        if (ti === 0 && ci === 0 && rs.mode === 'walk') {
          G.pt(cx, 0.70, cz, 0.22, 1.0, 0.86, 0.52, 0.24 + 0.14 * Math.sin(time * 3.5));
        }
      }
    }
    // Empty chair at player's table (table 0)
    M.box(5.38, 0.20, 3.45, 0.32, 0.05, 0.32, C_CHAIR);
    M.box(5.52, 0.44, 3.45, 0.05, 0.46, 0.32, C_CHAIR);

    // Seated listeners (motionless, rapt as she sings)
    for (var li = 0; li < LISTENERS.length; li++) {
      var l = LISTENERS[li];
      M.box(l.x, 0.18, l.z, 0.32, 0.36, 0.32, C_CHAIR);
      LF.drawPerson('npc', l.x, 0.34, l.z, l.hd, 'sit', time, l);
    }

    // Idle viewer demo: at ~16s in walk mode she begins a phrase so passive viewers hear her & see cups cool
    if (rs.mode === 'walk' && !DP.idleSongDone && rs.insideT > 16.0) {
      DP.idleSongDone = true;
      startPhrase(1, rs);
    }

    // 歌女 at the vintage microphone on stage
    SINGER_OPT.singAmt = DP.singAmt;
    SINGER_OPT.scarf = (E.rain > 0.2 || E.oc > 0.55 || E.m >= 8 || (E.m === 7 && E.clock > 20.5));
    SINGER_OPT.headYaw = Math.sin(time * 0.45) * 0.16;
    SINGER_OPT.headPitch = 0.04;
    LF.drawPerson('singer', 1.80, 0.28, 2.65, 0.06, 'stand', time, SINGER_OPT);
  }

  // Interactive Listen Mode ("入座听歌": sit at the table, tap to hear each phrase, watch cups cool)
  function stepDepotListen(dt, rs) {
    var A = LF.act;
    DP.lT += dt;

    // Seated at table 0 (x 5.20, y 0.86, z 3.45) looking across your amber cup toward her on stage
    rs.camX = lerp(rs.camX, 5.20, dt * 5.0);
    rs.camY = lerp(rs.camY, 0.86, dt * 5.0);
    rs.camZ = lerp(rs.camZ, 3.45, dt * 5.0);

    var focusHer = sst(0.4, 2.0, DP.lT);
    var lx = lerp(3.4, 1.84, focusHer);
    var ly = lerp(0.92, 1.12, focusHer);
    var lz = lerp(2.85, 2.65, focusHer);
    LF.fp = [rs.camX, rs.camY, rs.camZ, lx, ly, lz];

    // Gentle telephoto pull-in during active phrases so her profile & upturned smile read cleanly
    var targetFov = DP.phrase >= 2 ? -22 : (DP.singAmt > 0.1 ? -16 : -8);
    LF.fpFov = lerp(LF.fpFov || 0, targetFov, dt * 2.4);

    if (DP.phrase < 2) {
      A.hint = DP.singT > 0 ? '静听清声…' : '点一下：听下一句';
      if (TAP && DP.singT === 0) {
        startPhrase(DP.phrase + 1, rs);
      }
    } else {
      A.hint = '点一下：起身';
      if ((DP.singT === 0 && TAP) || DP.lT > 16.0) {
        rs.mode = 'walk';
        LF.fpFov = 0;
        rs.tx = 6.25; rs.ty = 0.92; rs.tz = 3.85;
        rs.yaw = 1.24; rs.pitch = 0.04;
      }
    }
  }

  LF.registerRoom({
    id: 'depot',
    personKey: 'singer',
    pillLabel: '入驿',
    closedLabel: '驿已闭',
    closedText: '驿已闭（十六时至廿三时开）',
    door: { x: 125.8, z: 79.4, face: 'S', scooterDist: 3.4, overviewX: 124.0, overviewZ: 78.0, overviewDist: 12.0, glideLen: 1.8, returnDist: 1.9 },
    isOpen: function () { return E.clock >= 16.0 && E.clock < 23.0; },
    isPeak: isPeakDepot,
    entryCam: { x: 6.25, y: 0.92, z: 3.85, startX: 7.15, startZ: 5.05, yaw: 1.24, pitch: 0.04 },
    exitDoor: { x: 7.15, y: 0.72, z: 5.40, dist: 2.8 },
    bounds: { x0: 2.85, x1: 8.10, z0: 0.90, z1: 4.80 },
    spots: [
      { x: 6.25, y: 0.92, z: 3.85, yaw: 1.24 }, // 0: Entrance view (stage, singer, arched windows, front table)
      { x: 4.95, y: 0.92, z: 2.55, yaw: 1.54 }, // 1: Center hall facing stage
      { x: 3.10, y: 0.92, z: 2.65, yaw: 1.57 }, // 2: Close to stage edge & vintage mic
      { x: 5.85, y: 0.92, z: 4.35, yaw: 0.12 }  // 3: Looking out south arched windows & door
    ],
    hint: '拖：环顾 · 点地：移步 · 点舞台或酒杯：入座听歌',
    doorSfx: 'depot_door',
    applyEnv: function (lights, bgCol) {
      var dl = E.dayl, oc = E.oc || 0;
      // Cool deep October twilight through the arched windows contrasting the warm brick interior
      bgCol.setRGB(lerp(0.06, 0.42, dl) * (1 - 0.16 * oc),
                   lerp(0.09, 0.48, dl) * (1 - 0.14 * oc),
                   lerp(0.18, 0.64, dl) * (1 - 0.10 * oc));
      lights.hemi.intensity = lerp(0.38, 0.56, dl);
      lights.hemi.color.setRGB(0.92, 0.76, 0.54);
      lights.key.intensity = lerp(0.86, 0.96, dl);
      lights.key.color.setRGB(1.0, 0.84, 0.56);
      lights.key.position.set(3.2, 7.2, 3.6);
      lights.key.target.position.set(2.0, 1.0, 2.65);
      // Warm golden stage key light gilding her cardigan & forearms ("灯下如金")
      lights.fill.position.set(2.35, 1.75, 2.65);
      lights.fill.color.setHex(0xffc86e);
      lights.fill.intensity = 1.65;
    },
    onEnter: resetDepot,
    drawOutside: drawDepotOutside,
    ambientHud: function (rs) {
      return (rs.insideT < 5.0 && isPeakDepot() && rs.mode === 'walk') ? '秋夕既凉，旧驿有台。' : '';
    },
    drawRoom: drawDepotRoom,
    onTap: function (nx, ny, rs) {
      if (!LF.camera) return false;
      // Tap her on stage OR the glowing amber cup on table 0 to sit & listen
      var hit = false;
      _rProjV.set(1.85, 1.05, 2.65).project(LF.camera);
      if (_rProjV.z < 1 && Math.hypot(_rProjV.x - nx, _rProjV.y - ny) < 0.28) hit = true;
      _rProjV.set(4.71, 0.65, 3.25).project(LF.camera);
      if (_rProjV.z < 1 && Math.hypot(_rProjV.x - nx, _rProjV.y - ny) < 0.24) hit = true;
      if (hit) {
        rs.mode = 'listen';
        DP.lT = 0;
        startPhrase(0, rs);
        return true;
      }
      return false;
    },
    stepMode: stepDepotListen
  });
})();
// (Gemini Neon, rooms round 3) 营造少年's night drafting studio
// === ADDITION 3: Room "studio" (营造少年 — Night Drafting Studio, Six Pencils & Lamp Off at 寅初, acts.js) ===
(function () {
  var C_FLR    = [0.27, 0.28, 0.30], C_WALL   = [0.43, 0.45, 0.47];
  var C_CEIL   = [0.28, 0.29, 0.32], C_TRIM   = [0.15, 0.16, 0.18];
  var C_BAR    = [0.70, 0.72, 0.74], C_DESK   = [0.54, 0.45, 0.36];
  var C_LEG    = [0.22, 0.23, 0.25], C_STOOL  = [0.40, 0.32, 0.24];
  var C_PAPER  = [0.90, 0.87, 0.78], C_INK    = [0.26, 0.30, 0.38];
  var C_INK_HI = [0.14, 0.20, 0.32], C_RULER  = [0.74, 0.76, 0.78];
  var C_CUP    = [0.54, 0.56, 0.58], C_PENCIL = [0.22, 0.24, 0.27];
  var C_LEAD   = [0.84, 0.72, 0.48], C_LAMP   = [0.76, 0.75, 0.71];
  var C_BULB   = [1.00, 0.94, 0.76], C_BULB_0 = [0.28, 0.29, 0.30];
  var C_MODEL  = [0.84, 0.82, 0.78], C_SHELF  = [0.24, 0.25, 0.27];
  var C_OUT_T  = [0.12, 0.16, 0.14], C_OUT_B  = [0.18, 0.20, 0.25];
  var C_OUT_W  = [0.86, 0.76, 0.50];

  var DRAFTER_OPT = { headYaw: 0, headPitch: -0.24, actAmt: 0, lampReach: 0 };

  // Empty background drafting desks in the quiet late-night studio
  var EMPTY_DESKS = [
    { x: 1.55, z: 4.15, w: 1.35, d: 0.82 },
    { x: 4.90, z: 1.65, w: 1.35, d: 0.82 },
    { x: 6.45, z: 3.10, w: 1.25, d: 0.80 }
  ];

  // Studio interaction state
  var ST = LF.studioState = {
    lampOn: true,
    lampVal: 1.0,       // smooth 1 -> 0 (or 0 -> 1 if relit)
    lineDone: false,
    lineProg: 0,        // 0..1 T-square elevation stroke
    pensIn: 0,          // 0..6 pencils returned into the metal cup ("一一插笔还筒")
    penAnim: 0,         // 0..1 active pencil flight into cup
    dState: 'line',     // 'line' | 'pens' | 'click' | 'dark'
    dT: 0,
    idleMode: false,    // true when idle viewer watches him pack up automatically
    idleNextT: 19.0
  };

  function resetStudio() {
    ST.lampOn = true; ST.lampVal = 1.0;
    ST.lineDone = false; ST.lineProg = 0;
    ST.pensIn = 0; ST.penAnim = 0;
    ST.dState = 'line'; ST.dT = 0;
    ST.idleMode = false; ST.idleNextT = 19.0;
  }

  function clock24() {
    return E.clock >= 24 ? E.clock - 24 : E.clock;
  }

  function isOpenStudio() {
    var c = clock24();
    return c >= 17.0 || c < 5.0; // 17:00 through 05:00 (寅初)
  }

  function isPeakStudio() {
    var c = clock24();
    return E.m === 8 && (c >= 22.0 || c <= 4.65);
  }

  function drawStudioDoorLeaf(hx, hz, a, w, h, baseY) {
    var ca = Math.cos(a), sa = Math.sin(a);
    var cx, cz;
    cx = hx + 0.032 * ca; cz = hz + 0.032 * sa;
    M.box(cx, baseY + h * 0.5, cz, 0.065, h, 0.045, C_TRIM, -a, 0, 0);
    cx = hx + (w - 0.028) * ca; cz = hz + (w - 0.028) * sa;
    M.box(cx, baseY + h * 0.5, cz, 0.055, h, 0.045, C_TRIM, -a, 0, 0);
    cx = hx + (w * 0.5) * ca; cz = hz + (w * 0.5) * sa;
    M.box(cx, baseY + h - 0.04, cz, w, 0.08, 0.045, C_TRIM, -a, 0, 0);
    M.box(cx, baseY + 0.12, cz, w, 0.24, 0.045, C_TRIM, -a, 0, 0);
    M.box(cx, baseY + 0.62, cz, w * 0.74, 0.035, 0.065, C_BAR, -a, 0, 0);
  }

  function drawStudioOutside(target, rs) {
    var dx = target.x - 61.4, dz = target.z - 104.4;
    if (dx * dx + dz * dz > 1600) return;
    var y0 = gy(61.4, 104.4);
    var a = (rs.id === 'studio') ? rs.doorAng : 0;
    drawStudioDoorLeaf(60.82, 104.46, a, 1.16, 1.34, y0 + 0.02);
    if (isOpenStudio()) {
      var g = 0.36 + 0.42 * (1 - E.dayl);
      G.pt(60.50, y0 + 1.12, 104.22, 0.55, 1.0, 0.90, 0.66, g);
      G.pt(61.40, y0 + 1.24, 104.24, 0.72, 0.96, 0.90, 0.74, g * 0.55);
    }
  }

  // Tall dark multi-pane industrial studio window frame
  function drawStudioWindow(cx, cz, alongX) {
    var w = 1.56, h = 2.30, cy = 1.95;
    if (alongX) {
      M.box(cx, 0.80, cz, w + 0.08, 0.07, 0.14, C_TRIM);
      M.box(cx, 3.10, cz, w + 0.08, 0.07, 0.14, C_TRIM);
      M.box(cx - 0.26, cy, cz, 0.04, h, 0.06, C_TRIM);
      M.box(cx + 0.26, cy, cz, 0.04, h, 0.06, C_TRIM);
      M.box(cx, 1.45, cz, w, 0.04, 0.06, C_TRIM);
      M.box(cx, 2.02, cz, w, 0.04, 0.06, C_TRIM);
      M.box(cx, 2.58, cz, w, 0.04, 0.06, C_TRIM);
    } else {
      M.box(cx, 0.80, cz, 0.14, 0.07, w + 0.08, C_TRIM);
      M.box(cx, 3.10, cz, 0.14, 0.07, w + 0.08, C_TRIM);
      M.box(cx, cy, cz - 0.26, 0.06, h, 0.04, C_TRIM);
      M.box(cx, cy, cz + 0.26, 0.06, h, 0.04, C_TRIM);
      M.box(cx, 1.45, cz, 0.06, 0.04, w, C_TRIM);
      M.box(cx, 2.02, cz, 0.06, 0.04, w, C_TRIM);
      M.box(cx, 2.58, cz, 0.06, 0.04, w, C_TRIM);
    }
  }

  function drawStudioBackdrop() {
    // High-floor night campus view: treetop silhouettes & distant halls with a few quiet lit windows
    var dl = E.dayl, lit = lerp(0.20, 0.82, dl);
    C_OUT_T[0] = 0.14 * lit; C_OUT_T[1] = 0.20 * lit; C_OUT_T[2] = 0.16 * lit;
    C_OUT_B[0] = 0.22 * lit; C_OUT_B[1] = 0.24 * lit; C_OUT_B[2] = 0.28 * lit;

    var sw = Math.sin(time * 0.9) * 0.05;
    // West & North campus treetops seen from the upper studio floor
    var crowns = [[-4.8, 1.4, 2.2], [-5.2, 3.8, 2.4], [1.2, -5.2, 2.3], [3.8, -5.8, 2.1]];
    for (var i = 0; i < crowns.length; i++) {
      var c = crowns[i];
      M.box(c[0] + sw * (i & 1 ? 1 : -1), 0.7, c[1], c[2], 2.2, c[2], C_OUT_T);
    }
    // Distant dark campus halls across the quad with sparse warm night windows
    M.box(-10.5, 0.4, 2.2, 2.6, 5.2, 8.5, C_OUT_B);
    M.box(2.4,   0.4, -10.8, 8.8, 5.2, 2.6, C_OUT_B);
    if (dl < 0.45) {
      M.box(-9.15, 1.6, 1.2, 0.08, 0.55, 0.45, C_OUT_W);
      M.box(1.4,   1.4, -9.45, 0.45, 0.55, 0.08, C_OUT_W);
      G.pt(-9.05, 1.6, 1.2, 0.75, 1.0, 0.85, 0.54, 0.35);
      G.pt(1.4,   1.4, -9.35, 0.75, 1.0, 0.85, 0.54, 0.35);
      // Faint cool pre-dawn moonlight high outside the west window
      G.pt(-6.5, 3.6, 2.4, 2.2, 0.62, 0.76, 1.0, 0.24);
    }
  }

  function drawStudioRoom(dt, rs) {
    drawStudioBackdrop();

    // Smooth anglepoise lamp transition (1 -> 0 when clicked off at 寅初)
    var targetLamp = ST.lampOn ? 1.0 : 0.0;
    ST.lampVal = lerp(ST.lampVal, targetLamp, Math.min(1, dt * 10.0));
    if (LF.roomLights && LF.roomLights.fill) {
      LF.roomLights.fill.position.set(2.38, 1.22, 1.86);
      LF.roomLights.fill.color.setHex(0xffda94);
      LF.roomLights.fill.intensity = ST.lampVal * 2.15;
    }

    // Active pencil flight animation
    if (ST.penAnim > 0) {
      ST.penAnim = Math.min(1.0, ST.penAnim + dt * 2.8);
      if (ST.penAnim >= 1.0) ST.penAnim = 0;
    }

    // Idle viewer sequence: at ~19s he returns the 6 pencils one by one and turns off the lamp
    if (rs.mode === 'walk' && ST.lampOn && rs.insideT >= ST.idleNextT) {
      ST.idleMode = true;
      if (ST.pensIn < 6) {
        ST.pensIn++;
        ST.penAnim = 0.01;
        ST.idleNextT = rs.insideT + 1.05;
        if (LF.roomAudio) LF.roomAudio.sfx('pencil_cup', 0.62, ST.pensIn - 1);
        if (ST.pensIn === 1) LF.roomHud('及至寅初，一一插笔还筒。', 4.0);
      } else {
        ST.lampOn = false;
        ST.idleNextT = 99999;
        if (LF.roomAudio) LF.roomAudio.sfx('lamp_click', 0.72);
        LF.roomHud('而后灯灭，静敛其光。', 4.6);
      }
    }

    // Floor, ceiling, studio ceiling beams
    M.box(4.2, -0.05, 2.7, 8.6, 0.10, 5.6, C_FLR);
    M.box(4.2,  3.85, 2.7, 8.6, 0.10, 5.6, C_CEIL);
    M.box(2.4,  3.62, 2.7, 0.16, 0.20, 5.4, C_TRIM);
    M.box(5.6,  3.62, 2.7, 0.16, 0.20, 5.4, C_TRIM);

    // West wall (x = 0): two tall dark industrial windows (z 0.8-2.36 and z 3.04-4.60)
    M.box(-0.06, 0.40, 2.70, 0.12, 0.80, 5.40, C_WALL);
    M.box(-0.06, 3.45, 2.70, 0.12, 0.70, 5.40, C_WALL);
    M.box(-0.06, 1.95, 0.40, 0.12, 2.30, 0.80, C_WALL);
    M.box(-0.06, 1.95, 2.70, 0.12, 2.30, 0.68, C_WALL);
    M.box(-0.06, 1.95, 5.00, 0.12, 2.30, 0.80, C_WALL);
    drawStudioWindow(-0.02, 1.58, false);
    drawStudioWindow(-0.02, 3.82, false);

    // North wall (z = 0): two tall industrial windows behind his desk (x 0.7-2.26, x 2.74-4.30) + solid right wall
    M.box(2.50, 0.40, -0.06, 5.00, 0.80, 0.12, C_WALL);
    M.box(2.50, 3.45, -0.06, 5.00, 0.70, 0.12, C_WALL);
    M.box(0.35, 1.95, -0.06, 0.70, 2.30, 0.12, C_WALL);
    M.box(2.50, 1.95, -0.06, 0.48, 2.30, 0.12, C_WALL);
    M.box(6.35, 1.90, -0.06, 4.10, 3.80, 0.12, C_WALL);
    drawStudioWindow(1.48, -0.02, true);
    drawStudioWindow(3.52, -0.02, true);

    // East wall (solid) & South wall (solid + exit stairwell door at x 6.50-7.66, z = 5.4)
    M.box(8.46, 1.90, 2.70, 0.12, 3.80, 5.40, C_WALL);
    M.box(3.25, 1.90, 5.46, 6.50, 3.80, 0.12, C_WALL);
    M.box(8.04, 1.90, 5.46, 0.76, 3.80, 0.12, C_WALL);
    M.box(7.08, 2.57, 5.46, 1.16, 2.46, 0.12, C_WALL);
    M.box(6.48, 0.67, 5.42, 0.06, 1.34, 0.14, C_TRIM);
    M.box(7.68, 0.67, 5.42, 0.06, 1.34, 0.14, C_TRIM);
    M.box(7.08, 1.36, 5.42, 1.26, 0.06, 0.14, C_TRIM);
    drawStudioDoorLeaf(6.51, 5.42, rs.doorAng, 1.14, 1.32, 0.0);

    // Architectural model shelving unit along north-east wall (x 5.30, z 0.26)
    M.box(5.30, 1.05, 0.24, 1.55, 2.10, 0.36, C_SHELF);
    for (var si = 0; si < 3; si++) {
      var sy = 0.56 + si * 0.56;
      M.box(5.30, sy, 0.26, 1.48, 0.04, 0.38, C_DESK);
      // Tiny white architectural scale models on the shelves
      M.box(4.85 + si * 0.12, sy + 0.14, 0.26, 0.34, 0.24, 0.24, C_MODEL);
      M.box(5.55 - si * 0.10, sy + 0.10, 0.26, 0.42, 0.16, 0.22, C_MODEL);
      if (si === 2) M.box(5.60, sy + 0.24, 0.26, 0.18, 0.14, 0.18, C_MODEL);
    }

    // Three empty drafting desks + wooden stools + rolled blueprint tubes in the shadowy studio
    for (var di = 0; di < EMPTY_DESKS.length; di++) {
      var ed = EMPTY_DESKS[di];
      M.box(ed.x, 0.68, ed.z, ed.w, 0.05, ed.d, C_DESK);
      M.box(ed.x - ed.w * 0.44, 0.34, ed.z - ed.d * 0.40, 0.06, 0.68, 0.06, C_LEG);
      M.box(ed.x + ed.w * 0.44, 0.34, ed.z - ed.d * 0.40, 0.06, 0.68, 0.06, C_LEG);
      M.box(ed.x - ed.w * 0.44, 0.34, ed.z + ed.d * 0.40, 0.06, 0.68, 0.06, C_LEG);
      M.box(ed.x + ed.w * 0.44, 0.34, ed.z + ed.d * 0.40, 0.06, 0.68, 0.06, C_LEG);
      M.box(ed.x, 0.71, ed.z, ed.w * 0.66, 0.012, ed.d * 0.64, C_PAPER);
      M.box(ed.x + ed.w * 0.38, 0.73, ed.z - 0.18, 0.06, 0.06, 0.44, C_PAPER);
      M.box(ed.x, 0.22, ed.z - ed.d * 0.72, 0.28, 0.44, 0.28, C_STOOL);
    }

    // --- Hero Drafting Table (x 1.80..3.40, z 1.45..2.45, top y = 0.68) ---
    M.box(2.60, 0.68, 1.95, 1.62, 0.06, 1.02, C_DESK);
    M.box(1.86, 0.34, 1.52, 0.07, 0.68, 0.07, C_LEG);
    M.box(3.34, 0.34, 1.52, 0.07, 0.68, 0.07, C_LEG);
    M.box(1.86, 0.34, 2.38, 0.07, 0.68, 0.07, C_LEG);
    M.box(3.34, 0.34, 2.38, 0.07, 0.68, 0.07, C_LEG);
    // His wooden drafting stool on the north side of the table
    M.box(2.58, 0.20, 1.18, 0.30, 0.40, 0.30, C_STOOL);

    // Rolled blueprint tubes on west edge + flat architectural sheet + fine inked lines
    M.box(1.98, 0.74, 2.22, 0.07, 0.07, 0.46, C_PAPER);
    M.box(2.07, 0.74, 2.24, 0.06, 0.06, 0.42, C_PAPER);
    M.box(2.64, 0.714, 1.96, 0.96, 0.008, 0.64, C_PAPER);
    // Crisp architectural elevation lines drawn on the blueprint
    M.box(2.62, 0.720, 1.82, 0.62, 0.004, 0.012, C_INK);
    M.box(2.62, 0.720, 2.08, 0.62, 0.004, 0.012, C_INK);
    M.box(2.32, 0.720, 1.95, 0.012, 0.004, 0.27, C_INK);
    M.box(2.92, 0.720, 1.95, 0.012, 0.004, 0.27, C_INK);
    M.box(2.62, 0.720, 1.95, 0.012, 0.004, 0.26, C_INK);
    // Final T-square line drawn by the player
    if (ST.lineProg > 0.01) {
      var lw = 0.62 * ST.lineProg;
      M.box(2.31 + lw * 0.5, 0.722, 1.95, lw, 0.005, 0.016, C_INK_HI);
    }

    // Metallic T-square ruler & drafting triangle
    var tsqZ = ST.dState === 'line' ? lerp(2.14, 1.95, ST.lineProg) : 2.24;
    M.box(2.62, 0.724, tsqZ, 0.86, 0.008, 0.045, C_RULER);
    M.box(2.18, 0.726, tsqZ, 0.05, 0.014, 0.22, C_TRIM);
    M.box(3.04, 0.722, 2.16, 0.16, 0.006, 0.16, C_RULER, 0.35, 0, 0);

    // Metal pencil cup at (2.42, 0.77, 1.76)
    M.box(2.42, 0.77, 1.76, 0.11, 0.12, 0.11, C_CUP);
    // Six drafting pencils: neatly parallel on the desk ("案上笔齐") -> upright in the cup ("一一插笔还筒")
    for (var pi = 0; pi < 6; pi++) {
      var inCup = pi < ST.pensIn;
      var flying = (pi === ST.pensIn - 1 && ST.penAnim > 0);
      var flatX = 2.74 + pi * 0.056, flatY = 0.724, flatZ = 1.74;
      var ang = pi * 1.05;
      var cupX = 2.42 + Math.cos(ang) * 0.025, cupY = 0.845, cupZ = 1.76 + Math.sin(ang) * 0.025;
      if (flying) {
        var u = sst(0, 1, ST.penAnim);
        var px = lerp(flatX, cupX, u), py = lerp(flatY, cupY + 0.14 * Math.sin(u * Math.PI), u), pz = lerp(flatZ, cupZ, u);
        M.box(px, py, pz, 0.016, lerp(0.016, 0.15, u), lerp(0.15, 0.016, u), C_PENCIL);
      } else if (inCup) {
        M.box(cupX, cupY, cupZ, 0.015, 0.15, 0.015, C_PENCIL, 0, 0.08 * Math.cos(ang), 0.08 * Math.sin(ang));
        M.box(cupX, cupY + 0.082, cupZ, 0.012, 0.018, 0.012, C_LEAD);
      } else {
        M.box(flatX, flatY, flatZ, 0.015, 0.015, 0.16, C_PENCIL);
        M.box(flatX, flatY, flatZ + 0.086, 0.012, 0.012, 0.020, C_LEAD);
        // Soft glint on next pencil to return in 'pens' mode
        if (rs.mode === 'draft' && ST.dState === 'pens' && pi === ST.pensIn) {
          G.pt(flatX, flatY + 0.05, flatZ, 0.14, 1.0, 0.94, 0.72, 0.38 + 0.16 * Math.sin(time * 4.5));
        }
      }
    }

    // Articulated anglepoise desk lamp (west corner of his table, arching over the blueprint)
    M.box(1.94, 0.725, 1.84, 0.18, 0.03, 0.18, C_LAMP);
    M.box(2.02, 0.94,  1.84, 0.03, 0.44, 0.03, C_LAMP, 0, 0, -0.34);
    M.box(2.19, 1.22,  1.84, 0.34, 0.03, 0.03, C_LAMP, 0, 0,  0.22);
    M.box(2.36, 1.24,  1.85, 0.19, 0.14, 0.19, C_LAMP, 0, 0,  0.28);
    M.box(2.38, 1.18,  1.85, 0.12, 0.04, 0.12, ST.lampVal > 0.2 ? C_BULB : C_BULB_0);
    if (ST.lampVal > 0.04) {
      G.pt(2.38, 1.15, 1.85, 0.85, 1.0, 0.92, 0.70, 0.78 * ST.lampVal);
      G.pt(2.60, 0.80, 1.94, 1.35, 1.0, 0.90, 0.64, 0.22 * ST.lampVal);
    }

    // 营造少年 seated calmly at the drafting table via LF.drawPerson('drafter', ...)
    var wantReach = (ST.dState === 'click' || (ST.idleMode && !ST.lampOn && ST.lampVal > 0.08)) ? 1.0 : 0.0;
    DRAFTER_OPT.lampReach = lerp(DRAFTER_OPT.lampReach, wantReach, Math.min(1, dt * 6.0));
    DRAFTER_OPT.actAmt = ST.penAnim > 0 ? Math.sin(ST.penAnim * Math.PI) :
                         (ST.dState === 'line' ? 0.55 : 0.22 + 0.12 * Math.sin(time * 0.9));
    DRAFTER_OPT.headYaw = rs.mode === 'draft' ? -0.18 : cl(Math.atan2(rs.camZ - 1.18, rs.camX - 2.58) - 1.38, -0.38, 0.38);
    DRAFTER_OPT.headPitch = ST.lampOn ? -0.24 : -0.05;
    LF.drawPerson('drafter', 2.58, 0.38, 1.18, 1.38, 'sit', time, DRAFTER_OPT);
  }

  // Interactive Desk Mode: finish one elevation line -> return 6 pencils one by one -> lamp off at 寅初
  function stepStudioDraft(dt, rs) {
    var A = LF.act;
    ST.dT += dt;

    // Framed cleanly across his lit desk matching portrait_p07.jpg
    rs.camX = lerp(rs.camX, 3.12, dt * 5.2);
    rs.camY = lerp(rs.camY, 1.08, dt * 5.2);
    rs.camZ = lerp(rs.camZ, 2.74, dt * 5.2);
    LF.fp = [rs.camX, rs.camY, rs.camZ, 2.50, 0.80, 1.66];

    if (ST.dState === 'line') {
      LF.fpFov = lerp(LF.fpFov || 0, -8, dt * 3.0);
      A.hint = '向右拖或点一下：落尺收线';
      var advance = false;
      if (TAP) advance = true;
      else if (GS && GS.down && GS.dx > 0.04) {
        ST.lineProg = cl(ST.lineProg + dt * 1.9, 0, 1);
      }
      if (advance) ST.lineProg = Math.min(1.0, ST.lineProg + 0.55);
      if (ST.lineProg >= 0.98) {
        ST.lineProg = 1.0;
        ST.lineDone = true;
        ST.dState = 'pens'; ST.dT = 0;
        if (LF.roomAudio) LF.roomAudio.sfx('pencil_stroke', 0.68);
        LF.roomHud('领无斜褶，案上笔齐。', 3.4);
      }

    } else if (ST.dState === 'pens') {
      LF.fpFov = lerp(LF.fpFov || 0, -14, dt * 3.0);
      A.hint = '点一下：插笔还筒（' + ST.pensIn + '/6）';
      if (TAP && ST.penAnim === 0) {
        ST.pensIn++;
        ST.penAnim = 0.01;
        if (LF.roomAudio) LF.roomAudio.sfx('pencil_cup', 0.68, ST.pensIn - 1);
        if (ST.pensIn === 1) LF.roomHud('及至寅初，一一插笔还筒。', 4.0);
        if (ST.pensIn >= 6) {
          ST.dState = 'click'; ST.dT = 0;
        }
      }

    } else if (ST.dState === 'click') {
      LF.fpFov = lerp(LF.fpFov || 0, -16, dt * 2.5);
      A.hint = '静待灭灯…';
      if (ST.dT > 0.72 && ST.lampOn) {
        ST.lampOn = false;
        if (LF.roomAudio) LF.roomAudio.sfx('lamp_click', 0.76);
        LF.roomHud('而后灯灭，静敛其光。', 4.6);
      }
      if (ST.dT > 1.35) { ST.dState = 'dark'; ST.dT = 0; }

    } else if (ST.dState === 'dark') {
      LF.fpFov = lerp(LF.fpFov || 0, -4, dt * 1.8);
      A.hint = '点一下：起身';
      if ((ST.dT > 1.2 && TAP) || ST.dT > 4.4) {
        rs.mode = 'walk';
        LF.fpFov = 0;
        rs.tx = 5.35; rs.ty = 0.94; rs.tz = 3.65;
        rs.yaw = 2.12; rs.pitch = 0.0;
      }
    }
  }

  LF.registerRoom({
    id: 'studio',
    personKey: 'drafter',
    pillLabel: '入室',
    closedLabel: '室未灯',
    closedText: '室未灯（十七时至寅初开）',
    door: { x: 61.4, z: 104.4, face: 'S', scooterDist: 3.4, overviewX: 62.0, overviewZ: 102.0, overviewDist: 12.0, glideLen: 1.9, returnDist: 2.0 },
    isOpen: isOpenStudio,
    isPeak: isPeakStudio,
    entryCam: { x: 5.35, y: 0.94, z: 3.65, startX: 6.95, startZ: 4.95, yaw: 2.12, pitch: 0.00 },
    exitDoor: { x: 7.08, y: 0.72, z: 5.40, dist: 2.8 },
    bounds: { x0: 1.15, x1: 7.45, z0: 1.05, z1: 4.75 },
    spots: [
      { x: 5.35, y: 0.94, z: 3.65, yaw: 2.12 }, // 0: Resting view (drafter + lit desk + tall dark windows)
      { x: 3.65, y: 0.94, z: 2.95, yaw: 2.45 }, // 1: Close to his drafting table & anglepoise lamp
      { x: 4.95, y: 0.94, z: 2.05, yaw: 3.05 }, // 2: Facing architectural scale models on north shelf
      { x: 6.10, y: 0.94, z: 4.35, yaw: 0.22 }  // 3: Beside stairwell door looking south
    ],
    hint: '拖：环顾 · 点地：移步 · 点画案：执笔还筒',
    doorSfx: 'studio_door',
    applyEnv: function (lights, bgCol) {
      var dl = E.dayl, oc = E.oc || 0;
      // Deep cool pre-dawn / night blue outside tall studio windows
      bgCol.setRGB(lerp(0.04, 0.34, dl) * (1 - 0.14 * oc),
                   lerp(0.07, 0.44, dl) * (1 - 0.12 * oc),
                   lerp(0.14, 0.60, dl) * (1 - 0.10 * oc));
      var lv = ST.lampVal;
      // Moonlight & cool studio ambient drop even quieter when the anglepoise clicks off
      lights.hemi.intensity = lerp(0.28, 0.56, dl) + lv * 0.14;
      lights.hemi.color.setRGB(lerp(0.46, 0.78, dl), lerp(0.58, 0.84, dl), lerp(0.82, 0.94, dl));
      lights.key.intensity = lerp(0.32, 0.72, dl) + lv * 0.22;
      lights.key.color.setRGB(lerp(0.60, 0.92, dl), lerp(0.72, 0.94, dl), lerp(0.95, 0.96, dl));
      lights.key.position.set(-3.2, 6.8, 1.8);
      lights.key.target.position.set(2.6, 0.8, 1.9);
    },
    onEnter: resetStudio,
    drawOutside: drawStudioOutside,
    ambientHud: function (rs) {
      return (rs.insideT < 5.0 && isPeakStudio() && rs.mode === 'walk') ? '彻夜明灯，至寅初犹然。' : '';
    },
    drawRoom: drawStudioRoom,
    onTap: function (nx, ny, rs) {
      if (!LF.camera) return false;
      // Tap drafting table, pencil cup, lamp, or drafter to sit down at the desk
      var hit = false;
      _rProjV.set(2.62, 0.74, 1.90).project(LF.camera);
      if (_rProjV.z < 1 && Math.hypot(_rProjV.x - nx, _rProjV.y - ny) < 0.28) hit = true;
      _rProjV.set(2.58, 0.96, 1.18).project(LF.camera);
      if (_rProjV.z < 1 && Math.hypot(_rProjV.x - nx, _rProjV.y - ny) < 0.24) hit = true;
      if (hit) {
        // If lamp was already turned off, tapping the desk gently relights it for a fresh session
        if (!ST.lampOn) {
          ST.lampOn = true; ST.lineDone = false; ST.lineProg = 0; ST.pensIn = 0; ST.idleMode = false;
          if (LF.roomAudio) LF.roomAudio.sfx('lamp_click', 0.65);
        }
        rs.mode = 'draft';
        ST.dState = ST.lineDone ? 'pens' : 'line';
        ST.dT = 0;
        return true;
      }
      return false;
    },
    stepMode: stepStudioDraft
  });
})();
// === REPLACEMENT 3: LF.roomAudio (replaces the roomAudio IIFE in acts.js) ===
// Adds studio_door, pencil_stroke, pencil_cup (6 subtle pitches), lamp_click, and quiet studio night air.
(function () {
  var rCtx = null, rNoise = null, sizzleGain = null, depotGain = null, studioGain = null, chatterT = 8.0;

  var PHRASES = [
    [329.6, 392.0, 440.0, 392.0],
    [440.0, 415.3, 349.2, 329.6],
    [293.7, 329.6, 440.0, 329.6]
  ];

  function initRoomAudio(AC) {
    if (rCtx || !AC || !LF.sndOut) return;
    rCtx = AC;
    var len = Math.floor(rCtx.sampleRate * 1.2);
    rNoise = rCtx.createBuffer(1, len, rCtx.sampleRate);
    var d = rNoise.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;

    var sNz = rCtx.createBufferSource(); sNz.buffer = rNoise; sNz.loop = true;
    var sBp = rCtx.createBiquadFilter(); sBp.type = 'bandpass'; sBp.frequency.value = 1750; sBp.Q.value = 1.6;
    sizzleGain = rCtx.createGain(); sizzleGain.gain.value = 0.0;
    sNz.connect(sBp); sBp.connect(sizzleGain); sizzleGain.connect(LF.sndOut);
    sNz.start();

    var dNz = rCtx.createBufferSource(); dNz.buffer = rNoise; dNz.loop = true;
    var dBp = rCtx.createBiquadFilter(); dBp.type = 'bandpass'; dBp.frequency.value = 210; dBp.Q.value = 1.1;
    depotGain = rCtx.createGain(); depotGain.gain.value = 0.0;
    dNz.connect(dBp); dBp.connect(depotGain); depotGain.connect(LF.sndOut);
    dNz.start();

    // Quiet late-night studio stillness
    var tNz = rCtx.createBufferSource(); tNz.buffer = rNoise; tNz.loop = true;
    var tBp = rCtx.createBiquadFilter(); tBp.type = 'bandpass'; tBp.frequency.value = 155; tBp.Q.value = 1.2;
    studioGain = rCtx.createGain(); studioGain.gain.value = 0.0;
    tNz.connect(tBp); tBp.connect(studioGain); studioGain.connect(LF.sndOut);
    tNz.start();
  }

  function playRoomSfx(name, vol, arg) {
    if (!rCtx || rCtx.state !== 'running' || !LF.sndOut) return;
    var now = rCtx.currentTime, v = vol == null ? 0.65 : vol;

    if (name === 'eatery_door') {
      var freqs = [1318, 1760];
      for (var i = 0; i < 2; i++) {
        var o = rCtx.createOscillator(); o.type = 'sine'; o.frequency.value = freqs[i];
        var g = rCtx.createGain();
        g.gain.setValueAtTime(0.065 * v, now + i * 0.055);
        g.gain.exponentialRampToValueAtTime(0.0005, now + 0.45 + i * 0.08);
        o.connect(g); g.connect(LF.sndOut);
        o.start(now + i * 0.055); o.stop(now + 0.56);
      }
      var n = rCtx.createBufferSource(); n.buffer = rNoise;
      var lp = rCtx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 280;
      var ng = rCtx.createGain();
      ng.gain.setValueAtTime(0.12 * v, now + 0.45);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.66);
      n.connect(lp); lp.connect(ng); ng.connect(LF.sndOut);
      n.start(now + 0.45); n.stop(now + 0.68);

    } else if (name === 'ladle_scoop') {
      var ol = rCtx.createOscillator(); ol.type = 'triangle'; ol.frequency.value = 640;
      var gl = rCtx.createGain();
      gl.gain.setValueAtTime(0.055 * v, now);
      gl.gain.exponentialRampToValueAtTime(0.0008, now + 0.09);
      ol.connect(gl); gl.connect(LF.sndOut);
      ol.start(now); ol.stop(now + 0.10);

      var ns = rCtx.createBufferSource(); ns.buffer = rNoise;
      var fp = rCtx.createBiquadFilter(); fp.type = 'bandpass';
      fp.frequency.setValueAtTime(520, now + 0.03);
      fp.frequency.exponentialRampToValueAtTime(320, now + 0.18);
      var gs = rCtx.createGain();
      gs.gain.setValueAtTime(0.09 * v, now + 0.03);
      gs.gain.exponentialRampToValueAtTime(0.001, now + 0.20);
      ns.connect(fp); fp.connect(gs); gs.connect(LF.sndOut);
      ns.start(now + 0.03); ns.stop(now + 0.22);

    } else if (name === 'depot_door' || name === 'studio_door') {
      var nd = rCtx.createBufferSource(); nd.buffer = rNoise;
      var bd = rCtx.createBiquadFilter(); bd.type = 'bandpass'; bd.frequency.value = name === 'studio_door' ? 1150 : 620; bd.Q.value = 2.6;
      var gd = rCtx.createGain();
      gd.gain.setValueAtTime(0.11 * v, now);
      gd.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      nd.connect(bd); bd.connect(gd); gd.connect(LF.sndOut);
      nd.start(now); nd.stop(now + 0.07);

      var od = rCtx.createOscillator(); od.type = 'sine';
      od.frequency.setValueAtTime(name === 'studio_door' ? 105 : 92, now + 0.44);
      od.frequency.exponentialRampToValueAtTime(52, now + 0.62);
      var god = rCtx.createGain();
      god.gain.setValueAtTime(0.16 * v, now + 0.44);
      god.gain.exponentialRampToValueAtTime(0.001, now + 0.64);
      od.connect(god); god.connect(LF.sndOut);
      od.start(now + 0.44); od.stop(now + 0.66);

    } else if (name === 'depot_phrase') {
      var notes = PHRASES[(arg || 0) % PHRASES.length];
      var dur = 2.55, step = 0.56;
      var osc1 = rCtx.createOscillator(); osc1.type = 'triangle';
      var osc2 = rCtx.createOscillator(); osc2.type = 'sine';
      var vib = rCtx.createOscillator(); vib.frequency.value = 5.2;
      var vibG = rCtx.createGain(); vibG.gain.value = 4.2;
      vib.connect(vibG); vibG.connect(osc1.frequency); vibG.connect(osc2.frequency);

      osc1.frequency.setValueAtTime(notes[0], now);
      osc2.frequency.setValueAtTime(notes[0] * 2, now);
      for (var ni = 1; ni < notes.length; ni++) {
        var tn = now + ni * step;
        osc1.frequency.exponentialRampToValueAtTime(notes[ni], tn);
        osc2.frequency.exponentialRampToValueAtTime(notes[ni] * 2, tn);
      }

      var mix = rCtx.createGain(); mix.gain.value = 1.0;
      var g2 = rCtx.createGain(); g2.gain.value = 0.24;
      osc1.connect(mix); osc2.connect(g2); g2.connect(mix);

      var f1 = rCtx.createBiquadFilter(); f1.type = 'bandpass'; f1.frequency.value = 680;  f1.Q.value = 3.2;
      var f2 = rCtx.createBiquadFilter(); f2.type = 'bandpass'; f2.frequency.value = 1320; f2.Q.value = 4.2;
      var env = rCtx.createGain();
      env.gain.setValueAtTime(0.0005, now);
      env.gain.linearRampToValueAtTime(0.16 * v, now + 0.28);
      env.gain.setValueAtTime(0.14 * v, now + dur - 0.65);
      env.gain.exponentialRampToValueAtTime(0.0005, now + dur);

      mix.connect(f1); mix.connect(f2);
      f1.connect(env); f2.connect(env);
      env.connect(LF.sndOut);

      var delays = [0.24, 0.54], gains = [0.26, 0.13];
      for (var di = 0; di < 2; di++) {
        var dl = rCtx.createDelay(0.8); dl.delayTime.value = delays[di];
        var dlp = rCtx.createBiquadFilter(); dlp.type = 'lowpass'; dlp.frequency.value = 950;
        var dg = rCtx.createGain(); dg.gain.value = gains[di];
        env.connect(dl); dl.connect(dlp); dlp.connect(dg); dg.connect(LF.sndOut);
      }

      osc1.start(now); osc2.start(now); vib.start(now);
      osc1.stop(now + dur + 0.05); osc2.stop(now + dur + 0.05); vib.stop(now + dur + 0.05);

    } else if (name === 'pencil_stroke') {
      // Crisp graphite glide along a steel T-square on vellum
      var np = rCtx.createBufferSource(); np.buffer = rNoise;
      var bp = rCtx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 2.4;
      bp.frequency.setValueAtTime(2450, now);
      bp.frequency.exponentialRampToValueAtTime(1750, now + 0.22);
      var gp = rCtx.createGain();
      gp.gain.setValueAtTime(0.001, now);
      gp.gain.linearRampToValueAtTime(0.065 * v, now + 0.04);
      gp.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      np.connect(bp); bp.connect(gp); gp.connect(LF.sndOut);
      np.start(now); np.stop(now + 0.26);

    } else if (name === 'pencil_cup') {
      // Delicate metallic clink as each pencil drops upright into the tin cup
      var base = 1380 + ((arg || 0) * 85);
      var oc1 = rCtx.createOscillator(); oc1.type = 'triangle'; oc1.frequency.value = base;
      var oc2 = rCtx.createOscillator(); oc2.type = 'sine';     oc2.frequency.value = base * 1.86;
      var gc = rCtx.createGain();
      gc.gain.setValueAtTime(0.072 * v, now);
      gc.gain.exponentialRampToValueAtTime(0.0006, now + 0.14);
      oc1.connect(gc); oc2.connect(gc); gc.connect(LF.sndOut);
      oc1.start(now); oc2.start(now);
      oc1.stop(now + 0.15); oc2.stop(now + 0.15);

    } else if (name === 'lamp_click') {
      // Tactile anglepoise toggle switch click
      var nl = rCtx.createBufferSource(); nl.buffer = rNoise;
      var hp = rCtx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 2600;
      var gl2 = rCtx.createGain();
      gl2.gain.setValueAtTime(0.18 * v, now);
      gl2.gain.exponentialRampToValueAtTime(0.001, now + 0.025);
      nl.connect(hp); hp.connect(gl2); gl2.connect(LF.sndOut);
      nl.start(now); nl.stop(now + 0.03);

      var ok = rCtx.createOscillator(); ok.type = 'sine'; ok.frequency.value = 210;
      var gok = rCtx.createGain();
      gok.gain.setValueAtTime(0.10 * v, now);
      gok.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
      ok.connect(gok); gok.connect(LF.sndOut);
      ok.start(now); ok.stop(now + 0.045);

    } else if (name === 'eatery_murmur') {
      var nm = rCtx.createBufferSource(); nm.buffer = rNoise;
      var fm = rCtx.createBiquadFilter(); fm.type = 'bandpass'; fm.frequency.value = 340; fm.Q.value = 4.0;
      var gm = rCtx.createGain();
      gm.gain.setValueAtTime(0.0005, now);
      gm.gain.linearRampToValueAtTime(0.022 * v, now + 0.18);
      gm.gain.exponentialRampToValueAtTime(0.0005, now + 0.62);
      nm.connect(fm); fm.connect(gm); gm.connect(LF.sndOut);
      nm.start(now); nm.stop(now + 0.65);
    }
  }

  LF.roomAudio = {
    init: initRoomAudio,
    sfx: playRoomSfx,
    update: function (dt, E, roomId) {
      if (!rCtx || rCtx.state !== 'running') return;
      var now = rCtx.currentTime;
      sizzleGain.gain.setTargetAtTime(roomId === 'eatery' ? 0.011 : 0.0, now, 0.15);
      depotGain.gain.setTargetAtTime(roomId === 'depot' ? 0.010 : 0.0, now, 0.15);
      var stQuiet = (roomId === 'studio') ? (LF.studioState && !LF.studioState.lampOn ? 0.004 : 0.008) : 0.0;
      studioGain.gain.setTargetAtTime(stQuiet, now, 0.18);
      if (roomId === 'eatery') {
        chatterT -= dt;
        if (chatterT <= 0) {
          chatterT = 7.0 + Math.random() * 6.5;
          playRoomSfx('eatery_murmur', 0.55);
        }
      }
    }
  };
})();



// (rooms round 4) 讲问之人's meeting hall on the west bank
// === ADDITION 2: LF.personDrawers.ask & LF.personDrawers.hurdlerSeat (acts.js) ===
// Swappable placeholder drawers (body 2 = 讲问之人, body 0 = 越栏之女 seated chin-in-hand)
var _AS_SKIN = [0.82, 0.67, 0.55], _AS_HAIR = [0.10, 0.09, 0.09];
var _AS_SHRT = [0.85, 0.83, 0.78], _AS_CUFF = [0.78, 0.76, 0.71];
var _AS_PANT = [0.19, 0.20, 0.22], _AS_GLS  = [0.68, 0.70, 0.72];
var _AS_EYE  = [0.07, 0.06, 0.06], _AS_LIPS = [0.62, 0.40, 0.36];

LF.personDrawers.ask = function (x, y, z, hd, pose, phase, opts) {
  var o = opts || {};
  var gest = o.gest || 0;       // calm right-hand speaking gesture
  var cuff = o.cuffTouch || 0;  // subtle sleeve-roll before pausing for a question

  // Sturdy medium build ("中人之躯，实而不瘦")
  pBox(0, 0.22, -0.085, 0.11, 0.44, 0.11, _AS_PANT, hd, x, y, z);
  pBox(0, 0.22,  0.085, 0.11, 0.44, 0.11, _AS_PANT, hd, x, y, z);
  pBox(0, 0.60,  0.00,  0.175, 0.35, 0.255, _AS_SHRT, hd, x, y, z);

  // Left arm resting on lectern, sleeve rolled to forearm
  pBox(0.05, 0.63, -0.165, 0.082, 0.17, 0.082, _AS_SHRT, hd, x, y, z, 0, 0, 0.35);
  pBox(0.08, 0.55, -0.160, 0.092, 0.045, 0.092, _AS_CUFF, hd, x, y, z, 0, 0, 0.45);
  pBox(0.16, 0.50, -0.130, 0.060, 0.17, 0.060, _AS_SKIN, hd, x, y, z, 0, 0, 1.08);

  // Right arm: rolled sleeve, calm open-palm speaking gesture or touching left cuff
  var rFwd  = cuff > 0.05 ? lerp(0.16, 0.14, cuff) : lerp(0.15, 0.26, gest);
  var rUp   = cuff > 0.05 ? lerp(0.52, 0.55, cuff) : lerp(0.51, 0.62, gest);
  var rSide = cuff > 0.05 ? lerp(0.14, -0.06, cuff) : lerp(0.16, 0.19, gest);
  var rRz   = cuff > 0.05 ? 1.25 : lerp(0.95, 1.38, gest);
  pBox(0.05, 0.63, 0.165, 0.082, 0.17, 0.082, _AS_SHRT, hd, x, y, z, 0, 0, 0.40 + gest * 0.25);
  pBox(0.09, 0.55, 0.165, 0.092, 0.045, 0.092, _AS_CUFF, hd, x, y, z, 0, 0, 0.52 + gest * 0.22);
  pBox(rFwd, rUp, rSide,  0.060, 0.17, 0.060, _AS_SKIN, hd, x, y, z, 0, 0, rRz);

  // Neck, head, glasses ("目加双镜"), calm unhurried expression
  var hhd = hd + (o.headYaw || 0), hp = o.headPitch || 0;
  pBox(0, 0.80, 0, 0.078, 0.075, 0.078, _AS_SKIN, hd, x, y, z);
  pBox(0, 0.89, 0, 0.170, 0.185, 0.170, _AS_SKIN, hhd, x, y, z, 0, 0, -hp * 0.45);
  pBox(0.088, 0.922, -0.036, 0.008, 0.012, 0.038, _AS_HAIR, hhd, x, y, z);
  pBox(0.088, 0.922,  0.036, 0.008, 0.012, 0.038, _AS_HAIR, hhd, x, y, z);
  pBox(0.088, 0.900, -0.036, 0.008, 0.014, 0.024, _AS_EYE,  hhd, x, y, z);
  pBox(0.088, 0.900,  0.036, 0.008, 0.014, 0.024, _AS_EYE,  hhd, x, y, z);
  pBox(0.095, 0.900, -0.036, 0.004, 0.032, 0.042, _AS_GLS,  hhd, x, y, z);
  pBox(0.095, 0.900,  0.036, 0.004, 0.032, 0.042, _AS_GLS,  hhd, x, y, z);
  pBox(0.096, 0.904,  0.000, 0.004, 0.006, 0.026, _AS_GLS,  hhd, x, y, z);
  pBox(0.088, 0.848,  0.000, 0.010, 0.014, 0.052, _AS_LIPS, hhd, x, y, z);
  pBox(-0.008, 0.975, 0.00, 0.188, 0.068, 0.188, _AS_HAIR, hhd, x, y, z);
  pBox(-0.075, 0.910, 0.00, 0.046, 0.130, 0.178, _AS_HAIR, hhd, x, y, z);
};

// 越栏之女 seated in front row, chin resting in hand, gazing steadily ("托腮移时，凝视不迁")
var _HS_SKIN = [0.85, 0.72, 0.62], _HS_HAIR = [0.09, 0.07, 0.06];
var _HS_TOP  = [0.15, 0.16, 0.18], _HS_PANT = [0.12, 0.12, 0.14];

LF.personDrawers.hurdlerSeat = function (x, y, z, hd, pose, phase, opts) {
  var o = opts || {};
  var py = y + 0.16, ty = py + 0.21, hy = ty + 0.27;
  var hhd = hd + (o.headYaw || 0);

  // Seated legs
  pBox(0.13, -0.04, -0.08, 0.30, 0.10, 0.10, _HS_PANT, hd, x, py, z);
  pBox(0.13, -0.04,  0.08, 0.30, 0.10, 0.10, _HS_PANT, hd, x, py, z);
  pBox(0.26, -0.22, -0.08, 0.09, 0.28, 0.09, _HS_PANT, hd, x, py, z);
  pBox(0.26, -0.22,  0.08, 0.09, 0.28, 0.09, _HS_PANT, hd, x, py, z);

  // Torso leaning very slightly forward in absorbed attention
  pBox(0.03, ty, 0, 0.15, 0.33, 0.22, _HS_TOP, hd, x, 0, z, 0, 0, -0.08);
  // Left arm resting quietly on lap
  pBox(0.08, ty - 0.04, -0.14, 0.065, 0.24, 0.065, _HS_SKIN, hd, x, 0, z, 0, 0, 0.55);
  // Right elbow braced forward, forearm upright, palm propping chin ("托腮")
  pBox(0.12, ty + 0.01,  0.12, 0.065, 0.17, 0.065, _HS_SKIN, hd, x, 0, z, 0, 0, 0.85);
  pBox(0.14, ty + 0.13,  0.07, 0.055, 0.17, 0.055, _HS_SKIN, hd, x, 0, z, 0, -0.25, -0.25);
  pBox(0.09, hy - 0.072, 0.045, 0.052, 0.042, 0.052, _HS_SKIN, hhd, x, 0, z);

  // Head tilted slightly on her hand + curly dark hair
  pBox(0.03, hy, 0, 0.16, 0.175, 0.16, _HS_SKIN, hhd, x, 0, z, 0, 0.08, 0.10);
  pBox(0.01,  hy + 0.085,  0.00, 0.185, 0.07, 0.19, _HS_HAIR, hhd, x, 0, z);
  pBox(0.00,  hy + 0.010, -0.09, 0.14,  0.16, 0.06, _HS_HAIR, hhd, x, 0, z, 0,  0.18, 0);
  pBox(0.00,  hy + 0.010,  0.09, 0.14,  0.16, 0.06, _HS_HAIR, hhd, x, 0, z, 0, -0.18, 0);
  pBox(-0.08, hy - 0.020,  0.00, 0.07,  0.22, 0.18, _HS_HAIR, hhd, x, 0, z);
};

// === ADDITION 3: Room "ask" (讲问之人 — West-Bank Meeting Hall, "问" Board & Quiet Pause, acts.js) ===
(function () {
  var C_FLR   = [0.36, 0.26, 0.18], C_WALL  = [0.76, 0.72, 0.62];
  var C_CEIL  = [0.72, 0.69, 0.62], C_TRIM  = [0.34, 0.23, 0.14];
  var C_WOOD  = [0.48, 0.33, 0.19], C_WD_DK = [0.28, 0.19, 0.12];
  var C_BOARD = [0.16, 0.21, 0.19], C_CHALK = [0.92, 0.90, 0.84];
  var C_BOOK  = [0.88, 0.85, 0.78], C_LAMP  = [0.22, 0.20, 0.18];
  var C_BULB  = [1.00, 0.91, 0.68], C_BAR   = [0.76, 0.72, 0.64];
  var C_GRASS = [0.26, 0.46, 0.20], C_ROAD  = [0.24, 0.25, 0.27];
  var C_TRUNK = [0.26, 0.19, 0.13], C_CROWN = [0.22, 0.48, 0.20];

  var MEMBERS = [
    { x: 4.85, z: 2.34, hd: -1.85, skin: [0.82, 0.68, 0.56], shirt: [0.28, 0.34, 0.40], pants: [0.16, 0.17, 0.19], hair: [0.16, 0.13, 0.10] },
    { x: 1.55, z: 3.44, hd: -1.32, skin: [0.78, 0.63, 0.51], shirt: [0.42, 0.34, 0.28], pants: [0.17, 0.17, 0.19], hair: [0.22, 0.18, 0.14] },
    { x: 2.55, z: 3.44, hd: -1.46, skin: [0.85, 0.71, 0.60], shirt: [0.24, 0.32, 0.28], pants: [0.15, 0.16, 0.18], hair: [0.10, 0.09, 0.08] },
    { x: 4.95, z: 3.44, hd: -1.88, skin: [0.76, 0.60, 0.48], shirt: [0.34, 0.26, 0.30], pants: [0.16, 0.16, 0.18], hair: [0.14, 0.11, 0.09] }
  ];

  // Pre-allocated options objects (opts.scene ready for LF.drawBody swap)
  var ASK_OPT  = { headYaw: 0, headPitch: 0, gest: 0, cuffTouch: 0, scene: null };
  var HURD_OPT = { headYaw: 0.16, scene: null };

  var AK = LF.askState = {
    paused: false,
    pT: 0,           // timer inside the quiet pause beat
    lampVal: 1.0,    // gently dims at 亥初 / close of the quiet beat
    dimmed: false,
    idlePaused: false
  };

  function resetAsk() {
    AK.paused = false; AK.pT = 0;
    AK.lampVal = 1.0; AK.dimmed = false;
    AK.idlePaused = false;
  }

  function isOpenAsk() {
    return E.clock >= 10.0 && E.clock < 22.0;
  }

  function isPeakAsk() {
    return E.m === 3 && E.clock >= 18.25 && E.clock <= 22.0;
  }

  function drawAskSouthLeaf(hx, hz, a, w, h, baseY) {
    var ca = Math.cos(a), sa = Math.sin(a);
    M.box(hx + 0.032 * ca, baseY + h * 0.5, hz + 0.032 * sa, 0.065, h, 0.045, C_TRIM, -a, 0, 0);
    M.box(hx + (w - 0.028) * ca, baseY + h * 0.5, hz + (w - 0.028) * sa, 0.055, h, 0.045, C_TRIM, -a, 0, 0);
    M.box(hx + (w * 0.5) * ca, baseY + h - 0.04, hz + (w * 0.5) * sa, w, 0.08, 0.045, C_TRIM, -a, 0, 0);
    M.box(hx + (w * 0.5) * ca, baseY + 0.10, hz + (w * 0.5) * sa, w, 0.20, 0.045, C_TRIM, -a, 0, 0);
    M.box(hx + (w * 0.5) * ca, baseY + 0.62, hz + (w * 0.5) * sa, w * 0.74, 0.035, 0.065, C_BAR, -a, 0, 0);
  }

  function drawAskOutside(target, rs) {
    var dx = target.x - 86.0, dz = target.z - 47.4;
    if (dx * dx + dz * dz > 1600) return;
    var y0 = gy(86.0, 47.4);
    var a = (rs.id === 'ask') ? rs.doorAng : 0;
    drawAskSouthLeaf(85.42, 47.46, a, 1.16, 1.34, y0 + 0.02);
    if (isOpenAsk()) {
      var g = 0.34 + 0.44 * (1 - E.dayl);
      G.pt(85.12, y0 + 1.10, 47.22, 0.55, 1.0, 0.88, 0.60, g);
      G.pt(86.00, y0 + 1.22, 47.24, 0.78, 1.0, 0.90, 0.64, g * 0.55);
    }
  }

  // Tall wood-framed multi-pane sash window (matches portrait_p02.jpg)
  function drawSashWin(cx, cz, alongX) {
    var w = 1.18, h = 2.15, cy = 1.88;
    if (alongX) {
      M.box(cx, 0.78, cz, w + 0.10, 0.07, 0.15, C_TRIM);
      M.box(cx, 2.98, cz, w + 0.10, 0.07, 0.15, C_TRIM);
      M.box(cx - w * 0.5, cy, cz, 0.07, h, 0.14, C_TRIM);
      M.box(cx + w * 0.5, cy, cz, 0.07, h, 0.14, C_TRIM);
      M.box(cx, cy, cz, 0.04, h, 0.06, C_TRIM);
      M.box(cx, 1.48, cz, w, 0.04, 0.06, C_TRIM);
      M.box(cx, 2.22, cz, w, 0.04, 0.06, C_TRIM);
    } else {
      M.box(cx, 0.78, cz, 0.15, 0.07, w + 0.10, C_TRIM);
      M.box(cx, 2.98, cz, 0.15, 0.07, w + 0.10, C_TRIM);
      M.box(cx, cy, cz - w * 0.5, 0.14, h, 0.07, C_TRIM);
      M.box(cx, cy, cz + w * 0.5, 0.14, h, 0.07, C_TRIM);
      M.box(cx, cy, cz, 0.06, h, 0.04, C_TRIM);
      M.box(cx, 1.48, cz, 0.06, 0.04, w, C_TRIM);
      M.box(cx, 2.22, cz, 0.06, 0.04, w, C_TRIM);
    }
  }

  // Minimalist voxel chalk strokes for "问" on the north chalkboard (no textures/canvas text)
  function drawWenGlyph(cx, cy, cz) {
    var t = 0.022, d = 0.012;
    // Outer gate "门" (dot, left post, top-right hook)
    M.box(cx - 0.13, cy + 0.18, cz, 0.045, 0.035, d, C_CHALK, 0, 0, -0.5);
    M.box(cx - 0.19, cy - 0.01, cz, t, 0.34, d, C_CHALK);
    M.box(cx + 0.03, cy + 0.16, cz, 0.32, t, d, C_CHALK);
    M.box(cx + 0.18, cy - 0.01, cz, t, 0.36, d, C_CHALK);
    // Inner "口"
    M.box(cx - 0.08, cy - 0.02, cz, t, 0.15, d, C_CHALK);
    M.box(cx + 0.08, cy - 0.02, cz, t, 0.15, d, C_CHALK);
    M.box(cx,        cy + 0.05, cz, 0.17, t, d, C_CHALK);
    M.box(cx,        cy - 0.09, cz, 0.17, t, d, C_CHALK);
  }

  function drawAskBackdrop() {
    var dl = E.dayl, sn = E.S || 0, lit = lerp(0.26, 1.0, dl);
    var autumn = E.m >= 6 && E.m <= 8, winter = E.m >= 9;
    C_GRASS[0] = lerp(0.26, 0.86, sn) * lit;
    C_GRASS[1] = lerp(0.48, 0.88, sn) * lit;
    C_GRASS[2] = lerp(0.20, 0.90, sn) * lit;
    C_ROAD[0]  = 0.24 * lit; C_ROAD[1] = 0.25 * lit; C_ROAD[2] = 0.27 * lit;
    C_CROWN[0] = (winter ? 0.34 : autumn ? 0.72 : 0.22) * lit;
    C_CROWN[1] = (winter ? 0.33 : autumn ? 0.44 : 0.50) * lit;
    C_CROWN[2] = (winter ? 0.32 : autumn ? 0.14 : 0.18) * lit;

    // West-bank lawn, campus street south (z 52), and leafy green trees right outside the tall sash windows
    M.box(3.8, -0.08, 9.5, 24.0, 0.12, 10.0, C_GRASS);
    M.box(12.5,-0.08, 2.7, 10.0, 0.12, 14.0, C_GRASS);
    M.box(-4.8,-0.08, 2.7, 9.0,  0.12, 12.0, C_GRASS);
    M.box(3.8, -0.04, 10.0, 24.0, 0.06, 2.2, C_ROAD);

    var sw = Math.sin(time * 1.1) * (0.04 + 0.10 * (E.wind || 0));
    var trees = [[10.0, 1.1], [10.4, 3.0], [9.8, 4.9], [-3.2, 1.5], [2.4, 8.6]];
    for (var i = 0; i < trees.length; i++) {
      var tx = trees[i][0], tz = trees[i][1];
      M.box(tx, 1.5, tz, 0.30, 3.4, 0.30, C_TRUNK);
      M.box(tx + sw * (i & 1 ? 1 : -1), 2.8, tz, 1.9, 1.8, 1.9, C_CROWN);
    }

    // June dusk fireflies rising outside the tall east windows ("是月亥初，萤光初起")
    if (E.m === 3 && (E.clock >= 18.0 || dl < 0.65)) {
      for (var fi = 0; fi < 10; fi++) {
        var fx = 8.4 + (fi % 3) * 0.95 + Math.sin(time * 0.9 + fi * 1.7) * 0.35;
        var fy = 1.05 + ((fi * 0.37) % 1.65) + Math.sin(time * 1.3 + fi) * 0.18;
        var fz = 0.8 + fi * 0.42 + Math.cos(time * 0.7 + fi) * 0.25;
        var fa = 0.35 + 0.55 * Math.max(0, Math.sin(time * 2.4 + fi * 2.1));
        G.pt(fx, fy, fz, 0.16, 0.86, 1.00, 0.42, fa);
      }
    }
  }

  function drawAskRoom(dt, rs) {
    drawAskBackdrop();

    // Smooth lamp fade when dimmed at 亥初
    var lTarget = AK.dimmed ? 0.18 : 1.0;
    AK.lampVal = lerp(AK.lampVal, lTarget, Math.min(1, dt * 2.2));
    if (LF.roomLights && LF.roomLights.fill) {
      LF.roomLights.fill.position.set(3.2, 2.3, 1.6);
      LF.roomLights.fill.color.setHex(0xffda98);
      LF.roomLights.fill.intensity = AK.lampVal * 1.35;
    }

    // Idle viewer quiet pause beat (~18s)
    if (rs.mode === 'walk' && !AK.idlePaused && rs.insideT > 18.0) {
      AK.idlePaused = true; AK.paused = true; AK.pT = 0;
      LF.roomHud('七日一登堂，只讲一字曰“问”。', 4.2);
    }
    if (AK.paused && rs.mode === 'walk') {
      AK.pT += dt;
      if (AK.pT > 4.6) { AK.paused = false; AK.pT = 0; }
    }

    // Floor, ceiling, timber beams
    M.box(3.8, -0.05, 2.7, 7.8, 0.10, 5.6, C_FLR);
    M.box(3.8,  3.85, 2.7, 7.8, 0.10, 5.6, C_CEIL);
    M.box(3.8,  3.62, 1.8, 7.5, 0.16, 0.18, C_TRIM);
    M.box(3.8,  3.62, 3.8, 7.5, 0.16, 0.18, C_TRIM);

    // North wall (behind lectern)
    M.box(3.8, 1.90, -0.06, 7.6, 3.80, 0.12, C_WALL);

    // East wall (x = 7.6): three tall wood-framed sash windows (z 1.25, 2.75, 4.25)
    M.box(7.66, 0.39, 2.70, 0.12, 0.78, 5.40, C_WALL);
    M.box(7.66, 3.39, 2.70, 0.12, 0.82, 5.40, C_WALL);
    M.box(7.66, 1.88, 0.33, 0.12, 2.20, 0.66, C_WALL);
    M.box(7.66, 1.88, 2.00, 0.12, 2.20, 0.32, C_WALL);
    M.box(7.66, 1.88, 3.50, 0.12, 2.20, 0.32, C_WALL);
    M.box(7.66, 1.88, 5.12, 0.12, 2.20, 0.56, C_WALL);
    drawSashWin(7.62, 1.25, false);
    drawSashWin(7.62, 2.75, false);
    drawSashWin(7.62, 4.25, false);

    // West wall (x = 0): one tall sash window at z 1.50 + plaster wall
    M.box(-0.06, 0.39, 2.70, 0.12, 0.78, 5.40, C_WALL);
    M.box(-0.06, 3.39, 2.70, 0.12, 0.82, 5.40, C_WALL);
    M.box(-0.06, 1.88, 0.45, 0.12, 2.20, 0.90, C_WALL);
    M.box(-0.06, 1.88, 3.75, 0.12, 2.20, 3.30, C_WALL);
    drawSashWin(-0.02, 1.50, false);

    // South wall (z = 5.4): one tall window (x 2.2) + south-east door (x 5.4-6.6)
    M.box(2.70, 0.39, 5.46, 5.40, 0.78, 0.12, C_WALL);
    M.box(0.80, 1.88, 5.46, 1.60, 2.20, 0.12, C_WALL);
    M.box(4.10, 1.88, 5.46, 2.60, 2.20, 0.12, C_WALL);
    M.box(7.10, 1.90, 5.46, 1.00, 3.80, 0.12, C_WALL);
    M.box(6.00, 2.58, 5.46, 1.20, 2.44, 0.12, C_WALL);
    M.box(3.80, 3.39, 5.46, 7.60, 0.82, 0.12, C_WALL);
    drawSashWin(2.20, 5.42, true);

    M.box(5.38, 0.67, 5.42, 0.06, 1.34, 0.14, C_TRIM);
    M.box(6.62, 0.67, 5.42, 0.06, 1.34, 0.14, C_TRIM);
    M.box(6.00, 1.36, 5.42, 1.30, 0.06, 0.14, C_TRIM);
    drawAskSouthLeaf(5.41, 5.42, rs.doorAng, 1.18, 1.32, 0.0);

    // Chalkboard behind the lectern with single voxel character "问"
    M.box(3.20, 1.68, 0.04, 1.48, 0.92, 0.04, C_BOARD);
    M.box(3.20, 2.15, 0.05, 1.54, 0.04, 0.06, C_TRIM);
    M.box(3.20, 1.21, 0.05, 1.54, 0.05, 0.08, C_TRIM);
    drawWenGlyph(3.20, 1.68, 0.07);

    // Wooden lectern (x 3.20, z 1.08) + open notebook
    M.box(3.20, 0.04, 1.08, 0.56, 0.08, 0.44, C_WD_DK);
    M.box(3.20, 0.40, 1.08, 0.44, 0.66, 0.34, C_WOOD);
    M.box(3.20, 0.74, 1.06, 0.62, 0.05, 0.44, C_TRIM, 0, -0.18, 0);
    M.box(3.20, 0.78, 1.05, 0.32, 0.02, 0.22, C_BOOK, 0, -0.18, 0);

    // Four wooden meeting pews (two rows with central aisle x 3.0-3.8)
    var pews = [[1.95, 2.35], [4.75, 2.35], [1.95, 3.45], [4.75, 3.45]];
    for (var pi = 0; pi < pews.length; pi++) {
      var px = pews[pi][0], pz = pews[pi][1];
      M.box(px, 0.34, pz,        1.85, 0.06, 0.38, C_WOOD);
      M.box(px, 0.56, pz + 0.17, 1.85, 0.42, 0.05, C_WOOD);
      M.box(px - 0.88, 0.30, pz + 0.02, 0.06, 0.60, 0.42, C_WD_DK);
      M.box(px + 0.88, 0.30, pz + 0.02, 0.06, 0.60, 0.42, C_WD_DK);
    }

    // Two warm pendant lamps (softly dimmed at 亥初)
    for (var li = 0; li < 2; li++) {
      var lx = 2.6 + li * 2.2;
      M.box(lx, 3.35, 2.40, 0.03, 0.90, 0.03, C_LAMP);
      M.box(lx, 2.86, 2.40, 0.28, 0.12, 0.28, C_LAMP);
      M.box(lx, 2.79, 2.40, 0.16, 0.04, 0.16, AK.lampVal > 0.3 ? C_BULB : C_LAMP);
      if (AK.lampVal > 0.05) G.pt(lx, 2.70, 2.40, 1.05, 1.0, 0.90, 0.68, 0.44 * AK.lampVal);
    }

    // Quiet listeners on the pews
    for (var mi = 0; mi < MEMBERS.length; mi++) {
      var m = MEMBERS[mi];
      LF.drawPerson('npc', m.x, 0.36, m.z, m.hd, 'sit', time, m);
    }

    // 越栏之女 (person 0) in front-left pew, chin in hand, gazing steadily at him
    HURD_OPT.scene = LF.roomScene;
    HURD_OPT.headYaw = 0.22;
    LF.drawPerson('hurdlerSeat', 2.45, 0.36, 2.34, -1.24, 'sit', time, HURD_OPT);

    // 讲问之人 (person 2) behind the lectern
    ASK_OPT.scene = LF.roomScene;
    if (AK.paused) {
      // Quiet pause: brief sleeve-roll, calm lowered hand, gentle gaze across the room
      ASK_OPT.cuffTouch = pulse(AK.pT, 0.10, 1.25, 0.30);
      ASK_OPT.gest = lerp(ASK_OPT.gest, 0.06, dt * 5.0);
      ASK_OPT.headYaw = Math.sin(AK.pT * 0.85) * 0.32;
      ASK_OPT.headPitch = 0.02;
    } else {
      ASK_OPT.cuffTouch = lerp(ASK_OPT.cuffTouch, 0, dt * 4.0);
      ASK_OPT.gest = 0.35 + 0.35 * Math.max(0, Math.sin(time * 1.15));
      ASK_OPT.headYaw = Math.sin(time * 0.38) * 0.24;
      ASK_OPT.headPitch = 0.0;
    }
    LF.drawPerson('ask', 3.20, 0.0, 0.72, Math.PI * 0.5, 'stand', time, ASK_OPT);
  }

  // Quiet tap beat: take a front-row seat as he pauses and looks calmly to the room for a question
  function stepAskListen(dt, rs) {
    var A = LF.act;
    AK.pT += dt;

    rs.camX = lerp(rs.camX, 3.88, dt * 4.5);
    rs.camY = lerp(rs.camY, 0.88, dt * 4.5);
    rs.camZ = lerp(rs.camZ, 2.32, dt * 4.5);
    LF.fp = [rs.camX, rs.camY, rs.camZ, 3.20, 0.96, 0.68];
    LF.fpFov = lerp(LF.fpFov || 0, -14, dt * 2.5);

    if (AK.pT > 2.6 && !AK.dimmed && (E.m === 3 || E.clock >= 20.5)) {
      AK.dimmed = true;
      LF.roomHud('萤光初起，河西已有一窗先敛其光。', 4.2);
    }

    A.hint = '点一下：起身';
    if ((AK.pT > 1.2 && TAP) || AK.pT > 6.8) {
      rs.mode = 'walk';
      AK.paused = false;
      LF.fpFov = 0;
      rs.tx = 3.75; rs.ty = 0.96; rs.tz = 4.20;
      rs.yaw = 3.02; rs.pitch = 0.02;
    }
  }

  LF.registerRoom({
    id: 'ask',
    personKey: 'ask',
    pillLabel: '入堂',
    closedLabel: '堂已闭',
    closedText: '堂已闭（十时至亥初开）',
    door: { x: 86.0, z: 47.4, face: 'S', scooterDist: 3.4, overviewX: 86.0, overviewZ: 46.0, overviewDist: 12.0, glideLen: 1.9, returnDist: 2.0 },
    isOpen: isOpenAsk,
    isPeak: isPeakAsk,
    entryCam: { x: 3.75, y: 0.96, z: 4.20, startX: 5.95, startZ: 4.95, yaw: 3.02, pitch: 0.02 },
    exitDoor: { x: 6.00, y: 0.72, z: 5.40, dist: 2.8 },
    bounds: { x0: 1.10, x1: 6.80, z0: 1.45, z1: 4.85 },
    spots: [
      { x: 3.75, y: 0.96, z: 4.20, yaw:  3.02 }, // 0: Resting aisle view (lectern, 问, 越栏之女, tall windows)
      { x: 3.55, y: 0.94, z: 1.90, yaw:  3.08 }, // 1: Close to lectern & "问" chalkboard
      { x: 5.65, y: 0.96, z: 2.85, yaw:  1.72 }, // 2: Beside tall east windows & fireflies
      { x: 4.65, y: 0.96, z: 4.55, yaw: -0.25 }  // 3: Facing south exit door
    ],
    hint: '拖：环顾 · 点地：移步 · 点讲席：静听一问',
    doorSfx: 'studio_door',
    applyEnv: function (lights, bgCol) {
      var dl = E.dayl, oc = E.oc || 0, lv = AK.lampVal;
      bgCol.setRGB(lerp(0.08, 0.50, dl) * (1 - 0.14 * oc),
                   lerp(0.12, 0.68, dl) * (1 - 0.12 * oc),
                   lerp(0.24, 0.88, dl) * (1 - 0.10 * oc));
      // Warm late-afternoon / June twilight daylight through the tall east windows
      lights.hemi.intensity = lerp(0.32, 0.74, dl) * lerp(0.55, 1.0, lv);
      lights.hemi.color.setRGB(lerp(0.68, 0.94, dl), lerp(0.72, 0.94, dl), lerp(0.84, 0.88, dl));
      lights.key.intensity = lerp(0.42, 0.98, dl) * lerp(0.50, 1.0, lv);
      lights.key.color.setRGB(1.0, lerp(0.84, 0.94, dl), lerp(0.66, 0.80, dl));
      lights.key.position.set(10.5, 6.2, 3.2);
      lights.key.target.position.set(3.2, 1.0, 1.6);
    },
    onEnter: resetAsk,
    drawOutside: drawAskOutside,
    ambientHud: function (rs) {
      return (rs.insideT < 5.0 && isPeakAsk() && rs.mode === 'walk') ? '七日一登堂，只讲一字曰“问”。' : '';
    },
    drawRoom: drawAskRoom,
    onTap: function (nx, ny, rs) {
      if (!LF.camera) return false;
      var hit = false;
      _rProjV.set(3.20, 0.92, 0.85).project(LF.camera);
      if (_rProjV.z < 1 && Math.hypot(_rProjV.x - nx, _rProjV.y - ny) < 0.30) hit = true;
      _rProjV.set(3.20, 1.68, 0.08).project(LF.camera);
      if (_rProjV.z < 1 && Math.hypot(_rProjV.x - nx, _rProjV.y - ny) < 0.24) hit = true;
      if (hit) {
        rs.mode = 'listen';
        AK.paused = true; AK.pT = 0; AK.dimmed = false;
        LF.roomHud('遇大事，先挽其袖；微言义长。', 4.0);
        return true;
      }
      return false;
    },
    stepMode: stepAskListen
  });
})();

// (Gemini Neon, speakers round 2, chat 00aab960c7a7aa2e) the bar on Main Street: a live band of five plays the two songs of the setlist
(function () {
  // =========================================================================
  // Part 2a: Bar room ('bar') registration & outside facade
  // =========================================================================

  var BAR = { t: 0, lastKey: '' };

  function isOpenBar() {
    return E.clock >= 19 || E.clock < 2.5;
  }

  function isPeakBar() {
    return E.clock >= 20.5 || E.clock < 1.5;
  }

  function resetBar() {
    BAR.t = 0;
    BAR.lastKey = '';
  }

  function getBarHudLine() {
    var st = (LF.speakers && typeof LF.speakers.barState === 'function')
      ? LF.speakers.barState() : null;
    if (!st || st.type === 'pause' || !st.playing) {
      return '弦暂歇，杯声微闻';
    }
    if (st.key === 'jianglie') {
      return '丝弦骤雨，金石相击';
    }
    return '酒肆夜乐 · 《大风》起于丝竹，满座和之';
  }

  LF.registerRoom({
    id: 'bar',
    pillLabel: '入肆',
    closedLabel: '肆已闭',
    closedText: '酒肆未开（戌时至丑时半开）',
    door: {
      x: 127.0, z: 92.0, face: 'N',
      scooterDist: 3.4,
      overviewX: 127.0, overviewZ: 91.0, overviewDist: 12.0,
      glideLen: 1.9, returnDist: 2.0
    },
    isOpen: isOpenBar,
    isPeak: isPeakBar,
    // Room is 4.8 (x: 0..4.8) x 5.2 (z: 0..5.2); north door at z = 0, stage at south (z ~ 4.4)
    entryCam: { x: 2.40, y: 0.96, z: 1.25, startX: 2.40, startZ: 0.45, yaw: 0.0, pitch: -0.02 },
    exitDoor: { x: 2.40, y: 0.72, z: 0.05, dist: 2.6 },
    bounds: { x0: 1.25, x1: 3.55, z0: 0.75, z1: 3.45 },
    spots: [
      { x: 2.40, y: 0.96, z: 1.25, yaw:  0.00 }, // 0: Entry view looking south toward stage
      { x: 2.40, y: 0.96, z: 2.95, yaw:  0.00 }, // 1: Front of stage (5-piece band)
      { x: 1.45, y: 0.96, z: 2.20, yaw: -1.42 }, // 2: Beside west bar counter
      { x: 2.40, y: 0.96, z: 1.10, yaw:  3.14 }  // 3: Facing north exit door & street windows
    ],
    hint: '拖：环顾 · 点地：移步 · 点乐台/吧台/北窗：细听',
    doorSfx: 'studio_door',
    applyEnv: function (lights, bgCol) {
      var e = (LF.speakers && typeof LF.speakers.barEnergy === 'function')
        ? LF.speakers.barEnergy() : { low: 0, mid: 0, high: 0 };
      var pulse = 0.08 * e.low + 0.05 * e.high;
      bgCol.setRGB(0.06, 0.04, 0.05);
      // Warm amber tavern ambient + stage key light pulsing subtly with band energy
      lights.hemi.intensity = 0.42 + pulse * 0.4;
      lights.hemi.color.setRGB(0.96, 0.68, 0.42);
      lights.key.intensity = 0.68 + pulse;
      lights.key.color.setRGB(1.0, 0.74, 0.44);
      lights.key.position.set(2.4, 3.6, 3.2);
      lights.key.target.position.set(2.4, 0.9, 4.5);
    },
    onEnter: resetBar,
    drawOutside: drawBarOutside,
    ambientHud: function (rs) {
      if (rs.mode !== 'walk') return '';
      var st = (LF.speakers && typeof LF.speakers.barState === 'function')
        ? LF.speakers.barState() : null;
      var k = st ? (st.playing ? st.key : 'pause') : 'pause';
      if (BAR.lastKey && BAR.lastKey !== k) {
        BAR.lastKey = k;
        LF.roomHud(getBarHudLine(), 4.5);
      } else if (!BAR.lastKey) {
        BAR.lastKey = k;
      }
      return (rs.insideT < 5.5) ? getBarHudLine() : '';
    },
    drawRoom: drawBarRoom,
    onTap: function (nx, ny, rs) {
      if (!LF.camera) return false;
      // 1. Stage / live band (south wall)
      _rProjV.set(2.40, 0.95, 4.35).project(LF.camera);
      if (_rProjV.z < 1 && Math.hypot(_rProjV.x - nx, _rProjV.y - ny) < 0.34) {
        LF.roomHud('市井乐人，不知姓名；鼓声既起，满堂皆应', 4.5);
        return true;
      }
      // 2. Bar counter (west wall)
      _rProjV.set(0.70, 0.92, 2.25).project(LF.camera);
      if (_rProjV.z < 1 && Math.hypot(_rProjV.x - nx, _rProjV.y - ny) < 0.28) {
        LF.roomHud('灯影浮杯，街外寒风隔窗而过', 4.5);
        return true;
      }
      // 3. North street windows (left & right of north door)
      var winXs = [0.95, 3.85];
      for (var i = 0; i < winXs.length; i++) {
        _rProjV.set(winXs[i], 1.15, 0.08).project(LF.camera);
        if (_rProjV.z < 1 && Math.hypot(_rProjV.x - nx, _rProjV.y - ny) < 0.24) {
          LF.roomHud('窗外长街渐静，唯余灯火数点', 4.5);
          return true;
        }
      }
      return false;
    }
  });

  function drawBarOutside(target, rs) {
    var dx = target.x - 127.0, dz = target.z - 92.0;
    if (dx * dx + dz * dz > 1600) return;
    var y0 = gy(127.0, 92.0);
    var open = isOpenBar();
    var a = (rs.id === 'bar') ? rs.doorAng : 0;

    // North door leaf (hinged at west jamb x = 126.46, swinging inward/outward)
    var dw = 1.08, dh = 1.42;
    var cx = 126.46 + Math.cos(a) * (dw * 0.5);
    var cz = 91.96 - Math.sin(a) * (dw * 0.5);
    M.box(cx, y0 + dh * 0.5 + 0.02, cz, dw, dh, 0.08, [0.22, 0.13, 0.09], a);
    // Brass door handle
    var hx = 126.46 + Math.cos(a) * (dw - 0.16);
    var hz = 91.96 - Math.sin(a) * (dw - 0.16) - 0.05;
    M.box(hx, y0 + 0.72, hz, 0.05, 0.14, 0.04, [0.82, 0.66, 0.30], a);

    // Small hanging sign board on north facade (east of door, projecting over sidewalk)
    var sx = 128.15, sy = y0 + 1.88, sz = 91.72;
    M.box(sx, sy + 0.18, 91.86, 0.05, 0.05, 0.36, [0.16, 0.14, 0.13]); // iron bracket
    M.box(sx, sy - 0.02, sz, 0.06, 0.34, 0.42, [0.24, 0.15, 0.10]);    // wooden sign board
    M.box(sx, sy - 0.02, sz, 0.07, 0.24, 0.32, open ? [0.78, 0.50, 0.22] : [0.34, 0.24, 0.16]);

    // Warm window glow & doorway spill when open
    if (open) {
      var g = 0.45 + 0.45 * (1 - E.dayl);
      // Flanking north windows
      M.box(125.75, y0 + 1.08, 91.96, 0.86, 0.76, 0.05, [0.95, 0.62, 0.26]);
      M.box(128.25, y0 + 1.08, 91.96, 0.86, 0.76, 0.05, [0.95, 0.62, 0.26]);
      G.pt(125.75, y0 + 1.10, 91.78, 0.72, 1.0, 0.68, 0.30, g);
      G.pt(128.25, y0 + 1.10, 91.78, 0.72, 1.0, 0.68, 0.30, g);
      // Warm lantern dot by hanging sign
      G.pt(sx, sy + 0.10, sz - 0.18, 0.38, 1.0, 0.76, 0.38, g * 0.75);
    }
  }

  // =========================================================================
  // Part 2b: drawBarRoom (shell, counter, tables, stage, 5-piece band, patrons)
  // =========================================================================

  function drawSeatedFigure(x, y, z, col, facing, bob, armL, armR) {
    // Stool / chair seat at y + 0.36
    M.box(x, y + 0.18, z, 0.24, 0.36, 0.24, [0.22, 0.14, 0.09]);
    var fx = Math.sin(facing), fz = Math.cos(facing);
    var rx = Math.cos(facing), rz = -Math.sin(facing);
    // Bent thighs & shins
    M.box(x + fx * 0.11, y + 0.36, z + fz * 0.11, 0.24, 0.09, 0.26, [0.14, 0.14, 0.17], facing);
    M.box(x + fx * 0.21, y + 0.18, z + fz * 0.21, 0.22, 0.34, 0.09, [0.13, 0.13, 0.16], facing);
    // Torso & head
    var ty = y + 0.62 + bob;
    M.box(x, ty, z, 0.28, 0.42, 0.18, col, facing);
    M.box(x, ty + 0.31, z, 0.18, 0.19, 0.18, [0.88, 0.72, 0.58], facing);
    // Arms (armL / armR pitch offsets for bowing/plucking/drumming)
    M.box(x - rx * 0.17 + fx * 0.10, ty + 0.04 + armL * 0.08, z - rz * 0.17 + fz * 0.10,
      0.08, 0.24, 0.08, col, facing, 0.65 + armL);
    M.box(x + rx * 0.17 + fx * 0.10, ty + 0.04 + armR * 0.08, z + rz * 0.17 + fz * 0.10,
      0.08, 0.24, 0.08, col, facing, 0.65 + armR);
  }

  function drawBarRoom(dt, rs) {   // (integration) rooms call drawRoom(dt, rs)
    var W = 4.8, D = 5.2, H = 2.85;
    var t = (rs && rs.insideT) ? rs.insideT : 0;
    var st = (LF.speakers && typeof LF.speakers.barState === 'function')
      ? LF.speakers.barState() : null;
    var playing = !!(st && st.type === 'song');   // (integration) the band plays by the setlist clock even with the sound off
    var en = (LF.speakers && typeof LF.speakers.barEnergy === 'function')
      ? LF.speakers.barEnergy() : { low: 0, mid: 0, high: 0 };
    var low = playing ? en.low : 0;
    var mid = playing ? en.mid : 0;
    var high = playing ? en.high : 0;
    if (playing && !(st && st.playing)) {   // silent: a steady made-up pulse instead of the analyser
      var tt = (LF.api && LF.api.time) || t;
      low = 0.42 + 0.38 * Math.max(0, Math.sin(tt * 9.4)); mid = 0.4 + 0.25 * Math.sin(tt * 6.1 + 1); high = 0.3 + 0.3 * Math.max(0, Math.sin(tt * 12.6 + 2));
    }

    // --- 1. Floor, ceiling & walls ---
    M.box(W * 0.5, -0.04, D * 0.5, W, 0.08, D, [0.20, 0.13, 0.09]);           // dark timber floor
    M.box(W * 0.5, H + 0.04, D * 0.5, W, 0.08, D, [0.12, 0.09, 0.08]);        // ceiling
    M.box(W * 0.5, H * 0.5, D + 0.04, W, H, 0.08, [0.22, 0.13, 0.10]);        // south wall (behind stage)
    M.box(-0.04, H * 0.5, D * 0.5, 0.08, H, D, [0.24, 0.15, 0.11]);           // west wall (bar)
    M.box(W + 0.04, H * 0.5, D * 0.5, 0.08, H, D, [0.24, 0.15, 0.11]);        // east wall (tables)

    // North wall with center exit door (x=2.40) and flanking street windows (x=0.95, 3.85)
    M.box(W * 0.5, H * 0.5, -0.04, W, H, 0.08, [0.20, 0.13, 0.10]);
    M.box(2.40, 0.72, 0.02, 1.06, 1.44, 0.06, [0.17, 0.10, 0.07]);            // north door leaf
    M.box(2.82, 0.72, 0.06, 0.05, 0.12, 0.04, [0.80, 0.64, 0.28]);            // door handle
    var winXs = [0.95, 3.85];
    for (var wi = 0; wi < winXs.length; wi++) {
      var wx = winXs[wi];
      M.box(wx, 1.15, 0.02, 0.92, 0.78, 0.05, [0.07, 0.08, 0.14]);            // night street pane
      M.box(wx, 0.74, 0.05, 0.98, 0.06, 0.10, [0.18, 0.11, 0.08]);            // sill
      G.pt(wx, 1.18, 0.12, 0.35, 0.95, 0.70, 0.36, 0.30);                     // streetlamp hint
    }

    // Ceiling beams & warm pendant lamps
    for (var bz = 1.1; bz <= 4.1; bz += 1.5) {
      M.box(W * 0.5, H - 0.10, bz, W - 0.1, 0.14, 0.14, [0.15, 0.09, 0.06]);
    }
    var lamps = [[0.75, 2.20], [3.95, 1.55], [3.95, 2.95], [2.40, 4.10]];
    for (var li = 0; li < lamps.length; li++) {
      var lx = lamps[li][0], lz = lamps[li][1];
      M.box(lx, H - 0.28, lz, 0.03, 0.45, 0.03, [0.12, 0.10, 0.10]);
      M.box(lx, H - 0.52, lz, 0.24, 0.10, 0.24, [0.36, 0.20, 0.10]);
      G.pt(lx, H - 0.58, lz, 0.58, 1.0, 0.72, 0.34, 0.62 + (li === 3 ? low * 0.25 : 0));
    }

    // --- 2. West bar counter, back shelves & bartender ---
    M.box(0.82, 0.48, 2.20, 0.48, 0.96, 2.35, [0.28, 0.16, 0.10]);            // counter body
    M.box(0.84, 0.98, 2.20, 0.58, 0.06, 2.42, [0.40, 0.24, 0.14]);            // counter top
    M.box(0.14, 1.25, 2.20, 0.22, 0.05, 2.10, [0.26, 0.15, 0.09]);            // lower bottle shelf
    M.box(0.14, 1.65, 2.20, 0.22, 0.05, 2.10, [0.26, 0.15, 0.09]);            // upper bottle shelf
    var bCols = [[0.20, 0.48, 0.24], [0.68, 0.36, 0.12], [0.55, 0.16, 0.14], [0.78, 0.62, 0.22]];
    for (var bi = 0; bi < 8; bi++) {
      var bzz = 1.32 + bi * 0.25;
      M.box(0.16, 1.38, bzz, 0.07, 0.22, 0.07, bCols[bi % 4]);
      M.box(0.16, 1.78, bzz + 0.06, 0.07, 0.20, 0.07, bCols[(bi + 2) % 4]);
    }
    // Bartender behind counter (facing east)
    person(0.42, 2.15, [0.82, 0.78, 0.72], 0.96, 0.0, Math.PI * 0.5);
    // Two patrons on bar stools
    drawSeatedFigure(1.24, 0.0, 1.55, [0.28, 0.34, 0.44], -Math.PI * 0.5, low * 0.02, 0, 0);
    drawSeatedFigure(1.24, 0.0, 2.65, [0.46, 0.26, 0.24], -Math.PI * 0.5, mid * 0.02, 0, 0);
    // Glasses on counter
    M.box(0.96, 1.06, 1.55, 0.06, 0.10, 0.06, [0.85, 0.68, 0.30]);
    M.box(0.96, 1.06, 2.65, 0.06, 0.10, 0.06, [0.85, 0.68, 0.30]);

    // --- 3. East small tables & patrons ---
    var tblZ = [1.55, 2.95];
    for (var ti = 0; ti < tblZ.length; ti++) {
      var tz = tblZ[ti];
      M.box(4.02, 0.35, tz, 0.10, 0.70, 0.10, [0.18, 0.11, 0.07]);
      M.box(4.02, 0.72, tz, 0.68, 0.06, 0.68, [0.34, 0.20, 0.12]);
      // Candle / cup on table
      M.box(4.02, 0.79, tz, 0.06, 0.09, 0.06, [0.92, 0.80, 0.46]);
      G.pt(4.02, 0.88, tz, 0.26, 1.0, 0.74, 0.34, 0.45);
      // Patrons seated facing each other / stage
      drawSeatedFigure(3.60, 0.0, tz, ti === 0 ? [0.32, 0.40, 0.32] : [0.42, 0.30, 0.38],
        Math.PI * 0.35, low * 0.025, 0, 0);
      drawSeatedFigure(4.42, 0.0, tz + 0.05, ti === 0 ? [0.50, 0.36, 0.24] : [0.26, 0.34, 0.46],
        -Math.PI * 0.65, mid * 0.02, 0, 0);
    }

    // --- 4. South low stage & PA stacks ---
    var sy = 0.24;
    M.box(W * 0.5, sy * 0.5, 4.42, W - 0.16, sy, 1.48, [0.26, 0.16, 0.10]);   // stage deck
    M.box(W * 0.5, sy + 0.02, 3.70, W - 0.16, 0.04, 0.08, [0.42, 0.26, 0.15]);// front lip
    // Left & right PA stacks
    var paXs = [0.48, 4.32];
    for (var pi = 0; pi < paXs.length; pi++) {
      var px = paXs[pi];
      M.box(px, sy + 0.42, 3.92, 0.46, 0.84, 0.38, [0.11, 0.11, 0.12]);       // lower cab
      M.box(px, sy + 1.06, 3.92, 0.40, 0.42, 0.34, [0.14, 0.14, 0.16]);       // top horn
      M.box(px, sy + 0.42, 3.72, 0.30, 0.30, 0.03, [0.18 + low * 0.12, 0.18, 0.20]);
    }
    // Stage warm footlights
    G.pt(1.55, sy + 0.22, 3.74, 0.48, 1.0, 0.58, 0.26, 0.42 + low * 0.35);
    G.pt(3.25, sy + 0.22, 3.74, 0.48, 0.96, 0.68, 0.32, 0.42 + high * 0.35);

    // --- 5. Five-piece band (all facing north: heading = Math.PI) ---
    // 5a. Drums (center-back, seated; kick on low, cymbals on high)
    var drX = 2.40, drZ = 4.78;
    var kickBump = low * 0.05;
    var hitL = playing ? Math.sin(t * 14) * (0.20 + mid * 0.45) : 0;
    var hitR = playing ? Math.cos(t * 17) * (0.20 + high * 0.55) : 0;
    drawSeatedFigure(drX, sy, drZ, [0.22, 0.20, 0.24], Math.PI, kickBump, hitL, hitR);
    // Kick drum, snare & cymbals in front of drummer
    M.box(drX, sy + 0.28, drZ - 0.34 - kickBump * 0.4, 0.42, 0.42, 0.30, [0.64, 0.18, 0.14]);
    M.box(drX - 0.24, sy + 0.44, drZ - 0.26, 0.22, 0.10, 0.22, [0.78, 0.76, 0.72]);
    M.box(drX + 0.30, sy + 0.72 + high * 0.04, drZ - 0.30, 0.30, 0.02, 0.30, [0.88, 0.74, 0.32], 0, high * 0.22);
    M.box(drX - 0.34, sy + 0.66 + high * 0.03, drZ - 0.22, 0.24, 0.02, 0.24, [0.86, 0.72, 0.30], 0, -high * 0.18);

    // 5b. Bass (west-back, standing; bobs with low)
    var bsX = 1.32, bsZ = 4.62;
    var bsBob = playing ? (Math.sin(t * 7.5) * 0.02 + low * 0.06) : 0;
    person(bsX, bsZ, [0.20, 0.26, 0.36], 0.96, sy + bsBob, Math.PI + Math.sin(t * 2.4) * low * 0.15);
    M.box(bsX + 0.08, sy + 0.66 + bsBob, bsZ - 0.16, 0.10, 0.22, 0.78, [0.48, 0.16, 0.12], 0.55, 0.12);

    // 5c. Guitar (east-back, standing; strums with mid)
    var gtX = 3.48, gtZ = 4.62;
    var gtBob = playing ? (Math.sin(t * 9.0) * 0.02 + mid * 0.05) : 0;
    person(gtX, gtZ, [0.46, 0.24, 0.20], 0.95, sy + gtBob, Math.PI - Math.sin(t * 3.1) * mid * 0.18);
    M.box(gtX - 0.08, sy + 0.66 + gtBob, gtZ - 0.16, 0.10, 0.22, 0.70, [0.74, 0.48, 0.18], -0.52, -0.10 + mid * 0.18);

    // 5d. Erhu (二胡, front-west, seated; bow arm sweeps on mid)
    var ehX = 1.65, ehZ = 4.12;
    var bowSweep = playing ? Math.sin(t * 8.5) * (0.14 + mid * 0.52) : 0;
    drawSeatedFigure(ehX, sy, ehZ, [0.34, 0.24, 0.38], Math.PI, mid * 0.025, 0.05, bowSweep);
    // Vertical erhu neck, resonator box on knee, and horizontal bow
    M.box(ehX - 0.08, sy + 0.68, ehZ - 0.18, 0.04, 0.64, 0.04, [0.24, 0.12, 0.08]);
    M.box(ehX - 0.08, sy + 0.42, ehZ - 0.18, 0.11, 0.12, 0.13, [0.48, 0.30, 0.16]);
    M.box(ehX + 0.06 + bowSweep * 0.16, sy + 0.48, ehZ - 0.21, 0.46, 0.02, 0.02, [0.82, 0.72, 0.52]);

    // 5e. Guzheng (古筝, front-east, seated; long zither on stand, hands pluck on high)
    var gzX = 3.15, gzZ = 4.15;
    var pluckL = playing ? Math.sin(t * 15) * (0.10 + high * 0.42) : 0;
    var pluckR = playing ? Math.cos(t * 19) * (0.12 + high * 0.48) : 0;
    drawSeatedFigure(gzX, sy, gzZ, [0.24, 0.40, 0.34], Math.PI, high * 0.02, pluckL, pluckR);
    // Zither stand & long body running east-west in front of player
    M.box(gzX - 0.34, sy + 0.28, gzZ - 0.30, 0.06, 0.56, 0.22, [0.20, 0.12, 0.08]);
    M.box(gzX + 0.34, sy + 0.28, gzZ - 0.30, 0.06, 0.56, 0.22, [0.20, 0.12, 0.08]);
    M.box(gzX, sy + 0.58, gzZ - 0.30, 0.96, 0.08, 0.24, [0.58, 0.34, 0.16]);
    M.box(gzX, sy + 0.63, gzZ - 0.30, 0.86, 0.02, 0.18, [0.84, 0.74, 0.50]);  // strings & bridges
  }
})();

// (round 8) February offers 滑雪 beside 滑橇: LF.act.kind 'ski' runs ski() instead of the month's game
// (round 8) second games by kind; a month's picker shows a chip only once its game is listed here
LF.actKinds = { ski };
LF.runAct = function () { A = LF.act; st = A.st; GS = LF.g; TAP = GS.tap; REL = GS.rel; A.idle = GS.down ? 0 : (A.idle || 0) + A.dt; LF.dark = 0; LF.mushGrow = 1; LF.fpRoll = 0; LF.fpFov = 0; if (A.gym) { LF.rider = null; LF.gymAct(); return; } if (A.room) { LF.rider = null; LF.roomAct(); return; } if (A.ride) ride(); else { LF.rider = null; ((A.kind && LF.actKinds[A.kind]) || ACTS[A.m])(); } if (LF.fp && LF.api) { LF.api.cam.tx = LF.fp[0]; LF.api.cam.tz = LF.fp[2]; } };

// ======== (round 8) second games, one per month that has one; each registers itself in LF.actKinds ========
// ---------- 四月 赛车: Purdue Grand Prix three-lap sprint on the small oval
// zero-allocation scratch points for kartRace
const _kMe = [0, 0, 0], _kAh = [0, 0, 0], _kPt = [0, 0, 0], _kPt2 = [0, 0, 0];

function kartRace() {   // (2 Dec, Gemini Neon) a race: grid start, eight rivals that race and bump, drafting, a track you can leave, a finishing place
  const kt = LF.kart || { x0: 51, x1: 57, z: 53, y: 24 };
  const y = kt.y, t = A.t, dt = A.dt;
  const Lk = Math.max(1, kt.x1 - kt.x0);
  const TR = 2.65, arcTurn = Math.PI * TR;
  const per = 2 * Lk + 2 * arcTurn;
  const LAPS = 3;
  const ROAD_IN = -0.95, ROAD_OUT = 0.85, OFF_MIN = -2.0, OFF_MAX = 1.3;

  // distance s along the oval and lateral offset off → out = [x, z, heading]
  const loopPt = (sMod, off, out) => {
    let s = ((sMod % per) + per) % per;
    if (s < Lk) { out[0] = kt.x0 + s; out[1] = kt.z + TR + off; out[2] = 0; return out; }
    s -= Lk;
    if (s < arcTurn) { const an = s / TR, r = TR + off; out[0] = kt.x1 + Math.sin(an) * r; out[1] = kt.z + Math.cos(an) * r; out[2] = -an; return out; }
    s -= arcTurn;
    if (s < Lk) { out[0] = kt.x1 - s; out[1] = kt.z - TR - off; out[2] = Math.PI; return out; }
    s -= Lk;
    const an = s / TR, r = TR + off;
    out[0] = kt.x0 - Math.sin(an) * r; out[1] = kt.z - Math.cos(an) * r; out[2] = Math.PI - an; return out;
  };

  // --- 1. Grid start & race init
  if (first('i')) {
    A.hint = '左右拖：转向 · 点一下：加速'; A.look = false; A.clock = 14;
    A.ezk = LF.gameKit ? LF.gameKit.ease('kart') : 1;
    A.cd = 1.8; A.cdBeat = 4; A.go = false;
    A.sPos = 0.0; A.dist = 0.0; A.off = 0.0; A.vOff = 0; A.spd = 0;
    A.lap = 1; A.place = 6; A.prevPlace = 6; A.finPlace = 6;
    A.steer = 0; A.boost = 0; A.boostCD = 0; A.draft = 0;
    A.kerbT = 0; A.passCue = 0; A.passes = 0; A.bumps = 0;
    A.hud = '发车 · 三';
    // eight rivals on a staggered two-by-two grid: five ahead (P1..P5), three behind (P7..P9)
    const gridS = [4.7, 3.8, 2.9, 2.0, 1.1, -0.9, -1.8, -2.7];
    const gridO = [-0.46, 0.36, -0.42, 0.38, -0.36, 0.34, -0.44, 0.36];
    const baseS = [6.08, 5.96, 5.86, 5.76, 5.66, 5.56, 5.44, 5.34];   // (2 Dec, tuning) faster leaders, so an idle player falls back
    const easeMul = A.ezk > 1 ? 0.985 : 1.0;
    A.riv = [];
    for (let k = 0; k < 8; k++) A.riv.push({ s: gridS[k], off: gridO[k], tOff: gridO[k], vOff: 0, spd: 0, base: baseS[k] * easeMul, col: SHIRT[k % 8], laneT: 0.7 + k * 0.25, bumpCD: 0, x: 0, z: 0, hd: 0 });
    end(34);
  }

  const ezk = A.ezk || 1;
  const sx = GS.down ? cl(GS.dx * 3.8, -1, 1) : 0;
  A.boostCD = Math.max(0, A.boostCD - dt);
  if (A.go && A.s === 0 && TAP && A.boostCD <= 0) { A.boost = 1.0; A.boostCD = 1.8; sfx('whoosh', .45); }
  A.boost = Math.max(0, A.boost - dt * 1.4);
  A.passCue = Math.max(0, A.passCue - dt);

  let offTrack = false, onKerb = false;

  // --- 2. Countdown & racing physics
  if (A.s === 0 && !A.go) {
    A.cd -= dt;
    const beat = Math.ceil(A.cd / 0.6);
    if (beat < A.cdBeat && beat > 0) { A.cdBeat = beat; sfx('tick', .65); A.hud = '发车 · ' + (beat === 3 ? '三' : beat === 2 ? '二' : '一'); }
    A.steer += ((GS.down ? sx * 0.42 : 0) - A.steer) * Math.min(1, dt * 8);
    if (A.cd <= 0) {
      A.go = true; A.spd = 2.6;
      for (let k = 0; k < 8; k++) A.riv[k].spd = 2.4 + (k % 3) * 0.12;
      sfx('whistle', .7);
      A.hud = '第1/3圈 第6/9名';
    }
  } else if (A.s === 0) {
    // the player's steering and lateral bounds
    const targetVOff = GS.down ? sx * 2.6 : 0;
    A.vOff += (targetVOff - A.vOff) * Math.min(1, dt * 7.5);
    A.off = cl(A.off + A.vOff * dt, OFF_MIN, OFF_MAX);
    A.steer += ((GS.down ? sx * 0.48 : 0) - A.steer) * Math.min(1, dt * 10);

    offTrack = A.off < ROAD_IN || A.off > ROAD_OUT;
    onKerb = Math.abs(A.off - (-0.98)) < 0.16 || Math.abs(A.off - 0.88) < 0.16;
    if (onKerb && A.spd > 2.2) { A.kerbT += dt; if (A.kerbT >= 0.09) { A.kerbT = 0; sfx('tick', .32); } }
    else A.kerbT = 0;

    // a tow behind any rival 0.68..1.85 ahead in the same line
    let drafting = false;
    if (!offTrack) {
      for (let k = 0; k < 8; k++) { const r = A.riv[k], gap = r.s - A.dist; if (gap > 0.68 && gap < 1.85 && Math.abs(r.off - A.off) < 0.52) { drafting = true; break; } }
    }
    A.draft = drafting ? Math.min(1, A.draft + dt * 1.8) : Math.max(0, A.draft - dt * 0.85);

    const towBonus = 1 + (ezk > 1 ? 0.22 : 0.18) * A.draft;   // (tuning) the player's own pace is below the field's; the tow is what wins
    const surfMul = offTrack ? 0.62 : 1.0;
    const targetSpd = (5.48 * towBonus + A.boost * 1.15) * surfMul;
    A.spd += (targetSpd - A.spd) * Math.min(1, dt * (offTrack ? 5.5 : 3.2));

    // arc length: the inside line is shorter in the turns
    const sModP = ((A.sPos % per) + per) % per;
    const inTurn = (sModP >= Lk && sModP < Lk + arcTurn) || sModP >= 2 * Lk + arcTurn;
    const pathScale = inTurn ? 1 + (TR / Math.max(1.2, TR + A.off) - 1) * 0.35 : 1.0;   // (tuning) a modest inside-line edge (~8%, was 28%)
    const ds = A.spd * pathScale * dt;
    A.sPos += ds; A.dist += ds;

    // the rivals: rubber band, lane choice, passing
    for (let k = 0; k < 8; k++) {
      const r = A.riv[k];
      r.bumpCD = Math.max(0, r.bumpCD - dt);
      r.laneT -= dt;
      const gap = r.s - A.dist;   // the rubber band keeps the pack racing near the player
      let rb = 0;   // (tuning) a loose band: the leaders can pull away from an idle player
      if (gap < -2.4) rb = cl((-gap - 2.4) * 0.12, 0, 0.55);
      else if (gap > 7.5) rb = -cl((gap - 7.5) * 0.10, 0, 0.45);
      const rOffTrack = r.off < ROAD_IN || r.off > ROAD_OUT;
      const rTarget = (r.base + rb) * (rOffTrack ? 0.68 : 1.0);
      r.spd += (rTarget - r.spd) * Math.min(1, dt * 3.0);
      if (r.laneT <= 0) {   // look ahead for a slower kart in the same lane, and pull out to pass it
        r.laneT = 0.55 + hash2(k, Math.floor(t * 2)) * 0.7;
        let blocked = false, blkOff = 0;
        if (A.dist > r.s && A.dist - r.s < 1.9 && Math.abs(A.off - r.off) < 0.55) { blocked = true; blkOff = A.off; }
        else {
          for (let j = 0; j < 8; j++) { if (j === k) continue; const o = A.riv[j]; if (o.s > r.s && o.s - r.s < 1.9 && Math.abs(o.off - r.off) < 0.52) { blocked = true; blkOff = o.off; break; } }
        }
        if (blocked) r.tOff = blkOff > -0.05 ? -0.58 : 0.48;
        else {
          const rsMod = ((r.s % per) + per) % per;
          const rTurn = (rsMod >= Lk && rsMod < Lk + arcTurn) || rsMod >= 2 * Lk + arcTurn;
          r.tOff = rTurn ? -0.52 + (k % 3) * 0.28 : -0.45 + (k % 4) * 0.30;
        }
      }
      r.vOff += (cl((r.tOff - r.off) * 3.2, -1.8, 1.8) - r.vOff) * Math.min(1, dt * 5.0);
      r.off = cl(r.off + r.vOff * dt, ROAD_IN - 0.18, ROAD_OUT + 0.18);
      const rsMod = ((r.s % per) + per) % per;
      const rTurn = (rsMod >= Lk && rsMod < Lk + arcTurn) || rsMod >= 2 * Lk + arcTurn;
      r.s += r.spd * (rTurn ? TR / Math.max(1.2, TR + r.off) : 1.0) * dt;
    }

    // world positions for the collision checks
    loopPt(A.sPos, A.off, _kMe);
    for (let k = 0; k < 8; k++) { const r = A.riv[k]; loopPt(r.s, r.off, _kPt); r.x = _kPt[0]; r.z = _kPt[1]; r.hd = _kPt[2]; }

    // the player against the rivals, radius 0.65
    for (let k = 0; k < 8; k++) {
      const r = A.riv[k];
      if (r.bumpCD > 0) continue;
      // (integration) contact by the karts' shape, not a .65 circle: a kart is .54 long and .36 wide, and with the rivals' lanes .3 apart
      // a circle kept the whole pack touching (14 to 26 bumps a race); now an ellipse .58 along the track and .40 across it
      let dS = r.s - A.dist; dS -= Math.round(dS / per) * per;
      const dO = r.off - A.off, q = Math.hypot(dS / 0.58, dO / 0.40), d = 0.65 * q;
      if (q < 1) {
        r.bumpCD = 0.28; A.bumps++;
        if (Math.abs(dS) > Math.abs(dO) * 1.15) {   // a bump from behind
          if (dS > 0) {   // the player runs into a rival
            A.spd *= 0.80; r.spd = Math.min(r.spd + 0.65, 7.2);
            A.shk = Math.max(A.shk || 0, 0.045); sfx('thud', .75);
          } else {   // a rival punts the player
            r.spd *= 0.80; A.spd *= 0.94; A.vOff += (dO >= 0 ? -1.1 : 1.1);   // (tuning) no free speed from a punt
            A.shk = Math.max(A.shk || 0, 0.06);
            if (LF.gameKit) LF.gameKit.miss('thud'); else sfx('thud', .8);
          }
        } else {   // side by side: push both apart, the outer kart wide
          const push = (0.65 - d) * 0.65 + 0.10;
          const pOut = A.off >= r.off;
          if (pOut) {
            A.off = cl(A.off + push * 0.85, OFF_MIN, OFF_MAX); A.vOff += 1.55;
            r.off = cl(r.off - push * 0.4, ROAD_IN - 0.15, ROAD_OUT + 0.15); r.vOff -= 0.9;
            if (LF.gameKit) LF.gameKit.miss('thud'); else sfx('thud', .75);
          } else {
            A.off = cl(A.off - push * 0.45, OFF_MIN, OFF_MAX); A.vOff -= 0.95;
            r.off = cl(r.off + push * 0.85, ROAD_IN - 0.15, ROAD_OUT + 0.25); r.vOff += 1.5;
            A.shk = Math.max(A.shk || 0, 0.04); sfx('thud', .65);
          }
          A.spd *= 0.93; r.spd *= 0.93;
        }
      }
    }

    // a light separation between rivals so the pack doesn't stack
    for (let i = 0; i < 8; i++) {
      const a = A.riv[i];
      for (let j = i + 1; j < 8; j++) {
        const b = A.riv[j];
        let gS = a.s - b.s; gS -= Math.round(gS / per) * per;   // (integration) the same shape as the player's contact
        if (Math.hypot(gS / 0.56, (a.off - b.off) / 0.38) < 1) {
          const sgn = a.off >= b.off ? 1 : -1;
          a.off = cl(a.off + sgn * 0.08, ROAD_IN - 0.15, ROAD_OUT + 0.15);
          b.off = cl(b.off - sgn * 0.08, ROAD_IN - 0.15, ROAD_OUT + 0.15);
          if (a.s < b.s) a.spd *= 0.95; else b.spd *= 0.95;
        }
      }
    }

    // place and lap
    let pl = 1;
    for (let k = 0; k < 8; k++) if (A.riv[k].s > A.dist) pl++;
    A.place = pl;
    if (pl < A.prevPlace && st > 2.0) { A.passes++; A.passCue = 0.85; sfx('whoosh', .55); }
    A.prevPlace = pl;
    const curLap = Math.min(LAPS, Math.floor(A.dist / per) + 1);
    if (curLap > A.lap) { A.lap = curLap; sfx('tick', .6); }

    // the live HUD: lap, place and one short cue
    const tag = A.passCue > 0 ? ' · 超车' : (A.draft > 0.35 ? ' · 尾流' : (offTrack ? ' · 偏出' : ''));
    A.hud = `第${A.lap}/${LAPS}圈 第${A.place}/9名${tag}`;

    // the finish after three laps
    if (A.dist >= per * LAPS) {
      A.finPlace = A.place;
      go(1); A.hint = ''; A.look = true;
      const line = '轮驰春郊，风逐电掣，争先于曲直之间。';
      A.hud = `第${cn(A.finPlace)}名 · ${line}`;
      sfx('cheer', .7);
      A.dur = A.t + 5.5;   // (integration) end(34) already ran at the start, so end(5.5) did nothing and the finish waited to t 34
      if (LF.gameKit) {
        if (A.finPlace <= 3) LF.gameKit.hit(1.1, 'cheer');
        LF.gameKit.result({ key: 'kart', score: A.finPlace, unit: '名', better: 'low', ok: A.finPlace <= 3, line: line });
        A.hud = `第${cn(A.finPlace)}名 · ${line}`;   // (integration) result() puts the bare line on the HUD; keep the place, which the 看一遍 has no card for
      }
    }
  } else {
    // the cool-down roll after the finish
    A.spd = Math.max(0, A.spd - dt * 2.4);
    A.sPos += A.spd * dt;
    A.steer *= Math.exp(-dt * 5);
    for (let k = 0; k < 8; k++) { const r = A.riv[k]; r.spd = Math.max(0, r.spd - dt * 1.8); r.s += r.spd * dt; }
  }

  // --- 3. The raised seat eye, the kart's nose, the turning front wheels and the hands
  loopPt(A.sPos, A.off, _kMe);
  loopPt(A.sPos + 3.8, A.off * 0.88, _kAh);
  const hd = Math.atan2(_kAh[1] - _kMe[1], _kAh[0] - _kMe[0]);
  const ch = Math.cos(hd), sh = Math.sin(hd);
  const spdNorm = cl((A.spd - 3.0) / 4.2, 0, 1);
  LF.fpFov = 9 * spdNorm + A.draft * 3.5;
  LF.fpRoll = A.steer * 0.09 * spdNorm;
  const kerbBob = onKerb && A.spd > 2 ? Math.sin(t * 58) * 0.016 : 0;
  const grassBob = offTrack && A.spd > 1.5 ? Math.sin(t * 42) * 0.018 : 0;
  const camBob = Math.sin(t * 26) * 0.008 * spdNorm + kerbBob + grassBob;
  eye(_kMe[0] - ch * 0.14, y + 0.76 + camBob, _kMe[1] - sh * 0.14, _kAh[0], y + 0.34, _kAh[1]);

  // the kart's own nose, front axle and two front wheels, at the bottom of a phone screen
  const kYaw = -hd;
  const nx = _kMe[0] + ch * 0.62, nz = _kMe[1] + sh * 0.62;
  M.box(nx, y + 0.16, nz, 0.44, 0.12, 0.24, [.76, .2, .16], kYaw);
  M.box(nx + ch * 0.22, y + 0.13, nz + sh * 0.22, 0.12, 0.09, 0.20, [.92, .9, .84], kYaw);
  M.box(nx - ch * 0.02, y + 0.11, nz - sh * 0.02, 0.06, 0.05, 0.56, [.2, .22, .24], kYaw);
  const wYaw = kYaw - A.steer * 0.75;
  for (const side of [-1, 1]) {
    const wx = nx - sh * (side * 0.30), wz = nz + ch * (side * 0.30);
    M.box(wx, y + 0.10, wz, 0.21, 0.18, 0.12, [.1, .1, .12], wYaw);
    M.box(wx, y + 0.10, wz, 0.09, 0.09, 0.13, [.68, .66, .62], wYaw);
  }

  // (tuning) no steering wheel or hands: the dark plate hid the nose; the nose and the front wheels show the steer

  // wind streaks while in a tow
  if (A.draft > 0.25 && A.s === 0) {
    for (let k = 0; k < 4; k++) {
      const side = k % 2 ? 1 : -1, ph = fr(t * 3.8 + k * 0.25);
      const sp = vs(side * (0.38 + (k >> 1) * 0.14), -0.08 + (k >> 1) * 0.16, 2.2 - ph * 1.7);
      G.pt(sp[0], sp[1], sp[2], 0.07, 0.94, 0.96, 1.0, A.draft * (1 - ph) * 0.75);
    }
  }

  // dust and grass when off the road or cornering hard
  if (A.spd > 2.0 && (offTrack || Math.abs(A.steer) > 0.18 || A.boost > 0.25)) {
    for (let k = 0; k < 2; k++) {
      const side = k ? 1 : -1;
      Sm.pt(_kMe[0] - ch * 0.35 - sh * side * 0.26, y + 0.06, _kMe[1] - sh * 0.35 + ch * side * 0.26,
        offTrack ? 0.34 : 0.22 + spdNorm * 0.18,
        offTrack ? 0.46 : 0.85, offTrack ? 0.56 : 0.83, offTrack ? 0.34 : 0.78,
        offTrack ? 0.42 : 0.24 * spdNorm);
    }
  }

  // --- 4. The start/finish line, the gantry lights, the kerbs on the road edges, the rivals and the crowd
  for (let k = 0; k < 6; k++) {   // the chequered line at s = 1.0
    const o = ROAD_IN + 0.15 + k * 0.3;
    loopPt(1.0, o, _kPt);
    M.box(_kPt[0], y + 0.012, _kPt[1], 0.22, 0.02, 0.28, k % 2 ? [.94, .94, .92] : [.12, .12, .14], -_kPt[2]);
  }
  loopPt(1.0, ROAD_IN - 0.22, _kPt);   // the gantry and its 3-2-1 lights over the line
  loopPt(1.0, ROAD_OUT + 0.22, _kPt2);
  M.box(_kPt[0], y + 0.85, _kPt[1], 0.10, 1.7, 0.10, [.3, .3, .34]);
  M.box(_kPt2[0], y + 0.85, _kPt2[1], 0.10, 1.7, 0.10, [.3, .3, .34]);
  const gx = (_kPt[0] + _kPt2[0]) * 0.5, gz = (_kPt[1] + _kPt2[1]) * 0.5;
  M.box(gx, y + 1.66, gz, 0.14, 0.14, ROAD_OUT - ROAD_IN + 0.54, [.22, .22, .26]);
  for (let l = 0; l < 3; l++) {
    const lz = gz + (l - 1) * 0.42;
    const lit = A.go ? [0.22, 0.88, 0.32] : (A.cd <= (3 - l) * 0.6 ? [0.92, 0.18, 0.14] : [0.22, 0.14, 0.14]);
    M.box(gx - 0.08, y + 1.66, lz, 0.06, 0.12, 0.12, lit);
    if (A.go || A.cd <= (3 - l) * 0.6) G.pt(gx - 0.12, y + 1.66, lz, 0.22, lit[0], lit[1], lit[2], 0.85);
  }
  for (let k = 0; k < 36; k++) {   // the kerbs, 36 segments on the asphalt's edges at off −0.98 and +0.88
    const s = (k / 36) * per, col = k % 2 ? [.82, .18, .15] : [.92, .92, .94];
    loopPt(s, -0.98, _kPt); M.box(_kPt[0], y + 0.02, _kPt[1], 0.46, 0.04, 0.20, col, -_kPt[2]);
    loopPt(s, 0.88, _kPt); M.box(_kPt[0], y + 0.02, _kPt[1], 0.56, 0.04, 0.20, col, -_kPt[2]);
  }
  for (let k = 0; k < 8; k++) {   // the eight rivals
    const r = A.riv[k];
    loopPt(r.s, r.off, _kPt);
    loopPt(r.s + 1.2, r.off, _kPt2);
    const rYaw = -Math.atan2(_kPt2[1] - _kPt[1], _kPt2[0] - _kPt[0]);
    const cr = Math.cos(rYaw), sr = Math.sin(rYaw);
    M.box(_kPt[0], y + 0.13, _kPt[1], 0.54, 0.15, 0.36, r.col, rYaw);
    M.box(_kPt[0] - cr * 0.12, y + 0.24, _kPt[1] + sr * 0.12, 0.24, 0.12, 0.34, [.15, .15, .17], rYaw);
    M.box(_kPt[0] + cr * 0.04, y + 0.31, _kPt[1] - sr * 0.04, 0.16, 0.16, 0.16, [.95, .95, .95], rYaw);
    for (const wx of [-0.2, 0.2]) for (const wz of [-0.21, 0.21]) M.box(_kPt[0] + cr * wx + sr * wz, y + 0.07, _kPt[1] - sr * wx + cr * wz, 0.12, 0.14, 0.12, [.08, .08, .09], rYaw);
  }
  for (let k = 0; k < 18; k++) {   // the crowd along the outside of the first straight
    const sx2 = kt.x0 - 1 + k * 0.55, sz2 = kt.z + 4.25 + (k % 2) * 0.42;
    const dist = Math.hypot(_kMe[0] - sx2, _kMe[1] - sz2);
    if (dist < 4.5 && A.s === 0) cheerer(sx2, sz2, SHIRT[(k * 3) % 8], 0.9, y, Math.atan2(_kMe[1] - sz2, _kMe[0] - sx2), k);
    else person(sx2, sz2, SHIRT[(k * 3) % 8], 0.9, y, -Math.PI / 2);
  }
}

LF.actKinds.kart = kartRace;

// ---------- 六月 猎鸽: barn-ridge pigeons & protected barn swallows beneath a building June storm
function huntPigeons() {   // (2 Dec, Gemini Neon) readable pale pigeons, a 4.5° spread, a gold bead on a lock, feathers on a hit, swallows low and spared
  const y = gy(163, 130), t = A.t, dt = A.dt;
  const ex = 161.2, ez = 126.8, ey = gy(ex, ez) + 1.15;

  // --- 1. State & beats (0: active barn volleys, 1: storm breaks & closing fu line)
  if (first('i')) {
    A.hint = '拖瞄准，点一下：击发'; A.look = false; A.clock = 15.5;
    A.yaw = .92; A.pit = .34; A.vyaw = 0; A.vpit = 0;
    A.recoil = 0; A.shotT = -9; A.hits = 0; A.swallowCue = 0;
    A.spareT = -9; A.hadSwallow = false; A.lock = 0;
    A.hitstop = 0; A.simT = 0; A.missT = -9;
    A.flashT = -9; A.ez = LF.gameKit ? LF.gameKit.ease('hunt') : 1;
    A.hud = '野鸽起于红脊，掠燕低翔于檐。';
    end(26);
  }
  const ezk = A.ez || 1;   // (integration) ez is the eye's z here
  const coneCos = Math.cos((4.5 * Math.PI / 180) * ezk);   // the shotgun's spread, about 28 px on a 390 px phone; wider on the first tries

  if (A.hitstop > 0) A.hitstop = Math.max(0, A.hitstop - dt);
  else A.simT += dt;
  const mt = A.simT;

  // drag to aim across the barn ridge and the silo; tap (or a quick release) to fire
  let justShot = false;
  if (A.s === 0) {
    if (GS.down && GS.moved) { A.vyaw = -GS.dx * 2.4; A.vpit = -GS.dy * 1.9; }
    else { A.vyaw *= Math.exp(-dt * 6.5); A.vpit *= Math.exp(-dt * 6.5); }
    A.yaw = cl(A.yaw + A.vyaw * dt, .18, 1.35);
    A.pit = cl(A.pit + A.vpit * dt, -.06, .74);
    const fired = TAP || (REL && REL.len < .14 && REL.t < .25);
    if (fired && t - A.shotT > .32) { A.shotT = t; A.recoil = 1; justShot = true; sfx('crack', .65); }
    if (A.hits >= 6 || st > 19.5) {
      go(1); A.hint = ''; A.look = true;
      const line = '或有雹云列阵而横，雷自西原殷殷而至。';
      A.hud = line; sfx('thunder', .55); A.dur = A.t + 5.5;   // (integration) not end(5.5): end(26) already ran at the start
      if (LF.gameKit) LF.gameKit.result({ key: 'hunt', score: A.hits, unit: '只', better: 'high', ok: A.hits >= 1, line: line });
    }
  } else {
    A.yaw += (.82 - A.yaw) * Math.min(1, dt * 1.5);
    A.pit += (.24 - A.pit) * Math.min(1, dt * 1.5);
  }
  A.recoil = Math.max(0, A.recoil - dt * 5.2);
  A.swallowCue = Math.max(0, A.swallowCue - dt * 1.4);

  // --- 2. First-person eye & compact gun/hand for 390px phone
  const fx = Math.cos(A.pit) * Math.cos(A.yaw), fy = Math.sin(A.pit), fz = Math.cos(A.pit) * Math.sin(A.yaw);
  const lx = ex + fx * 12, ly = ey + fy * 12, lz = ez + fz * 12;
  eye(ex, ey, ez, lx, ly, lz);
  const recBack = A.recoil * .06, recUp = A.recoil * .035;
  const gp = vs(.16, -.24 + recUp, .52 - recBack);
  const gYaw = -Math.atan2(F[2], F[0]);
  M.box(gp[0], gp[1], gp[2], .055, .045, .18, [.24, .16, .1], gYaw, -A.pit - A.recoil * .2);
  M.box(gp[0], gp[1] + .02, gp[2] + .11, .024, .026, .16, [.22, .24, .28], gYaw, -A.pit - A.recoil * .2);
  M.box(gp[0] - .01, gp[1] - .035, gp[2] - .02, .042, .042, .048, SKIN, gYaw, -A.pit);
  if (A.recoil > .45) { const mz = vs(.16, -.22 + recUp, .72); G.pt(mz[0], mz[1], mz[2], .28, 1, .84, .45, A.recoil * .75); }
  if (t - A.missT < .28) { const mu = (t - A.missT) / .28, mp = vs(0, 0, 2.8 + mu * 1.4); Sm.pt(mp[0], mp[1], mp[2], .42 + mu * .5, .78, .82, .88, (1 - mu) * .42); }   // rain mist on a miss

  // --- 3. Barn, silo, farmhouse & western June storm
  const storm = A.s === 0 ? cl(st / 8, .25, 1) : Math.max(0, 1 - st / 6);
  M.box(166.5, y + 1.5, 136, 5, 3, 4, [.68, .18, .15]);
  M.box(166.5, y + 3.55, 136, 5.3, 1.15, 4.3, [.24, .25, .28]);
  M.box(172, y + 3.5, 135, 1.6, 7, 1.6, [.72, .73, .76]);
  M.box(172, y + 7.15, 135, 1.7, .35, 1.7, [.52, .54, .58]);
  M.box(164, y + 1.2, 141, 3.2, 2.4, 2.8, [.84, .82, .76]);
  if (fr(t * .23) < dt * .23 && storm > .35) { A.flashT = t; sfx('thunder', .35 * storm); }
  const flash = t - A.flashT < .28 ? (1 - (t - A.flashT) / .28) * storm : 0;
  for (let k = 0; k < 14; k++) {
    const cx = 132 + hash2(k, 371) * 18 + Math.sin(t * .25 + k) * .6 * storm, cy = y + 9 + hash2(k, 372) * 5, cz = 116 + hash2(k, 373) * 28;
    Sm.pt(cx, cy, cz, 4.5 + hash2(k, 374) * 3, .28 + flash * .4, .3 + flash * .42, .36 + flash * .48, (.22 + .36 * storm) + flash * .25);
  }
  if (flash > .02) G.pt(136, y + 11, 130, 18, .75, .82, 1, flash * .35);
  const gust = (.12 + .36 * storm) * (.6 + .4 * Math.sin(t * 4.5));
  for (let k = 0; k < 18; k++) { const gx = 158.5 + hash2(k, 375) * 4.5, gz = 124 + hash2(k, 376) * 11; M.box(gx, gy(gx, gz) + .22, gz, .05, .44, .12, [.24, .48, .18], k, 0, gust); }

  // --- 4. Feral pigeons: pale blue-grey with bright white wing bars, high band (y + 4.5 .. 7.2)
  if (first('pgInit')) {
    A.pigs = []; A.pgPool = []; A.pg = [];
    for (let k = 0; k < 10; k++) {
      A.pigs.push({ ox: 164.5 + hash2(k, 381) * 4, oy: y + 5.15 + hash2(k, 382) * 1.15, oz: 134.4 + hash2(k, 383) * 3.0, phase: k * .75, hitT: -9, hitX: 0, hitY: 0, hitZ: 0, scored: false });
      A.pgPool.push([0, 0, 0]); A.pg.push(null);
    }
  }
  const PG_BODY = [.76, .82, .88], PG_HEAD = [.62, .68, .76], PG_BAR = [.96, .98, 1];
  let pigInCone = false, bestHitIdx = -1, bestHitDot = coneCos;
  for (let k = 0; k < 10; k++) {
    const p = A.pigs[k];
    const age = Math.max(0, mt - p.phase * .55);
    const hitAge = p.hitT > 0 ? t - p.hitT : -1;
    if (hitAge >= 0) {   // fold and drop with nine tumbling feathers (no blood)
      const fall = Math.min(1, hitAge / 1.15);
      const px = p.hitX - hitAge * .42, pz = p.hitZ + hitAge * .32, py = lerp(p.hitY, y + .08, fall * fall);
      M.box(px, py, pz, .16, .09, .2, PG_BODY, .4, 1.1 * fall, .5);
      if (hitAge < 1.35) {
        const sFade = 1 - hitAge / 1.35;
        for (let f = 0; f < 9; f++) {
          const ang = f * .7 + hash2(k * 9 + f, 391) * .5, spd = .55 + hash2(k * 9 + f, 392) * .95;
          const fpx = p.hitX + Math.cos(ang) * spd * hitAge + Math.sin(hitAge * 5 + f) * .12;
          const fpz = p.hitZ + Math.sin(ang) * spd * hitAge + Math.cos(hitAge * 4 + f) * .12;
          const fpy = Math.max(y + .06, p.hitY + .35 * hitAge - .55 * hitAge * hitAge + (hash2(k * 9 + f, 393) - .4) * .45);
          M.box(fpx, fpy, fpz, .09 * sFade, .025 * sFade, .06 * sFade, f % 2 ? PG_BAR : PG_BODY, hitAge * 4 + f, hitAge * 3);
        }
      }
      A.pg[k] = null;
      continue;
    }
    const bx0 = p.ox - 2.0 + Math.sin(age * 1.05 + p.phase) * 3.1;
    const bz0 = p.oz - 2.4 + Math.cos(age * .85 + p.phase) * 2.2;
    const by0 = p.oy + Math.sin(age * 1.65 + p.phase) * .65;
    const hd = Math.atan2(-Math.sin(age * .85 + p.phase) * 2.2 * .85, Math.cos(age * 1.05 + p.phase) * 3.1 * 1.05);
    const c = Math.cos(hd), n = Math.sin(hd), w = Math.sin(mt * 18 + k) * .85;
    M.box(bx0, by0, bz0, .34, .14, .16, PG_BODY, -hd);
    M.box(bx0 + c * .2, by0 + .06, bz0 + n * .2, .11, .11, .11, PG_HEAD, -hd);
    M.box(bx0 - c * .23, by0 - .02, bz0 - n * .23, .16, .04, .12, PG_HEAD, -hd);
    for (const d of [-1, 1]) {
      const ox = -n * d, oz = c * d;
      M.box(bx0 + ox * .21, by0 + .04 + w * .08, bz0 + oz * .21, .18, .03, .34, PG_BODY, -hd, d * w);
      M.box(bx0 + ox * .22 + c * .03, by0 + .055 + w * .08, bz0 + oz * .22 + n * .03, .08, .034, .32, PG_BAR, -hd, d * w);
    }
    const slot = A.pgPool[k]; slot[0] = bx0; slot[1] = by0; slot[2] = bz0; A.pg[k] = slot;   // where each live pigeon is, for the 看一遍 fingertip
    const dx = bx0 - ex, dy = by0 - ey, dz = bz0 - ez, dist = Math.hypot(dx, dy, dz) || 1;   // the spread cone round the aim ray
    if (dist > 1) { const dot = (dx * fx + dy * fy + dz * fz) / dist; if (dot >= coneCos) { pigInCone = true; if (justShot && !p.scored && dot > bestHitDot) { bestHitDot = dot; bestHitIdx = k; } } }
  }

  // --- 5. Protected barn swallows: deep indigo with forked tail, strictly low along eaves (y + 1.1 .. 2.4)
  let swallowInCone = false;
  for (let s = 0; s < 4; s++) {
    const u = fr(mt * (.42 + s * .06) + s * .27);
    const sx = lerp(159.5, 169.5, u), sz = lerp(126.5, 135.2, Math.sin(u * Math.PI)), sy = y + 1.45 + Math.sin(u * Math.PI * 3 + s) * .45;
    const shd = Math.atan2(135.2 - 126.5, 169.5 - 159.5), flap = Math.sin(mt * 26 + s * 2) * .12;
    M.box(sx, sy, sz, .18, .05, .09, [.08, .11, .30], -shd);
    M.box(sx + Math.cos(shd) * .08, sy - .01, sz + Math.sin(shd) * .08, .07, .04, .06, [.82, .28, .14], -shd);
    for (const d of [-1, 1]) {
      M.box(sx - Math.cos(shd) * .13, sy + flap * d * .35, sz - Math.sin(shd) * .13 + d * .045, .14, .02, .03, [.08, .11, .30], -shd, d * .22);
      M.box(sx + d * .02, sy + flap, sz + d * .1, .14, .02, .08, [.1, .14, .34], -shd, d * flap);
    }
    const dx = sx - ex, dy = sy - ey, dz = sz - ez, dist = Math.hypot(dx, dy, dz) || 1;
    if ((dx * fx + dy * fy + dz * fz) / dist >= coneCos) swallowInCone = true;
  }

  // --- 6. Resolve the shot, the swallow-spare cue, and the colour-coded sight bead
  A.lock = swallowInCone ? -1 : (pigInCone ? 1 : 0);
  if (A.s === 0) {
    if (justShot) {
      if (swallowInCone) { A.swallowCue = 1; A.hadSwallow = false; A.hud = '家燕掠檐，受律见护，且止干戈。'; if (LF.gameKit) LF.gameKit.miss('thud'); }
      else if (bestHitIdx >= 0) {
        const p = A.pigs[bestHitIdx];
        p.hitT = t; p.hitX = A.pgPool[bestHitIdx][0]; p.hitY = A.pgPool[bestHitIdx][1]; p.hitZ = A.pgPool[bestHitIdx][2];
        p.scored = true; A.hits++; A.hitstop = 0.06; A.hud = '中鸽 ' + cn(A.hits) + ' 只。';
        if (LF.gameKit) LF.gameKit.hit(1.0, 'plop'); else sfx('plop', .55);
      } else { A.pit = cl(A.pit + .044, -.06, .74); A.missT = t; if (LF.gameKit) LF.gameKit.miss('whoosh'); }
    } else {
      if (swallowInCone) A.hadSwallow = true;
      else if (A.hadSwallow) { A.hadSwallow = false; A.spareT = t; A.hud = '掠燕不惊。'; sfx('tick', .45); }
    }
    // the bead: gold on a pigeon, muted red on a swallow, paper white otherwise
    const bR = A.lock === 1 ? 1 : (A.lock === -1 ? .94 : 1), bG = A.lock === 1 ? .84 : (A.lock === -1 ? .32 : .95), bB = A.lock === 1 ? .22 : (A.lock === -1 ? .26 : .82);
    const bSz = A.lock === 1 ? .075 : (A.lock === -1 ? .068 : .05);
    G.pt(ex + fx * 3, ey + fy * 3, ez + fz * 3, bSz, bR, bG, bB, .95);
  }
  if (A.swallowCue > .1) G.pt(ex + fx * 3, ey + fy * 3, ez + fz * 3, .35, .45, .75, 1, A.swallowCue * .4);
  if (t - A.spareT < .65) G.pt(ex + fx * 3, ey + fy * 3, ez + fz * 3, .24, .95, .92, .68, (1 - (t - A.spareT) / .65) * .45);
}

LF.actKinds.hunt = huntPigeons;

// ---------- 七月 绕桶: cloverleaf barrel racing from the saddle beside the July Ferris wheel
function barrelRace() {
  const wy = gy(144.5, 106.5), t = A.t, dt = A.dt;
  const FX = 146.5, FZ = 108.5; // Ferris wheel center in July fairground turf (x 141..151, z 104..113)
  const gx = 141.9, gz = 106.2; // (2 Dec, Gemini Neon) the gate and run-in on open turf clear of the trees and the wheel

  // three cloverleaf barrels in the clear corridor of open turf (x 142.2..149.1, z 105.3..107.2): the camera probe found the old pattern
  // ran through the crowns of a spruce (147.5, 103.5) and an oak (152.5, 107.5) and grazed the wheel's lowest cabin and its leg
  const B = [
    [143.8, 106.2], // Barrel 1 (right-hand turn)
    [146.2, 106.2], // Barrel 2 (left-hand turn)
    [148.3, 106.2]  // Barrel 3 (right-hand turn, then home)
  ];

  // Cloverleaf waypoints: gate -> barrel 1 -> barrel 2 -> barrel 3 -> home finish
  const WAY = [
    [gx, gz],
    [143.8, 105.38], [144.62, 106.2], [143.8, 107.02],
    [146.2, 107.02], [147.02, 106.2], [146.2, 105.38], [145.38, 106.2], [146.2, 107.04],
    [148.3, 105.42], [149.05, 106.2], [148.3, 106.98],
    [142.5, 106.95]   // (integration) home along z ~107, clear of the barrels: with all three on z 106.2 the straight run home went over barrel 1 (+5 s every run)
  ];

  // --- 1. State & cloverleaf run progression
  if (first('i')) {
    A.hint = '左右拖：控缰绕桶'; A.look = false; A.clock = 18.5;
    A.hx = gx; A.hz = gz; A.hhd = 0; A.spd = 3.2;
    A.wp = 1; A.elapsed = 0; A.pen = 0;
    A.knocked = [false, false, false];
    A.hud = '夏市高轮初动，策马入场绕三桶。';
    end(26);
  }

  const sx = GS.down ? cl(GS.dx * 3.6, -1, 1) : 0;
  if (TAP) A.spd = Math.min(5.2, A.spd + .85);

  if (A.s === 0) {
    A.elapsed += dt;
    const target = WAY[Math.min(WAY.length - 1, A.wp)];
    const dx = target[0] - A.hx, dz = target[1] - A.hz;
    const dist = Math.hypot(dx, dz);
    const desiredHd = Math.atan2(dz, dx);
    const steerInput = GS.down ? sx * 2.4 : 0;
    let diff = desiredHd - A.hhd;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    const autoTurn = cl(diff * 4.2, -3.8, 3.8);
    A.hhd += (GS.down ? steerInput + autoTurn * .45 : autoTurn) * dt;
    const wantSpd = GS.down && GS.dy < -.04 ? 4.8 : 3.6;
    A.spd += (wantSpd * (.38 + .62 * Math.max(0, Math.cos(diff))) - A.spd) * Math.min(1, dt * 3.5);   // a horse checks its pace to turn
    A.hx = cl(A.hx + Math.cos(A.hhd) * A.spd * dt, 141.8, 149.1);
    A.hz = cl(A.hz + Math.sin(A.hhd) * A.spd * dt, 105.3, 107.2);
    if (dist < .62 && A.wp < WAY.length - 1) { A.wp++; sfx('tick', .45); }

    // barrel knocks (+5 s each)
    for (let k = 0; k < 3; k++) {
      if (!A.knocked[k] && Math.hypot(A.hx - B[k][0], A.hz - B[k][1]) < .40) { A.knocked[k] = true; A.pen += 5; A.shk = .045; sfx('thud', .7); }
    }

    if (A.wp >= WAY.length - 1 && Math.hypot(WAY[WAY.length - 1][0] - A.hx, WAY[WAY.length - 1][1] - A.hz) < .7) {   // the finish at home itself
      go(1); A.hint = ''; A.look = true;
      const tot = +(A.elapsed + A.pen).toFixed(1);
      const penTxt = A.pen > 0 ? `（含碰桶+${A.pen}秒）` : '';
      const line = '夏市高轮转，蹄旋三桶疾，争秒于尘影之间。';
      A.hud = `${line} · ${tot}s${penTxt}`;
      sfx('cheer', .55);
      A.dur = A.t + 5.5;   // (integration) not end(5.5): end(26) already ran at the start
      if (LF.gameKit) {
        LF.gameKit.result({ key: 'barrel', score: tot, unit: '秒', better: 'low', ok: A.pen === 0, line: line });
        A.hud = `${line} · ${tot}s${penTxt}`;
      }
    }
  } else {
    // stop on open turf inside the gate and turn to face the ring
    A.spd = Math.max(0, A.spd - dt * 3.8);
    A.hx = cl(A.hx + Math.cos(A.hhd) * A.spd * dt, 142.0, 149.0);
    A.hz = cl(A.hz + Math.sin(A.hhd) * A.spd * dt, 105.4, 107.1);
    const faceRing = Math.atan2(106.2 - A.hz, 146.2 - A.hx);
    let dHd = faceRing - A.hhd;
    dHd = Math.atan2(Math.sin(dHd), Math.cos(dHd));
    A.hhd += dHd * Math.min(1, dt * 2.5);
  }

  // --- 2. Saddle camera (leads into the active barrel/next waypoint), compact chestnut horse & thin reins
  const spdNorm = cl((A.spd - 1.5) / 3.5, 0, 1);
  LF.fpFov = 5.5 * spdNorm;
  LF.fpRoll = -sx * .07 * spdNorm;

  const canter = Math.abs(Math.sin(t * (7 + A.spd * 1.4))) * .03 * spdNorm;
  const ey = wy + 1.38 + canter;

  // Blend heading look with next waypoint / active barrel so barrels stay framed inside turns
  const nxt = WAY[Math.min(WAY.length - 1, A.wp)];
  const activeB = A.wp <= 3 ? B[0] : A.wp <= 8 ? B[1] : A.wp <= 11 ? B[2] : nxt;   // (integration) the second barrel's loop now has five waypoints
  const focusX = lerp(nxt[0], activeB[0], A.s === 0 && A.wp < 12 ? .45 : 0);
  const focusZ = lerp(nxt[1], activeB[1], A.s === 0 && A.wp < 12 ? .45 : 0);
  const fwdX = A.hx + Math.cos(A.hhd) * 5.2, fwdZ = A.hz + Math.sin(A.hhd) * 5.2;
  const lead = A.s === 0 ? .58 : 0;
  eye(
    A.hx, ey, A.hz,
    lerp(fwdX, focusX, lead),
    lerp(wy + 1.12, wy + .78, lead),
    lerp(fwdZ, focusZ, lead)
  );

  // Half-size chestnut/bay horse neck, mane, ears & thin leather reins (390px friendly)
  const yaw = -Math.atan2(F[2], F[0]);
  const BAY = [.56, .28, .13], MANE = [.22, .12, .07], REIN = [.26, .15, .08];
  const nk = vs(0, -.29 + canter * .4, .54);
  const mn = vs(0, -.245 + canter * .4, .56);
  M.box(nk[0], nk[1], nk[2], .042, .07, .08, BAY, yaw, .44);
  M.box(mn[0], mn[1] + .01, mn[2] - .01, .012, .048, .068, MANE, yaw, .44);
  for (const d of [-1, 1]) {
    const ep = vs(d * .024, -.215 + canter * .45, .58);
    M.box(ep[0], ep[1], ep[2], .011, .03, .013, BAY, yaw, .22, -d * .2 + sx * .14);
    const handPt = vs(d * .075, -.34, .42);
    const bitPt = vs(d * .026, -.26 + canter * .4, .56);
    stick(handPt, bitPt, .006, REIN);
  }

  // --- 3. Bright painted cloverleaf drums, low white arena rail & timer gate
  for (let k = 0; k < 3; k++) {
    const [bx, bz] = B[k];
    const hit = A.knocked[k];
    const tilt = hit ? .68 : 0;
    const by = hit ? wy + .22 : wy + .38;
    const bodyCol = k === 1 ? [.18, .54, .88] : [.88, .22, .18];
    const stripeCol = [.96, .96, .98];
    M.box(bx, by, bz, .52, hit ? .28 : .76, .52, bodyCol, k * .4, tilt, hit ? .35 : 0);
    M.box(bx, by + (hit ? .04 : .12), bz, .54, .16, .54, stripeCol, k * .4, tilt, hit ? .35 : 0);
    M.box(bx, by + (hit ? .12 : .36), bz, .54, .05, .54, bodyCol, k * .4, tilt, hit ? .35 : 0);
  }

  // Low white arena rail framing the clear corridor (x 141.6..149.4, z 104.9..107.5) & timer gate
  const R_X0 = 141.6, R_X1 = 149.4, R_Z0 = 104.9, R_Z1 = 107.5;
  const RAIL_W = [.95, .95, .97];
  for (let x = R_X0; x <= R_X1 + .01; x += 1.8) {
    M.box(x, wy + .28, R_Z0, .09, .56, .09, RAIL_W);
    M.box(x, wy + .28, R_Z1, .09, .56, .09, RAIL_W);
  }
  for (let z = R_Z0; z <= R_Z1 + .01; z += 1.52) {
    M.box(R_X1, wy + .28, z, .09, .56, .09, RAIL_W);
    if (Math.abs(z - gz) > .95) M.box(R_X0, wy + .28, z, .09, .56, .09, RAIL_W);
  }
  M.box((R_X0 + R_X1) * .5, wy + .44, R_Z0, R_X1 - R_X0, .06, .06, RAIL_W);
  M.box((R_X0 + R_X1) * .5, wy + .44, R_Z1, R_X1 - R_X0, .06, .06, RAIL_W);
  M.box(R_X1, wy + .44, (R_Z0 + R_Z1) * .5, .06, .06, R_Z1 - R_Z0, RAIL_W);
  // Gate & electric-eye timer posts at the run-in opening
  for (const gd of [-1, 1]) {
    const pz = gz + gd * .95;
    M.box(R_X0, wy + .55, pz, .14, 1.1, .14, [.86, .22, .18]);
    M.box(R_X0, wy + 1.14, pz, .2, .12, .2, [.15, .16, .18]);
    G.pt(R_X0 + .08, wy + 1.14, pz, .25, 1, .3, .2, .85);
  }

  // --- 4. Fairground stands & spectators watching the cloverleaf run
  for (let b = 0; b < 3; b++) {
    const sy = wy + .28 + b * .28, sz = 113.6 + b * .42;
    M.box(146, sy, sz, 9.5, .14, .44, WOOD);
  }
  for (let k = 0; k < 12; k++) {
    const sx = 141.6 + k * .82, tier = k % 3;
    const sz = 113.6 + tier * .42, sy = wy + .35 + tier * .28;
    cheerer(sx, sz, SHIRT[(k * 2) % 8], .78, sy, Math.atan2(A.hz - sz, A.hx - sx), k);
  }
}

LF.actKinds.barrel = barrelRace;

// --- June afternoon: hunter & dog in the farmyard, occasional pigeon off the red barn ridge
function outdoorHunt(E, time, target) {
  if (LF.act && LF.act.kind === 'hunt') return;
  const h = E.clock !== undefined ? E.clock : 15;
  if (h < 12 || h > 18.5) return; // afternoon only
  const y = gy(163, 131);

  // Hunter standing by the yard edge looking toward the barn ridge (166.5, 136)
  const hx = 161.8, hz = 128.4, hd = Math.atan2(136 - hz, 166.5 - hx);
  person(hx, hz, [.32, .38, .24], .92, y, hd);
  stick([hx + .14, y + .62, hz], [hx + .24, y + .92, hz + .12], .024, [.22, .18, .14]);

  // Farm dog trotting near the hunter
  const dx = hx - .75 + Math.sin(time * .8) * .35, dz = hz - .5 + Math.cos(time * .8) * .25;
  M.box(dx, y + .16, dz, .34, .18, .15, [.48, .34, .2], hd);
  M.box(dx + Math.cos(hd) * .18, y + .25, dz + Math.sin(hd) * .18, .12, .12, .12, [.44, .3, .18], hd);

  // Occasional pigeon lifting off the red barn ridge and wheeling once
  const cyc = fr(time * .085);
  if (cyc < .55) {
    const u = cyc / .55;
    const px = 166.5 - Math.sin(u * Math.PI) * 3.8;
    const pz = 136 - u * 4.5;
    const py = y + 4.3 + Math.sin(u * Math.PI) * 1.6;
    bird(px, py, pz, Math.atan2(-4.5, -Math.cos(u * Math.PI) * 3.8), time * 18, 1.1, 0);
  }
}

// --- July fair evening: rider working the three barrels in the ring beside the Ferris wheel
function outdoorBarrel(E, time, target) {
  if (LF.act && LF.act.kind === 'barrel') return;
  const h = E.clock !== undefined ? E.clock : 18.5;
  if (h < 16 || h > 22) return; // fair evening
  const wy = gy(145.4, 106.6);
  const B = [[143.8, 106.2], [146.2, 106.2], [148.3, 106.2]];   // (integration) the same pattern the game uses (moved into the clear corridor, 2 Dec)

  // Three bright drums in the ring
  for (let k = 0; k < 3; k++) {
    const col = k === 1 ? [.18, .54, .88] : [.88, .22, .18];
    M.box(B[k][0], wy + .36, B[k][1], .48, .72, .48, col, k * .4);
    M.box(B[k][0], wy + .46, B[k][1], .5, .14, .5, [.96, .96, .98], k * .4);
  }

  // One rider looping a continuous cloverleaf figure-8 around the barrels
  const a = time * .85;
  const rx = 146.05 + Math.sin(a) * 2.85;   // (integration) the figure-8 follows the barrels into the corridor
  const rz = 106.2 + Math.sin(a * 2) * .85;
  const rhd = Math.atan2(Math.cos(a * 2) * 1.7, Math.cos(a) * 2.85);
  M.box(rx, wy + .44, rz, .68, .32, .26, [.52, .26, .13], -rhd);
  M.box(rx + Math.cos(rhd) * .36, wy + .64, rz + Math.sin(rhd) * .36, .18, .26, .16, [.52, .26, .13], -rhd);
  person(rx, rz, [.85, .24, .2], .82, wy + .46, rhd);
}
// June: a hunter and dog in the farmyard of an afternoon; July: riders working the barrels at the fair of an evening (not while that game is played)
(LF.outdoorDraw = LF.outdoorDraw || []).push(function (E0, time, target) { if (LF.act && !LF.act.ride) return; if (E.m === 3) outdoorHunt(E, time, target); else if (E.m === 4) outdoorBarrel(E, time, target); });
})();

// (round 7, Gemini people part 3) the bodies inside the rooms and the gym: these keys of LF.personDrawers now draw the voxel bodies
// ---------- Part 3: voxel bodies inside rooms (LF.roomScene & LF.gymScene)
(function () {
  const LF = window.LF, P = LF.POSES;
  if (!P) return;   // (integration) people_rig.js not loaded (the node mock): rooms keep their box people
  const S = Math.sin, C = Math.cos, L = (a, b, t) => a + (b - a) * t;

  // Room-specific poses (sign convention: +x left, +y up, +z front; +headPitch nods down)
  P.ladle = (p, ph, o, rig) => {
    P.serve(p, ph, o, rig);
    if (o && o.headYaw != null) p.head[1] = o.headYaw;
  };
  P.singer = (p, ph, o, rig) => {
    P.sing(p, ph, o, rig);
    if (o && o.headYaw != null) p.head[1] = o.headYaw;
  };
  P.draftSeat = (p, ph, o, rig) => {
    p.pelv[0] = -rig.thighLen; p.pelv[1] = -2;
    p.thighL[0] = p.thighR[0] = -1.48; p.thighL[2] = 0.08; p.thighR[2] = -0.08;
    p.shinL[0]  = p.shinR[0]  =  1.48;
    p.torso[0] = 0.36 + 0.025 * S(ph * 0.4); p.torso[1] = 0.06 * S(ph * 0.3);
    p.head[0]  = 0.32 - 0.14 * Math.max(0, S(ph * 0.25));
    p.head[1]  = (o && o.headYaw) || 0;
    p.uarmL[0] = -0.92; p.uarmL[2] = 0.14; p.farmL[0] = -0.82;
    p.uarmR[0] = -0.95 + 0.09 * S(ph); p.uarmR[2] = -0.14 + 0.18 * C(ph * 0.7);
    p.farmR[0] = -0.85 - 0.20 * S(ph);
  };
  P.ask = (p, ph, o) => {
    const g = (o && o.gest) || 0, ct = (o && o.cuffTouch) || 0;
    const hy = o && o.headYaw != null ? o.headYaw : 0.1 * S(ph * 0.45);
    const hp = o && o.headPitch != null ? o.headPitch : 0.04;
    p.torso[0] = 0.09 + 0.02 * S(ph * 0.7) + 0.04 * ct;
    p.torso[1] = hy * 0.25 - 0.08 * g;
    p.head[0]  = hp + 0.025 * S(ph * 0.9); p.head[1] = hy * 0.75;
    // Rest on lectern -> right-hand gesture (g) -> right hand touches left cuff (ct)
    p.uarmL[0] = L(-0.48, -0.60, ct); p.uarmL[2] = L(0.08, -0.22, ct); p.farmL[0] = L(-0.95, -1.32, ct);
    p.uarmR[0] = L(L(-0.48, -1.02 - 0.14 * S(ph * 2.2), g), -0.68, ct);
    p.uarmR[2] = L(L(-0.08, -0.24 - 0.08 * C(ph * 1.7), g),  0.42, ct);
    p.farmR[0] = L(L(-0.95, -1.12 - 0.22 * S(ph * 2.6), g), -1.28, ct);
    p.farmR[2] = 0.18 * ct;
  };
  P.hurdlerSeat = (p, ph, o, rig) => {
    const yaw = (o && o.headYaw) || 0;
    p.pelv[0] = -rig.thighLen;
    p.thighL[0] = p.thighR[0] = -1.48; p.thighL[2] = 0.04; p.thighR[2] = -0.04;
    p.shinL[0]  = p.shinR[0]  =  1.48;
    p.torso[0] = 0.14 + 0.015 * S(ph * 0.6); p.torso[1] = yaw * 0.22;
    p.head[0]  = 0.05; p.head[1] = yaw * 0.78; p.head[2] = 0.08;
    // Chin in right hand; left arm cradling across lap/elbow
    p.uarmR[0] = -0.88; p.uarmR[2] =  0.26; p.farmR[0] = -2.38; p.farmR[2] = 0.10;
    p.uarmL[0] = -0.52; p.uarmL[2] = -0.24; p.farmL[0] = -1.18;
  };

  // (integration) 攀壁之女 on the gym floor: patrol walk or stand, the spotting arm (steady), and her gaze
  P.gymHer = (p, ph, o, rig) => {
    if (o && o.moving) P.walk(p, ph, o, rig); else P.stand(p, ph, o, rig);
    const st = (o && o.steady) || 0;
    p.uarmR[0] = L(p.uarmR[0], -1.2, st); p.uarmR[2] = L(p.uarmR[2], -0.05, st); p.farmR[0] = L(p.farmR[0], -0.3, st);
    p.head[1] = (o && o.headYaw) || 0; p.head[0] = -((o && o.headPitch) || 0) * 0.8;
  };

  // Key -> { k: body index, pose: default pose, gym: true if default scene is LF.gymScene }
  const ROOM_BODIES = LF.ROOM_BODIES = {
    ladle:       { k: 8, pose: 'ladle' },
    singer:      { k: 6, pose: 'singer' },
    drafter:     { k: 7, pose: 'draftSeat', seat: true },
    ask:         { k: 2, pose: 'ask' },
    hurdlerSeat: { k: 0, pose: 'hurdlerSeat', seat: true },
    climber:     { k: 4, pose: 'gymHer', gym: true }
  };

  // Reusable options scratch (resets upperOnly/sz so window bodies 2 & 7 render full-depth in rooms)
  const _ro = {
    h: 1.15, rx: 0, rz: 0, sz: 1, upperOnly: false, noCull: true, scene: null,
    gest: 0, cuffTouch: 0, headYaw: null, headPitch: null, moving: false, steady: 0
  };

  const drawers = LF.personDrawers || (LF.personDrawers = {});
  for (const key in ROOM_BODIES) {
    const cfg = ROOM_BODIES[key];
    drawers[key] = function (x, y, z, hd, pose, phase, opts) {
      const o = opts;
      _ro.h         = (o && o.h) || 1.15;
      _ro.rx        = (o && o.rx) || 0;
      _ro.rz        = (o && o.rz) || 0;
      _ro.sz        = 1;
      _ro.upperOnly = false;
      _ro.noCull    = true;
      _ro.scene     = (o && o.scene) || (cfg.gym ? LF.gymScene : LF.roomScene);
      _ro.gest      = (o && o.gest) || 0;
      _ro.cuffTouch = (o && o.cuffTouch) || 0;
      _ro.headYaw   = (o && o.headYaw != null) ? o.headYaw : null;
      _ro.headPitch = (o && o.headPitch != null) ? o.headPitch : null;
      _ro.moving    = !!(o && o.moving); _ro.steady = (o && o.steady) || 0;
      if (cfg.seat) {   // (integration) room code gives a box person's seat y (hips at y + .16); put the body's hips there
        const rg = LF.getPersonRig(cfg.k);
        if (rg) y = y + 0.16 - (rg.hm[1] - rg.thighLen) * (_ro.h / rg.h);
      }
      return LF.drawBody(cfg.k, x, y, z, hd, pose === 'walk' ? 'walk' : cfg.pose, phase, _ro);   // (integration) room code passes 'stand' or 'sit' for its box people; the body keeps its own action pose
    };
  }
})();
