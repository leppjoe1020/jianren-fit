/* 動畫關節角度必須和文字要領一致：文字說「大腿至少平行」，動畫就要蹲到平行 */
import { describe, it, expect } from 'vitest';
import { EX, PAGES } from '../../src/data.js';
import { solve, poseAt, drawScene } from '../../src/anim.js';

const at = (id, k) => { const ex = EX[id], p = poseAt(ex, k); return { p, ...solve(ex, p) }; };
const ang = (A, B) => Math.atan2(B[0] - A[0], B[1] - A[1]) * 180 / Math.PI;              // 0 = 朝下、90 = 朝右
const joint = (A, B, C) => { const a = [A[0] - B[0], A[1] - B[1]], c = [C[0] - B[0], C[1] - B[1]]; return Math.acos(Math.max(-1, Math.min(1, (a[0] * c[0] + a[1] * c[1]) / (Math.hypot(...a) * Math.hypot(...c))))) * 180 / Math.PI; };   // 關節夾角，180 = 伸直
const elbow = J => joint(J.sh, J.elb, J.hand), knee = J => joint(J.hip, J.knee, J.ank);

describe('動畫角度與文字一致', () => {
  it('深蹲：大腿至少與地面平行、槓在腳掌中段上方、腳掌踩平', () => { const b = at('squat', 1); expect(b.hip[1]).toBeGreaterThanOrEqual(b.knee[1]); expect(Math.abs(b.hand[0] - (b.ank[0] + 5))).toBeLessThan(6); expect(Math.abs(b.toe[1] - b.ank[1])).toBeLessThan(1); });
  it('RDL：膝蓋只微彎、槓貼近腿、降到膝蓋以下', () => { const a = at('rdl', 0), b = at('rdl', 1); expect(knee(a)).toBeGreaterThan(160); expect(knee(b)).toBeGreaterThan(140); expect(b.hand[1]).toBeGreaterThan(b.knee[1]); expect(Math.abs(b.hand[0] - (b.ank[0] + 5))).toBeLessThan(8); });
  it('腿推舉：底部膝約 90°、頂端不鎖死', () => { expect(Math.abs(knee(at('leg-press', 1)) - 90)).toBeLessThan(5); expect(knee(at('leg-press', 0))).toBeLessThan(172); });
  it('分腿蹲：後膝接近地面但不撞地', () => { const b = at('bulgarian', 1); expect(b.knee2[1]).toBeGreaterThan(148); expect(b.knee2[1]).toBeLessThan(166); });
  it('臀推：頂端軀幹水平、小腿垂直', () => { const b = at('hip-thrust', 1); expect(Math.abs(b.sh[1] - b.hip[1])).toBeLessThan(2); expect(Math.abs(b.ank[0] - b.knee[0])).toBeLessThan(2); });
  it('後踢：髖伸展不超過 20°，不靠拱腰', () => { const b = at('kickback', 1); expect(Math.abs(ang(b.hip, b.knee2)) - b.p.t).toBeLessThanOrEqual(20); });
  it('臥推：底部前臂接近垂直', () => { const b = at('bench', 1); expect(Math.abs(Math.abs(ang(b.elb, b.hand)) - 180)).toBeLessThan(12); });
  it('臂屈伸類：上臂不低於水平', () => { for (const id of ['dips', 'bench-dip']) { const b = at(id, 1); expect(b.elb[1]).toBeGreaterThanOrEqual(b.sh[1]); } expect(at('dips', 1).p.t).toBeGreaterThanOrEqual(20); expect(at('dips', 1).p.t).toBeLessThanOrEqual(30); });
  it('機械推胸：握把走直線、不掉到腰', () => { const y = [0, .25, .5, .75, 1].map(k => at('machine-press', k).hand[1]); expect(Math.max(...y) - Math.min(...y)).toBeLessThan(8); });
  it('夾胸、反向飛鳥、彎舉：該固定的角度全程不變', () => { expect(EX['pec-deck'].b.bend).toBe(EX['pec-deck'].a.bend); expect(EX['reverse-fly'].b.bend).toBe(EX['reverse-fly'].a.bend); for (const id of ['barbell-curl', 'incline-curl', 'preacher', 'hammer', 'cable-curl', 'pushdown', 'skull', 'overhead-ext']) { const a = at(id, 0), b = at(id, 1); expect(Math.abs(ang(a.sh, a.elb) - ang(b.sh, b.elb))).toBeLessThan(7); } });
  it('伏地挺身：頂端手臂伸直、身體一直線', () => { for (const id of ['push-up', 'close-pushup']) { const a = at(id, 0); expect(elbow(a)).toBeGreaterThan(165); expect(joint(a.sh, a.hip, a.knee)).toBeGreaterThan(178); } });
  it('坐姿划船：前後擺動不超過 15°', () => { expect(Math.abs(EX['cable-row'].a.t - EX['cable-row'].b.t)).toBeLessThanOrEqual(15); });
  it('直臂下壓：手回到眼睛高度、手肘鎖住', () => { const a = at('straight-arm', 0), b = at('straight-arm', 1); expect(Math.abs(a.hand[1] - a.head[1])).toBeLessThan(8); expect(Math.abs(elbow(a) - elbow(b))).toBeLessThan(6); });
  it('繩索下壓：還原到前臂約與地面平行就停', () => { const a = at('pushdown', 0); expect(Math.abs(ang(a.elb, a.hand) - 90)).toBeLessThan(15); });
  it('牧師椅：前臂不舉過垂直', () => { expect(EX.preacher.b.fa).toBeLessThanOrEqual(180); });
  it('側平舉：手與手肘不高過肩太多', () => { expect(EX.lateral.b.A).toBeLessThanOrEqual(90); expect(EX.lateral.b.F).toBeLessThanOrEqual(92); });
  it('臉拉：手肘全程在肩高附近，不會中途掉下去', () => { for (const k of [0, .25, .5, .75, 1]) expect(poseAt(EX['face-pull'], k).A).toBeGreaterThan(88); });
  it('滑輪捲腹：髖幾乎不動、靠脊椎彎曲', () => { const { a, b } = EX['cable-crunch']; expect(b.t - a.t).toBeLessThan(25); expect(b.curl - a.curl).toBeGreaterThan(50); });
  it('棒式抬腿：腳離地約一個拳頭，不是踢高', () => { const a = at('plank-lift', 0), b = at('plank-lift', 1), up = a.ank2[1] - b.ank2[1]; expect(up).toBeGreaterThan(7); expect(up).toBeLessThan(16); });
  it('健腹輪：推到底時從膝到肩接近一直線', () => { const b = at('ab-wheel', 1); expect(joint(b.sh, b.hip, b.knee)).toBeGreaterThan(165); });
  it('擺盪：後擺時壺鈴高過膝蓋、頂端站直不後仰', () => { const a = at('kb-swing', 0), b = at('kb-swing', 1); expect(a.hand[1]).toBeLessThan(a.knee[1]); expect(b.p.t).toBeGreaterThanOrEqual(0); });
  it('火箭推：蹲到大腿平行、頭頂不後仰', () => { const ex = EX['kb-thruster'], J = solve(ex, ex.cycle(.44)); expect(J.hip[1]).toBeGreaterThanOrEqual(J.knee[1] - 1); expect(ex.cycle(.86).t).toBeGreaterThanOrEqual(0); });
  it('單腿 RDL：軀幹接近水平、後腿和軀幹成一直線', () => { const b = at('kb-sl-rdl', 1); expect(b.p.t).toBeGreaterThanOrEqual(75); expect(joint(b.sh, b.hip, b.knee2)).toBeGreaterThan(165); });
  it('土耳其起立：持鈴手臂始終垂直', () => { for (const k of [0, .5, 1]) { const J = at('kb-tgu', k); expect(Math.abs(J.hand[0] - J.sh[0])).toBeLessThan(2); } });
  it('光環繞頭：正面視角的左右沒有寫反', () => { const ex = EX['kb-halo'], q = ex.cycle(.25); expect((q.tLx + q.tRx) / 2).toBeGreaterThan(120); expect(ex.cycleLabel(.25)).toContain('左耳'); });   // 面向觀眾，畫面右邊＝本人左邊
});

