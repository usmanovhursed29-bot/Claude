# -*- coding: utf-8 -*-
# Параметрический корпус мультитула на ESP32 для Autodesk Fusion 360.
# Запуск: Fusion -> Utilities -> ADD-INS -> Scripts and Add-Ins -> Scripts ->
#         "+" -> выбери эту папку -> Run. ВАЖНО: открой пустой Design перед запуском.
# Все размеры в МИЛЛИМЕТРАХ. API Fusion работает в сантиметрах, поэтому внутри умножаем на 0.1.

import adsk.core, adsk.fusion, traceback

MM = 0.1  # мм -> см (внутренние единицы Fusion)

# =================== РАЗМЕРЫ (правь под свою пайку, всё в мм) ===================
BOARD_W   = 60.0   # ширина макетной платы (ось X)
BOARD_L   = 80.0   # длина макетной платы (ось Y)
CLEAR     = 0.5    # зазор на усадку пластика вокруг платы (по ширине и длине)
WALL      = 1.8    # толщина стенок корпуса
FILLET_R  = 2.5    # радиус скругления внешних вертикальных рёбер

INNER_H_TOTAL = 22.0   # общая внутренняя высота полости (бутерброд плат+батарея)
H_BOT_IN  = 15.0   # внутренняя высота НИЖНЕЙ крышки
H_TOP_IN  = INNER_H_TOTAL - H_BOT_IN  # внутренняя высота ВЕРХНЕЙ крышки (=7.0)
FLOOR     = 1.8    # толщина дна нижней крышки
CEIL      = 1.8    # толщина верха верхней крышки

LIP_H     = 1.5    # высота центрирующего бортика
LIP_W     = 1.2    # толщина бортика
LIP_GAP   = 0.2    # зазор бортик<->паз

NFC_W     = 40.0   # NFC PN532: ширина
NFC_L     = 43.0   # NFC PN532: длина
NFC_WALL  = 1.6    # местная толщина дна под NFC (не толще 1.6 мм для сигнала)

# --- Экран и кнопки (ВЕРХНЯЯ крышка, вид сверху) ---
TFT_W     = 35.0   # окно под дисплей: ширина
TFT_L     = 48.0   # окно под дисплей: длина
TFT_MARGIN_TOP = 6.0   # отступ окна от верхнего торца (по Y)
BTN_D     = 4.2    # диаметр отверстия под толкатель кнопки
BTN_COUNT = 4
BTN_PITCH = 12.0   # расстояние между кнопками в ряду
BTN_GAP_UNDER_TFT = 9.0  # отступ ряда кнопок вниз от окна экрана

# --- Допуски вырезов разъёмов ---
TOL       = 0.4    # допуск на вырезы под разъёмы (+)
CONN_Z    = 8.0    # высота центра боковых вырезов от дна (где стоят разъёмы)

# Верхний торец (+Y): SMA антенна + 2 ИК
SMA_D     = 6.6
IR_D      = 5.4
IR_GAP    = 8.0    # расстояние между центрами ИК-светодиода и приёмника
# Нижний торец (Y=0): USB Type-C (овал) + индикаторный светодиод
USB_W     = 9.5
USB_H     = 3.8
CHG_LED_D = 1.5
# Боковой торец (+X): выключатель + слот MicroSD
SW_W      = 7.5
SW_H      = 3.5
SD_W      = 13.0
SD_H      = 2.5

# --- Стойки под винты М2 ---
BOSS_D    = 5.0    # диаметр угловой стойки
BOSS_INSET= 5.0    # отступ центра стойки от угла
SCREW_BOT = 1.8    # глухое отверстие в нижней крышке
SCREW_TOP = 2.2    # сквозное отверстие в верхней крышке
CSK_D     = 4.0    # диаметр зенковки под шляпку
CSK_H     = 2.0    # глубина зенковки
# ===============================================================================

