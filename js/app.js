// App shell: header/footer, hash routing (#home, #map, #bookings, #how, #locations),
// page composition and language switching.
import { UNITS, UNIT_BY_ID, CATEGORIES, STATUSES, PRICE_MIN, PLANS, PLAN_BY_ID } from './data.js';
import { store } from './store.js';
import { money, m2, dims, longDate, esc } from './format.js';
import { t, getLang, setLang, onLangChange, LANGS } from './i18n.js';
import { createFloorPlan, renderPreview } from './floorplan.js';
import { statusLabel, unitLocation, openAuth, ICON, defaultFilters, activeFilterCount, matchesFilters, renderFilters, detailsMarkup, openBooking } from './components.js';
import { PHOTOS, facadeScene } from './visuals.js';
import { getScheme, toggleScheme, onSchemeChange } from './theme.js';
import { currentUser, logout, onAuthChange } from './auth.js';

const IC = {
  sizes: '<svg viewBox="0 0 24 24" class="ic"><rect x="3" y="3" width="8" height="8" rx="1"/><rect x="13" y="3" width="8" height="8" rx="1"/><rect x="3" y="13" width="18" height="8" rx="1"/></svg>',
  online: '<svg viewBox="0 0 24 24" class="ic"><rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 17v4M8 10.5l2.5 2.5L16 8"/></svg>',
  secure: '<svg viewBox="0 0 24 24" class="ic"><rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v2"/></svg>',
  monthly: '<svg viewBox="0 0 24 24" class="ic"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M8 15h3"/></svg>',
  filter: '<svg viewBox="0 0 24 24" class="ic"><path d="M4 6h16M7 12h10M10 18h4"/></svg>',
  plus: '<svg viewBox="0 0 24 24" class="ic"><path d="M12 5v14M5 12h14"/></svg>',
  minus: '<svg viewBox="0 0 24 24" class="ic"><path d="M5 12h14"/></svg>',
  fit: '<svg viewBox="0 0 24 24" class="ic"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></svg>',
  search: '<svg viewBox="0 0 24 24" class="ic"><circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/></svg>',
  sun: '<svg viewBox="0 0 24 24" class="ic"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4L6 18M18 6l1.4-1.4"/></svg>',
  moon: '<svg viewBox="0 0 24 24" class="ic"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>',
  clock: '<svg viewBox="0 0 24 24" class="ic"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
  key: '<svg viewBox="0 0 24 24" class="ic"><circle cx="8" cy="15" r="4"/><path d="M11 12l8.5-8.5M16 7l2.5 2.5"/></svg>',
  car: '<svg viewBox="0 0 24 24" class="ic"><path d="M4 16v-4l2-5h12l2 5v4M4 16h16M4 16v2.5M20 16v2.5"/><circle cx="7.5" cy="13" r=".8"/><circle cx="16.5" cy="13" r=".8"/></svg>',
  phone: '<svg viewBox="0 0 24 24" class="ic"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1z"/></svg>',
  mail: '<svg viewBox="0 0 24 24" class="ic"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3.5 6.5l8.5 6 8.5-6"/></svg>',
  up: '<svg viewBox="0 0 24 24" class="ic"><path d="M12 19V5M6 11l6-6 6 6"/></svg>',
  menu: '<svg viewBox="0 0 24 24" class="ic"><path d="M4 8h16M4 16h16"/></svg>',
  floors: '<svg viewBox="0 0 24 24" class="ic"><path d="M3 9l9-5 9 5-9 5-9-5z"/><path d="M3 14l9 5 9-5"/></svg>',
  garage: '<svg viewBox="0 0 24 24" class="ic"><path d="M3 10l9-6 9 6v10H3z"/><path d="M7 20v-7h10v7M7 15.5h10M7 18h10"/></svg>',
  pin: '<svg viewBox="0 0 24 24" class="ic"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
};

const app = document.getElementById('app');
const head = document.getElementById('site-head');
const foot = document.getElementById('site-foot');
const modalRoot = document.getElementById('modal-root');
const state = { acctOpen: false, filters: defaultFilters(), selectedId: null, openSize: null, filtersOpen: true, cameras: {}, plan: 's1', menuOpen: false };
let plan = null;
const isTouch = matchMedia('(hover: none)').matches;
const isMobile = () => matchMedia('(max-width: 900px)').matches;

const availableCount = (list = UNITS) => list.filter((u) => store.statusOf(u) === 'available').length;
const fromPrice = (cat) => Math.min(...UNITS.filter((u) => u.category === cat).map((u) => u.price));
const currentRoute = () => location.hash.replace('#', '') || 'home';

