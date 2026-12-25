# 健人就是腳勤｜每週個人化健身課表

打開首頁就看到「今天練什麼、幾公斤、幾下、為什麼」：依自己的重量紀錄、打卡、團課、運動消耗與當天狀態算出處方。另有 53 個動作的關節動畫示範、組間計時器、團課課表、飲食紀錄與健人榜。

技術：React 18 ＋ Vite 5 ＋ Tailwind CSS 3 ＋ Firebase（Auth＋Firestore，可選）。

---

## 每月換課表（手機就能做）

館方通常在月底最後幾天到 1 號公布下個月課表，有氧、飛輪格鬥分開兩張。

1. 打開網站 → 登入 →「團課」→「更新課表」。
2. 按「複製指令」，到 Claude、ChatGPT 或 Gemini 的 App 貼上，附上兩張課表照片送出。
3. 把 AI 的回答整段貼回網站 →「讀取並校對」。
4. 先看「要確認的」，再對照照片檢查（照片只在手機上看，不會上傳）→ 儲存。

不想用 AI：在同一個畫面選「從上個月複製過來改」。新月份沒有更新時，網站會直接寫「課表尚未更新」，不會拿舊課表頂替。

### 讓存檔直接更新給所有人（站長做一次）

沒做這一步也能用，只是更新後的課表只有自己看得到。

1. <https://console.firebase.google.com> → 選專案 →「Firestore Database」→「規則」分頁。
2. 打開這個 repo 的 `firestore.rules`，整份複製，貼上取代原本的內容 →「發布」。
3. 左側「Authentication」→「使用者」→ 找到自己的 Email → 複製最右邊的「使用者 UID」。
4. 回「Firestore Database」→「資料」→「開始集合」→ 集合 ID 填 `admins` → 文件 ID 貼上剛才的 UID → 欄位填 `ok`、類型選 `boolean`、值 `true` →「儲存」。
5. 網站重新整理後再存一次課表，出現「課表已更新」就成功；如果寫「只有你看得到」，代表第 2 或第 4 步還沒生效。

---

## 建議引擎（src/engine/）

全部是純函式：同樣的紀錄永遠得到同樣的處方，不連網、不用 AI。

| 檔案 | 做什麼 |
| --- | --- |
| `history.js` | 把重量、打卡、團課、運動消耗整理成每天每個肌群的組數與疲勞；舊格式（只有最佳一組）照樣讀 |
| `progression.js` | 單一動作的下一次：加重、加次數、維持、退一級、減量、停練回來、換動作 |
| `planner.js` | 今天練或休息、練哪些部位、排哪些動作、塞進時間 |
| `rules.js` | 每條規則的說明、出處與證據強弱（畫面「為什麼這樣排」） |
| `meta.js` | 每個動作練到哪些肌群、器材、第一次的參考重量、會用到的關節 |

主要規則：每組都到次數上限且有餘力才加一級（一次最多 10%）；同重量連 3 次退步降約 10%；停練 14／21／42／84 天，重量約 95／90／80／65%；連續 6 週高訓練量後減量一週；連練 3 天休息；大肌群 10 天沒練自動補；疼痛時不開處方。標成「經驗法則」的門檻是保守設定，研究沒有定論。

## 測試

```bash
npm test            # 單元測試＋32 位虛擬使用者各練 26 週
npm run sim         # 印出每位虛擬使用者的結果（npm run sim -- 182 6 -v：跑 6 組亂數）
npm run test:e2e    # 瀏覽器走查（需要 Chrome；用本機資料層，不碰 Firebase）
npm run test:compat # 舊資料相容：用 Firebase 替身檢查現有使用者的資料不會少、不會變（不連正式資料庫）
```

`npm run build` 會先跑單元測試，沒過就不會打包，所以 Vercel 不會把壞掉的版本發布出去。

---

## 一、專案結構

```
src/
├─ App.jsx               狀態與資料流、分頁切換
├─ data.js               53 個動作、分頁設定、週課表範本（2–5 練）
├─ anim.js               動作動畫引擎（關節角度＋FK/IK）
├─ data/                 classes.js（團課分類、內建 12 月課表）、foods.js
├─ engine/               建議引擎（見上）
├─ components/           TodayCard（今日處方）、SetLogger、TimetableModal、ExerciseCard…
├─ pages/                Overview、FoodPage、ClassPage、GroupPage、Docs
├─ lib/                  date、plan、timetable（課表解析與檢查）、nutrition…
└─ services/             api.local.js／api.firebase.js（函式一致，由 VITE_DATA_SOURCE 切換）
tests/                   unit（單元）、sim（虛擬使用者）、e2e（瀏覽器）
```

---

