import { BASE, TAGS, SRC, PH, PR } from './data.js';
{
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const IC = { cal: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>', yen: '<circle cx="12" cy="12" r="9"/><path d="M8.5 7.5l3.5 5 3.5-5M12 12.500v5M9 13h6M9 15.500h6"/>', map: '<path d="M12 21s7-6.500 7-12a7 7 0 10-14 0c0 5.500 7 12 7 12z"/><circle cx="12" cy="9" r="2.500"/>', chk: '<rect x="4" y="4" width="16" height="17" rx="3"/><path d="M8 12.500l3 3 5-6M9 2.500h6v3H9z"/>', fly: '<path d="M21 3L3 10.500l6.500 3L12.500 21z M9.500 13.500L21 3"/>', bag: '<path d="M5 8h14l1 13H4zM9 8V6a3 3 0 016 0v2"/>', del: '<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14"/>', edit: '<path d="M4 20l1-5L16 4l4 4L9 19z"/>', grip: '<path d="M8 6h.01M8 12h.01M8 18h.01M16 6h.01M16 12h.01M16 18h.01" stroke-width="3"/>', down: '<path d="M6 9l6 6 6-6"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', plus: '<path d="M12 5v14M5 12h14"/>', book: '<path d="M4 5a2 2 0 012-2h13v18H6a2 2 0 01-2-2zM8 3v18"/>' };
const ic = k => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${IC[k]}</svg>`;
const LS = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch { } } };
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const COL = ['trips', 'items', 'buys', 'exps', 'todos'];

/* ---------- 資料：基本行程寫在 data.js，資料庫只存改過和新增的 ---------- */
const base = { trips: {}, items: {}, buys: {}, exps: {}, todos: {} };
{
  base.trips.fuk27 = BASE.trip;
  BASE.items.forEach(([id, d, tm, t, x], i) => {
    const { o, ...r } = x;
    base.items[id] = { id, trip: 'fuk27', d, tm, t, ord: i, pick: [], ...r, ...(o ? { o: o.map(a => ({ n: a[0], s: a[1], g: a[2], q: a[3], w: a[4] || '' })) } : {}) };
  });
  BASE.todos.forEach(([id, by, t, n], i) => base.todos[id] = { id, trip: 'fuk27', by, t, n, ord: i, done: false });
}
let over = Object.fromEntries(COL.map(c => [c, {}])), db = null, mode = 'wait', pend = [], chain = Promise.resolve(); const dirty = new Map();
const all = c => { const r = {}; for (const k in base[c]) r[k] = { ...base[c][k], ...over[c][k] }; for (const k in over[c]) if (!r[k]) r[k] = { id: k, ...over[c][k] }; return Object.values(r).filter(x => !x.del) };
const one = (c, id) => all(c).find(x => x.id === id);
const saveLocal = () => LS.set('fuk27-app', over);
function send(c, id) {
  if (db.queued) { const v = over[c][id], ref = db.doc(c + '/' + id); (v ? ref.set(JSON.parse(JSON.stringify(v))) : ref.delete()).catch(() => toast('沒有存到，請重新打開家人的連結再試')); return }
  const k = c + '/' + id; dirty.set(k, (dirty.get(k) || 0) + 1);
  chain = chain.then(async () => {
    const v = over[c][id], ref = db.doc(c + '/' + id);
    if (v) await ref.set(JSON.parse(JSON.stringify(v))); else await ref.delete();
  }).catch(() => toast('沒有存到。你可能只有檢視權限，請 Joe 把你改成可以編輯')).then(() => { const n = dirty.get(k) - 1; n ? dirty.set(k, n) : dirty.delete(k) });
}
function put(c, id, patch) { over[c] = { ...over[c], [id]: { ...over[c][id], ...patch } }; after(c, id) }
function rm(c, id) { if (base[c][id]) return put(c, id, { del: true }); const o = { ...over[c] }; delete o[id]; over[c] = o; after(c, id) }
function after(c, id) { if (mode === 'db') send(c, id); else { pend.push([c, id]); saveLocal() } draw() }
function undoable(c, id, msg) { const was = over[c][id]; rm(c, id); toast(msg, () => { const o = { ...over[c] }; if (was) o[id] = { ...was, del: false }; else delete o[id]; over[c] = o; after(c, id) }) }

/* ---------- 畫面狀態 ---------- */
let tab = 'trip', day = 0, tid = LS.get('fuk27-trip', 'fuk27'), tag = '', fly = false, dragging = false, dlgState = null, closedOps = {};
const trip = () => one('trips', tid) || one('trips', 'fuk27') || BASE.trip;
const items = d => all('items').filter(x => x.trip === trip().id && (d == null || x.d === d)).sort((a, b) => a.d - b.d || a.tm.localeCompare(b.tm) || a.ord - b.ord);
const mine = c => all(c).filter(x => x.trip === trip().id);
const dt = (s, k = 0) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d + k) };
const md = d => `${d.getMonth() + 1}/${d.getDate()}`, wk = d => '日一二三四五六'[d.getDay()];
const jst = () => new Date(Date.now() + 9 * 36e5);
const nowDay = () => { const s = trip().start.split('-').map(Number), j = jst(); return Math.floor((j - Date.UTC(s[0], s[1] - 1, s[2])) / 864e5) };
const gm = q => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q);
const go = q => 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(q);
const picks = x => (x.pick || []).map(i => (x.o || [])[i]).filter(Boolean);
const places = x => x.o?.length ? picks(x).map(o => ({ n: o.n, q: o.q || o.n, w: o.w })) : [{ n: x.t, q: x.q || x.t, w: '' }];
const FP = {};   // 家人自己傳的照片：檔案有加密，用連結裡的鑰匙解開才看得到
const pics = t => (PR.find(r => r[0].test(t)) || [, ''])[1].split(' ').filter(k => k && (PH[k][0] || FP[k]));
async function family() {
  const key = window.tripDb?.key; if (!key || !crypto.subtle) return;
  try {
    const r = await fetch('../fukuoka-pic/family.bin'); if (!r.ok) return; const b = await r.arrayBuffer();
    const k = await crypto.subtle.importKey('raw', await crypto.subtle.digest('SHA-256', new TextEncoder().encode(key)), 'AES-GCM', false, ['decrypt']);
    const o = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, k, b.slice(12))));
    for (const n in o) FP[n] = URL.createObjectURL(new Blob([Uint8Array.from(atob(o[n]), c => c.charCodeAt(0))], { type: 'image/webp' })); draw();
  } catch { }
}
const pu = (k, s) => FP[k] || '../fukuoka-pic/' + k + (s ? '-s' : '') + '.webp';
const gi = q => 'https://www.google.com/search?udm=2&q=' + encodeURIComponent(q);
const strip = (t, q) => { const L = pics(t), s = L.slice(0, 3); if (/\d-\d+-\d/.test(q)) { if (!/^入住/.test(t) && !L.length) return ''; q = t.replace(/^入住\s*/, '') } return L.length ? `<div class="ph n${s.length}">${s.map((k, i) => `<button data-a="pic" data-t="${esc(t)}" data-q="${esc(q)}" data-i="${i}" aria-label="放大照片：${esc(PH[k][2])}"><img src="${pu(k, s.length > 1)}" alt="" loading="lazy" onerror="picErr(this)">${/示意/.test(PH[k][2]) ? '<i>示意</i>' : ''}${i === 2 && L.length > 3 ? `<i class="m">+${L.length - 3}</i>` : ''}</button>`).join('')}</div>` : `<a class="gi" target="_blank" rel="noopener" href="${esc(gi(q))}">看照片（Google）</a>` };
window.picErr = m => { if (m.dataset.r) return m.closest('button')?.classList.add('bad'); m.dataset.r = 1; const s = m.src; if (/^blob:/.test(s)) return; setTimeout(() => m.src = s + '?r=1', 1500) };
const undecided = d => items(d).filter(x => x.o?.length && !picks(x).length).length;
const money = (n, c) => (c === 'TWD' ? 'NT$' : '¥') + Math.round(n).toLocaleString('en-US');

const TABS = [['trip', '行程', 'cal'], ['split', '公帳', 'yen'], ['map', '地圖', 'map'], ['prep', '準備', 'chk'], ['book', '旅程', 'book']];
function ticket(f, l) {
  return `<div class="tk"><div class="r"><b>${l}</b><span>${esc(f.date)}</span></div><div class="g"><div><strong>${esc(f.from)}</strong><span>${esc(f.fn)}</span><em>${esc(f.dep)}</em></div><div>${ic('fly')}<span>${esc(f.air)}</span><span>${esc(f.no)}</span></div><div><strong>${esc(f.to)}</strong><span>${esc(f.tn)}</span><em>${esc(f.arr)}</em></div></div><div class="r f"><span>座位：${esc(f.seat || '未填')}</span><span>訂位：${esc(f.ref || '未填')}</span></div></div>`;
}
function stop(x, cur) {
  const ps = picks(x), decided = x.o?.length && ps.length, fold = decided && closedOps[x.id] !== false, buys = mine('buys').filter(b => b.item === x.id), pl = places(x);
  const ops = (x.o || []).map((o, i) => {
    const on = (x.pick || []).includes(i); if (fold && !on) return '';
    return `<div class="oc ${tag && !(o.g || []).includes(tag) ? 'dim' : ''} ${on ? 'on' : ''}"><button class="op" id="op-${x.id}-${i}" data-a="pick" data-id="${x.id}" data-i="${i}" aria-pressed="${on}"><b>${'ABCDEFGH'[i]}　${esc(o.n)}</b><span>${esc(o.s)}</span>${o.g?.length ? `<span class="h">${o.g.map(g => '#' + esc(g)).join(' ')}</span>` : ''}${o.w ? `<span class="wn">${esc(o.w)}</span>` : ''}</button>${strip(o.n, o.q || o.n)}</div>`;
  }).join('');
  return `<article class="st ${cur ? 'now' : ''}" data-id="${x.id}"><div class="tm"><time>${esc(x.tm)}</time><button class="hd" data-id="${x.id}" aria-label="拖曳調整「${esc(x.t)}」的順序，也可以按上下鍵">${ic('grip')}</button></div><div class="cd"><h3><span>${esc(x.t)}</span>${x.o?.length ? `<span class="bd ${decided ? '' : 'q'}">${decided ? '已選' : x.multi ? '可複選' : '選一個'}</span>` : x.fix ? '<span class="bd k">必去</span>' : ''}</h3>${x.n ? `<p class="mute">${esc(x.n)}</p>` : ''}${x.w ? `<p class="wn">${esc(x.w)}</p>` : ''}${!x.o?.length && (pics(x.t).length || !base.items[x.id] || /入住/.test(x.t)) ? strip(x.t, x.q || x.t) : ''}${ops}${decided ? `<button class="link" data-a="fold" data-id="${x.id}">${fold ? '改選或看其他選項' : '收起沒選的'}</button>` : ''}
  <div class="ac">${pl.length ? `<a class="btn t" target="_blank" rel="noopener" href="${esc(go(pl[0].q))}">${ic('map')}導航</a>` : ''}<button class="btn" data-a="buy" data-id="${x.id}">${ic('bag')}必買${buys.length ? ' ' + buys.filter(b => !b.done).length : ''}</button><button class="btn" data-a="edit" data-id="${x.id}">${ic('edit')}編輯</button><button class="btn" data-a="del" data-id="${x.id}" aria-label="刪除 ${esc(x.t)}">${ic('del')}</button></div></div></article>`;
}
const V = {
  trip() {
    const T = trip(), D = T.days?.[day] || {}, L = items(day), nd = nowDay(), hm = jst().toISOString().slice(11, 16), cur = nd === day ? L.filter(x => x.tm <= hm).at(-1)?.id : '';
    const u = undecided(day), date = dt(T.start, day);
    return `${T.out ? `<div class="w fly"><button data-a="fly" aria-expanded="${fly}">${ic('fly')}<span><b>${esc(T.out.no)}　${esc(T.out.dep)} → ${esc(T.out.arr)}　去</b><b>${esc(T.back.no)}　${esc(T.back.dep)} → ${esc(T.back.arr)}　回</b></span><span class="c">${ic('down')}</span></button>${fly ? ticket(T.out, '去程') + ticket(T.back, '回程') + `<button class="btn wide" style="margin-bottom:14px" data-a="flight">${ic('edit')}編輯機票</button>` : ''}</div>` : ''}
    <div id="days"><div class="w">${Array.from({ length: T.n }, (_, i) => { const d = dt(T.start, i), k = undecided(i); return `<button data-a="day" data-i="${i}" aria-pressed="${i === day}" aria-label="第 ${i + 1} 天，${md(d)}">週${wk(d)}<strong>${md(d)}</strong><i>${k ? k + ' 待選' : 'Day ' + (i + 1)}</i></button>` }).join('')}</div></div>
    <div class="w"><div class="dh"><h2>${esc(D.t || `第 ${day + 1} 天`)}</h2><p class="mute">${md(date)}（${wk(date)}）${D.m ? '・' + esc(D.m) : ''}${D.s ? `<br>今晚：${esc(D.s)}` : ''}</p>${L.some(x => x.o?.length) ? `<div class="tags" role="group" aria-label="用標籤找選項">${['', ...TAGS].map(g => `<button data-a="tag" data-g="${g}" aria-pressed="${g === tag}">${g || '全部'}</button>`).join('')}</div>` : ''}<p class="mute">${u ? `還有 ${u} 段沒決定，點選項就選好了。` : ''}按住左邊的點點可以拖曳，時間會跟著位置換。</p></div>
    <div id="list">${L.map(x => stop(x, x.id === cur)).join('') || '<p class="pn">這天還沒有行程，按下面新增第一站。</p>'}</div><button class="btn wide p" data-a="add">${ic('plus')}新增一站</button></div>`;
  },
  split() {
    const E = mine('exps').sort((a, b) => (b.d || '').localeCompare(a.d || '') || b.at - a.at), P = pool(E), cs = ['JPY', 'TWD'].filter(c => c === 'JPY' && !P.TWD.n || P[c].n);
    const act = `<div class="ac3"><button class="btn p" data-a="exp" data-k="out">${ic('plus')}記支出</button><button class="btn t" data-a="exp" data-k="in">收公帳</button><button class="btn" data-a="exp" data-k="fx">換匯</button></div>`;
    const days = [...new Set(E.map(e => e.d || ''))];
    return `<div class="w"><div class="big">${cs.map(c => { const p = P[c], pc = p.in > 0 ? Math.min(100, Math.max(0, p.out / p.in * 100)) : p.out ? 100 : 0; return `<div class="bal"><span>公帳還有${c === 'TWD' ? '（台幣）' : '（日圓）'}</span><strong>${money(p.in - p.out, c)}</strong><div class="bar"><i style="width:${pc}%"></i></div><span>${p.in - p.fx || !p.fx ? `收到 ${money(p.in - p.fx, c)}，` : ''}${p.fx ? `${p.fx > 0 ? '換入' : '換出'} ${money(Math.abs(p.fx), c)}，` : ''}已用 ${money(p.out, c)}</span></div>` }).join('')}</div>
    ${cs.filter(c => P[c].in < P[c].out).map(c => `<p class="wn">${c === 'TWD' ? '台幣' : '日圓'}公帳不夠了，差 ${money(P[c].out - P[c].in, c)}。再收一筆，或補記換匯。</p>`).join('')}${act}
    ${['JPY', 'TWD'].map(c => { const L = E.filter(e => kind(e) === 'out' && e.c === c), t = L.reduce((a, e) => a + e.amt, 0); return t ? `<section class="pn"><h2>${c === 'TWD' ? '台幣' : '日圓'}花在哪裡</h2>${CAT.map(k => [k, L.filter(e => (e.cat || '其他') === k).reduce((a, e) => a + e.amt, 0)]).filter(a => a[1]).sort((a, b) => b[1] - a[1]).map(a => `<div class="cat"><span>${a[0]}</span><b>${money(a[1], c)}</b><div class="bar"><i style="width:${a[1] / t * 100}%"></i></div></div>`).join('')}</section>` : '' }).join('')}
    <h2 class="sec">帳目明細</h2>${E.length ? days.map(d => { const L = E.filter(e => (e.d || '') === d), sp = ['JPY', 'TWD'].map(c => [c, L.filter(e => kind(e) === 'out' && e.c === c).reduce((a, e) => a + e.amt, 0)]).filter(a => a[1]); return `<div class="dy"><b>${d ? `${md(dt(d))}（${wk(dt(d))}）` : '未填日期'}</b><span>${sp.length ? '花 ' + sp.map(a => money(a[1], a[0])).join('、') : ''}</span></div>${L.map(e => { const k = kind(e); return `<div class="row"><button class="en" data-a="exp" data-id="${e.id}" aria-label="修改 ${esc(e.t)}"><span><b>${esc(e.t)}</b><span class="mute">${k === 'in' ? '收公帳' : k === 'fx' ? '換匯' : esc(e.cat || '其他')}</span></span><strong class="${k}">${k === 'fx' ? `−${money(e.amt, e.c)}<br>+${money(e.amt2, e.c2)}` : (k === 'in' ? '+' : '−') + money(e.amt, e.c)}</strong></button><button class="ic" data-a="xexp" data-id="${e.id}" aria-label="刪除 ${esc(e.t)}">${ic('del')}</button></div>` }).join('')}` }).join('') : '<p class="mute">先按「收公帳」記下收到的總額，之後每筆支出會自動從餘額扣掉。</p>'}</div>`;
  },
  map() {
    const T = trip(), P = items(day).flatMap(x => places(x).map(p => ({ ...p, tm: x.tm }))), u = undecided(day), r = P.slice(0, 10);
    const route = r.length > 1 ? `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(r[0].q)}&destination=${encodeURIComponent(r.at(-1).q)}${r.length > 2 ? '&waypoints=' + encodeURIComponent(r.slice(1, -1).map(p => p.q).join('|')) : ''}&travelmode=driving` : '';
    return `<div class="w"><form class="f" id="mf" style="margin-top:16px"><input id="mq" type="search" aria-label="搜尋地點" placeholder="搜尋地點或店名" value="${esc(V.q || '')}"><a class="btn t" id="mgo" target="_blank" rel="noopener" href="${esc(gm(V.q || '福岡'))}">搜尋</a></form></div>
    <div id="days" style="margin-top:12px;border-top:1px solid var(--line)"><div class="w">${Array.from({ length: T.n }, (_, i) => `<button data-a="day" data-i="${i}" aria-pressed="${i === day}">Day ${i + 1}<strong>${md(dt(T.start, i))}</strong></button>`).join('')}</div></div>
    <div class="w"><div class="big"><div><span>Day ${day + 1} 整天路線</span><strong style="font-size:24px">${P.length} 個地點</strong></div>${route ? `<a class="btn" target="_blank" rel="noopener" href="${esc(route)}">${ic('map')}在 Google 地圖打開</a>` : ''}</div>${u ? `<p class="mute" style="margin-top:8px">還有 ${u} 段沒選，選好會自動加進來。</p>` : ''}
    <div style="margin-top:8px">${P.map(p => `<div class="row"><b style="font:700 17px var(--serif);color:var(--teal)">${esc(p.tm)}</b><div><b>${esc(p.n)}</b>${p.w ? `<span class="mute">${esc(p.w)}</span>` : ''}</div><a class="btn" target="_blank" rel="noopener" href="${esc(go(p.q))}">導航</a></div>`).join('')}</div></div>`;
  },
  prep() {
    const L = mine('todos').filter(x => !x.note).sort((a, b) => due(a.by) - due(b.by) || a.ord - b.ord), N = mine('todos').filter(x => x.note).sort((a, b) => b.at - a.at), n = L.filter(x => x.done).length, B = mine('buys');
    return `<div class="w"><section class="nb"><h2>留言板</h2>${N.map(x => `<article><p>${link(x.t)}</p><div><span>${x.who ? esc(x.who) + '　' : ''}${stamp(x.at)}</span><button class="ic" data-a="note" data-id="${x.id}" aria-label="修改這則留言">${ic('edit')}</button><button class="ic" data-a="xtodo" data-id="${x.id}" aria-label="刪除這則留言">${ic('del')}</button></div></article>`).join('') || '<p class="mute">臨時想到的事先記在這裡，全家都看得到。</p>'}<button class="btn p wide" data-a="note">${ic('plus')}寫一則</button></section><div class="big"><div><span>行前準備</span><strong>${n}／${L.length} 完成</strong></div></div>${L.map(x => `<div style="display:flex"><label class="ck ${x.done ? 'dn' : ''}" style="flex:1"><input type="checkbox" id="td-${x.id}" data-a="todo" data-id="${x.id}" ${x.done ? 'checked' : ''}><span>${x.by ? `<em>${esc(x.by)}</em>` : ''}<b>${esc(x.t)}</b>${x.n ? `<br><span class="mute">${esc(x.n)}</span>` : ''}</span></label><button class="ic" data-a="xtodo" data-id="${x.id}" aria-label="刪除 ${esc(x.t)}">${ic('del')}</button></div>`).join('')}<button class="btn wide" style="margin-top:12px" data-a="addtodo">${ic('plus')}新增準備事項</button>
    <h2 class="sec">全部必買</h2>${B.map(b => `<label class="ck ${b.done ? 'dn' : ''}"><input type="checkbox" id="pb-${b.id}" data-a="bdone" data-id="${b.id}" ${b.done ? 'checked' : ''}><span><b>${esc(b.t)}</b><br><span class="mute">${esc(one('items', b.item)?.t || '')}</span></span></label>`).join('') || '<p class="mute">在每一站按「必買」就會集中到這裡。</p>'}
    ${trip().id === 'fuk27' ? `<section class="pn"><h2>緊急電話</h2><p>救護車、火災 <a class="tel" href="tel:119">119</a><br>警察、車禍 <a class="tel" href="tel:110">110</a></p><p style="margin-top:8px">福岡市醫療口譯，有中文<br><a class="tel" href="tel:0927335429">092-733-5429</a></p><p style="margin-top:8px">台灣駐福岡辦事處急難專線<br><a class="tel" href="tel:09019229740">090-1922-9740</a></p><p class="wn">給對方看：救急車をお願いします。台湾人です。中国語の通訳をお願いします。</p></section>
    <details style="margin-top:16px"><summary class="link">公休與規定的資料來源（2026/12 查）</summary><p class="mute">出發前請再確認一次，店家可能臨時休息。沒列在這裡的店沒有逐一查過。</p>${SRC.map(s => `<p><a style="color:var(--teal)" target="_blank" rel="noopener" href="${esc(s[1])}">${esc(s[0])}</a></p>`).join('')}</details>` : ''}</div>`;
  },
  book() {
    return `<div class="w"><h2 class="sec">所有旅程</h2>${all('trips').map(t => { const a = t.id === trip().id; return `<section class="cd" style="margin-bottom:12px;${a ? 'border:2.5px solid var(--ume)' : ''}"><h3><span>${esc(t.name)}</span>${a ? '<span class="bd q">使用中</span>' : ''}</h3><p class="mute">${esc(t.start)}・${t.n} 天・${all('items').filter(x => x.trip === t.id).length} 站・${t.members.length} 人</p><div class="ac">${a ? '' : `<button class="btn t" data-a="use" data-id="${t.id}">切換到這趟</button>`}<button class="btn" data-a="copy" data-id="${t.id}">複製</button><button class="btn" data-a="tedit" data-id="${t.id}">${ic('edit')}改名、日期</button>${a ? '<button class="btn" data-a="mem">旅伴</button>' : ''}${base.trips[t.id] ? '' : `<button class="btn" data-a="xtrip" data-id="${t.id}" aria-label="刪除 ${esc(t.name)}">${ic('del')}</button>`}</div></section>` }).join('')}<button class="btn p wide" data-a="newtrip">${ic('plus')}新增空白旅程</button><p class="mute" style="margin-top:12px">複製會帶走每一站、選項和準備清單，不帶公帳和勾選。</p><p class="mute" style="margin-top:20px">照片大多來自維基共享資源，有縮小過，點開可以看到作者和授權。標「示意」的是同類照片，不是那家店。</p><p class="mute" style="margin-top:8px">福岡家族之旅 V1.4.2，2026/12/30</p></div>`;
  }
};
/* 期限是自由文字，抓第一個月/日來排；沒寫年份就取旅程結束前最近的那一次；沒日期的排最後 */
function due(t) {
  const m = String(t || '').match(/(?:(20\d\d)\s*[\/年.-]\s*)?(\d{1,2})\s*[\/月.-]\s*(\d{1,2})/); if (!m || +m[2] > 12 || +m[2] < 1) return Infinity;
  const T = trip(), end = dt(T.start, T.n - 1), y = +(m[1] || end.getFullYear()), d = new Date(y, m[2] - 1, +m[3]); if (!m[1] && d > end) d.setFullYear(y - 1); return +d;
}
const link = t => esc(t).replace(/https?:\/\/[^\s<]+/g, u => `<a target="_blank" rel="noopener" href="${u}">${u}</a>`);
const stamp = t => { const d = new Date(t); return `${md(d)} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` };
const CAT = ['餐飲', '交通', '住宿', '門票', '購物', '其他'];
const kind = e => e.k || 'out';
function pool(E) {
  const P = { JPY: { in: 0, out: 0, n: 0, fx: 0 }, TWD: { in: 0, out: 0, n: 0, fx: 0 } };
  E.forEach(e => { const k = kind(e), p = P[e.c]; p.n++; if (k === 'in') p.in += e.amt; else if (k === 'out') p.out += e.amt; else { p.in -= e.amt; p.fx -= e.amt; P[e.c2].in += e.amt2; P[e.c2].fx += e.amt2; P[e.c2].n++ } });
  return P;
}
function draw() {
  if (dragging) return; const T = trip(); if (day >= T.n) day = 0;
  const f = document.activeElement, fid = $('main').contains(f) ? f.id : '', sx = document.querySelector('.tags')?.scrollLeft;
  $('main').innerHTML = V[tab]();
  $('nav').innerHTML = TABS.map(t => `<button data-a="tab" data-t="${t[0]}" ${t[0] === tab ? 'aria-current="page"' : ''}>${ic(t[2])}${t[1]}</button>`).join('');
  $('tname').textContent = T.name; const e = dt(T.start, T.n - 1);
  $('tdate').textContent = `${T.start.replace(/-0?/g, '/')} – ${md(e)}・${T.members.length} 人`;
  const nd = nowDay(); $('left').textContent = nd < 0 ? `還有 ${-nd} 天出發` : nd < T.n ? `今天是 Day ${nd + 1}` : '旅程已結束';
  if (sx) { const g = document.querySelector('.tags'); if (g) g.scrollLeft = sx }
  if (fid) $(fid)?.focus({ preventScroll: true });
  const bl = $('bl'); if (bl) bl.innerHTML = buyList(bl.dataset.id);
}
function net() {
  const n = $('net'); n.hidden = mode !== 'local';
  $('nett').textContent = window.tripDb ? window.tripDb.why() : '目前只存在這支手機，不會和家人同步。';
}
let tt; function toast(m, undo) { const t = $('toast'); clearTimeout(tt); t.innerHTML = `<span>${esc(m)}</span>${undo ? '<button>復原</button>' : ''}`; t.hidden = false; if (undo) t.querySelector('button').onclick = () => { t.hidden = true; undo() }; tt = setTimeout(() => t.hidden = true, 6000) }

/* ---------- 彈出表單 ---------- */
const inp = (id, l, v, x = '') => `<label class="l" for="${id}">${l}<input id="${id}" value="${esc(v)}" ${x}></label>`;
const chips = (nm, L, on, type = 'checkbox') => `<div class="ch">${L.map((m, i) => `<label><input type="${type}" name="${nm}" id="${nm}-${i}" value="${esc(m)}" ${on.includes(m) ? 'checked' : ''}><span>${esc(m)}</span></label>`).join('')}</div>`;
const buyList = id => mine('buys').filter(b => b.item === id).map(b => `<div style="display:flex"><label class="ck ${b.done ? 'dn' : ''}" style="flex:1"><input type="checkbox" id="b-${b.id}" data-a="bdone" data-id="${b.id}" ${b.done ? 'checked' : ''}><b>${esc(b.t)}</b></label><button type="button" class="ic" data-a="xbuy" data-id="${b.id}" aria-label="刪除 ${esc(b.t)}">${ic('del')}</button></div>`).join('') || '<p class="mute">還沒有東西，加第一項吧。</p>';
const OPL = o => (o || []).map(x => [x.n, x.s, (x.g || []).map(g => '#' + g).join(' ')].filter(Boolean).join('｜')).join('\n');
const FORM = {
  edit(id) {
    const x = id ? one('items', id) : { t: '', tm: '12:00', d: day, n: '', q: '', o: [] }; if (!x) return;
    return [id ? '編輯這一站' : '新增一站', inp('f-t', '名稱', x.t, 'required') + `<div class="two">${inp('f-tm', '時間', x.tm, 'type="time" required')}<label class="l" for="f-d">哪一天<select id="f-d">${Array.from({ length: trip().n }, (_, i) => `<option value="${i}" ${i === x.d ? 'selected' : ''}>Day ${i + 1}　${md(dt(trip().start, i))}</option>`).join('')}</select></label></div>` + inp('f-n', '備註', x.n || '') + inp('f-q', '地圖搜尋的名稱或地址', x.q || '') + `<label class="l" for="f-o">選項，一行一個（名稱｜說明｜#標籤），沒有就留空<textarea id="f-o" rows="5">${esc(OPL(x.o))}</textarea></label>`,
    () => {
      const old = x.o || [], o = $('f-o').value.split('\n').map(l => l.trim()).filter(Boolean).map(l => { const [n, s = '', g = ''] = l.split(/[｜|]/).map(a => a.trim()), was = old.find(a => a.n === n); return { q: was?.q || n, w: was?.w || '', n, s, g: g.split(/[#\s]+/).filter(Boolean) } });
      const keep = picks(x).map(p => o.findIndex(a => a.n === p.n)).filter(i => i >= 0);
      put('items', id || uid(), { ...(id ? {} : { trip: trip().id, ord: 99, w: '' }), t: $('f-t').value.trim(), tm: $('f-tm').value, d: +$('f-d').value, n: $('f-n').value.trim(), q: $('f-q').value.trim(), o, pick: keep }); day = +$('f-d').value; draw();
    }];
  },
  buy(id) { return [`${esc(one('items', id)?.t)}　必買`, `<div id="bl" data-id="${esc(id)}">${buyList(id)}</div><div class="f" style="margin-top:12px"><input id="f-b" aria-label="想買的東西" placeholder="想買什麼" autocomplete="off"><button class="btn p" aria-label="加入">${ic('plus')}</button></div>`, () => { const v = $('f-b').value.trim(); if (v) { put('buys', uid(), { trip: trip().id, item: id, t: v, done: false }); $('f-b').value = '' } return true }, true] },
  exp(id) {
    const nd = nowDay(), today = nd >= 0 ? jst().toISOString().slice(0, 10) : (n => `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-${String(n.getDate()).padStart(2, '0')}`)(new Date());
    const nk = /^(in|out|fx)$/.test(id) ? id : '', e = nk ? { k: nk, t: '', amt: '', c: nk === 'fx' ? 'TWD' : LS.get('fuk27-c', 'JPY'), cat: '', d: today, amt2: '' } : one('exps', id); if (!e) return;
    const k = kind(e), cur = (i, v) => `<label class="l" for="${i}">幣別<select id="${i}"><option value="JPY">日圓 ¥</option><option value="TWD" ${v === 'TWD' ? 'selected' : ''}>台幣 NT$</option></select></label>`, amt = (i, l, v) => inp(i, l, v, 'type="number" inputmode="decimal" min="0.01" step="any" required');
    const body = k === 'fx' ? `<div class="two">${amt('f-a', '換出金額', e.amt)}${cur('f-c', e.c)}</div><div class="two">${amt('f-a2', '換到金額', e.amt2)}<label class="l">換到<input id="f-c2" value="${e.c === 'TWD' ? '日圓 ¥' : '台幣 NT$'}" readonly></label></div>`
      : `<div class="two">${amt('f-a', k === 'in' ? '收到的總額' : '金額', e.amt)}${cur('f-c', e.c)}</div>` + inp('f-t', k === 'in' ? '備註' : '花在什麼', e.t, k === 'in' ? 'placeholder="例如：第一次收公帳"' : 'required placeholder="例如：計程車到飯店"') + (k === 'out' ? `<fieldset><legend>分類</legend>${chips('cat', CAT, [e.cat || '餐飲'], 'radio')}</fieldset>` : '');
    const nm = { in: '收公帳', out: '支出', fx: '換匯' }[k];
    return [(nk ? '記' : '修改') + nm, body + inp('f-dt', '日期', e.d || today, 'type="date" required'), () => {
      const c = $('f-c').value; if (nk === 'out') LS.set('fuk27-c', c);
      put('exps', nk ? uid() : id, { trip: trip().id, k, at: e.at || Date.now(), t: $('f-t')?.value.trim() || nm, amt: +$('f-a').value, c, d: $('f-dt').value, ...(k === 'out' ? { cat: document.querySelector('[name=cat]:checked')?.value || '其他' } : {}), ...(k === 'fx' ? { amt2: +$('f-a2').value, c2: c === 'TWD' ? 'JPY' : 'TWD' } : {}) });
    }];
  },
  pic(a) {
    const [t, q] = a, L = pics(t);
    return [esc(t), `<div class="gal" tabindex="0" aria-label="照片，左右滑動">${L.map((k, i) => `<figure><img src="${pu(k)}" alt="${esc(PH[k][2])}" loading="${i ? 'lazy' : 'eager'}" onerror="picErr(this)"><figcaption><b>${esc(PH[k][2])}</b><span>${i + 1}／${L.length}</span>${PH[k][1] ? `<a target="_blank" rel="noopener" href="https://commons.wikimedia.org/wiki/File:${encodeURIComponent(PH[k][1])}">照片：${esc(PH[k][3])}，${esc(PH[k][4])}</a>` : `<small>照片：${esc(PH[k][3])}</small>`}</figcaption></figure>`).join('')}</div>${L.length > 1 ? '<div class="end"><button type="button" class="btn" data-a="slide" data-d="-1">上一張</button><button type="button" class="btn" data-a="slide" data-d="1">下一張</button></div>' : ''}<a class="btn wide" style="margin-top:8px" target="_blank" rel="noopener" href="${esc(gi(q))}">Google 看更多照片</a>`, () => { }, true];
  },
  link() { return ['家人連結', `<label class="l" for="f-l">長按複製這個連結<textarea id="f-l" rows="4" readonly>${esc(window.tripDb.link)}</textarea></label>`, () => { }] },
  mem() { return ['旅伴', `<label class="l" for="f-m">一行一個名字<textarea id="f-m" rows="9">${esc(trip().members.join('\n'))}</textarea></label>`, () => put('trips', trip().id, { members: [...new Set($('f-m').value.split('\n').map(s => s.trim()).filter(Boolean))] })] },
  note(id) {
    const x = id ? one('todos', id) : { t: '', who: LS.get('fuk27-me', '') }; if (!x) return;
    return [id ? '修改留言' : '寫一則留言', `<label class="l" for="f-t">內容<textarea id="f-t" rows="5" maxlength="1000" required>${esc(x.t)}</textarea></label>` + inp('f-w', '誰寫的（可不填）', x.who || '', 'maxlength="20"'), () => {
      const t = $('f-t').value.trim(), who = $('f-w').value.trim(); if (!t) { toast('先寫點內容'); return true }
      LS.set('fuk27-me', who); put('todos', id || uid(), { ...(id ? {} : { trip: trip().id, note: true, at: Date.now(), done: false, ord: 0 }), t, who });
    }];
  },
  addtodo() { return ['新增準備事項', inp('f-t', '要做什麼', '', 'required') + inp('f-by', '期限', '', 'placeholder="例如：2/10 前，有寫月/日才會照日期排"') + inp('f-n', '說明', ''), () => put('todos', uid(), { trip: trip().id, t: $('f-t').value.trim(), by: $('f-by').value.trim(), n: $('f-n').value.trim(), ord: Date.now(), done: false })] },
  flight() {
    const T = trip(), F = { out: '去程', back: '回程' };
    return ['編輯機票', Object.keys(F).map(k => { const f = T[k]; return `<h3 style="margin-top:14px">${F[k]}</h3><div class="two">${inp(k + '-no', '航班', f.no) + inp(k + '-date', '日期', f.date, 'type="date"') + inp(k + '-dep', '起飛', f.dep, 'type="time"') + inp(k + '-arr', '抵達', f.arr, 'type="time"') + inp(k + '-seat', '座位', f.seat) + inp(k + '-ref', '訂位代號', f.ref)}</div>` }).join('') + '<p class="wn">有連結的人都看得到這裡。訂位代號加姓名就能改機票，建議留空，自己另外存。</p>',
    () => { const r = {}; for (const k in F) { r[k] = { ...T[k] }; for (const a of ['no', 'date', 'dep', 'arr', 'seat', 'ref']) r[k][a] = $(k + '-' + a).value.trim() } put('trips', T.id, r) }];
  },
  tedit(id) { const t = one('trips', id); if (!t) return; return ['旅程設定', inp('f-t', '名稱', t.name, 'required') + `<div class="two">${inp('f-s', '出發日', t.start, 'type="date" required')}${inp('f-k', '天數', t.n, `type="number" min="${Math.max(1, ...all('items').filter(x => x.trip === id).map(x => x.d + 1))}" max="30" required`)}</div>`, () => put('trips', id, { name: $('f-t').value.trim(), start: $('f-s').value, n: +$('f-k').value })] },
  newtrip() { return ['新增空白旅程', inp('f-t', '名稱', '', 'required placeholder="例如：京都賞楓"') + `<div class="two">${inp('f-s', '出發日', '', 'type="date" required')}${inp('f-k', '天數', 5, 'type="number" min="1" max="30" required')}</div>`, () => { const id = uid(); put('trips', id, { name: $('f-t').value.trim(), start: $('f-s').value, n: +$('f-k').value, members: trip().members, days: [] }); use(id) }] }
};
function open(kind, id, vals) {
  const f = FORM[kind]?.(id); if (!f) return; dlgState = { kind, id }; const d = $('dlg');
  d.innerHTML = `<form id="df"><h2 id="dlgt">${f[0]}</h2><button type="button" class="ic x" data-a="close" aria-label="關閉">${ic('x')}</button>${f[1]}${f[3] ? '' : '<div class="end"><button type="button" class="btn" data-a="close">取消</button><button class="btn p">儲存</button></div>'}</form>`;
  if (vals) for (const [i, v] of vals) { const e = $(i); if (e) typeof v === 'boolean' ? e.checked = v : e.value = v }
  $('df').onsubmit = e => { e.preventDefault(); if (!f[2]()) d.close() }; if (!d.open) d.showModal();
}
$('dlg').addEventListener('close', () => { dlgState = null; $('dlg').innerHTML = '' });
$('dlg').addEventListener('click', e => { if (e.target === $('dlg') && /^(buy|pic)$/.test(dlgState?.kind)) $('dlg').close() });
function use(id) { tid = id; LS.set('fuk27-trip', id); day = 0; tab = 'trip'; draw(); scrollTo(0, 0) }
function copyTrip(id) {
  const t = one('trips', id), n = uid(), { id: _, ...r } = t; put('trips', n, { ...r, name: t.name + '（複製）' });
  all('items').filter(x => x.trip === id).forEach(({ id: i, ...x }) => put('items', n + i, { ...x, trip: n, pick: [] }));
  all('todos').filter(x => x.trip === id && !x.note).forEach(({ id: i, ...x }) => put('todos', n + i, { ...x, trip: n, done: false }));
  toast('複製好了，可以改名字和日期');
}
function reorder(ids) { const L = items(day), slots = L.map(x => [x.tm, x.ord]); ids.forEach((id, i) => { const x = L.find(a => a.id === id); if (x && (x.tm !== slots[i][0] || x.ord !== slots[i][1])) put('items', id, { tm: slots[i][0], ord: slots[i][1] }) }) }

/* ---------- 事件 ---------- */
const A = {
  tab(b) { tab = b.dataset.t; draw(); scrollTo(0, 0) }, day(b) { day = +b.dataset.i; draw(); const y = $('days').offsetTop; if (scrollY > y) scrollTo(0, y) }, tag(b) { tag = b.dataset.g; if (tag) items(day).forEach(x => closedOps[x.id] = false); else closedOps = {}; draw() }, fly() { fly = !fly; draw() },
  pick(b) { const x = one('items', b.dataset.id), i = +b.dataset.i, p = x.pick || [], on = p.includes(i); delete closedOps[x.id]; if (x.multi) closedOps[x.id] = false; put('items', x.id, { pick: on ? p.filter(a => a !== i) : x.multi ? [...p, i].sort() : [i] }) },
  fold(b) { const i = b.dataset.id; closedOps[i] = closedOps[i] === false ? undefined : false; draw() },
  add() { open('edit') }, edit(b) { open('edit', b.dataset.id) }, buy(b) { open('buy', b.dataset.id) }, exp(b) { open('exp', b.dataset.id || b.dataset.k) }, pic(b) { open('pic', [b.dataset.t, b.dataset.q]); const g = document.querySelector('.gal'); g.scrollLeft = g.clientWidth * b.dataset.i }, slide(b) { const g = document.querySelector('.gal'); g.scrollBy({ left: g.clientWidth * b.dataset.d, behavior: 'smooth' }) }, mem() { open('mem') }, addtodo() { open('addtodo') }, note(b) { open('note', b.dataset.id) }, flight() { open('flight') }, newtrip() { open('newtrip') }, tedit(b) { open('tedit', b.dataset.id) }, close() { $('dlg').close() },
  del(b) { undoable('items', b.dataset.id, '已刪除這一站') }, xexp(b) { undoable('exps', b.dataset.id, '已刪除這筆') }, xtodo(b) { undoable('todos', b.dataset.id, '已刪除') }, xbuy(b) { rm('buys', b.dataset.id) },
  xtrip(b) { const i = b.dataset.id; if (tid === i) { tid = 'fuk27'; LS.set('fuk27-trip', tid) } undoable('trips', i, '已刪除旅程') }, use(b) { use(b.dataset.id) }, copy(b) { copyTrip(b.dataset.id) },
  todo(b) { put('todos', b.dataset.id, { done: b.checked }) }, bdone(b) { put('buys', b.dataset.id, { done: b.checked }) }
};
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && b.type !== 'checkbox') A[b.dataset.a](b) });
document.addEventListener('change', e => { if (e.target.type === 'checkbox' && e.target.dataset.a) A[e.target.dataset.a](e.target) });
document.addEventListener('change', e => { if (e.target.id === 'f-c' && $('f-c2')) $('f-c2').value = e.target.value === 'TWD' ? '日圓 ¥' : '台幣 NT$' });
document.addEventListener('input', e => { if (e.target.id === 'mq') { V.q = e.target.value; $('mgo').href = gm(V.q || '福岡') } });
document.addEventListener('submit', e => { if (e.target.id === 'mf') { e.preventDefault(); $('mgo').click() } });
document.addEventListener('keydown', e => { const h = e.target.closest?.('.hd'); if (!h || !/^Arrow(Up|Down)$/.test(e.key)) return; e.preventDefault(); const ids = items(day).map(x => x.id), i = ids.indexOf(h.dataset.id), j = i + (e.key === 'ArrowUp' ? -1 : 1); if (j < 0 || j >= ids.length) return; [ids[i], ids[j]] = [ids[j], ids[i]]; const id = h.dataset.id; reorder(ids); document.querySelector(`.hd[data-id="${CSS.escape(id)}"]`)?.focus() });
document.addEventListener('pointerdown', e => {
  const h = e.target.closest('.hd'); if (!h || dragging) return; e.preventDefault(); const el = h.closest('.st'), L = $('list'); let y0 = e.clientY, s0 = scrollY, y = y0, raf; dragging = true; el.classList.add('drag');
  const step = () => {
    const edge = y < 110 ? -9 : y > innerHeight - 110 ? 9 : 0; if (edge) scrollBy(0, edge);
    el.style.transform = `translateY(${y - y0 + scrollY - s0}px)`; const r = el.getBoundingClientRect(), p = el.previousElementSibling, n = el.nextElementSibling, t0 = el.offsetTop;
    if (p && r.top + 30 < p.getBoundingClientRect().top + p.offsetHeight / 2) L.insertBefore(el, p); else if (n && r.top + 30 > n.getBoundingClientRect().top + n.offsetHeight / 2 - el.offsetHeight * 0) L.insertBefore(n, el);
    y0 += el.offsetTop - t0; el.style.transform = `translateY(${y - y0 + scrollY - s0}px)`; raf = requestAnimationFrame(step);
  };
  const mv = v => { y = v.clientY }, up = v => { cancelAnimationFrame(raf); removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); dragging = false; const ids = [...L.querySelectorAll('.st')].map(a => a.dataset.id); if (v.type === 'pointerup') reorder(ids); draw() };
  addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up); raf = requestAnimationFrame(step);
});

