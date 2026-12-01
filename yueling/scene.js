'use strict';
/* scene.js: turns the land into meshes, and repaints them as the year turns. */
(function () {
const LF = window.LF, THREE = window.THREE;
const { N, K, F, h, kind, rnd, flag, edge, fld, I, inb, C, mix, sst, lerp, kf, pulse, hash2, fbm, cl, Geo, WY, BOGY, trees } = LF;

const canvas = document.getElementById('world'); let renderer;
try { renderer = LF.renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' }); }
catch (e) { document.getElementById('load').textContent = '这台设备打不开三维画面（WebGL 不可用）。'; throw e; }
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = LF.scene = new THREE.Scene();
LF.camera = new THREE.PerspectiveCamera(40, 1, 1, 1600);

function toMesh(geo, mat, dyn) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(geo.p, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(geo.n, 3));
  const ca = new THREE.Float32BufferAttribute(geo.c, 3); if (dyn) ca.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('color', ca); g.setIndex(geo.ix);
  const m = new THREE.Mesh(g, mat); scene.add(m); return m;
}

// ---------- terrain: one top face per cell, side faces one block high so cliffs read as strata
const TG = new Geo(), WG = new Geo(), topS = new Int32Array(N * N).fill(-1), watS = new Int32Array(N * N).fill(-1);
const isW = k => k === K.WATER || k === K.CREEK || k === K.BOG;
const dirt = C(0x7b5c3c), strata = [C(0x8c7a62), C(0x7f6f5b), C(0x9a8a70)], cliff = [C(0xb9a98a), C(0xa8977a), C(0xc4b596)], deep = C(0x6a6258), wdeep = C(0x2b4f63), zero = [0, 0, 0];
function side(G, i, j, dx, dz, y0, y1, c) {
  if (dx === 1) G.quad([i + 1, y0, j + 1], [i + 1, y0, j], [i + 1, y1, j], [i + 1, y1, j + 1], 1, 0, 0, c);
  else if (dx === -1) G.quad([i, y0, j], [i, y0, j + 1], [i, y1, j + 1], [i, y1, j], -1, 0, 0, c);
  else if (dz === 1) G.quad([i, y0, j + 1], [i + 1, y0, j + 1], [i + 1, y1, j + 1], [i, y1, j + 1], 0, 0, 1, c);
  else G.quad([i + 1, y0, j], [i, y0, j], [i, y1, j], [i + 1, y1, j], 0, 0, -1, c);
}
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
  const c = I(i, j), k = kind[c], hh = h[c], w = isW(k), wy = k === K.BOG ? BOGY : WY;
  if (w) watS[c] = WG.quad([i, wy, j + 1], [i + 1, wy, j + 1], [i + 1, wy, j], [i, wy, j], 0, 1, 0, zero);
  else topS[c] = TG.quad([i, hh, j + 1], [i + 1, hh, j + 1], [i + 1, hh, j], [i, hh, j], 0, 1, 0, zero);
  for (const d of DIRS) {
    const ni = i + d[0], nj = j + d[1], out = !inb(ni, nj);
    if (w) { if (out) side(TG, i, j, d[0], d[1], 0, wy, wdeep); continue; }
    let nb = 0; if (!out) { const nk = kind[I(ni, nj)]; nb = isW(nk) ? Math.floor(nk === K.BOG ? BOGY : WY) : h[I(ni, nj)]; }
    const big = hh - nb >= 4 && !out;
    for (let L = nb; L < hh; L++) {
      const j0 = .93 + .14 * hash2(i * 3 + d[0] + L * 7, j * 5 + d[1]);
      let cc = L < 3 ? deep : (hh - 1 - L === 0 && !big && k !== K.ROCK && k !== K.ROAD) ? dirt : big ? cliff[L % 3] : strata[L % 3];
      side(TG, i, j, d[0], d[1], L, L + 1, [cc[0] * j0, cc[1] * j0, cc[2] * j0]);
    }
  }
}
const terrain = toMesh(TG, new THREE.MeshLambertMaterial({ vertexColors: true }), true); terrain.receiveShadow = true; terrain.castShadow = true;
const water = toMesh(WG, new THREE.MeshLambertMaterial({ vertexColors: true }), true); water.receiveShadow = true;
const tCol = terrain.geometry.attributes.color, wCol = water.geometry.attributes.color;

// ---------- the seasons as numbers
const SNOW = [[0, .6], [.5, 0], [9.55, 0], [9.95, .14], [10.05, .5], [11.1, .55], [11.34, 1], [11.75, 1], [11.99, .62]];
const ICE = [[0, .5], [.35, 0], [9.8, 0], [10.3, .9], [11.2, 1], [11.95, .7]];
LF.snowAt = T => kf(SNOW, T); LF.iceAt = T => kf(ICE, T);
const H = a => a.map(e => [e[0], C(e[1])]);
const GR = H([[0, 0x9f9160], [.45, 0x97935a], [.95, 0x6fa53f], [2.2, 0x4f9438], [4.5, 0x55903a], [5.5, 0x6c9440], [6.3, 0x5f9a3c], [7.3, 0x7f9444], [8.2, 0x978f52], [9.2, 0x9f9160]]);
const TF = H([[0, 0xa39a62], [.5, 0x8fa052], [1, 0x66b044], [3, 0x55a83c], [6.5, 0x5cb040], [7.6, 0x74a544], [8.6, 0x9a9a58], [9.5, 0xa39a62]]);
const WH = H([[0, 0x7d8f4a], [.3, 0x6a9a3c], [1.5, 0x5a9636], [2.6, 0x6aa23a], [3.2, 0xb9b048], [3.6, 0xd6b24e], [4.05, 0xd6b24e], [4.2, 0xb89c5a], [6.3, 0xa08a55], [6.6, 0x5a4630], [7.2, 0x5f5234], [7.6, 0x6f8a3c], [9, 0x74883f], [11.9, 0x7d8f4a]]);
const CS = H([[0, 0x6b5638], [1.2, 0x4f3d2a], [2.4, 0x55432c], [4, 0x4a4428], [7.2, 0x5a4a30], [7.9, 0xa8905a], [9.5, 0x9a8858], [11.9, 0x7a6a48]]);
const PRC = H([[.5, 0x7a6b4e], [1.5, 0x6e7844], [2.5, 0x628c42], [3.5, 0x5b8940], [4.5, 0x708e3e], [5.5, 0x8e9240], [6.5, 0xa68b3c], [7.5, 0xb26a2e], [8.5, 0x8c6238], [9.5, 0xa4946e], [10.5, 0xb5aa8e], [11.5, 0x988a68]]);   // the course's tallgrass, March to February
const RD = LF.reedCol = H([[0, 0xd2c7a0], [1.2, 0xc9bc92], [2, 0x7fa04a], [3, 0x5f8f3a], [6, 0x6f8f40], [7.2, 0xb09a55], [8, 0xc6b685], [10, 0xd2c7a0]]);
const LIT = [0xb5622c, 0xc2983a, 0x8a5a34, 0xc9a53a, 0xb9a04a, 0x9a7a4a, 0xe8c22e, 0x6e563a].map(C), OLD = C(0x6e563a);
const snowC = [.93, .95, .98], patch = new Float32Array(N * N), snowTh = new Float32Array(N * N), litter = LF.litter, litterType = LF.litterType;
for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const c = I(i, j), k = kind[c]; patch[c] = fbm(i * .08 + 2, j * .08 + 6);
  let th = .1 + .8 * fbm(i * .06 + 9, j * .06 + 4); if (k === K.WHEAT || k === K.CORN) th += (j % 2 ? .13 : -.13); if (k === K.WOODS) th += .08; snowTh[c] = cl(th, .04, .96); }
