'use strict';
/* ================= KVALITA GRAFIKY ================= */
// pr = nejvyšší rozlišení (násobek CSS pixelů), px = menší díly cizích vozidel (poloměr v pixelech) se nekreslí
const QUALITY = {high:{name:'vysoká', pr:1.75, shadow:true, px:1.5}, mid:{name:'střední', pr:1.25, shadow:true, px:3}, low:{name:'nízká', pr:1, shadow:false, px:5}};
const Q_ORDER = ['low', 'mid', 'high'];
const Q = {set:store.get('tankodilna.quality', 'auto'), auto:store.get('tankodilna.qauto', null), t:0, sum:0, n:0, slow:0, warm:0, good:0, wins:0, lodT:0};
if (Q.set !== 'auto' && !QUALITY[Q.set]) Q.set = 'auto';
if (!QUALITY[Q.auto]) Q.auto = TOUCH ? 'mid' : 'high';
const qLevel = () => Q.set === 'auto' ? Q.auto : Q.set;
const qNow = () => QUALITY[qLevel()];
function applyQuality(){
  const q = qNow();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, q.pr));
  gSun.castShadow = q.shadow; if (B && B.sun) B.sun.castShadow = q.shadow;
  const b = $('#qualBtn'); if (b) b.textContent = '🖥 Grafika: ' + (Q.set === 'auto' ? `auto (${q.name})` : q.name);
}
function qualityNext(){ const o = ['auto', 'high', 'mid', 'low']; Q.set = o[(o.indexOf(Q.set) + 1) % 4]; store.set('tankodilna.quality', Q.set); applyQuality(); }
// začátek bitvy: když šla minulá celá plynule, zkus o stupeň lepší grafiku
function qualityBattleStart(){
  const i = Q_ORDER.indexOf(Q.auto), up = Q_ORDER[i+1];
  if (Q.wins >= 8 && Q.good === Q.wins && up && store.get('tankodilna.qfail', '') !== up){ Q.auto = up; store.set('tankodilna.qauto', up); }
  Q.t = Q.sum = Q.n = Q.slow = Q.good = Q.wins = 0; Q.warm = 4; applyQuality();
}
// každé 3 s zkontroluje plynulost; dvakrát po sobě pod 33 snímků za sekundu = o stupeň níž
function qualityFrame(ms){
  if (ms > 250) return;   // schovaná karta nebo zaseknutí při načítání
  if (Q.warm > 0){ Q.warm -= ms/1000; return; }
  Q.t += ms; Q.sum += ms; Q.n++;
  if (Q.t < 3000) return;
  const avg = Q.sum/Q.n; Q.t = Q.sum = Q.n = 0; Q.wins++;
  if (avg < 18) Q.good++;
  Q.slow = avg > 30 ? Q.slow + 1 : 0;
  const i = Q_ORDER.indexOf(Q.auto);
  if (Q.set === 'auto' && Q.slow >= 2 && i > 0){
    store.set('tankodilna.qfail', Q.auto); Q.auto = Q_ORDER[i-1]; store.set('tankodilna.qauto', Q.auto);
    Q.slow = 0; Q.warm = 2; applyQuality();
  }
}
// drobné díly vzdálených vozidel nejsou vidět, tak se nekreslí (vypíná se přes vrstvy, viditelnost řídí hra)
function qualityDetail(dt){
  Q.lodT -= dt; if (Q.lodT > 0) return; Q.lodT = 0.2;
  const min = qNow().px, k = VH/(2*Math.tan(B.cam.fov*Math.PI/360));
  for (const T of B.tanks){
    if (T.isPlayer) continue;
    if (!T.lod){
      T.lod = [];
      T.m.root.traverse(o => {
        if (!o.isMesh || o.isInstancedMesh) return;
        if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
        T.lod.push([o, o.geometry.boundingSphere.radius*o.matrixWorld.getMaxScaleOnAxis()]);
      });
    }
    const f = k/Math.max(1, T.pos.distanceTo(B.cam.position));
    for (const [o, r] of T.lod) if (r*f < min) o.layers.disable(0); else o.layers.enable(0);
  }
}
