(function () {
'use strict';
const OT = window.OT = { plans: [], addPlan(p) { OT.plans.push(p); } };

/* ---------- גימטריה ---------- */
const U = ['', 'א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ז', 'ח', 'ט'];
const T = ['', 'י', 'כ', 'ל', 'מ', 'נ', 'ס', 'ע', 'פ', 'צ'];
const H = ['', 'ק', 'ר', 'ש', 'ת'];
OT.gem = n => {
  n = Math.max(0, Math.floor(Number(n) || 0));
  let s = '';
  while (n >= 400) { s += 'ת'; n -= 400; }
  s += H[Math.floor(n / 100)]; n %= 100;
  if (n === 15) return s + 'טו';
  if (n === 16) return s + 'טז';
  return s + T[Math.floor(n / 10)] + U[n % 10];
};
OT.gq = n => {
  const s = OT.gem(n);
  return s.length > 1 ? s.slice(0, -1) + '״' + s.slice(-1) : s + '׳';
};

/* ---------- עזרים ---------- */
const O = window.Otzaria;
const call = async (m, p) => {
  try { return O ? await O.call(m, p || {}) : { success: false }; }
  catch (e) { return { success: false }; }
};
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'
}[c]));

/* ---------- תאריכים (תמיד בצהריים, נגד בעיות שעון קיץ) ---------- */
const D = (y, m, d) => new Date(y, m, d, 12);
const add = (d, n) => D(d.getFullYear(), d.getMonth(), d.getDate() + n);
const iso = s => { const [a, b, c] = String(s).split('-').map(Number); return D(a, b - 1, c); };
const isoStr = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const diff = (a, b) => Math.round((a - b) / 864e5);
const today = () => { const n = new Date(); return D(n.getFullYear(), n.getMonth(), n.getDate()); };
const fmt = (l, o) => new Intl.DateTimeFormat(l, o);

const hPartsEn = fmt('en-u-ca-hebrew', { day: 'numeric', month: 'long', year: 'numeric' });
const hMon = fmt('he-u-ca-hebrew', { month: 'long' });

function hp(d) {
  const o = {};
  for (const p of hPartsEn.formatToParts(d)) o[p.type] = p.value;
  const year = +(o.year || o.relatedYear);
  const monthName = o.month;
  return {
    day: +o.day,
    year,
    monthName,
    key: monthName + '|' + year
  };
}

const hShortF = d => OT.gq(hp(d).day) + ' ב' + hMon.format(d);
const hYear = d => OT.gq(hp(d).year % 1000);
const hLong = { format: d => hShortF(d) + ' ' + hYear(d) };
const hShort = { format: hShortF };
const hMonth = { format: d => hMon.format(d) + ' ' + hYear(d) };
const hDay = { format: d => OT.gq(hp(d).day) };
const wLong = fmt('he', { weekday: 'long' });
const wShort = fmt('he', { weekday: 'short' });
const gMonth = fmt('he', { month: 'long', year: 'numeric' });

/* מיפוי שמות חודשים עבריים (בכתיב מלא/חסר/אדר א' ו-ב') */
const HEB_MONTH_ALIASES = {
  'תשרי': ['Tishri'],
  'חשון': ['Cheshvan', 'Heshvan'],
  'חשוון': ['Cheshvan', 'Heshvan'],
  'כסלו': ['Kislev'],
  'טבת': ['Tevet'],
  'שבט': ['Shevat'],
  'אדר': ['Adar', 'Adar II'],
  'אדר א': ['Adar I'],
  'אדר א׳': ['Adar I'],
  'אדר ב': ['Adar II'],
  'אדר ב׳': ['Adar II'],
  'ניסן': ['Nisan'],
  'אייר': ['Iyar'],
  'סיון': ['Sivan'],
  'סיוון': ['Sivan'],
  'תמוז': ['Tamuz', 'Tammuz'],
  'אב': ['Av'],
  'אלול': ['Elul']
};

