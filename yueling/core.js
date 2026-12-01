'use strict';
/* core.js: the land of the fu, as data. No rendering here: heights, ground kinds, river, roads, buildings, trees. */
(function () {
const LF = window.LF = {};
const N = LF.N = 176, imul = Math.imul;

// ---------- small maths
function hash2(i, j) { let n = imul(i | 0, 374761393) + imul(j | 0, 668265263) | 0; n = imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; }
function vnoise(x, y) { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), a = hash2(xi, yi), b = hash2(xi + 1, yi), c = hash2(xi, yi + 1), d = hash2(xi + 1, yi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
function fbm(x, y) { return vnoise(x, y) * .5 + vnoise(x * 2.03 + 7.1, y * 2.03 + 3.3) * .3 + vnoise(x * 4.1 + 1.7, y * 4.1 + 9.2) * .2; }
const cl = (x, a, b) => x < a ? a : x > b ? b : x;
const sst = (a, b, x) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const lerp = (a, b, t) => a + (b - a) * t;
const C = h => [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255];
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const pulse = (p, a, b, r) => sst(a, a + r, p) * (1 - sst(b - r, b, p));
// cyclic keyframes over the 12 months; values are numbers or [r,g,b]
function kf(keys, T) {
  const n = keys.length; let k = 0; while (k < n && keys[k][0] <= T) k++;
  const a = keys[(k - 1 + n) % n], b = keys[k % n]; let ta = a[0], tb = b[0];
  if (k === 0) ta -= 12; if (k === n) tb += 12;
  const f = tb === ta ? 0 : (T - ta) / (tb - ta);
  return typeof a[1] === 'number' ? lerp(a[1], b[1], f) : mix(a[1], b[1], f);
}
let seed = 20261130; const rand = () => { seed = imul(seed, 1664525) + 1013904223 | 0; return (seed >>> 0) / 4294967296; };
Object.assign(LF, { hash2, vnoise, fbm, cl, sst, lerp, C, mix, pulse, kf, rand });

// ---------- quad / box builder (cell coordinates are world coordinates)
function Geo() { this.p = []; this.n = []; this.c = []; this.ix = []; }
Geo.prototype.quad = function (a, b, c, d, nx, ny, nz, col) {
  const s = this.p.length / 3;
  this.p.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2], d[0], d[1], d[2]);
  for (let k = 0; k < 4; k++) { this.n.push(nx, ny, nz); this.c.push(col[0], col[1], col[2]); }
  this.ix.push(s, s + 1, s + 2, s, s + 2, s + 3); return s;
};
Geo.prototype.box = function (x0, y0, z0, x1, y1, z1, col, roofs) {
  if (this.rec) this.rec.push(Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1), Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1));   // the solid things the scooter has to go round
  const s = this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], 0, 1, 0, col);
  if (roofs) roofs.push({ s: s, c: col });
  this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], 1, 0, 0, col);
  this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], -1, 0, 0, col);
  this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], 0, 0, 1, col);
  this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], 0, 0, -1, col);
};
LF.Geo = Geo;

// ---------- the ground
const K = LF.K = { GRASS: 0, WATER: 1, BOG: 2, CREEK: 3, SAND: 4, ROAD: 5, WHEAT: 6, CORN: 7, WOODS: 8, TURF: 9, TRACK: 10, COURT: 11, PAVE: 12, REED: 13, TRAIL: 14, GREEN: 15, ROCK: 16 };
const F = LF.F = { FLOOD: 1, SLOPE: 2, TOWN: 4, LAWN: 8, RES: 16, GOLF: 32, NOTREE: 64, RIGHT: 128 };
const h = new Int16Array(N * N), kind = new Uint8Array(N * N), rnd = new Float32Array(N * N), flag = new Uint8Array(N * N),
  edge = new Float32Array(N * N), ru = new Float32Array(N * N), fld = new Uint8Array(N * N);
const I = (i, j) => j * N + i, inb = (i, j) => i >= 0 && j >= 0 && i < N && j < N;

