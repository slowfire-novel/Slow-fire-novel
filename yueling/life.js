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
function person(x, z, c, s, y, hd, still) {
  if (LF.rider && Math.abs(x - LF.rider.x) < .6 && Math.abs(z - LF.rider.z) < .6) return;   // nobody is drawn inside the rider's eye   // dressed for the month: short sleeves and shorts in summer, long sleeves in spring and autumn, a long coat, a hat and a scarf from November to February
  s = s || 1; y = y === undefined ? gy(x, z) : y; const mv = hd !== undefined, w = mv && !still ? Math.sin(NOW * 9 + x * 3 + z * 5) : 0, fx = mv ? Math.cos(hd) : 0, fz = mv ? Math.sin(hd) : 0, px = mv ? -fz : 1, pz = mv ? fx : 0;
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
  const y = gy(43, 70), bx = 43 + Math.sin(time * .5) * 4.6, bz = 70 + Math.sin(time * .83 + 1) * 1.6, bh = Math.abs(Math.sin(time * 3)) * .3;
  for (let k = 0; k < 22; k++) { const team = k % 2; let px, pz;
    if (k < 2) { px = team ? 48.6 : 37.4; pz = 70 + Math.sin(time * .9 + k) * 1.1; }
    else if (k < 8) { const a = k * 1.05 + time * .4; px = bx + Math.cos(a) * (1 + .25 * k); pz = bz + Math.sin(a) * (.8 + .15 * k); }
    else { const hx = 38.6 + ((k - 8) % 7) * 1.45, hz = 68.2 + (((k - 8) / 7) | 0) * 2.2 + team * .7; px = hx + Math.sin(time * (.5 + k * .05) + k) * .7 + (bx - 43) * .25; pz = hz + Math.cos(time * (.6 + k * .04) + k * 2) * .5; }
    px = cl(px, 37.2, 48.8); pz = cl(pz, 67.2, 72.8); person(px, pz, team ? SHIRT[0] : SHIRT[1], .9 * amt, y, Math.atan2(bz - pz, bx - px)); }
  M.box(bx, y + .02, bz, .34 * amt, .02, .34 * amt, SHADOW); M.box(bx, y + .2 + bh, bz, .32 * amt, .32 * amt, .32 * amt, [1, 1, 1]);
}
// February's sled run: a ramp of packed snow from the top of the west bluff down onto the bog's ice
const CH = LF.chute = { x0: 8.5, y0: 31.15, x1: 26.5, z: 44, hw: 3.1 };
LF.chuteY = x => { const b = BOGY + .08; return x < CH.x0 ? CH.y0 : x < CH.x1 ? lerp(CH.y0, b, (x - CH.x0) / (CH.x1 - CH.x0)) : b; };
function chute(a) { const b = BOGY + .08, dx = CH.x1 - CH.x0, dy = CH.y0 - b, L = Math.hypot(dx, dy), rz = -Math.atan2(dy, dx), cx = (CH.x0 + CH.x1) / 2, cy = (CH.y0 + b) / 2;
  M.box(cx, cy - .15, CH.z, L + .5, .3 * a, CH.hw * 2, [.9, .93, .98], 0, 0, rz); for (const s of [-1, 1]) M.box(cx, cy + .12, CH.z + s * (CH.hw + .12), L + .5, .5 * a, .34, [.97, .98, 1], 0, 0, rz);
  for (let x = 9.5; x < CH.x1; x++) { const top = LF.chuteY(x) - .3, g0 = Math.min(gy(x, CH.z), gy(x, CH.z + 2.5), gy(x, CH.z - 2.5)); if (top - g0 > .2) M.box(x, (top + g0) / 2, CH.z, 1, (top - g0) * a, CH.hw * 2 + .5, [.82, .86, .93]); } }
function crowd(cx, cz, n, rad, seed, time, y) { for (let k = 0; k < n; k++) { const a = hash2(k, seed) * TAU, r = Math.sqrt(hash2(k, seed + 1)) * rad; person(cx + Math.cos(a) * r + Math.sin(time * .5 + k) * .12, cz + Math.sin(a) * r * .6, SHIRT[k % 8], .85, y); } }
function embers(amt) { for (let k = 0; k < LF.chim.length; k += 2) { const c = LF.chim[k]; G.pt(c[0] + .9, c[1] - 2.6, c[2] + 1.2, .9, .9, .25, .08, amt * (.6 + .4 * Math.sin(E.T * 900 + k))); } }

LF.kit = { person: person, path: path, SHIRT: SHIRT, COAT: COAT, SKIN: SKIN, PANTS: PANTS, SHADOW: SHADOW, chute: chute, WY: () => WY, bogY: () => BOGY };
// --- lightning: a branching bolt drawn as a glowing chain, return-stroke flicker, sheet lightning in the cloud, the cloud base and the ground lit, thunder delayed by distance (designed by Gemini Neon, round 1)
var LT = { next: 0, mLast: -1, init: 0, bolts: [], tq: [] }; LF.LT = LT;
for (var _i = 0; _i < 2; _i++) LT.bolts.push({ on: 0, t: 0, dur: 0, cg: 1, str: 1, x0: 0, z0: 0, gx: 0, gy0: 0, gz: 0, np: 0, pt: new Float32Array(4), pa: new Float32Array(4), pts: new Float32Array(36), nf: 0, fl: new Uint8Array(4), fp: new Float32Array(72) });
for (var _j = 0; _j < 8; _j++) LT.tq.push({ on: 0, t: 0, d: 0, s: 0, cg: 1 });
function ltSpawn(b, time, cg, fx, spx, zc, spz, str, lx, lz) {
  var rnd = Math.random, gx = cl(fx + (rnd() - 0.5) * spx, 4, 172), gz = cl(zc + (rnd() - 0.5) * spz, 4, 172), gy0 = gy(gx, gz);
  if (cg && rnd() < 0.65) { // Bias CG strikes toward bluff/campus ridges over low valley floor
    var gx2 = cl(fx + (rnd() - 0.5) * spx, 4, 172), gz2 = cl(zc + (rnd() - 0.5) * spz, 4, 172), gy2 = gy(gx2, gz2);
    if (gy2 > gy0) { gx = gx2; gz = gz2; gy0 = gy2; }
  }
  b.on = 1; b.t = 0; b.cg = cg; b.str = str; b.gx = gx; b.gy0 = gy0; b.gz = gz;
  if (cg) {
    var x0 = b.x0 = cl(gx + (rnd() - 0.5) * 14, 4, 172), z0 = b.z0 = cl(gz + (rnd() - 0.5) * 14, 4, 172), ox = 0, oz = 0;
    for (var i = 0; i < 12; i++) { // 12-point jagged main trunk matching LF.bolt buffer
      var u = i / 11, env = Math.sin(Math.PI * u);
      if (i > 0 && i < 11) { ox = ox * 0.55 + (rnd() - 0.5) * 5.2; oz = oz * 0.55 + (rnd() - 0.5) * 5.2; }
      b.pts[i * 3] = lerp(x0, gx, u) + ox * env;
      b.pts[i * 3 + 1] = lerp(68, gy0, u) + (i > 0 && i < 11 ? (rnd() - 0.5) * 1.4 : 0);
      b.pts[i * 3 + 2] = lerp(z0, gz, u) + oz * env;
    }
    b.nf = 2 + (rnd() * 3 | 0); // 2-4 downward forks sprouting from upper-mid channel
    for (var f = 0; f < b.nf; f++) {
      var k = 2 + (rnd() * 6 | 0), len = b.fl[f] = 4 + (rnd() * 3 | 0), ang = rnd() * 6.283;
      var px = b.pts[k * 3], py = b.pts[k * 3 + 1], pz = b.pts[k * 3 + 2], dx = Math.cos(ang) * 2.8, dz = Math.sin(ang) * 2.8;
      for (var s = 0; s < len; s++) {
        var o = (f * 6 + s) * 3;
        b.fp[o] = px; b.fp[o + 1] = py; b.fp[o + 2] = pz;
        px += dx + (rnd() - 0.5) * 2.6; pz += dz + (rnd() - 0.5) * 2.6; py = Math.max(gy0 + 2, py - 4.2 - rnd() * 3.2);
      }
    }
    b.np = 2 + (rnd() * 3 | 0); b.pt[0] = 0; b.pa[0] = 1; // 2-4 return-stroke flicker pulses
    for (var p = 1; p < b.np; p++) { b.pt[p] = b.pt[p - 1] + 0.055 + rnd() * 0.045; b.pa[p] = 0.45 + rnd() * 0.48; }
    b.dur = b.pt[b.np - 1] + 0.22;
  } else {
    b.x0 = gx; b.z0 = gz; b.nf = 0; // Sheet lightning: 4 overlapping cloud-base glow patches
    for (var c = 0; c < 4; c++) { b.pts[c * 3] = gx + (rnd() - 0.5) * 34; b.pts[c * 3 + 1] = 65 + rnd() * 5; b.pts[c * 3 + 2] = gz + (rnd() - 0.5) * 34; }
    b.np = 2 + (rnd() * 2 | 0); b.pt[0] = 0; b.pa[0] = 0.85;
    for (var q = 1; q < b.np; q++) { b.pt[q] = b.pt[q - 1] + 0.08 + rnd() * 0.05; b.pa[q] = 0.5 + rnd() * 0.45; }
    b.dur = b.pt[b.np - 1] + 0.25;
  }
  var d = Math.hypot(gx - lx, gz - lz), slot = LT.tq[0]; // Queue delayed thunder at 15 units/s
  for (var qi = 0; qi < 8; qi++) { if (!LT.tq[qi].on) { slot = LT.tq[qi]; break; } if (LT.tq[qi].t < slot.t) slot = LT.tq[qi]; }
  slot.on = 1; slot.t = time + Math.max(0.06, d / 15); slot.d = d; slot.s = str; slot.cg = cg;
}
function lightning(time, dt, target) {
  if (!LT.init && LF.bolt) { LF.bolt.frustumCulled = false; LF.bolt.material.transparent = true; LF.bolt.material.color.setRGB(0.95, 0.98, 1); LT.init = 1; }
  if (E.m !== LT.mLast || dt > 1) { // Clear queues on month jump or long tab pause
    LT.mLast = E.m; LT.next = time + 1.2;
    for (var r = 0; r < 8; r++) { LT.tq[r].on = 0; if (r < 2) LT.bolts[r].on = 0; }
  }
  dt = cl(dt || 0.016, 0, 0.1); if (LF.ltFreeze) dt = 0;   // (tests can hold a flash still)
  // Listener: eye in first person, slightly camera-biased target in overview
  var lx = target.x, lz = target.z;
  if (camera && camera.position) {
    var w = camera.position.y - gy(camera.position.x, camera.position.z) < 8 ? 1 : 0.25;
    lx = lerp(target.x, camera.position.x, w); lz = lerp(target.z, camera.position.z, w);
  }
  for (var ti = 0; ti < 8; ti++) { var q0 = LT.tq[ti]; if (q0.on && time >= q0.t) { q0.on = 0; if (LF.thunder) LF.thunder(q0.d, q0.s, q0.cg); } }
  // Schedule: June W->E squall front, July distant evening shower, August faint dawn rain
  var act = 0, cgP = 0.2, fx = 88, spx = 60, zc = 86, spz = 136, str = 0.6, gap = 10, rnd = Math.random;
  if (E.m === 3 && E.storm > 0.04) {
    var prog = cl((E.p - 0.36) / 0.23, 0, 1), pk = E.storm;
    act = 1; fx = lerp(14, 164, prog); spx = 56; cgP = lerp(0.2, 0.68, pk); str = lerp(0.65, 1.05, pk);
    gap = pk > 0.55 && rnd() < 0.25 ? 0.45 + rnd() * 0.7 : lerp(7.5, 2.2, pk) * (0.55 + rnd() * 0.9);
  } else if (E.m === 4 && E.rain > 0.05) {
    act = 1; fx = rnd() < 0.6 ? 18 : 158; spx = 30; zc = rnd() < 0.5 ? 36 : 146; spz = 44; cgP = 0.15; str = 0.55; gap = 11 + rnd() * 7;
  } else if (E.m === 5 && E.rain > 0.05) {
    act = 1; fx = 16; spx = 28; zc = 115; spz = 90; cgP = 0.1; str = 0.42; gap = 15 + rnd() * 9;
  }
  if (act && time >= LT.next) {
    var sb = !LT.bolts[0].on ? LT.bolts[0] : (!LT.bolts[1].on ? LT.bolts[1] : (LT.bolts[0].t > LT.bolts[1].t ? LT.bolts[0] : LT.bolts[1]));
    ltSpawn(sb, time, rnd() < cgP ? 1 : 0, fx, spx, zc, spz, str * (0.85 + rnd() * 0.3), lx, lz);
    LT.next = time + gap;
  } else if (!act) LT.next = time + 1;
  LF.flash = 0; var bestCore = 0.08, dayCore = lerp(1.15, 0.92, E.night);
  for (var bi = 0; bi < 2; bi++) {
    var b = LT.bolts[bi]; if (!b.on) continue;
    var I = 0, tau = b.cg ? 0.036 : 0.068;
    // 14 ms flat-top guarantees full return-stroke brightness even at 30 fps
    for (var pi = 0; pi < b.np; pi++) { var e = b.t - b.pt[pi]; if (e >= 0) I = Math.max(I, b.pa[pi] * (e < 0.014 ? 1 : Math.exp(-(e - 0.014) / tau))); }
    var ag = Math.exp(-Math.max(0, b.t - b.pt[b.np - 1]) / 0.065) * 0.28 * (b.t > 0.02 ? 1 : 0);
    var d = Math.hypot(b.gx - lx, b.gz - lz), att = 1 / (1 + d * d / 5625), nf = lerp(1, 0.72, E.night);
    LF.flash = Math.max(LF.flash, cl(I * b.str * (0.14 + 0.86 * att) * (b.cg ? 1 : 0.65) * lerp(nf, 1, att), 0, 1.15));
    if (b.cg) {
      if (LF.bolt && I > bestCore) { // Brightest active CG bolt owns the 1 px core line
        var arr = LF.bolt.geometry.attributes.position.array;
        for (var vi = 0; vi < 36; vi++) arr[vi] = b.pts[vi];
        LF.bolt.geometry.attributes.position.needsUpdate = true; LF.bolt.visible = true; LF.bolt.material.opacity = cl(I * 1.15, 0, 1); bestCore = I;
      }
      var rC = lerp(0.55, 0.88, I), gC = lerp(0.52, 0.94, I), aM = cl((I * 0.85 + ag * 0.45) * dayCore, 0, 1);
      for (var si = 0; si < 11; si++) { // Additive glow chain so bolt reads on mobile screens
        var o0 = si * 3, o1 = o0 + 3, x1 = b.pts[o0], y1 = b.pts[o0 + 1], z1 = b.pts[o0 + 2];
        for (var kk = 0; kk < 3; kk++) G.pt(lerp(x1, b.pts[o1], kk / 3), lerp(y1, b.pts[o1 + 1], kk / 3), lerp(z1, b.pts[o1 + 2], kk / 3), lerp(1.5, 2.3, I), rC, gC, 1, aM);
        if ((si & 1) === 0 && I > 0.05) G.pt(x1, y1, z1, 9.5, 0.45, 0.58, 1, I * 0.18); // Rain-scatter halo
      }
      // Forks shine on stroke 0, faintly on stroke 1, then drop out on subsequent strokes
      var fI = Math.exp(-b.t / 0.055) + (b.np > 1 && b.t >= b.pt[1] ? 0.24 * Math.exp(-(b.t - b.pt[1]) / 0.03) : 0);
      if (fI > 0.04) for (var fi = 0; fi < b.nf; fi++) for (var sj = 0; sj < b.fl[fi] - 1; sj++) {
        var fo = (fi * 6 + sj) * 3, tap = 1 - sj / b.fl[fi];
        for (var m = 0; m < 2; m++) G.pt(lerp(b.fp[fo], b.fp[fo + 3], m * 0.5), lerp(b.fp[fo + 1], b.fp[fo + 4], m * 0.5), lerp(b.fp[fo + 2], b.fp[fo + 5], m * 0.5), lerp(0.7, 1.45, tap), 0.65, 0.78, 1, cl(fI * 0.62 * tap * dayCore, 0, 1));
      }
      G.pt(b.x0, 67, b.z0, 42, 0.62, 0.76, 1, cl(I * 0.44 + ag * 0.2, 0, 0.65)); // Cloud-base bloom
      G.pt(b.x0 + 14, 66.5, b.z0 - 10, 34, 0.58, 0.72, 1, I * 0.3);
      G.pt(b.gx, b.gy0 + 0.8, b.gz, 6.5, 1, 0.98, 0.94, cl(I * 0.95, 0, 1)); // Impact spark & bounce pool
      G.pt(b.gx, b.gy0 + 2.5, b.gz, 22, 0.62, 0.78, 1, I * 0.3);
      if (b.t > 0.04) Sm.pt(b.gx, b.gy0 + 1.4 + b.t * 4, b.gz, 3.2 + b.t * 6, 0.8, 0.82, 0.88, Math.max(0, 0.16 * (1 - b.t / b.dur)));
    } else {
      for (var ci = 0; ci < 4; ci++) G.pt(b.pts[ci * 3], b.pts[ci * 3 + 1], b.pts[ci * 3 + 2], 38 + (ci & 1) * 10, 0.62, 0.76, 1, cl((I * 0.46 + ag * 0.2) * b.str, 0, 0.72));
      G.pt(b.x0, 67.5, b.z0, 22, 0.85, 0.92, 1, cl(I * 0.42 * b.str, 0, 0.65));
    }
    b.t += dt; if (b.t >= b.dur) b.on = 0;
  }
  if (bestCore <= 0.08 && LF.bolt) LF.bolt.visible = false;
}

const sfx = (n, v) => { if (LF.sfx) LF.sfx(n, v); };
// ---------- the SK hynix advanced-packaging plant rising through the year (designed by Gemini Neon, round 1)
// Ground is broken in March and the plant stands finished at the end of February; July works at half pace, December to February slowly.
const PL_R = [1, 1, 1, 1, .55, 1, 1, 1, 1, .4, .3, .35]; // Mar..Feb work rates (Jul & winter slow)
const PL_C = [0];
for (let i = 0; i < 12; i++) PL_C.push(PL_C[i] + PL_R[i] / 9.6);

