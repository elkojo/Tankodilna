'use strict';
/* ================= POSTUP: body a odemykání dílů ================= */
// Díly seřadíme podle síly: nejslabší a výchozí jsou zdarma, každý další stojí o 50 bodů víc.
const PART_FREE = {chassis:5, gun:6, frame:3, arm:3};
const PART_PRICE = (function(){
  const out = {}, base = [defaultDesign(), defaultShip(), defaultPlane()];
  const add = (key, keys, score) => {
    const sorted = keys.slice().sort((a, b) => score(a) - score(b)); out[key] = out[key] || {}; let n = 0;
    sorted.forEach((k, i) => { if (i >= PART_FREE[key] && !base.some(d => d[key] === k)) out[key][k] = Math.min(1000, 100 + 50*n++); });
  };
  const hull = k => CHASSIS[k].hp + CHASSIS[k].armor[0]*1.5, gun = k => GUNS[k].pen + GUNS[k].dmg;
  add('chassis', kindKeys(CHASSIS, false), hull); add('chassis', kindKeys(CHASSIS, true), hull);
  add('gun', Object.keys(GUNS).filter(k => !GUNS[k].shipOnly && !GUNS[k].planeOnly), gun);
  add('gun', SHIP_GUNS.filter(k => GUNS[k].shipOnly), gun);
  add('frame', Object.keys(FRAMES), k => FRAMES[k].jet ? 999 : FRAMES[k].hp); add('arm', Object.keys(PLANE_GUNS), k => PLANE_GUNS[k].pen);
  return out;
})();
const CAREER = (function(){
  const c = store.get('tankodilna.career', null);
  if (c && typeof c === 'object' && Array.isArray(c.owned)) return {pts:Math.max(0, +c.pts || 0), owned:new Set(c.owned), day:String(c.day || '')};
  // první spuštění: co už má hráč postavené, to mu zůstane, a za dřívější sestřely dostane body
  const n = {pts:Math.min(2000, PROF.kills*20), owned:new Set(), day:''};
  for (const k of ['designs', 'ships3', 'planes', 'current', 'ship3', 'plane']) for (const d of [].concat(store.get('tankodilna.' + k, null) || []))
    if (d) for (const p in PART_FREE) if (typeof d[p] === 'string') n.owned.add(p + ':' + d[p]);
  return n;
})();
function careerSave(){ store.set('tankodilna.career', {pts:CAREER.pts, owned:[...CAREER.owned], day:CAREER.day}); acctBtnLabel(); }
const partPrice = (k, v) => (PART_PRICE[k] && PART_PRICE[k][v] && !CAREER.owned.has(k + ':' + v)) ? PART_PRICE[k][v] : 0;
let buyArmed = '';
// klepnutí na zamčený díl: poprvé se zeptá, podruhé odemkne (vrací true, když je díl odemčený)
function partBuy(k, v){
  const price = partPrice(k, v), id = k + ':' + v; if (!price) return true;
  if (CAREER.pts < price){ buyArmed = ''; msg(`Zamčeno. Stojí ${price} bodů, máš ${CAREER.pts}. Body získáš v bitvách a v denní výzvě.`); return false; }
  if (buyArmed !== id){ buyArmed = id; msg(`Odemknout za ${price} bodů (máš ${CAREER.pts})? Klepni znovu.`); return false; }
  buyArmed = ''; CAREER.pts -= price; CAREER.owned.add(id); careerSave(); return true;
}
// odměna za bitvu
function careerAward(res, kills){
  let pts = kills*20 + Math.min(100, Math.floor((B.stats.dmg || 0)/10));
  if (res !== 'quit') pts += 30 + (res === 'win' ? 60 : 0);
  let daily = false;
  if (B.daily && res !== 'quit' && B.daily.goal.ok(kills, res) && CAREER.day !== B.daily.day){ CAREER.day = B.daily.day; daily = true; pts += DAILY_PTS; }
  CAREER.pts += pts; careerSave();
  return {pts, daily, chal:!!B.daily};
}

/* ---- denní výzva: každý den stejný tank, mapa a úkol pro všechny ---- */
const DAILY_PTS = 300;
const DAILY_GOALS = [
  {mode:'tdm', text:'Znič aspoň 4 nepřátele a dohraj bitvu.', ok:k => k >= 4},
  {mode:'cap', text:'Vyhraj obsazování bodů.', ok:(k, r) => r === 'win'},
  {mode:'ffa', text:'Znič aspoň 5 nepřátel a dohraj bitvu.', ok:k => k >= 5},
  {mode:'classic', text:'Vyhraj klasickou bitvu, máš jen jeden život.', ok:(k, r) => r === 'win'}
];
function dailyToday(){
  const n = new Date(), day = `${n.getFullYear()}-${n.getMonth() + 1}-${n.getDate()}`, rnd = seeded(hashStr('tankodilna' + day));
  const goal = DAILY_GOALS[Math.floor(rnd()*DAILY_GOALS.length)], maps = mapsFor('tank');
  const map = maps[Math.floor(rnd()*maps.length)];
  let design; do design = randomDesign(rnd, 'blue', 'Tank dne'); while (GUNS[design.gun].pen < 80);   // ať má čím prorazit
  return {day, goal, map, design};
}
let dailySaved = null;   // hráčův vlastní tank po dobu výzvy
function dailyOpen(){
  const d = dailyToday(), done = CAREER.day === d.day, c = CHASSIS[d.design.chassis];
  $('#dailyBody').innerHTML = `<p><b>${escapeHtml(d.goal.text)}</b></p>
    <p>Tank dne: ${c.name}, ${TURRETS[d.design.turret].name}, ${GUNS[d.design.gun].name}<br>Bojiště: ${MAPDEFS[d.map].name}, ${MODES[d.goal.mode].name}</p>
    <p>${done ? 'Dnešní výzvu už máš splněnou. Zahrát si ji můžeš znovu, zítra přijde nová.' : `Odměna: <b>${DAILY_PTS} bodů</b>`}</p>`;
  $('#dailyMenu').classList.remove('hidden');
}
function dailyStart(){
  const d = dailyToday();
  $('#dailyMenu').classList.add('hidden');
  if (kind !== 'tank'){ setKind('tank'); store.set('tankodilna.kind', 'tank'); }
  dailySaved = design; design = d.design;
  MATCH = {id:'d' + Math.random().toString(36).slice(2, 8), map:d.map, mode:d.goal.mode, dur:300, bots:3, elapsed:0};
  MP.on = false; enterBattle(); B.daily = d;
}
function dailyRestore(){ if (!dailySaved) return; design = dailySaved; dailySaved = null; rebuildPreview(); renderTab(); renderSpec(); }
$('#dailyBtn').addEventListener('click', dailyOpen);
$('#dailyGo').addEventListener('click', dailyStart);
$('#dailyClose').addEventListener('click', () => $('#dailyMenu').classList.add('hidden'));
