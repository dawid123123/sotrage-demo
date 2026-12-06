// Interactive 3D (isometric) floor plan: every unit is a small block you can hover,
// tap, highlight and book. Pan by dragging, zoom with wheel / pinch / double-tap / buttons.
import { money, m2 } from './format.js';
import { t } from './i18n.js';

const COS = Math.cos(Math.PI / 6), SIN = 0.5;
const GAP = 0.09;      // half the space between neighbouring units (m)
const SLAB = 0.7;      // visible thickness of the floor slab
const WALL = 1.5;      // height of the two back walls
const PAD = 1.2;

// Projection of a plan point (x, y in metres, z up) into the drawing.
function projector(plan) {
  const W = plan.width, H = plan.height;
  const minX = -H * COS - PAD, minY = -WALL - PAD;
  const VW = (W + H) * COS + PAD * 2, VH = (W + H) * SIN + WALL + SLAB + PAD * 2;
  const P = (x, y, z = 0) => [(x - y) * COS - minX, (x + y) * SIN - z - minY];
  const pts = (...list) => list.map((q) => P(...q).map((v) => v.toFixed(2)).join(',')).join(' ');
  return { W, H, VW, VH, P, pts };
}

function unitMarkup(u, base, pr, UHmax) {
  const UH = Math.min(UHmax, Math.max(0.45, u.h * 0.45)); // shallow lockers stay low so they don't hide the row behind
  const x0 = u.x + GAP, y0 = u.y + GAP, x1 = u.x + u.w - GAP, y1 = u.y + u.h - GAP;
  const { pts, P } = pr;
  const fs = Math.max(0.26, Math.min(base, u.w * 0.34, u.h * 0.34));
  const lod = fs < 0.4 ? 'tiny' : fs < 0.7 ? 'small' : '';
  const showSize = u.h >= fs * 2.6 && u.w >= fs * 2.2;
  const [cx, cy] = P((x0 + x1) / 2, (y0 + y1) / 2, UH);
  const i = Math.min(0.45, (x1 - x0) * 0.12);
  // roller door: on the visible south face, or as a strip on the roof edge for north-facing doors
  const door = u.door === 'bottom'
    ? `<polygon class="door" points="${pts([x0 + i, y1, 0], [x1 - i, y1, 0], [x1 - i, y1, UH * 0.82], [x0 + i, y1, UH * 0.82])}"/>`
    : `<polygon class="door" points="${pts([x0 + i, y0 + 0.06, UH], [x1 - i, y0 + 0.06, UH], [x1 - i, y0 + 0.24, UH], [x0 + i, y0 + 0.24, UH])}"/>`;
  return `<g class="unit ${lod}" data-id="${u.id}">
    <polygon class="f-e" points="${pts([x1, y0, 0], [x1, y1, 0], [x1, y1, UH], [x1, y0, UH])}"/>
    <polygon class="f-s" points="${pts([x0, y1, 0], [x1, y1, 0], [x1, y1, UH], [x0, y1, UH])}"/>
    <polygon class="f-t" points="${pts([x0, y0, UH], [x1, y0, UH], [x1, y1, UH], [x0, y1, UH])}"/>
    ${door}
    <text x="${cx.toFixed(2)}" y="${(showSize ? cy - fs * 0.05 : cy + fs * 0.35).toFixed(2)}" font-size="${fs.toFixed(2)}" class="uid">${u.id}</text>
    ${showSize ? `<text x="${cx.toFixed(2)}" y="${(cy + fs * 0.85).toFixed(2)}" font-size="${(fs * 0.68).toFixed(2)}" class="usize">${m2(u.size)}</text>` : ''}
  </g>`;
}

