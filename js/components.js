// Reusable UI components: status label, unit drawing, filter panel,
// unit details panel and the multi-step booking flow. All text comes from t().
import { CATEGORIES, SIZE_STEPS, PRICE_MIN, PRICE_MAX, UNIT_BY_ID, CEILING_HEIGHT, categoryFor } from './data.js';
import { store, generateAccessCode, generateRef, mockProcessPayment, mockSendEmail } from './store.js';
import { money, m2, dims, metres, esc, isoDate, parseIso, longDate, shortDate, addDays } from './format.js';
import { t, getLang } from './i18n.js';
import { currentUser, login, register } from './auth.js';

export const unitLocation = (u) => (u.plan === 'large' ? t('unit.loc.garage', { row: u.row }) : t('unit.loc.floor', { floor: u.floor, row: u.row }));

export const statusLabel = (s) => `<span class="dot-label s-${s}"><i></i>${t('status.' + s)}</span>`;

export const ICON = {
  check: '<svg viewBox="0 0 24 24" class="ic"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  close: '<svg viewBox="0 0 24 24" class="ic"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  arrow: '<svg viewBox="0 0 24 24" class="ic"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  back: '<svg viewBox="0 0 24 24" class="ic"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>',
  copy: '<svg viewBox="0 0 24 24" class="ic"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/></svg>',
  user: '<svg viewBox="0 0 24 24" class="ic"><circle cx="12" cy="8.5" r="3.5"/><path d="M5 20c1.2-3.6 3.8-5.5 7-5.5s5.8 1.9 7 5.5"/></svg>',
  eye: '<svg viewBox="0 0 24 24" class="ic"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/></svg>',
  mail: '<svg viewBox="0 0 24 24" class="ic"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3.5 6.5l8.5 6 8.5-6"/></svg>',
};

/* ---------- Unit drawing: isometric line drawing with a 1.8 m person for scale ---------- */
export function unitIllustration(u, { compact = false } = {}) {
  const w = u.w, d = u.h, h = CEILING_HEIGHT;
  const C = Math.cos(Math.PI / 6), S = 0.5;
  const P = [w + 1.1, d + 0.5]; // person stands just outside the front corner, for scale
  const iso = (x, y, z) => [(x - y) * C, (x + y) * S - z];
  const pts = [[0, 0, 0], [w, 0, 0], [0, d, 0], [w, d, 0], [0, 0, h], [w, 0, h], [0, d, h], [w, d, h], [P[0], P[1], 1.8], [P[0], P[1], 0]].map((p) => iso(...p));
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const VW = 320, VH = compact ? 170 : 210, pad = 34;
  const s = Math.min((VW - pad * 2) / (Math.max(...xs) - Math.min(...xs)), (VH - pad * 2) / (Math.max(...ys) - Math.min(...ys)));
  const ox = VW / 2 - ((Math.max(...xs) + Math.min(...xs)) / 2) * s, oy = VH / 2 - ((Math.max(...ys) + Math.min(...ys)) / 2) * s;
  const pt = (x, y, z) => { const [a, b] = iso(x, y, z); return [ox + a * s, oy + b * s]; };
  const poly = (arr) => arr.map((p) => pt(...p).map((v) => v.toFixed(1)).join(',')).join(' ');
  const line = (a, b, cls = '') => { const [x1, y1] = pt(...a), [x2, y2] = pt(...b); return `<line class="${cls}" x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"/>`; };
  const label = (a, b, text, dx, dy) => { const [x1, y1] = pt(...a), [x2, y2] = pt(...b); return `<text x="${((x1 + x2) / 2 + dx).toFixed(1)}" y="${((y1 + y2) / 2 + dy).toFixed(1)}">${text}</text>`; };

  // roller door on the front-right face (x = w)
  const dw = Math.min(d * 0.7, 2.6), dy0 = (d - dw) / 2, dh = Math.min(2.1, h * 0.84);
  const slats = Array.from({ length: 6 }, (_, i) => line([w, dy0, dh * (i + 1) / 7], [w, dy0 + dw, dh * (i + 1) / 7], 'slat')).join('');
  // person (simple architectural scale figure)
  const [fx, fy] = pt(P[0], P[1], 0); const ph = 1.8 * s;
  const person = `<g class="fig"><circle cx="${fx}" cy="${fy - ph + ph * 0.07}" r="${ph * 0.07}"/><rect x="${fx - ph * 0.1}" y="${fy - ph * 0.84}" width="${ph * 0.2}" height="${ph * 0.84}" rx="${ph * 0.09}"/></g>`;

  return `<svg viewBox="0 0 ${VW} ${VH}" class="iso" role="img" aria-label="${esc(t('d.illus', { id: u.id }))}">
    <polygon class="f-floor" points="${poly([[0, 0, 0], [w, 0, 0], [w, d, 0], [0, d, 0]])}"/>
    <polygon class="f-back" points="${poly([[0, 0, 0], [w, 0, 0], [w, 0, h], [0, 0, h]])}"/>
    <polygon class="f-side" points="${poly([[0, 0, 0], [0, d, 0], [0, d, h], [0, 0, h]])}"/>
    <polygon class="f-front" points="${poly([[w, 0, 0], [w, d, 0], [w, d, h], [w, 0, h]])}"/>
    <polygon class="f-door" points="${poly([[w, dy0, 0], [w, dy0 + dw, 0], [w, dy0 + dw, dh], [w, dy0, dh]])}"/>
    ${slats}
    ${line([0, d, 0], [w, d, 0], 'edge')}${line([w, 0, 0], [w, d, 0], 'edge')}${line([w, d, 0], [w, d, h], 'edge')}
    ${line([0, d, h], [w, d, h], 'edge')}${line([w, 0, h], [w, d, h], 'edge')}${line([0, d, 0], [0, d, h], 'edge')}${line([w, 0, 0], [w, 0, h], 'edge')}
    ${line([0, 0, h], [w, 0, h], 'edge')}${line([0, 0, h], [0, d, h], 'edge')}
    ${person}
    <g class="dim-l">
      ${label([0, d, 0], [w, d, 0], metres(w), -10, 18)}
      ${label([w, 0, h], [w, d, h], metres(d), 14, -10)}
      ${label([0, d, 0], [0, d, h], metres(h), -30, 4)}
    </g>
  </svg>`;
}

