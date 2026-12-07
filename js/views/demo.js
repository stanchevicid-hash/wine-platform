// Demo control panel: sprint switcher, fake "today", timers, reset, presentation scenario.
import * as S from '../store.js';
import { t } from '../i18n.js';
import { toast, confirmBox } from '../ui.js';
import { createTickets } from './tickets.js';

const SPRINTS = [1, 2, 3, 4];
const DATES = [['', 'd_real'], ['2027-03-05', 'd_sales'], ['2027-04-01', 'd_early_over_sha'], ['2027-04-27', 'd_sha1'], ['2027-04-28', 'd_sha2'], ['2027-05-27', 'd_nyc1'], ['2027-05-29', 'd_after']];

// Presenter checklist (slide 52). English on purpose: it is the presenter's script.
const CHECK = [
  ['Phone: choose Shanghai, buy an early-bird 2-day pass, pay, open the e-ticket (price in ¥).', '#/city/sha'],
  ['Laptop: role Entrance staff, gate Shanghai, scan the phone’s QR, check ID, admit: green. Scan again: red "Already used".', '#/staff/entrance'],
  ['Phone: scan a booth poster (laptop shows Posters), add two wines from two booths, cart grouped by booth.', '#/admin/posters'],
  ['Phone: pay with WeChat Pay (demo), get the pickup QR.', '#/cart'],
  ['Laptop: role Winery (matching booth), scan the pickup QR, Hand over: Collected. Scan again: red "Already collected".', '#/winery'],
  ['Laptop: Winery live sales includes the order; Payouts shows the net amount.', '#/winery/wy1/sales'],
  ['Laptop: Organiser report, export CSV.', '#/admin/reports'],
];

export function demo() {
  const st = S.settings();
  return {
    html: `<section class="wrap page">
      <p class="label">${t('demo_label')}</p><h1>${t('nav_demo')}</h1>
      <section class="card stack"><h2>${t('increment')}</h2>
        <div class="sprint-pick">${SPRINTS.map(n => `<label class="choice"><input type="radio" name="sprint" value="${n}" ${S.sprint() === n ? 'checked' : ''}><span><strong>${t('sprint_n', { n })}${n === 4 ? ` (${t('final')})` : ''}</strong><span class="small">${t('sprint_goal_' + n)}</span></span></label>`).join('')}</div>
        <p class="small">${t('sprint_links')} ${SPRINTS.map(n => `<a href="#/demo/sprint/${n}">#/demo/sprint/${n}</a>`).join(' ')}</p></section>
      <section class="card stack"><h2>${t('fake_today')}</h2><p class="small">${t('fake_today_text', { date: S.today() })}</p>
        <div class="row wrap-row">${DATES.map(([d, k]) => `<button class="btn btn-sm ${st.today === d ? '' : 'btn-ghost'}" data-today="${d}" aria-pressed="${st.today === d}">${t(k)}</button>`).join('')}</div>
        <label class="inline">${t('custom_date')}<input type="date" data-date value="${st.today}"></label></section>
      <section class="card stack"><h2>${t('ready_timer')}</h2>
        <label class="inline">${t('seconds')}<input type="number" min="5" max="600" inputmode="numeric" data-timer value="${st.readyTimer}"></label></section>
      <section class="card stack"><h2>${t('demo_data')}</h2>
        <div class="row wrap-row"><button class="btn" data-scenario>${t('load_scenario')}</button><button class="btn btn-ghost" data-reset>${t('reset_demo')}</button></div>
        <p class="small">${t('scenario_text')}</p></section>
      <section class="card stack"><h2>${t('screens')}</h2>
        <div class="row wrap-row"><a class="btn btn-sm btn-ghost" href="#/">${t('role_visitor')}</a><a class="btn btn-sm btn-ghost" href="#/staff/entrance">${t('role_staff')}</a>${S.has(2) ? `<a class="btn btn-sm btn-ghost" href="#/winery">${t('role_winery')}</a>` : ''}<a class="btn btn-sm btn-ghost" href="#/admin">${t('role_organiser')}</a><a class="btn btn-sm btn-ghost" href="#/admin/posters">${t('nav_posters')}</a><a class="btn btn-sm btn-ghost" href="#/outbox">${t('nav_outbox')}</a></div></section>
      <section class="card"><h2 lang="en">Presenter checklist</h2><ol class="checklist" lang="en">${CHECK.map(([s, h]) => `<li><a href="${h}">${s}</a></li>`).join('')}</ol>
        <p class="small" lang="en">Camera trouble: use "Scan from photo" or type the code printed under every QR.</p></section>
    </section>`,
    mount(el) {
      el.querySelectorAll('[name=sprint]').forEach(r => r.addEventListener('change', () => { S.setSetting('sprint', +r.value); toast(t('sprint_set', { n: r.value })); }));
      el.querySelectorAll('[data-today]').forEach(b => b.addEventListener('click', () => S.setSetting('today', b.dataset.today)));
      el.querySelector('[data-date]').addEventListener('change', e => S.setSetting('today', e.target.value));
      el.querySelector('[data-timer]').addEventListener('change', e => S.setSetting('readyTimer', Math.min(600, Math.max(5, +e.target.value || 30))));
      el.querySelector('[data-reset]').addEventListener('click', async () => {
        if (await confirmBox(t('reset_confirm'), t('reset_demo'))) { S.resetDemo(); toast(t('reset_done')); }
      });
      el.querySelector('[data-scenario]').addEventListener('click', async () => {
        if (!(await confirmBox(t('scenario_confirm'), t('load_scenario')))) return;
        await loadScenario();
        toast(t('scenario_done'));
        location.hash = '#/tickets';
      });
    },
  };
}

export async function loadScenario() {
  S.resetDemo();
  S.update('settings', {}, s => { s.city = 'sha'; s.role = 'visitor'; s.gateCity = 'sha'; s.wineryCity = 'sha'; });
  await createTickets({ kind: 'tickets', city: 'sha', type: 'pass', qty: 1, names: ['Anna Demo'], email: 'anna.demo@example.com', onsite: false }, 'card');
  const pick = no => S.wineryWines(S.boothWinery('sha', no).id).find(w => !w.soldOut);
  S.addToCart(pick(1).id, 'glass', 1, 'sha');
  S.addToCart(pick(5).id, 'bottle', 1, 'sha');
}

export function demoSprint({ n }) {
  const k = Math.min(4, Math.max(1, Number(n) || 4));
  setTimeout(() => { S.setSetting('sprint', k); location.hash = '#/'; });
  return `<section class="wrap page"><p>${t('sprint_n', { n: k })}</p></section>`;
}
