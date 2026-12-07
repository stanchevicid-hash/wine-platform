// Demo payment sheets. No card data is stored or sent anywhere.
import { t } from './i18n.js';
import { has } from './store.js';
import { sheet, esc } from './ui.js';
import { qrSVG } from './qr.js';

export function payMethods(city) {
  if (city === 'sha') return ['card', ...(has(3) ? ['wechat', 'alipay'] : [])];
  return ['card', 'apple', ...(has(2) ? ['google'] : [])];
}

const TEST_CARD = '4242424242424242';
function expiryOk(v) {
  const m = /^(\d{2})\s*\/\s*(\d{2})$/.exec(v.trim());
  if (!m) return false;
  const mm = +m[1], yy = 2000 + +m[2], now = new Date();
  return mm >= 1 && mm <= 12 && (yy > now.getFullYear() || (yy === now.getFullYear() && mm >= now.getMonth() + 1));
}

const wait = ms => new Promise(r => setTimeout(r, ms));

// Resolves { method } after a simulated success, or null if closed.
export function pay(method, amountText) {
  return new Promise(resolve => {
    let done = false, busy = false;
    const finish = async (s, m) => {
      if (busy) return;
      busy = true;
      const box = s.el.querySelector('.sheet-inner');
      box.innerHTML = `<div class="pay-state" role="status"><span class="spinner" aria-hidden="true"></span><p class="lead">${t('pay_processing')}</p></div>`;
      await wait(1500);
      box.innerHTML = `<div class="pay-state ok" role="status"><svg viewBox="0 0 48 48" class="big-icon" aria-hidden="true"><path d="M12 25l8 8 16-18"/></svg><p class="lead">${t('pay_success')}</p></div>`;
      await wait(900);
      done = true;
      resolve({ method: m });
      s.close();
    };
    const head = `<div class="sheet-head"><h2>${t('pay_' + method)}</h2><button class="btn-icon" data-close aria-label="${t('close')}">×</button></div>
      <p class="pay-amount">${esc(amountText)}</p>`;
    let body;
    if (method === 'card') {
      body = `<form class="stack" data-card novalidate>
        <p class="hint">${t('pay_card_hint')}</p>
        <label>${t('pay_card_number')}<input name="num" inputmode="numeric" autocomplete="off" placeholder="4242 4242 4242 4242" required></label>
        <div class="grid2"><label>${t('pay_expiry')}<input name="exp" inputmode="numeric" autocomplete="off" placeholder="MM/YY" required></label>
        <label>${t('pay_cvc')}<input name="cvc" inputmode="numeric" autocomplete="off" placeholder="123" required></label></div>
        <p class="error" role="alert" data-err></p>
        <button class="btn btn-block">${t('pay_now', { amount: amountText })}</button></form>`;
    } else if (method === 'apple' || method === 'google') {
      body = `<div class="wallet-sheet ${method}">
        <div class="wallet-row"><span>${t('pay_merchant')}</span><strong>Austrian Wine Experience</strong></div>
        <div class="wallet-row"><span>${t('pay_card')}</span><strong>${t('pay_demo_card')}</strong></div>
        <div class="wallet-row total"><span>${t('pay_total')}</span><strong>${esc(amountText)}</strong></div>
        <button class="btn btn-block btn-dark" data-confirm>${t(method === 'apple' ? 'pay_confirm_apple' : 'pay_confirm_google')}</button></div>`;
    } else {
      body = `<div class="wallet-cn">
        <p>${t('pay_scan_wallet')}</p>
        <div class="qr-box small-qr">${qrSVG(`AWE-DEMO-PAY|${method}|${amountText}`, t('pay_qr_alt'))}</div>
        <p class="small muted" data-count>${t('pay_auto', { s: 3 })}</p>
        <button class="btn btn-block" data-confirm>${t('pay_simulate')}</button></div>`;
    }
    const s = sheet(head + body, { cls: 'pay', onClose: () => { if (!done) resolve(null); } });
    s.el.querySelector('[data-close]').onclick = () => s.close();
    const form = s.el.querySelector('[data-card]');
    if (form) {
      form.num.addEventListener('input', () => { form.num.value = form.num.value.replace(/\D/g, '').slice(0, 16).replace(/(\d{4})(?=\d)/g, '$1 '); });
      form.exp.addEventListener('input', () => { form.exp.value = form.exp.value.replace(/[^\d]/g, '').slice(0, 4).replace(/^(\d{2})(\d)/, '$1/$2'); });
      form.addEventListener('submit', e => {
        e.preventDefault();
        const err = form.querySelector('[data-err]');
        const num = form.num.value.replace(/\s/g, '');
        err.textContent = num !== TEST_CARD ? t('pay_err_card') : !expiryOk(form.exp.value) ? t('pay_err_exp') : !/^\d{3,4}$/.test(form.cvc.value) ? t('pay_err_cvc') : '';
        if (!err.textContent) finish(s, 'card');
      });
      form.num.focus();
    }
    const btn = s.el.querySelector('[data-confirm]');
    if (btn) btn.onclick = () => finish(s, method);
    if (method === 'wechat' || method === 'alipay') {
      let n = 3;
      const timer = setInterval(() => {
        const c = s.el.querySelector('[data-count]');
        if (!c || done || !s.el.open) return clearInterval(timer);
        if (--n <= 0) { clearInterval(timer); finish(s, method); } else c.textContent = t('pay_auto', { s: n });
      }, 1000);
    }
  });
}
