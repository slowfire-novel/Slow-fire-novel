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
const K = LF.K = { GRASS: 0, WATER: 1, BOG: 2, CREEK: 3, SAND: 4, ROAD: 5, WHEAT: 6, CORN: 7, WOODS: 8, TURF: 9, TRACK: 10, COURT: 11, PAVE: 12, REED: 13, TRAIL: 14, GREEN: 15, ROCK: 16, PRAIRIE: 17 };   // PRAIRIE: the golf course's native tallgrass (Celery Bog Prairie Links)
const F = LF.F = { FLOOD: 1, SLOPE: 2, TOWN: 4, LAWN: 8, RES: 16, GOLF: 32, NOTREE: 64, RIGHT: 128, GROVE: 256 };   // GROVE: a few framing trees on the course
const h = new Int16Array(N * N), kind = new Uint8Array(N * N), rnd = new Float32Array(N * N), flag = new Uint16Array(N * N),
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
// the SK hynix plant's site in the north-west corner, levelled to 24, and its access road: from the gate at (42, 10) a little east, north along x 43-44,
// east along z 1-2 past the golf course and through the top of the fields, then south along x 96-97 to the campus road at z 42
for (let j = 0; j < 16; j++) for (let i = 0; i < 44; i++) { const c = I(i, j); h[c] = 24; kind[c] = K.GRASS; flag[c] |= F.NOTREE; }
{ const road = (i0, j0, i1, j1) => { for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const c = I(i, j); kind[c] = K.ROAD; flag[c] |= F.NOTREE; flag[c] &= ~F.GOLF; } };
  road(42, 9, 44, 10); road(43, 1, 44, 10); road(43, 1, 97, 2); road(96, 1, 97, 42); }
// golf: the course's ground is reserved here, before the woods, trails and fields are laid, as the old course reserved it;
// Celery Bog Prairie Links itself is laid out after them (below, after the bare rock), so it threads the woods and fields that stand
const golfHeld = [];   // the old course's turf, held as turf while the woods are laid (so the woods keep to where they stood), then given back to the new course
rect(44, 10, 75, 37, (c, i, j) => { if (kind[c] === K.GRASS && (flag[c] & F.RIGHT) && !(flag[c] & F.SLOPE)) { flag[c] |= F.GOLF; if (fbm(i * .09 + 3, j * .09 + 8) > .40) { kind[c] = K.TURF; golfHeld.push(c); } } });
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
let _winDry = false, _winRnd = null;   // (styles) dry: draw the two random numbers and build nothing; _winRnd: a styled building's own source
function win(a, b, c, d, nx, nz, tag) {
  if (_winDry) { rand(); rand(); return null; }
  const r = _winRnd ? _winRnd() : rand(), r2 = _winRnd ? _winRnd() : rand();
  wins.push({ s: WN.quad(a, b, c, d, nx, 0, nz, [.2, .25, .3]), r: r, r2: r2, tag: tag || '', x: (a[0] + c[0]) / 2, y: (a[1] + c[1]) / 2, z: (a[2] + c[2]) / 2, nx: nx, nz: nz }); return wins[wins.length - 1]; }
