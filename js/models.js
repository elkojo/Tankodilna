'use strict';
/* ================= STORAGE ================= */
const store = {
  get(k, def){ try{ const v = localStorage.getItem(k); return v ? JSON.parse(v) : def; }catch(e){ return def; } },
  set(k, v){ try{ localStorage.setItem(k, JSON.stringify(v)); return true; }catch(e){ return false; } }
};
let design; { const d = store.get('tankodilna.current', null); design = sanitize(isPlane(d) ? null : d); }

/* ================= RENDERER ================= */
const canvas = $('#c');
// Brave a jiné prohlížeče s ochranou soukromí můžou údaje o grafice skrýt (vrací null), three.js pak spadne.
// Skryté hodnoty nahradíme nejnižšími, které WebGL zaručuje.
(function maskedWebGL(){
  const V = {7938:'WebGL 1.0', 35724:'WebGL GLSL ES 1.0', 34930:8, 35660:4, 35661:8, 3379:2048, 34076:2048, 34921:8, 36347:128, 36348:8, 36349:64, 36183:4, 3088:[0, 0, 1, 1], 2978:[0, 0, 1, 1]};
  const V2 = {7938:'WebGL 2.0', 35724:'WebGL GLSL ES 3.00', 34930:16, 35660:16, 35661:32, 34921:16, 36347:256, 36348:15, 36349:224};
  for (const [C, vals] of [[window.WebGLRenderingContext, V], [window.WebGL2RenderingContext, Object.assign({}, V, V2)]]){
    if (!C) continue;
    const P = C.prototype, par = P.getParameter, pre = P.getShaderPrecisionFormat, ext = P.getSupportedExtensions;
    P.getParameter = function(n){ const v = par.call(this, n); return v == null && n in vals ? vals[n] : v; };
    P.getShaderPrecisionFormat = function(s, t){ return pre.call(this, s, t) || {precision:23, rangeMin:127, rangeMax:127}; };
    P.getSupportedExtensions = function(){ return ext.call(this) || []; };
  }
})();
const renderer = (function(){
  try{ return new THREE.WebGLRenderer({canvas, antialias:true}); }
  catch(e){ window.__fail('webgl', e.message); throw e; }
})();
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const SHADOW_RES = TOUCH ? 1024 : 2048;
function makeEnv(top, hor, ground){
  const face = (mode) => { const cv = document.createElement('canvas'); cv.width = cv.height = 32; const x = cv.getContext('2d');
    if (mode === 'top'){ x.fillStyle = top; x.fillRect(0,0,32,32); } else if (mode === 'bot'){ x.fillStyle = ground; x.fillRect(0,0,32,32); }
    else { const gr = x.createLinearGradient(0,0,0,32); gr.addColorStop(0, top); gr.addColorStop(0.5, hor); gr.addColorStop(0.56, ground); gr.addColorStop(1, ground); x.fillStyle = gr; x.fillRect(0,0,32,32); }
    return cv; };
  const t = new THREE.CubeTexture([face('s'), face('s'), face('top'), face('bot'), face('s'), face('s')]); t.needsUpdate = true; return t;
}
function setCasters(root){ root.traverse(o => { if (o.isMesh && !(o.material && o.material.userData && o.material.userData.decal)){ o.castShadow = true; o.receiveShadow = true; } }); }
// uvolní paměť grafické karty: geometrie, instance, stínové mapy a (volitelně) textury
// sdílené věci se tím nerozbijí, three.js je při dalším použití nahraje znovu
function freeObj(root, withTextures){
  root.traverse(o => {
    if (o.geometry && !o.isSprite) o.geometry.dispose();
    if (o.isInstancedMesh) o.dispose();
    if (o.isLight && o.shadow && o.shadow.map){ o.shadow.map.dispose(); o.shadow.map = null; }
    if (withTextures && o.material) for (const m of [].concat(o.material)) for (const k in m) if (m[k] && m[k].isTexture) m[k].dispose();
  });
  if (withTextures) for (const t of [root.environment, root.background]) if (t && t.isTexture) t.dispose();
}
function cloudTex(){
  if (cloudTex.t) return cloudTex.t;
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const x = cv.getContext('2d'); const r = seeded(77);
  for (let i=0;i<26;i++){ const cx = 40 + r()*176, cy = 50 + r()*40, rr = 18 + r()*34; const gr = x.createRadialGradient(cx, cy, 0, cx, cy, rr); gr.addColorStop(0, 'rgba(255,255,255,0.85)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(cx-rr, cy-rr, rr*2, rr*2); }
  return cloudTex.t = new THREE.CanvasTexture(cv);
}
function addClouds(S, n, R, H){
  const r = seeded(31);
  for (let i=0;i<n;i++){ const sp = new THREE.Sprite(new THREE.SpriteMaterial({map:cloudTex(), transparent:true, depthWrite:false, fog:false, opacity:0.75 + r()*0.2})); const a = r()*Math.PI*2, d = R*(0.5 + r()*0.6); sp.position.set(Math.cos(a)*d, H + r()*H*0.4, Math.sin(a)*d); const sc = R*(0.3 + r()*0.35); sp.scale.set(sc, sc*0.45, 1); S.add(sp); }
}
function grassTex(rep2){
  return canvasTex(128, 128, (x, w, h) => { x.fillStyle = '#ffffff'; x.fillRect(0,0,w,h); const r = seeded(19);
    for (let i=0;i<1400;i++){ const v = 200 + Math.floor(r()*55); x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(r()*w, r()*h, 1 + r()*2, 2 + r()*4); }
    for (let i=0;i<60;i++){ x.fillStyle = `rgba(80,70,40,${r()*0.15})`; x.beginPath(); x.arc(r()*w, r()*h, 2 + r()*6, 0, Math.PI*2); x.fill(); } }, rep2, rep2);
}
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
let VW = innerWidth, VH = innerHeight;

/* ================= TEXTURES / MATERIALS ================= */
const texCache = {};
function camoTex(d, seams){
  const key = d.color1 + d.color2 + d.pattern + (seams ? 'S' : '');
  if (texCache[key]) return texCache[key];
  const cv = document.createElement('canvas'); cv.width = cv.height = 128;
  const x = cv.getContext('2d'); const r = seeded(hashStr(key));
  x.fillStyle = d.color1; x.fillRect(0,0,128,128);
  x.fillStyle = d.color2;
  if (d.pattern === 'stripes'){
    for (let i=-2;i<6;i++){ const o=i*34+r()*10; x.beginPath(); x.moveTo(o,0); x.lineTo(o+14+r()*8,0); x.lineTo(o-40+r()*8,128); x.lineTo(o-56,128); x.fill(); }
  } else if (d.pattern === 'spots'){
    for (let i=0;i<14;i++){ x.beginPath(); x.ellipse(r()*128, r()*128, 8+r()*14, 6+r()*10, r()*3, 0, Math.PI*2); x.fill(); }
  } else if (d.pattern === 'digital'){
    for (let i=0;i<70;i++){ const s=8*(1+Math.floor(r()*2)); x.fillRect(Math.floor(r()*16)*8, Math.floor(r()*16)*8, s, 8); }
  } else if (d.pattern === 'tiger'){
    x.strokeStyle = d.color2; x.lineCap = 'round';
    for (let i=0;i<11;i++){ const ox = i*12+r()*6; x.lineWidth = 3+r()*4; x.beginPath(); x.moveTo(ox, -5); x.bezierCurveTo(ox+18*(r()-0.5), 40, ox+18*(r()-0.5), 85, ox+10*(r()-0.5), 133); x.stroke(); }
  } else if (d.pattern === 'splinter'){
    for (let i=0;i<16;i++){ const cx = r()*128, cy = r()*128; x.beginPath(); x.moveTo(cx, cy); for (let k=0;k<3;k++) x.lineTo(cx+(r()-0.5)*60, cy+(r()-0.5)*40); x.closePath(); x.fill(); }
  } else if (d.pattern === 'streaks'){
    x.strokeStyle = d.color2; x.globalAlpha = 0.75; x.lineCap = 'round';
    for (let i=0;i<22;i++){ x.lineWidth = 4+r()*8; const sx = r()*128, sy = r()*128; x.beginPath(); x.moveTo(sx, sy); x.quadraticCurveTo(sx+20*(r()-0.5), sy+20, sx+30*(r()-0.5), sy+45+r()*20); x.stroke(); }
    x.globalAlpha = 1;
  } else if (d.pattern === 'dots'){
    for (let i=0;i<9;i++){ x.beginPath(); x.ellipse(r()*128, r()*128, 12+r()*10, 8+r()*8, r()*3, 0, Math.PI*2); x.fill(); }
    x.fillStyle = d.color1; for (let i=0;i<140;i++){ x.beginPath(); x.arc(r()*128, r()*128, 1.5+r()*1.5, 0, Math.PI*2); x.fill(); }
    x.fillStyle = d.color2; for (let i=0;i<140;i++){ x.beginPath(); x.arc(r()*128, r()*128, 1.5+r()*1.5, 0, Math.PI*2); x.fill(); }
  } else if (d.pattern === 'hex'){
    x.strokeStyle = d.color2; x.lineWidth = 2;
    for (let row=0; row<10; row++) for (let col=0; col<10; col++){
      const cx = col*16 + (row%2)*8, cy = row*14;
      x.beginPath(); for (let k=0;k<6;k++){ const a = Math.PI/6 + k*Math.PI/3; x.lineTo(cx+Math.cos(a)*8, cy+Math.sin(a)*8); } x.closePath();
      if (r() < 0.35) x.fill(); else x.stroke();
    }
  }
  for (let i=0;i<500;i++){ x.fillStyle = `rgba(0,0,0,${r()*0.08})`; x.fillRect(r()*128, r()*128, 2, 2); }
  if (seams){ x.strokeStyle = 'rgba(0,0,0,0.16)'; x.lineWidth = 1; for (let y=0;y<128;y+=32){ x.beginPath(); x.moveTo(0,y+0.5); x.lineTo(128,y+0.5); x.stroke(); } for (let y=0;y<128;y+=32) for (let xx=((y/32)%2)*32; xx<128; xx+=64){ x.beginPath(); x.moveTo(xx+0.5,y); x.lineTo(xx+0.5,y+32); x.stroke(); } for (let i=0;i<10;i++){ x.fillStyle = `rgba(110,60,30,${0.05+r()*0.06})`; const sx = r()*128; x.fillRect(sx, r()*100, 1.5, 10+r()*20); } }
  else { x.strokeStyle = 'rgba(0,0,0,0.1)'; x.lineWidth = 1; x.beginPath(); x.moveTo(0, 64.5); x.lineTo(128, 64.5); x.moveTo(64.5, 0); x.lineTo(64.5, 128); x.stroke(); }
  const tex = new THREE.CanvasTexture(cv); tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  texCache[key] = tex; return tex;
}
const MAT = {
  dark:   new THREE.MeshStandardMaterial({color:0x2a2b27, roughness:0.8, metalness:0.3}),
  metal:  new THREE.MeshStandardMaterial({color:0x4d4e47, roughness:0.55, metalness:0.6}),
  steel:  new THREE.MeshStandardMaterial({color:0x6b6c66, roughness:0.45, metalness:0.7}),
  rubber: new THREE.MeshStandardMaterial({color:0x1e1e1c, roughness:0.95, metalness:0}),
  burnt:  new THREE.MeshStandardMaterial({color:0x1c1a18, roughness:1, metalness:0}),
  light:  new THREE.MeshStandardMaterial({color:0xe2dcc0, emissive:0x2a2617, roughness:0.3}),
  can:    new THREE.MeshStandardMaterial({color:0x4a4f33, roughness:0.8}),
  wood:   new THREE.MeshStandardMaterial({color:0x6e5232, roughness:0.9})
};
const trackTexBase = (() => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d');
  x.fillStyle = '#262522'; x.fillRect(0,0,64,64);
  x.fillStyle = '#4a4740'; for (let i=0;i<64;i+=16) x.fillRect(i,0,9,64);
  x.fillStyle = '#5c5850'; for (let i=0;i<64;i+=16) x.fillRect(i+2,26,5,12);
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3.2,3.2); return t;
})();

