// The whole data layer. Everything lives in this browser (localStorage).
// A real backend would replace the functions in this file and nothing else.
import { CITIES, PRICES, GROUP_MIN, GROUP_OFF, FEE, CAPACITY, SEED_TICKETS, WINES, WINERIES, SEED_B2B, salesHistory } from './data/seed.js';

export const DEFAULT_SPRINT = 4;
const P = 'awe2:';
const mem = new Map();
const subs = new Set();

export function get(k, def) {
  if (mem.has(k)) return mem.get(k);
  let v = def;
  try { const raw = localStorage.getItem(P + k); if (raw != null) v = JSON.parse(raw); } catch { /* private mode or bad JSON: use default */ }
  mem.set(k, v);
  return v;
}
export function set(k, v) {
  mem.set(k, v);
  try { localStorage.setItem(P + k, JSON.stringify(v)); } catch { /* storage full or blocked: keep in memory */ }
  emit(k);
}
export function update(k, def, fn) { const v = get(k, def); fn(v); set(k, v); return v; }
export function on(fn) { subs.add(fn); return () => subs.delete(fn); }
function emit(k) { subs.forEach(fn => fn(k)); }
addEventListener('storage', e => { // another tab changed data
  if (e.key && !e.key.startsWith(P)) return;
  mem.clear();
  emit(e.key ? e.key.slice(P.length) : '*');
});

export function resetDemo() {
  try { Object.keys(localStorage).filter(k => k.startsWith(P) && k !== P + 'settings').forEach(k => localStorage.removeItem(k)); } catch { /* ignore */ }
  const s = mem.get('settings');
  mem.clear();
  if (s) mem.set('settings', s);
  emit('*');
}

export function exportCSV(rows) {
  return rows.map(r => r.map(v => {
    const s = String(v ?? '');
    return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  }).join(',')).join('\r\n');
}
export function download(name, data, type = 'text/plain') {
  const blob = data instanceof Blob ? data : new Blob([data], { type });
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: name });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

const ALPH = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export function uid(n = 6) {
  const b = crypto.getRandomValues(new Uint8Array(n));
  return Array.from(b, x => ALPH[x & 31]).join('');
}

// ---------- settings ----------
const DEFAULTS = { lang: null, role: 'visitor', city: 'sha', sprint: DEFAULT_SPRINT, today: '', readyTimer: 30, wineryId: 'wy12', gateCity: 'sha', gateDay: 0, exitCity: 'sha' };
export function settings() { return { ...DEFAULTS, ...get('settings', {}) }; }
export function setSetting(k, v) { update('settings', {}, s => { s[k] = v; }); }
export const sprint = () => Number(settings().sprint) || DEFAULT_SPRINT;
export const has = n => sprint() >= n;

