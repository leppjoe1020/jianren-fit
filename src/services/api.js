/* 依環境變數切換資料層：VITE_DATA_SOURCE=firebase → 離線層＋Firebase（Firebase 程式比較大，不擋第一個畫面）；其他 → 本機 LocalStorage */
import { api as localApi } from './api.local.js';
import { makeOfflineApi } from './api.offline.js';

export const api = import.meta.env.VITE_DATA_SOURCE === 'firebase'
  ? makeOfflineApi(() => import('./api.firebase.js').then(m => m.api), { guestEnabled: import.meta.env.VITE_ALLOW_GUEST === 'true' })
  : localApi;
