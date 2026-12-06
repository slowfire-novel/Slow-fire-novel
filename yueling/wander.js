/* 游: a wanderer. Designed and written by Gemini Neon (High), 5 Dec 2026, chat e7aadaf3ff041179; the untouched answer is patch/wander_gemini_v1.js.
   Integration changes by Claude are marked (integration). No language model: tastes by month, hour and weather, curiosity for places not seen lately. */
(function () {
'use strict';

var LF = (typeof window !== 'undefined' ? (window.LF = window.LF || {}) : (globalThis.LF = globalThis.LF || {}));

// ---- Constants ----
var N = 176;
var CELLS = N * N;
var MAX_PATH = 2048;
var MAX_EXPAND = 8000;
var MAX_CAND = 40;
var SLOW_SCALE = 0.011;   // (integration) measured: at the 中 speed a day takes 39.5 s, so this is one day to the real hour (two at 慢, 19 minutes at 快)
var DEFAULT_SEED = 0x57414e44; // 'WAND'

var WALK_SPEED = 2.35;
var SNOW_SPEED = 1.75;
var SCOOT_SPEED = 5.8;

// Pre-allocated RGB colors (zero per-frame alloc)
var COAT_WARM = [0.78, 0.36, 0.22];
var COAT_WINTER = [0.56, 0.21, 0.20];
var UMB_SHAFT = [0.16, 0.16, 0.18];
var UMB_TOP = [0.22, 0.34, 0.46];
var MARK = [1.0, 0.8, 0.22];   // (integration)

// Static places (0..13)
// kind 0 = place, 1 = room, 2 = person
var PLACES = [
{ id: 'bell', name: '钟楼', x: 79, z: 86, r: 3.6 },
{ id: 'pillars', name: '月柱', x: 44.5, z: 58.5, r: 5.2 },
{ id: 'bog', name: '芹泽', x: 28, z: 38, r: 2.0 },
{ id: 'fields', name: '东野', x: 135, z: 128, r: 2.0 },
{ id: 'track', name: '跑道', x: 39, z: 74, r: 1.5 },
{ id: 'tennis', name: '网球场', x: 62, z: 45, r: 3.0 },
{ id: 'plaza', name: '驿前', x: 125, z: 84, r: 2.0 },
{ id: 'bridge', name: '河桥', x: 102.5, z: 88, r: 0.4 },
{ id: 'river', name: '河岸', x: 116, z: 78, r: 1.6 },
{ id: 'fair', name: '县集', x: 146.5, z: 108.5, r: 5.0 },
{ id: 'stars', name: '观星坡', x: 142, z: 142, r: 2.0 },
{ id: 'prairie', name: '草甸', x: 40, z: 10, r: 2.0 },
{ id: 'farm', name: '农场', x: 162, z: 134, r: 3.0 },
{ id: 'creek', name: '狸溪', x: 160, z: 48, r: 2.0 },
{ id: 'show', name: '南野', x: 118.5, z: 130.5, r: 0.6 }   // (integration) July evenings only: open ground south of the river reach. The drone formations face south, and from the bank at 116,78 they are edge-on and under tree crowns
];

var ROOM_IDS = ['eatery', 'depot', 'studio', 'ask', 'bar'];
var ROOM_NAMES = ['食肆', '驿', '营造室', '讲堂', '酒肆'];   // (integration) the rooms as the world names them: ask is the lecture hall, studio is the architecture studio

var VERBS = [
'闲逛', // 0
'听钟', // 1
'看月令', // 2
'看鸟', // 3
'看雾', // 4
'听蛙', // 5
'看庄稼', // 6
'看秋收', // 7
'看雪', // 8
'散步', // 9
'看球', // 10
'歇脚', // 11
'看水', // 12
'看无人机', // 13
'看烟花', // 14
'等焰火', // 15
'看摩天轮', // 16
'观星', // 17
'看红极光', // 18
'看花', // 19
'看草浪', // 20
'看农舍', // 21
'看溪水', // 22
'吃点东西', // 23
'避雨', // 24
'躲风', // 25
'取暖', // 26
'看图样', // 27
'坐坐', // 28
'喝一杯', // 29
'驻足', // 30
'听讲' // 31 (integration)
];

// ---- Pre-allocated A* & path buffers (zero hot-path alloc) ----
var gCost = new Int32Array(CELLS);
var seen = new Uint32Array(CELLS);
var closed = new Uint32Array(CELLS);
var parent = new Int32Array(CELLS);
var heapNode = new Int32Array(CELLS);
var heapF = new Int32Array(CELLS);
var searchId = 1;

var rawX = new Float32Array(MAX_PATH);
var rawZ = new Float32Array(MAX_PATH);
var pathX = new Float32Array(MAX_PATH);
var pathZ = new Float32Array(MAX_PATH);

// Neighbor offsets (8-way)
var DX = [1, -1, 0, 0, 1, 1, -1, -1];
var DZ = [0, 0, 1, -1, 1, -1, 1, -1];
var DC = [10, 10, 10, 10, 14, 14, 14, 14];

// Candidate buffers
var candKind = new Uint8Array(MAX_CAND);
var candIdx = new Int16Array(MAX_CAND);
var candVerb = new Uint8Array(MAX_CAND);
var candScore = new Float32Array(MAX_CAND);
var candOrder = new Uint8Array(MAX_CAND);

// Last-visit timestamps (sim seconds)
var placeVisit = new Float64Array(PLACES.length);
var roomVisit = new Float64Array(ROOM_IDS.length);
var personVisit = new Float64Array(16);

// Reusable small output buffer for nearest-walkable lookup
var nearOut = new Float32Array(2);

// Cached rideMap
var cachedMap = null;
var cachedMapMonth = -1;

// UI elements
var btnEl = null;
var capEl = null;
var lastCapText = '';
var lastCapVis = false;

// ---- State ----
var state = {
active: false,
seed: DEFAULT_SEED,
rng: DEFAULT_SEED >>> 0,
phase: 'idle', // 'idle' | 'walk' | 'toCorral' | 'scoot' | 'linger' | 'inside'
x: 82.5,
y: 0,
z: 86.5,
hd: 0,
lean: 0,
steer: 0,
riding: false,
hasParked: false,
parkX: 0,
parkY: 0,
parkZ: 0,
parkHd: 0,
targetKind: -1,
targetIdx: -1,
targetX: 82.5,
targetZ: 86.5,
lookX: 79,
lookZ: 86,
targetName: '',
targetVerb: '',
caption: '',
pathLen: 0,
pathIdx: 0,
simTime: 0,
phaseTimer: 0,
recheckTimer: 0,
stuckTimer: 0,
savedTimeScale: 1,
hasSavedScale: false,
needPlan: true,
spawned: false,
lastMonth: -1,
lastTargetKey: -1,
lookUp: 0,   // (integration)
eye: false   // (integration)
};

// ---- Deterministic PRNG (Mulberry32) ----
function seedRng(s) {
var v = (s >>> 0) || DEFAULT_SEED;
state.seed = v;
state.rng = v;
}

function rand() {
var t = (state.rng = (state.rng + 0x6D2B79F5) >>> 0);
t = Math.imul(t ^ (t >>> 15), t | 1);
t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

// ---- Safe world accessors ----
function groundY(x, z) {
return typeof LF.gy === 'function' ? LF.gy(x, z) : 0;
}

function surfY(x, z) {
return typeof LF.rideSurf === 'function' ? LF.rideSurf(x, z) : groundY(x, z);
}

function inBounds(x, z) {
return x >= 1 && x < N - 1 && z >= 1 && z < N - 1;
}

function canStep(x0, z0, x1, z1) {
if (!inBounds(x0, z0) || !inBounds(x1, z1)) return false;
if (typeof LF.ridePass === 'function') return !!LF.ridePass(x0, z0, x1, z1);
return true;
}

function refreshMap(month) {
if (typeof LF.rideMap !== 'function') {
cachedMap = null;
cachedMapMonth = month;
return null;
}
if (!cachedMap || cachedMapMonth !== month) {
try {
cachedMap = LF.rideMap() || null;
} catch (e) {
cachedMap = null;
}
cachedMapMonth = month;
}
return cachedMap;
}

function cellAllowedFast(ix, iz) {
if (ix < 1 || ix >= N - 1 || iz < 1 || iz >= N - 1) return false;
if (cachedMap && cachedMap.ok) {
// Allow bridge band to be decided strictly by ridePass
if (iz >= 87 && iz <= 89 && ix >= 92 && ix <= 113) return true;
return cachedMap.ok[iz * N + ix] !== 0;
}
return true;
}

function cellWalkable(ix, iz) {
if (!cellAllowedFast(ix, iz)) return false;
var cx = ix + 0.5;
var cz = iz + 0.5;
// Must allow at least one cardinal step in/out
return (
canStep(cx, cz, cx + 1, cz) ||
canStep(cx, cz, cx - 1, cz) ||
canStep(cx, cz, cx, cz + 1) ||
canStep(cx, cz, cx, cz - 1)
);
}

function findNearestWalkable(tx, tz, minR, maxR, out) {
var bx = Math.floor(tx);
var bz = Math.floor(tz);
var bestD2 = 1e9;
var found = false;
var rMin = Math.max(0, Math.floor(minR));
var rMax = Math.max(rMin, Math.ceil(maxR));

for (var r = rMin; r <= rMax; r++) {
if (found && r * r > bestD2 + 4) break;
for (var dz = -r; dz <= r; dz++) {
for (var dx = -r; dx <= r; dx++) {
if (r > 0 && Math.abs(dx) !== r && Math.abs(dz) !== r) continue;
var ix = bx + dx;
var iz = bz + dz;
if (!cellWalkable(ix, iz)) continue;
var cx = ix + 0.5;
var cz = iz + 0.5;
var d2 = (cx - tx) * (cx - tx) + (cz - tz) * (cz - tz);
if (d2 < minR * minR * 0.65) continue;
if (d2 < bestD2) {
bestD2 = d2;
out[0] = cx;
out[1] = cz;
found = true;
}
}
}
if (found) return true;
}
return false;
}

// ---- A* Pathfinding (zero allocation) ----
function heapPush(node, f, len) {
var i = len;
heapNode[i] = node;
heapF[i] = f;
while (i > 0) {
var p = (i - 1) >> 1;
if (heapF[p] <= heapF[i]) break;
var tn = heapNode[p]; heapNode[p] = heapNode[i]; heapNode[i] = tn;
var tf = heapF[p]; heapF[p] = heapF[i]; heapF[i] = tf;
i = p;
}
return len + 1;
}

function heapPop(len) {
len--;
heapNode[0] = heapNode[len];
heapF[0] = heapF[len];
var i = 0;
while (true) {
var l = (i << 1) + 1;
var r = l + 1;
var s = i;
if (l < len && heapF[l] < heapF[s]) s = l;
if (r < len && heapF[r] < heapF[s]) s = r;
if (s === i) break;
var tn = heapNode[i]; heapNode[i] = heapNode[s]; heapNode[s] = tn;
var tf = heapF[i]; heapF[i] = heapF[s]; heapF[s] = tf;
i = s;
}
return len;
}

function octile(ax, az, bx, bz) {
var dx = ax > bx ? ax - bx : bx - ax;
var dz = az > bz ? az - bz : bz - az;
return dx > dz ? 14 * dz + 10 * (dx - dz) : 14 * dx + 10 * (dz - dx);
}

function lineClear(x0, z0, x1, z1) {
var dx = x1 - x0;
var dz = z1 - z0;
var dist = Math.sqrt(dx * dx + dz * dz);
if (dist < 0.01) return true;
var steps = Math.ceil(dist / 0.18);   // (integration) was 0.72: finer than a walking step, so the straightened path never clips a blocked corner
var px = x0;
var pz = z0;
for (var s = 1; s <= steps; s++) {
var t = s / steps;
var nx = x0 + dx * t;
var nz = z0 + dz * t;
if (!canStep(px, pz, nx, nz)) return false;
px = nx;
pz = nz;
}
return true;
}

// (integration) one grid edge, tested in quarter steps: the passage test only looks at where a step lands, so a whole-cell hop cleared thin things (the plant's site fence) that a walking step cannot
function edgeClear(x0, z0, x1, z1) {
var px = x0, pz = z0;
for (var s = 1; s <= 4; s++) {
var nx = x0 + (x1 - x0) * s * 0.25, nz = z0 + (z1 - z0) * s * 0.25;
if (!canStep(px, pz, nx, nz)) return false;
px = nx; pz = nz;
}
return true;
}

function findPath(sx, sz, gx, gz) {
var six = Math.floor(sx);
var siz = Math.floor(sz);
var gix = Math.floor(gx);
var giz = Math.floor(gz);

if (!cellWalkable(six, siz)) {
if (!findNearestWalkable(sx, sz, 0, 5, nearOut)) return 0;
six = Math.floor(nearOut[0]);
siz = Math.floor(nearOut[1]);
}
if (!cellWalkable(gix, giz)) {
if (!findNearestWalkable(gx, gz, 0, 6, nearOut)) return 0;
gix = Math.floor(nearOut[0]);
giz = Math.floor(nearOut[1]);
}

var startIdx = siz * N + six;
var goalIdx = giz * N + gix;

if (startIdx === goalIdx) {
pathX[0] = gix + 0.5;
pathZ[0] = giz + 0.5;
return 1;
}

searchId++;
if (searchId >= 0xFFFFFFFE) {
seen.fill(0);
closed.fill(0);
searchId = 1;
}
var sid = searchId;

var heapLen = 0;
seen[startIdx] = sid;
gCost[startIdx] = 0;
parent[startIdx] = -1;
heapLen = heapPush(startIdx, octile(six, siz, gix, giz), heapLen);

var bestNode = startIdx;
var bestH = octile(six, siz, gix, giz);
var expanded = 0;
var reached = false;

while (heapLen > 0 && expanded < MAX_EXPAND) {
var cur = heapNode[0];
heapLen = heapPop(heapLen);

if (closed[cur] === sid) continue;
closed[cur] = sid;
expanded++;

if (cur === goalIdx) {
reached = true;
bestNode = cur;
break;
}

var cx = cur % N;
var cz = (cur - cx) / N;
var curH = octile(cx, cz, gix, giz);
if (curH < bestH) {
bestH = curH;
bestNode = cur;
}

var curG = gCost[cur];
var fx = cx + 0.5;
var fz = cz + 0.5;

for (var d = 0; d < 8; d++) {
var nx = cx + DX[d];
var nz = cz + DZ[d];
if (!cellAllowedFast(nx, nz)) continue;

var nIdx = nz * N + nx;
if (closed[nIdx] === sid) continue;

var nfx = nx + 0.5;
var nfz = nz + 0.5;

// Avoid corner cutting on diagonals
if (d >= 4) {
if (!cellAllowedFast(nx, cz) || !cellAllowedFast(cx, nz)) continue;
if (!edgeClear(fx, fz, nfx, fz) || !edgeClear(fx, fz, fx, nfz)) continue;
}
if (!edgeClear(fx, fz, nfx, nfz)) continue;

var ng = curG + DC[d];
if (seen[nIdx] !== sid || ng < gCost[nIdx]) {
seen[nIdx] = sid;
gCost[nIdx] = ng;
parent[nIdx] = cur;
var nf = ng + octile(nx, nz, gix, giz);
heapLen = heapPush(nIdx, nf, heapLen);
}
}
}

// If unreachable and didn't get close, reject
if (!reached && bestH > 30) return 0;   // (integration) was 45: within three cells counts, farther does not (the figure used to stop short and call it arrived)

// Reconstruct reversed into rawX/rawZ
var count = 0;
var node = bestNode;
while (node !== -1 && count < MAX_PATH) {
var rx = node % N;
var rz = (node - rx) / N;
rawX[count] = rx + 0.5;
rawZ[count] = rz + 0.5;
count++;
node = parent[node];
}
if (count === 0) return 0;

// Reverse in-place
for (var i = 0, j = count - 1; i < j; i++, j--) {
var tx = rawX[i]; rawX[i] = rawX[j]; rawX[j] = tx;
var tz = rawZ[i]; rawZ[i] = rawZ[j]; rawZ[j] = tz;
}

// Line-of-sight string-pull smoothing into pathX/pathZ
var outLen = 0;
var anchor = 0;
pathX[0] = rawX[0]; pathZ[0] = rawZ[0]; outLen = 1;   // (integration) first to the middle of the cell it stands in: the straightened legs were tested from there, not from wherever it stopped
while (anchor < count - 1 && outLen < MAX_PATH - 1) {
var far = Math.min(count - 1, anchor + 14);
while (far > anchor + 1) {
if (lineClear(rawX[anchor], rawZ[anchor], rawX[far], rawZ[far])) break;
far--;
}
pathX[outLen] = rawX[far];
pathZ[outLen] = rawZ[far];
outLen++;
anchor = far;
}

if (outLen === 0) {
pathX[0] = rawX[count - 1];
pathZ[0] = rawZ[count - 1];
outLen = 1;
}
return outLen;
}

// ---- Weather / Season / Taste helpers ----
function isRaining(E) {
return (E.rain || 0) > 0.25 || (E.storm || 0) > 0.1;
}

function isStorm(E) {
return (E.storm || 0) > 0.22;
}

function isSnowy(E) {
return (E.snow || 0) > 0.18 || (E.S || 0) > 0.28;
}

function canScootWeather(E) {
var m = E.m | 0;
return m <= 9 && !isRaining(E) && !isSnowy(E);
}

function isJulyShowWindow(E) {
return (E.m | 0) === 4 && (E.p || 0) >= 0.76 && (E.p || 0) <= 0.888;
}

function isNovAuroraWindow(E) {
return (E.m | 0) === 8 && (E.p || 0) >= 0.862 && (E.p || 0) <= 0.928;
}

function curiosityFactor(lastT) {
var age = state.simTime - lastT;
if (age < 75) return 0.12;
if (age < 160) return 0.55;
var bonus = 0.85 + Math.min(1.6, age / 240);
return bonus;
}

function getRoom(idx) {
if (!LF.rooms) return null;
var r = LF.rooms[ROOM_IDS[idx]];
if (!r || !r.door) return null;
if (typeof r.isOpen === 'function' && !r.isOpen()) return null;
return r;
}

function personOnStage(p, E) {
if (!p || !p.d || !p.pos) return false;
if ((p.d.m | 0) !== (E.m | 0)) return false;
var ep = E.p || 0;
return ep >= p.d.p0 && ep <= p.d.p1;
}

function scoreCandidates(E) {
var m = E.m | 0;
var ep = E.p || 0;
var clock = typeof E.clock === 'number' ? E.clock : 12;
var night = E.night || 0;
var rain = E.rain || 0;
var storm = E.storm || 0;
var fog = E.fog || 0;
var snow = E.snow || 0;
var snowG = E.S || 0;

var wet = rain > 0.25 || storm > 0.1;
var isNight = night > 0.45;
var isMorning = clock >= 5.5 && clock < 10;
var isDusk = clock >= 17 && clock < 20.5;
var isSpring = m <= 2;
var isSummer = m >= 3 && m <= 5;
var isAutumn = m >= 6 && m <= 8;
var isWinter = m >= 9;

var count = 0;

// 1. Landmarks
for (var i = 0; i < PLACES.length && count < MAX_CAND; i++) {
var pl = PLACES[i];
var sc = 1.0;
var verb = 0;
var key = i;

if (pl.id === 'fair') {
if (m !== 4) continue; // July only
sc = isDusk || (clock >= 14 && clock < 22) ? 4.4 : 2.8;
verb = 16; // 看摩天轮
} else if (pl.id === 'show') {   // (integration) the 4th of July show, moved here from the river bank
if (!(m === 4 && ep >= 0.74 && ep <= 0.888)) continue;
sc = 12.0; // Unmissable 4th of July show
verb = ep < 0.783 ? 15 : (ep <= 0.838 ? 13 : 14);
} else if (pl.id === 'river') {
sc = isSummer ? 1.5 : 0.8;
if (isNight) sc *= 0.45;
verb = 12; // 看水
} else if (pl.id === 'stars') {
if (m === 8 && ep >= 0.855 && ep <= 0.93) {
sc = 13.0; // Red aurora!
verb = 18; // 看红极光
} else if (m === 8 && isNight && !wet) {
sc = 4.6;
verb = 17; // 观星
} else if (isNight && !wet && fog < 0.25) {
sc = 2.0;
verb = 17;
} else {
sc = 0.25;
verb = 0;
}
} else if (pl.id === 'bell') {
sc = isMorning || isDusk ? 2.1 : 1.3;
if (isNight) sc = 1.6;
verb = 1; // 听钟
} else if (pl.id === 'pillars') {
sc = isNight ? 0.7 : 1.5;
verb = 2; // 看月令
} else if (pl.id === 'bog') {
sc = isMorning ? 2.3 : 1.2;
if (isSpring || isAutumn) sc *= 1.35;
if (fog > 0.25) { sc *= 1.4; verb = 4; }
else if (isSummer && isDusk) { sc *= 1.2; verb = 5; }
else verb = 3; // 看鸟
if (isNight) sc *= 0.25;
} else if (pl.id === 'fields') {
sc = isAutumn ? 2.1 : (isSummer ? 1.5 : 0.9);
if (snowG > 0.35 || snow > 0.2) { sc = 1.6; verb = 8; }
else verb = isAutumn ? 7 : 6;
if (isNight) sc *= 0.25;
} else if (pl.id === 'track') {
sc = (isMorning && !wet && !isWinter) ? 2.0 : 0.6;
if (isNight || snowG > 0.3) sc *= 0.2;
verb = 9; // 散步
} else if (pl.id === 'tennis') {
sc = (!isNight && !wet && !isWinter && clock >= 9 && clock <= 18) ? 1.6 : 0.2;
verb = 10; // 看球
} else if (pl.id === 'plaza') {
sc = isNight ? 0.9 : 1.4;
verb = 11; // 歇脚
} else if (pl.id === 'bridge') {
sc = isDusk ? 2.1 : 1.4;
if (snow > 0.2 || snowG > 0.35) verb = 8;
else verb = 12; // 看水
} else if (pl.id === 'prairie') {
sc = isSpring ? 2.2 : (isSummer || isAutumn ? 1.4 : 0.9);
if (snowG > 0.35 || snow > 0.2) { sc = 1.5; verb = 8; }
else verb = isSpring ? 19 : 20;
if (isNight) sc *= 0.2;
} else if (pl.id === 'farm') {
sc = isAutumn ? 1.9 : 1.0;
if (isNight) sc *= 0.25;
verb = 21; // 看农舍
} else if (pl.id === 'creek') {
sc = isSummer ? 2.1 : (isSpring || isAutumn ? 1.3 : 0.5);
if (isNight) sc *= 0.2;
verb = 22; // 看溪水
}

// Weather penalties on outdoors (except unmissable events slightly softened)
if (storm > 0.2) {
sc *= 0.08;
} else if (wet) {
sc *= (pl.id === 'bog' || pl.id === 'bridge') ? 0.4 : 0.18;
} else if (snow > 0.25) {
sc *= (pl.id === 'bell' || pl.id === 'bridge' || pl.id === 'prairie' || pl.id === 'fields') ? 0.9 : 0.45;
}

// Curiosity & anti-repeat
sc *= curiosityFactor(placeVisit[i]);
if (state.lastTargetKey === key) sc *= 0.08;
sc *= (0.8 + rand() * 0.4);

candKind[count] = 0;
candIdx[count] = i;
candVerb[count] = verb;
candScore[count] = sc;
candOrder[count] = count;
count++;
}

// 2. Open rooms
for (var r = 0; r < ROOM_IDS.length && count < MAX_CAND; r++) {
var rm = getRoom(r);
if (!rm) continue;

var rsc = 0.85;
var rverb = 28; // 坐坐
var rkey = 100 + r;

if (r === 0) { // eatery
rsc = ((clock >= 11 && clock <= 13.8) || (clock >= 17.5 && clock <= 20.5)) ? 2.6 : 0.8;
rverb = 23; // 吃点东西
} else if (r === 1) { // depot
rsc = 1.0;
rverb = 11; // 歇脚
} else if (r === 2) { // studio
rsc = (!isNight && (fog > 0.15 || rain > 0.15)) ? 2.2 : (isNight ? 0.4 : 1.2);
rverb = 27; // 看画
} else if (r === 3) { // ask
rsc = isNight ? 0.4 : 1.0;
rverb = 31; // 听讲 (integration)
} else if (r === 4) { // bar
rsc = (isNight || clock >= 18) ? 3.2 : 0.55;
rverb = 29; // 喝一杯
}

// Strong shelter pull in rain, storm, or heavy snow
if (storm > 0.2) {
rsc = (rsc + 3.2) * 2.4;
rverb = 25; // 躲风
} else if (wet) {
rsc = (rsc + 2.2) * 1.9;
rverb = 24; // 避雨
} else if (snow > 0.2 || snowG > 0.4) {
rsc = (rsc + 1.2) * 1.45;
if (r === 0 || r === 1 || r === 4) rverb = 26; // 取暖
}

rsc *= curiosityFactor(roomVisit[r]);
if (state.lastTargetKey === rkey) rsc *= 0.15;
rsc *= (0.8 + rand() * 0.4);

candKind[count] = 1;
candIdx[count] = r;
candVerb[count] = rverb;
candScore[count] = rsc;
candOrder[count] = count;
count++;
}

// 3. The eleven people (when on stage)
if (LF.people && LF.people.length) {
var plen = Math.min(LF.people.length, 16);
for (var k = 0; k < plen && count < MAX_CAND; k++) {
var p = LF.people[k];
if (!personOnStage(p, E)) continue;
var psc = storm > 0.2 ? 0.25 : (wet ? 0.7 : 2.7);
var pkey = 200 + k;
psc *= curiosityFactor(personVisit[k]);
if (state.lastTargetKey === pkey) psc *= 0.08;
psc *= (0.85 + rand() * 0.3);

candKind[count] = 2;
candIdx[count] = k;
candVerb[count] = 30; // 驻足
candScore[count] = psc;
candOrder[count] = count;
count++;
}
}

// In-place insertion sort by descending score
for (var a = 1; a < count; a++) {
var ord = candOrder[a];
var val = candScore[ord];
var b = a - 1;
while (b >= 0 && candScore[candOrder[b]] < val) {
candOrder[b + 1] = candOrder[b];
b--;
}
candOrder[b + 1] = ord;
}

return count;
}

function resolveCandidatePoint(kind, idx, E) {
var tx = 80, tz = 86, lx = 80, lz = 86, stand = 1.5;

if (kind === 0) {
var pl = PLACES[idx];
lx = pl.x;
lz = pl.z;
if (pl.id === 'pillars') {
var ang = ((E.m | 0) / 12) * Math.PI * 2;
tx = pl.x + Math.cos(ang) * pl.r;
tz = pl.z + Math.sin(ang) * pl.r;
stand = 0.5;
} else if (pl.id === 'bridge') {
tx = pl.x;
tz = pl.z;
lx = pl.x;
lz = pl.z + (rand() < 0.5 ? 6 : -6);
stand = 0.2;
} else if (pl.id === 'show') {   // (integration) face the formations over the river
tx = pl.x; tz = pl.z; lx = 106; lz = 74; stand = 0.5;
} else if (pl.id === 'stars') {   // (integration) face north, where the aurora hangs
tx = pl.x; tz = pl.z; lx = pl.x; lz = pl.z - 40; stand = pl.r;
} else {
tx = pl.x;
tz = pl.z;
stand = pl.r;
}
} else if (kind === 1) {
var rm = getRoom(idx);
if (!rm) return false;
tx = rm.door.x;
tz = rm.door.z;
lx = tx;
lz = tz;
stand = 0.5;
} else if (kind === 2) {
var p = LF.people && LF.people[idx];
if (!p || !p.pos) return false;
lx = p.pos.x;
lz = p.pos.z;
tx = lx;
tz = lz;
stand = 2.6;
}

if (!findNearestWalkable(tx, tz, Math.max(0, stand - 0.8), stand + 5.5, nearOut)) {
if (!findNearestWalkable(tx, tz, 0, 9, nearOut)) return false;
}
state.targetX = nearOut[0];
state.targetZ = nearOut[1];
state.lookX = lx;
state.lookZ = lz;
return true;
}

function findBestCorral(sx, sz, gx, gz) {
if (!cachedMap || !cachedMap.corrals || !cachedMap.corrals.length) return -1;
var corrals = cachedMap.corrals;
var directD = Math.sqrt((gx - sx) * (gx - sx) + (gz - sz) * (gz - sz));
var bestI = -1;
var bestCost = 1e9;
for (var i = 0; i < corrals.length; i++) {
var c = corrals[i];
if (!c) continue;
var d1 = Math.sqrt((c.x - sx) * (c.x - sx) + (c.z - sz) * (c.z - sz));
if (d1 > 24) continue;
var d2 = Math.sqrt((gx - c.x) * (gx - c.x) + (gz - c.z) * (gz - c.z));
if (d1 + d2 > directD + 20) continue;
var cost = d1 * 1.6 + d2 * 0.6;
if (cost < bestCost) {
bestCost = cost;
bestI = i;
}
}
return bestI;
}

function getTargetName(kind, idx) {
if (kind === 0) return PLACES[idx].name;
if (kind === 1) return ROOM_NAMES[idx];
if (kind === 2) {
var p = LF.people && LF.people[idx];
if (p && p.d && typeof p.d.name === 'string' && p.d.name.length > 0 && p.d.name.length <= 6) {
return p.d.name;
}
return '镇上人';
}
return '';
}

function updateCaption() {
var name = state.targetName;
var verb = state.targetVerb;
var cap = '';
if (state.phase === 'walk') {
cap = (state.targetKind === 2 ? '寻' : '往') + name + ' · ' + verb;
} else if (state.phase === 'toCorral') {
cap = '取车往' + name + ' · ' + verb;
} else if (state.phase === 'scoot') {
cap = '骑车往' + name + ' · ' + verb;
} else if (state.phase === 'linger' || state.phase === 'inside') {
cap = name + ' · ' + verb;
}
state.caption = cap;
syncCaptionDOM();
}

function planNext(E) {
refreshMap(E.m | 0);
var candCount = scoreCandidates(E);
var tries = Math.min(candCount, 6);

for (var t = 0; t < tries; t++) {
var ci = candOrder[t];
var kind = candKind[ci];
var idx = candIdx[ci];
var verbIdx = candVerb[ci];

if (!resolveCandidatePoint(kind, idx, E)) continue;

var dx = state.targetX - state.x;
var dz = state.targetZ - state.z;
var dist = Math.sqrt(dx * dx + dz * dz);

// Decide scooter vs walk
var wantScoot = false;
var corralIdx = -1;

if (canScootWeather(E) && dist > 26) {
if (state.hasParked) {
var pdx = state.parkX - state.x;
var pdz = state.parkZ - state.z;
if (pdx * pdx + pdz * pdz < 12) {
wantScoot = true;
}
}
if (!wantScoot && rand() < 0.72) {
corralIdx = findBestCorral(state.x, state.z, state.targetX, state.targetZ);
if (corralIdx >= 0) wantScoot = true;
}
}

if (wantScoot && corralIdx >= 0) {
var cor = cachedMap.corrals[corralIdx];
if (findNearestWalkable(cor.x, cor.z, 0, 3, nearOut)) {
var cLen = findPath(state.x, state.z, nearOut[0], nearOut[1]);
if (cLen > 0) {
state.targetKind = kind;
state.targetIdx = idx;
state.targetName = getTargetName(kind, idx);
state.targetVerb = VERBS[verbIdx];
state.lastTargetKey = kind * 100 + idx;
state.pathLen = cLen;
state.pathIdx = 0;
state.riding = false;
state.hasParked = false;
state.phase = 'toCorral';
state.stuckTimer = 0;
state.needPlan = false;
updateCaption();
return true;
}
}
}

var pLen = findPath(state.x, state.z, state.targetX, state.targetZ);
if (pLen > 0) {
state.targetKind = kind;
state.targetIdx = idx;
state.targetName = getTargetName(kind, idx);
state.targetVerb = VERBS[verbIdx];
state.lastTargetKey = kind * 100 + idx;
state.pathLen = pLen;
state.pathIdx = 0;
if (wantScoot && state.hasParked) {
state.riding = true;
state.hasParked = false;
state.phase = 'scoot';
} else {
state.riding = false;
state.hasParked = false;
state.phase = 'walk';
}
state.stuckTimer = 0;
state.needPlan = false;
updateCaption();
return true;
}
}

// Fallback: linger briefly where standing
state.phase = 'linger';
state.phaseTimer = 5;
state.targetName = '镇上';
state.targetVerb = VERBS[0];
state.needPlan = false;
updateCaption();
return false;
}

function recordVisit(kind, idx) {
if (kind === 0 && idx >= 0 && idx < placeVisit.length) {
placeVisit[idx] = state.simTime;
} else if (kind === 1 && idx >= 0 && idx < roomVisit.length) {
roomVisit[idx] = state.simTime;
} else if (kind === 2 && idx >= 0 && idx < personVisit.length) {
personVisit[idx] = state.simTime;
}
}

function onArrive(E) {
if (state.phase === 'toCorral') {
// Mount scooter and path to actual target
var len = findPath(state.x, state.z, state.targetX, state.targetZ);
if (len > 0 && canScootWeather(E)) {
state.pathLen = len;
state.pathIdx = 0;
state.riding = true;
state.phase = 'scoot';
state.stuckTimer = 0;
updateCaption();
return;
}
state.riding = false;
if (len > 0) {
state.pathLen = len;
state.pathIdx = 0;
state.phase = 'walk';
updateCaption();
return;
}
state.needPlan = true;
return;
}

// Park scooter if arriving on one
if (state.riding) {
state.riding = false;
state.lean = 0;
state.steer = 0;
state.hasParked = true;
state.parkX = state.x - Math.sin(state.hd) * 0.75;
state.parkZ = state.z + Math.cos(state.hd) * 0.75;
state.parkY = surfY(state.parkX, state.parkZ);
state.parkHd = state.hd;
}

recordVisit(state.targetKind, state.targetIdx);

// Entering an open room
if (state.targetKind === 1) {
var rm = getRoom(state.targetIdx);
if (rm) {
state.phase = 'inside';
state.phaseTimer = (isRaining(E) || isStorm(E)) ? (14 + rand() * 10) : (9 + rand() * 9);
updateCaption();
return;
}
}

// Outdoor linger: face the landmark or person
var ldx = state.lookX - state.x;
var ldz = state.lookZ - state.z;
if (ldx * ldx + ldz * ldz > 0.04) {
state.hd = Math.atan2(ldz, ldx);
}
state.phase = 'linger';
var dur = 8 + rand() * 11;
// Stay longer for July show or Nov aurora
if (state.targetKind === 0) {
var pid = PLACES[state.targetIdx].id;
if ((pid === 'show' && isJulyShowWindow(E)) || (pid === 'stars' && isNovAuroraWindow(E))) {
dur = 22 + rand() * 14;
}
}
state.phaseTimer = dur;
state.lookUp = 0;   // (integration) in first person the eyes lift for what is in the sky
if (state.targetKind === 0) {
var sid2 = PLACES[state.targetIdx].id;
if (sid2 === 'show') state.lookUp = 0.5;
else if (sid2 === 'stars') state.lookUp = (E.night || 0) > 0.45 ? 0.42 : 0;
else if (sid2 === 'bell') state.lookUp = 0.3;
}
updateCaption();
}

function wrapAngle(a) {
while (a > Math.PI) a -= Math.PI * 2;
while (a < -Math.PI) a += Math.PI * 2;
return a;
}

function ensureSpawn(E) {
if (state.spawned) return;
refreshMap(E ? (E.m | 0) : 0);
if (findNearestWalkable(82.5, 86.5, 0, 14, nearOut)) {
state.x = nearOut[0];
state.z = nearOut[1];
} else {
state.x = 82.5;
state.z = 86.5;
}
state.y = surfY(state.x, state.z);
state.spawned = true;
}

function checkUrgentInterrupt(E) {
// 1. Storm hits while outdoors
if (isStorm(E) && state.targetKind !== 1) {
for (var r = 0; r < ROOM_IDS.length; r++) {
if (getRoom(r)) {
state.needPlan = true;
return;
}
}
}
// 2. July 4th river show starts
if (isJulyShowWindow(E) && !(state.targetKind === 0 && PLACES[state.targetIdx].id === 'show')) {
state.needPlan = true;
return;
}
// 3. November red aurora starts
if (isNovAuroraWindow(E) && !(state.targetKind === 0 && PLACES[state.targetIdx].id === 'stars')) {
state.needPlan = true;
return;
}
// 4. Update caption mid-show at river (wait -> drones -> fireworks)
if (state.targetKind === 0 && PLACES[state.targetIdx].id === 'show' && (E.m | 0) === 4) {
var ep = E.p || 0;
var v = ep < 0.783 ? VERBS[15] : (ep <= 0.838 ? VERBS[13] : (ep <= 0.885 ? VERBS[14] : VERBS[17]));   // (integration) once the show is over it is the stars, not the water: this place is in the fields
if (v !== state.targetVerb) {
state.targetVerb = v;
updateCaption();
}
}
}

// ---- Per-frame logic hook (zero allocation in hot path) ----
function onPreStep(E, dt) {
if (!state.active || !E) return;

// Pause completely while visitor is in a game or room
if (LF.act != null) {
if (lastCapVis) syncCaptionDOM();
return;
}
if (!lastCapVis && state.caption) syncCaptionDOM();

if (!(dt > 0)) return;
if (dt > 0.25) dt = 0.25;

ensureSpawn(E);
state.simTime += dt;

var m = E.m | 0;
if (state.lastMonth !== m) {
state.lastMonth = m;
refreshMap(m);
if (m > 9) {
state.hasParked = false;
if (state.riding) {
state.riding = false;
state.lean = 0;
state.steer = 0;
if (state.phase === 'scoot') {
state.phase = 'walk';
updateCaption();
}
}
if (state.phase === 'toCorral') {
state.needPlan = true;
}
}
}

// Dismount immediately if weather turns wet/snowy
if (state.riding && !canScootWeather(E)) {
state.riding = false;
state.lean = 0;
state.steer = 0;
if (state.phase === 'scoot') {
state.phase = 'walk';
updateCaption();
}
}

state.recheckTimer -= dt;
if (state.recheckTimer <= 0) {
state.recheckTimer = 3.0;
checkUrgentInterrupt(E);
}

if (state.needPlan) {
planNext(E);
}

if (state.phase === 'walk' || state.phase === 'toCorral' || state.phase === 'scoot') {
if (state.pathIdx >= state.pathLen) {
onArrive(E);
} else {
var wx = pathX[state.pathIdx];
var wz = pathZ[state.pathIdx];
var dx = wx - state.x;
var dz = wz - state.z;
var dist = Math.sqrt(dx * dx + dz * dz);

var spd = state.phase === 'scoot'
? SCOOT_SPEED
: ((E.S || 0) > 0.35 ? SNOW_SPEED : WALK_SPEED);
var step = spd * dt;

if (dist <= step + 0.08) {
if (canStep(state.x, state.z, wx, wz)) {
state.x = wx;
state.z = wz;
state.pathIdx++;
state.stuckTimer = 0;
} else {
state.stuckTimer += dt;
}
} else {
var inv = 1 / dist;
var nx = state.x + dx * inv * step;
var nz = state.z + dz * inv * step;

var wantHd = Math.atan2(dz, dx);
var dHd = wrapAngle(wantHd - state.hd);
var turnRate = state.riding ? 6.5 : 10.0;
var maxTurn = turnRate * dt;
var applied = dHd > maxTurn ? maxTurn : (dHd < -maxTurn ? -maxTurn : dHd);
state.hd = wrapAngle(state.hd + applied);

if (state.riding) {
var targetLean = Math.max(-0.32, Math.min(0.32, (applied / dt) * 0.08));
var targetSteer = Math.max(-0.45, Math.min(0.45, dHd * 0.6));
var k = 1 - Math.exp(-8 * dt);
state.lean += (targetLean - state.lean) * k;
state.steer += (targetSteer - state.steer) * k;
} else {
state.lean = 0;
state.steer = 0;
}

if (canStep(state.x, state.z, nx, nz)) {
state.x = nx;
state.z = nz;
state.stuckTimer = 0;
} else if (canStep(state.x, state.z, nx, state.z)) {   // (integration) slide along what blocks the way rather than stop
state.x = nx;
state.stuckTimer += dt * 0.25;
} else if (canStep(state.x, state.z, state.x, nz)) {
state.z = nz;
state.stuckTimer += dt * 0.25;
} else {
state.stuckTimer += dt;
}
}

if (state.stuckTimer > 0.7) {
state.stuckTimer = 0;
state.needPlan = true;
var ccx = Math.floor(state.x) + 0.5, ccz = Math.floor(state.z) + 0.5;   // (integration) step back to the middle of the cell before thinking again
if (canStep(state.x, state.z, ccx, ccz)) { state.x = ccx; state.z = ccz; }
}
state.y = surfY(state.x, state.z);
}
} else if (state.phase === 'linger') {
state.y = surfY(state.x, state.z);
// If visiting a person, keep facing them; leave if they left stage
if (state.targetKind === 2) {
var p = LF.people && LF.people[state.targetIdx];
if (!personOnStage(p, E)) {
state.phaseTimer = Math.min(state.phaseTimer, 1.0);
} else {
var pdx = p.pos.x - state.x;
var pdz = p.pos.z - state.z;
if (pdx * pdx + pdz * pdz > 0.04) {
var phd = Math.atan2(pdz, pdx);
state.hd = wrapAngle(state.hd + wrapAngle(phd - state.hd) * Math.min(1, 4 * dt));
}
}
}
if (state.targetKind === 0) {   // (integration) it stays for the whole of what it came to see: the drones and fireworks, the aurora
var lid = PLACES[state.targetIdx].id;
if ((lid === 'show' && isJulyShowWindow(E)) || (lid === 'stars' && isNovAuroraWindow(E))) {
if (state.phaseTimer < 2) state.phaseTimer = 2;
if (lid === 'show') state.lookUp = (E.p || 0) > 0.838 ? 0.72 : 0.5;   // the fireworks burst nearer and higher than the drones
}
}
state.phaseTimer -= dt;
if (state.phaseTimer <= 0) {
state.needPlan = true;
}
} else if (state.phase === 'inside') {
state.phaseTimer -= dt;
if (state.phaseTimer <= 0) {
state.needPlan = true;
}
}

// Smooth camera follow (tx, ty, tz ONLY; never overwrite az, pol, dist)
if (LF.api && LF.api.cam) {
var cam = LF.api.cam;
var moving = state.phase === 'walk' || state.phase === 'toCorral' || state.phase === 'scoot';
var lead = moving ? (state.riding ? 1.2 : 0.55) : 0;
var goalTx = state.x + Math.cos(state.hd) * lead;
var goalTy = state.y + 1.15;
var goalTz = state.z + Math.sin(state.hd) * lead;
var alpha = 1 - Math.exp(-4.5 * dt);
cam.tx += (goalTx - cam.tx) * alpha;
cam.ty += (goalTy - cam.ty) * alpha;
cam.tz += (goalTz - cam.tz) * alpha;
}
}

// ---- (integration, 5 Dec, the author: "can i use first person view?") 眼: the same walk seen from the wanderer's own eyes ----
// The page calls LF.wanderEye(camera, dt) after it has placed the overview camera; here the camera is moved to the figure's head.
// A drag still changes the overview's two angles, which nothing else uses meanwhile, so it turns the head; left alone for a moment, the head comes back to the way it walks.
var eyeOn = false, eyeBtn = null, eyeApplied = false, eyeUp = 0, eyeHd = 0, eyeAz0 = 0, eyePol0 = 0, eyeAzWas = 0, eyePolWas = 0, eyeIdle = 9, eyeBob = 0;
var EYE_POL = 0.87;
var EYE_RIDER = { x: 0, z: 0, v: 0, hd: 0 };   // townspeople step aside for it and the animals mind it, as they do for a visitor on a scooter

function eyeRelease(camera) {
if (!eyeApplied) return;
eyeApplied = false;
LF.eyeRider = null;
if (LF.rider === EYE_RIDER) LF.rider = null;
if (camera && LF.act == null) {   // back to the overview: the page's own resize puts its field of view back (a game sets and restores its own)
camera.near = 1;
if (typeof window !== 'undefined' && typeof Event === 'function') window.dispatchEvent(new Event('resize'));
}
}

function eyeApply(camera, dt) {
if (!camera) return;
if (!(state.active && eyeOn && LF.act == null && !LF.inRoom && !LF.gym)) { eyeRelease(camera); return; }
var cam = LF.api && LF.api.cam;
if (!cam) return;
if (!(dt > 0)) dt = 0.016;
if (!eyeApplied) {
eyeApplied = true;
eyeHd = state.hd;
cam.pol = EYE_POL;
eyeAz0 = eyeAzWas = cam.az;
eyePol0 = eyePolWas = cam.pol;
eyeIdle = 9;
}
var fw = (typeof innerWidth === 'number' && innerWidth < innerHeight) ? 80 : 64;
if (Math.abs(camera.fov - fw) > 0.25 || camera.near !== 0.1) { camera.fov = fw; camera.near = 0.1; camera.updateProjectionMatrix(); }

if (cam.az !== eyeAzWas || cam.pol !== eyePolWas) eyeIdle = 0; else eyeIdle += dt;
var dYaw = cam.az - eyeAz0, dPit = eyePol0 - cam.pol;
if (eyeIdle > 2.5) {
var kk = 1 - Math.exp(-1.4 * dt);
dYaw -= dYaw * kk; dPit -= dPit * kk;
cam.pol += (EYE_POL - cam.pol) * kk;   // and the overview's angle goes back to the middle of its range, so there is room to look up and down again
}
eyeAz0 = cam.az - dYaw; eyePol0 = cam.pol + dPit;
eyeAzWas = cam.az; eyePolWas = cam.pol;

var moving = state.phase === 'walk' || state.phase === 'toCorral' || state.phase === 'scoot';
eyeHd = wrapAngle(eyeHd + wrapAngle(state.hd - eyeHd) * (1 - Math.exp(-(state.riding ? 4 : 5) * dt)));
var walking = moving && !state.riding;
if (walking) eyeBob += dt * 9;
var yaw = eyeHd + dYaw;
eyeUp += ((state.phase === 'linger' ? state.lookUp : 0) - eyeUp) * (1 - Math.exp(-1.6 * dt));
var pit = dPit - (moving ? 0.06 : 0.02) + eyeUp;
if (pit > 1.2) pit = 1.2; else if (pit < -1.2) pit = -1.2;
var ex = state.x - Math.cos(eyeHd) * 0.04;
var ez = state.z - Math.sin(eyeHd) * 0.04;
var ey = state.y + (state.riding ? 1.08 : 0.98) + (walking ? Math.sin(eyeBob) * 0.018 : 0);
camera.position.set(ex, ey, ez);
camera.lookAt(ex + Math.cos(yaw) * Math.cos(pit), ey + Math.sin(pit), ez + Math.sin(yaw) * Math.cos(pit));

EYE_RIDER.x = state.x; EYE_RIDER.z = state.z; EYE_RIDER.hd = state.hd;
EYE_RIDER.v = moving ? (state.riding ? SCOOT_SPEED : WALK_SPEED) : 0;
LF.rider = LF.eyeRider = EYE_RIDER;   // the page clears LF.rider half way through a frame when no game is on, and puts LF.eyeRider back
}

function setEye(on) {
eyeOn = !!on;
state.eye = eyeOn;
if (!eyeOn) eyeRelease(LF.camera || null);
syncButtonDOM();
return eyeOn;
}

// ---- Per-frame draw hook (zero allocation in hot path) ----
function onOutdoorDraw(E) {
if (!state.active || !E || LF.act != null) return;
if (state.phase === 'inside') {
// Still draw parked scooter outside if any
if (state.hasParked && (E.m | 0) <= 9 && typeof LF.scooter === 'function') {
LF.scooter(state.parkX, state.parkY, state.parkZ, state.parkHd, 0, 0);
}
return;
}

var x = state.x;
var y = state.y;
var z = state.z;
var hd = state.hd;
var coat = ((E.S || 0) > 0.3 || (E.m | 0) >= 9) ? COAT_WINTER : COAT_WARM;

if (state.riding && (E.m | 0) <= 9) {
if (typeof LF.scooter === 'function') {
LF.scooter(x, y, z, hd, state.lean, state.steer);
}
if (!eyeApplied && typeof LF.personBox === 'function') {
LF.personBox(x, z, coat, 1.0, y + 0.12, hd, true);
}
if (!eyeApplied && LF.M && typeof LF.M.box === 'function') LF.M.box(x, y + 2.47 + Math.sin(state.simTime * 2.2) * 0.07, z, 0.17, 0.17, 0.17, MARK, state.simTime * 0.9);   // (integration) the same mark while riding
return;
}

if (state.hasParked && (E.m | 0) <= 9 && typeof LF.scooter === 'function') {
LF.scooter(state.parkX, state.parkY, state.parkZ, state.parkHd, 0, 0);
}

var still = state.phase === 'linger' || state.phase === 'idle';
if (!eyeApplied && typeof LF.personBox === 'function') {
LF.personBox(x, z, coat, 1.0, y, hd, still);
}
if (!eyeApplied && LF.M && typeof LF.M.box === 'function') LF.M.box(x, y + 2.35 + Math.sin(state.simTime * 2.2) * 0.07, z, 0.17, 0.17, 0.17, MARK, state.simTime * 0.9);   // (integration) a small turning gold mark over the head, to tell the wanderer from the townspeople

// Small voxel umbrella in rain/storm
if (isRaining(E) && LF.M && typeof LF.M.box === 'function') {
LF.M.box(x, y + 1.55, z, 0.07, 0.95, 0.07, UMB_SHAFT, 0);
LF.M.box(x, y + 2.02, z, 0.92, 0.12, 0.92, UMB_TOP, -hd);
}

// Warm hand lantern at night
if ((E.night || 0) > 0.45 && LF.G && typeof LF.G.pt === 'function') {
var lx = x + Math.cos(hd) * 0.42 - Math.sin(hd) * 0.24;
var lz = z + Math.sin(hd) * 0.42 + Math.cos(hd) * 0.24;
LF.G.pt(lx, y + 0.85, lz, 0.36, 1.0, 0.82, 0.44, 0.88);
}
}

// ---- UI (button 游 + single Chinese caption) ----
function ensureUI() {
if (typeof document === 'undefined') return;

if (!document.getElementById('lf-wander-style') && document.head) {
var st = document.createElement('style');
st.id = 'lf-wander-style';
st.textContent =
'#wander-btn.on,#wander-eye.on{background:rgba(210,120,70,.35);border-color:rgba(240,175,130,.75);color:#fff;}' +
'#wander-cap{position:fixed;left:50%;bottom:54px;transform:translateX(-50%);' +
'padding:4px 12px;border-radius:999px;background:rgba(18,20,26,.68);' +
'color:#f3efe6;font-size:13px;line-height:1.4;' +   // (integration) the page's own font, not the system's
'letter-spacing:.06em;pointer-events:none;white-space:nowrap;' +
'backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);' +
'z-index:40;display:none;}';
document.head.appendChild(st);
}

if (!btnEl) {
btnEl = document.getElementById('wander-btn');
if (!btnEl) {
var follow = document.getElementById('follow');
if (follow && follow.parentNode) {
btnEl = document.createElement('button');
btnEl.className = 'btn';
btnEl.id = 'wander-btn';
btnEl.type = 'button';
btnEl.textContent = '游';
btnEl.setAttribute('aria-pressed', 'false');
btnEl.addEventListener('click', toggle);
follow.parentNode.insertBefore(btnEl, follow.nextSibling);
}
}
}

if (btnEl && !eyeBtn) {   // (integration) 眼: first person, offered only while wandering
eyeBtn = document.getElementById('wander-eye');
if (!eyeBtn && btnEl.parentNode) {
eyeBtn = document.createElement('button');
eyeBtn.className = 'btn';
eyeBtn.id = 'wander-eye';
eyeBtn.type = 'button';
eyeBtn.textContent = '眼';
eyeBtn.hidden = true;
eyeBtn.setAttribute('aria-label', '从游者眼中看');
eyeBtn.setAttribute('aria-pressed', 'false');
eyeBtn.addEventListener('click', function () { setEye(!eyeOn); });
btnEl.parentNode.insertBefore(eyeBtn, btnEl.nextSibling);
}
}

if (!capEl && document.body) {
capEl = document.getElementById('wander-cap');
if (!capEl) {
capEl = document.createElement('div');
capEl.id = 'wander-cap';
document.body.appendChild(capEl);
}
}
}

function syncButtonDOM() {
if (!btnEl) ensureUI();
if (!btnEl) return;
if (state.active) btnEl.classList.add('on');
else btnEl.classList.remove('on');
btnEl.setAttribute('aria-pressed', state.active ? 'true' : 'false');
if (eyeBtn) {
eyeBtn.hidden = !state.active;
if (eyeOn && state.active) eyeBtn.classList.add('on'); else eyeBtn.classList.remove('on');
eyeBtn.setAttribute('aria-pressed', eyeOn && state.active ? 'true' : 'false');
}
}

function syncCaptionDOM() {
if (!capEl) ensureUI();
if (!capEl) return;
var vis = state.active && LF.act == null && state.caption.length > 0;
if (vis !== lastCapVis) {
capEl.style.display = vis ? 'block' : 'none';
lastCapVis = vis;
}
if (vis && state.caption !== lastCapText) {
capEl.textContent = state.caption;
lastCapText = state.caption;
}
}

// ---- Public API ----
function reset(seed) {
seedRng(typeof seed === 'number' ? seed : state.seed);
state.simTime = 0;
state.phase = 'idle';
state.phaseTimer = 0;
state.recheckTimer = 0;
state.stuckTimer = 0;
state.pathLen = 0;
state.pathIdx = 0;
state.riding = false;
state.hasParked = false;
state.lean = 0;
state.steer = 0;
state.targetKind = -1;
state.targetIdx = -1;
state.targetName = '';
state.targetVerb = '';
state.caption = '';
state.lastTargetKey = -1;
state.lastMonth = -1;
state.spawned = false;
state.needPlan = true;
cachedMap = null;
cachedMapMonth = -1;
for (var i = 0; i < placeVisit.length; i++) placeVisit[i] = -600;
for (var r = 0; r < roomVisit.length; r++) roomVisit[r] = -600;
for (var k = 0; k < personVisit.length; k++) personVisit[k] = -600;
syncCaptionDOM();
}

function start(seed) {
ensureUI();
if (typeof seed === 'number') {
reset(seed);
}
if (!state.active) {
state.savedTimeScale = (typeof LF.timeScale === 'number') ? LF.timeScale : 1;
state.hasSavedScale = true;
LF.timeScale = SLOW_SCALE;
state.active = true;
if (LF.api && typeof LF.api.setAuto === 'function') {
LF.api.setAuto(false);
}
if (LF.api && LF.api.cam) { LF.api.cam.dist = 22; LF.api.cam.pol = 0.9; LF.api.cam.lift = 0; }   // (integration) once, on starting: close enough to see the figure; the visitor may zoom and turn after
if (LF.E) ensureSpawn(LF.E);
if (state.phase === 'idle') state.needPlan = true;
}
syncButtonDOM();
syncCaptionDOM();
return state;
}

function stop() {
if (!state.active) return state;
state.active = false;
eyeRelease(LF.camera || null);   // (integration)
if (state.hasSavedScale) {
LF.timeScale = state.savedTimeScale;
state.hasSavedScale = false;
}
syncButtonDOM();
syncCaptionDOM();
return state;
}

function toggle() {
if (state.active) stop();
else start();
}

// ---- Hook registration & bootstrap ----
reset(DEFAULT_SEED);

if (!Array.isArray(LF.preStep)) LF.preStep = [];
if (!Array.isArray(LF.outdoorDraw)) LF.outdoorDraw = [];
LF.preStep.push(onPreStep);
LF.outdoorDraw.push(onOutdoorDraw);

LF.wander = {
start: start,
stop: stop,
toggle: toggle,
reset: reset,
eye: setEye,   // (integration) LF.wander.eye(true|false)
state: state
};
LF.wanderEye = eyeApply;   // (integration) called by the page after it has placed the overview camera

if (typeof document !== 'undefined') {
if (document.readyState === 'loading') {
document.addEventListener('DOMContentLoaded', ensureUI);
} else {
ensureUI();
}
}
})();
