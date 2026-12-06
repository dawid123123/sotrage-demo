// Accounts: register, log in, log out. There is no server, so accounts live in this
// browser's localStorage. Passwords are never stored: only a salted PBKDF2 hash.
const USERS = 'storage:users';
const SESSION = 'storage:session';
const listeners = new Set();

const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* ignore */ } };
const norm = (email) => email.trim().toLowerCase();
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');

async function hashPassword(password, saltHex) {
  const enc = new TextEncoder();
  const salt = saltHex ? Uint8Array.from(saltHex.match(/../g).map((h) => parseInt(h, 16))) : crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: 120000, hash: 'SHA-256' }, key, 256);
  return { salt: hex(salt), hash: hex(bits) };
}

let session = read(SESSION, null);
const emit = () => listeners.forEach((fn) => fn(currentUser()));

export function currentUser() {
  if (!session) return null;
  const u = read(USERS, {})[session];
  return u ? { email: session, name: u.name, phone: u.phone || '' } : null;
}
export const onAuthChange = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };

// Errors are returned as translation keys so the UI can show them in either language.
export async function register({ name, email, phone, password }) {
  const users = read(USERS, {});
  const id = norm(email);
  if (users[id]) return { error: 'auth.err.exists' };
  const { salt, hash } = await hashPassword(password);
  users[id] = { name: name.trim(), phone: phone.trim(), salt, hash, createdAt: Date.now() };
  write(USERS, users);
  session = id; write(SESSION, session); emit();
  return { ok: true };
}

export async function login({ email, password }) {
  const id = norm(email);
  const u = read(USERS, {})[id];
  if (!u) return { error: 'auth.err.wrong' };
  const { hash } = await hashPassword(password, u.salt);
  if (hash !== u.hash) return { error: 'auth.err.wrong' };
  session = id; write(SESSION, session); emit();
  return { ok: true };
}

export function logout() { session = null; write(SESSION, null); emit(); }

export function updateProfile({ name, phone }) {
  const users = read(USERS, {});
  if (!session || !users[session]) return;
  users[session] = { ...users[session], name: name.trim(), phone: phone.trim() };
  write(USERS, users); emit();
}
