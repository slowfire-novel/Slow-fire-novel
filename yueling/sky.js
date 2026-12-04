'use strict';
/* sky.js: the clock and the calendar (a real sun for 40.4 N), weather, sky, clouds, stars, and the drawing layers for small moving things. */
(function () {
const LF = window.LF, THREE = window.THREE;
const { scene, renderer, camera, C, mix, sst, lerp, kf, pulse, cl, hash2 } = LF;
const V3 = THREE.Vector3, LAT = 40.42 * Math.PI / 180, RAD = Math.PI / 180;

// one month is one day: dawn, a long day, dusk, a short night
const CK = [[0, 5], [.16, 7.5], [.56, 17], [.8, 22], [1, 29]];
function clockOf(p) { for (let k = 1; k < CK.length; k++) if (p <= CK[k][0]) return lerp(CK[k - 1][1], CK[k][1], (p - CK[k - 1][0]) / (CK[k][0] - CK[k - 1][0])); return 29; }
LF.pOfClock = h => { for (let k = 1; k < CK.length; k++) if (h <= CK[k][1]) return lerp(CK[k - 1][0], CK[k][0], (h - CK[k - 1][1]) / (CK[k][1] - CK[k - 1][1])); return 1; };
const SPELL = [[.16, .34, .8], [.27, .36, .7], [.3, .55, .85], null, null, [.2, .34, .8], [.45, .53, .65], [.1, .24, .85], [.3, .52, .9], [.14, .6, .95], [.2, .62, .95], [.36, .52, .7]];
const OC = [.42, .36, .55, .28, .34, .3, .1, .26, .18, .6, .52, .45];
const SKY = { dt: C(0x3d7fd6), dh: C(0xbfdcf2), nt: C(0x060a18), nh: C(0x101a34), tw: C(0xf0a060), twt: C(0x5a5fa8), gt: C(0x8d969d), gh: C(0xc5cacd), st: C(0x3d444e), hz: C(0xd8b98c), hzt: C(0xb9b3a0) };
// the real moon at 20:00 on one night of each month, March 2026 to February 2027: the 16th from June on, and in spring, when the 16th has no moon,
// the half-moon nights of 25 March, 24 April and 23 May: [elongation from the sun, ecliptic latitude] in degrees,
// from Meeus's lunar series; the 赋 puts November's meteors on 月半之后夜, and every month's night here is that night
const MOON = [[92.6, 4.6], [101.3, 1.9], [96.5, -.4], [26.7, 3.2], [35.5, 0], [54.3, -4.0], [69.5, -5.2], [71.8, -4.1], [85.0, -.5], [87.7, 2.6], [104.8, 5.2], [125.7, 3.8]];
const D16 = [84, 114, 143, 167, 197, 228, 259, 289, 320, 350, 381, 412], EPS = 23.44 * Math.PI / 180;
function altaz(dec, H, out) { const sE = Math.sin(LAT) * Math.sin(dec) + Math.cos(LAT) * Math.cos(dec) * Math.cos(H), el = Math.asin(sE); let A = Math.acos(cl((Math.sin(dec) - sE * Math.sin(LAT)) / (Math.cos(el) * Math.cos(LAT)), -1, 1)); if (Math.sin(H) > 0) A = 2 * Math.PI - A; out.set(Math.sin(A) * Math.cos(el), Math.sin(el), -Math.cos(A) * Math.cos(el)); return el; }
const E = LF.E = { sunDir: new V3(), moonDir: new V3(), moonSun: new V3(), lightDir: new V3(), top: [0, 0, 0], hor: [0, 0, 0], sunCol: [1, 1, 1] };

// ---------- (Gemini Neon, weather round 3) fog that pools in low ground, frost and dew, by the real climate of West Lafayette
const FROST_M = [.68, .44, 0, 0, 0, 0, 0, .48, .86, 1.0, 1.0, .95];          // frost propensity Mar..Feb (mid-Oct to late Apr, heaviest Dec-Feb)
const DEW_M = [0, .18, .55, .88, 1.0, 1.0, .92, .28, 0, 0, 0, 0];           // dew propensity Mar..Feb (summer & early autumn)
// (weather round 4) stronger spring and summer mist; one luminous fog colour shared by scene.fog, the blankets and the wisps
const VFOG_M = [.62, .88, .72, .45, .52, .78, 1.0, .92, .80, .25, .36, .20]; // slightly stronger spring/summer valley & bog mist
const _fogTint = new THREE.Color(), _hemiCool = new THREE.Color(.34, .45, .64), _hemiWarm = new THREE.Color(1, .93, .80);
LF.fogCol = [.78, .84, .92]; // shared luminous fog colour for scene.fog, blanket meshes, and wisps

LF.fogAt = function (x, y, z, E) {
  if (!E.vfog || E.vfog < .01) return 0;
  const N = LF.N, WY = LF.WY, BOGY = LF.BOGY, gx = cl(x, 0, N - 1), gz = cl(z, 0, N - 1), gh = LF.gy(gx, gz), fh = E.vfogH;
  // Wabash valley, east floodplain & lower creek basin
  const topV = WY + 2.4 + 10.6 * fh;
  const inV = sst(WY + 12.5, WY + 5.0, gh) * sst(topV + 3.2, topV - 3.5, y);
  // Celery Bog hollow (water x 18-37, z 37-50, BOGY 21.72; reeds x 14-41, z 34-53)
  const bd = Math.hypot((gx - 27.5) / 14.5, (gz - 43.5) / 10.5), topB = BOGY + 1.2 + 3.8 * fh;
  const inB = sst(1.32, .58, bd) * sst(topB + 2.4, topB - 2.0, y) * 1.15;
  // Upper Wildcat Creek ravine (NE)
  const inC = (gx > 142 && gz > 34 && gz < 62 && gh < 17.5) ? sst(gh + 3.8 + 4.8 * fh, gh + .5 + 1.6 * fh, y) : 0;
  return cl(Math.max(inV, inB, inC) * E.vfog, 0, 1);
};
LF.env = function (T) {
  T = ((T % 12) + 12) % 12; const m = Math.floor(T), p = T - m, clock = clockOf(p);
  const doy = 60 + T * 30.4, dec = 23.44 * RAD * Math.sin(2 * Math.PI * (doy - 80) / 365), Hh = (clock - (T < 8 ? 13.8 : 12.8)) * 15 * RAD;
  const sinE = Math.sin(LAT) * Math.sin(dec) + Math.cos(LAT) * Math.cos(dec) * Math.cos(Hh), el = Math.asin(sinE);
  let A = Math.acos(cl((Math.sin(dec) - sinE * Math.sin(LAT)) / (Math.cos(el) * Math.cos(LAT)), -1, 1)); if (Math.sin(Hh) > 0) A = 2 * Math.PI - A;
  E.sunDir.set(Math.sin(A) * Math.cos(el), Math.sin(el), -Math.cos(A) * Math.cos(el));
  const e = el / RAD, dayl = sst(-13, 3, e), night = 1 - sst(-10, -1, e);
  // weather, month by month, from the fu
  let oc = p < .1 ? lerp(OC[(m + 11) % 12], OC[m], .5 + p * 5) : p > .9 ? lerp(OC[m], OC[(m + 1) % 12], (p - .9) * 5) : OC[m];
  let rain = 0, snow = 0, storm = 0, haze = 0, fog = 0, wind = .3, wet = 0, bz = 0;
  if (m === 0) { const sh = pulse(p, .54, .68, .04); rain = sh * .6; oc += (.3 * Math.sin(p * 19)) * pulse(p, .05, .95, .05) + sh * .5; wind = .7; wet = pulse(p, .54, .8, .04); }
  else if (m === 3) { storm = pulse(p, .36, .59, .06); rain = pulse(p, .44, .57, .02); oc = lerp(oc, 1, storm); fog = pulse(p, .57, .7, .04) * .45; wind = .3 + storm; wet = pulse(p, .44, .74, .02); }
  else if (m === 4) { haze = pulse(p, .44, .64, .06); rain = pulse(p, .655, .72, .02) * .4; oc += rain * .6; wet = pulse(p, .655, .8, .02); }
  else if (m === 5) { rain = pulse(p, .05, .14, .02) * .7; oc += rain * .6; haze = .18; wet = pulse(p, .05, .3, .02); fog = (1 - sst(.15, .27, p)) * .5 * (1 - rain); }
  else if (m === 6) { fog = (1 - sst(.12, .26, p)) * .55; }   // (integration) the fu's own morning mists stay
  else if (m === 9) { const fl = pulse(p, .62, .985, .05); snow = fl * .3; oc += fl * .3; }
  else if (m === 10) { fog = (1 - sst(.08, .22, p)) * .55; }
  else if (m === 11) { bz = pulse(p, .11, .36, .04); snow = bz; oc = lerp(oc, 1, bz); fog = bz * .9; wind = .4 + bz * 1.3; }
  { const sp = SPELL[m]; if (sp) oc = Math.max(oc, pulse(p, sp[0], sp[1], .035) * sp[2]); }
  oc = cl(oc, 0, 1);
  const S = LF.snowAt(T), dry = 1 - cl(rain * 1.7 + snow * 1.9, 0, 1);
  const calm = 1 - sst(.45, 1.15, wind), clear = 1 - sst(.48, .96, oc);
  const preDawn = clock >= 23 ? sst(23.5, 28.0, clock) : (clock < 14 ? 1 : 0);
  // 1. Radiation fog: builds after midnight, peaks pre-sunrise, burns off top-down 1-2h after sunrise
  const vBurn = clock < 14 ? 1 - sst(2.5, 20.5, e) : 1;
  const vfog = cl(VFOG_M[m] * calm * clear * dry * preDawn * vBurn * (1 + .28 * wet), 0, 1);
  const vfogH = cl(vfog * (clock < 14 ? 1 - sst(1.5, 16.5, e) : 1), 0, 1);
  fog = Math.max(fog, vfog * .28); // light horizon mist; valley pools stay thick via LF.fogAt & life.js
  // 2. Frost: mid-Oct to late Apr, clear calm nights below freezing; sun melts first, shade/north roofs linger till mid-morning
  const noSnow = 1 - sst(.22, .85, S);
  const fBase = cl(FROST_M[m] * calm * clear * dry * preDawn * noSnow, 0, 1);
  const sunMelt = clock < 14 ? Math.max(sst(4.5, 15.5, e), sst(9.2, 10.6, clock)) : 0;
  const shdMelt = clock < 14 ? Math.max(sst(12.5, 24.0, e), sst(10.2, 11.6, clock)) : 0;
  const frost = fBase * (1 - shdMelt), frostSun = fBase * (1 - sunMelt);
  // 3. Dew: summer & early-autumn mornings, heavier after rain, dries by mid-morning
  const dDry = clock < 14 ? 1 - sst(10.5, 27.0, e) : 1;
  const dew = cl(DEW_M[m] * calm * Math.max(clear, wet * .85) * dry * preDawn * dDry * (1 - sst(.15, .5, frost)) * (1 + .35 * wet), 0, 1);
  // 4. Morning light moods: cool blue shadow before sunrise, warm golden scatter when valley fog lifts
  const coolMorn = clock < 11 ? sst(-11, -2, e) * (1 - sst(0, 8, e)) * (1 - oc * .65) * cl(.35 + .65 * Math.max(vfog, frost, dew), 0, 1) : 0;
  const fogLift = clock < 13 ? vfog * sst(.5, 9.5, e) * (1 - sst(13, 22, e)) * (1 - oc * .6) : 0;
  Object.assign(E, { T, m, p, clock, elev: e, dayl, night, oc, rain, snow, storm, haze, fog, vfog, vfogH, wind, wet, bz, S, ice: LF.iceAt(T),
    Sroad: Math.max(.22 * S, m === 11 ? pulse(p, .12, .44, .04) : 0), frost, frostSun, dew, coolMorn, fogLift });
  // sky colours
  const tw = sst(-12, -3, e) * (1 - sst(2, 14, e)), dl = .1 + .9 * sst(-6, 8, e);
  let top = mix(SKY.nt, SKY.dt, sst(-11, 7, e)), hor = mix(SKY.nh, SKY.dh, sst(-11, 4, e));
  hor = mix(hor, SKY.tw, tw * .75 * (1 - oc * .7)); top = mix(top, SKY.twt, tw * .35);
  const gt = mix(SKY.gt, SKY.st, storm), g1 = [gt[0] * dl, gt[1] * dl, gt[2] * dl], g2 = mix(SKY.gh, SKY.st, storm * .8), g3 = [g2[0] * dl, g2[1] * dl, g2[2] * dl];
  top = mix(top, g1, oc * .88); hor = mix(hor, g3, oc * .8);
  if (haze > 0) { hor = mix(hor, [SKY.hz[0] * dl, SKY.hz[1] * dl, SKY.hz[2] * dl], haze * .75); top = mix(top, [SKY.hzt[0] * dl, SKY.hzt[1] * dl, SKY.hzt[2] * dl], haze * .55); }
  if (fog > 0) { const fc = [.78 * dl, .81 * dl, .84 * dl]; hor = mix(hor, fc, fog * .8); top = mix(top, fc, fog * .5); }
  if (coolMorn > 0) { const cm = [.56 * dl, .68 * dl, .88 * dl]; hor = mix(hor, cm, coolMorn * .24); top = mix(top, cm, coolMorn * .18); }
  if (fogLift > 0) { const fw = [.99 * dl, .89 * dl, .73 * dl]; hor = mix(hor, fw, fogLift * .38); top = mix(top, fw, fogLift * .14); }
  E.top = top; E.hor = hor; E.tw = tw;
  E.sunI = sst(-1.5, 10, e) * (1 - .75 * oc) * (1 - .45 * haze); E.sunCol = mix(C(0xff8a40), C(0xfff4e0), sst(0, 22, e) * (1 - haze * .6));
  const mo = MOON[m], ls = 2 * Math.PI * (D16[m] - 80) / 365, eg = (mo[0] + 12.19 * (clock - 20) / 24) * RAD, lm = ls + eg, bm = mo[1] * RAD;
  const decM = Math.asin(Math.sin(bm) * Math.cos(EPS) + Math.cos(bm) * Math.sin(EPS) * Math.sin(lm)), raM = Math.atan2(Math.sin(lm) * Math.cos(EPS) - Math.tan(bm) * Math.sin(EPS), Math.cos(lm)), raS = Math.atan2(Math.cos(EPS) * Math.sin(ls), Math.cos(ls));
  altaz(decM, Hh + raS - raM, E.moonDir); altaz(EPS * Math.sin(ls), Hh, E.moonSun);
  E.moonLit = (1 - Math.cos(eg)) / 2; E.moonUp = sst(-.03, .08, E.moonDir.y) * sst(5, 5.4, clock) * (1 - sst(28.6, 29, clock));
  return E;
};

// ---------- lights
const sun = new THREE.DirectionalLight(0xffffff, 1); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
{ const sc = sun.shadow.camera; sc.left = -100; sc.right = 100; sc.top = 100; sc.bottom = -100; sc.near = 20; sc.far = 620; sun.shadow.bias = -.0005; sun.shadow.normalBias = .45; }
scene.add(sun); scene.add(sun.target);
const hemi = new THREE.HemisphereLight(0xffffff, 0x4a4036, .5); scene.add(hemi); LF.sun = sun; LF.hemi = hemi;   // (the gym moves the shared layers into its own scene)
scene.fog = new THREE.Fog(0xffffff, 200, 900);
LF.setShadows = on => { sun.castShadow = on; renderer.shadowMap.enabled = on; scene.traverse(o => { if (o.material) o.material.needsUpdate = true; }); };

// ---------- sky dome, sun and moon
const skyU = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunDir: { value: new V3() }, sunCol: { value: new THREE.Color() }, glow: { value: 1 }, tw: { value: 0 }, dayl: { value: 1 } , uPaintOn: LF.paintU.uPaintOn, uStyleMode: LF.paintU.uStyleMode, uPaperCol: LF.paintU.uPaperCol, uShadowTint: LF.paintU.uShadowTint, uHiTint: LF.paintU.uHiTint };
const dome = new THREE.Mesh(new THREE.SphereGeometry(1200, 24, 14), new THREE.ShaderMaterial({ uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: LF.SKY_PAINT_HEAD + 'uniform vec3 top,hor,sunDir,sunCol; uniform float glow,tw,dayl; varying vec3 vD; void main(){ vec3 d=normalize(vD); float h=clamp(d.y*1.15+.06,0.,1.); vec3 c=mix(hor,top,pow(h,.5)); float az=atan(d.z,d.x); c*=1.+.05*sin(az*7.+h*16.+sin(az*3.+h*8.)*1.6)*dayl*(1.-h*.5); float sd=.3+.7*max(dot(normalize(d.xz+vec2(.0001)),normalize(sunDir.xz+vec2(.0001))),0.); vec3 wm=mix(vec3(1.,.62,.3),vec3(.93,.4,.5),clamp(h*2.4,0.,1.)); c=mix(c,wm,tw*sd*(1.-smoothstep(0.,.45,h))*(.3+.22*sin(h*46.+sin(az*2.)*1.3))); float s=max(dot(d,sunDir),0.); c+=sunCol*glow*(pow(s,5.)*.22+pow(s,60.)*.35); vec3 col=c; ' + LF.SKY_PAINT_BODY + ' gl_FragColor=vec4(col,1.); }' }));
dome.renderOrder = -10; dome.frustumCulled = false; scene.add(dome);
const sunS = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 256; const g = cv.getContext('2d'), gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  [[0, 'rgba(255,255,255,1)'], [.125, 'rgba(255,251,232,1)'], [.15, 'rgba(255,238,188,.5)'], [.3, 'rgba(255,224,150,.15)'], [.6, 'rgba(255,220,140,.04)'], [1, 'rgba(255,220,140,0)']].forEach(s => gr.addColorStop(s[0], s[1])); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), fog: false, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending })); s.scale.set(400, 400, 1); s.renderOrder = -9; scene.add(s); return s; })();
// the moon is a lit ball: its phase and the tilt of its bright limb come from where the sun really is
const moonU = { L: { value: new V3() }, a: { value: 1 } };
const moonS = new THREE.Mesh(new THREE.SphereGeometry(27, 48, 32), new THREE.ShaderMaterial({ uniforms: moonU, fog: false, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending,
  vertexShader: 'varying vec3 vN,vP; void main(){ vN=normalize(mat3(modelMatrix)*normal); vP=normal; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: 'uniform vec3 L; uniform float a; varying vec3 vN,vP; float h(vec3 p){ return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453); } float n(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); } void main(){ float d=dot(normalize(vN),L); float lit=smoothstep(-.03,.12,d); float m=n(vP*2.2+4.)*.62+n(vP*5.+9.)*.38; float alb=mix(.6,1.,smoothstep(.4,.6,m)); vec3 c=vec3(.97,.96,.9)*alb*(lit*(.8+.2*d)+.028); gl_FragColor=vec4(c*a,1.); }' }));
moonS.renderOrder = -8; scene.add(moonS); const mv = new V3();

// ---------- clouds, after the skies of central Indiana (cloud cover there runs from about 48% in September to 72% in January).
// Warm months: fair-weather cumulus that build from late morning and are gone by evening, all flat on one base.
// Cold months: grey stratus and stratocumulus in long rolls. Spring and autumn: cirrus and a mackerel sky; contrails on clear days.
// June: the thunderhead, a tower under a wide anvil, behind its dark shelf.
const box = new THREE.BoxGeometry(1, 1, 1), M4 = new THREE.Matrix4(), NCU = 44, NSR = 30, NS = 14, NCB = 3, NCI = 18, NAC = 96, NCT = 3;
const clouds = new THREE.InstancedMesh(box, new THREE.MeshBasicMaterial({ transparent: true, opacity: .93, fog: false, depthWrite: false }), NCU * 4 + NSR + NS + NCB * 5);
const cirr = new THREE.InstancedMesh(box, new THREE.MeshBasicMaterial({ transparent: true, opacity: .5, fog: false, depthWrite: false }), NCI * 2 + NAC + NCT);
LF.patchCloud(clouds.material); LF.patchCloud(cirr.material); clouds.frustumCulled = false; clouds.renderOrder = -5; scene.add(clouds); cirr.frustumCulled = false; cirr.renderOrder = -6; scene.add(cirr);
const CU = [], SR = [], CI = [];
for (let k = 0; k < NCU; k++) CU.push([hash2(k, 1) * 700, hash2(k, 3) * 700 - 260, 15 + hash2(k, 4) * 17, 12 + hash2(k, 6) * 13, hash2(k * 7, 11), hash2(k, 5)]);
for (let k = 0; k < NSR; k++) SR.push([-250 + k * 23 + hash2(k, 2) * 6, hash2(k, 9) * 700, 170 + hash2(k, 4) * 120, 15 + hash2(k, 6) * 5, hash2(k * 5, 13) * .8]);
for (let k = 0; k < NCI; k++) CI.push([hash2(k, 31) * 700, hash2(k, 33) * 640 - 240, 60 + hash2(k, 34) * 90, hash2(k * 3, 35)]);
{ let n = 0; const g = v => new THREE.Color().setScalar(v);
  for (let k = 0; k < NCU * 4; k++) clouds.setColorAt(n++, g(.94 + .06 * hash2(k, 8))); for (let k = 0; k < NSR; k++) clouds.setColorAt(n++, g(.76 + .1 * hash2(k, 8)));
  for (let k = 0; k < NS; k++) clouds.setColorAt(n++, g(.8 + .2 * hash2(k, 8))); for (let k = 0; k < NCB * 5; k++) clouds.setColorAt(n++, g(k % 5 < 2 ? .86 : 1));
  for (let k = 0; k < NCI * 2 + NAC + NCT; k++) cirr.setColorAt(k, g(1)); }
const WARM = [.15, .55, .8, 1, 1, 1, .8, .45, .1, 0, 0, 0], CIR = [.5, .6, .5, .35, .2, .2, .55, .6, .35, .15, .15, .3], ACU = [.2, .2, .1, 0, 0, .1, .5, .6, .3, .2, .2, .2];
function drawClouds(time) {
  const m = E.m, ck = E.clock % 24, warm = WARM[m], cold = 1 - Math.min(1, warm * 1.6), day = sst(9.5, 13, ck) * (1 - sst(17.5, 20.5, ck));
  const cuA = cl(warm * (.2 + .8 * day) * (.45 + 1.1 * E.oc) + E.storm * .5, 0, 1), stA = cl((cold + (1 - cold) * sst(.55, .85, E.oc)) * E.oc * 1.5 + E.bz + E.snow * .6 + (1 - warm) * E.rain, 0, 1);
  const ciA = CIR[m] * (1 - stA) * (1 - E.storm), acA = ACU[m] * (1 - stA) * (1 - .6 * day), ctA = E.oc < .35 && (m === 1 || m === 2 || (m >= 6 && m <= 8)) ? 1 : 0, wx = time * (1.2 + E.wind * 2.5), wrap = x => (x % 700 + 700) % 700 - 260;
  let n = 0;
  for (let k = 0; k < NCU; k++) { const c = CU[k], s = sst(c[4] - .08, c[4] + .08, cuA * 1.05), x = wrap(c[0] + wx), hg = (3.5 + 6 * c[5]) * (.55 + .6 * day + E.storm), w = c[2], d = c[3];
    M4.makeScale(w * s, 2.4 * s, d * s); M4.setPosition(x, 99.2, c[1]); clouds.setMatrixAt(n++, M4);
    M4.makeScale(w * .74 * s, hg * .5 * s, d * .76 * s); M4.setPosition(x + w * .05, 100.4 + hg * .25 * s, c[1]); clouds.setMatrixAt(n++, M4);
    M4.makeScale(w * .46 * s, hg * .5 * s, d * .5 * s); M4.setPosition(x - w * .1, 100.4 + hg * .7 * s, c[1] + d * .08); clouds.setMatrixAt(n++, M4);
    M4.makeScale(w * .24 * s, hg * .34 * s, d * .28 * s); M4.setPosition(x + w * .14, 100.4 + hg * 1.05 * s, c[1] - d * .1); clouds.setMatrixAt(n++, M4); }
  for (let k = 0; k < NSR; k++) { const c = SR[k], s = sst(c[4] - .1, c[4] + .1, stA * 1.1); M4.makeScale(c[2] * s, 3.2 * s, c[3] * (.7 + .8 * stA) * s); M4.setPosition(wrap(c[1] + wx * .6), 90 + (k % 3) * 1.5, c[0]); clouds.setMatrixAt(n++, M4); }
  const adv = lerp(-170, 70, sst(.36, .56, E.m === 3 ? E.p : 0)), st = E.storm;
  for (let k = 0; k < NS; k++) { M4.makeScale(46 * st, 12 * st, 30 * st); M4.setPosition(adv + (k % 2) * 34 + hash2(k, 21) * 8, 66 + (k % 3) * 5, -70 + k * 24); clouds.setMatrixAt(n++, M4); }
  for (let k = 0; k < NCB; k++) { const x = adv - 26 + k * 9, z = -30 + k * 105;
    M4.makeScale(36 * st, 62 * st, 32 * st); M4.setPosition(x, 108, z); clouds.setMatrixAt(n++, M4); M4.makeScale(27 * st, 50 * st, 24 * st); M4.setPosition(x + 3, 162, z + 2); clouds.setMatrixAt(n++, M4);
    M4.makeScale(120 * st, 9 * st, 78 * st); M4.setPosition(x + 30, 191, z); clouds.setMatrixAt(n++, M4); M4.makeScale(76 * st, 7 * st, 50 * st); M4.setPosition(x + 62, 198, z + 4); clouds.setMatrixAt(n++, M4);
    M4.makeScale(15 * st, 11 * st, 13 * st); M4.setPosition(x + 2, 201, z); clouds.setMatrixAt(n++, M4); }
  clouds.instanceMatrix.needsUpdate = true; n = 0;
  for (let k = 0; k < NCI; k++) { const c = CI[k], s = sst(c[3] - .1, c[3] + .1, ciA * 1.1), x = wrap(c[0] + wx * .3);     // mares' tails: a long thread with a hook at one end
    M4.makeScale(c[2] * s, .5 * s, 2.2 * s); M4.setPosition(x, 186, c[1]); cirr.setMatrixAt(n++, M4); M4.makeScale(c[2] * .2 * s, .5 * s, 1.7 * s); M4.setPosition(x - c[2] * .52, 188.5, c[1] + 4); cirr.setMatrixAt(n++, M4); }
  const ax = wrap(120 + wx * .45), as = sst(.02, .25, acA);
  for (let k = 0; k < NAC; k++) { const gi = k % 12, gj = k / 12 | 0, s = as * (.7 + .5 * hash2(k, 71)); M4.makeScale(8 * s, 1.4 * s, 6.5 * s); M4.setPosition(ax + gi * 12.5 + (gj % 2) * 6 + (hash2(k, 72) - .5) * 7, 150 + (hash2(k, 74) - .5) * 2, -60 + gj * 11.5 + Math.sin(gi * .7) * 3 + (hash2(k, 73) - .5) * 6); cirr.setMatrixAt(n++, M4); }   // a mackerel sky: small tiles in ranks
  for (let k = 0; k < NCT; k++) { M4.makeScale(560 * ctA, .8 * ctA, 1.5 * ctA); M4.setPosition(60 + k * 40, 208 + k * 3, -120 + k * 150); cirr.setMatrixAt(n++, M4); }
  cirr.instanceMatrix.needsUpdate = true;
  let c = mix([1, 1, 1], [.6, .62, .66], cl(E.oc * .7 + stA * .2, 0, 1)); c = mix(c, [.24, .26, .31], E.storm * .8); c = mix(c, [1, .7, .52], E.tw * .6 * (1 - E.oc));
  const dl = .12 + .88 * sst(-8, 6, E.elev), up = 1 - sst(70, 100, camera.position.y), t2 = E.tw * (1 - E.oc); clouds.material.color.setRGB(c[0] * dl, c[1] * dl, c[2] * dl);
  clouds.material.opacity = .93 * up; clouds.visible = up > .02;
  cirr.material.color.setRGB(Math.min(1, dl + t2 * .3), Math.min(1, dl * .97 + t2 * .1), dl * .98); cirr.material.opacity = .5 * (1 - E.oc * .8) * (.4 + .6 * up);
}

// ---------- stars (they turn about the pole), with the Pleiades and the grey patch in Andromeda
const starG = new THREE.BufferGeometry(), NST = 1500, sp = new Float32Array(NST * 3), ss = new Float32Array(NST);
for (let k = 0; k < NST; k++) { const u = hash2(k, 31) * 2 - 1, a = hash2(k, 32) * 6.283, r = Math.sqrt(1 - u * u); sp[k * 3] = r * Math.cos(a) * 1000; sp[k * 3 + 1] = u * 1000; sp[k * 3 + 2] = r * Math.sin(a) * 1000; ss[k] = 1 + 2.6 * Math.pow(hash2(k, 33), 6); }
const POLE = new V3(0, Math.sin(LAT), -Math.cos(LAT)), starQ = T => new THREE.Quaternion().setFromAxisAngle(POLE, -(clockOf(T % 1) / 24 + T / 12) * 2 * Math.PI);
{ // place the two named objects so they stand high on a November evening
  const q0 = starQ(8.79).invert(), put = (k, dir, size) => { const v = dir.clone().normalize().applyQuaternion(q0); sp[k * 3] = v.x * 1000; sp[k * 3 + 1] = v.y * 1000; sp[k * 3 + 2] = v.z * 1000; ss[k] = size; };
  for (let q = 0; q < 7; q++) put(q, new V3(.35 + (hash2(q, 41) - .5) * .04, .55 + (hash2(q, 42) - .5) * .04, -.76 + (hash2(q, 43) - .5) * .04), 2.3);
  put(7, new V3(-.1, .72, -.7), 7.5); }
starG.setAttribute('position', new THREE.BufferAttribute(sp, 3)); starG.setAttribute('size', new THREE.BufferAttribute(ss, 1));
const starU = { uA: { value: 0 }, uPx: { value: 1 } };
const stars = new THREE.Points(starG, new THREE.ShaderMaterial({ uniforms: starU, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending,
  vertexShader: 'attribute float size; uniform float uPx; varying float vS; void main(){ vS=size; gl_PointSize=size*uPx; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: 'uniform float uA; varying float vS; void main(){ float d=length(gl_PointCoord-.5); float a=smoothstep(.5,.05,d); float dim=vS>5.?.22:1.; gl_FragColor=vec4(vec3(.95,.97,1.)*a*uA*dim,1.); }' }));
stars.frustumCulled = false; stars.renderOrder = -8; scene.add(stars);

// (Gemini Neon, sky round 1) 卡洛威's low-orbit satellites: sunlit points crossing after dusk and before dawn, a fresh launch train some nights
// --- Calloway's LEO constellation + post-launch train ---
const SAT_BG = 110, SAT_TR = 32, SAT_N = SAT_BG + SAT_TR;
const satPos = new Float32Array(SAT_N * 3); // dummy; real pos computed in VS
const satC   = new Float32Array(SAT_N * 3); // closest-approach unit vector
const satT   = new Float32Array(SAT_N * 3); // along-track unit vector
const satOrb = new Float32Array(SAT_N * 4); // rho, speed(rad/s), phase0, halfSpan
const satSty = new Float32Array(SAT_N * 4); // size, brightness, isTrain, faintCutoff

const _setSatPlane = (i, az, beta) => {
  const tx = Math.sin(az), tz = Math.cos(az);
  const bx = tz, bz = -tx; // y x t
  const cb = Math.cos(beta), sb = Math.sin(beta);
  satC[i * 3]     = sb * bx;
  satC[i * 3 + 1] = cb;
  satC[i * 3 + 2] = sb * bz;
  satT[i * 3]     = tx;
  satT[i * 3 + 1] = 0;
  satT[i * 3 + 2] = tz;
};

// Background 550 km shell (75% ~53 deg inclined SW->NE / NW->SE, 25% ~97 deg polar)
for (let i = 0; i < SAT_BG; i++) {
  const r0 = hash2(i + 1.3, 17.1), r1 = hash2(i + 2.7, 31.7);
  const r2 = hash2(i + 5.1, 47.3), r3 = hash2(i + 9.4, 61.9);
  let az;
  if (r0 < 0.375)      az =  0.91 + (r1 - 0.5) * 0.28; // SW -> NE (~52 deg)
  else if (r0 < 0.75)  az =  2.23 + (r1 - 0.5) * 0.28; // NW -> SE (~128 deg)
  else                 az = (r1 < 0.5 ? 0.12 : 3.26) + (r2 - 0.5) * 0.18; // polar
  const beta = (hash2(i + 13.1, 73.3) - 0.5) * 0.64;   // +-0.32 rad (~12..90 deg peak el)
  _setSatPlane(i, az, beta);

  const spd = 0.00125 + r2 * 0.00055; // ~1.4x real 550 km angular rate
  satOrb.set([1.0863, spd, r3 * 0.90, 0.45], i * 4);
  const mag = hash2(i + 21.7, 89.1);  // 0 = faintest (~mag 6), 1 = brightest (~mag 3.5)
  satSty.set([1.45 + mag * 1.15, 0.22 + mag * 0.48, 0.0, 0.15 + (1 - mag) * 0.55], i * 4);
}

// Post-launch train (340 km, SW -> NE, ~40 deg peak elevation)
const TRAIN_AZ = 0.88, TRAIN_BETA = 0.06;
for (let k = 0; k < SAT_TR; k++) {
  const i = SAT_BG + k;
  _setSatPlane(i, TRAIN_AZ, TRAIN_BETA);
  const jitter = (hash2(k + 3.1, 101.3) - 0.5) * 0.00018;
  satOrb.set([1.0534, 0.0023, k * 0.0014 + jitter, 0.34], i * 4);
  const glint = 0.78 + hash2(k + 7.7, 113.9) * 0.22;
  satSty.set([2.35 + glint * 0.65, 0.78 * glint, 1.0, 0.05], i * 4);
}

const satGeo = new THREE.BufferGeometry();
satGeo.setAttribute('position', new THREE.BufferAttribute(satPos, 3));
satGeo.setAttribute('aC',       new THREE.BufferAttribute(satC, 3));
satGeo.setAttribute('aT',       new THREE.BufferAttribute(satT, 3));
satGeo.setAttribute('aOrb',     new THREE.BufferAttribute(satOrb, 4));
satGeo.setAttribute('aStyle',   new THREE.BufferAttribute(satSty, 4));

const satU = {
  uTime:     { value: 0 },
  uTrainT:   { value: 0 },
  uTrainOn:  { value: 0 },
  uSunDir:   { value: new V3(0, -1, 0) },
  uMoonDir:  { value: new V3(0, -1, 0) },
  uMoonWash: { value: 0 },
  uHaze:     { value: 0 },
  uA:        { value: 0 },
  uPx:       { value: 1 }
};

const satMat = new THREE.ShaderMaterial({
  uniforms: satU,
  transparent: true,
  depthWrite: false,
  fog: false,
  blending: THREE.AdditiveBlending,
  vertexShader: `
    attribute vec3 aC, aT;
    attribute vec4 aOrb, aStyle;
    uniform float uTime, uTrainT, uTrainOn, uMoonWash, uHaze, uA, uPx;
    uniform vec3 uSunDir, uMoonDir;
    varying float vA;
    varying vec3 vCol;
    void main() {
      float isTr = aStyle.z;
      float span = 2.0 * aOrb.w;
      float u = isTr > 0.5
        ? mod(uTrainT * aOrb.y - aOrb.z + aOrb.w, span) - aOrb.w
        : mod(aOrb.z + uTime * aOrb.y, span) - aOrb.w;

      // Geocentric position (in units of Earth radius) and local line-of-sight
      vec3 p = aOrb.x * (cos(u) * aC + sin(u) * aT);
      vec3 v = p - vec3(0.0, 1.0, 0.0);
      float slant = length(v);
      vec3 d = v / slant;

      // Horizon & haze extinction
      float elFade = smoothstep(0.04, 0.20 + 0.24 * uHaze, d.y);

      // Exact cylindrical Earth-shadow test with soft penumbra
      float sunDot = dot(p, uSunDir);
      float perp = sqrt(max(0.0, dot(p, p) - sunDot * sunDot));
      float lit = sunDot > 0.0 ? 1.0 : smoothstep(0.985, 1.015, perp);

      // Slant-range dimming + moonlight washout & local lunar glare
      float distAtt = clamp(0.11 / max(slant, 0.05), 0.35, 1.25);
      float moonCut = 1.0 - smoothstep(0.0, 0.85, uMoonWash * (0.45 + aStyle.w));
      float moonGlare = 1.0 - uMoonWash * smoothstep(0.88, 0.995, dot(d, uMoonDir));

      float trGate = mix(1.0, uTrainOn, isTr);
      vA = uA * trGate * aStyle.y * elFade * lit * distAtt * moonCut * moonGlare;
      vCol = mix(vec3(1.0, 0.72, 0.45), vec3(0.94, 0.96, 1.0), lit);

      vec4 mv = modelViewMatrix * vec4(d * 995.0, 1.0);
      gl_Position = projectionMatrix * mv;
      gl_PointSize = clamp(aStyle.x * uPx * (0.85 + 0.3 * distAtt), 1.0, 7.0) * step(0.004, vA);
    }
  `,
  fragmentShader: `
    varying float vA;
    varying vec3 vCol;
    void main() {
      if (vA < 0.004) discard;
      float r = length(gl_PointCoord - 0.5) * 2.0;
      if (r > 1.0) discard;
      float core = exp(-r * r * 4.5);
      gl_FragColor = vec4(vCol, vA * core);
    }
  `
});

const sats = new THREE.Points(satGeo, satMat);
sats.frustumCulled = false;
scene.add(sats);
if (LF.outlineSkip) LF.outlineSkip.push(sats);

let _satWasDark = false, _satDarkT0 = 0;


// ---------- rain, snow and falling leaves: points that fall in a box around what you are looking at
function fall(n, kindId, P) {
  const g = new THREE.BufferGeometry(), p = new Float32Array(n * 3), sd = new Float32Array(n), cc = new Float32Array(n * 3), LC = [0xd9432b, 0xe8a52e, 0x9c4a2c, 0xe6bf3a, 0xb9954a].map(C);
  for (let k = 0; k < n; k++) { p[k * 3] = hash2(k, 51 + kindId); p[k * 3 + 1] = hash2(k, 52 + kindId); p[k * 3 + 2] = hash2(k, 53 + kindId); sd[k] = hash2(k, 54); const c = LC[k % 5]; cc[k * 3] = c[0]; cc[k * 3 + 1] = c[1]; cc[k * 3 + 2] = c[2]; }
  if (P) { p.set(P.pos); cc.set(P.col); }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('seed', new THREE.BufferAttribute(sd, 1)); g.setAttribute('aCol', new THREE.BufferAttribute(cc, 3));
  const u = { uT: { value: 0 }, uFall: { value: 1 }, uWind: { value: 0 }, uSize: { value: 1 }, uPx: { value: 1 }, uC: { value: new V3() }, uBox: { value: new V3(170, 80, 170) }, uCol: { value: new THREE.Color() }, uA: { value: 1 }, uKind: { value: kindId } };
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, fog: false,
    vertexShader: 'attribute float seed; attribute vec3 aCol; uniform float uT,uFall,uWind,uSize,uPx,uKind; uniform vec3 uC,uBox; varying vec3 vC; varying float vSd; varying float vF; void main(){ vec3 p=position; float sp=.75+.5*seed; vSd=seed; if(uKind<2.5){ p.y=fract(p.y-uT*uFall*sp); p.x=fract(p.x+uT*uWind*sp+ (uKind>.5? sin(uT*(1.+seed)+seed*40.)*.012:0.)); p.z=fract(p.z+(uKind>.5? cos(uT*(.8+seed)+seed*17.)*.012:0.)); p=(p-.5)*uBox+uC; } vC=aCol; vec4 mv=modelViewMatrix*vec4(p,1.); vF=uKind<1.5?smoothstep(2.5,9.,-mv.z):1.; gl_PointSize=clamp(uSize*uPx/-mv.z,1.,uKind<.5?64.:40.); gl_Position=projectionMatrix*mv; }',
    fragmentShader: 'uniform vec3 uCol; uniform float uA,uKind,uT; varying vec3 vC; varying float vSd; varying float vF; void main(){ vec2 c=gl_PointCoord-.5; float a; vec3 col=uCol; if(uKind<.5){ a=smoothstep(.035,.0,abs(c.x))*smoothstep(.5,.1,abs(c.y)); } else if(uKind<1.5){ a=smoothstep(.5,.15,length(c)); } else { float an=vSd*40.+(uKind<2.5?uT*(1.2+vSd*2.):0.); vec2 q=mat2(cos(an),-sin(an),sin(an),cos(an))*c*2.; float th=atan(q.x,q.y); float r=length(q); float sh; if(vC.g>.7) sh=step(abs(th),1.2)*(.96-.1*cos(th*9.)); else if(vC.r<.78) sh=(.6+.13*cos(th*7.))*(.72+.28*abs(cos(th))); else sh=.48+.5*pow(abs(cos(th*2.5)),.8); a=max(step(r,sh),step(abs(q.x),.07)*step(q.y,-.15)*step(-.98,q.y)); col=vC*uCol*(1.-.22*step(abs(q.x),.05)*step(r,sh)); } gl_FragColor=vec4(col,a*uA*vF); }' }));
  m.frustumCulled = false; scene.add(m); return m;
}
const rainP = fall(2600, 0), snowP = fall(3200, 1), leafP = fall(700, 2), gleafP = LF.groundLeaves ? fall(LF.groundLeaves.n, 3, LF.groundLeaves) : null;

// ---------- drawing layers for the small things that move: boxes, lights, smoke
const MAXM = 4600, mobs = new THREE.InstancedMesh(box, LF.patchLambert(new THREE.MeshLambertMaterial()), MAXM); mobs.castShadow = true; mobs.frustumCulled = false;
mobs.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mobs.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAXM * 3), 3); mobs.instanceColor.setUsage(THREE.DynamicDrawUsage); scene.add(mobs); LF.mobs = mobs;
const Eu = new THREE.Euler(), Qn = new THREE.Quaternion(), Pv = new V3(), Sv = new V3();
const M = LF.M = { n: 0, box(x, y, z, sx, sy, sz, c, ry, rx, rz) {
  if (M.n >= MAXM) return; const a = mobs.instanceMatrix.array, o = M.n * 16;
  if (ry || rx || rz) { Eu.set(rx || 0, ry || 0, rz || 0, 'YXZ'); Qn.setFromEuler(Eu); M4.compose(Pv.set(x, y, z), Qn, Sv.set(sx, sy, sz)); M4.toArray(a, o); }
  else { a[o] = sx; a[o + 1] = a[o + 2] = a[o + 3] = a[o + 4] = 0; a[o + 5] = sy; a[o + 6] = a[o + 7] = a[o + 8] = a[o + 9] = 0; a[o + 10] = sz; a[o + 11] = 0; a[o + 12] = x; a[o + 13] = y; a[o + 14] = z; a[o + 15] = 1; }
  const ca = mobs.instanceColor.array; ca[M.n * 3] = c[0]; ca[M.n * 3 + 1] = c[1]; ca[M.n * 3 + 2] = c[2]; M.n++; } };
