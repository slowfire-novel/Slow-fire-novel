// feijing.js — Calloway's 飞镜 (programmable metasurface flying mirror), designed and written by Gemini Neon (sky round 1).
// Autumn nights (October, November): the folded sail drifts in, unfolds panel by panel and shows the town below, live, in a small mirror render.
(function () {
  const V3 = THREE.Vector3, M4 = THREE.Matrix4;

  // Build 6-sector, 2-ring foldable hexagonal sail (center + inner ring + outer Z-fold ring)
  // Per-vertex attributes: aSec (sector 0..5), aRing (0, 1, 2), aST (radial s, tangent t), aCrease (edge weight)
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
      // Center hex triangle
      pushTri(k, 0, [0, 0, 0], [r0, -w0, 1], [r0, w0, 1]);
      // Inner foldable trapezoid (hinged at s = r0)
      pushQuad(k, 1,
        [r0, -w0, 1], [r1, -w1, 1],
        [r1,  w1, 1], [r0,  w0, 1]
      );
      // Outer Z-foldable trapezoid (hinged at s = r1)
      pushQuad(k, 2,
        [r1, -w1, 1], [r2, -w2, 0.7],
        [r2,  w2, 0.7], [r1,  w1, 1]
      );
    }

    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('aSec',     new THREE.Float32BufferAttribute(sec, 1));
    g.setAttribute('aRing',    new THREE.Float32BufferAttribute(ring, 1));
    g.setAttribute('aST',      new THREE.Float32BufferAttribute(st, 2));
    g.setAttribute('aCrease',  new THREE.Float32BufferAttribute(crease, 1));
    g.boundingSphere = new THREE.Sphere(new V3(), R * 1.15);
    return g;
  }

  const DIST = 260;
  const RADIUS = 14.0; // diameter 28 at d=260 => ~2 moon-widths (moon dia 54 at d=1000)
  const RT_SIZE = (typeof window !== 'undefined' && window.innerWidth < 600) ? 192 : 256;

  const rt = new THREE.WebGLRenderTarget(RT_SIZE, RT_SIZE, {
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    format: THREE.RGBFormat,
    stencilBuffer: false,
    depthBuffer: true
  });
  rt.texture.generateMipmaps = false;

  const mirrorCam = new THREE.PerspectiveCamera(16, 1, 20, 720);
  const texMat = new M4();
  const biasMat = new M4().set(
    0.5, 0, 0, 0.5,
    0, 0.5, 0, 0.5,
    0, 0, 0.5, 0.5,
    0, 0, 0, 1
  );

  const u = {
    uMirrorMap: { value: rt.texture },
    uTexMat:    { value: texMat },
    uOpen:      { value: 0 },
    uAlpha:     { value: 0 },
    uTime:      { value: 0 },
    uR0:        { value: RADIUS * 0.38 },
    uR1:        { value: RADIUS * 0.72 },
    uR:         { value: RADIUS }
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
      uniform mat4 uTexMat;
      uniform float uOpen, uR0, uR1;
      varying vec4 vMirrorCoord;
      varying vec3 vWorldPos, vWorldN;
      varying vec2 vST;
      varying float vCrease, vOpenLocal;

      void main() {
        float ang = aSec * 1.04719755; // pi/3
        vec3 rDir = vec3(cos(ang), sin(ang), 0.0);
        vec3 tDir = vec3(-sin(ang), cos(ang), 0.0);

        // Staggered panel-by-panel unfold
        float o = clamp((uOpen - aSec * 0.035) / 0.79, 0.0, 1.0);
        float f1 = 1.0 - smoothstep(0.0, 0.68, o);   // inner ring fold
        float f2 = 1.0 - smoothstep(0.30, 1.0, o);   // outer Z-fold
        float a1 = f1 * 2.55;                        // ~146 deg folded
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
        vMirrorCoord = uTexMat * wp;
        vST = aST;
        vCrease = aCrease;
        vOpenLocal = o;

        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform sampler2D uMirrorMap;
      uniform float uOpen, uAlpha, uTime, uR;
      varying vec4 vMirrorCoord;
      varying vec3 vWorldPos, vWorldN;
      varying vec2 vST;
      varying float vCrease, vOpenLocal;

      vec3 thinFilm(float phase) {
        return 0.5 + 0.5 * cos(6.28318 * (phase + vec3(0.00, 0.33, 0.67)));
      }

      void main() {
        vec3 N = normalize(vWorldN);
        vec3 V = normalize(cameraPosition - vWorldPos);
        float ndv = abs(dot(N, V));

        // Ultra-thin: vanishes when seen edge-on
        float edgeFade = smoothstep(0.02, 0.14, ndv);
        if (edgeFade < 0.01) discard;

        // Projective reflection from the ground
        vec2 uv = vMirrorCoord.xy / max(vMirrorCoord.w, 0.0001);
        float inBounds = step(0.002, uv.x) * step(uv.x, 0.998) * step(0.002, uv.y) * step(uv.y, 0.998);
        vec3 refl = texture2D(uMirrorMap, clamp(uv, 0.002, 0.998)).rgb * inBounds;
        // Boost night lights slightly while keeping dark ground deep
        refl = mix(refl * 0.92, pow(refl, vec3(0.85)) * 1.25, smoothstep(0.18, 0.65, max(refl.r, max(refl.g, refl.b))));
        refl *= vec3(0.95, 0.98, 1.04);

        // Metasurface nanopillar tile grid + thin-film diffraction sheen
        vec2 gUV = abs(fract(vST / (uR * 0.14)) - 0.5);
        float grid = 1.0 - smoothstep(0.45, 0.495, max(gUV.x, gUV.y));
        float gridLine = 1.0 - grid;
        float fresnel = pow(1.0 - ndv, 3.0);
        float creaseLine = smoothstep(0.92, 1.0, vCrease);
        vec3 irid = thinFilm(ndv * 1.9 + (vST.x + vST.y) * 0.04 + uTime * 0.03);

        // Folded glint vs open dark mirror
        float mirrorMix = smoothstep(0.45, 0.95, vOpenLocal);
        vec3 foldedCol = mix(vec3(0.14, 0.17, 0.24), irid * 0.55 + vec3(0.35), fresnel * 0.7 + 0.25);
        vec3 openCol = mix(vec3(0.02, 0.03, 0.055), refl, 0.92);
        openCol += irid * (fresnel * 0.24 + creaseLine * 0.16 + gridLine * 0.05);

        vec3 col = mix(foldedCol, openCol, mirrorMix);
        float a = uAlpha * edgeFade * mix(0.75, 0.94, mirrorMix);
        gl_FragColor = vec4(col, a);
      }
    `
  });

  const mesh = new THREE.Mesh(buildSailGeo(RADIUS), mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;
  mesh.visible = false;

  // Scratch vectors/objects (zero per-frame allocations)
  const _pos = new V3(), _dir = new V3(), _toEye = new V3(), _toTown = new V3();
  const _norm = new V3(), _up = new V3(), _vEye = new V3(), _vUp = new V3();
  const _town = new V3(80, 25, 80);
  const _frust = new THREE.Frustum(), _pv = new M4(), _sph = new THREE.Sphere(new V3(), RADIUS * 1.2);
  const _oldBg = { had: false, val: null };

  let _inited = false, _wasAct = false, _frame = 0;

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

  // Call every frame BEFORE the main scene render.
  // skyHide: optional array of sky objects to hide during the mirror pass (e.g. [stars, sats, moon, skyDome])
  function update(E, skyHide) {
    ensureInit();
    if (!_inited || !LF.camera || !LF.renderer) return;

    const mIdx = Math.floor(((E.T % 12) + 12) % 12); // 0=Mar .. 7=Oct, 8=Nov
    const inAct = !!(LF.act && LF.act.m === 8 && !LF.act.ride && LF.act.s >= 1);   // the 观星 act, once the car lights go out
    const autumn = mIdx === 7 || mIdx === 8;
    const indoors = !!(LF.inRoom || LF.gym);
    const skyVis = E.night * (1 - E.oc * 0.95) * (1 - E.fog) * (1 - E.haze * 0.35);

    if ((!autumn && !inAct) || indoors || skyVis < 0.03) {
      mesh.visible = false;
      _wasAct = false;
      return;
    }

    const now = performance.now() * 0.001;
    _wasAct = inAct;

    // Compute unfold factor (0..1) and presence fade (0..1)
    let open = 0, presence = 1;
    if (inAct) {
      // act time, which runs with the world, not the wall clock. Since the telescope beat (2 Dec) the act goes on after the sky lines,
      // so the mirror stays up and open; in the eyepiece state (s 2) its own timer restarts, so hold it at the open phase
      const dt = LF.act.s >= 2 ? 12 : LF.act.st;
      presence = smooth(0.0, 2.2, dt);
      open = smooth(3.0, 11.0, dt);
    } else {
      // Other clear Oct-Nov nights: open from dusk (~19.5) to dawn (~5.0)
      const h = ((E.clock % 24) + 24) % 24;
      if (h >= 18.5) {
        presence = smooth(18.5, 19.5, h);
        open = smooth(19.5, 20.5, h);
      } else if (h <= 6.0) {
        presence = 1.0 - smooth(5.2, 6.0, h);
        open = 1.0 - smooth(4.3, 5.3, h);
      } else {
        presence = 0;
        open = 0;
      }
    }

    const alpha = skyVis * presence * (0.85 + 0.15 * (LF.dark || 0));
    if (alpha < 0.01) {
      mesh.visible = false;
      return;
    }

    // Direction in the sky: high south (~52 deg elevation), shifted if near moon
    // +Z is south and +X east in this world. In the act the eye sits at the car looking east and tilts up from 38 to 56 degrees, so the mirror hangs there.
    let az = inAct ? Math.PI / 2 - 0.12 : 0.0;
    const el = inAct ? 0.82 : 0.88;
    _dir.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).normalize();
    if (E.moonDir && E.moonUp > 0.05 && _dir.dot(E.moonDir) > 0.95) {
      az += 0.38; // ~22 deg dodge away from moon
      _dir.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).normalize();
    }

    // Position relative to camera; gentle drift in/out when folded
    const cam = LF.camera;
    const drift = (1.0 - open) * 28.0;
    _pos.copy(cam.position).addScaledVector(_dir, DIST + drift);
    mesh.position.copy(_pos);

    // Orient normal to reflect the town (and car during November act) straight into the eye
    if (inAct) _town.set(108, 25, 108); else _town.set(80, 25, 80);
    _toEye.subVectors(cam.position, _pos).normalize();
    _toTown.subVectors(_town, _pos).normalize();
    _norm.addVectors(_toEye, _toTown).normalize();

    // Slightly edge-tilted while folded, turning squarely to face us as it opens ("我把船掉了个头")
    const tilt = (1.0 - open) * 0.45;
    _norm.x += tilt;
    _norm.normalize();

    mesh.lookAt(_pos.x + _norm.x, _pos.y + _norm.y, _pos.z + _norm.z);
    mesh.updateMatrixWorld();

    u.uOpen.value = open;
    u.uAlpha.value = alpha;
    u.uTime.value = now;
    mesh.visible = true;

    // --- Planar convex mirror render pass (throttled + frustum culled) ---
    _frame++;
    if (open < 0.12 || (_frame % 3 !== 0 && _frame > 3)) return;

    cam.updateMatrixWorld();
    _pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    _frust.setFromProjectionMatrix(_pv);
    _sph.center.copy(_pos);
    if (!_frust.intersectsSphere(_sph)) return;

    // Exact plane reflection of camera position, compressed by k=0.34 for shallow convex wide-angle look
    const dPlane = _vEye.subVectors(cam.position, _pos).dot(_norm);
    if (dPlane <= 1.0) return;
    _vEye.copy(cam.position).addScaledVector(_norm, -2.0 * dPlane); // true flat reflection
    _vEye.sub(_pos).multiplyScalar(0.34).add(_pos);                 // shallow convex virtual eye

    // Reflect camera's up vector across the mirror plane
    _up.set(0, 1, 0).applyQuaternion(cam.quaternion);
    _vUp.copy(_up).addScaledVector(_norm, -2.0 * _up.dot(_norm)).normalize();

    const distV = _vEye.distanceTo(_pos);
    mirrorCam.position.copy(_vEye);
    mirrorCam.up.copy(_vUp);
    mirrorCam.lookAt(_pos);
    mirrorCam.fov = 2.0 * Math.atan((RADIUS * 1.12) / distV) * (180 / Math.PI);
    mirrorCam.near = Math.max(1.0, distV * 0.88);
    mirrorCam.far = distV + 540; // covers whole 160x160 town, clips 1000-unit sky dome
    mirrorCam.updateProjectionMatrix();
    mirrorCam.updateMatrixWorld();

    texMat.copy(biasMat).multiply(mirrorCam.projectionMatrix).multiply(mirrorCam.matrixWorldInverse);

    // Render scene into offscreen RT (hide mirror & sky dome objects; skip shadow re-render)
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
    renderer.setRenderTarget(rt);
    renderer.setClearColor(0x040710, 1);
    renderer.clear(true, true, false);
    renderer.render(LF.scene, mirrorCam);

    // Restore state cleanly for main pass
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

  LF.feijing = { mesh, update, rt };
})();
