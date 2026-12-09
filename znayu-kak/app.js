(function () {
"use strict";

/* ---------- хранилище ---------- */
const KEY = 'znayu-v1';
const DEF = { plants: [], date: { start: null, done: {} }, sleep: { wake: '07:00', bed: '23:00', mode: 'wake', log: [], morning: {}, caf: {} }, calm: { days: {}, imst: {} }, off: { sess: [], run: null, ch: { start: null, done: {} } }, aidkit: {}, bag: {}, body: { days: {} }, kit: [], rights: {}, study: { sess: [], run: null, cards: [], work: 25, brk: 5, task: '', pre: {} }, rem: {}, ui: { theme: 'auto', order: [], hidden: {}, tipDay: null, tipShift: 0 } };
let ST;
try { ST = Object.assign({}, DEF, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { ST = JSON.parse(JSON.stringify(DEF)); }
Object.keys(DEF).forEach(k => { const d = JSON.parse(JSON.stringify(DEF[k])); if (ST[k] == null || typeof ST[k] !== typeof d || Array.isArray(d) !== Array.isArray(ST[k])) ST[k] = d; else if (!Array.isArray(d) && typeof d === 'object') ST[k] = Object.assign(d, ST[k]); });
ST.off.ch = Object.assign({ start: null, done: {} }, ST.off.ch); ST.kit = ST.kit.filter(t => Date.now() - t.end < 36e5);
function save() { try { localStorage.setItem(KEY, JSON.stringify(ST)); } catch (e) { toast('Не удалось сохранить: память браузера заполнена'); } }

/* ---------- утилиты ---------- */
const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const dkey = (d = new Date()) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const parseKey = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const daysBetween = (a, b) => Math.round((parseKey(dkey(b)) - parseKey(dkey(a))) / 864e5);
const toMin = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
const fmtMin = m => { m = ((Math.round(m) % 1440) + 1440) % 1440; return pad(Math.floor(m / 60)) + ':' + pad(m % 60); };
const plural = (n, a, b, c) => { const m10 = n % 10, m100 = n % 100; return m10 === 1 && m100 !== 11 ? a : (m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20) ? b : c); };
const MONTHS = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
const WD = ['воскресенье', 'понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота'];
const fmtDate = d => d.getDate() + ' ' + MONTHS[d.getMonth()];
const vib = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };

/* ---------- иконки ---------- */
const P = {
  moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" fill="currentColor"/>',
  wind: '<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4.2" fill="currentColor"/>',
  leaf: '<path d="M5 19c0-8 5-14 15-15-1 10-7 15-15 15z" fill="currentColor"/><path d="M5 19 13 11" stroke="rgba(0,0,0,.25)" stroke-width="1.6" stroke-linecap="round"/>',
  aid: '<rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 7.5v9M7.5 12h9" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>',
  phone: '<rect x="7" y="2.5" width="10" height="19" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M4 4l16 16" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
  paw: '<circle cx="7" cy="9" r="2" fill="currentColor"/><circle cx="11" cy="6" r="2" fill="currentColor"/><circle cx="15.5" cy="6.5" r="2" fill="currentColor"/><circle cx="18.5" cy="10.5" r="2" fill="currentColor"/><path d="M8 17c0-3 2.5-5.5 5-5.5s5 2.5 4 5.5c-.6 2-3 1.5-4.5 1.5S8 19.5 8 17z" fill="currentColor"/>',
  shield: '<path d="M12 2.5 20 6v6c0 5-3.5 8.5-8 9.5-4.5-1-8-4.5-8-9.5V6z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8.5 12l2.5 2.5 4.5-5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
  pot: '<path d="M4 10h16v3a8 8 0 0 1-16 0z" fill="currentColor"/><path d="M2.5 10h19M9 6.5c0-1.5 1-2 1-3.5M13.5 6.5c0-1.5 1-2 1-3.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/>',
  alert: '<path d="M12 3 22 20H2z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M12 9.5v5" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><circle cx="12" cy="17.3" r="1.3" fill="currentColor"/>',
  eye: '<path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="3.2" fill="currentColor"/>',
  chev: '<path d="M1.5 1.5 6.5 6.5 1.5 11.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  back: '<path d="M11 1.5 2 10.5l9 9" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
  check: '<path d="M2 7.5 5.5 11 12 3.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
  drop: '<path d="M12 3c3 4 6 7.5 6 11a6 6 0 0 1-12 0c0-3.5 3-7 6-11z" fill="currentColor"/>',
  sun: '<circle cx="12" cy="12" r="4.5" fill="currentColor"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  cup: '<path d="M4 8h12v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z" fill="currentColor"/><path d="M16 10h1.5a2.5 2.5 0 0 1 0 5H16" fill="none" stroke="currentColor" stroke-width="2"/>',
  book: '<path d="M4 5c3-1.5 5.5-1 8 1 2.5-2 5-2.5 8-1v14c-3-1.5-5.5-1-8 1-2.5-2-5-2.5-8-1z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M12 6v14" stroke="currentColor" stroke-width="2"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><circle cx="4.5" cy="6" r="1.5" fill="currentColor"/><circle cx="4.5" cy="12" r="1.5" fill="currentColor"/><circle cx="4.5" cy="18" r="1.5" fill="currentColor"/>',
  q: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="17" r="1.2" fill="currentColor"/>',
  heart: '<path d="M12 20s-7.5-4.5-7.5-10A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 7.5 3c0 5.5-7.5 10-7.5 10z" fill="currentColor"/>',
  plus: '<path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
  sprout: '<path d="M12 21v-8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M12 13c0-4-3-6-7-6 0 4 3 6 7 6zM12 11c0-4 3-6.5 7-6.5 0 4-3 6.5-7 6.5z" fill="currentColor"/>',
  flame: '<path d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2.5 1.5-4 2.5-5 0 2 1 3 2 3 0-3-1-6.5.5-9z" fill="currentColor"/>',
  bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z" fill="currentColor"/>',
  timer: '<circle cx="12" cy="13" r="8" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 9v4.5l3 2M9.5 2.5h5" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/>',
  back2: '<path d="M9 5 4 10l5 5M4 10h10a5.5 5.5 0 0 1 0 11h-3" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
  phone2: '<path d="M2.5 4h2.5l2.2 10.5h11L20.5 7H6.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="9" cy="19" r="1.7" fill="currentColor"/><circle cx="17" cy="19" r="1.7" fill="currentColor"/>',
  call: '<path d="M6.6 3h3l1.5 4.5-2 1.6a11 11 0 0 0 5.8 5.8l1.6-2 4.5 1.5v3a2 2 0 0 1-2 2A17 17 0 0 1 3 5a2 2 0 0 1 2-2z" fill="currentColor"/>',
  bag: '<rect x="3.5" y="7" width="17" height="13" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M9 7V5a3 3 0 0 1 6 0v2M3.5 12h17" fill="none" stroke="currentColor" stroke-width="2"/>',
  doc: '<path d="M6 2.5h8l4.5 4.5v14.5H6z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M9 12h6M9 16h6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  scale: '<path d="M4 20h16l-2-11H6z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="12" cy="5.5" r="2.5" fill="none" stroke="currentColor" stroke-width="2"/>',
  snow: '<path d="M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  star: '<path d="M12 2.5l2.9 6 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.2 1.3-6.6-4.9-4.6 6.6-.8z" fill="currentColor"/>',
  cap: '<path d="M1.5 9 12 4l10.5 5L12 14z" fill="currentColor"/><path d="M6 11.5V16c0 1.6 2.7 3.5 6 3.5s6-1.9 6-3.5v-4.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M21.5 9.5v6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  gear: '<circle cx="12" cy="12" r="3.2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
  cal: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3.5 10h17M8 3v4M16 3v4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'
};
const ic = (n, vb = '0 0 24 24') => `<svg viewBox="${vb}" aria-hidden="true">${P[n]}</svg>`;
const chev = `<svg class="chev" viewBox="0 0 8 13">${P.chev}</svg>`;
const PALM = `<svg class="palm" viewBox="0 0 120 120" aria-hidden="true"><path d="M62 118c-2-25 0-48 4-66" stroke="#5d4037" stroke-width="5" fill="none" stroke-linecap="round"/><g fill="#c5e1a5"><path d="M66 50C52 36 34 34 18 40c14 2 30 6 48 10z"/><path d="M66 50c-4-18-16-30-32-34 10 9 20 20 32 34z"/><path d="M66 50c6-18 20-28 38-28-12 8-24 16-38 28z"/><path d="M66 50c16-8 34-6 48 4-16-2-32-2-48-4z"/><path d="M66 50c10 6 18 18 20 32-8-12-14-20-20-32z"/><path d="M66 50c-12 4-22 14-26 28 8-12 16-20 26-28z"/></g><g fill="#8d6e63"><circle cx="64" cy="56" r="3.5"/><circle cx="70" cy="57" r="3.5"/><circle cx="67" cy="61" r="3.5"/></g></svg>`;

/* ---------- приложения ---------- */
const APPS = [
  { id: 'sleep', n: 'Сон', c: 'linear-gradient(160deg,#5e5ce6,#2f2b9e)', i: 'moon' },
  { id: 'calm', n: 'Спокойствие', c: 'linear-gradient(160deg,#64d2ff,#0a84ff)', i: 'wind' },
  { id: 'plants', n: 'Растения', c: 'linear-gradient(160deg,#8bc34a,#2e7d32)', i: 'leaf' },
  { id: 'aid', n: 'Первая помощь', c: 'linear-gradient(160deg,#ff6961,#d70015)', i: 'aid' },
  { id: 'offline', n: 'Без телефона', c: 'linear-gradient(160deg,#ffcc00,#ff9500)', i: 'phone' },
  { id: 'study', n: 'Учёба и фокус', c: 'linear-gradient(160deg,#bf5af2,#5e5ce6)', i: 'cap' },
  { id: 'rights', n: 'Права покупателя', c: 'linear-gradient(160deg,#5ac8fa,#007aff)', i: 'shield' },
  { id: 'kitchen', n: 'Кухня', c: 'linear-gradient(160deg,#ff9f6b,#ff375f)', i: 'pot' },
  { id: 'safety', n: 'ЧС', c: 'linear-gradient(160deg,#8e8e93,#3a3a3c)', i: 'alert' },
  { id: 'body', n: 'Спина и глаза', c: 'linear-gradient(160deg,#30d158,#00a37a)', i: 'eye' }
];

/* ---------- навигация ---------- */
const app = $('#app');
const stack = [];
let busy = false;
const W = () => window.innerWidth;

function makePage(route) {
  const v = view(route);
  const el = document.createElement('div');
  el.className = 'page' + (v.dark ? ' dark' : '');
  el.innerHTML = (v.noNav ? '' : `<header class="nav">${stack.length ? `<button class="back" data-act="back">${ic('back', '0 0 13 21').replace('<svg', '<svg style="width:13px;height:21px"')}<span>${esc(v.backLabel || 'Назад')}</span></button>` : '<span></span>'}<div class="nt">${esc(v.title || '')}</div><div class="nr">${v.right || ''}</div></header>`) +
    `<div class="scroll">${v.noNav ? '' : '<div class="top"></div>'}${v.large === false || v.noNav ? '' : `<h1 class="lt">${esc(v.title)}</h1>`}<div class="content">${v.html}</div></div>`;
  const sc = $('.scroll', el), nav = $('.nav', el);
  if (nav) { const upd = () => nav.classList.toggle('solid', v.large === false || sc.scrollTop > 38); sc.addEventListener('scroll', upd, { passive: true }); upd(); }
  return { route, el, v };
}
function mountPage(p) { p.v.mount && p.v.mount(p.el, p); }
function refresh(p) { const v = view(p.route); p.v.unmount && p.v.unmount(); p.v = v; $('.content', p.el).innerHTML = v.html; const r = $('.nr', p.el); if (r) r.innerHTML = v.right || ''; mountPage(p); }

function go(route, hist = true) {
  if (busy) return;
  const p = makePage(route), prev = stack[stack.length - 1];
  app.appendChild(p.el);
  stack.push(p); mountPage(p);
  if (prev) {
    busy = true;
    p.el.style.transform = `translateX(${W()}px)`;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      p.el.style.transition = prev.el.style.transition = 'transform .42s var(--ease)';
      p.el.style.transform = 'translateX(0)'; prev.el.style.transform = `translateX(${-W() * .3}px)`;
      setTimeout(() => { p.el.style.transition = prev.el.style.transition = ''; prev.el.style.visibility = 'hidden'; busy = false; }, 430);
    }));
  }
  if (hist) history.pushState({ d: stack.length }, '', '#' + route);
}
function back(anim = true) {
  if (stack.length < 2 || busy) return;
  const top = stack.pop(), prev = stack[stack.length - 1];
  top.v.unmount && top.v.unmount();
  prev.el.style.visibility = '';
  refresh(prev);
  if (!anim) { top.el.remove(); prev.el.style.transform = ''; return; }
  busy = true;
  top.el.style.transition = prev.el.style.transition = 'transform .38s var(--ease)';
  requestAnimationFrame(() => { top.el.style.transform = `translateX(${W()}px)`; prev.el.style.transform = 'translateX(0)'; });
  setTimeout(() => { top.el.remove(); prev.el.style.transition = ''; busy = false; }, 390);
}
window.addEventListener('popstate', () => { if (stack.length > 1) back(); });
function goBack() { if (stack.length > 1) history.back(); }

/* свайп от левого края назад */
let sw = null;
app.addEventListener('touchstart', e => { const t = e.touches[0]; if (stack.length > 1 && t.clientX < 24 && !busy) sw = { x: t.clientX, y: t.clientY, dx: 0, on: false }; }, { passive: true });
app.addEventListener('touchmove', e => {
  if (!sw) return; const t = e.touches[0]; sw.dx = Math.max(0, t.clientX - sw.x);
  if (!sw.on && Math.abs(t.clientY - sw.y) > 12 && sw.dx < 12) { sw = null; return; }
  if (sw.dx > 8) sw.on = true;
  if (sw.on) { const top = stack[stack.length - 1].el, prev = stack[stack.length - 2].el; prev.style.visibility = ''; top.style.transform = `translateX(${sw.dx}px)`; prev.style.transform = `translateX(${(-W() + sw.dx) * .3}px)`; }
}, { passive: true });
app.addEventListener('touchend', () => {
  if (!sw || !sw.on) { sw = null; return; }
  const top = stack[stack.length - 1].el, prev = stack[stack.length - 2].el, done = sw.dx > W() * .33; sw = null;
  if (done) { goBack(); } else { top.style.transition = prev.style.transition = 'transform .3s var(--ease)'; top.style.transform = 'translateX(0)'; prev.style.transform = `translateX(${-W() * .3}px)`; setTimeout(() => { top.style.transition = prev.style.transition = ''; prev.style.visibility = 'hidden'; }, 310); }
});

/* делегирование кликов */
const ACT = {};
app.addEventListener('click', e => {
  const b = e.target.closest('[data-go],[data-act]'); if (!b || busy) return;
  if (b.dataset.go) { const a = APPS.find(x => x.id === b.dataset.go); if (a && a.soon) { toast('«' + a.n + '» появится в следующем обновлении'); return; } go(b.dataset.go); return; }
  const fn = ACT[b.dataset.act]; if (b.dataset.act === 'back') return goBack(); if (fn) fn(b, e);
});

/* ---------- тост и шторка ---------- */
let tT;
function toast(msg) { let t = $('.toast'); if (!t) { t = document.createElement('div'); t.className = 'toast'; document.body.appendChild(t); } t.textContent = msg; t.classList.add('in'); clearTimeout(tT); tT = setTimeout(() => t.classList.remove('in'), 2200); }
function sheet(title, html, onMount, okLabel, onOk) {
  const dim = document.createElement('div'); dim.className = 'dim';
  const s = document.createElement('div'); s.className = 'sheet';
  s.innerHTML = `<div class="grab"></div><div class="sh-h"><button class="nbtn" style="justify-self:start" data-x>Отмена</button><b>${esc(title)}</b><button class="nbtn" style="justify-self:end;font-weight:600" data-ok>${esc(okLabel || 'Готово')}</button></div><div class="sh-b">${html}</div>`;
  document.body.append(dim, s);
  requestAnimationFrame(() => { dim.classList.add('in'); s.classList.add('in'); });
  const close = () => { dim.classList.remove('in'); s.classList.remove('in'); setTimeout(() => { dim.remove(); s.remove(); }, 400); };
  dim.onclick = close; $('[data-x]', s).onclick = close;
  $('[data-ok]', s).onclick = () => { if (!onOk || onOk(s) !== false) close(); };
  onMount && onMount(s, close);
  return s;
}

