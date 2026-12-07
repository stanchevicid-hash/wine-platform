// Booths, wines, cart, wine checkout, pickup QRs, receipts
// (PB-06, PB-07, PB-09, PB-10, PB-13, PB-14, PB-16, PB-17, PB-20, PB-27, PB-37).
import * as S from '../store.js';
import { CITIES } from '../data/seed.js';
import { t, tx, money, curOf, conv, fmtCur, fmtDate, fmtDateTime, cityName, regionName, grapeName, colourName, curNote } from '../i18n.js';
import { esc, label, sample, empty, qrBlock, stepper, wireSteppers, toast, confirmBox, heartIcon, starIcon, flash, flashBox } from '../ui.js';
import { encodeQR, pickupCode, decode } from '../qr.js';
import { pay, payMethods } from '../pay.js';
import { mountScanner } from '../scanner.js';

const colourTag = w => `<span class="tag c-${w.colour}">${colourName(w.colour)}</span>`;

async function add(wineId, mode, city) {
  const cc = S.cartCity();
  if (cc && cc !== city && !(await confirmBox(t('cart_switch', { old: cityName(cc), city: cityName(city) }), t('cart_new')))) return;
  S.addToCart(wineId, mode, 1, city);
  toast(t('added', { mode: t(mode) }));
}

function wineCard(w, city) {
  const so = S.has(3) && w.soldOut;
  return `<li class="wine-card${so ? ' sold' : ''}">
    <a class="wine-link" href="#/wine/${w.id}"><h3>${esc(w.name)}</h3>
    <p class="small">${grapeName(w.grape)} · ${w.vintage} ${colourTag(w)}${so ? ` <span class="tag bad">${t('sold_out')}</span>` : ''}</p></a>
    <div class="row between wrap-row">
      <span>${t('glass')} <strong>${money(w.glass, city)}</strong> · ${t('bottle')} <strong>${money(w.bottle, city)}</strong></span>
      <span class="row">${so ? `<span class="small">${t('sold_out_note')}</span>` : `<button class="btn btn-sm" data-add="${w.id}" data-mode="glass">+ ${t('glass')}</button><button class="btn btn-sm btn-ghost" data-add="${w.id}" data-mode="bottle">+ ${t('bottle')}</button>`}</span>
    </div></li>`;
}
function wireAdd(el, city) {
  el.querySelectorAll('[data-add]').forEach(b => b.addEventListener('click', () => add(b.dataset.add, b.dataset.mode, city)));
}

export function booth({ id }) {
  const b = S.parseBoothId(id);
  if (!b) return `<section class="wrap narrow page">${empty(t('booth_missing'), t('booth_missing_text'), `<a class="btn" href="#/">${t('nav_home')}</a>`)}</section>`;
  if (S.settings().city !== b.city) setTimeout(() => S.setSetting('city', b.city));
  const wy = S.boothWinery(b.city, b.no), list = S.wineryWines(wy.id);
  return {
    live: true,
    html: `<section class="booth-head dark"><div class="wrap">
      <p class="label">${cityName(b.city)} · ${t('booth')}</p>
      <div class="row"><span class="booth-big">${b.no}</span><div><h1>${wy.name}</h1><p>${regionName(wy.region)}</p></div></div>
      <p class="lead">${tx(wy.story)}</p></div></section>
    <section class="wrap page">
      <h2>${t('wines_here', { n: list.length })}</h2>
      <ul class="wine-list">${list.map(w => wineCard(w, b.city)).join('')}</ul>
      <div class="row"><a class="btn" href="#/cart">${t('go_cart')}</a><a class="btn btn-ghost" href="#/map/${b.city}">${t('map')}</a></div>
      ${curNote(b.city)}${sample()}
    </section>`,
    mount: el => wireAdd(el, b.city),
  };
}