function cr(P, per) {
  const out = [];
  for (let k = 0; k < P.length - 1; k++) {
    const p0 = P[Math.max(0, k - 1)], p1 = P[k], p2 = P[k + 1], p3 = P[Math.min(P.length - 1, k + 2)];
    for (let s = 0; s < per; s++) {
      const t = s / per, t2 = t * t, t3 = t2 * t, o = [0, 0];
      for (let a = 0; a < 2; a++) o[a] = .5 * (2 * p1[a] + (-p0[a] + p2[a]) * t + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t2 + (-p0[a] + 3 * p1[a] - 3 * p2[a] + p3[a]) * t3);
      out.push(o);
    }
  }
  out.push(P[P.length - 1].slice()); return out;
}
// the Wabash: in from the north-east, between the two towns, then west
const RIV = cr([[170, -8], [148, 28], [122, 60], [105, 90], [92, 116], [66, 134], [30, 139], [-8, 148]], 40);
const CRK = cr([[184, 56], [168, 46], [157, 52], [147, 42], [141, 37]], 20);   // Wildcat Creek
function nearest(P, x, z) { let bd = 1e9, bk = 0; for (let k = 0; k < P.length; k++) { const dx = x - P[k][0], dz = z - P[k][1], d = dx * dx + dz * dz; if (d < bd) { bd = d; bk = k; } } return [Math.sqrt(bd), bk]; }
function segDist(x, z, ax, az, bx, bz) { const vx = bx - ax, vz = bz - az, t = cl(((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz), 0, 1), dx = x - ax - vx * t, dz = z - az - vz * t; return [Math.sqrt(dx * dx + dz * dz), t]; }
const hwAt = u => 4.6 + .9 * Math.sin(u * 11);
const floodW = u => u < .22 ? 7 : u < .30 ? lerp(7, 2.5, (u - .22) / .08) : u < .60 ? 2.5 : u < .74 ? lerp(2.5, 13, (u - .60) / .14) : 13;
const bluffW = u => u < .22 ? 13 : u < .30 ? lerp(13, 6, (u - .22) / .08) : u < .62 ? 6 : u < .76 ? lerp(6, 9, (u - .62) / .14) : 9;
const WY = LF.WY = 2.72, BOGY = LF.BOGY = 21.72;
// the water's year: high with the thaw, up again after the June storm, lowest in the dry early autumn, low under ice
const RIVL = [2.95, 2.85, 2.7, 2.6, 2.6, 2.35, 2.2, 2.2, 2.3, 2.4, 2.4, 2.5, 2.95], BOGL = [21.95, 21.9, 21.8, 21.75, 21.65, 21.55, 21.45, 21.45, 21.5, 21.55, 21.55, 21.55, 21.95];
const lvl = (L, E) => { const m = E.m, p = E.p, t = sst(.8, 1, p); let v = lerp(L[m], L[m + 1], t); if (m === 3) v += .3 * sst(.5, .62, p) * (1 - t) * (L === RIVL ? 1 : .5); if (m === 4) v = lerp(L === RIVL ? 2.9 : 21.9, v, sst(0, .12, p)) - (L === RIVL ? .15 : .1) * sst(.2, .8, p) * (1 - t); if (m === 5) v += .1 * sst(.1, .2, p) * (1 - t); return v; };
LF.riverY = E => lvl(RIVL, E); LF.bogY = E => lvl(BOGL, E);

for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
  const c = I(i, j), x = i + .5, z = j + .5, nr = nearest(RIV, x, z), d = nr[0], k = nr[1], u = k / (RIV.length - 1);
  const a = RIV[Math.max(0, k - 1)], b = RIV[Math.min(RIV.length - 1, k + 1)], tx = b[0] - a[0], tz = b[1] - a[1];
  const right = (tx * (z - RIV[k][1]) - tz * (x - RIV[k][0])) > 0, e = d - hwAt(u);
  edge[c] = e; ru[c] = u; rnd[c] = hash2(i, j); if (right) flag[c] |= F.RIGHT;
  let hh, kd = K.GRASS;
  if (e < 0) { hh = 1; kd = K.WATER; }
  else if (!right) {            // east and south: the low plain
    hh = 4 + Math.floor(fbm(i * .045 + 11, j * .045) * 2.6); if (e < 12) flag[c] |= F.FLOOD;
    if (e < 1.6) { hh = 3; kd = K.SAND; }
  } else {                      // west and north: flood strip, bluff, plateau
    const fp = floodW(u), bw = bluffW(u), PH = 21.5 + fbm(i * .03 + 5, j * .03 + 2) * 5, low = 4 + (vnoise(i * .2, j * .2) > .6 ? 1 : 0);
    const t = sst(fp, fp + bw, e + (fbm(i * .09, j * .09) - .5) * 2.2);
    hh = Math.round(lerp(low, PH, t));
    if (t > 0 && t < 1) flag[c] |= F.SLOPE; if (t === 0) flag[c] |= F.FLOOD;
    if (e < 1.6) { hh = 3; kd = K.SAND; }
    // Happy Hollow: a wooded ravine cut into the bluff
    const rv = segDist(x, z, 118, 64, 98, 42);
    if (rv[0] < 7) { const fl = lerp(5, PH, sst(0, 1, rv[1])) + rv[0] * 1.5; if (fl < hh) { hh = Math.round(fl); flag[c] |= F.SLOPE; } }
    // Celery Bog and the sledding hill west of it
    const q = ((x - 28) / 14) ** 2 + ((z - 44) / 10) ** 2;
    if (q < .55) { hh = 21; kd = K.BOG; }
    else if (q < 1) { hh = 22; kd = K.REED; flag[c] |= F.NOTREE; }
    else if (q < 2.4) hh = Math.round(lerp(22, hh, sst(1, 2.4, q)));
    const hd = Math.hypot(x - 8, z - 44); if (hd < 12 && kd === K.GRASS) hh += Math.round(6 * (1 - (hd / 12) ** 2));
  }
  h[c] = Math.max(1, hh); kind[c] = kd;
}
// the creek, on the east plain only
for (let j = 20; j < 70; j++) for (let i = 134; i < N; i++) {
  const c = I(i, j); if (flag[c] & F.RIGHT || kind[c] === K.WATER) continue;
  const dC = nearest(CRK, i + .5, j + .5)[0];
  if (dC < 1.5) { kind[c] = K.CREEK; h[c] = 1; } else if (dC < 2.7) { kind[c] = K.SAND; h[c] = 3; } else if (dC < 9) flag[c] |= F.FLOOD;
}

// ---------- the main road, the cut down the bluff (河西之坂) and the bridge
const RJ = 88, DECK = 7; let wmin = N, wmax = 0;
for (let i = 0; i < N; i++) if (kind[I(i, RJ)] === K.WATER || kind[I(i, RJ + 1)] === K.WATER) { wmin = Math.min(wmin, i); wmax = Math.max(wmax, i); }
const bw0 = wmin - 3, bw1 = wmax + 3, hr = new Float32Array(N);
for (let i = 0; i < N; i++) hr[i] = Math.max(h[I(i, RJ)], h[I(i, RJ + 1)]);
// the bridge springs from the top of the bluff, comes down slowly across the valley to stand well above the river, and from the east bank the road goes down a ramp to the plain
let iTop = bw0; while (iTop > 46 && hr[iTop] < 21) iTop--; while (iTop > 46 && hr[iTop] < hr[iTop - 1]) iTop--;   // from the last level cell of the plateau, so the road does not dip before the bridge
const yTop = hr[iTop], DE = 10, deckY = x => lerp(yTop, DE, cl((x - iTop - 1) / (bw1 - iTop - 1), 0, 1));
{ let r = DE, done = false; for (let i = bw1; i < 160; i++) { const o = hr[i]; if (!done) { if (r <= o) done = true; else { hr[i] = r; r -= ((i - bw1) % 2 === 1 ? 1 : 0); } } } }
for (let i = 44; i < 160; i++) {
  if (i > iTop && i < bw1) continue;
  for (let jj = RJ; jj <= RJ + 1; jj++) { const c = I(i, jj); h[c] = hr[i]; kind[c] = K.ROAD; flag[c] |= F.NOTREE; }
  for (const jj of [RJ - 1, RJ + 2]) { const c = I(i, jj); if (h[c] < hr[i] - 1) h[c] = hr[i] - 1; flag[c] |= F.NOTREE; }
}
LF.bridge = { i0: iTop + 1, i1: bw1, y: deckY((bw0 + bw1) / 2), j: RJ, yAt: deckY, r0: bw0, r1: bw1 };
LF.roadY = x => { const i = cl(Math.floor(x), 0, N - 1); return (x > iTop + 1 && x < bw1) ? deckY(x) : hr[i]; };
function street(i0, j0, i1, j1, res) {
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const c = I(i, j); if (kind[c] === K.GRASS) { kind[c] = K.ROAD; flag[c] |= F.NOTREE | (res ? F.RES : 0); } }
}
street(68, 28, 69, 112); street(70, 42, 100, 42, 1); street(70, 52, 96, 52, 1);          // West Lafayette
street(130, 60, 131, 118); street(144, 62, 144, 116, 1); street(118, 74, 156, 74, 1); street(118, 102, 156, 102, 1); // Lafayette

