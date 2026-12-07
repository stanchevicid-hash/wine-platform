// Ticket purchase, checkout, e-tickets, wallet pass (PB-02, PB-04, PB-12, PB-33).
import * as S from '../store.js';
import { CITIES, GROUP_MIN } from '../data/seed.js';
import { t, money, fmtDate, cityName, curNote, dayLabel } from '../i18n.js';
import { esc, empty, qrBlock, stepper, wireSteppers, toast, flash, flashBox } from '../ui.js';
import { encodeQR, ticketCode, qrToCanvas } from '../qr.js';
import { pay, payMethods } from '../pay.js';
import { wineCheckout } from './wine.js';

const TYPES = ['d1', 'd2', 'pass'];
const typeDay = (c, type) => (type === 'pass' ? 'pass' : CITIES[c].days[type === 'd1' ? 0 : 1]);

function summary(c, type, qty) {
  const q = S.quote(c, type, qty);
  return `<dl class="sum">
    <div><dt>${t('unit_price')}${q.early ? ` <span class="tag gold">${t('early_bird')}</span>` : ''}</dt><dd>${qty} × ${money(q.unit, c)}</dd></div>
    ${q.early ? `<div class="save"><dt>${t('early_saving')}</dt><dd>− ${money(q.saving, c)}</dd></div>` : ''}
    <div><dt>${t('subtotal')}</dt><dd>${money(q.subtotal, c)}</dd></div>
    ${q.group ? `<div class="save"><dt>${t('group_discount')}</dt><dd>− ${money(q.discount, c)}</dd></div>` : ''}
    <div class="total"><dt>${t('total')}</dt><dd>${money(q.total, c)}</dd></div></dl>
    <p class="small">${q.early ? t('early_until', { date: fmtDate(CITIES[c].earlyUntil) }) : t('early_over')}</p>
    <p class="small">${q.group ? t('group_applied') : t('group_hint', { n: GROUP_MIN })}</p>`;
}

function buyView(c, onsite) {
  const city = CITIES[c];
  if (!city) return `<section class="wrap page"><h1>${t('notfound')}</h1></section>`;
  const fd = S.festivalDay(c);
  const def = onsite && fd >= 0 ? `d${fd + 1}` : 'd1';
  const html = `
  <section class="wrap page">
    ${onsite ? `<div class="notice gold-notice"><strong>${t('onsite_title', { city: cityName(c) })}</strong><br>${t('onsite_text')}</div>` : ''}
    <p class="label">${t('tickets_label')}</p>
    <h1>${t('buy_title', { city: cityName(c) })}</h1>
    <form class="checkout-grid" data-buy novalidate>
      <div class="stack">
        <fieldset class="choices"><legend>${t('choose_ticket')}</legend>
          ${TYPES.map(k => {
            const q = S.quote(c, k, 1);
            const avail = k === 'pass' ? null : S.availability(c)[k === 'd1' ? 0 : 1];
            return `<label class="choice"><input type="radio" name="type" value="${k}" ${k === def ? 'checked' : ''}>
              <span><strong>${k === 'pass' ? t('pass') : t('day_n', { n: k === 'd1' ? 1 : 2 })}</strong>
              <span class="small">${k === 'pass' ? `${fmtDate(city.days[0])} + ${fmtDate(city.days[1])}` : fmtDate(city.days[k === 'd1' ? 0 : 1])}${avail?.few ? ` · ${t('few_left')}` : ''}</span></span>
              <span class="price-sm">${money(q.unit, c)}</span></label>`;
          }).join('')}
        </fieldset>
        <div class="field"><span class="field-label" id="qty-l">${t('quantity')}</span>${stepper('qty', 1, 1, 20, t('quantity'))}</div>
        <label>${t('holder_name')}<input name="name" autocomplete="name" required></label>
        <label>${t('email')}<input name="email" type="email" autocomplete="email" required></label>
        <details class="names" hidden><summary>${t('names_on_tickets')}</summary><div class="stack" data-names></div></details>
        <label class="check"><input type="checkbox" name="age" required> ${t('age_confirm', { n: city.minAge })}</label>
        <p class="error" role="alert" data-err></p>
      </div>
      <aside class="summary" aria-live="polite"><h2>${t('your_order')}</h2><div data-sum></div>
        <button class="btn btn-block">${t('continue_pay')}</button>${curNote(c)}</aside>
    </form>
  </section>`;
  return {
    html,
    mount(el) {
      const f = el.querySelector('[data-buy]');
      const names = el.querySelector('[data-names]');
      const refresh = () => {
        const qty = +f.qty.value;
        el.querySelector('[data-sum]').innerHTML = summary(c, f.type.value, qty);
        const old = [...names.querySelectorAll('input')].map(i => i.value);
        names.innerHTML = Array.from({ length: qty - 1 }, (_, i) => `<label>${t('guest_n', { n: i + 2 })}<input name="guest${i}" value="${esc(old[i] || '')}" autocomplete="off"></label>`).join('');
        names.closest('details').hidden = qty < 2;
      };
      f.addEventListener('change', refresh);
      wireSteppers(f, refresh);
      refresh();
      f.addEventListener('submit', e => {
        e.preventDefault();
        const err = f.querySelector('[data-err]');
        err.textContent = !f.name.value.trim() ? t('err_name') : !f.email.checkValidity() || !f.email.value ? t('err_email') : !f.age.checked ? t('err_age', { n: city.minAge }) : '';
        if (err.textContent) return;
        const qty = +f.qty.value, name = f.name.value.trim();
        const list = [name, ...Array.from({ length: qty - 1 }, (_, i) => f[`guest${i}`]?.value.trim() || t('guest_of', { name, n: i + 2 }))];
        S.set('checkout', { kind: 'tickets', city: c, type: f.type.value, qty, names: list, email: f.email.value.trim(), onsite });
        location.hash = '#/checkout';
      });
    },
  };
}
export const buy = ({ city }) => buyView(city, false);
export const onsite = ({ city }) => buyView(city, true);

