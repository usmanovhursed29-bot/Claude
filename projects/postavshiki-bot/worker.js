// Telegram-бот «Товар → Поставщик».
// Владелец добавляет товары с поставщиком, затем пишет боту название товара — бот отвечает, от кого он.
// Данные в KV (ключ "db" = JSON). Токен вводится на /setup. Первый, кто нажал /start, становится владельцем.

const esc = (s) => String(s == null ? "" : s).replace(/[<&>]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;" }[c]));
const norm = (s) => String(s || "").trim().toLowerCase().replace(/\s+/g, " ");

async function tg(env, method, payload) {
  const token = await env.KV.get("bot_token");
  if (!token) return { ok: false };
  const r = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
  });
  return r.json().catch(() => ({ ok: false }));
}
const send = (env, chat, text, extra = {}) => tg(env, "sendMessage", { chat_id: chat, text, parse_mode: "HTML", disable_web_page_preview: true, ...extra });

async function getDB(env) { try { return JSON.parse((await env.KV.get("db")) || "{}") || {}; } catch { return {}; } }
async function putDB(env, db) { await env.KV.put("db", JSON.stringify(db)); }

const HELP =
`<b>Бот «Товар → Поставщик»</b>

🔎 Напиши название товара — отвечу, от какого он поставщика.

Управление (для владельца):
• Добавить: <code>Товар = Поставщик</code>
   можно сразу много строк, по одной на строке.
• Список всего: /list
• По поставщикам: /postavshiki
• Удалить товар: /del Товар
• Помощь: /help`;

function search(db, q) {
  const nq = norm(q);
  if (!nq) return [];
  const rows = Object.values(db);
  // точное совпадение, затем «начинается с», затем «содержит»
  const exact = rows.filter((r) => norm(r.name) === nq);
  if (exact.length) return exact;
  const starts = rows.filter((r) => norm(r.name).startsWith(nq));
  const contains = rows.filter((r) => norm(r.name).includes(nq) && !norm(r.name).startsWith(nq));
  // и обратный поиск: запрос содержит название товара (длинная фраза)
  const inq = rows.filter((r) => nq.includes(norm(r.name)) && norm(r.name) !== nq);
  const out = [...starts, ...contains, ...inq];
  const seen = new Set(); return out.filter((r) => !seen.has(r.name) && seen.add(r.name));
}

// Разобрать строки вида "Товар = Поставщик" (или : или —). Возвращает [{name,supplier}].
function parseAdds(text) {
  const out = [];
  for (const line of text.split("\n")) {
    const m = line.match(/^(.+?)\s*[=:—–]\s*(.+?)\s*$/); // = : — –
    if (m && m[1].trim() && m[2].trim()) out.push({ name: m[1].trim(), supplier: m[2].trim() });
  }
  return out;
}

async function handle(update, env) {
  const msg = update.message || update.edited_message;
  if (!msg || !msg.text) return;
  const chat = msg.chat.id, uid = msg.from.id, text = msg.text.trim();

  // владелец = первый, кто написал /start
  let owner = await env.KV.get("owner");
  if (!owner && /^\/start/.test(text)) { await env.KV.put("owner", String(uid)); owner = String(uid); }
  const isOwner = owner && String(uid) === owner;

  if (/^\/(start|help)/.test(text)) {
    return send(env, chat, HELP + (isOwner ? "\n\n✅ Ты владелец этого бота." : ""));
  }

  if (/^\/list/.test(text)) {
    const db = await getDB(env); const rows = Object.values(db);
    if (!rows.length) return send(env, chat, "Пока пусто. Добавь: <code>Товар = Поставщик</code>");
    rows.sort((a, b) => a.name.localeCompare(b.name, "ru"));
    return send(env, chat, "📦 <b>Все товары:</b>\n\n" + rows.map((r) => `• ${esc(r.name)} — <b>${esc(r.supplier)}</b>`).join("\n"));
  }

  if (/^\/postavshiki/.test(text)) {
    const db = await getDB(env); const by = {};
    for (const r of Object.values(db)) (by[r.supplier] = by[r.supplier] || []).push(r.name);
    const keys = Object.keys(by).sort((a, b) => a.localeCompare(b, "ru"));
    if (!keys.length) return send(env, chat, "Поставщиков пока нет.");
    return send(env, chat, "🏷 <b>По поставщикам:</b>\n\n" + keys.map((s) =>
      `<b>${esc(s)}</b> (${by[s].length}):\n` + by[s].sort((a, b) => a.localeCompare(b, "ru")).map((n) => `   • ${esc(n)}`).join("\n")).join("\n\n"));
  }

  if (/^\/del\b/i.test(text)) {
    if (!isOwner) return send(env, chat, "Удалять может только владелец.");
    const name = text.replace(/^\/del\b/i, "").trim();
    if (!name) return send(env, chat, "Напиши: <code>/del Название товара</code>");
    const db = await getDB(env); const key = norm(name);
    if (db[key]) { const s = db[key].supplier; delete db[key]; await putDB(env, db); return send(env, chat, `🗑 Удалил: ${esc(name)} (был у ${esc(s)})`); }
    return send(env, chat, `Не нашёл «${esc(name)}» в списке.`);
  }

  // добавление: есть строки с разделителем = : —
  const adds = parseAdds(text);
  if (adds.length) {
    if (!isOwner) return send(env, chat, "Добавлять может только владелец.");
    const db = await getDB(env); let added = 0, upd = 0;
    for (const a of adds) { const k = norm(a.name); if (db[k]) upd++; else added++; db[k] = { name: a.name, supplier: a.supplier }; }
    await putDB(env, db);
    return send(env, chat, `✅ Готово. Добавлено: ${added}${upd ? `, обновлено: ${upd}` : ""}.\nВсего товаров: ${Object.keys(db).length}.`);
  }

  // иначе — поиск
  const db = await getDB(env);
  const found = search(db, text);
  if (!found.length) {
    return send(env, chat, `🔎 «${esc(text)}» — не нашёл.\n\n${isOwner ? "Добавить: <code>" + esc(text) + " = Поставщик</code>" : "Проверь написание или спроси владельца."}`);
  }
  if (found.length === 1) return send(env, chat, `🔎 <b>${esc(found[0].name)}</b>\nПоставщик: <b>${esc(found[0].supplier)}</b>`);
  return send(env, chat, `🔎 Нашёл ${found.length}:\n\n` + found.slice(0, 20).map((r) => `• ${esc(r.name)} — <b>${esc(r.supplier)}</b>`).join("\n"));
}

