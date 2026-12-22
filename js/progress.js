'use strict';
/* ================= BODY ================= */
// body jsou jen skóre za bitvy a denní výzvy, všechny díly jsou volné od začátku
const CAREER = (function(){
  const c = store.get('tankodilna.career', null);
  if (c && typeof c === 'object') return {pts:Math.max(0, +c.pts || 0), day:String(c.day || '')};
  return {pts:Math.min(2000, PROF.kills*20), day:''};   // body za dřívější sestřely
})();
function careerSave(){ store.set('tankodilna.career', CAREER); acctBtnLabel(); }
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