function planMarkup(plan, units, { interactive }) {
  const pr = projector(plan);
  const { W, H, P, pts } = pr;
  const UH = plan.id === 'large' ? 1.6 : 0.85;
  const base = plan.font || 0.6;
  const label = (x, y, text, cls = 'clabel', size) => { const [a, b] = P(x, y, 0); return `<text class="${cls}" x="${a.toFixed(2)}" y="${b.toFixed(2)}"${size ? ` font-size="${size}"` : ''}>${text}</text>`; };

  const slab = `
    <polygon class="slab-shadow" points="${pts([0.6, 0.6, -SLAB - 0.5], [W + 0.6, 0.6, -SLAB - 0.5], [W + 0.6, H + 0.6, -SLAB - 0.5], [0.6, H + 0.6, -SLAB - 0.5])}"/>
    <polygon class="slab-e" points="${pts([W, 0, 0], [W, H, 0], [W, H, -SLAB], [W, 0, -SLAB])}"/>
    <polygon class="slab-s" points="${pts([0, H, 0], [W, H, 0], [W, H, -SLAB], [0, H, -SLAB])}"/>
    <polygon class="floor" points="${pts([0, 0, 0], [W, 0, 0], [W, H, 0], [0, H, 0])}"/>
    <polygon class="wall-n" points="${pts([0, 0, 0], [W, 0, 0], [W, 0, WALL], [0, 0, WALL])}"/>
    <polygon class="wall-w" points="${pts([0, 0, 0], [0, H, 0], [0, H, WALL], [0, 0, WALL])}"/>
    <polyline class="wall-cap" points="${pts([0, H, WALL], [0, 0, WALL], [W, 0, WALL])}"/>
    <polyline class="lip" points="${pts([W, 0, 0.001], [W, H, 0.001], [0, H, 0.001])}"/>`;
  const corridors = plan.corridors.map((c) => {
    const text = c.key ? t(c.key, { n: c.n }) : t('plan.corridor', { n: c.n });
    const cls = c.drive ? 'corr drive' : 'corr';
    const lane = c.drive ? `<polyline class="lane" points="${pts([c.x + 2, c.y + c.h / 2, 0], [c.x + c.w - 2, c.y + c.h / 2, 0])}"/>` : '';
    const lx = c.vertical ? c.x + c.w / 2 : c.x + c.w - 1.2, ly = c.vertical ? c.y + c.h - 1.2 : c.y + c.h / 2 + 0.15;
    return `<polygon class="${cls}" points="${pts([c.x, c.y, 0], [c.x + c.w, c.y, 0], [c.x + c.w, c.y + c.h, 0], [c.x, c.y + c.h, 0])}"/>${lane}
      ${label(lx, ly, text, c.quiet ? 'clabel q' : 'clabel')}`;
  }).join('');
  const rooms = plan.rooms.map((r) => {
    const z = 0.35, [a, b] = P(r.x + r.w / 2, r.y + r.h / 2, z);
    return `<g class="room">
      <polygon class="r-e" points="${pts([r.x + r.w, r.y, 0], [r.x + r.w, r.y + r.h, 0], [r.x + r.w, r.y + r.h, z], [r.x + r.w, r.y, z])}"/>
      <polygon class="r-s" points="${pts([r.x, r.y + r.h, 0], [r.x + r.w, r.y + r.h, 0], [r.x + r.w, r.y + r.h, z], [r.x, r.y + r.h, z])}"/>
      <polygon class="r-t" points="${pts([r.x, r.y, z], [r.x + r.w, r.y, z], [r.x + r.w, r.y + r.h, z], [r.x, r.y + r.h, z])}"/>
      <text class="rlabel" x="${a.toFixed(2)}" y="${(b + 0.2).toFixed(2)}" font-size="${Math.min(0.62, r.w * 0.09).toFixed(2)}">${t(r.key)}</text></g>`;
  }).join('');
  const fillers = plan.fillers.map((f) => `<polygon class="filler" points="${pts([f.x, f.y, 0], [f.x + f.w, f.y, 0], [f.x + f.w, f.y + f.h, 0], [f.x, f.y + f.h, 0])}"/>`).join('');
  const openings = plan.openings.filter((o) => !o.noLabel).map((o) => {
    const mx = (o.x1 + o.x2) / 2, my = (o.y1 + o.y2) / 2;
    const gap = `<polyline class="opening" points="${pts([Math.min(o.x1, W), Math.min(o.y1, H), 0.01], [Math.min(o.x2, W), Math.min(o.y2, H), 0.01])}"/>`;
    const lx = o.side === 'right' ? W + 1.6 : mx, ly = o.side === 'right' ? my : H + 1.4;
    return gap + label(lx, ly, `${t(o.key)} ${o.side === 'right' ? '↖' : '↑'}`, 'olabel');
  }).join('');
  // painter's order: blocks further back are drawn first
  const sorted = [...units].sort((a, b) => (a.x + a.w / 2 + a.y + a.h / 2) - (b.x + b.w / 2 + b.y + b.h / 2));
  return `${slab}${corridors}${fillers}${rooms}
    <g class="units ${interactive ? 'is-live' : ''}">${sorted.map((u) => unitMarkup(u, base, pr, UH)).join('')}</g>${openings}`;
}

const DEFS = `<defs><pattern id="hatch" width="0.6" height="0.6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="0.6" height="0.6" style="fill:var(--p-corr)"/><rect width="0.12" height="0.6" style="fill:var(--p-part)"/></pattern>
  <linearGradient id="wallg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--wall-top)"/><stop offset="1" style="stop-color:var(--wall-bot)"/></linearGradient></defs>`;

// Static preview (landing page). Not interactive.
export function renderPreview(el, plan, units, statusOf) {
  const { VW, VH } = projector(plan);
  el.innerHTML = `<svg viewBox="0 0 ${VW.toFixed(2)} ${VH.toFixed(2)}" class="plan iso3d preview" aria-hidden="true">${DEFS}${planMarkup(plan, units, { interactive: false })}</svg>`;
  el.querySelectorAll('.unit').forEach((g) => { g.dataset.status = statusOf(g.dataset.id); });
}

// camera: a persistent {k, tx, ty} object so zoom survives re-renders (e.g. language switch).
export function createFloorPlan(host, { plan, units, statusOf, onSelect, onZoom, onHover, camera }) {
  const pr = projector(plan);
  const W = pr.VW, H = pr.VH; // camera works in drawing units
  const UH = plan.id === 'large' ? 1.6 : 0.85;
  const byId = new Map(units.map((u) => [u.id, u]));
  host.innerHTML = `
    <svg viewBox="0 0 ${W.toFixed(2)} ${H.toFixed(2)}" class="plan iso3d" role="application" aria-label="${t('map.label')}">${DEFS}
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
      c.k = Math.max(c.k, Math.min(5, 16 / Math.max(u.w, u.h)));
      const [px, py] = pr.P(u.x + u.w / 2, u.y + u.h / 2, UH);
      c.tx = W / 2 - px * c.k; c.ty = H / 2 - py * c.k;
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
