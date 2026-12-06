// Storage facility data — kept separate from all UI code.
// All values are demo/mock data. Coordinates are in metres on the floor plan.

export const CURRENCY = { code: 'ISK', locale: 'is-IS', suffix: 'kr' };


export const SIZE_STEPS = [1, 2, 3, 5, 8, 10, 12, 16, 20, 25, 36, 50, 64, 100, 128, 256];

// Labels and descriptions live in the locale files: cat.<id>, cat.<id>.fits
export const CATEGORIES = [
  { id: 'locker',    min: 0,     max: 3 },
  { id: 'small',     min: 3.01,  max: 10 },
  { id: 'medium',    min: 10.01, max: 25 },
  { id: 'large',     min: 25.01, max: 64 },
  { id: 'warehouse', min: 64.01, max: Infinity },
];

export const CEILING_HEIGHT = 2.5;

// Status labels live in the locale files: status.<id>
export const STATUSES = ['available', 'reserved', 'rented'];

// ---------------------------------------------------------------------------
// Three floor plans, in metres:
//   s1    – storage units, 1st floor (rows A–E)       ┐ regular units, 1–16 m²
//   s2    – storage units, 2nd floor (rows F–L)       ┘
//   large – garages & warehouse units, 20–256 m² (rows M–Q), with driveways
// Labels are translation keys (see locales).
// ---------------------------------------------------------------------------
const r = (n, w) => Array(n).fill(w);

const SMALL_SHELL = {
  stairs: { x: 25, y: 1, w: 3, h: 4.5, key: 'plan.stairs' },
};

export const PLANS = [
  {
    id: 's1', key: 'plan.tab.s1', sub: 'plan.tab.sub.small', floor: 1, font: 0.62, width: 29, height: 23.5,
    rows: [
      { id: 'A', x: 1, y: 1,    depth: 2, door: 'bottom', widths: [6, 6, 6, 6] },
      { id: 'B', x: 1, y: 5.5,  depth: 2, door: 'top',    widths: [1, 1, 5, 5, 6, 6] },
      { id: 'C', x: 1, y: 7.5,  depth: 2, door: 'bottom', widths: [1, 4, 4, 5, 5, 5] },
      { id: 'D', x: 1, y: 12,   depth: 4, door: 'top',    widths: [3, 3, 3, 3, 4, 4, 4] },
      { id: 'E', x: 1, y: 16,   depth: 4, door: 'bottom', widths: [3, 3, 4, 4] },
    ],
    corridors: [
      { x: 1, y: 3,    w: 24, h: 2.5, n: 1 },
      { x: 1, y: 9.5,  w: 24, h: 2.5, n: 2 },
      { x: 1, y: 20,   w: 24, h: 2.5, n: 3 },
      { x: 25, y: 5.5, w: 3,  h: 17,  key: 'plan.aisle', vertical: true },
    ],
    rooms: [
      SMALL_SHELL.stairs,
      { x: 15, y: 16, w: 10, h: 4, key: 'plan.reception', desk: true },
    ],
    fillers: [],
    openings: [{ x1: 17, y1: 23, x2: 23, y2: 23, key: 'plan.entrance', side: 'bottom' }],
  },
  {
    id: 's2', key: 'plan.tab.s2', sub: 'plan.tab.sub.small', floor: 2, font: 0.55, width: 29, height: 19.5,
    rows: [
      { id: 'F', x: 1, y: 1,    depth: 2, door: 'bottom', widths: r(6, 4) },
      { id: 'G', x: 1, y: 5.5,  depth: 2, door: 'top',    widths: [...r(8, 2.5), 4] },
      { id: 'H', x: 1, y: 7.5,  depth: 2, door: 'bottom', widths: [1, ...r(7, 1.5), ...r(5, 2.5)] },
      { id: 'J', x: 1, y: 12,   depth: 2, door: 'top',    widths: [...r(14, 1), ...r(4, 1.5)] },
      { id: 'K', x: 1, y: 14,   depth: 1, door: 'bottom', widths: [...r(15, 1), 3, 3, 3] },
      { id: 'L', x: 1, y: 17.5, depth: 1, door: 'top',    widths: r(16, 1) },
    ],
    corridors: [
      { x: 1, y: 3,    w: 24, h: 2.5, n: 4 },
      { x: 1, y: 9.5,  w: 24, h: 2.5, n: 5 },
      { x: 1, y: 15,   w: 24, h: 2.5, n: 6 },
      { x: 21, y: 12,  w: 4,  h: 2,   key: 'plan.trolley', quiet: true },
      { x: 25, y: 5.5, w: 3,  h: 13,  key: 'plan.aisle', vertical: true },
    ],
    rooms: [SMALL_SHELL.stairs],
    fillers: [{ x: 17, y: 17.5, w: 8, h: 1 }],
    openings: [],
  },
  {
    id: 'large', key: 'plan.tab.large', sub: 'plan.tab.sub.large', floor: 1, font: 1.05, width: 61, height: 54,
    rows: [
      { id: 'M', x: 1, y: 1,  depth: 16, door: 'bottom', widths: [16, 8, 6.25, 4, 4, 3.125, 3.125] },
      { id: 'N', x: 1, y: 23, depth: 8,  door: 'top',    widths: [4, 4, 5, 5, 5, 6.25, 6.25, 8, 12.5] },
      { id: 'O', x: 1, y: 31, depth: 8,  door: 'bottom', widths: [12.5, 8, 6.25, 6.25, 5, 5, 5, 4, 4] },
      { id: 'P', x: 1, y: 45, depth: 4,  door: 'top',    widths: [6.25, 6.25, 6.25, 6.25, 9, 12.5, 12.5] },
      { id: 'Q', x: 1, y: 49, depth: 4,  door: 'bottom', widths: [5, 5, 5, 5, 5, 6.25, 6.25, 9, 12.5] },
    ],
    corridors: [
      { x: 1, y: 17, w: 59, h: 6, key: 'plan.drive', n: 1, drive: true },
      { x: 1, y: 39, w: 59, h: 6, key: 'plan.drive', n: 2, drive: true },
    ],
    rooms: [{ x: 45.5, y: 1, w: 14.5, h: 16, key: 'plan.loading' }],
    fillers: [{ x: 57, y: 23, w: 3, h: 16 }],
    openings: [
      { x1: 48, y1: 0.5, x2: 57, y2: 0.5, key: 'plan.loading', side: 'top', noLabel: true },
      { x1: 60.5, y1: 18, x2: 60.5, y2: 22, key: 'plan.driveIn', side: 'right' },
      { x1: 60.5, y1: 40, x2: 60.5, y2: 44, key: 'plan.driveIn', side: 'right' },
    ],
  },
];
export const PLAN_BY_ID = new Map(PLANS.map((p) => [p.id, p]));

