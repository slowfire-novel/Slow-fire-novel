// watch.js — 看一遍: instead of a tutorial, watch the game being played by a ghost fingertip; any real touch takes over.
// Designed and written by Gemini Neon (round 8, chat 0a153c1c4538dbc6); the per-game scripts are in watch_scripts.js.
// watch.js — Part 1: namespace, script key helper, paper chip (#watch) & overlay canvas (#watch-cv)
(function () {
  const PID = 9001; // synthetic PointerEvent id (distinct from all real browser pointerIds)
  const W = LF.watch = {
    PID,
    scripts: (LF.watch && LF.watch.scripts) || {}, // register scripts as LF.watch.scripts['0'] or ['11:ski']
    on: false,       // true while a demo is actively driving input
    chip: null,      // <button id="watch">
    cv: null,        // <canvas id="watch-cv">
    ctx: null,       // 2D context for ghost fingertip
    dpr: 1,
    w: 0,
    h: 0,
    _mode: 'hide',   // 'hide' | 'offer' | 'play' | 'again'
    _lastAct: null,  // tracks LF.act identity to reset chip on game switch
    _lastHint: ''    // tracks #act label so chip repositions when hint width changes
  };

  // Identify eligible month games; returns null for ride, gym, rooms, or overview
  W.keyOf = function (A) {
    if (!A || A.ride || A.gym || A.room || A.m === undefined || A.m === null) return null;
    return A.kind ? (A.m + ':' + A.kind) : String(A.m);
  };

  W.hasScript = function (A) {
    const k = W.keyOf(A);
    return !!(k && W.scripts[k]);
  };

  // Position #watch right beside #act (wrapping underneath on narrow phones if needed)
  W.placeChip = function () {
    const chip = W.chip;
    if (!chip || W._mode === 'hide') return;
    const actBtn = document.getElementById('act');
    if (!actBtn) return;
    const r = actBtn.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return;
    const cw = chip.offsetWidth || 68, ch = chip.offsetHeight || 28;
    const gap = 8, margin = 10;
    let left = r.right + gap, top = r.top + (r.height - ch) * .5;
    if (left + cw > window.innerWidth - margin) {
      left = Math.max(margin, r.left);
      top = r.bottom + 6;
    }
    chip.style.left = Math.round(left) + 'px';
    chip.style.top = Math.round(Math.max(margin, top)) + 'px';
    // (2 Dec) when the chip wraps under the act pill, the game's line moves down below it instead of under the chip
    const hud = document.getElementById('hud');
    if (hud && document.body.classList.contains('fp')) { const below = Math.round(Math.max(r.bottom, Math.max(margin, top) + ch) + 8); hud.style.top = below > r.bottom + 30 ? below + 'px' : ''; }
  };

  // Update chip label, style and visibility ('hide' | 'offer' | 'play' | 'again')
  W.setChip = function (mode) {
    if (!W.chip) return;
    W._mode = mode;
    const c = W.chip;
    if (mode === 'hide') {
      c.classList.remove('show', 'on');
      return;
    }
    c.textContent = mode === 'play' ? '演示中 · 轻触接手' : (mode === 'again' ? '再看一遍' : '看一遍');
    c.classList.add('show');
    c.classList.toggle('on', mode === 'play');
    W.placeChip();
  };

  // Keep overlay canvas crisp on HiDPI phones without per-frame allocations
  W.resize = function () {
    if (!W.cv) return;
    W.dpr = Math.min(window.devicePixelRatio || 1, 2);
    W.w = window.innerWidth;
    W.h = window.innerHeight;
    W.cv.width = Math.max(1, Math.round(W.w * W.dpr));
    W.cv.height = Math.max(1, Math.round(W.h * W.dpr));
    if (W.ctx) W.ctx.setTransform(W.dpr, 0, 0, W.dpr, 0, 0);
    W.placeChip();
  };

  // Create DOM nodes once and bind chip tap + resize
  W.init = function () {
    if (W.cv) return W;
    let cv = document.getElementById('watch-cv');
    if (!cv) {
      cv = document.createElement('canvas');
      cv.id = 'watch-cv';
      document.body.appendChild(cv);
    }
    let chip = document.getElementById('watch');
    if (!chip) {
      chip = document.createElement('button');
      chip.id = 'watch';
      chip.type = 'button';
      document.body.appendChild(chip);
    }
    W.cv = cv;
    W.ctx = cv.getContext('2d');
    W.chip = chip;

    // Prevent chip press from leaking to canvas gesture listeners
    chip.addEventListener('pointerdown', function (e) {
      e.stopPropagation();
    });
    chip.addEventListener('click', function (e) {
      e.stopPropagation();
      if (W.on) {
        if (W.stop) W.stop('takeover'); // tapping chip while watching hands control back
      } else if (W.start) {
        W.start();
      }
    });

    window.addEventListener('resize', W.resize);
    W.resize();
    return W;
  };
})();

