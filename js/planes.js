'use strict';
/* ================= LETADLA: data ================= */
const FRAMES = {
  biplane:  {name:'Dvouplošník', desc:'Plátno a dřevo, dvě křídla nad sebou. Pomalý, ale neuvěřitelně obratný.', L:7.2, R:0.52, hp:55, mass:1.1, armor:2, maxBomb:100, turn:1.5, drag:0.72, bi:true, fixedGear:true},
  fighter:  {name:'Stíhačka', desc:'Štíhlý trup s jedním motorem. Rychlá a obratná, nejlepší na souboje ve vzduchu.', L:9.2, R:0.58, hp:80, mass:3, armor:6, maxBomb:250, turn:1.15, drag:1},
  heavyf:   {name:'Těžká stíhačka', desc:'Dvoumotorový lovec s výzbrojí v nose. Silná palba, horší zatáčení.', L:11, R:0.62, hp:115, mass:5.5, armor:8, maxBomb:500, turn:0.9, drag:1, twin:true, noseGuns:true},
  attacker: {name:'Bitevník', desc:'Létající tank: pancéřová vana kolem pilota a motoru. Vydrží hodně zásahů.', L:11.5, R:0.72, hp:175, mass:6, armor:14, maxBomb:600, turn:0.8, drag:0.95},
  dive:     {name:'Střemhlavý bombardér', desc:'Dvoumístný bombardér s pevným podvozkem. Střemhlav položí bombu přesně na cíl.', L:11, R:0.66, hp:120, mass:4.5, armor:6, maxBomb:1000, turn:0.88, drag:0.92, fixedGear:true, rearGun:true},
  bomber:   {name:'Střední bombardér', desc:'Velký dvoumotorový bombardér s prosklenou přídí. Pomalý, ale unese spoustu bomb.', L:16, R:0.95, hp:250, mass:11, armor:8, maxBomb:2000, turn:0.5, drag:1, twin:true, glassNose:true, rearGun:true},
  jet:      {name:'Proudová stíhačka', desc:'Trup pro proudový motor se vstupem vzduchu v nose. Nejrychlejší ze všech.', L:11, R:0.58, hp:95, mass:5, armor:6, maxBomb:500, turn:0.95, drag:1, jet:true}
};
const WINGS = {
  straight: {name:'Rovná křídla', desc:'Obyčejné obdélníkové křídlo. Spolehlivé ve všem.', span:1.0, turn:1.0, speed:1.0},
  elliptic: {name:'Eliptická křídla', desc:'Zaoblená křídla jako u Spitfiru. Nejlepší v zatáčkách.', span:1.0, turn:1.12, speed:1.0},
  gull:     {name:'Lomená křídla (racek)', desc:'Lomená do W jako u Štuky. Stabilní ve střemhlavém letu.', span:1.04, turn:0.96, speed:1.0, dive:true},
  tapered:  {name:'Lichoběžníková křídla', desc:'Zúžená ke koncům. O něco rychlejší, o něco hůř zatáčí.', span:0.96, turn:0.93, speed:1.06},
  swept:    {name:'Šípová křídla', desc:'Skloněná dozadu. Jen pro proudový motor, velká rychlost.', span:0.9, turn:0.9, speed:1.15, jetOnly:true},
  delta:    {name:'Delta', desc:'Trojúhelníkové křídlo. Jen pro proudový motor. Nejrychlejší, zatáčí nejhůř.', span:0.82, turn:0.82, speed:1.24, jetOnly:true}
};
const ENGINES = {
  small:  {name:'Malý pístový 600 k', desc:'Lehký motor pro dvouplošníky.', power:600, mass:0.35},
  inline: {name:'Řadový V12 1200 k', desc:'Úzký motor se špičatým nosem a třílistou vrtulí.', power:1200, mass:0.7},
  radial: {name:'Hvězdicový 1800 k', desc:'Kulatý motor s velkou čtyřlistou vrtulí. Silný a odolný proti zásahům.', power:1800, mass:0.9, tough:true},
  twin:   {name:'Dva motory 2×1400 k', desc:'Motory na křídlech. Jen pro dvoumotorové trupy.', power:2800, mass:1.6, twin:true},
  jet:    {name:'Proudový motor', desc:'Žádná vrtule, jen plamen ze zádi. Jen do proudového trupu.', power:4300, mass:1.2, jet:true}
};
const PLANE_GUNS = {
  pmg762: {name:'2× kulomet 7,62 mm', desc:'Dva lehké kulomety. Na letadla stačí, tanky jen poškrábe.', cal:7.62, pen:12, dmg:2.4, reload:0.07, clip:400, clipReload:10, v:850, mass:0.08, nb:2, auto:true, planeOnly:true},
  pmg127: {name:'4× kulomet 12,7 mm', desc:'Čtyři těžké kulomety v křídlech jako u Mustangu. Prorazí lehká vozidla.', cal:12.7, pen:24, dmg:3.4, reload:0.05, clip:500, clipReload:12, v:860, mass:0.25, nb:4, auto:true, planeOnly:true},
  pc20:   {name:'2× kanón 20 mm', desc:'Dva rychlopalné kanóny. Letadla trhají na kusy.', cal:20, pen:36, dmg:6.5, reload:0.1, clip:240, clipReload:14, v:800, mass:0.3, nb:2, auto:true, planeOnly:true},
  pc30:   {name:'4× kanón 30 mm', desc:'Čtyři těžké kanóny proudové stíhačky. Obrovská palba.', cal:30, pen:58, dmg:10, reload:0.09, clip:200, clipReload:16, v:780, mass:0.7, nb:4, auto:true, planeOnly:true, jetOnly:true},
  pc37:   {name:'Kanón 37 mm v nose', desc:'Jeden velký kanón střílející vrtulí. Pomalá palba, silná rána.', cal:37, pen:72, dmg:17, reload:0.3, clip:40, clipReload:14, v:690, mass:0.4, nb:1, auto:true, planeOnly:true},
  pc75:   {name:'Protitankový kanón 75 mm', desc:'Obří kanón pod trupem. Shora prorazí každý tank, ale nabíjí se dlouho.', cal:75, pen:115, dmg:40, reload:2.4, clip:16, clipReload:20, v:620, mass:1.2, nb:1, planeOnly:true, heavyPlane:true},
  prk:    {name:'Rakety 8× 82 mm', desc:'Osm neřízených raket pod křídly. Výbuch zasáhne i okolí.', cal:82, pen:55, dmg:42, reload:0.22, clip:8, clipReload:28, v:300, mass:0.4, nb:2, rocket:true, he:true, planeOnly:true}
};
const BOMB_TYPES = {
  bomb50:   {name:'Bomba 50 kg', cal:60, pen:70, dmg:70, blast:8, kg:50},
  bomb250:  {name:'Bomba 250 kg', cal:120, pen:110, dmg:150, blast:13, kg:250},
  bomb500:  {name:'Bomba 500 kg', cal:170, pen:140, dmg:220, blast:17, kg:500},
  bomb1000: {name:'Bomba 1000 kg', cal:240, pen:180, dmg:320, blast:23, kg:1000}
};
const BOMB_LOADS = {
  none:   {name:'Bez bomb', desc:'Lehčí a rychlejší letadlo, jen kanóny.', n:0},
  b50x2:  {name:'2× 50 kg', desc:'Dvě malé bomby, unese je i dvouplošník.', bomb:'bomb50', n:2},
  b50x4:  {name:'4× 50 kg', desc:'Čtyři malé bomby pod křídly.', bomb:'bomb50', n:4},
  b250x2: {name:'2× 250 kg', desc:'Dvě střední bomby.', bomb:'bomb250', n:2},
  b500:   {name:'1× 500 kg', desc:'Jedna těžká bomba pod trupem.', bomb:'bomb500', n:1},
  b250x4: {name:'4× 250 kg', desc:'Čtyři střední bomby.', bomb:'bomb250', n:4},
  b1000:  {name:'1× 1000 kg', desc:'Obří bomba, smete všechno kolem.', bomb:'bomb1000', n:1},
  b500x4: {name:'4× 500 kg', desc:'Plný náklad bombardéru.', bomb:'bomb500', n:4}
};
for (const k in BOMB_LOADS){ const b = BOMB_LOADS[k]; b.kg = b.n ? b.n*BOMB_TYPES[b.bomb].kg : 0; }
// letecké zbraně a bomby jsou v GUNS, aby fungovaly střely, zásahy i synchronizace
for (const k in PLANE_GUNS){ GUNS[k] = Object.assign({key:k}, PLANE_GUNS[k]); const g = GUNS[k]; g.barrels = [...Array(g.nb)].map((_, i) => [(i - (g.nb-1)/2)*0.3, 0]); }
for (const k in BOMB_TYPES){ GUNS[k] = Object.assign({key:k, bomb:true, he:true, planeOnly:true, v:0, reload:0.35, mass:0, barrels:[[0,0]]}, BOMB_TYPES[k]); }
function isPlane(d){ return !!(d && d.kind === 'plane'); }
function defaultPlane(){
  return {kind:'plane', name:'Moje letadlo', frame:'fighter', wing:'elliptic', engine:'inline', arm:'pc20', bomb:'b50x2', color1:'#5d6442', color2:'#8b8f6a', pattern:'none', roundel:'cz', stickers:[]};
}
const ROUNDELS = {cz:'Československý terč', star:'Hvězda', ring:'Kruhový terč', cross:'Kříž', none:'Bez znaku'};
function sanitizePlane(d){
  const b = defaultPlane();
  if (!d || typeof d !== 'object') return b;
  const o = {kind:'plane', name:typeof d.name === 'string' ? d.name.slice(0, 22) : b.name,
    frame:FRAMES[d.frame] ? d.frame : b.frame, wing:WINGS[d.wing] ? d.wing : b.wing, engine:ENGINES[d.engine] ? d.engine : b.engine,
    arm:PLANE_GUNS[d.arm] ? d.arm : b.arm, bomb:BOMB_LOADS[d.bomb] ? d.bomb : 'none',
    color1:/^#[0-9a-f]{6}$/i.test(d.color1) ? d.color1 : b.color1, color2:/^#[0-9a-f]{6}$/i.test(d.color2) ? d.color2 : b.color2,
    pattern:PATTERNS[d.pattern] ? d.pattern : 'none', roundel:ROUNDELS[d.roundel] ? d.roundel : 'cz',
    stickers:(Array.isArray(d.stickers) ? d.stickers : []).filter(st => st && validDecal(st.key) !== 'none' && st.part === 'body' && [st.p, st.n].every(a => Array.isArray(a) && a.length === 3 && a.every(v => typeof v === 'number' && isFinite(v))))
      .slice(0,24).map(st => ({key:st.key, part:'body', p:st.p.slice(), n:st.n.slice(), size:clamp(+st.size||0.6,0.2,6), rot:clamp(+st.rot||0,-180,180), g:st.g||Math.random(), flip:!!st.flip}))};
  planeAutoFix(o);
  return o;
}
function planeIssues(d){
  const f = FRAMES[d.frame], w = WINGS[d.wing], e = ENGINES[d.engine], g = PLANE_GUNS[d.arm], bl = BOMB_LOADS[d.bomb], out = [];
  const iss = planePartIssue(d.frame, d.wing, d.engine, d.arm, d.bomb);
  for (const k in iss) if (iss[k]) out.push(iss[k]);
  return out;
}
function planePartIssue(fk, wk, ek, gk, bk){
  const f = FRAMES[fk], w = WINGS[wk], e = ENGINES[ek], g = PLANE_GUNS[gk], bl = BOMB_LOADS[bk], r = {};
  if (e.jet && !f.jet) r.engine = 'Proudový motor se vejde jen do proudového trupu.';
  else if (f.jet && !e.jet) r.engine = 'Proudový trup potřebuje proudový motor.';
  else if (e.twin && !f.twin) r.engine = 'Dva motory patří jen na dvoumotorový trup (těžká stíhačka, bombardér).';
  else if (f.twin && !e.twin) r.engine = 'Dvoumotorový trup potřebuje dva motory.';
  else if (f.bi && ek !== 'small' && ek !== 'radial') r.engine = 'Do dvouplošníku se vejde jen malý pístový nebo hvězdicový motor.';
  else if (ek === 'small' && !f.bi) r.engine = 'Malý motor by tenhle trup neutáhl, je jen pro dvouplošník.';
  if (w.jetOnly && !f.jet) r.wing = 'Šípová a delta křídla patří jen na proudové letadlo.';
  else if (f.bi && wk !== 'straight') r.wing = 'Dvouplošník má jen rovná křídla.';
  if (g.jetOnly && !f.jet) r.arm = 'Čtyři kanóny 30 mm se vejdou jen do proudové stíhačky.';
  else if (g.heavyPlane && !['attacker','heavyf','bomber'].includes(fk)) r.arm = 'Kanón 75 mm unese jen bitevník, těžká stíhačka nebo bombardér.';
  else if (f.bi && !['pmg762','pmg127'].includes(gk)) r.arm = 'Do dvouplošníku se vejdou jen kulomety.';
  if (bl.kg > f.maxBomb) r.bomb = `${f.name} unese bomby nejvýš ${f.maxBomb} kg, tohle je ${bl.kg} kg.`;
  return r;
}
function planeAutoFix(d){
  const ch = [];
  const fix = (key, list, label, names) => {
    const cur = planePartIssue(d.frame, d.wing, d.engine, d.arm, d.bomb)[key]; if (!cur) return;
    for (const k of list){ const t = Object.assign({}, d, {[key === 'arm' ? 'arm' : key]:k}); if (!planePartIssue(t.frame, t.wing, t.engine, t.arm, t.bomb)[key]){ d[key] = k; ch.push(`${label} → ${names[k].name}`); return; } }
  };
  fix('engine', ['inline','radial','twin','jet','small'], 'motor', ENGINES);
  fix('wing', ['straight','elliptic','tapered','gull','swept','delta'], 'křídla', WINGS);
  fix('arm', ['pc20','pmg127','pmg762','pc37','prk','pc30','pc75'], 'výzbroj', PLANE_GUNS);
  if (planePartIssue(d.frame, d.wing, d.engine, d.arm, d.bomb).bomb){
    const ok = Object.keys(BOMB_LOADS).filter(k => BOMB_LOADS[k].kg <= FRAMES[d.frame].maxBomb).sort((a, b) => BOMB_LOADS[b].kg - BOMB_LOADS[a].kg);
    d.bomb = ok[0] || 'none'; ch.push(`bomby → ${BOMB_LOADS[d.bomb].name}`);
  }
  return ch;
}
function planeStats(d){
  const f = FRAMES[d.frame], w = WINGS[d.wing], e = ENGINES[d.engine], g = GUNS[d.arm], bl = BOMB_LOADS[d.bomb];
  const mass = f.mass + e.mass + g.mass + bl.kg/1000;
  const pw = e.power/(mass*1000);
  const speed = clamp((30 + pw*90)*w.speed*f.drag, 32, 100);
  const turn = f.turn*w.turn*clamp(1.15 - bl.kg/5000, 0.75, 1.15);
  const dpm = g.clip ? g.dmg*g.clip*60/(g.clip*g.reload + g.clipReload) : g.dmg*60/g.reload;
  const hp = Math.round(f.hp*(e.tough ? 1.15 : 1));
  return {speed, kmh:Math.round(speed*3.6), turn, hp, pen:g.pen, dmg:g.dmg, dpm:Math.round(dpm), bombKg:bl.kg, mass:Math.round(mass*10)/10,
    armorF:f.armor, armorS:f.armor, armorR:f.armor, turretF:f.armor};
}
function planeChassis(d){
  const f = FRAMES[d.frame], w = WINGS[d.wing];
  const span = f.L*(f.bi ? 1.08 : f.twin ? 1.25 : 1.15)*w.span;
  return {name:f.name, W:span, L:f.L, H:f.R*3, clr:1.2, mass:f.mass, armor:[f.armor, f.armor, f.armor], hp:f.hp, plane:true};
}

