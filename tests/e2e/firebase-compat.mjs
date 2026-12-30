/* 合併前檢查：現有使用者的 Firestore 資料在新版會不會少、會不會變；安全規則還沒更新時能不能照常用；退回舊版還能不能讀。
 * 用 Firebase 替身，不連正式資料庫。用法：npm run test:compat；加 OLD_DIST=舊版打包資料夾 會多驗「新版寫完、退回舊版」 */
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import assert from 'node:assert/strict';
import { chromium } from 'playwright-core'; import { META } from '../../src/engine/meta.js';
const NEW = process.env.OUT_DIR, OLD = process.env.OLD_DIST;
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };
/* 同一個網址先後提供舊版與新版，瀏覽器裡的資料才會是同一份（和正式站換版一樣） */
let dir = NEW; const srv = await new Promise(r => { const s = http.createServer((q, w) => fs.readFile(path.join(dir, q.url === '/' ? 'index.html' : q.url.split('?')[0]), (e, b) => { w.writeHead(e ? 404 : 200, { 'content-type': MIME[path.extname(q.url)] || 'text/html; charset=utf-8', 'cache-control': 'no-store' }); w.end(b); })).listen(0, '127.0.0.1', () => r(s)); }), base = `http://127.0.0.1:${srv.address().port}/`;
const chrome = [process.env.CHROME, '/usr/bin/google-chrome'].find(p => p && fs.existsSync(p)), browser = await chromium.launch({ executablePath: chrome, args: ['--no-sandbox'] });
const TABS = ['overview', 'food', 'chest', 'back', 'legs', 'shoulders', 'core', 'biceps', 'triceps', 'kettlebell', 'cardio', 'classes'];
const U = 'users/U1';
/* 照 main 分支現行程式會寫出的格式 */
const OLDDATA = () => {
  const d = { [U]: { displayName: '老用戶', email: 'old@example.com', provider: 'password', gender: 'male', weeklyGoal: 5, showOnBoard: true, countExercise: false, createdAt: 1, body: { sex: 'male', age: 41, height: 176, weight: 78.5, activity: 'moderate', goal: 'cut' }, nutrition: { kcal: 2100, protein: 150, carbs: 200, fat: 60 } },
    [`${U}/schedule/current`]: { template: null, days: { mon: ['chest', 'biceps'], tue: [], wed: ['back', 'triceps'], thu: ['cardio'], fri: ['legs', 'core'], sat: ['classes'], sun: [] }, notes: { mon: '我的胸日', tue: '', wed: '背', thu: '', fri: '腿', sat: '', sun: '' }, updatedAt: 5 },
    [`${U}/prefs/food`]: { favorites: [{ id: 'c_1', cat: '自訂', name: '媽媽的便當', serving: '1 份', kcal: 700, protein: 35, carbs: 80, fat: 22 }], recent: [] },
    [`${U}/lifts/bench`]: { entries: [['2026-12-21', 70, 6], ['2026-12-14', 70, 7], ['2026-12-07', 67.5, 8]].map(([date, kg, reps]) => ({ date, kg, reps, updatedAt: 1 })) }, [`${U}/lifts/squat`]: { entries: [{ date: '2026-12-18', kg: 90, reps: 8, updatedAt: 1 }] }, [`${U}/lifts/push-up`]: { entries: [{ date: '2026-12-10', kg: 0, reps: 25, updatedAt: 1 }] }, [`${U}/lifts/incline-walk`]: { entries: [{ date: '2026-12-17', kg: 30, reps: 12, updatedAt: 1 }] },
    [`${U}/meals/2026-12-23`]: { date: '2026-12-23', items: [{ id: 'm', foodId: 'x', name: '雞胸便當', serving: '1 份', qty: 1, meal: 'lunch', kcal: 650, protein: 42, carbs: 75, fat: 18, ts: 1 }], exercise: [{ id: 'e', name: '慢跑（約 8 km/h）', minutes: 40, kcal: 400 }], water: 1500, updatedAt: 1 },
    [`${U}/classlog/2026-12-20`]: { date: '2026-12-20', items: [{ id: 'c1', classId: 'aero-6-09:00', name: 'BODYCOMBAT 戰鬥有氧', cat: 'combat', studio: 'aero', intensity: 'mid', minutes: 50, kcal: 480, coach: '壯壯', time: '09:00–09:50', note: '流好多汗', ts: 1 }], updatedAt: 1 },
    'leaderboard/U1': { displayName: '老用戶', days: 24, weekDays: 2, weekKey: '2026-12-21', lastDate: '2026-12-22', updatedAt: 1 }, 'leaderboard/U2': { displayName: '夥伴', days: 40, weekDays: 3, weekKey: '2026-12-21', lastDate: '2026-12-23', updatedAt: 1 } };
  let n = 0; for (let i = 1; n < 24; i += 1 + (i % 3)) { const x = new Date(Date.UTC(2026, 11, 23 - i)).toISOString().slice(0, 10); d[`${U}/checkins/${x}`] = { date: x, muscles: [['chest', 'biceps'], ['back', 'triceps'], ['legs', 'core']][n % 3], note: n % 4 ? '' : '狀態極佳', createdAt: 1, updatedAt: 1 }; n++; }
  return d;
};
let n = 0, failed = 0;
async function open(o = {}) {
  dir = o.dir || NEW; const ctx = o.ctx || await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'zh-TW', timezoneId: 'Asia/Taipei', reducedMotion: 'reduce' });
  if (!o.ctx) { await ctx.route(/googleapis|gstatic/, r => r.abort()); await ctx.addInitScript(s => { if (!localStorage.__fs) for (const [k, v] of Object.entries(s)) localStorage.setItem(k, JSON.stringify(v)); }, { __fs: o.data || OLDDATA(), __auth: o.anon ? null : { uid: 'U1', email: 'old@example.com', displayName: '老用戶' }, __rules: o.rules || 'old', __offline: o.offline || '', __writes: [], __denied: [] }); }
  const p = await ctx.newPage(); await p.clock.install({ time: new Date(o.now || '2026-12-24T18:00:00+08:00') }); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); p.ctx = ctx;
  await p.goto(base); await p.waitForTimeout(700); return p;
}
const fsOf = p => p.evaluate(() => JSON.parse(localStorage.__fs)), wr = p => p.evaluate(() => JSON.parse(localStorage.__writes)), noStamp = o => JSON.parse(JSON.stringify(o, (k, v) => (k === 'updatedAt' ? undefined : v)));
async function t(name, fn) { n++; try { await fn(); console.log('✓', name); } catch (e) { failed++; console.log('✗', name, '\n   ', String(e.message).split('\n').slice(0, 14).join('\n    ')); } }
const same = (a, b, skip = []) => { for (const k of Object.keys(a)) if (!skip.includes(k)) assert.deepEqual(b[k], a[k], `${k} 被改了`); };