/* ---------- роутер ---------- */
function view(route) {
  const [a, b, c] = route.split('/');
  try {
    if (a === 'sleep') return b ? SLEEPV[b](c) : sleepHome();
    if (a === 'calm') return b ? CALMV[b](c) : calmHome();
    if (a === 'plants') return b ? PLANTV[b](c) : plantsHome();
    if (R2[a]) return b ? R2[a][0][b](c) : R2[a][1]();
    if (a === 'backup') return backupView();
    if (a === 'settings') return b ? SETV[b]() : settingsView();
    if (a === 'remind') return remindView();
  } catch (e) { console.error(e); }
  return home();
}

/* ======================= ГЛАВНЫЙ ЭКРАН ======================= */
function plantDue(p) { const next = new Date(p.last ? parseKey(p.last) : new Date()); next.setDate(next.getDate() + (p.every || 7)); return daysBetween(new Date(), next); }
function home() {
  const now = new Date();
  const due = ST.plants.filter(p => plantDue(p) <= 0);
  const bed = fmtMin(toMin(ST.sleep.wake) - 15 - 5 * 90);
  const calmDone = !!ST.calm.days[dkey()];
  const streak = calmStreak();
  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent), standalone = window.navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  return { noNav: true, html: `
  <div class="hhead"><div class="hdate">${WD[now.getDay()]}, ${fmtDate(now)}</div><button class="gear" data-go="settings" aria-label="Настройки">${ic('gear')}</button></div>
  <h1 class="lt" style="margin-top:2px">Знаю как</h1>
  <div class="wid">
    <button class="wi" data-go="sleep"><div class="chip" style="background:${APPS[0].c}">${ic('moon')}</div><div><b>Подъём в ${ST.sleep.wake} — лечь в ${bed}</b><small>5 циклов сна, около 7,5 часа</small></div></button>
    <button class="wi" data-go="calm"><div class="chip" style="background:${APPS[1].c}">${ic('wind')}</div><div><b>${calmDone ? 'Дыхание сегодня: сделано' : '5 минут дыхания для настроения'}</b><small>${streak ? 'Серия: ' + streak + ' ' + plural(streak, 'день', 'дня', 'дней') + ' подряд' : 'Циклический вздох — по исследованию Стэнфорда'}</small></div></button>
    <button class="wi" data-go="plants"><div class="chip" style="background:${APPS[2].c}">${ic('drop')}</div><div><b>${ST.plants.length ? (due.length ? 'Полить: ' + esc(due.map(p => p.name).slice(0, 3).join(', ')) : 'Все растения политы') : 'Вырастите финик из косточки'}</b><small>${ST.plants.length ? ST.plants.length + ' ' + plural(ST.plants.length, 'растение', 'растения', 'растений') + ' в коллекции' : 'Пошаговая инструкция и дневник роста'}</small></div></button>
    ${offWidget()}
  </div>
  ${tipCard()}
  <div class="grid">${orderedApps().filter(x => !ST.ui.hidden[x.id]).map(x => `<button class="app${x.soon ? ' lock' : ''}" data-go="${x.id}"><div class="ico" style="background:${x.c}">${ic(x.i)}</div><span>${esc(x.n)}</span>${x.soon ? '<em class="soon">скоро</em>' : ''}</button>`).join('')}</div>
  ${standalone ? '' : `<div class="install"><div class="chip" style="background:var(--blue)">${ic('plus')}</div><div>${isIOS ? '<b>Установите на телефон:</b> нажмите «Поделиться» внизу Safari, затем «На экран „Домой“».' : '<b>Установите на телефон:</b> меню браузера ⋮ → «Добавить на главный экран».'}</div></div>`}
  <div class="list mt2">${rowGo('settings', '#8e8e93', 'gear', 'Настройки', 'Тема, главный экран, напоминания, копия')}</div>
  <p class="foot center mt2">Советы основаны на исследованиях и не заменяют консультацию врача.<br>Данные хранятся только на этом устройстве.</p>` };
}

/* ======================= СОН ======================= */
function sleepCalc() {
  const s = ST.sleep;
  let res = '';
  if (s.mode === 'wake') {
    const w = toMin(s.wake);
    res = [6, 5, 4].map(n => `<div class="opt${n === 5 ? ' best' : ''}"><b>${fmtMin(w - 15 - n * 90)}</b><small>${n} ${plural(n, 'цикл', 'цикла', 'циклов')}<br>${String(n * 1.5).replace('.', ',')} ч</small></div>`).join('');
  } else {
    const d = new Date(), m = d.getHours() * 60 + d.getMinutes();
    res = [4, 5, 6].map(n => `<div class="opt${n === 5 ? ' best' : ''}"><b>${fmtMin(m + 15 + n * 90)}</b><small>${n} ${plural(n, 'цикл', 'цикла', 'циклов')}<br>${String(n * 1.5).replace('.', ',')} ч</small></div>`).join('');
  }
  return res;
}
function sleepHome() {
  const s = ST.sleep;
  const last = s.log.slice(-7);
  const avg = last.length ? last.reduce((a, r) => a + r.dur, 0) / last.length : 0;
  const mDone = Object.values(s.morning[dkey()] || {}).filter(Boolean).length;
  return { title: 'Сон', html: `
  <div class="seg" id="smode"><button data-act="smode" data-m="wake" class="${s.mode === 'wake' ? 'on' : ''}">Хочу встать в…</button><button data-act="smode" data-m="now" class="${s.mode === 'now' ? 'on' : ''}">Ложусь сейчас</button></div>
  <div class="card">
    ${s.mode === 'wake' ? `<div style="display:flex;align-items:center;justify-content:space-between"><span style="font-weight:600">Подъём</span><input type="time" class="tin" id="wake" value="${s.wake}"></div><p class="foot" style="margin:12px 0 0">Лучше лечь в одно из этих времён (с учётом ~15 минут на засыпание):</p>`
      : `<p class="foot" style="margin:0">Если ложитесь сейчас, будильник лучше поставить на:</p>`}
    <div class="opts" id="sres">${sleepCalc()}</div>
    <p class="foot" style="margin:10px 0 0">Цикл сна ≈ 90 минут — это ориентир: у разных людей он 70–120 минут. Выделено — 7,5 часа, золотая середина для взрослых.</p>
  </div>
  <h2 class="sh">Советы с доказательствами</h2>
  <div class="list">
    ${SLEEP.groups.map(g => `<button class="row ic" data-go="sleep/tips/${g.id}"><div class="chip" style="background:${g.id === 'night' ? '#5e5ce6' : '#ff9500'}">${ic(g.id === 'night' ? 'moon' : 'sun')}</div><div class="rt"><b>${g.title}</b><small>${g.tips.length} ${plural(g.tips.length, 'совет', 'совета', 'советов')} с источниками</small></div>${chev}</button>`).join('')}
    <button class="row ic" data-go="sleep/myths"><div class="chip" style="background:#ff3b30">${ic('q')}</div><div class="rt"><b>Мифы о сне</b><small>Что не подтверждается исследованиями</small></div>${chev}</button>
  </div>
  <h2 class="sh">Инструменты</h2>
  <div class="list">
    <button class="row ic" data-go="sleep/morning"><div class="chip" style="background:#ff9f0a">${ic('sun')}</div><div class="rt"><b>Утро за 15 минут</b><small>Чтобы быть бодрым и продуктивным</small></div><span class="rv">${mDone}/${SLEEP.morning.length}</span>${chev}</button>
    <button class="row ic" data-go="sleep/caffeine"><div class="chip" style="background:#8d6e63">${ic('cup')}</div><div class="rt"><b>Кофеин к ночи</b><small>Сколько останется в крови перед сном</small></div>${chev}</button>
    <button class="row ic" data-go="sleep/log"><div class="chip" style="background:#30b0c7">${ic('book')}</div><div class="rt"><b>Дневник сна</b><small>${last.length ? 'В среднем ' + (avg / 60).toFixed(1).replace('.', ',') + ' ч за ' + last.length + ' ' + plural(last.length, 'ночь', 'ночи', 'ночей') : 'Отмечайте, сколько и как спали'}</small></div>${chev}</button>
  </div>`,
  mount(el) {
    const w = $('#wake', el); if (w) w.addEventListener('change', () => { if (!w.value) return; ST.sleep.wake = w.value; save(); $('#sres', el).innerHTML = sleepCalc(); });
  } };
}
ACT.smode = b => { ST.sleep.mode = b.dataset.m; save(); refresh(stack[stack.length - 1]); };
const LV = { 3: ['lv3', 'Сильные доказательства'], 2: ['lv2', 'Есть исследования'], 1: ['lv1', 'Ориентир'] };
function tipHTML(t, i) { const l = LV[t.lvl]; return `<div class="tip" id="tip${i}"><button data-act="tip"><span class="tt">${esc(t.t)}</span><span class="lv ${l[0]}">${l[1]}</span><svg class="arr chev" viewBox="0 0 8 13">${P.chev}</svg></button><div class="tb">${esc(t.d)}<div class="why"><b>Почему: </b>${esc(t.why)}<i>Источник: ${esc(t.src)}</i></div></div></div>`; }
ACT.tip = b => b.parentElement.classList.toggle('open');
const SLEEPV = {
  tips(id) { const g = SLEEP.groups.find(x => x.id === id); return { title: g.title, backLabel: 'Сон', html: `<p class="lsub">Нажмите на совет, чтобы прочитать, почему он работает.</p>${g.tips.map(tipHTML).join('')}<p class="foot">Зелёный — подтверждено несколькими исследованиями или врачебными рекомендациями. Синий — есть хорошие исследования. Оранжевый — полезный ориентир, но данных меньше.</p>` }; },
  myths() { return { title: 'Мифы о сне', backLabel: 'Сон', html: SLEEP.myths.map(m => `<div class="myth"><b>${esc(m.t.replace(/[«»]/g, ''))}</b><p>${esc(m.a)}</p><i>${esc(m.src)}</i></div>`).join('') }; },
  morning() {
    const k = dkey(), done = ST.sleep.morning[k] || {};
    const days = Object.keys(ST.sleep.morning).filter(d => Object.values(ST.sleep.morning[d]).filter(Boolean).length >= 4).length;
    return { title: 'Утро за 15 минут', backLabel: 'Сон', html: `
    <p class="lsub">Отмечайте каждое утро. Пункты с пометкой «наука» подтверждены исследованиями, остальные — полезные привычки.</p>
    <div class="list">${SLEEP.morning.map((m, i) => `<button class="row" data-act="mtick" data-i="${i}"><span class="check${done[i] ? ' on' : ''}">${ic('check', '0 0 14 14')}</span><div class="rt"><b>${esc(m.t)}${m.sci ? '<span class="badge" style="color:var(--green)">наука</span>' : ''}</b></div></button>`).join('')}</div>
    <p class="foot">Утр, где сделано 4 пункта и больше: <b>${days}</b></p>
    <h2 class="sh">Почему это работает</h2>
    <div class="card" style="font-size:15px;line-height:1.5"><p><b>Свет утром</b> — главный сигнал для внутренних часов: вечером легче уснуть, утром легче встать.</p><p class="mt"><b>Движение</b> быстрее разгоняет пульс и снимает утреннюю вялость — «инерцию сна», которая обычно длится до 30 минут.</p><p class="mt"><b>Одно главное дело</b> — не научное правило, а способ не утонуть в мелочах: сделайте его первым, пока голова свежая.</p></div>` };
  },
  caffeine() {
    const k = dkey(), list = ST.sleep.caf[k] || [];
    return { title: 'Кофеин к ночи', backLabel: 'Сон', html: `
    <div class="card"><div style="display:flex;align-items:center;justify-content:space-between"><span style="font-weight:600">Лягу спать в</span><input type="time" class="tin" id="cbed" value="${ST.sleep.bed}"></div>
    <div class="center mt2"><div class="big" id="cmg">0 мг</div><div class="foot" id="cnote" style="margin:4px 0 0"></div></div>
    <svg class="svgc" id="cchart"></svg></div>
    <h2 class="sh">Выпито сегодня</h2>
    <div class="list" id="clist">${list.length ? list.map((d, i) => `<div class="row"><div class="rt"><b>${esc(d.n)}</b><small>${d.t} · ~${d.mg} мг</small></div><button class="nbtn" style="color:var(--red)" data-act="cdel" data-i="${i}">Удалить</button></div>`).join('') : '<div class="row"><div class="rt"><small>Пока ничего. Добавьте напиток ниже.</small></div></div>'}</div>
    <h2 class="sh">Добавить напиток</h2>
    <div class="card"><div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px"><span>Во сколько</span><input type="time" class="tin" id="ctime" value="${fmtMin(new Date().getHours() * 60 + new Date().getMinutes())}"></div>
    <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px">${SLEEP.drinks.map(d => `<button class="btn tint" style="height:auto;min-height:48px;padding:8px;font-size:14px;font-weight:500;flex-direction:column;gap:0" data-act="cadd" data-id="${d.id}">${esc(d.n)}<small style="opacity:.75">~${d.mg} мг</small></button>`).join('')}</div></div>
    <p class="foot">Расчёт по среднему периоду полувыведения кофеина ~5 часов. У разных людей он от 2 до 10 часов: дольше при беременности и приёме гормональных контрацептивов, короче у курящих. Количество кофеина в напитках — примерное.</p>`,
    mount(el) {
      const draw = () => {
        const bed = toMin(ST.sleep.bed); const bedT = bed < 12 * 60 ? bed + 1440 : bed;
        const lvl = t => (ST.sleep.caf[k] || []).reduce((a, d) => { let dt = toMin(d.t); return t >= dt ? a + d.mg * Math.pow(.5, (t - dt) / 300) : a; }, 0);
        const mg = Math.round(lvl(bedT));
        $('#cmg', el).textContent = mg + ' мг';
        $('#cmg', el).style.color = mg >= 100 ? 'var(--red)' : mg >= 50 ? 'var(--orange)' : 'var(--green)';
        $('#cnote', el).textContent = 'останется к ' + ST.sleep.bed + (mg >= 100 ? ' — как целая чашка кофе. Сон, скорее всего, будет хуже.' : mg >= 50 ? ' — как полчашки кофе. Может мешать уснуть.' : ' — немного, сну почти не мешает.');
        const svg = $('#cchart', el), w = svg.clientWidth || 320, h = 150, t0 = 6 * 60, t1 = Math.max(bedT + 60, 24 * 60);
        let max = 50; for (let t = t0; t <= t1; t += 10) max = Math.max(max, lvl(t));
        const x = t => 8 + (t - t0) / (t1 - t0) * (w - 16), y = v => h - 22 - v / max * (h - 40);
        let d = ''; for (let t = t0; t <= t1; t += 10) d += (d ? 'L' : 'M') + x(t).toFixed(1) + ',' + y(lvl(t)).toFixed(1);
        const ticks = [6, 12, 18, 24].map(hh => `<text x="${x(hh * 60)}" y="${h - 4}" font-size="11" fill="currentColor" opacity=".5" text-anchor="${hh === 6 ? 'start' : hh === 24 && x(24 * 60) > w - 30 ? 'end' : 'middle'}">${pad(hh % 24)}:00</text>`).join('');
        svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
        svg.innerHTML = `<path d="${d}L${x(t1)},${y(0)}L${x(t0)},${y(0)}Z" fill="#8d6e63" opacity=".18"/><path d="${d}" fill="none" stroke="#8d6e63" stroke-width="2.5" stroke-linejoin="round"/><line x1="${x(bedT)}" x2="${x(bedT)}" y1="10" y2="${h - 22}" stroke="#5e5ce6" stroke-width="2" stroke-dasharray="4 4"/><text x="${x(bedT) - 4}" y="14" font-size="11" fill="#5e5ce6" text-anchor="end">сон</text>${ticks}`;
      };
      $('#cbed', el).addEventListener('change', e => { if (e.target.value) { ST.sleep.bed = e.target.value; save(); draw(); } });
      draw();
    } };
  },
  log() {
    const L = ST.sleep.log.slice(-7), mx = Math.max(540, ...L.map(r => r.dur));
    const avg = L.length ? L.reduce((a, r) => a + r.dur, 0) / L.length : 0;
    const q = L.length ? L.reduce((a, r) => a + r.q, 0) / L.length : 0;
    return { title: 'Дневник сна', backLabel: 'Сон', right: `<button class="nbtn" data-act="logadd">Добавить</button>`, html: `
    ${L.length ? `<div class="card"><div style="display:flex;gap:24px"><div><div class="big" style="font-size:30px">${(avg / 60).toFixed(1).replace('.', ',')} ч</div><small class="foot" style="margin:0">в среднем</small></div><div><div class="big" style="font-size:30px">${q.toFixed(1).replace('.', ',')}</div><small class="foot" style="margin:0">качество из 5</small></div></div>
      <div class="bars">${L.map(r => `<div class="bar"><small>${(r.dur / 60).toFixed(1).replace('.', ',')}</small><i style="height:${Math.round(r.dur / mx * 100)}%;opacity:${.45 + r.q * .11}"></i><small>${parseKey(r.d).getDate()}</small></div>`).join('')}</div></div>
      <p class="foot">${avg < 420 ? 'В среднем меньше 7 часов. Взрослым рекомендуют 7–9 — попробуйте ложиться на 15–20 минут раньше каждую неделю.' : 'Хорошо: в среднем 7+ часов, как и рекомендуют взрослым.'}</p>`
      : `<div class="card center"><p style="font-weight:600">Пока нет записей</p><p class="foot" style="margin:6px 0 14px">Каждое утро отмечайте, во сколько легли и встали — через неделю увидите свой реальный режим.</p><button class="btn" data-act="logadd">Добавить первую ночь</button></div>`}
    ${L.length ? `<h2 class="sh">Последние ночи</h2><div class="list">${L.slice().reverse().map(r => `<div class="row"><div class="rt"><b>${fmtDate(parseKey(r.d))}</b><small>${r.b} → ${r.w} · качество ${r.q}/5</small></div><span class="rv">${Math.floor(r.dur / 60)} ч ${pad(r.dur % 60)} м</span></div>`).join('')}</div>` : ''}` };
  }
};
ACT.mtick = b => { const k = dkey(), i = b.dataset.i; ST.sleep.morning[k] = ST.sleep.morning[k] || {}; ST.sleep.morning[k][i] = !ST.sleep.morning[k][i]; save(); vib(10); refresh(stack[stack.length - 1]); };
ACT.cadd = b => { const d = SLEEP.drinks.find(x => x.id === b.dataset.id), t = $('#ctime').value || fmtMin(new Date().getHours() * 60 + new Date().getMinutes()); const k = dkey(); ST.sleep.caf = { [k]: (ST.sleep.caf[k] || []).concat({ n: d.n, mg: d.mg, t }) }; ST.sleep.caf[k].sort((a, c) => toMin(a.t) - toMin(c.t)); save(); toast('Добавлено: ' + d.n); refresh(stack[stack.length - 1]); };
ACT.cdel = b => { const k = dkey(); ST.sleep.caf[k].splice(+b.dataset.i, 1); save(); refresh(stack[stack.length - 1]); };
ACT.logadd = () => {
  let q = 3;
  sheet('Как спали', `<div class="list"><div class="row"><div class="rt"><b>Утро</b></div><input type="date" class="tin" id="ld" value="${dkey()}"></div><div class="row"><div class="rt"><b>Лёг</b></div><input type="time" class="tin" id="lb" value="${ST.sleep.bed}"></div><div class="row"><div class="rt"><b>Встал</b></div><input type="time" class="tin" id="lw" value="${ST.sleep.wake}"></div></div>
  <h2 class="sh">Качество сна</h2><div class="qual" id="lq">${[1, 2, 3, 4, 5].map(n => `<button data-q="${n}" class="${n === 3 ? 'on' : ''}">${n}</button>`).join('')}</div><p class="foot">1 — разбитый, 5 — отлично выспался</p>`,
  s => { $('#lq', s).onclick = e => { const b = e.target.closest('[data-q]'); if (!b) return; q = +b.dataset.q; s.querySelectorAll('#lq button').forEach(x => x.classList.toggle('on', x === b)); }; },
  'Сохранить', s => {
    const d = $('#ld', s).value, bb = $('#lb', s).value, ww = $('#lw', s).value; if (!d || !bb || !ww) { toast('Заполните время'); return false; }
    let dur = toMin(ww) - toMin(bb); if (dur <= 0) dur += 1440;
    ST.sleep.log = ST.sleep.log.filter(r => r.d !== d).concat({ d, b: bb, w: ww, dur, q }).sort((a, c) => a.d < c.d ? -1 : 1).slice(-60);
    save(); toast('Ночь записана'); refresh(stack[stack.length - 1]);
  });
};

