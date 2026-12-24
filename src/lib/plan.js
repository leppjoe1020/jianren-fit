/* 肌群對照與週課表範本 */
import { GROUPS, TEMPLATES } from '../data.js';
import { DAYK } from './date.js';

export const GMAP = Object.fromEntries(GROUPS.map(g => [g.k, g]));
export const BIG = ['chest', 'back', 'legs', 'shoulders'];

export const fromTemplate = (gender, n) => {
  const t = TEMPLATES[gender][n];
  return { template: `${gender}-${n}`, days: Object.fromEntries(DAYK.map((d, i) => [d, t.days[i]])), notes: Object.fromEntries(DAYK.map((d, i) => [d, t.notes[i]])) };
};
