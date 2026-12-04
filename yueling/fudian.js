// fudian.js — the twelve 赋点 (sitting places), designed and written by Gemini Neon (round 8), after Ghost of Tsushima's haiku spots.
// Each month one seat invites: sit, the eye turns onto the view, and the recitation reads the lines of 《拉法叶赋》 that match it.
(function () {
  const V3 = THREE.Vector3;
  const REC = [226.1, 271.0, 381.5, 532.3, 697.9, 837.8, 1012.8, 1116.5, 1261.9, 1447.3, 1587.1, 1732.5, 1937.8];
  const STORE_KEY = 'lf_fudian_sat_v1';

  // Persistent state: LF.state.sat[0..11] = 0 | 1
  LF.state = LF.state || {};
  const satArr = new Array(12).fill(0);
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      if (Array.isArray(p)) for (let i = 0; i < 12; i++) satArr[i] = p[i] ? 1 : 0;
    }
  } catch (e) {}
  LF.state.sat = satArr;
  function saveSat() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(satArr)); } catch (e) {}
  }

  // (integration) seats 2, 4, 5, 7 and 9 were moved after a sight-line search from the seated eye (test/seatsearch.py)
  // m, name, x, z, seat('plank'|'stone'|'bench'|'log'), ry, look[x, dy, z], fEnd, cues[[frac, text], ...]
  const SPOTS = [
    { m: 0, name: '芹泽', x: 28,    z: 32.4,  seat: 'plank', ry: 0,     eyeH: 2.6, look: [28, 0.8, 38],     fEnd: 0.56,
      cues: [[0.15, '雪退寒陇，冰泮澄泓。'], [0.32, '宿麦先青，一夜遍野。'], [0.45, '枯苇犹白，赤羽已鸣。']] },
    { m: 1, name: '步场', x: 44,    z: 65,    seat: 'stone', ry: -0.55, look: [40.9, 1.0, 70],   fEnd: 0.55,
      cues: [[0.25, '紫荆夹岸，花不待叶，簇于老干，若绛霜之凝铁。'], [0.34, '蓝钟铺滩，色欲夺波，蔓于荒径，直迤逦于水边。'], [0.43, '昼则蹴鞠方酣，二十二人，喧呼越巷。']] },
    { m: 2, name: '钟楼', x: 89.4, z: 92,    seat: 'bench', ry: 1.57,  look: [79, 6.5, 86],     fEnd: 1.00,
      cues: [[0.58, '是月学子毕业，抛冠于空，各散四方。'], [0.70, '白昼既永，林间至晚，犹留微光。'], [0.85, '楼窗半暗，树影满廊。']] },
    { m: 3, name: '萤坡', x: 58,    z: 29,    seat: 'stone', ry: 1.92,  look: [62, 1.0, 27.5],   fEnd: 1.00,
      cues: [[0.755, '是月亥初，萤光初起，天犹未暗，而河西已有一窗先敛其光。'], [0.84, '既暮风敛，腐草为萤；一明一灭，以千万计。'], [0.93, '余数之不能尽，亦不欲尽，任其自化而自生。']] },
    { m: 4, name: '蒂川', x: 114.5, z: 84,    seat: 'stone', ry: 1.57,  look: [103.5, 0.3, 84],    fEnd: 0.455,
      cues: [[0.16, '蒂川之上，浮圈相属；狸溪之中，独木相衔。'], [0.26, '尔乃戏水之徒，有华女暑不归国，年二十二；长短适中，身瘦神怡。'], [0.36, '覆舟于狸溪，攀岸而上，拧发复跃入清漪。']] },
    { m: 5, name: '西林', x: 30.5, z: 95.4, seat: 'log',   ry: 0.78,  look: [30.5, 0.6, 101.9],    fEnd: 0.40,
      cues: [[0.18, '透雨既过三日，地气蒸郁，蕈花戢戢而竞滋。'], [0.26, '硫磺贴于老干，叠扇橙黄，鲜缘夺目；乳菇生于深林，通体靛蓝，折渗碧脂。'], [0.33, '鹅膏独素，腰垂轻裾，足承玉盏，极端丽而潜危。']] },
    { m: 6, name: '球场', x: 57,    z: 25,    seat: 'bench', ry: 1.57,  look: [66, 0.6, 25],     fEnd: 0.45,
      cues: [[0.20, '商飙渐起，阴阳各半；寒暑既定，晴日连绵。'], [0.33, '天高至此而极，草芟平如铺毡。']] },
    { m: 7, name: '古堡', x: 45, z: 131,   seat: 'bench', ry: 2.35,  look: [36, 2.5, 127],    fEnd: 0.43,
      cues: [[0.00, '匝野之林，燃于一旦。'], [0.14, '糖枫之丹，核桃之黄，橡叶之殷，绚若彩云而可观。'], [0.30, '河畔古堡有市，人效三百年前之法，生火而炊，竟日盘桓。']] },
    { m: 8, name: '南原', x: 136,   z: 134,   seat: 'stone', ry: 0.64,  look: [142, 8.8, 142],   fEnd: 0.795,
      cues: [[0.42, '地上无可观者，可观者皆在天上。'], [0.56, '酉时日没，辰初方明。'], [0.655, '人多驱车而南，熄其灯，倚车而仰星辰。'], [0.735, '昴宿如未化之霜数粒，散落如银。']] },
    { m: 9, name: '旧驿', x: 124.5, z: 86.7,  seat: 'bench', ry: 1.57,  look: [124.5, 1.8, 79.2], fEnd: 1.00,
      cues: [[0.76, '旧驿之戏，夜夜客满，笑语未阑。'], [0.86, '既散，犹恋恋不去，灯下呵气成团。'], [0.94, '更深焰敛，守暗炭之微丹。']] },
    { m: 10, name: '冰泽', x: 28,   z: 41,    seat: 'stone', ry: 3.14,  eyeH: 2.3, look: [28, 0.8, 38],     fEnd: 0.68,
      cues: [[0.30, '寒岁则晴燥凛冽，万物凋敛，芹泽冰坚。'], [0.44, '雪下黑麦，其根犹醒于冻田。'], [0.56, '泽底之龟，伏泥良久，心乃一动，生机犹全。']] },
    { m: 11, name: '西坡', x: 9.5,  z: 44,    seat: 'log',   ry: 1.57,  look: [20, -1.0, 44],    fEnd: 0.66,
      cues: [[0.36, '风定之后，天地洁而一新。'], [0.40, '芹泽冰合，童子之橇，磨西坡光可鉴人。'], [0.50, '是时雪中，常有一红发之女独行。']] }
  ];

  // Quiet voxel seat renderer (present all year; gentle seasonal glint in its own month)
  function drawSeats(E, time) {
    const mIdx = Math.floor(((E.T % 12) + 12) % 12);
    const M = LF.M || window.M, G = LF.G || window.G;
    if (!M || !M.box) return;

    for (let i = 0; i < 12; i++) {
      const s = SPOTS[i];
      const y = LF.gy(s.x, s.z);
      const ry = s._ry !== undefined ? s._ry : (s._ry = s.seat === 'plank' ? s.ry : Math.atan2(-(s.look[0] - s.x), -(s.look[2] - s.z)));   // (integration) the seat runs across the view it faces
      if (s.seat === 'stone') {
        M.box(s.x, y + 0.16, s.z, 0.95, 0.32, 0.72, [0.490, 0.502, 0.486], ry, 0, 0);
        M.box(s.x, y + 0.34, s.z, 0.78, 0.08, 0.56, [0.569, 0.580, 0.565], ry, 0, 0);
      } else if (s.seat === 'bench') {
        const c = Math.cos(ry), sn = Math.sin(ry);
        M.box(s.x, y + 0.38, s.z, 1.35, 0.10, 0.44, [0.486, 0.357, 0.243], ry, 0, 0);
        M.box(s.x - c * 0.48, y + 0.19, s.z + sn * 0.48, 0.12, 0.38, 0.38, [0.294, 0.282, 0.267], ry, 0, 0);
        M.box(s.x + c * 0.48, y + 0.19, s.z - sn * 0.48, 0.12, 0.38, 0.38, [0.294, 0.282, 0.267], ry, 0, 0);
      } else if (s.seat === 'log') {
        M.box(s.x, y + 0.24, s.z, 1.85, 0.42, 0.46, [0.361, 0.263, 0.188], ry, 0, 0.04);
      } else { // (integration) the bog's viewing deck, as the 惊鸟 game draws it, with a plank to sit on
        M.box(s.x, y + 1.42, s.z - 0.1, 2.6, 0.12, 2.2, [0.529, 0.408, 0.294]);
        for (const dx of [-1.2, 1.2]) for (const dz of [-1.1, 0.9]) M.box(s.x + dx, y + 0.9, s.z + dz, 0.12, 1.8, 0.12, [0.3, 0.21, 0.13]);
        M.box(s.x, y + 1.56, s.z, 1.15, 0.16, 0.48, [0.6, 0.47, 0.34], ry, 0, 0);
      }

      // Subtle inviting glint only in this spot's month (and not while seated)
      if (i === mIdx && !st.active && G && G.pt) {
        const pulse = 0.55 + 0.45 * Math.sin(time * 2.1);
        const sat = satArr[i];
        const a = (sat ? 0.22 : 0.52) * pulse;
        const col = mIdx < 3 ? [1.0, 0.93, 0.88] : mIdx < 6 ? [0.85, 1.0, 0.55]
                  : mIdx < 9 ? [1.0, 0.78, 0.42] : [0.85, 0.94, 1.0];
        G.pt(s.x, y + 0.85 + Math.sin(time * 1.4) * 0.14, s.z, sat ? 0.35 : 0.55, col[0], col[1], col[2], a);
      }
    }
  }

  // Minimal HUD line & exit chip (reuses HUD font)
  let hudEl = null, lineEl = null, xBtn = null;
  function ensureHud() {
    if (hudEl) return;
    hudEl = document.createElement('div');
    hudEl.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:45;display:none;flex-direction:column;justify-content:flex-end;align-items:center;padding:0 18px 42px;font-family:inherit;';
    lineEl = document.createElement('div');
    lineEl.style.cssText = 'max-width:520px;text-align:center;color:#f6f3ea;font-size:17px;line-height:1.6;letter-spacing:0.06em;text-shadow:0 1px 6px rgba(0,0,0,0.85);opacity:0;transition:opacity 0.65s ease;';
    xBtn = document.createElement('button');
    xBtn.textContent = '×';
    xBtn.style.cssText = 'position:fixed;top:14px;right:14px;pointer-events:auto;width:36px;height:36px;border-radius:18px;border:1px solid rgba(255,255,255,0.28);background:rgba(12,14,18,0.48);color:#f4f1e8;font-size:20px;line-height:1;cursor:pointer;';
    xBtn.addEventListener('click', (ev) => { ev.stopPropagation(); exit(); });
    hudEl.appendChild(lineEl);
    hudEl.appendChild(xBtn);
    document.body.appendChild(hudEl);
  }
  function showLine(txt) {   // (integration) the lines go in the page's own HUD line, in the font of the games
    ensureHud();
    const h = document.getElementById('hud'); if (!h) return;
    h.style.opacity = '0';
    setTimeout(() => { if (!st.active) return; h.textContent = txt || ''; h.style.opacity = txt ? '1' : '0'; }, 300);
  }

  // Sitting state machine (zero per-frame allocations)
  const st = {
    active: false, spot: null, t: 0, done: false,
    fromPos: new V3(), fromLook: new V3(),
    seatPos: new V3(), seatLook: new V3(),
    curPos: new V3(),  curLook: new V3()
  };

  function canSit(E) {
    if (st.active || LF.inRoom || LF.gym) return false;
    if (LF.act && !LF.act.ride) return false;
    return true;
  }

  // Returns this month's spot if overview target or scooter is within reach (9 units)
  function near(E) {
    if (!canSit(E)) return null;
    const mIdx = Math.floor(((E.T % 12) + 12) % 12);
    const s = SPOTS[mIdx];
    const px = (LF.act && LF.act.ride && LF.rider) ? LF.rider.x : (LF.api && LF.api.cam ? LF.api.cam.tx : 0);
    const pz = (LF.act && LF.act.ride && LF.rider) ? LF.rider.z : (LF.api && LF.api.cam ? LF.api.cam.tz : 0);
    const dx = px - s.x, dz = pz - s.z;
    return (dx * dx + dz * dz <= 81) ? s : null;
  }

  function onCanvasTap() {
    if (st.active && st.done) exit();
  }

  function enter(spot) {
    if (!spot || st.active || !LF.camera) return;
    ensureHud();
    st.active = true;
    st.spot = spot;
    st.t = 0;
    st.done = false;
    LF.sitHold = true;
    LF.sitActive = true;

    // Capture current camera pose for smooth glide-in
    st.fromPos.copy(LF.camera.position);
    LF.camera.getWorldDirection(st.fromLook).multiplyScalar(14).add(st.fromPos);

    const gy = LF.gy(spot.x, spot.z);
    st.seatPos.set(spot.x, gy + (spot.eyeH || 1.15), spot.z);
    st.seatLook.set(spot.look[0], LF.gy(spot.look[0], spot.look[2]) + spot.look[1], spot.look[2]);

    hudEl.style.display = 'flex';
    lineEl.textContent = '';
    lineEl.style.opacity = '0';
    document.body.classList.add('sit');
    st.fov = LF.camera.fov; st.near = LF.camera.near;
    LF.camera.near = 0.1; LF.camera.fov = innerWidth < innerHeight ? 72 : 58; LF.camera.updateProjectionMatrix();

    // Build timed cues from REC[m]..REC[m+1]
    const m = spot.m;
    const tBase = REC[m], span = REC[m + 1] - tBase;
    const t0 = tBase + spot.cues[0][0] * span;
    const t1 = tBase + spot.fEnd * span;
    const cues = spot.cues.map(([f, text]) => ({ t: tBase + f * span, text }));

    if (LF.recSlice) {
      LF.recSlice(t0, t1, cues, (text) => showLine(text), () => { st.done = true; });
    } else {
      showLine(cues[0].text);
      st.done = true;
    }

    if (LF.renderer && LF.renderer.domElement) {
      LF.renderer.domElement.addEventListener('pointerup', onCanvasTap);
    }
  }

  function exit() {
    if (!st.active) return;
    if (LF.recSliceStop) LF.recSliceStop();
    if (st.spot) {
      satArr[st.spot.m] = 1;
      saveSat();
    }
    st.active = false;
    st.spot = null;
    st.done = false;
    LF.sitHold = false;
    LF.sitActive = false;
    if (hudEl) hudEl.style.display = 'none';
    document.body.classList.remove('sit');
    { const h = document.getElementById('hud'); if (h) { h.textContent = ''; h.style.opacity = ''; } }
    if (st.fov) { LF.camera.fov = st.fov; LF.camera.near = st.near; LF.camera.updateProjectionMatrix(); }
    if (LF.renderer && LF.renderer.domElement) {
      LF.renderer.domElement.removeEventListener('pointerup', onCanvasTap);
    }
  }

  LF.outdoorDraw = LF.outdoorDraw || [];
  LF.outdoorDraw.push(drawSeats);   // (integration) boxes are only kept between beginLayers and endLayers
  function tick(E, dt, time) {
    if (!st.active || !LF.camera) return;
    st.t += Math.min(dt, 0.1);
    const k = Math.min(1, st.t / 1.35);
    const s = k * k * (3 - 2 * k); // smoothstep glide into seated pose
    st.curPos.lerpVectors(st.fromPos, st.seatPos, s);
    st.curLook.lerpVectors(st.fromLook, st.seatLook, s);
    // Gentle breathing sway once seated
    if (k >= 1) st.curLook.y += Math.sin(st.t * 0.45) * 0.06;
    LF.camera.position.copy(st.curPos);
    LF.camera.lookAt(st.curLook);
  }

  LF.onFrame = LF.onFrame || [];
  LF.onFrame.push(tick);
  LF.fudian = { SPOTS, near, enter, exit, active: () => st.active };
  // (integration) the 坐 pill shares the context button with 进馆
  LF.ctxPrompts = LF.ctxPrompts || [];
  LF.ctxPrompts.push(function () { const sp = near(LF.E); if (!sp) return null; const c = LF.api && LF.api.cam, px = LF.act && LF.act.ride && LF.rider ? LF.rider.x : c ? c.tx : 0, pz = LF.act && LF.act.ride && LF.rider ? LF.rider.z : c ? c.tz : 0; return { show: true, label: '坐', urgent: Math.hypot(px - sp.x, pz - sp.z) < 3.2, onClick: function () { enter(sp); } }; });
})();
