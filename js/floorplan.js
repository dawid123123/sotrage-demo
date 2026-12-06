// Interactive floor plan: SVG rendering, hover tooltip, tap/click selection,
// drag to pan, wheel / pinch / buttons to zoom.

import { money, m2 } from './format.js';
import { t } from './i18n.js';

const GAP = 0.11; // half the spacing between neighbouring units, in metres
const BAR = GAP + 0.16; // status bar sits just inside the unit, on its door side

function doorLine(u) {
  const garage = u.h >= 4 && 'MNOPQ'.includes(u.row); // roller doors span most of the front
  const inset = garage ? Math.min(0.6, u.w * 0.12) : Math.min(0.3, Math.min(u.w, u.h) * 0.22);
  switch (u.door) {
    case 'top': return [u.x + inset, u.y + BAR, u.x + u.w - inset, u.y + BAR];
    case 'bottom': return [u.x + inset, u.y + u.h - BAR, u.x + u.w - inset, u.y + u.h - BAR];
    case 'left': return [u.x + BAR, u.y + inset, u.x + BAR, u.y + u.h - inset];
    default: return [u.x + u.w - BAR, u.y + inset, u.x + u.w - BAR, u.y + u.h - inset];
  }
}

// One label size per plan keeps the typography even; narrow units scale down to fit.
function unitMarkup(u, base) {
  const fs = Math.max(0.28, Math.min(base, u.h * 0.3, u.w * 0.36));
  // keep the labels clear of the status bar: nudge them away from the door side
  const shift = Math.min(0.22, u.h * 0.08);
  const cx = u.x + u.w / 2, cy = u.y + u.h / 2 + (u.door === 'bottom' ? -shift : u.door === 'top' ? shift : 0);
  const showSize = u.h >= fs * 2.8 && u.w >= fs * 2.4;
  const [x1, y1, x2, y2] = doorLine(u);
  const lod = fs < 0.42 ? 'tiny' : fs < 0.75 ? 'small' : '';
  return `<g class="unit ${lod}" data-id="${u.id}">
    <rect class="ushadow" x="${u.x + GAP}" y="${u.y + GAP + 0.07}" width="${u.w - GAP * 2}" height="${u.h - GAP * 2}" rx="0.14"/>
    <rect class="ubox" x="${u.x + GAP}" y="${u.y + GAP}" width="${u.w - GAP * 2}" height="${u.h - GAP * 2}" rx="0.14"/>
    <rect class="ushine" x="${u.x + GAP + 0.06}" y="${u.y + GAP + 0.05}" width="${Math.max(0, u.w - GAP * 2 - 0.12)}" height="0.06" rx="0.03"/>
    <line class="door" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>
    <text x="${cx}" y="${showSize ? cy - fs * 0.12 : cy + fs * 0.36}" font-size="${fs}" class="uid">${u.id}</text>
    ${showSize ? `<text x="${cx}" y="${cy + fs * 0.98}" font-size="${fs * 0.7}" class="usize">${m2(u.size)}</text>` : ''}
  </g>`;
}

function rowBlocks(units) {
  const rows = new Map();
  for (const u of units) {
    const r = rows.get(u.row) || { x1: Infinity, y1: Infinity, x2: -Infinity, y2: -Infinity };
    r.x1 = Math.min(r.x1, u.x); r.y1 = Math.min(r.y1, u.y);
    r.x2 = Math.max(r.x2, u.x + u.w); r.y2 = Math.max(r.y2, u.y + u.h);
    rows.set(u.row, r);
  }
  return [...rows.values()].map((r) => `<rect class="block" x="${r.x1}" y="${r.y1}" width="${r.x2 - r.x1}" height="${r.y2 - r.y1}"/>`).join('');
}

