/* 開發文件（僅開發者模式可見） */
import React, { useState } from 'react';
import { EX, PAGES } from '../data.js';
import { api } from '../services/api.js';
import { Icon } from '../components/ui.jsx';
import FIREBASE_SRC from '../services/api.firebase.js?raw';
import RULES_SRC from '../../firestore.rules?raw';

export const DOCS = [
  ['網站架構', `/ (SPA，hash 路由)
├─ Navbar：Logo｜男生版/女生版切換｜登入/頭像選單
├─ Tabs（手機版橫向滑動）
│  ├─ #overview   今日處方（TodayCard）→ 打卡與健人榜（CheckinBar）→ 建議分化、排程器、訓練量
│  ├─ #classes    團課（本週課表、分類、上課紀錄）
│  ├─ #food       食物分析（攝取／目標、三大營養素、飲水、運動消耗、記錄飲食）
│  ├─ #chest      胸部訓練        ✅
│  ├─ #back       背部訓練        ✅
│  ├─ #legs       腿部訓練        ✅
│  ├─ #shoulders  肩部訓練        ✅
│  ├─ #core       腹部與核心      ✅
│  ├─ #biceps     二頭肌          ✅
│  ├─ #triceps    三頭肌          ✅
│  ├─ #kettlebell 壺鈴訓練（全身協調與爆發）✅
│  ├─ #cardio     有氧與恢復      ✅
│  └─ #docs       開發文件（僅開發者模式可見）
├─ ExerciseCard：動畫｜處方（休息時間＝倒數計時器）｜要領｜教練提醒｜負重紀錄
└─ Modals：AuthModal（Email／密碼登入與註冊、訪客試用）、CalendarModal（歷史痕跡）、
           SettingsModal（個人資料、TDEE 問卷、每日營養目標）、BoardModal（健人榜全部名次）

開發者模式（顯示 DEV 標籤與開發文件）：
  1. 網址加上 ?dev=1 或 #dev
  2. 以 dev@jianren.fit 登入（DEV_EMAILS 可增減）
  3. 頁尾「v1.0」3 秒內連點 5 下（再點 5 下關閉）`],
  ['動作庫統計（自動計算）', `動作總數：${Object.keys(EX).length} 個（src/data.js 的 EX）
${Object.entries(PAGES).map(([k, P]) => `  ${(P.title + '　　　　').slice(0, 6)} #${k.padEnd(11)} ${String(P.order.m.length).padStart(2)} 個動作`).join('\n')}
每個動作：SVG 關節動畫＋男女版處方（組數／次數／休息／RPE／節奏）＋4 步驟要領＋教練提醒＋組間計時器＋負重紀錄`],
  ['專案檔案結構（Vite + React + Tailwind）', `src/
  App.jsx                    // 狀態與資料流
  engine/                    // 建議引擎（純函式）：history → progression → planner；rules 放依據
  components/TodayCard.jsx   // 今日處方；SetLogger（逐組記錄）、WhyModal（規則與依據）、TimetableModal（換課表）
  pages/                     // Overview、FoodPage、ClassPage、GroupPage、Docs
  data.js  anim.js           // 53 個動作與動畫引擎
  lib/timetable.js           // 課表解析、檢查、比較
  services/api.*.js          // 本機／Firebase 資料層（介面一致）
tests/unit  tests/sim  tests/e2e`],
  ['Firestore Schema', `users/{uid}
  displayName: string
  email: string
  photoURL: string | null
  provider: "password" | "anonymous"
  gender: "male" | "female"        // 男生版/女生版偏好
  weeklyGoal: number               // 每週目標天數
  showOnBoard: boolean             // 是否顯示在健人榜
  countExercise: boolean           // 運動消耗是否計入每日可用熱量
  body: { sex, age, height, weight, activity, goal }      // TDEE 問卷（只有本人可讀）
  nutrition: { kcal, protein, carbs, fat }                // 每日營養目標
  createdAt: Timestamp

users/{uid}/checkins/{YYYY-MM-DD}  // 以日期當文件 ID：一天一筆、可覆寫
  date: "2026-12-10"
  muscles: ["chest","triceps"]     // chest|back|legs|shoulders|biceps|triceps|core|kettlebell|cardio|classes
  note: "臥推 80kg 突破、狀態極佳"
  createdAt, updatedAt: Timestamp

users/{uid}/lifts/{exerciseId}     // 每個動作一份文件，保留最近 60 筆
  entries: [{ date: "2026-12-10", kg: 60, reps: 8, updatedAt: number }]   // 新到舊、同一天覆寫
  // 新增的選填欄位：sets 組數、rl 每組次數 [8,8,7]、rir 最後一組還能做幾下、light 減量或沒力的日子；沒有這些欄位的舊紀錄照樣能讀
  // 有氧類沿用同欄位：kg = 分鐘、reps = 坡度% 或距離 m（顯示單位寫在 exercises.log）

users/{uid}/meals/{YYYY-MM-DD}     // 食物分析：每天一份
  items: [{ id, foodId, name, serving, qty, meal(breakfast|lunch|dinner|snack), kcal, protein, carbs, fat, ts }]
  exercise: [{ id, name, minutes, kcal }]
  water: number（ml）

users/{uid}/classlog/{YYYY-MM-DD}  // 團課上課紀錄
  items: [{ id, classId, name, cat, studio, intensity, minutes, kcal, coach, time, note, ts }]

users/{uid}/prefs/food             // 我的最愛與最近吃過（食物快照）
  favorites: [{ id, cat, name, serving, kcal, protein, carbs, fat }]
  recent:    [ 同上，最多 20 筆 ]

users/{uid}/prefs/coach            // 教練偏好與當天狀態
  minutes, equip(gym|db|bw), level(new|exp), asked
  pain: { regions:{ knee:"2026-12-24" }, red, cleared } | null
  day:  { date, energy, minutes, force, focus, swaps:{}, skip:[] }   // 只在當天有效

timetables/{YYYY-MM}               // 每月團課課表（所有人可讀，admins 可寫）
  month, rows: [{ studio, day, start, end, en, zh, coach, cap, intensity, cat }], updatedAt
users/{uid}/prefs/timetable_{YYYY-MM}   // 不是管理員時存成自己的
admins/{uid}                       // 只能在 Firebase 主控台手動新增

users/{uid}/schedule/current       // Firestore 不支援巢狀陣列，所以用 map
  template: "male-5" | "female-4" | null
  days:  { mon: ["chest","triceps"], tue: [...], ..., sun: [] }
  notes: { mon: "胸＋三頭", ... }
  updatedAt: Timestamp

leaderboard/{uid}                  // 健人榜：登入者可讀、每人只能寫自己那筆
  displayName, days（累計打卡天數）, weekDays, weekKey（本週一日期）, lastDate, updatedAt

exercises/{exerciseId}             // 靜態內容；也可直接打包成 JSON
  group, name, en, targets[], steps[[標題,內容]], tips[]
  rx: { m: {sets,reps,rest,rpe,tempo[4]}, f: {...} }
  anim: { view, root, first, a:{關節角度}, b:{...}, gear[], props }`],
  ['Firestore 安全規則（firestore.rules）', RULES_SRC],
  ['資料層 Firebase 版（src/services/api.firebase.js）', FIREBASE_SRC],
  ['部署與 Firebase 啟用', `1. npm install
2. 複製 .env.example 為 .env.local
   - 先用本機模式：VITE_DATA_SOURCE=local
   - 正式上線：VITE_DATA_SOURCE=firebase，填入 Firebase 網頁應用程式設定值
3. Firebase Console：建立專案 → Authentication 啟用「電子郵件/密碼」
   →（選用）啟用「匿名」並設 VITE_ALLOW_GUEST=true → 建立 Firestore（asia-east1）
   → 規則貼上 firestore.rules 後發布
4. npm run build → 上傳 dist/（Vercel / Netlify / GitHub Pages / Firebase Hosting）
   部署平台的環境變數要填同一組 VITE_ 開頭的值`],
];
export function Docs() {
  const [copied, setCopied] = useState('');
  const copy = async (k, t) => { try { await navigator.clipboard.writeText(t); setCopied(k); setTimeout(() => setCopied(''), 1600); } catch (e) {} };
  return (
    <div className="grid gap-5 max-w-4xl">
      <div>
        <p className="font-d text-acct font-bold tracking-wide">DEVELOPER NOTES</p>
        <h1 className="font-d text-4xl sm:text-5xl font-extrabold leading-none mt-1">網站架構與資料庫</h1>
        <p className="mt-3 text-ink/85 leading-relaxed">男生版為淺灰白＋螢光綠、女生版為淺米白＋活力橘，透過 <code className="text-acct">html[data-g]</code> 切換整組 CSS 變數（含動畫筆畫色）。資料層 <code className="text-acct">api</code> 有本機（LocalStorage）與 Firebase 兩個版本，介面完全相同，由環境變數 <code className="text-acct">VITE_DATA_SOURCE</code> 切換，UI 不需要改。目前使用：<b>{api.mode === 'firebase' ? 'Firebase' : '本機 LocalStorage'}</b>。動作動畫以「關節角度關鍵影格」描述，依各版本的 Tempo（離心-停頓-向心-停頓）即時補間。</p>
      </div>
      {DOCS.map(([t, code]) => (
        <section key={t} className="rounded-2xl border border-line bg-panel overflow-hidden">
          <div className="flex items-center justify-between px-4 h-12 border-b border-line">
            <h2 className="font-bold flex items-center gap-2"><Icon n="database" size={16} className="text-acct" />{t}</h2>
            <button onClick={() => copy(t, code)} className="h-9 px-3 rounded-lg text-sm border border-line flex items-center gap-1.5 hover:border-acc/60"><Icon n={copied === t ? 'check' : 'copy'} size={14} />{copied === t ? '已複製' : '複製'}</button>
          </div>
          <pre className="p-4 text-[13px] leading-relaxed overflow-x-auto text-ink/90"><code>{code}</code></pre>
        </section>
      ))}
    </div>
  );
}
