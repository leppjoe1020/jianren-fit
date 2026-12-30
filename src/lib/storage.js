/* 瀏覽器本機儲存：讀寫失敗（隱私模式、容量滿）時安靜略過，不讓畫面壞掉 */
export const LS = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } },   // 存不下（容量滿、隱私模式）回傳 false
  del(k) { try { localStorage.removeItem(k); } catch (e) {} },
};
export const fnv = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(16); };
export const rid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36);
