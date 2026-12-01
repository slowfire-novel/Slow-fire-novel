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
function ndc(x, y, z) { V3.set(x, y, z).project(camera); return V3.z < 1 ? [V3.x, V3.y] : null; }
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
function reedbirds() {
  const ex = 28, ez = 32.4, y0 = gy(ex, ez), BY = LF.kit.bogY(), t = A.t, dt = A.dt;
  if (first('i')) { A.hint = '点一下：拍手'; A.look = true; A.l = [28, y0 + 2.3, 36.5]; A.ru = 0; A.fw = 0; A.bp = []; A.sing = -9; A.nx = 1.2; sfx('conk'); A.sing = t; }
  if (A.s === 0 && (TAP || st > 6.5)) { go(1); A.ru = 1; A.shk = .03; A.hint = ''; A.clap = t; sfx('tock'); sfx('rustle'); sfx('flap'); }
  if (A.s === 1 && st > 8.5) { go(2); A.hud = '枯苇犹白，赤羽已鸣。'; end(5.5); }
  if (A.s === 0 && t > A.nx) { A.nx = t + 2.6; A.sing = t; sfx('conk'); } if (A.s === 2 && first('s2')) { A.sing = t + .6; } if (A.s === 2 && st > .6 && first('s2b')) sfx('conk');
  if (A.s === 1) for (let k = 0; k < 6; k++) if (st > .08 + k * .28 && first('ck' + k)) sfx('check'); if (A.s === 1 && st > .5 && first('dk')) sfx('splash', .6);
  A.ru *= Math.exp(-dt * 1.1);
  // the reeds, last year's, bleached; they shake when you push in
  const perch = [];
  for (let k = 0; k < 46; k++) { const x = 24.6 + hash2(k, 201) * 6.8, z = 34.1 + hash2(k, 202) * 2.6, y = gy(x, z), h = 2.3 + hash2(k, 203) * .7, a = Math.sin(t * 1.3 + k * .7) * .035 + A.ru * Math.sin(t * 17 + k * 2.1) * .13 * Math.exp(-Math.hypot(x - 28, z - 34.4) / 2.5);
    M.box(x + a * h * .5, y + h / 2, z, .045, h, .045, STRAW, 0, 0, -a); M.box(x + a * h, y + h + .08, z, .08, .2, .08, [.62, .52, .38]); if (k < 15) perch.push(k === 0 ? [ex - .7, y0 + 2.36, ez + 2.1] : [x + a * h, y + (k < 4 ? h + .28 : h * .7), z]); }
  // fifteen birds: three in plain sight on the reed tops, the rest down in the stalks until you come too close
  const C = [28 + 5.5 * Math.cos(.75 * st + 2), BY + 4.6 + 1.2 * Math.sin(st * .9), 39.5 + 3.5 * Math.sin(.75 * st + 2)]; let up = 0;
  for (let j = 0; j < 15; j++) { const d = j * .07, b = A.s === 1 ? ease((st - d) / 1.2) * (1 - ease((st - 5.6 - d * 2) / 2.2)) : 0, p = perch[j], o = [C[0] + Math.cos(j * 2.4 + st * 1.9) * 1.7, C[1] + Math.sin(j * 1.3 + st * 2.3) * .7, C[2] + Math.sin(j * 2.4 + st * 1.9) * 1.7];
    const x = lerp(p[0], o[0], b), y = lerp(p[1], o[1], b), z = lerp(p[2], o[2], b), q = A.bp[j] || [x, y, z - 1]; let hd = Math.atan2(z - q[2], x - q[0]); if (b < .02) hd = 1.2 + j * 2.1; A.bp[j] = [x, y, z]; up = Math.max(up, b);
    bird(x, y, z, hd, b > .02 ? t * 17 + j : null, j === 0 ? 1.3 : 1.5, j === 0 ? .45 * sst(0, .15, t - A.sing) * (1 - sst(.5, .8, t - A.sing)) : 0); }
  // two ducks leave the water at the same moment
  if (A.s === 1 && st > .4 && st < 4.5) for (let k = 0; k < 2; k++) { const u = st - .4 - k * .2; if (u < 0) continue; const x = 26 + k * 1.3 + u * 3, z = 38.6 + k * 1.2 + u * 1.5, y = BY + .12 + Math.max(0, u - 1.1) * 1.3, w = Math.sin(t * 22 + k) * .8;
    M.box(x, y, z, .4, .16, .18, [.45, .36, .26], -.46); M.box(x + .2, y + .08, z + .1, .12, .12, .12, k ? [.4, .32, .22] : [.1, .35, .22], -.46); for (const d of [-1, 1]) M.box(x - .09 * d, y + .05 + w * .06, z + .18 * d, .2, .03, .3, [.5, .45, .4], -.46, d * w);
    if (u < 1.3) for (let q = 0; q < 5; q++) G.pt(x - q * .3, BY + .08, z - q * .15, .45, .9, .95, 1, .7 * (1 - q / 5)); }
  const want = up > .05 ? C : [28, y0 + 2.3, 36.5]; for (let k = 0; k < 3; k++) A.l[k] += (want[k] - A.l[k]) * Math.min(1, dt * 2.6);
  M.box(ex - .7, y0 + 1.1, ez + 2.1, .1, 2.3, .1, [.34, .25, .16]);
  M.box(ex, y0 + 1.42, ez - .1, 2.6, .12, 2.2, WOOD); for (const dx of [-1.2, 1.2]) for (const dz of [-1.1, .9]) M.box(ex + dx, y0 + .9, ez + dz, .12, 1.8, .12, [.3, .21, .13]); M.box(ex, y0 + 2.02, ez + .95, 2.6, .08, .08, WOOD); M.box(ex, y0 + 1.7, ez + .95, 2.6, .06, .06, WOOD);   // the viewing deck and its rail
  eye(ex, y0 + 2.6, ez, A.l[0], A.l[1], A.l[2]);
  if (A.clap !== undefined && t - A.clap < .35) { const c = Math.min(1, (t - A.clap) / .08), o = .16 * (1 - c) + .16 * sst(.12, .35, t - A.clap); for (const d of [-1, 1]) { const p = vs(d * (.05 + o), -.2, .5); M.box(p[0], p[1], p[2], .09, .16, .12, SKIN, -Math.atan2(F[2], F[0])); } }
}

// ---------- 四月 踢球: open play. A ball is played to you, defenders close, and you have as long as it stays under your foot.
// Where the foot meets the ball decides the bend and the height, the pull decides the pace, and when you let go decides the rest: a ball met early is pulled back the way it came, a ball met late is pushed on
const KP = { g: 6, side: .42, lift: .18, dip: .08, drag: .026 };
const KG = { GX: 49.9, GW: 1.4, GH: 1.12, SX: 43.9, rz: .7, rx: .8, tz: 1.5, ta: .1, cz: .22, dv: 1.55, ds: .95, dr: .19, dh: .92, kv: 1.3, kt: .26, kr: .28, kset: .25 };   // goal line, half width and height of the goal mouth; the spot you strike from; your reach; how far a mistimed ball moves the contact point and the aim, and how much of its own motion it keeps; defenders' run and shuffle, how wide and tall they block; keeper's pace, wait, reach, and how far he follows the ball across
// the ways the ball comes, easiest first: a from, b through (it rolls on if you leave it), v pace, d how fast it slows; pr the man who runs at you (his bearing off the line to goal, how far off he starts, how long he waits);
// D the two who guard the lanes (where each stands, the point on the goal line he goes to cover, and how long he is slow to move: one is in his lane from the start, the other has to get across, and the side he has left is the side to shoot at while it lasts)
const PLAYS = [
  { n: '回做', a: [46.6, 70.5], b: [43.9, 70], v: 3, d: 1.6, pr: [-.55, 3.7, .3], D: [[47.4, 69.6, 69.3, 0], [48.4, 71.9, 70.7, .5]] },
  { n: '倒三角', a: [49.2, 67], b: [43.9, 70.1], v: 4.2, d: .8, pr: [.55, 3.7, .1], D: [[48.3, 68.5, 69.3, .3], [48.8, 69.2, 70.6, .45]] },
  { n: '左路横传', a: [46.9, 66], b: [43.9, 70.15], v: 3.6, d: .7, pr: [.55, 3.7, 0], D: [[47.4, 69.6, 69.3, 0], [48.4, 69.6, 70.75, .75]] },
  { n: '倒三角', a: [49.2, 73], b: [43.9, 69.9], v: 4.2, d: .8, pr: [-.55, 3.7, .1], D: [[48.3, 71.5, 70.7, .3], [48.8, 70.8, 69.4, .45]] },
  { n: '右路横传', a: [46.9, 74], b: [43.9, 69.85], v: 3.6, d: .7, pr: [-.55, 3.7, 0], D: [[47.4, 70.4, 70.7, 0], [48.4, 70.4, 69.25, .75]] }];
const OWN = [[45.2, 75.2], [44.6, 64.7], [40.2, 69.4], [39.9, 70.9], [38.6, 68.6], [38.4, 71.2], [37.9, 69.9]], FOE = [[47.5, 64.6], [47.3, 75.6], [40.6, 68.2], [39.8, 71.6], [38.9, 69.6], [38.2, 72.4]], KEEP = [.82, 1, .22];
// one step of the ball: gravity, drag that grows with the square of its pace, and the push that spin gives across the line of flight. Side spin bends it; back spin holds it up; a ball wrapped round its side also dips a little, because the foot that wraps it tilts the axis
function ballStep(b, h) { const sp = Math.hypot(b.v[0], b.v[1], b.v[2]), hz = Math.hypot(b.v[0], b.v[2]) || 1e-6, nx = -b.v[2] / hz, nz = b.v[0] / hz;
  b.v[0] += (nx * b.s * KP.side - b.v[0] * KP.drag) * sp * h; b.v[2] += (nz * b.s * KP.side - b.v[2] * KP.drag) * sp * h; b.v[1] += ((b.k * KP.lift - Math.abs(b.s) * KP.dip - b.v[1] * KP.drag) * sp - KP.g) * h;
  b.p[0] += b.v[0] * h; b.p[1] += b.v[1] * h; b.p[2] += b.v[2] * h; b.s *= 1 - .18 * h; b.k *= 1 - .35 * h; }
// the strike. c is where the foot meets the ball, seen from behind: c[0] right of centre bends it left (and starts it a little right, outside its own bend), left bends it right; c[1] low lofts it with back spin, high keeps it down. f is how cleanly it was met
function strike(c, aim, pw, turn, f) { const v0 = lerp(5.8, 11.2, pw) * (f || 1), el = lerp(.42, .04, (cl(c[1], -1, 1) + 1) / 2) * (.82 + .18 * pw), a = aim + c[0] * .04;
  return { v: [v0 * Math.cos(el) * Math.cos(a), v0 * Math.sin(el), v0 * Math.cos(el) * Math.sin(a)], s: cl(-c[0] + (turn || 0) * .9, -1, 1), k: cl(-c[1] * .9, -1, 1) }; }
