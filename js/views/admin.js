// Organiser: overview, reports + CSV (PB-31), B2B approval (PB-34), updates (PB-24), QR posters.
import * as S from '../store.js';
import { CITIES, WINERIES, FEE } from '../data/seed.js';
import { t, tx, money, curOf, conv, fmtDate, fmtDateTime, cityName } from '../i18n.js';
import { esc, sample, toast } from '../ui.js';
import { qrSVG } from '../qr.js';
import { approve, reject, ROLES } from './b2b.js';

const tabs = active => `<nav class="tabs" aria-label="${t('role_organiser')}">${[['', 'nav_overview', 1], ['/reports', 'nav_reports', 4], ['/b2b', 'nav_b2b_admin', 2], ['/updates', 'nav_updates', 4], ['/posters', 'nav_posters', 1]]
  .filter(x => S.has(x[2])).map(([p, k]) => `<a href="#/admin${p}" ${p === active ? 'aria-current="page"' : ''}>${t(k)}</a>`).join('')}</nav>`;
const headr = (active, title) => `<p class="label">${t('role_organiser')}</p><h1>${title}</h1>${tabs(active)}`;

export function overview() {
  const pending = S.b2bList().filter(x => x.status === 'pending').length;
  return {
    live: true,
    html: `<section class="wrap page">${headr('', t('admin_title'))}
      <div class="stats">${Object.keys(CITIES).map(c => { const s = S.ticketsSold(c); return `<div class="stat"><span>${t('tickets_sold')} · ${cityName(c)}</span><strong>${(s.d1 + s.d2 + s.pass + s.b2b).toLocaleString()}</strong></div>`; }).join('')}
      ${S.has(2) ? `<div class="stat"><span>${t('b2b_pending')}</span><strong>${pending}</strong></div>` : ''}
      ${S.has(4) ? Object.keys(CITIES).map(c => `<div class="stat"><span>${t('wine_revenue')} · ${cityName(c)}</span><strong>${money(S.saleLines(c).reduce((s, l) => s + l.cents, 0), c)}</strong></div>`).join('') : ''}</div>
      <div class="tiles">
        ${S.has(4) ? `<a class="tile" href="#/admin/reports"><strong>${t('nav_reports')}</strong><span>${t('tile_reports')}</span></a>` : ''}
        ${S.has(2) ? `<a class="tile" href="#/admin/b2b"><strong>${t('nav_b2b_admin')}</strong><span>${t('tile_b2b', { n: pending })}</span></a>` : ''}
        ${S.has(4) ? `<a class="tile" href="#/admin/updates"><strong>${t('nav_updates')}</strong><span>${t('tile_updates')}</span></a>` : ''}
        <a class="tile" href="#/admin/posters"><strong>${t('nav_posters')}</strong><span>${t('tile_posters')}</span></a>
        <a class="tile" href="#/outbox"><strong>${t('nav_outbox')}</strong><span>${t('tile_outbox')}</span></a>
      </div>${sample()}</section>`,
  };
}

// ---------- reports ----------
function reportData(city, dayIdx) {
  const days = CITIES[city].days, cur = curOf(city), cv = c => (conv(c, cur) / 100).toFixed(2);
  const inDay = d => dayIdx === 'all' || d === days[dayIdx];
  const s = S.ticketsSold(city);
  const tickets = [[t('day_n', { n: 1 }), s.d1], [t('day_n', { n: 2 }), s.d2], [t('pass'), s.pass], [t('trade_ticket'), s.b2b]]
    .filter((_, i) => dayIdx === 'all' || i === dayIdx || i >= 2);
  const lines = S.saleLines(city).filter(l => inDay(l.day));
  const per = WINERIES.map(w => {
    const g = lines.filter(l => l.wineryId === w.id).reduce((a, l) => a + l.cents, 0), fee = Math.round(g * FEE);
    return { w, booth: w.booth[city], gross: g, fee, net: g - fee };
  }).sort((a, b) => a.booth - b.booth);
  const daily = days.map((d, i) => ({ i, d, ...S.payouts(city).find(p => p.day === d) })).filter(x => inDay(x.d));
  const b2b = S.b2bList().filter(x => x.city === city);
  return { cur, cv, tickets, per, daily, b2b, total: per.reduce((a, p) => ({ gross: a.gross + p.gross, fee: a.fee + p.fee, net: a.net + p.net }), { gross: 0, fee: 0, net: 0 }) };
}

