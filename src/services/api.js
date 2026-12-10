/* 依環境變數切換資料層：VITE_DATA_SOURCE=firebase → Firebase；其他 → 本機 LocalStorage */
import { api as localApi } from './api.local.js';

export const api = import.meta.env.VITE_DATA_SOURCE === 'firebase'
  ? (await import('./api.firebase.js')).api
  : localApi;