function kick() {
  const y = gy(44.5, 70), t = A.t, dt = A.dt, GX = KG.GX, GW = KG.GW, GH = KG.GH, SX = KG.SX, EX = SX - 2.1, R = .13, KX = GX - .45;
  const setup = () => { const P = PLAYS[A.n % 5], j = hash2(A.n, 17) - .5, dx = P.b[0] - P.a[0], dz = P.b[1] + j * .12 - P.a[1], l = Math.hypot(dx, dz), v = P.v * (1 + j * .06); A.P = P; A.pv = [dx / l * v, dz / l * v];
    A.b = { p: [P.a[0], y + R, P.a[1]], v: [0, 0, 0], s: 0, k: 0 }; A.D = [[SX + Math.cos(P.pr[0]) * P.pr[1], 70 + Math.sin(P.pr[0]) * P.pr[1]]].concat(P.D).map(d => ({ p: [d[0], d[1]], h: [d[0], d[1]], g: d[2], w: d[3] || 0, j: -9 })); A.trk = [P.a[0], P.a[1]];
    A.kz = 70 + cl((P.a[1] - 70) * KG.kset, -.35, .35); A.k0 = A.kz; A.was = 0; A.res = null; A.kc = null; A.q = null; A.c0 = [0, 0]; A.pad = { cx: 0, cy: 0, pw: 0, on: 0 }; A.gh = !A.touched ? { c: [0, 0], aim: 0, pw: 0 } : null;
    A.hud = '第' + cn(A.n + 1) + '球 · ' + P.n + (A.goals ? '　已进' + cn(A.goals) + '球' : ''); A.hint = '按住球，向球门拖；球到脚下松手'; };
  if (first('i')) { A.look = false; A.dur = 90; A.n = 0; A.goals = 0; A.net = 0; A.lx = GX - .3; A.lz = 70; A.ly = -.2; A.touched = 0; sfx('whistle'); setup(); }
  const b = A.b, P = A.P, D = A.D;
  const off = () => [b.p[2] - 70, b.p[0] - SX, b.p[1] - y - R], can = o => Math.abs(o[0]) < KG.rz && Math.abs(o[1]) < KG.rx && o[2] < .8;
  const hand = () => { const pr = LF.padRect, Q = GS.path || []; let c = [0, 0]; if (pr) { const ux = (GS.px0 - pr.x) / pr.r, uy = (pr.y - GS.py0) / pr.r, l = Math.hypot(ux, uy); if (l < 1.3) { const f = l > 1 ? 1 / l : 1; c = [ux * f * .95, uy * f * .95]; } }
    let turn = 0; const n = Q.length; if (n > 5) { const q = Math.floor(n / 3), a1 = Math.atan2(Q[q][0] - Q[0][0], -(Q[q][1] - Q[0][1])), a2 = Math.atan2(Q[n - 1][0] - Q[n - 1 - q][0], -(Q[n - 1][1] - Q[n - 1 - q][1])); turn = cl(Math.atan2(Math.sin(a2 - a1), Math.cos(a2 - a1)), -1, 1); }
    return { c: c, aim: cl(Math.atan2(GS.dx, -GS.dy) * .7, -.6, .6), pw: cl((Math.hypot(GS.dx, GS.dy) - .03) / .3, 0, 1), turn: turn, up: GS.dy < -.03 }; };
  // the foot meets a moving ball: where the ball is when you let go moves the contact point (a ball not yet arrived is met on its near side) and sprays the aim the same way; a ball too far in front is got under, one too close is topped; a ball far from the foot costs pace; and the shot keeps some of the ball's own motion
  const meet = H => { const o = off(), c = [cl(H.c[0] - o[0] / KG.tz, -1, 1), cl(H.c[1] - o[1] / 1.2 - o[2] * .45, -1, 1)], q = (1 - sst(.3, .78, Math.hypot(o[0], o[1] * .8))) * (1 - sst(.4, .8, o[2])), ce = Math.min(1, Math.hypot(c[0], c[1]));
    const L = strike(c, H.aim + o[0] * KG.ta, Math.max(.18, H.pw), H.turn, (.7 + .3 * q) * (1 - .14 * ce * ce)); L.v[0] += b.v[0] * .15; L.v[2] += b.v[2] * KG.cz; L.v[1] += Math.max(0, b.v[1]) * .2 + o[2] * .35; L.c = c; L.pw = H.pw; return L; };
  const say = L => { const n10 = Math.max(1, Math.round(L.pw * 10)); return (n10 >= 10 ? '十' : cn(n10)) + '成力 · ' + (L.c[0] > .3 ? '内脚背' : L.c[0] < -.3 ? '外脚背' : '正脚背') + ' · ' + (L.s > .25 ? '右弧' : L.s < -.25 ? '左弧' : '直') + ' · ' + (L.c[1] < -.35 ? '吊高' : L.c[1] > .35 ? '压低' : '半高'); };
  const shoot = L => { A.fx = [b.p[0], b.p[2]]; b.v = L.v; b.s = L.s; b.k = L.k; A.res = null; A.kt = 0; A.kc = L.c; A.bn = 0; A.k0 = A.kz; A.q = null;
    A.zc = b.p[2] + L.v[2] * (GX - b.p[0]) / Math.max(1, L.v[0]);   // the keeper reads the strike once: where a straight ball would arrive. One that bends leaves him short
    A.kw = KG.kt + (D.some(d => { const ax = KX - b.p[0], az = A.kz - b.p[2], u = cl(((d.p[0] - b.p[0]) * ax + (d.p[1] - b.p[2]) * az) / (ax * ax + az * az), 0, 1); return Math.hypot(b.p[0] + ax * u - d.p[0], b.p[2] + az * u - d.p[1]) < .3; }) ? .12 : 0) + (Math.abs(L.s) > .45 ? .06 : 0);
    D.forEach((d, k) => { if (k && L.v[1] > 1.8) { const tt = (d.p[0] - b.p[0]) / Math.max(1, L.v[0]); if (Math.abs(b.p[2] + L.v[2] * tt - d.p[1]) < .35) d.j = t + tt - .17; } });   // a guard jumps only for a rising ball coming at him
    go(2); A.hint = ''; A.hud = say(L); A.pad.on = 0; A.pad.cx = L.c[0]; A.pad.cy = L.c[1]; A.shk = .03 + .03 * L.pw; sfx('thud', .55 + .45 * L.pw); };
  const tall = (d, k) => k === 0 && d.sl ? .45 : KG.dh + (t > d.j && t < d.j + .35 ? .12 : 0), wide = (d, k) => k === 0 && d.sl ? .3 : KG.dr;
  // where a strike would cross the goal line if nobody moved again: for the kicks the scene takes by itself
  const fore = L => { const g = { p: b.p.slice(), v: L.v.slice(), s: L.s, k: L.k }; for (let q = 0; q < 220; q++) { const px = g.p[0], pz = g.p[2], py = g.p[1]; ballStep(g, .01); if (g.p[1] < y + R) { g.p[1] = y + R; g.v[1] = Math.abs(g.v[1]) * .45; } const tq = Math.min(q * .01, .3) * .5; for (let k = 0; k < D.length; k++) if (Math.hypot(g.p[0] - D[k].p[0] - (D[k].vx || 0) * tq, g.p[2] - D[k].p[1] - (D[k].vz || 0) * tq) < wide(D[k], k) + .07 && g.p[1] < y + tall(D[k], k) + .12) return null; if (g.p[0] >= GX) { const f = (GX - px) / (g.p[0] - px); return [lerp(pz, g.p[2], f), lerp(py, g.p[1], f) - y]; } } return null; };
  const lose = m => { A.res = 'lost'; A.rt = t; A.hud = m; A.hint = ''; A.pad.on = 0; A.q = null; go(3); };
  // defenders: the first runs at the spot from the flank and goes to ground as he arrives; the other two go to stand between the spot and their part of the goal, leaning a little the ball's way. The keeper follows the ball across his line
  const defend = f => { A.trk[0] += (b.p[0] - A.trk[0]) * Math.min(1, dt * 3.2); A.trk[1] += (b.p[2] - A.trk[1]) * Math.min(1, dt * 3.2);
    D.forEach((d, k) => { let tx, tz, sp; if (k === 0) { tx = SX; tz = 70; sp = A.s === 1 && st < P.pr[2] ? 0 : KG.dv; d.sl = Math.hypot(d.p[0] - SX, d.p[1] - 70) < 1.1; }
      else { tx = d.h[0]; tz = 70 + (d.g - 70) * (d.h[0] - SX) / (GX - SX) + (A.trk[1] - 70) * .08; sp = A.s === 1 && st < d.w ? 0 : KG.ds; }
      const dx = tx - d.p[0], dz = tz - d.p[1], l = Math.hypot(dx, dz) || 1e-6, m = Math.min(l, sp * f * dt); d.p[0] += dx / l * m; d.p[1] += dz / l * m; d.vx = dx / l * Math.min(sp, l * 4); d.vz = dz / l * Math.min(sp, l * 4); d.hd = k === 0 ? Math.atan2(dz, dx) : Math.atan2(b.p[2] - d.p[1], b.p[0] - d.p[0]); d.mv = m / Math.max(dt, 1e-4); }); };
  let H = null, L = null;
  if (A.s === 0) { defend(0); if (GS.down) { const H0 = hand(); A.touched = 1; A.gh = null; A.c0 = H0.c; A.pad.cx = H0.c[0]; A.pad.cy = H0.c[1]; A.pad.pw = H0.up ? H0.pw : 0; } if (st > .9) { b.v = [A.pv[0], 0, A.pv[1]]; sfx('thud', .35); go(1); } }
  else if (A.s === 1) { const sp0 = Math.hypot(b.v[0], b.v[2]); if (sp0 > 0) { const f = Math.max(0, sp0 - P.d * dt) / sp0; b.v[0] *= f; b.v[2] *= f; } b.p[0] += b.v[0] * dt; b.p[2] += b.v[2] * dt;
    defend(1); A.kz += cl(70 + cl((A.trk[1] - 70) * KG.kset, -.35, .35) - A.kz, -1.5 * dt, 1.5 * dt);
    const o = off(), ok = can(o), dS = Math.hypot(o[0], o[1]); if (ok && !A.was) { A.was = 1; sfx('tick', .5); } A.pad.on = ok ? 1 : 0;
    if (GS.down) { H = hand(); A.touched = 1; A.gh = null; L = meet(H); A.pad.cx = L.c[0]; A.pad.cy = L.c[1]; A.pad.pw = H.up ? H.pw : 0; if (H.up && H.pw > .04) A.hud = say(L); A.c0 = H.c; }
    else if (A.gh) { const G = A.gh, u = sst(.45, 1.2, st);   // nobody has touched it: a hand you cannot see takes the chance, so there is football to watch
      if ((dS < 1.6 || sp0 < .5) && (!G.set || (G.fr = (G.fr || 0) + 1) % 6 === 0)) { G.set = 1; let best = null, bd = -9, bad = null, wd = 9; for (let a = -.3; a <= .301; a += .03) for (const cx of [.45, 0, -.45]) { const C = meet({ c: [cx, .05], aim: a, pw: .9, turn: 0 }), z = fore(C); if (z && Math.abs(z[0] - 70) < GW - .2 && z[1] < GH - .15) { const dd = Math.abs(z[0] - A.kz), sc = Math.min(dd, 1) - Math.max(0, Math.abs(z[0] - 70) - GW + .5) * 3; if (sc > bd) { bd = sc; best = { c: [cx, .05], aim: a }; } if (dd < wd) { wd = dd; bad = { c: [cx, .05], aim: a }; } } }
        const pick = (A.n === 1 ? bad : best) || { c: [0, 0], aim: A.kz > 70 ? -.16 : .16 }; G.c = pick.c; G.aim = pick.aim; }   // it reads the gap again several times a second, as you would; on its second chance it shoots too near the keeper, so that not everything goes in
      G.pw = .9 * u; L = meet({ c: G.c, aim: G.aim, pw: Math.max(.2, G.pw), turn: 0 }); A.pad.cx = L.c[0]; A.pad.cy = L.c[1]; A.pad.pw = G.pw; H = { up: G.set && u > .3, pw: G.pw };
      if (G.set && u > .95 && ok && (dS < .2 || sp0 < .4 || (o[0] * b.v[2] + o[1] * b.v[0] > 0))) shoot(meet({ c: G.c, aim: G.aim, pw: .9, turn: 0 })); }
    else { A.pad.pw = 0; const c = meet({ c: A.c0, aim: 0, pw: .5, turn: 0 }).c; A.pad.cx = c[0]; A.pad.cy = c[1]; }   // the gold dot is where your foot would meet the ball if you struck now: it slides across as the ball comes through
    if (A.s === 1 && REL && REL.dy < -.04 && REL.len > .06) { const HH = hand(); if (ok) shoot(meet(HH)); else if (!A.was) { A.q = { H: HH, t: t }; } }   // let go a moment early and the swing still comes: the foot meets the ball as it arrives
    if (A.s === 1 && A.q) { if (ok) shoot(meet(A.q.H)); else if (t - A.q.t > .14) { A.q = null; A.hud = '早了，球还没到。'; sfx('swish', .5); } }
    if (A.s === 1) { const d0 = D[0]; if (Math.hypot(d0.p[0] - b.p[0], d0.p[1] - b.p[2]) < .5) { const ax = b.p[0] - d0.p[0], az = b.p[2] - d0.p[1], l = Math.hypot(ax, az) || 1; b.v = [-2.2 + ax / l, 1.2, (P.pr[0] > 0 ? -1 : 1) * 2.4]; sfx('thud', .5); lose(A.was ? '慢了，被断下。' : '被断下。'); } else if (A.was && !ok) lose('球滚过去了。'); else if (st > 6) lose('球没到脚下。'); } }
  else if (A.s === 2) { const n = Math.max(1, Math.ceil(dt / .01)), h = dt / n; defend(st < .3 ? .5 : 0);
    for (let q = 0; q < n; q++) { const px = b.p[0], py = b.p[1], pz = b.p[2]; ballStep(b, h);
      if (b.p[1] < y + R) { b.p[1] = y + R; if (b.v[1] < -.7) { b.v[1] *= -.45; b.v[0] *= .82; b.v[2] *= .82; b.s *= .5; if (A.bn++ < 3) sfx('thud', .3); } else { b.v[1] = 0; const hz = Math.hypot(b.v[0], b.v[2]), f = Math.max(0, hz - 2.4 * h) / (hz || 1); b.v[0] *= f; b.v[2] *= f; } }
      if (!A.res) for (let k = 0; k < D.length; k++) { const d = D[k]; if (Math.hypot(b.p[0] - d.p[0], b.p[2] - d.p[1]) < wide(d, k) && b.p[1] < y + tall(d, k)) { A.res = 'block'; A.bk = k; A.rt = t; b.v = [-Math.abs(b.v[0]) * .35, Math.abs(b.v[1]) * .3 + 1.2, b.v[2] * .3 + (b.p[2] - d.p[1]) * 3]; b.s = 0; sfx('thud', .6); break; } }
      if (!A.res && px < GX && b.p[0] >= GX) { const f = (GX - px) / (b.p[0] - px), z = lerp(pz, b.p[2], f), yh = lerp(py, b.p[1], f) - y, dz = Math.abs(z - 70); A.rt = t;   // the ball reaches the goal line
        if (dz < GW - .02 && yh < GH - .03) { const reach = KG.kr * (1 - .42 * sst(.45, 1.05, yh)) + .05; if (Math.abs(z - A.kz) < reach) { A.res = 'save'; b.v = [-Math.abs(b.v[0]) * .3, 1.4, (z - A.kz) * 4]; b.s = 0; sfx('thud', .7); } else { A.res = 'goal'; A.goals++; A.net = 1; b.v[0] *= .22; b.v[2] *= .22; b.v[1] *= .3; b.s = 0; sfx('net'); sfx('cheer'); } }
        else if ((dz < GW + .18 && yh < GH + .18) && (dz >= GW - .02 || yh >= GH - .03)) { A.res = 'post'; b.v[0] = -Math.abs(b.v[0]) * .55; if (dz < GW - .02) b.v[1] = Math.abs(b.v[1]) * .5 + .5; b.s = 0; sfx('ting'); }
        else A.res = yh >= GH && dz < GW + .18 ? 'over' : 'wide'; if (A.res !== 'goal') sfx('cheer', .5); }
      if (A.res === 'goal' && b.p[0] > GX + .5) { b.p[0] = GX + .5; b.v[0] = 0; b.v[2] *= .5; } }
    if (!A.res && (Math.hypot(b.v[0], b.v[2]) < .25 || st > 4.5)) { A.res = 'short'; A.rt = t; }
    if (A.res && first('say' + A.n)) A.hud = { goal: '进了。', save: '门将扑住。', post: '中柱。', wide: '偏了。', over: '高了。', block: '被后卫挡下。', short: '没踢实。' }[A.res];
    if (!A.res) { A.kt += dt; if (A.kt > A.kw) A.kz = cl(A.kz + cl(A.zc - A.kz, -KG.kv * dt, KG.kv * dt), 70 - GW + .15, 70 + GW - .15); }
    if (A.res && t - A.rt > 1.6) go(3); }
  else if (A.s === 3) { if (A.res === 'lost') { b.p[0] += b.v[0] * dt; b.p[2] += b.v[2] * dt; b.v[1] -= KP.g * dt; b.p[1] = Math.max(y + R, b.p[1] + b.v[1] * dt); b.v[0] *= 1 - dt; b.v[2] *= 1 - dt; defend(.5); }
    if (st > (A.res === 'lost' ? 1.6 : 1)) { A.n++; if (A.n >= (A.touched ? 5 : 3) || t > 78) { go(4); A.look = true; A.pad = null; A.hud = '昼则蹴鞠方酣，二十二人，喧呼越巷。'; sfx('cheer', .6); end(5.5); } else { setup(); go(0); } } }
  else { const a = st * .9; b.p = [45 + Math.cos(a) * 2.2, y + R + Math.abs(Math.sin(st * 3)) * .25, 70 + Math.sin(a * 1.3) * 1.6]; }
  A.net *= Math.exp(-dt * 3);
  const party = (A.s === 2 || A.s === 3) && A.res === 'goal', bx = b.p[0], bz = b.p[2], fly = A.s === 2 && !A.res, NET = [.93, .93, .93];
  // the net behind the pitch's own posts; the far players of both sides; whoever played the ball in; the three who close on you, in blue against the brick; the keeper in bright yellow
  for (let k = 0; k < 8; k++) { const z = 70 - GW + .05 + k * (GW * 2 - .1) / 7; M.box(GX + .55 + A.net * .3 * Math.exp(-Math.abs(z - bz) * 2), y + GH / 2, z, .03, GH, .03, NET); } for (let k = 1; k < 4; k++) M.box(GX + .55 + A.net * .15, y + k * GH / 4, 70, .03, .03, GW * 2, NET); for (const z of [70 - GW, 70 + GW]) M.box(GX + .28, y + GH + .02, z, .55, .03, .03, NET);
  FOE.forEach((p, k) => { const px = p[0] + Math.sin(t * .8 + k) * .22, pz = p[1] + Math.cos(t * .7 + k * 2) * .2; if (Math.hypot(px - EX, pz - 70) > 1.2) person(px, pz, SHIRT[1], .9, y, Math.atan2(bz - pz, bx - px)); });
  OWN.forEach((p, k) => { let px = p[0] + Math.sin(t * .7 + k * 3) * .22, pz = p[1] + Math.cos(t * .8 + k) * .2; if (party && k < 2) { const u = ease((t - A.rt) / 1.2); px = lerp(px, EX + 2.3 + k * .5, u); pz = lerp(pz, 68.7 + k * 2.6, u); cheerer(px, pz, SHIRT[0], .9, y, Math.atan2(70 - pz, EX - px), k); return; } if (Math.hypot(px - EX, pz - 70) > 1.2) person(px, pz, SHIRT[0], .9, y, Math.atan2(bz - pz, bx - px)); });
  if (A.s < 4 && P) { const l = Math.hypot(A.pv[0], A.pv[1]), ux = A.pv[0] / l, uz = A.pv[1] / l, away = A.s === 0 ? 0 : ease((A.s === 1 ? st : 9) / 1.2), mid = Math.abs(P.a[1] - 70) < 1; person(P.a[0] - ux * .45 + away * (mid ? .5 : -.3), P.a[1] - uz * .45 + away * (mid ? 2.2 : (P.a[1] > 70 ? .5 : -.5)), SHIRT[0], .95, y, Math.atan2(uz, ux)); }
  if (A.s < 4) D.forEach((d, k) => { const up = t > d.j && t < d.j + .35 ? Math.sin((t - d.j) / .35 * Math.PI) * .14 : 0, run = Math.min(1, (d.mv || 0) / 1.5) * Math.abs(Math.sin(t * 9 + k)) * .05;
    if (k === 0 && d.sl) { const c = Math.cos(d.hd), n = Math.sin(d.hd); M.box(d.p[0], y + .2, d.p[1], .62, .26, .34, SHIRT[1], -d.hd, 0, -.25); M.box(d.p[0] + c * .5, y + .12, d.p[1] + n * .5, .5, .14, .16, PANTS, -d.hd); M.box(d.p[0] - c * .36, y + .42, d.p[1] - n * .36, .2, .2, .2, SKIN, -d.hd); M.box(d.p[0], y + .015, d.p[1], 1, .02, .5, SHADOW, -d.hd); }   // he goes to ground: low and long, so a ball lifted over him gets by
    else person(d.p[0], d.p[1], SHIRT[1], 1, y + up + run, d.hd || Math.PI); });
  if (A.s < 4) { const dv = A.s === 2 || (A.s === 3 && A.res !== 'lost') ? cl(Math.abs(A.kz - A.k0) / .4, 0, 1) : 0, sd = A.kz > A.k0 ? 1 : -1;
    if (dv < .3) person(KX, A.kz, KEEP, .95, y, Math.PI); else { M.box(KX, y + .56 - dv * .16, A.kz, .22, .6, .34, KEEP, 0, sd * dv * .95); M.box(KX, y + .2, A.kz - sd * .2 * dv, .2, .4, .3, PANTS, 0, sd * dv * .7); M.box(KX, y + .96 - dv * .32, A.kz + sd * .32 * dv, .22, .22, .22, SKIN); M.box(KX, y + .92 - dv * .26, A.kz + sd * (.36 + .28 * dv), .1, .1, .36, [.96, .96, .92]); M.box(KX, y + .015, A.kz, .3, .02, .7, SHADOW); } }
  const spin = fly ? t * (6 + 9 * Math.abs(b.s)) * (b.s < 0 ? -1 : 1) : A.s === 1 ? -t * 5 : 0, tumble = fly ? -t * 7 * (b.k || .4) : A.s === 1 ? t * 6 : 0;
  M.box(bx, y + .015, bz, .26, .02, .26, SHADOW); M.box(bx, b.p[1], bz, .26, .26, .26, WHITE, spin, tumble); M.box(bx, b.p[1], bz, .27, .09, .09, [.1, .1, .12], spin, tumble);
  if (A.s === 1 && A.pad) { const on = A.pad.on, dS = Math.hypot(bx - SX, bz - 70), r = on ? .34 : cl(dS, .34, 2.4), n = on ? 10 : 14; for (let k = 0; k < n; k++) { const a = k / n * TAU + t * (on ? 2.5 : .6); G.pt((on ? bx : SX) + Math.cos(a) * r, y + .04, (on ? bz : 70) + Math.sin(a) * r, on ? .12 : .08, 1, on ? .85 : .95, on ? .25 : .8, on ? 1 : .45); }   // a ring on the grass that closes on the spot as the ball comes, and turns gold round the ball while it is within reach
    if (on) { const fl = Math.hypot(F[0], F[2]) || 1, fx = F[0] / fl, fz = F[2] / fl; G.pt(bx - fx * R * 1.3 - fz * A.pad.cx * R, b.p[1] + A.pad.cy * R, bz - fz * R * 1.3 + fx * A.pad.cx * R, .1, 1, .8, .15, 1); } }   // and on the ball itself, where the foot will meet it
  if (L && H && H.up && H.pw > .04 && A.pad.on) { const g = { p: b.p.slice(), v: L.v.slice(), s: L.s, k: L.k }; for (let k = 0; k < 64; k++) { ballStep(g, .0125); if (g.p[1] < y + R) { g.p[1] = y + R; g.v[1] = Math.abs(g.v[1]) * .45; } if (g.p[0] > GX - .9) break; if (k % 5 === 4) { const a = 1 - sst(GX - 2.9, GX - .9, g.p[0]) * .75; G.pt(g.p[0], g.p[1], g.p[2], .2, 1, .97, .8, a); M.box(g.p[0], y + .012, g.p[2], .09, .02, .09, [.08, .22, .08]); } } }   // the flight if you let go now, most of the way to goal, each point with its shadow on the grass; it swings as the ball rolls through
  if (A.s === 2 && st < .22 && A.kc && A.fx) { for (let k = 0; k < 5; k++) M.box(A.fx[0] + .2 + st * 3 * hash2(k, 31), y + .1 + st * 2.4 * hash2(k, 32) - st * st * 5, A.fx[1] + (hash2(k, 33) - .5) * st * 3, .07, .04, .07, [.3, .62, .25]); M.box(A.fx[0] - .3 + st * 1.8, y + .1 + .1 * (A.kc[1] + 1), A.fx[1] + A.kc[0] * .13, .32, .13, .13, [.12, .12, .14], A.kc[0] * .5); }   // your boot, coming through on the side it met the ball
  { const near = A.s === 1 ? sst(2.8, 1, Math.hypot(bx - SX, bz - 70)) : 1, w = A.s <= 1 ? lerp(.5, .2, near) : 0, tx = A.s === 2 ? GX - .3 : lerp(GX - .3, bx, w * .9), tz = A.s <= 1 ? lerp(70, bz, w) : A.s < 4 ? lerp(70, bz, .6) : 70, ty = fly ? cl((b.p[1] - y) * .5, .1, 1.1) : party ? .6 : -.2;
    A.lx += (tx - A.lx) * Math.min(1, dt * 4); A.lz += (tz - A.lz) * Math.min(1, dt * 4); A.ly += (ty - A.ly) * Math.min(1, dt * 4); }
  eye(EX, y + 1.28, 70, A.lx, y + A.ly, A.lz);
}

