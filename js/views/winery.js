// Winery screens: wine list (PB-25, PB-27, PB-36), pickup scanner (PB-26),
// live sales (PB-28), payouts (PB-15), "order ready" (PB-37).
import * as S from '../store.js';
import { CITIES, WINERIES, GRAPES, COLOURS, FEE } from '../data/seed.js';
import { t, money, fmtDate, cityName, regionName, grapeName, colourName, curNote } from '../i18n.js';
import { esc, label, sample, empty, toast } from '../ui.js';
import { pickupScanner } from './staff.js';

const wcity = () => S.settings().wineryCity || 'sha';
function head(wy, active) {
  const city = wcity(), no = wy.booth[city];
  const tabs = [['wines', 'nav_wines', 2], ['scan', 'nav_wscan', 3], ['sales', 'nav_sales', 4]].filter(x => S.has(x[2]));
  return `<p class="label">${t('role_winery')} · ${cityName(city)} · ${t('booth')} ${no}</p><h1>${wy.name}</h1>
    <nav class="tabs" aria-label="${t('winery_tabs')}">${tabs.map(([k, n]) => `<a href="#/winery/${wy.id}/${k}" ${k === active ? 'aria-current="page"' : ''}>${t(n)}</a>`).join('')}</nav>`;
}
const missing = () => `<section class="wrap narrow page">${empty(t('winery_missing'), t('winery_missing_text'), `<a class="btn" href="#/winery">${t('nav_dashboard')}</a>`)}</section>`;

export function home() {
  const st = S.settings(), city = wcity(), wy = S.winery(st.wineryId) || WINERIES[0];
  const no = wy.booth[city];
  const preparing = S.has(4) ? S.orders().filter(o => o.city === city).flatMap(o => o.pickups.filter(p => p.bth === no && p.status === 'preparing').map(p => ({ o, p }))) : [];
  return {
    live: true,
    html: `<section class="wrap page">
      <p class="label">${t('role_winery')}</p><h1>${t('winery_dash')}</h1>
      <form class="row wrap-row" data-pick>
        <label>${t('gate_city')}<select name="city">${Object.keys(CITIES).map(c => `<option value="${c}" ${c === city ? 'selected' : ''}>${cityName(c)}</option>`).join('')}</select></label>
        <label>${t('your_winery')}<select name="wy">${[...WINERIES].sort((a, b) => a.booth[city] - b.booth[city]).map(w => `<option value="${w.id}" ${w.id === wy.id ? 'selected' : ''}>${t('booth')} ${w.booth[city]} · ${w.name}</option>`).join('')}</select></label>
      </form>
      <div class="tiles">
        <a class="tile" href="#/winery/${wy.id}/wines"><strong>${t('nav_wines')}</strong><span>${t('tile_wines', { n: S.wineryWines(wy.id, true).length })}</span></a>
        ${S.has(3) ? `<a class="tile" href="#/winery/${wy.id}/scan"><strong>${t('nav_wscan')}</strong><span>${t('tile_scan', { n: no })}</span></a>` : ''}
        ${S.has(4) ? `<a class="tile" href="#/winery/${wy.id}/sales"><strong>${t('nav_sales')}</strong><span>${t('tile_sales')}</span></a>` : ''}
      </div>
      ${S.has(4) ? `<h2>${t('to_prepare')}</h2>${preparing.length ? `<ul class="order-list">${preparing.map(({ o, p }) => `<li><span><strong>${t('order')} ${o.id}</strong><br><span class="small">${p.items.map(([w, m, q]) => `${q} × ${esc(S.wine(w)?.name)} (${t(m === 'g' ? 'glass' : 'bottle')})`).join(', ')}</span></span><button class="btn btn-sm" data-ready="${o.id}|${p.key}">${t('mark_ready')}</button></li>`).join('')}</ul>` : `<p class="small">${t('nothing_to_prepare')}</p>`}` : ''}
      ${sample()}</section>`,
    mount(el) {
      el.querySelector('[data-pick]').addEventListener('change', e => {
        const f = e.currentTarget;
        S.update('settings', {}, s => { s.wineryCity = f.city.value; s.wineryId = f.wy.value; });
      });
      el.querySelectorAll('[data-ready]').forEach(b => b.addEventListener('click', () => {
        const [oid, key] = b.dataset.ready.split('|');
        S.patchOrder(oid, o => { o.pickups.find(p => p.key === key).status = 'ready'; });
        toast(t('marked_ready'));
      }));
    },
  };
}

