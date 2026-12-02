/* people_rig.js (round 7, Gemini): the eleven voxel bodies from people_vox.js as ten-part rigs with joint pivots, and the poses they take.
   LF.drawBody(k, x, y, z, hd, pose, phase, opts), also reached as LF.drawPerson with a number k, puts person k on the soles at (x, y, z), facing (cos hd, 0, sin hd). */
// ---------- voxel people renderer, skeleton rig & pose system (three.js r128)
(function () {
  const LF = window.LF;
  const MAT = LF.patchLambert ? LF.patchLambert(new THREE.MeshLambertMaterial({ vertexColors: true })) : new THREE.MeshLambertMaterial({ vertexColors: true });   // joins the month's painting

  // 6 face definitions: [nx, ny, nz,  v0(3), v1(3), v2(3), v3(3)] (CCW outward)
  const FACES = [
    [ 1, 0, 0,  1,0,1, 1,0,0, 1,1,0, 1,1,1],
    [-1, 0, 0,  0,0,0, 0,0,1, 0,1,1, 0,1,0],
    [ 0, 1, 0,  0,1,1, 1,1,1, 1,1,0, 0,1,0],
    [ 0,-1, 0,  0,0,0, 1,0,0, 1,0,1, 0,0,1],
    [ 0, 0, 1,  0,0,1, 1,0,1, 1,1,1, 0,1,1],
    [ 0, 0,-1,  1,0,0, 0,0,0, 0,1,0, 1,1,0]
  ];

  // Zero-allocation scratch objects for culling & posing
  const _frustum = new THREE.Frustum();
  const _projMat = new THREE.Matrix4();
  const _matInv  = new THREE.Matrix4();
  const _sphere  = new THREE.Sphere();
  const _P = {
    pelv: [0, 0, 0, 0, 0], // [dy, dz (cells), rx, ry, rz (rad)]
    torso: [0, 0, 0], head: [0, 0, 0],
    uarmL: [0, 0, 0], farmL: [0, 0, 0], uarmR: [0, 0, 0], farmR: [0, 0, 0],
    thighL: [0, 0, 0], shinL: [0, 0, 0], thighR: [0, 0, 0], shinR: [0, 0, 0]
  };
  const JOINTS = ['torso', 'head', 'uarmL', 'farmL', 'uarmR', 'farmR', 'thighL', 'shinL', 'thighR', 'shinR'];
  const rigs = Object.create(null);

  function b64(s, signed) {
    const bin = atob(s), n = bin.length;
    const out = signed ? new Int8Array(n) : new Uint8Array(n);
    for (let i = 0; i < n; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  // Build one BufferGeometry per part; cull faces touching an occupied cell in the same part
  // (keeps every joint seam watertight when limbs rotate).
  function buildPartGeo(q, c, start, cnt, piv) {
    const end = start + cnt;
    let x0 = 127, y0 = 127, z0 = 127, x1 = -128, y1 = -128, z1 = -128;
    for (let i = start; i < end; i++) {
      const k = i * 3, x = q[k], y = q[k + 1], z = q[k + 2];
      if (x < x0) x0 = x; if (x > x1) x1 = x;
      if (y < y0) y0 = y; if (y > y1) y1 = y;
      if (z < z0) z0 = z; if (z > z1) z1 = z;
    }
    const sx = x1 - x0 + 1, sy = y1 - y0 + 1, sz = z1 - z0 + 1, sxy = sx * sy;
    const occ = new Uint8Array(sxy * sz);
    for (let i = start; i < end; i++) {
      const k = i * 3;
      occ[(q[k] - x0) + sx * (q[k + 1] - y0) + sxy * (q[k + 2] - z0)] = 1;
    }
    let nf = 0;
    for (let i = start; i < end; i++) {
      const k = i * 3, lx = q[k] - x0, ly = q[k + 1] - y0, lz = q[k + 2] - z0;
      for (let f = 0; f < 6; f++) {
        const F = FACES[f], nx = lx + F[0], ny = ly + F[1], nz = lz + F[2];
        if (nx < 0 || nx >= sx || ny < 0 || ny >= sy || nz < 0 || nz >= sz || !occ[nx + sx * ny + sxy * nz]) nf++;
      }
    }
    const pos = new Float32Array(nf * 12);
    const nrm = new Float32Array(nf * 12);
    const col = new Uint8Array(nf * 12);
    const idx = nf * 4 > 65535 ? new Uint32Array(nf * 6) : new Uint16Array(nf * 6);
    const px = piv[0] + 0.5, py = piv[1], pz = piv[2] + 0.5; // x,z centred on 0; y=0 at soles
    let vp = 0, ip = 0, vc = 0;
    for (let i = start; i < end; i++) {
      const k = i * 3, x = q[k], y = q[k + 1], z = q[k + 2];
      const lx = x - x0, ly = y - y0, lz = z - z0;
      const r = c[k], g = c[k + 1], b = c[k + 2];
      const ox = x - px, oy = y - py, oz = z - pz;
      for (let f = 0; f < 6; f++) {
        const F = FACES[f], nx = lx + F[0], ny = ly + F[1], nz = lz + F[2];
        if (nx >= 0 && nx < sx && ny >= 0 && ny < sy && nz >= 0 && nz < sz && occ[nx + sx * ny + sxy * nz]) continue;
        const fnx = F[0], fny = F[1], fnz = F[2];
        for (let v = 0; v < 4; v++) {
          const o = 3 + v * 3;
          pos[vp] = ox + F[o];     pos[vp + 1] = oy + F[o + 1]; pos[vp + 2] = oz + F[o + 2];
          nrm[vp] = fnx;           nrm[vp + 1] = fny;           nrm[vp + 2] = fnz;
          col[vp] = r;             col[vp + 1] = g;             col[vp + 2] = b;
          vp += 3;
        }
        idx[ip] = vc; idx[ip + 1] = vc + 1; idx[ip + 2] = vc + 2;
        idx[ip + 3] = vc; idx[ip + 4] = vc + 2; idx[ip + 5] = vc + 3;
        ip += 6; vc += 4;
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3, true));
    geo.setIndex(new THREE.BufferAttribute(idx, 1));
    return geo;
  }

  function buildRig(k) {
    const vox = window.LF_VOX, d = vox && vox.people && vox.people[k];
    if (!d || !d.q || d.q[0] === '<') return null;
    const q = b64(d.q, true), c = b64(d.c, false), pv = d.piv;
    const hm = [
      (pv.hipL[0] + pv.hipR[0]) * 0.5,
      (pv.hipL[1] + pv.hipR[1]) * 0.5,
      (pv.hipL[2] + pv.hipR[2]) * 0.5
    ];
    const pivMap = {
      head: pv.neck, torso: hm,
      uarmL: pv.shoulderL, farmL: pv.elbowL, uarmR: pv.shoulderR, farmR: pv.elbowR,
      thighL: pv.hipL, shinL: pv.kneeL, thighR: pv.hipR, shinR: pv.kneeR
    };
    const root = new THREE.Group(); root.rotation.order = 'YXZ'; root.visible = false;
    const pelvis = new THREE.Group(); pelvis.rotation.order = 'YXZ';
    pelvis.position.set(hm[0], hm[1], hm[2]);
    root.add(pelvis);

    const parts = {}, names = vox.PARTS;
    let off = 0;
    for (let i = 0; i < names.length; i++) {
      const name = names[i], cnt = d.counts[i];
      const m = new THREE.Mesh(buildPartGeo(q, c, off, cnt, pivMap[name]), MAT);
      m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false;
      if (name === 'torso' || name === 'head') m.rotation.order = 'YXZ';
      parts[name] = m;
      off += cnt;
    }
    const attach = (child, parent, pC, pP) => {
      child.position.set(pC[0] - pP[0], pC[1] - pP[1], pC[2] - pP[2]);
      parent.add(child);
    };
    attach(parts.torso,  pelvis,       hm,           hm);
    attach(parts.head,   parts.torso,  pv.neck,      hm);
    attach(parts.uarmL,  parts.torso,  pv.shoulderL, hm);
    attach(parts.farmL,  parts.uarmL,  pv.elbowL,    pv.shoulderL);
    attach(parts.uarmR,  parts.torso,  pv.shoulderR, hm);
    attach(parts.farmR,  parts.uarmR,  pv.elbowR,    pv.shoulderR);
    attach(parts.thighL, pelvis,       pv.hipL,      hm);
    attach(parts.shinL,  parts.thighL, pv.kneeL,     pv.hipL);
    attach(parts.thighR, pelvis,       pv.hipR,      hm);
    attach(parts.shinR,  parts.thighR, pv.kneeR,     pv.hipR);

    const kneeY = (pv.kneeL[1] + pv.kneeR[1]) * 0.5;
    return (rigs[k] = { root, pelvis, parts, hm, h: d.h, thighLen: hm[1] - kneeY });
  }

  function resetPose(p) {
    const pv = p.pelv; pv[0] = pv[1] = pv[2] = pv[3] = pv[4] = 0;
    for (let i = 0; i < JOINTS.length; i++) { const a = p[JOINTS[i]]; a[0] = a[1] = a[2] = 0; }
  }

  function applyPose(rig, p) {
    const pv = p.pelv, hm = rig.hm;
    rig.pelvis.position.set(hm[0], hm[1] + pv[0], hm[2] + pv[1]);
    rig.pelvis.rotation.set(pv[2], pv[3], pv[4]);
    for (let i = 0; i < JOINTS.length; i++) {
      const name = JOINTS[i], a = p[name];
      rig.parts[name].rotation.set(a[0], a[1], a[2]);
    }
  }

  function onScreen(cam, x, y, z, h) {
    cam.updateMatrixWorld();
    _matInv.copy(cam.matrixWorld).invert();
    _projMat.multiplyMatrices(cam.projectionMatrix, _matInv);
    _frustum.setFromProjectionMatrix(_projMat);
    _sphere.center.set(x, y + h * 0.5, z);
    _sphere.radius = h * 0.75;
    return _frustum.intersectsSphere(_sphere);
  }

  // Sign convention (+x left, +y up, +z front):
  //   torso/head: +rx nods/leans forward, +ry turns left
  //   limbs (hanging -y): -rx swings forward, +rx swings back
  //   elbows: -rx flexes forward; knees: +rx bends backward
  //   arms rz: +rz lifts L arm out, -rz lifts R arm out
  const POSES = LF.POSES = {
    stand(p, ph) {
      const s = Math.sin(ph);
      p.torso[0] = 0.03 + 0.015 * s;
      p.head[0] = 0.02 * s; p.head[1] = 0.06 * Math.sin(ph * 0.43);
      p.uarmL[2] = 0.07; p.uarmR[2] = -0.07;
      p.farmL[0] = -0.14; p.farmR[0] = -0.14;
    },
    walk(p, ph) {
      const s = Math.sin(ph), c = Math.cos(ph);
      p.pelv[0] = -1.4 * Math.abs(s);
      p.torso[0] = 0.07; p.torso[1] = -0.1 * s;
      p.thighL[0] = -0.52 * s; p.thighR[0] = 0.52 * s;
      p.shinL[0] = Math.max(0.05, 0.58 * c + 0.12);
      p.shinR[0] = Math.max(0.05, -0.58 * c + 0.12);
      p.uarmL[0] = 0.42 * s; p.uarmR[0] = -0.42 * s;
      p.uarmL[2] = 0.06; p.uarmR[2] = -0.06;
      p.farmL[0] = -0.22 - 0.22 * Math.max(0, -s);
      p.farmR[0] = -0.22 - 0.22 * Math.max(0, s);
    },
    run(p, ph) {
      const s = Math.sin(ph), c = Math.cos(ph);
      p.pelv[0] = 2.0 * Math.abs(c) - 2.6;
      p.torso[0] = 0.22; p.torso[1] = -0.2 * s;
      p.head[0] = -0.14;
      p.thighL[0] = -0.95 * s - 0.12; p.thighR[0] = 0.95 * s - 0.12;
      p.shinL[0] = Math.max(0.12, 1.15 * c + 0.55);
      p.shinR[0] = Math.max(0.12, -1.15 * c + 0.55);
      p.uarmL[0] = 0.85 * s; p.uarmR[0] = -0.85 * s;
      p.uarmL[2] = 0.1; p.uarmR[2] = -0.1;
      p.farmL[0] = -1.35 - 0.25 * Math.max(0, -s);
      p.farmR[0] = -1.35 - 0.25 * Math.max(0, s);
    },
    sit(p, ph, opts, rig) {
      p.pelv[0] = -rig.thighLen;
      p.torso[0] = 0.08 + 0.02 * Math.sin(ph);
      p.head[0] = 0.04; p.head[1] = 0.08 * Math.sin(ph * 0.4);
      p.thighL[0] = -1.48; p.thighR[0] = -1.48;
      p.thighL[2] = 0.06;  p.thighR[2] = -0.06;
      p.shinL[0] = 1.48;   p.shinR[0] = 1.48;
      p.uarmL[0] = -0.35;  p.uarmR[0] = -0.35;
      p.uarmL[2] = 0.08;   p.uarmR[2] = -0.08;
      p.farmL[0] = -0.85;  p.farmR[0] = -0.85;
    }
  };

  LF._roomMask = 0;
  // (people part 3) with a scene, hide only the rigs now in that scene
  LF.hidePeople = function (scene) {
    for (const k in rigs) {
      const r = rigs[k];
      if (r && (!scene || r.root.parent === scene)) r.root.visible = false;
    }
  };
  LF.hidePerson = function (k) {
    if (rigs[k]) rigs[k].root.visible = false;
  };
  LF.getPersonRig = function (k) { return rigs[k] || buildRig(k); };

  // hd matches person(): forward = (cos(hd), 0, sin(hd))
  // opts: { h, rx, rz, scene, camera, noCull }
  // (named drawBody here: the rooms' LF.drawPerson in acts.js sends a numeric k on to it)
  LF.drawBody = function (k, x, y, z, hd, pose, phase, opts) {
    const rig = rigs[k] || buildRig(k);
    if (!rig) return null;
    const h = (opts && opts.h) || 1.2;
    const scene = (opts && opts.scene) || LF.scene;
    const cam = (opts && opts.camera) || LF.camera;
    if (!(opts && opts.noCull) && cam && !onScreen(cam, x, y, z, h)) {
      rig.root.visible = false;
      return null;
    }
    if (rig.root.parent !== scene) scene.add(rig.root);
    if (scene !== LF.scene) LF._roomMask |= (1 << k);
    resetPose(_P);
    const fn = typeof pose === 'function' ? pose : (POSES[pose] || POSES.stand);
    fn(_P, phase || 0, opts, rig);
    applyPose(rig, _P);
    rig.root.position.set(x, y, z);
    rig.root.rotation.set((opts && opts.rx) || 0, Math.PI * 0.5 - (hd || 0), (opts && opts.rz) || 0);
    const s = h / rig.h, up = !!(opts && opts.upperOnly);
    rig.root.scale.set(s, s, s * ((opts && opts.sz) || 1));
    rig.parts.thighL.visible = rig.parts.shinL.visible =
    rig.parts.thighR.visible = rig.parts.shinR.visible = !up;
    rig.root.visible = true;
    return rig;
  };
})();
