// Scanner panel: camera, scan from photo, or type the code. The demo never depends on the camera.
import { t } from './i18n.js';

let libP;
function loadLib() {
  return (libP ||= new Promise((res, rej) => {
    if (window.Html5Qrcode) return res();
    const s = Object.assign(document.createElement('script'), { src: 'js/vendor/html5-qrcode.min.js' });
    s.onload = res;
    s.onerror = () => { libP = null; rej(new Error('scanner library failed to load')); };
    document.head.append(s);
  }));
}

let n = 0;
// onCode(text) runs once per code; call scanner.resume() to accept the next one.
export function mountScanner(el, { onCode, placeholder = 'T-SHA-1-7K2Q9-X4TZ' }) {
  const id = `cam${++n}`;
  el.innerHTML = `
    <div class="scanner">
      <div class="cam" id="${id}" hidden></div>
      <div class="scan-actions">
        <button type="button" class="btn" data-cam>${t('scan_camera')}</button>
        <label class="btn btn-ghost file-btn">${t('scan_photo')}<input type="file" accept="image/*" data-photo></label>
      </div>
      <p class="scan-msg small" role="status" data-msg></p>
      <form class="manual" data-manual>
        <label for="${id}-code">${t('scan_manual')}</label>
        <div class="row">
          <input id="${id}-code" name="code" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="${placeholder}" required>
          <button class="btn btn-ghost">${t('scan_check')}</button>
        </div>
      </form>
      <div id="${id}-file" hidden></div>
    </div>`;
  const $ = s => el.querySelector(s);
  const msg = m => { $('[data-msg]').textContent = m; };
  let cam = null, paused = false;

  const handle = text => {
    if (paused || !text) return;
    paused = true;
    msg('');
    onCode(String(text).trim());
  };

  $('[data-cam]').addEventListener('click', async () => {
    if (cam?.isScanning) { await stop(); return; }
    msg(t('scan_starting'));
    try {
      await loadLib();
      $('#' + id).hidden = false;
      cam = new window.Html5Qrcode(id, { verbose: false });
      await cam.start({ facingMode: 'environment' }, { fps: 10, qrbox: { width: 240, height: 240 } }, handle, () => {});
      $('[data-cam]').textContent = t('scan_stop');
      msg(t('scan_pointing'));
    } catch {
      $('#' + id).hidden = true;
      cam = null;
      msg(t('scan_nocam'));
    }
  });

  $('[data-photo]').addEventListener('change', async e => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    msg(t('scan_reading'));
    try {
      await loadLib();
      const reader = new window.Html5Qrcode(id + '-file', { verbose: false });
      const text = await reader.scanFile(file, false);
      reader.clear();
      handle(text);
    } catch { msg(t('scan_nophoto')); }
  });

  $('[data-manual]').addEventListener('submit', e => {
    e.preventDefault();
    const input = e.target.code;
    handle(input.value);
    input.value = '';
  });

  async function stop() {
    if (cam) { try { if (cam.isScanning) await cam.stop(); cam.clear(); } catch { /* already stopped */ } }
    cam = null;
    const camEl = el.querySelector('#' + id);
    if (camEl) camEl.hidden = true;
    const b = el.querySelector('[data-cam]');
    if (b) b.textContent = t('scan_camera');
  }
  return { resume() { paused = false; }, stop };
}