function planMarkup(plan, units, { interactive }) {
  const W = plan.width, H = plan.height;
  const corridors = plan.corridors.map((c) => {
    const label = c.key ? t(c.key, { n: c.n }) : t('plan.corridor', { n: c.n });
    const cls = c.drive ? 'corridor drive' : 'corridor';
    if (c.vertical) return `<rect class="${cls}" x="${c.x}" y="${c.y}" width="${c.w}" height="${c.h}"/>
         <line class="cline" x1="${c.x + c.w / 2}" y1="${c.y + 1}" x2="${c.x + c.w / 2}" y2="${c.y + c.h - 1}"/>
         <text class="clabel" transform="translate(${c.x + c.w / 2 + 0.2} ${c.y + c.h / 2}) rotate(-90)">${label}</text>`;
    if (c.quiet) return `<rect class="${cls} quiet" x="${c.x}" y="${c.y}" width="${c.w}" height="${c.h}"/>
         <text class="clabel q" x="${c.x + c.w / 2}" y="${c.y + c.h / 2 + 0.16}">${label}</text>`;
    return `<rect class="${cls}" x="${c.x}" y="${c.y}" width="${c.w}" height="${c.h}"/>
         ${c.drive
           ? `<line class="dline" x1="${c.x + 20}" y1="${c.y + c.h / 2}" x2="${c.x + c.w - 2}" y2="${c.y + c.h / 2}"/>`
           : `<line class="cline" x1="${c.x + 15}" y1="${c.y + c.h / 2}" x2="${c.x + c.w - 7}" y2="${c.y + c.h / 2}"/>`}
         <text class="clabel end" x="${c.x + c.w - 1}" y="${c.y + c.h / 2 + (c.drive ? -0.6 : 0.22)}">${label}</text>`;
  }).join('');
  const rooms = plan.rooms.map((r) => `
    <rect class="room" x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}"/>
    ${r.desk ? `<rect class="desk" x="${r.x + r.w / 2 - Math.min(3, r.w / 3)}" y="${r.y + 0.8}" width="${Math.min(6, r.w * 2 / 3)}" height="1" rx="0.25"/>` : ''}
    <text class="rlabel" x="${r.x + r.w / 2}" y="${r.y + (r.desk ? r.h * 0.72 : r.h / 2 + 0.3)}" font-size="${Math.min(0.6, r.w * 0.09)}">${t(r.key)}</text>`).join('');
  const fillers = plan.fillers.map((f) => `<rect class="filler" x="${f.x}" y="${f.y}" width="${f.w}" height="${f.h}"/>`).join('');
  const openings = plan.openings.map((o) => {
    const mid = [(o.x1 + o.x2) / 2, (o.y1 + o.y2) / 2];
    const line = `<line class="opening" x1="${o.x1}" y1="${o.y1}" x2="${o.x2}" y2="${o.y2}"/>`;
    if (o.noLabel) return line;
    if (o.side === 'right') return `${line}<text class="olabel" x="${o.x1 - 0.8}" y="${mid[1] + 0.25}" text-anchor="end" style="text-anchor:end">${t(o.key)} ←</text>`;
    if (o.side === 'top') return `${line}<text class="olabel" x="${mid[0]}" y="${o.y1 + 1.4}">${t(o.key)} ↓</text>`;
    return `${line}<text class="olabel" x="${mid[0]}" y="${o.y1 - 1}">${t(o.key)} ↑</text>`;
  }).join('');
  return `
    <rect class="floor" x="0.5" y="0.5" width="${W - 1}" height="${H - 1}"/>
    <defs><pattern id="hatch" width="0.6" height="0.6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="0.6" height="0.6" style="fill:var(--p-corr)"/><rect width="0.12" height="0.6" style="fill:var(--p-part)"/></pattern>
      ${['av', 'rs', 'rt'].map((k) => `<linearGradient id="ug-${k}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--u-${k})"/><stop offset="1" style="stop-color:var(--u-${k}-lo)"/></linearGradient>`).join('')}
    </defs>
    ${corridors}${rooms}${fillers}
    <g class="blocks">${rowBlocks(units)}</g>
    <g class="units ${interactive ? 'is-live' : ''}">${units.map((u) => unitMarkup(u, plan.font || 0.6)).join('')}</g>
    <rect class="outer" x="0.5" y="0.5" width="${W - 1}" height="${H - 1}"/>
    ${openings}`;
}

// Static preview (landing page). Not interactive.
export function renderPreview(el, plan, units, statusOf) {
  el.innerHTML = `<svg viewBox="0 0 ${plan.width} ${plan.height}" class="plan preview" aria-hidden="true">${planMarkup(plan, units, { interactive: false })}</svg>`;
  el.querySelectorAll('.unit').forEach((g) => { g.dataset.status = statusOf(g.dataset.id); });
}

