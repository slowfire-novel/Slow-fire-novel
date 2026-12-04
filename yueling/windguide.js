// windguide.js — 引路风, the guiding wind (after Ghost of Tsushima), designed and written by Gemini Neon (round 8).
// The 风 button sends a gust of this season's petals, seeds, leaves or snow toward this month's 赋点, or this month's game, or the nearest music.
(function () {
  const V3 = THREE.Vector3;
  const GUST_DUR = 7.0;
  const POOL_N = 48;

  // Monthly act fallback locations (m 0 = 三月 .. 11 = 二月)
  const ACT_PLACES = [   // (integration) where each month's game actually stands
    { name: '芹泽', x: 28,    z: 32.4  }, { name: '运动场', x: 41,   z: 70    },
    { name: '运动场', x: 40.9, z: 70   }, { name: '萤坡', x: 62,    z: 27.5  },
    { name: '蒂川', x: 103.5, z: 95    }, { name: '西林', x: 30.5,  z: 101.9 },
    { name: '果岭', x: 60,    z: 25    }, { name: '古堡', x: 43.3,  z: 129.4 },
    { name: '南原', x: 142,   z: 142   }, { name: '旧驿', x: 125.1, z: 86.2  },
    { name: '炉边', x: 83.4,  z: 48.4  }, { name: '西坡', x: 9.5,   z: 44    }
  ];

  // Static speaker coords used if LF.speakers exposes playing flags by id/index
  const SPEAKER_FALLBACK = [
    { name: '酒馆', x: 127,   z: 92   }, { name: '食肆', x: 64.4,  z: 87.4 },
    { name: '钟楼', x: 79,    z: 86   }, { name: '旧驿', x: 125.8, z: 79.4 },
    { name: '夏市', x: 146.5, z: 108.5 }
  ];

  function canRun() {
    if (LF.inRoom || LF.gym || LF.sitActive) return false;
    if (LF.act && !LF.act.ride) return false;
    return true;
  }

  function getOrigin(out) {
    if (LF.act && LF.act.ride && LF.rider) {
      out.set(LF.rider.x, LF.rider.y || LF.gy(LF.rider.x, LF.rider.z), LF.rider.z);
    } else if (LF.api && LF.api.cam) {
      const c = LF.api.cam;
      out.set(c.tx, LF.gy(c.tx, c.tz), c.tz);
    } else if (LF.camera) {
      out.copy(LF.camera.position);
    }
    return out;
  }

  // Goal priority: 1) unsat 赋点 this month -> 2) this month's act -> 3) nearest playing speaker/nature
  function resolveGoal(E, ox, oz) {
    const mIdx = Math.floor(((E.T % 12) + 12) % 12);
    const sat = LF.state && LF.state.sat;

    // 1. Current month's 赋点 if not yet sat
    if (LF.fudian && LF.fudian.SPOTS && (!sat || !sat[mIdx])) {
      const s = LF.fudian.SPOTS[mIdx];
      if (s) return { name: s.name, x: s.x, z: s.z };
    }

    // 2. Current month's act place (if not already standing right on it)
    const ap = ACT_PLACES[mIdx];
    if (ap) {
      const d2 = (ap.x - ox) * (ap.x - ox) + (ap.z - oz) * (ap.z - oz);
      if (d2 > 64) return ap;
    }

    // 3. Nearest playing album speaker or active nature-music zone
    let best = null, bestD2 = 1e9;
    const scan = (arr) => {
      if (!Array.isArray(arr)) return;
      for (let i = 0; i < arr.length; i++) {
        const it = arr[i];
        if (!it || !(it.playing || it.active)) continue;
        const d2 = (it.x - ox) * (it.x - ox) + (it.z - oz) * (it.z - oz);
        if (d2 < bestD2) { bestD2 = d2; best = { name: it.name || '乐声', x: it.x, z: it.z }; }
      }
    };
    if (LF.speakers) {
      if (typeof LF.speakers.activeList === 'function') scan(LF.speakers.activeList());
      else scan(LF.speakers.list || LF.speakers);
    }
    if (LF.natureZones) scan(LF.natureZones);
    if (best) return best;

    return ap || SPEAKER_FALLBACK[0];
  }

  // Subtle arrival HUD cue (faint 2-3 char name only when goal is close & in view)
  let cueEl = null, cueTxt = '', cueVis = false;
  function showCue(name) {
    if (!cueEl) {
      cueEl = document.createElement('div');
      cueEl.style.cssText = 'position:fixed;top:22%;left:50%;transform:translateX(-50%);pointer-events:none;z-index:40;color:rgba(246,243,234,0.78);font-size:15px;letter-spacing:0.25em;text-shadow:0 1px 5px rgba(0,0,0,0.7);opacity:0;transition:opacity 0.6s ease;font-family:inherit;';
      document.body.appendChild(cueEl);
    }
    if (name !== cueTxt) { cueEl.textContent = name; cueTxt = name; }
    if (!cueVis) { cueEl.style.opacity = '1'; cueVis = true; }
  }
  function hideCue() {
    if (cueEl && cueVis) { cueEl.style.opacity = '0'; cueVis = false; }
  }

  // WebAudio soft rising wind gust (existing AC + nz noise buffer through band-pass)
  let _fallbackNz = null;
  function playWindSfx() {
    const ac = typeof LF.AC === 'function' ? LF.AC() : LF.AC;   // (integration) LF.AC() hands back the page's sound context
    if (!ac || ac.state === 'suspended' || (LF.sndOn && !LF.sndOn())) return;
    let buf = LF.nz || window.nz || _fallbackNz;
    if (!buf) {
      buf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
      _fallbackNz = buf;
    }
    const now = ac.currentTime;
    const src = ac.createBufferSource();
    src.buffer = buf;
    src.loop = true;

    const bp = ac.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.setValueAtTime(2.4, now);
    bp.frequency.setValueAtTime(260, now);
    bp.frequency.exponentialRampToValueAtTime(700, now + 2.4);
    bp.frequency.exponentialRampToValueAtTime(300, now + GUST_DUR);

    const g = ac.createGain();
    const peak = (LF.recOn && LF.recOn()) ? 0.035 : 0.11;
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(peak, now + 0.9);
    g.gain.setValueAtTime(peak * 0.85, now + GUST_DUR - 2.4);
    g.gain.exponentialRampToValueAtTime(0.0001, now + GUST_DUR);

    src.connect(bp); bp.connect(g); g.connect(ac.destination);
    src.start(now);
    src.stop(now + GUST_DUR + 0.05);
  }

  // Pooled particles (zero per-frame allocations)
  const pool = [];
  for (let i = 0; i < POOL_N; i++) {
    pool.push({
      age: 0, life: 1, spd: 1, lat: 0, hOff: 1.5, phase: 0, kind: 0,
      ox: 0, oz: 0, dx: 1, dz: 0, px: 0, pz: 1
    });
  }

  const st = { active: false, t: 0, goal: null };
  const _orig = new V3(), _camDir = new V3(), _toGoal = new V3();

  function spawnParticle(p, ox, oz, dx, dz, stagger) {
    p.ox = ox + (Math.random() - 0.5) * 6.5;
    p.oz = oz + (Math.random() - 0.5) * 6.5;
    p.dx = dx; p.dz = dz;
    p.px = -dz; p.pz = dx; // perpendicular
    p.age = stagger ? -Math.random() * 2.8 : 0;
    p.life = 2.0 + Math.random() * 1.6;
    p.spd = 7.5 + Math.random() * 5.0;
    p.lat = (Math.random() - 0.5) * 2.2;
    p.hOff = 1.2 + Math.random() * 3.1;
    p.phase = Math.random() * 6.283;
    p.kind = Math.random();
  }

  function trigger(E) {
    if (!canRun()) return false;
    const env = E || LF.E;
    if (!env) return false;
    getOrigin(_orig);
    const goal = resolveGoal(env, _orig.x, _orig.z);
    if (!goal) return false;

    const vx = goal.x - _orig.x, vz = goal.z - _orig.z;
    const dist = Math.hypot(vx, vz) || 1;
    const dx = vx / dist, dz = vz / dist;

    st.active = true;
    st.t = 0;
    st.goal = goal;
    for (let i = 0; i < POOL_N; i++) spawnParticle(pool[i], _orig.x, _orig.z, dx, dz, true);
    playWindSfx();
    return true;
  }

  function tick(E, dt, time) {
    if (!st.active) { hideCue(); return; }
    if (!canRun()) { st.active = false; hideCue(); return; }

    st.t += Math.min(dt, 0.1);
    if (st.t >= GUST_DUR) { st.active = false; hideCue(); return; }

    const G = LF.G || window.G, Sm = LF.Sm || window.Sm;
    const mIdx = Math.floor(((E.T % 12) + 12) % 12);
    const envFade = Math.min(1, st.t / 0.6) * Math.min(1, (GUST_DUR - st.t) / 1.8);
    const sc = (LF.act && LF.act.ride) ? 1 : Math.max(1, Math.min(4, ((LF.api && LF.api.cam && LF.api.cam.dist) || 20) / 16));   // (integration) seen from the overview, the motes grow with the distance

    getOrigin(_orig);
    const vx = st.goal.x - _orig.x, vz = st.goal.z - _orig.z;
    const dist = Math.hypot(vx, vz) || 1;
    const dx = vx / dist, dz = vz / dist;

    // Arrival HUD cue: within 28 units and inside forward view cone
    if (dist < 28 && LF.camera) {
      LF.camera.getWorldDirection(_camDir);
      _toGoal.set(vx, 0, vz).normalize();
      if (_camDir.x * _toGoal.x + _camDir.z * _toGoal.z > 0.65) showCue(st.goal.name);
      else hideCue();
    } else {
      hideCue();
    }

    // Advance & render seasonal particles
    for (let i = 0; i < POOL_N; i++) {
      const p = pool[i];
      p.age += dt;
      if (p.age < 0) continue;
      if (p.age >= p.life) {
        if (st.t < GUST_DUR - 1.6) spawnParticle(p, _orig.x, _orig.z, dx, dz, false);
        continue;
      }
      const u = p.age / p.life;
      const travel = p.age * p.spd;
      const sway = Math.sin(p.phase + p.age * 2.6) * (0.9 + u * 1.4);
      const x = p.ox + p.dx * travel + p.px * (p.lat + sway);
      const z = p.oz + p.dz * travel + p.pz * (p.lat + sway);
      const y = LF.gy(x, z) + p.hOff + Math.sin(p.phase + p.age * 1.9) * 0.55;
      const a = Math.sin(u * Math.PI) * envFade;

      if (mIdx < 3) { // Spring: pale petals & seed fluff
        const pink = p.kind > 0.45;
        if (G && G.pt) G.pt(x, y, z, 0.34 * sc, pink ? 1.0 : 0.96, pink ? 0.86 : 0.95, pink ? 0.90 : 0.92, a * 0.78);
      } else if (mIdx < 6) { // Summer: grass seed by day, fireflies after dark
        if (E.night > 0.35 && p.kind > 0.65) {
          const blink = 0.5 + 0.5 * Math.sin(time * 6.0 + p.phase);
          if (G && G.pt) G.pt(x, y, z, 0.44 * sc, 0.86, 1.0, 0.42, a * blink * 0.95);
        } else if (Sm && Sm.pt) {
          G.pt(x, y, z, 0.3 * sc, 0.95, 0.9, 0.7, a * 0.62);
        }
      } else if (mIdx < 9) { // Autumn: russet, amber, gold leaves
        const r = 0.95, g = p.kind < 0.33 ? 0.38 : p.kind < 0.66 ? 0.62 : 0.78, b = 0.22;
        if (G && G.pt) G.pt(x, y, z, 0.42 * sc, r, g, b, a * 0.82);
      } else { // Winter: crisp snow motes
        if (G && G.pt) G.pt(x, y, z, 0.36 * sc, 0.92, 0.96, 1.0, a * 0.82);
      }
    }
  }

  window.addEventListener('keydown', (ev) => {
    if (ev.key === 'w' || ev.key === 'W') trigger();
  });

  // (integration) points are kept only between beginLayers and endLayers, so the gust is stepped and drawn in the outdoor pass
  let lastT = null;
  LF.outdoorDraw = LF.outdoorDraw || [];
  LF.outdoorDraw.push(function (E, time) { const dt = lastT === null ? 0.016 : Math.max(0, Math.min(0.1, time - lastT)); lastT = time; tick(E, dt, time); });
  LF.windGuide = { trigger, active: () => st.active, progress: () => (st.active ? st.t / GUST_DUR : 0) };
})();