# Производные габариты
CAV_W = BOARD_W + CLEAR     # внутренняя ширина полости (X)
CAV_L = BOARD_L + CLEAR     # внутренняя длина  полости (Y)
OUT_W = CAV_W + 2 * WALL    # внешняя ширина корпуса (X)
OUT_L = CAV_L + 2 * WALL    # внешняя длина  корпуса (Y)
H_BOT_OUT = FLOOR + H_BOT_IN   # внешняя высота нижней крышки
H_TOP_OUT = CEIL + H_TOP_IN    # внешняя высота верхней крышки

app = None
ui  = None

def run(context):
    global app, ui
    app = adsk.core.Application.get()
    ui  = app.userInterface
    try:
        des = adsk.fusion.Design.cast(app.activeProduct)
        if not des:
            ui.messageBox(u'Открой пустой Design и запусти скрипт снова.')
            return
        root = des.rootComponent

        bottom = _new_comp(root, u'Bottom_Case')
        top    = _new_comp(root, u'Top_Case')

        build_bottom(bottom)
        build_top(top)

        app.activeViewport.fit()
        ui.messageBox(u'Готово: созданы Bottom_Case и Top_Case.\nРазмеры меняются в начале скрипта.')
    except:
        if ui:
            ui.messageBox(u'Ошибка:\n{}'.format(traceback.format_exc()))


# ---------- вспомогательные функции ----------
def _new_comp(root, name):
    occ = root.occurrences.addNewComponent(adsk.core.Matrix3D.create())
    c = occ.component
    c.name = name
    return c

def _pt(x, y, z=0.0):
    return adsk.core.Point3D.create(x * MM, y * MM, z * MM)

def _val(v):
    return adsk.core.ValueInput.createByReal(v * MM)

def _rect_body(comp, x0, y0, z0, dx, dy, dz, name=None):
    """Прямоугольный брус новым телом: основание на XY, подъём по Z от z0 на dz."""
    sk = comp.sketches.add(comp.xYConstructionPlane)
    sk.sketchCurves.sketchLines.addTwoPointRectangle(_pt(x0, y0), _pt(x0 + dx, y0 + dy))
    prof = sk.profiles.item(0)
    ext = comp.features.extrudeFeatures
    ei = ext.createInput(prof, adsk.fusion.FeatureOperations.NewBodyFeatureOperation)
    ei.startExtent = adsk.fusion.OffsetStartDefinition.create(_val(z0))
    ei.setDistanceExtent(False, _val(dz))
    f = ext.add(ei)
    body = f.bodies.item(0)
    if name:
        body.name = name
    return body

def _cut_rect(comp, body, x0, y0, z0, dx, dy, dz):
    """Вырез прямоугольной призмой (XY-основание, подъём по Z)."""
    sk = comp.sketches.add(comp.xYConstructionPlane)
    sk.sketchCurves.sketchLines.addTwoPointRectangle(_pt(x0, y0), _pt(x0 + dx, y0 + dy))
    prof = sk.profiles.item(0)
    ext = comp.features.extrudeFeatures
    ei = ext.createInput(prof, adsk.fusion.FeatureOperations.CutFeatureOperation)
    ei.startExtent = adsk.fusion.OffsetStartDefinition.create(_val(z0))
    ei.setDistanceExtent(False, _val(dz))
    ei.participantBodies = [body]
    ext.add(ei)

def _cut_cyl_z(comp, body, cx, cy, z0, dia, dz):
    """Сквозное/глухое вертикальное отверстие по Z."""
    sk = comp.sketches.add(comp.xYConstructionPlane)
    sk.sketchCurves.sketchCircles.addByCenterRadius(_pt(cx, cy), dia * 0.5 * MM)
    prof = sk.profiles.item(0)
    ext = comp.features.extrudeFeatures
    ei = ext.createInput(prof, adsk.fusion.FeatureOperations.CutFeatureOperation)
    ei.startExtent = adsk.fusion.OffsetStartDefinition.create(_val(z0))
    ei.setDistanceExtent(False, _val(dz))
    ei.participantBodies = [body]
    ext.add(ei)