// Static palette + reusable per-frame blended colors (zero per-frame allocations)
const PC = {
  slab: [.75, .75, .73], steel: [.32, .35, .39], roof: [.58, .60, .63],
  low: [.78, .80, .82], hi: [.93, .94, .95], trim: [.36, .39, .43],
  crn: [.92, .74, .12], dkg: [.24, .26, .29], asph: [.25, .26, .28],
  wht: [.95, .96, .97], mud: [.20, .16, .12], fnc: [.68, .70, .72],
  hiv0: [.96, .44, .08], hiv1: [.74, .95, .14], org: [.90, .34, .14],
  mix: [.86, .84, .78], trk: [.88, .90, .92], trk2: [.22, .36, .58],
  snow: [.92, .94, .96], bark: [.40, .31, .24], duct: [.70, .73, .76],
  car0: [.26, .34, .46], car1: [.68, .22, .22], car2: [.78, .80, .82], car3: [.32, .38, .34]
};
const C_ERT = [.56, .44, .30], C_GLS = [.30, .42, .54], C_LF = [.34, .56, .26];
// Worker patrol paths: [x0, z0, x1, z1, hiVisIdx, phase]
const PL_W = [
  [8, 13.2, 20, 13.2, 0, .1], [21, 13.0, 31, 13.0, 1, 1.3], [33, 4.5, 38, 11.2, 0, 2.6],
  [7, 2.0, 19, 2.0, 1, 3.8], [4.2, 4.5, 4.2, 11.0, 0, 4.9], [33.5, 7.8, 39.5, 9.8, 1, 5.7]
];
const PL_TR = [[34.2, 2.8], [38.0, 2.8], [41.1, 5.5], [38.2, 12.1]]; // car-park tree spots
const PL_CAR = [[35.0, 4.8, 0], [36.8, 4.8, 1], [38.6, 4.8, 2], [35.0, 8.2, 3]];
// (integration) the access road laid at load in core.js: east along z 8-10 from the gate, south along x 69-71 to the campus road
const PL_RX = 70, PL_RZ = 9;

// Monotonic progress 0..1 across T=0..12, advancing during daytime shift (07:00-17:00)
function prog(T) {
  const t = cl(T, 0, 12), m = Math.min(11, t | 0);
  return cl(PL_C[m] + (PL_C[m + 1] - PL_C[m]) * sst(.12, .56, t - m), 0, 1);
}
LF.plantP = prog;
// (integration) what the scooter cannot ride through: the hall once its frame stands, the lobby, the site fence while it is up
LF.plantBlock = function (x, z) {
  if (x > 46 || z > 15.5) return false;
  const P = prog(E.T);
  if (P >= .30 && x > 5.8 && x < 30.2 && z > 2.4 && z < 12.6) return true;
  if (P >= .62 && x > 29.9 && x < 32.6 && z > 6.4 && z < 11.6) return true;
  if (P > .01 && P < .88) {
    if (x > 2.3 && x < 41.7 && (Math.abs(z - 1.2) < .2 || Math.abs(z - 14) < .2)) return true;
    if (z > 1.2 && z < 14 && Math.abs(x - 2.4) < .2) return true;
    if (Math.abs(x - 41.6) < .2 && ((z > 1.2 && z < 8.6) || (z > 11.6 && z < 14))) return true;
  }
  return false;
};

// Helper: draw one box with default zero rotations
function pBox(x, y, z, sx, sy, sz, c, ry, rx, rz) {
  M.box(x, y, z, sx, sy, sz, c, ry || 0, rx || 0, rz || 0);
}

// Helper: draw one slewing tower crane + night aviation warning lights
function pCrane(cx, cz, H, L, baseA, spd, ph, P, work, time, near) {
  const ang = work > .05 ? baseA + Math.sin(time * spd + ph) * .95
    : baseA + .3 * Math.sin(time * .15 + ph) + E.wind * .4; // weathervane when idle
  const dx = Math.cos(ang), dz = Math.sin(ang), Lc = 3.2, yT = 24 + H;
  pBox(cx, 24.3, cz, 1.4, .6, 1.4, PC.slab);
  pBox(cx, 24 + H * .5, cz, .52, H, .52, PC.crn);
  pBox(cx, yT + .8, cz, .38, 1.3, .38, PC.crn);
  pBox(cx - dz * .52, yT - .3, cz + dx * .52, .6, .7, .52, PC.wht, -ang);
  pBox(cx + dx * (L * .5 - .4), yT + .15, cz + dz * (L * .5 - .4), L, .38, .38, PC.crn, -ang);
  pBox(cx - dx * (Lc * .5), yT + .15, cz - dz * (Lc * .5), Lc, .32, .38, PC.crn, -ang);
  pBox(cx - dx * (Lc - .3), yT + .32, cz - dz * (Lc - .3), .65, .62, .8, PC.slab, -ang);
  if (work > .05 && near) { // trolley, hoist cable, and phase-specific slung load
    const r = 2.6 + (L - 3.4) * (.5 + .45 * Math.sin(time * spd * 1.7 + ph));
    const tx = cx + dx * r, tz = cz + dz * r, dr = 1.6 + 3 * (.5 + .5 * Math.sin(time * spd * 2.3 + ph));
    pBox(tx, yT - .12, tz, .4, .22, .4, PC.dkg, -ang);
    pBox(tx, yT - .12 - dr * .5, tz, .06, dr, .06, PC.dkg);
    const lc = P < .58 ? PC.steel : P < .76 ? PC.hi : PC.duct;
    pBox(tx, yT - .34 - dr, tz, P < .58 ? 2.4 : 1.5, P < .58 ? .24 : .65, .45, lc, -ang);
  }
  if (E.night > .15) { // blinking red aviation obstruction beacons
    const b = (.55 + .45 * Math.sin(time * 4.5 + ph)) * E.night;
    G.pt(cx, yT + 1.55, cz, 1.2, 1, .12, .08, .9 * b);
    G.pt(cx + dx * (L - .5), yT + .38, cz + dz * (L - .5), .9, 1, .12, .08, .75 * b);
  }
}

