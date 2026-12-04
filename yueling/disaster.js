'use strict';
/* disaster.js (2 Dec, Gemini Neon): the five natural-disaster modes. Each is a world event that a 灾 button brings on in its own month
   (a ~75 s cycle: 12 s build, 42 s peak, 21 s pass; tap again and it passes in ~6 s) and a short game in that month's picker.
   Real but humane: real damage, people shelter and help each other, nobody shown hurt. Only lines the 赋 already has.
   四月 tornado first; 五月 flood, 六月 hail, 十月 fire and 一月 blizzard follow as their own parts. Loads after ui.js and gamekit.js. */
(function () {
const LF = window.LF, { M, G, Sm, E, sst, lerp, cl, hash2, gy } = LF;
const { person, SHIRT, SKIN, SHADOW } = LF.kit;
const TAU = Math.PI * 2, fr = x => x - Math.floor(x);

// ---------- the act helpers, as in acts.js's prologue (A, st and the eye are this file's own)
let A = null, GS = null, TAP = null, REL = null, st = 0;
let EYE = [0, 0, 0], F = [1, 0, 0], R = [0, 0, 1], U = [0, 1, 0];
function eye(ex, ey, ez, lx, ly, lz) {
  const k = A.shk || 0;
  if (k > .001) { ex += Math.sin(A.t * 83) * k; ey += Math.sin(A.t * 97 + 1) * k; ez += Math.sin(A.t * 71 + 2) * k; A.shk = k * Math.exp(-A.dt * 9); }
  ey = Math.max(ey, gy(ex, ez) + .35); LF.fp = [ex, ey, ez, lx, ly, lz]; EYE = [ex, ey, ez];
  const dx = lx - ex, dy = ly - ey, dz = lz - ez, l = Math.hypot(dx, dy, dz) || 1; F = [dx / l, dy / l, dz / l];
  const rl = Math.hypot(F[0], F[2]) || 1; R = [-F[2] / rl, 0, F[0] / rl];
  U = [R[1] * F[2] - R[2] * F[1], R[2] * F[0] - R[0] * F[2], R[0] * F[1] - R[1] * F[0]];
}
const vs = (r, u, f) => [EYE[0] + R[0] * r + U[0] * u + F[0] * f, EYE[1] + R[1] * r + U[1] * u + F[1] * f, EYE[2] + R[2] * r + U[2] * u + F[2] * f];
const first = k => { if (A['_' + k]) return false; A['_' + k] = 1; return true; };
const go = s => { A.s = s; A.st = 0; st = 0; };
const sfx = (n, v) => { if (LF.sfx) LF.sfx(n, v); };
const end = s => { if (first('end')) A.dur = A.t + s; };

// ---------- the shared controller
const REG = {};   // m -> { kind, label, clock, line, env(E, str, t, dt), draw(E, str, t, time, target), game }
const D = LF.disaster = {
  m: -1,          // the month whose disaster is on (-1: none)
  active: false,  // rising, at its height or passing
  fading: false,  // the 灾 button was tapped again: let it pass early
  t: 0,           // seconds into this disaster
  str: 0,         // strength 0..1
  dur: 75,        // the natural cycle (s)

  reg(m, cfg) {
    REG[m] = cfg;
    if (cfg.game && LF.actKinds) LF.actKinds[cfg.kind] = cfg.game;
    if (LF.kindClock && cfg.clock !== undefined) LF.kindClock[cfg.kind] = cfg.clock;
    if (LF.kindName && cfg.label) LF.kindName[cfg.kind] = cfg.label;
    if (LF.actPicks) {
      const list = LF.actPicks[m] || (LF.actPicks[m] = [[cfg.baseLabel || '', null]]);
      if (!list.some(it => it[1] === cfg.kind)) list.push([cfg.label, cfg.kind]);
    }
  },
  has(m) { return !!REG[m]; },
  toggle(m) {
    if (!REG[m]) return;
    if (D.active && D.m === m && !D.fading) D.fading = true;
    else { D.m = m; D.active = true; D.fading = false; D.t = 0; D.str = 0.01; }
    D.syncBtn();
  },
  stop() { D.active = false; D.fading = false; D.m = -1; D.str = 0; D.t = 0; D.syncBtn(); },
  syncBtn() {
    const b = document.getElementById('disBtn');
    if (!b) return;
    const m = E.m;
    const show = !!REG[m] && !LF.inRoom && !LF.gym && !LF.act && !LF.sitActive;
    if (b.hidden === show) b.hidden = !show;
    const on = D.active && D.m === m && !D.fading;
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
    const label = on ? '平灾' : '灾';
    if (b.textContent !== label) b.textContent = label;
  },
  // ui.js calls this right after LF.env(T)
  applyEnv(env, dt) {
    if (D.active && env.m !== D.m) D.stop();
    if (!D.active) return;
    const cfg = REG[D.m];
    if (!cfg) { D.stop(); return; }
    D.t += dt;
    if (D.fading) {
      D.str = Math.max(0, D.str - dt / 5.5);
      if (D.str <= 0.001) { D.stop(); return; }
    } else {
      const rise = sst(0, 12, D.t), fall = 1 - sst(D.dur - 21, D.dur, D.t);   // 12 s build, 42 s at its height, 21 s passing
      D.str = cl(rise * fall, 0, 1);
      if (D.t >= D.dur) { D.stop(); return; }
    }
    if (cfg.env) cfg.env(env, D.str, D.t, dt);
  },
  drawWorld(env, time, target) {
    if (!D.active || D.str <= 0.01 || (LF.act && !LF.act.ride)) return;
    const cfg = REG[D.m];
    if (cfg && cfg.draw) cfg.draw(env, D.str, D.t, time, target);
  },
  camGoal(time) {   // ui.js shot(): while a disaster is on, the 跟随 overview goes where it happens ([tx, tz, dist, az°, pol°, lift])
    if (!D.active || D.str <= 0.05) return null;
    const cfg = REG[D.m];
    return cfg && cfg.cam ? cfg.cam(D.str, D.t, time) : null;
  }
};

const disBtn = document.getElementById('disBtn');
if (disBtn) disBtn.onclick = () => D.toggle(E.m);
LF.outdoorDraw = LF.outdoorDraw || [];
LF.outdoorDraw.push(function (E0, time, target) { D.drawWorld(E0, time, target); });
LF.onFrame = LF.onFrame || [];
LF.onFrame.push(function () { D.syncBtn(); });

// ============================================================================
// 四月 (m 1): the tornado, a world event and a game (tornado · 避风)   (revised, Part 2)
// ============================================================================
const TOR_LINE = '偶有旋风，起于远陌，抟羊角而接天。';
let torSirenT = 0, torFlashT = 0;

// the painting styles repaint the sky and the light; a disaster tints the three paint colours so it reads under them
// (paintApply re-copies them from the month every frame, so the tint never accumulates)
function tintPaint(r, g, b, amt) {
  if (!LF.paintU || amt <= 0.01) return;
  const u = LF.paintU;
  if (u.uPaperCol) { const c = u.uPaperCol.value; c.r = lerp(c.r, r, amt); c.g = lerp(c.g, g, amt); c.b = lerp(c.b, b, amt); }
  if (u.uHiTint) { const c = u.uHiTint.value; c.r = lerp(c.r, r * 0.92, amt); c.g = lerp(c.g, g * 0.96, amt); c.b = lerp(c.b, b * 0.92, amt); }
  if (u.uShadowTint) { const c = u.uShadowTint.value; c.r = lerp(c.r, r * 0.45, amt * 0.8); c.g = lerp(c.g, g * 0.55, amt * 0.8); c.b = lerp(c.b, b * 0.5, amt * 0.8); }
}

function tornadoEnv(env, str, t, dt) {
  env.oc = lerp(env.oc, 0.98, str);
  env.storm = Math.max(env.storm, str);
  env.wind = Math.max(env.wind, 0.4 + 1.55 * str);
  env.rain = Math.max(env.rain, 0.35 * sst(0.15, 0.7, str));
  env.wet = Math.max(env.wet, 0.55 * str);
  env.fog = Math.max(env.fog, 0.36 * str);
  env.dayl = lerp(env.dayl, 0.30, str * 0.82);
  if (env.sunI !== undefined) env.sunI = lerp(env.sunI, 0.06, str * 0.92);
  env.top[0] = lerp(env.top[0], 0.09, str * 0.92);
  env.top[1] = lerp(env.top[1], 0.19, str * 0.92);
  env.top[2] = lerp(env.top[2], 0.14, str * 0.92);
  env.hor[0] = lerp(env.hor[0], 0.15, str * 0.92);
  env.hor[1] = lerp(env.hor[1], 0.27, str * 0.92);
  env.hor[2] = lerp(env.hor[2], 0.20, str * 0.92);
  torSirenT -= dt;
  if (torSirenT <= 0 && str > 0.3) { torSirenT = 4.6; sfx('siren', 0.4 * str); }
  torFlashT -= dt;
  if (torFlashT <= 0 && str > 0.4) {
    torFlashT = 3.0 + Math.random() * 3.2;
    LF.flash = Math.max(LF.flash || 0, 0.9 * str);
    if (LF.thunder) LF.thunder(40, 0.75 * str, true);
  }
}

function drawFunnel(fx, fz, str, time, scale, lowCloud) {   // lowCloud: in the game the cloud base comes down into a phone's frame
  const fy = gy(fx, fz), sc = scale || 1.0;
  const hTop = lowCloud ? 13.5 : 31.0;
  for (let k = 0; k < 20; k++) {   // the broad rotating wall cloud
    const a = time * 0.85 + k * (TAU / 20);
    const ring = (k % 2 ? 7.5 : 13.5) * sc;
    const cx = fx + Math.cos(a) * ring, cz = fz + Math.sin(a) * ring;
    const cy = fy + (hTop + (k % 3) * (lowCloud ? 1.2 : 2.4)) * sc;
    Sm.pt(cx, cy, cz, (10.5 + (k % 3) * 2.5) * sc * str, 0.12, 0.19, 0.15, 0.78 * str);
  }
  for (let k = 0; k < 14; k++) {   // the solid core of boxes
    const u = k / 13;
    const swayX = Math.sin(time * 2.1 + u * 4.5) * (0.5 + u * 2.0) * sc;
    const swayZ = Math.cos(time * 1.8 + u * 4.0) * (0.4 + u * 1.5) * sc;
    const w = (1.5 + u * u * 5.8) * sc * (0.65 + 0.35 * str);
    const col = lerp(0.24, 0.13, u);
    M.box(fx + swayX, fy + (1.0 + u * (hTop - 1.2)) * sc, fz + swayZ, w, (lowCloud ? 1.3 : 2.5) * sc, w, [col, col * 1.14, col * 1.04], time * (3.2 - u * 1.4) + k * 0.5);
  }
  for (let k = 0; k < 24; k++) {   // the swirling outer funnel
    const u = k / 23;
    const swayX = Math.sin(time * 2.1 + u * 4.5) * (0.5 + u * 2.0) * sc;
    const swayZ = Math.cos(time * 1.8 + u * 4.0) * (0.4 + u * 1.5) * sc;
    const a = time * (4.6 - u * 1.6) + k * 0.9;
    const r = (1.0 + u * u * 5.6) * sc * (0.65 + 0.35 * str);
    const c = lerp(0.30, 0.15, u);
    Sm.pt(fx + swayX + Math.cos(a) * r, fy + (0.8 + u * hTop) * sc, fz + swayZ + Math.sin(a) * r, (4.4 + u * 6.5) * sc * str, c, c * 1.14, c * 1.04, 0.68 * str);
  }
  for (let k = 0; k < 16; k++) {   // the broad dust foot where it meets the ground
    const a = time * 3.8 + k * (TAU / 16);
    const r = ((lowCloud ? 3.8 : 2.6) + (k % 3) * (lowCloud ? 2.8 : 2.4)) * sc;
    Sm.pt(fx + Math.cos(a) * r, fy + (0.9 + (k % 3) * 1.0) * sc, fz + Math.sin(a) * r, (6.0 + (k % 2) * 2.6) * sc * str, 0.34, 0.32, 0.26, 0.64 * str);
  }
  for (let k = 0; k < 16; k++) {   // orbiting roof sheets and timber
    const a = time * 4.5 + k * (TAU / 16);
    const rad = (2.4 + hash2(k, 411) * 5.8) * sc, py = fy + (1.2 + hash2(k, 412) * (lowCloud ? 7.5 : 11)) * sc;
    const col = k % 3 === 0 ? [.76, .75, .72] : (k % 3 === 1 ? [.58, .22, .18] : [.34, .24, .16]);
    M.box(fx + Math.cos(a) * rad, py, fz + Math.sin(a) * rad, .85 * sc, .10, .55 * sc, col, a, time * 3 + k);
  }
  for (let k = 0; k < 10; k++) {   // (damage pass, Gemini Neon) larger lifted boards, roof panels and branches circling higher
    const u = hash2(k, 415);
    const a = time * (3.8 - u * 1.4) + k * (TAU / 10);
    const rad = (3.4 + u * 6.8) * sc;
    const py = fy + (2.0 + u * (lowCloud ? 9.5 : 17.5)) * sc;
    const kind = k % 3;
    const sx = (kind === 0 ? 1.8 : (kind === 1 ? 1.45 : 1.3)) * sc;
    const sy = (kind === 2 ? 0.22 : 0.11) * sc;
    const sz = (kind === 0 ? 0.28 : (kind === 1 ? 1.05 : 0.42)) * sc;
    const col = kind === 0 ? [.62, .48, .32] : (kind === 1 ? [.78, .77, .74] : [.22, .34, .16]);
    M.box(fx + Math.cos(a) * rad, py, fz + Math.sin(a) * rad, sx, sy, sz, col, a + 0.6, time * 2.6 + k, Math.sin(time * 2 + k) * 0.7);
  }
}

function tornadoWorld(env, str, t, time) {   // (damage pass, Gemini Neon) a damage path that stays behind the funnel
  tintPaint(0.30, 0.44, 0.35, str * 0.82);
  const prog = cl(t / D.dur, 0, 1);
  const fx = lerp(16, 88, prog), fz = 68 + Math.sin(prog * 5) * 4.5;
  drawFunnel(fx, fz, str, time, 1.0);

  // (integration) the scoured track: a band of torn turf and mud behind the funnel, so the path reads from the overview
  for (let x = 17; x < fx - 2.5; x += 1.6) {
    const p = (x - 16) / 72, cz = 68 + Math.sin(p * 5) * 4.5, w = 5.2 + hash2(Math.floor(x * 3), 441) * 2.4;
    for (let h = -1; h <= 1; h += 2) {
      const z = cz + h * w * 0.25, j = hash2(Math.floor(x * 3) + h, 442);
      M.box(x, gy(x, z) + 0.05, z, 1.7, 0.1, w * 0.5, j < 0.55 ? [.31, .24, .16] : (j < 0.8 ? [.42, .37, .23] : [.24, .19, .13]), (j - 0.5) * 0.3);
    }
  }

  // snapped and leaning trees and ground scars along the track behind the funnel
  for (let k = 0; k < 9; k++) {
    const tx = 18 + k * 7.6, tz = 64 + (hash2(k, 421) - 0.5) * 11;
    if (tx > fx - 1.5) continue;
    const ty = gy(tx, tz), ang = (hash2(k, 422) - 0.5) * 2.4 + 0.7;
    M.box(tx, ty + 0.05, tz, 4.2, 0.08, 2.4, [.24, .20, .14], ang);
    if (k % 3 === 0) {   // a leaning tree, half uprooted
      M.box(tx, ty + 0.45, tz, 1.2, 0.8, 1.2, [.26, .20, .14], ang);
      M.box(tx + Math.cos(ang) * 1.1, ty + 1.55, tz + Math.sin(ang) * 1.1, 0.44, 3.6, 0.44, [.34, .23, .14], ang, 0, -0.78);
      M.box(tx + Math.cos(ang) * 2.3, ty + 2.55, tz + Math.sin(ang) * 2.3, 2.2, 1.5, 2.0, [.18, .32, .15], ang, 0, -0.55);
    } else {   // a snapped stump, the trunk and crown lying beside it
      M.box(tx - Math.cos(ang) * 1.2, ty + 0.65, tz - Math.sin(ang) * 1.2, 0.46, 1.3, 0.46, [.36, .25, .15], ang);
      M.box(tx + Math.cos(ang) * 0.8, ty + 0.34, tz + Math.sin(ang) * 0.8, 4.2, 0.40, 0.40, [.34, .23, .14], ang);
      M.box(tx + Math.cos(ang) * 2.7, ty + 0.75, tz + Math.sin(ang) * 2.7, 2.3, 1.25, 2.0, [.20, .34, .16], ang);
    }
  }

  // (integration) roofs torn open on three real buildings on the track: centre x, z, height over the ground, width, depth, tilt, then where the torn sheets land.
  // (4 Dec, the restyled halls) hall w1's damage is now on its solar canopy, hall w2's on its penthouse, and the north hall's lies on the south slope of its gable (tilt 0.695 = that slope).
  const roofs = [[59.5, 65.5, 7.3, 6.4, 2.6, 0, 64.9, 67.1, 63.9, 62.8], [60.9, 74.4, 5.56, 4.4, 2.8, 0, 66.7, 76.1, 65.7, 71.0], [75.52, 71.11, 7.085, 9.0, 2.2, 0.695, 84.2, 71.1, 83.2, 66.8]];
  for (let i = 0; i < roofs.length; i++) {
    const [bx, bz, H, w, d, tilt, s1x, s1z, s2x, s2z] = roofs[i];
    if (fx < bx - 1.0) continue;
    const by = gy(bx, bz), ny = Math.cos(tilt), nz = Math.sin(tilt);
    M.box(bx + w * 0.22, by + H + 0.13 * ny, bz + 0.13 * nz, w * 0.5, 0.16, d * 0.86, [.11, .11, .12], 0, tilt);   // the dark opening where the panels went (sits just above the roof so it shows)
    for (let r = 0; r < 4; r++) M.box(bx + w * 0.02 + r * w * 0.13, by + H + 0.27 * ny, bz + 0.27 * nz, 0.18, 0.16, d * 0.92, [.72, .58, .38], 0, tilt);   // pale rafters showing
    M.box(s1x, gy(s1x, s1z) + 0.10, s1z, 2.3, 0.09, 1.5, [.58, .24, .19], 0.5);   // torn roof sheets on the ground nearby
    M.box(s2x, gy(s2x, s2z) + 0.10, s2z, 1.9, 0.09, 1.3, [.76, .75, .72], -0.6);
  }

  if (fx > 45.0) {   // a shed knocked flat (open ground at 46.5, 62.5)
    const sx = 46.5, sz = 62.5, sy = gy(sx, sz);
    M.box(sx, sy + 0.08, sz, 4.6, 0.10, 3.6, [.26, .21, .15], 0.25);
    M.box(sx - 1.1, sy + 0.24, sz + 0.4, 2.8, 0.18, 2.2, [.60, .48, .34], 0.35, 0.12);
    M.box(sx + 1.2, sy + 0.26, sz - 0.5, 2.6, 0.18, 2.0, [.56, .44, .30], -0.45, -0.14);
    M.box(sx + 0.2, sy + 0.44, sz + 0.1, 3.2, 0.12, 2.4, [.74, .73, .70], 0.18, 0.22);
    M.box(sx - 0.6, sy + 0.55, sz - 0.8, 2.8, 0.14, 0.26, [.40, .28, .17], 0.72);
  }

  const fences = [[26, 73.2, 0.08], [55, 62.2, -0.12]];   // fence lines down along the edges of the path
  for (let i = 0; i < fences.length; i++) {
    const [ex, ez, ry] = fences[i];
    if (fx < ex) continue;
    for (let k = 0; k < 4; k++) {
      const px = ex + k * 2.8, pz = ez + (k % 2 ? 0.3 : -0.2), py = gy(px, pz);
      if (px > fx - 1.0) continue;
      M.box(px, py + 0.28, pz, 0.18, 1.1, 0.18, [.42, .30, .18], ry, 0.95 + (k % 2) * 0.25);
      M.box(px + 1.3, py + 0.16, pz + 0.4, 2.6, 0.12, 0.95, [.64, .54, .38], ry + 0.1, 1.32);
    }
  }

  if (fx > 51.0) {   // a car turned on its side
    const cx = 52.5, cz = 72.2, cy = gy(cx, cz), ry = 0.42;
    M.box(cx, cy + 0.92, cz, 3.8, 1.65, 1.25, [.26, .40, .58], ry);
    M.box(cx - 0.15, cy + 0.95, cz - 0.72, 2.0, 1.40, 0.65, [.18, .25, .32], ry);
    M.box(cx, cy + 0.92, cz + 0.66, 3.5, 1.45, 0.14, [.16, .16, .17], ry);
    for (const dx of [-1.15, 1.15]) for (const dy of [-0.52, 0.52]) {
      M.box(cx + dx * Math.cos(ry), cy + 0.92 + dy, cz - dx * Math.sin(ry) + 0.76, 0.56, 0.56, 0.28, [.10, .10, .11], ry);
    }
  }

  const poles = [[38, 65.2, 0.62], [70, 71.0, -0.58]];   // two utility poles leaning, a line down
  for (let i = 0; i < poles.length; i++) {
    const [px, pz, tilt] = poles[i];
    if (fx < px - 1.0) continue;
    const py = gy(px, pz);
    M.box(px + tilt * 1.4, py + 2.8, pz, 0.34, 6.4, 0.34, [.30, .21, .13], 0, 0, tilt);
    M.box(px + tilt * 2.9, py + 5.3, pz, 2.2, 0.20, 0.20, [.34, .24, .15], 0, 0, tilt);
    M.box(px + tilt * 3.1 + 1.4, py + 2.9, pz + 0.3, 3.6, 0.06, 0.06, [.12, .12, .13], 0.2, 0, -0.85);
  }

  for (let k = 0; k < 14; k++) {   // boards, sheet metal and branches scattered across the ground
    const dx = 19 + k * 4.8, dz = 62 + hash2(k, 431) * 13;
    if (dx > fx - 1.0) continue;
    const dy = gy(dx, dz), ang = hash2(k, 432) * TAU;
    const kind = k % 3;
    const sx = kind === 0 ? 2.0 : (kind === 1 ? 1.5 : 1.6);
    const sz = kind === 0 ? 0.32 : (kind === 1 ? 1.1 : 0.26);
    const col = kind === 0 ? [.66, .52, .34] : (kind === 1 ? [.76, .75, .72] : [.28, .22, .14]);
    M.box(dx, dy + 0.09, dz, sx, 0.09, sz, col, ang);
  }

  const groups = [[52, 71, 64, 71], [82, 54, 92, 56], [126, 66, 136, 68]];   // people taking shelter on campus, in West Lafayette and in Lafayette
  const u = cl(str * 1.25, 0, 1);
  for (let g = 0; g < groups.length; g++) {
    const gr = groups[g];
    for (let k = 0; k < 4; k++) {
      const px = lerp(gr[0] + k * 2.0, gr[2], u), pz = gr[1] + (k % 2 ? 1.4 : -1.4);
      person(px, pz, SHIRT[(g * 3 + k) % 8], 0.95, gy(px, pz), 0);
    }
  }
}

// ---------- 避风: run west across the open pitch (clear of the maple at 56.5, 70.5) to the storm cellar
function tornadoGame() {
  A = LF.act; st = A.st; GS = LF.g; TAP = GS.tap; REL = GS.rel;
  const t = A.t, dt = A.dt;
  const START_X = 53.6, DOOR_X = 36.0, DOOR_Z = 70.0;
  if (first('i')) {
    A.hint = '左右拖：避风向窖 · 点一下：招呼同行';
    A.look = false; A.clock = 15.2;
    A.ezk = LF.gameKit ? LF.gameKit.ease('tornado') : 1;
    A.px = START_X; A.pz = 70.0; A.vz = 0; A.spd = 1.0;
    A.saved = 0; A.hits = 0; A.sirenT = 0.2;
    A.hud = '旋风逼近，招呼同行速入地窖！';
    A.nbr = [
      { x: 49.0, z: 68.7, ok: false, fx: 49.0, fz: 68.7 },
      { x: 44.5, z: 71.3, ok: false, fx: 44.5, fz: 71.3 },
      { x: 40.2, z: 68.9, ok: false, fx: 40.2, fz: 68.9 }
    ];
    A.deb = [];
    for (let k = 0; k < 5; k++) A.deb.push({ x: 50.8 - k * 2.9, z: 66 + (k % 2) * 8, vz: k % 2 ? -2.2 : 2.2, yOff: 0.72 + (k % 3) * 0.25, cd: 0 });
    end(30);
  }
  const ezk = A.ezk || 1;
  tornadoEnv(E, A.s === 0 ? 0.94 : 0.72, t, dt);
  tintPaint(0.18, 0.32, 0.24, 0.92);
  if (LF.paintU && LF.paintU.uRamp) LF.paintU.uRamp.value.w = Math.min(LF.paintU.uRamp.value.w, 0.08);   // less paper under the storm (paintApply resets it each frame)

  if (A.s === 0) {
    A.sirenT -= dt;
    if (A.sirenT <= 0) { A.sirenT = 4.2; sfx('siren', 0.45); }
    const sx = GS.down ? cl(GS.dx * 3.4, -1, 1) : 0;   // facing west, screen right is −z
    const gust = Math.sin(t * 1.45) > 0.45 ? 1.0 : 0.0;
    A.vz += (-sx * 3.2 + gust * 0.72 - A.vz) * Math.min(1, dt * 8);
    A.pz = cl(A.pz + A.vz * dt, 67.6, 72.4);
    const wantSpd = (gust > 0.5 ? 0.90 : 1.24) * (ezk > 1 ? 1.07 : 1.0);   // ~15–18 s across 17.6 units
    A.spd += (wantSpd - A.spd) * Math.min(1, dt * 3.8);
    A.px = Math.max(DOOR_X, A.px - A.spd * dt);

    const waveR = (TAP ? 3.5 : 2.1) * ezk;
    for (let k = 0; k < A.nbr.length; k++) {
      const nb = A.nbr[k];
      if (!nb.ok && Math.hypot(nb.x - A.px, nb.z - A.pz) < waveR) {
        nb.ok = true; A.saved++;
        A.hud = `已招呼 ${A.saved}/3 人同行，速入地窖！`;
        if (LF.gameKit) LF.gameKit.hit(0.8, 'ting'); else sfx('ting', 0.7);
      }
      if (nb.ok) {
        const tx = A.px + 0.95 + k * 0.55, tz = A.pz + (k - 1) * 0.45;
        nb.fx += (tx - nb.fx) * Math.min(1, dt * 5);
        nb.fz += (tz - nb.fz) * Math.min(1, dt * 5);
      }
    }

    const dSpdMul = ezk > 1 ? 0.82 : 1.0;
    for (let k = 0; k < A.deb.length; k++) {
      const d = A.deb[k];
      d.cd = Math.max(0, d.cd - dt);
      d.z += d.vz * dSpdMul * dt;
      if (d.z < 65.5) { d.z = 65.5; d.vz = Math.abs(d.vz); }
      if (d.z > 74.5) { d.z = 74.5; d.vz = -Math.abs(d.vz); }
      if (d.cd <= 0 && Math.hypot(d.x - A.px, d.z - A.pz) < 0.72) {
        d.cd = 0.85; A.hits++;
        A.px = Math.min(START_X, A.px + 0.75); A.spd = 0.55;
        if (LF.gameKit) LF.gameKit.miss('thud'); else sfx('thud', 0.75);
      }
    }

    if (LF.gameKit) {
      for (let k = 0; k < A.nbr.length; k++) {
        const nb = A.nbr[k];
        if (!nb.ok && nb.x < A.px + 1) { LF.gameKit.marker(nb.x, gy(nb.x, nb.z) + 1.5, nb.z, '招呼', '#ffd95e'); break; }
      }
      const dDoor = Math.max(1, Math.round(A.px - DOOR_X));
      LF.gameKit.marker(DOOR_X, gy(DOOR_X, DOOR_Z) + 1.35, DOOR_Z, '地窖 ' + dDoor + ' 米', '#8ff5b0');
    }

    if (A.px <= DOOR_X + 0.65 || st > 24.0) {
      const reached = A.px <= DOOR_X + 0.65;
      go(1); A.hint = ''; A.look = true;
      sfx('door', 0.8);
      const totalIn = reached ? A.saved + 1 : A.saved;
      const finHud = reached ? `共 ${totalIn} 人入窖避风 · ${TOR_LINE}` : TOR_LINE;
      A.hud = finHud;
      A.dur = A.t + 5.5;
      if (LF.gameKit) {
        if (reached) LF.gameKit.hit(1.1, 'cheer');
        LF.gameKit.result({ key: 'tornado', score: totalIn, unit: '人', better: 'high', ok: reached, line: TOR_LINE });
        A.hud = finHud;
      }
    }
  }

  const py = gy(A.px, A.pz);
  const bob = A.s === 0 ? Math.abs(Math.sin(t * 9.5)) * 0.05 : 0;
  const funX = lerp(13, 25, cl(t / 24, 0, 1)), funZ = lerp(65, 71, cl(t / 24, 0, 1));
  if (A.s === 0) eye(A.px, py + 1.28 + bob, A.pz, DOOR_X - 12, py + 3.2, DOOR_Z);
  else eye(DOOR_X + 0.4, gy(DOOR_X, DOOR_Z) + 1.0, DOOR_Z, funX, py + 9.0, funZ);
  drawFunnel(funX, funZ, 0.96, t, 0.92, true);

  const dy = gy(DOOR_X - 1.2, DOOR_Z);   // the concrete storm cellar at the west edge of the pitch
  M.box(DOOR_X - 1.4, dy + 0.65, DOOR_Z, 1.5, 1.3, 2.2, [.46, .46, .44]);
  M.box(DOOR_X - 0.65, dy + 0.55, DOOR_Z, 0.16, 1.1, 1.35, [.14, .28, .18]);
  M.box(DOOR_X - 0.55, dy + 0.55, DOOR_Z - 0.72, 0.55, 1.05, 0.08, [.32, .34, .32], 0.45);
  G.pt(DOOR_X - 0.5, dy + 1.45, DOOR_Z, 0.6, 0.55, 0.98, 0.65, 0.92);

  for (let k = 0; k < A.nbr.length; k++) {
    const nb = A.nbr[k];
    const nx = nb.ok ? nb.fx : nb.x, nz = nb.ok ? nb.fz : nb.z;
    person(nx, nz, SHIRT[(k + 2) % 8], 0.95, gy(nx, nz), nb.ok ? Math.PI : 0);
  }
  for (let k = 0; k < A.deb.length; k++) {
    const d = A.deb[k];
    const yy = gy(d.x, d.z) + d.yOff;
    M.box(d.x, yy, d.z, 0.68, 0.08, 0.44, k % 2 ? [.74, .73, .70] : [.36, .26, .16], t * 5 + k, t * 3);
    M.box(d.x, gy(d.x, d.z) + 0.02, d.z, 0.52, 0.02, 0.34, SHADOW);
  }

  // (damage pass, Gemini Neon) things breaking loose near the pitch as the funnel passes
  const gTip = sst(4.5, 7.5, t);   // 1) a goal frame on the north touchline tipping over
  if (gTip > 0.15 && first('gTip')) sfx('crack', 0.55);
  const gx = 41.2, gz = 65.6, gy0 = gy(gx, gz);
  const gAng = gTip * 1.48;
  const gc = Math.cos(gAng), gs = Math.sin(gAng);
  const gCol = [.88, .88, .86];
  M.box(gx - 1.5, gy0 + 1.05 * gc, gz + 1.05 * gs, 0.14, 2.1, 0.14, gCol, 0, gAng);
  M.box(gx + 1.5, gy0 + 1.05 * gc, gz + 1.05 * gs, 0.14, 2.1, 0.14, gCol, 0, gAng);
  M.box(gx, gy0 + 2.1 * gc, gz + 2.1 * gs, 3.15, 0.14, 0.14, gCol, 0, gAng);
  M.box(gx - 1.5, gy0 + 0.5 * gc, gz - 0.6 * gc + 0.5 * gs, 0.10, 1.3, 0.10, [.72, .72, .70], 0, gAng - 0.55);
  M.box(gx + 1.5, gy0 + 0.5 * gc, gz - 0.6 * gc + 0.5 * gs, 0.10, 1.3, 0.10, [.72, .72, .70], 0, gAng - 0.55);
  for (let k = 0; k < 4; k++) {   // 2) boards sliding off the bleachers on the south side (outside the 67.6–72.4 lane)
    const bU = sst(2.5 + k * 2.4, 5.2 + k * 2.4, t);
    if (k === 0 && bU > 0.2 && first('bSlide')) sfx('wood', 0.5);
    const bx = 49.5 - k * 2.6 - bU * 1.1;
    const bz = lerp(75.2, 73.4 + (k % 2) * 0.45, bU);
    const by = gy(bx, bz) + lerp(0.95 - (k % 2) * 0.35, 0.08, bU);
    M.box(bx, by, bz, 2.4, 0.10, 0.36, [.68, .54, .36], bU * (k % 2 ? 0.55 : -0.42), bU * 0.25);
  }
  const trFall = sst(6.5, 9.5, t);   // 3) a tree going down at a distance, beyond the cellar
  if (trFall > 0.85 && first('trFall')) {
    sfx('thud', 0.65);
    Sm.pt(28.5, gy(28.5, 65.8) + 0.8, 65.8, 4.2, 0.34, 0.32, 0.26, 0.65);
  }
  const trx = 29.8, trz = 65.8, try0 = gy(trx, trz);
  const tAng = trFall * 1.42;
  const tc = Math.cos(tAng), ts = Math.sin(tAng);
  M.box(trx, try0 + 0.55, trz, 0.52, 1.1, 0.52, [.34, .23, .14]);
  M.box(trx - ts * 2.2, try0 + 0.9 + tc * 2.2, trz, 0.48, 4.6, 0.48, [.34, .23, .14], 0, 0, tAng);
  M.box(trx - ts * 4.4, try0 + 0.9 + tc * 4.4, trz, 2.8, 2.2, 2.6, [.18, .32, .15], 0.2, 0, tAng);
}

D.reg(1, {
  kind: 'tornado', label: '避风', baseLabel: '踢球', clock: 15.2, line: TOR_LINE,
  env: tornadoEnv, draw: tornadoWorld, game: tornadoGame,
  cam: (str, t) => [Math.max(22, lerp(16, 88, cl(t / D.dur, 0, 1)) - 7), 68, 46, 22, 56, 0.08]   // the overview follows the funnel along its track; (integration) closer and a little behind it, so the damage path shows
});

// ============================================================================
// 五月 (m 2): the Wabash flood, a world event and a game (flood · 筑堤); no 赋 line (the author's choice)
// ============================================================================
const WY = 2.72, FLOOD_CREST = 1.85;
let floodTiles = null;

function getFloodTiles() {   // 4 × 4 sheets over the flood plain that lie below the crest, built once
  if (floodTiles) return floodTiles;
  floodTiles = [];
  const N = LF.N || 176, flag = LF.flag, FL = LF.F;
  if (!flag || !FL) return floodTiles;
  for (let j = 2; j < N - 2; j += 4) {
    for (let i = 2; i < N - 2; i += 4) {
      let hasF = false, minY = 99;
      for (let dj = 0; dj < 4; dj++) for (let di = 0; di < 4; di++) {
        const idx = (i + di) + (j + dj) * N;
        if (flag[idx] & FL.FLOOD) { hasF = true; const y0 = gy(i + di + 0.5, j + dj + 0.5); if (y0 < minY) minY = y0; }
      }
      if (hasF && minY < WY + FLOOD_CREST + 0.1) floodTiles.push([i + 2, j + 2, minY]);
    }
  }
  return floodTiles;
}

function floodEnv(env, str, t, dt) {
  env.oc = lerp(env.oc, 0.93, str);
  env.rain = Math.max(env.rain, 0.85 * str);
  env.wet = Math.max(env.wet, str);
  env.fog = Math.max(env.fog, 0.34 * str);
  env.wind = Math.max(env.wind, 0.35 + 0.55 * str);
  env.dayl = lerp(env.dayl, 0.44, str * 0.72);
  if (env.sunI !== undefined) env.sunI = lerp(env.sunI, 0.14, str * 0.88);
  env.top[0] = lerp(env.top[0], 0.20, str * 0.85);
  env.top[1] = lerp(env.top[1], 0.24, str * 0.85);
  env.top[2] = lerp(env.top[2], 0.26, str * 0.85);
  env.hor[0] = lerp(env.hor[0], 0.32, str * 0.85);
  env.hor[1] = lerp(env.hor[1], 0.36, str * 0.85);
  env.hor[2] = lerp(env.hor[2], 0.35, str * 0.85);
}

function drawFloodWater(str, time, maxX) {   // maxX keeps the sheets off the dry side behind the levee in 筑堤
  const tiles = getFloodTiles();
  const crestY = WY + FLOOD_CREST * str;
  const colA = [0.28, 0.35, 0.25], colB = [0.33, 0.39, 0.28];
  for (let k = 0; k < tiles.length; k++) {
    const tl = tiles[k];
    if (maxX !== undefined && tl[0] > maxX) continue;
    if (crestY <= tl[2] + 0.04) continue;
    const wave = Math.sin(time * 2.2 + tl[0] * 0.3 + tl[1] * 0.2) * 0.03;
    M.box(tl[0], crestY + wave, tl[1], 4.08, 0.10, 4.08, (k & 1) ? colA : colB);
  }
}

function floodWorld(env, str, t, time) {
  tintPaint(0.46, 0.50, 0.49, str * 0.65);
  drawFloodWater(str, time);
  const crestY = WY + FLOOD_CREST * str;
  const BAG = [.78, .70, .54];
  for (let k = 0; k < 12; k++) {   // sandbags along Lafayette's riverfront on the east bank
    const bx = 107.2 + k * 0.5, bz = 92 + k * 0.9;
    const by = Math.max(gy(bx, bz), crestY - 0.12);
    M.box(bx, by + 0.24, bz, 0.72, 0.48, 0.56, BAG, 0.35);
  }
  for (let b = 0; b < 2; b++) {   // two johnboats poling across the flooded park and a low street
    const a = time * 0.22 + b * 2.8;
    const jx = (b === 0 ? 102 : 114) + Math.sin(a) * 5.0;
    const jz = (b === 0 ? 95 : 68) + Math.cos(a) * 4.5;
    const jhd = Math.atan2(-Math.sin(a) * 4.5, Math.cos(a) * 5.0);
    M.box(jx, crestY + 0.16, jz, 1.6, 0.24, 0.68, [.44, .32, .20], -jhd);
    person(jx, jz, SHIRT[b ? 5 : 2], 0.9, crestY + 0.24, jhd);
  }
  for (let k = 0; k < 6; k++) {   // people on the bank passing bags along
    const px = 109.2 + k * 0.7, pz = 92.5 + k * 1.1;
    person(px, pz, SHIRT[k % 8], 0.95, gy(px, pz), Math.PI);
  }
}

// ---------- 筑堤: a dry east-bank levee at (107.8, 96.5) looking west; tap a bay to drop a sandbag in it
function floodGame() {
  A = LF.act; st = A.st; GS = LF.g; TAP = GS.tap; REL = GS.rel;
  const t = A.t, dt = A.dt;
  const SURGES = 8;
  const LX = 107.8, LZ = 96.5, WALL_X = 105.6;
  const LY = Math.max(3.6, gy(LX, LZ));
  const slotZ = k => LZ + (1.5 - k) * 1.05;   // facing west (−x), screen left is +z (bay 0), screen right −z (bay 3)
  if (first('i')) {
    A.hint = '点堤口：垒沙袋';
    A.look = false; A.clock = 14.5;
    A.ezk = LF.gameKit ? LF.gameKit.ease('flood') : 1;
    A.slot = 1;
    A.bags = [1, 1, 1, 1];
    A.bagsPlaced = 0; A.breaches = 0; A.surgeIdx = 0;
    A.warnSlot = 1; A.surgeT = 0; A.surgeDur = 2.4 * A.ezk;
    A.dropAnim = 0; A.splashT = -9; A.splashSlot = 1;
    A.hud = '河水暴涨，点选堤口速垒沙袋！';
    end(34);
  }
  const ezk = A.ezk || 1;
  const waterStr = cl(0.50 + (A.surgeIdx / SURGES) * 0.45, 0.50, 0.95);
  floodEnv(E, waterStr, t, dt);
  tintPaint(0.46, 0.50, 0.49, 0.62);

  if (A.s === 0) {
    if (GS.down) A.slot = cl(Math.floor((GS.x + 1) * 2), 0, 3);   // the bay under the finger (GS.x runs −1..1 across the screen)
    const dropX = TAP ? TAP.x : (REL ? GS.x : null);
    if (dropX !== null && A.dropAnim <= 0.12) {
      A.slot = cl(Math.floor((dropX + 1) * 2), 0, 3);
      if (A.bags[A.slot] < 5) { A.bags[A.slot]++; A.bagsPlaced++; A.dropAnim = 1.0; sfx('thud', 0.65); }
      else sfx('tick', 0.4);
    }
    A.surgeT += dt;
    const need = Math.min(4, 2 + Math.floor(A.surgeIdx / 3));
    if (LF.gameKit) {
      const wz = slotZ(A.warnSlot);
      const okNow = A.bags[A.warnSlot] >= need;
      LF.gameKit.marker(WALL_X, LY + 1.1, wz, okNow ? '已固' : '加袋', okNow ? '#8ff5b0' : '#ffd95e');
    }
    if (A.surgeT >= A.surgeDur) {
      A.splashT = t; A.splashSlot = A.warnSlot;
      if (A.bags[A.warnSlot] >= need) {
        A.hud = `第${A.surgeIdx + 1}/${SURGES}浪守住 · 已垒 ${A.bagsPlaced} 袋`;
        if (LF.gameKit) LF.gameKit.hit(0.9, 'splash'); else sfx('splash', 0.7);
      } else {
        A.breaches++;
        A.hud = `堤口漫水！速补沙袋（已垒 ${A.bagsPlaced} 袋）`;
        if (LF.gameKit) LF.gameKit.miss('splash'); else sfx('splash', 0.9);
      }
      A.surgeIdx++;
      if (A.surgeIdx >= SURGES) {
        go(1); A.hint = ''; A.look = true;
        const ok = A.breaches <= 1;
        const finHud = ok ? `守堤成功 · 共垒 ${A.bagsPlaced} 袋` : `共垒 ${A.bagsPlaced} 袋`;
        A.hud = finHud;
        A.dur = A.t + 5.5;
        if (LF.gameKit) {
          if (ok) LF.gameKit.hit(1.1, 'cheer');
          LF.gameKit.result({ key: 'flood', score: A.bagsPlaced, unit: '袋', better: 'high', ok: ok, line: '' });
          A.hud = finHud;
        }
      } else {
        A.surgeT = 0;
        A.surgeDur = Math.max(1.85, (2.4 - A.surgeIdx * 0.06) * ezk);
        let low = (A.warnSlot + 1 + (A.surgeIdx % 2)) % 4;   // the next surge comes at the lowest bay, give or take
        for (let k = 0; k < 4; k++) if (A.bags[k] < A.bags[low]) low = k;
        A.warnSlot = low;
      }
    }
  }
  A.dropAnim = Math.max(0, A.dropAnim - dt * 5.5);

  eye(LX, LY + 1.42, LZ, WALL_X - 5.5, LY + 0.35, LZ);   // dry on the east bank, looking west over the levee and the Wabash

  drawFloodWater(waterStr, t, WALL_X - 1.2);   // the flood only on the river side of the wall
  const uWave = A.s === 0 ? cl(A.surgeT / A.surgeDur, 0, 1) : 0;
  const waveX = lerp(WALL_X - 6.0, WALL_X - 0.55, uWave * uWave);
  const waveZ = slotZ(A.warnSlot);
  if (A.s === 0) {   // the surge: dark water with a white crest
    M.box(waveX, LY + 0.24 + uWave * 0.48, waveZ, 0.95, 0.42 + uWave * 0.40, 1.06, [0.18, 0.28, 0.24]);
    M.box(waveX + 0.28, LY + 0.46 + uWave * 0.52, waveZ, 0.36, 0.16, 1.08, [0.90, 0.95, 0.97]);
    for (let f = -1; f <= 1; f++) G.pt(waveX + 0.38, LY + 0.56 + uWave * 0.50, waveZ + f * 0.34, 0.42, 0.95, 0.98, 1.0, 0.88);
  }
  const BAG = [.78, .70, .54], BAG_HI = [.90, .82, .60];
  for (let k = 0; k < 4; k++) {
    const bz = slotZ(k), sel = A.s === 0 && k === A.slot;
    M.box(WALL_X, LY + 0.02, bz, 0.68, 0.04, 0.96, sel ? [.92, .80, .36] : [.36, .34, .30]);
    for (let b = 0; b < A.bags[k]; b++) {
      const stagger = (b & 1) ? 0.05 : -0.05;
      M.box(WALL_X + stagger * 0.5, LY + 0.14 + b * 0.21, bz + stagger, 0.54, 0.19, 0.84, sel ? BAG_HI : BAG);
    }
  }
  if (A.s === 0) {
    const bp = vs((A.slot - 1.5) * 0.09, -0.26 + A.dropAnim * 0.14, 0.48 + A.dropAnim * 0.22);
    M.box(bp[0], bp[1], bp[2], 0.22, 0.10, 0.14, BAG, -Math.atan2(F[2], F[0]));
  }
  const spAge = t - A.splashT;
  if (spAge >= 0 && spAge < 0.75) {
    const sz = slotZ(A.splashSlot);
    for (let k = 0; k < 8; k++) {
      Sm.pt(WALL_X - 0.2 + spAge * 1.1 + (hash2(k, 451) - 0.5) * 0.6, LY + 0.65 + spAge * 1.5 - spAge * spAge * 2.4, sz + (hash2(k, 452) - 0.5) * 1.0,
        0.42 + spAge * 0.5, 0.85, 0.90, 0.92, Math.max(0, 0.7 - spAge));
    }
  }
  person(LX - 0.5, LZ + 2.8, SHIRT[4], 0.95, gy(LX - 0.5, LZ + 2.8), -1.6);
}

D.reg(2, {
  kind: 'flood', label: '筑堤', baseLabel: '抛帽', clock: 14.5, line: '',
  env: floodEnv, draw: floodWorld, game: floodGame,
  cam: () => [105, 88, 48, 28, 56, 0]
});

// ============================================================================
// 六月 (m 3): the hail squall, a world event and a game (hail · 护檐)
// ============================================================================
const HAIL_LINE = '檐溜如绳，瓦木震响，一县皆惊。人坐幽廊，默然倾耳，一无所营。';
let hailFlashT = 0;

function hailEnv(env, str, t, dt) {
  env.oc = lerp(env.oc, 0.98, str);
  env.storm = Math.max(env.storm, str);
  env.rain = Math.max(env.rain, 0.90 * str);
  env.wet = Math.max(env.wet, str);
  env.wind = Math.max(env.wind, 0.4 + 1.1 * str);
  env.fog = Math.max(env.fog, 0.26 * str);
  env.dayl = lerp(env.dayl, 0.36, str * 0.75);
  if (env.sunI !== undefined) env.sunI = lerp(env.sunI, 0.08, str * 0.9);
  env.top[0] = lerp(env.top[0], 0.16, str * 0.88);
  env.top[1] = lerp(env.top[1], 0.19, str * 0.88);
  env.top[2] = lerp(env.top[2], 0.25, str * 0.88);
  env.hor[0] = lerp(env.hor[0], 0.28, str * 0.88);
  env.hor[1] = lerp(env.hor[1], 0.31, str * 0.88);
  env.hor[2] = lerp(env.hor[2], 0.36, str * 0.88);
  hailFlashT -= dt;
  if (hailFlashT <= 0 && str > 0.35) {
    hailFlashT = 2.6 + Math.random() * 3.0;
    LF.flash = Math.max(LF.flash || 0, 0.9 * str);
    if (LF.thunder) LF.thunder(32, 0.8 * str, true);
  }
}

function hailWorld(env, str, t, time) {   // (damage pass, Gemini Neon; placements fitted to the probed walls: barn x 164–169 z 134–138, eave 2.4; farmhouse x 164–167 z 141–144, eave 2.4; both gable ends face west)
  tintPaint(0.42, 0.46, 0.54, str * 0.70);
  const ICE = [.92, .96, 1.0], SHARD = [.80, .90, .96], HOLE = [.08, .09, .11];
  const dmg = cl(t / 20, 0, 1);   // damage builds up and stays visible as the storm passes

  for (let k = 0; k < 28; k++) {   // hailstones falling and bouncing over the farmyard
    const ph = fr(time * 2.0 + hash2(k, 501));
    const hx = 152 + hash2(k, 502) * 20, hz = 122 + hash2(k, 503) * 20;
    const hy0 = gy(hx, hz);
    const hy = ph < 0.78 ? lerp(hy0 + 16, hy0 + 0.1, ph / 0.78) : hy0 + 0.1 + Math.sin(((ph - 0.78) / 0.22) * Math.PI) * 0.72;
    M.box(hx, hy, hz, 0.20, 0.20, 0.20, ICE);
  }

  const drifts = [   // white hail drifts piling up along walls and in yard corners: x, z, sx, sy, sz, ry
    [166.5, 138.6, 5.2, 0.34, 1.25, 0],     // along the barn's south wall
    [165.5, 144.6, 3.2, 0.30, 1.10, 0],     // along the farmhouse's south wall
    [163.4, 142.5, 1.2, 0.38, 3.2, 0],      // the farmhouse's west gable
    [163.4, 136.0, 1.2, 0.34, 3.8, 0],      // the barn's west gable
    [155.5, 130.5, 2.8, 0.26, 2.2, 0.4],
    [160.5, 127.0, 2.6, 0.24, 1.9, -0.3],
    [168.5, 133.4, 2.4, 0.28, 1.6, 0.2]
  ];
  const dSc = 0.35 + 0.65 * Math.max(str, dmg);
  for (let i = 0; i < drifts.length; i++) {
    const [dx, dz, sx, sy, sz, ry] = drifts[i];
    M.box(dx, gy(dx, dz) + sy * dSc * 0.5, dz, sx * dSc, sy * dSc, sz * dSc, ICE, ry);
  }

  if (dmg > 0.15) {   // broken windows (dark holes and glass shards): x, z on the face, height, outward normal
    const wins = [
      [164.75, 144.0, 1.45, 0, 1], [166.25, 144.0, 1.45, 0, 1],   // farmhouse front (south)
      [164.0, 142.5, 1.45, -1, 0],                                // farmhouse west gable
      [165.4, 138.0, 1.55, 0, 1], [167.6, 138.0, 1.55, 0, 1],     // barn south wall
      [163.7, 136.0, 3.35, -1, 0]                                 // barn loft, west gable
    ];
    for (let i = 0; i < wins.length; i++) {
      const [fx0, fz0, wh, nx, nz] = wins[i], ry = nx ? Math.PI / 2 : 0, tx = -nz, tz = nx;   // tangent along the wall
      const wx = fx0 + nx * 0.05, wz = fz0 + nz * 0.05, g0 = gy(fx0 + nx * 0.6, fz0 + nz * 0.6), wy = g0 + wh;
      M.box(wx, wy, wz, 0.82, 0.92, 0.12, HOLE, ry);
      M.box(wx + nx * 0.06 - tx * 0.22, wy - 0.30, wz + nz * 0.06 - tz * 0.22, 0.28, 0.32, 0.05, SHARD, ry, 0.25, 0.35);
      M.box(wx + nx * 0.06 + tx * 0.24, wy + 0.26, wz + nz * 0.06 + tz * 0.24, 0.26, 0.30, 0.05, SHARD, ry, -0.2, -0.4);
      M.box(wx + nx * 0.55 + tx * 0.12, g0 + 0.06, wz + nz * 0.55 + tz * 0.12, 0.45, 0.05, 0.32, SHARD, ry + 0.7);
    }
  }

  const gutters = [   // gutters packed with hail and ice spilling at the eaves: x, z, length, height, ry
    [166.5, 138.45, 5.4, 2.42, 0],    // the barn's south eave
    [165.5, 144.40, 3.4, 2.40, 0]     // the farmhouse's south eave
  ];
  for (let i = 0; i < gutters.length; i++) {
    const [gx, gz, len, gh, ry] = gutters[i], gy0 = gy(gx, gz + 0.4);
    M.box(gx, gy0 + gh, gz, len, 0.22, 0.28, ICE, ry);
    for (let k = 0; k < 3; k++) {
      const ph = fr(time * 2.5 + i * 0.4 + k * 0.33);
      const off = (k - 1) * (len * 0.32);
      const sx = gx + Math.cos(ry) * off, sz = gz - Math.sin(ry) * off;
      M.box(sx, gy0 + lerp(gh - 0.1, 0.15, ph), sz, 0.22, 0.48, 0.22, ICE);
    }
    M.box(gx + Math.cos(ry) * (len * 0.48), gy0 + 0.22, gz + 0.35 - Math.sin(ry) * (len * 0.48), 1.15, 0.44, 1.15, ICE);
  }

  const cars = [[156.8, 134.8, 0.12, [.24, .36, .52]], [160.2, 131.6, -0.25, [.54, .24, .22]]];   // parked cars with dented roofs and cracked windscreens
  for (let i = 0; i < cars.length; i++) {
    const [cx, cz, ry, col] = cars[i], cy = gy(cx, cz);
    M.box(cx, cy + 0.58, cz, 3.4, 0.92, 1.65, col, ry);
    M.box(cx - 0.15, cy + 1.24, cz, 1.85, 0.52, 1.48, col, ry);
    M.box(cx + 0.82, cy + 1.18, cz, 0.16, 0.46, 1.36, [.52, .62, .70], ry, 0, -0.35);
    if (dmg > 0.2) {
      M.box(cx - 0.3, cy + 1.51, cz + 0.25, 0.46, 0.06, 0.42, [.14, .18, .24], ry);   // roof dents
      M.box(cx + 0.25, cy + 1.51, cz - 0.28, 0.38, 0.06, 0.36, [.14, .18, .24], ry);
      M.box(cx + 0.86, cy + 1.20, cz - 0.15, 0.08, 0.42, 0.06, ICE, ry, 0.55, -0.35);   // windscreen cracks
      M.box(cx + 0.86, cy + 1.16, cz + 0.20, 0.08, 0.36, 0.06, ICE, ry, -0.6, -0.35);
    }
  }

  if (dmg > 0.2) {   // stripped bare branches, shredded leaves carpeted underneath
    const trees = [[154.2, 129.4], [169.0, 131.2]];
    for (let i = 0; i < trees.length; i++) {
      const [tx, tz] = trees[i], ty = gy(tx, tz);
      M.box(tx, ty + 1.8, tz, 0.38, 3.6, 0.38, [.30, .21, .13]);
      M.box(tx + 0.75, ty + 3.4, tz + 0.2, 1.7, 0.16, 0.16, [.30, .21, .13], 0.3, 0, 0.52);
      M.box(tx - 0.70, ty + 3.2, tz - 0.3, 1.6, 0.16, 0.16, [.30, .21, .13], -0.4, 0, -0.58);
      M.box(tx + 0.1, ty + 3.6, tz - 0.7, 0.16, 0.16, 1.5, [.30, .21, .13], 0, 0.48, 0);
      for (let k = 0; k < 4; k++) {
        const a = k * 1.57 + i;
        M.box(tx + Math.cos(a) * 1.4, ty + 0.06, tz + Math.sin(a) * 1.4, 1.35, 0.07, 0.95, [.20, .36, .14], a);
      }
    }
  }

  if (dmg > 0.15) {   // flattened and torn corn in the field west of the shed
    for (let k = 0; k < 12; k++) {
      const fx = 152.0 + (k % 4) * 1.65, fz = 123.0 + Math.floor(k / 4) * 1.85;
      const fy = gy(fx, fz), ang = (hash2(k, 521) - 0.5) * 0.7 + 0.35;
      M.box(fx, fy + 0.22, fz, 1.55, 0.14, 0.22, k % 2 ? [.56, .58, .24] : [.34, .46, .18], ang, 0, 0.18);
      M.box(fx + 0.3, fy + 0.10, fz + 0.35, 0.95, 0.06, 0.28, [.44, .48, .20], ang + 0.8);
    }
  }

  if (dmg > 0.2) {   // roof shingles knocked loose: in the yard west of the buildings and in the gap between them
    for (let k = 0; k < 11; k++) {
      const inGap = k >= 7;
      const sx = inGap ? 164.3 + hash2(k, 525) * 4.4 : 158.5 + hash2(k, 525) * 5.0;
      const sz = inGap ? 138.7 + hash2(k, 526) * 1.9 : 132.5 + hash2(k, 526) * 11;
      M.box(sx, gy(sx, sz) + 0.06, sz, 0.72, 0.06, 0.46, k % 2 ? [.36, .22, .18] : [.28, .27, .28], hash2(k, 527) * TAU);
    }
  }

  for (let k = 0; k < 4; k++) {   // people under the farmhouse porch
    const px = 162.2 + k * 0.9, pz = 139.2;
    person(px, pz, SHIRT[k % 8], 0.9, gy(px, pz), -Math.PI / 2);
  }
}

// ---------- 护檐: move a wooden shutter between three bays (the car, the cold frame, the porch lantern) under each squall
function hailGame() {
  A = LF.act; st = A.st; GS = LF.g; TAP = GS.tap; REL = GS.rel;
  const t = A.t, dt = A.dt;
  const SQUALLS = 8;
  const PX = 160.2, PZ = 128.5, PY = gy(PX, PZ);   // open yard clear of trees and buildings (the farmhouse is at 164, 141, the barn at 166.5, 136)
  const BAY_Z = PZ + 2.45;
  const bX = k => PX + (1 - k) * 1.45;   // facing south (+z), screen left is +x: bay 0 left, 1 middle, 2 right
  if (first('i')) {
    A.hint = '点选三处：移板护檐';
    A.look = false; A.clock = 16.0;
    A.ezk = LF.gameKit ? LF.gameKit.ease('hail') : 1;
    A.bay = 1; A.shutterX = bX(1);
    A.saved = 0; A.sqIdx = 0; A.warnBay = 1;
    A.sqT = 0; A.sqDur = 2.15 * A.ezk;
    A.dmg = [0, 0, 0]; A.hitT = -9; A.hitBay = 1;
    A.hud = '冰雹骤至，移板护住车窗、菜畦与檐灯！';
    end(32);
  }
  const ezk = A.ezk || 1;
  hailEnv(E, A.s === 0 ? 0.94 : 0.65, t, dt);
  tintPaint(0.40, 0.44, 0.52, 0.68);

  if (A.s === 0) {
    const pickX = TAP ? TAP.x : (GS.down ? GS.x : null);   // a tap or a held finger picks the left, middle or right bay
    if (pickX !== null) {
      const nb = pickX < -0.30 ? 0 : (pickX > 0.30 ? 2 : 1);
      if (nb !== A.bay) { A.bay = nb; sfx('scrape', 0.45); }
    }
    A.shutterX += (bX(A.bay) - A.shutterX) * Math.min(1, dt * 14);
    A.sqT += dt;
    if (LF.gameKit) {
      const names = ['护车', '护畦', '护灯'];
      const covered = A.bay === A.warnBay;
      LF.gameKit.marker(bX(A.warnBay), PY + 1.55, BAY_Z, names[A.warnBay], covered ? '#8ff5b0' : '#ffd95e');
    }
    if (A.sqT >= A.sqDur) {
      A.hitT = t; A.hitBay = A.warnBay;
      if (A.bay === A.warnBay) {
        A.saved++;
        A.hud = `挡住第${A.sqIdx + 1}/${SQUALLS}阵雹 · 已护 ${A.saved} 阵`;
        if (LF.gameKit) LF.gameKit.hit(0.95, 'tock'); else sfx('tock', 0.8);
      } else {
        A.dmg[A.warnBay]++;
        A.hud = `冰雹砸落！速移护板（已护 ${A.saved} 阵）`;
        if (LF.gameKit) LF.gameKit.miss('crack'); else sfx('crack', 0.85);
      }
      A.sqIdx++;
      if (A.sqIdx >= SQUALLS) {
        go(1); A.hint = ''; A.look = true;
        const ok = A.saved >= 5;
        const finHud = `共护 ${A.saved} 阵 · ${HAIL_LINE}`;
        A.hud = finHud;
        A.dur = A.t + 5.5;
        if (LF.gameKit) {
          if (ok) LF.gameKit.hit(1.1, 'cheer');
          LF.gameKit.result({ key: 'hail', score: A.saved, unit: '阵', better: 'high', ok: ok, line: HAIL_LINE });
          A.hud = finHud;
        }
      } else {
        A.sqT = 0;
        A.sqDur = Math.max(1.55, (2.10 - A.sqIdx * 0.06) * ezk);
        A.warnBay = (A.warnBay + 1 + (Math.floor(hash2(A.sqIdx, 531) * 2))) % 3;
      }
    }
  }

  eye(PX, PY + 1.9, PZ - 2.8, PX, PY + 0.85, BAY_Z + 1.2);   // (integration) from behind the porch awning, back far enough that all three bays fit a phone's width, so a missed bay's damage is on screen

  M.box(PX, PY + 2.15, PZ + 0.55, 5.2, 0.14, 1.5, [.34, .24, .16]);   // the awning's beam and posts
  for (const s of [-2.4, 2.4]) M.box(PX + s, PY + 1.05, PZ + 1.1, 0.14, 2.1, 0.14, [.34, .24, .16]);

  const SHARD = [.84, .92, .98], CRACK = [.95, .98, 1.0], HOLE = [.08, .09, .11];   // (damage pass, Gemini Neon) an uncovered bay shows its hit at once

  const c0 = bX(0);   // bay 0: the parked car's hood and windshield (windscreen cracks and hood dents when hit)
  M.box(c0, PY + 0.34, BAY_Z, 1.15, 0.44, 1.45, [.24, .34, .46]);
  M.box(c0, PY + 0.64, BAY_Z + 0.25, 1.02, 0.28, 0.72, A.dmg[0] ? [.46, .54, .62] : [.68, .78, .86]);
  if (A.dmg[0]) {
    M.box(c0 + 0.06, PY + 0.66, BAY_Z - 0.12, 0.16, 0.14, 0.05, HOLE);   // impact point
    M.box(c0 + 0.06, PY + 0.67, BAY_Z - 0.12, 0.74, 0.035, 0.04, CRACK, 0, 0, 0.32);   // spiderweb cracks
    M.box(c0 + 0.02, PY + 0.65, BAY_Z - 0.12, 0.66, 0.035, 0.04, CRACK, 0, 0, -0.48);
    M.box(c0 + 0.10, PY + 0.68, BAY_Z - 0.12, 0.04, 0.24, 0.04, CRACK, 0, 0, 0.15);
    M.box(c0 + 0.22, PY + 0.57, BAY_Z - 0.36, 0.30, 0.05, 0.26, [.14, .19, .26]);   // hood dent
    M.box(c0 - 0.24, PY + 0.57, BAY_Z - 0.22, 0.20, 0.04, 0.18, SHARD, 0.6);   // glass shards
    if (A.dmg[0] > 1) {
      M.box(c0 - 0.22, PY + 0.66, BAY_Z - 0.12, 0.54, 0.035, 0.04, CRACK, 0, 0, 0.65);
      M.box(c0 - 0.18, PY + 0.57, BAY_Z - 0.45, 0.26, 0.05, 0.22, [.14, .19, .26]);
    }
  }

  const c1 = bX(1);   // bay 1: the cold frame and its panes (the glass breaks into shards, the leaves shredded, when hit)
  M.box(c1, PY + 0.18, BAY_Z, 1.18, 0.32, 1.05, [.42, .30, .18]);
  M.box(c1, PY + 0.34, BAY_Z, 1.02, 0.06, 0.88, A.dmg[1] ? [.24, .30, .16] : [.26, .52, .22]);
  if (!A.dmg[1]) {
    M.box(c1, PY + 0.42, BAY_Z, 1.08, 0.03, 0.94, [.78, .86, .90]);
  } else {
    M.box(c1, PY + 0.37, BAY_Z, 0.92, 0.04, 0.78, HOLE);   // dark broken interior
    M.box(c1 - 0.34, PY + 0.43, BAY_Z - 0.26, 0.36, 0.035, 0.32, SHARD, 0.22, 0.18);   // jagged pane shards
    M.box(c1 + 0.34, PY + 0.43, BAY_Z + 0.24, 0.34, 0.035, 0.28, SHARD, -0.35, -0.15);
    M.box(c1 + 0.12, PY + 0.40, BAY_Z - 0.32, 0.24, 0.03, 0.18, SHARD, 0.8, 0.3);
    M.box(c1 - 0.15, PY + 0.38, BAY_Z + 0.08, 0.38, 0.05, 0.24, [.36, .40, .18], 0.5);   // shredded leaves
    M.box(c1 + 0.22, PY + 0.04, BAY_Z - 0.62, 0.26, 0.03, 0.18, SHARD, 0.4);   // a shard on the ground
  }

  const c2 = bX(2);   // bay 2: the porch lantern and bench (the glass shatters when hit)
  M.box(c2, PY + 0.24, BAY_Z, 1.05, 0.12, 0.48, [.44, .32, .20]);
  M.box(c2, PY + 0.72, BAY_Z, 0.12, 0.96, 0.12, [.22, .22, .24]);
  if (!A.dmg[2]) {
    M.box(c2, PY + 1.24, BAY_Z, 0.24, 0.28, 0.24, [.98, .86, .52]);
    G.pt(c2, PY + 1.24, BAY_Z, 0.55, 1.0, 0.88, 0.55, 0.85);
  } else {
    const flick = A.dmg[2] === 1 && Math.sin(t * 28) > 0.35;
    M.box(c2, PY + 1.38, BAY_Z, 0.28, 0.05, 0.28, [.22, .22, .24], 0, 0.18);   // crooked cap
    M.box(c2, PY + 1.22, BAY_Z, 0.18, 0.22, 0.18, HOLE);   // hollow broken glass
    M.box(c2 - 0.08, PY + 1.14, BAY_Z - 0.09, 0.10, 0.12, 0.03, SHARD, 0.3, 0.2);   // jagged rim shard
    M.box(c2 + 0.16, PY + 0.32, BAY_Z - 0.06, 0.18, 0.03, 0.14, SHARD, 0.5);   // shards on the bench
    M.box(c2 - 0.22, PY + 0.32, BAY_Z + 0.08, 0.16, 0.03, 0.12, SHARD, -0.7);
    M.box(c2 + 0.06, PY + 0.04, BAY_Z - 0.35, 0.20, 0.03, 0.15, SHARD, 1.1);   // a shard on the ground
    if (flick) G.pt(c2, PY + 1.24, BAY_Z, 0.35, 1.0, 0.78, 0.42, 0.55);
  }

  M.box(A.shutterX, PY + 1.38, BAY_Z, 1.28, 0.08, 1.25, [.52, .36, .22], 0, 0.14);   // the sliding shutter

  const ICE = [.96, .98, 1.0];
  const skin = cl(A.sqIdx / SQUALLS, 0, 1);   // a white skin of hail building up on the ground, the hood and the cold frame's rim
  if (skin > 0.05) {
    M.box(PX, PY + 0.03, BAY_Z - 0.1, 4.8, 0.04 + skin * 0.05, 1.85, ICE);
    M.box(c0, PY + 0.58, BAY_Z - 0.18, 1.02 * skin, 0.04, 0.65 * skin, ICE);
    M.box(c1, PY + 0.38, BAY_Z, 0.96 * skin, 0.035, 0.82 * skin, ICE);
  }
  if (A.s === 0) {   // the squall's white ice streaking down at the warned bay
    const u = cl(A.sqT / A.sqDur, 0, 1);
    const wx = bX(A.warnBay);
    for (let k = 0; k < 18; k++) {
      const ph = fr(u * 2.4 + k * 0.055);
      const hy = lerp(PY + 6.2, PY + 1.35, ph);
      const sx2 = wx + (hash2(k, 541) - 0.5) * 1.15, sz2 = BAY_Z + (hash2(k, 542) - 0.5) * 0.95;
      M.box(sx2, hy, sz2, 0.20, 0.26, 0.20, ICE);
    }
  }
  const hAge = t - A.hitT;   // stones bouncing high where it lands
  if (hAge >= 0 && hAge < 0.75) {
    const hx = bX(A.hitBay);
    for (let k = 0; k < 14; k++) {
      const a = k * (TAU / 14);
      const arc = Math.sin(cl(hAge / 0.75, 0, 1) * Math.PI) * (0.75 + (k % 3) * 0.25);
      M.box(hx + Math.cos(a) * hAge * 1.85, PY + 0.95 + arc, BAY_Z + Math.sin(a) * hAge * 1.85, 0.16, 0.16, 0.16, ICE, hAge * 6 + k);
    }
  }
}

D.reg(3, {
  kind: 'hail', label: '护檐', baseLabel: '聚萤', clock: 16.0, line: HAIL_LINE,
  env: hailEnv, draw: hailWorld, game: hailGame,
  cam: () => [162, 134, 40, 26, 56, 0]
});

// ============================================================================
// 十月 (m 7): the prairie and field fire, a world event and a game (fire · 截火); the 赋's own line, turned literal (the author's choice)
// ============================================================================
const FIRE_LINE = '匝野之林，燃于一旦。';

function fireEnv(env, str, t, dt) {   // (damage pass, Gemini Neon) heavier smoke, and the sun goes red
  env.haze = Math.max(env.haze, 0.96 * str);
  env.wind = Math.max(env.wind, 0.55 + 1.15 * str);
  env.oc = lerp(env.oc, 0.72, str * 0.85);
  env.fog = Math.max(env.fog, 0.48 * str);
  env.dayl = lerp(env.dayl, 0.50, str * 0.72);   // (integration) 0.42 left the overview too dark to see the front
  if (env.sunI !== undefined) env.sunI = lerp(env.sunI, 0.30, str * 0.85);
  if (env.sunCol) {   // (integration) the engine's field is sunCol
    env.sunCol[0] = lerp(env.sunCol[0], 0.98, str * 0.92);
    env.sunCol[1] = lerp(env.sunCol[1], 0.16, str * 0.92);
    env.sunCol[2] = lerp(env.sunCol[2], 0.08, str * 0.92);
  }
  env.top[0] = lerp(env.top[0], 0.34, str * 0.86);
  env.top[1] = lerp(env.top[1], 0.14, str * 0.86);
  env.top[2] = lerp(env.top[2], 0.09, str * 0.86);
  env.hor[0] = lerp(env.hor[0], 0.64, str * 0.90);
  env.hor[1] = lerp(env.hor[1], 0.22, str * 0.90);
  env.hor[2] = lerp(env.hor[2], 0.10, str * 0.90);
}

function fireWorld(env, str, t, time) {   // (damage pass, Gemini Neon) the fire runs east along the north strip; (integration) it starts at x 29, since in October x 10–29, z 2–12 is filled 4–6 high by something seasonal, which hid the flames and the burn
  tintPaint(0.76, 0.30, 0.14, str * 0.76);
  const prog = cl(t / D.dur, 0, 1);
  const fx = lerp(29, 56, prog);

  G.pt(fx + 28, 38, 12, 11.5 * str, 1.0, 0.16, 0.08, 0.92 * str);   // red sun glowing through the smoke canopy
  G.pt(fx + 28, 38, 12, 5.2 * str, 1.0, 0.34, 0.14, 0.96 * str);

  for (let bx = 30; bx < fx - 1.5; bx += 4.8) {   // black charred ground and grey ash patches spreading behind the front (open ground z 1.5–15)
    for (let bz = 3.8; bz <= 12.8; bz += 4.4) {
      const y0 = gy(bx, bz);
      const ash = hash2(bx, bz) > 0.55;
      M.box(bx, y0 + 0.05, bz, 4.9, 0.10, 4.5, ash ? [.34, .33, .32] : [.10, .09, .09]);
      if (ash) M.box(bx + 0.8, y0 + 0.11, bz - 0.6, 2.2, 0.05, 1.9, [.46, .45, .44], 0.4);
    }
  }

  for (let k = 0; k < 18; k++) {   // a wider, taller fire front with heavy dark smoke; its north end runs into the tree line (z 15–20)
    const fz = 3.5 + k * 1.0;
    const x0 = fx + Math.sin(k * 0.85 + time * 1.8) * 1.7;
    const y0 = gy(x0, fz);
    const fl = 0.85 + Math.sin(time * 12 + k * 1.7) * 0.35;
    M.box(x0, y0 + 1.55 * fl, fz, 1.45, 3.2 * fl, 1.35, k % 2 ? [1.0, .34, .05] : [1.0, .68, .10]);
    if (k % 2 === 0) M.box(x0 + 0.25, y0 + 0.95 * fl, fz, 0.85, 1.8 * fl, 0.85, [1.0, .90, .35]);
    G.pt(x0, y0 + 2.2 * fl, fz, 3.4, 1.0, 0.44, 0.08, 0.94 * str);
    for (let s = 0; s < 2; s++) {
      const smPh = fr(time * 0.22 + k * 0.09 + s * 0.5);
      Sm.pt(x0 + smPh * 18.0, y0 + 2.4 + smPh * 26.0, fz + smPh * 3.8 + Math.sin(time + k) * 1.0, (4.8 + smPh * 9.5) * str, 0.16, 0.14, 0.13, (1 - smPh) * 0.78 * str);
    }
  }

  // lone trees on the open strip (integration: placed on probed open ground): flames climbing into the crowns at the front, burning branches falling, black trunks behind
  const trees = [[32, 4.6], [38, 11.6], [40, 7.8], [45, 4.2], [49, 12.4], [51.5, 8.0]];
  for (let i = 0; i < trees.length; i++) {
    const [tx, tz] = trees[i], ty = gy(tx, tz);
    const d = tx - fx;
    if (d < -2.2) {   // behind the front: a black charred trunk and bare scorched limbs
      M.box(tx, ty + 2.1, tz, 0.48, 4.2, 0.48, [.08, .08, .08]);
      M.box(tx + 0.7, ty + 3.4, tz + 0.2, 1.6, 0.16, 0.16, [.10, .09, .09], 0.3, 0, 0.52);
      M.box(tx - 0.65, ty + 3.1, tz - 0.3, 1.5, 0.16, 0.16, [.10, .09, .09], -0.4, 0, -0.58);
      if (d > -10) Sm.pt(tx, ty + 4.0, tz, 2.0 * str, 0.24, 0.22, 0.21, 0.45 * str);
    } else if (d < 3.8) {   // at the front: flames climbing into the crown, a burning branch falling
      const fl = 0.85 + Math.sin(time * 13 + i * 2.1) * 0.25;
      M.box(tx, ty + 2.1, tz, 0.50, 4.2, 0.50, [.14, .10, .08]);
      M.box(tx, ty + 4.1, tz, 1.5, 1.2, 1.5, [.28, .14, .08]);   // (integration) a crown smaller than its flames: Gemini's 2.6 crown swallowed the 2.1 flame and read as a dark cube
      M.box(tx, ty + 2.8 * fl, tz, 1.1, 2.8 * fl, 1.1, [1.0, .42, .06]);
      M.box(tx + 0.3, ty + 4.7 * fl, tz - 0.2, 2.3, 2.6 * fl, 2.2, [1.0, .62, .10]);
      M.box(tx - 0.2, ty + 5.9 * fl, tz + 0.2, 1.2, 1.6 * fl, 1.2, [1.0, .86, .30]);
      G.pt(tx, ty + 5.2, tz, 3.8, 1.0, 0.46, 0.08, 0.95 * str);
      const bPh = fr(time * 0.65 + i * 0.37);
      const by = lerp(ty + 4.2, ty + 0.18, bPh * bPh);
      M.box(tx + 1.1 + bPh * 0.9, by, tz + (i % 2 ? 0.8 : -0.8), 1.35, 0.16, 0.16, [.14, .10, .08], bPh * 4 + i, 0, bPh * 2.5);
      G.pt(tx + 1.1 + bPh * 0.9, by + 0.15, tz + (i % 2 ? 0.8 : -0.8), 1.1, 1.0, 0.45, 0.08, 0.9 * str);
    } else {   // still standing ahead of the fire: a green crown
      M.box(tx, ty + 2.1, tz, 0.46, 4.2, 0.46, [.32, .22, .14]);
      M.box(tx, ty + 4.5, tz, 2.6, 2.2, 2.5, [.42, .40, .16]);
    }
  }

  for (let k = 0; k < 10; k++) {   // glowing embers drifting ahead of the front
    const ph = fr(time * 0.42 + hash2(k, 611));
    const ex = fx + 1.5 + ph * 11.5;
    const ez = 4.5 + hash2(k, 612) * 15.0 + Math.sin(time * 2.4 + k) * 0.8;
    const ey = gy(ex, ez) + 0.4 + Math.sin(ph * Math.PI) * (3.2 + (k % 3) * 1.4);
    G.pt(ex, ey, ez, 0.65, 1.0, 0.56, 0.12, 0.95 * str);
  }
  for (let k = 0; k < 4; k++) {   // small spot fires starting where they land
    const sx = Math.min(56, fx + 3.8 + k * 2.1);
    const sz = 4.2 + hash2(k, 615) * 9.0;
    const sy = gy(sx, sz), fl = 0.7 + Math.sin(time * 14 + k * 2.3) * 0.3;
    M.box(sx, sy + 0.06, sz, 1.3, 0.08, 1.3, [.12, .10, .09]);
    M.box(sx, sy + 0.45 * fl, sz, 0.55, 0.95 * fl, 0.55, [1.0, .48, .08]);
    G.pt(sx, sy + 0.75 * fl, sz, 1.35, 1.0, 0.50, 0.10, 0.88 * str);
    Sm.pt(sx + 0.8, sy + 1.6, sz, 1.6 * str, 0.24, 0.22, 0.21, 0.48 * str);
  }

  // an empty wooden shed on open ground (integration: moved to 42, 5.5, clear on the probe), burnt out with its roof fallen in once the front passes
  const shx = 42.0, shz = 5.5, shy = gy(shx, shz);
  const burnt = fx > shx - 1.5;
  const wallCol = burnt ? [.12, .11, .10] : [.46, .34, .22];
  const frameCol = burnt ? [.08, .08, .08] : [.34, .24, .15];
  for (const dx of [-2.4, 2.4]) for (const dz of [-1.8, 1.8]) M.box(shx + dx, shy + 1.45, shz + dz, 0.24, 2.9, 0.24, frameCol);   // the corner frame
  M.box(shx, shy + 1.25, shz - 1.8, 4.8, 2.5, 0.20, wallCol);   // four walls, burnt down unevenly
  M.box(shx, shy + 1.05, shz + 1.8, 4.8, 2.1, 0.20, wallCol);
  M.box(shx - 2.4, shy + 1.30, shz, 0.20, 2.6, 3.6, wallCol);
  M.box(shx + 2.4, shy + 0.95, shz, 0.20, 1.9, 3.6, wallCol);
  if (!burnt) {
    M.box(shx, shy + 2.95, shz - 0.95, 5.2, 0.16, 2.3, [.38, .22, .18], 0, 0.26);
    M.box(shx, shy + 2.95, shz + 0.95, 5.2, 0.16, 2.3, [.38, .22, .18], 0, -0.26);
  } else {   // the roof fallen in, a charred ridge beam, embers glowing inside
    M.box(shx - 0.5, shy + 0.95, shz - 0.65, 4.4, 0.16, 2.1, [.16, .14, .13], 0.08, -0.48, 0.18);
    M.box(shx + 0.4, shy + 0.85, shz + 0.60, 4.2, 0.16, 2.0, [.18, .15, .14], -0.10, 0.52, -0.22);
    M.box(shx, shy + 2.65, shz, 4.8, 0.16, 0.18, frameCol, 0, 0, -0.14);
    M.box(shx, shy + 0.22, shz, 3.6, 0.22, 2.6, [.24, .12, .08]);
    G.pt(shx, shy + 0.85, shz, 2.6, 1.0, 0.36, 0.06, 0.85 * str);
    Sm.pt(shx + 1.2, shy + 2.8 + fr(time * 0.35) * 4.5, shz, 3.2 * str, 0.18, 0.16, 0.15, 0.65 * str);
  }

  const tx = Math.min(57, fx + 7.5), tz = 11.5, ty = gy(tx, tz);   // the volunteer fire truck, its light bar, and the crew cutting a break ahead
  M.box(tx, ty + 0.5, tz, 1.25, 0.8, 2.5, [.84, .16, .14]);
  M.box(tx, ty + 1.0, tz - 0.6, 1.1, 0.36, 0.9, [.94, .94, .92]);
  const blink = Math.sin(time * 14) > 0;
  G.pt(tx, ty + 1.35, tz - 0.6, 1.25, 1, blink ? 0.15 : 0.72, 0.1, 0.95);
  for (let k = 0; k < 4; k++) {
    const px = Math.min(56, fx + 5.2), pz = 5.0 + k * 2.8;
    person(px, pz, [.92, .76, .18], 0.95, gy(px, pz), Math.PI);
  }
}

// ---------- 截火: rake five segments of dry stubble down to soil at the east end of the north strip, where the same fire runs out
function fireGame() {
  A = LF.act; st = A.st; GS = LF.g; TAP = GS.tap; REL = GS.rel;
  const t = A.t, dt = A.dt;
  const LX = 63.5, LZ = 16.5, LY = gy(LX, LZ);   // (integration) in October (28.5, 9.5) is closed in at eye height by something seasonal; a raycast search of the strip found this the clear spot
  const LINE_X = LX - 2.35;
  const segZ = k => LZ + (2 - k) * 0.95;   // facing west, screen left is +z (segment 0), right −z (segment 4)
  if (first('i')) {
    A.hint = '点或划过草段：开出防火带';
    A.look = false; A.clock = 15.5;
    A.ezk = LF.gameKit ? LF.gameKit.ease('fire') : 1;
    A.seg = 2; A.held = 0; A.lost = 0; A.doneSegs = 0;
    A.rakeT = 0;
    A.segs = [];
    for (let k = 0; k < 5; k++) A.segs.push({ fuel: 1.0, dist: 5.4 + hash2(k, 621) * 2.2, spd: (0.34 + hash2(k, 622) * 0.08) / A.ezk, state: 0 });
    A.hud = '秋草干枯，快开防火带截住野火！';
    end(34);
  }
  const ezk = A.ezk || 1;
  fireEnv(E, A.s === 0 ? 0.92 : 0.65, t, dt);
  tintPaint(0.76, 0.44, 0.24, 0.62);

  if (A.s === 0) {
    const activeX = TAP ? TAP.x : (GS.down ? GS.x : null);   // a tap, or a finger drawn across, rakes the segment under it
    if (activeX !== null) {
      A.seg = cl(Math.floor((activeX + 1) * 2.5), 0, 4);
      const sg = A.segs[A.seg];
      if (sg.state === 0 && sg.fuel > 0) {
        const amt = TAP ? 0.42 * ezk : dt * 1.45 * ezk;
        sg.fuel = Math.max(0, sg.fuel - amt);
        A.rakeT = 0.22;
        if (TAP || fr(t * 6) < dt * 6) sfx('scrape', 0.55);
      }
    }
    let warnIdx = -1, minDist = 99;
    for (let k = 0; k < 5; k++) {
      const sg = A.segs[k];
      if (sg.state !== 0) continue;
      sg.dist -= sg.spd * dt;
      if (sg.fuel > 0.12 && sg.dist < minDist) { minDist = sg.dist; warnIdx = k; }
      if (sg.dist <= 0) {
        if (sg.fuel <= 0.15) {
          sg.state = 1; A.held++; A.doneSegs++;
          A.hud = `截住 ${A.held}/5 段火线！`;
          if (LF.gameKit) LF.gameKit.hit(0.95, 'whoosh'); else sfx('whoosh', 0.6);
        } else {
          sg.state = -1; A.lost++; A.doneSegs++;
          A.hud = `火舌越线！速清其余草段（已截 ${A.held} 段）`;
          if (LF.gameKit) LF.gameKit.miss('crack'); else sfx('crack', 0.8);
        }
      }
    }
    A.warnSeg = warnIdx;
    if (LF.gameKit && warnIdx >= 0) LF.gameKit.marker(LINE_X, LY + 1.05, segZ(warnIdx), '清草', '#ffd95e');
    if (A.doneSegs >= 5 || st > 24.0) {
      go(1); A.hint = ''; A.look = true;
      const ok = A.held >= 4;
      const finHud = `截火 ${A.held}/5 段 · ${FIRE_LINE}`;
      A.hud = finHud;
      A.dur = A.t + 5.5;
      if (LF.gameKit) {
        if (ok) LF.gameKit.hit(1.1, 'cheer');
        LF.gameKit.result({ key: 'fire', score: A.held, unit: '段', better: 'high', ok: ok, line: FIRE_LINE });
        A.hud = finHud;
      }
    }
  }
  A.rakeT = Math.max(0, A.rakeT - dt);

  eye(LX, LY + 1.38, LZ, LINE_X - 5.5, LY + 0.55, LZ);

  for (let k = 0; k < 8; k++) {   // the wider fire burning to the west, the one whose path you stand in
    const bz = LZ - 6.5 + k * 1.85, bx = LX - 13 + Math.sin(k + t) * 0.9;
    const by = gy(bx, bz), fl = 0.75 + Math.sin(t * 11 + k * 1.9) * 0.3;
    M.box(bx, by + 0.7 * fl, bz, 0.95, 1.5 * fl, 0.95, k % 2 ? [1.0, .40, .06] : [1.0, .70, .12]);
    G.pt(bx, by + 1.1 * fl, bz, 1.9, 1.0, 0.48, 0.12, 0.82);
    const sp = fr(t * 0.32 + k * 0.14);
    Sm.pt(bx + sp * 7.5, by + 1.4 + sp * 9.5, bz, 2.2 + sp * 3.8, 0.22, 0.20, 0.19, (1 - sp) * 0.55);
  }
  for (let k = 0; k < 5; k++) {   // (damage pass, Gemini Neon) the five segments of the break, and the flames creeping at (or burning through) each
    const sg = A.segs[k], sz = segZ(k), sel = A.s === 0 && k === A.seg;
    if (sg.state === -1) sg.burnT = (sg.burnT || 0) + dt;
    const stripCol = sg.state === -1 ? [.10, .09, .09] : (sel ? [.42, .30, .18] : [.26, .20, .14]);   // blackened if burnt through, bare soil if raked, lit if selected
    M.box(LINE_X, LY + 0.02, sz, 0.78, 0.04, 0.88, stripCol);
    if (sg.fuel > 0.05 && sg.state !== -1) {
      M.box(LINE_X, LY + 0.05 + sg.fuel * 0.16, sz, 0.68, sg.fuel * 0.34, 0.80, [.76, .62, .26]);
    }
    const frontX = sg.state === -1   // the scorched black trail behind the approaching front
      ? LINE_X + lerp(0.05, 0.6, cl((sg.burnT || 0) / 2.2, 0, 1))   // (integration) 1.35 put the flames a metre from the camera, filling the screen
      : LINE_X - Math.max(0.18, sg.dist);
    const trailW = Math.max(0.4, (frontX - (LINE_X - 6.8)));
    M.box(frontX - trailW * 0.5, LY + 0.015, sz, trailW, 0.03, 0.86, [.11, .10, .09]);
    const tongues = (x, n, h0, h1, w, seed) => {   // (integration) flames as narrow flickering tongues: Gemini's full-width slabs read as orange crates and, this close to the eye, filled the screen
      for (let q = 0; q < n; q++) {
        const zq = sz + (q - (n - 1) / 2) * (0.84 / n), hq = h0 + (h1 - h0) * Math.abs(Math.sin(t * (8.5 + q * 2.3) + seed + q * 1.9));
        M.box(x + (q % 2) * 0.1, LY + hq * 0.5, zq, w, hq, w, q % 2 ? [1.0, .52, .08] : [1.0, .34, .05]);
        M.box(x + (q % 2) * 0.1 + 0.05, LY + hq * 0.3, zq, w * 0.55, hq * 0.6, w * 0.55, [1.0, .86, .30]);
      }
    };
    if (sg.state === 0) {   // the fire creeping right up to the break line
      tongues(frontX, 3, 0.35, 0.78, 0.2, k * 2);
      const fl = 0.72 + Math.sin(t * 13 + k * 2) * 0.32;
      G.pt(frontX, LY + 0.62 * fl, sz, 1.2, 1.0, 0.50, 0.12, 0.90);
      const sp = fr(t * 0.55 + k * 0.2);
      Sm.pt(frontX + sp * 2.4, LY + 0.95 + sp * 4.2, sz, 0.85 + sp * 1.5, 0.22, 0.20, 0.19, (1 - sp) * 0.55);
    } else if (sg.state === 1) {   // held: a smouldering edge stopped cleanly at the cleared dirt
      const sp = fr(t * 0.45 + k * 0.27);
      Sm.pt(LINE_X - 0.55 + sp * 1.2, LY + 0.35 + sp * 2.2, sz, 0.55 + sp * 0.9, 0.28, 0.26, 0.25, (1 - sp) * 0.35);
    } else {   // burnt through: flames leap the uncut stubble and push past the break line
      tongues(LINE_X, 4, 0.5, 1.05, 0.2, k * 1.7);
      tongues(frontX, 3, 0.3, 0.62, 0.18, k * 2.9 + 1);
      G.pt(frontX, LY + 0.7, sz, 1.65, 1.0, 0.46, 0.10, 0.96);
      const sp = fr(t * 0.6 + k * 0.19);
      Sm.pt(frontX + sp * 2.2, LY + 1.2 + sp * 4.8, sz, 1.1 + sp * 1.8, 0.18, 0.16, 0.15, (1 - sp) * 0.68);
    }
  }
  if (A.s === 0) {   // the rake in your hand
    const rp = vs((A.seg - 2) * 0.07, -0.25 - A.rakeT * 0.12, 0.52 + A.rakeT * 0.18);
    M.box(rp[0], rp[1], rp[2], 0.04, 0.04, 0.65, [.42, .30, .18], -Math.atan2(F[2], F[0]));
  }
}

D.reg(7, {
  kind: 'fire', label: '截火', baseLabel: '生火', clock: 15.5, line: FIRE_LINE,
  env: fireEnv, draw: fireWorld, game: fireGame,
  cam: (str, t) => [lerp(27, 54, cl(t / D.dur, 0, 1)), 10, 44, 18, 56, 0.04]   // (integration) follows the front over the open part of the strip
});

// ============================================================================
// 一月 (m 10): the blizzard, a world event and a game (blizzard · 铲雪); January's own line (the author's choice)
// ============================================================================
const BLIZ_LINE = '家家暖炉，终夜嗡然不绝；满城之人，枕此微声而眠。';

function blizzardEnv(env, str, t, dt) {
  env.bz = Math.max(env.bz, str);
  env.snow = Math.max(env.snow, str);
  env.fog = Math.max(env.fog, 0.90 * str);
  env.wind = Math.max(env.wind, 0.55 + 1.25 * str);
  env.oc = lerp(env.oc, 1.0, str);
  env.S = Math.max(env.S, str);
  env.dayl = lerp(env.dayl, 0.40, str * 0.65);
  if (env.sunI !== undefined) env.sunI = lerp(env.sunI, 0.10, str * 0.85);
  env.top[0] = lerp(env.top[0], 0.54, str * 0.75);
  env.top[1] = lerp(env.top[1], 0.60, str * 0.75);
  env.top[2] = lerp(env.top[2], 0.70, str * 0.75);
  env.hor[0] = lerp(env.hor[0], 0.76, str * 0.85);
  env.hor[1] = lerp(env.hor[1], 0.80, str * 0.85);
  env.hor[2] = lerp(env.hor[2], 0.86, str * 0.85);
}

function blizzardWorld(env, str, t, time) {
  tintPaint(0.56, 0.64, 0.76, str * 0.58);
  const SNOW = [.93, .95, .99];
  for (let k = 0; k < 10; k++) {   // drifts growing over the curbs and parked cars along the street
    const dx = 66 + k * 2.8, dz = 51 + (k % 2 ? 2.4 : -2.4);
    const dy = gy(dx, dz);
    M.box(dx, dy + 0.35 * str, dz, 2.2, 0.7 * str, 1.5, SNOW, k * 0.3);
  }
  const px = lerp(64, 92, fr(time * 0.045)), pz = 51.0, py = gy(px, pz);   // the yellow plow and its amber beacon
  M.box(px, py + 0.45, pz, 2.2, 0.75, 1.1, [.92, .72, .14]);
  M.box(px + 1.28, py + 0.28, pz, 0.25, 0.48, 1.45, [.26, .28, .32], 0.25);
  const blink = Math.sin(time * 12) > 0;
  G.pt(px + 0.3, py + 1.05, pz, 1.1, 1.0, 0.72, 0.14, blink ? 0.95 : 0.35);
  Sm.pt(px + 1.4, py + 0.4, pz + 0.85, 1.4, 0.95, 0.97, 1.0, 0.65 * str);
  for (let k = 0; k < 6; k++) {   // warm windows
    const wx = 68 + k * 4.2, wz = 46.5, wy = gy(wx, wz) + 1.4;
    G.pt(wx, wy, wz, 1.35, 1.0, 0.78, 0.42, 0.85 * str);
  }
}

// ---------- 铲雪: shovel five drifts off the walk to a neighbour's car, holding still while a whiteout gust blows
function blizzardGame() {
  A = LF.act; st = A.st; GS = LF.g; TAP = GS.tap; REL = GS.rel;
  const t = A.t, dt = A.dt;
  if (first('i')) {
    A.hint = '左右划或点：铲雪 · 阵风来时停手';
    A.look = false; A.clock = 8.5;
    A.ezk = LF.gameKit ? LF.gameKit.ease('blizzard') : 1;
    let lx = 132.5, lz = 74.5;   // (integration) a level residential street in Lafayette, clear of trees and walls for 11 cells east; at (44, 70) the walk ran down the soccer pitch into the east goal's crossbar
    const trees = LF.trees || [];
    for (let tries = 0; tries < 5; tries++) {
      let ok = true;
      for (let i = 0; i < trees.length; i++) if (Math.hypot(trees[i].x - lx, trees[i].z - lz) < 2.2) { ok = false; break; }
      if (ok) break;
      lx -= 1.8;
    }
    A.lx = lx; A.lz = lz; A.ly = gy(lx, lz);
    A.mound = 0; A.snow = [1, 1, 1, 1, 1];
    A.elapsed = 0; A.shovT = 0; A.gustT = 0; A.gustState = 0;   // 0 calm, 1 warning, 2 gust
    A.hud = '大雪封门，铲开雪堆帮邻人通车！';
    end(34);
  }
  const ezk = A.ezk || 1;
  blizzardEnv(E, A.s === 0 ? (A.gustState === 2 ? 1.0 : 0.78) : 0.65, t, dt);
  tintPaint(0.56, 0.64, 0.76, 0.55);
  const LX = A.lx, LZ = A.lz, LY = A.ly;
  const curX = LX + A.mound * 1.35;
  const moundX = k => LX + 1.85 + k * 1.35;

  if (A.s === 0) {
    A.elapsed += dt;
    A.gustT += dt;   // the gust cycle: 4.0 s calm, 0.85 s warning, 1.45 s gust
    const cyc = A.gustT % 6.3;
    const prevG = A.gustState;
    A.gustState = cyc < 4.0 ? 0 : (cyc < 4.85 ? 1 : 2);
    if (A.gustState === 1 && prevG === 0) { A.hud = '阵风将至，暂避片刻！'; sfx('whoosh', 0.65); }
    else if (A.gustState === 0 && prevG === 2) A.hud = `风势稍歇，继续铲雪（${A.mound}/5）`;

    const swipe = TAP || (REL && Math.abs(REL.dx) > 0.06);
    if (swipe && A.shovT <= 0.06) {
      A.shovT = 0.24;
      if (A.gustState === 2) {   // shovelling into a whiteout gust blows the snow back
        A.snow[A.mound] = Math.min(1, A.snow[A.mound] + 0.22);
        A.hud = '白毛风正紧，莫迎风铲雪！';
        if (LF.gameKit) LF.gameKit.miss('whoosh'); else sfx('whoosh', 0.7);
      } else {
        A.snow[A.mound] = Math.max(0, A.snow[A.mound] - 0.36 * ezk);
        sfx('scrape', 0.65);
        if (A.snow[A.mound] <= 0.01) {
          A.mound++;
          if (LF.gameKit) LF.gameKit.hit(0.85, 'ting'); else sfx('ting', 0.6);
          if (A.mound >= 5) {
            go(1); A.hint = ''; A.look = true;
            const sec = +A.elapsed.toFixed(1);
            const finHud = `雪路已通（${sec} 秒）· ${BLIZ_LINE}`;
            A.hud = finHud;
            A.dur = A.t + 5.5;
            if (LF.gameKit) {
              LF.gameKit.hit(1.15, 'cheer');
              LF.gameKit.result({ key: 'blizzard', score: sec, unit: '秒', better: 'low', ok: true, line: BLIZ_LINE });
              A.hud = finHud;
            }
          } else A.hud = `已清 ${A.mound}/5 堆雪，直抵车旁！`;
        }
      }
    }
    if (LF.gameKit && A.mound < 5) {
      const lbl = A.gustState === 2 ? '暂避' : (A.gustState === 1 ? '风来' : '铲雪');
      const col = A.gustState === 2 ? '#e26a4b' : '#ffd95e';
      LF.gameKit.marker(moundX(A.mound), LY + 0.95, LZ, lbl, col);
    }
    if (A.s === 0 && st > 25.0) {   // (integration) only while still playing: the finish above has already gone to beat 1
      go(1); A.hint = ''; A.look = true;
      A.hud = BLIZ_LINE;
      A.dur = A.t + 5.5;
      if (LF.gameKit) {
        LF.gameKit.result({ key: 'blizzard', score: 25.0, unit: '秒', better: 'low', ok: false, line: BLIZ_LINE });
        A.hud = BLIZ_LINE;
      }
    }
  }
  A.shovT = Math.max(0, A.shovT - dt);

  eye(curX, LY + 1.32, LZ, moundX(4) + 3.0, LY + 0.75, LZ);

  const SNOW = [.94, .96, 1.0];
  for (let k = 0; k < 5; k++) {   // the five drifts on the walk
    const mx = moundX(k), amt = A.snow[k];
    M.box(mx, LY + 0.02, LZ, 1.25, 0.04, 1.35, [.34, .35, .37]);
    if (amt > 0.02) M.box(mx, LY + 0.06 + amt * 0.42, LZ, 1.15, amt * 0.84, 1.35, SNOW);
  }
  const cx = moundX(4) + 2.4;   // the neighbour's car with its warm headlights at the end of the walk
  M.box(cx, LY + 0.42, LZ, 1.8, 0.62, 1.25, [.28, .36, .48]);
  M.box(cx, LY + 0.80, LZ, 1.1, 0.34, 1.12, SNOW);
  G.pt(cx - 0.95, LY + 0.42, LZ - 0.38, 0.55, 1.0, 0.90, 0.58, 0.9);
  G.pt(cx - 0.95, LY + 0.42, LZ + 0.38, 0.55, 1.0, 0.90, 0.58, 0.9);
  if (A.gustState >= 1) {   // whiteout streaks in a gust
    for (let k = 0; k < 8; k++) {
      const ph = fr(t * 3.5 + k * 0.125);
      const sp = vs((ph - 0.5) * 1.4, (hash2(k, 661) - 0.5) * 0.7, 1.6 + (k % 3) * 0.4);
      Sm.pt(sp[0], sp[1], sp[2], A.gustState === 2 ? 0.55 : 0.30, 0.95, 0.97, 1.0, A.gustState === 2 ? 0.65 : 0.35);
    }
  }
  if (A.s === 0) {   // the shovel in your hands
    const sh = vs(0.10, -0.28 + A.shovT * 0.16, 0.50 + A.shovT * 0.20);
    M.box(sh[0], sh[1], sh[2], 0.22, 0.04, 0.24, [.72, .22, .18], -Math.atan2(F[2], F[0]));
  }
}

D.reg(10, {
  kind: 'blizzard', label: '铲雪', baseLabel: '拨烬', clock: 8.5, line: BLIZ_LINE,
  env: blizzardEnv, draw: blizzardWorld, game: blizzardGame,
  cam: (str, t) => [lerp(70, 88, cl(t / D.dur, 0, 1)), 50, 44, 24, 58, 0]
});
})();