async function createTickets(co, method) {
  const city = CITIES[co.city], q = S.quote(co.city, co.type, co.qty);
  const orderId = S.uid(6), made = [];
  for (const name of co.names) {
    const id = S.uid(5), d = typeDay(co.city, co.type);
    const payload = { id, c: co.city, d, t: co.type, n: name.slice(0, 24) };
    made.push({
      id, orderId, city: co.city, type: co.type, d, name, email: co.email, onsite: co.onsite, method,
      paidEur: Math.round(q.total / co.qty), at: new Date().toISOString(),
      qr: await encodeQR('T', payload), code: await ticketCode({ id, c: co.city, d, dayNo: co.type === 'd2' ? '2' : '1' }),
    });
  }
  S.update('tickets', [], l => l.push(...made));
  S.mail('ticket', co.email, { orderId, city: co.city, n: made.length, total: q.total, type: co.type, names: co.names, codes: made.map(x => x.code) });
  flash.set(made.length === 1 ? `#/ticket/${made[0].id}` : '#/tickets',
    `<strong>${t('pay_success')}</strong> ${t('tickets_sent', { n: made.length, email: esc(co.email) })} <a href="#/outbox">${t('nav_outbox')}</a>${co.onsite ? `<br><strong>${t('show_at_gate')}</strong>` : ''}`);
  return made;
}