/* ======================= СПОКОЙСТВИЕ ======================= */
function calmStreak() { let n = 0; const d = new Date(); if (!ST.calm.days[dkey(d)]) d.setDate(d.getDate() - 1); while (ST.calm.days[dkey(d)]) { n++; d.setDate(d.getDate() - 1); } return n; }
function calmHome() {
  const st = calmStreak(), total = Object.keys(ST.calm.days).length;
  const im = ST.calm.imst, imDays = Object.keys(im).length;
  return { title: 'Спокойствие', html: `
  <p class="lsub">Дыхательные упражнения, эффект которых проверен в исследованиях. 2–5 минут — и вы спокойнее.</p>
  <div class="card" style="display:flex;gap:24px;align-items:center"><div><div class="big" style="font-size:30px">${st}</div><small class="foot" style="margin:0">${plural(st, 'день', 'дня', 'дней')} подряд</small></div><div><div class="big" style="font-size:30px">${total}</div><small class="foot" style="margin:0">всего практик</small></div><div style="flex:1;text-align:right;font-size:28px">${ST.calm.days[dkey()] ? '<span style="color:var(--green)">✓</span>' : ''}</div></div>
  <h2 class="sh">Упражнения</h2>
  ${CALM.ex.map(x => `<button class="pl" data-go="calm/ex/${x.id}"><div class="ph" style="background:${x.color};color:#fff">${ic('wind')}</div><div class="pt"><b>${esc(x.n)}</b><small>${esc(x.when)} · ${x.min} мин</small></div>${chev}</button>`).join('')}
  <h2 class="sh">Здоровье</h2>
  <div class="list"><button class="row ic" data-go="calm/imst"><div class="chip" style="background:#ff375f">${ic('heart')}</div><div class="rt"><b>${esc(CALM.imst.n)}</b><small>Снижает давление · 30 вдохов в день</small></div><span class="rv">${imDays ? imDays + '/36' : ''}</span>${chev}</button>
  <button class="row ic" data-go="calm/myths"><div class="chip" style="background:#ff3b30">${ic('q')}</div><div class="rt"><b>Мифы о дыхании</b><small>Рост, «сжигание жира» и другое</small></div>${chev}</button></div>
  <p class="foot">Если во время упражнения кружится голова — остановитесь и дышите как обычно.</p>` };
}
const CALMV = {
  ex(id) {
    const x = CALM.ex.find(e => e.id === id); let mins = x.min, raf = null, wl = null;
    const cyc = x.phases.reduce((a, p) => a + p[1], 0);
    return { title: x.n, backLabel: 'Назад', large: false, dark: true, html: `
    <div class="bp" style="min-height:calc(100svh - 44px - env(safe-area-inset-top))">
      <div class="ring"><div class="c2"></div><div class="c" id="bc" style="background:radial-gradient(circle at 35% 30%,#fff3,transparent 60%),${x.color}"></div><div class="ph" id="bph">${esc(x.when)}</div><div class="sec" id="bs"></div></div>
      <div class="bpt" id="bt">${mins}:00</div>
      <div class="dur" id="bd">${[1, 3, 5, 10].map(m => `<button data-m="${m}" class="${m === mins ? 'on' : ''}">${m} мин</button>`).join('')}</div>
      <button class="bpb" id="bgo">Начать</button>
      <details style="width:min(86vw,420px);color:#ddd;font-size:15px;line-height:1.45"><summary style="cursor:pointer;opacity:.8;text-align:center;list-style:none">Как делать и почему работает</summary><p class="mt">${esc(x.how)}</p><p class="mt" style="opacity:.8">${esc(x.why)}</p><p class="mt" style="opacity:.55;font-size:13px">${esc(x.src)}</p></details>
    </div>`,
    mount(el) {
      const c = $('#bc', el), ph = $('#bph', el), bs = $('#bs', el), bt = $('#bt', el), go = $('#bgo', el);
      let start = 0, paused = true, acc = 0, lastPhase = -1;
      $('#bd', el).onclick = e => { const b = e.target.closest('[data-m]'); if (!b || !paused || acc) return; mins = +b.dataset.m; el.querySelectorAll('#bd button').forEach(z => z.classList.toggle('on', z === b)); bt.textContent = mins + ':00'; };
      const frame = now => {
        const t = acc + (now - start) / 1000, total = mins * 60;
        if (t >= total) { finish(); return; }
        let tc = t % cyc, i = 0, ps = 0; while (tc >= ps + x.phases[i][1]) { ps += x.phases[i][1]; i++; }
        const p = x.phases[i], prevScale = x.phases[(i - 1 + x.phases.length) % x.phases.length][2], k = (tc - ps) / p[1];
        const e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        c.style.transform = `scale(${prevScale + (p[2] - prevScale) * e})`;
        if (i !== lastPhase) { ph.textContent = p[0]; lastPhase = i; vib(15); }
        bs.textContent = Math.ceil(p[1] - (tc - ps));
        const left = Math.ceil(total - t); bt.textContent = Math.floor(left / 60) + ':' + pad(left % 60);
        raf = requestAnimationFrame(frame);
      };
      const lock = async () => { try { wl = await navigator.wakeLock.request('screen'); } catch (e) {} };
      const finish = () => { cancelAnimationFrame(raf); paused = true; acc = 0; ST.calm.days[dkey()] = (ST.calm.days[dkey()] || 0) + mins; save(); ph.textContent = 'Готово. Как вы?'; bs.textContent = ''; c.style.transform = 'scale(.55)'; go.textContent = 'Ещё раз'; bt.textContent = 'Записано в серию: ' + calmStreak() + ' ' + plural(calmStreak(), 'день', 'дня', 'дней'); vib([30, 60, 30]); try { wl && wl.release(); } catch (e) {} };
      go.onclick = () => { if (paused) { paused = false; start = performance.now(); go.textContent = 'Пауза'; lock(); raf = requestAnimationFrame(frame); } else { paused = true; acc += (performance.now() - start) / 1000; cancelAnimationFrame(raf); go.textContent = 'Продолжить'; } };
      this.unmount = () => { cancelAnimationFrame(raf); try { wl && wl.release(); } catch (e) {} };
    } };
  },
  imst() {
    const im = ST.calm.imst, k = dkey(), n = im[k] || 0, days = Object.keys(im).filter(d => im[d] >= 30).length;
    const x = CALM.imst;
    return { title: 'Дыхательные мышцы', backLabel: 'Спокойствие', html: `
    <div class="card center"><p class="foot" style="margin:0">Сегодня</p><div class="big">${n} / ${x.perDay}</div><p class="foot" style="margin:4px 0 14px">вдохов через тренажёр</p>
    <button class="btn" data-act="imst" style="height:64px;font-size:19px">+1 вдох</button>
    <div class="prog"><i style="width:${Math.min(100, n / x.perDay * 100)}%"></i></div>
    <p class="foot" style="margin:12px 0 0">Программа: ${days} из 36 дней (6 недель × 6 дней)</p></div>
    <div class="warn mt">${esc(x.warn)}</div>
    <h2 class="sh">Как делать</h2><div class="card" style="font-size:15px;line-height:1.5">${esc(x.how)}</div>
    <h2 class="sh">Что показало исследование</h2><div class="card" style="font-size:15px;line-height:1.5">${esc(x.why)}<p class="foot" style="margin:8px 0 0">${esc(x.src)}</p></div>` };
  },
  myths() { return { title: 'Мифы о дыхании', backLabel: 'Спокойствие', html: CALM.myths.map(m => `<div class="myth"><b>${esc(m.t)}</b><p>${esc(m.a)}</p></div>`).join('') }; }
};
ACT.imst = () => { const k = dkey(); ST.calm.imst[k] = Math.min(CALM.imst.perDay, (ST.calm.imst[k] || 0) + 1); save(); vib(10); if (ST.calm.imst[k] === CALM.imst.perDay) toast('Норма на сегодня выполнена'); refresh(stack[stack.length - 1]); };

