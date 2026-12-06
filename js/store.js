// Local persistence for demo bookings + mock services (email, payment, access codes).
import { UNIT_BY_ID } from './data.js';
import { currentUser } from './auth.js';

const KEY = 'storage-demo:v2'; // v2: new two-wing floor plan (unit IDs changed)
const listeners = new Set();

function read() {
  try {
    const raw = localStorage.getItem(KEY);
    const data = raw ? JSON.parse(raw) : null;
    if (data && Array.isArray(data.bookings)) return { outbox: [], customer: null, ...data };
  } catch { /* storage unavailable */ }
  return { bookings: [], outbox: [], customer: null };
}

let db = read();

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(db)); } catch { /* keep in memory only */ }
  listeners.forEach((fn) => fn());
}

export const store = {
  subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  // Bookings shown to the current visitor: their account's bookings, or guest bookings when logged out.
  bookings() {
    const me = currentUser()?.email || null;
    return db.bookings.filter((b) => (b.owner || null) === me).sort((a, b) => b.createdAt - a.createdAt);
  },
  outbox() { return db.outbox; },
  lastCustomer() { return db.customer; },
  rememberCustomer(c) { db.customer = c; save(); },

  statusOf(unit) {
    return db.bookings.some((b) => b.unitId === unit.id) ? 'rented' : unit.status;
  },
  bookingFor(id) { return this.bookings().find((b) => b.unitId === id) || null; },
  isBookable(unit) { return this.statusOf(unit) === 'available'; },

  addBooking(booking) { db.bookings.push(booking); save(); return booking; },
  cancelBooking(ref) { db.bookings = db.bookings.filter((b) => b.ref !== ref); save(); },
  reset() { db = { bookings: [], outbox: [], customer: null }; save(); },
  logEmail(mail) { db.outbox.push(mail); save(); },
};

export function generateAccessCode() {
  const a = new Uint32Array(1);
  (globalThis.crypto || { getRandomValues: (x) => { x[0] = Math.random() * 1e9; return x; } }).getRandomValues(a);
  return String(a[0] % 1000000).padStart(6, '0');
}

export function generateRef() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = '';
  for (let i = 0; i < 6; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return 'BK-' + s;
}

// Fake payment processor: always succeeds after a short delay.
export function mockProcessPayment({ amount, method }) {
  return new Promise((resolve) => setTimeout(() => resolve({
    ok: true, amount, method, transactionId: 'TX-' + Date.now().toString(36).toUpperCase(),
  }), 1400));
}

// Mock email service: nothing leaves the browser. The message is logged to the
// console and kept in a local "outbox" so it can be shown in the UI.
export function mockSendEmail({ to, subject, body, lang }) {
  const mail = { to, subject, body, lang, sentAt: Date.now(), simulated: true };
  console.info('[mock email]', mail);
  store.logEmail(mail);
  return Promise.resolve(mail);
}

export function unitFor(booking) { return UNIT_BY_ID.get(booking.unitId); }
