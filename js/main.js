'use strict';
/* ================= LOOP ================= */
function checkRotate(){}
function resize(){
  const portrait = innerHeight > innerWidth;
  ROT = portrait && (ROT_MODE === 'on' || (ROT_MODE === 'auto' && (TOUCH || IS_PHONE)));
  resize.w = innerWidth; resize.h = innerHeight;
  VW = ROT ? innerHeight : innerWidth; VH = ROT ? innerWidth : innerHeight;
  const de = document.documentElement, st = $('#stage');
  de.classList.toggle('rot', ROT);
  st.style.width = ROT ? VW+'px' : ''; st.style.height = ROT ? VH+'px' : '';
  de.style.setProperty('--sw', VW+'px'); de.style.setProperty('--sh', VH+'px');
  de.classList.toggle('port', VH > VW);
  de.classList.toggle('h520', VW > VH && VH <= 520);
  de.classList.toggle('h440', VW > VH && VH <= 440);
  renderer.setSize(VW, VH);
  layoutGarageCam();
  if (B){ B.cam.aspect = VW/VH; B.cam.updateProjectionMatrix(); }
}
async function tryLandscape(){
  if (!(TOUCH || IS_PHONE) || tryLandscape.busy) return; tryLandscape.busy = true;
  try{
    const el = document.documentElement;
    if (!document.fullscreenElement && el.requestFullscreen) await el.requestFullscreen({navigationUI:'hide'});
  }catch(e){}
  try{ if (screen.orientation && screen.orientation.lock) await screen.orientation.lock('landscape'); }catch(e){}
  tryLandscape.busy = false; setTimeout(resize, 250);
}
addEventListener('resize', resize);
// některé vestavěné prohlížeče (Messenger, WhatsApp, Discord…) nehlásí změnu velikosti: hlídáme ji sami
setInterval(() => { if (innerWidth !== resize.w || innerHeight !== resize.h) resize(); }, 400);
if (window.visualViewport) visualViewport.addEventListener('resize', () => setTimeout(resize, 50));
addEventListener('orientationchange', () => setTimeout(resize, 200));
document.addEventListener('fullscreenchange', () => setTimeout(resize, 200));