// ---------- wine list ----------
const GRAPE_KEYS = Object.keys(GRAPES);
function wineForm(w = {}) {
  return `<div class="grid2">
    <label>${t('wine_name')}<input name="name" required value="${esc(w.name || '')}"></label>
    <label>${t('grape')}<select name="grape">${GRAPE_KEYS.map(g => `<option value="${g}" ${g === w.grape ? 'selected' : ''}>${grapeName(g)}</option>`).join('')}</select></label>
    <label>${t('vintage')}<input name="vintage" type="number" inputmode="numeric" min="1990" max="2026" required value="${w.vintage || 2024}"></label>
    <label>${t('colour')}<select name="colour">${COLOURS.map(c => `<option value="${c}" ${c === w.colour ? 'selected' : ''}>${colourName(c)}</option>`).join('')}</select></label>
    <label>${t('alcohol')} (%)<input name="abv" type="number" inputmode="decimal" step="0.5" min="5" max="20" required value="${w.abv || 12.5}"></label>
    <label>${t('price_glass_eur')}<input name="glass" type="number" inputmode="decimal" step="0.5" min="1" required value="${w.glass ? w.glass / 100 : 6}"></label>
    <label>${t('price_bottle_eur')}<input name="bottle" type="number" inputmode="decimal" step="1" min="5" required value="${w.bottle ? w.bottle / 100 : 28}"></label>
    <label>${t('notes_en')}<input name="notes_en" value="${esc(w.notes?.en || '')}"></label>
    <label>${t('notes_zh')}<input name="notes_zh" value="${esc(w.notes?.zh || '')}"></label></div>`;
}
const readForm = f => ({
  name: f.name.value.trim(), grape: f.grape.value, vintage: +f.vintage.value, colour: f.colour.value, abv: +f.abv.value,
  glass: Math.round(+f.glass.value * 100), bottle: Math.round(+f.bottle.value * 100), notes: { en: f.notes_en.value.trim(), zh: f.notes_zh.value.trim() },
});

