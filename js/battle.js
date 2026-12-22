'use strict';
/* ================= BATTLE ================= */
const AI_RED = ['Kladivo','Medvěd','Sršeň','Vlk','Býk','Jezevec','Kanec','Tur'];
const AI_BLUE = ['Sokol','Rys','Orel','Jestřáb','Bobr'];
function randomDesign(rnd, team, name){
  const pick = a => a[Math.floor(rnd()*a.length)];
  const pal = team === 'red' ? [['#6b6a62','#4a4c48'],['#7a6f55','#4f4636'],['#5a5f63','#3c4044'],['#8a7d63','#5b513e']] : [['#5d6442','#3f4a32'],['#6e6a4a','#4f4a32'],['#4f5a3a','#2e3624']];
  const p = pick(pal);
  const crews = [
    {ridic:[0,0], strelec:[2,2], nabijec:[0,2], velitel:[1,3]},
    {ridic:[2,0], strelec:[0,1], nabijec:[2,2], velitel:[1,2]},
    {ridic:[1,0], strelec:[0,2], nabijec:[2,2], velitel:null}
  ];
  if (B && B.sea){
    const hull = pick(['sh_mtb','sh_mtb','sh_patrol','sh_corv','sh_frig','sh_dd','sh_dd','sh_dd','sh_cl','sh_cl','sh_ca','sh_bc','sh_bb','sh_mon','sh_ddmod','sh_aux','sh_pocket','sh_super','sh_predread','sh_armcr','sh_olddd','sh_mines']);
    const tu = pick(CHASSIS[hull].allowT), okG = SHIP_GUNS.filter(k => !gunIssue(hull, tu, k));
    const d = {kind:'ship', ai:true, name, chassis:hull, turret:tu, gun:okG.length ? pick(okG) : 'mg127', armor:pick(['light','std','std','heavy']),
      bridge:pick(Object.keys(BRIDGES).concat(['auto','auto','auto'])), funnel:pick(Object.keys(FUNNELS).concat(['auto','auto','auto'])), color1:pick(['#6b6f72','#5a6068','#7a7d80','#4f5a63']), color2:pick(['#4a4f55','#3c4248','#8a8d90']), pattern:pick(['none','none','splinter','stripes'])};
    return sanitize(d);
  }
  if (B && B.air) return planeRandomDesign(rnd, team, name);   // letadla bojují jen s letadly
  return sanitize({ai:true, name, chassis:pick(kindKeys(CHASSIS, false)), turret:pick(['box','box','round','open','casemate','pan','hex','osc','ktiger','saucer','cone','wedge','unmanned','spgopen']), gun:pick(Object.keys(GUNS)), armor:pick(['light','std','std','heavy']),
    crew:pick(crews), color1:p[0], color2:p[1], pattern:pick(['none','spots','stripes','digital']),
    decalTurret:pick([...Object.keys(SYMBOLS), ...FLAGS]), decalHull:pick(['none','none', ...Object.keys(SYMBOLS)])});
}
function makeTank(d, team, isPlayer, x, z, yaw, name){
  if (isPlane(d)) return makePlaneT(d, team, isPlayer, x, z, yaw, name);
  const m = buildTank(d), c = CHASSIS[d.chassis], st = stats(d);
  const T = {d, m, c, g:GUNS[d.gun], t:TURRETS[d.turret], st, team, isPlayer, name,
    pos:new V3(x, Hgt(x,z), z), yaw, speed:0, vel:new V3(), throttle:0, steer:0, turretYaw:0, elev:0.02,
    hp:st.hp, maxHp:st.hp, alive:true, reload:1.5, reloadMax:1.5, clip:GUNS[d.gun].clip||0, muzzleIdx:0, recoilT:0,
    tiltX:0, tiltZ:0, radius:Math.max(c.W, c.L)*0.5, center:new V3(), invBody:new THREE.Matrix4(), invTur:new THREE.Matrix4(),
    spotUntil:0, smokeUntil:0, dustT:0, crew:{}, label:null, ai:null};
  T.steerVis = 0; T.markD = 0;
  for (const r in d.crew){ const s = d.crew[r]; if (s) T.crew[r] = {alive:true, wounded:false, cell:s, p:slotPos(c, s[0], s[1]), react:null, blink:Math.random()*4}; }
  T.mods = {};
  if (!c.ship){ if (!d.mods || !d.mods.munice || !d.mods.motor) autoMods(d); for (const k in MODS){ const s = d.mods[k]; if (s) T.mods[k] = {cell:s, p:slotPos(c, s[0], s[1]).add(new V3(0, -c.H*0.25, 0)), dmg:0}; } }
  if (c.ship){
    const cp = m.crewPos, ps = {ridic:cp.bridge.clone(), velitel:cp.bridge.clone().add(new V3(0.6,0.3,0)), strelec:cp.turret.clone(), nabijec:cp.turret.clone().add(new V3(0,-1.2,-1))};
    for (const r in T.crew) if (ps[r]) T.crew[r].p = ps[r];
    T.clip = (GUNS[d.gun].clip || 1)*(m.nTurrets || 1);
  }
  if (!isPlayer){
    const rr = Math.random;
    T.ai = {target:null, re:0, flank:(rr()-0.5)*1.4, pref:(B && B.sea) ? 380+rr()*380 : 70+rr()*90, err:team==='red'?6:5, minErr:team==='red'?1.6:1.3, errVec:new V3(), los:false, losT:0,
      stuckT:0, lastPos:new V3(x,0,z), unstick:0, roamX:(rr()-0.5)*300};
    const el = document.createElement('div'); el.className = 'lbl ' + team; $('#labels').appendChild(el); T.label = el;
  }
  B.scene.add(m.root); setCasters(m.root);
  return T;
}
const alive = (T, r) => !!(T.crew[r] && T.crew[r].alive);

function enterBattle(){
  audio(); stopMusic();
  $('#garage').classList.add('hidden'); $('#hud').classList.remove('hidden');
  $('#end').classList.add('hidden'); $('#pause').classList.add('hidden');
  startBattle(); mode = 'battle'; paused = false; qualityBattleStart();
  startEngine(); checkRotate();
}
function exitToGarage(){
  if (typeof REC !== 'undefined' && REC.mr) recStop();
  if (B && !B.counted && (B.mp ? (MP.kills || MP.deaths || B.matchT > 20) : (B.stats.kills || B.time > 15))) profRecord('quit');
  if (B && !B.online && MP.teamSave){ MP.team = MP.teamSave; MP.teamSave = null; }
  MP.on = false; MP.remotes.clear(); mpResetBots(); MP.kills = 0; MP.deaths = 0; MP.clockLast = 0; $('#chatBox').classList.add('hidden'); setTimeout(mpPresence, 50); $('#againBtn').textContent = 'Znovu do boje';
  if (document.pointerLockElement) document.exitPointerLock();
  stopEngine(); disposeBattle();
  mode = 'garage'; paused = false; dailyRestore();
  $('#hud').classList.add('hidden'); $('#end').classList.add('hidden'); $('#pause').classList.add('hidden');
  $('#garage').classList.remove('hidden');
  resize(); startMusic();
}
function disposeBattle(){
  if (!B) return;
  freeObj(B.scene, true);
  // kamufláže a znaky botů, kteří zmizeli už během bitvy
  for (const k in texCache) texCache[k].dispose();
  for (const k in decalMatCache) decalMatCache[k].map.dispose();
  $('#labels').innerHTML = ''; $('#feed').innerHTML = '';
  B = null;
}
let camYaw = 0, camPitch = -0.1, zoom = false, firing = false;
function startBattle(){
  disposeBattle();
  const scene = new THREE.Scene();
  const sea = isShip(design); if (!sea) setLandMap(MATCH.map, arenaFor(+MATCH.dur));
  const big = !sea && !!(MAPDEFS[MATCH.map] && MAPDEFS[MATCH.map].air);
  useMap(sea, big);
  const cam = new THREE.PerspectiveCamera(TOUCH?66:62, VW/VH, 0.3, sea ? 4000 : big ? 6000 : 1400);
  B = {scene, cam, tanks:[], shells:[], boxes:[], trees:[], objs:[], pool:[], pi:0, time:0, over:false, endT:-1, spot:new Map(), spotT:0, falling:[], treeGrid:null, treeInst:null,
       sea, big, mapSize: sea ? 1700 : big ? AIRS - 200 : 860, aimPoint:new V3(), stats:{shots:0, hits:0, kills:0, dmg:0}, mapT:0, crewDirty:true, teamsDirty:true,
       mode:MATCH.mode, ffa:MATCH.mode === 'ffa', dur:MATCH.dur, matchT:0, mapKey:MATCH.map, air:isPlane(design),
       caps:CAPS.map(c => ({x:c[0], z:c[1], own:0, prog:0})), capSc:{a:0, b:0}, capAcc:0};
  B.mp = MATCH.mode !== 'classic'; B.online = B.mp && MP.on && !!MP.gr; B.arena = sea ? 405 : big ? AIRS/2 - 220 : ARENA;
  if (sea) buildSeaWorld(); else buildWorld();
  if (!B.treeGrid) B.treeGrid = new Map();
  buildMinimapBg();
  initMarks();
  const pool = new THREE.SphereGeometry(1,7,5);
  for (let i=0;i<440;i++){ const m = new THREE.Mesh(pool, new THREE.MeshBasicMaterial({transparent:true, depthWrite:false})); m.visible = false; scene.add(m); B.pool.push({m, life:0, max:1, size:1, grow:1, op:1, vel:new V3(), drag:1}); }
  B.tracerGeo = new THREE.BoxGeometry(0.14,0.14,1);
  B.tracerMat = new THREE.MeshBasicMaterial({color:0xffc66e});
  const rnd = seeded((Math.random()*1e9)|0);
  const SZ = sea ? 640 : big ? SPAWN_Z*AK : SPAWN_Z, SX = sea ? 5 : big ? 3 : 1;
  MP.remotes.clear(); MP.myShots = []; MP.respawnAt = 0; MP.killedBy = null; MP.qcSeen.clear(); MP.ctSeen.clear(); MP.dsSeen.clear(); MP.dsOut = []; MP.protUntil = 4;
  mpResetBots(); MP.bj = Date.now(); MP.cfg = [0, clamp((MATCH.bots|0) + (B.online ? 0 : 1), 0, 8)]; MP.lastWall = 0; MP.yieldUntil = 0; MP.hostPr = null; $('#chatBox').classList.add('hidden');
  MP.kills = 0; MP.deaths = 0; MP.goneSc = {a:0, b:0}; MP.bk = []; MP.bd = []; MP.lastKi.clear(); MP.clockLast = 0;
  if (!B.online){ MP.teamSave = MP.team; MP.team = 'a'; }
  if (MATCH.elapsed) B.matchT = MATCH.elapsed;
  if (B.online){
    let mx = MP.round;
    for (const p of MP.gr.peers()){ const pr = p.presence || {}; if (!p.sameTab && pr.st === 'battle' && pr.k === mpK()) mx = Math.max(mx, pr.rd|0); }
    MP.round = mx;
    MP.life++;
  }
  $('#qcBtn').classList.toggle('hidden', !(B.online && TOUCH)); $('#qcBar').classList.add('hidden'); mpToggleBoard(false);
  $('#againBtn').textContent = 'Znovu do boje';
  if (B.mp){
    MP.dJson = mpCompactDesign();
    const sp = mpSpawnPoint();
    B.player = makeTank(design, 'blue', true, sp.x, sp.z, sp.yaw, design.name || 'Ty');
    B.player.absTeam = MP.team;
    B.tanks.push(B.player); camYaw = sp.yaw;
  } else {
  B.player = makeTank(design, 'blue', true, 0, -SZ, 0, design.name || 'Ty');
  B.player.absTeam = 'a';
  B.tanks.push(B.player);
  [-34, 34, 68, -68].forEach((x, i) => { const t = makeTank(randomDesign(rnd,'blue',AI_BLUE[i]), 'blue', false, x*SX, -SZ+4+i*4, 0, AI_BLUE[i]); t.absTeam = 'a'; B.tanks.push(t); });
  const reds = AI_RED.slice().sort(() => rnd()-0.5).slice(0,5);
  [-70,-35,0,35,70].forEach((x, i) => { const t = makeTank(randomDesign(rnd,'red',reds[i]), 'red', false, x*SX, SZ-Math.abs(x)*0.05, Math.PI, reds[i]); t.absTeam = 'b'; B.tanks.push(t); });
  camYaw = 0;
  }
  camPitch = -0.08; zoom = false; firing = false; setZoom(false);
  $('#hName').textContent = B.player.name;
  setupCrewCanvas();
  $('#hGun').textContent = B.player.g.name;
  $('#touchUI').classList.toggle('hidden', !TOUCH); $('#hud').classList.toggle('touch', TOUCH);
  $('#zoomBtn').textContent = B.player.plane ? 'Bomba' : 'Zoom';
  $('#lockBtn').classList.toggle('hidden', !B.player.plane); $('#lockBtn').classList.remove('on');
  $('#joyHint').textContent = B.player.plane ? 'Řízení' : 'Jízda';
  if (B.player.plane) camPitch = 0;
  const help = $('#help');
  help.textContent = B.player.plane ? (TOUCH ? 'Levý palec řídí letadlo, Pal střílí, Bomba shodí bombu, Zámek zamkne nepřítele' : 'Klikni do hry. Myš řídí letadlo, levé tlačítko střílí, pravé nebo B bomba, E zámek na nepřítele, W/S plyn, A/D směrovka, H ovládání') : TOUCH ? 'Levý palec jízda, tah vpravo míření, Pal střílí, Zoom zaměřovač' : 'Klikni do hry. WASD jízda, myš míření, levé tlačítko pal, pravé nebo Shift zoom, H ovládání, Esc pauza';
  if (B.mp) help.textContent = `${MAPDEFS[B.mapKey] ? MAPDEFS[B.mapKey].name : ''}, ${MODES[B.mode].name}, ${fmtDur(B.dur)}. ${MODES[B.mode].help} ${B.online ? (TOUCH ? 'Klepni na skóre pro tabulku, 💬 zprávy a chat. ' : 'Tab tabulka, 1–6 rychlé zprávy, Enter chat. ') : (TOUCH ? 'Klepni na skóre pro tabulku. ' : 'Tab tabulka. ')}` + help.textContent;
  help.style.opacity = 1; setTimeout(() => { if (help) help.style.opacity = 0; }, 9000);
  for (const T of B.tanks) poseInit(T);
}