function windowsOn(x0, y0, z0, x1, z1, floors, fh, tag, ww) {
  ww = ww || .6;
  for (let f = 0; f < floors; f++) {
    const yb = y0 + f * fh + fh * .32, yt = yb + fh * .46;
    for (let x = x0 + .5; x + ww <= x1 - .3; x += ww + .7) { win([x, yb, z1 + .03], [x + ww, yb, z1 + .03], [x + ww, yt, z1 + .03], [x, yt, z1 + .03], 0, 1, tag); win([x + ww, yb, z0 - .03], [x, yb, z0 - .03], [x, yt, z0 - .03], [x + ww, yt, z0 - .03], 0, -1, tag); }
    for (let z = z0 + .5; z + ww <= z1 - .3; z += ww + .7) { win([x1 + .03, yb, z + ww], [x1 + .03, yb, z], [x1 + .03, yt, z], [x1 + .03, yt, z + ww], 1, 0, tag); win([x0 - .03, yb, z], [x0 - .03, yb, z + ww], [x0 - .03, yt, z + ww], [x0 - .03, yt, z], -1, 0, tag); }
  }
}
// ---------- architectural styles (Gemini Neon at High, 4 Dec 2026, chat 116e829147ee844f): the shared machinery, then one function per style.
// The author: "build on the basis of the existing buildings, have more variety like Gothic, modern, neoclassical, baroque, Bauhaus".
// Footprints, floor heights, door openings, picture walls and tagged windows stay where they were.
const PAL = {
  limestone: C(0xe2dac6), slate: C(0x3b424c), darkBrick: C(0x7d4034),
  shadow: C(0x323438), white: C(0xf2f0ea), glass: C(0x222c38),
  metal: C(0xd8dce0), copper: C(0x5b8477), iron: C(0x383432), solar: C(0x1f2b3d)
};
function rowU(u0, u1, ww, gap, pad) {   // evenly spaced starts of n items of width ww along [u0, u1]
  pad = pad == null ? .5 : pad;
  if (u1 - u0 < ww + .2) return [];
  const n = Math.max(1, Math.floor((u1 - u0 - pad * 2 + gap) / (ww + gap)));
  const s = (u0 + u1 - (n * ww + (n - 1) * gap)) / 2, out = [];
  for (let k = 0; k < n; k++) out.push(s + k * (ww + gap));
  return out;
}
function makeFace(rec, o, f) {   // one wall of a hall: u runs along it, d is the depth out from it; knows its picture span and its door
  const x0 = rec.i0, x1 = x0 + rec.w, z0 = rec.j0, z1 = z0 + rec.d;
  const ns = f === 'N' || f === 'S', u0 = ns ? x0 : z0, u1 = ns ? x1 : z1;
  const nx = f === 'E' ? 1 : f === 'W' ? -1 : 0, nz = f === 'S' ? 1 : f === 'N' ? -1 : 0;
  const isArt = ((o && o.art) || '').includes(f);
  const artSpan = !isArt ? null : (o.artSpan && o.artSpan[f]) || [u0 + .45, u1 - .45];
  const door = o && o.door && o.door.face === f ? o.door : null;
  const F = {
    f, u0, u1, len: u1 - u0, nx, nz, isArt, artSpan,
    inArt: (a, b) => !!(artSpan && b > artSpan[0] && a < artSpan[1]),
    isDoor: (a, b) => !!(door && b > door.u0 - .25 && a < door.u1 + .25),
    box(ua, ub, ya, yb, d0, d1, c, rf) {
      if (ub <= ua + 1e-4 || yb <= ya + 1e-4 || d1 <= d0 + 1e-4) return;
      if (f === 'S') B.box(ua, ya, z1 + d0, ub, yb, z1 + d1, c, rf);
      else if (f === 'N') B.box(ua, ya, z0 - d1, ub, yb, z0 - d0, c, rf);
      else if (f === 'E') B.box(x1 + d0, ya, ua, x1 + d1, yb, ub, c, rf);
      else B.box(x0 - d1, ya, ua, x0 - d0, yb, ub, c, rf);
    },
    belt(ya, yb, d, c, ext) {   // a band along the wall; on a picture wall only shallow pieces outside the picture
      ext = ext == null ? d : ext;
      if (!artSpan) { F.box(u0 - ext, u1 + ext, ya, yb, 0, d, c); return; }
      const sd = Math.min(d, .12);
      if (artSpan[0] > u0 + .12) F.box(u0 - ext, artSpan[0], ya, yb, 0, sd, c);
      if (u1 - artSpan[1] > .12) F.box(artSpan[1], u1 + ext, ya, yb, 0, sd, c);
    },
    win(ua, ub, ya, yb, tag, off) {
      off = off == null ? .03 : off;
      if (f === 'S') { const z = z1 + off; return win([ua, ya, z], [ub, ya, z], [ub, yb, z], [ua, yb, z], 0, 1, tag); }
      if (f === 'N') { const z = z0 - off; return win([ub, ya, z], [ua, ya, z], [ua, yb, z], [ub, yb, z], 0, -1, tag); }
      if (f === 'E') { const x = x1 + off; return win([x, ya, ub], [x, ya, ua], [x, yb, ua], [x, yb, ub], 1, 0, tag); }
      const x = x0 - off; return win([x, ya, ua], [x, ya, ub], [x, yb, ub], [x, yb, ua], -1, 0, tag);
    }
  };
  return F;
}
function onFaces(rec, o, faces, fn, skipArt) {
  for (const f of faces) { const F = makeFace(rec, o, f); if (skipArt && F.isArt) continue; fn(F); }
}
function gableRoof(x0, y0, z0, x1, z1, h, axis, rc, gc, over, ridgeCol) {   // a true two-slope roof; axis is the ridge's direction; both slopes take snow
  over = over == null ? .2 : over; gc = gc || rc;
  const ax0 = x0 - over, ax1 = x1 + over, az0 = z0 - over, az1 = z1 + over;
  if (axis === 'x') {
    const zm = (az0 + az1) / 2, dz = (az1 - az0) / 2, L = Math.hypot(h, dz), ny = dz / L, nz = h / L;
    roofs.push({ s: B.quad([ax0, y0, az1], [ax1, y0, az1], [ax1, y0 + h, zm], [ax0, y0 + h, zm], 0, ny, nz, rc), c: rc });
    roofs.push({ s: B.quad([ax1, y0, az0], [ax0, y0, az0], [ax0, y0 + h, zm], [ax1, y0 + h, zm], 0, ny, -nz, rc), c: rc });
    B.quad([ax1, y0, az1], [ax1, y0, az0], [ax1, y0 + h, zm], [ax1, y0 + h, zm], 1, 0, 0, gc);
    B.quad([ax0, y0, az0], [ax0, y0, az1], [ax0, y0 + h, zm], [ax0, y0 + h, zm], -1, 0, 0, gc);
    if (ridgeCol) B.box(ax0 - .03, y0 + h - .06, zm - .11, ax1 + .03, y0 + h + .14, zm + .11, ridgeCol);
  } else {
    const xm = (ax0 + ax1) / 2, dx = (ax1 - ax0) / 2, L = Math.hypot(h, dx), ny = dx / L, nx = h / L;
    roofs.push({ s: B.quad([ax1, y0, az1], [ax1, y0, az0], [xm, y0 + h, az0], [xm, y0 + h, az1], nx, ny, 0, rc), c: rc });
    roofs.push({ s: B.quad([ax0, y0, az0], [ax0, y0, az1], [xm, y0 + h, az1], [xm, y0 + h, az0], -nx, ny, 0, rc), c: rc });
    B.quad([ax0, y0, az1], [ax1, y0, az1], [xm, y0 + h, az1], [xm, y0 + h, az1], 0, 0, 1, gc);
    B.quad([ax1, y0, az0], [ax0, y0, az0], [xm, y0 + h, az0], [xm, y0 + h, az0], 0, 0, -1, gc);
    if (ridgeCol) B.box(xm - .11, y0 + h - .06, az0 - .03, xm + .11, y0 + h + .14, az1 + .03, ridgeCol);
  }
}
function steppedRoof(x0, y0, z0, x1, z1, steps, dh, rc, over) {
  over = over == null ? .2 : over;
  const dx = (x1 - x0) * .16, dz = (z1 - z0) * .16;
  for (let k = 0; k < steps; k++) {
    const ix = k * dx - over * (k === 0 ? 1 : 0), iz = k * dz - over * (k === 0 ? 1 : 0);
    B.box(x0 + ix, y0 + k * dh, z0 + iz, x1 - ix, y0 + (k + 1) * dh, z1 - iz, rc, roofs);
  }
}
function spire(x0, y0, z0, x1, z1, h, rc) {   // a four-sided spire with true slopes, each registered for snow
  const xm = (x0 + x1) / 2, zm = (z0 + z1) / 2, dx = (x1 - x0) / 2, dz = (z1 - z0) / 2;
  const lz = Math.hypot(h, dz), lx = Math.hypot(h, dx), pk = [xm, y0 + h, zm];
  roofs.push({ s: B.quad([x0, y0, z1], [x1, y0, z1], pk, pk, 0, dz / lz, h / lz, rc), c: rc });
  roofs.push({ s: B.quad([x1, y0, z0], [x0, y0, z0], pk, pk, 0, dz / lz, -h / lz, rc), c: rc });
  roofs.push({ s: B.quad([x1, y0, z1], [x1, y0, z0], pk, pk, h / lx, dx / lx, 0, rc), c: rc });
  roofs.push({ s: B.quad([x0, y0, z0], [x0, y0, z1], pk, pk, -h / lx, dx / lx, 0, rc), c: rc });
}
function pediment(rec, F, u0, u1, yb, h, d0, d1, trimCol, roofCol, broken) {   // a gable front over a portico; broken leaves the middle open for a crest
  F.box(u0 - .1, u1 + .1, yb - .16, yb, d0, d1 + .1, trimCol);
  if (broken) {
    const um = (u0 + u1) / 2, gap = (u1 - u0) * .18, w = (u1 - u0) / 2 - gap, st = 3;
    for (let k = 0; k < st; k++) {
      const y0 = yb + k * (h / st), y1 = yb + (k + 1) * (h / st), f0 = k / st;
      F.box(u0 + f0 * w * .72, um - gap, y0, y1, d0, d1 + .05, roofCol, roofs);
      F.box(um + gap, u1 - f0 * w * .72, y0, y1, d0, d1 + .05, roofCol, roofs);
    }
    F.box(um - gap * .65, um + gap * .65, yb, yb + h * .95, d0 + .08, d1 + .04, trimCol);
    return;
  }
  const x0 = rec.i0, x1 = x0 + rec.w, z0 = rec.j0, z1 = z0 + rec.d;
  if (F.f === 'E') gableRoof(x1 + d0, yb, u0, x1 + d1, u1, h, 'x', roofCol, trimCol, .08, trimCol);
  else if (F.f === 'W') gableRoof(x0 - d1, yb, u0, x0 - d0, u1, h, 'x', roofCol, trimCol, .08, trimCol);
  else if (F.f === 'S') gableRoof(u0, yb, z1 + d0, u1, z1 + d1, h, 'z', roofCol, trimCol, .08, trimCol);
  else gableRoof(u0, yb, z0 - d1, u1, z0 - d0, h, 'z', roofCol, trimCol, .08, trimCol);
}
function windowsLancet(rec, o, opts) {   // tall narrow windows on every floor, drip-hoods above the upper ones
  opts = opts || {};
  const fh = opts.fh || 1.5, ww = opts.ww || .44, gap = opts.gap || .76;
  const hc = opts.hoodCol || PAL.limestone, hf = opts.hoodFloor == null ? 1 : opts.hoodFloor;
  onFaces(rec, o, opts.faces || 'NSEW', F => {
    const us = rowU(F.u0, F.u1, ww, gap, opts.pad == null ? .55 : opts.pad);
    for (let fl = 0; fl < rec.floors; fl++) {
      const yb = rec.y + fl * fh + fh * .24, yt = yb + fh * .56;
      for (const u of us) {
        if (fl === 0 && F.isDoor(u, u + ww)) continue;
        F.win(u, u + ww, yb, yt, o.tag);
        if (hc && fl >= hf && !F.inArt(u - .07, u + ww + .07)) {
          F.box(u - .06, u + ww + .06, yt + .02, yt + .12, 0, .1, hc);
          F.box(u + ww * .26, u + ww * .74, yt + .12, yt + .2, 0, .1, hc);
        }
      }
    }
  });
}
const STYLES = {};
function hall(name, i0, j0, w, d, floors, o) {
  o = o || {}; const y = lot(i0, j0, w, d, 1); if (y < 0) { console.warn('no room for', name); return null; }
  // (integration) the world has one random stream: a styled hall draws from it exactly what the plain hall drew (its brick, two numbers a window),
  // and its own windows take their numbers from a local hash, so nothing later in the world (colours, trees, lit windows) moves
  const fh = 1.5, H = floors * fh, picked = o.col ? null : pick(BRICK), wall = o.wall || o.col || picked;
  B.box(i0, y, j0, i0 + w, y + .8, j0 + d, o.base || col.base);
  B.box(i0, y + .8, j0, i0 + w, y + H, j0 + d, wall);
  if (!o.noRoof) B.box(i0 - .15, y + H, j0 - .15, i0 + w + .15, y + H + .3, j0 + d + .15, o.roof || col.slab, roofs);
  if (o.noWin) { _winDry = true; windowsOn(i0, y, j0, i0 + w, j0 + d, floors, fh, o.tag); _winDry = false; } else windowsOn(i0, y, j0, i0 + w, j0 + d, floors, fh, o.tag);
  const rec = { name: name, x: i0 + w / 2, y: y, z: j0 + d / 2, top: y + H, i0: i0, j0: j0, w: w, d: d, floors: floors };
  (LF.halls = LF.halls || []).push(rec);   // (art round) a registry of the halls and shops, so pictures can find their walls
  if (o.style && STYLES[o.style]) { let k = 0; _winRnd = () => hash2(i0 * 131 + (k++), j0 * 17 + 7); STYLES[o.style](rec, o); _winRnd = null; }
  return rec;
}
// Collegiate Gothic (north hall). Deep elements: N face (three buttresses), E and W (corner piers), the roof. S face: nothing inside the mural's span.
STYLES.gothic = function styleGothic(rec, o) {
  const x0 = rec.i0, x1 = x0 + rec.w, z0 = rec.j0, z1 = z0 + rec.d, y = rec.y, top = rec.top;
  const ls = PAL.limestone, sl = PAL.slate;
  // a steep dark slate roof with a limestone ridge, and three cross-gables (two right through, the middle one on the north side only)
  B.box(x0 - .14, top, z0 - .14, x1 + .14, top + .16, z1 + .14, ls);
  gableRoof(x0, top + .16, z0, x1, z1, 1.85, 'x', sl, PAL.darkBrick, .22, ls);
  for (const cx of [x0 + 1.9, x1 - 1.9]) gableRoof(cx - .85, top + .16, z0 - .06, cx + .85, z1 + .06, 1.55, 'z', sl, ls, .1, ls);
  gableRoof(rec.x - .95, top + .16, z0 - .08, rec.x + .95, rec.z, 1.65, 'z', sl, ls, .1, ls);
  for (const fx of [x0 - .22, x1 - .02]) B.box(fx, top + 1.95, rec.z - .13, fx + .24, top + 2.55, rec.z + .13, ls);   // finials at the ridge's ends
  // corner piers with pinnacles (on the south side they stand out 0.12, outside the mural)
  for (const [cx, cz, sx, sz] of [[x0, z0, -1, -1], [x1, z0, 1, -1], [x0, z1, -1, 1], [x1, z1, 1, 1]]) {
    const px = sx < 0 ? cx - .2 : cx - .08, pz = sz < 0 ? cz - .2 : cz - .16;
    const ex = sx < 0 ? cx + .08 : cx + .2, ez = sz < 0 ? cz + .08 : cz + .12;
    B.box(px, y, pz, ex, top + .92, ez, ls);
    B.box((px + ex) / 2 - .09, top + .92, (pz + ez) / 2 - .09, (px + ex) / 2 + .09, top + 1.24, (pz + ez) / 2 + .09, sl);
  }
  // stepped buttresses with pinnacles on the north face, between the lancets
  onFaces(rec, o, 'N', F => {
    for (const bx of [rec.x - 2.4, rec.x, rec.x + 2.4]) {
      F.box(bx - .14, bx + .14, y, y + 3, 0, .3, ls);
      F.box(bx - .12, bx + .12, y + 3, top + .82, 0, .2, ls);
      F.box(bx - .08, bx + .08, top + .82, top + 1.12, .02, .18, sl);
    }
  }, true);
  onFaces(rec, o, 'NSEW', F => {   // stringcourses (the south face's split round the mural)
    F.belt(y + .78, y + .94, .1, ls);
    F.belt(y + 3, y + 3.14, .1, ls);
    F.belt(top - .18, top, .12, ls);
  });
  windowsLancet(rec, o, { ww: .44, gap: .76, hoodCol: ls, hoodFloor: 1 });
};
// Neoclassical (west hall). Deep elements: E face (the portico and its pediment), the cornice on N, S and E. W face: flat inside the mural's span.
STYLES.neoclassical = function styleNeoclassical(rec, o) {
  const x0 = rec.i0, x1 = x0 + rec.w, z0 = rec.j0, z1 = z0 + rec.d, y = rec.y, top = rec.top;
  const ls = PAL.limestone, sl = PAL.slate;
  // a dark roof deck inside a pale parapet
  B.box(x0, top, z0, x1, top + .16, z1, sl, roofs);
  B.box(x0, top + .16, z0, x1, top + .46, z0 + .2, ls);
  B.box(x0, top + .16, z1 - .2, x1, top + .46, z1, ls);
  B.box(x0, top + .16, z0 + .2, x0 + .2, top + .46, z1 - .2, ls);
  B.box(x1 - .2, top + .16, z0 + .2, x1, top + .46, z1 - .2, ls);
  // a low saucer dome at the roof's centre
  B.box(rec.x - .95, top + .16, rec.z - .95, rec.x + .95, top + .48, rec.z + .95, ls);
  steppedRoof(rec.x - .95, top + .48, rec.z - .95, rec.x + .95, rec.z + .95, 2, .3, sl, 0);
  B.box(rec.x - .2, top + 1.08, rec.z - .2, rec.x + .2, top + 1.34, rec.z + .2, ls);
  // the pedimented four-column portico on the east face (a 0.34 step, 0.85 out)
  onFaces(rec, o, 'E', F => {
    const p0 = rec.z - 2.3, p1 = rec.z + 2.3;
    F.box(p0 - .1, p1 + .1, y, y + .34, 0, .9, ls);
    F.box(p0 + .2, p1 - .2, y + .34, top - .44, 0, .02, PAL.shadow);
    for (const cz of [rec.z - 2.12, rec.z - .76, rec.z + .76, rec.z + 2.12]) {
      F.box(cz - .17, cz + .17, y + .34, y + .54, .5, .84, ls);
      F.box(cz - .12, cz + .12, y + .54, top - .64, .55, .79, ls);
      F.box(cz - .18, cz + .18, top - .64, top - .44, .49, .85, ls);
    }
    F.box(p0 - .08, p1 + .08, top - .44, top, 0, .88, ls);
    pediment(rec, F, p0, p1, top, .85, 0, .85, ls, sl, false);
  }, true);
  // cornice, water-table, corner pilasters, and a strict rhythm of windows with sills and lintels
  onFaces(rec, o, 'NSEW', F => {
    F.belt(y + .76, y + .9, .09, ls);
    F.belt(top - .12, top + .14, F.isArt ? .1 : .22, ls, F.isArt ? .08 : .22);
    for (const pu of [F.u0, F.u1 - .22]) if (!F.inArt(pu, pu + .22)) F.box(pu, pu + .22, y + .8, top - .12, 0, .08, ls);
    const us = rowU(F.u0, F.u1, .52, 1, F.len > 4 ? .55 : .45);
    for (let fl = 0; fl < rec.floors; fl++) {
      const yb = y + fl * 1.5 + .48, yt = yb + .72;
      for (const u of us) {
        if (fl === 0 && F.isDoor(u, u + .52)) continue;
        F.win(u, u + .52, yb, yt, o.tag);
        if (!F.inArt(u - .06, u + .58)) {
          F.box(u - .05, u + .57, yb - .09, yb, 0, .09, ls);
          F.box(u - .05, u + .57, yt, yt + .12, 0, .09, ls);
        }
      }
    }
  });
};
function windowsRibbon(rec, o, opts) {   // horizontal bands of small panes on a dark backing strip; the strip splits round a picture
  opts = opts || {};
  const fh = opts.fh || 1.5, ww = opts.ww || .65, gap = opts.gap || .1;
  const f0 = opts.fromFloor == null ? 0 : opts.fromFloor;
  const f1 = opts.toFloor == null ? rec.floors - 1 : opts.toFloor;
  const yOff = opts.yOff == null ? .54 : opts.yOff, wh = opts.wh || .62;
  const off = opts.off == null ? .03 : opts.off;
  onFaces(rec, o, opts.faces || 'NSEW', F => {
    const sp = opts.span && opts.span[F.f], u0 = sp ? sp[0] : F.u0 + .35, u1 = sp ? sp[1] : F.u1 - .35;
    const us = rowU(u0, u1, ww, gap, 0);
    if (!us.length) return;
    const b0 = us[0] - .06, b1 = us[us.length - 1] + ww + .06;
    for (let fl = f0; fl <= f1; fl++) {
      const yb = rec.y + fl * fh + yOff, yt = yb + wh;
      if (opts.bandCol) {
        const ay = opts.artY && opts.artY[F.f];
        const hitArt = F.artSpan && (!ay || (yt > ay[0] && yb < ay[1]));
        if (!hitArt) F.box(b0, b1, yb - .04, yt + .04, 0, .018, opts.bandCol);
        else {
          if (F.artSpan[0] > b0 + .1) F.box(b0, Math.min(b1, F.artSpan[0]), yb - .04, yt + .04, 0, .018, opts.bandCol);
          if (b1 > F.artSpan[1] + .1) F.box(Math.max(b0, F.artSpan[1]), b1, yb - .04, yt + .04, 0, .018, opts.bandCol);
        }
      }
      for (const u of us) {
        if (fl === 0 && F.isDoor(u, u + ww)) continue;
        F.win(u, u + ww, yb, yt, opts.tag == null ? o.tag : opts.tag, off);
      }
    }
  });
}
function windowsCurtain(rec, o, opts) {   // large glazed bays, floor to ceiling
  opts = opts || {};
  const fh = opts.fh || 1.5, ww = opts.ww || .86, gap = opts.gap || .18;
  const f0 = opts.fromFloor == null ? 0 : opts.fromFloor;
  const f1 = opts.toFloor == null ? rec.floors - 1 : opts.toFloor;
  const yOff = opts.yOff == null ? .22 : opts.yOff, wh = opts.wh || fh * .68;
  onFaces(rec, o, opts.faces || 'NSEW', F => {
    const sp = opts.span && opts.span[F.f], u0 = sp ? sp[0] : F.u0 + .45, u1 = sp ? sp[1] : F.u1 - .45;
    const off = (opts.offMap && opts.offMap[F.f] != null) ? opts.offMap[F.f] : (opts.off == null ? .03 : opts.off);
    const us = rowU(u0, u1, ww, gap, 0);
    for (let fl = f0; fl <= f1; fl++) {
      const yb = rec.y + fl * fh + yOff, yt = yb + wh;
      for (const u of us) {
        if (fl === 0 && F.isDoor(u, u + ww)) continue;
        F.win(u, u + ww, yb, yt, opts.tag == null ? o.tag : opts.tag, off);
      }
    }
  });
}
// Modern, after the ECEB at UIUC (hall w1). Deep elements: the solar canopy over the roof, sun-shade ledges high on the S face. The S poster's span is flat to y + 2.85.
STYLES.eceb = function styleECEB(rec, o) {
  const x0 = rec.i0, x1 = x0 + rec.w, z0 = rec.j0, z1 = z0 + rec.d, y = rec.y, top = rec.top;
  const g0 = x0 + 1.8, g1 = x1 - 1.8, mt = PAL.metal, gl = PAL.glass;
  B.box(x0 - .1, top, z0 - .1, x1 + .1, top + .22, z1 + .1, col.slab, roofs);
  // the net-zero solar canopy, 1.1 above the roof on six slim struts, with a silver frame and grid
  const cy = top + 1.1, cx0 = x0 - .32, cx1 = x1 + .32, cz0 = z0 - .26, cz1 = z1 + .26;
  for (const sx of [x0 + .7, rec.x, x1 - .7]) for (const sz of [z0 + .45, z1 - .45])
    B.box(sx - .09, top + .22, sz - .09, sx + .09, cy, sz + .09, mt);
  B.box(cx0, cy, cz0, cx1, cy + .14, cz1, PAL.solar, roofs);
  B.box(cx0, cy + .14, cz0, cx1, cy + .19, cz0 + .13, mt);
  B.box(cx0, cy + .14, cz1 - .13, cx1, cy + .19, cz1, mt);
  B.box(cx0, cy + .14, cz0 + .13, cx0 + .13, cy + .19, cz1 - .13, mt);
  B.box(cx1 - .13, cy + .14, cz0 + .13, cx1, cy + .19, cz1 - .13, mt);
  B.box(cx0 + .13, cy + .14, rec.z - .05, cx1 - .13, cy + .18, rec.z + .05, mt);
  for (const gx of [g0, rec.x, g1]) B.box(gx - .05, cy + .14, cz0 + .13, gx + .05, cy + .18, cz1 - .13, mt);
  // a dark glass centre bay on N and S between brick end wings
  onFaces(rec, o, 'NS', F => {
    F.box(g0 - .1, g0 + .06, y + .8, top, 0, .14, mt);
    F.box(g1 - .06, g1 + .1, y + .8, top, 0, .14, mt);
    if (F.f === 'N') {
      F.box(g0, g1, y + .8, top, 0, .018, gl);
      for (const sy of [1.45, 2.95, 4.45]) F.box(g0, g1, y + sy, y + sy + .12, 0, .1, mt);
    } else {
      F.box(g0, g1, y + 2.85, top, 0, .018, gl);
      F.box(g0, 59.1, y + .8, y + 2.85, 0, .018, gl);
      F.box(60.9, g1, y + .8, y + 2.85, 0, .018, gl);
      for (const sy of [2.95, 4.45]) F.box(g0 - .05, g1 + .05, y + sy, y + sy + .14, 0, .26, mt);   // sun-shade ledges, all above the poster
      F.box(g0 - .05, g1 + .05, top - .14, top, 0, .22, mt);
    }
  });
  windowsCurtain(rec, o, { faces: 'NS', span: { N: [g0 + .12, g1 - .12], S: [g0 + .12, g1 - .12] }, ww: .9, gap: .16 });
  windowsCurtain(rec, o, { faces: 'EW', ww: .65, gap: .65, yOff: .42, wh: .76 });
};
// Modern, after the Flex Lab at Purdue (hall w2). Deep elements: the upper floors stand 0.45 out on W and N, with fins; fins on S. E face: no cantilever, the poster's span flat to y + 2.94.
STYLES.flexlab = function styleFlexLab(rec, o) {
  const x0 = rec.i0, x1 = x0 + rec.w, z0 = rec.j0, z1 = z0 + rec.d, y = rec.y, top = rec.top;
  const mt = PAL.metal, gl = PAL.glass, c = .45;
  B.box(x0 - c, y + 1.5, z0 - c, x0, top, z1, gl);
  B.box(x0, y + 1.5, z0 - c, x1, top, z0, gl);
  B.box(x0, y + 1.5, z1, x1, top, z1 + .018, gl);
  // the pale frame under the overhang and at mid-height
  B.box(x0 - c - .03, y + 1.46, z0 - c - .03, x0 + .02, y + 1.64, z1 + .05, mt);
  B.box(x0 + .02, y + 1.46, z0 - c - .03, x1, y + 1.64, z0 + .02, mt);
  B.box(x0 + .02, y + 1.46, z1, x1, y + 1.64, z1 + .05, mt);
  B.box(x0 - c - .03, y + 2.94, z0 - c - .03, x1 + .05, y + 3.08, z1 + .05, mt);
  // the roof slab over the overhang, with a pale fascia
  B.box(x0 - c - .04, top, z0 - c - .04, x1 + .08, top + .22, z1 + .08, col.slab, roofs);
  B.box(x0 - c - .06, top - .12, z0 - c - .06, x1 + .08, top + .08, z0 - c + .08, mt);
  B.box(x0 - c - .06, top - .12, z1 - .06, x1 + .08, top + .08, z1 + .1, mt);
  B.box(x0 - c - .06, top - .12, z0 - c + .08, x0 - c + .08, top + .08, z1 - .06, mt);
  // the louvred penthouse
  const px0 = x0 + 1.1, px1 = x1 - 1, pz0 = z0 + .9, pz1 = z1 - 1.1;
  B.box(px0, top + .22, pz0, px1, top + 1.04, pz1, mt, roofs);
  for (const ly of [.4, .68]) B.box(px0 - .03, top + ly, pz0 - .03, px1 + .03, top + ly + .12, pz1 + .03, PAL.shadow);
  // vertical fins (on E only two, outside the poster)
  onFaces(rec, o, 'WNSE', F => {
    if (F.f === 'E') {
      for (const fz of [z0 + .55, z1 - .55]) F.box(fz - .06, fz + .06, y + 1.5, top + .2, 0, .18, PAL.limestone);
      return;
    }
    const d0 = F.f === 'S' ? .02 : c, u0 = F.f === 'S' ? F.u0 + .5 : F.u0 - c + .12;
    for (const u of rowU(u0, F.u1 - .12, .12, 1.05, 0)) F.box(u, u + .12, y + 1.5, top + .2, d0, d0 + .2, PAL.limestone);
  });
  windowsCurtain(rec, o, { fromFloor: 0, toFloor: 0, ww: .8, gap: .62, yOff: .36, wh: .84 });
  windowsCurtain(rec, o, {
    fromFloor: 1, ww: .88, gap: .18,
    offMap: { W: c + .03, N: c + .03, S: .04, E: .03 },
    span: { W: [z0 - .22, z1 - .25], N: [x0 - .22, x1 - .25], S: [x0 + .32, x1 - .32], E: [z0 + .32, z1 - .32] }
  });
};
// Bauhaus (the studio). Deep elements: the roof slab's 0.35 overhang, pilotis at the ground on S, W and N, floor slabs round the glazed stair corner at the E end.
// The S door (x 60.3–62.5) and the N mural (x 60.55–63.45) are clear. The young man's window is the top-floor S pane centred at x 61.975.
STYLES.bauhaus = function styleBauhaus(rec, o) {
  const x0 = rec.i0, x1 = x0 + rec.w, z0 = rec.j0, z1 = z0 + rec.d, y = rec.y, top = rec.top;
  const wh = PAL.white, gl = PAL.glass, sh = PAL.shadow, sx = x1 - 1.3;
  B.box(x0 - .35, top, z0 - .35, x1 + .35, top + .18, z1 + .35, wh);
  B.box(x0 - .16, top + .18, z0 - .16, x1 + .16, top + .24, z1 + .16, PAL.slate, roofs);
  B.box(x1 - 2.1, top + .18, z0 + .45, x1 - .15, top + 1.14, z1 - .45, wh);
  B.box(x1 - 2.25, top + 1.14, z0 + .3, x1, top + 1.26, z1 - .3, PAL.slate, roofs);
  // the dark ground-floor band
  B.box(x0 - .018, y + .8, z0, x0, y + 1.5, z1, sh);
  B.box(x0, y + .8, z1, 60.3, y + 1.5, z1 + .018, sh);
  B.box(62.5, y + .8, z1, sx, y + 1.5, z1 + .018, sh);
  B.box(x0, y + .8, z0 - .018, 60.55, y + 1.5, z0, sh);
  B.box(63.45, y + .8, z0 - .018, sx, y + 1.5, z0, sh);
  // slender white pilotis
  for (const px of [x0 + .25, 59.85, 62.85, 64.45]) B.box(px - .1, y, z1, px + .1, y + 1.52, z1 + .2, wh);
  for (const pz of [z0 + .3, rec.z, z1 - .3]) B.box(x0 - .2, y, pz - .1, x0, y + 1.52, pz + .1, wh);
  for (const px of [x0 + .25, 59.9, 64.0, x1 - .25]) B.box(px - .1, y, z0 - .16, px + .1, y + 1.52, z0, wh);
  // the glazed stair corner at the east end, white floor slabs wrapping it
  B.box(sx, y + .8, z0 - .025, x1 + .025, top - .16, z1 + .025, gl);
  for (let fl = 1; fl <= 3; fl++)
    B.box(sx - .06, y + fl * 1.5 - .06, z0 - .14, x1 + .15, y + fl * 1.5 + .06, z1 + .14, wh);
  onFaces(rec, o, 'ENS', F => {   // the stair corner's panes sit a little lower than the top ribbon, so a ribbon pane stays the highest south 'studio' window
    const us = F.f === 'E' ? rowU(z0 + .35, z1 - .35, .86, .16, 0) : [sx + .15];
    const ww = F.f === 'E' ? .86 : .98;
    for (let fl = 0; fl < rec.floors; fl++) {
      const yb = y + fl * 1.5 + .45, yt = yb + .62;
      for (const u of us) F.win(u, u + ww, yb, yt, o.tag, .045);
    }
  });
  windowsRibbon(rec, o, {
    faces: 'NSW', fromFloor: 1, ww: .65, gap: .1, yOff: .54, wh: .62, bandCol: gl,
    span: { S: [58.55, 64.65], N: [58.55, 64.65], W: [z0 + .35, z1 - .35] },
    artY: { N: [y + 1.3, y + 5.0] }
  });
  onFaces(rec, o, 'NSW', F => {   // ground-floor windows, clear of the door
    const us = F.f === 'W' ? [z0 + .9, z1 - 1.7] : [58.6, 63.15];
    for (const u of us) if (!F.isDoor(u, u + .85)) F.win(u, u + .85, y + .45, y + 1.22, o.tag, .03);
  });
};
// Modern (the rec centre): a clerestory monitor on the roof and piers. The N face (the gym's door, the mural) is flat but for corner piers.
STYLES.recmodern = function styleRecModern(rec, o) {
  const x0 = rec.i0, x1 = x0 + rec.w, z0 = rec.j0, z1 = z0 + rec.d, y = rec.y, top = rec.top;
  const ls = PAL.limestone, mt = PAL.metal, sl = PAL.slate;
  B.box(x0 - .14, top, z0, x1 + .14, top + .22, z1 + .16, col.slab, roofs);
  B.box(x0 - .14, top + .22, z1 - .06, x1 + .14, top + .38, z1 + .16, sl);
  B.box(x0 - .14, top + .22, z0, x0 + .06, top + .38, z1 - .06, sl);
  B.box(x1 - .06, top + .22, z0, x1 + .14, top + .38, z1 - .06, sl);
  B.box(x0 - .14, top + .22, z0 - .12, x0 + .65, top + .38, z0 + .06, sl);
  B.box(x1 - .65, top + .22, z0 - .12, x1 + .14, top + .38, z0 + .06, sl);
  // the roof monitor, set back 1.65 from the north edge, with four pale ribs and 'rec' panes that glow at night
  const mx0 = x0 + 1.1, mx1 = x1 - 1.1, mz0 = z0 + 1.65, mz1 = z1 - 1.65;
  B.box(mx0, top + .22, mz0, mx1, top + 1.18, mz1, PAL.glass);
  B.box(mx0 - .25, top + 1.18, mz0 - .25, mx1 + .25, top + 1.36, mz1 + .25, sl, roofs);
  for (const rx of [mx0 + .15, x0 + 3.4, x1 - 3.4, mx1 - .15])
    B.box(rx - .11, top + .22, mz0 - .14, rx + .11, top + 1.4, mz1 + .14, mt);
  for (const u of rowU(mx0 + .35, mx1 - .35, .95, .25, 0)) {
    win([u, top + .42, mz1 + .03], [u + .95, top + .42, mz1 + .03], [u + .95, top + 1.04, mz1 + .03], [u, top + 1.04, mz1 + .03], 0, 1, o.tag);
    win([u + .95, top + .42, mz0 - .03], [u, top + .42, mz0 - .03], [u, top + 1.04, mz0 - .03], [u + .95, top + 1.04, mz0 - .03], 0, -1, o.tag);
  }
  onFaces(rec, o, 'NSEW', F => {
    if (F.f === 'N') {
      F.box(F.u0, F.u0 + .36, y, top + .22, 0, .14, ls);
      F.box(F.u1 - .36, F.u1, y, top + .22, 0, .14, ls);
      return;
    }
    const ps = F.f === 'S' ? [x0 + .17, 74.11, 77.89, x1 - .17] : [z0 + .17, rec.z, z1 - .17];
    for (const p of ps) F.box(p - .15, p + .15, y, top + .28, 0, .24, ls);
    for (const sy of [1.45, 2.95]) F.box(F.u0 + .1, F.u1 - .1, y + sy, y + sy + .16, 0, .05, PAL.shadow);
  });
  windowsCurtain(rec, o, { faces: 'NSEW', ww: .86, gap: .4, yOff: .28, wh: .94 });
};
// Downtown Lafayette. Which shop gets what: keyed by "i,j". The picture spans are the murals and posters hung on those faces.
const SHOP_OPTS = {
  '133,81': { style: 'italianate', noRoof: 1, front: 'S', art: 'SW', artSpan: { S: [133.6, 136.4], W: [82.25, 83.75] } },
  '138,81': { style: 'italianate', noRoof: 1, front: 'S', art: 'S', artSpan: { S: [139.25, 140.75] } },
  '119,92': { style: 'italianate', noRoof: 1, front: 'N', art: 'N', artSpan: { N: [119.8, 122.2] } },
  '125,92': { style: 'italianate', noRoof: 1, front: 'N', art: 'N', artSpan: { N: [125, 129] } },   // the bar: its whole street face stays flat
  '146,92': { style: 'italianate', noRoof: 1, front: 'N', art: 'N', artSpan: { N: [146.8, 149.2] } },
  '138,76': { style: 'italianate', noRoof: 1, front: 'N', art: 'N', artSpan: { N: [139.25, 140.75] } },
  '133,76': { style: 'italianate', noRoof: 1, front: 'N' },
  '125,97': { name: 'church', style: 'church', noRoof: 1, noWin: 1, wall: PAL.darkBrick, base: PAL.limestone }
};
// Italianate shopfronts: everything deep is at the roofline (cornice, brackets, a stepped nameplate over the street face). Picture faces get no hoods.
STYLES.italianate = function styleItalianate(rec, o) {
  const x0 = rec.i0, x1 = x0 + rec.w, z0 = rec.j0, z1 = z0 + rec.d, y = rec.y, top = rec.top;
  const tc = hash2(rec.i0, rec.j0) > .5 ? PAL.iron : PAL.limestone;
  B.box(x0 - .04, top, z0 - .04, x1 + .04, top + .16, z1 + .04, tc);
  B.box(x0 - .26, top + .16, z0 - .26, x1 + .26, top + .4, z1 + .26, tc, roofs);
  B.box(x0 + .15, top + .4, z0 + .15, x1 - .15, top + .46, z1 - .15, PAL.slate, roofs);
  onFaces(rec, o, o.front || 'S', F => {
    const um = (F.u0 + F.u1) / 2;
    for (const du of [-1.62, -.56, .56, 1.62]) F.box(um + du - .08, um + du + .08, top, top + .16, .04, .22, tc);
    F.box(um - 1.05, um + 1.05, top + .4, top + .76, -.12, .12, tc);
    F.box(um - .55, um + .55, top + .76, top + 1.02, -.1, .12, tc);
    for (const cu of [F.u0 - .06, F.u1 - .2]) F.box(cu, cu + .26, top + .4, top + .74, -.04, .22, tc);
  });
  // slim corner piers, left off wherever a picture span reaches the corner
  const sp = o.artSpan || {}, has = (f, u) => !!(sp[f] && u >= sp[f][0] - .05 && u <= sp[f][1] + .05);
  for (const [cx, cz, sx, sz] of [[x0, z0, -1, -1], [x1, z0, 1, -1], [x0, z1, -1, 1], [x1, z1, 1, 1]]) {
    const dx = has(sx < 0 ? 'W' : 'E', cz) ? 0 : .1, dz = has(sz < 0 ? 'N' : 'S', cx) ? 0 : .1;
    if (!dx && !dz) continue;
    B.box(sx < 0 ? cx - dx : cx - .24, y, sz < 0 ? cz - dz : cz - .24,
      sx < 0 ? cx + .24 : cx + dx, top, sz < 0 ? cz + .24 : cz + dz, tc);
  }
  // a hood-mould over each upper window (the plain window grid: from 0.5 in, every 1.3)
  onFaces(rec, o, 'NSEW', F => {
    for (let fl = 1; fl < rec.floors; fl++) {
      const yt = y + fl * 1.5 + 1.17;
      for (let u = F.u0 + .5; u + .6 <= F.u1 - .3; u += 1.3)
        F.box(u - .06, u + .66, yt + .02, yt + .15, 0, .09, tc);
    }
  }, true);
};
// Gothic Revival, after St. Mary's on Columbia Street: the shop at (125, 97), fronting east onto the paving by the courthouse. Relief stays within 0.26.
STYLES.church = function styleChurch(rec, o) {
  const x0 = rec.i0, x1 = x0 + rec.w, z0 = rec.j0, z1 = z0 + rec.d, y = rec.y, top = rec.top;
  const ls = PAL.limestone, sl = PAL.slate, br = PAL.darkBrick;
  B.box(x0 - .14, top, z0 - .14, x1 + .14, top + .16, z1 + .14, ls);
  gableRoof(x0, top + .16, z0, x1, z1, 2.3, 'x', sl, br, .22, ls);
  B.box(x1 + .05, top + 2.42, rec.z - .08, x1 + .22, top + 3.25, rec.z + .08, ls);   // the cross on the east gable
  B.box(x1 + .05, top + 2.86, rec.z - .28, x1 + .22, top + 3.0, rec.z + .28, ls);
  // the south-east corner tower, its belfry and spire
  const tx0 = x1 - 1.55, tx1 = x1 + .05, tz0 = z1 - 1.55, tz1 = z1 + .05, ty = top + 3.2;
  B.box(tx0, top, tz0, tx1, ty, tz1, br);
  for (const [cx, cz] of [[tx0, tz0], [tx1, tz0], [tx0, tz1], [tx1, tz1]]) {
    B.box(cx - .08, top, cz - .08, cx + .08, ty + .5, cz + .08, ls);
    B.box(cx - .05, ty + .5, cz - .05, cx + .05, ty + .72, cz + .05, sl);
  }
  for (const by of [top + 1.35, ty - .16]) B.box(tx0 - .08, by, tz0 - .08, tx1 + .08, by + .16, tz1 + .08, ls);
  B.box(tx0 + .42, top + 1.65, tz0 - .03, tx1 - .42, ty - .32, tz1 + .03, PAL.shadow);
  B.box(tx0 - .03, top + 1.65, tz0 + .42, tx1 + .03, ty - .32, tz1 - .42, PAL.shadow);
  spire(tx0 + .06, ty, tz0 + .06, tx1 - .06, tz1 - .06, 3.6, sl);
  B.box((tx0 + tx1) / 2 - .07, ty + 3.55, (tz0 + tz1) / 2 - .07, (tx0 + tx1) / 2 + .07, ty + 4.7, (tz0 + tz1) / 2 + .07, ls);
  // buttresses at the corners (pinnacles on three) and mid-wall on N, W and S; belts
  for (const [cx, cz, sx, sz, pin] of [[x0, z0, -1, -1, 1], [x1, z0, 1, -1, 1], [x0, z1, -1, 1, 1], [x1, z1, 1, 1, 0]]) {
    B.box(sx < 0 ? cx - .24 : cx - .04, y, sz < 0 ? cz - .24 : cz - .04,
      sx < 0 ? cx + .04 : cx + .24, top + (pin ? .65 : 0), sz < 0 ? cz + .04 : cz + .24, ls);
    if (pin) B.box(sx < 0 ? cx - .17 : cx + .03, top + .65, sz < 0 ? cz - .17 : cz + .03,
      sx < 0 ? cx - .03 : cx + .17, top + .92, sz < 0 ? cz - .03 : cz + .17, sl);
  }
  onFaces(rec, o, 'NSEW', F => {
    F.belt(y + .78, y + .92, .1, ls);
    F.belt(top - .16, top, .1, ls);
    if (F.f !== 'E') {
      const um = (F.u0 + F.u1) / 2;
      F.box(um - .12, um + .12, y, y + 3, 0, .26, ls);
      F.box(um - .1, um + .1, y + 3, top, 0, .18, ls);
    }
  });
  // the east front: the portal (trim only) and the rose window above it
  onFaces(rec, o, 'E', F => {
    const pz = z0 + 1.35;
    F.box(pz - .52, pz + .52, y, y + 1.9, 0, .05, PAL.shadow);
    F.box(pz - .7, pz - .5, y, y + 1.95, 0, .24, ls);
    F.box(pz + .5, pz + .7, y, y + 1.95, 0, .24, ls);
    F.box(pz - .76, pz + .76, y + 1.95, y + 2.25, 0, .26, ls);
    F.box(pz - .44, pz + .44, y + 2.25, y + 2.58, 0, .24, ls);
    F.box(pz - .56, pz + .56, y + 3.42, y + 4.54, 0, .018, ls);
    F.win(pz - .42, pz + .42, y + 3.56, y + 4.4, o.tag);
    for (let fl = 1; fl < rec.floors; fl++) {
      const yb = y + fl * 1.5 + .34, yt = yb + .84;
      F.win(z1 - 1.0, z1 - .56, yb, yt, o.tag);
      F.box(z1 - 1.06, z1 - .5, yt + .02, yt + .15, 0, .1, ls);
    }
  });
  onFaces(rec, o, 'NWS', F => {
    const us = rowU(F.u0, F.u1, .44, 1, .65);
    for (let fl = 0; fl < rec.floors; fl++) {
      const yb = y + fl * 1.5 + .34, yt = yb + .84;
      for (const u of us) {
        F.win(u, u + .44, yb, yt, o.tag);
        if (fl >= 1) F.box(u - .06, u + .5, yt + .02, yt + .15, 0, .1, ls);
      }
    }
  });
};
// Baroque / Beaux-Arts, after the Tippecanoe County Courthouse: added round the old block, whose window grid and south clock stay.
function styleBaroqueCourthouse(y) {
  const rec = { i0: 134, j0: 91, w: 7, d: 7, x: 137.5, y: y, z: 94.5, top: y + 4.5, floors: 3 };
  const ls = PAL.limestone, sl = PAL.slate;
  B.box(133.92, y + .34, 90.92, 141.08, y + .46, 98.08, ls);
  // four pavilions: a low step, coupled columns, an entablature, a broken pediment
  // (integration, 4 Dec) On N and S the pavilions are engaged, 0.3 deep: people walk along both those faces within 0.6 of the wall
  // (life.js NPCR), and through a pavilion standing 0.68 out they waded shin-deep in its step and through its columns. E and W keep the full depth.
  onFaces(rec, null, 'NSEW', F => {
    const um = (F.u0 + F.u1) / 2, sh = F.f === 'N' || F.f === 'S';
    F.box(um - 1.8, um + 1.8, y, y + .34, 0, sh ? .3 : .68, ls);
    F.box(um - .92, um + .92, y + .34, y + 4.2, 0, .016, PAL.shadow);
    for (const du of [-1.54, -1.1, 1.1, 1.54]) {
      F.box(um + du - .1, um + du + .1, y + .34, y + 4.02, sh ? .08 : .36, sh ? .26 : .56, ls);
      F.box(um + du - .14, um + du + .14, y + 4.02, y + 4.2, sh ? .05 : .32, sh ? .29 : .6, ls);
    }
    F.box(um - 1.78, um + 1.78, y + 4.2, y + 4.9, 0, sh ? .34 : .64, ls);
    pediment(rec, F, um - 1.7, um + 1.7, y + 4.9, 1.05, 0, sh ? .32 : .62, ls, sl, true);
  });
  // quoins and slate mansards at the corners
  for (const [cx, cz, sx, sz] of [[134, 91, -1, -1], [141, 91, 1, -1], [134, 98, -1, 1], [141, 98, 1, 1]]) {
    B.box(sx < 0 ? cx - .09 : cx - .24, y, sz < 0 ? cz - .09 : cz - .24,
      sx < 0 ? cx + .24 : cx + .09, y + 4.5, sz < 0 ? cz + .24 : cz + .09, ls);
    const mx0 = sx < 0 ? 133.9 : 139.4, mz0 = sz < 0 ? 90.9 : 96.4;
    B.box(mx0, y + 4.9, mz0, mx0 + 1.7, y + 5.52, mz0 + 1.7, sl, roofs);
    B.box(mx0 + .3, y + 5.52, mz0 + .3, mx0 + 1.4, y + 5.95, mz0 + 1.4, sl, roofs);
    B.box(mx0 + .68, y + 5.95, mz0 + .68, mx0 + 1.02, y + 6.24, mz0 + 1.02, ls);
  }
  // the drum: rings, pilasters (the south clock's span left clear), clock faces on the other three sides
  B.box(135.88, y + 4.9, 92.88, 139.12, y + 5.14, 96.12, ls);
  B.box(135.84, y + 7.0, 92.84, 139.16, y + 7.22, 96.16, ls);
  for (const [cx, cz] of [[136, 93], [139, 93], [136, 96], [139, 96]])
    B.box(cx - .12, y + 5.14, cz - .12, cx + .12, y + 7.0, cz + .12, ls);
  for (const px of [136.62, 138.38]) {
    B.box(px - .08, y + 5.14, 92.9, px + .08, y + 7.0, 93.04, ls);
    B.box(px - .08, y + 5.14, 95.96, px + .08, y + 7.0, 96.1, ls);
  }
  for (const pz of [93.62, 95.38]) {
    B.box(135.9, y + 5.14, pz - .08, 136.04, y + 7.0, pz + .08, ls);
    B.box(138.96, y + 5.14, pz - .08, 139.1, y + 7.0, pz + .08, ls);
  }
  win([138, y + 5.6, 92.97], [137, y + 5.6, 92.97], [137, y + 6.6, 92.97], [138, y + 6.6, 92.97], 0, -1, 'clock');
  win([139.03, y + 5.6, 95], [139.03, y + 5.6, 94], [139.03, y + 6.6, 94], [139.03, y + 6.6, 95], 1, 0, 'clock');
  win([135.97, y + 5.6, 94], [135.97, y + 5.6, 95], [135.97, y + 6.6, 95], [135.97, y + 6.6, 94], -1, 0, 'clock');
  // ribs up the three green tiers of the dome
  for (const [x0, z0, x1, z1, y0, y1] of [
    [136.13, 93.13, 138.87, 95.87, y + 7.2, y + 8.04],
    [136.53, 93.53, 138.47, 95.47, y + 8.0, y + 8.74],
    [137.03, 94.03, 137.97, 94.97, y + 8.7, y + 9.62]
  ]) {
    B.box(137.42, y0, z0, 137.58, y1, z1, ls);
    B.box(x0, y0, 94.42, x1, y1, 94.58, ls);
  }
  // the lantern, its copper cap and the spirelet
  B.box(137.02, y + 9.6, 94.02, 137.98, y + 9.78, 94.98, ls);
  B.box(137.24, y + 9.78, 94.24, 137.76, y + 10.55, 94.76, PAL.shadow);
  for (const [px, pz] of [[137.08, 94.08], [137.78, 94.08], [137.08, 94.78], [137.78, 94.78]])
    B.box(px, y + 9.78, pz, px + .14, y + 10.55, pz + .14, ls);
  B.box(137, y + 10.55, 94, 138, y + 10.72, 95, ls);
  spire(137.08, y + 10.72, 94.08, 137.92, 94.92, .95, PAL.copper);
  B.box(137.44, y + 11.65, 94.44, 137.56, y + 12.55, 94.56, ls);
}
function polishBellTower(y) {   // limestone on the brick tower: a plinth, corner strips, belts that frame the clock storey, pinnacles and a needle
  const ls = PAL.limestone;
  B.box(77.82, y, 84.82, 80.18, y + .34, 87.18, ls);
  B.box(77.9, y + .34, 84.9, 80.1, y + 1.1, 87.1, ls);
  for (const [cx, cz] of [[78, 85], [80, 85], [78, 87], [80, 87]])
    B.box(cx - .12, y + 1.1, cz - .12, cx + .12, y + 15, cz + .12, ls);
  for (const hy of [4.8, 9.2, 12.6, 14.3]) B.box(77.88, y + hy, 84.88, 80.12, y + hy + .22, 87.12, ls);
  for (const [px, pz] of [[77.78, 84.78], [80.02, 84.78], [77.78, 87.02], [80.02, 87.02]])
    B.box(px, y + 15.6, pz, px + .2, y + 16.25, pz + .2, ls);
  B.box(78.82, y + 18.2, 85.82, 79.18, y + 18.7, 86.18, ls);
  B.box(78.93, y + 18.7, 85.93, 79.07, y + 20.6, 86.07, ls);
}
// ---- houses. A house style gets rec (the footprint, eave at y + 2.1) and o = { tag, front, rc, wall }: front is the street side, rc and wall the two colours the house drew.
function frontCorner(rec, front) {   // the street-side corner at the far end of the front (never the north-west corner, where the chimney is)
  const x0 = rec.i0, x1 = x0 + rec.w, z0 = rec.j0, z1 = z0 + rec.d;
  if (front === 'N') return { side: 'E', end: 0, cx: x1, cz: z0, sx: 1, sz: -1 };
  if (front === 'W') return { side: 'S', end: 0, cx: x0, cz: z1, sx: -1, sz: 1 };
  return { side: front === 'S' ? 'E' : 'S', end: 1, cx: x1, cz: z1, sx: 1, sz: 1 };
}
// A white modern cube: flat roof slab, ribbon and corner windows, one coloured door panel. Deep: the roof slab's 0.26 overhang, a 0.34 brow over the door.
STYLES.h_bauhaus = function styleHouseBauhaus(rec, o) {
  const x0 = rec.i0, x1 = x0 + rec.w, z0 = rec.j0, z1 = z0 + rec.d, y = rec.y, top = rec.top;
  const fr = o.front || 'S', c = frontCorner(rec, fr), wh = PAL.white, gl = PAL.glass;
  const accent = [C(0xb8382c), C(0x2d5488), C(0xc89628)][Math.floor(hash2(x0, z0) * 3) % 3];
  B.box(x0 - .02, y, z0 - .02, x1 + .02, y + .16, z1 + .02, PAL.shadow);
  B.box(x0 - .26, top, z0 - .26, x1 + .26, top + .16, z1 + .26, wh);
  B.box(x0 - .08, top + .16, z0 - .08, x1 + .08, top + .22, z1 + .08, PAL.slate, roofs);
  // a roof box at the south-east and a slim terrace rail, clear of the chimney
  const bx0 = x0 + rec.w * .48, bz0 = z0 + rec.d * .46;
  B.box(bx0, top + .16, bz0, x1 - .14, top + .74, z1 - .14, wh);
  B.box(bx0 - .05, top + .74, bz0 - .05, x1 - .09, top + .82, z1 - .09, PAL.slate, roofs);
  B.box(x0 + .16, top + .5, z1 - .2, bx0, top + .56, z1 - .14, PAL.metal);
  B.box(x0 + .14, top + .5, z0 + 1.15, x0 + .2, top + .56, z1 - .14, PAL.metal);
  for (const [rx, rz] of [[x0 + .17, z0 + 1.18], [x0 + .17, z1 - .17], [bx0 - .04, z1 - .17]])
    B.box(rx - .03, top + .22, rz - .03, rx + .03, top + .54, rz + .03, PAL.metal);
  B.box(c.cx - .05, y + .92, c.cz - .05, c.cx + .05, y + 1.68, c.cz + .05, wh);   // the mullion at the corner window
  onFaces(rec, o, 'NSEW', F => {
    const um = (F.u0 + F.u1) / 2, yb = y + .96, yt = y + 1.64;
    if (F.f === fr) {
      F.box(F.u0 + .22, F.u0 + .88, y + .16, y + 1.72, 0, .025, accent);
      F.box(F.u0 + .14, F.u0 + .96, y + 1.76, y + 1.88, 0, .34, wh);
      const a = um + .42, b = F.u1 - .06, p = (b - a - .08) / 2;
      F.box(a - .04, F.u1, yb - .04, yt + .04, 0, .016, gl);
      F.win(a, a + p, yb, yt, o.tag);
      F.win(a + p + .08, b, yb, yt, o.tag);
    } else if (F.f === c.side) {
      const a = c.end ? F.u1 - 1.24 : F.u0 + .06, b = c.end ? F.u1 - .06 : F.u0 + 1.24, p = (b - a - .08) / 2;
      F.box(c.end ? a - .04 : F.u0, c.end ? F.u1 : b + .04, yb - .04, yt + .04, 0, .016, gl);
      F.win(a, a + p, yb, yt, o.tag);
      F.win(a + p + .08, b, yb, yt, o.tag);
    } else {
      const us = rowU(F.u0 + .35, F.u1 - .35, .62, .08, 0);
      F.box(us[0] - .05, us[us.length - 1] + .67, yb - .04, yt + .04, 0, .016, gl);
      for (const u of us) F.win(u, u + .62, yb, yt, o.tag);
    }
  });
};
// An Arts and Crafts bungalow, as in New Chauncey: a low wide-eaved gable, knee brackets and rafter tails, an open front porch on tapered posts over stone piers.
STYLES.h_craftsman = function styleHouseCraftsman(rec, o) {
  const x0 = rec.i0, x1 = x0 + rec.w, z0 = rec.j0, z1 = z0 + rec.d, y = rec.y, top = rec.top;
  const fr = o.front || 'S', ns = fr === 'N' || fr === 'S', wd = col.wood, ls = PAL.limestone;
  B.box(x0 - .04, y, z0 - .04, x1 + .04, y + .28, z1 + .04, col.stone);
  gableRoof(x0, top, z0, x1, z1, .95, ns ? 'x' : 'z', o.rc, o.wall, .36, wd);
  onFaces(rec, o, ns ? 'EW' : 'NS', F => {
    for (const u of [F.u0 + .12, F.u1 - .24]) F.box(u, u + .12, top - .22, top, 0, .34, wd);
  });
  const back = { N: 'S', S: 'N', E: 'W', W: 'E' }[fr];
  onFaces(rec, o, back, F => {
    for (const u of rowU(F.u0 + .3, F.u1 - .3, .1, .7, 0)) F.box(u, u + .1, top - .1, top, 0, .34, wd);
  });
  onFaces(rec, o, fr, F => {   // the porch: an open frame, nothing before the middle of the wall
    F.box(F.u0 + .16, F.u1 - .16, y, y + .11, 0, .68, col.stone);
    for (const pu of [F.u0 + .34, F.u1 - .34]) {
      F.box(pu - .13, pu + .13, y + .11, y + .95, .38, .64, ls);
      F.box(pu - .075, pu + .075, y + .95, top + .04, .435, .585, wd);
      F.box(pu - .06, pu + .06, top - .1, top + .04, .56, .7, wd);
    }
    pediment(rec, F, F.u0 + .22, F.u1 - .22, top + .18, .72, -.7, .66, wd, o.rc, false);
  });
  onFaces(rec, o, 'NSEW', F => {
    const um = (F.u0 + F.u1) / 2, yb = y + .74, yt = y + 1.62;
    if (F.f === fr) {
      for (const [a, b] of [[F.u0 + .3, F.u0 + .8], [F.u1 - .8, F.u1 - .3]]) {
        F.win(a, b, yb, yt, o.tag);
        F.box(a - .06, b + .06, yt + .02, yt + .12, 0, .06, wd);
      }
    } else {
      F.win(um - .57, um - .05, yb, yt, o.tag);
      F.win(um + .05, um + .57, yb, yt, o.tag);
      F.box(um - .64, um + .64, yt + .02, yt + .12, 0, .07, wd);
    }
  });
};
// A Victorian house, as on Ninth Street Hill: a steep cross-gable, a corner turret with a spire, a slim porch, tall narrow windows under hoods.
STYLES.h_victorian = function styleHouseVictorian(rec, o) {
  const x0 = rec.i0, x1 = x0 + rec.w, z0 = rec.j0, z1 = z0 + rec.d, y = rec.y, top = rec.top;
  const fr = o.front || 'S', ns = fr === 'N' || fr === 'S', c = frontCorner(rec, fr), tr = PAL.white;
  B.box(x0 - .04, top - .12, z0 - .04, x1 + .04, top, z1 + .04, tr);
  for (const [cx, cz, sx, sz] of [[x0, z0, -1, -1], [x1, z0, 1, -1], [x0, z1, -1, 1], [x1, z1, 1, 1]]) {
    if (cx === c.cx && cz === c.cz) continue;
    B.box(sx < 0 ? cx - .04 : cx - .14, y, sz < 0 ? cz - .04 : cz - .14,
      sx < 0 ? cx + .14 : cx + .04, top, sz < 0 ? cz + .14 : cz + .04, tr);
  }
  gableRoof(x0, top, z0, x1, z1, 1.42, ns ? 'x' : 'z', o.rc, o.wall, .24, null);   // (integration) no pale ridge caps: from above they read as white crosses on the roofs
  if (ns) gableRoof(rec.x - 1.05, top, z0, rec.x + 1.05, z1, 1.32, 'z', o.rc, o.wall, .24, null);
  else gableRoof(x0, top, rec.z - 1.05, x1, rec.z + 1.05, 1.32, 'x', o.rc, o.wall, .24, null);
  for (const [fx, fz] of ns
    ? [[x0 - .22, rec.z], [x1 + .22, rec.z], [rec.x, z0 - .22], [rec.x, z1 + .22]]
    : [[rec.x, z0 - .22], [rec.x, z1 + .22], [x0 - .22, rec.z], [x1 + .22, rec.z]])
    B.box(fx - .05, top + 1.24, fz - .05, fx + .05, top + 1.72, fz + .05, tr);
  // the turret: a slim post below, the body corbelled out 0.22 above y + 1.34, a spire
  const tx0 = c.sx > 0 ? c.cx - .82 : c.cx - .22, tx1 = c.sx > 0 ? c.cx + .22 : c.cx + .82;
  const tz0 = c.sz > 0 ? c.cz - .82 : c.cz - .22, tz1 = c.sz > 0 ? c.cz + .22 : c.cz + .82;
  B.box(c.cx - .11, y, c.cz - .11, c.cx + .11, y + 1.38, c.cz + .11, tr);
  B.box(tx0 - .04, y + 1.34, tz0 - .04, tx1 + .04, y + 1.46, tz1 + .04, tr);
  B.box(tx0, y + 1.46, tz0, tx1, top + 1.05, tz1, o.wall);
  B.box(tx0 - .06, top + 1.05, tz0 - .06, tx1 + .06, top + 1.17, tz1 + .06, tr);
  spire(tx0 - .02, top + 1.17, tz0 - .02, tx1 + .02, tz1 + .02, 1.5, o.rc);
  B.box((tx0 + tx1) / 2 - .04, top + 2.64, (tz0 + tz1) / 2 - .04, (tx0 + tx1) / 2 + .04, top + 3.12, (tz0 + tz1) / 2 + .04, tr);
  onFaces(rec, o, fr, F => {   // the porch, an open frame up to the turret
    F.box(F.u0 + .12, F.u1 - .82, y, y + .11, 0, .62, col.wood);
    F.box(F.u0 + .1, F.u1 - .8, top + .02, top + .16, 0, .66, o.rc, roofs);
    F.box(F.u0 + .12, F.u1 - .82, top - .08, top + .02, .52, .62, tr);
    for (const pu of [F.u0 + .22, F.u1 - .94]) F.box(pu - .06, pu + .06, y + .11, top + .02, .48, .6, tr);
  });
  onFaces(rec, o, 'NSEW', F => {
    const yb = y + .58, yt = y + 1.7;
    if (F.f === fr) {
      const us = F.len > 3.5 ? [F.u0 + .4, F.u0 + 2.52] : [F.u0 + .42];
      for (const u of us) { F.win(u, u + .42, yb, yt, o.tag); F.box(u - .05, u + .47, yt + .02, yt + .12, 0, .08, tr); }
      F.win(F.u1 - .5, F.u1 - .1, top + .14, top + .82, o.tag, .25);
    } else if (F.f === c.side) {
      const u = c.end ? F.u0 + .55 : F.u1 - .97;
      F.win(u, u + .42, yb, yt, o.tag);
      F.box(u - .05, u + .47, yt + .02, yt + .12, 0, .08, tr);
      const tu = c.end ? F.u1 - .5 : F.u0 + .1;
      F.win(tu, tu + .4, top + .14, top + .82, o.tag, .25);
    } else {
      for (const u of rowU(F.u0 + .42, F.u1 - .42, .42, .72, 0)) {
        F.win(u, u + .42, yb, yt, o.tag);
        F.box(u - .05, u + .47, yt + .02, yt + .12, 0, .08, tr);
      }
    }
  });
};
// 入堂, the meeting hall at (84, 44), as a small chapel: a steep slate gable, a bell-cote on the east gable, lancets, small buttresses.
// Its south wall carries the hall's door (x 85.0–87.0, drawn elsewhere), left clear to y + 1.86; the window the figure stands at (x 87.0–87.55) is made last.
STYLES.h_chapel = function styleHouseChapel(rec, o) {
  const x0 = rec.i0, x1 = x0 + rec.w, z0 = rec.j0, z1 = z0 + rec.d, y = rec.y, top = rec.top;
  const ls = PAL.limestone, sl = PAL.slate;
  B.box(x0 - .12, top, z0 - .12, x1 + .12, top + .14, z1 + .12, ls);
  gableRoof(x0, top + .14, z0, x1, z1, 1.55, 'x', sl, o.wall, .2, ls);
  B.box(x1 - .62, top + 1.25, rec.z - .32, x1 - .02, top + 2.05, rec.z + .32, ls);
  B.box(x1 - .52, top + 2.05, rec.z - .18, x1 - .12, top + 2.62, rec.z + .18, PAL.shadow);
  for (const dz of [-.3, .16]) B.box(x1 - .6, top + 2.05, rec.z + dz, x1 - .04, top + 2.62, rec.z + dz + .14, ls);
  B.box(x1 - .64, top + 2.62, rec.z - .34, x1, top + 2.76, rec.z + .34, ls);
  spire(x1 - .6, top + 2.76, rec.z - .3, x1 - .04, rec.z + .3, .85, sl);
  B.box(x1 - .37, top + 3.58, rec.z - .05, x1 - .27, top + 4.18, rec.z + .05, ls);
  B.box(x1 - .37, top + 3.86, rec.z - .2, x1 - .27, top + 3.96, rec.z + .2, ls);
  B.box(x0 - .14, top + 1.65, rec.z - .09, x0 + .04, top + 2.05, rec.z + .09, ls);
  for (const [cx, cz, sx, sz] of [[x0, z0, -1, -1], [x1, z0, 1, -1], [x0, z1, -1, 1], [x1, z1, 1, 1]]) {
    const bx0 = sx < 0 ? cx - .18 : cx - .06, bx1 = sx < 0 ? cx + .06 : cx + .18;
    const bz0 = sz < 0 ? cz - .18 : cz - .06, bz1 = sz < 0 ? cz + .06 : cz + .18;
    B.box(bx0, y, bz0, bx1, top + .34, bz1, ls);
    B.box(bx0 + .03, top + .34, bz0 + .03, bx1 - .03, top + .48, bz1 - .03, sl);
  }
  // (integration, 4 Dec) no buttress at the middle of the north wall: the season's wreath hangs there (life.js), and the buttress ran through it
  // a shallow plinth, split round the door, and a brow above it
  B.box(x0 - .06, y, z0 - .08, x1 + .06, y + .3, z0, ls);
  B.box(x0 - .08, y, z0, x0, y + .3, z1, ls);
  B.box(x1, y, z0, x1 + .08, y + .3, z1, ls);
  B.box(x0 + .06, y, z1, x0 + .96, y + .3, z1 + .08, ls);
  B.box(x1 - .96, y, z1, x1 - .06, y + .3, z1 + .08, ls);
  B.box(x0 + 1.45, y + 1.86, z1, x0 + 2.55, y + 1.98, z1 + .1, ls);
  onFaces(rec, o, 'NWE', F => {
    const yb = F.f === 'N' ? y + .62 : y + .58, yt = F.f === 'N' ? y + 1.66 : y + 1.72;
    const us = F.f === 'N' ? [x0 + .62, x1 - 1.06] : F.f === 'W' ? [rec.z - .24] : [z0 + .78, z1 - 1.22];
    const ww = F.f === 'W' ? .48 : .44;
    for (const u of us) {
      F.win(u, u + ww, yb, yt, o.tag);
      F.box(u - .06, u + ww + .06, yt + .02, yt + .12, 0, .08, ls);
    }
  });
  onFaces(rec, o, 'S', F => {
    F.win(x0 + .34, x0 + .74, y + .67, y + 1.64, o.tag);
    F.box(x0 + .28, x0 + .8, y + 1.66, y + 1.76, 0, .08, ls);
    F.win(x0 + 3, x0 + 3.55, y + .67, y + 1.64, o.tag);
    F.box(x0 + 3, x0 + 3.61, y + 1.66, y + 1.76, 0, .08, ls);
  });
};
// (integration) which house gets which style: by a hash of its plot, bungalows likelier on the West Lafayette side and Victorians in Lafayette; '' is the plain house.
const houseStyle = (i0, j0, tag) => { const s = hash2(i0 * 13 + 1, j0 * 5 + 2), e = tag === 'east'; return s < .15 ? 'h_bauhaus' : s < (e ? .30 : .45) ? 'h_craftsman' : s < (e ? .55 : .58) ? 'h_victorian' : ''; };   // of the 41: 6 modern, 9 bungalows, 7 Victorian, 19 plain (the hearth house is kept plain in house())
function streetSide(cx, cz, hw, hd) {   // the side of a house that looks onto a road or paving: the same search the seasonal decorations make (life.js, holidays), so the porch and the wreath agree
  const dirs = [[1, 0, 'E'], [-1, 0, 'W'], [0, 1, 'S'], [0, -1, 'N']];
  for (let dist = 1.6; dist <= 3.2; dist += 1.6) for (const [dx, dz, f] of dirs) {
    const ext = dx ? hw : hd, gx = Math.max(0, Math.min(175, (cx + dx * (ext + dist)) | 0)), gz = Math.max(0, Math.min(175, (cz + dz * (ext + dist)) | 0)), k = kind[I(gx, gz)];
    if (k === K.ROAD || k === K.PAVE) return f;
  }
  return dirs[(hash2(cx | 0, cz | 0) * 4) | 0][2];
}
function house(i0, j0, w, d, tag, style) {   // style: a STYLES name, '' for the plain house, or left out to let houseStyle choose. Either way the house draws the same two colours and the same count of window numbers
  const y = lot(i0, j0, w, d, 1); if (y < 0) return null; const H = 2.1, rc = pick(ROOFS), wc = pick(WALLS);
  // (4 Dec) 一月's 拨烬 is played at a hearth inside the house that stands over (84.5, 49.5), looking out through its walls: that house stays plain.
  // As a bungalow its foundation slab lay over the embers and hid the whole game, and its porch hung in the view of the street.
  const hearth = i0 < 84.5 && 84.5 < i0 + w && j0 < 49.5 && 49.5 < j0 + d;
  const st = style == null ? (hearth ? '' : houseStyle(i0, j0, tag)) : style, fn = st ? STYLES[st] : null, wall = st === 'h_bauhaus' ? PAL.white : wc;
  B.box(i0, y, j0, i0 + w, y + H, j0 + d, wall);
  if (!fn) {
    B.box(i0 - .25, y + H, j0 - .25, i0 + w + .25, y + H + .5, j0 + d + .25, rc, roofs);
    if (w >= d) B.box(i0 - .25, y + H + .5, j0 + d * .22, i0 + w + .25, y + H + 1.05, j0 + d * .78, rc, roofs); else B.box(i0 + w * .22, y + H + .5, j0 - .25, i0 + w * .78, y + H + 1.05, j0 + d + .25, rc, roofs);
  }
  B.box(i0 + .3, y + H, j0 + .3, i0 + .8, y + H + 1.7, j0 + .8, C(0x7a5548)); chim.push([i0 + .55, y + H + 1.8, j0 + .55]);
  const front = fn && st !== 'h_chapel' ? streetSide(i0 + w / 2, j0 + d / 2, w / 2, d / 2) : null;
  LF.houses.push(front ? [i0 + w / 2, y, j0 + d / 2, w / 2, d / 2, front] : [i0 + w / 2, y, j0 + d / 2, w / 2, d / 2]);
  if (fn) {
    _winDry = true; windowsOn(i0, y, j0, i0 + w, j0 + d, 1, H, tag, .55); _winDry = false;
    const rec = { name: st, x: i0 + w / 2, y: y, z: j0 + d / 2, top: y + H, i0: i0, j0: j0, w: w, d: d, floors: 1 };
    let k = 0; _winRnd = () => hash2(i0 * 131 + (k++), j0 * 17 + 7); fn(rec, { tag: tag, front: front || 'S', rc: rc, wall: wall }); _winRnd = null;
    (LF.houseStyles = LF.houseStyles || []).push([st, i0, j0, w, front || 'S', tag || '']);
  } else windowsOn(i0, y, j0, i0 + w, j0 + d, 1, H, tag, .55);
  return { x: i0 + w / 2, y: y, z: j0 + d / 2, top: y + H };
}
// West Lafayette: the campus on the bluff (学宫据其上阿)
hall('north hall', 72, 68, 11, 4, 4, { style: 'gothic', noRoof: 1, noWin: 1, wall: PAL.darkBrick, art: 'S', artSpan: { S: [75.2, 79.8] } });
hall('west hall', 71, 75, 3, 9, 3, { style: 'neoclassical', noRoof: 1, noWin: 1, art: 'W', artSpan: { W: [77.35, 81.65] } });
spots.east = hall('east hall', 91, 72, 4, 10, 3);
hall('hall w1', 56, 64, 8, 4, 4, { style: 'eceb', noRoof: 1, noWin: 1, wall: C(0x8c4a38), art: 'S', artSpan: { S: [59.15, 60.85] } });
hall('hall w2', 58, 72, 7, 5, 3, { style: 'flexlab', noRoof: 1, noWin: 1, wall: C(0x8c4a38), art: 'E', artSpan: { E: [73.65, 75.35] } });
hall('hall w3', 56, 80, 5, 5, 4);
spots.rec = hall('rec centre', 71, 92, 10, 6, 3, { col: C(0xa39680), tag: 'rec', style: 'recmodern', noRoof: 1, noWin: 1, art: 'N', artSpan: { N: [71.7, 80.3] }, door: { face: 'N', u0: 75.2, u1: 76.8 } });
// the climbing gym's north door and its apron to Third Street (designed by Gemini Neon)
// North entrance & paved apron for the climbing gym (x 75.2-76.8, z 90-92, base y 24)
function buildGymDoorStatic(B) {
var cPave = [0.58, 0.56, 0.53], cCurb = [0.46, 0.45, 0.43];
var cFrame = [0.20, 0.21, 0.23], cCanopy = [0.30, 0.31, 0.33];
var cGlass = [0.28, 0.36, 0.42], cSconce = [0.18, 0.19, 0.21];
var cWarmWall = [0.70, 0.63, 0.52], cWarmSide = [0.62, 0.56, 0.47];
var cWarmFlr = [0.58, 0.54, 0.47], cWarmCeil = [0.76, 0.70, 0.58];
var cMatIn = [0.24, 0.27, 0.33];

// Curb (z 89.92-90.00), lower two steps (z 90.00-90.665), and continuous top step + apron (z 90.665-91.46)
B.box(76.00, 23.03, 89.96, 3.00, 0.06, 0.08, cCurb);
B.box(76.00, 23.17, 90.165, 3.00, 0.34, 0.33, cPave); // top 23.34
B.box(76.00, 23.335, 90.4975, 3.00, 0.67, 0.335, cPave); // top 23.67
B.box(76.00, 23.50, 91.0625, 3.00, 1.00, 0.795, cPave); // top 24.00, ends cleanly at z 91.46
// Apron flanks outside portal jambs (z 91.46-91.98, never under vestibule floor)
B.box(74.83, 23.50, 91.72, 0.66, 1.00, 0.52, cPave);
B.box(77.17, 23.50, 91.72, 0.66, 1.00, 0.52, cPave);

// Solid threshold (z 91.46-91.56, top 24.02) and solid vestibule floor (z 91.56-91.84, top 24.06)
B.box(76.00, 23.52, 91.51, 1.68, 1.00, 0.10, cCurb);
B.box(76.00, 23.56, 91.70, 1.68, 1.00, 0.28, cWarmFlr);

// Shallow warm-lit vestibule walls & ceiling (strictly in front of building wall at z 92.00)
B.box(76.00, 24.72, 91.88, 1.68, 1.44, 0.08, cWarmWall); // back wall, front face z 91.84
B.box(76.00, 25.38, 91.70, 1.60, 0.06, 0.28, cWarmCeil); // ceiling
B.box(76.00, 25.31, 91.70, 0.24, 0.08, 0.16, cSconce); // small ceiling lamp hood
B.box(75.23, 24.72, 91.70, 0.06, 1.32, 0.28, cWarmSide); // west wall
B.box(76.77, 24.72, 91.70, 0.06, 1.32, 0.28, cWarmSide); // east wall

// Glimpse of crash mat (sits cleanly on y 24.06) & coloured holds on vestibule back wall
B.box(76.00, 24.13, 91.81, 1.48, 0.14, 0.06, cMatIn);
B.box(75.56, 24.64, 91.82, 0.10, 0.07, 0.04, [0.92, 0.78, 0.18]);
B.box(75.78, 24.92, 91.82, 0.09, 0.07, 0.04, [0.92, 0.78, 0.18]);
B.box(76.06, 24.74, 91.82, 0.09, 0.07, 0.04, [0.24, 0.68, 0.34]);
B.box(76.34, 24.98, 91.82, 0.09, 0.07, 0.04, [0.86, 0.31, 0.24]);
B.box(76.48, 24.60, 91.82, 0.09, 0.07, 0.04, [0.18, 0.44, 0.86]);

// Outer portal frame, transom, canopy, and flanking sconces
B.box(75.16, 24.72, 91.68, 0.10, 1.46, 0.42, cFrame);
B.box(76.84, 24.72, 91.68, 0.10, 1.46, 0.42, cFrame);
B.box(76.00, 25.44, 91.68, 1.78, 0.10, 0.42, cFrame);
B.box(76.00, 25.66, 91.88, 1.62, 0.32, 0.06, cGlass);
B.box(76.00, 25.52, 91.34, 2.08, 0.08, 0.72, cCanopy);
B.box(74.92, 25.12, 91.86, 0.10, 0.16, 0.12, cSconce);
B.box(77.08, 25.12, 91.86, 0.10, 0.16, 0.12, cSconce);
}

