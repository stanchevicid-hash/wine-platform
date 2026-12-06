// Austrian Wine Experience: Sprint 1. Hash-routed single page, no backend.

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const app = $('#app');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const cityName = c => t(c);

function qrSvg(text) {
  if (typeof qrcode !== 'function') return `<p class="muted">${esc(text)}</p>`;
  const q = qrcode(0, 'M');
  q.addData(text);
  q.make();
  return q.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
}

// ---------------- routing ----------------
let scanner = null;
let order = null; // purchase in progress

function parseRoute() {
  const [path, qs] = location.hash.replace(/^#\/?/, '').split('?');
  return { parts: path.split('/').filter(Boolean), q: new URLSearchParams(qs) };
}

async function render() {
  if (scanner) { try { await scanner.stop(); } catch {} scanner = null; }
  const { parts, q } = parseRoute();
  const [page, arg] = parts;
  const views = { '': home, buy, order: orderView, my: myTickets, b2b, scan, poster };
  (views[page || ''] || home)(arg, q);
  renderChrome(page || '');
  app.focus({ preventScroll: true });
  window.scrollTo(0, 0);
}

function renderChrome(page) {
  const links = [['', 'nav_tickets'], ['my', 'nav_my'], ['b2b', 'nav_b2b'], ['scan', 'nav_staff']];
  $('#nav').innerHTML = links.map(([p, k]) =>
    `<a href="#/${p}" ${p === page || (p === '' && page === 'buy') ? 'aria-current="page"' : ''}>${t(k)}</a>`).join('');
  $$('.lang button').forEach(b => b.setAttribute('aria-pressed', b.dataset.lang === lang));
  $('#demo-tag').textContent = t('demo');
  $('#foot-text').textContent = t('footer');
}

$$('.lang button').forEach(b => b.addEventListener('click', () => { setLang(b.dataset.lang); render(); }));
addEventListener('hashchange', render);

// ---------------- home ----------------
function cityStub(city, tag = 'h2') {
  const c = CITIES[city];
  const from = quote('d1', 1).unit;
  return `
    <a class="stub" href="#/buy/${city}">
      <div class="stub-main">
        <${tag}>${cityName(city)}</${tag}>
        <p>${t(c.dates)}</p>
        <span class="age">${t('age_from', { age: c.minAge + '+' })}</span>
      </div>
      <div class="stub-side"><span>${t('choose_city')}<strong>${eur(from)}</strong></span></div>
    </a>`;
}

function home() {
  const q = quote('d1', 1);
  app.innerHTML = `
    <section class="band-wine hero">
      <div class="sun" aria-hidden="true"></div>
      <div class="wrap hero-grid">
        <div>
          <svg class="hero-art" viewBox="0 0 120 80" aria-hidden="true">
            <circle class="sun-disc" cx="88" cy="30" r="22"/>
            <path class="wine-fill" d="M27 34h26c-1 9-6 14-13 14s-12-5-13-14z"/>
            <path class="glass" d="M24 14h32c0 22-7 34-16 34S24 36 24 14zM40 48v20M30 70h20"/>
          </svg>
          <h1>${t('hero_title')}</h1>
          <p class="lede">${t('hero_sub')}</p>
          <p class="muted">${t('sales_open')}</p>
        </div>
        <div class="stubs">${cityStub('shanghai')}${cityStub('nyc')}</div>
      </div>
    </section>

    <section class="band">
      <div class="wrap">
        <h2>${t('prices_title')}</h2>
        <p>${t('prices_note')}</p>
        <div class="price-grid">
          ${[['day', 'p_day'], ['pass', 'p_pass']].map(([k, label]) => `
            <div class="price">
              <h3>${t(label)}</h3>
              <span class="big">${eur(PRICES[k][q.early ? 'early' : 'regular'])}</span>
              ${q.early ? `<span class="was">${eur(PRICES[k].regular)}</span>` : ''}
              <p class="muted">${q.early ? t('p_early') : t('p_regular')}</p>
            </div>`).join('')}
        </div>
      </div>
    </section>

    <section class="band band-burgundy">
      <div class="wrap split">
        <div>
          <h2>${t('onsite_title')}</h2>
          <p>${t('onsite_text')}</p>
          <a class="btn btn-ghost" href="#/poster/nyc">${t('onsite_link')}</a>
        </div>
        <div>
          <h2>${t('b2b_title')}</h2>
          <p>${t('b2b_text')}</p>
          <a class="btn" href="#/b2b">${t('b2b_link')}</a>
        </div>
      </div>
    </section>`;
}

// ---------------- buy flow ----------------
function buy(city, q) {
  if (!CITIES[city]) return home();
  if (!order || order.city !== city) {
    order = { city, type: 'pass', qty: 1, step: 1, name: '', email: '', age: false, onsite: q.get('onsite') === '1', pay: 'card' };
  }
  const c = CITIES[city];
  const qt = quote(order.type, order.qty);
  const steps = ['step_tickets', 'step_details', 'step_pay'];

  const summary = `
    <aside class="summary" aria-live="polite">
      <h2>${cityName(city)}</h2>
      <p class="muted">${t(c.dates)}</p>
      <dl>
        <dt>${t('type_' + TYPES[order.type])} × ${order.qty}</dt><dd>${eur(qt.subtotal)}</dd>
        <dt>${t('unit_price')}</dt><dd>${eur(qt.unit)}</dd>
        ${qt.discount ? `<dt>${t('group_disc')}</dt><dd>−${eur(qt.discount)}</dd>` : ''}
        <dt class="tot">${t('total')}</dt><dd class="tot">${eur(qt.total)}</dd>
      </dl>
      ${qt.early ? `<p class="note">${t('early_applied')}</p>` : ''}
    </aside>`;

  const stepBody = [stepTickets, stepDetails, stepPay][order.step - 1](c, qt);

  app.innerHTML = `
    <div class="wrap flow">
      <div>
        ${order.onsite ? `<p class="banner">${t('onsite_banner')}</p>` : ''}
        <ol class="steps">${steps.map((s, i) => `<li ${i + 1 === order.step ? 'aria-current="step"' : ''}>${t(s)}</li>`).join('')}</ol>
        <form id="step" novalidate>${stepBody}</form>
      </div>
      ${summary}
    </div>`;
  bindStep(c, qt);
}

function stepTickets() {
  const opts = [['d1', 'day1', CITIES[order.city].days[0]], ['d2', 'day2', CITIES[order.city].days[1]], ['pass', 'pass', '']];
  return `
    <fieldset>
      <legend>${t('choose_day')}</legend>
      <div class="choice">
        ${opts.map(([v, k, d]) => `
          <input type="radio" name="type" id="t-${v}" value="${v}" ${order.type === v ? 'checked' : ''}>
          <label for="t-${v}"><strong>${t(k)}</strong><small>${d ? d.split('-').reverse().slice(0, 2).join('.') : t('p_pass')}</small><span>${eur(quote(v, 1).unit)}</span></label>`).join('')}
      </div>
    </fieldset>
    <fieldset>
      <legend>${t('quantity')}</legend>
      <div class="qty">
        <button type="button" data-q="-1" aria-label="−1">−</button>
        <output id="qty" aria-live="polite">${order.qty}</output>
        <button type="button" data-q="1" aria-label="+1">+</button>
      </div>
      <p class="muted">${t('prices_note')}</p>
    </fieldset>
    <button class="btn btn-dark" type="submit">${t('continue')}</button>`;
}

function stepDetails(c) {
  return `
    <fieldset>
      <legend>${t('step_details')}</legend>
      <div class="field"><label for="name">${t('your_name')}</label>
        <input type="text" id="name" autocomplete="name" value="${esc(order.name)}" required aria-describedby="name-err"><span class="err" id="name-err"></span></div>
      <div class="field"><label for="email">${t('your_email')}</label>
        <input type="email" id="email" autocomplete="email" autocapitalize="none" value="${esc(order.email)}" required aria-describedby="email-err"><span class="err" id="email-err"></span></div>
      <div class="check"><input type="checkbox" id="age" ${order.age ? 'checked' : ''} aria-describedby="age-err">
        <label for="age">${t('age_confirm', { age: c.minAge })}</label></div>
      <span class="err" id="age-err"></span>
    </fieldset>
    <div class="actions">
      <button class="btn btn-ghost" type="button" data-back>${t('back')}</button>
      <button class="btn btn-dark" type="submit">${t('continue')}</button>
    </div>`;
}

function stepPay(c, qt) {
  const card = order.pay === 'card';
  return `
    <fieldset>
      <legend>${t('step_pay')}</legend>
      <div class="tabs" role="tablist">
        <button type="button" role="tab" aria-selected="${card}" data-pay="card">${t('pay_card')}</button>
        <button type="button" role="tab" aria-selected="${!card}" data-pay="apple">${t('pay_apple')}</button>
      </div>
      ${card ? `
        <div class="field"><label for="cc">${t('card_number')}</label>
          <input type="text" id="cc" inputmode="numeric" autocomplete="cc-number" placeholder="4242 4242 4242 4242" aria-describedby="cc-err"><span class="err" id="cc-err"></span></div>
        <div class="row2">
          <div class="field"><label for="exp">${t('card_exp')}</label>
            <input type="text" id="exp" inputmode="numeric" autocomplete="cc-exp" placeholder="12/29" aria-describedby="exp-err"><span class="err" id="exp-err"></span></div>
          <div class="field"><label for="cvc">${t('card_cvc')}</label>
            <input type="text" id="cvc" inputmode="numeric" autocomplete="cc-csc" placeholder="123" aria-describedby="cvc-err"><span class="err" id="cvc-err"></span></div>
        </div>
        <p class="note">${t('card_hint')}</p>` : ''}
    </fieldset>
    <div class="actions">
      <button class="btn btn-ghost" type="button" data-back>${t('back')}</button>
      ${card
        ? `<button class="btn btn-dark" type="submit">${t('pay_btn', { amount: eur(qt.total) })}</button>`
        : `<button class="btn btn-apple" type="submit">${t('pay_apple')}</button>`}
    </div>`;
}

function fieldError(id, msg) {
  const el = $('#' + id);
  el.setAttribute('aria-invalid', msg ? 'true' : 'false');
  $('#' + id + '-err').textContent = msg || '';
  return !msg;
}

function bindStep(c, qt) {
  const form = $('#step');
  $$('[name=type]').forEach(r => r.addEventListener('change', () => { order.type = r.value; rerender(); }));
  $$('[data-q]').forEach(b => b.addEventListener('click', () => {
    order.qty = Math.min(50, Math.max(1, order.qty + +b.dataset.q));
    rerender(`[data-q="${b.dataset.q}"]`);
  }));
  $$('[data-back]').forEach(b => b.addEventListener('click', () => { order.step--; rerender(); }));
  $$('[data-pay]').forEach(b => b.addEventListener('click', () => { order.pay = b.dataset.pay; rerender(`[data-pay="${b.dataset.pay}"]`); }));

  // cosmetic card formatting
  $('#cc')?.addEventListener('input', e => { e.target.value = e.target.value.replace(/\D/g, '').slice(0, 19).replace(/(.{4})/g, '$1 ').trim(); });
  $('#exp')?.addEventListener('input', e => { const d = e.target.value.replace(/\D/g, '').slice(0, 4); e.target.value = d.length > 2 ? d.slice(0, 2) + '/' + d.slice(2) : d; });

  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (order.step === 1) { order.step = 2; return rerender(); }
    if (order.step === 2) {
      order.name = $('#name').value.trim();
      order.email = $('#email').value.trim();
      order.age = $('#age').checked;
      const ok = [
        fieldError('name', order.name ? '' : t('err_required')),
        fieldError('email', /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(order.email) ? '' : t('err_email')),
      ].every(Boolean);
      $('#age-err').textContent = order.age ? '' : t('err_age');
      if (!ok || !order.age) return $('[aria-invalid="true"], #age:not(:checked)')?.focus();
      order.step = 3;
      return rerender();
    }
    if (order.pay === 'card') {
      const ok = [
        fieldError('cc', luhn($('#cc').value) ? '' : t('err_card')),
        fieldError('exp', expiryOk($('#exp').value) ? '' : t('err_exp')),
        fieldError('cvc', /^\d{3,4}$/.test($('#cvc').value) ? '' : t('err_cvc')),
      ].every(Boolean);
      if (!ok) return $('[aria-invalid="true"]').focus();
      const btn = form.querySelector('[type=submit]');
      btn.disabled = true; btn.textContent = t('paying');
      await new Promise(r => setTimeout(r, 1200));
      return complete(qt);
    }
    applePaySheet(qt);
  });
}