// ---------- zones
function rect(i0, j0, i1, j1, fn) { for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (inb(i, j)) fn(I(i, j), i, j); }
rect(114, 60, 158, 118, c => { if (!(flag[c] & F.RIGHT)) flag[c] |= F.TOWN; });
rect(52, 58, 100, 108, c => { if (flag[c] & F.RIGHT) flag[c] |= F.TOWN; });
rect(70, 26, 102, 58, c => { if (flag[c] & F.RIGHT) flag[c] |= F.TOWN; });
const spots = LF.spots = {};
// the track (河西步场) with the football pitch inside it
rect(33, 62, 53, 78, (c, i, j) => {
  const d = segDist(i + .5, j + .5, 37.5, 70, 48.5, 70)[0]; if (kind[c] !== K.GRASS) return;
  if (d < 6.6) flag[c] |= F.NOTREE; if (d < 3.3) kind[c] = K.TURF; else if (d < 5.3) kind[c] = K.TRACK;
});
rect(33, 62, 53, 78, c => { if (kind[c] === K.TURF || kind[c] === K.TRACK) h[c] = 24; });
spots.track = t => { const L = 11, R = 4.3, per = 2 * L + 2 * Math.PI * R; let s = ((t % 1) + 1) % 1 * per;
  if (s < L) return [37.5 + s, 70 + R]; s -= L; if (s < Math.PI * R) { const a = s / R; return [48.5 + Math.sin(a) * R, 70 + Math.cos(a) * R]; }
  s -= Math.PI * R; if (s < L) return [48.5 - s, 70 - R]; s -= L; const a = s / R; return [37.5 - Math.sin(a) * R, 70 - Math.cos(a) * R]; };
// tennis courts beside the golf course
rect(59, 40, 67, 47, c => { if (kind[c] === K.GRASS) { kind[c] = K.TURF; flag[c] |= F.NOTREE; } });
rect(60, 41, 62, 46, c => { kind[c] = K.COURT; }); rect(64, 41, 66, 46, c => { kind[c] = K.COURT; });
// golf: fairways, rough and eighteen greens
const greens = LF.greens = [];
rect(44, 10, 75, 37, (c, i, j) => { if (kind[c] === K.GRASS && (flag[c] & F.RIGHT) && !(flag[c] & F.SLOPE)) { flag[c] |= F.GOLF; if (fbm(i * .09 + 3, j * .09 + 8) > .40) kind[c] = K.TURF; } });
for (let g = 0; g < 18; g++) { const gi = 46 + (g % 6) * 5 + Math.floor(hash2(g, 5) * 3), gj = 12 + Math.floor(g / 6) * 9 + Math.floor(hash2(g, 9) * 5);
  if (!(flag[I(gi, gj)] & F.GOLF)) continue; rect(gi - 1, gj - 1, gi + 2, gj + 2, c => { if (flag[c] & F.GOLF) flag[c] |= F.NOTREE; });
  rect(gi, gj, gi + 2, gj + 2, c => { if (flag[c] & F.GOLF) { kind[c] = K.GREEN; flag[c] |= F.NOTREE; } }); greens.push([gi + 1, gj + 1]);
  const bs = g % 2 ? 3 : -2; rect(gi + bs, gj + (g % 3), gi + bs + 1, gj + (g % 3) + 1, c => { if ((flag[c] & F.GOLF) && kind[c] !== K.GREEN) { kind[c] = K.SAND; flag[c] |= F.NOTREE; } }); }
// the SK hynix plant's site in the north-west corner, levelled to 24, and its access road: east along z 8-9 from the gate at (42, 10), then south along x 69-70 to the campus road
for (let j = 0; j < 16; j++) for (let i = 0; i < 44; i++) { const c = I(i, j); h[c] = 24; kind[c] = K.GRASS; flag[c] |= F.NOTREE; }
for (let i = 42; i < 71; i++) for (let j = 8; j < 10; j++) { const c = I(i, j); kind[c] = K.ROAD; flag[c] |= F.NOTREE; flag[c] &= ~F.GOLF; }
for (let j = 10; j < 28; j++) for (let i = 69; i < 71; i++) { const c = I(i, j); kind[c] = K.ROAD; flag[c] |= F.NOTREE; flag[c] &= ~F.GOLF; }
for (let i = 68; i < 71; i++) { const c = I(i, 27); kind[c] = K.ROAD; flag[c] |= F.NOTREE; flag[c] &= ~F.GOLF; }
// the airport south-west of campus (the university is known for flight) and the kart oval where April's race is run; each takes the nearest flat, open ground
function flatSpot(w, d, cx, cz) { let best = null, bd = 1e9; for (let j = 4; j < N - d - 4; j++) for (let i = 4; i < N - w - 4; i++) { const dd = Math.hypot(i + w / 2 - cx, j + d / 2 - cz); if (dd >= bd) continue; let lo = 99, hi = 0, ok = true;
    for (let b = 0; b < d && ok; b++) for (let a = 0; a < w; a++) { const c = I(i + a, j + b), k = kind[c]; if ((k !== K.GRASS && k !== K.WHEAT && k !== K.CORN) || (flag[c] & (F.TOWN | F.GOLF | F.NOTREE | F.SLOPE | F.FLOOD)) || !(flag[c] & F.RIGHT) || (i + a > 10 && i + a < 52 && j + b > 78 && j + b < 122)) { ok = false; break; } lo = Math.min(lo, h[c]); hi = Math.max(hi, h[c]); }
    if (ok && hi - lo <= 2) { best = [i, j, hi]; bd = dd; } } return best; }
{ const s = flatSpot(24, 6, 56, 122); if (s) { rect(s[0], s[1], s[0] + 23, s[1] + 5, c => { h[c] = s[2]; kind[c] = K.GRASS; flag[c] |= F.NOTREE; }); rect(s[0] + 1, s[1] + 3, s[0] + 22, s[1] + 4, c => { kind[c] = K.PAVE; }); LF.airport = { x0: s[0] + 1, x1: s[0] + 23, z: s[1] + 4, y: s[2] }; } }
{ const s = flatSpot(14, 10, 54, 58); if (s) { const kt = LF.kart = { x0: s[0] + 4, x1: s[0] + 10, z: s[1] + 5, y: s[2] };
    rect(s[0], s[1], s[0] + 13, s[1] + 9, (c, i, j) => { const d = segDist(i + .5, j + .5, kt.x0, kt.z, kt.x1, kt.z)[0]; h[c] = s[2]; flag[c] |= F.NOTREE; kind[c] = d < 1.7 ? K.TURF : d < 3.5 ? K.ROAD : K.GRASS; }); } }