buildGymDoorStatic({ box: (cx, cy, cz, sx, sy, sz, c) => B.box(cx - sx / 2, cy - sy / 2, cz - sz / 2, cx + sx / 2, cy + sy / 2, cz + sz / 2, c) });
// (Gemini Neon, rooms round 1) the eatery's south door under the red awning, and its warm vestibule
// === C4: Static South Door & Warm Vestibule for 当垆之女 (eatery x 61-66, z 84-87, face S toward Third St) ===
// Pass baseY = building ground height (23 or 24) so threshold meets pavement cleanly with zero acne.
function buildEateryDoorStatic(B, baseY) {
  var y0 = baseY != null ? baseY : 24.0;
  var cFrame = [0.20, 0.19, 0.18], cCurb = [0.46, 0.44, 0.42];
  var cWallIn = [0.84, 0.78, 0.65], cSideIn = [0.76, 0.70, 0.58];
  var cFlrIn = [0.62, 0.56, 0.48], cCeilIn = [0.86, 0.80, 0.68];
  var cSteel = [0.70, 0.72, 0.74], cRed = [0.66, 0.16, 0.14];
  var cFoodA = [0.64, 0.30, 0.14], cFoodB = [0.82, 0.64, 0.24];

  // Solid threshold (z 87.38-87.48) and solid warm vestibule floor (z 87.10-87.38), clear of z 87.00 wall
  B.box(64.40, y0 - 0.48, 87.43, 1.32, 1.00, 0.10, cCurb);   // top y0 + 0.02
  B.box(64.40, y0 - 0.44, 87.24, 1.24, 1.00, 0.28, cFlrIn);  // top y0 + 0.06

  // Warm-lit shallow vestibule interior (z 87.06-87.38)
  B.box(64.40, y0 + 0.70, 87.08, 1.32, 1.40, 0.06, cWallIn); // interior cream wall (front z 87.11)
  B.box(64.40, y0 + 1.35, 87.24, 1.24, 0.06, 0.28, cCeilIn);
  B.box(63.80, y0 + 0.70, 87.24, 0.06, 1.28, 0.28, cSideIn);
  B.box(65.00, y0 + 0.70, 87.24, 0.06, 1.28, 0.28, cSideIn);

  // Glimpse of stainless steam counter & warm trays beyond the glass door
  B.box(64.40, y0 + 0.34, 87.14, 1.14, 0.56, 0.06, cSteel);
  B.box(64.16, y0 + 0.63, 87.14, 0.34, 0.04, 0.06, cFoodA);
  B.box(64.62, y0 + 0.63, 87.14, 0.34, 0.04, 0.06, cFoodB);

  // Portal jambs, header, and red awning lip framing the doorway
  B.box(63.74, y0 + 0.70, 87.26, 0.09, 1.42, 0.40, cFrame);
  B.box(65.06, y0 + 0.70, 87.26, 0.09, 1.42, 0.40, cFrame);
  B.box(64.40, y0 + 1.41, 87.26, 1.42, 0.09, 0.40, cFrame);
  B.box(64.40, y0 + 1.56, 87.64, 1.66, 0.14, 0.56, cRed);
}
buildEateryDoorStatic({ box: (cx, cy, cz, sx, sy, sz, c) => B.box(cx - sx / 2, cy - sy / 2, cz - sz / 2, cx + sx / 2, cy + sy / 2, cz + sz / 2, c) }, h[I(64, 88)]);
// (rooms round 2) the old depot's south-east door
// === ADDITION 3: buildDepotDoorStatic (core.js) ===
// South-east depot door at x 125.8, z 79.0 — clear of the outdoor wooden platform (x 121.5-124.5, z 80.6-82.4).
// Call in core.js: buildDepotDoorStatic(adapter, h[I(126, 80)]);
function buildDepotDoorStatic(B, baseY) {
  var y0 = baseY != null ? baseY : 5.0;
  var cFrame = [0.18, 0.15, 0.13], cCurb = [0.42, 0.39, 0.36];
  var cBrickIn = [0.54, 0.28, 0.20], cSideIn = [0.44, 0.24, 0.18];
  var cFlrIn = [0.34, 0.24, 0.17], cCeilIn = [0.28, 0.20, 0.15];
  var cStage = [0.46, 0.32, 0.20], cCanopy = [0.22, 0.18, 0.16];
  var cBrass = [0.76, 0.64, 0.42];

  // Solid stone threshold (z 79.38-79.48) and solid dark-wood vestibule floor (z 79.10-79.38)
  B.box(125.80, y0 - 0.48, 79.43, 1.48, 1.00, 0.10, cCurb);
  B.box(125.80, y0 - 0.44, 79.24, 1.40, 1.00, 0.28, cFlrIn);

  // Warm-lit shallow brick vestibule strictly clear of south brick wall at z 79.00
  B.box(125.80, y0 + 0.72, 79.08, 1.48, 1.44, 0.06, cBrickIn);
  B.box(125.80, y0 + 1.38, 79.24, 1.40, 0.06, 0.28, cCeilIn);
  B.box(125.12, y0 + 0.72, 79.24, 0.06, 1.30, 0.28, cSideIn);
  B.box(126.48, y0 + 0.72, 79.24, 0.06, 1.30, 0.28, cSideIn);

  // Glimpse of warm timber stage & vintage silver mic inside the depot
  B.box(125.80, y0 + 0.16, 79.15, 1.24, 0.18, 0.08, cStage);
  B.box(125.80, y0 + 0.72, 79.16, 0.03, 0.88, 0.03, cFrame);
  B.box(125.80, y0 + 1.16, 79.16, 0.08, 0.11, 0.08, cBrass);

  // Timber portal frame, small overhanging depot eave, and flanking iron lanterns
  B.box(125.06, y0 + 0.72, 79.26, 0.10, 1.46, 0.40, cFrame);
  B.box(126.54, y0 + 0.72, 79.26, 0.10, 1.46, 0.40, cFrame);
  B.box(125.80, y0 + 1.44, 79.26, 1.58, 0.10, 0.40, cFrame);
  B.box(125.80, y0 + 1.54, 79.62, 1.92, 0.08, 0.56, cCanopy);
  B.box(124.84, y0 + 1.14, 79.14, 0.10, 0.16, 0.10, cFrame);
  B.box(126.76, y0 + 1.14, 79.14, 0.10, 0.16, 0.10, cFrame);
}
buildDepotDoorStatic({ box: (cx, cy, cz, sx, sy, sz, c) => B.box(cx - sx / 2, cy - sy / 2, cz - sz / 2, cx + sx / 2, cy + sy / 2, cz + sz / 2, c) }, h[I(126, 80)]);
// (rooms round 3) the studio building's south door, below his high window
// === ADDITION 1: buildStudioDoorStatic (core.js) ===
// Campus building south door at x 61.4, z 104.0 directly below his high window (61.4, 30.3, 104.0).
// Call in core.js: buildStudioDoorStatic(adapter, h[I(61, 104)]);
function buildStudioDoorStatic(B, baseY) {
  var y0 = baseY != null ? baseY : 24.0;
  var cFrame = [0.17, 0.18, 0.20], cCurb = [0.46, 0.45, 0.43];
  var cWallIn = [0.44, 0.46, 0.48], cSideIn = [0.36, 0.38, 0.40];
  var cFlrIn = [0.40, 0.40, 0.41], cCeilIn = [0.54, 0.54, 0.52];
  var cStair = [0.50, 0.49, 0.47], cRail = [0.22, 0.23, 0.25];
  var cCanopy = [0.24, 0.25, 0.27];

  // Solid threshold (z 104.38-104.48) and vestibule floor (z 104.10-104.38), strictly clear of z 104.00
  B.box(61.40, y0 - 0.48, 104.43, 1.38, 1.00, 0.10, cCurb);
  B.box(61.40, y0 - 0.44, 104.24, 1.30, 1.00, 0.28, cFlrIn);

  // Shallow stairwell vestibule leading up to the top-floor drafting studio
  B.box(61.40, y0 + 0.72, 104.08, 1.38, 1.44, 0.06, cWallIn);
  B.box(61.40, y0 + 1.38, 104.24, 1.30, 0.06, 0.28, cCeilIn);
  B.box(60.77, y0 + 0.72, 104.24, 0.06, 1.30, 0.28, cSideIn);
  B.box(62.03, y0 + 0.72, 104.24, 0.06, 1.30, 0.28, cSideIn);

  // Glimpse of studio stairwell steps & steel handrail inside the doorway
  B.box(61.40, y0 + 0.18, 104.14, 1.18, 0.22, 0.08, cStair);
  B.box(61.40, y0 + 0.40, 104.13, 1.18, 0.22, 0.06, cStair);
  B.box(61.40, y0 + 0.62, 104.12, 1.18, 0.22, 0.04, cStair);
  B.box(60.94, y0 + 0.72, 104.18, 0.03, 0.74, 0.03, cRail);

  // Portal jambs, lintel, small concrete brow canopy, and night sconce
  B.box(60.71, y0 + 0.72, 104.26, 0.10, 1.46, 0.40, cFrame);
  B.box(62.09, y0 + 0.72, 104.26, 0.10, 1.46, 0.40, cFrame);
  B.box(61.40, y0 + 1.44, 104.26, 1.48, 0.10, 0.40, cFrame);
  B.box(61.40, y0 + 1.54, 104.60, 1.84, 0.08, 0.52, cCanopy);
  B.box(60.50, y0 + 1.14, 104.14, 0.10, 0.16, 0.10, cFrame);
}
buildStudioDoorStatic({ box: (cx, cy, cz, sx, sy, sz, c) => B.box(cx - sx / 2, cy - sy / 2, cz - sz / 2, cx + sx / 2, cy + sy / 2, cz + sz / 2, c) }, h[I(61, 104)]);
// (rooms round 4) 讲问之人's hall door, on the south face of house 'jw' over its middle window (moved 0.4 east of Gemini's 85.6: the house in front fills x 83-85 from z 48)
// === ADDITION 1: buildAskDoorStatic (core.js) ===
// Call in core.js: buildAskDoorStatic(adapter, h[I(86, 48)]);
function buildAskDoorStatic(B, baseY) {
  var y0 = baseY != null ? baseY : 24.0;
  var cFrame = [0.34, 0.23, 0.14], cCurb = [0.48, 0.46, 0.43];
  var cWallIn = [0.80, 0.76, 0.66], cSideIn = [0.72, 0.68, 0.59];
  var cFlrIn = [0.38, 0.27, 0.18], cCeilIn = [0.82, 0.78, 0.69];
  var cWood = [0.50, 0.35, 0.21], cCanopy = [0.30, 0.24, 0.18];

  // Solid threshold (z 47.38-47.48) & vestibule floor (z 47.10-47.38), clear of z 47.00 wall
  B.box(86.00, y0 - 0.48, 47.43, 1.38, 1.00, 0.10, cCurb);
  B.box(86.00, y0 - 0.44, 47.24, 1.30, 1.00, 0.28, cFlrIn);

  // Warm shallow meeting-hall vestibule
  B.box(86.00, y0 + 0.72, 47.08, 1.38, 1.44, 0.06, cWallIn);
  B.box(86.00, y0 + 1.38, 47.24, 1.30, 0.06, 0.28, cCeilIn);
  B.box(85.37, y0 + 0.72, 47.24, 0.06, 1.30, 0.28, cSideIn);
  B.box(86.63, y0 + 0.72, 47.24, 0.06, 1.30, 0.28, cSideIn);

  // Glimpse of timber pew & lectern inside
  B.box(86.00, y0 + 0.34, 47.16, 1.12, 0.10, 0.10, cWood);
  B.box(86.00, y0 + 0.56, 47.13, 0.36, 0.56, 0.06, cWood);

  // Timber jambs, lintel, small porch eave, and warm sconce
  B.box(85.31, y0 + 0.72, 47.26, 0.10, 1.46, 0.40, cFrame);
  B.box(86.69, y0 + 0.72, 47.26, 0.10, 1.46, 0.40, cFrame);
  B.box(86.00, y0 + 1.44, 47.26, 1.48, 0.10, 0.40, cFrame);
  B.box(86.00, y0 + 1.54, 47.58, 1.82, 0.08, 0.50, cCanopy);
  B.box(85.12, y0 + 1.12, 47.14, 0.10, 0.16, 0.10, cFrame);
}
buildAskDoorStatic({ box: (cx, cy, cz, sx, sy, sz, c) => B.box(cx - sx / 2, cy - sy / 2, cz - sz / 2, cx + sx / 2, cy + sy / 2, cz + sz / 2, c) }, h[I(86, 48)]);