/* ---- particles ---- */
function puff(pos, o){
  const p = B.pool[B.pi++ % B.pool.length];
  p.m.visible = true; p.m.position.copy(pos);
  p.m.material.color.set(o.color || 0x777777);
  p.m.material.blending = o.add ? THREE.AdditiveBlending : THREE.NormalBlending;
  p.size = o.size || 1; p.grow = o.grow == null ? 1.5 : o.grow; p.life = p.max = o.life || 1; p.op = o.op == null ? 0.7 : o.op; p.drag = o.drag == null ? 0.3 : o.drag;
  p.vel.copy(o.vel || new V3(0,0,0));
  p.m.scale.setScalar(p.size); p.m.material.opacity = p.op;
}
function updateParticles(dt){
  for (const p of B.pool){
    if (p.life <= 0) continue;
    p.life -= dt; if (p.life <= 0){ p.m.visible = false; continue; }
    const k = 1 - p.life/p.max;
    p.m.scale.setScalar(p.size*(1+p.grow*k));
    p.m.material.opacity = p.op*(1-k);
    p.vel.multiplyScalar(Math.pow(p.drag, dt));
    p.m.position.addScaledVector(p.vel, dt);
  }
}
function explosion(pos, cal, kind){
  const s = 0.6 + cal/90;
  puff(pos, {color:0xffb04a, size:s*0.9, grow:1.6, life:0.18, op:0.95, add:true});
  for (let i=0;i<(kind==='ground'?7:5);i++){
    const v = new V3((Math.random()-0.5)*4, 2+Math.random()*4, (Math.random()-0.5)*4);
    puff(pos, {color: kind==='ground' ? 0x5e523d : 0x55524c, size:s*(0.5+Math.random()*0.5), grow:2.2, life:1.2+Math.random(), op:0.6, vel:v, drag:0.4});
  }
  if (kind === 'tank') for (let i=0;i<5;i++) puff(pos, {color:0xffd27a, size:0.12, grow:0, life:0.35, op:1, add:true, vel:new V3((Math.random()-0.5)*18, Math.random()*10, (Math.random()-0.5)*18), drag:0.2});
}
function volAt(p){ return clamp(1 - p.distanceTo(B.cam.position)/650, 0.03, 1); }