export function wineView({ id }) {
  const w = S.wine(id);
  if (!w || w.hidden) return `<section class="wrap narrow page">${empty(t('wine_missing'), t('wine_missing_text'), `<a class="btn" href="#/">${t('nav_home')}</a>`)}</section>`;
  const city = S.settings().city, wy = S.winery(w.wineryId), no = wy.booth[city];
  const so = S.has(3) && w.soldOut;
  const tas = S.get('tastings', {})[id] || {};
  const fav = S.get('favs', []).includes(id);
  const html = `<section class="wrap page">
    <a class="link back" href="#/booth/${S.boothId(city, no)}">${t('booth')} ${no} · ${wy.name}</a>
    <div class="cols">
      <div>
        <p class="label">${grapeName(w.grape)}</p>
        <h1>${esc(w.name)}</h1>
        <p class="lead">${wy.name} · ${regionName(wy.region)}</p>
        <p>${colourTag(w)} ${so ? `<span class="tag bad">${t('sold_out')}</span>` : ''}</p>
        <dl class="facts">
          <div><dt>${t('grape')}</dt><dd>${grapeName(w.grape)}</dd></div>
          <div><dt>${t('vintage')}</dt><dd>${w.vintage}</dd></div>
          <div><dt>${t('region')}</dt><dd>${regionName(wy.region)}</dd></div>
          <div><dt>${t('alcohol')}</dt><dd>${w.abv.toFixed(1)} %</dd></div>
          <div><dt>${t('glass')}</dt><dd>${money(w.glass, city)}</dd></div>
          <div><dt>${t('bottle')}</dt><dd>${money(w.bottle, city)}</dd></div>
        </dl>
        <h2>${t('taste_notes')}</h2><p>${esc(tx(w.notes)) || '—'}</p>
        <h2>${t('winery_story')}</h2><p>${tx(wy.story)}</p>
      </div>
      <div class="stack">
        <div class="card">${so ? `<p class="lead">${t('sold_out_note')}</p>` : `
          <fieldset class="seg"><legend>${t('choose_size')}</legend>
            <label><input type="radio" name="mode" value="glass" checked> ${t('glass')} · ${money(w.glass, city)}</label>
            <label><input type="radio" name="mode" value="bottle"> ${t('bottle')} · ${money(w.bottle, city)}</label></fieldset>
          <button class="btn btn-block" data-addone>${t('add_to_cart')}</button>`}
          ${S.has(4) ? `<button class="btn btn-ghost btn-block" data-fav aria-pressed="${fav}">${starIcon(fav)} ${fav ? t('fav_on') : t('fav_add')}</button>` : ''}
        </div>
        ${S.has(3) ? `<form class="card stack" data-taste>
          <h2>${t('my_tasting')}</h2>
          <label class="check"><input type="checkbox" name="tasted" ${tas.tasted ? 'checked' : ''}> ${t('tasted')}</label>
          <label>${t('tasting_note')}<input name="note" maxlength="120" value="${esc(tas.note || '')}" placeholder="${t('tasting_ph')}"></label>
          <div class="row between"><button type="button" class="btn-like" data-like aria-pressed="${!!tas.liked}">${heartIcon(tas.liked)} ${t('like')}</button><button class="btn btn-sm">${t('save')}</button></div>
        </form>` : ''}
      </div>
    </div>${curNote(city)}${sample()}</section>`;
  return {
    html,
    mount(el) {
      el.querySelector('[data-addone]')?.addEventListener('click', () => add(id, el.querySelector('[name=mode]:checked').value, city));
      el.querySelector('[data-fav]')?.addEventListener('click', () => S.update('favs', [], l => { const i = l.indexOf(id); if (i >= 0) l.splice(i, 1); else l.push(id); }) && route());
      const f = el.querySelector('[data-taste]');
      if (f) {
        const save = patch => S.update('tastings', {}, all => { all[id] = { ...all[id], ...patch }; });
        f.addEventListener('submit', e => { e.preventDefault(); save({ tasted: f.tasted.checked, note: f.note.value.trim() }); toast(t('saved')); });
        f.tasted.addEventListener('change', () => save({ tasted: f.tasted.checked }));
        f.querySelector('[data-like]').addEventListener('click', e => {
          const on = !(S.get('tastings', {})[id]?.liked);
          save({ liked: on });
          e.currentTarget.setAttribute('aria-pressed', on);
          e.currentTarget.innerHTML = `${heartIcon(on)} ${t('like')}`;
        });
      }
    },
  };
}
const route = () => dispatchEvent(new HashChangeEvent('hashchange'));