const P = { sand: C(0xb9a77c), rock: C(0xa39a84), road: C(0x4a4a4e), pave: C(0x8f8c85), track: C(0xb5533c), court: C(0x3f6f9f), trail: C(0xa89c84), wfloor: C(0x5b4a32), reedsoil: C(0x7d7350), bell: C(0x8a7ce2), green: C(0x6fbf4f), greenW: C(0xa5a56a) };

// ---------- (Gemini Neon, weather round 3) patchy hoarfrost that melts in the sun first and lingers in shade, dew sheen at low sun
const frostSh = new Float32Array(N * N), frostPat = new Float32Array(N * N), lowMask = new Float32Array(N * N), sunEast = new Float32Array(N * N);
LF.frostSh = frostSh;
let _wMaskInit = 0, _rfSh = null;
function initWeatherMasks() {
  _wMaskInit = 1;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const c = I(i, j), hc = h[c], hS = j < N - 1 ? h[c + N] : hc, hN = j > 0 ? h[c - N] : hc, hE = i < N - 1 ? h[c + 1] : hc, hW = i > 0 ? h[c - 1] : hc;
    const slope = cl(Math.max(0, hS - hc) * .32 + Math.max(0, hE - hc) * .22, 0, .85);
    frostSh[c] = cl(slope + cl(litter[c] * .85, 0, .65), 0, 1);
    frostPat[c] = cl(.55 * patch[c] + .30 * fbm(i * .21 + 17, j * .21 + 5) + .15 * rnd[c], 0, 1);
    lowMask[c] = Math.max(sst(19, 5, hc), sst(20, 8, Math.hypot(i - 27.5, j - 43.5)) * .92);
    // Morning sun-facing slope (+x east / slightly south) catches low-sun dew sheen brightest
    sunEast[c] = cl(.58 + (hW - hE) * .28 + (hN - hS) * .10, .2, 1.0);
  }
  if (LF.trees) for (let t = 0; t < LF.trees.length; t++) {
    const tr = LF.trees[t], r = Math.max(2, tr.r || 3), x0 = Math.max(0, (tr.x - r * 1.1) | 0), x1 = Math.min(N - 1, (tr.x + r * .6) | 0);
    const z0 = Math.max(0, (tr.z - r * 1.7) | 0), z1 = Math.min(N - 1, (tr.z + r * .25) | 0);
    for (let j = z0; j <= z1; j++) for (let i = x0; i <= x1; i++) {
      const d = Math.hypot((i - tr.x + r * .25) / (r * 1.1), (j - tr.z + r * .75) / (r * 1.3));
      if (d < 1) { const c = I(i, j); frostSh[c] = Math.max(frostSh[c], (1 - d) * .95); }
    }
  }
}

LF.paintTerrain = function (E) {
  if (!_wMaskInit) initWeatherMasks();
  const T = E.T, S = E.S, a = tCol.array, g0 = kf(GR, T), tf = kf(TF, T), cs = kf(CS, T), prc = kf(PRC, T), gg = mix(P.greenW, P.green, sst(.4, 1.1, T) * (1 - sst(8.4, 9.4, T)));
  const litA = sst(7.45, 8.2, T) * (1 - .6 * sst(9.6, 11.5, T)) + (T < 1.4 ? (1 - sst(0, 1.4, T)) * .4 : 0), age = T < 2 ? 1 : sst(8.3, 9.6, T);
  const gkA = sst(8.44, 8.58, T) * (1 - sst(9.6, 10.6, T)), bell = pulse(T, 1.1, 1.95, .2), candy = pulse(T, 7.97, 8.1, .02), wetm = 1 - .22 * E.wet, sroad = E.Sroad;
  const fShd = E.frost || 0, fSun = E.frostSun !== undefined ? E.frostSun : fShd;
  const dewS = (E.dew || 0) * (.45 + .55 * sst(-3, 5, E.elev) * (1 - sst(16, 30, E.elev)));
  const dewSun = sst(-2, 7, E.elev);
  const whc = {};
  {
    const af = cl(fSun * .42, 0, .48), ac = mix([lerp(g0[0] * .9, .9, af), lerp(g0[1] * .93, .94, af), lerp(g0[2] * .9, .98, af)], snowC, cl(S * 1.05, 0, 1) * .92);
    LF.apron.material.color.setRGB(ac[0], ac[1], ac[2]);
  }
  for (let c = 0; c < N * N; c++) {
    const s = topS[c]; if (s < 0) continue; const k = kind[c], r0 = rnd[c], v = .965 + .07 * r0, pt = patch[c]; let r, g, b, sn = 1, soft = false;
    switch (k) {
      case 0: r = g0[0] * (v + (pt - .5) * .16); g = g0[1] * v; b = g0[2] * (v - (pt - .5) * .2); soft = true;
        if (bell > 0 && (flag[c] & F.FLOOD) && r0 < .5 && edge[c] < 10) { const t = bell * .78; r = lerp(r, P.bell[0], t); g = lerp(g, P.bell[1], t); b = lerp(b, P.bell[2], t); } break;
      case 8: r = lerp(P.wfloor[0], g0[0] * .8, .45) * v; g = lerp(P.wfloor[1], g0[1] * .8, .45) * v; b = lerp(P.wfloor[2], g0[2] * .8, .45) * v; soft = true;
        if (bell > 0 && (flag[c] & F.FLOOD) && r0 < .8) { const t = bell * .85; r = lerp(r, P.bell[0], t); g = lerp(g, P.bell[1], t); b = lerp(b, P.bell[2], t); } break;
      case 9: { const ci = c % N, cj = c / N | 0, st = cj > 66 && cj < 74 && ci > 33 && ci < 53 ? ((ci >> 1) & 1 ? 1.13 : .9) : ((ci >> 1) + (cj >> 1)) & 1 ? 1.05 : .95; r = tf[0] * st; g = tf[1] * st; b = tf[2] * st; soft = true; break; }
      case 15: r = gg[0]; g = gg[1]; b = gg[2]; break;
      case 6: { const f = fld[c]; let w = whc[f]; if (!w) w = whc[f] = kf(WH, (T - (hash2(f, 3) - .5) * .22 + 12) % 12); r = w[0] * v; g = w[1] * v; b = w[2] * v; soft = true; break; }
      case 7: r = cs[0] * v; g = cs[1] * v; b = cs[2] * v; soft = true; break;
      case 4: r = P.sand[0] * v; g = P.sand[1] * v; b = P.sand[2] * v; break;
      case 16: r = lerp(P.rock[0], g0[0], .25) * v; g = lerp(P.rock[1], g0[1], .25) * v; b = lerp(P.rock[2], g0[2], .25) * v; break;
      case 5: r = P.road[0] * v; g = P.road[1] * v; b = P.road[2] * v; sn = sroad;
        if (candy > 0 && (flag[c] & F.RES) && r0 < .3) { const hue = r0 * 21; r = lerp(r, .5 + .5 * Math.sin(hue), candy); g = lerp(g, .5 + .5 * Math.sin(hue + 2.1), candy); b = lerp(b, .5 + .5 * Math.sin(hue + 4.2), candy); } break;
      case 12: r = P.pave[0] * v; g = P.pave[1] * v; b = P.pave[2] * v; sn = .5 + .5 * sroad; break;
      case 10: r = P.track[0]; g = P.track[1]; b = P.track[2]; sn = .7; break;
      case 11: r = P.court[0]; g = P.court[1]; b = P.court[2]; sn = .7; break;
      case 14: r = P.trail[0] * v; g = P.trail[1] * v; b = P.trail[2] * v; break;
      case 17: r = prc[0] * (v + (pt - .5) * .2); g = prc[1] * (v + (pt - .5) * .1); b = prc[2] * v; soft = true; break;
      case 13: r = P.reedsoil[0] * v; g = P.reedsoil[1] * v; b = P.reedsoil[2] * v; break;
      default: r = g = b = .5;
    }
    const lw = litter[c];
    if (lw > 0 && soft) {
      const lt = litterType[c]; let A = lt === 6 ? gkA : lt === 7 ? 0 : litA, ag = lt === 6 ? sst(9.3, 10, T) : age; A *= cl(lw * 1.7, 0, 1) * (k === 8 ? 1 : .8);
      if (A > 0) { const L = LIT[lt]; r = lerp(r, lerp(L[0], OLD[0], ag), A); g = lerp(g, lerp(L[1], OLD[1], ag), A); b = lerp(b, lerp(L[2], OLD[2], ag), A); }
    }
    if (wetm < 1 && k !== 15) { r *= wetm; g *= wetm; b *= wetm; }
    // (weather round 4) a brighter cool silver-blue sheen on open lawns facing the low sun
    if (dewS > .01 && (k === 0 || k === 9 || k === 15 || k === 17 || k === 6 || k === 7)) {
      // Bright cool silver-blue sheen on open sun-lit lawns/prairie; tree-shaded rings stay deeper green
      const dw = (k === 6 || k === 7) ? .30 : .66;
      const openSky = 1 - frostSh[c] * .62;
      const sBoost = .76 + .40 * sunEast[c] * dewSun;
      const dt = cl(dewS * dw * (.58 + .42 * frostPat[c]) * openSky * sBoost * (1 + .38 * lowMask[c]), 0, .74);
      r = lerp(r, .82, dt); g = lerp(g, .91, dt); b = lerp(b, .96, dt);
    }
    // Patchy per-cell hoarfrost: melts first in sun, lingers in shade & low hollows
    if (fShd > .01) {
      const fw = (k === 0 || k === 9 || k === 15 || k === 17 || k === 6 || k === 7) ? .80 : (k === 13 || k === 14) ? .36 : k === 8 ? .24 : (k === 5 || k === 12) ? .10 : 0;
      if (fw > 0) {
        const sh = frostSh[c], lf = lerp(fSun, fShd, sh);
        if (lf > .02 && (fw > .15 || lf > .72)) {
          const fp = sst(.78 - lf * .88, 1.06 - lf * .82, frostPat[c] + lowMask[c] * .16 + sh * .12);
          const ft = cl(fp * fw * (.55 + .45 * lf), 0, .84);
          if (ft > .005) { r = lerp(r, .90, ft); g = lerp(g, .94, ft); b = lerp(b, .98, ft); }
        }
      }
    }
    if (S > 0) { const t = sst(snowTh[c] - .07, snowTh[c] + .07, S) * sn; if (t > 0) { r = lerp(r, snowC[0], t); g = lerp(g, snowC[1], t); b = lerp(b, snowC[2], t); } }
    const o = s * 3; a[o] = a[o + 3] = a[o + 6] = a[o + 9] = r; a[o + 1] = a[o + 4] = a[o + 7] = a[o + 10] = g; a[o + 2] = a[o + 5] = a[o + 8] = a[o + 11] = b;
  }
  tCol.needsUpdate = true;
};