let last = performance.now();
function loop(now){
  requestAnimationFrame(loop);
  const ms = now - last, dt = Math.min(0.05, ms/1000); last = now;
  if (mode === 'garage'){ garageTick(dt, now); renderer.render(gScene, gCam); }
  else if (B){
    if (!paused || B.online){ battleTick(dt); qualityFrame(ms); }
    renderer.render(B.scene, B.cam);
    if (REC.shot){ REC.shot = false; recPhoto(); }
  }
}
buildHarbor();
rebuildPreview(); renderTab(); renderSpec(); resize(); updateMusicBtn(); updateSoundBtns(); applyQuality(); acctBtnLabel();
document.querySelectorAll('[data-sound]').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); toggleSound(); }));
$('#mpBtn').addEventListener('click', mpOpen);
$('#mpName').addEventListener('input', e => { MP.name = e.target.value.slice(0, 16); store.set('tankodilna.mpname', MP.name); mpPresence(); mpRenderList(); acctBtnLabel(); });
$('#mpGames').addEventListener('click', e => { const b = e.target.closest('button[data-join]'); if (!b) return; $('#mpCode').value = b.dataset.join; mpJoinTyped(); });
$('#teams').addEventListener('click', e => { if (B && B.mp && e.target.closest('#mpsBox')) mpToggleBoard(); });
$('#board').addEventListener('click', e => { const b = e.target.closest('button[data-qc]'); if (b) mpQuick(+b.dataset.qc); });
$('#qcBtn').addEventListener('click', () => { const bar = $('#qcBar'); if (!bar.innerHTML) bar.innerHTML = QC.map((q, i) => `<button data-qc="${i}">${q}</button>`).join('') + '<button data-chat="1">Napsat zprávu…</button>'; bar.classList.toggle('hidden'); });
$('#qcBar').addEventListener('click', e => { const b = e.target.closest('button[data-qc]'); if (b) mpQuick(+b.dataset.qc); if (e.target.closest('button[data-chat]')) mpChatOpen(); });
$('#mpClose').addEventListener('click', () => $('#mpMenu').classList.add('hidden'));
$('#mpBots').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; MP.botN = clamp(+b.dataset.v || 0, 0, 8); store.set('tankodilna.mpbots', MP.botN); mpSetUI(); mpPresence(); });
$('#mpVote').addEventListener('click', e => { const b = e.target.closest('button[data-g]'); if (!b) return; const g = b.dataset.g; MP.vt[g] = g === 'dur' ? +b.dataset.v : b.dataset.v; store.set('tankodilna.vote', MP.vt); mpPresence(); $('#mpVote').dataset.h = ''; mpLobbyTick(); });
$('#matchBody').addEventListener('click', e => { const b = e.target.closest('button[data-g]'); if (!b) return; const g = b.dataset.g; SOLO[g] = g === 'dur' || g === 'bots' ? +b.dataset.v : b.dataset.v; store.set('tankodilna.solo', SOLO); matchOpen(); });
$('#matchClose').addEventListener('click', () => $('#matchMenu').classList.add('hidden'));
$('#matchGo').addEventListener('click', matchStart);
$('#chatIn').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter'){ e.preventDefault(); mpChatSend(); } else if (e.key === 'Escape'){ e.preventDefault(); $('#chatIn').value = ''; mpChatClose(); } });
$('#chatSend').addEventListener('click', mpChatSend);
$('#mpNew').addEventListener('click', async () => { if (await mpJoin(mpCodeGen())){ mpRenderList(); mpRenderGames(); mpRenderNow(); mpMsg('Hra založena. Pošli kód kamarádům.', true); } });
$('#mpJoinBtn').addEventListener('click', mpJoinTyped);
$('#mpNow').addEventListener('click', e => { if (e.target.closest('#mpShare')) mpShare(); });
addEventListener('hashchange', mpFromLink);
document.querySelectorAll('.overlay .card input').forEach(inp => inp.addEventListener('focus', () => setTimeout(() => { try{ inp.scrollIntoView({block:'center'}); }catch(e){} }, 60)));
$('#mpCode').addEventListener('keydown', e => { if (e.key === 'Enter'){ e.preventDefault(); mpJoinTyped(); } });
$('#mpTeam').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; MP.team = b.dataset.team; document.querySelectorAll('#mpTeam button').forEach(x => x.classList.toggle('on', x === b)); mpPresence(); mpRenderList(); });
$('#mpGo').addEventListener('click', async () => {
  const bad = mpDesignProblem(); if (bad){ mpShowProblem(bad); return; }
  if (!MP.gr){ if (!(await mpJoin(mpCodeGen()))) return; mpRenderList(); mpRenderGames(); mpRenderNow(); }
  const run = mpRunningMatch();
  if (run){ mpStartMatch(run.mt, run.el); return; }
  MP.rdy = MP.rdy ? 0 : 1; mpPresence(); mpLobbyTick();
});
if (isShip(design)) design = sanitize(null);
{ const k = store.get('tankodilna.kind', 'tank'); setKind(['plane', 'ship'].includes(k) ? k : 'tank'); }
$('#kindSw').addEventListener('click', e => { const b = e.target.closest('[data-kind]'); if (!b || b.dataset.kind === kind) return; setKind(b.dataset.kind); store.set('tankodilna.kind', kind); curTab = 'chassis'; renderTab(); });
makeScroll($('#tabBody'), 'y'); makeScroll($('#tabs'), 'x');
document.querySelectorAll('.overlay .card').forEach(c => makeScroll(c, 'y'));
$('#musicBtn').addEventListener('click', () => { musicOn = !musicOn; store.set('tankodilna.music', musicOn); updateMusicBtn(); audio(); if (musicOn) startMusic(); else stopMusic(); });
// na šířku otáčí hru samo CSS; přepnutí do celé obrazovky a zámek orientace na některých telefonech hru zamrazí, proto se už nevolá
const firstSound = () => { audio(); startMusic(); };
// když telefon ztratí grafický kontext (málo paměti, otočení, přepnutí aplikace), hra se sama načte znovu místo zamrznutí
renderer.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); try{ const d = dailySaved || design; if (d) store.set(KEYS().cur, d); }catch(_){} setTimeout(() => location.reload(), 600); }, false);
addEventListener('pointerdown', firstSound); addEventListener('keydown', firstSound);
requestAnimationFrame(loop);
window.__GAME_OK = true; { const nj = document.getElementById('nojs'); if (nj) nj.remove(); }
mpFromLink();
$('#setBtn').addEventListener('click', () => $('#setMenu').classList.remove('hidden'));
$('#setClose').addEventListener('click', () => $('#setMenu').classList.add('hidden'));
$('#qualBtn').addEventListener('click', qualityNext);
// instalace na plochu (Chrome a Edge ji nabídnou samy, tady je na ni tlačítko)
let installEv = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEv = e; $('#installBtn').classList.remove('hidden'); });
addEventListener('appinstalled', () => $('#installBtn').classList.add('hidden'));
$('#installBtn').addEventListener('click', () => { if (installEv) installEv.prompt(); });
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
