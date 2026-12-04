// speakers.js — music heard only near its source: the eight album speakers, the bar's band, and ten nature-music zones.
// Designed and written by Gemini Neon (round 8: the design and Parts 1a and 1b-i in chat 7977b8b120cdf5bc, Part 1b-ii in chat 00aab960c7a7aa2e); integrated by Claude.
(function () {
  'use strict';
  const LF = window.LF = window.LF || {};

  const MB = (location.pathname.indexOf('/yueling/') >= 0 ? '../music/' : 'music/');

  const FILES = {
    hymn:      MB + 'huode/audio/life_wenyinuo.mp3',
    lezi:      MB + 'huode/audio/life_lezi.mp3',
    jidayou:   MB + 'huode/audio/life_jidayou.mp3',
    jianglie:  MB + 'huode/audio/life_jianglie.mp3',
    tonggu:    MB + 'huode/audio/tonggu.mp3',
    longlamp:  MB + 'ground/audio/more_changming.mp3',
    anthem83:  MB + 'ground/audio/more_anthem83.mp3',
    bells83:   MB + 'ground/audio/more_eighty_three.mp3',
    onepixel:  MB + 'ground/audio/one_pixel_v2.mp3',
    ripples:   MB + 'ground/audio/more_ripples.mp3',
    morels:    MB + 'ground/audio/more_morels.mp3',
    spring:    MB + 'nature/spring.mp3',
    autumn:    MB + 'nature/autumn.mp3',
    winter:    MB + 'nature/winter.mp3',
    hardtimes: MB + 'nature/hardtimes.mp3',
    stlouis:   MB + 'nature/stlouis.mp3',
    volga:     MB + 'nature/volga.mp3',
    hadtobe:   MB + 'nature/hadtobe.mp3',
    gymno:     MB + 'nature/gymno.mp3',
    // (4 Dec, the author kept all eight takes of the two songs: "I am satisfied with all 8, can you find a way to fit all of them into the world") four takes each, heard in turn
    dong:      [1, 2, 3, 4].map(function (k) { return MB + 'nature/dong_' + k + '.mp3'; }),
    zouxikou:  [1, 2, 3, 4].map(function (k) { return MB + 'nature/zouxikou_' + k + '.mp3'; })
  };

  // --- Helpers for room/world conditions ---
  function roomOpen(id) {
    const r = LF.rooms && LF.rooms[id];
    return r && typeof r.isOpen === 'function' ? !!r.isOpen() : true;
  }
  function inMonths(m, a, b) { return m >= a && m <= b; }
  function inHours(h, a, b) {
    return a <= b ? (h >= a && h < b) : (h >= a || h < b);
  }
  function isStargazing(E) {
    if (E.m !== 8) return false; // November (0 = March)
    if (LF.act && LF.act.m === 8 && !LF.act.ride && !LF.act.kind) return true;   // (integration) the 观星 act
    // Fallback: first-person near the stargazing car at (142, 142)
    if (LF.fp && !LF.inRoom && !LF.gym) {
      const dx = LF.fp[0] - 142, dz = LF.fp[2] - 142;
      return (dx * dx + dz * dz) < 100;
    }
    return false;
  }

  // --- Bar setlist (repeating 2-song cycle on shared clock) ---
  // (integration, 4 Dec) The durations are the files' real lengths and are no longer changed when metadata loads. They stood at 210 and 240 s
  // (the files run 109.3 and 98.3 s) and were corrected on load, and since the place in the cycle is the wall clock modulo the cycle's length,
  // each correction threw the set to an arbitrary other place: the band changed song once or twice in a listener's first seconds.
  // If a file is replaced, put its length here (ffprobe); a mismatch over half a second is warned about in the console.
  const BAR_SET = [
    { type: 'song',  key: 'jidayou',  src: FILES.jidayou,  dur: 109.3 },
    { type: 'pause', key: 'pause1',   src: null,           dur: 12  },
    { type: 'song',  key: 'jianglie', src: FILES.jianglie, dur: 98.3 },
    { type: 'pause', key: 'pause2',   src: null,           dur: 14  }
  ];
  const BAR_PHASE = 41; // prime offset in seconds

  // --- Bell tower real-time cycle: 1 full play (212 s), then 600 s silence ---
  // (integration, 4 Dec) playDur is the file's real length, fixed. It stood at 300 and dropped to 212 when the file's metadata arrived,
  // which moved the cycle under the listener: two times in three the bells fell silent the moment they had loaded.
  const BELL_CYCLE = {
    playDur: 212,
    restDur: 600,
    phase:   113
  };

  // --- 9 Speakers ---
  // kind: 'room' | 'gym' | 'outdoor' | 'act'
  // localPos: speaker position in room/gym coordinates [x, y, z]
  // worldPos: door or outdoor source position [x, z] (y from gy(x, z) unless worldY set)
  const SPEAKERS = [
    {
      id: 'ask', kind: 'room', roomId: 'ask', src: FILES.hymn,
      worldPos: [86.0, 47.4], localPos: [-1.4, 0.9, 0.4],
      inGain: 0.55, outGain: 0.16, outLP: 500, rIn: 1.2, rOut: 5.0,
      phase: 17, sticky: true,
      cond: function (E) { return roomOpen('ask'); }
    },
    {
      id: 'studio', kind: 'room', roomId: 'studio', src: FILES.longlamp,
      worldPos: [61.4, 104.4], localPos: [0.9, 0.95, 0.8],
      inGain: 0.42, outGain: 0.10, outLP: 450, rIn: 1.0, rOut: 4.0,
      phase: 53, sticky: true,
      cond: function (E) { return roomOpen('studio') && E.night > 0.35; }
    },
    {
      id: 'gym', kind: 'gym', src: FILES.anthem83,
      worldPos: [76.0, 93.6], localPos: [0.0, 3.6, 2.0],
      inGain: 0.52, outGain: 0.18, outLP: 550, rIn: 1.2, rOut: 5.5,
      phase: 89, sticky: true,
      cond: function (E) { return inHours(E.clock, 6, 23); }
    },
    {
      id: 'eatery', kind: 'room', roomId: 'eatery', src: FILES.lezi,
      worldPos: [64.4, 87.4], localPos: [-1.2, 1.35, 1.1],
      inGain: 0.45, outGain: 0.14, outLP: 550, rIn: 1.0, rOut: 4.5,
      phase: 131, sticky: true,
      cond: function (E) { return roomOpen('eatery'); }
    },
    {
      id: 'bells', kind: 'outdoor', src: FILES.bells83,
      worldPos: [79.0, 86.0], worldYOffset: 10.0,
      inGain: 0.58, outGain: 0.58, outLP: 18000, rIn: 4.0, rOut: 24.0,
      overviewMaxDist: 95, phase: BELL_CYCLE.phase, isBell: true, sticky: false,
      cond: function () { return getBellCyclePos(nowSec()).playing; }
    },
    {
      id: 'stargaze', kind: 'act', src: FILES.onepixel,
      worldPos: [142.0, 142.0],
      inGain: 0.62, outGain: 0.25, outLP: 1800, rIn: 1.5, rOut: 9.0,
      phase: 173, sticky: true,
      cond: function (E) { return isStargazing(E); }
    },
    {
      id: 'fair', kind: 'outdoor', src: FILES.tonggu,
      worldPos: [146.5, 108.5], worldYOffset: 3.2,
      inGain: 0.55, outGain: 0.55, outLP: 4500, rIn: 3.0, rOut: 18.0,
      overviewMaxDist: 85, phase: 197, sticky: true,
      cond: function (E, T) {
        return typeof LF.pulse === 'function' ? LF.pulse(T, 3.95, 4.985, 0.03) > 0 : (E.m === 4);
      }
    },
    {
      id: 'depot', kind: 'room', roomId: 'depot', src: FILES.ripples,
      worldPos: [125.8, 79.4], localPos: [0.0, 1.8, 2.0],
      inGain: 0.48, outGain: 0.15, outLP: 500, rIn: 1.2, rOut: 5.0,
      phase: 229, sticky: false, // must yield immediately to 大食歌女
      cond: function () { return roomOpen('depot') && !(LF.depotSinging && LF.depotSinging()); }
    },
    {
      id: 'bar', kind: 'room', roomId: 'bar', src: null, isBar: true,
      worldPos: [127.0, 92.0], worldY: 5.0, localPos: [0.0, 1.4, 2.0],
      inGain: 0.78, outGain: 0.26, outLP: 520, rIn: 1.5, rOut: 7.0,
      phase: BAR_PHASE, sticky: true,
      cond: function (E) { return LF.rooms && LF.rooms.bar ? roomOpen('bar') : inHours(E.clock, 19, 2.5); }   // (integration) the bar's hours until its room is registered
    }
  ];

  // --- 10 Nature Zones ---
  // Month index: 0=Mar, 1=Apr, 2=May, 3=Jun, 4=Jul, 5=Aug, 6=Sep, 7=Oct, 8=Nov, 9=Dec, 10=Jan, 11=Feb
  const ZONES = [
    {
      id: 'z_bog', worldPos: [28.0, 38.0], rIn: 3.5, rOut: 10.0, gain: 0.34,
      tracks: [
        { key: 'spring',  src: FILES.spring,  cond: function (E) { return inMonths(E.m, 0, 2) && inHours(E.clock, 6, 19); } },
        { key: 'ripples', src: FILES.ripples, cond: function (E) { return inMonths(E.m, 3, 6) && inHours(E.clock, 18, 23); } }
      ]
    },
    {
      id: 'z_swwoods', worldPos: [30.5, 101.9], rIn: 3.0, rOut: 9.0, gain: 0.34,
      tracks: [
        { key: 'morels', src: FILES.morels, cond: function (E) { return E.m === 2; } },
        { key: 'dong',   takes: FILES.dong, takePhase: 61, cond: function (E) { return E.m === 5; } }
      ]
    },
    {
      id: 'z_fort', worldPos: [40.0, 126.0], rIn: 3.0, rOut: 9.0, gain: 0.34,
      tracks: [
        { key: 'autumn', src: FILES.autumn, cond: function (E) { return inMonths(E.m, 6, 8); } }
      ]
    },
    {
      id: 'z_sled', worldPos: [10.0, 44.0], rIn: 3.5, rOut: 10.0, gain: 0.34,
      tracks: [
        { key: 'winter', src: FILES.winter, cond: function (E) { return inMonths(E.m, 9, 11); } }
      ]
    },
    {
      id: 'z_creek', worldPos: [150.0, 46.0], rIn: 2.5, rOut: 8.0, gain: 0.34,
      tracks: [
        { key: 'hardtimes', src: FILES.hardtimes, cond: function (E) { return inMonths(E.m, 3, 5); } }
      ]
    },
    {
      id: 'z_bridge', worldPos: [105.0, 89.0], worldY: 2.0, rIn: 2.0, rOut: 6.0, gain: 0.36,
      tracks: [
        { key: 'stlouis', src: FILES.stlouis, cond: function (E) { return inMonths(E.m, 2, 8) && inHours(E.clock, 18, 5); } }
      ]
    },
    {
      id: 'z_bank', worldPos: [96.0, 110.0], rIn: 3.5, rOut: 10.0, gain: 0.35,
      tracks: [
        { key: 'volga', src: FILES.volga, cond: function (E) { return E.m < 9 && inHours(E.clock, 17, 21); } }
      ]
    },
    {
      id: 'z_lawn', worldPos: [74.0, 86.0], rIn: 2.5, rOut: 8.0, gain: 0.34,
      yieldsToBells: true,
      tracks: [
        { key: 'hadtobe', src: FILES.hadtobe, cond: function (E) { return inMonths(E.m, 3, 5) && inHours(E.clock, 18, 22); } }
      ]
    },
    {
      id: 'z_golf', worldPos: [60.0, 25.0], rIn: 4.0, rOut: 12.0, gain: 0.32,
      tracks: [
        { key: 'gymno', src: FILES.gymno, cond: function (E) { return inMonths(E.m, 1, 7) && inHours(E.clock, 5, 8); } }
      ]
    },
    {
      id: 'z_fields', worldPos: [135.0, 128.0], rIn: 4.5, rOut: 14.0, gain: 0.34,
      tracks: [
        { key: 'zouxikou', takes: FILES.zouxikou, takePhase: 149, cond: function (E) { return inMonths(E.m, 4, 7) && inHours(E.clock, 6, 19); } }
      ]
    }
  ];

  // --- Shared-Clock Helpers ---
  function nowSec() { return Date.now() / 1000; }

  // Radio-style continuous position for looping speakers
  function getRadioPos(now, phase, duration) {
    if (!duration || !isFinite(duration) || duration <= 0) return 0;
    return ((now + phase) % duration + duration) % duration;
  }

  // Bell tower real-time cycle: playDur on, restDur off
  function getBellCyclePos(now) {
    const total = BELL_CYCLE.playDur + BELL_CYCLE.restDur;
    const pos = ((now + BELL_CYCLE.phase) % total + total) % total;
    if (pos < BELL_CYCLE.playDur) {
      return { playing: true, time: pos, remaining: BELL_CYCLE.playDur - pos };
    }
    return { playing: false, time: 0, remaining: total - pos };
  }

  // Bar 2-song setlist position on shared clock
  function getBarSetPos(now) {
    let total = 0;
    for (let i = 0; i < BAR_SET.length; i++) total += BAR_SET[i].dur;
    let pos = ((now + BAR_PHASE) % total + total) % total;
    for (let i = 0; i < BAR_SET.length; i++) {
      const seg = BAR_SET[i];
      if (pos < seg.dur) {
        return {
          index: i,
          type: seg.type,
          key: seg.key,
          src: seg.src,
          time: pos,
          remaining: seg.dur - pos
        };
      }
      pos -= seg.dur;
    }
    return { index: 0, type: 'song', key: BAR_SET[0].key, src: BAR_SET[0].src, time: 0, remaining: BAR_SET[0].dur };
  }

  // --- Sticky-Start & Zone Play/Rest State ---
  // Runtime state maps keyed by speaker/zone id (populated in Part 1b)
  const spState = Object.create(null);
  const znState = Object.create(null);

  function ensureSpState(id) {
    return spState[id] || (spState[id] = {
      stickyUntil: 0,    // timestamp (sec) until which a started track stays active
      lastInRange: 0,
      failed: false
    });
  }

  // Sticky rule for speakers: if condition is true while in reach, lock stickyUntil
  // to the end of the current track/segment so compressed world hours don't cut it off.
  function evalSpeakerActive(sp, E, T, inRange, now, remainingSec) {
    const st = ensureSpState(sp.id);
    if (st.failed) return false;
    const raw = sp.cond(E, T);
    if (!sp.sticky) {
      st.stickyUntil = 0;
      return raw;
    }
    if (!inRange) {
      // Clear sticky if listener has been away > 8s
      if (now - st.lastInRange > 8) st.stickyUntil = 0;
      return raw;
    }
    st.lastInRange = now;
    if (raw) {
      const rem = (remainingSec && remainingSec > 1) ? remainingSec : 180;
      st.stickyUntil = Math.max(st.stickyUntil, now + rem);
      return true;
    }
    return now < st.stickyUntil;
  }

  function ensureZnState(id) {
    return znState[id] || (znState[id] = {
      activeTrack: null, // { key, src } currently latched
      playsInRow: 0,     // 0, 1, or 2
      restUntil: 0,      // timestamp (sec) after 2 plays (120s rest)
      lastPlayedAt: 0,   // timestamp (sec) when last actively playing
      savedTime: 0,      // resume position if returning within 60s
      failedSrcs: Object.create(null),
      takeIdx: Object.create(null)   // per track key: which take of a several-take song is up
    });
  }

  // (integration, 4 Dec) A track may carry several takes of one song (tr.takes). The first visit starts on the take the shared clock points at,
  // so different visits meet different takes; after that each take that ends hands over to the next. A take that fails to load is skipped.
  function takeSrc(tr, st, now) {
    if (!tr.takes) return tr.src;
    const n = tr.takes.length;
    if (st.takeIdx[tr.key] == null) st.takeIdx[tr.key] = Math.floor((now + (tr.takePhase || 0)) / 180) % n;
    for (let k = 0; k < n; k++) {
      const q = (st.takeIdx[tr.key] + k) % n;
      if (!st.failedSrcs[tr.takes[q]]) { st.takeIdx[tr.key] = q; return tr.takes[q]; }
    }
    return null;
  }

  // Zone play/rest rule:
  // - Pick matching track (or keep latched track if still playing & in range).
  // - If resting (after 2 plays), return null.
  // - Start from 0 on arrival, unless played within last 60s (resume savedTime).
  function evalZoneTrack(zn, E, inRange, now, bellsPlaying) {
    const st = ensureZnState(zn.id);
    if (zn.yieldsToBells && bellsPlaying) return null;
    if (now < st.restUntil) return null;

    // If currently latched and listener is still in range, keep finishing the piece
    if (st.activeTrack && inRange) {
      if (st.recheck) {   // (integration, 4 Dec) a piece has just ended: it is played again (or its next take sung) only if its month and hour still hold
        st.recheck = false;
        let still = false;
        for (let i = 0; i < zn.tracks.length; i++) if (zn.tracks[i].key === st.activeTrack.key) still = !!zn.tracks[i].cond(E);
        if (!still) st.activeTrack = null;
      }
      if (st.activeTrack) return st.activeTrack;
    }
    if (!inRange) {
      // Keep savedTime for 60s, but release latch if away > 8s
      if (st.activeTrack && (now - st.lastPlayedAt > 8)) {
        st.activeTrack = null;
      }
      return null;
    }

    // Listener is in range and no track latched: find first matching non-failed track
    for (let i = 0; i < zn.tracks.length; i++) {
      const tr = zn.tracks[i];
      const src = takeSrc(tr, st, now);
      if (!src || st.failedSrcs[src]) continue;
      if (tr.cond(E)) {
        const resume = (now - st.lastPlayedAt <= 60 && st.lastTrackKey === tr.key && (!tr.takes || st.lastSrc === src)) ? st.savedTime : 0;
        st.activeTrack = { key: tr.key, src: src, startTime: resume, takes: tr.takes || null };
        st.lastTrackKey = tr.key; st.lastSrc = src;
        return st.activeTrack;
      }
    }
    return null;
  }

  // Called by Part 1b when a zone's audio element fires 'ended'
  function onZoneTrackEnded(znId, now) {
    const st = ensureZnState(znId);
    st.playsInRow += 1;
    st.savedTime = 0;
    st.lastPlayedAt = now;
    st.recheck = true;
    const at = st.activeTrack;
    if (at && at.takes) {   // a several-take song: the next take is up, now and for the next visit
      const n = at.takes.length; let q = (at.takes.indexOf(at.src) + 1) % n;
      for (let k = 0; k < n && st.failedSrcs[at.takes[q]]; k++) q = (q + 1) % n;
      st.takeIdx[at.key] = q;
      st.activeTrack = { key: at.key, src: at.takes[q], startTime: 0, takes: at.takes }; st.lastSrc = at.takes[q];
    }
    if (st.playsInRow >= 2) {
      st.playsInRow = 0;
      st.restUntil = now + 120; // 2-minute rest after 2 consecutive plays
      st.activeTrack = null;
    }
  }

  // (Part 1b continues inside this IIFE: listener, audio slots, arbitration, ducking, bar analyser)

  // =========================================================================
  // Part 1b-i: Listener position & 2-slot HTMLAudioElement pool
  // =========================================================================

  let AC = null;
  let barAnalyser = null;
  let barFreqBuf = null;

  // Smoothstep helper: 0 at edge0, 1 at edge1
  function smoothstep(edge0, edge1, x) {
    const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
    return t * t * (3 - 2 * t);
  }

  function groundY(x, z) {
    return typeof LF.gy === 'function' ? LF.gy(x, z) : 0;
  }

  // Returns current listener coordinates and mode:
  // { mode: 'room'|'gym'|'fp'|'overview', roomId, x, y, z, camDist }
  function getListener() {
    if (LF.inRoom && LF.activeRoomId) {
      const rs = LF.roomState || {};
      const fp = LF.fp;
      return {
        mode: 'room',
        roomId: LF.activeRoomId,
        x: fp ? fp[0] : (rs.camX || 0),
        y: fp ? fp[1] : (rs.camY || 1.5),
        z: fp ? fp[2] : (rs.camZ || 0),
        camDist: 0
      };
    }
    if (LF.gym) {
      const gs = LF.gymState || {};
      const fp = LF.fp;
      return {
        mode: 'gym',
        roomId: null,
        x: fp ? fp[0] : (gs.camX || 0),
        y: fp ? fp[1] : 1.6,
        z: fp ? fp[2] : (gs.camZ || 0),
        camDist: 0
      };
    }
    if (LF.fp) {
      return {
        mode: 'fp',
        roomId: null,
        x: LF.fp[0],
        y: LF.fp[1],
        z: LF.fp[2],
        camDist: 0
      };
    }
    const cam = (LF.api && LF.api.cam) || { tx: 80, ty: 5, tz: 80, dist: 120 };
    return {
      mode: 'overview',
      roomId: null,
      x: cam.tx || 0,
      y: cam.ty != null ? cam.ty : groundY(cam.tx || 0, cam.tz || 0),
      z: cam.tz || 0,
      camDist: cam.dist != null ? cam.dist : 120
    };
  }

  // --- 2-slot HTMLAudioElement pool ---
  // Each slot owns one <audio> + MediaElementSource -> BiquadFilter (LP) -> GainNode -> AC.destination
  function createSlot(index) {
    const slot = {
      index: index,
      ownerId: null,     // speaker or zone id currently holding this slot
      src: null,         // current audio URL
      audio: null,
      source: null,
      filter: null,
      gain: null,
      analyserTap: false,
      targetGain: 0,
      targetLP: 18000,
      pausedAt: 0,       // timestamp (sec) when faded to 0 / paused
      playing: false,
      onEnded: null,
      onError: null,
      onMeta: null,

      _ensureNodes: function () {
        if (!AC || this.audio) return;
        const a = document.createElement('audio');
        a.crossOrigin = 'anonymous';
        a.preload = 'metadata';
        a.playsInline = true; // iOS Safari

        const srcNode = AC.createMediaElementSource(a);
        const flt = AC.createBiquadFilter();
        flt.type = 'lowpass';
        flt.Q.value = 0.7;
        flt.frequency.value = 18000;

        const g = AC.createGain();
        g.gain.value = 0;

        srcNode.connect(flt);
        flt.connect(g);
        g.connect(AC.destination);

        const self = this;
        a.addEventListener('ended', function () {
          self.playing = false;
          if (self.onEnded) self.onEnded(self);
        });
        a.addEventListener('error', function () {
          self.playing = false;
          self.loadingSince = 0;
          if (self.onError) self.onError(self, self.src);
        });

        this.audio = a;
        this.source = srcNode;
        this.filter = flt;
        this.gain = g;
      },

      setAnalyserTap: function (enable) {
        if (!this.source || !barAnalyser) return;
        if (enable && !this.analyserTap) {
          this.source.connect(barAnalyser);
          this.analyserTap = true;
        } else if (!enable && this.analyserTap) {
          try { this.source.disconnect(barAnalyser); } catch (e) {}
          this.analyserTap = false;
        }
      },

      // Load/seek and start playback. opts: { loop, ownerId, isBar, onEnded, onError, onMeta }
      play: function (src, startTime, opts) {
        if (!AC || !src) return;
        this._ensureNodes();
        const o = opts || {};
        this.ownerId = o.ownerId || null;
        this.onEnded = o.onEnded || null;
        this.onError = o.onError || null;
        this.onMeta = o.onMeta || null;
        this.audio.loop = !!o.loop;
        this.pausedAt = 0;
        this.setAnalyserTap(!!o.isBar);

        const a = this.audio;
        const self = this;
        const sameSrc = (this.src === src);

        const doPlay = function () {
          if (self.onMeta && a.duration && isFinite(a.duration)) {
            self.onMeta(a.duration, self);
          }
          if (startTime != null && isFinite(startTime) && a.duration && isFinite(a.duration)) {
            const clamped = Math.max(0, Math.min(startTime, Math.max(0, a.duration - 0.25)));
            if (Math.abs(a.currentTime - clamped) > 1.2) {
              try { a.currentTime = clamped; } catch (e) {}
            }
          }
          const p = a.play();
          if (p && typeof p.catch === 'function') {
            p.catch(function () { /* autoplay/abort: will retry next tick */ });
          }
          self.playing = true;
        };

        if (sameSrc && a.readyState >= 1) {
          this.loadingSince = 0;
          doPlay();
        } else if (sameSrc && this.loadingSince && nowSec() - this.loadingSince < 20) {
          // (integration, 4 Dec) the same file is already on its way: wait for it. play() is called on every frame until the slot is playing,
          // and starting the load afresh each time meant that a file needing longer than one frame to arrive never arrived at all.
          this._doPlay = doPlay;
        } else {
          this.src = src;
          this.loadingSince = nowSec();
          this._doPlay = doPlay;
          // Start silent so seek/load never pops
          this.gain.gain.setTargetAtTime(0, AC.currentTime, 0.015);
          a.src = src;
          const onLoaded = function () {
            a.removeEventListener('loadedmetadata', onLoaded);
            if (self.src === src) { self.loadingSince = 0; (self._doPlay || doPlay)(); }
          };
          a.addEventListener('loadedmetadata', onLoaded);
          a.load();
        }
      },

      // Smoothly ramp gain and lowpass frequency over `seconds`
      fadeTo: function (gain, lp, seconds) {
        if (!AC || !this.gain || !this.filter) return;
        const t = AC.currentTime;
        const tau = Math.max(0.02, (seconds || 0.4) / 3);
        this.targetGain = gain;
        this.targetLP = lp;
        this.gain.gain.setTargetAtTime(Math.max(0, gain), t, tau);
        this.filter.frequency.setTargetAtTime(Math.max(120, Math.min(18000, lp)), t, tau);
      },

      // Pause playback; keep element warm in reserve unless releaseNow is true
      stop: function (releaseNow) {
        if (!this.audio) return;
        if (AC && this.gain) {
          this.gain.gain.setTargetAtTime(0, AC.currentTime, 0.04);
        }
        this.targetGain = 0;
        if (!this.audio.paused) {
          try { this.audio.pause(); } catch (e) {}
        }
        this.playing = false;
        this.pausedAt = nowSec();
        if (releaseNow) this.release();
      },

      // Release buffered media after reserve timeout (8s) to save mobile memory
      release: function () {
        if (!this.audio) return;
        this.setAnalyserTap(false);
        try { this.audio.pause(); } catch (e) {}
        this.audio.removeAttribute('src');
        try { this.audio.load(); } catch (e) {}
        this.src = null;
        this.loadingSince = 0;
        this.ownerId = null;
        this.playing = false;
        this.pausedAt = 0;
        this.onEnded = null;
        this.onError = null;
        this.onMeta = null;
      }
    };
    return slot;
  }

  const SLOTS = [createSlot(0), createSlot(1)];

  function initPool(audioCtx) {
    AC = audioCtx;
    if (AC && !barAnalyser) {
      barAnalyser = AC.createAnalyser();
      barAnalyser.fftSize = 128;
      barAnalyser.smoothingTimeConstant = 0.72;
      barFreqBuf = new Uint8Array(barAnalyser.frequencyBinCount);
      const sink = AC.createGain(); sink.gain.value = 0; barAnalyser.connect(sink); sink.connect(AC.destination);   // (integration) an analyser only runs when the destination pulls it
    }
  }

  // (Part 1b-ii continues inside this IIFE: candidate scoring, arbitration + hysteresis,
  //  recitation ducking, bar analyser readout, and LF.speakers = { init, update, barEnergy, barState })

  // =========================================================================
  // Part 1b-ii: Scoring, arbitration, ducking, bar analyser & public API
  // =========================================================================

  const HYSTERESIS = 0.05;
  const RELEASE_SEC = 8.0;
  const spDurs = Object.create(null); // cached durations by src URL
  const barBands = { low: 0, mid: 0, high: 0 };
  let lastActiveMap = Object.create(null); // id -> true if active on last update

  function dist3(ax, ay, az, bx, by, bz) {
    const dx = ax - bx, dy = ay - by, dz = az - bz;
    return Math.sqrt(dx * dx + dy * dy + dz * dz);
  }

  function bandAvg(buf, a, b) {
    let sum = 0, n = 0;
    const end = Math.min(b, buf.length - 1);
    for (let i = a; i <= end; i++) { sum += buf[i]; n++; }
    return n > 0 ? (sum / (n * 255)) : 0;
  }

  function updateBarEnergy(dt, barPlaying) {
    const k = Math.min(1, (dt || 0.016) * 10);
    if (barPlaying && barAnalyser && barFreqBuf) {
      barAnalyser.getByteFrequencyData(barFreqBuf);
      barBands.low  += (bandAvg(barFreqBuf, 1, 4)   - barBands.low)  * k;
      barBands.mid  += (bandAvg(barFreqBuf, 6, 16)  - barBands.mid)  * k;
      barBands.high += (bandAvg(barFreqBuf, 18, 36) - barBands.high) * k;
    } else {
      barBands.low  *= Math.max(0, 1 - k);
      barBands.mid  *= Math.max(0, 1 - k);
      barBands.high *= Math.max(0, 1 - k);
    }
  }

  // Score all speakers and nature zones; return sorted candidate list
  function scoreCandidates(E, T, L, now) {
    const cands = [];
    const indoors = (L.mode === 'room' || L.mode === 'gym');
    const bellsPos = getBellCyclePos(now);
    const barPos = getBarSetPos(now);
    const activeMap = Object.create(null);

    // --- 1. Speakers (prio = 1: outrank any nature zone) ---
    for (let i = 0; i < SPEAKERS.length; i++) {
      const sp = SPEAKERS[i];
      let g = 0, lp = sp.outLP, inRange = false;

      if (indoors) {
        const sameRoom = (L.mode === 'room' && sp.kind === 'room' && L.roomId === sp.roomId) ||
                         (L.mode === 'gym'  && sp.kind === 'gym');
        if (!sameRoom) continue;
        g = sp.inGain;
        lp = 18000;
        inRange = true;
      } else {
        const wx = sp.worldPos[0], wz = sp.worldPos[1];
        const wy = sp.worldY != null ? sp.worldY : (groundY(wx, wz) + (sp.worldYOffset || 0));
        const d = dist3(L.x, L.y, L.z, wx, wy, wz);
        const falloff = smoothstep(sp.rOut, sp.rIn, d);
        const camScale = (L.mode === 'overview') ? smoothstep(sp.overviewMaxDist || 75, 18, L.camDist) : 1;
        const baseGain = (sp.kind === 'act' && isStargazing(E)) ? sp.inGain : sp.outGain;
        g = falloff * falloff * baseGain * camScale;
        lp = (sp.kind === 'act' && isStargazing(E)) ? 18000 : sp.outLP;
        inRange = g > 0.005;
      }

      let src = sp.src, startTime = 0, rem = 180, loop = true, barSegIdx = -1;
      if (sp.isBell) {
        if (!bellsPos.playing) { evalSpeakerActive(sp, E, T, false, now, 0); continue; }
        startTime = bellsPos.time; rem = bellsPos.remaining; loop = false;
      } else if (sp.isBar) {
        if (barPos.type !== 'song') { evalSpeakerActive(sp, E, T, inRange, now, barPos.remaining); continue; }
        src = barPos.src; startTime = barPos.time; rem = barPos.remaining; loop = false; barSegIdx = barPos.index;
      } else {
        const dur = spDurs[src];
        startTime = dur ? getRadioPos(now, sp.phase, dur) : 0;
        rem = dur ? (dur - startTime) : 180;
      }

      const active = evalSpeakerActive(sp, E, T, inRange, now, rem);
      if (active) activeMap[sp.id] = true;
      if (!active || !inRange || !src) continue;

      cands.push({
        id: sp.id, prio: 1, score: g, gain: g, lp: lp, src: src,
        startTime: startTime, loop: loop, isBar: !!sp.isBar, isBell: !!sp.isBell,
        phase: sp.phase, barSegIdx: barSegIdx, isZone: false
      });
    }

    // --- 2. Nature zones (prio = 0: outdoor only, yield to speakers) ---
    if (!indoors) {
      const camScale = (L.mode === 'overview') ? smoothstep(75, 18, L.camDist) : 1;
      for (let i = 0; i < ZONES.length; i++) {
        const zn = ZONES[i];
        const wx = zn.worldPos[0], wz = zn.worldPos[1];
        const wy = zn.worldY != null ? zn.worldY : groundY(wx, wz);
        const d = dist3(L.x, L.y, L.z, wx, wy, wz);
        const falloff = smoothstep(zn.rOut, zn.rIn, d);
        const g = falloff * falloff * zn.gain * camScale;
        const inRange = g > 0.005;
        const tr = evalZoneTrack(zn, E, inRange, now, bellsPos.playing);
        if (!tr || !inRange) continue;
        activeMap[zn.id] = true;
        cands.push({
          id: zn.id, prio: 0, score: g, gain: g, lp: 18000, src: tr.src,
          startTime: tr.startTime || 0, loop: false, isBar: false, isBell: false,
          phase: 0, barSegIdx: -1, isZone: true
        });
      }
    }

    lastActiveMap = activeMap;
    cands.sort(function (a, b) { return (b.prio - a.prio) || (b.score - a.score); });
    return cands;
  }

  function startCandidateInSlot(slot, c) {
    slot.play(c.src, c.startTime, {
      loop: c.loop,
      ownerId: c.id,
      isBar: c.isBar,
      onMeta: function (dur, s) {
        spDurs[c.src] = dur;
        if (c.isBell) {
          if (Math.abs(dur - BELL_CYCLE.playDur) > 0.5) console.warn('speakers: the bells run', dur.toFixed(1), 's, the cycle expects', BELL_CYCLE.playDur);
        } else if (c.isBar && c.barSegIdx >= 0) {
          if (Math.abs(dur - BAR_SET[c.barSegIdx].dur) > 0.5) console.warn('speakers: bar song', BAR_SET[c.barSegIdx].key, 'runs', dur.toFixed(1), 's, the set expects', BAR_SET[c.barSegIdx].dur);
        } else if (!c.isZone && s.audio) {
          const target = getRadioPos(nowSec(), c.phase, dur);
          if (Math.abs(s.audio.currentTime - target) > 1.2) {
            try { s.audio.currentTime = target; } catch (e) {}
          }
        }
      },
      onEnded: function () {
        if (c.isZone) onZoneTrackEnded(c.id, nowSec());
      },
      onError: function (s, failedSrc) {
        if (c.isZone) {
          const st = ensureZnState(c.id);
          st.failedSrcs[failedSrc] = true;
          st.activeTrack = null;
        } else {
          ensureSpState(c.id).failed = true;
        }
      }
    });
  }

  function init(audioCtx) {
    initPool(audioCtx);
  }

  function update(E, dt) {
    const ac = (typeof LF.AC === 'function') ? LF.AC() : AC;
    const sndOk = (typeof LF.sndOn === 'function' ? LF.sndOn() : true) && ac && ac.state === 'running';
    if (ac && !AC) initPool(ac);

    const now = nowSec();
    if (!sndOk) {
      for (let i = 0; i < SLOTS.length; i++) {
        if (SLOTS[i].playing) SLOTS[i].stop(false);
        else if (SLOTS[i].src && SLOTS[i].pausedAt && (now - SLOTS[i].pausedAt >= RELEASE_SEC)) SLOTS[i].release();
      }
      updateBarEnergy(dt, false);
      return;
    }

    const T = (E && E.T != null) ? E.T : (LF.T || 0);
    const L = getListener();
    const cands = scoreCandidates(E || {}, T, L, now);
    const candById = Object.create(null);
    for (let i = 0; i < cands.length; i++) candById[cands[i].id] = cands[i];

    // --- Arbitration with +0.05 hysteresis (speakers always outrank zones) ---
    const assigned = [null, null];
    const usedIds = Object.create(null);

    // 1. Keep playing slots whose owner is still a valid candidate
    for (let i = 0; i < SLOTS.length; i++) {
      const s = SLOTS[i];
      if (s.playing && s.ownerId && candById[s.ownerId]) {
        assigned[i] = candById[s.ownerId];
        usedIds[s.ownerId] = true;
      }
    }

    // 2. Fill empty slots or replace weaker playing slots if beaten by > HYSTERESIS (or higher prio)
    for (let ci = 0; ci < cands.length; ci++) {
      const c = cands[ci];
      if (usedIds[c.id]) continue;

      let targetSlot = -1;
      for (let i = 0; i < SLOTS.length; i++) {
        if (!assigned[i]) { targetSlot = i; break; }
      }
      if (targetSlot < 0) {
        // Find weakest currently assigned slot
        let w = (assigned[0].prio < assigned[1].prio ||
                (assigned[0].prio === assigned[1].prio && assigned[0].score <= assigned[1].score)) ? 0 : 1;
        const cur = assigned[w];
        if (c.prio > cur.prio || (c.prio === cur.prio && c.score > cur.score + HYSTERESIS)) {
          delete usedIds[cur.id];
          targetSlot = w;
        }
      }
      if (targetSlot >= 0) {
        assigned[targetSlot] = c;
        usedIds[c.id] = true;
      }
    }

    // --- Apply playback, recitation ducking, zone resume tracking & 8s release ---
    const duck = (typeof LF.recOn === 'function' && LF.recOn());
    const fadeSec = duck ? 0.6 : 0.35;
    let barPlaying = false;

    for (let i = 0; i < SLOTS.length; i++) {
      const s = SLOTS[i];
      const c = assigned[i];

      if (!c) {
        if (s.playing) s.stop(false);
        else if (s.src && s.pausedAt && (now - s.pausedAt >= RELEASE_SEC)) s.release();
        continue;
      }

      if (!s.playing || s.ownerId !== c.id || s.src !== c.src) {
        startCandidateInSlot(s, c);
      }
      const finalGain = duck ? c.gain * 0.12 : c.gain;
      const finalLP = duck ? Math.min(c.lp, 1200) : c.lp;
      s.fadeTo(finalGain, finalLP, fadeSec);

      if (c.isBar && s.playing) barPlaying = true;
      if (c.isZone && s.audio && s.playing) {
        const st = ensureZnState(c.id);
        st.savedTime = s.audio.currentTime || 0;
        st.lastPlayedAt = now;
      }
    }

    updateBarEnergy(dt, barPlaying);
  }

  function barEnergy() {
    return { low: barBands.low, mid: barBands.mid, high: barBands.high };
  }

  function barState() {
    const pos = getBarSetPos(nowSec());
    let playing = false;
    for (let i = 0; i < SLOTS.length; i++) {
      if (SLOTS[i].playing && SLOTS[i].ownerId === 'bar') { playing = true; break; }
    }
    return { index: pos.index, type: pos.type, key: pos.key, time: pos.time, remaining: pos.remaining, playing: playing };
  }

  function activeList() {
    const out = [];
    for (let i = 0; i < SPEAKERS.length; i++) {
      const sp = SPEAKERS[i];
      if (!lastActiveMap[sp.id]) continue;
      let playing = false;
      for (let j = 0; j < SLOTS.length; j++) {
        if (SLOTS[j].playing && SLOTS[j].ownerId === sp.id) { playing = true; break; }
      }
      out.push({ name: sp.id, x: sp.worldPos[0], z: sp.worldPos[1], playing: playing });
    }
    return out;
  }

  LF.speakers = {
    init: init,
    update: update,
    barEnergy: barEnergy,
    barState: barState,
    activeList: activeList
  };
  // (integration) stepped every frame by the page
  LF.onFrame = LF.onFrame || [];
  LF.onFrame.push(function (E, dt) { try { update(E, dt); } catch (e) { console.warn('speakers', e); } });
})();