/* ------------------------------ Shell ------------------------------ */
function renderShell() {
  document.title = getLang() === 'is' ? 'Storage – geymslur til leigu' : 'Storage – storage units to rent';
  document.querySelector('.skip').textContent = t('skip');
  const n = store.bookings().length;
  head.innerHTML = `
    <div class="head-in">
      <a class="logo" href="#home" aria-label="Storage">
        <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="2.5" width="19" height="19" rx="4.5"/><path d="M7 9.5h10M7 13h10M7 16.5h10"/></svg>
        <span>Storage</span>
      </a>
      <nav class="nav" aria-label="Main">
        <a href="#locations" data-route="locations">${t('nav.locations')}</a>
        <a href="#how" data-route="how">${t('nav.how')}</a>
        <a href="#bookings" data-route="bookings">${t('nav.bookings')}${n ? `<span class="count">${n}</span>` : ''}</a>
      </nav>
      <div class="head-end">
        <div class="lang" role="group" aria-label="${t('nav.lang')}">
          ${LANGS.map((l) => `<button type="button" data-lang="${l.id}" aria-pressed="${l.id === getLang()}" title="${l.name}" lang="${l.id}">${l.label}</button>`).join('')}
        </div>
        <button type="button" class="icon-btn theme-btn" aria-label="${getScheme() === 'dark' ? t('nav.theme.light') : t('nav.theme.dark')}" title="${getScheme() === 'dark' ? t('nav.theme.light') : t('nav.theme.dark')}">${getScheme() === 'dark' ? IC.sun : IC.moon}</button>
        ${account()}
        <a class="btn primary sm head-cta" href="#map">${t('nav.cta')}</a>
        <button class="icon-btn menu-btn" aria-expanded="${state.menuOpen}" aria-controls="mnav" aria-label="${state.menuOpen ? t('nav.close') : t('nav.menu')}">${state.menuOpen ? ICON.close : IC.menu}</button>
      </div>
    </div>
    <div class="mnav ${state.menuOpen ? 'open' : ''}" id="mnav">
      <a href="#locations">${t('nav.locations')}</a>
      <a href="#how">${t('nav.how')}</a>
      <a href="#bookings">${t('nav.bookings')}${n ? `<span class="count">${n}</span>` : ''}</a>
      ${currentUser()
        ? `<button type="button" class="mnav-btn" data-auth="logout">${ICON.user}${esc(currentUser().name)} · ${t('auth.logout')}</button>`
        : `<button type="button" class="mnav-btn" data-auth="login">${ICON.user}${t('auth.login')} / ${t('auth.register')}</button>`}
      <a class="btn primary block lg" href="#map">${t('nav.cta')}</a>
    </div>`;
  const logo = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="2.5" width="19" height="19" rx="4.5"/><path d="M7 9.5h10M7 13h10M7 16.5h10"/></svg>';
  foot.innerHTML = `
    <div class="foot-in">
      <div class="foot-brand">
        <a class="logo" href="#home">${logo}<span>Storage</span></a>
        <p>${t('footer.note')}</p>
        <a class="btn primary" href="#map">${t('nav.cta')}${ICON.arrow}</a>
      </div>
      <nav class="foot-col" aria-label="${t('foot.explore')}">
        <h3>${t('foot.explore')}</h3>
        <a href="#map">${t('map.title')}</a>
        <a href="#locations">${t('nav.locations')}</a>
        <a href="#how">${t('nav.how')}</a>
        <a href="#bookings">${t('nav.bookings')}</a>
      </nav>
      <div class="foot-col">
        <h3>${t('foot.sizes')}</h3>
        ${CATEGORIES.map((c) => `<button type="button" class="foot-link" data-foot-cat="${c.id}">${t('cat.' + c.id)}</button>`).join('')}
      </div>
      <div class="foot-col">
        <h3>${t('foot.hours')}</h3>
        <p>${t('foot.hours.1')}</p><p>${t('foot.hours.2')}</p><p class="accent">${t('foot.hours.3')}</p>
      </div>
      <div class="foot-col">
        <h3>${t('foot.contact')}</h3>
        <p>${IC.pin}${t('foot.address')}</p>
        <p>${IC.phone}+354 555 0199</p>
        <p>${IC.mail}hallo@storage.is</p>
      </div>
    </div>
    <div class="foot-base">
      <span>${t('foot.copy')}</span>
      <button type="button" class="foot-link up" data-top>${t('foot.top')}${IC.up}</button>
    </div>`;
  markNav();
}
// Header account control: a "Log in" button, or the user's initials with a small menu.
function account() {
  const u = currentUser();
  if (!u) return `<button type="button" class="btn secondary sm login-btn" data-auth="login">${ICON.user}<span>${t('auth.login')}</span></button>`;
  const initials = u.name.split(/\s+/).map((p) => p[0]).slice(0, 2).join('').toUpperCase();
  return `<div class="acct">
    <button type="button" class="avatar" aria-haspopup="menu" aria-expanded="${state.acctOpen}" aria-label="${t('auth.menu')}" data-acct-toggle>${esc(initials)}</button>
    <div class="acct-menu" role="menu" ${state.acctOpen ? '' : 'hidden'}>
      <div class="acct-id"><strong>${esc(u.name)}</strong><span>${esc(u.email)}</span></div>
      <a role="menuitem" href="#bookings">${t('nav.bookings')}</a>
      <button type="button" role="menuitem" data-auth="logout">${t('auth.logout')}</button>
    </div>
  </div>`;
}

function markNav() {
  const r = currentRoute();
  head.querySelectorAll('.nav a').forEach((a) => a.classList.toggle('active', a.dataset.route === r));
}

