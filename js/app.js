// Router, app shell and background timers.
import * as S from './store.js';
import { t, lang, setLang, tx, checkKeys } from './i18n.js';
import { SCHEDULE } from './data/seed.js';
import { esc, toast } from './ui.js';
import * as visitor from './views/visitor.js';
import * as tk from './views/tickets.js';
import * as wn from './views/wine.js';
import { account } from './views/account.js';
import { map } from './views/map.js';
import { schedule } from './views/schedule.js';
import { b2b } from './views/b2b.js';
import * as staff from './views/staff.js';
import * as wy from './views/winery.js';
import * as adm from './views/admin.js';
import { outbox } from './views/outbox.js';
import { demo, demoSprint } from './views/demo.js';

// [pattern, view, first sprint, role]
const ROUTES = [
  ['', visitor.home, 1, 'visitor'], ['city/:city', visitor.city, 1, 'visitor'],
  ['buy/:city', tk.buy, 1, 'visitor'], ['onsite/:city', tk.onsite, 1, 'visitor'], ['checkout', tk.checkout, 1, 'visitor'],
  ['tickets', tk.tickets, 1, 'visitor'], ['ticket/:id', tk.ticket, 1, 'visitor'],
  ['booth/:id', wn.booth, 2, 'visitor'], ['wine/:id', wn.wineView, 2, 'visitor'], ['cart', wn.cartView, 2, 'visitor'], ['scan', wn.scanBooth, 2, 'visitor'],
  ['orders', wn.ordersView, 3, 'visitor'], ['order/:id', wn.orderView, 3, 'visitor'], ['receipt/:id', wn.receipt, 3, 'visitor'],
  ['account', account, 2, 'visitor'], ['map/:city', map, 2, 'visitor'], ['schedule/:city', schedule, 3, 'visitor'], ['b2b', b2b, 1, 'visitor'],
  ['staff/entrance', staff.entrance, 1, 'staff'], ['staff/exit', staff.exit, 4, 'staff'],
  ['winery', wy.home, 2, 'winery'], ['winery/:id/wines', wy.wines, 2, 'winery'], ['winery/:id/scan', wy.scan, 3, 'winery'], ['winery/:id/sales', wy.sales, 4, 'winery'],
  ['admin', adm.overview, 1, 'organiser'], ['admin/reports', adm.reports, 4, 'organiser'], ['admin/b2b', adm.b2bAdmin, 2, 'organiser'],
  ['admin/updates', adm.updates, 4, 'organiser'], ['admin/posters', adm.posters, 1, 'organiser'],
  ['outbox', outbox, 1, null], ['demo', demo, 1, null], ['demo/sprint/:n', demoSprint, 1, null],
];