function rerender(focusSel) {
  buy(order.city, new URLSearchParams(order.onsite ? 'onsite=1' : ''));
  (focusSel ? $(focusSel) : $('#step input, #step button'))?.focus();
}

function applePaySheet(qt) {
  const back = document.createElement('div');
  back.className = 'sheet-back';
  back.innerHTML = `
    <div class="sheet" role="dialog" aria-modal="true" aria-labelledby="ap-title">
      <h2 id="ap-title">${t('pay_apple')}</h2>
      <p class="muted">Austrian Wine Experience, ${cityName(order.city)}</p>
      <p class="tot">${eur(qt.total)}</p>
      <p class="muted">${t('apple_sheet')}</p>
      <button class="btn btn-apple" type="button" id="ap-ok">${t('apple_confirm')}</button>
      <div class="actions"><button class="btn btn-ghost btn-block" type="button" id="ap-cancel">${t('back')}</button></div>
    </div>`;
  document.body.append(back);
  const close = () => back.remove();
  $('#ap-ok', back).focus();
  $('#ap-cancel', back).addEventListener('click', close);
  back.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  $('#ap-ok', back).addEventListener('click', async e => {
    e.target.disabled = true; e.target.textContent = t('paying');
    await new Promise(r => setTimeout(r, 900));
    close();
    complete(qt);
  });
}