export function reports(_, q) {
  const city = q.get('city') === 'nyc' ? 'nyc' : 'sha';
  const dayIdx = q.get('day') === '0' || q.get('day') === '1' ? +q.get('day') : 'all';
  const r = reportData(city, dayIdx), m = c => money(c, city);
  const csvBtn = k => `<button class="btn btn-sm btn-ghost no-print" data-csv="${k}">${t('export_csv')}</button>`;
  return {
    live: true,
    html: `<section class="wrap page report">${headr('/reports', t('reports_title'))}
      <form class="row wrap-row no-print" data-filter>
        <label>${t('gate_city')}<select name="city">${Object.keys(CITIES).map(c => `<option value="${c}" ${c === city ? 'selected' : ''}>${cityName(c)}</option>`).join('')}</select></label>
        <label>${t('gate_day')}<select name="day"><option value="all">${t('both_days')}</option>${CITIES[city].days.map((d, i) => `<option value="${i}" ${i === dayIdx ? 'selected' : ''}>${t('day_n', { n: i + 1 })} · ${fmtDate(d)}</option>`).join('')}</select></label>
        <button type="button" class="btn btn-ghost" data-print>${t('print')}</button>
      </form>
      <p class="print-only">${cityName(city)} · ${dayIdx === 'all' ? t('both_days') : fmtDate(CITIES[city].days[dayIdx])}</p>
      <div class="stats"><div class="stat"><span>${t('wine_revenue')}</span><strong>${m(r.total.gross)}</strong></div><div class="stat"><span>${t('fee', { p: FEE * 100 })}</span><strong>${m(r.total.fee)}</strong></div><div class="stat"><span>${t('payouts_to_wineries')}</span><strong>${m(r.total.net)}</strong></div></div>
      <section class="rep"><div class="row between"><h2>${t('rep_tickets')}</h2>${csvBtn('tickets')}</div>
        <table class="table"><thead><tr><th scope="col">${t('ticket_type')}</th><th scope="col" class="num">${t('sold')}</th></tr></thead><tbody>${r.tickets.map(([n, v]) => `<tr><td>${n}</td><td class="num">${v.toLocaleString()}</td></tr>`).join('')}</tbody></table></section>
      <section class="rep"><div class="row between"><h2>${t('rep_daily')}</h2>${csvBtn('daily')}</div>
        <table class="table"><thead><tr><th scope="col">${t('payout_time')}</th><th scope="col" class="num">${t('gross')}</th><th scope="col" class="num">${t('net')}</th><th scope="col">${t('status')}</th></tr></thead><tbody>${r.daily.map(d => `<tr><td>${fmtDate(d.d)}, 23:00</td><td class="num">${m(d.gross)}</td><td class="num"><strong>${m(d.net)}</strong></td><td><span class="tag ${d.status === 'paid' ? 'ok' : 'warn'}">${t('st_' + d.status)}</span> ${t('n_wineries', { n: WINERIES.length })}</td></tr>`).join('')}</tbody></table></section>
      <section class="rep"><div class="row between"><h2>${t('rep_wineries')}</h2>${csvBtn('wineries')}</div>
        <div class="table-wrap"><table class="table"><thead><tr><th scope="col">${t('booth')}</th><th scope="col">${t('winery')}</th><th scope="col" class="num">${t('gross')}</th><th scope="col" class="num">${t('fee', { p: FEE * 100 })}</th><th scope="col" class="num">${t('net')}</th></tr></thead>
        <tbody>${r.per.map(p => `<tr><td>${p.booth}</td><td>${p.w.name}</td><td class="num">${m(p.gross)}</td><td class="num">${m(p.fee)}</td><td class="num">${m(p.net)}</td></tr>`).join('')}</tbody></table></div></section>
      <section class="rep"><div class="row between"><h2>${t('rep_b2b')}</h2>${csvBtn('b2b')}</div>
        <table class="table"><thead><tr><th scope="col">${t('b2b_role')}</th>${['pending', 'approved', 'rejected'].map(s => `<th scope="col" class="num">${t('st_' + s)}</th>`).join('')}</tr></thead>
        <tbody>${ROLES.map(role => `<tr><td>${t('b2b_role_' + role)}</td>${['pending', 'approved', 'rejected'].map(s => `<td class="num">${r.b2b.filter(x => x.role === role && x.status === s).length}</td>`).join('')}</tr>`).join('')}</tbody></table>
        <p class="small">${t('b2b_trade_sold', { n: S.ticketsSold(city).b2b })}</p></section>
      <p class="small">${t('rate_note_' + r.cur)}</p>${sample()}</section>`,
    mount(el) {
      el.querySelector('[data-filter]').addEventListener('change', e => {
        const f = e.currentTarget;
        location.hash = `#/admin/reports?city=${f.city.value}${e.target.name === 'city' || f.day.value === 'all' ? '' : '&day=' + f.day.value}`;
      });
      el.querySelector('[data-print]').addEventListener('click', () => print());
      el.querySelectorAll('[data-csv]').forEach(b => b.addEventListener('click', () => {
        const k = b.dataset.csv, rows = {
          tickets: [['city', 'type', 'sold'], ...r.tickets.map(([n, v]) => [city, n, v])],
          daily: [['city', 'day', 'payout_time', `gross_${r.cur}`, `net_${r.cur}`, 'status'], ...r.daily.map(d => [city, d.d, '23:00', r.cv(d.gross), r.cv(d.net), d.status])],
          wineries: [['city', 'booth', 'winery', `gross_${r.cur}`, `fee_${r.cur}`, `net_${r.cur}`], ...r.per.map(p => [city, p.booth, p.w.name, r.cv(p.gross), r.cv(p.fee), r.cv(p.net)])],
          b2b: [['id', 'company', 'role', 'country', 'city', 'status'], ...r.b2b.map(x => [x.id, x.company, x.role, x.country, x.city, x.status])],
        }[k];
        S.download(`awe-${k}-${city}.csv`, '﻿' + S.exportCSV(rows), 'text/csv');
      }));
    },
  };
}

