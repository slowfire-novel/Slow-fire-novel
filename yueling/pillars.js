// pillars.js — 十二月令谷仓穹柱 (loaded after core.js, before scene.js)
(function () {
  'use strict';

  const PI = Math.PI, TAU = PI * 2, S = 24, R = 32, STEP = TAU / S;
  const RING = { cx: 44.5, cz: 58.5, r: 4.2 };

  // 33 [y, r] rings defining 32 rows across 6 structural zones:
  // 0:foot(0-4) 1:belly(5-20) 2:waist(21-22) 3:shoulder(23-26) 4:neck(27-28) 5:cap(29-31)
  const PROF = [
    [0.00, 0.50], [0.12, 0.50], [0.24, 0.49], [0.32, 0.49], [0.33, 0.46], [0.36, 0.46],
    [0.44, 0.46], [0.52, 0.46], [0.60, 0.46], [0.68, 0.46], [0.76, 0.46], [0.84, 0.46],
    [0.92, 0.46], [1.00, 0.46], [1.08, 0.46], [1.16, 0.46], [1.24, 0.46], [1.32, 0.46],
    [1.40, 0.46], [1.48, 0.46], [1.56, 0.46], [1.64, 0.46],
    [1.68, 0.48], [1.72, 0.48],
    [1.74, 0.46], [1.85, 0.46], [1.96, 0.46], [2.06, 0.46],
    [2.12, 0.36], [2.19, 0.47],
    [2.35, 0.43], [2.48, 0.30], [2.56, 0.10]
  ];

  const zone = r => r < 5 ? 0 : r < 21 ? 1 : r < 23 ? 2 : r < 27 ? 3 : r < 29 ? 4 : 5;
  const rgb = hex => [(hex >> 16 & 255) / 255, (hex >> 8 & 255) / 255, (hex & 255) / 255];
  const pal = arr => arr.map(rgb);
  const h = (i, j) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v); };

  function stamp(s, r, s0, r0, mask) {
    const mh = mask.length, mw = mask[0].length;
    const ds = ((s - s0 + 12) % S + S) % S - 12;
    const c = ds + (mw >> 1), row = (mh >> 1) - (r - r0);
    if (c < 0 || c >= mw || row < 0 || row >= mh) return -1;
    const ch = mask[row][c];
    return ch === '.' ? -1 : ch.charCodeAt(0) - 48;
  }

  // Compact figurative marks (digits = palette indices, '.' = transparent)
  const M_BIRD   = ['...4', '4444', '.44.'];
  const M_BURST  = ['2.5.5.2', '.5.2.5.', '5.2.2.5'];
  const M_INDIGO = ['.333.', '33333', '..3..', '..3..'];
  const M_MOTH   = ['42.24', '44244', '.424.', '..2..'];
  const M_WRAP   = ['5.555.5', '.55455.', '5.555.5'];
  const M_BOLT   = [0, 0, 23, 0, 1, 0, 23, 0, 0, 1, 0, 23, 0]; // Jun r=8..20

  // Twelve month skins (m = 0 三月 ... 11 二月)
  const SKINS = [
    { // 0 三月宜草 — Gradient ground with rising density (accent 4: 赤羽)
      p: pal([0x2C2A26, 0xE6E8E2, 0xA9C2C9, 0x2E6F40, 0xC83228]),
      fn(s, r, z) {
        if (z === 0) return r === 4 ? 2 : 0;
        if (z === 2) return 3;
        if (z === 3) {
          const st = stamp(s, r, 0, 25, M_BIRD);
          if (st >= 0) return st;
          if (r >= 24 && (s <= 2 || s >= 21)) return 1;
          return (s % 2 === 0 || (r <= 24 && h(s, 9) > 0.5)) ? 1 : 2;
        }
        if (z >= 4) return 2;
        const t = (r - 5) / 15;
        if (h(s * 3 + 1, r * 5 + 7) < 0.08 + 0.70 * t * t) return 3;
        return r < 14 ? 1 : 2;
      }
    },
    { // 1 四月宜花 — Forking bare boughs packed with blossom clusters (accent 5: 举火)
      p: pal([0x1F1D22, 0xB83B68, 0xF2C6D4, 0x3B62A8, 0x6E5882, 0xF5B841]),
      fn(s, r, z) {
        if (z === 0) return r === 4 ? 0 : 3;
        if (z === 2) return 0;
        if (z === 4) return (s === 0 && r === 27) ? 5 : 4;
        if (z === 5) return 4;
        const u = (s + 6) % 12, rr = r + (((s + 6) % S) >= 12 ? 1 : 0);
        const circ = (a, b) => { const d = Math.abs(a - b); return d > 6 ? 12 - d : d; };
        let d;
        if (rr < 11) {
          const trunk = (6 + Math.round(Math.sin(rr * 0.4))) % 12;
          d = circ(u, trunk);
          if (d === 0 || (rr <= 8 && u === (trunk + 1) % 12)) return 0;
        } else {
          const span = Math.round((rr - 10) * 0.36);
          const bL = (6 - span + 12) % 12, bR = (6 + span) % 12;
          d = Math.min(circ(u, bL), circ(u, bR));
          if (d === 0 && h(s, r) < 0.72) return 0;
        }
        const bx = ((s + (r & 1)) % S) >> 1, by = r >> 1;
        if (d <= 1 || (d === 2 && h(bx, by) > 0.32)) {
          return (d <= 1 ? h(bx + 7, by) > 0.28 : h(bx + 7, by) > 0.58) ? 1 : 2;
        }
        return 4;
      }
    },
    { // 2 五月宜树 — Large soft washes (accent 5: 鹅掌楸)
      p: pal([0xE9ECE6, 0x8DB88C, 0x48754F, 0x1F3B2C, 0x6E6353, 0xE87A1E]),
      fn(s, r, z) {
        if (z === 0) return 4;
        if (z === 2) return 0;
        if (z === 3 || z === 4) return 3;
        if (z === 5) return (s === 0 && r >= 30) ? 5 : 0;
        const a = s * STEP;
        if (r < 9.0 + 4.0 * Math.sin(a + 2.4)) return 3;
        if (r < 13.0 + 4.6 * Math.cos(a - 0.6)) return 2;
        if (r < 16.8 + 4.0 * Math.sin(a + 0.3)) return 1;
        return 0;
      }
    },
    { // 3 六月宜雨 — Cut-out silhouettes on split body (accent 4: 掣电)
      p: pal([0xEEF0EA, 0x141923, 0x4A5D73, 0x8FB838, 0xFFE838]),
      fn(s, r, z) {
        if (z === 0 || z >= 4) return 1;
        if (z === 2) return s < 12 ? 0 : 1;
        if (z === 3) return (r === 24 || r === 25) ? 2 : 1;
        if (r >= 8 && r <= 20 && s === M_BOLT[r - 8]) return 4;
        if (s < 12) return (r <= 12 && h(s * 7, r * 11) > 0.80) ? 3 : 1;
        return (s === 15 || s === 18 || s === 21) ? 2 : 0;
      }
    },
    { // 4 七月宜水 — Dot-outlined flowing bands (日色为之微昏; accent 5: 焰火)
      p: pal([0x164873, 0x4DA3C4, 0xF4F7F8, 0x3E6E3B, 0xC7B89E, 0xF04E2A]),
      fn(s, r, z) {
        if (z === 0) return 3;
        if (z === 2) return (r === 21 || (s & 1)) ? 2 : 0;
        if (z === 3) {
          if (r === 23) return 4;
          const st = stamp(s, r, 0, 25, M_BURST);
          return st >= 0 ? st : 0;
        }
        if (z >= 4) return 0;
        const u = r - Math.round(1.6 * Math.sin(s * PI / 6));
        if (u === 6 || u === 10) return (s & 1) === 0 ? 2 : 0;
        if (u === 16) return (s & 1) === 1 ? 2 : 0;
        if (u > 10 && u < 16) return (u === 13 && s % 4 === 2) ? 2 : 1;
        return 0;
      }
    },
    { // 5 八月宜菌 — Applied relief in one colour (accent 3: 乳菇靛蓝)
      p: pal([0xF5F3EC, 0xDDD7C8, 0x2B2823, 0x1E4AA8]),
      fn(s, r, z) {
        if (z === 0) return r < 3 ? 2 : 1;
        if (z === 2) return r === 21 ? 2 : 0;
        if (z === 3 || z === 4) return 2;
        if (z === 5) return 0;
        const st = stamp(s, r, 0, 8, M_INDIGO);
        return st >= 0 ? st : 0;
      }
    },
    { // 6 九月宜毬 — Border-only ornament (accent 4: 帝王之蝶)
      p: pal([0x3F8C58, 0xD7EAF5, 0x1A1D1F, 0xF5F6F2, 0xE04A1E]),
      fn(s, r, z) {
        if (z === 0) return r === 1 ? 2 : r === 2 ? ((s % 4 !== 3 && (s & 1)) ? 2 : 3) : r === 3 ? 3 : 0;
        if (z === 1) return 0;
        if (z === 2) return r === 21 ? 2 : 3;
        if (z === 3) {
          const st = stamp(s, r, 0, 24, M_MOTH);
          if (st >= 0) return st;
          return ((r === 24 || r === 25) && (((s + r) & 3) === 0 || (((s - r) & 3) === 0))) ? 2 : 1;
        }
        return 1;
      }
    },
    { // 7 十月宜览 — Scatter on flat field (accent 5: 糖纸)
      p: pal([0x5E1D1B, 0x231A18, 0xD93D22, 0xF2B830, 0xF7E3B5, 0x2CB5C7]),
      fn(s, r, z) {
        if (z === 0) return (r >= 1 && r <= 2 && h(s * 5, r * 13) > 0.78) ? (h(s, r) > 0.5 ? 2 : 3) : 1;
        if (z === 2 || z === 4) return 1;
        if (z === 5) return 0;
        if (z === 1) {
          const st = stamp(s, r, 0, 8, M_WRAP);
          if (st >= 0) return st;
          const ds = ((s + 12) % S + S) % S - 12;
          if (Math.abs(ds) <= 4 && Math.abs(r - 8) <= 2) return 0;
        }
        const gy = r >> 2, ox = (s + (gy & 1) * 2) % S, gx = ox >> 2, lx = ox & 3, ly = r & 3;
        if ((lx === 1 && (ly === 1 || ly === 2)) || (lx === 2 && ly === 2)) {
          if (lx === 1 && ly === 2 && h(gx + 3, gy + 7) > 0.55) return 4;
          return h(gx, gy) > 0.45 ? 2 : 3;
        }
        return 0;
      }
    },
    { // 8 十一月宜写 — Registers of line drawing (昴宿如未化之霜数粒; accent 4: 窗之明者)
      p: pal([0x0F1629, 0x273552, 0x98A6B8, 0xF2F4F0, 0xF5B942]),
      fn(s, r, z) {
        if (z === 0) return r >= 3 ? 1 : (h(s, 4) > 0.45 ? 1 : 0);
        if (z === 2) return ((s + r) % 3 === 0) ? 3 : (h(s, r) > 0.65 ? 2 : 0);
        if (z === 3 || z === 4) return (h(s * 11, r * 3) > 0.92) ? 3 : 0;
        if (z === 5) return (r >= 30 && (s === 0 || s === 1)) ? 2 : 0;
        if (r === 10 || r === 16) return 2;
        if (r < 10) {
          if (s === 0 && (r === 7 || r === 8)) return 4;
          if ((s === 23 || s === 0 || s === 1) && r <= 8) return 1;
          return (r <= 6 && (s % 4 < 2)) ? 1 : 0;
        }
        if (r < 16) {
          const lx = s % 6, dy = r - 13;
          return ((lx === 1 || lx === 3) && dy === 0) || (lx === 2 && dy === 1) ? 2 : 0;
        }
        if (s >= 1 && s <= 4 && r === 21 - s) return 3;
        if ((s === 20 || s === 21) && (r === 18 || r === 19) && !(s === 20 && r === 19)) return 3;
        if ((s === 19 && r === 18) || (s === 22 && r === 19)) return 3;
        return 0;
      }
    },
    { // 9 十二月宜聚 — Tile mosaic (accent 5: 微丹)
      p: pal([0xF2E7D3, 0x2B2523, 0x8C3428, 0x3D6B52, 0xC9A46B, 0xF2541B]),
      fn(s, r, z) {
        if (z === 0) return r === 4 ? 4 : 2;
        if (z === 2) return ((s + r) & 1) ? 0 : 1;
        if (z === 3) return r === 23 ? 4 : 3;
        if (z >= 4) return h(s * 9, r * 7) > 0.88 ? 0 : 1;
        if (r === 5) return 4;
        const ds = ((s + 12) % S + S) % S - 12;
        if (Math.abs(ds) <= 1 && Math.abs(r - 13) <= 1) return (ds === 0 && r === 13) ? 5 : 1;
        const tx = Math.floor(s / 3), ty = Math.floor((r - 6) / 3);
        return (s % 3 === 1 && (r - 6) % 3 === 1) ? (((tx + ty) & 1) ? 2 : 3) : 0;
      }
    },
    { // 10 一月宜睡 — Aged earth surface (accent 4: 余烬犹红)
      p: pal([0x232120, 0x363331, 0x8E9BA3, 0xB8934A, 0xE83E1C]),
      fn(s, r, z) {
        if (z === 0) return 2;
        if (z === 2) return 3;
        if (z >= 3) return 0;
        const ds = ((s + 12) % S + S) % S - 12, d = Math.hypot(ds * 1.25, (r - 13) * 0.70);
        if (ds === 0 && r === 13) return 4;
        if (d < 1.38) return 2;
        if (d < 3.05) return 0;
        if (d < 4.05) return 2;
        return h(s * 13, r * 17) > 0.52 ? 1 : 0;
      }
    },
    { // 11 二月宜雪 — Geometric bands (悬桶于干，以承其津; accent 4: 辟雪车灯)
      p: pal([0xEBF2F7, 0x3A648C, 0x1A2536, 0x6B4C3B, 0xF7A61C]),
      fn(s, r, z) {
        if (z === 0) return (r === 2 && s % 3 === 0) ? 0 : 3;
        if ((r === 22 || r === 23) && s === 0) return 4;
        if (z === 2) return 0;
        if (z === 3 || z === 4) return 2;
        if (z === 5) return 0;
        if (r <= 9) { const v = Math.abs((s % 6) - 3); return (r - 5 === v || r - 5 === v + 1) ? 0 : 1; }
        if (r <= 15) {
          const lx = ((s + 3) % 6) - 3, ly = r - 12.5;
          return (Math.abs(lx) + Math.abs(ly) <= 2.2) ? 0 : 2;
        }
        const v = Math.abs(((s + 3) % 6) - 3);
        return (r - 16 === v || r - 16 === v + 1) ? 0 : 1;
      }
    }
  ];

  // Add one 5-face outward-oriented bracket shelf on August (m = 5)
  function addShelf(px, py, pz, th, r, topCol, gillCol) {
    const nx = Math.cos(th), nz = Math.sin(th), tx = nz, tz = -nx;
    const ym = py + 0.5 * (PROF[r][0] + PROF[r + 1][0]);
    const rb = 0.5 * (PROF[r][1] + PROF[r + 1][1]) - 0.01;
    const hw = 0.055, hh = 0.018, dep = 0.06;
    const pt = (sx, sy, sd) => [
      px + (rb + sd * dep) * nx + sx * hw * tx,
      ym + sy * hh,
      pz + (rb + sd * dep) * nz + sx * hw * tz
    ];
    const q = (a, b, c, d, x, y, z, col) => LF.B.quad(a, b, c, d, x, y, z, col);   // (integration) quad is a method: called bare it has no this
    q(pt(-1, -1, 1), pt(1, -1, 1), pt(1, 1, 1), pt(-1, 1, 1), nx, 0, nz, topCol);
    q(pt(-1, 1, 0), pt(-1, 1, 1), pt(1, 1, 1), pt(1, 1, 0), 0, 1, 0, topCol);
    q(pt(-1, -1, 0), pt(1, -1, 0), pt(1, -1, 1), pt(-1, -1, 1), 0, -1, 0, gillCol);
    q(pt(1, -1, 1), pt(1, -1, 0), pt(1, 1, 0), pt(1, 1, 1), tx, 0, tz, topCol);
    q(pt(-1, -1, 0), pt(-1, -1, 1), pt(-1, 1, 1), pt(-1, 1, 0), -tx, 0, -tz, topCol);
  }

  const list = [], fy = [];

  function buildPillar(m) {
    const ang = m * PI / 6, a0 = ang + PI;
    const px = RING.cx + RING.r * Math.cos(ang), pz = RING.cz + RING.r * Math.sin(ang);
    const fr = PROF[0][1];
    let gy0 = LF.gy(px, pz), minY = gy0;
    for (let k = 0; k < 8; k++) {
      const a = k * PI / 4, g = LF.gy(px + fr * Math.cos(a), pz + fr * Math.sin(a));
      if (g < minY) minY = g;
    }
    const py = minY - 0.05;
    list.push({ m: m, x: px, z: pz, y: py });
    fy.push(gy0);
    LF.B.rec.push(px - fr, py, pz - fr, px + fr, py + PROF[R][0], pz + fr);

    const sk = SKINS[m];
    const ringPts = [];
    for (let r = 0; r <= R; r++) {
      const y = py + PROF[r][0], rad = PROF[r][1], pts = [];
      for (let s = 0; s < S; s++) {
        const phi = a0 - (s - 0.5) * STEP;
        pts.push([px + rad * Math.cos(phi), y, pz + rad * Math.sin(phi)]);
      }
      ringPts.push(pts);
    }

    for (let r = 0; r < R; r++) {
      const z = zone(r), lo = ringPts[r], hi = ringPts[r + 1];
      for (let s = 0; s < S; s++) {
        const s1 = (s + 1) % S;
        const a = lo[s], b = lo[s1], c = hi[s1], d = hi[s];
        const e1x = c[0] - a[0], e1y = c[1] - a[1], e1z = c[2] - a[2];
        const e2x = d[0] - b[0], e2y = d[1] - b[1], e2z = d[2] - b[2];
        let nx = e1y * e2z - e1z * e2y, ny = e1z * e2x - e1x * e2z, nz = e1x * e2y - e1y * e2x;
        const len = Math.hypot(nx, ny, nz) || 1;
        const col = sk.p[sk.fn(s, r, z)];
        const idx = LF.B.quad(a, b, c, d, nx / len, ny / len, nz / len, col);
        if (z === 5) LF.roofs.push({ s: idx, c: col });
      }
    }

    // Flat top crown (12 convex quads, registered for snow)
    const top = ringPts[R], ctr = [px, py + PROF[R][0], pz];
    for (let k = 0; k < S; k += 2) {
      const col = sk.p[sk.fn(k, R - 1, 5)];
      const idx = LF.B.quad(ctr, top[k], top[k + 1], top[(k + 2) % S], 0, 1, 0, col);
      LF.roofs.push({ s: idx, c: col });
    }

    // August: 48 real 3D bracket shelves on the belly, clearing the front indigo patch
    if (m === 5) {
      for (let s = 0; s < S; s++) {
        const th = a0 - s * STEP;
        let r1 = 6 + Math.floor(h(s, 17) * 7);
        const r2 = 13 + Math.floor(h(s, 53) * 7);
        if ((s <= 2 || s >= 22) && r1 >= 7 && r1 <= 10) r1 = 11;
        addShelf(px, py, pz, th, r1, sk.p[0], sk.p[1]);
        addShelf(px, py, pz, th, r2, sk.p[0], sk.p[1]);
      }
    }
  }

  for (let m = 0; m < 12; m++) buildPillar(m);
  const ringGy = LF.gy(RING.cx, RING.cz);

  // Active-month marker: rotating crown finial, sundial pointer, threshold bars, night neck lantern
  const BRASS = [0.88, 0.72, 0.34], PANE = [1.0, 0.88, 0.56];
  (LF.outdoorDraw = LF.outdoorDraw || []).push(function (E, time, target) {
    const dx = target.x - RING.cx, dz = target.z - RING.cz;
    if (dx * dx + dz * dz > 8100) return;
    const m = ((E.m | 0) % 12 + 12) % 12, p = list[m];
    const ang = m * PI / 6, ca = Math.cos(ang), sa = Math.sin(ang);
    const n = E.night || 0, spin = time * 0.7;

    // 2 crossed rotating crown vanes
    const vc = [0.88 + 0.12 * n, 0.72 + 0.20 * n, 0.34 + 0.26 * n];
    LF.M.box(p.x, p.y + 2.79, p.z, 0.28, 0.24, 0.03, vc, spin, 0, 0);
    LF.M.box(p.x, p.y + 2.79, p.z, 0.28, 0.24, 0.03, vc, spin + PI / 2, 0, 0);

    // 2 sundial hub + pointer bars from ring centre
    LF.M.box(RING.cx, ringGy + 0.03, RING.cz, 0.34, 0.05, 0.34, BRASS, -ang, 0, 0);
    LF.M.box(RING.cx + 1.55 * ca, ringGy + 0.03, RING.cz + 1.55 * sa, 2.9, 0.04, 0.10, BRASS, -ang, 0, 0);

    // 4 ground threshold bars framing the active pillar's foot
    const ty = fy[m] + 0.03;
    LF.M.box(p.x + 0.66 * ca, ty, p.z + 0.66 * sa, 0.08, 0.04, 1.40, BRASS, -ang, 0, 0);
    LF.M.box(p.x - 0.66 * ca, ty, p.z - 0.66 * sa, 0.08, 0.04, 1.40, BRASS, -ang, 0, 0);
    LF.M.box(p.x - 0.66 * sa, ty, p.z + 0.66 * ca, 1.40, 0.04, 0.08, BRASS, -ang, 0, 0);
    LF.M.box(p.x + 0.66 * sa, ty, p.z - 0.66 * ca, 1.40, 0.04, 0.08, BRASS, -ang, 0, 0);

    // Night: 8 lantern panes + 9 glow points (recessed neck ring + crown spark)
    if (n > 0.05) {
      const ly = p.y + 2.10;
      for (let k = 0; k < 8; k++) {
        const a = ang + k * PI / 4, c = Math.cos(a), s = Math.sin(a);
        LF.M.box(p.x + 0.375 * c, ly, p.z + 0.375 * s, 0.04, 0.11, 0.14, PANE, -a, 0, 0);
        LF.G.pt(p.x + 0.42 * c, ly, p.z + 0.42 * s, 0.95, 1.0, 0.78, 0.36, 0.75 * n);
      }
      LF.G.pt(p.x, p.y + 2.94, p.z, 1.1, 1.0, 0.85, 0.45, 0.85 * n);
    }
  });

  LF.pillars = { RING: RING, PROF: PROF, list: list };
})();