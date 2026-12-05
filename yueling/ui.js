'use strict';
/* ui.js: the camera, the almanac overlay, and the loop that turns the year. */
(function () {
const LF = window.LF, THREE = window.THREE, D = window.LF_DATA;
const { renderer, scene, camera, E, gy, cl, lerp, sst, N } = LF;
const $ = id => document.getElementById(id), DEG = Math.PI / 180;
const SPEEDS = [['慢', 90], ['中', 45], ['快', 14]], BRANCH = '子丑寅卯辰巳午未申酉戌亥';
let T = .3, playing = !matchMedia('(prefers-reduced-motion: reduce)').matches, speedIx = 1, time = 0, auto = true, dirty = true, modal = null, wasPlaying = false, snap = 0, frame = 0;

// where the camera goes each month: [from p, x, z, distance, azimuth, polar, look-up]
const SH = [
  [[0, 30, 56, 78, -20, 56, 0]],
  [[0, 43, 70, 50, 12, 54, 0], [.24, 137, 51, 48, -25, 50, 0], [.33, 141, 45, 34, 24, 56, 0], [.42, 43, 70, 38, 12, 52, 0], [.54, 30, 66, 96, 70, 68, 0], [.64, 84, 46, 50, 20, 60, 0]],
  [[0, 106, 84, 72, -24, 58, 0], [.56, 78, 80, 44, 14, 58, 0], [.68, 104, 70, 70, 36, 60, 0]],
  [[0, 60, 56, 100, 60, 62, 0], [.32, 56, 60, 112, 84, 70, .1], [.6, 70, 50, 86, 30, 62, 0], [.82, 48, 58, 60, 20, 68, .05]],
  [[0, 40, 68, 80, -30, 56, 0], [.16, 152, 48, 54, 18, 54, 0], [.6, 146, 108, 46, 24, 60, .05], [.75, 112, 96, 92, 150, 76, .22], [.89, 150, 130, 60, 10, 68, .05]],
  [[0, 44, 98, 40, 70, 60, 0], [.16, 30.5, 100.5, 10.5, 20, 34, 0], [.52, 78, 80, 40, 18, 56, 0], [.7, 30.5, 100.5, 11.5, 40, 36, 0]],
  [[0, 60, 24, 62, 12, 56, 0], [.26, 63, 44, 30, 30, 58, 0], [.6, 70, 40, 70, -20, 58, 0]],
  [[0, 72, 108, 108, 38, 60, 0], [.22, 37, 128, 50, 20, 58, 0], [.42, 34, 100, 70, -30, 54, 0], [.5, 43, 70, 46, 12, 56, 0], [.8, 84, 46, 50, 16, 60, 0]],
  [[0, 84, 44, 46, 16, 58, 0], [.1, 78, 80, 48, 20, 58, 0], [.2, 78, 84, 80, 8, 76, .3], [.56, 78, 82, 70, 20, 70, .12], [.64, 126, 150, 60, 0, 82, .42], [.845, 84, 50, 70, 0, 80, .3], [.87, 84, 60, 90, 0, 84, .4]],
  [[0, 84, 46, 56, 18, 60, 0], [.56, 148, 70, 44, 20, 62, 0], [.66, 126, 84, 54, 14, 62, 0]],
  [[0, 30, 48, 84, -16, 58, 0], [.66, 84, 46, 58, 18, 62, 0]],
  [[0, 96, 88, 60, 0, 62, 0], [.13, 88, 88, 150, 20, 56, 0], [.37, 14, 45, 44, 62, 62, 0], [.66, 88, 80, 120, -24, 56, 0]]];
if (LF.kart) SH[1].splice(4, 0, [.485, (LF.kart.x0 + LF.kart.x1) / 2, LF.kart.z, 22, 20, 54, 0]);   // April: a look at the kart race between the match and the whirlwind
const cam = { tx: 30, ty: 16, tz: 56, dist: 78, az: -20 * DEG, pol: 56 * DEG, lift: 0 }, goal = Object.assign({}, cam), target = new THREE.Vector3();
function shot() {
  if (LF.disaster && LF.disaster.camGoal) {   // (disasters, Gemini Neon) a disaster that is on brings the overview to it, and lets go when it passes
    const d = LF.disaster.camGoal(time);
    if (d) { goal.tx = d[0]; goal.tz = d[1]; goal.dist = d[2]; goal.az = (d[3] + Math.sin(time * .045) * 8) * DEG; goal.pol = d[4] * DEG; goal.lift = d[5] || 0; goal.ty = gy(goal.tx, goal.tz); return; }
  }
  const L = SH[E.m]; let s = L[0]; for (const q of L) if (E.p >= q[0]) s = q;
  goal.tx = s[1]; goal.tz = s[2]; goal.dist = s[3]; goal.az = (s[4] + Math.sin(time * .045) * 9) * DEG; goal.pol = s[5] * DEG; goal.lift = s[6];
  for (const P of LF.people) if (P.a > .4) { goal.tx = P.pos.x; goal.tz = P.pos.z; goal.dist = P.k === 2 || P.k === 7 ? 34 : 44; goal.pol = 54 * DEG; goal.lift = 0; goal.ty = P.pos.y - 3.4; return; }
  goal.ty = gy(goal.tx, goal.tz);
}
function moveCam(dt) {
  if (auto) { shot(); const k = 1 - Math.exp(-dt * (snap > 0 ? 6 : .95)); snap = Math.max(0, snap - dt);
    let da = goal.az - cam.az; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
    cam.tx += (goal.tx - cam.tx) * k; cam.ty += (goal.ty - cam.ty) * k; cam.tz += (goal.tz - cam.tz) * k; cam.dist += (goal.dist - cam.dist) * k; cam.az += da * k; cam.pol += (goal.pol - cam.pol) * k; cam.lift += (goal.lift - cam.lift) * k; }
  else cam.ty += (gy(cl(cam.tx, 0, N - 1), cl(cam.tz, 0, N - 1)) - cam.ty) * (1 - Math.exp(-dt * 3));
  const st = Math.sin(cam.pol), x = cam.tx + cam.dist * st * Math.sin(cam.az), z = cam.tz + cam.dist * st * Math.cos(cam.az); let y = cam.ty + cam.dist * Math.cos(cam.pol);
  if (x > 0 && z > 0 && x < N && z < N) y = Math.max(y, gy(x, z) + 2.5);
  camera.position.set(x, y, z); camera.lookAt(cam.tx, cam.ty + cam.lift * cam.dist, cam.tz); target.set(cam.tx, cam.ty, cam.tz);
}
function setAuto(v) { auto = v; $('follow').setAttribute('aria-pressed', v); if (v) snap = .6; }

// ---------- pointer control: drag to turn, wheel or pinch to zoom, two fingers or right button to move
const cv = renderer.domElement, ptr = new Map(); let downAt = null, pinch = 0;
cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('pointerdown', e => { if (!LF.watch || e.pointerId !== LF.watch.PID) cv.setPointerCapture(e.pointerId);   /* (round 8) the 看一遍 ghost finger is not a real pointer */ ptr.set(e.pointerId, [e.clientX, e.clientY, e.button]); if (ptr.size === 1) downAt = [e.clientX, e.clientY, performance.now()]; else { downAt = null; const a = [...ptr.values()]; pinch = Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]); } });
cv.addEventListener('pointermove', e => {
  const q = ptr.get(e.pointerId); if (!q) return; const dx = e.clientX - q[0], dy = e.clientY - q[1]; q[0] = e.clientX; q[1] = e.clientY; if (LF.act) return;
  if (downAt && Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) < 6) return;
  if (auto) setAuto(false);
  const pan = (mx, my) => { const s = cam.dist * .0016, ca = Math.cos(cam.az), sa = Math.sin(cam.az); cam.tx = cl(cam.tx - (mx * ca + my * sa) * s, 0, N); cam.tz = cl(cam.tz - (-mx * sa + my * ca) * s, 0, N); };
  if (ptr.size >= 2) { const a = [...ptr.values()], d = Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]); if (pinch > 0) cam.dist = cl(cam.dist * pinch / d, 10, 260); pinch = d; pan(dx * .5, dy * .5); }
  else if (q[2] === 2 || e.shiftKey) pan(dx, dy);
  else { cam.az -= dx * .006; cam.pol = cl(cam.pol - dy * .005, 12 * DEG, 88 * DEG); }
});
function up(e) { const q = ptr.get(e.pointerId); ptr.delete(e.pointerId); pinch = 0; if (!LF.act && q && downAt && Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) < 6 && performance.now() - downAt[2] < 500) tap(e.clientX, e.clientY); downAt = null; }
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', e => { ptr.delete(e.pointerId); downAt = null; });
cv.addEventListener('wheel', e => { e.preventDefault(); if (LF.act) return; if (auto) setAuto(false); cam.dist = cl(cam.dist * Math.exp(e.deltaY * .0012), 10, 260); }, { passive: false });
const v3 = new THREE.Vector3();
LF.tapHooks = LF.tapHooks || [];   // (art round) fn(x, y, raycaster) → true if it took the tap; asked before the people
const tapRay = new THREE.Raycaster(), tapV2 = new THREE.Vector2();
function tap(x, y) {
  const r = cv.getBoundingClientRect(); let best = null, bd = 1e9;
  if (LF.tapHooks.length) { tapV2.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1); tapRay.setFromCamera(tapV2, camera); for (const f of LF.tapHooks) { try { if (f(x, y, tapRay)) return; } catch (e) { console.warn(e); } } }
  for (const P of LF.people) { if (P.a < .3 || !P.sprite) continue; v3.copy(P.pos).project(camera); if (v3.z > 1) continue;
    const sx = (v3.x * .5 + .5) * r.width + r.left, sy = (-v3.y * .5 + .5) * r.height + r.top, rad = Math.max(26, P.r * (r.height / (2 * Math.tan(camera.fov * DEG / 2))) / camera.position.distanceTo(P.pos));
    const d = Math.hypot(sx - x, sy - y); if (d < rad * 1.25 && d < bd) { bd = d; best = P; } }
  if (best) openPerson(best);
}