const RIVC = C(0x3f6f7c), MUD = C(0x6f6c50), BOGC = C(0x35544f), ICEC = C(0xd3e0e8);
LF.paintWater = function (E, time) {
  const a = wCol.array, T = E.T, mud = (1 - sst(.9, 1.9, T)) * .7 + sst(11.6, 12, T) * .5, ice = E.ice, sky = E.hor;
  const base = mix(mix(RIVC, MUD, mud), sky, .22), bog = mix(BOGC, sky, .18), wp = water.geometry.attributes.position.array, rivY = LF.riverY(E), bogY = LF.bogY(E);
  for (let c = 0; c < N * N; c++) {
    const s = watS[c]; if (s < 0) continue; const k = kind[c], i = c % N, j = c / N | 0, sh = 1 + (k === K.WATER ? .1 * Math.sin(LF.ru[c] * 520 - time * 1.7 + edge[c] * .7) * (1 - sst(.55, .9, ice))   // bands of light ride the river downstream, slowly: 不激不驰
      : .06 * Math.sin(time * 1.3 + i * .9 + j * .7) * (1 - ice * (k === K.BOG ? 1 : 0)));
    let r, g, b, ia = 0;
    if (k === K.BOG) { r = bog[0] * sh; g = bog[1] * sh; b = bog[2] * sh; const q = ((i + .5 - 28) / 14) ** 2 + ((j + .5 - 44) / 10) ** 2; ia = sst(.05, .2, ice - (1 - q / .55) * .75); }
    else { r = base[0] * sh; g = base[1] * sh; b = base[2] * sh; if (edge[c] > -1.3 || k === K.CREEK) ia = sst(.55, .9, ice) * .7; }
    if (ia > 0) { const w = lerp(1, 1.06, E.S); r = lerp(r, ICEC[0] * w, ia); g = lerp(g, ICEC[1] * w, ia); b = lerp(b, ICEC[2] * w, ia); }
    const o = s * 3, wy = k === K.BOG ? bogY : rivY; wp[o + 1] = wp[o + 4] = wp[o + 7] = wp[o + 10] = wy; a[o] = a[o + 3] = a[o + 6] = a[o + 9] = r; a[o + 1] = a[o + 4] = a[o + 7] = a[o + 10] = g; a[o + 2] = a[o + 5] = a[o + 8] = a[o + 11] = b;
  }
  wCol.needsUpdate = true; water.geometry.attributes.position.needsUpdate = true;
};