/* ---------- Filters ---------- */
export const defaultFilters = () => ({ min: SIZE_STEPS[0], max: SIZE_STEPS.at(-1), availableOnly: false, priceMin: PRICE_MIN, priceMax: PRICE_MAX, categories: new Set() });

export function activeFilterCount(f) {
  const d = defaultFilters();
  return (f.categories.size ? 1 : 0) + (f.availableOnly ? 1 : 0) + (f.min !== d.min || f.max !== d.max ? 1 : 0) + (f.priceMin !== d.priceMin || f.priceMax !== d.priceMax ? 1 : 0);
}

export function matchesFilters(u, f) {
  if (u.size < f.min || u.size > f.max) return false;
  if (u.price < f.priceMin || u.price > f.priceMax) return false;
  if (f.availableOnly && store.statusOf(u) !== 'available') return false;
  if (f.categories.size && !f.categories.has(u.category)) return false;
  return true;
}

export function renderFilters(el, f, onChange) {
  const opts = (sel) => SIZE_STEPS.map((s) => `<option value="${s}" ${s === sel ? 'selected' : ''}>${m2(s)}</option>`).join('');
  const step = 500;
  el.innerHTML = `
    <fieldset class="f-group">
      <legend class="f-label">${t('f.category')}</legend>
      <div class="chips">${CATEGORIES.map((c) => `<label class="chip"><input type="checkbox" name="cat" value="${c.id}" ${f.categories.has(c.id) ? 'checked' : ''}><span>${t('cat.' + c.id)}</span></label>`).join('')}</div>
    </fieldset>
    <div class="f-row">
      <label class="f-group"><span class="f-label">${t('f.min')}</span><select id="f-min">${opts(f.min)}</select></label>
      <label class="f-group"><span class="f-label">${t('f.max')}</span><select id="f-max">${opts(f.max)}</select></label>
    </div>
    <div class="f-group">
      <span class="f-label">${t('f.price')}</span>
      <output class="f-out" id="f-price-out"></output>
      <div class="dual">
        <div class="dual-track"><div class="dual-fill"></div></div>
        <input type="range" id="f-pmin" aria-label="${t('f.priceMin')}" min="${PRICE_MIN}" max="${PRICE_MAX}" step="${step}" value="${f.priceMin}">
        <input type="range" id="f-pmax" aria-label="${t('f.priceMax')}" min="${PRICE_MIN}" max="${PRICE_MAX}" step="${step}" value="${f.priceMax}">
      </div>
    </div>
    <label class="switch"><span>${t('f.available')}</span><input type="checkbox" id="f-avail" ${f.availableOnly ? 'checked' : ''}><span class="knob"></span></label>
    <button type="button" class="btn text sm" id="f-reset">${t('f.reset')}</button>`;

  const $ = (s) => el.querySelector(s);
  const paintPrice = () => {
    const span = PRICE_MAX - PRICE_MIN;
    const a = (f.priceMin - PRICE_MIN) / span * 100, b = (f.priceMax - PRICE_MIN) / span * 100;
    $('.dual-fill').style.cssText = `left:${a}%;right:${100 - b}%`;
    $('#f-price-out').textContent = `${money(f.priceMin)} – ${money(f.priceMax)}`;
  };
  paintPrice();

  el.oninput = (e) => {
    const tg = e.target;
    if (tg.name === 'cat') { tg.checked ? f.categories.add(tg.value) : f.categories.delete(tg.value); }
    if (tg.id === 'f-min') { f.min = +tg.value; if (f.max < f.min) { f.max = f.min; $('#f-max').value = f.max; } }
    if (tg.id === 'f-max') { f.max = +tg.value; if (f.min > f.max) { f.min = f.max; $('#f-min').value = f.min; } }
    if (tg.id === 'f-pmin') { f.priceMin = Math.min(+tg.value, f.priceMax); tg.value = f.priceMin; paintPrice(); }
    if (tg.id === 'f-pmax') {
      f.priceMax = Math.max(+tg.value, f.priceMin);
      if (f.priceMax >= PRICE_MAX - step) f.priceMax = PRICE_MAX;
      tg.value = f.priceMax; paintPrice();
    }
    if (tg.id === 'f-avail') f.availableOnly = tg.checked;
    onChange();
  };
  $('#f-reset').onclick = () => { Object.assign(f, defaultFilters()); renderFilters(el, f, onChange); onChange(); };
}