/* ---------- 開機、同步 ---------- */
function local() { if (mode !== 'wait') return; const L = LS.get('fuk27-app', null); if (L) COL.forEach(c => over[c] = { ...L[c], ...over[c] }); mode = 'local'; net(); draw() }
async function connect() {
  const timer = setTimeout(local, 10000); let d = null;
  try { d = await (window.tripDb || window.claude)?.use('db') } catch { }
  if (!d) { clearTimeout(timer); return local() }
  const got = {}; COL.forEach(c => d.collection(c).onSnapshot(s => {
    const m = {}; s.docs.forEach(x => m[x.id] = x.data()); got[c] = m;
    if (mode === 'db') { for (const k of dirty.keys()) { const [a, i] = k.split('/'); if (a === c) { if (over[c][i]) m[i] = over[c][i]; else delete m[i] } } over[c] = m; draw(); return }
    if (COL.every(k => got[k])) {
      clearTimeout(timer); const mineNow = pend.map(([a, i]) => [a, i, over[a][i]]); db = d; mode = 'db'; COL.forEach(k => over[k] = got[k]);
      mineNow.forEach(([a, i, v]) => { over[a] = { ...over[a] }; if (v) over[a][i] = { ...over[a][i], ...v }; else delete over[a][i]; send(a, i) }); pend = []; net(); draw();
    }
  }, () => { clearTimeout(timer); local() }));
}
const cp = $('share');
if (cp) { cp.hidden = !window.tripDb?.link; cp.onclick = async () => { try { await navigator.clipboard.writeText(window.tripDb.link); toast('連結已複製，貼到家人群組就可以一起編輯') } catch { open('link') } } }
function start(s) {
  if (s?.tab) ({ tab, day, tid } = s); else { const n = nowDay(); if (n >= 0 && n < trip().n) day = n }
  draw(); if (s?.dlg) open(s.dlg.kind, s.dlg.id, s.dlg.vals); connect(); family();
}
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ tab, day, tid, dlg: dlgState && { ...dlgState, vals: [...$('dlg').querySelectorAll('input,select,textarea')].filter(e => e.id).map(e => [e.id, /checkbox|radio/.test(e.type) ? e.checked : e.value]) } }));
hot?.ready ? hot.ready(start) : start(hot?.data);
}
