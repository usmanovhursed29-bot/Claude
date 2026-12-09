(function () {
"use strict";

/* ---------- хранилище ---------- */
const KEY = 'znayu-v1';
const DEF = { plants: [], date: { start: null, done: {} }, sleep: { wake: '07:00', bed: '23:00', mode: 'wake', log: [], morning: {}, caf: {} }, calm: { days: {}, imst: {} } };
let ST;
try { ST = Object.assign({}, DEF, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { ST = JSON.parse(JSON.stringify(DEF)); }
ST.sleep = Object.assign({}, DEF.sleep, ST.sleep); ST.calm = Object.assign({}, DEF.calm, ST.calm); ST.date = Object.assign({}, DEF.date, ST.date);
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
  sprout: '<path d="M12 21v-8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M12 13c0-4-3-6-7-6 0 4 3 6 7 6zM12 11c0-4 3-6.5 7-6.5 0 4-3 6.5-7 6.5z" fill="currentColor"/>'
};
const ic = (n, vb = '0 0 24 24') => `<svg viewBox="${vb}" aria-hidden="true">${P[n]}</svg>`;
const chev = `<svg class="chev" viewBox="0 0 8 13">${P.chev}</svg>`;
const PALM = `<svg class="palm" viewBox="0 0 120 120" aria-hidden="true"><path d="M62 118c-2-25 0-48 4-66" stroke="#5d4037" stroke-width="5" fill="none" stroke-linecap="round"/><g fill="#c5e1a5"><path d="M66 50C52 36 34 34 18 40c14 2 30 6 48 10z"/><path d="M66 50c-4-18-16-30-32-34 10 9 20 20 32 34z"/><path d="M66 50c6-18 20-28 38-28-12 8-24 16-38 28z"/><path d="M66 50c16-8 34-6 48 4-16-2-32-2-48-4z"/><path d="M66 50c10 6 18 18 20 32-8-12-14-20-20-32z"/><path d="M66 50c-12 4-22 14-26 28 8-12 16-20 26-28z"/></g><g fill="#8d6e63"><circle cx="64" cy="56" r="3.5"/><circle cx="70" cy="57" r="3.5"/><circle cx="67" cy="61" r="3.5"/></g></svg>`;

/* ---------- приложения ---------- */
const APPS = [
  { id: 'sleep', n: 'Сон', c: 'linear-gradient(160deg,#5e5ce6,#2f2b9e)', i: 'moon' },
  { id: 'calm', n: 'Спокойствие', c: 'linear-gradient(160deg,#64d2ff,#0a84ff)', i: 'wind' },
  { id: 'plants', n: 'Растения', c: 'linear-gradient(160deg,#8bc34a,#2e7d32)', i: 'leaf' },
  { id: 'aid', n: 'Первая помощь', c: 'linear-gradient(160deg,#ff6961,#d70015)', i: 'aid', soon: 1 },
  { id: 'offline', n: 'Без телефона', c: 'linear-gradient(160deg,#ffcc00,#ff9500)', i: 'phone', soon: 1 },
  { id: 'pets', n: 'Питомцы', c: 'linear-gradient(160deg,#ffb36b,#e07a1f)', i: 'paw', soon: 1 },
  { id: 'rights', n: 'Права покупателя', c: 'linear-gradient(160deg,#5ac8fa,#007aff)', i: 'shield', soon: 1 },
  { id: 'kitchen', n: 'Кухня', c: 'linear-gradient(160deg,#ff9f6b,#ff375f)', i: 'pot', soon: 1 },
  { id: 'safety', n: 'ЧС', c: 'linear-gradient(160deg,#8e8e93,#3a3a3c)', i: 'alert', soon: 1 },
  { id: 'body', n: 'Спина и глаза', c: 'linear-gradient(160deg,#30d158,#00a37a)', i: 'eye', soon: 1 }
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
  <div class="hdate">${WD[now.getDay()]}, ${fmtDate(now)}</div>
  <h1 class="lt" style="margin-top:2px">Знаю как</h1>
  <div class="wid">
    <button class="wi" data-go="sleep"><div class="chip" style="background:${APPS[0].c}">${ic('moon')}</div><div><b>Подъём в ${ST.sleep.wake} — лечь в ${bed}</b><small>5 циклов сна, около 7,5 часа</small></div></button>
    <button class="wi" data-go="calm"><div class="chip" style="background:${APPS[1].c}">${ic('wind')}</div><div><b>${calmDone ? 'Дыхание сегодня: сделано' : '5 минут дыхания для настроения'}</b><small>${streak ? 'Серия: ' + streak + ' ' + plural(streak, 'день', 'дня', 'дней') + ' подряд' : 'Циклический вздох — по исследованию Стэнфорда'}</small></div></button>
    <button class="wi" data-go="plants"><div class="chip" style="background:${APPS[2].c}">${ic('drop')}</div><div><b>${ST.plants.length ? (due.length ? 'Полить: ' + esc(due.map(p => p.name).slice(0, 3).join(', ')) : 'Все растения политы') : 'Вырастите финик из косточки'}</b><small>${ST.plants.length ? ST.plants.length + ' ' + plural(ST.plants.length, 'растение', 'растения', 'растений') + ' в коллекции' : 'Пошаговая инструкция и дневник роста'}</small></div></button>
  </div>
  <div class="grid">${APPS.map(x => `<button class="app${x.soon ? ' lock' : ''}" data-go="${x.id}"><div class="ico" style="background:${x.c}">${ic(x.i)}</div><span>${esc(x.n)}</span>${x.soon ? '<em class="soon">скоро</em>' : ''}</button>`).join('')}</div>
  ${standalone ? '' : `<div class="install"><div class="chip" style="background:var(--blue)">${ic('plus')}</div><div>${isIOS ? '<b>Установите на телефон:</b> нажмите «Поделиться» внизу Safari, затем «На экран „Домой“».' : '<b>Установите на телефон:</b> меню браузера ⋮ → «Добавить на главный экран».'}</div></div>`}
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

/* ---------- старт ---------- */
const want = decodeURIComponent((location.hash || '').slice(1));
history.replaceState({ d: 1 }, '', '#home');
go('home', false);
if (want && want !== 'home' && /^(sleep|calm|plants)/.test(want)) setTimeout(() => go(want), 50);
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
document.addEventListener('visibilitychange', () => { if (!document.hidden && stack.length === 1) refresh(stack[0]); });
})();
