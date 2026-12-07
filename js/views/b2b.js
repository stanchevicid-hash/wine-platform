// B2B registration (PB-05) and the free trade ticket after approval (PB-34).
import * as S from '../store.js';
import { t, cityName, fmtDateTime } from '../i18n.js';
import { esc, toast } from '../ui.js';
import { encodeQR, ticketCode } from '../qr.js';

export const ROLES = ['importer', 'distributor', 'horeca', 'retail', 'press'];

export async function approve(id) {
  const req = S.b2bList().find(x => x.id === id);
  if (!req || req.status === 'approved') return;
  let code = '';
  if (req.own) { // the visitor registered on this device: issue the trade ticket here
    const tid = S.uid(5);
    const payload = { id: tid, c: req.city, d: 'pass', t: 'pass', n: req.name.slice(0, 24), b2b: 1 };
    code = await ticketCode({ id: tid, c: req.city, d: 'pass', b2b: true });
    const qr = await encodeQR('T', payload);
    S.update('tickets', [], l => l.push({ id: tid, orderId: req.id, city: req.city, type: 'pass', d: 'pass', b2b: true, name: req.name, email: req.email, paidEur: 0, at: new Date().toISOString(), qr, code }));
  }
  S.update('b2b', [], l => { const r = l.find(x => x.id === id); r.status = 'approved'; r.decidedAt = new Date().toISOString(); });
  S.mail('b2b_approved', req.email, { name: req.name, company: req.company, city: req.city, code });
}
export function reject(id) {
  const req = S.b2bList().find(x => x.id === id);
  S.update('b2b', [], l => { l.find(x => x.id === id).status = 'rejected'; });
  S.mail('b2b_rejected', req.email, { name: req.name, company: req.company, city: req.city });
}

const statusTag = s => `<span class="tag ${s === 'approved' ? 'ok' : s === 'rejected' ? 'bad' : 'warn'}">${t('st_' + s)}</span>`;

export function b2b() {
  const own = S.b2bList().filter(x => x.own);
  const tickets = S.tickets().filter(x => x.b2b);
  return {
    live: true,
    html: `<section class="wrap page">
      <p class="label">${t('trade_label')}</p><h1>${t('b2b_title')}</h1>
      <p class="lead">${t('b2b_intro')}</p>
      ${own.map(r => `<article class="card status-card"><div class="row between"><h2>${esc(r.company)}</h2>${statusTag(r.status)}</div>
        <p>${esc(r.name)} · ${t('b2b_role_' + r.role)} · ${cityName(r.city)}</p><p class="small">${t('submitted')} ${fmtDateTime(r.at)}</p>
        ${r.status === 'pending' ? `<p>${t('b2b_pending_text')}</p>` : ''}
        ${r.status === 'approved' && S.has(2) ? `<p>${t('b2b_approved_text')}</p>${tickets.filter(x => x.orderId === r.id).map(x => `<a class="btn" href="#/ticket/${x.id}">${t('trade_ticket')}</a>`).join('')}` : ''}
      </article>`).join('')}
      <form class="card stack narrow-form" data-b2b novalidate>
        <h2>${own.length ? t('b2b_another') : t('b2b_form')}</h2>
        <label>${t('company')}<input name="company" autocomplete="organization" required></label>
        <label>${t('contact_name')}<input name="name" autocomplete="name" required></label>
        <label>${t('b2b_role')}<select name="role">${ROLES.map(r => `<option value="${r}">${t('b2b_role_' + r)}</option>`).join('')}</select></label>
        <label>${t('country')}<input name="country" autocomplete="country-name" required></label>
        <label>${t('email')}<input name="email" type="email" autocomplete="email" required></label>
        <fieldset class="seg"><legend>${t('city_attend')}</legend>
          <label><input type="radio" name="city" value="sha" checked> ${cityName('sha')}</label><label><input type="radio" name="city" value="nyc"> ${cityName('nyc')}</label></fieldset>
        <p class="error" role="alert" data-err></p>
        <button class="btn">${t('b2b_submit')}</button>
      </form></section>`,
    mount(el) {
      const f = el.querySelector('[data-b2b]');
      f.addEventListener('submit', e => {
        e.preventDefault();
        const err = f.querySelector('[data-err]');
        const missing = ['company', 'name', 'country'].some(k => !f[k].value.trim());
        err.textContent = missing ? t('err_fields') : !f.email.value || !f.email.checkValidity() ? t('err_email') : '';
        if (err.textContent) return;
        const req = { id: 'B-' + S.uid(5), own: true, status: 'pending', at: new Date().toISOString(), company: f.company.value.trim(), name: f.name.value.trim(), role: f.role.value, country: f.country.value.trim(), email: f.email.value.trim(), city: f.city.value };
        S.b2bList();
        S.update('b2b', [], l => l.push(req));
        S.mail('b2b_received', req.email, { name: req.name, company: req.company, city: req.city });
        toast(t('b2b_sent'));
      });
    },
  };
}
