import { getLang, locale } from './i18n.js';

// ISK is always shown the Icelandic way: 68.700 kr. Formatted by hand because some
// browsers ship without Icelandic locale data and would print 68,700.
export const money = (n) => `${String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.')} kr.`;

const IS_MONTHS = ['janúar', 'febrúar', 'mars', 'apríl', 'maí', 'júní', 'júlí', 'ágúst', 'september', 'október', 'nóvember', 'desember'];
const IS_MONTHS_SHORT = ['jan.', 'feb.', 'mar.', 'apr.', 'maí', 'jún.', 'júl.', 'ágú.', 'sep.', 'okt.', 'nóv.', 'des.'];
const IS_DAYS = ['sun.', 'mán.', 'þri.', 'mið.', 'fim.', 'fös.', 'lau.'];

const num = (n) => {
  const r = Math.round(n * 1000) / 1000;
  return getLang() === 'is' ? String(r).replace('.', ',') : String(r);
};
export const m2 = (n) => `${num(n)} m²`;
export const dims = (u) => `${num(u.w)} × ${num(u.h)} m`;
export const metres = (n) => `${num(n)} m`;

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Local calendar dates (never toISOString, which shifts to UTC).
export function isoDate(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export function parseIso(s) { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); }
export function longDate(s) {
  const d = parseIso(s);
  if (getLang() === 'is') return `${IS_DAYS[d.getDay()]} ${d.getDate()}. ${IS_MONTHS[d.getMonth()]} ${d.getFullYear()}`;
  return d.toLocaleDateString(locale(), { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' });
}
export function shortDate(d) {
  if (getLang() === 'is') return `${d.getDate()}. ${IS_MONTHS_SHORT[d.getMonth()]}`;
  return d.toLocaleDateString(locale(), { day: 'numeric', month: 'short' });
}
export function addDays(d, n) { const x = new Date(d); x.setDate(x.getDate() + n); return x; }