/* ======================= РАСТЕНИЯ ======================= */
let plantTab = 'my';
function dueLabel(p) { const d = plantDue(p); if (d < 0) return `<span class="due late">полить ${-d} ${plural(-d, 'день', 'дня', 'дней')} назад</span>`; if (d === 0) return '<span class="due now">полить сегодня</span>'; return `<span class="due ok">через ${d} ${plural(d, 'день', 'дня', 'дней')}</span>`; }
function plantsHome() {
  const D = ST.date, day = D.start ? daysBetween(parseKey(D.start), new Date()) + 1 : 0, dn = Object.keys(D.done).length;
  const my = ST.plants.map((p, i) => `<div class="pl"><button class="ph" data-go="plants/my/${i}" style="${p.photo ? `background-image:url(${p.photo})` : ''}">${p.photo ? '' : ic('sprout')}</button><button class="pt" style="text-align:left" data-go="plants/my/${i}"><b>${esc(p.name)}</b>${dueLabel(p)}</button><button class="water" data-act="water" data-i="${i}" aria-label="Полить">${ic('drop')}</button></div>`).join('');
  const groups = Object.entries(PLANTS.cats).map(([c, t]) => `<h2 class="sh">${t}</h2><div class="list">${PLANTS.list.filter(p => p.cat === c).map(p => `<button class="row" data-go="plants/info/${p.id}"><div class="rt"><b>${esc(p.n)}</b><small>${esc(p.light)}</small></div>${chev}</button>`).join('')}</div>`).join('');
  return { title: 'Растения', right: `<button class="nbtn" data-act="padd" aria-label="Добавить" style="font-size:26px;line-height:1">+</button>`, html: `
  <div class="seg"><button data-act="ptab" data-t="my" class="${plantTab === 'my' ? 'on' : ''}">Мои растения</button><button data-act="ptab" data-t="lib" class="${plantTab === 'lib' ? 'on' : ''}">Справочник</button></div>
  <button class="feat" data-go="plants/date">${PALM}<b>${D.start ? 'Мой финик · день ' + day : 'Финик из косточки'}</b><small>${D.start ? dn + ' из ' + PLANTS.date.stages.length + ' этапов пройдено' : 'Пошаговая инструкция, уход и дневник роста'}</small></button>
  ${plantTab === 'my' ? `<h2 class="sh">Мои растения</h2>${my || `<div class="card center"><p style="font-weight:600">Здесь будут ваши растения</p><p class="foot" style="margin:6px 0 14px">Добавьте растение — приложение подскажет, когда его полить.</p><button class="btn" data-act="padd">Добавить растение</button></div>`}${my ? `<button class="btn sec mt" data-act="padd">${ic('plus').replace('<svg', '<svg style="width:20px;height:20px"')}Добавить растение</button><p class="foot">Нажмите на капельку, когда полили. Интервал — летний ориентир: зимой большинство растений поливают реже.</p>` : ''}` : groups}` };
}
ACT.ptab = b => { plantTab = b.dataset.t; refresh(stack[stack.length - 1]); };
ACT.water = b => { const p = ST.plants[+b.dataset.i]; p.last = dkey(); (p.notes = p.notes || []).unshift({ d: dkey(), t: 'Полив' }); save(); vib(15); toast(p.name + ': полито'); refresh(stack[stack.length - 1]); };
function compress(file, cb) {
  const r = new FileReader(); r.onload = () => { const im = new Image(); im.onload = () => { const m = 520, s = Math.min(1, m / Math.max(im.width, im.height)); const cv = document.createElement('canvas'); cv.width = Math.round(im.width * s); cv.height = Math.round(im.height * s); cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); cb(cv.toDataURL('image/jpeg', .72)); }; im.src = r.result; }; r.readAsDataURL(file);
}
ACT.padd = () => {
  let photo = null;
  sheet('Новое растение', `<div class="list"><div class="row"><select class="field" id="pt" style="background:none;padding-left:0">${PLANTS.list.map(p => `<option value="${p.id}">${esc(p.n)}</option>`).join('')}<option value="date">Финиковая пальма</option><option value="other">Другое растение</option></select></div><div class="row"><input class="field" id="pn" placeholder="Название, например «Монстера в зале»" style="background:none;padding-left:0" maxlength="40"></div></div>
  <h2 class="sh">Поливать каждые</h2><div class="card step-in"><button data-d="-1">−</button><b id="pd" style="flex:1;text-align:center;font-size:20px">7 дней</b><button data-d="1">+</button></div>
  <h2 class="sh">Фото (необязательно)</h2><label class="btn sec" style="cursor:pointer"><input type="file" accept="image/*" id="pf" hidden>Выбрать фото</label><div id="pprev" class="hero" style="display:none;margin-top:10px"></div>`,
  s => {
    let days = 7; const upd = () => { $('#pd', s).textContent = days + ' ' + plural(days, 'день', 'дня', 'дней'); };
    const sel = $('#pt', s), setT = () => { const p = PLANTS.list.find(x => x.id === sel.value); days = p ? p.days : (sel.value === 'date' ? 5 : 7); upd(); $('#pn', s).placeholder = p ? p.n : (sel.value === 'date' ? 'Финик' : 'Название растения'); };
    sel.onchange = setT; setT();
    s.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { days = Math.max(1, Math.min(60, days + +b.dataset.d)); upd(); });
    s._days = () => days;
    $('#pf', s).onchange = e => { const f = e.target.files[0]; if (f) compress(f, u => { photo = u; const pv = $('#pprev', s); pv.style.display = 'block'; pv.style.backgroundImage = `url(${u})`; }); };
  }, 'Добавить', s => {
    const sel = $('#pt', s).value, ref = PLANTS.list.find(x => x.id === sel);
    const name = $('#pn', s).value.trim() || (ref ? ref.n : sel === 'date' ? 'Финик' : 'Растение');
    ST.plants.push({ name, type: sel, every: s._days(), last: dkey(), photo, added: dkey(), notes: [] });
    save(); plantTab = 'my'; toast('Добавлено: ' + name); refresh(stack[stack.length - 1]);
  });
};
const PLANTV = {
  date() {
    const D = ST.date, G = PLANTS.date, day = D.start ? daysBetween(parseKey(D.start), new Date()) + 1 : 0;
    return { title: 'Финик из косточки', backLabel: 'Растения', html: `
    <p class="lsub">${esc(G.intro)}</p>
    <div class="card">${D.start ? `<div style="display:flex;justify-content:space-between;align-items:baseline"><b style="font-size:17px">Мой финик</b><span class="foot" style="margin:0">с ${fmtDate(parseKey(D.start))}</span></div><div class="big" style="color:#43a047">День ${day}</div><div class="prog"><i style="width:${Object.keys(D.done).length / G.stages.length * 100}%"></i></div>` : `<b style="font-size:17px">Начните выращивать</b><p class="foot" style="margin:6px 0 12px">Отмечайте этапы — приложение запомнит даты, и вы увидите, как растёт ваша пальма.</p><button class="btn" data-act="dstart" style="background:#43a047">Я замочил косточки сегодня</button>`}</div>
    ${D.start ? `<h2 class="sh">Этапы</h2><div class="list">${G.stages.map((s, i) => `<button class="row" data-act="dstage" data-i="${i}"><span class="check${D.done[i] ? ' on' : ''}">${ic('check', '0 0 14 14')}</span><div class="rt"><b>${esc(s)}</b>${D.done[i] ? `<small>${fmtDate(parseKey(D.done[i]))} · день ${daysBetween(parseKey(D.start), parseKey(D.done[i])) + 1}</small>` : ''}</div></button>`).join('')}</div>` : ''}
    <h3 class="st">Как вырастить: по шагам</h3>
    <div class="steps">${G.steps.map(s => `<div class="step"><div><b>${esc(s.t)}</b><p>${esc(s.d)}</p></div></div>`).join('')}</div>
    <h3 class="st">Уход за пальмой</h3>
    <div class="card"><dl class="kv">${G.care.map(c => `<dt>${esc(c[0])}</dt><dd>${esc(c[1])}</dd>`).join('')}</dl></div>
    <h3 class="st">Частые ошибки</h3>
    <div class="list">${G.mistakes.map(m => `<div class="row"><div class="rt"><small style="font-size:15px;color:var(--ink)">${esc(m)}</small></div></div>`).join('')}</div>
    ${D.start ? '<button class="btn red mt2" data-act="dreset">Начать заново</button>' : ''}` };
  },
  info(id) {
    const p = PLANTS.list.find(x => x.id === id);
    return { title: p.n, backLabel: 'Растения', html: `
    <div class="card"><dl class="kv"><dt>Свет</dt><dd>${esc(p.light)}</dd><dt>Полив</dt><dd>${esc(p.water)}</dd><dt>Летом</dt><dd>примерно раз в ${p.days} ${plural(p.days, 'день', 'дня', 'дней')}</dd>${p.pet ? `<dt>Животные</dt><dd>${esc(p.pet)}</dd>` : ''}</dl></div>
    <h2 class="sh">${p.cat === 'seed' ? 'Как вырастить' : 'Советы'}</h2>
    <div class="steps">${p.tips.map(t => `<div class="step"><div><p style="color:var(--ink)">${esc(t)}</p></div></div>`).join('')}</div>
    <button class="btn mt" data-act="paddq" data-id="${p.id}" style="background:#43a047">Добавить в мои растения</button>` };
  },
  my(i) {
    const p = ST.plants[+i]; if (!p) return plantsHome();
    const ref = PLANTS.list.find(x => x.id === p.type);
    return { title: p.name, backLabel: 'Растения', html: `
    <div class="hero" style="${p.photo ? `background-image:url(${p.photo})` : ''}">${p.photo ? '' : ic('sprout').replace('<svg', '<svg style="width:64px;height:64px"')}</div>
    <div class="card" style="display:flex;align-items:center;gap:12px"><div style="flex:1"><b>Полив</b><div class="mt" style="margin-top:4px">${dueLabel(p)}</div></div><button class="btn" style="width:auto;padding:0 20px" data-act="water" data-i="${i}">Полить</button></div>
    <h2 class="sh">Настройки</h2>
    <div class="list"><div class="row"><div class="rt"><b>Поливать каждые</b></div><div class="step-in"><button data-act="pev" data-i="${i}" data-d="-1">−</button><b style="min-width:62px;text-align:center">${p.every} дн.</b><button data-act="pev" data-i="${i}" data-d="1">+</button></div></div>
    <label class="row" style="cursor:pointer"><div class="rt"><b style="color:var(--blue)">${p.photo ? 'Заменить фото' : 'Добавить фото'}</b></div><input type="file" accept="image/*" hidden data-photo="${i}"></label>
    ${ref ? `<button class="row" data-go="plants/info/${ref.id}"><div class="rt"><b>Как ухаживать: ${esc(ref.n)}</b></div>${chev}</button>` : p.type === 'date' ? `<button class="row" data-go="plants/date"><div class="rt"><b>Как ухаживать за фиником</b></div>${chev}</button>` : ''}</div>
    <h2 class="sh">Дневник</h2>
    <div class="card"><div style="display:flex;gap:8px"><input class="field" id="nn" placeholder="Например: новый лист!" maxlength="120"><button class="btn" style="width:auto;padding:0 16px" data-act="pnote" data-i="${i}">OK</button></div>
    ${(p.notes || []).slice(0, 30).map(n => `<div class="note"><i>${fmtDate(parseKey(n.d))}</i>${esc(n.t)}</div>`).join('')}</div>
    <button class="btn red mt2" data-act="pdel" data-i="${i}">Удалить растение</button>`,
    mount(el) { const f = $('[data-photo]', el); if (f) f.onchange = e => { const file = e.target.files[0]; if (file) compress(file, u => { p.photo = u; save(); refresh(stack[stack.length - 1]); }); }; } };
  }
};
ACT.dstart = () => { ST.date.start = dkey(); ST.date.done = { 0: dkey() }; save(); toast('Отлично! День 1'); refresh(stack[stack.length - 1]); };
ACT.dstage = b => { const i = b.dataset.i; if (ST.date.done[i]) delete ST.date.done[i]; else ST.date.done[i] = dkey(); save(); vib(10); refresh(stack[stack.length - 1]); };
ACT.dreset = () => { sheet('Начать заново?', '<p class="foot" style="margin:0 0 8px">Дата начала и отмеченные этапы финика будут удалены.</p>', null, 'Удалить', () => { ST.date = { start: null, done: {} }; save(); refresh(stack[stack.length - 1]); }); };
ACT.paddq = b => { const ref = PLANTS.list.find(x => x.id === b.dataset.id); ST.plants.push({ name: ref.n, type: ref.id, every: ref.days, last: dkey(), photo: null, added: dkey(), notes: [] }); save(); plantTab = 'my'; toast('Добавлено в «Мои растения»'); };
ACT.pev = b => { const p = ST.plants[+b.dataset.i]; p.every = Math.max(1, Math.min(60, p.every + +b.dataset.d)); save(); refresh(stack[stack.length - 1]); };
ACT.pnote = b => { const p = ST.plants[+b.dataset.i], v = $('#nn').value.trim(); if (!v) return; (p.notes = p.notes || []).unshift({ d: dkey(), t: v }); save(); refresh(stack[stack.length - 1]); };
ACT.pdel = b => { const i = +b.dataset.i, p = ST.plants[i]; sheet('Удалить растение?', `<p class="foot" style="margin:0 0 8px">«${esc(p.name)}» и его дневник будут удалены.</p>`, null, 'Удалить', () => { ST.plants.splice(i, 1); save(); goBack(); }); };

/* ======================= ОБЩЕЕ ДЛЯ ЭТАПА 2 ======================= */
const UI = { off: 'any', mood: 'any', place: 'any', os: /android/i.test(navigator.userAgent) ? 'android' : 'ios', food: 'dog', vacc: 'dog', age: 'cat', ageY: 3, rshop: 'store', claim: 'c25', kprod: 2, kunit: 4, kamt: 1, pick: null };
const cur = () => stack[stack.length - 1];
const re = () => refresh(cur());
function segUI(k, opts) { return `<div class="seg">${opts.map(([v, l]) => `<button data-act="seg" data-k="${k}" data-v="${v}" class="${String(UI[k]) === String(v) ? 'on' : ''}">${l}</button>`).join('')}</div>`; }
ACT.seg = b => { const v = b.dataset.v; UI[b.dataset.k] = isNaN(+v) ? v : +v; re(); };
function rowGo(route, color, icon, title, sub, rv) { return `<button class="row ic" data-go="${route}"><div class="chip" style="background:${color}">${ic(icon)}</div><div class="rt"><b>${esc(title)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</div>${rv ? `<span class="rv">${rv}</span>` : ''}${chev}</button>`; }
function guidePage(g, backLabel, extra) {
  return { title: g.n, backLabel, html: `<p class="lsub">${esc(g.sub)}</p>${extra || ''}
  <div class="steps" style="--sc:${g.c}">${g.steps.map(s => `<div class="step"><div><b>${esc(s[0])}</b><p>${esc(s[1])}</p></div></div>`).join('')}</div>
  ${g.no && g.no.length ? `<h3 class="st">Нельзя</h3><div class="list">${g.no.map(n => `<div class="row"><span class="nox">✕</span><div class="rt"><small class="ink">${esc(n)}</small></div></div>`).join('')}</div>` : ''}` };
}
function checklist(items, store, act) { return `<div class="list">${items.map((t, i) => `<button class="row" data-act="${act}" data-i="${i}"><span class="check${store[i] ? ' on' : ''}">${ic('check', '0 0 14 14')}</span><div class="rt"><b>${esc(t)}</b></div></button>`).join('')}</div>`; }
const fmtD = d => fmtDate(d) + (d.getFullYear() !== new Date().getFullYear() ? ' ' + d.getFullYear() : '');
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
let AC = null;
function beep(n = 1, f = 880) { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); AC.resume && AC.resume(); for (let i = 0; i < n; i++) { const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime + i * .28; o.frequency.value = f; o.connect(g); g.connect(AC.destination); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.35, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + .18); o.start(t); o.stop(t + .2); } } catch (e) {} }
async function wakeLock() { try { return await navigator.wakeLock.request('screen'); } catch (e) { return null; } }
const mmss = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + pad(s % 60); };

/* ======================= ПЕРВАЯ ПОМОЩЬ ======================= */
function aidHome() {
  const kd = Object.values(ST.aidkit).filter(Boolean).length;
  return { title: 'Первая помощь', html: `
  <div class="sos"><a href="tel:112" class="sosb">${ic('call')}<span><b>112</b><small>Единый номер</small></span></a><a href="tel:103" class="sosb s2">${ic('call')}<span><b>103</b><small>Скорая</small></span></a></div>
  <p class="foot" style="margin-bottom:6px">112 работает без SIM-карты и без денег на счёте.</p>
  <h2 class="sh">Угроза жизни — действуйте сразу</h2>
  <div class="list">${AID.guides.filter(g => g.top).map(g => rowGo('aid/g/' + g.id, g.c, g.ic, g.n, g.sub)).join('')}${rowGo('aid/cpr', '#d70015', 'timer', 'Метроном для реанимации', 'Ритм 110 нажатий в минуту со звуком')}</div>
  <h2 class="sh">Другие ситуации</h2>
  <div class="list">${AID.guides.filter(g => !g.top).map(g => rowGo('aid/g/' + g.id, g.c, g.ic, g.n, g.sub)).join('')}</div>
  <h2 class="sh">Подготовиться заранее</h2>
  <div class="list">${rowGo('aid/kit', '#ff9500', 'aid', 'Домашняя аптечка', 'Проверьте, всё ли есть', kd + '/' + AID.kit.length)}</div>
  <p class="foot">${esc(AID.src)} Приложение не заменяет очный курс первой помощи: нажатия на грудь лучше один раз отработать на манекене.</p>` };
}
const AIDV = {
  g(id) { const g = AID.guides.find(x => x.id === id); return guidePage(g, 'Первая помощь', `<div class="sos sm"><a href="tel:112" class="sosb">${ic('call')}<span><b>112</b></span></a><a href="tel:103" class="sosb s2">${ic('call')}<span><b>103</b></span></a>${g.cpr ? `<button class="sosb s3" data-go="aid/cpr">${ic('timer')}<span><b>Ритм</b></span></button>` : ''}</div>`); },
  kit() { return { title: 'Аптечка', backLabel: 'Первая помощь', html: `<p class="lsub">Отмечайте, что уже есть дома. Раз в полгода проверяйте сроки годности.</p>${checklist(AID.kit, ST.aidkit, 'akit')}` }; },
  cpr() {
    let t = null, wl = null;
    return { title: 'Метроном', backLabel: 'Назад', large: false, dark: true, html: `
    <div class="bp" style="min-height:calc(100svh - 44px - env(safe-area-inset-top))">
      <div class="seg dk" id="cm">${[['hands', 'Только нажатия'], ['mix', '30 : 2']].map(([v, l]) => `<button data-v="${v}" class="${v === 'hands' ? 'on' : ''}">${l}</button>`).join('')}</div>
      <div class="ring"><div class="c" id="cc" style="background:#ff3b30;transform:scale(.55)"></div><div class="ph" id="cn">Готовы?</div><div class="sec" id="cs">110 в минуту</div></div>
      <div class="bpt" id="ct">Сначала позвоните 112</div>
      <button class="bpb" id="cgo">Начать</button>
      <p style="width:min(86vw,420px);color:#aaa;font-size:14px;text-align:center;line-height:1.45">Центр груди, прямые руки, глубина 5–6 см. Нажимайте на каждый щелчок. Меняйтесь каждые 2 минуты.</p>
    </div>`,
    mount(el) {
      let mode = 'hands', on = false, n = 0, t0 = 0;
      const c = $('#cc', el), cn = $('#cn', el), cs = $('#cs', el), ct = $('#ct', el), go = $('#cgo', el);
      $('#cm', el).onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; mode = b.dataset.v; el.querySelectorAll('#cm button').forEach(z => z.classList.toggle('on', z === b)); n = 0; };
      const tick = () => {
        if (!on) return;
        if (mode === 'mix' && n === 30) { n = 0; cn.textContent = '2 вдоха'; cs.textContent = 'по 1 секунде'; beep(2, 520); t = setTimeout(tick, 5000); return; }
        n++; beep(1, 1000); c.style.transition = 'none'; c.style.transform = 'scale(.7)'; requestAnimationFrame(() => { c.style.transition = 'transform .4s'; c.style.transform = 'scale(.55)'; });
        cn.textContent = mode === 'mix' ? n + ' / 30' : 'Нажимайте'; cs.textContent = '110 в минуту';
        const el2 = (performance.now() - t0) / 1000; ct.textContent = mmss(el2) + (Math.floor(el2 / 120) > 0 && el2 % 120 < 6 ? ' · смените человека' : '');
        t = setTimeout(tick, 545);
      };
      go.onclick = async () => { on = !on; if (on) { t0 = performance.now(); n = 0; go.textContent = 'Стоп'; wl = await wakeLock(); tick(); } else { clearTimeout(t); go.textContent = 'Начать'; cn.textContent = 'Остановлено'; try { wl && wl.release(); } catch (e) {} } };
      this.unmount = () => { on = false; clearTimeout(t); try { wl && wl.release(); } catch (e) {} };
    } };
  }
};
ACT.akit = b => { const i = b.dataset.i; ST.aidkit[i] = !ST.aidkit[i]; save(); vib(10); re(); };

