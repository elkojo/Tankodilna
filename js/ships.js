'use strict';
/* ================= LODĚ ================= */
const isShip = d => !!(d && CHASSIS[d.chassis] && CHASSIS[d.chassis].ship);
/* trup lodi z příčných řezů (loft) */
function hullLoft(c, part){
  const L = c.L, W = c.W, fb = c.H, dr = c.clr, o = c.hull;
  const NS = 34, K = part === 'lower' ? 3 : 6;
  const halfB = u => {
    let b;
    if (o.stern === 'counter' && u < 0.12) b = 0.15 + 0.85*Math.sqrt(1 - Math.pow(1 - u/0.12, 2));
    else if (u < o.transom) b = 0.8 + 0.2*(u/o.transom);
    else if (u < o.bow) b = 1;
    else { const k = (u-o.bow)/(1-o.bow); b = Math.pow(Math.cos(k*Math.PI/2), o.fine); }
    return Math.max(0.02, b)*W/2;
  };
  const deckY = u => fb + o.sheer*Math.pow(Math.max(0,(u-0.5)/0.5), 2) + 0.25*Math.pow(Math.max(0,(0.08-u)/0.08),2);
  const draftAt = u => dr*((o.stem === 'plumb' || o.stem === 'ram') ? (u > 0.985 ? 1 - (u-0.985)/0.015*0.5 : (o.stern === 'counter' && u < 0.12 ? 0.1 + 0.9*Math.pow(u/0.12, 1.6) : (u < 0.06 ? 0.65 + u/0.06*0.35 : 1))) : (u > 0.88 ? 1 - (u-0.88)/0.12*0.8 : (o.stern === 'counter' && u < 0.12 ? 0.1 + 0.9*Math.pow(u/0.12, 1.6) : (u < 0.06 ? 0.65 + u/0.06*0.35 : 1))));
  const full = u => u < 0.12 ? 0.55 : u < o.bow ? 1 : Math.max(0, 1 - (u-o.bow)/(1-o.bow)*1.2);
  const X = (u, y) => {
    const d0 = draftAt(u), t = clamp((y + d0)/(deckY(u) + d0), 0, 1), f = full(u);
    const sh = (1-f)*t + f*Math.pow(Math.sin(t*Math.PI/2), 0.45);
    return halfB(u)*sh*(1 + o.flare*t*(u > 0.55 ? 1 : 0.3));
  };
  const pos = [], idx = [];
  const us = []; for (let i=0;i<=NS;i++){ const v = i/NS; us.push(v < 0.5 ? v : 0.5 + (1 - Math.pow(1-(v-0.5)*2, 1.4))*0.5); }
  if (part === 'deck'){
    us.forEach(u => { const y = deckY(u), x = X(u, y), z = (u-0.5)*L; pos.push(-x, y, z, x, y, z); });
    for (let i=0;i<NS;i++){ const a = i*2, b = a+1, c2 = a+3, d = a+2; idx.push(a, c2, b, a, d, c2); }
    const g0 = new THREE.BufferGeometry(); g0.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g0.setIndex(idx); g0.computeVertexNormals();
    const uvd = []; for (let i=0;i<pos.length;i+=3) uvd.push(pos[i]*0.16, pos[i+2]*0.05);
    g0.setAttribute('uv', new THREE.Float32BufferAttribute(uvd, 2));
    return {geo:g0, deckY, X, halfB};
  } else {
    const yr = u => part === 'lower' ? [-draftAt(u), 0.35] : [0.35, deckY(u)];
    const stride = 2*(K+1);
    us.forEach(u => {
      const [y0, y1] = yr(u), z = (u-0.5)*L;
      for (const s of [-1,1]) for (let k=0;k<=K;k++){ const y = y0 + (y1-y0)*k/K; pos.push(s*X(u,y), y, z); }
    });
    const id = (i, s, k) => i*stride + (s > 0 ? K+1 : 0) + k;
    for (let i=0;i<NS;i++) for (let k=0;k<K;k++){
      for (const s of [-1,1]){
        const a = id(i,s,k), b = id(i+1,s,k), c2 = id(i+1,s,k+1), d = id(i,s,k+1);
        if (s > 0) idx.push(a, c2, b, a, d, c2); else idx.push(a, b, c2, a, c2, d);
      }
    }
    for (const [i, dir] of [[0,-1],[NS,1]]){
      const u = us[i], [y0, y1] = yr(u), cIdx = pos.length/3; pos.push(0, (y0+y1)/2, (u-0.5)*L);
      const ring = []; for (let k=0;k<=K;k++) ring.push(id(i,1,k)); for (let k=K;k>=0;k--) ring.push(id(i,-1,k));
      for (let q=0;q<ring.length;q++){ const a = ring[q], b = ring[(q+1)%ring.length]; idx.push(cIdx, a, b, cIdx, b, a); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx); g.computeVertexNormals();
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length/3*2), 2));
  return {geo:g, deckY, X, halfB};
}
function gunHouseDims(g, W){
  const nb = g.barrels.length;
  const tw = clamp(nb*(0.42 + g.cal*0.0052) + 0.7, 1.1, W*0.78);
  const tl = clamp(tw*1.15 + g.cal*0.004, 1.3, W*0.95);
  const th = clamp(0.9 + g.cal*0.0042, 1.0, 3.0);
  return {tw, tl, th};
}
function deckTexture(wood){
  const k = wood ? 'w' : 's'; deckTexture.c = deckTexture.c || {};
  if (deckTexture.c[k]) return deckTexture.c[k];
  return deckTexture.c[k] = canvasTex(64, 128, (x, w, h) => {
    const r = seeded(wood ? 3 : 4);
    if (wood){ for (let i=0;i<8;i++){ const v = 0.85 + r()*0.2; x.fillStyle = `rgb(${140*v|0},${120*v|0},${86*v|0})`; x.fillRect(i*8, 0, 8, h); x.fillStyle = 'rgba(40,30,20,0.55)'; x.fillRect(i*8, 0, 1, h); for (let j=0;j<3;j++){ x.fillRect(i*8, r()*h, 8, 1); } } }
    else { x.fillStyle = '#5b5e5f'; x.fillRect(0,0,w,h); for (let i=0;i<400;i++){ x.fillStyle = `rgba(${r()<0.5?0:255},${r()<0.5?0:255},${r()<0.5?0:255},0.05)`; x.fillRect(r()*w, r()*h, 2, 2); } x.strokeStyle = 'rgba(0,0,0,0.2)'; x.strokeRect(0.5,0.5,w-1,h-1); }
  }, 1, 1);
}
function woodDeckMat(){ return woodDeckMat.m || (woodDeckMat.m = new THREE.MeshStandardMaterial({color:0x8c7a58, roughness:0.92})); }
function buildShip(d){
  const c = CHASSIS[d.chassis], t = TURRETS[d.turret], g = GUNS[d.gun], LY = c.layout, gk = d.gun;
  const W = c.W, L = c.L, fb = c.H, dr = c.clr;
  const camo = new THREE.MeshStandardMaterial({map:camoTex(d, true), roughness:0.68, metalness:0.2}); camo.userData.tri = true;
  const camoD = camo.clone(); camoD.side = THREE.DoubleSide; camoD.userData.tri = true;
  const red = new THREE.MeshStandardMaterial({color:0x5b2620, roughness:0.8});
  const boot = new THREE.MeshStandardMaterial({color:0x202224, roughness:0.8});
  const deckTex = deckTexture(c.woodDeck);
  const deckM = new THREE.MeshStandardMaterial({map:deckTex, color:0xffffff, roughness:0.9});
  const white = new THREE.MeshStandardMaterial({color:0xe6e2d6, roughness:0.7});
  const glass = new THREE.MeshStandardMaterial({color:0x1d2a30, roughness:0.2, metalness:0.5});
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const add = (p, geo, mat, x=0, y=0, z=0, rx=0, ry=0, rz=0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x,y,z); m.rotation.set(rx,ry,rz); p.add(m); return m; };
  const box = (w,h,l) => new THREE.BoxGeometry(w,h,l);
  const zAt = u => (u-0.5)*L;
  // trup
  const up = hullLoft(c, 'upper'), lo = hullLoft(c, 'lower'), dk = hullLoft(c, 'deck');
  add(body, up.geo, camo); add(body, lo.geo, red); add(body, dk.geo, deckM, 0, 0.02, 0);
  const deckAt = u => up.deckY(u), xAt = (u, y) => up.X(u, y);
  // pruh u čáry ponoru
  for (const s of [-1,1]){
    const pts = []; for (let i=0;i<=24;i++){ const u = 0.03 + i/24*0.9; pts.push(new V3(s*(xAt(u,0.4)+0.02), 0.4, zAt(u))); }
    const curve = new THREE.CatmullRomCurve3(pts); add(body, new THREE.TubeGeometry(curve, 48, 0.09, 4, false), boot);
  }
  // lana a zábradlí (čáry)
  const rig = [];
  const line = (a, b) => rig.push(a.x, a.y, a.z, b.x, b.y, b.z);
  const rod = (a, b, r, mat) => { const dv = b.clone().sub(a), len = dv.length(); const gg = new THREE.CylinderGeometry(r, r, len, 6); const m2 = new THREE.Mesh(gg, mat); m2.position.copy(a).add(b).multiplyScalar(0.5); m2.quaternion.setFromUnitVectors(new V3(0,1,0), dv.normalize()); body.add(m2); };
  for (const s of [-1,1]){
    let prev = null;
    for (let i=0;i<=40;i++){
      const u = 0.03 + i/40*0.94, y = deckAt(u), x = s*(xAt(u, y) - 0.12), z = zAt(u), top = new V3(x, y+1.05, z);
      if (prev) line(prev, top);
      if (i % 2 === 0) line(new V3(x, y, z), top);
      prev = top;
    }
  }
  // kotvy, kotevní řetězy a vrátek
  const au = (c.hull.stem === 'plumb' || c.hull.stem === 'ram') ? 0.94 : 0.9;
  if (c.hull.stem === 'ram'){ const rg = new THREE.ConeGeometry(W*0.07, L*0.07, 10); rg.rotateX(Math.PI/2); add(body, rg, red, 0, -dr*0.45, zAt(1) + L*0.02).scale.y = 0.6; }
  for (const s of [-1,1]){
    const ay = deckAt(au) - Math.max(1.2, fb*0.3), ax = s*(xAt(au, ay) + 0.12), az = zAt(au);
    const ag = new THREE.Group(); ag.position.set(ax, ay, az); body.add(ag);
    add(ag, new THREE.CylinderGeometry(0.1,0.1,1.8,6), MAT.dark, 0, -0.9, 0);
    add(ag, new THREE.TorusGeometry(0.18,0.05,6,10), MAT.dark, 0, 0.1, 0, 0, Math.PI/2, 0);
    add(ag, new THREE.TorusGeometry(0.6,0.09,6,14,Math.PI), MAT.dark, 0, -1.55, 0, 0, Math.PI/2, Math.PI);
    for (const sz of [-1,1]) add(ag, box(0.08,0.42,0.34), MAT.dark, 0, -1.4, sz*0.6, sz*0.5, 0, 0);
    add(ag, box(0.1,0.1,1.3), MAT.dark, 0, -0.2, 0);
    mergeChildren(ag);
    add(body, cylX(0.32,0.32,0.3,12), MAT.dark, s*(xAt(au, ay+0.3)+0.02), ay+0.3, az);
    const wx = s*0.7, wz = zAt(au - 0.04), wy = deckAt(au - 0.04);
    rod(new V3(s*(xAt(au, deckAt(au)) - 0.4), deckAt(au)+0.1, az), new V3(wx, wy+0.25, wz), 0.09, MAT.dark);
    add(body, new THREE.CylinderGeometry(0.45,0.5,0.6,12), MAT.metal, wx, wy+0.3, wz);
  }
  add(body, cylX(0.35,0.35,1.6,10), MAT.dark, 0, deckAt(au-0.04)+0.45, zAt(au-0.04));
  // okénka a bílý pruh
  if (c.portholes){
    const pg = new THREE.CylinderGeometry(0.17,0.17,0.06,8); pg.rotateZ(Math.PI/2);
    for (let row=0; row<c.portholes; row++){
      const py = fb*(0.62 - row*0.22);
      for (const s of [-1,1]) for (let u=0.1; u<0.9; u += 1.5/L) add(body, pg, glass, s*(xAt(u, py)+0.02), py, zAt(u));
    }
  }
  if (c.band) for (const s of [-1,1]){
    const pts = []; for (let i=0;i<=30;i++){ const u = 0.02 + i/30*0.95, yy = deckAt(u) - 0.55; pts.push(new V3(s*(xAt(u, yy)+0.03), yy, zAt(u))); }
    add(body, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.12, 4, false), white);
  }
  for (let i=0;i<4;i++) for (const s of [-1,1]) add(body, new THREE.CylinderGeometry(0.12,0.14,0.35,8), MAT.dark, s*(xAt(0.2+i*0.2, fb)-0.6), deckAt(0.2+i*0.2)+0.17, zAt(0.2+i*0.2));
  add(body, new THREE.CylinderGeometry(0.04,0.05,3,6), MAT.dark, 0, deckAt(0.995)+1.5, zAt(0.985));
  add(body, new THREE.CylinderGeometry(0.04,0.05,3,6), MAT.dark, 0, deckAt(0.01)+1.5, zAt(0.015));
  const boatG = new THREE.SphereGeometry(1, 14, 8, 0, Math.PI*2, Math.PI/2, Math.PI/2);
  const boatCover = new THREE.MeshStandardMaterial({color:0x8a7a5a, roughness:0.9});
  const lifeboat = (x, y, z, s2, len) => {
    const bl = len || clamp(L*0.045, 3.2, 6.5);
    const g2 = new THREE.Group(); g2.position.set(x, y, z); body.add(g2);
    add(g2, boatG, white, 0, 0.55, 0).scale.set(0.8, 0.55, bl/2);
    add(g2, box(1.4, 0.1, bl*0.82), boatCover, 0, 0.58, 0);
    add(g2, box(0.08, 0.12, bl*0.9), MAT.dark, 0.78, 0.52, 0); add(g2, box(0.08, 0.12, bl*0.9), MAT.dark, -0.78, 0.52, 0);
    for (const ez of [-1,1]){
      add(g2, box(0.12, 2.0, 0.12), MAT.dark, -s2*1.1, 0.4, ez*bl*0.38);
      add(g2, box(1.2, 0.1, 0.1), MAT.dark, -s2*0.55, 1.4, ez*bl*0.38);
      add(g2, box(0.03, 0.85, 0.03), MAT.dark, 0, 0.98, ez*bl*0.38);
    }
    mergeChildren(g2);
  };
  const vent = (x, y, z, mat, sc = 1, ry = 0) => {
    const g2 = new THREE.Group(); g2.position.set(x, y, z); g2.rotation.y = ry; body.add(g2);
    add(g2, new THREE.CylinderGeometry(0.22*sc, 0.26*sc, 1.7*sc, 10), mat, 0, 0.85*sc, 0);
    add(g2, new THREE.TorusGeometry(0.3*sc, 0.22*sc, 8, 10, Math.PI/2), mat, 0, 1.7*sc, 0.3*sc, 0, Math.PI/2, Math.PI);
    add(g2, cylZ(0.32*sc, 0.26*sc, 0.3*sc, 10), mat, 0, 2.0*sc, 0.42*sc);
    add(g2, cylZ(0.24*sc, 0.24*sc, 0.05*sc, 10), MAT.dark, 0, 2.0*sc, 0.58*sc);
    mergeChildren(g2);
  };
  // můstek / nástavba (volitelný styl)
  const B = LY.bridge;
  const bStyle = (d.bridge && d.bridge !== 'auto') ? d.bridge : ((LY.style && LY.style.bridge) || 'classic');
  const fStyle = (d.funnel && d.funnel !== 'auto') ? d.funnel : ((LY.style && LY.style.funnel) || 'round');
  // volný prostor mezi věžemi (nástavba nesmí zakrýt děla)
  const gd0 = gunHouseDims(g, W), tR = Math.max(gd0.tw, gd0.tl)*0.62 + 0.8;
  let regA = zAt(0.06), regF = zAt(0.94);
  for (const T0 of LY.turrets){ const tz0 = zAt(T0.u); if (T0.u > B.u) regF = Math.min(regF, tz0 - tR); else regA = Math.max(regA, tz0 + tR); }
  if (regF - regA < 3){ const mid = (regA + regF)/2; regA = mid - 1.5; regF = mid + 1.5; }
  const regL = regF - regA, regC = (regA + regF)/2;
  const longStyle = ['liner','ferry','oldliner'].includes(bStyle);
  const FR = {classic:0.36, tower:0.3, pagoda:0.32, modern:0.45, low:0.3, box:0.42, liner:0.74, ferry:0.7, oldliner:0.72, oldbridge:0.2, aft:0.32, trawler:0.45, tug:0.45, sails:0.22}[bStyle] || 0.36;
  const SL = clamp(regL*FR, Math.min(2.4, regL*0.9), regL*0.95);
  const fCount = fStyle === 'liner' ? 4 : fStyle === 'tall' ? 3 : (fStyle === 'round' || fStyle === 'cap' || fStyle === 'steamer') ? Math.max(1, (LY.funnels || []).length) : 1;
  const fSpace = (longStyle || bStyle === 'sails') ? 0 : Math.max(2.5, W*0.3*fCount);
  let bz;
  if (longStyle || bStyle === 'sails') bz = regC;
  else if (bStyle === 'aft') bz = Math.min(regA + fSpace + SL/2 + 0.3, regF - SL/2);
  else bz = Math.max(regF - SL/2 - 0.3 - (bStyle === 'aft' ? 0 : 0), regA + SL/2);
  const by = deckAt(bz/L + 0.5), uB = bz/L + 0.5;
  let topY = by + 2, mastOnBridge = false, supZ0 = bz - L*0.07, supZ1 = bz + L*0.07, skipDir = false;
  const smoke = [], buff = new THREE.MeshStandardMaterial({color:0xc89a5a, roughness:0.7});
  const windows = (w, y, l, zz) => { for (const s of [-1,1]) add(body, box(0.05, 0.28, l*0.75), glass, s*(w/2+0.01), y, zz); };
  if (bStyle === 'classic' || bStyle === 'tower' || bStyle === 'pagoda'){
    const lv = bStyle === 'classic' ? Math.max(B.levels, Math.min(6, Math.round(L/20))) : Math.min(2, B.levels);
    for (let i=0;i<lv;i++){
      const w = W*(B.w || 0.6)*(1 - i*0.09), h = 1.5, l = Math.max(2.2, SL*(1 - i*0.1));
      add(body, box(w, h, l), camo, 0, by + i*1.5 + h/2, bz - i*l*0.06); windows(w, by + i*1.5 + h*0.6, l, bz - i*l*0.06);
    }
    let y = by + lv*1.5;
    if (bStyle === 'tower'){
      const th2 = Math.max(4, B.levels*1.6), tr = Math.max(0.9, W*0.1);
      add(body, new THREE.CylinderGeometry(tr*0.85, tr, th2, 14), camo, 0, y + th2/2, bz);
      for (let i=1;i<4;i++) add(body, new THREE.CylinderGeometry(tr*1.7, tr*1.7, 0.12, 16), MAT.dark, 0, y + th2*i/4, bz);
      y += th2;
    } else if (bStyle === 'pagoda'){
      const n = Math.max(5, B.levels + 2);
      for (let i=0;i<n;i++){
        const w = W*(0.42 - i*0.035), l = Math.max(1.6, SL*0.6*(1 - i*0.08)), zz = bz + Math.sin(i*1.7)*0.6;
        add(body, box(w, 1.2, l), camo, 0, y + i*1.25 + 0.6, zz);
        add(body, box(w*1.35, 0.1, l*1.25), MAT.dark, 0, y + i*1.25 + 1.22, zz + 0.2);
        if (i % 2) windows(w, y + i*1.25 + 0.75, l, zz);
      }
      y += n*1.25;
    }
    const w = W*(B.w || 0.6)*(bStyle === 'classic' ? 0.6 : 0.4), l = Math.max(2.2, SL*0.45), h = 1.7;
    add(body, sideExtrude([[-l/2,0],[l/2,0],[l/2+0.35,h*0.55],[l/2,h],[-l/2,h]], w), camo, 0, y, bz);
    add(body, box(w*1.01, 0.42, 0.1), glass, 0, y+h*0.62, bz+l/2+0.14, -0.35, 0, 0);
    add(body, box(Math.min(W*0.98, w*1.7), 0.12, 1.0), camo, 0, y+h*0.45, bz+l*0.25);
    topY = y + h;
  } else if (bStyle === 'modern'){
    const w = W*0.72, l = SL, h = 2.4 + W*0.14 + L*0.015;
    add(body, sideExtrude([[-l/2,0],[l/2,0],[l/2-h*0.35,h],[-l/2+h*0.2,h]], w), camo, 0, by, bz);
    add(body, box(w*0.8, 0.4, 0.1), glass, 0, by+h*0.78, bz+l/2-h*0.3, -0.33, 0, 0);
    const mh = 4 + L*0.08, mw = w*0.55;
    add(body, new THREE.ConeGeometry(mw*0.75, mh, 4, 1), camo, 0, by+h+mh/2, bz-l*0.08, 0, Math.PI/4, 0);
    for (const s of [-1,1]) add(body, box(0.1, 1.6, 1.6), MAT.dark, s*mw*0.36, by+h+mh*0.35, bz-l*0.08+0.3, 0.15, 0, s*0.35);
    add(body, new THREE.CylinderGeometry(0.06,0.08,3,6), MAT.dark, 0, by+h+mh+1.5, bz-l*0.08);
    add(body, box(2.2, 0.5, 0.12), MAT.metal, 0, by+h+mh+0.4, bz-l*0.08);
    topY = by + h + 1; mastOnBridge = true;
  } else if (bStyle === 'low'){
    const w = W*0.45, l = SL, h = 1.4;
    add(body, box(w, h, l), camo, 0, by+h/2, bz); windows(w, by+h*0.6, l, bz);
    add(body, box(w*1.01, 0.4, 0.08), glass, 0, by+h*0.65, bz+l/2+0.02);
    for (const s of [-1,1]) add(body, box(0.05, 0.6, l), MAT.dark, s*w/2, by+h+0.3, bz);
    add(body, box(w, 0.6, 0.05), MAT.dark, 0, by+h+0.3, bz+l/2);
    topY = by + h + 0.6;
  } else if (bStyle === 'box'){
    const w = W*0.86, l = SL;
    for (let i=0;i<3;i++){
      const ww = w*(1 - i*0.06), y = by + i*1.6;
      add(body, box(ww, 1.6, l*(1 - i*0.1)), white, 0, y+0.8, bz);
      add(body, box(ww*1.005, 0.35, l*(1 - i*0.1)*0.9), glass, 0, y+1.0, bz);
    }
    add(body, box(w*1.1, 0.12, 1.2), white, 0, by+4.5, bz+l*0.3);
    topY = by + 4.8;
  }
  if (bStyle === 'liner'){
    const lv = clamp(Math.round(L/42), 2, 3), lenL = SL;
    for (let i=0;i<lv;i++){
      const w = W*(i === 0 ? 0.8 : 0.74 - i*0.04), l = lenL*(1 - i*0.08), y = by + i*2;
      add(body, box(w, 2, l), white, 0, y+1, bz);
      for (const s of [-1,1]) add(body, box(0.05, 0.5, l*0.94), glass, s*(w/2+0.01), y+1.1, bz);
      add(body, box(w*1.02, 0.08, l*1.01), MAT.dark, 0, y+2.01, bz);
    }
    add(body, box(W*0.6, 1.8, 3), white, 0, by+lv*2+0.9, bz+lenL*0.42);
    add(body, box(W*0.62, 0.4, 0.1), glass, 0, by+lv*2+1.1, bz+lenL*0.42+1.52);
    add(body, box(W*0.95, 0.1, 1.4), white, 0, by+lv*2+0.6, bz+lenL*0.42+0.4);
    const nb = Math.max(4, Math.round(lenL/7));
    for (const s of [-1,1]) for (let i=0;i<nb;i++){
      const zz = bz - lenL*0.45 + i*(lenL*0.9/(nb-1));
      lifeboat(s*W*0.37, by+lv*2, zz, s, 3.6);
    }
    topY = by + lv*2 + 1.8; supZ0 = bz - lenL/2; supZ1 = bz + lenL/2; skipDir = true;
  } else if (bStyle === 'oldbridge'){
    const woodB = new THREE.MeshStandardMaterial({color:0x7a5b3a, roughness:0.85}), canvasM = new THREE.MeshStandardMaterial({color:0xd8d0b8, roughness:0.95});
    const w = W*0.42, l = Math.min(SL, Math.max(3, W*0.5)), h = 2.0;
    add(body, box(w, h, l), woodB, 0, by+h/2, bz); windows(w, by+h*0.6, l, bz);
    add(body, box(w*1.04, 0.1, l*1.04), MAT.dark, 0, by+h+0.05, bz);
    const pw = Math.min(W*0.95, w*2.2), pl = 2.4, py = by + h + 1.5, pz = bz + l*0.2;
    add(body, box(pw, 0.12, pl), woodB, 0, py, pz);
    for (const sx of [-1,1]) for (const sz of [-1,1]) add(body, box(0.12, py - by, 0.12), MAT.dark, sx*pw*0.45, by + (py-by)/2, pz + sz*pl*0.4);
    add(body, box(pw, 0.9, 0.05), canvasM, 0, py+0.5, pz+pl/2);
    for (const sx of [-1,1]) add(body, box(0.05, 0.9, pl), canvasM, sx*pw/2, py+0.5, pz);
    add(body, new THREE.CylinderGeometry(0.2,0.25,1,8), MAT.metal, 0, py+0.55, pz+0.4);
    add(body, new THREE.TorusGeometry(0.4,0.05,6,12), woodB, 0, py+0.9, pz-0.2);
    for (const sx of [-1,1]){ add(body, cylZ(0.3,0.35,0.6,10,true), MAT.metal, sx*pw*0.42, py+0.45, pz); add(body, new THREE.CylinderGeometry(0.31,0.31,0.05,10), glass, sx*pw*0.42, py+0.45, pz+0.62, Math.PI/2, 0, 0); }
    topY = py + 1; supZ0 = bz - l/2; supZ1 = pz + pl/2; skipDir = true;
  } else if (bStyle === 'oldliner'){
    const lenL = SL, w = W*0.66, wood = new THREE.MeshStandardMaterial({color:0x8a6a44, roughness:0.85});
    add(body, box(w, 2.2, lenL), white, 0, by+1.1, bz);
    const nw = Math.floor(lenL/1.6);
    for (const s of [-1,1]) for (let i=0;i<nw;i++) add(body, box(0.05, 0.7, 0.8), glass, s*(w/2+0.01), by+1.3, bz - lenL/2 + 0.9 + i*1.6);
    add(body, box(W*0.84, 0.14, lenL*0.92), wood, 0, by+2.27, bz);
    const np = Math.floor(lenL*0.9/2.2);
    for (const s of [-1,1]) for (let i=0;i<=np;i++) add(body, box(0.12, 2, 0.12), white, s*W*0.41, by+3.3, bz - lenL*0.45 + i*(lenL*0.9/np));
    add(body, box(W*0.86, 0.14, lenL*0.88), white, 0, by+4.35, bz);
    add(body, box(w*0.55, 1.8, lenL*0.45), white, 0, by+5.3, bz - lenL*0.1);
    for (const s of [-1,1]) for (let i=0;i<Math.floor(lenL*0.45/1.6);i++) add(body, box(0.05, 0.6, 0.7), glass, s*(w*0.275+0.01), by+5.4, bz - lenL*0.1 - lenL*0.2 + 0.8 + i*1.6);
    add(body, box(w*0.6, 1.9, 2.8), wood, 0, by+5.35, bz + lenL*0.4);
    add(body, box(w*0.62, 0.5, 0.06), glass, 0, by+5.7, bz + lenL*0.4 + 1.42);
    const nb = Math.max(2, Math.round(lenL/8));
    for (const s of [-1,1]) for (let i=0;i<nb;i++){ const zz = bz - lenL*0.4 + i*(lenL*0.75/Math.max(1,nb-1)); lifeboat(s*W*0.37, by+4.45, zz, s, 3.2); }
    for (const [vx, vz] of [[-0.25,0.3],[0.25,0.3],[-0.25,-0.35],[0.25,-0.35]]){
      const vg = new THREE.CylinderGeometry(0.25,0.28,2,10); add(body, vg, white, vx*W, by+5.4, bz + vz*lenL);
      add(body, new THREE.TorusGeometry(0.32,0.16,8,10,Math.PI/2), white, vx*W, by+6.4, bz + vz*lenL + 0.32, 0, Math.PI/2, Math.PI);
    }
    topY = by + 6.3; supZ0 = bz - lenL/2; supZ1 = bz + lenL/2; skipDir = true;
  } else if (bStyle === 'aft'){
    const lv = Math.max(4, Math.min(7, Math.round(L/16))), w = W*0.86, l = SL;
    for (let i=0;i<lv;i++){ const y = by + i*1.8; add(body, box(w, 1.8, l), white, 0, y+0.9, bz); add(body, box(w*1.005, 0.4, l*1.005), glass, 0, y+1.15, bz); }
    add(body, box(W*1.02, 0.15, 1.8), white, 0, by+lv*1.8+0.1, bz+l*0.3);
    add(body, box(W*0.6, 0.45, 0.1), glass, 0, by+lv*1.8-0.6, bz+l/2+0.06);
    add(body, new THREE.CylinderGeometry(0.1,0.15,5,6), MAT.dark, 0, by+lv*1.8+2.5, bz-0.5);
    add(body, box(2.4, 0.4, 0.12), MAT.metal, 0, by+lv*1.8+3.8, bz-0.5);
    topY = by + lv*1.8; supZ0 = bz - l/2; supZ1 = bz + l/2; skipDir = true;
  } else if (bStyle === 'ferry'){
    const lv = clamp(Math.round(L/40), 2, 3), lenL = SL;
    for (let i=0;i<lv;i++){
      const w = W*(0.86 - i*0.05), l = lenL*(1 - i*0.08), y = by + i*2.1;
      add(body, box(w, 2.1, l), white, 0, y+1.05, bz);
      for (const s of [-1,1]) add(body, box(0.05, 0.9, l*0.92), glass, s*(w/2+0.01), y+1.15, bz);
      add(body, box(w*0.92, 0.9, 0.05), glass, 0, y+1.15, bz+l/2+0.01);
    }
    add(body, box(W*1.0, 0.15, 2), white, 0, by+lv*2.1+0.1, bz+lenL*0.42);
    add(body, new THREE.ConeGeometry(1.4, 5, 4), white, 0, by+lv*2.1+2.5, bz+lenL*0.3, 0, Math.PI/4, 0);
    topY = by + lv*2.1; supZ0 = bz - lenL/2; supZ1 = bz + lenL/2; skipDir = true;
  } else if (bStyle === 'trawler' || bStyle === 'tug'){
    const tug = bStyle === 'tug', w = W*(tug ? 0.55 : 0.5), l = SL;
    add(body, box(W*0.62, 1.5, l*1.4), white, 0, by+0.75, bz);
    const hh = tug ? 2.2 : 1.8;
    add(body, box(w, hh, l), white, 0, by+1.5+hh/2, bz);
    for (const s of [-1,1]) add(body, box(0.05, 0.6, l*0.8), glass, s*(w/2+0.01), by+1.5+hh*0.6, bz);
    add(body, box(w*0.85, 0.6, 0.05), glass, 0, by+1.5+hh*0.6, bz+l/2+0.01);
    add(body, box(w*1.1, 0.12, l*1.1), MAT.dark, 0, by+1.5+hh+0.06, bz);
    topY = by + 1.5 + hh;
    if (tug){
      for (const s of [-1,1]) for (let i=0;i<6;i++){ const u = 0.2 + i*0.12; add(body, new THREE.TorusGeometry(0.35,0.16,6,10), MAT.rubber, s*(xAt(u, fb*0.6)+0.15), fb*0.55, zAt(u), 0, Math.PI/2, 0); }
      add(body, new THREE.CylinderGeometry(0.35,0.4,0.8,10), MAT.dark, 0, deckAt(0.2)+0.4, zAt(0.2));
    } else {
      const gz = zAt(0.06), gy = deckAt(0.06);
      for (const s of [-1,1]) add(body, box(0.25, 5, 0.25), MAT.dark, s*W*0.32, gy+2.4, gz, 0.15, 0, -s*0.1);
      add(body, box(W*0.75, 0.3, 0.3), MAT.dark, 0, gy+4.8, gz+0.35);
      add(body, cylX(0.8,0.8,W*0.5,12), MAT.metal, 0, gy+0.9, zAt(0.18));
    }
    supZ0 = bz - l*0.7; supZ1 = bz + l*0.7; skipDir = true;
  } else if (bStyle === 'sails'){
    const wood = new THREE.MeshStandardMaterial({color:0x4a3826, roughness:0.9});
    const sail = new THREE.MeshStandardMaterial({color:0xece6d4, roughness:0.85, side:THREE.DoubleSide});
    const mastU = [0.85, 0.5, 0.15].map(f => (regA + regL*f)/L + 0.5);
    mastU.forEach((mu, mi) => {
      const mz = zAt(mu), my = deckAt(mu), mh = Math.max(12, L*(mi === 1 ? 0.6 : 0.54));
      const mg = new THREE.CylinderGeometry(0.12, 0.3, mh, 8); mg.translate(0, mh/2, 0); add(body, mg, wood, 0, my, mz);
      for (let k=0;k<4;k++){
        const yy = my + mh*(0.3 + 0.17*k), yw = W*(1.9 - k*0.32);
        add(body, cylX(0.09, 0.09, yw, 6), wood, 0, yy, mz);
        const sh2 = mh*0.15, sg = new THREE.CylinderGeometry(yw*1.6, yw*1.6, sh2, 16, 1, true, -0.3, 0.6);
        add(body, sg, sail, 0, yy - sh2*0.55, mz - yw*1.6 + 0.4);
      }
      add(body, new THREE.CylinderGeometry(0.9, 0.9, 0.12, 10), wood, 0, my + mh*0.28, mz);
      for (const s2 of [-1,1]) for (const dz of [-1.5, 0, 1.5]){ const du = clamp(mu + dz/L, 0.03, 0.97), dy = deckAt(du); line(new V3(0, my+mh*0.85, mz), new V3(s2*(xAt(du, dy)-0.1), dy+0.2, zAt(du))); }
      line(new V3(0, my+mh, mz), new V3(0, deckAt(mi === 0 ? 0.99 : 0.03)+0.5, zAt(mi === 0 ? 0.99 : 0.03)));
    });
    const bs = new THREE.CylinderGeometry(0.1, 0.22, L*0.22, 6); bs.translate(0, L*0.11, 0);
    add(body, bs, wood, 0, deckAt(0.97)+0.2, zAt(0.97), 1.2, 0, 0);
    for (let k=0;k<2;k++){
      const tri = new THREE.Shape(); const fz = zAt(mastU[0]), tz2 = zAt(1) + L*0.1*(1 - k*0.4), fy2 = deckAt(mastU[0]) + Math.max(6, L*0.22)*(1 - k*0.25);
      tri.moveTo(fz, fy2); tri.lineTo(tz2, deckAt(0.99)+0.5+k*1.5); tri.lineTo(fz+1, deckAt(mastU[0])+2); tri.closePath();
      const tg2 = new THREE.ShapeGeometry(tri); tg2.rotateY(-Math.PI/2); add(body, tg2, sail, 0.02*k, 0, 0);
    }
    add(body, box(W*0.45, 1.6, L*0.08), wood, 0, by+0.8, bz);
    topY = by + 1.6; supZ0 = bz - L*0.05; supZ1 = bz + L*0.05; skipDir = true;
  }
  // dálkoměr / ředitelna palby
  if (bStyle !== 'box' && bStyle !== 'low' && !skipDir){
    add(body, new THREE.CylinderGeometry(0.7,0.8,0.8,12), camo, 0, topY+0.4, bz-1);
    add(body, cylX(0.18,0.18,Math.min(W*0.7, 2.5+L*0.04),10), MAT.dark, 0, topY+0.75, bz-1);
    topY += 0.8;
  }
  // komíny (volitelný styl)
  const fl = LY.funnels || [], f0 = fl[0] || {};
  let zoneA, zoneF;
  if (longStyle){ zoneA = bz - SL*0.36; zoneF = bz + SL*0.32; }
  else if (bStyle === 'aft'){ zoneA = regA + 0.2; zoneF = bz - SL/2 - 0.3; }
  else { zoneA = regA + 0.3; zoneF = bz - SL/2 - 0.3; }
  if (zoneF - zoneA < 1.2){ const m = (zoneA + zoneF)/2; zoneA = m - 0.6; zoneF = m + 0.6; }
  const fBase = [...Array(fCount)].map((_, k) => ({u:(zoneF - (k+0.5)*(zoneF-zoneA)/fCount)/L + 0.5, r:Math.min(f0.r || 0.11, ((zoneF-zoneA)/fCount)/W*0.32 + 0.02), h:f0.h || 1}));
  const fu = fBase.reduce((a, f) => a + f.u, 0)/fBase.length;
  const roundFunnel = (F, capStyle, linerF, noSmoke) => {
    const fz = zAt(F.u), fy = deckAt(F.u), fr = W*(F.r || 0.11), fh = (F.h || 1)*Math.max(3, L*0.07);
    const fm = linerF ? buff : camo, baseY = linerF ? (bStyle === 'liner' ? topY - 1.8 : topY - 0.2) : fy;
    add(body, new THREE.CylinderGeometry(fr*1.25,fr*1.4,1.2,16), fm, 0, baseY+0.6, fz).scale.z = 1.5;
    const fg = new THREE.CylinderGeometry(fr*0.95,fr,fh,18); fg.translate(0, fh/2, 0);
    add(body, fg, fm, 0, baseY+1.1, fz, -0.1, 0, 0).scale.z = 1.45;
    if (!noSmoke) smoke.push(new V3(0, baseY+1.1+fh*0.995, fz - fh*0.1));
    for (const px of [-fr*0.5, fr*0.5]){ const pp = new THREE.CylinderGeometry(0.07,0.07,fh*0.95,6); pp.translate(px, fh*0.48, fr*1.48); add(body, pp, MAT.metal, 0, baseY+1.1, fz, -0.1, 0, 0); }
    supZ0 = Math.min(supZ0, fz - fr*1.5); supZ1 = Math.max(supZ1, fz + fr*1.5);
    if (linerF){ const cap = new THREE.CylinderGeometry(fr*0.98,fr*0.98,fh*0.18,18); cap.translate(0, fh*0.91, 0); add(body, cap, MAT.dark, 0, baseY+1.12, fz, -0.1, 0, 0).scale.z = 1.47; return; }
    const cap = new THREE.CylinderGeometry(fr*0.98,fr*0.98,0.45,18); cap.translate(0, fh-0.2, 0);
    add(body, cap, MAT.dark, 0, fy+1.15, fz, -0.1, 0, 0).scale.z = 1.47;
    if (capStyle){
      const cp = new THREE.CylinderGeometry(fr*1.45,fr*1.45,0.12,18); cp.translate(0, fh+0.45, 0);
      add(body, cp, MAT.dark, 0, fy+1.1, fz, -0.1, 0, 0).scale.z = 1.5;
      for (let i=0;i<4;i++){ const st = new THREE.CylinderGeometry(0.05,0.05,0.5,4); st.translate(Math.cos(i*1.57)*fr*0.8, fh+0.2, Math.sin(i*1.57)*fr*0.8); add(body, st, MAT.dark, 0, fy+1.1, fz, -0.1, 0, 0); }
    }
  };
  const topY0 = topY;
  if (bStyle === 'sails'){}
  else if (fStyle === 'round' || fStyle === 'cap') fBase.forEach(F => roundFunnel(F, fStyle === 'cap'));
  else if (fStyle === 'steamer'){
    fBase.forEach(F => {
      const fz = zAt(F.u), fy = Math.max(deckAt(F.u), bStyle === 'oldliner' ? topY - 1.9 : 0), fr = W*Math.min(F.r || 0.075, 0.07), fh = Math.max(5, L*0.11)*Math.min(F.h || 1, 1.3);
      const fg = new THREE.CylinderGeometry(fr,fr,fh,16); fg.translate(0, fh/2, 0);
      add(body, fg, buff, 0, fy, fz, -0.12, 0, 0).scale.z = 1.25;
      const cp = new THREE.CylinderGeometry(fr*1.02,fr*1.02,fh*0.16,16); cp.translate(0, fh*0.92, 0);
      add(body, cp, MAT.dark, 0, fy, fz, -0.12, 0, 0).scale.z = 1.27;
      for (const s of [-1,1]){ const st = new THREE.CylinderGeometry(0.03,0.03,fh*0.9,4); st.translate(0, fh*0.45, 0); add(body, st, MAT.dark, s*fr*2.2, fy, fz, -0.12, 0, -s*0.25); }
      smoke.push(new V3(0, fy + fh*Math.cos(0.12), fz - fh*Math.sin(0.12)));
      supZ0 = Math.min(supZ0, fz - fr*1.5); supZ1 = Math.max(supZ1, fz + fr*1.5);
    });
  }
  else if (fStyle === 'liner'){
    const lf = fBase;
    const sorted = lf.slice().sort((a, b) => a.u - b.u);
    lf.forEach(F => roundFunnel(Object.assign({}, F, {r:Math.min(0.065, F.r), h:1.1}), false, true, F === sorted[0]));
  }
  else if (fStyle === 'tall'){
    for (let i=0;i<3;i++){
      const u = fBase[i].u, fz = zAt(u), fy = deckAt(u), fr = Math.min(W*0.065, fBase[i].r*W*0.8), fh = Math.max(5, L*0.11);
      const fg = new THREE.CylinderGeometry(fr,fr,fh,14); fg.translate(0, fh/2, 0);
      add(body, fg, camo, 0, fy, fz, -0.05, 0, 0).scale.z = 1.3; smoke.push(new V3(0, fy+fh, fz-fh*0.05)); supZ0 = Math.min(supZ0, fz-1); supZ1 = Math.max(supZ1, fz+1);
      for (const k of [0.75, 0.97]){ const bnd = new THREE.CylinderGeometry(fr*1.03,fr*1.03,0.3,14); bnd.translate(0, fh*k, 0); add(body, bnd, MAT.dark, 0, fy, fz, -0.05, 0, 0).scale.z = 1.3; }
    }
  } else if (fStyle === 'trunked'){
    const fz = zAt(fu), fy = deckAt(fu), fr = W*0.13, h1 = Math.max(3, L*0.05), h2 = Math.max(3, L*0.05);
    const g1 = new THREE.CylinderGeometry(fr*1.1, fr*1.25, h1, 18); g1.translate(0, h1/2, 0);
    add(body, g1, camo, 0, fy, fz).scale.z = 1.7;
    const g2 = new THREE.CylinderGeometry(fr*0.9, fr*1.1, h2, 18); g2.translate(0, h2/2, 0);
    add(body, g2, camo, 0, fy+h1-0.3, fz-0.3, -0.5, 0, 0).scale.z = 1.5;
    const g3 = new THREE.CylinderGeometry(fr*0.92, fr*0.92, 0.4, 18); g3.translate(0, h2, 0);
    add(body, g3, MAT.dark, 0, fy+h1-0.3, fz-0.3, -0.5, 0, 0).scale.z = 1.52;
    smoke.push(new V3(0, fy+h1-0.3+h2*Math.cos(0.5), fz-0.3-h2*Math.sin(0.5))); supZ0 = Math.min(supZ0, fz-h2); supZ1 = Math.max(supZ1, fz+fr*1.7);
  } else if (fStyle === 'modern'){
    const fz = zAt(fu), fy = deckAt(fu), w = W*0.32, l = Math.max(2.5, L*0.07), h = Math.max(2.8, W*0.45);
    add(body, sideExtrude([[-l/2,0],[l/2,0],[l/2-h*0.25,h],[-l/2+h*0.1,h]], w), camo, 0, fy, fz);
    add(body, box(w*0.8, 0.12, l*0.55), MAT.dark, 0, fy+h+0.06, fz-0.1);
    for (const s of [-1,1]){ add(body, new THREE.CylinderGeometry(0.18,0.18,0.9,8), MAT.dark, s*w*0.2, fy+h+0.4, fz-0.2); smoke.push(new V3(s*w*0.2, fy+h+0.9, fz-0.2)); }
    supZ0 = Math.min(supZ0, fz-l/2); supZ1 = Math.max(supZ1, fz+l/2);
  } else if (fStyle === 'none'){
    for (const s of [-1,1]){ add(body, new THREE.CylinderGeometry(0.15,0.15,2.2,8), MAT.dark, s*W*0.2, deckAt(fu)+1.1, zAt(fu)); smoke.push(new V3(s*W*0.2, deckAt(fu)+2.2, zAt(fu))); }
  }
  // větráky kolem komínů a nástavby
  const ventM = (bStyle === 'liner' || bStyle === 'oldliner' || bStyle === 'ferry') ? white : camo;
  if (bStyle !== 'sails'){
    fBase.forEach((F, i) => { const fz = zAt(F.u), fy = deckAt(F.u), vy = (bStyle === 'liner') ? topY - 1.8 : (bStyle === 'oldliner' ? by + 4.4 : fy); for (const s2 of [-1,1]) vent(s2*W*0.22, vy, fz + (i%2 ? 1.6 : -1.6), ventM, clamp(W/12, 0.7, 1.3), s2*0.4); });
    for (const s2 of [-1,1]) vent(s2*W*0.3, deckAt(uB + SL/L*0.5 + 0.02), bz + SL/2 + 1.2, ventM, clamp(W/14, 0.6, 1.1), 0);
  }
  // náklad
  if (c.cargo === 'containers'){
    const cols = ['#b5432f','#2f6fa3','#c9a227','#3f7a4a','#8a8f94','#d47a2a','#6e5d8a'].map(cc => new THREE.MeshStandardMaterial({color:cc, roughness:0.8}));
    const cl = 5.4, cw = 2.3, chh = 2.3, rr = seeded(hashStr(d.chassis + d.color1));
    for (let z = zAt(0.22); z < zAt(0.86) - cl; z += cl + 0.3){
      const u = (z + cl/2)/L + 0.5, hw = xAt(u, deckAt(u)) - 0.4, nAcross = Math.max(1, Math.floor(hw*2/(cw+0.1)));
      for (let a=0;a<nAcross;a++){
        const x = -hw + cw/2 + a*(cw+0.1), stack = 1 + Math.floor(rr()*4);
        for (let k=0;k<stack;k++) add(body, box(cw, chh, cl), cols[Math.floor(rr()*cols.length)], x, deckAt(u)+chh/2+k*(chh+0.05), z+cl/2);
      }
    }
  } else if (c.cargo === 'paddles'){
    const pz = zAt(0.5), py = deckAt(0.5), pr = Math.max(2.6, fb*1.25);
    for (const s2 of [-1,1]){
      const px = s2*(xAt(0.5, py) + 0.9);
      add(body, cylX(pr, pr, 1.7, 22), white, px, py - pr*0.38, pz);
      add(body, cylX(pr*1.02, pr*1.02, 0.08, 22), MAT.dark, px + s2*0.86, py - pr*0.38, pz);
      for (let k=0;k<8;k++){ const a = k/8*Math.PI*2; add(body, box(0.06, pr*1.8, 0.14), MAT.dark, px + s2*0.9, py - pr*0.38, pz, a, 0, 0); }
      add(body, box(1.8, 0.15, pr*2.2), woodDeckMat(), s2*(xAt(0.5, py)+0.45), py+0.05, pz);
    }
  } else if (c.cargo === 'derricks'){
    for (const u of [0.82, 0.68, 0.32, 0.18]){
      const z = zAt(u), y = deckAt(u);
      add(body, box(W*0.55, 0.5, L*0.07), MAT.dark, 0, y+0.25, z);
      for (const s of [-1,1]){ const bm = new THREE.CylinderGeometry(0.1,0.12,L*0.13,6); bm.translate(0, L*0.065, 0); add(body, bm, MAT.dark, s*0.6, y+1, zAt(u > 0.5 ? 0.76 : 0.24), (u > 0.5 ? -1 : 1)*0.9*(u === 0.68 || u === 0.32 ? 1 : 0.6), 0, 0); }
    }
  } else if (c.cargo === 'pipes'){
    for (const x of [-1.2, 0, 1.2]) add(body, cylZ(0.25,0.25,L*0.6,8,true), MAT.metal, x, deckAt(0.5)+0.5, zAt(0.2));
    add(body, box(1.2, 0.6, L*0.62), MAT.dark, 0, deckAt(0.5)+1.6, zAt(0.51));
    for (let i=0;i<6;i++) add(body, box(W*0.6, 1.2, 0.5), MAT.metal, 0, deckAt(0.25+i*0.11)+0.6, zAt(0.25+i*0.11));
  }
  // stěžně
  for (const M of (LY.masts || [])){
    if (mastOnBridge && M === LY.masts[0]) continue;
    const onB = Math.abs(M.u - B.u) < 0.03, mz = onB ? bz - 0.5 : zAt(M.u), my = onB ? topY : deckAt(M.u), mh = M.h;
    if (M.tripod){
      for (const [lx, lz] of [[-1,-1],[1,-1],[0,1]]){ const leg = new THREE.CylinderGeometry(0.12,0.16,mh,8); leg.translate(0, mh/2, 0); add(body, leg, MAT.dark, lx*0.9, my, mz+lz*0.9, lz*0.05, 0, -lx*0.05); }
    } else { const pole = new THREE.CylinderGeometry(0.1,0.18,mh,8); pole.translate(0, mh/2, 0); add(body, pole, MAT.dark, 0, my, mz); }
    add(body, new THREE.CylinderGeometry(0.9,0.9,0.15,12), MAT.dark, 0, my+mh*0.72, mz);
    add(body, box(Math.min(W*0.8, 1.5+mh*0.25), 0.1, 0.1), MAT.dark, 0, my+mh*0.82, mz);
    if (M.radar) add(body, box(1.8, 0.9, 0.12), MAT.metal, 0, my+mh+0.4, mz);
    if (M.top){ add(body, new THREE.CylinderGeometry(1.5,1.3,1.0,14), camo, 0, my+mh*0.62, mz); add(body, cylZ(0.06,0.06,1.4,6,true), MAT.steel, 0, my+mh*0.62+0.2, mz+1.2); }
    const top = new V3(0, my+mh, mz), mu = mz/L + 0.5;
    if (mu > 0.5) line(top, new V3(0, deckAt(0.985)+0.4, zAt(0.985))); else line(top, new V3(0, deckAt(0.02)+0.6, zAt(0.02)));
    for (const s2 of [-1,1]) for (const dz of [-3, -1.2, 0.6]){ const du = clamp(mu + dz/L, 0.03, 0.97), dy = deckAt(du); line(new V3(0, my+mh*0.74, mz), new V3(s2*(xAt(du, dy)-0.15), dy+0.3, zAt(du))); }
    M._top = top;
  }
  if (LY.wireless && LY.masts.length >= 2 && LY.masts[0]._top && LY.masts[1]._top) for (const ox of [-0.5, 0.5]) line(LY.masts[0]._top.clone().add(new V3(ox,-0.3,0)), LY.masts[1]._top.clone().add(new V3(ox,-0.3,0)));
  // čluny
  for (let i=0;i<(LY.boats || 0);i++){
    const s = i%2 ? 1 : -1, u = uB - 0.1 - Math.floor(i/2)*0.07, bzz = zAt(u), byy = deckAt(u);
    if (bzz < regA || bzz > regF) continue;
    lifeboat(s*(xAt(u, byy)-1.4), byy+1.0, bzz, s);
  }
  // pomocné protiletadlové vany (dekorace)
  for (let i=0;i<(LY.aa || 0);i++){
    const s = i%2 ? 1 : -1, u = uB - 0.05 - Math.floor(i/2)*0.06, az = zAt(u), ay = deckAt(u), ax = s*(xAt(u, ay)-1.1);
    if (az < regA || az > regF) continue;
    add(body, new THREE.CylinderGeometry(0.8,0.85,0.6,14,1,true), camoD, ax, ay+0.3, az);
    add(body, box(0.5,0.4,0.6), MAT.metal, ax, ay+0.5, az);
    for (const o2 of [-0.12,0.12]) add(body, cylZ(0.04,0.05,1.6,6,true), MAT.steel, ax+o2, ay+0.6, az, -0.4, 0, 0);
  }
  // katapult a hydroplán
  if (LY.plane){
    const pu = LY.plane, pz = zAt(pu), py = deckAt(pu);
    add(body, box(0.6, 0.3, Math.min(14, L*0.15)), MAT.dark, 0, py+0.9, pz, 0, 0.3, 0);
    const pg = new THREE.Group(); pg.position.set(0, py+1.6, pz); pg.rotation.y = 0.3; body.add(pg);
    add(pg, cylZ(0.35,0.2,4,10,true), white, 0, 0, -2);
    add(pg, box(6.5, 0.08, 1.0), white, 0, 0.2, 0.4);
    add(pg, box(2.2, 0.06, 0.6), white, 0, 0.1, -1.8);
    add(pg, box(0.06, 0.7, 0.6), white, 0, 0.4, -1.8);
    add(pg, box(0.5, 0.3, 3), white, 0, -0.75, 0.2);
    mergeChildren(pg);
  }
  // torpédomety po bocích
  const torpTubes = [];
  if (c.torps){
    const per = Math.ceil(c.torps/2), tz = Math.max(regA + 1.5, zAt(0.12)), tu = tz/L + 0.5, ty = deckAt(tu);
    for (const s2 of [-1,1]) for (let k=0;k<per;k++){
      const tx = s2*(xAt(tu, ty) - 0.55 - k*0.62);
      add(body, cylZ(0.26,0.26,3.2,12,true), MAT.metal, tx, ty+0.45, tz - 1.2);
      add(body, cylZ(0.29,0.29,0.12,12,true), MAT.dark, tx, ty+0.45, tz+1.9);
      add(body, box(0.5,0.4,0.6), MAT.dark, tx, ty+0.2, tz);
      torpTubes.push(new V3(tx, ty+0.45, tz+2.2));
    }
  }
  // věže
  const dims = gunHouseDims(g, W);
  const r0 = 0.04 + g.cal*0.00045;
  const towers = [];
  LY.turrets.forEach((T0) => {
    const z = zAt(T0.u), dy = deckAt(T0.u), ry = T0.raised ? dims.th*0.85 + 0.4 : 0;
    const bar = new THREE.CylinderGeometry(dims.tw*0.48, dims.tw*0.5, ry + 0.4, 18); bar.translate(0, (ry+0.4)/2 - 0.2, 0);
    add(body, bar, camo, 0, dy, z);
    const tg = new THREE.Group(); tg.position.set(0, dy+ry+0.2, z); tg.rotation.y = T0.back ? Math.PI : 0; body.add(tg);
    const turret = new THREE.Group(); tg.add(turret);
    let tw = dims.tw, tl = dims.tl, th = dims.th, gunY, gunZ;
    if (d.turret === 'heavy'){
      add(turret, sideExtrude([[-tl*0.55,0],[tl*0.42,0],[tl*0.5,th*0.25],[tl*0.32,th],[-tl*0.55,th],[-tl*0.6,th*0.8]], tw), camo);
      add(turret, cylX(0.22,0.22,tw*1.25,12), MAT.dark, 0, th*0.72, -tl*0.25);
      for (const s of [-1,1]) add(turret, new THREE.CylinderGeometry(0.32,0.32,0.5,12), MAT.dark, s*tw*0.62, th*0.72, -tl*0.25, 0, 0, Math.PI/2);
      for (const s of [-1,1]) add(turret, box(0.35,0.3,0.6), camo, s*tw*0.3, th+0.15, tl*0.05);
      add(turret, new THREE.CylinderGeometry(0.4,0.45,0.35,12), camo, 0, th+0.17, -tl*0.3);
      gunY = th*0.42; gunZ = tl*0.46;
    } else if (d.turret === 'enclosed'){
      add(turret, sideExtrude([[-tl*0.5,0],[tl*0.42,0],[tl*0.5,th*0.25],[tl*0.24,th],[-tl*0.5,th]], tw), camo);
      add(turret, box(0.3,0.28,0.5), camo, tw*0.3, th+0.14, 0);
      add(turret, cylX(0.12,0.12,tw*0.9,10), MAT.dark, 0, th*0.75, -tl*0.3);
      gunY = th*0.42; gunZ = tl*0.44;
    } else if (d.turret === 'dp'){
      const sh = new THREE.Shape();
      sh.moveTo(-tw/2, tl/2); sh.lineTo(tw/2, tl/2); sh.lineTo(tw/2, -tl*0.05); sh.absarc(0, -tl*0.05, tw/2, 0, -Math.PI, true); sh.closePath();
      const eg = new THREE.ExtrudeGeometry(sh, {depth:th, bevelEnabled:true, bevelThickness:0.12, bevelSize:0.12, bevelSegments:2}); eg.rotateX(-Math.PI/2);
      add(turret, eg, camo);
      add(turret, box(0.3,0.25,0.4), camo, -tw*0.28, th+0.25, -tl*0.1);
      gunY = th*0.45; gunZ = tl*0.42;
    } else if (d.turret === 'aa'){
      add(turret, new THREE.CylinderGeometry(tw*0.6,tw*0.62,1.0,18,1,true), camoD, 0, 0.5, 0);
      add(turret, new THREE.CylinderGeometry(tw*0.3,tw*0.35,0.5,12), MAT.metal, 0, 0.25, 0);
      gunY = 0.85; gunZ = 0; th = 1.0;
    } else {
      add(turret, new THREE.CylinderGeometry(0.35,0.5,0.7,12), MAT.metal, 0, 0.35, 0);
      if (!g.torpedo){
        const shG = new THREE.CylinderGeometry(tw*0.55, tw*0.55, 1.4, 18, 1, true, -0.95, 1.9);
        add(turret, shG, camoD, 0, 1.1, 0);
        add(turret, box(tw*0.9, 0.06, tw*0.55), camo, 0, 1.78, tw*0.25);
      }
      gunY = 0.95; gunZ = 0.05; th = 1.4;
    }
    const gunPivot = new THREE.Group(); gunPivot.position.set(0, gunY, gunZ); turret.add(gunPivot);
    const recoil = new THREE.Group(); gunPivot.add(recoil);
    const muz = [];
    if (g.torpedo){
      add(gunPivot, box(g.barrels.length*0.6+0.4, 0.2, 1.4), MAT.metal, 0, -0.45, 0);
      for (const [ox, oy] of g.barrels){
        add(recoil, cylZ(0.27,0.27,g.len,14,true), camo, ox, oy, -g.len*0.45);
        add(recoil, cylZ(0.3,0.3,0.14,14,true), MAT.dark, ox, oy, g.len*0.55-0.14);
        add(recoil, cylZ(0.3,0.3,0.14,14,true), MAT.dark, ox, oy, -g.len*0.45);
        const mz = new THREE.Object3D(); mz.position.set(ox, oy, g.len*0.55+0.4); recoil.add(mz); muz.push(mz);
      }
    } else if (g.missile){
      add(gunPivot, box(1.9,0.25,1.6), MAT.metal, 0, -0.55, 0);
      for (const [ox, oy] of g.barrels){
        add(recoil, box(0.7,0.6,g.len), camo, ox, oy, 0);
        add(recoil, box(0.6,0.5,0.06), MAT.dark, ox, oy, g.len/2+0.02);
        const mz = new THREE.Object3D(); mz.position.set(ox, oy, g.len/2+0.4); recoil.add(mz); muz.push(mz);
      }
    } else if (g.rocket){
      add(gunPivot, box(1.4,0.15,1.0), MAT.metal, 0, -0.35, 0);
      for (const ry2 of [0.13,-0.13]) for (const rx of [-0.45,-0.15,0.15,0.45]){
        add(recoil, box(0.1,0.06,g.len), MAT.dark, rx, ry2-0.08, g.len/2-0.6);
        add(recoil, cylZ(0.066,0.066,1.4,8,true), MAT.can, rx, ry2, g.len-2.2);
        const mz = new THREE.Object3D(); mz.position.set(rx, ry2, g.len-0.4); recoil.add(mz); muz.push(mz);
      }
    } else {
      if (gk === 'ciws'){ add(gunPivot, box(0.9,0.9,1.0), white, 0, 0, -0.5); const dm = add(gunPivot, new THREE.SphereGeometry(0.55,14,10), white, 0, 1.0, -0.5); dm.scale.y = 1.3; add(gunPivot, new THREE.CylinderGeometry(0.35,0.4,0.9,12), white, 0, 0.45, -0.5); }
      else if (g.auto) add(gunPivot, box(0.3+g.barrels.length*0.32, 0.5, 1.2), MAT.metal, 0, 0, -0.2);
      else if (d.turret === 'shield') add(gunPivot, box(0.55, 0.5, 1.0), MAT.metal, 0, 0, -0.2);
      const z0 = g.auto ? 0.4 : 0.15;
      for (const [ox, oy] of g.barrels){
        add(recoil, cylZ(r0*0.72, r0, g.len, 14, true), MAT.steel, ox, oy, z0);
        add(recoil, cylZ(r0*1.32, r0*1.25, g.len*0.3, 14, true), MAT.steel, ox, oy, z0);
        add(recoil, cylZ(r0*0.86, r0*0.86, Math.max(0.12, g.len*0.02), 12, true), MAT.steel, ox, oy, z0+g.len-0.12);
        if (!g.auto && d.turret !== 'shield' && d.turret !== 'aa') add(recoil, cylZ(r0*1.75, r0*1.6, 0.35, 12, true), MAT.can, ox, oy, z0-0.2);
        if (g.auto && gk !== 'ciws'){ add(recoil, cylZ(r0*1.9, r0*1.0, 0.35, 10, true), MAT.dark, ox, oy, z0+g.len-0.05); add(recoil, cylZ(r0*1.6, r0*1.6, g.len*0.4, 10, true), MAT.metal, ox, oy-0.09, z0); }
        const mz = new THREE.Object3D(); mz.position.set(ox, oy, z0+g.len+0.35); recoil.add(mz); muz.push(mz);
      }
    }
    mergeChildren(turret); mergeChildren(gunPivot); mergeChildren(recoil);
    towers.push({tg, turret, gunPivot, recoil, muz, base:T0.back ? Math.PI : 0, tw, tl, th});
  });
  const main = towers[0];
  const sight = new THREE.Object3D(); sight.position.set(0, main.th + 1.4, 0); main.turret.add(sight);
  mergeChildren(body);
  if (rig.length){ const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(rig, 3)); body.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({color:0x22221f}))); }
  const SS = c.scale || 1; body.scale.setScalar(SS);
  // znaky
  if (d.stickers && d.stickers.length && THREE.DecalGeometry){
    root.updateMatrixWorld(true);
    const dmy = new THREE.Object3D();
    for (const st of d.stickers){
      const grp = st.part === 'turret' ? main.turret : body;
      const targets = grp.children.filter(ch => ch.isMesh && ch.material.userData.tri);
      const pw = new V3(...st.p).applyMatrix4(grp.matrixWorld), nw = new V3(...st.n).transformDirection(grp.matrixWorld);
      dmy.position.copy(pw); dmy.up.set(0, Math.abs(nw.y) > 0.95 ? 0 : 1, Math.abs(nw.y) > 0.95 ? 1 : 0);
      dmy.lookAt(pw.x+nw.x, pw.y+nw.y, pw.z+nw.z); dmy.rotateZ((st.flip ? 1 : -1)*st.rot*Math.PI/180);
      const inv = new THREE.Matrix4().copy(grp.matrixWorld).invert(), sz = new V3(st.size, st.size, Math.max(0.8, st.size));
      for (const tm of targets){
        let g2; try{ g2 = new THREE.DecalGeometry(tm, pw, dmy.rotation, sz); }catch(e){ continue; }
        if (!g2.attributes.position || !g2.attributes.position.count) continue;
        g2.applyMatrix4(inv);
        const m = new THREE.Mesh(g2, decalMat(st.key)); m.renderOrder = 2; grp.add(m);
      }
    }
  }
  return {
    root, body, turret:main.turret, gunPivot:main.gunPivot, recoil:main.recoil, muzzles:towers.flatMap(o => o.muz), sight,
    W:W*SS, L:L*SS, H:fb*SS, clr:dr*SS, topY:Math.min(topY, fb+12)*SS, tw:main.tw, th:main.th, tl:main.tl, trackTex:null, wheels:[], markX:0, markW:0, S:SS,
    hullBox:{min:new V3(-W/2,-dr,-L/2), max:new V3(W/2,fb+1.5,L/2)},
    tBox:{min:new V3(-main.tw/2,0,-main.tl/2), max:new V3(main.tw/2,main.th,main.tl/2)},
    casemate:false, extra:towers.slice(1), nTurrets:towers.length, ship:true, smoke, torpTubes,
    supBox:{min:new V3(-W*0.42, fb, supZ0), max:new V3(W*0.42, Math.max(topY, fb+2), supZ1)},
    crewPos:{bridge:new V3(0, by+2, bz), turret:new V3(0, deckAt(LY.turrets[0].u)+1, zAt(LY.turrets[0].u))}
  };
}

