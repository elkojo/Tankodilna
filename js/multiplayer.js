'use strict';
/* ================= MULTIPLAYER (room) ================= */
const mpK = () => kind === 'ship' ? 'ship' : kind === 'plane' ? 'plane' : 'tank';
const MP = {room:null, gr:null, code:'', team:'a', on:false, myPeer:null, remotes:new Map(), life:0, shotSeq:0, myShots:[], killedBy:null, respawnAt:0, sendT:0, unsub:[], dJson:null, joinT:0,
  kills:0, deaths:0, round:0, protUntil:0, qc:[0,0], qcSeen:new Map(), lobbyUnsub:null, boardOn:false, boardT:0, name:store.get('tankodilna.mpname', ''),
  botN:clamp(+store.get('tankodilna.mpbots', 3) || 0, 0, 8), limPref:clamp(+store.get('tankodilna.mplimit', 10) || 10, 1, 99), cfg:[10, 3],
  host:false, bj:0, bs:0, bk:[], bd:[], bt:new Map(), botSeq:0, botShots:[], botSeen:{host:null, set:new Set()}, hostPr:null, hostPeer:null,
  lastWall:0, yieldUntil:0, lastKi:new Map(), goneSc:{a:0, b:0}, dsSeen:new Map(), dsOut:[], clockLast:0, ct:[0, ''], ctSeen:new Map(), conn:true, botMgT:0};