// the fort clearing, the fairground, the campus lawn
rect(28, 124, 44, 132, c => { if ((flag[c] & F.FLOOD) && kind[c] === K.GRASS) { kind[c] = K.TURF; flag[c] |= F.NOTREE; } });
rect(141, 104, 151, 113, c => { if (kind[c] === K.GRASS) { kind[c] = K.TURF; flag[c] |= F.NOTREE; } });
rect(74, 75, 83, 84, c => { if (kind[c] === K.GRASS) { kind[c] = K.TURF; flag[c] |= F.LAWN | F.NOTREE; } });

// ---------- buildings
const B = LF.B = new Geo(); B.rec = []; const WN = LF.WN = new Geo(), wins = LF.wins = [], roofs = LF.roofs = [], chim = LF.chim = [], lamps = LF.lamps = []; LF.houses = [];
const col = { base: C(0xd8d4c8), slab: C(0x7b756c), stone: C(0xcfc6b0), asphalt: C(0x47474b), conc: C(0x9a9a96), wood: C(0x8a6a48), log: C(0x6b4a2e), white: C(0xeeeeea), steel: C(0x7d8791) };
const BRICK = [0x8a4636, 0x94503c, 0x7d4034, 0x9a5a44], WALLS = [0xe8e0cf, 0xcfd8dc, 0xd9c9a8, 0xb8c4a8, 0xf0ece2, 0xc9b79c, 0xa9b8c4], ROOFS = [0x5a5350, 0x6e4b3c, 0x4d5560, 0x7a3b32], SHOPS = [0x9a5a44, 0xb08060, 0xc9bfa8, 0x7f4a3c, 0xa39680];
const pick = a => C(a[Math.floor(rand() * a.length)]);
function lot(i0, j0, w, d, pad) {
  let mx = 0, mn = 99;
  for (let j = j0 - pad; j < j0 + d + pad; j++) for (let i = i0 - pad; i < i0 + w + pad; i++) {
    if (!inb(i, j)) return -1; const c = I(i, j), k = kind[c];
    if (k !== K.GRASS && k !== K.TURF && k !== K.WOODS) return -1; if (flag[c] & F.SLOPE) return -1;
    mx = Math.max(mx, h[c]); mn = Math.min(mn, h[c]);
  }
  if (mx - mn > 3) return -1;
  for (let j = j0 - pad; j < j0 + d + pad; j++) for (let i = i0 - pad; i < i0 + w + pad; i++) { const c = I(i, j); h[c] = mx; flag[c] |= F.NOTREE; if (i >= i0 && i < i0 + w && j >= j0 && j < j0 + d) kind[c] = K.PAVE; }
  return mx;
}
function win(a, b, c, d, nx, nz, tag) { wins.push({ s: WN.quad(a, b, c, d, nx, 0, nz, [.2, .25, .3]), r: rand(), r2: rand(), tag: tag || '', x: (a[0] + c[0]) / 2, y: (a[1] + c[1]) / 2, z: (a[2] + c[2]) / 2, nx: nx, nz: nz }); return wins[wins.length - 1]; }
function windowsOn(x0, y0, z0, x1, z1, floors, fh, tag, ww) {
  ww = ww || .6;
  for (let f = 0; f < floors; f++) {
    const yb = y0 + f * fh + fh * .32, yt = yb + fh * .46;
    for (let x = x0 + .5; x + ww <= x1 - .3; x += ww + .7) { win([x, yb, z1 + .03], [x + ww, yb, z1 + .03], [x + ww, yt, z1 + .03], [x, yt, z1 + .03], 0, 1, tag); win([x + ww, yb, z0 - .03], [x, yb, z0 - .03], [x, yt, z0 - .03], [x + ww, yt, z0 - .03], 0, -1, tag); }
    for (let z = z0 + .5; z + ww <= z1 - .3; z += ww + .7) { win([x1 + .03, yb, z + ww], [x1 + .03, yb, z], [x1 + .03, yt, z], [x1 + .03, yt, z + ww], 1, 0, tag); win([x0 - .03, yb, z], [x0 - .03, yb, z + ww], [x0 - .03, yt, z + ww], [x0 - .03, yt, z], -1, 0, tag); }
  }
}
function hall(name, i0, j0, w, d, floors, o) {
  o = o || {}; const y = lot(i0, j0, w, d, 1); if (y < 0) { console.warn('no room for', name); return null; }
  const fh = 1.5, H = floors * fh, wall = o.col || pick(BRICK);
  B.box(i0, y, j0, i0 + w, y + .8, j0 + d, o.base || col.base); B.box(i0, y + .8, j0, i0 + w, y + H, j0 + d, wall);
  B.box(i0 - .15, y + H, j0 - .15, i0 + w + .15, y + H + .3, j0 + d + .15, o.roof || col.slab, roofs);
  windowsOn(i0, y, j0, i0 + w, j0 + d, floors, fh, o.tag);
  return { x: i0 + w / 2, y: y, z: j0 + d / 2, top: y + H, i0: i0, j0: j0, w: w, d: d };
}
function house(i0, j0, w, d, tag) {
  const y = lot(i0, j0, w, d, 1); if (y < 0) return null; const H = 2.1, rc = pick(ROOFS);
  B.box(i0, y, j0, i0 + w, y + H, j0 + d, pick(WALLS));
  B.box(i0 - .25, y + H, j0 - .25, i0 + w + .25, y + H + .5, j0 + d + .25, rc, roofs);
  if (w >= d) B.box(i0 - .25, y + H + .5, j0 + d * .22, i0 + w + .25, y + H + 1.05, j0 + d * .78, rc, roofs); else B.box(i0 + w * .22, y + H + .5, j0 - .25, i0 + w * .78, y + H + 1.05, j0 + d + .25, rc, roofs);
  B.box(i0 + .3, y + H, j0 + .3, i0 + .8, y + H + 1.7, j0 + .8, C(0x7a5548)); chim.push([i0 + .55, y + H + 1.8, j0 + .55]); LF.houses.push([i0 + w / 2, y, j0 + d / 2, w / 2, d / 2]);
  windowsOn(i0, y, j0, i0 + w, j0 + d, 1, H, tag, .55);
  return { x: i0 + w / 2, y: y, z: j0 + d / 2, top: y + H };
}
// West Lafayette: the campus on the bluff (学宫据其上阿)
hall('north hall', 72, 68, 11, 4, 4); hall('west hall', 71, 75, 3, 9, 3); spots.east = hall('east hall', 91, 72, 4, 10, 3);
hall('hall w1', 56, 64, 8, 4, 4); hall('hall w2', 58, 72, 7, 5, 3); hall('hall w3', 56, 80, 5, 5, 4);
spots.rec = hall('rec centre', 71, 92, 10, 6, 3, { col: C(0xa39680), tag: 'rec' });
spots.studio = hall('studio', 58, 100, 8, 4, 4, { tag: 'studio' }); hall('dorm', 56, 92, 9, 4, 5); hall('dorm 2', 72, 101, 8, 4, 5);
{ const y = lot(78, 85, 2, 2, 0); if (y >= 0) { const br = C(0x8a4636); B.box(78, y, 85, 80, y + 15, 87, br); B.box(77.7, y + 15, 84.7, 80.3, y + 15.6, 87.3, col.stone);
    B.box(78.2, y + 15.6, 85.2, 79.8, y + 16.8, 86.8, C(0x5f8f7a), roofs); B.box(78.6, y + 16.8, 85.6, 79.4, y + 18.2, 86.4, C(0x5f8f7a), roofs);
    win([78.5, y + 13, 87.03], [79.5, y + 13, 87.03], [79.5, y + 14, 87.03], [78.5, y + 14, 87.03], 0, 1, 'clock'); win([80.03, y + 13, 86.5], [80.03, y + 13, 85.5], [80.03, y + 14, 85.5], [80.03, y + 14, 86.5], 1, 0, 'clock'); spots.tower = [79, y + 18, 86]; } }
{ const y = lot(61, 84, 5, 3, 0); if (y >= 0) { B.box(61, y, 84, 66, y + 2, 87, C(0xd9c9a8)); B.box(60.8, y + 2, 83.8, 66.2, y + 2.3, 87.2, col.slab, roofs); B.box(61, y + 1.5, 87, 66, y + 1.7, 87.7, C(0xb23b2e));
    for (let x = 61.5; x < 65.5; x += 1.3) win([x, y + .5, 87.03], [x + .9, y + .5, 87.03], [x + .9, y + 1.4, 87.03], [x, y + 1.4, 87.03], 0, 1, 'eat'); spots.eat = [63.5, y, 87.5]; } else console.warn('no room for eatery'); }
