/* 日期小工具（一律用使用者裝置的當地時間） */

export const pad = n => String(n).padStart(2, '0');
export const dkey = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const weekStart = d => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - (x.getDay() + 6) % 7); return x; };
export const DAYK = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
export const DAYL = ['週一', '週二', '週三', '週四', '週五', '週六', '週日'];
export const todayIdx = () => (new Date().getDay() + 6) % 7;

export const WEEK_DAYS = 7;   // 本週進度一律以 7 天為分母（男女版、手機與電腦都相同，不受課表排程影響）

export const hm = d => d.getHours() * 60 + d.getMinutes();
export const toMin = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