foot.addEventListener('click', (e) => {
  const c = e.target.closest('[data-foot-cat]');
  if (c) { state.filters = defaultFilters(); state.filters.categories.add(c.dataset.footCat); state.selectedId = null; if (currentRoute() === 'map') route({ keepScroll: false }); else location.hash = 'map'; return; }
  if (e.target.closest('[data-top]')) window.scrollTo({ top: 0, behavior: 'smooth' });
});

head.addEventListener('click', (e) => {
  if (e.target.closest('.theme-btn')) { toggleScheme(); return; }
  const a = e.target.closest('[data-auth]')?.dataset.auth;
  if (a === 'login') { state.menuOpen = false; renderShell(); openAuth(document.getElementById('auth-root'), 'login', { onDone: (m) => toast(t(m === 'register' ? 'toast.register' : 'toast.login')) }); return; }
  if (a === 'logout') { state.acctOpen = false; state.menuOpen = false; logout(); toast(t('toast.logout')); return; }
  if (e.target.closest('[data-acct-toggle]')) { state.acctOpen = !state.acctOpen; renderShell(); return; }
  if (e.target.closest('.acct-menu a')) { state.acctOpen = false; }
  const l = e.target.closest('[data-lang]');
  if (l) { setLang(l.dataset.lang); return; }
  if (e.target.closest('.menu-btn')) { state.menuOpen = !state.menuOpen; renderShell(); return; }
  if (e.target.closest('.mnav a')) { state.menuOpen = false; renderShell(); }
});

let toastTimer;
function toast(msg) {
  const el = document.getElementById('toast');
  el.innerHTML = `${ICON.check}<span>${msg}</span>`;
  el.hidden = false; el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { el.classList.remove('show'); setTimeout(() => { el.hidden = true; }, 250); }, 3200);
}

