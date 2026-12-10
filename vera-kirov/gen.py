import json, html
E = lambda s: html.escape(str(s), quote=True)
P = json.load(open('prices.json'))
def fp(v):
    v = int(float(v))
    return 'Бесплатно' if v <= 1 else f"{v:,} ₽".replace(',', ' ')
def items(cat, drop=()):
    return [(t.replace(' /luxio', ' Luxio').replace('гель лак', 'гель-лак').replace(' kart', ' KART').replace(' golden trace', ' Golden Trace'), p) for t, p, d, ph in P[cat] if t not in drop]
cap = lambda s: s[0].upper() + s[1:]
EX = {t: p for t, p, d, ph in P['Дополнительно']}
TABS = [
 ('mani', 'Маникюр', [
   ('Пилочный маникюр + массаж рук', items('Маникюр пилочный + массаж рук')),
   ('Маникюр с укреплением + массаж рук', items('Маникюр с укреплением + массаж рук')),
   ('Наращивание + массаж рук', [('Наращивание, маникюр и покрытие', '3800'), ('Коррекция наращённых ногтей', '3500'), ('Снятие без последующего покрытия', '1000')]),
   ('Дополнительно', [('Японский / немецкий маникюр', EX['Японский / немецкий маникюр']), ('Покрытие гель-лаком / лаком', EX['Покрытие гель-лаком/лаком']), ('Покрытие плёнкой', EX['Покрытие пленки']), ('Снятие гель-лака без покрытия', EX['Снятие гель лак без последующего покрытия'])])]),
 ('pedi', 'Педикюр', [
   ('Полный педикюр без покрытия (стопа и пальчики)', [('Аппаратный', '3500'), ('Препаратный Golden Trace', '4000'), ('Препаратный KART', '4300')]),
   ('Ещё для ног', [('Экспресс-педикюр без покрытия (пальчики)', '2800'), ('SPA-уход для ног La Ric', EX['Spa-уход для ног la ric']), ('Экспресс-уход за кожей стоп Christina Fitzgerald', EX['Экспресс-уход за кожей стоп christina fitzgerald']), ('Массаж ног, 30 минут', EX['Массаж ног 30 мин']), ('Зачистка онихолизиса', EX['Зачистка онихолизиса']), ('Коррекция вросшего ногтя', EX['Коррекция вросшего ногтя'])])]),
 ('hair', 'Волосы', [
   ('Стрижки и укладки', [('Женская стрижка', '3000'), ('Стрижка чёлки', '1300'), ('Укладка волос', '2500'), ('Причёска', '3000')]),
   ('Окрашивание', [('Окрашивание сложное', '11000'), ('Окрашивание в один тон', '7000'), ('Тонирование', '6000'), ('Консультация стилиста, 15 минут', '1'), ('Консультация парикмахера + тест-прядь, 40 минут', '1')]),
   ('Уходы для волос', [('Nashi Argan', '4000'), ('Nourishing', '4000'), ('Butter Gloss', '4000'), ('Oil Butter', '4000'), ('Replumping', '4000'), ('Интенсивное увлажнение EVO', EX['Интенсивное увлажнение от evo']), ('Интенсивное восстановление EVO', EX['Интенсивное восстановление от evo']), ('Пилинг кожи головы', EX['Пилинг кожи головы'])])]),
 ('face', 'Брови, ресницы, макияж', [
   ('Брови', [(cap(t.replace('organic brow', 'Organic Brow')), p) for t, p in items('Макияж/брови/ресницы') if 'бров' in t.lower() and 'ресниц' not in t.lower()]),
   ('Ресницы', [(t, p) for t, p in items('Макияж/брови/ресницы') if 'ресниц' in t.lower()]),
   ('Макияж', [(t, p) for t, p in items('Макияж/брови/ресницы') if t.startswith('Макияж')])]),
 ('men', 'Мужчинам', [('Для мужчин', [(t.replace('Массаж рук+ мужской', 'Мужской маникюр + массаж рук').replace('Массаж ног+мужской педикюр', 'Мужской педикюр + массаж ног').replace('Мужской педикюр KART', 'Мужской педикюр KART'), p) for t, p in items('Для мужчин')])]),
]
ALL = []
def tabhtml(k, name, groups, first):
    out = []
    for g, rows in groups:
        r = ''.join(f'<button class="row" data-s="{E(g+": "+t if g in ("Пилочный маникюр + массаж рук","Маникюр с укреплением + массаж рук","Полный педикюр без покрытия (стопа и пальчики)") else t)}" data-p="{E(fp(p))}"><span>{E(t)}</span><i></i><b>{E(fp(p))}</b></button>' for t, p in rows)
        for t, p in rows: ALL.append(g+': '+t if g in ("Пилочный маникюр + массаж рук","Маникюр с укреплением + массаж рук","Полный педикюр без покрытия (стопа и пальчики)") else t)
        out.append(f'<div class="grp"><h3>{E(g)}</h3>{r}</div>')
    return f'<div class="tp" id="tp-{k}" role="tabpanel" aria-labelledby="tb-{k}"{"" if first else " hidden"}>{"".join(out)}</div>'