def _wall_plane(comp, base, offset):
    planes = comp.constructionPlanes
    pin = planes.createInput()
    pin.setByOffset(base, _val(offset))
    return planes.add(pin)

def _profiles_collection(sk):
    col = adsk.core.ObjectCollection.create()
    for p in sk.profiles:
        col.add(p)
    return col

def _cut_through_wall(comp, body, base_plane, offset, shapes, through=WALL + 6.0):
    """Вырез насквозь в боковой стенке. shapes — список фигур в координатах плоскости.
    Плоскость xZ: (a,b)->(X=a, Z=b); плоскость yZ: (a,b)->(Y=a, Z=b)."""
    plane = _wall_plane(comp, base_plane, offset)
    sk = comp.sketches.add(plane)
    for s in shapes:
        if s[0] == 'rect':
            _, a, b, w, h = s  # центр (a,b), ширина w, высота h
            sk.sketchCurves.sketchLines.addTwoPointRectangle(
                _pt(a - w / 2.0, b - h / 2.0), _pt(a + w / 2.0, b + h / 2.0))
        elif s[0] == 'circ':
            _, a, b, d = s
            sk.sketchCurves.sketchCircles.addByCenterRadius(_pt(a, b), d * 0.5 * MM)
        elif s[0] == 'slot':   # стадион: прямоугольник + 2 круга по торцам
            _, a, b, w, h = s
            rl = max(0.01, w - h)
            sk.sketchCurves.sketchLines.addTwoPointRectangle(
                _pt(a - rl / 2.0, b - h / 2.0), _pt(a + rl / 2.0, b + h / 2.0))
            sk.sketchCurves.sketchCircles.addByCenterRadius(_pt(a - rl / 2.0, b), h * 0.5 * MM)
            sk.sketchCurves.sketchCircles.addByCenterRadius(_pt(a + rl / 2.0, b), h * 0.5 * MM)
    col = _profiles_collection(sk)
    ext = comp.features.extrudeFeatures
    ei = ext.createInput(col, adsk.fusion.FeatureOperations.CutFeatureOperation)
    ei.setDistanceExtent(True, _val(through))  # симметрично -> гарантированно пронзает стенку
    ei.participantBodies = [body]
    ext.add(ei)

def _fillet_vertical(comp, body, r):
    """Скругление внешних вертикальных рёбер (углов) радиусом r."""
    try:
        col = adsk.core.ObjectCollection.create()
        for e in body.edges:
            g = e.geometry
            if isinstance(g, adsk.core.Line3D):
                sp, ep = g.startPoint, g.endPoint
                if abs(ep.z - sp.z) > 0.01 and abs(ep.x - sp.x) < 1e-4 and abs(ep.y - sp.y) < 1e-4:
                    col.add(e)
        if col.count:
            fin = comp.features.filletFeatures.createInput()
            fin.addConstantRadiusEdgeSet(col, _val(r), True)
            comp.features.filletFeatures.add(fin)
    except:
        pass  # скругление не критично для сборки

def _boss(comp, body, cx, cy, z0, h, outer_d, hole_d, through):
    """Угловая стойка (join) + отверстие под винт."""
    sk = comp.sketches.add(comp.xYConstructionPlane)
    sk.sketchCurves.sketchCircles.addByCenterRadius(_pt(cx, cy), outer_d * 0.5 * MM)
    ext = comp.features.extrudeFeatures
    ei = ext.createInput(sk.profiles.item(0), adsk.fusion.FeatureOperations.JoinFeatureOperation)
    ei.startExtent = adsk.fusion.OffsetStartDefinition.create(_val(z0))
    ei.setDistanceExtent(False, _val(h))
    ei.participantBodies = [body]
    ext.add(ei)
    _cut_cyl_z(comp, body, cx, cy, z0 - 0.5, hole_d, (h + 1.0) if not through else (h + 2.0))