/* ---------- Details panel (product page) ---------- */
export function detailsMarkup(u) {
  const s = store.statusOf(u);
  const cat = categoryFor(u.size).id;
  const mine = store.bookingFor(u.id);
  const note = mine ? t('d.mine', { ref: esc(mine.ref), date: longDate(mine.start) }) : t(s === 'reserved' ? 'd.reserved' : 'd.rented');
  return `
    <button class="icon-btn d-close" data-act="close" aria-label="${t('d.close')}">${ICON.close}</button>
    <div class="d-scroll">
      <div class="d-media">${unitIllustration(u)}</div>
      <div class="d-body">
        <p class="eyebrow">${t('d.unit')} · ${t('cat.' + cat)}</p>
        <div class="d-title"><h2 id="d-title">${u.id}</h2>${statusLabel(s)}</div>
        <p class="d-price"><strong>${money(u.price)}</strong><span>${t('per.month.long')}</span></p>
        <dl class="spec">
          <div><dt>${t('d.size')}</dt><dd>${m2(u.size)}</dd></div>
          <div><dt>${t('d.dims')}</dt><dd>${dims(u)}</dd></div>
          <div><dt>${t('d.height')}</dt><dd>${metres(CEILING_HEIGHT)}</dd></div>
          <div><dt>${t('d.location')}</dt><dd>${unitLocation(u)}</dd></div>
        </dl>
        <div class="d-block"><h3>${t('d.fits')}</h3><p>${t(`cat.${cat}.fits`)}</p></div>
        <div class="d-block"><h3>${t('d.included')}</h3>
          <ul class="incl">${u.features.map((f) => `<li>${ICON.check}${t('feat.' + f)}</li>`).join('')}</ul>
        </div>
      </div>
    </div>
    <div class="d-cta">
      ${s === 'available'
        ? `<button class="btn primary block lg" data-act="rent">${t('d.rent')}</button><p class="d-small">${t('d.rent.note')}</p>`
        : `<p class="d-note">${note}</p>
           ${mine ? '' : `<button class="btn secondary block" data-act="similar">${t('d.similar')}</button>`}`}
    </div>`;
}

/* ---------- Booking flow ---------- */
const STEP_COUNT = 5;