// ---------- overlay
const bar = $('bar'), LABEL = ['三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二', '一', '二'];
LABEL.forEach(l => { const s = document.createElement('span'); s.textContent = l; bar.appendChild(s); });
const cells = [...bar.querySelectorAll('span')];
function jump(t, keep) { T = ((t % 12) + 12) % 12; dirty = true; snap = 1.2; if (!keep) setAuto(true); if (recOn && recA.readyState >= 1) recA.currentTime = recAt(T); }
function barAt(e) { const r = bar.getBoundingClientRect(); jump(cl((e.clientX - r.left) / r.width, 0, .9999) * 12, !auto); }
let scrub = false;
bar.addEventListener('pointerdown', e => { scrub = true; bar.setPointerCapture(e.pointerId); barAt(e); });
bar.addEventListener('pointermove', e => { if (scrub) barAt(e); }); bar.addEventListener('pointerup', () => { scrub = false; }); bar.addEventListener('pointercancel', () => { scrub = false; });
bar.addEventListener('keydown', e => { if (e.key === 'ArrowRight') jump(T + .1, true); else if (e.key === 'ArrowLeft') jump(T - .1, true); else if (e.key === 'PageDown') jump(Math.floor(T) + 1, true); else if (e.key === 'PageUp') jump(Math.floor(T) - 1, true); else return; e.preventDefault(); });
function setPlay(v) { playing = v; if (recOn) { if (v) recA.play().catch(() => {}); else recA.pause(); } $('play').textContent = v ? '暂停' : '继续'; $('play').setAttribute('aria-label', v ? '暂停' : '继续'); }
$('play').onclick = () => setPlay(!playing);
$('speed').onclick = () => { speedIx = (speedIx + 1) % 3; $('speed').textContent = '速度：' + SPEEDS[speedIx][0]; };
$('follow').onclick = () => setAuto(!auto);
addEventListener('keydown', e => { if (e.target.closest && e.target.closest('#bar,button,input')) return; if (e.key === ' ') { setPlay(!playing); e.preventDefault(); } else if (e.key === 'Escape') closeModal(); });
function openModal(el) { closeModal(); modal = el; el.hidden = false; wasPlaying = playing; setPlay(false); el.querySelector('.x').focus(); }
function closeModal() { if (!modal) return; modal.hidden = true; modal = null; if (wasPlaying) setPlay(true); }
for (const id of ['card', 'list']) $(id).addEventListener('click', e => { if (e.target === $(id)) closeModal(); });
$('cx').onclick = closeModal; $('lx').onclick = closeModal;
function card(img, name, sub, full) { $('cimg').src = img; $('cimg').alt = name; $('cname').textContent = name; $('csub').textContent = sub; $('cfull').textContent = full; openModal($('card')); $('card').firstElementChild.scrollTop = 0; }
const ROOM_KEY = { 2: 'ask', 6: 'singer', 7: 'drafter', 8: 'ladle' };   // a person's index -> the key of their room (LF.roomForPerson)
let cardRoom = null;
function openPerson(P) { card(P.d.img, P.d.name, D.months[P.d.m].name + '宜' + D.months[P.d.m].yi + ' · 赋中之人', P.d.full); const rp = ROOM_KEY[P.k] && LF.roomForPerson ? LF.roomForPerson(ROOM_KEY[P.k]) : null; cardRoom = rp ? rp.id : null; $('cgym').hidden = P.k !== 4 && !rp; $('cgym').textContent = rp ? rp.label : '进馆'; }
$('mbtn').onclick = () => { $('cgym').hidden = true; const m = D.months[E.m]; card(m.img, m.name + '宜' + m.yi, '《拉法叶赋》', m.full); };
$('who').onclick = () => openModal($('list'));
let chipP = null; $('chip').onclick = () => { if (chipP) openPerson(chipP); };
function buildList() {
  const box = $('wholist'); box.textContent = '';
  LF.people.forEach(P => { const b = document.createElement('button'), im = document.createElement('img'), sm = document.createElement('small'); im.src = P.thumb || P.d.img; im.alt = ''; b.appendChild(im); b.appendChild(document.createTextNode(P.d.name)); sm.textContent = D.months[P.d.m].name; b.appendChild(sm);
    b.onclick = () => { closeModal(); jump(P.d.m + P.d.p0 + .025); setPlay(true); }; box.appendChild(b); });
}
let lastCap = '', lastM = -1;
function hud() {
  { const b0 = $('gymBtn'); let urg = null; if (b0 && LF.ctxPrompts && (!LF.act || LF.act.ride)) for (const f of LF.ctxPrompts) { const cp = f(target); if (cp && cp.show && cp.urgent) { urg = cp; break; } }   // (round 8) right at a 赋点 seat, 坐 takes the pill even beside a door
    if (urg) { LF._ctx = urg; b0.hidden = false; b0.dataset.room = ''; if (b0.textContent !== urg.label) b0.textContent = urg.label; } else {
  const b = $('gymBtn'), gp = LF.gymEntryPrompt ? LF.gymEntryPrompt(target) : null, show = !!(gp && gp.show) && (!LF.act || LF.act.ride); if (b && b.hidden === show) b.hidden = !show; if (b && show && b.textContent !== gp.label) b.textContent = gp.label;
    if (b && !show && LF.roomEntryPrompt) { const rp = LF.roomEntryPrompt(target), rs = !!(rp && rp.show) && (!LF.act || LF.act.ride); if (b.hidden === rs) b.hidden = !rs; b.dataset.room = rs ? rp.id : ''; if (rs && b.textContent !== rp.label) b.textContent = rp.label; } else if (b) b.dataset.room = '';
    { const g = $('gnd'), gv = !LF.inRoom && !LF.gym && !LF.act && !LF.sitActive; if (g && g.hidden === gv) g.hidden = !gv; }   // no reload in a game, a room, the gym or a seat
    { const w = $('wind'), wv = !LF.inRoom && !LF.gym && (!LF.act || LF.act.ride) && !LF.sitActive; if (w && w.hidden === wv) w.hidden = !wv; if (w && LF.windGuide) w.style.opacity = LF.windGuide.active() ? '.55' : ''; }
    LF._ctx = null; if (b && b.hidden && LF.ctxPrompts && LF.ctxPrompts.length && (!LF.act || LF.act.ride)) for (const f of LF.ctxPrompts) { const cp = f(target); if (cp && cp.show) { LF._ctx = cp; b.hidden = false; if (b.textContent !== cp.label) b.textContent = cp.label; break; } } } }   // (rooms) one pill for the gym and every other room; (round 8) then any other prompt, e.g. 坐 at a 赋点
  const m = E.m, md = D.months[m];
  if (m !== lastM) { lastM = m; $('ride').hidden = m >= 10; if (!LF.act) $('act').textContent = ACT[m][0]; styLabel(); $('mname').textContent = md.name + '宜' + md.yi; $('seal').textContent = md.yi; cells.forEach((c, k) => c.classList.toggle('on', k === m)); }
  const h = E.clock % 24, hh = Math.floor(h), mm = Math.floor((h - hh) * 60), br = BRANCH[Math.floor(((h + 1) % 24) / 2)];
  $('clock').textContent = br + '时 ' + hh + ':' + String(mm - mm % 10).padStart(2, '0') + '　全文与图 ›';
  let c = md.cap[0][1]; for (const q of md.cap) if (E.p >= q[0]) c = q[1];
  if (c !== lastCap) { lastCap = c; const el = $('cap'); el.classList.add('out'); setTimeout(() => { el.textContent = c; el.classList.remove('out'); }, 260); }
  $('thumb').style.left = (T / 12 * 100) + '%'; bar.setAttribute('aria-valuenow', T.toFixed(1)); bar.setAttribute('aria-valuetext', md.name);
  let act = null; for (const P of LF.people) if (P.a > .3) act = P;
  if (act !== chipP) { chipP = act; const ch = $('chip'); ch.hidden = !act; if (act) { ch.querySelector('img').src = act.thumb || act.d.img; ch.querySelector('span').textContent = '遇见 ' + act.d.name; } }
}