function plant(time, target) {
  const dxT = target.x - 22, dzT = target.z - 8, d2 = dxT * dxT + dzT * dzT;
  if (d2 > 27225) return; // cull beyond 165 units from camera target
  const near = d2 < 4225, mid = d2 < 13225;
  const P = prog(E.T), m = E.m, sn = E.S, wet = cl(E.rain * 1.4, 0, 1) * (1 - sn);
  const shift = sst(6.6, 7.3, E.clock) * (1 - sst(16.7, 17.4, E.clock));
  const work = P < .99 ? shift * PL_R[m] * (1 - .45 * E.rain) : 0;

  // Update per-frame blended earth, window glass, and foliage colors
  const lit = P >= .74 ? Math.max(E.night * .9, (m >= 9 && P < .98) ? .7 : 0) : 0;
  const warm = m >= 9 && P < .98 ? 1 : 0; // warm amber indoor fit-out vs crisp cleanroom glow
  C_ERT[0] = lerp(lerp(.56, .28, wet), .90, sn);
  C_ERT[1] = lerp(lerp(.44, .21, wet), .92, sn);
  C_ERT[2] = lerp(lerp(.30, .15, wet), .95, sn);
  C_GLS[0] = lerp(.30, warm ? .88 : .74, lit);
  C_GLS[1] = lerp(.42, warm ? .76 : .86, lit);
  C_GLS[2] = lerp(.54, warm ? .50 : .95, lit);
  C_LF[0] = m < 3 ? .38 : m < 6 ? .28 : m < 9 ? .76 : .86; // spring/summer/autumn/winter
  C_LF[1] = m < 3 ? .62 : m < 6 ? .52 : m < 9 ? .44 : .88;
  C_LF[2] = m < 3 ? .26 : m < 6 ? .22 : m < 9 ? .18 : .92;

  // Far silhouette LOD (115-165 units): building mass + crane masts + red beacons
  if (!mid) {
    if (P > .02 && P < .90) pBox(21.5, 24.02, 7.5, 38, .06, 12.6, C_ERT);
    if (P > .32) pBox(18, 25.8, 7.5, 24 * cl((P - .28) / .35, .15, 1), 3.6, 10, P > .65 ? PC.hi : PC.steel);
    if (P > .68) pBox(14, 28.5, 6.5, 14, 1.8, 6, PC.low);
    if (P >= .28 && P < .85) pBox(13.5, 29.5, 13.4, .6, 11, .6, PC.crn);
    if (P >= .36 && P < .74) pBox(25.5, 29, 1.7, .6, 10, .6, PC.crn);
    if (E.night > .2 && P >= .28 && P < .85) G.pt(13.5, 35.8, 13.4, 1.4, 1, .12, .08, E.night);
    return;
  }

  // 1. Cleared earth pad, spoil heaps, mud puddles, site trailer, and perimeter fence
  if (P > .01 && P < .92) {
    const clP = sst(.01, .09, P);
    pBox(21.5, 24.02, 7.5, 38 * clP, .06, 12.6 * clP, C_ERT);
    if (wet > .25 && near) { // muddy rainwater puddles on bare site
      pBox(35.5, 24.06, 8.2, 3.2, .02, 1.8, PC.mud);
      pBox(28.0, 24.06, 13.3, 4.0, .02, 1.1, PC.mud);
    }
  }
  if (P > .04 && P < .38) { // earthworks spoil heaps shrinking as slab finishes
    const sh = sst(.04, .12, P) * (1 - sst(.26, .38, P));
    pBox(4.0, 24 + .55 * sh, 4.8, 2.8, 1.1 * sh, 3.4, C_ERT);
    pBox(4.2, 24 + .45 * sh, 9.8, 2.4, .9 * sh, 2.8, C_ERT);
  }
  if (P > .05 && P < .95) { // construction office trailer in east yard
    pBox(36.2, 24.65, 3.1, 4.2, 1.2, 1.5, PC.wht);
    pBox(36.2, 25.3, 3.1, 4.3, .12, 1.6, PC.trim);
  }
  if (P > .01 && P < .88) { // perimeter construction fence with east gate opening
    pBox(22, 24.45, 1.2, 39.2, .7, .08, PC.fnc); pBox(22, 24.45, 14.0, 39.2, .7, .08, PC.fnc);
    pBox(2.4, 24.45, 7.6, .08, .7, 12.8, PC.fnc); pBox(41.6, 24.45, 4.9, .08, .7, 7.4, PC.fnc);
    pBox(41.6, 24.45, 12.8, .08, .7, 2.4, PC.fnc);
    if (E.night > .15) { // 4 perimeter site work floodlights at night
      G.pt(5, 26.2, 2, 1.8, 1, .92, .75, .7 * E.night); G.pt(39, 26.2, 2, 1.8, 1, .92, .75, .7 * E.night);
      G.pt(5, 26.2, 13.2, 1.8, 1, .92, .75, .7 * E.night); G.pt(40, 26.2, 12.2, 1.8, 1, .92, .75, .7 * E.night);
    }
  }

  // 2. Piling rigs (Apr) & yellow excavator (Mar-May + Nov/Dec yard grading)
  if (P > .09 && P < .24) {
    for (let k = 0; k < 2; k++) {
      const rx = 10 + k * 11 + (P - .09) * 38, rz = k ? 9.6 : 5.4;
      const hm = work > .05 ? Math.abs(Math.sin(time * 7 + k * 2)) : 0;
      pBox(rx, 24.25, rz, 1.8, .4, 1.2, PC.dkg); pBox(rx, 24.8, rz, 1.4, .7, 1.0, PC.crn);
      pBox(rx + .75, 27.1, rz, .24, 5.8, .24, PC.trim); // piling mast
      pBox(rx + .75, 25.5 + hm * 2.2, rz, .42, .8, .42, PC.org); // reciprocating hammer
      pBox(rx + .75, 24.5, rz, .22, 1.0, .22, PC.slab);
    }
  }
  if ((P > .03 && P < .34) || (P > .85 && P < .93)) {
    const ex = P > .8 ? 36.2 : 31.2 - (P - .03) * 14, ez = P > .8 ? 6.5 : 5.8;
    const ea = work > .05 ? Math.sin(time * .8) * .8 : .4, cx = Math.cos(ea), cz = Math.sin(ea);
    pBox(ex, 24.22, ez, 1.5, .36, 1.1, PC.dkg);
    pBox(ex, 24.75, ez, 1.3, .7, .95, PC.crn, -ea);
    pBox(ex + cx * 1.1, 25.4, ez + cz * 1.1, 1.7, .24, .24, PC.crn, -ea, 0, .62);
    pBox(ex + cx * 2.1, 25.25, ez + cz * 2.1, 1.3, .2, .2, PC.crn, -ea, 0, -.75);
    pBox(ex + cx * 2.55, 24.6, ez + cz * 2.55, .45, .45, .5, PC.dkg, -ea);
  }

  // 3. Foundation slab, 6-bay steel frame, roof deck, and insulated cladding + ribbon glass
  if (P >= .32) pBox(18, 24.08, 7.5, 24.4, .16, 10.4, PC.slab);
  for (let b = 0; b < 6; b++) {
    const x0 = 6 + b * 4, bx = x0 + 2;
    if (P >= .18 && P < .32) {
      const sp = cl((P - (.18 + b * .02)) / .04, 0, 1);
      if (sp > 0) pBox(bx, 24.08, 7.5, 4.02 * sp, .16, 10.3, PC.slab);
    }
    const sf = cl((P - (.28 + b * .042)) / .06, 0, 1);
    const cf = cl((P - (.58 + b * .026)) / .045, 0, 1);
    if (sf > 0 && cf < .95) { // exposed steel columns & roof trusses before walls enclose bay
      const sh = 3.5 * Math.min(1, sf * 1.6);
      pBox(x0, 24.16 + sh * .5, 2.6, .22, sh, .22, PC.steel);
      pBox(x0, 24.16 + sh * .5, 7.5, .22, sh, .22, PC.steel);
      pBox(x0, 24.16 + sh * .5, 12.4, .22, sh, .22, PC.steel);
      if (b === 5) {
        pBox(30, 24.16 + sh * .5, 2.6, .22, sh, .22, PC.steel);
        pBox(30, 24.16 + sh * .5, 12.4, .22, sh, .22, PC.steel);
      }
      if (sf > .55) {
        pBox(bx, 27.55, 2.6, 4.0, .24, .24, PC.steel); pBox(bx, 27.55, 12.4, 4.0, .24, .24, PC.steel);
        pBox(x0, 27.55, 7.5, .22, .24, 9.8, PC.steel);
      }
    }
    if (P >= .52 && P < .66) { // progressive corrugated roof decking
      const rf = cl((P - (.52 + b * .02)) / .04, 0, 1);
      if (rf > 0) pBox(bx, 27.64, 7.5, 4.02 * rf, .14, 10.1, PC.roof);
    }
    if (cf > 0) { // insulated pale-grey plinth, recessed blue-grey glass ribbon, white upper band
      const h1 = 1.5 * cl(cf * 2.2, 0, 1);
      pBox(bx, 24.16 + h1 * .5, 7.5, 3.98, h1, 9.96, PC.low);
      if (cf > .45) pBox(bx, 26.08, 7.5, 3.99, .86, 9.82, C_GLS);
      if (cf > .60) pBox(bx, 27.06, 7.5, 3.98, 1.12, 9.96, PC.hi);
      if (near && b > 0) pBox(x0, 25.88, 7.5, .12, 3.45, 10.02, PC.trim);
    }
  }
  if (P >= .66) { // merged main roof deck + snow sheet
    pBox(18, 27.64, 7.5, 24.2, .14, 10.2, PC.roof);
    if (sn > .05) pBox(18, 27.75, 7.5, 24.0, .10 * sn, 10.0, PC.snow);
  }
  if (work > .1 && P > .32 && P < .62 && near && fr(time * 2.7) < .18) { // welding spark flashes
    G.pt(8 + cl((P - .3) / .3, 0, 1) * 20, 27.4, 12.2, 1.1, .75, .92, 1, .95);
  }

  // 4. Taller cleanroom/R&D spine, east glass lobby, and rooftop equipment
  if (P > .50 && P < .74) { // upper spine steel skeleton
    const uh = 1.8 * cl((P - .50) / .10, 0, 1);
    for (let k = 0; k < 4; k++) {
      pBox(7 + k * 4.65, 27.7 + uh * .5, 3.6, .18, uh, .18, PC.steel);
      pBox(7 + k * 4.65, 27.7 + uh * .5, 9.4, .18, uh, .18, PC.steel);
    }
    if (P > .58) { pBox(14, 29.4, 3.6, 14, .2, .2, PC.steel); pBox(14, 29.4, 9.4, 14, .2, .2, PC.steel); }
  }
  if (P >= .68) { // clad cleanroom spine + clerestory + snow cap
    const sf = cl((P - .68) / .10, 0, 1);
    pBox(14, 27.7 + .9 * sf, 6.5, 14, 1.8 * sf, 6.0, PC.low);
    if (sf > .7) { pBox(14, 29.32, 6.5, 14.1, .26, 6.1, PC.hi); pBox(14, 28.85, 6.5, 13.6, .34, 6.06, C_GLS); }
    if (sn > .05 && sf > .8) pBox(14, 29.50, 6.5, 13.9, .10 * sn, 5.9, PC.snow);
  }
  if (P >= .62) { // east entry lobby & cantilevered canopy
    pBox(31.25, 25.6, 9.0, 2.5, 3.0, 5.0, P < .72 ? PC.steel : C_GLS);
    if (P >= .72) {
      pBox(31.25, 27.2, 9.0, 2.7, .32, 5.2, PC.hi);
      pBox(33.1, 26.3, 9.0, 1.4, .16, 3.6, PC.hi); // entry canopy
      pBox(33.6, 25.15, 7.5, .14, 2.2, .14, PC.trim); pBox(33.6, 25.15, 10.5, .14, 2.2, .14, PC.trim);
    }
  }
  if (P >= .76) { // rooftop AHUs, ductwork, cleanroom exhaust stacks, west yard chillers
    for (let k = 0; k < 4; k++) {
      if (P >= .76 + k * .02) pBox(22.6 + k * 2.1, 28.25, k & 1 ? 9.4 : 5.4, 1.5, 1.1, 2.2, PC.duct);
      if (P >= .80 + k * .02) {
        pBox(9 + k * 3.3, 30.25, 6.5, .42, 1.5, .42, PC.wht);
        if (P >= .88 && near && fr(time * .4 + k * .27) < .7) { // faint cleanroom exhaust vapor
          const age = fr(time * .4 + k * .27);
          Sm.pt(9 + k * 3.3 + age * E.wind * 2.5, 31.1 + age * 1.8, 6.5, .5 + age * .9, .92, .94, .97, (.18 + .15 * sn) * (1 - age));
        }
      }
    }
    if (P >= .81) { pBox(24.5, 28.05, 7.4, 7.2, .45, .55, PC.duct); }
    if (P >= .82) {
      for (let k = 0; k < 3; k++) pBox(4.3, 24.75, 4.2 + k * 1.9, 1.6, 1.3, 1.2, PC.duct);
      pBox(3.1, 24.9, 6.1, .16, 1.6, 6.4, PC.low); // chiller screen wall
    }
  }
  if (lit > .15) { // glowing interior ribbon windows & lobby (winter indoor fit-out + night ops)
    const lr = warm ? 1 : .75, lg = warm ? .82 : .90, lb = warm ? .48 : 1;
    for (let b = 0; b < 6; b++) G.pt(8 + b * 4, 26.05, 12.6, 1.9, lr, lg, lb, .55 * lit);
    G.pt(32.7, 25.8, 9.0, 2.4, 1, .90, .72, .7 * lit);
    G.pt(14.0, 28.85, 9.7, 2.0, lr, lg, lb, .45 * lit);
  }

  // 5. Two tower cranes (Crane 1: 0.28..0.85, Crane 2: 0.36..0.74)
  if (P >= .28 && P < .85) pCrane(13.5, 13.4, 11.5, 11.5, -1.35, .42, .2, P, work, time, near);
  if (P >= .36 && P < .74) pCrane(25.5, 1.7, 10.0, 10.5, 1.65, .50, 2.1, P, work, time, near);

  // 6. East car park, lighting, no-text architectural sign, trees, and parked cars
  if (P >= .89) {
    pBox(37.5, 24.04, 7.5, 8.0, .08, 9.6, sn > .3 ? PC.snow : PC.asph);
    for (let k = 0; k < 4; k++) { // parking lot pole lamps
      const lx = 34.4 + (k & 1) * 6.2, lz = k < 2 ? 3.5 : 11.5;
      pBox(lx, 25.6, lz, .14, 3.1, .14, PC.dkg); pBox(lx, 27.15, lz, .42, .12, .22, PC.hi);
      if (E.night > .15) G.pt(lx, 27.0, lz, 1.6, 1, .94, .82, .75 * E.night);
    }
    if (P >= .94 && near) { // lane dividers + minimalist no-text plinth sign
      for (let k = 0; k < 4; k++) pBox(35.0 + k * 1.8, 24.09, 6.4, .10, .03, 3.4, PC.wht);
      pBox(41.2, 24.2, 11.9, .45, .4, 1.7, PC.slab); // monument plinth
      pBox(41.2, 24.75, 11.9, .26, .85, 1.5, PC.low); // clean brushed slab (no text/logo)
      pBox(41.2, 24.75, 11.25, .30, .85, .20, PC.org); // abstract warm vertical stripe
    }
    if (P >= .95) { // 4 young ornamental car-park trees
      for (let k = 0; k < 4; k++) {
        const tx = PL_TR[k][0], tz = PL_TR[k][1];
        pBox(tx, 24.6, tz, .18, 1.2, .18, PC.bark);
        pBox(tx, 25.55, tz, 1.15, 1.05, 1.15, C_LF);
      }
    }
    if (P >= .96 && near) { // parked employee cars
      const cc = [PC.car0, PC.car1, PC.car2, PC.car3];
      for (let k = 0; k < 4; k++) {
        const cx = PL_CAR[k][0], cz = PL_CAR[k][1];
        pBox(cx, 24.32, cz, .95, .42, 1.85, cc[k]); pBox(cx, 24.68, cz, .84, .34, 1.0, PC.dkg);
      }
    }
  }

  // 7. Trucks on the access road & yard (mixers -> flatbeds -> clean-logistics box trucks)
  const nTrk = (work > .05 || (P >= .92 && shift > .1)) ? (P >= .92 ? 1 : 2) : 0;
  for (let k = 0; k < nTrk; k++) {
    const u = fr(time * .018 + k * .47), out = u >= .62, park = u >= .38 && u < .62;
    const s = park ? 50 : (out ? (1 - (u - .62) / .38) : u / .38) * 50;
    let tx, tz, th;
    if (s < 19) { tx = PL_RX; tz = 28 - s; th = out ? 1.57 : -1.57; }   // (integration) up the north-south leg, x 70
    else { tx = PL_RX - (s - 19); tz = PL_RZ; th = out ? 0 : 3.1416; }   // then west along z 9 into the yard
    tx += -Math.sin(th) * .45; tz += Math.cos(th) * .45; // US right-hand lane offset
    const ty = tx < 42.5 ? 24.06 : gy(tx, tz) + .08, cx = Math.cos(th), cz = Math.sin(th);
    pBox(tx, ty + .24, tz, 2.2, .34, .94, PC.dkg, -th);
    pBox(tx + cx * .74, ty + .78, tz + cz * .74, .7, .82, .90, k ? PC.trk2 : PC.trk, -th);
    if (P < .36) pBox(tx - cx * .34, ty + .88, tz - cz * .34, 1.35, .74, .76, PC.mix, -th, 0, -.22);
    else if (P < .90) pBox(tx - cx * .35, ty + .65, tz - cz * .35, 1.45, .44, .86, P < .6 ? PC.steel : PC.hi, -th);
    else pBox(tx - cx * .35, ty + .94, tz - cz * .35, 1.55, 1.05, .94, PC.wht, -th);
    if (E.night > .15) G.pt(tx + cx * 1.15, ty + .55, tz + cz * 1.15, .9, 1, .95, .8, .8 * E.night);
  }

  // 8. Workers in hi-vis vests + white hard hats (near LOD) & dry-day dust puffs
  if (near) {
    const nw = P < .01 ? 0 : P >= .97 ? (shift > .1 ? 3 : 0) : shift > .05 ? (m >= 9 ? 2 : m === 4 ? 4 : 6) : (P < .92 ? 1 : 0);
    for (let k = 0; k < nw; k++) {
      const w = PL_W[k], a = .5 + .5 * Math.sin(time * .35 + w[5]);
      const wx = lerp(w[0], w[2], a), wz = lerp(w[1], w[3], a);
      const dir = Math.cos(time * .35 + w[5]) >= 0 ? 1 : -1;
      const wh = Math.atan2((w[3] - w[1]) * dir, (w[2] - w[0]) * dir);
      const col = P >= .97 ? (k & 1 ? PC.trk2 : PC.car0) : (w[4] ? PC.hiv1 : PC.hiv0);
      person(wx, wz, col, 1, 24.06, wh);
      if (P < .97) pBox(wx, 25.02, wz, .28, .13, .28, PC.wht); // white hard hat
    }
    if (work > .1 && E.rain < .1 && sn < .1 && P > .03 && P < .48) { // dry-day earthworks dust
      for (let k = 0; k < 3; k++) {
        const age = fr(time * .35 + k * .33);
        Sm.pt(14 + k * 8 + age * (1 + E.wind * 2), 24.4 + age * 1.1, 6 + k * 2, .7 + age * 1.1, .72, .62, .48, .22 * (1 - age));
      }
    }
  }
}
// ---------- July's drone show for the 250th Fourth of July, and the holidays from late October to early January (designed by Gemini Neon)
function droneShow(time, target) {
if (E.m !== 4 || E.p < 0.765 || E.p > 0.89) return;   // (integration) after dark: night is only full from p .80 in July
const N = 540, CX = 106, CY = 42, CZ = 74, YAW = -0.25, CA = Math.cos(YAW), SA = Math.sin(YAW);
let S = droneShow._s;
if (!S) { // One-time procedural build of all 7 formations, launch pad, and crowd list
const seg = (pt, x0, y0, x1, y1, z, cnt, r, g, b, role, th) => {
for (let i = 0; i < cnt; i++) {
const t = cnt > 1 ? i / (cnt - 1) : 0.5, o = th ? ((i & 1) ? th : -th) : 0;
pt(lerp(x0, x1, t), lerp(y0, y1, t) + o, z + (th ? ((i % 3) - 1) * th : 0), r, g, b, role);
}
};
const arc = (pt, cx, cy, rx, ry, a0, a1, z, cnt, r, g, b, role, pw) => {
for (let i = 0; i < cnt; i++) {
const a = lerp(a0, a1, cnt > 1 ? i / (cnt - 1) : 0), c = Math.cos(a), s = Math.sin(a);
const cxp = pw ? Math.sign(c) * Math.pow(Math.abs(c), pw) : c;
const syp = pw ? Math.sign(s) * Math.pow(Math.abs(s), pw) : s;
pt(cx + rx * cxp, cy + ry * syp, z, r, g, b, role);
}
};
const mk = (fn) => { // Generate N points and stratum-sort (9 rows x 60) for laminar morphs
const raw = new Float32Array(N * 7), idx = new Int16Array(N); let n = 0;
const pt = (x, y, z, r, g, b, role) => {
if (n >= N) return;
const k = n++ * 7;
raw[k] = x; raw[k+1] = y; raw[k+2] = z; raw[k+3] = r; raw[k+4] = g; raw[k+5] = b; raw[k+6] = role || 0;
};
fn(pt);
for (let i = n; i < N; i++) { const a = i * 2.39996; pt(14 * Math.cos(a), 10 * Math.sin(a), 0, 1, 0.9, 0.55, 0); }
for (let i = 0; i < N; i++) idx[i] = i;
idx.sort((a, b) => raw[a * 7 + 1] - raw[b * 7 + 1]);
for (let b = 0; b < 9; b++) { // Sort each 60-drone horizontal band left-to-right
const sub = idx.subarray(b * 60, (b + 1) * 60);
sub.sort((a, c) => raw[a * 7] - raw[c * 7]);
}
const out = new Float32Array(N * 7);
for (let i = 0; i < N; i++) out.set(raw.subarray(idx[i] * 7, idx[i] * 7 + 7), i * 7);
return out;
};
const F = [
mk((pt) => { // 0: Waving American flag (50 stars + blue canton + 13 stripes)
for (let r = 0; r < 9; r++) {
const cols = (r & 1) ? 5 : 6;
for (let c = 0; c < cols; c++) pt(-13.2 + (c + (r & 1 ? 0.5 : 0)) * 1.9, 7.2 - r * 0.95, 0.25, 1, 1, 1, 1);
}
for (let r = 0; r < 8; r++) for (let c = 0; c < 10; c++) pt(-13.6 + c * 1.15, 7.5 - r * 1.1, -0.2, 0.14, 0.28, 0.95, 0);
for (let s = 0; s < 13; s++) {
const y = 7.6 - s * 1.26, red = !(s & 1), x0 = s < 7 ? -2.2 : -13.8, cnt = s < 7 ? 24 : 40;
seg(pt, x0, y, 14, y, 0, cnt, red ? 1 : 0.98, red ? 0.16 : 0.97, red ? 0.18 : 0.96, 0, 0);
}
}),
mk((pt) => { // 1: "250" USA Semiquincentennial + 13-star R/W/B halo
const g0 = [1, 0.86, 0.32], g1 = [1, 0.97, 0.78];
const ds = [[-12.5,5.2,-6.5,5.2],[-6.5,5.2,-6.5,0.2],[-6.5,0.2,-12.5,0.2],[-12.5,0.2,-12.5,-5.2],[-12.5,-5.2,-6.5,-5.2],
[3.2,5.2,-3.2,5.2],[-3.2,5.2,-3.2,0.4],[-3.2,0.4,3.2,0.4],[3.2,0.4,3.2,-5.2],[3.2,-5.2,-3.2,-5.2]];
for (let i = 0; i < ds.length; i++) {
const d = ds[i]; seg(pt, d[0], d[1], d[2], d[3], 0, 27, g0[0], g0[1], g0[2], 0, 0.45);
}
arc(pt, 9.5, 0, 3.3, 5.2, 0, 6.283, 0.3, 65, g1[0], g1[1], g1[2], 0, 0.72);
arc(pt, 9.5, 0, 2.7, 4.6, 0, 6.283, -0.3, 55, g0[0], g0[1], g0[2], 0, 0.72);
for (let i = 0; i < 13; i++) { // 13-star outer festive garland
const a = i * 6.283 / 13, sx = 17.5 * Math.cos(a), sy = 10.2 * Math.sin(a), m = i % 3;
const cr = m === 1 ? 0.3 : 1, cg = m === 0 ? 0.2 : m === 1 ? 0.55 : 0.97, cb = m === 0 ? 0.25 : 1;
for (let j = 0; j < 11; j++) {
const b = j * 6.283 / 11, rad = (j & 1) ? 0.65 : 1.35;
pt(sx + rad * Math.cos(b), sy + rad * Math.sin(b), 0, cr, cg, cb, 1);
}
}
}),
mk((pt) => { // 2: 3D Bell Tower with belfry chimes & verdigris spire
for (let l = 0; l < 18; l++) {
const y = -10.5 + l * 0.9, w = 2.7 - l * 0.035;
for (let s = 0; s < 4; s++) {
const a = s * 1.5708, c = Math.cos(a), sn = Math.sin(a);
for (let k = -2; k <= 2; k++) pt(c * w - sn * k * 0.95, y, sn * w + c * k * 0.95, 0.94, 0.36, 0.2, 0);
}
}
for (let y = 5.4; y <= 7.8; y += 0.8) arc(pt, 0, y, 2.1, 0, 0, 6.283, 0, 1, 1, 0.85, 0.35, 0);
for (let i = 0; i < 72; i++) { // Golden belfry + teal cupola spire
const t = i / 72, a = i * 2.39996, r = (1 - t) * 2.6;
pt(r * Math.cos(a), 7.8 + t * 4.4, r * Math.sin(a), 0.22, 0.88, 0.72, 0);
}
for (let i = 0; i < 108; i++) { // Concentric acoustic bell rings
const a = (i % 54) * 6.283 / 54, rad = i < 54 ? 5.5 : 8.8;
pt(rad * Math.cos(a), 6.2, rad * Math.sin(a), 1, 0.9, 0.45, 1);
}
}),
mk((pt) => { // 3: Wabash River & Arch Bridge with traffic glints
for (let i = 0; i < 190; i++) { // Sinuous glowing Wabash ribbon
const t = (i % 38) / 37, row = (i / 38) | 0, x = lerp(-16, 16, t);
pt(x, -6.5 + Math.sin(t * 5) * 0.7 + row * 0.45, (row - 2) * 1.8 + Math.sin(t * 4) * 1.5, 0.18, 0.68, 1, 1);
}
for (let z = -2; z <= 2; z += 4) { // Twin bridge arches + deck + hangers
seg(pt, -16, -0.8, 16, -0.8, z, 36, 1, 0.86, 0.45, 0, 0);
arc(pt, -7.5, -0.8, 7.5, 6.2, 0, 3.1416, z, 34, 0.95, 0.98, 1, 0);
arc(pt, 7.5, -0.8, 7.5, 6.2, 0, 3.1416, z, 34, 0.95, 0.98, 1, 0);
}
for (let x = -13; x <= 13; x += 2.6) {
const h = 6.0 * Math.sqrt(Math.max(0, 1 - Math.pow((Math.abs(x) - 7.5) / 7.5, 2)));
seg(pt, x, -0.6, x, -0.6 + h, 0, 5, 0.78, 0.9, 1, 0, 0);
}
for (let i = 0; i < 24; i++) pt(-15 + i * 1.3, 0.1, (i & 1) ? 1.1 : -1.1, 1, 0.95, 0.65, 2);
}),
mk((pt) => { // 4: Steam Locomotive with 3 spinning wheels & steam plume
for (let i = 0; i < 140; i++) { // Cylindrical boiler + brass bands
const t = (i % 28) / 27, a = ((i / 28) | 0) * 1.256, x = lerp(-6, 10, t);
const br = (i % 7) === 0;
pt(x, 0.6 + 2.6 * Math.cos(a), 2.4 * Math.sin(a), br ? 1 : 0.22, br ? 0.8 : 0.45, br ? 0.3 : 1, 0);
}
seg(pt, -13, -1.8, -6.2, -1.8, 0, 18, 0.95, 0.25, 0.2, 0, 0.5);
seg(pt, -13, 5.2, -6.2, 5.2, 0, 18, 0.95, 0.25, 0.2, 0, 0.4);
seg(pt, -13, -1.8, -13, 5.2, 0, 18, 0.95, 0.25, 0.2, 0, 0.4);
seg(pt, -6.2, -1.8, -6.2, 5.2, 0, 18, 0.95, 0.25, 0.2, 0, 0.4);
seg(pt, -11, 2.2, -8, 2.2, 1.4, 16, 1, 0.88, 0.42, 0, 0.9); // Warm cab window
seg(pt, 10, -2.6, 14.5, -4.6, 0, 18, 1, 0.78, 0.3, 0, 0.5); // Cowcatcher
seg(pt, 8.2, 3.2, 8.2, 6.8, 0, 22, 0.9, 0.92, 0.96, 0, 0.6); // Smokestack
const wx = [-8.5, -2.2, 4.2];
for (let w = 0; w < 3; w++) { // 3 driving wheels + spokes (roles 10,11,12)
arc(pt, wx[w], -3.8, 2.5, 2.5, 0, 6.283, 1.4, 24, 1, 0.3, 0.22, 10 + w);
for (let s = 0; s < 6; s++) {
const a = s * 1.047;
seg(pt, wx[w], -3.8, wx[w] + 2.2 * Math.cos(a), -3.8 + 2.2 * Math.sin(a), 1.4, 4, 1, 0.85, 0.4, 10 + w, 0);
}
}
for (let i = 0; i < 110; i++) { // Billowing steam plume
const t = i / 110, a = i * 2.39996, rad = 0.8 + t * 2.8;
pt(8.2 - t * 22 + rad * Math.cos(a), 7.2 + Math.sin(t * 2.2) * 3.4 + rad * 0.5 * Math.sin(a), rad * Math.sin(a), 0.92, 0.95, 1, 2);
}
}),
mk((pt) => { // 5: Soaring Indiana Cardinal with flapping wings
for (let i = 0; i < 120; i++) { // Body, crest & tail
const t = i / 120, a = i * 2.39996;
if (i < 75) pt(lerp(-4, 7.5, t / 0.62), Math.sin(t * 5) * 1.4 + 1.8 * Math.cos(a), 1.6 * Math.sin(a), 1, 0.14, 0.14, 0);
else pt(lerp(-4, -14.5, (i - 75) / 45), -1.8 - ((i - 75) / 45) * 3.2 + (i % 3 - 1) * 0.7, 0, 0.95, 0.1, 0.14, 0);
}
seg(pt, 7.2, 2.2, 9.2, 5.4, 0, 20, 1, 0.15, 0.16, 0, 0.5); // Red crest
seg(pt, 8.8, 1.4, 11.4, 0.9, 0, 18, 1, 0.62, 0.12, 0, 0.45); // Orange beak
seg(pt, 7.6, 1.2, 8.8, 1.8, 0.9, 14, 0.18, 0.12, 0.15, 0, 0.35); // Black mask
for (let side = -1; side <= 1; side += 2) { // Swept 3D flapping wings (role 1)
for (let i = 0; i < 180; i++) {
const u = (i % 30) / 29, v = ((i / 30) | 0) / 5;
const wx = side * (1.8 + u * 13.5), wy = 1.6 + Math.sin(u * 2.4) * 5.2 - v * 3.4, wz = (v - 0.5) * 4.2 - u * 2.5;
pt(wx, wy, wz, 1, 0.14 + v * 0.18, 0.14 + u * 0.12, 1);
}
}
}),
mk((pt) => { // 6: 3D Indiana Peony blooming into 250th Starburst finale
for (let i = 0; i < 90; i++) { // Golden stamen core
const a = i * 2.39996, r = Math.sqrt(i / 90) * 3.2;
pt(r * Math.cos(a), r * Math.sin(a) * 0.6 - 0.5, r * Math.sin(a), 1, 0.88, 0.25, 0);
}
for (let i = 0; i < 450; i++) { // Fibonacci 3D layered rose-pink/ivory petals
const t = i / 450, a = i * 2.39996, layer = (i % 3), r = 3.2 + Math.pow(t, 0.72) * 8.6;
const cup = Math.sin(t * 2.4) * 4.5 + layer * 1.1;
pt(r * Math.cos(a), cup - 2.2, r * Math.sin(a), 1, 0.38 + t * 0.46, 0.62 + t * 0.3, layer === 2 ? 2 : 1);
}
})
];
const pad = new Float32Array(N * 3);   // (integration) the pad on the dry east bank between the river and the road, x 124.4-129, z 60.2-73.5
for (let i = 0; i < N; i++) {
const px = 124.4 + (i % 14) * 0.35, pz = 60.2 + ((i / 14) | 0) * 0.35;
pad[i * 3] = px; pad[i * 3 + 1] = gy(px, pz) + 0.3; pad[i * 3 + 2] = pz;
}
const crowd = [ // [x, z, heading, colIdx, phoneGlow] on bluff, bridge & east bank
[85,79,-0.2,1,1],[87,81,-0.3,2,0],[88,83,-0.4,0,1],[86,85,-0.5,3,0],[89,80,-0.25,4,0],[90,84,-0.4,1,0],[84,82,-0.3,2,0],
[96,88.2,-1.1,0,1],[99,88.2,-1.3,3,0],[102,88.2,-1.45,1,0],[105,88.2,-1.55,2,1],[108,88.2,-1.65,4,0],[111,88.2,-1.8,0,0],
[125,62,0,2,0],[126,64.5,0,1,1],[125.5,67,0,3,0],[124.8,69.5,0,0,0],[126.2,71.5,0,4,0],[125,74,0,2,0],[124.6,65.6,0,1,0]   // (integration) the east bank is x 124-129 here; x 115-121 is river and houses
];
for (const c of crowd) c[2] = Math.atan2(CZ - c[1], CX - c[0]);   // (integration) everyone faces the show
const cols = [[0.85,0.25,0.25],[0.25,0.45,0.85],[0.9,0.82,0.55],[0.3,0.72,0.52],[0.88,0.55,0.28]];
S = droneShow._s = { F, pad, crowd, cols, lastF: -1, nextHum: 0 };
}
const fp = LF.fp, fx = fp ? (fp.x !== undefined ? fp.x : fp[0]) : 1e9, fz = fp ? (fp.z !== undefined ? fp.z : fp[2]) : 1e9;
for (let i = 0; i < S.crowd.length; i++) { // Spectators on bluff, road bridge & east bank
const c = S.crowd[i], dx = c[0] - target.x, dz = c[1] - target.z, dx2 = c[0] - fx, dz2 = c[1] - fz;
if (dx * dx + dz * dz > 3600 && dx2 * dx2 + dz2 * dz2 > 2500) continue;
const by = (c[1] > 87.5 && c[0] >= 93 && c[0] <= 112) ? lerp(24.1, 10.1, (c[0] - 93) / 19) : gy(c[0], c[1]);
person(c[0], c[1], S.cols[c[3]], 1, by, c[2]);
if (c[4]) G.pt(c[0] + Math.cos(c[2]) * 0.35, by + 0.85, c[1] + Math.sin(c[2]) * 0.35, 0.32, 0.95, 0.92, 1, 0.75);
}
if (E.p < 0.783 || E.p > 0.838) return;
const u = (E.p - 0.783) / 0.055;   // (integration) 21:40-22:55, then the fireworks
let fA = 0, fB = 0, tr = 0, mode = 1, holdT = 0; // mode: 0 takeoff, 1 show, 2 landing
if (u < 0.06) { mode = 0; tr = u / 0.06; }
else if (u > 0.93) { mode = 2; tr = (u - 0.93) / 0.07; fA = fB = 6; }
else {
const sf = (u - 0.06) / 0.87 * 7, fi = cl(sf | 0, 0, 6), lf = sf - fi;
fA = Math.max(0, fi - 1); fB = fi;
if (fi > 0 && lf < 0.32) tr = lf / 0.32; else { fA = fi; tr = 1; holdT = cl((lf - 0.32) / 0.68, 0, 1); }
if (fi !== S.lastF && lf >= 0.32) { S.lastF = fi; sfx('droneChime', 0.22); }
}
const cd2 = Math.min((CX - target.x) ** 2 + (CZ - target.z) ** 2, (CX - fx) ** 2 + (CZ - fz) ** 2);
if (time > S.nextHum && cd2 < 9000) {
S.nextHum = time + 0.85;
sfx('droneHum', cl(0.18 * (1 - Math.sqrt(cd2) / 95) * (tr > 0.02 && tr < 0.98 ? 1.35 : 1), 0.02, 0.25));
}
const A = S.F[fA], B = S.F[fB], spin = time * 0.38, cSp = Math.cos(spin), sSp = Math.sin(spin);
const anim = (arr, fIdx, k, out) => { // Live secondary animation per formation
let x = arr[k], y = arr[k+1], z = arr[k+2], r = arr[k+3], g = arr[k+4], b = arr[k+5], rl = arr[k+6];
if (fIdx === 0) { const wv = Math.sin(0.3 * x - time * 2.8); z += 2.1 * wv; const sh = 0.88 + 0.14 * wv; r *= sh; g *= sh; b *= sh; }
else if (fIdx === 1 && rl === 1) { const pl = 0.78 + 0.25 * Math.sin(time * 3.5 + x * 0.4); r *= pl; g *= pl; b *= pl; }
else if (fIdx === 2) {
if (rl === 1) { const sc = 1 + 0.25 * fr(time * 0.45 + (x > 0 ? 0 : 0.5)); x *= sc; z *= sc; }
const nx = x * cSp + z * sSp; z = -x * sSp + z * cSp; x = nx;
} else if (fIdx === 3) {
if (rl === 1) y += 0.32 * Math.sin(x * 0.45 - time * 2.2);
else if (rl === 2) x = -15 + fr((x + 15) / 30 + time * 0.08 * (z > 0 ? 1 : -1)) * 30;
} else if (fIdx === 4) {
if (rl >= 10) {
const wx = rl === 10 ? -8.5 : rl === 11 ? -2.2 : 4.2, dx = x - wx, dy = y + 3.8, ca = Math.cos(-time * 2.4), sa = Math.sin(-time * 2.4);
x = wx + dx * ca - dy * sa; y = -3.8 + dx * sa + dy * ca;
} else if (rl === 2) { const d = fr(time * 0.25 + (8.2 - x) / 22); x = 8.2 - d * 22; y += Math.sin(d * 3.14) * 1.6; }
} else if (fIdx === 5 && rl === 1) y += Math.sin(time * 2.5 - Math.abs(x) * 0.16) * Math.abs(x) * 0.24;
else if (fIdx === 6) {
const burst = fB === 6 ? sst(0.62, 1.0, holdT) : 0, sc = 1 + 0.08 * Math.sin(time * 1.8) + burst * (rl === 2 ? 0.65 : 0.25);
const nx = (x * cSp + z * sSp) * sc; z = (-x * sSp + z * cSp) * sc; x = nx; y *= sc;
if (burst > 0.05 && rl === 2) {
const m = (k / 7 | 0) % 3; r = lerp(r, m === 1 ? 0.28 : 1, burst); g = lerp(g, m === 0 ? 0.2 : m === 1 ? 0.55 : 0.96, burst); b = lerp(b, m === 0 ? 0.24 : 1, burst);
}
}
out[0] = CX + x * CA + z * SA; out[1] = CY + y; out[2] = CZ - x * SA + z * CA; out[3] = r; out[4] = g; out[5] = b;
};
const pA = [0,0,0,0,0,0], pB = [0,0,0,0,0,0]; // Reused scratch outside loop (6 numbers)
for (let i = 0; i < N; i++) {
const k = i * 7, st = (i % 60) / 60 * 0.28;
let wx, wy, wz, r, g, b, sz = 0.94, al = 0.95;
if (mode === 0 || mode === 2) { // Staggered spiral lift-off / landing
const e = sst(0, 1, cl((tr - st) / (1 - 0.28), 0, 1)), k0 = mode === 0 ? e : 1 - e;
anim(mode === 0 ? A : B, mode === 0 ? 0 : 6, k, pB);
const ang = (1 - k0) * 2.4, rad = Math.sin(k0 * 3.1416) * 5.5;
wx = lerp(S.pad[i * 3], pB[0], k0) + Math.cos(ang + i * 0.02) * rad;
wy = lerp(S.pad[i * 3 + 1], pB[1], k0) + Math.sin(k0 * 3.1416) * 3.5;
wz = lerp(S.pad[i * 3 + 2], pB[2], k0) + Math.sin(ang + i * 0.02) * rad;
r = lerp(1, pB[3], k0); g = lerp(0.75, pB[4], k0); b = lerp(0.28, pB[5], k0);
sz = lerp(0.42, 0.94, k0); al = lerp(0.55, 0.95, k0);
} else if (tr >= 0.999) {
anim(B, fB, k, pB); wx = pB[0]; wy = pB[1]; wz = pB[2]; r = pB[3]; g = pB[4]; b = pB[5];
} else {
const e = sst(0, 1, cl((tr - st) / (1 - 0.28), 0, 1)), arcB = Math.sin(e * 3.1416);
anim(A, fA, k, pA); anim(B, fB, k, pB);
const side = (i & 1) ? 2.6 : -2.6;
wx = lerp(pA[0], pB[0], e) + SA * side * arcB; wy = lerp(pA[1], pB[1], e) + arcB * 2.2; wz = lerp(pA[2], pB[2], e) + CA * side * arcB;
r = cl(lerp(pA[3], pB[3], e) + 0.14 * arcB, 0, 1); g = cl(lerp(pA[4], pB[4], e) + 0.14 * arcB, 0, 1); b = cl(lerp(pA[5], pB[5], e) + 0.12 * arcB, 0, 1);
}
const tw = 0.87 + 0.13 * Math.sin(time * 7.2 + i * 2.37);
G.pt(wx, wy, wz, sz * (A[k+6] === 1 && tr >= 0.999 ? 1.12 : 1), r * tw, g * tw, b * tw, al);
if ((i % 11) === 0 && wy > 14) { // Subtle Wabash Bay reflection shimmer
G.pt(wx + Math.sin(time * 2.1 + i) * 0.45, 2.85, wz + Math.cos(time * 1.7 + i) * 0.45, 1.35, r, g, b, 0.17 * al);
}
}
}
LF.holidays = function () { return holidays; };   // for tests
function holidays(time, target) {
const T = E.T;
if (T < 7.50 || T > 10.28) return;
const hw = sst(7.52, 7.62, T) * (1 - sst(8.02, 8.10, T)); // Late Oct Halloween
const tg = sst(8.05, 8.18, T) * (1 - sst(8.78, 8.88, T)); // Nov Thanksgiving harvest
const xm = sst(8.80, 8.92, T) * (1 - sst(10.16, 10.26, T)); // Post-Thanksgiving to ~Jan 6
const nye = (E.m === 9 && E.clock >= 23.75 && E.clock <= 24.35) ? 1 : 0;
if (hw + tg + xm + nye < 0.01) return;
const lit = cl(sst(0.15, 0.55, E.night) + 0.28 * (E.S + E.oc) * (1 - E.dayl), 0, 1);
let C = holidays._c;
if (!C) { // One-time cache of street-facing houses, campus/plaza trees, and constant palettes
const houses = [], dirs = [[1,0],[-1,0],[0,1],[0,-1]];
for (let i = 0; i < (LF.houses ? LF.houses.length : 0); i++) {   // (integration) LF.houses = [centre x, ground y, centre z, half width, half depth]; a chimney stands at a corner, not the centre
const ch = LF.houses[i], cx = ch[0], cz = ch[2], h = hash2(cx | 0, cz | 0);
let fx = dirs[(h * 4) | 0][0], fz = dirs[(h * 4) | 0][1];
for (let d = 0; d < 4; d++) { // Prefer facing adjacent ROAD(5) or PAVE(12)
const gx = cl((cx + dirs[d][0] * 2.6) | 0, 0, 175), gz = cl((cz + dirs[d][1] * 2.6) | 0, 0, 175);
const k = kind[I(gx, gz)];
if (k === 5 || k === 12) { fx = dirs[d][0]; fz = dirs[d][1]; break; }
}
houses.push({ x: cx, y: ch[1], z: cz, fx, fz, e: fx ? ch[3] : ch[4], ry: -Math.atan2(fz, fx), h, h2: hash2((cx + 19) | 0, (cz + 37) | 0) });
}
const trees = [];
for (let i = 0; i < (LF.trees ? LF.trees.length : 0) && trees.length < 12; i++) {
const tr = LF.trees[i];
if ((tr.x > 66 && tr.x < 90 && tr.z > 70 && tr.z < 92) || (tr.x > 120 && tr.x < 136 && tr.z > 76 && tr.z < 90)) trees.push(tr);
}
C = holidays._c = {
houses, trees, nextBell: 0,
org: [0.95,0.42,0.06], grn: [0.1,0.42,0.16], red: [0.88,0.14,0.16], wht: [0.96,0.96,0.98],
blk: [0.1,0.1,0.12], hay: [0.85,0.72,0.3], gld: [0.98,0.82,0.22], brn: [0.42,0.25,0.12],
aut: [0.82,0.34,0.1], blu: [0.2,0.45,0.92],
xmPal: [[1,0.2,0.18],[0.18,0.95,0.32],[1,0.84,0.26],[0.26,0.58,1]]
};
}
const fp = LF.fp, fpx = fp ? (fp.x !== undefined ? fp.x : fp[0]) : 1e9, fpz = fp ? (fp.z !== undefined ? fp.z : fp[2]) : 1e9;
let boxN = 0, glowN = 0;
const near = (x, z, r2) => ((x - target.x) ** 2 + (z - target.z) ** 2 < r2) || ((x - fpx) ** 2 + (z - fpz) ** 2 < r2);
const B = (x, y, z, sx, sy, sz, col, ry, rx, rz) => { if (boxN < 480) { boxN++; M.box(x, y, z, sx, sy, sz, col, ry || 0, rx || 0, rz || 0); } };
const P = (x, y, z, sz, r, g, b, a) => { if (glowN < 880 && a > 0.02) { glowN++; G.pt(x, y, z, sz, r, g, b, a); } };
if (xm > 0.05 && near(126, 84, 5200)) { // Hero 1: Grand Town Christmas Tree at East Plaza (126, 84)
const tx = 126, tz = 84, ty = gy(tx, tz), s = xm;
B(tx, ty + 0.6, tz, 0.65, 1.2 * s, 0.65, C.brn);
for (let t = 0; t < 6; t++) { // 6 tapered voxel spruce tiers
const w = (3.4 - t * 0.48) * s;
B(tx, ty + 1.5 + t * 0.95 * s, tz, w, 0.92 * s, w, C.grn, t * 0.4);
}
B(tx, ty + 7.45 * s, tz, 0.55 * s, 0.55 * s, 0.55 * s, C.gld, time * 0.6, 0.6);
if (lit > 0.05) P(tx, ty + 7.5 * s, tz, 1.55, 1, 0.92, 0.45, 0.95 * xm * lit);
for (let g = 0; g < 6; g++) { // Gift boxes around trunk
const a = g * 1.047;
B(tx + Math.cos(a) * 1.4, ty + 0.28, tz + Math.sin(a) * 1.4, 0.55 * s, 0.52 * s, 0.55 * s, g & 1 ? C.red : C.blu, a);
}
if (lit > 0.05) { // 45 spiralling twinkling tree LEDs
for (let i = 0; i < 45; i++) {
const f = i / 45, a = f * 26 + time * 0.25, rad = (1.75 - f * 1.42) * s, c = C.xmPal[i & 3];
const tw = 0.72 + 0.28 * Math.sin(time * 5 + i * 1.7);
P(tx + Math.cos(a) * rad, ty + (1.3 + f * 5.7) * s, tz + Math.sin(a) * rad, 0.58, c[0] * tw, c[1] * tw, c[2] * tw, 0.9 * xm * lit);
}
}
}
if (near(79, 86, 5600)) { // Hero 2: Bell Tower seasonal lights + NYE Midnight Ball Drop
const by = gy(79, 86);
if (hw > 0.05 && lit > 0.05) {
for (let d = 0; d < 4; d++) P(79 + Math.cos(d * 1.57) * 1.2, by + 12.8, 86 + Math.sin(d * 1.57) * 1.2, 1.4, 1, 0.42, 0.08, 0.7 * hw * lit);
}
if (xm > 0.05) {
for (let d = 0; d < 4; d++) { // Belfry evergreen wreath band + 4 vertical fairy light strands
const ca = Math.cos(d * 1.57), sa = Math.sin(d * 1.57);
B(79 + ca * 1.45, by + 11.4, 86 + sa * 1.45, d & 1 ? 2.7 : 0.35, 0.45 * xm, d & 1 ? 0.35 : 2.7, C.grn);
if (lit > 0.05) {
for (let k = 0; k < 10; k++) P(79 + (ca - sa) * 1.25, by + 2.2 + k * 1.15, 86 + (sa + ca) * 1.25, 0.55, 1, 0.9, 0.65, 0.85 * xm * lit);
}
}
if (lit > 0.05) P(79, by + 17.6, 86, 1.65, 1, 0.94, 0.55, 0.95 * xm * lit);
}
if (nye) { // New Year's Eve midnight countdown drop (23:45-24:00) & twin bursts (24:00-24:20)
if (E.clock < 24.0) {
const drop = cl((E.clock - 23.75) / 0.25, 0, 1), dy = lerp(by + 19.2, by + 13.4, drop);
B(79, dy, 86, 0.75, 0.75, 0.75, C.gld, time * 2);
P(79, dy, 86, 2.2, 1, 0.95, 0.6, 0.85 + 0.15 * Math.sin(time * 12));
} else {
if (time > C.nextBell) { C.nextBell = time + 1.4; sfx('bellChime', 0.35); }
const bt = fr(time * 0.42), rad = bt * 9.5, al = (1 - bt) * 0.95;
for (let b = 0; b < 2; b++) {
const bx = b ? 136 : 79, bhy = b ? 30 : by + 21, bz = b ? 84 : 86;
for (let i = 0; i < 34; i++) {
const a = i * 2.39996, el = Math.acos(1 - 2 * (i + 0.5) / 34), g = i & 1;
P(bx + rad * Math.sin(el) * Math.cos(a), bhy + rad * Math.cos(el) - bt * bt * 2.5, bz + rad * Math.sin(el) * Math.sin(a),
0.9, 1, g ? 0.86 : 0.96, g ? 0.35 : 0.98, al);
}
}
}
}
}
if (xm > 0.05 && lit > 0.05 && near(102, 89, 4400)) { // Hero 3a: Road Bridge railing festoon lights
for (let i = 0; i < 18; i++) {
const f = i / 17, x = lerp(94, 111, f), y = lerp(24.7, 10.7, (x - 93) / 19) - Math.sin((i % 3) * 1.04) * 0.25;
const c = (i & 1) ? C.xmPal[i % 4] : [1, 0.92, 0.72];
P(x, y, 87.8, 0.52, c[0], c[1], c[2], 0.85 * xm * lit); P(x, y, 90.2, 0.52, c[0], c[1], c[2], 0.85 * xm * lit);
}
}
if (LF.lamps) { // Hero 3b: Street lamp ribbons & twinkle glints (capped to nearest 24)
let ln = 0;
for (let i = 0; i < LF.lamps.length && ln < 24; i++) {
const L = LF.lamps[i], lx = L.x !== undefined ? L.x : L[0], ly = L.y !== undefined ? L.y : L[1], lz = L.z !== undefined ? L.z : L[2];
if (!near(lx, lz, 2600)) continue; ln++;
if (tg > 0.05) B(lx, ly - 0.5, lz, 0.38, 0.3, 0.38, C.aut);
if (xm > 0.05) {
B(lx, ly - 0.5, lz, 0.42, 0.36, 0.42, C.grn);
if (lit > 0.05) { P(lx + 0.25, ly - 0.3, lz, 0.45, 1, 0.9, 0.65, 0.8 * xm * lit); P(lx - 0.25, ly - 0.7, lz, 0.42, 1, 0.28, 0.22, 0.75 * xm * lit); }
} else if ((hw + tg) > 0.05 && lit > 0.05) P(lx, ly - 0.35, lz, 0.5, 1, 0.52, 0.14, 0.65 * (hw + tg) * lit);
}
}
if (lit > 0.05 && (xm > 0.05 || hw > 0.05)) { // Hero 4: Fairy lights wrapped round campus & plaza trees
const w = xm > 0.05 ? xm : hw * 0.7;
for (let i = 0; i < C.trees.length; i++) {
const tr = C.trees[i];
if (!near(tr.x, tr.z, 3200) || (xm <= 0.05 && i > 4)) continue;
for (let k = 0; k < 10; k++) {
const f = k / 9, a = f * 12 + i, rad = k < 5 ? 0.38 : tr.r * 0.65;
P(tr.x + Math.cos(a) * rad, tr.y + 0.6 + f * (tr.th + 1.4), tr.z + Math.sin(a) * rad, 0.46, 1, xm > 0.05 ? 0.91 : 0.48, xm > 0.05 ? 0.68 : 0.1, 0.8 * w * lit);
}
}
}
if ((hw + tg) > 0.05 && near(166, 139, 3200)) { // Hero 5: Farmstead hay bales, pumpkin patch & corn stalks
const fy = gy(166, 139), sc = cl(hw + tg, 0, 1);
for (let i = 0; i < 6; i++) B(163.2 + (i % 3) * 0.75, fy + 0.3 + ((i / 3) | 0) * 0.55, 139.2, 0.7, 0.55 * sc, 0.6, C.hay);
for (let i = 0; i < 5; i++) B(167.2 + (i % 3) * 0.65, fy + 0.22, 139.4 + ((i / 3) | 0) * 0.65, 0.42 * sc, 0.38 * sc, 0.42 * sc, C.org);
for (let s = -1; s <= 1; s += 2) B(166.5 + s * 2.2, fy + 0.95, 138.3, 0.32, 1.85 * sc, 0.32, C.hay, 0, 0, s * 0.12);
}
let hn = 0;
for (let i = 0; i < C.houses.length && hn < 42; i++) { // Residential houses (culled)
const H = C.houses[i];
if (!near(H.x, H.z, 2700)) continue; hn++;
const px = H.x + H.fx * (H.e + .15), pz = H.z + H.fz * (H.e + .15), sx = -H.fz, sz = H.fx, sway = Math.sin(time * 2.4 + H.h * 9) * (0.06 + E.wind * 0.14);
if (hw > 0.05) { // Halloween: pumpkins, hay/corn, inflatable ghosts/cats, orange-purple eaves
if (H.h < 0.65) {
B(px + sx * 0.45, H.y + 0.22, pz + sz * 0.45, 0.42 * hw, 0.38 * hw, 0.42 * hw, C.org);
B(px + sx * 0.45, H.y + 0.44, pz + sz * 0.45, 0.1, 0.14 * hw, 0.1, C.grn);
if (lit > 0.05) P(px + sx * 0.45, H.y + 0.26, pz + sz * 0.45, 0.48, 1, 0.5, 0.08, (0.75 + 0.2 * Math.sin(time * 9 + i)) * hw * lit);
}
if (H.h2 < 0.35) {
B(px - sx * 0.7, H.y + 0.26, pz - sz * 0.7, 0.62, 0.48 * hw, 0.48, C.hay, H.ry);
B(px - sx * 1.05, H.y + 0.82, pz - sz * 1.05, 0.25, 1.55 * hw, 0.25, C.hay, H.ry, 0.1);
}
if (H.h > 0.84) { // Inflatable ghost or black cat on front lawn
const ix = H.x + H.fx * (H.e + .75) + sx * 0.9, iz = H.z + H.fz * (H.e + .75) + sz * 0.9, iy = gy(ix, iz);
if (H.h > 0.92) {
B(ix, iy + 0.45, iz, 0.72, 0.85 * hw, 0.72, C.wht, H.ry, sway);
B(ix, iy + 1.05, iz, 0.56, 0.55 * hw, 0.56, C.wht, H.ry, sway * 1.5);
if (lit > 0.05) P(ix, iy + 0.85, iz, 0.95, 0.88, 0.94, 1, 0.55 * hw * lit);
} else {
B(ix, iy + 0.4, iz, 0.55, 0.75 * hw, 0.65, C.blk, H.ry, sway);
B(ix, iy + 0.92, iz, 0.46, 0.42 * hw, 0.46, C.blk, H.ry, sway);
if (lit > 0.05) P(ix + H.fx * 0.25, iy + 0.96, iz + H.fz * 0.25, 0.36, 1, 0.88, 0.15, 0.85 * hw * lit);
}
}
if (H.h2 < 0.45 && lit > 0.05) {
for (let k = -2; k <= 2; k++) P(px + sx * k * 0.65, H.y + 2.15, pz + sz * k * 0.65, 0.42, k & 1 ? 0.72 : 1, k & 1 ? 0.2 : 0.44, k & 1 ? 0.98 : 0.06, 0.82 * hw * lit);
}
}
if (tg > 0.05) { // Thanksgiving: autumn wreaths, mini hay & warm amber porch glow
if (H.h < 0.55) {
B(H.x + H.fx * (H.e + .02), H.y + 1.25, H.z + H.fz * (H.e + .02), 0.14, 0.45 * tg, 0.45 * tg, C.aut, H.ry);
if (lit > 0.05) P(px, H.y + 1.75, pz, 0.52, 1, 0.65, 0.22, 0.7 * tg * lit);
}
if (H.h2 < 0.4) B(px - sx * 0.6, H.y + 0.24, pz - sz * 0.6, 0.58, 0.44 * tg, 0.46, C.hay, H.ry);
}
if (xm > 0.05) { // Christmas & New Year: eave strings, door wreaths, inflatable snowmen
if (H.h < 0.6) {
B(H.x + H.fx * (H.e + .02), H.y + 1.25, H.z + H.fz * (H.e + .02), 0.14, 0.46 * xm, 0.46 * xm, C.grn, H.ry);
B(H.x + H.fx * (H.e + .08), H.y + 1.44, H.z + H.fz * (H.e + .08), 0.12, 0.16 * xm, 0.18 * xm, C.red, H.ry);
}
if (H.h > 0.86) { // Wobbling inflatable snowman
const ix = H.x + H.fx * (H.e + .75) - sx * 0.85, iz = H.z + H.fz * (H.e + .75) - sz * 0.85, iy = gy(ix, iz);
B(ix, iy + 0.35, iz, 0.72, 0.68 * xm, 0.72, C.wht, H.ry, sway);
B(ix, iy + 0.88, iz, 0.54, 0.5 * xm, 0.54, C.wht, H.ry, sway * 1.3);
B(ix, iy + 1.28, iz, 0.42, 0.38 * xm, 0.42, C.wht, H.ry, sway * 1.6);
B(ix, iy + 1.58, iz, 0.36, 0.28 * xm, 0.36, C.blk, H.ry, sway * 1.6);
B(ix, iy + 1.12, iz, 0.5, 0.12 * xm, 0.5, C.red, H.ry, sway * 1.4);
if (lit > 0.05) P(ix, iy + 0.85, iz, 0.85, 1, 0.96, 0.9, 0.45 * xm * lit);
}
if (lit > 0.05) { // Roof-eave & gable light strings (warm-white or multicolor)
const multi = H.h2 > 0.48;
for (let k = -3; k <= 3; k++) {
const c = multi ? C.xmPal[(k + 4) & 3] : [1, 0.9, 0.68], gable = Math.max(0, 1 - Math.abs(k) * 0.35) * 0.75;
P(px + sx * k * 0.48, H.y + 2.18 + gable, pz + sz * k * 0.48, 0.42, c[0], c[1], c[2], 0.86 * xm * lit);
}
}
}
}
if (xm > 0.05 && lit > 0.05 && LF.wins) { // Warm flickering window candles (skipping farmhouse)
let wn = 0;
for (let i = 0; i < LF.wins.length && wn < 130; i++) {
const w = LF.wins[i];
if ((w.x > 162 && w.z > 138) || hash2((w.x * 3) | 0, (w.z * 3) | 0) > 0.35 || !near(w.x, w.z, 2100)) continue;
wn++;
const flk = 0.82 + 0.18 * Math.sin(time * 8.5 + i * 3.1);
P(w.x + w.nx * 0.18, w.y - 0.12, w.z + w.nz * 0.18, 0.38, 1, 0.78 * flk, 0.38 * flk, 0.78 * xm * lit);
holidays.n = [boxN, glowN, hn, C.houses.length];
}
}
}
// ---------- animals of West Lafayette (designed by Gemini Neon): deer, Canada geese, cottontails, fox and grey squirrels, the farm's cattle and horses
// --- ANIMALS OF WEST LAFAYETTE — ROUND 2 (scaled, all-hour encounters, headlight eyeshine) ---
var _A = null, _anT = 0, _anB = 0, _anG = 0, _anSfx = [0, 0, 0, 0];
var _cW = [.96,.95,.92], _cBlk = [.09,.09,.10], _cGry = [.58,.49,.38], _cBuf = [.80,.74,.63];
var _cGsl = [.90,.82,.34], _cDk = [.14,.14,.14], _cVel = [.40,.32,.25], _cAnt = [.84,.78,.66];
var _cSp = [.94,.90,.80], _cF1 = [.72,.40,.18], _cF2 = [.85,.55,.26], _cS1 = [.52,.53,.55];
var _cS2 = [.67,.68,.70], _cTrk = [.64,.70,.79], _cHay = [.76,.66,.36], _cSno = [.92,.94,.97];
var _cMud = [.34,.26,.18], _cCow = [[.13,.13,.14],[.15,.14,.14],[.36,.17,.11]];
var _cHrs = [[.56,.28,.14],[.41,.20,.10],[.78,.77,.75]], _cBln = [[.66,.16,.14],[.15,.38,.22],[.14,.23,.46]];
var _cTmp = [0,0,0], _cRb = [0,0,0], _th = { d: 999, x: 0, z: 0, v: 0 };
var _rPool = []; for (var _ri = 0; _ri < 8; _ri++) _rPool.push({ x:0, z:0, r:1.4, type:'' });