tabs = ''.join(f'<button class="tb" role="tab" id="tb-{k}" aria-controls="tp-{k}" aria-selected="{"true" if i==0 else "false"}">{E(n)}</button>' for i, (k, n, g) in enumerate(TABS))
panels = ''.join(tabhtml(k, n, g, i == 0) for i, (k, n, g) in enumerate(TABS))

TEL = '79123336397'; PHONE = '+7 (912) 333-63-97'; YC = 'https://n1131205.yclients.ru/'; VK = 'https://vk.ru/verabeautykirov'
LAT, LON = 58.610773, 49.665935
ROUTE = f'https://yandex.ru/maps/?rtext=~{LAT}%2C{LON}&rtt=auto'
ORG = 'https://yandex.ru/maps/org/vera/162667860091/'
REV = [
 ('Анастасия М.', '22 августа 2026', 'Люблю салон Vera за уединение и спокойствие. Хожу на маникюр с открытия, носка покрытия просто превосходна! Брови, педикюр, сборы на праздники — всё можно сделать в одном салоне.'),
 ('Евгений Коснырев', '25 февраля 2026', 'Очень крутая фишка с барной картой! Понравившийся напиток можно забрать с собой. Важный плюс для меня как для автомобилиста — наличие парковки. Мастер понял мои пожелания буквально по двум словам.'),
 ('Дарья К.', '3 сентября 2026', 'Делала педикюр, осталась безумно довольна. В салоне очень стильный дизайн. Кресла для педикюра очень удобные, ничего не затекает. Палитра цветов большая, это тоже очень порадовало.'),
 ('Анна Назимова', '14 июля 2026', 'Благодарю мастера Екатерину за великолепное окрашивание, за рекомендации по уходу за волосами, за стрижку. Екатерина знает, что нужно вашим волосам, а вы можете довериться и расслабиться.'),
 ('Оксана Ч.', '25 августа 2026', 'Мастер маникюра Оля учла все пожелания, сделала быстро и качественно, а главное — учла особенности тонкой ногтевой пластины. Атмосфера салона уютная, тут отдыхаешь.'),
 ('Мария Михеева', '26 сентября 2025', 'Место удачное — новый красивый дом в глубине двора. Угощают чаем, кофе, шампанским. В течение процедур можно смотреть кино, есть планшеты и большие экраны, выдают наушники.'),
]
revs = ''.join(f'<figure class="rv"><div class="stars" aria-label="5 из 5">★★★★★</div><blockquote>«{E(t)}»</blockquote><figcaption><b>{E(a)}</b><span>{E(d)} · Яндекс Карты</span></figcaption></figure>' for a, d, t in REV)