/* ------------------------------ Home ------------------------------ */
function renderHome() {
  const free = availableCount();
  const visual = PHOTOS.hero
    ? `<img src="${esc(PHOTOS.hero)}" alt="${t('home.visual.label')}" loading="eager">`
    : `<div role="img" aria-label="${t('home.visual.label')}">${facadeScene()}</div>`;
  app.innerHTML = `
  <div class="page">
  <section class="hero wrap">
    <div class="hero-text">
      <p class="pill"><span class="pulse"></span>${t('home.pill', { n: free })}</p>
      <h1>${t('home.title')}</h1>
    </div>
    <div class="hero-side">
      <p class="lead">${t('home.lead')}</p>
      <div class="cta-row">
        <a class="btn primary lg" href="#map">${t('home.cta')}${ICON.arrow}</a>
        <a class="btn secondary lg" href="#how">${t('home.cta2')}</a>
      </div>
    </div>
    <figure class="hero-media">
      ${visual}
      <figcaption class="glass">
        <span class="glass-k">${t('home.visual.card')}</span>
        <strong>${t('home.visual.free', { n: free })}</strong>
        <span class="glass-bar">${STATUSES.map((s) => { const c = UNITS.filter((u) => store.statusOf(u) === s).length; return `<i class="s-${s}" style="flex:${c}"></i>`; }).join('')}</span>
        <span class="glass-meta">1–256 m² · ${t('home.sizes.from', { price: money(PRICE_MIN) })}${t('per.month')}</span>
      </figcaption>
    </figure>
  </section>

  <section class="wrap feats" aria-label="${t('home.how.title')}">
    ${[['sizes', 'home.feat.sizes'], ['online', 'home.feat.online'], ['secure', 'home.feat.secure'], ['monthly', 'home.feat.monthly']]
      .map(([i, k]) => `<div class="feat"><span class="feat-ic">${IC[i]}</span><h3>${t(k)}</h3><p>${t(k + '.d')}</p></div>`).join('')}
  </section>

  <section class="wrap sec" id="how">
    <div class="sec-head"><h2>${t('home.how.title')}</h2><p>${t('home.how.sub')}</p></div>
    <ol class="steps">
      ${[1, 2, 3, 4].map((i) => `<li><span class="step-n">${i}</span><h3>${t('home.how.' + i)}</h3><p>${t(`home.how.${i}.d`)}</p></li>`).join('')}
    </ol>
  </section>

  <section class="wrap sec">
    <div class="sec-head"><h2>${t('home.sizes.title')}</h2><p>${t('home.sizes.sub')}</p></div>
    <div class="size-list">
      ${CATEGORIES.map((c, i) => {
        const list = UNITS.filter((u) => u.category === c.id);
        const sizes = list.map((u) => u.size);
        return `<button class="size-row" data-cat="${c.id}">
          <span class="size-vis"><i style="width:${14 + i * 9}px;height:${14 + i * 9}px"></i></span>
          <span class="size-main"><strong>${t('cat.' + c.id)}</strong><span>${t(`cat.${c.id}.fits`)}</span></span>
          <span class="size-range">${m2(Math.min(...sizes))} – ${m2(Math.max(...sizes))}</span>
          <span class="size-price">${t('home.sizes.from', { price: money(fromPrice(c.id)) })}<small>${t('per.month')}</small></span>
          <span class="size-free">${t('home.sizes.free', { n: availableCount(list) })}</span>
          <span class="size-go">${ICON.arrow}</span>
        </button>`;
      }).join('')}
    </div>
  </section>

  <section class="wrap sec" id="locations">
    <div class="sec-head"><h2>${t('home.loc.title')}</h2><p>${t('home.loc.sub')}</p></div>
    <div class="loc">
      <div class="loc-text">
        <span class="loc-ic">${IC.pin}</span>
        <h3>${t('home.loc.name')}</h3>
        <p>${t('home.loc.meta', { n: UNITS.length })}</p>
        <dl class="loc-info">
          <div><dt>${IC.pin}${t('home.loc.address')}</dt><dd>${t('foot.address')}</dd></div>
          <div><dt>${IC.clock}${t('home.loc.hours')}</dt><dd>${t('foot.hours.1').replace(/^[^:]*:\s*/, '')} · ${t('foot.hours.2')}</dd></div>
          <div><dt>${IC.key}${t('home.loc.access')}</dt><dd>${t('home.loc.access.v')}</dd></div>
          <div><dt>${IC.car}${t('home.loc.parking')}</dt><dd>${t('home.loc.parking.v')}</dd></div>
        </dl>
        <a class="btn secondary" href="#map">${t('home.loc.cta')}${ICON.arrow}</a>
      </div>
      <a class="loc-plan" id="loc-plan" href="#map" aria-label="${t('home.loc.cta')}"></a>
    </div>
  </section>

  <section class="wrap sec stats-sec">
    <div class="stats">
      <h2>${t('stats.title')}</h2>
      <div class="stat"><strong>${UNITS.length}</strong><span>${t('stats.units')}</span></div>
      <div class="stat"><strong>24/7</strong><span>${t('stats.access')}</span></div>
      <div class="stat"><strong>3</strong><span>${t('stats.areas')}</span></div>
      <div class="stat"><strong>${money(PRICE_MIN)}</strong><span>${t('stats.from')}</span></div>
    </div>
  </section>

  <section class="wrap sec faq">
    <div class="sec-head"><h2>${t('home.faq.title')}</h2></div>
    <div class="faq-list">
      ${[1, 2, 3, 4].map((i) => `<details><summary>${t('home.faq.' + i)}</summary><p>${t(`home.faq.${i}.a`)}</p></details>`).join('')}
    </div>
  </section>

  <section class="wrap">
    <div class="end">
      <div><h2>${t('home.end.title')}</h2><p>${t('home.end.sub', { n: free })}</p></div>
      <a class="btn light lg" href="#map">${t('home.cta')}${ICON.arrow}</a>
    </div>
  </section>
  </div>`;

  renderPreview(document.getElementById('loc-plan'), PLAN_BY_ID.get('s1'), UNITS.filter((u) => u.plan === 's1'), (id) => store.statusOf(UNIT_BY_ID.get(id)));
  app.querySelectorAll('[data-cat]').forEach((b) => b.addEventListener('click', () => {
    state.filters = defaultFilters();
    state.filters.categories.add(b.dataset.cat);
    state.selectedId = null; state.openSize = null;
    location.hash = 'map';
  }));
}

