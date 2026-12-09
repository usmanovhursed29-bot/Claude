// ====== ПОЛНЫЙ МУЛЬТИТУЛ ESP32: корпус + электроника (презентация) ======
// Цвет корпуса — чёрно-зелёный. Для печати цвет задаёт пластик (корпус чёрный, кнопки зелёные).
// view: "closed" — собранный вид, "exploded" — разнесённый (видно начинку).
use <multitool_case.scad>
$fn = 48;

view = "exploded";          // "closed" или "exploded"
exp  = (view=="exploded") ? 1 : 0;

/* --- размеры корпуса (должны совпадать с multitool_case.scad) --- */
board_w=60; board_l=80; clear=0.5; wall=1.8;
h_bot_in=15; h_top_in=7; floor_t=1.8; ceil_t=1.8;
cav_w=board_w+clear; cav_l=board_l+clear; out_w=cav_w+2*wall; out_l=cav_l+2*wall;
h_bot=floor_t+h_bot_in; h_top=ceil_t+h_top_in;
tft_margin_top=6; tft_l=48; tft_w=35; btn_count=4; btn_pitch=12; btn_gap=9; btn_d=4.2;
conn_z=8;

/* --- цвета --- */
col_case   = [0.10,0.17,0.11];   // чёрно-зелёный корпус
col_pcb    = [0.11,0.45,0.22];   // зелёная плата
col_esp    = [0.12,0.12,0.13];   // чёрный модуль ESP32
col_shield = [0.75,0.76,0.78];   // металлический экран модуля
col_batt   = [0.30,0.32,0.36];   // аккумулятор
col_tp     = [0.70,0.15,0.12];   // TP4056 (красный)
col_boost  = [0.15,0.35,0.70];   // повышающий (синий)
col_nfc    = [0.12,0.30,0.55];   // NFC (синий)
col_screen = [0.04,0.06,0.10];   // стекло экрана
col_ui     = [0.10,0.80,0.45];   // «подсветка» экрана (зелёная)
col_btn    = [0.15,0.85,0.40];   // кнопки зелёные
col_gold   = [0.85,0.70,0.30];   // SMA
col_steel  = [0.80,0.82,0.85];   // разъёмы/слот

/* --- геометрия платы: уровень середины бутерброда --- */
pcb_z = floor_t + h_bot_in - 6;      // плата ближе к верху нижней крышки
module at_board(dx,dy,dz=0) translate([dx,dy,pcb_z+dz]) children();

/* ---------- электроника (упрощённые блоки реальных размеров) ---------- */
module board(){ color(col_pcb) translate([0,0,pcb_z]) linear_extrude(1.6) offset(1) offset(-1) square([board_w,board_l],center=true); }

module esp32(){                               // ESP32 DevKit снизу платы
    color(col_esp) translate([-25,-14,pcb_z-1.6-13]) cube([50,28,13]);
    color(col_shield) translate([-23,-10,pcb_z-1.6-13+10]) cube([25,24,3]);
    color(col_steel) translate([22,-2,pcb_z-1.6-9]) cube([6,8,3]); // USB модуля
}
module battery(){ color(col_batt) translate([-20,-6,pcb_z-1.6-8]) cube([40,30,8]); } // 803040
module tp4056(){ color(col_tp) translate([-board_w/2+2,-board_l/2+2,pcb_z-1.6-1.2]) cube([26,17,1.2]); }
module boost(){ color(col_boost) translate([board_w/2-22,-board_l/2+4,pcb_z-1.6-5]) cube([20,12,5]); }
module nfc(){ color(col_nfc) translate([-40/2,-board_l/2+4,pcb_z-1.6-1.4]) cube([40,43,1.4]); } // у дна

module tft(){                                  // дисплей на лицевой стороне (вверх)
    ty = out_l/2 - wall - tft_margin_top - tft_l/2;
    color([0.10,0.10,0.11]) translate([0,ty,pcb_z+1.6]) cube([tft_w+8,tft_l+6,2],center=false==false?true:true);
    color(col_screen) translate([0,ty,pcb_z+1.6+2]) cube([tft_w,tft_l,0.6],center=true);
    // «изображение» на экране
    color(col_ui) translate([0,ty,pcb_z+1.6+2.3]) cube([tft_w-4,tft_l-6,0.3],center=true);
}
module buttons(){
    by = out_l/2 - wall - tft_margin_top - tft_l - btn_gap;
    for(i=[0:btn_count-1])
        color(col_btn) translate([(i-(btn_count-1)/2)*btn_pitch, by, pcb_z+1.6]) cylinder(d=btn_d-0.4,h=8);
}
module ext_connectors(){
    color(col_gold) translate([0,out_l/2,conn_z]) rotate([90,0,0]) cylinder(d=6,h=6);       // SMA
    color(col_steel) translate([0,-out_l/2+1,conn_z]) rotate([90,0,0]) scale([1.6,0.7,1]) cylinder(d=5,h=5); // USB-C
    color([0.9,0.2,0.2]) translate([9.5,-out_l/2,conn_z]) rotate([90,0,0]) cylinder(d=1.4,h=3);  // LED
    color(col_steel) translate([out_w/2-1,-10,conn_z]) cube([4,7,3.2],center=true);            // выключатель
}

/* ---------- сборка ---------- */
// нижняя крышка
color(col_case) bottom_case();
// электроника внутри
esp32(); battery(); tp4056(); boost(); nfc(); board(); tft(); buttons(); ext_connectors();
// верхняя крышка: её открытая сторона уже снизу, просто ставим сверху (при exploded приподнята)
color(col_case) translate([0,0, h_bot + exp*35]) top_case();