async function complete(qt) {
  const codes = [];
  for (let i = 0; i < order.qty; i++) codes.push(await makeTicket(order.city, order.type));
  const id = Date.now().toString(36);
  const orders = store.get('awe-orders', []);
  orders.unshift({ id, city: order.city, type: order.type, qty: order.qty, name: order.name, email: order.email, total: qt.total, codes, at: new Date().toISOString() });
  store.set('awe-orders', orders);
  order = null;
  location.hash = `#/order/${id}`;
}

// ---------------- tickets ----------------
function ticketCard(o, code, i) {
  return `
    <article class="stub ticket">
      <div class="stub-main">
        <h3>${cityName(o.city)}</h3>
        <p>${t(CITIES[o.city].dates)}</p>
        <p class="type">${t('type_' + TYPES[o.type])}</p>
        <p class="muted">${esc(o.name)}<br>${t('ticket_for', { i: i + 1, n: o.codes.length })}</p>
        <span class="age">${t('age_from', { age: CITIES[o.city].minAge + '+' })}</span>
      </div>
      <div class="stub-side">
        <div class="qr" role="img" aria-label="QR ${code}">${qrSvg(code)}</div>
        <div class="code">${code}</div>
      </div>
    </article>`;
}

function orderView(id) {
  const o = store.get('awe-orders', []).find(x => x.id === id);
  if (!o) return myTickets();
  const age = CITIES[o.city].minAge;
  app.innerHTML = `
    <div class="wrap band">
      <h1>${t('paid_title')}</h1>
      <p class="lede">${t('paid_text', { n: o.qty, city: cityName(o.city) })}</p>
      <div class="ticket-list">${o.codes.map((c, i) => ticketCard(o, c, i)).join('')}</div>
      <section class="mail" aria-label="${t('email_preview')}">
        <header>${t('email_preview')}<strong>${t('email_subject', { city: cityName(o.city) })}</strong>To: ${esc(o.email)}</header>
        <div class="body">
          <p>${t('email_body', { name: esc(o.name), n: o.qty, amount: eur(o.total), age: age + '+' })}</p>
          <p class="muted">${t('email_note')}</p>
        </div>
      </section>
    </div>`;
}

