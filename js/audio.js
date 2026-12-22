'use strict';
/* ================= AUDIO ================= */
const SND_FILES = ['shot1', 'shot2', 'boom', 'destroy', 'engine', 'tracks', 'shot3', 'shot4', 'engine2', 'music'];
const SBUF = {};
// hlavní vypínač zvuku: ztlumí všechno (efekty, motor i hudbu)
let soundOn = store.get('tankodilna.sound', true) !== false;
function updateSoundBtns(){ document.querySelectorAll('[data-sound]').forEach(b => { b.textContent = (soundOn ? '🔊' : '🔇') + (b.dataset.sound === 'full' ? (soundOn ? ' Zvuk zapnutý' : ' Zvuk vypnutý') : ''); b.setAttribute('aria-pressed', soundOn); }); }
function toggleSound(){
  soundOn = !soundOn; store.set('tankodilna.sound', soundOn); audio();
  if (master) master.gain.setTargetAtTime(soundOn ? 0.9 : 0, AC.currentTime, 0.03);
  updateSoundBtns();
}
let AC = null, noiseBuf = null, master = null, engine = null;
function audio(){
  if (!AC){ try{
    AC = new (window.AudioContext || window.webkitAudioContext)();
    master = AC.createGain(); master.gain.value = soundOn ? 0.9 : 0; master.connect(AC.destination);
    noiseBuf = AC.createBuffer(1, AC.sampleRate*1.5, AC.sampleRate); const d = noiseBuf.getChannelData(0); for (let i=0;i<d.length;i++) d[i] = Math.random()*2-1;
    for (const k of SND_FILES) fetch(`sounds/${k}.mp3`).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
      .then(u => new Promise((res, rej) => AC.decodeAudioData(u, res, rej)))
      .then(b => { SBUF[k] = b; if (k === 'music') startMusic(); }).catch(() => {});   // bez souboru hrají syntetické zvuky
  }catch(e){ AC = null; } }
  if (AC && AC.state === 'suspended') AC.resume();
}
function playS(name, vol, rate = 1, maxDur = 0){
  if (!AC || !SBUF[name] || vol < 0.01) return false;
  const s = AC.createBufferSource(); s.buffer = SBUF[name]; s.playbackRate.value = rate;
  const g = AC.createGain(); g.gain.value = vol; s.connect(g); g.connect(master);
  const t = AC.currentTime; s.start(t);
  if (maxDur){ g.gain.setValueAtTime(vol, t+maxDur*0.6); g.gain.linearRampToValueAtTime(0.0001, t+maxDur); s.stop(t+maxDur+0.05); }
  return true;
}
function boom(vol, freq, dur){
  if (!AC || vol < 0.01) return;
  const t = AC.currentTime, s = AC.createBufferSource(); s.buffer = noiseBuf;
  const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(Math.max(40,freq*0.25), t+dur);
  const g = AC.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t+dur);
  s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t+dur+0.05);
}
function clang(vol){
  if (!AC || vol < 0.01) return;
  const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain();
  o.type = 'triangle'; o.frequency.setValueAtTime(1300, t); o.frequency.exponentialRampToValueAtTime(380, t+0.25);
  g.gain.setValueAtTime(vol*0.35, t); g.gain.exponentialRampToValueAtTime(0.001, t+0.3);
  o.connect(g); g.connect(master); o.start(t); o.stop(t+0.32);
}
function gunSound(gun, pos){
  const v = volAt(pos), j = 0.96 + Math.random()*0.08;
  if (gun.torpedo){ boom(v*0.5, 350, 1.2); return; }
  if (gun.rocket || gun.missile){ if (!playS('shot2', v*0.5, 1.6*j, 0.9)) boom(v*0.4, 1500, 0.6); boom(v*0.25, 2500, 1.2); return; }
  if (gun.auto){ if (!playS('shot1', v*(gun.cal < 30 ? 0.3 : 0.42), (gun.cal < 30 ? 2.1 : 1.7)*j, gun.cal < 30 ? 0.35 : 0.55)) boom(v*0.35, 1800, 0.25); return; }
  if (gun.cal >= 120){ if (!playS('shot4', v, clamp(1.1-(gun.cal-120)/200, 0.8, 1.1)*j)) boom(v*0.9, 800, 1.6); return; }
  if (gun.cal >= 85){ if (!playS(Math.random() < 0.5 ? 'shot3' : 'shot2', v, clamp(1.1-(gun.cal-85)/150, 0.85, 1.1)*j)) boom(v*0.9, 900, 1.4); return; }
  if (!playS(gun.cal < 50 ? 'shot1' : (Math.random() < 0.5 ? 'shot1' : 'shot3'), v, (gun.cal < 50 ? 1.3 : gun.cal < 70 ? 1.15 : 1.05)*j)) boom(v*0.9, 1100, 1.0);
}
function impactSound(gun, pos, onTank){
  const v = volAt(pos);
  if (onTank) clang(v);
  if (!playS('boom', v*clamp(0.25+gun.cal/220, 0.3, 1)*(onTank?0.7:1), clamp(1.25-gun.cal/350, 0.75, 1.2)*(0.95+Math.random()*0.1))) boom(v*0.5, gun.he?700:1100, gun.he?1.2:0.5);
}
function destroySound(pos, ammo){
  const v = volAt(pos);
  if (!playS('destroy', v, ammo ? 0.85 : 1)) boom(v, 500, 2.2);
  if (ammo) playS('boom', v*0.8, 0.7);
}
let music = null, musicOn = store.get('tankodilna.music', true);
function startMusic(){
  if (!AC || !SBUF.music || music || !musicOn || (mode === 'battle' && !(B && B.over && B.endT < 0))) return;
  const s2 = AC.createBufferSource(); s2.buffer = SBUF.music; s2.loop = true;
  const g = AC.createGain(); g.gain.value = 0; s2.connect(g); g.connect(master); s2.start();
  g.gain.setValueAtTime(0, AC.currentTime); g.gain.linearRampToValueAtTime(0.5, AC.currentTime + 1.5);
  music = {s:s2, g};
}
function stopMusic(){
  if (!music || !AC) return;
  const m = music, t = AC.currentTime; music = null;
  m.g.gain.cancelScheduledValues(t); m.g.gain.setValueAtTime(m.g.gain.value, t); m.g.gain.linearRampToValueAtTime(0, t+0.8);
  try{ m.s.stop(t+0.85); }catch(e){}
}
function updateMusicBtn(){ const b = $('#musicBtn'); if (b){ b.textContent = musicOn ? '♪ Hudba zapnutá' : '♪ Hudba vypnutá'; b.setAttribute('aria-pressed', musicOn); } }
function startEngine(){
  if (!AC || engine || !SBUF.engine) return;
  const mk = (buf) => { const s = AC.createBufferSource(); s.buffer = buf; s.loop = true; const g = AC.createGain(); g.gain.value = 0; s.connect(g); g.connect(master); s.start(); return {s, g}; };
  engine = {eng: mk(SBUF.engine), trk: SBUF.tracks ? mk(SBUF.tracks) : null, rev: SBUF.engine2 ? mk(SBUF.engine2) : null};
}
function stopEngine(){
  if (engine){ try{ engine.eng.s.stop(); if (engine.trk) engine.trk.s.stop(); if (engine.rev) engine.rev.s.stop(); }catch(e){} engine = null; }
}
function updateEngine(P){
  if (!engine){ if (mode === 'battle' && !paused && !(B && B.over && B.endT < 0)) startEngine(); return; }
  const sp = Math.abs(P.speed)/Math.max(P.st.speed, 1);
  const on = P.alive ? 1 : 0;
  engine.eng.s.playbackRate.value = 0.75 + sp*0.55 + Math.abs(P.throttle)*0.12;
  engine.eng.g.gain.value = on*(0.22 + Math.abs(P.throttle)*0.18);
  if (engine.rev){ engine.rev.s.playbackRate.value = 0.8 + sp*0.45; engine.rev.g.gain.value = on*Math.abs(P.throttle)*0.32; }
  if (engine.trk){ engine.trk.s.playbackRate.value = 0.8 + sp*0.5; engine.trk.g.gain.value = on*clamp(sp*1.4, 0, 1)*(P.plane ? 0 : P.c.wheels ? 0.12 : 0.35); }
}