// ---------- buildings, windows, roofs
const bld = toMesh(LF.B, new THREE.MeshLambertMaterial({ vertexColors: true }), true); bld.castShadow = true; bld.receiveShadow = true;
const winM = toMesh(LF.WN, new THREE.MeshBasicMaterial({ vertexColors: true }), true);
const bCol = bld.geometry.attributes.color, nCol = winM.geometry.attributes.color;
{ // the young man's window: one south window on the studio's top floor
  let best = null; for (const w of LF.wins) if (w.tag === 'studio' && w.nz === 1 && (!best || w.y > best.y || (w.y === best.y && Math.abs(w.x - 62) < Math.abs(best.x - 62)))) best = w;
  if (best) { best.tag = 'yz'; LF.spots.yz = [best.x, best.y, best.z + .3]; }
  let jw = null; for (const w of LF.wins) if (w.tag === 'jw' && w.nz === 1) jw = w; if (jw) LF.spots.jwWin = [jw.x, jw.y, jw.z + .3];
}
LF.paintWindows = function (E) {
  const a = nCol.array, dark = E.night > .22, ck = E.clock, m = E.m, occ = m === 8 ? .92 : .66, shift = m === 8 ? 1.4 : 0, eve = ck >= 12, d = E.dayl;
  for (const w of LF.wins) {
    let lit;
    switch (w.tag) {
      case 'clock': lit = E.night > .15; break;
      case 'jw': lit = dark && eve && ck < 21; break;
      case 'yz': lit = dark && eve && ck < (m === 8 ? 27 : 23.5); break;
      case 'depot': lit = dark && eve && ck < 23.6 && !(LF.act && LF.act.m === 9 && !LF.act.open); break;   // while you light the candles the play is still on and the house is dark
      case 'eat': lit = dark && eve && ck < 22.5; break;
      case 'rec': lit = dark && eve && ck < 23; break;
      default: { const bed = 21.7 + w.r * 3.4 + shift, wake = 5.6 + w.r2 * 2.2; lit = dark && ((w.r * 7.31) % 1) < occ && (eve ? ck < bed : ck >= wake); if (m === 2 && w.tag === '' && w.r2 < .5 && w.x < 100) lit = false; }
    }
    let r, g, b; if (lit) { const f = .78 + .22 * w.r2; r = f; g = .8 * f; b = .44 * f; } else { r = .05 + .22 * d; g = .06 + .28 * d; b = .09 + .34 * d; }
    const o = w.s * 3; a[o] = a[o + 3] = a[o + 6] = a[o + 9] = r; a[o + 1] = a[o + 4] = a[o + 7] = a[o + 10] = g; a[o + 2] = a[o + 5] = a[o + 8] = a[o + 11] = b; w.lit = lit;
  }
  nCol.needsUpdate = true;
};
LF.paintRoofs = function (E) {
  const a = bCol.array, roofs = LF.roofs, sn = cl(E.S * 1.5, 0, 1);
  const fShd = E.frost || 0, fSun = E.frostSun !== undefined ? E.frostSun : fShd;
  if (!_rfSh || _rfSh.length !== roofs.length) {
    _rfSh = new Float32Array(roofs.length);
    const bn = typeof bNorm !== 'undefined' && bNorm && bNorm.array ? bNorm.array : null;
    for (let i = 0; i < roofs.length; i++) {
      const s = roofs[i].s, h0 = hash2(s, 31);
      if (bn) { // North (-z) & west (-x) sloped roofs stay frosted longest; flat roofs vary by shade
        const nx = bn[s * 3], nz = bn[s * 3 + 2];
        _rfSh[i] = (Math.abs(nz) > .08 || Math.abs(nx) > .08) ? cl(.52 - nz * .55 - nx * .18 + (h0 - .5) * .2, 0, 1) : cl(.12 + .78 * h0, 0, 1);
      } else _rfSh[i] = cl(.10 + .84 * h0, 0, 1);
    }
  }
  for (let i = 0; i < roofs.length; i++) {
    const rf = roofs[i], c = rf.c, sh = _rfSh[i], lf = lerp(fSun, fShd, sh);
    const ft = lf > .015 ? cl(sst(.10, .62, lf + (sh - .35) * .18) * .80, 0, .82) : 0;
    let r = lerp(c[0], .91, ft), g = lerp(c[1], .94, ft), b = lerp(c[2], .98, ft);
    if (sn > 0) { r = lerp(r, snowC[0], sn); g = lerp(g, snowC[1], sn); b = lerp(b, snowC[2], sn); }
    const o = rf.s * 3;
    a[o] = a[o + 3] = a[o + 6] = a[o + 9] = r; a[o + 1] = a[o + 4] = a[o + 7] = a[o + 10] = g; a[o + 2] = a[o + 5] = a[o + 8] = a[o + 11] = b;
  }
  bCol.needsUpdate = true;
};

// ---------- the land beyond the map: an apron runs out from the edge cells and sinks into the haze, so the world has no cut edge
{ const P = [], pos = [], idx = [], yb = LF.WY - 1.5, cx = N / 2, hE = (i, j) => Math.max(h[I(Math.min(i, N - 1), Math.min(j, N - 1))], LF.WY - .2);
  for (let i = 0; i < N; i++) P.push([i, 0]); for (let j = 0; j < N; j++) P.push([N, j]); for (let i = N; i > 0; i--) P.push([i, N]); for (let j = N; j > 0; j--) P.push([0, j]);
  const M = P.length, RS = [[1, 0], [1.45, .7], [16, 1]];
  for (const r of RS) for (const p of P) { const y = hE(p[0], p[1]); pos.push(cx + (p[0] - cx) * r[0], lerp(y, yb, r[1]), cx + (p[1] - cx) * r[0]); }
  for (let r = 0; r < 2; r++) for (let k = 0; k < M; k++) { const a = r * M + k, b = r * M + (k + 1) % M, c = a + M, d = b + M; idx.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(pos.length).map((v, k) => k % 3 === 1 ? 1 : 0), 3)); g.setIndex(idx);
  LF.apron = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ side: THREE.DoubleSide })); LF.apron.frustumCulled = false; scene.add(LF.apron); }

// ---------- trees: trunks and twigs once, leaves as cubes that come, turn and go
const PHEN = [
  { lo: [1.3, 1.85], co: [6.85, 7.5], dr: [7.5, 8.1], keep: 0, sp: 0x9bc94f, su: 0x3f8a34, fa: [0xd9432b, 0xe8792b, 0xe2a52e] },    // maple
  { lo: [1.6, 2.1], co: [7.1, 7.6], dr: [7.6, 8.15], keep: 0, sp: 0xa6c956, su: 0x4a8f38, fa: [0xe0b02e, 0xd9a02a, 0xc9912c] },     // hickory, walnut
  { lo: [1.85, 2.3], co: [7.35, 8], dr: [7.95, 8.5], keep: .14, sp: 0x9fbf62, su: 0x356f2e, fa: [0x9c4a2c, 0x8a3f2a, 0xa9622f] },   // oak
  { lo: [1.55, 2], co: [7, 7.5], dr: [7.5, 8], keep: 0, sp: 0xa8cf5a, su: 0x4b9440, fa: [0xe6bf3a, 0xdcb236, 0xe9c84a] },           // tulip tree
  { lo: [1, 1.25], co: [7, 7.5], dr: [7.5, 7.95], keep: 0, sp: 0xb23f7e, su: 0x4f9440, fa: [0xd8b84a, 0xcfae40, 0xe0c050], fl: 1 }, // redbud
  { lo: [1.8, 2.3], co: [7.2, 7.7], dr: [7.7, 8.25], keep: 0, sp: 0xa9c964, su: 0x5a9a45, fa: [0xb9954a, 0xa98545, 0xc2a055] },     // sycamore
  { lo: [1.6, 2.1], co: [7.7, 8.3], dr: [8.45, 8.56], keep: 0, sp: 0xa6d05a, su: 0x5aa040, fa: [0xf0c92a, 0xf0c92a, 0xeec020] },    // ginkgo
  { ever: 1, su: 0x2f5f3a }, { flower: 1 }];
