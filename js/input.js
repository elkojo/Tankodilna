'use strict';
/* ================= INPUT ================= */
const keys = {};
let locked = false, mouseFallback = false;
addEventListener('keydown', e => {
  if (e.target && e.target.tagName === 'INPUT') return;
  keys[e.code] = true;
  if (mode !== 'battle' || !B) return;
  if (e.code === 'Escape'){ togglePause(!paused); }
  if (e.code === 'KeyF' && !e.repeat) recShot();
  if (e.code === 'KeyR' && !e.repeat) recToggle();
  if (e.code === 'KeyP' && !e.repeat) recPause();
  if (e.code === 'KeyM' && !e.repeat) toggleSound();
  if (paused || B.over) return;
  if ((e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyC') && !B.player.plane) setZoom(!zoom);
  if (e.code === 'KeyB' && B.player.plane) dropBomb(B.player);
  if ((e.code === 'KeyE' || e.code === 'KeyL') && !e.repeat) lockToggle();
  if (e.code === 'Space'){ firing = true; e.preventDefault(); }
  if (e.code === 'KeyT' && B.sea) fireTorpedoes(B.player, B.aimPoint);
  if (B.mp && e.code === 'Tab'){ e.preventDefault(); mpToggleBoard(true); }
  if (B.online && /^Digit[1-6]$/.test(e.code)) mpQuick(+e.code.slice(5) - 1);
  if (B.online && (e.code === 'Enter' || e.code === 'NumpadEnter')){ e.preventDefault(); keys[e.code] = false; mpChatOpen(); }
});
addEventListener('keyup', e => { keys[e.code] = false; if (e.code === 'Space') firing = false; if (e.code === 'Tab' && B && B.mp){ e.preventDefault(); mpToggleBoard(false); } });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; firing = false; });
const sens = () => (zoom ? 0.0006 : 0.0026);
canvas.addEventListener('mousedown', e => {
  if (mode !== 'battle' || paused || TOUCH || !B || B.over) return;
  audio();
  if (!locked && !mouseFallback && canvas.requestPointerLock){
    try{ const r = canvas.requestPointerLock(); if (r && r.catch) r.catch(() => { mouseFallback = true; }); }catch(err){ mouseFallback = true; }
    setTimeout(() => { if (!document.pointerLockElement) mouseFallback = true; }, 400);
  }
  if (e.button === 0) firing = true;
  if (e.button === 2){ if (B.player.plane) dropBomb(B.player); else setZoom(!zoom); }
  if (e.button === 1){ e.preventDefault(); lockToggle(); }
});
addEventListener('mouseup', e => { if (e.button === 0) firing = false; });
addEventListener('mousemove', e => {
  if (mode !== 'battle' || paused || TOUCH || !B) return;
  if (!locked && !mouseFallback) return;
  camYaw -= e.movementX*sens(); camPitch = clamp(camPitch - e.movementY*sens(), B.player && B.player.plane ? -1.25 : -0.65, B.player && B.player.plane ? 1.25 : 0.4);
});
canvas.addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('pointerlockchange', () => {
  const was = locked; locked = document.pointerLockElement === canvas;
  if (was && !locked && mode === 'battle' && B && !B.over && !paused) togglePause(true);
});
document.addEventListener('pointerlockerror', () => { mouseFallback = true; });
function togglePause(p){
  if (!B || B.over) return;
  paused = p; firing = false;
  for (const k in keys) keys[k] = false;
  if (typeof touch !== 'undefined'){ touch.joyId = null; touch.jx = 0; touch.jy = 0; }
  $('#pause p').textContent = B.online ? 'Hra s přáteli běží dál, tvoje vozidlo stojí. Až budeš chtít pokračovat, klikni do hry.' : 'Bitva stojí. Až budeš chtít pokračovat, klikni do hry.';
  $('#pause').classList.toggle('hidden', !p);
  if (p && document.pointerLockElement) document.exitPointerLock();
  if (AC && !B.online){ if (p) AC.suspend(); else AC.resume(); }
}
$('#pauseBtn').addEventListener('click', () => togglePause(true));
$('#shotBtn').addEventListener('click', e => { e.stopPropagation(); recShot(); });
$('#recBtn').addEventListener('click', e => { e.stopPropagation(); recToggle(); });
$('#recPauseBtn').addEventListener('click', e => { e.stopPropagation(); recPause(); });
['pointerdown','touchstart','mousedown'].forEach(ev => ['#shotBtn','#recBtn','#recPauseBtn'].forEach(id => $(id).addEventListener(ev, e => e.stopPropagation())));
$('#resumeBtn').addEventListener('click', () => togglePause(false));
$('#quitBtn').addEventListener('click', () => { if (AC) AC.resume(); exitToGarage(); });
$('#toGarageBtn').addEventListener('click', exitToGarage);
$('#againBtn').addEventListener('click', () => {
  if (B && B.online){ $('#end').classList.add('hidden'); exitToGarage(); mpOpen(); return; }
  $('#end').classList.add('hidden'); exitToGarage(); matchOpen();
});

