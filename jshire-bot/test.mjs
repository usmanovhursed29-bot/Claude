import W, { onUpdate, cron } from './index.js';
const store = new Map();
const env = { SETUP_KEY: 'sk1', KV: { get: async k => store.has(k) ? store.get(k) : null, put: async (k, v) => { store.set(k, v); } } };
const log = [];
globalThis.fetch = async (url, o) => { const m = String(url).split('/').pop(); const body = o && o.body ? JSON.parse(o.body) : {}; log.push({ m, body }); return { json: async () => ({ ok: true, result: { message_id: 77, username: 'jshire_test_bot' } }) }; };
const last = (n = 1) => log.filter(x => x.m !== 'answerCallbackQuery').slice(-n).map(x => `${x.m} → ${x.body.chat_id || ''}: ${(x.body.text || '').replace(/\n/g, ' ⏎ ').slice(0, 170)}${x.body.reply_markup && x.body.reply_markup.inline_keyboard ? '  [' + x.body.reply_markup.inline_keyboard.flat().map(b => b.text).slice(0, 8).join(' | ') + ']' : ''}`).join('\n');
const ctx = { waitUntil: p => p };
// setup
let fd = new FormData(); fd.set('token', '123456789:AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA');
let r = await W.fetch(new Request('https://bot.example/setup?k=sk1', { method: 'POST', body: fd }), env, ctx);
const html = await r.text(); const code = html.match(/\/admin (\w+)/)[1]; console.log('setup ok, code', code, 'webhook', log.find(x => x.m === 'setWebhook').body.url);
console.log('bad key', (await W.fetch(new Request('https://bot.example/setup?k=x'), env, ctx)).status);
console.log('bad secret', (await W.fetch(new Request('https://bot.example/tg', { method: 'POST', body: '{}' }), env, ctx)).status);
const ADM = 500, CL = 900;
const msg = (id, text, extra = {}) => onUpdate(env, { message: Object.assign({ chat: { id, type: 'private' }, from: { id, first_name: id === ADM ? 'Джулия' : 'Анна', username: 'u' + id }, text }, extra) });
let qid = 0; const cb = (id, data, text = '') => onUpdate(env, { callback_query: { id: String(++qid), data, from: { id, first_name: 'Анна' }, message: { chat: { id }, message_id: 77, text } } });
await msg(ADM, '/admin WRONG'); console.log(last());
await msg(ADM, '/admin ' + code); console.log(last(2));
await msg(CL, '/start'); console.log(last());
await cb(CL, 'pr'); console.log(last());
await cb(CL, 'bk'); await cb(CL, 'c:hair'); console.log(last());
await cb(CL, 's:tnm'); console.log(last());
const tmr = new Date(Date.now() + 3 * 3600e3 + 2 * 864e5).toISOString().slice(0, 10);
await cb(CL, 'd:' + tmr); console.log(last());
await cb(CL, 't:' + (13 * 60)); console.log(last());
await msg(CL, undefined, { contact: { phone_number: '79001234567' } }); console.log(last(2));
await cb(CL, 'ok'); console.log(last(2));
const bid = [...store.keys()].find(k => k.startsWith('b:')).slice(2);
await cb(ADM, 'aa:' + bid, '🆕 Новая запись ...'); console.log(last(2));
// slot now busy?
await cb(CL, 'bk'); await cb(CL, 'c:hair'); await cb(CL, 's:cut'); await cb(CL, 'd:' + tmr); console.log('times after booking:', last());
await cb(CL, 'my'); console.log(last());
// question forwarding
await msg(CL, 'А можно с ребёнком?'); console.log(last(2));
await cb(ADM, 'arp:' + CL); await msg(ADM, 'Да, конечно!'); console.log(last(2));
// admin
await cb(ADM, 'ad:2'); console.log(last());
await cb(ADM, 'abd:' + tmr); await cb(ADM, 'abl:' + tmr + ':' + (15 * 60) + ':120'); console.log(last());
await cb(CL, 'd:' + tmr); console.log('times after block:', last());
await cb(ADM, 'aps:brw'); await cb(ADM, 'app:brw'); await msg(ADM, '2 100 ₽'); console.log(last());
await cb(CL, 'pr'); console.log(last().slice(0, 400));
await cb(ADM, 'abc'); await msg(ADM, 'Скидка 10% на тонирование до пятницы!'); console.log(last()); await cb(ADM, 'abcs'); console.log(last());
await cb(ADM, 'ast'); console.log(last());
await cb(CL, 'aa:' + bid); console.log('client tries admin:', log.slice(-1)[0].body.text);
// cron: move booking to ~23.5h ahead and created long ago
const b = JSON.parse(store.get('b:' + bid)); const t = new Date(Date.now() + 3 * 3600e3 + 23.5 * 3600e3); b.date = t.toISOString().slice(0, 10); b.t = t.getUTCHours() * 60; b.at = Date.now() - 5 * 864e5; store.set('b:' + bid, JSON.stringify(b)); store.set('day:' + b.date, JSON.stringify([bid]));
await cron(env); console.log('cron24:', last());
const b2 = JSON.parse(store.get('b:' + bid)); const t2 = new Date(Date.now() + 3 * 3600e3 + 1.5 * 3600e3); b2.date = t2.toISOString().slice(0, 10); b2.t = t2.getUTCHours() * 60 + t2.getUTCMinutes(); store.set('b:' + bid, JSON.stringify(b2)); store.set('day:' + b2.date, JSON.stringify([bid]));
await cron(env); console.log('cron2:', last()); const n = log.length; await cron(env); console.log('no duplicate:', log.length === n);
await cb(CL, 'x:' + bid); console.log(last(2));
console.log('--- consult');
await msg(CL, '/start'); console.log(last());
await cb(CL, 'cs'); console.log(last());
await cb(CL, 'cq:blond'); console.log(last());
await msg(CL, undefined, { message_id: 11, photo: [{ file_id: 'x' }] }); console.log(last(3));
await msg(CL, 'Хочу холодный блонд, сейчас крашусь дома в русый', { message_id: 12 }); console.log(last(2));
await cb(ADM, 'arp:' + CL); await msg(ADM, 'Добрый день! По фото подойдёт блонд под ключ, около 16 000 ₽.'); console.log(last(2));
await cb(ADM, 'arp:' + CL); await msg(ADM, undefined, { message_id: 50, photo: [{ file_id: 'y' }] }); console.log(last(2));
await cb(CL, 'fq'); await cb(CL, 'fq:1'); console.log(last());
