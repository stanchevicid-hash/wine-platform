// Fictional sample data for the demo. No real wineries, people or venues.

export const CITIES = {
  sha: { id: 'sha', code: 'SHA', cur: 'CNY', minAge: 18, days: ['2027-04-27', '2027-04-28'], earlyUntil: '2027-03-26', venue: 'Riverside Festival Park' },
  nyc: { id: 'nyc', code: 'NYC', cur: 'USD', minAge: 21, days: ['2027-05-27', '2027-05-28'], earlyUntil: '2027-04-26', venue: 'Hudson Riverside Lawn' },
};
export const SALES_START = '2027-03-05';
export const RATES = { EUR: 1, CNY: 7.8, USD: 1.08 }; // fixed demo exchange rates
export const PRICES = { day: { full: 3500, early: 2800 }, pass: { full: 6000, early: 4900 } }; // EUR cents
export const GROUP_MIN = 10;
export const GROUP_OFF = 0.15;
export const FEE = 0.05; // platform fee on wine sales
export const CAPACITY = 1500; // visitors per festival day
// Tickets sold before the demo starts (sample numbers): day 1, day 2, 2-day pass, B2B trade.
export const SEED_TICKETS = { sha: { d1: 860, d2: 1095, pass: 290, b2b: 214 }, nyc: { d1: 640, d2: 700, pass: 310, b2b: 231 } };

export const REGIONS = {
  wachau: { en: 'Wachau', zh: '瓦豪' },
  kamptal: { en: 'Kamptal', zh: '坎普谷' },
  kremstal: { en: 'Kremstal', zh: '克雷姆斯谷' },
  traisental: { en: 'Traisental', zh: '特赖森谷' },
  wagram: { en: 'Wagram', zh: '瓦格拉姆' },
  weinviertel: { en: 'Weinviertel', zh: '威非尔特' },
  carnuntum: { en: 'Carnuntum', zh: '卡农顿' },
  thermen: { en: 'Thermenregion', zh: '温泉区' },
  wien: { en: 'Wien', zh: '维也纳' },
  neusiedl: { en: 'Neusiedlersee', zh: '新锡德尔湖' },
  leithaberg: { en: 'Leithaberg', zh: '莱塔山' },
  mittelburgenland: { en: 'Mittelburgenland', zh: '中布尔根兰' },
  eisenberg: { en: 'Eisenberg', zh: '艾森贝格' },
  suedsteiermark: { en: 'Südsteiermark', zh: '南施泰尔马克' },
  weststeiermark: { en: 'Weststeiermark', zh: '西施泰尔马克' },
  vulkanland: { en: 'Vulkanland Steiermark', zh: '施泰尔马克火山区' },
};

export const GRAPES = {
  gv: { name: 'Grüner Veltliner', zh: '绿维特利纳' },
  ri: { name: 'Riesling', zh: '雷司令' },
  bf: { name: 'Blaufränkisch', zh: '蓝佛朗克' },
  zw: { name: 'Zweigelt', zh: '茨威格' },
  sl: { name: 'St. Laurent', zh: '圣罗兰' },
  gm: { name: 'Gelber Muskateller', zh: '黄穆斯卡特' },
  wr: { name: 'Welschriesling', zh: '威尔士雷司令' },
  sb: { name: 'Sauvignon Blanc', zh: '长相思' },
  ch: { name: 'Chardonnay', zh: '霞多丽' },
  pn: { name: 'Pinot Noir', zh: '黑皮诺' },
  pb: { name: 'Weißburgunder', zh: '白皮诺' },
  gs: { name: 'Wiener Gemischter Satz', zh: '维也纳混酿' },
  bw: { name: 'Blauer Wildbacher', zh: '蓝威德巴赫' },
};

export const COLOURS = ['white', 'red', 'rose', 'sparkling', 'sweet'];