const QC = ['Pomoc!', 'Útočím!', 'Dobrá práce!', 'Ustupuji!', 'Kryj mě!', 'Díky!'];
const mpMyName = () => (MP.name || '').trim() || (design.name || 'Hráč');
/* ---- přímé spojení přes prohlížeč (WebRTC, PeerJS), když claude.ai místnost není k dispozici ---- */
const P2P = {lib:null};
MP.tabId = 'h' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
function loadPeerJs(){
  if (window.Peer) return Promise.resolve(true);
  if (P2P.lib) return P2P.lib;
  P2P.lib = new Promise(res => {
    const sc = document.createElement('script');
    sc.src = 'vendor/peerjs.min.js';
    sc.onload = () => res(!!window.Peer); sc.onerror = () => { P2P.lib = null; res(false); };
    document.head.appendChild(sc);
    setTimeout(() => res(!!window.Peer), 15000);
  });
  return P2P.lib;
}
const p2pOpts = () => Object.assign({debug:0}, window.__P2P_OPTS || {});
function p2pLobby(){
  return {p2p:true, presence:() => Promise.resolve(), peers:() => [], onPeers:() => () => {}, onConnection:() => () => {}, join:name => p2pJoin(name)};
}
// data od jiných hráčů: omez velikost, zahoď nesmyslné tvary (Infinity a NaN se změní na null)
function p2pClean(p){
  if (!p || typeof p !== 'object' || Array.isArray(p)) return null;
  let j; try{ j = JSON.stringify(p); }catch(e){ return null; }
  if (j.length > 20000) return null;
  const o = JSON.parse(j);
  for (const k in o) if (o[k] === null) delete o[k];
  for (const k of ['sh', 'bsh', 'bo']) if (k in o) o[k] = Array.isArray(o[k]) ? o[k].filter(Array.isArray).slice(0, 32) : [];
  return o;
}
const P2P_ERR = {
  'network':'Nejde se spojit se serverem, který hráče propojuje. Zkontroluj internet.',
  'server-error':'Server, který hráče propojuje, teď neodpovídá. Zkus to za chvíli.',
  'browser-incompatible':'Tenhle prohlížeč neumí přímé spojení. Zkus Chrome, Firefox nebo Safari.',
  'timeout':'Hru jsme našli, ale tvoje síť nebo síť kamaráda blokuje přímé spojení. Zkuste jinou wifi, nebo ať jeden z vás sdílí internet z telefonu.'
};
function p2pJoin(name){
  return new Promise((resolve, reject) => {
    const roomId = ('tankodilna2-' + name)   // číslo zvyš při změně síťového protokolu
      .replace(/[^a-zA-Z0-9_-]/g, '');
    const me = MP.tabId;
    P2P.lastErr = null;
    const st = {mine:{}, sent:{}, others:new Map(), subs:[], csubs:[], peer:null, host:false, conns:new Set(), hostConn:null, closed:false, connected:false, resolved:false, pend:false, gen:0};
    let snap = null;
    const dirty = () => {
      snap = null;
      if (st.pend) return; st.pend = true;
      setTimeout(() => { st.pend = false; const ps = api.peers(); st.subs.forEach(f => { try{ f({peers:ps, joined:[], left:[], updated:[]}); }catch(e){} }); }, 0);
    };
    const setConn = c => {
      if (c && !st.resolved){ st.resolved = true; resolve(api); }
      if (st.connected === c) return; st.connected = c;
      st.csubs.forEach(f => { try{ f(c); }catch(e){} });
    };
    const safeSend = (c, m) => { try{ if (c && c.open) c.send(m); }catch(e){} };
    const send = m => { if (st.host) st.conns.forEach(c => safeSend(c, m)); else safeSend(st.hostConn, m); };
    const setOther = (id, p, patch) => {
      if (typeof id !== 'string' || id === me) return;
      const old = patch && st.others.get(id), c = p2pClean(old ? Object.assign({}, old.p, p) : p);
      if (!c || (patch && !old)) return;
      st.others.set(id, {p:Object.freeze(c), t:Date.now()}); dirty();
    };
    const api = {
      name, p2p:true,
      presence(patch){
        for (const k in patch){ if (patch[k] === null) delete st.mine[k]; else st.mine[k] = patch[k]; }
        // posílá se jen to, co se od minula změnilo (celý stav dostane nový hráč při připojení)
        const ch = {}; let n = 0;
        for (const k of new Set([...Object.keys(st.sent), ...Object.keys(st.mine)])){
          const j = JSON.stringify(st.mine[k]);
          if (j !== st.sent[k]){ ch[k] = j === undefined ? null : st.mine[k]; if (j === undefined) delete st.sent[k]; else st.sent[k] = j; n++; }
        }
        if (n) send({t:'d', id:me, p:ch});
        dirty(); return Promise.resolve();
      },
      peers(){
        if (!snap){
          snap = [{peer:me, sameTab:true, isMe:true, kind:'viewer', guest:false, by:null, presence:Object.freeze(Object.assign({}, st.mine)), updatedAt:Date.now()}];
          for (const [id, v] of st.others) snap.push({peer:id, sameTab:false, isMe:false, kind:'viewer', guest:false, by:null, presence:v.p, updatedAt:v.t});
          Object.freeze(snap);
        }
        return snap;
      },
      onPeers(f){ st.subs.push(f); setTimeout(() => { const ps = api.peers(); try{ f({peers:ps, joined:ps, left:[], updated:[]}); }catch(e){} }, 0); return () => { st.subs = st.subs.filter(x => x !== f); }; },
      onConnection(f){ st.csubs.push(f); return () => { st.csubs = st.csubs.filter(x => x !== f); }; },
      connected: () => st.connected,
      emit: () => Promise.resolve(), on: () => () => {},
      async leave(){
        st.closed = true; send({t:'bye', id:me});
        const pr = st.peer; setTimeout(() => { try{ pr && pr.destroy(); }catch(e){} }, 150);
      }
    };
    // hostitel: přeposílá stav všech hráčů všem
    const hostRecv = (c, d) => {
      c.lastRx = Date.now();
      if (!d || typeof d !== 'object' || d.t === 'hb') return;
      if (d.t === 'd' || d.t === 'hello'){
        if (typeof d.id !== 'string' || d.id.length > 40 || d.id === me) return;
        if (d.t === 'd' && c.lid !== d.id) return;   // hráč smí měnit jen svůj vlastní stav
        if (d.t === 'hello' && c.lid && c.lid !== d.id) return;
        // stejný hráč po výpadku: staré spojení zahoď, ať nesmaže to nové
        if (d.t === 'hello') st.conns.forEach(o => { if (o !== c && o.lid === d.id){ st.conns.delete(o); try{ o.close(); }catch(e){} } });
        c.lid = d.id; setOther(d.id, d.p, d.t === 'd');
        if (d.t === 'hello'){
          const all = [[me, st.mine]]; for (const [id, v] of st.others) if (id !== d.id) all.push([id, v.p]);
          safeSend(c, {t:'all', peers:all});
        }
        st.conns.forEach(o => { if (o !== c) safeSend(o, {t:d.t === 'd' ? 'd' : 'p', id:d.id, p:d.p}); });
      } else if (d.t === 'bye' && c.lid){ hostDrop(c); }
    };
    const hostDrop = c => {
      if (!st.conns.has(c)) return; st.conns.delete(c);
      if (c.lid && st.others.has(c.lid)){ st.others.delete(c.lid); dirty(); st.conns.forEach(o => safeSend(o, {t:'bye', id:c.lid})); }
      try{ c.close(); }catch(e){}
    };
    const clientRecv = d => {
      st.lastRx = Date.now();
      if (!d || typeof d !== 'object' || d.t === 'hb') return;
      if (d.t === 'all' && Array.isArray(d.peers)){
        st.others.clear();
        for (const e of d.peers) if (Array.isArray(e)) setOther(e[0], e[1]);
        dirty();
      } else if (d.t === 'p' || d.t === 'd') setOther(d.id, d.p, d.t === 'd');
      else if (d.t === 'bye' && st.others.has(d.id)){ st.others.delete(d.id); dirty(); }
    };
    const retry = () => {
      if (st.closed) return;
      const g = ++st.gen;
      setTimeout(() => { if (g === st.gen) start(); }, 500 + Math.random()*1800);
    };
    const drop = pr => { try{ pr.destroy(); }catch(e){} };
    const start = () => {
      if (st.closed) return;
      const g = st.gen;
      let hp;
      try{ hp = new Peer(roomId, p2pOpts()); }catch(e){ retry(); return; }
      let decided = false;
      hp.on('open', () => {
        if (decided || g !== st.gen || st.closed){ drop(hp); return; }
        decided = true;
        if (st.peer && st.peer !== hp) drop(st.peer);
        st.peer = hp; st.host = true; st.hostConn = null; st.conns.clear(); st.others.clear(); dirty();
        setConn(true);
      });
      hp.on('connection', c => {
        c.on('open', () => { c.lastRx = Date.now(); st.conns.add(c); });
        c.on('data', d => hostRecv(c, d));
        c.on('close', () => hostDrop(c));
        c.on('error', () => hostDrop(c));
      });
      hp.on('disconnected', () => { if (!st.closed && st.host && st.peer === hp){ try{ hp.reconnect(); }catch(e){} } });
      hp.on('error', err => {
        if (decided){
          // hostitel ztratil svůj kód na serveru a mezitím ho převzal někdo jiný: připoj se k němu
          if (err && err.type === 'unavailable-id' && st.peer === hp && !st.closed){ st.host = false; st.conns.forEach(c => { try{ c.close(); }catch(e){} }); st.conns.clear(); drop(hp); st.peer = null; setConn(false); asClient(++st.gen); }
          return;
        }
        decided = true; drop(hp);
        if (err && err.type === 'unavailable-id') asClient(g);
        else { P2P.lastErr = err && err.type; retry(); }
      });
    };
    const asClient = g => {
      if (st.closed || g !== st.gen) return;
      let cp;
      try{ cp = new Peer(undefined, p2pOpts()); }catch(e){ retry(); return; }
      let done = false;
      const fail = () => { if (done) return; done = true; drop(cp); if (st.peer === cp) st.peer = null; retry(); };
      cp.on('open', () => {
        if (st.closed || g !== st.gen){ drop(cp); return; }
        const c = cp.connect(roomId, {reliable:true});
        const to = setTimeout(fail, 9000);
        c.on('open', () => {
          if (done) return; clearTimeout(to);
          if (st.peer && st.peer !== cp) drop(st.peer);
          st.peer = cp; st.host = false; st.hostConn = c; st.lastRx = Date.now(); st.lost = lost;
          safeSend(c, {t:'hello', id:me, p:st.mine});
          setConn(true);
        });
        c.on('data', clientRecv);
        const lost = () => { if (st.hostConn === c){ st.hostConn = null; setConn(false); done = false; fail(); } };
        c.on('close', lost); c.on('error', lost);
      });
      cp.on('error', () => { if (!st.hostConn || st.peer !== cp) fail(); });
    };
    // signál „jsem tu“: odpojení se pozná do pár sekund
    const hb = setInterval(() => {
      if (st.closed){ clearInterval(hb); return; }
      const now = Date.now();
      if (st.host){
        st.conns.forEach(c => { if (now - (c.lastRx || now) > 9000) hostDrop(c); else safeSend(c, {t:'hb'}); });
      } else if (st.hostConn){
        if (now - (st.lastRx || now) > 6000 && st.lost) st.lost();
        else safeSend(st.hostConn, {t:'hb'});
      }
    }, 1000);
    start();
    setTimeout(() => { if (!st.resolved){ st.closed = true; try{ st.peer && st.peer.destroy(); }catch(e){} reject({code:P2P.lastErr || 'timeout'}); } }, 25000);
  });
}
async function mpGetRoom(){
  if (MP.room) return MP.room;
  let r = null;
  try{ r = (typeof claude !== 'undefined' && claude && claude.use) ? await claude.use('room') : null; }catch(e){ r = null; }
  if (!r && await loadPeerJs()) r = p2pLobby();
  MP.room = r;
  if (MP.room && !MP.lobbyUnsub){ MP.lobbyUnsub = MP.room.onPeers(() => mpRenderGames(), () => {}); }
  return MP.room;
}
function mpLobbyPresence(){
  if (!MP.room) return;
  MP.room.presence({lg:MP.gr ? MP.code : null, lk:mpK(), ln:mpMyName().slice(0, 16), ls:(mode === 'battle' && MP.on) ? 'battle' : 'lobby'}).catch(() => {});
}
function mpRenderGames(){
  const el = $('#mpGames'); if (!el) return;
  if (!MP.room){ el.innerHTML = '<p class="empty">Hledám hry…</p>'; return; }
  if (MP.room.p2p){ el.innerHTML = '<p class="empty">Hraješ přes přímé spojení v prohlížeči. Napiš kód, který ti poslal kamarád.</p>'; return; }
  const games = new Map();
  for (const p of MP.room.peers()){
    const pr = p.presence || {}; if (!pr.lg || pr.lk !== kind) continue;
    const code = String(pr.lg).toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 12); if (!code) continue;
    const g = games.get(code) || {code, n:0, names:[], battle:0}; g.n++; if (g.names.length < 3) g.names.push(String(pr.ln || 'Hráč').slice(0, 16)); if (pr.ls === 'battle') g.battle++;
    games.set(code, g);
  }
  if (!games.size){ el.innerHTML = '<p class="empty">Otevřené hry kamarádů se ukážou tady.</p>'; return; }
  el.innerHTML = [...games.values()].sort((a, b) => b.n - a.n).map(g => `<div class="mprow"><b>${mpEsc(g.code)}</b><span>${g.n} ${g.n === 1 ? 'hráč' : g.n < 5 ? 'hráči' : 'hráčů'}${g.battle ? `, ${g.battle} v bitvě` : ''}: ${g.names.map(mpEsc).join(', ')}</span>${g.code === MP.code ? '<span>(tady jsi)</span>' : `<button class="mini go" data-join="${mpEsc(g.code)}">Připojit</button>`}</div>`).join('');
}
function mpScores(){
  const sc = {a:0, b:0}, rows = [];
  const me = {name:mpMyName(), tank:design.name, team:MP.team, ki:MP.kills, de:MP.deaths, alive:B && B.player ? B.player.alive : true, me:true};
  rows.push(me); sc[MP.team] += MP.kills; sc.a += MP.goneSc.a; sc.b += MP.goneSc.b;
  if (MP.gr) for (const p of MP.gr.peers()){
    if (p.sameTab || p.kind !== 'viewer') continue;
    const pr = p.presence || {}; if (pr.st !== 'battle' || pr.k !== mpK() || !pr.mt || pr.mt.id !== MATCH.id) continue;
    const t = pr.team === 'b' ? 'b' : 'a', ki = clamp(pr.ki|0, 0, 999);
    sc[t] += ki; rows.push({name:String(pr.n || 'Hráč').slice(0, 16), tank:String(pr.tn || '').slice(0, 22), team:t, ki, de:clamp(pr.de|0, 0, 999), alive:pr.alive !== false});
  }
  const hb = MP.host ? {bk:MP.bk, bd:MP.bd} : (MP.hostPr && MP.hostPr.mt && MP.hostPr.mt.id === MATCH.id ? {bk:MP.hostPr.bk, bd:MP.hostPr.bd} : null);
  if (hb && Array.isArray(hb.bk)){
    const N = MP.cfg[1];
    for (let i = 0; i < Math.min(16, hb.bk.length); i++){
      const ki = clamp(hb.bk[i]|0, 0, 999), de = Array.isArray(hb.bd) ? clamp(hb.bd[i]|0, 0, 999) : 0, r = MP.bt.get(i);
      if (!ki && !de && !r) continue;
      const t = B && B.ffa ? 'x' : (i < N ? 'a' : 'b'); if (sc[t] != null) sc[t] += ki;
      rows.push({name:mpBotName(i), tank:r ? (r.T.c.name || '') : '', team:t, ki, de, alive:r ? r.T.alive : false, bot:true});
    }
  }
  rows.sort((x, y) => (y.ki - x.ki) || (x.de - y.de));
  if (B && B.mode === 'cap'){ sc.a = B.capSc.a; sc.b = B.capSc.b; }
  return {sc, rows};
}
function mpRenderBoard(){
  const el = $('#board'); if (!el) return;
  const {sc, rows} = mpScores(), myT = MP.team, ot = myT === 'a' ? 'b' : 'a';
  const tn = t => t === 'a' ? 'Modří' : 'Červení';
  const head = B.ffa ? `Všichni proti všem` : `${tn(myT)} ${sc[myT]} : ${sc[ot]} ${tn(ot)}`;
  el.innerHTML = `<h3><span>${head}</span><span style="font-size:14px;opacity:.75">${mpEsc(MAPDEFS[B.mapKey].name)}, ${mpEsc(MODES[B.mode].name)}, zbývá ${fmtClock(B.dur - B.matchT)}${B.online ? ', kód ' + mpEsc(MP.code) : ''}</span></h3>
    <table><tr><th>Hráč</th><th>Vozidlo</th><th class="n">Sestřely</th><th class="n">Ztráty</th></tr>
    ${rows.map(r => `<tr class="${!B.ffa && r.team === myT ? 'tb' : B.ffa && r.me ? 'tb' : 'tr'}${r.me ? ' me' : ''}${r.alive ? '' : ' dead'}"><td>${mpEsc(r.name)}${r.me ? ' (ty)' : ''}</td><td>${mpEsc(r.tank)}</td><td class="n">${r.ki}</td><td class="n">${r.de}</td></tr>`).join('')}</table>
    ${B.online ? `<div class="qc">${QC.map((q, i) => `<button data-qc="${i}">${i+1}. ${q}</button>`).join('')}</div>` : ''}`;
}
function mpToggleBoard(on){ MP.boardOn = on == null ? !MP.boardOn : on; $('#board').classList.toggle('hidden', !MP.boardOn); if (MP.boardOn) mpRenderBoard(); }
function mpQuick(i){
  if (!B || !B.online || !QC[i]) return;
  MP.qc = [MP.qc[0] + 1, i];
  feed(`${mpMyName()}: ${QC[i]}`, true);
  $('#qcBar').classList.add('hidden');
  MP.sendT = 0;
}
function mpRenderTeams(){
  const {sc} = mpScores(), myT = MP.team, ot = myT === 'a' ? 'b' : 'a';
  const tl = `<small class="clk">${fmtClock(B.dur - B.matchT)}</small>`, off = B.online && !MP.conn ? '<small class="off">bez spojení</small>' : '';
  let inner;
  if (B.ffa){
    const {rows} = mpScores(), me = rows.find(r => r.me), top = rows[0];
    inner = `<span class="b">Ty</span><b class="b">${me ? me.ki : 0}</b><span>·</span><span class="r">${top && !top.me ? 'vede ' + mpEsc(top.name) : 'vedeš'}</span><b class="r">${top ? top.ki : 0}</b>`;
  } else {
    inner = `<span class="b">${myT === 'a' ? 'Modří' : 'Červení'}</span><b class="b">${sc[myT]}</b>${B.mode === 'cap' ? `<span class="caps">${capChips()}</span>` : '<span>:</span>'}<b class="r">${sc[ot]}</b><span class="r">${ot === 'a' ? 'Modří' : 'Červení'}</span>`;
  }
  const hint = myCapHint();
  $('#teams').innerHTML = `<div class="mps" id="mpsBox">${inner}${tl}${off}</div>${hint ? `<div class="caphint">${hint}</div>` : ''}`;
}
function mpNextRound(){
  let mx = MP.round + 1;
  if (MP.gr) for (const p of MP.gr.peers()){ const pr = p.presence || {}; if (pr.st === 'battle' && pr.k === mpK()) mx = Math.max(mx, pr.rd|0); }
  MP.round = mx; MP.kills = 0; MP.deaths = 0; MP.respawnAt = 0; MP.bk = []; MP.bd = []; MP.goneSc = {a:0, b:0};
  B.over = false; B.endT = -1; $('#end').classList.add('hidden');
  mpRespawn(); startEngine();
}