/* ================= LETADLA: model ================= */
const PLANE_GLASS = new THREE.MeshStandardMaterial({color:0x07090b, roughness:0.12, metalness:0.85, envMapIntensity:1.2});   // tmavé sklo, dovnitř není vidět
const GLASS_MAT = new THREE.MeshStandardMaterial({color:0x9fc4d8, roughness:0.08, metalness:0.6, transparent:true, opacity:0.62});
const PROP_MAT = new THREE.MeshStandardMaterial({color:0x22221f, roughness:0.6, metalness:0.3});
const DISC_MAT = new THREE.MeshBasicMaterial({color:0x222222, transparent:true, opacity:0.18, depthWrite:false, side:THREE.DoubleSide});
const FLAME_MAT = new THREE.MeshBasicMaterial({color:0xffa040, transparent:true, opacity:0.8, blending:THREE.AdditiveBlending, depthWrite:false});
function roundelTex(kind){
  const key = 'rd2' + kind; if (texCache[key]) return texCache[key];
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d');
  const circ = (r, col) => { x.fillStyle = col; x.beginPath(); x.arc(64, 64, r, 0, Math.PI*2); x.fill(); };
  const sector = (a0, a1, col) => { x.fillStyle = col; x.beginPath(); x.moveTo(64, 64); x.arc(64, 64, 58, a0, a1); x.closePath(); x.fill(); };
  if (kind === 'cz'){
    // tři stejné výseče: modrá vlevo (= dopředu), bílá nahoře vpravo, červená dole vpravo
    circ(62, '#ffffff');
    const D = Math.PI/180;
    sector(-120*D, 0, '#ffffff'); sector(0, 120*D, '#d7141a'); sector(120*D, 240*D, '#11457e');
    x.strokeStyle = '#ffffff'; x.lineWidth = 4; x.beginPath(); x.arc(64, 64, 60, 0, Math.PI*2); x.stroke();
  }
  else if (kind === 'star'){ circ(60, '#ffffff'); x.fillStyle = '#c4202a'; starPath(x, 64, 68, 56, 22, 5); x.fill(); }
  else if (kind === 'ring'){ circ(60, '#1d3f8a'); circ(42, '#ffffff'); circ(24, '#c4202a'); }
  else if (kind === 'cross'){ x.fillStyle = '#ffffff'; x.fillRect(14, 44, 100, 40); x.fillRect(44, 14, 40, 100); x.fillStyle = '#111111'; x.fillRect(22, 52, 84, 24); x.fillRect(52, 22, 24, 84); }
  const t = new THREE.CanvasTexture(cv); texCache[key] = t; return t;
}
function wingShape(type, half, chord){
  const s = new THREE.Shape(), c = chord;
  if (type === 'elliptic'){ s.moveTo(0, c*0.45); for (let i=0;i<=16;i++){ const a = i/16*Math.PI/2; s.lineTo(Math.sin(a)*half, Math.cos(a)*c*0.45); } for (let i=16;i>=0;i--){ const a = i/16*Math.PI/2; s.lineTo(Math.sin(a)*half, -Math.cos(a)*c*0.55); } }
  else if (type === 'tapered' || type === 'gull'){ s.moveTo(0, c*0.5); s.lineTo(half, c*0.18); s.lineTo(half, -c*0.22); s.lineTo(0, -c*0.5); }
  else if (type === 'swept'){ s.moveTo(0, c*0.55); s.lineTo(half, -c*0.55); s.lineTo(half, -c*0.95); s.lineTo(0, -c*0.45); }
  else if (type === 'delta'){ s.moveTo(0, c*0.9); s.lineTo(half, -c*0.75); s.lineTo(half*0.92, -c*0.85); s.lineTo(0, -c*0.85); }
  else { s.moveTo(0, c*0.5); s.lineTo(half, c*0.5); s.lineTo(half, -c*0.5); s.lineTo(0, -c*0.5); }
  s.closePath();
  return s;
}
function flatGeo(shape, thick){
  const g = new THREE.ExtrudeGeometry(shape, {depth:thick, bevelEnabled:true, bevelThickness:thick*0.35, bevelSize:thick*0.5, bevelSegments:1, curveSegments:8});
  g.rotateX(Math.PI/2); g.translate(0, thick/2, 0);
  return g;
}
function finGeo(h, len, sweep, thick){
  // svislá plocha: výška h, délka u kořene len, sklon dozadu sweep (0..1)
  const s = new THREE.Shape();
  s.moveTo(-len*0.5, 0); s.lineTo(-len*0.5 + len*sweep, h); s.lineTo(-len*0.5 + len*sweep + len*0.42, h); s.lineTo(len*0.5, 0); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, {depth:thick, bevelEnabled:false}); g.rotateY(Math.PI/2); g.translate(-thick/2, 0, 0);
  return g;
}
// vzhled jednotlivých trupů
const PSTYLE = {
  biplane:  {prof:[[0,0.75],[0.08,0.95],[0.25,1],[0.45,0.9],[0.75,0.5],[1,0.18]], wingY:-0.55, canopy:'open', tail:'single', fin:2.0, finSweep:0.3},
  fighter:  {prof:[[0,0.25],[0.06,0.7],[0.18,0.95],[0.34,1],[0.55,0.82],[0.8,0.42],[0.97,0.18],[1,0.1]], wingY:-0.5, canopy:'bubble', tail:'single', fin:1.8, finSweep:0.35, scoop:true},
  heavyf:   {prof:[[0,0.3],[0.08,0.8],[0.22,1],[0.42,0.95],[0.55,0.6],[0.6,0.2]], wingY:-0.1, canopy:'bubble', tail:'booms', fin:1.6, finSweep:0.2},
  attacker: {prof:[[0,0.6],[0.06,0.95],[0.2,1.08],[0.4,1.05],[0.6,0.8],[0.82,0.42],[1,0.14]], wingY:-0.55, canopy:'long', tail:'single', fin:1.7, finSweep:0.25, armor:true, hump:true},
  dive:     {prof:[[0,0.45],[0.06,0.85],[0.2,1],[0.45,0.95],[0.7,0.6],[0.95,0.28],[1,0.2]], wingY:-0.6, canopy:'greenhouse', tail:'single', fin:2.3, finSweep:0.15, rearMg:true, siren:true},
  bomber:   {prof:[[0,0.1],[0.04,0.55],[0.12,0.9],[0.3,1],[0.6,0.92],[0.85,0.55],[1,0.3]], wingY:0, canopy:'stepped', tail:'twin', fin:1.5, finSweep:0.2, turret:true, tailGun:true},
  jet:      {prof:[[0,0.6],[0.04,0.85],[0.15,1],[0.55,0.98],[0.82,0.75],[1,0.6]], wingY:-0.15, canopy:'bubbleFwd', tail:'cruci', fin:2.6, finSweep:0.65}
};
function buildPlane(d){
  const f = FRAMES[d.frame], w = WINGS[d.wing], e = ENGINES[d.engine], g = PLANE_GUNS[d.arm], bl = BOMB_LOADS[d.bomb], ch = planeChassis(d), S = PSTYLE[d.frame];
  const L = f.L, R = f.R, span = ch.W, half = span/2;
  const camo = new THREE.MeshStandardMaterial({map:camoTex(d), roughness:0.6, metalness:0.2}); camo.userData.stk = true;
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const add = (p, geo, mat, x=0, y=0, z=0, rx=0, ry=0, rz=0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x,y,z); m.rotation.set(rx,ry,rz); p.add(m); return m; };
  const cylZ2 = (r1, r2, len, seg) => new THREE.CylinderGeometry(r1, r2, len, seg || 10).rotateX(Math.PI/2);
  // ---- trup: profil podél délky, t = 0 nos, t = 1 záď ----
  let prof = S.prof.map(p => p.slice());
  const single = !e.jet && !e.twin;
  if (single && d.engine === 'radial'){ prof[0] = [0, 0.98]; if (prof[1][0] < 0.1) prof[1] = [prof[1][0], 1.06]; }
  const rAt = t => { if (t <= prof[0][0]) return prof[0][1]; for (let i=1;i<prof.length;i++){ if (t <= prof[i][0]){ const a = prof[i-1], b = prof[i], k = (t - a[0])/Math.max(1e-6, b[0] - a[0]); return a[1] + (b[1] - a[1])*k; } } return 0; };
  const fusEnd = prof[prof.length-1][0];                     // u gondoly těžké stíhačky trup končí dřív
  const fR = z => rAt(0.5 - z/L)*R;                          // poloměr trupu v místě z
  const pts = prof.map(([t, r]) => new THREE.Vector2(Math.max(0.01, r*R), L*(0.5 - t))).reverse();
  const fus = new THREE.LatheGeometry(pts, 22); fus.rotateX(Math.PI/2);
  add(body, fus, camo);
  if (S.armor){ const ap = prof.filter(p => p[0] >= 0.04 && p[0] <= 0.42).map(([t, r]) => new THREE.Vector2(r*R*1.05, L*(0.5 - t))).reverse(); const ag = new THREE.LatheGeometry(ap, 22); ag.rotateX(Math.PI/2); add(body, ag, MAT.metal); }
  if (S.hump){ const zc = -L*0.04; add(body, new THREE.SphereGeometry(1, 14, 8, 0, Math.PI*2, 0, Math.PI/2).scale(R*0.62, R*0.5, L*0.22), camo, 0, fR(zc)*0.72, zc); }
  if (S.scoop){ const zc = -L*0.05; add(body, new THREE.BoxGeometry(R*0.75, R*0.5, L*0.22), camo, 0, -fR(zc)*0.82 - R*0.2, zc); }
  // ---- kabina: vždy usazená na hřbetu trupu ----
  const dome = (sx, sy, sz, z, sink) => add(body, new THREE.SphereGeometry(1, 16, 10, 0, Math.PI*2, 0, Math.PI/2).scale(sx, sy, sz), PLANE_GLASS, 0, fR(z)*(sink == null ? 0.8 : sink), z);
  if (S.canopy === 'open'){ const z = L*0.02, y = fR(z)*0.95; add(body, new THREE.TorusGeometry(R*0.4, 0.05, 6, 16), MAT.dark, 0, y, z, Math.PI/2); add(body, new THREE.BoxGeometry(R*0.7, R*0.32, 0.04), PLANE_GLASS, 0, y + R*0.14, z + R*0.55, -0.4); }
  else if (S.canopy === 'bubble') dome(R*0.52, R*0.66, L*0.1, d.frame === 'heavyf' ? L*0.25 : L*0.02);
  else if (S.canopy === 'bubbleFwd') dome(R*0.52, R*0.7, L*0.11, L*0.22);
  else if (S.canopy === 'long') dome(R*0.56, R*0.75, L*0.16, L*0.1, 0.85);
  else if (S.canopy === 'greenhouse'){
    const z = L*0.02, yb = fR(z)*0.82, gh0 = R*0.5;
    add(body, new THREE.BoxGeometry(R*0.92, gh0, L*0.34), PLANE_GLASS, 0, yb + gh0/2, z);
    add(body, new THREE.BoxGeometry(R*0.94, 0.05, L*0.34), MAT.dark, 0, yb + gh0, z);
    for (let i=0;i<5;i++) add(body, new THREE.BoxGeometry(R*0.96, gh0, 0.05), MAT.dark, 0, yb + gh0/2, z + L*(0.15 - i*0.075));
  }
  else if (S.canopy === 'stepped'){ dome(R*0.66, R*0.55, L*0.1, L*0.28); const ng = new THREE.SphereGeometry(1, 14, 10, 0, Math.PI*2, 0, Math.PI/2); ng.rotateX(Math.PI/2); ng.scale(R*0.42, R*0.42, R*1.1); add(body, ng, PLANE_GLASS, 0, 0, L*0.5 - 0.05); }
  if (S.turret){ const z = L*0.05, y = fR(z)*0.85; add(body, new THREE.SphereGeometry(R*0.42, 14, 10, 0, Math.PI*2, 0, Math.PI/2), PLANE_GLASS, 0, y, z); for (const s of [-1,1]) add(body, cylZ2(0.04, 0.04, 1.2, 6), MAT.dark, s*R*0.12, y + R*0.25, z + 0.7); }
  if (S.tailGun){ const z = -L*0.5*fusEnd*2 + L*0.5 + 0.02; const tg = add(body, new THREE.SphereGeometry(1, 12, 8, 0, Math.PI*2, 0, Math.PI/2).scale(fR(z + 0.3)*0.95, R*0.5, fR(z + 0.3)*0.95), PLANE_GLASS, 0, 0, z); tg.rotation.x = -Math.PI/2; add(body, cylZ2(0.035, 0.035, 0.9, 6), MAT.dark, 0, 0, z - 0.6); }
  if (S.rearMg){ const z = -L*0.15; add(body, new THREE.CylinderGeometry(0.035, 0.035, 1.1, 6).rotateX(Math.PI/2 - 0.3), MAT.dark, 0, fR(L*0.02)*0.82 + R*0.45, z - 0.3); }
  // ---- křídla ----
  const chord = L*(d.frame === 'bomber' ? 0.17 : d.frame === 'heavyf' ? 0.16 : w.span < 0.9 ? 0.3 : 0.2), thick = 0.07 + R*0.07, top = thick*0.85;
  const wy = S.wingY*R, wz = L*(d.frame === 'jet' ? -0.04 : d.frame === 'heavyf' ? 0.12 : 0.08);
  const root0 = Math.max(0.05, Math.sqrt(Math.max(0, fR(wz)**2 - wy*wy))*0.7);   // kořen křídla schovaný v trupu
  const hw = half - root0, dih = 0.06, gIn = half*0.32, gOut = half - root0 - gIn, gAng = d.frame === 'dive' ? 0.3 : -0.3;
  // poloha horní plochy a náběžné hrany křídla ve vzdálenosti x od osy
  const wingPt = (xa, upper) => {
    const xr = Math.max(0, xa - root0), c = chord;
    if (d.wing === 'gull' && !upper){
      if (xr <= gIn) return {y:wy - Math.sin(gAng)*xr, le:c*(0.5 - 0.08*xr/gIn), te:-c*(0.5 - 0.04*xr/gIn)};
      const xo = xr - gIn; return {y:wy - Math.sin(gAng)*gIn + Math.sin(0.14)*xo, le:c*(0.42 - 0.26*xo/gOut), te:-c*(0.46 - 0.24*xo/gOut)};
    }
    const k = Math.min(1, xr/hw), y = (upper ? R*1.3 : wy) + Math.sin(upper ? 0.02 : dih)*xr;
    const le = d.wing === 'elliptic' ? c*0.45*Math.cos(Math.asin(Math.min(0.999, k))) : d.wing === 'tapered' || d.wing === 'gull' ? c*(0.5 - 0.32*k) : d.wing === 'swept' ? c*(0.55 - 1.1*k) : d.wing === 'delta' ? c*(0.9 - 1.65*k) : c*0.5;
    const te = d.wing === 'elliptic' ? -c*0.55*Math.cos(Math.asin(Math.min(0.999, k))) : d.wing === 'tapered' || d.wing === 'gull' ? -c*(0.5 - 0.28*k) : d.wing === 'swept' ? -c*(0.45 + 0.5*k) : d.wing === 'delta' ? -c*0.85 : -c*0.5;
    return {y, le, te};
  };
  const wings = new THREE.Group(); body.add(wings);
  const rm = d.roundel !== 'none' ? new THREE.MeshBasicMaterial({map:roundelTex(d.roundel), transparent:true, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-3}) : null;
  const decalOn = (mesh, lx, lz, size) => { if (!rm) return; const q = add(mesh, new THREE.PlaneGeometry(size, size), rm, lx, top + 0.01, lz, -Math.PI/2, 0, Math.PI/2); q.renderOrder = 2; };
  const rSize = Math.min(chord*0.7, 1.7);
  const mkHalf = (s, upper) => {
    const y = upper ? R*1.3 : wy, zz = upper ? wz + chord*0.12 : wz;
    if (d.wing === 'gull' && !upper){
      const gi = flatGeo(new THREE.Shape([new THREE.Vector2(0, chord*0.5), new THREE.Vector2(gIn, chord*0.42), new THREE.Vector2(gIn, -chord*0.46), new THREE.Vector2(0, -chord*0.5)]), thick);
      const go = flatGeo(new THREE.Shape([new THREE.Vector2(-0.05, chord*0.42), new THREE.Vector2(gOut, chord*0.16), new THREE.Vector2(gOut, -chord*0.22), new THREE.Vector2(-0.05, -chord*0.46)]), thick);
      const a = add(wings, gi, camo, s*root0, y, zz, 0, 0, -s*gAng); if (s < 0) a.scale.x = -1;
      const b2 = add(wings, go, camo, s*(root0 + Math.cos(gAng)*gIn), y - Math.sin(gAng)*gIn, zz, 0, 0, s*0.14); if (s < 0) b2.scale.x = -1;
      decalOn(b2, gOut*0.55, -chord*0.05, Math.min(rSize, chord*0.55));
      return;
    }
    const m = add(wings, flatGeo(wingShape(d.wing, hw, chord), thick), camo, s*root0, y, zz, 0, 0, s*(upper ? 0.02 : dih)); if (s < 0) m.scale.x = -1;
    const lx = hw*0.62, lp = wingPt(root0 + lx, upper), cz = (lp.le + lp.te)/2;
    if (!f.bi || upper) decalOn(m, lx, cz, Math.min(rSize, (lp.le - lp.te)*0.8));
  };
  for (const s of [-1,1]){ mkHalf(s, false); if (f.bi) mkHalf(s, true); }
  if (f.bi){
    const zz = wz + chord*0.12, ylo = wingPt(half*0.62).y + top, yhi = R*1.3 + Math.sin(0.02)*(half*0.62 - root0) - top*0.3;
    for (const s of [-1,1]) for (const dz of [chord*0.3, -chord*0.25]) add(body, new THREE.CylinderGeometry(0.035, 0.035, yhi - ylo, 6), MAT.wood, s*half*0.62, (ylo + yhi)/2, wz + dz + chord*0.06);
    // středová vzpěra k hornímu křídlu a střední díl horního křídla
    for (const s of [-1,1]) for (const dz of [chord*0.25, -chord*0.2]){ const yb = fR(zz + dz)*0.7, yt = R*1.3 - top*0.3; add(body, new THREE.CylinderGeometry(0.03, 0.03, yt - yb, 6), MAT.metal, s*R*0.35, (yb + yt)/2, zz + dz); }
    add(wings, new THREE.BoxGeometry(root0*2 + 0.1, thick, chord*0.96), camo, 0, R*1.3, zz);
    for (const s of [-1,1]){ const dx = half*0.62 - R*0.35, dy = yhi - ylo; add(body, new THREE.CylinderGeometry(0.015, 0.015, Math.hypot(dx, dy), 4), MAT.dark, s*(R*0.35 + dx/2), (ylo + yhi)/2, wz, 0, 0, s*Math.atan2(dx, dy)); }
  }
  // ---- ocasní plochy: kořeny vždy v trupu ----
  const tz = fusEnd < 0.9 ? -L*0.44 : L*0.5 - L*fusEnd + L*0.06, tailHalf = span*(d.frame === 'bomber' ? 0.2 : 0.17), fh = R*S.fin, fl = L*0.14;
  const tailShape = d.wing === 'delta' || d.wing === 'swept' || d.frame === 'jet' ? 'swept' : d.wing === 'elliptic' ? 'elliptic' : 'tapered';
  const hStab = (y, z, hh, x0) => { const geo = flatGeo(wingShape(tailShape, hh, L*0.1), 0.05); for (const s of [-1,1]){ const m = add(body, geo, camo, s*x0, y, z); if (s < 0) m.scale.x = -1; } };
  const tR = fR(tz);
  if (S.tail === 'single'){ hStab(0, tz, tailHalf + tR, 0); add(body, finGeo(fh + tR*0.6, fl, S.finSweep, 0.07), camo, 0, tR*0.4, tz); }
  else if (S.tail === 'twin'){ hStab(0, tz, tailHalf + tR, 0); const fx = tailHalf + tR - 0.1; for (const s of [-1,1]) add(body, finGeo(fh, fl*0.9, S.finSweep, 0.07), camo, s*fx, -fh*0.35, tz + fl*0.05); }
  else if (S.tail === 'cruci'){
    const fin = finGeo(fh + tR*0.6, fl*1.1, S.finSweep, 0.07); add(body, fin, camo, 0, tR*0.4, tz + fl*0.08);
    const k = 0.55, hy = tR*0.4 + (fh + tR*0.6)*k, fz = tz + fl*0.08 + fl*1.1*(0.5 - S.finSweep*k) - fl*0.5;
    hStab(hy, fz, tailHalf*0.8, 0.02);
  }
  let bootY = wy;
  if (S.tail === 'booms'){
    const bx = span*0.2; bootY = wingPt(bx).y;
    const bz0 = wz + L*0.08, blen = bz0 - tz;
    for (const s of [-1,1]){
      add(body, cylZ2(R*0.3, R*0.22, blen, 12), camo, s*bx, bootY, tz + blen/2);
      add(body, finGeo(fh, fl, S.finSweep, 0.07), camo, s*bx, bootY + R*0.1, tz);
      add(body, finGeo(fh*0.5, fl*0.8, S.finSweep, 0.07).rotateZ(Math.PI), camo, s*bx, bootY - R*0.1, tz);
    }
    add(body, new THREE.BoxGeometry(bx*2, 0.08, L*0.1), camo, 0, bootY + 0.04, tz - L*0.01);
  }
  // znaky na trupu (u dvou trupů na trámech)
  if (rm){
    if (S.tail !== 'booms'){ const z = -L*0.22, rr = fR(z); for (const s of [-1,1]){ const q = add(body, new THREE.PlaneGeometry(rr*1.05, rr*1.05), rm, s*(rr + 0.015), 0, z, 0, s*Math.PI/2, 0); q.renderOrder = 2; if (s < 0) q.scale.x = -1; } }
    else { const bx = span*0.2, z = tz + L*0.12; for (const s of [-1,1]) for (const o of [-1,1]){ const q = add(body, new THREE.PlaneGeometry(R*0.42, R*0.42), rm, s*bx + o*(R*0.25 + 0.015), bootY, z, 0, o*Math.PI/2, 0); q.renderOrder = 2; if (o < 0) q.scale.x = -1; } }
  }
  // ---- motory a vrtule ----
  const props = [], exhaust = [];
  const mkProp = (x, y, z, rad, blades, spinner) => {
    const p = new THREE.Group(); p.position.set(x, y, z); body.add(p);
    add(p, new THREE.ConeGeometry(spinner, spinner*2, 12).rotateX(Math.PI/2), MAT.dark, 0, 0, spinner*0.8);
    add(p, cylZ2(spinner, spinner, 0.12, 12), MAT.dark, 0, 0, -0.04);
    for (let i=0;i<blades;i++){ const bg = new THREE.BoxGeometry(0.16, rad, 0.05); bg.translate(0, rad/2, 0); const b = add(p, bg, PROP_MAT, 0, 0, 0.05, 0, 0, i/blades*Math.PI*2); b.rotation.y = 0.25; }
    const disc = add(p, new THREE.CircleGeometry(rad, 24), DISC_MAT, 0, 0, 0.06); disc.visible = false;
    props.push({g:p, disc});
  };
  let nacY = wy;
  if (e.jet){
    const nr = fR(L*0.5);
    add(body, new THREE.TorusGeometry(nr*0.88, nr*0.12, 8, 18), MAT.dark, 0, 0, L*0.5);
    add(body, new THREE.CircleGeometry(nr*0.85, 16), MAT.dark, 0, 0, L*0.5 - 0.15);
    const er = fR(-L*0.5 + 0.01);
    add(body, cylZ2(er*0.95, er*0.85, 0.5, 14), MAT.metal, 0, 0, -L*0.5 - 0.2);
    const fl2 = add(body, new THREE.ConeGeometry(er*0.7, 2.4, 10).rotateX(-Math.PI/2), FLAME_MAT, 0, 0, -L*0.5 - 1.6); exhaust.push(new V3(0, 0, -L*0.5 - 0.6)); props.push({flame:fl2});
  } else if (e.twin){
    const nx = span*0.2; nacY = wingPt(nx).y - (d.frame === 'bomber' ? 0.08 : 0);
    for (const s of [-1,1]){
      add(body, cylZ2(R*0.44, R*0.3, L*0.34, 14), camo, s*nx, nacY, wz + L*0.06);
      add(body, cylZ2(R*0.46, R*0.46, 0.35, 16), MAT.dark, s*nx, nacY, wz + L*0.06 + L*0.17 - 0.1);
      mkProp(s*nx, nacY, wz + L*0.23 + 0.12, R*1.7, 3, R*0.25); exhaust.push(new V3(s*nx, nacY + 0.2, wz));
    }
    if (d.frame === 'heavyf') add(body, new THREE.ConeGeometry(fR(L*0.5)*0.9, R*1.2, 14).rotateX(Math.PI/2), MAT.dark, 0, 0, L*0.5 + R*0.55);
  } else {
    const rad = d.engine === 'radial', sm = d.engine === 'small', nr = fR(L*0.5);
    if (rad){
      add(body, cylZ2(nr*1.04, nr*1.0, R*0.9, 22), MAT.dark, 0, 0, L*0.5 - R*0.4);
      add(body, new THREE.CircleGeometry(nr*0.98, 22), MAT.metal, 0, 0, L*0.5 + 0.06);
      for (let i=0;i<9;i++){ const a = i/9*Math.PI*2; add(body, cylZ2(R*0.13, R*0.13, R*0.3, 8), MAT.metal, Math.cos(a)*nr*0.66, Math.sin(a)*nr*0.66, L*0.5 + 0.1); }
    } else if (!sm){ for (const s of [-1,1]) for (let i=0;i<6;i++){ const z = L*(0.42 - i*0.035), y = R*0.25, xs = Math.sqrt(Math.max(0, fR(z)**2 - y*y)); add(body, new THREE.CylinderGeometry(0.06, 0.06, 0.22, 6).rotateZ(Math.PI/2), MAT.dark, s*(xs + 0.04), y, z); } }
    const sp = Math.max(nr*1.0, R*0.28);
    mkProp(0, 0, L*0.5 + (rad ? 0.12 : 0.02), rad ? R*2.6 : sm ? R*2.4 : R*2.3, rad ? 4 : sm ? 2 : 3, rad ? R*0.35 : sp);
    for (const s of [-1,1]) exhaust.push(new V3(s*R*0.9, R*0.2, L*0.32));
  }
  // ---- podvozek: všechna kola na jedné zemi ----
  const gear = new THREE.Group(); body.add(gear);
  const rw = 0.34 + R*0.15, gx = e.twin ? span*0.2 : Math.max(root0 + 0.5, Math.min(span*0.15, root0 + hw*0.35)), gz = wz + chord*0.1;
  const gTop = e.twin ? nacY - R*0.3 : wingPt(gx).y - thick*0.4, gh = 1.0 + R*0.6, ground = gTop - gh - rw;
  for (const s of [-1,1]){
    add(gear, new THREE.CylinderGeometry(0.06, 0.06, gh, 6), MAT.metal, s*gx, gTop - gh/2, gz);
    add(gear, cylX(rw, rw, 0.2, 14), MAT.rubber, s*gx, ground + rw, gz);
    add(gear, cylX(rw*0.5, rw*0.5, 0.22, 10), MAT.metal, s*gx, ground + rw, gz);
    if (f.fixedGear){ add(gear, new THREE.SphereGeometry(1, 12, 8, 0, Math.PI*2, 0, Math.PI*0.62).scale(0.17, rw*1.05, rw*1.45), camo, s*gx, ground + rw*1.15, gz); }
    if (S.siren) add(gear, cylZ2(0.1, 0.1, 0.25, 8), MAT.metal, s*gx, gTop - gh*0.3, gz + 0.25);
  }
  let restPitch = 0;
  const zM = gz;
  if (e.jet || e.twin){
    const zN = L*(d.frame === 'heavyf' ? 0.36 : 0.32), nb0 = -fR(zN)*0.9, nrw = 0.24;
    add(gear, new THREE.CylinderGeometry(0.05, 0.05, nb0 - (ground + nrw), 6), MAT.metal, 0, (nb0 + ground + nrw)/2, zN);
    add(gear, cylX(nrw, nrw, 0.14, 10), MAT.rubber, 0, ground + nrw, zN);
  } else {
    // ostruhové kolo pod ocasem, letadlo stojí s nosem nahoru
    const zT = tz - fl*0.2, tb = -fR(zT)*0.9, trw = 0.15;
    // délka vzpěry tak, aby letadlo stálo max. ~11° nahoru
    const yWant = ground + Math.tan(0.19)*(zM - zT), sl = Math.max(0.22, tb - (yWant + trw));
    add(gear, new THREE.CylinderGeometry(0.035, 0.035, sl + 0.05, 6), MAT.metal, 0, tb - sl/2 + 0.02, zT);
    add(gear, cylX(trw, trw, 0.09, 10), MAT.rubber, 0, tb - sl, zT);
    const yT = tb - sl - trw;
    restPitch = Math.atan2(yT - ground, zM - zT);
  }
  const gearH = -ground;
  // ---- zbraně: hlavně vycházejí z náběžné hrany nebo z nosu ----
  const muzzles = [], gunPivot = new THREE.Group(); gunPivot.position.set(0, 0, L*0.5); body.add(gunPivot);
  const recoil = new THREE.Group(); body.add(recoil);
  const nb = g.nb, len = g.cal >= 30 ? 1.4 : 0.8, gr = g.cal/900 + 0.03;
  const pylon = (x, yTop, yBot, z, l) => { if (yTop - yBot > 0.02) add(body, new THREE.BoxGeometry(0.08, yTop - yBot + 0.06, l), MAT.dark, x, (yTop + yBot)/2, z); };
  for (let i=0;i<nb;i++){
    let x, y, z, mz;
    if (g.rocket){
      x = (i % 2 ? 1 : -1)*Math.min(half*0.55, root0 + hw*0.5); const wp = wingPt(Math.abs(x)); const rz = wz + (wp.le + wp.te)/2;
      const ry = wp.y - thick*0.5 - 0.25;
      pylon(x, wp.y - thick*0.3, ry + 0.07, rz, chord*0.4);
      add(recoil, new THREE.BoxGeometry(0.1, 0.06, 1.4), MAT.dark, x, ry + 0.06, rz);
      for (let k=0;k<4;k++){ const rx = x + (k - 1.5)*0.3; add(recoil, cylZ2(0.07, 0.07, 1.2, 8), MAT.metal, rx, ry - 0.04, rz); add(recoil, new THREE.ConeGeometry(0.07, 0.25, 8).rotateX(Math.PI/2), MAT.dark, rx, ry - 0.04, rz + 0.72); if (k > 0 && k < 3) pylon(rx, ry + 0.06, ry, rz, 0.4); }
      y = ry - 0.04; z = rz + 0.9; mz = new THREE.Object3D(); mz.position.set(x, y, z); body.add(mz); muzzles.push(mz); continue;
    }
    if (nb === 1 || f.noseGuns || f.bi || e.jet){
      x = (i - (nb-1)/2)*0.22;
      if (d.arm === 'pc75'){ y = -fR(L*0.2)*0.9 - 0.18; z = L*0.2; add(body, new THREE.BoxGeometry(0.5, 0.3, L*0.3), MAT.dark, 0, y + 0.08, z - L*0.05); }
      else if (e.jet){ z = L*0.42; y = -fR(z)*0.7; }
      else if (f.bi){ z = L*0.25; y = fR(z)*0.85; }
      else if (nb === 1 && single){ z = L*0.5; y = 0; }
      else { z = L*0.44; y = fR(z)*0.35; }
      const bz = (nb === 1 && single && d.arm !== 'pc75') ? z + 0.3 : z;
      add(recoil, cylZ2(gr, gr, len, 8), MAT.dark, x, y, bz + len/2 - 0.3);
      mz = new THREE.Object3D(); mz.position.set(x, y, bz + len - 0.3); body.add(mz); muzzles.push(mz); continue;
    }
    x = (i % 2 ? 1 : -1)*Math.min(root0 + hw*0.55, half*0.32 + Math.floor(i/2)*0.35 + root0*0.3);
    const wp = wingPt(Math.abs(x)); y = wp.y; z = wz + wp.le;
    add(recoil, cylZ2(gr, gr, len, 8), MAT.dark, x, y, z + len/2 - 0.3);
    mz = new THREE.Object3D(); mz.position.set(x, y, z + len - 0.3); body.add(mz); muzzles.push(mz);
  }
  // ---- pumy na závěsech ----
  const bombMeshes = [];
  if (bl.n){
    const bt = BOMB_TYPES[bl.bomb], br = 0.1 + Math.cbrt(bt.kg)*0.035, blen = br*5;
    const bg = cylZ2(br, br*0.5, blen, 10), inBay = d.frame === 'bomber';
    for (let i=0;i<bl.n;i++){
      let x, y, z, hang;
      if (inBay){ x = (i % 2 ? 1 : -1)*br*1.25; z = wz + (i < 2 ? 0.7 : -0.8); y = -fR(z)*0.45; hang = null; }
      else if (bl.n === 1 || (bl.n === 4 && i < 2 && !e.twin)){ x = bl.n === 1 ? 0 : (i % 2 ? 1 : -1)*(br + 0.05); z = wz; const yb = -Math.sqrt(Math.max(0, fR(z)**2 - x*x)); y = yb - 0.12 - br; hang = yb + 0.05; }
      else { const k = bl.n === 2 ? 0 : (i < 2 ? 0 : 1); x = (i % 2 ? 1 : -1)*Math.min(half*0.5, root0 + hw*(e.twin ? 0.62 + k*0.15 : 0.3 + k*0.25)); const wp = wingPt(Math.abs(x)); z = wz + (wp.le + wp.te)/2; y = wp.y - thick*0.5 - 0.12 - br; hang = wp.y - thick*0.3; }
      const m = add(body, bg, MAT.can, x, y, z);
      add(m, new THREE.BoxGeometry(br*2.2, 0.03, br*1.2), MAT.can, 0, 0, -blen*0.45);
      add(m, new THREE.BoxGeometry(0.03, br*2.2, br*1.2), MAT.can, 0, 0, -blen*0.45);
      if (hang != null) pylon(x, hang, y + br*0.8, z, Math.min(blen*0.5, 0.6));
      bombMeshes.push(m);
    }
  }
  const sight = new THREE.Object3D(); sight.position.set(0, R*0.9, L*0.05); body.add(sight);
  const turret = new THREE.Group(); body.add(turret);
  const tipP = wingPt(half*0.98), tips = [new V3(half, tipP.y, wz + tipP.te), new V3(-half, tipP.y, wz + tipP.te)];
  // samolepky (vlajky a symboly) stejně jako u tanků: promítnou se na trup, křídla i ocas
  if (d.stickers && d.stickers.length && THREE.DecalGeometry){
    root.updateMatrixWorld(true);
    const targets = []; body.traverse(o => { if (o.isMesh && o.material === camo) targets.push(o); });
    const dmy = new THREE.Object3D(), inv = new THREE.Matrix4().copy(body.matrixWorld).invert();
    for (const st of d.stickers){
      const pw = new V3(...st.p).applyMatrix4(body.matrixWorld), nw = new V3(...st.n).transformDirection(body.matrixWorld);
      dmy.position.copy(pw); dmy.up.set(0, Math.abs(nw.y) > 0.95 ? 0 : 1, Math.abs(nw.y) > 0.95 ? 1 : 0);
      dmy.lookAt(pw.x+nw.x, pw.y+nw.y, pw.z+nw.z); dmy.rotateZ((st.flip ? 1 : -1)*st.rot*Math.PI/180);
      const sz = new V3(st.size, st.size, Math.max(0.5, st.size*0.8));
      for (const tm of targets){
        if (tm.geometry.boundingSphere == null) tm.geometry.computeBoundingSphere();
        const c = tm.geometry.boundingSphere.center.clone().applyMatrix4(tm.matrixWorld);
        if (c.distanceTo(pw) > tm.geometry.boundingSphere.radius*Math.max(Math.abs(tm.scale.x), 1) + st.size) continue;
        let g2; try{ g2 = new THREE.DecalGeometry(tm, pw, dmy.rotation, sz); }catch(e){ continue; }
        if (!g2.attributes.position || !g2.attributes.position.count) continue;
        g2.applyMatrix4(inv);
        const m = new THREE.Mesh(g2, decalMat(st.key)); m.renderOrder = 3; body.add(m);
      }
    }
  }
  return {root, body, turret, gunPivot, recoil, muzzles, sight, W:span, L, H:R*3, clr:gearH, topY:0, tw:0, th:0, tl:0, trackTex:null, trk:null, wheels:[],
    markX:0, markW:0, hullBox:{min:new V3(-R*1.05, -R*1.05, -L/2), max:new V3(R*1.05, R*1.2, L/2)},
    tBox:{min:new V3(-half, wy - 0.6, wz - chord*0.7), max:new V3(half, (f.bi ? R*1.3 : wy) + 0.6, wz + chord*0.7)},
    isPlane:true, props, gear, bombMeshes, exhaust, tips, gearH, restPitch, gearZ:zM, camo, nT:1};
}