for (const p of PHEN) { if (p.sp) p.sp = C(p.sp); if (p.su) p.su = C(p.su); if (p.fa) p.fa = p.fa.map(C); }
const BROWN = C(0x7a5a3a), TULIP = C(0xf2a33c), BARK = [0x5b4a3a, 0x5f5142, 0x4a3d30, 0x66594a, 0x3f342c, 0xa59d8c, 0x6a5a48, 0x4a3a2c].map(C);
const out4 = [0, 0, 0, 0];
function leafState(type, v, u, T, S) {
  const p = PHEN[type];
  if (p.ever) { const t = S * .55; out4[0] = 1; out4[1] = lerp(p.su[0], .93, t); out4[2] = lerp(p.su[1], .95, t); out4[3] = lerp(p.su[2], .98, t); return; }
  if (p.flower) { out4[0] = pulse(T, 2.12 + u * .12, 2.95, .12) * .95; out4[1] = TULIP[0]; out4[2] = TULIP[1]; out4[3] = TULIP[2]; return; }
  const ap = sst(lerp(p.lo[0], p.lo[1], u), lerp(p.lo[0], p.lo[1], u) + .12, T), kept = u < p.keep;
  const gone = kept ? sst(11.2 + u, 11.5 + u, T) : sst(lerp(p.dr[0], p.dr[1], u), lerp(p.dr[0], p.dr[1], u) + .1, T);
  let c = mix(p.sp, p.su, p.fl ? sst(1.85, 2.3, T) : sst(p.lo[1], p.lo[1] + 1.2, T));
  const cs = lerp(p.co[0], p.co[1], u); c = mix(c, p.fa[v], sst(cs - .15, cs + .15, T));
  if (kept) c = mix(c, BROWN, sst(8.4, 9, T));
  out4[0] = ap * (1 - gone); out4[1] = c[0]; out4[2] = c[1]; out4[3] = c[2];
}
const tr = [], lf = [];   // tr: x,y,z,sx,sy,sz,type ; lf: x,y,z,s,tab,height in the crown (-1..1)
// the larger trees carry their leaves as several round clumps on bare, bending limbs, a form taken from the trees of the film 《牛来》
function clumpTree(t, ti, rx, ry, cy) {
  const nb = 4 + (hash2(ti, 9) * 3 | 0), tb = t.type * 48 + t.v * 16, top = t.y + t.th, big = Math.max(.8, t.r / 2.2);
  for (let b = 0; b < nb; b++) {
    const an = b * 2.4 + hash2(ti, b + 1) * 1.2, rad = b ? rx * (.62 + .3 * hash2(ti + b, 3)) : 0, br = b ? rx * (.36 + .14 * hash2(b, ti + 2)) : rx * .5;
    const bx = t.x + Math.cos(an) * rad, bz = t.z + Math.sin(an) * rad, by = b ? cy + (hash2(ti, b + 5) - .55) * ry * 1.1 : cy + ry * .55, e = Math.ceil(br / .85);
    for (let iy = -e - 1; iy <= e + 1; iy++) for (let iz = -e; iz <= e; iz++) for (let ix = -e; ix <= e; ix++) {
      const hsh = hash2(ti * 31 + ix * 7 + iy * 3 + b * 57, iz * 13 + ti), dx = ix * .85 + (hsh - .5) * .3, dy = iy * .85, dz = iz * .85 + (hash2(ti + iz + b, ix + iy * 5) - .5) * .3, q = (dx * dx + dy * dy * .62 + dz * dz) / (br * br);
      if (q > 1.08 || (q < .3 && hsh > .15)) continue;
      lf.push([bx + dx, by + dy, bz + dz, .74 * (.85 + .3 * hsh), tb + ((hsh * 977 | 0) & 15), (by + dy - cy) / ry]); }
    if (b) { const y0 = top - .3 + b * .35, y1 = by - br * .55, dx = bx - t.x, dz = bz - t.z;   // a limb: out, across, then into the clump
      tr.push([t.x + dx / 2, y0, t.z, Math.abs(dx) + .22, .22, .22, t.type]); tr.push([bx, y0, t.z + dz / 2, .22, .22, Math.abs(dz) + .22, t.type]); tr.push([bx, (y0 + y1) / 2, bz, .2, Math.abs(y1 - y0) + .3, .2, t.type]); }
    if (t.type === 3 && b < 3) lf.push([bx, by + br + .3, bz, .7, 8 * 48 + b * 5]);
  }
  for (let q = 0; q < 4; q++) { const an = q * 1.571 + ti; tr.push([t.x + Math.cos(an) * .34 * big, t.y + .2, t.z + Math.sin(an) * .34 * big, .3 * big, .4, .3 * big, t.type]); }
}
const R70 = trees.map(t => t.r).sort((a, b) => a - b)[Math.floor(trees.length * .7)];
trees.forEach((t, ti) => {
  const big = Math.max(.8, t.r / 2.2); tr.push([t.x, t.y + t.th / 2, t.z, .52 * big, t.th, .52 * big, t.type]); if (t.type !== 7) { tr.push([t.x, t.y + t.th + t.r * .55, t.z, .3 * big, t.r * 1.1, .3 * big, t.type]); tr.push([t.x + .3, t.y + t.th + t.r * 1.2, t.z + .2, .16, t.r * .7, .16, t.type]); tr.push([t.x - .35, t.y + t.th + t.r * 1.05, t.z - .25, .16, t.r * .6, .16, t.type]); }
  const rx = t.r, ry = t.r * .82, cy = t.y + t.th + ry * .5, sp = 1.08, n0 = lf.length;
  if (t.type === 7) { for (let L = 0; L < 7; L++) { const rr = 1.55 - L * .23, y = t.y + 1 + L * .66, n = L < 6 ? (L < 3 ? 6 : 4) : 1; for (let a = 0; a < n; a++) { const an = a * 2 * Math.PI / n + L * .6; lf.push([t.x + Math.cos(an) * rr * .62 * (L < 6 ? 1 : 0), y, t.z + Math.sin(an) * rr * .62 * (L < 6 ? 1 : 0), Math.max(.5, rr * .62), 7 * 48, L / 3 - 1]); } } }
  else if (t.r >= R70 && t.type !== 4) clumpTree(t, ti, rx, ry, cy);
  else {
    const e = Math.ceil(rx / sp);
    for (let iy = -e; iy <= e; iy++) for (let iz = -e; iz <= e; iz++) for (let ix = -e; ix <= e; ix++) {
      const hsh = hash2(ti * 31 + ix * 7 + iy * 3, iz * 13 + ti), dx = ix * sp + (hsh - .5) * .5, dy = iy * sp * .9 + (hash2(ti + ix, iy * 9 + iz) - .5) * .4, dz = iz * sp + (hash2(ti * 3 + iz, ix + iy * 5) - .5) * .5;
      const q = (dx / rx) ** 2 + (dy / ry) ** 2 + (dz / rx) ** 2; if (q > 1.05 || (q < .46 && hsh > .12)) continue;
      lf.push([t.x + dx, cy + dy, t.z + dz, (t.type === 4 ? .66 : .9) * (.82 + .3 * hsh), t.type * 48 + t.v * 16 + ((hsh * 977 | 0) & 15), dy / ry]);
    }
    if (lf.length === n0) lf.push([t.x, cy, t.z, 1.4, t.type * 48 + t.v * 16 + 5]);
    for (let q = 0; q < 3; q++) { const s = lf[n0 + ((q * 3 + 1) % (lf.length - n0))], dx = s[0] - t.x, dz = s[2] - t.z, by = t.y + t.th - .1 + q * .45, ax = Math.abs(dx) > Math.abs(dz);
      if (ax) tr.push([t.x + dx / 2, by, t.z, Math.abs(dx) + .2, .2, .2, t.type]); else tr.push([t.x, by, t.z + dz / 2, .2, .2, Math.abs(dz) + .2, t.type]);
      tr.push([ax ? t.x + dx : t.x, (by + s[1]) / 2 + .25, ax ? t.z : t.z + dz, .18, Math.max(.7, s[1] - by + .5), .18, t.type]); }
    // the larger trees, and a few others, get more detail: sprays of small leaves at the crown's edge, and root flares
    if (t.r >= R70 || hash2(ti, 77) < .12) { const n1 = lf.length;
      for (let k = n0; k < n1; k++) { const s = lf[k], ox = s[0] - t.x, oy = s[1] - cy, oz = s[2] - t.z, d = Math.hypot(ox, oy, oz) || 1; if (d < rx * .6 || hash2(k * 5 + ti, k) < .45) continue;
        for (let u = 0; u < 1; u++) { const h2 = hash2(k + u * 17, ti + 3), h3 = hash2(k * 3 + u, ti * 7);
          lf.push([s[0] + ox / d * (.62 + .25 * h2) + (h3 - .5) * .8, s[1] + oy / d * (.6 + .2 * h3) + (h2 - .5) * .7, s[2] + oz / d * (.62 + .25 * h3) + (h2 - .5) * .8, .42 + .22 * h2, s[4], oy / ry + .15]); } }
      for (let q = 0; q < 4; q++) { const an = q * 1.571 + ti; tr.push([t.x + Math.cos(an) * .34 * big, t.y + .2, t.z + Math.sin(an) * .34 * big, .3 * big, .4, .3 * big, t.type]); } }
    if (t.type === 3) for (let q = 0; q < 3; q++) lf.push([t.x + (q - 1) * .9, cy + ry + .45, t.z + ((q * 7) % 3 - 1) * .8, .7, 8 * 48 + q * 5]);
  }
});
// tufts in the open ground: a knot of small dark blocks, as in the stills of 《牛来》
for (let c = 0; c < N * N; c++) { if (kind[c] !== K.GRASS || (flag[c] & (F.TOWN | F.NOTREE | F.GOLF | F.LAWN)) || rnd[c] < .975) continue; const i = c % N + .5, j = (c / N | 0) + .5, y = h[c];
  lf.push([i, y + .5, j, .3, 7 * 48, 1]); for (let q = 0; q < 4; q++) lf.push([i + Math.cos(q * 1.571 + c) * .27, y + .22 + (q % 2) * .12, j + Math.sin(q * 1.571 + c) * .27, .26, 7 * 48, 0]); }
