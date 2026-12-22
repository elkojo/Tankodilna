'use strict';
/* ================= GARAGE ================= */
const gScene = new THREE.Scene();
gScene.background = new THREE.Color('#1d1f1b');
gScene.fog = new THREE.Fog('#1d1f1b', 28, 60);
const gCam = new THREE.PerspectiveCamera(42, 1, 0.2, 4000);
gScene.add(new THREE.HemisphereLight(0xe8e2cf, 0x3a362c, 0.85));
const gSun = new THREE.DirectionalLight(0xfff1d6, 1.05); gSun.position.set(6,14,7); gScene.add(gSun);
gSun.castShadow = true; gSun.shadow.mapSize.set(SHADOW_RES, SHADOW_RES); gSun.shadow.bias = -0.0006; gSun.shadow.normalBias = 0.02; Object.assign(gSun.shadow.camera, {left:-14, right:14, top:14, bottom:-14, near:0.5, far:60}); gSun.shadow.camera.updateProjectionMatrix();
gScene.environment = makeEnv('#b8c4c8', '#d8d0bc', '#4a4636');
const gLamp = new THREE.PointLight(0xffe2b0, 0.9, 40); gLamp.position.set(0, 9, 3); gScene.add(gLamp);
/* ---------- tovární hala (garáž) ---------- */
const FAC = {workers:[], pairs:[], bubbleT:2, sparks:null, welder:null};
function canvasTex(w, h, draw, rx = 1, ry = 1){
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); return t;
}
function buildFactory(){
  FAC.root = new THREE.Group(); gScene.add(FAC.root);
  const S = FAC.root, R = 19, HT = 13;
  const r = seeded(77);
  const SM = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({color:c, roughness:0.85, metalness:0.1}, o));
  const LM = (o) => new THREE.MeshLambertMaterial(o);
  const floorT = canvasTex(256, 256, (x, w, h) => {
    x.fillStyle = '#6b6961'; x.fillRect(0,0,w,h);
    for (let i=0;i<900;i++){ x.fillStyle = `rgba(${r()<0.5?0:255},${r()<0.5?0:255},${r()<0.5?0:255},${r()*0.05})`; x.fillRect(r()*w, r()*h, 2+r()*6, 2+r()*6); }
    for (let i=0;i<6;i++){ x.fillStyle = `rgba(20,18,14,${0.08+r()*0.1})`; x.beginPath(); x.ellipse(r()*w, r()*h, 10+r()*30, 6+r()*20, r()*3, 0, Math.PI*2); x.fill(); }
    x.strokeStyle = 'rgba(30,28,24,.45)'; x.lineWidth = 2; x.strokeRect(0,0,w,h);
  }, 6, 6);
  const wallT = canvasTex(256, 256, (x, w, h) => {
    x.fillStyle = '#7a5847'; x.fillRect(0,0,w,h);
    x.strokeStyle = 'rgba(205,190,170,.35)'; x.lineWidth = 2;
    for (let y=0;y<h;y+=16){ x.beginPath(); x.moveTo(0,y); x.lineTo(w,y); x.stroke(); for (let xx=((y/16)%2)*16; xx<w; xx+=32){ x.beginPath(); x.moveTo(xx,y); x.lineTo(xx,y+16); x.stroke(); } }
    for (let i=0;i<300;i++){ x.fillStyle = `rgba(0,0,0,${r()*0.12})`; x.fillRect(r()*w, r()*h, 14, 6); }
    x.fillStyle = '#4b5646'; x.fillRect(0, h*0.62, w, h*0.38);
    x.fillStyle = '#2e352b'; x.fillRect(0, h*0.62, w, 5);
  }, 5, 1);
  const hall = new THREE.Group(); S.add(hall);
  const add = (p, geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x,y,z); m.rotation.set(rx,ry,rz); p.add(m); return m; };
  const box = (w,h,l) => new THREE.BoxGeometry(w,h,l);
  const steel = SM('#3b4552', {metalness:0.5, roughness:0.6}), yellow = SM('#d9a520', {metalness:0.3, roughness:0.55}), orange = SM('#c0601a');
  const dark = SM('#2a2b27'), wood = SM('#7a5b36'), brass = SM('#c9a24a', {metalness:0.7, roughness:0.35}), tip = SM('#6b6c66', {metalness:0.6, roughness:0.4});
  const crate = SM('#55603a'), red = SM('#9a2f22'), blue = SM('#2c4f7a'), rubber = SM('#1e1e1c', {roughness:0.95}), metal = SM('#6b6c66', {metalness:0.7, roughness:0.4});
  const glow = new THREE.MeshBasicMaterial({color:0xd8e2df}), bulb = new THREE.MeshBasicMaterial({color:0xfff1c8});
  // podlaha, stěny, strop
  const floor = add(hall, new THREE.PlaneGeometry(2*R, 2*R), LM({map:floorT}), 0, -0.12, 0, -Math.PI/2); floor.renderOrder = -1;
  const wallM = LM({map:wallT});
  for (const [x, z, ry] of [[0,-R,0],[0,R,Math.PI],[-R,0,Math.PI/2],[R,0,-Math.PI/2]]) add(hall, new THREE.PlaneGeometry(2*R, HT), wallM, x, HT/2-0.12, z, 0, ry, 0);
  add(hall, new THREE.PlaneGeometry(2*R, 2*R), LM({color:0x23241f}), 0, HT-0.12, 0, Math.PI/2);
  // otočná plošina s plánkem
  const gridT = canvasTex(256, 256, (x, w, h) => {
    x.fillStyle = '#3a4036'; x.fillRect(0,0,w,h);
    x.strokeStyle = 'rgba(214,205,174,.22)'; x.lineWidth = 1;
    for (let i=0;i<=w;i+=16){ x.beginPath(); x.moveTo(i,0); x.lineTo(i,h); x.stroke(); x.beginPath(); x.moveTo(0,i); x.lineTo(w,i); x.stroke(); }
  }, 3, 3);
  add(S, new THREE.CylinderGeometry(7.2,7.4,0.12,48), [SM('#3a3c37',{metalness:0.5}), LM({map:gridT}), SM('#3a3c37')], 0, -0.06, 0);
  // žluté čáry pracoviště
  const lineM = LM({color:0xd8b130});
  for (const s of [-1,1]){ add(hall, box(18,0.02,0.18), lineM, 0, -0.1, s*9); add(hall, box(0.18,0.02,18), lineM, s*9, -0.1, 0); }
  // sloupy a vazníky
  for (let k=-15;k<=15;k+=7.5){
    for (const s of [-1,1]){ add(hall, box(0.6,HT,0.45), steel, s*(R-0.35), HT/2-0.12, k); add(hall, box(0.45,HT,0.6), steel, k, HT/2-0.12, s*(R-0.35)); }
  }
  for (let k=-16;k<=16;k+=8){ add(hall, box(2*R,0.45,0.3), steel, 0, HT-0.6, k); add(hall, box(2*R,0.15,0.15), steel, 0, HT-2, k); for (let q=-17;q<=17;q+=4.25) add(hall, box(0.12,1.6,0.12), steel, q, HT-1.3, k, 0, 0, 0.6*(q%2 ? 1 : -1)); }
  // okna
  for (const s of [-1,1]) for (const z of [-12,-4,4,12]){
    add(hall, box(0.1,3.0,5), glow, s*(R-0.06), 8, z);
    add(hall, box(0.12,0.12,5.1), dark, s*(R-0.1), 8, z); add(hall, box(0.12,3.1,0.12), dark, s*(R-0.1), 8, z);
  }
  // vrata
  const doorT = canvasTex(128, 128, (x, w, h) => {
    x.fillStyle = '#3a4a3f'; x.fillRect(0,0,w,h);
    x.fillStyle = 'rgba(0,0,0,.25)'; for (let i=0;i<w;i+=16) x.fillRect(i,0,4,h);
    for (let i=-h;i<w;i+=16){ x.fillStyle = (i/16)%2 ? '#d9a520' : '#1c1c1a'; x.beginPath(); x.moveTo(i,h); x.lineTo(i+8,h); x.lineTo(i+20,h-12); x.lineTo(i+12,h-12); x.fill(); }
  }, 2, 1);
  add(hall, new THREE.PlaneGeometry(14, 10), LM({map:doorT}), 0, 4.88, R-0.05, 0, Math.PI, 0);
  // jeřáb
  for (const s of [-1,1]) add(hall, box(0.4,0.5,2*R), yellow, s*10, 10.8, 0);
  add(hall, box(20.6,0.7,0.8), yellow, 0, 10.4, -5);
  add(hall, box(1.2,0.8,1.6), dark, 3, 9.8, -5);
  add(hall, new THREE.CylinderGeometry(0.03,0.03,3.7,6), metal, 3, 7.6, -5);
  add(hall, new THREE.TorusGeometry(0.3,0.07,8,16,Math.PI*1.4), dark, 3, 5.5, -5, 0, 0, 2);
  add(hall, box(0.5,0.6,0.4), yellow, 3, 6, -5);
  // lampy
  for (const [x, z] of [[-9,-9],[9,-9],[-9,9],[9,9],[0,-14],[0,14]]){
    add(hall, new THREE.CylinderGeometry(0.02,0.02,3.2,4), dark, x, 11.2, z);
    add(hall, new THREE.ConeGeometry(0.7,0.5,14,1,true), SM('#3c4a37',{side:THREE.DoubleSide}), x, 9.5, z);
    add(hall, new THREE.SphereGeometry(0.2,10,8), bulb, x, 9.25, z);
  }
  // nápis
  const signT = canvasTex(512, 96, (x, w, h) => {
    x.fillStyle = '#2f3a2c'; x.fillRect(0,0,w,h); x.strokeStyle = '#d6cdae'; x.lineWidth = 4; x.strokeRect(6,6,w-12,h-12);
    x.fillStyle = '#d6cdae'; x.font = '700 56px "Saira Stencil One", Impact, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('TANKODÍLNA – ZÁVOD 1', w/2, h/2+3);
  });
  add(hall, new THREE.PlaneGeometry(12, 2.2), LM({map:signT}), 0, 9.6, -R+0.08);
  const warnT = canvasTex(256, 128, (x, w, h) => {
    x.fillStyle = '#d9a520'; x.fillRect(0,0,w,h); x.strokeStyle = '#1c1c1a'; x.lineWidth = 8; x.strokeRect(8,8,w-16,h-16);
    x.fillStyle = '#1c1c1a'; x.font = '700 34px "Barlow Condensed", Arial, sans-serif'; x.textAlign = 'center'; x.fillText('POZOR,', w/2, 54); x.fillText('JEDE TANK!', w/2, 94);
  });
  add(hall, new THREE.PlaneGeometry(2.4, 1.2), LM({map:warnT}), -R+0.08, 3.6, 8, 0, Math.PI/2, 0);
  add(hall, new THREE.PlaneGeometry(2.4, 1.2), LM({map:warnT}), R-0.08, 3.6, -4, 0, -Math.PI/2, 0);
  mergeChildren(hall);
  hall.children.forEach(m => { m.receiveShadow = true; });

  // regály s díly
  const props = new THREE.Group(); S.add(props);
  const wheelG = cylX(0.36,0.36,0.2,14), hubG = cylX(0.14,0.14,0.24,8);
  const shelf = (x, z, ry) => {
    const g = new THREE.Group(); g.position.set(x, -0.12, z); g.rotation.y = ry; props.add(g);
    for (const sx of [-1.6,1.6]) for (const sz of [-0.5,0.5]) add(g, box(0.1,4.2,0.1), orange, sx, 2.1, sz);
    for (let lv=0; lv<4; lv++){
      const y = 0.35 + lv*1.15;
      add(g, box(3.3,0.07,1.1), orange, 0, y, 0);
      let px = -1.3;
      while (px < 1.25){
        const k = r();
        if (k < 0.3){ add(g, wheelG, metal, px+0.12, y+0.4, 0); add(g, hubG, dark, px+0.12, y+0.4, 0); px += 0.32; }
        else if (k < 0.55){ const s = 0.4+r()*0.25; add(g, box(s,s,s), r()<0.5?crate:wood, px+s/2, y+s/2+0.04, (r()-0.5)*0.3); px += s+0.08; }
        else if (k < 0.72){ add(g, box(0.18,0.42,0.32), crate, px+0.1, y+0.25, 0.2); add(g, box(0.18,0.42,0.32), red, px+0.1, y+0.25, -0.2); px += 0.26; }
        else if (k < 0.86){ add(g, new THREE.CylinderGeometry(0.22,0.22,0.6,12), r()<0.5?blue:red, px+0.24, y+0.34, 0); px += 0.52; }
        else { add(g, box(0.7,0.45,0.55), dark, px+0.35, y+0.27, 0); add(g, cylX(0.12,0.12,0.8,8), metal, px+0.35, y+0.3, 0.3); px += 0.8; }
      }
    }
    mergeChildren(g);
  };
  shelf(-R+0.9, -11.5, Math.PI/2); shelf(-R+0.9, -7.2, Math.PI/2); shelf(R-0.9, 4.5, -Math.PI/2); shelf(R-0.9, 8.8, -Math.PI/2); shelf(9, -R+0.9, 0); shelf(13.4, -R+0.9, 0);
  const misc = new THREE.Group(); props.add(misc);
  // pásy opřené o stěnu
  const trkM = new THREE.MeshStandardMaterial({map:trackTexBase.clone(), roughness:0.9, metalness:0.35}); trkM.map.needsUpdate = true; trkM.map.repeat.set(1,6);
  for (let i=0;i<3;i++) add(misc, box(0.7,4.2,0.08), trkM, R-0.6, 1.9, -9+i*0.9, 0, 0, 0.22);
  // vozík s granáty
  const cx = -10.5, cz = 12;
  add(misc, box(2.4,0.1,1.3), steel, cx, 0.5, cz);
  for (const sx of [-1,1]) for (const sz of [-1,1]) add(misc, cylX(0.16,0.16,0.08,10), rubber, cx+sx*0.95, 0.04, cz+sz*0.58);
  for (const sx of [-1,1]) for (const sz of [-1,1]) add(misc, box(0.06,0.42,0.06), steel, cx+sx*0.95, 0.27, cz+sz*0.55);
  add(misc, box(0.06,0.9,0.06), steel, cx-1.2, 0.95, cz-0.5); add(misc, box(0.06,0.9,0.06), steel, cx-1.2, 0.95, cz+0.5); add(misc, cylZ(0.04,0.04,1.1,8), dark, cx-1.2, 1.38, cz);
  for (let ix=0; ix<6; ix++) for (let iz=0; iz<3; iz++){
    const x = cx-0.85+ix*0.34, z = cz-0.35+iz*0.35;
    add(misc, new THREE.CylinderGeometry(0.1,0.1,0.62,10), brass, x, 0.86, z);
    add(misc, new THREE.ConeGeometry(0.1,0.24,10), tip, x, 1.29, z);
  }
  // bedny s municí
  for (let i=0;i<5;i++) add(misc, box(1.2,0.45,0.6), crate, -14 + (i%2)*0.2, 0.11 + i*0.46, 14.5, 0, (r()-0.5)*0.2, 0);
  // sudy
  for (let i=0;i<7;i++){ const a = i*0.9, rr = i < 1 ? 0 : 1.05; add(misc, new THREE.CylinderGeometry(0.45,0.45,1.15,16), i%3===0 ? blue : red, 13.5+Math.cos(a)*rr, 0.46, 13.5+Math.sin(a)*rr); }
  // ponk s nářadím
  add(misc, box(3.2,0.12,1.1), wood, -R+1.4, 0.95, 2);
  for (const sx of [-1.4,1.4]) for (const sz of [-0.45,0.45]) add(misc, box(0.1,0.95,0.1), steel, -R+1.4+sz, 0.42, 2+sx);
  add(misc, box(0.5,0.35,0.9), red, -R+1.3, 1.2, 0.9);
  add(misc, box(0.2,0.25,0.3), steel, -R+1.4, 1.14, 3.1);
  add(misc, box(0.6,0.08,0.4), metal, -R+1.5, 1.06, 2.3);
  // náhradní hlaveň na kozách
  for (const sx of [-2.2, 2.2]){ add(misc, box(0.12,1.0,0.8), orange, sx, 0.38, -14.5); add(misc, box(0.5,0.1,0.8), orange, sx, 0.9, -14.5); }
  add(misc, cylX(0.13,0.17,6.4,14), metal, 0, 1.08, -14.5);
  add(misc, cylX(0.24,0.24,0.4,14), dark, 3.3, 1.08, -14.5);
  // motor na paletě
  add(misc, box(1.4,0.14,1.2), wood, 9.5, -0.05, -13);
  add(misc, box(1.2,0.9,0.9), dark, 9.5, 0.5, -13);
  for (let i=0;i<4;i++) add(misc, new THREE.CylinderGeometry(0.13,0.13,0.4,10), metal, 9.15+i*0.24, 1.1, -13);
  // pojezdová kola na paletě
  add(misc, box(1.4,0.14,1.4), wood, -6, -0.05, -15.5);
  for (let i=0;i<5;i++) add(misc, new THREE.CylinderGeometry(0.4,0.4,0.18,16), i%2 ? metal : rubber, -6, 0.1+i*0.19, -15.5);
  mergeChildren(misc);

  // dělníci
  const pairs = [[[-13.2,-9],[-11.8,-7.7]], [[9.6,11.6],[10.8,13]]];
  for (const pr of pairs){
    const a = makeWorker(r), b = makeWorker(r);
    a.g.position.set(pr[0][0], -0.12, pr[0][1]); b.g.position.set(pr[1][0], -0.12, pr[1][1]);
    a.g.rotation.y = Math.atan2(pr[1][0]-pr[0][0], pr[1][1]-pr[0][1]); b.g.rotation.y = a.g.rotation.y + Math.PI;
    S.add(a.g); S.add(b.g);
    FAC.pairs.push({a, b, speaker:0, t:r()*3});
  }
  const w = makeWorker(r); w.g.position.set(-R+2.4, -0.12, 2); w.g.rotation.y = -Math.PI/2; S.add(w.g); FAC.welder = w; w.welder = true;
  const helmet = add(w.head, new THREE.BoxGeometry(0.4,0.34,0.08), dark, 0, 0.02, 0.2);
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(30*3), 3));
  FAC.sparks = new THREE.Points(sg, new THREE.PointsMaterial({color:0xffd27a, size:0.07, transparent:true, opacity:0.9, blending:THREE.AdditiveBlending, depthWrite:false}));
  FAC.sparkO = new V3(-R+1.4, 1.08, 2.3); S.add(FAC.sparks);
  FAC.sparkLight = new THREE.PointLight(0x9fc4ff, 0, 6); FAC.sparkLight.position.copy(FAC.sparkO).add(new V3(0.3,0.3,0)); S.add(FAC.sparkLight);
}
function makeWorker(r){
  const overall = new THREE.MeshStandardMaterial({color:[0x2f4a73,0x3b5d3a,0x4a4f58][Math.floor(r()*3)], roughness:0.9});
  const skin = new THREE.MeshStandardMaterial({color:[0xe2b48c,0xc89068,0xf0c8a4][Math.floor(r()*3)], roughness:0.8});
  const hat = new THREE.MeshStandardMaterial({color:r()<0.6 ? 0xe0b020 : 0xe8e4d8, roughness:0.5});
  const dk = new THREE.MeshStandardMaterial({color:0x1d1c1a, roughness:0.9});
  const g = new THREE.Group();
  const limb = (w, h, d, mat) => { const geo = new THREE.BoxGeometry(w,h,d); geo.translate(0,-h/2,0); return new THREE.Mesh(geo, mat); };
  const legL = new THREE.Group(), legR = new THREE.Group();
  legL.position.set(0.13,0.92,0); legR.position.set(-0.13,0.92,0);
  legL.add(limb(0.2,0.86,0.24,overall)); legR.add(limb(0.2,0.86,0.24,overall));
  const bootL = new THREE.Mesh(new THREE.BoxGeometry(0.22,0.12,0.32), dk); bootL.position.set(0,-0.84,0.04); legL.add(bootL);
  const bootR = bootL.clone(); legR.add(bootR);
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.56,0.72,0.3), overall); torso.position.y = 1.27;
  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.58,0.08,0.32), dk); belt.position.y = 0.95;
  const armL = new THREE.Group(), armR = new THREE.Group();
  armL.position.set(0.36,1.58,0); armR.position.set(-0.36,1.58,0);
  for (const a of [armL, armR]){ a.add(limb(0.15,0.62,0.17,overall)); const hnd = new THREE.Mesh(new THREE.SphereGeometry(0.08,8,6), skin); hnd.position.y = -0.66; a.add(hnd); }
  const head = new THREE.Group(); head.position.y = 1.82;
  head.add(new THREE.Mesh(new THREE.SphereGeometry(0.17,14,10), skin));
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.19,14,8,0,Math.PI*2,0,Math.PI/2), hat); cap.position.y = 0.03; head.add(cap);
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.23,0.23,0.02,14), hat); brim.position.set(0,0.03,0.03); head.add(brim);
  for (const s of [-1,1]){ const e = new THREE.Mesh(new THREE.SphereGeometry(0.022,6,4), dk); e.position.set(s*0.06,0,0.155); head.add(e); }
  if (r() < 0.5){ const m = new THREE.Mesh(new THREE.BoxGeometry(0.14,0.03,0.03), dk); m.position.set(0,-0.06,0.16); head.add(m); }
  g.add(legL, legR, torso, belt, armL, armR, head);
  return {g, legL, legR, armL, armR, head, torso, ph:r()*10, bubble:null};
}
const PHRASES = ['Ten kanón je delší než můj byt.','Kdo zase vzal francouzák?','Pásy přijdou až v úterý.','Šéf chce růžovou kamufláž.','Dáme svačinu?','Tohle už nesvaříš.','Nabíječ si stěžuje, že je tam těsno.','Prý jede do kopce jak tramvaj.','Kolik tam je těch koleček?','Nalepíme mu tam vlajku.','Kdo ho zase pustil do lesa?','Ten raketomet mi spálil obočí.','Motor zní jak vysavač.','Zítra přijde inspekce.','Ještě jedno kolo a jdu domů.','Ten supertěžký se nevejde do vrat.'];
const bubbleCache = {};
function bubbleTex(text){
  if (bubbleCache[text]) return bubbleCache[text];
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 160; const x = cv.getContext('2d');
  x.font = '600 34px "Barlow Condensed", Arial, sans-serif';
  const words = text.split(' '), lines = []; let ln = '';
  for (const w of words){ const t = ln ? ln + ' ' + w : w; if (x.measureText(t).width > 440 && ln){ lines.push(ln); ln = w; } else ln = t; }
  lines.push(ln);
  const bw = Math.min(500, Math.max(...lines.map(l => x.measureText(l).width)) + 40), bh = lines.length*38 + 24;
  const bx = (512-bw)/2;
  x.fillStyle = 'rgba(245,241,228,.95)'; x.strokeStyle = 'rgba(40,40,30,.6)'; x.lineWidth = 3;
  x.beginPath(); x.roundRect ? x.roundRect(bx, 4, bw, bh, 18) : x.rect(bx, 4, bw, bh); x.fill(); x.stroke();
  x.beginPath(); x.moveTo(246, bh+3); x.lineTo(256, bh+26); x.lineTo(270, bh+3); x.fill();
  x.fillStyle = '#26261c'; x.textAlign = 'center'; x.textBaseline = 'middle';
  lines.forEach((l, i) => x.fillText(l, 256, 4 + 12 + 19 + i*38));
  return bubbleCache[text] = new THREE.CanvasTexture(cv);
}
function showBubble(w, text){
  if (w.bubble){ w.g.remove(w.bubble); w.bubble = null; }
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({map:bubbleTex(text), transparent:true, depthWrite:false}));
  sp.scale.set(4.2, 1.31, 1); sp.position.set(0, 2.9, 0); w.g.add(sp); w.bubble = sp; w.bubbleUntil = performance.now() + 3600;
}
function factoryTick(dt, now){
  const t = now/1000;
  for (const p of FAC.pairs){
    p.t -= dt;
    if (p.t <= 0){ p.speaker = Math.random() < 0.6 ? 1 - p.speaker : p.speaker; p.t = 4 + Math.random()*4;
      if (Math.random() < 0.85) showBubble(p.speaker ? p.b : p.a, PHRASES[Math.floor(Math.random()*PHRASES.length)]); }
    [p.a, p.b].forEach((w, i) => {
      const talk = (i === p.speaker), ph = w.ph + t;
      w.head.rotation.x = talk ? Math.sin(ph*5)*0.08 : Math.max(0, Math.sin(ph*1.3))*0.12;
      w.head.rotation.y = Math.sin(ph*0.7)*0.15;
      if (talk){ w.armR.rotation.x = -0.9 + Math.sin(ph*4)*0.35; w.armR.rotation.z = -0.2 + Math.sin(ph*2.3)*0.2; w.armL.rotation.x = -0.3 + Math.sin(ph*3.1+1)*0.25; w.armL.rotation.z = 0.15; }
      else { w.armR.rotation.x = -0.75; w.armR.rotation.z = 0.85; w.armL.rotation.x = -0.75; w.armL.rotation.z = -0.85; }
      const sh = Math.sin(ph*0.8)*0.04; w.g.children[2].rotation.z = sh; w.legL.rotation.x = 0; w.legR.rotation.x = sh*0.5;
      if (w.bubble && now > w.bubbleUntil){ w.g.remove(w.bubble); w.bubble = null; }
    });
  }
  const w = FAC.welder;
  if (w){
    w.head.rotation.x = 0.45; w.armR.rotation.x = -1.15 + Math.sin(t*3)*0.05; w.armL.rotation.x = -1.0; w.armR.rotation.z = 0.25; w.armL.rotation.z = -0.25;
    const on = Math.sin(t*0.9) > -0.3;
    const pos = FAC.sparks.geometry.attributes.position;
    for (let i=0;i<pos.count;i++){
      if (on){ const a = Math.random()*Math.PI*2, d = Math.random()*0.5; pos.setXYZ(i, FAC.sparkO.x + Math.cos(a)*d, FAC.sparkO.y + Math.random()*0.35, FAC.sparkO.z + Math.sin(a)*d); }
      else pos.setXYZ(i, 0, -50, 0);
    }
    pos.needsUpdate = true;
    FAC.sparkLight.intensity = on ? 0.8 + Math.random()*0.8 : 0;
  }
}
buildFactory();

