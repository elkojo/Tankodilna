'use strict';
/* ================= WORLD ================= */
function makeNoise(seed){
  const r = seeded(seed), p = [...Array(256).keys()];
  for (let i=255;i>0;i--){ const j = Math.floor(r()*(i+1)); const t = p[i]; p[i] = p[j]; p[j] = t; }
  const perm = new Uint8Array(512); for (let i=0;i<512;i++) perm[i] = p[i&255];
  const val = new Float32Array(256); for (let i=0;i<256;i++) val[i] = r()*2-1;
  return (x, z) => {
    const xi = Math.floor(x), zi = Math.floor(z), xf = x-xi, zf = z-zi;
    const u = xf*xf*(3-2*xf), v = zf*zf*(3-2*zf);
    const X = xi&255, X1 = (xi+1)&255, Z = zi&255, Z1 = (zi+1)&255;
    const a = val[perm[X+perm[Z]]], b = val[perm[X1+perm[Z]]], c = val[perm[X+perm[Z1]]], d = val[perm[X1+perm[Z1]]];
    return a + (b-a)*u + (c-a)*v + (a-b-c+d)*u*v;
  };
}
function fbm(n, x, z, oct){ let s = 0, a = 1, f = 1, t = 0; for (let i=0;i<oct;i++){ s += a*n(x*f, z*f); t += a; a *= 0.5; f *= 2.03; } return s/t*1.4; }
const nA = makeNoise(11), nB = makeNoise(23), nF = makeNoise(37);
const MAP = 900, HN = 256, HC = MAP/HN;
const HM = new Float32Array((HN+1)*(HN+1));
let ARENA = 360, SPAWN_Z = 262, MAPR = 0;
const arenaFor = d => ({150:175, 300:235, 600:295, 900:335, 1200:360})[d] || 360;
function spawnW(x, z){ let w = 0; for (const sz of [-SPAWN_Z, SPAWN_Z]) w = Math.max(w, Math.exp(-((x/130)**2 + ((z-sz)/60)**2))); return w; }
/* ---------- mapy: terén ---------- */
const CAPS = [[-170, 0], [0, 0], [170, 0]];
function capW(x, z){ let w = 0; for (const c of CAPS) w = Math.max(w, Math.exp(-((x-c[0])**2 + (z-c[1])**2)/(26*26))); return w; }
function edgeH(x, z){ const e = Math.max(Math.abs(x), Math.abs(z)); return e > 360 ? ((e-360)/90)**2*55 : 0; }
const hash2 = (a, b) => { let h = Math.imul(a|0, 374761393) ^ Math.imul((b|0) + 1013, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0)/4294967296; };
function forestVal(x, z){ return fbm(nF, x/150, z/150, 3) + fbm(nF, x/38+9, z/38, 2)*0.25; }
// Kopce a lesy (původní mapa)
function roadLes(x, z){ return Math.min(Math.abs(x - (70*Math.sin(z/120)+20)), Math.abs(z - (60*Math.sin(x/140)-30))); }
function hLes(x, z){
  let h = fbm(nA, x/210, z/210, 4)*26;
  const rg = 1 - Math.abs(fbm(nB, x/170+3, z/170-5, 3));
  h += rg*rg*18 - 7;
  h += fbm(nB, x/45, z/45, 2)*2.4;
  h *= 1 - spawnW(x,z)*0.8;
  h *= 1 - capW(x,z)*0.45;
  const rd = roadLes(x,z); if (rd < 10) h -= (1 - rd/10)*1.2;
  return h + edgeH(x, z);
}
// Město
const CITY_ST = 72;
function roadMesto(x, z){ const m = v => Math.abs(v - Math.round(v/CITY_ST)*CITY_ST); return Math.min(m(x), m(z)); }
const cityPark = (bx, bz) => hash2(bx*3+1, bz*7+2) < 0.2 && !(bx === -1 || bx === 0) ;
function hMesto(x, z){ return fbm(nA, x/300, z/300, 2)*3*(1 - spawnW(x,z)*0.5) + edgeH(x, z); }
function forestMesto(x, z){ if (roadMesto(x, z) < 13) return false; return cityPark(Math.floor(x/CITY_ST), Math.floor(z/CITY_ST)) && hash2(Math.floor(x/8)+50, Math.floor(z/8)) < 0.45; }
// Poušť
const OASES = [[-215, -95], [150, 150], [70, -190]];
function roadPoust(x, z){ return Math.min(Math.abs(x - (90*Math.sin(z/160) - 40)), Math.abs(z - (40*Math.sin(x/110) + 70))); }
function mesaV(x, z){ const v = fbm(nB, x/140 + 7, z/140 - 3, 3); const k = clamp((v - 0.38)*5, 0, 1); return k*k*(3-2*k); }
function hPoust(x, z){
  let h = fbm(nA, x/230, z/230, 3)*9;
  const d = Math.sin((x*0.8 + z*0.45)/30 + fbm(nF, x/90, z/90, 2)*3.2); h += d*d*4.5 - 2;
  h += fbm(nB, x/40, z/40, 2)*0.8;
  h += mesaV(x, z)*15*(1 - spawnW(x,z))*(1 - capW(x,z));
  for (const o of OASES){ const q = Math.hypot(x-o[0], z-o[1]); if (q < 45) h -= (1 - q/45)*2.2; }
  const rd = roadPoust(x,z); if (rd < 9) h -= (1 - rd/9)*0.8;
  h *= 1 - spawnW(x,z)*0.85;
  h *= 1 - capW(x,z)*0.6;
  return h + edgeH(x, z);
}
function forestPoust(x, z){ for (const o of OASES){ if (Math.hypot(x-o[0], z-o[1]) < 32) return true; } return false; }
// Džungle
const riverX = z => 60*Math.sin(z/150) - 95 + 25*Math.sin(z/53);
const JCLEAR = [[120, -130, 46], [-215, 140, 42], [245, 70, 40]];
function roadDzungle(x, z){ return Math.min(Math.abs(x - (50*Math.sin(z/95) + 70)), Math.abs(z - (30*Math.sin(x/70) - 10)) + (x < riverX(-10) - 10 ? 1e3 : 0)); }
function hDzungle(x, z){
  let h = 7 + fbm(nA, x/180 + 4, z/180, 4)*20;
  const rg = 1 - Math.abs(fbm(nB, x/120, z/120 + 8, 3)); h += rg*rg*12 - 4;
  h += fbm(nB, x/28, z/28, 2)*1.4;
  h *= 1 - spawnW(x,z)*0.75;
  h *= 1 - capW(x,z)*0.55;
  h = Math.max(h, 0.5 + fbm(nF, x/20, z/20, 1)*0.3);
  const rv = Math.abs(x - riverX(z)); if (rv < 24){ const t = rv/24, k = t*t*(3-2*t); h = -3.2*(1-k) + h*k; }
  const rd = roadDzungle(x,z); if (rd < 8) h -= (1 - rd/8)*0.9;
  return h + edgeH(x, z);
}
function forestDzungle(x, z){
  if (Math.abs(x - riverX(z)) < 19 || roadDzungle(x, z) < 8) return false;
  for (const c of JCLEAR) if (Math.hypot(x-c[0], z-c[1]) < c[2]) return false;
  return fbm(nF, x/90, z/90, 3) > -0.5;
}
// Vesnice
function roadVesnice(x, z){ return Math.min(Math.abs(x - (35*Math.sin(z/110) + 10)), Math.abs(x) < 270 ? Math.abs(z - (20*Math.sin(x/90) + 16)) : 1e3); }
function hVesnice(x, z){
  let h = fbm(nA, x/240+2, z/240, 4)*14 + fbm(nB, x/60, z/60, 2)*1.6;
  const rd = roadVesnice(x,z); if (rd < 10) h -= (1 - rd/10)*0.8;
  h *= 1 - spawnW(x,z)*0.8;
  h *= 1 - capW(x,z)*0.5;
  return h + edgeH(x, z);
}
function forestVesnice(x, z){ return forestVal(x+300, z-200) > 0.22 && Math.hypot(x*0.8, z) > 190 && roadVesnice(x, z) > 30; }

// ---- letecké mapy (jen pro letadla) ----
// Bažina: rovina s tůněmi, rákosím a suchými stromy, hladina vody 0.4 m
function hBazina(x, z){
  let h = 0.9 + fbm(nA, x/160, z/160, 3)*1.6 + fbm(nB, x/35, z/35, 2)*0.35;
  const pool = fbm(nF, x/70 + 3, z/70 - 5, 3); if (pool < -0.15) h -= clamp((-0.15 - pool)*9, 0, 2.6);
  const ch = Math.abs(z - (80*Math.sin(x/130) + 30*Math.sin(x/47))); if (ch < 16){ const t = ch/16; h = h*t*t + (-1.4)*(1 - t*t); }
  h *= 1 - spawnW(x, z)*0.4;
  return h + edgeH(x, z)*0.6;
}
function forestBazina(x, z){ const h = hBazina(x, z); return h > 0.7 && fbm(nF, x/110, z/110, 3) > 0.05; }
// Oceán: mořské dno, sopečné a korálové ostrovy
const ISLES = [[-210, -60, 70, 38], [160, 120, 85, 55], [40, -230, 48, 22], [-120, 230, 55, 30], [280, -170, 40, 64], [-300, 120, 36, 26]];
function hOcean(x, z){
  let h = -24 + fbm(nA, x/200, z/200, 3)*6;
  for (const [ix, iz, r, top] of ISLES){
    const q = Math.hypot(x - ix, z - iz)/r + fbm(nB, x/60 + ix, z/60, 2)*0.25;
    if (q < 1.6){ const k = clamp(1.6 - q, 0, 1.6)/1.6; h = Math.max(h, -24 + k*k*(top + 24)*(0.85 + fbm(nF, x/25, z/25, 2)*0.2)); }
  }
  return h;
}
function forestOcean(x, z){ const h = hOcean(x, z); return h > 2.2 && h < 40 && fbm(nF, x/50, z/50, 2) > -0.2; }
// Velehory: vysoké hřebeny se sněhem, údolí s jezerem
function hHory(x, z){
  const r1 = 1 - Math.abs(fbm(nA, x/300 + 5, z/300 - 2, 4)), r2 = 1 - Math.abs(fbm(nB, x/120, z/120, 3));
  let h = r1*r1*r1*240 + r2*r2*40 + fbm(nF, x/40, z/40, 2)*5;
  const vz = Math.abs(x - (110*Math.sin(z/170) - 30)); if (vz < 70){ const t = vz/70, k = t*t*(3 - 2*t); h = h*k + (6 + fbm(nB, x/60, z/60, 2)*4)*(1 - k); }
  const lk = Math.hypot(x - (110*Math.sin(60/170) - 30), z - 60); if (lk < 200){ const t = lk/60; h = Math.min(h, lk < 60 ? -4 + t*t*12 : 8 + (lk - 60)*1.6); }
  h *= 1 - spawnW(x, z)*0.7;
  return h + edgeH(x, z)*2;
}
function forestHory(x, z){ const h = hHory(x, z); return h > 4 && h < 110 && fbm(nF, x/90, z/90, 3) > -0.25; }

const MAPDEFS = {
  les:     {name:'Kopce a lesy', desc:'Zalesněné kopce, vesničky a polní cesty.', h:hLes, road:roadLes, forest:(x, z) => forestVal(x, z) > 0.06},
  mesto:   {name:'Město', desc:'Ulice, paneláky, parky a obchody. Boj zblízka.', h:hMesto, road:roadMesto, forest:forestMesto},
  poust:   {name:'Poušť', desc:'Duny, skalní stolové hory, oázy a hliněné domy.', h:hPoust, road:roadPoust, forest:forestPoust},
  dzungle: {name:'Džungle', desc:'Hustý prales, řeka, chatrče a zarostlé chrámy.', h:hDzungle, road:roadDzungle, forest:forestDzungle},
  vesnice: {name:'Vesnice', desc:'Domy se zahradami, ploty, kadibudky a kostel.', h:hVesnice, road:roadVesnice, forest:forestVesnice},
  bazina:  {name:'Bažina', desc:'Mlžné močály, tůně, rákosí a suché stromy. Jen pro letadla.', h:hBazina, road:() => 1e3, forest:forestBazina, air:true, water:0.4},
  ocean:   {name:'Oceán', desc:'Rozbouřené moře s vlnami a ostrovy s palmami. Jen pro letadla.', h:hOcean, road:() => 1e3, forest:forestOcean, air:true, water:0},
  hory:    {name:'Velehory', desc:'Zasněžené štíty, hluboká údolí a horské jezero. Jen pro letadla.', h:hHory, road:() => 1e3, forest:forestHory, air:true, water:0},
  more:    {name:'Souostroví', desc:'Otevřené moře se třemi hornatými ostrovy uprostřed. Jen pro lodě.', sea:true}
};
// mapy a režimy podle druhu vozidla (tank, plane, ship)
const mapsFor = k => Object.keys(MAPDEFS).filter(m => (MAPDEFS[m].air ? 'plane' : MAPDEFS[m].sea ? 'ship' : 'tank') === k);
const modesFor = k => k === 'tank' ? ['cap', 'tdm', 'ffa'] : ['tdm', 'ffa'];
let MAPK = '';
function roadDist(x, z){ return MAPDEFS[MAPK || 'les'].road(x, z); }
function setLandMap(key, R){
  if (!MAPDEFS[key] || MAPDEFS[key].sea) key = 'les';
  R = R || 360;
  if (MAPK === key && MAPR === R) return;
  MAPK = key; MAPR = R; ARENA = R; SPAWN_Z = Math.max(125, Math.min(262, R - 40));
  const cx = clamp(R*0.5, 75, 170); CAPS[0][0] = -cx; CAPS[2][0] = cx;
  const def = MAPDEFS[key];
  for (let j=0;j<=HN;j++) for (let i=0;i<=HN;i++) HM[j*(HN+1)+i] = def.h(-MAP/2+i*HC, -MAP/2+j*HC);
  for (let j=0;j<FN;j++) for (let i=0;i<FN;i++){
    const x = -MAP/2+(i+0.5)*FC, z = -MAP/2+(j+0.5)*FC;
    FOREST[j*FN+i] = (def.forest(x,z) && roadDist(x,z) > 9 && spawnW(x,z) < 0.25 && capW(x,z) < 0.3 && Math.max(Math.abs(x),Math.abs(z)) < 430) ? 1 : 0;
  }
}
let CURH = HM, CURS = MAP, CURN = HN, CURC = HC;
// obří letecká bojiště: 4× větší než pozemní mapy (3,6 × 3,6 km), vlastní výšková mřížka
const AIRS = 3600, AIRN = 300, AIRC = AIRS/AIRN, AK = AIRS/MAP, AIRH = new Float32Array((AIRN+1)*(AIRN+1));
const AIRV = {bazina:1.3, ocean:1.6, hory:1.6};
let AIRK = '';
const airH = (key, x, z) => {
  const def = MAPDEFS[key], v = AIRV[key] || 1;
  let h = def.h(x/AK, z/AK)*v;
  if (key === 'hory') h += fbm(nB, x/70, z/70, 2)*8*clamp(h/60, 0, 1);
  else if (key === 'bazina') h += fbm(nB, x/30, z/30, 2)*0.3;
  else if (key === 'ocean' && h > 0) h += fbm(nB, x/35, z/35, 2)*3;
  return h;
};
const airForest = (key, x, z) => MAPDEFS[key].forest(x/AK, z/AK);
function genAir(key){
  const tag = key + ':' + SPAWN_Z;
  if (AIRK === tag) return; AIRK = tag;
  for (let j=0;j<=AIRN;j++) for (let i=0;i<=AIRN;i++) AIRH[j*(AIRN+1)+i] = airH(key, -AIRS/2+i*AIRC, -AIRS/2+j*AIRC);
}
function useMap(sea, air){ if (sea){ genSea(); CURH = SEA.hm; CURS = SEA.size; CURN = SEA.n; CURC = SEA.cell; } else if (air){ genAir(MAPK); CURH = AIRH; CURS = AIRS; CURN = AIRN; CURC = AIRC; } else { CURH = HM; CURS = MAP; CURN = HN; CURC = HC; } }
function Hgt(x, z){
  const fx = clamp((x+CURS/2)/CURC, 0, CURN-0.001), fz = clamp((z+CURS/2)/CURC, 0, CURN-0.001);
  const i = Math.floor(fx), j = Math.floor(fz), u = fx-i, v = fz-j, k = j*(CURN+1)+i;
  const a = CURH[k], b = CURH[k+1], c = CURH[k+CURN+1], d = CURH[k+CURN+2];
  return a + (b-a)*u + (c-a)*v + (a-b-c+d)*u*v;
}
const FC = 8, FN = Math.ceil(MAP/FC);
const FOREST = new Uint8Array(FN*FN);
const fIdx = (x, z) => { const i = Math.floor((x+MAP/2)/FC), j = Math.floor((z+MAP/2)/FC); return (i<0||j<0||i>=FN||j>=FN) ? -1 : j*FN+i; };
setLandMap('les');
function segBox(o, d, len, min, max){
  let tmin = 0, tmax = len, axis = null, sign = 0;
  for (const k of ['x','y','z']){
    const oo = o[k], dd = d[k];
    if (Math.abs(dd) < 1e-9){ if (oo < min[k] || oo > max[k]) return null; continue; }
    let t1 = (min[k]-oo)/dd, t2 = (max[k]-oo)/dd, s = -1;
    if (t1 > t2){ const tt = t1; t1 = t2; t2 = tt; s = 1; }
    if (t1 > tmin){ tmin = t1; axis = k; sign = s; }
    if (t2 < tmax) tmax = t2;
    if (tmin > tmax) return null;
  }
  if (!axis) return null;
  return {t:tmin, axis, sign};
}
let B = null, mode = 'garage', paused = false;

