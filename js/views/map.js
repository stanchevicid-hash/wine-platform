// Interactive festival map (PB-21): pan, zoom, filters, tap a booth.
import * as S from '../store.js';
import { CITIES, WINERIES, GRAPES, MAP_ZONES, boothPos } from '../data/seed.js';
import { t, cityName, regionName, grapeName, money } from '../i18n.js';
import { esc, sample } from '../ui.js';

const VB = { x: 0, y: 0, w: 1100, h: 560 };

export function map({ city }) {
  if (!CITIES[city]) return `<section class="wrap page"><h1>${t('notfound')}</h1></section>`;
  const booths = [...WINERIES].map(w => ({ w, no: w.booth[city], ...boothPos(w.booth[city]) }));
  const regions = [...new Set(WINERIES.map(w => w.region))];
  const grapes = Object.keys(GRAPES).filter(g => S.wines().some(w => w.grape === g));
  const svg = `<svg class="fmap" viewBox="${VB.x} ${VB.y} ${VB.w} ${VB.h}" role="group" aria-label="${t('map_title', { city: cityName(city) })}">
    <rect x="0" y="0" width="1100" height="560" class="ground"/>
    <rect x="130" y="210" width="740" height="110" class="aisle"/><text x="500" y="270" class="aisle-t" text-anchor="middle">${t('map_aisle')}</text>
    ${MAP_ZONES.map(z => `<g class="zone${z.accent ? ' accent' : ''}${z.entrance ? ' entrance' : ''}"><rect x="${z.x}" y="${z.y}" width="${z.w}" height="${z.h}" rx="10"/><text x="${z.x + z.w / 2}" y="${z.y + z.h / 2 + 6}" text-anchor="middle">${t(z.key)}</text></g>`).join('')}
    <g class="you"><circle cx="140" cy="455" r="12"/><text x="160" y="460">${t('map_you')}</text></g>
    ${booths.map(b => `<g class="booth" tabindex="0" role="button" data-no="${b.no}" data-region="${b.w.region}" data-grapes="${[...new Set(S.wineryWines(b.w.id).map(x => x.grape))].join(' ')}" aria-label="${t('booth')} ${b.no}: ${esc(b.w.name)}">
      <rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" rx="8"/><text x="${b.x + b.w / 2}" y="${b.y + b.h / 2 + 7}" text-anchor="middle">${b.no}</text></g>`).join('')}
  </svg>`;
  return {
    html: `<section class="wrap page">
      <p class="label">${cityName(city)}</p><h1>${t('map')}</h1>
      <form class="row wrap-row" data-filter>
        <label>${t('region')}<select name="region"><option value="">${t('all')}</option>${regions.map(r => `<option value="${r}">${regionName(r)}</option>`).join('')}</select></label>
        <label>${t('grape')}<select name="grape"><option value="">${t('all')}</option>${grapes.map(g => `<option value="${g}">${grapeName(g)}</option>`).join('')}</select></label>
      </form>
      <div class="map-wrap">${svg}
        <div class="map-ctrl"><button class="btn-icon" data-z="0.8" aria-label="${t('zoom_in')}">+</button><button class="btn-icon" data-z="1.25" aria-label="${t('zoom_out')}">−</button><button class="btn-icon" data-reset aria-label="${t('zoom_reset')}">⟲</button></div>
      </div>
      <p class="small">${t('map_hint')}</p>
      <div data-card aria-live="polite"></div>${sample()}</section>`,
    mount(el) {
      const svgEl = el.querySelector('svg'), vb = { ...VB };
      const apply = () => svgEl.setAttribute('viewBox', `${vb.x} ${vb.y} ${vb.w} ${vb.h}`);
      const clamp = () => {
        vb.w = Math.min(VB.w, Math.max(200, vb.w)); vb.h = vb.w * VB.h / VB.w;
        vb.x = Math.min(VB.w - vb.w, Math.max(0, vb.x)); vb.y = Math.min(VB.h - vb.h, Math.max(0, vb.y));
      };
      const zoom = (f, cx = vb.x + vb.w / 2, cy = vb.y + vb.h / 2) => {
        vb.x = cx - (cx - vb.x) * f; vb.y = cy - (cy - vb.y) * f; vb.w *= f; clamp(); apply();
      };
      const toSvg = (px, py) => { const r = svgEl.getBoundingClientRect(); return [vb.x + (px - r.left) / r.width * vb.w, vb.y + (py - r.top) / r.height * vb.h]; };
      el.querySelectorAll('[data-z]').forEach(b => b.addEventListener('click', () => zoom(+b.dataset.z)));
      el.querySelector('[data-reset]').addEventListener('click', () => { Object.assign(vb, VB); apply(); });
      svgEl.addEventListener('wheel', e => { e.preventDefault(); zoom(e.deltaY > 0 ? 1.15 : 0.87, ...toSvg(e.clientX, e.clientY)); }, { passive: false });
      // drag to pan, two fingers to pinch
      const pts = new Map(); let last = null, dist = 0, moved = 0;
      svgEl.addEventListener('pointerdown', e => { pts.set(e.pointerId, [e.clientX, e.clientY]); last = [e.clientX, e.clientY]; moved = 0; if (pts.size === 2) { const [a, b] = [...pts.values()]; dist = Math.hypot(a[0] - b[0], a[1] - b[1]); } });
      svgEl.addEventListener('pointermove', e => {
        if (!pts.has(e.pointerId)) return;
        pts.set(e.pointerId, [e.clientX, e.clientY]);
        const r = svgEl.getBoundingClientRect();
        if (pts.size === 2) {
          const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
          if (dist) zoom(dist / d, ...toSvg((a[0] + b[0]) / 2, (a[1] + b[1]) / 2));
          dist = d; moved = 99;
        } else if (last) {
          const dx = e.clientX - last[0], dy = e.clientY - last[1];
          moved += Math.abs(dx) + Math.abs(dy);
          if (moved > 6) { if (!svgEl.hasPointerCapture(e.pointerId)) svgEl.setPointerCapture(e.pointerId); vb.x -= dx / r.width * vb.w; vb.y -= dy / r.height * vb.h; clamp(); apply(); }
          last = [e.clientX, e.clientY];
        }
      });
      const up = e => { pts.delete(e.pointerId); if (pts.size < 2) dist = 0; if (!pts.size) last = null; };
      svgEl.addEventListener('pointerup', up); svgEl.addEventListener('pointercancel', up);

      const card = el.querySelector('[data-card]');
      const show = g => {
        if (moved > 6) return;
        el.querySelectorAll('.booth.sel').forEach(x => x.classList.remove('sel'));
        g.classList.add('sel');
        const w = S.boothWinery(city, g.dataset.no), list = S.wineryWines(w.id).slice(0, 3);
        card.innerHTML = `<article class="card mini"><p class="label">${t('booth')} ${g.dataset.no}</p><h2>${w.name}</h2><p class="small">${regionName(w.region)}</p>
          <ul class="plain">${list.map(x => `<li>${esc(x.name)} · ${money(x.glass, city)} / ${t('glass')}</li>`).join('')}</ul>
          <a class="btn btn-sm" href="#/booth/${S.boothId(city, g.dataset.no)}">${t('open_booth')}</a></article>`;
      };
      el.querySelectorAll('.booth').forEach(g => {
        g.addEventListener('click', () => show(g));
        g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); moved = 0; show(g); } });
      });
      el.querySelector('[data-filter]').addEventListener('change', e => {
        const f = e.currentTarget;
        el.querySelectorAll('.booth').forEach(g => {
          const hit = (!f.region.value || g.dataset.region === f.region.value) && (!f.grape.value || g.dataset.grapes.split(' ').includes(f.grape.value));
          g.classList.toggle('dim', !hit);
        });
      });
    },
  };
}