/* ================= LETADLA: dílna ================= */
function renderPlaneTab(){
  document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === curTab));
  const d = design, st = o => planeStats(planeTry(o));
  const iss = o => { const t = planeTry(o), r = planePartIssue(t.frame, t.wing, t.engine, t.arm, t.bomb); return r[Object.keys(o)[0]] || null; };
  let h = '';
  if (curTab === 'chassis'){
    h += `<div class="sec">Trup (${Object.keys(FRAMES).length} druhů, seznam se posouvá)</div>`;
    for (const k in FRAMES){ const f = FRAMES[k], s = st({frame:k}); h += optRow('frame', k, f.name, `${f.desc} Unese bomby do ${f.maxBomb} kg.`, `odolnost <b>${s.hp}</b>, pancíř <b>${f.armor} mm</b>`, d.frame === k, null); }
  } else if (curTab === 'turret'){
    h += `<div class="sec">Křídla</div>`;
    for (const k in WINGS){ const w = WINGS[k], s = st({wing:k}); h += optRow('wing', k, w.name, w.desc, `<b>${s.kmh} km/h</b>, ${Math.round(s.turn*57)}°/s`, d.wing === k, iss({wing:k})); }
    h += `<div class="sec">Znak na křídlech</div><div class="chips">`;
    for (const k in ROUNDELS) h += `<button data-k="roundel" data-v="${k}" class="chip${d.roundel === k ? ' on' : ''}">${ROUNDELS[k]}</button>`;
    h += `</div>`;
  } else if (curTab === 'super'){
    h += `<div class="sec">Motor</div>`;
    for (const k in ENGINES){ const e = ENGINES[k], s = st({engine:k}); h += optRow('engine', k, e.name, e.desc, `<b>${s.kmh} km/h</b>`, d.engine === k, iss({engine:k})); }
  } else if (curTab === 'gun'){
    h += `<div class="sec">Kanóny a kulomety</div>`;
    for (const k in PLANE_GUNS){ const g = PLANE_GUNS[k], s = st({arm:k}); h += optRow('arm', k, g.name, g.desc, `<b>${g.pen} mm</b>, ${s.dpm}/min`, d.arm === k, iss({arm:k})); }
    h += `<div class="sec">Bomby</div>`;
    for (const k in BOMB_LOADS){ const b = BOMB_LOADS[k]; h += optRow('bomb', k, b.name, b.desc, b.kg ? `${b.kg} kg` : '', d.bomb === k, iss({bomb:k})); }
    h += `<p class="tip">Bomby padají tam, kam letíš, ne kam se díváš. V bitvě ukáže žlutý kroužek na zemi, kam bomba dopadne. Po shození všech bomb se za 28 s doplní.</p>`;
  }
  tabBody.innerHTML = h;
}
function planeTry(o){ const t = Object.assign({}, design, o); return t; }
function renderPlaneSpec(){
  const s = planeStats(design);
  const items = [
    ['Rychlost', `${s.kmh} km/h`, s.kmh/360],
    ['Obratnost', `${Math.round(s.turn*57)}°/s`, s.turn/1.7],
    ['Poškození/min', `${s.dpm}`, s.dpm/1500],
    ['Bomby', `${s.bombKg} kg`, s.bombKg/2000],
    ['Odolnost', `${s.hp}`, s.hp/260]
  ];
  $('#spec').innerHTML = items.map(i => `<div class="st"><span>${i[0]}</span><b>${i[1]}</b><i style="--p:${clamp(i[2],0.05,1).toFixed(2)}"></i></div>`).join('');
  const iss = planeIssues(design), ok = !iss.length;
  $('#playBtn').disabled = !ok;
  if (!ok) msg(iss[0]); else if ($('#gMsg').dataset.crew) msg('');
  $('#gMsg').dataset.crew = ok ? '' : '1';
}

