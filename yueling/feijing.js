// feijing.js — Calloway's 飞镜 (programmable metasurface flying mirror), designed and written by Gemini Neon (sky round 1; 调镜 round, 3 Dec 2026).
// Autumn nights (October, November): unfolds panel by panel, steers its telephoto reflection to the town near the viewer
// (or to LF.feijing.aim during 观星), and boosts night lights so the reflection reads through the painting styles.
(function () {
  const V3 = THREE.Vector3, M4 = THREE.Matrix4;

  // 6-sector, 2-ring foldable hexagonal sail (center + inner ring + outer Z-fold ring)
  function buildSailGeo(R) {
    const r0 = R * 0.38, r1 = R * 0.72, r2 = R;
    const pos = [], sec = [], ring = [], st = [], crease = [];
    const pushV = (k, rg, s, t, cr) => {
      const a = (k * Math.PI) / 3;
      const rx = Math.cos(a), ry = Math.sin(a);
      const tx = -ry, ty = rx;
      pos.push(s * rx + t * tx, s * ry + t * ty, 0);
      sec.push(k);
      ring.push(rg);
      st.push(s, t);
      crease.push(cr);
    };
    const pushTri = (k, rg, a, b, c) => {
      pushV(k, rg, a[0], a[1], a[2]);
      pushV(k, rg, b[0], b[1], b[2]);
      pushV(k, rg, c[0], c[1], c[2]);
    };
    const pushQuad = (k, rg, a, b, c, d) => {
      pushTri(k, rg, a, b, c);
      pushTri(k, rg, a, c, d);
    };

    const tan30 = Math.tan(Math.PI / 6);
    const w0 = r0 * tan30, w1 = r1 * tan30, w2 = r2 * tan30;
    for (let k = 0; k < 6; k++) {
      pushTri(k, 0, [0, 0, 0], [r0, -w0, 1], [r0, w0, 1]);
      pushQuad(k, 1, [r0, -w0, 1], [r1, -w1, 1], [r1, w1, 1], [r0, w0, 1]);
      pushQuad(k, 2, [r1, -w1, 1], [r2, -w2, 0.75], [r2, w2, 0.75], [r1, w1, 1]);
    }

    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('aSec', new THREE.Float32BufferAttribute(sec, 1));
    g.setAttribute('aRing', new THREE.Float32BufferAttribute(ring, 1));
    g.setAttribute('aST', new THREE.Float32BufferAttribute(st, 2));
    g.setAttribute('aCrease', new THREE.Float32BufferAttribute(crease, 1));
    g.boundingSphere = new THREE.Sphere(new V3(), R * 1.2);
    return g;
  }

  const DIST = 260;
  const RADIUS = 18.0; // free sky: ~4.5–5° apparent width on a phone; scaled down in the eyepiece to fill ~65% of the mask

  function makeRT(size) {
    const t = new THREE.WebGLRenderTarget(size, size, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBFormat,
      stencilBuffer: false,
      depthBuffer: true
    });
    t.texture.generateMipmaps = false;
    return t;
  }

  const rtSky = makeRT(256);    // 256² in the free sky (phone-friendly)
  const rtScope = makeRT(384);  // 384² in the 观星 eyepiece

  const mirrorCam = new THREE.PerspectiveCamera(9, 1, 20, 760);

  const u = {
    uMirrorMap: { value: rtSky.texture },
    uOpen: { value: 0 },
    uAlpha: { value: 0 },
    uTime: { value: 0 },
    uR0: { value: RADIUS * 0.38 },
    uR1: { value: RADIUS * 0.72 },
    uR: { value: RADIUS },
    uScope: { value: 0 },
    uFlash: { value: 0 }
  };

  const mat = new THREE.ShaderMaterial({
    uniforms: u,
    transparent: true,
    depthWrite: false,
    fog: false,
    side: THREE.DoubleSide,
    vertexShader: `
      attribute float aSec, aRing, aCrease;
      attribute vec2 aST;
      uniform float uOpen, uR0, uR1, uR;
      varying vec2 vMirrorUV, vST;
      varying vec3 vWorldPos, vWorldN;
      varying float vCrease, vOpenLocal, vRadNorm;

      void main() {
        float ang = aSec * 1.04719755; // pi/3
        vec3 rDir = vec3(cos(ang), sin(ang), 0.0);
        vec3 tDir = vec3(-sin(ang), cos(ang), 0.0);

        // Staggered panel-by-panel unfold
        float o = clamp((uOpen - aSec * 0.035) / 0.79, 0.0, 1.0);
        float f1 = 1.0 - smoothstep(0.0, 0.68, o);
        float f2 = 1.0 - smoothstep(0.30, 1.0, o);
        float a1 = f1 * 2.55;
        float a2 = f2 * 2.50;

        float s = aST.x, t = aST.y;
        float sOut = s, zOut = 0.0;
        vec3 locN = vec3(0.0, 0.0, 1.0);

        if (aRing > 0.5 && aRing < 1.5) {
          float ds = s - uR0;
          sOut = uR0 + ds * cos(a1);
          zOut = ds * sin(a1);
          locN = -sin(a1) * rDir + cos(a1) * vec3(0.0, 0.0, 1.0);
        } else if (aRing >= 1.5) {
          float sh = uR0 + (uR1 - uR0) * cos(a1);
          float zh = (uR1 - uR0) * sin(a1);
          float ds = s - uR1;
          float aNet = a1 - a2;
          sOut = sh + ds * cos(aNet);
          zOut = zh + ds * sin(aNet);
          locN = -sin(aNet) * rDir + cos(aNet) * vec3(0.0, 0.0, 1.0);
        }

        vec3 locP = sOut * rDir + t * tDir + zOut * vec3(0.0, 0.0, 1.0);
        vec4 wp = modelMatrix * vec4(locP, 1.0);
        vWorldPos = wp.xyz;
        vWorldN = normalize(mat3(modelMatrix) * locN);

        // Metasurface phase-steered UV: maps the telephoto camera cleanly across all 6 hex panels (mirrored in X)
        vMirrorUV = vec2(0.5 - locP.x / (uR * 2.02), 0.5 + locP.y / (uR * 2.02));
        vST = aST;
        vCrease = aCrease;
        vOpenLocal = o;
        vRadNorm = s / max(uR, 0.001);

        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform sampler2D uMirrorMap;
      uniform float uOpen, uAlpha, uTime, uR, uScope, uFlash;
      varying vec2 vMirrorUV, vST;
      varying vec3 vWorldPos, vWorldN;
      varying float vCrease, vOpenLocal, vRadNorm;

      vec3 thinFilm(float phase) {
        return 0.5 + 0.5 * cos(6.28318 * (phase + vec3(0.00, 0.33, 0.67)));
      }

      void main() {
        vec3 N = normalize(vWorldN);
        vec3 V = normalize(cameraPosition - vWorldPos);
        float ndv = abs(dot(N, V));

        float edgeFade = smoothstep(0.02, 0.14, ndv);
        if (edgeFade < 0.01) discard;

        // Live telephoto reflection with a strong night-light boost so windows and lamps survive the painting styles
        vec2 uv = clamp(vMirrorUV, 0.003, 0.997);
        vec3 raw = texture2D(uMirrorMap, uv).rgb;
        float lum = max(raw.r, max(raw.g, raw.b));
        vec3 baseRefl = pow(max(raw, vec3(0.0)), vec3(0.76)) * mix(1.38, 1.55, uScope);
        float hi = smoothstep(0.16, 0.58, lum);
        vec3 refl = mix(baseRefl, baseRefl * 1.65 + vec3(0.12, 0.09, 0.04), hi);
        refl *= vec3(0.98, 1.00, 1.05);

        // Metasurface tile grid, creases, and a crisp silver-gold hex rim
        vec2 gUV = abs(fract(vST / (uR * 0.16)) - 0.5);
        float gridLine = smoothstep(0.45, 0.495, max(gUV.x, gUV.y));
        float fresnel = pow(1.0 - ndv, 2.6);
        float creaseLine = smoothstep(0.91, 1.0, vCrease);
        float rim = smoothstep(0.92, 0.985, vRadNorm);
        vec3 rimCol = mix(vec3(0.84, 0.87, 0.94), vec3(0.98, 0.86, 0.58), 0.5 + 0.5 * sin(uTime * 0.6 + vST.y * 0.12));
        vec3 irid = thinFilm(ndv * 1.8 + (vST.x + vST.y) * 0.035 + uTime * 0.03);

        float mirrorMix = smoothstep(0.42, 0.94, vOpenLocal);
        vec3 foldedCol = mix(vec3(0.18, 0.21, 0.28), irid * 0.55 + vec3(0.40), fresnel * 0.7 + 0.28);
        vec3 openCol = mix(vec3(0.03, 0.04, 0.07), refl, 0.94);
        openCol += irid * (fresnel * 0.22 + creaseLine * 0.03 + gridLine * 0.04);   // (integration) the crease term is 1 across the inner panels, so at 0.14 it washed the reflection in rainbow wedges
        openCol = mix(openCol, rimCol, rim * 0.85);
        openCol += vec3(0.95, 0.88, 0.68) * uFlash * (0.28 + rim * 0.65);

        vec3 col = mix(foldedCol, openCol, mirrorMix);
        float a = uAlpha * edgeFade * mix(0.80, 0.97, mirrorMix);
        gl_FragColor = vec4(col, a);
      }
    `
  });

  const mesh = new THREE.Mesh(buildSailGeo(RADIUS), mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;
  mesh.visible = false;

  const _pos = new V3(), _dir = new V3(), _norm = new V3(), _aim = new V3();
  const _frust = new THREE.Frustum(), _pv = new M4(), _sph = new THREE.Sphere(new V3(), RADIUS * 1.25);
  const _oldBg = { val: null };

  let _inited = false, _frame = 0;

  const API = LF.feijing = {
    mesh,
    rt: rtSky,
    aim: null,         // { x, z, y?, fov? } set by 观星; null in the free sky = steer to the town near the viewer
    scopeMode: false,  // true while looking at the mirror inside 观星's eyepiece
    lockFlash: 0,      // a brief silver-gold rim flash when a landmark locks
    update
  };

  function ensureInit() {
    if (_inited || !LF.scene) return;
    LF.scene.add(mesh);
    if (LF.outlineSkip) LF.outlineSkip.push(mesh);
    _inited = true;
  }

  function smooth(a, b, x) {
    const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  }

  // Call every frame BEFORE the main scene render. skyHide: sky objects to hide during the mirror pass
  function update(E, skyHide) {
    ensureInit();
    if (!_inited || !LF.camera || !LF.renderer) return;

    const mIdx = Math.floor(((E.T % 12) + 12) % 12);
    const inAct = !!(LF.act && LF.act.m === 8 && !LF.act.ride && LF.act.s >= 1);
    const autumn = mIdx === 7 || mIdx === 8;
    const indoors = !!(LF.inRoom || LF.gym);
    const skyVis = E.night * (1 - E.oc * 0.95) * (1 - E.fog) * (1 - E.haze * 0.35);

    if ((!autumn && !inAct) || indoors || skyVis < 0.03) {
      mesh.visible = false;
      return;
    }

    const now = performance.now() * 0.001;
    let open = 0, presence = 1;
    if (inAct) {
      const dt = LF.act.s >= 2 ? 12 : LF.act.st;
      presence = smooth(0.0, 2.2, dt);
      open = smooth(3.0, 11.0, dt);
    } else {
      const h = ((E.clock % 24) + 24) % 24;
      if (h >= 18.5) {
        presence = smooth(18.5, 19.5, h);
        open = smooth(19.5, 20.5, h);
      } else if (h <= 6.0) {
        presence = 1.0 - smooth(5.2, 6.0, h);
        open = 1.0 - smooth(4.3, 5.3, h);
      } else {
        presence = 0; open = 0;
      }
    }

    const alpha = skyVis * presence * (0.88 + 0.12 * (LF.dark || 0));
    if (alpha < 0.01) {
      mesh.visible = false;
      return;
    }

    // Sky direction: high south in the free sky (~50° up), or east-southeast in 观星 (game az 6.9°, alt 47°)
    let az = inAct ? Math.PI / 2 - 0.12 : 0.0;
    const el = inAct ? 0.82 : 0.87;
    _dir.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).normalize();
    if (!inAct && E.moonDir && E.moonUp > 0.05 && _dir.dot(E.moonDir) > 0.95) {
      az += 0.38;
      _dir.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).normalize();
    }

    const cam = LF.camera;
    const inScope = !!(inAct && API.scopeMode);
    const drift = (1.0 - open) * 28.0;
    _pos.copy(cam.position).addScaledVector(_dir, DIST + drift);
    mesh.position.copy(_pos);

    // Context-aware scale: ~4.5–5° in the free sky, ~65% of the circular eyepiece in 观星
    const sc = inScope ? 0.42 : 1.0;
    mesh.scale.setScalar(sc);

    // Face the viewer cleanly (a slight tilt only while folded) so the hex never foreshortens into a sliver
    _norm.subVectors(cam.position, _pos).normalize();
    const tilt = (1.0 - open) * 0.45;
    _norm.x += tilt;
    _norm.normalize();
    mesh.lookAt(_pos.x + _norm.x, _pos.y + _norm.y, _pos.z + _norm.z);
    mesh.updateMatrixWorld();

    if (API.lockFlash > 0) API.lockFlash = Math.max(0, API.lockFlash - 0.045);
    const activeRT = inScope ? rtScope : rtSky;
    API.rt = activeRT;

    u.uMirrorMap.value = activeRT.texture;
    u.uOpen.value = open;
    u.uAlpha.value = alpha;
    u.uTime.value = now;
    u.uScope.value = inScope ? 1.0 : 0.0;
    u.uFlash.value = API.lockFlash;
    mesh.visible = true;

    // --- Steered telephoto mirror render pass (throttled + frustum culled) ---
    _frame++;
    const stride = inScope ? 2 : 4;
    if (open < 0.12 || (_frame % stride !== 0 && _frame > stride)) return;

    cam.updateMatrixWorld();
    _pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    _frust.setFromProjectionMatrix(_pv);
    _sph.center.copy(_pos);
    _sph.radius = RADIUS * sc * 1.25;
    if (!_frust.intersectsSphere(_sph)) return;

    // Aim point: the act's override when set, otherwise the town block near the viewer
    if (API.aim) {
      const ay = API.aim.y !== undefined ? API.aim.y : (LF.gy ? LF.gy(API.aim.x, API.aim.z) + 2 : 4);
      _aim.set(API.aim.x, ay, API.aim.z);
    } else {
      const ax = Math.max(24, Math.min(168, cam.position.x));
      const az0 = Math.max(30, Math.min(156, cam.position.z));
      const ay = LF.gy ? LF.gy(ax, az0) + 3 : 5;
      _aim.set(ax, ay, az0);
    }

    mirrorCam.position.copy(_pos);
    mirrorCam.up.set(0, 1, 0);
    mirrorCam.lookAt(_aim);
    mirrorCam.fov = (API.aim && API.aim.fov) ? API.aim.fov : (inScope ? 6.5 : 9.0);
    mirrorCam.near = 20;
    mirrorCam.far = _pos.distanceTo(_aim) + 220;
    mirrorCam.updateProjectionMatrix();
    mirrorCam.updateMatrixWorld();

    const renderer = LF.renderer;
    const prevRT = renderer.getRenderTarget();
    const prevShadowAuto = renderer.shadowMap.autoUpdate;
    const prevVis = [];

    mesh.visible = false;
    if (skyHide) {
      for (let i = 0; i < skyHide.length; i++) {
        const o = skyHide[i];
        prevVis.push(o ? o.visible : false);
        if (o) o.visible = false;
      }
    }

    _oldBg.val = LF.scene.background;
    LF.scene.background = null;
    renderer.shadowMap.autoUpdate = false;
    renderer.setRenderTarget(activeRT);
    renderer.setClearColor(0x040710, 1);
    renderer.clear(true, true, false);
    renderer.render(LF.scene, mirrorCam);

    renderer.setRenderTarget(prevRT);
    renderer.shadowMap.autoUpdate = prevShadowAuto;
    LF.scene.background = _oldBg.val;
    mesh.visible = true;
    if (skyHide) {
      for (let i = 0; i < skyHide.length; i++) {
        if (skyHide[i]) skyHide[i].visible = prevVis[i];
      }
    }
  }
})();