/* ======================= БЕЗ ТЕЛЕФОНА ======================= */
function offStats() { const k = dkey(), S = ST.off.sess; return { today: S.filter(s => s.d === k).reduce((a, s) => a + s.min, 0), total: S.reduce((a, s) => a + s.min, 0), n: S.length }; }
function chDay() { return ST.off.ch.start ? Math.min(30, daysBetween(parseKey(ST.off.ch.start), new Date()) + 1) : 0; }
function hm(m) { return m >= 60 ? Math.floor(m / 60) + ' ч' + (m % 60 ? ' ' + m % 60 + ' мин' : '') : m + ' мин'; }
function offHome() {
  const s = offStats(), d = chDay(), run = ST.off.run;
  return { title: 'Без телефона', html: `
  <p class="lsub">Меньше ленты — больше жизни. Только то, что проверено исследованиями.</p>
  <button class="putb" data-go="offline/timer">${ic('phone')}<div><b>${run ? 'Телефон отложен' : 'Положи телефон'}</b><small>${run ? 'Осталось ' + Math.max(1, Math.ceil((run.end - Date.now()) / 60000)) + ' мин — откройте, чтобы проверить' : 'Таймер: отложите телефон и займитесь делом'}</small></div></button>
  <div class="card stat3"><div><b>${hm(s.today)}</b><small>сегодня без телефона</small></div><div><b>${hm(s.total)}</b><small>всего</small></div><div><b>${s.n}</b><small>${plural(s.n, 'сессия', 'сессии', 'сессий')}</small></div></div>
  <h2 class="sh">Программа</h2>
  <div class="list">${rowGo('offline/ch', '#ff9500', 'cal', 'Челлендж на 30 дней', d ? 'День ' + d + ': ' + OFF.challenge[d - 1] : 'По одному маленькому шагу в день', d ? Object.keys(ST.off.ch.done).length + '/30' : '')}
  ${rowGo('offline/ideas', '#ffcc00', 'star', 'Чем заняться вместо телефона', OFF.ideas.length + ' идей с фильтрами')}
  ${rowGo('offline/set', '#8e8e93', 'list', 'Настройки телефона', 'Лимиты, серый экран, уведомления')}
  ${rowGo('offline/res', '#34c759', 'book', 'Что говорят исследования', OFF.research.length + ' исследований')}</div>` };
}
let offDone = null;
const OFFV = {
  timer() {
    const run = ST.off.run; let iv = null;
    if (!run) {
      const goal = UI.offGoal || 30;
      return { title: 'Положи телефон', backLabel: 'Без телефона', large: false, html: `
      ${offDone ? `<div class="card center okc"><div class="big" style="color:var(--green)">+${offDone} мин</div><p class="foot" style="margin:4px 0 0">Отлично! Записано в статистику.</p></div>` : ''}
      <div class="card center mt"><p class="foot" style="margin:0">Сколько будете без телефона?</p><div class="big" style="margin:6px 0 12px">${hm(goal)}</div>
      <div class="chips">${[15, 30, 45, 60, 90, 120].map(m => `<button data-act="ogoal" data-m="${m}" class="${m === goal ? 'on' : ''}">${hm(m)}</button>`).join('')}</div>
      <button class="btn mt" data-act="ostart" style="background:var(--orange)">Начать</button></div>
      <h2 class="sh">Как это работает</h2>
      <div class="card txt">Нажмите «Начать», заблокируйте экран и положите телефон подальше — лучше в другую комнату. Таймер идёт, даже если экран выключен. Если откроете приложение раньше времени, оно напомнит, сколько осталось. Сигнала в конце нет: вернитесь, когда закончите дело.</div>
      <h2 class="sh">Пока телефон лежит</h2><div class="list">${OFF.ideas.filter(x => x[1] <= goal).sort(() => Math.random() - .5).slice(0, 3).map(x => `<div class="row"><div class="rt"><b>${esc(x[0])}</b></div></div>`).join('')}</div>` , mount() { offDone = null; } };
    }
    return { title: 'Положи телефон', backLabel: 'Без телефона', large: false, html: `
    <div class="card center"><p class="foot" style="margin:0">Осталось</p><div class="big" id="orem" style="font-size:56px">${mmss((run.end - Date.now()) / 1000)}</div>
    <div class="prog"><i id="opr" style="background:var(--orange);width:0"></i></div>
    <p class="foot" style="margin:12px 0 0">${run.peeks ? 'Подглядываний: ' + run.peeks + '. ' : ''}Заблокируйте экран и отложите телефон.</p></div>
    <button class="btn red mt2" data-act="ogive">Сдаться</button>`,
    mount(el) {
      const upd = () => { const r = ST.off.run; if (!r) return; const left = (r.end - Date.now()) / 1000; if (left <= 0) { finishOff(); return; } $('#orem', el).textContent = mmss(left); $('#opr', el).style.width = (100 - left / (r.goal * 60) * 100) + '%'; };
      upd(); iv = setInterval(upd, 1000);
      this.unmount = () => clearInterval(iv);
    } };
  },
  ch() {
    const d = chDay(), done = ST.off.ch.done;
    if (!d) return { title: 'Челлендж 30 дней', backLabel: 'Без телефона', html: `<div class="card center"><div class="big" style="color:var(--orange)">30 дней</div><p class="foot" style="margin:6px 0 14px">Каждый день — одно маленькое задание. Без запретов «навсегда»: просто учимся пользоваться телефоном осознанно.</p><button class="btn" data-act="chstart" style="background:var(--orange)">Начать сегодня</button></div><h2 class="sh">Что будет</h2><div class="list">${OFF.challenge.slice(0, 5).map((t, i) => `<div class="row"><span class="dn">${i + 1}</span><div class="rt"><b>${esc(t)}</b></div></div>`).join('')}<div class="row"><div class="rt"><small>…и ещё 25 заданий</small></div></div></div>` };
    const n = Object.keys(done).length;
    return { title: 'Челлендж 30 дней', backLabel: 'Без телефона', html: `
    <div class="card"><div style="display:flex;justify-content:space-between;align-items:baseline"><b style="font-size:17px">День ${d} из 30</b><span class="foot" style="margin:0">выполнено ${n}</span></div><div class="prog"><i style="width:${n / 30 * 100}%;background:var(--orange)"></i></div>
    <p class="mt" style="font-size:17px;font-weight:600">${esc(OFF.challenge[d - 1])}</p>
    <button class="btn mt" data-act="chtick" data-i="${d - 1}" style="background:${done[d - 1] ? 'var(--green)' : 'var(--orange)'}">${done[d - 1] ? 'Сделано ✓' : 'Отметить выполненным'}</button></div>
    <h2 class="sh">Все дни</h2>
    <div class="list">${OFF.challenge.map((t, i) => `<button class="row${i >= d ? ' dim2' : ''}" ${i < d ? `data-act="chtick" data-i="${i}"` : ''}><span class="check${done[i] ? ' on' : ''}">${ic('check', '0 0 14 14')}</span><div class="rt"><b>${i + 1}. ${esc(t)}</b></div></button>`).join('')}</div>
    <button class="btn red mt2" data-act="chreset">Начать заново</button>` };
  },
  ideas() {
    const L = OFF.ideas.filter(x => (UI.off === 'any' || x[1] <= UI.off) && (UI.mood === 'any' || x[2] === UI.mood) && (UI.place === 'any' || x[3] === UI.place));
    const pick = UI.pick != null ? OFF.ideas[UI.pick] : null;
    return { title: 'Чем заняться', backLabel: 'Без телефона', html: `
    <button class="btn" data-act="surprise" style="background:linear-gradient(135deg,#ffcc00,#ff9500)">${ic('star').replace('<svg', '<svg style="width:20px;height:20px"')} Удиви меня</button>
    ${pick ? `<div class="card idea mt"><b>${esc(pick[0])}</b><small>${pick[1] >= 60 ? 'час и больше' : 'до ' + pick[1] + ' мин'} · ${pick[2] === 'a' ? 'активно' : 'спокойно'} · ${pick[3] === 'h' ? 'дома' : 'на улице'}</small></div>` : ''}
    <h2 class="sh">Сколько есть времени</h2>${segUI('off', [['any', 'Любое'], [5, '5 мин'], [15, '15'], [30, '30'], [60, 'Час+']])}
    <h2 class="sh">Настроение и место</h2>${segUI('mood', [['any', 'Любое'], ['a', 'Активно'], ['c', 'Спокойно']])}${segUI('place', [['any', 'Везде'], ['h', 'Дома'], ['o', 'На улице']])}
    <h2 class="sh">${L.length} ${plural(L.length, 'идея', 'идеи', 'идей')}</h2>
    <div class="list">${L.map(x => `<div class="row"><div class="rt"><b>${esc(x[0])}</b><small>${x[1] >= 60 ? 'час+' : 'до ' + x[1] + ' мин'} · ${x[3] === 'h' ? 'дома' : 'на улице'}</small></div></div>`).join('')}</div>` , mount() { UI.pick = null; } };
  },
  set() {
    const L = OFF.settings[UI.os];
    return { title: 'Настройки телефона', backLabel: 'Без телефона', html: `${segUI('os', [['ios', 'iPhone'], ['android', 'Android']])}
    ${L.map(x => `<h3 class="st" style="font-size:19px">${esc(x.t)}</h3><div class="steps" style="--sc:#8e8e93">${x.s.map(s => `<div class="step"><div><p class="ink">${esc(s)}</p></div></div>`).join('')}</div>`).join('')}
    <h3 class="st">Простые трюки</h3><div class="list">${OFF.settings.any.map(s => `<div class="row"><div class="rt"><small class="ink">${esc(s)}</small></div></div>`).join('')}</div>` };
  },
  res() {
    return { title: 'Исследования', backLabel: 'Без телефона', html: `<p class="lsub">Нажмите, чтобы прочитать подробнее.</p>${OFF.research.map((t, i) => { const l = LV[t.lvl]; return `<div class="tip"><button data-act="tip"><span class="tt">${esc(t.t)}</span><span class="lv ${l[0]}">${l[1]}</span><svg class="arr chev" viewBox="0 0 8 13">${P.chev}</svg></button><div class="tb">${esc(t.d)}<div class="why"><b>Что сделать: </b>${esc(t.tip)}<i>Источник: ${esc(t.src)}</i></div></div></div>`; }).join('')}` };
  }
};
function finishOff() { const r = ST.off.run; if (!r) return; ST.off.sess.push({ d: dkey(), min: r.goal }); ST.off.sess = ST.off.sess.slice(-500); ST.off.run = null; offDone = r.goal; save(); vib([40, 60, 40]); beep(3, 880); if (cur().route === 'offline/timer') re(); }
ACT.ogoal = b => { UI.offGoal = +b.dataset.m; re(); };
ACT.ostart = () => { const g = UI.offGoal || 30; ST.off.run = { start: Date.now(), end: Date.now() + g * 60000, goal: g, peeks: 0 }; save(); toast('Таймер пошёл. Заблокируйте экран'); re(); };
ACT.ogive = () => sheet('Сдаться?', '<p class="foot" style="margin:0 0 8px">Сессия не будет засчитана. Ничего страшного — попробуйте таймер покороче.</p>', null, 'Сдаться', () => { ST.off.run = null; save(); re(); });
ACT.chstart = () => { ST.off.ch = { start: dkey(), done: {} }; save(); re(); };
ACT.chtick = b => { const i = b.dataset.i, D = ST.off.ch.done; if (D[i]) delete D[i]; else { D[i] = dkey(); vib(15); if (Object.keys(D).length === 30) toast('Челлендж пройден! Вы молодец'); } save(); re(); };
ACT.chreset = () => sheet('Начать заново?', '<p class="foot" style="margin:0 0 8px">Прогресс челленджа будет сброшен.</p>', null, 'Сбросить', () => { ST.off.ch = { start: null, done: {} }; save(); re(); });
ACT.surprise = () => { const L = OFF.ideas.map((x, i) => i).filter(i => { const x = OFF.ideas[i]; return (UI.off === 'any' || x[1] <= UI.off) && (UI.mood === 'any' || x[2] === UI.mood) && (UI.place === 'any' || x[3] === UI.place) && i !== UI.pick; }); if (!L.length) { toast('Нет идей с такими фильтрами'); return; } UI.pick = L[Math.floor(Math.random() * L.length)]; vib(10); const p = cur(); refresh(p); $('.scroll', p.el).scrollTo({ top: 0, behavior: 'smooth' }); };
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return;
  const r = ST.off.run; if (!r) return;
  if (Date.now() >= r.end) { finishOff(); if (cur().route !== 'offline/timer') toast('Таймер «Положи телефон» выполнен: +' + offDone + ' мин'); }
  else if (Date.now() - r.start > 5000) { r.peeks = (r.peeks || 0) + 1; save(); toast('Ещё ' + Math.ceil((r.end - Date.now()) / 60000) + ' мин. Положите телефон обратно'); if (cur().route === 'offline/timer') re(); }
});

/* ======================= ПРАВА ПОКУПАТЕЛЯ ======================= */
function rightsHome() {
  const store = UI.rshop === 'store', d0 = UI.rdate ? parseKey(UI.rdate) : new Date();
  const lim = (n, label, note) => { const d = addDays(d0, n), left = daysBetween(new Date(), d); return `<div class="row"><div class="rt"><b>${label}</b><small>${note}</small></div><span class="due ${left < 0 ? 'late' : left <= 2 ? 'now' : 'ok'}">${left < 0 ? 'срок прошёл' : 'до ' + fmtD(d)}</span></div>`; };
  return { title: 'Права покупателя', html: `
  <p class="lsub">По закону «О защите прав потребителей». Узнайте свои сроки и составьте претензию за минуту.</p>
  <h2 class="sh">Калькулятор сроков</h2>
  ${segUI('rshop', [['store', 'В магазине'], ['online', 'В интернете']])}
  <div class="list"><div class="row"><div class="rt"><b>${store ? 'Дата покупки' : 'Дата получения'}</b></div><input type="date" class="tin" id="rdate" value="${dkey(d0)}"></div>
  ${store ? lim(14, 'Вернуть или обменять без брака', '14 дней, не считая дня покупки') : lim(7, 'Вернуть без объяснения причин', '7 дней после получения')}
  ${!store ? lim(90, 'Если не дали информацию о возврате', '3 месяца после получения') : ''}
  ${lim(15, 'Техника с браком: деньги или замена', '15 дней для технически сложных товаров')}
  ${lim(730, 'Брак, если гарантии нет', '2 года')}</div>
  <h2 class="sh">Ситуации</h2>
  <div class="list">${RIGHTS.topics.map(t => rowGo('rights/t/' + t.id, t.c, t.ic, t.n, t.sub)).join('')}</div>
  <h2 class="sh">Инструменты</h2>
  <div class="list">${rowGo('rights/claim', '#34c759', 'doc', 'Составить претензию', 'Заполните поля — текст готов')}</div>
  <p class="foot">Это справка, а не юридическая консультация. Сложный случай — бесплатно проконсультируйтесь в Роспотребнадзоре или центре защиты прав потребителей вашего региона.</p>`,
  mount(el) { $('#rdate', el).addEventListener('change', e => { if (e.target.value) { UI.rdate = e.target.value; re(); } }); } };
}
const RIGHTSV = {
  t(id) {
    const t = RIGHTS.topics.find(x => x.id === id);
    return { title: t.n, backLabel: 'Права', html: `<p class="lsub">${esc(t.sub)}</p>${t.myths ? t.myths.map(m => `<div class="myth say"><b>${esc(m[0])}</b><p>${esc(m[1])}</p></div>`).join('') : t.body.map(b => `<div class="card art"><b>${esc(b[0])}</b><p>${esc(b[1])}</p></div>`).join('')}
    ${id !== 'where' ? `<button class="btn mt" data-go="rights/claim">Составить претензию</button>` : ''}` };
  },
  claim() {
    const R = ST.rights, c = RIGHTS.claims.find(x => x.id === UI.claim);
    const f = (id, label, ph, v, type) => `<div class="fl"><label for="${id}">${label}</label><input class="field" id="${id}" ${type ? `type="${type}"` : ''} placeholder="${ph}" value="${esc(v || '')}"></div>`;
    return { title: 'Претензия', backLabel: 'Права', html: `
    <h2 class="sh" style="margin-top:0">Что требуете</h2>
    <div class="list">${RIGHTS.claims.map(x => `<button class="row" data-act="seg" data-k="claim" data-v="${x.id}"><span class="radio${x.id === UI.claim ? ' on' : ''}"></span><div class="rt"><b>${esc(x.n)}</b><small>${x.law} ЗоЗПП</small></div></button>`).join('')}</div>
    <h2 class="sh">Данные</h2>
    <div class="card fls">${f('cseller', 'Кому (продавец, ИП или ООО)', 'ООО «Магазин»', R.seller)}${f('cname', 'Ваши ФИО', 'Иванов Иван Иванович', R.name)}${f('ccont', 'Телефон или адрес для ответа', '+7 900 000-00-00', R.cont)}${f('citem', UI.claim === 'c32' ? 'Услуга / договор' : 'Товар', UI.claim === 'c32' ? 'Абонемент в фитнес-клуб' : 'Кроссовки, модель, артикул', R.item)}
    <div class="row2">${f('cdate', 'Дата покупки', '', R.date || dkey(), 'date')}${f('cprice', 'Цена, ₽', '4450', R.price, 'number')}</div>
    ${UI.claim === 'c32' ? '' : f('creason', UI.claim === 'c18' ? 'В чём недостаток' : UI.claim === 'c25' ? 'Почему не подошёл (необязательно)' : 'Комментарий (необязательно)', UI.claim === 'c18' ? 'отклеилась подошва через 2 недели носки' : 'размеру', R.reason)}</div>
    <h2 class="sh">Готовый текст</h2>
    <div class="card"><pre class="claim" id="ctext"></pre></div>
    <div class="row2 mt"><button class="btn" data-act="ccopy">Копировать</button><button class="btn tint" data-act="cshare">Поделиться</button></div>
    <p class="foot">Распечатайте в 2 экземплярах и отдайте продавцу: на вашем пусть поставит дату получения и подпись. Отказываются — отправьте заказным письмом с описью вложения.</p>`,
    mount(el) {
      const build = () => {
        const g = id => { const x = $('#' + id, el); return x ? x.value.trim() : ''; };
        Object.assign(ST.rights, { seller: g('cseller'), name: g('cname'), cont: g('ccont'), item: g('citem'), date: g('cdate'), price: g('cprice'), reason: g('creason') }); save();
        const d = { item: g('citem') || '__________', price: g('cprice') || '_____', reason: g('creason') };
        const dt = g('cdate') ? fmtDate(parseKey(g('cdate'))) + ' ' + parseKey(g('cdate')).getFullYear() + ' г.' : '__.__.____';
        $('#ctext', el).textContent = `Кому: ${g('cseller') || '____________________'}\nОт: ${g('cname') || '____________________'}\nКонтакты: ${g('ccont') || '____________________'}\n\nПРЕТЕНЗИЯ\n\n${dt} ${UI.claim === 'c32' ? 'мной оплачена услуга' : 'мной приобретён товар'} «${d.item}» стоимостью ${d.price} руб.\n\n${c.text(d)}\n\nОтвет прошу направить по контактам, указанным выше.\n\nПриложение: копия чека или иного документа об оплате.\n\nДата: ____________     Подпись: ____________`;
      };
      el.querySelectorAll('.field').forEach(x => x.addEventListener('input', build)); build();
    } };
  }
};
ACT.ccopy = () => { const t = $('#ctext').textContent; (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast('Текст скопирован'), () => { const r = document.createRange(); r.selectNodeContents($('#ctext')); const s = getSelection(); s.removeAllRanges(); s.addRange(r); toast('Выделено — нажмите «Скопировать»'); }); };
ACT.cshare = () => { const t = $('#ctext').textContent; if (navigator.share) navigator.share({ title: 'Претензия', text: t }).catch(() => {}); else ACT.ccopy(); };