/* בניית אינדקס תאריכים עבריים לשנה עברית נתונה (למשל 5787 עבור תשפ"ז) */
function buildHebrewYearMap(hebrewYear) {
  const map = new Map();
  let cur = D(2020, 0, 1);
  while (hp(cur).year < hebrewYear) cur = add(cur, 15);
  while (hp(cur).year > hebrewYear) cur = add(cur, -15);
  while (hp(cur).year === hebrewYear) cur = add(cur, -1);
  cur = add(cur, 1);

  while (hp(cur).year === hebrewYear) {
    const info = hp(cur);
    const k = info.monthName + ':' + info.day;
    if (!map.has(k)) map.set(k, isoStr(cur));
    cur = add(cur, 1);
  }
  return map;
}

function resolveHebrewDate(hebrewYear, monthStr, dayNum, cacheMap) {
  if (!cacheMap.has(hebrewYear)) cacheMap.set(hebrewYear, buildHebrewYearMap(hebrewYear));
  const ym = cacheMap.get(hebrewYear);
  const cleanMonth = String(monthStr || '').replace(/^ב/, '').trim();
  const aliases = HEB_MONTH_ALIASES[cleanMonth] || [cleanMonth];
  for (const m of aliases) {
    const dateStr = ym.get(m + ':' + Number(dayNum));
    if (dateStr) return dateStr;
  }
  return null;
}

/* ---------- בונה רשומות דינמי ממחרוזת ----------
   פורמט מחרוזת לדוגמה:
   "1-9, 10-17, חזרה, 119:פרק קי״ט א-צ״ו"
   קצב נקבע דרך schedule (יומי / שבועי / חודשי / תאריכים) */
OT.fromString = function (spec, opts = {}) {
  const {
    unit = 'פרק',
    pluralUnit = 'פרקים',
    refPrefix = 'פרק ',
    startIndex = 1,
    keyField = 'd',
    reviewWord = 'חזרה'
  } = opts;

  return String(spec || '')
    .split(/[,\n]+/)
    .map(s => s.trim())
    .filter(Boolean)
    .map((part, idx) => {
      if (part === reviewWord) {
        return { [keyField]: idx + startIndex, label: reviewWord, ref: null };
      }
      const [rangePart, customLabel] = part.split(':').map(x => x.trim());
      const matchNum = rangePart.match(/^(\d+)(?:\s*-\s*(\d+))?$/);
      if (!matchNum) {
        return {
          [keyField]: idx + startIndex,
          label: customLabel || rangePart,
          ref: opts.defaultRef || null
        };
      }
      const a = Number(matchNum[1]);
      const b = Number(matchNum[2] || matchNum[1]);
      const label = customLabel || (b > a
        ? `${pluralUnit} ${OT.gq(a)}–${OT.gq(b)}`
        : `${unit} ${OT.gq(a)}`);
      const ref = `${refPrefix}${OT.gem(a)}`;
      return { [keyField]: idx + startIndex, label, ref };
    });
};

/* ---------- מנוע התוכניות ----------
   schedule.type:
   - monthDay   : לפי יום בחודש (basis: 'hebrew' | 'gregorian') או יום בשבוע (basis: 'weekday' 1..7)
   - sequence   : רצף מעוגן לתאריך (anchor: 'YYYY-MM-DD', days: מספר ימים לכל יחידה, cycle: boolean)
   - table      : רשימה עם date: 'YYYY-MM-DD' לכל רשומה
   - hebrewYear : שנה עברית (hebrewYear: 5787) ורשומות עם { month: 'חשון', day: 1, label, ref } */
const hebYearCache = new Map();

function normalizedEntries(t) {
  const s = t.schedule || {};
  const E = t.entries || [];
  if (s.type === 'hebrewYear' && s.hebrewYear) {
    return E.map(e => e.date ? e : {
      ...e,
      date: resolveHebrewDate(s.hebrewYear, e.month, e.day, hebYearCache)
    }).filter(e => e.date);
  }
  return E;
}