/* ---- tank physics ---- */
function placeTank(T, dt, snap){
  const x = T.pos.x, z = T.pos.z, f = new V3(Math.sin(T.yaw),0,Math.cos(T.yaw)), l = new V3(Math.cos(T.yaw),0,-Math.sin(T.yaw));
  const hl = T.m.L*0.45, hw = T.m.W*0.45;
  const hF = Hgt(x+f.x*hl, z+f.z*hl), hB = Hgt(x-f.x*hl, z-f.z*hl), hL = Hgt(x+l.x*hw, z+l.z*hw), hR = Hgt(x-l.x*hw, z-l.z*hw);
  const tx = -Math.atan2(hF-hB, 2*hl), tz = Math.atan2(hL-hR, 2*hw);
  const k = snap ? 1 : clamp(dt*6, 0, 1);
  T.tiltX += (tx - T.tiltX)*k; T.tiltZ += (tz - T.tiltZ)*k;
  T.pos.y = Math.max(Hgt(x,z), (hF+hB+hL+hR)/4);
  T.m.root.position.copy(T.pos); T.m.root.rotation.y = T.yaw;
  T.m.body.rotation.set(T.tiltX, 0, T.tiltZ);
  T.m.turret.rotation.y = T.turretYaw;
  T.m.gunPivot.rotation.x = -T.elev;
}
const _mm = new THREE.Matrix4(), _mx = new V3(), _my = new V3(), _mz = new V3();
function initMarks(){
  const mk = (draw) => { const cv = document.createElement('canvas'); cv.width = 32; cv.height = 64; const x = cv.getContext('2d'); draw(x); return new THREE.CanvasTexture(cv); };
  const trackT = mk(x => { x.fillStyle = 'rgba(48,38,26,0.55)'; x.fillRect(1,0,30,64); x.fillStyle = 'rgba(30,24,16,0.95)'; for (let i=0;i<64;i+=11) x.fillRect(1,i,30,6); });
  const tireT = mk(x => { x.fillStyle = 'rgba(48,38,26,0.6)'; x.fillRect(4,0,24,64); x.fillStyle = 'rgba(30,24,16,0.95)'; for (let i=0;i<64;i+=10){ x.fillRect(5,i,9,5); x.fillRect(18,i+5,9,5); } });
  const geo = new THREE.PlaneGeometry(1,1); geo.rotateX(-Math.PI/2);
  B.marks = {};
  for (const [k, tex] of [['track',trackT],['tire',tireT]]){
    const mat = new THREE.MeshLambertMaterial({map:tex, transparent:true, opacity:0.75, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-2, polygonOffsetUnits:-2});
    const m = new THREE.InstancedMesh(geo, mat, 2600); m.count = 0; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    B.scene.add(m); B.marks[k] = {m, i:0, n:0};
  }
}
function addMark(kind, x, z, yaw, w, l){
  const M = B.marks[kind], N = 2600;
  _my.set(Hgt(x-0.5,z)-Hgt(x+0.5,z), 1, Hgt(x,z-0.5)-Hgt(x,z+0.5)).normalize();
  _mz.set(Math.sin(yaw),0,Math.cos(yaw)); _mz.addScaledVector(_my, -_mz.dot(_my)).normalize();
  _mx.crossVectors(_my, _mz).normalize();
  _mm.makeBasis(_mx.multiplyScalar(w), _my, _mz.multiplyScalar(l)); _mm.setPosition(x, Hgt(x,z)+0.06, z);
  M.m.setMatrixAt(M.i, _mm); M.i = (M.i+1) % N; M.n = Math.min(N, M.n+1); M.m.count = M.n; M.m.instanceMatrix.needsUpdate = true;
}
function driveTank(T, dt){
  const can = alive(T,'ridic');
  const thr = can ? T.throttle : 0, str = can ? T.steer : 0;
  const em = T.mods && T.mods.motor ? [1, 0.5, 0][T.mods.motor.dmg] : 1;
  const vmax = T.st.speed*(T.crew.ridic && T.crew.ridic.wounded ? 0.85 : 1)*em;
  const f = new V3(Math.sin(T.yaw),0,Math.cos(T.yaw));
  const slope = (Hgt(T.pos.x+f.x*2.5, T.pos.z+f.z*2.5) - Hgt(T.pos.x-f.x*2.5, T.pos.z-f.z*2.5))/5;
  let target = thr >= 0 ? thr*vmax : thr*vmax*0.45;
  target *= 1 - clamp(slope*Math.sign(target)*1.6, -0.25, 0.7);
  const acc = Math.abs(target) > Math.abs(T.speed) && Math.sign(target) === Math.sign(T.speed || target) ? 4.5 : 9;
  T.speed += clamp(target - T.speed, -acc*dt, acc*dt);
  let turnK = 1 - Math.abs(T.speed)/Math.max(vmax,1)*0.35;
  if (T.c.wheels || T.c.halftrack) turnK *= clamp(Math.abs(T.speed)/4, 0, 1);
  T.yaw += str*T.c.turn*dt*turnK;
  const nx = T.pos.x + Math.sin(T.yaw)*T.speed*dt, nz = T.pos.z + Math.cos(T.yaw)*T.speed*dt;
  T.vel.set((nx-T.pos.x)/dt, 0, (nz-T.pos.z)/dt);
  T.pos.x = nx; T.pos.z = nz;
  collide(T);
  const AR = B.arena || 405;
  T.pos.x = clamp(T.pos.x, -AR, AR); T.pos.z = clamp(T.pos.z, -AR, AR);
  if (T.isPlayer && !B.sea && Math.max(Math.abs(T.pos.x), Math.abs(T.pos.z)) > AR - 6 && B.time > (B.edgeMsgT || 0)){ B.edgeMsgT = B.time + 3; takenMsgRaw('Hranice bojiště'); }
  if (T.m.trk) animTracks(T.m.trk, T.speed*dt);
  if (T.m.wheels.length){
    T.steerVis += (str*0.5 - T.steerVis)*Math.min(1, dt*6);
    for (const w of T.m.wheels){ w.st.rotation.y = T.steerVis*w.steer; w.sp.rotation.x += T.speed*dt/w.r; }
  }
  T.markD += Math.abs(T.speed)*dt;
  if (T.markD > 0.6){
    T.markD = 0;
    if (T.pos.distanceToSquared(B.cam.position) < 260*260){
      const lx = Math.cos(T.yaw), lz = -Math.sin(T.yaw), back = T.c.wheels ? -T.m.L*0.37 : (T.c.halftrack ? -T.m.L*0.35 : -T.m.L*0.4);
      for (const s2 of [-1,1]){
        addMark(T.c.wheels ? 'tire' : 'track', T.pos.x + lx*s2*T.m.markX + f.x*back, T.pos.z + lz*s2*T.m.markX + f.z*back, T.yaw, T.m.markW, 0.68);
        if (T.c.halftrack) addMark('tire', T.pos.x + lx*s2*T.m.markX + f.x*T.m.L*0.34, T.pos.z + lz*s2*T.m.markX + f.z*T.m.L*0.34, T.yaw, 0.36, 0.68);
      }
    }
  }
  placeTank(T, dt, false);
  if (Math.abs(T.speed) > 4){
    T.dustT -= dt;
    if (T.dustT <= 0 && T.pos.distanceTo(B.cam.position) < 260){ T.dustT = 0.14;
      const back = T.pos.clone().addScaledVector(f, -T.m.L*0.5); back.y += 0.5;
      puff(back, {color:0x8a7e62, size:0.7, grow:2.5, life:1.4, op:0.35, vel:new V3((Math.random()-0.5)*1.5, 0.8, (Math.random()-0.5)*1.5)}); }
  }
}
function collide(T){
  const R = T.radius*0.85;
  for (const b of B.boxes){
    const cx = clamp(T.pos.x, b.min.x, b.max.x), cz = clamp(T.pos.z, b.min.z, b.max.z);
    const dx = T.pos.x-cx, dz = T.pos.z-cz, d = Math.hypot(dx,dz);
    if (d < R){
      if (b.brk && !b.brk.dead && Math.abs(T.speed) > 2.5 && T.c.mass >= b.brk.ram){ if (b.brk.veh){ crushVehicle(b, T, true); T.speed *= (b.brk.type === 'car' || b.brk.type === 'jeep') ? 0.85 : 0.55; } else { collapseHouse(b, true); T.speed *= 0.55; } break; }
      if (d < 1e-4){ T.pos.x += R; continue; }
      T.pos.x += dx/d*(R-d); T.pos.z += dz/d*(R-d); T.speed *= 0.6;
    }
  }
  const gi = Math.floor((T.pos.x+MAP/2)/FC), gj = Math.floor((T.pos.z+MAP/2)/FC);
  for (let a=-1;a<=1;a++) for (let b=-1;b<=1;b++){
    const list = B.treeGrid.get((gi+a)+','+(gj+b)); if (!list) continue;
    for (const tr of list){
      if (tr.fallen) continue;
      const dx = T.pos.x-tr.x, dz = T.pos.z-tr.z, d = Math.hypot(dx,dz), m = R*0.75 + tr.r;
      if (d < m){
        if (Math.abs(T.speed) > (tr.kind === 'tree' ? 1.5 : 0.6) || T.c.mass > 30 || (Math.abs(T.throttle) > 0.5 && T.c.mass >= 8 && alive(T, 'ridic'))){ knockObj(tr, -dx/(d||1), -dz/(d||1)); if (tr.kind === 'tree') T.speed *= 0.82; }
        else { T.pos.x += dx/(d||1)*(m-d); T.pos.z += dz/(d||1)*(m-d); T.speed *= 0.5; }
      }
    }
  }
  for (const O of B.tanks){
    if (O === T || (O.plane && (O.alive || O.crash))) continue;
    const dx = T.pos.x-O.pos.x, dz = T.pos.z-O.pos.z, d = Math.hypot(dx,dz), m = (T.radius+O.radius)*0.75;
    if (d < m && d > 1e-4){ const p = (m-d)*0.5; T.pos.x += dx/d*p; T.pos.z += dz/d*p; if (O.alive){ O.pos.x -= dx/d*p; O.pos.z -= dz/d*p; } T.speed *= 0.8; }
  }
}
const tmpA = new V3(), tmpB = new V3(), tmpC = new V3(), tmpZ = new V3();
function aimGun(T, point, dt){
  const gp = T.m.gunPivot.getWorldPosition(tmpA);
  const dx = point.x-gp.x, dz = point.z-gp.z, d = Math.hypot(dx,dz), dy = point.y-gp.y;
  const wantYaw = Math.atan2(dx,dz);
  const arg = Math.min(1, G*d/(T.g.v*T.g.v));
  const wantPitch = T.g.torpedo ? 0 : Math.atan2(dy, d) + 0.5*Math.asin(arg);
  const bd = T.m.gunPivot.getWorldDirection(tmpB);
  const curYaw = Math.atan2(bd.x, bd.z), curPitch = Math.asin(clamp(bd.y,-1,1));
  const trav = T.t.traverse*(alive(T,'strelec') ? (T.crew.strelec.wounded ? 0.8 : 1) : 0.35);
  const ey = wrap(wantYaw-curYaw), ep = wantPitch-curPitch;
  T.turretYaw += clamp(ey, -trav*dt, trav*dt);
  if (T.t.casemate){ const yl = T.t.yawLimit || 0.26; T.turretYaw = clamp(T.turretYaw, -yl, yl); }
  else T.turretYaw = wrap(T.turretYaw);
  const elevRate = (T.g.auto ? 0.9 : 0.55)*(alive(T,'strelec') ? 1 : 0.4);
  T.elev = clamp(T.elev + clamp(ep, -elevRate*dt, elevRate*dt), -0.2, T.g.auto ? 1.3 : T.g.rocket ? 0.85 : T.g.missile ? 0.5 : T.g.he ? 0.75 : 0.45);
  T.m.turret.rotation.y = T.turretYaw;
  T.m.gunPivot.rotation.x = -T.elev;
  shipSync(T);
  if (T.c.ship){ (T.aimTarget || (T.aimTarget = new V3())).copy(point); T.aimOk = Math.abs(ey) < 0.06 && Math.abs(ep) < 0.09; }
  return {ey, ep};
}
const TORP_SEC = {key:'torpsec', name:'Torpédo', cal:533, pen:999, dmg:170, v:28, torpedo:true, barrels:[[0,0]]};
function fireTorpedoes(T, aimPt){
  if (!T.alive || !T.m.torpTubes || !T.m.torpTubes.length || (T.torpReload || 0) > 0) return false;
  const n = T.m.torpTubes.length, base = Math.atan2(aimPt.x - T.pos.x, aimPt.z - T.pos.z);
  T.m.torpTubes.forEach((tp, i) => {
    const p = T.m.body.localToWorld(tp.clone()); p.y = -0.35;
    const a = base + (i - (n-1)/2)*0.035, dir = new V3(Math.sin(a), 0, Math.cos(a));
    const mesh = new THREE.Mesh(B.tracerGeo, MAT.dark); mesh.scale.set(3.5, 3.5, 5); mesh.position.copy(p); B.scene.add(mesh);
    B.shells.push({pos:p, vel:dir.multiplyScalar(TORP_SEC.v), owner:T, g:TORP_SEC, life:80, travel:0, mesh});
    if (B.mp) mpOnShot(T, B.shells[B.shells.length-1]);
    puff(new V3(p.x, 0.3, p.z), {color:0xeef4f6, size:0.8, grow:2, life:1.2, op:0.7, vel:new V3(0,2,0)});
  });
  T.torpReload = 28;
  boom(volAt(T.pos)*0.5, 300, 1.2);
  if (T.isPlayer) takenMsgRaw(`Torpéda vypuštěna (${n})`);
  return true;
}
function tryFire(T){
  if (!T.alive || T.reload > 0) return false;
  if (!alive(T,'strelec')){
    if (!['nabijec','velitel','ridic'].some(r => alive(T,r))) return false;
    if (!T.subAim){ T.subAim = B.time + 5; if (T.isPlayer) hitMsg('sub', [], false, false); return false; }
    if (B.time < T.subAim) return false;
    T.subAim = 0;
  }
  const g = T.g;
  const mz = T.m.muzzles[T.muzzleIdx % T.m.muzzles.length]; T.muzzleIdx++;
  const p = mz.getWorldPosition(new V3());
  const dir = T.m.gunPivot.getWorldDirection(new V3());
  if (T.c.ship && T.aimOk && T.aimTarget && !g.torpedo){
    const tx = T.aimTarget.x - p.x, tz = T.aimTarget.z - p.z, dh = Math.hypot(tx, tz), dy = T.aimTarget.y - p.y;
    const pitch = g.missile ? Math.atan2(dy, dh) : Math.atan2(dy, dh) + 0.5*Math.asin(Math.min(1, G*dh/(g.v*g.v)));
    const yaw = Math.atan2(tx, tz);
    dir.set(Math.sin(yaw)*Math.cos(pitch), Math.sin(pitch), Math.cos(yaw)*Math.cos(pitch));
  }
  const disp = (T.c.ship && !g.auto ? 0.00085 : 1)*(g.rocket ? 0.022 : g.missile ? 0.002 : g.auto ? 0.004 : 0.0016)*(alive(T,'strelec') ? 1 : 3);
  dir.x += (Math.random()-0.5)*disp*2; dir.y += (Math.random()-0.5)*disp*2; dir.z += (Math.random()-0.5)*disp*2; dir.normalize();
  if (g.torpedo){ p.y = -0.35; dir.y = 0; dir.normalize(); }
  if (T.plane){ const cv = T.pos.clone().addScaledVector(planeFwd(T), 260); dir.copy(cv.sub(p).normalize()); dir.x += (Math.random()-0.5)*disp*2; dir.y += (Math.random()-0.5)*disp*2; dir.z += (Math.random()-0.5)*disp*2; dir.normalize(); }
  const mesh = new THREE.Mesh(B.tracerGeo, g.torpedo ? MAT.dark : B.tracerMat); mesh.scale.set(g.torpedo ? 3.5 : 1, g.torpedo ? 3.5 : 1, g.torpedo ? 5 : clamp(g.v*0.008, 1.5, 5)); mesh.position.copy(p); B.scene.add(mesh);
  B.shells.push({pos:p.clone(), vel:dir.clone().multiplyScalar(g.v).add(T.plane ? T.vel : tmpZ.set(0,0,0)), owner:T, g, life:g.torpedo ? 75 : g.missile ? 9 : 7, travel:0, mesh});
  if (B.mp) mpOnShot(T, B.shells[B.shells.length-1]);
  const mult = (T.mods && T.mods.munice && T.mods.munice.dmg ? 1.35 : 1)*(alive(T,'nabijec') ? (T.crew.nabijec.wounded ? 1.3 : 1) : 2.5)*(alive(T,'velitel') ? 0.92 : 1)*(T.isPlayer ? 1 : (T.team==='red' ? 1.15 : 1.05));
  const nT = T.m.nTurrets || 1, clipSize = (g.clip || 1)*nT;
  if (clipSize > 1){ T.clip--; if (T.clip <= 0){ T.clip = clipSize; T.reload = T.reloadMax = (g.clip ? g.clipReload : g.reload)*mult; } else { T.reload = T.reloadMax = g.clip ? g.reload : 0.4; } }
  else T.reload = T.reloadMax = g.reload*mult;
  T.recoilT = g.rocket ? 0 : g.auto ? 0.06 : 0.25;
  T.spotUntil = Math.max(T.spotUntil, B.time + 5);
  puff(p, {color:0xffc060, size:0.35+g.cal/220, grow:1.4, life:0.09, op:1, add:true});
  for (let i=0;i<(g.auto?1:4);i++) puff(p.clone().addScaledVector(dir, 0.5+i*0.6), {color:0xb9b4a6, size:0.4+g.cal/300, grow:3, life:1.2, op:0.45, vel:dir.clone().multiplyScalar(3).add(new V3(0,0.8,0)), drag:0.3});
  gunSound(g, p);
  if (T.isPlayer){ B.stats.shots++; react(T, ['strelec'], 'fire', 0.35); }
  return true;
}
function updateShells(dt){
  for (let i=B.shells.length-1; i>=0; i--){
    const s = B.shells[i];
    s.life -= dt;
    if (s.g.missile){
      s.age = (s.age || 0) + dt;
      let tg = null;
      if (s.owner.isPlayer) tg = B.aimPoint;
      else if (s.owner.ai && s.owner.ai.target && s.owner.ai.target.alive) tg = s.owner.ai.target.center;
      if (tg && s.age > 0.25 && s.owner.alive){
        const want = tg.clone().sub(s.pos).normalize(), cur = s.vel.clone().normalize();
        const ang = cur.angleTo(want), mx = 1.3*dt;
        if (ang > 1e-4) cur.lerp(want, Math.min(1, mx/ang)).normalize();
        s.vel.copy(cur.multiplyScalar(s.g.v));
      }
    } else if (s.g.torpedo){ s.vel.y = 0; s.pos.y = -0.35; if (Math.random() < 0.5) puff(new V3(s.pos.x, 0.1, s.pos.z), {color:0xf0f6f6, size:0.35, grow:2, life:2, op:0.6, drag:0.5}); }
    else s.vel.y -= G*dt;
    const step = tmpC.copy(s.vel).multiplyScalar(dt), len = step.length();
    const dir = step.clone().divideScalar(len);
    let best = len, hit = null;
    for (const T of B.tanks){
      if (T === s.owner) continue;
      if (T.center.distanceTo(s.pos) > len + T.radius + 3) continue;
      const h = hitTank(T, s.pos, dir, best);
      if (h && h.t < best){ best = h.t; hit = {kind:'tank', T, h}; }
    }
    for (const b of B.boxes){ const r = segBox(s.pos, dir, best, b.min, b.max); if (r && r.t < best){ best = r.t; hit = {kind:'box', b}; } }
    const n = Math.max(1, Math.ceil(best/3));
    for (let k=1;k<=n;k++){ const t = best*k/n, sx = s.pos.x+dir.x*t, sz = s.pos.z+dir.z*t; if (s.g.torpedo ? Hgt(sx, sz) > -0.5 : s.pos.y+dir.y*t < Srf(sx, sz)){ best = t; hit = {kind:'ground'}; break; } }
    shellProps(s, dir, best);
    const np = s.pos.clone().addScaledVector(dir, best);
    s.travel += best;
    const lim = B.sea ? 950 : 600;
    if (hit || s.life <= 0 || Math.abs(np.x) > lim || Math.abs(np.z) > lim){
      if (hit) impact(s, hit, np, dir);
      B.scene.remove(s.mesh); B.shells.splice(i,1); continue;
    }
    if ((s.g.rocket || s.g.missile) && Math.random() < 0.7) puff(np, {color:0xcfc9bb, size:0.35, grow:3, life:1.6, op:0.5, vel:new V3(0,0.6,0), drag:0.5});
    s.pos.copy(np); s.mesh.position.copy(np); s.mesh.lookAt(np.x+s.vel.x, np.y+s.vel.y, np.z+s.vel.z);
  }
}
function hitTank(T, p0, dir, maxLen0){
  const SS = T.m.S || 1, maxLen = maxLen0/SS;
  const lp = p0.clone().applyMatrix4(T.invBody), ld = dir.clone().transformDirection(T.invBody);
  let r = segBox(lp, ld, maxLen, T.m.hullBox.min, T.m.hullBox.max), part = 'hull', LD = ld;
  const tp = p0.clone().applyMatrix4(T.invTur), td = dir.clone().transformDirection(T.invTur);
  const r2 = segBox(tp, td, maxLen, T.m.tBox.min, T.m.tBox.max);
  if (r2 && (!r || r2.t < r.t)){ r = r2; part = 'turret'; LD = td; }
  if (T.m.supBox){ const r3 = segBox(lp, ld, maxLen, T.m.supBox.min, T.m.supBox.max); if (r3 && (!r || r3.t < r.t)){ r = r3; part = 'super'; LD = ld; } }
  if (!r) return null;
  return {t:r.t*SS, axis:r.axis, sign:r.sign, part, ld:LD};
}
const SIDE = {front:'čela', side:'boku', rear:'zádi', top:'stropu', bottom:'dna'};
function impact(s, hit, np, dir){
  const g = s.g;
  if (B.sea && hit.kind === 'ground' && Hgt(np.x, np.z) < -0.3){ splash(np, g.cal); boom(volAt(np)*0.4, 600, 0.8); return; }
  explosion(np, g.cal, hit.kind === 'tank' ? 'tank' : 'ground');
  impactSound(g, np, hit.kind === 'tank'); B.lastImpact = np.clone();
  if (hit.kind === 'tank') resolveHit(s, hit.T, hit.h, np, dir);
  if (!B.sea){
    if (hit.kind === 'box' && hit.b && hit.b.brk) hitHouse(hit.b, g.dmg*(g.he ? 1.8 : 0.9));
    knockAround(np, 0.8 + g.cal/(g.he ? 55 : 90));
  }
  if (g.he){
    const BR = g.blast || 7;
    if (g.bomb){ for (let i=0;i<4;i++) puff(np.clone().add(new V3((Math.random()-0.5)*BR*0.6, 1, (Math.random()-0.5)*BR*0.6)), {color:0x4a4234, size:BR*0.35, grow:2.2, life:2.5, op:0.6, vel:new V3(0, 5 + Math.random()*4, 0), drag:0.5}); boom(volAt(np), 70, 1.6); }
    for (const T of B.tanks){
      if (!T.alive || (hit.kind==='tank' && T===hit.T)) continue;
      const d = T.center.distanceTo(np);
      if (d < BR){
        const k = 1 - d/BR;
        damage(T, s.owner, g.dmg*(g.bomb ? 0.7 : 0.22)*k, [], false);
        for (const r in T.crew) if (T.crew[r].alive && Math.random() < (g.bomb ? 0.35 : 0.15)*k) killCrew(T, r, s.owner);
        checkDead(T, s.owner, false);
      }
    }
  }
}
function resolveHit(s, T, h, np, dir){
  if (!T.alive) return;
  if (T.plane){ planeHit(s, T, h, np, dir); return; }
  const g = s.g, A = T.st;
  let armor, face;
  if (h.part === 'hull'){
    if (h.axis === 'z'){ face = h.sign > 0 ? 'front' : 'rear'; armor = h.sign > 0 ? A.armorF : A.armorR; }
    else if (h.axis === 'x'){ face = 'side'; armor = A.armorS; }
    else { face = h.sign > 0 ? 'top' : 'bottom'; armor = h.sign > 0 ? A.armorR*0.5 : A.armorS*0.5; }
  } else if (h.part === 'super'){
    face = h.axis === 'z' ? (h.sign > 0 ? 'front' : 'rear') : h.axis === 'x' ? 'side' : 'top';
    armor = Math.max(4, A.armorS*0.2);
  } else {
    const tf = A.turretF;
    if (h.axis === 'z'){ face = h.sign > 0 ? 'front' : 'rear'; armor = h.sign > 0 ? tf : tf*0.55; }
    else if (h.axis === 'x'){ face = 'side'; armor = tf*0.7; }
    else { face = 'top'; armor = T.t.openTop ? 0 : tf*0.35; }
  }
  const cos = Math.abs(h.ld[h.axis]);
  const pen = g.heat ? g.pen : g.pen*(1 - Math.min(s.travel,1500)/3000);
  const eff = armor / Math.max(cos, 0.2);
  const ricoLim = (T.t.rico && h.part === 'turret') ? 0.47 : 0.33;
  let res;
  if (armor > 0 && !g.he && cos < ricoLim && Math.random() < 0.85) res = 'rico';
  else if (armor === 0 || pen >= eff) res = 'pen';
  else res = g.he ? 'he' : 'nopen';
  const owner = s.owner, killed = [], wounded = [];
  T.lastHit = {p:np.clone().applyMatrix4(T.invBody), n:new V3(h.part === 'hull' || h.part === 'super' ? (h.axis === 'x' ? h.sign : 0) : 0, h.axis === 'y' ? h.sign : 0, h.axis === 'z' ? h.sign : 0), cal:g.cal, torp:!!g.torpedo};
  if (owner.isPlayer && res !== 'rico' && res !== 'nopen') B.stats.hits++;
  if (res === 'pen' || res === 'he'){
    const hitL = np.clone().applyMatrix4(T.invBody), dL = dir.clone().transformDirection(T.invBody);
    const spall = hitL.addScaledVector(dL, res === 'pen' ? 1.3 : 0.3);
    const rad = (res === 'pen' ? (1.1 + g.cal/200)*(g.he ? 1.4 : 1) : 0.9)/(T.m.S || 1);
    const pk = res === 'pen' ? 0.9 : 0.35;
    // motor vepředu stíní posádku před střelami zepředu
    const eng = T.mods && T.mods.motor, engD = eng ? Math.hypot(eng.p.x - spall.x, eng.p.z - spall.z) : 99;
    const engShield = eng && h.part !== 'turret' && engD < rad*1.2 && (face === 'front' || face === 'side') ? 0.45 : 1;
    let ammo = false, modHit = [];
    if (T.mods && !T.c.ship){
      const am = T.mods.munice;
      if (am){ const da = Math.hypot(am.p.x - spall.x, am.p.z - spall.z);
        if (da < rad*1.25){
          const pBoom = (res === 'pen' ? 0.6 : 0.12)*(1 - da/(rad*1.25)*0.5)*(h.part === 'turret' ? 0.6 : 1);
          if (Math.random() < pBoom) ammo = true;
          else if (!am.dmg){ am.dmg = 1; modHit.push('munice'); }
        } }
      if (eng && engD < rad*1.3 && Math.random() < (res === 'pen' ? 0.85 : 0.4)){
        eng.dmg = Math.min(2, eng.dmg + 1); modHit.push(eng.dmg >= 2 ? 'motor zničen' : 'motor');
        if (eng.dmg >= 2 && !T.remote && !(T.fire > B.time)){ T.fire = B.time + 10 + Math.random()*8; T.firePt = eng.p.clone().add(new V3(0, T.c.H*0.6, 0)); }
      }
      if (modHit.length && T.isPlayer) B.crewDirty = true;
    }
    for (const r in T.crew){
      const c = T.crew[r]; if (!c.alive) continue;
      if (engShield < 1 && Math.random() > engShield) continue;
      const dd = Math.hypot(c.p.x - spall.x, c.p.z - spall.z);
      if (dd < rad && Math.random() < pk - dd/rad*0.45){ killCrew(T, r, owner); killed.push(r); }
      else if (dd < rad*1.7 && Math.random() < 0.45){
        if (c.wounded){ killCrew(T, r, owner); killed.push(r); } else { c.wounded = true; wounded.push(r); if (T.isPlayer) B.crewDirty = true; }
      }
    }
    if (T.isPlayer){
      react(T, Object.keys(T.crew), 'scared', 1.8);
      if (wounded.length) react(T, wounded, 'hurt', 2.2);
      if (killed.length) react(T, Object.keys(T.crew).filter(r => !killed.includes(r) && !wounded.includes(r)), 'shock', 2.4);
    }
    const dm = (res === 'pen' ? g.dmg*(0.8 + Math.random()*0.4) : g.dmg*0.3)*(h.part === 'super' ? 0.75 : 1);
    if (T.c.ship && (res === 'pen' || g.he) && Math.random() < (h.part === 'super' ? 0.35 : 0.2) && !(T.fire > B.time)){
      if (T.remote) {} else T.fire = B.time + 12 + Math.random()*10; T.firePt = np.clone().applyMatrix4(T.invBody);
      if (T.isPlayer) setTimeout(() => takenMsgRaw('Požár na palubě!'), 900);
    }
    damage(T, owner, dm);
    if (!ammo && T.c.ship) ammo = res === 'pen' && Math.random() < 0.045;
    if (ammo && !T.remote) T.hp = 0;
    const dead = checkDead(T, owner, ammo);
    if (owner.isPlayer) hitMsg(res, killed, dead, ammo, modHit);
    if (T.isPlayer) takenMsg(res, face, h.part, killed, dead, wounded, modHit);
  } else {
    if (T.isPlayer) react(T, Object.keys(T.crew), 'flinch', 0.6);
    if (owner.isPlayer) hitMsg(res, [], false, false);
    if (T.isPlayer) takenMsg(res, face, h.part, [], false);
  }
}
function damage(T, owner, dm){
  if (T.isPlayer && B.mp && B.time < MP.protUntil) return;
  if (T.remote) return;
  if (owner && owner !== T){ T.lastAtt = owner; T.lastAttT = B.time; }
  T.hp = Math.max(0, T.hp - dm);
  if (owner && owner.isPlayer) B.stats.dmg += dm;
  if (T.isPlayer) B.crewDirty = true;
}
function killCrew(T, r, owner){
  if (T.remote) return;
  if (!T.crew[r] || !T.crew[r].alive) return;
  T.crew[r].alive = false;
  if (T.c.ship) T.crew[r].respawn = B.time + 12;
  if (T.isPlayer){ B.crewDirty = true; }
}
function checkDead(T, owner, ammo){
  if (!T.alive || T.remote) return false;
  const core = T.c.ship ? true : ['ridic','strelec','nabijec'].some(r => alive(T,r));
  if (T.hp > 0 && core) return false;
  if (B.mp) mpOnDeath(T, owner);
  destroyTank(T, ammo);
  feed(owner ? `${owner.name} ${T.plane ? 'sestřelil' : 'zničil'} ${T.name}` : `${T.name} ${T.plane ? 'havaroval' : 'byl zničen'}`, owner && owner.isPlayer);
  if (owner && owner.isPlayer){ B.stats.kills++; react(owner, Object.keys(owner.crew), 'cheer', 2.4); }
  else if (B.player.alive && T.team === 'blue' && !T.isPlayer) react(B.player, Object.keys(B.player.crew), 'sad', 1.6);
  if (T.isPlayer) react(T, Object.keys(T.crew), 'scared', 999);
  return true;
}
renderer.localClippingEnabled = true;
function shipWreck(T, ammo){
  const lh = T.lastHit || {p:new V3(0, T.m.H*0.6, 0), n:new V3(1,0,0), cal:150};
  const L = T.m.L;
  const split = ammo || lh.torp || lh.cal >= 280 || Math.random() < 0.35;
  if (!split){
    const r = 0.8 + lh.cal/180, hg = new THREE.CircleGeometry(r, 12), pos = hg.attributes.position;
    for (let i=1;i<pos.count;i++){ const k = 0.6 + Math.random()*0.7; pos.setXYZ(i, pos.getX(i)*k, pos.getY(i)*k, 0); }
    const hole = new THREE.Mesh(hg, new THREE.MeshBasicMaterial({color:0x080707, side:THREE.DoubleSide, polygonOffset:true, polygonOffsetFactor:-4}));
    const n = lh.n.lengthSq() > 0 ? lh.n.clone().normalize() : new V3(1,0,0);
    hole.position.copy(lh.p).addScaledVector(n, 0.06); hole.lookAt(hole.position.clone().add(n));
    T.m.body.add(hole); T.holeP = lh.p.clone().addScaledVector(n, 0.4);
    return;
  }
  const cutZ = clamp(lh.p.z, -L/(T.m.S||1)*0.3, L/(T.m.S||1)*0.3);
  const half = T.m.root.clone(true); B.scene.add(half);
  const halves = [{root:T.m.root, sign:1, plane:new THREE.Plane()}, {root:half, sign:-1, plane:new THREE.Plane()}];
  for (const hv of halves) hv.root.traverse(o => { if (o.isMesh || o.isLine){ o.material = o.material.clone(); o.material.clippingPlanes = [hv.plane]; o.material.side = THREE.DoubleSide; } });
  T.split = {cutZ, halves, t:0, dir:Math.random() < 0.5 ? 1 : -1};
  explosion(T.m.body.localToWorld(new V3(0, T.m.H*0.5, cutZ)), 400, 'tank');
}
function updateSplit(T, dt){
  const sp = T.split; sp.t += dt;
  const k = Math.min(1, sp.t/14);
  sp.halves.forEach(hv => {
    const body = hv.root.children[0];
    hv.root.position.set(T.pos.x, -Math.min(sp.t*0.35, T.m.H + T.m.clr + 6), T.pos.z);
    hv.root.position.x += Math.sin(T.yaw)*hv.sign*k*3; hv.root.position.z += Math.cos(T.yaw)*hv.sign*k*3;
    const th = -hv.sign*(0.04 + k*0.32);
    body.rotation.set(th, 0, sp.dir*k*0.1*hv.sign);
    const SS = T.m.S || 1; body.position.set(0, SS*sp.cutZ*Math.sin(th), SS*sp.cutZ*(1 - Math.cos(th)));
    hv.root.updateMatrixWorld(true);
    const n = new V3(0, 0, hv.sign).transformDirection(body.matrixWorld), p = new V3(0, 0, sp.cutZ).applyMatrix4(body.matrixWorld);
    hv.plane.setFromNormalAndCoplanarPoint(n, p);
  });
  T.splitFx = (T.splitFx || 0) - dt;
  if (T.splitFx <= 0 && sp.t < 30){
    T.splitFx = 0.1;
    const body = sp.halves[0].root.children[0], p = new V3(0, T.m.H*0.5, sp.cutZ).applyMatrix4(body.matrixWorld);
    if (p.y > -1.5){ puff(p, {color:0xff8a30, size:1.6, grow:1, life:0.6, op:0.9, add:true, vel:new V3(0,4,0)}); puff(p, {color:0x1f1d1b, size:2.2, grow:3.5, life:5, op:0.65, vel:new V3(1.2,4,0.6), drag:0.7}); }
  }
}
function destroyTank(T, ammo){
  T.alive = false; T.speed = 0; T.hp = 0; T.smokeUntil = B.time + 45;
  T.m.root.traverse(o => { if (o.isMesh){ if (o.material.userData.decal) o.visible = false; else o.material = MAT.burnt; } });
  if (T.c.ship) shipWreck(T, ammo);
  if (T.plane){ ammo = false; T.crash = {spin:(Math.random()-0.5)*4, t:0}; T.m.props.forEach(p => { if (p.flame) p.flame.visible = false; if (p.disc) p.disc.visible = false; }); }
  if (ammo){ T.m.turret.position.y += 1.1; T.m.turret.rotation.z = 0.35; T.m.turret.rotation.y += 0.9; explosion(T.center.clone().add(new V3(0,1,0)), 260, 'tank'); }
  else explosion(T.center, 150, 'tank');
  destroySound(T.center, ammo);
  if (T.label) T.label.style.display = 'none';
  B.teamsDirty = true; B.crewDirty = true;
}