/* ---------- mapy: svět, ničitelné objekty ---------- */
const MAT_V = new THREE.MeshLambertMaterial({vertexColors:true});
const C3 = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const shade = (c, k) => [c[0]*k, c[1]*k, c[2]*k];
function geoBox(w, h, d, x, y, z, ry){ const g = new THREE.BoxGeometry(w, h, d); if (ry) g.rotateY(ry); g.translate(x, y, z); return g; }
function geoCyl(rt, rb, h, x, y, z, seg){ const g = new THREE.CylinderGeometry(rt, rb, h, seg || 6); g.translate(x, y, z); return g; }
function gableRoof(w, d, rh, over){
  const o = over == null ? 0.45 : over, sh = new THREE.Shape();
  sh.moveTo(-w/2-o, 0); sh.lineTo(w/2+o, 0); sh.lineTo(0, rh); sh.lineTo(-w/2-o, 0);
  const g = new THREE.ExtrudeGeometry(sh, {depth:d + o*2, bevelEnabled:false}); g.translate(0, 0, -(d + o*2)/2);
  return g;
}
function hipRoof(w, d, rh){ const g = new THREE.ConeGeometry(Math.SQRT1_2*1.08, 1, 4); g.rotateY(Math.PI/4); g.scale(w*1.08, rh, d*1.08); g.translate(0, rh/2, 0); return g; }
function mergeGeos(list){
  let n = 0; const gs = list.map(g => { const ng = g.index ? g.toNonIndexed() : g; n += ng.attributes.position.count; return ng; });
  const P = new Float32Array(n*3), N = new Float32Array(n*3), U = new Float32Array(n*2); let o = 0;
  for (const g of gs){ const c = g.attributes.position.count; P.set(g.attributes.position.array, o*3); N.set(g.attributes.normal.array, o*3); if (g.attributes.uv) U.set(g.attributes.uv.array, o*2); o += c; }
  const m = new THREE.BufferGeometry();
  m.setAttribute('position', new THREE.BufferAttribute(P, 3)); m.setAttribute('normal', new THREE.BufferAttribute(N, 3)); m.setAttribute('uv', new THREE.BufferAttribute(U, 2));
  return m;
}
// stromy
const TREE_GEO = {};
function treeGeo(t){
  if (TREE_GEO[t]) return TREE_GEO[t];
  const P = [];
  if (t === 0){
    P.push([geoCyl(0.16,0.24,2.4,0,1.2,0,5), [0.3,0.22,0.15]]);
    P.push([(() => { const g = new THREE.ConeGeometry(2.0,4.2,7); g.translate(0,4.0,0); return g; })(), [0.17,0.27,0.14]]);
    P.push([(() => { const g = new THREE.ConeGeometry(1.45,3.4,7); g.translate(0,6.4,0); return g; })(), [0.2,0.31,0.16]]);
    P.push([(() => { const g = new THREE.ConeGeometry(0.9,2.4,6); g.translate(0,8.3,0); return g; })(), [0.22,0.34,0.18]]);
  } else if (t === 1){
    P.push([geoCyl(0.18,0.28,3.2,0,1.6,0,5), [0.32,0.25,0.17]]);
    P.push([(() => { const g = new THREE.IcosahedronGeometry(2.4,1); g.scale(1,0.85,1); g.translate(0,4.6,0); return g; })(), [0.3,0.4,0.17]]);
    P.push([(() => { const g = new THREE.IcosahedronGeometry(1.6,0); g.translate(0.9,5.9,0.4); return g; })(), [0.34,0.44,0.19]]);
  } else if (t === 2){ // palma
    for (let k=0;k<6;k++){ const g = geoCyl(0.2-k*0.015, 0.24-k*0.015, 1.4, Math.sin(k*0.35)*0.5, 0.7+k*1.3, 0, 6); P.push([g, k%2 ? [0.42,0.33,0.22] : [0.36,0.28,0.19]]); }
    const top = new V3(Math.sin(6*0.35)*0.5, 8.1, 0);
    for (let k=0;k<8;k++){ const a = k/8*Math.PI*2, g = new THREE.BoxGeometry(0.7, 0.06, 3.4); g.translate(0, 0, 1.6); g.rotateX(0.45 + (k%2)*0.2); g.rotateY(a); g.translate(top.x, top.y, top.z); P.push([g, k%2 ? [0.22,0.42,0.16] : [0.27,0.47,0.18]]); }
    P.push([(() => { const g = new THREE.IcosahedronGeometry(0.45,0); g.translate(top.x, top.y-0.2, top.z); return g; })(), [0.35,0.27,0.15]]);
  } else if (t === 3){ // tropický strom
    P.push([geoCyl(0.32,0.5,10,0,5,0,7), [0.4,0.33,0.25]]);
    for (const a of [0, 2.1, 4.2]){ const g = new THREE.BoxGeometry(0.2, 1.6, 1.2); g.translate(0, 0.8, 0.55); g.rotateY(a); P.push([g, [0.38,0.31,0.23]]); }
    P.push([(() => { const g = new THREE.IcosahedronGeometry(3.6,1); g.scale(1.25,0.5,1.25); g.translate(0,10.8,0); return g; })(), [0.16,0.33,0.13]]);
    P.push([(() => { const g = new THREE.IcosahedronGeometry(2.4,1); g.scale(1.2,0.55,1.2); g.translate(1.8,9.4,-1); return g; })(), [0.2,0.38,0.15]]);
    P.push([(() => { const g = new THREE.IcosahedronGeometry(2.2,0); g.scale(1.2,0.6,1.2); g.translate(-1.9,8.8,1.2); return g; })(), [0.13,0.29,0.11]]);
  } else if (t === 4){ // kaktus
    const gc = [0.29,0.42,0.22];
    P.push([geoCyl(0.32,0.38,4.4,0,2.2,0,8), gc]); P.push([(() => { const g = new THREE.SphereGeometry(0.32,8,5,0,Math.PI*2,0,Math.PI/2); g.translate(0,4.4,0); return g; })(), gc]);
    P.push([geoCyl(0.2,0.2,1.0,0.65,1.9,0,7), gc]); P.push([geoCyl(0.2,0.22,1.7,1.0,2.6,0,7), gc]);
    P.push([geoCyl(0.18,0.18,0.8,-0.6,2.5,0,7), gc]); P.push([geoCyl(0.18,0.2,1.3,-0.9,3.1,0,7), gc]);
  }
  else if (t === 5){ // suchý strom
    const bc = [0.3,0.27,0.22];
    P.push([geoCyl(0.14,0.26,6.5,0,3.25,0,6), bc]);
    for (const [a, h, l] of [[0.3,3.2,2.2],[2.4,4.1,1.8],[4.3,5.0,1.6],[1.3,5.6,1.2]]){ const g = new THREE.CylinderGeometry(0.05, 0.1, l, 5); g.translate(0, l/2, 0); g.rotateZ(0.9); g.rotateY(a); g.translate(0, h, 0); P.push([g, bc]); }
    P.push([(() => { const g = new THREE.IcosahedronGeometry(0.9,0); g.scale(1,0.5,1); g.translate(0.5,6.2,0.2); return g; })(), [0.32,0.36,0.2]]);
  }
  return (TREE_GEO[t] = mergeColored(P));
}
const TREE_INFO = [{r:0.6, h:9}, {r:0.6, h:6.5}, {r:0.45, h:8.5}, {r:0.85, h:12}, {r:0.45, h:4.6}, {r:0.4, h:7}];
// rekvizity (dají se srazit)
const PROP_DEF = {
  fenceP: {r:1.3, h:1.2}, fenceW: {r:1.3, h:1.3}, fenceB: {r:1.3, h:1.5}, fenceM: {r:1.3, h:1.6},
  pole: {r:0.4, h:8}, lamp: {r:0.35, h:6.6}, outhouse: {r:0.95, h:2.5}, bale: {r:1.0, h:1.4}, crate: {r:0.9, h:1.2}
};
const PROP_GEO = {};
function propGeo(k){
  if (PROP_GEO[k]) return PROP_GEO[k];
  const P = [];
  if (k === 'fenceP'){ const c = [0.9,0.88,0.82];
    for (let i=0;i<11;i++) P.push([geoBox(0.1, 1.0, 0.03, -1.4+i*0.28, 0.5, 0), c]);
    P.push([geoBox(3, 0.08, 0.04, 0, 0.35, -0.03), c]); P.push([geoBox(3, 0.08, 0.04, 0, 0.8, -0.03), c]);
  } else if (k === 'fenceW'){ const c = [0.45,0.34,0.23];
    for (const x of [-1.45, 1.45]) P.push([geoBox(0.14, 1.3, 0.14, x, 0.65, 0), c]);
    for (const y of [0.45, 0.85, 1.2]) P.push([geoBox(3, 0.1, 0.06, 0, y, 0), shade(c, 1.1)]);
  } else if (k === 'fenceB'){ const c = [0.62,0.58,0.36];
    for (let i=0;i<14;i++) P.push([geoCyl(0.06,0.07,1.3+((i*7)%3)*0.12, -1.42+i*0.22, 0.7, 0, 5), i%2 ? c : shade(c, 0.9)]);
    P.push([geoBox(3, 0.07, 0.07, 0, 1.0, 0.07), shade(c, 0.8)]);
  } else if (k === 'fenceM'){ const c = [0.18,0.2,0.2];
    for (const x of [-1.45, 1.45]) P.push([geoBox(0.1, 1.6, 0.1, x, 0.8, 0), c]);
    for (let i=0;i<14;i++) P.push([geoBox(0.035, 1.4, 0.035, -1.3+i*0.2, 0.75, 0), c]);
    P.push([geoBox(3, 0.06, 0.05, 0, 1.45, 0), c]); P.push([geoBox(3, 0.06, 0.05, 0, 0.25, 0), c]);
  } else if (k === 'pole'){ const c = [0.36,0.27,0.19];
    P.push([geoCyl(0.13,0.17,8,0,4,0,7), c]); P.push([geoBox(2.0, 0.12, 0.12, 0, 7.4, 0), c]);
    for (const x of [-0.85, -0.3, 0.3, 0.85]) P.push([geoCyl(0.05,0.05,0.18,x,7.55,0,5), [0.85,0.85,0.8]]);
  } else if (k === 'lamp'){ const c = [0.27,0.29,0.3];
    P.push([geoCyl(0.08,0.13,6.4,0,3.2,0,7), c]); P.push([geoBox(0.08, 0.08, 1.6, 0, 6.3, 0.75), c]);
    P.push([geoBox(0.35, 0.16, 0.6, 0, 6.2, 1.45), [0.22,0.22,0.22]]); P.push([geoBox(0.28, 0.04, 0.5, 0, 6.11, 1.45), [1,0.95,0.75]]);
  } else if (k === 'outhouse'){ const w = [0.47,0.35,0.24];
    P.push([geoBox(1.25, 2.1, 1.25, 0, 1.05, 0), w]);
    for (let i=0;i<4;i++) P.push([geoBox(0.03, 2.0, 0.02, -0.45+i*0.3, 1.0, 0.635), shade(w, 0.75)]);
    const r = new THREE.BoxGeometry(1.55, 0.1, 1.6); r.rotateX(-0.22); r.translate(0, 2.25, 0); P.push([r, [0.3,0.27,0.24]]);
    const hs = new THREE.Shape(); hs.moveTo(0, -0.1); hs.bezierCurveTo(0.02, -0.05, 0.12, 0.0, 0.1, 0.07); hs.bezierCurveTo(0.08, 0.13, 0.01, 0.12, 0, 0.07); hs.bezierCurveTo(-0.01, 0.12, -0.08, 0.13, -0.1, 0.07); hs.bezierCurveTo(-0.12, 0.0, -0.02, -0.05, 0, -0.1);
    const hg = new THREE.ShapeGeometry(hs, 6); hg.scale(1.3, 1.3, 1); hg.translate(0, 1.72, 0.646); P.push([hg, [0.08,0.06,0.05]]);
    P.push([geoBox(0.06, 0.16, 0.06, 0.42, 1.05, 0.67), [0.2,0.2,0.2]]);
  } else if (k === 'bale'){ const g = new THREE.CylinderGeometry(0.75,0.75,1.3,12); g.rotateZ(Math.PI/2); g.translate(0,0.75,0); P.push([g, [0.82,0.72,0.42]]); }
  else if (k === 'crate'){ P.push([geoBox(1.2,1.2,1.2,0,0.6,0), [0.55,0.43,0.28]]); P.push([geoBox(1.24,0.12,1.24,0,1.1,0), [0.45,0.34,0.22]]); P.push([geoBox(1.24,0.12,1.24,0,0.1,0), [0.45,0.34,0.22]]); }
  return (PROP_GEO[k] = mergeColored(P));
}
function addGridObj(o){
  o.id = B.objs.length; B.objs.push(o);
  const key = Math.floor((o.x+MAP/2)/FC) + ',' + Math.floor((o.z+MAP/2)/FC);
  if (!B.treeGrid.has(key)) B.treeGrid.set(key, []);
  B.treeGrid.get(key).push(o);
}
function gridAround(x, z, rad, fn){
  const i0 = Math.floor((x-rad+MAP/2)/FC), i1 = Math.floor((x+rad+MAP/2)/FC), j0 = Math.floor((z-rad+MAP/2)/FC), j1 = Math.floor((z+rad+MAP/2)/FC);
  for (let i=i0;i<=i1;i++) for (let j=j0;j<=j1;j++){ const l = B.treeGrid.get(i+','+j); if (l) for (const o of l) if (!o.fallen) fn(o); }
}
// domy
function houseParts(o){
  // o: {w, d, h, wall, roof, roofCol, win, door, floors, stilts, parapet}
  const P = [], w = o.w, d = o.d, h = o.h, wall = o.wall, base = o.stilts ? 1.6 : 0;
  if (o.stilts){ for (const sx of [-1,1]) for (const sz of [-1,1]) P.push([geoCyl(0.12,0.14,base+0.4, sx*(w/2-0.3), (base+0.4)/2-0.2, sz*(d/2-0.3), 5), [0.36,0.28,0.18]]); P.push([geoBox(w+0.6, 0.2, d+0.6, 0, base, 0), shade(wall, 0.85)]); }
  P.push([geoBox(w, h, d, 0, base + h/2, 0), wall]);
  if (o.trim) P.push([geoBox(w+0.08, 0.35, d+0.08, 0, base+0.18, 0), o.trim]);
  const winC = o.winC || [0.17,0.19,0.21], floors = o.floors || Math.max(1, Math.round(h/3.2));
  if (o.win !== false){
    for (let f=0;f<floors;f++){
      const wy = base + 1.6 + f*3.1; if (wy > base + h - 0.7) break;
      const nW = Math.max(1, Math.floor(w/3.2)), nD = Math.max(1, Math.floor(d/3.2));
      for (let i=0;i<nW;i++){ const wx = -w/2 + (i+0.5)*w/nW; for (const s of [-1,1]) P.push([geoBox(1.0, 1.15, 0.08, wx, wy, s*(d/2+0.02)), winC]); }
      for (let i=0;i<nD;i++){ const wz = -d/2 + (i+0.5)*d/nD; for (const s of [-1,1]) P.push([geoBox(0.08, 1.15, 1.0, s*(w/2+0.02), wy, wz), winC]); }
    }
  }
  if (o.door !== false) P.push([geoBox(1.1, 2.0, 0.1, w*0.2, base+1.0, d/2+0.04), o.doorC || [0.32,0.22,0.15]]);
  const top = base + h;
  if (o.roof === 'gable'){ const g = gableRoof(w, d, o.rh || Math.min(w, d)*0.45); g.translate(0, top, 0); P.push([g, o.roofCol]); if (o.chimney) P.push([geoBox(0.7, 1.8, 0.7, w*0.25, top + (o.rh || Math.min(w,d)*0.45)*0.6, d*0.15), shade(o.roofCol, 0.8)]); }
  else if (o.roof === 'hip' || o.roof === 'thatch'){ const g = hipRoof(o.roof === 'thatch' ? w*1.2 : w, o.roof === 'thatch' ? d*1.2 : d, o.rh || Math.min(w, d)*0.5); g.translate(0, top, 0); P.push([g, o.roofCol]); }
  else { P.push([geoBox(w+0.2, 0.25, d+0.2, 0, top+0.12, 0), shade(wall, 0.85)]); if (o.parapet){ for (const s of [-1,1]){ P.push([geoBox(w+0.2, 0.6, 0.25, 0, top+0.5, s*(d/2)), shade(wall, 0.9)]); P.push([geoBox(0.25, 0.6, d+0.2, s*(w/2), top+0.5, 0), shade(wall, 0.9)]); } } }
  return {P, top:top + (o.roof === 'flat' || !o.roof ? 0.6 : (o.rh || Math.min(w, d)*0.45))};
}
function rubbleMesh(hb){
  const P = [], r = seeded(hb.id*31 + 7), c = shade(hb.wall, 0.75), rc = shade(hb.roofCol || hb.wall, 0.7);
  for (let i=0;i<14;i++){
    const s = 0.5 + r()*1.6, g = new THREE.BoxGeometry(s*(1+r()), s*0.5, s); g.rotateX((r()-0.5)*0.8); g.rotateY(r()*3); g.rotateZ((r()-0.5)*0.8);
    g.translate((r()-0.5)*hb.w*0.9, s*0.2 + r()*0.4, (r()-0.5)*hb.d*0.9); P.push([g, i%3 ? c : rc]);
  }
  for (let i=0;i<3;i++){ const g = new THREE.BoxGeometry(hb.w*(0.3+r()*0.4), 0.9+r()*1.4, 0.3); g.translate((r()-0.5)*hb.w*0.6, 0.6, (i-1)*hb.d*0.4); P.push([g, c]); }
  const m = new THREE.Mesh(mergeColored(P), MAT_V); m.position.set(hb.x, hb.y0, hb.z); m.castShadow = true; m.receiveShadow = true;
  return m;
}
function addHouse(ctx, o){
  // o.x, o.z, o.w, o.d, o.h, o.ry (0 / PI/2), o.brk:{hp, ram}
  const rot = o.ry ? Math.PI/2 : 0, W = rot ? o.d : o.w, D = rot ? o.w : o.d;
  const hs = [Hgt(o.x-W/2,o.z-D/2), Hgt(o.x+W/2,o.z-D/2), Hgt(o.x-W/2,o.z+D/2), Hgt(o.x+W/2,o.z+D/2), Hgt(o.x, o.z)];
  const lo = Math.min(...hs), hi = Math.max(...hs); if (hi - lo > (o.maxSlope || 4)) return null;
  const y0 = lo - 0.5, extra = hi - lo;
  const {P, top} = houseParts(Object.assign({}, o, {h:o.h + extra}));
  const box = {min:new V3(o.x-W/2, y0, o.z-D/2), max:new V3(o.x+W/2, y0+top, o.z+D/2)};
  if (o.brk){
    if (rot) P.forEach(p => p[0].rotateY(rot));
    const mesh = new THREE.Mesh(mergeColored(P), MAT_V); mesh.position.set(o.x, y0, o.z); mesh.castShadow = true; mesh.receiveShadow = true; ctx.S.add(mesh);
    box.brk = {hp:o.brk.hp, ram:o.brk.ram, mesh, x:o.x, z:o.z, y0, w:W, d:D, wall:o.wall, roofCol:o.roofCol, dead:false};
    box.brk.id = B.objs.length; B.objs.push({kind:'house', box});
  } else {
    for (const p of P){ if (rot) p[0].rotateY(rot); p[0].translate(o.x, y0, o.z); ctx.stat.push(p); }
  }
  B.boxes.push(box);
  ctx.clear.push([o.x, o.z, Math.max(W, D)*0.6 + 3]);
  return box;
}
function hitHouse(b, dmg){ const h = b.brk; if (!h || h.dead) return; if (h.veh){ damageVehicle(b, dmg); return; } h.hp -= dmg; if (h.hp <= 0) collapseHouse(b, true); }
function collapseHouse(b, sync){
  const h = b.brk; if (!h || h.dead) return;
  if (h.veh){ wreckVehicle(b, sync); return; }
  h.dead = true; B.scene.remove(h.mesh); h.mesh.geometry.dispose();
  const i = B.boxes.indexOf(b); if (i >= 0) B.boxes.splice(i, 1);
  B.scene.add(rubbleMesh(h));
  const c = new V3(h.x, h.y0 + 2, h.z);
  for (let k=0;k<14;k++) puff(c.clone().add(new V3((Math.random()-0.5)*h.w, Math.random()*2, (Math.random()-0.5)*h.d)), {color:0x9a8e78, size:1.6+Math.random()*1.5, grow:3, life:3+Math.random()*2, op:0.6, vel:new V3((Math.random()-0.5)*3, 1.5+Math.random()*2, (Math.random()-0.5)*3), drag:0.6});
  boom(volAt(c)*0.55, 260, 1.4);
  if (sync && B.mp) mpDestroyed(h.id);
}
function knockObj(o, fx, fz, sync){
  if (o.fallen) return;
  const l = Math.hypot(fx, fz) || 1;
  o.fallen = true; o.fx = fx/l; o.fz = fz/l; o.fall = 0; B.falling.push(o);
  if (o.kind !== 'tree') puff(new V3(o.x, o.y + 0.8, o.z), {color:0x8f8470, size:0.9, grow:2.2, life:1.4, op:0.5, vel:new V3(0, 1, 0), drag:0.6});
  if (sync !== false && B.mp) mpDestroyed(o.id);
}
function fellTree(tr, fx, fz){ knockObj(tr, fx, fz); }
function knockAround(p, rad){
  gridAround(p.x, p.z, rad + 1.5, o => {
    const dx = o.x - p.x, dz = o.z - p.z, d = Math.hypot(dx, dz);
    if (d - o.r < rad && p.y < o.y + o.h*o.s + 1) knockObj(o, dx || 0.1, dz);
  });
  for (const b of B.boxes){ if (!b.brk || b.brk.dead) continue; const cx = clamp(p.x, b.min.x, b.max.x), cz = clamp(p.z, b.min.z, b.max.z); if (Math.hypot(p.x-cx, p.z-cz) < rad*0.6) hitHouse(b, rad*12); }
}
function shellProps(s, dir, len){
  // střela cestou srazí stromy, sloupy, ploty a kadibudky (a letí dál)
  if (B.sea || !B.treeGrid) return;
  const ex = s.pos.x + dir.x*len, ez = s.pos.z + dir.z*len, hz = Math.hypot(dir.x, dir.z);
  if (hz < 1e-3) return;
  const mx = (s.pos.x + ex)/2, mz = (s.pos.z + ez)/2;
  gridAround(mx, mz, len*hz/2 + 2, o => {
    const ox = o.x - s.pos.x, oz = o.z - s.pos.z;
    let t = (ox*dir.x + oz*dir.z)/(hz*hz); t = clamp(t, 0, len);
    const px = s.pos.x + dir.x*t, pz = s.pos.z + dir.z*t, py = s.pos.y + dir.y*t;
    if (Math.hypot(o.x - px, o.z - pz) < o.r + 0.15 && py > o.y - 0.3 && py < o.y + o.h*o.s) knockObj(o, dir.x, dir.z);
  });
}
function propsTouch(T){
  // vzdálené tanky také lámou stromy a ploty
  if (B.sea || Math.abs(T.speed) < 1) return;
  const R = T.radius*0.85;
  gridAround(T.pos.x, T.pos.z, R + 2, o => { const dx = T.pos.x-o.x, dz = T.pos.z-o.z, d = Math.hypot(dx, dz); if (d < R*0.75 + o.r) knockObj(o, -dx/(d||1), -dz/(d||1), false); });
}
const fallQ = new THREE.Quaternion(), yawQ = new THREE.Quaternion(), fallAx = new V3(), yAx = new V3(0,1,0);
function updateFalling(dt){
  const dummy = updateFalling.d || (updateFalling.d = new THREE.Object3D());
  for (let i=B.falling.length-1;i>=0;i--){
    const o = B.falling[i], mx = o.maxF || 1.45;
    o.fall = Math.min(mx, o.fall + dt*(0.5 + o.fall*2.6)*(o.kind === 'tree' ? 1 : 1.6));
    dummy.position.set(o.x, o.y, o.z);
    fallAx.set(o.fz, 0, -o.fx).normalize(); fallQ.setFromAxisAngle(fallAx, o.fall); yawQ.setFromAxisAngle(yAx, o.ry || 0);
    dummy.quaternion.copy(fallQ).multiply(yawQ);
    dummy.scale.setScalar(o.s); dummy.updateMatrix();
    o.inst.setMatrixAt(o.idx, dummy.matrix); o.inst.instanceMatrix.needsUpdate = true;
    if (o.fall >= mx) B.falling.splice(i,1);
  }
}
function fenceLine(ctx, x1, z1, x2, z2, kind, gapAt){
  const L = Math.hypot(x2-x1, z2-z1), n = Math.max(1, Math.round(L/3)), ry = -Math.atan2(z2-z1, x2-x1);
  for (let i=0;i<n;i++){ if (gapAt != null && Math.abs(i - gapAt*n) < 0.75) continue; const t = (i+0.5)/n; ctx.prop(kind, x1+(x2-x1)*t, z1+(z2-z1)*t, ry, L/n/3); }
}
function fenceRect(ctx, x, z, w, d, kind, openSide){
  const x0 = x-w/2, x1 = x+w/2, z0 = z-d/2, z1 = z+d/2;
  if (openSide !== 'n') fenceLine(ctx, x0, z0, x1, z0, kind, 0.5); if (openSide !== 's') fenceLine(ctx, x0, z1, x1, z1, kind, 0.5);
  if (openSide !== 'w') fenceLine(ctx, x0, z0, x0, z1, kind); if (openSide !== 'e') fenceLine(ctx, x1, z0, x1, z1, kind);
}
const lampOK = (x, z) => spawnW(x, z) < 0.15 && capW(x, z) < 0.12 && Math.max(Math.abs(x), Math.abs(z)) < 370 && !B.boxes.some(b => x > b.min.x-1 && x < b.max.x+1 && z > b.min.z-1 && z < b.max.z+1);
const freeAt = (ctx, x, z, r) => spawnW(x, z) < 0.15 && capW(x, z) < 0.12 && !ctx.clear.some(c => Math.hypot(x-c[0], z-c[1]) < c[2] + r) && Math.max(Math.abs(x), Math.abs(z)) < 370;

