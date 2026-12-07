// QR content, signing and drawing.
// QR text: AWE1|<type>|<base64url(JSON)>|<sig>. T = e-ticket, P = pickup.
// Manual codes (typed when the camera fails): T-SHA-1-7K2Q9-X4TZ, P-ABC123-07-X4TZ.
import qrcode from './vendor/qrcode.mjs';

// Demo only: the key ships with the page, so anyone could forge a code.
// A real system signs on a server and scanners verify with the server's public key.
const DEMO_KEY = 'awe-demo-signing-key-2027';
const ALPH = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const enc = new TextEncoder();
let keyP;
const key = () => (keyP ||= crypto.subtle.importKey('raw', enc.encode(DEMO_KEY), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']));
async function hmac(str) { return new Uint8Array(await crypto.subtle.sign('HMAC', await key(), enc.encode(str))); }

const b64u = bytes => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), c => c.charCodeAt(0));
const sig16 = async str => b64u(await hmac(str)).slice(0, 16);
const sig4 = async str => Array.from((await hmac(str)).slice(0, 4), b => ALPH[b & 31]).join('');

export async function encodeQR(type, data) {
  const payload = b64u(enc.encode(JSON.stringify(data)));
  return `AWE1|${type}|${payload}|${await sig16(type + '|' + payload)}`;
}

const DAYS = { '1': 0, '2': 1 };
export async function ticketCode(t) {
  const base = `T-${t.c.toUpperCase()}-${t.b2b ? 'B' : t.d === 'pass' ? 'P' : t.dayNo}-${t.id}`;
  return `${base}-${await sig4(base)}`;
}
export async function pickupCode(p) {
  const base = `P-${p.o}-${p.bth === 'EXIT' ? 'EX' : String(p.bth).padStart(2, '0')}${p.part ? '.' + p.part : ''}`;
  return `${base}-${await sig4(base)}`;
}

// Returns { ok, type: 'T'|'P'|'URL', data, manual } or { ok: false }.
// The demo key ships with the page, so a signed payload can still be forged: accept only the exact shapes this app writes.
const CITY = c => c === 'sha' || c === 'nyc';
const INT = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
function valid(type, d) {
  if (!d || typeof d !== 'object') return false;
  if (type === 'T') return /^[A-Z2-9]{5}$/.test(d.id) && CITY(d.c) && (d.d === 'pass' || /^\d{4}-\d{2}-\d{2}$/.test(d.d))
    && (d.n === undefined || (typeof d.n === 'string' && d.n.length <= 24)) && (d.b2b === undefined || d.b2b === 1 || d.b2b === true);
  if (type === 'P') return /^[A-Z2-9]{6}$/.test(d.o) && (d.c === undefined || CITY(d.c)) && (d.bth === 'EXIT' || INT(d.bth, 1, 26))
    && (d.p === undefined || INT(d.p, 1, 99)) && Array.isArray(d.items) && d.items.length >= 1 && d.items.length <= 10
    && d.items.every(i => Array.isArray(i) && /^wy\d{1,2}-(\d{1,2}|c[A-Z2-9]{4})$/.test(i[0]) && (i[1] === 'g' || i[1] === 'b') && INT(i[2], 1, 99));
  return false;
}

export async function decode(raw) {
  const text = String(raw || '').trim();
  if (/#\/booth\/[a-z]{3}-\d{1,2}/.test(text)) return { ok: true, type: 'URL', data: text.slice(text.indexOf('#/')) };
  if (text.startsWith('AWE1|')) {
    const [, type, payload, sig] = text.split('|');
    if (!type || !payload || !sig) return { ok: false };
    try {
      if ((await sig16(type + '|' + payload)) !== sig) return { ok: false };
      const data = JSON.parse(new TextDecoder().decode(unb64u(payload)));
      return valid(type, data) ? { ok: true, type, data } : { ok: false };
    } catch { return { ok: false }; }
  }
  const up = text.toUpperCase().replace(/\s+/g, '');
  let m = /^(T-(SHA|NYC)-([12PB])-([A-Z2-9]{5}))-([A-Z2-9]{4})$/.exec(up);
  if (m) {
    if ((await sig4(m[1])) !== m[5]) return { ok: false };
    const c = m[2].toLowerCase(), k = m[3];
    return { ok: true, type: 'T', manual: true, data: { id: m[4], c, d: k === 'P' || k === 'B' ? 'pass' : DAYS[k], b2b: k === 'B' || undefined } };
  }
  m = /^(P-([A-Z2-9]{6})-(\d{2}|EX)(?:\.(\d))?)-([A-Z2-9]{4})$/.exec(up);
  if (m) {
    if ((await sig4(m[1])) !== m[5]) return { ok: false };
    return { ok: true, type: 'P', manual: true, data: { o: m[2], bth: m[3] === 'EX' ? 'EXIT' : Number(m[3]), part: m[4] ? Number(m[4]) : undefined } };
  }
  return { ok: false };
}

// Crisp SVG QR: error correction M, quiet zone 4, always on white.
export function qrSVG(text, label = 'QR code') {
  const qr = qrcode(0, 'M');
  qr.addData(text);
  qr.make();
  const n = qr.getModuleCount(), q = 4, size = n + q * 2;
  let d = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) d += `M${c + q} ${r + q}h1v1h-1z`;
  return `<svg class="qr-svg" viewBox="0 0 ${size} ${size}" role="img" aria-label="${label}" shape-rendering="crispEdges"><rect width="${size}" height="${size}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
}

// Draw a QR onto a canvas context (wallet pass PNG, slide QR).
export function qrToCanvas(ctx, text, x, y, px, dark = '#000', light = '#fff') {
  const qr = qrcode(0, 'M'); qr.addData(text); qr.make();
  const n = qr.getModuleCount(), q = 4, cell = px / (n + q * 2);
  ctx.fillStyle = light; ctx.fillRect(x, y, px, px);
  ctx.fillStyle = dark;
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) ctx.fillRect(Math.floor(x + (c + q) * cell), Math.floor(y + (r + q) * cell), Math.ceil(cell), Math.ceil(cell));
}