/* ---- AI ---- */
function hasLOS(a, b){
  const dx = b.x-a.x, dy = b.y-a.y, dz = b.z-a.z, d = Math.hypot(dx,dy,dz), n = Math.ceil(d/6);
  let woods = 0;
  for (let i=1;i<n;i++){ const t = i/n, x = a.x+dx*t, z = a.z+dz*t, y = a.y+dy*t, gh = Hgt(x,z); if (y < gh + 0.2) return false;
    if (!B.sea && y < gh + 9){ const fi = fIdx(x,z); if (fi >= 0 && FOREST[fi] && (woods += d/n) > 38) return false; } }
  const dir = tmpA.set(dx/d, dy/d, dz/d);
  for (const bx of B.boxes){ if (segBox(a, dir, d-1, bx.min, bx.max)) return false; }
  return true;
}
function updateSpotting(){
  B.spot = new Map();
  for (const a of B.tanks){
    if (!a.alive) continue;
    const eye = a.center.clone(); eye.y += 1.2;
    for (const e of B.tanks){
      if (!e.alive || !isEnemy(a, e)) continue;
      const d = a.center.distanceTo(e.center);
      if (B.ffa && e === a) continue;
      if ((B.time < e.spotUntil && d < (B.sea ? 1700 : 700)) || (d < (B.sea ? 1300 : 520) && hasLOS(eye, e.center))){ const k = spotKey(a); let st = B.spot.get(k); if (!st){ st = new Set(); B.spot.set(k, st); } st.add(e); }
    }
  }
}
function aiTick(T, dt){
  const A = T.ai;
  A.re -= dt; A.losT -= dt;
  if (A.re <= 0 || (A.target && !A.target.alive)){
    A.re = 1.2;
    let best = null, bd = 1e9;
    for (const e of (B.spot.get(spotKey(T)) || NOSET)){ if (!e.alive) continue; const d = e.center.distanceTo(T.center); if (e.plane && !T.g.auto && d > 140) continue; if (d < bd){ bd = d; best = e; } }
    if (best !== A.target){ A.target = best; A.err = Math.max(A.err, 4); newErr(A); }
  }
  const tgt = A.target;
  const f = new V3(Math.sin(T.yaw),0,Math.cos(T.yaw));
  let heading, thr = 0.9;
  if (tgt){
    const dx = tgt.pos.x-T.pos.x, dz = tgt.pos.z-T.pos.z, dist = Math.hypot(dx,dz);
    const ang = Math.atan2(dx,dz);
    if (T.t.casemate || dist < A.pref){ heading = ang + (T.c.mass > 40 ? 0.35 : 0); thr = dist < A.pref*0.55 && !(A.noBack > B.time) ? -0.6 : (Math.abs(wrap(ang - T.yaw)) < 0.3 ? 0.15 : 0); if (T.t.casemate && dist > A.pref) thr = 0.8; }
    else { heading = ang + A.flank; thr = 0.9; }
  } else {
    const goal = aiGoal(T, A);
    if (goal){ heading = Math.atan2(goal.x - T.pos.x, goal.z - T.pos.z); if (Math.hypot(goal.x - T.pos.x, goal.z - T.pos.z) < (goal.near || 10)) thr = 0.15; }
    else {
      const gz = (T.team === 'blue' ? 1 : -1)*SPAWN_Z*0.7;
      heading = Math.atan2(A.roamX - T.pos.x, gz - T.pos.z);
      if (Math.abs(T.pos.z - gz) < 30) thr = 0.2;
    }
  }
  // vyhýbání překážkám: bot „ohmatá“ několik směrů před sebou a vybere nejbližší volný, stranu objezdu si pamatuje
  if (!B.sea){
    A.navT = (A.navT || 0) - dt;
    if (A.navT <= 0){
      A.navT = 0.3;
      const rad = T.radius*0.8 + 1.2, L = 9 + T.radius*2 + Math.abs(T.speed)*0.6, sd = A.navSide || (Math.random() < 0.5 ? 1 : -1);
      let pick = null;
      for (const off of [0, 0.3, 0.6, 0.9, 1.2, 1.6, 2.0, 2.5, 3.0]){
        for (const sg of off ? [sd, -sd] : [1]){ const hh = heading + off*sg; if (rayFree(T.pos.x, T.pos.z, hh, L, rad)){ pick = hh; if (off) A.navSide = sg; break; } }
        if (pick != null) break;
      }
      if (pick == null) pick = heading + Math.PI;
      if (Math.abs(wrap(pick - heading)) < 0.01) A.navSide = 0;
      A.navOff = wrap(pick - heading);
    }
    if (A.navOff){ heading += A.navOff; thr = Math.max(thr, 0.55); }
  }
  if (B.sea){
    const goal = tgt ? tgt.pos : (B.mp && A.wp) || new V3(A.roamX, 0, T.team === 'blue' ? 180 : -180);
    if (seaBlocked(T.pos, goal)){
      if (!A.side) A.side = T.pos.x >= 0 ? 1 : -1;
      const wx = A.side*610, wz = Math.abs(T.pos.x - wx) < 140 ? goal.z : 0;
      heading = Math.atan2(wx - T.pos.x, wz - T.pos.z); thr = 0.9;
    }
  }
  if (B.sea){
    const la = Math.max(60, T.m.L*0.8);
    const land = (h) => Hgt(T.pos.x + Math.sin(h)*la, T.pos.z + Math.cos(h)*la) > -T.m.clr - 1;
    if (land(T.yaw) || land(heading)){
      for (const off of [0.5,-0.5,1.0,-1.0,1.6,-1.6,2.4,-2.4]){ if (!land(T.yaw+off)){ heading = T.yaw + off; break; } }
      thr = Math.min(thr, 0.5);
    }
    if (T.grounded > 1.5){ A.unstick = 4; T.grounded = 0; }
  }
  const diff = wrap(heading - T.yaw);
  let st = clamp(diff*2.2, -1, 1);
  if (thr > 0 && Math.abs(diff) > 1) thr = 0.25;
  if ((T.c.wheels || T.c.halftrack) && Math.abs(thr) < 0.3 && Math.abs(diff) > 0.3) thr = 0.4;
  // zaseknutí: vyjeď opačným směrem, než se tank naposledy snažil jet
  A.stuckT += dt; A.thrSum = (A.thrSum || 0) + thr*dt;
  if (A.stuckT > 1.6 && !T.c.ship){
    const avg = A.thrSum/A.stuckT, moved = Math.hypot(T.pos.x-A.lastPos.x, T.pos.z-A.lastPos.z);
    if (A.unstick <= 0 && alive(T, 'ridic') && Math.abs(avg) > 0.25 && moved < 1.2){
      A.unstick = 1.2*clamp(13/Math.max(T.st.speed, 1), 1, 2.6); A.unDir = avg > 0 ? -1 : 1;
      A.unN = (A.unN || 0) + 1; if (!A.unSt || A.unN % 2 === 0) A.unSt = A.unSt ? -A.unSt : (Math.random() < 0.5 ? -1 : 1);
      if (avg < 0) A.noBack = B.time + 8;
      A.navT = 0; A.navSide = -(A.navSide || 1);
    }
    A.lastPos.copy(T.pos); A.stuckT = 0; A.thrSum = 0;
  }
  if (A.unstick > 0){
    A.unstick -= dt; thr = 0.85*(A.unDir || -1); st = A.unSt || 1;
  }
  T.throttle = thr; T.steer = st;
  if (tgt){
    const gp = T.m.gunPivot.getWorldPosition(new V3());
    const dist = gp.distanceTo(tgt.center), tf = dist/T.g.v;
    const aimP = tgt.center.clone().addScaledVector(tgt.vel, tf).add(A.errVec);
    const e = aimGun(T, aimP, dt);
    if (A.losT <= 0){ A.losT = 0.35; A.los = hasLOS(gp, tgt.center); }
    if (B.sea && T.m.torpTubes && T.m.torpTubes.length && !(T.torpReload > 0) && A.los && dist > 120 && dist < 900 && Math.random() < dt*0.25){
      const lt = dist/TORP_SEC.v, pr = tgt.pos.clone().addScaledVector(tgt.vel, lt*0.85);
      fireTorpedoes(T, pr);
    }
    if (A.los && T.reload <= 0 && Math.abs(e.ey) < 0.025 && Math.abs(e.ep) < 0.03 && dist < (B.sea ? (T.g.torpedo ? 700 : 1300) : 480)){
      if (tryFire(T)){ A.err = Math.max(A.minErr, A.err*0.78); newErr(A); }
    }
  } else {
    aimGun(T, T.center.clone().addScaledVector(f, 60), dt);
  }
}
function rayFree(x, z, h, len, rad){
  const dx = Math.sin(h), dz = Math.cos(h), AR = (B.arena || 405) - 4;
  if (Math.abs(x + dx*len) > AR || Math.abs(z + dz*len) > AR) return false;
  for (const b of B.boxes){
    if (b.max.y - b.min.y < 0.8) continue;
    const x0 = b.min.x - rad, x1 = b.max.x + rad, z0 = b.min.z - rad, z1 = b.max.z + rad;
    if (x > x0 && x < x1 && z > z0 && z < z1){ const cx = (b.min.x + b.max.x)/2 - x, cz = (b.min.z + b.max.z)/2 - z; if (cx*dx + cz*dz > 0) return false; continue; }
    let t0 = 0, t1 = len;
    if (Math.abs(dx) < 1e-6){ if (x < x0 || x > x1) continue; } else { let a = (x0 - x)/dx, c = (x1 - x)/dx; if (a > c){ const q = a; a = c; c = q; } t0 = Math.max(t0, a); t1 = Math.min(t1, c); if (t0 > t1) continue; }
    if (Math.abs(dz) < 1e-6){ if (z < z0 || z > z1) continue; } else { let a = (z0 - z)/dz, c = (z1 - z)/dz; if (a > c){ const q = a; a = c; c = q; } t0 = Math.max(t0, a); t1 = Math.min(t1, c); if (t0 > t1) continue; }
    return false;
  }
  return true;
}
function newErr(A){ A.errVec.set(Math.random()-0.5, (Math.random()-0.5)*0.6, Math.random()-0.5).normalize().multiplyScalar(A.err*(0.4+Math.random()*0.6)); }

