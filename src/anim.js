/* =====================================================================
 * 動作動畫引擎 Figure Engine
 * 以「關節角度」描述姿勢（起始 a → 終點 b），依 Tempo 節奏補間：
 *   正向運動學 (FK) 算出每個關節座標，必要時用 2 節 IK 固定手的位置。
 * 角度定義：0° = 朝下、90° = 朝右（面向方向）、180° = 朝上、-90° = 朝左
 * ===================================================================== */
const D2R = Math.PI / 180;
const dirv = a => [Math.sin(a * D2R), Math.cos(a * D2R)];
const SEG = { t: 56, h: 72, ua: 30, fa: 28, th: 40, sh: 38, ft: 11 };
const addv = (P, a, l) => { const d = dirv(a); return [P[0] + d[0] * l, P[1] + d[1] * l]; };
const subv = (P, a, l) => { const d = dirv(a); return [P[0] - d[0] * l, P[1] - d[1] * l]; };
const fx = v => v.toFixed(1);

function ik(S, H, a, b, pref) {
  const dx = H[0] - S[0], dy = H[1] - S[1];
  let d = Math.hypot(dx, dy);
  d = Math.min(Math.max(d, Math.abs(a - b) + 0.01), a + b - 0.01);
  const base = Math.atan2(dy, dx), A = Math.acos((a * a + d * d - b * b) / (2 * a * d));
  const c = [base + A, base - A].map(r => [S[0] + Math.cos(r) * a, S[1] + Math.sin(r) * a]);
  const pick = { up: (p, q) => p[1] < q[1], down: (p, q) => p[1] > q[1], left: (p, q) => p[0] < q[0], right: (p, q) => p[0] > q[0] }[pref || 'up'];
  const E = pick(c[0], c[1]) ? c[0] : c[1];
  const ex = H[0] - E[0], ey = H[1] - E[1], el = Math.hypot(ex, ey) || 1;
  return [E, [E[0] + ex / el * b, E[1] + ey / el * b]];
}

function solve(ex, p) {
  const tA = 180 - p.t;
  let hip, sh, elb, hand, knee, ank;
  if (ex.root === 'ankle') { ank = [p.x, p.y]; knee = subv(ank, p.sh, SEG.sh); hip = subv(knee, p.th, SEG.th); }
  else if (ex.root === 'hand') { hand = [p.x, p.y]; elb = subv(hand, p.fa, SEG.fa); sh = subv(elb, p.ua, SEG.ua); hip = subv(sh, tA, SEG.t); }
  else hip = [p.x, p.y];
  /* 捲腹類動作：骨盆角度 t 不變、上半段脊椎再往前彎 curl 度 */
  const uA = p.curl ? tA - p.curl : tA; let mid = null;
  if (!sh) { if (p.curl) { mid = addv(hip, tA, SEG.t * .45); sh = addv(mid, uA, SEG.t * .55); } else sh = addv(hip, tA, SEG.t); }
  if (!knee) {
    if (ex.footFix) [knee, ank] = ik(hip, ex.footFix, SEG.th, SEG.sh, ex.knee || 'up');
    else { knee = addv(hip, p.th, SEG.th); ank = addv(knee, p.sh, SEG.sh); }
  }
  const u = dirv(tA), n = [-u[1], u[0]];           // u：軀幹向上方向；n：身體正面
  const J = { hip, sh, knee, ank, u, n, mid, head: mid ? addv(sh, uA, SEG.h - SEG.t) : addv(hip, tA, SEG.h) };
  if (mid) J.uu = dirv(uA);
  const flat = ex.root === 'ankle' && Math.abs(p.sh) < 60;           // 站著的動作：腳掌踩平，不跟著小腿傾斜
  J.toe = addv(ank, p.ft != null ? p.ft : flat ? 90 : p.sh + 90, SEG.ft);
  if (ex.foot2Fix) { [J.knee2, J.ank2] = ik(hip, ex.foot2Fix, SEG.th, SEG.sh, 'down'); J.toe2 = addv(J.ank2, ex.ft2 != null ? ex.ft2 : 90, SEG.ft); }
  else if (p.th2 != null) { J.knee2 = addv(hip, p.th2, SEG.th); J.ank2 = addv(J.knee2, p.sh2, SEG.sh); J.toe2 = addv(J.ank2, p.ft2 != null ? p.ft2 : p.sh2 + 90, SEG.ft); }
  if (!elb) {
    let T = ex.handFix;
    if (p.hx != null) T = [p.hx, p.hy];
    if (ex.handTo === 'hip') T = [hip[0] + n[0] * 9, hip[1] + n[1] * 9];
    if (ex.handTo === 'head') { const v = J.uu || u, m = [-v[1], v[0]]; T = [sh[0] + v[0] * 4 + m[0] * 8, sh[1] + v[1] * 4 + m[1] * 8]; }
    if (ex.handTo === 'chest') T = [hip[0] + u[0] * 40 + n[0] * 7, hip[1] + u[1] * 40 + n[1] * 7];
    if (T) [elb, hand] = ik(sh, T, SEG.ua, SEG.fa, ex.elbow);
    else { elb = addv(sh, p.ua, SEG.ua); hand = addv(elb, p.fa, SEG.fa); }
  }
  J.elb = elb; J.hand = hand;
  return J;
}