/* ------------------------------ Map ------------------------------ */
function renderMap() {
  app.innerHTML = `
  <section class="page map-page ${state.selectedId ? 'has-details' : ''}">
    <div class="map-top">
      <div><h1>${t('map.title')}</h1><p class="map-count" id="count" aria-live="polite"></p></div>
      <button class="btn secondary sm filter-toggle" aria-controls="filters-panel">${IC.filter}<span class="ft-label"></span><span class="f-count" hidden></span></button>
    </div>
    <div class="map-layout ${state.filtersOpen ? '' : 'collapsed'}">
      <aside class="filters" id="filters-panel" aria-label="${t('map.filters')}">
        <div class="sheet-head"><h2>${t('map.filters')}</h2><button class="icon-btn" data-close-filters aria-label="${t('d.close')}">${ICON.close}</button></div>
        <div class="filters-body" id="filters"></div>
        <div class="sheet-foot"><button class="btn primary block lg" data-close-filters id="f-apply"></button></div>
      </aside>
      <div class="map-col">
        <div class="plan-tabs" role="tablist" aria-label="${t('plan.tabs')}">
          ${PLANS.map((p) => `<button type="button" role="tab" data-plan="${p.id}" aria-selected="${state.plan === p.id}">
            <span class="pt-ic" aria-hidden="true">${p.id === 'large' ? IC.garage : IC.floors}</span>
            <span class="pt-txt"><strong>${t(p.key)}</strong><span>${t(p.sub)} · <b class="pt-free" data-free="${p.id}"></b></span></span>
          </button>`).join('')}
        </div>
        <div class="map-frame">
          <div class="plan-host" id="plan"></div>
          ${isTouch && !state.hintSeen ? `<div class="map-hint" id="map-hint">${t('map.hint')}</div>` : ''}
          <div class="zoom" role="group" aria-label="Zoom">
            <button type="button" data-zoom="in" aria-label="${t('map.zoomIn')}" title="${t('map.zoomIn')}">${IC.plus}</button>
            <span class="zoom-pct" id="zoom-pct">100%</span>
            <button type="button" data-zoom="out" aria-label="${t('map.zoomOut')}" title="${t('map.zoomOut')}">${IC.minus}</button>
            <button type="button" data-zoom="reset" aria-label="${t('map.fit')}" title="${t('map.fit')}">${IC.fit}</button>
          </div>
          <div class="legend floating">
            ${STATUSES.map((s) => statusLabel(s)).join('')}
            <span class="legend-door"><i></i>${t('map.legend.door')}</span>
          </div>
        </div>
        <p class="map-help">${t(isTouch ? 'map.help.touch' : 'map.help.mouse')}</p>
        <section class="results" aria-labelledby="res-title">
          <div class="res-head">
            <div><h2 id="res-title">${t('res.sizes.title')}</h2><p class="res-meta" id="res-meta" aria-live="polite"></p></div>
            <div class="seg" role="group" aria-label="${t('status.available')}">
              <button type="button" data-av="all">${t('res.all')}</button>
              <button type="button" data-av="free">${t('res.free')}</button>
            </div>
          </div>
          <div class="sz-list" id="results"></div>
        </section>
      </div>
    </div>
    <div class="scrim" hidden></div>
    <aside class="drawer" id="details" aria-labelledby="d-title" hidden></aside>
  </section>`;

  mountPlan();
  const hint = document.getElementById('map-hint');
  if (hint) { const hide = () => { state.hintSeen = true; hint.classList.add('gone'); }; setTimeout(hide, 4500); document.getElementById('plan').addEventListener('pointerdown', hide, { once: true }); }
  renderFilters(document.getElementById('filters'), state.filters, onFilterChange);

  app.querySelector('.plan-tabs').addEventListener('click', (e) => {
    const id = e.target.closest('[data-plan]')?.dataset.plan;
    if (id && id !== state.plan) { state.plan = id; mountPlan(); refresh(); }
  });
  app.querySelector('.zoom').addEventListener('click', (e) => {
    const z = e.target.closest('[data-zoom]')?.dataset.zoom;
    if (z === 'in') plan.zoomIn(); if (z === 'out') plan.zoomOut(); if (z === 'reset') plan.reset();
  });
  app.querySelector('.filter-toggle').addEventListener('click', () => {
    if (isMobile()) openFilterSheet(true);
    else { state.filtersOpen = !state.filtersOpen; app.querySelector('.map-layout').classList.toggle('collapsed', !state.filtersOpen); paintToggle(); }
  });
  app.querySelectorAll('[data-close-filters]').forEach((b) => b.addEventListener('click', () => openFilterSheet(false)));
  const results = app.querySelector('#results');
  const showOnMap = (id) => { selectUnit(id); plan.focus(id); document.querySelector('.map-frame').scrollIntoView({ behavior: 'smooth', block: 'center' }); };
  results.addEventListener('click', (e) => {
    if (e.target.closest('#clear')) { state.filters = defaultFilters(); renderFilters(document.getElementById('filters'), state.filters, onFilterChange); refresh(); return; }
    const book = e.target.closest('[data-book]')?.dataset.book;
    if (book) { state.selectedId = book; startBooking(book); return; }
    const show = e.target.closest('[data-show]')?.dataset.show;
    if (show) { showOnMap(show); return; }
    const head = e.target.closest('[data-toggle]');
    if (head) toggleSize(+head.dataset.toggle);
  });
  // Hovering a size lights up its free units on the plan; hovering a unit row lights up that unit.
  const hl = (e) => {
    const row = e.target.closest?.('[data-card]');
    if (row) return plan?.highlight([row.dataset.card]);
    const grp = e.target.closest?.('[data-size]');
    plan?.highlight(grp ? grp.dataset.ids.split(',').filter(Boolean) : null);
  };
  results.addEventListener('pointerover', hl);
  results.addEventListener('focusin', hl);
  results.addEventListener('pointerleave', () => plan?.highlight(null));
  results.addEventListener('focusout', () => plan?.highlight(null));
  app.querySelector('.seg').addEventListener('click', (e) => {
    const v = e.target.closest('[data-av]')?.dataset.av; if (!v) return;
    state.filters.availableOnly = v === 'free';
    renderFilters(document.getElementById('filters'), state.filters, onFilterChange); refresh();
  });
  app.querySelector('.scrim').addEventListener('click', () => {
    if (Date.now() - openedAt < 450) return; // ignore the synthetic click after a tap
    if (app.querySelector('.filters.open')) openFilterSheet(false); else closeDetails();
  });
  const details = app.querySelector('#details');
  details.addEventListener('click', (e) => {
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'close') closeDetails();
    if (act === 'rent') startBooking(state.selectedId);
    if (act === 'similar') {
      const u = UNIT_BY_ID.get(state.selectedId);
      state.filters = defaultFilters();
      state.filters.categories.add(u.category); state.filters.availableOnly = true;
      renderFilters(document.getElementById('filters'), state.filters, onFilterChange);
      closeDetails(); plan.reset();
    }
  });
  enableSheetDrag(details, closeDetails);
  enableSheetDrag(app.querySelector('.filters'), () => openFilterSheet(false), '.sheet-head');

  paintToggle();
  refresh();
  if (state.selectedId && UNIT_BY_ID.has(state.selectedId)) selectUnit(state.selectedId, false);
}

