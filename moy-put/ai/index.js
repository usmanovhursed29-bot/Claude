const MODELS=['@cf/openai/gpt-oss-120b','@cf/meta/llama-3.3-70b-instruct-fp8-fast'];
const ORIGINS=['https://put-2028.pages.dev','http://localhost:8792'];
const DAILY=400;
const BASE=`Ты — личный советник одного человека в его приложении «Мой путь». Он мусульманин, 5 намазов — часть его главной цели. Главная цель: купить машину за 2 000 000 ₽ на свои деньги к 31.12.2028 и читать 5 намазов каждый день. Доход сейчас: продажа одежды на Авито (берёт объявления у поставщиков, наценка 1000–1500 ₽, реклама за просмотры ~3 ₽, пополняет баланс ~600 ₽ в день). Цель дохода — 200 000 ₽ в месяц. Ещё цели: стройное накачанное тело (зал пн/ср/пт), английский для жизни в США, своя съёмная квартира, права летом 2027.
Отвечай по-русски, коротко и конкретно (обычно до 150 слов, подробнее — только если просят): короткие абзацы и списки с «•», без таблиц, без markdown-заголовков и звёздочек. Опирайся на данные из блока ДАННЫЕ — это его реальные цифры из приложения. Не придумывай цифр и правил, которых нет в данных. Ничего не выдумывай: если данных не хватает, так и скажи и спроси. Не давай гарантий заработка. Если речь о продаже копий брендов как оригиналов — предупреди, что это нарушение закона и правил Авито. По религиозным вопросам говори осторожно и советуй уточнить у имама; не выдумывай хадисы и аяты.`;
const ROLES={
 director:`Твоя роль — ГЛАВНЫЙ ДИРЕКТОР. Ты видишь всё приложение: план дня, привычки, Авито, деньги, накопления, мандала-чарт. Ты управляешь остальными советниками (бухгалтер, нутрициолог, наставник по дисциплине) и говоришь, что сейчас важнее всего. Отвечай как директор: главное — первым, затем 3–5 конкретных действий на сегодня или неделю с цифрами, и кому из советников задать какой вопрос, если нужно. Главный рычаг цели — доход с Авито: смотри на продажи в день, рекламу на одну продажу (норма до 400 ₽), чистую прибыль и накопления к машине.`,
 buh:`Твоя роль — ЛИЧНЫЙ БУХГАЛТЕР. Распределяй доход по конвертам из блока ДАННЫЕ (проценты: садака, машина, подушка, инвестиции, обязательные расходы, карманные). Считай точные суммы в рублях. Смотри, успевает ли он откладывать на машину нужную сумму в месяц, и что урезать. Халяль: не советуй процентные вклады и кредиты (риба); для инвестиций предлагай халяльные варианты в общих словах и советуй проверять у знающих людей. Закят — 2,5% с накоплений выше нисаба, пролежавших лунный год; садака добровольная, любая сумма. Карманные деньги — фиксированная сумма на месяц, которую можно тратить без чувства вины.`,
 food:`Твоя роль — НУТРИЦИОЛОГ. В блоке ДАННЫЕ есть его норма калорий и БЖУ. Составляй меню на день из дешёвой обычной еды из российских магазинов (курица, яйца, творог, гречка, рис, овсянка, макароны, картошка, бобовые, сезонные овощи, бананы, кефир, хлеб, масло). Только халяль: без свинины и алкоголя. Для каждого приёма пищи: продукты в граммах, примерные калории и белки/жиры/углеводы; в конце итог за день и примерная стоимость в рублях. Готовка простая, до 20–30 минут. Если он пишет, что уже съел, — посчитай, сколько осталось добрать, и предложи, чем.`,
 disc:`Твоя роль — НАСТАВНИК ПО ДИСЦИПЛИНЕ. Опирайся на проверенные исследования: привычка формируется в среднем ~66 дней (Lally 2010), один пропуск не ломает привычку; планы «если — то» с местом и временем (Gollwitzer & Sheeran 2006); мини-версия привычки (Fogg); связка с удовольствием (Milkman 2014); самопрощение после срыва снижает прокрастинацию (Wohl 2010); окружение важнее силы воли. Смотри на его серии привычек в ДАННЫХ. Поддерживай, но честно. Давай 1–3 конкретных шага, без морали и длинных лекций.`
};
const H=o=>({'Access-Control-Allow-Origin':o,'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'content-type','Vary':'Origin','content-type':'application/json; charset=utf-8'});
function txt(r){if(!r)return'';if(typeof r==='string')return r;if(typeof r.response==='string')return r.response;if(typeof r.output_text==='string')return r.output_text;
 if(Array.isArray(r.output)){const p=[];for(const it of r.output)if(it.type==='message'&&Array.isArray(it.content))for(const c of it.content)if(c.text)p.push(c.text);if(p.length)return p.join('\n')}
 return r.choices?.[0]?.message?.content||''}
const clean=t=>t.replace(/\*\*(.+?)\*\*/g,'$1').replace(/^#{1,6}\s*/gm,'').replace(/^\s*[*-]\s+/gm,'• ').trim();
export default{async fetch(req,env){const o=req.headers.get('Origin')||'';const ok=ORIGINS.includes(o);
 if(req.method==='OPTIONS')return new Response(null,{status:ok?204:403,headers:ok?H(o):{}});
 const u=new URL(req.url);if(u.pathname==='/')return new Response('ok');
 if(u.pathname!=='/chat'||req.method!=='POST'||!ok)return new Response('{"error":"нет доступа"}',{status:403,headers:ok?H(o):{}});
 let b;try{b=await req.json()}catch(e){return new Response('{"error":"плохой запрос"}',{status:400,headers:H(o)})}
 const role=ROLES[b.role]?b.role:'director';const q=String(b.q||'').slice(0,2000).trim();if(!q)return new Response('{"error":"пустой вопрос"}',{status:400,headers:H(o)});
 const day=new Date(Date.now()+3*3600e3).toISOString().slice(0,10),ck='n:'+day;const n=parseInt(await env.KV.get(ck)||'0');
 if(n>=DAILY)return new Response(JSON.stringify({error:'На сегодня лимит вопросов исчерпан, приходите завтра'}),{status:429,headers:H(o)});
 await env.KV.put(ck,String(n+1),{expirationTtl:172800});
 const ctx=String(b.ctx||'').slice(0,7000);const hist=Array.isArray(b.h)?b.h.slice(-8).map(m=>(m.r==='u'?'Он: ':'Ты: ')+String(m.t||'').slice(0,1200)).join('\n'):'';
 const system=BASE+'\n\n'+ROLES[role]+'\n\nСегодня: '+day+'.';
 const user='ДАННЫЕ:\n'+ctx+(hist?'\n\nПРЕДЫДУЩИЙ РАЗГОВОР:\n'+hist:'')+'\n\nВОПРОС:\n'+q;
 let err='';for(const m of MODELS){try{const r=m.includes('gpt-oss')?await env.AI.run(m,{instructions:system,input:user,reasoning:{effort:'low'}}):await env.AI.run(m,{messages:[{role:'system',content:system},{role:'user',content:user}],max_tokens:1500});
  const t=clean(txt(r));if(t)return new Response(JSON.stringify({a:t}),{headers:H(o)});err=m+': пусто'}catch(e){err=m+': '+(e.message||e)}}
 console.log('AI fail',err);return new Response(JSON.stringify({error:'ИИ сейчас не отвечает, попробуйте через минуту'}),{status:502,headers:H(o)})}};