// ---------- 五月 抛帽: commencement on the stadium grass, the halls and the bell tower beyond
function capsUp() {
  const ex = 40.9, ez = 70, y = gy(44, 70), t = A.t, dt = A.dt, GOLD = [.95, .78, .25];
  if (first('i')) { A.hint = '向上拖：抛帽'; A.look = false; A.pw = .8; A.pit = 0; }
  if (A.s === 0 && ((REL && REL.dy < -.05) || st > 6.5)) { A.pw = REL ? cl(REL.len / .3, .55, 1) : .8; go(1); sfx('swish'); A.hint = ''; }
  if (A.s === 1) { if (st > .4 && first('ch')) sfx('cheer'); for (let k = 0; k < 3; k++) if (st > 1 + k * .65 && first('bl' + k)) sfx('bell'); if (st > 4.4) { go(2); A.look = true; A.hud = '是月学子毕业，抛冠于空，各散四方。'; end(8); } }
  A.pit += ((A.s === 1 && st < 2.5 ? 1 : 0) - A.pit) * Math.min(1, dt * 2.4); eye(ex, y + 1.05, ez, ex + 4, y + .95 + A.pit * 3.4, ez);
  const DIR = [[1, .5], [-.3, 1], [.2, -1], [1, -.4]];
  for (let k = 0; k < 30; k++) { let x = 43.2 + (k % 6) * .82 + hash2(k, 211) * .3, z = 67.5 + Math.floor(k / 6) * 1.05 + hash2(k, 212) * .4; const x0 = x, z0 = z; let hd = Math.atan2(ez - z, ex - x) + (hash2(k, 213) - .5) * 1.5, wk = false;
    if (A.s === 2) { const u = Math.max(0, st - .6 - hash2(k, 214) * 2.2), D = DIR[k % 4], dl = Math.hypot(D[0], D[1]); x += D[0] / dl * u * 1.25; z += D[1] / dl * u * 1.25; if (u > 0) { hd = Math.atan2(D[1], D[0]); wk = true; } }
    const s = .92, jump = A.s === 1 && st > .3 && st < 2.6 ? Math.abs(Math.sin(t * 7 + k)) * .12 : 0; person(x, z, BLK, s, y + jump, wk ? hd : undefined); M.box(x, y + jump + .34 * s, z, .36 * s, .5 * s, .31 * s, [.07, .07, .09]);   // the gown
    const tk = A.s === 1 ? st - .35 - hash2(k, 215) * .5 : A.s === 2 ? 9 : -1, H = 3 + 3 * hash2(k, 216), T = 1.15 + .4 * hash2(k, 217);   // each cap: up, a turn in the air, down onto the grass
    if (tk < 0) { M.box(x, y + 1.07 * s, z, .3, .035, .3, BLK, k); M.box(x + .11, y + 1.0 * s, z + .11, .03, .1, .03, GOLD); }
    else { const u = Math.min(1, tk / (2 * T)), cx = x0 + (hash2(k, 218) - .5) * 1.5 * u, cz = z0 + (hash2(k, 219) - .5) * 1.5 * u, cy = y + (u < 1 ? 1.07 + H * (4 * u * (1 - u)) : .03); M.box(cx, cy, cz, .38, .04, .38, BLK, u < 1 ? tk * 9 : k, u < 1 ? tk * 7 : 0); if (u < 1) M.box(cx + .13, cy - .07, cz + .13, .035, .12, .035, GOLD); } }
  // your own cap, in your hand and then in the air
  if (A.s === 0) { const p = vs(.2, -.27 + (GS.down ? cl(-GS.dy, 0, .3) * .5 : 0), .6); M.box(p[0], p[1], p[2], .3, .035, .3, BLK, .4); M.box(p[0] + .02, p[1] - .09, p[2] + .06, .1, .12, .1, SKIN); M.box(p[0] + .1, p[1] - .05, p[2] + .08, .025, .09, .025, GOLD); }
  else if (A.s === 1) { const u = Math.min(1, st / 3), cy = y + .7 + 6.4 * A.pw * 4 * u * (1 - u), cx = ex + .8 + u * 1.5; if (u < 1) { M.box(cx, cy, ez + .2, .38, .04, .38, BLK, st * 10, st * 8); M.box(cx + .1, cy - .06, ez + .3, .03, .1, .03, GOLD); } else M.box(cx, y + .03, ez + .2, .38, .04, .38, BLK, 1); }
  else M.box(ex + 2.3, y + .03, ez + .2, .38, .04, .38, BLK, 1);
}

// ---------- 六月 聚萤: hold, and they come to your hands; let go, and the field is full of them
function gather() {
  const ex = 62, ez = 27.5, y = gy(ex, ez), t = A.t, dt = A.dt, NF = 110;
  if (first('i')) { A.hint = '按住：拢萤'; A.look = true; A.c = new Float32Array(NF); A.held = 0; A.hand = 0; A.h = []; const o = [];
    for (let k = 0; k < NF; k++) { const a = hash2(k, 221) * TAU, r = 1.4 + 15 * hash2(k, 222) * hash2(k, 223); A.h.push([ex - 6.5 + Math.cos(a) * r, y + .3 + hash2(k, 224) * 2.2, ez + Math.sin(a) * r * .9]); o.push(k); }
    o.sort((p, q) => Math.hypot(A.h[p][0] - ex, A.h[p][2] - ez) - Math.hypot(A.h[q][0] - ex, A.h[q][2] - ez)); A.rank = new Float32Array(NF); o.forEach((k, i) => { A.rank[k] = i; }); }
  eye(ex, y + 1.05, ez, ex - 7, y + 1.0, ez);
  const hold = A.s === 0 && (GS.down ? GS.t > .12 : (A.idle > 5.5 && A.held < 6));
  if (A.s === 0) { if (hold) { A.held += dt; if (first('pf')) sfx('puff', .4); } else if (A.held > 1.4) { go(1); A.hint = ''; sfx('swish', .5); end(9); } }
  A.hand += ((hold ? 1 : 0) - A.hand) * Math.min(1, dt * 4);
  const cup = vs(0, -.3, .78); let n = 0;
  for (let k = 0; k < NF; k++) { const want = hold && A.held * 17 > A.rank[k] ? 1 : 0; A.c[k] += (want - A.c[k]) * Math.min(1, dt * (want ? 1.6 : A.s ? 3.2 : .8)); const c = ease(A.c[k]); if (A.c[k] > .6) n++;
    const h = A.h[k], hx = h[0] + Math.sin(t * .5 + k) * .5, hy = h[1] + Math.sin(t * .8 + k * 2) * .25 + (A.s ? Math.min(2, st * .5) * hash2(k, 226) : 0), hz = h[2] + Math.cos(t * .45 + k * 3) * .5, rr = .1 + .2 * hash2(k, 225);
    const b = Math.pow(Math.max(0, Math.sin(t * (1.5 + hash2(k, 227)) + k * 1.9)), 3);
    const fx = lerp(hx, cup[0] + Math.cos(t * 2 + k) * rr, c), fy = lerp(hy, cup[1] + Math.sin(t * 3.1 + k) * rr * .6, c), fz = lerp(hz, cup[2] + Math.sin(t * 2 + k) * rr, c);
    G.pt(fx, fy, fz, Math.max(.03, Math.hypot(fx - EYE[0], fy - EYE[1], fz - EYE[2]) * .05), .8, 1, .35, lerp(b, .5 + .5 * b, c)); }
  if (A.s === 0) A.hud = n > 0 ? cn(n) : ''; else { A.hud = st < 1.3 ? A.hud : '余数之不能尽，亦不欲尽。';   // let go: the whole field answers, by the thousand
    const f = ease(st / 2.5); for (let k = 0; k < 420; k++) { const x = ex - 4 + (hash2(k, 231) - .6) * 70, z = ez + (hash2(k, 232) - .5) * 70; G.pt(x + Math.sin(t * .4 + k) * .6, gy(x, z) + .3 + hash2(k, 233) * 4.5, z, cl(Math.hypot(x - ex, z - ez) * .05, .15, 1.3), .8, 1, .35, f * Math.pow(Math.max(0, Math.sin(t * (1.3 + hash2(k, 234)) + k * 2.3)), 3)); } }
  if (A.hand > .02) for (const d of [-1, 1]) { const p = vs(d * .13, -.7 + .32 * A.hand, .72); M.box(p[0], p[1], p[2], .11, .05, .16, SKIN, -Math.atan2(F[2], F[0]), 0, 0); }
  for (let k = 0; k < 16; k++) { const x = ex - 3.2 - hash2(k, 241) * 7, z = ez + (hash2(k, 242) - .5) * 11, w = .25 + hash2(k, 243) * .4; for (let q = 0; q < 3; q++) M.box(x + (q - 1) * .1, gy(x, z) + w * .5, z, .05, w, .14, [.04, .09, .05], k + q, 0, (q - 1) * .45); }   // grass and brush, dark against the last light
  for (let k = 0; k < 7; k++) { const z = 14 + fr(t * .06 + k / 7) * 26, x = 43.6 + Math.sin(z * .3) * .6, yy = gy(x, z) + .8, on = hash2(Math.floor(z * 1.6), 9) > .28 ? 1 : .15; G.pt(x, yy, z, 1.7, 1, .97, .85, .9 * on); G.pt(x, yy - .1, z - .9, 1, 1, .15, .1, .6 * on); }   // riders coming home through the woods, lamps in a line
}