const mpEsc = t => String(t == null ? '' : t).replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
function mpCodeGen(){ const a = 'abcdefghjkmnpqrstuvwxyz23456789'; let s = ''; for (let i=0;i<5;i++) s += a[Math.floor(Math.random()*a.length)]; return s; }
function mpMsg(t, ok){ const el = $('#mpMsg'); el.textContent = t; el.className = 'g-msg' + (ok ? ' ok' : ''); }
async function mpJoin(code){
  code = String(code || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 12);
  if (!code){ mpMsg('Zadej kód hry.'); return false; }
  if (!MP.room){
    mpMsg('Připojuji…', true);
    await mpGetRoom();
    if (!MP.room){ mpMsg('Nepodařilo se načíst spojení pro hru s přáteli. Zkontroluj internet a zkus to znovu.'); return false; }
  }
  const name = 'tk-' + code;   // tanky, letadla i lodě ve stejné místnosti, aby se kamarádi viděli; hrají pak podle vybraného vozidla
  if (MP.gr && MP.gr.name === name) return true;
  if (MP.gr){ MP.unsub.forEach(f => { try{ f(); }catch(e){} }); MP.unsub = []; try{ await MP.gr.leave(); }catch(e){} MP.gr = null; }
  if (MP.room.p2p) mpMsg('Spojuji se s ostatními hráči…', true);
  try{ MP.gr = await MP.room.join(name); MP.lj = Date.now(); MP.rdy = 0; }
  catch(e){ const c = e && e.code || 'chyba'; mpMsg(P2P_ERR[c] || 'Do hry se nepodařilo připojit (' + c + '). Zkontroluj internet a zkus to znovu.'); return false; }
  MP.code = code;
  MP.unsub.push(MP.gr.onPeers(ch => { for (const p of ch.peers) if (p.sameTab) MP.myPeer = p.peer; mpRenderList(); mpRenderGames(); mpRenderNow(); }, () => mpMsg('Spojení se hrou se přerušilo.')));
  MP.unsub.push(MP.gr.onConnection(c => { MP.conn = !!c; if (!c) mpMsg('Spojení vypadlo, zkouším znovu…'); else mpMsg('Připojeno ke hře ' + code + '.', true); }));
  mpPresence();
  mpMsg('Připojeno ke hře ' + code + '.', true);
  return true;
}
function mpPresence(){
  if (!MP.gr) return;
  const inB = mode === 'battle' && MP.on;
  const lm = !$('#mpMenu').classList.contains('hidden') ? 1 : 0;
  MP.gr.presence(Object.assign({n:mpMyName().slice(0, 16), tn:(design.name || '').slice(0, 22), team:MP.team, k:mpK(), st:inB ? 'battle' : 'lobby', rd:MP.round, ki:MP.kills, de:MP.deaths, cf:[0, MP.botN],
    lj:MP.lj, vt:[MP.vt.map, MP.vt.mode, MP.vt.dur], rdy:MP.rdy && lm ? 1 : 0, lm, vc:MP.vcSent == null ? null : MP.vcSent},
    inB ? {} : {d:null, sh:null, p:null, bo:null, bsh:null, bk:null, bd:null, bs:null, ct:null, qc:null})).catch(() => {});
  mpLobbyPresence();
}
function mpRenderList(){
  const el = $('#mpList'); if (!el || !MP.gr) return;
  const ps = MP.gr.peers().filter(p => p.kind === 'viewer');
  if (!ps.length){ el.innerHTML = '<p class="empty">Zatím nikdo. Pošli kód kamarádům.</p>'; return; }
  el.innerHTML = ps.map(p => {
    const pr = p.presence || {}, tm = pr.team === 'b' ? 'Červení' : 'Modří';
    return `<div class="mprow"><i class="${pr.team === 'b' ? 'r' : 'b'}"></i><b>${mpEsc(pr.n || 'Hráč')}${p.sameTab ? ' (ty)' : ''}</b><span>${pr.tn ? mpEsc(pr.tn) + ', ' : ''}${tm}, ${pr.st === 'battle' ? 'v bitvě' : 'v garáži'}${Array.isArray(pr.bo) ? ', zakládá bitvu' : ''}</span></div>`;
  }).join('');
}
function mpOpen(){
  $('#mpMenu').classList.remove('hidden');
  $('#mpTitle').textContent = kind === 'ship' ? 'Námořní bitva s přáteli' : 'Tanková bitva s přáteli';
  $('#mpName').value = MP.name; $('#mpCode').value = '';
  mpGetRoom().then(() => { mpRenderGames(); if (!MP.room) mpMsg('Nepodařilo se načíst spojení pro hru s přáteli. Zkontroluj internet a zkus to znovu.'); });
  mpRenderGames(); mpRenderNow(); mpRenderList();
  document.querySelectorAll('#mpTeam button').forEach(b => b.classList.toggle('on', b.dataset.team === MP.team));
  mpSetUI();
}
function mpRenderNow(){
  const el = $('#mpNow'); if (!el) return;
  if (MP.gr){
    const others = MP.gr.peers().filter(p => !p.sameTab && p.kind === 'viewer').length;
    el.className = 'mpnow';
    el.innerHTML = `Jsi ve hře s kódem <b>${mpEsc(MP.code)}</b><br>${others ? `Ve hře je s tebou ${others} ${others === 1 ? 'hráč' : others < 5 ? 'hráči' : 'hráčů'}.` : 'Pošli tenhle kód kamarádům, ať ho zadají v části Připojit se.'}${mpInviteHtml()}`;
  } else { el.className = 'mpnow none'; el.textContent = 'Zatím nejsi v žádné hře. Připoj se kódem od kamaráda, nebo založ vlastní hru.'; }
}
/* ---- pozvánka: odkaz a QR kód ---- */
const mpInviteUrl = () => location.origin + location.pathname + '#hra=' + MP.code + '&v=' + mpK();
function mpInviteHtml(){
  if (!MP.gr || !MP.room || !MP.room.p2p || !/^https?:$/.test(location.protocol)) return '';
  let svg = '';
  if (typeof qrcode === 'function'){ const q = qrcode(0, 'M'); q.addData(mpInviteUrl()); q.make(); svg = q.createSvgTag({cellSize:4, margin:8, scalable:true}); }
  return `<div class="invite">${svg}<div><button class="mini go" id="mpShare">Poslat pozvánku</button><br><small>Kamarád otevře odkaz nebo načte QR kód a je rovnou ve hře.</small></div></div>`;
}
async function mpShare(){
  const url = mpInviteUrl();
  if (TOUCH && navigator.share){ try{ await navigator.share({title:'Tankodílna', text:'Pojď hrát Tankodílnu, kód ' + MP.code, url}); return; }catch(e){ if (e && e.name === 'AbortError') return; } }
  try{ await navigator.clipboard.writeText(url); mpMsg('Odkaz je zkopírovaný, pošli ho kamarádům.', true); }
  catch(e){ mpMsg('Pošli kamarádům tenhle odkaz: ' + url, true); }
}
// otevření pozvánky: #hra=kód&v=vozidlo
function mpFromLink(){
  const m = /^#hra=([a-z0-9]{1,12})(?:&v=(tank|plane|ship))?$/.exec(location.hash); if (!m) return;
  history.replaceState(null, '', location.pathname + location.search);
  if (mode === 'battle') return;
  if (m[2] && m[2] !== kind) setKind(m[2]);
  mpOpen(); $('#mpCode').value = m[1]; mpJoinTyped();
}
async function mpJoinTyped(){
  const code = String($('#mpCode').value || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 12);
  if (!code){ mpMsg('Napiš kód, který ti poslal kamarád.'); $('#mpCode').focus(); return; }
  if (!(await mpJoin(code))) return;
  mpRenderList(); mpRenderGames(); mpRenderNow();
  setTimeout(() => {
    if (!MP.gr || MP.code !== code) return;
    const others = MP.gr.peers().filter(p => !p.sameTab && p.kind === 'viewer').length;
    if (!others) mpMsg(`Ve hře ${code} zatím nikdo není. Zkontroluj kód, nebo počkej, až ji kamarád otevře.`);
  }, 3000);
}
function mpCompactDesign(){
  const d = JSON.parse(JSON.stringify(design));
  let j = JSON.stringify(d);
  while (j.length > 2600 && d.stickers && d.stickers.length){ d.stickers.pop(); j = JSON.stringify(d); }
  return d;
}
const mpR1 = v => Math.round(v*10)/10, mpR3 = v => Math.round(v*1000)/1000;
function mpShot(s){
  const k = s.g === TORP_SEC ? 'torpsec' : s.g.key;
  MP.myShots.push([++MP.shotSeq, k, mpR1(s.pos.x), mpR1(s.pos.y), mpR1(s.pos.z), mpR1(s.vel.x), mpR1(s.vel.y), mpR1(s.vel.z)]);
  if (MP.myShots.length > 10) MP.myShots.shift();
}
const mpR2 = v => Math.round(v*100)/100;
const MP_ENC = new TextEncoder();
function mpSend(dt){
  if (!MP.gr || !B.online) return;
  MP.sendT -= dt; if (MP.sendT > 0) return; MP.sendT = 0.06;
  const P = B.player;
  const o = {n:mpMyName().slice(0, 16), tn:(design.name || '').slice(0, 22), team:MP.team, k:mpK(), st:B.over ? 'end' : 'battle', d:MP.dJson, lm:0, rdy:0,
    mt:{id:MATCH.id, map:MATCH.map, mode:MATCH.mode, dur:MATCH.dur, bots:MATCH.bots}, me:Math.round(B.matchT), ds:MP.dsOut, cp:null, cs:null, life:MP.life, alive:P.alive, rd:MP.round, ki:MP.kills, de:MP.deaths, qc:MP.qc, ct:MP.ct, sp:B.time < MP.protUntil ? 1 : 0,
    bj:MP.bj, fi:(P.fire > B.time) ? 1 : 0, cf:MP.host ? MP.cfg : [MP.limPref, MP.botN],
    p:P.plane ? [mpR1(P.pos.x), mpR1(P.pos.z), mpR3(P.yaw), 0, 0, mpR1(P.speed), mpR1(P.pos.y), mpR3(P.pitch), mpR3(P.roll)] : [mpR1(P.pos.x), mpR1(P.pos.z), mpR3(P.yaw), mpR3(P.turretYaw), mpR3(P.elev), mpR1(P.speed)], hp:Math.round(P.hp), kb:MP.killedBy, sh:MP.myShots,
    bo:null, bsh:null, bk:null, bd:null, bs:null};
  if (MP.host){
    o.bo = [...MP.bt].map(([i, r]) => { const T = r.T, e = [i, r.life, mpR1(T.pos.x), mpR1(T.pos.z), mpR2(T.yaw), mpR2(T.turretYaw), mpR2(T.elev), mpR1(T.speed), Math.round(T.hp), T.alive ? 1 : 0, T.alive ? 0 : (r.kb || 0)]; if (T.plane) e.push(mpR1(T.pos.y), mpR2(T.pitch), mpR2(T.roll)); return e; });
    o.bsh = MP.botShots; o.bk = MP.bk; o.bd = MP.bd; o.bs = MP.bs;
    if (B.mode === 'cap'){ o.cp = B.caps.map(c => [c.own, Math.round(c.prog*100)]); o.cs = [B.capSc.a, B.capSc.b]; }
  }
  const size = () => MP_ENC.encode(JSON.stringify(o)).length;
  let n = size();
  if (n > 3900){ o.sh = o.sh.slice(-4); if (o.bsh) o.bsh = o.bsh.slice(-3); n = size(); }
  while (n > 3900 && MP.dJson && MP.dJson.stickers && MP.dJson.stickers.length){ MP.dJson.stickers.pop(); o.d = MP.dJson; n = size(); }
  if (n > 4000 && o.bo) o.bo = o.bo.filter(e => e[9]);
  MP.gr.presence(o).catch(() => {});
}
function mpSpawnPoint(team){
  if (B && B.ffa) return ffaSpot();
  const sea = B.sea, SZ = sea ? 640 : B.big ? SPAWN_Z*AK : SPAWN_Z, sx = (Math.random() - 0.5)*(sea ? 500 : B.big ? 400 : Math.min(140, ARENA*0.6));
  return (team || MP.team) === 'b' ? {x:sx, z:SZ, yaw:Math.PI} : {x:sx, z:-SZ, yaw:0};
}
function mpRemoveTank(T){
  for (const o of [T.m.root].concat(T.split ? T.split.halves.map(h => h.root) : [])){ B.scene.remove(o); freeObj(o); }
  if (T.label) T.label.remove();
  const i = B.tanks.indexOf(T); if (i >= 0) B.tanks.splice(i, 1);
  T.alive = false; B.teamsDirty = true;
}
function mpRemoveRemote(rec){ mpRemoveTank(rec.T); }