/* ---- player aim ---- */
function aimRay(o, d, skip, maxD){
  let best = maxD;
  for (const b of B.boxes){ const r = segBox(o, d, maxD, b.min, b.max); if (r && r.t > skip && r.t < best) best = r.t; }
  for (const T of B.tanks){
    if (T === B.player) continue;
    const oc = tmpA.copy(T.center).sub(o), tca = oc.dot(d); if (tca < skip) continue;
    const d2 = oc.lengthSq() - tca*tca, rr = T.radius*0.75;
    if (d2 < rr*rr){ const t = tca - Math.sqrt(rr*rr - d2); if (t < best) best = Math.max(t, skip); }
  }
  let prev = skip;
  for (let t = skip; t < best; t += 2.5){
    if (o.y + d.y*t < Srf(o.x+d.x*t, o.z+d.z*t)){
      let a = prev, b = t;
      for (let i=0;i<7;i++){ const m = (a+b)/2; if (o.y+d.y*m < Srf(o.x+d.x*m, o.z+d.z*m)) b = m; else a = m; }
      best = b; break;
    }
    prev = t;
  }
  return o.clone().addScaledVector(d, best);
}
function predictImpact(T){
  if (T.c.ship && T.aimOk && T.aimTarget) return T.aimTarget.clone();
  const p = T.m.muzzles[0].getWorldPosition(new V3());
  const v = T.m.gunPivot.getWorldDirection(new V3()).multiplyScalar(T.g.v);
  const st = 0.035;
  for (let i=0;i<100;i++){
    p.addScaledVector(v, st); v.y -= G*st;
    if (p.y < Srf(p.x,p.z)) return p;
    for (const b of B.boxes) if (p.x>b.min.x && p.x<b.max.x && p.y>b.min.y && p.y<b.max.y && p.z>b.min.z && p.z<b.max.z) return p;
    for (const O of B.tanks) if (O !== T && O.center.distanceToSquared(p) < 6) return p;
  }
  return p;
}
/* ---- zaměřovací zámek: přiblíží pohled na nepřítele a drží ho ---- */
const lockRange = () => B.player.plane ? (B.big ? 2600 : 1000) : 900;
function lockSet(T, txt){
  B.lock = T;
  $('#lockBtn').classList.toggle('on', !!T);
  if (txt) takenMsgRaw(txt);
}
function lockToggle(){
  if (!B || !B.player || !B.player.alive || B.over || !B.player.plane) return;
  if (B.lock){ lockSet(null, 'Zámek zrušen'); return; }
  const P = B.player, fwd = B.cam.getWorldDirection(new V3()), R = lockRange();
  let best = null, bs = 1e9;
  for (const T of B.tanks){
    if (T === P || !T.alive || !isEnemy(P, T)) continue;
    if (!P.plane && !spottedByMe(T)) continue;
    const v = T.center.clone().sub(B.cam.position), d = v.length(); if (d > R) continue;
    const a = fwd.angleTo(v); if (a > 0.95) continue;
    const sc = a + d/R*0.4; if (sc < bs){ bs = sc; best = T; }
  }
  if (!best){ takenMsgRaw('Před tebou není žádný nepřítel v dosahu zámku'); return; }
  lockSet(best, `Zamčeno: ${best.name}, ${Math.round(best.center.distanceTo(P.pos))} m`);
}
function lockTick(){
  const P = B.player, T = B.lock; if (!T) return;
  if (!P.alive || !T.alive || B.tanks.indexOf(T) < 0 || T.pos.distanceTo(P.pos) > lockRange()*1.5){ lockSet(null, P.alive ? (T.alive ? 'Cíl ztracen z dohledu' : 'Cíl zničen, zámek uvolněn') : ''); return; }
  if (P.plane){
    const dist = T.center.distanceTo(P.pos);
    const lead = T.center.clone().addScaledVector(T.vel || new V3(), dist/(P.g.v + P.speed)*0.95).sub(P.pos);
    camYaw = Math.atan2(lead.x, lead.z); camPitch = clamp(Math.atan2(lead.y, Math.hypot(lead.x, lead.z)), -1.25, 1.25);
  } else {
    const pv = P.m.root.position.clone(); pv.y += P.m.topY + 1.7;
    const v = T.center.clone().sub(pv);
    camYaw = Math.atan2(v.x, v.z); camPitch = clamp(Math.atan2(v.y, Math.hypot(v.x, v.z)), -0.65, 0.4);
  }
}
function setZoom(z){
  zoom = z;
  $('#scope').classList.toggle('hidden', !zoom);
  $('#cross').style.display = zoom ? 'none' : '';
  $('#zoomBtn').classList.toggle('on', zoom);
}
function updatePlayerCam(dt){
  lockTick();
  if (B.player.plane){ planeCam(dt); return; }
  const P = B.player, cam = B.cam;
  const cp = Math.cos(camPitch), dir = new V3(Math.sin(camYaw)*cp, Math.sin(camPitch), Math.cos(camYaw)*cp);
  let camPos, skip;
  P.m.turret.visible = !(zoom && P.alive);
  if (zoom && P.alive){ camPos = P.m.sight.getWorldPosition(new V3()); skip = 3; }
  else {
    const pivot = P.m.root.position.clone(); pivot.y += P.m.topY + 1.7;
    const dist = 6.5 + P.m.L*1.05;
    camPos = pivot.clone().addScaledVector(dir, -dist);
    const gh = Srf(camPos.x, camPos.z) + 1.3; if (camPos.y < gh) camPos.y = gh;
    skip = dist + 1;
  }
  cam.position.copy(camPos);
  cam.lookAt(camPos.x+dir.x, camPos.y+dir.y, camPos.z+dir.z);
  const fov = zoom ? 13 : (TOUCH ? 66 : 62);
  if (Math.abs(cam.fov - fov) > 0.05){ cam.fov += (fov - cam.fov)*clamp(dt*14, 0, 1); cam.updateProjectionMatrix(); }
  B.aimPoint.copy(aimRay(camPos, dir, skip, B.sea ? 2600 : 1100));
}