// ---------- 七月 漂流: down the river on a tube, under the bridge, past the children on the pier
let RU = null;
function float() {
  const WY = LF.kit.WY(), t = A.t, dt = A.dt, PX = 103.5, PZ = 89;
  if (!RU) { const near = (x, z) => { let b = 0, bd = 1e9; RIV.forEach((p, k) => { const d = Math.hypot(p[0] - x, p[1] - z); if (d < bd) { bd = d; b = k; } }); return b / (RIV.length - 1); }; RU = [near(111.5, 77.5), near(101.5, 97.5)]; }
  if (first('i')) { A.hint = '左右拖：划水'; A.look = false; A.off = -1; A.vo = 0; A.lw = 0; A.spin = 0; A.sp = []; A.ps = 0; A.jt = [-1, -1, -1]; sfx('splash', .4); }
  const u = lerp(RU[0], RU[1], Math.min(1, t / 21)), sx = GS.down ? cl(GS.dx * 4, -1, 1) : Math.sin(t * .5) * .12;
  A.vo += (sx * 2.2 - A.vo) * Math.min(1, dt * 2.5); A.off = cl(A.off + A.vo * dt, -3, 1.1); A.spin += (sx * .5 - A.spin) * Math.min(1, dt * 1.5);
  const sgn = Math.abs(sx) > .25 && GS.down ? Math.sign(sx) : 0; if (sgn && sgn !== A.ps) sfx('splash', .35); A.ps = sgn;
  const q = path(RIV, u, A.off), q2 = path(RIV, u + .02, A.off * .5), hd = Math.atan2(q2[1] - q[1], q2[0] - q[0]) + A.spin * .6, ex = q[0], ez = q[1];
  { const dp = Math.hypot(ex - PX, ez - PZ), ahead = (PX - ex) * Math.cos(hd) + (PZ - ez) * Math.sin(hd), want = dp < 10 && ahead > .6 && !(A.jt[2] > 0 && t - A.jt[2] > 2.2) ? .7 : 0; A.lw += (want - A.lw) * Math.min(1, dt * 1.6);
    eye(ex, WY + .64 + Math.sin(t * 1.7) * .03, ez, lerp(ex + Math.cos(hd) * 5, PX + 1.2, A.lw), WY + .5 + .35 * A.lw, lerp(ez + Math.sin(hd) * 5, PZ - .2, A.lw)); }
  // your own tube, your shins and your toes
  for (const a of [-1.05, -.52, 0, .52, 1.05]) M.box(ex + Math.cos(hd + a) * .6, WY + .14, ez + Math.sin(hd + a) * .6, .36, .26, .22, [.07, .07, .08], -(hd + a + 1.5708));
  for (const d of [-1, 1]) { const fx = ex + Math.cos(hd + d * .2) * .66, fz = ez + Math.sin(hd + d * .2) * .66; stick([ex + Math.cos(hd + d * .45) * .2, WY + .34, ez + Math.sin(hd + d * .45) * .2], [fx, WY + .32, fz], .09, SKIN); M.box(fx, WY + .38, fz, .09, .16, .09, SKIN); }
  if (sgn) { const p = [ex + R[0] * .66 * sgn + F[0] * .2, WY + .1, ez + R[2] * .66 * sgn + F[2] * .2]; M.box(p[0], p[1] + .1, p[2], .09, .2, .09, SKIN); for (let k = 0; k < 4; k++) G.pt(p[0] + Math.sin(t * 9 + k) * .2, WY + .1 + .15 * k * Math.abs(Math.sin(t * 7)), p[2] + Math.cos(t * 8 + k) * .2, .4, .9, .96, 1, .7); }
  // the tubes ahead, roped one to the next; one carries the cooler
  let prev = null; for (let k = 1; k < 5; k++) { const w = path(RIV, u + .0125 * k, -1.2 + Math.sin(k * 1.9) * .9 + Math.sin(t * .3 + k) * .3), by = WY + Math.sin(t * 1.6 + k) * .04 + (A.bob || 0) * Math.sin(t * 9 + k) * .08;
    for (let a = 0; a < 6; a++) M.box(w[0] + Math.cos(a * 1.047) * .46, by + .13, w[1] + Math.sin(a * 1.047) * .46, .34, .24, .2, [.07, .07, .08], -(a * 1.047 + 1.5708));
    if (k === 3) { M.box(w[0], by + .28, w[1], .4, .3, .3, [.82, .15, .12]); M.box(w[0], by + .45, w[1], .42, .06, .32, WHITE); } else { person(w[0], w[1], SHIRT[k + 1], .8, by - .12); if (A.bob > .2) for (const d of [-1, 1]) M.box(w[0] + d * .16, by + .75, w[1], .07, .3, .07, SKIN); }
    if (prev) stick([prev[0], WY + .2, prev[1]], [w[0], WY + .2, w[1]], .03, [.8, .75, .6]); prev = w; }
  A.bob = (A.bob || 0) * Math.exp(-dt * .8);
  // the pier's footing, and three children on it: they wave, then go in one after another
  M.box(PX, WY + .22, PZ, 1.5, .5, 2.1, [.62, .62, .6]); const dist = Math.hypot(ex - PX, ez - PZ);
  for (let k = 0; k < 3; k++) { const x0 = PX + .5, z0 = PZ - .7 + k * .7, x1 = x0 + 1.5 + k * .3, z1 = z0 - .4 + k * .4; if (A.jt[k] < 0 && (dist < 5.6 - k * .8 || t > 14 + k)) { A.jt[k] = t; if (k === 0) { A.hud = '童子自桥墩跃下，水花溅湿岸草。'; } }
    const tj = A.jt[k] < 0 ? -1 : t - A.jt[k];
    const KID = [[.96, .3, .2], [.98, .82, .2], [.2, .72, .92]][k];
    if (tj < 0) cheerer(x0, z0, KID, .8, WY + .47, 0, k);
    else if (tj < .25) person(x0, z0, KID, .8, WY + .47 - tj * .5);
    else if (tj < 1.05) { const v = (tj - .25) / .8; person(lerp(x0, x1, v), lerp(z0, z1, v), KID, .8, WY + .47 + Math.sin(v * Math.PI) * 1.3 - v * .9); }
    else { if (first('sp' + k)) { A.sp.push([x1, z1, t]); sfx('splash'); A.bob = 1; if (Math.hypot(ex - x1, ez - z1) < 4.5) A.shk = .04; if (k === 1) sfx('laugh'); }
      if (tj > 2) { const sw = Math.min(1, (tj - 2) / 4); M.box(lerp(x1, x0, sw), WY + .08, lerp(z1, z0, sw), .16, .16, .16, SKIN); M.box(lerp(x1, x0, sw), WY + .17, lerp(z1, z0, sw), .17, .06, .17, [.12, .1, .1]); } } }
  if (A.bank === undefined) { let bx = PX; while (bx > 90 && kind[I(Math.floor(bx), Math.floor(PZ))] === K.WATER) bx -= 1; A.bank = Math.floor(bx) + .5; }
  let wet = 0; for (const s of A.sp) { splash(s[0], WY, s[1], t - s[2], 1); const a = t - s[2]; if (a > .2 && a < 4) wet = Math.max(wet, 1 - a / 4); }
  for (let k = 0; k < 14; k++) { const x = A.bank + .15 - hash2(k, 251) * 1.1, z = PZ - 2.6 + hash2(k, 253) * 5.2, yy = gy(x, z), sw = Math.sin(t * 1.5 + k) * .08 + wet * Math.sin(t * 13 + k * 2) * .3; M.box(x, yy + .28, z, .05, .56, .13, [.3, .62, .22], k, 0, sw); if (wet > 0) G.pt(x, yy + .5, z, .3, .9, .97, 1, wet * (.5 + .5 * Math.sin(t * 6 + k))); }   // the bank's grass: it shakes and shines when the water reaches it
  if (t > 17 && first('h2')) { A.hud = '一川之上，惟闻笑喧。'; sfx('laugh'); } end(22.5);
}

// ---------- 八月 催菌: a soaking rain, three days, and six kinds come up round the fallen log in the glade
const MUSH = ['硫磺贴于老干，叠扇橙黄。', '乳菇通体靛蓝。', '鸟巢极纤，杯如指甲。', '鹅膏独素，极端丽而潜危。', '类脐之菇，丛聚树根。', '鸡油之菌，微有杏香。'];
function mushrooms() {
  const cx = 30.5, LZ = 101.9, y = gy(30, 101), t = A.t, dt = A.dt;   // the log lies from x 28.2 to 32.8, its near face at z 101.9, its top .6 up
  if (first('i')) { A.hint = '按住：下一场透雨'; A.look = true; A.wet = 0; A.rain = 0; A.g = [.07, .07, .07, .07, .07, .07]; A.glow = 0; A.cic = 1; }
  LF.mushGrow = 0; eye(cx + .1, y + .9, LZ + 2.45, cx + .1, y + .34, LZ);
  const hold = A.s === 0 && (GS.down ? GS.t > .12 : A.idle > 5);
  A.rain += ((hold ? 1 : 0) - A.rain) * Math.min(1, dt * 3); A.cic = 1 - A.rain;
  if (A.s === 0) { if (hold) A.wet += dt / 2.8; if (A.wet >= 1) { go(1); A.hint = ''; } }
  else if (A.s === 1) { A.hud = st < 1.2 ? '透雨既过，一日' : st < 2.4 ? '二日' : '三日'; if (st > 3.6) go(2); }
  else if (A.s === 2) { for (let j = 0; j < 6; j++) { const v = (st - j * 1.55) / 1.7; if (v > 0) { A.g[j] = Math.max(A.g[j], .07 + .93 * ease(v)); if (first('m' + j)) { sfx('plop', .6); A.hud = MUSH[j]; } } } if (st > 10.4) go(3); }
  else { A.clock = lerp(10.5, 21.3, ease(st / 4.5)); A.glow = ease((st - 3) / 1.5); A.cic = 1 - ease(st / 3); A.hud = st < 4.4 ? '及暮……' : st < 8 ? '入夜褶明，幽吐绿晕。' : '蕈花戢戢而竞滋。'; end(11.5); }
  const w = Math.min(1, A.wet);
  for (let k = 0; k < 6; k++) M.box(28.7 + k * .72 + hash2(k, 265) * .2, y + .61, LZ - .28 - (k % 2) * .12, .5, .03, .3, [lerp(.3, .16, w), lerp(.44, .36, w), .16], k);   // moss along the top of the log
  M.box(32.5, y + 1.4, LZ + .35, .7, 2.8, .7, [.2, .15, .11], .2); M.box(32.15, y + .1, LZ + .75, .5, .2, .22, [.2, .15, .11], -.6);   // an oak's foot at the right
  for (let k = 0; k < 14; k++) { const x = cx - 2.2 + hash2(k, 261) * 4.4, z = LZ + .25 + hash2(k, 262) * 1.3; M.box(x, y + .012, z, .2, .02, .14, k % 3 ? [.36, .25, .14] : [.45, .36, .18], k); }
  for (let k = 0; k < 5; k++) { const x = cx - 2.1 + k * 1.05 + hash2(k, 263) * .3, z = LZ - 1 - hash2(k, 264) * .5; for (let q = 0; q < 3; q++) M.box(x + (q - 1) * .12, y + .2, z, .05, .4, .16, [.16, .36, .14], q, 0, (q - 1) * .5); }
  if (A.rain > .02) for (let k = 0; k < 120; k++) { const x = cx - 2.6 + hash2(k, 271) * 5.2, z = LZ - 1 + hash2(k, 272) * 3.2, v = fr(t * 1.7 + hash2(k, 273)); M.box(x + v * .3, y + (1 - v) * 3.3, z, .007, .3 * A.rain, .007, [.6, .68, .76], 0, 0, .1); if (v > .93) G.pt(x + .3, y + (z < LZ ? .63 : .04), z, .3, .85, .92, 1, .6); }
  if (w > .3) for (let k = 0; k < 7; k++) G.pt(28.6 + hash2(k, 276) * 3.8, y + .62, LZ - .1 - hash2(k, 277) * .4, .22, .9, .95, 1, .5 * w * Math.max(0, Math.sin(t * 1.7 + k * 2)));   // the wet bark shines
  if (A.s >= 1) for (let k = 0; k < 9; k++) { const v = fr(t * .12 + k / 9); Sm.pt(cx - 2 + hash2(k, 274) * 4, y + .2 + v * 1.6, LZ - .6 + hash2(k, 275) * 2, 1.2 + v, .9, .93, .9, (A.s === 1 ? .3 : .12) * Math.sin(v * Math.PI)); }
  const g = A.g;
  { const gg = g[0], x = 29.25, z = LZ + .02; for (let k = 0; k < 4; k++) { M.box(x + (k % 2) * .12 - .06, y + .12 + k * .12, z + .13 * gg, (.42 - k * .05) * gg, .04, .3 * gg, [.96, .56, .12]); M.box(x + (k % 2) * .12 - .06, y + .1 + k * .12, z + .15 * gg, (.46 - k * .05) * gg, .018, .32 * gg, [.99, .82, .3]); } }   // sulphur shelf, stepped up the side of the log
  { const gg = g[1], x = 29.95, z = LZ + .7; M.box(x, y + .09 * gg, z, .09 * gg, .18 * gg, .09 * gg, [.5, .6, .82]); M.box(x, y + .2 * gg, z, .32 * gg, .06 * gg, .32 * gg, [.22, .35, .7]); M.box(x, y + .235 * gg, z, .14 * gg, .012, .14 * gg, [.14, .24, .55]); M.box(x + .32, y + .06 * gg, z + .2, .06 * gg, .12 * gg, .06 * gg, [.5, .6, .82]); M.box(x + .32, y + .13 * gg, z + .2, .2 * gg, .045 * gg, .2 * gg, [.24, .37, .72]); }   // indigo milk cap
  { const gg = g[2], x = cx - .05, z = LZ + 1.3; stick([x - .3, y + .03, z - .05], [x + .32, y + .05, z + .08], .035, [.34, .26, .17]); for (let k = 0; k < 5; k++) { const px = x - .22 + k * .11; M.box(px, y + .07, z - .02 + k * .025, .055 * gg, .05 * gg, .055 * gg, [.55, .42, .27]); M.box(px, y + .095 * gg, z - .02 + k * .025, .03 * gg, .012, .03 * gg, [.14, .12, .11]); } }   // bird's nest fungi on a twig
  { const gg = g[3], x = 31.25, z = LZ + .6; M.box(x, y + .035, z, .15 * gg, .07 * gg, .15 * gg, [.86, .84, .76]); M.box(x, y + .25 * gg, z, .07 * gg, .5 * gg, .07 * gg, [.97, .97, .94]); M.box(x, y + .34 * gg, z, .16 * gg, .02, .16 * gg, [.92, .92, .88]); M.box(x, y + .53 * gg, z, .32 * gg, .09 * gg, .32 * gg, [.97, .97, .93]); }   // the white amanita: ring, cup, and nothing to warn you
  { const gg = g[4]; for (let k = 0; k < 5; k++) { const x = 31.8 + (k % 3) * .16, z = LZ + .85 + Math.floor(k / 3) * .2 + (k % 2) * .06, sz = (.17 + .09 * hash2(k, 281)) * gg; M.box(x, y + sz * .5, z, .05 * gg, sz, .05 * gg, [.9, .55, .2]); M.box(x, y + sz + .02, z, sz * 1.25, .05 * gg, sz * 1.25, [.96, .5, .1]); if (A.glow > 0) G.pt(x, y + sz - .02, z, .5, .3, 1, .45, A.glow * (.7 + .3 * Math.sin(t * 1.3 + k))); } if (A.glow > 0) G.pt(31.95, y + .1, LZ + .95, 3, .25, 1, .4, A.glow * .3); }   // jack-o'-lanterns at the oak's root: after dark the gills shine green
  { const gg = g[5]; for (let k = 0; k < 4; k++) { const x = 30.62 + k * .15, z = LZ + .78 + (k % 2) * .14, sz = (.12 + .05 * hash2(k, 282)) * gg; M.box(x, y + sz * .5, z, .06 * gg, sz, .06 * gg, [.98, .78, .2]); M.box(x, y + sz, z, .16 * gg, .04 * gg, .16 * gg, [.98, .74, .14]); M.box(x, y + sz + .03 * gg, z, .21 * gg, .025 * gg, .19 * gg, [.99, .8, .2], k); } }   // chanterelles
  if (A.s === 2 && st > 4.6 && st < 8.2) { const v = st - 4.6, a = v < 1.2 ? v / 1.2 : v < 2.4 ? 1 : 1 - (v - 2.4) / .8, x = lerp(33.4, 31.75, ease(a)), z = LZ + 1.1 - .35 * ease(a), b = v > 1.2 && v < 2.4 ? Math.sin(v * 12) * .03 : 0, hop = Math.abs(Math.sin(v * 9)) * (a < 1 ? .1 : 0);   // a grey squirrel comes for the amanita, noses it, and thinks better
    M.box(x, y + .1 + hop, z, .26, .14, .12, [.5, .48, .45]); M.box(x - .16, y + .16 + hop + b, z, .1, .1, .1, [.5, .48, .45]); M.box(x + .14, y + .22 + hop, z, .07, .24, .07, [.6, .58, .55]); }
}