spots.jw = house(84, 44, 4, 3, 'jw');                     // the window that goes dark first
for (const j of [30, 35, 44, 48, 54]) for (let i = 71; i < 95; i += 6) { const w = 3 + (hash2(i, j) > .5 ? 1 : 0); house(i + Math.floor(hash2(j, i) * 2), j, w, 3); }
// Lafayette on the east plain
{ const y = lot(120, 76, 8, 3, 1); if (y >= 0) { const br = C(0x8f4a35); B.box(120, y, 76, 128, y + 2.6, 79, br); B.box(119.2, y + 2.6, 75.2, 128.8, y + 3.1, 79.8, C(0x4d5560), roofs); B.box(120.5, y + 3.1, 76.3, 127.5, y + 3.8, 78.7, C(0x4d5560), roofs); B.box(123, y + 2.6, 76.6, 125, y + 4.6, 78.4, br); B.box(122.8, y + 4.6, 76.4, 125.2, y + 5, 78.6, C(0x4d5560), roofs);
    for (let x = 120.6; x < 127.4; x += 1.4) { win([x, y + .6, 79.03], [x + .9, y + .6, 79.03], [x + .9, y + 2, 79.03], [x, y + 2, 79.03], 0, 1, 'depot'); win([x + .9, y + .6, 75.97], [x, y + .6, 75.97], [x, y + 2, 75.97], [x + .9, y + 2, 75.97], 0, -1, 'depot'); }
    rect(119, 80, 128, 83, c => { if (kind[c] === K.GRASS || kind[c] === K.TRAIL) { kind[c] = K.PAVE; h[c] = y; flag[c] |= F.NOTREE; } });
    B.box(121.5, y, 80.6, 124.5, y + .45, 82.4, col.wood); spots.depot = [123, y + .45, 81.5]; } else console.warn('no room for depot'); }
{ const y = lot(134, 91, 7, 7, 1); if (y >= 0) { B.box(134, y, 91, 141, y + 4.5, 98, col.stone); B.box(133.8, y + 4.5, 90.8, 141.2, y + 4.9, 98.2, C(0xb8b0a0), roofs); B.box(136, y + 4.9, 93, 139, y + 7.2, 96, col.stone);
    B.box(136.2, y + 7.2, 93.2, 138.8, y + 8, 95.8, C(0x7fa69a), roofs); B.box(136.6, y + 8, 93.6, 138.4, y + 8.7, 95.4, C(0x7fa69a), roofs); B.box(137.1, y + 8.7, 94.1, 137.9, y + 9.6, 94.9, C(0x7fa69a), roofs);
    windowsOn(134, y, 91, 141, 98, 3, 1.5, ''); win([137, y + 5.6, 96.03], [138, y + 5.6, 96.03], [138, y + 6.6, 96.03], [137, y + 6.6, 96.03], 0, 1, 'clock'); } else console.warn('no room for courthouse'); }