function cartGroups(city, editable) {
  return S.cartByBooth(city).map(g => `<section class="booth-group">
    <h3><span class="booth-no">${g.booth}</span> ${t('booth')} ${g.booth} · ${g.winery.name}</h3>
    <ul class="lines">${g.lines.map(l => {
      const so = S.has(3) && l.wine.soldOut;
      return `<li class="line${so ? ' sold' : ''}">
        <div><strong>${esc(l.wine.name)}</strong> <span class="small">${l.wine.vintage}</span>${so ? ` <span class="tag bad">${t('sold_out_remove')}</span>` : ''}</div>
        ${editable ? `<div class="row wrap-row">
          <select data-mode="${l.i}" aria-label="${t('choose_size')}"><option value="glass" ${l.mode === 'glass' ? 'selected' : ''}>${t('glass')} · ${money(l.wine.glass, city)}</option><option value="bottle" ${l.mode === 'bottle' ? 'selected' : ''}>${t('bottle')} · ${money(l.wine.bottle, city)}</option></select>
          <div data-line="${l.i}">${stepper('q' + l.i, l.qty, 1, 20, t('quantity'))}</div>
          <button class="btn-icon" data-remove="${l.i}" aria-label="${t('remove')}">×</button></div>`
          : `<div class="small">${l.qty} × ${t(l.mode)}</div>`}
        <div class="line-total">${money(l.cents, city)}</div></li>`;
    }).join('')}</ul>
    <p class="row between sub"><span>${t('booth_subtotal', { n: g.booth })}</span><strong>${money(g.subtotal, city)}</strong></p></section>`).join('');
}
const cartTotal = city => S.cartByBooth(city).reduce((s, g) => s + g.subtotal, 0);

export function cartView() {
  const city = S.cartCity();
  if (!city) return `<section class="wrap narrow page"><h1>${t('cart')}</h1>${empty(t('cart_empty'), t('cart_empty_text'), `<a class="btn" href="#/scan">${t('nav_scan')}</a>`)}</section>`;
  const soldOut = S.has(3) && S.cartByBooth(city).some(g => g.lines.some(l => l.wine.soldOut));
  return {
    html: `<section class="wrap page">
      <p class="label">${cityName(city)}</p><h1>${t('cart')}</h1>
      <div class="checkout-grid"><div>${cartGroups(city, true)}</div>
      <aside class="summary"><h2>${t('total')}</h2><p class="price">${money(cartTotal(city), city)}</p>
        ${S.has(3) ? `<button class="btn btn-block" data-checkout ${soldOut ? 'disabled' : ''}>${t('to_checkout')}</button>${soldOut ? `<p class="error">${t('sold_out_block')}</p>` : ''}`
          : `<p class="notice">${t('wine_pay_later')}</p>`}
        ${curNote(city)}</aside></div></section>`,
    mount(el) {
      el.querySelectorAll('[data-mode]').forEach(s => s.addEventListener('change', () => S.setCartLine(+s.dataset.mode, { mode: s.value })));
      el.querySelectorAll('[data-line]').forEach(d => wireSteppers(d, inp => S.setCartLine(+d.dataset.line, { qty: +inp.value })));
      el.querySelectorAll('[data-remove]').forEach(b => b.addEventListener('click', () => S.removeCartLine(+b.dataset.remove)));
      el.querySelector('[data-checkout]')?.addEventListener('click', () => { S.set('checkout', { kind: 'wine', city }); location.hash = '#/checkout'; });
    },
    live: true,
  };
}

export function wineCheckout(co) {
  const city = co.city, groups = S.cartByBooth(city);
  if (!groups.length) return `<section class="wrap narrow page">${empty(t('cart_empty'), t('cart_empty_text'), `<a class="btn" href="#/scan">${t('nav_scan')}</a>`)}</section>`;
  const soldOut = groups.some(g => g.lines.some(l => l.wine.soldOut));
  const hasBottles = groups.some(g => g.lines.some(l => l.mode === 'bottle'));
  const total = cartTotal(city);
  return {
    live: true,
    html: `<section class="wrap page">
      <p class="label">${t('checkout_label')}</p><h1>${t('wine_checkout')}</h1>
      <div class="checkout-grid"><div class="stack">
        ${soldOut ? `<div class="notice bad-notice" role="alert">${t('sold_out_block')} <a href="#/cart">${t('cart')}</a></div>` : ''}
        ${cartGroups(city, false)}
        ${S.has(4) && hasBottles ? `<fieldset class="choices"><legend>${t('collect_q')}</legend>
          <label class="choice"><input type="radio" name="collect" value="booth" checked><span><strong>${t('collect_booth')}</strong><span class="small">${t('collect_booth_text')}</span></span></label>
          <label class="choice"><input type="radio" name="collect" value="exit"><span><strong>${t('collect_exit')}</strong><span class="small">${t('collect_exit_text')}</span></span></label></fieldset>` : ''}
        <div class="card"><h2>${t('pay_with')}</h2><div class="methods">${payMethods(city).map(m => `<button class="btn btn-method" data-method="${m}" ${soldOut ? 'disabled' : ''}>${t('pay_' + m)}</button>`).join('')}</div>
        <p class="small">${t('demo_payment_note')}</p></div>
      </div>
      <aside class="summary"><h2>${t('total')}</h2><p class="price">${money(total, city)}</p><p class="small">${t('vat_note')}</p>${curNote(city)}</aside></div></section>`,
    mount(el) {
      el.querySelectorAll('[data-method]').forEach(b => b.addEventListener('click', async () => {
        const collect = el.querySelector('[name=collect]:checked')?.value || 'booth';
        const res = await pay(b.dataset.method, money(total, city));
        if (!res) return;
        const o = await createOrder(city, res.method, collect);
        location.hash = `#/order/${o.id}`;
      }));
    },
  };
}