// ---------- 九月 挥杆: the eighteenth, alone, eighty-eight strokes already on the card
function golf() {
  const T0 = [64.5, 27.5], CUP = [49.25, 31.2], y = gy(T0[0], T0[1]), t = A.t, dt = A.dt, GREY = [.24, .24, .26];
  const yaw0 = Math.atan2(CUP[1] - T0[1], CUP[0] - T0[0]), kd = (x, z) => kind[I(cl(Math.floor(x), 0, LF.N - 1), cl(Math.floor(z), 0, LF.N - 1))];
  if (first('i')) { A.hint = '向后拉，松手挥杆'; A.look = false; A.n = 88; A.hud = '第十八穴　已八十八击'; A.b = [T0[0], y + .1, T0[1]]; A.aim = 0; A.pw = 0; A.cic = 1; A.mon = -1; A.lk = [T0[0] + Math.cos(yaw0) * 7, y + .3, T0[1] + Math.sin(yaw0) * 7]; A.ep = null; }
  const dirOf = a => [Math.cos(yaw0 + a), Math.sin(yaw0 + a)], d0 = dirOf(A.aim), rt = [-d0[1], d0[0]];
  let swing = 0;   // 0..1 how far the club is taken back
  if (A.s === 0) { if (GS.down && GS.dy > .01) { A.pw += (cl(GS.dy / .3, 0, 1) - A.pw) * Math.min(1, dt * 12); A.aim += (cl(-GS.dx * 1.1, -.4, .4) - A.aim) * Math.min(1, dt * 12); } else if (!GS.down) A.pw *= Math.exp(-dt * 6);
    let sw = null; if (REL && REL.dy > .05) sw = [cl(-REL.dx * 1.1, -.4, .4), cl(REL.dy / .3, .15, 1)]; else if (st > 8 && !GS.down) sw = [.012, .71];
    if (sw) { A.aim = sw[0]; A.pw = sw[1]; go(1); A.hint = ''; sfx('swish'); } swing = A.pw; }
  else if (A.s === 1) { swing = A.pw * (1 - st / .14); if (st >= .14) { const d = dirOf(A.aim), carry = 4 + 15 * A.pw, L = [T0[0] + d[0] * carry, T0[1] + d[1] * carry], kL = kd(L[0], L[1]); A.d = d; A.L = L; A.tf = 1.7 + 1.1 * A.pw; A.apex = 3 + 4.5 * A.pw;
      if (kL === K.SAND) { A.res = 'sand'; A.rest = L; } else { const roll = kL === K.GREEN ? 1.2 : .7, Rr = [L[0] + d[0] * roll, L[1] + d[1] * roll], dc = Math.hypot(Rr[0] - CUP[0], Rr[1] - CUP[1]);
        if (dc < 2.3 || kd(Rr[0], Rr[1]) === K.GREEN) { A.res = 'green'; const l = Math.hypot(L[0] - CUP[0], L[1] - CUP[1]) || 1; A.rest = [CUP[0] + (L[0] - CUP[0]) / l * .19 - (L[1] - CUP[1]) / l * .1, CUP[1] + (L[1] - CUP[1]) / l * .19 + (L[0] - CUP[0]) / l * .1]; } else { A.res = 'off'; A.rest = Rr; } }
      go(2); sfx('tock'); A.shk = .05; A.cic = 0; A.mon = t; A.n = 89; A.hud = '第八十九击'; } }
  else if (A.s === 2) { const u = Math.min(1, st / A.tf); A.b = [lerp(T0[0], A.L[0], u), y + .1 + Math.sin(u * Math.PI) * A.apex, lerp(T0[1], A.L[1], u)]; if (st > 2) A.cic = Math.min(1, (st - 2) * .5);
    if (u >= 1) { go(3); if (A.res === 'sand') { sfx('puff'); sfx('thud', .5); } else sfx('thud', .7); A.ep = EYE.slice(); } }
  else if (A.s === 3) { A.cic = 1; const L = A.L, Rr = A.rest; let p;   // two hops, then the roll; on the green it runs to the lip, turns round it and stays out
    if (A.res === 'sand') { p = [L[0], y + .04, L[1]]; for (let k = 0; k < 7; k++) Sm.pt(L[0] + Math.cos(k) * st * .8, y + .2 + st * .5, L[1] + Math.sin(k) * st * .8, .8 + st, .93, .9, .8, Math.max(0, .5 - st * .5)); }
    else { const v = st < .4 ? st / .4 * .22 : st < .7 ? .22 + (st - .4) / .3 * .14 : .36 + .64 * (1 - Math.pow(1 - cl((st - .7) / 2.3, 0, 1), 2.4)), hop = st < .4 ? Math.sin(st / .4 * Math.PI) * .5 : st < .7 ? Math.sin((st - .4) / .3 * Math.PI) * .18 : 0; if (st > .4 && first('b2')) sfx('thud', .35);
      p = [lerp(L[0], Rr[0], v), y + .06 + hop, lerp(L[1], Rr[1], v)];
      if (A.res === 'green' && st > 2.3) { const w = ease((st - 2.3) / .9), a0 = Math.atan2(Rr[1] - CUP[1], Rr[0] - CUP[0]), a = a0 - 2.4 * (1 - w); p = [CUP[0] + Math.cos(a) * (.19 + .1 * (1 - w)), y + .06, CUP[1] + Math.sin(a) * (.19 + .1 * (1 - w))]; if (st > 2.6 && first('lip')) sfx('tick'); } }
    A.b = p; if (st > 3.5) { go(4); A.hint = A.res === 'green' ? '点一下：推杆' : A.res === 'sand' ? '点一下：沙坑救球' : '点一下：切杆'; } }
  else if (A.s === 4) { if (TAP || REL || st > 4.5) { A.hint = ''; if (A.res === 'green') { go(6); A.n++; sfx('tick'); A.from = A.b.slice(); } else { go(5); A.n++; A.hud = '第' + cn(A.n) + '击'; sfx('tock', .6); if (A.res === 'sand') sfx('puff'); A.from = A.b.slice(); A.to = [CUP[0] + .2, CUP[1] + .09]; } } }
  else if (A.s === 5) { const u = Math.min(1, st / 1.5), v = u < .75 ? u / .75 * .86 : .86 + (u - .75) / .25 * .14; A.b = [lerp(A.from[0], A.to[0], v), y + .06 + (u < .75 ? Math.sin(u / .75 * Math.PI) * 1.3 : 0), lerp(A.from[2], A.to[1], v)];
    if (A.res === 'sand' && st < .8) for (let k = 0; k < 8; k++) Sm.pt(A.from[0] + Math.cos(k * .8) * st * 1.2, y + .2 + st * 1.2 * hash2(k, 291), A.from[2] + Math.sin(k * .8) * st * 1.2, .7 + st, .93, .9, .8, .5 * (1 - st / .8)); if (u > .75 && first('ch2')) sfx('thud', .4); if (u >= 1) { A.res = 'green'; go(4); A.hint = '点一下：推杆'; } }
  else if (A.s === 6) { const a0 = Math.atan2(A.from[2] - CUP[1], A.from[0] - CUP[0]), u = Math.min(1, st / 1.25), rr = .19 * (1 - u * u * .75), an = a0 + u * u * 5.2;   // the putt takes the rim, goes most of the way round, and only then falls
    A.b = [CUP[0] + Math.cos(an) * rr, y + .06 - (st > 1.25 ? Math.min(.16, (st - 1.25) * 1) : 0), CUP[1] + Math.sin(an) * rr]; if (st > .3 && first('rm')) sfx('tick'); if (st > 1.33 && first('in')) { sfx('plop'); sfx('ting'); A.hud = cn(A.n) + '击。'; } if (st > 2.7) { go(7); A.look = true; end(7); } }
  else { if (st > .9) A.hud = '独行十八穴，犹未能减于九十击焉。'; }
  // the eye: behind the ball down the line; then it follows the shot, and goes forward to stand by the green
  const eb = [T0[0] - d0[0] * 1.75 + rt[0] * .34, y + 1.05, T0[1] - d0[1] * 1.75 + rt[1] * .34];
  if (A.s < 2) { const want = [T0[0] + d0[0] * 7, y + .3, T0[1] + d0[1] * 7]; for (let k = 0; k < 3; k++) A.lk[k] += (want[k] - A.lk[k]) * Math.min(1, dt * 8); eye(eb[0], eb[1], eb[2], A.lk[0], A.lk[1], A.lk[2]); }
  else if (A.s === 2) { for (let k = 0; k < 3; k++) A.lk[k] += (A.b[k] - A.lk[k]) * Math.min(1, dt * 7); eye(eb[0], eb[1], eb[2], A.lk[0], A.lk[1], A.lk[2]); }
  else { const d = A.d, r2 = [-d[1], d[0]], g = A.s >= 7 ? ease(st / 5) : 0, near = [A.rest[0] - d[0] * (3.3 + 4 * g) + r2[0] * 1.1, y + .58 + 2.7 * g, A.rest[1] - d[1] * (3.3 + 4 * g) + r2[1] * 1.1], v = A.s === 3 ? ease(st / 2.1) : 1, tg = A.s >= 7 ? [CUP[0], y + 1.2 + 2.5 * g, CUP[1]] : A.b;
    for (let k = 0; k < 3; k++) A.lk[k] += (tg[k] - A.lk[k]) * Math.min(1, dt * 6); eye(lerp(A.ep[0], near[0], v), lerp(A.ep[1], near[1], v), lerp(A.ep[2], near[2], v), A.lk[0], A.lk[1], A.lk[2]); }
  // ball, tee peg, cup; the club in your hands for as long as you stand over the ball
  M.box(A.b[0], y + .012, A.b[2], .12, .016, .12, SHADOW); if (!(A.s === 6 && st > .7) && A.s !== 7) M.box(A.b[0], A.b[1] + .02, A.b[2], .15, .15, .15, WHITE); if (A.s < 2) M.box(T0[0], y + .03, T0[1], .03, .06, .03, [.8, .2, .15]);
  M.box(CUP[0], y + .006, CUP[1], .2, .012, .2, [.04, .06, .04]);
  if (A.s < 2 || (A.s === 2 && st < .35)) { const fol = A.s === 2 ? st / .35 : 0, b = Math.max(0, swing), hh = vs(.24, -.3 + fol * .1, .5), hd = [T0[0] - d0[0] * (.14 + 1.0 * b) + d0[0] * fol * 1.1 + rt[0] * (.55 * b + .02), y + .04 + 1.0 * b * b + fol * .9, T0[1] - d0[1] * (.14 + 1.0 * b) + d0[1] * fol * 1.1 + rt[1] * (.55 * b + .02)];
    stick(hh, hd, .035, GREY); M.box(hd[0], hd[1], hd[2], .15, .07, .09, [.1, .1, .12], -yaw0 - A.aim); const h2 = vs(.19, -.34 + fol * .1, .46); M.box(hh[0], hh[1], hh[2], .085, .1, .085, [.96, .96, .94]); M.box(h2[0], h2[1], h2[2], .085, .1, .085, SKIN); }
  if (A.s === 0 && GS.down && A.pw > .03) for (let k = 1; k < 6; k++) { const hot = k / 5 <= A.pw + .01; G.pt(T0[0] + d0[0] * k * 1.3, y + .08, T0[1] + d0[1] * k * 1.3, .5, 1, hot ? .7 : 1, hot ? .25 : 1, hot ? .95 : .45); }
  if (A.s === 2 && st < .4) for (let k = 0; k < 5; k++) M.box(T0[0] + d0[0] * st * 2.5 * hash2(k, 292) + rt[0] * (hash2(k, 293) - .5) * st, y + .08 + st * 2.6 * hash2(k, 294) - st * st * 5, T0[1] + d0[1] * st * 2.5 * hash2(k, 292) + rt[1] * (hash2(k, 293) - .5) * st, .06, .03, .06, [.3, .6, .24]);
  if (A.s === 2 && st > .2) for (let k = 1; k < 5; k++) { const u = Math.max(0, st - k * .05) / A.tf; if (u < 1) G.pt(lerp(T0[0], A.L[0], u), y + .1 + Math.sin(u * Math.PI) * A.apex, lerp(T0[1], A.L[1], u), .5, 1, 1, 1, .35 * (1 - k / 5)); }
  // monarchs resting on the mown grass, on their way south; the stroke puts them up
  const MC = [T0[0] + Math.cos(yaw0) * 5 + .4, T0[1] + Math.sin(yaw0) * 5 + 1.5], OR = [.96, .46, .08];
  const fly = (x, yy, z, hd, w, s) => { s = s || 1; M.box(x, yy, z, .12 * s, .02 * s, .025 * s, BLK, -hd); for (const d of [-1, 1]) { M.box(x - Math.sin(hd) * .07 * s * d * Math.cos(w), yy + .07 * s * Math.sin(Math.abs(w)), z + Math.cos(hd) * .07 * s * d * Math.cos(w), .11 * s, .012 * s, .14 * s, OR, -hd, d * w); } };
  for (let k = 0; k < 14; k++) { const mx = MC[0] + (hash2(k, 295) - .5) * 2.6, mz = MC[1] + (hash2(k, 296) - .5) * 2.2, tau = A.mon < 0 ? -1 : t - A.mon - hash2(k, 297) * .4;
    if (tau < 0) fly(mx, y + .06, mz, k * 1.3, 1.0 + .35 * Math.sin(t * 1.4 + k)); else { const r = .5 + tau * .45; fly(mx + Math.cos(k + tau * 2) * r, y + .06 + Math.min(tau * 1.5, 3 + 3 * hash2(k, 298)), mz + Math.sin(k + tau * 2) * r + Math.max(0, tau - 1.2) * 1.7, tau * 2 + k, Math.sin(t * 19 + k) * 1.1); } }
  if (A.s >= 6) for (let k = 0; k < 18; k++) { const v = fr(t * .06 + k / 18), x = EYE[0] + F[0] * (2.5 + 4 * hash2(k, 299)) + (hash2(k, 301) - .5) * 5, z = EYE[2] - 9 + v * 18; fly(x + Math.sin(t + k) * .5, EYE[1] + 1.4 + 2.2 * hash2(k, 300) + Math.sin(t * .8 + k) * .3, z, 1.57, Math.sin(t * 16 + k) * 1.1, 2.2); }
}

// ---------- 十月 生火: at the fort by the river, with flint and steel, the way it was done three hundred years ago
function campfire() {
  const fx = 40.6, fz = 128.3, y = gy(fx, fz), t = A.t, dt = A.dt;
  if (first('i')) { A.hint = '划一下：打火镰'; A.look = false; A.k = 0; A.fl = 0; A.spk = -9; A.last = 0; }
  eye(43.25, y + .82, 129.35, fx, y + .38, fz);
  if (A.s === 0) { if (REL || TAP || (st > 4.5 && t - A.spk > 1.5)) { A.k++; A.spk = t; sfx('crack'); sfx('tick'); if (A.k >= 3) { go(1); A.hint = '按住：吹'; } } }
  else if (A.s === 1) { const hold = GS.down ? GS.t > .1 : A.idle > 4.5; if (hold) { A.fl += dt / 2.6; if (first('pf')) sfx('puff'); if (fr(t * 2) < dt * 2) sfx('puff', .5); } else A.fl = Math.max(.12, A.fl - dt * .07); if (A.fl >= 1) { go(2); A.hint = ''; A.look = true; sfx('whoosh'); end(12); } }
  else { A.fl = 1; if (st > 5.5) A.hud = '生火而炊，竟日盘桓。'; if (hash2(Math.floor(t * 3), 301) > .62 && first('cr' + Math.floor(t * 3))) sfx('crack', .5); }
  const f = A.fl, burn = A.s === 2 ? ease(st / 2.5) : 0;
  for (let k = 0; k < 9; k++) { const a = k * .698; M.box(fx + Math.cos(a) * .66, y + .09, fz + Math.sin(a) * .66, .28, .18, .22, STONE, a + 1.57); }
  for (let k = 0; k < 6; k++) { const a = k * 1.047 + .3; stick([fx + Math.cos(a) * .42, y + .04, fz + Math.sin(a) * .42], [fx + Math.cos(a) * .04, y + .66, fz + Math.sin(a) * .04], .075, [lerp(.4, .16, burn), lerp(.28, .1, burn), lerp(.16, .07, burn)]); }
  M.box(fx, y + .07, fz, .24, .1, .24, [lerp(.76, .9, f), lerp(.68, .3, f), lerp(.5, .1, f)]);   // the tinder
  for (let k = 0; k < 3; k++) { const a = k * 2.094 + .5; stick([fx + Math.cos(a) * 1.0, y, fz + Math.sin(a) * 1.0], [fx, y + 1.85, fz], .05, [.2, .16, .12]); } stick([fx, y + 1.85, fz], [fx, y + 1.2, fz], .02, BLK); M.box(fx, y + 1.02, fz, .36, .3, .36, [.09, .09, .1]); M.box(fx, y + 1.19, fz, .3, .03, .3, [.14, .14, .15]);   // the tripod and the kettle
  for (let k = 0; k < 2; k++) M.box(42.5 + k * .3, y + .14, 130.3 + k * .5, 1.2, .26, .3, WOOD, .5);
  if (A.s === 0 || (A.s === 1 && st < .6)) { const v = cl((t - A.spk) / .15, 0, 1), p = vs(-.13, -.25, .5), q = vs(.15 - .2 * (1 - v), -.19 - .06 * (1 - v), .5); M.box(p[0], p[1], p[2], .09, .07, .07, [.52, .52, .55]); M.box(q[0], q[1], q[2], .15, .04, .03, [.15, .15, .17], 0, 0, .5); M.box(p[0], p[1] - .09, p[2], .11, .1, .1, SKIN); M.box(q[0] + .04, q[1] - .08, q[2], .1, .1, .1, SKIN);
    const a = t - A.spk; if (a < .5) for (let k = 0; k < 9; k++) { const w = cl(a / .32 + hash2(k, 302) * .3, 0, 1), x = lerp(p[0], fx, w), z = lerp(p[2], fz, w), yy = lerp(p[1], y + .14, w) + Math.sin(w * Math.PI) * .25 * hash2(k, 303); G.pt(x + (hash2(k, 304) - .5) * .2, yy, z + (hash2(k, 305) - .5) * .2, .28, 1, .75, .3, 1 - a / .5); } }
  if (A.k >= 3 || f > 0) { const e = Math.max(.25, f); G.pt(fx, y + .14, fz, .35 + 1.9 * f, 1, .35, .08, e * (.7 + .3 * Math.sin(t * 9))); for (let k = 0; k < 3 + f * 12; k++) { const v = fr(t * (.25 + .1 * f) + k / 15); Sm.pt(fx + Math.sin(k * 2 + v * 3) * (.15 + v * .6), y + .3 + v * (2 + 8 * f), fz + Math.cos(k * 3 + v * 2) * .15, .5 + v * (1 + 2.5 * f), .6, .58, .55, (.12 + .25 * f) * (1 - v)); } }
  if (f > .42) { const n = Math.floor((f - .42) / .58 * 9) + 2; for (let k = 0; k < n; k++) { const v = fr(t * 1.6 + k * .21); G.pt(fx + Math.sin(t * 9 + k) * .26 * (1 - v * .6), y + .16 + v * (.3 + .36 * f), fz + Math.cos(t * 7 + k * 2) * .26 * (1 - v * .6), 1.0 * (1 - v * .5), 1, .42 + .25 * hash2(k, 306), .08, .5); } G.pt(fx, y + .3, fz, 4, 1, .45, .12, .07 * f); }
  if (A.s === 2 && st > 3) for (let k = 0; k < 5; k++) { const v = fr(t * .5 + k / 5); Sm.pt(fx + Math.sin(k + v) * .1, y + 1.25 + v * 1.2, fz, .4 + v * .7, .96, .96, .96, .4 * (1 - v)); }
  // six who were at the market come over, find a place round the fire, and stay
  if (A.s === 2) { const FROM = [[36.6, 124.8], [34.5, 131.2], [33, 127.6], [45.4, 125.2], [37.5, 131.5], [45.6, 131.4]], ANG = [1.75, 2.45, 3.14, 3.85, 4.55, 5.25];
    for (let k = 0; k < 6; k++) { const v = ease((st - .8 - k * .8) / 3), sx = fx + Math.cos(ANG[k]) * 2.0, sz = fz + Math.sin(ANG[k]) * 2.0, x = lerp(FROM[k][0], sx, v), z = lerp(FROM[k][1], sz, v), hd = v < 1 ? Math.atan2(sz - FROM[k][1], sx - FROM[k][0]) : undefined, yy = gy(x, z);
      if (v >= 1) { M.box(sx + Math.cos(ANG[k]) * .1, y + .1, sz + Math.sin(ANG[k]) * .1, .5, .2, .5, WOOD, -ANG[k]); person(sx, sz, k % 2 ? COAT[k] : SHIRT[k + 1], .88, y + .02 + Math.sin(t * .8 + k) * .01); for (const d of [-1, 1]) stick([sx - Math.sin(ANG[k]) * .18 * d, y + .68, sz + Math.cos(ANG[k]) * .18 * d], [sx - Math.cos(ANG[k]) * .42 - Math.sin(ANG[k]) * .12 * d, y + .62, sz - Math.sin(ANG[k]) * .42 + Math.cos(ANG[k]) * .12 * d], .07, SKIN); }
      else if (st > .8 + k * .8) person(x, z, k % 2 ? COAT[k] : SHIRT[k + 1], .88, yy, hd); } }
}

