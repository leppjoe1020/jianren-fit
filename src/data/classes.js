/* =====================================================================
 * 團課：分類、強度、消耗估算，以及內建的課表（成吉思汗 林口館）
 * 之後每個月的課表不用改程式：網站「團課」頁按「更新課表」貼上並校對即可（見 lib/timetable.js）。
 * 館方有氧、飛輪格鬥分兩張公布，時間常常不同天 → 每間教室各自判斷「這個月有沒有」，缺的那間要明講。
 * ===================================================================== */
export const GYM = '成吉思汗 林口館';
export const TABLE_NOTE = '依館方公告課表整理，臨時異動以現場公告為準';
export const OFFICIAL_URL = 'https://www.gkfitness.com.tw/林口館課表';   // 館方官網的課表頁（圖片）

export const STUDIOS = [
  { k: 'aero', l: '有氧教室' },
  { k: 'spin', l: '飛輪教室' },
  { k: 'mma', l: '格鬥教室' },
];

/* 強度（同館方課表顏色）；f＝消耗估算倍率 */
export const INTENSITY = [
  { k: 'beg', l: '入門／初階', c: '#e0a800', f: 0.85 },
  { k: 'low', l: '低強度', c: '#2f9e5a', f: 0.9 },
  { k: 'mid', l: '中強度', c: '#3b8fe8', f: 1 },
  { k: 'high', l: '高強度', c: '#e5484d', f: 1.15 },
];

/* 分類：met＝代謝當量（Compendium of Physical Activities 近似值），muscles＝同步打卡的肌群 */
export const CLASS_CATS = [
  { k: 'dance', l: '舞蹈有氧', met: 7.3, muscles: ['cardio'], d: '跟著音樂跳的有氧與街舞，燃脂、協調、心肺。', eg: 'Zumba、Party Dance、Hip Hop、MV Dancer、Latin Jam、階梯有氧' },
  { k: 'combat', l: '戰鬥燃脂', met: 8, muscles: ['cardio', 'core'], d: '拳擊踢擊動作與跳躍間歇，高心率、消耗最大。', eg: 'BODYCOMBAT、X55、Steel Jump、UBOUND' },
  { k: 'strength', l: '肌力雕塑', met: 5, muscles: ['core'], d: '槓鈴、懸吊、墊上核心，用較輕重量做高次數。', eg: 'BODYPUMP、Steel Training、懸吊課、M.A.T、核心律動' },
  { k: 'yoga', l: '瑜珈伸展', met: 2.8, muscles: ['cardio'], d: '柔軟度、平衡與放鬆，適合恢復日或訓練後。', eg: '空中瑜珈、哈達、伸展、陰瑜珈、流動瑜珈' },
  { k: 'spin', l: '飛輪', met: 7, muscles: ['cardio', 'legs'], d: '室內單車，依音樂節奏爬坡與衝刺。', eg: '超級飛輪車、K 歌飛輪、POLAR 智能飛輪' },
  { k: 'mma', l: '格鬥技', met: 7.5, muscles: ['cardio', 'core'], d: '拳擊、踢擊、柔術與綜合體能，需自備護具。', eg: '基礎拳擊、基礎踢擊、基礎柔術、綜合體能訓練' },
  { k: 'kb', l: '壺鈴', met: 6, muscles: ['kettlebell', 'legs', 'core'], d: '壺鈴擺盪、推舉等全身爆發與肌耐力。', eg: '壺鈴基礎、壺鈴進階、雕塑壺鈴' },
];

/* 個別課程的肌群（覆蓋分類預設） */
const FULL = ['legs', 'chest', 'back', 'shoulders'];
const MUSCLE_OVERRIDE = { BODYPUMP: FULL, 'Steel Training': FULL, Suspension: ['core', 'back'] };

