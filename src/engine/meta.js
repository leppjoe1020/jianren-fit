/* =====================================================================
 * 動作的訓練屬性（給建議引擎用；要領與動畫仍在 data.js）
 *   p：動作模式   m：肌群貢獻（直接 1 組、間接 0.5 組）   load：負重型態
 *   s：第一次的參考重量 [男, 女]（× 體重；kb 為公斤；啞鈴為單手）
 *   j：會用到的部位（回報疼痛時避開）   at：可在哪裡做   tech：技術門檻 1–3
 *   sec：以「／側」計次的動作一組要做兩邊，時間加倍
 * ===================================================================== */
export const MUSCLES = {
  chest: '胸', back: '背', quads: '股四頭', hams: '腿後側', glutes: '臀', delts: '肩', biceps: '二頭', triceps: '三頭', core: '核心',
};
/* 網站的肌群分類（打卡、排程用）→ 引擎的細分肌群 */
export const GROUP_MUSCLES = {
  chest: ['chest'], back: ['back'], legs: ['quads', 'hams', 'glutes'], shoulders: ['delts'], biceps: ['biceps'], triceps: ['triceps'], core: ['core'],
  kettlebell: ['glutes', 'hams', 'core', 'delts'], cardio: [], classes: [],
};
export const MAJOR = ['chest', 'back', 'legs', 'shoulders'];
export const STRENGTH_GROUPS = ['chest', 'back', 'legs', 'shoulders', 'biceps', 'triceps', 'core', 'kettlebell'];

const G = ['gym'], GD = ['gym', 'db'], ALL = ['gym', 'db', 'bw'];
const x = (g, p, m, load, s, j, o = {}) => ({ g, p, m, load, s, j, at: G, tech: 1, ...o });