function myTickets() {
  const orders = store.get('awe-orders', []);
  app.innerHTML = `
    <div class="wrap band">
      <h1>${t('my_title')}</h1>
      ${orders.length
        ? `<div class="ticket-list">${orders.flatMap(o => o.codes.map((c, i) => ticketCard(o, c, i))).join('')}</div>`
        : `<p>${t('my_empty')}</p><a class="btn btn-dark" href="#/">${t('my_buy')}</a>`}
    </div>`;
}

// ---------------- B2B ----------------
function b2b(arg) {
  const app_ = store.get('awe-b2b', null);
  if (app_ && arg !== 'new') return b2bPending(app_);
  const types = ['t_importer', 't_retail', 't_horeca', 't_press'];
  app.innerHTML = `
    <div class="wrap band">
      <h1>${t('b2b_form_title')}</h1>
      <p class="lede">${t('b2b_form_text')}</p>
      <form id="b2b" novalidate style="max-width:40rem">
        ${[['company', 'organization'], ['reg_no', 'off'], ['country', 'country-name'], ['contact', 'name']].map(([k, ac]) => `
          <div class="field"><label for="${k}">${t(k)}</label>
            <input type="text" id="${k}" autocomplete="${ac}" required aria-describedby="${k}-err"><span class="err" id="${k}-err"></span></div>`).join('')}
        <div class="field"><label for="email">${t('your_email')}</label>
          <input type="email" id="email" autocomplete="email" autocapitalize="none" required aria-describedby="email-err"><span class="err" id="email-err"></span></div>
        <div class="field"><label for="phone">${t('phone')}</label>
          <input type="tel" id="phone" autocomplete="tel"></div>
        <div class="field"><label for="biz">${t('biz_type')}</label>
          <select id="biz">${types.map(k => `<option value="${k}">${t(k)}</option>`).join('')}</select></div>
        <fieldset>
          <legend class="label">${t('cities')}</legend>
          ${Object.keys(CITIES).map(c => `<div class="check"><input type="checkbox" id="c-${c}" value="${c}" checked><label for="c-${c}">${cityName(c)}</label></div>`).join('')}
        </fieldset>
        <button class="btn btn-dark" type="submit">${t('submit_b2b')}</button>
      </form>
    </div>`;

  $('#b2b').addEventListener('submit', e => {
    e.preventDefault();
    const v = id => $('#' + id).value.trim();
    const ok = ['company', 'reg_no', 'country', 'contact'].map(k => fieldError(k, v(k) ? '' : t('err_required')))
      .concat(fieldError('email', /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v('email')) ? '' : t('err_email')))
      .every(Boolean);
    if (!ok) return $('[aria-invalid="true"]').focus();
    const data = { company: v('company'), reg_no: v('reg_no'), country: v('country'), contact: v('contact'), email: v('email'), phone: v('phone'), biz: v('biz'),
      cities: $$('[id^="c-"]:checked').map(x => x.value), status: 'pending', at: new Date().toISOString() };
    store.set('awe-b2b', data);
    if (location.hash === '#/b2b') render(); else location.hash = '#/b2b';
  });
}