// ---------- size, loop, and a guard for slow machines
let px = Math.min(devicePixelRatio || 1, 2), pxScale = 1000;
function resize() { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(px); renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w < h ? 50 : 40; camera.updateProjectionMatrix(); pxScale = renderer.domElement.height / (2 * Math.tan(camera.fov * DEG / 2)); }
addEventListener('resize', resize); resize();
let last = performance.now(), acc = 0, cnt = 0, stage = 0;
function paints(force) {
  const s = frame % 6;
  if (force || s === 0) LF.paintTerrain(E); if (force || s === 1) LF.paintTrees(E); if (force || s === 2) LF.paintCrops(E);
  if (force || s === 3) LF.paintWater(E, time); if (force || s === 4) { LF.paintWindows(E); LF.paintRoofs(E); } if (force || s === 5) LF.paintMush(E);
}
function endAct() { if (!LF.act) return; if (LF.act.gym) { LF.exitGym(false); return; } if (LF.act.room) { LF.exitRoom(false); return; } /* leaving the gym goes back out through its door */ const rideOn = !!LF.act.ride, rd = LF.rider; LF.act = null; LF.fp = null; LF.fpRoll = 0; g.down = false; g.rel = g.tap = null; gid = -1; press('act', false); document.body.classList.remove('fp'); if (LF.gameKit) LF.gameKit.clear(); $('hud').style.top = ''; $('hud').textContent = ''; $('pad').hidden = true; padOn = false; $('act').textContent = ACT[Math.floor(T)][0]; camera.near = 1; resize(); setPlay(actWas);
  if (rideOn) { document.body.classList.remove('ride'); $('gauge').hidden = $('mini').hidden = $('stick').hidden = true; for (const k in LF.keys) LF.keys[k] = false; LF.rider = null;   // the scooter stays where you stopped, and the camera comes down to look at it
    if (rd) { LF.scoot.mine = { x: rd.x, z: rd.z, y: rd.y, hd: rd.hd }; setAuto(false); cam.tx = rd.x; cam.tz = rd.z; cam.ty = rd.y; cam.dist = 24; cam.pol = 58 * DEG; cam.lift = 0; cam.az = Math.atan2(-Math.cos(rd.hd), -Math.sin(rd.hd)); } }
  else setAuto(true); dirty = true; }
