/* 噗啾夜市 Online — 備援連線
   先試手機直連（PeerJS）；連不起來就改走公開的 MQTT 轉送站（一般網頁連線，行動網路、公司網路也通）。
   轉送站是公用的，只傳暱稱和遊戲動作，不放任何私人資料。 */
(function (G) {
'use strict';
const PJ = G.PJ, enc = new TextEncoder(), dec = new TextDecoder(), rid = () => Math.random().toString(36).slice(2, 12);
PJ.relays = [/* 公開示範站，帳密就是官網寫的 public / public；走 443，最不容易被擋 */ 'wss://public:public@public.cloud.shiftr.io/', 'wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
const len = n => { const a = []; do { let b = n & 127; n >>= 7; if (n) b |= 128; a.push(b); } while (n); return a; };
const str = s => { const b = enc.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
/* 最小的 MQTT 3.1.1：連線、訂閱、送出（QoS 0）、遺言 */
class Mq {
  constructor(url, topics, will) {
    this.onopen = this.onmsg = this.onclose = () => {}; this.ok = false; this.buf = new Uint8Array(0);
    const au = /^(wss?:\/\/)([^:@\/]+):([^@\/]+)@(.*)$/.exec(url), w = this.w = new WebSocket(au ? au[1] + au[4] : url, 'mqtt'); w.binaryType = 'arraybuffer';
    w.onopen = () => { const wl = will ? [...str(will[0]), ...str(will[1])] : []; if (au) wl.push(...str(au[2]), ...str(au[3])); const b = [...str('MQTT'), 4, 2 | (will ? 4 : 0) | (au ? 0xc0 : 0), 0, 40, ...str('puchu' + rid() + rid()), ...wl]; w.send(new Uint8Array([0x10, ...len(b.length), ...b])); this.ping = setInterval(() => { if (w.readyState === 1) w.send(new Uint8Array([0xc0, 0])); }, 25000); };
    w.onmessage = e => { const n = new Uint8Array(e.data), b = new Uint8Array(this.buf.length + n.length); b.set(this.buf); b.set(n, this.buf.length); this.buf = b; this.read(topics); };
    w.onclose = () => { clearInterval(this.ping); this.ok = false; this.onclose(); }; w.onerror = () => {};
  }
  read(topics) {
    for (;;) {
      const b = this.buf; if (b.length < 2) return; let n = 0, k = 1, m = 1; for (;;) { if (k >= b.length) return; n += (b[k] & 127) * m; m *= 128; if (!(b[k++] & 128)) break; } if (b.length < k + n) return;
      const t = b[0] >> 4, p = b.subarray(k, k + n); this.buf = b.slice(k + n);
      if (t === 2) { if (p[1]) { this.w.close(); return; } const s = [0, 1]; for (const q of topics) s.push(...str(q), 0); this.w.send(new Uint8Array([0x82, ...len(s.length), ...s])); }
      else if (t === 9) { this.ok = true; this.onopen(); }
      else if (t === 3) { const l = p[0] << 8 | p[1]; let o; try { o = JSON.parse(dec.decode(p.subarray(2 + l))); } catch (e) { continue; } this.onmsg(o); }
    }
  }
  pub(topic, o) { if (this.w.readyState !== 1) return; const t = str(topic), d = enc.encode(JSON.stringify(o)), h = len(t.length + d.length), u = new Uint8Array(1 + h.length + t.length + d.length); u[0] = 0x30; u.set(h, 1); u.set(t, 1 + h.length); u.set(d, 1 + h.length + t.length); this.w.send(u); }
  close() { this.onclose = this.onmsg = () => {}; clearInterval(this.ping); try { if (this.w.readyState === 1) this.w.send(new Uint8Array([0xe0, 0])); this.w.close(); } catch (e) {} }
}
const base = c => 'puchu-night-market/v1/' + c + '/';

/* 房主：直連和轉送站同時開著，家人從哪邊進來都行 */
PJ.DualHost = class {
  constructor(code) {
    this.every = 2; this.red = 0; this.code = code; this.onjoin = this.onmsg = this.onleave = this.onopen = this.onerr = () => {}; this.m = {}; this.q = []; this.up = false; this.dead = 0; this.off = false;
    const up = () => { if (!this.up && !this.off) { this.up = true; this.onopen(); } }, down = e => { if (++this.dead === 1 + PJ.relays.length && !this.up && !this.off) { this.close(); this.onerr(e); } };
    PJ.relays.forEach((url, i) => { let first = true; const go = () => { if (this.off) return; const q = this.q[i] = new Mq(url, [base(code) + 'h'], [base(code) + 'a', '{"t":"_gone"}']); q.onopen = () => { first = false; up(); }; q.onmsg = o => this.got(i, o); q.onclose = () => { if (first) { first = false; down('network'); } setTimeout(go, 4000); }; }; go(); });
    this.tm = setInterval(() => { const n = Date.now(); this.q.forEach((q, i) => { if (Object.values(this.m).some(c => c.i === i)) q.pub(base(code) + 'a', { t: '_ka' }); }); for (const id in this.m) if (n - this.m[id].at > 20000) this.gone(id); }, 5000);
    PJ.loadPeer().then(() => { if (this.off) return; const p = this.p = new PJ.PeerHost(code); p.onopen = up; p.onmsg = (id, m) => this.onmsg(id, m); p.onleave = id => this.onleave(id); p.onerr = e => { if (e === 'dup') { this.up = true; this.close(); this.onerr('dup'); } else down(e); }; }, () => down('network'));
  }
  got(i, o) {
    if (!o || typeof o.f !== 'string' || !/^r[a-z0-9]{4,24}$/.test(o.f)) return; const id = o.f, m = o.m; if (!m) return;
    if (m.t === '_who') { this.q[i].pub(base(this.code) + 'c/' + id, { t: '_here' }); return; }
    const c = this.m[id]; if (m.t === 'bye') { if (c) { this.onmsg(id, m); this.gone(id); } return; } if (!c) { if (m.t !== 'hi') return; this.m[id] = { i, at: 0 }; this.onjoin(id); } this.m[id].at = Date.now(); if (m.t !== '_ka') this.onmsg(id, m);
  }
  gone(id) { if (this.m[id]) { delete this.m[id]; this.onleave(id); } }
  send(id, o) { const c = this.m[id]; if (c) this.q[c.i].pub(base(this.code) + 'c/' + id, o); else if (this.p) this.p.send(id, o); }
  all(o) { if (this.p) this.p.all(o); const s = new Set(Object.values(this.m).map(c => c.i)); for (const i of s) this.q[i].pub(base(this.code) + 'a', o); }
  close() { this.off = true; clearInterval(this.tm); this.q.forEach(q => { q.pub(base(this.code) + 'a', { t: '_gone' }); q.close(); }); if (this.p) this.p.close(); }
};

/* 轉送站這條線：幾個站一起問「房主在嗎」，誰先回就用誰（通常就是最近的） */
class MqLink {
  constructor(code) {
    this.every = 2; this.red = 0; this.onmsg = this.onclose = this.onopen = () => {}; this.id = 'r' + rid(); this.code = code; this.l = []; const me = base(code) + 'c/' + this.id; let bad = 0;
    PJ.relays.forEach((url, i) => { const q = this.l[i] = new Mq(url, [me, base(code) + 'a'], [base(code) + 'h', JSON.stringify({ f: this.id, m: { t: 'bye' } })]); const ask = () => { if (!this.q) q.pub(base(code) + 'h', { f: this.id, m: { t: '_who' } }); };
      q.onopen = () => { ask(); q.a = setInterval(ask, 1200); }; q.onclose = () => { clearInterval(q.a); if (this.q === q) this.fail('連線中斷了'); else if (++bad === PJ.relays.length && !this.q) this.fail('連不上轉送站'); };
      q.onmsg = o => { if (!o) return; if (!this.q) { if (o.t !== '_here') return; this.q = q; this.at = Date.now(); this.l.forEach(x => { clearInterval(x.a); if (x !== q) x.close(); }); this.ka = setInterval(() => { this.send({ t: '_ka' }); if (Date.now() - this.at > 20000) this.fail('房主離開了'); }, 5000); this.onopen(); return; } if (this.q !== q) return; this.at = Date.now(); if (o.t === '_gone') this.fail('房主離開了'); else if (o.t[0] !== '_') this.onmsg(o); }; });
  }
  fail(r) { const f = this.onclose; this.onclose = () => {}; this.close(); f(r); }
  send(o) { if (this.q) this.q.pub(base(this.code) + 'h', { f: this.id, m: o }); }
  close() { this.onclose = () => {}; clearInterval(this.ka); this.l.forEach(q => { clearInterval(q.a); q.close(); }); }
}
PJ.MqLink = MqLink; PJ.Mq = Mq;

/* 家人：先直連，5 秒沒通就加開轉送站，先通的留下 */
PJ.DualLink = class {
  constructor(code) {
    this.every = 2; this.red = 3; this.onmsg = this.onclose = this.onopen = () => {}; this.c = []; let relay = false, bad = 0;
    const add = l => { this.c.push(l); l.onopen = () => { if (this.w || this.off) return l.close(); this.w = l; this.id = l.id; this.red = l.red; this.via = l instanceof MqLink ? 'relay' : 'direct'; clearTimeout(this.t); clearTimeout(this.t2); this.c.forEach(x => { if (x !== l) x.close(); }); this.onopen(); }; l.onmsg = m => { if (this.w === l) this.onmsg(m); }; l.onclose = r => { if (this.w === l) this.fail(r); else if (!this.w) { bad++; if (!relay) second(); else if (bad >= 2) this.fail('連不上這個房號，請房主確認還開著'); } }; };
    const second = () => { if (relay || this.w || this.off) return; relay = true; add(new MqLink(code)); };
    this.t2 = setTimeout(second, 5000); this.t = setTimeout(() => this.fail('等太久了，請確認房號，也請房主保持畫面開著'), 22000);
    PJ.loadPeer().then(() => { if (!this.off && !this.w) add(new PJ.PeerLink(code)); }, () => { bad++; second(); });
  }
  fail(r) { const f = this.onclose; this.onclose = () => {}; this.close(); f(r); }
  send(o) { if (this.w) this.w.send(o); }
  close() { this.off = true; this.onclose = () => {}; clearTimeout(this.t); clearTimeout(this.t2); this.c.forEach(l => l.close()); }
};
})(typeof window !== 'undefined' ? window : globalThis);