function b2bPending(a) {
  const cities = a.cities.map(cityName).join(', ');
  app.innerHTML = `
    <div class="wrap band">
      <h1>${t('pending_title')}</h1>
      <p><span class="status">${t('pending_status')}</span></p>
      <p class="lede">${t('pending_text', { company: esc(a.company), cities })}</p>
      <section class="mail" aria-label="${t('email_preview')}">
        <header>${t('email_preview')}<strong>${t('b2b_email_subject')}</strong>To: ${esc(a.email)}</header>
        <div class="body"><p>${t('b2b_email_body', { contact: esc(a.contact), company: esc(a.company) })}</p><p class="muted">${t('email_note')}</p></div>
      </section>
      <div class="actions"><a class="btn btn-ghost" href="#/b2b/new">${t('new_application')}</a></div>
    </div>`;
}

// ---------------- entrance scanner ----------------
const gate = store.get('awe-gate', { city: 'nyc', day: 0 });
let busy = false;

function scan() {
  app.innerHTML = `
    <div class="wrap scan">
      <div>
        <h1>${t('scan_title')}</h1>
        <p>${t('scan_text')}</p>
        <div class="row2">
          <div class="field"><label for="g-city">${t('scan_city')}</label>
            <select id="g-city">${Object.keys(CITIES).map(c => `<option value="${c}" ${gate.city === c ? 'selected' : ''}>${cityName(c)}</option>`).join('')}</select></div>
          <div class="field"><label for="g-day">${t('scan_day')}</label>
            <select id="g-day">${CITIES[gate.city].days.map((d, i) => `<option value="${i}" ${gate.day === i ? 'selected' : ''}>${t('day' + (i + 1))}, ${d.split('-').reverse().join('.')}</option>`).join('')}</select></div>
        </div>
        <div id="reader"></div>
        <div class="actions">
          <button class="btn btn-dark" type="button" id="cam">${t('scan_start')}</button>
        </div>
        <p class="err" id="cam-err" role="alert"></p>
        <form id="manual" class="field" novalidate>
          <label for="code">${t('scan_manual')}</label>
          <input type="text" id="code" autocapitalize="characters" autocorrect="off" spellcheck="false" placeholder="AWE-N-P-XXXXXX-XXXXXXXX" enterkeyhint="go">
          <button class="btn btn-ghost" type="submit">${t('scan_check')}</button>
        </form>
      </div>
      <div id="result" aria-live="assertive"></div>
    </div>`;

  $('#g-city').addEventListener('change', e => { gate.city = e.target.value; gate.day = 0; store.set('awe-gate', gate); scan(); });
  $('#g-day').addEventListener('change', e => { gate.day = +e.target.value; store.set('awe-gate', gate); });
  $('#manual').addEventListener('submit', e => { e.preventDefault(); handleCode($('#code').value); });
  $('#cam').addEventListener('click', toggleCamera);
}

