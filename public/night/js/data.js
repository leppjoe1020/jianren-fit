/* 噗啾夜市 Online — 共用資料：角色、道具、怪物、裝扮、街道、電腦玩家
   所有檔案都掛在 PJ 這個全域物件上，瀏覽器和 Node 伺服器共用同一份。 */
(function (G) {
'use strict';
const PJ = G.PJ = G.PJ || {};
PJ.VER = 3; PJ.REL = '2.0';

/* 世界尺寸 */
PJ.T = 30; PJ.COLS = 32; PJ.ROWS = 18; PJ.W = 960; PJ.H = 540;

/* 輸入位元 */
PJ.IN = { L: 1, R: 2, D: 4, J: 8, B: 16, P: 32, I: 64 };
/* 快捷外帶 1~6 格各占一個位元（第 7~12 位） */
PJ.HB = i => 128 << i; PJ.INM = 8191;

/* 能力值 1~5 對應的實際數字 */
PJ.SPD = [0, 2.5, 2.8, 3.1, 3.4, 3.75];
PJ.CDS = [0, 30, 26, 22, 18, 14];
PJ.RNG = [0, 122, 138, 156, 174, 194];
PJ.STR = [0, .85, 1, 1.18, 1.36, 1.6];      /* 力氣：被包住時掙脫的速度 */

/* 珍珠：開場就有、會自己補回來、撿了可以多存 */
PJ.PRL = { start: 3, max: 9, every: 480, pro: 5, proEvery: 300, tri: 4, triEvery: 390, revive: 2 };

/* 角色：台灣特有種動物，用手搖飲配料取名 */
PJ.CHARS = [
  { key: 'caramel', name: '焦糖', animal: '石虎', stall: '烤香腸攤', spd: 5, fire: 3, rng: 2, str: 2, trait: 'wall',
    traitName: '飛撲', traitDesc: '空中再按一次跳，往前撲一大段', col: '#f2a33a', deep: '#b8641a', line: '腳步最快，一撲就到你面前。' },
  { key: 'brown', name: '黑糖', animal: '台灣黑熊', stall: '黑糖粉粿攤', spd: 2, fire: 2, rng: 5, str: 5, trait: 'strong',
    traitName: '大力掙脫', traitDesc: '力氣最大，被包住很快就掙脫', col: '#8a5a3c', deep: '#4b2c1c', line: '走得慢，但奶泡吹得最遠。' },
  { key: 'butterfly', name: '蝶豆', animal: '台灣藍鵲', stall: '棉花糖攤', spd: 3, fire: 4, rng: 3, str: 2, trait: 'glide',
    traitName: '滑翔', traitDesc: '空中按住跳可以慢慢飄', col: '#4f8df0', deep: '#2450a8', line: '從天上飄下來，誰都抓不到。' },
  { key: 'plum', name: '梅子', animal: '梅花鹿', stall: '酸梅湯攤', spd: 4, fire: 3, rng: 3, str: 3, trait: 'high',
    traitName: '高跳', traitDesc: '一跳就上兩層樓', col: '#ef6f86', deep: '#b03a55', line: '能力平均，新手先選牠。' },
  { key: 'redbean', name: '紅豆', animal: '穿山甲', stall: '車輪餅攤', spd: 3, fire: 2, rng: 4, str: 2, trait: 'pearl',
    traitName: '珍珠達人', traitDesc: '開場 5 顆，補得快、滾得快', col: '#c8553d', deep: '#7c2a1e', line: '珍珠滾到哪，哪裡就清場。' },
  { key: 'matcha', name: '抹茶', animal: '莫氏樹蛙', stall: '地瓜球攤', spd: 3, fire: 5, rng: 1, str: 2, trait: 'double',
    traitName: '二段跳', traitDesc: '空中可以再跳一次', col: '#6cc04a', deep: '#357a27', line: '射程短，但吹泡快到像機關槍。' },
  { key: 'foam', name: '奶蓋', animal: '歐亞水獺', stall: '撈金魚攤', spd: 4, fire: 4, rng: 2, str: 3, trait: 'bounce',
    traitName: '踩泡高手', traitDesc: '踩奶泡彈得更高，泡泡也不會破', col: '#f4e3bf', deep: '#b0905a', line: '金門來的，把奶泡當樓梯走。',
    lock: { lv: 5, price: 600 } },
  { key: 'taro', name: '芋圓', animal: '大赤鼯鼠', stall: '豆花攤', spd: 3, fire: 3, rng: 4, str: 2, trait: 'slip',
    traitName: '溜得快', traitDesc: '重生和掙脫後的無敵時間加長', col: '#a884e0', deep: '#6443a6', line: '夜行性，收攤前最有精神。',
    lock: { lv: 12, price: 900 } },
  /* 闖關才會遇到的夥伴：越後面越強 */
  { key: 'berry', name: '草莓', animal: '台灣獼猴', stall: '糖葫蘆攤', spd: 4, fire: 4, rng: 3, str: 3, trait: 'tri', star: 3,
    traitName: '一把三顆', traitDesc: '一次丟出三顆珍珠，補得也快', col: '#f0413c', deep: '#9c1f22', line: '手腳最快，抓了就丟。',
    lock: { lv: 3, price: 500 } },
  { key: 'jelly', name: '仙草', animal: '長鬃山羊', stall: '燒仙草攤', spd: 4, fire: 3, rng: 4, str: 3, trait: 'stomp', star: 3,
    traitName: '岩羊踩踏', traitDesc: '跳得高，踩到誰的頭就包住誰', col: '#5a6a86', deep: '#333f55', line: '從山壁上跳下來，腳底下沒有好事。',
    lock: { lv: 8, price: 1000 } },
  { key: 'aiyu', name: '愛玉', animal: '綠蠵龜', stall: '檸檬愛玉攤', spd: 3, fire: 4, rng: 4, str: 3, trait: 'shell', star: 3,
    traitName: '硬殼', traitDesc: '開場有殼，破了 14 秒會再長一層', col: '#b4cf2c', deep: '#6f8415', line: '慢慢來，反正打不到。',
    lock: { lv: 10, price: 1200 } },
  { key: 'lychee', name: '荔枝', animal: '中華白海豚', stall: '海鹽冰棒攤', spd: 4, fire: 5, rng: 3, str: 4, trait: 'sonar', star: 4,
    traitName: '聲納', traitDesc: '一口氣吹兩顆，奶泡還會自己找人', col: '#ff8ad6', deep: '#b8468f', line: '從海口游過來逛夜市，肺活量驚人。',
    lock: { lv: 15, price: 1800 } },
  { key: 'mint', name: '薄荷', animal: '黃魚鴞', stall: '青草茶攤', spd: 4, fire: 4, rng: 4, str: 4, trait: 'flap', star: 4,
    traitName: '振翅', traitDesc: '空中多拍三次翅膀，搧回奶泡', col: '#3fd0c9', deep: '#1c7f7b', line: '越晚越有精神，就是不肯落地。',
    lock: { lv: 17, price: 2200 } },
  { key: 'grape', name: '葡萄', animal: '帝雉', stall: '套圈圈攤', spd: 5, fire: 4, rng: 4, str: 4, trait: 'rich', star: 4,
    traitName: '千元身價', traitDesc: '銅板加倍，每 8 秒送一樣道具', col: '#5b4be0', deep: '#33289a', line: '印在千元鈔上的那一位，走路有風。',
    lock: { lv: 20, price: 2800 } },
  { key: 'coco', name: '椰果', animal: '黑面琵鷺', stall: '椰子汁攤', spd: 4, fire: 5, rng: 5, str: 4, trait: 'pierce', star: 4,
    traitName: '長嘴穿透', traitDesc: '會滑翔，一顆奶泡能包兩個人', col: '#eef4fa', deep: '#8fa3b8', line: '嘴巴最長，吹出去的奶泡停不下來。',
    lock: { lv: 23, price: 3600 } },
  { key: 'gold', name: '金萱', animal: '台灣雲豹', stall: '傳說中的茶攤', spd: 5, fire: 5, rng: 5, str: 5, trait: 'cloud', star: 5,
    traitName: '騰雲', traitDesc: '飛撲兩次，撲到就包住；珍珠會爆炸', col: '#ffb400', deep: '#a86a00', line: '好久沒有人看過牠了。聽說收攤之後才會出現。',
    lock: { lv: 25, price: 0 } }
];
PJ.CHARS.forEach(c => { if (!c.star) c.star = 2; });
/* 闖過第幾關 → 誰會加入（lv = 已經闖過的關數） */
PJ.stageNo = i => ((i / 5) | 0) + 1 + '-' + (i % 5 + 1);
PJ.rewardAt = lv => PJ.CHARS.findIndex(c => c.lock && c.lock.lv === lv + 1);

/* 道具 */
PJ.IT = { COIN: 0, MILK: 1, STRAW: 2, TEA: 3, CHOP: 4, HAW: 5, PEARL: 6, SAUCE: 7, STINK: 8, ICE: 9, ROCKET: 10, MOCHI: 11, POKE: 12, MIC: 13, FOOD: 14, STAMP: 15 };
PJ.ITEMS = [
  { name: '銅板', desc: '存起來買帽子', w: 12 },
  { name: '木瓜牛奶', desc: '跑得飛快 8 秒', w: 10 },
  { name: '粗吸管', desc: '射程變長，可疊 3 層', w: 10 },
  { name: '冰紅茶', desc: '吹泡變快 8 秒', w: 10 },
  { name: '大雞排', desc: '幫你擋下一次攻擊', w: 8 },
  { name: '糖葫蘆', desc: '多一顆命，最多 5 顆', w: 4 },
  { name: '大珍珠', desc: '多兩顆珍珠，最多存 9 顆', w: 14 },
  { name: '辣椒醬', desc: '沿地面噴火，燙到會亂衝', w: 8, hold: 1 },
  { name: '臭豆腐', desc: '丟出臭雲，聞到左右顛倒', w: 8, hold: 1 },
  { name: '剉冰', desc: '丟出去爆開，凍住附近的人', w: 8, hold: 1 },
  { name: '沖天炮', desc: '會追人的火箭，炸開包住一片', w: 8, hold: 1 },
  { name: '麻糬', desc: '放在地上，踩到跳不起來', w: 7, hold: 1 },
  { name: '戳戳樂', desc: '戳一格，好壞看運氣', w: 9 },
  { name: '卡拉OK麥克風', desc: '一吼震飛周圍所有人', w: 6, hold: 1 },
  { name: '小吃', desc: '分數', w: 0 },
  { name: '集章', desc: '湊滿五味，下一關變成銅板雨', w: 0 }
];
PJ.FOODS = ['烤玉米', '蔥油餅', '地瓜球', '車輪餅', '芒果冰', '鹹酥雞', '魚丸湯', '蚵仔煎'];

/* 場上物件（珍珠、火焰、垃圾車…） */
PJ.TH = { PEARL: 1, FLAME: 2, STINK: 3, SNOW: 4, ROCKET: 5, MOCHI: 6, WARN: 7, TRUCK: 8, TRAIN: 9, CLAW: 10, INK: 11, SHARD: 12, WAVE: 13, BAG: 14, STEAM: 15, TENT: 16, CRACK: 17 };
/* 珍珠的種類（放在 h.a） */
PJ.PK = { NORMAL: 0, SMALL: 1, GOLD: 2 };

/* 會跑的小吃（怪物） */
PJ.MOBS = {
  1: { name: '臭豆腐丁', hw: 13, h: 26, sc: 200, desc: '慢慢走，會跳上平台' },
  2: { name: '小籠包', hw: 14, h: 24, sc: 250, desc: '一直跳，往你頭上落' },
  3: { name: '辣椒仔', hw: 11, h: 32, sc: 300, desc: '看到人就暴衝' },
  4: { name: '天燈鬼', hw: 14, h: 32, sc: 300, desc: '在空中彈來彈去' },
  5: { name: '剉冰怪', hw: 14, h: 30, sc: 300, desc: '丟冰塊凍住你' },
  6: { name: '魷魚串', hw: 13, h: 34, sc: 350, desc: '浮在半空吐墨汁' },
  7: { name: '香菜精', hw: 13, h: 28, sc: 250, desc: '撞破會變成兩隻小的' },
  8: { name: '小香菜', hw: 9, h: 18, sc: 150, desc: '跑得很快' },
  9: { name: '皮蛋', hw: 13, h: 24, sc: 300, desc: '滾來滾去停不下來' },
  10: { name: '茶葉蛋', hw: 14, h: 26, sc: 400, desc: '殼很硬，第一顆奶泡只會敲裂它' },
  11: { name: '棉花糖', hw: 15, h: 30, sc: 350, desc: '輕飄飄穿過平台，一路黏著你' },
  20: { name: '臭豆腐大王', hw: 46, h: 88, sc: 3000, boss: 1, desc: '跳起來震地板，還會丟臭雲' },
  21: { name: '蒸籠塔', hw: 42, h: 118, sc: 4000, boss: 1, desc: '噴蒸氣、丟小籠包' },
  22: { name: '烤魷魚船長', hw: 46, h: 84, sc: 5000, boss: 1, desc: '俯衝、噴墨、從地板伸觸手' },
  23: { name: '收攤車', hw: 78, h: 74, sc: 6000, boss: 1, desc: '聽到音樂就快跑' },
  24: { name: '特大杯珍奶', hw: 42, h: 116, sc: 8000, boss: 1, desc: '滾珍珠、噴奶茶，還會用吸管把你吸過去' }
};

/* 帽子（純裝飾） */
PJ.HATS = [
  { name: '不戴帽子', price: 0 },
  { name: '耶誕帽', price: 0 },
  { name: '斗笠', price: 80 },
  { name: '荷包蛋', price: 100 },
  { name: '廚師帽', price: 120 },
  { name: '西瓜皮安全帽', price: 160 },
  { name: '藍白拖', price: 200 },
  { name: '珍奶杯', price: 240 },
  { name: '小籠包', price: 260 },
  { name: '旺來', price: 320 },
  { name: '天燈', price: 360 },
  { name: '夜市王冠', price: 888 }
];

/* 外帶：帶進場的消耗品。編號 0 代表空格 */
PJ.BAG = [
  null,
  { key: 'pick', name: '牙籤', desc: '被包住時用，馬上戳破逃走', price: 40, trap: 1 },
  { key: 'haw', name: '糖葫蘆串', desc: '多一顆命，最多 5 顆', price: 120 },
  { key: 'chop', name: '雞排盾', desc: '幫你擋下一次攻擊', price: 60 },
  { key: 'milk', name: '外帶牛奶', desc: '跑得飛快 8 秒', price: 30 },
  { key: 'tea', name: '外帶紅茶', desc: '吹泡變快 8 秒', price: 30 },
  { key: 'pearl', name: '珍珠包', desc: '一次補 5 顆珍珠', price: 40 },
  { key: 'taxi', name: '小黃', desc: '叫車，瞬間換到最安全的位置', price: 50 },
  { key: 'coat', name: '輕便雨衣', desc: '10 秒不怕燙、冰、臭、黏', price: 45 },
  { key: 'crack', name: '鞭炮串', desc: '丟在腳邊，半秒後炸開包住旁邊的人', price: 80 },
  { key: 'dark', name: '跳電', desc: '全場停電 5 秒，只有你這隊看得清楚', price: 70 }
];
PJ.HBMAX = 6;

/* 五味集章（闖關用） */
PJ.FLAV = [['香', '#e0962e'], ['辣', '#e2432f'], ['酸', '#7fae2c'], ['甜', '#e76f9b'], ['鹹', '#3b8fc4']];

/* 名片背景與泡泡花樣（純裝飾） */
PJ.CARDS = [
  { name: '牛皮紙', price: 0 }, { name: '紅白帆布', price: 60 }, { name: '老磁磚', price: 90 }, { name: '天燈夜', price: 120 },
  { name: '海港藍', price: 120 }, { name: '霓虹燈', price: 180 }, { name: '大花布', price: 220 }, { name: '金箔', price: 500 }
];
PJ.SKINS = [
  { name: '原味', price: 0 }, { name: '愛心', price: 60 }, { name: '星星', price: 60 }, { name: '小花', price: 80 },
  { name: '肉球', price: 100 }, { name: '笑臉', price: 120 }, { name: '珍珠奶茶', price: 160 }, { name: '彩虹', price: 300 }
];

/* 街道（頻道）：決定電腦玩家的強度和攤位種類 */
PJ.STREETS = [
  { key: 'new', name: '新手巷', sub: '電腦放水，慢慢玩', bot: 0, lv: [1, 6], modes: ['vs', 'vs', 'team', 'adv'], col: '#2a9d8f' },
  { key: 'hot', name: '熱鬧街', sub: '什麼攤位都有', bot: 1, lv: [5, 18], modes: ['vs', 'team', 'vs', 'team', 'adv', 'surv'], col: '#e24a3f' },
  { key: 'pro', name: '高手擂台', sub: '電腦會反彈、會搶救', bot: 2, lv: [16, 45], modes: ['vs', 'team', 'vs', 'team'], col: '#7a4bb0' },
  { key: 'quest', name: '闖關碼頭', sub: '抓小吃、打魔王、找夥伴', bot: 2, lv: [3, 24], modes: ['adv', 'adv', 'surv', 'adv'], col: '#d98a1f' }
];
PJ.MODEN = { vs: '亂鬥', team: '組隊', adv: '闖關', surv: '生存' };

/* 等級稱號 */
PJ.RANKS = ['學徒', '推車小販', '路邊攤主', '人氣小攤', '排隊名攤', '夜市招牌', '街頭傳奇', '夜市之光', '總舖師', '噗啾之神'];
PJ.levelOf = xp => { let l = 1, need = 300, x = xp; while (x >= need && l < 99) { x -= need; l++; need = 300 + (l - 1) * 120; } return { lv: l, cur: x, need, rank: PJ.RANKS[Math.min(PJ.RANKS.length - 1, ((l - 1) / 3) | 0)] }; };

/* 玩家座位顏色 */
PJ.SEATC = ['#ff5a5f', '#2f9bff', '#ffc21a', '#35c06a', '#c06bff', '#ff8a2b'];
PJ.TEAMC = ['#ff5a5f', '#2f9bff'];
PJ.TEAMN = ['紅隊', '藍隊'];

/* 快速喊話 */
PJ.SHOUTS = ['啾！', '救我！', '哈哈哈', '來啊！', '讚啦', '等等我', '歹勢', '再一場'];

PJ.TIPS = [
  '背對奶泡，背後的鍋蓋會把它彈回去，還會變成你的。',
  '被包住就狂按任何按鍵，越快越早掙脫。',
  '隊友被包住了？撞破他，不扣命。',
  '左右兩邊是通的，從右邊走出去會從左邊出來。',
  '珍珠會自己補回來，別捨不得丟。',
  '珍珠擋不住，看到滾過來就跳。',
  '珍珠會繞場一圈，小心從背後滾回來。',
  '一整排奶泡會連鎖爆開，旁邊被包住的人也會一起破。',
  '踩在奶泡上按住跳，可以彈到更高的地方。',
  '聽到《給愛麗絲》就快換一層樓。',
  '命沒了會變成小燈籠，還是可以吹風搗亂。',
  '兩個人面對面吹，奶泡會在中間互相抵銷。',
  '沖天炮炸到已經被包住的人，會直接噗啾。',
  '魔王要先吹滿奶泡包起來，再撞破。',
  '石虎會飛撲，藍鵲可以滑翔，樹蛙能跳兩次。',
  '闖關到特定的關卡，會有更厲害的夥伴加入。',
  '茶葉蛋要包兩次：第一次敲殼，第二次才包得住。',
  '外帶包最多放 6 樣，比賽中按 1 到 6 就能用。',
  '帶一根牙籤，被包住的時候可以救自己一命。',
  '闖關湊滿香、辣、酸、甜、鹹五個章，下一關會下銅板雨。'
];

if (typeof module !== 'undefined' && module.exports) module.exports = PJ;
})(typeof window !== 'undefined' ? window : globalThis);