// bark with a grain and leaves with a speckle, instead of flat colour
function grain(fn) { const cv = document.createElement('canvas'); cv.width = cv.height = 16; const g = cv.getContext('2d'), d = g.createImageData(16, 16); for (let k = 0; k < 256; k++) { const v = fn(k % 16, k >> 4); d.data[k * 4] = d.data[k * 4 + 1] = d.data[k * 4 + 2] = v; d.data[k * 4 + 3] = 255; } g.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(cv); t.magFilter = THREE.NearestFilter; return t; }
const leafTex = grain((x, y) => 255 - 46 * hash2(x * 3 + 1, y * 5 + 2) - (hash2(x + 7, y + 3) > .8 ? 60 : 0)), barkTex = grain((x, y) => 255 - 70 * hash2(x * 11 + 2, 3) - (hash2(x, y * 3 + 1) > .86 ? 45 : 0));
const box = new THREE.BoxGeometry(1, 1, 1), M4 = new THREE.Matrix4();
const trunks = new THREE.InstancedMesh(box, new THREE.MeshLambertMaterial({ map: barkTex }), tr.length); trunks.castShadow = true;
tr.forEach((t, k) => { M4.makeScale(t[3], t[4], t[5]); M4.setPosition(t[0], t[1], t[2]); trunks.setMatrixAt(k, M4); trunks.setColorAt(k, new THREE.Color(BARK[t[6]][0], BARK[t[6]][1], BARK[t[6]][2])); });
scene.add(trunks);
// boulders on the bluff: big rounded rocks, bluish in the shade
{ const rk = []; for (let c = 0; c < N * N; c++) { if (!(flag[c] & F.SLOPE) || !(flag[c] & F.RIGHT) || rnd[c] > .016) continue; const i = c % N, j = c / N | 0, y = h[c], s = 1.2 + rnd[c] * 60;
    rk.push([i + .5, y + s * .32, j + .5, s * 1.5, s * .7, s * 1.2], [i + .5 + .1 * s, y + s * .78, j + .45, s * .95, s * .5, s * .8]); }
  const rm = new THREE.InstancedMesh(box, new THREE.MeshLambertMaterial({ map: barkTex }), Math.max(1, rk.length)); rk.forEach((r, k) => { M4.makeScale(r[3], r[4], r[5]); M4.setPosition(r[0], r[1], r[2]); rm.setMatrixAt(k, M4); rm.setColorAt(k, new THREE.Color(.5 + .06 * (k % 3), .48 + .05 * (k % 2), .6)); });
  rm.castShadow = true; rm.receiveShadow = true; scene.add(rm); }
// fallen leaves: leaf-shaped flecks where the litter lies, drawn by the sky script's particle shader
{ const GLC = [0xd9502b, 0xdfa030, 0x9c4a2c, 0xe2a52e, 0xd6a840, 0xb9954a, 0xf0c92a, 0x8a6a45].map(C), gp = [], gc = [];
  for (let c = 0; c < N * N; c++) { if (LF.litter[c] < .3 || topS[c] < 0) continue; const i = c % N, j = c / N | 0, col = GLC[LF.litterType[c] % 8], nn = LF.litter[c] > .6 ? 2 : 1;
    for (let q = 0; q < nn; q++) { const v = .94 + .1 * hash2(c, q + 9); gp.push(i + hash2(c, q + 3), h[c] + .14, j + hash2(c + 5, q)); gc.push(Math.min(1, col[0] * v), col[1] * v, col[2] * v); } }
  LF.groundLeaves = { n: gp.length / 3, pos: new Float32Array(gp), col: new Float32Array(gc) }; }
const leaves = new THREE.InstancedMesh(box, new THREE.MeshLambertMaterial({ map: leafTex }), lf.length); leaves.castShadow = true; leaves.receiveShadow = true;
leaves.instanceMatrix.setUsage(THREE.DynamicDrawUsage); leaves.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(lf.length * 3), 3); leaves.instanceColor.setUsage(THREE.DynamicDrawUsage);
leaves.frustumCulled = false; trunks.frustumCulled = false; scene.add(leaves);
const tab = new Float32Array(9 * 48 * 4);
LF.leafCount = lf.length;
LF.paintTrees = function (E) {
  for (let ty = 0; ty < 9; ty++) for (let v = 0; v < 3; v++) for (let bn = 0; bn < 16; bn++) { leafState(ty, v, (bn + .5) / 16, E.T, E.S); const o = (ty * 48 + v * 16 + bn) * 4; tab[o] = out4[0]; tab[o + 1] = out4[1]; tab[o + 2] = out4[2]; tab[o + 3] = out4[3]; }
  const m = leaves.instanceMatrix.array, cl_ = leaves.instanceColor.array;
  for (let k = 0; k < lf.length; k++) { const l = lf[k], o = l[4] * 4, s = tab[o] * l[3], q = k * 16, sh = (.9 + .2 * ((k * 0.618) % 1)) * (1 + .13 * (l[5] || 0));
    m[q] = s; m[q + 5] = s; m[q + 10] = s; m[q + 12] = l[0]; m[q + 13] = l[1]; m[q + 14] = l[2]; m[q + 15] = 1;
    const fk = k % 7 === 3 ? 1.17 : 1; cl_[k * 3] = tab[o + 1] * sh * fk; cl_[k * 3 + 1] = tab[o + 2] * sh * fk; cl_[k * 3 + 2] = tab[o + 3] * sh; }
  leaves.instanceMatrix.needsUpdate = true; leaves.instanceColor.needsUpdate = true;
};
// how fast leaves are coming down right now (for the falling-leaf particles), and their colour
LF.leafFall = T => pulse(T, 7.45, 8.5, .25) + pulse(T, 8.44, 8.62, .04) * .6;