/* ---- vozidla na silnicích (dají se zničit) ---- */
const VEH_DEF = {
  car:     {w:1.8, l:4.2, h:1.5, hp:50,  ram:6},
  van:     {w:2.0, l:4.9, h:2.2, hp:80,  ram:10},
  truck:   {w:2.4, l:7.4, h:3.0, hp:130, ram:18},
  bus:     {w:2.5, l:10.5, h:3.0, hp:170, ram:24},
  tractor: {w:1.9, l:3.4, h:2.4, hp:70,  ram:10},
  jeep:    {w:1.8, l:3.8, h:1.8, hp:60,  ram:7}
};
const VEH_COL = [[0.86,0.86,0.84],[0.62,0.63,0.65],[0.09,0.09,0.1],[0.12,0.2,0.42],[0.62,0.08,0.07],[0.13,0.28,0.18],[0.34,0.35,0.37],[0.72,0.66,0.52],[0.2,0.4,0.62],[0.45,0.08,0.12],[0.85,0.55,0.1],[0.9,0.9,0.9]];
const MAT_CAR = new THREE.MeshStandardMaterial({vertexColors:true, roughness:0.38, metalness:0.35});
const MAT_CAR_DMG = new THREE.MeshStandardMaterial({vertexColors:true, roughness:0.85, metalness:0.15, color:0x9a9488});
const MAT_CAR_CRUSH = new THREE.MeshStandardMaterial({vertexColors:true, roughness:0.9, metalness:0.15, color:0x77736c});
const MAT_WRECK = new THREE.MeshStandardMaterial({color:0x262320, roughness:0.97, metalness:0.25});
const MAT_WRECK_RUST = new THREE.MeshStandardMaterial({color:0x4a3022, roughness:1, metalness:0.1});
function wheelGeo(r, x, y, z, wdt){ const g = new THREE.CylinderGeometry(r, r, wdt || 0.3, 14); g.rotateZ(Math.PI/2); g.translate(x, y, z); return g; }
// profil karoserie (z = délka, y = výška) vytažený do šířky
function profGeo(pts, width, bv){
  bv = bv || 0; const sh = new THREE.Shape();
  pts.forEach(([a, b], i) => i ? sh.lineTo(a, b) : sh.moveTo(a, b));
  const g = new THREE.ExtrudeGeometry(sh, {depth:Math.max(0.02, width - 2*bv), bevelEnabled:bv > 0, bevelThickness:bv, bevelSize:bv, bevelSegments:2, curveSegments:3});
  g.translate(0, 0, -Math.max(0.02, width - 2*bv)/2); g.rotateY(-Math.PI/2); return g;
}
function beamGeo(x, y0, z0, y1, z1, t){ const len = Math.hypot(y1-y0, z1-z0), g = new THREE.BoxGeometry(t, t, len); g.rotateX(-Math.atan2(y1-y0, z1-z0)); g.translate(x, (y0+y1)/2, (z0+z1)/2); return g; }
const CAR_STYLES = {
  sedan:  {L:4.5, W:1.78, clr:0.3, hood:0.82, belt:0.95, ws:0.9,  rf:0.18, rr:-0.95, rt:-1.55, trunk:0.93, roof:1.43, bv:0.06, wr:0.33, wb:1.38},
  hatch:  {L:4.0, W:1.72, clr:0.3, hood:0.8,  belt:0.95, ws:0.75, rf:0.05, rr:-1.6,  rt:-1.9,  trunk:0.96, roof:1.45, bv:0.06, wr:0.31, wb:1.25},
  combi:  {L:4.6, W:1.78, clr:0.3, hood:0.82, belt:0.96, ws:0.95, rf:0.25, rr:-2.05, rt:-2.25, trunk:0.98, roof:1.45, bv:0.06, wr:0.33, wb:1.42},
  suv:    {L:4.6, W:1.88, clr:0.42, hood:1.05, belt:1.15, ws:1.0, rf:0.3, rr:-1.95, rt:-2.2, trunk:1.15, roof:1.75, bv:0.08, wr:0.4, wb:1.4},
  old:    {L:4.2, W:1.62, clr:0.3, hood:0.84, belt:0.9,  ws:0.85, rf:0.3,  rr:-0.75, rt:-1.2,  trunk:0.88, roof:1.38, bv:0.02, wr:0.3, wb:1.2},
  mini:   {L:3.5, W:1.62, clr:0.28, hood:0.78, belt:0.92, ws:0.65, rf:0.0, rr:-1.4, rt:-1.68, trunk:0.92, roof:1.45, bv:0.06, wr:0.29, wb:1.12}
};
const CAR_STYLE_KEYS = ['sedan','sedan','hatch','hatch','combi','combi','suv','old','old','mini'];
function carWheels(P, xs, zs, r, w, rimCol){
  const tyre = [0.07,0.07,0.075], rim = rimCol || [0.72,0.73,0.75], well = [0.04,0.04,0.045];
  for (const z of zs) for (const s of [-1,1]){
    P.push([wheelGeo(r + 0.07, s*(xs - 0.12), r, z, 0.36), well, 1]);
    P.push([wheelGeo(r, s*xs, r, z, w), tyre, 1]);
    P.push([wheelGeo(r*0.62, s*(xs + w/2 + 0.004), r, z, 0.03), rim]);
    P.push([wheelGeo(r*0.18, s*(xs + w/2 + 0.02), r, z, 0.03), shade(rim, 0.6)]);
  }
}
function carParts(col, sk){
  const S = CAR_STYLES[sk] || CAR_STYLES.sedan, P = [], L = S.L, W = S.W, h = L/2, c = S.clr;
  const glass = [0.07,0.1,0.13], trim = [0.12,0.12,0.13], chrome = [0.75,0.75,0.74], light = [1,0.97,0.86], red = [0.72,0.05,0.05], amber = [0.95,0.55,0.1], plate = [0.92,0.92,0.9];
  const body = [[-h, c],[h, c],[h+0.03, c+0.3],[h-0.12, S.hood],[S.ws, S.belt],[S.rt, S.belt+0.02],[-h+0.06, S.trunk],[-h-0.02, c+0.28]];
  P.push([profGeo(body, W, S.bv), col]);
  const gw = W - 0.14;
  P.push([profGeo([[S.ws-0.02, S.belt-0.03],[S.rf, S.roof-0.02],[S.rr, S.roof-0.02],[S.rt+0.02, S.belt]], gw, 0.02), glass]);
  P.push([profGeo([[S.rf+0.04, S.roof-0.05],[S.rr-0.03, S.roof-0.05],[S.rr, S.roof+0.02],[S.rf, S.roof+0.02]], gw + 0.02, 0.02), col]);
  const bz = (S.rf + S.rr)/2 + 0.1;
  for (const s of [-1,1]){
    const x = s*(gw/2 + 0.01);
    P.push([beamGeo(x, S.belt, S.ws, S.roof, S.rf, 0.07), col]);
    P.push([beamGeo(x, S.belt, S.rt + 0.04, S.roof, S.rr, 0.09), col]);
    P.push([geoBox(0.07, S.roof - S.belt, 0.09, x, (S.roof + S.belt)/2, bz), col]);
    // dveře, kliky, zrcátka, lišta
    P.push([geoBox(0.012, S.belt - c - 0.12, 0.012, s*(W/2 + 0.004), (S.belt + c)/2 + 0.04, S.ws - 0.05), trim]);
    P.push([geoBox(0.012, S.belt - c - 0.12, 0.012, s*(W/2 + 0.004), (S.belt + c)/2 + 0.04, bz), trim]);
    if (sk !== 'mini' && sk !== 'hatch') P.push([geoBox(0.012, S.belt - c - 0.12, 0.012, s*(W/2 + 0.004), (S.belt + c)/2 + 0.04, S.rt + 0.25), trim]);
    P.push([geoBox(0.02, 0.035, 0.16, s*(W/2 + 0.012), S.belt - 0.12, bz - 0.25), chrome]);
    P.push([geoBox(0.02, 0.035, 0.16, s*(W/2 + 0.012), S.belt - 0.12, S.ws - 0.3), chrome]);
    P.push([geoBox(0.16, 0.1, 0.05, s*(W/2 + 0.08), S.belt + 0.08, S.ws - 0.08), sk === 'old' ? chrome : col]);
    P.push([geoBox(0.02, 0.1, L - 1.6, s*(W/2 + 0.006), c + 0.08, 0), trim]);
    // světla
    P.push([geoBox(0.36, 0.11, 0.05, s*(W/2 - 0.3), c + 0.4, h + 0.02), light]);
    P.push([geoBox(0.1, 0.06, 0.05, s*(W/2 - 0.08), c + 0.4, h + 0.01), amber]);
    P.push([geoBox(0.34, 0.12, 0.05, s*(W/2 - 0.26), S.trunk - 0.16, -h - 0.04), red]);
  }
  P.push([geoBox(W - 1.0, 0.12, 0.04, 0, c + 0.38, h + 0.025), sk === 'old' ? chrome : trim]);
  P.push([geoBox(W + 0.04, 0.14, 0.14, 0, c + 0.12, h + 0.04), sk === 'old' ? chrome : trim]);
  P.push([geoBox(W + 0.04, 0.14, 0.14, 0, c + 0.12, -h - 0.04), sk === 'old' ? chrome : trim]);
  P.push([geoBox(0.52, 0.12, 0.02, 0, c + 0.14, h + 0.12), plate]);
  P.push([geoBox(0.52, 0.12, 0.02, 0, c + 0.32, -h - 0.04), plate]);
  P.push([geoBox(0.36, 0.08, 0.02, 0, c + 0.14, h + 0.125), [0.15,0.25,0.6]]);
  carWheels(P, W/2 - 0.08, [S.wb, -S.wb], S.wr, 0.22, sk === 'old' ? [0.8,0.8,0.78] : null);
  return {P, L, W, H:S.roof + 0.05};
}
function vehParts(type, col, r){
  r = r || Math.random;
  const P = [], dark = [0.1,0.11,0.12], glass = [0.07,0.1,0.13], tyre = [0.07,0.07,0.075], chrome = [0.72,0.72,0.7], light = [1,0.97,0.86], red = [0.72,0.05,0.05];
  const lights = (w, y, zf, zr) => { for (const s of [-1,1]){ P.push([geoBox(0.3, 0.18, 0.05, s*(w/2 - 0.25), y, zf), light]); if (zr != null) P.push([geoBox(0.2, 0.25, 0.05, s*(w/2 - 0.15), y, zr), red]); } };
  if (type === 'car') return carParts(col, CAR_STYLE_KEYS[Math.floor(r()*CAR_STYLE_KEYS.length)]).P;
  if (type === 'van'){
    P.push([profGeo([[-2.45,0.38],[2.45,0.38],[2.5,0.72],[2.32,1.12],[1.45,2.05],[1.2,2.18],[-2.45,2.2]], 2.0, 0.07), col]);
    P.push([profGeo([[2.3,1.16],[1.47,2.02],[1.42,2.0],[2.24,1.14]], 1.86, 0.03), glass]);
    for (const s of [-1,1]){ P.push([geoBox(0.03, 0.55, 0.85, s*1.075, 1.62, 1.55), glass]); P.push([geoBox(0.012, 1.4, 0.012, s*1.074, 1.2, 1.0), dark]); P.push([geoBox(0.012, 1.4, 0.012, s*1.074, 1.2, -0.9), dark]); P.push([geoBox(0.16, 0.12, 0.05, s*1.14, 1.55, 1.95), dark]); }
    P.push([geoBox(0.02, 1.6, 0.012, 0, 1.25, -2.53), dark]);
    for (const s of [-1,1]) P.push([geoBox(0.5, 0.45, 0.03, s*0.5, 1.75, -2.53), glass]);
    P.push([geoBox(2.06, 0.18, 0.16, 0, 0.5, 2.55), dark]); P.push([geoBox(2.06, 0.18, 0.16, 0, 0.5, -2.53), dark]);
    P.push([geoBox(1.0, 0.25, 0.04, 0, 0.9, 2.5), dark]); P.push([geoBox(0.52, 0.12, 0.02, 0, 0.55, 2.64), [0.92,0.92,0.9]]);
    lights(2.0, 0.95, 2.5, -2.5);
    carWheels(P, 0.93, [1.65, -1.6], 0.38, 0.24);
  } else if (type === 'truck'){
    const cab = col, box = r() < 0.5 ? [0.62,0.6,0.55] : r() < 0.5 ? [0.3,0.38,0.24] : [0.15,0.3,0.55];
    P.push([profGeo([[1.6,0.95],[3.6,0.95],[3.68,1.6],[3.55,2.85],[3.2,3.05],[1.6,3.05]], 2.4, 0.08), cab]);
    P.push([geoBox(2.2, 0.85, 0.06, 0, 2.3, 3.62), glass]);
    for (const s of [-1,1]){ P.push([geoBox(0.04, 0.7, 0.9, s*1.21, 2.35, 2.9), glass]); P.push([geoBox(0.08, 0.5, 0.06, s*1.32, 2.4, 3.55), dark]); P.push([geoBox(0.6, 0.45, 0.8, s*0.8, 0.95, 0.6), [0.5,0.5,0.5]]); }
    P.push([geoBox(1.6, 0.7, 0.05, 0, 1.45, 3.68), dark]); P.push([geoBox(2.5, 0.3, 0.2, 0, 0.85, 3.7), [0.3,0.3,0.3]]);
    if (r() < 0.5){ P.push([geoBox(2.46, 2.5, 5.0, 0, 2.25, -1.25), box]); for (let i=0;i<6;i++) P.push([geoBox(2.48, 0.05, 0.06, 0, 1.15 + i*0.45, 1.27), shade(box, 0.75)]); }
    else { P.push([geoBox(2.46, 0.6, 5.0, 0, 1.3, -1.25), shade(box, 0.85)]); P.push([profGeo([[-3.75,1.6],[1.25,1.6],[1.25,3.0],[1.0,3.4],[-3.5,3.4],[-3.75,3.0]], 2.44, 0.05), box]); }
    P.push([geoBox(2.0, 0.3, 7.4, 0, 0.75, 0), dark]);
    lights(2.4, 1.15, 3.71, -3.78);
    carWheels(P, 1.08, [2.75], 0.52, 0.32); carWheels(P, 1.08, [-0.9, -2.3], 0.52, 0.5);
  } else if (type === 'bus'){
    P.push([profGeo([[-5.25,0.45],[5.25,0.45],[5.3,1.0],[5.2,3.0],[5.0,3.15],[-5.15,3.15],[-5.28,2.95]], 2.5, 0.08), col]);
    P.push([geoBox(2.52, 1.05, 9.6, 0, 2.25, -0.25), glass]);
    for (let i=0;i<9;i++) for (const s of [-1,1]) P.push([geoBox(0.03, 1.05, 0.1, s*1.27, 2.25, -4.9 + i*1.15), col]);
    P.push([geoBox(2.3, 1.5, 0.06, 0, 2.15, 5.29), glass]); P.push([geoBox(1.8, 0.28, 0.06, 0, 2.98, 5.27), [0.08,0.08,0.06]]); P.push([geoBox(1.2, 0.14, 0.07, 0, 2.98, 5.28), [1,0.6,0.1]]);
    for (const z of [4.2, 0.2]) P.push([geoBox(0.04, 2.3, 1.2, 1.26, 1.65, z), glass]);
    P.push([geoBox(2.54, 0.35, 10.56, 0, 0.62, 0), [0.25,0.25,0.26]]);
    P.push([geoBox(2.54, 0.12, 10.56, 0, 1.25, 0), shade(col, 0.7)]);
    lights(2.5, 0.95, 5.32, -5.3);
    carWheels(P, 1.12, [3.7, -2.6], 0.5, 0.32);
  } else if (type === 'tractor'){
    P.push([profGeo([[-0.2,0.85],[1.75,0.85],[1.8,1.4],[1.6,1.55],[-0.2,1.6]], 1.0, 0.04), col]); P.push([geoBox(1.3, 0.25, 1.4, 0, 1.0, -0.8), dark]);
    for (const [x, z] of [[-0.55,-0.25],[0.55,-0.25],[-0.55,-1.45],[0.55,-1.45]]) P.push([geoBox(0.07, 1.3, 0.07, x, 1.75, z), dark]);
    for (const s of [-1,1]) P.push([geoBox(0.02, 0.9, 1.05, s*0.56, 1.85, -0.85), glass]);
    P.push([geoBox(1.08, 0.9, 0.02, 0, 1.85, -0.24), glass]);
    P.push([geoBox(1.3, 0.08, 1.4, 0, 2.42, -0.85), col]); P.push([geoCyl(0.06, 0.06, 1.0, 0.3, 2.0, 1.3, 8), dark]);
    P.push([geoBox(0.8, 0.5, 0.04, 0, 1.15, 1.79), dark]); for (const s of [-1,1]) P.push([geoBox(0.18, 0.12, 0.05, s*0.35, 1.45, 1.78), light]);
    for (const [r0, x, z, w] of [[0.8, 0.9, -0.9, 0.45], [0.45, 0.75, 1.2, 0.28]]) for (const s of [-1,1]){ P.push([wheelGeo(r0, s*x, r0, z, w), tyre, 1]); P.push([wheelGeo(r0*0.55, s*(x + w/2 + 0.005), r0, z, 0.03), [0.85,0.7,0.15]]); }
    for (const s of [-1,1]) P.push([geoBox(0.5, 0.06, 1.0, s*0.9, 1.7, -0.9), col]);
  } else if (type === 'jeep'){
    P.push([profGeo([[-1.9,0.45],[1.9,0.45],[1.95,0.95],[1.8,1.2],[0.7,1.25],[-1.9,1.25]], 1.8, 0.05), col]);
    P.push([geoBox(1.7, 0.5, 0.05, 0, 1.5, 0.68), glass]); P.push([geoBox(1.74, 0.06, 0.08, 0, 1.76, 0.68), col]);
    for (const s of [-1,1]) P.push([geoBox(0.07, 0.75, 0.07, s*0.82, 1.6, -0.6), dark]);
    P.push([profGeo([[-1.85,1.6],[0.6,1.6],[0.66,1.98],[-1.8,2.0]], 1.76, 0.03), shade(col, 0.75)]);
    P.push([wheelGeo(0.36, 0, 1.0, -2.0, 0.28), tyre, 1]);
    P.push([geoBox(1.0, 0.35, 0.04, 0, 0.95, 1.96), dark]); lights(1.8, 1.0, 1.96, -1.92);
    P.push([geoBox(1.86, 0.15, 0.15, 0, 0.55, 1.98), dark]);
    carWheels(P, 0.8, [1.25, -1.25], 0.4, 0.28, [0.35,0.38,0.3]);
  }
  return P;
}
function vehMeshes(P, ry, x, y, z){
  const g = new THREE.Group(), lac = [], mat = [];
  P.forEach(p => { p[0].rotateY(ry); (p[2] ? mat : lac).push(p); });
  if (lac.length){ const m = new THREE.Mesh(mergeColored(lac), MAT_CAR); m.castShadow = true; m.receiveShadow = true; g.add(m); }
  if (mat.length){ const m = new THREE.Mesh(mergeColored(mat), MAT_V); m.castShadow = true; m.receiveShadow = true; g.add(m); }
  g.position.set(x, y, z); return g;
}
function addVehicle(ctx, type, x, z, ry, wreck){
  const D = VEH_DEF[type]; if (!D) return null;
  if (!freeAt(ctx, x, z, 2) || B.boxes.some(b => x > b.min.x-1.5 && x < b.max.x+1.5 && z > b.min.z-1.5 && z < b.max.z+1.5)) return null;
  const col = VEH_COL[Math.floor(ctx.r()*VEH_COL.length)], y = Hgt(x, z) - 0.03;
  const bcol = type === 'bus' ? (ctx.r() < 0.5 ? [0.85,0.62,0.12] : [0.75,0.1,0.1]) : type === 'tractor' ? (ctx.r() < 0.5 ? [0.2,0.45,0.2] : [0.7,0.15,0.1]) : type === 'jeep' ? [0.38,0.4,0.27] : col;
  const P = vehParts(type, bcol, ctx.r);
  if (wreck){ const rust = ctx.r() < 0.5; for (const p of P){ const c = p[1], k = (c[0] + c[1] + c[2])/3; p[1] = rust ? [0.2 + k*0.25, 0.12 + k*0.12, 0.08 + k*0.08] : [0.1 + k*0.15, 0.095 + k*0.14, 0.09 + k*0.13]; p[2] = 1; p[0].scale(1, 0.9, 1); } }
  const mesh = vehMeshes(P, ry, x, y - (wreck ? 0.1 : 0), z); ctx.S.add(mesh);
  if (wreck){ mesh.rotation.z = (ctx.r()-0.5)*0.1; }
  const c = Math.abs(Math.cos(ry)), sn = Math.abs(Math.sin(ry)), ex = c*D.w/2 + sn*D.l/2, ez = sn*D.w/2 + c*D.l/2;
  const box = {min:new V3(x-ex, y-0.3, z-ez), max:new V3(x+ex, y+D.h, z+ez)};
  box.brk = {hp:wreck ? 25 : D.hp, hp0:D.hp, hurt:!!wreck, ram:D.ram, mesh, veh:true, type, col:bcol, ry, x, z, y0:y, w:ex*2, d:ez*2, vw:D.w, vl:D.l, vh:D.h, wall:[0.3,0.3,0.3], dead:false};
  box.brk.id = B.objs.length; B.objs.push({kind:'veh', box});
  B.boxes.push(box); ctx.clear.push([x, z, Math.max(ex, ez) + 1]);
  return box;
}
function setVehMat(h, m){ h.mesh.traverse(o => { if (o.isMesh) o.material = m; }); }
function damageVehicle(b, dmg){
  const h = b.brk; if (!h || h.dead) return;
  h.hp -= dmg;
  if (h.hp <= 0){ wreckVehicle(b, true); return; }
  const c = new V3(h.x, h.y0 + h.vh*0.6, h.z);
  for (let i=0;i<4;i++) puff(c.clone().add(new V3((Math.random()-0.5)*h.vw, 0.2, (Math.random()-0.5)*h.vw)), {color:0xbfd4dc, size:0.12, grow:0.3, life:0.8, op:0.9, vel:new V3((Math.random()-0.5)*5, 2 + Math.random()*3, (Math.random()-0.5)*5), drag:0.6});
  if (!h.hurt && h.hp < h.hp0*0.65){
    h.hurt = true; setVehMat(h, MAT_CAR_DMG);
    h.mesh.rotation.z = (Math.random()-0.5)*0.06; h.mesh.rotation.x = (Math.random()-0.5)*0.04; h.mesh.position.y -= 0.06;
    const f = new V3(h.x + Math.sin(h.ry)*h.vl*0.32, h.y0 + h.vh*0.55, h.z + Math.cos(h.ry)*h.vl*0.32);
    (B.burning = B.burning || []).push({p:f, until:B.time + 45, t:0, smoke:true});
  }
}
function crushVehicle(b, T, sync){
  const h = b.brk; if (!h || h.dead) return;
  if (h.type === 'bus' || h.type === 'truck'){ wreckVehicle(b, sync); return; }
  h.dead = true; h.crushed = true;
  const i = B.boxes.indexOf(b); if (i >= 0) B.boxes.splice(i, 1);
  setVehMat(h, MAT_CAR_CRUSH);
  h.mesh.scale.y = 0.34 + Math.random()*0.08; h.mesh.position.y -= 0.05;
  h.mesh.rotation.z = (Math.random()-0.5)*0.12; h.mesh.rotation.x = (Math.random()-0.5)*0.08;
  const c = new V3(h.x, h.y0 + 0.6, h.z);
  for (let k=0;k<10;k++) puff(c.clone(), {color:0xbfd4dc, size:0.1, grow:0.2, life:0.9, op:0.9, vel:new V3((Math.random()-0.5)*7, 1 + Math.random()*3, (Math.random()-0.5)*7), drag:0.5});
  puff(c.clone(), {color:0x6e6656, size:1.2, grow:2, life:1.5, op:0.45, vel:new V3(0, 0.8, 0), drag:0.6});
  boom(volAt(c)*0.35, 90, 0.35);
  if (sync && B.mp) mpDestroyed(h.id);
}
function wreckVehicle(b, sync){
  const h = b.brk; if (!h || h.dead) return;
  h.dead = true;
  const i = B.boxes.indexOf(b); if (i >= 0) B.boxes.splice(i, 1);
  const big = h.type === 'bus' || h.type === 'truck';
  setVehMat(h, Math.random() < 0.3 ? MAT_WRECK_RUST : MAT_WRECK);
  // těžiště doprostřed, ať se vrak otáčí kolem středu
  const hc = h.vh*0.45;
  h.mesh.children.forEach(m => { m.geometry = m.geometry.clone(); m.geometry.translate(0, -hc, 0); });
  h.mesh.position.y += hc; h.mesh.rotation.set(0, 0, 0); h.mesh.scale.y = 0.92;
  const c = new V3(h.x, h.y0 + 1.0, h.z);
  const src = B.lastImpact && B.lastImpact.distanceTo(c) < 8 ? B.lastImpact : c.clone().add(new V3(Math.random()-0.5, -1, Math.random()-0.5));
  const away = c.clone().sub(src); away.y = 0; if (away.lengthSq() < 0.01) away.set(Math.random()-0.5, 0, Math.random()-0.5); away.normalize();
  const lift = big ? 2.2 + Math.random()*1.5 : 5.5 + Math.random()*4, push = big ? 0.8 : 2 + Math.random()*2.5;
  const fwd = new V3(Math.sin(h.ry), 0, Math.cos(h.ry)), side = Math.sign(away.dot(new V3(Math.cos(h.ry), 0, -Math.sin(h.ry)))) || 1;
  const pick = Math.random(), roll = big ? (pick < 0.75 ? 0 : Math.PI/2) : (pick < 0.35 ? Math.PI : pick < 0.6 ? Math.PI/2 : pick < 0.8 ? 0 : Math.PI*2);
  const rest = roll === Math.PI/2 ? h.vw*0.5 : roll === Math.PI ? hc*0.8 : hc;
  (B.vwrecks = B.vwrecks || []).push({h, t:0, v:new V3(away.x*push, lift, away.z*push), axis:fwd, roll:-side*roll, yaw:(Math.random()-0.5)*(big ? 0.3 : 1.6), rest, pitch:(Math.random()-0.5)*0.5, bounced:false, done:false, tl:Math.max(0.4, (lift + Math.sqrt(lift*lift + 2*G*Math.max(0.1, h.mesh.position.y - Hgt(h.x, h.z) - rest)))/G)});
  // trosky: kola, dveře, kapota, sklo
  const DB = (B.vdebris = B.vdebris || []);
  const paint = new THREE.MeshStandardMaterial({color:new THREE.Color(h.col[0], h.col[1], h.col[2]), roughness:0.5, metalness:0.3});
  const nW = big ? 2 : 2 + Math.floor(Math.random()*3);
  for (let k=0;k<nW;k++){
    const r = big ? 0.5 : 0.32, g = new THREE.CylinderGeometry(r, r, big ? 0.32 : 0.22, 12); g.rotateZ(Math.PI/2);
    const m = new THREE.Mesh(g, MAT_WRECK); m.castShadow = true;
    const sx = (k%2 ? 1 : -1)*h.vw*0.5, sz = (k < 2 ? 1 : -1)*h.vl*0.3;
    m.position.set(h.x + Math.cos(h.ry)*sx + Math.sin(h.ry)*sz, h.y0 + r, h.z - Math.sin(h.ry)*sx + Math.cos(h.ry)*sz);
    m.rotation.y = h.ry; B.scene.add(m);
    const out = m.position.clone().sub(c); out.y = 0; out.normalize();
    DB.push({m, v:new V3(out.x*(4 + Math.random()*6) + away.x*3, 4 + Math.random()*7, out.z*(4 + Math.random()*6) + away.z*3), w:new V3((Math.random()-0.5)*14, (Math.random()-0.5)*6, (Math.random()-0.5)*14), r, t:0, rest:false});
  }
  const nP = big ? 3 : 2 + Math.floor(Math.random()*2);
  for (let k=0;k<nP;k++){
    const pw = 0.9 + Math.random()*0.5, pd = 0.6 + Math.random()*0.5, m = new THREE.Mesh(new THREE.BoxGeometry(pw, 0.05, pd), Math.random() < 0.6 ? paint : MAT_WRECK); m.castShadow = true;
    m.position.copy(c).add(new V3((Math.random()-0.5)*h.vw, 0.3, (Math.random()-0.5)*h.vl*0.6)); m.rotation.set(Math.random()*3, Math.random()*3, Math.random()*3); B.scene.add(m);
    DB.push({m, v:new V3(away.x*4 + (Math.random()-0.5)*9, 6 + Math.random()*8, away.z*4 + (Math.random()-0.5)*9), w:new V3((Math.random()-0.5)*16, (Math.random()-0.5)*16, (Math.random()-0.5)*16), r:0.04, t:0, rest:false, flat:true});
  }
  while (DB.length > 90){ const o = DB.shift(); B.scene.remove(o.m); }
  for (let k=0;k<16;k++) puff(c.clone(), {color:0xbfd4dc, size:0.12, grow:0.2, life:1.1, op:0.9, vel:new V3((Math.random()-0.5)*12, 2 + Math.random()*6, (Math.random()-0.5)*12), drag:0.5});
  explosion(c, big ? 120 : 80, 'tank');
  puff(c.clone().add(new V3(0, 0.8, 0)), {color:0xff9a3a, size:big ? 2.2 : 1.6, grow:1.1, life:0.35, op:0.9, add:true});
  for (let k=0;k<6;k++) puff(c.clone(), {color:0xff7a20, size:0.5 + Math.random()*0.5, grow:1.2, life:0.5 + Math.random()*0.3, op:0.8, add:true, vel:new V3((Math.random()-0.5)*6, 3 + Math.random()*4, (Math.random()-0.5)*6), drag:0.5});
  boom(volAt(c)*0.7, 160, 1.3);
  // spálená skvrna na zemi
  const sg = new THREE.CircleGeometry(big ? 4.5 : 3.2, 18); sg.rotateX(-Math.PI/2);
  const scorch = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({color:0x0f0e0c, transparent:true, opacity:0.55, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-3, polygonOffsetUnits:-3}));
  scorch.position.set(h.x, Hgt(h.x, h.z) + 0.05, h.z); B.scene.add(scorch);
  (B.burning = B.burning || []).push({h, p:c, until:B.time + 35 + Math.random()*20, t:0, big});
  // řetězová reakce: auta v okolí chytnou
  const hx = h.x, hz = h.z;
  setTimeout(() => { if (!B || B.over) return; for (const o of B.boxes.slice()){ const q = o.brk; if (!q || !q.veh || q.dead) continue; const d = Math.hypot(q.x - hx, q.z - hz); if (d < (big ? 9 : 6.5)) damageVehicle(o, 70*(1 - d/9)); } }, 350 + Math.random()*400);
  if (sync && B.mp) mpDestroyed(h.id);
}
const _wq = new THREE.Quaternion(), _wq2 = new THREE.Quaternion(), _wv = new V3();
function updateVehWrecks(dt){
  if (B.vwrecks) for (let i=B.vwrecks.length-1;i>=0;i--){
    const w = B.vwrecks[i], m = w.h.mesh;
    w.t += dt;
    w.v.y -= G*dt; m.position.addScaledVector(w.v, dt);
    const k = clamp(w.t/w.tl, 0, 1), e = k*k*(3 - 2*k);
    _wq.setFromAxisAngle(w.axis, w.roll*e); _wq2.setFromAxisAngle(_wv.set(0,1,0), w.yaw*e); _wq.multiply(_wq2);
    _wq2.setFromAxisAngle(_wv.set(Math.cos(w.h.ry), 0, -Math.sin(w.h.ry)), w.pitch*Math.sin(e*Math.PI)); _wq.multiply(_wq2);
    m.quaternion.copy(_wq);
    const gy = Hgt(m.position.x, m.position.z) + w.rest;
    if (m.position.y < gy && w.v.y < 0){
      m.position.y = gy;
      if (!w.bounced && Math.abs(w.v.y) > 2.5){ w.bounced = true; w.v.y = Math.abs(w.v.y)*0.22; w.v.x *= 0.45; w.v.z *= 0.45; puff(m.position.clone(), {color:0x6e6656, size:1.5, grow:2, life:1.4, op:0.45, vel:new V3(0, 0.6, 0), drag:0.6}); boom(volAt(m.position)*0.3, 110, 0.3); }
      else { m.quaternion.copy(_wq.setFromAxisAngle(w.axis, w.roll)).multiply(_wq2.setFromAxisAngle(_wv.set(0,1,0), w.yaw)); B.vwrecks.splice(i, 1); }
    }
    w.h.x = m.position.x; w.h.z = m.position.z;
  }
  if (B.vdebris) for (const o of B.vdebris){
    if (o.rest) continue;
    o.t += dt; o.v.y -= G*dt; o.m.position.addScaledVector(o.v, dt);
    o.m.rotation.x += o.w.x*dt; o.m.rotation.y += o.w.y*dt; o.m.rotation.z += o.w.z*dt;
    const gy = Hgt(o.m.position.x, o.m.position.z) + o.r;
    if (o.m.position.y < gy){
      o.m.position.y = gy; o.v.y = Math.abs(o.v.y)*0.3; o.v.x *= 0.55; o.v.z *= 0.55; o.w.multiplyScalar(0.5);
      if (o.v.length() < 1.2 || o.t > 6){ o.rest = true; if (o.flat){ o.m.rotation.x = (Math.random()-0.5)*0.2; o.m.rotation.z = (Math.random()-0.5)*0.2; } else { o.m.rotation.z = Math.PI/2 + (Math.random()-0.5)*0.2; o.m.rotation.x = 0; o.m.position.y = Hgt(o.m.position.x, o.m.position.z) + 0.11; } }
    }
  }
}
function updateBurning(dt){
  updateVehWrecks(dt);
  if (!B.burning) return;
  for (let i=B.burning.length-1;i>=0;i--){
    const f = B.burning[i];
    if (B.time > f.until){ B.burning.splice(i, 1); continue; }
    f.t -= dt; if (f.t > 0) continue; f.t = f.smoke ? 0.35 : 0.14;
    if (f.h){ f.p.set(f.h.mesh.position.x, f.h.mesh.position.y + 0.4, f.h.mesh.position.z); }
    if (f.p.distanceToSquared(B.cam.position) > 300*300) continue;
    if (f.smoke){ if (!(f.h && f.h.dead)) puff(f.p.clone(), {color:0x8a8780, size:0.4, grow:3, life:2.5, op:0.35, vel:new V3(0.5, 1.8, 0.3), drag:0.7}); continue; }
    const left = f.until - B.time, sz = f.big ? 1.5 : 1;
    if (left > 6){ for (let k=0;k<(f.big ? 2 : 1);k++) puff(f.p.clone().add(new V3((Math.random()-0.5)*1.6*sz, Math.random()*0.4, (Math.random()-0.5)*1.6*sz)), {color:Math.random() < 0.5 ? 0xff8a30 : 0xffb347, size:0.35*sz + Math.random()*0.25, grow:0.7, life:0.4 + Math.random()*0.25, op:0.85, add:true, vel:new V3(0, 2.6, 0)}); }
    puff(f.p.clone().add(new V3(0, 0.6, 0)), {color:0x1e1c19, size:0.6*sz, grow:3.2, life:4, op:left > 6 ? 0.5 : 0.28, vel:new V3(0.9, 3.2, 0.4), drag:0.72});
  }
}
function roadVehicles(ctx, fx, n, types, z0, z1){
  // fx(z) = x silnice; vozidla stojí u kraje silnice ve směru jízdy
  const r = ctx.r;
  for (let k=0;k<n*3 && n>0;k++){
    const z = z0 + r()*(z1 - z0), x = fx(z), d = (fx(z + 1) - fx(z - 1))/2, side = r() < 0.5 ? -1 : 1;
    const ry = Math.atan2(d, 1) + (side < 0 ? Math.PI : 0), px = x + Math.cos(Math.atan2(d, 1))*side*3.0, pz = z - Math.sin(Math.atan2(d, 1))*side*3.0;
    if (addVehicle(ctx, types[Math.floor(r()*types.length)], px, pz, ry)) n--;
  }
}