## 二、本機開發

需要 Node.js 18 以上。

```bash
npm install
cp .env.example .env.local      # Windows：copy .env.example .env.local
npm run dev                     # 開啟 http://localhost:5173
```

`.env.local` 先保持 `VITE_DATA_SOURCE=local`，不用 Firebase 也能完整使用（資料存在瀏覽器）。

---

## 三、Firebase 啟用步驟

1. **建立專案**
   到 <https://console.firebase.google.com> →「新增專案」→ 輸入名稱（例如 `jianren-fit`）→ Google Analytics 可關閉 → 建立。

2. **新增網頁應用程式，取得設定金鑰**
   專案首頁點「</>」（網頁）→ 輸入暱稱 → 註冊。畫面會出現 `firebaseConfig`，把以下四個值抄到 `.env.local`：

   ```
   VITE_DATA_SOURCE=firebase
   VITE_FIREBASE_API_KEY=apiKey 的值
   VITE_FIREBASE_AUTH_DOMAIN=authDomain 的值
   VITE_FIREBASE_PROJECT_ID=projectId 的值
   VITE_FIREBASE_APP_ID=appId 的值
   ```

   之後也能在「專案設定 → 一般 → 你的應用程式」找到。

3. **開啟 Email/密碼登入**
   左側「Authentication」→ 開始使用 →「Sign-in method」→「電子郵件/密碼」→ 啟用 → 儲存。
   （選用）想保留「訪客試用」：再啟用「匿名」，並在 `.env.local` 設 `VITE_ALLOW_GUEST=true`；沒啟用就保持 `false`，登入視窗不會出現訪客按鈕。

4. **建立 Firestore 資料庫**
   左側「Firestore Database」→ 建立資料庫 → 位置選 `asia-east1`（台灣）→ 先選「正式版模式」→ 建立。

5. **套用安全規則**
   Firestore →「規則」分頁 → 把 `firestore.rules` 的內容整段貼上 →「發布」。
   這份規則讓每位使用者只能讀寫自己的資料。

6. **測試**
   `npm run dev` → 註冊一個帳號 → 打卡、存一筆負重紀錄 → 回 Firestore「資料」分頁，應看到 `users/{uid}/checkins`、`lifts`、`prefs/coach`。

> 網頁版的 Firebase `apiKey` 本來就會出現在前端程式裡，這是正常的；資料安全靠的是第 5 步的安全規則。

---

## 四、打包與部署

```bash
npm run build      # 產出 dist/ 資料夾
npm run preview    # 本機預覽打包結果
```

網站使用 `#` 網址切換分頁，任何靜態主機都能直接放，不需要額外的轉址設定。下列擇一即可（目前使用 Vercel）：

### Vercel（最簡單）
1. 把專案推到 GitHub。
2. <https://vercel.com> → Add New Project → 選這個 repo（自動偵測 Vite，Build：`npm run build`、Output：`dist`）。
3. 「Environment Variables」加入 `.env.local` 裡所有 `VITE_` 開頭的變數 → Deploy。

### Netlify
1. 推到 GitHub → <https://app.netlify.com> → Add new site → Import from Git。
2. `netlify.toml` 已設定好 build 指令與輸出資料夾。
3. Site configuration → Environment variables 加入 `VITE_` 變數 → Deploy。

### Firebase Hosting
```bash
npm install -g firebase-tools
firebase login
firebase use --add                # 選你的 Firebase 專案
npm run deploy:firebase           # 打包＋部署網站＋發布 firestore.rules
```

> 環境變數在**打包時**就寫進程式，部署平台改了變數之後要重新部署才會生效。

---

## 五、開發者模式

「開發文件」分頁（架構、資料庫結構、規則、部署說明）對一般使用者隱藏，下列任一方式開啟：

- 網址加 `?dev=1` 或 `#dev`
- 以 `dev@jianren.fit` 登入（可在 `src/App.jsx` 的 `DEV_EMAILS` 增減）
- 頁尾「v1.0」3 秒內連點 5 下（再點 5 下關閉）

---

## 六、常見問題

| 狀況 | 原因與解法 |
| --- | --- |
| 註冊時出現「這個登入方式尚未在 Firebase 啟用」 | 第 3 步還沒啟用「電子郵件/密碼」 |
| 打卡後重新整理資料不見、Console 有 `permission-denied` | 第 5 步規則沒發布，或 `.env.local` 的 projectId 填錯 |
| 部署後畫面空白 | 部署平台沒有設定 `VITE_` 環境變數，或改完變數沒重新部署 |
| 想先不用 Firebase 上線 | `VITE_DATA_SOURCE=local` 直接部署即可，資料會存在各自的瀏覽器 |
