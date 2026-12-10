# 健人就是腳勤｜每週個人化健身課表

男生版／女生版個人化健身課表：每日打卡＋歷史月曆、9 個分頁 47 個動作（關節動畫示範、處方、要領、教練提醒）、組間計時器、負重紀錄、週課表排程器。

技術：React 18 ＋ Vite 5 ＋ Tailwind CSS 3 ＋ Firebase（Auth＋Firestore，可選）。

---

## 一、專案結構

```
jianren-fit/
├─ index.html                  網頁入口（字型、主題初始化）
├─ package.json                套件與指令
├─ vite.config.js              打包設定（相對路徑 base、es2022）
├─ tailwind.config.js          顏色全部指向 CSS 變數（男／女版切換）
├─ postcss.config.js
├─ .env.example                環境變數範本 → 複製成 .env.local
├─ .gitignore
├─ firestore.rules             Firestore 安全規則
├─ firebase.json               Firebase Hosting／規則部署設定（選用）
├─ netlify.toml                Netlify 部署設定（選用）
├─ .github/workflows/deploy.yml  GitHub Pages 自動部署（選用）
├─ public/
│  └─ favicon.svg
└─ src/
   ├─ main.jsx                 掛載 React
   ├─ App.jsx                  全部畫面：導覽列、打卡、分頁、動作卡、計時器、紀錄、開發文件
   ├─ anim.js                  動作動畫引擎（關節角度＋FK/IK、側視／俯視／正面）
   ├─ data.js                  47 個動作、分頁設定、週課表範本
   ├─ index.css                Tailwind ＋ 男女版主題變數 ＋ 動畫配色
   ├─ lib/storage.js           LocalStorage 小工具
   └─ services/
      ├─ api.js                依 VITE_DATA_SOURCE 切換資料層
      ├─ api.local.js          本機版（存瀏覽器，免後端）
      └─ api.firebase.js       Firebase 版（Email/密碼登入＋Firestore）
```

兩個資料層的函式完全一樣，畫面程式不需要改，只要切換環境變數。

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
   `npm run dev` → 註冊一個帳號 → 打卡、存一筆負重紀錄 → 回 Firestore「資料」分頁，應看到 `users/{uid}/checkins`、`lifts`、`schedule`。

> 網頁版的 Firebase `apiKey` 本來就會出現在前端程式裡，這是正常的；資料安全靠的是第 5 步的安全規則。

---

## 四、打包與部署

```bash
npm run build      # 產出 dist/ 資料夾
npm run preview    # 本機預覽打包結果
```

網站使用 `#` 網址切換分頁，任何靜態主機都能直接放，不需要額外的轉址設定。下列擇一即可：

### Vercel（最簡單）
1. 把專案推到 GitHub。
2. <https://vercel.com> → Add New Project → 選這個 repo（自動偵測 Vite，Build：`npm run build`、Output：`dist`）。
3. 「Environment Variables」加入 `.env.local` 裡所有 `VITE_` 開頭的變數 → Deploy。

### Netlify
1. 推到 GitHub → <https://app.netlify.com> → Add new site → Import from Git。
2. `netlify.toml` 已設定好 build 指令與輸出資料夾。
3. Site configuration → Environment variables 加入 `VITE_` 變數 → Deploy。

### GitHub Pages
1. 推到 GitHub 的 `main` 分支。
2. Repo → Settings → Pages → Source 選「GitHub Actions」。
3. Settings → Secrets and variables → Actions → 新增 `VITE_DATA_SOURCE`、`VITE_FIREBASE_API_KEY`、`VITE_FIREBASE_AUTH_DOMAIN`、`VITE_FIREBASE_PROJECT_ID`、`VITE_FIREBASE_APP_ID`、`VITE_ALLOW_GUEST`。
4. 之後每次 push 都會由 `.github/workflows/deploy.yml` 自動部署，網址為 `https://帳號.github.io/repo名稱/`。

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
