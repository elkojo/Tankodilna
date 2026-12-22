'use strict';
/* ================= ÚČET HRÁČE ================= */
const RANKS = [[0,'Vojín'],[10,'Svobodník'],[25,'Desátník'],[50,'Četař'],[100,'Rotný'],[200,'Rotmistr'],[350,'Poručík'],[500,'Nadporučík'],[800,'Kapitán'],[1200,'Major'],[1700,'Plukovník'],[2500,'Generál']];
const PROF_DEF = {kills:0, deaths:0, wins:0, losses:0, draws:0, matches:0, online:0, quits:0, best:0, since:Date.now()};
let PROF = Object.assign({}, PROF_DEF, store.get('tankodilna.profil', {}) || {});
for (const k in PROF_DEF) if (typeof PROF[k] !== 'number' || !isFinite(PROF[k]) || PROF[k] < 0) PROF[k] = PROF_DEF[k];
function rankIdx(k){ let i = 0; RANKS.forEach((r, j) => { if (k >= r[0]) i = j; }); return i; }
function rankBadge(i){
  // jednoduché výložky: proužky a hvězdy podle hodnosti
  const st = i < 4 ? i : i < 7 ? i - 3 : i - 6, star = i >= 4, gold = i >= 9;
  let g = `<svg class="ins" viewBox="0 0 54 54" aria-hidden="true"><path d="M6 6h42v34l-21 10-21-10z" fill="${gold ? '#8a6a1e' : '#3c4429'}" stroke="#26261c" stroke-width="2"/>`;
  if (!star) for (let k=0;k<st;k++) g += `<path d="M13 ${36 - k*8}l14-7 14 7" fill="none" stroke="#e3a83d" stroke-width="3.5"/>`;
  else { const n = Math.max(1, st), xs = n === 1 ? [27] : n === 2 ? [19, 35] : [15, 27, 39]; xs.forEach(x => { const p = []; for (let k=0;k<10;k++){ const a = -Math.PI/2 + k*Math.PI/5, rr = k%2 ? 3.2 : 7.5; p.push((x + Math.cos(a)*rr).toFixed(1) + ',' + (24 + Math.sin(a)*rr).toFixed(1)); } g += `<polygon points="${p.join(' ')}" fill="#e3a83d"/>`; }); }
  return g + '</svg>';
}
function profSave(){ store.set('tankodilna.profil', PROF); acctBtnLabel(); if (typeof socPush === 'function') socPush(); }
function acctBtnLabel(){ const b = $('#acctBtn'); if (b) b.textContent = `👤 ${(MP.name || '').trim() || 'Účet'} · ${RANKS[rankIdx(PROF.kills)][1]} · ⭐ ${CAREER.pts}`; }
function profRecord(res){
  if (!B || B.counted) return null;
  B.counted = true;
  const k = B.mp ? MP.kills : B.stats.kills, d = B.mp ? MP.deaths : (B.player && B.player.alive ? 0 : 1);
  const before = rankIdx(PROF.kills);
  PROF.kills += k; PROF.deaths += d; PROF.best = Math.max(PROF.best, k);
  if (res === 'quit') PROF.quits++;
  else { PROF.matches++; if (B.online) PROF.online++; if (res === 'win') PROF.wins++; else if (res === 'loss') PROF.losses++; else PROF.draws++; }
  profSave();
  const after = rankIdx(PROF.kills);
  return {k, aw:careerAward(res, k), up:after > before ? RANKS[after][1] : null};
}
function profEndRows(pr){
  if (!pr) return '';
  const a = pr.aw;
  return `${a.daily ? `<span class="up">Denní výzva splněna, +${DAILY_PTS} bodů!</span>` : a.chal && CAREER.day !== B.daily.day ? '<span class="up">Denní výzva zatím nesplněna, zkus to znovu.</span>' : ''}<span>Získané body (celkem ${CAREER.pts})</span><b>+${a.pts}</b>${pr.up ? `<span class="up">Povýšení: ${pr.up}!</span>` : ''}<span>Sestřely na účtu celkem</span><b>${PROF.kills}</b><span>Vítězství na účtu</span><b>${PROF.wins}</b>`;
}
/* ---- online účet: profil, zveřejněné tanky, přátelé, příspěvky ---- */
const SOC = {cmts:null, cmtAt:0, hidden:[], db:null, assets:null, pid:null, online:false, ro:false, ready:false, tab:'profil', view:null, tanks:[], friends:[], people:{}, all:null, allAt:0, writing:false, dirty:false, note:'', q:''};
(function(){ const v = store.get('tankodilna.soc', {}) || {}; SOC.tanks = Array.isArray(v.tanks) ? v.tanks.filter(t => t && typeof t.name === 'string' && t.d).slice(0, 12) : []; SOC.friends = Array.isArray(v.friends) ? v.friends.filter(x => typeof x === 'string').slice(0, 60) : []; })();
function socLocalSave(){ store.set('tankodilna.soc', {tanks:SOC.tanks, friends:SOC.friends}); }
const capUse = n => { try{ return (typeof claude !== 'undefined' && claude && claude.use) ? Promise.resolve(claude.use(n)).catch(() => null) : Promise.resolve(null); }catch(e){ return Promise.resolve(null); } };
const withTimeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej({code:'timeout'}), ms))]);
const STAT_KEYS = ['kills','deaths','wins','losses','draws','matches','online','best'];
const tsOk = v => { v = +v; return isFinite(v) && v > 0 ? v : 0; };
const numOk = v => { v = +v; return isFinite(v) && v >= 0 ? Math.min(Math.floor(v), 1e7) : 0; };
async function socInit(){
  const [db, u, as] = await Promise.all([capUse('db'), capUse('user'), capUse('assets')]);
  SOC.assets = as;
  let id = null; try{ id = u ? await u.id() : null; }catch(e){ id = null; }
  if (db && id){
    SOC.db = db; SOC.pid = id;
    try{
      const snap = await withTimeout(db.doc('profiles/' + id).get(), 10000);
      if (snap.exists) socMerge(snap.data() || {});
      SOC.online = true;
      let w = null; try{ w = u.can ? await u.can('data.write') : null; }catch(e){}
      if (w === false) SOC.ro = true; else socPush(true);
    }catch(e){ SOC.online = false; SOC.note = 'Online účet se teď nepodařilo načíst, hraje se jen v tomhle zařízení.'; }
  }
  SOC.ready = true;
  if (!$('#acctMenu').classList.contains('hidden')) acctRender();
}
function socMerge(d){
  // statistiky z jiného zařízení: u každého čísla platí vyšší hodnota
  const st = d.stats && typeof d.stats === 'object' ? d.stats : {};
  STAT_KEYS.forEach(k => { PROF[k] = Math.max(PROF[k] || 0, numOk(st[k])); });
  store.set('tankodilna.profil', PROF);
  if (!(MP.name || '').trim() && typeof d.name === 'string' && d.name.trim()){ MP.name = d.name.slice(0, 16); store.set('tankodilna.mpname', MP.name); if ($('#mpName')) $('#mpName').value = MP.name; }
  if (Array.isArray(d.hidden)) SOC.hidden = d.hidden.filter(x => typeof x === 'string').slice(-200);
  if (Array.isArray(d.friends)) d.friends.forEach(f => { if (typeof f === 'string' && f !== SOC.pid && !SOC.friends.includes(f) && SOC.friends.length < 60) SOC.friends.push(f); });
  if (Array.isArray(d.tanks)) d.tanks.forEach(t => { if (t && typeof t.name === 'string' && t.d && !SOC.tanks.some(x => x.name === t.name) && SOC.tanks.length < 12) SOC.tanks.push({id:String(t.id || Math.random().toString(36).slice(2)), name:t.name.slice(0, 22), d:t.d, at:tsOk(t.at)}); });
  socLocalSave(); acctBtnLabel();
}
function socDoc(){
  const stats = {}; STAT_KEYS.forEach(k => stats[k] = PROF[k] || 0);
  return {name:(MP.name || '').trim().slice(0, 16) || 'Hráč', stats, tanks:SOC.tanks, friends:SOC.friends, hidden:SOC.hidden.slice(-200), at:Date.now()};
}
function socPush(now){
  if (!SOC.online || SOC.ro) return;
  clearTimeout(SOC.pt); SOC.pt = setTimeout(socWrite, now ? 0 : 900);
}
async function socWrite(){
  if (SOC.writing){ SOC.dirty = true; return; }
  SOC.writing = true;
  try{ await SOC.db.doc('profiles/' + SOC.pid).set(socDoc()); SOC.err = ''; }
  catch(e){ SOC.err = (e && e.code) || 'chyba'; if (e && (e.code === 'invalid_argument' || e.code === 'not_granted' || e.code === 'permission_denied')){ SOC.ro = true; if (!$('#acctMenu').classList.contains('hidden')) acctRender(); } }
  SOC.writing = false;
  if (SOC.dirty){ SOC.dirty = false; socWrite(); }
}
function cleanProfile(id, d){
  d = d && typeof d === 'object' ? d : {};
  const st = {}; STAT_KEYS.forEach(k => st[k] = numOk(d.stats && d.stats[k]));
  return {id, name:typeof d.name === 'string' && d.name.trim() ? d.name.slice(0, 16) : 'Hráč', stats:st, tanks:Array.isArray(d.tanks) ? d.tanks.filter(t => t && typeof t.name === 'string' && t.d && typeof t.d === 'object').slice(0, 12) : [], friends:Array.isArray(d.friends) ? d.friends.filter(x => typeof x === 'string').slice(0, 60) : [], hidden:Array.isArray(d.hidden) ? d.hidden.filter(x => typeof x === 'string').slice(-200) : [], at:tsOk(d.at)};
}
async function socPeople(ids){
  const need = ids.filter(id => !SOC.people[id] || Date.now() - SOC.people[id].got > 30000);
  await Promise.all(need.map(id => withTimeout(SOC.db.doc('profiles/' + id).get(), 10000).then(sn => { SOC.people[id] = sn.exists ? Object.assign(cleanProfile(id, sn.data()), {got:Date.now()}) : {id, missing:true, name:'Hráč', stats:{}, tanks:[], friends:[], got:Date.now()}; }).catch(() => {})));
  return ids.map(id => SOC.people[id]).filter(Boolean);
}
async function socAllPlayers(){
  if (SOC.all && Date.now() - SOC.allAt < 30000) return SOC.all;
  const sn = await withTimeout(SOC.db.collection('profiles').orderBy('at', 'desc').limit(500).get(), 10000);
  SOC.all = sn.docs.map(d => cleanProfile(d.id, d.data())); SOC.allAt = Date.now();
  SOC.all.forEach(p => SOC.people[p.id] = Object.assign({}, p, {got:Date.now()}));
  return SOC.all;
}
function cleanTank(raw, from){
  if (isPlane(raw.d || raw)){ const pd = sanitizePlane(JSON.parse(JSON.stringify(raw.d || raw))); pd.name = (String(raw.name || pd.name || 'Letadlo').slice(0, 14) + (from ? ' (' + String(from).slice(0, 8) + ')' : '')).slice(0, 22); return pd; }
  const base = defaultDesign(), d = sanitize(JSON.parse(JSON.stringify(raw.d || raw)));
  if (d.kind === 'ship') return null;
  const keep = ['name','stickers','crew','mods','kind','decalHull','decalTurret'];
  for (const k in d){
    if (keep.includes(k)) continue;
    if (!(k in base)){ delete d[k]; continue; }
    if (typeof d[k] !== typeof base[k]) d[k] = base[k];
    else if (typeof base[k] === 'string' && /^#/.test(base[k]) && !/^#[0-9a-f]{6}$/i.test(d[k])) d[k] = base[k];
  }
  d.name = (String(raw.name || d.name || 'Tank').slice(0, 14) + (from ? ' (' + String(from).slice(0, 8) + ')' : '')).slice(0, 22);
  return d;
}
const esc = t => escapeHtml(t == null ? '' : String(t));
function agoTxt(t){ const m = Math.max(0, Math.round((Date.now() - t)/60000)); if (m < 1) return 'právě teď'; if (m < 60) return `před ${m} min`; const h = Math.round(m/60); if (h < 24) return `před ${h} h`; const d = Math.round(h/24); return d === 1 ? 'včera' : `před ${d} dny`; }
const mapNm = k => (MAPDEFS[k] && MAPDEFS[k].name) || '';
const modeNm = k => (MODES[k] && MODES[k].name) || '';

/* ---- záznamy z bitev: fotky a klipy vznikají jen ve hře ---- */
const REC = {shot:false, mr:null, chunks:[], t0:0, acc:0, paused:false, iv:0, dest:null, vs:null, urls:[]};
const recTime = () => (REC.acc + (REC.mr && !REC.paused ? performance.now() - REC.t0 : 0))/1000;
const IDB = {db:null,
  open(){ if (this.db) return Promise.resolve(this.db); return new Promise((res, rej) => { let r; try{ r = indexedDB.open('tankodilna', 1); }catch(e){ rej(e); return; } r.onupgradeneeded = () => r.result.createObjectStore('media', {keyPath:'id'}); r.onsuccess = () => { this.db = r.result; res(r.result); }; r.onerror = () => rej(r.error); r.onblocked = () => rej('blocked'); }); },
  async run(mode, fn){ const d = await this.open(); return new Promise((res, rej) => { const t = d.transaction('media', mode), q = fn(t.objectStore('media')); t.oncomplete = () => res(q && q.result); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error); }); }
};
const MEDIA_MEM = [];
async function mediaPut(o){ try{ await IDB.run('readwrite', st => st.put(o)); const i = MEDIA_MEM.findIndex(m => m.id === o.id); if (i >= 0) MEDIA_MEM.splice(i, 1); }catch(e){ const i = MEDIA_MEM.findIndex(m => m.id === o.id); if (i >= 0) MEDIA_MEM[i] = o; else MEDIA_MEM.unshift(o); } }
async function mediaAll(){ let a = []; try{ a = await IDB.run('readonly', st => st.getAll()) || []; }catch(e){} return MEDIA_MEM.concat(a).sort((x, y) => y.at - x.at); }
async function mediaDel(id){ const i = MEDIA_MEM.findIndex(m => m.id === id); if (i >= 0) MEDIA_MEM.splice(i, 1); try{ await IDB.run('readwrite', st => st.delete(id)); }catch(e){} }
async function mediaAdd(o){
  await mediaPut(o);
  const all = await mediaAll(), drafts = all.filter(m => !m.posted);
  for (const m of drafts.slice(24)) await mediaDel(m.id);   // nejvýš 24 neodeslaných záznamů
}
function recMeta(){ return {map:B && B.mapKey || '', mode:B && B.mp ? B.mode : '', kills:B ? (B.mp ? MP.kills : B.stats.kills) : 0}; }
function recShot(){ if (mode === 'battle' && B) REC.shot = true; }
function recPhoto(){
  const W = canvas.width, H = canvas.height, sc = Math.min(1, 1600/W), cv = document.createElement('canvas');
  cv.width = Math.round(W*sc); cv.height = Math.round(H*sc);
  const x = cv.getContext('2d');
  try{ x.drawImage(canvas, 0, 0, cv.width, cv.height); }catch(e){ return; }
  const f = Math.max(14, Math.round(cv.height*0.035));
  x.font = `${f}px 'Saira Stencil One', Impact, sans-serif`; x.textBaseline = 'bottom';
  const nm = 'TANKODÍLNA', sub = [mapNm(B.mapKey), (MP.name || '').trim()].filter(Boolean).join(' · ');
  x.fillStyle = 'rgba(20,22,18,.55)'; x.fillRect(0, cv.height - f*1.7, Math.max(x.measureText(nm).width, (x.font = `${Math.round(f*0.6)}px sans-serif`, x.measureText(sub).width)) + f*1.4, f*1.7);
  x.font = `${f}px 'Saira Stencil One', Impact, sans-serif`; x.fillStyle = '#e3a83d'; x.fillText(nm, f*0.6, cv.height - f*0.62);
  x.font = `600 ${Math.round(f*0.55)}px sans-serif`; x.fillStyle = '#f1ead2'; x.fillText(sub, f*0.62, cv.height - f*0.08);
  const fl = $('#snapFlash'); fl.style.transition = 'none'; fl.style.opacity = '0.75'; requestAnimationFrame(() => { fl.style.transition = 'opacity .4s'; fl.style.opacity = '0'; });
  cv.toBlob(bl => { if (!bl) return; mediaAdd(Object.assign({id:'m' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), type:'photo', blob:bl, at:Date.now(), w:cv.width, h:cv.height}, recMeta())).then(() => feed('📷 Fotka je v Účtu → Příspěvky', true)); }, 'image/jpeg', 0.88);
}
function recToggle(){ if (REC.mr) recStop(); else if (mode === 'battle' && B) recStart(); }
function recStart(){
  if (!canvas.captureStream || typeof MediaRecorder === 'undefined'){ feed('Tenhle prohlížeč neumí nahrávat klipy, fotky ale jdou', true); return; }
  let vs; try{ vs = canvas.captureStream(30); }catch(e){ feed('Nahrávání se nepovedlo spustit', true); return; }
  const tracks = vs.getVideoTracks().slice();
  try{ audio(); if (AC && master){ REC.dest = REC.dest || AC.createMediaStreamDestination(); master.connect(REC.dest); REC.dest.stream.getAudioTracks().forEach(t => tracks.push(t)); } }catch(e){}
  const types = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4;codecs=avc1,mp4a', 'video/mp4'];
  const mt = types.find(t => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t)) || '';
  let mr; try{ mr = new MediaRecorder(new MediaStream(tracks), mt ? {mimeType:mt, videoBitsPerSecond:1800000} : {videoBitsPerSecond:1800000}); }catch(e){ vs.getTracks().forEach(t => t.stop()); feed('Nahrávání se nepovedlo spustit', true); return; }
  REC.chunks = []; REC.vs = vs; REC.meta = recMeta();
  mr.ondataavailable = e => { if (e.data && e.data.size) REC.chunks.push(e.data); };
  mr.onstop = () => {
    const dur = Math.round(REC.fin*10)/10, blob = new Blob(REC.chunks, {type:(mr.mimeType || mt || 'video/webm')});
    REC.chunks = [];
    try{ if (REC.dest) master.disconnect(REC.dest); }catch(e){}
    if (REC.vs) REC.vs.getTracks().forEach(t => t.stop()); REC.vs = null;
    if (blob.size > 19.5*1024*1024) feed('Klip je moc velký na zveřejnění, natoč kratší', true);
    if (blob.size > 2000 && dur >= 1) mediaAdd(Object.assign({id:'m' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), type:'clip', blob, at:Date.now(), dur}, REC.meta)).then(() => feed(`🎬 Klip (${Math.round(dur)} s) je v Účtu → Příspěvky`, true));
  };
  try{ mr.start(1000); }catch(e){ feed('Nahrávání se nepovedlo spustit', true); return; }
  REC.mr = mr; REC.t0 = performance.now(); REC.acc = 0; REC.paused = false;
  clearInterval(REC.iv); REC.iv = setInterval(recUI, 250); recUI();
}
function recStop(){
  const mr = REC.mr; REC.fin = recTime(); REC.mr = null; REC.paused = false; clearInterval(REC.iv); recUI();
  if (mr && mr.state !== 'inactive'){ try{ mr.stop(); }catch(e){} }
}
function recPause(){
  const mr = REC.mr; if (!mr || !mr.pause) return;
  try{
    if (!REC.paused){ mr.pause(); REC.acc += performance.now() - REC.t0; REC.paused = true; feed('⏸ Natáčení pozastaveno, P nebo ▶ pokračuje', true); }
    else { mr.resume(); REC.t0 = performance.now(); REC.paused = false; }
  }catch(e){}
  recUI();
}
const REC_MAX = 60;
function recUI(){
  const b = $('#recBtn'), pb = $('#recPauseBtn'); if (!b) return;
  if (REC.mr){
    const t = recTime(); if (t >= REC_MAX){ recStop(); feed(`Klip má maximální délku ${REC_MAX} s`, true); return; }
    b.classList.add('on'); b.classList.toggle('paused', REC.paused);
    b.textContent = `■ ${Math.floor(t/60)}:${String(Math.floor(t%60)).padStart(2, '0')}`;
    if (pb){ pb.classList.toggle('hidden', !REC.mr.pause); pb.textContent = REC.paused ? '▶' : '⏸'; pb.title = REC.paused ? 'Pokračovat v natáčení (P)' : 'Pozastavit natáčení (P)'; }
  } else { b.classList.remove('on', 'paused'); b.textContent = '⏺'; if (pb) pb.classList.add('hidden'); }
}
async function shrinkPhoto(blob, maxW, q){
  const url = URL.createObjectURL(blob);
  try{
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    const sc = Math.min(1, maxW/img.width), cv = document.createElement('canvas'); cv.width = Math.round(img.width*sc); cv.height = Math.round(img.height*sc);
    cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
    return cv.toDataURL('image/jpeg', q);
  } finally { URL.revokeObjectURL(url); }
}
async function socPost(m, cap){
  cap = String(cap || '').trim().slice(0, 120);
  if (!SOC.online || SOC.ro){ m.posted = 'local'; m.cap = cap; m.pat = Date.now(); await mediaPut(m); return 'local'; }
  let asset = null, img = null;
  if (SOC.assets){ try{ const r = await SOC.assets.upload(m.blob, {type:(m.blob.type || (m.type === 'clip' ? 'video/webm' : 'image/jpeg')).split(';')[0]}); asset = r && r.id; }catch(e){ asset = null; } }
  if (!asset){
    if (m.type !== 'photo') throw {code:'noclip'};
    img = await shrinkPhoto(m.blob, 960, 0.72); if (img.length > 200000) img = await shrinkPhoto(m.blob, 640, 0.6);
  }
  const ref = SOC.db.collection('profiles/' + SOC.pid + '/posts').doc();
  await ref.set({type:m.type, asset, img, cap, map:m.map || '', mode:m.mode || '', kills:numOk(m.kills), dur:+m.dur || 0, at:Date.now()});
  m.posted = ref.id; m.cap = cap; m.pat = Date.now(); await mediaPut(m);
  return 'online';
}
async function socFeed(){
  const ids = [SOC.pid].concat(SOC.friends.slice(0, 40));
  const got = await Promise.all(ids.map(id => withTimeout(SOC.db.collection('profiles/' + id + '/posts').orderBy('at', 'desc').limit(12).get(), 10000).then(sn => sn.docs.map(d => Object.assign({}, d.data(), {id:d.id, pid:id}))).catch(() => [])));
  return got.flat().filter(p => p && (p.type === 'photo' || p.type === 'clip')).sort((a, b) => tsOk(b.at) - tsOk(a.at)).slice(0, 40);
}
const ASSET_RE = /^[A-Za-z0-9_-]{6,80}$/, IMG_RE = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/;
function mediaTag(p){
  if (p.url) return p.type === 'clip' ? `<video src="${p.url}" controls playsinline preload="metadata"></video>` : `<img src="${p.url}" alt="Fotka z bitvy" loading="lazy">`;
  if (typeof p.asset === 'string' && ASSET_RE.test(p.asset)){ const u = '/_blob/' + p.asset; return p.type === 'clip' ? `<video src="${u}" controls playsinline preload="metadata"></video>` : `<img src="${u}" alt="Fotka z bitvy" loading="lazy">`; }
  if (p.type === 'photo' && typeof p.img === 'string' && IMG_RE.test(p.img)) return `<img src="${p.img}" alt="Fotka z bitvy" loading="lazy">`;
  return '<p class="anote" style="padding:10px">Záznam se nepodařilo načíst.</p>';
}
function postTags(p){
  const t = [p.type === 'clip' ? `Klip${p.dur ? ' ' + Math.round(p.dur) + ' s' : ''}` : 'Fotka', mapNm(p.map), modeNm(p.mode), p.kills ? `${numOk(p.kills)} sestřelů` : ''].filter(Boolean);
  return t.map(x => `<span class="tag">${esc(x)}</span>`).join('');
}
function socRevoke(){ REC.urls.forEach(u => URL.revokeObjectURL(u)); REC.urls = []; }