/* [教室, 星期(0=週一…6=週日), 開始, 結束, 英文名, 中文名, 教練, 人數上限, 強度, 分類] */
const RAW = [
  // ---- 有氧教室 ----
  ['aero', 0, '08:00', '08:50', 'Aerial Yoga', '塑體空瑜', 'Kelly', 10, 'low', 'yoga'],
  ['aero', 0, '09:00', '09:50', 'Morning Yoga', '晨緩瑜珈', 'Kelly', 23, 'low', 'yoga'],
  ['aero', 0, '10:00', '10:50', 'Aerobic Dance', '舞曲有氧', '黃銀華', 20, 'beg', 'dance'],
  ['aero', 0, '11:00', '11:50', 'Step Training', '基礎階梯', '黃銀華', 10, 'beg', 'dance'],
  ['aero', 0, '13:00', '13:50', 'HIP-HOP Dance', '初階街舞', 'Han', 20, 'low', 'dance'],
  ['aero', 0, '14:00', '14:50', 'HIP-HOP Dance', '中階街舞', 'Han', 20, 'mid', 'dance'],
  ['aero', 0, '15:10', '16:00', 'Zumba', '尊巴有氧', '田八寶', 20, 'low', 'dance'],
  ['aero', 0, '18:00', '18:50', 'Aerial Yoga', '基礎空瑜', '淡藍', 10, 'low', 'yoga'],
  ['aero', 0, '19:00', '19:50', 'BODYCOMBAT', '戰鬥有氧', 'Rich', 23, 'mid', 'combat'],
  ['aero', 0, '20:00', '20:50', 'X55', '超能55', '阿豬', 11, 'mid', 'combat'],
  ['aero', 0, '21:00', '21:50', 'UBOUND', '活力躍蹦', '阿豬', 15, 'low', 'combat'],
  ['aero', 1, '09:00', '09:50', 'BODYPUMP', '槓鈴有氧', '勇証', 10, 'mid', 'strength'],
  ['aero', 1, '10:00', '10:50', 'BODYCOMBAT', '戰鬥有氧', '勇証', 23, 'mid', 'combat'],
  ['aero', 1, '11:00', '11:50', 'Stretching Yoga', '伸展瑜珈', '吳致誠', 23, 'low', 'yoga'],
  ['aero', 1, '13:10', '14:00', 'Suspension', '懸吊課｜炸裂肥油', '阿君', 15, 'beg', 'strength'],
  ['aero', 1, '14:10', '15:00', 'HIP-HOP Dance', '嘻哈街舞', '摩斯', 20, 'mid', 'dance'],
  ['aero', 1, '15:10', '16:00', 'Street Jazz', '街頭爵士', '摩斯', 20, 'mid', 'dance'],
  ['aero', 1, '18:00', '18:50', 'Aerial Yoga', '晚安空瑜', 'Megan', 10, 'beg', 'yoga'],
  ['aero', 1, '19:00', '19:50', 'UBOUND', '活力躍蹦', '花花', 15, 'mid', 'combat'],
  ['aero', 1, '20:00', '20:50', 'BODYPUMP', '槓鈴有氧', '光滑', 10, 'mid', 'strength'],
  ['aero', 1, '21:00', '21:50', 'BODYCOMBAT', '戰鬥有氧', '光滑', 23, 'mid', 'combat'],
  ['aero', 2, '09:00', '09:50', 'Steel Training', '激勁槓鈴', 'Nini', 10, 'mid', 'strength'],
  ['aero', 2, '10:00', '10:50', 'Party Dance', '派對有氧', '愛麗絲', 20, 'mid', 'dance'],
  ['aero', 2, '12:00', '12:50', 'Zumba', '尊巴有氧', 'Nicole', 20, 'mid', 'dance'],
  ['aero', 2, '13:00', '13:50', 'Soothing Yoga', '伸展瑜珈', 'Nicole', 23, 'mid', 'yoga'],
  ['aero', 2, '14:00', '14:50', 'Aerial Yoga', '美力空瑜', '柔柔', 10, 'beg', 'yoga'],
  ['aero', 2, '15:00', '15:50', 'Stretch Yoga', '舒展瑜珈', '柔柔', 23, 'low', 'yoga'],
  ['aero', 2, '18:00', '18:50', 'BODYCOMBAT', '戰鬥有氧', 'Apple', 23, 'mid', 'combat'],
  ['aero', 2, '19:00', '19:50', 'Stretching Yoga', '伸展瑜珈', '小蘭', 23, 'mid', 'yoga'],
  ['aero', 2, '20:00', '20:50', 'Steel Training', '激勁槓鈴', 'Nini', 10, 'mid', 'strength'],
  ['aero', 2, '21:00', '21:50', 'Suspension', '懸吊課｜輕鬆減脂班', '小范', 15, 'low', 'strength'],
  ['aero', 3, '09:00', '09:50', 'Aerial Yoga', '基礎空瑜', '淡藍', 10, 'low', 'yoga'],
  ['aero', 3, '10:00', '10:50', 'Hatha Yoga', '哈達瑜珈', '吳致誠', 23, 'low', 'yoga'],
  ['aero', 3, '11:00', '11:50', 'Stretching Yoga', '伸展瑜珈', '吳致誠', 23, 'mid', 'yoga'],
  ['aero', 3, '12:00', '12:50', 'MV Dancer', 'MV 有氧舞蹈', '摩登', 20, 'low', 'dance'],
  ['aero', 3, '13:00', '13:50', 'Mobile Yoga', '流動瑜珈', 'Megan', 23, 'beg', 'yoga'],
  ['aero', 3, '19:00', '19:50', 'M.A.T', '墊上核心', 'J', 20, 'low', 'strength'],
  ['aero', 3, '20:00', '20:50', 'Latin Jam', '拉丁街舞', '瑋瑋', 20, 'low', 'dance'],
  ['aero', 3, '21:00', '21:50', 'X55', '超能55', '瑋瑋', 11, 'mid', 'combat'],
  ['aero', 4, '09:00', '09:50', 'BODYCOMBAT', '戰鬥有氧', '蔡博文', 23, 'mid', 'combat'],
  ['aero', 4, '10:00', '10:50', 'Hip Hop', '嘻哈舞蹈', '阿泌', 23, 'low', 'dance'],
  ['aero', 4, '11:00', '11:50', 'Burning Jam', '燃脂街舞', '阿泌', 23, 'mid', 'dance'],
  ['aero', 4, '12:00', '12:50', 'HIP-HOP Dance', '中階街舞', 'Han', 20, 'mid', 'dance'],
  ['aero', 4, '14:10', '15:00', 'Suspension', '懸吊課｜基礎養成', 'Soul', 15, 'low', 'strength'],
  ['aero', 4, '15:10', '16:00', 'Strength Rehab', '輕肌力與修復', 'Soul', 15, 'beg', 'strength'],
  ['aero', 4, '18:00', '18:50', 'BODYCOMBAT', '戰鬥有氧', 'Vicky', 23, 'mid', 'combat'],
  ['aero', 4, '19:00', '19:50', 'Soothing Yoga', '紓壓瑜珈', 'J', 23, 'beg', 'yoga'],
  ['aero', 4, '20:00', '20:50', 'Aerial Yoga', '流暢空瑜', 'J', 10, 'beg', 'yoga'],
  ['aero', 5, '09:00', '09:50', 'X-fitness', '艾克斯派對', 'Elena', 23, 'mid', 'dance'],
  ['aero', 5, '10:00', '10:50', 'BODYCOMBAT', '戰鬥有氧', 'KS', 23, 'mid', 'combat'],
  ['aero', 5, '11:00', '11:50', 'Core Rhythm', '核心律動', 'KS', 20, 'low', 'strength'],
  ['aero', 5, '13:00', '13:50', 'Aerial Yoga', '流暢空瑜', 'J（暫代）', 10, 'beg', 'yoga'],
  ['aero', 5, '14:00', '14:50', 'Suspension', '懸吊課｜新手上路', '凱文', 15, 'low', 'strength'],
  ['aero', 5, '19:00', '19:50', 'Zumba', '尊巴有氧', '梅子', 20, 'mid', 'dance'],
  ['aero', 6, '09:00', '09:50', 'BODYCOMBAT', '戰鬥有氧', '壯壯', 23, 'mid', 'combat'],
  ['aero', 6, '10:00', '10:50', 'Steel Jump', '急速躍動', 'Ray', 15, 'mid', 'combat'],
  ['aero', 6, '14:00', '14:50', 'Aerial Yoga', '空中瑜珈', 'Robin', 10, 'beg', 'yoga'],
  ['aero', 6, '15:00', '15:50', 'Suspension', '懸吊課｜減脂塑成班', 'Robin', 15, 'low', 'strength'],
  ['aero', 6, '16:00', '16:50', 'Yin Yoga', '陰瑜珈', 'Robin', 23, 'low', 'yoga'],
  ['aero', 6, '19:00', '19:50', 'Stretching Yoga', '伸展瑜珈', 'Megan', 23, 'low', 'yoga'],
  ['aero', 6, '20:00', '20:50', 'Aerial Yoga', '晚安空瑜', 'Megan', 10, 'beg', 'yoga'],
  // ---- 飛輪教室 ----
  ['spin', 0, '19:00', '19:50', '超級飛輪車', '', '阿豬', 0, 'low', 'spin'],
  ['spin', 1, '14:10', '15:00', '午後騎乘', '', '阿君', 0, 'low', 'spin'],
  ['spin', 1, '19:00', '19:50', '悠活樂騎', '', 'Leo', 0, 'beg', 'spin'],
  ['spin', 1, '20:00', '20:50', '戰勝體脂肪', '', 'Leo', 0, 'beg', 'spin'],
  ['spin', 2, '10:00', '10:50', '來騎就瘦', '', 'Nini', 0, 'mid', 'spin'],
  ['spin', 2, '20:00', '20:50', '享瘦減脂飛輪', '', '小范', 0, 'low', 'spin'],
  ['spin', 3, '20:00', '20:50', 'POLAR 智能飛輪', '', '蘇旋風', 0, 'mid', 'spin'],
  ['spin', 4, '14:10', '15:00', '基礎飛輪', '', 'Baro', 0, 'low', 'spin'],
  ['spin', 4, '19:00', '19:50', '活力飆騎', '', 'Vicky', 0, 'low', 'spin'],
  ['spin', 5, '10:00', '10:50', 'K 歌甩油', '', 'KK', 0, 'beg', 'spin'],
  ['spin', 5, '11:00', '11:50', 'K 歌飛輪', '', 'KK', 0, 'beg', 'spin'],
  ['spin', 5, '18:00', '18:50', '韓式飛輪', '', '梅子', 0, 'low', 'spin'],
  ['spin', 6, '11:00', '11:50', '燃動騎旅', '', '小美', 0, 'low', 'spin'],
  // ---- 格鬥教室 ----
  ['mma', 1, '20:00', '20:50', '基礎翻滾', '', '旭寬', 0, 'beg', 'mma'],
  ['mma', 1, '21:00', '21:50', '基礎柔術', '', '旭寬', 0, 'beg', 'mma'],
  ['mma', 2, '20:00', '20:50', '基礎拳擊', '', '旭寬', 0, 'low', 'mma'],
  ['mma', 2, '21:00', '21:50', '基礎踢擊', '', '旭寬', 0, 'low', 'mma'],
  ['mma', 3, '09:00', '09:50', '雕塑壺鈴', '', '偉綱', 0, 'beg', 'kb'],
  ['mma', 3, '20:00', '20:50', '綜合體能訓練', '', '旭寬', 0, 'low', 'mma'],
  ['mma', 3, '21:00', '21:50', '綜合體能訓練', '', '旭寬', 0, 'low', 'mma'],
  ['mma', 6, '14:00', '14:50', '壺鈴基礎', '', '偉綱', 0, 'low', 'kb'],
  ['mma', 6, '15:00', '15:50', '壺鈴進階', '', '偉綱', 0, 'mid', 'kb'],
];

