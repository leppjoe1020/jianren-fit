/* 福岡家族之旅的共用資料：同一個 Firebase 專案，資料放在 trips/{連結裡的鑰匙}/ 底下。
 * 不用登入，有連結就能看、能改。鑰匙只在連結 # 後面，不要寫進程式或 Git。 */
import { initializeApp } from 'firebase/app';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager, collection, doc, onSnapshot, setDoc, deleteDoc } from 'firebase/firestore';

const OK = /^[A-Za-z0-9]{24,64}$/, K = 'fuk27-key';
const read = () => { try { return localStorage.getItem(K) || '' } catch { return '' } };
let key = location.hash.slice(1), reason = '';
if (OK.test(key)) { try { localStorage.setItem(K, key) } catch { } } else key = OK.test(read()) ? read() : '';
if (key && location.hash.slice(1) !== key) history.replaceState(null, '', '#' + key);   // 加入主畫面、轉傳時都帶著鑰匙
addEventListener('hashchange', () => { if (OK.test(location.hash.slice(1)) && location.hash.slice(1) !== key) location.reload() });

let db = null;
if (!key) reason = '這支手機還沒加入。請從家人群組裡的連結打開，才會一起同步。';
else if (!import.meta.env.VITE_FIREBASE_PROJECT_ID) reason = '這個網站還沒接上資料庫，現在改的只會存在這支手機。';
else {
  const app = initializeApp({ apiKey: import.meta.env.VITE_FIREBASE_API_KEY, authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN, projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID, appId: import.meta.env.VITE_FIREBASE_APP_ID }, 'fukuoka');
  const fs = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });
  const at = p => ['trips', key, ...p.split('/')];
  db = {
    queued: true,   // 離線時先存在手機，有網路自動補送
    collection: c => ({ onSnapshot: (next, err) => onSnapshot(collection(fs, ...at(c)), next, e => { reason = e.code === 'permission-denied' ? '這個連結沒有權限，請跟 Joe 要新的連結。現在改的只會存在這支手機。' : '連不上共用資料，請重新整理。現在改的只會存在這支手機。'; err(e) }) }),
    doc: p => ({ set: v => setDoc(doc(fs, ...at(p)), v, { merge: true }), delete: () => deleteDoc(doc(fs, ...at(p))) })
  };
}
window.tripDb = { key, use: async n => n === 'db' ? db : null, why: () => reason || '還在連線，請確認網路。現在改的只會存在這支手機。', link: db ? location.origin + location.pathname + '#' + key : '' };