function itemsOn(t, d) {
  const s = t.schedule || {};
  const E = normalizedEntries(t);
  if (!E.length) return [];

  if (s.type === 'table' || s.type === 'hebrewYear') {
    const k = isoStr(d);
    return E.filter(e => e.date === k);
  }

  if (s.type === 'sequence') {
    const span = Math.max(1, Number(s.days) || 1);
    let i = Math.floor(diff(d, iso(s.anchor)) / span);
    if (i < 0 || i >= E.length) {
      if (!s.cycle) return [];
      i = ((i % E.length) + E.length) % E.length;
    }
    return [E[i]];
  }

  const b = s.basis || 'hebrew';
  const day = b === 'gregorian' ? d.getDate() : b === 'weekday' ? d.getDay() + 1 : hp(d).day;
  const last = b === 'gregorian'
    ? add(d, 1).getDate() === 1
    : b === 'hebrew'
      ? hp(add(d, 1)).day === 1
      : false;

  return E.filter(e => last && s.merge !== false ? e.d >= day : e.d === day);
}
OT.itemsOn = itemsOn;

const bookOf = (it, t) => it.book || t.book || '';

/* ---------- מצב ---------- */
const S = { plan: null, track: null, view: 'day', mb: 'hebrew', cursor: today(), day: '' };
let cache = [];
const curPlan = () => OT.plans.find(p => p.id === S.plan) || OT.plans[0];
const curTrack = () => {
  const p = curPlan();
  return p && (p.tracks.find(t => t.id === S.track) || p.tracks[0]);
};
const save = () => call('storage.set', {
  key: 'prefs',
  value: { plan: S.plan, track: S.track, view: S.view, mb: S.mb }
});

function period() {
  const c = S.cursor;
  if (S.view === 'day') {
    return { days: [c], title: wLong.format(c) + ', ' + hLong.format(c) };
  }
  if (S.view === 'week') {
    const s = add(c, -c.getDay());
    return {
      days: Array.from({ length: 7 }, (_, i) => add(s, i)),
      title: hShort.format(s) + ' עד ' + hShort.format(add(s, 6))
    };
  }
  let s = c, e = c;
  if (S.mb === 'hebrew') {
    const k = hp(c).key;
    while (hp(add(s, -1)).key === k) s = add(s, -1);
    while (hp(add(e, 1)).key === k) e = add(e, 1);
  } else {
    s = D(c.getFullYear(), c.getMonth(), 1);
    e = D(c.getFullYear(), c.getMonth() + 1, 0);
  }
  const days = [];
  for (let d = s; d <= e; d = add(d, 1)) days.push(d);
  return { days, title: S.mb === 'hebrew' ? hMonth.format(c) : gMonth.format(c) };
}

function step(dir) {
  if (S.view === 'day') S.cursor = add(S.cursor, dir);
  else if (S.view === 'week') S.cursor = add(S.cursor, 7 * dir);
  else {
    const p = period();
    S.cursor = dir > 0 ? add(p.days[p.days.length - 1], 1) : add(p.days[0], -1);
  }
}

/* ---------- תצוגה ---------- */
const chip = (on, act, id, label) =>
  `<button class="chip${on ? ' active' : ''}" data-act="${act}" data-id="${esc(id)}">${esc(label)}</button>`;

function card(it, t) {
  const i = cache.push({ it, t }) - 1;
  const book = bookOf(it, t);
  const hasRef = Boolean(it.ref && book);
  return `<article class="hero">
    ${book ? `<div class="book">${esc(book)}</div>` : ''}
    <h2>${esc(it.label)}</h2>
    ${it.note ? `<p class="note">${esc(it.note)}</p>` : ''}
    ${hasRef ? `<div class="acts">
      <button class="btn" data-act="open" data-i="${i}">פתח בקורא</button>
      <button class="btn tonal" data-act="text" data-i="${i}">הצג כאן</button>
    </div><div class="reading" id="r${i}" hidden></div>` : ''}
  </article>`;
}