// Taste notes per grape: [en, zh]
const NOTES = {
  gv: [['Green apple, white pepper and a crisp, mineral finish.', '青苹果与白胡椒香气，收尾清爽带矿物感。'], ['Pear and lentil spice, creamy texture, long finish.', '梨子与扁豆香料气息，口感圆润，余味悠长。']],
  ri: [['Apricot, lime zest and racy acidity from stony soils.', '杏子与青柠皮香气，石质土壤带来活泼酸度。'], ['White peach and wet stone, dry and precise.', '白桃与湿石气息，干型而精准。']],
  bf: [['Dark cherry, blackberry and a peppery, firm structure.', '黑樱桃与黑莓风味，带胡椒感，结构紧实。'], ['Blueberry, graphite and fine, grippy tannins.', '蓝莓与石墨气息，单宁细致有抓力。']],
  zw: [['Sour cherry and violets, juicy and easy to drink.', '酸樱桃与紫罗兰香气，多汁易饮。'], ['Red berries and a soft, round finish.', '红色浆果风味，收尾柔和圆润。']],
  sl: [['Black cherry and forest floor, silky tannins.', '黑樱桃与林地气息，单宁丝滑。']],
  gm: [['Elderflower, grape and lemon balm, light and dry.', '接骨木花、葡萄与香蜂草香气，轻盈干爽。']],
  wr: [['Green apple and citrus, fresh and light.', '青苹果与柑橘风味，清新轻盈。'], ['Honey, dried apricot and bright acidity.', '蜂蜜与杏干风味，酸度明亮。']],
  sb: [['Gooseberry, elderflower and a salty, chalky finish.', '醋栗与接骨木花香气，收尾带咸鲜与白垩感。']],
  ch: [['Hazelnut, lemon and a gentle touch of oak.', '榛子与柠檬风味，带一丝橡木气息。']],
  pn: [['Raspberry, rose petal and fine, silky tannins.', '覆盆子与玫瑰花瓣气息，单宁细腻丝滑。']],
  pb: [['Almond, pear and a soft, creamy texture.', '杏仁与梨子风味，口感柔和细腻。']],
  gs: [['Field blend of white grapes: citrus, herbs and spice.', '多品种白葡萄混酿：柑橘、草本与香料。']],
  bw: [['Strawberry and redcurrant, bright and tangy.', '草莓与红醋栗风味，明快爽口。']],
};
const SPARKLING_NOTE = ['Fine bubbles, green apple and brioche.', '气泡细腻，青苹果与烤面包香气。'];
const SWEET_NOTE = ['Honey, candied orange and a long, sweet finish.', '蜂蜜与蜜饯橙风味，甜美余韵悠长。'];

// [winery name, region]: fictional names in Austrian style
const WINERY_LIST = [
  ['Weingut Donauhang', 'wachau'], ['Weingut Steinterrassen', 'kamptal'], ['Weingut Seewinkel', 'neusiedl'],
  ['Weingut Lössberg', 'kremstal'], ['Weingut Hügelreich', 'weinviertel'], ['Weingut Rosenhang', 'leithaberg'],
  ['Weingut Kalkstein', 'thermen'], ['Weingut Schilcherhof', 'weststeiermark'], ['Weingut Vulkanblick', 'vulkanland'],
  ['Weingut Sausalhöhe', 'suedsteiermark'], ['Weingut Nussgarten', 'wien'], ['Weingut Mittelhof', 'mittelburgenland'],
  ['Weingut Eisenkogel', 'eisenberg'], ['Weingut Traisenblick', 'traisental'], ['Weingut Wagramkante', 'wagram'],
  ['Weingut Römerfeld', 'carnuntum'], ['Weingut Seebucht', 'neusiedl'], ['Weingut Donaugraben', 'wachau'],
  ['Weingut Kampblick', 'kamptal'], ['Weingut Pannonhof', 'neusiedl'], ['Weingut Kellergassl', 'weinviertel'],
  ['Weingut Opokberg', 'suedsteiermark'], ['Weingut Föhrenhain', 'thermen'], ['Weingut Goldterrasse', 'kremstal'],
  ['Weingut Bisamblick', 'wien'], ['Weingut Sonnleiten', 'wagram'],
];