export function wines({ id }) {
  const wy = S.winery(id); if (!wy) return missing();
  const city = wcity(), list = S.wineryWines(id, true);
  return {
    html: `<section class="wrap page">${head(wy, 'wines')}
      <p>${t('wines_intro')}</p>
      <ul class="manage">${list.map(w => `<li class="manage-row${w.hidden ? ' is-hidden' : ''}">
        <div><strong>${esc(w.name)}</strong> <span class="small">${grapeName(w.grape)} · ${w.vintage} · ${colourName(w.colour)}</span>
          ${w.hidden ? `<span class="tag">${t('hidden')}</span>` : ''}${S.has(3) && w.soldOut ? `<span class="tag bad">${t('sold_out')}</span>` : ''}</div>
        <form class="row wrap-row" data-price="${w.id}">
          <label class="inline">${t('glass')} €<input name="glass" type="number" step="0.5" min="1" inputmode="decimal" value="${w.glass / 100}"></label>
          <label class="inline">${t('bottle')} €<input name="bottle" type="number" step="1" min="5" inputmode="decimal" value="${w.bottle / 100}"></label>
          <button class="btn btn-sm">${t('save')}</button>
          ${S.has(3) ? `<label class="switch"><input type="checkbox" data-soldout="${w.id}" ${w.soldOut ? 'checked' : ''}> ${t('sold_out')}</label>` : ''}
          <label class="switch"><input type="checkbox" data-hide="${w.id}" ${w.hidden ? 'checked' : ''}> ${t('hide')}</label>
        </form>
        <p class="small">${t('visitors_see')} ${money(w.glass, city)} / ${money(w.bottle, city)}</p></li>`).join('')}</ul>
      <details class="card"><summary>${t('add_wine')}</summary><form class="stack" data-add>${wineForm()}<button class="btn">${t('add_wine')}</button></form></details>
      ${S.has(3) ? `<section class="card stack" data-excel><h2>${t('excel_title')}</h2><p>${t('excel_text')}</p>
        <div class="row wrap-row"><button class="btn btn-ghost" data-tpl="xlsx">${t('tpl_xlsx')}</button><button class="btn btn-ghost" data-tpl="csv">${t('tpl_csv')}</button>
        <label class="btn file-btn">${t('upload_file')}<input type="file" accept=".xlsx,.xls,.csv" data-file></label></div>
        <div data-preview aria-live="polite"></div></section>` : ''}
      ${curNote(city)}</section>`,
    mount(el) {
      el.querySelectorAll('[data-price]').forEach(f => f.addEventListener('submit', e => {
        e.preventDefault();
        const glass = Math.round(+f.glass.value * 100), bottle = Math.round(+f.bottle.value * 100);
        if (!(glass > 0 && bottle > 0)) return toast(t('err_price'), 'bad');
        S.editWine(f.dataset.price, { glass, bottle });
        toast(t('saved_live'));
      }));
      el.querySelectorAll('[data-soldout]').forEach(c => c.addEventListener('change', () => { S.editWine(c.dataset.soldout, { soldOut: c.checked }); toast(c.checked ? t('now_sold_out') : t('now_available')); route(); }));
      el.querySelectorAll('[data-hide]').forEach(c => c.addEventListener('change', () => { S.editWine(c.dataset.hide, { hidden: c.checked }); toast(t('saved_live')); route(); }));
      el.querySelector('[data-add]').addEventListener('submit', e => {
        e.preventDefault();
        const w = readForm(e.target);
        if (!w.name) return toast(t('err_wine_name'), 'bad');
        S.addWine({ ...w, wineryId: id });
        toast(t('wine_added'));
        route();
      });
      const ex = el.querySelector('[data-excel]');
      if (ex) excel(ex, id);
    },
  };
}
const route = () => dispatchEvent(new HashChangeEvent('hashchange'));

// ---------- PB-36: Excel / CSV upload ----------
const COLS = ['name', 'grape', 'vintage', 'colour', 'alcohol', 'price_glass_eur', 'price_bottle_eur', 'notes_en', 'notes_zh'];
const EXAMPLE = ['Grüner Veltliner Ried Sonnberg', 'Grüner Veltliner', 2024, 'white', 12.5, 6.5, 29, 'Green apple and white pepper.', '青苹果与白胡椒香气。'];
let xlsxP;
const loadXLSX = () => (xlsxP ||= new Promise((res, rej) => {
  if (window.XLSX) return res(window.XLSX);
  const s = Object.assign(document.createElement('script'), { src: 'js/vendor/xlsx.full.min.js' });
  s.onload = () => res(window.XLSX); s.onerror = () => { xlsxP = null; rej(new Error('xlsx')); };
  document.head.append(s);
}));

function validate(row) {
  const errs = [], v = k => String(row[k] ?? '').trim();
  const gName = v('grape').toLowerCase();
  const grape = Object.keys(GRAPES).find(k => k === gName || GRAPES[k].name.toLowerCase() === gName);
  const colour = { 'rosé': 'rose' }[v('colour').toLowerCase()] || v('colour').toLowerCase();
  const num = k => Number(String(row[k] ?? '').replace(',', '.'));
  if (!v('name')) errs.push(t('v_name'));
  if (!grape) errs.push(t('v_grape'));
  if (!(num('vintage') >= 1990 && num('vintage') <= 2026)) errs.push(t('v_vintage'));
  if (!COLOURS.includes(colour)) errs.push(t('v_colour'));
  if (!(num('alcohol') >= 5 && num('alcohol') <= 20)) errs.push(t('v_alcohol'));
  if (!(num('price_glass_eur') > 0)) errs.push(t('v_glass'));
  if (!(num('price_bottle_eur') > num('price_glass_eur'))) errs.push(t('v_bottle'));
  return { errs, wine: { name: v('name'), grape, vintage: num('vintage'), colour, abv: num('alcohol'), glass: Math.round(num('price_glass_eur') * 100), bottle: Math.round(num('price_bottle_eur') * 100), notes: { en: v('notes_en'), zh: v('notes_zh') } } };
}