export function today() {
  const t = settings().today;
  if (t) return t;
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export const festivalDay = city => CITIES[city].days.indexOf(today()); // -1 if not a festival day
export const nowHM = () => new Date().toTimeString().slice(0, 5);

// ---------- tickets ----------
export const isEarly = city => today() <= CITIES[city].earlyUntil;
export function quote(city, type, qty) {
  const kind = type === 'pass' ? 'pass' : 'day';
  const early = isEarly(city);
  const unit = early ? PRICES[kind].early : PRICES[kind].full;
  const subtotal = unit * qty;
  const group = qty >= GROUP_MIN;
  const discount = group ? Math.round(subtotal * GROUP_OFF) : 0;
  return { kind, early, unit, full: PRICES[kind].full, saving: early ? (PRICES[kind].full - unit) * qty : 0, subtotal, group, discount, total: subtotal - discount };
}
export const tickets = () => get('tickets', []);
export function ticketsSold(city) {
  const s = SEED_TICKETS[city], out = { d1: s.d1, d2: s.d2, pass: s.pass, b2b: s.b2b };
  tickets().filter(t => t.city === city).forEach(t => { out[t.b2b ? 'b2b' : t.type] += 1; });
  return out;
}
export function availability(city) {
  const s = ticketsSold(city);
  return [s.d1 + s.pass + s.b2b, s.d2 + s.pass + s.b2b].map(sold => {
    const left = Math.max(0, CAPACITY - sold);
    return { sold, left, few: left < 150 };
  });
}

// ---------- wineries and wines ----------
export const winery = id => WINERIES.find(w => w.id === id);
export const boothWinery = (city, no) => WINERIES.find(w => w.booth[city] === Number(no));
export const boothId = (city, no) => `${city}-${String(no).padStart(2, '0')}`;
export function parseBoothId(id) {
  const m = /^(sha|nyc)-(\d{1,2})$/.exec(id || '');
  return m && boothWinery(m[1], m[2]) ? { city: m[1], no: Number(m[2]) } : null;
}
export function wines() {
  const edits = get('wineEdits', {});
  return [...WINES, ...get('customWines', [])].map(w => (edits[w.id] ? { ...w, ...edits[w.id] } : w));
}
export const wine = id => wines().find(w => w.id === id);
export const wineryWines = (wyId, all = false) => wines().filter(w => w.wineryId === wyId && (all || !w.hidden));
export function editWine(id, patch) { update('wineEdits', {}, e => { e[id] = { ...e[id], ...patch }; }); }
export function addWine(w) { update('customWines', [], list => list.push({ id: `${w.wineryId}-c${uid(4)}`, soldOut: false, hidden: false, notes: { en: '', zh: '' }, ...w })); }

// ---------- cart ----------
export const cart = () => get('cart', []);
export function addToCart(wineId, mode, qty, city) {
  update('cart', [], c => {
    if (c.length && c[0].city !== city) c.length = 0; // one cart per festival
    const line = c.find(l => l.wineId === wineId && l.mode === mode);
    if (line) line.qty = Math.min(20, line.qty + qty); else c.push({ wineId, mode, qty, city });
  });
}
export function setCartLine(i, patch) {
  update('cart', [], c => {
    Object.assign(c[i], patch);
    const dup = c.findIndex((l, j) => j !== i && l.wineId === c[i].wineId && l.mode === c[i].mode);
    if (dup >= 0) { c[i].qty = Math.min(20, c[i].qty + c[dup].qty); c.splice(dup, 1); }
  });
}
export function removeCartLine(i) { update('cart', [], c => c.splice(i, 1)); }
export const cartCity = () => cart()[0]?.city ?? null;
// Cart lines grouped by booth (booth number + winery for each line)
export function cartByBooth(city = cartCity()) {
  const groups = new Map();
  cart().forEach((l, i) => {
    const w = wine(l.wineId); if (!w) return;
    const wy = winery(w.wineryId), no = wy.booth[city];
    if (!groups.has(no)) groups.set(no, { booth: no, winery: wy, lines: [], subtotal: 0 });
    const g = groups.get(no);
    const cents = w[l.mode] * l.qty;
    g.lines.push({ ...l, i, wine: w, cents });
    g.subtotal += cents;
  });
  return [...groups.values()].sort((a, b) => a.booth - b.booth);
}

// ---------- wine orders ----------
export const orders = () => get('orders', []);
export const order = id => orders().find(o => o.id === id);
export function patchOrder(id, fn) { update('orders', [], list => { const o = list.find(x => x.id === id); if (o) fn(o); }); }

// Lines of every sale on this device and the seeded history, for dashboards and reports.
export function saleLines(city) {
  const out = salesHistory().filter(s => s.city === city);
  orders().filter(o => o.city === city).forEach(o => o.lines.forEach(l => out.push({ ...l, city, day: o.day, hour: o.hour, orderId: o.id })));
  get('remoteSales', []).filter(r => r.city === city && !orders().some(o => o.id === r.orderId)).forEach(r => out.push(r));
  return out;
}
export function payouts(city, wineryId) {
  const lines = saleLines(city).filter(l => !wineryId || l.wineryId === wineryId);
  return CITIES[city].days.map(day => {
    const gross = lines.filter(l => l.day === day).reduce((s, l) => s + l.cents, 0);
    const fee = Math.round(gross * FEE);
    return { day, gross, fee, net: gross - fee, status: today() > day ? 'paid' : 'scheduled' };
  });
}

// ---------- outbox (demo mailbox) ----------
export function mail(tpl, to, vars = {}) {
  update('outbox', [], box => box.unshift({ id: uid(6), at: new Date().toISOString(), tpl, to, vars }));
}

// ---------- B2B ----------
export function b2bList() {
  let l = get('b2b', null);
  if (!l) { l = SEED_B2B.map(x => ({ ...x, at: '2027-03-10T10:00:00Z' })); set('b2b', l); }
  return l;
}

// ---------- programme ----------
export const bookings = () => get('bookings', {});