// Region → grape pool [grape, colour]
const POOLS = {
  white_n: [['gv', 'white'], ['ri', 'white'], ['gm', 'white'], ['zw', 'rose'], ['gv', 'sparkling'], ['ri', 'sweet']],
  weinviertel: [['gv', 'white'], ['wr', 'white'], ['zw', 'red'], ['gv', 'sparkling'], ['ri', 'white'], ['zw', 'rose']],
  lake: [['zw', 'red'], ['bf', 'red'], ['sl', 'red'], ['wr', 'sweet'], ['zw', 'rose'], ['ch', 'white']],
  red: [['bf', 'red'], ['ch', 'white'], ['pn', 'red'], ['zw', 'red'], ['bf', 'rose'], ['pb', 'white']],
  thermen: [['pb', 'white'], ['sl', 'red'], ['pn', 'red'], ['ch', 'sparkling'], ['zw', 'red'], ['ri', 'white']],
  styria: [['sb', 'white'], ['gm', 'white'], ['wr', 'white'], ['bw', 'rose'], ['ch', 'white'], ['sb', 'sparkling']],
  wien: [['gs', 'white'], ['ri', 'white'], ['pn', 'red'], ['gv', 'white'], ['zw', 'rose'], ['gs', 'sparkling']],
};
const REGION_POOL = {
  wachau: 'white_n', kamptal: 'white_n', kremstal: 'white_n', traisental: 'white_n', wagram: 'white_n',
  weinviertel: 'weinviertel', carnuntum: 'red', neusiedl: 'lake', leithaberg: 'red', mittelburgenland: 'red',
  eisenberg: 'red', thermen: 'thermen', suedsteiermark: 'styria', weststeiermark: 'styria', vulkanland: 'styria', wien: 'wien',
};
const STYLES = {
  white: ['Klassik', 'Ried Hochrain', 'Alte Reben', 'Reserve', 'Steinterrassen', 'Selection'],
  red: ['Klassik', 'Reserve', 'Ried Kogel', 'Alte Reben'],
  rose: ['Rosé'], sparkling: ['Sekt Brut', 'Sekt Reserve'], sweet: ['Beerenauslese', 'Eiswein'],
};
const SOILS = [['loess', '黄土'], ['granite', '花岗岩'], ['limestone', '石灰岩'], ['slate', '板岩'], ['volcanic', '火山岩'], ['gravel', '砾石']];

export function rng(seed) { // mulberry32: deterministic sample data
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const WINERIES = [];
export const WINES = [];
WINERY_LIST.forEach(([name, region], i) => {
  const r = rng(1000 + i);
  const id = 'wy' + (i + 1);
  const since = 1890 + Math.floor(r() * 120);
  const ha = 6 + Math.floor(r() * 30);
  const [soilEn, soilZh] = SOILS[i % SOILS.length];
  const slug = name.replace('Weingut ', '').toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/[^a-z]/g, '');
  WINERIES.push({
    id, name, region,
    story: {
      en: `Family estate since ${since}, farming ${ha} hectares on ${soilEn} soils. Small batches, picked by hand.`,
      zh: `自${since}年起的家族酒庄，在${soilZh}土壤上种植${ha}公顷葡萄园，小批量手工采收。`,
    },
    email: `${slug}@example.com`,
    web: `www.${slug}.example.com`,
    booth: { sha: i + 1, nyc: ((i * 7) % 26) + 1 },
  });
  const pool = POOLS[REGION_POOL[region]];
  const count = 3 + (i % 4);
  const used = {};
  for (let k = 0; k < count; k++) {
    const [g, colour] = pool[(k + i) % pool.length];
    const styles = STYLES[colour];
    const sIdx = (used[colour] = (used[colour] ?? -1) + 1) % styles.length;
    const notes = colour === 'sparkling' ? SPARKLING_NOTE : colour === 'sweet' ? SWEET_NOTE : NOTES[g][(i + k) % NOTES[g].length];
    const bottle = colour === 'sweet' ? 3800 + Math.floor(r() * 10) * 100 : 2200 + Math.floor(r() * 27) * 100;
    WINES.push({
      id: `${id}-${k + 1}`, wineryId: id,
      name: `${GRAPES[g].name} ${styles[sIdx]}`,
      grape: g, colour,
      vintage: colour === 'sparkling' ? 2021 : 2020 + Math.floor(r() * 5),
      abv: colour === 'sweet' ? 10.5 : colour === 'red' ? 13 + Math.floor(r() * 3) * 0.5 : 11.5 + Math.floor(r() * 3) * 0.5,
      glass: 500 + Math.floor(r() * 9) * 50,
      bottle,
      notes: { en: notes[0], zh: notes[1] },
      soldOut: i === 2 && k === 1, // one sample "sold out" wine
      hidden: false,
    });
  }
});