async function createOrder(city, method, collect) {
  const id = S.uid(6), cur = curOf(city), fd = S.festivalDay(city);
  const lines = S.cartByBooth(city).flatMap(g => g.lines.map(l => ({ wineId: l.wineId, wineryId: g.winery.id, booth: g.booth, mode: l.mode, qty: l.qty, cents: l.cents })));
  const groups = new Map();
  lines.forEach(l => {
    const bth = collect === 'exit' && l.mode === 'bottle' ? 'EXIT' : l.booth;
    if (!groups.has(bth)) groups.set(bth, []);
    groups.get(bth).push(l);
  });
  const pickups = [];
  for (const [bth, ls] of groups) {
    const chunks = [];
    for (let i = 0; i < ls.length; i += 10) chunks.push(ls.slice(i, i + 10)); // keeps each QR short and scannable
    for (const [pi, chunk] of chunks.entries()) {
      const part = chunks.length > 1 ? pi + 1 : undefined;
      const eur = chunk.reduce((s, l) => s + l.cents, 0);
      const data = { o: id, c: city, bth, items: chunk.map(l => [l.wineId, l.mode[0], l.qty]), tot: conv(eur, cur), cur, ...(part ? { p: part } : {}) };
      pickups.push({
        key: `${bth}${part ? '.' + part : ''}`, bth, part, items: data.items, eur,
        status: S.has(4) ? 'preparing' : 'ready', readyAt: Date.now() + S.settings().readyTimer * 1000,
        qr: await encodeQR('P', data), code: await pickupCode({ o: id, bth, part }),
      });
    }
  }
  const now = new Date();
  const o = {
    id, city, cur, method, collect, lines, pickups, at: now.toISOString(),
    day: CITIES[city].days[fd >= 0 ? fd : 0], hour: Math.min(21, Math.max(11, now.getHours())),
    totalEur: lines.reduce((s, l) => s + l.cents, 0), email: S.get('account', null)?.email || 'guest@example.com',
  };
  S.update('orders', [], l => l.push(o));
  S.set('cart', []);
  S.set('checkout', null);
  S.mail('receipt', o.email, { orderId: id, city, total: o.totalEur, method });
  flash.set(`#/order/${id}`, `<strong>${t('pay_success')}</strong> ${t('order_paid_text')}`);
  return o;
}

const statusText = (o, p) => {
  if (p.status === 'collected') return `<span class="tag ok">${t('collected_at', { time: p.collectedTime || '' })}</span>`;
  if (!S.has(4)) return `<span class="small">${t('show_to_booth')}</span>`;
  if (p.status === 'preparing') return `<span class="tag warn">${t('preparing')}</span>`;
  return `<span class="tag ok">${p.bth === 'EXIT' ? t('ready_exit') : t('ready_at', { n: p.bth })}</span>`;
};

export function orderView({ id }) {
  const o = S.order(id);
  if (!o) return `<section class="wrap narrow page">${empty(t('order_missing'), t('order_missing_text'), `<a class="btn" href="#/orders">${t('my_orders')}</a>`)}</section>`;
  return {
    live: true,
    html: `<section class="wrap page">
      ${flashBox()}
      <a class="link back" href="#/orders">${t('my_orders')}</a>
      <p class="label">${cityName(o.city)} · ${t('order')} ${o.id}</p>
      <h1>${t('pickup_title')}</h1>
      <p class="lead">${o.pickups.length > 1 ? t('pickup_many', { n: o.pickups.length }) : t('pickup_one')}</p>
      <div class="cards2">${o.pickups.map(p => {
        const wy = p.bth === 'EXIT' ? null : S.boothWinery(o.city, p.bth);
        return `<article class="stub vertical pickup">
          <div class="stub-main"><h2>${p.bth === 'EXIT' ? t('exit_desk') : `${t('booth')} ${p.bth} · ${wy.name}`}${p.part ? ` (${p.part})` : ''}</h2>
          <ul class="plain">${p.items.map(([w, m, q]) => `<li>${q} × ${esc(S.wine(w)?.name || w)} · ${t(m === 'g' ? 'glass' : 'bottle')}${p.bth === 'EXIT' ? ` <span class="small">(${t('booth')} ${S.winery(S.wine(w)?.wineryId)?.booth[o.city] ?? ''})</span>` : ''}</li>`).join('')}</ul>
          <p>${statusText(o, p)}</p></div>
          ${p.status === 'collected' ? '' : `<div class="stub-qr">${qrBlock(p.qr, p.code, t('pickup_qr_alt'))}<p class="small">${t('once_only')}</p></div>`}
        </article>`;
      }).join('')}</div>
      <div class="row"><a class="btn" href="#/receipt/${o.id}">${t('receipt')}</a><a class="btn btn-ghost" href="#/scan">${t('nav_scan')}</a></div>
    </section>`,
  };
}