spots.studio = hall('studio', 58, 100, 8, 4, 4, { tag: 'studio', style: 'bauhaus', noRoof: 1, noWin: 1, wall: PAL.white, base: PAL.shadow, art: 'N', artSpan: { N: [60.55, 63.45] }, door: { face: 'S', u0: 60.7, u1: 62.1 } });
hall('dorm', 56, 92, 9, 4, 5); hall('dorm 2', 72, 101, 8, 4, 5);
{ const y = lot(78, 85, 2, 2, 0); if (y >= 0) { const br = C(0x8a4636); B.box(78, y, 85, 80, y + 15, 87, br); B.box(77.7, y + 15, 84.7, 80.3, y + 15.6, 87.3, col.stone);
    B.box(78.2, y + 15.6, 85.2, 79.8, y + 16.8, 86.8, C(0x5f8f7a), roofs); B.box(78.6, y + 16.8, 85.6, 79.4, y + 18.2, 86.4, C(0x5f8f7a), roofs);
    win([78.5, y + 13, 87.03], [79.5, y + 13, 87.03], [79.5, y + 14, 87.03], [78.5, y + 14, 87.03], 0, 1, 'clock'); win([80.03, y + 13, 86.5], [80.03, y + 13, 85.5], [80.03, y + 14, 85.5], [80.03, y + 14, 86.5], 1, 0, 'clock'); polishBellTower(y); spots.tower = [79, y + 18, 86]; } }
{ const y = lot(61, 84, 5, 3, 0); if (y >= 0) { B.box(61, y, 84, 66, y + 2, 87, C(0xd9c9a8)); B.box(60.8, y + 2, 83.8, 66.2, y + 2.3, 87.2, col.slab, roofs); B.box(61, y + 1.5, 87, 66, y + 1.7, 87.7, C(0xb23b2e));
    for (let x = 61.5; x < 65.5; x += 1.3) win([x, y + .5, 87.03], [x + .9, y + .5, 87.03], [x + .9, y + 1.4, 87.03], [x, y + 1.4, 87.03], 0, 1, 'eat'); spots.eat = [63.5, y, 87.5]; } else console.warn('no room for eatery'); }