function row(d, t) {
  const its = itemsOn(t, d);
  const body = its.length ? its.map(it => {
    const i = cache.push({ it, t }) - 1;
    const book = bookOf(it, t);
    const hasRef = Boolean(it.ref && book);
    return `<div class="rl">
      <span>${esc(it.label)}</span>
      ${(its.length > 1 || it.book) && book ? `<small>${esc(book)}</small>` : ''}
      ${hasRef ? `<button class="ico" data-act="open" data-i="${i}" title="פתח בקורא">פתח</button>` : ''}
    </div>`;
  }).join('') : '<div class="rl none">אין לימוד מוגדר</div>';

  return `<div class="row${+d === +today() ? ' today' : ''}">
    <button class="dt" data-act="goday" data-t="${+d}">
      <b>${hDay.format(d)}</b>
      <span>${wShort.format(d)} ${d.getDate()}.${d.getMonth() + 1}</span>
    </button>
    <div class="rb">${body}</div>
  </div>`;
}

function render() {
  cache = [];
  const p = curPlan();
  if (!p) {
    $('#content').innerHTML = '<div class="empty">לא נמצאו תוכניות לימוד. הוסיפו קובץ תוכנית בתיקיית plans.</div>';
    return;
  }
  const t = curTrack(), per = period();
  $('#plans').innerHTML = OT.plans.map(x => chip(x.id === p.id, 'plan', x.id, x.title)).join('');
  $('#desc').textContent = (t && t.desc) || p.desc || '';
  $('#tracks').innerHTML = p.tracks.length > 1
    ? p.tracks.map(x => chip(x.id === t.id, 'track', x.id, x.title)).join('')
    : '';
  $('#views').innerHTML = [['day', 'יומי'], ['week', 'שבועי'], ['month', 'חודשי']]
    .map(([v, l]) => `<button class="${S.view === v ? 'active' : ''}" data-act="view" data-v="${v}">${l}</button>`).join('');
  $('#nav').innerHTML =
    `<button class="ico" data-act="prev" aria-label="הקודם">›</button>` +
    `<div class="ptitle">${esc(per.title)}</div>` +
    `<button class="ico" data-act="next" aria-label="הבא">‹</button>` +
    `<button class="chip" data-act="today">היום</button>` +
    (S.view === 'month'
      ? `<button class="chip" data-act="mb">חודש ${S.mb === 'hebrew' ? 'עברי' : 'לועזי'}</button>`
      : '');

  let html = '';
  if (S.view === 'day') {
    const its = itemsOn(t, per.days[0]);
    html = its.length ? its.map(it => card(it, t)).join('') : '<div class="empty">אין לימוד מוגדר ליום זה.</div>';
  } else {
    if (S.view === 'month') {
      const n = per.days.findIndex(d => +d === +S.cursor) + 1;
      const pct = n > 0 ? Math.round(100 * n / per.days.length) : 0;
      html += `<div class="prog" title="${n > 0 ? `יום ${n} מתוך ${per.days.length}` : ''}"><i style="width:${pct}%"></i></div>`;
    }
    html += per.days.map(d => row(d, t)).join('');
  }
  $('#content').innerHTML = html;
}

/* ---------- פעולות ---------- */
async function openIt({ it, t }) {
  const book = bookOf(it, t);
  if (!book || !it.ref) return;
  let r = await call('reader.openBookAtRef', { bookId: book, ref: it.ref, highlight: true });
  if (!r.success || !r.data) r = await call('reader.openBook', { bookId: book });
  if (!r.success || !r.data) call('ui.showError', { message: 'הספר "' + book + '" לא נמצא בספרייה' });
}