/* ======================= КУХНЯ ======================= */
function kitHome() {
  const T = ST.kit;
  return { title: 'Кухня', html: `
  <h2 class="sh" style="margin-top:0">Таймеры</h2>
  <div id="ktl">${kitTimers()}</div>
  <div class="chips">${KITCHEN.timers.map(([n, m], i) => `<button data-act="kstart" data-i="${i}">${esc(n)} · ${m} мин</button>`).join('')}<button data-act="kcustom" class="add">${ic('plus').replace('<svg', '<svg style="width:14px;height:14px;vertical-align:-2px"')} Свой</button></div>
  <p class="foot">Время — после закипания воды. Сигнал звучит, пока приложение открыто: не блокируйте экран или поставьте ещё будильник.</p>
  <h2 class="sh">Шпаргалки</h2>
  <div class="list">${rowGo('kitchen/cook', '#ff9500', 'timer', 'Сколько варить', 'Крупы, яйца, овощи, мясо')}
  ${rowGo('kitchen/measure', '#5856d6', 'scale', 'Граммы в ложках и стаканах', 'Конвертер для 18 продуктов')}
  ${rowGo('kitchen/subs', '#34c759', 'q', 'Чем заменить', 'Если чего-то нет под рукой')}
  ${rowGo('kitchen/store', '#30b0c7', 'snow', 'Хранение и безопасность', 'Сроки в холодильнике, температуры')}</div>`,
  mount(el) { const iv = setInterval(() => { const x = $('#ktl', el); if (x) x.innerHTML = kitTimers(); }, 1000); this.unmount = () => clearInterval(iv); } };
}
function kitTimers() {
  if (!ST.kit.length) return '';
  return `<div class="list" style="margin-bottom:10px">${ST.kit.map((t, i) => { const left = (t.end - Date.now()) / 1000; return `<div class="row${left <= 0 ? ' ring2' : ''}"><div class="rt"><b>${esc(t.n)}</b><small>${t.min} мин</small></div><span class="ktime">${left > 0 ? mmss(left) : 'Готово!'}</span><button class="nbtn" data-act="kstop" data-i="${i}">${left > 0 ? 'Отмена' : 'OK'}</button></div>`; }).join('')}</div>`;
}
function startKit(n, min) { ST.kit.push({ n, min, end: Date.now() + min * 60000 }); save(); beep(1, 660); toast('Таймер: ' + n + ' — ' + min + ' мин'); re(); }
ACT.kstart = b => { const [n, m] = KITCHEN.timers[+b.dataset.i]; startKit(n, m); };
ACT.kstop = b => { ST.kit.splice(+b.dataset.i, 1); save(); re(); };
ACT.kcustom = () => { let m = 10; sheet('Свой таймер', `<input class="field" id="kn" placeholder="Название (необязательно)" maxlength="30"><div class="card mt center"><div class="step-in" style="justify-content:center"><button id="km">−</button><b id="kv" style="min-width:100px;font-size:22px">10 мин</b><button id="kp">+</button></div></div>`, s => { const u = d => { m = Math.max(1, Math.min(240, m + d)); $('#kv', s).textContent = m + ' мин'; }; $('#km', s).onclick = () => u(m > 10 ? -5 : -1); $('#kp', s).onclick = () => u(m >= 10 ? 5 : 1); }, 'Старт', s => { startKit($('#kn', s).value.trim() || 'Таймер', m); }); };
setInterval(() => { let hit = false; ST.kit.forEach(t => { if (!t.rang && Date.now() >= t.end) { t.rang = 1; hit = true; toast('Готово: ' + t.n); } }); if (hit) { save(); vib([200, 100, 200, 100, 200]); beep(4, 988); } }, 1000);
const KITV = {
  cook() { return { title: 'Сколько варить', backLabel: 'Кухня', html: KITCHEN.cook.map(([g, L]) => `<h2 class="sh">${esc(g)}</h2><div class="list">${L.map(r => `<div class="row"><div class="rt"><b>${esc(r[0])}</b>${r[1] ? `<small>крупа : вода — ${r[1]}</small>` : ''}</div><span class="rv">${r[2]}</span></div>`).join('')}</div>`).join('') + '<p class="foot">Время ориентировочное: зависит от сорта, размера и плиты. Проверяйте на вкус.</p>' }; },
  measure() {
    const D = KITCHEN.dens, U = KITCHEN.units, p = D[UI.kprod], u = U[UI.kunit];
    const g = v => { const x = v * p[1]; return x < 10 ? x.toFixed(1).replace('.', ',') : Math.round(x); };
    return { title: 'Меры и вес', backLabel: 'Кухня', html: `
    <div class="card"><div class="fl"><label>Продукт</label><select class="field" id="kp2">${D.map((d, i) => `<option value="${i}" ${i === UI.kprod ? 'selected' : ''}>${esc(d[0])}</option>`).join('')}</select></div>
    <div class="row2 mt"><div class="fl"><label>Сколько</label><input class="field" id="ka" type="number" inputmode="decimal" min="0" step="0.5" value="${UI.kamt}"></div><div class="fl"><label>Чего</label><select class="field" id="ku">${U.map((x, i) => `<option value="${i}" ${i === UI.kunit ? 'selected' : ''}>${esc(x[0])}</option>`).join('')}</select></div></div>
    <div class="center mt2"><div class="big" style="color:#ff375f">≈ ${g(UI.kamt * u[1])} г</div></div></div>
    <h2 class="sh">${esc(p[0])}: все меры</h2>
    <div class="list">${U.slice(0, 5).map(x => `<div class="row"><div class="rt"><b>${esc(x[0])}</b><small>${x[1]} мл</small></div><span class="rv">${g(x[1])} г</span></div>`).join('')}</div>
    <p class="foot">Ложки — ровные, без горки (с горкой обычно в 1,5–2 раза больше). Мука взята насыпанная ложкой, без утрамбовки. Вес примерный: зависит от помола и влажности. Точнее — кухонные весы.</p>`,
    mount(el) { const u = () => { UI.kprod = +$('#kp2', el).value; UI.kunit = +$('#ku', el).value; UI.kamt = Math.max(0, parseFloat(String($('#ka', el).value).replace(',', '.')) || 0); }; $('#kp2', el).onchange = () => { u(); re(); }; $('#ku', el).onchange = () => { u(); re(); }; $('#ka', el).onchange = () => { u(); re(); }; } };
  },
  subs() { return { title: 'Чем заменить', backLabel: 'Кухня', html: KITCHEN.subs.map(s => `<div class="card art"><b>${esc(s[0])}</b><p>${esc(s[1])}</p></div>`).join('') }; },
  store() {
    return { title: 'Хранение', backLabel: 'Кухня', html: `<h2 class="sh" style="margin-top:0">В холодильнике до +4 °C</h2><div class="list">${KITCHEN.store.map(s => `<div class="row"><div class="rt"><b>${esc(s[0])}</b></div><span class="rv">${esc(s[1])}</span></div>`).join('')}</div>
    <h2 class="sh">Главные правила</h2>${KITCHEN.rules.map(s => `<div class="card art"><b>${esc(s[0])}</b><p>${esc(s[1])}</p></div>`).join('')}
    <h2 class="sh">Готово, если внутри не меньше</h2><div class="list">${KITCHEN.temps.map(s => `<div class="row"><div class="rt"><b>${esc(s[0])}</b></div><span class="rv">${esc(s[1])}</span></div>`).join('')}</div>
    <p class="foot">${esc(KITCHEN.src)}</p>` };
  }
};

/* ======================= ЧС ======================= */
function safeHome() {
  const bd = Object.values(ST.bag).filter(Boolean).length;
  return { title: 'ЧС и безопасность', html: `
  <div class="callg">${SAFE.calls.map(c => `<a href="tel:${c[0]}" class="callb${c[0] === '112' ? ' wide' : ''}" style="--cc:${c[3]}"><b>${c[0]}</b><span>${c[1]}</span>${c[2] ? `<small>${c[2]}</small>` : ''}</a>`).join('')}</div>
  <h2 class="sh">Что делать, если</h2>
  <div class="list">${SAFE.guides.map(g => rowGo('safety/g/' + g.id, g.c, g.ic, g.n, g.sub)).join('')}</div>
  <h2 class="sh">Подготовиться</h2>
  <div class="list">${rowGo('safety/bag', '#ff9500', 'bag', 'Тревожный чемоданчик', 'Чек-лист: что собрать заранее', bd + '/' + SAFE.bag.length)}
  ${rowGo('safety/scam', '#ff2d55', 'call', 'Телефонные мошенники', '7 правил, которые спасут деньги')}</div>
  <p class="foot">По рекомендациям МЧС России и служб экстренного реагирования. При реальной угрозе слушайте указания спасателей и сообщения по радио и ТВ.</p>` };
}
const SAFEV = {
  g(id) { return guidePage(SAFE.guides.find(x => x.id === id), 'ЧС', `<div class="sos sm"><a href="tel:112" class="sosb">${ic('call')}<span><b>112</b></span></a></div>`); },
  bag() { return { title: 'Тревожный чемоданчик', backLabel: 'ЧС', html: `<p class="lsub">Соберите в рюкзак и храните у выхода. Раз в полгода меняйте воду и еду, проверяйте батарейки.</p>${checklist(SAFE.bag, ST.bag, 'sbag')}` }; },
  scam() { return { title: 'Мошенники', backLabel: 'ЧС', html: `<div class="warn">Главное правило: кладите трубку и перезванивайте сами по официальному номеру.</div><div class="mt">${SAFE.scam.map(s => `<div class="card art"><b>${esc(s[0])}</b><p>${esc(s[1])}</p></div>`).join('')}</div>` }; }
};
ACT.sbag = b => { const i = b.dataset.i; ST.bag[i] = !ST.bag[i]; save(); vib(10); re(); };

/* ======================= СПИНА И ГЛАЗА ======================= */
function bodyStreak() { let n = 0; const d = new Date(); if (!ST.body.days[dkey(d)]) d.setDate(d.getDate() - 1); while (ST.body.days[dkey(d)]) { n++; d.setDate(d.getDate() - 1); } return n; }
function bodyHome() {
  const st = bodyStreak(), tot = Object.keys(ST.body.days).length;
  return { title: 'Спина и глаза', html: `
  <p class="lsub">Короткие разминки с таймером — для тех, кто много сидит и смотрит в экран.</p>
  <div class="card" style="display:flex;gap:24px;align-items:center"><div><div class="big" style="font-size:30px">${st}</div><small class="foot" style="margin:0">${plural(st, 'день', 'дня', 'дней')} подряд</small></div><div><div class="big" style="font-size:30px">${tot}</div><small class="foot" style="margin:0">всего дней</small></div><div style="flex:1;text-align:right;font-size:28px">${ST.body.days[dkey()] ? '<span style="color:var(--green)">✓</span>' : ''}</div></div>
  <h2 class="sh">Разминки</h2>
  ${BODY.programs.map(p => { const s = p.ex.reduce((a, e) => a + e[1], 0) + (p.ex.length - 1) * 5; return `<button class="pl" data-go="body/run/${p.id}"><div class="ph" style="background:${p.c};color:#fff">${ic(p.id === 'eyes' ? 'eye' : 'heart')}</div><div class="pt"><b>${esc(p.n)}</b><small>${esc(p.sub)} · ${p.ex.length} ${plural(p.ex.length, 'упражнение', 'упражнения', 'упражнений')} · ${Math.round(s / 60)} мин</small></div>${chev}</button>`; }).join('')}
  <h2 class="sh">Знать</h2>
  <div class="list">${rowGo('body/facts', '#34c759', 'book', 'Что говорят исследования', 'Осанка, боль в спине, 20-20-20')}
  ${rowGo('body/red', '#ff3b30', 'alert', 'Когда срочно к врачу', 'Тревожные симптомы')}</div>
  <p class="foot">Упражнения не должны вызывать острую боль. Если больно — остановитесь. При хронической боли сначала посоветуйтесь с врачом.</p>` };
}
const BODYV = {
  run(id) {
    const P2 = BODY.programs.find(x => x.id === id); let tm = null, wl = null;
    return { title: P2.n, backLabel: 'Назад', large: false, dark: true, html: `
    <div class="bp" style="min-height:calc(100svh - 44px - env(safe-area-inset-top));gap:22px">
      <div class="bpt" id="xi">${P2.ex.length} ${plural(P2.ex.length, 'упражнение', 'упражнения', 'упражнений')}</div>
      <div class="ring"><svg viewBox="0 0 100 100" class="pr"><circle cx="50" cy="50" r="45" stroke="rgba(255,255,255,.12)"/><circle id="xr" cx="50" cy="50" r="45" stroke="${P2.c}" stroke-dasharray="282.7" stroke-dashoffset="0"/></svg><div class="ph" id="xn">${esc(P2.n)}</div><div class="sec" id="xs" style="font-size:28px;opacity:1;font-weight:600"></div></div>
      <p id="xh" style="width:min(86vw,420px);color:#ddd;font-size:16px;text-align:center;line-height:1.45;min-height:70px">${esc(P2.sub)}. Нажмите «Начать».</p>
      <div style="display:flex;gap:10px;width:min(80vw,320px)"><button class="bpb" id="xgo" style="flex:1">Начать</button><button class="bpb" id="xsk" style="width:auto;padding:0 18px;background:rgba(255,255,255,.14);color:#fff">Дальше</button></div>
    </div>`,
    mount(el) {
      const st = { i: -1, rest: false, left: 0, dur: 1, on: false, last: 0 };
      const xn = $('#xn', el), xs = $('#xs', el), xh = $('#xh', el), xi = $('#xi', el), xr = $('#xr', el), go = $('#xgo', el);
      const show = () => { const e = P2.ex[st.i]; if (st.rest) { xn.textContent = 'Отдых'; xh.textContent = 'Дальше: ' + P2.ex[st.i + 1][0]; } else { xn.textContent = e[0]; xh.textContent = e[2]; } xi.textContent = (st.i + 1) + ' / ' + P2.ex.length; };
      const next = () => {
        if (!st.rest && st.i < P2.ex.length - 1 && st.i >= 0) { st.rest = true; st.left = st.dur = 5; beep(1, 660); }
        else { st.rest = false; st.i++; if (st.i >= P2.ex.length) return done(); st.left = st.dur = P2.ex[st.i][1]; beep(2, 880); vib(20); }
        show();
      };
      const done = () => { clearInterval(tm); st.on = false; ST.body.days[dkey()] = (ST.body.days[dkey()] || 0) + 1; save(); xn.textContent = 'Готово!'; xs.textContent = ''; xh.textContent = 'Серия: ' + bodyStreak() + ' ' + plural(bodyStreak(), 'день', 'дня', 'дней') + '. Отличная работа.'; xr.style.strokeDashoffset = 0; go.textContent = 'Ещё раз'; st.i = -1; beep(3, 1046); vib([30, 60, 30]); try { wl && wl.release(); } catch (e) {} };
      const tick = () => { const now = performance.now(); st.left -= (now - st.last) / 1000; st.last = now; if (st.left <= 0) next(); if (st.i < 0 || !st.on) return; xs.textContent = Math.ceil(st.left); xr.style.strokeDashoffset = 282.7 * (1 - st.left / st.dur); if (!st.rest && st.left <= 3 && Math.ceil(st.left) !== st.lastS) { st.lastS = Math.ceil(st.left); beep(1, 520); } };
      go.onclick = async () => { if (!st.on) { st.on = true; go.textContent = 'Пауза'; if (st.i < 0) next(); st.last = performance.now(); tm = setInterval(tick, 100); wl = await wakeLock(); } else { st.on = false; clearInterval(tm); go.textContent = 'Продолжить'; } };
      $('#xsk', el).onclick = () => { if (st.i < 0) return; st.left = 0; st.last = performance.now(); if (!st.on) { next(); xs.textContent = Math.ceil(st.left); } };
      this.unmount = () => { clearInterval(tm); try { wl && wl.release(); } catch (e) {} };
    } };
  },
  facts() { return { title: 'Исследования', backLabel: 'Спина и глаза', html: `<p class="lsub">Нажмите, чтобы прочитать подробнее.</p>${BODY.facts.map(t => { const l = LV[t.lvl]; return `<div class="tip"><button data-act="tip"><span class="tt">${esc(t.t)}</span><span class="lv ${l[0]}">${l[1]}</span><svg class="arr chev" viewBox="0 0 8 13">${P.chev}</svg></button><div class="tb">${esc(t.d)}<div class="why"><i style="margin-top:0">Источник: ${esc(t.src)}</i></div></div></div>`; }).join('')}` }; },
  red() { return { title: 'Срочно к врачу', backLabel: 'Спина и глаза', html: `<p class="lsub">Если боль в спине или проблемы со зрением сопровождаются одним из этих признаков — не ждите, обратитесь к врачу сегодня или звоните 103.</p><div class="list">${BODY.red.map(u => `<div class="row"><span class="nox">!</span><div class="rt"><small class="ink">${esc(u)}</small></div></div>`).join('')}</div>` }; }
};

