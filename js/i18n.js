// Centralised translation system. Icelandic is the default language.
// Strings live in js/locales/<lang>.js; components call t('key', { vars }).
import is from './locales/is.js';
import en from './locales/en.js';

const DICTS = { is, en };
export const LANGS = [
  { id: 'is', label: 'IS', name: 'Íslenska' },
  { id: 'en', label: 'EN', name: 'English' },
];
const KEY = 'storage-demo:lang';
const listeners = new Set();

function initial() {
  try { const l = localStorage.getItem(KEY); if (DICTS[l]) return l; } catch { /* ignore */ }
  return 'is';
}
let lang = initial();
document.documentElement.lang = lang;

export const getLang = () => lang;
export const locale = () => (lang === 'is' ? 'is-IS' : 'en-GB');

export function setLang(next) {
  if (!DICTS[next] || next === lang) return;
  lang = next;
  document.documentElement.lang = lang;
  try { localStorage.setItem(KEY, lang); } catch { /* ignore */ }
  listeners.forEach((fn) => fn(lang));
}
export const onLangChange = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };

// Icelandic plural: numbers ending in 1 (except 11) take the singular.
function pluralKey(n) {
  if (lang === 'is') return n % 10 === 1 && n % 100 !== 11 ? 'one' : 'other';
  return n === 1 ? 'one' : 'other';
}

export function t(key, vars = {}, forLang = lang) {
  let s = DICTS[forLang][key] ?? DICTS.en[key] ?? key;
  if (typeof s === 'object') s = s[pluralKey(vars.n ?? 0)] ?? s.other;
  return s.replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? `{${k}}`));
}