function layer(max, additive) {
  const g = new THREE.BufferGeometry(), p = new Float32Array(max * 3), c = new Float32Array(max * 4), s = new Float32Array(max);
  g.setAttribute('position', new THREE.BufferAttribute(p, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('aCol', new THREE.BufferAttribute(c, 4).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('size', new THREE.BufferAttribute(s, 1).setUsage(THREE.DynamicDrawUsage));
  const u = { uPx: { value: 1 } };
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, fog: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    vertexShader: 'attribute vec4 aCol; attribute float size; uniform float uPx; varying vec4 vC; void main(){ vC=aCol; vec4 mv=modelViewMatrix*vec4(position,1.); gl_PointSize=clamp(size*uPx/-mv.z,1.5,90.); gl_Position=projectionMatrix*mv; }',
    fragmentShader: additive ? 'varying vec4 vC; void main(){ float d=length(gl_PointCoord-.5); float a=smoothstep(.5,.0,d); gl_FragColor=vec4(vC.rgb*a*a*vC.a,1.); }' : 'varying vec4 vC; void main(){ float d=length(gl_PointCoord-.5); float a=smoothstep(.5,.12,d); gl_FragColor=vec4(vC.rgb,a*vC.a); }' }));
  m.frustumCulled = false; scene.add(m);
  const L = { n: 0, m: m, u: u, pt(x, y, z, size, r, gg, b, al) { if (L.n >= max) return; const k = L.n++; p[k * 3] = x; p[k * 3 + 1] = y; p[k * 3 + 2] = z; c[k * 4] = r; c[k * 4 + 1] = gg; c[k * 4 + 2] = b; c[k * 4 + 3] = al === undefined ? 1 : al; s[k] = size; },
    end() { g.setDrawRange(0, L.n); g.attributes.position.needsUpdate = true; g.attributes.aCol.needsUpdate = true; g.attributes.size.needsUpdate = true; } };
  return L;
}
const Sm = LF.Sm = layer(900, false), G = LF.G = layer(3600, true);
// lightning bolt and the red curtain of an aurora
const boltG = new THREE.BufferGeometry(); boltG.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12 * 3), 3));
const bolt = new THREE.Line(boltG, new THREE.LineBasicMaterial({ color: 0xf4f6ff, fog: false })); bolt.frustumCulled = false; bolt.visible = false; scene.add(bolt);
LF.strike = function (x, z, seedv) { const a = boltG.attributes.position.array; for (let k = 0; k < 12; k++) { const t = k / 11; a[k * 3] = x + (hash2(k, seedv) - .5) * 14 * (1 - t) + t * 0; a[k * 3 + 1] = lerp(68, LF.gy(x, z), t); a[k * 3 + 2] = z + (hash2(k + 9, seedv) - .5) * 14 * (1 - t); } boltG.attributes.position.needsUpdate = true; };
LF.bolt = bolt; LF.flash = 0;
const auU = { uA: { value: 0 }, uT: { value: 0 } };
const aurora = new THREE.Mesh(new THREE.PlaneGeometry(900, 150, 60, 1), new THREE.ShaderMaterial({ uniforms: auU, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
  vertexShader: 'uniform float uT; varying vec2 vU; void main(){ vU=uv; vec3 p=position; p.z+=sin(p.x*.012+uT*.25)*40.+sin(p.x*.031-uT*.17)*14.; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }',
  fragmentShader: 'uniform float uA,uT; varying vec2 vU; void main(){ float b=.55+.45*sin(vU.x*46.+uT*.5+sin(vU.x*9.-uT*.2)*3.); float v=smoothstep(0.,.25,vU.y)*smoothstep(1.,.3,vU.y); vec3 c=mix(vec3(.85,.12,.2),vec3(.9,.35,.5),vU.y); gl_FragColor=vec4(c*b*v*uA*.55,1.); }' }));
