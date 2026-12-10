// Telegram-бот «В каком канале какой товар».
// Бота добавляют админом в каналы поставщиков. Он сам читает новые посты и запоминает: товар → канал.
// Старые товары можно подгрузить, переслав посты боту в личку. Поиск: напиши товар — ответит, в каком канале.
// Данные в KV. Токен вводится на /setup. Первый, кто нажал /start в личке, становится владельцем.

const esc = (s) => String(s == null ? "" : s).replace(/[<&>]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;" }[c]));
const norm = (s) => String(s || "").trim().toLowerCase().replace(/\s+/g, " ");

async function tg(env, method, payload) {
  const token = await env.KV.get("bot_token"); if (!token) return { ok: false };
  const r = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
  return r.json().catch(() => ({ ok: false }));
}
const send = (env, chat, text, extra = {}) => tg(env, "sendMessage", { chat_id: chat, text, parse_mode: "HTML", disable_web_page_preview: true, ...extra });

async function getPosts(env) { try { return JSON.parse((await env.KV.get("posts")) || "{}") || {}; } catch { return {}; } }
async function putPosts(env, p) { await env.KV.put("posts", JSON.stringify(p)); }

const HELP =
`<b>Бот «Товар → Канал поставщика»</b>

Я слежу за каналами твоих поставщиков и запоминаю, в каком канале какой товар.

🔎 Напиши название товара — покажу, в каком канале он есть (с ссылкой на пост).

Как подключить канал:
1) Добавь меня в канал поставщика как <b>администратора</b> (хватит прав на чтение).
2) Новые посты я записываю сам.
3) Старые товары — просто <b>перешли мне сюда</b> посты из канала, я их тоже запомню.

Команды:
• /channels — какие каналы я вижу и сколько товаров
• /help — помощь`;

function chanName(chat) { return chat.title || (chat.username ? "@" + chat.username : "канал " + chat.id); }
function postLink(cid, mid, uname) {
  if (uname) return `https://t.me/${uname}/${mid}`;
  const s = String(cid).replace(/^-100/, "");
  return `https://t.me/c/${s}/${mid}`;
}

async function indexPost(env, chat, mid, text) {
  if (!text || !text.trim()) return false;
  const posts = await getPosts(env);
  posts[`${chat.id}:${mid}`] = { cid: chat.id, name: chanName(chat), uname: chat.username || "", mid, text: text.slice(0, 1500), ts: Date.now() };
  await putPosts(env, posts);
  return true;
}

function search(posts, q) {
  const nq = norm(q); if (!nq) return [];
  const out = [];
  for (const p of Object.values(posts)) {
    const nt = norm(p.text);
    if (nt.includes(nq)) {
      // вырезать строку с совпадением для показа
      const line = (p.text.split("\n").find((l) => norm(l).includes(nq)) || p.text).trim().slice(0, 120);
      out.push({ ...p, line });
    }
  }
  return out;
}

async function handle(update, env) {
  // посты из каналов (бот — админ) → индексируем
  const cp = update.channel_post || update.edited_channel_post;
  if (cp && cp.chat) { await indexPost(env, cp.chat, cp.message_id, cp.text || cp.caption || ""); return; }

  const msg = update.message; if (!msg) return;
  const chat = msg.chat.id, uid = msg.from?.id, text = (msg.text || "").trim();

  let owner = await env.KV.get("owner");
  if (!owner && uid && /^\/start/.test(text)) { await env.KV.put("owner", String(uid)); owner = String(uid); }
  const isOwner = owner && String(uid) === owner;

  // пересланный из канала пост → backfill (старые товары)
  const fchat = msg.forward_from_chat || (msg.forward_origin && msg.forward_origin.chat);
  if (fchat && fchat.type === "channel") {
    const fmid = msg.forward_from_message_id || (msg.forward_origin && msg.forward_origin.message_id) || Date.now();
    const ok = await indexPost(env, fchat, fmid, msg.text || msg.caption || "");
    return send(env, chat, ok ? `✅ Записал из «${esc(chanName(fchat))}».` : "В этом посте нет текста — не смог записать.");
  }

  if (/^\/(start|help)/.test(text)) return send(env, chat, HELP + (isOwner ? "\n\n✅ Ты владелец." : ""));

  if (/^\/channels/.test(text)) {
    const posts = await getPosts(env); const by = {};
    for (const p of Object.values(posts)) { by[p.name] = (by[p.name] || 0) + 1; }
    const keys = Object.keys(by);
    if (!keys.length) return send(env, chat, "Пока не вижу ни одного канала.\n\nДобавь меня админом в канал поставщика или перешли мне сюда пост из него.");
    return send(env, chat, "📡 <b>Вижу каналы:</b>\n\n" + keys.map((k) => `• ${esc(k)} — ${by[k]} тов.`).join("\n"));
  }

  if (/^\/watch\b/i.test(text)) {
    if(!isOwner) return send(env, chat, "Управлять каналами может только владелец.");
    const arg=text.replace(/^\/watch\b/i,"").trim();
    if(!arg) return send(env, chat, "Пришли ссылки/имена каналов: <code>/watch @kanal1 @kanal2</code>\nИли просто перешли мне любой пост из канала.");
    const names=arg.split(/[\s,]+/).map(x=>x.replace(/^@/,"").replace(/^https?:\/\/t\.me\//,"").replace(/\/.*$/,"")).filter(Boolean);
    const list=await getChannels(env); for(const nm of names) if(!list.includes(nm)) list.push(nm); await putChannels(env,list);
    await send(env, chat, "⏳ Беру каналы: "+names.map(n=>"@"+n).join(", ")+" — читаю товары…");
    let tot=0; for(const nm of names) tot+=await scrapeChannel(env,nm);
    return send(env, chat, tot?`✅ Готово. Нашёл ${tot} постов с товарами. Теперь ищи — пиши название товара.`:`Не смог прочитать. Канал должен быть <b>публичным</b> (есть @имя). Если он закрытый — добавь меня в него админом или перешли посты.`);
  }
  if (/^\/spisok/i.test(text)) {
    const list=await getChannels(env);
    return send(env, chat, list.length?("📡 Слежу за каналами:\n"+list.map(u=>"• @"+u).join("\n")+"\n\nОбновляю сам раз в полчаса."):"Каналы не заданы. Пришли: /watch @канал");
  }
  if (!text) return;

  // поиск товара
  const found = search(await getPosts(env), text);
  if (!found.length) {
    return send(env, chat, `🔎 «${esc(text)}» — не нашёл ни в одном канале.\n\nЕсли товар точно есть — перешли мне пост из того канала, и я запомню.`);
  }
  // сгруппировать по каналам
  const byCh = {};
  for (const f of found) (byCh[f.name] = byCh[f.name] || []).push(f);
  const blocks = Object.entries(byCh).slice(0, 5).map(([name, arr]) => {
    const f = arr[0];
    return `📡 <b>${esc(name)}</b>\n   ${esc(f.line)}\n   <a href="${postLink(f.cid, f.mid, f.uname)}">открыть пост</a>${arr.length > 1 ? ` (+${arr.length - 1})` : ""}`;
  });
  return send(env, chat, `🔎 Нашёл «${esc(text)}»:\n\n` + blocks.join("\n\n"));
}

async function getChannels(env){ try{return JSON.parse((await env.KV.get("channels"))||"[]")||[]}catch{return[]} }
async function putChannels(env,list){ await env.KV.put("channels", JSON.stringify(list)); }
const stripTags=(h)=>h.replace(/<br\s*\/?>/gi,"\n").replace(/<[^>]+>/g,"").replace(/&amp;/g,"&").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&nbsp;/g," ").trim();

// Прочитать публичный канал t.me/s/<uname> и проиндексировать посты (без добавления бота в канал).
async function scrapeChannel(env, uname){
  uname=String(uname).replace(/^@/,"").replace(/^https?:\/\/t\.me\//,"").replace(/\/.*$/,"").trim();
  if(!uname) return 0;
  let html="";
  try{ const r=await fetch(`https://t.me/s/${uname}`,{headers:{"User-Agent":"Mozilla/5.0 (compatible; TovarBot/1.0)"}}); if(!r.ok) return 0; html=await r.text(); }catch{ return 0; }
  const posts=await getPosts(env); let n=0;
  // разбить на блоки по постам, в каждом найти id и текст
  const parts=html.split('data-post="');
  for(let i=1;i<parts.length;i++){
    const blk=parts[i];
    const idm=blk.match(/^([^"\/]+)\/(\d+)"/); if(!idm) continue;
    const mid=idm[2];
    const tm=blk.match(/tgme_widget_message_text[^>]*>([\s\S]*?)<\/div>/);
    const text=tm?stripTags(tm[1]):"";
    if(!text) continue;
    posts[`-${uname}:${mid}`]={ cid:"@"+uname, name:"@"+uname, uname, mid, text:text.slice(0,1500), ts:Date.now() };
    n++;
  }
  if(n) await putPosts(env,posts);
  return n;
}
async function scrapeAll(env){
  let total=0; for(const u of await getChannels(env)) total+=await scrapeChannel(env,u);
  await env.KV.put("last_scrape", String(Date.now()));
  return total;
}

function setupPage(msg, err, uname) {
  return `<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Настройка бота</title>
<style>body{font-family:-apple-system,Segoe UI,Roboto,sans-serif;background:#0f1420;color:#eaf0ff;margin:0;padding:24px;line-height:1.5}
.c{max-width:470px;margin:0 auto;background:#161d2e;border:1px solid #27324a;border-radius:16px;padding:22px}
h1{font-size:20px;margin:0 0 4px}.m{font-size:13px;color:#9fb0d6;margin:0 0 16px}
input{width:100%;box-sizing:border-box;border:1px solid #27324a;border-radius:11px;padding:12px;font-size:15px;background:#0f1420;color:#fff;margin:8px 0}
button{width:100%;background:#4f7cff;color:#fff;border:0;border-radius:12px;padding:13px;font-size:16px;font-weight:700;cursor:pointer}
.ok{background:#11351f;border:1px solid #1f6b3a;border-radius:11px;padding:12px;font-size:14px;margin-bottom:14px}
.err{background:#3a1414;border:1px solid #6b1f1f;border-radius:11px;padding:12px;font-size:14px;margin-bottom:14px}
ol{font-size:13px;color:#9fb0d6;padding-left:18px}a{color:#8fb0ff}code{background:#0f1420;padding:2px 6px;border-radius:5px}</style></head>
<body><div class="c"><h1>📡 Бот «Товар → Канал»</h1><p class="m">Следит за каналами поставщиков</p>
${msg ? `<div class="${err ? "err" : "ok"}">${msg}</div>` : ""}
${uname ? `` : `<ol>
<li>В Telegram открой <a href="https://t.me/BotFather">@BotFather</a>. Можно взять <b>существующего</b> бота (/mybots → API Token) или создать нового (/newbot).</li>
<li>Скопируй <b>токен</b> (вида <code>1234567890:AA...</code>).</li>
<li>Вставь его ниже и нажми «Сохранить».</li>
</ol>
<form method="POST"><input name="token" placeholder="Токен бота" autocomplete="off" required><button>Сохранить</button></form>`}
</div></body></html>`;
}

export default {
  async scheduled(event, env, ctx){ ctx.waitUntil(scrapeAll(env)); },
  async fetch(request, env) {
    const url = new URL(request.url), path = url.pathname;
    if (path === "/telegram" && request.method === "POST") {
      const u = await request.json().catch(() => null);
      if (u) await handle(u, env);
      return new Response("ok");
    }
    if (path === "/setup") {
      if (url.searchParams.get("key") !== env.SETUP_KEY) return new Response("Неверный ключ", { status: 403 });
      if (request.method === "POST") {
        const form = await request.formData();
        const token = String(form.get("token") || "").trim();
        if (!/^\d{6,}:[\w-]{20,}$/.test(token)) return new Response(setupPage("❌ Токен выглядит неверно.", true), { headers: { "Content-Type": "text/html; charset=utf-8" } });
        await env.KV.put("bot_token", token);
        const wh = await tg(env, "setWebhook", { url: `${url.origin}/telegram`, allowed_updates: ["message", "channel_post", "edited_channel_post"] });
        const me = await tg(env, "getMe", {}); const uname = me?.result?.username;
        await tg(env, "setMyCommands", { commands: [
          { command: "channels", description: "Какие каналы я вижу" },
          { command: "watch", description: "Добавить канал поставщика" },
          { command: "spisok", description: "Список каналов" },
          { command: "help", description: "Помощь" } ] });
        return new Response(setupPage(`✅ Токен сохранён${wh.ok ? ", бот подключён" : ""}.<br><br><b>Дальше:</b> открой <a href="https://t.me/${uname}">@${uname}</a>, нажми <b>Start</b> (станешь владельцем), затем добавь бота <b>администратором</b> в каналы поставщиков.`, false, uname), { headers: { "Content-Type": "text/html; charset=utf-8" } });
      }
      return new Response(setupPage(), { headers: { "Content-Type": "text/html; charset=utf-8" } });
    }
    if (path === "/") return new Response("Tovar-kanal bot", { status: 200 });
    return new Response("Not found", { status: 404 });
  },
};
