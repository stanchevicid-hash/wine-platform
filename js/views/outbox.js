// Demo mailbox: every "sent" e-mail lands here instead of the internet.
import * as S from '../store.js';
import { CITIES } from '../data/seed.js';
import { t, tx, money, cityName, fmtDateTime, dayLabel } from '../i18n.js';
import { esc, empty } from '../ui.js';

function render(m) {
  const v = m.vars, city = v.city ? cityName(v.city) : '';
  switch (m.tpl) {
    case 'ticket': return {
      subject: t('m_ticket_s', { city }),
      body: [t('m_hello', { name: esc(v.names[0]) }), t('m_ticket_b', { n: v.n, order: v.orderId, total: money(v.total, v.city) }), `<ul>${v.codes.map((c, i) => `<li>${esc(v.names[i])}: <code>${c}</code></li>`).join('')}</ul>`, t('m_ticket_b2', { n: CITIES[v.city].minAge, when: dayLabel(v.city, v.type === 'pass' ? 'pass' : CITIES[v.city].days[v.type === 'd1' ? 0 : 1]) })],
    };
    case 'b2b_received': return { subject: t('m_b2b_recv_s'), body: [t('m_hello', { name: esc(v.name) }), t('m_b2b_recv_b', { company: esc(v.company), city })] };
    case 'b2b_approved': return { subject: t('m_b2b_ok_s'), body: [t('m_hello', { name: esc(v.name) }), t('m_b2b_ok_b', { company: esc(v.company), city }), v.code ? `<code>${v.code}</code>` : ''] };
    case 'b2b_rejected': return { subject: t('m_b2b_no_s'), body: [t('m_hello', { name: esc(v.name) }), t('m_b2b_no_b', { company: esc(v.company), city })] };
    case 'receipt': return { subject: t('m_receipt_s', { order: v.orderId }), body: [t('m_receipt_b', { total: money(v.total, v.city), method: t('pay_' + v.method), city }), `<a href="#/receipt/${v.orderId}">${t('receipt')}</a>`] };
    case 'update': return { subject: t('m_update_s', { city }), body: [esc(tx(v.msg))] };
    case 'mc_booked': return { subject: t('m_mc_s'), body: [t('m_mc_b', { title: esc(tx(v.title)), city, time: `${dayLabel(v.city, v.day)} ${v.time}` })] };
    case 'mc_wait': return { subject: t('m_mcw_s'), body: [t('m_mcw_b', { title: esc(tx(v.title)), city })] };
    default: return { subject: m.tpl, body: [] };
  }
}

export function outbox() {
  const box = S.get('outbox', []);
  return {
    live: true,
    html: `<section class="wrap page"><p class="label">${t('outbox_label')}</p><h1>${t('nav_outbox')}</h1>
      <p class="lead">${t('outbox_text')}</p>
      ${box.length ? `<ul class="mail-list">${box.map(m => { const r = render(m); return `<li><details class="mail"><summary><span><strong>${r.subject}</strong><br><span class="small">${t('to')} ${esc(m.to)}</span></span><span class="small">${fmtDateTime(m.at)}</span></summary>
        <div class="mail-body"><p class="small">${t('from_line')}</p>${r.body.filter(Boolean).map(p => (p.startsWith('<') ? p : `<p>${p}</p>`)).join('')}</div></details></li>`; }).join('')}</ul>`
        : empty(t('outbox_empty'), t('outbox_empty_text'), `<a class="btn" href="#/">${t('nav_home')}</a>`)}
    </section>`,
  };
}