/* ---------- znaky / samolepky ---------- */
const decalCache = {}, decalMatCache = {};
function starPath(x, cx, cy, R, r, n){
  x.beginPath();
  for (let i=0;i<n*2;i++){ const a = -Math.PI/2 + i*Math.PI/n, rr = i%2 ? r : R; x.lineTo(cx+Math.cos(a)*rr, cy+Math.sin(a)*rr); }
  x.closePath();
}
function decalCanvas(key){
  if (decalCache[key]) return decalCache[key];
  const cv = document.createElement('canvas'); cv.width = cv.height = 256; const x = cv.getContext('2d'); x.scale(2, 2);
  const red = '#c8261c', white = '#f4f1e6';
  x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = 3;
  if (FLAGS.includes(key)){
    x.shadowBlur = 0; drawFlag(x, key);
  } else if (key === 'balken'){
    x.fillStyle = white; x.fillRect(14,44,100,40); x.fillRect(44,14,40,100);
    x.shadowBlur = 0; x.fillStyle = '#111'; x.fillRect(14,53,100,22); x.fillRect(53,14,22,100);
  } else if (key === 'redstar'){
    starPath(x,64,66,56,22,5); x.fillStyle = red; x.fill(); x.lineWidth = 4; x.strokeStyle = white; x.stroke();
  } else if (key === 'star'){
    x.strokeStyle = white; x.lineWidth = 8; x.beginPath(); x.arc(64,64,54,0,Math.PI*2); x.stroke();
    starPath(x,64,67,47,18,5); x.fillStyle = white; x.fill();
  } else if (key === 'hammer'){
    hammerSickle(x, red);
  } else if (key === 'latin'){
    x.fillStyle = white; x.fillRect(55,10,18,108); x.fillRect(28,34,72,18);
  } else if (key === 'ortho'){
    x.fillStyle = white; x.fillRect(57,8,14,112); x.fillRect(45,22,38,10); x.fillRect(28,42,72,14);
    x.save(); x.translate(64,90); x.rotate(-0.38); x.fillRect(-26,-6,52,12); x.restore();
  } else if (key === 'crescent'){
    x.fillStyle = white; x.beginPath(); x.arc(56,64,44,0,Math.PI*2); x.fill();
    x.shadowBlur = 0; x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.arc(72,60,37,0,Math.PI*2); x.fill();
    x.globalCompositeOperation = 'source-over'; x.shadowBlur = 3; starPath(x,98,60,15,6,5); x.fill();
  } else if (key === 'david'){
    x.strokeStyle = '#2b5fd6'; x.lineWidth = 9; x.lineJoin = 'round';
    for (const off of [-Math.PI/2, Math.PI/2]){
      x.beginPath(); for (let i=0;i<3;i++){ const a = off + i*Math.PI*2/3; x.lineTo(64+Math.cos(a)*50, 66+Math.sin(a)*50); } x.closePath(); x.stroke();
    }
  }
  decalCache[key] = cv; return cv;
}
function decalMat(key){
  if (decalMatCache[key]) return decalMatCache[key];
  const t = new THREE.CanvasTexture(decalCanvas(key));
  const m = new THREE.MeshStandardMaterial({map:t, transparent:true, alphaTest:0.05, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-4, polygonOffsetUnits:-4, roughness:0.8});
  m.userData.decal = true; decalMatCache[key] = m; return m;
}
const decalPreview = {};
function decalImg(key){ return decalPreview[key] || (decalPreview[key] = decalCanvas(key).toDataURL()); }