function _bx(ox, oy, oz, c, s, hd, lx, ly, lz, sx, sy, sz, col, rx, rz) {
if (_anB >= 450) return;
_anB++;
M.box(ox + lx * c - lz * s, oy + ly, oz + lx * s + lz * c, sx, sy, sz, col, -hd, rx || 0, rz || 0);
}
function _say(i, name, vol, time, cd) {
if (time - _anSfx[i] > cd && vol > 0.04) { _anSfx[i] = time; sfx(name, cl(vol, 0, 0.72)); }
}
function _cell(x, z) { return kind[I(cl(x | 0, 0, 175), cl(z | 0, 0, 175))]; }
function _watY(x, z, k) {
if (k === 2 && typeof BOGY !== 'undefined') return BOGY;
if ((k === 1 || k === 3) && typeof WY !== 'undefined') return WY;
return gy(x, z);
}
function _okLand(x, z, y0) {
if (x < 3 || x > 173 || z < 3 || z > 173) return false;
var k = _cell(x, z);
return k !== 1 && k !== 2 && k !== 3 && Math.abs(gy(x, z) - y0) < 1.8;
}
function _threat(x, z) {
var bd = 999, bx = 0, bz = 0, bv = 0, dx, dz, d, w, i;
if (LF.rider) {
dx = LF.rider.x - x; dz = LF.rider.z - z; d = Math.hypot(dx, dz);
if (d < bd) { bd = d; bx = LF.rider.x; bz = LF.rider.z; bv = LF.rider.v || 0; }
}
if (LF.fp) {
dx = LF.fp[0] - x; dz = LF.fp[2] - z; d = Math.hypot(dx, dz);
if (d < bd) { bd = d; bx = LF.fp[0]; bz = LF.fp[2]; bv = Math.max(bv, 1); }
}
if (LF.walkers) for (i = 0; i < LF.walkers.length; i++) {
w = LF.walkers[i]; dx = w.x - x; dz = w.z - z; d = Math.hypot(dx, dz);
if (d < bd) { bd = d; bx = w.x; bz = w.z; bv = 0.8; }
}
_th.d = bd; _th.x = bx; _th.z = bz; _th.v = bv;
}
function _breath(x, y, z, hd, lx, ly, time, seed) {
if (!(E.m >= 8 || E.m === 0 || E.S > 0.15)) return;
if (E.m === 0 && E.p > 0.28 && E.S < 0.1) return;
var ph = fr(time * 0.38 + seed);
if (ph > 0.36) return;
var c = Math.cos(hd), s = Math.sin(hd), p = ph / 0.36;
Sm.pt(x + (lx + 0.18 * p) * c + E.wind * 0.15 * p, y + ly + 0.18 * p, z + (lx + 0.18 * p) * s,
0.15 + 0.12 * p, 0.94, 0.96, 1.0, (1 - p) * 0.24);
}
function _pushRoad(x, z, type) {
var n = LF.roadAnimals.length;
if (n >= _rPool.length) return;
var o = _rPool[n]; o.x = x; o.z = z; o.r = type === 'deer' ? 1.6 : 1.1; o.type = type;
LF.roadAnimals.push(o);
}

