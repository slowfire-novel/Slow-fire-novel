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
}

function tornadoWorld(env, str, t, time) {
  tintPaint(0.30, 0.44, 0.35, str * 0.82);
  const prog = cl(t / D.dur, 0, 1);
  const fx = lerp(16, 88, prog), fz = 68 + Math.sin(prog * 5) * 4.5;
  drawFunnel(fx, fz, str, time, 1.0);
  for (let k = 0; k < 11; k++) {   // trees down, scarred ground and torn roof sheets along the track
    const tx = 18 + k * 6.8, tz = 63 + (hash2(k, 421) - 0.5) * 12;
    if (tx > fx - 2.5) continue;
    const ty = gy(tx, tz), ang = k * 1.15;
    M.box(tx, ty + 0.06, tz, 3.8, 0.08, 2.2, [.28, .24, .17], ang);
    M.box(tx, ty + 0.36, tz, 4.2, 0.42, 0.42, [.34, .23, .14], ang);
    M.box(tx + Math.cos(ang) * 1.9, ty + 0.72, tz + Math.sin(ang) * 1.9, 2.2, 1.15, 1.9, [.20, .34, .16], ang);
    M.box(tx + 1.8, ty + 0.12, tz + 1.5, 1.7, 0.08, 1.2, k % 2 ? [.76, .75, .72] : [.62, .24, .20], ang + 0.5);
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
}

D.reg(1, {
  kind: 'tornado', label: '避风', baseLabel: '踢球', clock: 15.2, line: TOR_LINE,
  env: tornadoEnv, draw: tornadoWorld, game: tornadoGame,
  cam: (str, t) => [lerp(24, 78, cl(t / D.dur, 0, 1)), 68, 56, 22, 58, 0.08]   // the overview follows the funnel along its track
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

function hailWorld(env, str, t, time) {
  tintPaint(0.42, 0.46, 0.54, str * 0.70);
  const ICE = [.92, .95, .99];
  for (let k = 0; k < 28; k++) {   // hailstones falling and bouncing over the farmyard
    const ph = fr(time * 1.9 + hash2(k, 501));
    const hx = 152 + hash2(k, 502) * 20, hz = 122 + hash2(k, 503) * 20;
    const hy0 = gy(hx, hz);
    const hy = ph < 0.78 ? lerp(hy0 + 16, hy0 + 0.1, ph / 0.78) : hy0 + 0.1 + Math.sin(((ph - 0.78) / 0.22) * Math.PI) * 0.65;
    M.box(hx, hy, hz, 0.16, 0.16, 0.16, ICE);
  }
  for (let k = 0; k < 10; k++) {   // white hail collecting along eaves, cars and garden beds
    const dx = 156 + hash2(k, 511) * 14, dz = 126 + hash2(k, 512) * 14;
    M.box(dx, gy(dx, dz) + 0.04, dz, 1.4 * str, 0.07, 1.0 * str, ICE, k * 0.5);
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

  eye(PX, PY + 1.38, PZ, PX, PY + 0.72, BAY_Z + 2.5);   // under the porch awning, looking south over the three bays

  M.box(PX, PY + 2.15, PZ + 0.55, 5.2, 0.14, 1.5, [.34, .24, .16]);   // the awning's beam and posts
  for (const s of [-2.4, 2.4]) M.box(PX + s, PY + 1.05, PZ + 1.1, 0.14, 2.1, 0.14, [.34, .24, .16]);

  const c0 = bX(0);   // bay 0: the parked car's hood and windshield (dented when hit)
  M.box(c0, PY + 0.34, BAY_Z, 1.15, 0.44, 1.45, [.24, .34, .46]);
  M.box(c0, PY + 0.64, BAY_Z + 0.25, 1.02, 0.28, 0.72, A.dmg[0] ? [.55, .62, .68] : [.68, .78, .86]);
  if (A.dmg[0]) M.box(c0 + 0.15, PY + 0.58, BAY_Z - 0.25, 0.28, 0.04, 0.24, [.16, .22, .30]);
  const c1 = bX(1);   // bay 1: the cold frame and its panes (shredded leaves and a broken pane when hit)
  M.box(c1, PY + 0.18, BAY_Z, 1.18, 0.32, 1.05, [.42, .30, .18]);
  M.box(c1, PY + 0.34, BAY_Z, 1.02, 0.06, 0.88, A.dmg[1] ? [.28, .36, .18] : [.26, .52, .22]);
  if (!A.dmg[1]) M.box(c1, PY + 0.42, BAY_Z, 1.08, 0.03, 0.94, [.78, .86, .90]);
  const c2 = bX(2);   // bay 2: the porch lantern and bench (flickers when hit)
  M.box(c2, PY + 0.24, BAY_Z, 1.05, 0.12, 0.48, [.44, .32, .20]);
  M.box(c2, PY + 0.72, BAY_Z, 0.12, 0.96, 0.12, [.22, .22, .24]);
  const lit = !A.dmg[2] || Math.sin(t * 24) > 0;
  M.box(c2, PY + 1.24, BAY_Z, 0.24, 0.28, 0.24, lit ? [.98, .86, .52] : [.32, .32, .34]);
  if (lit) G.pt(c2, PY + 1.24, BAY_Z, 0.55, 1.0, 0.88, 0.55, 0.85);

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

function fireEnv(env, str, t, dt) {
  env.haze = Math.max(env.haze, 0.85 * str);
  env.wind = Math.max(env.wind, 0.45 + 0.95 * str);
  env.oc = lerp(env.oc, 0.48, str * 0.7);
  env.fog = Math.max(env.fog, 0.30 * str);
  env.dayl = lerp(env.dayl, 0.58, str * 0.5);
  env.top[0] = lerp(env.top[0], 0.42, str * 0.75);
  env.top[1] = lerp(env.top[1], 0.24, str * 0.75);
  env.top[2] = lerp(env.top[2], 0.14, str * 0.75);
  env.hor[0] = lerp(env.hor[0], 0.68, str * 0.82);
  env.hor[1] = lerp(env.hor[1], 0.36, str * 0.82);
  env.hor[2] = lerp(env.hor[2], 0.16, str * 0.82);
}

function fireWorld(env, str, t, time) {   // (revised) the fire runs east along the dry north strip of grass and prairie (x 10–60, z 4–20)
  tintPaint(0.78, 0.44, 0.24, str * 0.68);
  const prog = cl(t / D.dur, 0, 1);
  const fx = lerp(12, 54, prog);
  for (let bx = 12; bx < fx - 1.5; bx += 4.5) {   // the burnt band growing behind the front
    for (let bz = 6.5; bz <= 18.0; bz += 4.2) {
      const y0 = gy(bx, bz);
      M.box(bx, y0 + 0.05, bz, 4.6, 0.10, 4.3, [.11, .10, .09]);
    }
  }
  for (let k = 0; k < 16; k++) {   // a long, tall, bright front, and a smoke plume leaning east-south-east with the wind
    const fz = 4.5 + k * 1.0;
    const x0 = fx + Math.sin(k * 0.85 + time * 1.6) * 1.4;
    const y0 = gy(x0, fz);
    const fl = 0.72 + Math.sin(time * 12 + k * 1.7) * 0.35;
    M.box(x0, y0 + 0.95 * fl, fz, 1.15, 2.0 * fl, 1.15, k % 2 ? [1.0, .38, .06] : [1.0, .74, .12]);
    G.pt(x0, y0 + 1.4 * fl, fz, 2.6, 1.0, 0.48, 0.10, 0.92 * str);
    for (let s = 0; s < 2; s++) {
      const smPh = fr(time * 0.24 + k * 0.09 + s * 0.5);
      Sm.pt(x0 + smPh * 16.0, y0 + 1.8 + smPh * 22.0, fz + smPh * 3.5 + Math.sin(time + k) * 0.9, (3.8 + smPh * 7.5) * str, 0.22, 0.20, 0.19, (1 - smPh) * 0.68 * str);
    }
  }
  const tx = Math.min(60, fx + 7.5), tz = 11.5, ty = gy(tx, tz);   // the volunteer fire truck, its light bar, and the crew cutting a break ahead
  M.box(tx, ty + 0.5, tz, 1.25, 0.8, 2.5, [.84, .16, .14]);
  M.box(tx, ty + 1.0, tz - 0.6, 1.1, 0.36, 0.9, [.94, .94, .92]);
  const blink = Math.sin(time * 14) > 0;
  G.pt(tx, ty + 1.35, tz - 0.6, 1.25, 1, blink ? 0.15 : 0.72, 0.1, 0.95);
  for (let k = 0; k < 4; k++) {
    const px = Math.min(58, fx + 5.2), pz = 6.5 + k * 3.4;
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
  for (let k = 0; k < 5; k++) {   // the five segments of the break, and the flames creeping at each
    const sg = A.segs[k], sz = segZ(k), sel = A.s === 0 && k === A.seg;
    M.box(LINE_X, LY + 0.02, sz, 0.78, 0.04, 0.88, sel ? [.42, .30, .18] : [.26, .20, .14]);
    if (sg.fuel > 0.05) M.box(LINE_X, LY + 0.05 + sg.fuel * 0.16, sz, 0.68, sg.fuel * 0.34, 0.80, [.76, .62, .26]);
    const fx = LINE_X - Math.max(0.25, sg.dist);
    if (sg.state !== 1) {
      const fl = 0.6 + Math.sin(t * 13 + k * 2) * 0.3;
      M.box(fx, LY + 0.38 * fl, sz, 0.56, 0.82 * fl, 0.80, [1.0, .44, .08]);
      G.pt(fx, LY + 0.72 * fl, sz, 1.05, 1.0, 0.52, 0.14, 0.88);
      const sp = fr(t * 0.55 + k * 0.2);
      Sm.pt(fx + sp * 2.2, LY + 0.9 + sp * 4.2, sz, 0.8 + sp * 1.4, 0.24, 0.21, 0.20, (1 - sp) * 0.52);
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
  cam: (str, t) => [lerp(18, 50, cl(t / D.dur, 0, 1)), 12, 44, 18, 56, 0.04]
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