const ln = (A, B, cls, w) => `<line x1="${fx(A[0])}" y1="${fx(A[1])}" x2="${fx(B[0])}" y2="${fx(B[1])}" class="${cls}" stroke-width="${w}"/>`;
const pline = (pts, cls, w) => `<polyline points="${pts.map(P => fx(P[0]) + ',' + fx(P[1])).join(' ')}" class="${cls}" stroke-width="${w}" stroke-linejoin="round"/>`;
const circ = (P, r, cls) => `<circle cx="${fx(P[0])}" cy="${fx(P[1])}" r="${r}" class="${cls}"/>`;
function band(A, B, f0, f1, o, w) {
  const dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l * o, ny = dx / l * o;
  return ln([A[0] + dx * f0 + nx, A[1] + dy * f0 + ny], [A[0] + dx * f1 + nx, A[1] + dy * f1 + ny], 'hl', w || 7);
}
const segPoint = (A, B, f, o) => { const dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy) || 1; return [A[0] + dx * f - dy / l * o, A[1] + dy * f + dx / l * o]; };

/* 目標肌群高亮（Target Muscle） */
const MUSCLE = {
  chest: J => band(J.hip, J.sh, .6, .9, 5),
  upperChest: J => band(J.hip, J.sh, .76, .98, 5),
  lowerChest: J => band(J.hip, J.sh, .5, .74, 5),
  core: J => band(J.hip, J.sh, .12, .5, 4, 6),
  frontDelt: J => circ([J.sh[0] + J.n[0] * 3, J.sh[1] + J.n[1] * 3], 6, 'hlf'),
  triceps: J => band(J.sh, J.elb, .15, .85, 3.5, 6),
  quads: J => band(J.hip, J.knee, .12, .88, -4.5, 7.5),
  hams: J => band(J.hip, J.knee, .15, .88, 4.5, 7),
  abs: J => band(J.hip, J.sh, .12, .7, 4.5, 7),
  lowerAbs: J => band(J.hip, J.sh, .04, .4, 4.5, 7.5),
  forearm: J => band(J.elb, J.hand, .08, .55, -3, 5.5),
  hipFlexor: J => J.knee2 ? band(J.hip, J.knee2, .04, .55, -4.5, 7) : '',
  lats: J => band(J.hip, J.sh, .42, .84, -5, 7.5),
  midBack: J => band(J.hip, J.sh, .74, .97, -5, 7),
  erectors: J => band(J.hip, J.sh, .05, .45, -4, 6),
  biceps: J => band(J.sh, J.elb, .15, .85, -3.5, 6),
  rearDelt: J => circ([J.sh[0] - J.n[0] * 3, J.sh[1] - J.n[1] * 3], 6, 'hlf'),
  glutes: J => circ([J.hip[0] - J.n[0] * 6 + J.u[0] * 2, J.hip[1] - J.n[1] * 6 + J.u[1] * 2], 8, 'hlf'),
};

