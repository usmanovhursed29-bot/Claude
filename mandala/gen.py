import json, html
E=html.escape
CENTER='Машина за 2&nbsp;млн&nbsp;₽<br>к 31.12.2028<br>+ 5 намазов<br>каждый день'
D=[
 ('Доход','200 000 ₽/мес',['Считать продажи и прибыль каждый день','Продажа в рекламе ≤ 400 ₽','Вещи без чужих брендов','30 отзывов: записка + просьба','2–3 новых поставщика','Наценка 1 500 ₽','Ответ клиенту за 5 минут','3 → 5 → 10 продаж в день']),
 ('Накопления','85 000 ₽/мес',['Отдельный счёт на машину','40% прибыли сразу на счёт','Расходы в Quantum','Без кредитов и рассрочек','Запас на 3 месяца','Таблица «накоплено / осталось»','Итог месяца','Машина только за свои']),
 ('Вера','',['5 намазов вовремя','Коран: 1 страница в день','Джума в мечети','1 новая сура в месяц','Таджвид: 1 урок в неделю','Утренние и вечерние азкары','Друзья, которые молятся','Садака с каждого дохода']),
 ('Тело','',['Зал пн, ср, пт','Белок каждый день','Сон 7–8 ч, лечь до 23:30','8 000 шагов','Меньше сладкого и фастфуда','Фото и замеры раз в месяц','Прогрессия весов','Форма к лету 2027']),
 ('Английский','для жизни в США',['ChatGPT: 5+ минут разговора','10 слов в день','Сериалы с англ. субтитрами','Описывать день вслух','Созвон с носителем раз в неделю','Фразы: работа, аренда, врач','Тест уровня раз в 3 месяца','B1 к 2027 · B2 к 2028']),
 ('Своя квартира','',['Аренда ≤ 30% дохода','Копить на залог','Рядом мечеть и зал','Список вещей для дома','Уборка 10 минут в день','Готовить самому','Договор аренды','Переезд при доходе 150 000+']),
 ('Дисциплина','и режим',['Подъём на Фаджр','Вечером — главное дело на завтра','Телефон ночью в другой комнате','Дневник: 3 строки','Концентрация «День N»','Не пропускать 2 раза подряд','Обзор недели в воскресенье','Соцсети ≤ 1 часа']),
 ('Права и машина','',['Автошкола весной 2027','Теория 20 минут в день','Экзамен летом 2027','Практика с опытным водителем','Выбрать модель до 2 млн','Деньги на страховку и ТО','Проверка: эксперт и VIN','Покупка до 31.12.2028']),
]
COL=['#e8f1ea','#eef0f8','#f6efe2','#fbe9e7','#e9f2f8','#f3ecf7','#f1f4e4','#e8f4f2']
ACC=['#2e7d4f','#3f51a5','#a0701a','#c0392b','#1f6fa8','#7b3fa0','#6b7d1f','#16857a']
POS=[0,1,2,3,5,6,7,8]  # positions in 3x3 around center 4
def cell(t,cls='',st=''):return f'<div class="c {cls}" style="{st}"><span>{t}</span></div>'
blocks=[]
for b in range(9):
  cells=[]
  if b==4:
    for p in range(9):
      if p==4: cells.append(cell(CENTER,'goal'))
      else:
        i=POS.index(p);n,s,_=D[i]
        cells.append(cell(f'<b>{E(n)}</b>'+(f'<small>{E(s)}</small>' if s else ''),'dir',f'background:{ACC[i]};color:#fff'))
  else:
    i=POS.index(b);n,s,acts=D[i]
    for p in range(9):
      if p==4: cells.append(cell(f'<b>{E(n)}</b>'+(f'<small>{E(s)}</small>' if s else ''),'dir',f'background:{ACC[i]};color:#fff'))
      else: cells.append(cell(E(acts[POS.index(p)]),'act',f'background:{COL[i]}'))
  blocks.append(f'<div class="b{" mid" if b==4 else ""}">{"".join(cells)}</div>')
page=f'''<!doctype html><html lang="ru"><head><meta charset="utf-8"><title>Мандала-чарт</title>
<link href="https://fonts.googleapis.com/css2?family=Manrope:wght@500;700;800&display=block" rel="stylesheet">
<style>
@page{{size:A4 landscape;margin:0}}
html,body{{margin:0;background:#fff;font-family:Manrope,sans-serif;color:#1d2420}}
.pg{{width:297mm;height:210mm;box-sizing:border-box;padding:7mm 10mm;display:flex;flex-direction:column;gap:4mm}}
h1{{margin:0;font-size:17pt;font-weight:800;display:flex;justify-content:space-between;align-items:baseline}}h1 small{{font-size:9pt;font-weight:500;color:#6a716c}}
.g{{flex:1;display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(3,1fr);gap:2.2mm;aspect-ratio:auto}}
.b{{display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(3,1fr);gap:.8mm;border:.6mm solid #1d2420;border-radius:2.5mm;padding:.8mm;background:#1d2420}}
.c{{display:flex;align-items:center;justify-content:center;text-align:center;border-radius:1.2mm;padding:1mm;font-size:7.4pt;line-height:1.18;font-weight:500;overflow:hidden}}
.c b{{display:block;font-size:9pt;font-weight:800}}.c small{{display:block;font-size:6.6pt;opacity:.9;margin-top:.5mm}}
.goal{{background:#1d2420;color:#ffd166;font-weight:800;font-size:8.3pt;box-shadow:inset 0 0 0 .5mm #ffd166}}
.foot{{display:flex;justify-content:space-between;font-size:8pt;color:#6a716c}}
</style></head><body><div class="pg"><h1>Мандала-чарт: моя главная цель <small>План с 14.12.2026 · отмечай выполненное ✓</small></h1>
<div class="g">{"".join(blocks)}</div>
<div class="foot"><span>Каждый день: 5 намазов · Коран · продажи · зал или шаги · английский · дневник</span><span>Никогда не пропускай два раза подряд</span></div></div></body></html>'''
open('mandala.html','w').write(page)