// camera: a persistent {k, tx, ty} object so zoom survives re-renders (e.g. language switch).
export function createFloorPlan(host, { plan, units, statusOf, onSelect, onZoom, onHover, camera }) {
  const W = plan.width, H = plan.height;
  const byId = new Map(units.map((u) => [u.id, u]));
  host.innerHTML = `
    <svg viewBox="0 0 ${W} ${H}" class="plan" role="application" aria-label="${t('map.label')}">
      <g class="cam">${planMarkup(plan, units, { interactive: true })}</g>
    </svg>
    <div class="tip" role="tooltip" hidden></div>`;
  const svg = host.querySelector('svg');
  const cam = svg.querySelector('.cam');
  const tip = host.querySelector('.tip');
  const nodes = new Map([...svg.querySelectorAll('.unit')].map((g) => [g.dataset.id, g]));

  // ---- camera ----
  const c = camera || {};
  const MAX = 10;
  const clamp = () => {
    c.k = Math.min(MAX, Math.max(1, c.k));
    const pad = 4;
    c.tx = Math.min(pad, Math.max(W - W * c.k - pad, c.tx));
    c.ty = Math.min(pad, Math.max(H - H * c.k - pad, c.ty));
  };
  const apply = (animate = false) => {
    clamp();
    cam.style.transition = animate ? 'transform .45s cubic-bezier(.22,.8,.24,1)' : 'none';
    cam.style.transform = `translate(${c.tx}px, ${c.ty}px) scale(${c.k})`;
    svg.classList.toggle('zoomed', c.k > 1.05);
    // level of detail: pixels per metre on screen decides which labels are readable
    const r = host.getBoundingClientRect();
    const ppm = Math.min(r.width / W, r.height / H) * c.k;
    svg.classList.toggle('lod-0', ppm < 24);
    svg.classList.toggle('lod-1', ppm >= 24 && ppm < 34);
    onZoom?.(c.k);
  };
  const toSvg = (cx, cy) => {
    const pt = svg.createSVGPoint(); pt.x = cx; pt.y = cy;
    return pt.matrixTransform(svg.getScreenCTM().inverse());
  };
  const zoomAt = (p, factor, animate) => {
    const nk = Math.min(MAX, Math.max(1, c.k * factor));
    c.tx = p.x - (p.x - c.tx) * (nk / c.k);
    c.ty = p.y - (p.y - c.ty) * (nk / c.k);
    c.k = nk; apply(animate);
  };

  svg.addEventListener('dblclick', (e) => { if (!e.target.closest('.unit')) zoomAt(toSvg(e.clientX, e.clientY), 2, true); });
  svg.addEventListener('wheel', (e) => {
    e.preventDefault();
    zoomAt(toSvg(e.clientX, e.clientY), Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0018)));
  }, { passive: false });

  // ---- pointers: pan, pinch, tap ----
  const pointers = new Map();
  let downUnit = null, moved = 0, pinchDist = 0, last = null;

  svg.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 1) {
      downUnit = e.target.closest('.unit')?.dataset.id || null;
      moved = 0; last = { x: e.clientX, y: e.clientY };
    } else if (pointers.size === 2) {
      downUnit = null;
      const [a, b] = [...pointers.values()];
      pinchDist = Math.hypot(a.x - b.x, a.y - b.y);
    }
  });

  const onMove = (e) => {
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 1 && last) {
      moved += Math.abs(e.clientX - last.x) + Math.abs(e.clientY - last.y);
      if (moved > 6) {
        const p0 = toSvg(last.x, last.y), p1 = toSvg(e.clientX, e.clientY);
        c.tx += p1.x - p0.x; c.ty += p1.y - p0.y; apply();
        svg.classList.add('dragging'); hideTip();
      }
      last = { x: e.clientX, y: e.clientY };
    } else if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinchDist > 0) zoomAt(toSvg((a.x + b.x) / 2, (a.y + b.y) / 2), d / pinchDist);
      pinchDist = d; moved = 99;
    }
  };
  let lastTap = null;
  const end = (e) => {
    if (!pointers.has(e.pointerId)) return;
    pointers.delete(e.pointerId);
    if (pointers.size === 0) {
      // double-tap on empty floor zooms in (phones)
      if (!downUnit && moved <= 6 && e.type === 'pointerup' && e.pointerType === 'touch') {
        const now = Date.now();
        if (lastTap && now - lastTap.t < 320 && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 30) {
          zoomAt(toSvg(e.clientX, e.clientY), 2, true); lastTap = null;
        } else lastTap = { t: now, x: e.clientX, y: e.clientY };
      }
      if (downUnit && moved <= 6 && e.type === 'pointerup') onSelect(downUnit);
      downUnit = null; last = null; svg.classList.remove('dragging');
    } else if (pointers.size === 1) {
      const [p] = [...pointers.values()]; last = { ...p }; pinchDist = 0;
    }
  };
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', end);
  window.addEventListener('pointercancel', end);

  // ---- hover tooltip (mouse / pen only) ----
  function hideTip() { tip.hidden = true; }
  svg.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch' || pointers.size) return;
    const g = e.target.closest('.unit');
    if (!g || g.classList.contains('dim')) { if (tip.dataset.id) onHover?.(null); tip.dataset.id = ''; return hideTip(); }
    const u = byId.get(g.dataset.id); const s = statusOf(u);
    if (tip.dataset.id !== u.id) {
      tip.dataset.id = u.id;
      onHover?.(u.id);
      tip.innerHTML = `<div class="tip-row"><strong>${u.id}</strong><span class="dot-label s-${s}"><i></i>${t('status.' + s)}</span></div>
        <div class="tip-row"><span>${m2(u.size)}</span><span class="tip-price">${money(u.price)}<small>${t('per.month')}</small></span></div>`;
    }
    tip.hidden = false;
    const r = host.getBoundingClientRect();
    let x = e.clientX - r.left + 16, y = e.clientY - r.top + 16;
    if (x + tip.offsetWidth > r.width - 8) x = e.clientX - r.left - tip.offsetWidth - 16;
    if (y + tip.offsetHeight > r.height - 8) y = e.clientY - r.top - tip.offsetHeight - 16;
    tip.style.transform = `translate(${x}px, ${y}px)`;
  });
  svg.addEventListener('pointerleave', () => { hideTip(); if (tip.dataset.id) onHover?.(null); tip.dataset.id = ''; });

  // keyboard: arrows pan, +/- zoom
  host.tabIndex = 0;
  host.addEventListener('keydown', (e) => {
    const step = 4;
    const map = { ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] };
    if (map[e.key]) { c.tx += map[e.key][0]; c.ty += map[e.key][1]; apply(true); e.preventDefault(); }
    if (e.key === '+' || e.key === '=') api.zoomIn();
    if (e.key === '-') api.zoomOut();
  });

  // On tall (portrait) screens start zoomed so the plan fills the height.
  function home(animate) {
    const r = host.getBoundingClientRect();
    const ratio = r.width ? r.height / (r.width * H / W) : 1;
    // Only phones (narrow, tall frames) open zoomed in; larger screens show the whole building.
    c.k = ratio > 1.15 && r.width < 720 ? Math.min(1.7, ratio) : 1;
    // keep the plan centred in the frame (the viewBox centre is the frame centre)
    c.tx = (W - W * c.k) / 2; c.ty = (H - H * c.k) / 2;
    apply(animate);
  }

  const api = {
    update({ visible, selectedId }) {
      for (const [id, g] of nodes) {
        const u = byId.get(id);
        g.dataset.status = statusOf(u);
        g.classList.toggle('dim', !visible(u));
        g.classList.toggle('sel', id === selectedId);
      }
    },
    hideTip,
    // Highlight a unit from outside the map (e.g. hovering a result card).
    highlight(ids) { const set = new Set(ids || []); for (const [uid, g] of nodes) g.classList.toggle('hl', set.has(uid)); },
    zoomIn() { zoomAt({ x: W / 2, y: H / 2 }, 1.5, true); },
    zoomOut() { zoomAt({ x: W / 2, y: H / 2 }, 1 / 1.5, true); },
    reset() { home(true); },
    focus(id) {
      const u = byId.get(id); if (!u) return false;
      c.k = Math.max(c.k, Math.min(5, 14 / Math.max(u.w, u.h)));
      c.tx = W / 2 - (u.x + u.w / 2) * c.k; c.ty = H / 2 - (u.y + u.h / 2) * c.k;
      apply(true);
      return true;
    },
    destroy() {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', end);
      window.removeEventListener('pointercancel', end);
    },
  };
  if (c.k == null) home(false); else apply(false);
  return api;
}
