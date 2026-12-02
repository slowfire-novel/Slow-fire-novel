// art_core.js — walls, frames, the texture cache and the per-frame updater (Gemini Neon, art round 1)
// art_core.js — Wall resolver, mesh builders, LRU texture cache, room/outdoor updater
(function () {
  'use strict';
  const LF = (window.LF = window.LF || {});

  const MAX_TEX = 8;
  const LOAD_DIST_MURAL = 24, UNLOAD_DIST_MURAL = 34;
  const LOAD_DIST_POSTER = 14, UNLOAD_DIST_POSTER = 22;

  const FACE_ROT = { S: 0, E: Math.PI * 0.5, N: Math.PI, W: -Math.PI * 0.5 };
  const FACE_NORM = {
    S: [0, 0, 1], N: [0, 0, -1], E: [1, 0, 0], W: [-1, 0, 0]
  };
  const FACE_RIGHT = {
    S: [1, 0, 0], N: [-1, 0, 0], E: [0, 0, -1], W: [0, 0, 1]
  };

  let _loader = null;
  let _maxAniso = 1;
  let _useSRGB = false;
  let _tickAcc = 0;
  let _lastRoomId = null;
  let _mountedRooms = false;
  let _mountedGym = false;

  // Shared backing materials (not in outlineSkip so painted ink frames them)
  let _matPlaster = null;
  let _matBoard = null;
  let _matFrame = null;
  let _matHit = null;

  // Entries: { id, kind, pos:[x,y,z], group, artMesh, hitMesh, mat, loaded }
  const _outdoor = [];
  const _outdoorHits = [];
  const _roomGroups = Object.create(null); // roomId -> THREE.Group
  const _roomEntries = Object.create(null); // roomId -> [entry]
  const _roomHits = Object.create(null);    // roomId -> [hitMesh]

  // LRU texture cache: id -> { tex, entry, lastUsed }
  const _cache = new Map();
  const _loading = new Set();
  let _useSeq = 0;

  function addOutlineSkip(obj) {
    const s = LF.outlineSkip;
    if (!s || !obj) return;
    if (typeof s.add === 'function') s.add(obj);
    else if (Array.isArray(s) && s.indexOf(obj) === -1) s.push(obj);
  }

  function artUrlSmall(id) {
    const base = LF.ART_BASE != null ? LF.ART_BASE : '../img/';
    return base + id + '_s.webp';
  }

  function ensureSharedMats() {
    if (_matPlaster) return;
    _matPlaster = new THREE.MeshLambertMaterial({ color: 0xd8d0c0 });
    _matBoard   = new THREE.MeshLambertMaterial({ color: 0x2a2724 });
    _matFrame   = new THREE.MeshLambertMaterial({ color: 0x3a2d22 });
    _matHit     = new THREE.MeshBasicMaterial({ visible: false });
  }

  // ── Mesh builder (plaster mural / street poster / framed room art) ──
  function buildArtUnit(id, kind, w, h, indoor) {
    ensureSharedMats();
    const meta = LF.ART_DATA.items[id];
    const g = new THREE.Group();

    const isMural  = kind === 'mural';
    const isPoster = kind === 'poster';
    const depth = isMural ? 0.08 : (isPoster ? 0.04 : 0.03);
    const rim   = isMural ? 0.08 : (isPoster ? 0.03 : 0.04);
    const backMat = isMural ? _matPlaster : (isPoster ? _matBoard : _matFrame);

    // Backing slab sits proud of wall (+z in local space)
    const back = new THREE.Mesh(
      new THREE.BoxGeometry(w + rim * 2, h + rim * 2, depth),
      backMat
    );
    back.position.z = depth * 0.5;
    g.add(back);

    // Art plane slightly proud of backing
    const artMat = new THREE.MeshBasicMaterial({
      color: meta.tone,
      toneMapped: false
    });
    const artMesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), artMat);
    artMesh.position.z = depth + 0.008;
    artMesh.userData.artId = id;
    addOutlineSkip(artMesh);
    g.add(artMesh);

    // Invisible padded hit target for small posters (phone thumb ergonomics)
    let hitMesh = artMesh;
    if (isPoster) {
      hitMesh = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.4, h * 1.4), _matHit);
      hitMesh.position.z = depth + 0.015;
      hitMesh.userData.artId = id;
      addOutlineSkip(hitMesh);
      g.add(hitMesh);
    }

    return {
      id: id,
      kind: kind,
      indoor: !!indoor,
      group: g,
      artMesh: artMesh,
      hitMesh: hitMesh,
      mat: artMat,
      loaded: false,
      pos: [0, 0, 0]
    };
  }

  // ── LRU Texture Cache ──
  function detachEntry(entry) {
    const meta = LF.ART_DATA.items[entry.id];
    entry.mat.map = null;
    entry.mat.color.setHex(meta ? meta.tone : 0x888888);
    entry.mat.needsUpdate = true;
    entry.loaded = false;
  }

  function releaseTex(id) {
    const rec = _cache.get(id);
    if (!rec) return;
    _cache.delete(id);
    if (rec.entry) detachEntry(rec.entry);
    if (rec.tex) rec.tex.dispose();
  }

  function evictIfNeeded(keepId) {
    while (_cache.size > MAX_TEX) {
      let oldestId = null, oldestSeq = Infinity;
      _cache.forEach(function (rec, id) {
        if (id !== keepId && rec.lastUsed < oldestSeq) {
          oldestSeq = rec.lastUsed;
          oldestId = id;
        }
      });
      if (!oldestId) break;
      releaseTex(oldestId);
    }
  }

  function requestTex(entry) {
    const id = entry.id;
    const existing = _cache.get(id);
    if (existing) {
      existing.lastUsed = ++_useSeq;
      if (!entry.loaded) {
        entry.mat.map = existing.tex;
        entry.mat.needsUpdate = true;
        entry.loaded = true;
      }
      return;
    }
    if (_loading.has(id) || !_loader) return;
    _loading.add(id);

    _loader.load(
      artUrlSmall(id),
      function onLoad(tex) {
        _loading.delete(id);
        tex.minFilter = THREE.LinearMipmapLinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.anisotropy = _maxAniso;
        if (_useSRGB) tex.encoding = THREE.sRGBEncoding;

        _cache.set(id, { tex: tex, entry: entry, lastUsed: ++_useSeq });
        entry.mat.map = tex;
        { const l = entry.indoor ? 0.95 : (entry.lift || 1); entry.mat.color.setRGB(l, l, l); }
        entry.mat.needsUpdate = true;
        entry.loaded = true;
        evictIfNeeded(id);
      },
      undefined,
      function onErr() {
        _loading.delete(id);
      }
    );
  }

  // ── LF.halls Wall Resolver (with Main St fallback) ──
  function resolveHall(spec, usedFaces) {
    const halls = LF.halls;
    if (!Array.isArray(halls) || !halls.length) return null;
    const t = spec.hall;

    // 1. Exact match by name + (i0, j0)
    for (let i = 0; i < halls.length; i++) {
      const h = halls[i];
      if (!h) continue;
      if (h.name === t.name &&
          Math.abs(h.i0 - t.i0) <= 1 &&
          Math.abs(h.j0 - t.j0) <= 1) {
        const key = i + ':' + spec.face;
        if (!usedFaces.has(key)) {
          usedFaces.add(key);
          return h;
        }
      }
    }

    // 2. Fallback: nearest existing shop on the same side of Main Street
    if (spec.side === 'mainN' || spec.side === 'mainS') {
      const targetJ = spec.side === 'mainN' ? 81 : 92;
      let bestIdx = -1, bestDist = Infinity;
      for (let i = 0; i < halls.length; i++) {
        const h = halls[i];
        if (!h || h.name !== 'shop') continue;
        if (Math.abs(h.j0 - targetJ) > 1) continue;
        const key = i + ':' + spec.face;
        if (usedFaces.has(key)) continue;
        const d = Math.abs(h.i0 - t.i0);
        if (d < bestDist) { bestDist = d; bestIdx = i; }
      }
      if (bestIdx >= 0) {
        usedFaces.add(bestIdx + ':' + spec.face);
        return halls[bestIdx];
      }
    }

    // 3. Name-only fallback for unique landmarks (e.g. courthouse, north hall)
    if (!spec.side && t.name !== 'shop') {
      for (let i = 0; i < halls.length; i++) {
        const h = halls[i];
        if (!h || h.name !== t.name) continue;
        const key = i + ':' + spec.face;
        if (!usedFaces.has(key)) {
          usedFaces.add(key);
          return h;
        }
      }
    }

    return null;
  }

  function mountOutdoor(scene) {
    const data = LF.ART_DATA;
    if (!data || !scene) return;
    const usedFaces = new Set();

    for (let i = 0; i < data.outdoor.length; i++) {
      const spec = data.outdoor[i];
      const meta = data.items[spec.id];
      if (!meta) continue;

      const h = resolveHall(spec, usedFaces);
      if (!h) continue; // lot failed & no fallback -> skip silently

      const cx = (h.i0 != null && h.w != null) ? (h.i0 + h.w * 0.5) : h.x;
      const cz = (h.j0 != null && h.d != null) ? (h.j0 + h.d * 0.5) : h.z;
      const face = spec.face;
      const wallW = (face === 'N' || face === 'S') ? h.w : h.d;
      const wallDepthHalf = ((face === 'N' || face === 'S') ? h.d : h.w) * 0.5;
      const wallH = (h.top != null ? h.top : h.y + 4) - h.y;

      const aspect = meta.h / meta.w;
      let pw = spec.w;
      let ph = pw * aspect;

      if (spec.kind === 'mural') {
        const maxW = Math.max(1.2, wallW - 0.5);
        const maxH = Math.max(1.2, wallH - 1.1);
        const scale = Math.min(1, maxW / pw, maxH / ph);
        pw *= scale;
        ph *= scale;
      } else {
        const maxW = Math.max(0.8, wallW - 0.4);
        if (pw > maxW) { pw = maxW; ph = pw * aspect; }
      }

      const entry = buildArtUnit(spec.id, spec.kind, pw, ph, false);
      const n = FACE_NORM[face];
      const r = FACE_RIGHT[face];
      const uOff = spec.uOff || 0;
      const wallOut = wallDepthHalf + 0.02;

      const px = cx + n[0] * wallOut + r[0] * uOff;
      const pz = cz + n[2] * wallOut + r[2] * uOff;
      // (mural revision) murals hang with their lower edge just above the ground-floor door, posters at eye level
      const py = spec.kind === 'mural'
        ? Math.min(h.y + wallH - ph * 0.5 - 0.15, h.y + 1.35 + ph * 0.5)
        : h.y + 1.55;

      entry.lift = spec.lift || 1.0;   // night pictures (fh_1, fh_2) are lifted so they still read in daylight
      entry.group.position.set(px, py, pz);
      entry.group.rotation.y = FACE_ROT[face];
      entry.pos[0] = px; entry.pos[1] = py; entry.pos[2] = pz;

      scene.add(entry.group);
      _outdoor.push(entry);
      _outdoorHits.push(entry.hitMesh);
    }
  }

  // ── Room & Gym Mounting ──
  function buildRoomGroup(roomId, list) {
    const g = new THREE.Group();
    g.visible = false;
    const entries = [];
    const hits = [];

    for (let i = 0; i < list.length; i++) {
      const spec = list[i];
      const meta = LF.ART_DATA.items[spec.id];
      if (!meta) continue;

      const pw = spec.w;
      const ph = pw * (meta.h / meta.w);
      const entry = buildArtUnit(spec.id, 'frame', pw, ph, true);
      entry.group.position.set(spec.x, spec.y, spec.z);
      entry.group.rotation.y = FACE_ROT[spec.face] || 0;
      entry.pos[0] = spec.x; entry.pos[1] = spec.y; entry.pos[2] = spec.z;

      g.add(entry.group);
      entries.push(entry);
      hits.push(entry.hitMesh);
    }

    _roomGroups[roomId] = g;
    _roomEntries[roomId] = entries;
    _roomHits[roomId] = hits;
    return g;
  }

  function tryMountRooms() {
    const rooms = LF.ART_DATA && LF.ART_DATA.rooms;
    if (!rooms) return;

    if (!_mountedRooms && LF.roomScene) {
      _mountedRooms = true;
      Object.keys(rooms).forEach(function (rid) {
        if (rid === 'gym') return;
        LF.roomScene.add(buildRoomGroup(rid, rooms[rid]));
      });
    }
    if (!_mountedGym && LF.gymScene && rooms.gym) {
      _mountedGym = true;
      const g = buildRoomGroup('gym', rooms.gym);
      g.visible = true; // gymScene is only rendered when gym is active
      LF.gymScene.add(g);
    }
  }

  // ── Per-frame (throttled) Update ──
  function setRoomLoaded(roomId, load) {
    const list = _roomEntries[roomId];
    if (!list) return;
    for (let i = 0; i < list.length; i++) {
      if (load) requestTex(list[i]);
      else releaseTex(list[i].id);
    }
  }

  function update(dt, focusPos, sunFactor) {
    _tickAcc += dt || 0.016;
    if (_tickAcc < 0.3) return;
    _tickAcc = 0;

    if (!_mountedRooms || !_mountedGym) tryMountRooms();

    const activeId = LF.activeRoomId || ((LF.gym || LF.gymOn) ? 'gym' : null);

    // Handle room transitions
    if (activeId !== _lastRoomId) {
      if (_lastRoomId) {
        if (_roomGroups[_lastRoomId] && _lastRoomId !== 'gym') {
          _roomGroups[_lastRoomId].visible = false;
        }
        setRoomLoaded(_lastRoomId, false);
      }
      if (activeId) {
        if (_roomGroups[activeId]) _roomGroups[activeId].visible = true;
        setRoomLoaded(activeId, true);
      }
      _lastRoomId = activeId;
    }

    // Outdoor distance gating & daylight tint (skipped while inside a room)
    if (activeId || !focusPos) return;
    const fx = focusPos.x, fz = focusPos.z;
    const sun = sunFactor != null ? Math.max(0, Math.min(1, sunFactor)) : 1;
    const tint = 0.58 + 0.42 * sun;

    for (let i = 0; i < _outdoor.length; i++) {
      const e = _outdoor[i];
      const dx = e.pos[0] - fx;
      const dz = e.pos[2] - fz;
      const d2 = dx * dx + dz * dz;
      const loadR = e.kind === 'mural' ? LOAD_DIST_MURAL : LOAD_DIST_POSTER;
      const dropR = e.kind === 'mural' ? UNLOAD_DIST_MURAL : UNLOAD_DIST_POSTER;

      if (d2 <= loadR * loadR) {
        requestTex(e);
        if (e.loaded) { const l = tint * (e.lift || 1); e.mat.color.setRGB(l, l, l); }
      } else if (d2 >= dropR * dropR && e.loaded) {
        releaseTex(e.id);
      }
    }
  }

  function init(scene, renderer) {
    _loader = new THREE.TextureLoader();
    if (renderer) {
      if (renderer.capabilities && renderer.capabilities.getMaxAnisotropy) {
        _maxAniso = Math.min(4, renderer.capabilities.getMaxAnisotropy());
      }
      _useSRGB = (renderer.outputEncoding === THREE.sRGBEncoding);
    }
    mountOutdoor(scene);
    tryMountRooms();
  }

  LF.art = {
    init: init,
    update: update,
    getOutdoorHits: function () { return _outdoorHits; },
    getRoomHits: function (roomId) { return _roomHits[roomId] || []; }
  };
})();
