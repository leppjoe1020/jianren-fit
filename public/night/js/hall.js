/* 噗啾夜市 Online — 大廳
   HallSim  電腦玩家的大廳：自己開攤、進出、開打、聊天，讓一個人玩也不冷清。
            介面上一律標示「電腦」，不會冒充真人。
   真人的房間和聊天由 main.js 併進來（私人伺服器或 Claude 頁面），永遠排在前面。 */
(function (G) {
'use strict';
const PJ = G.PJ = G.PJ || {};
const R = n => Math.random() * n | 0, pick = a => a[R(a.length)];

const NAMES = ['半糖去冰', '加辣謝謝', '不要香菜', '老闆加蛋', '排隊王', '夜貓子', '豆花妹', '炸物組長', '關東煮', '滷味阿姨', '麻辣鍋底', '燒仙草', '芋泥球', '愛吃鬼', '阿宏伯', '巷口第一', '宵夜隊長', '三分熟', '椒鹽九層塔', '大腸包小腸', '紅茶牛奶', '糖葫蘆控', '小籠湯包', '撈魚高手', '套圈圈', '攤車阿弟', '地瓜球球', '鹽酥龍珠', '涼麵加醋', '綠豆沙', '烤魷魚腳', '花生捲', '麻糬寶寶', '青草茶', '蚵仔不要', '米血糕', '彈珠汽水', '月亮蝦餅'];
const TITLES = {
  vs: ['來打一場', '輸的請喝珍奶', '新手友善', '宵夜前熱身', '練反彈', '隨便打打', '歡迎路過', '打完去睡覺', '珍珠滿天飛', '收攤前最後一場'],
  team: ['缺一個隊友', '紅隊缺人', '會救人的來', '三打三', '隊友互相罩', '不拋棄不放棄', '團結吃宵夜'],
  adv: ['抓小吃囉', '今天要破第三章', '魔王很硬', '缺一個打魔王', '湊五味中', '慢慢闖不急', '求罩'],
  surv: ['看能撐幾波', '撐到天亮', '破紀錄', '一波接一波']
};
const TALK = {
  idle: ['有人要打嗎', '剛剛那顆珍珠太扯了', '背對真的可以彈回去耶', '新手請教，珍珠怎麼丟', '珍珠按 C 就好', '左邊走出去會從右邊回來耶', '珍珠會自己補，多丟幾顆', '剛剛那顆珍珠繞一圈打到我', '聽說山上有雲豹', '白海豚的泡泡會追人', '溫泉鄉踩蒸氣直接上二樓', '夾娃娃機那張好煩', '我被垃圾車撞三次…', '垃圾車來就換一層', '外帶記得帶牙籤', '湊滿五味會下銅板雨', '今天手氣不錯', '剛升級！', '肚子餓了', '等等要去倒垃圾', '晚安各位', '沖天炮會自己追人', '踩泡泡可以跳更高', '有人要組隊嗎', '大雞排救了我', '魔王要先吹滿泡泡', '誰把燈關了啦', '我選樹蛙，會跳兩次', '藍鵲可以用飄的', '戳戳樂又摃龜', '再一場就好'],
  open: ['開攤囉，自己找位子坐', '攤位開好了，缺人', '來來來，馬上開打', '有位子有位子'],
  room: ['準備好了', '開始吧', '手下留情', '這張我熟', '等我一下喔', '這場認真了', '老闆，可以開始了', '先說好，輸了不准哭'],
  win: ['好險', '再一場！', '讚啦', '運氣運氣', '這場精彩'], lose: ['可惡…', '再來', '剛剛手滑', '我沒看到珍珠', '下一場討回來'],
  hi: ['安安～', '嗨！', '你好～', '哈囉，打一場？', '晚上好'], come: ['開攤我就去', '＋1', '我來！', '等我這場打完', '算我一個'], q: ['圖鑑裡都有寫喔', '多打幾場就會了', '先去練功房玩一次教學', '背對、珍珠、狂按，學會這三個就夠了'], bye: ['掰掰', '下次再打', '晚安～']
};
PJ.TALK = TALK;
/* 每條街的電腦會用哪些角色：越後面的街越強 */
const UPTO = n => Array.from({ length: n }, (_, i) => i), CAST = [UPTO(6), UPTO(10), UPTO(16), UPTO(12)];

PJ.HallSim = class {
  constructor(k) {
    this.k = k; this.st = PJ.STREETS[k]; this.log = []; this.people = []; this.rooms = []; this.no = 100 + R(60); this.talk = 3; this.mine = 0; this.onsay = null;
    this.pool = NAMES.slice().sort(() => Math.random() - .5); const n = 23 + R(5); for (let i = 0; i < n; i++) this.enter();
    const want = 5 + R(2); for (let i = 0; i < want; i++) { const r = this.open(); if (!r) break; const m = 1 + R(r.max - (i < 3 ? 1 : 0)); for (let q = 1; q < m; q++) this.sit(r); if (r.seats.length > 1 && i > 2 && Math.random() < .6) { r.st = 'play'; r.t = 20 + R(80); } }
  }
  enter() { if (!this.pool.length) return null; const s = this.st, p = { id: 'n' + (PJ.HallSim.n = (PJ.HallSim.n || 0) + 1), name: this.pool.pop(), ch: CAST[this.k][R(CAST[this.k].length)], hat: Math.random() < .6 ? 1 + R(PJ.HATS.length - 1) : 0, bg: Math.random() < .55 ? R(PJ.CARDS.length) : 0, sk: Math.random() < .4 ? R(PJ.SKINS.length) : 0, lv: s.lv[0] + R(s.lv[1] - s.lv[0] + 1), at: 0, bot: 1 }; this.people.push(p); return p; }
  exit(p) { this.people = this.people.filter(q => q !== p); this.pool.unshift(p.name); }
  free() { const f = this.people.filter(p => !p.at); return f.length ? pick(f) : null; }
  room(no) { return this.rooms.find(r => r.no === no); }
  man(id) { return this.people.find(p => p.id === id); }
  open() {
    const h = this.free(); if (!h) return null; const mode = pick(this.st.modes); this.no++;
    const r = { no: this.no, title: pick(TITLES[mode]), mode, map: Math.random() < .25 ? 'rand' : 'v' + R(PJ.VS.length), lv: R(this.k === 3 ? 23 : 11), rule: mode === 'vs' && Math.random() < .25 ? 'score' : 'stock', items: Math.random() < .2 ? 2 : 1, host: h.id, seats: [h.id], max: mode === 'adv' || mode === 'surv' ? 2 + R(3) : mode === 'team' ? (Math.random() < .5 ? 4 : 6) : 4 + R(3), st: 'wait', t: 0, age: 0, lock: 0, bot: 1 };
    h.at = r.no; this.rooms.unshift(r); if (Math.random() < .5) this.say(h, pick(TALK.open)); return r;
  }
  sit(r) { const p = this.free(); if (!p || r.seats.length >= r.max) return null; p.at = r.no; r.seats.push(p.id); return p; }
  stand(r, id) { const p = this.man(id); if (p) p.at = 0; r.seats = r.seats.filter(x => x !== id); if (r.host === id) r.host = r.seats[0] || ''; return p; }
  say(p, s) { const m = { n: p.name, s, bot: 1, id: p.id }; this.push(m); return m; }
  push(m) { this.log.push(m); if (this.log.length > 60) this.log.shift(); if (this.onsay) this.onsay(m); }
  /* 一秒一次 */
  step() {
    let ch = false;
    for (const r of this.rooms.slice()) {
      if (r.no === this.mine) continue; r.age++;
      if (r.st === 'play') { if (--r.t <= 0) { r.st = 'wait'; r.age = 0; ch = true; for (const id of r.seats.slice()) if (id !== r.host && Math.random() < .3) this.stand(r, id); } continue; }
      if (r.seats.length < r.max && Math.random() < .2) { if (this.sit(r)) ch = true; }
      const min = r.mode === 'adv' || r.mode === 'surv' ? 1 : r.mode === 'team' ? 4 : 2;
      if (r.age > 9 && r.seats.length >= min && (r.seats.length >= r.max || r.age > 24) && Math.random() < .3) { r.st = 'play'; r.t = 40 + R(80); ch = true; }
      else if (r.age > 40 && Math.random() < .06) { for (const id of r.seats.slice()) this.stand(r, id); this.rooms = this.rooms.filter(q => q !== r); ch = true; }
    }
    if (this.rooms.length < 6 && Math.random() < .16) { if (this.open()) ch = true; }
    if (Math.random() < .06 && this.people.length < 30) { if (this.enter()) ch = true; }
    if (Math.random() < .035) { const p = this.free(); if (p && this.people.length > 20) { if (Math.random() < .3) this.say(p, pick(TALK.bye)); this.exit(p); ch = true; } }
    if (--this.talk <= 0) { this.talk = 6 + R(9); const p = this.free(); if (p) this.say(p, pick(TALK.idle)); }
    return ch;
  }
  /* 玩家在大廳說話：挑一個電腦玩家回應 */
  hear(s) {
    const k = /安|嗨|你好|哈囉|hi|hello|早/i.test(s) ? 'hi' : /打|來|組|缺|一起|開攤|玩/.test(s) ? 'come' : /怎麼|如何|請問|請教|？|\?/.test(s) ? 'q' : /掰|晚安|bye/i.test(s) ? 'bye' : ''; if (!k) return;
    const n = k === 'come' || k === 'hi' ? 1 + R(2) : 1; for (let i = 0; i < n; i++) setTimeout(() => { const p = this.free(); if (p) this.say(p, pick(TALK[k])); }, 900 + i * 1300 + R(900));
  }
  close() { this.onsay = null; }
};

if (typeof module !== 'undefined' && module.exports) module.exports = PJ;
})(typeof window !== 'undefined' ? window : globalThis);