/* ---- komentáře: každý hráč má jeden dokument comments/<id> se svými komentáři ---- */
async function socComments(force){
  if (!SOC.online) return {};
  if (!force && SOC.cmts && Date.now() - SOC.cmtAt < 20000) return SOC.cmts;
  const map = {};
  try{
    const sn = await withTimeout(SOC.db.collection('comments').limit(500).get(), 10000);
    sn.docs.forEach(d => {
      const v = d.data() || {}, nm = typeof v.name === 'string' && v.name.trim() ? v.name.slice(0, 16) : 'Hráč';
      (Array.isArray(v.list) ? v.list : []).forEach(c => {
        if (!c || typeof c.p !== 'string' || typeof c.t !== 'string' || typeof c.id !== 'string') return;
        (map[c.p] = map[c.p] || []).push({id:c.id, by:d.id, name:nm, t:c.t.slice(0, 200), at:tsOk(c.at)});
      });
    });
    for (const k in map) map[k].sort((a, b) => a.at - b.at);
  }catch(e){ return SOC.cmts || {}; }
  SOC.cmts = map; SOC.cmtAt = Date.now();
  return map;
}
let cmtWriting = Promise.resolve();
function socCmtWrite(mut){
  // zápisy do vlastního dokumentu jeden po druhém
  cmtWriting = cmtWriting.then(async () => {
    const ref = SOC.db.doc('comments/' + SOC.pid);
    let list = [];
    try{ const sn = await ref.get(); if (sn.exists && Array.isArray((sn.data() || {}).list)) list = sn.data().list.filter(c => c && typeof c.id === 'string'); }catch(e){}
    list = mut(list).slice(-150);
    await ref.set({name:(MP.name || '').trim().slice(0, 16) || 'Hráč', list, at:Date.now()});
  });
  return cmtWriting;
}
function cmtBlock(p, map, postOwner){
  const key = p.pid + '/' + p.id, all = (map[key] || []).filter(c => !(postOwner && postOwner.hidden && postOwner.hidden.includes(c.id))), open = SOC.cOpen && SOC.cOpen[key];
  const shown = open ? all : all.slice(-3);
  let h = `<div class="cmts" data-ckey="${esc(key)}">`;
  if (all.length > shown.length) h += `<button class="clink" data-cmore="${esc(key)}">Zobrazit všech ${all.length} komentářů</button>`;
  h += shown.map(c => `<div class="cmt"><b>${esc(c.by === SOC.pid ? ((MP.name || '').trim() || 'Ty') : c.name)}</b> ${esc(c.t)} <span>${esc(agoTxt(c.at))}</span>${c.by === SOC.pid ? ` <button class="clink" data-cdel="${esc(c.id)}">smazat</button>` : p.pid === SOC.pid ? ` <button class="clink" data-chide="${esc(c.id)}">skrýt</button>` : ''}</div>`).join('');
  if (SOC.online && !SOC.ro) h += `<div class="cnew"><input data-cin="${esc(key)}" maxlength="200" placeholder="Napiš komentář…" autocomplete="off"><button class="mini" data-csend="${esc(key)}">Poslat</button></div>`;
  return h + '</div>';
}