/* 壺鈴：H = 握把位置、C = 鐘體中心 */
const kbSvg = (H, C, r = 8.5) => ln(H, C, 'gl', 3) + circ(C, r, 'kbb') + `<circle cx="${fx(H[0])}" cy="${fx(H[1])}" r="4.2" class="kbh" stroke-width="2.6"/>`;
function kbAt(J, g) {
  const H = J.hand, r = g.r || 8.5;
  if (g.mode === 'drop') return kbSvg(H, [H[0] + (g.ox || 0), H[1] + (g.oy != null ? g.oy : r + 3)], r);
  const dx = H[0] - J.elb[0], dy = H[1] - J.elb[1], l = Math.hypot(dx, dy) || 1;   // 沿前臂延伸（擺盪時鐘體與手臂成一直線）
  return kbSvg(H, [H[0] + dx / l * (r + 4), H[1] + dy / l * (r + 4)], r);
}

function gearSvg(ex, J, front) {
  return (ex.gear || []).filter(g => !!g.back !== front).map(g => {
    const P = J[g.at];
    switch (g.k) {
      case 'plate': return circ(P, g.r || 14, 'plate') + circ(P, 2.5, 'hub');
      case 'db': return circ(P, 8, 'plate') + circ(P, 2, 'hub');
      case 'wheel': return circ(P, 8.5, 'plate') + circ(P, 2.5, 'hub');
      case 'hipbar': { const C = [J.hip[0] + J.n[0] * 12, J.hip[1] + J.n[1] * 12]; return circ(C, 14, 'plate') + circ(C, 2.5, 'hub'); }
      case 'pad': { const C = segPoint(J[g.seg[0]], J[g.seg[1]], g.f, g.o); return (g.lever ? ln(J[g.seg[0]], C, 'gl', 4) : '') + circ(C, g.r || 7, 'pad'); }
      case 'line': return ln(P, g.to, 'gl', g.w || 4);
      case 'cable': return ln(P, g.to, 'cab', 1.6);
      case 'kb': return kbAt(J, g);
      case 'grip': return ln([P[0], P[1] - 8], [P[0], P[1] + 8], 'gl', 5);
      case 'sled': { const td = g.td, pp = g.pp, C = [J.ank[0] + td[0] * 6, J.ank[1] + td[1] * 6];
        return ln([C[0] + pp[0] * 9, C[1] + pp[1] * 9], [C[0] - pp[0] * 20, C[1] - pp[1] * 20], 'sled', 6); }
      default: return '';
    }
  }).join('');
}

function drawSide(ex, p, I) {
  const J = solve(ex, p);
  const W = 6.5; let s = gearSvg(ex, J, false);
  const leg1 = pline([J.hip, J.knee, J.ank, J.toe], ex.swap ? 'bd' : 'b', W);
  const leg2 = J.knee2 ? pline([J.hip, J.knee2, J.ank2, J.toe2], ex.swap ? 'b' : 'bd', W) : '';
  s += ex.swap ? leg1 : leg2;
  const a2 = p.a2x != null ? [p.a2x, p.a2y] : ex.arm2Fix;
  if (a2) { const [E2, H2] = ik(J.sh, a2, SEG.ua, SEG.fa, ex.arm2Pref || 'right'); s += pline([J.sh, E2, H2], 'bd', 6); }
  const hu = J.uu || J.u, neck = [J.head[0] - hu[0] * 9, J.head[1] - hu[1] * 9];
  s += (J.mid ? `<path d="M${J.hip.map(fx).join(' ')} Q${J.mid.map(fx).join(' ')} ${J.sh.map(fx).join(' ')}" class="b" stroke-width="9"/>` : ln(J.hip, J.sh, 'b', 9)) + ln(J.sh, neck, 'b', 5);
  s += ex.swap ? leg2 : leg1;
  s += pline([J.sh, J.elb, J.hand], 'b', 6);
  s += circ(J.head, 9.5, 'hd');
  s += `<g class="hlg" opacity="${(0.3 + 0.7 * I).toFixed(2)}">${(ex.muscles || []).map(m => MUSCLE[m] ? MUSCLE[m](J) : '').join('')}</g>`;
  s += gearSvg(ex, J, true);
  return s;
}