/* ---- AI boti v multiplayeru: bitvu řídí ten, kdo do ní vstoupil první ---- */
const BOT_NAMES = ['Sokol','Rys','Orel','Jestřáb','Bobr','Kos','Datel','Lasice','Kladivo','Medvěd','Sršeň','Vlk','Býk','Jezevec','Kanec','Tur'];
const mpBotName = i => BOT_NAMES[i % BOT_NAMES.length] + ' (AI)';
const mpCleanText = t => String(t == null ? '' : t).replace(/[\u0000-\u001f\u007f-\u009f­​-‏‪-‮⁠-⁯﻿-]/g, '').replace(/\s+/g, ' ').trim().slice(0, 80);
function mpResetBots(){
  if (B) for (const r of MP.bt.values()) mpRemoveTank(r.T);
  MP.bt.clear(); MP.host = false; MP.botShots = []; MP.botSeen = {host:null, set:new Set()}; MP.hostPeer = null;
}
function mpBattlePeers(){
  const out = [];
  if (MP.gr && B && B.online) for (const p of MP.gr.peers()){
    if (p.sameTab || p.kind !== 'viewer') continue;
    const pr = p.presence || {};
    if (pr.st === 'battle' && pr.k === mpK() && pr.d && Array.isArray(pr.p) && pr.mt && pr.mt.id === MATCH.id) out.push(p);
  }
  return out;
}
const mpFresh = p => Date.now() - (p.updatedAt || 0) < 3000;
function mpKeyLess(a, b){ return (a.bj - b.bj) || (a.peer < b.peer ? -1 : a.peer > b.peer ? 1 : 0); }
const mpKeyOf = p => ({bj:+p.presence.bj || 9e15, peer:p.peer});
// vrátí hostitele: null = já, jinak peer (nebo 'wait')
function mpElect(){
  const ps = mpBattlePeers().filter(mpFresh), mine = {bj:MP.bj, peer:MP.myPeer || ''};
  const claim = ps.filter(p => Array.isArray(p.presence.bo)).sort((a, b) => mpKeyLess(mpKeyOf(a), mpKeyOf(b)));
  if (MP.host) return claim.find(p => mpKeyLess(mpKeyOf(p), mine) < 0) || null;
  if (claim.length) return claim[0];
  if (performance.now() < MP.yieldUntil) return 'wait';
  return ps.find(p => mpKeyLess(mpKeyOf(p), mine) < 0) ? 'wait' : null;
}
function mpBotTeam(i){ return i < MP.cfg[1] ? 'a' : 'b'; }
function mpSpawnBot(i, life, at){
  const tm = mpBotTeam(i);
  const d = randomDesign(seeded((MP.bs + i*7919 + life*104729) | 0), tm === 'a' ? 'blue' : 'red', BOT_NAMES[i % BOT_NAMES.length]);
  const sp = at || mpSpawnPoint(tm);
  const T = makeTank(d, B.ffa ? 'red' : (tm === MP.team ? 'blue' : 'red'), false, sp.x, sp.z, sp.yaw, mpBotName(i));
  T.bot = i; T.absTeam = B.ffa ? 'x' + i : tm;
  poseInit(T);
  B.tanks.push(T); B.teamsDirty = true;
  return T;
}
function mpBecomeHost(){
  MP.host = true; MP.botShots = []; MP.botMgT = 0;
  const hp = MP.hostPr;
  if (hp && Array.isArray(hp.cf) && typeof hp.bs === 'number' && hp.mt && hp.mt.id === MATCH.id){
    MP.cfg = [0, clamp(hp.cf[1]|0, 0, 8)]; MP.bs = hp.bs|0;
    if (hp.mt && hp.mt.id === MATCH.id){
      if (Array.isArray(hp.cp)) hp.cp.slice(0, 3).forEach((e, i) => { if (Array.isArray(e)){ B.caps[i].own = clamp(e[0]|0, 0, 2); B.caps[i].prog = clamp((+e[1] || 0)/100, -1, 1); } });
      if (Array.isArray(hp.cs)){ B.capSc.a = hp.cs[0]|0; B.capSc.b = hp.cs[1]|0; }
      if (typeof hp.me === 'number') B.matchT = Math.max(B.matchT, hp.me);
    }
    if (hp.mt && hp.mt.id === MATCH.id){ MP.bk = (Array.isArray(hp.bk) ? hp.bk : []).slice(0, 16).map(v => clamp(v|0, 0, 999)); MP.bd = (Array.isArray(hp.bd) ? hp.bd : []).slice(0, 16).map(v => clamp(v|0, 0, 999)); }
  } else {
    MP.cfg = [0, clamp((MATCH.bots|0) + (B.online ? 0 : 1), 0, 8)]; MP.bs = (Math.random()*1e9) | 0;
  }
  for (const [i, r] of [...MP.bt]){
    const old = r.T; mpRemoveTank(old);
    if (!old.hp || old.split || old.m.root.visible === false || !r.wasAlive){ MP.bt.delete(i); continue; }
    const T = mpSpawnBot(i, r.life, {x:old.pos.x, z:old.pos.z, yaw:old.yaw});
    T.hp = old.hp; T.turretYaw = old.turretYaw;
    MP.bt.set(i, {life:r.life, T, respawnAt:0, kb:null});
  }
  MP.sendT = 0;
}
function mpHostBots(dt){
  const N = MP.cfg[1];
  while (MP.bk.length < 2*N) MP.bk.push(0);
  while (MP.bd.length < 2*N) MP.bd.push(0);
  MP.botMgT -= dt;
  if (MP.botMgT <= 0){
    MP.botMgT = 0.5;
    const hum = {a:0, b:0}; hum[MP.team]++;
    const bp = mpBattlePeers().filter(p => p.presence.mt && p.presence.mt.id === MATCH.id);
    for (const p of bp) hum[p.presence.team === 'b' ? 'b' : 'a']++;
    const need = {a:Math.max(0, N - hum.a), b:Math.max(0, N - hum.b)}, needAll = Math.max(0, 2*N - 1 - bp.length);
    for (let i = 0; i < 2*N; i++){
      const tm = mpBotTeam(i), want = B.ffa ? i < needAll : (i < N ? i : i - N) < need[tm];
      const r = MP.bt.get(i);
      if (want && !r) MP.bt.set(i, {life:1, T:mpSpawnBot(i, 1), respawnAt:0, kb:null});
      else if (!want && r){ mpRemoveTank(r.T); MP.bt.delete(i); }
    }
  }
  for (const [i, r] of MP.bt){
    if (r.T.alive) continue;
    if (!r.respawnAt) r.respawnAt = B.time + 10;
    if (B.time >= r.respawnAt && !B.over){ mpRemoveTank(r.T); r.life++; r.T = mpSpawnBot(i, r.life); r.respawnAt = 0; r.kb = null; }
  }
}
function mpOnShot(T, sh){
  if (T.isPlayer){ mpShot(sh); return; }
  if (T.bot != null && !T.remote && MP.host){
    const k = sh.g === TORP_SEC ? 'torpsec' : sh.g.key;
    MP.botShots.push([++MP.botSeq, T.bot, k, mpR1(sh.pos.x), mpR1(sh.pos.y), mpR1(sh.pos.z), mpR1(sh.vel.x), mpR1(sh.vel.y), mpR1(sh.vel.z)]);
    if (MP.botShots.length > 8) MP.botShots.shift();
  }
}
function mpFindKiller(kb){
  if (!kb) return null;
  if (kb === MP.myPeer) return B.player;
  if (typeof kb === 'string' && /^b\d+$/.test(kb)){ const r = MP.bt.get(+kb.slice(1)); return r ? r.T : null; }
  const r = MP.remotes.get(kb); return r ? r.T : null;
}
function mpOnDeath(T, owner){
  const kid = !owner ? null : owner.isPlayer ? MP.myPeer : owner.remote ? owner.peer : owner.bot != null ? 'b' + owner.bot : null;
  if (T.isPlayer){ MP.killedBy = kid; MP.deaths++; MP.sendT = 0; }
  if (T.bot != null && !T.remote && MP.host){
    const r = MP.bt.get(T.bot); if (r) r.kb = kid;
    MP.bd[T.bot] = (MP.bd[T.bot]|0) + 1;
    if (owner && owner.isPlayer && isEnemy(owner, T)) MP.kills++;
    MP.sendT = 0;
  }
  if (MP.host && owner && owner.bot != null && !owner.remote && isEnemy(owner, T)) MP.bk[owner.bot] = (MP.bk[owner.bot]|0) + 1;
}
function mpSpawnShell(T, a){
  const g = a[0] === 'torpsec' ? TORP_SEC : GUNS[a[0]]; if (!g) return;
  const pos = new V3(+a[1], +a[2], +a[3]), vel = new V3(+a[4], +a[5], +a[6]);
  if (![pos.x, pos.y, pos.z, vel.x, vel.y, vel.z].every(isFinite)) return;
  if (pos.distanceToSquared(T.pos) > (B.sea ? 400*400 : 120*120)) return;
  const mesh = new THREE.Mesh(B.tracerGeo, g.torpedo ? MAT.dark : B.tracerMat);
  mesh.scale.set(g.torpedo ? 3.5 : 1, g.torpedo ? 3.5 : 1, g.torpedo ? 5 : clamp(g.v*0.008, 1.5, 5)); mesh.position.copy(pos); B.scene.add(mesh);
  if (g.bomb){ mesh.material = MAT.can; mesh.scale.set(3, 3, 9); }
  B.shells.push({pos, vel, owner:T, g, life:g.bomb ? 30 : g.torpedo ? 75 : g.missile ? 9 : 7, travel:0, mesh});
  if (g.bomb){ if (T.m.bombMeshes){ const bm = T.m.bombMeshes.find(m => m.visible); if (bm) bm.visible = false; } T.recoilT = 0; return; }
  if (!g.torpedo){ puff(pos, {color:0xffc060, size:0.35+g.cal/220, grow:1.4, life:0.09, op:1, add:true}); gunSound(g, pos); }
  T.recoilT = g.auto ? 0.06 : 0.25;
}
function mpSyncBots(hp){
  const pr = hp.presence || {};
  MP.hostPr = pr;
  if (Array.isArray(pr.cf)) MP.cfg = [0, clamp(pr.cf[1]|0, 0, 8)];
  const bs = pr.bs|0;
  if (MP.botSeen.host !== hp.peer || MP.bs !== bs){
    if (MP.bs !== bs){ for (const r of MP.bt.values()) mpRemoveTank(r.T); MP.bt.clear(); }
    MP.bs = bs; MP.botSeen = {host:hp.peer, set:new Set((pr.bsh || []).map(x => Array.isArray(x) ? x[0] : 0))};
  }
  const present = new Set();
  for (const e of (Array.isArray(pr.bo) ? pr.bo : [])){
    if (!Array.isArray(e)) continue;
    const i = e[0]|0; if (i < 0 || i >= 16) continue;
    present.add(i);
    const life = e[1]|0, al = !!e[9];
    let r = MP.bt.get(i);
    if (!r || r.life !== life || (al && !r.T.alive)){
      if (r) mpRemoveTank(r.T);
      const T = mpSpawnBot(i, life, {x:+e[2] || 0, z:+e[3] || 0, yaw:+e[4] || 0});
      T.ai = null; T.remote = true; T.peer = 'b' + i;
      r = {life, T, wasAlive:al}; MP.bt.set(i, r);
      if (!al){ T.alive = false; T.hp = 0; T.m.root.visible = false; if (T.label) T.label.style.display = 'none'; }
    }
    const T = r.T;
    T.tgt = {x:+e[2] || 0, z:+e[3] || 0, yaw:+e[4] || 0, ty:+e[5] || 0, el:+e[6] || 0, sp:+e[7] || 0, y:+e[11] || 0, pi:+e[12] || 0, ro:+e[13] || 0};
    if (T.alive) T.hp = clamp(+e[8] || 0, 0, T.maxHp);
    r.wasAlive = al;
    if (!al && T.alive){
      destroyTank(T, false);
      const killer = mpFindKiller(e[10]);
      feed(`${killer ? killer.name : 'Někdo'} zničil ${T.name}`, killer === B.player);
      if (killer === B.player && isEnemy(B.player, T)){ B.stats.kills++; MP.kills++; hitMsg('pen', [], true, false); MP.sendT = 0; }
    }
  }
  for (const [i, r] of [...MP.bt]) if (!present.has(i)){ mpRemoveTank(r.T); MP.bt.delete(i); }
  for (const x of (Array.isArray(pr.bsh) ? pr.bsh : [])){
    if (!Array.isArray(x) || MP.botSeen.set.has(x[0])) continue;
    MP.botSeen.set.add(x[0]); if (MP.botSeen.set.size > 80){ const it = MP.botSeen.set.values(); MP.botSeen.set.delete(it.next().value); }
    const r = MP.bt.get(x[1]|0); if (!r || !r.T.alive) continue;
    mpSpawnShell(r.T, x.slice(2));
  }
}
function mpBots(dt){
  const now = performance.now();
  if (MP.host && MP.lastWall && now - MP.lastWall > 2500 && mpBattlePeers().some(mpFresh)){
    // karta byla schovaná: předej boty někomu jinému
    mpResetBots(); MP.yieldUntil = now + 3500;
  }
  MP.lastWall = now;
  const h = mpElect();
  if (h === null){ if (!MP.host) mpBecomeHost(); MP.hostPeer = MP.myPeer; mpHostBots(dt); }
  else {
    if (MP.host) mpResetBots();
    if (h !== 'wait'){ MP.hostPeer = h.peer; mpSyncBots(h); }
  }
}

