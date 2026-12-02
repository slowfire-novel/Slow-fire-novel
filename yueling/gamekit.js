'use strict';
/* gamekit.js (Gemini Neon, 2 Dec 2026): what every game shares. Screen-space markers for a 3D target, hit and miss feedback,
   first-try easing, and the result card (score, best, the 赋 line, 再来一次 / 回到月令). The author's choices: a result card at the end
   of every game, the best kept in this browser only; a 看一遍 never counts and never shows the card. */
(function () {
  const LF = window.LF, THREE = window.THREE;
  const $ = id => document.getElementById(id);
  const STORE_KEY = 'lf.gk.v1';

  // ---------- persistent state (loaded once, written only on result)
  let store = {};
  try { store = JSON.parse(localStorage.getItem(STORE_KEY) || '{}') || {}; } catch (e) { store = {}; }
  function save() { try { localStorage.setItem(STORE_KEY, JSON.stringify(store)); } catch (e) {} }
  function rec(key) { return store[key] || (store[key] = { p: 0, ok: 0, best: null }); }

  function isWatch() {
    const w = LF.watch, el = $('watch');
    return !!(LF.act && LF.act._watch) || !!(w && (w.on || w.playing)) || !!(el && el.classList.contains('on'));
  }
  function actKey(A) { return A ? (A.kind || ('m' + A.m)) : ''; }

  // ---------- pooled screen-space markers (max 8 per frame, no allocations)
  const MAX_M = 8, pool = [];
  for (let i = 0; i < MAX_M; i++) pool.push({ x: 0, y: 0, z: 0, label: '', col: '#f4efe4' });
  let mCount = 0;
  const vProj = new THREE.Vector3(), vCam = new THREE.Vector3();

  // ---------- flash state
  let flAlpha = 0, flCol = '#f4efe4';
  const flEl = $('gk-flash'), cv = $('gk-cv'), ctx = cv ? cv.getContext('2d') : null;
  let cvW = 0, cvH = 0, cvDpr = 1;
  function syncCv() {
    if (!cv) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.round(innerWidth * dpr), h = Math.round(innerHeight * dpr);
    if (w !== cvW || h !== cvH || dpr !== cvDpr) { cvW = w; cvH = h; cvDpr = dpr; cv.width = w; cv.height = h; }
  }

  // ---------- result card wiring
  let resM = 0, resKind = undefined;
  const resEl = $('gk-res'), scEl = $('gk-sc'), bestEl = $('gk-best'), lineEl = $('gk-line');
  function hideRes() { if (resEl) resEl.hidden = true; }
  if ($('gk-again')) $('gk-again').onclick = () => { hideRes(); if (LF.act && LF.api && LF.api.endAct) LF.api.endAct(); LF.startAct(resM, resKind); };   // (integration) end this one first
  if ($('gk-back')) $('gk-back').onclick = () => { hideRes(); if (LF.api && LF.api.endAct) LF.api.endAct(); };

  // ---------- public API
  const GK = LF.gameKit = {
    begin(A) {
      mCount = 0; flAlpha = 0;
      if (flEl) flEl.style.opacity = '0';
      hideRes();
      if (A) { A.gkOk = false; A.gkDone = false; }
    },
    clear() {
      mCount = 0; flAlpha = 0;
      if (flEl) flEl.style.opacity = '0';
      if (ctx && cvW) ctx.clearRect(0, 0, cvW, cvH);
      hideRes();
    },
    // queue a 3D target marker for this frame (cleared after it is drawn)
    marker(x, y, z, label, col) {
      if (mCount >= MAX_M) return;
      const m = pool[mCount++];
      m.x = x; m.y = y; m.z = z; m.label = label || ''; m.col = col || '#f4efe4';
    },
    // a hit: flash, a knock of the eye, a sound, a buzz
    hit(strength, sfxName) {
      const s = strength === undefined ? 1 : strength;
      flCol = s >= 1.2 ? 'rgba(255,226,148,.42)' : 'rgba(244,239,228,.28)';
      flAlpha = Math.min(1, 0.55 + 0.35 * s);
      if (LF.act) LF.act.shk = Math.max(LF.act.shk || 0, 0.042 * s);
      if (LF.sfx) LF.sfx(sfxName || 'ting', Math.min(1.2, 0.7 + 0.3 * s));
      if (navigator.vibrate) try { navigator.vibrate(s >= 1.2 ? [12, 24, 14] : 14); } catch (e) {}
    },
    // a miss: muted
    miss(sfxName) {
      flCol = 'rgba(29,26,22,.32)'; flAlpha = 0.65;
      if (LF.act) LF.act.shk = Math.max(LF.act.shk || 0, 0.022);
      if (LF.sfx) LF.sfx(sfxName || 'thud', 0.65);
      if (navigator.vibrate) try { navigator.vibrate(8); } catch (e) {}
    },
    // 1.25 on the first two plays of a game until its first success, then 1.0
    ease(gameKey) {
      const k = gameKey || actKey(LF.act);
      if (!k) return 1.0;
      const r = rec(k);
      return (!r.ok && r.p < 2) ? 1.25 : 1.0;
    },
    // one call reports the result and whether it was a success; keeps the best and shows the card for the last 2.5 s
    result(opts) {
      const A = LF.act; if (!A || A.gkDone) return;
      A.gkDone = true;
      const o = opts || {}, k = o.key || actKey(A), watch = isWatch();
      const hasScore = typeof o.score === 'number' && !isNaN(o.score);
      const ok = o.ok !== undefined ? !!o.ok : (!hasScore || o.score > 0);
      A.gkOk = ok;
      if (o.line) A.hud = o.line;
      if (watch) return;   // a 看一遍 never writes the record and never shows the card
      const r = rec(k);
      r.p += 1; if (ok) r.ok += 1;
      let isNew = false;
      if (hasScore) { const low = o.better === 'low'; if (r.best === null || (low ? o.score < r.best : o.score > r.best)) { r.best = o.score; isNew = true; } }
      save();
      resM = A.m; resKind = A.kind;
      const fmt = v => (Number.isInteger(v) ? String(v) : v.toFixed(1)) + (o.unit ? ' ' + o.unit : '');
      if (scEl) scEl.textContent = hasScore ? fmt(o.score) : '';
      if (bestEl) {
        bestEl.textContent = hasScore && r.best !== null ? '最佳 ' + fmt(r.best) : '';
        if (isNew && hasScore && r.p > 1) { const b = document.createElement('span'); b.className = 'gk-new'; b.textContent = '新'; bestEl.appendChild(b); }
      }
      if (lineEl) lineEl.textContent = o.line || '';
      if (resEl) resEl.hidden = false;
      A.dur = Math.max(A.dur || 0, A.t + 2.5);   // (integration) a game that never called end() has no A.dur yet
    },
    // per frame, after the camera and LF.fpSnap are set
    render(dt) {
      if (flAlpha > 0.01 && flEl) {
        flEl.style.background = flCol; flEl.style.opacity = flAlpha.toFixed(3);
        flAlpha *= Math.exp(-dt * 11);
        if (flAlpha <= 0.01) { flAlpha = 0; flEl.style.opacity = '0'; }
      }
      if (!ctx) return;
      if (!LF.act || mCount === 0) { if (cvW) ctx.clearRect(0, 0, cvW, cvH); mCount = 0; return; }
      syncCv();
      ctx.clearRect(0, 0, cvW, cvH);
      const cam = LF.fpSnap || LF.camera;
      const pad = 22 * cvDpr, topPad = 76 * cvDpr, W = cvW, H = cvH;
      for (let i = 0; i < mCount; i++) {
        const m = pool[i];
        vCam.set(m.x, m.y, m.z).applyMatrix4(cam.matrixWorldInverse);
        const behind = vCam.z > 0;
        vProj.set(m.x, m.y, m.z).project(cam);
        const nx = behind ? -vProj.x : vProj.x, ny = behind ? -vProj.y : vProj.y;
        const onScr = !behind && Math.abs(nx) <= 0.94 && Math.abs(ny) <= 0.92;
        if (onScr) {
          const sx = (nx * 0.5 + 0.5) * W, sy = (0.5 - ny * 0.5) * H, r = 8 * cvDpr;
          ctx.save();
          ctx.strokeStyle = 'rgba(20,18,16,.75)'; ctx.lineWidth = 3.5 * cvDpr; ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.stroke();
          ctx.strokeStyle = m.col; ctx.lineWidth = 2 * cvDpr; ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.stroke();
          if (m.label) {
            ctx.font = '600 ' + Math.round(12 * cvDpr) + 'px "Noto Serif SC",serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
            const tw = ctx.measureText(m.label).width + 10 * cvDpr, th = 18 * cvDpr;
            const bx = Math.max(pad, Math.min(W - pad, sx)), by = Math.max(topPad + th, sy - r - 5 * cvDpr);
            ctx.fillStyle = 'rgba(24,21,18,.78)'; ctx.fillRect(bx - tw * 0.5, by - th, tw, th);
            ctx.fillStyle = m.col; ctx.fillText(m.label, bx, by - 3 * cvDpr);
          }
          ctx.restore();
        } else {   // off screen: a chevron at the edge, pointing the way
          const ang = Math.atan2(-ny, nx), cx = W * 0.5, cy = H * 0.5, dx = Math.cos(ang), dy = Math.sin(ang);
          const tx = dx ? ((dx > 0 ? W - pad : pad) - cx) / dx : 1e9, ty = dy ? ((dy > 0 ? H - pad : topPad) - cy) / dy : 1e9;
          const t = Math.min(Math.abs(tx), Math.abs(ty)), ex = cx + dx * t, ey = cy + dy * t, s = 9 * cvDpr;
          ctx.save(); ctx.translate(ex, ey); ctx.rotate(ang);
          ctx.fillStyle = m.col; ctx.strokeStyle = 'rgba(20,18,16,.8)'; ctx.lineWidth = 2 * cvDpr;
          ctx.beginPath(); ctx.moveTo(s, 0); ctx.lineTo(-s * 0.7, -s * 0.65); ctx.lineTo(-s * 0.35, 0); ctx.lineTo(-s * 0.7, s * 0.65); ctx.closePath();
          ctx.stroke(); ctx.fill(); ctx.restore();
        }
      }
      mCount = 0;
    }
  };
  LF.onFrame = LF.onFrame || [];
  LF.onFrame.push(function (E, dt) { GK.render(dt); });
})();