function setupPage(msg, err, uname) {
  return `<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Настройка бота</title>
<style>body{font-family:-apple-system,Segoe UI,Roboto,sans-serif;background:#0f1420;color:#eaf0ff;margin:0;padding:24px;line-height:1.5}
.c{max-width:460px;margin:0 auto;background:#161d2e;border:1px solid #27324a;border-radius:16px;padding:22px}
h1{font-size:20px;margin:0 0 4px}.m{font-size:13px;color:#9fb0d6;margin:0 0 16px}
input{width:100%;box-sizing:border-box;border:1px solid #27324a;border-radius:11px;padding:12px;font-size:15px;background:#0f1420;color:#fff;margin:8px 0}
button{width:100%;background:#4f7cff;color:#fff;border:0;border-radius:12px;padding:13px;font-size:16px;font-weight:700;cursor:pointer}
.ok{background:#11351f;border:1px solid #1f6b3a;border-radius:11px;padding:12px;font-size:14px;margin-bottom:14px}
.err{background:#3a1414;border:1px solid #6b1f1f;border-radius:11px;padding:12px;font-size:14px;margin-bottom:14px}
ol{font-size:13px;color:#9fb0d6;padding-left:18px}a{color:#8fb0ff}code{background:#0f1420;padding:2px 6px;border-radius:5px}</style></head>
<body><div class="c"><h1>🏷 Бот «Товар → Поставщик»</h1><p class="m">Настройка Telegram-бота</p>
${msg ? `<div class="${err ? "err" : "ok"}">${msg}</div>` : ""}
${uname ? `` : `<ol>
<li>В Telegram открой <a href="https://t.me/BotFather">@BotFather</a> → <b>/newbot</b> → придумай имя и адрес.</li>
<li>Скопируй <b>токен</b> (вида <code>1234567890:AA...</code>).</li>
<li>Вставь его ниже и нажми «Сохранить».</li>
</ol>
<form method="POST"><input name="token" placeholder="Токен от BotFather" autocomplete="off" required><button>Сохранить</button></form>`}
</div></body></html>`;
}

export default {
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
        const wh = await tg(env, "setWebhook", { url: `${url.origin}/telegram`, allowed_updates: ["message"] });
        const me = await tg(env, "getMe", {});
        const uname = me?.result?.username;
        await tg(env, "setMyCommands", { commands: [
          { command: "list", description: "Все товары" },
          { command: "postavshiki", description: "По поставщикам" },
          { command: "del", description: "Удалить товар" },
          { command: "help", description: "Помощь" },
        ] });
        return new Response(setupPage(`✅ Токен сохранён${wh.ok ? ", бот подключён" : ""}.<br><br><b>Последний шаг:</b> открой бота <a href="https://t.me/${uname}">@${uname}</a> и нажми <b>Start</b> — ты станешь владельцем.`, false, uname), { headers: { "Content-Type": "text/html; charset=utf-8" } });
      }
      return new Response(setupPage(), { headers: { "Content-Type": "text/html; charset=utf-8" } });
    }
    if (path === "/") return new Response("Postavshiki bot", { status: 200 });
    return new Response("Not found", { status: 404 });
  },
};