/* ---- bitvy: mapy, režimy, časomíra, hlasování ---- */
const MODES = {
  cap:     {name:'Obsazování bodů', short:'Body A, B, C', help:'Obsaď body A, B a C. Každý držený bod přidává týmu body.'},
  tdm:     {name:'Týmový deathmatch', short:'Tým proti týmu', help:'Vyhraje tým, který zničí víc nepřátel.'},
  ffa:     {name:'Všichni proti všem', short:'Každý sám za sebe', help:'Každý bojuje sám za sebe. Vyhraje ten s nejvíc sestřely.'},
  classic: {name:'Klasická bitva', short:'Jeden život', help:'Bez návratu do boje: znič všechny nepřátele.'}
};
const DURS = [150, 300, 600, 900, 1200];
const fmtDur = s => s === 150 ? '2,5 min' : (s/60) + ' min';
const fmtClock = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s/60) + ':' + String(s%60).padStart(2, '0'); };
const MATCH_DEF = {map:'les', mode:'cap', dur:300, bots:3};
let MATCH = Object.assign({id:'', elapsed:0}, MATCH_DEF);
const NOSET = new Set();
const isEnemy = (a, b) => a !== b && (B.ffa ? true : a.team !== b.team);
const spotKey = T => B.ffa ? T : T.team;
const spottedByMe = T => (B.spot.get(spotKey(B.player)) || NOSET).has(T);
function sanitizeMatch(m){
  if (!m || typeof m !== 'object') return null;
  const map = mapsFor(kind).includes(m.map) ? m.map : null, mode = modesFor(kind).includes(m.mode) ? m.mode : null, dur = DURS.includes(+m.dur) ? +m.dur : null;
  if (!map || !mode || !dur || typeof m.id !== 'string' || !m.id || m.id.length > 16) return null;
  return {id:m.id.replace(/[^a-z0-9]/gi, ''), map, mode, dur, bots:clamp(m.bots|0, 0, 8)};
}
// volné místo na moři: dost hloubky kolem a daleko od ostatních
function seaSpot(){
  for (let k=0;k<80;k++){
    const x = (Math.random()-0.5)*1300, z = (Math.random()-0.5)*1300;
    if ([[0,0],[70,0],[-70,0],[0,70],[0,-70]].some(o => Hgt(x+o[0], z+o[1]) > -12)) continue;
    if (k < 60 && B.tanks.some(t => t.alive && Math.hypot(t.pos.x-x, t.pos.z-z) < 260)) continue;
    return {x, z, yaw:Math.atan2(-x, -z)};
  }
  return {x:0, z:-640, yaw:0};
}
function ffaSpot(){
  if (B.sea) return seaSpot();
  for (let k=0;k<50;k++){
    const AR = B.big ? B.arena*0.75 : ARENA - 25, x = (Math.random()-0.5)*2*AR, z = (Math.random()-0.5)*2*AR;
    if (Hgt(x, z) < 0.4 && MAPK === 'dzungle') continue;
    if (B.boxes.some(b => x > b.min.x-6 && x < b.max.x+6 && z > b.min.z-6 && z < b.max.z+6)) continue;
    if (Math.abs(Hgt(x+3,z)-Hgt(x-3,z)) + Math.abs(Hgt(x,z+3)-Hgt(x,z-3)) > 3) continue;
    if (k < 35 && B.tanks.some(t => t.alive && Math.hypot(t.pos.x-x, t.pos.z-z) < 70)) continue;
    return {x, z, yaw:Math.atan2(-x, -z)};
  }
  return {x:0, z:-200, yaw:0};
}
function aiGoal(T, A){
  if (!B.mp) return null;
  if (B.sea){
    if (!A.wp || Math.hypot(A.wp.x - T.pos.x, A.wp.z - T.pos.z) < 90){
      const p = seaSpot(), side = T.absTeam === 'b' ? -1 : 1;
      A.wp = B.ffa ? p : {x:clamp(p.x, -520, 520), z:side*(260 + Math.random()*300)};
    }
    return {x:A.wp.x, z:A.wp.z, near:80};
  }
  if (B.mode === 'cap'){
    if (A.capPick == null || B.time > A.capT){
      A.capT = B.time + 6 + Math.random()*4;
      let best = 0, bs = 1e9;
      B.caps.forEach((c, i) => {
        const ownT = c.own === 1 ? 'a' : c.own === 2 ? 'b' : null, safe = ownT === T.absTeam && Math.abs(c.prog) > 0.95;
        const d = Math.hypot(c.x - T.pos.x, c.z - T.pos.z) + (safe ? 380 : 0) + Math.random()*140;
        if (d < bs){ bs = d; best = i; }
      });
      A.capPick = best; A.capOff = [(Math.random()-0.5)*16, (Math.random()-0.5)*16];
    }
    const c = B.caps[A.capPick]; return {x:c.x + A.capOff[0], z:c.z + A.capOff[1], near:7};
  }
  if (B.ffa){
    if (!A.wp || Math.hypot(A.wp.x - T.pos.x, A.wp.z - T.pos.z) < 22) A.wp = {x:(Math.random()-0.5)*2*(ARENA-30), z:(Math.random()-0.5)*2*(ARENA-30)};
    return A.wp;
  }
  return {x:clamp(A.roamX, -ARENA*0.6, ARENA*0.6), z:(T.absTeam === 'b' ? -1 : 1)*SPAWN_Z*0.55, near:25};
}
function capTick(dt){
  const cnt = B.caps.map(() => ({a:0, b:0}));
  for (const T of B.tanks){
    if (!T.alive || !T.absTeam || T.plane) continue;
    B.caps.forEach((c, i) => { if (Math.hypot(T.pos.x - c.x, T.pos.z - c.z) < CAP_R) cnt[i][T.absTeam]++; });
  }
  B.caps.forEach((c, i) => {
    const {a, b} = cnt[i];
    if (a && !b) c.prog = Math.min(1, c.prog + dt*0.08*Math.min(a, 3));
    else if (b && !a) c.prog = Math.max(-1, c.prog - dt*0.08*Math.min(b, 3));
    else if (!a && !b){ if (c.own === 1) c.prog = Math.min(1, c.prog + dt*0.03); else if (c.own === 2) c.prog = Math.max(-1, c.prog - dt*0.03); else c.prog *= Math.max(0, 1 - dt*0.05); }
    if (c.prog >= 1) c.own = 1; else if (c.prog <= -1) c.own = 2;
    else if (c.own === 1 && c.prog <= 0) c.own = 0; else if (c.own === 2 && c.prog >= 0) c.own = 0;
  });
  B.capAcc += dt;
  while (B.capAcc >= 2){ B.capAcc -= 2; for (const c of B.caps){ if (c.own === 1) B.capSc.a++; else if (c.own === 2) B.capSc.b++; } }
}
function capVisuals(){
  if (!B.capMarks || !B.capMarks.length) return;
  B.caps.forEach((c, i) => {
    const m = B.capMarks[i], ownT = c.own === 1 ? 'a' : c.own === 2 ? 'b' : null;
    const col = ownT ? (ownT === MP.team ? 0x5b97db : 0xe0645a) : 0xf2f2f2;
    m.flag.material.color.setHex(col); m.ring.material.color.setHex(col);
    m.flag.position.y = 3 + 5.1*Math.abs(c.prog);
  });
}
function capChips(){
  return B.caps.map((c, i) => {
    const ownT = c.own === 1 ? 'a' : c.own === 2 ? 'b' : null, cls = ownT ? (ownT === MP.team ? 'b' : 'r') : 'n';
    const pr = Math.round(Math.abs(c.prog)*100), towards = c.prog > 0 ? 'a' : 'b';
    return `<span class="cap ${cls}" style="--p:${pr}%;--c:${c.prog === 0 ? 'transparent' : (towards === MP.team ? 'var(--blue)' : '#e0645a')}">${'ABC'[i]}</span>`;
  }).join('');
}
function myCapHint(){
  if (B.mode !== 'cap' || !B.player.alive) return '';
  for (let i=0;i<3;i++){
    const c = B.caps[i];
    if (Math.hypot(B.player.pos.x - c.x, B.player.pos.z - c.z) < CAP_R){
      const mineFull = (c.own === 1 ? 'a' : c.own === 2 ? 'b' : null) === MP.team && Math.abs(c.prog) > 0.99;
      const p = Math.round(((MP.team === 'a' ? c.prog : -c.prog) + 1)/2*100);
      return mineFull ? `Bod ${'ABC'[i]} je tvůj` : `Obsazuješ bod ${'ABC'[i]}: ${p} %`;
    }
  }
  return '';
}
function mpModeTick(dt){
  const now = performance.now(), real = MP.clockLast ? Math.min(0.25, (now - MP.clockLast)/1000) : dt;
  MP.clockLast = now;
  if (!B.over){
    B.matchT += real;
    const hp = MP.hostPr;
    if (B.online && !MP.host && hp && hp.mt && hp.mt.id === MATCH.id && typeof hp.me === 'number' && Math.abs(hp.me - B.matchT) > 2.5) B.matchT = hp.me;
    if (B.mode === 'cap'){
      if (MP.host) capTick(real);
      else if (hp && Array.isArray(hp.cp) && hp.mt && hp.mt.id === MATCH.id){
        hp.cp.slice(0, 3).forEach((e, i) => { if (Array.isArray(e)){ B.caps[i].own = clamp(e[0]|0, 0, 2); B.caps[i].prog = clamp((+e[1] || 0)/100, -1, 1); } });
        if (Array.isArray(hp.cs)){ B.capSc.a = clamp(hp.cs[0]|0, 0, 99999); B.capSc.b = clamp(hp.cs[1]|0, 0, 99999); }
      }
    }
    if (B.matchT >= B.dur) matchEnd();
  }
  capVisuals();
}
function matchEnd(){
  B.over = true; firing = false; MP.sendT = 0;
  setTimeout(() => {
    if (!B || !B.mp) return;
    if (document.pointerLockElement) document.exitPointerLock();
    const {sc, rows} = mpScores();
    let title, text;
    if (B.ffa){
      const top = rows[0], draw = rows[1] && top && rows[1].ki === top.ki;
      title = draw ? 'Remíza' : (top && top.me ? 'Vítězství' : 'Konec bitvy');
      text = top ? (draw ? `Nejvíc sestřelů (${top.ki}) má víc hráčů.` : `Vyhrál ${top.me ? 'jsi ty' : top.name} s ${top.ki} sestřely.`) : '';
    } else {
      const myT = MP.team, ot = myT === 'a' ? 'b' : 'a', what = B.mode === 'cap' ? 'Body' : 'Sestřely';
      title = sc[myT] > sc[ot] ? 'Vítězství' : sc[myT] < sc[ot] ? 'Porážka' : 'Remíza';
      text = `${what}: ${myT === 'a' ? 'Modří' : 'Červení'} ${sc[myT]} : ${sc[ot]} ${ot === 'a' ? 'Modří' : 'Červení'}.`;
    }
    $('#endTitle').textContent = title;
    $('#endText').textContent = text;
    const pr = profRecord(title === 'Vítězství' ? 'win' : title === 'Remíza' ? 'draw' : 'loss');
    $('#endRows').innerHTML = rows.slice(0, 8).map(r => `<span>${mpEsc(r.name)}${r.me ? ' (ty)' : ''}</span><b>${r.ki} / ${r.de}</b>`).join('') + profEndRows(pr);
    $('#againBtn').textContent = B.online ? 'Hlasovat o další bitvě' : 'Další bitva';
    $('#end').classList.remove('hidden');
    stopEngine(); startMusic();
  }, 1800);
}