/* ---- otevřené moře ---- */
const SEA = {size:1800, n:240, hm:null, cell:7.5};
const SEA_ISLANDS = [[-255, 25, 150, 36], [0, -25, 145, 30], [255, 20, 150, 40]];
function genSea(){
  if (SEA.hm) return;
  const N = SEA.n, S = SEA.size, C = S/N, nI = makeNoise(91), nJ = makeNoise(57);
  SEA.cell = C; SEA.hm = new Float32Array((N+1)*(N+1));
  for (let j=0;j<=N;j++) for (let i=0;i<=N;i++){
    const x = -S/2+i*C, z = -S/2+j*C;
    let h = -40;
    for (const [ix, iz, ir, ih] of SEA_ISLANDS){
      const dd = Math.hypot(x-ix, z-iz)/ir + fbm(nJ, x/45, z/45, 2)*0.18;
      if (dd < 1.6){
        const core = Math.max(0, 1 - dd), hills = fbm(nI, x/65, z/65, 4)*0.5 + 0.5, rg = 1 - Math.abs(fbm(nJ, x/110 + 7, z/110 - 3, 3));
        let hh = dd < 1 ? ih*Math.pow(core, 0.55)*(0.35 + hills*1.0 + rg*rg*0.55) + fbm(nI, x/22, z/22, 2)*2.5 : -(dd-1)*60;
        if (dd < 1 && core < 0.1) hh = Math.min(hh, core*18);
        h = Math.max(h, hh);
      }
    }
    SEA.hm[j*(N+1)+i] = clamp(h, -40, 75);
  }
}
function Srf(x, z){ const h = Hgt(x, z); return (B && B.sea) ? Math.max(0, h) : (B && B.waterY != null) ? Math.max(B.waterY, h) : h; }
function buildSeaWorld(){
  const S = B.scene, sky = '#a9c0cc';
  S.background = new THREE.Color(sky);
  S.fog = new THREE.Fog(sky, 350, 1700);
  S.add(new THREE.HemisphereLight(0xe6eef2, 0x3d4a50, 0.95));
  const sun = new THREE.DirectionalLight(0xfff0d6, 1.1); sun.position.set(200,300,100); S.add(sun); S.add(sun.target);
  sun.castShadow = true; sun.shadow.mapSize.set(SHADOW_RES, SHADOW_RES); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.08; Object.assign(sun.shadow.camera, {left:-170, right:170, top:170, bottom:-170, near:10, far:900}); sun.shadow.camera.updateProjectionMatrix(); B.sun = sun; B.sunOff = new V3(200,300,100);
  S.environment = makeEnv('#9cb8cc', '#cbd8de', '#2f5068');
  addClouds(S, 22, 1800, 420);
  const skyG = new THREE.SphereGeometry(2600, 24, 12), sc = [];
  const top = new THREE.Color('#6f93b0'), hor = new THREE.Color(sky);
  for (let i=0;i<skyG.attributes.position.count;i++){ const y = skyG.attributes.position.getY(i)/2600; const col = hor.clone().lerp(top, clamp(y*2.2,0,1)); sc.push(col.r,col.g,col.b); }
  skyG.setAttribute('color', new THREE.Float32BufferAttribute(sc,3));
  S.add(new THREE.Mesh(skyG, new THREE.MeshBasicMaterial({vertexColors:true, side:THREE.BackSide, fog:false})));
  // ostrovy
  {
    const R0 = 120, rnd = seeded(5), treeCand = [];
    for (const [ix, iz, ir] of SEA_ISLANDS){
      const sz = (ir + R0)*2, N2 = 100, geo = new THREE.PlaneGeometry(sz, sz, N2, N2); geo.rotateX(-Math.PI/2);
      const pos = geo.attributes.position, cols = new Float32Array(pos.count*3);
      for (let i=0;i<pos.count;i++){
        const x = pos.getX(i) + ix, z = pos.getZ(i) + iz, y = Hgt(x, z); pos.setY(i, y);
        const sl = Math.hypot(Hgt(x+4,z)-Hgt(x-4,z), Hgt(x,z+4)-Hgt(x,z-4))/8;
        let r = 0.34 + fbm(nA, x/40, z/40, 2)*0.04, g = 0.45, b = 0.23;
        if (y < 0.3){ r = 0.6; g = 0.57; b = 0.45; }
        else if (y < 2.4){ r = 0.82; g = 0.75; b = 0.54; }
        else if (sl > 0.75 || y > 42){ r = 0.5; g = 0.48; b = 0.44; }
        else if (sl > 0.5){ r = 0.44; g = 0.44; b = 0.32; }
        else if (y > 30){ r = 0.42; g = 0.46; b = 0.3; }
        const sh = clamp(0.86 + y*0.004, 0.86, 1.1) + (rnd()-0.5)*0.08; cols[i*3] = r*sh; cols[i*3+1] = g*sh; cols[i*3+2] = b*sh;
        if (y > 3 && y < 38 && sl < 0.6 && rnd() < 0.06) treeCand.push([x, y, z]);
      }
      geo.setAttribute('color', new THREE.BufferAttribute(cols, 3)); geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({vertexColors:true, map:grassTex(40)})); m.position.set(ix, 0, iz); m.receiveShadow = true; S.add(m);
    }
    const pine = new THREE.ConeGeometry(2.2,7,7); pine.translate(0,4.5,0);
    const trunk = new THREE.CylinderGeometry(0.25,0.3,1.6,5); trunk.translate(0,0.8,0);
    const palm = mergeColored([[trunk,[0.32,0.24,0.16]],[pine,[0.2,0.34,0.17]]]);
    const inst = new THREE.InstancedMesh(palm, new THREE.MeshLambertMaterial({vertexColors:true}), Math.max(1, treeCand.length));
    const dm = new THREE.Object3D();
    treeCand.forEach((p2, i) => { dm.position.set(p2[0], p2[1]-0.3, p2[2]); dm.rotation.y = rnd()*6; dm.scale.setScalar(0.7+rnd()*0.6); dm.updateMatrix(); inst.setMatrixAt(i, dm.matrix); });
    inst.count = treeCand.length; S.add(inst);
    const whiteM = new THREE.MeshLambertMaterial({color:0xe8e4da}), redM = new THREE.MeshLambertMaterial({color:0xa83a2c});
    const [lx, lz, lr] = SEA_ISLANDS[0], lhx = lx + lr*0.55, lhz = lz, lhy = Hgt(lhx, lhz);
    for (let k=0;k<5;k++){ const m = new THREE.Mesh(new THREE.CylinderGeometry(2.2-k*0.25,2.4-k*0.25,4,14), k%2 ? redM : whiteM); m.position.set(lhx, lhy+2+k*4, lhz); S.add(m); }
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(1.4,10,8), new THREE.MeshBasicMaterial({color:0xfff2c0})); lamp.position.set(lhx, lhy+21.5, lhz); S.add(lamp);
    B.boxes.push({min:new V3(lhx-2.4, lhy-2, lhz-2.4), max:new V3(lhx+2.4, lhy+22, lhz+2.4)});
  }
  // voda
  B.waterTex = canvasTex(128, 128, (x, w, h) => {
    x.fillStyle = '#2f5d78'; x.fillRect(0,0,w,h);
    const r2 = seeded(3);
    for (let i=0;i<260;i++){ x.strokeStyle = `rgba(${r2()<0.5?255:20},${r2()<0.5?255:40},255,${0.05+r2()*0.08})`; x.lineWidth = 1+r2()*2; const xx = r2()*w, yy = r2()*h; x.beginPath(); x.moveTo(xx,yy); x.quadraticCurveTo(xx+6, yy-3, xx+14, yy); x.stroke(); }
  }, 160, 160);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(8000, 8000), new THREE.MeshStandardMaterial({map:B.waterTex, color:0xb8d4e0, roughness:0.3, metalness:0.1, envMapIntensity:0.55}));
  water.rotation.x = -Math.PI/2; water.position.y = 0; water.receiveShadow = true; S.add(water);
}
function splash(pos, cal){
  const s = 0.5 + cal/120;
  for (let i=0;i<6;i++) puff(new V3(pos.x+(Math.random()-0.5)*s, 0.3, pos.z+(Math.random()-0.5)*s), {color:0xe9f2f4, size:s*(0.4+Math.random()*0.4), grow:1.8, life:1.4+Math.random()*0.8, op:0.85, vel:new V3((Math.random()-0.5)*2, 6+cal/25+Math.random()*6, (Math.random()-0.5)*2), drag:0.6});
}
function seaBlocked(a, b){ const dx = b.x-a.x, dz = b.z-a.z, d = Math.hypot(dx,dz), n = Math.ceil(d/25); for (let i=1;i<n;i++){ const t = i/n; if (Hgt(a.x+dx*t, a.z+dz*t) > -4) return true; } return false; }
function driveShip(T, dt){
  const can = alive(T,'ridic');
  const thr = can ? T.throttle : 0, str = can ? T.steer : 0;
  const vmax = T.st.speed;
  const target = thr >= 0 ? thr*vmax : thr*vmax*0.35;
  T.speed += clamp(target - T.speed, -vmax/9*dt, vmax/14*dt);
  const turnK = clamp(Math.abs(T.speed)/(vmax*0.45), 0.12, 1);
  T.yaw += str*T.c.turn*dt*turnK*(T.speed >= -0.1 ? 1 : -1);
  const f = new V3(Math.sin(T.yaw),0,Math.cos(T.yaw));
  const nx = T.pos.x + f.x*T.speed*dt, nz = T.pos.z + f.z*T.speed*dt;
  const tip = T.speed >= 0 ? T.m.L*0.5 : -T.m.L*0.5;
  const shallow = (x, z) => Hgt(x, z) > -T.m.clr*0.6 - 0.5;
  if (shallow(nx + f.x*tip, nz + f.z*tip) || shallow(nx, nz)){ T.speed *= -0.25; T.grounded = (T.grounded || 0) + dt; }
  else { T.vel.set((nx-T.pos.x)/dt, 0, (nz-T.pos.z)/dt); T.pos.x = nx; T.pos.z = nz; T.grounded = 0; }
  for (const O of B.tanks){
    if (O === T || (O.plane && (O.alive || O.crash))) continue;
    const dx = T.pos.x-O.pos.x, dz = T.pos.z-O.pos.z, d = Math.hypot(dx,dz), m = (Math.min(T.m.L, 30) + Math.min(O.m.L, 30))*0.45;
    if (d < m && d > 1e-4){ const p2 = (m-d)*0.5; T.pos.x += dx/d*p2; T.pos.z += dz/d*p2; T.speed *= 0.97; }
  }
  T.pos.x = clamp(T.pos.x, -800, 800); T.pos.z = clamp(T.pos.z, -800, 800);
  shipPose(T, dt);
  if (Math.abs(T.speed) > 2 && T.pos.distanceTo(B.cam.position) < 600){
    T.dustT -= dt;
    if (T.dustT <= 0){ T.dustT = 0.12;
      const back = T.pos.clone().addScaledVector(f, -T.m.L*0.5); back.y = 0.3;
      puff(back, {color:0xeef4f5, size:T.m.W*0.25, grow:3, life:2.5, op:0.55, vel:new V3(0,0.2,0), drag:0.5});
      const bowP = T.pos.clone().addScaledVector(f, T.m.L*0.45); bowP.y = 0.5;
      puff(bowP, {color:0xf4f8f8, size:T.m.W*0.12, grow:2, life:0.9, op:0.6, vel:new V3((Math.random()-0.5)*3, 2, (Math.random()-0.5)*3), drag:0.5});
    }
  }
}
function shipPose(T, dt){
  const t = B ? B.time : performance.now()/1000, k = clamp(30/T.m.L, 0.3, 2);
  T.pos.y = Math.sin(t*0.9 + T.yaw*3)*0.18*k;
  T.tiltX = Math.sin(t*0.7 + 1)*0.012*k; T.tiltZ = Math.sin(t*0.55 + T.pos.x*0.01)*0.025*k - T.steer*Math.abs(T.speed)*0.002;
  T.m.root.position.copy(T.pos); T.m.root.rotation.y = T.yaw;
  T.m.body.rotation.set(T.tiltX, 0, T.tiltZ);
}
function shipSync(T){
  if (!T.m.extra) return;
  for (const o of T.m.extra){ o.turret.rotation.y = wrap(T.turretYaw - o.base); o.gunPivot.rotation.x = -T.elev; o.recoil.position.z = T.m.recoil.position.z; }
}