for (const j of [63, 68, 76, 81, 92, 97, 104, 109]) for (const i of [119, 125, 133, 138, 146, 151]) {
  const c = I(i, j); if ((flag[c] & F.RIGHT) || edge[c] < 6 || edge[I(i, j + 4)] < 6 || (i >= 141 && j >= 103)) continue;
  const dc = Math.hypot(i - 130, j - 88);
  if (dc < 17) { const fl = 2 + Math.floor(hash2(i, j) * 3.4), o = { col: pick(SHOPS), base: C(0x5a5350) }; hall('shop', i, j, 4, 4, fl, o); }
  else house(i, j, 3 + (hash2(i, j + 3) > .5 ? 1 : 0), 3, 'east');
}
// the farm, the fort, and the things on the sports grounds
{ const y = lot(164, 134, 5, 4, 1); if (y >= 0) { B.box(164, y, 134, 169, y + 3, 138, C(0x9c2f25)); B.box(163.7, y + 3, 133.7, 169.3, y + 3.6, 138.3, C(0x6b6660), roofs); B.box(163.7, y + 3.6, 135, 169.3, y + 4.4, 137, C(0x6b6660), roofs); }
  const y2 = lot(171, 134, 2, 2, 0); if (y2 >= 0) { B.box(171, y2, 134, 173, y2 + 7, 136, C(0xcfd2d2)); B.box(171.2, y2 + 7, 134.2, 172.8, y2 + 7.6, 135.8, C(0xaab0b4), roofs); } house(164, 141, 3, 3, 'east'); }
{ const y = lot(34, 126, 3, 3, 0); if (y >= 0) { B.box(34, y, 126, 37, y + 2.2, 129, col.log); B.box(33.6, y + 2.2, 125.6, 37.4, y + 4, 129.4, C(0x7a5836)); B.box(33.4, y + 4, 125.4, 37.6, y + 4.5, 129.6, C(0x4f3f30), roofs); B.box(34.4, y + 4.5, 126.4, 36.6, y + 5.2, 128.6, C(0x4f3f30), roofs);
    for (let i = 30; i <= 42; i++) for (const j of [124, 132]) if (kind[I(i, j)] === K.TURF && i % 2 === 0) B.box(i + .35, h[I(i, j)], j + .35, i + .65, h[I(i, j)] + 1.3, j + .65, col.log);
    spots.fort = [38.5, y, 128.5]; } else console.warn('no room for fort'); }
{ const y = h[I(43, 70)];
  for (const gx of [36.1, 49.9]) { B.box(gx - .08, y, 68.48, gx + .08, y + 1.2, 68.6, col.white); B.box(gx - .08, y, 71.4, gx + .08, y + 1.2, 71.52, col.white); B.box(gx - .08, y + 1.12, 68.48, gx + .08, y + 1.2, 71.52, col.white); }
  for (let k = 0; k < 6; k++) { const x = 38.5 + k * 1.9; B.box(x, y + .45, 73.75, x + .08, y + .55, 74.85, col.white); B.box(x, y, 73.75, x + .08, y + .5, 73.83, col.white); B.box(x, y, 74.77, x + .08, y + .5, 74.85, col.white); }
  for (const cx of [61.5, 65.5]) B.box(cx - 1.5, h[I(61, 43)], 43.96, cx + 1.5, h[I(61, 43)] + .45, 44.04, col.white); spots.tennis = [61.5, h[I(61, 43)], 43.5];
  for (const g of greens) { const gy = h[I(g[0], g[1])]; B.box(g[0] - .04, gy, g[1] - .04, g[0] + .04, gy + 1.5, g[1] + .04, col.white); B.box(g[0] + .04, gy + 1.1, g[1] - .03, g[0] + .6, gy + 1.5, g[1] + .03, C(0xd43d2f)); } }
if (LF.airport) { const a = LF.airport, y = a.y; B.box(a.x0 + 1, y, a.z - 3.6, a.x0 + 5, y + 1.8, a.z - 1.6, col.conc); B.box(a.x0 + .8, y + 1.8, a.z - 3.8, a.x0 + 5.2, y + 2.1, a.z - 1.4, col.slab);                 // a hangar
  const jx = a.x0 + 8, jz = a.z - 2.4; B.box(jx, y + .25, jz - .16, jx + 2.4, y + .6, jz + .16, col.white); B.box(jx + .9, y + .32, jz - 1.1, jx + 1.4, y + .4, jz + 1.1, col.white); B.box(jx, y + .5, jz - .04, jx + .4, y + 1, jz + .04, C(0xb5332a)); B.box(jx, y + .5, jz - .45, jx + .3, y + .56, jz + .45, col.white); }   // a small jet on the apron
// bridges: the road bridge and the footbridge to the depot
{ const b = LF.bridge;
  // one smooth slope from the plateau's edge down to the east bank: a sloped box is given by its two ends, its thickness and its sides
  const ramp = (xa, xb, z0, z1, up, dn, c) => { const ya = b.yAt(xa) + up, yb = b.yAt(xb) + up, ga = b.yAt(xa) - dn, gb = b.yAt(xb) - dn, s = (yb - ya) / (xb - xa), l = Math.hypot(s, 1);
    B.quad([xa, ya, z1], [xb, yb, z1], [xb, yb, z0], [xa, ya, z0], -s / l, 1 / l, 0, c); B.quad([xa, ga, z0], [xb, gb, z0], [xb, gb, z1], [xa, ga, z1], s / l, -1 / l, 0, c);
    B.quad([xa, ga, z1], [xb, gb, z1], [xb, yb, z1], [xa, ya, z1], 0, 0, 1, c); B.quad([xb, gb, z0], [xa, ga, z0], [xa, ya, z0], [xb, yb, z0], 0, 0, -1, c);
    B.quad([xb, gb, z1], [xb, gb, z0], [xb, yb, z0], [xb, yb, z1], 1, 0, 0, c); B.quad([xa, ga, z0], [xa, ga, z1], [xa, ya, z1], [xa, ya, z0], -1, 0, 0, c); };
  ramp(b.i0, b.i1, RJ - .3, RJ + 2.3, 0, .7, col.conc); ramp(b.i0, b.i1, RJ + .1, RJ + 1.9, -.7, 1.3, col.slab);   // the girder, and the slab under it
  ramp(b.i0, b.i1, RJ, RJ + 2, .04, 0, col.asphalt);                                                           // the roadway
  ramp(b.i0, b.i1, RJ - .3, RJ - .15, .5, 0, col.conc); ramp(b.i0, b.i1, RJ + 2.15, RJ + 2.3, .5, 0, col.conc);   // the parapets
  for (let x = b.i0 + .6; x < b.i1 - .6; x += 1.4) ramp(x, x + .7, RJ + .96, RJ + 1.04, .05, -.03, col.white);   // the centre line, dashed
  for (let i = b.i0; i < b.i1; i++) { const y = b.yAt(i + .5), g = Math.min(h[I(i, RJ)], h[I(i, RJ + 1)]);   // a pier every sixth cell
    if ((i - b.r0 + 1) % 6 === 0 && y - 1.6 - g > 1) { B.box(i + .15, g, RJ + .25, i + .85, y - 1.6, RJ + 1.75, col.conc); B.box(i - .1, y - 1.6, RJ - .1, i + 1.1, y - 1.3, RJ + 2.1, col.conc); } }
  for (let x = b.i0 + 2; x < b.i1 - 1; x += 4) for (const zz of [RJ - .22, RJ + 2.22]) { const y = b.yAt(x) + .5; B.box(x - .06, y, zz - .06, x + .06, y + 2, zz + .06, C(0x33363a)); B.box(x - .18, y + 2, zz - .18, x + .18, y + 2.16, zz + .18, C(0x33363a)); lamps.push([x, y + 1.95, zz]); }   // lamps along both parapets
  let a = N, z = 0; for (let i = 0; i < N; i++) if (kind[I(i, 78)] === K.WATER) { a = Math.min(a, i); z = Math.max(z, i); }
  B.box(a - 2, 5.3, 77.6, z + 4, 5.7, 78.8, C(0x8f8a80)); for (const zz of [77.6, 78.72]) B.box(a - 2, 5.7, zz, z + 4, 6.5, zz + .08, col.steel);
  for (let i = a + 2; i < z; i += 5) B.box(i, 1, 77.9, i + .6, 5.3, 78.5, col.conc); spots.foot = [a - 2, z + 4, 5.7]; }
