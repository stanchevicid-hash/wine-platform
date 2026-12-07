// Small shared UI pieces.
import { t } from './i18n.js';
import { qrSVG } from './qr.js';

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function toast(msg, kind = '') {
  const box = document.getElementById('toasts');
  const el = document.createElement('div');
  el.className = `toast ${kind}`;
  el.textContent = msg;
  box.append(el);
  setTimeout(() => el.remove(), 5000);
}
export function announce(msg) { const l = document.getElementById('live'); l.textContent = ''; requestAnimationFrame(() => { l.textContent = msg; }); }

export const label = key => `<p class="label">${t(key)}</p>`;
export const sample = () => `<p class="sample small">${t('sample_data')}</p>`;
export const empty = (title, text, action = '') => `<div class="empty"><svg viewBox="0 0 48 48" aria-hidden="true"><path d="M16 6h16c0 12-3 18-8 18s-8-6-8-18zM24 24v14M17 40h14"/></svg><h3>${title}</h3><p>${text}</p>${action}</div>`;

export function qrBlock(text, manual, alt) {
  return `<figure class="qr">
    <div class="qr-box">${qrSVG(text, alt)}</div>
    <figcaption><span class="small">${t('manual_code')}</span> <code class="code">${esc(manual)}</code>
    <span class="small muted">${t('brightness_tip')}</span></figcaption></figure>`;
}

// Modal / bottom sheet built on <dialog> (focus trap and Esc for free).
export function sheet(html, { onClose, cls = '' } = {}) {
  const d = document.createElement('dialog');
  d.className = `sheet ${cls}`;
  d.innerHTML = `<div class="sheet-inner">${html}</div>`;
  document.body.append(d);
  d.addEventListener('close', () => { d.remove(); onClose?.(); });
  d.addEventListener('click', e => { if (e.target === d) d.close(); });
  d.showModal();
  return { el: d, close: () => d.open && d.close() };
}
export function confirmBox(message, okText = t('ok')) {
  return new Promise(res => {
    let ok = false;
    const s = sheet(`<p class="lead">${esc(message)}</p><div class="row end"><button class="btn btn-ghost" data-no>${t('cancel')}</button><button class="btn" data-yes>${esc(okText)}</button></div>`, { onClose: () => res(ok) });
    s.el.querySelector('[data-no]').onclick = () => s.close();
    s.el.querySelector('[data-yes]').onclick = () => { ok = true; s.close(); };
  });
}

export function stepper(name, value, min, max, labelText) {
  return `<div class="stepper" data-stepper>
    <button type="button" class="btn-icon" data-step="-1" aria-label="${t('less')}">−</button>
    <input name="${name}" type="number" inputmode="numeric" min="${min}" max="${max}" value="${value}" aria-label="${esc(labelText)}">
    <button type="button" class="btn-icon" data-step="1" aria-label="${t('more')}">+</button></div>`;
}
// Wire every stepper inside root; onChange(input) after each change.
export function wireSteppers(root, onChange) {
  root.querySelectorAll('[data-stepper]').forEach(s => {
    const input = s.querySelector('input');
    const clamp = () => { input.value = Math.min(+input.max, Math.max(+input.min, Math.round(+input.value || +input.min))); };
    s.querySelectorAll('[data-step]').forEach(b => b.addEventListener('click', () => {
      input.value = +input.value + Number(b.dataset.step); clamp(); onChange?.(input);
    }));
    input.addEventListener('change', () => { clamp(); onChange?.(input); });
  });
}

// Logo: two wine glasses in front of a gold sun disc.
export const logo = (cls = 'logo') => `<svg class="${cls}" viewBox="0 0 64 64" aria-hidden="true">
  <circle cx="32" cy="27" r="19" class="sun"/>
  <path d="M17 14h13c0 11-2.6 16-6.5 16S17 25 17 14z" class="glass"/><path d="M23.5 30v15M18 47h11" class="stem"/>
  <path d="M34 14h13c0 11-2.6 16-6.5 16S34 25 34 14z" class="glass"/><path d="M40.5 30v15M35 47h11" class="stem"/>
  <path d="M18 20h11.2M35 20h11.2" class="wine-line"/></svg>`;

// Flat skylines drawn as simple shapes (no real photos).
export function skyline(city) {
  const sha = `<path d="M0 120V92h40V70h18v22h22V60h14v32h20V40l8-18 8 18v52h18V78h16V50l6-10 6 10v42h24V74h20v18h28V64h12v28h30V84h40v36z"/><circle cx="216" cy="56" r="9"/><circle cx="216" cy="84" r="6"/><path d="M212 20h8v100h-8z"/>`;
  const nyc = `<path d="M0 120V84h26V60h20v24h18V44h22v76zM86 120V30h10l6-14 6 14h10v90zM118 120V64h28v56zM146 120V50h16V36h6v14h16v70zM184 120V72h30v48zM214 120V56h22v64zM236 120V80h40v40zM276 120V66h24v54zM300 120V88h40v32z"/><path d="M254 80V60l6-6 6 6v20z"/>`;
  return `<svg class="skyline" viewBox="0 0 340 120" preserveAspectRatio="xMidYMax meet" aria-hidden="true">${city === 'nyc' ? nyc : sha}</svg>`;
}

export const heartIcon = on => `<svg viewBox="0 0 24 24" class="icon" aria-hidden="true"><path d="M12 20s-7-4.4-9.2-9C1.3 7.8 3.4 4.5 6.7 4.5c2 0 3.5 1.1 4.3 2.6.8-1.5 2.3-2.6 4.3-2.6 3.3 0 5.4 3.3 3.9 6.5C19 15.6 12 20 12 20z" ${on ? 'class="on"' : ''}/></svg>`;
export const starIcon = on => `<svg viewBox="0 0 24 24" class="icon" aria-hidden="true"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" ${on ? 'class="on"' : ''}/></svg>`;

// One-shot success message shown on the page it was set for.
let flashMsg = null;
export const flash = { set(hash, html) { flashMsg = { hash, html }; } };
export function flashBox() {
  if (!flashMsg || flashMsg.hash !== location.hash) return '';
  return `<div class="notice ok-notice" role="status">${flashMsg.html}</div>`;
}
addEventListener('hashchange', () => { if (flashMsg && flashMsg.hash !== location.hash) flashMsg = null; });