// Draw the active floor plan (1st floor, 2nd floor or garages) into the map frame.
function mountPlan() {
  plan?.destroy();
  const cfg = PLAN_BY_ID.get(state.plan);
  state.cameras[cfg.id] ||= {};
  app.querySelectorAll('.plan-tabs [data-plan]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.plan === cfg.id)));
  const host = document.getElementById('plan');
  host.classList.remove('swap'); void host.offsetWidth; host.classList.add('swap');
  plan = createFloorPlan(host, {
    plan: cfg, units: UNITS.filter((u) => u.plan === cfg.id), statusOf: (u) => store.statusOf(u), onSelect: selectUnit, camera: state.cameras[cfg.id],
    onHover: (id) => {
      document.querySelectorAll('.sz.hl, .fu.hl').forEach((c) => c.classList.remove('hl'));
      if (!id) return;
      const u = UNIT_BY_ID.get(id);
      document.querySelector(`.sz[data-size="${u.size}"]`)?.classList.add('hl');
      document.querySelector(`.fu[data-card="${id}"]`)?.classList.add('hl');
    },
    onZoom: (k) => { const el = document.getElementById('zoom-pct'); if (el) el.textContent = `${Math.round(k * 100)}%`; },
  });
}

function paintToggle() {
  const lbl = app.querySelector('.ft-label'); if (!lbl) return;
  lbl.textContent = !isMobile() && state.filtersOpen ? t('map.hideFilters') : t('map.filters');
  app.querySelector('.filter-toggle').setAttribute('aria-expanded', isMobile() ? !!app.querySelector('.filters.open') : state.filtersOpen);
}

function onFilterChange() { refresh(); }

function openFilterSheet(open) {
  const f = app.querySelector('.filters'); if (!f) return;
  f.classList.toggle('open', open);
  app.querySelector('.scrim').hidden = !open && !state.selectedId;
  if (open) { openedAt = Date.now(); document.body.classList.add('no-scroll'); }
  else if (!state.selectedId || !isMobile()) document.body.classList.remove('no-scroll');
  paintToggle();
}

// Swipe down on a bottom sheet (mobile) to close it.
function enableSheetDrag(el, onClose, handleSel) {
  let y0 = null, dy = 0;
  el.addEventListener('touchstart', (e) => {
    if (!isMobile()) return;
    const inHandle = handleSel ? e.target.closest(handleSel) : (e.target.closest('.d-media') || e.target.closest('.d-close'));
    const sc = el.querySelector('.d-scroll');
    if (!inHandle && sc && sc.scrollTop > 0) return;
    if (!inHandle && !sc) return;
    y0 = e.touches[0].clientY; dy = 0;
  }, { passive: true });
  el.addEventListener('touchmove', (e) => {
    if (y0 == null) return;
    dy = Math.max(0, e.touches[0].clientY - y0);
    if (dy > 4) { el.style.transition = 'none'; el.style.transform = `translateY(${dy}px)`; }
  }, { passive: true });
  el.addEventListener('touchend', () => {
    if (y0 == null) return;
    el.style.transition = ''; el.style.transform = '';
    if (dy > 90) onClose();
    y0 = null;
  });
}

function refresh() {
  if (!plan) return;
  const f = state.filters;
  const visible = (u) => matchesFilters(u, f);
  plan.update({ visible, selectedId: state.selectedId });

  const matches = UNITS.filter(visible);
  const free = availableCount(matches);
  app.querySelectorAll('[data-free]').forEach((el) => { el.textContent = t('home.sizes.free', { n: availableCount(matches.filter((u) => u.plan === el.dataset.free)) }); });
  document.getElementById('count').innerHTML = `${t('map.count', { n: matches.length, total: UNITS.length })} <span class="sep">·</span> <span class="free">${t('map.free', { n: free })}</span>`;
  document.getElementById('f-apply').textContent = t('f.show', { n: matches.length });

  const active = activeFilterCount(f);
  const fc = app.querySelector('.f-count'); fc.hidden = !active; fc.textContent = active;

  // Group matching units by size; each size opens to list its free units.
  const groups = new Map();
  for (const u of matches) { if (!groups.has(u.size)) groups.set(u.size, []); groups.get(u.size).push(u); }
  const list = [...groups.entries()].sort((a, b) => a[0] - b[0]).map(([size, units]) => ({
    size, units, free: units.filter((u) => store.statusOf(u) === 'available').sort((a, b) => a.id.localeCompare(b.id)),
  }));
  if (state.openSize != null && !groups.has(state.openSize)) state.openSize = null;
  app.querySelectorAll('.seg [data-av]').forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.av === 'free') === f.availableOnly)));
  document.getElementById('res-meta').textContent = list.length ? `${t('res.groups', { n: list.length })} · ${t('home.visual.free', { n: free })}` : '';
  const thumb = (u) => { const L = Math.max(u.w, u.h), k = (10 + 26 * Math.sqrt(L / 16)) / L; return `width:${(u.w * k).toFixed(1)}px;height:${(u.h * k).toFixed(1)}px`; };
  const results = document.getElementById('results');
  results.innerHTML = list.length
    ? list.map((g, i) => {
        const open = state.openSize === g.size;
        const u0 = g.units[0];
        const pct = Math.round(g.free.length / g.units.length * 100);
        return `<div class="sz ${open ? 'open' : ''} ${g.free.length ? '' : 'none'}" data-size="${g.size}" data-ids="${g.free.map((u) => u.id).join(',')}" style="--i:${i}">
          <button type="button" class="sz-head" data-toggle="${g.size}" aria-expanded="${open}" aria-controls="sz-${i}">
            <span class="sz-shape" aria-hidden="true"><i style="${thumb(u0)}"></i></span>
            <span class="sz-num">${m2(g.size).replace(/\u00a0m²$/, '')}<small>m²</small></span>
            <span class="sz-mid"><strong>${t('cat.' + u0.category)}</strong><span>${t('home.sizes.from', { price: money(u0.price) })}${t('per.month')}</span></span>
            <span class="sz-avail"><span class="sz-n">${g.free.length ? t('home.sizes.free', { n: g.free.length }) : t('res.noneShort')}</span><span class="sz-bar"><i style="width:${pct}%"></i></span></span>
            <span class="sz-chev" aria-hidden="true"></span>
          </button>
          <div class="sz-body" id="sz-${i}" role="region"><div class="sz-inner">
            ${g.free.length ? `<div class="fu-grid">${g.free.map((u, j) => `
              <div class="fu" data-card="${u.id}" style="--j:${j}">
                <div class="fu-top"><span class="fu-id">${u.id}</span>${statusLabel('available')}</div>
                <dl class="fu-spec"><div><dt>${t('d.dims')}</dt><dd>${dims(u)}</dd></div><div><dt>${t('d.location')}</dt><dd>${unitLocation(u)}</dd></div></dl>
                <div class="fu-price">${money(u.price)}<small>${t('per.month')}</small></div>
                <div class="fu-act">
                  <button type="button" class="btn ghost-light sm" data-show="${u.id}">${t('bk.show')}</button>
                  <button type="button" class="btn mint sm" data-book="${u.id}">${t('res.book')}${ICON.arrow}</button>
                </div>
              </div>`).join('')}</div>`
            : `<p class="sz-none">${t('res.none')}</p>`}
          </div></div>
        </div>`;
      }).join('')
    : `<div class="empty dark"><p>${t('res.empty')}</p><button class="btn ghost-light sm" id="clear">${t('res.clear')}</button></div>`;
}