/* ---- HUD ---- */
let hitTimer = 0, takenTimer = 0;
function hitMsg(res, killed, dead, ammo, mods){
  const lines = [];
  if (dead) lines.push(`<div class="kill">${ammo ? 'Výbuch munice!' : 'Zničen!'}</div>`);
  else if (res === 'pen') lines.push(`<div class="pen">Průstřel</div>`);
  else if (res === 'he') lines.push(`<div class="pen">Tříštivý zásah</div>`);
  else if (res === 'rico') lines.push(`<div class="grey">Odraženo</div>`);
  else if (res === 'sub') lines.push(`<div class="grey">Střelec padl, k mířidlu jde náhradník (5 s)</div>`);
  else lines.push(`<div class="grey">Nepronikl</div>`);
  if (killed.length && !dead) lines.push(`<div class="sub">Vyřazen ${killed.map(r => ROLES[r].ins).join(', ')}</div>`);
  if (mods && mods.length && !dead) lines.push(`<div class="sub">${mods.map(m => m === 'motor zničen' ? 'Motor v plamenech' : m === 'motor' ? 'Poškozen motor' : 'Zasažena munice').join(', ')}</div>`);
  const el = $('#hitMsg'); el.innerHTML = lines.join(''); el.classList.add('show');
  clearTimeout(hitTimer); hitTimer = setTimeout(() => el.classList.remove('show'), 1500);
}
function takenMsgRaw(t){ const el = $('#takenMsg'); el.textContent = t; el.classList.add('show'); clearTimeout(takenTimer); takenTimer = setTimeout(() => el.classList.remove('show'), 2200); }
function takenMsg(res, face, part, killed, dead, wounded, mods){
  const el = $('#takenMsg');
  const pn = part === 'super' ? 'nástavby' : part === 'hull' ? (B.sea ? 'trupu' : 'korby') : 'věže';
  let t = res === 'rico' ? `Odraženo od ${SIDE[face]} ${pn}` : res === 'nopen' ? `Zásah do ${SIDE[face]} ${pn}, nepronikl` : `Průstřel ${SIDE[face]} ${pn}`;
  if (killed.length) t += `, vyřazen ${killed.map(r => ROLES[r].ins).join(', ')}`;
  if (wounded && wounded.length) t += `, zraněn ${wounded.map(r => ROLES[r].ins).join(', ')}`;
  if (mods && mods.length) t += ', ' + mods.map(m => m === 'motor zničen' ? 'MOTOR HOŘÍ, stojíme!' : m === 'motor' ? 'poškozen motor' : 'zasažena munice, nabíjení vázne').join(', ');
  if (dead) t = B.sea ? 'Loď potopena' : 'Tank zničen';
  el.textContent = t; el.classList.add('show');
  clearTimeout(takenTimer); takenTimer = setTimeout(() => el.classList.remove('show'), 2200);
  if (res === 'pen' || res === 'he' || dead){ const v = $('#vign'); v.classList.add('hit'); setTimeout(() => v.classList.remove('hit'), 60); }
}
function feed(text, me){
  const f = $('#feed'), d = document.createElement('div'); d.textContent = text; if (me) d.className = 'me';
  f.appendChild(d); while (f.children.length > 5) f.firstChild.remove();
  setTimeout(() => d.remove(), 7000);
}
/* ---- animovaná posádka dole ---- */
const crewCv = $('#crewCv'), cctx = crewCv.getContext('2d');
const CW = 66, CH = 80;
function react(T, roles, type, dur){
  if (!T || !T.isPlayer || !B) return;
  for (const r of roles){ const c = T.crew[r]; if (c && c.alive){
    if (c.react && c.react.type === 'shock' && type === 'scared' && B.time < c.react.until) continue;
    c.react = {type, until:B.time+dur, t0:B.time};
  } }
}
function setupCrewCanvas(){
  const n = Object.keys(B.player.crew).length, dpr = Math.min(window.devicePixelRatio || 1, 2);
  crewCv.width = n*CW*dpr; crewCv.height = CH*dpr; crewCv.style.width = (n*CW)+'px'; crewCv.style.height = CH+'px';
  cctx.setTransform(dpr,0,0,dpr,0,0);
}
function rrect(x, X, Y, w, h, r){ x.beginPath(); x.moveTo(X+r,Y); x.arcTo(X+w,Y,X+w,Y+h,r); x.arcTo(X+w,Y+h,X,Y+h,r); x.arcTo(X,Y+h,X,Y,r); x.arcTo(X,Y,X+w,Y,r); x.closePath(); }
function line(x, a, b, c, d){ x.beginPath(); x.moveTo(a,b); x.lineTo(c,d); x.stroke(); }
function drawCrew(){
  const P = B.player, x = cctx, t = B.time, roles = Object.keys(P.crew);
  x.clearRect(0,0,roles.length*CW,CH);
  roles.forEach((r, i) => {
    const c = P.crew[r], R = ROLES[r];
    const st = !c.alive ? 'dead' : (c.react && t < c.react.until ? c.react.type : 'idle');
    const k = c.react ? clamp((t - c.react.t0)/0.25, 0, 1) : 1;
    x.save(); x.translate(i*CW + 2, 0);
    rrect(x, 0, 0, CW-4, CH-2, 6); x.fillStyle = c.alive ? 'rgba(28,32,24,.72)' : 'rgba(40,18,16,.75)'; x.fill();
    x.fillStyle = R.color; x.fillRect(0, 0, CW-4, 4);
    x.save(); rrect(x, 1, 4, CW-6, 52, 4); x.clip();
    // interiér
    x.fillStyle = 'rgba(70,74,62,.55)'; x.fillRect(0, 4, CW, 52);
    x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(0, 44, CW, 12);
    const cx = (CW-4)/2;
    let jx = 0, jy = 0;
    if (st === 'flinch' || st === 'hurt') { const a = (1-clamp((t-c.react.t0)/0.6,0,1))*2.5; jx = (Math.random()-0.5)*a*2; jy = (Math.random()-0.5)*a; }
    if (st === 'scared' || st === 'shock') { jx = (Math.random()-0.5)*1.4; }
    const br = Math.sin(t*2.2 + i*1.3)*0.7;
    x.translate(jx, jy);
    if (st === 'dead'){ x.translate(cx, 52); x.rotate(-0.45); x.translate(-cx, -46); }
    const skin = c.alive ? '#e2b48c' : '#a9a294', suit = c.alive ? '#4f5634' : '#45443f';
    // hlava pozice
    let hx = cx, hy = 27 + br*0.4;
    if (r === 'velitel' && st === 'idle') hx += Math.sin(t*0.7)*3;
    if (r === 'strelec' && st === 'idle') { hx += 2; hy += 1.5; }
    if (st === 'fire') hy -= 3*(1-clamp((t-c.react.t0)/0.35,0,1)) - 1;
    if (st === 'cheer') hy -= 1.5 + Math.abs(Math.sin(t*9))*2;
    if (st === 'sad') hy += 2;
    // trup
    x.fillStyle = suit; rrect(x, cx-15, 38+br, 30, 22, 7); x.fill();
    x.fillStyle = 'rgba(0,0,0,.2)'; x.fillRect(cx-1, 40+br, 2, 18);
    // ruce
    x.strokeStyle = suit; x.lineWidth = 6; x.lineCap = 'round';
    const shL = [cx-12, 42+br], shR = [cx+12, 42+br];
    const hand = (sx, sy, ex, ey) => { x.strokeStyle = suit; x.lineWidth = 6; line(x, sx, sy, ex, ey); x.fillStyle = skin; x.beginPath(); x.arc(ex, ey, 3.2, 0, Math.PI*2); x.fill(); };
    let loaderShell = null;
    if (st === 'dead'){ hand(shL[0],shL[1],cx-15,56); hand(shR[0],shR[1],cx+15,56); }
    else if (st === 'cheer'){ const w = Math.sin(t*10)*3; hand(shL[0],shL[1],cx-19+w,16); hand(shR[0],shR[1],cx+19-w,16); }
    else if (st === 'scared' || st === 'shock'){ hand(shL[0],shL[1],hx-9,hy+6); hand(shR[0],shR[1],hx+9,hy+6); }
    else if (r === 'ridic'){
      const thr = P.alive ? P.throttle : 0, steer = P.alive ? P.steer : 0;
      const lL = clamp(thr + steer*0.7, -1, 1)*5, lR = clamp(thr - steer*0.7, -1, 1)*5;
      x.strokeStyle = '#2b2b26'; x.lineWidth = 2.5; line(x, cx-9, 58, cx-9+lL*0.4, 47-lL*0.2); line(x, cx+9, 58, cx+9+lR*0.4, 47-lR*0.2);
      hand(shL[0],shL[1],cx-9+lL*0.4,47-lL*0.2); hand(shR[0],shR[1],cx+9+lR*0.4,47-lR*0.2);
    } else if (r === 'nabijec'){
      const loading = P.reload > 0 && P.reloadMax > 0.6;
      if (loading){
        const q = 1 - P.reload/P.reloadMax;
        let sx, sy;
        if (q < 0.45){ const u = q/0.45; sx = cx-14+u*4; sy = 58 - u*14; hy += (1-Math.abs(u-0.5)*2)*3; }
        else if (q < 0.85){ const u = (q-0.45)/0.4; sx = cx-10+u*22; sy = 44 - Math.sin(u*Math.PI)*3; }
        else { const u = (q-0.85)/0.15; sx = cx+12+u*10; sy = 44; }
        loaderShell = [sx, sy];
        hand(shL[0],shL[1],sx-5,sy+1); hand(shR[0],shR[1],sx+5,sy-1);
      } else { hand(shL[0],shL[1],cx-6,50); hand(shR[0],shR[1],cx+16,44); x.fillStyle = '#2b2b26'; x.fillRect(cx+17, 38, 10, 12); }
    } else if (r === 'strelec'){
      const a = (P.turretYaw*8) % (Math.PI*2);
      for (const s of [-1,1]){ x.strokeStyle = '#2b2b26'; x.lineWidth = 2; x.beginPath(); x.arc(cx+s*11, 52, 5, 0, Math.PI*2); x.stroke(); line(x, cx+s*11, 52, cx+s*11+Math.cos(a*s)*5, 52+Math.sin(a*s)*5); }
      hand(shL[0],shL[1],cx-11,50); hand(shR[0],shR[1],cx+11,50);
    } else if (r === 'velitel'){
      hand(shL[0],shL[1],hx-6,hy+4); hand(shR[0],shR[1],hx+6,hy+4);
    } else { hand(shL[0],shL[1],cx-14,54); hand(shR[0],shR[1],cx+14,54); }
    // hlava
    x.fillStyle = skin; x.beginPath(); x.arc(hx, hy, 10, 0, Math.PI*2); x.fill();
    x.fillStyle = c.alive ? '#3a2f22' : '#33302b';
    x.beginPath(); x.arc(hx, hy-1, 11, Math.PI, 0); x.fill();
    x.fillRect(hx-11, hy-2, 3.5, 7); x.fillRect(hx+7.5, hy-2, 3.5, 7);
    x.strokeStyle = 'rgba(255,255,255,.12)'; x.lineWidth = 1; for (const o of [-5,0,5]) line(x, hx+o, hy-11, hx+o, hy-3);
    if (c.wounded){ x.fillStyle = '#f0ece2'; x.fillRect(hx-10, hy-6, 20, 4); x.fillStyle = '#c0281e'; x.beginPath(); x.arc(hx+4, hy-4, 1.8, 0, Math.PI*2); x.fill(); }
    // obličej
    x.strokeStyle = '#2a1d14'; x.fillStyle = '#2a1d14'; x.lineWidth = 1.4;
    const ey = hy+1;
    c.blink -= 1/60; const blink = c.blink < 0.12 && c.blink > 0; if (c.blink <= 0) c.blink = 2.5 + Math.random()*3;
    if (st === 'dead'){
      for (const s of [-1,1]){ line(x, hx+s*4-2, ey-2, hx+s*4+2, ey+2); line(x, hx+s*4-2, ey+2, hx+s*4+2, ey-2); }
      line(x, hx-3, hy+6, hx+3, hy+5.5);
    } else if (st === 'scared' || st === 'shock' || st === 'hurt'){
      for (const s of [-1,1]){ x.fillStyle = '#fff'; x.beginPath(); x.arc(hx+s*4, ey, 2.6, 0, Math.PI*2); x.fill(); x.fillStyle = '#2a1d14'; x.beginPath(); x.arc(hx+s*4, ey, 1.1, 0, Math.PI*2); x.fill(); line(x, hx+s*6.5, ey-4.5, hx+s*2, ey-5.5); }
      x.fillStyle = '#5a1e14'; x.beginPath(); x.ellipse(hx, hy+6, 2.2*k+0.8, 2.8*k+0.8, 0, 0, Math.PI*2); x.fill();
    } else if (st === 'cheer'){
      for (const s of [-1,1]){ x.beginPath(); x.arc(hx+s*4, ey+1, 2, Math.PI, 0); x.stroke(); }
      x.fillStyle = '#7a2418'; x.beginPath(); x.arc(hx, hy+4.5, 3.6, 0, Math.PI); x.fill();
    } else {
      if (r === 'velitel' && st === 'idle'){ x.fillStyle = '#1f1f1b'; x.fillRect(hx-8, ey-3, 7, 5); x.fillRect(hx+1, ey-3, 7, 5); }
      else if (blink) { for (const s of [-1,1]) line(x, hx+s*4-1.5, ey, hx+s*4+1.5, ey); }
      else for (const s of [-1,1]){ x.beginPath(); x.arc(hx+s*4, ey, 1.6, 0, Math.PI*2); x.fill(); }
      if (st === 'sad'){ x.beginPath(); x.arc(hx, hy+8, 3, Math.PI*1.15, Math.PI*1.85); x.stroke(); }
      else if (st === 'fire' || (r === 'strelec' && st === 'idle')){ line(x, hx-2, hy+5.5, hx+2, hy+5.5); }
      else { x.beginPath(); x.arc(hx, hy+4, 2.5, 0.2, Math.PI-0.2); x.stroke(); }
      if (r === 'strelec' && st !== 'sad'){ x.fillStyle = '#1f1f1b'; x.fillRect(hx+6, ey-4, 8, 6); }
    }
    if (c.alive && (P.hp/P.maxHp < 0.3 || st === 'scared')){ x.fillStyle = '#8fc4ef'; x.beginPath(); x.moveTo(hx+10, hy-6); x.quadraticCurveTo(hx+13, hy-1, hx+10, hy); x.quadraticCurveTo(hx+7, hy-1, hx+10, hy-6); x.fill(); }
    if (loaderShell){ const [sx, sy] = loaderShell, ln = P.g.auto ? 8 : 10 + P.g.cal/25; x.save(); x.translate(sx, sy); x.fillStyle = '#c9a24a'; x.fillRect(-ln/2, -2.5, ln*0.7, 5); x.fillStyle = '#6b6c66'; x.beginPath(); x.moveTo(ln*0.2, -2.5); x.lineTo(ln/2+2, 0); x.lineTo(ln*0.2, 2.5); x.fill(); x.restore(); }
    if (st === 'fire' && t - c.react.t0 < 0.12){ x.fillStyle = 'rgba(255,200,90,.5)'; x.fillRect(-4, 4, CW, 52); }
    x.restore();
    // popisky
    x.textAlign = 'center'; x.font = '600 12px "Barlow Condensed","Arial Narrow",sans-serif';
    x.fillStyle = '#f1ead2'; x.fillText(R.name, cx, 67);
    let txt, col = '#a9d17a';
    if (!c.alive){ txt = 'Mrtvý'; col = '#ff7d6a'; }
    else if (st === 'cheer') txt = 'Hurá!';
    else if (st === 'shock') { txt = 'Kamaráde!'; col = '#ffb08a'; }
    else if (st === 'scared' || st === 'flinch') { txt = 'Zásah!'; col = '#ffb08a'; }
    else if (st === 'sad') { txt = 'Spojenec padl'; col = '#c9c6bb'; }
    else if (c.wounded) { txt = 'Zraněn'; col = '#e3a83d'; }
    else if (r === 'ridic') txt = (P.alive && Math.abs(P.speed) > 0.5) ? 'Řídí' : 'Čeká';
    else if (r === 'nabijec') txt = (P.reload > 0 && P.reloadMax > 0.6) ? 'Nabíjí' : 'Nabito';
    else if (r === 'strelec') txt = 'Míří';
    else txt = 'Pozoruje';
    if (c.wounded && c.alive && txt !== 'Zraněn' && st === 'idle') { txt += ', zraněn'; col = '#e3a83d'; }
    x.font = '500 11px "Barlow Condensed","Arial Narrow",sans-serif'; x.fillStyle = col;
    x.fillText(txt.length > 15 ? txt.slice(0,14)+'…' : txt, cx, 77);
    x.restore();
  });
}
function renderHudCrew(){
  const P = B.player, cells = [];
  if (P.plane){ $('#hCrew').innerHTML = `<div style="grid-column:1/-1;grid-row:1/-1;font-size:30px;background:none;color:${P.alive ? '#f1ead2' : '#ff7d6a'}">✈</div>`; return; }
  for (let row=0; row<4; row++) for (let col=0; col<3; col++){
    const r = Object.keys(P.crew).find(k => P.crew[k].cell[0]===col && P.crew[k].cell[1]===row);
    const mk = !r && P.mods && Object.keys(P.mods).find(k => P.mods[k].cell[0]===col && P.mods[k].cell[1]===row);
    if (r) cells.push(`<div class="${P.crew[r].alive?'':'dead'}" style="background:${ROLES[r].color};${P.crew[r].alive && P.crew[r].wounded ? 'box-shadow:0 0 0 2px #e3a83d inset' : ''}">${ROLES[r].short}</div>`);
    else if (mk){ const md = P.mods[mk].dmg; cells.push(`<div class="${mk === 'motor' && md >= 2 ? 'dead' : ''}" style="background:${MODS[mk].color};border-radius:1px;font-size:8px;${md === 1 ? 'box-shadow:0 0 0 2px #e3a83d inset' : ''}">${MODS[mk].short}</div>`); }
    else cells.push('<div></div>');
  }
  $('#hCrew').innerHTML = cells.join('');
}
function renderTeams(){
  if (B.mp){ mpRenderTeams(); return; }
  const b = B.tanks.filter(t => t.team==='blue'), r = B.tanks.filter(t => t.team==='red');
  const side = (arr, c) => `<div class="side ${c}">${arr.map(t => `<i class="${t.alive?'alive':''}"></i>`).join('')}</div>`;
  $('#teams').innerHTML = side(b,'b') + `<span>${b.filter(t=>t.alive).length} : ${r.filter(t=>t.alive).length}</span>` + side(r,'r');
}
const mm = $('#minimap').getContext('2d');
function buildMinimapBg(){
  const cv = document.createElement('canvas'); cv.width = cv.height = 140; const x = cv.getContext('2d');
  const k = B.mapSize/140;
  for (let py=0;py<140;py++) for (let px=0;px<140;px++){
    const wx = (70-px)*k, wz = (70-py)*k, h = Hgt(wx,wz), fi = fIdx(wx,wz);
    const gc = groundColor(wx, wz, h, 0, fi >= 0 && FOREST[fi], roadDist(wx, wz));
    let c = [gc[0]*230, gc[1]*230, gc[2]*230];
    if (B.sea) c = h < 0 ? [44,86,112] : h < 1.6 ? [190,176,130] : [80,100,60];
    const sh = clamp(0.8 + h/60, 0.55, 1.3);
    x.fillStyle = `rgb(${c[0]*sh|0},${c[1]*sh|0},${c[2]*sh|0})`; x.fillRect(px,py,1,1);
  }
  if (!B.sea){ x.fillStyle = 'rgba(40,38,34,0.85)'; for (const b of B.boxes){ if (b.max.y - b.min.y < 3) continue; const px = 70 - b.max.x/k, py = 70 - b.max.z/k; x.fillRect(px, py, Math.max(1, (b.max.x-b.min.x)/k), Math.max(1, (b.max.z-b.min.z)/k)); } }
  if (!B.sea && B.arena < 400){ x.strokeStyle = 'rgba(255,90,70,0.9)'; x.lineWidth = 2; const a = B.arena/k; x.strokeRect(70 - a, 70 - a, a*2, a*2); }
  B.mmBg = cv;
}
function drawMinimap(){
  const S = 140, k = S/B.mapSize;
  mm.clearRect(0,0,S,S);
  if (B.mmBg) mm.drawImage(B.mmBg, 0, 0);
  mm.fillStyle = 'rgba(214,205,174,.25)';
  for (const b of B.boxes){ if (b.max.x-b.min.x < 5) continue; mm.fillRect(S/2+b.min.x*k, S/2-b.max.z*k, (b.max.x-b.min.x)*k, (b.max.z-b.min.z)*k); }
  for (const T of B.tanks){
    if (T.isPlayer) continue;
    const show = (!B.ffa && T.team === 'blue') || spottedByMe(T) || !T.alive;
    if (!show) continue;
    mm.fillStyle = !T.alive ? 'rgba(40,40,40,.8)' : (T.team === 'blue' ? '#7fb2ef' : '#ff6a5c');
    const x = S/2 - T.pos.x*k, y = S/2 - T.pos.z*k;
    mm.beginPath(); mm.arc(x, y, 3.2, 0, Math.PI*2); mm.fill();
  }
  const P = B.player, px = S/2 - P.pos.x*k, py = S/2 - P.pos.z*k;
  mm.save(); mm.translate(px, py); mm.rotate(-camYaw);
  mm.fillStyle = 'rgba(241,234,210,.18)'; mm.beginPath(); mm.moveTo(0,0); mm.arc(0,0,40,-Math.PI/2-0.45,-Math.PI/2+0.45); mm.fill();
  mm.restore();
  mm.save(); mm.translate(px, py); mm.rotate(-P.yaw);
  mm.fillStyle = '#f1ead2'; mm.beginPath(); mm.moveTo(0,-6); mm.lineTo(4.5,5); mm.lineTo(-4.5,5); mm.closePath(); mm.fill();
  mm.restore();
}
const projV = new V3();
function toScreen(p){ projV.copy(p).project(B.cam); return {x:(projV.x+1)/2*VW, y:(1-projV.y)/2*VH, vis:projV.z < 1 && projV.z > -1}; }
function updateHUD(dt){
  const P = B.player;
  if (B.crewDirty){ renderHudCrew(); B.crewDirty = false; }
  if (B.teamsDirty){ renderTeams(); B.teamsDirty = false; }
  $('#hpFill').style.width = (P.hp/P.maxHp*100) + '%';
  $('#hpFill').style.background = P.hp/P.maxHp > 0.5 ? '#9ccf6a' : P.hp/P.maxHp > 0.25 ? '#e3a83d' : '#e0574a';
  $('#hSpeed').textContent = P.plane ? `${Math.round(P.speed*3.6)} km/h · výška ${Math.max(0, Math.round(P.pos.y - Hgt(P.pos.x, P.pos.z)))} m · plyn ${Math.round(P.throttle*100)} %` : `${Math.round(Math.abs(P.speed)*3.6)} km/h${alive(P,'ridic')?'':', řidič vyřazen'}`;
  const rf = $('#reloadFill'), rt = $('#reloadTxt');
  if (!P.alive){ rf.style.width = '0'; rt.textContent = ''; }
  else if (P.subAim){ const left = Math.max(0, P.subAim - B.time); rf.style.width = ((1 - left/5)*100) + '%'; rt.textContent = `Náhradní střelec ${fmt(left,1)} s`; }
  else if (P.reload > 0){ rf.style.width = ((1 - P.reload/P.reloadMax)*100) + '%'; rt.textContent = P.g.clip && P.reloadMax > 1 ? `Zásobník ${fmt(P.reload,1)} s` : (P.reloadMax > 1 ? `${fmt(P.reload,1)} s` : ''); }
  else { rf.style.width = '100%'; rt.textContent = P.g.clip ? `${P.clip} ran` : 'Nabito'; }
  const gm = $('#gunMark');
  const bmk = $('#bombMark');
  if (P.plane && P.alive && P.bombs > 0){ const s2 = toScreen(bombImpactPoint(P)); bmk.style.display = s2.vis ? '' : 'none'; bmk.style.transform = `translate(${s2.x}px,${s2.y}px)`; }
  else bmk.style.display = 'none';
  const lk = $('#lockMark');
  if (B.lock && B.lock.alive){ const s = toScreen(B.lock.center); lk.style.display = s.vis ? '' : 'none'; lk.style.transform = `translate(${s.x}px,${s.y}px)`; lk.firstChild.textContent = `${B.lock.name} · ${Math.round(B.lock.center.distanceTo(P.pos))} m`; }
  else lk.style.display = 'none';
  const cr = $('#cross');
  if (P.plane && P.alive){ const s = toScreen(B.aimPoint); cr.style.left = s.x + 'px'; cr.style.top = s.y + 'px'; cr.style.display = s.vis ? '' : 'none'; }
  else if (cr.style.left){ cr.style.left = ''; cr.style.top = ''; }
  if (P.plane){
    if (P.alive){ const s = toScreen(P.pos.clone().addScaledVector(planeFwd(P), 260)); gm.style.display = s.vis ? '' : 'none'; gm.style.transform = `translate(${s.x}px,${s.y}px)`; gm.classList.remove('blocked'); }
    else gm.style.display = 'none';
  } else if (P.alive){
    const ip = predictImpact(P), s = toScreen(ip);
    gm.style.display = s.vis ? '' : 'none';
    gm.style.transform = `translate(${s.x}px,${s.y}px)`;
    gm.classList.toggle('blocked', ip.distanceTo(B.aimPoint) > Math.max(4, ip.distanceTo(B.cam.position)*0.05));
  } else gm.style.display = 'none';
  for (const T of B.tanks){
    if (!T.label) continue;
    const show = T.alive && ((!B.ffa && T.team === 'blue') || spottedByMe(T));
    if (!show){ T.label.style.display = 'none'; continue; }
    const s = toScreen(tmpB.copy(T.center).add(tmpC.set(0, T.m.topY + 2.2, 0)));
    if (!s.vis){ T.label.style.display = 'none'; continue; }
    T.label.style.display = '';
    T.label.style.transform = `translate(${s.x}px,${s.y}px) translate(-50%,-100%)`;
    const d = Math.round(T.center.distanceTo(P.center));
    const txt = d > 300 ? `${d} m` : `${T.name} ${d} m`;
    if (T.label.textContent !== txt) T.label.textContent = txt;
  }
  B.mapT -= dt; if (B.mapT <= 0){ B.mapT = 0.1; drawMinimap(); }
  updateEngine(P);
  if (P.plane){
    const ht = $('#hTorp'), txt = !P.alive || !P.bombMax ? '' : P.bombs > 0 ? `Bomby ${P.bombs}/${P.bombMax} (${TOUCH ? 'tlačítko Bomba' : 'B nebo pravé tlačítko'})` : `Nové bomby za ${Math.max(0, Math.ceil(P.rearmAt - B.time))} s`;
    if (ht.textContent !== txt) ht.textContent = txt;
    return;
  }
  const ht = $('#hTorp'), hasT = B.sea && P.m.torpTubes && P.m.torpTubes.length;
  $('#torpBtn').classList.toggle('hidden', !(hasT && TOUCH));
  if (hasT){ const txt = !P.alive ? '' : P.torpReload > 0 ? `Torpéda za ${Math.ceil(P.torpReload)} s` : `Torpéda připravena (${P.m.torpTubes.length}), ${TOUCH ? 'tlačítko' : 'klávesa T'}`; if (ht.textContent !== txt) ht.textContent = txt; $('#torpBtn').disabled = P.torpReload > 0; }
  else if (ht.textContent) ht.textContent = '';
}