function step(dt) {
  time += dt;
  if (LF.preStep) for (const f of LF.preStep) { try { f(E, dt, time); } catch (e) { console.warn(e); } }   // (round 8) input that must land before the game reads it (the 看一遍 ghost finger)
  if (LF.act) { const A = LF.act; A.dt = Math.min(dt, .05); A.t += A.dt; A.st += A.dt; if (g.down) g.t += A.dt; if (!A.look) { lookY *= .86; lookP *= .86; }
    if (A.t > A.dur || (!A.ride && !A.gym && !A.room && Math.floor(T) !== A.m)) endAct(); else if (A.clock) T = A.m + LF.pOfClock(A.clock); }
  if (recOn && !recA.paused && recA.readyState >= 1 && !scrub) { const a = recA.currentTime; let m = 0; while (m < 11 && a >= REC[m + 1]) m++;   // the reading leads: the preface over a March morning, the coda over a February evening
    T = a < REC[0] ? .3 + .06 * a / REC[0] : a >= REC[12] ? Math.min(11.72, 11.62 + (a - REC[12]) * .001) : Math.min(m + .9999, m + (a - REC[m]) / (REC[m + 1] - REC[m])); dirty = dirty || frame % 6 === 0; }
  else if (playing && !scrub && !LF.sitHold) { const m = Math.floor(T), p = T - m; let on = 0; for (const P of LF.people) if (P.d.m === m) on = Math.max(on, LF.pulse(p, P.d.p0, P.d.p1, .02));   // the clock slows while one of the eleven is on stage
    T = (T + dt * (LF.timeScale || 1) * LF.lerp(1.14, .55, on) / SPEEDS[speedIx][1]) % 12; }   // (wanderer, integration) LF.timeScale slows or quickens the calendar; unset, nothing changes
  sound(dt); sliceStep(dt);
  LF.env(T); if (LF.disaster) LF.disaster.applyEnv(E, dt); if (LF.paintApply) LF.paintApply(T, LF.inRoom || LF.gym);   // (disasters) a disaster raises the weather after the month sets it
  if (LF.inRoom) { LF.roomApplyEnv(pxScale); LF.beginLayers(); if (LF.act) LF.runAct(); LF.endLayers(); }   // inside one of the other rooms: only the room, in the rooms' own scene
  else if (LF.gym) { LF.gymApplyEnv(pxScale); LF.beginLayers(); if (LF.act) LF.runAct(); LF.endLayers(); }   // inside the climbing gym: only the room is drawn, in its own scene
  else { moveCam(dt); if (LF.wanderEye) LF.wanderEye(camera, dt);   /* (wanderer, integration) 眼: the wanderer's own eyes, when asked for */ LF.applyEnv(time, target, pxScale); LF.beginLayers(); LF.life(time, target); if (LF.gymDrawOutsideDoor) LF.gymDrawOutsideDoor(target); if (LF.drawOutsideRooms) LF.drawOutsideRooms(target); if (LF.outdoorDraw) for (const f of LF.outdoorDraw) { try { f(E, time, target); } catch (e) { console.warn(e); } } LF.endLayers(); }
  if (LF.gymStepFade) LF.gymStepFade(dt); if (LF.roomStepFade) LF.roomStepFade(dt); if (LF.roomAudio && AC && LF.roomAudio.update) { if (!LF.roomAudioOn && LF.roomAudio.init) { LF.roomAudio.init(AC); LF.roomAudioOn = true; } LF.roomAudio.update(dt, E, LF.activeRoomId, LF.roomState ? LF.roomState.doorAng : 0); } if (LF.gymAudio && AC) { if (!LF.gymAudioOn) { LF.gymAudio.init(AC); LF.gymAudioOn = true; } LF.gymAudio.update(dt, E, LF.gym, LF.gymState ? LF.gymState.doorAng : 0); }
  { const v = $('gymVeil'), f = Math.max(LF.gymFade || 0, LF.roomFade || 0); if (v) v.style.opacity = f > .005 ? f.toFixed(3) : '0'; }
  paints(dirty); dirty = false; if (LF.act && LF.fp) { const f = LF.fp, dx = f[3] - f[0], dy = f[4] - f[1], dz = f[5] - f[2], yaw = Math.atan2(dz, dx) + lookY, pit = cl(Math.atan2(dy, Math.hypot(dx, dz)) + lookP, -1.5, 1.5);   // the eye of the one doing it; a drag turns the head
    camera.position.set(f[0], f[1], f[2]); camera.lookAt(f[0] + Math.cos(yaw) * Math.cos(pit), f[1] + Math.sin(pit), f[2] + Math.sin(yaw) * Math.cos(pit)); if (LF.fpRoll) camera.rotateZ(LF.fpRoll); { const fw = (innerWidth < innerHeight ? 80 : 64) + (LF.fpFov || 0); if (Math.abs(camera.fov - fw) > .25) { camera.fov = fw; camera.updateProjectionMatrix(); } } camera.updateMatrixWorld(); (LF.fpSnap || (LF.fpSnap = new THREE.PerspectiveCamera())).copy(camera);
    const A = LF.act; if (!!A.pad !== padOn) { padOn = !!A.pad; $('pad').hidden = !padOn; } if (A.pad) { $('paddot').style.left = (50 + 46 * A.pad.cx) + '%'; $('paddot').style.top = (50 - 46 * A.pad.cy) + '%'; { const pv = Math.round(100 * A.pad.pw); if (pv !== padPw) { padPw = pv; $('pad').style.setProperty('--pw', pv); } } if (!!A.pad.on !== padLit) { padLit = !!A.pad.on; $('pad').classList.toggle('on', padLit); } }
    if (A.hud !== hudWas) { hudWas = A.hud; $('hud').textContent = A.hud; } if (A.hint !== hintWas) { hintWas = A.hint; $('act').textContent = (A.hint || (A.ride ? '滑板车' : (A.kind && KIND_NAME[A.kind]) || ACT[A.m][0])) + ' ×'; } if (A.ride) rideUI(A); }
  for (const f of LF.onFrame) { try { f(E, dt, time); } catch (e) { console.warn(e); } }   // (round 8) per-frame hooks: the speakers, the 赋点, the 引路风
  g.rel = g.tap = null; draw(); frame++; if (frame % 10 === 0) hud();
}
function loop(now) {
  const dt = Math.min(.1, (now - last) / 1000); last = now;
  try { step(dt); } catch (e) { if (!loop.errs) loop.errs = {}; const k = String(e && e.message); if (!loop.errs[k]) { loop.errs[k] = 1; console.error('frame error (the world keeps running)', e); } }   // (fix, 2 Dec) one bad frame must not stop the page: before this, any throw ended the loop and the world froze
  if (stage < 2 && !document.hidden) { acc += dt; cnt++; if (cnt === 100) { const avg = acc / cnt; if (avg > .036) { if (stage === 0) { LF.setShadows(false); px = Math.min(px, 1.25); styleOn = false; LF.paintOn = false; press('sty', false); styLabel(); } else px = 1; resize(); } stage++; acc = 0; cnt = 0; } }
  requestAnimationFrame(loop);
}
// ---------- sound, off until asked for. Weather and small animals are synthesised here, so there is nothing to fetch.
// The recitation is the site's own recording; while it plays it sets the pace, and each month lasts as long as its reading.
const REC = [226.1, 271.0, 381.5, 532.3, 697.9, 837.8, 1012.8, 1116.5, 1261.9, 1447.3, 1587.1, 1732.5, 1937.8], REC_URL = (location.pathname.indexOf('/yueling/') >= 0 ? '../' : '') + 'music/lfy_recitation.mp3', recA = new Audio(); recA.preload = 'none';
let AC = null, SN = null, sndOn = false, recOn = false, thunderAt = -9, chirpAt = 0;
const recAt = t => { const m = Math.floor(t); return REC[m] + (t - m) * (REC[m + 1] - REC[m]); }, press = (id, v) => $(id).setAttribute('aria-pressed', v);
function sndInit() {
  AC = new (window.AudioContext || window.webkitAudioContext)(); const len = AC.sampleRate * 2, buf = AC.createBuffer(1, len, AC.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  const out = AC.createGain(); out.gain.value = 0; out.connect(AC.destination); LF.sndOut = out;
  const band = (type, f, q) => { const s = AC.createBufferSource(), fl = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = buf; s.loop = true; fl.type = type; fl.frequency.value = f; fl.Q.value = q; g.gain.value = 0; s.connect(fl); fl.connect(g); g.connect(out); s.start(); return g; };
  SN = { out: out, buf: buf, rain: band('bandpass', 2600, .5), wind: band('lowpass', 320, .9), cic: band('bandpass', 5400, 7) };
  { const o = AC.createOscillator(), f = AC.createBiquadFilter(), gn = AC.createGain(); o.type = 'sawtooth'; o.frequency.value = 80; f.type = 'lowpass'; f.frequency.value = 600; f.Q.value = 2; gn.gain.value = 0; o.connect(f); f.connect(gn); gn.connect(out); o.start(); SN.hum = gn; SN.humO = o; SN.humL = f; }   // the scooter's motor
}
function blip(f, dur, vol) { const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g); g.connect(SN.out); o.start(t); o.stop(t + dur + .02); }
// Distance-aware thunder: rolling lowpass noise + close whip-crack + sub-bass boom (designed by Gemini Neon, round 1)
function thunderG(dist, str, isCG) {
  var ctx = AC, buf = SN && SN.buf;
  if (!ctx || ctx.state !== 'running' || !buf) return;
  var t0 = ctx.currentTime, far = cl(dist / 145, 0, 1), rnd = Math.random, out = SN.out;
  var vol = cl(str / (1 + dist * dist / 2400), 0.04, 0.68) * (isCG ? 1 : 0.65), maxO = Math.max(0.05, buf.duration - 0.5);
  var atk = lerp(0.03, 0.72, far), dur = lerp(3.4, 7.6, far) * (0.85 + rnd() * 0.3);
  // 1. Rolling lowpass rumble with two secondary swells (upper-channel arrivals & bluff echoes)
  var src = ctx.createBufferSource(), lp = ctx.createBiquadFilter(), g = ctx.createGain(), fc = lerp(360, 72, far) * (isCG ? 1 : 0.78);
  src.buffer = buf; src.loop = true; lp.type = 'lowpass'; lp.Q.value = lerp(1.6, 0.9, far);
  lp.frequency.setValueAtTime(fc, t0); lp.frequency.exponentialRampToValueAtTime(Math.max(38, fc * 0.4), t0 + dur);
  g.gain.setValueAtTime(1e-4, t0); g.gain.linearRampToValueAtTime(vol, t0 + atk);
  g.gain.linearRampToValueAtTime(vol * (0.42 + rnd() * 0.22), t0 + atk + dur * 0.22);
  g.gain.linearRampToValueAtTime(vol * (0.50 + rnd() * 0.28), t0 + atk + dur * 0.38);
  g.gain.exponentialRampToValueAtTime(1e-4, t0 + dur);
  src.connect(lp).connect(g).connect(out); src.start(t0, rnd() * maxO); src.stop(t0 + dur + 0.05);
  // 2. Close whip-crack (bandpass noise burst for nearby CG strikes)
  if (isCG && dist < 55) {
    var cs = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), cg = ctx.createGain();
    cs.buffer = buf; cs.loop = true; bp.type = 'bandpass'; bp.Q.value = 0.85; bp.frequency.setValueAtTime(1400, t0); bp.frequency.exponentialRampToValueAtTime(240, t0 + 0.22);
    cg.gain.setValueAtTime(1e-4, t0); cg.gain.linearRampToValueAtTime(vol * Math.pow(1 - dist / 55, 1.6) * 1.15, t0 + 0.006); cg.gain.exponentialRampToValueAtTime(1e-4, t0 + 0.28);
    cs.connect(bp).connect(cg).connect(out); cs.start(t0, rnd() * maxO); cs.stop(t0 + 0.32);
  }
  // 3. Sub-bass pressure boom (sweeping triangle wave)
  if (dist < 115) {
    var osc = ctx.createOscillator(), og = ctx.createGain(), od = lerp(1.1, 2.2, far);
    osc.type = 'triangle'; osc.frequency.setValueAtTime(lerp(76, 50, far), t0); osc.frequency.exponentialRampToValueAtTime(26, t0 + od * 0.85);
    og.gain.setValueAtTime(1e-4, t0); og.gain.linearRampToValueAtTime(vol * (isCG ? 0.3 : 0.13), t0 + atk * 0.7); og.gain.exponentialRampToValueAtTime(1e-4, t0 + od);
    osc.connect(og).connect(out); osc.start(t0); osc.stop(t0 + od + 0.05);
  }
}
LF.thunder = (d, s, cg) => { if (sndOn && AC) thunderG(d, s, cg); };
function tone(f0, f1, dur, vol, type) { const o = AC.createOscillator(), gn = AC.createGain(), t = AC.currentTime; if (type) o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); gn.gain.setValueAtTime(0, t); gn.gain.linearRampToValueAtTime(vol, t + Math.min(.012, dur * .3)); gn.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(gn); gn.connect(SN.out); o.start(t); o.stop(t + dur + .03); }
function nz(type, f0, f1, dur, vol, q, att) { const s = AC.createBufferSource(), fl = AC.createBiquadFilter(), gn = AC.createGain(), t = AC.currentTime; s.buffer = SN.buf; s.loop = true; fl.type = type; fl.Q.value = q || 1; fl.frequency.setValueAtTime(f0, t); fl.frequency.exponentialRampToValueAtTime(f1, t + dur); gn.gain.setValueAtTime(0, t); gn.gain.linearRampToValueAtTime(vol, t + (att || Math.min(.02, dur * .3))); gn.gain.exponentialRampToValueAtTime(.0005, t + dur); s.connect(fl); fl.connect(gn); gn.connect(SN.out); s.start(t, Math.random()); s.stop(t + dur + .05); }
// animal calls (designed by Gemini Neon, round 1): a goose's two-part honk, a horse's whinny and snort, a cow's moo, a deer's alarm snort
function playGooseHonk(ctx, out, vol) {
  var t = ctx.currentTime, o = ctx.createOscillator(), lfo = ctx.createOscillator();
  var lg = ctx.createGain(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  o.type = 'sawtooth';
  o.frequency.setValueAtTime(320, t); o.frequency.exponentialRampToValueAtTime(460, t + 0.08);
  o.frequency.setValueAtTime(440, t + 0.14); o.frequency.exponentialRampToValueAtTime(360, t + 0.34);
  lfo.frequency.value = 30; lg.gain.value = 18; lfo.connect(lg); lg.connect(o.frequency);
  f.type = 'bandpass'; f.frequency.setValueAtTime(920, t); f.Q.value = 4.2;
  g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(vol * 0.45, t + 0.03); g.gain.linearRampToValueAtTime(vol * 0.15, t + 0.11);
  g.gain.linearRampToValueAtTime(vol * 0.55, t + 0.15); g.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
  o.connect(f); f.connect(g); g.connect(out); o.start(t); lfo.start(t); o.stop(t + 0.4); lfo.stop(t + 0.4);
}
function playHorseWhinny(ctx, out, vol) {
  var t = ctx.currentTime, o = ctx.createOscillator(), lfo = ctx.createOscillator();
  var lg = ctx.createGain(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  o.type = 'sawtooth'; o.frequency.setValueAtTime(1120, t); o.frequency.exponentialRampToValueAtTime(460, t + 0.78);
  lfo.frequency.value = 14; lg.gain.value = 70; lfo.connect(lg); lg.connect(o.frequency);
  f.type = 'bandpass'; f.frequency.setValueAtTime(1700, t); f.frequency.exponentialRampToValueAtTime(620, t + 0.78); f.Q.value = 3.2;
  g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(vol * 0.35, t + 0.06); g.gain.exponentialRampToValueAtTime(0.001, t + 0.82);
  o.connect(f); f.connect(g); g.connect(out); o.start(t); lfo.start(t); o.stop(t + 0.85); lfo.stop(t + 0.85);
}
function playHorseSnort(ctx, out, vol, noiseBuf) {
  var t = ctx.currentTime, s = ctx.createBufferSource(), f = ctx.createBiquadFilter();
  var g = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain();
  s.buffer = noiseBuf; f.type = 'bandpass'; f.frequency.value = 340; f.Q.value = 2.0;
  lfo.frequency.value = 24; lg.gain.value = vol * 0.25;
  g.gain.setValueAtTime(vol * 0.35, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
  lfo.connect(lg); lg.connect(g.gain); s.connect(f); f.connect(g); g.connect(out);
  s.start(t); lfo.start(t); s.stop(t + 0.26); lfo.stop(t + 0.26);
}
function playCowMoo(ctx, out, vol) {
  var t = ctx.currentTime, o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  o.type = 'sawtooth'; o.frequency.setValueAtTime(126, t); o.frequency.linearRampToValueAtTime(150, t + 0.35); o.frequency.linearRampToValueAtTime(110, t + 1.05);
  f.type = 'lowpass'; f.Q.value = 3.5; f.frequency.setValueAtTime(300, t); f.frequency.linearRampToValueAtTime(520, t + 0.38); f.frequency.linearRampToValueAtTime(250, t + 1.05);
  g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(vol * 0.42, t + 0.14); g.gain.setValueAtTime(vol * 0.38, t + 0.72); g.gain.exponentialRampToValueAtTime(0.001, t + 1.12);
  o.connect(f); f.connect(g); g.connect(out); o.start(t); o.stop(t + 1.15);
}
function playDeerSnort(ctx, out, vol, noiseBuf) {
  var t = ctx.currentTime, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noiseBuf; f.type = 'bandpass'; f.Q.value = 2.4; f.frequency.setValueAtTime(2300, t); f.frequency.exponentialRampToValueAtTime(880, t + 0.24);
  g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(vol * 0.55, t + 0.012); g.gain.exponentialRampToValueAtTime(0.001, t + 0.27);
  s.connect(f); f.connect(g); g.connect(out); s.start(t); s.stop(t + 0.3);
}
const later = (ms, f) => setTimeout(() => { if (sndOn && AC) f(); }, ms);
const SFX = { thud: v => { tone(150, 55, .16, .5 * v); nz('lowpass', 500, 120, .12, .5 * v); }, tock: v => { nz('bandpass', 2600, 1200, .05, .8 * v, 3); tone(520, 260, .06, .35 * v); }, tick: v => tone(1900, 1500, .03, .2 * v), plop: v => tone(520, 190, .12, .4 * v),
  ting: v => { tone(1568, 1568, .5, .14 * v); tone(2349, 2349, .35, .07 * v); }, bell: v => { tone(392, 392, 1.6, .2 * v); tone(784, 784, 1.1, .09 * v); tone(1176, 1176, .7, .05 * v); }, swish: v => nz('bandpass', 600, 2800, .22, .35 * v, 1.2), whoosh: v => nz('bandpass', 300, 1400, .7, .45 * v, .8, .2),
  splash: v => { nz('highpass', 2400, 900, .4, .45 * v, .7); tone(220, 90, .15, .2 * v); }, puff: v => nz('bandpass', 500, 900, .6, .22 * v, .6, .15), crack: v => nz('highpass', 3500, 3000, .035, .5 * v), click: v => { nz('bandpass', 3000, 2500, .02, .5 * v, 4); tone(180, 120, .04, .3 * v); },
  match: v => nz('bandpass', 5000, 2500, .22, .28 * v, 2), scrape: v => nz('bandpass', 1800, 1100, .16, .22 * v, 3), rustle: v => nz('bandpass', 4200, 2600, .35, .3 * v, 1.5), cheer: v => nz('bandpass', 700, 1500, 1.3, .3 * v, .6, .3), net: v => nz('bandpass', 1500, 600, .25, .3 * v),
  laugh: v => { for (let k = 0; k < 4; k++) later(k * 110, () => tone(600 + k * 70, 480 + k * 50, .09, .07 * v)); }, whistle: v => tone(2850, 2950, .32, .12 * v), flap: v => { for (let k = 0; k < 4; k++) later(k * 90, () => nz('lowpass', 900, 500, .05, .25 * v)); },
  conk: v => { tone(1700, 2100, .09, .12 * v); later(120, () => tone(2300, 2300, .07, .12 * v)); later(230, () => { for (let k = 0; k < 9; k++) later(k * 32, () => tone(3100 + (k % 2) * 380, 3100, .03, .1 * v)); }); },   // the red-winged blackbird's conk-la-ree
  siren: v => { tone(420, 880, 1.7, .045 * v, 'triangle'); later(1700, () => tone(880, 420, 1.7, .045 * v, 'triangle')); },   // (disasters) the tornado siren's rise and fall
  check: v => tone(2600, 1900, .045, .14 * v), door: v => tone(140, 90, .2, .3 * v),
  ring: v => { tone(2380, 2360, .45, .1 * v); tone(3570, 3560, .3, .035 * v); later(150, () => { tone(2380, 2360, .55, .1 * v); tone(3570, 3560, .35, .035 * v); }); },   // a thumb bell, twice
  wood: v => tone(520, 190, .09, .36 * v, 'triangle'),   // a ball off a trunk
  thin: v => tone(2400, 980, .055, .26 * v, 'sine'),   // a bladed shot
  fat: v => { tone(145, 52, .14, .34 * v, 'sine'); const t = AC.currentTime, s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = SN.buf; f.type = 'lowpass'; f.frequency.value = 650; g.gain.setValueAtTime(.22 * v, t); g.gain.exponentialRampToValueAtTime(.001, t + .16); s.connect(f); f.connect(g); g.connect(SN.out); s.start(t); s.stop(t + .17); },   // a chunked shot
  droneHum: v => { const t = AC.currentTime, f = AC.createBiquadFilter(), g = AC.createGain(); f.type = 'lowpass'; f.frequency.value = 440; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * .35, t + .3); g.gain.linearRampToValueAtTime(0, t + .85); f.connect(g); g.connect(SN.out); for (const hz of [166, 173]) { const o = AC.createOscillator(); o.type = 'triangle'; o.frequency.value = hz; o.connect(f); o.start(t); o.stop(t + .9); } },   // the swarm's distant purr (Gemini's recipe)
  droneChime: v => { for (const hz of [523, 659, 1046]) tone(hz, hz, .55, .07 * v, 'sine'); },   // a formation locks in
  bellChime: v => { tone(392, 392, 1.3, .14 * v, 'sine'); tone(784, 784, 1.0, .06 * v, 'sine'); tone(1176, 1176, .8, .035 * v, 'sine'); },   // midnight on New Year's Eve
  gooseHonk: v => playGooseHonk(AC, SN.out, v), horseWhinny: v => playHorseWhinny(AC, SN.out, v), horseSnort: v => playHorseSnort(AC, SN.out, v, SN.buf), cowMoo: v => playCowMoo(AC, SN.out, v), deerSnort: v => playDeerSnort(AC, SN.out, v, SN.buf),
  beep: v => { tone(1760, 1760, .07, .08 * v); later(110, () => tone(2350, 2350, .09, .08 * v)); }, honk: v => { tone(392, 392, .32, .07 * v, 'square'); tone(494, 494, .32, .05 * v, 'square'); } };
LF.sfx = (n, v) => { if (sndOn && AC && SFX[n]) SFX[n](v === undefined ? 1 : v); };
function sound(dt) {
  if (!sndOn || !AC) return; const m = E.m, k = Math.min(1, dt * 4), set = (g, v) => { g.gain.value += (v - g.gain.value) * k; };
  set(SN.out, playing || LF.act ? (recOn && playing ? .2 : .6) : 0); const A = LF.act || 0; set(SN.rain, Math.max(E.rain, A.rain || 0) * .5); set(SN.wind, .04 + .11 * E.wind * (1 + 2 * E.bz) + .08 * E.snow + .3 * (A.wind || 0));
  if (SN.hum) { set(SN.hum, A.hum ? .05 * A.hum : 0); if (A.humF) { SN.humO.frequency.value += (A.humF - SN.humO.frequency.value) * k; SN.humL.frequency.value = 250 + A.humF * 3; } }
  set(SN.cic, A.cic !== undefined ? .035 * A.cic * (.6 + .4 * Math.sin(time * 2.3)) : (m === 4 || m === 5) && E.dayl > .8 && E.rain < .1 ? .05 * (.6 + .4 * Math.sin(time * 2.3)) : 0);   // cicadas, July and August days
  if ((!playing && !LF.act) || time < chirpAt || E.rain > .3) return;
  if (m >= 1 && m <= 3 && E.dayl < .5) { blip(2700 + Math.random() * 500, .09, .05); chirpAt = time + .05 + Math.random() * .22; }   // tree frogs, April to June, dusk and night
  else if (m >= 4 && m <= 7 && E.night > .5) { const f = 4300 + Math.random() * 300; for (let q = 0; q < 3; q++) setTimeout(() => { if (sndOn) blip(f, .035, .03); }, q * 55); chirpAt = time + .25 + Math.random() * .5; }   // crickets, July to October nights
  else chirpAt = time + .5;
}
$('snd').onclick = () => { sndOn = !sndOn; if (sndOn && !AC) sndInit(); if (AC) AC[sndOn ? 'resume' : 'suspend'](); press('snd', sndOn); };
$('rec').onclick = () => { if (slice) LF.recSliceStop(); recOn = !recOn; press('rec', recOn); if (!recOn) { recA.pause(); return; }
  if (!recA.src) recA.src = REC_URL; const t0 = recAt(T); if (recA.readyState >= 1) recA.currentTime = t0; else recA.addEventListener('loadedmetadata', () => { recA.currentTime = t0; }, { once: true });
  recA.play().catch(() => { recOn = false; press('rec', false); $('rec').textContent = '朗诵打不开'; }); setPlay(true); };
recA.addEventListener('ended', () => { recOn = false; press('rec', false); });
// (round 8) hooks for the speakers, the 赋点 and the 引路风: the sound context, whether sound is on, and a slice of the recitation that plays without driving the clock
let slice = null;
LF.AC = () => AC; LF.sndOn = () => sndOn; LF.recPlaying = () => !recA.paused && (recOn || !!slice); LF.recOn = () => recOn || !!slice;
LF.onFrame = LF.onFrame || [];
LF.recSliceStop = function () { if (!slice) return; const s = slice; slice = null; recA.pause(); if (s.onEnd) { try { s.onEnd(true); } catch (e) { console.warn(e); } } };
LF.recSlice = function (t0, t1, cues, onLine, onEnd) {
  if (slice) LF.recSliceStop();
  if (recOn) { recOn = false; press('rec', false); }
  if (!recA.src) recA.src = REC_URL;
  slice = { t0: t0, t1: t1, cues: (cues || []).slice().sort((a, b) => a.t - b.t), k: 0, onLine: onLine, onEnd: onEnd };
  const go = () => { if (!slice) return; recA.currentTime = t0; recA.play().catch(() => LF.recSliceStop()); };
  if (recA.readyState >= 1) go(); else recA.addEventListener('loadedmetadata', go, { once: true });
  return true;
};
function sliceStep(dt) {   // if the reading cannot play (no sound allowed, still loading), the lines keep their own time after a moment
  if (!slice) return; const s = slice, live = recA.readyState >= 1 && !recA.paused; s.vt = (s.vt || 0) + (live ? 0 : dt);
  if (!live && s.vt < 1.5) return; const a = live ? recA.currentTime : s.t0 + (s.vt - 1.5);
  while (s.k < s.cues.length && a >= s.cues[s.k].t - .05) { const c = s.cues[s.k]; s.k++; if (s.onLine) { try { s.onLine(c.text, s.k - 1); } catch (e) { console.warn(e); } } }
  if (a >= s.t1) { slice = null; recA.pause(); if (s.onEnd) { try { s.onEnd(false); } catch (e) { console.warn(e); } } }
}
// ---------- one thing to do in each month besides watching: [label, camera x, z, distance, azimuth, polar, look-up, seconds, hour of the day]
const ACT = [['惊鸟', 15], ['踢球', 14.5], ['抛帽', 15], ['聚萤', 21.5], ['漂流', 14], ['催菌', 10.5], ['挥杆', 8.1], ['生火', 15.5], ['观星', 22.5], ['呵气', 20.5], ['拨烬', 7.5], ['滑橇', 13]];
let actWas = false, hudWas = null, hintWas = null, padOn = false, padLit = false, padPw = -1;
// second games keep their own hour of the day (the hunt is in the afternoon, before June's storm)
const KIND_CLOCK = LF.kindClock = { hunt: 15.5, kart: 14, barrel: 18.5 };
const KIND_NAME = LF.kindName = { ski: '滑雪', sled: '滑橇', kart: '赛车', hunt: '猎鸽', barrel: '绕桶', tornado: '避风', flood: '筑堤', hail: '护檐', fire: '截火', blizzard: '铲雪' };   // the act pill names the second game, not the month's first
function startAct(m, kind) { const a = ACT[m]; actWas = playing; jump(m + LF.pOfClock(kind && KIND_CLOCK[kind] !== undefined ? KIND_CLOCK[kind] : a[1]), true); setAuto(false);
  g.down = false; g.rel = g.tap = null; gid = -1; lookY = lookP = 0; hudWas = hintWas = null;
  LF.act = { m: m, t: 0, dt: 0, s: 0, st: 0, dur: 60, look: true, hint: '', hud: '', clock: 0 }; if (kind) LF.act.kind = kind; setPlay(false); press('act', true);
  camera.fov = innerWidth < innerHeight ? 80 : 64; camera.near = .1; camera.updateProjectionMatrix(); document.body.classList.add('fp'); if (LF.gameKit) LF.gameKit.begin(LF.act); }
LF.startAct = startAct;   // (round 8) a game can be started by kind, e.g. startAct(11, 'ski')
$('act').onclick = () => { if (LF.act) { endAct(); return; } const m = Math.floor(T); if (LF.actPicker && LF.actPicker(m)) return; startAct(m); };
// (Gemini Neon, ski round 1, Part 4) February: the act button offers 滑橇 or 滑雪
// ---------- February two-chip act picker: 滑橇 vs. 滑雪 (Part 4)
function initFebPicker() {
  if (initFebPicker._done) return;
  initFebPicker._done = true;

  const actBtn = document.getElementById('act');
  const pop = document.createElement('div');
  pop.id = 'feb-act-picker';
  pop.style.cssText = [
    'position:fixed', 'z-index:45', 'display:none', 'gap:6px', 'padding:5px',
    'border-radius:12px', 'background:transparent'
  ].join(';');

  // (round 8, generalised) each month with a second game offers two chips; a chip shows only once its game exists in LF.actKinds (acts.js)
  const PICKS = LF.actPicks = { 11: [['滑橇', 'sled'], ['滑雪', 'ski']], 1: [['踢球', null], ['赛车', 'kart']], 3: [['聚萤', null], ['猎鸽', 'hunt']], 4: [['漂流', null], ['绕桶', 'barrel']] };
  const ready = (m) => { const p = PICKS[m]; return !!p && p.every(([, k]) => !k || k === 'sled' || !!(LF.actKinds && LF.actKinds[k])); };
  const mkChip = (m, label, kind) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.className = 'btn';   // (integration) the toolbar's own paper pill
    b.addEventListener('pointerdown', (ev) => { ev.stopPropagation(); });
    b.addEventListener('click', (ev) => {
      ev.stopPropagation();
      hide();
      if (typeof LF.startAct === 'function') LF.startAct(m, kind || undefined);
    });
    return b;
  };
  const fill = (m) => { pop.textContent = ''; for (const [label, kind] of PICKS[m]) pop.appendChild(mkChip(m, label, kind)); };
  document.body.appendChild(pop);

  const isOpen = () => pop.style.display === 'flex';
  const hide = () => { pop.style.display = 'none'; };
  const show = () => {
    if (!actBtn) return;
    const r = actBtn.getBoundingClientRect();
    pop.style.display = 'flex';
    const pw = pop.offsetWidth || 126;
    const left = cl(r.left + r.width * 0.5 - pw * 0.5, 8, (window.innerWidth || 390) - pw - 8);
    const top = Math.max(8, r.top - (pop.offsetHeight || 38) - 8);
    pop.style.left = left + 'px';
    pop.style.top = top + 'px';
  };

  LF.actPicker = (m) => {
    if (!ready(m) || !actBtn) { hide(); return false; }
    if (isOpen()) { hide(); return true; }
    fill(m); show();
    return true;
  };

  document.addEventListener('pointerdown', (ev) => {
    if (!isOpen()) return;
    if (pop.contains(ev.target) || (actBtn && actBtn.contains(ev.target))) return;
    hide();
  }, true);
  window.addEventListener('resize', () => { if (isOpen()) show(); });
}
initFebPicker();
// gestures while taking part. LF.g holds what the hand is doing: down, how far it has dragged (as a fraction of the screen's short side), how long it has held,
// and for one frame after it lifts either a tap (where) or a release (the whole drag). acts.js reads these; a drag also turns the head when the scene allows it
const g = LF.g = { down: false, x: 0, y: 0, dx: 0, dy: 0, t: 0, moved: 0, rel: null, tap: null, px0: 0, py0: 0, path: [] }; let gid = -1, gx0 = 0, gy0 = 0, gpx = 0, gpy = 0, lookY = 0, lookP = 0;
const gN = e => { g.x = e.clientX / innerWidth * 2 - 1; g.y = 1 - e.clientY / innerHeight * 2; };
cv.addEventListener('pointerdown', e => { if (!LF.act || gid !== -1) return; gid = e.pointerId; g.down = true; g.t = 0; g.moved = 0; g.dx = g.dy = 0; gx0 = gpx = e.clientX; gy0 = gpy = e.clientY; gN(e); g.px0 = e.clientX; g.py0 = e.clientY; g.path = [[e.clientX, e.clientY]];
  if (LF.act.pad) { const r = $('padball').getBoundingClientRect(); LF.padRect = { x: r.left + r.width / 2, y: r.top + r.height / 2, r: r.width / 2 }; } });
cv.addEventListener('pointermove', e => { if (e.pointerId !== gid || !LF.act) return; const S = Math.min(innerWidth, innerHeight), mx = (e.clientX - gpx) / S, my = (e.clientY - gpy) / S; gpx = e.clientX; gpy = e.clientY;
  g.dx = (e.clientX - gx0) / S; g.dy = (e.clientY - gy0) / S; g.moved += Math.hypot(mx, my); gN(e); { const q = g.path[g.path.length - 1]; if (g.path.length < 64 && Math.hypot(e.clientX - q[0], e.clientY - q[1]) > 5) g.path.push([e.clientX, e.clientY]); } if (LF.act.look) { lookY = cl(lookY - mx * 2.2, -2.8, 2.8); lookP = cl(lookP + my * 1.8, -1.1, 1.1); } });
const gUp = e => { if (e.pointerId !== gid) return; gid = -1; if (!LF.act || !g.down) { g.down = false; return; } g.down = false; gN(e);
  if (g.moved < .025 && g.t < .4) g.tap = { x: g.x, y: g.y }; else g.rel = { dx: g.dx, dy: g.dy, len: Math.hypot(g.dx, g.dy), t: g.t, moved: g.moved }; };
cv.addEventListener('pointerup', gUp); cv.addEventListener('pointercancel', gUp); addEventListener('blur', () => { gid = -1; g.down = false; });
// ---------- the scooter (acts.js rides it; here: where it starts, the keys, the stick under the finger, the speed on its display, the minimap)
LF.keys = { up: false, down: false, left: false, right: false, ring: false };
const RK = { ArrowUp: 'up', w: 'up', W: 'up', ArrowDown: 'down', s: 'down', S: 'down', ArrowLeft: 'left', a: 'left', A: 'left', ArrowRight: 'right', d: 'right', D: 'right' };
addEventListener('keydown', e => { if (!LF.act || !LF.act.ride) return; if (RK[e.key]) LF.keys[RK[e.key]] = true; else if (e.key === ' ') LF.keys.ring = true; else if (e.key === 'Escape') endAct(); else return; e.preventDefault(); e.stopImmediatePropagation(); }, true);
addEventListener('keyup', e => { if (RK[e.key]) LF.keys[RK[e.key]] = false; }, true); addEventListener('blur', () => { for (const k in LF.keys) LF.keys[k] = false; });
$('ride').onclick = () => { if (LF.act) { endAct(); return; } const m = Math.floor(T); if (m >= 10 || !LF.rideMap) return; const R = LF.rideMap(), S = LF.scoot; let best = null, bd = 1e9;
  R.corrals.forEach((q, k) => { const p = R.slot(q, 0), d = Math.hypot(p[0] - cam.tx, p[1] - cam.tz); if (d < bd) { bd = d; best = { x: p[0], z: p[1], hd: q.hd, k: k }; } });   // the scooter nearest to where you were looking
  if (S.mine) { const d = Math.hypot(S.mine.x - cam.tx, S.mine.z - cam.tz); if (d < bd) { bd = d; best = { x: S.mine.x, z: S.mine.z, hd: S.mine.hd, k: -2 }; } }
  if (!best) return; if (best.k >= 0) S.taken = best.k; else S.mine = null;
  actWas = playing; setAuto(false); g.down = false; g.rel = g.tap = null; gid = -1; lookY = lookP = 0; hudWas = hintWas = null; spdWas = -1; for (const k in LF.keys) LF.keys[k] = false;
  LF.act = { m: m, ride: true, from: best, t: 0, dt: 0, s: 0, st: 0, dur: 1e9, look: false, hint: '', hud: '', clock: E.clock }; setPlay(false); press('act', true);
  camera.fov = innerWidth < innerHeight ? 80 : 64; camera.near = .1; camera.updateProjectionMatrix(); document.body.classList.add('fp', 'ride'); if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); };
