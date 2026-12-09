// ====== Корпус мультитула на ESP32 (OpenSCAD) ======
// Два компонента: нижняя (bottom) и верхняя (top) крышки. Размеры в мм.
// Правь параметры ниже под свою пайку. F5 — превью, F6 — полный рендер, File->Export — STL.

$fn = 48;

/* ---------- ОСНОВНЫЕ РАЗМЕРЫ (правь под себя) ---------- */
board_w   = 60;    // ширина макетной платы (X)
board_l   = 80;    // длина макетной платы (Y)
clear     = 0.5;   // зазор на усадку вокруг платы
wall      = 1.8;   // толщина стенок
fillet_r  = 2.5;   // скругление внешних вертикальных рёбер

inner_h   = 22;    // общая внутренняя высота полости
h_bot_in  = 15;    // внутренняя высота нижней крышки
h_top_in  = inner_h - h_bot_in;  // верхней (=7)
floor_t   = 1.8;   // дно нижней крышки
ceil_t    = 1.8;   // верх верхней крышки

lip_h     = 1.5;   // высота центрирующего бортика
lip_w     = 1.2;   // толщина бортика
lip_gap   = 0.2;   // зазор бортик<->паз

nfc_w     = 40;    // NFC PN532: окно утоньшения, ширина
nfc_l     = 43;    // NFC PN532: длина
nfc_wall  = 1.6;   // местная толщина дна под NFC

tft_w     = 35;    // окно дисплея: ширина
tft_l     = 48;    // окно дисплея: длина
tft_margin_top = 6;// отступ окна от верхнего торца
btn_d     = 4.2;   // отверстие под толкатель кнопки
btn_count = 4;
btn_pitch = 12;    // шаг кнопок
btn_gap   = 9;     // отступ ряда кнопок вниз от экрана

tol       = 0.4;   // допуск вырезов разъёмов
conn_z    = 8;     // высота центра боковых вырезов от дна

sma_d     = 6.6;   // SMA антенна (верхний торец)
ir_d      = 5.4;   // ИК светодиод/приёмник
ir_gap    = 8;     // между центрами ИК
usb_w     = 9.5;   // USB-C овал (нижний торец)
usb_h     = 3.8;
chg_led_d = 1.5;   // светодиод зарядки
sw_w      = 7.5;   // выключатель (боковой торец)
sw_h      = 3.5;
sd_w      = 13;    // слот MicroSD
sd_h      = 2.5;

boss_d    = 5;     // диаметр стойки под винт
boss_inset= 5;     // отступ центра стойки от угла
screw_bot = 1.8;   // глухое отверстие (нижняя)
screw_top = 2.2;   // сквозное (верхняя)
csk_d     = 4;     // диаметр зенковки
csk_h     = 2;     // глубина зенковки

/* ---------- производные ---------- */
cav_w = board_w + clear;
cav_l = board_l + clear;
out_w = cav_w + 2*wall;
out_l = cav_l + 2*wall;
h_bot = floor_t + h_bot_in;
h_top = ceil_t + h_top_in;

/* ---------- примитивы ---------- */
module rbox(w,l,h,r){
    linear_extrude(height=h) offset(r) offset(-r) square([w,l], center=true);
}
module slotX(w,h,t){
    hull(){
        translate([-(w-h)/2,0,0]) rotate([90,0,0]) cylinder(d=h,h=t,center=true);
        translate([ (w-h)/2,0,0]) rotate([90,0,0]) cylinder(d=h,h=t,center=true);
    }
}
module slotY(w,h,t){ rotate([0,0,90]) slotX(w,h,t); }
module lip_ring(ow,ol,iw,il,r){
    linear_extrude(height=lip_h+0.3)
        difference(){
            offset(r) offset(-r) square([ow,ol],center=true);
            square([iw,il], center=true);
        }
}

