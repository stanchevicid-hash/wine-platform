// Entrance scanner + age check (PB-29, PB-30), exit pickup desk (PB-17),
// and the pickup redemption shared with the winery scanner (PB-14, PB-26, BUG-01).
import * as S from '../store.js';
import { CITIES } from '../data/seed.js';
import { t, cityName, dayLabel, fmtDate } from '../i18n.js';
import { esc } from '../ui.js';
import { decode } from '../qr.js';
import { mountScanner } from '../scanner.js';

const ICON_OK = '<svg viewBox="0 0 48 48" class="big-icon" aria-hidden="true"><path d="M11 25l9 9 17-19"/></svg>';
const ICON_BAD = '<svg viewBox="0 0 48 48" class="big-icon" aria-hidden="true"><path d="M14 14l20 20M34 14L14 34"/></svg>';

// Full-screen result panel, readable from 2 m away.
export function showResult(el, { ok, title, text = '', body = '', actions = '' }) {
  const r = el.querySelector('[data-result]');
  r.className = `result ${ok ? 'ok' : 'bad'}`;
  r.hidden = false;
  r.innerHTML = `<div class="result-inner">${ok ? ICON_OK : ICON_BAD}<p class="result-title" role="alert">${title}</p>${text ? `<p class="result-text">${text}</p>` : ''}${body}<div class="result-actions">${actions}</div></div>`;
  r.querySelector('button')?.focus();
  return r;
}
export function hideResult(el) { const r = el.querySelector('[data-result]'); r.hidden = true; r.innerHTML = ''; }

const ticketDate = d => (d.d === 'pass' ? 'pass' : typeof d.d === 'number' ? CITIES[d.c].days[d.d] : d.d);
const admittedCount = (city, day) => Object.values(S.get('used', {})).filter(u => u.city === city && u.day === day).length;

export function entrance() {
  const st = S.settings();
  const city = st.gateCity, fd = S.festivalDay(city), day = fd >= 0 ? fd : st.gateDay;
  const date = CITIES[city].days[day];
  return {
    html: `<section class="wrap page staff">
      <p class="label">${t('role_staff')}</p><h1>${t('entrance_title')}</h1>
      <form class="row wrap-row" data-gate>
        <label>${t('gate_city')}<select name="city">${Object.keys(CITIES).map(c => `<option value="${c}" ${c === city ? 'selected' : ''}>${cityName(c)}</option>`).join('')}</select></label>
        <label>${t('gate_day')}<select name="day">${CITIES[city].days.map((d, i) => `<option value="${i}" ${i === day ? 'selected' : ''}>${t('day_n', { n: i + 1 })} · ${fmtDate(d)}</option>`).join('')}</select></label>
      </form>
      <p class="counter">${t('admitted_today')} <strong data-count>${admittedCount(city, date)}</strong> <span class="small">${t('min_age', { n: CITIES[city].minAge })}</span></p>
      <div data-scanner></div>
      <p class="small">${t('works_offline')}</p>
      <div data-result hidden></div></section>`,
    mount(el) {
      el.querySelector('[data-gate]').addEventListener('change', e => {
        const f = e.currentTarget;
        S.update('settings', {}, s => { s.gateCity = f.city.value; s.gateDay = e.target.name === 'city' ? 0 : +f.day.value; });
      });
      const next = () => { hideResult(el); el.querySelector('[data-count]').textContent = admittedCount(city, date); sc.resume(); };
      const bad = text => {
        showResult(el, { ok: false, title: t('ticket_refused'), text, actions: `<button class="btn btn-light" data-next>${t('next_guest')}</button>` }).querySelector('[data-next]').onclick = next;
      };
      const sc = mountScanner(el.querySelector('[data-scanner]'), {
        onCode: async text => {
          const r = await decode(text);
          if (!r.ok || r.type !== 'T') return bad(t('invalid_ticket'));
          const d = r.data;
          if (d.c !== city) return bad(t('wrong_city', { city: cityName(d.c) }));
          const td = ticketDate(d);
          if (td !== 'pass' && td !== date) return bad(t('wrong_day', { day: dayLabel(d.c, td) }));
          const key = `${d.id}:${date}`, used = S.get('used', {})[key];
          if (used) return bad(t('already_used', { time: used.time }));
          const local = S.tickets().find(x => x.id === d.id);
          const name = d.n || local?.name || t('name_unknown');
          const type = d.b2b ? t('trade_ticket') : td === 'pass' ? t('pass') : dayLabel(d.c, td);
          const res = showResult(el, {
            ok: true, title: t('valid_welcome'), text: `${esc(name)} · ${type}${d.b2b ? ' · B2B' : ''}`,
            body: `<div class="age-check"><p><strong>${t('check_id', { n: CITIES[city].minAge, city: cityName(city) })}</strong></p></div>`,
            actions: `<button class="btn btn-light" data-admit>${t('id_admit')}</button><button class="btn btn-outline-light" data-refuse>${t('id_refuse')}</button>`,
          });
          res.querySelector('[data-admit]').onclick = () => {
            S.update('used', {}, u => { u[key] = { time: S.nowHM(), at: new Date().toISOString(), age: true, city, day: date }; });
            showResult(el, { ok: true, title: t('admitted'), text: `${esc(name)} · ${t('age_verified')}`, body: `<p class="result-text">${t('give_wristband')}</p>`, actions: `<button class="btn btn-light" data-next>${t('next_guest')}</button>` }).querySelector('[data-next]').onclick = next;
          };
          res.querySelector('[data-refuse]').onclick = () => {
            showResult(el, { ok: false, title: t('refused_age'), text: t('refused_age_text'), actions: `<button class="btn btn-light" data-next>${t('next_guest')}</button>` }).querySelector('[data-next]').onclick = next;
          };
        },
      });
      return () => sc.stop();
    },
  };
}