describe('動作內容完整', () => {
  it('53 個動作，每個都有男女處方、4 步驟要領、至少 2 個提醒', () => { expect(Object.keys(EX)).toHaveLength(53); for (const ex of Object.values(EX)) { expect(ex.steps).toHaveLength(4); expect(ex.tips.length).toBeGreaterThanOrEqual(2); for (const g of ['m', 'f']) { expect(ex.rx[g].tempo).toHaveLength(4); expect(ex.rx[g].rest).toBeTruthy(); } } });
  it('每個動作的動畫整段都畫得出來、沒有 NaN、不會跑出畫面太多', () => { for (const ex of Object.values(EX)) for (let u = 0; u <= 1; u += .1) { const s = drawScene(ex, u, .8, u); expect(s).not.toMatch(/NaN|undefined/); const z = v => ex.zoom ? 168 + (v - 168) * ex.zoom : v; for (const m of s.matchAll(/c[xy]="([-\d.]+)"/g)) { expect(z(+m[1])).toBeGreaterThan(-12); expect(z(+m[1])).toBeLessThan(252); } } });
  it('每頁的重點比例加起來是 100%', () => { for (const P of Object.values(PAGES)) for (const g of ['m', 'f']) expect(P.ratio[g].reduce((a, [, v]) => a + v, 0)).toBe(100); });
  it('沒有已知的錯別字與站不住腳的說法', () => { const all = JSON.stringify([EX, PAGES]); for (const w of ['驅幹', '頸部變粗', '最常見的來源', '中縫\'', '2/3 體積']) expect(all).not.toContain(w); });
});