export const META = {
  // 胸
  bench: x('chest', 'hpush', { chest: 1, triceps: .5 }, 'bar', [.4, .25], ['shoulder', 'elbow', 'wrist'], { big: true, tech: 2 }),
  'incline-db': x('chest', 'hpush', { chest: 1, triceps: .5 }, 'db', [.14, .07], ['shoulder', 'elbow', 'wrist'], { big: true }),
  'machine-press': x('chest', 'hpush', { chest: 1, triceps: .5 }, 'mach', [.35, .2], ['shoulder', 'elbow'], { big: true }),
  dips: x('chest', 'hpush', { chest: 1, triceps: .5 }, 'bw', [0, 0], ['shoulder', 'elbow', 'wrist'], { big: true, tech: 3 }),
  'pec-deck': x('chest', 'fly', { chest: 1 }, 'mach', [.3, .18], ['shoulder']),
  'push-up': x('chest', 'hpush', { chest: 1, triceps: .5 }, 'bw', [0, 0], ['shoulder', 'elbow', 'wrist'], { big: true, at: ALL }),
  // 腿
  squat: x('legs', 'knee', { quads: 1, glutes: .5 }, 'bar', [.5, .35], ['knee', 'hip', 'lowback', 'ankle', 'shoulder', 'neck'], { big: true, tech: 2, low: true }),
  rdl: x('legs', 'hinge', { hams: 1, glutes: .5 }, 'bar', [.5, .35], ['lowback', 'hip'], { big: true, tech: 2, low: true }),
  'leg-press': x('legs', 'knee', { quads: 1, glutes: .5 }, 'mach', [1, .7], ['knee', 'hip', 'lowback'], { big: true, low: true }),
  'hip-thrust': x('legs', 'thrust', { glutes: 1, hams: .5 }, 'bar', [.6, .5], ['lowback', 'hip'], { big: true, low: true }),
  bulgarian: x('legs', 'lunge', { quads: 1, glutes: 1 }, 'db', [.07, .05], ['knee', 'hip', 'ankle'], { big: true, tech: 2, at: ALL, low: true, bwOk: true }),
  'leg-ext': x('legs', 'kneeiso', { quads: 1 }, 'mach', [.35, .25], ['knee'], { low: true }),
  'leg-curl': x('legs', 'hamiso', { hams: 1 }, 'mach', [.3, .2], ['knee'], { low: true }),
  kickback: x('legs', 'gluteiso', { glutes: 1 }, 'cable', [.1, .07], ['hip', 'lowback'], { low: true }),
  // 背
  pulldown: x('back', 'vpull', { back: 1, biceps: .5 }, 'mach', [.5, .35], ['shoulder', 'elbow'], { big: true }),
  'barbell-row': x('back', 'hpull', { back: 1, biceps: .5, delts: .5 }, 'bar', [.4, .25], ['lowback', 'elbow', 'shoulder'], { big: true, tech: 2 }),
  'cable-row': x('back', 'hpull', { back: 1, biceps: .5, delts: .5 }, 'mach', [.45, .32], ['elbow', 'shoulder', 'lowback'], { big: true }),
  'db-row': x('back', 'hpull', { back: 1, biceps: .5, delts: .5 }, 'db', [.2, .11], ['elbow', 'shoulder', 'wrist', 'lowback'], { big: true, at: GD }),
  'straight-arm': x('back', 'latiso', { back: 1 }, 'cable', [.2, .13], ['shoulder']),
  'back-ext': x('back', 'hinge', { hams: .5, glutes: .5 }, 'bw', [0, 0], ['lowback', 'hip']),
  // 肩
  'db-press': x('shoulders', 'vpush', { delts: 1, triceps: .5 }, 'db', [.11, .06], ['shoulder', 'elbow', 'neck', 'wrist'], { big: true, at: GD }),
  lateral: x('shoulders', 'lateral', { delts: 1 }, 'db', [.06, .035], ['shoulder', 'neck'], { at: GD }),
  'cable-lateral': x('shoulders', 'lateral', { delts: 1 }, 'cable', [.04, .025], ['shoulder', 'neck']),
  'reverse-fly': x('shoulders', 'rear', { delts: 1 }, 'mach', [.25, .15], ['shoulder', 'neck']),
  'face-pull': x('shoulders', 'rear', { delts: 1 }, 'cable', [.18, .11], ['shoulder', 'neck', 'elbow']),
  'ext-rot': x('shoulders', 'cuff', {}, 'cable', [.04, .03], ['shoulder', 'elbow']),
  // 核心
  'leg-raise': x('core', 'coreflex', { core: 1 }, 'bw', [0, 0], ['lowback', 'hip', 'shoulder']),
  'cable-crunch': x('core', 'coreflex', { core: 1 }, 'cable', [.3, .2], ['lowback', 'neck', 'knee']),
  'ab-wheel': x('core', 'antiext', { core: 1 }, 'bw', [0, 0], ['lowback', 'shoulder', 'wrist', 'knee'], { tech: 3, at: ALL }),
  'dead-bug': x('core', 'antiext', { core: 1 }, 'bw', [0, 0], ['lowback', 'hip'], { at: ALL }),
  'plank-lift': x('core', 'antiext', { core: 1 }, 'bw', [0, 0], ['lowback', 'shoulder', 'elbow'], { at: ALL }),
  pallof: x('core', 'antirot', { core: 1 }, 'cable', [.12, .08], ['lowback', 'shoulder']),
  // 二頭
  'barbell-curl': x('biceps', 'curl', { biceps: 1 }, 'ez', [.25, .14], ['elbow', 'wrist']),
  'incline-curl': x('biceps', 'curl', { biceps: 1 }, 'db', [.08, .045], ['elbow', 'shoulder', 'wrist']),
  preacher: x('biceps', 'curl', { biceps: 1 }, 'ez', [.2, .11], ['elbow', 'wrist']),
  hammer: x('biceps', 'curl', { biceps: 1 }, 'db', [.1, .055], ['elbow', 'wrist'], { at: GD }),
  'cable-curl': x('biceps', 'curl', { biceps: 1 }, 'cable', [.1, .06], ['elbow', 'shoulder', 'wrist']),
  // 三頭
  pushdown: x('triceps', 'ext', { triceps: 1 }, 'cable', [.25, .15], ['elbow', 'wrist']),
  skull: x('triceps', 'ext', { triceps: 1 }, 'ez', [.2, .11], ['elbow', 'wrist', 'shoulder']),
  'overhead-ext': x('triceps', 'ext', { triceps: 1 }, 'cable', [.2, .12], ['elbow', 'shoulder']),
  'close-pushup': x('triceps', 'hpush', { triceps: 1, chest: .5 }, 'bw', [0, 0], ['elbow', 'wrist', 'shoulder'], { at: ALL }),
  'bench-dip': x('triceps', 'ext', { triceps: 1 }, 'bw', [0, 0], ['shoulder', 'elbow', 'wrist'], { at: ALL }),
  // 壺鈴
  'kb-halo': x('kettlebell', 'warm', {}, 'kb', [8, 6], ['shoulder', 'neck', 'elbow'], { at: GD, warm: true }),
  'kb-swing': x('kettlebell', 'hinge', { glutes: 1, hams: 1, core: .5 }, 'kb', [16, 8], ['lowback', 'hip', 'shoulder', 'knee'], { big: true, tech: 2, at: GD, low: true }),
  'kb-clean': x('kettlebell', 'hinge', { glutes: .5, hams: .5, core: .5, delts: .5 }, 'kb', [12, 8], ['lowback', 'hip', 'shoulder', 'wrist', 'elbow', 'knee'], { big: true, tech: 3, at: GD }),
  'kb-thruster': x('kettlebell', 'knee', { quads: 1, glutes: .5, delts: .5 }, 'kb', [12, 8], ['knee', 'hip', 'shoulder', 'lowback', 'wrist', 'ankle'], { big: true, tech: 2, at: GD, low: true }),
  'kb-sl-rdl': x('kettlebell', 'lunge', { hams: 1, glutes: 1 }, 'kb', [12, 8], ['lowback', 'hip', 'knee', 'ankle'], { big: true, tech: 2, at: ALL, low: true, bwOk: true }),
  'kb-tgu': x('kettlebell', 'getup', { core: 1, delts: .5 }, 'kb', [8, 4], ['shoulder', 'hip', 'knee', 'lowback', 'wrist', 'neck', 'elbow'], { tech: 3, at: GD }),
  // 有氧與恢復（home-pullup 是背部力量動作）
  'home-pullup': x('back', 'vpull', { back: 1, biceps: .5 }, 'bw', [0, 0], ['shoulder', 'elbow'], { big: true, tech: 3, at: ['db', 'bw'], bar: true }),
  'incline-walk': x('cardio', 'cardio', {}, 'cardio', [0, 0], ['knee', 'hip', 'ankle', 'lowback'], { cardio: true }),
  swim: x('cardio', 'cardio', {}, 'cardio', [0, 0], ['shoulder', 'neck'], { cardio: true }),
  warmup: x('cardio', 'warm', {}, 'none', [0, 0], [], { cardio: true, at: ALL }),
  stretch: x('cardio', 'warm', {}, 'none', [0, 0], [], { cardio: true, at: ALL }),
};