const spriteTex = {};
function roleSprite(role){
  if (!spriteTex[role]){
    const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d');
    const RD = SLOTDEF(role);
    x.fillStyle = RD.color; x.beginPath(); if (RD.mod) x.rect(6,6,52,52); else x.arc(32,32,28,0,Math.PI*2); x.fill();
    x.lineWidth = 4; x.strokeStyle = '#f2ead0'; x.stroke();
    x.fillStyle = '#fff'; x.font = 'bold ' + (RD.short.length > 1 ? 26 : 32) + 'px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(RD.short,32,34);
    spriteTex[role] = new THREE.CanvasTexture(cv);
  }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({map:spriteTex[role], depthTest:false, transparent:true}));
  s.scale.set(0.62,0.62,1); s.renderOrder = 10; return s;
}
let gTank = null, gCrewGroup = null;
let gAngle = 0.75, gPitch = 0.24, gDrag = null, gLastDrag = -1e9, curTab = 'chassis', selRole = 'ridic';
let selSticker = 'balken', stSize = 0.6, stRot = 0, stMirror = true, selIdx = -1, stRebuild = 0;
const KEYS = () => kind === 'ship' ? {cur:'tankodilna.ship3', list:'tankodilna.ships3'} : kind === 'plane' ? {cur:'tankodilna.plane', list:'tankodilna.planes'} : {cur:'tankodilna.current', list:'tankodilna.designs'};
let tankDesign = null, shipDesign = null, planeDesign = null;
const GSM = {list:[], t:0, i:0};
function garageSmoke(dt){
  if (!GSM.list.length){ const geo = new THREE.SphereGeometry(1,7,5); for (let i=0;i<70;i++){ const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({color:0x3b3a37, transparent:true, depthWrite:false})); m.visible = false; gScene.add(m); GSM.list.push({m, life:0, max:1, vel:new V3()}); } }
  if (!gTank || !gTank.smoke) return;
  GSM.t -= dt;
  if (GSM.t <= 0){ GSM.t = 0.22; gTank.root.updateMatrixWorld(true);
    for (const sp of gTank.smoke){ const p = GSM.list[GSM.i++ % GSM.list.length]; p.m.position.copy(gTank.body.localToWorld(sp.clone())); p.life = p.max = 4.5; p.vel.set(1.2, 2.2, 0.6); p.m.visible = true; } }
  for (const p of GSM.list){
    if (p.life <= 0) continue; p.life -= dt; if (p.life <= 0){ p.m.visible = false; continue; }
    const k = 1 - p.life/p.max; p.m.scale.setScalar(0.4 + gTank.W*0.05*(1 + 4*k)); p.m.material.opacity = 0.45*(1-k); p.m.position.addScaledVector(p.vel, dt);
  }
}
function setKind(k){
  GSM.list.forEach(p => { p.life = 0; p.m.visible = false; });
  if (kind === 'tank') tankDesign = design; else if (kind === 'ship') shipDesign = design; else planeDesign = design;
  kind = k;
  if (k === 'ship'){ if (!shipDesign) shipDesign = sanitize(store.get('tankodilna.ship3', null) || defaultShip()); design = shipDesign; }
  else if (k === 'plane'){ if (!planeDesign) planeDesign = sanitizePlane(store.get('tankodilna.plane', null)); design = planeDesign; }
  else { if (!tankDesign) tankDesign = sanitize(store.get('tankodilna.current', null)); design = tankDesign; }
  const ship = k === 'ship', plane = k === 'plane';
  FAC.root.visible = !ship; HARBOR.root.visible = ship; gLamp.visible = !ship;
  gScene.background = new THREE.Color(ship ? '#a9c0cc' : '#1d1f1b');
  gScene.environment = ship ? makeEnv('#9cb8cc', '#cbd8de', '#2f5068') : makeEnv('#b8c4c8', '#d8d0bc', '#4a4636');
  gScene.fog = ship ? new THREE.Fog('#a9c0cc', 300, 2200) : new THREE.Fog('#1d1f1b', plane ? 40 : 28, plane ? 90 : 60);
  document.querySelector('.g-brand h1').textContent = ship ? 'Loděnice' : 'Tankodílna';
  document.querySelector('.g-hint').textContent = ship ? 'Táhni po lodi pro otočení' : plane ? 'Táhni po letadle pro otočení' : 'Táhni po tanku pro otočení';
  $('#toGarageBtn').textContent = ship ? 'Upravit loď' : plane ? 'Upravit letadlo' : 'Upravit tank';
  document.querySelector('#tabs [data-tab="hangar"]').textContent = ship ? 'Přístav' : 'Hangár';
  stSize = ship ? 5 : 0.6;
  const sc = ship ? 140 : plane ? 18 : 14;
  gSun.shadow.camera.left = gSun.shadow.camera.bottom = -sc; gSun.shadow.camera.right = gSun.shadow.camera.top = sc; gSun.shadow.camera.far = ship ? 600 : plane ? 80 : 60; gSun.position.set(ship ? 120 : 6, ship ? 200 : 14, ship ? 80 : 7); gSun.shadow.camera.updateProjectionMatrix();
  document.querySelector('#tabs [data-tab="chassis"]').textContent = (ship || plane) ? 'Trup' : 'Podvozek';
  document.querySelector('#tabs [data-tab="turret"]').textContent = ship ? 'Věže' : plane ? 'Křídla' : 'Věž';
  document.querySelector('#tabs [data-tab="gun"]').textContent = plane ? 'Výzbroj' : 'Kanón';
  document.querySelector('#tabs [data-tab="super"]').textContent = plane ? 'Motor' : 'Nástavba';
  document.querySelector('#tabs [data-tab="crew"]').classList.toggle('hidden', ship || plane);

  document.querySelector('#tabs [data-tab="super"]').classList.toggle('hidden', !(ship || plane));
  if (!ship && !plane && curTab === 'super') curTab = 'chassis';
  if ((ship || plane) && curTab === 'crew') curTab = 'chassis';
  document.querySelectorAll('#kindSw button').forEach(b => b.classList.toggle('on', b.dataset.kind === k));
  selIdx = -1; $('#tankName').value = design.name;
  rebuildPreview(); renderTab(); renderSpec();
}
function rebuildPreview(){
  setTimeout(() => { if (gTank) setCasters(gTank.root); }, 0);
  if (gTank){ gScene.remove(gTank.root); freeObj(gTank.root); }
  gTank = buildTank(design);
  gScene.add(gTank.root);
  gCrewGroup = new THREE.Group(); gTank.body.add(gCrewGroup);
  if (gTank.isPlane){ const rp = gTank.restPitch || 0; gTank.body.rotation.x = -rp; gTank.root.position.y = gTank.gearH*Math.cos(rp) - (gTank.gearZ || 0)*Math.sin(rp); gCrewGroup.visible = false; return; }
  const c = CHASSIS[design.chassis];
  for (const r in design.crew){ const s = design.crew[r]; if (!s) continue; const sp = roleSprite(r); sp.position.copy(slotPos(c,s[0],s[1])); gCrewGroup.add(sp); }
  if (!c.ship) for (const k in MODS){ const s = design.mods && design.mods[k]; if (!s) continue; const sp = roleSprite(k); sp.position.copy(slotPos(c,s[0],s[1])).add(new V3(0,-0.25,0)); gCrewGroup.add(sp); }
  gCrewGroup.visible = curTab === 'crew';
}
function updateGarageCam(){
  if (isPlane(design)){
    const L = FRAMES[design.frame].L, rr = 4 + L*1.35;
    gCam.position.set(Math.sin(gAngle)*Math.cos(gPitch)*rr, 0.8 + Math.sin(gPitch)*rr, Math.cos(gAngle)*Math.cos(gPitch)*rr);
    gCam.lookAt(0, gTank ? gTank.gearH*0.8 : 1.3, 0); return;
  }
  const L = CHASSIS[design.chassis].L*(CHASSIS[design.chassis].scale || 1);
  const rr = 6.5 + L*1.15;
  gCam.position.set(Math.sin(gAngle)*Math.cos(gPitch)*rr, 0.8+Math.sin(gPitch)*rr, Math.cos(gAngle)*Math.cos(gPitch)*rr);
  gCam.lookAt(0, isShip(design) ? CHASSIS[design.chassis].H*(CHASSIS[design.chassis].scale || 1) : 1.3, 0);
}
function garageTick(dt, now){
  if (!gDrag && now - gLastDrag > 2500 && curTab !== 'stickers') gAngle += dt*0.22;
  updateGarageCam();
  if (kind === 'ship'){
    garageSmoke(dt);
    HARBOR.tex.offset.x = now*0.000012; HARBOR.tex.offset.y = now*0.000008;
    if (gTank){ const t = now/1000, k = clamp(30/gTank.L, 0.3, 2); gTank.root.position.y = Math.sin(t*0.9)*0.15*k; gTank.body.rotation.set(Math.sin(t*0.7)*0.01*k, 0, Math.sin(t*0.55)*0.02*k); }
  } else factoryTick(dt, now);
}
function layoutGarageCam(){
  gCam.aspect = VW/VH;
  const pe = document.querySelector('.g-panel'), p = {width:pe.offsetWidth, height:pe.offsetHeight};
  if (VW > VH) gCam.setViewOffset(VW, VH, p.width/2, 0, VW, VH);
  else gCam.setViewOffset(VW, VH, 0, p.height/2, VW, VH);
  gCam.updateProjectionMatrix();
}