/* 俯視圖（水平面動作：夾胸、反向飛鳥、肩外旋）
 * 每隻手：a = 上臂角度（0 = 向外側、90 = 向前、-90 = 向後），b = 前臂相對彎曲，l = 上臂投影長度 */
const TOPHL = {
  chestTop: '<ellipse cx="107" cy="99" rx="11" ry="6" class="hlf"/><ellipse cx="133" cy="99" rx="11" ry="6" class="hlf"/>',
  coreTop: '<ellipse cx="120" cy="121" rx="27" ry="9" class="hlf" opacity=".85"/>',
  rearDeltTop: '<ellipse cx="96" cy="117" rx="9" ry="6" class="hlf"/><ellipse cx="144" cy="117" rx="9" ry="6" class="hlf"/><ellipse cx="120" cy="121" rx="14" ry="5" class="hlf" opacity=".6"/>',
  cuffTop: '<ellipse cx="141" cy="118" rx="9" ry="6" class="hlf"/>',
};
function drawTop(ex, p, I) {
  const SR = [142, 110], SL = [98, 110];
  const arm = (S, sg, a, bend, l) => {
    const A = a * D2R, B = (a + bend) * D2R;
    const E = [S[0] + sg * Math.cos(A) * l, S[1] - Math.sin(A) * l];
    return [S, E, [E[0] + sg * Math.cos(B) * 28, E[1] - Math.sin(B) * 28]];
  };
  const R = arm(SR, 1, p.aR ?? p.a, p.bR ?? p.bend, p.lR ?? 30), Lf = arm(SL, -1, p.aL ?? p.a, p.bL ?? p.bend, p.lL ?? 30);
  const H = { hR: R[2], hL: Lf[2] };
  let s = (ex.topGear || []).filter(g => g.back).map(g => ln(H[g.at], g.to, 'cab', 1.6)).join('');
  s += `<g class="hlg" opacity="${(0.3 + 0.7 * I).toFixed(2)}">${(ex.muscles || []).map(m => TOPHL[m] || '').join('')}</g>`;
  s += ln(SL, SR, 'b', 11);
  s += pline(R, 'b', 6.5) + pline(Lf, 'b', 6.5);
  s += (ex.topGear || []).filter(g => !g.back).map(g => circ(g.at, g.r || 5, 'pad')).join('');
  if (!ex.noHandles) s += circ(R[2], 5, 'plate') + circ(Lf[2], 5, 'plate');
  s += circ([120, 113], 11, 'hd');
  return s;
}

/* 正面視角（側平舉、肩推、下拉、臉拉）：A = 上臂外展角（0 = 垂下、90 = 水平、180 = 朝上），F = 前臂絕對角，
 * ls = 深度縮短比例（手臂朝向鏡頭時變短） */