function excel(box, wineryId) {
  box.querySelectorAll('[data-tpl]').forEach(b => b.addEventListener('click', async () => {
    if (b.dataset.tpl === 'csv') return S.download('wine-list-template.csv', '﻿' + S.exportCSV([COLS, EXAMPLE]), 'text/csv');
    const X = await loadXLSX();
    const wb = X.utils.book_new();
    X.utils.book_append_sheet(wb, X.utils.aoa_to_sheet([COLS, EXAMPLE]), 'Wines');
    X.writeFile(wb, 'wine-list-template.xlsx');
  }));
  box.querySelector('[data-file]').addEventListener('change', async e => {
    const file = e.target.files[0]; e.target.value = '';
    if (!file) return;
    const out = box.querySelector('[data-preview]');
    out.textContent = t('reading_file');
    try {
      const X = await loadXLSX();
      const wb = X.read(await file.arrayBuffer());
      const rows = X.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: '' });
      if (!rows.length) { out.textContent = t('file_empty'); return; }
      const checked = rows.map(validate), good = checked.filter(r => !r.errs.length);
      out.innerHTML = `<div class="table-wrap"><table class="table"><thead><tr><th scope="col">#</th><th scope="col">${t('wine_name')}</th><th scope="col">${t('grape')}</th><th scope="col">${t('vintage')}</th><th scope="col">${t('glass')} / ${t('bottle')} €</th><th scope="col">${t('check')}</th></tr></thead><tbody>
        ${checked.map((r, i) => `<tr class="${r.errs.length ? 'row-bad' : ''}"><td>${i + 2}</td><td>${esc(r.wine.name)}</td><td>${esc(rows[i].grape)}</td><td>${esc(rows[i].vintage)}</td><td>${esc(rows[i].price_glass_eur)} / ${esc(rows[i].price_bottle_eur)}</td><td>${r.errs.length ? `<span class="error">${r.errs.join('; ')}</span>` : `<span class="tag ok">${t('ok')}</span>`}</td></tr>`).join('')}
        </tbody></table></div>
        <p>${t('import_summary', { ok: good.length, bad: checked.length - good.length })}</p>
        <button class="btn" data-import ${good.length ? '' : 'disabled'}>${t('import_n', { n: good.length })}</button>`;
      out.querySelector('[data-import]').onclick = () => {
        good.forEach(r => S.addWine({ ...r.wine, wineryId }));
        toast(t('imported', { n: good.length }));
        route();
      };
    } catch { out.textContent = t('file_error'); }
  });
}

// ---------- pickup scanner ----------
export function scan({ id }) {
  const wy = S.winery(id); if (!wy) return missing();
  const city = wcity(), no = wy.booth[city];
  return pickupScanner({
    city, bth: no, byLabel: `${t('booth')} ${no}`, title: () => t('order_for_booth', { n: no }),
    intro: `<section class="wrap page staff">${head(wy, 'scan')}<p class="lead">${t('wscan_text', { n: no })}</p>`,
  });
}

// ---------- live sales + payouts ----------
function chart(lines, city) {
  const hours = Array.from({ length: 11 }, (_, i) => 11 + i);
  const vals = hours.map(h => lines.filter(l => l.hour === h).reduce((s, l) => s + l.cents, 0));
  const max = Math.max(1, ...vals), W = 560, H = 200, bw = W / hours.length;
  return `<figure class="chart"><svg viewBox="0 0 ${W} ${H + 24}" role="img" aria-label="${t('per_hour')}">
    ${vals.map((v, i) => { const h = Math.round((v / max) * H); return `<rect x="${i * bw + 6}" y="${H - h}" width="${bw - 12}" height="${h}" rx="3"><title>${hours[i]}:00 · ${money(v, city)}</title></rect><text x="${i * bw + bw / 2}" y="${H + 18}" text-anchor="middle">${hours[i]}</text>`; }).join('')}
  </svg><figcaption class="small">${t('per_hour')}</figcaption></figure>`;
}