/* ---- main battle tick ---- */
function battleTick(dt){
  B.time += dt;
  const P = B.player;
  if (P.alive && P.plane){
    let thr = 0, st = 0;
    if (keys.KeyW || keys.ArrowUp) thr += 1; if (keys.KeyS || keys.ArrowDown) thr -= 1;
    if (keys.KeyA || keys.ArrowLeft) st += 1; if (keys.KeyD || keys.ArrowRight) st -= 1;
    if (touch.joyId !== null){ camYaw -= (Math.abs(touch.jx) > 0.1 ? touch.jx : 0)*1.6*dt; camPitch = clamp(camPitch - (Math.abs(touch.jy) > 0.1 ? touch.jy : 0)*1.2*dt, -1.25, 1.25); }
    P.throttle = clamp(P.throttle + thr*dt*0.7, 0.2, 1); P.rudder = st;
  } else if (P.alive){
    let thr = 0, st = 0;
    if (keys.KeyW || keys.ArrowUp) thr += 1; if (keys.KeyS || keys.ArrowDown) thr -= 1;
    if (keys.KeyA || keys.ArrowLeft) st += 1; if (keys.KeyD || keys.ArrowRight) st -= 1;
    if (touch.joyId !== null){ thr = Math.abs(touch.jy) > 0.18 ? -touch.jy : 0; st = Math.abs(touch.jx) > 0.15 ? -touch.jx : 0; }
    if (P.t.casemate && thr === 0 && st === 0 && alive(P,'ridic')){
      const ang = Math.atan2(B.aimPoint.x - P.pos.x, B.aimPoint.z - P.pos.z), df = wrap(ang - P.yaw);
      if (Math.abs(df) > 0.22) st = clamp(df*2.5, -1, 1);
    }
    P.throttle = clamp(thr, -1, 1); P.steer = clamp(st, -1, 1);
  } else { P.throttle = 0; P.steer = 0; }
  B.spotT -= dt; if (B.spotT <= 0){ B.spotT = 0.5; updateSpotting(); }
  for (const T of B.tanks) if (T.ai && T.alive){ if (T.plane) planeAI(T, dt); else aiTick(T, dt); }
  for (const T of B.tanks){
    if (T.alive){ if (T.remote) mpMove(T, dt); else if (T.plane) flyPlane(T, dt); else if (T.c.ship) driveShip(T, dt); else driveTank(T, dt); }
    else if (T.plane) planeDead(T, dt);
    else if (T.c.ship && T.split) updateSplit(T, dt);
    else if (T.c.ship){ T.sink = (T.sink || 0) + dt; if (T.holeP && T.pos.y > -T.m.H){ T.holeT = (T.holeT || 0) - dt; if (T.holeT <= 0){ T.holeT = 0.1; const hp2 = T.m.body.localToWorld(T.holeP.clone()); if (hp2.y > -0.2){ puff(hp2, {color:0xff8a30, size:1.0, grow:1, life:0.5, op:0.9, add:true, vel:new V3(0,3,0)}); puff(hp2, {color:0x221f1c, size:1.4, grow:3.5, life:4, op:0.6, vel:new V3(1,3.5,0.6), drag:0.7}); } } } T.pos.y = -Math.min(T.sink*0.4, T.m.H + T.m.clr + 2); T.m.root.position.copy(T.pos); T.m.body.rotation.z = Math.min(T.sink*0.03, 0.35); }
    if (T.c.ship){
      shipSync(T);
      if (T.alive && T.m.smoke && T.m.smoke.length && T.pos.distanceToSquared(B.cam.position) < 900*900){
        T.smokeT = (T.smokeT || 0) - dt;
        if (T.smokeT <= 0){
          T.smokeT = 0.16 - Math.min(0.08, Math.abs(T.speed)*0.005);
          for (const sp of T.m.smoke){ const wp = T.m.body.localToWorld(sp.clone()); puff(wp, {color:0x3b3a37, size:0.5+T.m.W*0.05, grow:4, life:4.5, op:0.45, vel:new V3(1.6, 2.4, 0.9), drag:0.75}); }
        }
      }
      if (T.alive && T.fire > B.time){
        damage(T, null, 2.2*dt); checkDead(T, null, false);
        T.fireT = (T.fireT || 0) - dt;
        if (T.fireT <= 0){ T.fireT = 0.12; const fp = T.m.body.localToWorld(T.firePt.clone()); puff(fp, {color:0xff8a30, size:0.8, grow:0.8, life:0.5, op:0.9, add:true, vel:new V3(0,3,0)}); puff(fp, {color:0x24221f, size:1.2, grow:3, life:3.5, op:0.55, vel:new V3(1,3,0.5), drag:0.7}); }
      }
      if (T.alive) for (const r in T.crew){ const cr = T.crew[r]; if (!cr.alive && cr.respawn && B.time > cr.respawn){ cr.alive = true; cr.respawn = 0; cr.wounded = false; if (T.isPlayer) B.crewDirty = true; } }
    }
    T.m.root.updateMatrixWorld(true);
    T.invBody.copy(T.m.body.matrixWorld).invert();
    T.invTur.copy(T.m.turret.matrixWorld).invert();
    T.center.copy(T.pos); T.center.y += T.m.topY*0.7;
    T.reload = Math.max(0, T.reload - dt);
    if (T.torpReload > 0) T.torpReload = Math.max(0, T.torpReload - dt);
    if (T.alive && T.subAim && B.time >= T.subAim) tryFire(T);
    if (T.recoilT > 0){ T.recoilT = Math.max(0, T.recoilT - dt); }
    T.m.recoil.position.z = -T.recoilT*(T.g.auto ? 2 : 2.4);
    if (!T.alive && B.time < T.smokeUntil){
      T.dustT -= dt;
      if (T.dustT <= 0){ T.dustT = 0.22;
        const p = T.center.clone(); p.y += 1;
        puff(p, {color:0x2a2826, size:1, grow:3, life:3.5, op:0.55, vel:new V3((Math.random()-0.5)*1.2, 3, (Math.random()-0.5)*1.2), drag:0.7});
        if (B.time < T.smokeUntil - 30) puff(p, {color:0xff8a30, size:0.6, grow:0.6, life:0.35, op:0.85, add:true, vel:new V3(0,2,0)});
      }
    }
  }
  updateFalling(dt);
  if (B.skyMesh) B.skyMesh.position.copy(B.cam.position);
  updateBurning(dt);
  if (B.sun){ B.sun.target.position.copy(B.player.pos); B.sun.position.copy(B.player.pos).add(B.sunOff); }
  if (B.sea && B.waterTex){ B.waterTex.offset.x += dt*0.004; B.waterTex.offset.y += dt*0.0025; }
  if (B.waveMat && B.waveMat.userData.shader) B.waveMat.userData.shader.uniforms.uT.value = B.time;
  updatePlayerCam(dt);
  if (P.alive){
    if (!P.plane) aimGun(P, B.aimPoint, dt);
    if (firing) tryFire(P);
  }
  updateShells(dt);
  updateParticles(dt);
  updateHUD(dt);
  qualityDetail(dt);
  if (B.mp){ mpTick(dt); }
  else if (!B.over){
    const redsAlive = B.tanks.some(t => t.team === 'red' && t.alive);
    if (!P.alive || !redsAlive){ B.over = true; B.endT = B.time + 2.6; B.win = P.alive && !redsAlive; firing = false; }
  } else if (B.endT > 0 && B.time > B.endT){ B.endT = -1; showEnd(); }
}
function showEnd(){
  if (document.pointerLockElement) document.exitPointerLock();
  const s = B.stats, acc = s.shots ? Math.round(s.hits/s.shots*100) : 0;
  $('#endTitle').textContent = B.win ? 'Vítězství' : (B.sea ? 'Loď potopena' : 'Tank zničen');
  $('#endText').textContent = B.win ? `${B.player.name} ovládl ${B.sea ? 'moře' : 'bojiště'}.` : (B.sea ? 'Tentokrát to nevyšlo. Zkus jinou loď nebo obeplout ostrovy z boku.' : 'Posádka to dnes nedala. Zkus jiné rozmístění nebo silnější čelo.');
  $('#endRows').innerHTML = `<span>${B.sea ? 'Potopené lodě' : 'Zničené tanky'}</span><b>${s.kills}</b><span>Výstřely</span><b>${s.shots}</b><span>Účinné zásahy</span><b>${s.hits} (${acc} %)</b><span>Způsobené poškození</span><b>${Math.round(s.dmg)}</b>`;
  const pr = profRecord(B.win ? 'win' : 'loss'); $('#endRows').innerHTML += profEndRows(pr);
  $('#end').classList.remove('hidden');
  stopEngine(); startMusic();
}