const touch = {joyId:null, jx:0, jy:0, ox:0, oy:0, aimId:null, ax:0, ay:0};
canvas.addEventListener('touchstart', e => {
  if (mode !== 'battle' || paused) return;
  e.preventDefault(); audio();
  for (const t of e.changedTouches){
    const q = toStage(t.clientX, t.clientY);
    if (q.x < VW*0.42 && touch.joyId === null){
      touch.joyId = t.identifier; touch.ox = q.x; touch.oy = q.y; touch.jx = touch.jy = 0;
      const jb = $('#joyBase'); jb.classList.remove('hidden'); jb.style.left = q.x+'px'; jb.style.top = q.y+'px';
      $('#joyKnob').style.transform = ''; $('#joyHint').classList.add('hidden');
    } else if (touch.aimId === null){ touch.aimId = t.identifier; touch.ax = q.x; touch.ay = q.y; }
  }
}, {passive:false});
canvas.addEventListener('touchmove', e => {
  if (mode !== 'battle') return;
  e.preventDefault();
  for (const t of e.changedTouches){
    if (t.identifier === touch.joyId){
      const q = toStage(t.clientX, t.clientY);
      let dx = q.x - touch.ox, dy = q.y - touch.oy; const d = Math.hypot(dx,dy), m = 50;
      if (d > m){ dx = dx/d*m; dy = dy/d*m; }
      touch.jx = dx/m; touch.jy = dy/m; $('#joyKnob').style.transform = `translate(${dx}px,${dy}px)`;
    } else if (t.identifier === touch.aimId){
      const k = zoom ? 0.0012 : 0.0055;
      const q = toStage(t.clientX, t.clientY);
      camYaw -= (q.x - touch.ax)*k; camPitch = clamp(camPitch - (q.y - touch.ay)*k, B && B.player && B.player.plane ? -1.25 : -0.65, B && B.player && B.player.plane ? 1.25 : 0.4);
      touch.ax = q.x; touch.ay = q.y;
    }
  }
}, {passive:false});
const touchEnd = e => {
  for (const t of e.changedTouches){
    if (t.identifier === touch.joyId){ touch.joyId = null; touch.jx = touch.jy = 0; $('#joyBase').classList.add('hidden'); }
    if (t.identifier === touch.aimId) touch.aimId = null;
  }
};
canvas.addEventListener('touchend', touchEnd); canvas.addEventListener('touchcancel', touchEnd);
const fireBtn = $('#fireBtn');
fireBtn.addEventListener('touchstart', e => { e.preventDefault(); audio(); firing = true; fireBtn.classList.add('on'); }, {passive:false});
const fireOff = e => { e.preventDefault(); firing = false; fireBtn.classList.remove('on'); };
fireBtn.addEventListener('touchend', fireOff); fireBtn.addEventListener('touchcancel', fireOff);
fireBtn.addEventListener('mousedown', () => { firing = true; }); fireBtn.addEventListener('mouseup', () => { firing = false; });
$('#torpBtn').addEventListener('touchstart', e => { e.preventDefault(); if (B && B.sea) fireTorpedoes(B.player, B.aimPoint); }, {passive:false});
$('#torpBtn').addEventListener('click', () => { if (B && B.sea && !TOUCH) fireTorpedoes(B.player, B.aimPoint); });
$('#lockBtn').addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); lockToggle(); }, {passive:false});
$('#lockBtn').addEventListener('click', () => { if (!TOUCH) lockToggle(); });
$('#zoomBtn').addEventListener('touchstart', e => { e.preventDefault(); if (B && B.player && B.player.plane) dropBomb(B.player); else setZoom(!zoom); }, {passive:false});
$('#zoomBtn').addEventListener('click', () => { if (TOUCH) return; if (B && B.player && B.player.plane) dropBomb(B.player); else setZoom(!zoom); });