spots.jw = house(84, 44, 4, 3, 'jw', 'h_chapel');                     // the window that goes dark first
for (const j of [30, 35, 44, 48, 54]) for (let i = 71; i < 95; i += 6) { const w = 3 + (hash2(i, j) > .5 ? 1 : 0); house(i + Math.floor(hash2(j, i) * 2), j, w, 3); }
// Lafayette on the east plain
{ const y = lot(120, 76, 8, 3, 1); if (y >= 0) { const br = C(0x8f4a35); B.box(120, y, 76, 128, y + 2.6, 79, br); B.box(119.2, y + 2.6, 75.2, 128.8, y + 3.1, 79.8, C(0x4d5560), roofs); B.box(120.5, y + 3.1, 76.3, 127.5, y + 3.8, 78.7, C(0x4d5560), roofs); B.box(123, y + 2.6, 76.6, 125, y + 4.6, 78.4, br); B.box(122.8, y + 4.6, 76.4, 125.2, y + 5, 78.6, C(0x4d5560), roofs);
    for (let x = 120.6; x < 127.4; x += 1.4) { win([x, y + .6, 79.03], [x + .9, y + .6, 79.03], [x + .9, y + 2, 79.03], [x, y + 2, 79.03], 0, 1, 'depot'); win([x + .9, y + .6, 75.97], [x, y + .6, 75.97], [x, y + 2, 75.97], [x + .9, y + 2, 75.97], 0, -1, 'depot'); }
    rect(119, 80, 128, 83, c => { if (kind[c] === K.GRASS || kind[c] === K.TRAIL) { kind[c] = K.PAVE; h[c] = y; flag[c] |= F.NOTREE; } });
    B.box(121.5, y, 80.6, 124.5, y + .45, 82.4, col.wood); spots.depot = [123, y + .45, 81.5]; } else console.warn('no room for depot'); }
{ const y = lot(134, 91, 7, 7, 1); if (y >= 0) { B.box(134, y, 91, 141, y + 4.5, 98, col.stone); B.box(133.8, y + 4.5, 90.8, 141.2, y + 4.9, 98.2, C(0xb8b0a0), roofs); B.box(136, y + 4.9, 93, 139, y + 7.2, 96, col.stone);
    B.box(136.2, y + 7.2, 93.2, 138.8, y + 8, 95.8, C(0x7fa69a), roofs); B.box(136.6, y + 8, 93.6, 138.4, y + 8.7, 95.4, C(0x7fa69a), roofs); B.box(137.1, y + 8.7, 94.1, 137.9, y + 9.6, 94.9, C(0x7fa69a), roofs);
    windowsOn(134, y, 91, 141, 98, 3, 1.5, ''); win([137, y + 5.6, 96.03], [138, y + 5.6, 96.03], [138, y + 6.6, 96.03], [137, y + 6.6, 96.03], 0, 1, 'clock');
    { let k = 0; _winRnd = () => hash2(134 * 131 + (k++), 91 * 17 + 7); styleBaroqueCourthouse(y); _winRnd = null; }   // its three new clock faces take their numbers from a local hash, so the world's random stream is as it was
  } else console.warn('no room for courthouse'); }