/* hlasovací a výběrové tlačítko */
function voteGroups(sel, counts, solo){
  const g = (key, title, opts) => `<div class="vgrp"><div class="vtl">${title}</div><div class="vopts">${opts.map(([v, label, sub]) => {
    const n = counts ? (counts[key][v] || 0) : 0;
    return `<button data-g="${key}" data-v="${v}" class="${String(sel[key]) === String(v) ? 'on' : ''}"><b>${label}</b>${sub ? `<small>${sub}</small>` : ''}${n ? `<i>${n}</i>` : ''}</button>`;
  }).join('')}</div></div>`;
  const air = kind === 'plane', sea = kind === 'ship';
  const modes = modesFor(kind).concat(solo ? ['classic'] : []);
  return g('map', air ? 'Letecká mapa' : 'Mapa', mapsFor(kind).map(k => [k, MAPDEFS[k].name, MAPDEFS[k].desc]))
    + g('mode', 'Herní režim', modes.map(k => [k, MODES[k].name, MODES[k].short]))
    + g('dur', sea ? 'Herní doba' : 'Herní doba (kratší hra = menší bojiště)', DURS.map(d => [d, fmtDur(d), sea ? '' : (arenaFor(d)*2) + ' m']));
}
// hra jednoho hráče: výběr bitvy
let SOLO = Object.assign({}, MATCH_DEF, store.get('tankodilna.solo', {}) || {});
if (![3,5,7].includes(SOLO.bots)) SOLO.bots = 3;
// letadla mají své mapy a nehrají o body, tanky zase pozemní mapy
function fitMatchSel(o){
  const ok = mapsFor(kind), key = {tank:'lmap', plane:'amap', ship:'smap'}[kind];
  if (!ok.includes(o.map)) o.map = ok.includes(o[key]) ? o[key] : {tank:'les', plane:'hory', ship:'more'}[kind];
  o[key] = o.map;
  if (o.mode === 'cap' && kind !== 'tank') o.mode = 'tdm';
}
function matchOpen(){
  if (!MAPDEFS[SOLO.map]) SOLO.map = 'les'; if (!MODES[SOLO.mode]) SOLO.mode = 'cap'; if (!DURS.includes(+SOLO.dur)) SOLO.dur = 300;
  fitMatchSel(SOLO);
  const el = $('#matchMenu');
  $('#matchBody').innerHTML = voteGroups(SOLO, null, true) + `<div class="vgrp"><div class="vtl">AI boti v tvém týmu (nepřátel je o jednoho víc, aby to bylo vyrovnané)</div><div class="vopts">${[3,5,7].map(n => `<button data-g="bots" data-v="${n}" class="${SOLO.bots === n ? 'on' : ''}"><b>${n}</b></button>`).join('')}</div></div>`;
  $('#matchBody').querySelectorAll('.vgrp').forEach(g => { if (g.querySelector('[data-g="bots"]')) g.classList.toggle('hidden', SOLO.mode === 'classic'); });
  el.classList.remove('hidden');
}
function matchStart(){
  MATCH = {id:'s' + Math.random().toString(36).slice(2, 8), map:SOLO.map, mode:SOLO.mode, dur:+SOLO.dur, bots:SOLO.bots, elapsed:0};
  MP.on = false;
  $('#matchMenu').classList.add('hidden');
  enterBattle();
}
// hra s přáteli: hlasování v lobby
MP.vt = Object.assign({map:'les', mode:'cap', dur:300}, store.get('tankodilna.vote', {}) || {});
if (!MAPDEFS[MP.vt.map]) MP.vt.map = 'les'; if (!['cap','tdm','ffa'].includes(MP.vt.mode)) MP.vt.mode = 'cap'; if (!DURS.includes(+MP.vt.dur)) MP.vt.dur = 300;
MP.rdy = 0; MP.voteEnd = 0; MP.lastMatch = ''; MP.lj = 0;
function mpRunningMatch(){
  if (!MP.gr) return null;
  let best = null;
  for (const p of MP.gr.peers()){
    if (p.sameTab || p.kind !== 'viewer') continue;
    const pr = p.presence || {}; if (pr.st !== 'battle' || pr.k !== mpK()) continue;
    const mt = sanitizeMatch(pr.mt); if (!mt) continue;
    const el = clamp(+pr.me || 0, 0, 99999); if (el > mt.dur - 4) continue;
    if (!best || el > best.el) best = {mt, el, n:1}; else if (best.mt.id === mt.id) best.n++;
  }
  return best;
}
function mpLobbyPeers(){
  if (!MP.gr) return [];
  return MP.gr.peers().filter(p => { const pr = p.presence || {}; return p.kind === 'viewer' && pr.st !== 'battle' && pr.k === mpK() && pr.lm; })
    .sort((a, b) => ((+a.presence.lj || 9e15) - (+b.presence.lj || 9e15)) || (a.peer < b.peer ? -1 : 1));
}
// kamarádi ve stejné hře, kteří mají vybrané jiné vozidlo (tank × letadlo): bez stejné volby by každý hrál sám
function mpOtherKind(){
  if (!MP.gr) return [];
  return MP.gr.peers().filter(p => { const pr = p.presence || {}; return !p.sameTab && p.kind === 'viewer' && pr.st !== 'battle' && pr.lm && pr.k && pr.k !== mpK(); });
}
const KIND_NAME = {tank:'tank', plane:'letadlo', ship:'loď'};
function mpTally(lobby){
  const cnt = {map:{}, mode:{}, dur:{}};
  for (const p of lobby){ const v = p.presence.vt; if (!Array.isArray(v)) continue; if (mapsFor(kind).includes(v[0])) cnt.map[v[0]] = (cnt.map[v[0]] || 0) + 1; if (modesFor(kind).includes(v[1])) cnt.mode[v[1]] = (cnt.mode[v[1]] || 0) + 1; if (DURS.includes(+v[2])) cnt.dur[+v[2]] = (cnt.dur[+v[2]] || 0) + 1; }
  return cnt;
}
function mpPick(c, def){ const ks = Object.keys(c); if (!ks.length) return def; const mx = Math.max(...ks.map(k => c[k])); const top = ks.filter(k => c[k] === mx); return top[Math.floor(Math.random()*top.length)]; }
function mpDesignProblem(){
  // starší tank bez munice a motoru: rozmístit je samo, ať jde hrát hned
  if (!crewReady(design)){
    autoReady(design); try{ store.set(KEYS().cur, design); }catch(e){}
    try{ rebuildPreview(); renderTab(); renderSpec(); }catch(e){}
  }
  if (!crewReady(design)) return 'Tvůj tank nemá usazeného řidiče, střelce nebo nabíječe. Zavři tohle okno, na kartě Posádka je usaď a pak dej znovu Jsem připraven.';
  const iss = designIssues(design);
  if (iss.length) return 'Tvůj tank má díly, které k sobě nesedí: ' + iss.join(' ') + ' Oprav je v dílně a pak dej znovu Jsem připraven.';
  return '';
}
function mpShowProblem(t){
  mpMsg(t);
  const st = $('#mpVoteSt'); st.textContent = t; st.style.color = '#8a2a1e'; st.dataset.err = '1';
  clearTimeout(mpShowProblem.t); mpShowProblem.t = setTimeout(() => { st.style.color = ''; st.dataset.err = ''; }, 8000);
  if (!$('#mpMenu').classList.contains('hidden')) st.scrollIntoView({block:'nearest'});
}
function mpStartMatch(mt, elapsed){
  MATCH = Object.assign({}, mt, {elapsed:elapsed || 0});
  MP.lastMatch = mt.id; MP.rdy = 0; MP.voteEnd = 0;
  const bad = mpDesignProblem();
  if (bad){ mpShowProblem(bad); return; }
  $('#mpMenu').classList.add('hidden'); $('#matchMenu').classList.add('hidden');
  MP.on = true; enterBattle();
}
function mpLobbyTick(){
  if (!MP.gr || mode === 'battle') return;
  const open = !$('#mpMenu').classList.contains('hidden');
  if (!!MP.lmSent !== open){ MP.lmSent = open; if (!open) MP.rdy = 0; mpPresence(); }
  const run = mpRunningMatch(), lobby = mpLobbyPeers(), leader = lobby[0], other = mpOtherKind();
  if (run && open && MP.rdy && MP.lastMatch !== run.mt.id){ mpStartMatch(run.mt, run.el); return; }
  let vc = null;
  if (!run && open && leader && leader.sameTab && !other.length){
    const ready = lobby.filter(p => p.presence.rdy);
    if (ready.length){
      if (!MP.voteEnd) MP.voteEnd = Date.now() + 12000;
      if (ready.length === lobby.length || Date.now() >= MP.voteEnd){
        const c = mpTally(lobby);
        const mt = {id:Math.random().toString(36).slice(2, 10), map:mpPick(c.map, MP.vt.map), mode:mpPick(c.mode, MP.vt.mode), dur:+mpPick(c.dur, MP.vt.dur), bots:MP.botN};
        mpStartMatch(mt, 0); return;
      }
      vc = Math.max(0, Math.ceil((MP.voteEnd - Date.now())/1000));
    } else MP.voteEnd = 0;
  }
  if (MP.vcSent !== vc){ MP.vcSent = vc; mpPresence(); }
  if (open) mpRenderVote(run, lobby, leader, other);
}
setInterval(mpLobbyTick, 300);
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('#mpKindFix'); if (!b) return;
  const k = b.dataset.k; if (!['tank','plane','ship'].includes(k)) return;
  setKind(k); MP.rdy = 0; try{ mpPresence(); }catch(_){}
});
function mpRenderVote(run, lobby, leader, other = []){
  const el = $('#mpVote'); if (!el) return;
  const cnt = mpTally(lobby), dis = !!run;
  fitMatchSel(MP.vt);
  const html = voteGroups({map:MP.vt.map, mode:MP.vt.mode, dur:MP.vt.dur}, cnt, false);
  if (el.dataset.h !== html){ el.dataset.h = html; el.innerHTML = html; }
  el.classList.toggle('dis', dis);
  const st = $('#mpVoteSt'), go = $('#mpGo');
  if (!MP.gr){ st.textContent = ''; go.textContent = 'Do boje'; return; }
  if (st.dataset.err === '1'){ go.textContent = MP.rdy ? 'Zrušit připravenost' : 'Jsem připraven'; return; }
  if (!run && other.length){
    const ok = other[0].presence.k, names = other.map(p => mpEsc(String(p.presence.n || p.presence.ln || 'Hráč').slice(0, 16))).join(', ');
    const h = `<b>${names}</b> ${other.length > 1 ? 'mají' : 'má'} vybrané <b>${KIND_NAME[ok] || ok}</b>, ty máš <b>${KIND_NAME[mpK()] || mpK()}</b>. Tanky, letadla a lodě hrají zvlášť, vyberte si všichni stejné. <button class="mbtn" id="mpKindFix" data-k="${mpEsc(ok)}">Přepnout na ${KIND_NAME[ok] || ok}</button>`;
    if (st.dataset.kh !== h){ st.dataset.kh = h; st.innerHTML = h; }
    go.textContent = MP.rdy ? 'Zrušit připravenost' : 'Jsem připraven';
    return;
  }
  st.dataset.kh = '';
  if (run){
    st.innerHTML = `Právě běží bitva: <b>${mpEsc(MAPDEFS[run.mt.map].name)}</b>, ${mpEsc(MODES[run.mt.mode].name)}, zbývá ${fmtClock(run.mt.dur - run.el)}.`;
    go.textContent = 'Připojit se do bitvy';
  } else {
    const ready = lobby.filter(p => p.presence.rdy).length, lvc = leader && typeof leader.presence.vc === 'number' ? leader.presence.vc : null;
    st.innerHTML = ready ? `Připraveno ${ready} z ${lobby.length}. ${lvc != null ? `Bitva začne za <b>${lvc} s</b>, nebo hned, až budou všichni připraveni.` : ''}` : 'Vyber mapu, režim a dobu. Až budeš chtít hrát, dej Jsem připraven.';
    go.textContent = MP.rdy ? 'Zrušit připravenost' : 'Jsem připraven';
  }
}
function mpDestroyed(id){
  if (!B || !B.online) return;
  MP.dsOut.push(id); if (MP.dsOut.length > 40) MP.dsOut.shift();
  MP.sendT = Math.min(MP.sendT, 0.02);
}
function mpApplyDestroyed(peer, ids){
  let st = MP.dsSeen.get(peer); if (!st){ st = new Set(); MP.dsSeen.set(peer, st); }
  for (const id of ids){
    if (typeof id !== 'number' || st.has(id)) continue;
    st.add(id); if (st.size > 200){ const it = st.values(); st.delete(it.next().value); }
    const o = B.objs[id]; if (!o) continue;
    if (o.kind === 'house' || o.kind === 'veh') collapseHouse(o.box, false);
    else knockObj(o, Math.cos(id*2.399), Math.sin(id*2.399), false);
  }
}