// ---------- corn rows and reeds
const crops = [];
for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const c = I(i, j), k = kind[c];
  if (k === K.CORN) crops.push([i + .5, h[c], j + .5, 0, rnd[c], hash2(fld[c], 3), (i % 13) / 13]);
  else if (k === K.REED && !(i >= 9 && i <= 22 && j >= 39 && j <= 48) && !(flag[c] & F.GOLF)) for (let q = 0; q < 2; q++) crops.push([i + .25 + .5 * hash2(i + q, j), h[c], j + .25 + .5 * hash2(i, j + q + 9), 1, hash2(i * 3 + q, j * 7), 0, 0]); }
const cropM = new THREE.InstancedMesh(box, new THREE.MeshLambertMaterial(), crops.length); cropM.castShadow = true; cropM.receiveShadow = true; cropM.frustumCulled = false;
cropM.instanceMatrix.setUsage(THREE.DynamicDrawUsage); cropM.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(crops.length * 3), 3); scene.add(cropM);
const CH = [[0, 0], [1.95, 0], [2.5, .22], [3.5, .7], [4.13, 1], [5, 2.3], [5.5, 2.7], [7.2, 2.6], [11.9, 2.6]];
const CC = H([[2, 0x6fae3a], [3.5, 0x3f8a2c], [5.2, 0x2f7426], [6.3, 0x6f8a38], [6.9, 0xbfa257], [7.3, 0xc8a85a], [11.9, 0xc8a85a]]), STUB = C(0xa8905a);
LF.paintCrops = function (E) {
  const T = E.T, m = cropM.instanceMatrix.array, a = cropM.instanceColor.array, rc = kf(RD, T), sn = E.S;
  for (let k = 0; k < crops.length; k++) { const p = crops[k], q = k * 16; let sx, sy, sz, r, g, b;
    if (p[3] === 1) { sx = sz = LF.fp ? .1 : .24; sy = (1.5 + p[4] * .7) * (1 - .45 * sn); r = lerp(rc[0], .93, sn * .5); g = lerp(rc[1], .94, sn * .5); b = lerp(rc[2], .97, sn * .5); }
    else {
      const Tp = T - (p[5] - .5) * .2, cut = 7.3 + p[5] * .45 + p[6] * .12; sx = .96; sz = .5;
      if (T < 1.9 || T > 9.6) { sx = sy = sz = 0; r = g = b = 0; }
      else if (T > cut) { sy = .16 * (1 - sst(9.1, 9.6, T)) * sst(0, .06, T - cut); r = STUB[0]; g = STUB[1]; b = STUB[2]; }
      else { sy = kf(CH, cl(Tp, 0, 11.9)) * (.88 + .24 * p[4]); const c = kf(CC, cl(Tp, 2, 11.9)), v = .9 + .2 * p[4]; r = c[0] * v; g = c[1] * v; b = c[2] * v; }
    }
    m[q] = sx; m[q + 5] = sy; m[q + 10] = sz; m[q + 12] = p[0]; m[q + 13] = p[1] + sy / 2; m[q + 14] = p[2]; m[q + 15] = 1; a[k * 3] = r; a[k * 3 + 1] = g; a[k * 3 + 2] = b; }
  cropM.instanceMatrix.needsUpdate = true; cropM.instanceColor.needsUpdate = true;
};