/* 新手優先的動作（固定軌跡、好上手）；沒有資料時照這個順序挑 */
export const NOVICE_ORDER = {
  chest: ['machine-press', 'incline-db', 'pec-deck', 'push-up'],
  back: ['pulldown', 'cable-row', 'db-row', 'straight-arm', 'home-pullup'],
  legs: ['leg-press', 'leg-curl', 'hip-thrust', 'leg-ext', 'bulgarian', 'rdl', 'squat', 'kickback'],
  shoulders: ['db-press', 'lateral', 'face-pull', 'reverse-fly', 'cable-lateral'],
  core: ['dead-bug', 'plank-lift', 'pallof', 'cable-crunch', 'leg-raise'],
  biceps: ['hammer', 'cable-curl', 'barbell-curl', 'incline-curl', 'preacher'],
  triceps: ['pushdown', 'overhead-ext', 'bench-dip', 'close-pushup', 'skull'],
  kettlebell: ['kb-halo', 'kb-sl-rdl', 'kb-swing', 'kb-thruster'],
};

/* 團課對肌群的影響：vol＝可計入每週訓練量的組數、fat＝隔天的疲勞（以「組」表示）、sys＝全身負荷（1≈一次重訓）
 * 數值是本站設定的估計值（經驗法則），只用來排開隔天的同部位訓練。 */