// watch.js — Part 2: zero-allocation 2D ghost fingertip renderer (LF.watch.fx)
(function () {
  const W = LF.watch;
  const TR_MAX = 28, TR_LIFE = .36; // drag trail ring buffer (slots, seconds)
  const RP_MAX = 4,  RP_LIFE = .32; // tap ripple pool (slots, seconds)

  // Flat typed pools: trail [x, y, age], ripples [x, y, age]
  const trX = new Float32Array(TR_MAX), trY = new Float32Array(TR_MAX), trA = new Float32Array(TR_MAX);
  const rpX = new Float32Array(RP_MAX), rpY = new Float32Array(RP_MAX), rpA = new Float32Array(RP_MAX);
  let trHead = 0, trCnt = 0, trLastX = 0, trLastY = 0;

  const fx = W.fx = {
    x: 0, y: 0,
    down: 0,        // 1 while synthetic finger is touching glass
    kind: 0,        // 0 none, 1 tap, 2 drag, 3 hold
    alpha: 0,       // overall fingertip visibility 0..1
    holdP: 0,       // 0..1 tightening progress (-1 for indefinite predicate hold)
    holdT: 0,       // elapsed seconds while holding
    _vis: false     // mirrors #watch-cv display state to avoid redundant DOM writes
  };

  function pushTrail(x, y) {
    trX[trHead] = x; trY[trHead] = y; trA[trHead] = 0;
    trHead = (trHead + 1) % TR_MAX;
    if (trCnt < TR_MAX) trCnt++;
    trLastX = x; trLastY = y;
  }

  function spawnRipple(x, y) {
    let slot = 0, oldest = -1;
    for (let i = 0; i < RP_MAX; i++) {
      if (rpA[i] <= 0) { slot = i; break; }
      if (rpA[i] > oldest) { oldest = rpA[i]; slot = i; }
    }
    rpX[slot] = x; rpY[slot] = y; rpA[slot] = .001;
  }

  // Plant fingertip on glass; kind is 'tap' | 'drag' | 'hold'
  fx.press = function (x, y, kind, indefHold) {
    fx.x = x; fx.y = y; fx.down = 1;
    fx.kind = kind === 'drag' ? 2 : (kind === 'hold' ? 3 : 1);
    fx.alpha = Math.max(fx.alpha, .35);
    fx.holdP = indefHold ? -1 : 0;
    fx.holdT = 0;
    if (fx.kind === 1) spawnRipple(x, y);
    if (fx.kind === 2) { trCnt = 0; trHead = 0; pushTrail(x, y); }
  };

  // Glide fingertip; appends to ink-wash trail while dragging
  fx.move = function (x, y) {
    fx.x = x; fx.y = y;
    if (fx.down && fx.kind === 2) {
      const dx = x - trLastX, dy = y - trLastY;
      if (dx * dx + dy * dy >= 20) pushTrail(x, y); // ~4.5 px spacing
    }
  };

  // Update tightening ring progress (0..1, or -1 for breathing predicate hold)
  fx.hold = function (p) {
    fx.holdP = p;
  };

  // Lift fingertip cleanly at end of step
  fx.release = function (withRipple) {
    if (fx.down && fx.kind === 2) {
      const dx = fx.x - trLastX, dy = fx.y - trLastY;
      if (dx * dx + dy * dy >= 4) pushTrail(fx.x, fx.y);
    }
    if (withRipple) spawnRipple(fx.x, fx.y);
    fx.down = 0;
  };

  // Gentle fade-out when player takes over mid-gesture
  fx.fadeOut = function () {
    fx.down = 0;
    fx.kind = 0;
  };

  // Immediate hard clear on game exit or month switch
  fx.clear = function () {
    fx.down = 0; fx.kind = 0; fx.alpha = 0; fx.holdP = 0; fx.holdT = 0;
    trCnt = 0; trHead = 0;
    for (let i = 0; i < RP_MAX; i++) rpA[i] = 0;
    if (W.ctx && fx._vis) W.ctx.clearRect(0, 0, W.w, W.h);
    if (W.cv && fx._vis) { W.cv.style.display = 'none'; fx._vis = false; }
  };

  // Advance timers & draw overlay (safe no-op in headless mode without 2D ctx)
  fx.draw = function (dt) {
    dt = dt > .1 ? .1 : (dt < 0 ? 0 : dt);
    if (fx.down) {
      fx.alpha = Math.min(1, fx.alpha + dt / .06);
      if (fx.kind === 3) fx.holdT += dt;
    } else if (fx.alpha > 0) {
      fx.alpha = Math.max(0, fx.alpha - dt / .18);
    }

    // Age drag trail points and drop expired oldest entries
    for (let k = 0; k < trCnt; k++) {
      const idx = (trHead - trCnt + k + TR_MAX) % TR_MAX;
      trA[idx] += dt;
    }
    while (trCnt > 0) {
      const oldest = (trHead - trCnt + TR_MAX) % TR_MAX;
      if (trA[oldest] >= TR_LIFE) trCnt--; else break;
    }

    // Age tap ripples
    let anyRp = 0;
    for (let i = 0; i < RP_MAX; i++) {
      if (rpA[i] > 0) {
        rpA[i] += dt;
        if (rpA[i] >= RP_LIFE) rpA[i] = 0; else anyRp = 1;
      }
    }

    const ctx = W.ctx;
    if (!ctx || !W.cv) return;
    const alive = fx.alpha > .005 || trCnt > 1 || anyRp;
    if (!alive) {
      if (fx._vis) { ctx.clearRect(0, 0, W.w, W.h); W.cv.style.display = 'none'; fx._vis = false; }
      return;
    }
    if (!fx._vis) { W.cv.style.display = 'block'; fx._vis = true; }

    ctx.clearRect(0, 0, W.w, W.h);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // 1. Tapered drag trail (pale paper under-wash + soft ink core)
    if (trCnt > 1) {
      for (let k = 1; k < trCnt; k++) {
        const i0 = (trHead - trCnt + k - 1 + TR_MAX) % TR_MAX;
        const i1 = (trHead - trCnt + k + TR_MAX) % TR_MAX;
        const life = 1 - trA[i1] / TR_LIFE;
        if (life <= 0) continue;
        const t = k / (trCnt - 1), w = 2.2 + 8.8 * t * life, a = life * life * (.42 * t + .14);
        ctx.beginPath();
        ctx.moveTo(trX[i0], trY[i0]);
        ctx.lineTo(trX[i1], trY[i1]);
        ctx.lineWidth = w + 2.2;
        ctx.strokeStyle = 'rgba(246,241,230,' + (a * .75).toFixed(3) + ')';
        ctx.stroke();
        ctx.lineWidth = Math.max(1.2, w * .48);
        ctx.strokeStyle = 'rgba(42,36,28,' + (a * .58).toFixed(3) + ')';
        ctx.stroke();
      }
    }

    // 2. Tap ripples (expanding paper wash + fine ink ring)
    for (let i = 0; i < RP_MAX; i++) {
      if (rpA[i] <= 0) continue;
      const u = rpA[i] / RP_LIFE, e = 1 - (1 - u) * (1 - u), fade = (1 - u) * (1 - u);
      const r = 14 + 22 * e;
      ctx.beginPath();
      ctx.arc(rpX[i], rpY[i], r, 0, 6.2832);
      ctx.lineWidth = 3.2 * (1 - u * .5);
      ctx.strokeStyle = 'rgba(246,241,230,' + (fade * .55).toFixed(3) + ')';
      ctx.stroke();
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = 'rgba(42,36,28,' + (fade * .62).toFixed(3) + ')';
      ctx.stroke();
    }

    // 3. Fingertip mark & tightening hold ring
    if (fx.alpha > .005) {
      const a = fx.alpha, x = fx.x, y = fx.y;
      if (fx.kind === 3 && fx.down) {
        let hp = fx.holdP;
        if (hp < 0) { // breathing inward cycle for predicate-driven holds
          const cyc = (fx.holdT % 1.1) / 1.1;
          hp = cyc * cyc;
        }
        const hr = 38 - 22.5 * (hp < 0 ? 0 : (hp > 1 ? 1 : hp));
        const ha = a * (.34 + .46 * hp);
        ctx.beginPath();
        ctx.arc(x, y, hr, 0, 6.2832);
        ctx.lineWidth = 3.4;
        ctx.strokeStyle = 'rgba(246,241,230,' + (ha * .62).toFixed(3) + ')';
        ctx.stroke();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = 'rgba(42,36,28,' + (ha * .78).toFixed(3) + ')';
        ctx.stroke();
      }

      const r = fx.down ? 13.5 : 13.5 + (1 - a) * 3.5;
      // Soft contact shadow
      ctx.beginPath();
      ctx.arc(x, y + 1, r + 2.5, 0, 6.2832);
      ctx.fillStyle = 'rgba(42,36,28,' + (a * .14).toFixed(3) + ')';
      ctx.fill();
      // Pale translucent paper pad
      ctx.beginPath();
      ctx.arc(x, y, r, 0, 6.2832);
      ctx.fillStyle = 'rgba(246,241,230,' + (a * .58).toFixed(3) + ')';
      ctx.fill();
      // Crisp ink rim
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = 'rgba(42,36,28,' + (a * .64).toFixed(3) + ')';
      ctx.stroke();
      // Exact touch pinpoint
      ctx.beginPath();
      ctx.arc(x, y, 2.3, 0, 6.2832);
      ctx.fillStyle = 'rgba(42,36,28,' + (a * .48).toFixed(3) + ')';
      ctx.fill();
    }
  };
})();