function toggleSize(size) {
  const el = document.querySelector(`.sz[data-size="${size}"]`);
  const opening = state.openSize !== size;
  document.querySelectorAll('.sz.open').forEach((x) => { x.classList.remove('open'); x.querySelector('.sz-head').setAttribute('aria-expanded', 'false'); });
  state.openSize = opening ? size : null;
  if (opening && el) {
    el.classList.add('open'); el.querySelector('.sz-head').setAttribute('aria-expanded', 'true');
    setTimeout(() => { const r = el.getBoundingClientRect(); if (r.bottom > innerHeight) el.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }, 380);
  }
}

let openedAt = 0;
function selectUnit(id, focusPanel = true) {
  state.selectedId = id;
  const u = UNIT_BY_ID.get(id);
  if (u && plan && u.plan !== state.plan) { state.plan = u.plan; mountPlan(); }
  openedAt = Date.now();
  plan?.hideTip();
  const el = document.getElementById('details');
  if (!el) return;
  el.innerHTML = detailsMarkup(UNIT_BY_ID.get(id));
  const wasOpen = !el.hidden;
  el.hidden = false;
  if (!wasOpen) requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('open')));
  else { el.classList.add('open'); el.querySelector('.d-scroll')?.animate?.([{ opacity: 0.4 }, { opacity: 1 }], { duration: 220 }); }
  app.querySelector('.map-page').classList.add('has-details');
  if (isMobile()) { app.querySelector('.scrim').hidden = false; document.body.classList.add('no-scroll'); }
  if (focusPanel) el.querySelector('[data-act=rent], [data-act=close]')?.focus({ preventScroll: true });
  refresh();
}

function closeDetails() {
  state.selectedId = null;
  const el = document.getElementById('details');
  if (!el) return;
  el.classList.remove('open');
  setTimeout(() => { if (!state.selectedId) el.hidden = true; }, 300);
  app.querySelector('.map-page').classList.remove('has-details');
  if (!app.querySelector('.filters.open')) { app.querySelector('.scrim').hidden = true; document.body.classList.remove('no-scroll'); }
  refresh();
}

