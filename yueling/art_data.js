// art_data.js — the 33 pictures from the novels and where they hang (Gemini Neon, art round 1, chat a3e7444a58043209)
// art_data.js — Manifest & placements for 拉法叶月令 (33 works)
(function () {
  'use strict';
  const LF = (window.LF = window.LF || {});

  // ── Quick-tweak table for rooms whose final wall coords are still moving ──
  // Room-local { x, y, z, face, w } — face = direction the picture faces:
  //   'N' (-z), 'S' (+z), 'E' (+x), 'W' (-x). Height derives from w * (h / w).
  const TWEAK = {
    // Climbing gym (LF.gymScene, gym-local)
    v2_40_0:     { x: -2.4,  y: 1.65, z: -2.95, face: 'S', w: 1.28 },
    huohou_23_2: { x:  2.95, y: 1.65, z:  0.00, face: 'W', w: 1.44 },
    // New bar (bounds ±2.4 × ±2.6; counter W, tables E, stage S)
    v1_8_0:      { x:  0.00, y: 1.60, z:  2.56, face: 'N', w: 1.45 }, // behind stage (south wall)
    v2_43_0:     { x:  2.36, y: 1.55, z:  0.20, face: 'W', w: 1.16 }  // over tables (east wall)
  };
  LF.ART_TWEAK = TWEAK;

  // ── Artwork metadata (33 entries) ──
  // tone: muted hex shown before the 512px _s.webp finishes loading
  const ITEMS = {
    fh_1: {
      book: '封火', ch: '一 二〇三五至二〇三七', w: 1200, h: 1500, tone: 0x1e2b3c,
      cap: '画一 一县的灯。仿磁青纸泥金。河西坡上那一点朱砂，是亮到四点的窗；南边三个乡，灯稀。'
    },
    fh_2: {
      book: '封火', ch: '三 二〇四一至二〇四三', w: 1200, h: 1500, tone: 0x1e2b3c,
      cap: '画二 灰与炭。仿磁青纸泥金。一点一千份；当中十六点还红着，是两双手一年翻得过来的数。'
    },
    hd_1: {
      book: '火德', ch: '', w: 1600, h: 978, tone: 0x7b2d26,
      cap: '图一 赤帝子，斩白帝子（剪纸）'
    },
    hd_2: {
      book: '火德', ch: '', w: 1600, h: 978, tone: 0x6b4c35,
      cap: '图二 一桌汉朝：萧何、韩信、陈平、樊哙、夏侯婴、郦食其（皮影）'
    },
    hd_3: {
      book: '火德', ch: '', w: 1600, h: 978, tone: 0x3a3734,
      cap: '图三 扳道工（木刻）'
    },
    hd_5: {
      book: '火德', ch: '', w: 1600, h: 978, tone: 0x8f8a80,
      cap: '图五 野渡无人舟自横（水墨）'
    },
    hd_6: {
      book: '火德', ch: '', w: 1600, h: 978, tone: 0x3d3a36,
      cap: '图六 卷帘门（木刻）'
    },
    ly_1: {
      book: '燎原', ch: '', w: 1200, h: 1500, tone: 0x5c534a,
      cap: '画一 燎原。仿水墨。'
    },
    ly_3: {
      book: '燎原', ch: '卷上 草莽（二〇二六—二〇三〇）', w: 1200, h: 1500, tone: 0x8c876e,
      cap: '画二 草莽。仿工笔草虫。草深的年头，什么都飞得起来。'
    },
    ly_4: {
      book: '燎原', ch: '', w: 1200, h: 1500, tone: 0x4b3544,
      cap: '画三 繁花。仿刺绣。夜明的灯底下，一针是一笔账。'
    },
    ly_5: {
      book: '燎原', ch: '卷中 收网（二〇三〇—二〇三二）', w: 1200, h: 1500, tone: 0x2a4d5c,
      cap: '画四 收网。仿景泰蓝。'
    },
    v1_3_1: {
      book: '阴燃 · 第一卷', ch: '', w: 1400, h: 840, tone: 0x26313d,
      cap: '夜里，填埋场山脚下的沼气火炬，蓝色火苗底下压着一圈橙色，文坐在旁边一块水泥墩上，膝盖上放着那个白色冷藏盒'
    },
    v1_5_0: {
      book: '阴燃 · 第一卷', ch: '', w: 1400, h: 840, tone: 0x24333a,
      cap: '装饰艺术风格海报：夜里的红隼岭，四座带竖纹的冷却塔在新月下吐出扇形的白汽，阶梯形的机房亮着青绿色的窗，一架亮红灯的无人机，雪铁龙在金色V形纹的路上，车灯劈开黑夜'
    },
    v1_5_1: {
      book: '阴燃 · 第一卷', ch: '', w: 1400, h: 840, tone: 0x2c2620,
      cap: '装饰艺术风格海报：黑金剪影的沃斯坐在木箱上打电话，头顶是米拉的巨大放射光环；左边站着安娜的大提琴，墙上的钟指着9:58，工作台上扣着露丝的手机，身后是雪铁龙'
    },
    v1_7_0: {
      book: '阴燃 · 第一卷', ch: '', w: 1400, h: 840, tone: 0x7c6f5b,
      cap: '波普风格：一只倾倒的纸杯，黑咖啡像一条发亮的黑带子浇在死橡树的根上，溅起一团白色的水花；树干上长着云芝；对话气泡里写着：黑的。你说的。'
    },
    v1_8_0: {
      book: '阴燃 · 第一卷', ch: '', w: 1400, h: 840, tone: 0x6e5d4b,
      cap: '分析立体主义画：拉琴的伊内丝被拆成赭色与灰色的块面，模板字CIACCONA与133，一段声波，一只音箱网罩'
    },
    v1_9_1: {
      book: '阴燃 · 第一卷', ch: '', w: 1400, h: 840, tone: 0x45494e,
      cap: '水墨画：雾里一栋楼，只有一扇窗亮着，一盏路灯，一个高个子把一只手伸进灯光里'
    },
    v1_17_0: {
      book: '阴燃 · 第一卷', ch: '', w: 1400, h: 840, tone: 0x3b4863,
      cap: '新艺术风格的画，群青和赭黄：门廊的拱形里，一盏金色的门灯下，一只赭黄袖子的手递出一个带蓝条的白色冰袋；两只红袖子的手伸下来接，因为在抖，每只手都画了重影；一道道烟像丝带一样穿过拱门'
    },
    v1_22_0: {
      book: '阴燃 · 第一卷', ch: '', w: 1400, h: 840, tone: 0x6c8274,
      cap: '宫崎骏式的手绘风景：雨后清晨的芹菜沼，远岸几棵白色的美国梧桐倒映在水里，天上一朵很高的积云；湿木栈道伸进林子，栈道上放着两杯咖啡，一只青蛙；林子边上一棵剥了皮的死榆树，树下五月苹果'
    },
    v2_26_0: {
      book: '余烬', ch: '', w: 1400, h: 934, tone: 0x4f5b52,
      cap: '图一 · 五点四十，一号洞'
    },
    v2_31_0: {
      book: '余烬', ch: '二', w: 1200, h: 1500, tone: 0x6d685c,
      cap: '图一 · 接枝'
    },
    v2_34_1: {
      book: '余烬', ch: '三', w: 1400, h: 1050, tone: 0x766c60,
      cap: '投票：四留一弃权，椅子上的猫'
    },
    v2_35_0: {
      book: '余烬', ch: '四', w: 1400, h: 1050, tone: 0x6e6a63,
      cap: '第一种与第五种脑袋'
    },
    v2_40_0: {
      book: '余烬', ch: '六', w: 1400, h: 1050, tone: 0x6c655d,
      cap: '四样累'
    },
    v2_42_1: {
      book: '余烬', ch: '四', w: 1400, h: 1050, tone: 0x474c54,
      cap: '散会以后的停车场'
    },
    v2_43_0: {
      book: '余烬', ch: '一点五十分', w: 1400, h: 1050, tone: 0x3b3e47,
      cap: '一点五十分'
    },
    v2_44_0: {
      book: '余烬', ch: '五', w: 1400, h: 1050, tone: 0x6a6359,
      cap: '一号提案：51.3 对 48.7'
    },
    jx_fig1_ring: {
      book: '焦线', ch: '读前说明', w: 1400, h: 875, tone: 0x2a1f22,
      cap: '帆的第一帧：遮住的太阳，日冕，贴着日面的一圈暗红'
    },
    jx_fig6_dream: {
      book: '焦线', ch: '读前说明', w: 1400, h: 875, tone: 0x9b8b8e,
      cap: '傍晚的窄巷子，粉色和薄荷色的墙，格子地，天上一块白，巷子里飘着一朵云，门口坐着一个老太太'
    },
    jx_fig7_steam: {
      book: '焦线', ch: '读前说明', w: 1400, h: 875, tone: 0x7d6542,
      cap: '一台黄铜的读数机：三列数字轮，一个大齿轮，一条打孔纸带从十一面放大镜底下经过，堆成一大堆'
    },
    huohou_01_1: {
      book: '火候', ch: '第一章　小年', w: 1600, h: 1073, tone: 0x7a563b,
      cap: '图一　小年夜的蒲记。眼镜推在脑门上，他靠耳朵炒菜。'
    },
    huohou_02_1: {
      book: '火候', ch: '第二章　后屋', w: 1600, h: 1067, tone: 0x8a6d52,
      cap: '图二　耍起·天府，五层楼，什么都有。左下角那一家，是老店，五块钱一番。'
    },
    huohou_23_2: {
      book: '火候', ch: '', w: 1500, h: 1000, tone: 0x6f685c,
      cap: '图二 地方宽了，不打可惜。'
    }
  };

  // ── Outdoor placements (17: 9 murals + 8 street posters — all verified halls) ──
  const OUTDOOR = [
    // Main Street murals (封火 diptych facing each other across Main St z=88..89)
    { id: 'fh_1', kind: 'mural', hall: { name: 'shop', i0: 133, j0: 81 }, face: 'S', side: 'mainN', w: 2.6, lift: 1.55 },
    { id: 'fh_2', kind: 'mural', hall: { name: 'shop', i0: 119, j0: 92 }, face: 'N', side: 'mainS', w: 2.2, lift: 1.30 },

    // Building murals (all facing open campus quads, lawns, or Main St)
    { id: 'ly_1',        kind: 'mural', hall: { name: 'studio',     i0:  58, j0: 100 }, face: 'N', side: null,    w: 2.8 }, // faces open lawn N
    { id: 'ly_3',        kind: 'mural', hall: { name: 'dorm 2',     i0:  72, j0: 101 }, face: 'N', side: null,    w: 2.8 }, // faces south quad N
    { id: 'ly_4',        kind: 'mural', hall: { name: 'shop',       i0: 146, j0:  92 }, face: 'N', side: 'mainS', w: 2.2 }, // east end Main St
    { id: 'ly_5',        kind: 'mural', hall: { name: 'dorm',       i0:  56, j0:  92 }, face: 'N', side: null,    w: 2.8 }, // replaces missing courthouse; faces lawn N
    { id: 'huohou_02_1', kind: 'mural', hall: { name: 'north hall', i0:  72, j0:  68 }, face: 'S', side: null,    w: 4.5 }, // faces central quad S
    { id: 'hd_1',        kind: 'mural', hall: { name: 'rec centre', i0:  71, j0:  92 }, face: 'N', side: null,    w: 4.2 }, // faces south quad N
    { id: 'v1_22_0',     kind: 'mural', hall: { name: 'west hall',  i0:  71, j0:  75 }, face: 'W', side: null,    w: 4.2 }, // faces west green toward Celery Bog

    // Street-level posters (eye level, all on existing halls)
    { id: 'v1_5_0',  kind: 'poster', hall: { name: 'shop',    i0: 138, j0: 81 }, face: 'S', side: 'mainN', w: 1.4 }, // Main St N
    { id: 'v1_5_1',  kind: 'poster', hall: { name: 'shop',    i0: 125, j0: 92 }, face: 'N', side: 'mainS', w: 1.4, uOff: -1.1 }, // bar front
    { id: 'v1_7_0',  kind: 'poster', hall: { name: 'shop',    i0: 133, j0: 81 }, face: 'W', side: null,    w: 1.4 }, // Main St plaza W corner
    { id: 'v1_17_0', kind: 'poster', hall: { name: 'shop',    i0: 119, j0: 97 }, face: 'N', side: null,    w: 1.4 }, // downtown south row
    { id: 'hd_6',    kind: 'poster', hall: { name: 'shop',    i0: 138, j0: 76 }, face: 'N', side: null,    w: 1.4 }, // (integration) the 119/125 alley hid it, and the east end of Main St faces a wall; the north face of the 138,76 shop is open
    { id: 'v1_9_1',  kind: 'poster', hall: { name: 'hall w2', i0:  58, j0: 72 }, face: 'E', side: null,    w: 1.4 }, // replaces missing east hall; faces central quad E
    { id: 'v1_3_1',  kind: 'poster', hall: { name: 'hall w3', i0:  56, j0: 80 }, face: 'W', side: null,    w: 1.4 }, // west campus edge
    { id: 'v2_26_0', kind: 'poster', hall: { name: 'hall w1', i0:  56, j0: 64 }, face: 'S', side: null,    w: 1.4 }  // north walkway
  ];

  // ── Room framed pictures (16 across 6 rooms) ──
  // Room-local { id, x, y, z, face, w }
  const ROOMS = {
    // eatery: x 2.55..5.85, z 0.85..3.95
    eatery: [
      { id: 'huohou_01_1', x: 4.20, y: 1.55, z: 0.88, face: 'S', w: 1.25 },
      { id: 'hd_2',        x: 5.82, y: 1.55, z: 2.40, face: 'W', w: 1.35 }
    ],
    // depot: x 2.85..8.10, z 0.90..4.80
    depot: [
      { id: 'hd_3',          x: 4.50, y: 1.60, z: 0.93, face: 'S', w: 1.40 },
      { id: 'hd_5',          x: 6.45, y: 1.60, z: 0.93, face: 'S', w: 1.40 },
      { id: 'jx_fig7_steam', x: 8.07, y: 1.55, z: 2.85, face: 'W', w: 1.35 }
    ],
    // studio: x 1.15..7.45, z 1.05..4.75
    studio: [
      { id: 'jx_fig6_dream', x: 4.30, y: 1.60, z: 1.08, face: 'S', w: 1.45 },
      { id: 'jx_fig1_ring',  x: 4.30, y: 1.60, z: 4.72, face: 'N', w: 1.40 },
      { id: 'v2_31_0',       x: 1.18, y: 1.60, z: 2.90, face: 'E', w: 0.84 }
    ],
    // ask (church hall): x 1.10..6.80, z 1.45..4.85
    ask: [
      { id: 'v2_34_1', x: 2.95, y: 1.60, z: 1.48, face: 'S', w: 1.20 },
      { id: 'v2_44_0', x: 4.95, y: 1.60, z: 1.48, face: 'S', w: 1.20 },
      { id: 'v2_35_0', x: 1.13, y: 1.60, z: 3.15, face: 'E', w: 1.20 },
      { id: 'v2_42_1', x: 3.95, y: 1.60, z: 4.82, face: 'N', w: 1.20 }
    ],
    // gym & bar pull directly from TWEAK at the top of this file
    gym: [
      Object.assign({ id: 'v2_40_0' },     TWEAK.v2_40_0),
      Object.assign({ id: 'huohou_23_2' }, TWEAK.huohou_23_2)
    ],
    bar: [
      Object.assign({ id: 'v1_8_0' },  TWEAK.v1_8_0),
      Object.assign({ id: 'v2_43_0' }, TWEAK.v2_43_0)
    ]
  };

  LF.ART_DATA = { items: ITEMS, outdoor: OUTDOOR, rooms: ROOMS };

  // (round 8, from Gemini's mural revision) clear the trees standing in front of each picture. This file now loads right after
  // core.js, before scene.js builds the tree instances, so taking a tree out of LF.trees here takes it out of the world.
  // The corridor runs 12 units out from the wall (where a walker stands to look) and at least 2.5 units to each side of the picture's centre.
  (function clearArtCorridors() {
    if (!LF.halls || !LF.trees) return;
    const boxes = LF.artCorridors = [];
    for (const s of OUTDOOR) {
      const h = LF.halls.find(q => q.name === s.hall.name && q.i0 === s.hall.i0 && q.j0 === s.hall.j0);
      if (!h) continue;
      const hw = Math.max(2.5, (s.w || 2) * .5 + 1.5), u = s.uOff || 0, cx = h.i0 + h.w * .5, cz = h.j0 + h.d * .5;
      // the picture's centre shifts by uOff along the wall's right-hand direction (art_core.js FACE_RIGHT)
      if (s.face === 'S') boxes.push({ x0: cx + u - hw, x1: cx + u + hw, z0: h.j0 + h.d, z1: h.j0 + h.d + 12 });
      else if (s.face === 'N') boxes.push({ x0: cx - u - hw, x1: cx - u + hw, z0: h.j0 - 12, z1: h.j0 });
      else if (s.face === 'E') boxes.push({ x0: h.i0 + h.w, x1: h.i0 + h.w + 12, z0: cz - u - hw, z1: cz - u + hw });
      else if (s.face === 'W') boxes.push({ x0: h.i0 - 12, x1: h.i0, z0: cz + u - hw, z1: cz + u + hw });
    }
    const T = LF.trees, n0 = T.length;
    for (let k = T.length - 1; k >= 0; k--) { const t = T[k]; if (boxes.some(b => t.x >= b.x0 && t.x <= b.x1 && t.z >= b.z0 && t.z <= b.z1)) T.splice(k, 1); }
    LF.artCorridors.cleared = n0 - T.length;
  })();
})();