// ---------- 十一月 观星: drive south, put the lights out, lean on the car and look up
function stargaze() {
  const ex = 142, ez = 142, y = gy(ex, ez), t = A.t, dt = A.dt, RR = 420;
  if (first('i')) { A.hint = '点一下：熄灯'; A.look = true; A.on = 1; A.on2 = 1; A.d = -.6; A.pit = -.13; }
  if (A.s === 0 && (TAP || st > 5.5)) { go(1); A.hint = ''; sfx('click'); A.hud = '熄其灯，倚车而仰星辰。'; end(27); }
  A.on += ((A.s === 0 ? 1 : 0) - A.on) * Math.min(1, dt * 9); if (A.s === 1) A.d = lerp(-.6, 1, ease(st / 5.5)); LF.dark = A.d;
  A.pit += ((A.s === 0 ? -.13 : st > 19 ? .98 : .66) - A.pit) * Math.min(1, dt * .9);
  eye(ex, y + 1.28, ez, ex + Math.cos(A.pit) * 10, y + 1.28 + Math.sin(A.pit) * 10, ez);
  M.box(ex + .75, y + .8, ez, 1.3, .1, 1.6, [.1, .11, .14]); M.box(ex + 1.38, y + .86, ez, .05, .03, 1.6, [.34, .4, .52]); for (const d of [-1, 1]) M.box(ex + .75, y + .86, ez + d * .79, 1.3, .03, .04, [.26, .31, .42]); M.box(ex + .75, y + .5, ez, 1.4, .5, 1.7, [.08, .09, .11]); M.box(ex - .9, y + .85, ez, 2, 1.2, 1.7, [.08, .09, .11]);   // the car you lean on
  for (const d of [-1, 1]) { G.pt(ex + 1.46, y + .62, ez + d * .6, 2.4, 1, .97, .88, A.on); for (let k = 1; k < 8; k++) G.pt(ex + 1.6 + k * 1.5, y + .2, ez + d * (.6 + k * .14), 2.6 + k * .7, 1, .95, .8, .55 * A.on / (1 + k * .3)); }
  for (let k = 0; k < 44; k++) { const x = ex + 2 + hash2(k, 311) * 11, z = ez + (hash2(k, 312) - .5) * 7, lit = A.on * Math.max(0, 1 - (x - ex) / 14) * Math.max(0, 1 - Math.abs(z - ez) / 4); M.box(x, y + .13, z, .06, .26, .06, [lerp(.05, .85, lit), lerp(.05, .74, lit), lerp(.04, .48, lit)], k, 0, .2); }   // stubble in the beams
  { const on2 = A.s === 0 || st < 2.3 ? 1 : 0; if (A.s === 1 && st >= 2.3 && first('c2')) sfx('click', .4); A.on2 += (on2 - A.on2) * Math.min(1, dt * 9); M.box(ex + 4, y + .6, ez + 12, 2.6, 1, 1.5, [.07, .08, .1]); for (const d of [-1, 1]) G.pt(ex + 5.35, y + .6, ez + 12 + d * .5, 2.2, 1, .97, .88, A.on2); }   // others have come too, and put theirs out
  if (A.s !== 1) return;
  const tw = k => .75 + .25 * Math.sin(t * 3 + k * 2.3);
  { const a = ease((st - 2.8) / 1.6); if (a > 0) { [[0, 0], [.5, .25], [.95, .1], [1.35, .5], [1.6, 1.0], [1.15, 1.15], [.75, .75]].forEach((p, k) => { const q = sky(22 + p[0] * 1.5, 50 + p[1] * 1.5, RR); G.pt(q[0], q[1], q[2], k === 3 ? 6.5 : 5, .78, .87, 1, a * tw(k)); }); const q = sky(23.2, 50.8, RR); G.pt(q[0], q[1], q[2], 26, .5, .62, 1, a * .12); } if (st > 3.2 && st < 8.2) A.hud = '昴宿如未化之霜数粒。'; }
  for (let j = 0; j < 2; j++) { const a = (st - 8.8 - j * 1.9) / .75; if (a > 0 && a < 1.3) for (let k = 0; k < 16; k++) { const w = a - k * .028; if (w < 0 || w > 1) continue; const q = sky(lerp(-22 + j * 14, 26 + j * 22, w), lerp(34 + j * 6, 50 - j * 14, w), RR); G.pt(q[0], q[1], q[2], k ? 6.5 - k * .32 : 11, 1, .97, .9, (1 - k / 16) * Math.sin(Math.min(1, w) * Math.PI) * (1 - Math.max(0, a - 1) / .3)); } } if (st > 8.5 && st < 13) A.hud = '流星自轩辕而来。';
  { const a = (st - 13.3) / 6; if (a > 0 && a < 1) { const q = sky(lerp(150, 12, a), 28 + 44 * Math.sin(a * Math.PI), RR); G.pt(q[0], q[1], q[2], 7, 1, .96, .86, Math.sin(a * Math.PI) * .95); } if (st > 13.2 && st < 19) A.hud = '碧落之间，果有居者，与月为邻。'; }
  { const a = ease((st - 19.3) / 2); if (a > 0) { for (let k = -1; k < 2; k++) { const q = sky(8 + k * 1.1, 76 + k * .5, RR); G.pt(q[0], q[1], q[2], 18 - Math.abs(k) * 5, .62, .64, .72, a * .3); } A.hud = st < 22.8 ? '当顶有灰白一片，大如指甲。' : '其光之发也，人间尚无燧人。'; } }
}

// ---------- 十二月 呵气: outside the old depot. The play is still on; then the doors open, and nobody goes home
function breath() {
  const d = spots.depot || [123, 5.45, 81.5], by = d[1] - .45, t = A.t, dt = A.dt, LP = [123.1, by + 2.5, 83.2], N2 = 12;
  if (first('i')) { A.hint = '按住：呵气'; A.look = true; A.hud = '旧驿之戏，夜夜客满。'; A.pf = []; A.cloud = 0; A.br = 0; A.gr = []; A.nx = 0; }
  eye(125.1, by + 1.05, 86.2, 123.2, by + 1.35, 81);
  // your own breath: a hold lets it out; it rises, and drifts in under the lamp
  if (GS.down && GS.t > .2) { if (first('pf' + Math.floor(A.br))) sfx('puff'); if (t > A.nx) { A.nx = t + .11; const p = vs((hash2(A.pf.length, 361) - .5) * .08, -.13, .42); A.pf.push([p[0], p[1], p[2], t, F[0], F[2]]); } A.hold = GS.t; }
  else if (A.hold > .5) { A.br++; A.cloud = Math.min(1, A.cloud + .14); A.hold = 0; } else A.hold = 0;
  A.pf = A.pf.filter(p => t - p[3] < 3.6); for (const p of A.pf) { const a = t - p[3], w = ease((a - .9) / 2.4); Sm.pt(lerp(p[0] + p[4] * a * .7, LP[0], w), lerp(p[1] + a * .22, LP[1] - .5, w), lerp(p[2] + p[5] * a * .7, LP[2], w), .05 + a * .16 + w * .5, .95, .96, 1, .3 * (1 - a / 3.6)); }
  if (A.s === 0) { for (const q of [.9, 3.1]) if (st > q && first('lg' + q)) sfx('laugh', .5); if ((A.br >= 1 && st > 3) || st > 6.5) { go(1); A.hint = '点人：招呼；按住：呵气'; A.hud = ''; end(16); } }
  else { if (st > .3 && first('dr')) { sfx('door'); sfx('cheer', .5); A.open = 1; } if (st > 7.5) A.hud = '既散，犹恋恋不去，灯下呵气成团。'; A.cloud = Math.min(1, A.cloud + dt * .035); }
  // the lamp they stand under
  M.box(LP[0], by + 1.25, LP[2], .1, 2.5, .1, [.12, .12, .13]); M.box(LP[0], LP[1] + .1, LP[2], .26, .3, .26, [1, .82, .5]); M.box(LP[0], LP[1] + .29, LP[2], .34, .06, .34, [.12, .12, .13]);
  G.pt(LP[0], LP[1] + .1, LP[2], 2.6, 1, .8, .45, 1); G.pt(LP[0], LP[1], LP[2], 9, 1, .7, .35, .22); G.pt(LP[0], by + .15, LP[2], 11, 1, .68, .34, .2); G.pt(LP[0] - 1.2, by + .9, LP[2] - .6, 8, 1, .68, .34, .12); G.pt(LP[0] + 1.2, by + .9, LP[2] + .3, 8, 1, .68, .34, .12);
  for (let k = 0; k < 8; k++) { const a = k * .785 + t * .15, r = .3 + .5 * hash2(k, 362); Sm.pt(LP[0] + Math.cos(a) * r, LP[1] - .55 + Math.sin(t * .6 + k) * .1 + hash2(k, 363) * .3, LP[2] + Math.sin(a) * r, (.5 + .9 * hash2(k, 364)) * (.25 + A.cloud), .95, .96, 1, .5 * A.cloud); }   // the breath of all of them, gathered
  for (let k = 0; k < 60; k++) { const v = fr(t * .09 + hash2(k, 321)), x = 119.5 + hash2(k, 322) * 9 + Math.sin(t * .5 + k) * .3, z = 79.3 + hash2(k, 323) * 8; Sm.pt(x, by + (1 - v) * 6, z, .11, 1, 1, 1, .75 * sst(0, 6, t)); }   // by evening it means to snow
  if (A.s === 1 && st > .3) { const op = ease((st - .3) / .6); M.box(124, by + .78, 79.06, .8 * op, 1.56, .05, [1, .82, .5]); G.pt(124, by + .9, 79.3, 5, 1, .75, .4, .45 * op);
    const pos = []; for (let k = 0; k < N2; k++) { const a = k * .524 + .3, r = .95 + 1.5 * hash2(k, 324); let sx = LP[0] + Math.cos(a) * r, sz = LP[2] + Math.sin(a) * r * .8; if (Math.hypot(sx - 125.1, sz - 86.2) < 1.7) { sx -= 1.2; sz -= .9; } const v = ease((st - .8 - k * .45) / 2.6), x = lerp(124, sx, v), z = lerp(79.5, sz, v); pos.push([x, z, v, sx, sz]); }
    if (TAP) { let b = -1, bd = .28; pos.forEach((p, k) => { if (p[2] < 1) return; const q = ndc(p[0], by + .9, p[1]); if (q) { const dd = Math.hypot(q[0] - TAP.x, (q[1] - TAP.y) * .6); if (dd < bd) { bd = dd; b = k; } } }); if (b >= 0) { A.gr[b] = t; sfx('laugh'); A.cloud = Math.min(1, A.cloud + .08); } }
    pos.forEach((p, k) => { if (st < .8 + k * .45) return; const x = p[0], z = p[1], on = x > 121.5 && x < 124.5 && z > 80.6 && z < 82.4, yy = by + (on ? .45 : 0), g = A.gr[k] ? t - A.gr[k] : 99, hi = g < 1.6, mate = pos[k % 2 ? k - 1 : k + 1], hd = hi ? Math.atan2(86.2 - z, 125.1 - x) : Math.atan2(mate[4] - p[4], mate[3] - p[3]);
      if (p[2] < 1) { person(x, z, COAT[k % 6], .9, yy, Math.atan2(p[4] - 79.5, p[3] - 124)); return; }
      const hop = hi ? Math.abs(Math.sin(g * 7)) * .1 : 0; person(x, z, COAT[k % 6], .9, yy + hop); if (hi) M.box(x - Math.sin(hd) * .2, yy + hop + .98, z + Math.cos(hd) * .2, .08, .34, .08, COAT[k % 6]);   // greeted: a wave, a laugh, a cloud
      const a = fr(t * .28 + k * .37 + (hi ? g : 0)), big = hi ? 1.8 : 1, w = ease((a - .35) / .65); Sm.pt(lerp(x + Math.cos(hd) * (.2 + a * .3), LP[0], w * .6), lerp(yy + .95 + a * .5, LP[1] - .5, w * .6), lerp(z + Math.sin(hd) * (.2 + a * .3), LP[2], w * .6), (.3 + a * .7) * big, .95, .96, 1, (1 - a) * .7); }); }
}

