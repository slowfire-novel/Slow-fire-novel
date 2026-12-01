'use strict';
/* life.js: what happens in each month of the fu, drawn fresh every frame, and the eleven people as portrait medallions. */
(function () {
const LF = window.LF, THREE = window.THREE;
const { M, G, Sm, E, C, mix, sst, lerp, pulse, cl, hash2, spots, gy, RIV, CRK, roadY, hwAt, N, K, kind, I, camera } = LF;
const fr = x => x - Math.floor(x), TAU = Math.PI * 2, SKIN = [.86, .7, .58];
let WY = LF.WY, BOGY = LF.BOGY;   // these follow the water's level through the year
const SHIRT = [0xd9534f, 0x4a7fc1, 0xe8b23a, 0x5aa469, 0x8e6bbf, 0xe07b39, 0xf2f2f0, 0x39424e].map(C);
const NPCR = [[68.5, 30, 68.5, 110, 1.5], [70, 42, 100, 42], [70, 52, 96, 52], [130.5, 62, 130.5, 116, 1.5], [144, 64, 144, 114], [118, 74, 156, 74], [118, 102, 156, 102], [70, 88.5, 87, 88.5, 1.6], [115, 88.5, 152, 88.5, 1.6], [74.5, 75.5, 82.5, 83.5, .3], [75, 84, 83, 76, .3], [133, 90, 142, 90, .4], [133, 99.3, 142, 99.3, .4], [47, 88.5, 66, 88.5, 1.6]];
const LEAFC = [[.85, .45, .15], [.9, .72, .2], [.7, .25, .15]], FOAM = [.86, .9, .93], CRKREV = LF.nearest(RIV, CRK[0][0], CRK[0][1])[0] < LF.nearest(RIV, CRK[CRK.length - 1][0], CRK[CRK.length - 1][1])[0];
const COAT = [[.16, .18, .24], [.3, .2, .16], [.2, .28, .24], [.42, .14, .14], [.24, .24, .3], [.5, .46, .4]], DOG = [[.55, .4, .25], [.2, .18, .16], [.85, .82, .75]];
const SCARF = [[.75, .2, .18], [.9, .72, .2], [.9, .88, .8], [.2, .45, .6]];
const SHADOW = [.07, .09, .07], PANTS = [.16, .18, .24], HAIR = [[.1, .08, .07], [.3, .2, .12], [.55, .42, .25], [.12, .1, .1]]; let NOW = 0;
// a small person: two legs, a body, two arms, a head and hair set back from the face, on a patch of shadow. Given a heading, the legs and arms swing
function person(x, z, c, s, y, hd) {   // dressed for the month: short sleeves and shorts in summer, long sleeves in spring and autumn, a long coat, a hat and a scarf from November to February
  s = s || 1; y = y === undefined ? gy(x, z) : y; const mv = hd !== undefined, w = mv ? Math.sin(NOW * 9 + x * 3 + z * 5) : 0, fx = mv ? Math.cos(hd) : 0, fz = mv ? Math.sin(hd) : 0, px = mv ? -fz : 1, pz = mv ? fx : 0;
  const mo = E.m, hot = mo >= 3 && mo <= 5, mild = mo === 2 || mo === 6, cold = mo >= 8 || E.S > .3, id = ((x * 7 + z * 13) | 0) & 3, cc = cold ? [c[0] * .55 + .08, c[1] * .55 + .08, c[2] * .55 + .1] : c, arm = hot || mild ? SKIN : cc, leg = hot ? SKIN : PANTS;
  M.box(x, y + .012, z, .5 * s, .02, .5 * s, SHADOW);
  M.box(x + px * .08 * s + fx * w * .1 * s, y + .19 * s, z + pz * .08 * s + fz * w * .1 * s, .11 * s, .38 * s, .11 * s, leg); M.box(x - px * .08 * s - fx * w * .1 * s, y + .19 * s, z - pz * .08 * s - fz * w * .1 * s, .11 * s, .38 * s, .11 * s, leg);
  if (hot) M.box(x, y + .35 * s, z, .3 * s, .14 * s, .25 * s, PANTS);                                                             // shorts
  if (cold) { M.box(x, y + .5 * s, z, .35 * s, .58 * s, .29 * s, cc); M.box(x, y + .8 * s, z, .27 * s, .07 * s, .27 * s, SCARF[id]); }   // a long coat and a scarf
  else M.box(x, y + .58 * s, z, .3 * s, .42 * s, .24 * s, cc);
  M.box(x + px * .2 * s - fx * w * .09 * s, y + .58 * s, z + pz * .2 * s - fz * w * .09 * s, .08 * s, .36 * s, .08 * s, arm); M.box(x - px * .2 * s + fx * w * .09 * s, y + .58 * s, z - pz * .2 * s + fz * w * .09 * s, .08 * s, .36 * s, .08 * s, arm);
  M.box(x, y + .93 * s, z, .2 * s, .22 * s, .2 * s, SKIN);
  if (cold) M.box(x, y + 1.04 * s, z, .24 * s, .13 * s, .24 * s, SCARF[(id + 1) & 3]); else M.box(x - fx * .04 * s, y + 1.03 * s, z - fz * .04 * s, .22 * s, .09 * s, .22 * s, HAIR[id]);   // a knitted hat, or hair set back from the face
}

function path(P, u, off) { const f = cl(u, 0, 1) * (P.length - 1), k = Math.min(P.length - 2, Math.floor(f)), t = f - k, a = P[k], b = P[k + 1], tx = b[0] - a[0], tz = b[1] - a[1], l = Math.hypot(tx, tz) || 1;
  return [lerp(a[0], b[0], t) - tz / l * (off || 0), lerp(a[1], b[1], t) + tx / l * (off || 0), Math.atan2(-tz, tx)]; }
const trailL = u => path(RIV, u, -(hwAt(u) + 3.3));

// fixed places chosen once
const reeds = [], fireflies = [], maples = [];
for (let k = 0; k < 400 && reeds.length < 7; k++) { const i = 12 + Math.floor(hash2(k, 61) * 34), j = 33 + Math.floor(hash2(k, 62) * 22); if (kind[I(i, j)] === K.REED) reeds.push([i + .5, j + .5]); }
for (let k = 0; k < 1500; k++) { const x = hash2(k, 71) * N, z = hash2(k, 72) * N, kd = kind[I(Math.floor(x), Math.floor(z))]; if (kd === K.GRASS || kd === K.WOODS || kd === K.CORN || kd === K.WHEAT || kd === K.TURF || kd === K.REED) fireflies.push([x, gy(x, z), z, hash2(k, 73)]); }
for (const t of LF.trees) if (t.type === 0 && t.x > 52 && t.x < 104 && t.z > 26 && t.z < 108 && maples.length < 16) maples.push(t);
const fair = [146.5, gy(146, 108), 108.5], hill = [8, 44];

function soccer(time, amt) {   // two keepers on their lines, six after the ball, the rest holding their ground; all of them face the ball
  const y = gy(43, 70), kick = LF.act && LF.act.m === 1 ? time - LF.act.t0 : -1;
  let bx = 43 + Math.sin(time * .5) * 4.6, bz = 70 + Math.sin(time * .83 + 1) * 1.6, bh = Math.abs(Math.sin(time * 3)) * .3;
  if (kick >= 0 && kick < 2.2) { const u = kick / 2.2; bx = lerp(43, 48.9, u); bz = 70 + .6 * Math.sin(u * 3); bh = Math.sin(u * Math.PI) * 2.2; }
  for (let k = 0; k < 22; k++) { const team = k % 2; let px, pz;
    if (k < 2) { px = team ? 48.6 : 37.4; pz = 70 + Math.sin(time * .9 + k) * 1.1; }
    else if (k < 8) { const a = k * 1.05 + time * .4; px = bx + Math.cos(a) * (1 + .25 * k); pz = bz + Math.sin(a) * (.8 + .15 * k); }
    else { const hx = 38.6 + ((k - 8) % 7) * 1.45, hz = 68.2 + (((k - 8) / 7) | 0) * 2.2 + team * .7; px = hx + Math.sin(time * (.5 + k * .05) + k) * .7 + (bx - 43) * .25; pz = hz + Math.cos(time * (.6 + k * .04) + k * 2) * .5; }
    px = cl(px, 37.2, 48.8); pz = cl(pz, 67.2, 72.8); person(px, pz, team ? SHIRT[0] : SHIRT[1], .9 * amt, y, Math.atan2(bz - pz, bx - px)); }
  M.box(bx, y + .02, bz, .34 * amt, .02, .34 * amt, SHADOW); M.box(bx, y + .2 + bh, bz, .32 * amt, .32 * amt, .32 * amt, [1, 1, 1]);
}
function crowd(cx, cz, n, rad, seed, time, y) { for (let k = 0; k < n; k++) { const a = hash2(k, seed) * TAU, r = Math.sqrt(hash2(k, seed + 1)) * rad; person(cx + Math.cos(a) * r + Math.sin(time * .5 + k) * .12, cz + Math.sin(a) * r * .6, SHIRT[k % 8], .85, y); } }
function embers(amt) { for (let k = 0; k < LF.chim.length; k += 2) { const c = LF.chim[k]; G.pt(c[0] + .9, c[1] - 2.6, c[2] + 1.2, .9, .9, .25, .08, amt * (.6 + .4 * Math.sin(E.T * 900 + k))); } }

LF.life = function (time, target) {
  const m = E.m, p = E.p, T = E.T, night = E.night, dayl = E.dayl, lit = .3 + .7 * dayl;
  LF.bolt.visible = false; LF.flash = 0; LF.auroraU.uA.value = 0;
  WY = LF.riverY(E); BOGY = LF.bogY(E); NOW = time;

  // --- fog on the river on August and September mornings; dew that glints on the grass at sunrise in July and August; frost that glints in November and December
  if ((m === 5 || m === 6) && p < .3) { const fa = (1 - sst(.14, .28, p)) * (1 - E.rain); if (fa > .01) for (let k = 0; k < 40; k++) { const q = path(RIV, .04 + .92 * fr(k / 40 + time * .0015), (hash2(k, 66) - .5) * 9); Sm.pt(q[0], WY + 1.2 + 2.2 * hash2(k, 67), q[1], 11 + 6 * hash2(k, 68), .86, .88, .9, .2 * fa); } }
  { const dew = (m === 4 || m === 5) && p < .4 ? sst(-3, 2, E.elev) * (1 - sst(12, 24, E.elev)) * (1 - E.rain) : 0, fz = (m === 8 || m === 9) ? E.frost : 0, gl = Math.max(dew, fz);
    if (gl > .02) { const bx = Math.floor(target.x), bz = Math.floor(target.z); for (let k = 0; k < 90; k++) { const x = bx + Math.floor((hash2(k, 71) - .5) * 60) + .5, z = bz + Math.floor((hash2(k, 72) - .5) * 60) + .5; if (x < 1 || z < 1 || x > N - 2 || z > N - 2) continue;
        const kd = kind[I(Math.floor(x), Math.floor(z))]; if (kd !== K.GRASS && kd !== K.TURF && kd !== K.GREEN) continue; const tw = Math.max(0, Math.sin(time * 2.2 + k * 1.7));
        G.pt(x + hash2(k, 73) * .6 - .3, gy(x, z) + .1, z + hash2(k, 74) * .6 - .3, fz > dew ? 1.1 : 1.3, fz > dew ? .9 : .8, .95, 1, gl * tw * .7); } } }
  // --- every month: the river and the creek flow. Flecks of foam ride them downstream; in autumn the flecks are fallen leaves; under ice nothing moves
  if (E.ice < .75) { const fall = m === 7 || m === 8, a = 1 - E.ice;
    for (let k = 0; k < 46; k++) { const u = fr(time * .0045 + k / 46 + hash2(k, 61) * .02), q = path(RIV, .03 + u * .94, (hash2(k, 62) - .5) * 1.4 * hwAt(.03 + u * .94)); M.box(q[0], WY + .04, q[1], .5 * a, .05, .17 * a, fall ? LEAFC[k % 3] : FOAM); }
    for (let k = 0; k < 14; k++) { const u = fr(time * .012 + k / 14), q = path(CRK, CRKREV ? 1 - u : u, (hash2(k, 63) - .5) * .8); M.box(q[0], WY + .04, q[1], .34 * a, .05, .14 * a, fall ? LEAFC[k % 3] : FOAM); } }
  // --- a small jet flies the pattern round the airport whenever the sky is clear; at night it shows its lights
  if (E.oc < .4 && E.fog < .2 && E.snow < .05 && LF.airport) { const a = LF.airport, u = fr(time / 80), L = [[a.x0, a.z, 0], [a.x1 + 30, a.z, 34], [a.x1 + 30, a.z + 34, 46], [a.x0 - 26, a.z + 34, 46], [a.x0 - 26, a.z, 22], [a.x0, a.z, 0]];
    const f = u * 5, k = Math.min(4, Math.floor(f)), t = f - k, A = L[k], B2 = L[k + 1], x = lerp(A[0], B2[0], t), z = lerp(A[1], B2[1], t), y = a.y + .5 + lerp(A[2], B2[2], t), ax = Math.abs(B2[0] - A[0]) > Math.abs(B2[1] - A[1]), sg = ax ? Math.sign(B2[0] - A[0]) : Math.sign(B2[1] - A[1]), W = [.95, .95, .96];
    M.box(x, y, z, ax ? 2.4 : .34, .34, ax ? .34 : 2.4, W); M.box(x, y + .02, z, ax ? .5 : 2.4, .07, ax ? 2.4 : .5, W); M.box(x - (ax ? sg : 0), y + .32, z - (ax ? 0 : sg), ax ? .4 : .07, .5, ax ? .07 : .4, [.71, .2, .16]); M.box(x - (ax ? sg : 0), y + .1, z - (ax ? 0 : sg), ax ? .3 : .9, .06, ax ? .9 : .3, W);
    if (night > .3) { G.pt(x, y - .2, z, 1.6, 1, 1, 1, .5 + .5 * Math.sin(time * 6)); G.pt(x + (ax ? 0 : 1.2), y, z + (ax ? 1.2 : 0), 1, 1, .2, .2, .8); G.pt(x - (ax ? 0 : 1.2), y, z - (ax ? 1.2 : 0), 1, .2, 1, .3, .8); } }
  // --- April: the kart race, a dozen karts lapping the small oval while a crowd looks on
  if (m === 1 && LF.kart) { const kr = pulse(p, .3, .62, .03), kt = LF.kart; if (kr > 0) { const Lk = kt.x1 - kt.x0, per = 2 * Lk + 2 * Math.PI * 2.65;
      for (let k = 0; k < 12; k++) { const R = 2.35 + (k % 3) * .3; let s = fr(time * (.2 + .012 * (k % 5)) + k / 12) * per, x, z;
        if (s < Lk) { x = kt.x0 + s; z = kt.z + R; } else if ((s -= Lk) < Math.PI * 2.65) { const an = s / 2.65; x = kt.x1 + Math.sin(an) * R; z = kt.z + Math.cos(an) * R; } else if ((s -= Math.PI * 2.65) < Lk) { x = kt.x1 - s; z = kt.z - R; } else { const an = (s - Lk) / 2.65; x = kt.x0 - Math.sin(an) * R; z = kt.z - Math.cos(an) * R; }
        M.box(x, kt.y + .14, z, .5 * kr, .16, .34 * kr, SHIRT[k % 8]); M.box(x, kt.y + .3, z, .16 * kr, .18, .16 * kr, [.95, .95, .95]); }
      for (let k = 0; k < 18; k++) person(kt.x0 - 1 + k * .55, kt.z + 4.2 + (k % 2) * .4, SHIRT[(k * 3) % 8], .9 * kr, kt.y, -Math.PI / 2); } }
  // --- every month: townspeople. They keep to the right-hand edge of the streets, the lawn and the square; more of them by day and in fair weather,
  // few in the small hours; some jog, some walk in pairs, some have a dog, and in rain they carry umbrellas
  { const ck = E.clock % 24, busy = (ck < 5 ? .06 : ck < 7 ? lerp(.06, .5, (ck - 5) / 2) : ck < 9 ? lerp(.5, 1, (ck - 7) / 2) : ck < 21 ? 1 : lerp(1, .06, (ck - 21) / 3)) * (1 - .6 * Math.max(E.rain, E.bz, E.storm)) * (1 - .3 * E.S);
    for (let k = 0; k < 96; k++) { const hk = hash2(k, 211), on = sst(0, .12, busy - hk * .94); if (on <= 0) continue;
      const R = NPCR[k % NPCR.length], len = Math.hypot(R[2] - R[0], R[3] - R[1]), jog = k % 9 === 4, v = (jog ? 2.6 : 1.05 + .5 * hash2(k, 5)) / len, f = fr(time * v * .5 + hash2(k, 7)) * 2, u = f < 1 ? f : 2 - f, dir = f < 1 ? 1 : -1;
      const tx = (R[2] - R[0]) / len, tz = (R[3] - R[1]) / len, off = (R[4] || 1.15) * dir, x = lerp(R[0], R[2], u) - tz * off, z = lerp(R[1], R[3], u) + tx * off, y = gy(x, z) + Math.abs(Math.sin(time * (jog ? 11 : 7) + k)) * .05;
      const coat = E.S > .3 || m >= 9 ? COAT[k % COAT.length] : SHIRT[(k * 5) % 8]; person(x, z, coat, 1.15 * on, y, Math.atan2(tz * dir, tx * dir));
      if (k % 5 === 1) person(x - tz * .42 * dir + tx * .1, z + tx * .42 * dir, coat === SHIRT[(k * 5) % 8] ? SHIRT[(k * 3 + 2) % 8] : COAT[(k + 2) % COAT.length], 1.1 * on, y, Math.atan2(tz * dir, tx * dir));
      if (k % 8 === 3) M.box(x + tx * .75 * dir, y + .2, z + tz * .75 * dir, .5 * on, .3 * on, .24 * on, DOG[k % 3]);
      if (E.rain > .15) M.box(x, y + 1.5 * on, z, .9 * on, .07, .9 * on, COAT[(k * 3) % COAT.length]); } }
  // --- every month: traffic, lamps, the signal whose green is short
  const ncar = E.clock > 24 || E.clock < 6 ? 2 : 6;
  for (let k = 0; k < ncar; k++) { const dir = k % 2 ? 1 : -1, x = 46 + fr(time * .011 * dir + k / 6 + .13 * k) * 112, z = 88.5 + (dir > 0 ? 1 : 0), y = roadY(x);
    M.box(x, y + .32, z, 1.3, .45, .62, SHIRT[(k * 3) % 8]); M.box(x, y + .66, z, .7, .28, .56, [.2, .24, .3]);
    if (night > .2) { G.pt(x + dir * .7, y + .35, z, 1.7, 1, .95, .75, night); G.pt(x - dir * .7, y + .35, z, 1, 1, .1, .08, night * .8); } }
  if (night > .05) for (const l of LF.lamps) { G.pt(l[0], l[1], l[2], 3.4, 1, .8, .46, night * .95); G.pt(l[0], l[1] - 2.2, l[2], 7, .5, .36, .16, night * .5); }
  { const s = spots.signal, ph = fr(time / 7), c = ph < .17 ? [.1, 1, .3] : ph < .26 ? [1, .8, .1] : [1, .12, .1]; G.pt(s[0], s[1], s[2], 1.3, c[0], c[1], c[2], .9); }
  // --- chimney smoke through the cold months
  const smoke = [0, 0, 0, 0, 0, 0, 0, 0, .3 * sst(.5, .7, p), 1, .7, .6][m];
  if (smoke > 0) { const g = .3 + .55 * dayl; for (let k = 0; k < LF.chim.length; k++) { const c = LF.chim[k]; for (let q = 0; q < 3; q++) { const a = fr(time * .11 + k * .37 + q / 3); Sm.pt(c[0] + a * (2 + E.wind * 5), c[1] + a * 5, c[2] + a * 1.2, .9 + a * 2.2, g, g, g * 1.03, (1 - a) * .34 * smoke); } } }

  if (m === 0) {            // 三月: 枯苇犹白，赤羽已鸣
    const a = pulse(p, .2, .8, .05); reeds.forEach((r, k) => { const up = Math.max(0, Math.sin(time * .35 + k * 2.1) - .7) * 9, x = r[0] + up * Math.cos(k), z = r[1] + up * Math.sin(k), y = gy(r[0], r[1]) + 2 + up * .5;
      M.box(x, y, z, .34 * a, .2 * a, .2 * a, [.06, .06, .07], k); M.box(x, y + .04, z + .11, .16 * a, .1 * a, .05 * a, [.9, .16, .1], k); });
  } else if (m === 1) {     // 四月
    const sc = pulse(p, .36, .56, .03); if (sc > 0) soccer(time, sc);
    const dv = pulse(p, .53, .65, .03); if (dv > 0) { const x0 = 12 + (p - .53) * 60, z0 = 68; for (let k = 0; k < 16; k++) { const a = time * 3.2 + k * .9, r = .5 + k * .32; Sm.pt(x0 + Math.cos(a) * r, gy(x0, z0) + k * 2.6, z0 + Math.sin(a) * r, 2.6 + k * .45, .74, .66, .5, .36 * dv); } }
    const ev = pulse(p, .64, .84, .03); if (ev > 0) LF.chim.forEach((c, k) => { if (k % 2 === 0) person(c[0] + 1.3 + Math.sin(time * .35 + k) * .7, c[2] + 3.3, SHIRT[k % 8], .85 * ev); });
  } else if (m === 2) {     // 五月
    const wk = pulse(p, .2, .76, .04); if (wk > 0) for (let k = 0; k < 9; k++) { const bike = k % 3 === 0, q = trailL(.21 + fr(time * (bike ? .012 : .004) * (k % 2 ? 1 : -1) + k / 9) * .28); person(q[0], q[1], SHIRT[k % 8], .85 * wk); if (bike) M.box(q[0], gy(q[0], q[1]) + .2, q[1], .8 * wk, .3 * wk, .08 * wk, [.15, .15, .17], q[2]); }
    const gr = pulse(p, .57, .67, .02); if (gr > 0) { const y = gy(78, 80); crowd(78.5, 81.5, 34, 3.6, 91, time, y); for (let k = 0; k < 34; k++) { const t = fr(time * .55 + hash2(k, 93)), a = hash2(k, 94) * TAU; M.box(78.5 + Math.cos(a) * 3 * hash2(k, 95), y + 1.1 + 5.2 * 4 * t * (1 - t), 81.5 + Math.sin(a) * 2, .36 * gr, .06 * gr, .36 * gr, [.08, .08, .1], time * 4 + k, t * 6); } }
  } else if (m === 3) {     // 六月
    if (E.rain > .25 || E.storm > .7) { const n = Math.floor(time * 1.1), t = fr(time * 1.1); if (hash2(n, 7) < .5 && t < .16) { LF.strike(18 + hash2(n, 8) * 80, 16 + hash2(n, 9) * 130, n); LF.bolt.visible = t < .1; LF.flash = (1 - t / .16) * .8; } }
    const tl = pulse(p, .65, .81, .03); if (tl > 0) for (let k = 0; k < 9; k++) { const q = trailL(.2 + fr(time * .009 + k * .028) * .29); G.pt(q[0], gy(q[0], q[1]) + .8, q[1], 1.8, 1, .95, .8, tl * (.4 + .6 * night)); M.box(q[0], gy(q[0], q[1]) + .5, q[1], .3, .8, .3, SHIRT[k % 8]); }
  } else if (m === 4) {     // 七月
    const wt = pulse(p, .14, .62, .04);
    if (wt > 0) { for (let k = 0; k < 9; k++) { const q = path(CRK, fr(time * .012 + k / 9) * .93, (hash2(k, 97) - .5) * 1.2); M.box(q[0], WY + .1, q[1], .72 * wt, .2 * wt, .72 * wt, SHIRT[k % 8]); M.box(q[0], WY + .32, q[1], .3 * wt, .3 * wt, .3 * wt, SKIN); }
      for (let k = 0; k < 2; k++) { const q = path(CRK, .25 + fr(time * .008 + k * .45) * .6, .5); M.box(q[0], WY + .14, q[1], 2.1 * wt, .28 * wt, .55 * wt, k ? [.2, .5, .3] : [.25, .4, .7], q[2]); person(q[0], q[1], SHIRT[k + 2], .7 * wt, WY + .2); }
      const jp = path(CRK, .46, 2.2), t = fr(time * .33), jy = 3 + Math.sin(Math.min(1, t * 2.2) * Math.PI) * 1.6 - Math.max(0, t * 2.2 - 1) * 4; if (t < .55) person(lerp(jp[0], jp[0] - 1.8, t * 1.8), jp[1], SHIRT[4], .7 * wt, Math.max(WY, jy)); else if (t < .75) for (let q = 0; q < 5; q++) Sm.pt(jp[0] - 1.8 + (q - 2) * .3, WY + .3 + (t - .55) * 5, jp[1], .7, 1, 1, 1, (0.75 - t) * 3 * wt); }
    const fa = pulse(T, 3.95, 4.985, .03);   // the summer fair with its wheel
    if (fa > 0) { const R = 5, cy = fair[1] + R + 1.2, an = time * .25, rimc = [.85, .87, .9];
      M.box(fair[0], fair[1] + (R + 1.2) / 2, fair[2] - .5, .3 * fa, R + 1.2, .3 * fa, rimc, 0, 0, .28); M.box(fair[0], fair[1] + (R + 1.2) / 2, fair[2] - .5, .3 * fa, R + 1.2, .3 * fa, rimc, 0, 0, -.28);
      for (let k = 0; k < 6; k++) M.box(fair[0], cy, fair[2], R * 2 * fa, .1, .1, rimc, 0, 0, an + k * Math.PI / 6);
      for (let k = 0; k < 12; k++) { const a = an + k * TAU / 12, x = fair[0] + Math.cos(a) * R * fa, y = cy + Math.sin(a) * R * fa; M.box(x, y - .35, fair[2], .7 * fa, .6 * fa, .7 * fa, SHIRT[k % 8]); if (night > .1) G.pt(x, y, fair[2] + .5, 1.6, SHIRT[k % 8][0], SHIRT[k % 8][1], SHIRT[k % 8][2], night); }
      for (let k = 0; k < 6; k++) { const x = 142.5 + (k % 3) * 3.6, z = 105 + Math.floor(k / 3) * 7.4, y = gy(x, z); M.box(x, y + .6, z, 1.7 * fa, 1.2 * fa, 1.7 * fa, k % 2 ? [.93, .9, .8] : [.85, .3, .25]); M.box(x, y + 1.35 * fa, z, 2.1 * fa, .3 * fa, 2.1 * fa, k % 2 ? [.85, .3, .25] : [.93, .9, .8]); }
      if (dayl > .2 || night > .2) crowd(146.5, 110.5, 20, 4.5, 99, time, fair[1]); }
    const fw = pulse(p, .775, .875, .01);   // 四日之夕，焰火竞奔，星雨四散
    if (fw > 0) for (let s = 0; s < 3; s++) { const per = 1.5, n = Math.floor(time / per + s * .37), t = fr(time / per + s * .37), x0 = 108 + hash2(n, 11 + s) * 8, z0 = 95 + hash2(n, 12 + s) * 8, top = 34 + hash2(n, 13 + s) * 16, hue = hash2(n, 14 + s) * TAU, cr_ = .6 + .4 * Math.sin(hue), cg = .6 + .4 * Math.sin(hue + 2.1), cb = .6 + .4 * Math.sin(hue + 4.2);
      if (t < .28) G.pt(x0, lerp(6, top, Math.sqrt(t / .28)), z0, 1.2, 1, .8, .5, fw);
      else { const ta = (t - .28) / .72, rad = 11 * (1 - Math.exp(-4 * ta)), fade = (1 - ta) * (1 - ta) * fw; for (let k = 0; k < 44; k++) { const u = hash2(k, 15) * 2 - 1, a = hash2(k, 16) * TAU, rr = Math.sqrt(1 - u * u); G.pt(x0 + rr * Math.cos(a) * rad, top + u * rad - ta * ta * 5, z0 + rr * Math.sin(a) * rad, 1.9, cr_, cg, cb, fade); } if (ta < .12) LF.flash = Math.max(LF.flash, .12 * (1 - ta / .12)); } }
  } else if (m === 5) {     // 八月
    const cars = 1 - sst(.14, .2, p); if (cars > 0) for (let k = 0; k < 8; k++) { const x = 47.6, z = 90.6 + k * 1.7, y = gy(x, z); M.box(x, y + .32, z, .62 * cars, .45, 1.3 * cars, SHIRT[(k * 5) % 8]); M.box(x, y + .66, z, .56 * cars, .28, .7 * cars, [.2, .24, .3]); }
    const hu = pulse(p, .1, .5, .04); if (hu > 0) for (let k = 0; k < 9; k++) person(20 + hash2(k, 21) * 24 + Math.sin(time * .2 + k) * .8, 88 + hash2(k, 22) * 22, SHIRT[k % 8], .85 * hu);
    const st = pulse(p, .48, .68, .03); if (st > 0) { const y = gy(78, 80); for (let k = 0; k < 26; k++) { const x = 74.6 + hash2(k, 23) * 8.6, z = 75.6 + hash2(k, 24) * 8.6; if (Math.hypot(x - 78.5, z - 79.5) < 1.2) continue; M.box(x, y + .06, z, 1.1 * st, .06, .6 * st, SHIRT[(k + 2) % 8], hash2(k, 25) * 3); M.box(x, y + .17, z, .8 * st, .16, .28 * st, [.8, .58, .42], hash2(k, 25) * 3); } }
    if (night > .2) for (const j of LF.jacks) { const up = LF.mushUp(T, j[3]); if (up > 0) G.pt(j[0], j[1], j[2], 1.5, .25, 1, .45, night * up * (.7 + .3 * Math.sin(time * .8 + j[0]))); }
  } else if (m === 6) {     // 九月
    const gf = 1 - sst(.2, .26, p); if (gf > 0 && LF.greens.length) { const f = p / .24 * (LF.greens.length - 1), k = Math.min(LF.greens.length - 2, Math.floor(f)), a = LF.greens[k], b = LF.greens[k + 1], t = sst(.15, .85, f - k); person(lerp(a[0], b[0], t), lerp(a[1], b[1], t), SHIRT[6], .9 * gf); }
    const tn = pulse(p, .28, .62, .03); if (tn > 0) { const y = spots.tennis[1], bz = 44 + Math.sin(time * 2.2) * 2.3, bx = 65.5 + Math.sin(time * 1.37) * .9; person(bx + (bz > 44 ? 0 : .3), 46.4, SHIRT[1], .85 * tn, y); person(bx - (bz < 44 ? 0 : .3), 41.6, SHIRT[0], .85 * tn, y); M.box(bx, y + .5 + Math.abs(Math.cos(time * 2.2)) * .7, bz, .14, .14, .14, [.85, 1, .3]); }
    const bf = pulse(p, .24, .74, .05); if (bf > 0) for (let k = 0; k < 110; k++) { const x = 16 + hash2(k, 26) * 150, z = fr(hash2(k, 27) + time * .006) * N; if (Math.abs(x - target.x) > 70 || Math.abs(z - target.z) > 70) continue; const y = gy(x, z) + 1.5 + hash2(k, 28) * 7 + Math.sin(time * .9 + k) * .6, fl = Math.abs(Math.sin(time * 9 + k * 1.7)); M.box(x + Math.sin(time * .6 + k) * 1.2, y, z, (.14 + .34 * fl) * bf, .05, .3 * bf, [.96, .47, .08], hash2(k, 29) * 3); }
  } else if (m === 7) {     // 十月
    const mk = pulse(p, .2, .64, .04); if (mk > 0 && spots.fort) { const f = spots.fort; for (let k = 0; k < 6; k++) { const x = 30.5 + (k % 3) * 2.6, z = 125.5 + Math.floor(k / 3) * 4.6, y = gy(x, z); M.box(x, y + .5 * mk, z, 1.5 * mk, 1 * mk, 1.5 * mk, [.9, .87, .78]); M.box(x, y + 1.15 * mk, z, .9 * mk, .4 * mk, 1.7 * mk, [.84, .8, .7]); }
      for (let k = 0; k < 3; k++) { const x = 39.5 + k * 1.6, z = 130.2 - k * .9, y = gy(x, z); G.pt(x, y + .3, z, 1.6, 1, .5, .12, mk * (.7 + .3 * Math.sin(time * 7 + k))); for (let q = 0; q < 4; q++) { const a = fr(time * .16 + k * .3 + q / 4), g = .35 + .5 * dayl; Sm.pt(x + a * 2.5, y + .5 + a * 7, z + a, .8 + a * 2.4, g, g, g, (1 - a) * .4 * mk); } }
      crowd(f[0] - 1, f[2] + 1, 16, 5.5, 31, time, f[1]); }
    const wv = pulse(p, .4, .58, .03); if (wv > 0) for (let k = 0; k < 14; k++) person(18 + hash2(k, 33) * 26 + Math.sin(time * .25 + k) * 1, 86 + hash2(k, 34) * 24, SHIRT[k % 8], .85 * wv);
    const sc = pulse(p, .49, .7, .03); if (sc > 0) soccer(time, sc);
    const sg = pulse(p, .61, .81, .02); if (sg > 0 && spots.depot) { const d = spots.depot; G.pt(d[0], d[1] + 2.4, d[2], 5, 1, .8, .5, sg * night); for (let k = 0; k < 26; k++) person(119.8 + (k % 9) * .95 + Math.sin(time * .4 + k) * .06, 82.7 + .62 * Math.floor(k / 9), SHIRT[k % 8], .8 * sg, d[1] - .45); }
    const hw = pulse(p, .8, .975, .02); if (hw > 0) { for (let k = 0; k < 18; k++) { const row = k % 3, z = [42.5, 52.5, 74.5][row], x0 = row < 2 ? 71 : 119, len = row < 2 ? 26 : 34, x = x0 + fr(time * .012 * (k % 2 ? 1 : -1) + hash2(k, 35)) * len, y = gy(x, z), c = k % 3 === 0 ? [.92, .92, .95] : k % 3 === 1 ? [.9, .45, .1] : [.35, .2, .5]; M.box(x, y + .3, z, .3 * hw, .6 * hw, .3 * hw, c); G.pt(x + .2, y + .5, z, 1.1, 1, .55, .12, hw * night); }
      LF.chim.forEach((c, k) => G.pt(c[0] + 1.2, gy(c[0] + 1.2, c[2] + 2.9) + .3, c[2] + 2.9, .9, 1, .5, .08, hw * night * (.7 + .3 * Math.sin(time * 5 + k)))); }
  } else if (m === 8) {     // 十一月: 可观者皆在天上
    const cr = pulse(p, .2, .54, .04); if (cr > 0) for (let L = 0; L < 3; L++) { const zf = fr(time * .011 + L * .31) * 260 - 40; for (let q = 0; q < 13; q++) { const x = 34 + L * 46 + q * 2.4, z = zf - Math.abs(q - 4) * 1.9, y = 60 + L * 5, fl = Math.cos(time * 3.2 + q * .5 + L); M.box(x, y, z, (.5 + 1.5 * Math.abs(fl)) * cr, .1, .5 * cr, [.5, .5, .52]); M.box(x, y - .05, z + .35, .14 * cr, .12, 1.1 * cr, [.42, .42, .44]); } }
    const sgz = pulse(p, .64, .82, .02); if (sgz > 0) for (let k = 0; k < 3; k++) { const x = 122 + k * 7, z = 150.5, y = gy(x, z); M.box(x, y + .32, z, 1.3, .45, .62, SHIRT[7]); M.box(x, y + .66, z, .7, .28, .56, [.12, .14, .18]); person(x + 1, z + .6, SHIRT[k], .85); }
    if (night > .5) { const cp = camera.position;
      const stn = pulse(p, .7, .79, .01); if (stn > 0) { const a = (p - .7) / .09, dx = lerp(-.8, .8, a), dy = .5 + .3 * Math.sin(a * Math.PI), dz = .25, l = Math.hypot(dx, dy, dz); G.pt(cp.x + dx / l * 900, cp.y + dy / l * 900, cp.z + dz / l * 900, 5.5, 1, .97, .9, stn); }
      const mt = pulse(p, .905, .975, .005); if (mt > 0) { const n = Math.floor(time * .9), t = fr(time * .9); if (hash2(n, 37) < .75 && t < .45) { const a0 = hash2(n, 38) * 1.2 - .6, e0 = .45 + hash2(n, 39) * .35; for (let q = 0; q < 12; q++) { const tt = t * 1.6 - q * .012; if (tt < 0) continue; const dx = Math.sin(a0) + .9 + tt * -1.1, dy = e0 - tt * .28, dz = Math.cos(a0) * .4 - tt * .5, l = Math.hypot(dx, dy, dz); G.pt(cp.x + dx / l * 900, cp.y + dy / l * 900, cp.z + dz / l * 900, 4.5 - q * .3, 1, 1, .9, mt * (1 - q / 12) * (1 - t / .45)); } } }
      LF.auroraU.uA.value = pulse(p, .872, .925, .012) * night; }
  } else if (m === 9) {     // 十二月
    const qe = pulse(p, .3, .64, .03); if (qe > 0 && spots.eat) { const e = spots.eat; for (let k = 0; k < 13; k++) person(e[0] - .4 - k * .78 + Math.sin(time * .5 + k) * .06, e[2] + .05, SHIRT[k % 8], .85 * qe, e[1]); }
    if (night > .2 && p > .5) for (const w of LF.wins) if (w.tag === 'east' && w.r < .5) G.pt(w.x + w.nx * .18, w.y - .32, w.z + w.nz * .18, .75, 1, .66, .25, night * (.7 + .3 * Math.sin(time * 6 + w.r * 50)));
    const pl = pulse(p, .7, .93, .02); if (pl > 0 && spots.depot) { const d = spots.depot, out = sst(.84, .87, p); G.pt(d[0], d[1] + 2.2, d[2] - 1, 5, 1, .8, .5, pl * night * .8); if (out > 0) for (let k = 0; k < 22; k++) { const x = 119.8 + hash2(k, 41) * 7.6, z = 80.4 + hash2(k, 42) * 3; person(x, z, SHIRT[k % 8], .85 * out * pl, d[1] - .45); const a = fr(time * .3 + k * .21); Sm.pt(x + .2, d[1] + .6 + a * .7, z + .1, .35 + a * .5, .95, .95, 1, (1 - a) * .4 * pl); } }
    if (p > .92) embers(sst(.92, .95, p));
  } else if (m === 10) {    // 一月
    if (p > .8) embers(sst(.8, .84, p));
  } else {                  // 二月
    const pw = 1 - sst(.15, .17, p); if (pw > 0 && p < .17) { const x = 46 + fr(p / .165) * 112, y = roadY(x); M.box(x, y + .5, 88.9, 1.9, .8, .9, [.93, .55, .1]); M.box(x + 1.15, y + .3, 88.9, .2, .55, 1.5, [.75, .77, .8], .25); G.pt(x, y + 1.1, 88.9, 2, 1, .65, .05, Math.sin(time * 9) > 0 ? 1 : .15); G.pt(x + 1.2, y + .5, 88.5, 2.2, 1, .95, .8, .5 + .5 * night); Sm.pt(x + 1.6, y + .4, 87.9, 1.6, 1, 1, 1, .5); }
    const sl = pulse(p, .355, .53, .02); if (sl > 0) for (let k = 0; k < 8; k++) { const t = fr(time * .12 + k * .29), zz = hill[1] - 5 + k * 1.4, dn = t < .32, u = dn ? sst(0, 1, t / .32) : 1 - (t - .32) / .68, x = lerp(hill[0] + 1, 16.5, u), y = gy(x, zz); if (dn) M.box(x, y + .1, zz, .8 * sl, .14, .42 * sl, SHIRT[k % 8]); person(x, zz, SHIRT[(k + 3) % 8], .7 * sl, y + (dn ? .15 : 0)); }
    const sap = sst(.84, .88, p); if (sap > 0) for (const t of maples) M.box(t.x + .34, t.y + 1, t.z, .24 * sap, .28 * sap, .24 * sap, [.7, .72, .75]);
  }
  // fireflies of June and July evenings: 一明一灭
  const ff = (m === 3 ? sst(.72, .8, p) : m === 4 ? sst(.875, .91, p) : 0) * night;
  if (ff > 0) for (const f of fireflies) { if (Math.abs(f[0] - target.x) > 78 || Math.abs(f[2] - target.z) > 78) continue; const b = Math.max(0, Math.sin(time * (1.3 + f[3] * 1.4) + f[3] * 90)); G.pt(f[0] + Math.sin(time * .4 + f[3] * 30) * 1.2, f[1] + .5 + f[3] * 2.2 + Math.sin(time * .6 + f[3] * 9) * .4, f[2] + Math.cos(time * .33 + f[3] * 50) * 1.2, 1.25, .8, 1, .32, b * b * b * ff); }
  // --- the month's own thing to do, set off from the button
  if (LF.act && LF.act.m === m) { const t = time - LF.act.t0, D = LF.act.dur, e = sst(0, .6, t) * (1 - sst(D - 1, D, t)); LF.camAt = null; LF.dark = 0; LF.mushGrow = 1;
    if (m === 0) for (let k = 0; k < 16; k++) { const a = k * .4 + t * (1.1 + .05 * k), r = 3 + 5 * sst(0, 3, t) + k * .3, up = Math.sin(Math.min(1, t / D) * Math.PI), x = 28 + Math.cos(a) * r, z = 37 + Math.sin(a) * r * .7, y = BOGY + .6 + up * (5 + (k % 4)); M.box(x, y, z, .5, .14, .2, [.06, .06, .07]); M.box(x, y + .02, z, .16, .16, .22, [.85, .15, .1]); }   // red-winged blackbirds flush from the reeds, wheel, and settle
    else if (m === 2) for (let k = 0; k < 40; k++) { const u = Math.min(1, Math.max(0, t - hash2(k, 91) * 1.5) / 3.2), x = 74.5 + hash2(k, 92) * 8, z = 76 + hash2(k, 93) * 8; if (u > 0 && u < 1) M.box(x + Math.sin(k) * u, gy(x, z) + 1.1 + Math.sin(u * Math.PI) * (5 + 3 * hash2(k, 94)), z, .34, .06, .34, [.08, .08, .1]); }   // the caps go up
    else if (m === 3) for (let k = 0; k < 70; k++) { const a = k * 2.4 + t * (.6 + .3 * hash2(k, 95)), r = lerp(26, 1.5 + 3 * hash2(k, 96), sst(0, 5, t)) * (1 + 1.5 * sst(D - 2.5, D, t)); G.pt(target.x + Math.cos(a) * r, gy(target.x, target.z) + 1 + 3 * hash2(k, 97) + Math.sin(t * 2 + k), target.z + Math.sin(a) * r, 1.5, .85, 1, .35, .5 + .5 * Math.sin(t * 5 + k * 1.7)); }   // fireflies gather, then scatter
    else if (m === 4) { const u0 = .2 + .5 * t / D, q = path(CRK, CRKREV ? 1 - u0 : u0, 0); LF.camAt = [q[0], q[1]]; M.box(q[0], WY + .14, q[1], .8, .22, .8, [.1, .1, .12]); person(q[0], q[1], SHIRT[2], .8, WY + .2); for (let k = 0; k < 5; k++) G.pt(q[0] + Math.sin(t * 7 + k) * .6, WY + .2, q[1] + Math.cos(t * 5 + k * 2) * .6, .7, .9, .95, 1, .4); }   // a tube down the creek
    else if (m === 5) { LF.mushGrow = sst(.5, 6, t); for (let k = 0; k < 30; k++) G.pt(30.5 + (hash2(k, 98) - .5) * 9, gy(30, 100) + .3 + (1 - fr(t * .4 + k * .13)) * 2.5, 100.5 + (hash2(k, 99) - .5) * 8, .7, .8, .95, 1, .35 * (1 - sst(4, 7, t))); }   // a soaking shower, and the caps push up
    else if (m === 6) { const g0 = LF.greens[0] || [60, 24], g1 = LF.greens[1] || [66, 26], u = Math.min(1, t / 2.6), x = lerp(g0[0], g1[0], u), z = lerp(g0[1], g1[1], u), bh = u < 1 ? Math.sin(u * Math.PI) * 7 : Math.abs(Math.sin((t - 2.6) * 5)) * Math.max(0, 1 - (t - 2.6)) * .8; person(g0[0] - .6, g0[1], SHIRT[6], 1, undefined, Math.atan2(g1[1] - g0[1], g1[0] - g0[0])); M.box(x, gy(x, z) + .15 + bh, z, .2, .2, .2, [1, 1, 1]); G.pt(x, gy(x, z) + .15 + bh, z, .9, 1, 1, 1, .5); }   // one swing
    else if (m === 7) { const fx = 36, fz = 128, y = gy(fx, fz); for (let k = 0; k < 14; k++) { G.pt(fx + Math.sin(t * 9 + k) * .4, y + .3 + fr(t * 1.5 + k * .21) * 1.6, fz + Math.cos(t * 7 + k * 2) * .4, 1.8, 1, .55 + .3 * hash2(k, 90), .15, e * .8); Sm.pt(fx + Math.sin(k) * .5, y + 1.5 + fr(t * .35 + k / 14) * 9, fz, 3 + k * .3, .55, .53, .5, e * .3); }
      M.box(fx, y + .12, fz, .9, .24, .3, [.3, .2, .12]); M.box(fx, y + .12, fz, .3, .24, .9, [.3, .2, .12]); for (let k = 0; k < 7; k++) { const a = k * .9 + .3, r = lerp(7, 2.2, sst(1, 6, t)); person(fx + Math.cos(a) * r, fz + Math.sin(a) * r, SHIRT[k % 8], 1, undefined, a + Math.PI); } }   // a fire at the fort; people come round
    else if (m === 8) LF.dark = e;                                                                                                // lights out; the stars come up
    else if (m === 9) LF.chim.forEach((c, k) => { if (c[0] > 110 && t > k * .25) G.pt(c[0] + 1.2, c[1] - 1.9, c[2] + 1.6, 1.3, 1, .75, .35, e * (.7 + .3 * Math.sin(t * 6 + k))); });   // candles on the sills east of the river, one after another
    else if (m === 10) LF.chim.forEach((c, k) => { for (let q = 0; q < 3; q++) { const u = fr(t * .5 + k * .37 + q / 3); G.pt(c[0] + Math.sin(k + q + t) * .3, c[1] + .2 + u * 3.5, c[2] + Math.cos(k * 2 + q) * .3, 1.1, 1, .5 + .3 * (1 - u), .15, e * (1 - u)); } });   // the embers stirred: sparks up every chimney
    else if (m === 11) { const u = Math.min(1, t / (D - 2)), x = lerp(4, 19, u * u * .6 + u * .4), z = 44 + Math.sin(u * 5) * 1.5, y = gy(x, z); LF.camAt = [x, z]; M.box(x, y + .12, z, .9, .12, .44, [.75, .2, .15]); person(x, z, COAT[3], .8, y + .16, 0); for (let k = 0; k < 6; k++) Sm.pt(x - .6 - k * .4, y + .3, z + Math.sin(k) * .3, 1.4, .95, .96, 1, .3 * (1 - k / 6)); }   // a sled down the west slope
  } else { LF.dark = 0; LF.mushGrow = 1; LF.camAt = null; }
  drawPeople(time);
};

// ---------- the eleven people: a portrait medallion at the place and hour the fu gives them
const people = LF.people = window.LF_DATA.people.map((d, k) => ({ d: d, k: k, pos: new THREE.Vector3(), a: 0, sprite: null }));
function anchor(k, time) {
  const p = E.p;
  switch (k) {
    case 0: { const q = spots.track(time * .05 + .02); let hop = 0; if (q[1] > 73) for (let h = 0; h < 6; h++) { const d = Math.abs(q[0] - (38.54 + h * 1.9)); if (d < .7) hop = Math.cos(d / .7 * Math.PI / 2) * .8; } return [q[0], gy(43, 70) + .2 + hop, q[1]]; }
    case 1: { const u = lerp(.5, .33, fr(p / .17 * 1.5)), q = path(RIV, u, 0), ph = time * 2.4, ca = Math.cos(q[2]), sa = -Math.sin(q[2]);
      M.box(q[0], WY + .16, q[1], 7.2, .22, .5, [.95, .95, .92], q[2]);
      for (let s = 0; s < 8; s++) { const o = (s - 3.5) * .8, x = q[0] + ca * o, z = q[1] + sa * o, sd = s % 2 ? 1 : -1; M.box(x, WY + .5, z, .28, .5, .28, s === 3 ? [.3, .4, .7] : [.85, .2, .2]); M.box(x - sa * sd * 1.1, WY + .34, z + ca * sd * 1.1, .08, .06, 2.2, [.8, .7, .4], q[2] + Math.sin(ph) * .45 * sd); }
      return [q[0] + ca * -.4, WY + .9, q[1] + sa * -.4]; }
    case 2: return spots.jwWin || [86, 18, 46];
    case 3: { const q = path(CRK, .34 + .2 * Math.sin(time * .07), .2), ph = fr(time / 9), flip = ph > .7 ? Math.sin((ph - .7) / .3 * Math.PI) * 2.6 : 0; M.box(q[0], WY + .14, q[1], 2.1, .28, .55, [.8, .2, .18], q[2], flip); return [q[0], WY + .7 - Math.abs(flip) * .12, q[1]]; }
    case 4: { const r = spots.rec; return r ? [r.x + Math.sin(time * .23) * 3, r.y + 1.2 + Math.abs(Math.sin(time * .31)) * 2.6, r.j0 - .35] : [75, 18, 92]; }
    case 5: { const t = spots.tennis; return [61.5 + Math.sin(time * 1.37) * .9, t[1] + .2, 46.3]; }
    case 6: return spots.depot ? [spots.depot[0], spots.depot[1] + .2, spots.depot[2]] : [123, 5, 81];
    case 7: return spots.yz || [62, 20, 104];
    case 8: return spots.eat ? [spots.eat[0] + .6, spots.eat[1] + .2, spots.eat[2] - .3] : [63, 17, 87];
    case 9: { const u = fr(p / .17 * 2.3), x = lerp(82, 97.5, u), y = roadY(x); for (let q = 0; q < 6; q++) { const a = fr(time * 1.2 + q / 6); Sm.pt(x - .5 - a * 2.6, y + 1 + a * .8, 88.4, .5 + a * 1.1, .95, .95, 1, (1 - a) * .5); } return [x, y + .2, 88.4]; }
    default: { const x = 118 + fr(time * .008) * 30, z = 87.35; return [x, gy(x, z) + .2, z]; }
  }
}
function drawPeople(time) {
  for (const P of people) {
    const d = P.d, on = E.m === d.m ? pulse(E.p, d.p0 - .012, d.p1 + .012, .012) : 0; P.a = on;
    if (on <= 0) { if (P.sprite) P.sprite.visible = false; continue; }
    const q = anchor(P.k, time); P.pos.set(q[0], q[1] + 3.4, q[2]);
    M.box(q[0], q[1] + 1.45, q[2], .11, 2.9, .11, [.71, .2, .16]); G.pt(q[0], q[1] + .1, q[2], 2.2, 1, .85, .6, .5 * on);
    if (P.sprite) { const dist = camera.position.distanceTo(P.pos), s = cl(dist * .085, 3.2, 16) * (.6 + .4 * on); P.sprite.visible = true; P.sprite.position.copy(P.pos); P.sprite.scale.set(s, s, 1); P.sprite.material.opacity = Math.min(1, on * 1.5); P.r = s / 2; }
  }
}
// medallions are cut from the portraits once they have loaded
LF.loadPortraits = function (done) {
  let left = people.length;
  people.forEach(P => { const img = new Image(); img.onload = () => {
      const S = 192, cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('2d'), c = P.d.crop, r = c[2] * img.height;
      g.save(); g.beginPath(); g.arc(S / 2, S / 2, S / 2 - 9, 0, TAU); g.clip(); if (P.d.thumb) g.drawImage(img, 0, 0, S, S); else g.drawImage(img, c[0] * img.width - r, c[1] * img.height - r, r * 2, r * 2, 0, 0, S, S); g.restore();
      g.lineWidth = 9; g.strokeStyle = '#f4efe4'; g.beginPath(); g.arc(S / 2, S / 2, S / 2 - 6, 0, TAU); g.stroke(); g.lineWidth = 3; g.strokeStyle = '#b5332a'; g.beginPath(); g.arc(S / 2, S / 2, S / 2 - 2, 0, TAU); g.stroke();
      const tx = new THREE.CanvasTexture(cv); P.thumb = cv.toDataURL('image/jpeg', .8);
      P.sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, depthTest: false, depthWrite: false, fog: false, transparent: true })); P.sprite.renderOrder = 60; P.sprite.visible = false; LF.scene.add(P.sprite);
      if (--left === 0 && done) done(); };
    img.onerror = () => { if (--left === 0 && done) done(); }; img.src = P.d.thumb || P.d.img; });
};
})();