// --- 1. WHITE-TAILED DEER (0.57 shoulder, 1.01 long; pose: 0 graze, 1 walk, 2 alert, 3 flee, 4 rest, 5 cross) ---
function deer(x, y, z, hd, pose, ph, coat, ant, antC, sc, lod) {
var c = Math.cos(hd), s = Math.sin(hd), k = sc || 1;
var rest = pose === 4, flee = pose === 3, walk = pose === 1 || pose === 5;
var bnd = flee ? Math.abs(Math.sin(ph)) * 0.26 * k : 0;
var by = (rest ? 0.17 : 0.45) * k + bnd;
if (lod) {
_bx(x, y, z, c, s, hd, 0, by, 0, 0.64*k, 0.24*k, 0.22*k, coat);
_bx(x, y, z, c, s, hd, 0.34*k, by + 0.20*k, 0, 0.26*k, 0.28*k, 0.12*k, coat);
if (!rest) _bx(x, y, z, c, s, hd, 0, 0.19*k + bnd, 0, 0.48*k, 0.36*k, 0.17*k, coat);
if (flee) _bx(x, y, z, c, s, hd, -0.33*k, by + 0.13*k, 0, 0.07*k, 0.20*k, 0.09*k, _cW);
return;
}
_bx(x, y, z, c, s, hd, 0, by, 0, 0.64*k, 0.24*k, 0.22*k, coat);
if (k < 0.7) { // cream fawn spots proud of back & flanks
_bx(x, y, z, c, s, hd, -0.12*k, by + 0.116*k, 0, 0.065*k, 0.032*k, 0.238*k, _cSp);
_bx(x, y, z, c, s, hd, 0.10*k, by + 0.116*k, 0, 0.065*k, 0.032*k, 0.238*k, _cSp);
}
var nf = pose === 0 ? 2.02 + 0.12*Math.sin(ph*3) : (pose === 2 ? 0.05 : (flee ? 0.34 : 0.28));
var nl = 0.28*k, nx = 0.26*k, ny = by + 0.06*k;
var hx = nx + nl*Math.sin(nf), hy = ny + nl*Math.cos(nf);
_bx(x, y, z, c, s, hd, nx + 0.5*nl*Math.sin(nf), ny + 0.5*nl*Math.cos(nf), 0, 0.12*k, nl, 0.11*k, coat, 0, -nf);
_bx(x, y, z, c, s, hd, hx + 0.075*k, hy + 0.01*k, 0, 0.23*k, 0.11*k, 0.11*k, coat, 0, pose === 0 ? -0.5 : -0.1);
_bx(x, y, z, c, s, hd, hx - 0.01*k, hy + 0.10*k, -0.06*k, 0.04*k, 0.11*k, 0.032*k, coat, -0.45, -0.1);
_bx(x, y, z, c, s, hd, hx - 0.01*k, hy + 0.10*k, 0.06*k, 0.04*k, 0.11*k, 0.032*k, coat, 0.45, -0.1);
if (ant > 0.05) {
var al = 0.25 * ant * k;
_bx(x, y, z, c, s, hd, hx + 0.01*k, hy + 0.08*k + 0.45*al, -0.065*k, 0.032*k, al, 0.032*k, antC, -0.5, 0.25);
_bx(x, y, z, c, s, hd, hx + 0.01*k, hy + 0.08*k + 0.45*al, 0.065*k, 0.032*k, al, 0.032*k, antC, 0.5, 0.25);
}
_bx(x, y, z, c, s, hd, -0.33*k, by + (flee ? 0.12*k : -0.02*k), 0, 0.055*k, 0.18*k, 0.075*k,
flee ? _cW : coat, 0, flee ? 2.75 : -0.25);
if (!rest) {
var ll = 0.38*k, a1 = flee ? Math.sin(ph)*0.82 : (walk ? Math.sin(ph)*0.42 : 0), a2 = -a1, hyL = 0.38*k + bnd;
_bx(x, y, z, c, s, hd, 0.22*k + 0.5*ll*Math.sin(a1), hyL - 0.5*ll*Math.cos(a1), -0.07*k, 0.055*k, ll, 0.055*k, coat, 0, a1);
_bx(x, y, z, c, s, hd, 0.22*k + 0.5*ll*Math.sin(flee?a1:a2), hyL - 0.5*ll*Math.cos(flee?a1:a2), 0.07*k, 0.055*k, ll, 0.055*k, coat, 0, flee?a1:a2);
_bx(x, y, z, c, s, hd, -0.22*k + 0.5*ll*Math.sin(a2), hyL - 0.5*ll*Math.cos(a2), -0.07*k, 0.055*k, ll, 0.055*k, coat, 0, a2);
_bx(x, y, z, c, s, hd, -0.22*k + 0.5*ll*Math.sin(flee?a2:a1), hyL - 0.5*ll*Math.cos(flee?a2:a1), 0.07*k, 0.055*k, ll, 0.055*k, coat, 0, flee?a2:a1);
}
}