aurora.position.set(88, 110, -520); aurora.frustumCulled = false; aurora.renderOrder = -7; scene.add(aurora); LF.auroraU = auU;

// ---------- apply the environment to the scene each frame
LF.skyHide = [dome, sunS, moonS, stars, sats];
if (LF.outlineSkip) LF.outlineSkip.push(dome, sunS, moonS, clouds, cirr, stars, aurora, bolt, rainP, snowP, leafP, gleafP, Sm.m, G.m);   // (style round 7) no ink lines round sky, weather or glow
const tmpC = new THREE.Color();
LF.applyEnv = function (time, target, pxScale) {
  const mk = E.moonUp * E.moonLit, sI = E.sunI, mI = (.14 + .13 * mk) * E.night * (1 - .6 * E.oc), useSun = sI >= mI * .9;
  if (useSun) E.lightDir.copy(E.sunDir); else { mv.set(E.moonDir.x, Math.max(.28, E.moonDir.y), E.moonDir.z).normalize(); E.lightDir.set(-.35, .8, .45).normalize().lerp(mv, sst(0, .12, mk)).normalize(); }
  sun.target.position.set(target.x, 0, target.z); sun.position.set(target.x + E.lightDir.x * 320, E.lightDir.y * 320, target.z + E.lightDir.z * 320);
  if (useSun) { sun.color.setRGB(E.sunCol[0], E.sunCol[1], E.sunCol[2]); sun.intensity = sI * 1.02; } else { sun.color.setRGB(.62, .72, 1); sun.intensity = mI; }
  hemi.color.setRGB(lerp(E.top[0], E.hor[0], .6) * .6 + .4 * E.dayl + .1, lerp(E.top[1], E.hor[1], .6) * .6 + .4 * E.dayl + .12, lerp(E.top[2], E.hor[2], .6) * .6 + .4 * E.dayl + .2);
  hemi.groundColor.setRGB(.3 + .25 * E.S, .27 + .26 * E.S, .23 + .3 * E.S);
  hemi.intensity = lerp(.36, .6, E.dayl) + .1 * E.oc * E.dayl + .08 * E.S * E.dayl + .07 * E.fogLift + LF.flash * 1.6;
  if (E.coolMorn > .01) hemi.groundColor.lerp(_hemiCool, E.coolMorn * .42);   // (Gemini weather r3) cool blue shadow before sunrise
  if (E.fogLift > .01) hemi.color.lerp(_hemiWarm, E.fogLift * .34);   // and warm when the valley fog lifts
  skyU.top.value.setRGB(E.top[0], E.top[1], E.top[2]); skyU.hor.value.setRGB(E.hor[0], E.hor[1], E.hor[2]); skyU.sunDir.value.copy(E.sunDir); skyU.sunCol.value.setRGB(E.sunCol[0], E.sunCol[1], E.sunCol[2]); skyU.glow.value = sst(-8, 4, E.elev) * (1 - E.oc * .8); skyU.tw.value = E.tw * (1 - E.oc * .7); skyU.dayl.value = E.dayl;
  dome.position.copy(camera.position);
  // (Gemini weather r3) inside a pool of valley fog the world closes in and goes white
  const fa = Math.max(E.fog, E.haze * .5, E.rain * .55, E.snow * .65);
  const fpE = LF.act && LF.fp, inPool = fpE ? LF.fogAt(LF.fp[0], LF.fp[1], LF.fp[2], E) : LF.fogAt(camera.position.x, camera.position.y, camera.position.z, E);   // (integration) LF.fp is [eye x, y, z, look x, y, z]
  // Luminous fog colour: never darker than E.hor; cool grey-blue pre-dawn, warm white once sun is up
  const wF = sst(-1, 10, E.elev) * (1 - E.oc * .5);
  const horMax = Math.max(E.hor[0], E.hor[1], E.hor[2]);
  const lumF = Math.max(horMax * 1.16, lerp(.18, .92, sst(-16, 4, E.elev)));
  const fR = Math.max(E.hor[0] * 1.05, cl(lerp(.78, 1.00, wF) * lumF, 0, .98));
  const fG = Math.max(E.hor[1] * 1.05, cl(lerp(.84, .96, wF) * lumF, 0, .97));
  const fB = Math.max(E.hor[2] * 1.08, cl(lerp(.95, .89, wF) * lumF, 0, .98));
  LF.fogCol[0] = fR; LF.fogCol[1] = fG; LF.fogCol[2] = fB;
  _fogTint.setRGB(fR, fG, fB);
  scene.fog.color.setRGB(E.hor[0], E.hor[1], E.hor[2]).lerp(_fogTint, Math.max(inPool * .92, E.vfog * .35));
  scene.fog.near = lerp(lerp(300, 12, fa), 2.5, inPool);
  scene.fog.far = lerp(lerp(1050, 170, fa), 30, inPool);
  if (LF.applyPaintFog) LF.applyPaintFog(scene, E.dayl);   // (style round 7) the fog takes the paper's tone
  sunS.position.copy(camera.position).addScaledVector(E.sunDir, 1000); sunS.material.color.setRGB(E.sunCol[0], E.sunCol[1] * (1 - E.haze * .35), E.sunCol[2] * (1 - E.haze * .6)); sunS.material.opacity = (1 - E.oc * .85) * (1 - E.fog); sunS.visible = E.sunDir.y > -.05;
  moonS.position.copy(camera.position).addScaledVector(E.moonDir, 1000); moonS.lookAt(camera.position); moonU.L.value.copy(E.moonSun); moonU.a.value = E.moonUp * (1 - E.oc * .8) * (1 - E.fog) * lerp(.3, 1, E.night); moonS.visible = moonU.a.value > .01;
  drawClouds(time);
  stars.position.copy(camera.position); stars.quaternion.copy(starQ(E.T)); starU.uA.value = E.night * (1 - E.oc * .9) * (1 - E.fog) * (1 + .9 * (LF.dark || 0)); starU.uPx.value = pxScale / 270; stars.visible = E.night > .02;
  { // (sky round 1) Calloway's satellites
  const satNow = performance.now() * 0.001;
  const isDark = (LF.dark || 0) > 0.5;
  if (isDark && !_satWasDark) _satDarkT0 = satNow;
  _satWasDark = isDark;
  
  const mIdx = Math.floor(((E.T % 12) + 12) % 12); // 0=Mar .. 8=Nov
  const trainOn = isDark || mIdx === 2 || mIdx === 5 || mIdx === 8 ? 1 : 0;
  
  // In LF.dark, clamp effective sun depression to ~-14 deg so shadow fade-outs happen overhead
  satU.uSunDir.value.copy(E.sunDir);
  if (isDark && satU.uSunDir.value.y < -0.24) {
    const s = satU.uSunDir.value;
    const h = Math.hypot(s.x, s.z) || 1;
    const k = Math.sqrt(1 - 0.24 * 0.24) / h;
    s.set(s.x * k, -0.24, s.z * k);
  }
  
  satU.uTime.value     = satNow;
  satU.uTrainT.value   = isDark ? (satNow - _satDarkT0 - 0.08 / 0.0023) : satNow;
  satU.uTrainOn.value  = trainOn;
  satU.uMoonDir.value.copy(E.moonDir);
  satU.uMoonWash.value = E.moonUp * E.moonLit * 0.65;
  satU.uHaze.value     = E.haze;
  satU.uA.value        = E.night * (1 - E.oc * 0.95) * (1 - E.fog) * (1 - E.haze * 0.4) * (1 + 0.85 * (LF.dark || 0));
  satU.uPx.value       = pxScale / 270;
  sats.position.copy(camera.position);
  sats.visible         = E.night > 0.05 && satU.uA.value > 0.005;
  }
  if (gleafP) { const T = E.T, la = (sst(7.45, 8.2, T) * (1 - .7 * sst(9.6, 11.5, T)) + (T < 1.4 ? (1 - sst(0, 1.4, T)) * .35 : 0)) * (1 - sst(.15, .5, E.S)), gu = gleafP.material.uniforms; gleafP.visible = la > .02; gu.uSize.value = .62; gu.uPx.value = pxScale; gu.uA.value = Math.min(1, la * 1.3); { const lt = .3 + .7 * E.dayl, ag = T < 2 ? 1 : sst(8.4, 9.3, T); gu.uCol.value.setRGB(lt * (1 - .3 * ag), lt * (1 - .48 * ag), lt * (1 - .5 * ag)); } }   // the fallen leaves brown as winter comes
  // precipitation
  const uc = [target.x, 40, target.z];
  let u = rainP.material.uniforms; rainP.visible = E.rain > .01; rainP.geometry.setDrawRange(0, Math.floor(2600 * E.rain)); u.uT.value = time; u.uFall.value = 2.2; u.uWind.value = .25 * E.wind; u.uSize.value = 4.2; u.uPx.value = pxScale; u.uC.value.set(uc[0], uc[1], uc[2]); u.uCol.value.setRGB(.75 * (.3 + .7 * E.dayl), .8 * (.3 + .7 * E.dayl), .9 * (.3 + .7 * E.dayl)); u.uA.value = .5;
  u = snowP.material.uniforms; snowP.visible = E.snow > .01; snowP.geometry.setDrawRange(0, Math.floor(3200 * E.snow)); u.uT.value = time; u.uFall.value = .22 + .2 * E.bz; u.uWind.value = .1 * E.wind + .35 * E.bz; u.uSize.value = .7 + .5 * E.bz; u.uPx.value = pxScale; u.uC.value.set(uc[0], uc[1], uc[2]); const sb = .35 + .65 * E.dayl; u.uCol.value.setRGB(sb, sb, sb * 1.03); u.uA.value = .9;
  const lfall = LF.leafFall(E.T); u = leafP.material.uniforms; leafP.visible = lfall > .01; leafP.geometry.setDrawRange(0, Math.floor(700 * lfall)); u.uT.value = time; u.uFall.value = .1; u.uWind.value = .05; u.uSize.value = .95; u.uPx.value = pxScale; u.uBox.value.set(150, 26, 150); u.uC.value.set(target.x, LF.gy(target.x, target.z) + 11, target.z); const lb = .25 + .75 * E.dayl; u.uCol.value.setRGB(lb, lb, lb); u.uA.value = .95;
  G.u.uPx.value = pxScale; Sm.u.uPx.value = pxScale; auU.uT.value = time;
};
LF.beginLayers = () => { M.n = 0; G.n = 0; Sm.n = 0; };
LF.endLayers = () => { mobs.count = M.n; mobs.instanceMatrix.needsUpdate = true; mobs.instanceColor.needsUpdate = true; G.end(); Sm.end(); };
})();