/* sloučí meshe ve skupině podle materiálu (méně draw callů) */
function mergeChildren(group){
  const by = new Map(), rm = [];
  for (const ch of group.children){
    if (!ch.isMesh) continue;
    ch.updateMatrix();
    const geo = ch.geometry.index ? ch.geometry.toNonIndexed() : ch.geometry.clone();
    geo.applyMatrix4(ch.matrix);
    if (!by.has(ch.material)) by.set(ch.material, []);
    by.get(ch.material).push(geo); rm.push(ch);
  }
  rm.forEach(m => group.remove(m));
  for (const [mat, list] of by){
    let n = 0; for (const g of list) n += g.attributes.position.count;
    const P = new Float32Array(n*3), N = new Float32Array(n*3), U = new Float32Array(n*2);
    let o = 0;
    for (const g of list){
      P.set(g.attributes.position.array, o*3); N.set(g.attributes.normal.array, o*3);
      if (g.attributes.uv) U.set(g.attributes.uv.array, o*2);
      o += g.attributes.position.count; g.dispose();
    }
    if (mat.userData.tri){
      const s = 0.3;
      for (let i=0;i<n;i++){
        const nx = Math.abs(N[i*3]), ny = Math.abs(N[i*3+1]), nz = Math.abs(N[i*3+2]);
        const px = P[i*3], py = P[i*3+1], pz = P[i*3+2];
        if (nx >= ny && nx >= nz){ U[i*2] = pz*s; U[i*2+1] = py*s; }
        else if (ny >= nz){ U[i*2] = px*s; U[i*2+1] = pz*s; }
        else { U[i*2] = px*s; U[i*2+1] = py*s; }
      }
    }
    const mg = new THREE.BufferGeometry();
    mg.setAttribute('position', new THREE.BufferAttribute(P,3));
    mg.setAttribute('normal', new THREE.BufferAttribute(N,3));
    mg.setAttribute('uv', new THREE.BufferAttribute(U,2));
    group.add(new THREE.Mesh(mg, mat));
  }
}
/* boční profil [[z,y],...] vytažený do šířky (osa x) */
function sideExtrude(pts, width){
  const sh = new THREE.Shape(); sh.moveTo(pts[0][0], pts[0][1]);
  for (let i=1;i<pts.length;i++) sh.lineTo(pts[i][0], pts[i][1]);
  const g = new THREE.ExtrudeGeometry(sh, {depth:width, bevelEnabled:false});
  g.translate(0,0,-width/2); g.rotateY(-Math.PI/2); return g;
}
const cylX = (r1,r2,h,seg) => { const g = new THREE.CylinderGeometry(r1,r2,h,seg); g.rotateZ(Math.PI/2); return g; };
const cylZ = (r1,r2,h,seg,from0) => { const g = new THREE.CylinderGeometry(r1,r2,h,seg); if (from0) g.translate(0,h/2,0); g.rotateX(Math.PI/2); return g; };

function slotPos(c, col, row){ return new V3((1-col)*c.W*0.27, c.clr+c.H*0.62, (1.5-row)*c.L*0.21); }


