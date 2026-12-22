'use strict';
/* ================= DATA ================= */
const CHASSIS = {
  tankette:  {name:'Tančík',                  desc:'Malý a mrštný, pancíř jen proti puškám. Dobře se schová.',   W:2.1, L:3.8, H:0.9,  clr:0.42, armor:[15,10,8],    speed:19,  turn:2.2,  hp:60,  mass:6, maxGun:3, allowT:['box','open','rws','cone'], tiny:true},
  light:     {name:'Lehký pásový',            desc:'Rychlý a obratný, pancíř chytá jen střepiny.',               W:2.6, L:4.8, H:1.05, clr:0.5,  armor:[30,20,15],   speed:17,  turn:1.7,  hp:90,  mass:12, maxGun:5},
  christie:  {name:'Rychlý pásový (Christie)', desc:'Velká pojezdová kola, skvělé odpružení, svižný v terénu.',   W:2.9, L:5.6, H:1.1,  clr:0.55, armor:[45,30,20],   speed:18,  turn:1.4,  hp:110, mass:20, bigWheels:true, maxGun:7.5},
  halftrack: {name:'Polopásový',              desc:'Vpředu kola, vzadu pásy. Levný nosič zbraní, na místě se neotočí.', W:2.5, L:6.0, H:1.1, clr:0.55, armor:[14,8,8], speed:15, turn:1.1, hp:85, mass:9, halftrack:true, maxGun:7, allowT:['open','rws','casemate','spgopen'], whyT:'Polopásový nosič unese jen otevřenou lafetu, dálkovou lafetu nebo kasematu.'},
  medium:    {name:'Střední pásový',          desc:'Vyvážený podvozek pro většinu kanónů.',                      W:3.1, L:5.8, H:1.25, clr:0.5,  armor:[60,40,25],   speed:13,  turn:1.25, hp:130, mass:28, maxGun:12},
  heavy:     {name:'Těžký pásový',            desc:'Silné čelo, ale do kopce jede jako tramvaj.',                W:3.6, L:6.8, H:1.45, clr:0.55, armor:[110,75,40],  speed:9,   turn:0.85, hp:180, mass:52, maxGun:20},
  airborne:  {name:'Výsadkový pásový',        desc:'Lehoučký, dá se shodit z letadla. Nízký a rychlý, pancíř skoro žádný.', W:2.4, L:4.3, H:0.85, clr:0.45, armor:[20,12,10], speed:20, turn:1.9, hp:70, mass:8, maxGun:4, allowT:['box','open','rws','osc','cone','unmanned'], tiny:true},
  lowprof:   {name:'Nízká silueta (Strv)',    desc:'Placatý a hodně skloněný. Těžko se trefuje, čelo drží víc, než vypadá.', W:3.3, L:6.3, H:0.95, clr:0.45, armor:[95,40,30], speed:13, turn:1.2, hp:140, mass:32, maxGun:9.5, allowT:['pan','osc','casemate','rws','box','wedge','unmanned'], whyT:'Do placaté korby se vejde jen nízká věž, otevřená ani šestiboká se na ni nehodí.'},
  snow:      {name:'Sněžný pásový (Weasel)',  desc:'Malinký pásový sněžný vůz. Leze kamkoli, ale unese jen kulomet nebo lehkou zbraň.', W:1.9, L:3.3, H:0.8, clr:0.4, armor:[6,6,6], speed:22, turn:2.4, hp:45, mass:3, maxGun:1.5, allowT:['open','rws','cone'], tiny:true},
  amphib:    {name:'Obojživelný pásový',      desc:'Lehký plovoucí pásový vůz. Tenké plechy, ale v terénu mrštný.', W:2.8, L:5.0, H:1.0, clr:0.5, armor:[14,10,8], speed:16, turn:1.5, hp:75, mass:9, maxGun:3.5, allowT:['box','open','rws','osc','cone','unmanned']},
  mbt:       {name:'Moderní hlavní tank',     desc:'Rychlý a dobře pancéřovaný, se zástěrami. Unese i velké moderní kanóny.', W:3.5, L:7.0, H:1.15, clr:0.45, armor:[140,60,35], speed:17, turn:1.3, hp:170, mass:45, skirts:true, maxGun:16},
  spg:       {name:'Nosič houfnic (samohybka)', desc:'Dlouhý podvozek pro těžké zbraně. Pancíř jen proti střepinám.', W:3.2, L:7.2, H:1.2, clr:0.5, armor:[30,20,15], speed:14, turn:1.0, hp:120, mass:35, maxGun:16, allowT:['open','spgopen','casemate','box','hex','unmanned'], whyT:'Na nosič houfnic patří otevřená nástavba, kasemata nebo velká věž.'},
  sloped:    {name:'Šikmý pancíř (T-34)',      desc:'Silně skloněné čelo, široké pásy a velká kola. Střely se často odrazí.', W:3.0, L:5.9, H:1.2, clr:0.5, armor:[70,45,40], speed:15, turn:1.3, hp:125, mass:27, maxGun:9, bigWheels:true},
  ifv:       {name:'Bojové vozidlo pěchoty',   desc:'Vysoká lehká korba s místem pro výsadek. Rychlé, pancíř proti střepinám.', W:3.1, L:6.2, H:1.5, clr:0.45, armor:[30,18,14], speed:18, turn:1.5, hp:110, mass:20, maxGun:6.5},
  mbtheavy:  {name:'Těžký moderní tank',       desc:'Dlouhý a široký, kompozitní čelo a zástěry. Unese největší moderní kanóny.', W:3.7, L:7.6, H:1.25, clr:0.45, armor:[180,80,45], speed:16, turn:1.15, hp:200, mass:62, skirts:true, maxGun:20},
  superheavy:{name:'Supertěžký pásový',       desc:'Pojízdná pevnost. Čelo skoro nic neprorazí, jede rychlostí chodce.', W:3.9, L:7.9, H:1.7, clr:0.6, armor:[200,150,100], speed:6.5, turn:0.55, hp:250, mass:95, skirts:true, maxGun:25},
  wheeled6:  {name:'Kolový 6×6',              desc:'Lehčí obrněný vůz, na rovině velmi rychlý.',                 W:2.6, L:5.4, H:1.1,  clr:0.75, armor:[20,12,10],   speed:22,  turn:1.15, hp:85,  mass:13, wheels:true, axles:3, maxGun:5},
  wheeled4:  {name:'Kolový 4×4',              desc:'Malý průzkumný vůz, nejrychlejší na silnici, pancíř jen proti střepinám.', W:2.3, L:4.4, H:1.0, clr:0.7, armor:[12,8,6], speed:24, turn:1.5, hp:65, mass:7, wheels:true, axles:2, maxGun:3, allowT:['box','open','rws','cone','unmanned'], tiny:true},
  wheeled:   {name:'Kolový 8×8',              desc:'Nejrychlejší, na místě se neotočí, tenké plechy.',           W:2.9, L:6.4, H:1.2,  clr:0.8,  armor:[25,15,10],   speed:21,  turn:1.05, hp:100, mass:18, wheels:true, axles:4, maxGun:9},
  sh_mtb:   {name:'Torpédový člun', scale:1.35, torps:2, desc:'Malý rychlý člun s ostrou přídí. Nese kulomet, flak nebo torpéda.', W:5, L:20, H:1.6, clr:0.8, armor:[6,6,6], speed:22, turn:0.5, hp:70, mass:15, maxGun:4, allowT:['shield','aa'], ship:true, hull:{transom:0.03, bow:0.5, fine:0.9, sheer:0.6, flare:0.15}, layout:{turrets:[{u:0.75}], bridge:{u:0.52, levels:1, w:0.6, l:0.18}, masts:[{u:0.52, h:3}], funnels:[]}},
  sh_patrol:{name:'Hlídková loď', scale:1.35, desc:'Malá pobřežní loď s jedním dělem a vysokou přídí.', W:6.5, L:30, H:2.4, clr:1.4, armor:[8,8,6], speed:16, turn:0.38, hp:120, mass:40, maxGun:8, allowT:['shield','aa','enclosed'], ship:true, hull:{transom:0.04, bow:0.55, fine:1, sheer:0.9, flare:0.15}, layout:{turrets:[{u:0.78}], bridge:{u:0.56, levels:2, w:0.6, l:0.15}, funnels:[{u:0.42}], masts:[{u:0.56, h:6}], boats:2}},
  sh_corv:  {name:'Korveta', scale:1.4, torps:2, desc:'Doprovodná loď s vysokou přídí, dvě děla.', W:8, L:40, H:3, clr:2, armor:[12,10,8], speed:14, turn:0.3, hp:170, mass:60, maxGun:10, allowT:['shield','enclosed','aa','dp'], ship:true, hull:{transom:0.05, bow:0.6, fine:1, sheer:1.4, flare:0.18}, layout:{turrets:[{u:0.82},{u:0.15, back:true}], bridge:{u:0.6, levels:2}, funnels:[{u:0.47}], masts:[{u:0.62, h:9}], boats:2, aa:2}},
  sh_frig:  {name:'Fregata', scale:1.4, torps:2, desc:'Moderní štíhlá fregata s radarovým stěžněm.', W:8.5, L:48, H:3.2, clr:2.2, armor:[14,12,10], speed:16, turn:0.27, hp:210, mass:90, maxGun:14, allowT:['shield','enclosed','aa','dp'], ship:true, hull:{transom:0.05, bow:0.62, fine:1, sheer:1.5, flare:0.2}, layout:{turrets:[{u:0.82},{u:0.16, back:true}], bridge:{u:0.62, levels:3}, funnels:[{u:0.46}], masts:[{u:0.6, h:12, radar:true}], boats:2, aa:2}},
  sh_dd:    {name:'Torpédoborec', scale:1.45, torps:4, desc:'Rychlý a obratný, tři věže a dva komíny. Pancíř jen proti střepinám.', W:9, L:56, H:3.5, clr:2.6, armor:[20,15,12], speed:18, turn:0.24, hp:250, mass:120, maxGun:20, allowT:['shield','enclosed','aa','dp'], ship:true, hull:{transom:0.05, bow:0.62, fine:1, sheer:1.6, flare:0.18}, layout:{turrets:[{u:0.84},{u:0.74, raised:true},{u:0.14, back:true}], bridge:{u:0.66, levels:3}, funnels:[{u:0.5},{u:0.4}], masts:[{u:0.64, h:13, radar:true}], boats:2, aa:2}},
  sh_cl:    {name:'Lehký křižník', scale:1.45, torps:3, desc:'Čtyři věže, katapult s hydroplánem a slušný pancéřový pás.', W:11, L:68, H:4.2, clr:3.2, armor:[90,70,40], speed:16, turn:0.19, hp:380, mass:350, maxGun:46, allowT:['enclosed','dp','heavy','aa'], ship:true, woodDeck:true, hull:{transom:0.05, bow:0.63, fine:1, sheer:1.6, flare:0.15}, layout:{turrets:[{u:0.85},{u:0.76, raised:true},{u:0.21, raised:true, back:true},{u:0.12, back:true}], bridge:{u:0.66, levels:4}, funnels:[{u:0.52},{u:0.43}], masts:[{u:0.62, h:16, radar:true},{u:0.33, h:11}], plane:0.3, boats:4, aa:4}},
  sh_ca:    {name:'Těžký křižník', scale:1.45, torps:4, desc:'Tři těžké věže, jeden velký komín a hydroplán.', W:12.5, L:78, H:4.6, clr:3.6, armor:[120,90,50], speed:15, turn:0.16, hp:460, mass:500, maxGun:62, allowT:['enclosed','heavy','aa'], ship:true, woodDeck:true, hull:{transom:0.05, bow:0.63, fine:1, sheer:1.8, flare:0.15}, layout:{turrets:[{u:0.84},{u:0.75, raised:true},{u:0.14, back:true}], bridge:{u:0.65, levels:4}, funnels:[{u:0.5, r:0.14, h:1.1}], masts:[{u:0.6, h:18, radar:true},{u:0.3, h:12}], plane:0.36, boats:4, aa:6}},
  sh_bc:    {name:'Bitevní křižník', scale:1.5, desc:'Rychlý obr s těžkými děly, ale tenčím pancířem než bitevní loď.', W:13, L:88, H:5, clr:4, armor:[230,150,80], speed:15.5, turn:0.14, hp:560, mass:700, maxGun:85, allowT:['heavy','enclosed'], ship:true, woodDeck:true, hull:{transom:0.05, bow:0.65, fine:1, sheer:2, flare:0.15}, layout:{turrets:[{u:0.83},{u:0.74, raised:true},{u:0.16, back:true}], bridge:{u:0.64, levels:5, w:0.5}, funnels:[{u:0.5},{u:0.41}], masts:[{u:0.6, h:22, tripod:true},{u:0.3, h:14}], plane:0.34, boats:6, aa:8}},
  sh_bb:    {name:'Bitevní loď', scale:1.5, desc:'Čtyři obří věže, věžový můstek a pancíř přes 30 cm. Zatáčí jako zaoceánský parník.', W:16, L:98, H:5.5, clr:5, armor:[330,260,150], speed:11.5, turn:0.11, hp:750, mass:950, maxGun:110, allowT:['heavy','enclosed'], ship:true, woodDeck:true, hull:{transom:0.06, bow:0.66, fine:1, sheer:2.2, flare:0.12}, layout:{turrets:[{u:0.84},{u:0.75, raised:true},{u:0.24, raised:true, back:true},{u:0.14, back:true}], bridge:{u:0.62, levels:6, w:0.42, l:0.1}, funnels:[{u:0.48, r:0.13, h:1.2}], masts:[{u:0.6, h:24, tripod:true, radar:true},{u:0.36, h:15}], plane:0.32, boats:6, aa:10}},
  sh_ddmod: {name:'Moderní torpédoborec', scale:1.45, torps:2, desc:'Současná loď se šikmou nástavbou a pyramidovým stěžněm.', W:9.5, L:62, H:3.8, clr:2.8, armor:[25,20,15], speed:18, turn:0.24, hp:300, mass:140, maxGun:20, allowT:['shield','enclosed','aa','dp'], ship:true, hull:{transom:0.05, bow:0.64, fine:1, sheer:1.4, flare:0.22}, layout:{turrets:[{u:0.82},{u:0.72, raised:true},{u:0.15, back:true}], bridge:{u:0.62, levels:3}, funnels:[{u:0.47}], masts:[{u:0.6, h:14, radar:true}], boats:2, aa:2, style:{bridge:'modern', funnel:'modern'}}},
  sh_aux:   {name:'Pomocný křižník', scale:1.45, portholes:1, desc:'Přestavěná obchodní loď. Velká a odolná, ale skoro bez pancíře.', W:12, L:72, H:4.5, clr:3.6, armor:[10,10,8], speed:12, turn:0.15, hp:420, mass:300, maxGun:20, allowT:['shield','enclosed','dp','aa'], ship:true, woodDeck:true, hull:{transom:0.09, bow:0.72, fine:0.7, sheer:1.2, flare:0.05}, layout:{turrets:[{u:0.87},{u:0.78},{u:0.2, back:true},{u:0.11, back:true}], bridge:{u:0.55, levels:3}, funnels:[{u:0.43, r:0.12}], masts:[{u:0.8, h:14},{u:0.17, h:14}], boats:4, aa:2, style:{bridge:'box'}}},
  sh_pocket:{name:'Kapesní bitevní loď', scale:1.45, desc:'Dvě těžké věže na trupu křižníku. Silná děla, střední pancíř.', W:13, L:76, H:4.6, clr:3.8, armor:[80,60,40], speed:14, turn:0.16, hp:480, mass:520, maxGun:82, allowT:['heavy','enclosed'], ship:true, woodDeck:true, hull:{transom:0.05, bow:0.65, fine:1, sheer:1.8, flare:0.15}, layout:{turrets:[{u:0.8},{u:0.18, back:true}], bridge:{u:0.62, levels:5, w:0.45}, funnels:[{u:0.48}], masts:[{u:0.4, h:16}], plane:0.38, boats:4, aa:6, style:{bridge:'tower', funnel:'cap'}}},
  sh_super: {name:'Superbitevní loď', scale:1.5, desc:'Největší loď na moři. Tři věže s děly 460 mm a pagodový můstek.', W:19, L:112, H:6, clr:5.5, armor:[410,300,190], speed:10.5, turn:0.095, hp:950, mass:1300, maxGun:140, allowT:['heavy','enclosed'], ship:true, woodDeck:true, hull:{transom:0.06, bow:0.66, fine:1, sheer:2.6, flare:0.12}, layout:{turrets:[{u:0.82},{u:0.72, raised:true},{u:0.24, back:true}], bridge:{u:0.58, levels:7, w:0.4}, funnels:[{u:0.46, r:0.14, h:1.1}], masts:[{u:0.4, h:20}], plane:0.08, boats:6, aa:14, style:{bridge:'pagoda', funnel:'trunked'}}},
  sh_olympic:{name:'Trup zaoceánského parníku (třída Olympic)', scale:1.5, band:true, portholes:2, wireless:true, desc:'Obří civilní trup s rovnou přídí, oblou zádí, bílým pruhem a dvěma řadami okének. S palubami zaoceánského parníku a čtyřmi parníkovými komíny z něj složíš Olympic nebo Titanic.', W:14, L:130, H:7.5, clr:5, armor:[12,10,8], speed:11, turn:0.085, hp:950, mass:1000, maxGun:10, allowT:['shield','aa'], ship:true, civil:true, woodDeck:true, hull:{transom:0.04, bow:0.7, fine:1, sheer:1.2, flare:0.03, stem:'plumb', stern:'counter'}, layout:{turrets:[{u:0.9},{u:0.08, back:true}], bridge:{u:0.52, levels:4, l:0.55}, funnels:[{u:0.7},{u:0.6},{u:0.5},{u:0.4}], masts:[{u:0.84, h:24},{u:0.16, h:22}], style:{bridge:'liner', funnel:'liner'}}},
  sh_oldsteam:{name:'Starý osobní parník (1900)', scale:1.45, band:true, portholes:2, desc:'Menší parník z doby kolem roku 1900. Rovná příď, oblá záď a vysoký úzký komín.', W:10, L:70, H:4.6, clr:3.6, armor:[8,8,6], speed:8.5, turn:0.14, hp:430, mass:350, maxGun:8, allowT:['shield','aa'], ship:true, civil:true, woodDeck:true, hull:{transom:0.04, bow:0.68, fine:1, sheer:1.4, flare:0.03, stem:'plumb', stern:'counter'}, layout:{turrets:[{u:0.9},{u:0.08, back:true}], bridge:{u:0.52, levels:2, l:0.36}, funnels:[{u:0.5, r:0.075, h:1.3}], masts:[{u:0.83, h:17},{u:0.18, h:15}], style:{bridge:'oldliner', funnel:'steamer'}}},
  sh_oldcargo:{name:'Starý nákladní parník', scale:1.45, portholes:1, desc:'Klasický parník s nástavbou uprostřed, nákladními stěžni a jeřábky.', W:11, L:76, H:4, clr:4, armor:[8,8,6], speed:8, turn:0.13, hp:480, mass:400, maxGun:8, allowT:['shield','aa'], ship:true, civil:true, woodDeck:true, cargo:'derricks', hull:{transom:0.04, bow:0.7, fine:0.9, sheer:1.3, flare:0.03, stem:'plumb', stern:'counter'}, layout:{turrets:[{u:0.92},{u:0.07, back:true}], bridge:{u:0.5, levels:2, l:0.16}, funnels:[{u:0.45, r:0.08, h:1.2}], masts:[{u:0.76, h:14},{u:0.24, h:14}], style:{bridge:'oldliner', funnel:'steamer'}}},
  sh_predread:{name:'Pre-dreadnought (1900)', scale:1.45, portholes:1, desc:'Stará bitevní loď s klounem na přídi, dvěma těžkými věžemi, vysokými komíny a bojovými koši na stěžních.', W:14, L:84, H:4.2, clr:4.5, armor:[230,180,100], speed:9, turn:0.12, hp:560, mass:700, maxGun:85, allowT:['heavy','enclosed'], ship:true, woodDeck:true, hull:{transom:0.05, bow:0.7, fine:0.9, sheer:0.8, flare:0.02, stem:'ram'}, layout:{turrets:[{u:0.8},{u:0.2, back:true}], bridge:{u:0.68, levels:2}, funnels:[{u:0.52},{u:0.44}], masts:[{u:0.66, h:20, top:true},{u:0.32, h:18, top:true}], boats:4, aa:4, style:{bridge:'oldbridge', funnel:'steamer'}}},
  sh_armcr: {name:'Obrněný křižník (1905)', scale:1.45, portholes:1, desc:'Štíhlý starý křižník se čtyřmi komíny a klounem. Rychlejší než pre-dreadnought.', W:12, L:86, H:4.4, clr:4, armor:[150,120,60], speed:12, turn:0.15, hp:480, mass:500, maxGun:62, allowT:['heavy','enclosed'], ship:true, woodDeck:true, hull:{transom:0.05, bow:0.68, fine:1, sheer:0.9, flare:0.03, stem:'ram'}, layout:{turrets:[{u:0.83},{u:0.16, back:true}], bridge:{u:0.7, levels:2}, funnels:[{u:0.6},{u:0.53},{u:0.46},{u:0.39}], masts:[{u:0.7, h:20, top:true},{u:0.28, h:18}], boats:4, aa:4, style:{bridge:'oldbridge', funnel:'steamer'}}},
  sh_olddd: {name:'Starý torpédoborec (1910)', scale:1.4, desc:'Nízký štíhlý torpédoborec se třemi komíny, dvěma děly a torpédomety.', W:7, L:52, H:2.6, clr:2, armor:[8,8,6], speed:15, turn:0.28, hp:170, mass:80, maxGun:10, torps:4, allowT:['shield','aa'], ship:true, hull:{transom:0.05, bow:0.62, fine:1, sheer:1.0, flare:0.08, stem:'plumb'}, layout:{turrets:[{u:0.87},{u:0.12, back:true}], bridge:{u:0.78, levels:1}, funnels:[{u:0.62, r:0.08},{u:0.52, r:0.08},{u:0.42, r:0.08}], masts:[{u:0.76, h:9},{u:0.25, h:7}], style:{bridge:'oldbridge', funnel:'steamer'}}},
  sh_paddle:{name:'Kolesový parník', scale:1.45, band:true, portholes:1, desc:'Výletní parník s velkými bočními koly, jako na řekách a jezerech.', W:9, L:60, H:3, clr:1.6, armor:[5,5,5], speed:7, turn:0.2, hp:220, mass:100, maxGun:6, allowT:['shield','aa'], ship:true, civil:true, woodDeck:true, cargo:'paddles', hull:{transom:0.06, bow:0.65, fine:0.9, sheer:0.8, flare:0.05, stem:'plumb', stern:'counter'}, layout:{turrets:[{u:0.9}], bridge:{u:0.5, levels:1, l:0.3}, funnels:[{u:0.5, r:0.07, h:1.4}], masts:[{u:0.82, h:12},{u:0.2, h:10}], style:{bridge:'oldliner', funnel:'steamer'}}},
  sh_emigrant:{name:'Emigrantský parník (1890)', scale:1.45, band:true, portholes:2, desc:'Starý zaoceánský parník se dvěma komíny a čtyřmi stěžni na plachty.', W:12, L:100, H:5, clr:4.2, armor:[8,8,6], speed:8.5, turn:0.12, hp:520, mass:450, maxGun:8, allowT:['shield','aa'], ship:true, civil:true, woodDeck:true, hull:{transom:0.04, bow:0.7, fine:1, sheer:1.2, flare:0.03, stem:'plumb', stern:'counter'}, layout:{turrets:[{u:0.92},{u:0.07, back:true}], bridge:{u:0.55, levels:2, l:0.3}, funnels:[{u:0.56, r:0.075, h:1.3},{u:0.46, r:0.075, h:1.3}], masts:[{u:0.86, h:22},{u:0.72, h:20},{u:0.28, h:20},{u:0.14, h:18}], boats:4, style:{bridge:'oldliner', funnel:'steamer'}}},
  sh_container:{name:'Kontejnerová loď', scale:1.45, desc:'Dlouhá nákladní loď s barevnými kontejnery a nástavbou na zádi.', W:16, L:112, H:6, clr:5, armor:[10,10,8], speed:11, turn:0.09, hp:820, mass:900, maxGun:10, allowT:['shield','aa','enclosed'], ship:true, civil:true, cargo:'containers', hull:{transom:0.06, bow:0.74, fine:0.8, sheer:0.9, flare:0.05}, layout:{turrets:[{u:0.93}], bridge:{u:0.13, levels:6, w:0.85, l:0.06}, funnels:[{u:0.07}], masts:[], style:{bridge:'aft', funnel:'modern'}}},
  sh_tanker:{name:'Ropný tanker', scale:1.45, desc:'Široký a pomalý, s potrubím na palubě. Vydrží hodně, ale zatáčí ještě hůř.', W:17, L:116, H:4.5, clr:6, armor:[12,10,8], speed:9, turn:0.08, hp:980, mass:1000, maxGun:10, allowT:['shield','aa','enclosed'], ship:true, civil:true, cargo:'pipes', hull:{transom:0.06, bow:0.8, fine:0.6, sheer:0.7, flare:0.03}, layout:{turrets:[{u:0.93}], bridge:{u:0.12, levels:5, w:0.8, l:0.07}, funnels:[{u:0.06}], masts:[], style:{bridge:'aft', funnel:'modern'}}},
  sh_ferry: {name:'Trajekt', scale:1.45, portholes:1, desc:'Vysoká bílá nástavba s řadami oken po celé délce.', W:18, L:92, H:5, clr:4, armor:[8,8,6], speed:11, turn:0.12, hp:720, mass:700, maxGun:8, allowT:['shield','aa'], ship:true, civil:true, hull:{transom:0.15, bow:0.75, fine:0.8, sheer:0.8, flare:0.05}, layout:{turrets:[{u:0.92}], bridge:{u:0.5, levels:5, l:0.68}, funnels:[{u:0.28}], masts:[], style:{bridge:'ferry', funnel:'modern'}}},
  sh_trawler:{name:'Rybářský trawler', scale:1.35, desc:'Malá rybářská loď s kormidelnou a rámem na sítě na zádi.', W:7, L:28, H:2.6, clr:2.2, armor:[5,5,5], speed:7, turn:0.3, hp:110, mass:30, maxGun:4, allowT:['shield','aa'], ship:true, civil:true, hull:{transom:0.06, bow:0.6, fine:0.9, sheer:1.1, flare:0.15}, layout:{turrets:[{u:0.86}], bridge:{u:0.6, levels:2}, funnels:[{u:0.48, r:0.09}], masts:[{u:0.74, h:8}], style:{bridge:'trawler', funnel:'round'}}},
  sh_tug:   {name:'Remorkér', scale:1.35, desc:'Silný malý vlečný člun s pneumatikami po bocích. Hbitě zatáčí.', W:8, L:24, H:2.6, clr:2.4, armor:[8,8,8], speed:9, turn:0.45, hp:140, mass:40, maxGun:4, allowT:['shield','aa'], ship:true, civil:true, hull:{transom:0.1, bow:0.6, fine:0.7, sheer:0.9, flare:0.1}, layout:{turrets:[{u:0.86}], bridge:{u:0.58, levels:2}, funnels:[{u:0.42, r:0.13}], masts:[{u:0.62, h:6}], style:{bridge:'tug', funnel:'cap'}}},
  sh_clipper:{name:'Plachetnice (bark)', scale:1.45, portholes:1, desc:'Třístěžňová plachetnice s ráhnovými plachtami. Bez komína a bez motoru.', W:9, L:60, H:3.5, clr:3.5, armor:[5,5,5], speed:8, turn:0.17, hp:260, mass:120, maxGun:10, allowT:['shield'], ship:true, civil:true, woodDeck:true, hull:{transom:0.05, bow:0.7, fine:1, sheer:1.6, flare:0.1}, layout:{turrets:[{u:0.88},{u:0.12, back:true}], bridge:{u:0.2, levels:1}, funnels:[], masts:[], style:{bridge:'sails', funnel:'none'}}},
  sh_mines: {name:'Minolovka', scale:1.35, desc:'Malá dřevěná loď na hledání min s jedním dělem.', W:6, L:30, H:2.2, clr:1.6, armor:[5,5,5], speed:12, turn:0.35, hp:110, mass:25, maxGun:6, allowT:['shield','aa'], ship:true, woodDeck:true, hull:{transom:0.06, bow:0.6, fine:1, sheer:1.1, flare:0.15}, layout:{turrets:[{u:0.82}], bridge:{u:0.6, levels:2}, funnels:[{u:0.45, r:0.1}], masts:[{u:0.6, h:9}], boats:2}},
  sh_cruise:{name:'Výletní loď', scale:1.45, portholes:1, desc:'Moderní obří výletní loď s bílou nástavbou skoro po celé délce.', W:20, L:100, H:5, clr:4, armor:[10,8,6], speed:12, turn:0.1, hp:900, mass:900, maxGun:10, allowT:['shield','aa'], ship:true, civil:true, hull:{transom:0.12, bow:0.72, fine:0.9, sheer:0.8, flare:0.05}, layout:{turrets:[{u:0.93}], bridge:{u:0.5, levels:5, l:0.7}, funnels:[{u:0.25}], masts:[], style:{bridge:'ferry', funnel:'modern'}}},
  sh_yacht: {name:'Luxusní jachta', scale:1.35, desc:'Štíhlá rychlá jachta s nízkou moderní nástavbou.', W:7, L:34, H:2.6, clr:1.8, armor:[5,5,5], speed:20, turn:0.4, hp:120, mass:30, maxGun:4, allowT:['shield','aa'], ship:true, civil:true, hull:{transom:0.08, bow:0.6, fine:1.1, sheer:0.9, flare:0.2}, layout:{turrets:[{u:0.88}], bridge:{u:0.52, levels:2}, funnels:[], masts:[{u:0.5, h:6, radar:true}], style:{bridge:'low', funnel:'none'}}},
  sh_mon:   {name:'Monitor', scale:1.45, desc:'Plochá široká loď s jednou obří věží. Pomalý, ale děla jako bitevní loď.', W:17, L:46, H:2, clr:2.5, armor:[150,120,80], speed:7, turn:0.14, hp:420, mass:500, maxGun:95, allowT:['heavy'], ship:true, hull:{transom:0.1, bow:0.78, fine:0.45, sheer:0.4, flare:0.05}, layout:{turrets:[{u:0.72}], bridge:{u:0.45, levels:3, w:0.35, l:0.14}, funnels:[{u:0.33}], masts:[{u:0.45, h:18, tripod:true}], boats:2, aa:2}},
  wheeled10: {name:'Těžký kolový 10×10',      desc:'Obří kolový nosič s pořádným pancířem, ale v terénu neohrabaný.', W:3.2, L:7.6, H:1.4, clr:0.85, armor:[45,30,20], speed:17, turn:0.85, hp:150, mass:32, wheels:true, axles:5, maxGun:13}
};
const TURRETS = {
  box:      {name:'Svařovaná hranatá', desc:'Rovné pláty, svižné otáčení.',                 armorMul:1.0,  traverse:0.75, mass:5},
  round:    {name:'Litá kulatá',       desc:'Zaoblená litina, střely se od ní častěji odrazí.', armorMul:1.25, traverse:0.55, mass:7, rico:true},
  open:     {name:'Otevřená',          desc:'Lehká a nejrychlejší, shora ale bez krytí.',    armorMul:0.35, traverse:1.15, mass:2, openTop:true},
  pan:      {name:'Plochá „pánev“',    desc:'Nízká litá kopule, střely z ní často sklouznou. Uvnitř je těsno.', armorMul:1.45, traverse:0.45, mass:8, rico:true},
  hex:      {name:'Těžká šestiboká',   desc:'Tlusté svařované pláty, otáčí se pomalu jako mlýnské kolo.', armorMul:1.65, traverse:0.33, mass:12},
  osc:      {name:'Kyvná (oscilační)', desc:'Celý horní díl se kývá s kanónem. Lehká a rychlá, ale tenká.', armorMul:0.75, traverse:0.95, mass:4},
  rws:      {name:'Dálkově ovládaná lafeta', desc:'Posádka sedí v korbě, nahoře je jen malá lafeta. Skoro nic nevidí ani nevydrží.', armorMul:0.25, traverse:1.4, mass:1, rws:true},
  cone:     {name:'Malá kuželová',     desc:'Lehoučká dvoumístná věžička, vejde se i na nejmenší podvozky.', armorMul:0.9, traverse:1.0, mass:2},
  wedge:    {name:'Moderní klínová',   desc:'Kompozitní pancíř s klínovým čelem. Nejsilnější věž, ale těžká.', armorMul:1.9, traverse:0.7, mass:10},
  unmanned: {name:'Bezosádková věž',   desc:'Posádka sedí v korbě, věž je jen automat. Rychlá, ale slabě chráněná.', armorMul:0.8, traverse:1.2, mass:5, unmanned:true},
  spgopen:  {name:'Otevřená nástavba', desc:'Samohybka s otevřenou nástavbou. Odměr ±30°, shora bez krytí.', armorMul:0.5, traverse:0.6, mass:2, casemate:true, openTop:true, yawLimit:0.52},
  shield:   {name:'Štítová lafeta', desc:'Otevřené dělo se štítem na palubě. Lehké a rychlé.', armorMul:0.15, traverse:0.7, mass:1, openTop:true, ship:true},
  aa:       {name:'Protiletadlová vana', desc:'Kruhová otevřená vana pro rychlopalné zbraně a rakety.', armorMul:0.12, traverse:1.1, mass:1, openTop:true, ship:true},
  enclosed: {name:'Uzavřená věž', desc:'Lehce pancéřovaná věž torpédoborce nebo křižníku.', armorMul:0.5, traverse:0.3, mass:5, ship:true},
  dp:       {name:'Dvojúčelová věž', desc:'Zaoblená věž pro středně velká děla, střílí na lodě i letadla.', armorMul:0.4, traverse:0.5, mass:3, ship:true},
  heavy:    {name:'Pancéřová věž', desc:'Masivní věž bitevní lodi. Výborný pancíř, otáčí se velmi pomalu.', armorMul:1.1, traverse:0.1, mass:40, ship:true},
  ktiger:   {name:'Dlouhá zkosená (Königstiger)', desc:'Dlouhá věž se šikmým čelem a velkým výstupkem vzadu. Silná a prostorná.', armorMul:1.6, traverse:0.4, mass:11},
  saucer:   {name:'Nízká kulatá (T-72)', desc:'Placatá litá kopule. Hodně nízká a se silným čelem, uvnitř těsno.', armorMul:1.5, traverse:0.6, mass:8, rico:true},
  casemate: {name:'Kasemata',          desc:'Kanón v pevné nástavbě, silné čelo, odměr jen ±15°.', armorMul:1.5, traverse:0.5, mass:3, casemate:true}
};
const GUNS = {
  aa20:   {name:'Lodní PL čtyřče 4×20 mm', desc:'Čtyřhlavňový flak z lodní paluby. Obrovská kadence, malý průraz.', cal:20, pen:38, dmg:6, reload:0.09, clip:20, clipReload:5.5, v:600, mass:3, len:2.2, auto:true, barrels:[[-0.22,0.13],[0.22,0.13],[-0.22,-0.13],[0.22,-0.13]]},
  aa40:   {name:'Lodní PL kanón 2×40 mm', desc:'Dvojče Bofors z lodní paluby, zásobníky po 4 ranách na hlaveň.', cal:40, pen:68, dmg:12, reload:0.25, clip:8, clipReload:4.0, v:520, mass:4, len:2.8, auto:true, barrels:[[-0.2,0],[0.2,0]]},
  mg127:  {name:'Těžký kulomet 12,7 mm',  desc:'Pás po 50 nábojích. Lehké vozy prošije, tank jen poškrábe.', cal:12.7, pen:22, dmg:3, reload:0.08, clip:50, clipReload:6, v:800, mass:0.4, len:1.6, auto:true},
  ac30:   {name:'Automatický kanón 30 mm', desc:'Moderní kanón bojového vozidla pěchoty, dávky po 20 ranách.', cal:30, pen:75, dmg:9, reload:0.15, clip:20, clipReload:5, v:700, mass:1.8, len:2.6, auto:true},
  rr106:  {name:'Bezzákluzový 106 mm',     desc:'Lehoučká trubka bez zákluzu s kumulativní střelou. Průraz nezávisí na vzdálenosti.', cal:106, pen:120, dmg:45, reload:6, v:300, mass:0.5, len:3.4, heat:true},
  g37:    {name:'37 mm protitankový',     desc:'Malý rychlopalný kanón, pro tančík jako dělaný.',              cal:37,  pen:62,  dmg:18, reload:2.3,  v:560, mass:1.2, len:2.0},
  g57:    {name:'57 mm dlouhý',           desc:'Štíhlá hlaveň, rychlá střela, svižné nabíjení.',               cal:57,  pen:115, dmg:26, reload:4.2,  v:620, mass:2.5, len:3.6},
  g75:    {name:'75 mm krátký',           desc:'Krátká hlaveň, jednotný náboj, slabší průraz.',                cal:75,  pen:78,  dmg:34, reload:3.8,  v:330, mass:2.5, len:1.8},
  g75L:   {name:'75 mm dlouhý L/70',      desc:'Velmi dlouhá hlaveň, plochá dráha, průraz jako velký kanón.',  cal:75,  pen:180, dmg:38, reload:6.7,  v:680, mass:5,   len:5.0},
  g88:    {name:'88 mm protiletadlový',   desc:'Dlouhá hlaveň, plochá dráha, spolehlivý průraz.',              cal:88,  pen:155, dmg:44, reload:7.5,  v:560, mass:7,   len:4.6},
  naval:  {name:'Lodní 100 mm',           desc:'Kanón z torpédoborce, nejrychlejší střela.',                   cal:100, pen:175, dmg:52, reload:9.0,  v:620, mass:9,   len:5.2},
  naval120:{name:'Lodní dvojče 2×120 mm', desc:'Dvoukanónová lafeta z torpédoborce. Dvě rány hned po sobě, pak 22 s nabíjení.', cal:120, pen:200, dmg:60, reload:0.8, clip:2, clipReload:22, v:600, mass:20, len:5.4, barrels:[[-0.42,0],[0.42,0]]},
  g105:   {name:'Tankový 105 mm L7',      desc:'Legendární poválečný tankový kanón. Výborný průraz, rozumné nabíjení.', cal:105, pen:260, dmg:55, reload:7.5, v:720, mass:4.5, len:5.6},
  g120:   {name:'Tankový 120 mm hladký',  desc:'Moderní hladký kanón s podkaliberní střelou. Nejlepší průraz ze všech.', cal:120, pen:340, dmg:65, reload:8.5, v:780, mass:6.5, len:5.5},
  atgm:   {name:'Řízené střely (PTŘS)',    desc:'Dvě protitankové střely, které letí tam, kam míříš. Pomalé, ale prorazí skoro všechno.', cal:136, pen:420, dmg:70, reload:1.0, clip:2, clipReload:15, v:190, mass:1.5, len:1.4, missile:true, heat:true, barrels:[[-0.17,0.12],[0.17,0.12]]},
  oer20:   {name:'Oerlikon 20 mm', desc:'Lehký lodní kanón na lafetě, zásobník 30 ran.', cal:20, pen:35, dmg:5, reload:0.1, clip:30, clipReload:5, v:650, mass:0.8, len:2.2, auto:true, shipOnly:true},
  aa40q:   {name:'Bofors 4×40 mm', desc:'Čtyřhlavňový protiletadlový kanón, zásobníky po 16 ranách.', cal:40, pen:68, dmg:12, reload:0.12, clip:16, clipReload:5, v:520, mass:11, len:2.8, auto:true, nb:4, shipOnly:true},
  ship76:  {name:'Rychlopalný 76 mm', desc:'Moderní automatický lodní kanón, dávky po 6 ranách.', cal:76, pen:95, dmg:24, reload:1.0, clip:6, clipReload:6, v:700, mass:7, len:4.6, shipOnly:true},
  ship57:  {name:'Bofors 57 mm', desc:'Moderní rychlopalný kanón, zásobník 10 ran.', cal:57, pen:80, dmg:16, reload:0.4, clip:10, clipReload:5, v:1000, mass:6, len:3.8, auto:true, shipOnly:true},
  ship100t:{name:'Lodní 100 mm dvojče', desc:'Dvojkanónová věž na lodě i letadla.', cal:100, pen:150, dmg:44, reload:0.5, clip:2, clipReload:6, v:880, mass:14, len:5.5, nb:2, shipOnly:true},
  ship114: {name:'Lodní 114 mm', desc:'Jednohlavňové dělo fregat a torpédoborců.', cal:114, pen:150, dmg:48, reload:4.5, v:700, mass:10, len:5.3, shipOnly:true},
  ship127: {name:'Lodní 127 mm dvojče', desc:'Klasická dvojkanónová věž torpédoborců.', cal:127, pen:165, dmg:55, reload:0.5, clip:2, clipReload:7, v:720, mass:18, len:5, nb:2, shipOnly:true},
  ship152t:{name:'Lodní 152 mm trojče', desc:'Trojkanónová věž lehkého křižníku.', cal:152, pen:230, dmg:90, reload:0.4, clip:3, clipReload:12, v:760, mass:45, len:7.5, nb:3, shipOnly:true},
  ship203: {name:'Křižníkový 203 mm trojče', desc:'Tři těžká děla v jedné věži.', cal:203, pen:300, dmg:120, reload:0.45, clip:3, clipReload:16, v:760, mass:60, len:8.5, nb:3, shipOnly:true},
  ship283: {name:'Lodní 283 mm trojče', desc:'Děla bitevního křižníku, dlouhý dostřel.', cal:283, pen:400, dmg:160, reload:0.5, clip:3, clipReload:22, v:780, mass:80, len:10, nb:3, shipOnly:true},
  ship381: {name:'Bitevní 381 mm dvojče', desc:'Dvě obří děla bitevní lodi. Strašlivý průraz.', cal:381, pen:560, dmg:240, reload:0.6, clip:2, clipReload:28, v:760, mass:90, len:12, nb:2, shipOnly:true},
  ship406: {name:'Bitevní 406 mm trojče', desc:'Největší lodní děla. Jedna salva rozhoduje bitvu.', cal:406, pen:650, dmg:280, reload:0.6, clip:3, clipReload:32, v:780, mass:108, len:13, nb:3, shipOnly:true},
  ship130: {name:'Lodní 130 mm dvojče', desc:'Dvojče sovětských a německých torpédoborců.', cal:130, pen:175, dmg:58, reload:0.5, clip:2, clipReload:8, v:730, mass:20, len:5.4, nb:2, shipOnly:true},
  ship305q:{name:'Lodní 305 mm čtyřče', desc:'Čtyři těžká děla v jedné věži, obrovská salva.', cal:305, pen:480, dmg:200, reload:0.5, clip:4, clipReload:30, v:770, mass:105, len:11, nb:4, shipOnly:true},
  ship460: {name:'Bitevní 460 mm trojče', desc:'Obří děla superbitevní lodi. Nic jim neodolá.', cal:460, pen:760, dmg:340, reload:0.7, clip:3, clipReload:38, v:780, mass:135, len:14, nb:3, shipOnly:true},
  ciws:    {name:'Rotační kanón 20 mm (CIWS)', desc:'Šestihlavňový automat s radarovou kopulí. Obrovská kadence.', cal:20, pen:40, dmg:4, reload:0.03, clip:60, clipReload:6, v:900, mass:2, len:1.8, auto:true, shipOnly:true, barrels:[[0,0.09],[0.078,0.045],[0.078,-0.045],[0,-0.09],[-0.078,-0.045],[-0.078,0.045]]},
  ssm:     {name:'Protilodní řízené střely 4×', desc:'Čtyři kontejnery s raketami, které letí tam, kam míříš. Zničující, ale dlouho se nabíjí.', cal:350, pen:600, dmg:200, reload:1.2, clip:4, clipReload:40, v:260, mass:6, len:4, missile:true, heat:true, shipOnly:true, barrels:[[-0.4,0.35],[0.4,0.35],[-0.4,-0.35],[0.4,-0.35]]},
  torp2:   {name:'Torpédomet 2×533 mm', desc:'Dvě torpédové trubky na otočné lafetě.', cal:533, pen:999, dmg:170, reload:0.8, clip:2, clipReload:24, v:28, mass:1.5, len:3, nb:2, torpedo:true, shipOnly:true},
  torpedo: {name:'Torpédomet 4×533 mm', desc:'Čtyři torpéda, která plují po hladině rovně, kam je namíříš. Pomalá, ale smrtící.', cal:533, pen:999, dmg:170, reload:0.8, clip:4, clipReload:32, v:28, mass:4, len:3, nb:4, torpedo:true, shipOnly:true},
  g76:    {name:'76 mm M1',               desc:'Dlouhý 76 mm, dobrá rovnováha průrazu a nabíjení.', cal:76, pen:140, dmg:36, reload:5.2, v:650, mass:3.5, len:4.0},
  g100:   {name:'100 mm D-10',            desc:'Tankový kanón s mohutnou ranou a slušným průrazem.', cal:100, pen:190, dmg:52, reload:8.5, v:620, mass:5.5, len:5.4},
  g125:   {name:'125 mm hladký s automatem', desc:'Automatický nabíječ, silná podkaliberní střela.', cal:125, pen:330, dmg:66, reload:7.5, v:760, mass:7, len:6.0},
  g128:   {name:'128 mm',                 desc:'Dělený náboj (střela a nábojka zvlášť), prorazí skoro cokoli.', cal:128, pen:215, dmg:64, reload:16,  v:540, mass:12,  len:5.6},
  h152:   {name:'152 mm houfnice',        desc:'Těžký dělený náboj, oblouková dráha, ničí i bez průrazu.',     cal:152, pen:95,  dmg:85, reload:20,   v:270, mass:13,  len:3.2, he:true},
  g183:   {name:'183 mm (HESH)',          desc:'Obří kanón s plastickou trhavinou. Jedna rána obvykle stačí, nabíjí se půl minuty.', cal:183, pen:150, dmg:130, reload:30, v:420, mass:18, len:6.2, he:true},
  rocket: {name:'Raketomet 8×132 mm',     desc:'Kaťuše na podvozku. Salva osmi raket po oblouku, pak 28 s nabíjení.', cal:132, pen:60, dmg:70, reload:0.35, clip:8, clipReload:28, v:170, mass:5, len:4.4, he:true, rocket:true}
};
for (const k in GUNS){
  const g = GUNS[k]; g.key = k;
  if (!g.barrels && g.nb){ const sp = g.torpedo ? 0.62 : g.auto ? 0.42 : 0.35 + g.cal*0.0048; g.barrels = [...Array(g.nb)].map((_, i) => [(i - (g.nb-1)/2)*sp, 0]); }
  if (!g.barrels) g.barrels = [[0,0]];
}
const BRIDGES = {auto:['Podle trupu','Typický můstek pro zvolený trup.'], oldbridge:['Starý otevřený můstek','Dřevěná kormidelna a nad ní otevřený můstek na sloupcích s plátěnými zástěnami a světlomety.'], oldliner:['Stará nástavba parníku','Nástavba z doby kolem roku 1900: salony s okny, otevřená promenáda, kormidelna a větráky.'], liner:['Paluby zaoceánského parníku','Dlouhá bílá nástavba v patrech, okna a řady záchranných člunů.'], aft:['Záďová nástavba','Vysoký bílý blok na zádi jako na tankerech a kontejnerových lodích.'], ferry:['Trajektová nástavba','Vysoká bílá nástavba s okny po celé délce lodi.'], trawler:['Kormidelna trawleru','Malá kormidelna a rám na sítě na zádi.'], tug:['Kormidelna remorkéru','Vysoká kormidelna a pneumatiky po bocích.'], sails:['Plachty a stěžně','Tři stěžně s ráhnovými plachtami místo nástavby.'], classic:['Stupňovitý můstek','Klasická nástavba po patrech s okny a křídly.'], tower:['Věžový můstek','Vysoká válcová věž s plošinami, jako na bitevních lodích.'], pagoda:['Pagoda','Vysoká rozeklaná nástavba s mnoha plošinami.'], modern:['Moderní nástavba','Šikmé stěny a pyramidový stěžeň s radary.'], low:['Nízká kabina','Malá kormidelna s otevřeným můstkem.'], box:['Obchodní nástavba','Široký bílý blok s řadami oken.']};
const FUNNELS = {auto:['Podle trupu','Typické komíny pro zvolený trup.'], steamer:['Komín starého parníku','Vysoký úzký béžový komín s černým lemem.'], liner:['Čtyři parníkové','Béžové komíny s černým lemem jako na Olympicu. Z posledního se nekouří, je jen na ozdobu.'], round:['Kulatý šikmý','Oválné komíny skloněné dozadu.'], cap:['S čepicí','Komín s krycí deskou proti kouři.'], tall:['Tři vysoké','Tři úzké vysoké komíny jako na starých lodích.'], trunked:['Zalomený','Jeden mohutný komín zahnutý dozadu.'], modern:['Moderní hranatý','Šikmý blok s výfuky.'], none:['Bez komína','Jen malé výfuky na palubě.']};
for (const k in CHASSIS) if (CHASSIS[k].layout) CHASSIS[k].nT = CHASSIS[k].layout.turrets.length;
const SHIP_GUNS = ['mg127','oer20','ciws','aa40','aa40q','ship57','ship76','naval','ship100t','ship114','ship127','ship130','ship152t','ship203','ship283','ship305q','ship381','ship406','ship460','ssm','torp2','torpedo','rocket'];
let kind = 'tank';
const kindKeys = (obj, ship) => Object.keys(obj).filter(k => !!obj[k].ship === ship);
const ARMORS = {
  light: {name:'Lehké',      mul:0.75, speedMul:1.12, hpMul:0.9,  massMul:0.85},
  std:   {name:'Standardní', mul:1,    speedMul:1,    hpMul:1,    massMul:1},
  heavy: {name:'Zesílené',   mul:1.4,  speedMul:0.8,  hpMul:1.15, massMul:1.3}
};
const ROLES = {
  ridic:   {name:'Řidič',   ins:'řidič',   short:'Ř', color:'#3f7fc4', need:true},
  strelec: {name:'Střelec', ins:'střelec', short:'S', color:'#b8432f', need:true},
  nabijec: {name:'Nabíječ', ins:'nabíječ', short:'N', color:'#c98a1e', need:true},
  velitel: {name:'Velitel', ins:'velitel', short:'V', color:'#5e8a3a', need:false}
};
const MODS = {
  munice: {name:'Munice', ins:'munice', short:'M', color:'#8a5a2b', need:true, mod:true},
  motor:  {name:'Motor',  ins:'motor',  short:'Mo', color:'#4d545c', need:true, mod:true}
};
const SLOTDEF = k => ROLES[k] || MODS[k];
const slotGet = (d, k) => ROLES[k] ? d.crew[k] : (d.mods || {})[k];
function slotSet(d, k, v){ if (ROLES[k]) d.crew[k] = v; else { d.mods = d.mods || {}; d.mods[k] = v; } }
function slotWho(d, col, row){
  for (const k in ROLES){ const s = d.crew && d.crew[k]; if (s && s[0]===col && s[1]===row) return k; }
  for (const k in MODS){ const s = d.mods && d.mods[k]; if (s && s[0]===col && s[1]===row) return k; }
  return null;
}
// doplní chybějícího řidiče, střelce a nabíječe na volná místa a pak munici a motor
function autoReady(d){
  if (isPlane(d) || (CHASSIS[d.chassis] && CHASSIS[d.chassis].ship)) return;
  d.crew = d.crew || {};
  const pref = {ridic:[[0,0],[1,0],[2,0]], strelec:[[2,2],[1,1],[2,1],[0,1]], nabijec:[[0,2],[1,2],[0,1],[2,1]]};
  const taken = (c, r) => slotWho(d, c, r) || Object.values(d.mods || {}).some(m => m && m[0] === c && m[1] === r);
  for (const k of ['ridic','strelec','nabijec']){
    if (d.crew[k]) continue;
    let cell = pref[k].find(([c, r]) => !taken(c, r));
    if (!cell) for (let r=0; r<4 && !cell; r++) for (let c=0;c<3 && !cell;c++) if (!taken(c, r)) cell = [c, r];
    d.crew[k] = cell ? [cell[0], cell[1]] : null;
  }
  autoMods(d);
  if (crewIssue && crewIssue(d.chassis, d.crew)) d.crew.velitel = null;
}
function autoMods(d){
  d.mods = d.mods || {};
  const free = (c, r) => !slotWho(d, c, r);
  const pref = {motor:[[1,3],[0,3],[2,3],[1,2],[0,2],[2,2]], munice:[[1,2],[0,2],[2,2],[0,1],[2,1],[1,1],[0,3],[2,3]]};
  for (const k in MODS){
    if (d.mods[k]) continue;
    let cell = pref[k].find(([c, r]) => free(c, r));
    if (!cell) for (let r=3; r>=0 && !cell; r--) for (let c=0;c<3 && !cell;c++) if (free(c, r)) cell = [c, r];
    d.mods[k] = cell ? [cell[0], cell[1]] : null;
  }
}
const COLORS = ['#5d6442','#3f4a32','#6f7a3c','#8b8f6a','#1f3d2b','#7d7a5a','#a8935f','#c2b280','#5c4a36','#7a5a3c','#6b6a62','#4f5a63','#b8b8b0','#d9d6cc','#2e2f2b','#4a5a6a','#2f3b52','#2e6f8e','#8a3b2e','#7f2f2f','#d47a2a','#c9a227','#6e5d8a','#e07fb0'];
const PATTERNS = {none:'Žádný', stripes:'Pruhy', spots:'Skvrny', digital:'Digitál', tiger:'Tygří', splinter:'Tříštivý', streaks:'Šmouhy', dots:'Tečky', hex:'Šestiúhelníky'};
const SYMBOLS = {none:'Bez znaku', balken:'Německý kříž', redstar:'Rudá hvězda', star:'Bílá hvězda', hammer:'Srp a kladivo', latin:'Křesťanský kříž', ortho:'Pravoslavný kříž', crescent:'Půlměsíc', david:'Davidova hvězda'};
const MICRO_FLAGS = ['liberland','sealand','rhod','li','mc','sm','va','ad','mt','lu','pmr','ncy','sol','chr','mol','seb'];
const FLAGS = ['🇨🇿','🇸🇰','🇩🇪','🇦🇹','🇵🇱','🇭🇺','🇺🇦','🇷🇺','🇺🇸','🇬🇧','🇫🇷','🇮🇹','🇫🇮','🇸🇪','🇯🇵','🇨🇳','🇮🇱','🇹🇷','es','pt','nl','be','ie','ch','no','dk','is','ee','lv','lt','by','ro','bg','rs','hr','si','gr','ge','ca','mx','br','ar','in','kr','au','dereich','rusemp','csa','su','ah','austemp','prussia','itk','yu','ddr','rsun','svn','texas','burg', ...MICRO_FLAGS];
const FLAG_NAMES = {'🇨🇿':'Česko','🇸🇰':'Slovensko','🇩🇪':'Německo','🇦🇹':'Rakousko','🇵🇱':'Polsko','🇭🇺':'Maďarsko','🇺🇦':'Ukrajina','🇷🇺':'Rusko','🇺🇸':'USA','🇬🇧':'Velká Británie','🇫🇷':'Francie','🇮🇹':'Itálie','🇫🇮':'Finsko','🇸🇪':'Švédsko','🇯🇵':'Japonsko','🇨🇳':'Čína','🇮🇱':'Izrael','🇹🇷':'Turecko', es:'Španělsko', pt:'Portugalsko', nl:'Nizozemsko', be:'Belgie', ie:'Irsko', ch:'Švýcarsko', no:'Norsko', dk:'Dánsko', is:'Island', ee:'Estonsko', lv:'Lotyšsko', lt:'Litva', by:'Bělorusko', ro:'Rumunsko', bg:'Bulharsko', rs:'Srbsko', hr:'Chorvatsko', si:'Slovinsko', gr:'Řecko', ge:'Gruzie', ca:'Kanada', mx:'Mexiko', br:'Brazílie', ar:'Argentina', in:'Indie', kr:'Jižní Korea', au:'Austrálie', su:'Sovětský svaz', ah:'Rakousko-Uhersko', austemp:'Rakouské císařství', prussia:'Prusko', itk:'Italské království', yu:'Jugoslávie', ddr:'NDR', rsun:'Japonské císařství (vojenská)', svn:'Jižní Vietnam', texas:'Texaská republika', burg:'Burgundský kříž (Španělské impérium)', dereich:'Německá říše', rusemp:'Ruské impérium', csa:'Bojová vlajka Konfederace', liberland:'Liberland', sealand:'Sealand', rhod:'Rhodésie (1968–1979)', li:'Lichtenštejnsko', mc:'Monako', sm:'San Marino', va:'Vatikán', ad:'Andorra', mt:'Malta', lu:'Lucembursko', pmr:'Podněstří', ncy:'Severní Kypr', sol:'Somaliland', chr:'Christiania', mol:'Molossia', seb:'Seborga'};
const decalName = k => SYMBOLS[k] || (k === 'csa' ? FLAG_NAMES[k] : 'Vlajka ' + (FLAG_NAMES[k] || ''));
function hammerSickle(x, col){
  x.save(); x.fillStyle = col; x.strokeStyle = col; x.lineCap = 'round';
  const A0 = 0.72*Math.PI, A1 = -0.86*Math.PI;
  x.beginPath(); x.arc(68,56,40,A0,A1,true); x.arc(63,60,30,A1+0.12,A0-0.05,false); x.closePath(); x.fill();
  x.lineWidth = 11; x.beginPath(); x.moveTo(44,90); x.lineTo(26,110); x.stroke();
  x.lineWidth = 10; x.beginPath(); x.moveTo(44,44); x.lineTo(102,104); x.stroke();
  x.translate(38,38); x.rotate(-Math.PI/4); x.fillRect(-24,-10,48,20); x.restore();
}
function drawFlag(x, key){
  const X = 8, Y = 29, W = 112, H = 70, sq = key === 'va';
  const fx = sq ? 22 : X, fy = sq ? 22 : Y, fw = sq ? 84 : W, fh = sq ? 84 : H;
  x.save(); x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = 4; x.fillStyle = '#000'; x.fillRect(fx, fy, fw, fh); x.restore();
  x.save(); x.beginPath(); x.rect(fx, fy, fw, fh); x.clip();
  const hs = cols => cols.forEach((c, i) => { x.fillStyle = c; x.fillRect(fx, fy + fh*i/cols.length, fw, fh/cols.length + 0.5); });
  const vs = cols => cols.forEach((c, i) => { x.fillStyle = c; x.fillRect(fx + fw*i/cols.length, fy, fw/cols.length + 0.5, fh); });
  const star = (cx, cy, R, r, rot = 0) => { x.beginPath(); for (let i=0;i<10;i++){ const a = -Math.PI/2 + rot + i*Math.PI/5, rr = i%2 ? r : R; x.lineTo(cx+Math.cos(a)*rr, cy+Math.sin(a)*rr); } x.closePath(); x.fill(); };
  const nordic = (bg, cr, inner) => { x.fillStyle = bg; x.fillRect(fx, fy, fw, fh); x.fillStyle = cr; x.fillRect(fx + fw*0.28, fy, fh*0.24, fh); x.fillRect(fx, fy + fh*0.38, fw, fh*0.24); if (inner){ x.fillStyle = inner; x.fillRect(fx + fw*0.28 + fh*0.06, fy, fh*0.12, fh); x.fillRect(fx, fy + fh*0.44, fw, fh*0.12); } };
  const W_ = '#f6f4ee', R_ = '#d1262b', B_ = '#11457e';
  const unionJack = (ux, uy, uw, uh) => { x.save(); x.beginPath(); x.rect(ux, uy, uw, uh); x.clip(); x.fillStyle = '#012169'; x.fillRect(ux, uy, uw, uh);
    const dg = (w, c) => { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.moveTo(ux, uy); x.lineTo(ux+uw, uy+uh); x.moveTo(ux+uw, uy); x.lineTo(ux, uy+uh); x.stroke(); };
    dg(uh*0.2, W_); dg(uh*0.07, '#c8102e'); x.fillStyle = W_; x.fillRect(ux+uw/2-uh*0.17, uy, uh*0.34, uh); x.fillRect(ux, uy+uh/2-uh*0.17, uw, uh*0.34);
    x.fillStyle = '#c8102e'; x.fillRect(ux+uw/2-uh*0.1, uy, uh*0.2, uh); x.fillRect(ux, uy+uh/2-uh*0.1, uw, uh*0.2); x.restore(); };
  const hsw = (cols, ws) => { let t = ws.reduce((a, b) => a + b, 0), y0 = fy; cols.forEach((c, i) => { const hh = fh*ws[i]/t; x.fillStyle = c; x.fillRect(fx, y0, fw, hh + 0.5); y0 += hh; }); };
  const crossC = (cx, cy, a, b, c) => { x.fillStyle = c; x.fillRect(cx - a/2, cy - b/2, a, b); x.fillRect(cx - b/2, cy - a/2, b, a); };
  const shieldAt = (cx, cy, w, h, fill) => { x.fillStyle = fill; x.beginPath(); x.moveTo(cx-w/2, cy-h/2); x.lineTo(cx+w/2, cy-h/2); x.lineTo(cx+w/2, cy); x.quadraticCurveTo(cx+w/2, cy+h/2, cx, cy+h/2); x.quadraticCurveTo(cx-w/2, cy+h/2, cx-w/2, cy); x.closePath(); x.fill(); };
  const crown = (cx, cy, w) => { x.fillStyle = '#e0b030'; x.beginPath(); x.moveTo(cx-w/2, cy); x.lineTo(cx-w/2, cy-w*0.35); x.lineTo(cx-w*0.25, cy-w*0.15); x.lineTo(cx, cy-w*0.45); x.lineTo(cx+w*0.25, cy-w*0.15); x.lineTo(cx+w/2, cy-w*0.35); x.lineTo(cx+w/2, cy); x.closePath(); x.fill(); x.beginPath(); x.arc(cx, cy-w*0.5, w*0.08, 0, Math.PI*2); x.fill(); };
  const eagle2 = (cx, cy, s, col) => { x.fillStyle = col; x.beginPath();
    const P = [[0,-0.55],[0.12,-0.75],[0.2,-0.95],[0.32,-0.88],[0.26,-0.7],[0.2,-0.5],[0.45,-0.75],[0.75,-0.8],[0.95,-0.55],[0.85,-0.45],[0.95,-0.3],[0.8,-0.2],[0.88,-0.05],[0.6,0.05],[0.3,0.15],[0.35,0.45],[0.55,0.7],[0.25,0.6],[0.1,0.85],[0,0.6],[-0.1,0.85],[-0.25,0.6],[-0.55,0.7],[-0.35,0.45],[-0.3,0.15],[-0.6,0.05],[-0.88,-0.05],[-0.8,-0.2],[-0.95,-0.3],[-0.85,-0.45],[-0.95,-0.55],[-0.75,-0.8],[-0.45,-0.75],[-0.2,-0.5],[-0.26,-0.7],[-0.32,-0.88],[-0.2,-0.95],[-0.12,-0.75]];
    P.forEach(([a, b]) => x.lineTo(cx + a*s, cy + b*s)); x.closePath(); x.fill(); };
  const MAPLE = [[0,-1],[0.12,-0.75],[0.3,-0.82],[0.25,-0.4],[0.5,-0.6],[0.45,-0.45],[0.9,-0.5],[0.8,-0.3],[0.95,-0.2],[0.55,0.15],[0.62,0.32],[0.08,0.25],[0.1,0.7],[-0.1,0.7],[-0.08,0.25],[-0.62,0.32],[-0.55,0.15],[-0.95,-0.2],[-0.8,-0.3],[-0.9,-0.5],[-0.45,-0.45],[-0.5,-0.6],[-0.25,-0.4],[-0.3,-0.82],[-0.12,-0.75]];
  switch (key){
    case '🇨🇿': hs([W_, R_]); x.fillStyle = B_; x.beginPath(); x.moveTo(fx, fy); x.lineTo(fx + fw*0.5, fy + fh/2); x.lineTo(fx, fy + fh); x.fill(); break;
    case '🇸🇰': {
      hs([W_, '#0b4ea2', '#ee1c25']);
      const sx = fx + fw*0.18, sy = fy + fh*0.2, sw = fw*0.26, sh = fh*0.62;
      x.fillStyle = W_; x.beginPath(); x.moveTo(sx-2, sy-2); x.lineTo(sx+sw+2, sy-2); x.lineTo(sx+sw+2, sy+sh*0.6); x.quadraticCurveTo(sx+sw/2, sy+sh+4, sx-2, sy+sh*0.6); x.fill();
      x.fillStyle = '#ee1c25'; x.beginPath(); x.moveTo(sx, sy); x.lineTo(sx+sw, sy); x.lineTo(sx+sw, sy+sh*0.6); x.quadraticCurveTo(sx+sw/2, sy+sh+1, sx, sy+sh*0.6); x.fill();
      x.fillStyle = W_; x.fillRect(sx+sw*0.43, sy+sh*0.1, sw*0.14, sh*0.62); x.fillRect(sx+sw*0.22, sy+sh*0.22, sw*0.56, sh*0.09); x.fillRect(sx+sw*0.14, sy+sh*0.4, sw*0.72, sh*0.1);
      x.fillStyle = '#0b4ea2'; x.beginPath(); x.arc(sx+sw/2, sy+sh*0.92, sw*0.32, Math.PI, 0); x.fill();
      break; }
    case '🇩🇪': hs(['#111', '#dd0000', '#ffce00']); break;
    case '🇦🇹': hs(['#c8102e', W_, '#c8102e']); break;
    case '🇵🇱': hs([W_, '#dc143c']); break;
    case '🇭🇺': hs(['#ce2939', W_, '#477050']); break;
    case '🇺🇦': hs(['#0057b7', '#ffd700']); break;
    case '🇷🇺': hs([W_, '#0039a6', '#d52b1e']); break;
    case '🇺🇸': {
      for (let i=0;i<13;i++){ x.fillStyle = i%2 ? W_ : '#b22234'; x.fillRect(fx, fy + fh*i/13, fw, fh/13 + 0.5); }
      x.fillStyle = '#3c3b6e'; x.fillRect(fx, fy, fw*0.4, fh*7/13);
      x.fillStyle = W_; for (let r=0;r<9;r++) for (let c=0;c<(r%2 ? 5 : 6);c++) star(fx + fw*0.4*((c + (r%2 ? 1 : 0.5))/6), fy + fh*7/13*((r+0.7)/9.4), 1.7, 0.7);
      break; }
    case '🇬🇧': {
      x.fillStyle = '#012169'; x.fillRect(fx, fy, fw, fh);
      const diag = (w, c) => { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.moveTo(fx, fy); x.lineTo(fx+fw, fy+fh); x.moveTo(fx+fw, fy); x.lineTo(fx, fy+fh); x.stroke(); };
      diag(fh*0.2, W_); diag(fh*0.07, '#c8102e');
      x.fillStyle = W_; x.fillRect(fx + fw/2 - fh*0.17, fy, fh*0.34, fh); x.fillRect(fx, fy + fh/2 - fh*0.17, fw, fh*0.34);
      x.fillStyle = '#c8102e'; x.fillRect(fx + fw/2 - fh*0.1, fy, fh*0.2, fh); x.fillRect(fx, fy + fh/2 - fh*0.1, fw, fh*0.2);
      break; }
    case '🇫🇷': vs(['#0055a4', W_, '#ef4135']); break;
    case '🇮🇹': vs(['#009246', W_, '#ce2b37']); break;
    case '🇫🇮': nordic(W_, '#003580'); break;
    case '🇸🇪': nordic('#006aa7', '#fecc00'); break;
    case '🇯🇵': x.fillStyle = W_; x.fillRect(fx, fy, fw, fh); x.fillStyle = '#bc002d'; x.beginPath(); x.arc(fx + fw/2, fy + fh/2, fh*0.3, 0, Math.PI*2); x.fill(); break;
    case '🇨🇳': {
      x.fillStyle = '#de2910'; x.fillRect(fx, fy, fw, fh); x.fillStyle = '#ffde00';
      star(fx + fw*0.17, fy + fh*0.27, fh*0.15, fh*0.06);
      [[0.33,0.1],[0.4,0.2],[0.4,0.35],[0.33,0.45]].forEach(([a, b]) => star(fx + fw*a, fy + fh*b, fh*0.05, fh*0.02, 0.4));
      break; }
    case '🇮🇱': {
      x.fillStyle = W_; x.fillRect(fx, fy, fw, fh); x.fillStyle = '#0038b8'; x.fillRect(fx, fy + fh*0.1, fw, fh*0.15); x.fillRect(fx, fy + fh*0.75, fw, fh*0.15);
      x.strokeStyle = '#0038b8'; x.lineWidth = 3.2; x.lineJoin = 'round';
      for (const off of [-Math.PI/2, Math.PI/2]){ x.beginPath(); for (let i=0;i<3;i++){ const a = off + i*Math.PI*2/3; x.lineTo(fx + fw/2 + Math.cos(a)*fh*0.2, fy + fh/2 + Math.sin(a)*fh*0.2); } x.closePath(); x.stroke(); }
      break; }
    case '🇹🇷': {
      x.fillStyle = '#e30a17'; x.fillRect(fx, fy, fw, fh);
      x.fillStyle = W_; x.beginPath(); x.arc(fx + fw*0.37, fy + fh/2, fh*0.25, 0, Math.PI*2); x.fill();
      x.fillStyle = '#e30a17'; x.beginPath(); x.arc(fx + fw*0.41, fy + fh/2, fh*0.2, 0, Math.PI*2); x.fill();
      x.fillStyle = W_; star(fx + fw*0.6, fy + fh/2, fh*0.12, fh*0.05, -Math.PI/2*0.2);
      break; }

    case 'es': hsw(['#aa151b','#f1bf00','#aa151b'], [1,2,1]); shieldAt(fx+fw*0.3, fy+fh*0.5, fh*0.22, fh*0.3, '#aa151b'); x.fillStyle = '#f1bf00'; x.fillRect(fx+fw*0.3-fh*0.04, fy+fh*0.42, fh*0.08, fh*0.08); break;
    case 'pt': { x.fillStyle = '#046a38'; x.fillRect(fx, fy, fw*0.4, fh); x.fillStyle = '#da291c'; x.fillRect(fx+fw*0.4, fy, fw*0.6, fh); x.fillStyle = '#ffe900'; x.beginPath(); x.arc(fx+fw*0.4, fy+fh/2, fh*0.24, 0, Math.PI*2); x.fill(); shieldAt(fx+fw*0.4, fy+fh/2, fh*0.24, fh*0.28, W_); shieldAt(fx+fw*0.4, fy+fh/2, fh*0.18, fh*0.22, '#da291c'); shieldAt(fx+fw*0.4, fy+fh/2, fh*0.11, fh*0.15, W_); break; }
    case 'nl': hs(['#ae1c28', W_, '#21468b']); break;
    case 'be': vs(['#111', '#fdda24', '#ef3340']); break;
    case 'ie': vs(['#169b62', W_, '#ff883e']); break;
    case 'ch': x.fillStyle = '#da291c'; x.fillRect(fx, fy, fw, fh); crossC(fx+fw/2, fy+fh/2, fh*0.6, fh*0.2, W_); break;
    case 'no': nordic('#ba0c2f', W_, '#00205b'); break;
    case 'dk': nordic('#c8102e', W_); break;
    case 'is': nordic('#02529c', W_, '#dc1e35'); break;
    case 'ee': hs(['#0072ce', '#111', W_]); break;
    case 'lv': hsw(['#9e3039', W_, '#9e3039'], [2,1,2]); break;
    case 'lt': hs(['#fdb913', '#006a44', '#c1272d']); break;
    case 'by': { hsw(['#c8313e', '#4aa657'], [2,1]); x.fillStyle = W_; x.fillRect(fx, fy, fw*0.13, fh); x.fillStyle = '#c8313e'; for (let i=0;i<7;i++){ const cy = fy + fh*(i+0.5)/7, cx = fx + fw*0.065; x.beginPath(); x.moveTo(cx, cy-4); x.lineTo(cx+4, cy); x.lineTo(cx, cy+4); x.lineTo(cx-4, cy); x.fill(); } break; }
    case 'ro': vs(['#002b7f', '#fcd116', '#ce1126']); break;
    case 'bg': hs([W_, '#00966e', '#d62612']); break;
    case 'rs': { hs(['#c6363c', '#0c4076', W_]); const cx = fx+fw*0.32, cy = fy+fh*0.5; crown(cx, cy-fh*0.3, fh*0.22); shieldAt(cx, cy, fh*0.36, fh*0.46, '#c6363c'); x.strokeStyle = '#e0b030'; x.lineWidth = 0.8; x.beginPath(); x.moveTo(cx-fh*0.18, cy-fh*0.23); x.lineTo(cx+fh*0.18, cy-fh*0.23); x.lineTo(cx+fh*0.18, cy); x.quadraticCurveTo(cx+fh*0.18, cy+fh*0.23, cx, cy+fh*0.23); x.quadraticCurveTo(cx-fh*0.18, cy+fh*0.23, cx-fh*0.18, cy); x.closePath(); x.stroke(); eagle2(cx, cy-fh*0.01, fh*0.16, W_); shieldAt(cx, cy+fh*0.02, fh*0.1, fh*0.12, '#c6363c'); crossC(cx, cy+fh*0.015, fh*0.09, fh*0.022, W_); break; }
    case 'hr': { hs(['#ff0000', W_, '#171796']); const sw = fh*0.3, sx = fx+fw/2-sw/2, sy = fy+fh*0.26, c = sw/5; x.fillStyle = W_; x.fillRect(sx, sy, sw, sw*1.1); for (let i=0;i<5;i++) for (let j=0;j<5;j++) if ((i+j)%2 === 0){ x.fillStyle = '#ff0000'; x.fillRect(sx + i*c, sy + j*c, c, c); } x.strokeStyle = '#ff0000'; x.lineWidth = 1; x.strokeRect(sx, sy, sw, sw); break; }
    case 'si': hs([W_, '#0000ff', '#ff0000']); shieldAt(fx+fw*0.27, fy+fh*0.38, fh*0.24, fh*0.3, '#0000ff'); x.fillStyle = W_; x.beginPath(); x.moveTo(fx+fw*0.27-fh*0.09, fy+fh*0.48); x.lineTo(fx+fw*0.27, fy+fh*0.3); x.lineTo(fx+fw*0.27+fh*0.09, fy+fh*0.48); x.fill(); break;
    case 'gr': { for (let i=0;i<9;i++){ x.fillStyle = i%2 ? W_ : '#0d5eaf'; x.fillRect(fx, fy+fh*i/9, fw, fh/9+0.5); } const cs = fh*5/9; x.fillStyle = '#0d5eaf'; x.fillRect(fx, fy, cs, cs); crossC(fx+cs/2, fy+cs/2, cs, cs*0.2, W_); break; }
    case 'ge': { x.fillStyle = W_; x.fillRect(fx, fy, fw, fh); x.fillStyle = '#ff0000'; x.fillRect(fx+fw/2-fh*0.1, fy, fh*0.2, fh); x.fillRect(fx, fy+fh*0.4, fw, fh*0.2); for (const [a, b] of [[0.22,0.22],[0.78,0.22],[0.22,0.78],[0.78,0.78]]) crossC(fx+fw*a, fy+fh*b, fh*0.16, fh*0.05, '#ff0000'); break; }
    case 'ca': { vs(['#d52b1e', W_, W_, '#d52b1e']); x.fillStyle = '#d52b1e'; x.beginPath(); MAPLE.forEach(([a, b]) => x.lineTo(fx+fw/2 + a*fh*0.32, fy+fh*0.48 + b*fh*0.36)); x.closePath(); x.fill(); break; }
    case 'mx': { vs(['#006847', W_, '#ce1126']); x.fillStyle = '#8b5a2b'; x.beginPath(); x.ellipse(fx+fw/2, fy+fh/2, fh*0.12, fh*0.16, 0, 0, Math.PI*2); x.fill(); x.strokeStyle = '#2f7d32'; x.lineWidth = 2.5; x.beginPath(); x.arc(fx+fw/2, fy+fh/2+2, fh*0.18, 0.3, Math.PI-0.3); x.stroke(); break; }
    case 'br': { x.fillStyle = '#009c3b'; x.fillRect(fx, fy, fw, fh); x.fillStyle = '#ffdf00'; x.beginPath(); x.moveTo(fx+fw*0.08, fy+fh/2); x.lineTo(fx+fw/2, fy+fh*0.1); x.lineTo(fx+fw*0.92, fy+fh/2); x.lineTo(fx+fw/2, fy+fh*0.9); x.fill(); x.fillStyle = '#002776'; x.beginPath(); x.arc(fx+fw/2, fy+fh/2, fh*0.22, 0, Math.PI*2); x.fill(); x.strokeStyle = W_; x.lineWidth = 2.5; x.beginPath(); x.arc(fx+fw/2+fh*0.05, fy+fh*0.85, fh*0.42, Math.PI*1.32, Math.PI*1.62); x.stroke(); break; }
    case 'ar': { hs(['#74acdf', W_, '#74acdf']); x.fillStyle = '#f6b40e'; x.beginPath(); x.arc(fx+fw/2, fy+fh/2, fh*0.09, 0, Math.PI*2); x.fill(); x.strokeStyle = '#f6b40e'; x.lineWidth = 1.5; for (let i=0;i<16;i++){ const a = i*Math.PI/8; x.beginPath(); x.moveTo(fx+fw/2+Math.cos(a)*fh*0.1, fy+fh/2+Math.sin(a)*fh*0.1); x.lineTo(fx+fw/2+Math.cos(a)*fh*0.15, fy+fh/2+Math.sin(a)*fh*0.15); x.stroke(); } break; }
    case 'in': { hs(['#ff9933', W_, '#138808']); const cx = fx+fw/2, cy = fy+fh/2, r = fh*0.135; x.strokeStyle = '#06038d'; x.fillStyle = '#06038d'; x.lineWidth = 1.1; x.beginPath(); x.arc(cx, cy, r, 0, Math.PI*2); x.stroke(); x.lineWidth = 0.45; for (let i=0;i<24;i++){ const a = i*Math.PI/12; x.beginPath(); x.moveTo(cx+Math.cos(a)*r*0.2, cy+Math.sin(a)*r*0.2); x.lineTo(cx+Math.cos(a)*r*0.95, cy+Math.sin(a)*r*0.95); x.stroke(); x.beginPath(); x.arc(cx+Math.cos(a+Math.PI/24)*r*0.88, cy+Math.sin(a+Math.PI/24)*r*0.88, 0.45, 0, Math.PI*2); x.fill(); } x.beginPath(); x.arc(cx, cy, r*0.2, 0, Math.PI*2); x.fill(); break; }
    case 'kr': { x.fillStyle = W_; x.fillRect(fx, fy, fw, fh); const cx = fx+fw/2, cy = fy+fh/2, r = fh*0.25; x.save(); x.translate(cx, cy); x.rotate(0.59); x.fillStyle = '#cd2e3a'; x.beginPath(); x.arc(0, 0, r, Math.PI, 0); x.fill(); x.fillStyle = '#0047a0'; x.beginPath(); x.arc(0, 0, r, 0, Math.PI); x.fill(); x.fillStyle = '#cd2e3a'; x.beginPath(); x.arc(-r/2, 0, r/2, 0, Math.PI*2); x.fill(); x.fillStyle = '#0047a0'; x.beginPath(); x.arc(r/2, 0, r/2, 0, Math.PI*2); x.fill(); x.restore();
      x.fillStyle = '#111'; for (const [a, b, ang] of [[0.2,0.22,0.98],[0.8,0.22,-0.98],[0.2,0.78,-0.98],[0.8,0.78,0.98]]){ x.save(); x.translate(fx+fw*a, fy+fh*b); x.rotate(ang); for (let k=0;k<3;k++) x.fillRect(-7, -6 + k*4.5, 14, 3); x.restore(); } break; }
    case 'au': { x.fillStyle = '#012169'; x.fillRect(fx, fy, fw, fh); unionJack(fx, fy, fw/2, fh/2); x.fillStyle = W_; star(fx+fw*0.25, fy+fh*0.76, 6, 2.6); for (const [a, b] of [[0.75,0.18],[0.62,0.45],[0.86,0.4],[0.75,0.82],[0.8,0.58]]) star(fx+fw*a, fy+fh*b, 3.6, 1.5); break; }
    case 'su': { x.fillStyle = '#cc0000'; x.fillRect(fx, fy, fw, fh); x.save(); x.translate(fx+fw*0.07, fy+fh*0.24); x.scale(0.19, 0.19); hammerSickle(x, '#ffd700'); x.restore(); x.strokeStyle = '#ffd700'; x.lineWidth = 0.9; x.lineJoin = 'miter'; const sx = fx+fw*0.165, sy = fy+fh*0.13, R = 4.2, r = 1.7; x.beginPath(); for (let i=0;i<10;i++){ const a = -Math.PI/2 + i*Math.PI/5, rr = i%2 ? r : R; x.lineTo(sx+Math.cos(a)*rr, sy+Math.sin(a)*rr); } x.closePath(); x.stroke(); break; }
    case 'ah': { x.fillStyle = '#c8102e'; x.fillRect(fx, fy, fw, fh); x.fillStyle = W_; x.fillRect(fx, fy+fh/3, fw, fh/3); x.fillStyle = '#477050'; x.fillRect(fx+fw/2, fy+fh*2/3, fw/2, fh/3+1);
      const ay = fy+fh*0.53, sw = fh*0.22, sh = fh*0.27, ax = fx+fw*0.25, hx = fx+fw*0.75;
      crown(ax, ay-sh*0.55, sw*0.8); shieldAt(ax, ay, sw, sh, '#c8102e'); x.fillStyle = W_; x.fillRect(ax-sw/2, ay-sh*0.12, sw, sh*0.24);
      crown(hx, ay-sh*0.55, sw*0.8); shieldAt(hx, ay, sw, sh, W_); x.save(); x.beginPath(); x.moveTo(hx-sw/2, ay-sh/2); x.lineTo(hx+sw/2, ay-sh/2); x.lineTo(hx+sw/2, ay); x.quadraticCurveTo(hx+sw/2, ay+sh/2, hx, ay+sh/2); x.quadraticCurveTo(hx-sw/2, ay+sh/2, hx-sw/2, ay); x.closePath(); x.clip();
      for (let i=0;i<8;i++){ x.fillStyle = i%2 ? W_ : '#c8102e'; x.fillRect(hx-sw/2, ay-sh/2 + sh*i/8, sw/2, sh/8+0.3); }
      x.fillStyle = '#c8102e'; x.fillRect(hx, ay-sh/2, sw/2, sh); x.fillStyle = '#477050'; x.beginPath(); x.arc(hx+sw/4, ay+sh*0.42, sw*0.2, Math.PI, 0); x.fill();
      x.fillStyle = W_; x.fillRect(hx+sw/4-0.6, ay-sh*0.35, 1.2, sh*0.6); x.fillRect(hx+sw/4-sw*0.12, ay-sh*0.22, sw*0.24, 1.1); x.fillRect(hx+sw/4-sw*0.17, ay-sh*0.08, sw*0.34, 1.1); x.restore(); break; }
    case 'austemp': hs(['#111', '#ffd700']); break;
    case 'prussia': hs(['#111', W_]); break;
    case 'itk': vs(['#009246', W_, '#ce2b37']); shieldAt(fx+fw/2, fy+fh/2, fh*0.32, fh*0.4, '#0055a4'); shieldAt(fx+fw/2, fy+fh/2, fh*0.26, fh*0.34, '#ce2b37'); crossC(fx+fw/2, fy+fh*0.48, fh*0.26, fh*0.07, W_); break;
    case 'yu': hs(['#0035a0', W_, '#de0000']); x.fillStyle = '#ffd700'; star(fx+fw/2, fy+fh/2+1, fh*0.24, fh*0.1); x.fillStyle = '#de0000'; star(fx+fw/2, fy+fh/2+1, fh*0.19, fh*0.08); break;
    case 'ddr': { hs(['#111', '#dd0000', '#ffce00']); const cx = fx+fw/2, cy = fy+fh/2; x.strokeStyle = '#ffce00'; x.lineWidth = 3; x.beginPath(); x.arc(cx, cy, fh*0.2, 0, Math.PI*2); x.stroke(); x.fillStyle = '#ffce00'; x.fillRect(cx-1.5, cy-fh*0.12, 3, fh*0.22); x.fillRect(cx-fh*0.08, cy-fh*0.12, fh*0.16, 3); x.lineWidth = 2; x.beginPath(); x.moveTo(cx-fh*0.1, cy+fh*0.1); x.lineTo(cx, cy-fh*0.06); x.lineTo(cx+fh*0.1, cy+fh*0.1); x.stroke(); break; }
    case 'rsun': { x.fillStyle = W_; x.fillRect(fx, fy, fw, fh); const cx = fx+fw*0.42, cy = fy+fh/2; x.fillStyle = '#bc002d'; for (let i=0;i<16;i++){ const a = i*Math.PI/8, b = a + Math.PI/16; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx+Math.cos(a)*fw, cy+Math.sin(a)*fw); x.lineTo(cx+Math.cos(b)*fw, cy+Math.sin(b)*fw); x.fill(); } x.beginPath(); x.arc(cx, cy, fh*0.26, 0, Math.PI*2); x.fill(); break; }
    case 'svn': x.fillStyle = '#ffdf00'; x.fillRect(fx, fy, fw, fh); x.fillStyle = '#da251d'; for (let i=0;i<3;i++) x.fillRect(fx, fy + fh*(0.33 + i*0.13), fw, fh*0.07); break;
    case 'texas': { x.fillStyle = W_; x.fillRect(fx, fy, fw, fh/2); x.fillStyle = '#bf0a30'; x.fillRect(fx, fy+fh/2, fw, fh/2); x.fillStyle = '#002868'; x.fillRect(fx, fy, fw/3, fh); x.fillStyle = W_; star(fx+fw/6, fy+fh/2, fh*0.17, fh*0.07); break; }
    case 'burg': { x.fillStyle = W_; x.fillRect(fx, fy, fw, fh); x.strokeStyle = '#c60b1e'; x.lineWidth = 7; x.lineCap = 'butt'; for (const [a, b, c2, d2] of [[0.12,0.1,0.88,0.9],[0.88,0.1,0.12,0.9]]){ x.beginPath(); x.moveTo(fx+fw*a, fy+fh*b); x.lineTo(fx+fw*c2, fy+fh*d2); x.stroke(); for (let k=1;k<6;k++){ const t = k/6, px2 = fx+fw*(a+(c2-a)*t), py2 = fy+fh*(b+(d2-b)*t); x.fillStyle = '#c60b1e'; x.fillRect(px2-5, py2-2, 4, 4); x.fillRect(px2+1, py2-2, 4, 4); } } break; }
    /* ---------- mikrostáty a mikronárody ---------- */
    case 'liberland': {
      hsw(['#f6d31a', '#111', '#f6d31a'], [1, 1, 1]);
      const cx = fx + fw/2, cy = fy + fh/2, w = fh*0.46, h = fh*0.6;
      const sp = (k) => { const W2 = w/2 + k, H2 = h/2 + k; x.beginPath(); x.moveTo(cx-W2, cy-H2); x.lineTo(cx+W2, cy-H2); x.lineTo(cx+W2, cy+h*0.08); x.quadraticCurveTo(cx+W2, cy+H2*0.9, cx, cy+H2); x.quadraticCurveTo(cx-W2, cy+H2*0.9, cx-W2, cy+h*0.08); x.closePath(); };
      sp(1.6); x.fillStyle = '#f6d31a'; x.fill();           // žlutý lem, aby štít vystoupil z černého pruhu
      sp(0.6); x.fillStyle = '#111'; x.fill();
      x.save(); sp(0); x.clip();
      x.fillStyle = '#d4552b'; x.fillRect(cx-w/2, cy-h/2, w, h*0.36);                 // nebe se sluncem
      x.fillStyle = '#f7f4ea'; x.fillRect(cx-w/2, cy-h/2 + h*0.36, w, h*0.3);         // země
      x.fillStyle = '#2b5fae'; x.fillRect(cx-w/2, cy-h/2 + h*0.66, w, h*0.4);         // Dunaj
      x.strokeStyle = '#f7f4ea'; x.lineWidth = 0.9; for (const dy of [0.76, 0.88]){ x.beginPath(); for (let i=0;i<=12;i++){ const px = cx-w/2 + w*i/12; x.lineTo(px, cy-h/2 + h*dy + Math.sin(i*1.6)*0.9); } x.stroke(); }
      x.fillStyle = '#ffd93a'; x.beginPath(); x.arc(cx + w*0.24, cy - h*0.33, h*0.085, 0, Math.PI*2); x.fill();      // slunce
      x.fillStyle = '#6b4423'; x.fillRect(cx - w*0.05, cy - h*0.12, w*0.1, h*0.34);                                    // kmen
      x.fillStyle = '#3c8a2e'; for (const [a, b, r] of [[-0.12,-0.2,0.15],[0.1,-0.22,0.14],[0,-0.32,0.15],[-0.16,-0.08,0.11],[0.15,-0.09,0.11]]){ x.beginPath(); x.arc(cx + w*a, cy + h*b, h*r, 0, Math.PI*2); x.fill(); }
      x.fillStyle = '#d0202a'; for (const [a, b] of [[-0.14,-0.24],[0.12,-0.28],[0.02,-0.12],[-0.06,-0.36],[0.2,-0.12],[-0.2,-0.1]]){ x.beginPath(); x.arc(cx + w*a, cy + h*b, h*0.03, 0, Math.PI*2); x.fill(); }
      // černá holubice s bílým lemem letící vzhůru doprava
      // holubice s roztaženými křídly, letí šikmo vzhůru doprava
      x.save(); x.translate(cx + w*0.02, cy + h*0.12); x.rotate(-0.45); const u = w*0.5;
      const dove = () => {
        x.beginPath(); x.ellipse(0, 0, u*0.42, u*0.13, 0, 0, Math.PI*2);                                   // tělo
        x.moveTo(u*0.36, -u*0.02); x.arc(u*0.44, -u*0.05, u*0.1, 0, Math.PI*2);                            // hlava
        x.moveTo(u*0.53, -u*0.06); x.lineTo(u*0.66, -u*0.02); x.lineTo(u*0.53, 0);                         // zobák
        x.moveTo(-u*0.36, -u*0.04); x.lineTo(-u*0.72, -u*0.2); x.lineTo(-u*0.66, u*0.02); x.lineTo(-u*0.72, u*0.2); x.lineTo(-u*0.36, u*0.06);   // ocas
        x.moveTo(u*0.12, -u*0.08); x.quadraticCurveTo(-u*0.05, -u*0.55, -u*0.42, -u*0.78); x.quadraticCurveTo(-u*0.18, -u*0.42, -u*0.2, -u*0.06);  // přední křídlo
        x.moveTo(u*0.02, -u*0.08); x.quadraticCurveTo(u*0.2, -u*0.5, u*0.05, -u*0.82); x.quadraticCurveTo(-u*0.06, -u*0.4, -u*0.12, -u*0.06);    // zadní křídlo
      };
      dove(); x.strokeStyle = '#f7f4ea'; x.lineWidth = 1.4; x.lineJoin = 'round'; x.stroke(); x.fillStyle = '#111'; dove(); x.fill();
      x.fillStyle = '#f7f4ea'; x.beginPath(); x.arc(u*0.47, -u*0.08, u*0.025, 0, Math.PI*2); x.fill();
      x.restore();
      x.restore();
      sp(0); x.strokeStyle = '#111'; x.lineWidth = 0.8; x.stroke();
      break; }
    case 'sealand': {
      x.fillStyle = '#f7f6f2'; x.fillRect(fx, fy, fw, fh);
      x.fillStyle = '#d2232a'; x.beginPath(); x.moveTo(fx, fy); x.lineTo(fx + fw*0.97, fy); x.lineTo(fx, fy + fh*0.93); x.closePath(); x.fill();
      x.fillStyle = '#111'; x.beginPath(); x.moveTo(fx + fw, fy + fh); x.lineTo(fx + fw*0.32, fy + fh); x.lineTo(fx + fw, fy + fh*0.37); x.closePath(); x.fill();
      break; }
    case 'rhod': {
      const G = '#00663a', Wh = '#f7f6f0';
      vs([G, Wh, G]);
      const cx = fx + fw/2, cy = fy + fh*0.52, sw = fh*0.27, sh = fh*0.34;
      // nosiči: dvě antilopy koňské (tmavé, bílé tváře, zahnuté rohy)
      for (const s of [-1, 1]){
        x.save(); x.translate(cx + s*sw*0.78, cy + sh*0.02); x.scale(s, 1);
        x.fillStyle = '#3a2a1e';
        x.beginPath(); x.moveTo(-1.6, 9); x.lineTo(-2.4, -1); x.quadraticCurveTo(-2.8, -6, -1.6, -8.5); x.lineTo(0.8, -9.2); x.lineTo(1.6, -6); x.lineTo(0.4, -3); x.lineTo(1.4, 9); x.closePath(); x.fill();
        x.fillStyle = '#f2efe6'; x.beginPath(); x.moveTo(0.8, -9.2); x.lineTo(1.9, -6.2); x.lineTo(1.0, -5.6); x.closePath(); x.fill();
        x.strokeStyle = '#2a1d14'; x.lineWidth = 0.9; x.beginPath(); x.moveTo(-0.6, -9); x.quadraticCurveTo(-3.2, -14.5, -5.4, -12.8); x.stroke();
        x.restore();
      }
      // štít: v zeleném zlatý krumpáč, v bílé hlavě červený lev mezi dvěma bodláky
      x.save();
      x.beginPath(); x.moveTo(cx - sw/2, cy - sh/2); x.lineTo(cx + sw/2, cy - sh/2); x.lineTo(cx + sw/2, cy + sh*0.1); x.quadraticCurveTo(cx + sw/2, cy + sh*0.45, cx, cy + sh/2); x.quadraticCurveTo(cx - sw/2, cy + sh*0.45, cx - sw/2, cy + sh*0.1); x.closePath();
      x.fillStyle = '#1d7a3e'; x.fill(); x.clip();
      x.fillStyle = Wh; x.fillRect(cx - sw/2, cy - sh/2, sw, sh*0.33);
      x.fillStyle = '#c8202a'; x.beginPath(); x.ellipse(cx, cy - sh*0.34, sw*0.16, sh*0.06, 0, 0, Math.PI*2); x.fill(); x.beginPath(); x.arc(cx + sw*0.16, cy - sh*0.39, sh*0.045, 0, Math.PI*2); x.fill();
      x.fillRect(cx - sw*0.13, cy - sh*0.32, 0.7, sh*0.07); x.fillRect(cx + sw*0.08, cy - sh*0.32, 0.7, sh*0.07);
      for (const s of [-1, 1]){ x.fillStyle = '#7a3e8f'; x.beginPath(); x.arc(cx + s*sw*0.36, cy - sh*0.4, sh*0.04, 0, Math.PI*2); x.fill(); x.fillStyle = '#2e7d32'; x.fillRect(cx + s*sw*0.36 - 0.3, cy - sh*0.37, 0.6, sh*0.08); }
      x.strokeStyle = '#e0b030'; x.lineWidth = 1.1; x.lineCap = 'round';
      x.beginPath(); x.moveTo(cx, cy - sh*0.08); x.lineTo(cx, cy + sh*0.36); x.stroke();
      x.beginPath(); x.moveTo(cx - sw*0.3, cy - sh*0.02); x.quadraticCurveTo(cx, cy - sh*0.16, cx + sw*0.3, cy - sh*0.02); x.stroke();
      x.restore();
      x.strokeStyle = '#5a4a1e'; x.lineWidth = 0.5; x.beginPath(); x.moveTo(cx - sw/2, cy - sh/2); x.lineTo(cx + sw/2, cy - sh/2); x.lineTo(cx + sw/2, cy + sh*0.1); x.quadraticCurveTo(cx + sw/2, cy + sh*0.45, cx, cy + sh/2); x.quadraticCurveTo(cx - sw/2, cy + sh*0.45, cx - sw/2, cy + sh*0.1); x.closePath(); x.stroke();
      // klenot: točenice a zimbabwský pták
      x.fillStyle = '#1d7a3e'; x.fillRect(cx - sw*0.3, cy - sh*0.62, sw*0.6, sh*0.07); x.fillStyle = Wh; for (let i=0;i<3;i++) x.fillRect(cx - sw*0.3 + i*sw*0.2 + sw*0.1, cy - sh*0.62, sw*0.1, sh*0.07);
      x.fillStyle = '#8a6a3a'; x.beginPath(); x.moveTo(cx - 1.4, cy - sh*0.63); x.lineTo(cx - 1.2, cy - sh*0.8); x.lineTo(cx + 0.6, cy - sh*0.92); x.lineTo(cx + 2.4, cy - sh*0.9); x.lineTo(cx + 1.2, cy - sh*0.84); x.lineTo(cx + 1.4, cy - sh*0.63); x.closePath(); x.fill();
      // stuha s heslem
      x.fillStyle = '#e8d9a8'; x.fillRect(cx - sw*0.75, cy + sh*0.56, sw*1.5, sh*0.12); x.fillStyle = '#5a4a1e'; x.font = `bold ${Math.max(2.4, sh*0.09)}px serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('SIT NOMINE DIGNA', cx, cy + sh*0.62 + 0.2);
      break; }
    case 'li': {
      hs(['#002780', '#cf0921']);
      const cx = fx + fw*0.21, cy = fy + fh*0.27, w = fh*0.34, h = fh*0.32;
      x.fillStyle = '#ffce00'; x.strokeStyle = '#1a1a1a'; x.lineWidth = 0.75; x.lineJoin = 'round';
      x.beginPath(); x.moveTo(cx - w*0.5, cy + h*0.18); x.quadraticCurveTo(cx - w*0.52, cy - h*0.34, cx, cy - h*0.36); x.quadraticCurveTo(cx + w*0.52, cy - h*0.34, cx + w*0.5, cy + h*0.18); x.closePath(); x.fill(); x.stroke();
      x.beginPath(); x.moveTo(cx, cy - h*0.36); x.lineTo(cx, cy + h*0.18); x.moveTo(cx - w*0.27, cy - h*0.27); x.quadraticCurveTo(cx - w*0.3, cy, cx - w*0.28, cy + h*0.18); x.moveTo(cx + w*0.27, cy - h*0.27); x.quadraticCurveTo(cx + w*0.3, cy, cx + w*0.28, cy + h*0.18); x.stroke();
      x.beginPath(); x.rect(cx - w*0.55, cy + h*0.18, w*1.1, h*0.2); x.fill(); x.stroke();
      x.fillStyle = '#1a1a1a'; for (let i=-2;i<=2;i++){ x.beginPath(); x.arc(cx + i*w*0.21, cy + h*0.28, 0.6, 0, Math.PI*2); x.fill(); }
      for (let i=-3;i<=3;i++){ x.beginPath(); x.arc(cx + i*w*0.15, cy + h*0.12, 0.45, 0, Math.PI*2); x.fill(); }   // perly na obroučce
      x.fillStyle = '#ffce00'; x.beginPath(); x.arc(cx, cy - h*0.44, h*0.08, 0, Math.PI*2); x.fill(); x.stroke();
      x.fillRect(cx - 0.45, cy - h*0.66, 0.9, h*0.16); x.fillRect(cx - h*0.06, cy - h*0.61, h*0.12, 0.9);
      break; }
    case 'mc': hs(['#ce1126', '#f7f6f2']); break;
    case 'sm': {
      hs(['#f7f6f2', '#5eb6e4']);
      const cx = fx + fw/2, cy = fy + fh*0.5, sw = fh*0.26, sh = fh*0.32;
      // věnec: vavřín a dub
      x.strokeStyle = '#2f7d32'; x.lineWidth = 1.4;
      for (const s of [-1, 1]){ x.beginPath(); x.arc(cx, cy + sh*0.05, sw*0.85, Math.PI/2 + s*0.25, Math.PI/2 + s*2.4, s < 0); x.stroke();
        x.fillStyle = '#3e9142'; for (let i=0;i<7;i++){ const a = Math.PI/2 + s*(0.45 + i*0.28); x.beginPath(); x.ellipse(cx + Math.cos(a)*sw*0.85, cy + sh*0.05 + Math.sin(a)*sw*0.85, 1.7, 0.8, a + Math.PI/4, 0, Math.PI*2); x.fill(); } }
      // štít (kartuš) se třemi věžemi na třech vrcholech
      x.save(); x.beginPath(); x.moveTo(cx - sw/2, cy - sh/2); x.quadraticCurveTo(cx, cy - sh*0.4, cx + sw/2, cy - sh/2); x.lineTo(cx + sw/2, cy + sh*0.15); x.quadraticCurveTo(cx + sw/2, cy + sh*0.42, cx, cy + sh/2); x.quadraticCurveTo(cx - sw/2, cy + sh*0.42, cx - sw/2, cy + sh*0.15); x.closePath();
      x.fillStyle = '#4aa3df'; x.fill(); x.strokeStyle = '#c99a2e'; x.lineWidth = 1; x.stroke(); x.clip();
      x.fillStyle = '#3f8f3a'; x.beginPath(); x.moveTo(cx - sw*0.6, cy + sh*0.5); x.lineTo(cx - sw*0.32, cy + sh*0.12); x.lineTo(cx - sw*0.12, cy + sh*0.26); x.lineTo(cx, cy + sh*0.02); x.lineTo(cx + sw*0.12, cy + sh*0.26); x.lineTo(cx + sw*0.32, cy + sh*0.12); x.lineTo(cx + sw*0.6, cy + sh*0.5); x.closePath(); x.fill();
      for (const [dx, base] of [[-0.32, 0.12], [0, 0.02], [0.32, 0.12]]){
        const tx = cx + sw*dx, ty = cy + sh*base, tw = sw*0.13, th = sh*0.3;
        x.fillStyle = '#f4f4f0'; x.fillRect(tx - tw/2, ty - th, tw, th);
        for (let k=0;k<3;k++) x.fillRect(tx - tw/2 + k*tw*0.4, ty - th - 1, tw*0.22, 1);
        x.fillStyle = '#1b3e6e'; x.fillRect(tx - 0.3, ty - th*0.55, 0.6, 1.1);
        x.fillStyle = '#f4f4f0'; x.beginPath(); x.moveTo(tx, ty - th - 1); x.quadraticCurveTo(tx + 2.2, ty - th - 3.2, tx + 0.6, ty - th - 4.6); x.quadraticCurveTo(tx - 0.4, ty - th - 2.6, tx, ty - th - 1); x.fill();
      }
      x.restore();
      // uzavřená koruna
      const ky = cy - sh*0.56; x.fillStyle = '#e0ae2c'; x.fillRect(cx - sw*0.38, ky, sw*0.76, sh*0.08);
      x.beginPath(); x.moveTo(cx - sw*0.38, ky); x.quadraticCurveTo(cx - sw*0.36, ky - sh*0.2, cx, ky - sh*0.22); x.quadraticCurveTo(cx + sw*0.36, ky - sh*0.2, cx + sw*0.38, ky); x.closePath(); x.fill();
      x.fillStyle = '#b8202a'; x.beginPath(); x.moveTo(cx - sw*0.2, ky); x.quadraticCurveTo(cx, ky - sh*0.16, cx + sw*0.2, ky); x.fill();
      x.fillStyle = '#e0ae2c'; x.beginPath(); x.arc(cx, ky - sh*0.25, 0.9, 0, Math.PI*2); x.fill(); x.fillRect(cx - 0.3, ky - sh*0.36, 0.6, sh*0.1);
      // stuha LIBERTAS
      x.fillStyle = '#f7f6f2'; x.strokeStyle = '#8a8a8a'; x.lineWidth = 0.4; x.beginPath(); x.rect(cx - sw*0.62, cy + sh*0.58, sw*1.24, sh*0.14); x.fill(); x.stroke();
      x.fillStyle = '#1b3e6e'; x.font = `bold ${sh*0.12}px serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('LIBERTAS', cx, cy + sh*0.655);
      break; }
    case 'va': {
      vs(['#ffe000', '#f7f6f2']);
      const cx = fx + fw*0.75, cy = fy + fh*0.6, s = fh*0.36;
      const key = (col, dark, dir) => {
        x.save(); x.translate(cx, cy); x.rotate(dir*Math.PI/4);
        x.fillStyle = col; x.strokeStyle = dark; x.lineWidth = 0.5;
        x.beginPath(); x.rect(-s*0.04, -s*0.55, s*0.08, s*0.95); x.fill(); x.stroke();                 // dřík
        x.beginPath(); x.rect(-s*0.04, -s*0.55, s*0.26, s*0.2); x.fill(); x.stroke();                  // zuby klíče
        x.fillStyle = dark; x.fillRect(s*0.06, -s*0.5, s*0.05, s*0.1); x.fillRect(s*0.14, -s*0.46, s*0.04, s*0.07);
        x.fillStyle = col; x.beginPath(); x.arc(0, s*0.5, s*0.13, 0, Math.PI*2); x.fill(); x.stroke();   // ouško
        x.fillStyle = '#f7f6f2'; x.beginPath(); x.arc(0, s*0.5, s*0.05, 0, Math.PI*2); x.fill();
        x.restore();
      };
      key('#c0c4c8', '#6f7377', -1);   // stříbrný klíč
      key('#e9b824', '#8a6512', 1);    // zlatý klíč navrchu
      x.strokeStyle = '#c8202a'; x.lineWidth = 0.8; x.beginPath(); x.moveTo(cx - s*0.35, cy + s*0.35); x.quadraticCurveTo(cx, cy + s*0.55, cx + s*0.35, cy + s*0.35); x.stroke();
      // papežská tiára se třemi korunami
      const ty = cy - s*0.82, tw = s*0.5, th = s*0.62;
      x.fillStyle = '#f2f2ee'; x.strokeStyle = '#8a8a8a'; x.lineWidth = 0.5;
      x.beginPath(); x.moveTo(cx - tw/2, ty + th/2); x.quadraticCurveTo(cx - tw*0.55, ty - th*0.3, cx, ty - th/2); x.quadraticCurveTo(cx + tw*0.55, ty - th*0.3, cx + tw/2, ty + th/2); x.closePath(); x.fill(); x.stroke();
      x.fillStyle = '#e0ae2c'; for (const k of [0.36, 0.06, -0.22]){ const yy = ty + th*k, ww = tw*(0.98 - Math.abs(k - 0.36)*0.5); x.fillRect(cx - ww/2, yy - th*0.05, ww, th*0.1); }
      x.beginPath(); x.arc(cx, ty - th/2 - 0.8, 1, 0, Math.PI*2); x.fill(); x.fillRect(cx - 0.3, ty - th/2 - 3.6, 0.6, 2.4); x.fillRect(cx - 1, ty - th/2 - 3, 2, 0.6);
      break; }
    case 'ad': {
      const t = 25, b1 = fw*8/t, b2 = fw*9/t;
      x.fillStyle = '#10069f'; x.fillRect(fx, fy, b1 + 0.5, fh); x.fillStyle = '#fedd00'; x.fillRect(fx + b1, fy, b2 + 0.5, fh); x.fillStyle = '#d50032'; x.fillRect(fx + b1 + b2, fy, b1, fh);
      const cx = fx + fw/2, cy = fy + fh*0.5, sw = fh*0.3, sh = fh*0.36, R = '#d50032', Y = '#fedd00';
      x.save();
      x.beginPath(); x.moveTo(cx - sw/2, cy - sh/2); x.lineTo(cx + sw/2, cy - sh/2); x.lineTo(cx + sw/2, cy + sh*0.15); x.quadraticCurveTo(cx + sw/2, cy + sh*0.45, cx, cy + sh/2); x.quadraticCurveTo(cx - sw/2, cy + sh*0.45, cx - sw/2, cy + sh*0.15); x.closePath();
      x.fillStyle = Y; x.fill(); x.clip();
      const qx0 = cx - sw/2, qy0 = cy - sh/2, qw = sw/2, qh = sh/2;
      // 1. Urgell: zlatá mitra a berla v červeném
      x.fillStyle = R; x.fillRect(qx0, qy0, qw, qh);
      x.fillStyle = Y; x.beginPath(); x.moveTo(qx0 + qw*0.3, qy0 + qh*0.85); x.lineTo(qx0 + qw*0.3, qy0 + qh*0.45); x.lineTo(qx0 + qw*0.5, qy0 + qh*0.18); x.lineTo(qx0 + qw*0.7, qy0 + qh*0.45); x.lineTo(qx0 + qw*0.7, qy0 + qh*0.85); x.closePath(); x.fill();
      x.strokeStyle = Y; x.lineWidth = 0.7; x.beginPath(); x.moveTo(qx0 + qw*0.15, qy0 + qh*0.95); x.lineTo(qx0 + qw*0.85, qy0 + qh*0.1); x.stroke(); x.beginPath(); x.arc(qx0 + qw*0.8, qy0 + qh*0.12, qw*0.08, Math.PI, Math.PI*2.6); x.stroke();
      // 2. Foix: tři červené kůly ve zlatém
      for (let i=0;i<3;i++) { x.fillStyle = R; x.fillRect(cx + qw*(0.12 + i*0.3), qy0, qw*0.16, qh); }
      // 3. Katalánsko: čtyři červené kůly ve zlatém
      for (let i=0;i<4;i++) { x.fillStyle = R; x.fillRect(qx0 + qw*(0.06 + i*0.24), cy, qw*0.12, qh); }
      // 4. Béarn: dvě červené krávy nad sebou
      for (const k of [0.3, 0.72]){ const bx = cx + qw*0.5, by = cy + qh*k; x.fillStyle = R; x.beginPath(); x.ellipse(bx, by, qw*0.26, qh*0.1, 0, 0, Math.PI*2); x.fill(); x.fillRect(bx - qw*0.2, by, 0.5, qh*0.14); x.fillRect(bx + qw*0.12, by, 0.5, qh*0.14); x.beginPath(); x.arc(bx + qw*0.3, by - qh*0.05, qh*0.06, 0, Math.PI*2); x.fill(); x.fillStyle = '#10069f'; x.fillRect(bx + qw*0.26, by + qh*0.01, qw*0.08, 0.5); }
      x.restore();
      x.strokeStyle = '#a07a12'; x.lineWidth = 0.9; x.beginPath(); x.moveTo(cx - sw/2, cy - sh/2); x.lineTo(cx + sw/2, cy - sh/2); x.lineTo(cx + sw/2, cy + sh*0.15); x.quadraticCurveTo(cx + sw/2, cy + sh*0.45, cx, cy + sh/2); x.quadraticCurveTo(cx - sw/2, cy + sh*0.45, cx - sw/2, cy + sh*0.15); x.closePath(); x.stroke();
      x.beginPath(); x.moveTo(cx, cy - sh/2); x.lineTo(cx, cy + sh/2); x.moveTo(cx - sw/2, cy); x.lineTo(cx + sw/2, cy); x.lineWidth = 0.4; x.stroke();
      // koruna a stuha s heslem
      const ky = cy - sh*0.52; x.fillStyle = '#c9a227'; x.fillRect(cx - sw*0.4, ky - sh*0.06, sw*0.8, sh*0.06); for (const d of [-0.32, -0.16, 0, 0.16, 0.32]){ x.beginPath(); x.moveTo(cx + sw*d - 1, ky - sh*0.06); x.lineTo(cx + sw*d, ky - sh*0.15); x.lineTo(cx + sw*d + 1, ky - sh*0.06); x.fill(); }
      x.fillStyle = R; x.fillRect(cx - sw*0.62, cy + sh*0.56, sw*1.24, sh*0.11); x.fillStyle = Y; x.font = `bold ${sh*0.075}px serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('VIRTUS UNITA FORTIOR', cx, cy + sh*0.617);
      break; }
    case 'mt': {
      vs(['#f7f6f2', '#cf142b']);
      const cx = fx + fw*0.14, cy = fy + fh*0.22, a = fh*0.13, b = fh*0.045;
      x.fillStyle = '#cf142b'; x.beginPath(); for (const [dx, dy, w2, h2] of [[-b-0.8, -a-0.8, 2*b+1.6, 2*a+1.6], [-a-0.8, -b-0.8, 2*a+1.6, 2*b+1.6]]) x.rect(cx+dx, cy+dy, w2, h2); x.fill();
      const g = x.createLinearGradient(cx - a, cy - a, cx + a, cy + a); g.addColorStop(0, '#e6e6e6'); g.addColorStop(1, '#8d8d8d'); x.fillStyle = g;
      // Jiřský kříž: ramena se rozšiřují ke koncům
      x.beginPath(); x.moveTo(cx - b*0.7, cy - b); x.lineTo(cx - b, cy - a); x.lineTo(cx + b, cy - a); x.lineTo(cx + b*0.7, cy - b); x.lineTo(cx + a, cy - b); x.lineTo(cx + a, cy + b); x.lineTo(cx + b*0.7, cy + b); x.lineTo(cx + b, cy + a); x.lineTo(cx - b, cy + a); x.lineTo(cx - b*0.7, cy + b); x.lineTo(cx - a, cy + b); x.lineTo(cx - a, cy - b); x.closePath(); x.fill();
      x.strokeStyle = '#6a6a6a'; x.lineWidth = 0.4; x.stroke();
      x.fillStyle = '#b5b5b5'; x.beginPath(); x.arc(cx, cy, b*1.1, 0, Math.PI*2); x.fill(); x.stroke();
      x.fillStyle = '#5d5d5d'; x.font = `bold ${b*0.55}px sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('✠', cx, cy);
      break; }
    case 'lu': hs(['#ed2939', '#f7f6f2', '#00a1de']); break;
    case 'pmr': {
      hsw(['#de0000', '#009933', '#de0000'], [3, 2, 3]);
      const sq = fh*0.2, ax = fx + fh*0.25, top = fy + fh*0.06 + fh*0.1;
      x.save(); x.translate(ax - sq/2, top); x.scale(sq/104, sq/104); x.translate(-14, -10); hammerSickle(x, '#ffd700'); x.restore();
      x.fillStyle = '#ffd700'; star(ax, fy + fh*0.06 + fh*0.05, fh*0.055, fh*0.022);
      x.fillStyle = '#de0000'; star(ax, fy + fh*0.06 + fh*0.05, fh*0.04, fh*0.016);
      break; }
    case 'ncy': {
      x.fillStyle = '#f7f6f2'; x.fillRect(fx, fy, fw, fh);
      x.fillStyle = '#e30a17'; x.fillRect(fx, fy + fh*0.1, fw, fh*0.1); x.fillRect(fx, fy + fh*0.8, fw, fh*0.1);
      const G = fh, cy = fy + fh/2, ox = fx + G/2;
      x.beginPath(); x.arc(ox, cy, G/4, 0, Math.PI*2); x.fill();
      x.fillStyle = '#f7f6f2'; x.beginPath(); x.arc(ox + G/16, cy, G/5, 0, Math.PI*2); x.fill();
      x.fillStyle = '#e30a17'; star(ox + G/16 + G/5 + G/3 + G/8, cy, G/8, G/8*0.382, -Math.PI/2);
      break; }
    case 'sol': {
      hs(['#009639', '#f7f6f2', '#ed1c24']);
      x.fillStyle = '#111'; star(fx + fw/2, fy + fh/2, fh*0.14, fh*0.055);
      x.fillStyle = '#f7f6f2'; x.font = `${fh*0.13}px "Noto Naskh Arabic","Amiri","Scheherazade New",serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.direction = 'rtl';
      x.fillText('لا إله إلا الله محمد رسول الله', fx + fw/2, fy + fh/6 + 0.5, fw*0.72);
      break; }
    case 'chr': {
      x.fillStyle = '#e1261c'; x.fillRect(fx, fy, fw, fh); x.fillStyle = '#ffd21f';
      for (const d of [-1, 0, 1]){ x.beginPath(); x.arc(fx + fw/2 + d*fw*0.24, fy + fh/2, fh*0.11, 0, Math.PI*2); x.fill(); }
      break; }
    case 'mol': hs(['#0072c6', '#f7f6f2', '#1eb53a']); break;
    case 'seb': {
      x.fillStyle = '#f7f6f2'; x.fillRect(fx, fy, fw, fh);
      const sx = fx + fw/3; x.fillStyle = '#3d86d1'; for (let i=0;i<17;i += 2) x.fillRect(sx, fy + fh*i/17, fw*2/3, fh/17 + 0.3);
      const cx = fx + fw/6, cy = fy + fh*0.56, sw = fh*0.3, sh = fh*0.38;
      x.beginPath(); x.moveTo(cx - sw/2, cy - sh/2); x.lineTo(cx - sw*0.3, cy - sh*0.45); x.lineTo(cx + sw*0.3, cy - sh*0.45); x.lineTo(cx + sw/2, cy - sh/2); x.lineTo(cx + sw/2, cy + sh*0.15); x.quadraticCurveTo(cx + sw/2, cy + sh*0.42, cx, cy + sh/2); x.quadraticCurveTo(cx - sw/2, cy + sh*0.42, cx - sw/2, cy + sh*0.15); x.closePath();
      x.fillStyle = '#3d86d1'; x.fill(); x.strokeStyle = '#1f4f87'; x.lineWidth = 0.5; x.stroke();
      crossC(cx, cy - sh*0.02, sw*0.62, sw*0.16, '#f7f6f2');
      const ky = cy - sh*0.56; x.fillStyle = '#e0ae2c'; x.fillRect(cx - sw*0.35, ky, sw*0.7, sh*0.08);
      for (const d of [-0.3, 0, 0.3]){ x.beginPath(); x.moveTo(cx + sw*d - 1.3, ky); x.lineTo(cx + sw*d, ky - sh*0.15); x.lineTo(cx + sw*d + 1.3, ky); x.fill(); }
      x.fillStyle = '#c8202a'; x.beginPath(); x.arc(cx, ky + sh*0.04, 0.7, 0, Math.PI*2); x.fill();
      break; }
    case 'dereich': hs(['#111', W_, '#dd0000']); break;
    case 'rusemp': hs(['#111', '#ffcf00', W_]); break;
    case 'csa': {
      x.fillStyle = '#bf0a30'; x.fillRect(fx, fy, fw, fh);
      const sal = (w, c) => { x.strokeStyle = c; x.lineWidth = w; x.lineCap = 'butt'; x.beginPath(); x.moveTo(fx, fy); x.lineTo(fx+fw, fy+fh); x.moveTo(fx+fw, fy); x.lineTo(fx, fy+fh); x.stroke(); };
      sal(fw*0.2, W_); sal(fw*0.15, '#002868');
      x.fillStyle = W_; const cx = fx + fw/2, cy = fy + fh/2;
      star(cx, cy, 3.4, 1.4);
      for (let k=1;k<=3;k++) for (const [dx, dy] of [[1,1],[-1,1],[1,-1],[-1,-1]]) star(cx + dx*k*fw*0.115, cy + dy*k*fh*0.115, 3.4, 1.4);
      break; }
  }
  x.restore();
  x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 1; x.strokeRect(fx + 0.5, fy + 0.5, fw - 1, fh - 1);
}
const validDecal = k => (SYMBOLS[k] || FLAGS.includes(k)) ? k : 'none';

function defaultDesign(){
  return {name:'Můj tank', chassis:'medium', turret:'box', gun:'g88', armor:'std',
    crew:{ridic:[0,0], strelec:[2,2], nabijec:[0,2], velitel:[1,3]}, mods:{munice:null, motor:null},
    color1:'#5d6442', color2:'#3f4a32', pattern:'spots', decalHull:'none', decalTurret:'none', stickers:[]};
}
function defaultShip(){
  return {kind:'ship', name:'Moje loď', chassis:'sh_dd', turret:'enclosed', gun:'ship127', armor:'std',
    crew:{ridic:[1,0], strelec:[1,1], nabijec:[1,2], velitel:[1,3]},
    color1:'#6b6f72', color2:'#4f5a63', pattern:'none', decalHull:'none', decalTurret:'none', stickers:[]};
}
// musí být tady, ne v planes.js: uložený tank se obnovuje dřív, než se načtou letadla
function isPlane(d){ return !!(d && d.kind === 'plane'); }
function sanitize(d){
  if (d && typeof d === 'object' && d.kind === 'plane') return sanitizePlane(d);
  const ship = !!(d && (d.kind === 'ship' || (CHASSIS[d.chassis] && CHASSIS[d.chassis].ship)));
  const b = ship ? defaultShip() : defaultDesign();
  if (!d || typeof d !== 'object') return b;
  const base = {name:b.name, color1:b.color1, color2:b.color2}, o = Object.assign(b, d);
  o.name = typeof o.name === 'string' ? o.name.slice(0, 22) : base.name;
  for (const k of ['color1', 'color2']) if (!/^#[0-9a-f]{6}$/i.test(o[k])) o[k] = base[k];
  if (!CHASSIS[o.chassis] || !!CHASSIS[o.chassis].ship !== ship) o.chassis = ship ? 'sh_dd' : 'medium';
  o.kind = ship ? 'ship' : 'tank';
  if (!TURRETS[o.turret]) o.turret = 'box';
  if (!GUNS[o.gun]) o.gun = 'g88';
  if (!ARMORS[o.armor]) o.armor = 'std';
  if (!PATTERNS[o.pattern]) o.pattern = 'none';
  if (!BRIDGES[o.bridge]) o.bridge = 'auto'; if (!FUNNELS[o.funnel]) o.funnel = 'auto';
  o.decalHull = d.ai ? validDecal(o.decalHull) : 'none'; o.decalTurret = d.ai ? validDecal(o.decalTurret) : 'none';
  delete o.ai;
  const num3 = a => Array.isArray(a) && a.length === 3 && a.every(v => typeof v === 'number' && isFinite(v));
  o.stickers = (Array.isArray(d.stickers) ? d.stickers : []).filter(st => st && validDecal(st.key) !== 'none' && (st.part === 'body' || st.part === 'turret') && num3(st.p) && num3(st.n))
    .slice(0,24).map(st => ({key:st.key, part:st.part, p:st.p.slice(), n:st.n.slice(), size:clamp(+st.size||0.6,0.2,15), rot:clamp(+st.rot||0,-180,180), g:st.g||Math.random(), flip:!!st.flip}));
  const cr = {};
  if (ship) d = Object.assign({}, d, {crew:defaultShip().crew});
  for (const r in ROLES){ const s = d.crew && d.crew[r]; cr[r] = Array.isArray(s) && s.length===2 ? [clamp(s[0]|0,0,2), clamp(s[1]|0,0,3)] : null; }
  o.crew = cr;
  const legacy = !d.mods || typeof d.mods !== 'object';
  const md = {};
  if (!legacy) for (const k in MODS){ const s = d.mods[k]; md[k] = Array.isArray(s) && s.length===2 ? [clamp(s[0]|0,0,2), clamp(s[1]|0,0,3)] : null; }
  o.mods = md;
  for (const k in MODS){ const s = o.mods[k]; if (!s) continue; o.mods[k] = null; if (slotWho(o, s[0], s[1])) continue; o.mods[k] = s; }
  if (legacy || ship) autoMods(o);
  autoFix(o);
  return o;
}
function stats(d){
  if (isPlane(d)) return planeStats(d);
  const c=CHASSIS[d.chassis], t=TURRETS[d.turret], g=GUNS[d.gun], a=ARMORS[d.armor];
  const nT = c.nT || 1, hullMass=c.mass*a.massMul, extra=(g.mass+t.mass)*nT;
  const speed=c.speed*a.speedMul*(1-extra/(hullMass+extra)*0.7);
  const dpm = nT*(g.clip ? g.dmg*g.clip*60/(g.clip*g.reload+g.clipReload) : g.dmg*60/g.reload);
  return {
    speed, kmh:Math.round(speed*3.6),
    armorF:Math.round(c.armor[0]*a.mul), armorS:Math.round(c.armor[1]*a.mul), armorR:Math.round(c.armor[2]*a.mul),
    turretF:Math.round(c.armor[0]*a.mul*t.armorMul),
    pen:g.pen, dmg:g.dmg, dpm:Math.round(dpm), hp:Math.round(c.hp*a.hpMul), mass:Math.round(hullMass+extra)
  };
}
function crewReady(d){ if (isPlane(d)) return true; if (CHASSIS[d.chassis] && CHASSIS[d.chassis].ship) return true; return ['ridic','strelec','nabijec'].every(r => d.crew[r]) && Object.keys(MODS).every(k => d.mods && d.mods[k]); }
// tabulky bez prototypu: název dílu jako 'constructor' v cizích datech pak neprojde jako platný
[CHASSIS, TURRETS, GUNS, ARMORS, PATTERNS, BRIDGES, FUNNELS].forEach(t => Object.setPrototypeOf(t, null));

/* ---- kompatibilita dílů ---- */
function turretIssue(ch, tu){
  const c = CHASSIS[ch];
  if (!!TURRETS[tu].ship !== !!c.ship) return c.ship ? 'Tahle věž patří na tank, ne na loď.' : 'Tahle věž patří na loď.';
  if (c.allowT && !c.allowT.includes(tu)) return c.whyT || `${c.name} má malý věnec, tahle věž se na něj nevejde.`;
  if (tu === 'hex' && c.mass < 28) return 'Těžká šestiboká věž potřebuje podvozek aspoň 28 t, tenhle by se pod ní prohnul.';
  if (tu === 'ktiger' && c.mass < 28) return 'Dlouhá zkosená věž je těžká, potřebuje podvozek aspoň 28 t.';
  if (tu === 'saucer' && c.W < 2.9) return 'Nízká kulatá věž má široký věnec, potřebuje širší podvozek.';
  if (tu === 'pan' && c.W < 2.9) return 'Plochá „pánev“ má široký věnec, potřebuje širší podvozek.';
  if (tu === 'wedge' && (c.mass < 28 || c.W < 3.0)) return 'Moderní klínová věž je těžká a široká, potřebuje velký podvozek aspoň 28 t.';
  return null;
}
function gunIssue(ch, tu, gk){
  const c = CHASSIS[ch], t = TURRETS[tu], g = GUNS[gk];
  if (c.ship){
    if (!SHIP_GUNS.includes(gk)) return 'Tahle zbraň se na loď nemontuje.';
    if (g.mass > c.maxGun) return `${c.name} unese na jednu věž zbraň nejvýš ${fmt(c.maxGun,1)} t, tahle váží ${fmt(g.mass,1)} t.`;
    if (g.missile && tu !== 'shield') return 'Kontejnery s raketami se montují na palubu (štítová lafeta bez štítu).';
    if (tu === 'aa' && !(g.auto || g.rocket || gk === 'mg127')) return 'Do protiletadlové vany patří jen rychlopalné zbraně, kulomet a rakety.';
    if (g.torpedo && tu !== 'shield') return 'Torpédomet se montuje přímo na palubu jako otočná lafeta (štítová).';
    if (tu === 'shield' && !g.torpedo && !g.missile && (g.barrels.length > 1 || g.mass > 10)) return 'Na štítovou lafetu patří jen jedno menší dělo do 10 t.';
    if (tu === 'enclosed' && (g.torpedo || g.rocket || g.missile || g.auto || gk === 'mg127' || g.mass > 65)) return 'Uzavřená věž je pro děla od 76 do 203 mm.';
    if (tu === 'dp' && (g.torpedo || g.rocket || g.missile || g.auto || gk === 'mg127' || g.mass > 20 || g.cal < 76)) return 'Dvojúčelová věž pojme děla 76 až 127 mm.';
    if (tu === 'heavy' && g.mass < 45) return 'Pancéřová věž je stavěná pro těžká děla od 152 mm trojčete výš.';
    if (g.mass >= 80 && tu !== 'heavy') return 'Tak obří děla se vejdou jen do pancéřové věže.';
    return null;
  }
  if (g.shipOnly) return 'Tahle zbraň je jen pro lodě.';
  if (g.planeOnly) return 'Tahle zbraň je jen pro letadla.';
  if (g.mass > c.maxGun) return `${c.name} unese kanón nejvýš ${fmt(c.maxGun,1)} t, tenhle váží ${fmt(g.mass,1)} t.`;
  if (g.auto && t.casemate) return 'V kasematě nejde protiletadlový kanón zvednout k nebi.';
  if (g.auto && g.cal > 30 && (tu === 'pan' || tu === 'hex' || tu === 'wedge')) return 'Z nízké uzavřené věže protiletadlový kanón nevystřelí strmě nahoru.';
  if (g.rocket && !(t.openTop || t.casemate)) return 'Raketomet potřebuje otevřenou věž nebo kasematu, v uzavřené věži by posádku spálily plameny.';
  if (t.rws && (g.mass > 3 || g.rocket)) return 'Dálkově ovládaná lafeta unese jen malé zbraně (do 3 t).';
  if (tu === 'osc' && (g.barrels.length > 1 || g.cal > 105 || g.missile)) return 'Kyvná věž pojme jen jednu hlaveň do ráže 105 mm.';
  if (tu === 'cone' && (g.cal > 76 || g.barrels.length > 1 || g.rocket) && !g.heat) return 'Malá kuželová věž pojme jen jednu hlaveň do 76 mm (nebo lehkou bezzákluzovku).';
  if (tu === 'cone' && g.missile) return 'Na malou kuželovou věž se odpalovací zařízení nevejde.';
  if (t.unmanned && (g.mass > 6.5 || g.rocket)) return 'Bezosádková věž unese jen zbraň do 6,5 t, bez raket.';
  if (t.unmanned && g.he) return 'Automat v bezosádkové věži neumí nabíjet dělené granáty.';
  if (gk === 'naval120' && !['box','hex','round'].includes(tu)) return 'Lodní dvojče se vejde jen do velké uzavřené věže.';
  if ((gk === 'g183' || gk === 'h152') && ['round','pan','osc','rws'].includes(tu)) return 'Tak velký závěr se do této věže nevejde.';
  if (gk === 'g128' && tu === 'round') return 'Dělený náboj 128 mm se v malé kulaté věži nedá nabíjet.';
  if (t.casemate && g.barrels.length > 1) return 'Do kasematy se vejde jen jedna hlaveň.';
  return null;
}
function armorIssue(ch, ak){ return (ak === 'heavy' && CHASSIS[ch].mass < 10) ? 'Zesílený pancíř by tak lehký podvozek neutáhl.' : null; }
function crewIssue(ch, crew){ return (CHASSIS[ch].tiny && crew && crew.velitel) ? `V podvozku ${CHASSIS[ch].name} je místo jen pro tři, velitel se nevejde.` : null; }
const BRIDGE_FIT = {liner:{minL:125, minW:18, why:'Paluby zaoceánského parníku se vejdou jen na trup delší než 125 m a široký aspoň 18 m.'}, ferry:{minL:90, minW:18, why:'Trajektová nástavba potřebuje trup delší než 90 m a široký aspoň 18 m.'}, aft:{minL:75, why:'Záďová nástavba patří na velké nákladní lodě (od 75 m).'}, box:{minL:60, why:'Obchodní nástavba se vejde až na trup od 60 m.'}, oldliner:{minL:60, why:'Stará nástavba parníku potřebuje trup aspoň 60 m dlouhý.'}, trawler:{maxL:60, why:'Kormidelna trawleru patří jen na malé lodě do 60 m.'}, tug:{maxL:60, why:'Kormidelna remorkéru patří jen na malé lodě do 60 m.'}, sails:{minL:40, maxL:120, why:'Plachty se hodí na trup od 40 do 120 m.'}, tower:{minL:75, why:'Věžový můstek je na lodi kratší než 75 m moc vysoký.'}, pagoda:{minL:75, why:'Pagoda je na lodi kratší než 75 m moc vysoká.'}, low:{maxL:80, why:'Nízká kabina se hodí jen na menší lodě do 80 m.'}};
const FUNNEL_FIT = {liner:{minL:130, why:'Čtyři parníkové komíny se vejdou jen na trup delší než 130 m.'}, tall:{minL:60, why:'Tři vysoké komíny potřebují trup aspoň 60 m.'}, trunked:{minL:90, why:'Zalomený komín patří na velké lodě od 90 m.'}, steamer:{minL:35, why:'Komín parníku se nevejde na tak malou loď.'}};
function fitIssue(map, ch, k){
  const c = CHASSIS[ch]; if (!c || !c.ship || !k || k === 'auto') return null;
  const f = map[k]; if (!f) return null;
  const EL = c.L*(c.scale || 1), EW = c.W*(c.scale || 1);
  if ((f.minL && EL < f.minL) || (f.maxL && EL > f.maxL) || (f.minW && EW < f.minW)) return f.why;
  return null;
}
const bridgeIssue = (ch, k) => fitIssue(BRIDGE_FIT, ch, k), funnelIssue = (ch, k) => fitIssue(FUNNEL_FIT, ch, k);
function designIssues(d){ if (isPlane(d)) return planeIssues(d); return [bridgeIssue(d.chassis, d.bridge), funnelIssue(d.chassis, d.funnel), turretIssue(d.chassis,d.turret), gunIssue(d.chassis,d.turret,d.gun), armorIssue(d.chassis,d.armor), crewIssue(d.chassis,d.crew)].filter(Boolean); }
const TURRET_PREF = ['box','saucer','ktiger','open','rws','cone','round','osc','pan','hex','wedge','unmanned','casemate','spgopen','enclosed','dp','shield','aa','heavy'];
function autoFix(d){
  if (isPlane(d)) return planeAutoFix(d);
  const ch = [];
  if (turretIssue(d.chassis, d.turret)){ const n = TURRET_PREF.find(k => !turretIssue(d.chassis, k)); ch.push(`věž → ${TURRETS[n].name}`); d.turret = n; }
  if (gunIssue(d.chassis, d.turret, d.gun)){
    const m = GUNS[d.gun].mass;
    const ok = Object.keys(GUNS).filter(k => !gunIssue(d.chassis, d.turret, k));
    ok.sort((a, b) => ((GUNS[a].mass > m) - (GUNS[b].mass > m)) || (Math.abs(GUNS[a].mass-m) - Math.abs(GUNS[b].mass-m)));
    if (ok.length){ ch.push(`kanón → ${GUNS[ok[0]].name}`); d.gun = ok[0]; }
  }
  if (armorIssue(d.chassis, d.armor)){ d.armor = 'std'; ch.push('pancéřování → Standardní'); }
  if (crewIssue(d.chassis, d.crew)){ d.crew.velitel = null; ch.push('velitel vystoupil'); }
  if (bridgeIssue(d.chassis, d.bridge)){ d.bridge = 'auto'; ch.push('nástavba → podle trupu'); }
  if (funnelIssue(d.chassis, d.funnel)){ d.funnel = 'auto'; ch.push('komín → podle trupu'); }
  return ch;
}