// --- 2. CANADA GOOSE (0.60 long, buoyant swimmer with buff flank; pose: 0 graze, 1 walk, 2 swim, 3 hiss, 4 fly, 5 skyLOD) ---
function goose(x, y, z, hd, pose, ph) {
var c = Math.cos(hd), s = Math.sin(hd), fly = pose >= 4, swim = pose === 2;
var by = swim ? 0.11 : (fly ? 0.22 : 0.24), roll = pose === 1 ? Math.sin(ph) * 0.11 : 0;
if (pose === 5) { // 4-box high-sky V-formation LOD
var fu = Math.sin(ph) * 0.65;
_bx(x, y, z, c, s, hd, 0, 0, 0, 0.42, 0.15, 0.18, _cGry);
_bx(x, y, z, c, s, hd, 0.30, 0.01, 0, 0.30, 0.075, 0.075, _cBlk);
_bx(x, y, z, c, s, hd, 0.03, 0.24*Math.sin(fu), 0.10 + 0.24*Math.cos(fu), 0.20, 0.032, 0.48, _cGry, -fu);
_bx(x, y, z, c, s, hd, 0.03, 0.24*Math.sin(fu), -0.10 - 0.24*Math.cos(fu), 0.20, 0.032, 0.48, _cGry, fu);
return;
}
_bx(x, y, z, c, s, hd, 0, by, 0, 0.42, 0.18, 0.23, _cGry, roll);
_bx(x, y, z, c, s, hd, 0.03, by - 0.03, 0, 0.34, 0.09, 0.245, _cBuf, roll); // pale chest/flank pops on water
_bx(x, y, z, c, s, hd, -0.22, by + 0.04, 0, 0.15, 0.11, 0.17, _cW, roll, -0.22); // crisp white stern
var nf = pose === 0 ? 2.12 + 0.15*Math.sin(ph*4) : (pose === 3 ? 1.45 : (fly ? 1.52 : (swim && E.night > 0.5 ? 0.55 : 0.18)));
var nl = 0.26, nx = 0.17, ny = by + 0.05, hx = nx + nl*Math.sin(nf), hy = ny + nl*Math.cos(nf);
_bx(x, y, z, c, s, hd, nx + 0.5*nl*Math.sin(nf), ny + 0.5*nl*Math.cos(nf), 0, 0.075, nl, 0.075, _cBlk, 0, -nf);
_bx(x, y, z, c, s, hd, hx + 0.045, hy, 0, 0.16, 0.085, 0.085, _cBlk);
_bx(x, y, z, c, s, hd, hx + 0.015, hy - 0.005, 0, 0.065, 0.075, 0.102, _cW); // white chinstrap
if (fly || pose === 3) {
var u = fly ? Math.sin(ph) * 0.68 : 0.35 + 0.22 * Math.sin(ph * 2);
_bx(x, y, z, c, s, hd, 0.03, by + 0.05 + 0.22*Math.sin(u), 0.11 + 0.22*Math.cos(u), 0.21, 0.032, 0.44, _cGry, -u);
_bx(x, y, z, c, s, hd, 0.03, by + 0.05 + 0.22*Math.sin(u), -0.11 - 0.22*Math.cos(u), 0.21, 0.032, 0.44, _cGry, u);
}
if (!swim && !fly) {
var lg = pose === 1 ? Math.sin(ph) * 0.45 : 0;
_bx(x, y, z, c, s, hd, 0.08*Math.sin(lg), 0.17 - 0.08*Math.cos(lg), -0.065, 0.036, 0.18, 0.036, _cDk, 0, lg);
_bx(x, y, z, c, s, hd, -0.08*Math.sin(lg), 0.17 - 0.08*Math.cos(lg), 0.065, 0.036, 0.18, 0.036, _cDk, 0, -lg);
}
}
function _gosling(x, y, z, hd, swim) {
var c = Math.cos(hd), s = Math.sin(hd), by = swim ? 0.06 : 0.075;
_bx(x, y, z, c, s, hd, 0, by, 0, 0.15, 0.10, 0.105, _cGsl);
_bx(x, y, z, c, s, hd, 0.08, by + 0.06, 0, 0.075, 0.075, 0.075, _cGsl);
_bx(x, y, z, c, s, hd, 0.125, by + 0.048, 0, 0.042, 0.032, 0.032, _cDk);
}

// --- 3. EASTERN COTTONTAIL RABBIT (0.28 long; pose: 0 nibble, 1 hop, 2 freeze, 3 bolt, 4 loaf) ---
function rabbit(x, y, z, hd, pose, ph, col) {
var c = Math.cos(hd), s = Math.sin(hd), hop = pose === 1 || pose === 3, loaf = pose === 4;
var arc = hop ? Math.abs(Math.sin(ph)) * (pose === 3 ? 0.19 : 0.11) : 0;
var pitch = hop ? Math.cos(ph) * 0.25 : 0, earZ = pose === 3 ? -0.95 : (loaf ? -0.65 : -0.15);
_bx(x, y, z, c, s, hd, 0, (loaf ? 0.08 : 0.11) + arc, 0, 0.22, 0.14, 0.14, col, 0, pitch);
_bx(x, y, z, c, s, hd, 0.12, (loaf ? 0.125 : 0.16) + arc - (pose === 0 ? 0.03*Math.abs(Math.sin(ph*4)) : 0), 0, 0.115, 0.10, 0.10, col);
_bx(x, y, z, c, s, hd, 0.095, (loaf ? 0.195 : 0.24) + arc, -0.032, 0.032, 0.12, 0.028, col, -0.16, earZ);
_bx(x, y, z, c, s, hd, 0.095, (loaf ? 0.195 : 0.24) + arc, 0.032, 0.032, 0.12, 0.028, col, 0.16, earZ);
_bx(x, y, z, c, s, hd, -0.13, (loaf ? 0.075 : 0.10) + arc, 0, 0.075, 0.075, 0.075, _cW);
if (!loaf) _bx(x, y, z, c, s, hd, -0.04 - (hop ? 0.05*Math.sin(ph) : 0), 0.025 + arc*0.6, 0, 0.11, 0.04, 0.13, col);
}

// --- 4. SQUIRREL (fox 0.29 long, grey 0.86x; climb: -1 down, 0 ground, +1 up) ---
function squirrel(x, y, z, hd, ph, fox, climb, dig) {
var c = Math.cos(hd), s = Math.sin(hd), k = fox ? 1.0 : 0.86;
var c1 = fox ? _cF1 : _cS1, c2 = fox ? _cF2 : _cS2;
var flk = Math.sin(ph * 3.5) * 0.28, bob = dig ? Math.abs(Math.sin(ph * 5)) * 0.04 : 0;
if (climb) {
var dir = climb > 0 ? 1 : -1;
_bx(x, y, z, c, s, hd, 0, 0, 0, 0.095*k, 0.18*k, 0.09*k, c1);
_bx(x, y, z, c, s, hd, 0.015*k, 0.115*k*dir, 0, 0.075*k, 0.09*k, 0.075*k, c1);
_bx(x, y, z, c, s, hd, -0.055*k, -0.11*k*dir, 0, 0.075*k, 0.15*k, 0.075*k, c2, 0, flk);
_bx(x, y, z, c, s, hd, -0.095*k, -0.18*k*dir, 0, 0.09*k, 0.11*k, 0.085*k, c2);
return;
}
_bx(x, y, z, c, s, hd, 0, 0.075*k - bob, 0, 0.18*k, 0.095*k, 0.09*k, c1, 0, dig ? -0.35 : 0);
_bx(x, y, z, c, s, hd, 0.105*k, 0.115*k - bob*1.4, 0, 0.09*k, 0.075*k, 0.075*k, c1);
_bx(x, y, z, c, s, hd, -0.10*k, 0.125*k, 0, 0.06*k, 0.13*k, 0.07*k, c1, 0, -0.35 + flk);
_bx(x, y, z, c, s, hd, -0.08*k, 0.21*k, 0, 0.13*k, 0.08*k, 0.09*k, c2, 0, 0.15 + flk);
_bx(x, y, z, c, s, hd, 0.015*k, 0.025*k, 0, 0.12*k, 0.04*k, 0.08*k, c1);
}

// --- 5. BEEF COW (0.755 shoulder, 1.31 long; pose: 0 graze, 1 walk, 2 rest/lying, 3 look) ---
function cow(x, y, z, hd, pose, ph, col, sc, lod) {
var c = Math.cos(hd), s = Math.sin(hd), k = sc || 1, lie = pose === 2, by = (lie ? 0.22 : 0.54) * k;
_bx(x, y, z, c, s, hd, 0, by, 0, 0.94*k, 0.43*k, 0.46*k, col);
var nf = pose === 0 ? 1.92 + 0.1*Math.sin(ph*2) : (pose === 3 ? 0.55 : 1.05);
var nl = 0.26*k, nx = 0.42*k, ny = by;
var hx = nx + nl*Math.sin(nf), hy = ny + nl*Math.cos(nf);
_bx(x, y, z, c, s, hd, nx + 0.5*nl*Math.sin(nf), ny + 0.5*nl*Math.cos(nf), 0, 0.24*k, nl, 0.26*k, col, 0, -nf);
_bx(x, y, z, c, s, hd, hx + 0.09*k, hy, 0, 0.30*k, 0.22*k, 0.23*k, col, 0, pose === 0 ? -0.4 : -0.15);
if (!lod) {
_bx(x, y, z, c, s, hd, hx + 0.02*k, hy + 0.065*k, -0.155*k, 0.055*k, 0.065*k, 0.13*k, col, 0.2);
_bx(x, y, z, c, s, hd, hx + 0.02*k, hy + 0.065*k, 0.155*k, 0.055*k, 0.065*k, 0.13*k, col, -0.2);
_bx(x, y, z, c, s, hd, -0.49*k, by - 0.06*k, 0, 0.045*k, 0.34*k, 0.045*k, col, Math.sin(ph*1.7)*0.28);
}
if (!lie) {
var ll = 0.36*k, a = pose === 1 ? Math.sin(ph) * 0.32 : 0;
if (lod) { _bx(x, y, z, c, s, hd, 0, 0.18*k, 0, 0.78*k, 0.35*k, 0.38*k, col); return; }
_bx(x, y, z, c, s, hd, 0.34*k + 0.5*ll*Math.sin(a), 0.36*k - 0.5*ll*Math.cos(a), -0.15*k, 0.11*k, ll, 0.11*k, col, 0, a);
_bx(x, y, z, c, s, hd, 0.34*k - 0.5*ll*Math.sin(a), 0.36*k - 0.5*ll*Math.cos(a), 0.15*k, 0.11*k, ll, 0.11*k, col, 0, -a);
_bx(x, y, z, c, s, hd, -0.34*k - 0.5*ll*Math.sin(a), 0.36*k - 0.5*ll*Math.cos(a), -0.15*k, 0.11*k, ll, 0.11*k, col, 0, -a);
_bx(x, y, z, c, s, hd, -0.34*k + 0.5*ll*Math.sin(a), 0.36*k - 0.5*ll*Math.cos(a), 0.15*k, 0.11*k, ll, 0.11*k, col, 0, a);
}
}

// --- 6. HORSE (0.95 withers, 1.42 long; pose: 0 graze, 1 walk, 2 trot, 3 rest) ---
function horse(x, y, z, hd, pose, ph, col, blank, sc, lod) {
var c = Math.cos(hd), s = Math.sin(hd), k = sc || 1, lm = k < 0.7 ? 1.15 : 1;
var trot = pose === 2, bob = trot ? Math.abs(Math.sin(ph)) * 0.07 * k : 0, by = 0.76 * k * lm + bob;
_bx(x, y, z, c, s, hd, 0, by, 0, 0.94*k, 0.38*k, 0.36*k, col);
if (blank) _bx(x, y, z, c, s, hd, -0.04*k, by + 0.02*k, 0, 0.72*k, 0.34*k, 0.39*k, blank);
var nf = pose === 0 ? 1.95 + 0.12*Math.sin(ph*2) : (pose === 3 ? 0.95 : (trot ? 0.42 : 0.58));
var nl = 0.44*k, nx = 0.38*k, ny = by + 0.09*k;
var hx = nx + nl*Math.sin(nf), hy = ny + nl*Math.cos(nf);
_bx(x, y, z, c, s, hd, nx + 0.5*nl*Math.sin(nf), ny + 0.5*nl*Math.cos(nf), 0, 0.20*k, nl, 0.17*k, col, 0, -nf);
_bx(x, y, z, c, s, hd, hx + 0.12*k, hy - 0.02*k, 0, 0.34*k, 0.15*k, 0.15*k, col, 0, -0.55);
if (!lod) {
_bx(x, y, z, c, s, hd, nx + 0.48*nl*Math.sin(nf) - 0.065*k, ny + 0.52*nl*Math.cos(nf), 0, 0.065*k, nl*0.92, 0.055*k, _cDk, 0, -nf);
_bx(x, y, z, c, s, hd, hx + 0.01*k, hy + 0.095*k, -0.055*k, 0.045*k, 0.11*k, 0.038*k, col, -0.2);
_bx(x, y, z, c, s, hd, hx + 0.01*k, hy + 0.095*k, 0.055*k, 0.045*k, 0.11*k, 0.038*k, col, 0.2);
_bx(x, y, z, c, s, hd, -0.50*k, by - 0.07*k, 0, 0.085*k, 0.46*k, 0.085*k, _cDk, Math.sin(ph)*0.18, trot ? -0.5 : -0.15);
}
var ll = 0.60*k*lm, a = trot ? Math.sin(ph)*0.70 : (pose === 1 ? Math.sin(ph)*0.36 : 0), hyL = 0.60*k*lm + bob;
if (lod) { _bx(x, y, z, c, s, hd, 0, hyL*0.5, 0, 0.78*k, ll, 0.28*k, col); return; }
_bx(x, y, z, c, s, hd, 0.35*k + 0.5*ll*Math.sin(a), hyL - 0.5*ll*Math.cos(a), -0.12*k, 0.08*k, ll, 0.08*k, col, 0, a);
_bx(x, y, z, c, s, hd, 0.35*k - 0.5*ll*Math.sin(a), hyL - 0.5*ll*Math.cos(a), 0.12*k, 0.08*k, ll, 0.08*k, col, 0, -a);
_bx(x, y, z, c, s, hd, -0.35*k - 0.5*ll*Math.sin(a), hyL - 0.5*ll*Math.cos(a), -0.12*k, 0.08*k, ll, 0.08*k, col, 0, -a);
_bx(x, y, z, c, s, hd, -0.35*k + 0.5*ll*Math.sin(a), hyL - 0.5*ll*Math.cos(a), 0.12*k, 0.08*k, ll, 0.08*k, col, 0, a);
}

// --- ONE-TIME SPAWN TABLE (tuned for open-margin & road-crossing encounters) ---
function _initAnimals() {
// Deer: [x, z, roadCrossAxis(0 none, 1 NS across Third St z89, 2 EW across Campus Rd x68.5)]
var dS = [[48,85,1],[65,38,2],[42,46,0],[54,24,0],[32,74,0],[24,96,0],[34,110,0],[96,34,0],[62,120,0],[40,56,0]];
// Geese: 3 bog swimmers, 3 bog east-shore/trail, 4 Wabash bridges, 4 campus ginkgo lawn & crosswalk
var gS = [[25,43,0],[30,45,0],[34,42,0],[39,46,0],[41,49,0],[37,51,0],[107,77,0],[112,74,0],[100,85,0],[114,83,0],[76,80,1],[71,79,1],[80,82,0],[74,77,0]];
// Rabbits: campus lawn/road edges, golf rough, track margin, farm lane
var rS = [[66,34],[54,22],[74,76],[82,84],[71,62],[76,48],[46,66],[36,75],[152,134],[155,148]];
// 14 squirrels (11 campus/town fox, 3 woodland grey) anchored to real LF.trees
var sQ = [[78,80,1],[75,83,1],[82,77,1],[71,70,1],[84,66,1],[76,48,1],[86,44,1],[66,76,1],[64,46,1],[73,92,1],[132,88,1],[24,96,0],[36,108,0],[96,42,0]];
var i, j, t, best, bd, d, dr = [], gs = [], rb = [], sq = [], cw = [], hr = [], trk = [];
for (i = 0; i < dS.length; i++)
dr.push({ x:dS[i][0], z:dS[i][1], hx:dS[i][0], hz:dS[i][1], hd:i*1.9, st:0, tm:4+i%5, ph:i, buck:i%3===0, fawn:i%3===1&&i<8, cr:dS[i][2], cd:12+i*4 });
for (i = 0; i < gS.length; i++)
gs.push({ x:gS[i][0], z:gS[i][1], hx:gS[i][0], hz:gS[i][1], hd:i*1.3, st:0, tm:3+i%4, ph:i, fy:0, bog:i<6, mom:i===0||i===10, cr:gS[i][2] });
for (i = 0; i < rS.length; i++)
rb.push({ x:rS[i][0], z:rS[i][1], hx:rS[i][0], hz:rS[i][1], hd:i*2.1, st:0, tm:3+i%3, ph:i, zig:1 });
for (i = 0; i < sQ.length; i++) {
best = LF.trees[0]; bd = 999;
for (j = 0; j < LF.trees.length; j++) {
t = LF.trees[j]; d = Math.hypot(t.x - sQ[i][0], t.z - sQ[i][1]);
if (d < bd) { bd = d; best = t; }
}
sq.push({ x:best.x+1.3, z:best.z+0.8, hd:i*1.7, st:0, tm:2+i%3, ph:i, fox:sQ[i][2], tr:best, cy:0, dir:1 });
}
for (i = 0; i < 6; i++)
cw.push({ x:160.2+(i%3)*3.6, z:149.2+((i/3)|0)*4.2, hd:i*1.1, st:0, tm:6+i*2, ph:i, ci:i===4?2:i%2, mom:i<2 });
for (i = 0; i < 3; i++)
hr.push({ x:161.2+i*3.8, z:126.2+(i%2)*2.4, hd:i*2.0, st:0, tm:5+i*2, ph:i, ci:i, mom:i===1 });
for (i = 0; i < 20; i++) trk.push({ x:0, z:0, y:0, a:0 });
_A = { dr:dr, gs:gs, rb:rb, sq:sq, cw:cw, hr:hr, trk:trk, ti:0 };
}