export function openBooking(root, unitId, { onClose, onChangeUnit, onBooked }) {
  const unit = UNIT_BY_ID.get(unitId);
  const today = new Date();
  const me = currentUser();
  const remembered = me ? { name: me.name, email: me.email, phone: me.phone } : (store.lastCustomer() || {});
  const st = {
    step: 0,
    start: isoDate(addDays(today, 1)),
    name: remembered.name || '', email: remembered.email || '', phone: remembered.phone || '',
    method: 'card', terms: false, paying: false, errors: {}, booking: null, mail: null, copied: '',
  };
  const lastFocus = document.activeElement;
  const wrap = document.createElement('div');
  wrap.className = 'modal-wrap';
  root.replaceChildren(wrap);
  wrap.innerHTML = `<div class="modal-backdrop" data-act="dismiss"></div>
    <div class="modal" role="dialog" aria-modal="true" aria-labelledby="bk-title">
      <header class="m-head">
        <div><p class="eyebrow" id="bk-stepof"></p><h2 id="bk-title"></h2></div>
        <button class="icon-btn" data-act="dismiss" aria-label="${t('b.close')}">${ICON.close}</button>
      </header>
      <ol class="progress"></ol>
      <div class="m-grid">
        <div class="m-main"></div>
        <aside class="m-aside" aria-label="${t('b.summary')}"></aside>
      </div>
      <footer class="m-foot"></footer>
    </div>`;
  root.hidden = false;
  document.body.classList.add('no-scroll');
  const $ = (s) => wrap.querySelector(s);

  const close = () => {
    wrap.classList.add('closing');
    document.removeEventListener('keydown', onKey);
    setTimeout(() => {
      root.hidden = true; root.replaceChildren();
      document.body.classList.remove('no-scroll');
      lastFocus?.focus?.();
      onClose?.(st.booking);
    }, 180);
  };
  const onKey = (e) => {
    if (e.key === 'Escape' && !st.paying) close();
    if (e.key === 'Tab') { // keep focus inside the dialog
      const f = [...wrap.querySelectorAll('button:not(:disabled), a[href], input, select')].filter((x) => x.offsetParent);
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { f.at(-1).focus(); e.preventDefault(); }
      else if (!e.shiftKey && document.activeElement === f.at(-1)) { f[0].focus(); e.preventDefault(); }
    }
  };
  document.addEventListener('keydown', onKey);

  function validate() {
    const e = {};
    if (st.step === 1) {
      const d = parseIso(st.start || '1970-01-01');
      const min = new Date(today.getFullYear(), today.getMonth(), today.getDate());
      if (!st.start || isNaN(d) || d < min) e.start = t('b.err.start');
      else if (d > addDays(min, 90)) e.start = t('b.err.startMax');
    }
    if (st.step === 2) {
      if (st.name.trim().split(/\s+/).length < 2) e.name = t('b.err.name');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(st.email.trim())) e.email = t('b.err.email');
      if (st.phone.replace(/\D/g, '').length < 7) e.phone = t('b.err.phone');
    }
    if (st.step === 3 && !st.terms) e.terms = t('b.err.terms');
    st.errors = e;
    return !Object.keys(e).length;
  }

  const err = (k) => st.errors[k] ? `<p class="err" id="err-${k}" role="alert">${st.errors[k]}</p>` : '';
  const field = (k, label, type, auto, extra = '') => `
    <div class="field ${st.errors[k] ? 'has-err' : ''}">
      <input id="bk-${k}" name="${k}" type="${type}" autocomplete="${auto}" placeholder=" " value="${esc(st[k])}" ${st.errors[k] ? `aria-invalid="true" aria-describedby="err-${k}"` : ''} ${extra}>
      <label for="bk-${k}">${label}</label>
      ${err(k)}</div>`;

  function quickDates() {
    const d0 = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const nextMon = addDays(d0, ((8 - d0.getDay()) % 7) || 7);
    const firstNext = new Date(d0.getFullYear(), d0.getMonth() + 1, 1);
    const all = [['b.date.today', d0], ['b.date.tomorrow', addDays(d0, 1)], ['b.date.monday', nextMon], ['b.date.first', firstNext]];
    return all.filter(([, d], i) => all.findIndex(([, x]) => isoDate(x) === isoDate(d)) === i); // drop duplicate dates
  }

  function aside() {
    if (st.step === 4) return '';
    return `
      <div class="sum-card">
        <div class="sum-media">${unitIllustration(unit, { compact: true })}</div>
        <div class="sum-head"><div><strong>${unit.id}</strong><span>${m2(unit.size)} · ${dims(unit)}</span></div>${statusLabel(store.statusOf(unit))}</div>
        <dl class="sum-lines">
          ${st.step >= 1 ? `<div><dt>${t('b.sum.start')}</dt><dd>${longDate(st.start)}</dd></div>` : ''}
          <div><dt>${t('b.sum.monthly')}</dt><dd>${money(unit.price)}</dd></div>
          <div class="sum-total"><dt>${t('b.sum.today')}</dt><dd>${money(unit.price)}</dd></div>
        </dl>
      </div>`;
  }

  function body() {
    switch (st.step) {
      case 0: return `
        <h3 class="m-sub">${t('b.unit.h')}</h3>
        <div class="unit-pick">
          <div class="unit-pick-media">${unitIllustration(unit)}</div>
          <dl class="spec">
            <div><dt>${t('d.size')}</dt><dd>${m2(unit.size)}</dd></div>
            <div><dt>${t('d.dims')}</dt><dd>${dims(unit)}</dd></div>
            <div><dt>${t('d.category')}</dt><dd>${t('cat.' + unit.category)}</dd></div>
            <div><dt>${t('d.location')}</dt><dd>${unitLocation(unit)}</dd></div>
            <div><dt>${t('d.price')}</dt><dd>${money(unit.price)}</dd></div>
          </dl>
        </div>
        <button class="btn text" data-act="change">${ICON.back}${t('b.change')}</button>`;
      case 1: return `
        <h3 class="m-sub">${t('b.date.h')}</h3>
        <div class="quick" role="group">${quickDates().map(([k, d]) => `<button type="button" class="date-opt ${isoDate(d) === st.start ? 'on' : ''}" data-date="${isoDate(d)}" aria-pressed="${isoDate(d) === st.start}"><span>${t(k)}</span><small>${shortDate(d)}</small></button>`).join('')}</div>
        <div class="field ${st.errors.start ? 'has-err' : ''}">
          <input type="date" id="bk-start" name="start" value="${st.start}" min="${isoDate(today)}" max="${isoDate(addDays(today, 90))}" placeholder=" ">
          <label for="bk-start">${t('b.date.field')}</label>${err('start')}</div>
        ${st.start && !st.errors.start ? `<p class="hint">${t('b.date.hint', { date: longDate(st.start), day: parseIso(st.start).getDate() })}</p>` : ''}`;
      case 2: return `
        <h3 class="m-sub">${t('b.details.h')}</h3>
        <form class="form" id="bk-form" novalidate>
          ${field('name', t('b.name'), 'text', 'name')}
          ${field('email', t('b.email'), 'email', 'email', 'inputmode="email"')}
          ${field('phone', t('b.phone'), 'tel', 'tel', 'inputmode="tel"')}
          <button type="submit" hidden></button>
        </form>
        <p class="hint">${t('b.details.hint')}</p>
        ${currentUser() ? `<p class="acct-note">${ICON.user}${t('b.loggedAs', { email: esc(currentUser().email) })}</p>` : `<button type="button" class="btn text acct-link" data-act="login">${ICON.user}${t('b.loginPrompt')}</button>`}`;
      case 3: return `
        <h3 class="m-sub">${t('b.sum.h')}</h3>
        <dl class="review">
          <div><dt>${t('b.sum.unit')}</dt><dd>${unit.id} · ${m2(unit.size)}</dd></div>
          <div><dt>${t('b.sum.start')}</dt><dd>${longDate(st.start)}</dd></div>
          <div><dt>${t('b.sum.name')}</dt><dd>${esc(st.name)}</dd></div>
          <div><dt>${t('b.email')}</dt><dd>${esc(st.email)}</dd></div>
          <div><dt>${t('b.phone')}</dt><dd>${esc(st.phone)}</dd></div>
        </dl>
        <fieldset class="pay">
          <legend>${t('b.pay.h')}</legend>
          ${[['card', 'b.pay.card'], ['invoice', 'b.pay.invoice']].map(([v, k]) => `
            <label class="radio ${st.method === v ? 'on' : ''}"><input type="radio" name="method" value="${v}" ${st.method === v ? 'checked' : ''}><span><strong>${t(k)}</strong><small>${t(k + '.d')}</small></span></label>`).join('')}
        </fieldset>
        <div class="price-box"><div><span>${t('b.sum.today')}</span><small>${t('b.sum.then', { price: money(unit.price) })}</small></div><strong>${money(unit.price)}</strong></div>
        <label class="check ${st.errors.terms ? 'has-err' : ''}"><input type="checkbox" id="bk-terms" ${st.terms ? 'checked' : ''}><span>${t('b.terms')}</span></label>
        ${err('terms')}`;
      case 4: {
        const b = st.booking;
        return `
        <div class="done">
          <div class="done-icon" aria-hidden="true"><svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="24"/><path d="M15 27l7 7 15-16"/></svg></div>
          <h3>${t('b.done.h')}</h3>
          <p>${t('b.done.p', { id: `<strong>${b.unitId}</strong>`, date: `<strong>${longDate(b.start)}</strong>` })}</p>
        </div>
        <div class="code-card">
          <span>${t('b.code')}</span>
          <div class="code" aria-label="${b.accessCode.split('').join(' ')}">${b.accessCode.replace(/(\d{3})(\d{3})/, '$1 $2')}</div>
          <button class="btn ghost-dark sm" data-act="copy">${ICON.copy}${st.copied || t('b.code.copy')}</button>
          <small>${t('b.code.hint', { id: b.unitId })}</small>
        </div>
        <dl class="review">
          <div><dt>${t('b.ref')}</dt><dd>${b.ref}</dd></div>
          <div><dt>${t('b.sum.unit')}</dt><dd>${b.unitId} · ${m2(unit.size)}</dd></div>
          <div><dt>${t('b.sum.start')}</dt><dd>${longDate(b.start)}</dd></div>
          <div><dt>${t('b.sum.monthly')}</dt><dd>${money(b.price)}</dd></div>
          <div><dt>${t('b.payment')}</dt><dd>${t('b.method.' + b.method)} · ${b.transactionId}</dd></div>
        </dl>
        <details class="mail">
          <summary>${ICON.mail}${t('b.mail', { email: esc(b.email) })}</summary>
          <p class="hint">${t('b.mail.note')}</p>
          <pre>${esc(`To: ${st.mail.to}\n${st.mail.subject}\n\n${st.mail.body}`)}</pre>
        </details>`;
      }
    }
  }

  function foot() {
    if (st.step === 4) return `<a class="btn secondary" href="#bookings" data-act="dismiss">${t('b.toBookings')}</a><button class="btn primary" data-act="dismiss">${t('b.toMap')}</button>`;
    const back = st.step > 0 ? `<button class="btn secondary" data-act="back" ${st.paying ? 'disabled' : ''}>${t('b.back')}</button>` : '<span></span>';
    const label = st.step === 3 ? (st.paying ? `<span class="spinner"></span>${t('b.paying')}` : t('b.pay', { price: money(unit.price) })) : `${t('b.next')}${ICON.arrow}`;
    return `${back}<button class="btn primary" data-act="next" ${st.paying ? 'disabled' : ''}>${label}</button>`;
  }

  function render(focusFirst = true) {
    $('#bk-title').textContent = st.step === 4 ? t('b.done.h') : t('b.title', { id: unit.id });
    $('#bk-stepof').textContent = `${t('b.stepOf', { n: st.step + 1, total: STEP_COUNT })} · ${t('b.step.' + st.step)}`;
    $('.progress').innerHTML = Array.from({ length: STEP_COUNT }, (_, i) => `<li class="${i < st.step ? 'past' : i === st.step ? 'now' : ''}" ${i === st.step ? 'aria-current="step"' : ''}><span class="pdot">${i < st.step ? ICON.check : i + 1}</span><span class="plbl">${t('b.step.' + i)}</span></li>`).join('');
    $('.modal').classList.toggle('final', st.step === 4);
    $('.m-main').innerHTML = `<div class="step-anim">${body()}</div>`;
    $('.m-aside').innerHTML = aside();
    $('.m-foot').innerHTML = foot();
    $('.m-grid').scrollTop = 0;
    if (focusFirst) {
      const target = wrap.querySelector('.has-err input') || wrap.querySelector('.m-main input:not([type=radio]):not([type=checkbox])') || wrap.querySelector('.m-foot .primary');
      target?.focus({ preventScroll: true });
    }
  }

  async function pay() {
    if (!store.isBookable(unit)) { st.errors = { terms: t('b.err.gone') }; return render(); }
    st.paying = true; render(false);
    const tx = await mockProcessPayment({ amount: unit.price, method: st.method });
    const booking = {
      ref: generateRef(), unitId: unit.id, size: unit.size, price: unit.price,
      start: st.start, name: st.name.trim(), email: st.email.trim(), phone: st.phone.trim(),
      method: st.method, transactionId: tx.transactionId, accessCode: generateAccessCode(), createdAt: Date.now(), lang: getLang(),
      owner: currentUser()?.email || null,
    };
    store.addBooking(booking);
    store.rememberCustomer({ name: booking.name, email: booking.email, phone: booking.phone });
    const vars = { first: booking.name.split(' ')[0], id: unit.id, size: m2(unit.size), dims: dims(unit), date: longDate(booking.start), price: money(unit.price), ref: booking.ref, code: booking.accessCode };
    st.mail = await mockSendEmail({ to: booking.email, subject: t('mail.subject', vars), body: t('mail.body', vars), lang: booking.lang });
    st.booking = booking; st.paying = false; st.step = 4;
    render(); onBooked?.(booking);
  }

  wrap.addEventListener('click', async (e) => {
    const tg = e.target.closest('[data-act], [data-date]');
    if (!tg) return;
    if (tg.dataset.date) { st.start = tg.dataset.date; st.errors = {}; validate(); return render(false); }
    const act = tg.dataset.act;
    if (act === 'dismiss') { if (st.paying) return; if (tg.tagName !== 'A') e.preventDefault(); close(); }
    if (act === 'change') { close(); onChangeUnit?.(); }
    if (act === 'login') {
      openAuth(document.getElementById('auth-root'), 'login', { onDone: () => {
        const u = currentUser(); if (!u) return;
        st.name = u.name; st.email = u.email; st.phone = u.phone || st.phone; st.errors = {}; render();
      } });
    }
    if (act === 'back') { st.step--; st.errors = {}; render(); }
    if (act === 'copy') {
      try { await navigator.clipboard.writeText(st.booking.accessCode); st.copied = t('b.code.copied'); }
      catch { st.copied = t('b.code.manual'); }
      tg.innerHTML = ICON.copy + st.copied;
    }
    if (act === 'next') {
      if (!validate()) return render();
      if (st.step === 3) return pay();
      st.step++; render();
    }
  });
  wrap.addEventListener('input', (e) => {
    const tg = e.target;
    if (tg.id === 'bk-start') { st.start = tg.value; st.errors = {}; validate(); render(false); wrap.querySelector('#bk-start')?.focus(); }
    else if (tg.name === 'method') { st.method = tg.value; render(false); }
    else if (tg.id === 'bk-terms') {
      st.terms = tg.checked;
      if (tg.checked) { delete st.errors.terms; wrap.querySelector('.err')?.remove(); tg.closest('.check').classList.remove('has-err'); }
    } else if (['name', 'email', 'phone'].includes(tg.name)) st[tg.name] = tg.value;
  });
  wrap.addEventListener('submit', (e) => { e.preventDefault(); wrap.querySelector('[data-act=next]')?.click(); });

  render();
}

