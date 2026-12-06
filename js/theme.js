// Light / dark theme. The choice is remembered; with no choice the system setting is used.
// index.html applies the stored value before first paint, so there is no flash.
const KEY = 'storage:theme';
const listeners = new Set();
const root = document.documentElement;

function systemScheme() {
  const v = root.getAttribute('data-theme'); // set by some embedding viewers
  if (v === 'dark' || v === 'light') return v;
  return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}
function stored() { try { return localStorage.getItem(KEY); } catch { return null; } }

export const getScheme = () => root.getAttribute('data-scheme') || 'light';
export function setScheme(s, persist = true) {
  root.setAttribute('data-scheme', s);
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', s === 'dark' ? '#0E1110' : '#FAFAF8');
  if (persist) { try { localStorage.setItem(KEY, s); } catch { /* ignore */ } }
  listeners.forEach((fn) => fn(s));
}
export const toggleScheme = () => setScheme(getScheme() === 'dark' ? 'light' : 'dark');
export const onSchemeChange = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };

setScheme(stored() || systemScheme(), false);
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => { if (!stored()) setScheme(systemScheme(), false); });