// street lamps and the signal at Third Street
function lamp(x, z) { const y = h[I(Math.floor(x), Math.floor(z))]; B.box(x - .07, y, z - .07, x + .07, y + 2.5, z + .07, C(0x33363a)); B.box(x - .2, y + 2.5, z - .2, x + .2, y + 2.7, z + .2, C(0x33363a)); lamps.push([x, y + 2.45, z]); }
for (let i = 46; i < 158; i += 7) { if (i > iTop - 1 && i < bw1 + 2) continue; lamp(i + .5, RJ - .6); }
for (let j = 62; j < 118; j += 8) if (j < RJ - 3 || j > RJ + 4) lamp(129.5, j + .5);
for (let j = 30; j < 110; j += 9) if (j < RJ - 3 || j > RJ + 4) lamp(67.5, j + .5);
for (let i = 72; i < 100; i += 9) { lamp(i + .5, 41.5); lamp(i + 3.5, 52.9); }
for (const p of [[73.5, 74.5], [83.5, 74.5], [73.5, 84.5], [83.5, 84.5], [119.5, 80.5], [127.5, 83.5], [119.5, 83.5]]) lamp(p[0], p[1]);
{ const y = h[I(129, RJ - 1)]; B.box(129.3, y, RJ - .7, 129.45, y + 3, RJ - .55, C(0x33363a)); spots.signal = [129.38, y + 3.1, RJ - .62]; }

// ---------- woods, trail, fields
const farm = (i, j, right) => right ? ((i < 33 && j >= 56 && j < 83) || (i < 15 && j >= 83 && j < 126) || (i >= 76 && i < 134 && j < 24)) : ((i >= 110 && j >= 121) || (i >= 160 && j >= 58) || (j >= 147 && i < 112) || (i >= 150 && j < 40));
for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
  const c = I(i, j), f = flag[c], e = edge[c], right = !!(f & F.RIGHT), m = fbm(i * .07, j * .07);
  if (kind[c] !== K.GRASS) continue;
  const trailBand = Math.abs(e - 3.3) < .62 && ((!right && ru[c] > .2 && ru[c] < .5) || (right && ru[c] > .62 && ru[c] < .96));
  if (trailBand && !(f & F.TOWN && right)) { kind[c] = K.TRAIL; flag[c] |= F.NOTREE; continue; }
  if (f & F.TOWN) continue;
  if (f & F.SLOPE) { kind[c] = K.WOODS; continue; }
  if (f & F.FLOOD) { if (e < 9 + m * 5 || m > .42) kind[c] = K.WOODS; continue; }
  if (right && ((i >= 16 && i < 47 && j >= 84 && j < 116 && m > .28) || (i >= 6 && i < 52 && j >= 16 && j < 33 && m > .4) || (i >= 44 && i < 58 && j >= 36 && j < 58 && m > .5))) { kind[c] = K.WOODS; continue; }
  if (f & F.GOLF) continue;
  if (fbm(i * .05 + 40, j * .05 + 40) > .7) { kind[c] = K.WOODS; continue; }
  if (farm(i, j, right) && e > 9) {
    if (i % 13 === 0 || j % 10 === 0) continue;
    const fi = Math.floor(i / 13), fj = Math.floor(j / 10), r = hash2(fi + 50, fj + 60);
    if (r < .9) { kind[c] = r < .36 ? K.WHEAT : K.CORN; fld[c] = 1 + ((fi * 7 + fj * 13) % 200); }
  }
}
// bare rock where the bluff is sheer
for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) { const c = I(i, j); if (kind[c] !== K.WOODS && kind[c] !== K.GRASS) continue; const lo = Math.min(h[c - 1], h[c + 1], h[c - N], h[c + N]); if (h[c] - lo >= 4) kind[c] = K.ROCK; }