/* ========== НИЖНЯЯ КРЫШКА ========== */
module bottom_case(){
    difference(){
        rbox(out_w,out_l,h_bot,fillet_r);
        // полость (открыта сверху, дно floor_t)
        translate([0,0,floor_t+h_bot_in/2]) cube([cav_w,cav_l,h_bot_in+0.1],center=true);
        // утоньшение дна под NFC: снять слой с z=nfc_wall до floor_t
        translate([-nfc_w/2,-6-nfc_l/2,nfc_wall]) cube([nfc_w,nfc_l,(floor_t-nfc_wall)+0.6]);
        // +Y торец: SMA + 2 ИК
        translate([0,out_l/2,conn_z])        rotate([90,0,0]) cylinder(d=sma_d+tol,h=wall*4,center=true);
        translate([-ir_gap/2,out_l/2,conn_z-8]) rotate([90,0,0]) cylinder(d=ir_d+tol,h=wall*4,center=true);
        translate([ ir_gap/2,out_l/2,conn_z-8]) rotate([90,0,0]) cylinder(d=ir_d+tol,h=wall*4,center=true);
        // -Y торец: USB-C + светодиод
        translate([0,-out_l/2,conn_z])       slotX(usb_w+tol,usb_h+tol,wall*4);
        translate([usb_w/2+5,-out_l/2,conn_z]) rotate([90,0,0]) cylinder(d=chg_led_d+tol,h=wall*4,center=true);
        // +X торец: выключатель + слот SD
        translate([out_w/2,-10,conn_z])      cube([wall*4,sw_w+tol,sw_h+tol],center=true);
        translate([out_w/2, 10,conn_z])      slotY(sd_w+tol,sd_h+tol,wall*4);
        // глухие отверстия под винты
        for(cx=[-1,1],cy=[-1,1])
            translate([cx*(out_w/2-boss_inset),cy*(out_l/2-boss_inset),floor_t])
                cylinder(d=screw_bot,h=h_bot_in-2);
    }
    // стойки под винты
    for(cx=[-1,1],cy=[-1,1])
        translate([cx*(out_w/2-boss_inset),cy*(out_l/2-boss_inset),floor_t])
            difference(){
                cylinder(d=boss_d,h=h_bot_in);
                translate([0,0,-0.1]) cylinder(d=screw_bot,h=h_bot_in-2+0.1);
            }
    // центрирующий бортик
    translate([0,0,h_bot-0.3]) lip_ring(cav_w,cav_l,cav_w-2*lip_w,cav_l-2*lip_w,fillet_r);
}

/* ========== ВЕРХНЯЯ КРЫШКА ========== */
module top_case(){
    difference(){
        rbox(out_w,out_l,h_top,fillet_r);
        // полость снизу (оставляем верх ceil_t)
        translate([0,0,h_top_in/2]) cube([cav_w,cav_l,h_top_in],center=true);
        // паз под бортик
        translate([0,0,-0.001])
            linear_extrude(height=lip_h+0.3)
                difference(){
                    offset(fillet_r) offset(-fillet_r) square([cav_w+2*lip_gap,cav_l+2*lip_gap],center=true);
                    square([cav_w-2*lip_w-2*lip_gap,cav_l-2*lip_w-2*lip_gap],center=true);
                }
        // окно TFT
        translate([0, out_l/2-wall-tft_margin_top-tft_l/2, h_top-ceil_t/2])
            cube([tft_w,tft_l,ceil_t+0.5],center=true);
        // кнопки
        for(i=[0:btn_count-1])
            translate([(i-(btn_count-1)/2)*btn_pitch, out_l/2-wall-tft_margin_top-tft_l-btn_gap, h_top-ceil_t-0.01])
                cylinder(d=btn_d,h=ceil_t+0.5);
        // винты М2 сквозные + зенковка
        for(cx=[-1,1],cy=[-1,1]){
            translate([cx*(out_w/2-boss_inset),cy*(out_l/2-boss_inset),-0.1]) cylinder(d=screw_top,h=h_top+0.2);
            translate([cx*(out_w/2-boss_inset),cy*(out_l/2-boss_inset),h_top-csk_h]) cylinder(d1=screw_top,d2=csk_d,h=csk_h+0.01);
        }
    }
}

/* ========== РАСКЛАДКА / ВЫБОР ДЕТАЛИ ========== */
// part: "both" — обе рядом (для просмотра), "bottom" — только низ, "top" — только верх (для печати по отдельности)
part = "both";
if (part=="both"){ bottom_case(); translate([out_w+15,0,0]) top_case(); }
else if (part=="bottom") bottom_case();
else if (part=="top") top_case();