for (const j of [63, 68, 76, 81, 92, 97, 104, 109]) for (const i of [119, 125, 133, 138, 146, 151]) {
  const c = I(i, j); if ((flag[c] & F.RIGHT) || edge[c] < 6 || edge[I(i, j + 4)] < 6 || (i >= 141 && j >= 103)) continue;
  const dc = Math.hypot(i - 130, j - 88);
  if (dc < 17) { const fl = 2 + Math.floor(hash2(i, j) * 3.4), o = { col: pick(SHOPS), base: C(0x5a5350) }, so = SHOP_OPTS[i + ',' + j]; if (so) Object.assign(o, so); hall(o.name || 'shop', i, j, 4, 4, fl, o); }
  else house(i, j, 3 + (hash2(i, j + 3) > .5 ? 1 : 0), 3, 'east');
}
// the farm, the fort, and the things on the sports grounds
{ const y = lot(164, 134, 5, 4, 1); if (y >= 0) { B.box(164, y, 134, 169, y + 3, 138, C(0x9c2f25)); B.box(163.7, y + 3, 133.7, 169.3, y + 3.6, 138.3, C(0x6b6660), roofs); B.box(163.7, y + 3.6, 135, 169.3, y + 4.4, 137, C(0x6b6660), roofs); }
  const y2 = lot(171, 134, 2, 2, 0); if (y2 >= 0) { B.box(171, y2, 134, 173, y2 + 7, 136, C(0xcfd2d2)); B.box(171.2, y2 + 7, 134.2, 172.8, y2 + 7.6, 135.8, C(0xaab0b4), roofs); } house(164, 141, 3, 3, 'east', ''); }   // the farmhouse stays plain: the hailstorm's damage is fitted to its walls and eaves
{ const y = lot(34, 126, 3, 3, 0); if (y >= 0) { B.box(34, y, 126, 37, y + 2.2, 129, col.log); B.box(33.6, y + 2.2, 125.6, 37.4, y + 4, 129.4, C(0x7a5836)); B.box(33.4, y + 4, 125.4, 37.6, y + 4.5, 129.6, C(0x4f3f30), roofs); B.box(34.4, y + 4.5, 126.4, 36.6, y + 5.2, 128.6, C(0x4f3f30), roofs);
    for (let i = 30; i <= 42; i++) for (const j of [124, 132]) if (kind[I(i, j)] === K.TURF && i % 2 === 0) B.box(i + .35, h[I(i, j)], j + .35, i + .65, h[I(i, j)] + 1.3, j + .65, col.log);
    spots.fort = [38.5, y, 128.5]; } else console.warn('no room for fort'); }
{ const y = h[I(43, 70)];
  const GO = LF.goal = { hw: 1.95, h: 1.4 };   // (2 Dec, the author: scoring was too hard) the goal mouth's half width and height, shared with the April game; was 1.4 and 1.12
  for (const gx of [36.1, 49.9]) { B.box(gx - .08, y, 70 - GO.hw - .12, gx + .08, y + GO.h + .08, 70 - GO.hw, col.white); B.box(gx - .08, y, 70 + GO.hw, gx + .08, y + GO.h + .08, 70 + GO.hw + .12, col.white); B.box(gx - .08, y + GO.h, 70 - GO.hw - .12, gx + .08, y + GO.h + .08, 70 + GO.hw + .12, col.white); }
  for (let k = 0; k < 6; k++) { const x = 38.5 + k * 1.9; B.box(x, y + .45, 73.75, x + .08, y + .55, 74.85, col.white); B.box(x, y, 73.75, x + .08, y + .5, 73.83, col.white); B.box(x, y, 74.77, x + .08, y + .5, 74.85, col.white); }
  for (const cx of [61.5, 65.5]) B.box(cx - 1.5, h[I(61, 43)], 43.96, cx + 1.5, h[I(61, 43)] + .45, 44.04, col.white); spots.tennis = [61.5, h[I(61, 43)], 43.5];
  }   // (the nine pin flags are drawn each frame in life.js, so the hole in play can take its flag out)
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
// golf: Celery Bog Prairie Links, nine holes (10-18) laid through native tallgrass around the bog (designed by Gemini Neon)
for (const c of golfHeld) if (kind[c] === K.TURF) kind[c] = K.GRASS;
// ---------- C1: Celery Bog Prairie Links (Concept A) — LF.holes & load-time ground
{
const HOLES = LF.holes = [
{ n: 10, par: 4, tee: [65, 28], green: [65, 6], th: 25, gh: 25, len: 22, wp: null,
pins: [[65, 6], [64.2, 5.2], [66.1, 6.9]], slope: [ 0.014, 0.018, -0.004] },
{ n: 11, par: 4, tee: [68, 6], green: [88, 6], th: 24, gh: 24, len: 20, wp: null,
pins: [[88, 6], [89.0, 5.3], [87.1, 7.0]], slope: [-0.016, 0.012, 0.004] },
{ n: 12, par: 3, tee: [86, 9], green: [72, 11], th: 24, gh: 24, len: 14, wp: null,
pins: [[72, 11], [71.1, 10.3], [73.0, 11.8]], slope: [ 0.018, -0.016, 0.005] },
{ n: 13, par: 4, tee: [70, 15], green: [48, 15], th: 25, gh: 24, len: 22, wp: null,
pins: [[48, 15], [47.2, 14.1], [49.0, 15.9]], slope: [ 0.020, 0.010, -0.005] },
{ n: 14, par: 4, tee: [47, 18], green: [47, 38], th: 24, gh: 24, len: 20, wp: null,
pins: [[47, 38], [46.2, 38.9], [48.1, 37.2]], slope: [-0.015, -0.018, 0.004] },
{ n: 15, par: 4, tee: [39, 34], green: [13, 35], th: 24, gh: 25, len: 26, wp: [28, 34.4],
pins: [[13, 35], [12.1, 34.3], [13.9, 35.9]], slope: [ 0.024, -0.012, -0.005] },
{ n: 16, par: 5, tee: [10, 38], green: [37, 54], th: 28, gh: 24, len: 34, wp: [15, 52],
pins: [[37, 54], [36.0, 53.3], [38.0, 54.8]], slope: [ 0.018, -0.014, 0.005] },
{ n: 17, par: 3, tee: [45, 48], green: [34, 42], th: 24, gh: 22, len: 13, wp: null,
pins: [[34, 42], [33.2, 41.3], [34.9, 42.8]], slope: [-0.020, 0.015, -0.006] },
{ n: 18, par: 4, tee: [45, 44], green: [62, 26], th: 24, gh: 25, len: 24, wp: [50, 35],
pins: [[62, 26], [61.2, 25.2], [63.1, 26.8]], slope: [ 0.017, 0.011, -0.003] }   // (round 4) softer
];
LF.greens = HOLES.map((ho, k) => ho.pins[Math.floor(hash2(k, 41) * ho.pins.length)].slice());   // (integration) the pin the golf scene will cut on each hole

const PR = K.PRAIRIE != null ? K.PRAIRIE : 17;
const LOCKED = F.TOWN | F.RES;
// Clearance guard for the rerouted SK hynix road (z 0-3, x 42-45 z 0-11, x 95-98)
const inRoadClear = (i, j) => j <= 3 || i >= 95 || (i >= 42 && i <= 45 && j <= 11) || (i < 45 && j < 17);   // (integration) and the plant's levelled site
// Distance from cell center (x,z) to segment AB
const segDist = (x, z, a, b) => {
const dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz || 1;
const u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l2));
return Math.hypot(x - (a[0] + dx * u), z - (a[1] + dz * u));
};
const holePts = ho => ho.wp ? [ho.tee, ho.wp, ho.green] : [ho.tee, ho.green];
const minHoleDist = (x, z, ho) => {
const pts = holePts(ho); let best = 999;
for (let k = 0; k < pts.length - 1; k++) best = Math.min(best, segDist(x, z, pts[k], pts[k + 1]));
return best;
};
const canPaint = (c, i, j, allowSlope) => {
if (inRoadClear(i, j)) return false;
const k = kind[c];
if (k !== K.GRASS && k !== K.TURF) return false;
if (flag[c] & LOCKED) return false;
if (!allowSlope && (flag[c] & F.SLOPE)) return false;
return true;
};