/* ---- přístav v garáži ---- */
const HARBOR = {root:new THREE.Group(), tex:null};
function buildHarbor(){
  const S = HARBOR.root, r = seeded(9);
  HARBOR.tex = canvasTex(128, 128, (x, w, h) => {
    x.fillStyle = '#2f5d78'; x.fillRect(0,0,w,h);
    for (let i=0;i<260;i++){ x.strokeStyle = `rgba(${r()<0.5?255:20},${r()<0.5?255:40},255,${0.05+r()*0.08})`; x.lineWidth = 1+r()*2; const xx = r()*w, yy = r()*h; x.beginPath(); x.moveTo(xx,yy); x.quadraticCurveTo(xx+6, yy-3, xx+14, yy); x.stroke(); }
  }, 120, 120);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), new THREE.MeshStandardMaterial({map:HARBOR.tex, color:0xb8d4e0, roughness:0.28, metalness:0.15}));
  water.rotation.x = -Math.PI/2; S.add(water);
  const con = new THREE.MeshLambertMaterial({color:0x8a877e}), yel = new THREE.MeshLambertMaterial({color:0xd9a520}), dk = new THREE.MeshLambertMaterial({color:0x3a3c3a});
  const quay = new THREE.Mesh(new THREE.BoxGeometry(50, 4, 900), con); quay.position.set(-330, 0.5, 0); S.add(quay);
  for (let i=0;i<4;i++){
    const z = -240 + i*160, g = new THREE.Group(); g.position.set(-322, 2.5, z); S.add(g);
    for (const sx of [-6,6]) for (const sz of [-4,4]){ const leg = new THREE.Mesh(new THREE.BoxGeometry(1.2,32,1.2), yel); leg.position.set(sx,16,sz); g.add(leg); }
    const top = new THREE.Mesh(new THREE.BoxGeometry(14,3,10), yel); top.position.y = 33; g.add(top);
    const boom = new THREE.Mesh(new THREE.BoxGeometry(55,1.6,2), yel); boom.position.set(22,34,0); g.add(boom);
    const cab = new THREE.Mesh(new THREE.BoxGeometry(4,3,3), dk); cab.position.set(10,31,0); g.add(cab);
  }
  for (let i=0;i<6;i++){ const b = new THREE.Mesh(new THREE.BoxGeometry(24, 10+r()*8, 30), new THREE.MeshLambertMaterial({color:[0x7a5847,0x6b6f72,0x8a8270][i%3]})); b.position.set(-370, 5, -320+i*120); S.add(b); }
  addClouds(S, 16, 1500, 300);
  S.visible = false; gScene.add(S);
}

