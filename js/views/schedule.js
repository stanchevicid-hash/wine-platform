// Programme with reminders (PB-22) and masterclass booking (PB-23).
import * as S from '../store.js';
import { CITIES, SCHEDULE, SEATS } from '../data/seed.js';
import { t, tx, cityName, fmtDate } from '../i18n.js';
import { esc, toast } from '../ui.js';
import { notify } from '../app.js';

const seatsTaken = it => it.taken + (S.bookings()[it.id] === 'booked' ? 1 : 0);

export function schedule({ city }, q) {
  if (!CITIES[city]) return `<section class="wrap page"><h1>${t('notfound')}</h1></section>`;
  const fd = S.festivalDay(city);
  const dayIdx = q.has('day') ? +q.get('day') : fd >= 0 ? fd : 0;
  const day = CITIES[city].days[dayIdx];
  const items = SCHEDULE.filter(x => x.city === city && x.day === day);
  const rem = S.get('reminders', {}), books = S.bookings();
  const now = new Date(), hm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  return {
    live: true,
    html: `<section class="wrap page">
      <p class="label">${cityName(city)}</p><h1>${t('schedule')}</h1>
      <nav class="seg-links" aria-label="${t('gate_day')}">${CITIES[city].days.map((d, i) => `<a href="#/schedule/${city}?day=${i}" ${i === dayIdx ? 'aria-current="true"' : ''}>${t('day_n', { n: i + 1 })} · ${fmtDate(d)}</a>`).join('')}</nav>
      <div class="row wrap-row"><button class="btn btn-ghost btn-sm" data-perm>${t('allow_notifications')}</button><button class="btn btn-ghost btn-sm" data-test>${t('test_reminder')}</button></div>
      <ol class="programme">${items.map(it => {
        const isNow = fd === dayIdx && hm >= it.t && hm < it.end;
        const mc = it.kind === 'masterclass', taken = mc ? seatsTaken(it) : 0, st = books[it.id];
        return `<li class="prog${isNow ? ' now' : ''}">
          <time>${it.t}–${it.end}</time>
          <div><h3>${esc(tx(it))}</h3><p class="small">${t('kind_' + it.kind)}${it.host ? ` · ${it.host}` : ''}${isNow ? ` <span class="tag gold">${t('now')}</span>` : ''}</p>
          ${mc && S.has(4) ? `<p class="small">${t('seats', { n: taken, max: SEATS })}${taken >= SEATS && st !== 'booked' ? ` · ${t('full')}` : ''}</p>` : ''}</div>
          <div class="prog-actions">
            <button class="btn btn-sm btn-ghost" data-rem="${it.id}" aria-pressed="${!!rem[it.id]}">${rem[it.id] ? t('reminder_set') : t('remind_me')}</button>
            ${mc && S.has(4) ? (st === 'booked' ? `<span class="tag ok">${t('booked')}</span><button class="btn btn-sm btn-ghost" data-cancel="${it.id}">${t('cancel_booking')}</button>`
              : st === 'wait' ? `<span class="tag warn">${t('waitlisted')}</span><button class="btn btn-sm btn-ghost" data-cancel="${it.id}">${t('leave_waitlist')}</button>`
              : `<button class="btn btn-sm" data-book="${it.id}">${taken >= SEATS ? t('join_waitlist') : t('book_seat')}</button>`) : ''}
          </div></li>`;
      }).join('')}</ol>
      <p class="small">${t('reminder_note')}</p></section>`,
    mount(el) {
      el.querySelector('[data-perm]').addEventListener('click', async () => {
        if (!('Notification' in window)) return toast(t('no_notifications'));
        const p = await Notification.requestPermission();
        toast(p === 'granted' ? t('notifications_on') : t('notifications_off'));
      });
      el.querySelector('[data-test]').addEventListener('click', () => { const it = items[1] || items[0]; notify(t('notify_reminder_title'), `${it.t} ${tx(it)}`); });
      el.querySelectorAll('[data-rem]').forEach(b => b.addEventListener('click', () => {
        S.update('reminders', {}, r => { if (r[b.dataset.rem]) delete r[b.dataset.rem]; else r[b.dataset.rem] = true; });
        S.update('remindersFired', [], l => { const i = l.indexOf(b.dataset.rem); if (i >= 0) l.splice(i, 1); });
        toast(S.get('reminders', {})[b.dataset.rem] ? t('reminder_saved') : t('reminder_removed'));
      }));
      el.querySelectorAll('[data-book]').forEach(b => b.addEventListener('click', () => {
        const it = SCHEDULE.find(x => x.id === b.dataset.book), full = seatsTaken(it) >= SEATS;
        S.update('bookings', {}, x => { x[it.id] = full ? 'wait' : 'booked'; });
        const acc = S.get('account', null);
        S.mail(full ? 'mc_wait' : 'mc_booked', acc?.email || 'guest@example.com', { title: it, city, day: it.day, time: it.t });
        toast(full ? t('waitlisted') : t('booked'));
      }));
      el.querySelectorAll('[data-cancel]').forEach(b => b.addEventListener('click', () => { S.update('bookings', {}, x => { delete x[b.dataset.cancel]; }); toast(t('booking_cancelled')); }));
    },
  };
}