export function b2bAdmin() {
  const list = S.b2bList().slice().reverse();
  return {
    live: true,
    html: `<section class="wrap page">${headr('/b2b', t('b2b_admin_title'))}
      <ul class="manage">${list.map(r => `<li class="manage-row"><div class="row between wrap-row"><div><strong>${esc(r.company)}</strong> · ${esc(r.name)}<br>
        <span class="small">${t('b2b_role_' + r.role)} · ${esc(r.country)} · ${cityName(r.city)} · ${esc(r.email)}</span></div>
        <div class="row">${r.status === 'pending' ? `<button class="btn btn-sm" data-approve="${r.id}">${t('approve')}</button><button class="btn btn-sm btn-ghost" data-reject="${r.id}">${t('reject')}</button>` : `<span class="tag ${r.status === 'approved' ? 'ok' : 'bad'}">${t('st_' + r.status)}</span>`}</div></div></li>`).join('')}</ul>
      ${sample()}</section>`,
    mount(el) {
      el.querySelectorAll('[data-approve]').forEach(b => b.addEventListener('click', async () => { b.disabled = true; await approve(b.dataset.approve); toast(t('approved_sent')); }));
      el.querySelectorAll('[data-reject]').forEach(b => b.addEventListener('click', () => { reject(b.dataset.reject); toast(t('rejected_sent')); }));
    },
  };
}