const round2 = (n) => Math.round(n * 100) / 100;

export function categoryFor(size) {
  return CATEGORIES.find((c) => size >= c.min && size <= c.max) || CATEGORIES[CATEGORIES.length - 1];
}

// Demo pricing: per-m² rate falls as units get bigger.
export function priceFor(size) {
  const rate = size <= 3 ? 3900 : size <= 10 ? 3100 : size <= 25 ? 2600 : size <= 64 ? 2100 : 1650;
  return Math.round((size * rate + 1500) / 100) * 100;
}

// Deterministic pseudo-random so the demo looks the same on every load.
function seeded(str) {
  let h = 2166136261;
  for (const ch of str) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}

function statusFor(id) {
  const r = seeded('status:' + id);
  return r < 0.56 ? 'available' : r < 0.72 ? 'reserved' : 'rented';
}

function featuresFor(size, row) {
  // feature keys, translated as feat.<key>
  const f = ['access', 'cctv'];
  if (size <= 25) f.push('climate');
  if ('MNOPQ'.includes(row)) f.push('driveup');
  if (size >= 64) f.push('power');
  return f;
}

function makeUnit(plan, row, i, x, y, w, h) {
  const id = row.id + String(i + 1).padStart(2, '0');
  const size = round2(w * h);
  return {
    id, row: row.id, x, y, w, h, size,
    price: priceFor(size),
    status: statusFor(id),
    category: categoryFor(size).id,
    door: row.door,
    plan: plan.id,
    floor: plan.id === 'large' ? null : plan.floor,
    features: featuresFor(size, row.id),
  };
}

function buildUnits() {
  const units = [];
  for (const plan of PLANS) {
    for (const row of plan.rows) {
      let x = row.x;
      row.widths.forEach((w, i) => { units.push(makeUnit(plan, row, i, x, row.y, w, row.depth)); x += w; });
    }
  }
  return units;
}

export const UNITS = buildUnits();
export const UNIT_BY_ID = new Map(UNITS.map((u) => [u.id, u]));
export const PRICE_MIN = Math.min(...UNITS.map((u) => u.price));
export const PRICE_MAX = Math.max(...UNITS.map((u) => u.price));