/* ======================= РЕЗЕРВНАЯ КОПИЯ ======================= */
function backupView() {
  return { title: 'Резервная копия', backLabel: 'Настройки', html: `
  <p class="lsub">Все записи хранятся только на этом телефоне. Сохраните копию в файл — и восстановите её после чистки браузера или на новом телефоне.</p>
  <div class="list"><button class="row ic" data-act="bexp"><div class="chip" style="background:var(--blue)">${ic('doc')}</div><div class="rt"><b>Сохранить копию</b><small>Файл .json — в «Файлы» или мессенджер</small></div></button>
  <label class="row ic" style="cursor:pointer"><div class="chip" style="background:var(--green)">${ic('back2')}</div><div class="rt"><b>Восстановить из файла</b><small>Текущие данные будут заменены</small></div><input type="file" accept=".json,application/json" hidden id="bimp"></label></div>
  <h2 class="sh">Опасная зона</h2><div class="list"><button class="row" data-act="bwipe"><div class="rt"><b style="color:var(--red)">Удалить все данные</b></div></button></div>
  <p class="foot">Размер данных: ${Math.round((localStorage.getItem(KEY) || '').length / 1024)} КБ.</p>`,
  mount(el) {
    $('#bimp', el).onchange = e => { const f = e.target.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => { try { const d = JSON.parse(r.result); if (!d || typeof d !== 'object' || !('sleep' in d || 'plants' in d)) throw 0; sheet('Восстановить?', '<p class="foot" style="margin:0 0 8px">Данные на этом телефоне будут заменены данными из файла.</p>', null, 'Восстановить', () => { localStorage.setItem(KEY, JSON.stringify(d)); location.hash = ''; location.reload(); }); } catch (x) { toast('Это не файл копии «Знаю как»'); } }; r.readAsText(f); };
  } };
}
ACT.bexp = () => {
  const name = 'znayu-kak-' + dkey() + '.json', blob = new Blob([JSON.stringify(ST)], { type: 'application/json' });
  try { const file = new File([blob], name, { type: 'application/json' }); if (navigator.canShare && navigator.canShare({ files: [file] })) { navigator.share({ files: [file], title: 'Копия «Знаю как»' }).catch(() => {}); return; } } catch (e) {}
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); toast('Файл сохранён');
};
ACT.bwipe = () => sheet('Удалить всё?', '<p class="foot" style="margin:0 0 8px">Растения, дневник сна, отметки — всё будет удалено с этого телефона. Отменить нельзя.</p>', null, 'Удалить', () => { localStorage.removeItem(KEY); location.hash = ''; location.reload(); });

const R2 = { aid: [AIDV, aidHome], offline: [OFFV, offHome], rights: [RIGHTSV, rightsHome], kitchen: [KITV, kitHome], safety: [SAFEV, safeHome], body: [BODYV, bodyHome] };

function offWidget() {
  const r = ST.off.run, d = chDay(), k = ST.kit.filter(t => !t.rang);
  if (k.length) return `<button class="wi" data-go="kitchen"><div class="chip" style="background:${APPS.find(x => x.id === 'kitchen').c}">${ic('timer')}</div><div><b>${esc(k[0].n)}: ещё ${Math.max(1, Math.ceil((k[0].end - Date.now()) / 60000))} мин</b><small>Кухонный таймер${k.length > 1 ? ' · всего ' + k.length : ''}</small></div></button>`;
  return `<button class="wi" data-go="${r ? 'offline/timer' : 'offline'}"><div class="chip" style="background:${APPS.find(x => x.id === 'offline').c}">${ic('phone')}</div><div><b>${r ? 'Телефон отложен · осталось ' + Math.max(1, Math.ceil((r.end - Date.now()) / 60000)) + ' мин' : d ? 'Челлендж без телефона: день ' + d : 'Положи телефон на 30 минут'}</b><small>${d ? esc(OFF.challenge[d - 1]) : 'Таймер, челлендж на 30 дней и 100+ идей'}</small></div></button>`;
}

/* ======================= УЧЁБА И ФОКУС ======================= */
function studyStats() { const k = dkey(), S = ST.study.sess; const t = S.filter(s => s.d === k); return { n: t.length, min: t.reduce((a, s) => a + s.min, 0), all: S.reduce((a, s) => a + s.min, 0) }; }
function studyStreak() { const days = {}; ST.study.sess.forEach(s => days[s.d] = 1); let n = 0; const d = new Date(); if (!days[dkey(d)]) d.setDate(d.getDate() - 1); while (days[dkey(d)]) { n++; d.setDate(d.getDate() - 1); } return n; }
const dueCards = () => ST.study.cards.filter(c => c.due <= dkey());
function studyHome() {
  const s = studyStats(), st = studyStreak(), r = ST.study.run, due = dueCards().length;
  return { title: 'Учёба и фокус', html: `
  <p class="lsub">Фокус-таймер, карточки для запоминания и техники учёбы, которые реально работают по исследованиям.</p>
  <button class="putb" data-go="study/focus" style="background:linear-gradient(135deg,#bf5af2,#5e5ce6)">${ic('timer')}<div><b>${r ? (r.phase === 'work' ? 'Идёт фокус' : 'Перерыв') + (r.paused ? ' · пауза' : '') : 'Фокус ' + ST.study.work + ' минут'}</b><small>${r ? 'Осталось ' + mmss(((r.paused ? r.left : r.end - Date.now())) / 1000) : 'Работа ' + ST.study.work + ' мин → перерыв ' + ST.study.brk + ' мин'}</small></div></button>
  <div class="card stat3"><div><b>${s.n}</b><small>${plural(s.n, 'сессия', 'сессии', 'сессий')} сегодня</small></div><div><b>${hm(s.min)}</b><small>фокуса сегодня</small></div><div><b>${st}</b><small>${plural(st, 'день', 'дня', 'дней')} подряд</small></div></div>
  <h2 class="sh">Запоминание</h2>
  <div class="list">${rowGo('study/cards', '#5e5ce6', 'doc', 'Карточки', ST.study.cards.length ? ST.study.cards.length + ' ' + plural(ST.study.cards.length, 'карточка', 'карточки', 'карточек') + (due ? ' · на сегодня ' + due : ' · на сегодня всё') : 'Слова, даты, формулы — с умным повторением', due ? '<span class="badge2">' + due + '</span>' : '')}
  ${rowGo('study/tech', '#34c759', 'book', 'Как учиться эффективнее', STUDY.tech.length + ' техник с исследованиями')}</div>
  <p class="foot">Всего в фокусе: ${hm(s.all)}.</p>` };
}
function studyTick() {
  const r = ST.study.run; if (!r || r.paused || Date.now() < r.end) return;
  if (r.phase === 'work') {
    ST.study.sess.push({ d: dkey(), min: r.dur }); ST.study.sess = ST.study.sess.slice(-1000); r.cycle = (r.cycle || 0) + 1;
    const long = r.cycle % 4 === 0, b = long ? ST.study.brk * 3 : ST.study.brk;
    Object.assign(r, { phase: 'break', dur: b, end: Date.now() + b * 60000 });
    if (!document.hidden) { toast(long ? 'Отлично! Длинный перерыв ' + b + ' мин' : 'Сессия засчитана. Перерыв ' + b + ' мин'); beep(3, 880); vib([60, 80, 60]); }
  } else {
    Object.assign(r, { phase: 'ready', paused: true, left: ST.study.work * 60000, dur: ST.study.work });
    if (!document.hidden) { toast('Перерыв окончен. Готовы продолжить?'); beep(2, 660); vib(80); }
  }
  save(); const c = cur(); if (c && /^study/.test(c.route)) re();
}
setInterval(studyTick, 1000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) studyTick(); });
const STUDYV = {
  focus() {
    const r = ST.study.run; let iv = null; UI.fmode = String(ST.study.work);
    const phase = !r ? 'idle' : r.phase, left = !r ? ST.study.work * 60 : (r.paused ? r.left : r.end - Date.now()) / 1000, dur = r ? r.dur : ST.study.work;
    const col = phase === 'break' ? '#34c759' : '#5e5ce6';
    return { title: 'Фокус', backLabel: 'Учёба', large: false, html: `
    <div class="card center">
      <div class="fring"><svg viewBox="0 0 100 100" class="pr"><circle cx="50" cy="50" r="45" stroke="var(--fill)"/><circle id="fr" cx="50" cy="50" r="45" stroke="${col}" stroke-dasharray="282.7" stroke-dashoffset="${282.7 * (1 - left / (dur * 60))}"/></svg>
      <div><small id="fph" style="color:${col}">${phase === 'work' ? 'Фокус' : phase === 'break' ? 'Перерыв' : phase === 'ready' ? 'Перерыв окончен' : 'Готовы?'}</small><div class="big" id="ft">${mmss(left)}</div><small>${r ? 'сессия ' + ((r.cycle || 0) % 4 + (phase === 'work' ? 1 : 0) || 4) + ' из 4' : ST.study.work + ' / ' + ST.study.brk + ' мин'}</small></div></div>
      ${r && r.task ? `<p class="mt" style="font-weight:600">${esc(r.task)}</p>` : ''}
      ${!r ? `<input class="field mt" id="ftask" placeholder="Над чем работаете? (необязательно)" maxlength="60" value="${esc(ST.study.task || '')}">` : ''}
      <div class="row2 mt">${!r ? `<button class="btn" data-act="fstart" style="grid-column:1/-1;background:#5e5ce6">Начать фокус</button>`
        : phase === 'ready' ? `<button class="btn" data-act="fnext" style="background:#5e5ce6">Начать фокус</button><button class="btn red" data-act="fstop">Закончить</button>`
        : `<button class="btn tint" data-act="fpause">${r.paused ? 'Продолжить' : 'Пауза'}</button><button class="btn red" data-act="${phase === 'break' ? 'fskip' : 'fstop'}">${phase === 'break' ? 'Пропустить' : 'Стоп'}</button>`}</div>
    </div>
    ${!r ? `<h2 class="sh">Длительность</h2>${segUI('fmode', [['25', '25 / 5 мин'], ['50', '50 / 10 мин'], ['15', '15 / 3 мин']])}` : ''}
    <h2 class="sh">Перед началом</h2>${checklist(STUDY.before, ST.study.pre[dkey()] || {}, 'fpre')}
    <p class="foot">После 4 сессий — длинный перерыв. Сигнал звучит, пока приложение открыто. Таймер идёт, даже если экран заблокирован.</p>`,
    mount(el) {
      const upd = () => { const r2 = ST.study.run; if (!r2 || r2.paused) return; const l = (r2.end - Date.now()) / 1000; $('#ft', el).textContent = mmss(l); $('#fr', el).style.strokeDashoffset = 282.7 * (1 - Math.max(0, l) / (r2.dur * 60)); };
      iv = setInterval(upd, 500);
      this.unmount = () => clearInterval(iv);
    } };
  },
  cards() {
    const C = ST.study.cards, due = dueCards().length;
    return { title: 'Карточки', backLabel: 'Учёба', right: '<button class="nbtn" data-act="cardadd">Добавить</button>', html: `
    <div class="card center"><div class="big" style="color:#5e5ce6">${due}</div><p class="foot" style="margin:2px 0 14px">${due ? plural(due, 'карточка ждёт', 'карточки ждут', 'карточек ждут') + ' повторения' : C.length ? 'На сегодня всё повторено' : 'Добавьте первую карточку'}</p>
    ${due ? '<button class="btn" data-go="study/review" style="background:#5e5ce6">Повторить</button>' : `<button class="btn tint" data-act="cardadd">Добавить карточку</button>`}</div>
    <p class="foot">Как работает: вспомните ответ, потом откройте его. «Помню» — карточка вернётся через 1, 3, 7, 14, 30 дней. «Не помню» — завтра снова. Так учат по методу интервальных повторений.</p>
    ${C.length ? `<h2 class="sh">Все карточки · ${C.length}</h2><div class="list">${C.map((c, i) => `<div class="row"><div class="rt"><b>${esc(c.q)}</b><small>${esc(c.a)} · ${c.due <= dkey() ? 'сегодня' : 'повтор ' + fmtD(parseKey(c.due))}</small></div><button class="nbtn" style="color:var(--red)" data-act="carddel" data-i="${i}">Удалить</button></div>`).join('')}</div>` : ''}` };
  },
  review() {
    if (!(UI.rq && UI.rq.length)) { UI.rq = dueCards().map(c => ST.study.cards.indexOf(c)); UI.show = 0; UI.wrong = []; }
    const q = UI.rq;
    if (!q.length) return { title: 'Повторение', backLabel: 'Карточки', html: `<div class="card center"><div class="big" style="color:var(--green)">Готово!</div><p class="foot" style="margin:6px 0 14px">Все карточки на сегодня повторены. Возвращайтесь завтра.</p><button class="btn" data-act="back">К карточкам</button></div>`, mount() { UI.rq = null; } };
    const c = ST.study.cards[q[0]];
    return { title: 'Повторение', backLabel: 'Карточки', html: `
    <p class="foot center" style="margin:0 0 10px">Осталось: ${q.length}</p>
    <div class="fcard"><small>Вопрос</small><b>${esc(c.q)}</b>${UI.show ? `<hr><small>Ответ</small><b>${esc(c.a)}</b>` : ''}</div>
    ${UI.show ? `<div class="row2 mt"><button class="btn red" data-act="rev" data-ok="0">Не помню</button><button class="btn" data-act="rev" data-ok="1" style="background:var(--green)">Помню</button></div>` : `<button class="btn mt" data-act="revshow" style="background:#5e5ce6">Показать ответ</button>`}
    <p class="foot center">Сначала честно попробуйте вспомнить.</p>` };
  },
  tech() { return { title: 'Как учиться', backLabel: 'Учёба', html: `<p class="lsub">Нажмите, чтобы прочитать подробнее.</p>${STUDY.tech.map(t => { const l = LV[t.lvl]; return `<div class="tip"><button data-act="tip"><span class="tt">${esc(t.t)}</span><span class="lv ${l[0]}">${l[1]}</span><svg class="arr chev" viewBox="0 0 8 13">${P.chev}</svg></button><div class="tb">${esc(t.d)}<div class="why"><b>Что сделать: </b>${esc(t.tip)}<i>Источник: ${esc(t.src)}</i></div></div></div>`; }).join('')}` }; }
};
R2.study = [STUDYV, studyHome];
ACT.fstart = () => { const t = $('#ftask'); ST.study.task = t ? t.value.trim() : ''; const w = ST.study.work; ST.study.run = { phase: 'work', dur: w, end: Date.now() + w * 60000, cycle: 0, task: ST.study.task }; save(); beep(1, 660); toast('Фокус начался. Уберите телефон'); re(); };
ACT.fnext = () => { const r = ST.study.run, w = ST.study.work; Object.assign(r, { phase: 'work', dur: w, end: Date.now() + w * 60000, paused: false }); save(); beep(1, 660); re(); };
ACT.fpause = () => { const r = ST.study.run; if (r.paused) { r.end = Date.now() + r.left; r.paused = false; } else { r.left = r.end - Date.now(); r.paused = true; } save(); re(); };
ACT.fskip = () => { ST.study.run.end = Date.now() - 1; studyTick(); };
ACT.fstop = () => { const r = ST.study.run; if (r && r.phase === 'work' && !r.paused) { const done = Math.floor((Date.now() - (r.end - r.dur * 60000)) / 60000); if (done >= 5) { ST.study.sess.push({ d: dkey(), min: done }); toast('Засчитано ' + done + ' мин фокуса'); } } ST.study.run = null; save(); re(); };
ACT.fpre = b => { const k = dkey(), i = b.dataset.i; ST.study.pre = { [k]: Object.assign({}, ST.study.pre[k]) }; ST.study.pre[k][i] = !ST.study.pre[k][i]; save(); vib(10); re(); };
const _seg = ACT.seg; ACT.seg = b => { if (b.dataset.k === 'fmode') { const w = +b.dataset.v; ST.study.work = w; ST.study.brk = w === 50 ? 10 : w === 15 ? 3 : 5; save(); } _seg(b); };
ACT.cardadd = () => sheet('Новая карточка', `<div class="fl"><label>Вопрос или слово</label><input class="field" id="cq" maxlength="140" placeholder="Например: apple"></div><div class="fl mt"><label>Ответ</label><input class="field" id="ca" maxlength="200" placeholder="яблоко"></div><p class="foot" style="margin:10px 4px 0">После «Готово» окно останется открытым, если хотите добавить ещё — нажмите «Ещё одну».</p><button class="btn tint mt" id="cmore">Сохранить и ещё одну</button>`,
  (s, close) => { const add = () => { const q = $('#cq', s).value.trim(), a = $('#ca', s).value.trim(); if (!q || !a) { toast('Заполните вопрос и ответ'); return false; } ST.study.cards.push({ q, a, box: 0, due: dkey() }); save(); return true; }; $('#cmore', s).onclick = () => { if (add()) { $('#cq', s).value = ''; $('#ca', s).value = ''; $('#cq', s).focus(); toast('Добавлено'); re(); } }; s._add = add; $('#cq', s).focus(); },
  'Готово', s => { const q = $('#cq', s).value.trim(), a = $('#ca', s).value.trim(); if (q || a) { if (!s._add()) return false; } re(); });