# ---------- НИЖНЯЯ КРЫШКА ----------
def build_bottom(comp):
    # внешний корпус
    body = _rect_body(comp, 0, 0, 0, OUT_W, OUT_L, H_BOT_OUT, u'Bottom')
    _fillet_vertical(comp, body, FILLET_R)
    # полость (открыта сверху): оставляем дно FLOOR и стенки WALL
    _cut_rect(comp, body, WALL, WALL, FLOOR, CAV_W, CAV_L, H_BOT_OUT)  # режем до верха
    # местное утоньшение дна под NFC: углубление изнутри, чтобы осталось NFC_WALL
    nfc_x = WALL + 2.0
    nfc_y = OUT_L - WALL - NFC_L - 2.0
    recess = FLOOR - NFC_WALL
    if recess > 0.05:
        _cut_rect(comp, body, nfc_x, nfc_y, FLOOR - recess, NFC_W, NFC_L, recess + 0.01)

    # боковые вырезы разъёмов
    # верхний торец (+Y): SMA по центру + 2 ИК рядом
    _cut_through_wall(comp, body, comp.xZConstructionPlane, OUT_L - WALL / 2.0, [
        ('circ', OUT_W / 2.0, CONN_Z, SMA_D + TOL),
        ('circ', OUT_W / 2.0 - IR_GAP / 2.0, CONN_Z - 8.0, IR_D + TOL),
        ('circ', OUT_W / 2.0 + IR_GAP / 2.0, CONN_Z - 8.0, IR_D + TOL),
    ])
    # нижний торец (Y=0): USB-C овал + светодиод зарядки
    _cut_through_wall(comp, body, comp.xZConstructionPlane, WALL / 2.0, [
        ('slot', OUT_W / 2.0, CONN_Z, USB_W + TOL, USB_H + TOL),
        ('circ', OUT_W / 2.0 + USB_W / 2.0 + 5.0, CONN_Z, CHG_LED_D + TOL),
    ])
    # боковой торец (+X): выключатель + слот MicroSD
    _cut_through_wall(comp, body, comp.yZConstructionPlane, OUT_W - WALL / 2.0, [
        ('rect', OUT_L / 2.0 - 10.0, CONN_Z, SW_W + TOL, SW_H + TOL),
        ('slot', OUT_L / 2.0 + 10.0, CONN_Z, SD_W + TOL, SD_H + TOL),
    ])

    # центрирующий бортик по периметру (рамка) поверх стенок
    _bottom_lip(comp, body)
    # 4 стойки М2 (глухое отверстие)
    for (cx, cy) in _corners():
        _boss(comp, body, cx, cy, FLOOR, H_BOT_IN, BOSS_D, SCREW_BOT, through=False)

def _bottom_lip(comp, body):
    # рамка: внешний контур = внутренняя стенка полости, ширина LIP_W, высота LIP_H вверх
    ox, oy = WALL, WALL
    ow, ol = CAV_W, CAV_L
    sk = comp.sketches.add(comp.xYConstructionPlane)
    L = sk.sketchCurves.sketchLines
    L.addTwoPointRectangle(_pt(ox, oy), _pt(ox + ow, oy + ol))               # внешний контур рамки
    L.addTwoPointRectangle(_pt(ox + LIP_W, oy + LIP_W),
                           _pt(ox + ow - LIP_W, oy + ol - LIP_W))            # внутренний контур
    # профиль рамки — это профиль с площадью между контурами (у него 2 петли)
    frame = None
    for p in sk.profiles:
        if p.profileLoops.count == 2:
            frame = p
            break
    if frame:
        ext = comp.features.extrudeFeatures
        ei = ext.createInput(frame, adsk.fusion.FeatureOperations.JoinFeatureOperation)
        ei.startExtent = adsk.fusion.OffsetStartDefinition.create(_val(H_BOT_OUT))
        ei.setDistanceExtent(False, _val(LIP_H))
        ei.participantBodies = [body]
        ext.add(ei)