export function ordersView() {
  const list = S.orders().slice().reverse();
  return {
    live: true,
    html: `<section class="wrap page"><p class="label">${t('wine_label')}</p><h1>${t('my_orders')}</h1>
    ${list.length ? `<ul class="order-list">${list.map(o => `<li><a href="#/order/${o.id}"><span><strong>${t('order')} ${o.id}</strong> · ${cityName(o.city)}<br><span class="small">${fmtDateTime(o.at)}</span></span>
      <span>${money(o.totalEur, o.city)}<br>${o.pickups.every(p => p.status === 'collected') ? `<span class="tag ok">${t('collected')}</span>` : `<span class="small">${t('open_pickup')}</span>`}</span></a></li>`).join('')}</ul>`
      : empty(t('no_orders'), t('no_orders_text'), `<a class="btn" href="#/scan">${t('nav_scan')}</a>`)}</section>`,
  };
}

export function receipt({ id }) {
  const o = S.order(id);
  if (!o) return `<section class="wrap narrow page">${empty(t('order_missing'), t('order_missing_text'), '')}</section>`;
  const rows = o.lines.map(l => `<tr><td>${esc(S.wine(l.wineId)?.name || l.wineId)}<br><span class="small">${t('booth')} ${l.booth} · ${S.winery(l.wineryId).name}</span></td><td>${l.qty} × ${t(l.mode)}</td><td class="num">${fmtCur(conv(l.cents, o.cur), o.cur)}</td></tr>`).join('');
  return { mount: el => el.querySelector('[data-print]').addEventListener('click', () => print()), html: `<section class="wrap narrow page receipt-page">
    <a class="link back no-print" href="#/order/${o.id}">${t('pickup_title')}</a>
    <article class="receipt">
      <header class="row between"><div><p class="label">${t('e_receipt')}</p><h1>Austrian Wine Experience</h1><p>${cityName(o.city)} · ${CITIES[o.city].venue}</p></div></header>
      <dl class="facts">
        <div><dt>${t('order')}</dt><dd>${o.id}</dd></div>
        <div><dt>${t('date_time')}</dt><dd>${fmtDateTime(o.at)}</dd></div>
        <div><dt>${t('method')}</dt><dd>${t('pay_' + o.method)} (${t('demo')})</dd></div>
        <div><dt>${t('currency')}</dt><dd>${o.cur}</dd></div>
      </dl>
      <table class="table"><thead><tr><th scope="col">${t('item')}</th><th scope="col">${t('quantity')}</th><th scope="col" class="num">${t('amount')}</th></tr></thead><tbody>${rows}</tbody>
      <tfoot><tr><th scope="row" colspan="2">${t('total')}</th><td class="num"><strong>${fmtCur(conv(o.totalEur, o.cur), o.cur)}</strong></td></tr></tfoot></table>
      <p class="small">${t('vat_note')} · ${t('rate_note_' + o.cur)}</p>
    </article>
    <div class="row no-print"><button class="btn" data-print>${t('download_pdf')}</button><a class="btn btn-ghost" href="#/outbox">${t('nav_outbox')}</a></div>
  </section>` };
}

export function scanBooth() {
  return {
    html: `<section class="wrap narrow page"><p class="label">${t('wine_label')}</p><h1>${t('scan_booth_title')}</h1>
      <p class="lead">${t('scan_booth_text')}</p><div data-scanner></div></section>`,
    mount(el) {
      const sc = mountScanner(el.querySelector('[data-scanner]'), {
        placeholder: 'sha-07',
        onCode: async text => {
          const short = /^(sha|nyc)-\d{1,2}$/i.exec(text.trim());
          const r = short ? { ok: true, type: 'URL', data: `#/booth/${text.trim().toLowerCase()}` } : await decode(text);
          if (r.ok && r.type === 'URL') { location.hash = r.data; return; }
          toast(t('not_booth_code'), 'bad');
          sc.resume();
        },
      });
      return () => sc.stop();
    },
  };
}
