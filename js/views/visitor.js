// Home and city pages (PB-01, PB-04).
import * as S from '../store.js';
import { CITIES, GROUP_MIN, WINERIES, SALES_START } from '../data/seed.js';
import { t, money, fmtDate, cityName, regionName, curNote } from '../i18n.js';
import { label, sample, logo, skyline } from '../ui.js';

function availTags(city) {
  return S.availability(city).map((a, i) => `<span class="tag ${a.few ? 'warn' : 'ok'}">${t('day_n', { n: i + 1 })}: ${a.few ? t('few_left') : t('available')}</span>`).join(' ');
}

function cityCard(c) {
  const city = CITIES[c], q = S.quote(c, 'd1', 1);
  return `<article class="stub city-card">
    <div class="stub-main">
      <h3>${cityName(c)}</h3>
      <p class="big-date">${fmtDate(city.days[0])} – ${fmtDate(city.days[1])}</p>
      <p>${city.venue} · ${t('min_age', { n: city.minAge })}</p>
      <p class="tags">${availTags(c)}</p>
    </div>
    <div class="stub-side">
      <p class="small">${t('from')}</p>
      <p class="price">${money(q.unit, c)}</p>
      ${q.early ? `<p class="small">${t('early_bird')}</p>` : ''}
      <a class="btn" href="#/buy/${c}">${t('buy_tickets')}</a>
      <a class="link" href="#/city/${c}">${t('city_page')}</a>
    </div></article>`;
}

export function home() {
  const steps = ['step1', 'step2', 'step3', 'step4', 'step5', 'step6'];
  return `
  <section class="hero dark">
    <div class="wrap hero-grid">
      <div>
        <p class="label">${t('hero_label')}</p>
        <h1>${t('hero_title')}</h1>
        <p class="lead">${t('hero_text')}</p>
        <div class="row"><a class="btn" href="#/city/sha">${cityName('sha')}</a><a class="btn btn-outline" href="#/city/nyc">${cityName('nyc')}</a></div>
      </div>
      <div class="hero-art">${logo('hero-logo')}</div>
    </div>
  </section>
  <section class="wrap page">
    ${label('home_cities_label')}
    <h2>${t('home_cities')}</h2>
    <div class="cards2">${cityCard('sha')}${cityCard('nyc')}</div>
    ${curNote('sha')}
  </section>
  <section class="band dark">
    <div class="wrap">
      ${label('how_label')}
      <h2>${t('how_title')}</h2>
      <ol class="journey">${steps.map((s, i) => `<li><span class="step-no">${i + 1}</span><h3>${t(s)}</h3><p>${t(s + '_text')}</p></li>`).join('')}</ol>
    </div>
  </section>
  <section class="wrap page split">
    <div>${label('trade_label')}<h2>${t('b2b_teaser')}</h2><p>${t('b2b_teaser_text')}</p></div>
    <div class="row"><a class="btn" href="#/b2b">${t('b2b_register')}</a></div>
  </section>`;
}

export function city({ city: c }) {
  const city = CITIES[c];
  if (!city) return `<section class="wrap page"><h1>${t('notfound')}</h1></section>`;
  S.settings().city !== c && setTimeout(() => S.setSetting('city', c));
  const types = [['d1', t('day_n', { n: 1 }), fmtDate(city.days[0])], ['d2', t('day_n', { n: 2 }), fmtDate(city.days[1])], ['pass', t('pass'), t('both_days')]];
  const rows = types.map(([k, name, when]) => {
    const q = S.quote(c, k, 1);
    return `<tr><th scope="row">${name}<br><span class="small">${when}</span></th>
      <td>${q.early ? `<strong>${money(q.unit, c)}</strong> <s class="small">${money(q.full, c)}</s>` : `<strong>${money(q.unit, c)}</strong>`}</td></tr>`;
  }).join('');
  const av = S.availability(c);
  return `
  <section class="hero dark city-hero">
    <div class="wrap">
      <p class="label">${t('festival_label')}</p>
      <h1>${cityName(c)}</h1>
      <p class="lead">${fmtDate(city.days[0])} – ${fmtDate(city.days[1])} · ${city.venue}</p>
      <p>${t('min_age_long', { n: city.minAge })}</p>
      <div class="row"><a class="btn" href="#/buy/${c}">${t('buy_tickets')}</a>${S.has(2) ? `<a class="btn btn-outline" href="#/map/${c}">${t('map')}</a>` : ''}${S.has(3) ? `<a class="btn btn-outline" href="#/schedule/${c}">${t('schedule')}</a>` : ''}</div>
    </div>
    ${skyline(c)}
  </section>
  <section class="wrap page cols">
    <div>
      ${label('prices_label')}
      <h2>${t('prices')}</h2>
      <table class="table"><tbody>${rows}</tbody></table>
      <p class="small">${S.isEarly(c) ? t('early_until', { date: fmtDate(city.earlyUntil) }) : t('early_over')} ${t('group_hint', { n: GROUP_MIN })}</p>
      <p class="small">${t('sales_start', { date: fmtDate(SALES_START) })}</p>
      ${curNote(c)}
    </div>
    <div>
      ${label('avail_label')}
      <h2>${t('availability')}</h2>
      <ul class="plain">${av.map((a, i) => `<li class="row between"><span>${t('day_n', { n: i + 1 })} · ${fmtDate(city.days[i])}</span><span class="tag ${a.few ? 'warn' : 'ok'}">${a.few ? t('few_left') : t('available')}</span></li>`).join('')}</ul>
      <p class="small">${t('ticket_one_per_person')}</p>
    </div>
  </section>
  ${S.has(2) ? `<section class="wrap page">
    ${label('wineries_label')}
    <h2>${t('wineries_title', { n: WINERIES.length })}</h2>
    <ul class="booth-list">${[...WINERIES].sort((a, b) => a.booth[c] - b.booth[c]).map(w => `<li><a href="#/booth/${S.boothId(c, w.booth[c])}"><span class="booth-no">${w.booth[c]}</span><span>${w.name}<br><span class="small">${regionName(w.region)}</span></span></a></li>`).join('')}</ul>
    ${sample()}
  </section>` : ''}`;
}