let spdWas = -1, miniBase = null;
function rideUI(A) {
  const gz = $('gauge'); let on = false; if (A.gOn && A.gauge) { camera.updateMatrixWorld(); v3.set(A.gauge[0], A.gauge[1], A.gauge[2]).project(camera); if (v3.z < 1 && Math.abs(v3.x) < 1.1 && Math.abs(v3.y) < 1.1) { on = true; gz.style.transform = 'translate(' + ((v3.x * .5 + .5) * innerWidth).toFixed(1) + 'px,' + ((.5 - v3.y * .5) * innerHeight).toFixed(1) + 'px) translate(-50%,-50%)'; if (A.speed !== spdWas) { spdWas = A.speed; $('gv').textContent = A.speed; } gz.classList.toggle('night', E.night > .3); } }
  if (gz.hidden === on) gz.hidden = !on;
  const sk = $('stick'), show = !!(A.stick && g.down); if (show) { const S = Math.min(innerWidth, innerHeight), R = .15 * S, l = Math.hypot(g.dx, g.dy), f = l > .15 ? .15 / l : 1; sk.style.width = sk.style.height = (2 * R).toFixed(0) + 'px'; sk.style.left = (g.px0 - R).toFixed(0) + 'px'; sk.style.top = (g.py0 - R).toFixed(0) + 'px'; $('knob').style.transform = 'translate(' + (g.dx * f * S).toFixed(1) + 'px,' + (g.dy * f * S).toFixed(1) + 'px)'; }
  if (sk.hidden === show) sk.hidden = !show;
  if (A.mini && frame % 2 === 0) miniDraw(A.mini);
}
function miniMake() { const b = document.createElement('canvas'); b.width = b.height = N; const c = b.getContext('2d'), im = c.createImageData(N, N), R = LF.rideMap(), { kind, h } = LF;
  const COL = [[118, 160, 84], [70, 120, 172], [78, 112, 100], [80, 132, 172], [200, 190, 150], [72, 72, 76], [196, 176, 110], [150, 160, 80], [50, 92, 52], [100, 172, 90], [190, 100, 80], [90, 120, 150], [152, 152, 148], [150, 150, 110], [172, 152, 112], [124, 194, 112], [130, 120, 110]];
  for (let q = 0; q < N * N; q++) { const col = COL[kind[q]] || [128, 128, 128], sh = .72 + .28 * cl((h[q] - 2) / 23, 0, 1), o = q * 4; if (R.solid[q]) { im.data[o] = 66; im.data[o + 1] = 56; im.data[o + 2] = 54; } else { im.data[o] = col[0] * sh; im.data[o + 1] = col[1] * sh; im.data[o + 2] = col[2] * sh; } im.data[o + 3] = 255; }
  c.putImageData(im, 0, 0); c.fillStyle = 'rgb(96,96,100)'; for (const d of R.decks) c.fillRect(d.x0, d.z0, d.x1 - d.x0, d.z1 - d.z0); return b; }