/* ================= LETADLA: let, zbraně, AI ================= */
const planeFwd = (T, out) => (out || new V3()).set(Math.sin(T.yaw)*Math.cos(T.pitch), Math.sin(T.pitch), Math.cos(T.yaw)*Math.cos(T.pitch));
const planeBound = () => B.big ? B.arena : clamp((B.arena || 360) + 110, 250, 345);
function makePlaneT(d, team, isPlayer, x, z, yaw, name){
  const m = buildPlane(d), c = planeChassis(d), st = planeStats(d), g = GUNS[d.arm], bl = BOMB_LOADS[d.bomb];
  const alt = 95 + Math.random()*35;
  const T = {d, m, c, g, t:{traverse:9, armorMul:1, name:''}, st, team, isPlayer, name, plane:true,
    pos:new V3(x, Math.max(Hgt(x, z), 0, MAPK === 'hory' ? 160 : 0) + alt, z), yaw, pitch:0, roll:0, speed:st.speed*0.85, vel:new V3(), throttle:0.85, steer:0, rudder:0, turretYaw:0, elev:0,
    hp:st.hp, maxHp:st.hp, alive:true, reload:1, reloadMax:1, clip:g.clip || 0, muzzleIdx:0, recoilT:0,
    tiltX:0, tiltZ:0, radius:Math.max(c.W, c.L)*0.5, center:new V3(), invBody:new THREE.Matrix4(), invTur:new THREE.Matrix4(),
    spotUntil:0, smokeUntil:0, dustT:0, crew:{}, mods:{}, label:null, ai:null,
    bombs:bl.n, bombMax:bl.n, bombKey:bl.bomb, bombReload:0, rearmAt:0, desYaw:yaw, desPitch:0, fxT:0};
  T.steerVis = 0; T.markD = 0;
  T.vel.set(Math.sin(yaw), 0, Math.cos(yaw)).multiplyScalar(T.speed);
  for (const r of ['ridic','strelec','nabijec']) T.crew[r] = {alive:true, wounded:false, cell:[1,1], p:new V3(), react:null, blink:Math.random()*4};
  if (!isPlayer){
    T.ai = {target:null, re:0, mode:'', modeT:0, climbYaw:yaw, orbit:Math.random() < 0.5 ? 1 : -1, err:team === 'red' ? 0.05 : 0.04, fireT:0};
    const el = document.createElement('div'); el.className = 'lbl ' + team; $('#labels').appendChild(el); T.label = el;
  }
  m.gear.visible = !!FRAMES[d.frame].fixedGear;
  planePose(T);
  B.scene.add(m.root); setCasters(m.root);
  return T;
}
function planePose(T){
  T.m.root.position.copy(T.pos); T.m.root.rotation.y = T.yaw;
  T.m.body.rotation.set(-T.pitch, 0, T.roll);
}
function poseInit(T){ if (T.plane) planePose(T); else if (T.c.ship) shipPose(T, 0.016); else placeTank(T, 0.016, true); }
function planeCrashOwner(T){ return (T.lastAtt && T.lastAttT > B.time - 12 && T.lastAtt !== T) ? T.lastAtt : null; }
function planeCrash(T, why){
  if (!T.alive || T.remote) return;
  if (T.isPlayer && B.mp && B.time < MP.protUntil){ T.pos.y = Hgt(T.pos.x, T.pos.z) + 30; T.pitch = 0.4; return; }
  T.hp = 0;
  if (T.isPlayer) takenMsgRaw(why || 'Havárie!');
  checkDead(T, planeCrashOwner(T), false);
}
function flyPlane(T, dt){
  const st = T.st;
  let dYaw = T.isPlayer ? camYaw : T.desYaw, dPitch = T.isPlayer ? camPitch : T.desPitch;
  const PB = planeBound();
  if (Math.abs(T.pos.x) > PB || Math.abs(T.pos.z) > PB){
    dYaw = Math.atan2(-T.pos.x, -T.pos.z); dPitch = Math.max(dPitch, 0.05);
    if (T.isPlayer){ camYaw += wrap(T.yaw - camYaw)*Math.min(1, dt*2.5); if (B.time > (B.edgeMsgT || 0)){ B.edgeMsgT = B.time + 3; takenMsgRaw('Hranice bojiště, letadlo se otáčí zpět'); } }
  }
  const hpK = T.hp/T.maxHp < 0.3 ? 0.7 : 1;
  const turn = st.turn*hpK*clamp(T.speed/(st.speed*0.6), 0.45, 1.2);
  if (T.isPlayer && T.rudder){ const r = T.rudder*turn*0.55*dt; T.yaw = wrap(T.yaw + r); camYaw += r; dYaw += r; }
  const ey = wrap(dYaw - T.yaw), yr = clamp(ey*2.2, -turn, turn);
  T.yaw = wrap(T.yaw + yr*dt);
  const ep = clamp(dPitch, -1.25, 1.25) - T.pitch;
  T.pitch = clamp(T.pitch + clamp(ep*2.6, -turn*1.1, turn*1.1)*dt, -1.3, 1.3);
  const wantRoll = clamp(-yr/Math.max(turn, 0.1)*1.15, -1.25, 1.25);
  T.roll += (wantRoll - T.roll)*Math.min(1, dt*3);
  // rychlost: plyn, stoupání brzdí, střemhlav zrychluje
  const target = st.speed*(0.35 + 0.65*T.throttle);
  T.speed += (target - T.speed)*dt*0.35 - Math.sin(T.pitch)*G*dt*0.55;
  T.speed = clamp(T.speed, st.speed*0.3, st.speed*1.55);
  if (T.speed < st.speed*0.42){ T.pitch -= dt*0.7; if (T.isPlayer && B.time > (B.stallT || 0)){ B.stallT = B.time + 2.5; takenMsgRaw('Moc pomalu, letadlo padá. Přidej plyn nebo potlač nos.'); } }
  planeFwd(T, T.vel).multiplyScalar(T.speed);
  T.pos.addScaledVector(T.vel, dt);
  const ceil = B.big ? 1100 : 460; if (T.pos.y > ceil){ T.pos.y = ceil; T.pitch = Math.min(T.pitch, 0); }
  // srážky se zemí, budovami a lesem
  const gh = Srf(T.pos.x, T.pos.z);
  if (T.pos.y < gh + 1.3){ T.pos.y = gh + 1.3; planeCrash(T, 'Letadlo narazilo do země'); }
  else if (T.pos.y < gh + 60){
    for (const b of B.boxes){ if (b.max.y - b.min.y < 2) continue; if (T.pos.x > b.min.x - 1 && T.pos.x < b.max.x + 1 && T.pos.z > b.min.z - 1 && T.pos.z < b.max.z + 1 && T.pos.y < b.max.y + 0.5){ planeCrash(T, 'Letadlo narazilo do budovy'); break; } }
    if (T.alive && T.pos.y < gh + 9 && !B.sea && !B.big){ const fi = fIdx(T.pos.x, T.pos.z); if (fi >= 0 && FOREST[fi]) planeCrash(T, 'Letadlo zavadilo o stromy'); }
  }
  planePose(T);
  // vrtule, plamen, kouř
  const near = T.pos.distanceToSquared(B.cam.position) < 500*500;
  for (const p of T.m.props){
    if (p.g){ p.g.rotation.z += dt*(18 + 40*T.throttle); if (p.disc) p.disc.visible = near; }
    if (p.flame){ p.flame.scale.set(1, 1, 0.5 + T.throttle*0.8); p.flame.visible = true; }
  }
  T.fxT -= dt;
  if (near && T.fxT <= 0){
    T.fxT = 0.07;
    if (Math.abs(T.roll) > 0.9 && T.speed > st.speed*0.8) for (const tp of T.m.tips){ const w = T.m.body.localToWorld(tp.clone()); puff(w, {color:0xf2f2f2, size:0.18, grow:1.5, life:0.6, op:0.5, drag:0.6}); }
    if (T.hp < T.maxHp*0.45 && T.m.exhaust.length){ const w = T.m.body.localToWorld(T.m.exhaust[0].clone()); puff(w, {color:0x2a2826, size:0.6, grow:3, life:2.2, op:0.5, drag:0.6}); }
  }
  if (T.fire > B.time){
    damage(T, null, 4*dt);
    T.fireT = (T.fireT || 0) - dt;
    if (T.fireT <= 0){ T.fireT = 0.06; const fp = T.m.body.localToWorld(new V3(0, 0, T.m.L*0.25)); puff(fp, {color:0xff8a30, size:0.7, grow:0.8, life:0.35, op:0.9, add:true}); puff(fp, {color:0x1f1d1b, size:0.9, grow:3, life:2.5, op:0.6, drag:0.6}); }
    if (T.hp <= 0) checkDead(T, planeCrashOwner(T), false);
  }
  // bomby se po čase doplní
  if (T.bombMax && T.bombs < T.bombMax && T.rearmAt && B.time >= T.rearmAt){ T.bombs = T.bombMax; T.rearmAt = 0; T.m.bombMeshes.forEach(m => m.visible = true); if (T.isPlayer) takenMsgRaw('Bomby doplněny'); }
  if (T.bombReload > 0) T.bombReload -= dt;
}
function planeDead(T, dt){
  if (!T.crash){ return; }
  T.crash.t += dt;
  T.vel.y -= G*dt; T.vel.multiplyScalar(Math.pow(0.9, dt));
  T.pos.addScaledVector(T.vel, dt);
  T.roll += T.crash.spin*dt; T.pitch = Math.max(T.pitch - dt*0.45, -1.25); T.yaw += T.crash.spin*0.2*dt;
  planePose(T);
  T.crash.fx = (T.crash.fx || 0) - dt;
  if (T.crash.fx <= 0){ T.crash.fx = 0.05; puff(T.pos.clone(), {color:0xff8a30, size:0.9, grow:1, life:0.3, op:0.9, add:true}); puff(T.pos.clone(), {color:0x1c1a18, size:1.2, grow:3.5, life:3.5, op:0.65, drag:0.6}); }
  const gh = Srf(T.pos.x, T.pos.z);
  if (T.pos.y <= gh + 0.6 || T.crash.t > 25){
    T.pos.y = gh + 0.6; T.crash = null; T.pitch = 0; T.roll = 0.35; planePose(T);
    explosion(T.pos.clone(), 220, 'tank'); boom(volAt(T.pos)*0.8, 160, 1.2);
    if (!B.sea) knockAround(T.pos, 6);
    T.smokeUntil = B.time + 35;
  }
}
function dropBomb(T){
  if (!T.alive || !T.plane || T.bombs <= 0 || T.bombReload > 0) return false;
  const g = GUNS[T.bombKey]; if (!g) return false;
  const idx = T.bombMax - T.bombs, bm = T.m.bombMeshes[idx];
  const p = bm ? bm.getWorldPosition(new V3()) : T.pos.clone().add(new V3(0, -1.2, 0));
  if (bm) bm.visible = false;
  const mesh = new THREE.Mesh(B.tracerGeo, MAT.can); mesh.scale.set(3, 3, 9); mesh.position.copy(p); B.scene.add(mesh);
  B.shells.push({pos:p, vel:T.vel.clone().add(new V3(0, -1.5, 0)), owner:T, g, life:30, travel:0, mesh});
  if (B.mp) mpOnShot(T, B.shells[B.shells.length-1]);
  T.bombs--; T.bombReload = 0.35;
  if (!T.bombs) T.rearmAt = B.time + 28;
  if (T.isPlayer){ B.stats.shots++; takenMsgRaw(T.bombs ? `Bomba shozena, zbývá ${T.bombs}` : 'Poslední bomba shozena, nové za 28 s'); }
  boom(volAt(p)*0.25, 900, 0.25);
  return true;
}
function bombImpactPoint(T){
  const p = T.pos.clone(), v = T.vel.clone(); v.y -= 1.5; p.y -= 1.2;
  for (let i=0;i<400;i++){ p.addScaledVector(v, 0.05); v.y -= G*0.05; if (p.y < Srf(p.x, p.z)) return p; }
  return p;
}
function planeCam(dt){
  // kamera je pevně za letadlem a nedá se otáčet; myš/palec jen ukazuje, kam má letadlo letět
  const P = B.player, cam = B.cam;
  if (P.alive){
    camYaw = wrap(P.yaw + clamp(wrap(camYaw - P.yaw), -0.7, 0.7));
    camPitch = clamp(clamp(camPitch, P.pitch - 0.55, P.pitch + 0.55), -1.25, 1.25);
  }
  if (B.pcYaw == null){ B.pcYaw = P.yaw; B.pcPitch = P.pitch; }
  const kf = Math.min(1, dt*(B.lock ? 4 : 7));
  let wy = P.yaw, wp = P.pitch;
  if (B.lock){ const v = B.lock.center.clone().sub(P.pos); wy = Math.atan2(v.x, v.z); wp = clamp(Math.atan2(v.y, Math.hypot(v.x, v.z)), -1.3, 1.3); }
  B.pcYaw = wrap(B.pcYaw + wrap(wy - B.pcYaw)*kf); B.pcPitch += (wp - B.pcPitch)*kf;
  const cp = Math.cos(B.pcPitch), dir = new V3(Math.sin(B.pcYaw)*cp, Math.sin(B.pcPitch), Math.cos(B.pcYaw)*cp);
  const dist = 7 + P.m.L*1.25;
  const camPos = P.pos.clone().addScaledVector(dir, -dist); camPos.y += 2 + P.m.L*0.12;
  const gh = Srf(camPos.x, camPos.z) + 1.5; if (camPos.y < gh) camPos.y = gh;
  cam.position.copy(camPos);
  cam.lookAt(P.pos.x + dir.x*60, P.pos.y + dir.y*60 + 1, P.pos.z + dir.z*60);
  let fov = TOUCH ? 72 : 68;
  if (B.lock){ const d = B.lock.center.distanceTo(P.pos); fov = clamp(68*90/Math.max(90, d*0.55), 16, 48); }
  if (Math.abs(cam.fov - fov) > 0.05){ cam.fov += (fov - cam.fov)*clamp(dt*5, 0, 1); cam.updateProjectionMatrix(); }
  const dp = Math.cos(camPitch), want = new V3(Math.sin(camYaw)*dp, Math.sin(camPitch), Math.cos(camYaw)*dp);
  B.aimPoint.copy(P.pos).addScaledVector(want, 400);
}
/* ---- AI pilot ---- */
function planeAI(T, dt){
  const A = T.ai, f = FRAMES[T.d.frame];
  A.re -= dt;
  const airRole = !T.bombMax && (T.d.frame === 'fighter' || T.d.frame === 'jet' || T.d.frame === 'biplane' || T.d.frame === 'heavyf');
  if (A.re <= 0 || (A.target && !A.target.alive)){
    A.re = 1.6;
    let best = null, bs = 1e9;
    for (const e of B.tanks){
      if (!e.alive || !isEnemy(T, e) || e === T) continue;
      const d = e.pos.distanceTo(T.pos); if (d > (B.big ? 4500 : 900)) continue;
      const pref = e.plane ? (airRole ? 0.6 : 2.2) : (airRole ? 1.6 : 0.8);
      const sc = d*pref; if (sc < bs){ bs = sc; best = e; }
    }
    A.target = best;
  }
  const tgt = A.target, fwd = planeFwd(T);
  const alt = T.pos.y - Srf(T.pos.x, T.pos.z);
  let desYaw = T.yaw, desPitch = 0, thr = 0.9;
  const holdAlt = (h) => clamp((h - alt)*0.012, -0.35, 0.4);
  if (A.mode === 'climb' && B.time < A.modeT){ desYaw = A.climbYaw; desPitch = alt > 190 ? -0.08 : 0.38; thr = 1; }
  else if (!tgt){
    const ang = Math.atan2(T.pos.x, T.pos.z) + A.orbit*0.8;
    const orb = B.big ? 650 : 170; desYaw = Math.atan2(Math.sin(ang)*orb - T.pos.x, Math.cos(ang)*orb - T.pos.z); desPitch = holdAlt(125); thr = 0.75;
  } else {
    const v = tgt.center.clone().sub(T.pos), dist = v.length();
    const lead = tgt.center.clone().addScaledVector(tgt.vel, dist/(T.g.v + T.speed)*0.9).sub(T.pos);
    const hd = Math.hypot(lead.x, lead.z);
    const aimYaw = Math.atan2(lead.x, lead.z), aimPitch = Math.atan2(lead.y, hd);
    const ang = fwd.angleTo(lead.clone().normalize());
    if (tgt.plane){
      desYaw = aimYaw; desPitch = clamp(aimPitch, -0.9, 0.9) - (alt > 280 ? 0.12 : 0); thr = 1;
      A.fireT = (A.fireT || 0) - dt; if (A.fireT < -0.9) A.fireT = 0.7 + Math.random()*0.5;
      if (A.fireT > 0 && ang < 0.05 + A.err && dist < 400) tryFire(T);
      if (dist < 40){ A.mode = 'climb'; A.modeT = B.time + 2.5; A.climbYaw = T.yaw + (Math.random() < 0.5 ? 1 : -1)*0.9; }
    } else if (T.bombs > 0 && T.bombMax){
      // nálet s bombami: přiblížit se ve výšce, pak střemhlav (střemhlavý bombardér) nebo shodit z vodorovného letu
      const diveBomber = T.d.wing === 'gull' || T.d.frame === 'dive' || T.d.frame === 'attacker';
      if (diveBomber && hd < alt*1.1 && alt > 70){ desYaw = aimYaw; desPitch = clamp(aimPitch, -1.2, 0); thr = 0.6; }
      else { desYaw = aimYaw; desPitch = holdAlt(diveBomber ? 170 : 115); thr = 0.9; }
      const ip = bombImpactPoint(T), tp = tgt.pos.clone().addScaledVector(tgt.vel, Math.sqrt(Math.max(1, 2*alt/G)));
      if (Math.hypot(ip.x - tp.x, ip.z - tp.z) < 9 + tgt.radius){ dropBomb(T); if (!T.bombs || diveBomber){ A.mode = 'climb'; A.modeT = B.time + 4; A.climbYaw = T.yaw + (Math.random() - 0.5)*1.2; } }
      if (diveBomber && alt < 60){ A.mode = 'climb'; A.modeT = B.time + 3.5; A.climbYaw = T.yaw; }
    } else {
      // útok kanóny a raketami na pozemní cíl
      if (hd > 520){ desYaw = aimYaw; desPitch = holdAlt(120); thr = 1; }
      else { desYaw = aimYaw; desPitch = clamp(aimPitch, -0.85, 0.2); thr = 0.75;
        if (ang < 0.05 + A.err && dist < 380) tryFire(T);
        if (alt < 38 || dist < 75){ A.mode = 'climb'; A.modeT = B.time + 3.5 + Math.random(); A.climbYaw = T.yaw + (Math.random() - 0.5)*1.4; } }
    }
  }
  // nenarazit do terénu: dívat se dopředu
  const ahead = T.pos.clone().addScaledVector(fwd, T.speed*2.2), ga = Math.max(Srf(ahead.x, ahead.z), Srf(T.pos.x, T.pos.z));
  let roof = 0;
  if (!B.sea) for (const b of B.boxes){ if (b.max.y - b.min.y < 6) continue; if (ahead.x > b.min.x - 4 && ahead.x < b.max.x + 4 && ahead.z > b.min.z - 4 && ahead.z < b.max.z + 4) roof = Math.max(roof, b.max.y); }
  const safe = Math.max(ga + 26, roof + 14);
  if (ahead.y < safe || T.pos.y < safe - 8) desPitch = Math.max(desPitch, 0.45);
  T.desYaw = desYaw; T.desPitch = desPitch; T.throttle = thr;
}
function planeRandomDesign(rnd, team, name){
  const pick = a => a[Math.floor(rnd()*a.length)];
  const fr = pick(['fighter','fighter','fighter','attacker','dive','heavyf','jet','biplane','bomber']);
  const pal = team === 'red' ? [['#6b6a62','#4a4c48'],['#7a6f55','#4f4636'],['#8a8d90','#5a5f63']] : [['#5d6442','#3f4a32'],['#6e7a4a','#8b8f6a'],['#4f5a3a','#2e3624']];
  const p = pick(pal);
  const d = {kind:'plane', name, frame:fr, wing:pick(['straight','elliptic','tapered','gull','swept','delta']), engine:pick(['inline','radial','twin','jet','small']),
    arm:pick(Object.keys(PLANE_GUNS)), bomb:pick(['none','b50x2','b50x4','b250x2','b500','b250x4','b1000','b500x4']), color1:p[0], color2:p[1], pattern:pick(['none','spots','stripes','splinter']), roundel:team === 'red' ? pick(['star','cross','ring']) : 'cz'};
  return sanitizePlane(d);
}
function planeHit(s, T, h, np, dir){
  const g = s.g, owner = s.owner;
  const armor = T.st.armorF*(h.part === 'turret' ? 0.4 : 1);
  const res = (g.he || g.pen >= armor) ? 'pen' : 'nopen';
  let dm = res === 'pen' ? g.dmg*(0.75 + Math.random()*0.5) : g.dmg*0.12;
  if (g.cal < 15) dm *= 1.6;                                   // kulomety jsou na letadla účinné
  if (!g.auto && !g.planeOnly && g.cal >= 37) dm = Math.max(dm, T.maxHp*0.85);   // zásah tankovým kanónem letadlo skoro jistě sestřelí
  if (h.part === 'turret') dm *= 0.8;
  T.lastHit = {p:np.clone().applyMatrix4(T.invBody), n:new V3(0, 1, 0), cal:g.cal};
  if (owner.isPlayer) B.stats.hits++;
  if (res === 'pen' && !T.remote && Math.random() < 0.06 && !(T.fire > B.time)){ T.fire = B.time + 8 + Math.random()*4; if (T.isPlayer) setTimeout(() => takenMsgRaw('Motor hoří!'), 600); }
  damage(T, owner, dm);
  const dead = checkDead(T, owner, false);
  if (owner.isPlayer) hitMsg(res === 'pen' ? 'pen' : 'nopen', [], dead, false);
  if (T.isPlayer) takenMsgRaw(dead ? 'Letadlo sestřeleno!' : res === 'pen' ? (h.part === 'turret' ? 'Zásah do křídla' : 'Zásah do trupu') : 'Střela se odrazila od pancíře');
}