const CITY_FAC_COLS = ['#b8b2a6', '#a7a196', '#c4b9a2', '#9da3a6', '#b49a86', '#8f9690', '#c9b896', '#a9b2ad'];
function cityAreaOK(x0, z0, x1, z1, lim){
  const pts = [[x0,z0],[x1,z0],[x0,z1],[x1,z1],[(x0+x1)/2,(z0+z1)/2]];
  if (pts.some(([x, z]) => spawnW(x, z) > 0.45 || capW(x, z) > 0.3)) return false;
  return Math.max(Math.abs((x0+x1)/2), Math.abs((z0+z1)/2)) < 352 - (lim || 0);
}
function cityFac(ctx, x0, z0, x1, z1, h, col){
  const w = x1 - x0, d = z1 - z0; if (w < 3 || d < 3) return null;
  if (!cityAreaOK(x0, z0, x1, z1)) return null;
  const r = ctx.r, lx = (x0+x1)/2, lz = (z0+z1)/2, hh = Math.max(1, Math.round(h/3.2))*3.2 + 0.8;
  const y0 = Math.min(Hgt(x0,z0), Hgt(x1,z0), Hgt(x0,z1), Hgt(x1,z1), Hgt(lx,lz)) - 0.5;
  const g = new THREE.BoxGeometry(w, hh, d), uv = g.attributes.uv;
  for (let f=0; f<6; f++) for (let v=0; v<4; v++){ const i = f*4+v; if (f === 2 || f === 3){ uv.setXY(i, 0.02, 0.02); continue; } const fw = f < 2 ? d : w; uv.setXY(i, uv.getX(i)*Math.max(1, Math.round(fw/3.6)), uv.getY(i)*Math.max(1, Math.round(hh/3.2))); }
  g.translate(lx, y0 + hh/2, lz); ctx.fac(col || CITY_FAC_COLS[Math.floor(r()*CITY_FAC_COLS.length)], g);
  ctx.stat.push([geoBox(w+0.4, 0.5, d+0.4, lx, y0+hh+0.25, lz), [0.35,0.35,0.34]]);
  if (w > 8 && d > 8 && r() < 0.6) ctx.stat.push([geoBox(2.2, 1.6, 2.2, lx + (r()-0.5)*w*0.5, y0+hh+1.1, lz + (r()-0.5)*d*0.5), [0.6,0.6,0.58]]);
  if (w > 10 && d > 10 && r() < 0.3) ctx.stat.push([geoBox(Math.min(w, d)*0.35, 3.2, Math.min(w, d)*0.35, lx, y0+hh+1.6, lz), [0.55,0.55,0.53]]);
  const box = {min:new V3(x0, y0, z0), max:new V3(x1, y0+hh+0.5, z1)};
  B.boxes.push(box); ctx.clear.push([lx, lz, Math.min(w, d)*0.5 + 1]);
  return box;
}
function buildCityBlock(ctx, x0, z0, x1, z1){
  const r = ctx.r, W = x1 - x0, D = z1 - z0, cx = (x0+x1)/2, cz = (z0+z1)/2, fl = n => n*3.2;
  const shopCols = [[0.78,0.72,0.62],[0.62,0.68,0.72],[0.72,0.6,0.5],[0.8,0.8,0.76]];
  const shop = (x, z) => { if (cityAreaOK(x-5, z-5, x+5, z+5)) addHouse(ctx, {x, z, w:7 + r()*4, d:7 + r()*4, h:4.2, ry:r() < 0.5 ? Math.PI/2 : 0, wall:shopCols[Math.floor(r()*4)], roof:'flat', parapet:true, winC:[0.3,0.38,0.42], brk:{hp:240, ram:24}}); };
  const yard = (ax0, az0, ax1, az1) => {
    const n = 1 + Math.floor(r()*3);
    for (let q=0;q<n;q++) ctx.trees.push([ax0 + 3 + r()*(ax1-ax0-6), az0 + 3 + r()*(az1-az0-6), 1]);
    if (r() < 0.5) ctx.prop('crate', ax0 + 2 + r()*(ax1-ax0-4), az0 + 2 + r()*(az1-az0-4), r()*3);
    if (r() < 0.35){ const x = ax0 + 3, z = az0 + 3; ctx.prop('outhouse', x, z, 0, 'toi'); ctx.prop('outhouse', x + 1.5, z, 0, 'toi'); }
    if (r() < 0.45) addHouse(ctx, {x:(ax0+ax1)/2 + (r()-0.5)*4, z:(az0+az1)/2 + (r()-0.5)*4, w:5, d:6, h:3, wall:[0.62,0.6,0.56], roof:'flat', win:false, doorC:[0.3,0.32,0.34], brk:{hp:150, ram:14}});
  };
  const k = r();
  if (k < 0.46){
    // blok s nádvořím a průjezdy
    const t = 10 + r()*3, gate = 9, base = fl(4 + Math.floor(r()*4));
    const sides = ['n','s','w','e'], g1 = sides[Math.floor(r()*4)];
    const adj = {n:['w','e'], s:['w','e'], w:['n','s'], e:['n','s']}[g1];
    const gates = new Set([g1]); if (r() < 0.5) gates.add(adj[Math.floor(r()*2)]);
    const hgt = () => base + fl(Math.floor(r()*3) - 1);
    const segX = (za, zb, sideK) => { if (gates.has(sideK)){ const m = cx + (r()-0.5)*10; cityFac(ctx, x0, za, m - gate/2, zb, hgt()); cityFac(ctx, m + gate/2, za, x1, zb, hgt()); } else cityFac(ctx, x0, za, x1, zb, hgt()); };
    const segZ = (xa, xb, sideK) => { if (gates.has(sideK)){ const m = cz + (r()-0.5)*6; cityFac(ctx, xa, z0 + t, xb, m - gate/2, hgt()); cityFac(ctx, xa, m + gate/2, xb, z1 - t, hgt()); } else cityFac(ctx, xa, z0 + t, xb, z1 - t, hgt()); };
    segX(z0, z0 + t, 'n'); segX(z1 - t, z1, 's'); segZ(x0, x0 + t, 'w'); segZ(x1 - t, x1, 'e');
    if (r() < 0.4) cityFac(ctx, x0, z0, x0 + t, z0 + t, base + fl(3 + Math.floor(r()*3)));
    yard(x0 + t, z0 + t, x1 - t, z1 - t);
  } else if (k < 0.56){
    // výšková věž (krychle) a obchody
    const s = 17 + r()*6, h = fl(9 + Math.floor(r()*6));
    cityFac(ctx, cx - s/2, cz - s/2, cx + s/2, cz + s/2, h);
    shop(x0 + 6, z0 + 6); if (r() < 0.6) shop(x1 - 6, z1 - 6);
  } else if (k < 0.69){
    // dlouhý panelák (kvádr) a parkoviště
    const along = r() < 0.5, t = 12 + r()*3, h = fl(5 + Math.floor(r()*4)), front = r() < 0.5;
    if (along){ const za = front ? z0 : z1 - t; cityFac(ctx, x0, za, x1, za + t, h); for (let q=0;q<3;q++) addVehicle(ctx, 'car', x0 + 8 + q*12, front ? z1 - 7 : z0 + 7, 0); }
    else { const xa = front ? x0 : x1 - t; cityFac(ctx, xa, z0, xa + t, z1, h); for (let q=0;q<3;q++) addVehicle(ctx, 'car', front ? x1 - 7 : x0 + 7, z0 + 8 + q*12, Math.PI/2); }
  } else if (k < 0.81){
    // dům do L s otevřeným dvorem
    const t = 12, h1 = fl(4 + Math.floor(r()*4)), h2 = fl(3 + Math.floor(r()*5)), fx = r() < 0.5, fz = r() < 0.5;
    const za = fz ? z0 : z1 - t, xa = fx ? x0 : x1 - t;
    cityFac(ctx, x0, za, x1, za + t, h1);
    cityFac(ctx, xa, fz ? z0 + t : z0, xa + t, fz ? z1 : z1 - t, h2);
    yard(fx ? x0 + t : x0, fz ? z0 + t : z0, fx ? x1 : x1 - t, fz ? z1 : z1 - t);
  } else if (k < 0.92){
    // čtyři parcely s domy různých tvarů a výšek
    for (const [px, pz] of [[x0, z0], [cx, z0], [x0, cz], [cx, cz]]){
      const lw = W/2, kk = r();
      if (kk < 0.4){ const s = lw - 4 - r()*5; cityFac(ctx, px + lw/2 - s/2, pz + lw/2 - s/2, px + lw/2 + s/2, pz + lw/2 + s/2, r() < 0.5 ? s : fl(2 + Math.floor(r()*3))); }
      else if (kk < 0.75){ const w = lw - 3, d = 8 + r()*6, o = r() < 0.5; const ox = px + 1.5, oz = pz + lw/2 - d/2; o ? cityFac(ctx, ox, oz, ox + w, oz + d, fl(3 + Math.floor(r()*8))) : cityFac(ctx, px + lw/2 - d/2, pz + 1.5, px + lw/2 + d/2, pz + 1.5 + w, fl(3 + Math.floor(r()*8))); }
      else shop(px + lw/2, pz + lw/2);
    }
  } else {
    // řada obchodů a dvůr
    shop(x0 + 7, cz - 12); shop(x0 + 7, cz + 12); shop(x1 - 7, cz);
    yard(x0 + 14, z0 + 4, x1 - 14, z1 - 4);
  }
}