// a glade in the west woods where August's mushrooms can be seen from above
rect(24, 94, 37, 107, (c, i, j) => { if (Math.hypot(i - 30, j - 100) < 6.3) flag[c] |= F.NOTREE; });
spots.glade = [30.5, h[I(30, 100)], 100.5]; B.box(28.2, h[I(30, 101)], 101.3, 32.8, h[I(30, 101)] + .6, 101.9, C(0x5a4630)); B.box(27.2, h[I(27, 99)], 98.6, 28, h[I(27, 99)] + .7, 99.4, C(0x4f3d2a));
// ---------- the farm's pasture and paddock, for its cattle and horses
LF.fences = [];
// The farm's pasture and paddock (designed by Gemini Neon, round 2)
function initFarmPasture() {
var i, j, y, k, gy = function (px, pz) { return h[I(Math.floor(px), Math.floor(pz))]; };   // (integration) the ground top at load
var cWht = [0.86, 0.85, 0.81], cBrn = [0.44, 0.34, 0.25], cRoof = [0.32, 0.33, 0.35];
var cTin = [0.55, 0.58, 0.61], cWat = [0.24, 0.42, 0.56];

// 1. Convert full horse paddock (x 159..172, z 122..132) & cow pasture (x 158..171, z 147..157) to GRASS (0)
for (i = 158; i <= 173; i++) for (j = 121; j <= 158; j++) {
if ((j <= 133 && i >= 159) || (j >= 146 && i <= 172)) {
k = kind[I(i, j)];
if (k === 6 || k === 7 || k === 14) { kind[I(i, j)] = 0; flag[I(i, j)] |= F.NOTREE; } // WHEAT / CORN / TRAIL -> GRASS (receives winter snow)
}
}
function fence(x0, z0, x1, z1, col, rails, g0, g1) {
LF.fences.push([x0, z0, x1, z1]);   // (integration) the scooter cannot ride through a fence
var horiz = z0 === z1, len = Math.abs(horiz ? x1 - x0 : z1 - z0), n = Math.max(1, Math.round(len / 2.2));
for (var s = 0; s <= n; s++) {
var t = s / n, px = lerp(x0, x1, t), pz = lerp(z0, z1, t), v = horiz ? px : pz;
if (g0 != null && v > g0 && v < g1) continue;
y = gy(px, pz);
B.box(px - 0.06, y - 0.6, pz - 0.06, px + 0.06, y + 0.92, pz + 0.06, col);
if (s < n) {
var nx = lerp(x0, x1, (s + 1) / n), nz = lerp(z0, z1, (s + 1) / n), nv = horiz ? nx : nz;
if (g0 != null && (v >= g0 && nv <= g1)) continue;
var ym = Math.min(y, gy(nx, nz));
for (var r = 0; r < rails; r++) {
var ry = ym + 0.34 + r * 0.24;
B.box(Math.min(px, nx) - 0.03, ry, Math.min(pz, nz) - 0.03,
Math.max(px, nx) + 0.03, ry + 0.07, Math.max(pz, nz) + 0.03, col);
}
}
}
}
function trough(x0, z0) {
y = Math.max(gy(x0, z0), gy(x0 + 1.6, z0 + 0.85));
B.box(x0, y - 0.5, z0, x0 + 1.6, y + 0.48, z0 + 0.85, cTin);
B.box(x0 + 0.08, y + 0.43, z0 + 0.08, x0 + 1.52, y + 0.50, z0 + 0.77, cWat);
}
// 2. Horse paddock: white 3-rail fence tying into barn corners (x 164..169, z 134), gate x 160.5..163.5
fence(159, 122, 172, 122, cWht, 3); fence(159, 122, 159, 133, cWht, 3);
fence(172, 122, 172, 133, cWht, 3); fence(159, 133, 172, 133, cWht, 3, 160.5, 169.2);
y = gy(162, 133); B.box(160.6, y + 0.28, 132.95, 163.2, y + 0.80, 133.05, cBrn);
// NW horse run-in shelter (raised to 2.05 for generous horse headroom, walls sunk -0.8)
y = Math.max(gy(159.8, 122.4), gy(164.4, 122.4), gy(159.8, 124.8), gy(164.4, 124.8));
B.box(159.6, y - 0.8, 122.2, 164.6, y + 2.05, 122.45, cBrn);
B.box(159.6, y - 0.8, 122.2, 159.85, y + 2.05, 124.8, cBrn);
B.box(164.35, y - 0.8, 122.2, 164.6, y + 2.05, 124.8, cBrn);
B.box(159.4, y + 2.05, 122.0, 164.8, y + 2.24, 125.1, cRoof);
trough(169.8, 130.6);

// 3. Cow pasture: weathered 2-rail fence, gate facing farmhouse (x 164.5..167.5)
fence(158, 147, 171, 147, cBrn, 2, 164.5, 167.5); fence(158, 157, 171, 157, cBrn, 2);
fence(158, 147, 158, 157, cBrn, 2); fence(171, 147, 171, 157, cBrn, 2);
y = gy(166, 147); B.box(164.6, y + 0.25, 146.95, 167.3, y + 0.74, 147.05, cWht);
// West cattle windbreak (raised to 1.80, walls sunk -0.8)
y = Math.max(gy(158.4, 151.1), gy(158.4, 154.9), gy(160.2, 151.1), gy(160.2, 154.9));
B.box(158.3, y - 0.8, 151.0, 158.55, y + 1.80, 155.0, cBrn);
B.box(158.3, y - 0.8, 151.0, 160.3, y + 1.80, 151.25, cBrn);
B.box(158.3, y - 0.8, 154.75, 160.3, y + 1.80, 155.0, cBrn);
B.box(158.15, y + 1.80, 150.85, 160.5, y + 1.98, 155.15, cRoof);
trough(168.8, 147.8);
}
initFarmPasture();
B.box(41.2, 24, 8.1, 42.6, 24.07, 9.9, col.conc);   // the concrete apron at the plant's gate
// ---------- trees: 0 maple 1 hickory 2 oak 3 tulip tree 4 redbud 5 sycamore 6 ginkgo 7 spruce
const trees = LF.trees = [];
function addTree(x, z, type, scale) {
  const c = I(Math.floor(x), Math.floor(z)), s = scale || 1, r0 = [2.3, 2.1, 2.6, 1.8, 1.7, 2.2, 2.1, 1.5][type], t0 = [3, 3, 3.2, 5, 1.5, 4.4, 3.2, 1][type];
  trees.push({ x: x, z: z, y: h[c], type: type, r: r0 * (.85 + rand() * .3) * s, th: t0 * (.85 + rand() * .3) * s, u: rand(), v: Math.floor(rand() * 3), c: c });
}
for (let bj = 0; bj < N; bj += 2) for (let bi = 0; bi < N; bi += 2) {
  const i = bi + (hash2(bi + 900, bj + 33) < .5 ? 0 : 1), j = bj + (hash2(bi + 5, bj + 771) < .5 ? 0 : 1); if (!inb(i, j)) continue;
  const c = I(i, j), k = kind[c], f = flag[c]; if (f & F.NOTREE) continue;
  const e = edge[c], bank = e < 6.5 && (k === K.WOODS || k === K.GRASS);   // 紫荆夹岸: redbuds line both banks
  let p = 0; if (bank) p = .85; else if (k === K.WOODS) p = .5; else if (k === K.GRASS) p = (f & F.TOWN) ? .2 : (f & F.GOLF) ? .1 : .05; else if (k === K.ROCK) p = .12;
  if (hash2(bi + 77, bj + 19) > p) continue;
  const rr = hash2(bi + 3, bj + 91); let type;
  if (bank) type = rr < .74 ? 4 : 5;
  else if (f & F.FLOOD) type = rr < .45 ? 5 : rr < .75 ? 0 : rr < .9 ? 1 : 4;
  else if (f & F.TOWN) type = rr < .42 ? 0 : rr < .6 ? 2 : rr < .74 ? 4 : rr < .86 ? 7 : rr < .95 ? 3 : 6;
  else type = rr < .32 ? 2 : rr < .58 ? 1 : rr < .84 ? 0 : 3;
  addTree(i + .5, j + .5, type);
}
addTree(78.5, 79.5, 6, 1.5); spots.ginkgo = [78.5, h[I(78, 79)], 79.5];   // the ginkgo on the lawn
for (const p of [[75.5, 76.5, 0], [82.5, 76.5, 2], [75.5, 83.5, 2], [82.5, 82.5, 0]]) addTree(p[0], p[1], p[2]);
// ground under and around trees collects leaves
const litter = LF.litter = new Float32Array(N * N), litterType = LF.litterType = new Uint8Array(N * N);
for (const t of trees) { const R = Math.ceil(t.r + 1); for (let dj = -R; dj <= R; dj++) for (let di = -R; di <= R; di++) { const i = Math.floor(t.x) + di, j = Math.floor(t.z) + dj; if (!inb(i, j)) continue; const w = 1 - Math.hypot(di, dj) / (t.r + 1.2); if (w > litter[I(i, j)]) { litter[I(i, j)] = w; litterType[I(i, j)] = t.type; } } }

LF.gy = (x, z) => h[I(cl(Math.floor(x), 0, N - 1), cl(Math.floor(z), 0, N - 1))];
Object.assign(LF, { h, kind, rnd, flag, edge, ru, fld, I, inb, RIV, CRK, hwAt, nearest, segDist, col });
})();