LF.anim = function () { return _A; };   // for tests
// --- MAIN PER-FRAME ENTRY POINT ---
function animals(time, target) {
if (!_A) { _initAnimals(); _anT = time; }
LF.roadAnimals = LF.roadAnimals || []; LF.roadAnimals.length = 0;
var dt = cl(time - _anT, 0, 0.1); _anT = time; _anB = 0; _anG = 0;
var fx = LF.fp ? LF.fp[0] : (LF.rider ? LF.rider.x : (target.x != null ? target.x : target[0]));
var fz = LF.fp ? LF.fp[2] : (LF.rider ? LF.rider.z : (target.z != null ? target.z : target[2]));
var m = E.m, T = E.T, hr = E.clock, dawnDusk = (hr < 9 || (hr > 16.5 && hr < 21.8));
var cold = m >= 8 || m === 11 || E.S > 0.15, storm = E.S > 0.35 || E.rain > 0.5;
var i, a, d, nx, nz, y, sp, k;

// Dynamic winter round hay bales + localized trampled snow/mud feeding rings
if (cold && Math.hypot(165 - fx, 140 - fz) < 95) {
var hb = [[163, 151.5], [166.5, 153.5], [166.5, 127.5]];
for (i = 0; i < 3; i++) {
y = gy(hb[i][0], hb[i][1]);
M.box(hb[i][0], y + 0.34, hb[i][1], 0.76, 0.68, 0.76, _cHay, 0.3, 0, 0);
M.box(hb[i][0], y + 0.34, hb[i][1], 0.76, 0.68, 0.76, _cHay, 1.08, 0, 0);
_anB += 2;
if (E.S > 0.25) {
M.box(hb[i][0], y + 0.70, hb[i][1], 0.66, 0.06, 0.66, _cSno, 0.3, 0, 0);
M.box(hb[i][0], y + 0.014, hb[i][1], 2.0, 0.025, 1.85, _cMud, 0.4 + i, 0, 0);
_anB += 2;
}
}
if (E.S > 0.25) { // trampled shelter doorway patches
M.box(162.1, gy(162.1, 125.1) + 0.014, 125.1, 2.6, 0.025, 1.2, _cMud, 0, 0, 0);
M.box(160.8, gy(160.8, 153.0) + 0.014, 153.0, 1.2, 0.025, 2.6, _cMud, 0, 0, 0);
_anB += 2;
}
}
if (E.S > 0.25) for (i = 0; i < _A.trk.length; i++) {
a = _A.trk[i]; if (a.a <= 0) continue;
a.a -= dt * 0.08;
if (Math.hypot(a.x - fx, a.z - fz) < 34 && _anB < 445) {
M.box(a.x, a.y + 0.012, a.z, 0.10, 0.015, 0.10, _cTrk, 0, 0, 0); _anB++;
}
}
// 1. WHITE-TAILED DEER
var sumC = sst(1.2, 2.5, T) * (1 - sst(6.2, 7.8, T));
_cTmp[0] = lerp(0.49, 0.64, sumC); _cTmp[1] = lerp(0.45, 0.39, sumC); _cTmp[2] = lerp(0.40, 0.22, sumC);
var antSz = T >= 2.0 && T < 10.5 ? cl((T - 1.5) / 3.5, 0.35, 1.0) : 0;
var antCol = T < 5.7 ? _cVel : _cAnt, fawnsOn = T >= 2.5 && T < 6.0, rut = T >= 7.7 && T < 9.0;
for (i = 0; i < _A.dr.length; i++) {
a = _A.dr[i]; d = Math.hypot(a.x - fx, a.z - fz); if (d > 88) continue;
_threat(a.x, a.z); a.tm -= dt; a.cd -= dt;
if (_th.d < 6.5 || (_th.v > 2 && _th.d < 11)) {
if (a.st !== 3 && _th.d < 14) _say(3, 'deerSnort', 1 - d / 32, time, 4.5);
a.st = 3; a.tm = 4.0; a.hd = Math.atan2(a.z - _th.z, a.x - _th.x);
} else if (_th.d < 13 && a.st !== 3) {
a.st = 2; a.tm = 1.5; a.hd = Math.atan2(_th.z - a.z, _th.x - a.x);
} else if (a.cr && a.cd <= 0 && a.st !== 5 && (dawnDusk || E.night > 0.35 || rut)) {
a.st = 5; a.tm = 4.6; a.cd = 26;
a.hd = a.cr === 1 ? (a.z < 89 ? 1.57 : -1.57) : (a.x < 68.5 ? 0 : Math.PI);
} else if (a.tm <= 0) {
if (a.st === 3 && _th.d < 18) a.tm = 1.2;
else if (!dawnDusk && E.night < 0.3 && !(rut && a.buck) && !cold && i >= 4 && hash2(i, (time * 0.05) | 0) < 0.55) {
a.st = 4; a.tm = 10;
} else {
a.st = (a.st === 1 || a.st === 5) ? 0 : 1; a.tm = 5 + hash2(i + 7, (time * 0.2) | 0) * 8;
a.hd = Math.atan2(a.hz - a.z, a.hx - a.x) + (hash2(i, (time * 0.3)|0) - 0.5) * 2.1;
}
}
sp = a.st === 3 ? 6.4 : (a.st === 5 ? 2.1 : (a.st === 1 ? (rut && a.buck ? 1.8 : 1.25) : 0));
if (sp > 0) {
nx = a.x + Math.cos(a.hd) * sp * dt; nz = a.z + Math.sin(a.hd) * sp * dt;
if (_okLand(nx, nz, gy(a.x, a.z))) { a.x = nx; a.z = nz; } else a.hd += 2.1;
a.ph += dt * (a.st === 3 ? 11 : (a.st === 5 ? 6.5 : 4.5));
if (E.S > 0.25 && d < 32 && fr(a.ph * 0.35) < 0.08) {
var tk = _A.trk[_A.ti++ % 20]; tk.x = a.x; tk.z = a.z; tk.y = gy(a.x, a.z); tk.a = 1;
}
}
if (a.st === 5 || _cell(a.x, a.z) === 5) _pushRoad(a.x, a.z, 'deer');
y = gy(a.x, a.z);
// Scooter headlight-only twin deer eyeshine
if (E.night > 0.30 && LF.rider && _anG < 140) {
var rdx = a.x - LF.rider.x, rdz = a.z - LF.rider.z, dR = Math.hypot(rdx, rdz);
if (dR > 3 && dR < 42 && (rdx * Math.cos(LF.rider.hd) + rdz * Math.sin(LF.rider.hd)) / dR > 0.84) {
if (dR < 26 && a.st !== 3) { a.st = 2; a.tm = 1.6; a.hd = Math.atan2(-rdz, -rdx); }
var scE = a.buck ? 1.08 : 1, eyH = y + (a.st === 4 ? 0.50 : 0.80) * scE;
var eA = 0.95 * E.night * sst(42, 10, dR), ux = -rdx / dR, uz = -rdz / dR;
var ex0 = a.x + Math.cos(a.hd)*0.36*scE + ux*0.18, ez0 = a.z + Math.sin(a.hd)*0.36*scE + uz*0.18;
G.pt(ex0 - uz*0.065, eyH, ez0 + ux*0.065, 0.22, 0.78, 1.0, 0.45, eA);
G.pt(ex0 + uz*0.065, eyH, ez0 - ux*0.065, 0.22, 0.78, 1.0, 0.45, eA);
_anG += 2;
}
}
var bAnt = a.buck && (T < 9.8 + (i % 3) * 0.4) ? antSz : 0;
deer(a.x, y, a.z, a.hd, a.st, a.ph, _cTmp, bAnt, antCol, a.buck ? 1.08 : 1, d > 56);
if (d < 34) _breath(a.x, y, a.z, a.hd, 0.44, 0.72, time, i * 0.31);
if (fawnsOn && a.fawn && d < 64) {
var fx0 = a.x - Math.cos(a.hd)*0.95, fz0 = a.z - Math.sin(a.hd)*0.95;
deer(fx0, gy(fx0, fz0), fz0, a.hd, a.st, a.ph + 1.1, _cTmp, 0, antCol, 0.58, d > 48);
}
}
// 2. CANADA GEESE (buoyant swimmers + campus crosswalk + migrating V-flock)
var gosOn = T >= 1.8 && T < 3.6, frozenBog = (m === 10 || m === 11) && E.S > 0.35;
for (i = 0; i < _A.gs.length; i++) {
a = _A.gs[i];
if (a.bog && frozenBog && a.x < 60) { a.x = 104 + (i % 3) * 3; a.z = 74 + i * 2; }
d = Math.hypot(a.x - fx, a.z - fz); if (d > 80) continue;
_threat(a.x, a.z); a.tm -= dt;
if (a.st === 4) {
a.ph += dt * 15; a.x += Math.cos(a.hd)*5.4*dt; a.z += Math.sin(a.hd)*5.4*dt;
a.fy = Math.sin(cl(a.tm / 6, 0, 1) * Math.PI) * 4.8;
if (a.tm <= 0) { a.st = 0; a.fy = 0; a.tm = 6; }
} else if (_th.d < 3.8 || (_th.v > 2 && _th.d < 6.5)) {
_say(0, 'gooseHonk', 1 - d / 36, time, 2.5);
if (i % 2 === 0 && E.night < 0.4) { a.st = 4; a.tm = 6.0; a.hd = Math.atan2(a.hz - a.z, a.hx - a.x) + 1.3; }
else { a.st = 1; a.tm = 2.6; a.hd = Math.atan2(a.z - _th.z, a.x - _th.x); }
} else if (_th.d < 8.5) {
if (a.st !== 3) _say(0, 'gooseHonk', 0.85 * (1 - d / 36), time, 2.5);
a.st = 3; a.tm = 1.2; a.hd = Math.atan2(_th.z - a.z, _th.x - a.x); a.ph += dt * 7;
} else if (a.tm <= 0) {
if (a.cr && E.dayl > 0.3 && hash2(i, (time * 0.08) | 0) < 0.45) {
a.st = 1; a.tm = 6.0; a.hd = a.x > 68.5 ? Math.PI : 0; // waddle across campus road
} else {
a.st = E.night > 0.5 ? 2 : (a.st === 1 ? 0 : 1);
a.tm = 4 + hash2(i + 3, (time * 0.25) | 0) * 6;
a.hd = Math.atan2(a.hz - a.z, a.hx - a.x) + (hash2(i, (time * 0.4) | 0) - 0.5) * 2.3;
}
}
if (a.st === 1) {
nx = a.x + Math.cos(a.hd)*0.85*dt; nz = a.z + Math.sin(a.hd)*0.85*dt;
if (nx > 4 && nx < 172 && nz > 4 && nz < 172 && Math.abs(gy(nx, nz) - gy(a.x, a.z)) < 1.2) { a.x = nx; a.z = nz; }
else a.hd += 2.2;
a.ph += dt * 6;
}
k = _cell(a.x, a.z);
if (k === 5 || k === 14) _pushRoad(a.x, a.z, 'goose');
var sw = (k === 1 || k === 2 || k === 3) && a.st < 4;
y = (sw ? _watY(a.x, a.z, k) : gy(a.x, a.z)) + a.fy;
goose(a.x, y, a.z, a.hd, a.st === 4 ? 4 : (sw ? 2 : a.st), a.ph);
if (sw && a.st === 1 && d < 46 && fr(time * 3 + i) < 0.14)
Sm.pt(a.x - Math.cos(a.hd)*0.32, y + 0.03, a.z - Math.sin(a.hd)*0.32, 0.26, 0.78, 0.86, 0.90, 0.22);
if (gosOn && a.mom && a.st < 4 && d < 48) for (var g = 1; g <= 4; g++) {
nx = a.x - Math.cos(a.hd)*g*0.46; nz = a.z - Math.sin(a.hd)*g*0.46;
var gk = _cell(nx, nz), gsw = gk === 1 || gk === 2 || gk === 3;
_gosling(nx, gsw ? _watY(nx, nz, gk) : gy(nx, nz), nz, a.hd, gsw);
}
}
if (m === 0 || m === 7 || m === 8) {
var vc = fr(time / 75), vhd = m === 0 ? -1.72 : 1.42;
var vx = 88 + Math.cos(vhd) * (vc * 220 - 110), vz = 88 + Math.sin(vhd) * (vc * 220 - 110);
var dv = Math.hypot(vx - fx, vz - fz);
if (dv < 145) {
if (dv < 105) _say(0, 'gooseHonk', 0.14 * (1 - dv / 110), time, 6.0);
for (i = 0; i < 10; i++) {
var arm = i === 0 ? 0 : (i % 2 ? 1 : -1), rk = ((i + 1) >> 1);
goose(vx - Math.cos(vhd)*rk*1.55 - Math.sin(vhd)*arm*rk*1.25, 37 + Math.sin(time + i)*0.4,
vz - Math.sin(vhd)*rk*1.55 + Math.cos(vhd)*arm*rk*1.25, vhd, 5, time * 13 + i * 0.7);
}
}
}
// 3. EASTERN COTTONTAIL RABBITS (active dawn/dusk/night; loaf at edges midday & flush on scooter)
_cRb[0] = lerp(0.50, 0.47, E.S); _cRb[1] = lerp(0.40, 0.44, E.S); _cRb[2] = lerp(0.30, 0.40, E.S);
var rbAct = dawnDusk || E.night > 0.35;
for (i = 0; i < _A.rb.length; i++) {
a = _A.rb[i]; d = Math.hypot(a.x - fx, a.z - fz); if (d > 48) continue;
_threat(a.x, a.z); a.tm -= dt;
if (_th.d < 5.0 || (_th.v > 1.8 && _th.d < 8.5)) {
if (a.st !== 3) { a.st = 3; a.tm = 3.0; a.hd = Math.atan2(a.z - _th.z, a.x - _th.x); }
if (fr(time * 2.2 + i) < dt * 2.2) { a.zig = -a.zig; a.hd += a.zig * 0.55; }
} else if (_th.d < 10 && a.st !== 3) { a.st = 2; a.tm = 1.2; }
else if (a.tm <= 0) {
if (!rbAct) { a.st = 4; a.tm = 8; } // visible loafing at lawn edge midday
else { a.st = a.st === 1 ? 0 : 1; a.tm = a.st ? 2.4 : 5.0;
a.hd = Math.atan2(a.hz - a.z, a.hx - a.x) + (hash2(i, (time*0.5)|0) - 0.5) * 2.4; }
}
sp = a.st === 3 ? 5.4 : (a.st === 1 ? 1.5 : 0);
if (sp > 0) {
nx = a.x + Math.cos(a.hd)*sp*dt; nz = a.z + Math.sin(a.hd)*sp*dt;
if (_okLand(nx, nz, gy(a.x, a.z))) { a.x = nx; a.z = nz; } else a.hd += 2.3;
a.ph += dt * (a.st === 3 ? 16 : 9);
}
rabbit(a.x, gy(a.x, a.z), a.z, a.hd, a.st, a.ph, _cRb);
}
// 4. SQUIRRELS (all-campus fox squirrels + woodland grey; wide-trunk offset)
if (E.dayl > 0.22 && E.rain < 0.65) for (i = 0; i < _A.sq.length; i++) {
a = _A.sq[i]; d = Math.hypot(a.x - fx, a.z - fz); if (d > 44) continue;
_threat(a.x, a.z); a.tm -= dt; a.ph += dt * 4;
var tr = a.tr, dTr = Math.hypot(tr.x - a.x, tr.z - a.z);
var tRad = 0.3 * Math.max(0.8, (tr.r || 2.2) / 2.2) + 0.05;
if (a.st === 2) {
a.cy += a.dir * 2.8 * dt;
if (a.cy >= tr.th) { a.cy = tr.th; if (_th.d > 8 && a.tm <= 0) a.dir = -1; }
else if (a.cy <= 0) { a.cy = 0; a.st = 0; a.tm = 3; }
squirrel(tr.x + Math.cos(a.hd)*tRad, tr.y + a.cy, tr.z + Math.sin(a.hd)*tRad, a.hd, a.ph, a.fox, a.dir, 0);
continue;
}
if (_th.d < 6.0) {
a.hd = Math.atan2(tr.z - a.z, tr.x - a.x); a.st = 1;
a.x += Math.cos(a.hd)*3.8*dt; a.z += Math.sin(a.hd)*3.8*dt;
if (dTr < tRad + 0.35) { a.st = 2; a.dir = 1; a.cy = 0.25; a.tm = 3.5; }
} else if (a.tm <= 0) {
var aut = m >= 6 && m <= 8;
a.st = aut && hash2(i, (time*0.4)|0) < 0.35 ? 3 : (a.st === 1 ? 0 : 1);
a.tm = a.st === 1 ? 2.2 : 3.2;
a.hd = dTr > 6.5 ? Math.atan2(tr.z - a.z, tr.x - a.x) : hash2(i+5, (time*0.7)|0) * 6.28;
} else if (a.st === 1) {
nx = a.x + Math.cos(a.hd)*2.5*dt; nz = a.z + Math.sin(a.hd)*2.5*dt;
if (_okLand(nx, nz, gy(a.x, a.z))) { a.x = nx; a.z = nz; }
}
squirrel(a.x, gy(a.x, a.z), a.z, a.hd, a.ph, a.fox, 0, a.st === 3);
}
// 5. BEEF CATTLE (south pasture x 158..171, z 147..157)
var hot = m >= 3 && m <= 5 && hr > 12 && hr < 16, calfOn = T >= 1.1 && T < 4.5;
for (i = 0; i < _A.cw.length; i++) {
a = _A.cw[i]; d = Math.hypot(a.x - fx, a.z - fz); if (d > 98) continue;
_threat(a.x, a.z); a.tm -= dt; a.ph += dt * 2.2;
if (d < 48 && ((hr > 5.5 && hr < 21.5 && hash2(i, (time * 0.08) | 0) < (dawnDusk ? 0.07 : 0.025)) || (LF.rider && _th.d < 24)))
_say(2, 'cowMoo', 1 - d / 48, time, 10);
if (_th.d < 12 && a.st !== 2) { a.st = 3; a.hd = Math.atan2(_th.z - a.z, _th.x - a.x); }
else if (storm) { a.st = 1; a.hd = Math.atan2(153 - a.z, 160.8 - a.x); }
else if (a.tm <= 0) {
a.st = (hot || E.night > 0.55) ? 2 : (a.st === 1 ? 0 : 1);
a.tm = 7 + hash2(i + 9, (time * 0.15) | 0) * 10;
a.hd = hash2(i, (time * 0.2) | 0) * 6.28;
}
if (a.st === 1 && !(storm && a.x < 162 && Math.abs(a.z - 153) < 2.2)) {
a.x = cl(a.x + Math.cos(a.hd)*0.45*dt, 159.5, 170.0);
a.z = cl(a.z + Math.sin(a.hd)*0.45*dt, 148.2, 156.0);
}
y = gy(a.x, a.z);
cow(a.x, y, a.z, a.hd, a.st, a.ph, _cCow[a.ci], 1, d > 62);
if (d < 34) _breath(a.x, y, a.z, a.hd, 0.72, a.st === 0 ? 0.24 : 0.52, time, i * 0.43);
if (calfOn && a.mom && d < 66)
cow(a.x - Math.cos(a.hd)*1.05, y, a.z - Math.sin(a.hd)*1.05, a.hd, a.st, a.ph + 1, _cCow[0], 0.52, d > 54);
}
// 6. HORSES (north paddock x 159..172, z 122..132)
var blOn = m >= 9 || E.S > 0.25, foalOn = T >= 1.1 && T < 5.5;
for (i = 0; i < _A.hr.length; i++) {
a = _A.hr[i]; d = Math.hypot(a.x - fx, a.z - fz); if (d > 98) continue;
_threat(a.x, a.z); a.tm -= dt;
if (_th.d < 20 && a.st !== 2 && !storm && E.night < 0.6) {
a.st = 2; a.tm = 4.2;
a.hd = _th.x < 161 ? (a.z > 127 ? -1.57 : 1.57) : (a.x > 165 ? Math.PI : 0); // trot along nearest fence
_say(1, i === 0 ? 'horseWhinny' : 'horseSnort', 1 - d / 44, time, 6);
} else if (_th.d < 16 && E.night >= 0.6) {
_say(1, 'horseSnort', 1 - d / 36, time, 7);
} else if (storm) { a.st = 1; a.hd = Math.atan2(124.2 - a.z, 162 - a.x); }
else if (a.tm <= 0) {
a.st = E.night > 0.55 ? 3 : (a.st === 1 ? 0 : 1);
a.tm = 6 + hash2(i + 4, (time * 0.2) | 0) * 8;
a.hd = hash2(i + 1, (time * 0.25) | 0) * 6.28;
}
sp = a.st === 2 ? 3.2 : (a.st === 1 ? 0.9 : 0);
if (sp > 0 && !(storm && a.x < 164.5 && a.z < 125.5)) {
nx = a.x + Math.cos(a.hd)*sp*dt; nz = a.z + Math.sin(a.hd)*sp*dt;
if (nx < 160.2 || nx > 170.8 || nz < 123.5 || nz > 131.0) a.hd += Math.PI * 0.85;
else { a.x = nx; a.z = nz; }
a.ph += dt * (a.st === 2 ? 9.5 : 3.8);
}
y = gy(a.x, a.z);
horse(a.x, y, a.z, a.hd, a.st, a.ph, _cHrs[a.ci], blOn ? _cBln[i] : null, 1, d > 62);
if (d < 34) _breath(a.x, y, a.z, a.hd, 0.80, a.st === 0 ? 0.28 : 1.05, time, i * 0.57);
if (foalOn && a.mom && d < 66)
horse(a.x - Math.cos(a.hd)*1.12, y, a.z - Math.sin(a.hd)*1.12, a.hd, a.st, a.ph + 1.2, _cHrs[1], null, 0.58, d > 54);
}
}