page = f'''<!doctype html>
<html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="robots" content="noindex,nofollow">
<title>Салон красоты Vera — маникюр, педикюр, волосы · Киров, Владимирская, 35А</title>
<meta name="description" content="Салон красоты Vera в Кирове: маникюр и педикюр в 4 руки, окрашивание и уходы для волос, брови, макияж. Барная карта и кино во время процедуры. Владимирская, 35А, ежедневно 9:00–21:00.">
<meta property="og:title" content="Салон красоты Vera · Киров"><meta property="og:description" content="Маникюр, педикюр, волосы, брови и макияж. Рейтинг 5,0 на Яндекс Картах. Владимирская, 35А."><meta property="og:image" content="/img/og.jpg"><meta property="og:type" content="website"><meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#2b4031">
<link rel="icon" href="/img/icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cormorant:ital,wght@0,500;0,600;1,500&family=Manrope:wght@400;500;700;800&display=swap" rel="stylesheet">
<style>
:root{{--bg:#f3ede6;--cr:#ede3d9;--cr2:#e2d5c7;--ink:#1f2a22;--gr:#2b4031;--gr2:#3a5642;--gold:#b08a5a;--mute:#6b6d63;--line:#d9cdbf;--r:18px}}
[hidden]{{display:none!important}}*{{box-sizing:border-box;min-width:0}}html{{overflow-x:clip;-webkit-text-size-adjust:100%;scroll-behavior:smooth;scroll-padding-top:74px}}
body{{margin:0;background:var(--bg);color:var(--ink);font:17px/1.55 Manrope,system-ui,sans-serif;overflow-x:clip}}
img{{display:block;max-width:100%}}a{{color:inherit}}
.w{{max-width:1180px;margin:0 auto;padding-inline:max(5vw,16px)}}
.btn{{appearance:none;border:0;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:8px;background:var(--gr);color:#f3ede6;font:800 15px Manrope,sans-serif;letter-spacing:.02em;padding:14px 26px;border-radius:999px;min-height:52px;text-decoration:none;white-space:nowrap;transition:transform .15s cubic-bezier(.2,.8,.2,1),background .2s}}
.btn:hover{{background:var(--gr2)}}.btn:active{{transform:scale(.97)}}
.btn.lt{{background:#f3ede6;color:var(--gr)}}.btn.lt:hover{{background:#fff}}
.btn.gh{{background:transparent;color:inherit;box-shadow:inset 0 0 0 1.5px currentColor}}.btn.gh:hover{{background:rgba(127,127,127,.12)}}
.btn:focus-visible,.row:focus-visible,a:focus-visible,.chip:focus-visible,.tb:focus-visible{{outline:3px solid var(--gold);outline-offset:3px}}
header{{position:sticky;top:0;z-index:10;background:color-mix(in srgb,var(--bg) 90%,transparent);backdrop-filter:blur(10px);border-bottom:1px solid var(--line)}}
header .w{{display:flex;align-items:center;justify-content:space-between;gap:16px;height:68px}}
.logo{{display:flex;align-items:baseline;gap:10px;text-decoration:none;color:var(--gr)}}.logo b{{font:600 34px/1 Cormorant,serif;letter-spacing:-.01em}}.logo small{{font:700 10px Manrope;letter-spacing:.28em;text-transform:uppercase;color:var(--mute)}}
nav{{display:flex;gap:26px;font-weight:700;font-size:14px}}nav a{{text-decoration:none;color:var(--mute)}}nav a:hover{{color:var(--gr)}}
.hero{{padding-block:clamp(28px,5vw,64px) clamp(48px,7vw,96px)}}
.hero .w{{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.05fr);gap:clamp(28px,5vw,64px);align-items:center}}
.st{{display:inline-flex;gap:9px;align-items:center;background:#fff;border:1px solid var(--line);font-weight:700;font-size:14px;padding:8px 14px;border-radius:999px;margin-bottom:22px}}
.st b{{width:9px;height:9px;border-radius:50%;background:#3a9d5d;box-shadow:0 0 0 4px rgba(58,157,93,.18)}}
h1{{font:500 clamp(48px,6.6vw,92px)/.93 Cormorant,Georgia,serif;margin:0 0 22px;letter-spacing:-.02em;color:var(--gr)}}h1 i{{color:var(--gold)}}
.sub{{font-size:clamp(17px,1.6vw,19px);color:var(--mute);max-width:40ch;margin:0 0 30px}}
.cta{{display:flex;gap:12px;flex-wrap:wrap}}
.facts{{display:flex;flex-wrap:wrap;gap:12px 30px;margin-top:32px;color:var(--mute);font-size:14px}}.facts b{{display:block;color:var(--ink);font-size:19px}}
.hpic{{position:relative}}.hpic img{{width:100%;aspect-ratio:1/1.05;object-fit:cover;border-radius:28px 28px 180px 28px}}
.tag{{position:absolute;left:-14px;bottom:30px;background:#fff;border-radius:16px;padding:12px 16px;font-size:13px;font-weight:700;box-shadow:0 18px 40px -18px rgba(31,42,34,.5);display:flex;gap:12px;align-items:center}}.tag b{{font:600 34px/1 Cormorant,serif;color:var(--gr)}}.tag span{{color:var(--mute);line-height:1.3}}.tag em{{display:block;font-style:normal;color:var(--gold);letter-spacing:2px}}
section{{padding-block:clamp(56px,8vw,104px)}}
h2{{font:500 clamp(40px,5.2vw,66px)/1 Cormorant,Georgia,serif;margin:0 0 12px;color:var(--gr);letter-spacing:-.01em}}
.lead{{color:var(--mute);max-width:50ch;margin:0 0 clamp(26px,4vw,40px)}}
.dir{{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px}}
.dc{{position:relative;border-radius:var(--r);overflow:hidden;aspect-ratio:3/4;color:#fff;text-decoration:none;display:block}}.dc img{{width:100%;height:100%;object-fit:cover;transition:transform .6s cubic-bezier(.2,.8,.2,1)}}.dc:hover img{{transform:scale(1.04)}}
.dc span{{position:absolute;inset:auto 0 0 0;padding:60px 18px 18px;background:linear-gradient(transparent,rgba(20,28,22,.78))}}.dc b{{display:block;font:500 30px/1 Cormorant,serif}}.dc small{{font-size:14px;opacity:.85}}
#prices{{background:var(--cr)}}
.tbs{{display:flex;gap:8px;overflow-x:auto;scrollbar-width:none;margin:0 calc(-1*max(5vw,16px)) 22px;padding:2px max(5vw,16px)}}.tbs::-webkit-scrollbar{{display:none}}
.tb{{appearance:none;border:1.5px solid var(--line);background:#f8f4ef;color:var(--ink);font:700 15px Manrope;padding:10px 18px;border-radius:999px;cursor:pointer;white-space:nowrap;min-height:46px}}.tb[aria-selected=true]{{background:var(--gr);border-color:var(--gr);color:#f3ede6}}
.tp{{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;align-items:start}}
.grp{{background:#f8f4ef;border-radius:var(--r);padding:clamp(18px,2.4vw,28px)}}.grp h3{{font:600 26px/1.1 Cormorant,serif;margin:0 0 8px;color:var(--gr)}}
.row{{all:unset;box-sizing:border-box;cursor:pointer;display:flex;align-items:baseline;gap:10px;width:100%;padding:12px 0;border-top:1px solid var(--line);font-size:16px}}.row:first-of-type{{border-top:0}}
.row span{{flex:0 1 auto}}.row i{{flex:1;border-bottom:1px dotted #bfb2a2;transform:translateY(-4px);min-width:16px}}.row b{{white-space:nowrap;font-weight:800}}
.row:hover span{{color:var(--gr2);text-decoration:underline;text-underline-offset:3px}}
.note{{font-size:14px;color:var(--mute);margin-top:18px}}
.bar{{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:clamp(24px,5vw,64px);align-items:center}}
.bar .pics{{display:grid;grid-template-columns:1fr 1fr;gap:12px}}.bar .pics img{{width:100%;aspect-ratio:3/4;object-fit:cover;border-radius:var(--r)}}.bar .pics img:last-child{{margin-top:48px}}
.perks{{display:grid;grid-template-columns:1fr 1fr;gap:12px}}.pk{{background:#fff;border:1px solid var(--line);border-radius:var(--r);padding:18px 20px}}.pk b{{display:block;font:600 23px/1.1 Cormorant,serif;color:var(--gr);margin-bottom:6px}}.pk span{{color:var(--mute);font-size:15px}}
.dark{{background:var(--gr);color:#f3ede6}}.dark h2{{color:#f3ede6}}.dark .lead{{color:#c7cfc4}}
.gal{{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}}.gal img{{width:100%;aspect-ratio:3/4;object-fit:cover;border-radius:var(--r)}}
.gal img:nth-child(1){{grid-column:span 2;grid-row:span 2;aspect-ratio:auto;height:100%}}
.rvh{{display:flex;justify-content:space-between;align-items:end;gap:20px;flex-wrap:wrap;margin-bottom:clamp(26px,4vw,40px)}}.rvh .lead{{margin:0}}
.score{{display:flex;align-items:center;gap:14px}}.score b{{font:500 64px/1 Cormorant,serif;color:var(--gr)}}.score span{{color:var(--mute);font-size:14px;line-height:1.35}}.score em{{display:block;font-style:normal;color:var(--gold);letter-spacing:2px;font-size:16px}}
.rvs{{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}}
.rv{{margin:0;background:#fff;border:1px solid var(--line);border-radius:var(--r);padding:22px;display:flex;flex-direction:column;gap:12px}}
.stars{{color:var(--gold);letter-spacing:2px}}.rv blockquote{{margin:0;font-size:15.5px;flex:1}}.rv figcaption b{{display:block}}.rv figcaption span{{font-size:13px;color:var(--mute)}}
.ct{{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.3fr);gap:14px}}
.cbox{{background:var(--gr);color:#f3ede6;border-radius:var(--r);padding:clamp(24px,3vw,36px);display:grid;gap:22px;align-content:start}}
.cbox small{{display:block;color:#b9c4b6;font-weight:700;font-size:12px;letter-spacing:.1em;text-transform:uppercase;margin-bottom:4px}}.cbox .v{{font-size:19px;font-weight:800}}.cbox a{{color:#f3ede6}}
.soc{{display:flex;gap:10px;flex-wrap:wrap}}.soc a{{font-weight:700;font-size:15px;padding:8px 14px;border-radius:999px;box-shadow:inset 0 0 0 1.5px rgba(243,237,230,.35);text-decoration:none}}.soc a:hover{{background:rgba(243,237,230,.1)}}
.map{{border-radius:var(--r);overflow:hidden;min-height:400px;background:var(--cr2)}}.map iframe{{width:100%;height:100%;min-height:400px;border:0;display:block}}
footer{{background:var(--ink);color:#a9b0a4;font-size:14px;padding-block:34px 110px}}footer .w{{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap}}
.mbar{{display:none}}
.dlg{{position:fixed;inset:0;z-index:30;background:rgba(18,24,20,.55);display:grid;place-items:end center;padding:10px}}
.sheet{{background:var(--bg);width:min(540px,100%);border-radius:24px;padding:24px;max-height:92svh;overflow:auto;animation:up .25s cubic-bezier(.2,.8,.2,1)}}
@keyframes up{{from{{transform:translateY(30px);opacity:0}}}}@media(min-width:760px){{.dlg{{place-items:center}}}}
.sheet h3{{font:500 38px/1 Cormorant,serif;margin:0 0 4px;color:var(--gr)}}.sel{{color:var(--mute);margin:0;font-size:15px}}
.sheet label{{display:block;font-size:13px;font-weight:800;color:var(--mute);margin:16px 0 8px}}
.sheet select,.sheet input{{width:100%;font:16px Manrope;padding:13px 14px;border-radius:14px;border:1.5px solid var(--line);background:#fff;color:var(--ink)}}
.chips{{display:flex;flex-wrap:wrap;gap:8px}}.chip{{appearance:none;border:1.5px solid var(--line);background:#fff;color:var(--ink);font:700 15px Manrope;padding:9px 13px;border-radius:12px;cursor:pointer;min-height:44px}}.chip.on{{background:var(--gr);border-color:var(--gr);color:#fff}}
.x{{float:right;appearance:none;border:0;background:var(--cr2);width:40px;height:40px;border-radius:50%;font-size:22px;cursor:pointer;color:var(--ink)}}.err{{color:#a33;font-size:14px;margin:10px 0 0}}
@media(max-width:980px){{.dir,.gal{{grid-template-columns:repeat(2,minmax(0,1fr))}}.rvs{{grid-template-columns:repeat(2,minmax(0,1fr))}}.tp{{grid-template-columns:minmax(0,1fr)}}}}
@media(max-width:820px){{
 nav,header .btn{{display:none}}
 .hero .w,.bar,.ct{{grid-template-columns:minmax(0,1fr)}}.tag{{left:10px}}.hpic img{{border-radius:24px 24px 120px 24px}}
 .rvs{{grid-template-columns:minmax(0,1fr)}}.perks{{grid-template-columns:minmax(0,1fr)}}
 .mbar{{display:grid;grid-template-columns:1fr auto auto;gap:8px;position:fixed;left:0;right:0;bottom:0;z-index:14;padding:10px 12px calc(10px + env(safe-area-inset-bottom));background:color-mix(in srgb,var(--bg) 94%,transparent);backdrop-filter:blur(10px);border-top:1px solid var(--line)}}
 .mbar .btn{{padding:0 18px}}.mbar .gh{{color:var(--gr)}}
}}
@media(max-width:420px){{h1{{font-size:46px}}.dc b{{font-size:25px}}.dc span{{padding:40px 12px 12px}}.row{{font-size:15px}}}}
@media(prefers-reduced-motion:reduce){{*{{animation:none!important;transition:none!important;scroll-behavior:auto!important}}}}
</style></head><body>
<header><div class="w"><a class="logo" href="#top" aria-label="Салон красоты Vera — наверх"><b>vera</b><small>салон красоты</small></a>
<nav aria-label="Разделы"><a href="#prices">Услуги и цены</a><a href="#salon">Салон</a><a href="#reviews">Отзывы</a><a href="#contacts">Контакты</a></nav>
<button class="btn js-book">Записаться</button></div></header>
<main id="top">
<div class="hero"><div class="w"><div>
<div class="st"><b id="dot"></b><span id="stt">Ежедневно 9:00–21:00</span></div>
<h1>Красота в&nbsp;тишине <i>и&nbsp;заботе</i></h1>
<p class="sub">Салон полного цикла в центре Кирова: маникюр и педикюр, окрашивание и уходы для волос, брови и макияж. Пока мастер работает, можно выбрать напиток из барной карты и включить кино.</p>
<div class="cta"><button class="btn js-book">Записаться</button><a class="btn gh" href="#prices" style="color:var(--gr)">Услуги и цены</a></div>
<div class="facts"><span><b>5,0 ★</b>282 оценки на Картах</span><span><b>9:00–21:00</b>без выходных</span><span><b>в 4 руки</b>маникюр и педикюр</span></div>
</div>
<div class="hpic"><img src="/img/hero.webp" alt="Ресепшн салона Vera: тёмный камень, латунь и подвесной светильник" width="1179" height="1179" fetchpriority="high">
<div class="tag"><b>5,0</b><span><em>★★★★★</em>215 отзывов<br>на Яндекс Картах</span></div></div>
</div></div>

<section style="padding-top:0"><div class="w"><h2>Что мы делаем</h2><p class="lead">Всё в одном месте — от маникюра до сборов на праздник.</p>
<div class="dir">
<a class="dc" href="#prices" data-tab="mani"><img src="/img/nude.webp" alt="Нюдовый маникюр на миндальных ногтях" loading="lazy"><span><b>Маникюр</b><small>от 1 700 ₽ · с массажем рук</small></span></a>
<a class="dc" href="#prices" data-tab="pedi"><img src="/img/mani.webp" alt="Мастер за работой в салоне Vera" loading="lazy"><span><b>Педикюр</b><small>от 2 800 ₽ · удобные кресла</small></span></a>
<a class="dc" href="#prices" data-tab="hair"><img src="/img/hair.webp" alt="Длинные волосы с мягкими локонами после укладки" loading="lazy"><span><b>Волосы</b><small>стрижки, окрашивание, уходы</small></span></a>
<a class="dc" href="#prices" data-tab="face"><img src="/img/curls.webp" alt="Объёмные светлые кудри после укладки" loading="lazy"><span><b>Брови и макияж</b><small>от 1 000 ₽</small></span></a>
</div></div></section>

<section id="prices"><div class="w"><h2>Услуги и цены</h2><p class="lead">Нажмите на услугу, чтобы записаться. Консультация стилиста и тест-прядь — бесплатно.</p>
<div class="tbs" role="tablist" aria-label="Категории услуг">{tabs}</div>
{panels}
<p class="note">Цены из прайса салона на Яндекс Картах. Стоимость окрашивания и уходов зависит от длины и густоты волос — администратор уточнит при записи. Уходы для волос со скидкой 50%, если добавить их к стрижке, окрашиванию или укладке.</p></div></section>

<section id="salon"><div class="w bar"><div>
<h2>Здесь хочется задержаться</h2><p class="lead">Новый дом в глубине двора, тёплый свет и живая зелень. Так о салоне пишут гости.</p>
<div class="perks">
<div class="pk"><b>Барная карта</b><span>Чай, кофе, какао и шампанское. Понравившийся кофе можно забрать с собой.</span></div>
<div class="pk"><b>Кино на процедуре</b><span>Планшеты, большие экраны и наушники для каждого гостя.</span></div>
<div class="pk"><b>В 4 руки</b><span>Маникюр и педикюр одновременно — экономит время.</span></div>
<div class="pk"><b>Кнопка вызова</b><span>Позвать администратора, не вставая с кресла.</span></div>
<div class="pk"><b>Парковка</b><span>Не нужно искать место в центре города.</span></div>
<div class="pk"><b>В день рождения</b><span>Макияж или укладка в подарок при записи на любую услугу.</span></div>
</div></div>
<div class="pics"><img src="/img/green.webp" alt="Стена из живых растений и подвесные лампы в салоне" loading="lazy"><img src="/img/recep.webp" alt="Стойка администратора с полками косметики" loading="lazy"></div>
</div></section>

<section class="dark"><div class="w"><h2>Работы и интерьер</h2><p class="lead">Фотографии салона с Яндекс Карт.</p>
<div class="gal"><img src="/img/hall.webp" alt="Зал салона Vera: рабочие места мастеров" loading="lazy"><img src="/img/red.webp" alt="Красный маникюр" loading="lazy"><img src="/img/french.webp" alt="Френч на коротких ногтях" loading="lazy"><img src="/img/color.webp" alt="Окрашивание волос в салоне" loading="lazy"><img src="/img/nude2.webp" alt="Длинные нюдовые ногти" loading="lazy"></div></div></section>

<section id="reviews"><div class="w"><div class="rvh"><div><h2>Отзывы</h2><p class="lead">Что пишут гости на Яндекс Картах.</p></div>
<div class="score"><b>5,0</b><span><em>★★★★★</em>282 оценки<br>215 отзывов</span></div></div>
<div class="rvs">{revs}</div>
<p class="note"><a href="{ORG}reviews/" target="_blank" rel="noopener">Все отзывы на Яндекс Картах →</a></p></div></section>

<section id="contacts" style="padding-top:0"><div class="w"><h2>Как нас найти</h2><p class="lead">Киров, Владимирская улица, 35А — в глубине двора.</p>
<div class="ct"><div class="cbox">
<div><small>Адрес</small><div class="v">Владимирская ул., 35А</div><a href="{ROUTE}" target="_blank" rel="noopener">Построить маршрут</a></div>
<div><small>Время работы</small><div class="v">Ежедневно 9:00–21:00</div></div>
<div><small>Телефон</small><div class="v"><a href="tel:+{TEL}">{PHONE}</a></div></div>
<div class="soc"><a href="https://wa.me/{TEL}" target="_blank" rel="noopener">WhatsApp</a><a href="https://t.me/+{TEL}" target="_blank" rel="noopener">Telegram</a><a href="{VK}" target="_blank" rel="noopener">ВКонтакте</a></div>
<div class="cta"><button class="btn lt js-book">Записаться</button><a class="btn gh" href="{YC}" target="_blank" rel="noopener">Онлайн-запись</a></div></div>
<div class="map"><iframe title="Салон Vera на карте" loading="lazy" src="https://yandex.ru/map-widget/v1/?ll={LON}%2C{LAT}&amp;z=16&amp;pt={LON}%2C{LAT}%2Cpm2dgm"></iframe></div></div></div></section>
</main>
<footer><div class="w"><span>© Салон красоты Vera · Киров, Владимирская ул., 35А</span><span>Концепция сайта для салона</span></div></footer>
<div class="mbar"><button class="btn js-book">Записаться</button><a class="btn gh" href="tel:+{TEL}" aria-label="Позвонить">☎</a><a class="btn gh" href="https://wa.me/{TEL}" target="_blank" rel="noopener" aria-label="WhatsApp">✉</a></div>
<div class="dlg" id="dlg" hidden><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="dt"><button class="x" id="dx" aria-label="Закрыть">×</button><div id="db"></div></div></div>
<script>
(()=>{{"use strict";
const TEL='{TEL}',YC='{YC}',OPEN=9,CLOSE=21,SV={json.dumps(ALL, ensure_ascii=False)};
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const es=s=>String(s??'').replace(/[&<>"']/g,c=>({{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}}[c]));
const kirov=()=>{{const d=new Date();return new Date(d.getTime()+(d.getTimezoneOffset()+180)*60000)}};
const now=kirov(),h=now.getHours(),isOpen=h>=OPEN&&h<CLOSE;
if(isOpen)$('#stt').textContent='Открыто до 21:00 · ежедневно';else{{$('#dot').style.background='#d49a3a';$('#dot').style.boxShadow='0 0 0 4px rgba(212,154,58,.2)';$('#stt').textContent='Сейчас закрыто · откроемся в 9:00, запись открыта'}}
function tab(k){{$$('.tb').forEach(b=>b.setAttribute('aria-selected',b.id==='tb-'+k));$$('.tp').forEach(p=>p.hidden=p.id!=='tp-'+k)}}
$$('.tb').forEach(b=>b.addEventListener('click',()=>tab(b.id.slice(3))));
$$('.dc').forEach(a=>a.addEventListener('click',()=>tab(a.dataset.tab)));
const dlg=$('#dlg'),db=$('#db');let st={{}};
const days=()=>{{const r=[],W=['вс','пн','вт','ср','чт','пт','сб'];for(let i=0;i<7;i++){{const d=new Date(now.getFullYear(),now.getMonth(),now.getDate()+i);r.push({{k:i,t:i==0?'Сегодня':i==1?'Завтра':W[d.getDay()]+', '+d.getDate()}})}}return r}};
const times=()=>{{const r=[];for(let x=OPEN;x<CLOSE-1;x++){{if(st.d===0&&x<=h)continue;r.push(x+':00')}}return r}};
function openBook(s,p){{st={{s:s||'',p:p||'',d:isOpen&&h<CLOSE-2?0:1,t:''}};render();dlg.hidden=false;document.body.style.overflow='hidden';setTimeout(()=>$('#dx').focus(),30)}}
function closeBook(){{dlg.hidden=true;document.body.style.overflow=''}}
function render(){{const o=['<option value="">Выберите услугу</option>'].concat(SV.map(x=>`<option${{x===st.s?' selected':''}}>${{es(x)}}</option>`));
 db.innerHTML=`<h3 id="dt">Запись</h3><p class="sel">${{st.p?'Стоимость: '+es(st.p):'Подтвердим время в ответном сообщении'}}</p>
 <label for="fs">Услуга</label><select id="fs">${{o.join('')}}</select>
 <label>День</label><div class="chips">${{days().map(d=>`<button class="chip${{d.k===st.d?' on':''}}" data-d="${{d.k}}">${{d.t}}</button>`).join('')}}</div>
 <label>Время</label><div class="chips">${{times().map(t=>`<button class="chip${{t===st.t?' on':''}}" data-t="${{t}}">${{t}}</button>`).join('')||'<span class="sel">На сегодня запись закрыта — выберите другой день</span>'}}</div>
 <label for="fn">Ваше имя</label><input id="fn" autocomplete="given-name" value="${{es(st.n||'')}}">
 <p class="err" id="err" hidden>Выберите время.</p>
 <button class="btn" id="go" style="width:100%;margin-top:18px">Отправить в WhatsApp</button>
 <p class="sel" style="margin-top:10px;font-size:13px">Откроется WhatsApp с готовым сообщением. Или <a href="${{YC}}" target="_blank" rel="noopener">выберите мастера и окно в онлайн-записи</a>.</p>`}}
db.addEventListener('click',e=>{{const b=e.target.closest('button');if(!b)return;st.s=$('#fs')?.value??st.s;st.n=$('#fn')?.value;
 if(b.dataset.d){{st.d=+b.dataset.d;st.t='';render()}}else if(b.dataset.t){{st.t=b.dataset.t;render()}}
 else if(b.id==='go'){{if(!st.t){{$('#err').hidden=false;return}}
  const msg=`Здравствуйте! Хочу записаться${{st.s?': '+st.s:''}}.\\n${{days()[st.d].t}}, ${{st.t}}${{st.n?'\\nМеня зовут '+st.n:''}}\\n(с сайта)`;
  window.open('https://wa.me/'+TEL+'?text='+encodeURIComponent(msg),'_blank');closeBook()}}}});
$('#dx').addEventListener('click',closeBook);dlg.addEventListener('click',e=>{{if(e.target===dlg)closeBook()}});
addEventListener('keydown',e=>{{if(e.key==='Escape'&&!dlg.hidden)closeBook()}});
$$('.js-book').forEach(b=>b.addEventListener('click',()=>openBook()));
$$('.row').forEach(b=>b.addEventListener('click',()=>openBook(b.dataset.s,b.dataset.p)));
}})();
</script></body></html>'''
open('site/index.html', 'w').write(page)
print(len(ALL))