/* ---- okno účtu ---- */
// přátelé potřebují online účet, bez něj by záložka byla jen prázdná
function acctOpen(){
  $('#acctTabs [data-at="friends"]').classList.toggle('hidden', !SOC.online);
  $('#acctName').value = MP.name || '';
  SOC.view = null; acctRender();
  $('#acctMenu').classList.remove('hidden');
}
function acctTabsUI(){ $('#acctTabs').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.at === SOC.tab && !SOC.view)); }
function statGrid(st){
  const kd = st.deaths ? (st.kills/st.deaths).toFixed(2).replace('.', ',') : String(st.kills);
  const wr = st.matches ? Math.round(st.wins/st.matches*100) : 0;
  const cell = (v, t) => `<div><b>${v}</b><span>${t}</span></div>`;
  return `<div class="astats">${cell(st.kills, 'Sestřely')}${cell(st.wins, 'Vítězství')}${cell(st.losses, 'Porážky')}${cell(st.matches, 'Odehrané bitvy')}${cell(st.online, 'Bitvy s přáteli')}${cell(st.deaths, 'Zničen')}${cell(kd, 'Sestřely na zničení')}${cell(wr + ' %', 'Úspěšnost')}${cell(st.best, 'Nejvíc v 1 bitvě')}</div>`;
}
function rankHead(kills){
  const i = rankIdx(kills), nx = RANKS[i+1], cur = RANKS[i], prog = nx ? (kills - cur[0])/(nx[0] - cur[0]) : 1;
  return `<div class="rank">${rankBadge(i)}<div style="flex:1"><b>${cur[1]}</b><small>${nx ? `Do hodnosti ${nx[1]} zbývá ${nx[0] - kills} sestřelů` : 'Nejvyšší hodnost'}</small><div class="bar"><i style="width:${Math.round(prog*100)}%"></i></div></div></div>`;
}
function socStatusNote(){
  if (!SOC.ready) return 'Načítám online účet…';
  if (SOC.online && !SOC.ro) return 'Účet je online: přátelé uvidí tvoje statistiky, zveřejněné tanky a příspěvky. Statistiky se nedají vynulovat.';
  if (SOC.online && SOC.ro) return 'Tady si můžeš profily jen prohlížet. Ukládat, přidávat přátele a zveřejňovat jde, když ti autor hry dá přístup k úpravám.';
  return SOC.note || 'Účet, statistiky, fotky a klipy se ukládají jen v tomhle prohlížeči.';
}
function acctRender(){
  acctTabsUI();
  const body = $('#acctBody');
  if (SOC.view) return acctFriendView(SOC.view);
  const t = SOC.tab;
  if (t === 'profil'){
    body.innerHTML = rankHead(PROF.kills) + statGrid(PROF) + `<p class="anote">⭐ ${CAREER.pts} bodů. Za body odemykáš v dílně nové podvozky, trupy a zbraně.</p>` + `<p class="anote">${PROF.draws ? `Remízy: ${PROF.draws}. ` : ''}${PROF.quits ? `Nedohrané bitvy: ${PROF.quits}. ` : ''}${esc(socStatusNote())}</p>`;
  } else if (t === 'tanks') acctTanks();
  else if (t === 'friends') acctFriends();
  else acctPosts();
}
function hangarAll(){ return store.get('tankodilna.designs', []).filter(d => d && d.kind !== 'ship').concat(store.get('tankodilna.planes', []).filter(isPlane)); }
function acctTanks(){
  const list = hangarAll();
  let h = `<p class="anote">Zveřejněné tanky a letadla uvidí tvoji přátelé a můžou si je zkopírovat do svého hangáru. Nejvíc 12 kusů.</p><div class="asec">Tanky a letadla v hangáru</div>`;
  if (!list.length) h += `<p class="anote">Hangár je prázdný. V dílně tank pojmenuj a klepni na Uložit.</p>`;
  list.forEach((d, i) => {
    const pub = SOC.tanks.find(x => x.name === d.name), changed = pub && JSON.stringify(pub.d) !== JSON.stringify(d);
    h += `<div class="arow"><div class="who"><b>${esc(d.name)}</b><span>${isPlane(d) ? esc((FRAMES[d.frame] || {}).name || '') + ', ' + esc((GUNS[d.arm] || {}).name || '') : esc(CHASSIS[d.chassis] ? CHASSIS[d.chassis].name : '') + ', ' + esc(GUNS[d.gun] ? GUNS[d.gun].name : '')}${pub ? ' · zveřejněný' : ''}</span></div>${changed ? `<button class="mini" data-tpub="${i}">Aktualizovat</button>` : ''}${pub ? `<button class="mini warn" data-thide="${esc(d.name)}">Skrýt</button>` : `<button class="mini go" data-tpub="${i}">Zveřejnit</button>`}</div>`;
  });
  const orphans = SOC.tanks.filter(x => !list.some(d => d.name === x.name));
  if (orphans.length){ h += `<div class="asec">Zveřejněné, už ne v hangáru</div>`; orphans.forEach(x => h += `<div class="arow"><div class="who"><b>${esc(x.name)}</b></div><button class="mini warn" data-thide="${esc(x.name)}">Skrýt</button></div>`); }
  $('#acctBody').innerHTML = h;
}
function friendRow(p, extra){
  return `<div class="arow">${rankBadge(rankIdx(p.stats.kills || 0))}<div class="who"><b>${esc(p.name)}</b><span>${esc(RANKS[rankIdx(p.stats.kills || 0)][1])} · ${numOk(p.stats.kills)} sestřelů · ${numOk(p.stats.wins)} vítězství${p.tanks && p.tanks.length ? ` · ${p.tanks.length} tanků` : ''}</span></div>${extra}</div>`;
}
async function acctFriends(){
  const body = $('#acctBody');
  if (!SOC.online){ body.innerHTML = `<p class="anote">${esc(socStatusNote())}</p>`; return; }
  body.innerHTML = `${SOC.ro ? `<p class="anote">${esc(socStatusNote())}</p>` : ''}<div class="asearch"><input id="frQ" placeholder="Hledat hráče podle jména" autocomplete="off" spellcheck="false" maxlength="16" value="${esc(SOC.q)}"><button class="mini" id="frGo">Hledat</button></div><div id="frRes"></div><div class="asec">Moji přátelé</div><div id="frList"><p class="anote">Načítám…</p></div><div id="frBack"></div>`;
  if (SOC.q) socSearch();
  const ps = await socPeople(SOC.friends);
  if (SOC.tab !== 'friends' || SOC.view || !$('#frList')) return;
  $('#frList').innerHTML = ps.length ? ps.map(p => friendRow(p, `${p.missing ? '' : `<button class="mini" data-fview="${esc(p.id)}">Profil</button>`}${SOC.ro ? '' : `<button class="mini warn" data-fdel="${esc(p.id)}">Odebrat</button>`}`)).join('') : '<p class="anote">Zatím nikoho nemáš. Najdi kamaráda podle jména, které si nastavil ve hře.</p>';
  try{
    const sn = await withTimeout(SOC.db.collection('profiles').where('friends', 'array-contains', SOC.pid).limit(60).get(), 10000);
    const back = sn.docs.map(d => cleanProfile(d.id, d.data())).filter(p => p.id !== SOC.pid && !SOC.friends.includes(p.id));
    if (back.length && $('#frBack') && !SOC.view) $('#frBack').innerHTML = `<div class="asec">Přidali si tě</div>` + back.map(p => friendRow(p, `<button class="mini" data-fview="${esc(p.id)}">Profil</button>${SOC.ro ? '' : `<button class="mini go" data-fadd="${esc(p.id)}">Přidat</button>`}`)).join('');
  }catch(e){}
}
async function socSearch(){
  const q = SOC.q.trim().toLowerCase(), box = $('#frRes'); if (!box) return;
  if (!q){ box.innerHTML = ''; return; }
  box.innerHTML = '<p class="anote">Hledám…</p>';
  let all = []; try{ all = await socAllPlayers(); }catch(e){ box.innerHTML = '<p class="anote">Hledání teď nejde, zkus to za chvíli.</p>'; return; }
  const hits = all.filter(p => p.id !== SOC.pid && p.name.toLowerCase().includes(q)).slice(0, 15);
  if (!$('#frRes')) return;
  box.innerHTML = `<div class="asec">Nalezení hráči</div>` + (hits.length ? hits.map(p => friendRow(p, `<button class="mini" data-fview="${esc(p.id)}">Profil</button>${SOC.ro ? '' : SOC.friends.includes(p.id) ? '<span class="tag">přítel</span>' : `<button class="mini go" data-fadd="${esc(p.id)}">Přidat</button>`}`)).join('') : '<p class="anote">Nikoho takového jsme nenašli. Hráč se objeví, až si hru jednou otevře.</p>');
}
async function acctFriendView(id){
  const body = $('#acctBody');
  body.innerHTML = `<button class="aback" data-fback="1">← Zpět</button><p class="anote">Načítám profil…</p>`;
  SOC.people[id] && (SOC.people[id].got = 0);
  const [p] = await socPeople([id]);
  if (SOC.view !== id) return;
  if (!p || p.missing){ body.innerHTML = `<button class="aback" data-fback="1">← Zpět</button><p class="anote">Tenhle profil se nepodařilo načíst.</p>`; return; }
  const fr = SOC.friends.includes(id), mutual = p.friends.includes(SOC.pid);
  let h = `<button class="aback" data-fback="1">← Zpět</button><div class="arow" style="border:0"><div class="who"><b style="font-size:24px">${esc(p.name)}</b><span>${fr ? (mutual ? 'Vzájemní přátelé' : 'Máš ho v přátelích') : mutual ? 'Přidal si tě do přátel' : 'Hráč'}</span></div>${SOC.ro ? '' : fr ? `<button class="mini warn" data-fdel="${esc(id)}">Odebrat</button>` : `<button class="mini go" data-fadd="${esc(id)}">Přidat do přátel</button>`}</div>`;
  h += rankHead(p.stats.kills) + statGrid(p.stats);
  h += `<div class="asec">Zveřejněné tanky</div>` + (p.tanks.length ? p.tanks.map((t, i) => `<div class="arow"><div class="who"><b>${esc(t.name)}</b><span>${isPlane(t.d) ? esc((FRAMES[t.d.frame] || {}).name || 'Letadlo') + ', ' + esc((GUNS[t.d.arm] || {}).name || '') : esc(CHASSIS[t.d.chassis] ? CHASSIS[t.d.chassis].name : '') + ', ' + esc(GUNS[t.d.gun] ? GUNS[t.d.gun].name : '')}</span></div><button class="mini go" data-tcopy="${i}">Do hangáru</button></div>`).join('') : '<p class="anote">Žádné zveřejněné tanky.</p>');
  h += `<div class="asec">Příspěvky</div><div class="posts" id="fvPosts"><p class="anote">Načítám…</p></div>`;
  body.innerHTML = h;
  let posts = [];
  try{ const sn = await withTimeout(SOC.db.collection('profiles/' + id + '/posts').orderBy('at', 'desc').limit(20).get(), 10000); posts = sn.docs.map(d => Object.assign({}, d.data(), {id:d.id, pid:id})); }catch(e){}
  const cmap = await socComments();
  if (SOC.view !== id || !$('#fvPosts')) return;
  $('#fvPosts').innerHTML = posts.length ? posts.map(x => postCard(x, p.name, false, cmtBlock(x, cmap, p))).join('') : '<p class="anote">Zatím nic nezveřejnil.</p>';
}
function postCard(p, name, mine, cm){
  return `<div class="post"><div class="ph"><b>${esc(name)}</b><span>${esc(agoTxt(tsOk(p.at || p.pat)))}</span></div>${mediaTag(p)}${p.cap ? `<div class="pc">${esc(String(p.cap).slice(0, 120))}</div>` : ''}<div class="pa">${postTags(p)}${mine ? `<span style="flex:1"></span><button class="mini warn" data-pdel="${esc(p.id)}">Smazat</button>` : ''}</div>${cm || ''}</div>`;
}
async function acctPosts(){
  const body = $('#acctBody');
  socRevoke();
  const media = await mediaAll();
  if (SOC.tab !== 'posts' || SOC.view) return;
  const drafts = media.filter(m => !m.posted), localPosted = media.filter(m => m.posted === 'local');
  const url = m => { const u = URL.createObjectURL(m.blob); REC.urls.push(u); return u; };
  let h = `<p class="anote">Fotky a klipy vznikají jen během bitvy: ${TOUCH ? '📷 fotka, ⏺ klip (nejvíc 60 s, ⏸ natáčení pozastaví)' : 'F nebo 📷 fotka, R nebo ⏺ klip (nejvíc 60 s, P nebo ⏸ natáčení pozastaví)'}. Nahrát sem věci z galerie nejde.</p>`;
  h += `<div class="asec">Záznamy z bitev (${drafts.length})</div>`;
  h += drafts.length ? `<div class="posts">${drafts.map(m => `<div class="post" data-mid="${esc(m.id)}"><div class="ph"><b>${m.type === 'clip' ? 'Klip' : 'Fotka'}</b><span>${esc(agoTxt(m.at))}</span></div>${mediaTag({type:m.type, url:url(m)})}<div class="pa">${postTags(m)}</div><div class="pa"><input data-cap="${esc(m.id)}" maxlength="120" placeholder="Popisek (nepovinné)"><button class="mini go" data-mpost="${esc(m.id)}">Zveřejnit</button><button class="mini warn" data-mdel="${esc(m.id)}">Smazat</button></div></div>`).join('')}</div>` : '<p class="anote">Zatím žádné. Vyfoť nebo nahraj něco v bitvě.</p>';
  h += `<div class="asec">${SOC.online ? 'Příspěvky tvoje a přátel' : 'Na účtu'}</div><div class="posts" id="feedBox">${SOC.online ? '<p class="anote">Načítám…</p>' : ''}</div>`;
  body.innerHTML = h;
  if (!SOC.online){
    $('#feedBox').innerHTML = (localPosted.length ? localPosted.map(m => postCard({type:m.type, url:url(m), cap:m.cap, map:m.map, mode:m.mode, kills:m.kills, dur:m.dur, at:m.pat || m.at, id:'L:' + m.id}, (MP.name || '').trim() || 'Ty', true)).join('') : '') + `<p class="anote">${esc(socStatusNote())}</p>`;
    return;
  }
  const [posts, cmap] = await Promise.all([socFeed(), socComments(), socPeople(SOC.friends)]);
  if (SOC.tab !== 'posts' || SOC.view || !$('#feedBox')) return;
  $('#feedBox').innerHTML = posts.length ? posts.map(p => postCard(p, p.pid === SOC.pid ? ((MP.name || '').trim() || 'Ty') + ' (ty)' : (SOC.people[p.pid] ? SOC.people[p.pid].name : 'Hráč'), p.pid === SOC.pid, cmtBlock(p, cmap, p.pid === SOC.pid ? {hidden:SOC.hidden} : SOC.people[p.pid]))).join('') : '<p class="anote">Zatím tu nic není. Zveřejni první záznam z bitvy, nebo si přidej přátele.</p>';
}
$('#acctTabs').addEventListener('click', e => { const b = e.target.closest('button[data-at]'); if (!b) return; SOC.tab = b.dataset.at; SOC.view = null; acctRender(); });
$('#acctBody').addEventListener('input', e => { if (e.target.id === 'frQ'){ SOC.q = e.target.value; clearTimeout(SOC.qt); SOC.qt = setTimeout(socSearch, 350); } });
$('#acctBody').addEventListener('keydown', e => { e.stopPropagation(); if (e.target.id === 'frQ' && e.key === 'Enter'){ e.preventDefault(); socSearch(); } if (e.target.dataset && e.target.dataset.cin && e.key === 'Enter'){ e.preventDefault(); const b = $('#acctBody').querySelector(`button[data-csend="${CSS.escape(e.target.dataset.cin)}"]`); if (b) b.click(); } });
$('#acctBody').addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return;
  const ds = b.dataset;
  if (ds.fback){ SOC.view = null; acctRender(); return; }
  if (ds.cmore){ (SOC.cOpen = SOC.cOpen || {})[ds.cmore] = true; cmtRefresh(); return; }
  if (ds.csend){
    const inp = $('#acctBody').querySelector(`input[data-cin="${CSS.escape(ds.csend)}"]`), t = inp ? inp.value.trim().slice(0, 200) : '';
    if (!t) return;
    b.disabled = true; b.textContent = '…';
    try{ const id = 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); await socCmtWrite(list => list.concat([{id, p:ds.csend, t, at:Date.now()}])); SOC.cmtAt = 0; cmtRefresh(); }
    catch(err){ b.disabled = false; b.textContent = 'Znovu'; }
    return;
  }
  if (ds.cdel){ try{ await socCmtWrite(list => list.filter(c => c.id !== ds.cdel)); SOC.cmtAt = 0; cmtRefresh(); }catch(err){ b.textContent = 'nejde'; } return; }
  if (ds.chide){ if (!SOC.hidden.includes(ds.chide)){ SOC.hidden.push(ds.chide); socPush(true); } cmtRefresh(); return; }
  if (b.id === 'frGo'){ socSearch(); return; }
  if (ds.fview){ SOC.view = ds.fview; acctTabsUI(); acctFriendView(ds.fview); return; }
  if (ds.fadd){ if (!SOC.friends.includes(ds.fadd) && ds.fadd !== SOC.pid){ if (SOC.friends.length >= 60) return; SOC.friends.push(ds.fadd); socLocalSave(); socPush(true); } SOC.view ? acctFriendView(SOC.view) : acctFriends(); return; }
  if (ds.fdel){ if (ds.sure !== '1'){ ds.sure = '1'; b.textContent = 'Opravdu?'; return; } SOC.friends = SOC.friends.filter(x => x !== ds.fdel); socLocalSave(); socPush(true); SOC.view ? acctFriendView(SOC.view) : acctFriends(); return; }
  if (ds.tpub !== undefined){
    const list = hangarAll(), d = list[+ds.tpub]; if (!d) return;
    const i = SOC.tanks.findIndex(x => x.name === d.name);
    if (i < 0 && SOC.tanks.length >= 12){ b.textContent = 'Max 12'; return; }
    const rec = {id:i >= 0 ? SOC.tanks[i].id : Math.random().toString(36).slice(2, 10), name:String(d.name).slice(0, 22), d:JSON.parse(JSON.stringify(d)), at:Date.now()};
    if (JSON.stringify(rec).length > 24000){ b.textContent = 'Moc velký'; return; }
    if (i >= 0) SOC.tanks[i] = rec; else SOC.tanks.push(rec);
    socLocalSave(); socPush(true); acctTanks(); return;
  }
  if (ds.thide !== undefined){ SOC.tanks = SOC.tanks.filter(x => x.name !== ds.thide); socLocalSave(); socPush(true); acctTanks(); return; }
  if (ds.tcopy !== undefined){
    const p = SOC.people[SOC.view], t = p && p.tanks[+ds.tcopy]; if (!t) return;
    const d = cleanTank(t, p.name); if (!d){ b.textContent = 'Nejde'; return; }
    const LK = isPlane(d) ? 'tankodilna.planes' : 'tankodilna.designs', list = store.get(LK, []); let nm = d.name, n = 2; while (list.some(x => x.name === nm)) nm = (d.name.slice(0, 19) + ' ' + n++);
    d.name = nm; list.unshift(d);
    if (store.set(LK, list)){ b.textContent = 'V hangáru ✓'; b.disabled = true; if (typeof curTab !== 'undefined' && curTab === 'hangar') renderTab(); } else b.textContent = 'Plno';
    return;
  }
  if (ds.mdel){ if (ds.sure !== '1'){ ds.sure = '1'; b.textContent = 'Opravdu?'; return; } await mediaDel(ds.mdel); acctPosts(); return; }
  if (ds.mpost){
    const m = (await mediaAll()).find(x => x.id === ds.mpost); if (!m || m.posted || b.disabled) return;
    const inp = $('#acctBody').querySelector(`input[data-cap="${CSS.escape(ds.mpost)}"]`);
    b.disabled = true; b.textContent = 'Nahrávám…';
    try{ await socPost(m, inp ? inp.value : ''); acctPosts(); }
    catch(err){ b.disabled = false; b.textContent = 'Zveřejnit'; const row = b.closest('.post'); if (row){ const p = row.querySelector('.perr') || row.appendChild(Object.assign(document.createElement('p'), {className:'anote perr'})); p.style.padding = '0 10px'; p.textContent = err && err.code === 'noclip' ? 'Klip tady nejde nahrát, protože ukládání souborů není pro tenhle účet povolené. Fotky jdou.' : err && err.code === 'quota_exceeded' ? 'Úložiště hry je plné.' : 'Zveřejnění se nepovedlo, zkus to znovu.'; } }
    return;
  }
  if (ds.pdel){
    if (ds.sure !== '1'){ ds.sure = '1'; b.textContent = 'Opravdu?'; return; }
    if (ds.pdel.startsWith('L:')){ const m = (await mediaAll()).find(x => x.id === ds.pdel.slice(2)); if (m) await mediaDel(m.id); acctPosts(); return; }
    try{
      const ref = SOC.db.doc('profiles/' + SOC.pid + '/posts/' + ds.pdel), sn = await ref.get(), d = sn.exists ? sn.data() : null;
      await ref.delete();
      if (d && d.asset && SOC.assets) SOC.assets.delete(d.asset).catch(() => {});
      const m = (await mediaAll()).find(x => x.posted === ds.pdel); if (m) await mediaDel(m.id);
    }catch(err){ b.textContent = 'Nepovedlo se'; return; }
    acctPosts();
  }
});
async function cmtRefresh(){
  // překreslit jen bloky komentářů, ať se nezastaví přehrávané video
  const map = await socComments();
  $('#acctBody').querySelectorAll('.cmts[data-ckey]').forEach(el => {
    const key = el.dataset.ckey, i = key.indexOf('/'), p = {pid:key.slice(0, i), id:key.slice(i+1)};
    const owner = p.pid === SOC.pid ? {hidden:SOC.hidden} : SOC.people[p.pid];
    const tmp = document.createElement('div'); tmp.innerHTML = cmtBlock(p, map, owner); el.replaceWith(tmp.firstChild);
  });
}
$('#acctBtn').addEventListener('click', acctOpen);
$('#acctClose').addEventListener('click', () => { $('#acctMenu').classList.add('hidden'); socRevoke(); $('#acctBody').querySelectorAll('video').forEach(v => v.pause()); });
$('#acctName').addEventListener('input', e => { MP.name = e.target.value.slice(0, 16); store.set('tankodilna.mpname', MP.name); if ($('#mpName')) $('#mpName').value = MP.name; acctBtnLabel(); socPush(); if (typeof mpPresence === 'function') mpPresence(); });
socInit();