export function sales({ id }, q) {
  const wy = S.winery(id); if (!wy) return missing();
  const city = wcity(), days = CITIES[city].days, fd = S.festivalDay(city);
  const tab = q.get('tab') === 'payouts' ? 'payouts' : 'live';
  const dayIdx = q.has('day') ? +q.get('day') : fd >= 0 ? fd : 0;
  const all = S.saleLines(city).filter(l => l.wineryId === id);
  const lines = all.filter(l => l.day === days[dayIdx]);
  const gross = lines.reduce((s, l) => s + l.cents, 0);
  const orders = new Set(lines.map(l => l.orderId || l.id)).size;
  const count = m => lines.filter(l => l.mode === m).reduce((s, l) => s + l.qty, 0);
  const byWine = {};
  lines.forEach(l => { byWine[l.wineId] = (byWine[l.wineId] || 0) + l.cents; });
  const top = Object.entries(byWine).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const base = `#/winery/${id}/sales`;
  const live = `
    <nav class="seg-links" aria-label="${t('gate_day')}">${days.map((d, i) => `<a href="${base}?day=${i}" ${i === dayIdx ? 'aria-current="true"' : ''}>${t('day_n', { n: i + 1 })} · ${fmtDate(d)}</a>`).join('')}</nav>
    <div class="stats">
      <div class="stat"><span>${t('revenue')}</span><strong>${money(gross, city)}</strong></div>
      <div class="stat"><span>${t('orders')}</span><strong>${orders}</strong></div>
      <div class="stat"><span>${t('glasses_sold')}</span><strong>${count('glass')}</strong></div>
      <div class="stat"><span>${t('bottles_sold')}</span><strong>${count('bottle')}</strong></div>
    </div>
    <div class="cols">${chart(lines, city)}
      <div><h2>${t('top_wines')}</h2><ol class="top-list">${top.map(([w, c]) => `<li><span>${esc(S.wine(w)?.name)}</span><strong>${money(c, city)}</strong></li>`).join('')}</ol></div></div>
    <p class="small">${t('live_note')}</p>`;
  const pays = S.payouts(city, id);
  const payout = `
    <p>${t('payout_text')}</p>
    <div class="table-wrap"><table class="table"><thead><tr><th scope="col">${t('payout_time')}</th><th scope="col" class="num">${t('gross')}</th><th scope="col" class="num">${t('fee', { p: FEE * 100 })}</th><th scope="col" class="num">${t('net')}</th><th scope="col">${t('status')}</th></tr></thead>
    <tbody>${pays.map(p => `<tr><td>${fmtDate(p.day)}, 23:00</td><td class="num">${money(p.gross, city)}</td><td class="num">− ${money(p.fee, city)}</td><td class="num"><strong>${money(p.net, city)}</strong></td><td><span class="tag ${p.status === 'paid' ? 'ok' : 'warn'}">${t('st_' + p.status)}</span></td></tr>`).join('')}</tbody></table></div>
    <p>${t('bank')}: <strong>IBAN •••• 1234 (${t('demo')})</strong></p><p class="small">${t('payout_auto')}</p>`;
  return {
    live: true,
    html: `<section class="wrap page">${head(wy, 'sales')}
      <nav class="seg-links" aria-label="${t('nav_sales')}"><a href="${base}" ${tab === 'live' ? 'aria-current="true"' : ''}>${t('live_sales')}</a><a href="${base}?tab=payouts" ${tab === 'payouts' ? 'aria-current="true"' : ''}>${t('payouts')}</a></nav>
      ${tab === 'live' ? live : payout}${curNote(city)}${sample()}</section>`,
  };
}