// ---------- August mushrooms in the three woods
const mush = [], jacks = LF.jacks = [];
const MB = (x, y, z, sx, sy, sz, col, u) => { mush.push([x, y, z, sx, sy, sz, col, u]); };   // centre and size of one block
const SP = {
  // 硫磺菌: overlapping orange fans with a bright yellow rim, in tiers up an old trunk (dx, dz point away from the wood)
  shelf(x, y, z, dx, dz, S, u) { for (let q = 0; q < 5; q++) { const w = (1 - q * .13) * S, o = (.42 + (q % 2) * .12) * S, sd = (q % 2 ? .22 : -.22) * S, cx = x + dx * o - dz * sd, cz = z + dz * o + dx * sd, cy = y + q * .34 * S;
      MB(cx, cy, cz, w * (dx ? .8 : 1.05), .1 * S, w * (dz ? .8 : 1.05), 0xf7d23c, u + q * .02); MB(cx - dx * .09 * S, cy + .06 * S, cz - dz * .09 * S, w * (dx ? .66 : .9), .12 * S, w * (dz ? .66 : .9), 0xf08a1c, u + q * .02); } },
  // 靛蓝乳菇: indigo all through, the cap sunk in the middle inside a paler ring; a broken one bleeds blue-green
  indigo(x, y, z, S, u, broken) { MB(x, y + .22 * S, z, .2 * S, .44 * S, .2 * S, 0x5f7fd6, u); MB(x, y + .47 * S, z, .5 * S, .08 * S, .5 * S, 0x3a5fc8, u); MB(x, y + .55 * S, z, .78 * S, .1 * S, .78 * S, 0x2f4fb8, u);
    for (let q = 0; q < 4; q++) MB(x + (q % 2 ? .27 : -.27) * S, y + .63 * S, z + (q < 2 ? .27 : -.27) * S, .26 * S, .08 * S, .26 * S, 0x8fa6e0, u); MB(x, y + .6 * S, z, .22 * S, .04 * S, .22 * S, 0x24409a, u);
    if (broken) { MB(x + .46 * S, y + .5 * S, z, .12 * S, .14 * S, .2 * S, 0x2aa58a, u); MB(x + .5 * S, y + .3 * S, z, .06 * S, .22 * S, .06 * S, 0x2aa58a, u); } },
  // 鸟巢菌: fingernail cups, each with its eggs, crowded on a scrap of wood
  nest(x, y, z, S, u) { MB(x, y + .04 * S, z, 1.4 * S, .08 * S, .52 * S, 0x5a4634, u); for (let q = 0; q < 5; q++) { const cx = x + (q - 2) * .27 * S, cz = z + ((q % 2) - .5) * .2 * S, cy = y + .08 * S, r = .1 * S;
      MB(cx - r, cy + .07 * S, cz, .04 * S, .14 * S, .24 * S, 0x8a6a45, u); MB(cx + r, cy + .07 * S, cz, .04 * S, .14 * S, .24 * S, 0x8a6a45, u); MB(cx, cy + .07 * S, cz - r, .2 * S, .14 * S, .04 * S, 0x9a7a52, u); MB(cx, cy + .07 * S, cz + r, .2 * S, .14 * S, .04 * S, 0x9a7a52, u);
      MB(cx - .03 * S, cy + .04 * S, cz, .07 * S, .05 * S, .07 * S, 0xd9d4c4, u); MB(cx + .04 * S, cy + .04 * S, cz + .03 * S, .06 * S, .05 * S, .06 * S, 0xbfb8a6, u); } },
  // 鹅膏: all white; a cup at the foot, a skirt at the waist, a smooth cap. Lovely and deadly
  amanita(x, y, z, S, u) { MB(x, y + .1 * S, z, .34 * S, .2 * S, .34 * S, 0xe9e4d6, u); MB(x, y + .62 * S, z, .15 * S, 1.05 * S, .15 * S, 0xf7f5ee, u); MB(x, y + .86 * S, z, .4 * S, .04 * S, .4 * S, 0xf2efe6, u); MB(x, y + .8 * S, z, .3 * S, .1 * S, .3 * S, 0xf7f5ee, u);
    MB(x, y + 1.17 * S, z, .92 * S, .1 * S, .92 * S, 0xfbfaf5, u); MB(x, y + 1.26 * S, z, .7 * S, .1 * S, .7 * S, 0xffffff, u); MB(x, y + 1.34 * S, z, .4 * S, .07 * S, .4 * S, 0xfffdf6, u); },
  // 类脐菇: orange, crowded at a tree's root with the stems meeting at the foot; the gills shine green at night
  jack(x, y, z, S, u) { for (let q = 0; q < 7; q++) { const an = q * .9, r = (.18 + .1 * (q % 3)) * S, hg = (.45 + .12 * (q % 3)) * S, cx = x + Math.cos(an) * r, cz = z + Math.sin(an) * r;
      MB(x + Math.cos(an) * r * .5, y + hg * .5, z + Math.sin(an) * r * .5, .1 * S, hg, .1 * S, 0xd9772a, u + q * .01); MB(cx, y + hg, cz, .3 * S, .05 * S, .3 * S, 0xf2a03a, u + q * .01); MB(cx, y + hg + .06 * S, cz, .4 * S, .08 * S, .4 * S, 0xe8621c, u + q * .01); MB(cx, y + hg + .1 * S, cz, .14 * S, .04 * S, .14 * S, 0xc24e14, u + q * .01);
      if (q % 2 === 0) jacks.push([cx, y + hg - .02 * S, cz, u]); } },
  // 鸡油菌: golden vases under the oaks, the rim rolled and wavy, blunt ridges running down the stem
  chant(x, y, z, S, u) { for (let q = 0; q < 4; q++) { const cx = x + (q % 2) * .42 * S - .2 * S, cz = z + (q >> 1) * .4 * S - .2 * S, s = S * (.8 + .15 * (q % 3));
      MB(cx, y + .12 * s, cz, .1 * s, .24 * s, .1 * s, 0xf2c94a, u); MB(cx, y + .28 * s, cz, .2 * s, .1 * s, .2 * s, 0xf5d062, u); MB(cx, y + .38 * s, cz, .34 * s, .08 * s, .34 * s, 0xf2b632, u);
      MB(cx + .14 * s, y + .44 * s, cz + .1 * s, .16 * s, .07 * s, .2 * s, 0xf7c23c, u); MB(cx - .14 * s, y + .42 * s, cz - .08 * s, .16 * s, .06 * s, .18 * s, 0xe9a82a, u); MB(cx, y + .37 * s, cz, .12 * s, .05 * s, .12 * s, 0xd9962a, u); } }
};
trees.forEach((t, ti) => {
  if (kind[t.c] !== K.WOODS || !(flag[t.c] & F.RIGHT) || hash2(ti, 77) > .5) return;
  const inW = (t.x > 14 && t.x < 48 && t.z > 82 && t.z < 118) || (t.x > 94 && t.x < 122 && t.z > 40 && t.z < 68) || (t.x > 4 && t.x < 54 && t.z > 14 && t.z < 34); if (!inW) return;
  let kd = Math.floor(hash2(ti, 5) * 6); if (t.type === 2 && hash2(ti, 6) < .5) kd = 4;                                  // chanterelles keep to the oaks
  const u = hash2(ti, 9), an = hash2(ti, 1) * 6.283, ax = t.x + Math.cos(an) * 1.5, az = t.z + Math.sin(an) * 1.5, gy = LF.gy(ax, az), big = Math.max(.8, t.r / 2.2), S = .85 + .25 * hash2(ti, 3);
  if (kd === 0) SP.shelf(t.x + .26 * big, t.y + .7, t.z, 1, 0, S * .9, u);
  else if (kd === 1) { SP.indigo(ax, gy, az, S, u, hash2(ti, 8) < .3); SP.indigo(ax + .8 * S, LF.gy(ax + .8 * S, az + .3), az + .3, S * .7, u + .05, false); }
  else if (kd === 2) SP.amanita(ax, gy, az, S, u);
  else if (kd === 3) SP.jack(t.x + .45 * big, t.y, t.z + .35 * big, S, u);
  else if (kd === 4) SP.chant(ax, gy, az, S * 1.1, u);
  else SP.nest(ax, gy, az, S * 1.1, u);
});
{ const gl = LF.spots.glade, X = gl[0], Z = gl[2], gY = (x, z) => LF.gy(x, z), ly = LF.gy(30, 101) + .6;   // the glade in 麦林 shows all six, larger
  for (let q = 0; q < 3; q++) SP.shelf(28.7 + q * 1.15, ly - .42, 102.3, 0, 1, 1.05, .08 + q * .05);
  SP.nest(30.3, ly, 101.9, 1.5, .4);
  for (let q = 0; q < 3; q++) { const x = X - 2.6 + q * 1.05, z = Z - 2.6 + (q % 2) * .8; SP.indigo(x, gY(x, z), z, 1.3 - q * .12, .3 + q * .1, q === 2); }
  SP.amanita(X + 1.8, gY(X + 1.8, Z - 2), Z - 2, 1.35, .5); SP.amanita(X + 3.1, gY(X + 3.1, Z - .9), Z - .9, 1.1, .62);
  SP.jack(27.9, gY(27.9, 99.8), 99.8, 1.35, .2); SP.jack(26.6, gY(26.6, 98.6), 98.6, 1.05, .28);
  SP.chant(X + 2.4, gY(X + 2.4, Z + 2.2), Z + 2.2, 1.45, .6); SP.chant(X + 3.6, gY(X + 3.6, Z + 3.1), Z + 3.1, 1.15, .68); }
const mushM = new THREE.InstancedMesh(box, new THREE.MeshLambertMaterial(), Math.max(1, mush.length)); mushM.frustumCulled = false; mushM.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
mush.forEach((p, k) => mushM.setColorAt(k, new THREE.Color(p[6]))); scene.add(mushM);
LF.mushUp = (T, u) => sst(5.18 + u * .3, 5.26 + u * .3, T) * (1 - sst(6 + u * .3, 6.1 + u * .3, T));
LF.paintMush = function (E) {
  const on = E.T > 5.1 && E.T < 6.5; mushM.visible = on; if (!on) return; const m = mushM.instanceMatrix.array;
  for (let k = 0; k < mush.length; k++) { const p = mush[k], s = LF.mushUp(E.T, p[7]) * (LF.mushGrow === undefined ? 1 : LF.mushGrow), q = k * 16; m[q] = p[3] * s; m[q + 5] = p[4] * s; m[q + 10] = p[5] * s; m[q + 12] = p[0]; m[q + 13] = p[1]; m[q + 14] = p[2]; m[q + 15] = 1; }
  mushM.instanceMatrix.needsUpdate = true;
};
LF.stats = { trunks: tr.length, leaves: lf.length, crops: crops.length, mush: mush.length, tris: (TG.ix.length + WG.ix.length + LF.B.ix.length) / 3 };
})();