/* jednotlivé mapy */
const MAP_BUILD = {
  bazina(ctx){ ctx.rocks(40, [0.38,0.37,0.33]); },
  ocean(ctx){ ctx.rocks(60, [0.42,0.4,0.37], 1.6); },
  hory(ctx){ ctx.rocks(160, [0.5,0.49,0.47], 2.2); },
  les(ctx){
    const r = ctx.r;
    const walls = [[0.65,0.6,0.5],[0.72,0.68,0.58],[0.55,0.52,0.46]], roofs = [[0.48,0.24,0.17],[0.3,0.29,0.27],[0.55,0.3,0.2]];
    for (const vz of [-150, 20, 160]){
      const vx = 70*Math.sin(vz/120)+20;
      for (let k=0;k<8;k++){
        const side = k%2 ? 1 : -1, x = vx + side*(14 + r()*12), z = vz + (k-3.5)*14 + (r()-0.5)*5;
        if (!freeAt(ctx, x, z, 4)) continue;
        const brk = r() < 0.45, w = brk ? 6+r()*2 : 7+r()*4, d = brk ? 6+r()*2 : 7+r()*4;
        const b = addHouse(ctx, {x, z, w, d, h:brk ? 3.6 : 4.5+r()*2, ry:r() < 0.5 ? Math.PI/2 : 0, wall:walls[k%3], roof:r() < 0.5 ? 'gable' : 'hip', roofCol:roofs[Math.floor(r()*3)], chimney:true, brk:brk ? {hp:220, ram:22} : null});
        if (!b) continue;
        const gx = x + side*12; if (freeAt(ctx, gx, z, 6)){ fenceRect(ctx, gx, z, 12, 12, 'fenceW', side > 0 ? 'w' : 'e'); if (r() < 0.6) ctx.prop('outhouse', gx + side*4, z + 4, side > 0 ? -Math.PI/2 : Math.PI/2); ctx.clear.push([gx, z, 7]); }
      }
    }
    for (let z=-340; z<340; z+=34){ const x = 70*Math.sin(z/120)+20 + 9; if (roadDist(x, z) > 5.5 && freeAt(ctx, x, z, 1)) ctx.prop('pole', x, z, 0); }
    roadVehicles(ctx, z => 70*Math.sin(z/120)+20, 14, ['car','car','van','truck','tractor'], -(ARENA-15), ARENA-15);
    for (let i=0;i<14;i++){ const x = (r()-0.5)*600, z = (r()-0.5)*600; if (roadDist(x,z) > 12 && freeAt(ctx, x, z, 4)) ctx.prop('bale', x, z, r()*3); }
    ctx.rocks(60, [0.49,0.48,0.45]);
  },
  vesnice(ctx){
    const r = ctx.r;
    const walls = [[0.92,0.9,0.84],[0.93,0.84,0.6],[0.85,0.78,0.68],[0.78,0.82,0.84],[0.9,0.74,0.62]], roofs = [[0.62,0.26,0.17],[0.55,0.22,0.15],[0.36,0.34,0.33],[0.48,0.28,0.2]];
    const roadX = z => 35*Math.sin(z/110) + 10;
    // kostel
    { const cx = roadX(-95) + 30, cz = -95;
      addHouse(ctx, {x:cx, z:cz, w:11, d:22, h:8, wall:[0.93,0.91,0.86], roof:'gable', roofCol:[0.3,0.32,0.36], rh:5, trim:[0.7,0.68,0.62]});
      const ty = Hgt(cx, cz-14) - 0.5; addHouse(ctx, {x:cx, z:cz-14, w:5.5, d:5.5, h:17, wall:[0.93,0.91,0.86], roof:'flat', win:false, door:false});
      const sp = new THREE.ConeGeometry(3.4, 8, 8); sp.translate(cx, ty + 17 + 4.4, cz-14); ctx.stat.push([sp, [0.27,0.36,0.33]]);
      const cr1 = geoBox(0.2, 1.6, 0.2, cx, ty+30, cz-14), cr2 = geoBox(0.9, 0.2, 0.2, cx, ty+30.3, cz-14); ctx.stat.push([cr1, [0.8,0.68,0.3]], [cr2, [0.8,0.68,0.3]]);
      fenceRect(ctx, cx, cz-3, 22, 36, 'fenceW', 'w'); ctx.clear.push([cx, cz-3, 20]);
    }
    const lot = (x, z, side, along) => {
      if (!freeAt(ctx, x, z, 5)) return;
      const kind = r(), brk = kind < 0.5, barn = kind > 0.88;
      const w = barn ? 9 : 7 + r()*3, d = barn ? 14 : 8 + r()*2;
      const b = addHouse(ctx, {x, z, w, d, h:barn ? 5.5 : 3.4 + r()*1.2, ry:along ? 0 : Math.PI/2, wall:barn ? [0.55,0.4,0.28] : walls[Math.floor(r()*walls.length)], roof:'gable', roofCol:roofs[Math.floor(r()*roofs.length)], rh:barn ? 4.5 : 3.6, chimney:!barn, trim:barn ? null : [0.62,0.6,0.56], brk:brk || barn ? {hp:barn ? 320 : 200, ram:barn ? 26 : 18} : null});
      if (!b) return;
      // zahrada za domem s plotem, kadibudkou a stromy
      const gw = 18, gd = 16;
      const gx = along ? x + side*(gw/2 + 6) : x, gz = along ? z : z + side*(gd/2 + 6);
      if (freeAt(ctx, gx, gz, 4)){
        fenceRect(ctx, gx, gz, along ? gw : 20, along ? 20 : gd, r() < 0.65 ? 'fenceP' : 'fenceW', along ? (side > 0 ? 'w' : 'e') : (side > 0 ? 'n' : 's'));
        if (r() < 0.8) ctx.prop('outhouse', gx + (along ? side*6 : 6), gz + (along ? 7 : side*5), along ? (side > 0 ? -Math.PI/2 : Math.PI/2) : (side > 0 ? 0 : Math.PI));
        for (let t=0;t<3;t++) ctx.trees.push([gx + (r()-0.5)*10, gz + (r()-0.5)*10, 1]);
        ctx.clear.push([gx, gz, 9]);
      }
    };
    for (let z=-330; z<=330; z+=24){ for (const side of [-1,1]) lot(roadX(z) + side*(15 + r()*3), z + (r()-0.5)*4, side, true); }
    for (let x=-250; x<=250; x+=26){ const zc = 20*Math.sin(x/90) + 16; if (Math.abs(x - roadX(zc)) < 30) continue; for (const side of [-1,1]) lot(x + (r()-0.5)*4, zc + side*(15 + r()*3), side, false); }
    roadVehicles(ctx, roadX, 16, ['car','car','tractor','tractor','van','truck'], -(ARENA-15), ARENA-15);
    for (let i=0, n=0; i<40 && n<6; i++){ const x = (r()-0.5)*2*Math.min(250, ARENA-15), zc = 20*Math.sin(x/90) + 16, d = (20*Math.sin((x+1)/90) - 20*Math.sin((x-1)/90))/2, side = r() < 0.5 ? -1 : 1, ry = Math.PI/2 - Math.atan(d) + (side < 0 ? Math.PI : 0); if (addVehicle(ctx, ['car','tractor','van'][Math.floor(r()*3)], x, zc + side*3, ry)) n++; }
    for (let z=-350; z<350; z+=32){ const x = roadX(z) - 9; if (roadDist(x, z) > 5.5 && freeAt(ctx, x, z, 1)) ctx.prop('pole', x, z, Math.PI/2); }
    for (let x=-250; x<250; x+=32){ const z = 20*Math.sin(x/90) + 16 + 9; if (roadDist(x, z) > 5.5 && freeAt(ctx, x, z, 1)) ctx.prop('pole', x, z, 0); }
    for (let i=0;i<30;i++){ const x = (r()-0.5)*640, z = (r()-0.5)*640; if (roadDist(x,z) > 30 && freeAt(ctx, x, z, 3)) ctx.prop('bale', x, z, r()*3); }
    // sady
    for (let i=0;i<6;i++){ const ox = (r()-0.5)*560, oz = (r()-0.5)*560; if (!freeAt(ctx, ox, oz, 25) || roadDist(ox, oz) < 30) continue; for (let a=0;a<5;a++) for (let b=0;b<5;b++) ctx.trees.push([ox + a*8 - 16, oz + b*8 - 16, 1]); }
    ctx.rocks(15, [0.5,0.49,0.46]);
  },
  mesto(ctx){
    const r = ctx.r, st = CITY_ST, half = 7.5, side = 3.5;
    const facCols = ['#b8b2a6', '#a7a196', '#c4b9a2', '#9da3a6', '#b49a86', '#8f9690'];
    const shopCols = [[0.78,0.72,0.62],[0.62,0.68,0.72],[0.72,0.6,0.5],[0.8,0.8,0.76]];
    for (let bx=-5; bx<5; bx++) for (let bz=-5; bz<5; bz++){
      const x0 = bx*st + half + side, x1 = (bx+1)*st - half - side, z0 = bz*st + half + side, z1 = (bz+1)*st - half - side;
      const cx = (x0+x1)/2, cz = (z0+z1)/2;
      if (Math.max(Math.abs(cx), Math.abs(cz)) > 345) continue;
      if (cityPark(bx, bz)){
        fenceRect(ctx, cx, cz, x1-x0, z1-z0, 'fenceM');
        for (const [lx, lz] of [[x0+6, z0+6], [x1-6, z1-6], [x0+6, z1-6], [x1-6, z0+6]]) ctx.prop('lamp', lx, lz, r()*6);
        continue;
      }
      buildCityBlock(ctx, x0, z0, x1, z1);
    }
    // chodníky s obrubníky kolem každého bloku, přechody a dělicí čáry
    {
      const pos = [], col = [], mpos = [], mcol = [];
      const quad = (A, Bq, C, Dq, c, arrP, arrC) => { for (const v of [A, Bq, C, A, C, Dq]){ arrP.push(v[0], v[1], v[2]); arrC.push(c[0], c[1], c[2]); } };
      const H = (x, z, o) => Hgt(x, z) + o, TOP = 0.17, lim = 356;
      // pás chodníku: u = podél, v od kraje silnice (vo) k bloku (vi); ax = true když u běží po ose x
      const strip = (ax, u0, u1, vo, vi) => {
        const n = Math.max(1, Math.round((u1 - u0)/2.5)), P2 = (u, v) => ax ? [u, v] : [v, u];
        const vc = vo + Math.sign(vi - vo)*0.28;
        for (let i=0;i<n;i++){
          const a = u0 + (u1-u0)*i/n, b = u0 + (u1-u0)*(i+1)/n;
          const [x1, z1] = P2(a, vo), [x2, z2] = P2(b, vo), [x3, z3] = P2(b, vc), [x4, z4] = P2(a, vc), [x5, z5] = P2(b, vi), [x6, z6] = P2(a, vi);
          if (Math.max(Math.abs(x1), Math.abs(z1), Math.abs(x5), Math.abs(z5)) > lim) continue;
          const tone = 0.53 + ((i + Math.round(u0)) % 2)*0.025 + (hash2(Math.round(a*3), Math.round(vo*7)) - 0.5)*0.03, pave = [tone, tone*0.985, tone*0.95];
          const curb = [0.66,0.65,0.62], side = [0.42,0.41,0.39];
          const o1 = [x1, H(x1,z1,TOP), z1], o2 = [x2, H(x2,z2,TOP), z2], c3 = [x3, H(x3,z3,TOP), z3], c4 = [x4, H(x4,z4,TOP), z4], i5 = [x5, H(x5,z5,TOP), z5], i6 = [x6, H(x6,z6,TOP), z6];
          // horní plocha + obrubník (orientace podle strany kvůli normálám)
          const flip = (ax ? 1 : -1)*Math.sign(vi - vo) > 0;
          const q = (A, Bq, C, Dq, c) => flip ? quad(A, Bq, C, Dq, c, pos, col) : quad(A, Dq, C, Bq, c, pos, col);
          q(o1, o2, c3, c4, curb); q(c4, c3, i5, i6, pave);
          const g1 = [x1, H(x1,z1,-0.08), z1], g2 = [x2, H(x2,z2,-0.08), z2], g5 = [x5, H(x5,z5,-0.08), z5], g6 = [x6, H(x6,z6,-0.08), z6];
          q(g1, g2, o2, o1, curb); q(i6, i5, g5, g6, side);
        }
      };
      const W0 = half, W1 = half + side;
      for (let bx=-5; bx<5; bx++) for (let bz=-5; bz<5; bz++){
        const X0 = bx*st, X1 = (bx+1)*st, Z0 = bz*st, Z1 = (bz+1)*st;
        if (Math.max(Math.abs((X0+X1)/2), Math.abs((Z0+Z1)/2)) > 345) continue;
        strip(true, X0 + W0, X1 - W0, Z0 + W0, Z0 + W1);
        strip(true, X0 + W0, X1 - W0, Z1 - W0, Z1 - W1);
        strip(false, Z0 + W1, Z1 - W1, X0 + W0, X0 + W1);
        strip(false, Z0 + W1, Z1 - W1, X1 - W0, X1 - W1);
      }
      // přechody pro chodce a přerušovaná středová čára
      const mark = (xa, za, xb, zb, c) => { const x0 = Math.min(xa, xb), x1 = Math.max(xa, xb), z0 = Math.min(za, zb), z1 = Math.max(za, zb), y = (x, z) => Hgt(x, z) + 0.035; quad([x0, y(x0,z0), z0], [x0, y(x0,z1), z1], [x1, y(x1,z1), z1], [x1, y(x1,z0), z0], c, mpos, mcol); };
      const white = [0.86,0.86,0.82];
      for (let i=-5; i<=5; i++) for (let j=-5; j<=5; j++){
        const cx = i*st, cz = j*st; if (Math.max(Math.abs(cx), Math.abs(cz)) > lim - 12) continue;
        if (hash2(i*31 + 5, j*17 + 9) < 0.35) continue;
        for (const s of [-1, 1]){
          for (let k=0;k<7;k++){ const o = -6.3 + k*2.1; mark(cx + s*W0 + s*0.6, cz + o, cx + s*W1 - s*0.4, cz + o + 1.0, white); mark(cx + o, cz + s*W0 + s*0.6, cx + o + 1.0, cz + s*W1 - s*0.4, white); }
        }
      }
      for (let k=-5; k<=5; k++){
        const a = k*st; if (Math.abs(a) > lim) continue;
        for (let t=-lim; t<lim; t+=9){
          if (Math.abs(t + 1.5 - Math.round((t + 1.5)/st)*st) < W1 + 1.5) continue;
          mark(t, a - 0.08, t + 3.2, a + 0.08, [0.82,0.8,0.7]); mark(a - 0.08, t, a + 0.08, t + 3.2, [0.82,0.8,0.7]);
        }
      }
      const mk = (P, C, mat) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; ctx.S.add(m); };
      mk(pos, col, new THREE.MeshLambertMaterial({vertexColors:true, side:THREE.DoubleSide}));
      mk(mpos, mcol, new THREE.MeshLambertMaterial({vertexColors:true, polygonOffset:true, polygonOffsetFactor:-2, polygonOffsetUnits:-2}));
      // koše a lavičky na chodnících
      for (let i=0;i<120;i++){
        const k = Math.round((r()-0.5)*9), t = (r()-0.5)*680, alongX = r() < 0.5, sd = r() < 0.5 ? -1 : 1, off = half + side - 0.7;
        const x = alongX ? t : k*st + sd*off, z = alongX ? k*st + sd*off : t;
        if (Math.abs(t - Math.round(t/st)*st) < half + side + 2 || !lampOK(x, z)) continue;
        const y = Hgt(x, z) + TOP, ry = alongX ? 0 : Math.PI/2;
        if (r() < 0.55){ ctx.stat.push([geoCyl(0.24, 0.2, 0.75, x, y + 0.38, z, 10), [0.2,0.3,0.24]]); ctx.stat.push([geoCyl(0.26, 0.26, 0.06, x, y + 0.77, z, 10), [0.15,0.15,0.15]]); }
        else { const g1 = geoBox(1.6, 0.06, 0.45, 0, 0.45, 0), g2 = geoBox(1.6, 0.4, 0.06, 0, 0.7, -0.2 * sd), g3 = geoBox(0.08, 0.45, 0.4, -0.7, 0.22, 0), g4 = geoBox(0.08, 0.45, 0.4, 0.7, 0.22, 0);
          for (const [g, c] of [[g1, [0.45,0.3,0.18]], [g2, [0.45,0.3,0.18]], [g3, [0.2,0.2,0.2]], [g4, [0.2,0.2,0.2]]]){ if (!alongX) g.rotateY(ry); g.translate(x, y, z); ctx.stat.push([g, c]); } }
      }
    }
    // pouliční lampy a vraky aut
    for (let k=-4; k<=4; k++){
      for (let t=-340; t<=340; t+=30){
        const a = k*st;
        if (roadMesto(a + half + 1, t + 15) > half + 0.6 && lampOK(a + half + 1, t + 15)) ctx.prop('lamp', a + half + 1, t + 15, Math.PI/2);
        if (roadMesto(t, a - half - 1) > half + 0.6 && lampOK(t, a - half - 1)) ctx.prop('lamp', t, a - half - 1, 0);
      }
    }
    const kMax = Math.max(1, Math.floor((ARENA - 8)/st));
    for (let i=0;i<60;i++){
      const k = Math.round((r()-0.5)*2*kMax), t = (r()-0.5)*2*(ARENA - 12), alongX = r() < 0.5, side = r() < 0.5 ? -1 : 1;
      if (roadMesto(alongX ? t : k*st, alongX ? k*st : t) > 1 || Math.abs((alongX ? t : t) - Math.round(t/st)*st) < 12) continue;
      const vx = alongX ? t : k*st + side*4.6, vz = alongX ? k*st + side*4.6 : t;
      const tp = r(), type = tp < 0.55 ? 'car' : tp < 0.72 ? 'van' : tp < 0.86 ? 'bus' : 'truck';
      addVehicle(ctx, type, vx, vz, (alongX ? Math.PI/2 : 0) + (side < 0 ? Math.PI : 0));
    }
    for (let i=0;i<10;i++){
      const k = Math.round((r()-0.5)*8), t = (r()-0.5)*620, alongX = r() < 0.5, x = alongX ? t : k*st + (r()-0.5)*6, z = alongX ? k*st + (r()-0.5)*6 : t;
      if (spawnW(x, z) > 0.1 || capW(x, z) > 0.1) continue;
      addVehicle(ctx, 'car', x, z, (alongX ? Math.PI/2 : 0) + (r()-0.5)*0.5, true);
    }
  },
  poust(ctx){
    const r = ctx.r, mud = [[0.78,0.64,0.46],[0.72,0.58,0.42],[0.82,0.7,0.52]];
    // hliněná vesnice u křižovatky
    for (const [vx, vz, n] of [[-20, 105, 12], [-170, 220, 7], [210, -60, 8]]){
      for (let k=0;k<n;k++){
        const a = k/n*Math.PI*2 + r()*0.4, rr = 16 + r()*16, x = vx + Math.cos(a)*rr, z = vz + Math.sin(a)*rr;
        if (!freeAt(ctx, x, z, 3) || roadDist(x, z) < 7) continue;
        const two = r() < 0.25;
        addHouse(ctx, {x, z, w:5.5 + r()*3, d:5.5 + r()*3, h:two ? 6.4 : 3.4, floors:two ? 2 : 1, ry:r() < 0.5 ? Math.PI/2 : 0, wall:mud[k%3], roof:'flat', parapet:true, winC:[0.15,0.12,0.1], doorC:[0.25,0.18,0.12], brk:two ? null : {hp:180, ram:16}});
      }
      fenceRect(ctx, vx + 28, vz - 22, 14, 10, 'fenceW', 'n');
      ctx.prop('outhouse', vx - 24, vz + 18, r()*6); if (r() < 0.7) ctx.prop('outhouse', vx + 22, vz + 24, r()*6);
      for (let q=0;q<4;q++) ctx.prop('crate', vx + (r()-0.5)*20, vz + (r()-0.5)*20, r()*3);
    }
    // pevnost
    { const fx = 230, fz = 190, s = 38, y = Hgt(fx, fz) - 1, c = [0.74,0.62,0.45];
      for (const [x, z, w, d] of [[fx, fz - s/2, s, 2.5], [fx - s/2, fz, 2.5, s], [fx + s/2, fz - 8, 2.5, s - 16]]){
        if (!freeAt(ctx, x, z, 0)) continue;
        ctx.stat.push([geoBox(w, 6, d, x, y + 3, z), c]); B.boxes.push({min:new V3(x-w/2, y, z-d/2), max:new V3(x+w/2, y+6, z+d/2)});
      }
      ctx.stat.push([geoBox(6, 9, 6, fx - s/2, y + 4.5, fz - s/2), shade(c, 0.95)]); B.boxes.push({min:new V3(fx-s/2-3, y, fz-s/2-3), max:new V3(fx-s/2+3, y+9, fz-s/2+3)});
      ctx.clear.push([fx, fz, 30]);
    }
    roadVehicles(ctx, z => 90*Math.sin(z/160) - 40, 14, ['jeep','jeep','truck','car','van'], -(ARENA-15), ARENA-15);
    for (let z=-350; z<350; z+=36){ const x = 90*Math.sin(z/160) - 40 + 8; if (roadDist(x, z) > 5.5 && freeAt(ctx, x, z, 1)) ctx.prop('pole', x, z, Math.PI/2); }
    for (let i=0;i<90;i++){ const x = (r()-0.5)*700, z = (r()-0.5)*700; if (roadDist(x, z) > 8 && freeAt(ctx, x, z, 2) && !forestPoust(x, z)) ctx.trees.push([x, z, 4]); }
    ctx.rocks(110, [0.66,0.53,0.38], 1.6);
  },
  dzungle(ctx){
    const r = ctx.r, bam = [0.6,0.52,0.32], thatch = [0.55,0.45,0.25];
    for (const [cx, cz, cr] of JCLEAR){
      if (cx === 245) continue;
      const n = 7;
      for (let k=0;k<n;k++){
        const a = k/n*Math.PI*2 + r()*0.3, x = cx + Math.cos(a)*cr*0.55, z = cz + Math.sin(a)*cr*0.55;
        if (!freeAt(ctx, x, z, 2)) continue;
        addHouse(ctx, {x, z, w:5 + r()*2, d:4.5 + r()*2, h:2.6, stilts:true, wall:bam, roof:'thatch', roofCol:thatch, rh:2.6, winC:[0.12,0.1,0.06], brk:{hp:110, ram:8}});
      }
      fenceRect(ctx, cx, cz, cr*1.7, cr*1.7, 'fenceB', 's');
      ctx.prop('outhouse', cx + cr*0.2, cz - cr*0.2, r()*6);
      for (let q=0;q<4;q++) ctx.prop('crate', cx + (r()-0.5)*14, cz + (r()-0.5)*14, r()*3);
    }
    // chrám
    { const tx = 245, tz = 70, y = Hgt(tx, tz) - 1, st = [0.48,0.5,0.42];
      for (let k=0;k<5;k++){ const s = 26 - k*5, hh = 3.2; ctx.stat.push([geoBox(s, hh, s, tx, y + hh/2 + k*hh, tz), k%2 ? st : shade(st, 0.9)]); }
      ctx.stat.push([geoBox(5, 4, 5, tx, y + 18, tz), shade(st, 0.8)]);
      B.boxes.push({min:new V3(tx-13, y, tz-13), max:new V3(tx+13, y+20, tz+13)});
      for (let k=0;k<8;k++){ const a = k/8*Math.PI*2, px = tx + Math.cos(a)*22, pz = tz + Math.sin(a)*22, ph = 2 + r()*4, py = Hgt(px, pz) - 0.5; ctx.stat.push([geoBox(1.6, ph, 1.6, px, py + ph/2, pz), shade(st, 0.85 + r()*0.2)]); B.boxes.push({min:new V3(px-0.8, py, pz-0.8), max:new V3(px+0.8, py+ph, pz+0.8)}); }
      ctx.clear.push([tx, tz, 30]);
    }
    roadVehicles(ctx, z => 50*Math.sin(z/95) + 70, 9, ['jeep','jeep','truck'], -(ARENA-15), ARENA-15);
    for (let i=0;i<25;i++){ const x = (r()-0.5)*640, z = (r()-0.5)*640; if (freeAt(ctx, x, z, 2) && Math.abs(x - riverX(z)) > 22) ctx.prop('crate', x, z, r()*3); }
    ctx.rocks(50, [0.42,0.44,0.38]);
  }
};
const MAP_LOOK = {
  les:     {sky:'#b4c1c2', top:'#7f9db4', fog:[110, 600], hemi:[0xe6eeea, 0x4d4a33, 0.95], sun:[0xfff0d6, 1.15], env:['#9fb6c8', '#c9d2cf', '#4f4c38'], trees:r => r() < 0.62 ? 0 : 1, lone:1, bushes:1400, bushC:0x3e5228},
  vesnice: {sky:'#bfd0da', top:'#7aa0c2', fog:[140, 700], hemi:[0xeef2ee, 0x55513a, 0.95], sun:[0xfff3dc, 1.2], env:['#a5bccb', '#d0d8d6', '#55523e'], trees:r => r() < 0.5 ? 0 : 1, lone:1, bushes:900, bushC:0x46602c},
  mesto:   {sky:'#aeb6ba', top:'#8195a6', fog:[90, 520], hemi:[0xdde4e6, 0x4a4a46, 0.9], sun:[0xfff2e0, 1.05], env:['#98a8b4', '#bcc3c4', '#4a4a46'], trees:() => 1, lone:0, bushes:250, bushC:0x41552e},
  poust:   {sky:'#d8ccae', top:'#86a9c8', fog:[170, 820], hemi:[0xfff4e2, 0x8a7350, 0.85], sun:[0xfff0d0, 1.2], env:['#b9c8d4', '#e6dcc4', '#8a7350'], trees:() => 2, lone:0, bushes:260, bushC:0x6d6a3a},
  bazina:  {sky:'#a7b0a2', top:'#7d8f94', fog:[90, 560], hemi:[0xdfe6da, 0x3d3f2a, 0.95], sun:[0xf6ecd2, 0.95], env:['#98a7a6', '#bcc4b6', '#3d3f2a'], trees:r => r() < 0.55 ? 5 : 1, lone:1, bushes:2400, bushC:0x7c7a3e},
  ocean:   {sky:'#bcd4e2', top:'#5f93c4', fog:[260, 1150], hemi:[0xeef6fb, 0x4f6a72, 0.95], sun:[0xfff6e2, 1.25], env:['#9cc0dc', '#d6e4ea', '#3f5c66'], trees:r => r() < 0.65 ? 2 : 3, lone:0, bushes:500, bushC:0x4f7a34},
  hory:    {sky:'#c3d2de', top:'#6a91bd', fog:[240, 1150], hemi:[0xf2f6fa, 0x4e4c44, 1.0], sun:[0xfff3e0, 1.25], env:['#a8c0d6', '#e2e8ec', '#4e4c44'], trees:() => 0, lone:0, bushes:700, bushC:0x3d5230},
  dzungle: {sky:'#a9bba7', top:'#7c9e98', fog:[55, 360], hemi:[0xe2eee0, 0x3a4a2a, 1.0], sun:[0xfff6dc, 1.1], env:['#9fb8b0', '#c4d2c0', '#3a4a2a'], trees:r => { const v = r(); return v < 0.6 ? 3 : v < 0.85 ? 2 : 1; }, lone:0, bushes:2600, bushC:0x2f4a20}
};
function groundColor(x, z, y, sl, inF, rd){
  let r, g, b;
  if (MAPK === 'poust'){
    const v = fbm(nB, x/70, z/70, 2); r = 0.64 + v*0.05; g = 0.53 + v*0.04; b = 0.37;
    if (inF){ r = 0.5; g = 0.52; b = 0.3; }
    if (sl > 0.45){ const k = clamp((sl-0.45)*2, 0, 1); r += (0.66-r)*k; g += (0.48-g)*k; b += (0.34-b)*k; }
    if (rd < 4.5){ const k = clamp((4.5-rd)/2,0,1); r += (0.52-r)*k; g += (0.44-g)*k; b += (0.33-b)*k; }
  } else if (MAPK === 'mesto'){
    const v = fbm(nB, x/50, z/50, 2); r = 0.42 + v*0.04; g = 0.46 + v*0.04; b = 0.32;
    if (inF || cityPark(Math.floor(x/CITY_ST), Math.floor(z/CITY_ST))){ r = 0.3; g = 0.42; b = 0.2; }
    if (rd < 11.5){ r = 0.47; g = 0.47; b = 0.45; }
    if (rd < 7.5){ r = 0.27; g = 0.27; b = 0.28; }
  } else if (MAPK === 'bazina'){
    const v = fbm(nB, x/40, z/40, 2); r = 0.33 + v*0.05; g = 0.36 + v*0.04; b = 0.2;
    if (inF){ r = 0.27; g = 0.3; b = 0.16; }
    if (y < 0.9){ const k = clamp((0.9 - y)/0.8, 0, 1); r += (0.24-r)*k; g += (0.22-g)*k; b += (0.15-b)*k; }
  } else if (MAPK === 'ocean'){
    if (y < 1.6){ const k = clamp((y + 3)/4.6, 0, 1); r = 0.7*k + 0.45*(1-k); g = 0.64*k + 0.5*(1-k); b = 0.46*k + 0.42*(1-k); }
    else { const v = fbm(nB, x/40, z/40, 2); r = 0.28 + v*0.04; g = 0.42 + v*0.04; b = 0.18; if (inF){ r = 0.2; g = 0.36; b = 0.14; } }
    if (sl > 0.7 || y > 34){ const k = clamp(Math.max((sl - 0.7)*2, (y - 34)/12), 0, 1); r += (0.36-r)*k; g += (0.33-g)*k; b += (0.3-b)*k; }
  } else if (MAPK === 'hory'){
    const v = fbm(nB, x/50, z/50, 2); r = 0.32 + v*0.05; g = 0.42 + v*0.04; b = 0.22;
    if (inF){ r = 0.2; g = 0.3; b = 0.16; }
    const BG = (B && B.big) ? 1.75 : 1;
    if (y > 70*BG || sl > 0.6){ const k = clamp(Math.max((y - 70*BG)/(40*BG), (sl - 0.6)*2), 0, 1); r += (0.45-r)*k; g += (0.43-g)*k; b += (0.4-b)*k; }
    const sn = y + fbm(nF, x/(60*BG), z/(60*BG), 2)*14*BG; if (sn > 135*BG && sl < 1.3){ const k = clamp((sn - 135*BG)/(45*BG), 0, 1); r += (0.93-r)*k; g += (0.95-g)*k; b += (0.97-b)*k; }
    if (y < 1){ r = 0.42; g = 0.4; b = 0.34; }
  } else if (MAPK === 'dzungle'){
    const v = fbm(nB, x/60, z/60, 2); r = 0.2 + v*0.04; g = 0.3 + v*0.04; b = 0.12;
    if (inF){ r = 0.17; g = 0.28; b = 0.11; }
    if (y < 0.2){ const k = clamp((0.2-y)/2, 0, 1); r += (0.38-r)*k; g += (0.32-g)*k; b += (0.2-b)*k; }
    if (sl > 0.6){ const k = clamp((sl-0.6)*2,0,1); r += (0.36-r)*k; g += (0.32-g)*k; b += (0.22-b)*k; }
    if (rd < 4.5){ const k = clamp((4.5-rd)/2,0,1); r += (0.45-r)*k; g += (0.35-g)*k; b += (0.22-b)*k; }
  } else {
    const dry = fbm(nB, x/90, z/90, 2);
    r = 0.36+dry*0.08; g = 0.44+dry*0.03; b = 0.22;
    if (MAPK === 'vesnice'){ const f = Math.floor((x*0.6 + z*0.2 + 1000)/26), fv = hash2(f, Math.floor((z - x*0.3 + 1000)/60)); if (fv < 0.35){ r = 0.5; g = 0.45; b = 0.26; } else if (fv < 0.55){ r = 0.42; g = 0.36; b = 0.24; } }
    if (inF){ r = 0.24; g = 0.3; b = 0.15; }
    if (sl > 0.55){ const k = clamp((sl-0.55)*2.5,0,1); r += (0.46-r)*k; g += (0.44-g)*k; b += (0.38-b)*k; }
    if (rd < 4.5){ const k = clamp((4.5-rd)/2,0,1); r += (0.5-r)*k; g += (0.42-g)*k; b += (0.29-b)*k; }
    if (y > 30){ const k = clamp((y-30)/25,0,0.6); r += (0.55-r)*k; g += (0.55-g)*k; b += (0.52-b)*k; }
  }
  return [r, g, b];
}
let FACADE_TEX = null;
function facadeTex(){
  if (FACADE_TEX) return FACADE_TEX;
  FACADE_TEX = canvasTex(64, 64, (x, w, h) => {
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h);
    x.fillStyle = 'rgba(0,0,0,0.08)'; x.fillRect(0, 56, w, 8);
    x.fillStyle = '#3a4348'; x.fillRect(14, 14, 36, 30);
    x.fillStyle = '#5e6c74'; x.fillRect(16, 16, 15, 26); x.fillStyle = '#4a565d'; x.fillRect(33, 16, 15, 26);
    x.fillStyle = 'rgba(255,255,255,0.5)'; x.fillRect(12, 44, 40, 3);
  });
  return FACADE_TEX;
}
function buildWorld(){
  const S = B.scene, L = MAP_LOOK[MAPK] || MAP_LOOK.les, sky = L.sky;
  S.background = new THREE.Color(sky);
  S.fog = B.big ? new THREE.Fog(sky, L.fog[0]*1.8, L.fog[1]*2.6) : new THREE.Fog(sky, L.fog[0], L.fog[1]);
  S.add(new THREE.HemisphereLight(L.hemi[0], L.hemi[1], L.hemi[2]));
  const sun = new THREE.DirectionalLight(L.sun[0], L.sun[1]); sun.position.set(120,200,70); S.add(sun); S.add(sun.target);
  sun.castShadow = true; sun.shadow.mapSize.set(SHADOW_RES, SHADOW_RES); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.05; Object.assign(sun.shadow.camera, {left:-70, right:70, top:70, bottom:-70, near:10, far:600}); sun.shadow.camera.updateProjectionMatrix(); B.sun = sun; B.sunOff = new V3(120,200,70);
  S.environment = makeEnv(L.env[0], L.env[1], L.env[2]);
  if (B.big) addClouds(S, 70, 3300, 520); else addClouds(S, MAPK === 'poust' ? 8 : 18, 900, 260);
  const SKR = B.big ? 5200 : 1200, skyG = new THREE.SphereGeometry(SKR, 24, 12), sc = [];
  const top = new THREE.Color(L.top), hor = new THREE.Color(sky);
  for (let i=0;i<skyG.attributes.position.count;i++){ const y = skyG.attributes.position.getY(i)/SKR; const col = hor.clone().lerp(top, clamp(y*2.2,0,1)); sc.push(col.r,col.g,col.b); }
  skyG.setAttribute('color', new THREE.Float32BufferAttribute(sc,3));
  B.skyMesh = new THREE.Mesh(skyG, new THREE.MeshBasicMaterial({vertexColors:true, side:THREE.BackSide, fog:false, depthWrite:false})); B.skyMesh.renderOrder = -1; S.add(B.skyMesh);

  // terén
  const geo = B.big ? new THREE.PlaneGeometry(AIRS, AIRS, AIRN, AIRN) : new THREE.PlaneGeometry(MAP, MAP, HN, HN); geo.rotateX(-Math.PI/2);
  const pos = geo.attributes.position, cols = new Float32Array(pos.count*3), rnd = seeded(42), sd = B.big ? AIRC*0.5 : 2;
  for (let i=0;i<pos.count;i++){
    const x = pos.getX(i), z = pos.getZ(i), y = Hgt(x,z); pos.setY(i, y);
    const sl = Math.hypot(Hgt(x+sd,z)-Hgt(x-sd,z), Hgt(x,z+sd)-Hgt(x,z-sd))/(2*sd);
    const fi = B.big ? -1 : fIdx(x,z), c = groundColor(x, z, y, sl, B.big ? airForest(MAPK, x, z) : (fi >= 0 && FOREST[fi]), B.big ? 1e3 : roadDist(x,z));
    const sh = 0.94 + (rnd()-0.5)*0.06;
    cols[i*3] = c[0]*sh; cols[i*3+1] = c[1]*sh; cols[i*3+2] = c[2]*sh;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  geo.computeVertexNormals();
  const terr = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({vertexColors:true, map:grassTex(B.big ? 600 : 160)})); terr.receiveShadow = true; S.add(terr);
  B.waterY = null; B.waveMat = null;
  if (MAPDEFS[MAPK] && MAPDEFS[MAPK].air) buildAirExtras(S, L);
  if (MAPK === 'dzungle'){
    const wg = new THREE.PlaneGeometry(MAP, MAP); wg.rotateX(-Math.PI/2);
    const wm = new THREE.Mesh(wg, new THREE.MeshStandardMaterial({color:0x4d5a3a, roughness:0.25, metalness:0.1, transparent:true, opacity:0.85, envMapIntensity:0.6})); wm.position.y = -1.5; S.add(wm);
  }

  const r = seeded(1337 + hashStr(MAPK));
  B.objs = []; B.treeGrid = new Map();
  const clear = [];
  const stat = [], facs = {}, props = {};
  const ctx = {S, r, clear, stat, trees:[],
    fac:(col, g) => { (facs[col] = facs[col] || []).push(g); },
    prop:(kind, x, z, ry, sc, variant) => { (props[kind + (variant ? ':' + variant : '')] = props[kind + (variant ? ':' + variant : '')] || []).push([x, z, ry || 0, sc || 1]); },
    rocks:(n, col, big) => {
      const rp = [];
      for (let i=0;i<n;i++){
        const x = (r()-0.5)*760, z = (r()-0.5)*760; if (spawnW(x,z) > 0.2 || capW(x,z) > 0.2 || roadDist(x,z) < 8 || clear.some(c => Math.hypot(x-c[0], z-c[1]) < c[2])) continue;
        const s = (1.3+r()*2.8)*(big || 1), y = Hgt(x,z);
        const g = new THREE.DodecahedronGeometry(s, 0); g.scale(1, 0.7, 1); g.rotateY(r()*3); g.translate(x, y+s*0.3, z); rp.push([g, shade(col, 0.85 + r()*0.3)]);
        B.boxes.push({min:new V3(x-s*0.8, y-1, z-s*0.8), max:new V3(x+s*0.8, y+s*0.85, z+s*0.8)});
        clear.push([x, z, s+2]);
      }
      stat.push(...rp);
    }};
  for (const c of CAPS) clear.push([c[0], c[1], 20]);
  if (!B.big) (MAP_BUILD[MAPK] || MAP_BUILD.les)(ctx);
  if (stat.length){ const m = new THREE.Mesh(mergeColored(stat), MAT_V); m.castShadow = true; m.receiveShadow = true; S.add(m); }
  for (const col in facs){ const m = new THREE.Mesh(mergeGeos(facs[col]), new THREE.MeshLambertMaterial({color:col, map:facadeTex()})); m.castShadow = true; m.receiveShadow = true; S.add(m); }
  // rekvizity (instancované, dají se srazit)
  const dummy = new THREE.Object3D(), tint = new THREE.Color();
  for (const key in props){
    const [kind, variant] = key.split(':'), list = props[key], pd = PROP_DEF[kind];
    const inst = new THREE.InstancedMesh(propGeo(kind), MAT_V, list.length); inst.castShadow = true; inst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    list.forEach(([x, z, ry, sc], idx) => {
      const y = Hgt(x, z) - 0.05;
      dummy.position.set(x, y, z); dummy.rotation.set(0, ry, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); inst.setMatrixAt(idx, dummy.matrix);
      if (variant === 'toi'){ tint.setRGB(0.4, 0.75, 1.9); inst.setColorAt(idx, tint); }
      addGridObj({x, z, y, s:1, ry, r:pd.r, h:pd.h, kind, inst, idx, fallen:false, fall:0, fx:0, fz:0, maxF:kind === 'bale' || kind === 'crate' ? 0.6 : 1.5});
    });
    inst.instanceMatrix.needsUpdate = true; if (inst.instanceColor) inst.instanceColor.needsUpdate = true; S.add(inst);
  }
  // stromy
  const cand = [];
  if (B.big){
    // obří mapa: stromy rozházené po lesích celé plochy (bez kolizí, letadla jsou ve vzduchu)
    for (let k=0;k<70000 && cand.length<16000;k++){
      const x = (r()-0.5)*(AIRS - 80), z = (r()-0.5)*(AIRS - 80);
      if (!airForest(MAPK, x, z) || Hgt(x, z) < (B.waterY || 0) + 0.3) continue;
      cand.push([x, z, L.trees(r)]);
    }
  }
  for (let j=0;j<(B.big ? 0 : FN);j++) for (let i=0;i<FN;i++){
    const fi = j*FN+i, inF = FOREST[fi];
    const tries = inF ? (MAPK === 'dzungle' ? 2 : 2) : 0;
    for (let k=0;k<tries;k++){
      if (r() > (MAPK === 'dzungle' ? 0.5 : 0.72)) continue;
      const x = -MAP/2+(i+r())*FC, z = -MAP/2+(j+r())*FC;
      if (clear.some(c => Math.hypot(x-c[0], z-c[1]) < c[2])) continue;
      cand.push([x, z, L.trees(r)]);
    }
    if (L.lone && !inF && r() < 0.018){ const x = -MAP/2+(i+r())*FC, z = -MAP/2+(j+r())*FC; if (roadDist(x,z) > 8 && spawnW(x,z) < 0.2 && capW(x,z) < 0.2 && !clear.some(c => Math.hypot(x-c[0], z-c[1]) < c[2])) cand.push([x, z, 1]); }
  }
  for (const t of ctx.trees){ if (spawnW(t[0], t[1]) < 0.2 && capW(t[0], t[1]) < 0.2 && roadDist(t[0], t[1]) > 6) cand.push(t); }
  const counts = [0,0,0,0,0,0]; cand.forEach(c => counts[c[2]]++);
  const inst = counts.map((n, t) => { if (!n) return null; const m = new THREE.InstancedMesh(treeGeo(t), new THREE.MeshLambertMaterial({vertexColors:true}), n); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.castShadow = t !== 3 || n < 1500; S.add(m); return m; });
  B.treeInst = inst;
  const ci = [0,0,0,0,0,0];
  for (const [x, z, type] of cand){
    const idx = ci[type]++, s = 0.75 + r()*0.65, ry = r()*6.28, y = Hgt(x,z) - 0.25;
    dummy.position.set(x, y, z); dummy.rotation.set(0, ry, 0); dummy.scale.setScalar(s); dummy.updateMatrix();
    inst[type].setMatrixAt(idx, dummy.matrix);
    tint.setRGB(0.85+r()*0.3, 0.85+r()*0.3, 0.85+r()*0.2); inst[type].setColorAt(idx, tint);
    if (B.big){ const sc2 = s*1.6; dummy.scale.setScalar(sc2); dummy.updateMatrix(); inst[type].setMatrixAt(idx, dummy.matrix); continue; }
    const tr = {x, z, y, s, ry, type, idx, inst:inst[type], kind:'tree', r:TREE_INFO[type].r*s, h:TREE_INFO[type].h, fallen:false, fall:0, fx:0, fz:0};
    B.trees.push(tr); addGridObj(tr);
  }
  inst.forEach(m => { if (!m) return; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; });
  // keře
  const bushG = new THREE.IcosahedronGeometry(1, 0); bushG.scale(1, 0.6, 1);
  const bush = new THREE.InstancedMesh(bushG, new THREE.MeshLambertMaterial({color:L.bushC}), L.bushes);
  let bi = 0;
  for (let k=0;k<(B.big ? 0 : L.bushes*5) && bi<L.bushes;k++){
    const x = (r()-0.5)*820, z = (r()-0.5)*820;
    if (roadDist(x,z) < 6 || spawnW(x,z) > 0.3) continue;
    if (MAPK === 'dzungle' && Math.abs(x - riverX(z)) < 16) continue;
    const fi = fIdx(x,z), edge = fi >= 0 && FOREST[fi];
    if (!edge && r() > 0.25) continue;
    dummy.position.set(x, Hgt(x,z)+0.1, z); dummy.rotation.set(0, r()*6, 0); dummy.scale.setScalar((0.7+r()*1.1)*(MAPK === 'dzungle' ? 1.4 : 1)); dummy.updateMatrix();
    bush.setMatrixAt(bi++, dummy.matrix);
  }
  bush.count = bi; S.add(bush);
  // body A, B, C
  B.capMarks = [];
  if (B.mode === 'cap'){
    CAPS.forEach((c, i) => {
      const y = Hgt(c[0], c[1]), g = new THREE.Group(); g.position.set(c[0], y, c[1]);
      const ring = new THREE.Mesh(new THREE.RingGeometry(CAP_R - 0.6, CAP_R, 48), new THREE.MeshBasicMaterial({color:0xffffff, transparent:true, opacity:0.55, depthWrite:false, side:THREE.DoubleSide}));
      ring.rotation.x = -Math.PI/2; ring.position.y = 0.35; g.add(ring);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 9, 8), new THREE.MeshLambertMaterial({color:0xcfcfcf})); pole.position.y = 4.5; g.add(pole);
      const flag = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.6), new THREE.MeshLambertMaterial({color:0xffffff, side:THREE.DoubleSide})); flag.position.set(1.35, 8.1, 0); g.add(flag);
      const lc = document.createElement('canvas'); lc.width = lc.height = 64; const lx = lc.getContext('2d'); lx.fillStyle = '#fff'; lx.font = 'bold 50px sans-serif'; lx.textAlign = 'center'; lx.textBaseline = 'middle'; lx.fillText('ABC'[i], 32, 34);
      const lbl = new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(lc), depthTest:false, transparent:true})); lbl.scale.set(3, 3, 1); lbl.position.y = 11; g.add(lbl);
      S.add(g); B.capMarks.push({g, ring, flag});
    });
  }
}