/* ---- garage UI ---- */
const tabBody = $('#tabBody');
function optRow(k, v, name, desc, meta, on, bad){
  const price = !on && !bad ? partPrice(k, v) : 0;
  if (price) meta = `<span class="lock">🔒 ${price} b.</span> ` + meta;
  return `<button class="opt${on?' on':''}${bad?' bad':''}${price?' locked':''}" data-k="${k}" data-v="${v}"${bad ? ` data-bad="${escapeHtml(bad)}"` : ''} aria-pressed="${on}"><span class="o-name">${name}</span><span class="o-meta">${meta}</span><span class="o-desc">${bad ? `<span class="why">Nekompatibilní: ${bad}</span>` : desc}</span></button>`;
}
function renderTab(){
  if (kind === 'plane' && curTab !== 'paint' && curTab !== 'hangar' && curTab !== 'stickers'){ renderPlaneTab(); return; }
  document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === curTab));
  let h = '';
  if (curTab === 'chassis'){
    h += `<div class="sec">Pancéřování</div><div class="seg">`;
    for (const k in ARMORS){ const bad = armorIssue(design.chassis, k); h += `<button data-k="armor" data-v="${k}" class="${design.armor===k?'on':''}${bad?' bad':''}"${bad ? ` data-bad="${escapeHtml(bad)}"` : ''}>${ARMORS[k].name}</button>`; }
    const shp = kind === 'ship', ck = kindKeys(CHASSIS, shp);
    h += `</div><div class="sec">${shp ? 'Trup' : 'Podvozek'} (${ck.length} druhů, seznam se posouvá)</div>`;
    let civHead = false;
    for (const k of (shp ? ck.filter(k => !CHASSIS[k].civil).concat(ck.filter(k => CHASSIS[k].civil)) : ck)){ const c = CHASSIS[k]; const s = stats(Object.assign({}, design, {chassis:k}));
      if (shp && c.civil && !civHead){ civHead = true; h += `<div class="sec">Civilní lodě</div>`; }
      h += optRow('chassis', k, c.name, (shp ? `${Math.round(c.L*(c.scale||1))} m. ` : '') + c.desc + (shp ? ` ${c.nT} ${c.nT === 1 ? 'věž' : c.nT < 5 ? 'věže' : 'věží'}, na každou zbraň do ${fmt(c.maxGun,1)} t.` : ` Unese kanón do ${fmt(c.maxGun,1)} t.`), shp ? `pás <b>${s.armorF} mm</b>, <b>${Math.round(s.kmh/1.852)} uzlů</b>` : `čelo <b>${s.armorF} mm</b>, <b>${s.kmh} km/h</b>`, design.chassis === k); }
  } else if (curTab === 'turret'){
    const tk = kindKeys(TURRETS, kind === 'ship');
    h += `<div class="sec">${tk.length} druhů věží, seznam se posouvá</div>`;
    for (const k of tk){ const t = TURRETS[k]; const s = stats(Object.assign({}, design, {turret:k}));
      h += optRow('turret', k, t.name, t.desc, `čelo <b>${s.turretF} mm</b>, <b>${Math.round(t.traverse*57.3)}°/s</b>`, design.turret === k, turretIssue(design.chassis, k)); }
  } else if (curTab === 'gun'){
    const gk = kind === 'ship' ? SHIP_GUNS : Object.keys(GUNS).filter(k => !GUNS[k].shipOnly && !GUNS[k].planeOnly);
    h += `<div class="sec">${gk.length} zbraní, seznam se posouvá</div>`;
    for (const k of gk){ const g = GUNS[k];
      const rel = g.clip ? `${fmt(g.clipReload,1)} s / ${g.clip} ran` : `${fmt(g.reload,1)} s`;
      h += optRow('gun', k, g.name, g.desc, `<b>${g.pen} mm</b>, ${rel}, ${fmt(g.mass,1)} t`, design.gun === k, gunIssue(design.chassis, design.turret, k)); }
  } else if (curTab === 'crew'){
    h += `<div class="crew-wrap"><div class="roles">`;
    for (const r in ROLES){ const R = ROLES[r];
      h += `<button class="role${selRole===r?' on':''}" data-role="${r}"><span class="dot" style="background:${R.color}">${R.short}</span>${R.name}<small>${design.crew[r]?'usazen':(R.need?'chybí':(r==='velitel' && CHASSIS[design.chassis].tiny ? 'nevejde se' : 'volitelný'))}</small></button>`; }
    h += `<div class="sec" style="margin:6px 0 2px">Vybavení korby</div>`;
    for (const k in MODS){ const R = MODS[k];
      h += `<button class="role${selRole===k?' on':''}" data-role="${k}"><span class="dot" style="background:${R.color};border-radius:4px;font-size:${R.short.length>1?11:14}px">${R.short}</span>${R.name}<small>${design.mods && design.mods[k]?'umístěn':'chybí'}</small></button>`; }
    h += `</div><div class="hullplan"><div class="front-lbl">Předek</div><div class="cgrid">`;
    for (let row=0; row<4; row++) for (let col=0; col<3; col++){
      const who = slotWho(design, col, row), WD = who && SLOTDEF(who);
      h += `<button class="cell${who?' filled':''}" data-cell="${col},${row}" style="${who?'background:'+WD.color+(WD.mod?';border-radius:2px;font-size:15px':''):''}" aria-label="Místo ${row+1}-${col+1}">${who?WD.short:''}</button>`;
    }
    h += `</div></div></div><p class="tip">Vyber člena posádky a klepni na místo v korbě. Kdo sedí vepředu, schytá zásahy do čela. Bez řidiče tank nejede, bez nabíječe se nabíjí 2,5× déle, bez střelce se věž točí ztuha.<br><b>Munice:</b> když ji průstřel zasáhne, tank často vybuchne. Dej ji dozadu nebo doprostřed, ne k čelu. <b>Motor:</b> zásah ho poškodí (pomalejší jízda), druhý zásah ho zapálí a tank zastaví. Motor vepředu ale funguje jako štít pro posádku.</p>`;
  } else if (curTab === 'paint'){
    h += `<div class="sec">Základní barva</div><div class="swatches">`;
    for (const c of COLORS) h += `<button class="sw${design.color1===c?' on':''}" data-k="color1" data-v="${c}" style="background:${c}" aria-label="Barva ${c}"></button>`;
    h += `<input type="color" class="sw-custom" data-c="color1" value="${design.color1}" aria-label="Vlastní základní barva"></div>`;
    h += `<div class="sec">Druhá barva</div><div class="swatches">`;
    for (const c of COLORS) h += `<button class="sw${design.color2===c?' on':''}" data-k="color2" data-v="${c}" style="background:${c}" aria-label="Barva ${c}"></button>`;
    h += `<input type="color" class="sw-custom" data-c="color2" value="${design.color2}" aria-label="Vlastní druhá barva"></div>`;
    h += `<div class="sec">Kamufláž</div><div class="chips">`;
    for (const k in PATTERNS) h += `<button data-k="pattern" data-v="${k}" class="chip${design.pattern===k?' on':''}">${PATTERNS[k]}</button>`;
    h += `</div>`;
  } else if (curTab === 'super'){
    h += `<div class="sec">Nástavba a můstek</div>`;
    for (const k in BRIDGES) h += optRow('bridge', k, BRIDGES[k][0], BRIDGES[k][1], '', (design.bridge || 'auto') === k, bridgeIssue(design.chassis, k));
    h += `<div class="sec">Komín</div>`;
    for (const k in FUNNELS) h += optRow('funnel', k, FUNNELS[k][0], FUNNELS[k][1], '', (design.funnel || 'auto') === k, funnelIssue(design.chassis, k));
    h += `<p class="tip">Olympic složíš z trupu zaoceánského parníku, palub zaoceánského parníku a čtyř parníkových komínů, trup obarvi na černo.</p>`;
  } else if (curTab === 'stickers'){
    const list = design.stickers, sel = selIdx >= 0 ? list[selIdx] : null;
    h += `<p class="tip" style="margin:2px 0 8px">Vyber znak a klepni na ${kind === 'ship' ? 'loď' : kind === 'plane' ? 'letadlo (trup, křídla, ocas)' : 'tank'} v náhledu, nalepí se přesně tam. Táhnutím ${kind === 'ship' ? 'loď' : kind === 'plane' ? 'letadlo' : 'tank'} otočíš.</p><div class="decals">`;
    for (const key of [...Object.keys(SYMBOLS).filter(k => k !== 'none'), ...FLAGS]){
      if (key === MICRO_FLAGS[0]) h += `</div><div class="sec">Mikrostáty a mikronárody</div><div class="decals">`;
      const nm = decalName(key), on = sel ? sel.key === key : selSticker === key;
      h += `<button class="dc${on?' on':''}" data-sk="${key}" title="${nm}" aria-label="${nm}"><img src="${decalImg(key)}" alt=""></button>`;
    }
    const size = sel ? sel.size : stSize, rot = sel ? sel.rot : stRot;
    h += `</div><div class="sec">${sel ? 'Upravuješ vybraný znak' : 'Nový znak'}</div>`;
    h += `<label class="rng"><span>Velikost</span><input type="range" min="${kind === 'ship' ? 1 : 0.2}" max="${kind === 'ship' ? 15 : kind === 'plane' ? 3 : 1.6}" step="${kind === 'ship' ? 0.25 : 0.05}" data-st="size" value="${size}"><b id="stSizeV">${fmt(size,2)} m</b></label>`;
    h += `<label class="rng"><span>Otočení</span><input type="range" min="-180" max="180" step="5" data-st="rot" value="${rot}"><b id="stRotV">${rot}°</b></label>`;
    h += `<div class="seg" style="margin-top:6px"><button data-mirror="1" class="${stMirror?'on':''}">Na oba boky</button><button data-mirror="0" class="${!stMirror?'on':''}">Jen sem</button></div>`;
    h += `<div class="sec">Nalepené znaky (${list.length}/24)</div>`;
    if (!list.length) h += `<p class="empty">Zatím žádné. Klepni na ${kind === 'plane' ? 'letadlo' : 'tank'} a nalep první.</p>`;
    const seen = new Set();
    list.forEach((st, i) => {
      if (seen.has(st.g)) return; seen.add(st.g);
      const cnt = list.filter(o => o.g === st.g).length, isSel = sel && sel.g === st.g;
      h += `<div class="saved${isSel?' sel':''}"><img class="sti" src="${decalImg(st.key)}" alt=""><div><b>${decalName(st.key)}</b><span>${st.part==='turret'?'Věž':kind === 'plane' ? 'Letadlo' : 'Korba'}${cnt>1?', oba boky':''}, ${fmt(st.size,2)} m</span></div><button class="mini" data-sel="${isSel?-1:i}">${isSel?'Hotovo':'Upravit'}</button><button class="mini warn" data-sdel="${st.g}">Smazat</button></div>`;
    });
    if (list.length) h += `<button class="mini warn" data-sclear="1" style="margin-top:6px">Smazat všechny znaky</button>`;
  } else if (curTab === 'hangar'){
    const list = store.get(KEYS().list, []);
    if (!list.length) h += `<p class="empty">${kind === 'ship' ? 'V přístavu zatím nic nekotví. Pojmenuj loď nahoře a klepni na Uložit.' : kind === 'plane' ? 'Hangár letadel je zatím prázdný. Pojmenuj letadlo nahoře a klepni na Uložit.' : 'Hangár je zatím prázdný. Pojmenuj tank nahoře a klepni na Uložit.'}</p>`;
    list.forEach((d, i) => {
      h += `<div class="saved"><div><b>${escapeHtml(d.name)}</b><span>${isPlane(d) ? (FRAMES[d.frame]?.name||'') + ', ' + (GUNS[d.arm]?.name||'') : (CHASSIS[d.chassis]?.name||'') + ', ' + (GUNS[d.gun]?.name||'')}</span></div><button class="mini" data-load="${i}">Načíst</button><button class="mini warn" data-del="${i}">Smazat</button></div>`;
    });
  }
  tabBody.innerHTML = h;
  if (gCrewGroup) gCrewGroup.visible = curTab === 'crew';
}
function escapeHtml(s){ return String(s).replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m])); }
function renderSpec(){
  if (isPlane(design)){ renderPlaneSpec(); return; }
  const s = stats(design);
  const items = [
    ['Rychlost', `${s.kmh} km/h`, s.kmh/80],
    [kind === 'ship' ? 'Pancíř' : 'Čelo', `${Math.max(s.armorF, s.turretF)} mm`, Math.max(s.armorF,s.turretF)/170],
    ['Průbojnost', `${s.pen} mm`, s.pen/220],
    ['Poškození/min', `${s.dpm}`, s.dpm/1200],
    ['Odolnost', `${s.hp}`, s.hp/210]
  ];
  $('#spec').innerHTML = items.map(i => `<div class="st"><span>${i[0]}</span><b>${i[1]}</b><i style="--p:${clamp(i[2],0.05,1).toFixed(2)}"></i></div>`).join('');
  const ok = !designIssues(design).length;
  $('#playBtn').disabled = !ok;
  if (!ok){ const di = designIssues(design); if (di.length) msg(di[0]); } else if ($('#gMsg').dataset.crew) msg('');
  $('#gMsg').dataset.crew = ok ? '' : '1';
}
let msgTimer = 0;
function msg(t, ok){ const el = $('#gMsg'); el.textContent = t; el.className = 'g-msg' + (ok?' ok':''); clearTimeout(msgTimer); if (ok) msgTimer = setTimeout(() => { el.textContent=''; renderSpec(); }, 2600); }
function designChanged(rebuild = true){
  store.set(KEYS().cur, design);
  if (rebuild) rebuildPreview();
  renderTab(); renderSpec();
}
function makeScroll(el, axis){
  el.style.touchAction = 'none';
  let st = null, moved = false, vel = 0, raf = 0;
  el.addEventListener('touchstart', e => {
    cancelAnimationFrame(raf); vel = 0;
    if (e.touches.length !== 1 || e.target.closest('input[type=range],input[type=color]')){ st = null; return; }
    const q = toStage(e.touches[0].clientX, e.touches[0].clientY);
    st = {x:q.x, y:q.y, sx:q.x, sy:q.y, t:performance.now()}; moved = false;
  }, {passive:true});
  el.addEventListener('touchmove', e => {
    if (!st) return;
    const q = toStage(e.touches[0].clientX, e.touches[0].clientY);
    if (!moved && Math.hypot(q.x-st.sx, q.y-st.sy) > 6) moved = true;
    if (moved){
      const d = axis === 'y' ? st.y - q.y : st.x - q.x;
      if (axis === 'y') el.scrollTop += d; else el.scrollLeft += d;
      const now = performance.now(); vel = d/Math.max(8, now - st.t)*16; st.t = now;
      e.preventDefault();
    }
    st.x = q.x; st.y = q.y;
  }, {passive:false});
  const end = () => {
    if (st && moved){
      el._noClick = performance.now();
      const step = () => { if (Math.abs(vel) < 0.4) return; if (axis === 'y') el.scrollTop += vel; else el.scrollLeft += vel; vel *= 0.93; raf = requestAnimationFrame(step); };
      step();
    }
    st = null;
  };
  el.addEventListener('touchend', end); el.addEventListener('touchcancel', end);
  el.addEventListener('click', e => { if (el._noClick && performance.now() - el._noClick < 400){ e.stopPropagation(); e.preventDefault(); } }, true);
}
$('#tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; curTab = b.dataset.tab; renderTab(); });
tabBody.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.sk){
    if (selIdx >= 0){ const g = design.stickers[selIdx].g; design.stickers.forEach(o => { if (o.g === g) o.key = b.dataset.sk; }); designChanged(); }
    else { selSticker = b.dataset.sk; renderTab(); }
    return;
  }
  if (b.dataset.mirror){ stMirror = b.dataset.mirror === '1'; renderTab(); return; }
  if (b.dataset.sel !== undefined){ selIdx = +b.dataset.sel; renderTab(); return; }
  if (b.dataset.sdel !== undefined){ const g = +b.dataset.sdel; design.stickers = design.stickers.filter(o => o.g !== g); selIdx = -1; designChanged(); return; }
  if (b.dataset.sclear){
    if (b.dataset.confirm !== '1'){ b.dataset.confirm = '1'; b.textContent = 'Opravdu smazat všechny?'; return; }
    design.stickers = []; selIdx = -1; designChanged(); return;
  }
  if (b.dataset.bad){ msg(b.dataset.bad); return; }
  if (b.dataset.k){
    if (!partBuy(b.dataset.k, b.dataset.v)) return;
    design[b.dataset.k] = b.dataset.v;
    const ch = autoFix(design);
    designChanged();
    if (ch.length) msg('Kvůli kompatibilitě: ' + ch.join(', ') + '.', true);
    return;
  }
  if (b.dataset.role){ selRole = b.dataset.role; renderTab(); return; }
  if (b.dataset.cell && selRole === 'velitel' && CHASSIS[design.chassis].tiny){ msg(crewIssue(design.chassis, {velitel:true})); return; }
  if (b.dataset.cell){
    const [col,row] = b.dataset.cell.split(',').map(Number);
    const prev = slotGet(design, selRole);
    const ow = slotWho(design, col, row), other = ow !== selRole ? ow : null;
    if (prev && prev[0]===col && prev[1]===row) slotSet(design, selRole, null);
    else { if (other) slotSet(design, other, prev ? [prev[0],prev[1]] : null); slotSet(design, selRole, [col,row]);
      const next = [...Object.keys(ROLES), ...Object.keys(MODS)].find(r => SLOTDEF(r).need && !slotGet(design, r)); if (next) selRole = next; }
    designChanged(); return;
  }
  if (b.dataset.load !== undefined){
    const list = store.get(KEYS().list, []); const d = list[+b.dataset.load];
    if (d){ design = sanitize(JSON.parse(JSON.stringify(d))); selIdx = -1; $('#tankName').value = design.name; designChanged(); msg(`Načteno: ${design.name}`, true); }
    return;
  }
  if (b.dataset.del !== undefined){
    if (b.dataset.confirm !== '1'){ b.dataset.confirm = '1'; b.textContent = 'Opravdu?'; return; }
    const list = store.get(KEYS().list, []); const d = list.splice(+b.dataset.del, 1)[0];
    store.set(KEYS().list, list); renderTab(); if (d) msg(`Smazáno: ${d.name}`, true);
  }
});
tabBody.addEventListener('input', e => {
  const el = e.target;
  if (el.dataset.st){
    const v = +el.value;
    if (el.dataset.st === 'size'){ $('#stSizeV').textContent = fmt(v,2)+' m'; } else { $('#stRotV').textContent = v+'°'; }
    if (selIdx >= 0){
      const g = design.stickers[selIdx].g; design.stickers.forEach(o => { if (o.g === g) o[el.dataset.st] = v; });
      if (!stRebuild) stRebuild = requestAnimationFrame(() => { stRebuild = 0; store.set(KEYS().cur, design); rebuildPreview(); });
    } else if (el.dataset.st === 'size') stSize = v; else stRot = v;
    return;
  } if (el.dataset.c){ design[el.dataset.c] = el.value; store.set(KEYS().cur, design); rebuildPreview(); }
});
tabBody.addEventListener('change', e => { if (e.target.dataset.c) renderTab(); });
$('#tankName').value = design.name;
$('#tankName').addEventListener('input', e => { design.name = e.target.value; store.set(KEYS().cur, design); });
$('#saveBtn').addEventListener('click', () => {
  const name = (design.name || '').trim();
  if (!name){ msg(kind === 'ship' ? 'Pojmenuj loď, ať ji v přístavu najdeš.' : kind === 'plane' ? 'Pojmenuj letadlo, ať ho v hangáru najdeš.' : 'Pojmenuj tank, ať ho v hangáru najdeš.'); $('#tankName').focus(); return; }
  design.name = name;
  const list = store.get(KEYS().list, []);
  const i = list.findIndex(d => d.name === name);
  const copy = JSON.parse(JSON.stringify(design));
  if (i >= 0) list[i] = copy; else list.unshift(copy);
  if (store.set(KEYS().list, list)){ msg(`Uloženo do ${kind === 'ship' ? 'přístavu' : 'hangáru'}: ${name}`, true); if (curTab==='hangar') renderTab(); }
  else msg('Uložení se nepovedlo, prohlížeč nepovolil úložiště.');
});
$('#playBtn').addEventListener('click', () => {
  if (!crewReady(design)){
    autoReady(design); designChanged();
    if (!crewReady(design)){ msg('Na kartě Posádka usaď řidiče, střelce a nabíječe a umísti munici a motor.'); return; }
    msg('Posádku, munici a motor jsem rozmístil sám. Na kartě Posádka je můžeš přesunout.', true);
  }
  matchOpen();
});