// ---------- 一月 拨烬: the fire was banked for the night; at first light rake the ash off, and one breath brings it back
function rake() {
  const px = 84.5, pz = 49.5, y = gy(px, pz), t = A.t, dt = A.dt;
  if (first('i')) { A.hint = '来回拖：拨开灰'; A.look = false; A.rk = 0; A.bl = 0; A.clock = 7.5; A.pm = 0; A.sc = 0; }
  { const up = A.s === 2 ? ease((st - 4.5) / 2.6) : 0; eye(83.4, y + .82 + .2 * up, 48.4, lerp(px, 87.8, up), y + .1 + 1.5 * up, lerp(pz, 52.8, up)); }
  let sx = Math.sin(t * 1.1) * .15;
  if (A.s === 0) { if (GS.down) { const dm = Math.max(0, GS.moved - A.pm); A.pm = GS.moved; A.rk += dm * 1.5; A.sc += dm; sx = cl(GS.dx * 4, -1, 1); if (A.sc > .09) { A.sc = 0; sfx('scrape'); } } else { A.pm = 0; if (st > 5.5) { A.rk += dt * .3; sx = Math.sin(t * 5); if (fr(t * 1.6) < dt * 1.6) sfx('scrape'); } } if (A.rk >= 1) { A.rk = 1; go(1); A.hint = '按住：吹'; A.hud = '余烬犹红。'; } }
  else if (A.s === 1) { const hold = GS.down ? GS.t > .1 : A.idle > 5; if (hold) { A.bl += dt / 2.8; if (fr(t * 1.5) < dt * 1.5 || first('pf')) sfx('puff', .7); } if (A.bl >= 1) { go(2); A.hint = ''; A.look = true; A.hud = '一吹复燃。'; sfx('whoosh'); end(12); } A.blow = hold ? 1 : 0; }
  else { A.bl = 1; A.clock = lerp(7.5, 8.4, ease(st / 10)); if (st > 5.5) A.hud = '先人薪尽，其火犹传。'; if (hash2(Math.floor(t * 3), 331) > .65 && first('cr' + Math.floor(t * 3))) sfx('crack', .5); }
  const rk = A.rk, bl = A.bl, br = A.s === 1 && A.blow ? .5 + .5 * Math.sin(t * 5) : 0;
  for (let k = 0; k < 8; k++) { const a = k * .785; M.box(px + Math.cos(a) * .66, y + .09, pz + Math.sin(a) * .66, .3, .18, .22, STONE, a + 1.57); }
  M.box(px, y + .02, pz, 1.1, .04, 1.1, [.08, .08, .08]);
  for (let k = 0; k < 10; k++) { const a = hash2(k, 341) * TAU, r = .08 + hash2(k, 342) * .3, e = rk * (.45 + .55 * hash2(k, 343)), hot = Math.min(1, e * (.5 + .5 * bl + .3 * br)); M.box(px + Math.cos(a) * r, y + .06, pz + Math.sin(a) * r, .13, .07, .11, [lerp(.14, 1, hot), lerp(.05, .2 + .35 * bl, hot), lerp(.04, .05 + .1 * bl, hot)], a); G.pt(px + Math.cos(a) * r, y + .11, pz + Math.sin(a) * r, .9 + bl, 1, .3 + .25 * bl, .08, hot * (.35 + .45 * bl + .2 * br) * (.8 + .2 * Math.sin(t * 6 + k))); }   // the coals under the ash
  for (let k = 0; k < 16; k++) { const a = hash2(k, 344) * TAU, r = .06 + hash2(k, 345) * .34, o = rk * (.2 + .32 * hash2(k, 346)); M.box(px + Math.cos(a) * (r + o), y + .1 - .03 * rk, pz + Math.sin(a) * (r + o), .2 * (1 - .35 * rk), .07 * (1 - .5 * rk), .17 * (1 - .35 * rk), k % 3 ? [.6, .6, .61] : [.74, .74, .75], a); }   // the ash that kept them
  { const h = vs(.28, -.26, .46), tip = [px + R[0] * sx * .42 - F[0] * .05, y + .1, pz + R[2] * sx * .42 - F[2] * .05]; if (A.s < 2) { stick(h, tip, .03, [.12, .12, .13]); M.box(h[0], h[1], h[2], .09, .1, .09, [.3, .2, .16]); } if (A.s === 0 && GS.down && Math.abs(sx) > .1) Sm.pt(tip[0], y + .2, tip[2], .5, .62, .62, .63, .3); }   // the poker
  if (A.s >= 1) { const n = Math.floor(bl * 8) + (br > 0 ? 5 : 0); for (let k = 0; k < n; k++) { const v = fr(t * (1.1 + hash2(k, 347)) + k * .37); G.pt(px + Math.sin(k + t) * .25 + v * .3 * Math.sin(k), y + .15 + v * (.7 + .9 * bl), pz + Math.cos(k * 2) * .25, .2, 1, .6, .16, (1 - v) * .8); } }
  if (A.s === 2) { const f = ease(st / 2); M.box(px, y + .2, pz, .8, .15, .17, WOOD, .5); M.box(px, y + .3, pz, .75, .14, .16, [.4, .28, .17], -.6); for (let k = 0; k < 9; k++) { const v = fr(t * 1.6 + k * .21); G.pt(px + Math.sin(t * 9 + k) * .24 * (1 - v * .6), y + .3 + v * (.3 + .42 * f), pz + Math.cos(t * 7 + k * 2) * .24 * (1 - v * .6), 1.0 * (1 - v * .5) * f, 1, .42 + .25 * hash2(k, 348), .08, .5); } G.pt(px, y + .3, pz, 4, 1, .45, .12, .08 * f);
    for (let k = 0; k < 6; k++) { const v = fr(t * .3 + k / 6); Sm.pt(px + Math.sin(k) * .2, y + .8 + v * 6, pz, .6 + v * 2, .62, .6, .58, .28 * (1 - v)); }
    LF.chim.forEach((c, i) => { if (Math.hypot(c[0] - px, c[2] - pz) > 13) return; const on = ease((st - 1.5 - (i % 5) * .9) / 2); for (let k = 0; k < 4; k++) { const v = fr(t * .16 + k / 4 + i * .13); Sm.pt(c[0] + v * 1.2, c[1] + .4 + v * 5, c[2], 1 + v * 2.2, .86, .86, .88, .32 * on * (1 - v)); } });   // the neighbours' chimneys start one by one
    if (st > 5 && st < 11) { const x = lerp(80, 94, (st - 5) / 6), a = fr(t * 1.4); person(x, 52.4, COAT[2], .95, gy(x, 52.4), 0); Sm.pt(x + .35 + a * .2, gy(x, 52.4) + .95 + a * .3, 52.4, .22 + a * .4, .95, .96, 1, .5 * (1 - a)); } }   // an early runner goes by
}

// ---------- 二月 滑橇: down the packed run on the west bluff and out across the frozen bog
function sled() {
  const CH = LF.chute, t = A.t, dt = A.dt, hY = LF.chuteY, RED2 = [.78, .16, .13], SK = [[31, 42.3], [33.5, 46.2]], kd = (x, z) => kind[I(cl(Math.floor(x), 0, LF.N - 1), cl(Math.floor(z), 0, LF.N - 1))];
  if (first('i')) { A.hint = '向前拖：蹬出去'; A.look = false; A.x = 8.25; A.z = CH.z; A.v = 0; A.vz = 0; A.th = 0; A.roll = 0; A.wind = 0; A.air = -9; A.hit = [0, 0]; A.bump = -9; }
  const sx = GS.down ? cl(GS.dx * 4, -1, 1) : 0;
  if (A.s === 0) { if ((REL && REL.dy < -.04) || TAP || st > 5.5) { go(1); A.v = 1.7; A.hint = '左右拖：转向'; sfx('swish'); sfx('cheer', .5); } }
  else if (A.s === 1) {
    if (A.x < CH.x1) { A.v += (A.x > CH.x0 ? 3.3 : .8) * dt; A.x += A.v * dt; A.vz += (sx * 4.4 - A.vz) * Math.min(1, dt * 4); A.z += A.vz * dt * cl(A.v / 3, 0, 1); A.th = Math.atan2(A.vz * .3, Math.max(1, A.v));   // on the run: gravity does the work, you choose the line
      const lim = CH.hw - .55; if (Math.abs(A.z - CH.z) > lim) { A.z = CH.z + Math.sign(A.z - CH.z) * lim; if (Math.abs(A.vz) > 1) { A.shk = .05; sfx('thud', .5); } A.vz *= -.3; }
      if (A.air < -1 && A.x > 17.2 && A.x < 18 && A.z > CH.z + .2) { A.air = t; sfx('swish'); } }
    else { if (first('ice')) { sfx('thud', .4); A.shk = .03; } A.th += sx * 1.5 * dt; A.v = Math.max(0, A.v - (2.3 + A.v * .16) * dt);   // on the ice: the sled keeps what speed it has and goes where you lean
      if (kd(A.x + Math.cos(A.th) * 1.8, A.z + Math.sin(A.th) * 1.8) !== K.BOG) { let d = Math.atan2(44 - A.z, 28 - A.x) - A.th; d = Math.atan2(Math.sin(d), Math.cos(d)); A.th += Math.sign(d) * Math.min(Math.abs(d), 3.4 * dt); if (t - A.bump > 1.5) { A.bump = t; sfx('rustle', .6); } }
      const nx = A.x + Math.cos(A.th) * A.v * dt, nz = A.z + Math.sin(A.th) * A.v * dt; if (kd(nx, nz) === K.BOG) { A.x = nx; A.z = nz; } else A.v *= 1 - Math.min(1, dt * 4);
      if (A.v < .4) { A.v = 0; go(2); A.hint = ''; end(8); } }
    if (A.air > 0 && t - A.air > .62) { A.air = -9; A.shk = .07; sfx('thud'); }
    SK.forEach((p, k) => { if (!A.hit[k] && Math.hypot(A.x - p[0], A.z - p[1]) < 1) { A.hit[k] = t; sfx('laugh'); } }); }
  else { if (st > 1.5) A.hud = '童子之橇，磨西坡光可鉴人。'; if (st > 2) A.look = true; if (st > .6 && first('ch2')) sfx('cheer', .5); }
  A.wind = cl(A.v / 9, 0, 1); LF.fpFov = 12 * A.wind; A.roll += ((A.s === 1 ? -sx * .16 * cl(A.v / 4, 0, 1) : 0) - A.roll) * Math.min(1, dt * 5); LF.fpRoll = A.roll;
  const air = A.air > 0 ? Math.sin((t - A.air) / .62 * Math.PI) * .55 : 0, x = A.x, z = A.z, sy = hY(x) + air, pitch = x < CH.x1 ? Math.atan2(hY(x + 1) - hY(x), 1) : 0;
  let yaw = A.th; if (A.s === 2) { let d = Math.atan2(CH.z - z, 16 - x) - A.th; d = Math.atan2(Math.sin(d), Math.cos(d)); yaw = A.th + d * ease(st / 2); }
  const c = Math.cos(yaw), n = Math.sin(yaw), back = A.s === 2 ? ease(st / 2) : 0;
  eye(x - Math.cos(A.th) * .2, sy + .64 + Math.sin(t * 31) * .012 * A.wind, z - Math.sin(A.th) * .2, x + c * 4, lerp(hY(x + Math.cos(A.th) * 3.2) + air * .6 + .3, sy + .64 + Math.tan(Math.atan2(hY(15) + .8 - sy - .64, Math.hypot(15 - x, CH.z - z))) * 4, back), z + n * 4);
  // the sled's nose, the rope, your mittens
  if (A.s < 2 || st < 1) { const ct = Math.cos(A.th), nt = Math.sin(A.th), nx = x + ct * .62, nz = z + nt * .62, ny = hY(nx) + air + .1; M.box(nx, ny, nz, .55, .07, .46, RED2, -A.th, 0, pitch); M.box(nx + ct * .3, ny + .09 + pitch * .3, nz + nt * .3, .07, .2, .46, RED2, -A.th, 0, pitch);
    for (const d of [-1, 1]) { const h = vs(d * .2, -.27, .46); M.box(h[0], h[1], h[2], .1, .1, .12, [.2, .32, .62]); stick(h, [nx + ct * .28 - nt * d * .2, ny + .12, nz + nt * .28 + ct * d * .2], .02, [.8, .75, .6]); } }
  if (A.s === 1 && A.v > 2) for (let k = 0; k < 4; k++) Sm.pt(x - Math.cos(A.th) * (.3 + k * .35), sy + .2 + k * .08, z - Math.sin(A.th) * (.3 + k * .35) + (Math.abs(sx) > .2 ? -Math.sign(sx) * (.3 + k * .15) : Math.sin(k * 2) * .3), 1 + k * .3, .95, .97, 1, .32 * (1 - k / 4) * A.wind * (Math.abs(sx) > .2 ? 1.6 : 1));
  for (let k = 0; k < 30; k++) { const X = (Math.floor(x / 1.6) + (k % 6) - 1) * 1.6 + hash2(k, 351) * .9, Z = x < CH.x1 ? CH.z + (hash2(Math.floor(X * 3), 352) - .5) * 5 : (Math.floor(z / 1.6) + Math.floor(k / 6) - 2) * 1.6 + hash2(k + Math.floor(X), 353) * .9; if (X < CH.x1 || kd(X, Z) === K.BOG) M.box(X, hY(X) + .02, Z, .14, .03, .1, [.8, .85, .92], k); }   // marks in the snow and scratches on the ice, so that the speed shows
  M.box(17.6, hY(17.6) + .16, CH.z + 1.5, .9, .34, 2, SNOW, 0, 0, Math.atan2(hY(18.6) - hY(17.6), 1) + .35);   // a kicker built on one side of the run
  for (let k = 0; k < 6; k++) { const kx = 10 + k * 2.9, kz = CH.z + (k % 2 ? 1 : -1) * (CH.hw + .6); cheerer(kx, kz, COAT[k % 6], .72, hY(kx) + .3, Math.atan2(z - kz, x - kx), k); }
  for (let k = 0; k < 2; k++) person(6.6 + k * .5, CH.z + (k ? 1.3 : -1.2), SHIRT[k + 2], .72, gy(7, CH.z));
  SK.forEach((p, k) => { const hop = A.hit[k] ? Math.max(0, Math.sin(Math.min(1, (t - A.hit[k]) / .6) * Math.PI)) * .4 : 0, a = t * .9 + k * 2; person(p[0] + Math.cos(a) * .5, p[1] + Math.sin(a) * .5 + (A.hit[k] ? (k % 2 ? .8 : -.8) * Math.min(1, (t - A.hit[k]) * 2) : 0), COAT[k + 2], .8, hY(30) - .06 + hop, a + 1.57); });   // skaters out on the ice
  if (A.s === 2) { for (let k = 0; k < 12; k++) { const X = CH.x0 + .5 + k * 1, sp = Math.max(0, Math.sin(t * 2.2 + k * 1.9)); G.pt(X, hY(X) + .1, CH.z + (hash2(k, 353) - .5) * 4, 1.2, .95, .98, 1, sp * sp * .8); }
    for (let k = 0; k < 2; k++) { const v = fr((st - .6 - k * 1.4) / 3.4), X = lerp(8.6, 31, v * v * .5 + v * .5), Z = CH.z + (k ? 1.2 : -1.1); if (st > .6 + k * 1.4) { M.box(X, hY(X) + .1, Z, .8, .14, .42, SHIRT[k + 4], 0, 0, Math.atan2(hY(X + 1) - hY(X), 1)); person(X, Z, COAT[k + 1], .7, hY(X) + .15); } } }
}