// voda, vlny a vzdálený obzor pro letecké mapy
function buildAirExtras(S, L){
  const def = MAPDEFS[MAPK];
  B.waterY = def.water;
  if (MAPK === 'ocean'){
    const WS = B.big ? 12000 : 3200, wg = new THREE.PlaneGeometry(WS, WS, B.big ? 340 : 220, B.big ? 340 : 220); wg.rotateX(-Math.PI/2);
    const wm = new THREE.MeshStandardMaterial({color:0x2a5d7c, roughness:0.28, metalness:0.15, envMapIntensity:0.9});
    wm.onBeforeCompile = sh => {
      sh.uniforms.uT = {value:0}; wm.userData.shader = sh;
      const waves = `
        uniform float uT; varying float vWave;
        float wv(vec2 p, vec2 d, float k, float a, float sp){ return a*sin(dot(p, d)*k + uT*sp); }
        float wvd(vec2 p, vec2 d, float k, float a, float sp){ return a*k*cos(dot(p, d)*k + uT*sp); }
      `;
      sh.vertexShader = waves + sh.vertexShader
        .replace('#include <beginnormal_vertex>', `
          vec2 pp = position.xz;
          vec2 d1 = normalize(vec2(1.0, 0.35)), d2 = normalize(vec2(-0.4, 1.0)), d3 = normalize(vec2(0.8, -0.9));
          float dx = wvd(pp,d1,0.03,1.6,0.9)*d1.x + wvd(pp,d2,0.055,0.8,1.3)*d2.x + wvd(pp,d3,0.085,0.35,1.9)*d3.x;
          float dz = wvd(pp,d1,0.03,1.6,0.9)*d1.y + wvd(pp,d2,0.055,0.8,1.3)*d2.y + wvd(pp,d3,0.085,0.35,1.9)*d3.y;
          vec3 objectNormal = normalize(vec3(-dx, 1.0, -dz));`)
        .replace('#include <begin_vertex>', `
          float hw = wv(pp,d1,0.03,1.6,0.9) + wv(pp,d2,0.055,0.8,1.3) + wv(pp,d3,0.085,0.35,1.9);
          vWave = hw; vec3 transformed = vec3(position.x, position.y + hw, position.z);`);
      sh.fragmentShader = 'varying float vWave;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.92, 0.95), smoothstep(1.7, 2.5, vWave)*0.75);`);
    };
    const water = new THREE.Mesh(wg, wm); water.receiveShadow = true; S.add(water); B.waveMat = wm;
    // pěna u břehů ostrovů
    const IK = B.big ? AK : 1;
    for (const [ix0, iz0, r0] of ISLES){ const ix = ix0*IK, iz = iz0*IK, r = r0*IK; const ring = new THREE.Mesh(new THREE.RingGeometry(r*0.95, r*1.25, 40), new THREE.MeshBasicMaterial({color:0xe8f2f4, transparent:true, opacity:0.22, depthWrite:false})); ring.rotation.x = -Math.PI/2; ring.position.set(ix, 0.9, iz); S.add(ring); }
    return;
  }
  // stojatá voda: bažina kalná, horské jezero modré
  const MS = B.big ? AIRS : MAP;
  const wg = new THREE.PlaneGeometry(MS, MS); wg.rotateX(-Math.PI/2);
  const wm = MAPK === 'bazina'
    ? new THREE.MeshStandardMaterial({color:0x3e4630, roughness:0.18, metalness:0.2, transparent:true, opacity:0.9, envMapIntensity:0.7})
    : new THREE.MeshStandardMaterial({color:0x2d5a72, roughness:0.12, metalness:0.25, transparent:true, opacity:0.92, envMapIntensity:0.9});
  const water = new THREE.Mesh(wg, wm); water.position.y = def.water; S.add(water);
  // vzdálená krajina kolem mapy, ať není vidět konec světa
  const SO = MS*4;
  const sk = new THREE.Shape([new THREE.Vector2(-SO,-SO), new THREE.Vector2(SO,-SO), new THREE.Vector2(SO,SO), new THREE.Vector2(-SO,SO)]);
  sk.holes.push(new THREE.Path([new THREE.Vector2(-MS/2,-MS/2), new THREE.Vector2(-MS/2,MS/2), new THREE.Vector2(MS/2,MS/2), new THREE.Vector2(MS/2,-MS/2)]));
  const sg = new THREE.ShapeGeometry(sk); sg.rotateX(-Math.PI/2);
  const skirt = new THREE.Mesh(sg, new THREE.MeshLambertMaterial({color:MAPK === 'bazina' ? 0x4b5233 : 0x55604a})); skirt.position.y = MAPK === 'bazina' ? 18 : 85; S.add(skirt);
  if (MAPK === 'hory'){
    const rr = seeded(77), rock = new THREE.MeshLambertMaterial({color:0x6d6b66}), snow = new THREE.MeshLambertMaterial({color:0xf2f5f8});
    for (let i=0;i<34;i++){
      const ZK = B.big ? AK*0.8 : 1, a = i/34*Math.PI*2 + rr()*0.15, dd = (760 + rr()*700)*ZK, hh = (220 + rr()*260)*(B.big ? 2 : 1), rad = (170 + rr()*170)*ZK;
      const x = Math.sin(a)*dd, z = Math.cos(a)*dd;
      const c = new THREE.Mesh(new THREE.ConeGeometry(rad, hh, 7), rock); c.position.set(x, 85 + hh/2 - 10, z); c.rotation.y = rr()*3; S.add(c);
      const t = new THREE.Mesh(new THREE.ConeGeometry(rad*0.36, hh*0.36, 7), snow); t.position.set(x, 85 + hh - 10 - hh*0.18 + 1, z); t.rotation.y = c.rotation.y; S.add(t);
    }
  }
}
const CAP_R = 18;
function mergeColored(parts){
  let n = 0; const geos = parts.map(([g, col]) => { const ng = g.index ? g.toNonIndexed() : g; n += ng.attributes.position.count; return [ng, col]; });
  const P = new Float32Array(n*3), N = new Float32Array(n*3), C = new Float32Array(n*3); let o = 0;
  for (const [g, col] of geos){
    const c = g.attributes.position.count;
    P.set(g.attributes.position.array, o*3); N.set(g.attributes.normal.array, o*3);
    for (let i=0;i<c;i++){ C[(o+i)*3] = col[0]; C[(o+i)*3+1] = col[1]; C[(o+i)*3+2] = col[2]; }
    o += c;
  }
  const m = new THREE.BufferGeometry();
  m.setAttribute('position', new THREE.BufferAttribute(P,3)); m.setAttribute('normal', new THREE.BufferAttribute(N,3)); m.setAttribute('color', new THREE.BufferAttribute(C,3));
  return m;
}
