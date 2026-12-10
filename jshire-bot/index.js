/* Telegram-бот студии Julia Shire: запись, напоминания, прайс, админ-панель.
   Cloudflare Worker + KV (binding KV). Cron: каждые 15 минут. Время — московское (UTC+3). */

const DEF = {
  name: 'Julia Shire Beauty Studio',
  short: 'Julia Shire',
  addr: 'Москва, Челюскинская ул., 9',
  open: 11 * 60, close: 21 * 60, step: 30, days: 14, lead: 60,
  phone: '+7 (977) 873-35-18', tel: '+79778733518', tg: 'JUSI_S',
  site: 'https://julia-shire.pages.dev',
  route: 'https://yandex.ru/maps/?rtext=~55.882385%2C37.70475&rtt=auto',
  reviews: 'https://yandex.ru/maps/org/julia_shire_beauty_studio/146389912524/reviews/',
  cats: [['hair', '💇‍♀️ Волосы'], ['brows', '✨ Брови']],
  services: [
    { id: 'cut', cat: 'hair', n: 'Женская стрижка', p: '1 800–3 500 ₽', dur: 60 },
    { id: 'blm', cat: 'hair', n: 'Блонд «под ключ», средняя длина', p: '16 000 ₽', dur: 300 },
    { id: 'bll', cat: 'hair', n: 'Блонд «под ключ», длинные волосы', p: '19 000 ₽', dur: 360 },
    { id: 'tnm', cat: 'hair', n: 'Тонирование, средняя длина', p: '5 800 ₽', dur: 90 },
    { id: 'tnl', cat: 'hair', n: 'Тонирование, длинные волосы', p: '7 000 ₽', dur: 120 },
    { id: 'kem', cat: 'hair', n: 'Кератин, средняя длина', p: '9 300 ₽', dur: 180 },
    { id: 'kel', cat: 'hair', n: 'Кератин, длинные волосы', p: '12 000 ₽', dur: 240 },
    { id: 'btx', cat: 'hair', n: 'Ботокс волос, средняя длина', p: '8 500 ₽', dur: 150 },
    { id: 'brw', cat: 'brows', n: 'Брови: окрашивание и коррекция', p: '1 900 ₽', dur: 45 }
  ],
  masters: [{ id: 'julia', n: 'Джулия Шир', about: 'Колорист и основатель студии. Окрашивание, блонд, восстановление волос. Обучает мастеров колористике в J Beauty Academy. Есть клиенты, которые ходят к ней больше 10 лет.' }]
};
const WD = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
const MON = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
const H = s => String(s == null ? '' : s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const pad = n => String(n).padStart(2, '0');
const hm = m => pad(Math.floor(m / 60)) + ':' + pad(m % 60);
const rid = (n = 8) => [...crypto.getRandomValues(new Uint8Array(n))].map(b => 'abcdefghjkmnpqrstuvwxyz23456789'[b % 31]).join('');
/* московское время */
const msk = (t = Date.now()) => new Date(t + 3 * 3600e3);
const today = () => msk().toISOString().slice(0, 10);
const nowMin = () => { const d = msk(); return d.getUTCHours() * 60 + d.getUTCMinutes(); };
const addD = (ds, n) => { const d = new Date(ds + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const dLabel = ds => { const d = new Date(ds + 'T00:00:00Z'); return WD[d.getUTCDay()] + ', ' + d.getUTCDate() + ' ' + MON[d.getUTCMonth()]; };
const dShort = ds => { const d = new Date(ds + 'T00:00:00Z'); return WD[d.getUTCDay()] + ' ' + d.getUTCDate() + '.' + pad(d.getUTCMonth() + 1); };
const startTs = b => Date.parse(b.date + 'T' + hm(b.t) + ':00+03:00');
const durTxt = m => (m >= 60 ? Math.floor(m / 60) + ' ч' : '') + (m % 60 ? ' ' + (m % 60) + ' мин' : '');

/* ---------- хранилище ---------- */
const J = async (env, k, d = null) => { const v = await env.KV.get(k); return v ? JSON.parse(v) : d; };
const P = (env, k, v) => env.KV.put(k, JSON.stringify(v));
async function cfg(env) { const c = await J(env, 'cfg'); return Object.assign({}, DEF, c || {}); }
async function user(env, id) { return Object.assign({ id, step: null, d: {}, phone: null, name: null }, await J(env, 'u:' + id, {})); }
const saveU = (env, u) => P(env, 'u:' + u.id, u);
async function admins(env) { return J(env, 'admins', []); }
async function dayBookings(env, ds) { const ids = await J(env, 'day:' + ds, []); return (await Promise.all(ids.map(i => J(env, 'b:' + i)))).filter(Boolean); }
async function addToList(env, k, v) { const L = await J(env, k, []); if (!L.includes(v)) { L.push(v); await P(env, k, L); } }

/* ---------- Telegram ---------- */
async function tg(env, method, body) {
  const tok = await env.KV.get('tok'); if (!tok) return null;
  const r = await fetch('https://api.telegram.org/bot' + tok + '/' + method, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  return r.json().catch(() => null);
}
const send = (env, chat, text, kb, extra = {}) => tg(env, 'sendMessage', Object.assign({ chat_id: chat, text, parse_mode: 'HTML', disable_web_page_preview: true, reply_markup: kb ? { inline_keyboard: kb } : undefined }, extra));
async function show(env, chat, msg, text, kb) {
  if (msg) { const r = await tg(env, 'editMessageText', { chat_id: chat, message_id: msg, text, parse_mode: 'HTML', disable_web_page_preview: true, reply_markup: { inline_keyboard: kb || [] } }); if (r && (r.ok || /not modified/.test(r.description || ''))) return r; }
  return send(env, chat, text, kb);
}
const B = (text, data) => ({ text, callback_data: data });
const U = (text, url) => ({ text, url });
const rows = (arr, n) => { const out = []; for (let i = 0; i < arr.length; i += n) out.push(arr.slice(i, i + n)); return out; };

/* ---------- свободное время ---------- */
async function freeSlots(env, c, ds, master, dur) {
  const bk = (await dayBookings(env, ds)).filter(b => (b.st === 'new' || b.st === 'ok') && b.m === master);
  const bl = (await J(env, 'blk:' + ds, [])).filter(x => !x.m || x.m === master);
  const busy = bk.map(b => [b.t, b.t + b.dur]).concat(bl.map(x => [x.from, x.to]));
  const out = [], nm = ds === today() ? nowMin() + c.lead : -1;
  for (let t = c.open; t + dur <= c.close; t += c.step) {
    if (t < nm) continue;
    if (busy.some(([a, b]) => t < b && t + dur > a)) continue;
    out.push(t);
  }
  return out;
}

/* ---------- экраны клиента ---------- */
function mainKb() {
  return [[B('✂️ Записаться', 'bk')], [B('💰 Цены', 'pr'), B('👩‍🎨 Мастер', 'ms')], [B('📍 Адрес и часы', 'ad'), B('📋 Мои записи', 'my')], [B('💬 Консультация', 'cs')]];
}
async function menu(env, chat, msg, first) {
  const c = await cfg(env);
  return show(env, chat, msg, `${first ? '👋 Здравствуйте! ' : ''}<b>${H(c.name)}</b>\nОкрашивание, блонд «под ключ», кератин и уход за волосами.\n\n📍 ${H(c.addr)}\n🕚 Ежедневно ${hm(c.open)}–${hm(c.close)}\n\nВыберите, что нужно:`, mainKb());
}
async function prices(env, chat, msg) {
  const c = await cfg(env);
  const t = c.cats.map(([id, n]) => `<b>${n}</b>\n` + c.services.filter(s => s.cat === id && !s.hide).map(s => `• ${H(s.n)} — <b>${H(s.p)}</b>`).join('\n')).join('\n\n');
  return show(env, chat, msg, `💰 <b>Цены</b>\n\n${t}\n\n<i>Точную стоимость окрашивания мастер назовёт на консультации: она зависит от длины и состояния волос.</i>`, [[B('✂️ Записаться', 'bk')], [B('‹ Меню', 'm')]]);
}
async function masters(env, chat, msg) {
  const c = await cfg(env);
  return show(env, chat, msg, c.masters.map(m => `👩‍🎨 <b>${H(m.n)}</b>\n${H(m.about || '')}`).join('\n\n') + `\n\nРаботы и отзывы — на сайте и в Яндекс Картах.`, [[U('🖼 Работы на сайте', c.site + '/#works'), U('⭐ Отзывы', c.reviews)], [B('✂️ Записаться', 'bk')], [B('‹ Меню', 'm')]]);
}
async function address(env, chat, msg) {
  const c = await cfg(env);
  return show(env, chat, msg, `📍 <b>${H(c.addr)}</b>\n🕚 Ежедневно ${hm(c.open)}–${hm(c.close)}\n📞 ${H(c.phone)}\n✈️ Telegram: @${H(c.tg)}\n\nЕсть парковка рядом, студия доступна для колясок. Оплата картой, QR-кодом и через СБП.`, [[U('🗺 Построить маршрут', c.route)], [B('‹ Меню', 'm')]]);
}
async function contact(env, chat, msg) {
  const c = await cfg(env);
  return show(env, chat, msg, `💬 <b>Связаться со студией</b>\n\n📞 ${H(c.phone)}\n✈️ Telegram: @${H(c.tg)}\n\nИли просто напишите вопрос сюда — администратор ответит.`, [[U('✈️ Написать в Telegram', 'https://t.me/' + c.tg)], [B('‹ Меню', 'm')]]);
}
const TOPICS = [['color', '🎨 Окрашивание и тонирование'], ['blond', '👱‍♀️ Блонд'], ['care', '✨ Кератин и ботокс'], ['cut', '✂️ Стрижка'], ['brows', '🖌 Брови'], ['other', '💬 Другой вопрос']];
const FAQ = [
  ['Сколько будет стоить окрашивание?', 'Базовые цены — в разделе «Цены». Точную стоимость окрашивания мастер называет после консультации: она зависит от длины, густоты и состояния волос. Пришлите фото в «Консультации» — подскажем ориентир заранее.'],
  ['Сколько длится процедура?', 'Ориентировочно: тонирование — 1,5–2 часа, кератин и ботокс — 2,5–4 часа, блонд «под ключ» — 5–6 часов. Точнее мастер скажет после консультации.'],
  ['Как подготовиться к окрашиванию?', 'Если недавно красились дома, делали кератин, химическую завивку или хну — обязательно скажите мастеру заранее и пришлите фото: от этого зависит выбор техники и состава.'],
  ['Работаете с кудрявыми волосами?', 'Да, Джулия работает с кудрявыми волосами.'],
  ['Как можно оплатить?', 'Картой, по QR-коду и через СБП.'],
  ['Есть подарочные сертификаты?', 'Да. Напишите в «Консультацию», на какую сумму или услугу нужен сертификат.'],
  ['Есть парковка? Удобно ли с коляской?', 'Парковка есть рядом, в том числе места для людей с инвалидностью. Студия доступна для колясок.'],
  ['Можно ли пройти обучение колористике?', 'Да, Джулия обучает мастеров колористике и проводит повышение квалификации. Напишите в «Консультацию», чтобы узнать ближайшие даты и условия.']
];
async function consult(env, u, chat, msg) {
  u.step = null; await saveU(env, u);
  return show(env, chat, msg, '💬 <b>Консультация</b>\n\nДжулия ответит лично здесь, в чате. Выберите тему — затем опишите, что хотите, и пришлите фото волос.', TOPICS.map(([id, n]) => [B(n, 'cq:' + id)]).concat([[B('❓ Частые вопросы', 'fq')], [B('‹ Меню', 'm')]]));
}
async function consultTopic(env, u, chat, msg, topic) {
  u.step = 'consult'; u.d = Object.assign({}, u.d, { topic }); await saveU(env, u);
  const n = (TOPICS.find(t => t[0] === topic) || TOPICS[5])[1];
  const photo = topic === 'cut' || topic === 'other' || topic === 'brows' ? '' : '\n\n📸 <b>Пришлите 2–3 фото:</b>\n• ваши волосы сейчас, при дневном свете, без фильтров;\n• пример желаемого результата.\nИ напишите, что делали с волосами за последний год (домашнее окрашивание, кератин, хна).';
  return show(env, chat, msg, `${n}\n\nНапишите ваш вопрос одним или несколькими сообщениями.${photo}\n\nОтвет придёт сюда же, обычно в рабочее время ${hm((await cfg(env)).open)}–${hm((await cfg(env)).close)}.`, [[B('‹ Другая тема', 'cs')], [B('‹ Меню', 'm')]]);
}
async function faq(env, chat, msg, i) {
  if (i == null) return show(env, chat, msg, '❓ <b>Частые вопросы</b>', FAQ.map((f, j) => [B(f[0], 'fq:' + j)]).concat([[B('💬 Задать свой вопрос', 'cs')], [B('‹ Меню', 'm')]]));
  const f = FAQ[+i]; return show(env, chat, msg, `❓ <b>${H(f[0])}</b>\n\n${H(f[1])}`, [[B('✂️ Записаться', 'bk'), B('💬 Спросить', 'cs')], [B('‹ Все вопросы', 'fq')]]);
}
async function myList(env, u, chat, msg) {
  const ids = await J(env, 'ub:' + u.id, []); const now = Date.now();
  const L = (await Promise.all(ids.map(i => J(env, 'b:' + i)))).filter(b => b && (b.st === 'new' || b.st === 'ok') && startTs(b) > now - 3600e3).sort((a, b) => startTs(a) - startTs(b));
  if (!L.length) return show(env, chat, msg, '📋 У вас нет предстоящих записей.', [[B('✂️ Записаться', 'bk')], [B('‹ Меню', 'm')]]);
  const c = await cfg(env);
  const kb = L.map(b => [B('❌ Отменить ' + dShort(b.date) + ' ' + hm(b.t), 'x:' + b.id)]); kb.push([B('‹ Меню', 'm')]);
  return show(env, chat, msg, '📋 <b>Ваши записи</b>\n\n' + L.map(b => bookingText(c, b)).join('\n\n'), kb);
}
function bookingText(c, b, noSt) {
  const s = c.services.find(x => x.id === b.s) || { n: b.sn || 'Услуга', p: '' }, m = c.masters.find(x => x.id === b.m) || { n: '' };
  return `🗓 <b>${dLabel(b.date)}, ${hm(b.t)}</b>\n✂️ ${H(s.n)}${s.p ? ' — ' + H(s.p) : ''}\n👩‍🎨 ${H(m.n)}${noSt ? '' : '\n' + (b.st === 'ok' ? '✅ Подтверждена' : b.st === 'new' ? '⏳ Ждёт подтверждения' : b.st === 'no' ? '❌ Отклонена' : '❌ Отменена')}`;
}

/* ---------- запись ---------- */
async function bkCats(env, u, chat, msg) {
  const c = await cfg(env); u.d = {}; u.step = null; await saveU(env, u);
  return show(env, chat, msg, '✂️ <b>Запись</b>\n\nШаг 1. Выберите направление:', c.cats.map(([id, n]) => [B(n, 'c:' + id)]).concat([[B('‹ Меню', 'm')]]));
}
async function bkServices(env, chat, msg, cat) {
  const c = await cfg(env);
  return show(env, chat, msg, '✂️ <b>Запись</b>\n\nШаг 2. Выберите услугу:', c.services.filter(s => s.cat === cat && !s.hide).map(s => [B(s.n + ' · ' + s.p, 's:' + s.id)]).concat([[B('‹ Назад', 'bk')]]));
}
async function bkMaster(env, u, chat, msg, sid) {
  const c = await cfg(env); u.d = { s: sid }; await saveU(env, u);
  if (c.masters.length === 1) { u.d.m = c.masters[0].id; await saveU(env, u); return bkDates(env, u, chat, msg); }
  return show(env, chat, msg, '✂️ <b>Запись</b>\n\nВыберите мастера:', c.masters.map(m => [B(m.n, 'mm:' + m.id)]).concat([[B('Любой мастер', 'mm:*')], [B('‹ Назад', 'bk')]]));
}
async function bkDates(env, u, chat, msg) {
  const c = await cfg(env), s = c.services.find(x => x.id === u.d.s); if (!s) return bkCats(env, u, chat, msg);
  const ms = u.d.m === '*' ? c.masters.map(m => m.id) : [u.d.m];
  const btn = [];
  for (let i = 0; i < c.days; i++) {
    const ds = addD(today(), i);
    let n = 0; for (const m of ms) n += (await freeSlots(env, c, ds, m, s.dur)).length;
    btn.push(B((n ? '' : '· ') + (i === 0 ? 'Сегодня' : i === 1 ? 'Завтра' : dShort(ds)), n ? 'd:' + ds : 'nf'));
  }
  return show(env, chat, msg, `✂️ <b>${H(s.n)}</b>\n${H(s.p)} · около ${durTxt(s.dur).trim()}\n\nШаг 3. Выберите день:\n<i>Дни с точкой — всё занято.</i>`, rows(btn, 3).concat([[B('‹ Назад', 'c:' + s.cat)]]));
}
async function bkTimes(env, u, chat, msg, ds) {
  const c = await cfg(env), s = c.services.find(x => x.id === u.d.s); if (!s) return bkCats(env, u, chat, msg);
  u.d.date = ds; await saveU(env, u);
  const ms = u.d.m === '*' ? c.masters.map(m => m.id) : [u.d.m];
  const set = new Set(); for (const m of ms) (await freeSlots(env, c, ds, m, s.dur)).forEach(t => set.add(t));
  const L = [...set].sort((a, b) => a - b);
  if (!L.length) return show(env, chat, msg, `На ${dLabel(ds)} свободного времени нет. Выберите другой день.`, [[B('‹ К датам', 'dd')]]);
  return show(env, chat, msg, `✂️ <b>${H(s.n)}</b>\n🗓 ${dLabel(ds)}\n\nШаг 4. Выберите время:`, rows(L.map(t => B(hm(t), 't:' + t)), 4).concat([[B('‹ К датам', 'dd')]]));
}
async function bkContact(env, u, chat, msg, t) {
  u.d.t = +t; await saveU(env, u);
  if (u.phone) return bkConfirm(env, u, chat, msg);
  u.step = 'phone'; await saveU(env, u);
  if (msg) await tg(env, 'deleteMessage', { chat_id: chat, message_id: msg });
  return send(env, chat, '📱 Шаг 5. Оставьте номер телефона, чтобы администратор мог связаться с вами.\n\nНажмите кнопку ниже или напишите номер сообщением.', null, { reply_markup: { keyboard: [[{ text: '📱 Отправить мой номер', request_contact: true }]], resize_keyboard: true, one_time_keyboard: true } });
}
async function bkConfirm(env, u, chat, msg) {
  const c = await cfg(env), s = c.services.find(x => x.id === u.d.s), m = c.masters.find(x => x.id === u.d.m);
  return show(env, chat, msg, `Проверьте запись:\n\n✂️ <b>${H(s.n)}</b> — ${H(s.p)}\n👩‍🎨 ${m ? H(m.n) : 'Любой мастер'}\n🗓 <b>${dLabel(u.d.date)}, ${hm(u.d.t)}</b>\n👤 ${H(u.name || '')}, ${H(u.phone)}\n📍 ${H(c.addr)}`, [[B('✅ Записаться', 'ok')], [B('🕐 Другое время', 'dd'), B('✖️ Отмена', 'm')]]);
}
async function bkCreate(env, u, chat, msg, from) {
  const c = await cfg(env), d = u.d, s = c.services.find(x => x.id === d.s);
  if (!s || !d.date || d.t == null) return bkCats(env, u, chat, msg);
  let mid = d.m;
  const ok = async m => (await freeSlots(env, c, d.date, m, s.dur)).includes(d.t);
  if (mid === '*') { mid = null; for (const m of c.masters) if (await ok(m.id)) { mid = m.id; break; } }
  else if (!(await ok(mid))) mid = null;
  if (!mid) return show(env, chat, msg, '😔 Это время только что заняли. Выберите другое:', [[B('🕐 Выбрать время', 'd:' + d.date)]]);
  const b = { id: rid(), uid: u.id, chat, s: s.id, sn: s.n, m: mid, date: d.date, t: d.t, dur: s.dur, st: 'new', name: u.name, phone: u.phone, un: from && from.username || '', at: Date.now() };
  await P(env, 'b:' + b.id, b); await addToList(env, 'day:' + b.date, b.id); await addToList(env, 'ub:' + u.id, b.id);
  u.d = {}; u.step = null; await saveU(env, u);
  await show(env, chat, msg, `📨 <b>Заявка отправлена!</b>\n\n${bookingText(c, b)}\n\nАдминистратор подтвердит запись — мы пришлём сообщение. Напомним за день и за 2 часа до визита.`, [[B('‹ Меню', 'm')]]);
  const A = await admins(env);
  if (!A.length) return;
  for (const a of A) await send(env, a, `🆕 <b>Новая запись</b>\n\n${bookingText(c, b)}\n👤 ${H(b.name || '')} · ${H(b.phone)}${b.un ? ' · @' + H(b.un) : ''}`, [[B('✅ Подтвердить', 'aa:' + b.id), B('❌ Отклонить', 'ar:' + b.id)]]);
}

/* ---------- админ ---------- */
function adminKb() {
  return [[B('📅 Сегодня', 'ad:0'), B('📅 Завтра', 'ad:1')], [B('🗓 Другой день', 'adp')], [B('⛔ Закрыть время', 'ab'), B('🔓 Открыть', 'aub')], [B('💰 Цены и услуги', 'ap'), B('👩‍🎨 Мастера', 'am')], [B('📣 Рассылка', 'abc'), B('📊 Статистика', 'ast')]];
}
async function adminMenu(env, chat, msg) { return show(env, chat, msg, '🛠 <b>Админ-панель</b>\n\nЗдесь записи, расписание, цены и рассылка.', adminKb()); }
async function adminDay(env, chat, msg, ds) {
  const c = await cfg(env), L = (await dayBookings(env, ds)).filter(b => b.st === 'new' || b.st === 'ok').sort((a, b) => a.t - b.t);
  const bl = await J(env, 'blk:' + ds, []);
  const kb = [];
  L.forEach(b => { if (b.st === 'new') kb.push([B('✅ ' + hm(b.t) + ' подтвердить', 'aa:' + b.id), B('❌ отклонить', 'ar:' + b.id)]); else kb.push([B('🗑 Отменить ' + hm(b.t), 'ac:' + b.id)]); });
  kb.push([B('‹ Админ-панель', 'A')]);
  const txt = L.length ? L.map(b => { const s = c.services.find(x => x.id === b.s) || { n: b.sn }; const m = c.masters.find(x => x.id === b.m) || { n: '' }; return `${b.st === 'ok' ? '✅' : '⏳'} <b>${hm(b.t)}–${hm(b.t + b.dur)}</b> ${H(s.n)}\n    ${H(b.name || '')} · ${H(b.phone)}${c.masters.length > 1 ? ' · ' + H(m.n) : ''}`; }).join('\n') : 'Записей нет.';
  return show(env, chat, msg, `📅 <b>${dLabel(ds)}</b>\n\n${txt}${bl.length ? '\n\n⛔ Закрыто: ' + bl.map(x => hm(x.from) + '–' + hm(x.to)).join(', ') : ''}`, kb);
}
async function setStatus(env, c, bid, st, by) {
  const b = await J(env, 'b:' + bid); if (!b) return null;
  if (st === 'ok' && b.st !== 'new') return b;
  b.st = st; b.by = by; await P(env, 'b:' + bid, b);
  return b;
}

/* ---------- обработка ---------- */
async function onUpdate(env, up) {
  if (up.callback_query) return onCb(env, up.callback_query);
  const m = up.message; if (!m || !m.chat || m.chat.type !== 'private') return;
  const chat = m.chat.id, u = await user(env, m.from.id);
  if (!u.name) u.name = [m.from.first_name, m.from.last_name].filter(Boolean).join(' ').slice(0, 60);
  await addToList(env, 'clients', chat);
  const text = (m.text || '').trim();
  if (m.contact || (u.step === 'phone' && text && !text.startsWith('/'))) {
    if (u.step !== 'phone') return;
    const ph = m.contact ? m.contact.phone_number : text; const dg = ph.replace(/\D/g, '');
    if (dg.length < 10 || dg.length > 15) { await saveU(env, u); return send(env, chat, 'Похоже, в номере ошибка. Напишите его полностью, например +7 900 123-45-67.'); }
    u.phone = (m.contact ? '+' + dg : ph).slice(0, 20); u.step = null; await saveU(env, u);
    await send(env, chat, '👍 Номер сохранён.', null, { reply_markup: { remove_keyboard: true } });
    return bkConfirm(env, u, chat, null);
  }
  if (/^\/start/.test(text)) { u.step = null; await saveU(env, u); return menu(env, chat, null, true); }
  if (/^\/(book|zapis)/.test(text)) return bkCats(env, u, chat, null);
  if (/^\/prices/.test(text)) return prices(env, chat, null);
  if (/^\/my/.test(text)) return myList(env, u, chat, null);
  if (/^\/contacts/.test(text)) return address(env, chat, null);
  const A = await admins(env), isA = A.includes(chat);
  const am = text.match(/^\/admin(?:\s+(\S+))?/);
  if (am) {
    if (isA) return adminMenu(env, chat, null);
    const code = await env.KV.get('admincode');
    if (code && am[1] === code) { A.push(chat); await P(env, 'admins', A); await saveU(env, u); await send(env, chat, '✅ Вы администратор. Новые записи будут приходить сюда.'); return adminMenu(env, chat, null); }
    return send(env, chat, 'Чтобы войти в админ-панель, отправьте: /admin КОД');
  }
  if (isA && u.step === 'areply' && (m.photo || m.video || m.document || m.voice || m.video_note)) { const to = u.d.a; u.step = null; await saveU(env, u); await tg(env, 'copyMessage', { chat_id: to, from_chat_id: chat, message_id: m.message_id, reply_markup: { inline_keyboard: [[B('✂️ Записаться', 'bk')], [B('💬 Задать ещё вопрос', 'cs')]] } }); return send(env, chat, '✅ Отправлено клиенту.'); }
  if (isA && u.step && u.step.startsWith('a')) { if (!text) return send(env, chat, 'Напишите, пожалуйста, текстом. Отмена — /cancel'); return onAdminText(env, u, chat, text); }
  await saveU(env, u);
  const media = m.photo || m.video || m.document || m.voice || m.video_note;
  if ((text && !text.startsWith('/')) || media) {
    if (isA) return adminMenu(env, chat, null);
    if (!A.length) return send(env, chat, 'Спасибо! Пока напишите, пожалуйста, в Telegram @' + (await cfg(env)).tg + ' или позвоните.', [[B('‹ Меню', 'm')]]);
    const topic = (TOPICS.find(t => t[0] === (u.d && u.d.topic)) || [, '💬 Вопрос'])[1];
    const head = `💬 <b>Консультация</b> · ${topic}\n👤 ${H(u.name || '')}${m.from.username ? ' · @' + H(m.from.username) : ''}${u.phone ? ' · ' + H(u.phone) : ''}`;
    const fresh = !u.lastQ || Date.now() - u.lastQ > 10 * 60e3 || u.lastT !== (u.d && u.d.topic); u.lastT = u.d && u.d.topic;
    for (const a of A) {
      if (fresh) await send(env, a, head);
      await tg(env, 'copyMessage', { chat_id: a, from_chat_id: chat, message_id: m.message_id, reply_markup: { inline_keyboard: [[B('↩️ Ответить ' + (u.name || '').split(' ')[0], 'arp:' + chat)]] } });
    }
    const ack = !u.ackAt || Date.now() - u.ackAt > 60e3;
    u.lastQ = Date.now(); if (ack) u.ackAt = Date.now(); await saveU(env, u);
    if (ack) return send(env, chat, '✉️ Получили! Джулия посмотрит и ответит здесь. Можете дописать вопрос или прислать ещё фото.', [[B('✂️ Сразу записаться', 'bk')], [B('‹ Меню', 'm')]]);
    return;
  }
  return menu(env, chat, null, false);
}
async function onAdminText(env, u, chat, text) {
  const c = await cfg(env), st = u.step, arg = u.d.a;
  u.step = null; await saveU(env, u);
  if (text === '/cancel' || text.toLowerCase() === 'отмена') return adminMenu(env, chat, null);
  if (st === 'aprice') { const s = c.services.find(x => x.id === arg); if (s) { s.p = text.slice(0, 40); await P(env, 'cfg', pick(c)); } return send(env, chat, `✅ Цена обновлена: ${H(s.n)} — <b>${H(s.p)}</b>`, [[B('‹ Цены', 'ap')]]); }
  if (st === 'amaster') { c.masters.push({ id: rid(5), n: text.slice(0, 40), about: '' }); await P(env, 'cfg', pick(c)); return send(env, chat, '✅ Мастер добавлен: ' + H(text.slice(0, 40)), [[B('‹ Мастера', 'am')]]); }
  if (st === 'abc') { u.d.bc = text.slice(0, 3500); await saveU(env, u); const n = (await J(env, 'clients', [])).length; return send(env, chat, `📣 <b>Предпросмотр рассылки</b> (получат ${n} чел.):\n\n${H(u.d.bc)}`, [[B('✅ Отправить всем', 'abcs')], [B('✖️ Отмена', 'A')]]); }
  if (st === 'areply') { await send(env, arg, `💬 <b>Ответ от ${H(c.short)}</b>\n\n${H(text.slice(0, 3500))}`, [[B('✂️ Записаться', 'bk')], [B('💬 Задать ещё вопрос', 'cs')]]); return send(env, chat, '✅ Ответ отправлен клиенту.'); }
  return adminMenu(env, chat, null);
}
const pick = c => ({ services: c.services, masters: c.masters });

async function onCb(env, q) {
  const chat = q.message && q.message.chat.id, msg = q.message && q.message.message_id, d = q.data || '';
  const u = await user(env, q.from.id); if (!u.name) u.name = [q.from.first_name, q.from.last_name].filter(Boolean).join(' ').slice(0, 60);
  let note = '';
  const ans = () => tg(env, 'answerCallbackQuery', { callback_query_id: q.id, text: note || undefined });
  const [k, a, b2, c3] = d.split(':');
  try {
    if (k === 'm') await menu(env, chat, msg);
    else if (k === 'pr') await prices(env, chat, msg);
    else if (k === 'ms') await masters(env, chat, msg);
    else if (k === 'ad' && a === undefined) await address(env, chat, msg);
    else if (k === 'ct') await contact(env, chat, msg);
    else if (k === 'cs') await consult(env, u, chat, msg);
    else if (k === 'cq') await consultTopic(env, u, chat, msg, a);
    else if (k === 'fq') await faq(env, chat, msg, a);
    else if (k === 'my') await myList(env, u, chat, msg);
    else if (k === 'bk') await bkCats(env, u, chat, msg);
    else if (k === 'c') await bkServices(env, chat, msg, a);
    else if (k === 's') await bkMaster(env, u, chat, msg, a);
    else if (k === 'mm') { u.d.m = a; await saveU(env, u); await bkDates(env, u, chat, msg); }
    else if (k === 'dd') await bkDates(env, u, chat, msg);
    else if (k === 'nf') note = 'В этот день всё занято';
    else if (k === 'd') await bkTimes(env, u, chat, msg, a);
    else if (k === 't') await bkContact(env, u, chat, msg, a);
    else if (k === 'ok') await bkCreate(env, u, chat, msg, q.from);
    else if (k === 'x' || k === 'rs') {
      const bk = await J(env, 'b:' + a);
      if (bk && bk.uid === u.id && (bk.st === 'new' || bk.st === 'ok')) {
        bk.st = 'cx'; await P(env, 'b:' + a, bk); const c = await cfg(env);
        for (const ad of await admins(env)) await send(env, ad, `${k === 'rs' ? '🔁 <b>Клиент переносит запись</b>' : '🚫 <b>Клиент отменил запись</b>'}\n\n${bookingText(c, bk, 1)}\n👤 ${H(bk.name || '')} · ${H(bk.phone)}`);
        if (k === 'rs') { u.d = { s: bk.s, m: bk.m }; await saveU(env, u); await bkDates(env, u, chat, msg); }
        else await show(env, chat, msg, '❌ Запись отменена. Будем рады видеть вас в другой раз!', [[B('✂️ Записаться снова', 'bk')], [B('‹ Меню', 'm')]]);
      } else note = 'Запись уже неактуальна';
    }
    else if (k === 'ya') { const bk = await J(env, 'b:' + a); if (bk && bk.uid === u.id) { bk.yes = 1; await P(env, 'b:' + a, bk); } note = 'Спасибо! Ждём вас 💛'; await tg(env, 'editMessageReplyMarkup', { chat_id: chat, message_id: msg, reply_markup: { inline_keyboard: [] } }); }
    else if (k.startsWith('a') || k === 'A') {
      const A = await admins(env);
      if (!A.includes(chat)) note = 'Нет доступа';
      else await onAdminCb(env, u, chat, msg, k, a, b2, c3, q, n => note = n);
    }
  } catch (e) { console.error(e); note = 'Что-то пошло не так, попробуйте ещё раз'; }
  await ans();
}
async function onAdminCb(env, u, chat, msg, k, a, b2, c3, q, setNote) {
  const c = await cfg(env);
  if (k === 'A') return adminMenu(env, chat, msg);
  if (k === 'ad') return adminDay(env, chat, msg, addD(today(), +a));
  if (k === 'adp') return show(env, chat, msg, '🗓 Выберите день:', rows([...Array(14)].map((_, i) => addD(today(), i)).map(ds => B(dShort(ds), 'adx:' + ds)), 4).concat([[B('‹ Админ-панель', 'A')]]));
  if (k === 'adx') return adminDay(env, chat, msg, a);
  if (k === 'aa' || k === 'ar' || k === 'ac') {
    const st = k === 'aa' ? 'ok' : k === 'ar' ? 'no' : 'cx';
    const bk = await J(env, 'b:' + a); if (!bk) return setNote('Запись не найдена');
    if (k === 'aa' && bk.st !== 'new') return setNote(bk.st === 'ok' ? 'Уже подтверждена' : 'Запись уже отменена');
    await setStatus(env, c, a, st, chat); bk.st = st;
    const ctext = st === 'ok' ? `✅ <b>Запись подтверждена!</b>\n\n${bookingText(c, bk)}\n📍 ${H(c.addr)}\n\nНапомним за день и за 2 часа. Если планы изменятся — отмените запись в «Мои записи».`
      : `😔 К сожалению, ${st === 'no' ? 'не получится принять вас' : 'запись пришлось отменить'} ${dLabel(bk.date)} в ${hm(bk.t)}. Выберите, пожалуйста, другое время или позвоните нам: ${H(c.phone)}.`;
    await send(env, bk.chat, ctext, st === 'ok' ? [[U('🗺 Маршрут', c.route)], [B('📋 Мои записи', 'my')]] : [[B('🕐 Выбрать другое время', 'bk')]]);
    setNote(st === 'ok' ? 'Подтверждено, клиент получил сообщение' : 'Клиенту отправлено сообщение');
    if (q.message.text && q.message.text.startsWith('🆕')) return show(env, chat, msg, q.message.text.replace('🆕 Новая запись', st === 'ok' ? '✅ Подтверждено' : '❌ Отклонено'), []);
    return adminDay(env, chat, msg, bk.date);
  }
  if (k === 'ab') return show(env, chat, msg, '⛔ <b>Закрыть время</b>\nВыберите день:', rows([...Array(14)].map((_, i) => addD(today(), i)).map(ds => B(dShort(ds), 'abd:' + ds)), 4).concat([[B('‹ Админ-панель', 'A')]]));
  if (k === 'abd') { const ts = []; for (let t = c.open; t < c.close; t += 60) ts.push(B('с ' + hm(t), 'abt:' + a + ':' + t)); return show(env, chat, msg, `⛔ ${dLabel(a)}\nС какого времени закрыть?`, [[B('🚫 Весь день', 'abl:' + a + ':' + c.open + ':' + (c.close - c.open))]].concat(rows(ts, 4), [[B('‹ Назад', 'ab')]])); }
  if (k === 'abt') return show(env, chat, msg, `⛔ ${dLabel(a)} с ${hm(+b2)}\nНа сколько?`, [[1, 2, 3, 4].map(h => B(h + ' ч', 'abl:' + a + ':' + b2 + ':' + h * 60)), [B('До конца дня', 'abl:' + a + ':' + b2 + ':' + (c.close - +b2))], [B('‹ Назад', 'abd:' + a)]]);
  if (k === 'abl') { const L = await J(env, 'blk:' + a, []); const from = +b2, to = Math.min(c.close, from + +c3); L.push({ from, to, m: null }); await P(env, 'blk:' + a, L); setNote('Время закрыто'); return show(env, chat, msg, `✅ Закрыто: ${dLabel(a)}, ${hm(from)}–${hm(to)}.\nКлиенты не смогут записаться на это время. Уже существующие записи не отменяются.`, [[B('⛔ Закрыть ещё', 'ab')], [B('‹ Админ-панель', 'A')]]); }
  if (k === 'aub') { const kb = []; for (let i = 0; i < 30; i++) { const ds = addD(today(), i), L = await J(env, 'blk:' + ds, []); L.forEach((x, j) => kb.push([B('🔓 ' + dShort(ds) + ' ' + hm(x.from) + '–' + hm(x.to), 'aux:' + ds + ':' + j)])); } kb.push([B('‹ Админ-панель', 'A')]); return show(env, chat, msg, kb.length > 1 ? '🔓 Нажмите, чтобы открыть время:' : 'Закрытого времени нет.', kb); }
  if (k === 'aux') { const L = await J(env, 'blk:' + a, []); L.splice(+b2, 1); await P(env, 'blk:' + a, L); setNote('Время открыто'); return onAdminCb(env, u, chat, msg, 'aub', null, null, null, q, setNote); }
  if (k === 'ap') return show(env, chat, msg, '💰 <b>Цены и услуги</b>\nВыберите услугу:', c.services.map(s => [B((s.hide ? '🙈 ' : '') + s.n + ' · ' + s.p, 'aps:' + s.id)]).concat([[B('‹ Админ-панель', 'A')]]));
  if (k === 'aps') { const s = c.services.find(x => x.id === a); return show(env, chat, msg, `<b>${H(s.n)}</b>\nЦена: ${H(s.p)}\nДлительность: ${durTxt(s.dur).trim()}\n${s.hide ? '🙈 Скрыта от клиентов' : '👁 Видна клиентам'}`, [[B('✏️ Изменить цену', 'app:' + s.id)], [B('⏱ Длительность', 'apd:' + s.id)], [B(s.hide ? '👁 Показать клиентам' : '🙈 Скрыть', 'aph:' + s.id)], [B('‹ Услуги', 'ap')]]); }
  if (k === 'app') { u.step = 'aprice'; u.d = { a }; await saveU(env, u); return show(env, chat, msg, '✏️ Напишите новую цену сообщением, например: <code>17 000 ₽</code> или <code>от 2 000 ₽</code>.\n\nОтмена — /cancel', []); }
  if (k === 'apd') return show(env, chat, msg, '⏱ Сколько длится услуга?', rows([30, 45, 60, 90, 120, 150, 180, 240, 300, 360].map(m => B(durTxt(m).trim(), 'apdd:' + a + ':' + m)), 3).concat([[B('‹ Назад', 'aps:' + a)]]));
  if (k === 'apdd') { const s = c.services.find(x => x.id === a); s.dur = +b2; await P(env, 'cfg', pick(c)); setNote('Сохранено'); return onAdminCb(env, u, chat, msg, 'aps', a, null, null, q, setNote); }
  if (k === 'aph') { const s = c.services.find(x => x.id === a); s.hide = !s.hide; await P(env, 'cfg', pick(c)); return onAdminCb(env, u, chat, msg, 'aps', a, null, null, q, setNote); }
  if (k === 'am') return show(env, chat, msg, '👩‍🎨 <b>Мастера</b>\n' + c.masters.map(m => '• ' + H(m.n)).join('\n') + '\n\nЕсли мастеров несколько, клиент выбирает мастера при записи.', c.masters.length > 1 ? c.masters.map(m => [B('🗑 Удалить ' + m.n, 'amx:' + m.id)]).concat([[B('➕ Добавить мастера', 'ama')], [B('‹ Админ-панель', 'A')]]) : [[B('➕ Добавить мастера', 'ama')], [B('‹ Админ-панель', 'A')]]);
  if (k === 'amx') { if (c.masters.length > 1) { c.masters = c.masters.filter(m => m.id !== a); await P(env, 'cfg', pick(c)); } return onAdminCb(env, u, chat, msg, 'am', null, null, null, q, setNote); }
  if (k === 'ama') { u.step = 'amaster'; await saveU(env, u); return show(env, chat, msg, 'Напишите имя мастера сообщением.\n\nОтмена — /cancel', []); }
  if (k === 'abc') { u.step = 'abc'; await saveU(env, u); return show(env, chat, msg, '📣 Напишите текст рассылки одним сообщением — например, об акции или свободных окнах.\n\nОтмена — /cancel', []); }
  if (k === 'abcs') {
    const text = u.d.bc; if (!text) return adminMenu(env, chat, msg);
    u.d = {}; await saveU(env, u);
    const L = await J(env, 'clients', []); let ok = 0;
    for (const id of L) { const r = await send(env, id, `📣 <b>${H(c.short)}</b>\n\n${H(text)}`, [[B('✂️ Записаться', 'bk')]]); if (r && r.ok) ok++; await new Promise(r => setTimeout(r, 40)); }
    return show(env, chat, msg, `✅ Рассылка отправлена: ${ok} из ${L.length}.`, [[B('‹ Админ-панель', 'A')]]);
  }
  if (k === 'arp') { u.step = 'areply'; u.d = { a: +a }; await saveU(env, u); return send(env, chat, 'Напишите ответ клиенту сообщением. Отмена — /cancel'); }
  if (k === 'ast') {
    const cl = (await J(env, 'clients', [])).length; let n = 0, ok = 0, cx = 0;
    for (let i = -30; i <= 14; i++) for (const b of await dayBookings(env, addD(today(), i))) { n++; if (b.st === 'ok') ok++; if (b.st === 'cx' || b.st === 'no') cx++; }
    return show(env, chat, msg, `📊 <b>Статистика</b>\n\n👥 Клиентов в боте: ${cl}\n🗓 Заявок за 30 дней и на 2 недели вперёд: ${n}\n✅ Подтверждено: ${ok}\n❌ Отменено и отклонено: ${cx}`, [[B('‹ Админ-панель', 'A')]]);
  }
  return adminMenu(env, chat, msg);
}

/* ---------- напоминания (cron) ---------- */
async function cron(env) {
  const c = await cfg(env), now = Date.now();
  for (const ds of [addD(today(), -1), today(), addD(today(), 1), addD(today(), 2)]) {
    for (const b of await dayBookings(env, ds)) {
      const left = (startTs(b) - now) / 3600e3; let ch = false;
      if (b.st === 'ok' && !b.r24 && left <= 24.25 && left > 3 && (startTs(b) - b.at) / 3600e3 > 26) {
        await send(env, b.chat, `🔔 <b>Напоминаем о записи завтра</b>\n\n${bookingText(c, b)}\n📍 ${H(c.addr)}`, [[B('👍 Приду', 'ya:' + b.id)], [B('🔁 Перенести', 'rs:' + b.id), B('❌ Отменить', 'x:' + b.id)]]); b.r24 = 1; ch = true;
      }
      if (b.st === 'ok' && !b.r2 && left <= 2.25 && left > 0) {
        await send(env, b.chat, `⏰ <b>Ждём вас сегодня в ${hm(b.t)}</b>\n✂️ ${H(b.sn)}\n📍 ${H(c.addr)}`, [[U('🗺 Маршрут', c.route)], [B('❌ Не смогу прийти', 'x:' + b.id)]]); b.r2 = 1; ch = true;
      }
      if (b.st === 'ok' && !b.rv && left <= -(b.dur / 60 + 2) && left > -30) {
        await send(env, b.chat, `💛 Спасибо, что были в ${H(c.short)}!\n\nЕсли вам понравилось, оставьте, пожалуйста, отзыв — это очень помогает студии.`, [[U('⭐ Оставить отзыв', c.reviews)], [B('✂️ Записаться снова', 'bk')]]); b.rv = 1; ch = true;
      }
      if (ch) await P(env, 'b:' + b.id, b);
    }
  }
}

/* ---------- страница подключения ---------- */
const page = (body) => new Response(`<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Подключение бота</title><style>body{font:17px/1.45 -apple-system,Segoe UI,Roboto,sans-serif;background:#f6f1ec;color:#2a211c;margin:0;padding:24px 16px}main{max-width:480px;margin:auto;background:#fff;border-radius:18px;padding:22px;box-shadow:0 8px 30px #0001}h1{font-size:22px;margin:0 0 8px}input{width:100%;box-sizing:border-box;font:inherit;padding:14px;border:1.5px solid #ddd;border-radius:12px;margin:12px 0}button{width:100%;font:inherit;font-weight:600;padding:14px;border:0;border-radius:12px;background:#2a211c;color:#fff}code{background:#f3ece6;padding:3px 7px;border-radius:6px;font-size:18px}.ok{color:#2e7d32}.err{color:#c62828}small{color:#7a6a60}</style></head><body><main>${body}</main></body></html>`, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' } });
async function setup(req, env, u) {
  if (!env.SETUP_KEY || u.searchParams.get('k') !== env.SETUP_KEY) return new Response('Not found', { status: 404 });
  const k = H(u.searchParams.get('k'));
  if (req.method === 'POST') {
    const f = await req.formData(), tok = String(f.get('token') || '').trim();
    if (!/^\d{6,12}:[A-Za-z0-9_-]{30,}$/.test(tok)) return page(`<h1 class="err">Токен не похож на настоящий</h1><p>Скопируйте его из сообщения @BotFather целиком: цифры, двоеточие и длинная строка.</p><p><a href="?k=${k}">Попробовать ещё раз</a></p>`);
    const me = await fetch('https://api.telegram.org/bot' + tok + '/getMe').then(r => r.json()).catch(() => null);
    if (!me || !me.ok) return page(`<h1 class="err">Telegram не принял токен</h1><p>Проверьте, что скопировали его полностью. Если токен меняли в @BotFather (Revoke), возьмите новый.</p><p><a href="?k=${k}">Попробовать ещё раз</a></p>`);
    await env.KV.put('tok', tok);
    const sec = rid(24); await env.KV.put('whsec', sec);
    const wh = await tg(env, 'setWebhook', { url: u.origin + '/tg', secret_token: sec, allowed_updates: ['message', 'callback_query'], drop_pending_updates: true });
    await tg(env, 'setMyCommands', { commands: [{ command: 'start', description: 'Главное меню' }, { command: 'book', description: 'Записаться' }, { command: 'prices', description: 'Цены' }, { command: 'my', description: 'Мои записи' }, { command: 'contacts', description: 'Адрес и контакты' }] });
    await tg(env, 'setChatMenuButton', { menu_button: { type: 'commands' } });
    await tg(env, 'setMyDescription', { description: 'Онлайн-запись в Julia Shire Beauty Studio: окрашивание, блонд «под ключ», кератин. Выберите услугу и удобное время — мы напомним о визите.' });
    await tg(env, 'setMyShortDescription', { short_description: 'Запись в Julia Shire Beauty Studio · Москва, Челюскинская, 9' });
    let code = await env.KV.get('admincode'); if (!code) { code = rid(6).toUpperCase(); await env.KV.put('admincode', code); }
    return page(`<h1 class="ok">✅ Бот подключён</h1><p>Бот: <b>@${H(me.result.username)}</b>${wh && wh.ok ? '' : ' <span class="err">(вебхук не установился — обновите страницу)</span>'}</p><p><b>Чтобы стать администратором</b>, откройте бота и отправьте ему сообщение:</p><p><code>/admin ${code}</code></p><p><small>Этот код можно дать владельцу салона и администратору — каждый, кто его отправит, будет получать заявки и видеть админ-панель. Никому больше его не показывайте.</small></p><p><a href="https://t.me/${H(me.result.username)}">Открыть бота →</a></p>`);
  }
  const has = await env.KV.get('tok');
  return page(`<h1>Подключение бота</h1><p>${has ? '<b class="ok">Бот уже подключён.</b> Чтобы заменить токен, вставьте новый.' : 'Вставьте токен, который прислал <b>@BotFather</b>.'}</p><form method="post"><input name="token" type="password" autocomplete="off" placeholder="1234567890:AA…" required><button>Подключить</button></form><p><small>Токен сохраняется только на сервере бота и больше нигде не показывается.</small></p>`);
}

export default {
  async fetch(req, env, ctx) {
    const u = new URL(req.url);
    if (u.pathname === '/tg' && req.method === 'POST') {
      const sec = await env.KV.get('whsec');
      if (!sec || req.headers.get('x-telegram-bot-api-secret-token') !== sec) return new Response('forbidden', { status: 403 });
      const up = await req.json().catch(() => null);
      if (up) ctx.waitUntil(onUpdate(env, up).catch(e => console.error(e)));
      return new Response('ok');
    }
    if (u.pathname === '/setup') return setup(req, env, u);
    if (u.pathname === '/') return new Response('Julia Shire booking bot', { headers: { 'content-type': 'text/plain; charset=utf-8' } });
    return new Response('Not found', { status: 404 });
  },
  async scheduled(ev, env, ctx) { ctx.waitUntil(cron(env)); }
};
export { onUpdate, cron, freeSlots, DEF };
