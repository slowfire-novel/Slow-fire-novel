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
  // the 256 smooth-normal directions of people_vox.js (Fibonacci sphere, same order as limbs2.py)
  const FIB = new Float32Array(256 * 3);
  for (let i = 0; i < 256; i++) { const y = 1 - 2 * (i + .5) / 256, r = Math.sqrt(1 - y * y), a = Math.PI * (3 - Math.sqrt(5)) * (i + .5); FIB[i * 3] = Math.cos(a) * r; FIB[i * 3 + 1] = y; FIB[i * 3 + 2] = Math.sin(a) * r; }
  const SMOOTH = 0.88;   // (round 8 clean-up, Gemini) smooth-normal blend on body parts; 1.0 on the head kills the horizontal face lines
  function buildPartGeo(q, c, start, cnt, piv, rot, nm, smooth) {   // rot: turn about z round the pivot (an A-pose arm brought down to hang)
    const cr = Math.cos(rot || 0), sr = Math.sin(rot || 0);
    const sm = smooth !== undefined ? smooth : SMOOTH;
    const end = start + cnt;
    let x0 = 127, y0 = 127, z0 = 127, x1 = -128, y1 = -128, z1 = -128;
    for (let i = start; i < end; i++) {
      const k = i * 3, x = q[k], y = q[k + 1], z = q[k + 2];
      if (x < x0) x0 = x; if (x > x1) x1 = x;
      if (y < y0) y0 = y; if (y > y1) y1 = y;
      if (z < z0) z0 = z; if (z > z1) z1 = z;
    }
    const sx = x1 - x0 + 1, sy = y1 - y0 + 1, sz = z1 - z0 + 1, sxy = sx * sy;
    const occ = new Int16Array(sxy * sz).fill(-1);   // -1 empty, else the voxel's nm index (0 without nm)
    for (let i = start; i < end; i++) {
      const k = i * 3;
      occ[(q[k] - x0) + sx * (q[k + 1] - y0) + sxy * (q[k + 2] - z0)] = nm ? nm[i] : 0;
    }
    let nf = 0;
    for (let i = start; i < end; i++) {
      const k = i * 3, lx = q[k] - x0, ly = q[k + 1] - y0, lz = q[k + 2] - z0;
      for (let f = 0; f < 6; f++) {
        const F = FACES[f], nx = lx + F[0], ny = ly + F[1], nz = lz + F[2];
        if (nx < 0 || nx >= sx || ny < 0 || ny >= sy || nz < 0 || nz >= sz || occ[nx + sx * ny + sxy * nz] < 0) nf++;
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
      const ox0 = x - px, oy0 = y - py, oz = z - pz;
      for (let f = 0; f < 6; f++) {
        const F = FACES[f], nx = lx + F[0], ny = ly + F[1], nz = lz + F[2];
        if (nx >= 0 && nx < sx && ny >= 0 && ny < sy && nz >= 0 && nz < sz && occ[nx + sx * ny + sxy * nz] >= 0) continue;
        const fx = F[0], fy = F[1], fz = F[2];
        for (let v = 0; v < 4; v++) {
          const o = 3 + v * 3, dx = F[o], dy = F[o + 1], dz = F[o + 2];
          let ax = fx, ay = fy, az = fz;
          if (nm) {   // average the smooth normals of every voxel of this part that meets this corner of the grid
            const gx = lx + dx, gy = ly + dy, gz = lz + dz;
            let bx = 0, by = 0, bz = 0;
            for (let da = 0; da < 2; da++) { const cx = gx - da; if (cx < 0 || cx >= sx) continue;
              for (let db = 0; db < 2; db++) { const cy = gy - db; if (cy < 0 || cy >= sy) continue; const row = cx + sx * cy;
                for (let dc = 0; dc < 2; dc++) { const cz = gz - dc; if (cz < 0 || cz >= sz) continue;
                  const ni = occ[row + sxy * cz]; if (ni >= 0) { const j = ni * 3; bx += FIB[j]; by += FIB[j + 1]; bz += FIB[j + 2]; } } } }
            const bl = Math.hypot(bx, by, bz);
            if (bl > 1e-4) {
              bx /= bl; by /= bl; bz /= bl;
              const dot = fx * bx + fy * by + fz * bz;   // a ramp instead of the old dot > 0 cliff: overhanging ledges stay smooth, one-cell back faces stay guarded
              const w = dot >= -0.35 ? sm : (dot <= -0.65 ? 0 : sm * (dot + 0.65) / 0.3);
              if (w > 0) { ax = fx * (1 - w) + bx * w; ay = fy * (1 - w) + by * w; az = fz * (1 - w) + bz * w; const al = Math.hypot(ax, ay, az) || 1; ax /= al; ay /= al; az /= al; }
            }
          }
          const vx = ox0 + dx, vy = oy0 + dy;
          pos[vp] = vx * cr - vy * sr; pos[vp + 1] = vx * sr + vy * cr; pos[vp + 2] = oz + dz;
          nrm[vp] = ax * cr - ay * sr; nrm[vp + 1] = ax * sr + ay * cr; nrm[vp + 2] = az;
          col[vp] = r; col[vp + 1] = g; col[vp + 2] = b;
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

  // ---------- (round 7c) image-to-3D people: a textured mesh skinned to the same ten joints, loaded per person on demand
  // from people/pNN.json (made by people3d/tools/mesh2rig.py). Until a person's mesh has arrived, the voxel body stands in.
  const MESH = LF.personMeshes = Object.create(null), meshAsked = Object.create(null);
  LF.meshBase = LF.meshBase || 'people/';
  // (4 Dec) Which people have a mesh file. None yet: every one of the eleven was asked for and came back 404 on each visit.
  // When people/pNN.json arrives for someone, add that number here.
  const MESH_HAVE = LF.meshHave = LF.meshHave || [];
  function askMesh(k) {
    if (meshAsked[k] || typeof fetch !== 'function' || MESH_HAVE.indexOf(k) < 0) return;
    meshAsked[k] = 1;
    fetch(LF.meshBase + 'p' + (k < 10 ? '0' : '') + k + '.json').then(r => r.ok ? r.json() : null).then(d => {
      if (!d) return;
      const img = new Image();   // (round 8) swap the voxel body for the mesh only once its texture has decoded, so it never shows black
      img.onload = () => { d._img = img; MESH[k] = d;
        const old = rigs[k]; if (old) { if (old.root.parent) old.root.parent.remove(old.root); delete rigs[k]; } };   // the next draw builds the mesh rig
      img.src = d.tex;
    }).catch(() => {});
  }
  function buf(s) { const bin = atob(s), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u.buffer; }
  function buildMeshRig(k) {
    const d = MESH[k], pv = d.piv, nv = d.nv;
    const pos = new Float32Array(buf(d.pos)), uv = new Float32Array(buf(d.uv)), idx = new Uint16Array(buf(d.idx));
    const bi = new Uint8Array(buf(d.bi)), bw = new Uint8Array(buf(d.bw));
    const si = new Uint16Array(nv * 4), sw = new Float32Array(nv * 4);
    for (let i = 0; i < nv; i++) { si[i * 4] = bi[i * 2]; si[i * 4 + 1] = bi[i * 2 + 1]; const w = bw[i] / 255; sw[i * 4] = w; sw[i * 4 + 1] = 1 - w; }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.setIndex(new THREE.BufferAttribute(idx, 1)); geo.computeVertexNormals();
    geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
    const tex = d._img ? new THREE.Texture(d._img) : new THREE.TextureLoader().load(d.tex); tex.needsUpdate = true;   // uvs come from trimesh in the OpenGL convention, so the default flipY holds
    const mat = new THREE.MeshLambertMaterial({ map: tex, skinning: true });
    if (LF.patchLambert) LF.patchLambert(mat);
    const hm = [(pv.hipL[0] + pv.hipR[0]) * .5, (pv.hipL[1] + pv.hipR[1]) * .5, (pv.hipL[2] + pv.hipR[2]) * .5];
    const pivMap = { head: pv.neck, torso: hm, uarmL: pv.shoulderL, farmL: pv.elbowL, uarmR: pv.shoulderR, farmR: pv.elbowR,
      thighL: pv.hipL, shinL: pv.kneeL, thighR: pv.hipR, shinR: pv.kneeR };
    const names = LF_VOX_PARTS, parts = {}, bones = [];
    for (let i = 0; i < names.length; i++) { const b = new THREE.Bone(); b.name = names[i]; parts[names[i]] = b; bones.push(b); }
    parts.torso.rotation.order = parts.head.rotation.order = 'YXZ';
    const pelvis = new THREE.Bone(); pelvis.name = 'pelvis'; pelvis.rotation.order = 'YXZ'; pelvis.position.set(hm[0], hm[1], hm[2]); bones.push(pelvis);
    const at = (c, p, pc, pp) => { c.position.set(pc[0] - pp[0], pc[1] - pp[1], pc[2] - pp[2]); p.add(c); };
    at(parts.torso, pelvis, hm, hm); at(parts.head, parts.torso, pv.neck, hm);
    at(parts.uarmL, parts.torso, pv.shoulderL, hm); at(parts.farmL, parts.uarmL, pv.elbowL, pv.shoulderL);
    at(parts.uarmR, parts.torso, pv.shoulderR, hm); at(parts.farmR, parts.uarmR, pv.elbowR, pv.shoulderR);
    at(parts.thighL, pelvis, pv.hipL, hm); at(parts.shinL, parts.thighL, pv.kneeL, pv.hipL);
    at(parts.thighR, pelvis, pv.hipR, hm); at(parts.shinR, parts.thighR, pv.kneeR, pv.hipR);
    const mesh = new THREE.SkinnedMesh(geo, mat); mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false;
    mesh.add(pelvis); mesh.updateMatrixWorld(true); mesh.bind(new THREE.Skeleton(bones));
    const root = new THREE.Group(); root.rotation.order = 'YXZ'; root.visible = false; root.add(mesh);
    const kneeY = (pv.kneeL[1] + pv.kneeR[1]) * .5;
    return (rigs[k] = { root, pelvis, parts, hm, h: d.h, thighLen: hm[1] - kneeY, rest: d.rest, mesh: true });
  }
  const LF_VOX_PARTS = ['head', 'torso', 'uarmL', 'farmL', 'uarmR', 'farmR', 'thighL', 'shinL', 'thighR', 'shinR'];

  // ---------- (round 8, Claude) a face for each voxel body, cut from the person's studio picture (people3d/tools/face_decal.py):
  // one 126 x 168 tile each in img/faces.webp (1024 x 512: six 170 x 256 cells to a row, two rows, the tile at (22, 44) in its cell),
  // laid on a grid at half-cell steps that is draped over the front of the voxel head (smoothed, but never behind a column it covers),
  // fixed to the head so it nods and turns with it.
  // FACE_RECT: the tile's rectangle [x0, y0, x1, y1] in the body's cells (eye line on the stamped eye row, eye-to-mouth 4% of the height).
  const FACE_RECT = {0: [-3.57, 79.46, 5.57, 91.64], 1: [-4.07, 79.46, 5.07, 91.64], 2: [-4.07, 78.46, 5.07, 90.64], 3: [-4.07, 78.46, 5.07, 90.64], 4: [-4.07, 78.46, 5.07, 90.64], 5: [-2.61, 54.70, 3.61, 63.00], 6: [-2.11, 53.70, 4.11, 62.00], 7: [-2.61, 53.70, 3.61, 62.00], 8: [-4.07, 78.46, 5.07, 90.64], 9: [-2.61, 54.70, 3.61, 63.00], 10: [-2.61, 53.70, 3.61, 62.00]};
  const FACE_HIDE = {0: [[207,145,93], [-2,86,-2,88,-1,86,-1,88,0,83,1,83,2,86,2,88,3,86,3,88]], 1: [[237,195,157], [-3,86,-3,88,-2,86,-2,88,-1,83,0,83,1,83,2,86,2,88,3,86,3,88]], 2: [[216,163,123], [-3,85,-3,87,-2,85,-2,87,-1,81,0,81,1,81,2,85,2,87,3,85,3,87]], 3: [[233,185,146], [-3,85,-3,87,-2,85,-2,87,-1,81,0,81,1,81,2,85,2,87,3,85,3,87]], 4: [[219,161,114], [-3,85,-3,87,-2,85,-2,87,-1,80,0,80,1,80,2,85,2,87,3,85,3,87]], 5: [[206,145,113], [-2,59,-2,60,0,57,2,59,2,60]], 6: [[195,145,119], [-1,58,-1,60,0,55,1,55,2,58,2,60]], 7: [[238,196,171], [-2,58,-2,59,0,56,2,58,2,59]], 8: [[233,189,147], [-3,85,-3,87,-2,85,-2,87,-1,80,0,80,1,80,2,85,2,87,3,85,3,87]], 9: [[235,179,153], [-2,59,-2,60,0,57,2,59,2,60]], 10: [[238,195,179], [-2,58,-2,60,0,55,2,58,2,60]]};
  // FACE_HIDE: [skin RGB, x, y, x, y, ...]: the eyes, brows and mouth that limbs2.py stamped on the cells. Under a face they turn to skin,
  // so a stamped eye at the head's edge no longer shows on the cheek's side in a three-quarter view.
  function hideStamped(k, q, c, cnt) {
    const H = FACE_HIDE[k]; if (!H) return;
    const best = new Map();
    for (let i = 0; i < cnt; i++) { const key = (q[i * 3] + 128) * 256 + (q[i * 3 + 1] + 128), b = best.get(key); if (b === undefined || q[i * 3 + 2] > q[b * 3 + 2]) best.set(key, i); }
    const sk = H[0], L = H[1];
    for (let j = 0; j < L.length; j += 2) { const i = best.get((L[j] + 128) * 256 + (L[j + 1] + 128)); if (i !== undefined) { c[i * 3] = sk[0]; c[i * 3 + 1] = sk[1]; c[i * 3 + 2] = sk[2]; } }
  }
  let faceMat = null;
  function faceMaterial() {
    if (faceMat) return faceMat;
    const tex = new THREE.TextureLoader().load(LF.faceAtlas || 'img/faces.webp');
    if (LF.renderer && LF.renderer.outputEncoding === THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 4;
    const m = new THREE.MeshLambertMaterial({ map: tex, transparent: true, alphaTest: 0.02, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -40 });   // a coarse (16-bit) depth buffer cannot tell a few millimetres apart
    faceMat = LF.patchLambert ? LF.patchLambert(m) : m;   // joins the month's painting like the bodies
    return faceMat;
  }
  if (typeof document !== 'undefined' && !LF.noFaces) faceMaterial();   // start the atlas loading now, so a face is never drawn before its picture
  function buildFace(k, q, start, cnt, piv) {
    const R = FACE_RECT[k]; if (!R) return null;
    const front = new Map();   // column (x, y) -> z of its front face
    for (let i = start; i < start + cnt; i++) {
      const key = (q[i * 3] + 128) * 256 + (q[i * 3 + 1] + 128), z = q[i * 3 + 2] + 1, f = front.get(key);
      if (f === undefined || z > f) front.set(key, z);
    }
    const gx0 = Math.floor(R[0] * 2) / 2, gx1 = Math.ceil(R[2] * 2) / 2, gy0 = Math.floor(R[1] * 2) / 2, gy1 = Math.ceil(R[3] * 2) / 2;
    const nx = Math.round((gx1 - gx0) * 2) + 1, ny = Math.round((gy1 - gy0) * 2) + 1, n = nx * ny;
    let D = new Float32Array(n).fill(NaN);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const X = gx0 + i * .5, Y = gy0 + j * .5;
      const xs = Number.isInteger(X) ? [X - 1, X] : [Math.floor(X)], ys = Number.isInteger(Y) ? [Y - 1, Y] : [Math.floor(Y)];
      let d = -1e9;
      for (const cx of xs) for (const cy of ys) { const f = front.get((cx + 128) * 256 + (cy + 128)); if (f !== undefined && f > d) d = f; }
      if (d > -1e8) D[j * nx + i] = d;
    }
    const C = D.slice();   // the columns the face really covers
    for (let pass = 0; pass < 40; pass++) {   // past the head's edge (the chin's overhang, the cheeks' sides): grow inward values outward
      let left = 0; const E = D.slice();
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        if (!isNaN(D[j * nx + i])) continue;
        let d = -1e9;
        for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const ii = i + a, jj = j + b; if (ii < 0 || jj < 0 || ii >= nx || jj >= ny) continue; const v = D[jj * nx + ii]; if (!isNaN(v) && v > d) d = v; }
        if (d > -1e8) E[j * nx + i] = d; else left++;
      }
      D = E; if (!left) break;
    }
    for (let pass = 0; pass < 40; pass++) {   // drape: smooth, then push back up wherever a covered column would poke through
      const T = new Float32Array(n);
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        let w = 0, t = 0;
        for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const ii = i + a, jj = j + b; if (ii < 0 || jj < 0 || ii >= nx || jj >= ny) continue; const v = D[jj * nx + ii]; if (isNaN(v)) continue; const k2 = (a ? 1 : 2) * (b ? 1 : 2); w += k2; t += k2 * v; }
        const c = C[j * nx + i]; T[j * nx + i] = w ? (isNaN(c) ? t / w : Math.max(c, t / w)) : D[j * nx + i];
      }
      D = T;
    }
    const col = k % 6, row = Math.floor(k / 6), eu = .5 / 126, ev = .5 / 168;
    const pos = new Float32Array(n * 3), uv = new Float32Array(n * 2);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const v = j * nx + i, X = gx0 + i * .5, Y = gy0 + j * .5;
      pos[v * 3] = X - (piv[0] + .5); pos[v * 3 + 1] = Y - piv[1]; pos[v * 3 + 2] = (isNaN(D[v]) ? 0 : D[v]) + .2 - (piv[2] + .5);
      const fu = Math.min(1 - eu, Math.max(eu, (X - R[0]) / (R[2] - R[0]))), fv = Math.min(1 - ev, Math.max(ev, (Y - R[1]) / (R[3] - R[1])));
      uv[v * 2] = (col * 170 + 22 + fu * 126) / 1024; uv[v * 2 + 1] = 1 - (row * 256 + 44 + (1 - fv) * 168) / 512;
    }
    const idx = [];
    for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i, b = a + 1, c = a + nx + 1, d = a + nx; idx.push(a, b, c, a, c, d); }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    // normals from a smoothed copy of the depth grid: the grid itself steps with the voxels, and its own normals banded the face dark
    let S = Float32Array.from(D, v => isNaN(v) ? 0 : v);
    for (let pass = 0; pass < 4; pass++) {
      const T = new Float32Array(n);
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        let w = 0, t = 0;
        for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const ii = i + a, jj = j + b; if (ii < 0 || jj < 0 || ii >= nx || jj >= ny) continue; const k2 = (a ? 1 : 2) * (b ? 1 : 2); w += k2; t += k2 * S[jj * nx + ii]; }
        T[j * nx + i] = t / w;
      }
      S = T;
    }
    const nrm = new Float32Array(n * 3);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const v = j * nx + i, gx = (S[j * nx + Math.min(nx - 1, i + 1)] - S[j * nx + Math.max(0, i - 1)]) / ((Math.min(nx - 1, i + 1) - Math.max(0, i - 1)) * .5);
      const gy = (S[Math.min(ny - 1, j + 1) * nx + i] - S[Math.max(0, j - 1) * nx + i]) / ((Math.min(ny - 1, j + 1) - Math.max(0, j - 1)) * .5);
      const ax = -gx * .6, ay = -gy * .6, l = Math.hypot(ax, ay, 1);
      nrm[v * 3] = ax / l; nrm[v * 3 + 1] = ay / l; nrm[v * 3 + 2] = 1 / l;
    }
    geo.setIndex(idx); geo.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
    const m = new THREE.Mesh(geo, faceMaterial());
    m.frustumCulled = false; m.castShadow = false; m.receiveShadow = false; m.renderOrder = 1;
    return m;
  }

  function buildRig(k) {
    if (MESH[k]) return buildMeshRig(k);
    askMesh(k);
    const vox = window.LF_VOX, d = vox && vox.people && vox.people[k];
    if (!d || !d.q || d.q[0] === '<') return null;
    const q = b64(d.q, true), c = b64(d.c, false), pv = d.piv, nm = d.nm ? b64(d.nm, false) : null;
    if (!LF.noFaces && FACE_RECT[k]) hideStamped(k, q, c, d.counts[0]);   // (round 8) the head is the first part in q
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
      const rot = d.rest ? (name === 'uarmL' || name === 'farmL' ? -d.rest.L : name === 'uarmR' || name === 'farmR' ? d.rest.R : 0) : 0;
      const m = new THREE.Mesh(buildPartGeo(q, c, off, cnt, pivMap[name], rot, nm, name === 'head' ? 1.0 : SMOOTH), MAT);
      m.castShadow = true; m.receiveShadow = false; m.frustumCulled = false;   // (round 8) no self-shadow: coarse shadow texels smeared the faces
      if (name === 'torso' || name === 'head') m.rotation.order = 'YXZ';
      parts[name] = m;
      off += cnt;
    }
    const attach = (child, parent, pC, pP, rot) => {   // rot: the parent arm's own turn, which carries the elbow with it
      const ex = pC[0] - pP[0], ey = pC[1] - pP[1], cr = Math.cos(rot || 0), sr = Math.sin(rot || 0);
      child.position.set(ex * cr - ey * sr, ex * sr + ey * cr, pC[2] - pP[2]);
      parent.add(child);
    };
    attach(parts.torso,  pelvis,       hm,           hm);
    attach(parts.head,   parts.torso,  pv.neck,      hm);
    attach(parts.uarmL,  parts.torso,  pv.shoulderL, hm);
    attach(parts.farmL,  parts.uarmL,  pv.elbowL,    pv.shoulderL, d.rest ? -d.rest.L : 0);
    attach(parts.uarmR,  parts.torso,  pv.shoulderR, hm);
    attach(parts.farmR,  parts.uarmR,  pv.elbowR,    pv.shoulderR, d.rest ? d.rest.R : 0);
    attach(parts.thighL, pelvis,       pv.hipL,      hm);
    attach(parts.shinL,  parts.thighL, pv.kneeL,     pv.hipL);
    attach(parts.thighR, pelvis,       pv.hipR,      hm);
    attach(parts.shinR,  parts.thighR, pv.kneeR,     pv.hipR);
    if (!LF.noFaces) { const face = buildFace(k, q, 0, d.counts[0], pv.neck); if (face) parts.head.add(face); }   // (round 8) the head is the first part in q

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
    if (rig.rest) { rig.parts.uarmL.rotation.z -= rig.rest.L || 0; rig.parts.uarmR.rotation.z += rig.rest.R || 0; }   // a mesh's arms stand a little out: let them hang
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
    if (rig.mesh) { const ls = up ? .001 : 1; rig.parts.thighL.scale.setScalar(ls); rig.parts.thighR.scale.setScalar(ls); }
    else rig.parts.thighL.visible = rig.parts.shinL.visible =
      rig.parts.thighR.visible = rig.parts.shinR.visible = !up;
    rig.root.visible = true;
    return rig;
  };
})();