export function checkout() {
  const co = S.get('checkout', null);
  if (!co) return `<section class="wrap narrow page">${empty(t('checkout_empty'), t('checkout_empty_text'), `<a class="btn" href="#/">${t('nav_home')}</a>`)}</section>`;
  if (co.kind === 'wine') return wineCheckout(co);
  const c = co.city, q = S.quote(c, co.type, co.qty);
  const html = `<section class="wrap page">
    <p class="label">${t('checkout_label')}</p><h1>${t('checkout')}</h1>
    <div class="checkout-grid">
      <div class="stack">
        <div class="card"><h2>${cityName(c)} · ${co.type === 'pass' ? t('pass') : t('day_n', { n: co.type === 'd1' ? 1 : 2 })}</h2>
          <p>${dayLabel(c, typeDay(c, co.type))}</p>
          <ul class="plain">${co.names.map(n => `<li>${t('eticket_for', { name: esc(n) })}</li>`).join('')}</ul>
          <p class="small">${t('sent_to', { email: esc(co.email) })}</p>
          <a class="link" href="#/${co.onsite ? 'onsite' : 'buy'}/${c}">${t('change')}</a></div>
        <div class="card"><h2>${t('pay_with')}</h2><div class="methods">${payMethods(c).map(m => `<button class="btn btn-method" data-method="${m}">${t('pay_' + m)}</button>`).join('')}</div>
        <p class="small">${t('demo_payment_note')}</p></div>
      </div>
      <aside class="summary"><h2>${t('your_order')}</h2>${summary(c, co.type, co.qty)}${curNote(c)}</aside>
    </div></section>`;
  return {
    html,
    mount(el) {
      el.querySelectorAll('[data-method]').forEach(b => b.addEventListener('click', async () => {
        const res = await pay(b.dataset.method, money(q.total, c));
        if (!res) return;
        const made = await createTickets(co, res.method);
        S.set('checkout', null);
        location.hash = made.length === 1 ? `#/ticket/${made[0].id}` : '#/tickets';
      }));
    },
  };
}

function stub(tk) {
  const used = usedInfo(tk);
  return `<a class="stub ticket-stub" href="#/ticket/${tk.id}">
    <div class="stub-main"><p class="small">${cityName(tk.city)}${tk.b2b ? ` <span class="tag gold">B2B</span>` : ''}</p>
      <h3>${tk.b2b ? t('trade_ticket') : tk.type === 'pass' ? t('pass') : t('day_n', { n: tk.type === 'd1' ? 1 : 2 })}</h3>
      <p>${dayLabel(tk.city, tk.d)}</p><p class="small">${esc(tk.name)}</p></div>
    <div class="stub-side"><code class="code sm">${tk.code}</code>${used ? `<span class="tag ok">${t('admitted')}</span>` : `<span class="small">${t('open_qr')}</span>`}</div></a>`;
}
function usedInfo(tk) {
  const used = S.get('used', {});
  const k = Object.keys(used).find(k => k.startsWith(tk.id + ':'));
  return k ? used[k] : null;
}

export function tickets() {
  const list = S.tickets();
  return { live: true, html: `<section class="wrap page">
    ${flashBox()}
    <p class="label">${t('tickets_label')}</p><h1>${t('my_tickets')}</h1>
    ${list.length ? `<div class="cards2">${list.slice().reverse().map(stub).join('')}</div><p class="small">${t('tickets_device')}</p>`
      : empty(t('no_tickets'), t('no_tickets_text'), `<div class="row center"><a class="btn" href="#/buy/sha">${cityName('sha')}</a><a class="btn" href="#/buy/nyc">${cityName('nyc')}</a></div>`)}
  </section>` };
}

export function ticket({ id }) {
  const tk = S.tickets().find(x => x.id === id);
  if (!tk) return `<section class="wrap narrow page">${empty(t('ticket_missing'), t('ticket_missing_text'), `<a class="btn" href="#/tickets">${t('my_tickets')}</a>`)}</section>`;
  const used = usedInfo(tk);
  const html = `<section class="wrap narrow page">
    ${flashBox()}
    <a class="link back" href="#/tickets">${t('my_tickets')}</a>
    <article class="ticket-full stub vertical">
      <div class="stub-main">
        <p class="small">${t('eticket')} · ${cityName(tk.city)}${tk.b2b ? ` <span class="tag gold">B2B</span>` : ''}</p>
        <h1>${tk.b2b ? t('trade_ticket') : tk.type === 'pass' ? t('pass') : t('day_n', { n: tk.type === 'd1' ? 1 : 2 })}</h1>
        <p class="lead">${dayLabel(tk.city, tk.d)}</p>
        <p>${esc(tk.name)} · ${CITIES[tk.city].venue}</p>
        <p class="small">${t('id_note', { n: CITIES[tk.city].minAge })}</p>
      </div>
      <div class="stub-qr">${qrBlock(tk.qr, tk.code, t('ticket_qr_alt'))}
        ${used ? `<p class="tag ok">${t('admitted_at', { time: used.time })}${used.age ? ' · ' + t('age_verified') : ''}</p>` : `<p class="small">${t('show_at_gate')}</p>`}</div>
    </article>
    ${S.has(2) ? `<div class="row center"><button class="btn" data-wallet>${t('add_wallet')}</button><button class="btn btn-ghost" data-ics>${t('add_calendar')}</button></div>
    <p class="small center">${t('offline_ok')}</p><div data-pass></div>` : ''}
  </section>`;
  return {
    html, live: true,
    mount(el) {
      el.querySelector('[data-wallet]')?.addEventListener('click', () => walletPass(tk, el.querySelector('[data-pass]')));
      el.querySelector('[data-ics]')?.addEventListener('click', () => ics(tk));
    },
  };
}

