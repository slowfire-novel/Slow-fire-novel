// watch_scripts.js — the 看一遍 demonstrations, one per game, keyed by LF.act.m (and ':kind' when set).
// Each is a list of steps for the ghost fingertip (see watch.js): wait, until, tap, drag, hold, loop, call.
// Coordinates are fractions of the canvas. Every script was run headless until it finished its game.
(function () {
  const S = (LF.watch = LF.watch || {}).scripts = (LF.watch.scripts || {});

  // 三月 惊鸟 (Wave 4): three claps, each as the reed sway tightens; then the flock wheels and settles
  S['0'] = [
    { wait: .7 },
    { loop: [
        { until: A => A.s !== 0 || A.inWin, timeout: 3 },
        { tap: [.5, .56] },
        { wait: .35 }
      ], while: A => A.s === 0, max: 4 },
    { until: A => A.gkDone, timeout: 14 }
  ];

  // 五月 抛帽 (Wave 4): 三、二、一, then an upward swipe on the beat for height and a golden tassel burst
  S['2'] = [
    { until: A => A.t >= 3.02, timeout: 4 },
    { drag: [[.62, .78], [.62, .56], [.6, .34]], dur: .36, ease: 'out' },
    { until: A => A.gkDone, timeout: 10 }
  ];

  // 六月 聚萤 (Wave 4): hold while the fireflies gather, then let go on the brightest pulse for the double spiral
  S['3'] = [
    { wait: .8 },
    { hold: [.5, .58], until: A => A.held >= 2.8 && A.bright, max: 6.5 },
    { until: A => A.gkDone, timeout: 11 }
  ];

  // 六月 猎鸽: hold the bead on the ridge and fire as a pigeon crosses it; turn towards the flock when it swings away.
  // The barn swallows are never fired at
  const pigeonNear = (A, r) => { const v = new THREE.Vector3(), cam = LF.fpSnap || LF.camera; let best = null;
    for (const p of A.pg || []) { if (!p) continue; v.set(p[0], p[1], p[2]).project(cam); if (v.z >= 1) continue; const d = Math.hypot(v.x, v.y); if (!best || d < best.d) best = { d: d, x: v.x, y: v.y }; }
    return r === undefined ? best : !!(best && best.d < r); };
  // a held drag turns the gun at a speed set by the offset (yaw 2.4 and pitch 1.9 rad/s per short side); one .8 s drag turns about
  // 1.33 x the offset in yaw and 1.05 x in pitch, so aim the offset at the nearest pigeon (about .42 rad per screen half-width, .7 per half-height)
  const turnTo = () => { const st = { dur: .8 }; st.drag = A => { const b = pigeonNear(A); if (!b) return [[.5, .6], [.5, .6]];
      const S = Math.min(innerWidth, innerHeight), ox = Math.max(-.32, Math.min(.32, -b.x * .42 / 1.33)), oyS = Math.max(-.3, Math.min(.3, -b.y * .7 / 1.05));
      return [[.5, .6], [.5 + ox * S / innerWidth * .5, .6 + oyS * S / innerHeight * .5], [.5 + ox * S / innerWidth, .6 + oyS * S / innerHeight]]; }; return st; };
  S['3:hunt'] = [   // (2 Dec) turn onto a pigeon until the bead goes gold, fire, watch it drop; again until the storm breaks
    { wait: 1.0 },
    { loop: [
        { loop: [turnTo(), { wait: .12 }], while: A => A.lock !== 1 && A.s === 0, max: 3 },
        { until: A => A.lock === 1 || A.s !== 0, timeout: .65 },
        { wait: .14 },
        { tap: () => [.5, .62] },
        { wait: .55 }
      ], while: A => A.s === 0, max: 20 },
    { until: A => A.s === 1, timeout: 4 },
    { wait: 2.5 }
  ];

  // 七月 漂流 (Wave 3): catch chute one on the left and stay left past the eddy (it sits on the idle line), then cross right for chute two and the splash zone
  S['4'] = [
    { wait: .8 },
    { drag: [[.5, .66], [.17, .66], [.17, .66]], dur: 1.0 },
    { until: A => A.p >= .52, timeout: 14 },
    { drag: [[.5, .66], [.82, .66], [.82, .66]], dur: 1.8 },
    { until: A => A.p >= .98, timeout: 12 }
  ];

  // 四月 踢球: for each ball, press on the white ball at the bottom, pull towards the goal and let go as the ball rolls in
  // (letting go a moment early is fine: the foot meets the ball as it arrives). The aim alternates between the corners
  const padPull = (ax) => () => {
    const el = document.getElementById('padball'); if (!el) return [[.5, .8], [.5, .64]];
    const r = el.getBoundingClientRect(), cx = (r.left + r.width * .5) / innerWidth, cy = (r.top + r.height * .5) / innerHeight;
    return [[cx, cy], [cx + ax * .5, cy - .08], [cx + ax, cy - .16]];
  };
  S['1'] = [   // (2 Dec) corner shots, one each side, that beat the keeper
    { wait: .6 },
    { loop: [
        { until: A => A.s === 1 && A.pad && A.pad.on === 1, timeout: 8 },
        { drag: padPull(-.11), dur: .16 },
        { until: A => A.s === 0 || A.s === 4, timeout: 9 },
        { until: A => A.s === 1 && A.pad && A.pad.on === 1, timeout: 8 },
        { drag: padPull(.11), dur: .16 },
        { until: A => A.s === 0 || A.s === 4, timeout: 9 }
      ], while: A => !!A && A.s < 4, max: 3 },
    { wait: 2.5 }
  ];

  // 四月 赛车 (2 Dec, Gemini Neon): the grid start, a tow behind a rival, pull out to pass, trade paint in the pack, a top-three finish
  const kartSteer = () => {
    const step = { dur: .65 };
    step.drag = A => {
      if (!A || !A.riv) return [[.5, .7], [.5, .7]];
      const S = Math.min(innerWidth, innerHeight);
      let near = null, nearGap = 99;
      for (const r of A.riv) { const g = r.s - A.dist; if (g > 0.35 && g < 3.4 && g < nearGap) { nearGap = g; near = r; } }
      // 1) in a strong tow and close: pull out to the open side and pass; 2) no bump yet and a rival right ahead: tuck in close;
      // 3) a rival ahead: tuck into its tow first; 4) otherwise hold the fast inside line
      let wantOff = -0.58;
      if (near) {
        if (A.draft > 0.42 && nearGap < 1.35) wantOff = near.off > -0.05 ? -0.68 : 0.48;
        else if (A.bumps === 0 && nearGap < 1.6) wantOff = near.off;
        else if (nearGap < 1.9 && A.draft < 0.42) wantOff = near.off;
        else if (nearGap < 1.15 && Math.abs(near.off - A.off) < 0.48) wantOff = near.off > -0.05 ? -0.68 : 0.48;
      }
      const dx = Math.max(-.26, Math.min(.26, (wantOff - A.off) * .36));
      const x1 = .5 + dx * S / innerWidth;
      return [[.5, .7], [.5 + (x1 - .5) * .5, .7], [x1, .7]];
    };
    return step;
  };
  S['1:kart'] = [
    { until: A => A.go || A.s !== 0, timeout: 3.0 },
    { loop: [kartSteer(), { tap: () => [.5, .62] }, kartSteer(), kartSteer()], while: A => A.s === 0, max: 24 },
    { until: A => A.s === 1, timeout: 6 },
    { wait: 2.5 }
  ];

  // 四月 避风 (disasters, Gemini Neon): steer at each neighbour not yet waved in (facing west, right is −z), tap to wave, reach the storm cellar
  const torSteer = () => {
    const step = { dur: .65 };
    step.drag = A => {
      if (!A || !A.nbr) return [[.5, .7], [.5, .7]];
      const S = Math.min(innerWidth, innerHeight);
      let targetZ = 70.0;
      for (const nb of A.nbr) { if (!nb.ok && nb.x < A.px + 0.5) { targetZ = nb.z; break; } }
      const dx = Math.max(-.26, Math.min(.26, (A.pz - targetZ) * .18));
      const x1 = .5 + dx * S / innerWidth;
      return [[.5, .7], [.5 + (x1 - .5) * .5, .7], [x1, .7]];
    };
    return step;
  };
  S['1:tornado'] = [
    { wait: .4 },
    { loop: [torSteer(), { tap: () => [.5, .62] }], while: A => A.s === 0, max: 32 },
    { until: A => A.s === 1, timeout: 6 },
    { wait: 2.5 }
  ];

  // 五月 筑堤 (disasters, Gemini Neon): tap the threatened bay to stack bags ahead of each surge
  S['2:flood'] = [
    { wait: .35 },
    { loop: [{ tap: A => [(A.warnSlot + 0.5) / 4, .62] }, { wait: .32 }], while: A => A.s === 0, max: 52 },
    { until: A => A.s === 1, timeout: 6 },
    { wait: 2.5 }
  ];

  // 六月 护檐 (disasters, Gemini Neon): tap the warned bay to slide the shutter under each squall
  S['3:hail'] = [
    { wait: .35 },
    { loop: [{ tap: A => [A.warnBay === 0 ? .18 : (A.warnBay === 2 ? .82 : .5), .62] }, { wait: .45 }], while: A => A.s === 0, max: 44 },
    { until: A => A.s === 1, timeout: 6 },
    { wait: 2.5 }
  ];

  // 十月 截火 (disasters, Gemini Neon): tap the segment the flames will reach first, and clear it
  S['7:fire'] = [
    { wait: .3 },
    { loop: [{ tap: A => { const idx = (A.warnSeg !== undefined && A.warnSeg >= 0) ? A.warnSeg : 2; return [(idx + 0.5) / 5, .62]; } }, { wait: .26 }], while: A => A.s === 0, max: 56 },
    { until: A => A.s === 1, timeout: 6 },
    { wait: 2.5 }
  ];

  // 一月 铲雪 (disasters, Gemini Neon): shovel in the calm, hold still while a whiteout gust blows
  S['10:blizzard'] = [
    { wait: .35 },
    { loop: [{ until: A => A.gustState < 2 || A.s !== 0, timeout: 2.2 }, { tap: () => [.5, .64] }, { wait: .32 }], while: A => A.s === 0, max: 45 },
    { until: A => A.s === 1, timeout: 6 },
    { wait: 2.5 }
  ];

  // 七月 绕桶: the reins follow the pattern on their own while the hand is off them; the fingertip asks for pace on the run-in, on the
  // stretch between the barrels and on the run home
  S['4:barrel'] = [
    { wait: 1.0 },
    { tap: [.5, .6] },
    { until: A => A.wp >= 4, timeout: 8 },
    { tap: [.5, .6] },
    { until: A => A.wp >= 11, timeout: 12 },
    { tap: [.5, .6] }, { wait: .5 }, { tap: [.5, .6] },
    { until: A => A.s === 1, timeout: 10 },
    { wait: 3 }
  ];

  // 八月 催菌 (Wave 4): hold to rain until the moisture is in the green band, then let go
  S['5'] = [
    { wait: .9 },
    { hold: [.5, .6], until: A => A.wet >= .81, max: 3.5 },
    { until: A => A.gkDone, timeout: 26 }
  ];

  // 九月 挥杆: the closing three holes. For each shot, pull back on the lower screen as far as the distance needs and let go
  // at the sweet moment (the longer the pull, the longer the hold); the game turns you to the pin after each shot
  const golfPull = () => {
    const st = { dur: .8 };
    st.drag = A => {
      const g = A.g || {}, b = g.b || [0, 0, 0], pin = g.pin || [b[0] + 5, b[2]], d = Math.hypot(pin[0] - b[0], pin[1] - b[2]);
      let p;
      if (g.club === 3) { const v = Math.sqrt(2 * 1.15 * Math.max(.2, d)); p = Math.min(.94, Math.max(.16, Math.pow(Math.max(.06, (v - .55) / 3.65), 1 / 1.15))); }
      else { const maxC = g.club === 0 ? 20.5 : g.club === 1 ? 14.5 : 8.8; p = Math.min(.92, Math.max(.3, (d / maxC - .28) / .72)); }
      const S = Math.min(innerWidth, innerHeight), dy = p * (LF.golfUI && LF.golfUI.full ? LF.golfUI.full(.74 * innerHeight) : .32) * S / innerHeight;   // (4 Dec) the same full-pull length the game uses
      st.dur = .52 + .36 * p;
      return [[.5, .74], [.5, .74 + dy * .7], [.5, .74 + dy]];
    };
    return st;
  };
  S['6'] = [   // (2 Dec) lets the green peek play, aims with the beacon and the arc showing, and plays until the round's end
    { wait: 1.4 },
    { loop: [
        { until: A => A.s === 0, timeout: 20 },
        { wait: 0.7 },
        golfPull(),
        { until: A => A.s !== 0, timeout: 3 }
      ], while: A => !!A && A.s < 6, max: 18 },
    { until: A => A.s === 6, timeout: 6 },
    { wait: 2.5 }
  ];

  // 十月 生火 (Wave 3): three strikes of flint on steel, then pulse-blow the ember into a full blaze
  S['7'] = [
    { wait: 1.0 },
    { tap: [.5, .6] }, { wait: .5 },
    { tap: [.5, .6] }, { wait: .5 },
    { tap: [.5, .6] },
    { until: A => A.s === 1, timeout: 3 },
    { wait: .35 },
    { loop: [
        { hold: [.5, .62], until: A => A.s === 2 || A.heat >= .65, max: 1.2 },
        { wait: .42 }
      ], while: A => A.s === 1, max: 6 },
    { until: A => A.s === 2, timeout: 4 }
  ];

  // 十二月 呵气 (Wave 4): a breath while the play is still on; when the doors open, wave in three guests, then fog the air under the lamp
  const guest = (n) => A => {
    const P = A.gpos || [], v = new THREE.Vector3(), ok = [];
    P.forEach((p, k) => { if (p[2] < 1 || (A.gr && A.gr[k] !== undefined)) return; v.set(p[0], A.gby + .9, p[1]).project(LF.camera); if (v.z < 1 && Math.abs(v.x) < .85 && Math.abs(v.y) < .85) ok.push([(v.x + 1) / 2, (1 - v.y) / 2]); });   // only guests on screen
    return ok.length ? ok[Math.min(n, ok.length - 1)] : [.5, .52];
  };
  S['9'] = [   // (Wave 4) wait for the doors, wave in three guests, then hold under the lamp until the plume brings the line
    { wait: 1.0 },
    { hold: [.5, .62], dur: 1.4 },
    { until: A => A.s === 1, timeout: 6 },
    { until: A => (A.gpos || []).filter(p => p[2] >= 1).length >= 4, timeout: 8 },
    { tap: guest(0) }, { wait: .9 },
    { tap: guest(0) }, { wait: .9 },
    { tap: guest(0) },
    { until: A => A.s === 2, timeout: 5 },
    { wait: .4 },
    { hold: [.5, .62], until: A => A.s === 3, max: 4.5 },
    { until: A => A.gkDone, timeout: 6 }
  ];

  // 一月 拨烬 (Wave 4): rake the ash to 100% so the ember ring lights, then blow the fire back to life
  S['10'] = [
    { wait: 1.0 },
    { loop: [ { drag: [[.34, .66], [.66, .66], [.34, .67], [.66, .66], [.36, .66]], dur: 1.6 } ], while: A => A.s === 0, max: 4 },
    { until: A => A.s === 1, timeout: 4 },
    { wait: .5 },
    { hold: [.5, .62], dur: 3.1 },
    { until: A => A.gkDone, timeout: 10 }
  ];

  // 十一月 观星: put the lights out, watch the sky lines, go over to the neighbour's telescope, then swing it from target to target.
  // Aiming is a held drag (the offset sets the speed), so each swing is worked out from where the tube points now.
  const scopeTo = (taz, talt) => A => {
    const w = innerWidth, h = innerHeight, S = Math.min(w, h);
    const daz = ((taz - A.az + 540) % 360) - 180, dalt = talt - A.alt;
    let D = 3.2, K = .75 * D + 1 / 5.5;
    const need = Math.max(Math.abs(daz) / (78 * .34), Math.abs(dalt) / (62 * .3));
    if (need > K) { K = need; D = (K - 1 / 5.5) / .75; }
    scopeTo.dur = D;
    const ox = -daz / (78 * K * .9), oy = -dalt / (62 * K * .9), fx = ox * S / w, fy = oy * S / h;   // (.9: measured, the tube travels about 10% less than the simple sum)
    return [[.5, .6], [.5 + fx, .6 + fy], [.5 + fx, .6 + fy]];
  };
  const swing = (taz, talt) => { const st = { dur: 3.2 }, f = scopeTo(taz, talt); st.drag = A => { const p = f(A); st.dur = scopeTo.dur; return p; };
    const fine = { dur: 3.2 }, g = scopeTo(taz, talt); fine.drag = A => { const p = g(A); fine.dur = scopeTo.dur; return p; };
    const still = { until: A => Math.abs(A.vaz) + Math.abs(A.valt) < .6, timeout: 2.5 };
    return [st, still, fine, Object.assign({}, still), { wait: 2.6 }]; };   // a long swing, then a short one to settle on the target
  const steerTo = (tx, tz) => [   // (调镜 round, Gemini Neon) drag the mirror's reflection toward a landmark until it is close, then tap to lock
    {
      loop: [
        {
          drag: A => {
            const dx = tx - (A.aimX || 90), dz = tz - (A.aimZ || 128);
            const d = Math.hypot(dx, dz) || 1;
            const step = Math.min(0.32, Math.max(0.08, d / 70));   // (integration) a little longer, and more drags allowed: 14 ran out crossing the town to the pitch
            return [[.5, .52], [.5 + (dx / d) * step, .52 + (dz / d) * step]];
          },
          dur: 0.45
        }
      ],
      while: A => A.phase === 'mirror' && Math.hypot(tx - A.aimX, tz - A.aimZ) > 6.5,
      max: 30
    },
    { tap: [.5, .52] },
    { wait: 0.45 }
  ];
  S['8'] = [   // 调镜: headlights out, the naked-eye lines, into the eyepiece, lock all five landmarks, then a short look at the unscored coda
    { wait: 1.4 },
    { tap: [.5, .56] },
    { until: A => A.s === 2, timeout: 32 },
    { wait: 1.2 },
    { tap: [.5, .56] },
    { until: A => A.inScope, timeout: 3 },
    { wait: 0.8 },
    ...steerTo(105, 89),    // 长桥 (the Wabash bridge)
    ...steerTo(79, 86),     // 钟楼 (the bell tower)
    ...steerTo(166, 140),   // 农舍 (the farmhouse and the red barn)
    ...steerTo(45, 69),     // 球场 (the soccer pitch)
    ...steerTo(142, 142),   // 吾车 (your own car)
    { until: A => A.gkDone, timeout: 5 },
    { wait: 4.0 }
  ];

  // 二月 滑橇 (Wave 4): push off, lean into the three snow-bank speed strips, then glide out across the bog ice
  S['11:sled'] = S['11'] = [
    { wait: 1.0 },
    { drag: [[.5, .72], [.5, .58]], dur: .3 },
    { until: A => A.s === 1, timeout: 3 },
    { loop: [
        { drag: A => {
            const sp = (A.strips || []).find((s, i) => !A.sHit[i] && A.x < s.x + .6);
            const want = sp ? sp.z : LF.chute.z;
            const d = Math.max(-.3, Math.min(.3, (want - A.z) * .3));
            return [[.5, .7], [.5 + d, .7]];
          }, dur: .36 }
      ], while: A => A.s === 1 && A.x < LF.chute.x1, max: 20 },
    { until: A => A.gkDone, timeout: 12 }
  ];

  // 二月 滑雪 (Wave 3): push off, carve through all five gates (steering for each gate's side), then tap as the beat ring closes across the bog and the fairway
  S['11:ski'] = [
    { wait: 1.0 },
    { tap: [.5, .6] },
    { until: A => A.s === 1, timeout: 4 },
    { loop: [
        { drag: A => {
            const g = LF.ski && LF.ski.gates.find((_, i) => !A.gHit[i]);
            const want = g ? g.side * 1.1 : 0;
            const d = Math.max(-.26, Math.min(.26, (want - A.lat) * .16));
            return [[.5, .7], [.5 + d, .7]];
          }, dur: .42 }
      ], while: A => A.s === 1, max: 24 },
    { loop: [
        { until: A => A.s !== 2 || A.beat >= .72, timeout: 1.5 },
        { tap: [.5, .6] }
      ], while: A => A.s === 2, max: 70 },
    { until: A => A.gkDone, timeout: 8 }
  ];
})();