let ROT = false;
const toStage = (cx, cy) => ROT ? {x:cy, y:innerWidth - cx} : {x:cx, y:cy};
canvas.addEventListener('pointerdown', e => { if (mode !== 'garage') return; const q = toStage(e.clientX, e.clientY); gDrag = {x:q.x, y:q.y, sx:q.x, sy:q.y, id:e.pointerId}; canvas.setPointerCapture?.(e.pointerId); });
canvas.addEventListener('pointermove', e => {
  if (mode !== 'garage' || !gDrag || e.pointerId !== gDrag.id) return;
  const q = toStage(e.clientX, e.clientY);
  gAngle -= (q.x - gDrag.x)*0.01; gPitch = clamp(gPitch + (q.y - gDrag.y)*0.006, 0.06, 0.62);
  gDrag.x = q.x; gDrag.y = q.y; gLastDrag = performance.now();
});
const endDrag = e => {
  if (gDrag && e.pointerId === gDrag.id){
    const q = toStage(e.clientX, e.clientY), tap = Math.hypot(q.x-gDrag.sx, q.y-gDrag.sy) < 7;
    gDrag = null; gLastDrag = performance.now();
    if (tap && e.type === 'pointerup' && curTab === 'stickers') placeSticker(e);
  }
};
const gRay = new THREE.Raycaster();
function placeSticker(e){
  if (design.stickers.length >= 24){ msg(`Na ${kind === 'plane' ? 'letadlo' : 'tank'} se vejde nejvýš 24 znaků. Nějaký smaž.`); return; }
  const rc = canvas.getBoundingClientRect();
  const q = toStage(e.clientX, e.clientY);
  gRay.setFromCamera({x:q.x/VW*2-1, y:-(q.y/VH)*2+1}, gCam);
  const targets = [];
  if (gTank.isPlane) gTank.body.traverse(o => { if (o.isMesh && o.material.userData.stk) targets.push(o); });
  else for (const grp of [gTank.body, gTank.turret]) for (const ch of grp.children) if (ch.isMesh && ch.material.userData.tri) targets.push(ch);
  const hit = gRay.intersectObjects(targets, false)[0];
  if (!hit){ if (selIdx >= 0){ selIdx = -1; renderTab(); } return; }
  const grp = gTank.isPlane ? gTank.body : hit.object.parent, part = grp === gTank.turret ? 'turret' : 'body';
  grp.updateMatrixWorld(true);
  const lp = grp.worldToLocal(hit.point.clone());
  const nw = hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
  const ln = nw.transformDirection(new THREE.Matrix4().copy(grp.matrixWorld).invert());
  const r3 = v => Math.round(v*1000)/1000;
  const g = Math.floor(Math.random()*1e9);
  const st = {key:selSticker, part, p:[r3(lp.x),r3(lp.y),r3(lp.z)], n:[r3(ln.x),r3(ln.y),r3(ln.z)], size:stSize, rot:stRot, g, flip:false};
  if (selIdx >= 0){ const sel = design.stickers[selIdx]; st.key = sel.key; st.size = sel.size; st.rot = sel.rot; }
  design.stickers.push(st);
  if (stMirror && Math.abs(lp.x) > 0.12 && design.stickers.length < 24) design.stickers.push(Object.assign({}, st, {p:[-st.p[0],st.p[1],st.p[2]], n:[-st.n[0],st.n[1],st.n[2]], flip:true}));
  selIdx = design.stickers.indexOf(st);
  designChanged();
}
canvas.addEventListener('pointerup', endDrag); canvas.addEventListener('pointercancel', endDrag);

