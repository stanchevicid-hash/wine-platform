// Visitor account (PB-18) with favourites (PB-20), tastings (PB-10), masterclasses (PB-23).
import * as S from '../store.js';
import { SCHEDULE } from '../data/seed.js';
import { t, tx, cityName, fmtDate, grapeName } from '../i18n.js';
import { esc, empty, toast } from '../ui.js';

export function account() {
  const acc = S.get('account', null);
  if (!acc) {
    return {
      html: `<section class="wrap narrow page"><p class="label">${t('account_label')}</p><h1>${t('account')}</h1>
        <form class="card stack" data-signin><p>${t('signin_text')}</p>
        <label>${t('email')}<input name="email" type="email" autocomplete="email" required></label>
        <p class="error" role="alert" data-err></p><button class="btn">${t('signin')}</button></form></section>`,
      mount(el) {
        el.querySelector('[data-signin]').addEventListener('submit', e => {
          e.preventDefault();
          const f = e.target;
          if (!f.email.value || !f.email.checkValidity()) { f.querySelector('[data-err]').textContent = t('err_email'); return; }
          S.set('account', { email: f.email.value.trim(), since: new Date().toISOString() });
          toast(t('signed_in'));
          dispatchEvent(new HashChangeEvent('hashchange'));
        });
      },
    };
  }
  const tickets = S.tickets(), orders = S.orders();
  const favs = S.get('favs', []).map(id => S.wine(id)).filter(Boolean);
  const tastings = Object.entries(S.get('tastings', {})).filter(([, v]) => v.tasted || v.note || v.liked).map(([id, v]) => ({ w: S.wine(id), v })).filter(x => x.w);
  const books = Object.entries(S.bookings()).map(([id, st]) => ({ it: SCHEDULE.find(x => x.id === id), st })).filter(x => x.it);
  return {
    live: true,
    html: `<section class="wrap page"><p class="label">${t('account_label')}</p><h1>${t('account')}</h1>
      <div class="card row between wrap-row"><p><strong>${esc(acc.email)}</strong><br><span class="small">${t('device_only')}</span></p><button class="btn btn-ghost" data-out>${t('signout')}</button></div>
      <div class="acc-grid">
        <section class="card"><h2>${t('my_tickets')}</h2><p>${t('n_tickets', { n: tickets.length })}</p><a class="btn btn-sm" href="#/tickets">${t('open')}</a></section>
        ${S.has(3) ? `<section class="card"><h2>${t('my_orders')}</h2><p>${t('n_orders', { n: orders.length })}</p><a class="btn btn-sm" href="#/orders">${t('open')}</a></section>` : ''}
        ${S.has(4) ? `<section class="card"><h2>${t('favourites')}</h2>${favs.length ? `<ul class="plain">${favs.map(w => { const wy = S.winery(w.wineryId); return `<li><a href="#/wine/${w.id}">${esc(w.name)}</a><br><span class="small">${wy.name} · <a href="mailto:${wy.email}">${wy.email}</a> · ${wy.web}</span></li>`; }).join('')}</ul><p class="small">${t('fav_contacts')}</p>` : `<p class="small">${t('no_favs')}</p>`}</section>` : ''}
        ${S.has(3) ? `<section class="card"><h2>${t('my_tastings')}</h2>${tastings.length ? `<ul class="plain">${tastings.map(({ w, v }) => `<li><a href="#/wine/${w.id}">${esc(w.name)}</a> <span class="small">${grapeName(w.grape)}</span>${v.liked ? ` <span class="tag gold">${t('liked')}</span>` : ''}${v.tasted ? ` <span class="tag ok">${t('tasted')}</span>` : ''}${v.note ? `<br><span class="small">“${esc(v.note)}”</span>` : ''}</li>`).join('')}</ul>` : `<p class="small">${t('no_tastings')}</p>`}</section>` : ''}
        ${S.has(4) ? `<section class="card"><h2>${t('my_masterclasses')}</h2>${books.length ? `<ul class="plain">${books.map(({ it, st }) => `<li>${esc(tx(it))}<br><span class="small">${cityName(it.city)} · ${fmtDate(it.day)} ${it.t}</span> <span class="tag ${st === 'booked' ? 'ok' : 'warn'}">${t(st === 'booked' ? 'booked' : 'waitlisted')}</span></li>`).join('')}</ul>` : `<p class="small">${t('no_masterclasses')}</p>`}</section>` : ''}
        <section class="card muted-card"><h2>${t('coming_after')}</h2><ul class="plain"><li><strong>PB-19</strong> ${t('pb19')}</li><li><strong>PB-32</strong> ${t('pb32')}</li></ul><p class="small">${t('coming_note')}</p></section>
      </div></section>`,
    mount(el) { el.querySelector('[data-out]').addEventListener('click', () => S.set('account', null)); },
  };
}