// Programme per city and day. Masterclasses have 20 seats; `taken` = seats booked before the demo.
const PROGRAMME = [
  { t: '11:00', end: '11:30', kind: 'opening', en: 'Opening toast with the Austrian wine growers', zh: '与奥地利酿酒师共同开幕祝酒' },
  { t: '12:00', end: '13:00', kind: 'masterclass', en: 'Masterclass: Grüner Veltliner from Wachau to Weinviertel', zh: '大师课：从瓦豪到威非尔特的绿维特利纳', host: 'Sommelier Clara Wendt', taken: 14 },
  { t: '13:00', end: '17:00', kind: 'b2b', en: 'B2B Networking Lounge open (trade visitors)', zh: 'B2B 商务洽谈区开放（贸易观众）' },
  { t: '14:00', end: '14:45', kind: 'music', en: 'Live music: string trio from Vienna', zh: '现场音乐：维也纳弦乐三重奏' },
  { t: '15:00', end: '16:00', kind: 'masterclass', en: 'Masterclass: Blaufränkisch, Austria’s red', zh: '大师课：蓝佛朗克，奥地利之红', host: 'Sommelier Jonas Brandl', taken: 20 },
  { t: '16:15', end: '16:45', kind: 'talk', en: 'Talk: Austrian wine and food pairing', zh: '讲座：奥地利葡萄酒与美食搭配' },
  { t: '17:00', end: '18:00', kind: 'masterclass', en: 'Masterclass: Sweet wines of the Seewinkel', zh: '大师课：塞温克尔甜酒', host: 'Sommelier Mira Holzer', taken: 9 },
  { t: '18:30', end: '19:30', kind: 'music', en: 'Live music: Alpine jazz quartet', zh: '现场音乐：阿尔卑斯爵士四重奏' },
  { t: '20:00', end: '20:15', kind: 'closing', en: 'Closing toast', zh: '闭幕祝酒' },
];
export const SCHEDULE = [];
for (const c of Object.values(CITIES)) {
  c.days.forEach((day, di) => PROGRAMME.forEach((p, k) => SCHEDULE.push({
    id: `${c.id}-${di + 1}-${k + 1}`, city: c.id, day, ...p,
    taken: p.kind === 'masterclass' ? Math.max(0, p.taken - di * 3) : undefined,
  })));
}
export const SEATS = 20;

// Festival map (SVG units). Booth n: rows of 13.
export function boothPos(n) {
  const row = n <= 13 ? 0 : 1, col = (n - 1) % 13;
  return { x: 140 + col * 56, y: row ? 330 : 150, w: 46, h: 46 };
}
export const MAP_ZONES = [
  { key: 'map_food', x: 20, y: 120, w: 90, h: 120 },
  { key: 'map_toilets', x: 20, y: 260, w: 90, h: 70 },
  { key: 'map_firstaid', x: 20, y: 345, w: 90, h: 60 },
  { key: 'map_lounge', x: 885, y: 120, w: 190, h: 120, accent: true },
  { key: 'map_tent', x: 885, y: 260, w: 190, h: 145, accent: true },
  { key: 'map_entrance', x: 40, y: 480, w: 200, h: 60, entrance: true },
  { key: 'map_exitdesk', x: 830, y: 480, w: 245, h: 60, accent: true },
];

// Sample B2B requests waiting for approval
export const SEED_B2B = [
  { id: 'B-SEED1', company: 'Harbour Fine Wines Ltd.', name: 'Grace Lin', role: 'importer', country: 'China', email: 'grace@example.com', city: 'sha', status: 'pending' },
  { id: 'B-SEED2', company: 'Empire Table Group', name: 'Daniel Ortiz', role: 'horeca', country: 'USA', email: 'daniel@example.com', city: 'nyc', status: 'pending' },
  { id: 'B-SEED3', company: 'Bund Cellar Distribution', name: 'Chen Hao', role: 'distributor', country: 'China', email: 'chen@example.com', city: 'sha', status: 'approved' },
];

// ~600 sample wine orders per city over the two festival days (deterministic).
let history;
export function salesHistory() {
  if (history) return history;
  history = [];
  for (const c of Object.values(CITIES)) {
    const r = rng(c.id === 'sha' ? 77 : 99);
    const hours = [11, 12, 13, 13, 14, 14, 15, 15, 15, 16, 16, 17, 17, 18, 18, 19, 20, 21];
    for (let n = 0; n < 600; n++) {
      const wy = WINERIES[Math.floor(r() * WINERIES.length)];
      const wines = WINES.filter(w => w.wineryId === wy.id);
      const w = wines[Math.floor(r() * wines.length)];
      const mode = r() < 0.75 ? 'glass' : 'bottle';
      const qty = 1 + Math.floor(r() * (mode === 'glass' ? 3 : 2));
      history.push({
        id: `S${c.id}${n}`, city: c.id, day: c.days[r() < 0.48 ? 0 : 1], hour: hours[Math.floor(r() * hours.length)],
        wineryId: wy.id, wineId: w.id, mode, qty, cents: qty * w[mode], sample: true,
      });
    }
  }
  return history;
}