/* ---- chat ---- */
function mpChatLine(name, text, team){
  const f = $('#feed'), dv = document.createElement('div');
  dv.className = 'chat ' + (team === 'blue' ? 'tb' : 'tr');
  const b = document.createElement('b'); b.textContent = name + ': '; dv.appendChild(b); dv.appendChild(document.createTextNode(text));
  f.appendChild(dv); while (f.children.length > 7) f.firstChild.remove(); setTimeout(() => dv.remove(), 14000);
}
function mpChatOpen(){
  if (!B || !B.online) return;
  const box = $('#chatBox'), inp = $('#chatIn');
  box.classList.remove('hidden'); $('#qcBar').classList.add('hidden');
  firing = false; for (const k in keys) keys[k] = false;
  setTimeout(() => inp.focus(), 0);
}
function mpChatClose(){ $('#chatBox').classList.add('hidden'); $('#chatIn').blur(); }
function mpChatSend(){
  const t = mpCleanText($('#chatIn').value);
  $('#chatIn').value = '';
  mpChatClose();
  if (!t || !B || !B.online) return;
  MP.ct = [MP.ct[0] + 1, t];
  mpChatLine(mpMyName(), t, 'blue');
  MP.sendT = 0;
}
function mpSetUI(){
  document.querySelectorAll('#mpBots button').forEach(b => b.classList.toggle('on', +b.dataset.v === MP.botN));
  document.querySelectorAll('#mpLimit button').forEach(b => b.classList.toggle('on', +b.dataset.v === MP.limPref));
}
function mpRespawn(){
  const P = B.player, sp = mpSpawnPoint();
  B.scene.remove(P.m.root); freeObj(P.m.root);
  const NP = makeTank(design, 'blue', true, sp.x, sp.z, sp.yaw, P.name); NP.absTeam = MP.team;
  B.tanks[B.tanks.indexOf(P)] = NP; B.player = NP;
  poseInit(NP); if (NP.plane){ camPitch = 0; }
  MP.life++; MP.killedBy = null; MP.respawnAt = 0; MP.protUntil = B.time + 4;
  camYaw = sp.yaw; B.crewDirty = true; B.teamsDirty = true;
  takenMsgRaw('Znovu v boji, 4 s ochrana');
}
function mpMove(T, dt){
  const tg = T.tgt; if (!tg) return;
  if (T.plane){
    const tp = new V3(tg.x, tg.y || T.pos.y, tg.z);
    if (tp.distanceTo(T.pos) > 70) T.pos.copy(tp); else T.pos.lerp(tp, Math.min(1, dt*6));
    T.yaw += wrap(tg.yaw - T.yaw)*Math.min(1, dt*8); T.pitch += (tg.pi - T.pitch)*Math.min(1, dt*8); T.roll += (tg.ro - T.roll)*Math.min(1, dt*8);
    T.speed = tg.sp; planeFwd(T, T.vel).multiplyScalar(T.speed); T.pos.addScaledVector(T.vel, dt*0.5);
    planePose(T);
    for (const p of T.m.props) if (p.g) p.g.rotation.z += dt*45;
    return;
  }
  const dx = tg.x - T.pos.x, dz = tg.z - T.pos.z;
  if (Math.hypot(dx, dz) > 40){ T.pos.x = tg.x; T.pos.z = tg.z; }
  else { const k = Math.min(1, dt*8); T.pos.x += dx*k; T.pos.z += dz*k; }
  T.pos.x += Math.sin(tg.yaw)*tg.sp*dt*0.5; T.pos.z += Math.cos(tg.yaw)*tg.sp*dt*0.5;
  T.yaw += wrap(tg.yaw - T.yaw)*Math.min(1, dt*8);
  T.turretYaw += wrap(tg.ty - T.turretYaw)*Math.min(1, dt*10);
  T.elev += (tg.el - T.elev)*Math.min(1, dt*10);
  T.speed = tg.sp; T.vel.set(Math.sin(T.yaw)*T.speed, 0, Math.cos(T.yaw)*T.speed);
  if (T.c.ship) shipPose(T, dt); else { placeTank(T, dt, false); propsTouch(T); }
  T.m.turret.rotation.y = T.turretYaw; T.m.gunPivot.rotation.x = -T.elev;
  if (T.m.trk) animTracks(T.m.trk, T.speed*dt);
  if (T.hp < T.maxHp*0.35){ T.dmgFx = (T.dmgFx || 0) - dt; if (T.dmgFx <= 0){ T.dmgFx = 0.25; const q = T.center.clone(); q.y += 1; puff(q, {color:0x2a2826, size:0.8, grow:2.5, life:2.5, op:0.45, vel:new V3(0.6, 2.6, 0.4), drag:0.7}); } }
}
function mpTick(dt){
  const seen = new Set();
  if (B.online && MP.gr) for (const p of MP.gr.peers()){
    if (p.sameTab || p.kind !== 'viewer') continue;
    const pr = p.presence || {};
    if (pr.k === mpK() && pr.mt && pr.mt.id === MATCH.id && Array.isArray(pr.ds) && pr.ds.length) mpApplyDestroyed(p.peer, pr.ds);
    if (pr.st !== 'battle' || pr.k !== mpK() || !pr.d || !Array.isArray(pr.p) || !pr.mt || pr.mt.id !== MATCH.id) continue;
    seen.add(p.peer);
    MP.lastKi.set(p.peer, {t:pr.team === 'b' ? 'b' : 'a', ki:clamp(pr.ki|0, 0, 999), rd:MATCH.id});
    let rec = MP.remotes.get(p.peer); const rec0 = rec;
    if (rec && rec.T && !B.tanks.includes(rec.T)) rec = null;
    if (!rec || rec.life !== pr.life || (pr.alive !== false && !rec.T.alive)){
      if (rec) mpRemoveRemote(rec);
      let d; try{ d = sanitize(pr.d); }catch(e){ continue; }
      if ((isPlane(d) ? false : !!CHASSIS[d.chassis].ship) !== B.sea) continue;
      const team = B.ffa ? 'red' : (pr.team === MP.team ? 'blue' : 'red'), nm = String(pr.n || 'Hráč').slice(0, 22);
      const T = makeTank(d, team, false, +pr.p[0] || 0, +pr.p[1] || 0, +pr.p[2] || 0, nm);
      T.ai = null; T.remote = true; T.peer = p.peer; T.absTeam = B.ffa ? 'p' + p.peer : (pr.team === 'b' ? 'b' : 'a');
      poseInit(T);
      B.tanks.push(T); B.teamsDirty = true;
      rec = {T, life:pr.life, seen:new Set((pr.sh || []).map(s => s[0]))};
      MP.remotes.set(p.peer, rec);
      if (pr.alive !== false && !rec0) feed(`${nm} vstoupil do boje`, false);
      rec.T.prot = 0;
    }
    const T = rec.T;
    T.tgt = {x:+pr.p[0] || 0, z:+pr.p[1] || 0, yaw:+pr.p[2] || 0, ty:+pr.p[3] || 0, el:+pr.p[4] || 0, sp:+pr.p[5] || 0, y:+pr.p[6] || 0, pi:+pr.p[7] || 0, ro:+pr.p[8] || 0};
    if (typeof pr.hp === 'number') T.hp = clamp(pr.hp, 0, T.maxHp);
    T.prot = pr.sp ? 1 : 0;
    if (pr.fi && T.alive && T.c.ship){ T.fire = B.time + 0.4; if (!T.firePt) T.firePt = T.center.clone().applyMatrix4(T.invBody); }
    if (Array.isArray(pr.ct) && (pr.ct[0]|0) > (MP.ctSeen.get(p.peer) || 0)){
      const first = !MP.ctSeen.has(p.peer); MP.ctSeen.set(p.peer, pr.ct[0]|0);
      const t = mpCleanText(pr.ct[1]);
      if (!first && t) mpChatLine(T.name, t, T.team);
    } else if (!MP.ctSeen.has(p.peer)) MP.ctSeen.set(p.peer, Array.isArray(pr.ct) ? pr.ct[0]|0 : 0);
    if (Array.isArray(pr.qc) && (pr.qc[0]|0) > (MP.qcSeen.get(p.peer) || 0)){
      const first = !MP.qcSeen.has(p.peer); MP.qcSeen.set(p.peer, pr.qc[0]|0);
      if (!first && QC[pr.qc[1]|0]){ const f = $('#feed'), dv = document.createElement('div'); dv.textContent = `${T.name}: ${QC[pr.qc[1]|0]}`; dv.className = T.team === 'blue' ? 'tb' : 'tr'; f.appendChild(dv); while (f.children.length > 6) f.firstChild.remove(); setTimeout(() => dv.remove(), 8000); }
    }
    if (pr.alive === false && T.alive){
      destroyTank(T, false);
      const killer = mpFindKiller(pr.kb);
      feed(`${killer ? killer.name : 'Někdo'} zničil ${T.name}`, killer === B.player);
      if (killer === B.player && isEnemy(B.player, T)){ B.stats.kills++; MP.kills++; hitMsg('pen', [], true, false); MP.sendT = 0; }
      if (MP.host && killer && killer.bot != null && !killer.remote && isEnemy(killer, T)) MP.bk[killer.bot] = (MP.bk[killer.bot]|0) + 1;
    }
    for (const x of (pr.sh || [])){
      if (!Array.isArray(x) || rec.seen.has(x[0])) continue;
      rec.seen.add(x[0]); if (rec.seen.size > 60){ const it = rec.seen.values(); rec.seen.delete(it.next().value); }
      mpSpawnShell(T, x.slice(1));
    }
  }
  for (const [peer, rec] of MP.remotes) if (!seen.has(peer)){ const l = MP.lastKi.get(peer); if (l && l.rd === MATCH.id && !B.ffa) MP.goneSc[l.t] += l.ki; MP.lastKi.delete(peer); feed(`${rec.T.name} odešel`, false); mpRemoveRemote(rec); MP.remotes.delete(peer); }
  mpBots(dt);
  // respawn
  const P = B.player;
  B.mpTeamsT = (B.mpTeamsT || 0) - dt;
  if (B.mpTeamsT <= 0){ B.mpTeamsT = 0.25; mpRenderTeams(); if (MP.boardOn) mpRenderBoard(); }
  mpModeTick(dt);
  if (!P.alive && !B.over){
    if (!MP.respawnAt) MP.respawnAt = B.time + 8;
    const left = Math.ceil(MP.respawnAt - B.time);
    if (left > 0 && Math.floor(B.time*2) !== MP.lastTick){ MP.lastTick = Math.floor(B.time*2); takenMsgRaw(`Návrat do boje za ${left} s`); }
    if (B.time >= MP.respawnAt) mpRespawn();
  }
  mpSend(dt);
}