LF.life = function (time, target) {
  const m = E.m, p = E.p, T = E.T, night = E.night, dayl = E.dayl, lit = .3 + .7 * dayl;
  LF.bolt.visible = false; LF.flash = 0; LF.auroraU.uA.value = 0;
  WY = LF.riverY(E); BOGY = LF.bogY(E); NOW = time;
  // --- the month's own thing to do (acts.js), set off from the button and seen through the eyes of the one doing it. It draws first, so nothing of it is lost if the frame runs out of boxes
  if (LF.act && LF.act.m === E.m && LF.runAct) LF.runAct(); else { LF.dark = 0; LF.mushGrow = 1; LF.fp = null; LF.fpRoll = 0; LF.rider = null; }
  const onAct = !!(LF.act && !LF.act.ride);
  { const dtL = Math.min(2, Math.max(0, time - (LF.ltT === undefined ? time : LF.ltT))); LF.ltT = time; lightning(time, dtL, target); }   // storms: June's squall, July's evening shower, August's dawn rain   // a month's own activity has the stage to itself; a scooter ride leaves the world as it is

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
      const tx = (R[2] - R[0]) / len, tz = (R[3] - R[1]) / len, off = (R[4] || 1.15) * dir, x0 = lerp(R[0], R[2], u) - tz * off, z0 = lerp(R[1], R[3], u) + tx * off; let x = x0, z = z0;
      if (LF.rider) { const q = LF.rider, d = Math.hypot(x - q.x, z - q.z); if (d < 2.2) { const sd = (x - q.x) * -tz + (z - q.z) * tx >= 0 ? 1 : -1, pu = (2.2 - d) * .75; x -= tz * sd * pu; z += tx * sd * pu; } }   // a rider coming: they step aside
      else if (LF.fp && Math.hypot(x - LF.fp[0], z - LF.fp[2]) < 2.4) continue;   // nobody walks through you
      const y = gy(x, z) + Math.abs(Math.sin(time * (jog ? 11 : 7) + k)) * .05;
      const coat = E.S > .3 || m >= 9 ? COAT[k % COAT.length] : SHIRT[(k * 5) % 8]; person(x, z, coat, 1.15 * on, y, Math.atan2(tz * dir, tx * dir));
      if (k % 5 === 1) person(x - tz * .42 * dir + tx * .1, z + tx * .42 * dir, coat === SHIRT[(k * 5) % 8] ? SHIRT[(k * 3 + 2) % 8] : COAT[(k + 2) % COAT.length], 1.1 * on, y, Math.atan2(tz * dir, tx * dir));
      if (k % 8 === 3) M.box(x + tx * .75 * dir, y + .2, z + tz * .75 * dir, .5 * on, .3 * on, .24 * on, DOG[k % 3]);
      if (E.rain > .15) M.box(x, y + 1.5 * on, z, .9 * on, .07, .9 * on, COAT[(k * 3) % COAT.length]); } }
  // --- March to December: the shared scooters, three to a pad; the one you rode stands where you left it; and a few townspeople ride them along the streets
  if (m <= 9 && LF.rideMap && LF.scooter) { const R = LF.rideMap(), S = LF.scoot, riding = LF.act && LF.act.ride;
    R.corrals.forEach((q, k) => { if (Math.hypot(q.x - target.x, q.z - target.z) > 70) return; const sx = -Math.sin(q.hd), sz = Math.cos(q.hd); M.box(q.x, q.y + .015, q.z, .9, .03, 1.5, [.76, .76, .73], -q.hd); for (let s = S.taken === k ? 1 : 0; s < q.n; s++) { const p = R.slot(q, s); LF.scooter(p[0], q.y + .03, p[1], q.hd, -.16, .18); } });
    if (S.mine && !riding) LF.scooter(S.mine.x, S.mine.y, S.mine.z, S.mine.hd, -.16, .18);
    const ck = E.clock % 24; if (ck > 7 && ck < 21 && E.rain < .3 && E.S < .3) for (let k = 0; k < 4; k++) { const R2 = NPCR[[0, 7, 1, 8][k]], len = Math.hypot(R2[2] - R2[0], R2[3] - R2[1]), f = fr(time * 2.4 / len * .5 + k * .37) * 2, u = f < 1 ? f : 2 - f, dir = f < 1 ? 1 : -1, tx = (R2[2] - R2[0]) / len, tz = (R2[3] - R2[1]) / len, x = lerp(R2[0], R2[2], u) - tz * .45 * dir, z = lerp(R2[1], R2[3], u) + tx * .45 * dir, hd = Math.atan2(tz * dir, tx * dir), y = LF.roadY && Math.abs(z - 89) < 1.2 ? roadY(x) : gy(x, z);
      if (Math.hypot(x - target.x, z - target.z) > 80) continue; LF.scooter(x, y, z, hd, 0); person(x - Math.cos(hd) * .02, z - Math.sin(hd) * .02, SHIRT[(k * 3 + 1) % 8], 1.05, y + .13, hd, true); } }
  animals(time, target);
  plant(time, target);
  droneShow(time, target); holidays(time, target);
  // --- every month: traffic, lamps, the signal whose green is short
  const ncar = E.clock > 24 || E.clock < 6 ? 2 : 6;
  const dtl = Math.min(.1, Math.max(0, time - (LF.lifeT || time))); LF.lifeT = time; const lag = LF.carLag || (LF.carLag = new Float32Array(8)), yld = LF.carYld || (LF.carYld = new Float32Array(8)); LF.cars = [];
  for (let k = 0; k < ncar; k++) { const dir = k % 2 ? 1 : -1, z0 = 88.5 + (dir > 0 ? 1 : 0); let x = 46 + fr(time * .011 * dir + k / 6 + .13 * k - lag[k]) * 112;
    if (LF.roadAnimals) for (const an of LF.roadAnimals) { const d = (an.x - x) * dir; if (Math.abs(an.z - z0) < .9 && d > 0 && d < 2.6) { lag[k] += .011 * dir * dtl; x = 46 + fr(time * .011 * dir + k / 6 + .13 * k - lag[k]) * 112; break; } }   // a car stops for a deer or a goose crossing
    if (LF.rider && Math.abs(LF.rider.z - z0) < .8) { const d = (LF.rider.x - x) * dir; if (d > 0 && d < 2.4) { lag[k] += .011 * dir * dtl; x = 46 + fr(time * .011 * dir + k / 6 + .13 * k - lag[k]) * 112; if (LF.rider.v < .6 && time - (LF.honkAt || -9) > 6) { LF.honkAt = time; if (LF.sfx) LF.sfx('honk', .5); } } }   // a scooter in the lane: the car waits behind it, and in the end says so
    let wantY = 0; if (LF.rider && Math.abs(LF.rider.z - 89) < 1.6 && Math.abs(LF.rider.x - x) < 6) wantY = ((LF.rider.z - z0) * dir > .12 ? -.14 : .14) * dir;   // (Gemini round 2) a car near the scooter eases toward its kerb, or inward if the rider is already on the kerb side
    yld[k] += (wantY - yld[k]) * Math.min(1, dtl * 4); const z = z0 + yld[k];
    const y = roadY(x); LF.cars.push([x, z, dir]);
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
    const sc = pulse(p, .36, .56, .03); if (sc > 0 && !onAct) soccer(time, sc);
    const dv = pulse(p, .53, .65, .03); if (dv > 0) { const x0 = 12 + (p - .53) * 60, z0 = 68; for (let k = 0; k < 16; k++) { const a = time * 3.2 + k * .9, r = .5 + k * .32; Sm.pt(x0 + Math.cos(a) * r, gy(x0, z0) + k * 2.6, z0 + Math.sin(a) * r, 2.6 + k * .45, .74, .66, .5, .36 * dv); } }
    const ev = pulse(p, .64, .84, .03); if (ev > 0) LF.chim.forEach((c, k) => { if (k % 2 === 0) person(c[0] + 1.3 + Math.sin(time * .35 + k) * .7, c[2] + 3.3, SHIRT[k % 8], .85 * ev); });
  } else if (m === 2) {     // 五月
    const wk = pulse(p, .2, .76, .04); if (wk > 0) for (let k = 0; k < 9; k++) { const bike = k % 3 === 0, q = trailL(.21 + fr(time * (bike ? .012 : .004) * (k % 2 ? 1 : -1) + k / 9) * .28); person(q[0], q[1], SHIRT[k % 8], .85 * wk); if (bike) M.box(q[0], gy(q[0], q[1]) + .2, q[1], .8 * wk, .3 * wk, .08 * wk, [.15, .15, .17], q[2]); }
    const gr = pulse(p, .57, .67, .02); if (gr > 0) { const y = gy(78, 80); crowd(78.5, 81.5, 34, 3.6, 91, time, y); for (let k = 0; k < 34; k++) { const t = fr(time * .55 + hash2(k, 93)), a = hash2(k, 94) * TAU; M.box(78.5 + Math.cos(a) * 3 * hash2(k, 95), y + 1.1 + 5.2 * 4 * t * (1 - t), 81.5 + Math.sin(a) * 2, .36 * gr, .06 * gr, .36 * gr, [.08, .08, .1], time * 4 + k, t * 6); } }
  } else if (m === 3) {     // 六月
    // (June's lightning is drawn by lightning() below, with July's and August's)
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
    const fw = pulse(p, .838, .885, .01);   // 四日之夕，焰火竞奔，星雨四散
    if (fw > 0) for (let s = 0; s < 3; s++) { const per = 1.5, n = Math.floor(time / per + s * .37), t = fr(time / per + s * .37), x0 = 108 + hash2(n, 11 + s) * 8, z0 = 95 + hash2(n, 12 + s) * 8, top = 34 + hash2(n, 13 + s) * 16, hue = hash2(n, 14 + s) * TAU, cr_ = .6 + .4 * Math.sin(hue), cg = .6 + .4 * Math.sin(hue + 2.1), cb = .6 + .4 * Math.sin(hue + 4.2);
      if (t < .28) G.pt(x0, lerp(6, top, Math.sqrt(t / .28)), z0, 1.2, 1, .8, .5, fw);
      else { const ta = (t - .28) / .72, rad = 11 * (1 - Math.exp(-4 * ta)), fade = (1 - ta) * (1 - ta) * fw; for (let k = 0; k < 44; k++) { const u = hash2(k, 15) * 2 - 1, a = hash2(k, 16) * TAU, rr = Math.sqrt(1 - u * u); G.pt(x0 + rr * Math.cos(a) * rad, top + u * rad - ta * ta * 5, z0 + rr * Math.sin(a) * rad, 1.9, cr_, cg, cb, fade); } if (ta < .12) LF.flash = Math.max(LF.flash, .12 * (1 - ta / .12)); } }
  } else if (m === 5) {     // 八月
    const cars = 1 - sst(.14, .2, p); if (cars > 0) for (let k = 0; k < 8; k++) { const x = 47.6, z = 90.6 + k * 1.7, y = gy(x, z); M.box(x, y + .32, z, .62 * cars, .45, 1.3 * cars, SHIRT[(k * 5) % 8]); M.box(x, y + .66, z, .56 * cars, .28, .7 * cars, [.2, .24, .3]); }
    const hu = pulse(p, .1, .5, .04); if (hu > 0) for (let k = 0; k < 9; k++) person(20 + hash2(k, 21) * 24 + Math.sin(time * .2 + k) * .8, 88 + hash2(k, 22) * 22, SHIRT[k % 8], .85 * hu);
    const st = pulse(p, .48, .68, .03); if (st > 0) { const y = gy(78, 80); for (let k = 0; k < 26; k++) { const x = 74.6 + hash2(k, 23) * 8.6, z = 75.6 + hash2(k, 24) * 8.6; if (Math.hypot(x - 78.5, z - 79.5) < 1.2) continue; M.box(x, y + .06, z, 1.1 * st, .06, .6 * st, SHIRT[(k + 2) % 8], hash2(k, 25) * 3); M.box(x, y + .17, z, .8 * st, .16, .28 * st, [.8, .58, .42], hash2(k, 25) * 3); } }
    if (night > .2) for (const j of LF.jacks) { const up = LF.mushUp(T, j[3]); if (up > 0) G.pt(j[0], j[1], j[2], LF.fp ? cl(Math.hypot(j[0] - LF.fp[0], j[2] - LF.fp[2]) * .1, .2, 1.5) : 1.5, .25, 1, .45, night * up * (.7 + .3 * Math.sin(time * .8 + j[0]))); }
  } else if (m === 6) {     // 九月
    const gf = 1 - sst(.2, .26, p); if (gf > 0 && LF.greens.length) { const f = p / .24 * (LF.greens.length - 1), k = Math.min(LF.greens.length - 2, Math.floor(f)), a = LF.greens[k], b = LF.greens[k + 1], t = sst(.15, .85, f - k); person(lerp(a[0], b[0], t), lerp(a[1], b[1], t), SHIRT[6], .9 * gf); }
    const tn = pulse(p, .28, .62, .03); if (tn > 0) { const y = spots.tennis[1], bz = 44 + Math.sin(time * 2.2) * 2.3, bx = 65.5 + Math.sin(time * 1.37) * .9; person(bx + (bz > 44 ? 0 : .3), 46.4, SHIRT[1], .85 * tn, y); person(bx - (bz < 44 ? 0 : .3), 41.6, SHIRT[0], .85 * tn, y); M.box(bx, y + .5 + Math.abs(Math.cos(time * 2.2)) * .7, bz, .14, .14, .14, [.85, 1, .3]); }
    const bf = pulse(p, .24, .74, .05); if (bf > 0) for (let k = 0; k < 110; k++) { const x = 16 + hash2(k, 26) * 150, z = fr(hash2(k, 27) + time * .006) * N; if (Math.abs(x - target.x) > 70 || Math.abs(z - target.z) > 70) continue; const y = gy(x, z) + 1.5 + hash2(k, 28) * 7 + Math.sin(time * .9 + k) * .6, fl = Math.abs(Math.sin(time * 9 + k * 1.7)); M.box(x + Math.sin(time * .6 + k) * 1.2, y, z, (.14 + .34 * fl) * bf, .05, .3 * bf, [.96, .47, .08], hash2(k, 29) * 3); }
  } else if (m === 7) {     // 十月
    const mk = pulse(p, .2, .64, .04); if (mk > 0 && spots.fort) { const f = spots.fort; for (let k = 0; k < 6; k++) { const x = 30.5 + (k % 3) * 2.6, z = 125.5 + Math.floor(k / 3) * 4.6, y = gy(x, z); M.box(x, y + .5 * mk, z, 1.5 * mk, 1 * mk, 1.5 * mk, [.9, .87, .78]); M.box(x, y + 1.15 * mk, z, .9 * mk, .4 * mk, 1.7 * mk, [.84, .8, .7]); }
      if (!onAct) for (let k = 0; k < 3; k++) { const x = 39.5 + k * 1.6, z = 130.2 - k * .9, y = gy(x, z); G.pt(x, y + .3, z, 1.6, 1, .5, .12, mk * (.7 + .3 * Math.sin(time * 7 + k))); for (let q = 0; q < 4; q++) { const a = fr(time * .16 + k * .3 + q / 4), g = .35 + .5 * dayl; Sm.pt(x + a * 2.5, y + .5 + a * 7, z + a, .8 + a * 2.4, g, g, g, (1 - a) * .4 * mk); } }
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
    if (E.S > .25 || onAct) chute(1);   // the run stands as long as the snow does
    const sl = pulse(p, .355, .53, .02); if (sl > 0 && !onAct) for (let k = 0; k < 8; k++) { const t = fr(time * .12 + k * .29), dn = t < .3, zz = CH.z + (dn ? -2.3 + (k % 4) * 1.5 : (k % 2 ? 3.9 : -3.9)), u = dn ? t / .3 : 1 - (t - .3) / .7, x = dn ? lerp(8, 32, u * u * .5 + u * .5) : lerp(8, 26, u), y = dn ? LF.chuteY(x) : Math.max(gy(x, zz), LF.chuteY(x) - .2);
      if (dn) M.box(x, y + .1, zz, .8 * sl, .14, .42 * sl, SHIRT[k % 8]); person(x, zz, SHIRT[(k + 3) % 8], .7 * sl, y + (dn ? .15 : 0), dn ? undefined : Math.PI); }
    const sap = sst(.84, .88, p); if (sap > 0) for (const t of maples) M.box(t.x + .34, t.y + 1, t.z, .24 * sap, .28 * sap, .24 * sap, [.7, .72, .75]);
  }
  // fireflies of June and July evenings: 一明一灭
  const ff = (m === 3 ? sst(.72, .8, p) : m === 4 ? sst(.875, .91, p) : 0) * night;
  if (ff > 0) for (const f of fireflies) { if (Math.abs(f[0] - target.x) > 78 || Math.abs(f[2] - target.z) > 78) continue; const b = Math.max(0, Math.sin(time * (1.3 + f[3] * 1.4) + f[3] * 90)); G.pt(f[0] + Math.sin(time * .4 + f[3] * 30) * 1.2, f[1] + .5 + f[3] * 2.2 + Math.sin(time * .6 + f[3] * 9) * .4, f[2] + Math.cos(time * .33 + f[3] * 50) * 1.2, LF.fp ? cl(Math.hypot(f[0] - LF.fp[0], f[2] - LF.fp[2]) * .05, .1, 1.25) : 1.25, .8, 1, .32, b * b * b * ff); }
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
    if (P.sprite) { const dist = camera.position.distanceTo(P.pos), s = cl(dist * .085, 3.2, 16) * (.6 + .4 * on); P.sprite.visible = !LF.fp; { const me = camera.matrixWorld.elements; P.pos.set(q[0] + me[0] * s * .55, q[1] + 3 + s * .45, q[2] + me[2] * s * .55); } P.sprite.position.copy(P.pos);   // the portrait sits up and to one side of its subject, not on top of it
      P.sprite.scale.set(s, s, 1); P.sprite.material.opacity = Math.min(1, on * 1.5); P.r = s / 2; }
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