await t('舊規則：打開新版、逛完每一頁，所有舊資料一個字都沒變', async () => {
  const before = OLDDATA(), p = await open(); for (const x of TABS) { await p.evaluate(h => { location.hash = h; }, x); await p.waitForTimeout(150); }
  const after = await fsOf(p); same(before, after, ['leaderboard/U1']); assert.deepEqual(Object.keys(after).sort(), Object.keys(before).sort(), '多了或少了文件'); assert.deepEqual([...new Set(await wr(p))], ['leaderboard/U1']); assert.equal(after['leaderboard/U1'].days, 24); assert.deepEqual(p.errs, []); await p.ctx.close();
});
await t('舊規則：打卡天數、自訂排程、體重、營養目標都照原樣顯示', async () => {
  const p = await open(); assert.equal(await p.getByLabel('週一主題').inputValue(), '我的胸日'); assert(await p.getByText('自訂排程').count()); await p.getByRole('button', { name: '查看歷史痕跡' }).click(); assert(await p.getByRole('dialog').getByText('狀態極佳').count() >= 1); await p.keyboard.press('Escape');
  await p.getByRole('button', { name: '老', exact: true }).click(); await p.getByRole('button', { name: /設定（TDEE/ }).click(); assert.equal(await p.getByLabel('體重（kg）').inputValue(), '78.5'); assert.equal(await p.getByLabel('熱量（kcal）').inputValue(), '2100'); assert.equal(await p.getByLabel(/將運動消耗計入/).isChecked(), false); assert.deepEqual(p.errs, []); await p.ctx.close();
});
await t('舊規則：處方、記錄、打卡都能用；只多了新的一筆，舊紀錄完整保留', async () => {
  const before = OLDDATA(), p = await open({ now: '2026-12-25T18:00:00+08:00' }); assert(await p.locator('[data-rx]').count() >= 2, '沒有處方'); const id = await p.locator('[data-item]').first().getAttribute('data-item');
  await p.getByRole('button', { name: /^記錄 / }).first().click(); await p.locator('[data-logger]').getByRole('button', { name: /存/ }).click(); await p.waitForTimeout(400); await p.getByRole('button', { name: /練完了，打卡/ }).click(); await p.waitForTimeout(400); await p.getByRole('button', { name: '今天沒力' }).click(); await p.waitForTimeout(200);
  const after = await fsOf(p), key = `${U}/lifts/${id}`; same(before, after, ['leaderboard/U1', key]); const old = (before[key] || { entries: [] }).entries; assert.equal(after[key].entries.length, old.length + 1); assert.deepEqual(after[key].entries.slice(1), old); assert.equal(after[key].entries[0].date, '2026-12-25'); assert(after[`${U}/checkins/2026-12-25`]); assert.equal(after['leaderboard/U1'].days, 25);
  assert.deepEqual(Object.keys(after).filter(k => !before[k]).sort(), [`${U}/checkins/2026-12-25`, ...(before[key] ? [] : [key]), `${U}/prefs/coach`].sort()); assert.deepEqual(p.errs, []);
  if (OLD) { const q = await open({ ctx: p.ctx, dir: OLD, now: '2026-12-25T20:00:00+08:00' }); assert.notEqual(await q.evaluate(() => [...document.scripts].map(x => x.src).join()), await p.evaluate(() => [...document.scripts].map(x => x.src).join()), '這不是舊版'); for (const x of TABS) { await q.evaluate(h => { location.hash = h; }, x); await q.waitForTimeout(120); } const G = id === 'home-pullup' ? 'cardio' : META[id].g; await q.evaluate(h => { location.hash = h; }, G); await q.waitForTimeout(200); assert(await q.locator('#ex-' + id).getByText('12/25').count() > 0, `舊版的 ${id} 看不到 12/25 的新紀錄`); assert.deepEqual(q.errs, [], '退回舊版後出錯'); const back = await fsOf(q); same(after, back, ['leaderboard/U1']); console.log('    （退回舊版：新紀錄讀得到、每一頁正常）'); }
  await p.ctx.close();
});
await t('從沒存過排程、但有紀錄的人：預設排程和原來一樣（男 5 練、女 4 練），只多一句建議', async () => {
  for (const [g, tpl] of [['male', '胸＋三頭'], ['female', '臀＋腿後側鏈']]) { const d = OLDDATA(); delete d[`${U}/schedule/current`]; d[U].gender = g; const p = await open({ data: d }); assert.equal(await p.getByLabel('週一主題').inputValue(), tpl); assert.equal(await p.getByLabel('週四主題').inputValue(), g === 'male' ? '休息／低強度有氧' : '臀＋股四頭'); assert.equal((await fsOf(p))[`${U}/schedule/current`], undefined); await p.ctx.close(); }
});
await t('全新帳號：預設 3 練；記第一筆之後範本不會突然跳掉', async () => {
  const d = { [U]: { displayName: '新人', email: 'n@example.com', provider: 'password', gender: 'male', weeklyGoal: 5, showOnBoard: true, createdAt: 1 } }, p = await open({ data: d }); assert.match(await p.getByLabel('週一主題').inputValue(), /全身 A/); await p.getByRole('button', { name: /^記錄 / }).first().click(); await p.locator('[data-logger]').getByRole('button', { name: /存/ }).click(); await p.waitForTimeout(400); assert.match(await p.getByLabel('週一主題').inputValue(), /全身 A/); await p.reload(); await p.waitForTimeout(700); assert.match(await p.getByLabel('週一主題').inputValue(), /全身 A/); await p.ctx.close();
});
await t('網路讀不到紀錄：不拿空白資料開處方，也不會把舊資料蓋掉', async () => {
  const before = OLDDATA(), p = await open({ offline: 'lifts|schedule' }); assert(await p.getByText('紀錄沒讀到').count()); assert.equal(await p.locator('[data-rx]').count(), 0); await p.getByLabel('週一主題').fill('亂改'); await p.waitForTimeout(200); same(before, await fsOf(p), ['leaderboard/U1']);
  await p.evaluate(() => localStorage.setItem('__offline', '""')); await p.getByRole('button', { name: '再讀一次' }).click(); await p.waitForTimeout(500); assert.equal(await p.getByLabel('週一主題').inputValue(), '我的胸日'); await p.ctx.close();
});
await t('飲食讀不到時，不會用空白的一天蓋掉原本那天', async () => { const before = OLDDATA(); before[`${U}/meals/2026-12-24`] = { date: '2026-12-24', items: [{ id: 'k', name: '早餐', serving: '1', qty: 1, meal: 'breakfast', kcal: 300, protein: 10, carbs: 40, fat: 9 }], exercise: [], water: 500 }; const p = await open({ data: before, offline: 'meals' }); await p.evaluate(() => { location.hash = 'food'; }); await p.waitForTimeout(200); await p.getByRole('button', { name: '＋250 ml' }).click(); await p.waitForTimeout(300); assert.deepEqual((await fsOf(p))[`${U}/meals/2026-12-24`], before[`${U}/meals/2026-12-24`]); await p.ctx.close(); });
const paste = '有氧|五|18:00|18:50|BODYCOMBAT|戰鬥有氧|Vicky|23|中\n飛輪|六|19:00|19:50|活力飆騎||KK||低';
const update = async p => { await p.evaluate(() => { location.hash = 'classes'; }); await p.waitForTimeout(300); await p.getByRole('button', { name: /更新 2027 年 1 月課表/ }).click(); await p.getByLabel('貼上課表文字').fill(paste); await p.getByRole('button', { name: '讀取並校對' }).click(); await p.waitForTimeout(150); };
await t('舊規則：更新課表會存成自己的，並說明只有自己看得到', async () => { const p = await open({ now: '2027-01-01T10:00:00+08:00' }); await update(p); await p.getByRole('button', { name: /儲存 2027 年 1 月課表/ }).click(); await p.waitForTimeout(400); assert(await p.getByText(/只有你看得到/).count()); const f = await fsOf(p); const R = f[`${U}/prefs/timetable_2027-01`].rows; assert.equal(R.filter(r => r.studio !== 'mma').length, 2); assert.equal(R.filter(r => r.studio === 'mma').length, 9, '沒貼到的格鬥教室沿用內建'); assert.equal(f['timetables/2027-01'], undefined); await p.getByRole('button', { name: '完成' }).click(); assert(await p.getByText('BODYCOMBAT').count()); await p.ctx.close(); });
await t('新規則＋管理員：課表更新給所有人，沒登入的訪客也看得到', async () => { const d = OLDDATA(); d['admins/U1'] = { ok: true }; const p = await open({ data: d, rules: 'new', now: '2027-01-01T10:00:00+08:00' }); await update(p); await p.getByRole('button', { name: /儲存 2027 年 1 月課表/ }).click(); await p.waitForTimeout(400); const f = await fsOf(p); assert.equal(f['timetables/2027-01'].rows.length, 11); same(d, f, ['leaderboard/U1']); await p.ctx.close(); const q = await open({ data: f, rules: 'new', anon: true, now: '2027-01-01T10:00:00+08:00' }); await q.evaluate(() => { location.hash = 'classes'; }); await q.waitForTimeout(500); assert(await q.getByText('BODYCOMBAT').count()); await q.ctx.close(); });
await t('新規則、但不是管理員：不能改共用課表，只會存成自己的', async () => { const p = await open({ rules: 'new', now: '2027-01-01T10:00:00+08:00' }); await update(p); await p.getByRole('button', { name: /儲存 2027 年 1 月課表/ }).click(); await p.waitForTimeout(400); assert(await p.getByText('U1', { exact: true }).count()); const f = await fsOf(p); assert.equal(f['timetables/2027-01'], undefined); assert(f[`${U}/prefs/timetable_2027-01`]); await p.ctx.close(); });
await t('練到一半沒訊號：照樣存、重新整理還在、有提示；恢復後自動上傳，舊紀錄不少', async () => {
  const before = OLDDATA(), p = await open({ now: '2026-12-25T18:00:00+08:00' }); const off = v => p.evaluate(x => localStorage.setItem('__offline', JSON.stringify(x)), v); await off('.'); const id = await p.locator('[data-item]').first().getAttribute('data-item');
  await p.getByRole('button', { name: /^記錄 / }).first().click(); await p.locator('[data-logger]').getByRole('button', { name: /存/ }).click(); await p.waitForTimeout(400); assert(await p.getByText(/今天做了/).count()); assert(await p.getByText(/筆已存在這支手機/).count()); same(before, await fsOf(p), ['leaderboard/U1']);
  await p.reload(); await p.waitForTimeout(700); assert(await p.getByText(/今天做了/).count(), '重新整理後不見了'); assert.equal(await p.getByText('紀錄沒讀到').count(), 0);
  await off(''); await p.evaluate(() => window.dispatchEvent(new Event('online'))); await p.waitForTimeout(900); const f = await fsOf(p), k = `${U}/lifts/${id}`, old = (before[k] || { entries: [] }).entries; same(before, f, ['leaderboard/U1', k]); assert.equal(f[k].entries[0].date, '2026-12-25'); assert.deepEqual(f[k].entries.slice(1), old); assert.equal(await p.locator('[data-sync]').count(), 0); assert.deepEqual(p.errs, []); await p.ctx.close();
});
await browser.close(); srv.close(); console.log(`\n${n} 項，${n - failed} 通過，${failed} 失敗`); process.exit(failed ? 1 : 0);