function miniDraw(q) { const cv2 = $('mini'); if (cv2.hidden) cv2.hidden = false; const dpr = Math.min(2, devicePixelRatio || 1), W = Math.round((cv2.clientWidth || 128) * dpr); if (cv2.width !== W) cv2.width = cv2.height = W;
  if (!miniBase) miniBase = miniMake(); const c = cv2.getContext('2d'), Z = 2.2, s = W / N * Z, R = LF.rideMap(); c.imageSmoothingEnabled = false;   // (Gemini round 2) zoomed 2.2x round the rider, so the streets read
  const vw = N / Z, ox = cl(q[0] - vw / 2, 0, N - vw), oz = cl(q[1] - vw / 2, 0, N - vw); c.fillStyle = '#222'; c.fillRect(0, 0, W, W); c.drawImage(miniBase, ox, oz, vw, vw, 0, 0, W, W); c.save(); c.translate(-ox * s, -oz * s);
  c.fillStyle = '#1fd0cf'; for (const p of R.corrals) c.fillRect(p.x * s - 2 * dpr, p.z * s - 2 * dpr, 4 * dpr, 4 * dpr);
  c.save(); c.translate(q[0] * s, q[1] * s); c.rotate(q[2]); c.fillStyle = '#fff'; c.strokeStyle = '#111'; c.lineWidth = 1.5 * dpr; c.beginPath(); c.moveTo(7 * dpr, 0); c.lineTo(-5 * dpr, 4.5 * dpr); c.lineTo(-2.5 * dpr, 0); c.lineTo(-5 * dpr, -4.5 * dpr); c.closePath(); c.stroke(); c.fill(); c.restore(); c.restore(); }