const PUMP = { vol: { quads: 2, glutes: 2, hams: 1, chest: 1, back: 1, delts: 1, biceps: .5, triceps: .5 }, fat: { quads: 6, glutes: 5, hams: 4, chest: 4, back: 4, delts: 4, biceps: 3, triceps: 3 }, sys: 1.3 };
export const CLASS_LOAD = {
  dance: { vol: {}, fat: { quads: 2 }, sys: .8 },
  combat: { vol: {}, fat: { quads: 3, delts: 3, core: 2 }, sys: 1.2 },
  strength: { vol: { core: 3 }, fat: { core: 4 }, sys: .8 },
  yoga: { vol: {}, fat: {}, sys: .2 },
  spin: { vol: {}, fat: { quads: 5, glutes: 3 }, sys: 1.2 },
  mma: { vol: {}, fat: { delts: 3, core: 3, quads: 3 }, sys: 1.3 },
  kb: { vol: { glutes: 2, hams: 2, core: 1 }, fat: { glutes: 5, hams: 5, core: 3, delts: 3 }, sys: 1.3 },
  _pump: PUMP,
};
export const isPump = name => /BODYPUMP|槓鈴|Steel Training|BARBELL/i.test(name || '');
export const INTENSITY_F = { beg: .7, low: .8, mid: 1, high: 1.3 };

/* 食物分析裡的「運動消耗」紀錄（含 Garmin 抄錄的時數）→ 隔天影響 */
export const EXERCISE_LOAD = [
  [/跑步|慢跑/, { fat: { quads: 5, hams: 2 }, sys: 1.2 }], [/飛輪|單車/, { fat: { quads: 5, glutes: 2 }, sys: 1.2 }],
  [/爬山/, { fat: { quads: 6, glutes: 3 }, sys: 1.3 }], [/籃球|羽球/, { fat: { quads: 4, delts: 1 }, sys: 1.2 }],
  [/HIIT/, { fat: { quads: 4, core: 2 }, sys: 1.3 }], [/游泳/, { fat: { delts: 2, back: 2 }, sys: .8 }],
];

export const parseReps = txt => {   // '8–12／腳（可負重）' → { lo: 8, hi: 12, side: true }
  const t = String(txt || ''), side = /／(腳|側|方向)/.test(t);
  if (/力竭/.test(t)) return { lo: 5, hi: 20, side, open: true };
  const n = (t.replace(/（[^）]*）/g, '').match(/\d+/g) || []).map(Number);
  if (!n.length) return { lo: 8, hi: 12, side };
  if (n.length === 1) return { lo: Math.max(1, Math.round(n[0] * .8)), hi: n[0], side };
  return { lo: Math.min(...n), hi: Math.max(...n), side };
};
export const parseRest = txt => { const n = (String(txt || '').match(/\d+(\.\d+)?/g) || ['60']).map(Number), a = n.length > 1 ? (n[0] + n[1]) / 2 : n[0]; return /分/.test(txt) ? a * 60 : a; };
export const parseRpe = txt => { const n = (String(txt || '').match(/\d+(\.\d+)?/g) || ['8']).map(Number); return Math.min(...n); };