# ---------- ВЕРХНЯЯ КРЫШКА ----------
def build_top(comp):
    # ставим верхнюю крышку рядом по X, чтобы не пересекалась с нижней
    offx = OUT_W + 15.0
    body = _rect_body(comp, offx, 0, 0, OUT_W, OUT_L, H_TOP_OUT, u'Top')
    _fillet_vertical(comp, body, FILLET_R)
    # полость снизу: оставляем верх CEIL
    _cut_rect(comp, body, offx + WALL, WALL, 0.0, CAV_W, CAV_L, H_TOP_IN)
    # паз под бортик нижней крышки (рамка чуть шире бортика)
    _top_lip_groove(comp, body, offx)

    # окно под TFT в верхней части (ось Y у верхнего торца)
    tft_x = offx + OUT_W / 2.0 - TFT_W / 2.0
    tft_y = OUT_L - WALL - TFT_MARGIN_TOP - TFT_L
    _cut_rect(comp, body, tft_x, tft_y, -1.0, TFT_W, TFT_L, CEIL + 2.0)

    # ряд из 4 отверстий под кнопки ниже экрана
    row_y = tft_y - BTN_GAP_UNDER_TFT
    start_x = offx + OUT_W / 2.0 - (BTN_COUNT - 1) * BTN_PITCH / 2.0
    for i in range(BTN_COUNT):
        _cut_cyl_z(comp, body, start_x + i * BTN_PITCH, row_y, -1.0, BTN_D, CEIL + 2.0)

    # 4 сквозных отверстия М2 + зенковка
    for (cx, cy) in _corners(offx):
        _cut_cyl_z(comp, body, cx, cy, -1.0, SCREW_TOP, H_TOP_OUT + 2.0)
        _countersink(comp, body, cx, cy)

def _top_lip_groove(comp, body, offx):
    ox, oy = offx + WALL, WALL
    ow, ol = CAV_W, CAV_L
    g = LIP_GAP
    sk = comp.sketches.add(comp.xYConstructionPlane)
    L = sk.sketchCurves.sketchLines
    L.addTwoPointRectangle(_pt(ox - g, oy - g), _pt(ox + ow + g, oy + ol + g))
    L.addTwoPointRectangle(_pt(ox + LIP_W + g, oy + LIP_W + g),
                           _pt(ox + ow - LIP_W - g, oy + ol - LIP_W - g))
    frame = None
    for p in sk.profiles:
        if p.profileLoops.count == 2:
            frame = p
            break
    if frame:
        ext = comp.features.extrudeFeatures
        ei = ext.createInput(frame, adsk.fusion.FeatureOperations.CutFeatureOperation)
        ei.startExtent = adsk.fusion.OffsetStartDefinition.create(_val(0.0))
        ei.setDistanceExtent(False, _val(LIP_H + 0.2))
        ei.participantBodies = [body]
        ext.add(ei)

def _countersink(comp, body, cx, cy):
    # коническая зенковка сверху; если таper недоступен — простой цилиндрический зенк (counterbore)
    try:
        sk = comp.sketches.add(comp.xYConstructionPlane)
        sk.sketchCurves.sketchCircles.addByCenterRadius(_pt(cx, cy), CSK_D * 0.5 * MM)
        prof = sk.profiles.item(0)
        ext = comp.features.extrudeFeatures
        ei = ext.createInput(prof, adsk.fusion.FeatureOperations.CutFeatureOperation)
        ei.startExtent = adsk.fusion.OffsetStartDefinition.create(_val(H_TOP_OUT))
        extent = adsk.fusion.DistanceExtentDefinition.create(_val(CSK_H))
        taper = adsk.core.ValueInput.createByString('45 deg')
        ei.setOneSideExtent(extent, adsk.fusion.ExtentDirections.NegativeExtentDirection, taper)
        ei.participantBodies = [body]
        ext.add(ei)
    except:
        _cut_cyl_z(comp, body, cx, cy, H_TOP_OUT - CSK_H, CSK_D, CSK_H + 0.1)


def _corners(offx=0.0):
    i = BOSS_INSET
    return [
        (offx + i,          i),
        (offx + OUT_W - i,  i),
        (offx + i,          OUT_L - i),
        (offx + OUT_W - i,  OUT_L - i),
    ]
