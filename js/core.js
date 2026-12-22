'use strict';
const V3 = THREE.Vector3;
(function hiPoly(){
  const C = THREE.CylinderGeometry, S = THREE.SphereGeometry, T = THREE.TorusGeometry, K = THREE.ConeGeometry;
  const up = (n, min, mul, cap) => (n >= min ? Math.min(cap, Math.round(n*mul)) : n);
  THREE.CylinderGeometry = class extends C { constructor(a, b, h, rs = 8, hs = 1, o = false, ts, tl){ super(a, b, h, up(rs, 10, 2, 48), hs, o, ts, tl); } };
  THREE.ConeGeometry = class extends K { constructor(r, h, rs = 8, hs = 1, o = false, ts, tl){ super(r, h, up(rs, 7, 2, 40), hs, o, ts, tl); } };
  THREE.SphereGeometry = class extends S { constructor(r, ws = 32, hs = 16, a, b, c, d){ super(r, up(ws, 8, 2, 48), up(hs, 6, 2, 32), a, b, c, d); } };
  THREE.TorusGeometry = class extends T { constructor(r, t, rs = 8, ts = 6, arc){ super(r, t, up(rs, 6, 2, 24), up(ts, 8, 2, 48), arc); } };
})();
const G = 9.81;
const $ = s => document.querySelector(s);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const wrap = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
const fmt = (n, d = 0) => n.toFixed(d).replace('.', ',');
function seeded(s){ return function(){ s|=0; s=s+0x6D2B79F5|0; let t=Math.imul(s^s>>>15,1|s); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
function hashStr(str){ let h=2166136261; for(let i=0;i<str.length;i++){ h^=str.charCodeAt(i); h=Math.imul(h,16777619);} return h>>>0; }
const TOUCH_GUESS = (window.matchMedia && matchMedia('(pointer: coarse)').matches) || ('ontouchstart' in window && navigator.maxTouchPoints > 0);
// ovládání si hráč vybere sám (počítač / dotyk), odhad jen do první volby
let INPUT_PICK = null; try{ const v = localStorage.getItem('tankodilna.input'); if (v === 'pc' || v === 'touch') INPUT_PICK = v; }catch(e){}
let TOUCH = INPUT_PICK ? INPUT_PICK === 'touch' : (TOUCH_GUESS || /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || ''));
// telefon/tablet poznáme i v prohlížeči HTML souborů, aby se hra vždy otočila na šířku
const IS_PHONE = TOUCH_GUESS || /Android|iPhone|iPad|iPod|Mobile|Silk|Kindle|FBAN|FBAV|Instagram|Line\/|Snapchat|Telegram|WhatsApp|Discord/i.test(navigator.userAgent || '')
  || (navigator.maxTouchPoints || 0) > 0 || ('ontouchstart' in window) || Math.min(screen.width || 9999, screen.height || 9999) <= 820;
// otočení na šířku: auto (telefon), vždy, nikdy
let ROT_MODE = 'auto'; try{ const v = localStorage.getItem('tankodilna.rot'); if (v === 'on' || v === 'off') ROT_MODE = v; }catch(e){}