/* 2027 年 1 月：飛輪、格鬥兩間。來源＝官網「2027.1 林口館飛輪格鬥課表」（2026-12-29 貼出，同日逐格核對）。
 * 有氧教室那張當天還沒公布 → 不放、不猜，畫面會寫「有氧教室 1 月課表還沒公布」。 */
const RAW_2701 = [
  ['spin', 1, '14:10', '15:00', '午後騎乘', '', '阿君', 0, 'low', 'spin'],
  ['spin', 1, '19:00', '19:50', '悠活樂騎', '', 'Leo', 0, 'beg', 'spin'],
  ['spin', 1, '20:00', '20:50', '戰勝體脂肪', '', 'Leo', 0, 'beg', 'spin'],
  ['spin', 2, '19:00', '20:00', '來騎就瘦', '', '力維', 0, 'mid', 'spin'],
  ['spin', 2, '20:00', '20:50', '享瘦減脂飛輪', '', '小范', 0, 'low', 'spin'],
  ['spin', 3, '20:00', '20:50', 'POLAR 智能飛輪', '', '蘇旋風', 0, 'mid', 'spin'],
  ['spin', 4, '14:10', '15:00', '基礎飛輪', '', 'Baro', 0, 'low', 'spin'],
  ['spin', 4, '19:00', '19:50', '活力飆騎', '', 'Vicky', 0, 'low', 'spin'],
  ['spin', 5, '10:00', '10:50', 'K 歌甩油', '', 'KK', 0, 'beg', 'spin'],
  ['spin', 5, '11:00', '11:50', 'K 歌飛輪', '', 'KK', 0, 'beg', 'spin'],
  ['spin', 5, '18:00', '18:50', '韓式飛輪', '', '梅子', 0, 'low', 'spin'],
  ['spin', 6, '11:00', '11:50', '燃動騎旅', '', '小美', 0, 'low', 'spin'],
  ['mma', 1, '20:00', '20:50', '基礎翻滾', '', '旭寬', 0, 'beg', 'mma'],
  ['mma', 1, '21:00', '21:50', '基礎柔術', '', '旭寬', 0, 'beg', 'mma'],
  ['mma', 2, '20:00', '20:50', '基礎拳擊', '', '旭寬', 0, 'low', 'mma'],
  ['mma', 2, '21:00', '21:50', '基礎踢擊', '', '旭寬', 0, 'low', 'mma'],
  ['mma', 3, '09:00', '09:50', '雕塑壺鈴', '', '偉綱', 0, 'beg', 'kb'],
  ['mma', 3, '20:00', '20:50', '綜合體能訓練', '', '旭寬', 0, 'low', 'mma'],
  ['mma', 3, '21:00', '21:50', '綜合體能訓練', '', '旭寬', 0, 'low', 'mma'],
  ['mma', 6, '14:00', '14:50', '壺鈴基礎', '', '偉綱', 0, 'low', 'kb'],
  ['mma', 6, '15:00', '15:50', '壺鈴進階', '', '偉綱', 0, 'mid', 'kb'],
];