ACT.carddel = b => { ST.study.cards.splice(+b.dataset.i, 1); save(); re(); };
ACT.revshow = () => { UI.show = 1; re(); };
ACT.rev = b => { const i = UI.rq.shift(), c = ST.study.cards[i]; if (+b.dataset.ok && (UI.wrong || []).includes(i)) { c.box = 1; c.due = dkey(addDays(new Date(), 1)); } else if (+b.dataset.ok) { c.box = Math.min(5, c.box + 1); c.due = dkey(addDays(new Date(), STUDY.box[c.box])); } else { c.box = 1; c.due = dkey(addDays(new Date(), 1)); if (!UI.rq.includes(i)) UI.rq.push(i); (UI.wrong = UI.wrong || []).push(i); } UI.show = 0; save(); vib(10); if (!UI.rq.length) UI.rq = []; re(); };

/* ======================= НАПОМИНАНИЯ (через календарь) ======================= */
const SITE = location.origin;
function remindItems() {
  const bed = fmtMin(toMin(ST.sleep.wake) - 15 - 5 * 90 - 30);
  const L = [
    { id: 'bed', n: 'Пора готовиться ко сну', sub: 'За 30 минут до сна по калькулятору', t: bed, r: 'd', go: 'sleep', m: 'Приглушите свет, отложите телефон.' },
    { id: 'wake', n: 'Утренний свет', sub: 'Сразу после подъёма', t: ST.sleep.wake, r: 'd', go: 'sleep/morning', m: 'Выйдите на свет на 5–10 минут.' },
    { id: 'calm', n: 'Дыхание 5 минут', sub: 'Раздел «Спокойствие»', t: '13:00', r: 'd', go: 'calm', m: 'Циклический вздох — 5 минут.' },
    { id: 'body', n: 'Разминка для спины', sub: 'По будням', t: '15:00', r: 'w', go: 'body', m: 'Встаньте и разомнитесь 5 минут.' },
    { id: 'study', n: 'Время учёбы', sub: 'Фокус-сессия и повторение карточек', t: '18:00', r: 'd', go: 'study', m: 'Одна фокус-сессия 25 минут.' },
    { id: 'off', n: 'Вечер без телефона', sub: 'Челлендж и таймер «Положи телефон»', t: '20:00', r: 'd', go: 'offline', m: 'Положите телефон на час.' }
  ];
  ST.plants.forEach((p, i) => { const due = addDays(p.last ? parseKey(p.last) : new Date(), p.every || 7); L.push({ id: 'pl' + i, n: 'Полить: ' + p.name, sub: 'Каждые ' + p.every + ' дн.', t: '10:00', r: 'd', n2: p.every, d: dkey(due < new Date() ? new Date() : due), go: 'plants', m: 'Проверьте почву и полейте.' }); });
  L.forEach(x => { if (ST.rem[x.id]) x.t = ST.rem[x.id]; });
  return L;
}
function icsUrl(x) { const q = new URLSearchParams({ t: x.n, h: x.t, r: x.r, n: x.n2 || 1, go: x.go || '', m: x.m || '', d: (x.d || dkey()).replace(/-/g, '') }); return SITE + '/ics?' + q; }
function remindView() {
  const L = remindItems(), standalone = window.navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  return { title: 'Напоминания', backLabel: 'Назад', html: `
  <p class="lsub">Напоминания добавляются в календарь телефона — он пришлёт уведомление, даже если приложение закрыто. Выберите время и нажмите «В календарь».</p>
  <div class="list">${L.map(x => `<div class="row rem"><div class="rt"><b>${esc(x.n)}</b><small>${esc(x.sub)}</small></div><input type="time" class="tin" data-rem="${x.id}" value="${x.t}"><button class="cal" data-act="ics" data-id="${x.id}" aria-label="Добавить в календарь">${ic('cal')}</button></div>`).join('')}</div>
  <h2 class="sh">Своё напоминание</h2>
  <div class="card fls"><div class="fl"><label>Текст</label><input class="field" id="rn" maxlength="60" placeholder="Например: выпить витамины"></div>
  <div class="row2"><div class="fl"><label>Время</label><input type="time" class="field" id="rt" value="09:00"></div><div class="fl"><label>Повтор</label><select class="field" id="rr"><option value="d">Каждый день</option><option value="w">По будням</option><option value="o">Один раз (сегодня)</option></select></div></div>
  <button class="btn" data-act="icsc">${ic('cal').replace('<svg', '<svg style="width:20px;height:20px"')} В календарь</button></div>
  <h2 class="sh">Как это выглядит</h2>
  <div class="card txt">${/android/i.test(navigator.userAgent) ? '<b>Android:</b> скачается файл события — откройте его, выберите «Календарь» и нажмите «Сохранить».' : `<b>iPhone:</b> откроется окно события — нажмите «Добавить все»${standalone ? '. Если окно не появилось, откройте сайт в Safari и добавьте напоминание оттуда.' : '.'}`} Удалить напоминание можно в самом календаре.</div>`,
  mount(el) { el.querySelectorAll('[data-rem]').forEach(inp => inp.addEventListener('change', () => { if (inp.value) { ST.rem[inp.dataset.rem] = inp.value; save(); } })); } };
}
function openIcs(url) { const a = document.createElement('a'); a.href = url; a.rel = 'noopener'; if (window.navigator.standalone || matchMedia('(display-mode: standalone)').matches) a.target = '_blank'; document.body.appendChild(a); a.click(); a.remove(); }
ACT.ics = b => { const x = remindItems().find(y => y.id === b.dataset.id); const inp = $(`[data-rem="${x.id}"]`); if (inp && inp.value) x.t = inp.value; openIcs(icsUrl(x)); };
ACT.icsc = () => { const n = $('#rn').value.trim(); if (!n) { toast('Напишите текст напоминания'); return; } openIcs(icsUrl({ n, t: $('#rt').value || '09:00', r: $('#rr').value, go: '', m: 'Знаю как' })); };

/* ======================= СОВЕТ ДНЯ ======================= */
function tipPool() {
  const hid = ST.ui.hidden, L = [];
  if (!hid.sleep) SLEEP.groups.forEach(g => g.tips.forEach(t => L.push({ a: 'sleep', t: t.t, d: t.d, go: 'sleep/tips/' + g.id })));
  if (!hid.offline) OFF.research.forEach(t => L.push({ a: 'offline', t: t.tip, d: t.t + '. ' + t.src, go: 'offline/res' }));
  if (!hid.body) BODY.facts.forEach(t => L.push({ a: 'body', t: t.t, d: t.d, go: 'body/facts' }));
  if (!hid.study) STUDY.tech.forEach(t => L.push({ a: 'study', t: t.t, d: t.tip, go: 'study/tech' }));
  if (!hid.kitchen) KITCHEN.subs.forEach(s => L.push({ a: 'kitchen', t: s[0], d: s[1], go: 'kitchen/subs' }));
  if (!hid.safety) SAFE.scam.forEach(s => L.push({ a: 'safety', t: s[0], d: s[1], go: 'safety/scam' }));
  if (!hid.rights) RIGHTS.topics.find(t => t.id === 'tricks').myths.forEach(s => L.push({ a: 'rights', t: '«' + s[0] + '» — неправда', d: s[1], go: 'rights/t/tricks' }));
  return L;
}
function tipOfDay() { const L = tipPool(); if (!L.length) return null; const day = Math.floor(parseKey(dkey()) / 864e5), sh = ST.ui.tipDay === dkey() ? ST.ui.tipShift : 0; return L[(day * 7919 + sh * 104729) % L.length]; }
function tipCard() {
  const t = tipOfDay(); if (!t) return ''; const a = APPS.find(x => x.id === t.a);
  return `<div class="tod"><div class="todh"><div class="chip" style="background:${a.c}">${ic(a.i)}</div><span>Совет дня · ${esc(a.n)}</span><button class="nbtn" data-act="tipnext" aria-label="Другой совет">Ещё</button></div><b>${esc(t.t)}</b><p>${esc(t.d)}</p><button class="todm" data-go="${t.go}">Подробнее ${chev}</button></div>`;
}
ACT.tipnext = () => { if (ST.ui.tipDay !== dkey()) { ST.ui.tipDay = dkey(); ST.ui.tipShift = 0; } ST.ui.tipShift++; save(); vib(8); re(); };

/* ======================= НАСТРОЙКИ, ВНЕШНИЙ ВИД ======================= */
function orderedApps() { const o = ST.ui.order.filter(id => APPS.some(a => a.id === id)); APPS.forEach(a => { if (!o.includes(a.id)) o.push(a.id); }); return o.map(id => APPS.find(a => a.id === id)); }
function applyTheme() {
  const t = ST.ui.theme, root = document.documentElement;
  if (t === 'auto') delete root.dataset.theme; else root.dataset.theme = t;
  document.querySelectorAll('meta[name=theme-color]').forEach(m => { if (!m.dataset.media) m.dataset.media = m.getAttribute('media') || ''; if (t === 'auto') m.setAttribute('media', m.dataset.media); else { m.removeAttribute('media'); m.content = t === 'dark' ? '#000000' : '#f2f2f7'; } });
  if (t === 'auto') { const ms = document.querySelectorAll('meta[name=theme-color]'); if (ms[0]) ms[0].content = '#f2f2f7'; if (ms[1]) ms[1].content = '#000000'; }
}
applyTheme();
function settingsView() {
  return { title: 'Настройки', backLabel: 'Знаю как', html: `
  <h2 class="sh" style="margin-top:0">Тема</h2>
  ${segUI2('theme', [['auto', 'Как в телефоне'], ['light', 'Светлая'], ['dark', 'Тёмная']], ST.ui.theme)}
  <div class="list">${rowGo('settings/home', '#007aff', 'list', 'Главный экран', 'Порядок иконок и скрытые разделы')}
  ${rowGo('remind', '#ff9500', 'cal', 'Напоминания', 'Через календарь телефона')}
  ${rowGo('backup', '#8e8e93', 'doc', 'Резервная копия', 'Сохранить или восстановить данные')}</div>
  <h2 class="sh">Без интернета</h2>
  <div class="list"><div class="row"><div class="rt"><b>Работа офлайн</b><small id="offst">Проверяю…</small></div></div></div>
  <p class="foot">После первого открытия всё приложение сохраняется на телефоне: инструкции первой помощи, ЧС и остальные разделы открываются даже без связи. Звонки 112 работают всегда.</p>`,
  mount(el) {
    const s = $('#offst', el);
    if (!('caches' in window) || !('serviceWorker' in navigator)) { s.textContent = 'Браузер не поддерживает — откройте в Safari или Chrome'; return; }
    Promise.all(['app.js', 'data_aid.js', 'data_study.js', 'index.html'].map(f => caches.match(f, { ignoreSearch: true }))).then(r => { s.innerHTML = r.every(Boolean) ? '<span style="color:var(--green)">Готово: всё сохранено на телефоне</span>' : 'Сохраняется… откройте приложение ещё раз с интернетом'; }).catch(() => { s.textContent = 'Не удалось проверить'; });
  } };
}
function segUI2(k, opts, curv) { return `<div class="seg">${opts.map(([v, l]) => `<button data-act="setui" data-k="${k}" data-v="${v}" class="${curv === v ? 'on' : ''}">${l}</button>`).join('')}</div>`; }
ACT.setui = b => { ST.ui[b.dataset.k] = b.dataset.v; save(); if (b.dataset.k === 'theme') applyTheme(); re(); };
const SETV = {
  home() {
    const L = orderedApps();
    return { title: 'Главный экран', backLabel: 'Настройки', html: `<p class="lsub">Стрелками меняйте порядок, переключателем скрывайте ненужные разделы.</p>
    <div class="list">${L.map((a, i) => `<div class="row ic"><div class="chip" style="background:${a.c}">${ic(a.i)}</div><div class="rt"><b${ST.ui.hidden[a.id] ? ' style="opacity:.45"' : ''}>${esc(a.n)}</b></div><button class="mv" data-act="mv" data-id="${a.id}" data-d="-1" ${i === 0 ? 'disabled' : ''} aria-label="Выше">↑</button><button class="mv" data-act="mv" data-id="${a.id}" data-d="1" ${i === L.length - 1 ? 'disabled' : ''} aria-label="Ниже">↓</button><button class="sw${ST.ui.hidden[a.id] ? '' : ' on'}" data-act="hide" data-id="${a.id}" aria-label="Показывать"><i></i></button></div>`).join('')}</div>
    <button class="btn tint mt2" data-act="uireset">Вернуть как было</button>` };
  }
};
ACT.mv = b => { const L = orderedApps().map(a => a.id), i = L.indexOf(b.dataset.id), j = i + +b.dataset.d; if (j < 0 || j >= L.length) return; [L[i], L[j]] = [L[j], L[i]]; ST.ui.order = L; save(); vib(8); re(); };
ACT.hide = b => { const id = b.dataset.id; if (!ST.ui.hidden[id] && orderedApps().filter(a => !ST.ui.hidden[a.id]).length <= 1) { toast('Хотя бы один раздел должен остаться'); return; } ST.ui.hidden[id] = !ST.ui.hidden[id]; if (!ST.ui.hidden[id]) delete ST.ui.hidden[id]; save(); vib(8); re(); };
ACT.uireset = () => { ST.ui.order = []; ST.ui.hidden = {}; save(); toast('Порядок восстановлен'); re(); };

/* ---------- старт ---------- */
const want = decodeURIComponent((location.hash || '').slice(1));
history.replaceState({ d: 1 }, '', '#home');
go('home', false);
if (want && want !== 'home' && /^(sleep|calm|plants|aid|offline|rights|kitchen|safety|body|backup|study|settings|remind)(\/|$)/.test(want)) setTimeout(() => go(want), 50);
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
document.addEventListener('visibilitychange', () => { if (!document.hidden && stack.length === 1) refresh(stack[0]); });
})();