/* ---------- pásy z článků a kola podvozku ---------- */
const RG_MAT = new THREE.MeshStandardMaterial({vertexColors:true, roughness:0.72, metalness:0.45});
const TRK_MAT = new THREE.MeshStandardMaterial({vertexColors:true, roughness:0.82, metalness:0.5});
const _tm4 = new THREE.Matrix4();
function linkGeo(w, p, thk){
  const P = [], C1 = [0.34,0.29,0.26], C2 = [0.42,0.36,0.31], C3 = [0.72,0.71,0.68], C4 = [0.27,0.25,0.23];
  const bx = (a, b, c2, x, y, z, ry, col) => { const g = new THREE.BoxGeometry(a, b, c2); if (ry) g.rotateY(ry); g.translate(x, y, z); P.push([g, col]); };
  bx(w*0.94, thk*0.55, p*0.8, 0, 0, 0, 0, C1);                                   // článek
  for (const sd of [-1,1]) bx(w*0.44, thk*0.5, 0.04, sd*w*0.24, thk*0.45, p*0.05, sd*0.42, C2);   // šípové ozubení
  const pin = new THREE.CylinderGeometry(0.026, 0.026, w*0.99, 6); pin.rotateZ(Math.PI/2); pin.translate(0, 0, p*0.44); P.push([pin, C3]);   // čep
  for (const sd of [-1,1]){ const e = new THREE.BoxGeometry(0.05, thk*0.7, 0.07); e.translate(sd*w*0.47, 0, p*0.44); P.push([e, C3]); }   // koncovky
  for (const sd of [-1,1]) bx(0.035, 0.08, p*0.42, sd*0.055, -thk*0.28 - 0.04, 0, 0, C4);   // vodicí zuby
  return mergeColored(P);
}
const LINK_CACHE = {};
function makeTrack(w, circles, pitch0, thk, tx){
  // pás jako obal kolem kol: konvexní obal bodů na kružnicích (z, y)
  const pts = [];
  for (const c of circles) for (let i=0;i<48;i++){ const a = i/48*Math.PI*2; pts.push([c.z + Math.cos(a)*c.R, c.y + Math.sin(a)*c.R]); }
  pts.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
  const cr = (o, a, b) => (a[0]-o[0])*(b[1]-o[1]) - (a[1]-o[1])*(b[0]-o[0]);
  const lo = [], up = [];
  for (const p of pts){ while (lo.length >= 2 && cr(lo[lo.length-2], lo[lo.length-1], p) <= 0) lo.pop(); lo.push(p); }
  for (let i=pts.length-1;i>=0;i--){ const p = pts[i]; while (up.length >= 2 && cr(up[up.length-2], up[up.length-1], p) <= 0) up.pop(); up.push(p); }
  let hull = lo.slice(0, -1).concat(up.slice(0, -1));   // proti směru hodin v rovině (z, y)
  hull.reverse();                                          // po směru: spodek pásu jde dozadu
  // začít v nejnižším bodě vpředu
  let st = 0; hull.forEach((p, i) => { if (p[1] < hull[st][1] - 1e-6 || (Math.abs(p[1] - hull[st][1]) < 1e-6 && p[0] > hull[st][0])) st = i; });
  hull = hull.slice(st).concat(hull.slice(0, st));
  const segs = []; let per = 0;
  for (let i=0;i<hull.length;i++){ const A = hull[i], Bq = hull[(i+1) % hull.length], len = Math.hypot(Bq[0]-A[0], Bq[1]-A[1]); if (len < 1e-6) continue; segs.push({z:A[0], y:A[1], dz:(Bq[0]-A[0])/len, dy:(Bq[1]-A[1])/len, len, s0:per}); per += len; }
  const n = Math.max(12, Math.round(per/pitch0)), pitch = per/n;
  const key = w.toFixed(3) + ':' + pitch.toFixed(3);
  const geo = LINK_CACHE[key] || (LINK_CACHE[key] = linkGeo(w, pitch, thk));
  const inst = new THREE.InstancedMesh(geo, TRK_MAT, n*2); inst.frustumCulled = false; inst.castShadow = true; inst.receiveShadow = true;
  const k = {inst, n, pitch, per, segs, tx, s:0, spin:[]};
  trackFill(k);
  return k;
}
function trackFill(k){
  const {segs, per, n, pitch, tx} = k, ns = segs.length;
  // první článek najít hledáním, další jen posouvat dopředu
  let u0 = k.s % per, j = 0; while (j < ns-1 && segs[j+1].s0 <= u0) j++;
  for (let i=0;i<n;i++){
    let u = u0 + i*pitch; if (u >= per) u -= per;
    if (u < segs[j].s0) j = 0;
    while (j < ns-1 && segs[j+1].s0 <= u) j++;
    const g = segs[j], d = u - g.s0;
    // plynulý směr: průměr se sousedním úsekem podle polohy v úseku
    const nb = segs[d > g.len*0.5 ? (j+1) % ns : (j-1+ns) % ns], f = Math.abs(d/g.len - 0.5);
    let tz = g.dz*(1-f) + nb.dz*f, ty = g.dy*(1-f) + nb.dy*f; const tl = Math.hypot(tz, ty) || 1; tz /= tl; ty /= tl;
    const z = g.z + g.dz*d, y = g.y + g.dy*d;
    for (let sd=0; sd<2; sd++){
      _tm4.set(1, 0, 0, (sd ? 1 : -1)*tx,  0, tz, ty, y,  0, -ty, tz, z,  0, 0, 0, 1);
      k.inst.setMatrixAt(sd*n + i, _tm4);
    }
  }
  k.inst.instanceMatrix.needsUpdate = true;
}
function animTracks(k, dist){
  if (!dist) return;
  k.s = ((k.s + dist) % k.per + k.per) % k.per;
  for (const w of k.spin) w.m.rotation.x += dist/w.r;
  trackFill(k);
}
const WHEEL_CACHE = {};
function roadWheelGeo(rw, ww, single){
  const key = (single ? 's' : 'd') + rw.toFixed(3) + ':' + ww.toFixed(3); if (WHEEL_CACHE[key]) return WHEEL_CACHE[key];
  const P = [], TY = [0.1,0.1,0.095], DS = [0.36,0.35,0.32], RM = [0.26,0.25,0.23], HB = [0.55,0.54,0.5], BL = [0.78,0.77,0.73];
  const cx = (r1, h, seg, x, col) => { const g = new THREE.CylinderGeometry(r1, r1, h, seg); g.rotateZ(Math.PI/2); g.translate(x, 0, 0); P.push([g, col]); };
  const halves = single ? [0] : [-ww*0.29, ww*0.29], hw = single ? ww : ww*0.4;
  for (const x of halves){
    cx(rw, hw, 22, x, TY);                     // pryžová obruč
    cx(rw*0.8, hw + 0.012, 22, x, DS);         // ocelový disk
    cx(rw*0.62, hw + 0.024, 18, x, RM);        // prolis disku
  }
  cx(rw*0.24, ww + 0.06, 12, 0, HB);           // náboj
  cx(rw*0.13, ww + 0.1, 8, 0, RM);
  const nb = rw > 0.15 ? 8 : 0;
  for (let i=0;i<nb;i++){ const a = i/nb*Math.PI*2; const g = new THREE.CylinderGeometry(0.018, 0.018, ww + 0.075, 6); g.rotateZ(Math.PI/2); g.translate(0, Math.cos(a)*rw*0.4, Math.sin(a)*rw*0.4); P.push([g, BL]); }
  if (rw > 0.15) for (let i=0;i<6;i++){ const a = (i+0.5)/6*Math.PI*2; for (const x of halves){ const g = new THREE.CylinderGeometry(0.04, 0.04, hw + 0.03, 8); g.rotateZ(Math.PI/2); g.translate(x, Math.cos(a)*rw*0.5, Math.sin(a)*rw*0.5); P.push([g, [0.2,0.19,0.18]]); } }   // odlehčovací otvory
  return WHEEL_CACHE[key] = mergeColored(P);
}
function sprocketGeo(rs, ww){
  const key = 'spr' + rs.toFixed(3) + ':' + ww.toFixed(3); if (WHEEL_CACHE[key]) return WHEEL_CACHE[key];
  const P = [], RU = [0.44,0.34,0.27], RU2 = [0.36,0.28,0.22], HB = [0.55,0.54,0.5], BL = [0.78,0.77,0.73];
  const cx = (r1, h, seg, x, col) => { const g = new THREE.CylinderGeometry(r1, r1, h, seg); g.rotateZ(Math.PI/2); g.translate(x, 0, 0); P.push([g, col]); };
  const nt = Math.max(10, Math.round(rs*2*Math.PI/0.17));
  for (const x of [-ww*0.3, ww*0.3]){
    cx(rs*0.9, 0.06, 24, x, RU);
    for (let i=0;i<nt;i++){ const a = i/nt*Math.PI*2, g = new THREE.BoxGeometry(0.06, 0.1, 0.075); g.translate(0, rs*0.93, 0); g.rotateX(a); g.translate(x, 0, 0); P.push([g, RU]); }
  }
  cx(rs*0.55, ww*0.6, 18, 0, RU2);
  cx(rs*0.3, ww + 0.06, 14, 0, HB);
  for (let i=0;i<8;i++){ const a = i/8*Math.PI*2, g = new THREE.CylinderGeometry(0.02, 0.02, ww + 0.08, 6); g.rotateZ(Math.PI/2); g.translate(0, Math.cos(a)*rs*0.38, Math.sin(a)*rs*0.38); P.push([g, BL]); }
  return WHEEL_CACHE[key] = mergeColored(P);
}
function buildTank(d){
  if (isPlane(d)) return buildPlane(d);
  if (CHASSIS[d.chassis].ship) return buildShip(d);
  const c=CHASSIS[d.chassis], t=TURRETS[d.turret], g=GUNS[d.gun];
  const W=c.W, L=c.L, H=c.H, clr=c.clr, topY=clr+H;
  const camo = new THREE.MeshStandardMaterial({map:camoTex(d), roughness:0.82, metalness:0.12}); camo.userData.tri = true;
  const camoD = camo.clone(); camoD.side = THREE.DoubleSide; camoD.userData.tri = true;
  let trkRef = null;
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const add = (p, geo, mat, x=0, y=0, z=0, rx=0, ry=0, rz=0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x,y,z); m.rotation.set(rx,ry,rz); p.add(m); return m; };
  const box = (w,h,l) => new THREE.BoxGeometry(w,h,l);

  const wheels = [];
  const mkWheel = (x, y, z, rad, wd, steer) => {
    const st = new THREE.Group(); st.position.set(x,y,z); body.add(st);
    const sp = new THREE.Group(); st.add(sp);
    add(sp, cylX(rad,rad,wd,18), MAT.rubber); add(sp, cylX(rad*0.6,rad*0.6,wd+0.02,10), MAT.metal); add(sp, cylX(rad*0.22,rad*0.22,wd+0.08,8), MAT.dark);
    add(sp, box(wd+0.05,rad*1.1,0.08), MAT.dark); add(sp, box(wd+0.05,0.08,rad*1.1), MAT.dark);
    for (let i=0;i<10;i++){ const a = i/10*Math.PI*2; add(sp, box(wd+0.01,0.05,0.13), MAT.rubber, 0, Math.cos(a)*rad, Math.sin(a)*rad, -a, 0, 0); }
    mergeChildren(sp);
    wheels.push({st, sp, r:rad, steer});
  };

  /* ---------- podvozek ---------- */
  let trackTop = 0, upperY0, glacisLean, upperH;
  if (c.wheels){
    const na = c.axles || 4, spanW = na === 2 ? 0.3 : 0.38;
    const zs = [...Array(na)].map((_, i) => (-spanW + 2*spanW*i/(na-1))*L);
    for (const s of [-1,1]) zs.forEach((z, i) => mkWheel(s*(W/2-0.22), 0.56, z, 0.56, 0.42, i === na-1 ? 1 : (i === na-2 && na >= 4 ? 0.55 : 0)));
    for (const s of [-1,1]){
      add(body,box(0.52,0.05,L*0.36),camo,s*(W/2-0.22),1.16,-L*0.26);
      add(body,box(0.52,0.05,L*0.36),camo,s*(W/2-0.22),1.16,L*0.26);
    }
    const hw = W*0.84;
    upperY0 = clr+0.1; upperH = topY-upperY0; glacisLean = 0.9;
    add(body, sideExtrude([[-L/2,clr+0.15],[L/2-1.2,clr],[L/2,clr+H*0.5],[L/2-0.9,topY],[-L/2+0.25,topY],[-L/2,topY-0.3]], hw), camo);
    add(body, box(hw*0.9,0.05,0.5),camo,0,clr+H*0.32,L/2-0.25,0.9,0,0);
    for (const s of [-1,1]){
      add(body, box(0.04,0.55,0.7), MAT.dark, s*(hw/2+0.01), clr+H*0.6, -L*0.05);
      add(body, cylZ(0.09,0.09,0.08,10), MAT.light, s*hw*0.36, clr+H*0.62, L/2-0.62);
    }
  } else {
    trackTop = clr+0.42;
    const ht = !!c.halftrack, tW = c.L < 4 ? 0.5 : 0.66, tx = W/2-tW/2-0.01;
    const r = trackTop/2, Lt = ht ? L*0.56 : L*0.98, ri = r-0.09, tz = ht ? -L*0.2 : 0;
    // pás z jednotlivých článků (s ozubením a vodicími zuby), dvojitá pojezdová kola, ozubené hnací kolo, napínací kolo, kladky
    const thk = 0.07, rw = c.bigWheels ? ri-0.03 : Math.min(0.34, ri-0.05), wy = thk + 0.012 + rw;
    // tvar pásu: hnací kolo vepředu a napínací vzadu jsou zvednuté, pás k nim od země stoupá šikmo
    const Rs = c.bigWheels ? Math.min(rw*0.62, r*0.55) : Math.min(rw*0.85, r*0.6), Ri = Rs*0.92;
    const zf = tz + Lt/2 - Rs - thk, yf = 2*r - thk - Rs, zb = tz - Lt/2 + Ri + thk, yb = 2*r - thk - Ri;
    const gapF = Math.sqrt(Math.max(0, (Rs + rw + 0.05)**2 - (yf - wy)**2)), gapB = Math.sqrt(Math.max(0, (Ri + rw + 0.05)**2 - (yb - wy)**2));
    const z1 = zf - Math.max(gapF, Rs*0.6) - (c.bigWheels ? 0.02 : rw*0.35), z2 = zb + Math.max(gapB, Ri*0.6) + (c.bigWheels ? 0.02 : rw*0.35);
    const span = z1 - z2, n = Math.max(3, Math.floor(span/(2*rw+0.06))+1);
    const wz = i => z1 - i*span/(n-1);
    const circles = [{z:zf, y:yf, R:Rs + thk/2}, {z:zb, y:yb, R:Ri + thk/2}];
    for (let i=0;i<n;i++) circles.push({z:wz(i), y:wy, R:rw + 0.012 + thk/2});
    const rg = new THREE.Group(); body.add(rg);
    const trk = trkRef = makeTrack(tW, circles, c.L < 4 ? 0.15 : 0.18, thk, tx);
    rg.add(trk.inst);
    const wG = roadWheelGeo(rw, tW*0.82), sG = sprocketGeo(Rs, tW*0.8), iG = roadWheelGeo(Ri, tW*0.8, true), rG = c.bigWheels ? null : roadWheelGeo(0.085, tW*0.6, true);
    const spinAdd = (geo, x, y, z, rad) => { const m = new THREE.Mesh(geo, RG_MAT); m.position.set(x, y, z); rg.add(m); trk.spin.push({m, r:rad}); };
    for (const s of [-1,1]){
      for (let i=0;i<n;i++){
        const z = wz(i); spinAdd(wG, s*tx, wy, z, rw);
        // rameno odpružení od náboje ke korbě
        add(body, box(0.07, 0.07, rw*1.25), MAT.dark, s*(tx - tW*0.5 - 0.04), wy + rw*0.28, z + rw*0.5, -0.45, 0, 0);
      }
      spinAdd(sG, s*tx, yf, zf, Rs);
      spinAdd(iG, s*tx, yb, zb, Ri);
      // nosiče hnacího a napínacího kola
      add(body, box(0.1, 0.16, Rs*1.4), MAT.dark, s*(tx - tW*0.5 - 0.05), yf, zf - Rs*0.5);
      add(body, box(0.1, 0.16, Ri*1.4), MAT.dark, s*(tx - tW*0.5 - 0.05), yb, zb + Ri*0.5);
      if (rG) for (let i=0;i<3;i++) spinAdd(rG, s*tx, 2*r - thk - 0.085, z2 + span*(0.2 + i*0.3), 0.085);
      // vahadla podvozku mezi dvojicemi kol (jako u vahadlového odpružení)
      if (!c.bigWheels && !c.skirts && n >= 4) for (let i=0;i+1<n;i+=2){
        const z0 = wz(i+1), zA = wz(i), zm = (z0+zA)/2, ox = s*(tx + tW*0.41 + 0.05), z1 = zA;
        add(body, box(0.09, rw*0.42, (z1-z0)*0.62), MAT.dark, ox, wy + rw*0.62, zm);
        add(body, cylX(rw*0.16, rw*0.16, 0.12, 10), MAT.metal, ox, wy + rw*0.62, z0 + (z1-z0)*0.2);
        add(body, cylX(rw*0.16, rw*0.16, 0.12, 10), MAT.metal, ox, wy + rw*0.62, z1 - (z1-z0)*0.2);
        add(body, box(0.1, rw*0.3, 0.16), MAT.metal, ox, wy + rw*0.98, zm);
        add(body, cylZ(0.035, 0.035, (z1-z0)*0.5, 6), MAT.metal, ox, wy + rw*0.86, zm);
      }
      add(body,box(tW+0.06,0.05,L*1.01),camo,s*tx,trackTop+0.03,0);
      if (ht){
        mkWheel(s*tx, 0.48, L*0.34, 0.48, 0.36, 1);
        add(body,box(tW+0.1,0.06,1.3),camo,s*tx,1.02,L*0.34);
      }
      if (d.armor === 'heavy' || c.skirts){ for (let i=0;i<4;i++) add(body,box(0.04,trackTop*0.6,L*0.2),camo,s*(W/2+0.04),trackTop*0.66,-L*0.32+i*L*0.21,0,0,s*0.04); }
    }
    add(body, sideExtrude([[-L/2+0.15,clr],[L/2-0.4,clr],[L/2-0.05,trackTop],[-L/2,trackTop],[-L/2,clr+0.15]], W-2*tW), camo);
    upperY0 = trackTop; upperH = topY-upperY0;
    const sl = Math.min(upperH*1.25, L*0.22);
    glacisLean = Math.atan2(sl, upperH);
    add(body, sideExtrude([[-L/2,upperY0],[L/2,upperY0],[L/2-sl,topY],[-L/2+0.35,topY],[-L/2,topY-0.28]], W-0.1), camo);
    // světla, háky, nářadí
    for (const s of [-1,1]){
      add(body, cylZ(0.1,0.12,0.14,10), MAT.light, s*(W/2-0.3), trackTop+0.16, L/2-0.08);
      add(body, box(0.12,0.12,0.22), MAT.dark, s*W*0.22, clr+0.1, L/2-0.3);
      add(body, box(0.3,0.22,0.22), MAT.can, s*(W/2-0.32), trackTop+0.16, -L/2+0.35);
      add(body, box(0.26,0.22,0.22), MAT.can, s*(W/2-0.32), trackTop+0.16, -L/2+0.65);
    }
    add(body, box(0.42,0.2,0.9), MAT.dark, W/2-0.33, trackTop+0.15, -L*0.12);
    add(body, box(0.08,0.05,1.3), MAT.wood, -(W/2-0.3), trackTop+0.09, -L*0.05);
    add(body, box(0.24,0.03,0.3), MAT.metal, -(W/2-0.3), trackTop+0.09, L*0.12);
  }
  // čelní pancíř: průzor řidiče, kulomet, náhradní články pásu
  const gpt = (f) => ({z: L/2 - (c.wheels ? 0 : 0) - f*Math.tan(glacisLean)*upperH, y: upperY0 + f*upperH});
  if (!c.wheels){
    const dx = d.crew && d.crew.ridic ? (1-d.crew.ridic[0])*W*0.27 : W*0.25;
    const p = gpt(0.72);
    add(body, box(0.42,0.16,0.14), MAT.dark, dx, p.y, p.z+0.04, -glacisLean, 0, 0);
    const pm = gpt(0.6);
    add(body, new THREE.SphereGeometry(0.14,10,8), MAT.dark, -dx, pm.y, pm.z+0.02);
    add(body, cylZ(0.03,0.03,0.4,6,true), MAT.metal, -dx, pm.y, pm.z+0.05);
    const pl = gpt(0.25);
    for (let i=-2;i<=2;i++) add(body, box(0.34,0.06,0.2), MAT.dark, i*0.38, pl.y, pl.z+0.04, -glacisLean, 0, 0);
  } else {
    add(body, box(0.5,0.14,0.12), MAT.dark, W*0.2, topY-0.12, L/2-0.86, -0.9, 0, 0);
  }
  // detaily: tažná lana, periskopy, rezervní kolo, blatníky
  if (!c.wheels){
    const tW2 = c.L < 4 ? 0.5 : 0.66, tx2 = W/2 - tW2/2 - 0.01;
    for (const s of [-1,1]){
      const pts = []; for (let i=0;i<=8;i++){ const z = L*0.4 - i*L*0.1; pts.push(new V3(s*(W/2 - 0.02), topY - 0.14 - Math.sin(i/8*Math.PI)*0.05, z)); }
      add(body, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.035, 5, false), MAT.dark);
      for (const ez of [L*0.42, -L*0.42]) add(body, new THREE.TorusGeometry(0.09,0.03,5,10), MAT.dark, s*(W/2 - 0.02), topY - 0.14, ez, 0, Math.PI/2, 0);
      add(body, box(tW2+0.06, 0.04, 0.4), camo, s*tx2, trackTop+0.12, L/2+0.12, -0.5, 0, 0);
    }
    if (!c.bigWheels) add(body, cylZ(0.3,0.3,0.1,14), MAT.metal, W*0.22, clr+H*0.5, -L/2-0.06);
  }
  for (const px of [-0.25, 0.25]) add(body, box(0.18,0.1,0.24), MAT.dark, (d.crew && d.crew.ridic ? (1-d.crew.ridic[0])*W*0.27 : W*0.25) + px, topY+0.05, L*0.3);
  // motorový prostor a výfuky
  add(body, box(W*0.55,0.05,L*0.2), MAT.dark, 0, topY+0.025, -L*0.3);
  add(body, box(W*0.55,0.05,L*0.08), MAT.metal, 0, topY+0.03, -L*0.16);
  for (const s of [-1,1]){
    add(body, cylX(0.12,0.12,0.42,10), MAT.metal, s*W*0.24, topY-0.18, -L/2-0.12);
    add(body, cylZ(0.05,0.05,0.2,8), MAT.dark, s*W*0.24, topY-0.18, -L/2-0.3);
    add(body, cylX(0.16,0.16,0.04,12), MAT.metal, s*W*0.16, topY+0.03, L*0.3);
  }
  add(body, box(W*0.3,0.18,0.12), MAT.dark, 0, clr+H*0.35, -L/2-0.04);

  /* ---------- věž ---------- */
  const turret = new THREE.Group(); body.add(turret);
  const sight = new THREE.Object3D();
  let tw = W*0.64, tl = L*0.42, th = H*(t.openTop ? 0.62 : 0.78), gunY, gunZ, roofY = th;
  if (t.casemate && t.openTop){
    tw = W*0.86; tl = L*0.46; th = H*0.95; roofY = th*0.5;
    for (const s2 of [-1,1]) add(body, sideExtrude([[-tl/2,0],[tl/2,0],[tl/2-th*0.5,th],[-tl/2,th*0.8]], 0.08), camo, s2*(tw/2-0.04), topY, -L*0.12);
    add(body, box(tw,th*1.05,0.08), camo, 0, topY+th*0.48, -L*0.12+tl/2-th*0.25, -0.5, 0, 0);
    add(body, box(tw,th*0.5,0.08), camo, 0, topY+th*0.25, -L*0.12-tl/2+0.04);
    add(body, box(0.5,0.4,0.4), MAT.can, -tw*0.3, topY+0.2, -L*0.12-tl*0.3);
    turret.position.set(0, topY, -L*0.12);
    gunY = th*0.55; gunZ = tl/2 - th*0.3;
    sight.position.set(-tw*0.28, th+0.5, 0);
  } else if (t.casemate){
    tw = W*0.86; tl = L*0.5; th = H*0.85; roofY = th;
    const sup = sideExtrude([[-tl/2,0],[tl/2,0],[tl/2-th*0.72,th],[-tl/2+0.25,th],[-tl/2,th*0.8]], tw);
    add(body, sup, camo, 0, topY, L*0.12);
    turret.position.set(0, topY, L*0.12);
    gunY = th*0.42; gunZ = tl/2 - gunY*0.72 + 0.05;
    // velitelská kopule a periskopy na nástavbě (v těle)
    add(body, new THREE.CylinderGeometry(0.28,0.31,0.24,12), camo, -tw*0.27, topY+th+0.12, L*0.12-tl*0.08);
    add(body, new THREE.CylinderGeometry(0.25,0.25,0.04,12), MAT.metal, -tw*0.27, topY+th+0.26, L*0.12-tl*0.08);
    add(body, box(0.14,0.12,0.18), MAT.dark, tw*0.25, topY+th+0.06, L*0.12+tl*0.05);
    add(body, box(tw*0.7,0.3,0.4), camo, 0, topY+th*0.4, L*0.12-tl/2-0.18);
    sight.position.set(-tw*0.27, th+0.6, -tl*0.08);
  } else {
    turret.position.set(0, topY, c.wheels ? -L*0.04 : -L*0.06);
    if (d.turret === 'cone'){
      tw = Math.min(W*0.5, 1.4); tl = tw; th = H*0.72;
      add(turret, new THREE.CylinderGeometry(tw*0.3,tw*0.5,th,12), camo, 0, th/2, 0);
      add(turret, new THREE.CylinderGeometry(tw*0.31,tw*0.31,0.05,12), MAT.metal, 0, th+0.02, 0);
      roofY = th;
    } else if (d.turret === 'wedge'){
      tw = W*0.72; tl = L*0.44; th = H*0.72;
      add(turret, box(tw,th,tl), camo, 0, th/2, 0);
      for (const s2 of [-1,1]){ add(turret, box(tw*0.42,th*0.95,0.14), camo, s2*tw*0.31, th*0.48, tl/2+0.26, 0, s2*0.55, 0); }
      add(turret, box(tw*0.92,th*0.85,tl*0.35), camo, 0, th*0.45, -tl*0.62);
      add(turret, box(0.32,0.3,0.36), MAT.dark, tw*0.3, th+0.15, tl*0.15);
      add(turret, box(0.26,0.26,0.3), MAT.dark, -tw*0.32, th+0.13, tl*0.28);
      for (const s2 of [-1,1]) add(turret, box(0.08,th*0.6,tl*0.8), MAT.dark, s2*(tw/2+0.05), th*0.45, -tl*0.1);
      roofY = th;
    } else if (d.turret === 'unmanned'){
      tw = W*0.6; tl = L*0.34; th = 0.7;
      const ug = new THREE.CylinderGeometry(0.4,0.5,th,6); ug.rotateY(Math.PI/6);
      add(turret, ug, camo, 0, th/2, 0).scale.set(tw, 1, tl);
      add(turret, box(0.34,0.3,0.4), MAT.dark, tw*0.3, th+0.15, tl*0.1);
      add(turret, cylZ(0.09,0.09,0.06,10), MAT.light, tw*0.3, th+0.15, tl*0.1+0.22);
      add(turret, box(0.26,0.26,0.3), MAT.dark, -tw*0.32, th+0.13, -tl*0.1);
      for (const s2 of [-1,1]) for (let i=0;i<4;i++) add(turret, cylZ(0.05,0.05,0.2,8), MAT.dark, s2*tw*0.42, th*0.6+i*0.08, tl*0.15, -0.6, s2*0.4, 0);
      roofY = th;
    } else if (d.turret === 'ktiger'){
      tw = W*0.66; tl = L*0.5; th = H*0.78;
      add(turret, sideExtrude([[-tl*0.55,0],[tl*0.4,0],[tl*0.5,th*0.35],[tl*0.36,th],[-tl*0.5,th],[-tl*0.62,th*0.55]], tw), camo);
      for (const s2 of [-1,1]) add(turret, box(0.06, th*0.7, tl*0.55), camo, s2*(tw/2+0.03), th*0.45, -tl*0.05, 0, 0, s2*0.12);
      add(turret, box(tw*0.5, 0.1, tl*0.3), MAT.dark, 0, th+0.05, -tl*0.25);
    } else if (d.turret === 'pan' || d.turret === 'saucer'){
      const sa = d.turret === 'saucer';
      tw = W*(sa ? 0.78 : 0.72); tl = L*(sa ? 0.42 : 0.44); th = H*(sa ? 0.5 : 0.62);
      const dome = add(turret, new THREE.SphereGeometry(1,24,10,0,Math.PI*2,0,Math.PI/2), camo, 0, 0.04, 0);
      dome.scale.set(tw*0.52, th*1.1, tl*0.56);
      add(turret, new THREE.CylinderGeometry(tw*0.53,tw*0.56,0.1,24), camo, 0, 0.05, 0).scale.z = tl/tw*1.05;
      roofY = th*0.95;
    } else if (d.turret === 'hex'){
      tw = W*0.7; tl = L*0.44; th = H*0.85;
      const tg = new THREE.CylinderGeometry(0.42,0.52,th,6); tg.rotateY(Math.PI/6);
      add(turret, tg, camo, 0, th/2, 0).scale.set(tw, 1, tl);
      add(turret, box(tw*0.7,th*0.8,tl*0.3), camo, 0, th*0.44, -tl*0.6);
      add(turret, box(tw*0.75,0.08,tl*0.5), MAT.dark, 0, th+0.04, -tl*0.05);
    } else if (d.turret === 'osc'){
      tw = W*0.58; tl = L*0.52; th = H*0.82;
      add(turret, new THREE.CylinderGeometry(tw*0.5,tw*0.53,th*0.35,16), camo, 0, th*0.175, 0);
      const up = new THREE.CylinderGeometry(0.38,0.48,th*0.65,8); up.rotateY(Math.PI/8);
      add(turret, up, camo, 0, th*0.67, -tl*0.08).scale.set(tw*1.05, 1, tl*1.05);
      add(turret, box(tw*0.7,th*0.5,tl*0.3), camo, 0, th*0.7, -tl*0.62);
      for (const s2 of [-1,1]) add(turret, cylX(0.12,0.12,0.1,10), MAT.dark, s2*tw*0.52, th*0.38, tl*0.05);
    } else if (d.turret === 'rws'){
      tw = 1.0; tl = 1.1; th = 0.55;
      add(turret, new THREE.CylinderGeometry(0.42,0.45,0.18,14), MAT.metal, 0, 0.09, 0);
      add(turret, box(0.7,0.4,0.8), camo, 0, 0.38, 0);
      add(turret, box(0.28,0.24,0.3), MAT.dark, -0.42, 0.62, 0.1);
      add(turret, cylZ(0.07,0.07,0.06,10), MAT.light, -0.42, 0.62, 0.27);
      roofY = th;
    } else if (d.turret === 'round'){
      const dome = add(turret, new THREE.SphereGeometry(1,22,10,0,Math.PI*2,0,Math.PI/2), camo, 0, 0.06, 0);
      dome.scale.set(tw*0.52, th*1.08, tl*0.55);
      const ring = add(turret, new THREE.CylinderGeometry(tw*0.53,tw*0.55,0.14,22), camo, 0, 0.07, 0); ring.scale.z = tl/tw*1.04;
      add(turret, box(tw*0.62,th*0.5,tl*0.28), camo, 0, th*0.32, -tl*0.6);
      roofY = th*0.95;
    } else if (d.turret === 'box'){
      const tg = new THREE.CylinderGeometry(0.4,0.5,th,8); tg.rotateY(Math.PI/8);
      const m = add(turret, tg, camo, 0, th/2, 0); m.scale.set(tw, 1, tl);
      add(turret, box(tw*0.74,th*0.72,tl*0.32), camo, 0, th*0.42, -tl*0.58);
      add(turret, box(tw*0.8,0.18,tl*0.22), MAT.dark, 0, th*0.55, -tl*0.76);
    } else {
      const wg = new THREE.CylinderGeometry(0.43,0.5,th,8,1,true); wg.rotateY(Math.PI/8);
      const m = add(turret, wg, camoD, 0, th/2, 0); m.scale.set(tw, 1, tl);
      add(turret, new THREE.CylinderGeometry(tw*0.46,tw*0.46,0.08,16), MAT.dark, 0, 0.04, 0);
      add(turret, box(0.5,0.4,0.4), MAT.can, -tw*0.25, 0.25, -tl*0.25);
      roofY = th*0.4;
    }
    if (!t.openTop && !t.rws && !t.unmanned){
      const cx = tw*0.22, cz = -tl*0.14, cy = roofY - (d.turret==='round' ? 0.12 : 0);
      add(turret, new THREE.CylinderGeometry(0.3,0.33,0.26,14), camo, cx, cy+0.12, cz);
      for (let i=0;i<6;i++){ const a = i/6*Math.PI*2; add(turret, box(0.12,0.08,0.06), MAT.dark, cx+Math.sin(a)*0.31, cy+0.18, cz+Math.cos(a)*0.31, 0, a, 0); }
      add(turret, new THREE.CylinderGeometry(0.27,0.27,0.05,14), MAT.metal, cx, cy+0.27, cz);
      add(turret, box(0.1,0.12,0.36), MAT.dark, cx, cy+0.36, cz+0.05);
      add(turret, cylZ(0.025,0.025,0.6,6,true), MAT.metal, cx, cy+0.36, cz+0.2);
      add(turret, new THREE.CylinderGeometry(0.22,0.22,0.05,12), MAT.metal, -tw*0.22, cy+0.03, -tl*0.1);
      add(turret, box(0.16,0.14,0.2), MAT.dark, -tw*0.3, roofY - (d.turret==='round'?0.1:0) + 0.06, tl*0.22);
      for (const s of [-1,1]) for (let i=0;i<3;i++){
        add(turret, cylZ(0.05,0.05,0.22,8), MAT.dark, s*tw*(0.4 - (d.turret==='round'?0.05:0)), th*0.55 + i*0.1, tl*0.18, -0.5, s*0.3, 0);
      }
    }
    if (!t.openTop && !t.rws){
      add(turret, new THREE.CylinderGeometry(tw*0.53, tw*0.56, 0.08, 20, 1, true), MAT.dark, 0, 0.04, 0);
      for (const s of [-1,1]){
        add(turret, new THREE.TorusGeometry(0.16,0.025,4,8,Math.PI), MAT.dark, s*tw*0.47, th*0.78, -tl*0.15, 0, s*Math.PI/2, 0);
        if (d.turret === 'box' || d.turret === 'hex') for (let k=0;k<3;k++) add(turret, box(0.06,0.18,0.3), MAT.dark, s*tw*0.46, th*0.35, tl*0.05 - k*0.32);
      }
    }
    add(turret, new THREE.CylinderGeometry(0.012,0.02,2.4,4), MAT.dark, -tw*0.36, roofY+1.15, -tl*0.4);
    gunY = d.turret === 'cone' ? th*0.55 : d.turret === 'unmanned' ? th*0.55 : d.turret === 'wedge' ? th*0.48 : d.turret === 'round' ? th*0.45 : (d.turret === 'pan' || d.turret === 'saucer') ? th*0.42 : d.turret === 'ktiger' ? th*0.45 : d.turret === 'osc' ? th*0.68 : d.turret === 'rws' ? 0.42 : th*0.5;
    gunZ = d.turret === 'cone' ? tw*0.4 : d.turret === 'wedge' ? tl*0.5 : d.turret === 'unmanned' ? tl*0.45 : (d.turret === 'round' || d.turret === 'pan' || d.turret === 'saucer' || d.turret === 'ktiger') ? tl*0.5 : d.turret === 'osc' ? tl*0.4 : d.turret === 'rws' ? 0.4 : (t.openTop ? tl*0.42 : tl*0.47);
    sight.position.set(0, Math.max(roofY+0.55, gunY + ((g.auto || g.rocket || (g.barrels && g.barrels.length > 1)) ? 1.05 : 0.65)), 0);
  }
  turret.add(sight);

  /* ---------- kanón ---------- */
  const gunPivot = new THREE.Group(); gunPivot.position.set(0, gunY, gunZ); turret.add(gunPivot);
  const r = 0.04 + g.cal*0.0007;
  const multi = g.barrels.length > 1;
  if (g.missile){
    add(gunPivot, box(0.7,0.18,0.6), MAT.metal, 0, -0.15, 0);
    add(gunPivot, box(0.14,0.3,0.3), MAT.dark, 0, 0.12, -0.1);
  } else if (g.key === 'rr106'){
    add(gunPivot, box(0.3,0.25,0.4), MAT.metal, 0, -0.18, 0);
  } else if (g.rocket){
    add(gunPivot, box(1.3,0.12,0.9), MAT.metal, 0, -0.32, 0.1);
    for (const s2 of [-1,1]) add(gunPivot, box(0.08,0.55,0.8), MAT.dark, s2*0.66, -0.05, 0.1);
  } else if (g.auto){
    add(gunPivot, box(0.35+g.barrels.length*0.14,0.45,1.0), MAT.metal, 0, 0, -0.15);
    for (const s2 of [-1,1]) add(gunPivot, box(0.16,0.45,0.32), MAT.dark, s2*0.2, 0.42, -0.2);
    if (t.openTop) add(gunPivot, box(tw*0.86,0.85,0.05), camo, 0, 0.12, 0.42);
    else add(gunPivot, box(0.9,0.6,0.25), camo, 0, 0, 0.3);
  } else if (multi){
    add(gunPivot, box(1.6,0.85,0.55), camo, 0, 0, 0.12);
    add(gunPivot, box(1.2,0.6,0.9), MAT.metal, 0, 0, -0.4);
  } else if (t.casemate){
    const sk = add(gunPivot, new THREE.SphereGeometry(0.34+g.cal/600,14,10), camo, 0, 0, 0.05); sk.scale.z = 0.7;
  } else if (d.turret === 'round'){
    add(gunPivot, cylX(0.24+g.cal/650,0.24+g.cal/650,Math.min(tw*0.5,0.5+g.cal/220),16), camo, 0, 0, 0.1);
  } else if (t.openTop){
    add(gunPivot, box(tw*0.8,0.75,0.05), camo, 0, 0.1, 0.25);
    add(gunPivot, box(0.4,0.35,0.5), MAT.metal, 0, 0, 0);
  } else {
    add(gunPivot, box(Math.min(tw*0.55,0.55+g.cal/260), 0.4+g.cal/420, 0.34), camo, 0, 0, 0.12);
  }
  const recoil = new THREE.Group(); gunPivot.add(recoil);
  const muzzles = [];
  if (g.missile){
    for (const [ox, oy] of g.barrels){
      add(recoil, cylZ(0.1,0.1,g.len,12,true), MAT.can, ox, oy, -0.3);
      add(recoil, cylZ(0.11,0.11,0.06,12,true), MAT.dark, ox, oy, g.len-0.33);
      const mz = new THREE.Object3D(); mz.position.set(ox, oy, g.len-0.2); recoil.add(mz); muzzles.push(mz);
    }
  } else if (g.key === 'rr106'){
    add(recoil, cylZ(0.085,0.085,g.len,12,true), MAT.steel, 0, 0.05, -1.1);
    add(recoil, cylZ(0.18,0.11,0.5,12,true), MAT.dark, 0, 0.05, -1.55);
    add(recoil, cylZ(0.12,0.12,0.5,12,true), MAT.metal, 0, 0.05, -0.2);
    add(recoil, cylZ(0.02,0.02,1.6,6,true), MAT.metal, 0, 0.22, -0.4);
    const mz = new THREE.Object3D(); mz.position.set(0, 0.05, g.len-1.0); recoil.add(mz); muzzles.push(mz);
  } else if (g.rocket){
    const rail = box(0.1,0.06,g.len), rk = cylZ(0.066,0.066,1.4,8,true), tip = new THREE.ConeGeometry(0.066,0.25,8);
    tip.rotateX(Math.PI/2);
    for (const ry of [0.13,-0.13]) for (const rx of [-0.45,-0.15,0.15,0.45]){
      add(recoil, rail, MAT.dark, rx, ry-0.08, g.len/2-0.6);
      add(recoil, rk, MAT.can, rx, ry, g.len-2.2);
      add(recoil, tip, MAT.metal, rx, ry, g.len-0.68);
      const mz = new THREE.Object3D(); mz.position.set(rx, ry, g.len-0.4); recoil.add(mz); muzzles.push(mz);
    }
  } else {
    const z0 = g.auto ? 0.35 : (multi ? 0.4 : 0.25);
    for (const [ox, oy] of g.barrels){
      add(recoil, cylZ(r*0.82, r, g.len, 12, true), MAT.steel, ox, oy, z0);
      add(recoil, cylZ(r*1.55, r*1.55, g.len*0.22, 12, true), g.auto ? MAT.dark : camo, ox, oy, z0);
      if (['g88','naval','g128','g75L','naval120','g183','g105','g120','g100','g125'].includes(g.key)) add(recoil, cylZ(r*1.4, r*1.4, 0.4, 12, true), MAT.steel, ox, oy, z0+g.len*0.52);
      if (g.key === 'g88' || g.key === 'g75L'){
        add(recoil, cylZ(r*1.7, r*1.7, 0.13, 12, true), MAT.dark, ox, oy, z0+g.len-0.12);
        add(recoil, cylZ(r*1.7, r*1.7, 0.13, 12, true), MAT.dark, ox, oy, z0+g.len-0.36);
        add(recoil, cylZ(r*1.25, r*1.25, 0.36, 10, true), MAT.dark, ox, oy, z0+g.len-0.36);
      } else if (g.key === 'h152'){
        add(recoil, cylZ(r*1.55, r*1.55, 0.5, 12, true), MAT.dark, ox, oy, z0+g.len-0.42);
        for (const s2 of [-1,1]) add(recoil, box(0.06,r*2.2,0.3), MAT.metal, ox+s2*r*1.5, oy, z0+g.len-0.18);
      } else if (g.key === 'g57' || g.key === 'g37'){
        add(recoil, cylZ(r*1.5, r*1.5, 0.2, 10, true), MAT.dark, ox, oy, z0+g.len-0.18);
      } else if (g.key === 'naval' || g.key === 'g75' || g.key === 'naval120'){
        add(recoil, cylZ(r*1.25, r*1.25, 0.12, 12, true), MAT.dark, ox, oy, z0+g.len-0.1);
      } else if (g.key === 'g183'){
        add(recoil, cylZ(r*1.3, r*1.3, g.len*0.3, 14, true), camo, ox, oy, z0+g.len*0.2);
      } else if (g.auto){
        add(recoil, cylZ(r*1.9, r*1.0, 0.36, 10, true), MAT.dark, ox, oy, z0+g.len-0.05);
        add(recoil, cylZ(r*1.6, r*1.6, g.len*0.45, 10, true), MAT.metal, ox, oy-0.1, z0);
      }
      const mz = new THREE.Object3D(); mz.position.set(ox, oy, z0+g.len+0.25); recoil.add(mz); muzzles.push(mz);
    }
    if (!g.auto && !multi && g.cal >= 88) for (const s2 of [-1,1]) add(recoil, cylZ(0.07,0.07,0.8,8,true), MAT.metal, s2*r*1.9, r*1.2, 0.1);
  }

  mergeChildren(body); mergeChildren(turret); mergeChildren(gunPivot); mergeChildren(recoil);
  const decal = (parent, key, x, y, z, size) => {
    if (!key || key === 'none') return;
    for (const s of [-1,1]){
      const m = new THREE.Mesh(new THREE.PlaneGeometry(size,size), decalMat(key));
      m.position.set(s*x, y, z); m.rotation.y = s*Math.PI/2; m.renderOrder = 2; parent.add(m);
    }
  };
  if (d.stickers && d.stickers.length && THREE.DecalGeometry){
    root.updateMatrixWorld(true);
    const dmy = new THREE.Object3D();
    for (const st of d.stickers){
      const grp = st.part === 'turret' ? turret : body;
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
  if (c.wheels) decal(body, d.decalHull, W*0.42+0.02, clr+H*0.58, -L*0.12, Math.min(H*0.55, 0.8));
  else decal(body, d.decalHull, (W-0.1)/2+0.015, (upperY0+topY)/2, -L*0.1, Math.min(upperH*0.85, 0.85));
  if (t.casemate) decal(body, d.decalTurret, tw/2+0.015, topY+th*0.48, L*0.12, Math.min(th*0.7, 0.8));
  else if (d.turret === 'round') decal(turret, d.decalTurret, tw*0.47+0.03, th*0.42, 0, Math.min(th*0.6, 0.72));
  else decal(turret, d.decalTurret, tw*(t.openTop ? 0.43 : 0.416)+0.03, th*0.5, 0, Math.min(th*0.68, 0.75));
  return {
    root, body, turret, gunPivot, recoil, muzzles, sight, W, L, H, clr, topY, tw, th, tl, trackTex:null, trk:trkRef, wheels,
    markX: c.wheels ? W/2-0.22 : W/2-(c.L < 4 ? 0.26 : 0.34), markW: c.wheels ? 0.42 : (c.L < 4 ? 0.5 : 0.66),
    hullBox:{min:new V3(-W/2,0.15,-L/2), max:new V3(W/2,topY,L/2)},
    tBox:{min:new V3(-tw/2,0,-tl/2), max:new V3(tw/2,Math.max(th,roofY),tl/2)},
    casemate:!!t.casemate
  };
}