/* ---- volba ovládání a tabulka ovládání ---- */
const CTRL = {
  pc:[
    ['Jízda', null],
    ['<kbd>W</kbd><kbd>S</kbd>', 'Jízda dopředu a dozadu (jde i šipkami)'],
    ['<kbd>A</kbd><kbd>D</kbd>', 'Zatáčení doleva a doprava'],
    ['Boj', null],
    ['Myš', 'Otáčení věže a míření (nejdřív klikni do hry)'],
    ['Levé tlačítko · <kbd>Mezerník</kbd>', 'Výstřel'],
    ['Pravé tlačítko · <kbd>Shift</kbd> · <kbd>C</kbd>', 'Zaměřovač (přiblížení)'],
    ['Letadlo', null],
    ['Myš', 'Kam se díváš, tam letadlo zatočí'],
    ['Levé tlačítko · <kbd>Mezerník</kbd>', 'Střelba z kanónů'],
    ['Pravé tlačítko · <kbd>B</kbd>', 'Shodit bombu (žlutý kroužek ukazuje dopad)'],
    ['<kbd>W</kbd><kbd>S</kbd>', 'Přidat a ubrat plyn'],
    ['<kbd>A</kbd><kbd>D</kbd>', 'Směrovka, jemné zatočení'],
    ['<kbd>E</kbd> · prostřední tlačítko', 'Zámek na nepřítele: přiblíží pohled a letadlo ho samo pronásleduje (znovu E zruší)'],
    ['Loď', null],
    ['<kbd>T</kbd>', 'Vypustit torpéda (jen lodě, které je mají)'],
    ['Hra s přáteli', null],
    ['<kbd>Tab</kbd>', 'Tabulka hráčů (drž)'],
    ['<kbd>Enter</kbd>', 'Napsat zprávu do chatu'],
    ['<kbd>1</kbd>–<kbd>6</kbd>', 'Rychlé zprávy týmu'],
    ['Ostatní', null],
    ['<kbd>F</kbd>', 'Vyfotit'],
    ['<kbd>R</kbd>', 'Začít a ukončit natáčení klipu (nejvíc 60 s)'],
    ['<kbd>P</kbd>', 'Pozastavit a pustit natáčení'],
    ['<kbd>M</kbd>', 'Vypnout a zapnout zvuk'],
    ['<kbd>H</kbd>', 'Tahle tabulka'],
    ['<kbd>Esc</kbd>', 'Pauza'],
  ],
  touch:[
    ['Jízda', null],
    ['Levý palec', 'Polož kamkoli na levou půlku a táhni: nahoru jízda, dolů couvání, do stran zatáčení'],
    ['Boj', null],
    ['Tah vpravo', 'Táhnutím prstu na pravé půlce otáčíš věží a míříš'],
    ['Pal', 'Výstřel (drž pro další)'],
    ['Zoom', 'Zaměřovač (přiblížení)'],
    ['Letadlo', null],
    ['Levý palec', 'Táhni a letadlo zatáčí, stoupá nebo klesá'],
    ['Pal · Bomba', 'Střelba z kanónů a shození bomby'],
    ['Zámek', 'Přiblíží pohled na nepřítele a letadlo ho pronásleduje'],
    ['Loď', null],
    ['Torpéda', 'Vypustit torpéda (jen lodě, které je mají)'],
    ['Hra s přáteli', null],
    ['Klepnutí na skóre', 'Tabulka hráčů'],
    ['💬', 'Rychlé zprávy'],
    ['Ostatní', null],
    ['📷', 'Vyfotit'],
    ['⏺ · ⏸', 'Natáčení klipu a jeho pozastavení'],
    ['🔊', 'Vypnout a zapnout zvuk'],
    ['?', 'Tahle tabulka'],
    ['II', 'Pauza'],
  ]
};
function ctrlRender(kind){
  $('#ctrlTabs').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.ct === kind));
  $('#ctrlTable').innerHTML = CTRL[kind].map(([k, v]) => v === null ? `<tr class="sub"><td colspan="2">${k}</td></tr>` : `<tr><td>${k}</td><td>${v}</td></tr>`).join('');
  $('#ctrlNote').textContent = (kind === 'touch') === TOUCH ? 'Tohle ovládání máš teď zapnuté.' : 'Teď máš zapnuté druhé ovládání. Přepneš ho v Nastavení.';
}
let ctrlWasPaused = false;
function ctrlOpen(){
  if (mode === 'battle' && B && !B.over && !paused){ togglePause(true); ctrlWasPaused = true; } else ctrlWasPaused = false;
  ctrlRender(TOUCH ? 'touch' : 'pc'); $('#ctrlMenu').classList.remove('hidden');
}
function ctrlClose(){ $('#ctrlMenu').classList.add('hidden'); }
function inputLabel(){ const b = $('#inputBtn'); if (b) b.textContent = TOUCH ? '🎮 Ovládání: telefon' : '🎮 Ovládání: počítač'; }
function inputSet(v){
  TOUCH = v === 'touch'; INPUT_PICK = v;
  try{ localStorage.setItem('tankodilna.input', v); }catch(e){}
  $('#inputMenu').classList.add('hidden'); inputLabel(); resize();
  if (mode === 'battle' && B){ $('#touchUI').classList.toggle('hidden', !TOUCH); $('#hud').classList.toggle('touch', TOUCH); }
}
$('#inputMenu').addEventListener('click', e => { const b = e.target.closest('[data-input]'); if (b) inputSet(b.dataset.input); });
$('#inputShowCtrl').addEventListener('click', () => { ctrlRender(TOUCH ? 'touch' : 'pc'); $('#ctrlMenu').classList.remove('hidden'); });
$('#inputBtn').addEventListener('click', () => { $('#setMenu').classList.add('hidden'); $('#inputMenu').classList.remove('hidden'); });
function rotLabel(){ const b = $('#rotBtn'); if (b) b.textContent = '📱 Na šířku: ' + ({auto:'auto', on:'vždy', off:'vypnuto'})[ROT_MODE]; }
$('#rotBtn').addEventListener('click', () => {
  ROT_MODE = ({auto:'on', on:'off', off:'auto'})[ROT_MODE];
  try{ localStorage.setItem('tankodilna.rot', ROT_MODE); }catch(e){}
  rotLabel(); resize();
});
rotLabel();
$('#ctrlTabs').addEventListener('click', e => { const b = e.target.closest('[data-ct]'); if (b) ctrlRender(b.dataset.ct); });
$('#ctrlClose').addEventListener('click', ctrlClose);
$('#helpBtn').addEventListener('click', e => { e.stopPropagation(); ctrlOpen(); });
['pointerdown','touchstart','mousedown'].forEach(ev => $('#helpBtn').addEventListener(ev, e => e.stopPropagation()));
$('#pauseCtrl').addEventListener('click', () => { ctrlRender(TOUCH ? 'touch' : 'pc'); $('#ctrlMenu').classList.remove('hidden'); });
addEventListener('keydown', e => {
  if (e.target && e.target.tagName === 'INPUT') return;
  if (e.code === 'KeyH' && !e.repeat){ if ($('#ctrlMenu').classList.contains('hidden')) ctrlOpen(); else ctrlClose(); }
  else if (e.code === 'Escape' && !$('#ctrlMenu').classList.contains('hidden')) ctrlClose();
});
inputLabel();
if (!INPUT_PICK) $('#inputMenu').classList.remove('hidden');