/* ---------- Login / register ---------- */
export function openAuth(root, mode = 'login', { onDone } = {}) {
  const st = { mode, name: '', email: '', phone: '', password: '', terms: false, show: false, busy: false, errors: {}, formError: '' };
  const lastFocus = document.activeElement;
  const wrap = document.createElement('div');
  wrap.className = 'modal-wrap';
  root.replaceChildren(wrap);
  root.hidden = false;
  document.body.classList.add('no-scroll');
  const close = (done) => {
    wrap.classList.add('closing');
    document.removeEventListener('keydown', onKey);
    setTimeout(() => {
      root.hidden = true; root.replaceChildren();
      if (!document.querySelector('#modal-root:not([hidden])')) document.body.classList.remove('no-scroll');
      lastFocus?.focus?.();
      if (done) onDone?.(st.mode);
    }, 180);
  };
  const onKey = (e) => { if (e.key === 'Escape' && !st.busy) close(false); };
  document.addEventListener('keydown', onKey);

  const err = (k) => st.errors[k] ? `<p class="err" id="aerr-${k}" role="alert">${st.errors[k]}</p>` : '';
  const field = (k, label, type, auto, extra = '') => `
    <div class="field ${st.errors[k] ? 'has-err' : ''}">
      <input id="a-${k}" name="${k}" type="${type}" autocomplete="${auto}" placeholder=" " value="${esc(st[k])}" ${st.errors[k] ? `aria-invalid="true" aria-describedby="aerr-${k}"` : ''} ${extra}>
      <label for="a-${k}">${label}</label>${err(k)}</div>`;

  function render(focus = true) {
    const reg = st.mode === 'register';
    wrap.innerHTML = `<div class="modal-backdrop" data-act="dismiss"></div>
      <div class="modal auth" role="dialog" aria-modal="true" aria-labelledby="auth-title">
        <button class="icon-btn auth-close" data-act="dismiss" aria-label="${t('auth.close')}">${ICON.close}</button>
        <div class="auth-body">
          <span class="auth-ic">${ICON.user}</span>
          <h2 id="auth-title">${t(reg ? 'auth.register.title' : 'auth.login.title')}</h2>
          <p class="auth-sub">${t(reg ? 'auth.register.sub' : 'auth.login.sub')}</p>
          <div class="seg auth-tabs" role="tablist">
            <button type="button" role="tab" data-mode="login" aria-selected="${!reg}" aria-pressed="${!reg}">${t('auth.login')}</button>
            <button type="button" role="tab" data-mode="register" aria-selected="${reg}" aria-pressed="${reg}">${t('auth.register')}</button>
          </div>
          <form class="form" novalidate>
            ${st.formError ? `<p class="form-err" role="alert">${st.formError}</p>` : ''}
            ${reg ? field('name', t('auth.name'), 'text', 'name') : ''}
            ${field('email', t('auth.email'), 'email', 'email', 'inputmode="email"')}
            ${reg ? field('phone', t('auth.phone'), 'tel', 'tel', 'inputmode="tel"') : ''}
            <div class="pw-wrap">
              ${field('password', t('auth.password'), st.show ? 'text' : 'password', reg ? 'new-password' : 'current-password')}
              <button type="button" class="pw-toggle" data-act="show" aria-pressed="${st.show}">${st.show ? t('auth.hide') : t('auth.show')}</button>
            </div>
            ${reg ? `${st.errors.password ? '' : `<p class="hint tight">${t('auth.password.hint')}</p>`}
              <label class="check ${st.errors.terms ? 'has-err' : ''}"><input type="checkbox" id="a-terms" ${st.terms ? 'checked' : ''}><span>${t('auth.terms')}</span></label>${err('terms')}` : ''}
            <button type="submit" class="btn primary block lg" ${st.busy ? 'disabled' : ''}>${st.busy ? `<span class="spinner"></span>${t('auth.busy')}` : t(reg ? 'auth.submit.register' : 'auth.submit.login')}</button>
          </form>
          <p class="auth-switch">${t(reg ? 'auth.toLogin' : 'auth.toRegister')} <button type="button" class="btn text" data-mode="${reg ? 'login' : 'register'}">${t(reg ? 'auth.login' : 'auth.register')}</button></p>
        </div>
      </div>`;
    if (focus) (wrap.querySelector('.has-err input') || wrap.querySelector('.form input'))?.focus({ preventScroll: true });
  }

  function validate() {
    const e = {};
    if (st.mode === 'register' && st.name.trim().split(/\s+/).length < 2) e.name = t('b.err.name');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(st.email.trim())) e.email = t('b.err.email');
    if (st.mode === 'register' && st.phone.trim() && st.phone.replace(/\D/g, '').length < 7) e.phone = t('b.err.phone');
    if (st.password.length < 8) e.password = t('auth.err.pw');
    if (st.mode === 'register' && !st.terms) e.terms = t('auth.err.terms');
    st.errors = e;
    return !Object.keys(e).length;
  }

  wrap.addEventListener('click', (e) => {
    const m = e.target.closest('[data-mode]');
    if (m && !st.busy) { st.mode = m.dataset.mode; st.errors = {}; st.formError = ''; return render(); }
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'dismiss' && !st.busy) close(false);
    if (act === 'show') { st.show = !st.show; render(false); wrap.querySelector('#a-password')?.focus(); }
  });
  wrap.addEventListener('input', (e) => {
    const tg = e.target;
    if (tg.id === 'a-terms') st.terms = tg.checked;
    else if (tg.name in st) st[tg.name] = tg.value;
  });
  wrap.addEventListener('submit', async (e) => {
    e.preventDefault();
    st.formError = '';
    if (!validate()) return render();
    if (!globalThis.crypto?.subtle) { st.formError = t('auth.err.unavailable'); return render(); }
    st.busy = true; render(false);
    const res = st.mode === 'register'
      ? await register({ name: st.name, email: st.email, phone: st.phone, password: st.password })
      : await login({ email: st.email, password: st.password });
    st.busy = false;
    if (res.error) { st.formError = t(res.error); st.password = ''; return render(); }
    close(true);
  });
  render();
}
