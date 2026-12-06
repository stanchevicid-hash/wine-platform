// Festival facts, prices, ticket codes. No server: everything lives here and in localStorage.

const CITIES = {
  shanghai: { code: 'S', minAge: 18, days: ['2027-04-27', '2027-04-28'], dates: 'sh_dates' },
  nyc:      { code: 'N', minAge: 21, days: ['2027-05-27', '2027-05-28'], dates: 'ny_dates' },
};
const CITY_BY_CODE = { S: 'shanghai', N: 'nyc' };

const PRICES = { day: { regular: 35, early: 28 }, pass: { regular: 60, early: 49 } };
const EARLY_UNTIL = '2027-03-31';
const GROUP_MIN = 10;
const GROUP_OFF = 0.15;
const TYPES = { d1: '1', d2: '2', pass: 'P' }; // ticket type -> code letter

const eur = n => '€' + (Math.round(n * 100) / 100).toFixed(2).replace('.00', '');

function quote(type, qty, today = new Date()) {
  const early = today.toISOString().slice(0, 10) <= EARLY_UNTIL;
  const unit = PRICES[type === 'pass' ? 'pass' : 'day'][early ? 'early' : 'regular'];
  const subtotal = unit * qty;
  const discount = qty >= GROUP_MIN ? subtotal * GROUP_OFF : 0;
  return { early, unit, subtotal, discount, total: subtotal - discount };
}

// ---- Signed ticket codes: AWE-<city>-<type>-<id>-<sig> ----
// ponytail: the HMAC key ships in the page, so a determined person can forge tickets.
// Good enough for a demo without a server; move signing server-side when there is one.
const KEY = 'awe-2027-demo-signing-key';
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0/O/1/I, easy to type at the gate
const CODE_RE = /^AWE-([SN])-([12P])-([A-HJ-NP-Z2-9]{6})-([A-HJ-NP-Z2-9]{8})$/;

const toAlpha = bytes => Array.from(bytes, b => ALPHABET[b % 32]).join('');

async function sign(body) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(KEY), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const mac = new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(body)));
  return toAlpha(mac.slice(0, 8));
}

async function makeTicket(city, type) {
  const id = toAlpha(crypto.getRandomValues(new Uint8Array(6)));
  const body = `AWE-${CITIES[city].code}-${TYPES[type]}-${id}`;
  return `${body}-${await sign(body)}`;
}

// Returns { ok, city, type, id } or { ok:false }. Only checks the signature, not use.
async function readTicket(raw) {
  const code = String(raw).trim().toUpperCase().replace(/\s+/g, '');
  const m = code.match(CODE_RE);
  if (!m) return { ok: false, code };
  const body = code.slice(0, code.lastIndexOf('-'));
  if (await sign(body) !== m[4]) return { ok: false, code };
  const type = { '1': 'd1', '2': 'd2', P: 'pass' }[m[2]];
  return { ok: true, code, city: CITY_BY_CODE[m[1]], type, id: m[3] };
}

// ---- Storage ----
const store = {
  get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set: (k, v) => localStorage.setItem(k, JSON.stringify(v)),
};

// Entrance check. day is 0 or 1. "used" is per device, per ticket, per day.
async function checkAtGate(raw, city, day) {
  const tk = await readTicket(raw);
  if (!tk.ok) return { status: 'invalid' };
  if (tk.city !== city) return { status: 'wrong_city', ticket: tk };
  if ((tk.type === 'd1' && day !== 0) || (tk.type === 'd2' && day !== 1)) return { status: 'wrong_day', ticket: tk };
  const used = store.get('awe-used', {});
  const at = used[`${tk.id}:${day}`];
  if (at) return { status: 'used', ticket: tk, at };
  return { status: 'valid', ticket: tk };
}

function markUsed(tk, day) {
  const used = store.get('awe-used', {});
  used[`${tk.id}:${day}`] = new Date().toISOString();
  store.set('awe-used', used);
}

// Card check for the demo checkout: Luhn + format. Never stored.
function luhn(num) {
  const d = num.replace(/\D/g, '');
  if (d.length < 13 || d.length > 19) return false;
  let sum = 0;
  for (let i = 0; i < d.length; i++) {
    let n = +d[d.length - 1 - i];
    if (i % 2) { n *= 2; if (n > 9) n -= 9; }
    sum += n;
  }
  return sum % 10 === 0;
}

function expiryOk(v, now = new Date()) {
  const m = v.match(/^(\d{2})\s*\/\s*(\d{2})$/);
  if (!m || +m[1] < 1 || +m[1] > 12) return false;
  return new Date(2000 + +m[2], +m[1], 1) > now;
}