async function toggleCamera() {
  const btn = $('#cam');
  if (scanner) {
    try { await scanner.stop(); } catch {}
    scanner = null; btn.textContent = t('scan_start');
    return;
  }
  $('#cam-err').textContent = '';
  try {
    scanner = new Html5Qrcode('reader');
    await scanner.start({ facingMode: 'environment' }, { fps: 10, qrbox: { width: 240, height: 240 } }, text => handleCode(text));
    btn.textContent = t('scan_stop');
  } catch {
    scanner = null;
    $('#cam-err').textContent = t('scan_cam_err');
  }
}

async function handleCode(raw) {
  if (busy || !raw.trim()) return;
  busy = true;
  const r = await checkAtGate(raw, gate.city, gate.day);
  const box = $('#result');
  if (!box) { busy = false; return; }
  const age = CITIES[gate.city].minAge;

  if (r.status === 'valid') {
    box.innerHTML = `
      <div class="result ok">
        <h2>${t('res_valid')}</h2>
        <p>${cityName(r.ticket.city)}, ${t('type_' + TYPES[r.ticket.type])}<br><small>${r.ticket.code}</small></p>
        <p class="age-box">${t('age_check', { age })}</p>
        <div class="actions">
          <button class="btn btn-ok" type="button" id="admit">${t('admit')}</button>
          <button class="btn btn-ghost" type="button" id="refuse">${t('refuse')}</button>
        </div>
      </div>`;
    $('#admit').focus();
    $('#admit').addEventListener('click', () => { markUsed(r.ticket, gate.day); done(t('admitted'), 'ok'); });
    $('#refuse').addEventListener('click', () => done(t('refused'), 'bad'));
    return; // stays busy until staff decides
  }

  const reason = {
    used: `${t('res_used')}<br><small>${t('res_used_at', { time: new Date(r.at).toLocaleTimeString() })}</small>`,
    invalid: t('res_invalid'),
    wrong_city: t('res_wrong_city', { city: r.ticket && cityName(r.ticket.city) }),
    wrong_day: t('res_wrong_day'),
  }[r.status];
  done(reason, 'bad');
}

function done(msg, kind) {
  $('#result').innerHTML = `
    <div class="result ${kind}">
      <h2>${msg}</h2>
      <div class="actions"><button class="btn btn-ghost" type="button" id="next">${t('next_guest')}</button></div>
    </div>`;
  $('#next').focus();
  $('#next').addEventListener('click', () => { $('#result').innerHTML = ''; $('#code').value = ''; busy = false; });
}

// ---------------- on-site poster ----------------
function poster(city = 'nyc') {
  if (!CITIES[city]) city = 'nyc';
  const url = location.href.split('#')[0] + `#/buy/${city}?onsite=1`;
  app.innerHTML = `
    <div class="wrap poster">
      <h1>${t('poster_title')}</h1>
      <p class="lede">${cityName(city)}, ${t(CITIES[city].dates)}</p>
      <div class="qr">${qrSvg(url)}</div>
      <p>${t('poster_text')}</p>
      <p class="muted">${t('age_from', { age: CITIES[city].minAge + '+' })}</p>
      <div class="actions no-print" style="justify-content:center">
        ${Object.keys(CITIES).map(c => `<a class="btn btn-ghost" href="#/poster/${c}">${cityName(c)}</a>`).join('')}
        <button class="btn btn-dark" type="button" onclick="print()">${t('print')}</button>
      </div>
    </div>`;
}

setLang(lang);
render();