// ---------- the climbing gym: in through the north door from the scooter, the overview or her card; out the same way
let gymWas = false;
function gymIn(src) {
  const rd = LF.act && LF.act.ride ? LF.rider : null; if (!LF.enterGym) return;
  if (!LF.gymAudioOn && AC && LF.gymAudio) { LF.gymAudio.init(AC); LF.gymAudioOn = true; }
  const wasAct = !!LF.act; if (!LF.enterGym(src)) return;
  if (rd) { document.body.classList.remove('ride'); $('gauge').hidden = $('mini').hidden = $('stick').hidden = true; for (const k in LF.keys) LF.keys[k] = false; LF.scoot.mine = { x: rd.x, z: rd.z, y: rd.y, hd: rd.hd }; }
  else if (!wasAct) gymWas = playing;
  LF.rider = null; setAuto(false); setPlay(false); g.down = false; g.rel = g.tap = null; gid = -1; lookY = lookP = 0; hudWas = hintWas = null; press('act', true);
  camera.fov = innerWidth < innerHeight ? 80 : 64; camera.near = .1; camera.updateProjectionMatrix(); document.body.classList.add('fp'); $('gymBtn').hidden = true; if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); }
LF.afterGym = f => { press('act', false); document.body.classList.remove('fp'); $('hud').textContent = ''; camera.near = 1; resize(); g.down = false; g.rel = g.tap = null; gid = -1;
  if (f && f.ride) return;   // the scooter takes over again (LF.startRide)
  setPlay(gymWas); setAuto(false); cam.tx = 76; cam.tz = 92; cam.ty = 24; cam.dist = 22; cam.pol = 60 * DEG; cam.lift = 0; cam.az = Math.PI; dirty = true; };
LF.startRide = (x, z, hd) => { LF.scoot.mine = null; const best = { x: x, z: z, hd: hd, k: -2 }; actWas = false; setAuto(false); g.down = false; g.rel = g.tap = null; gid = -1; lookY = lookP = 0; hudWas = hintWas = null; spdWas = -1; for (const k in LF.keys) LF.keys[k] = false;
  LF.act = { m: Math.floor(T), ride: true, from: best, t: 0, dt: 0, s: 0, st: 0, dur: 1e9, look: false, hint: '', hud: '', clock: E.clock }; setPlay(false); press('act', true);
  camera.fov = innerWidth < innerHeight ? 80 : 64; camera.near = .1; camera.updateProjectionMatrix(); document.body.classList.add('fp', 'ride'); };