const mins = (a, b) => { const [h1, m1] = a.split(':').map(Number), [h2, m2] = b.split(':').map(Number); return h2 * 60 + m2 - (h1 * 60 + m1); };
export const FIELDS = ['studio', 'day', 'start', 'end', 'en', 'zh', 'coach', 'cap', 'intensity', 'cat'];
export const rowOf = a => Object.fromEntries(FIELDS.map((k, i) => [k, a[i]]));
/* 內建課表：月份 → 原始資料列。
 * ⚠ 2026-12 不能刪也不能改：分享連結只傳「和 2026-12 不同的部分」（lib/share.js），改了舊連結就解不開 */
export const BUILTIN = { '2026-12': RAW.map(rowOf), '2027-01': RAW_2701.map(rowOf) };
/* 資料列 → 畫面用的課程（加上 id、全名、分鐘數、對應肌群） */
export const toClass = r => ({ ...r, id: `${r.studio}-${r.day}-${r.start}`, name: r.zh ? `${r.en} ${r.zh}`.trim() : r.en, minutes: mins(r.start, r.end),
  muscles: MUSCLE_OVERRIDE[r.en] || (CLASS_CATS.find(c => c.k === r.cat) || CLASS_CATS[0]).muscles });

export const classKcal = (cat, intensity, minutes, weight) => {
  const c = CLASS_CATS.find(x => x.k === cat) || CLASS_CATS[0], i = INTENSITY.find(x => x.k === intensity) || INTENSITY[2];
  return Math.round(c.met * i.f * (weight || 65) * (minutes / 60));
};