// 1. Native Indiana tallgrass PRAIRIE envelope around the nine corridors (feathered with fbm)
rect(7, 4, 94, 58, (c, i, j) => {
if (!canPaint(c, i, j, i < 42)) return;
let d = 999;
for (let m = 0; m < HOLES.length; m++) d = Math.min(d, minHoleDist(i + 0.5, j + 0.5, HOLES[m]));
const reach = 4.8 + fbm(i * 0.14 + 2, j * 0.14 + 7) * 3.0;
if (d <= reach) { kind[c] = PR; flag[c] |= F.GOLF; }
});

// 2. Narrow organic TURF landing ribbons (NOTREE so flight lanes stay playable; Par 3s stay wild prairie)
for (let m = 0; m < HOLES.length; m++) {
const ho = HOLES[m];
if (ho.par === 3) continue;
const pts = holePts(ho);
for (let s = 0; s < pts.length - 1; s++) {
const a = pts[s], b = pts[s + 1];
const x0 = Math.max(7, Math.floor(Math.min(a[0], b[0]) - 4));
const x1 = Math.min(94, Math.ceil(Math.max(a[0], b[0]) + 4));
const z0 = Math.max(4, Math.floor(Math.min(a[1], b[1]) - 4));
const z1 = Math.min(58, Math.ceil(Math.max(a[1], b[1]) + 4));
rect(x0, z0, x1, z1, (c, i, j) => {
if (inRoadClear(i, j)) return;
const k = kind[c];
if (k !== PR && k !== K.GRASS && k !== K.TURF) return;
// Keep existing landmark trees T(32,33) and T(28,54) clear of fairway NOTREE
if ((i === 32 && j === 33) || (i === 28 && j === 54)) return;
const hw = ho.n === 15 ? 1.35 : 1.75; // narrower pinch on H15 between woods and bog
const wob = (fbm(i * 0.22 + m, j * 0.22) - 0.5) * 0.65;
if (segDist(i + 0.5, j + 0.5, a, b) <= hw + wob) {
kind[c] = K.TURF; flag[c] |= F.GOLF | F.NOTREE;
}
});
}
}
// H16 south meadow layup pad skirting south of T(28,54)
rect(23, 54, 33, 56, (c, i, j) => {
if (kind[c] === PR || kind[c] === K.GRASS) { kind[c] = K.TURF; flag[c] |= F.GOLF | F.NOTREE; }
});

// 3. Natural blowout SAND bunkers (7 traps across the 9 holes, 2x2 or 3x2)
const BUNKERS = [
[61, 7, 63, 9], // H10 front-left green guard
[78, 7, 81, 9], // H11 fairway right blowout
[73, 12, 75, 14], // H12 front-right Par 3 guard
[49, 11, 51, 13], // H13 greenside right
[49, 26, 51, 28], // H14 blind-crest right catcher
[33, 52, 35, 54], // H16 greenside left bowl
[58, 27, 61, 29] // H18 terrace-lip front-left guard (Gemini's round-4 move to [57,24,59,26] sat in front of the cut pin (61.2, 25.2): careful phones' par-or-better on the 18th fell from 66% to 39%, so it stays here)
];
for (let k = 0; k < BUNKERS.length; k++) {
const b = BUNKERS[k];
rect(b[0], b[1], b[2], b[3], (c, i, j) => {
if (!inRoadClear(i, j) && (kind[c] === PR || kind[c] === K.TURF || kind[c] === K.GRASS)) {
kind[c] = K.SAND; flag[c] |= F.GOLF | F.NOTREE;
}
});
}

// 4. Local flattening for Tee pads (2x3 aligned to hole) & rounded 5x5 Greens (+ 1-cell collar)
for (let m = 0; m < HOLES.length; m++) {
const ho = HOLES[m], tx = Math.round(ho.tee[0]), tz = Math.round(ho.tee[1]);
const gx = Math.round(ho.green[0]), gz = Math.round(ho.green[1]);
const dx = gx - tx, dz = gz - tz, horiz = Math.abs(dx) >= Math.abs(dz);
// Tee pad flattened locally + tiny launch pocket free of trees
rect(tx - 1, tz - 1, tx + (horiz ? 2 : 2), tz + (horiz ? 2 : 2), (c, i, j) => {
if (inRoadClear(i, j)) return;
h[c] = ho.th; kind[c] = K.TURF; flag[c] |= F.GOLF | F.NOTREE;
});
const ang = Math.atan2(dz, dx);
for (let s = 1; s <= 3; s++) {
const ci = Math.round(tx + Math.cos(ang) * s), cj = Math.round(tz + Math.sin(ang) * s);
if (ci > 0 && ci < N - 1 && cj > 0 && cj < N - 1) flag[I(ci, cj)] |= F.NOTREE;
}
// (integration) a wider launch lane: no crown within ~1.6 of the first 6 units of the line (a redbud at (43, 46) stood in front of the 17th tee and stopped every shot)
{ const ca = Math.cos(ang), sa = Math.sin(ang);
  rect(tx - 7, tz - 7, tx + 8, tz + 8, (c, i, j) => { const ux = i + .5 - tx, uz = j + .5 - tz, al = ux * ca + uz * sa, pe = Math.abs(-ux * sa + uz * ca); if (al > -.5 && al < 6.5 && pe < 1.6 + al * .12) flag[c] |= F.NOTREE; }); }

// Green: 5x5 rounded (r^2 <= 5.2 => 21 cells) flattened to gh; 1-cell turf/reed collar
const isPen = ho.n === 17;
rect(gx - 3, gz - 3, gx + 4, gz + 4, (c, i, j) => {
if (inRoadClear(i, j)) return;
const d2 = (i - gx) * (i - gx) + (j - gz) * (j - gz);
if (d2 <= 5.2) {
h[c] = ho.gh; kind[c] = K.GREEN; flag[c] |= F.GOLF | F.NOTREE;
} else if (d2 <= 10.5) {
if (isPen) {
// Ring the bog peninsula with natural reeds at h = 22 (leave boardwalk slot z=42 east open)
if ((kind[c] === K.BOG || kind[c] === K.REED) && !(j === 42 && i >= gx + 2)) {
h[c] = 22; kind[c] = K.REED; flag[c] |= F.GOLF | F.NOTREE;
}
} else if (kind[c] === PR || kind[c] === K.GRASS || kind[c] === K.TURF) {
kind[c] = K.TURF; flag[c] |= F.GOLF | F.NOTREE;
}
}
});
}