LF.toast = msg => { const h = $('hud'); h.textContent = msg; setTimeout(() => { if (!LF.act && h.textContent === msg) h.textContent = ''; }, 2600); };
$('wind').onclick = () => { if (LF.windGuide) LF.windGuide.trigger(E); };   // (round 8) 引路风
LF.ctxPrompts = LF.ctxPrompts || [];   // (round 8) fn(target) → {show, label, onClick}
$('gymBtn').onclick = () => { if (LF._ctx && LF._ctx.onClick) { const c = LF._ctx; LF._ctx = null; c.onClick(); return; } const id = $('gymBtn').dataset.room; if (id) roomIn(id, LF.act && LF.act.ride ? 'scooter' : 'overview'); else gymIn(LF.act && LF.act.ride ? 'scooter' : 'overview'); };
$('cgym').onclick = () => { closeModal(); if (cardRoom) roomIn(cardRoom, 'medallion'); else gymIn('medallion'); };
// (rooms) the same way into any other room: the scooter is parked, the clock held, the eye goes first person
function roomIn(id, src) {
  const rd = LF.act && LF.act.ride ? LF.rider : null; if (!LF.enterRoom) return;
  if (!LF.roomAudioOn && AC && LF.roomAudio && LF.roomAudio.init) { LF.roomAudio.init(AC); LF.roomAudioOn = true; }
  const wasAct = !!LF.act; if (!LF.enterRoom(id, src)) return;
  if (rd) { document.body.classList.remove('ride'); $('gauge').hidden = $('mini').hidden = $('stick').hidden = true; for (const k in LF.keys) LF.keys[k] = false; LF.scoot.mine = { x: rd.x, z: rd.z, y: rd.y, hd: rd.hd }; }
  else if (!wasAct) gymWas = playing;
  LF.rider = null; setAuto(false); setPlay(false); g.down = false; g.rel = g.tap = null; gid = -1; lookY = lookP = 0; hudWas = hintWas = null; press('act', true);
  camera.fov = innerWidth < innerHeight ? 80 : 64; camera.near = .1; camera.updateProjectionMatrix(); document.body.classList.add('fp'); $('gymBtn').hidden = true; if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); }
LF.afterRoom = f => { const d = f && LF.rooms && LF.rooms[f.id]; LF.afterGym(f); if (!(f && f.ride) && d && d.door) { cam.tx = d.door.overviewX != null ? d.door.overviewX : d.door.x; cam.tz = d.door.overviewZ != null ? d.door.overviewZ : d.door.z; } };
// ---------- painting styles: the picture is drawn once more through a filter that changes with the month
// each row: saturation, colour steps, paper grain, ink outline | brush dabs, dots, ink wash, warmth
// === ui.js — Part 4: 四季四派 Final Post Pass & #sty Toggle ===
LF.SCHOOL_NAMES = ['青绿', '印象', '浮世绘', '水墨'];

const RT = new THREE.WebGLRenderTarget(4, 4);
const PS = new THREE.Scene();
const PC = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

// Shared with Part 5 (month blending updates uOut.xyz and uOutCol)
const PU = LF.postU = {
  tD:         { value: RT.texture },
  tND:        { value: LF.ND_RT.texture },
  uRes:       { value: new THREE.Vector2(1, 1) },
  // x: outlineWeight, y: outlineOpacity, z: paperGrain, w: postAmt (1.0 outdoors, 0.45 indoors)
  uOut:       { value: new THREE.Vector4(0.85, 0.42, 0.28, 1.0) },
  uOutCol:    { value: new THREE.Color(0x1b2b30) },
  uStyleMode: LF.paintU.uStyleMode,
  uPaperCol:  LF.paintU.uPaperCol
};

PS.add(new THREE.Mesh(
  new THREE.PlaneGeometry(2, 2),
  new THREE.ShaderMaterial({
    uniforms: PU,
    depthTest: false,
    depthWrite: false,
    vertexShader: `
      varying vec2 vU;
      void main() {
        vU = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D tD, tND;
      uniform vec2 uRes;
      uniform vec4 uOut;
      uniform vec3 uOutCol, uPaperCol;
      uniform float uStyleMode;
      varying vec2 vU;

      float _h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      ${LF.OUTLINE_GLSL}

      void main() {
        vec3 c = texture2D(tD, vU).rgb;
        float amt = uOut.w;
        vec2 px = 1.0 / uRes;

        // 1. Per-school lightweight screen-space finishing
        if (uStyleMode < 0.5) {
          // 0: 青绿/淡彩 — subtle wash bleed (4-tap soft pigment diffusion)
          vec3 bleed = (
            texture2D(tD, vU + vec2(px.x, 0.0) * 1.4).rgb +
            texture2D(tD, vU - vec2(px.x, 0.0) * 1.4).rgb +
            texture2D(tD, vU + vec2(0.0, px.y) * 1.4).rgb +
            texture2D(tD, vU - vec2(0.0, px.y) * 1.4).rgb
          ) * 0.25;
          c = mix(c, bleed, 0.22 * amt);
        } else if (uStyleMode < 1.5) {
          // 1: 印象/点彩 — fine broken-colour micro-jitter
          vec2 q = floor(vU * uRes * 0.35);
          float k = _h2(q) - 0.5;
          vec3 jit = vec3(1.0 + k * 0.12, 1.0 + (_h2(q + 3.7) - 0.5) * 0.08, 1.0 - k * 0.12);
          c = mix(c, c * jit, 0.65 * amt);
        } else if (uStyleMode < 2.5) {
          // 2: 浮世绘/平涂 — gentle top-to-bottom bokashi edge tone
          float bokashi = smoothstep(0.65, 1.0, vU.y) * 0.10 * amt;
          c = mix(c, c * vec3(0.88, 0.92, 1.04), bokashi);
        } else {
          // 3: 水墨/雪版画 — night: paper-white lamp glows + pale ink-wash rim
          float lum = dot(c, vec3(0.299, 0.587, 0.114));
          float lampGlow = smoothstep(0.55, 0.92, lum);
          c = mix(c, mix(uPaperCol, vec3(1.0, 0.97, 0.88), 0.5), lampGlow * 0.45 * amt);
          float vig = smoothstep(0.52, 0.98, length(vU - 0.5) * 1.35);
          c = mix(c, mix(c, uPaperCol, 0.35), vig * 0.45 * amt);
        }

        // 2. Depth + normal outline (at night in 水墨, lift lines to faint silver-paper so they don't vanish)
        float edge = sampleOutline(tND, vU, uRes, uOut.x);
        float nightInk = step(2.5, uStyleMode) * (1.0 - smoothstep(0.08, 0.24, dot(c, vec3(0.3, 0.59, 0.11))));
        vec3 lineCol = mix(uOutCol, uPaperCol * 0.52, nightInk * 0.75);
        c = mix(c, lineCol, edge * uOut.y * amt);

        // 3. Xuan-paper / silk fibre grain
        float g = uOut.z * amt;
        if (g > 0.001) {
          float n1 = _h2(floor(vU * uRes * 0.5));
          float n2 = _h2(floor(vU * uRes * 0.12) + 5.3);
          float grain = (n1 * 0.55 + n2 * 0.45) - 0.5;
          c *= 1.0 - g * 0.26 * grain;
          c = mix(c, c * uPaperCol * 1.02 + 0.012, g * 0.24);
        }

        gl_FragColor = vec4(c, 1.0);
      }
    `
  })
));

let styleOn = true; LF.paintOn = styleOn; press('sty', true);   // (round 7) the world opens painted in the month's school; the button switches to plain colour

function draw() {
  const activeScene = LF.inRoom && LF.roomScene ? LF.roomScene : LF.gym && LF.gymScene ? LF.gymScene : scene;
  const isIndoor = activeScene !== scene;
  if (LF.feijing && !isIndoor) LF.feijing.update(LF.E, LF.skyHide);   // (sky round 1) the 飞镜 renders its small mirror before the main pass

  if (!styleOn) {
    renderer.render(activeScene, camera);
    return;
  }

  const cvs = renderer.domElement;
  if (RT.width !== cvs.width || RT.height !== cvs.height) {
    RT.setSize(cvs.width, cvs.height);
    PU.uRes.value.set(cvs.width, cvs.height);
  }

  // Gentler post-processing inside climbing gym & indoor poem rooms
  PU.uOut.value.w = isIndoor ? 0.45 : 1.0;

  // 1. Depth + Normal outline pass (auto-skips when uOut.x <= 0.001)
  LF.renderOutline(renderer, activeScene, camera, cvs.width, cvs.height, PU.uOut.value.x);

  // 2. Main colour pass
  renderer.setRenderTarget(RT);
  renderer.render(activeScene, camera);

  // 3. Final composite pass (finishing + outline + paper grain)
  renderer.setRenderTarget(null);
  renderer.render(PS, PC);
}

const styLabel = () => {
  const m = LF.PAINT_MONTHS[((Math.floor(T) % 12) + 12) % 12];
  $('sty').textContent = styleOn ? '画风：' + LF.SCHOOL_NAMES[m.mode] : '画风：原色';
};

$('sty').onclick = () => {
  styleOn = !styleOn;
  LF.paintOn = styleOn;   // LF.paintApply turns this into uPaintOn each frame
  press('sty', styleOn);
  styLabel();
};
{ const gBtn = $('gnd');   // (smooth ground, Gemini 2 Dec) 地形：顺 / 方 — the choice is kept and the page reloads
  if (gBtn) { const isSm = LF.groundMode !== 'classic'; gBtn.textContent = isSm ? '地形：顺' : '地形：方'; press('gnd', isSm);
    gBtn.onclick = () => { try { localStorage.setItem('lf.ground', isSm ? 'classic' : 'smooth'); } catch (e) {} location.reload(); }; } }
LF.api = { endAct: endAct, get time() { return time; }, jump: (t, a) => { jump(t); if (a === false) setAuto(false); }, step: step, cam: cam, setAuto: setAuto, get T() { return T; }, setPlay: setPlay, openPerson: k => openPerson(LF.people[k]), draw: () => draw(), hud: () => hud(), gymIn: src => gymIn(src), roomIn: (id, src) => roomIn(id, src) };
LF.loadPortraits(buildList);
LF.env(T); shot(); Object.assign(cam, goal); step(.016); hud();
$('load').classList.add('gone'); LF.ready = true;
if (!window.LF_MANUAL) requestAnimationFrame(t => { last = t; loop(t); });
})();