function match(hash) {
  const [path, query] = hash.replace(/^#\/?/, '').split('?');
  const hs = path.replace(/\/$/, '').split('/');
  for (const [pat, view, sprint, role] of ROUTES) {
    const ps = pat.split('/');
    if (ps.length !== hs.length) continue;
    const params = {};
    if (ps.every((p, i) => (p.startsWith(':') ? ((params[p.slice(1)] = decodeURIComponent(hs[i])), true) : p === hs[i]))) {
      return { view, sprint, role, params, q: new URLSearchParams(query || '') };
    }
  }
  return null;
}

const app = document.getElementById('app');
let current = null, cleanup = null, rendering = false, lastHash = null;

function gatePage(n) {
  return `<section class="wrap narrow page">
    <p class="label">${t('gate_label')}</p>
    <h1>${t('gate_title')}</h1>
    <p class="lead">${t('gate_text', { n, cur: S.sprint() })}</p>
    <div class="row"><button class="btn" data-sprint="${n}">${t('gate_switch', { n })}</button><a class="btn btn-ghost" href="#/demo">${t('nav_demo')}</a></div></section>`;
}

export function render() {
  rendering = true;
  try {
    cleanup?.(); cleanup = null;
    const routeChanged = location.hash !== lastHash;
    lastHash = location.hash;
    const m = match(location.hash);
    const scrollY = routeChanged ? 0 : scrollY_();
    if (m?.role && S.settings().role !== m.role) S.setSetting('role', m.role);
    let out;
    if (!m) out = `<section class="wrap narrow page"><h1>${t('notfound')}</h1><p><a class="btn" href="#/">${t('nav_home')}</a></p></section>`;
    else if (m.sprint > S.sprint()) out = gatePage(m.sprint);
    else out = m.view(m.params, m.q);
    current = typeof out === 'object' ? out : { html: out };
    app.innerHTML = current.html;
    app.querySelectorAll('[data-sprint]').forEach(b => b.addEventListener('click', () => S.setSetting('sprint', Number(b.dataset.sprint))));
    const c = current.mount?.(app);
    if (typeof c === 'function') cleanup = c;
    chrome();
    if (routeChanged) { window.scrollTo(0, 0); const h = app.querySelector('h1'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } }
    else window.scrollTo(0, scrollY);
  } finally { rendering = false; }
}
const scrollY_ = () => window.scrollY;

const NAV = {
  visitor: () => [['#/', 'nav_home', 1], ['#/tickets', 'nav_tickets', 1], ['#/scan', 'nav_scan', 2], ['#/cart', 'nav_cart', 2], ['#/account', 'nav_account', 2], ['#/b2b', 'nav_b2b', 1]],
  staff: () => [['#/staff/entrance', 'nav_entrance', 1], ['#/staff/exit', 'nav_exit', 4]],
  winery: () => { const id = S.settings().wineryId; return [['#/winery', 'nav_dashboard', 2], [`#/winery/${id}/wines`, 'nav_wines', 2], [`#/winery/${id}/scan`, 'nav_wscan', 3], [`#/winery/${id}/sales`, 'nav_sales', 4]]; },
  organiser: () => [['#/admin', 'nav_overview', 1], ['#/admin/reports', 'nav_reports', 4], ['#/admin/b2b', 'nav_b2b_admin', 2], ['#/admin/updates', 'nav_updates', 4], ['#/admin/posters', 'nav_posters', 1]],
};
export const ROLE_HOME = { visitor: '#/', staff: '#/staff/entrance', winery: '#/winery', organiser: '#/admin' };
export const rolesAvailable = () => ['visitor', 'staff', ...(S.has(2) ? ['winery'] : []), 'organiser'];

function chrome() {
  const st = S.settings();
  document.documentElement.lang = lang() === 'zh' ? 'zh-CN' : 'en';
  document.title = t('site_title');
  const here = location.hash || '#/';
  const cartCount = S.cart().reduce((s, l) => s + l.qty, 0);
  const items = NAV[st.role]().filter(n => S.has(n[2]));
  const best = items.map(n => n[0]).filter(h => here === h || (h !== '#/' && here.startsWith(h))).sort((a, b) => b.length - a.length)[0];
  document.getElementById('nav').innerHTML = items.map(([href, key]) => {
    const active = href === best;
    const badge = key === 'nav_cart' && cartCount ? ` <span class="badge" aria-label="${t('cart_count', { n: cartCount })}">${cartCount}</span>` : '';
    return `<a href="${href}"${active ? ' aria-current="page"' : ''}>${t(key)}${badge}</a>`;
  }).join('');
  document.querySelectorAll('[data-lang]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === lang())));
  document.getElementById('menu-label').textContent = t('menu');
  document.getElementById('menu-panel').innerHTML = `
    <fieldset><legend>${t('demo_roles')}</legend>
    ${rolesAvailable().map(r => `<label class="radio"><input type="radio" name="role" value="${r}" ${st.role === r ? 'checked' : ''}> ${t('role_' + r)}</label>`).join('')}
    </fieldset>
    <a href="#/outbox">${t('nav_outbox')}</a><a href="#/demo">${t('nav_demo')}</a>`;
  document.getElementById('demo-bar').innerHTML = `${t('demo_bar')} <a href="#/demo">${t('nav_demo')}</a>`;
  document.getElementById('foot').innerHTML = `<p>${t('footer_student')}</p><p class="small">${t('footer_sprint', { n: S.sprint() })} · <a href="#/demo">${t('nav_demo')}</a> · <a href="#/outbox">${t('nav_outbox')}</a></p>`;
  // Offline banner (PB-03)
  const off = document.getElementById('offline');
  off.hidden = !(S.has(2) && !navigator.onLine);
  off.textContent = t('offline_banner');
  // Organiser updates for the visitor's city (PB-24)
  const ub = document.getElementById('update-banner');
  const seen = S.get('seenUpdates', []);
  const u = S.has(4) && st.role === 'visitor' && S.get('updates', []).find(x => x.city === st.city && !seen.includes(x.id));
  ub.hidden = !u;
  if (u) ub.innerHTML = `<div class="wrap row between"><p><strong>${t('update_from')}</strong> ${esc(tx(u.msg))}</p><button class="btn-icon light" data-dismiss aria-label="${t('close')}">×</button></div>`;
}

// ---------- events ----------
document.querySelector('.lang').addEventListener('click', e => {
  const l = e.target.closest('[data-lang]')?.dataset.lang;
  if (l) setLang(l);
});
document.getElementById('menu-panel').addEventListener('change', e => {
  if (e.target.name !== 'role') return;
  S.setSetting('role', e.target.value);
  document.getElementById('menu').open = false;
  location.hash = ROLE_HOME[e.target.value];
});
document.getElementById('menu-panel').addEventListener('click', e => { if (e.target.closest('a')) document.getElementById('menu').open = false; });
document.getElementById('update-banner').addEventListener('click', e => {
  if (!e.target.closest('[data-dismiss]')) return;
  const u = S.get('updates', []).find(x => x.city === S.settings().city && !S.get('seenUpdates', []).includes(x.id));
  if (u) S.update('seenUpdates', [], l => l.push(u.id));
});
addEventListener('hashchange', render);
addEventListener('online', chrome);
addEventListener('offline', chrome);

let queued = false;
S.on(k => {
  if (rendering || queued) return;
  queued = true;
  queueMicrotask(() => {
    queued = false;
    if (k === 'settings' || k === '*' || current?.live) render(); else chrome();
  });
});

// ---------- notifications and timers ----------
export function notify(title, body) {
  toast(`${title}: ${body}`, 'info');
  try {
    if ('Notification' in window && Notification.permission === 'granted') {
      navigator.serviceWorker?.getRegistration().then(r => (r ? r.showNotification(title, { body, icon: 'icons/icon-192.png' }) : new Notification(title, { body }))).catch(() => {});
    }
  } catch { /* in-app toast already shown */ }
}

setInterval(() => {
  // PB-37: order ready after the demo timer
  if (S.has(4)) {
    const now = Date.now();
    S.orders().forEach(o => o.pickups.forEach(p => {
      if (p.status === 'preparing' && now >= p.readyAt) {
        S.patchOrder(o.id, x => { x.pickups.find(y => y.key === p.key).status = 'ready'; });
        notify(t('notify_ready_title'), p.bth === 'EXIT' ? t('ready_exit') : t('ready_at', { n: p.bth }));
      }
    }));
  }
  // PB-22: reminders 15 minutes before a programme item
  if (S.has(3)) {
    const fired = S.get('remindersFired', []);
    const now = new Date(), hm = now.getHours() * 60 + now.getMinutes();
    Object.keys(S.get('reminders', {})).forEach(id => {
      const it = SCHEDULE.find(x => x.id === id);
      if (!it || fired.includes(id) || it.day !== S.today()) return;
      const [h, m] = it.t.split(':').map(Number);
      if (hm >= h * 60 + m - 15) {
        S.update('remindersFired', [], l => l.push(id));
        notify(t('notify_reminder_title'), `${it.t} ${tx(it)}`);
      }
    });
  }
}, 1000);

if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}

checkKeys();
if (!S.settings().lang) setLang(navigator.language?.startsWith('zh') ? 'zh' : 'en');
render();