async function showText({ it, t }, i) {
  const box = $('#r' + i);
  if (!box) return;
  if (!box.hidden) { box.hidden = true; return; }
  box.hidden = false;
  box.textContent = 'טוען…';
  const r = await call('library.getBookContent', { bookId: bookOf(it, t), section: it.ref, limit: 4000 });
  if (!r.success || !r.data) {
    box.textContent = 'לא ניתן לטעון את הטקסט כאן. אפשר לפתוח אותו בקורא.';
    return;
  }
  const doc = new DOMParser().parseFromString(String(r.data).replace(/<br\s*\/?>/gi, '\n'), 'text/html');
  box.textContent = doc.body.textContent.trim();
}

document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]');
  if (!b) return;
  const a = b.dataset.act;
  if (a === 'open') return openIt(cache[+b.dataset.i]);
  if (a === 'text') return showText(cache[+b.dataset.i], +b.dataset.i);
  if (a === 'plan') { S.plan = b.dataset.id; S.track = null; }
  else if (a === 'track') S.track = b.dataset.id;
  else if (a === 'view') S.view = b.dataset.v;
  else if (a === 'prev') step(-1);
  else if (a === 'next') step(1);
  else if (a === 'today') S.cursor = today();
  else if (a === 'mb') S.mb = S.mb === 'hebrew' ? 'gregorian' : 'hebrew';
  else if (a === 'goday') { S.cursor = new Date(+b.dataset.t); S.view = 'day'; }
  save();
  render();
});

/* ---------- ערכת נושא ---------- */
const MAP = {
  primary: 'primary',
  onPrimary: 'on-primary',
  primaryContainer: 'primary-container',
  onPrimaryContainer: 'on-primary-container',
  secondaryContainer: 'secondary-container',
  onSecondaryContainer: 'on-secondary-container',
  surface: 'surface',
  onSurface: 'on-surface',
  onSurfaceVariant: 'on-surface-variant',
  surfaceContainerHigh: 'surface-container-high',
  surfaceContainerHighest: 'surface-container-highest',
  error: 'error',
  outline: 'outline',
  outlineVariant: 'outline-variant',
  shadow: 'shadow'
};

function applyTheme(t) {
  if (!t || !t.colorScheme) return;
  const r = document.documentElement.style;
  for (const k in MAP) if (t.colorScheme[k]) r.setProperty('--color-' + MAP[k], t.colorScheme[k]);
  const y = t.typography;
  if (y) {
    if (y.uiFontFamily) r.setProperty('--font-ui', `'${y.uiFontFamily}',system-ui,sans-serif`);
    if (y.fontFamily) r.setProperty('--font-main', `'${y.fontFamily}','David',serif`);
    if (y.fontSize) r.setProperty('--read-size', y.fontSize + 'px');
  }
}

/* ---------- עלייה ---------- */
const loadPlans = () => Promise.all((window.PLAN_FILES || []).map(f => new Promise(res => {
  const s = document.createElement('script');
  s.src = 'plans/' + f;
  s.onload = s.onerror = res;
  document.head.appendChild(s);
})));

async function boot(p) {
  applyTheme(p && p.theme);
  await loadPlans();
  const r = await call('storage.get', { key: 'prefs' });
  if (r.success && r.data) Object.assign(S, r.data);
  S.cursor = today();
  S.day = isoStr(S.cursor);
  $('#sub').textContent = hLong.format(S.cursor);
  render();
}

OT.start = () => {
  if (!O) return boot({});
  O.on('plugin.boot', boot);
  O.on('theme.changed', applyTheme);
  O.on('plugin.resumed', () => {
    if (S.day !== isoStr(today())) {
      S.cursor = today();
      S.day = isoStr(S.cursor);
      $('#sub').textContent = hLong.format(S.cursor);
      render();
    }
  });
};
})();