function drawFront(ex, p, I) {
  const seat = ex.pose === 'seat', sy = seat ? 72 : 46, hy = seat ? 122 : 98, hd = seat ? 46 : 20;
  const SL = [96, sy], SR = [144, sy], ls = p.ls == null ? 1 : p.ls;
  const arm = (S, sg, A, F) => {
    const E = [S[0] + sg * Math.sin(A * D2R) * 30 * ls, S[1] + Math.cos(A * D2R) * 30 * ls];
    return [S, E, [E[0] + sg * Math.sin(F * D2R) * 28 * ls, E[1] + Math.cos(F * D2R) * 28 * ls]];
  };
  const tgt = (S, x, y, pref) => { const [E, H] = ik(S, [x, y], 30 * ls, 28 * ls, pref); return [S, E, H]; };   // 指定手的位置（IK）
  const R = p.tRx != null ? tgt(SR, p.tRx, p.tRy, ex.elbR || 'right') : arm(SR, 1, p.aR ?? p.A, p.fR ?? p.F);
  const L = p.tLx != null ? tgt(SL, p.tLx, p.tLy, ex.elbL || 'left') : arm(SL, -1, p.aL ?? p.A, p.fL ?? p.F), hR = R[2], hL = L[2];
  let s = '';
  if (ex.guide) s += `<line x1="22" y1="${sy}" x2="218" y2="${sy}" class="guide"/><text x="218" y="${sy + 16}" text-anchor="end" class="lbl">肩高</text>`;
  const gear = front => (ex.gear || []).filter(g => !!g.back !== front).map(g => {
    switch (g.k) {
      case 'dbBar': return [hL, hR].map(h => `<line x1="${fx(h[0] - 9)}" y1="${fx(h[1])}" x2="${fx(h[0] + 9)}" y2="${fx(h[1])}" class="gl" stroke-width="4"/><rect x="${fx(h[0] - 14)}" y="${fx(h[1] - 7)}" width="5" height="14" rx="1.5" class="plate" stroke-width="2"/><rect x="${fx(h[0] + 9)}" y="${fx(h[1] - 7)}" width="5" height="14" rx="1.5" class="plate" stroke-width="2"/>`).join('');
      case 'dbDot': return (g.only === 'R' ? [hR] : [hL, hR]).map(h => circ(h, 6.5, 'plate')).join('');
      case 'bar': { const y = (hL[1] + hR[1]) / 2; return ln([120, y], [120, 0], 'cab', 1.6) + ln([hL[0] - 16, y], [hR[0] + 16, y], 'gl', 5); }
      case 'cableR': return ln(hR, g.to, 'cab', 1.6);
      case 'rope': return ln(hL, hR, 'cab', 2) + circ(hL, 3, 'hub') + circ(hR, 3, 'hub');
      default: return '';
    }
  }).join('');
  s += gear(false);
  if (seat) s += pline([[110, hy], [106, hy + 8], [104, 163], [96, 164]], 'b', 6.5) + pline([[130, hy], [134, hy + 8], [136, 163], [144, 164]], 'b', 6.5);
  else s += pline([[110, hy], [108, 132], [106, 164], [98, 165]], 'b', 6.5) + pline([[130, hy], [132, 132], [134, 164], [142, 165]], 'b', 6.5);
  s += `<polygon points="${SL.join(',')} 108,${hy} 132,${hy} ${SR.join(',')}" class="tf" stroke-width="5"/>`;
  s += ln([120, hd + 9], [120, sy - 6], 'b', 6) + ln([120, sy - 8], SL, 'b', 5) + ln([120, sy - 8], SR, 'b', 5);
  let kb = '';
  if (ex.kb === 'R') kb = kbSvg(hR, [hR[0] + (p.kbx || 0), hR[1] + (p.kby != null ? p.kby : 11)]);
  if (ex.kb === 'both') { const M = [(hL[0] + hR[0]) / 2, (hL[1] + hR[1]) / 2]; kb = kbSvg(M, [M[0] + (p.kbx || 0), M[1] + (p.kby != null ? p.kby : -11)]); }
  const arms = pline(R, 'b', 6) + pline(L, 'b', 6);
  if (p.fh) s += circ([120, hd], 11, 'hd') + arms + kb;   // 手與壺鈴在頭的前方
  else s += kb + arms + circ([120, hd], 11, 'hd');
  const hl = { delts: () => circ([SL[0] - 3, sy + 1], 7.5, 'hlf') + circ([SR[0] + 3, sy + 1], 7.5, 'hlf'), deltR: () => circ([SR[0] + 3, sy + 1], 7.5, 'hlf'),
    lats: () => ln([100, sy + 10], [111, hy - 8], 'hl', 7) + ln([140, sy + 10], [129, hy - 8], 'hl', 7),
    coreF: () => `<ellipse cx="120" cy="${fx((sy + hy) / 2 + 8)}" rx="9" ry="15" class="hlf" opacity=".8"/>`,
    forearmR: () => band(R[1], R[2], .1, .7, 0, 5.5),
    traps: () => ln([120, sy - 8], [102, sy - 2], 'hl', 5) + ln([120, sy - 8], [138, sy - 2], 'hl', 5) };
  s += `<g class="hlg" opacity="${(0.3 + 0.7 * I).toFixed(2)}">${(ex.muscles || []).map(m => hl[m] ? hl[m]() : '').join('')}</g>`;
  s += gear(true);
  if (ex.hangY != null) s = `<g transform="translate(0 ${fx(ex.hangY - (hR[1] + hL[1]) / 2)})">${s}</g>`;   // 懸吊：手固定在槓上，身體上下移動
  return s;
}