// PB-33: wallet-style pass as a PNG (real Wallet passes need Apple/Google certificates)
function walletPass(tk, box) {
  const W = 600, H = 900, cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const x = cv.getContext('2d');
  const css = getComputedStyle(document.documentElement), v = n => css.getPropertyValue(n).trim();
  const sans = v('--font-sans'), serif = v('--font-serif');
  x.fillStyle = v('--wine-900'); x.beginPath(); x.roundRect(0, 0, W, H, 32); x.fill();
  x.fillStyle = v('--gold-500'); x.beginPath(); x.arc(W - 90, 90, 46, 0, Math.PI * 2); x.fill();
  x.fillStyle = v('--cream-50');
  x.font = `28px ${serif}`; x.fillText('Austrian Wine Experience', 40, 80);
  x.font = `18px ${sans}`; x.fillStyle = v('--gold-300'); x.fillText(t('wallet_demo'), 40, 112);
  x.fillStyle = v('--cream-50'); x.font = `bold 40px ${serif}`;
  x.fillText(`${cityName(tk.city)}`, 40, 190);
  x.font = `24px ${sans}`;
  x.fillText(tk.b2b ? t('trade_ticket') : tk.type === 'pass' ? t('pass') : t('day_n', { n: tk.type === 'd1' ? 1 : 2 }), 40, 232);
  x.fillText(dayLabel(tk.city, tk.d), 40, 268);
  x.fillText(tk.name, 40, 304);
  qrToCanvas(x, tk.qr, 150, 350, 300);
  x.fillStyle = v('--cream-50'); x.font = `22px ${sans}`; x.textAlign = 'center';
  x.fillText(tk.code, W / 2, 700);
  x.font = `18px ${sans}`; x.fillStyle = v('--gold-300');
  x.fillText(CITIES[tk.city].venue, W / 2, 740);
  const url = cv.toDataURL('image/png');
  box.innerHTML = `<figure class="pass-preview"><img src="${url}" alt="${t('wallet_alt')}" width="300" height="450"><figcaption><a class="btn" download="awe-pass-${tk.id}.png" href="${url}">${t('save_png')}</a></figcaption></figure>`;
  toast(t('wallet_ready'));
}
function ics(tk) {
  const days = tk.d === 'pass' ? CITIES[tk.city].days : [tk.d];
  const ymd = d => d.replace(/-/g, '');
  const next = d => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + 1); return x.toISOString().slice(0, 10); };
  const ev = days.map(d => `BEGIN:VEVENT\r\nUID:${tk.id}-${d}@awe-demo\r\nDTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z\r\nDTSTART;VALUE=DATE:${ymd(d)}\r\nDTEND;VALUE=DATE:${ymd(next(d))}\r\nSUMMARY:Austrian Wine Experience ${cityName(tk.city)}\r\nLOCATION:${CITIES[tk.city].venue}\r\nDESCRIPTION:${t('ics_desc', { code: tk.code })}\r\nEND:VEVENT`).join('\r\n');
  S.download(`awe-${tk.city}.ics`, `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//AWE demo//EN\r\n${ev}\r\nEND:VCALENDAR\r\n`, 'text/calendar');
}

export { createTickets };