// ---------- 滑板车: the shared e-scooters, teal, on campus and in town from March to December (the fleet is taken in for January and February).
// Ridden standing, in first person, anywhere a scooter can go: streets, paths, lawns, the woods floor, the trail by the river and over the road bridge; not into the water, the reeds, the crops, bare rock, a wall, or up the bluff
const TEAL = [.05, .6, .6], TYRE = [.07, .07, .08], BARC = [.3, .32, .35], PADC = [.76, .76, .73];
const CORRALS = [[85.5, 86.5, 0], [74.5, 44.5, 0], [64.5, 76.5, Math.PI / 2], [69.5, 96.5, Math.PI / 2], [69.5, 31.5, Math.PI / 2], [121.5, 85.5, 0], [131.5, 91.5, 0], [143.5, 104.5, Math.PI / 2], [100.5, 80.5, 0]];   // the pads where they wait, three to a pad
LF.scoot = { taken: -1, mine: null };
let RM = null;
function rideMap() {
  if (RM) return RM;
  const { N, h, flag, rnd, B, bridge: b, trees, F } = LF, NN = N * N, top = new Float32Array(NN), ok = new Uint8Array(NN), rg = new Float32Array(NN), solid = new Uint8Array(NN), obs = new Map(), RO = [];
  RO[K.ROAD] = 0; RO[K.COURT] = 0; RO[K.PAVE] = .02; RO[K.TRACK] = .05; RO[K.TRAIL] = .25; RO[K.GREEN] = .25; RO[K.TURF] = .35; RO[K.GRASS] = .45; RO[K.SAND] = .8; RO[K.WOODS] = .65;
  for (let c = 0; c < NN; c++) { top[c] = h[c]; const r = RO[kind[c]]; if (r !== undefined) { ok[c] = 1; rg[c] = kind[c] === K.GRASS && (flag[c] & (F.TOWN | F.LAWN)) ? .32 : r; } }
  const decks = [{ x0: b.i0, x1: b.i1, z0: b.j + .08, z1: b.j + 1.92, y: x => b.yAt(x) + .04 }];
  const r = B.rec;   // houses, halls, walls and stands: whatever stands across most of a cell at a rider's height
  for (let q = 0; q < r.length; q += 6) { const x0 = r[q], y0 = r[q + 1], z0 = r[q + 2], x1 = r[q + 3], y1 = r[q + 4], z1 = r[q + 5];
    if (x0 >= b.i0 - .3 && x1 <= b.i1 + .3 && z0 >= b.j - .6 && z1 <= b.j + 2.6) continue;   // the road bridge is ridden on, not round
    for (let j = Math.max(0, Math.floor(z0)); j <= Math.min(N - 1, Math.floor(z1 - 1e-6)); j++) for (let i = Math.max(0, Math.floor(x0)); i <= Math.min(N - 1, Math.floor(x1 - 1e-6)); i++) {
      const c = I(i, j), g = h[c], ox = Math.min(x1, i + 1) - Math.max(x0, i), oz = Math.min(z1, j + 1) - Math.max(z0, j); if (ox * oz >= .3 && y0 < g + 1.3 && y1 > g + .35) solid[c] = 1; } }
  const ob = (x, z, rr, y) => { const c = I(Math.floor(x), Math.floor(z)); let a = obs.get(c); if (!a) obs.set(c, a = []); a.push([x, z, rr, y]); };
  for (const t of trees) ob(t.x, t.z, t.type === 7 ? 1.45 : t.type === 4 ? t.r * .8 : .45 * Math.max(.8, t.r / 2.2), t.y);   // trunks; a spruce or a redbud by its low crown
  for (let c = 0; c < NN; c++) if ((flag[c] & F.SLOPE) && (flag[c] & F.RIGHT) && rnd[c] <= .016) ob(c % N + .5, (c / N | 0) + .5, .7 * (1.2 + rnd[c] * 60), h[c]);   // the boulders on the bluff
  for (const l of LF.lamps) ob(l[0], l[2], .12, l[1] - 2.45);
  for (const f of LF.fences || []) { const L = Math.hypot(f[2] - f[0], f[3] - f[1]); for (let u = 0; u <= L; u += .45) { const x = lerp(f[0], f[2], u / L), z = lerp(f[1], f[3], u / L); ob(x, z, .16, h[I(Math.floor(x), Math.floor(z))]); } }   // the farm's fences
  RM = { top, ok, rg, solid, obs, decks };
  const free = (i, j) => { const c0 = I(i, j); for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const c = I(i + di, j + dj); if (!ok[c] || solid[c] || top[c] !== top[c0] || kind[c] === K.ROAD) return false; }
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
  SHOE_W: [.22, .24, .28], SHOE_C: [.28, .20, .14]
};
var _p0 = [0, 0, 0], _p1 = [0, 0, 0], _p2 = [0, 0, 0], _p3 = [0, 0, 0];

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
  rideMap();
  var dt = A.dt, keys = LF.keys || {}, cars = LF.cars || [];
  if (first('init')) {
    A.x = A.from.x; A.z = A.from.z; A.hd = A.from.hd; A.y = surf(A.x, A.z);
    A.v = 0; A.str = .18; A.lean = -.16; A.pit = 0; A.slp = 0; A.dist = 0;
    A.kt = 0; A.kb = 0; A.ks = 0; A.revT = 0; A.bellT = 0; A.bumpCd = 0; A.honkCd = 0;
    A.gauge = [0, 0, 0]; A.mini = [0, 0, 0]; A._r = {}; A.hud = ''; A.gOn = false; A.speed = 0;
    A.stopT = 0; A.accP = 0; A.headYaw = 0; A.pv = 0; A.revBeep = false;   // (round 2) brake dive, a look round when stopped, the reverse click
  }
  A.bumpCd = Math.max(0, A.bumpCd - dt);
  A.honkCd = Math.max(0, A.honkCd - dt);
  A.bellT = Math.max(0, A.bellT - dt);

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

    // Bell on quick tap or space bar
    if (TAP || keys.ring) { sfx('ring', .85); A.bellT = .45; keys.ring = false; }

    // Keyboard input ramps
    A.kt = cl(A.kt + (keys.up ? 3.2 : -5.0) * dt, 0, 1);
    A.kb = cl(A.kb + (keys.down ? 4.5 : -6.0) * dt, 0, 1);
    var kd = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
    if (kd) A.ks = cl(A.ks + kd * 3.8 * dt, -1, 1);
    else A.ks = Math.abs(A.ks) <= 5.5 * dt ? 0 : A.ks - Math.sign(A.ks) * 5.5 * dt;

    // One-finger stick overrides keyboard while dragging
    if (GS.down && GS.moved) {
      var dy = -GS.dy, ax = Math.abs(GS.dx);
      if (dy > SC.DZ_Y) thr = Math.pow(cl((dy - SC.DZ_Y) / (SC.FULL_UP - SC.DZ_Y), 0, 1), 1.35);
      if (-dy > SC.DZ_Y) brk = Math.pow(cl((-dy - SC.DZ_Y) / (SC.FULL_DN - SC.DZ_Y), 0, 1), 1.35);
      if (ax > SC.DZ_X) {
        var sn = Math.sign(GS.dx) * cl((ax - SC.DZ_X) / (SC.FULL_X - SC.DZ_X), 0, 1);
        strCmd = sn * (.35 + .65 * Math.abs(sn));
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
    // (Gemini round 2) brake dive and launch squat; a click when reverse engages; a whoosh downhill; at a stop the gaze lifts to the horizon and a small sideways push looks round
    var dv = (A.v - A.pv) / Math.max(dt, .01); A.pv = A.v;
    A.accP += (cl(dv * .006, -.030, .022) - A.accP) * Math.min(1, dt * 8);
    if (A.revT > SC.REV_HOLD && !A.revBeep) { sfx('tick', .25); A.revBeep = true; }
    if (A.revT === 0) A.revBeep = false;
    if (A.v > 2.95 && A.bumpCd <= 0) { sfx('whoosh', .22); A.bumpCd = 1.4; }
    if (Math.abs(A.v) < .04 && thr < .05 && brk < .05) {
      A.stopT += dt;
      if (A.stopT > .35 && Math.abs(strCmd) < .55) { A.headYaw = cl(A.headYaw + strCmd * 1.4 * dt, -.52, .52); strCmd = 0; }
    } else { A.stopT = 0; A.headYaw *= Math.max(0, 1 - 9 * dt); }
    viewPit = lerp(SC.BASE_PIT, -.025, sst(.45, 1.35, A.stopT)) + A.accP;

    // Steering (speed-limited bicycle model blended into low-speed foot pivot) & lean
    var maxStr = lerp(SC.STR_LO, SC.STR_HI, sst(.3, SC.V_MAX, Math.abs(A.v))) * (.72 + .28 * grip);
    A.str += (strCmd * maxStr - A.str) * Math.min(1, dt * 10);
    var omega = lerp(strCmd * SC.WALK_W, (A.v / SC.WB) * Math.tan(A.str), sst(.06, .28, Math.abs(A.v)));
    A.hd += omega * dt;
    A.lean += (cl(A.v * omega * SC.LEAN_K, -SC.LEAN_MAX, SC.LEAN_MAX) - A.lean) * Math.min(1, dt * 7);

    // Move & resolve collisions: walls/parapets -> trees/posts -> cars
    ch = Math.cos(A.hd); sh = Math.sin(A.hd);
    var nx = A.x + ch * A.v * dt, nz = A.z + sh * A.v * dt;
    var bump = function (imp) {
      if (imp > .45 && A.bumpCd <= 0) {
        sfx('thud', cl(imp * .42, .25, .85));
        A.shk = Math.max(A.shk || 0, cl(imp * .028, .025, .07));
        A.bumpCd = .35;
      }
    };
    var nose = function (x, z) { return A.v <= .05 || pass(x, z, x + ch * .36, z + sh * .36); };   // (round 2) forward only, 0.36 ahead   // (integration) the front wheel and the bar must not go into a wall either
    if (!pass(A.x, A.z, nx, nz) || !nose(nx, nz)) {
      var px = pass(A.x, A.z, nx, A.z) && nose(nx, A.z), pz = pass(A.x, A.z, A.x, nz) && nose(A.x, nz);
      if (px && !pz) { nz = A.z; bump(Math.abs(sh * A.v)); A.v *= cl(Math.abs(ch) * .92, .2, .92); }
      else if (pz && !px) { nx = A.x; bump(Math.abs(ch * A.v)); A.v *= cl(Math.abs(sh) * .92, .2, .92); }
      else { nx = A.x; nz = A.z; bump(Math.abs(A.v)); A.v *= -.15; }
    }
    var obs = near(nx, nz);
    if (LF.roadAnimals) for (var ra = 0; ra < LF.roadAnimals.length; ra++) { var an = LF.roadAnimals[ra]; if (Math.abs(an.x - nx) < 2 && Math.abs(an.z - nz) < 2) obs.push([an.x, an.z, an.type === 'deer' ? .32 : .2, A.y]); }   // a deer or goose on the road is in the way too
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
    // (Gemini round 2) cars: a nudge to slip past a slower car going the same way, a soft match behind it, a hard knock only head-on or from the side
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

  // Publish HUD, audio, minimap, and world rider handle
  A.speed = Math.round(Math.abs(A.v) * SC.KMH);
  A.mini[0] = A.x; A.mini[1] = A.z; A.mini[2] = A.hd;
  A._r.x = A.x; A._r.z = A.z; A._r.y = A.y; A._r.hd = A.hd; A._r.v = A.v; LF.rider = A._r;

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

  // Camera: look into turns, 85% hill pitch, VOR roll, speed FOV
  wp(_p0, SC.EYE_F, SC.EYE_H + bob * .45, 0);
  var lyw = A.hd + A.str * .42 + A.lean * .35 + (A.headYaw || 0), cpit = A.pit * .85 + viewPit;
  var ccp = Math.cos(cpit);
  eye(_p0[0], _p0[1], _p0[2], _p0[0] + Math.cos(lyw) * ccp * 10, _p0[1] + Math.sin(cpit) * 10, _p0[2] + Math.sin(lyw) * ccp * 10);
  LF.fpRoll = -A.lean * .85;
  LF.fpFov = 7 * sst(.5, 3.3, A.v);

  // First-person scooter geometry (22 boxes)
  // (Gemini round 2) slimmer sleeves entering from the lower corners, hands round the grips with thumbs, a bar narrow enough for a 390-px phone
  var ry = -A.hd, sry = -(A.hd + A.str), cold = E.m === 0 || E.m >= 8, sum = E.m >= 3 && E.m <= 5;
  var handC = cold ? SC.GLOVE : SC.SKIN;
  var slvC = sum ? SC.SKIN : cold ? SC.COAT : (E.m >= 6 ? SC.FAL_SLV : SC.SPR_SLV);
  var slvTh = sum ? .032 : cold ? .046 : .038;
  wp(_p0, .46, .14 + bob, 0); bp(_p1, 0, -.01, 0); stick(_p0, _p1, .034, SC.TEAL);                       // stem
  bp(_p0, 0, -.044, 0); M.box(_p0[0], _p0[1], _p0[2], .044, .038, .044, SC.DTEAL, sry, A.lean, A.pit);  // collar
  bp(_p0, 0, 0, -.148); bp(_p1, 0, 0, .148); stick(_p0, _p1, .020, SC.DARK);                            // handlebar
  bp(_p0, 0, 0, -.112); M.box(_p0[0], _p0[1], _p0[2], .027, .027, .068, SC.GRIP, sry, A.lean, A.pit);  // grips
  bp(_p0, 0, 0, .112); M.box(_p0[0], _p0[1], _p0[2], .027, .027, .068, SC.GRIP, sry, A.lean, A.pit);
  bp(_p0, .008, .013, 0); M.box(_p0[0], _p0[1], _p0[2], .060, .022, .068, SC.DARK, sry, A.lean, A.pit); // console
  bp(_p0, .002, .025, 0); M.box(_p0[0], _p0[1], _p0[2], .044, .006, .054, A.gOn ? SC.SCR_ON : SC.SCR_OFF, sry, A.lean, A.pit);
  A.gauge[0] = _p0[0]; A.gauge[1] = _p0[1] + .005; A.gauge[2] = _p0[2];
  bp(_p0, .004, .017, -.066 + (A.bellT > 0 ? .004 * Math.sin(A.bellT * 60) : 0));                       // bell, brake lever, thumb throttle, headlight
  M.box(_p0[0], _p0[1], _p0[2], .022, .017, .022, SC.METAL, sry, A.lean, A.pit);
  bp(_p0, .038 - brk * .018, -.003, -.096); M.box(_p0[0], _p0[1], _p0[2], .011, .009, .052, SC.METAL, sry, A.lean, A.pit);
  bp(_p0, -.016, .007 - thr * .011, .068); M.box(_p0[0], _p0[1], _p0[2], .019, .013, .022, SC.TEAL, sry, A.lean, A.pit);
  bp(_p0, .036, -.022, 0); M.box(_p0[0], _p0[1], _p0[2], .030, .028, .040, SC.DARK, sry, A.lean, A.pit);
  bp(_p0, .052, -.022, 0); M.box(_p0[0], _p0[1], _p0[2], .008, .019, .028, SC.LENS, sry, A.lean, A.pit);
  bp(_p0, 0, .002, -.112); M.box(_p0[0], _p0[1], _p0[2], .042, .036, .048, handC, sry, A.lean, A.pit);  // hands, thumbs, forearms
  bp(_p0, -.010, .009, -.084); M.box(_p0[0], _p0[1], _p0[2], .026, .016, .018, handC, sry, A.lean, A.pit);
  bp(_p2, -.026, -.012, -.116); wp(_p3, .04, .44, -.26); stick(_p3, _p2, slvTh, slvC);
  bp(_p0, 0, .002, .112); M.box(_p0[0], _p0[1], _p0[2], .042, .036, .048, handC, sry, A.lean, A.pit);
  bp(_p0, -.010, .009, .084); M.box(_p0[0], _p0[1], _p0[2], .026, .016, .018, handC, sry, A.lean, A.pit);
  bp(_p2, -.026, -.012, .116); wp(_p3, .04, .44, .26); stick(_p3, _p2, slvTh, slvC);
  // Deck & staggered shoes (visible when looking down during unlock or steep drops)
  wp(_p0, .14, .085, 0); M.box(_p0[0], _p0[1], _p0[2], .40, .032, .12, SC.TEAL, ry, A.lean, A.pit);
  wp(_p0, .14, .106, 0); M.box(_p0[0], _p0[1], _p0[2], .36, .014, .10, SC.DARK, ry, A.lean, A.pit);
  var shoeC = cold ? SC.SHOE_C : SC.SHOE_W;
  wp(_p0, .21, .14, -.02); M.box(_p0[0], _p0[1], _p0[2], .16, .052, .064, shoeC, ry + .15, A.lean, A.pit);
  wp(_p0, .03, .14, .025); M.box(_p0[0], _p0[1], _p0[2], .16, .052, .064, shoeC, ry - .25, A.lean, A.pit);

  // Night lights, unlock scan glint, rain/snow spray
  var lit = cl(E.night * 1.15 + E.fog * .4 + E.oc * .25, 0, 1);
  if (A.s === 0 && !A.gOn) {
    bp(_p0, .004, .034, lerp(-.024, .024, cl(A.st / .42, 0, 1)));
    G.pt(_p0[0], _p0[1], _p0[2], .05, .15, .95, .88, .75);
  }
  if (A.gOn) G.pt(A.gauge[0], A.gauge[1], A.gauge[2], .026, .10, .88, .80, .05 + .13 * lit);   // (round 2) a small dash glow, not a halo
  if (lit > .05) {
    bp(_p0, .072, -.024, 0); G.pt(_p0[0], _p0[1], _p0[2], .09, .98, .98, .90, .28 + .42 * lit);
    var bhd = A.hd + A.str * .65, bch = Math.cos(bhd), bsh = Math.sin(bhd), brx = -bsh, brz = bch;
    var bm = [[2.2, 0, .24, 1.8, .68], [3.5, -.42, .28, 2.2, .52], [3.5, .42, .28, 2.2, .52], [5.2, -.72, .32, 2.8, .36], [5.2, .72, .32, 2.8, .36], [7.2, 0, .38, 3.4, .22]];   // (round 2) a six-sprite cone on the road ahead
    for (var k = 0; k < 6; k++) { var b = bm[k], lx = A.x + bch * b[0] + brx * b[1], lz = A.z + bsh * b[0] + brz * b[1]; G.pt(lx, surf(lx, lz) + b[2], lz, b[3], 1.0, .98, .88, b[4] * lit); }
    if (E.fog > .2 || E.rain > .3) { wp(_p0, 1.1, .64, 0); Sm.pt(_p0[0], _p0[1], _p0[2], .75, .85, .9, .9, .14 * lit * Math.max(E.fog, E.rain)); }
    if (brk > .1) { wp(_p0, -.55, .14, 0); G.pt(_p0[0], _p0[1], _p0[2], .7, 1, .12, .08, .25 * lit); }
  }
  if (Math.abs(A.v) > .6 && (E.rain > .2 || snow > .15)) {
    var sd = (A.t * 30 & 1) ? .11 : -.11;
    wp(_p0, -.32, .12, sd);
    Sm.pt(_p0[0], _p0[1], _p0[2], .22, snow > .15 ? .92 : .75, snow > .15 ? .94 : .78, .85, .28 * Math.max(E.rain, snow));
  }
}

const ACTS = [reedbirds, kick, capsUp, gather, float, mushrooms, golf, campfire, stargaze, breath, rake, sled];
LF.runAct = function () { A = LF.act; st = A.st; GS = LF.g; TAP = GS.tap; REL = GS.rel; A.idle = GS.down ? 0 : (A.idle || 0) + A.dt; LF.dark = 0; LF.mushGrow = 1; LF.fpRoll = 0; LF.fpFov = 0; if (A.ride) ride(); else { LF.rider = null; ACTS[A.m](); } if (LF.fp && LF.api) { LF.api.cam.tx = LF.fp[0]; LF.api.cam.tz = LF.fp[2]; } };
})();