// ---------- pickup redemption (one time only, recorded on the scanning device) ----------
export async function checkPickup(text, city, bth) {
  const r = await decode(text);
  if (!r.ok || r.type !== 'P') return { ok: false, reason: t('invalid_pickup') };
  const d = r.data, local = S.order(d.o);
  const c = d.c || local?.city;
  if (c && c !== city) return { ok: false, reason: t('pickup_wrong_city', { city: cityName(c) }) };
  if (d.bth !== bth) return { ok: false, reason: d.bth === 'EXIT' ? t('pickup_for_exit') : t('pickup_for_booth', { n: d.bth }) };
  const part = d.p || d.part;
  const key = `${d.o}:${d.bth}${part ? '.' + part : ''}`;
  const done = S.get('collected', {})[key];
  if (done) return { ok: false, reason: t('already_collected', { time: done.time, by: done.by }) };
  const items = d.items || local?.pickups.find(p => p.key === `${d.bth}${part ? '.' + part : ''}`)?.items;
  return { ok: true, key, data: d, items, local, part };
}

export function handOver(res, city, byLabel) {
  const { key, data, items, local, part } = res;
  const time = S.nowHM();
  S.update('collected', {}, c => { c[key] = { time, by: byLabel, at: new Date().toISOString() }; });
  if (local) {
    S.patchOrder(local.id, o => { const p = o.pickups.find(x => x.key === `${data.bth}${part ? '.' + part : ''}`); if (p) { p.status = 'collected'; p.collectedTime = time; } });
  } else if (items) {
    // Order bought on another device: record it here so live sales and payouts include it.
    const fd = S.festivalDay(city), day = CITIES[city].days[fd >= 0 ? fd : 0], hour = Math.min(21, Math.max(11, new Date().getHours()));
    S.update('remoteSales', [], l => items.forEach(([w, m, q]) => {
      const wine = S.wine(w); if (!wine) return;
      const mode = m === 'g' ? 'glass' : 'bottle';
      l.push({ orderId: data.o, city, day, hour, wineryId: wine.wineryId, wineId: w, mode, qty: q, cents: wine[mode] * q });
    }));
  }
}

export function itemsList(items, city, byBooth) {
  if (!items) return `<p class="result-text">${t('items_on_phone')}</p>`;
  const rows = items.map(([w, m, q]) => ({ w: S.wine(w), m, q }));
  if (!byBooth) return `<ul class="result-list">${rows.map(r => `<li>${r.q} × ${esc(r.w?.name || '?')} · ${t(r.m === 'g' ? 'glass' : 'bottle')}</li>`).join('')}</ul>`;
  const groups = {};
  rows.forEach(r => { const no = S.winery(r.w?.wineryId)?.booth[city] ?? '?'; (groups[no] ||= []).push(r); });
  return Object.keys(groups).sort((a, b) => a - b).map(no => `<p class="result-text"><strong>${t('booth')} ${no} · ${S.boothWinery(city, no)?.name || ''}</strong></p><ul class="result-list">${groups[no].map(r => `<li>${r.q} × ${esc(r.w?.name || '?')} · ${t('bottle')}</li>`).join('')}</ul>`).join('');
}

// Scanner page used by the exit desk and by each winery booth.
export function pickupScanner({ city, bth, byLabel, title, intro }) {
  return {
    html: `${intro}<div data-scanner></div><p class="small">${t('works_offline')}</p><div data-result hidden></div>`,
    mount(el) {
      const next = () => { hideResult(el); sc.resume(); };
      const nextBtn = `<button class="btn btn-light" data-next>${t('next_order')}</button>`;
      const sc = mountScanner(el.querySelector('[data-scanner]'), {
        placeholder: bth === 'EXIT' ? 'P-ABC123-EX-X4TZ' : `P-ABC123-${String(bth).padStart(2, '0')}-X4TZ`,
        onCode: async text => {
          const res = await checkPickup(text, city, bth);
          if (!res.ok) return (showResult(el, { ok: false, title: t('pickup_refused'), text: res.reason, actions: nextBtn }).querySelector('[data-next]').onclick = next);
          const r = showResult(el, {
            ok: true, title: title(res), text: `${t('order')} ${res.data.o}`,
            body: itemsList(res.items, city, bth === 'EXIT'),
            actions: `<button class="btn btn-light" data-hand>${t('hand_over')}</button><button class="btn btn-outline-light" data-cancel>${t('cancel')}</button>`,
          });
          r.querySelector('[data-cancel]').onclick = next;
          r.querySelector('[data-hand]').onclick = () => {
            handOver(res, city, byLabel);
            showResult(el, { ok: true, title: t('collected'), text: `${t('order')} ${res.data.o} · ${S.nowHM()}`, actions: nextBtn }).querySelector('[data-next]').onclick = next;
          };
        },
      });
      return () => sc.stop();
    },
  };
}

export function exit() {
  const city = S.settings().exitCity;
  const inner = pickupScanner({
    city, bth: 'EXIT', byLabel: t('exit_desk'), title: () => t('bottles_to_hand'),
    intro: `<section class="wrap page staff"><p class="label">${t('role_staff')}</p><h1>${t('exit_title')}</h1>
      <p class="lead">${t('exit_text')}</p>
      <label>${t('gate_city')}<select data-city>${Object.keys(CITIES).map(c => `<option value="${c}" ${c === city ? 'selected' : ''}>${cityName(c)}</option>`).join('')}</select></label>`,
  });
  return {
    html: inner.html + '</section>',
    mount(el) {
      el.querySelector('[data-city]').addEventListener('change', e => S.setSetting('exitCity', e.target.value));
      return inner.mount(el);
    },
  };
}