export function updates() {
  const list = S.get('updates', []);
  return {
    html: `<section class="wrap page">${headr('/updates', t('updates_title'))}
      <form class="card stack narrow-form" data-upd>
        <label>${t('gate_city')}<select name="city">${Object.keys(CITIES).map(c => `<option value="${c}">${cityName(c)}</option>`).join('')}</select></label>
        <label>${t('msg_en')}<textarea name="en" rows="2" required placeholder="Weather: covered tent area opens at 14:00"></textarea></label>
        <label>${t('msg_zh')}<textarea name="zh" rows="2" required placeholder="天气提示：有顶帐篷区域将于14:00开放"></textarea></label>
        <p class="error" role="alert" data-err></p>
        <button class="btn">${t('send_update')}</button></form>
      <h2>${t('sent_updates')}</h2>
      ${list.length ? `<ul class="manage">${list.map(u => `<li class="manage-row"><strong>${cityName(u.city)}</strong> · <span class="small">${fmtDateTime(u.at)}</span><br>${esc(tx(u.msg))}</li>`).join('')}</ul>` : `<p class="small">${t('no_updates')}</p>`}
    </section>`,
    mount(el) {
      const f = el.querySelector('[data-upd]');
      f.addEventListener('submit', e => {
        e.preventDefault();
        const en = f.en.value.trim(), zh = f.zh.value.trim();
        if (!en || !zh) { f.querySelector('[data-err]').textContent = t('err_both_lang'); return; }
        const u = { id: S.uid(5), city: f.city.value, msg: { en, zh }, at: new Date().toISOString() };
        S.update('updates', [], l => l.unshift(u));
        const s = S.ticketsSold(u.city);
        S.mail('update', t('all_holders', { n: (s.d1 + s.d2 + s.pass + s.b2b).toLocaleString(), city: cityName(u.city) }), { city: u.city, msg: u.msg });
        toast(t('update_sent'));
        dispatchEvent(new HashChangeEvent('hashchange'));
      });
    },
  };
}

export function posters(_, q) {
  const city = q.get('city') === 'nyc' ? 'nyc' : 'sha';
  const base = location.href.split('#')[0];
  const gate = `${base}#/onsite/${city}`;
  return {
    html: `<section class="wrap page posters-page">
      <div class="no-print">${headr('/posters', t('posters_title'))}
      <form class="row wrap-row" data-city><label>${t('gate_city')}<select name="city">${Object.keys(CITIES).map(c => `<option value="${c}" ${c === city ? 'selected' : ''}>${cityName(c)}</option>`).join('')}</select></label>
      <button type="button" class="btn" data-print>${t('print_posters')}</button></form>
      <p class="small">${t('posters_text')}</p></div>
      <div class="poster-grid">
        <article class="poster gate"><p class="poster-kicker">${cityName(city)}</p><h2>${t('poster_gate')}</h2><div class="qr-box">${qrSVG(gate, t('poster_gate'))}</div><p>${t('poster_gate_text')}</p><p class="small">${esc(gate)}</p></article>
        ${S.has(2) ? [...WINERIES].sort((a, b) => a.booth[city] - b.booth[city]).map(w => {
          const url = `${base}#/booth/${S.boothId(city, w.booth[city])}`;
          return `<article class="poster"><p class="poster-kicker">${t('booth')}</p><p class="poster-no">${w.booth[city]}</p><h2>${w.name}</h2><div class="qr-box">${qrSVG(url, `${t('booth')} ${w.booth[city]}`)}</div><p>${t('poster_booth_text')}</p><p class="small">${esc(url)}</p></article>`;
        }).join('') : ''}
      </div></section>`,
    mount(el) {
      el.querySelector('[data-city]').addEventListener('change', e => { location.hash = `#/admin/posters?city=${e.target.value}`; });
      el.querySelector('[data-print]').addEventListener('click', () => print());
    },
  };
}
