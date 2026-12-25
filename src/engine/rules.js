/* =====================================================================
 * 建議規則的依據。level：
 *   strong 系統性回顧／立場聲明支持   mid 有研究支持但有限或間接   rule 經驗法則（證據薄弱，門檻由本站設定）
 * 每一條建議都會指向這裡，畫面上「為什麼」直接顯示。
 * ===================================================================== */
export const LEVELS = {
  strong: { l: '證據較強', d: '立場聲明或統合分析支持' },
  mid: { l: '部分支持', d: '有研究支持，但樣本小或間接' },
  rule: { l: '經驗法則', d: '證據薄弱；門檻是本站的保守設定' },
};
export const SOURCES = {
  acsm2026: { t: 'ACSM 2026 阻力訓練立場聲明（系統性回顧總覽）', u: 'https://doi.org/10.1249/MSS.0000000000003897' },
  acsm2009: { t: 'ACSM 2009 健康成人阻力訓練漸進模式', u: 'https://doi.org/10.1249/MSS.0b013e3181915670' },
  plotkin2022: { t: 'Plotkin 2022：加重與加次數的比較（8 週）', u: 'https://doi.org/10.7717/peerj.14142' },
  pelland2024: { t: 'Pelland 2024 預印本：每週組數與頻率的劑量反應', u: 'https://sportrxiv.org/index.php/server/preprint/view/460' },
  iversen2021: { t: 'Iversen 2021：時間有限時怎麼練（敘述性回顧）', u: 'https://doi.org/10.1007/s40279-021-01490-1' },
  bosquet2013: { t: 'Bosquet 2013：停練對肌力影響的統合分析', u: 'https://pubmed.ncbi.nlm.nih.gov/23347054/' },
  mcmaster2013: { t: 'McMaster 2013：肌力的維持與流失速度', u: 'https://doi.org/10.1007/s40279-013-0031-3' },
  halonen2024: { t: 'Halonen 2024：停練 10 週再恢復的追蹤', u: 'https://pubmed.ncbi.nlm.nih.gov/39364857/' },
  bell2023: { t: 'Bell 2023：減量週的國際專家共識', u: 'https://doi.org/10.1186/s40798-023-00633-0' },
  coleman2024: { t: 'Coleman 2024：完全停練一週的隨機試驗', u: 'https://doi.org/10.7717/peerj.16777' },
  schumann2022: { t: 'Schumann 2022：有氧與肌力並行的統合分析', u: 'https://doi.org/10.1007/s40279-021-01587-7' },
  craven2022: { t: 'Craven 2022：急性睡眠不足對表現的統合分析', u: 'https://doi.org/10.1007/s40279-022-01706-y' },
  halperin2022: { t: 'Halperin 2022：自估「還能做幾下」的準確度', u: 'https://pure.solent.ac.uk/en/publications/accuracy-in-predicting-repetitions-to-task-failure-in-resistance-/' },
  recovery2017: { t: '2017 恢復時程研究：做到力竭與否的 72 小時比較（10 人）', u: 'https://doi.org/10.1007/s00421-017-3725-7' },
  impellizzeri2020: { t: 'Impellizzeri 2020：訓練負荷與受傷預測的方法問題', u: 'https://doi.org/10.4085/1062-6050-501-19' },
  hickmott2022: { t: 'Hickmott 2022：依當天狀態調整的統合分析', u: 'https://doi.org/10.1186/s40798-021-00404-9' },
  hpaHeart: { t: '國民健康署：運動中出現不適要停止並就醫', u: 'https://www.mohw.gov.tw/fp-2629-18992-1.html' },
  osuRhabdo: { t: '俄亥俄州立大學：運動引起的橫紋肌溶解', u: 'https://health.osu.edu/wellness/exercise-and-nutrition/exercise-induced-rhabdomyolysis' },
  hpaKcal: { t: '衛生福利部：控制體重時每日不低於 1200 大卡', u: 'https://www.mohw.gov.tw/cp-2704-25356-1.html' },
};
export const RULES = {
  progress: { t: '做滿次數才加重', level: 'mid', src: ['acsm2009', 'acsm2026', 'plotkin2022'],
    d: '同一個重量每組都做到次數上限、而且還有餘力，下次才加一級；一次加幅不超過 10%。加不了這麼小的重量時，先加次數，效果相近。' },
  addReps: { t: '還沒到上限就先加次數', level: 'mid', src: ['plotkin2022', 'acsm2009'], d: '重量不變、每組多做 1 下，也是漸進。' },
  start: { t: '第一次先找重量', level: 'rule', src: ['halperin2022'], d: '參考重量由體重粗估、刻意偏輕。以「做完還能再做 3 下左右」為準，不是照數字硬撐。' },
  layoff: { t: '停練回來先降量', level: 'mid', src: ['mcmaster2013', 'bosquet2013', 'halonen2024', 'osuRhabdo'],
    d: '肌力大約 3 週內大致守得住，之後流失變快；重新開始後恢復得也快。降多少是本站的保守設定，重點是避免久沒練突然做滿量。' },
  regress: { t: '連續退步就退一步', level: 'rule', src: ['bell2023', 'hickmott2022'], d: '同一動作連續 3 次表現下滑，先降 10% 重量並少做一組，把動作與恢復找回來。' },
  plateau: { t: '卡關就退一級重來', level: 'rule', src: [], d: '同一重量 3 週以上沒有進展時，退 5–10% 再往上推，或換一個類似動作。這是教練常用的做法，沒有直接的比較研究。' },
  deload: { t: '減量週', level: 'rule', src: ['bell2023', 'coleman2024'],
    d: '連續 6 週高訓練量後排一週輕鬆的：組數減半、重量略降，但不是停練。專家共識支持減量，不過隨機試驗沒有看到額外增肌，所以標為經驗法則。' },
  volume: { t: '每週組數', level: 'strong', src: ['acsm2026', 'pelland2024', 'iversen2021'],
    d: '每個肌群每週約 10 組以上增肌效果較好、越多越遞減；時間不夠時 4 組也有基本效果。間接練到的以半組計。' },
  ramp: { t: '訓練量慢慢加', level: 'rule', src: ['impellizzeri2020'], d: '每週組數不會比你最近的平均多太多。「每週最多加 10%」並沒有可靠證據，這裡只是避免一下子爆量。' },
  recover: { t: '同部位隔 48 小時', level: 'mid', src: ['recovery2017', 'acsm2026'], d: '沒做到力竭多半 1–2 天就恢復；練得多或做到力竭會再慢一點。每個部位每週練 2 次左右就夠。' },
  rest: { t: '休息日', level: 'rule', src: [], d: '連續練 3 天就排一天休息或輕鬆活動。沒有研究能給出精確天數，這是保守的上限。' },
  classes: { t: '團課也算疲勞', level: 'mid', src: ['schumann2022'], d: '有氧和重訓並行不會妨礙增肌與最大肌力；只是隔天同一部位會累，所以先練別的部位。各堂課的疲勞分數是本站估計。' },
  energy: { t: '沒力的日子', level: 'mid', src: ['craven2022', 'hickmott2022'], d: '睡不到 6 小時，肌力平均約少 3%、多次數的表現掉更多。不加重、少做一組，保住習慣就好。' },
  time: { t: '時間不夠時', level: 'mid', src: ['iversen2021'], d: '優先留下多關節的主項（推、拉、腿），小肌群動作用超級組交替做。' },
  neglect: { t: '太久沒練的部位先補', level: 'rule', src: ['acsm2026'], d: '立場聲明建議每週兩次以上、涵蓋所有主要肌群。超過 10 天沒練到的大肌群會自動排進來。' },
  pain: { t: '痛就停', level: 'strong', src: ['hpaHeart', 'osuRhabdo'], d: '疼痛不是訓練量問題，網站不開處方。先停下來，讓醫師或物理治療師評估。' },
  novice: { t: '新手先用固定軌跡', level: 'rule', src: ['acsm2026'], d: '機械與自由重量的效果差不多，先選好上手、好控制的動作。' },
};