// watch.js — Part 3: synthetic PointerEvent driver & frame-driven script runner
(function () {
  const W = LF.watch, PID = W.PID;
  const MAX_DEPTH = 4, MAX_WP = 16;

  // Fixed loop stack (zero per-frame allocations)
  const stSteps = new Array(MAX_DEPTH), stIdx = new Int32Array(MAX_DEPTH), stLim = new Int32Array(MAX_DEPTH);
  const stCond = new Array(MAX_DEPTH);
  // Scratch drag waypoints in client pixels
  const wpX = new Float32Array(MAX_WP), wpY = new Float32Array(MAX_WP);

  let depth = -1;       // active stack depth (-1 = idle)
  let cur = null;       // current step object
  let ph = 0;           // step sub-phase (0 = init)
  let t = 0;            // elapsed time in current sub-phase
  let waitT = 0;        // total elapsed time in current step (for timeout)
  let down = false;     // true while synthetic pointer is down
  let curEl = null;     // DOM element receiving current synthetic pointer
  let curX = 0, curY = 0;
  let wpN = 0;

  function getCanvas() {
    return W.targetCv || LF.cv || document.querySelector('canvas:not(#watch-cv)');
  }

  function getTarget(usePad) {
    const A = LF.act;
    if (usePad && A && A.pad && A.pad.getBoundingClientRect) return A.pad;
    return getCanvas();
  }

  function toClient(el, pt) {
    const r = el && el.getBoundingClientRect ? el.getBoundingClientRect() : { left: 0, top: 0, width: W.w || 390, height: W.h || 760 };
    return [r.left + pt[0] * r.width, r.top + pt[1] * r.height];
  }

  function emit(type, el, x, y) {
    if (!el) return;
    curX = x; curY = y;
    const ev = new PointerEvent(type, {
      pointerId: PID,
      pointerType: 'touch',
      isPrimary: true,
      bubbles: true,
      cancelable: true,
      clientX: x,
      clientY: y,
      buttons: type === 'pointerup' ? 0 : 1,
      pressure: type === 'pointerup' ? 0 : .5
    });
    el.dispatchEvent(ev);
  }

  function zeroGesture() {
    const g = LF.g;
    if (!g) return;
    g.down = 0; g.moved = 0; g.t = 0; g.dx = 0; g.dy = 0;
    if (g.path) g.path.length = 0;
  }

  function ease(u, mode) {
    u = u < 0 ? 0 : (u > 1 ? 1 : u);
    if (mode === 'linear') return u;
    if (mode === 'out') return 1 - (1 - u) * (1 - u);
    return u * u * (3 - 2 * u); // default 'inOut'
  }

  function pushSeq(steps, cond, lim) {
    if (depth + 1 >= MAX_DEPTH || !steps || !steps.length) return false;
    depth++;
    stSteps[depth] = steps;
    stIdx[depth] = 0;
    stCond[depth] = cond || null;
    stLim[depth] = lim || 1;
    return true;
  }

  // Advance stack to the next runnable step; returns false when script finishes
  function nextStep(A) {
    cur = null; ph = 0; t = 0; waitT = 0;
    while (depth >= 0) {
      const steps = stSteps[depth], i = stIdx[depth];
      if (i < steps.length) {
        stIdx[depth] = i + 1;
        const s = steps[i];
        if (!s) continue;
        if (s.loop) {
          if (!s.while || s.while(A)) pushSeq(s.loop, s.while || null, s.max || 99);
          continue;
        }
        if (s.repeat && s.steps) {
          pushSeq(s.steps, null, s.repeat);
          continue;
        }
        if (s.call) { s.call(A); continue; }
        cur = s;
        return true;
      }
      // End of current sequence: repeat if loop condition / counter allows
      stLim[depth]--;
      const cond = stCond[depth];
      if (stLim[depth] > 0 && (!cond || cond(A))) {
        stIdx[depth] = 0;
      } else {
        stSteps[depth] = null; stCond[depth] = null;
        depth--;
      }
    }
    return false;
  }

  function evalCond(s, A) {
    if (s.until) return !!s.until(A);
    if (s.beat !== undefined) return A && A.s === s.beat;
    if (s.st !== undefined) return A && A.st === s.st;
    return true;
  }

  // Start watching the active month game (or an explicit script array for headless tests)
  W.start = function (customScript) {
    const A = LF.act;
    if (!A) return false;
    const raw = customScript || W.scripts[W.keyOf(A)];
    const steps = typeof raw === 'function' ? raw(A) : raw;
    if (!steps || !steps.length) return false;
    W.stop('abort');
    W.on = true;
    A._watch = true;   // (Wave 3) a game the demo played never writes the record, even when its result comes after the script has finished
    depth = -1;
    pushSeq(steps, null, 1);
    W.setChip('play');
    return true;
  };

  // Stop demo: 'takeover' (player touched), 'done' (script finished), or 'abort' (game closed)
  W.stop = function (reason) {
    const wasOn = W.on;
    W.on = false;
    depth = -1; cur = null; ph = 0; t = 0; waitT = 0;
    if (down) {
      if (reason === 'done') emit('pointerup', curEl, curX, curY);
      else zeroGesture(); // never inject phantom tap/rel on player take-over or abort
      down = false; curEl = null;
    }
    if (reason === 'abort') {
      W.fx.clear();
      W.setChip('hide');
    } else if (wasOn) {
      W.fx.fadeOut();
      W.setChip(reason === 'done' && W.hasScript(LF.act) ? 'again' : 'hide');
    }
  };

  // Keep #watch chip synced with LF.act lifecycle and #act hint text
  W.sync = function (A) {
    if (A !== W._lastAct) {
      if (W.on) W.stop('abort');
      else W.fx.clear();
      W._lastAct = A;
      W._lastHint = '';
      W.setChip(W.hasScript(A) ? 'offer' : 'hide');
    }
    if (A && W._mode !== 'hide') {
      const h = A.hint || '';
      if (h !== W._lastHint) { W._lastHint = h; W.placeChip(); }
    }
  };

  // Call once per frame right before the game reads LF.g
  W.tick = function (dt) {
    const A = LF.act;
    W.sync(A);
    if (!W.on || !A) { W.fx.draw(dt); return; }

    dt = dt > .1 ? .1 : (dt < 0 ? 0 : dt);
    if (!cur && !nextStep(A)) { W.stop('done'); W.fx.draw(dt); return; }

    const s = cur;
    t += dt; waitT += dt;

    // 1. { wait: sec }
    if (s.wait !== undefined) {
      if (t >= s.wait) nextStep(A);
    }
    // 2. { until: fn } / { beat: n } / { st: str }
    else if ((s.until !== undefined || s.beat !== undefined || s.st !== undefined) && s.hold === undefined) {   // (Wave 3) a hold with until is a hold (branch 4), not a pure wait
      if (ph === 0) {
        if (evalCond(s, A) || (s.timeout && waitT >= s.timeout)) {
          if (s.after > 0) { ph = 1; t = 0; } else nextStep(A);
        }
      } else if (t >= s.after) {
        nextStep(A);
      }
    }
    // 3. { tap: [x, y] } or { tap: fn, pad: true }
    else if (s.tap !== undefined) {
      if (ph === 0) {
        const pt = typeof s.tap === 'function' ? s.tap(A) : s.tap;
        curEl = getTarget(!!s.pad);
        const p = toClient(curEl, pt);
        down = true; ph = 1; t = 0;
        emit('pointerdown', curEl, p[0], p[1]);
        W.fx.press(p[0], p[1], 'tap', false);
      } else if (t >= (s.dur || .08)) {
        emit('pointerup', curEl, curX, curY);
        down = false; curEl = null;
        W.fx.release(false);
        nextStep(A);
      }
    }
    // 4. { hold: [x, y], dur: 2.5 } or { hold: [x, y], until: fn, max: 4 }
    else if (s.hold !== undefined) {
      if (ph === 0) {
        const pt = typeof s.hold === 'function' ? s.hold(A) : s.hold;
        curEl = getTarget(!!s.pad);
        const p = toClient(curEl, pt);
        down = true; ph = 1; t = 0;
        emit('pointerdown', curEl, p[0], p[1]);
        W.fx.press(p[0], p[1], 'hold', !s.dur);
      } else {
        if (s.dur) W.fx.hold(t / s.dur);
        const done = (s.until && s.until(A)) || (s.dur && t >= s.dur) || (s.max && t >= s.max);
        if (done) {
          emit('pointerup', curEl, curX, curY);
          down = false; curEl = null;
          W.fx.release(true);
          nextStep(A);
        }
      }
    }
    // 5. { drag: [[x0,y0], [x1,y1], ...], dur: .4 }
    else if (s.drag !== undefined) {
      if (ph === 0) {
        const pts = typeof s.drag === 'function' ? s.drag(A) : s.drag;
        curEl = getTarget(!!s.pad);
        wpN = Math.min(MAX_WP, pts.length);
        for (let i = 0; i < wpN; i++) {
          const p = toClient(curEl, pts[i]);
          wpX[i] = p[0]; wpY[i] = p[1];
        }
        down = true; ph = s.hold > 0 ? 1 : 2; t = 0;
        emit('pointerdown', curEl, wpX[0], wpY[0]);
        W.fx.press(wpX[0], wpY[0], 'drag', false);
      } else if (ph === 1) {
        if (t >= s.hold) { ph = 2; t = 0; }
      } else if (ph === 2) {
        const dur = Math.max(.02, s.dur || .35);
        const u = ease(t / dur, s.ease);
        const seg = u * (wpN - 1), idx = Math.min(wpN - 2, seg | 0), f = seg - idx;
        const x = wpX[idx] + (wpX[idx + 1] - wpX[idx]) * f;
        const y = wpY[idx] + (wpY[idx + 1] - wpY[idx]) * f;
        emit('pointermove', curEl, x, y);
        W.fx.move(x, y);
        if (t >= dur) {
          if (s.tail > 0) { ph = 3; t = 0; }
          else {
            emit('pointerup', curEl, x, y);
            down = false; curEl = null;
            W.fx.release(false);
            nextStep(A);
          }
        }
      } else if (t >= s.tail) {
        emit('pointerup', curEl, curX, curY);
        down = false; curEl = null;
        W.fx.release(false);
        nextStep(A);
      }
    } else {
      nextStep(A);
    }

    W.fx.draw(dt);
  };
})();

// (integration) the wiring from Part 4
// ui.js — take-over on first real pointerdown + per-frame hook via LF.onFrame
window.addEventListener('pointerdown', function (e) {
  if (LF.watch && LF.watch.on && e.pointerId !== LF.watch.PID) {
    LF.watch.stop('takeover');
  }
}, true);

if (LF.watch && LF.watch.init) {
  LF.watch.init();
  // (integration) the synthetic touches must land before the game reads LF.g in the same step, so the tick runs first in the step, not after it
  LF.preStep = LF.preStep || [];
  LF.preStep.push(function (E, dt) {
    LF.watch.tick(dt);
  });
}