function startBooking(id) {
  if (!store.isBookable(UNIT_BY_ID.get(id))) return;
  openBooking(modalRoot, id, {
    onChangeUnit: () => { closeDetails(); location.hash = 'map'; },
    onBooked: () => { if (currentRoute() === 'map') selectUnit(id, false); },
    onClose: (booked) => { if (booked) toast(t('toast.booked', { id: booked.unitId })); if (currentRoute() === 'map') refresh(); },
  });
}

/* ------------------------------ Bookings ------------------------------ */
function renderBookings() {
  const list = store.bookings();
  app.innerHTML = `
  <section class="page wrap bookings">
    <div class="bk-head">
      <div><h1>${t('bk.title')}</h1><p class="sub">${currentUser() ? t('bk.hello', { name: esc(currentUser().name) }) : t('bk.sub')}</p></div>
      ${list.length ? `<button class="btn text sm" id="reset">${t('bk.reset')}</button>` : ''}
    </div>
    ${list.length ? `<div class="bk-list">${list.map((b) => `
      <article class="bk-card">
        <div class="bk-id">${esc(b.unitId)}</div>
        <div class="bk-main">
          <strong>${t('bk.unit', { size: m2(b.size) })}</strong>
          <span>${t('bk.starts', { date: longDate(b.start) })} · ${money(b.price)}${t('per.month')}</span>
          <span class="muted">${t('bk.ref', { ref: esc(b.ref) })} · ${esc(b.email)}</span>
        </div>
        <div class="bk-code"><span>${t('bk.code')}</span><strong>${esc(b.accessCode).replace(/(\d{3})(\d{3})/, '$1 $2')}</strong></div>
        <div class="bk-actions">
          <a class="btn secondary sm" href="#map" data-show="${esc(b.unitId)}">${t('bk.show')}</a>
          <button class="btn text sm danger" data-cancel="${esc(b.ref)}">${t('bk.cancel')}</button>
        </div>
      </article>`).join('')}</div>`
    : `<div class="empty big"><p>${t('bk.empty')}</p><a class="btn primary" href="#map">${t('home.cta')}${ICON.arrow}</a></div>`}
    ${currentUser() ? '' : `<div class="guest-note">${ICON.user}<p>${t('bk.guest')}</p><button type="button" class="btn secondary sm" data-login>${t('auth.login')}</button><button type="button" class="btn text sm" data-signup>${t('auth.register')}</button></div>`}
  </section>`;
  app.querySelector('[data-login]')?.addEventListener('click', () => openAuth(document.getElementById('auth-root'), 'login', { onDone: (m) => toast(t(m === 'register' ? 'toast.register' : 'toast.login')) }));
  app.querySelector('[data-signup]')?.addEventListener('click', () => openAuth(document.getElementById('auth-root'), 'register', { onDone: (m) => toast(t(m === 'register' ? 'toast.register' : 'toast.login')) }));
  app.querySelector('#reset')?.addEventListener('click', (e) => {
    if (e.currentTarget.dataset.confirm) { store.reset(); renderBookings(); return; }
    e.currentTarget.dataset.confirm = '1'; e.currentTarget.textContent = t('bk.reset.confirm');
  });
  app.querySelectorAll('[data-cancel]').forEach((b) => b.addEventListener('click', () => {
    if (!b.dataset.confirm) { b.dataset.confirm = '1'; b.textContent = t('bk.cancel.confirm'); b.classList.add('confirming'); return; }
    store.cancelBooking(b.dataset.cancel); toast(t('toast.cancelled', { ref: esc(b.dataset.cancel) })); renderBookings();
  }));
  app.querySelectorAll('[data-show]').forEach((a) => a.addEventListener('click', () => {
    state.selectedId = a.dataset.show; state.filters = defaultFilters();
  }));
}

/* ------------------------------ Router ------------------------------ */
function route({ keepScroll = false } = {}) {
  const name = currentRoute();
  const y = window.scrollY;
  if (name !== 'map') { plan?.destroy(); plan = null; }
  document.body.classList.remove('no-scroll');
  if (name === 'map') renderMap();
  else if (name === 'bookings') renderBookings();
  else renderHome();
  markNav();
  if (keepScroll) window.scrollTo(0, y);
  else if (name === 'how' || name === 'locations') document.getElementById(name)?.scrollIntoView({ behavior: 'smooth' });
  else window.scrollTo(0, 0);
  if (name === 'map' && state.selectedId && !keepScroll) requestAnimationFrame(() => plan?.focus(state.selectedId));
}

window.addEventListener('hashchange', () => { state.menuOpen = false; renderShell(); route(); });
window.addEventListener('resize', () => paintToggle());
onSchemeChange(() => renderShell());
onAuthChange(() => { renderShell(); if (!document.querySelector('#modal-root:not([hidden])')) route({ keepScroll: true }); });
document.addEventListener('click', (e) => { if (state.acctOpen && e.target.isConnected && !e.target.closest('.acct')) { state.acctOpen = false; renderShell(); } });
onLangChange(() => { renderShell(); route({ keepScroll: true }); toast(t('toast.lang')); });
store.subscribe(() => renderShell());
renderShell();
route();