// (round 4) the 18th's apron and the lawn to the clubhouse level at 25; a sightline cut through the shore reeds from the 17th tee
{
// Smooth H18 apron & sunken h=24 pocket between H18 green (62,26) and clubhouse (65-67,29-31)
rect(59, 24, 66, 30, (c, i, j) => {
if (inRoadClear(i, j)) return;
const k = kind[c];
if (k === K.GREEN || k === K.TURF || k === PR || k === K.TRAIL) {
const d2 = (i - 62) * (i - 62) + (j - 26) * (j - 26);
if (d2 <= 10.5 || (i >= 61 && i <= 65 && j >= 26 && j <= 29)) h[c] = 25;
}
});

// Open a clean sightline window through the tall shore reeds between H17 tee (45,48) & peninsula (34,42)
// (sets F.GOLF on REED cells inside the narrow corridor so tall static reed stalks omit them)
rect(36, 42, 46, 49, (c, i, j) => {
if (kind[c] === K.REED && segDist(i + 0.5, j + 0.5, [45, 48], [34, 42]) <= 2.35) {
flag[c] |= F.GOLF | F.NOTREE;
}
});
}
// 5. Minimal 1-cell TRAIL walking paths connecting green -> next tee through prairie
const WALKS = [
[[65, 6], [68, 6]], [[88, 6], [86, 9]], [[72, 11], [70, 15]],
[[48, 15], [47, 18]], [[47, 38], [39, 34]], [[13, 35], [10, 38]],
[[37, 54], [45, 48]], [[41, 42], [45, 44]], [[62, 26], [65, 29]]
];
for (let w = 0; w < WALKS.length; w++) {
const a = WALKS[w][0], b = WALKS[w][1], steps = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 1.4);
for (let s = 0; s <= steps; s++) {
const i = Math.round(a[0] + (b[0] - a[0]) * (s / steps));
const j = Math.round(a[1] + (b[1] - a[1]) * (s / steps));
const c = I(i, j);
if (!inRoadClear(i, j) && (kind[c] === PR || kind[c] === K.GRASS)) {
kind[c] = K.TRAIL; flag[c] |= F.GOLF | F.NOTREE;
}
}
}

// 6. Sparing F.GROVE framing accents (~13 cells -> ~7 trees; preserves open prairie character)
const GROVES = [
[68, 18, 70, 20], // frames H10 right / masks old road scar
[90, 4, 92, 6], // NE prairie corner behind H11 green
[52, 18, 54, 19], // separates H13 green from H14 tee
[66, 23, 68, 25] // backdrop behind H18 green & clubhouse
];
for (let g = 0; g < GROVES.length; g++) {
const r = GROVES[g];
rect(r[0], r[1], r[2], r[3], (c, i, j) => {
if (!inRoadClear(i, j) && !(flag[c] & F.NOTREE) && (kind[c] === PR || kind[c] === K.GRASS)) {
flag[c] |= F.GROVE;
}
});
}
// (integration) the clubhouse's ground, from Gemini's C2
rect(65, 29, 68, 32, (c) => { h[c] = 25; kind[c] = K.PAVE; flag[c] |= F.GOLF | F.NOTREE; });
}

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
B.box(41.2, 24, 9.1, 44.4, 24.07, 10.9, col.conc);   // the gate apron (Gemini round 2: the trucks enter on z 10)
// ---------- C2: Static golf structures via B.box (runs right after C1 in core.js)
{
const OAK = C(0x6e5338), DKW = C(0x4a3623), PLK = C(0x8a6d4b), BRK = C(0x8c4432),
CRM = C(0xd9ceb8), SLT = C(0x3a4048), STN = C(0x7c7a74), WIN = C(0xd8b468);

// 1. 1-cell timber boardwalk from Hole 17 peninsula (36.5, 42) across reeds/water to shore (41.5, 42)
for (let i = 37; i <= 41; i++) flag[I(i, 42)] |= F.GOLF | F.NOTREE;
const by = 22.18; // slightly above peninsula h=22 and bog surface BOGY=21.72
// Longitudinal stringers & low side kerbs
B.box(36.4, by - 0.10, 42.10, 41.6, by, 42.22, DKW);
B.box(36.4, by - 0.10, 42.78, 41.6, by, 42.90, DKW);
B.box(36.5, by + 0.08, 42.06, 41.5, by + 0.15, 42.14, OAK);
B.box(36.5, by + 0.08, 42.86, 41.5, by + 0.15, 42.94, OAK);
// Transverse weathered planks + submerged pilings every 1.25u
for (let x = 36.5; x < 41.5; x += 0.36) {
const shade = (hash2(Math.floor(x * 10), 42) - 0.5) * 0.05;
B.box(x, by, 42.08, x + 0.30, by + 0.08, 42.92, [PLK[0] + shade, PLK[1] + shade, PLK[2] + shade]);
}
for (let x = 37.0; x <= 41.2; x += 1.35) {
B.box(x - 0.07, 21.0, 42.06, x + 0.07, by + 0.38, 42.20, DKW);
B.box(x - 0.07, 21.0, 42.80, x + 0.07, by + 0.38, 42.94, DKW);
}

// (round 4) a two-step timber landing from the boardwalk up onto the east bank
{
const by = 22.18, PLK = C(0x8a6d4b), DKW = C(0x4a3623);
B.box(41.45, by + 0.22, 42.10, 41.88, by + 0.34, 42.90, PLK);
B.box(41.85, by + 0.52, 42.10, 42.30, by + 0.64, 42.90, PLK);
B.box(41.45, 21.80, 42.14, 42.26, by + 0.52, 42.86, DKW);
}
// 2. Clubhouse shelter at (65-67, 29-31), flattened to h = 25, west veranda facing H18 green
// (integration) the clubhouse's ground is levelled with the course in C1
const cy = 25;
// Stone plinth & timber veranda deck
B.box(65.0, cy, 29.0, 68.0, cy + 0.22, 32.0, STN);
B.box(65.05, cy + 0.22, 29.1, 66.15, cy + 0.30, 31.9, PLK);
// Brick lower room & cream clapboard upper band
B.box(66.1, cy + 0.22, 29.2, 67.9, cy + 1.25, 31.8, BRK);
B.box(66.1, cy + 1.25, 29.2, 67.9, cy + 1.95, 31.8, CRM);
// Warm west-facing doorway & two windows overlooking H18
B.box(66.04, cy + 0.30, 30.25, 66.12, cy + 1.35, 30.75, DKW);
B.box(66.04, cy + 0.85, 29.45, 66.12, cy + 1.45, 30.00, WIN);
B.box(66.04, cy + 0.85, 31.00, 66.12, cy + 1.45, 31.55, WIN);
// Three west veranda timber posts + beam
for (const pz of [29.22, 30.50, 31.78]) B.box(65.14, cy + 0.30, pz - 0.07, 65.28, cy + 1.92, pz + 0.07, DKW);
B.box(65.12, cy + 1.88, 29.12, 65.30, cy + 2.00, 31.88, DKW);
// Stepped slate gable roof overhanging the porch
B.box(64.80, cy + 1.95, 28.85, 68.15, cy + 2.20, 32.15, SLT);
B.box(65.15, cy + 2.20, 29.15, 67.80, cy + 2.45, 31.85, SLT);
B.box(65.55, cy + 2.45, 29.55, 67.40, cy + 2.68, 31.45, SLT);
// Small brick chimney on east end
B.box(67.25, cy + 2.20, 29.60, 67.65, cy + 3.05, 30.00, BRK);
// Veranda bench
B.box(65.55, cy + 0.50, 29.35, 65.85, cy + 0.58, 30.05, OAK);
B.box(65.58, cy + 0.30, 29.40, 65.82, cy + 0.50, 29.50, DKW);
B.box(65.58, cy + 0.30, 29.90, 65.82, cy + 0.50, 30.00, DKW);

// 3. Two minimal static overlook benches on scenic tees (offset away from golfDraw's active bench)
const addBench = (x, z, y) => {
B.box(x - 0.42, y + 0.24, z - 0.14, x + 0.42, y + 0.31, z + 0.14, OAK);
B.box(x - 0.34, y, z - 0.11, x - 0.24, y + 0.24, z + 0.11, DKW);
B.box(x + 0.24, y, z - 0.11, x + 0.34, y + 0.24, z + 0.11, DKW);
};
addBench(8.6, 37.2, 28); // H16 Western Knoll overlook
addBench(46.5, 49.3, 24); // H17 Celery Bog overlook
}
   // the concrete apron at the plant's gate
// ---------- trees: 0 maple 1 hickory 2 oak 3 tulip tree 4 redbud 5 sycamore 6 ginkgo 7 spruce
const trees = LF.trees = [];
function addTree(x, z, type, scale) {
  const c = I(Math.floor(x), Math.floor(z)), s = scale || 1, r0 = [2.3, 2.1, 2.6, 1.8, 1.7, 2.2, 2.1, 1.5][type], t0 = [3, 3, 3.2, 5, 1.5, 4.4, 3.2, 1][type];
  trees.push({ x: x, z: z, y: h[c], type: type, r: r0 * (.85 + rand() * .3) * s, th: t0 * (.85 + rand() * .3) * s, u: rand(), v: Math.floor(rand() * 3), c: c });
}
for (let bj = 0; bj < N; bj += 2) for (let bi = 0; bi < N; bi += 2) {
  const i = bi + (hash2(bi + 900, bj + 33) < .5 ? 0 : 1), j = bj + (hash2(bi + 5, bj + 771) < .5 ? 0 : 1); if (!inb(i, j)) continue;
  const c = I(i, j), k = kind[c], f = flag[c]; if (f & F.NOTREE) continue;
  const e = edge[c], bank = e < 6.5 && (k === K.WOODS || k === K.GRASS || k === K.PRAIRIE);   // 紫荆夹岸: redbuds line both banks
  let p = 0; if (bank) p = .85; else if (f & F.GROVE) p = .55; else if (k === K.PRAIRIE) p = .06; else if (k === K.WOODS) p = .5; else if (k === K.GRASS) p = (f & F.TOWN) ? .2 : (f & F.GOLF) ? .1 : .05; else if (k === K.ROCK) p = .12;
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

// ---------- smooth ground (Gemini Neon, 2 Dec 2026): one set of corner heights shared by the terrain mesh, LF.gy and LF.gn.
// The author's choice: natural ground smooth, built ground voxel; localStorage 'lf.ground' = 'classic' brings back the stepped ground.
let _gMode = 'smooth';
try { if (window.localStorage && localStorage.getItem('lf.ground') === 'classic') _gMode = 'classic'; } catch (e) {}
LF.groundMode = _gMode;
const SM = LF.SM = Object.assign({ smooth: _gMode !== 'classic', breaks: _gMode !== 'classic', shores: _gMode !== 'classic', golf: _gMode !== 'classic' }, window.LF_SM || {});

const cornerY = LF.cornerY = new Float32Array(N * N * 4);   // per cell, in the top quad's order: a (i, j+1), b (i+1, j+1), c (i+1, j), d (i, j)
const smoothM = LF.smooth = new Uint8Array(N * N);
const slopeArr = LF.slope = new Float32Array(N * N);
const isW = k => k === K.WATER || k === K.CREEK || k === K.BOG;

// 1. cells under anything built that stands on the ground (LF.B boxes), and the golf tees, stay flat
const pinCell = LF.pinCell = new Uint8Array(N * N);
if (B.rec) for (let r = 0; r < B.rec.length; r += 6) {
  const x0 = B.rec[r], y0 = B.rec[r + 1], z0 = B.rec[r + 2], x1 = B.rec[r + 3], y1 = B.rec[r + 4], z1 = B.rec[r + 5];
  const i0 = cl(Math.floor(x0), 0, N - 1), i1 = cl(Math.floor(x1 - 1e-4), 0, N - 1), j0 = cl(Math.floor(z0), 0, N - 1), j1 = cl(Math.floor(z1 - 1e-4), 0, N - 1);
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const c = I(i, j), hc = h[c]; if (y0 <= hc + .25 && y1 >= hc - .25) pinCell[c] = 1; }
}
if (LF.holes) for (let m = 0; m < LF.holes.length; m++) {
  const tx = Math.round(LF.holes[m].tee[0]), tz = Math.round(LF.holes[m].tee[1]);
  for (let j = tz - 1; j <= tz + 2; j++) for (let i = tx - 1; i <= tx + 2; i++) if (inb(i, j)) pinCell[I(i, j)] = 1;
}

// 2. which cells smooth: natural kinds (and the golf course's turf), never town, lawns, houses or anything pinned
for (let c = 0; c < N * N; c++) {
  if (!SM.smooth || pinCell[c]) continue;
  const k = kind[c], f = flag[c];
  if (f & (F.TOWN | F.RES | F.LAWN)) continue;
  const nat = k === K.GRASS || k === K.SAND || k === K.WHEAT || k === K.CORN || k === K.WOODS || k === K.REED || k === K.TRAIL || k === K.ROCK || k === K.PRAIRIE;
  if (nat || (SM.golf && k === K.TURF && (f & F.GOLF))) smoothM[c] = 1;
}

// 3. each smooth cell's four corners: the average of the land around the corner, pinned to built ground, split at drops of 4 or more, pulled under the water at the shore
function calcCorner(c0, vi, vj) {
  const h0 = h[c0]; let sum = 0, cnt = 0, hasPin = false, pinMax = -1e9, nearW = false, wY = WY;
  for (let dj = -1; dj <= 0; dj++) for (let di = -1; di <= 0; di++) {
    const ni = vi + di, nj = vj + dj; if (!inb(ni, nj)) continue;
    const nc = I(ni, nj), nk = kind[nc];
    if (isW(nk)) { nearW = true; wY = nk === K.BOG ? BOGY : WY; continue; }
    const nh = h[nc];
    if (SM.breaks && Math.abs(nh - h0) >= 4) continue;   // a breakline: the bluff keeps its cliff
    if (!smoothM[nc]) { hasPin = true; if (nh > pinMax) pinMax = nh; }
    sum += nh; cnt++;
  }
  if (hasPin) return pinMax;
  if (nearW && SM.shores && h0 - wY <= 1.35) return wY - .15;
  return cnt ? sum / cnt : h0;
}
for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
  const c = I(i, j), o = c * 4, hh = h[c];
  if (!smoothM[c]) { cornerY[o] = cornerY[o + 1] = cornerY[o + 2] = cornerY[o + 3] = hh; slopeArr[c] = 0; continue; }
  const y0 = calcCorner(c, i, j + 1), y1 = calcCorner(c, i + 1, j + 1), y2 = calcCorner(c, i + 1, j), y3 = calcCorner(c, i, j);
  cornerY[o] = y0; cornerY[o + 1] = y1; cornerY[o + 2] = y2; cornerY[o + 3] = y3;
  slopeArr[c] = Math.max(y0, y1, y2, y3) - Math.min(y0, y1, y2, y3);
}

// 4. the ground height and normal, exact to the two triangles the GPU draws (diagonal a (0,1) to c (1,0))
LF.gy = (x, z) => {
  const cx = cl(x, 0, N - 1e-4), cz = cl(z, 0, N - 1e-4), i = cx | 0, j = cz | 0, o = I(i, j) * 4;
  const y0 = cornerY[o], y1 = cornerY[o + 1], y2 = cornerY[o + 2], y3 = cornerY[o + 3], fx = cx - i, fz = cz - j;
  return fx + fz >= 1 ? y1 + (1 - fx) * (y0 - y1) + (1 - fz) * (y2 - y1)   // triangle a-b-c
    : y3 + fx * (y2 - y3) + fz * (y0 - y3);   // triangle a-c-d
};
const _gnOut = [0, 1, 0];
LF.gn = (x, z, out) => {
  const dst = out || _gnOut, cx = cl(x, 0, N - 1e-4), cz = cl(z, 0, N - 1e-4), i = cx | 0, j = cz | 0, o = I(i, j) * 4;
  const y0 = cornerY[o], y1 = cornerY[o + 1], y2 = cornerY[o + 2], y3 = cornerY[o + 3], fx = cx - i, fz = cz - j;
  let nx, nz; if (fx + fz >= 1) { nx = y0 - y1; nz = y2 - y1; } else { nx = y3 - y2; nz = y3 - y0; }
  const inv = 1 / Math.hypot(nx, 1, nz); dst[0] = nx * inv; dst[1] = inv; dst[2] = nz * inv; return dst;
};

// 5. trees and ground-level spots onto the new surface (a spot above its own cell's ground, a roof or a deck, stays)
for (let k = 0; k < trees.length; k++) { const t = trees[k]; t.y = Math.min(LF.gy(t.x, t.z), LF.gy(t.x - .3, t.z), LF.gy(t.x + .3, t.z), LF.gy(t.x, t.z - .3), LF.gy(t.x, t.z + .3)); }   // (integration) on a slope the trunk sinks a little rather than float
for (const k in spots) { const s = spots[k];
  if (Array.isArray(s) && s.length === 3 && typeof s[0] === 'number' && typeof s[1] === 'number' && typeof s[2] === 'number') {
    const ci = cl(Math.floor(s[0]), 0, N - 1), cj = cl(Math.floor(s[2]), 0, N - 1); if (s[1] === h[I(ci, cj)]) s[1] = LF.gy(s[0], s[2]); } }
Object.assign(LF, { h, kind, rnd, flag, edge, ru, fld, I, inb, RIV, CRK, hwAt, nearest, segDist, col });
})();