const mixPose = (a, b, k) => { const o = {}; for (const key in a) o[key] = b[key] == null ? a[key] : a[key] + (b[key] - a[key]) * k; for (const key in b) if (o[key] == null) o[key] = b[key]; return o; };

export { solve };
export const poseAt = (ex, k) => mixPose(ex.a, ex.b, k);
export function drawScene(ex, k, I, u) {
  const p = ex.cycle ? ex.cycle(u || 0) : mixPose(ex.a, ex.b, k);
  if (ex.view === 'top') return (ex.props || '') + drawTop(ex, p, I) + '<text x="12" y="20" class="lbl">俯視圖</text>';
  const ground = ex.noGround ? '' : '<line x1="8" y1="168" x2="232" y2="168" class="gr"/>';
  if (ex.view === 'front') return ground + (ex.props || '') + drawFront(ex, p, I) + '<text x="12" y="20" class="lbl">正面視角</text>';
  const body = (ex.props || '') + drawSide(ex, p, I);
  return ground + (ex.zoom ? `<g transform="translate(120 168) scale(${ex.zoom}) translate(-120 -168)">${body}</g>` : body);   // zoom：過頭動作縮小以免超出畫面
}

/* 依節奏建立動畫時間軸：tempo = [離心, 底部停頓, 向心, 頂峰停頓]（秒） */
export function buildSeq(first, tempo, labels) {
  const [e, pb, c, pt] = tempo, h = x => Math.max(x, 0.3);
  const seq = first === 'ecc'
    ? [{ k0: 0, k1: 1, d: e, lab: '離心控制 ↓', i: .45 }, { k0: 1, k1: 1, d: h(pb), lab: '底部伸展', i: .55 }, { k0: 1, k1: 0, d: c, lab: '向心發力 ↑', i: 1 }, { k0: 0, k1: 0, d: h(pt), lab: '頂峰鎖定', i: .8 }]
    : [{ k0: 0, k1: 1, d: c, lab: '向心發力', i: 1 }, { k0: 1, k1: 1, d: h(pt), lab: '頂峰收縮', i: 1 }, { k0: 1, k1: 0, d: e, lab: '離心控制', i: .5 }, { k0: 0, k1: 0, d: h(pb), lab: '起始姿勢', i: .35 }];
  if (labels) seq.forEach((x, i) => { if (labels[i]) x.lab = labels[i]; });
  return seq;
}
export function sampleSeq(seq, el) {
  let acc = 0;
  for (const s of seq) {
    if (el <= acc + s.d) { const t = (el - acc) / s.d, e = 0.5 - Math.cos(Math.PI * t) / 2; return { k: s.k0 + (s.k1 - s.k0) * e, i: s.i, lab: s.lab }; }
    acc += s.d;
  }
  const s = seq[seq.length - 1]; return { k: s.k1, i: s.i, lab: s.lab };
}
