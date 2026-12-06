// ===== GAME v3 =====
(function () {
'use strict';
var $ = function (id) { return document.getElementById(id); };
var NA = (typeof window.Android !== 'undefined' && window.Android) ? window.Android : null;
function nat(fn) { try { if (NA && typeof NA[fn] === 'function') return NA[fn].apply(NA, Array.prototype.slice.call(arguments, 1)); } catch (e) {} return null; }
if (NA) {
  try {
    document.documentElement.style.setProperty('--safe-t', (+nat('safeTop') || 0) + 'px');
    document.documentElement.style.setProperty('--safe-b', (+nat('safeBottom') || 0) + 'px');
  } catch (e) {}
}
var BATT = null;
try { if (!NA && navigator.getBattery) navigator.getBattery().then(function (b) { BATT = Math.round(b.level * 100); }); } catch (e) {}
function battery() { if (NA) { var v = +nat('battery'); return v > 0 ? v : null; } return BATT; }
function deviceName() { return NA ? (nat('deviceName') || '') : ''; }
function hhmm() { var d = new Date(); return d.getHours() + ':' + ('0' + d.getMinutes()).slice(-2); }
var CELL = 4, LW = GW * CELL, LH = GH * CELL;

// ---------- save ----------
var SKEY = 'unopercento_v3';
function freshSave(keep) {
  return { level: 1, dead: [], coins: 0, l1time: 0, attempts: {}, sound: keep ? keep.sound : true, player: keep ? keep.player : '', seen: {}, daily: keep ? keep.daily : {}, clues: [], ending: '' };
}
var save = freshSave();
try { var raw = localStorage.getItem(SKEY); if (raw) { var o = JSON.parse(raw); for (var k in o) save[k] = o[k]; } } catch (e) {}
function persist() { try { localStorage.setItem(SKEY, JSON.stringify(save)); } catch (e) {} }
function P() { return save.player || 'TU'; }
function fillP(t) { return t.replace(/\{P\}/g, P()); }

// ---------- story ----------
var STORY = [
  { t: 'scelta', seed: 11, m: false, rot: 0, banner: 'IL 99% FALLISCE!', hint: true, skip: true },
  { t: 'strati', seed: 12, m: false, rot: 0, banner: 'QUALE SCEGLI?', clue: 'E', after: ['offer'] },
  { t: 'pila', seed: 13, m: false, rot: 0, banner: 'SOLO I GENI CI RIESCONO!', clue: 'SRL', after: ['lb'] },
  { t: 'mostro', seed: 14, m: false, rot: 1, banner: 'SALVALO DAL MOSTRO!', clue: 'COLLARE', after: ['rate', 'notif'], age: true },
  { t: 'frana', seed: 15, m: false, rot: 1, banner: 'SCHIACCIALO!', clue: 'FOTO', jumpWin: true, age: true },
  { t: 'diga', seed: 16, m: false, rot: 1, banner: 'IL 99% FALLISCE!', clue: 'BIGLIETTO', after: ['upd'], age: true, say: [[5, 'dove sono?']] },
  { t: 'cascata', seed: 18, m: false, rot: 2, banner: 'IL 99% FALLISCE', clue: 'PLASTICA', forceTommaso: true, teeth: true, after: ['recruit'], age: true, say: [[4, 'quelle ossa non sono vere']] },
  { t: 'gemelli', seed: 17, m: false, rot: 2, banner: 'IL 99% MUORE', clue: 'COSTUME', crash: true, teeth: true, age: true, after: ['lb2'], say: [[6, 'aiutami']] },
  { t: 'camino', seed: 19, m: false, rot: 2, banner: 'NON RESPIRARE', clue: 'DIARIO', teeth: true, age: true, heart: true, say: [[4, 'tu puoi uscire.'], [7, 'noi no.']], after: ['voice'] },
  { t: 'veleno', seed: 20, m: true, rot: 3, banner: 'NON GUARDARE', clue: 'PROGETTO', teeth: true, flashlight: true, age: true, heart: true, say: [[6, 'è dietro di te']] },
  { t: 'tre', seed: 25, m: false, rot: 3, banner: 'SBRIGATI', teeth: true, age: true, builder: true, timer: 8, heart: true, noskip: true, after: ['accuse'] }
];
var FINAL = { t: 'scelta', seed: 31, m: false, rot: 3, banner: 'DECIDI TU', heroOverride: 'Tommaso', tagline: 'IL COSTRUTTORE', final: true, heart: true, say: [[3, 'fallo. ti prego.'], [8, 'qualcuno deve restare']] };

var CLUES = {
  E: { t: 'Scritta sul muro', x: 'Graffiata sotto la vernice:\n«NON SEI IL PRIMO. -E.»' },
  SRL: { t: 'Mattone timbrato', x: '«COSTRUZIONI T. — dal 2016»' },
  LB: { t: 'Classifica mondiale', x: 'Primo posto fisso: Tommaso.\n«Record imbattuto dal 2016.»' },
  COLLARE: { t: 'Collare del mostro', x: 'Sulla targhetta:\n«Se mi trovi, riportami a T.»' },
  FOTO: { t: 'Foto strappata', x: '«Test 2016 — vincitori».\nUna ragazza: ELENA.\nUn ragazzo col volto grattato via. Sotto, a penna: T.' },
  BIGLIETTO: { t: 'Biglietto', x: '«Il 99% fallisce. Io no.»\nFirmato con una sola lettera: T.' },
  PLASTICA: { t: 'Le ossa di Tommaso', x: 'Hanno un\'etichetta:\n«Scheletro in plastica — €19,90».\nTommaso non è mai morto.' },
  COSTUME: { t: 'Costume da mascotte', x: '«Spillo — animatore». Taglia L.\nPolvere ovunque: nessuno lo indossa da anni.' },
  DIARIO: { t: 'Pagina di diario (Elena)', x: '«Lui si mette sempre nel primo livello. Fa la vittima, così nessuno sospetta.\nCerca qualcuno che prenda il suo posto. Solo così potrà uscire.»' },
  PROGETTO: { t: 'Progetto a matita', x: '«Stanza 1 — posizione sicura per me: sotto le monete. Mai sotto la lava.»' },
  ANNUNCIO: { t: 'Pubblicità', x: '«Hai risolto il livello 1 in pochi secondi. Ci servi.»\nQualcuno sta cercando un sostituto.' }
};
var CLUE_ORDER = ['E', 'SRL', 'LB', 'COLLARE', 'FOTO', 'BIGLIETTO', 'PLASTICA', 'ANNUNCIO', 'COSTUME', 'DIARIO', 'PROGETTO'];
var NAMES = ['Giulia', 'Marco', 'Sara', 'Luca', 'Chiara', 'Davide', 'Paolo', 'Marta', 'Andrea', 'Sofia', 'Nicola', 'Irene', 'Matteo', 'Anna', 'Pietro', 'Alice', 'Gabriele', 'Noemi', 'Fabio', 'Rita', 'Simone', 'Ilaria', 'Enzo', 'Bianca'];
var DEATH_LINES = ['{n} non tornerà a casa.', 'Qualcuno aspettava {n} per cena.', '{n} aveva paura del buio.', 'Il telefono di {n} squilla ancora.'];

function levelInfo(n) {
  if (G.special === 'daily') {
    var d = new Date(), key = d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
    var rd = makeRng(key * 2246822519);
    return { t: TEMPLATE_NAMES[Math.floor(rd() * TEMPLATE_NAMES.length)], seed: Math.floor(rd() * 1e9), m: rd() < 0.5, rot: 0, banner: 'STANZA DEL GIORNO', noskip: true, daily: key };
  }
  if (G.special === 'final') return FINAL;
  if (G.special === 'intro') return { t: 'scelta', seed: 11, m: false, rot: 0, banner: 'IL 99% FALLISCE!', intro: true, heroOverride: 'Tommaso', noskip: true };
  return STORY[Math.min(n, STORY.length) - 1];
}
function heroName(n, attempt) {
  if (G.info.heroOverride) return G.info.heroOverride;
  if (n === 1 && attempt === 1 && !G.special) return 'Tommaso';
  return NAMES[(n * 7 + attempt * 3 + save.dead.length) % NAMES.length];
}
function heroAge(n, attempt) { return 18 + ((n * 13 + attempt * 29) % 47); }

// ---------- audio ----------
var AC = null, master = null, musicOn = false, musicTimer = null, musicMood = 0, drone = null;
function audioInit() {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
  try { AC = new (window.AudioContext || window.webkitAudioContext)(); master = AC.createGain(); master.gain.value = save.sound ? 0.5 : 0; master.connect(AC.destination); } catch (e) { AC = null; }
}
function tone(f, d, type, vol, slide, when) {
  if (!AC) return;
  var t = AC.currentTime + (when || 0), o = AC.createOscillator(), g = AC.createGain();
  o.type = type || 'square'; o.frequency.setValueAtTime(f, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, slide), t + d);
  g.gain.setValueAtTime(vol || 0.15, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + d + 0.02);
}
function noise(d, vol, hp, lp) {
  if (!AC) return;
  var n = Math.floor(AC.sampleRate * d), buf = AC.createBuffer(1, n, AC.sampleRate), ch = buf.getChannelData(0);
  for (var i = 0; i < n; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / n);
  var s = AC.createBufferSource(), g = AC.createGain(), f = AC.createBiquadFilter();
  f.type = lp ? 'lowpass' : 'highpass'; f.frequency.value = lp || hp || 800;
  s.buffer = buf; g.gain.value = vol || 0.2; s.connect(f); f.connect(g); g.connect(master); s.start();
}
var lastDing = 0;
var SFX = {
  pull: function () { tone(300, 0.12, 'square', 0.18, 900); noise(0.05, 0.1, 2000); },
  coin: function () { var n = performance.now(); if (n - lastDing < 70) return; lastDing = n; if (G.info && G.info.teeth) tone(2400 + Math.random() * 600, 0.03, 'square', 0.05); else tone(1320 + Math.random() * 300, 0.09, 'sine', 0.12); },
  sizzle: function () { noise(0.25, 0.08, 3000); },
  win: function () { var r = G.info ? G.info.rot : 0; var det = r >= 2 ? 0.94 : 1; [523, 659, 784, 1046].forEach(function (f, i) { tone(f * det, 0.18, 'square', 0.12, 0, i * 0.1); }); },
  dead: function () { tone(400, 0.6, 'sawtooth', 0.18, 60); noise(0.4, 0.15, 400); },
  splat: function () { noise(0.3, 0.35, 0, 600); tone(90, 0.25, 'sine', 0.3, 40); },
  scream: function () { noise(1.2, 0.6, 900); tone(880, 0.9, 'sawtooth', 0.3, 1400); tone(660, 0.9, 'sawtooth', 0.25, 300); },
  enemy: function () { tone(110, 0.4, 'sawtooth', 0.2, 70); },
  burn: function () { noise(0.5, 0.15, 600); tone(200, 0.3, 'square', 0.08, 80); },
  click: function () { tone(700, 0.05, 'square', 0.08); },
  paper: function () { noise(0.12, 0.12, 2500); tone(500, 0.05, 'triangle', 0.05); },
  glitch: function () { noise(0.15, 0.2, 200); tone(60, 0.2, 'sawtooth', 0.15, 40); }
};
var MEL = [523, 659, 784, 659, 587, 698, 880, 698, 523, 659, 784, 1046, 988, 784, 659, 587];
var BASS = [131, 131, 175, 175, 147, 147, 196, 196];
function musicStart(mood) {
  musicMood = mood || 0;
  if (!AC || musicOn) return;
  musicOn = true;
  var step = 0;
  musicTimer = setInterval(function () {
    if (!AC || document.hidden || G.mode === 'paused') return;
    var det = musicMood === 2 ? 0.93 + Math.random() * 0.04 : musicMood === 1 ? 0.975 : 1;
    if (musicMood === 2 && step % 4 === 3 && Math.random() < 0.5) { step++; return; }
    tone(MEL[step % 16] * det, 0.13, 'square', musicMood === 2 ? 0.025 : 0.035);
    if (step % 2 === 0) tone(BASS[(step >> 1) % 8] * det, 0.22, 'triangle', 0.06);
    step++;
  }, musicMood === 2 ? 230 : musicMood === 1 ? 185 : 170);
}
function musicStop() { musicOn = false; if (musicTimer) clearInterval(musicTimer); musicTimer = null; }
function droneStart() {
  if (!AC || drone) return;
  var o = AC.createOscillator(), o2 = AC.createOscillator(), g = AC.createGain();
  o.type = 'sawtooth'; o.frequency.value = 55; o2.type = 'sine'; o2.frequency.value = 58;
  g.gain.value = 0.05; o.connect(g); o2.connect(g); g.connect(master); o.start(); o2.start();
  drone = { o: o, o2: o2, g: g };
}
function droneStop() { if (drone) { try { drone.o.stop(); drone.o2.stop(); } catch (e) {} drone = null; } }
function vib(ms) { try { if (NA) { nat('vibrate', String([].concat(ms).length === 1 ? '0,' + ms : [].concat(ms).join(','))); return; } if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {} }

// ---------- fullscreen ----------
function goFS() {
  if (NA) return;
  var d = document.documentElement;
  try {
    if (!document.fullscreenElement && d.requestFullscreen) {
      var p = d.requestFullscreen({ navigationUI: 'hide' });
      if (p && p.then) p.then(lockO, function () {});
    } else if (d.webkitRequestFullscreen && !document.webkitFullscreenElement) d.webkitRequestFullscreen();
  } catch (e) {}
}
function lockO() { try { if (screen.orientation && screen.orientation.lock) screen.orientation.lock('portrait').catch(function () {}); } catch (e) {} }

// ---------- canvas ----------
var cv = $('cv'), ctx = cv.getContext('2d');
var scale = 1, dpr = 1;
var liq = document.createElement('canvas'); liq.width = GW; liq.height = GH;
var lctx = liq.getContext('2d'), limg = lctx.createImageData(GW, GH);
var bg = document.createElement('canvas'), bctx = bg.getContext('2d');
var glowC = document.createElement('canvas'); glowC.width = 30; glowC.height = 50;
var gctx = glowC.getContext('2d'), gimg = gctx.createImageData(30, 50);

function resize() {
  var st = $('stage').getBoundingClientRect();
  scale = Math.min(st.width / LW, st.height / LH);
  if (!isFinite(scale) || scale <= 0) scale = 0.5;
  dpr = Math.min(window.devicePixelRatio || 1, 2.5);
  cv.style.width = Math.floor(LW * scale) + 'px';
  cv.style.height = Math.floor(LH * scale) + 'px';
  cv.width = Math.floor(LW * scale * dpr); cv.height = Math.floor(LH * scale * dpr);
  bg.width = cv.width; bg.height = cv.height;
  if (G.sim) renderBg();
}
function rr(c, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}

// ---------- state ----------
var G = { n: 1, sim: null, info: null, attempt: 1, name: '', age: 0, mode: 'title', acc: 0, last: 0, t: 0, fx: [], startTime: 0, heroMood: 'scared', enemyX: 0, endT: 0, bones: [], deadShown: false, glitchT: 0, special: '', shake: 0, flash: 0, flashColor: '255,0,0', slow: 0, say: null, sayQ: [], playT: 0, heartT: 0, clue: null, light: { x: LW / 2, y: LH * 0.6 }, decals: [], head: null, builder: 0, flick: 0 };
var ROT_BOX = ['#f6e7c8', '#e3d2b0', '#b5a383', '#5e5444'];

function attemptKey(n) { return G.special ? G.special + (G.info && G.info.daily ? G.info.daily : '') : String(n); }

function startLevel(n, keep) {
  closeRes();
  G.n = n;
  G.info = levelInfo(n);
  var key = attemptKey(n);
  G.attempt = keep ? (save.attempts[key] || 1) : (save.attempts[key] || 0) + 1;
  save.attempts[key] = G.attempt;
  if (!G.special) save.level = n;
  persist();
  G.name = heroName(n, G.attempt);
  G.age = heroAge(n, G.attempt);
  var L = buildLevel(G.info.t, G.info.seed, G.info.m);
  G.sim = new Sim(L.def, (Date.now() & 0xffff) + 1);
  G.sol = L.sol;
  G.fx = []; G.acc = 0; G.heroMood = G.info.rot >= 2 ? 'stare' : 'scared';
  G.mode = 'play'; G.endT = 0; G.startTime = performance.now(); G.playT = 0;
  G.shake = 0; G.flash = 0; G.slow = 0; G.say = null; G.head = null; G.headless = false; G.builder = 0; G.decals = []; G.flick = 0;
  G.sayQ = (G.info.say || []).map(function (x) { return { t: x[0], text: fillP(x[1]) }; });
  G.atkX = 0;
  G.light = { x: (G.sim.hero.x + 5) * CELL, y: (G.sim.hero.y) * CELL };
  // bones
  G.bones = [];
  if (G.info.rot >= 1 || G.info.forceTommaso) {
    var cands = [3, 76, 22, 58], used = 0;
    var dl = save.dead.slice(-3).reverse();
    if (G.info.forceTommaso) dl = [{ name: 'Tommaso', lvl: 1, plastic: true }].concat(dl.filter(function (d) { return d.name !== 'Tommaso'; })).slice(0, 3);
    for (var i = 0; i < cands.length && used < dl.length; i++) {
      var bx = cands[i], ok = true, h = G.sim.hero;
      if (bx + 14 > h.x - 2 && bx < h.x + h.w + 2) ok = false;
      G.sim.enemies.forEach(function (e) { if (e.y > 120 && bx + 14 > e.x - 2 && bx < e.x + e.w + 2) ok = false; });
      if (ok) { G.bones.push({ x: bx, name: dl[used].name, lvl: dl[used].lvl, plastic: dl[used].plastic }); used++; }
    }
  }
  // clue placement
  G.clue = null;
  if (G.info.clue && save.clues.indexOf(G.info.clue) < 0) placeClue(G.info.clue);
  var label = G.special === 'daily' ? 'OGGI' : G.special === 'final' ? '???' : 'LIVELLO ' + n;
  $('lvl').textContent = label;
  $('banner').textContent = G.info.banner;
  $('whisper').textContent = G.info.whisper || '';
  var body = document.body;
  body.classList.remove('rot1', 'rot2', 'rot3', 'dark');
  if (G.info.rot) body.classList.add('rot' + G.info.rot);
  $('coinN').textContent = save.coins;
  $('coins').querySelector('.coin').style.cssText = G.info.teeth ? 'background:#f4efe0;border-color:#9a8f78;border-radius:40% 40% 50% 50%' : '';
  updateBottom();
  musicStop(); droneStop();
  if (G.info.rot >= 3) droneStart(); else musicStart(G.info.rot >= 2 ? 2 : G.info.rot);
  nat('torch', !!G.info.flashlight);
  nat('brightness', G.info.rot >= 3 ? 0.22 : G.info.rot >= 2 ? 0.5 : -1);
  G.handT = 0;
  resize();
  updateHint();
}

function placeClue(id) {
  var g = G.sim.g, cands = [];
  for (var y = 84; y <= 118; y += 6) for (var x = 6; x <= 76; x += 5) cands.push([x, y]);
  var r = makeRng(G.n * 99 + 7);
  for (var k = cands.length - 1; k > 0; k--) { var j = Math.floor(r() * (k + 1)); var t = cands[k]; cands[k] = cands[j]; cands[j] = t; }
  for (k = 0; k < cands.length; k++) {
    var cx = cands[k][0], cy = cands[k][1], ok = true;
    for (var yy = cy - 3; yy < cy + 9 && ok; yy++) for (var xx = cx - 3; xx < cx + 11; xx++) if (g[yy * GW + xx] !== T_E) { ok = false; break; }
    var h = G.sim.hero;
    if (ok && Math.abs(cx + 4 - (h.x + 5)) < 14) ok = false;
    if (ok) { G.clue = { id: id, x: cx, y: cy, taken: false }; return; }
  }
}

function updateBottom() {
  var b = $('skip');
  if (G.info && G.info.intro) { b.innerHTML = 'GIOCA ORA'; b.className = 'btn green disp'; b.style.color = '#fff'; }
  else if (G.info && G.info.skip) { b.innerHTML = 'SALTA LIVELLO <span class="adtag">AD</span>'; b.className = 'btn green disp'; b.style.color = ''; }
  else if (G.special !== 'daily') { b.innerHTML = 'TACCUINO <span class="adtag">' + save.clues.length + '</span>'; b.className = 'btn yellow disp'; b.style.color = '#2b145c'; }
  else { b.innerHTML = 'SALTA LIVELLO <span class="adtag">AD</span>'; b.className = 'btn green disp'; b.style.color = ''; }
}

function updateHint() {
  var h = $('hint'), ht = $('hintTxt');
  if (G.info && G.info.hint && G.mode === 'play' && G.attempt <= 2) {
    var p = null;
    for (var i = 0; i < G.sim.pins.length; i++) if (G.sim.pins[i].id === G.sol[0] && !G.sim.pins[i].pulled) p = G.sim.pins[i];
    if (p) {
      var r = cv.getBoundingClientRect(), sr = $('stage').getBoundingClientRect();
      var px = (p.x + p.w * 0.7) * CELL * scale + r.left - sr.left, py = (p.y + p.h / 2) * CELL * scale + r.top - sr.top;
      h.style.left = px + 'px'; h.style.top = py + 'px'; h.style.display = 'block';
      ht.style.left = px + 'px'; ht.style.top = (py + 34) + 'px'; ht.style.display = 'block';
      return;
    }
  }
  h.style.display = 'none'; ht.style.display = 'none';
}

// ---------- background layer (with rot) ----------
function renderBg() {
  var c = bctx, s = scale * dpr, sim = G.sim, rot = G.info.rot || 0;
  var r = makeRng(G.n * 7919 + 13);
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, bg.width, bg.height);
  c.setTransform(s, 0, 0, s, 0, 0);
  rr(c, 0, 0, LW, LH, 26); c.fillStyle = ROT_BOX[rot]; c.fill();
  c.save(); rr(c, 0, 0, LW, LH, 26); c.clip();
  c.strokeStyle = 'rgba(80,40,15,' + (0.09 + rot * 0.05) + ')'; c.lineWidth = 2;
  for (var y = 0; y < LH; y += 28) {
    c.beginPath(); c.moveTo(0, y); c.lineTo(LW, y); c.stroke();
    for (var x = ((y / 28) & 1) ? 0 : 28; x < LW; x += 56) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 28); c.stroke(); }
  }
  var i;
  if (rot >= 1) { // grime
    for (i = 0; i < 6 + rot * 5; i++) {
      var gx = r() * LW, gy = r() * LH, gr = 20 + r() * 50;
      var grd = c.createRadialGradient(gx, gy, 2, gx, gy, gr);
      grd.addColorStop(0, 'rgba(50,35,15,' + (0.12 + rot * 0.06) + ')'); grd.addColorStop(1, 'rgba(50,35,15,0)');
      c.fillStyle = grd; c.fillRect(gx - gr, gy - gr, gr * 2, gr * 2);
    }
    c.strokeStyle = 'rgba(40,25,10,0.45)'; c.lineWidth = 1.5;
    for (i = 0; i < rot * 3; i++) { // cracks
      var cx = r() * LW, cy = r() * LH * 0.8; c.beginPath(); c.moveTo(cx, cy);
      for (var k = 0; k < 6; k++) { cx += (r() - 0.5) * 30; cy += 8 + r() * 14; c.lineTo(cx, cy); }
      c.stroke();
    }
  }
  if (rot >= 2) { // blood drips & handprints
    for (i = 0; i < 2 + rot * 2; i++) {
      var dx = 20 + r() * (LW - 40), dy = 16 + r() * 200, dl = 30 + r() * 120;
      c.fillStyle = 'rgba(120,10,10,' + (0.45 + r() * 0.3) + ')';
      c.fillRect(dx, dy, 4 + r() * 3, dl); c.beginPath(); c.arc(dx + 3, dy + dl, 4, 0, 7); c.fill();
      c.beginPath(); c.ellipse(dx + 3, dy, 12 + r() * 10, 6, 0, 0, 7); c.fill();
    }
    for (i = 0; i < rot - 1; i++) drawHand(c, 40 + r() * (LW - 80), 140 + r() * 260, r() * 0.8 - 0.4);
  }
  // scratch on wall for clue E or rot3 messages
  var scr = G.info.scratch || (rot >= 3 ? 'ESCI' : '');
  if (scr) {
    c.save(); c.translate(LW / 2, 106 * CELL); c.rotate(-0.08);
    c.font = '700 30px Caveat, "Comic Sans MS", cursive'; c.textAlign = 'center';
    c.fillStyle = rot >= 2 ? 'rgba(130,10,10,0.7)' : 'rgba(70,30,10,0.55)'; c.fillText(scr, 0, 0);
    c.restore();
  }
  for (var b = 0; b < G.bones.length; b++) drawBones(c, G.bones[b]);
  for (i = 0; i < G.decals.length; i++) drawDecal(c, G.decals[i]);
  c.restore();
  // walls
  var d = sim.def, wallC = rot >= 3 ? '#3a2614' : '#6b3f1d', wallD = rot >= 3 ? '#1a0e05' : '#3d220c';
  for (var w = 0; w < d.walls.length; w++) {
    var wl = d.walls[w];
    var wx = wl[0] * CELL, wy = wl[1] * CELL, ww = wl[2] * CELL, wh = wl[3] * CELL;
    rr(c, wx - 1, wy - 1, ww + 2, wh + 2, 5); c.fillStyle = wallC; c.fill();
    c.fillStyle = 'rgba(255,255,255,0.12)'; c.fillRect(wx + 1, wy + 1, Math.max(2, ww - 2), 3);
    c.strokeStyle = wallD; c.lineWidth = 2; rr(c, wx - 1, wy - 1, ww + 2, wh + 2, 5); c.stroke();
  }
  c.lineWidth = 14; c.strokeStyle = wallC; rr(c, 4, 4, LW - 8, LH - 8, 24); c.stroke();
  c.lineWidth = 3; c.strokeStyle = wallD; rr(c, 1.5, 1.5, LW - 3, LH - 3, 26); c.stroke();
  rr(c, 11, 11, LW - 22, LH - 22, 18); c.stroke();
}
function drawHand(c, x, y, a) {
  c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = 'rgba(110,8,8,0.55)';
  c.beginPath(); c.ellipse(0, 0, 13, 15, 0, 0, 7); c.fill();
  var f = [[-12, -14, -0.4], [-5, -22, -0.1], [3, -23, 0.05], [10, -19, 0.25], [16, -2, 0.9]];
  for (var i = 0; i < 5; i++) { c.save(); c.translate(f[i][0], f[i][1]); c.rotate(f[i][2]); c.beginPath(); c.ellipse(0, 0, 3.5, 9, 0, 0, 7); c.fill(); c.restore(); }
  c.restore();
}
function drawDecal(c, d) {
  c.fillStyle = 'rgba(130,0,0,0.75)';
  c.beginPath(); c.ellipse(d.x, d.y, d.r, d.r * 0.35, 0, 0, 7); c.fill();
  for (var i = 0; i < 7; i++) { var a = i * 0.9 + d.r; c.beginPath(); c.arc(d.x + Math.cos(a) * d.r * 1.3, d.y - Math.abs(Math.sin(a)) * d.r * 0.9, 2 + (i % 3), 0, 7); c.fill(); }
}
function drawBones(c, b) {
  var x = b.x * CELL, y = 147 * CELL - 4;
  c.save(); c.globalAlpha = 0.9;
  c.fillStyle = '#f4f1ea'; c.strokeStyle = '#555'; c.lineWidth = 2.5;
  c.beginPath(); c.arc(x + 12, y - 12, 10, 0, 7); c.fill(); c.stroke();
  c.fillStyle = '#333'; c.beginPath(); c.arc(x + 8, y - 13, 2.6, 0, 7); c.arc(x + 16, y - 13, 2.6, 0, 7); c.fill();
  c.strokeStyle = '#f4f1ea'; c.lineWidth = 4; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x + 24, y - 4); c.lineTo(x + 50, y - 9); c.moveTo(x + 26, y - 2); c.lineTo(x + 48, y - 2); c.stroke();
  if (b.plastic) { c.fillStyle = '#fff'; c.strokeStyle = '#c00'; c.lineWidth = 1.5; rr(c, x + 34, y - 26, 26, 12, 3); c.fill(); c.stroke(); c.fillStyle = '#c00'; c.font = '900 8px Arial'; c.fillText('€19,90', x + 36, y - 17); }
  c.font = '900 10px Nunito, Arial, sans-serif'; c.textAlign = 'left';
  var label = b.name + ' · liv. ' + b.lvl, tw = c.measureText(label).width;
  c.fillStyle = '#ddd'; rr(c, x, y - 40, tw + 10, 14, 5); c.fill();
  c.strokeStyle = '#777'; c.lineWidth = 1.5; c.stroke();
  c.fillStyle = '#444'; c.fillText(label, x + 5, y - 29.5);
  c.strokeStyle = '#444'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x + 4, y - 33); c.lineTo(x + tw + 6, y - 33); c.stroke();
  c.restore();
}

// ---------- characters ----------
function drawHero(c, x, y, mood, t, name, age, sc, rot) {
  sc = sc || 1; rot = rot || 0;
  c.save(); c.translate(x, y); c.scale(sc, sc);
  var bob = mood === 'happy' ? -Math.abs(Math.sin(t * 9)) * 8 : mood === 'scared' ? Math.sin(t * 30) * 0.8 : 0;
  c.translate(0, bob);
  var cx = 20;
  c.lineCap = 'round'; c.lineJoin = 'round';
  if (mood === 'skeleton') {
    c.strokeStyle = '#f2eee2'; c.lineWidth = 4;
    c.beginPath(); c.moveTo(cx, 26); c.lineTo(cx, 50);
    for (var rb = 0; rb < 3; rb++) { c.moveTo(cx - 7, 31 + rb * 5); c.lineTo(cx + 7, 31 + rb * 5); }
    c.moveTo(cx, 32); c.lineTo(cx - 14, 44); c.moveTo(cx, 32); c.lineTo(cx + 14, 44);
    c.moveTo(cx, 50); c.lineTo(cx - 9, 71); c.moveTo(cx, 50); c.lineTo(cx + 9, 71); c.stroke();
    c.beginPath(); c.arc(cx, 14, 11, 0, 7); c.fillStyle = '#f2eee2'; c.fill(); c.strokeStyle = '#555'; c.lineWidth = 2; c.stroke();
    c.fillStyle = '#111'; c.beginPath(); c.arc(15.5, 13, 3.4, 0, 7); c.arc(24.5, 13, 3.4, 0, 7); c.fill();
    c.fillRect(17, 20, 6, 2); c.restore(); return;
  }
  c.strokeStyle = mood === 'dead' ? '#333' : '#222'; c.lineWidth = 5;
  c.beginPath();
  c.moveTo(cx, 26); c.lineTo(cx, 50);
  if (mood === 'happy') { c.moveTo(cx, 32); c.lineTo(cx - 14, 18); c.moveTo(cx, 32); c.lineTo(cx + 14, 18); }
  else if (mood === 'scared') { var w = Math.sin(t * 20) * 3; c.moveTo(cx, 32); c.lineTo(cx - 15, 22 + w); c.moveTo(cx, 32); c.lineTo(cx + 15, 22 - w); }
  else if (mood === 'dead' || mood === 'headless') { c.moveTo(cx, 32); c.lineTo(cx - 14, 44); c.moveTo(cx, 32); c.lineTo(cx + 14, 44); }
  else { c.moveTo(cx, 32); c.lineTo(cx - 8, 46); c.moveTo(cx, 32); c.lineTo(cx + 8, 46); }
  c.moveTo(cx, 50); c.lineTo(cx - 9, 71); c.moveTo(cx, 50); c.lineTo(cx + 9, 71);
  c.stroke();
  if (mood === 'headless') {
    c.fillStyle = '#a00'; c.beginPath(); c.ellipse(cx, 25, 6, 3, 0, 0, 7); c.fill();
    c.restore(); return;
  }
  drawHead(c, cx, 14, mood, rot);
  c.restore();
  if (name) {
    var label = age ? name + ', ' + age : name;
    c.save(); c.font = '900 11px Nunito, Arial, sans-serif'; c.textAlign = 'center';
    var tw = c.measureText(label).width;
    var lx = Math.max(tw / 2 + 14, Math.min((c.canvas === cv ? LW : 120) - tw / 2 - 14, x + 20));
    rr(c, lx - tw / 2 - 6, y - 20 + bob, tw + 12, 16, 6);
    c.fillStyle = mood === 'dead' ? '#ccc' : '#fff'; c.fill(); c.strokeStyle = '#2b145c'; c.lineWidth = 2; c.stroke();
    c.fillStyle = '#2b145c'; c.fillText(label, lx, y - 8 + bob);
    c.restore();
  }
}
function drawHead(c, cx, cy, mood, rot) {
  c.beginPath(); c.arc(cx, cy, 12, 0, 7);
  c.fillStyle = mood === 'dead' ? '#555' : rot >= 3 ? '#e8e2d6' : '#fff'; c.fill(); c.strokeStyle = '#222'; c.lineWidth = 3.5; c.stroke();
  c.fillStyle = '#222'; c.strokeStyle = mood === 'dead' ? '#ddd' : '#222'; c.lineWidth = 2.2;
  if (mood === 'dead') {
    c.beginPath(); c.moveTo(13, cy - 5); c.lineTo(17, cy - 1); c.moveTo(17, cy - 5); c.lineTo(13, cy - 1); c.moveTo(23, cy - 5); c.lineTo(27, cy - 1); c.moveTo(27, cy - 5); c.lineTo(23, cy - 1); c.stroke();
  } else if (mood === 'stare') {
    if (rot >= 2) { c.fillStyle = 'rgba(60,40,60,0.45)'; c.beginPath(); c.ellipse(15.5, cy + 1, 4, 3, 0, 0, 7); c.ellipse(24.5, cy + 1, 4, 3, 0, 0, 7); c.fill(); c.fillStyle = '#222'; }
    c.beginPath(); c.arc(15.5, cy - 1, 1.7, 0, 7); c.arc(24.5, cy - 1, 1.7, 0, 7); c.fill();
    if (rot >= 3) { c.strokeStyle = 'rgba(140,0,0,0.8)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(15.5, cy + 1); c.lineTo(15, cy + 8); c.moveTo(24.5, cy + 1); c.lineTo(25.5, cy + 9); c.stroke(); }
  } else if (mood === 'happy') {
    c.beginPath(); c.arc(15, cy - 3, 2.4, 0, 7); c.arc(25, cy - 3, 2.4, 0, 7); c.fill();
    c.beginPath(); c.arc(cx, cy + 1, 6, 0.2, Math.PI - 0.2); c.stroke();
  } else {
    c.beginPath(); c.ellipse(15, cy - 3, 2.6, 3.8, 0, 0, 7); c.ellipse(25, cy - 3, 2.6, 3.8, 0, 0, 7); c.fill();
    c.beginPath(); c.ellipse(cx, cy + 6, 3.2, 2.8, 0, 0, 7); c.fill();
  }
}
function drawEnemy(c, x, y, t, rot) {
  c.save(); c.translate(x, y + Math.sin(t * 4) * 1.5);
  c.fillStyle = rot >= 2 ? '#8e1d22' : '#e8343a'; c.strokeStyle = '#2a0608'; c.lineWidth = 3;
  c.beginPath(); c.moveTo(8, 18); c.lineTo(4, 2); c.lineTo(16, 12); c.closePath(); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(40, 18); c.lineTo(44, 2); c.lineTo(32, 12); c.closePath(); c.fill(); c.stroke();
  rr(c, 2, 10, 44, 46, 18); c.fill(); c.stroke();
  c.fillStyle = rot >= 2 ? '#ffe' : '#fff'; c.beginPath(); c.arc(16, 28, 6, 0, 7); c.arc(32, 28, 6, 0, 7); c.fill();
  c.fillStyle = rot >= 2 ? '#c00' : '#111'; c.beginPath(); c.arc(17, 29, 3, 0, 7); c.arc(31, 29, 3, 0, 7); c.fill();
  c.strokeStyle = '#111'; c.lineWidth = 3; c.beginPath(); c.moveTo(9, 19); c.lineTo(21, 23); c.moveTo(39, 19); c.lineTo(27, 23); c.stroke();
  c.fillStyle = '#111'; rr(c, 12, 38, 24, 9, 4); c.fill();
  c.fillStyle = '#fff'; for (var i = 0; i < 4; i++) { c.beginPath(); c.moveTo(14 + i * 5.5, 38); c.lineTo(17 + i * 5.5, 42); c.lineTo(20 + i * 5.5, 38); c.fill(); }
  if (rot >= 2) { c.fillStyle = '#a00'; c.fillRect(18, 46, 2, 5); c.fillRect(28, 46, 2, 7); }
  // collar for level with clue
  c.fillStyle = '#3b2a1a'; c.fillRect(6, 50, 36, 4); c.fillStyle = '#ffd23b'; c.beginPath(); c.arc(24, 55, 3, 0, 7); c.fill();
  c.restore();
}
function drawBuilder(c, x, y, a, t) {
  if (a <= 0) return;
  c.save(); c.globalAlpha = Math.min(1, a);
  var sz = 1 + a * 0.6;
  c.translate(x, y); c.scale(sz, sz);
  c.fillStyle = '#050305';
  c.beginPath(); c.ellipse(0, -70, 16, 19, 0, 0, 7); c.fill();
  c.beginPath(); c.moveTo(-26, -48); c.quadraticCurveTo(0, -60, 26, -48); c.lineTo(32, 20); c.lineTo(-32, 20); c.closePath(); c.fill();
  c.fillStyle = '#fff'; c.beginPath(); c.arc(-6, -72, 2.2, 0, 7); c.arc(6, -72, 2.2, 0, 7); c.fill();
  c.strokeStyle = '#ddd'; c.lineWidth = 1.5; c.beginPath(); c.arc(0, -64, 7, 0.2, Math.PI - 0.2); c.stroke();
  c.restore();
}

// ---------- pins & clue ----------
function drawPin(c, p, off, alpha, rot) {
  var x = p.x * CELL, y = p.y * CELL, w = p.w * CELL, h = p.h * CELL;
  var horiz = p.knob === 'l' || p.knob === 'r' || p.w > p.h;
  var dx = 0, dy = 0;
  if (p.knob === 'l') dx = -off; else if (p.knob === 'r') dx = off; else if (p.knob === 't') dy = -off; else dy = off;
  c.save(); c.globalAlpha = alpha; c.translate(dx, dy);
  var gr = horiz ? c.createLinearGradient(0, y, 0, y + h) : c.createLinearGradient(x, 0, x + w, 0);
  if (rot >= 2) { gr.addColorStop(0, '#d9c88a'); gr.addColorStop(0.5, '#a88d3a'); gr.addColorStop(1, '#5e4a14'); }
  else { gr.addColorStop(0, '#fff2a8'); gr.addColorStop(0.5, '#ffcc1f'); gr.addColorStop(1, '#c98a00'); }
  rr(c, x - 2, y - 1, w + 4, h + 2, Math.min(w, h) / 2 + 1); c.fillStyle = gr; c.fill();
  c.strokeStyle = '#5a3a00'; c.lineWidth = 2.5; c.stroke();
  var kx, ky;
  if (p.knob === 'l') { kx = x - 2; ky = y + h / 2; } else if (p.knob === 'r') { kx = x + w + 2; ky = y + h / 2; }
  else if (p.knob === 't') { kx = x + w / 2; ky = y - 2; } else { kx = x + w / 2; ky = y + h + 2; }
  if (p.knob === 'b' && horiz) { kx = x + w / 2; ky = y + h / 2; }
  c.beginPath(); c.arc(kx, ky, 15, 0, 7);
  var g2 = c.createRadialGradient(kx - 5, ky - 5, 2, kx, ky, 15);
  g2.addColorStop(0, rot >= 2 ? '#e6dcb0' : '#fff6c0'); g2.addColorStop(1, rot >= 2 ? '#8a6f20' : '#e8a800');
  c.fillStyle = g2; c.fill(); c.lineWidth = 3; c.strokeStyle = '#5a3a00'; c.stroke();
  c.beginPath(); c.arc(kx, ky, 6, 0, 7); c.fillStyle = 'rgba(90,58,0,0.35)'; c.fill();
  if (rot >= 2) { c.fillStyle = 'rgba(120,0,0,0.6)'; c.beginPath(); c.arc(kx + 6, ky + 5, 4, 0, 7); c.fill(); }
  c.restore();
}
function drawClue(c, cl, t) {
  if (!cl || cl.taken) return;
  var x = cl.x * CELL, y = cl.y * CELL;
  var pulse = 0.5 + 0.5 * Math.sin(t * 5);
  c.save();
  c.fillStyle = 'rgba(255,240,170,' + (0.25 + pulse * 0.35) + ')'; c.beginPath(); c.arc(x + 16, y + 12, 24 + pulse * 4, 0, 7); c.fill();
  c.translate(x + 16, y + 12); c.rotate(-0.15 + Math.sin(t * 2) * 0.05);
  c.fillStyle = '#f3ead2'; c.strokeStyle = '#5a3a1e'; c.lineWidth = 2; c.fillRect(-14, -11, 28, 22); c.strokeRect(-14, -11, 28, 22);
  c.strokeStyle = '#8a6a4a'; c.lineWidth = 1.2;
  for (var i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-10, -6 + i * 5); c.lineTo(10 - (i === 3 ? 8 : 0), -6 + i * 5); c.stroke(); }
  c.restore();
  c.fillStyle = '#fff'; c.strokeStyle = '#2b145c'; c.lineWidth = 2;
  c.beginPath(); c.arc(x + 32, y - 4, 9, 0, 7); c.fill(); c.stroke();
  c.fillStyle = '#e8202a'; c.font = '900 13px Arial'; c.textAlign = 'center'; c.fillText('!', x + 32, y + 1);
}

// ---------- materials ----------
function drawMaterials(c, t) {
  var g = G.sim.g, d = limg.data, gd = gimg.data, i, x, y, p, up, rot = G.info.rot || 0, teeth = G.info.teeth;
  var coins = [], stones = [], lavaN = 0;
  for (i = 0; i < gd.length; i += 4) gd[i + 3] = 0;
  for (y = 0; y < GH; y++) for (x = 0; x < GW; x++) {
    i = y * GW + x; p = i * 4;
    var v = g[i];
    if (v === T_LAVA) {
      up = g[i - GW];
      var k = Math.sin(t * 3 + x * 0.35 + y * 0.25) * 0.5 + 0.5;
      if (up !== T_LAVA && up !== T_WALL) { d[p] = 255; d[p + 1] = 230; d[p + 2] = 120; }
      else { d[p] = 255; d[p + 1] = 60 + k * 120 | 0; d[p + 2] = 10 + k * 30 | 0; }
      d[p + 3] = 255; lavaN++;
      var gi = (((y / 3) | 0) * 30 + ((x / 3) | 0)) * 4;
      gd[gi] = 255; gd[gi + 1] = 110; gd[gi + 2] = 30; gd[gi + 3] = Math.min(255, gd[gi + 3] + 40);
    } else if (v === T_GAS) {
      var k3 = Math.sin(t * 1.5 + x * 0.25 + y * 0.2) * 0.5 + 0.5;
      d[p] = 110 + k3 * 50 | 0; d[p + 1] = 210 + k3 * 40 | 0; d[p + 2] = 60; d[p + 3] = 120 + k3 * 60 | 0;
    } else if (v === T_WATER) {
      up = g[i - GW];
      var k2 = Math.sin(t * 2 + x * 0.3 - y * 0.15) * 0.5 + 0.5;
      if (rot >= 2) { // murky
        if (up === T_E) { d[p] = 120; d[p + 1] = 150; d[p + 2] = 130; d[p + 3] = 255; }
        else { d[p] = 40 + k2 * 20 | 0; d[p + 1] = 70 + k2 * 25 | 0; d[p + 2] = 60 + k2 * 20 | 0; d[p + 3] = 235; }
      } else if (up === T_E) { d[p] = 200; d[p + 1] = 240; d[p + 2] = 255; d[p + 3] = 255; }
      else { d[p] = 30 + k2 * 40 | 0; d[p + 1] = 140 + k2 * 50 | 0; d[p + 2] = 255; d[p + 3] = 225; }
    } else {
      d[p + 3] = 0;
      if (v === T_COIN) coins.push(i); else if (v === T_STONE) stones.push(i);
    }
  }
  if (lavaN) {
    gctx.putImageData(gimg, 0, 0);
    c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.55 + Math.sin(t * 4) * 0.08;
    c.imageSmoothingEnabled = true; c.drawImage(glowC, -30, -30, LW + 60, LH + 60); c.restore();
  }
  lctx.putImageData(limg, 0, 0);
  c.imageSmoothingEnabled = true;
  c.drawImage(liq, 0, 0, LW, LH);
  var s, cx, cy;
  if (stones.length) {
    c.fillStyle = '#3d3944';
    for (s = 0; s < stones.length; s++) { i = stones[s]; c.fillRect((i % GW) * CELL - 0.5, ((i / GW) | 0) * CELL - 0.5, CELL + 1, CELL + 1); }
    c.fillStyle = '#6e6878';
    for (s = 0; s < stones.length; s += 3) { i = stones[s]; c.fillRect((i % GW) * CELL, ((i / GW) | 0) * CELL, 2, 2); }
  }
  if (coins.length) {
    if (teeth) {
      c.fillStyle = '#5a5040'; c.beginPath();
      for (s = 0; s < coins.length; s++) { i = coins[s]; cx = (i % GW) * CELL; cy = ((i / GW) | 0) * CELL; c.rect(cx + 0.6, cy + 0.8, 4, 4.4); }
      c.fill();
      c.fillStyle = '#f2ecdc'; c.beginPath();
      for (s = 0; s < coins.length; s++) {
        i = coins[s]; cx = (i % GW) * CELL; cy = ((i / GW) | 0) * CELL;
        c.moveTo(cx, cy + 1); c.arcTo(cx, cy, cx + 1, cy, 1); c.lineTo(cx + 3, cy); c.arcTo(cx + 4, cy, cx + 4, cy + 1, 1);
        c.lineTo(cx + 4, cy + 4.5); c.lineTo(cx + 2.8, cy + 4.5); c.lineTo(cx + 2.2, cy + 3); c.lineTo(cx + 1.6, cy + 4.5); c.lineTo(cx, cy + 4.5); c.closePath();
      }
      c.fill();
      c.fillStyle = 'rgba(150,0,0,0.85)';
      for (s = 0; s < coins.length; s += 11) { i = coins[s]; c.fillRect((i % GW) * CELL + 1, ((i / GW) | 0) * CELL + 3.4, 2.2, 1.2); }
    } else {
      c.fillStyle = '#a86f00'; c.beginPath();
      for (s = 0; s < coins.length; s++) { i = coins[s]; cx = (i % GW) * CELL + 2; cy = ((i / GW) | 0) * CELL + 2; c.moveTo(cx + 3.2, cy); c.arc(cx, cy, 3.2, 0, 6.29); }
      c.fill();
      c.fillStyle = rot >= 1 ? '#d9b02a' : '#ffcf26'; c.beginPath();
      for (s = 0; s < coins.length; s++) { i = coins[s]; cx = (i % GW) * CELL + 2; cy = ((i / GW) | 0) * CELL + 2; c.moveTo(cx + 2.3, cy - 0.6); c.arc(cx, cy - 0.6, 2.3, 0, 6.29); }
      c.fill();
      c.fillStyle = '#fffbe0';
      var ph = (t * 20) | 0;
      for (s = ph % 11; s < coins.length; s += 11) { i = coins[s]; c.fillRect((i % GW) * CELL + 0.5, ((i / GW) | 0) * CELL - 0.5, 1.6, 1.6); }
      for (s = ph % 37; s < coins.length; s += 97) { i = coins[s]; cx = (i % GW) * CELL + 2; cy = ((i / GW) | 0) * CELL; c.fillRect(cx - 4, cy - 0.5, 8, 1); c.fillRect(cx - 0.5, cy - 4, 1, 8); }
    }
  }
}

// ---------- fx ----------
function addFx(x, y, n, color, spd, life, size, grav, round) {
  for (var i = 0; i < n; i++) {
    var a = Math.random() * 6.28, v = spd * (0.4 + Math.random());
    G.fx.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - spd * 0.5, life: life, max: life, color: color, size: size, grav: grav === undefined ? 300 : grav, round: round });
  }
}
function addFly(x, y) {
  var r = cv.getBoundingClientRect(), cr = $('coins').getBoundingClientRect();
  var tx = (cr.left + 20 - r.left) / scale, ty = (cr.top + 20 - r.top) / scale;
  G.fx.push({ fly: true, x: x, y: y, sx: x, sy: y, tx: tx, ty: ty, cx: x + (Math.random() - 0.5) * 160, cy: y - 120 - Math.random() * 80, life: 0.7, max: 0.7 });
}
function drawFx(c, dt) {
  for (var i = G.fx.length - 1; i >= 0; i--) {
    var f = G.fx[i];
    f.life -= dt;
    if (f.life <= 0) {
      if (f.fly) { var cn = $('coins'); cn.classList.remove('bump'); void cn.offsetWidth; cn.classList.add('bump'); }
      G.fx.splice(i, 1); continue;
    }
    if (f.fly) {
      var u = 1 - f.life / f.max, a = 1 - u;
      f.x = a * a * f.sx + 2 * a * u * f.cx + u * u * f.tx; f.y = a * a * f.sy + 2 * a * u * f.cy + u * u * f.ty;
      if (G.info.teeth) { c.fillStyle = '#f4efe0'; c.fillRect(f.x - 3, f.y - 3, 6, 6); }
      else { c.fillStyle = '#a86f00'; c.beginPath(); c.arc(f.x, f.y, 5, 0, 7); c.fill(); c.fillStyle = '#ffd93b'; c.beginPath(); c.arc(f.x, f.y - 1, 3.6, 0, 7); c.fill(); }
      continue;
    }
    f.vy += f.grav * dt; f.x += f.vx * dt; f.y += f.vy * dt;
    if (f.blood && f.y > 586) { if (G.decals.length < 30 && Math.random() < 0.15) { G.decals.push({ x: f.x, y: 588, r: 6 + Math.random() * 8 }); G.bgDirty = true; } G.fx.splice(i, 1); continue; }
    c.globalAlpha = Math.max(0, f.life / f.max); c.fillStyle = f.color;
    if (f.round) { c.beginPath(); c.arc(f.x, f.y, f.size * (0.5 + 0.8 * (1 - f.life / f.max)), 0, 7); c.fill(); }
    else c.fillRect(f.x - f.size / 2, f.y - f.size / 2, f.size, f.size);
  }
  c.globalAlpha = 1;
}
function blood(x, y, n, spd) {
  for (var i = 0; i < n; i++) {
    var a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2, v = spd * (0.4 + Math.random());
    G.fx.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1.6, max: 1.6, color: Math.random() < 0.5 ? '#b00010' : '#7a0008', size: 3 + Math.random() * 4, grav: 700, round: false, blood: true });
  }
}
function drawBubble(c, x, y, text) {
  c.save();
  c.font = '700 15px Caveat, "Comic Sans MS", cursive';
  var tw = c.measureText(text).width, w = tw + 20, h = 26;
  var bx = Math.max(12, Math.min(LW - 12 - w, x - w / 2)), by = y - h - 12;
  rr(c, bx, by, w, h, 10); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = '#2b145c'; c.lineWidth = 2.5; c.stroke();
  c.beginPath(); c.moveTo(x - 6, by + h - 1); c.lineTo(x, by + h + 9); c.lineTo(x + 6, by + h - 1); c.fill();
  c.fillStyle = '#8b0000'; c.textAlign = 'left'; c.fillText(text, bx + 10, by + 18);
  c.restore();
}

// ---------- jumpscare ----------
function jumpscare(dur, cb) {
  var jc = $('jump'), w = window.innerWidth, h = window.innerHeight, d = Math.min(window.devicePixelRatio || 1, 2);
  jc.width = w * d; jc.height = h * d; jc.style.width = w + 'px'; jc.style.height = h + 'px';
  jc.classList.add('on'); SFX.scream(); vib([0, 300, 50, 500]); nat('brightness', 1); nat('torchFlash', 4);
  musicStop();
  var c = jc.getContext('2d'), t0 = performance.now();
  (function draw() {
    var el = (performance.now() - t0) / 1000;
    c.setTransform(d, 0, 0, d, 0, 0);
    c.fillStyle = '#000'; c.fillRect(0, 0, w, h);
    var s = Math.min(w, h) / 300 * (1 + el * 0.5), jx = (Math.random() - 0.5) * 18, jy = (Math.random() - 0.5) * 18;
    c.save(); c.translate(w / 2 + jx, h / 2 + jy); c.scale(s, s);
    var gr = c.createRadialGradient(0, -20, 10, 0, 0, 170); gr.addColorStop(0, '#e9e4da'); gr.addColorStop(1, '#5d5850');
    c.fillStyle = gr; c.beginPath(); c.ellipse(0, 0, 120, 155, 0, 0, 7); c.fill();
    c.fillStyle = '#000'; c.beginPath(); c.ellipse(-45, -35, 30, 38, -0.2, 0, 7); c.ellipse(45, -35, 30, 38, 0.2, 0, 7); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(-42, -30, 4, 0, 7); c.arc(42, -30, 4, 0, 7); c.fill();
    c.fillStyle = '#100'; c.beginPath(); c.moveTo(-85, 40); c.quadraticCurveTo(0, 140, 85, 40); c.quadraticCurveTo(0, 85, -85, 40); c.fill();
    c.fillStyle = '#f1ead8';
    for (var i = -7; i <= 7; i++) { c.beginPath(); c.moveTo(i * 11 - 5, 48 + Math.abs(i) * -1.5); c.lineTo(i * 11, 70 - Math.abs(i) * 2); c.lineTo(i * 11 + 5, 48 + Math.abs(i) * -1.5); c.fill(); }
    c.fillStyle = '#7a0008'; c.fillRect(-30, -2, 5, 40 + el * 60); c.fillRect(36, -2, 4, 30 + el * 80);
    c.restore();
    if (Math.random() < 0.3) { c.fillStyle = 'rgba(255,0,0,0.25)'; c.fillRect(0, 0, w, h); }
    if (el < dur) requestAnimationFrame(draw);
    else { jc.classList.remove('on'); nat('brightness', G.info && G.info.rot >= 3 ? 0.22 : -1); if (cb) cb(); }
  })();
}

// ---------- main loop ----------
function frame(now) {
  requestAnimationFrame(frame);
  if (!G.last) G.last = now;
  var rdt = Math.min(0.05, (now - G.last) / 1000); G.last = now;
  var dt = G.slow > 0 ? rdt * 0.3 : rdt;
  if (G.slow > 0) G.slow -= rdt;
  G.t += dt;
  if (G.mode === 'title') { drawTitleHero(); return; }
  if (!G.sim) return;
  if (G.mode === 'play' || G.mode === 'ending') {
    G.acc += dt;
    var steps = 0;
    while (G.acc >= 1 / 60 && steps < 3) { G.sim.step(); G.acc -= 1 / 60; steps++; handleEvents(); }
    if (steps === 3) G.acc = 0;
  }
  if (G.mode === 'play') {
    G.playT += rdt;
    if (G.sayQ.length && G.playT >= G.sayQ[0].t) { G.say = { text: G.sayQ.shift().text, until: G.playT + 3.2 }; tone(160, 0.25, 'sine', 0.05, 120); }
    if (G.say && G.playT > G.say.until) G.say = null;
    if (G.info.crash && !save.seen.crash && G.playT > 2.6) fakeCrash();
    if (G.info.intro) { G.handT = G.playT; if (G.playT > 1.9 && !G.sim.pins[0].pulled) { G.sim.pull('A'); SFX.pull(); } }
    if (G.info.heart) { G.heartT -= rdt; if (G.heartT <= 0) { G.heartT = G.info.builder ? 0.55 : 1.05; tone(55, 0.12, 'sine', 0.25, 40); tone(50, 0.1, 'sine', 0.2, 35, 0.18); } }
    if (G.info.builder) {
      var anyAlive = G.sim.enemies.some(function (q) { return q.alive; });
      if (anyAlive) {
        G.builder = Math.min(1.2, G.playT / G.info.timer);
        var left = Math.max(0, Math.ceil(G.info.timer - G.playT));
        $('banner').textContent = 'SBRIGATI · ' + left;
        if (G.playT >= G.info.timer) builderAttack();
      } else { G.builder = Math.max(0, G.builder - rdt); $('banner').textContent = 'SI È FERMATO'; }
    }
    if (G.info.rot >= 2 && Math.random() < 0.006) { G.flick = 0.12 + Math.random() * 0.25; if (Math.random() < 0.5) tone(70, 0.08, 'square', 0.04); }
  }
  if (G.mode === 'ending') {
    G.endT += dt;
    var atk = G.sim.attacker;
    if (G.sim.cause === 'enemy' && atk) {
      var tx = G.sim.hero.x + (atk.x < G.sim.hero.x ? -10 : 10);
      G.atkX += (tx - G.atkX) * Math.min(1, dt * 10);
    }
    if (G.sim.state === 'dead' && G.sim.cause === 'lava' && Math.random() < 0.4) {
      var hh = G.sim.hero; addFx((hh.x + 5) * CELL + (Math.random() - 0.5) * 20, (hh.y + 4) * CELL, 1, 'rgba(70,70,70,0.6)', 20, 1.2, 6, -50, true);
    }
    if (G.head) { G.head.vy += 900 * dt; G.head.x += G.head.vx * dt; G.head.y += G.head.vy * dt; G.head.a += G.head.va * dt; if (G.head.y > 575) { G.head.y = 575; G.head.vy *= -0.35; G.head.vx *= 0.6; G.head.va *= 0.5; } }
    if (G.headless && G.endT < 1.2 && Math.random() < 0.7) { var h2 = G.sim.hero; blood((h2.x + 5) * CELL, (h2.y + 6) * CELL, 2, 220); }
    if (G.endT > (G.sim.state === 'win' ? 1.3 : 1.4) && !G.deadShown) { G.deadShown = true; showResult(); }
  }
  if (G.bgDirty) { G.bgDirty = false; renderBg(); }
  render(dt, rdt);
}

function render(dt, rdt) {
  var c = ctx, s = scale * dpr, sim = G.sim, t = G.t, rot = G.info.rot || 0;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, cv.width, cv.height);
  var sx = 0, sy = 0;
  if (G.shake > 0.1) { sx = (Math.random() - 0.5) * G.shake; sy = (Math.random() - 0.5) * G.shake; G.shake *= Math.pow(0.02, rdt || 0.016); } else G.shake = 0;
  c.setTransform(1, 0, 0, 1, sx * s, sy * s);
  c.drawImage(bg, 0, 0);
  c.setTransform(s, 0, 0, s, sx * s, sy * s);
  c.save(); rr(c, 8, 8, LW - 16, LH - 16, 20); c.clip();
  var h = sim.hero;
  if (G.info.builder) drawBuilder(c, h.x * CELL + 20 + (h.x > 45 ? -70 : 70), (h.y + h.h) * CELL, G.builder, t);
  c.fillStyle = 'rgba(40,20,10,0.25)'; c.beginPath(); c.ellipse(h.x * CELL + 20, (h.y + h.h) * CELL - 1, 18, 4, 0, 0, 7); c.fill();
  drawMaterials(c, t);
  drawClue(c, G.clue, t);
  var mood = sim.state === 'win' ? 'happy' : G.heroMood;
  var sink = 0;
  if (sim.state === 'dead') {
    if (sim.cause === 'lava') { mood = G.endT > 0.35 ? 'skeleton' : 'dead'; sink = Math.min(24, G.endT * 30); }
    else mood = 'headless';
  }
  if (rot < 2 && sim.state === 'play' && Math.sin(t * 0.7) > 0.97) mood = 'stare';
  var tilt = (sim.state === 'dead' && sim.cause === 'enemy') ? Math.min(1, G.endT * 3) : 0;
  c.save();
  if (tilt) { c.translate(h.x * CELL + 20, (h.y + h.h) * CELL); c.rotate(tilt * (sim.attacker && sim.attacker.x < h.x ? 1.3 : -1.3)); c.translate(-(h.x * CELL + 20), -((h.y + h.h) * CELL)); }
  var tagName = G.info.tagline ? G.name + ' · ' + G.info.tagline : G.name;
  drawHero(c, h.x * CELL, h.y * CELL + sink, mood, t, sim.state === 'dead' ? null : tagName, G.info.age ? G.age : 0, 1, rot);
  c.restore();
  if (G.head) { c.save(); c.translate(G.head.x, G.head.y); c.rotate(G.head.a); drawHead(c, 0, 0, 'dead', rot); c.restore(); }
  for (var ei = 0; ei < sim.enemies.length; ei++) { var en = sim.enemies[ei]; if (en.alive) drawEnemy(c, (sim.state === 'dead' && en === sim.attacker ? G.atkX : en.x) * CELL, en.y * CELL, t, rot); }
  drawFx(c, dt);
  if (G.say && sim.state === 'play') drawBubble(c, h.x * CELL + 20, h.y * CELL - 22, G.say.text);
  if (G.info.intro) drawHand(c, G.handT);
  c.restore();
  for (var i = 0; i < sim.pins.length; i++) {
    var p = sim.pins[i];
    if (!p.pulled) drawPin(c, p, 0, 1, rot);
    else if (p.anim < 1) { p.anim = Math.min(1, p.anim + dt * 3.5); var e2 = 1 - Math.pow(1 - p.anim, 3); drawPin(c, p, e2 * (Math.max(p.w, p.h) * CELL + 60), 1 - p.anim * p.anim, rot); }
  }
  // darkness layers
  if (G.info.flashlight && sim.state !== 'win') {
    var lx = G.light.x, ly = G.light.y;
    var gr = c.createRadialGradient(lx, ly, 30, lx, ly, 120);
    gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.96)');
    c.fillStyle = gr; c.fillRect(0, 0, LW, LH);
  } else if (rot >= 1) {
    var vg = c.createRadialGradient(LW / 2, LH / 2, LH * 0.25, LW / 2, LH / 2, LH * 0.75);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,' + (0.25 + rot * 0.15) + ')');
    c.fillStyle = vg; c.fillRect(0, 0, LW, LH);
  }
  if (G.flick > 0) { G.flick -= rdt; c.fillStyle = 'rgba(0,0,0,0.8)'; c.fillRect(0, 0, LW, LH); }
  if (G.glitchT > 0) {
    G.glitchT -= dt;
    for (var k = 0; k < 6; k++) { c.fillStyle = 'rgba(0,0,0,' + (Math.random() * 0.5) + ')'; c.fillRect(0, Math.random() * LH, LW, 2 + Math.random() * 10); }
  }
  if (G.flash > 0) {
    c.setTransform(1, 0, 0, 1, 0, 0);
    var fg = c.createRadialGradient(cv.width / 2, cv.height / 2, cv.width * 0.2, cv.width / 2, cv.height / 2, cv.height * 0.7);
    fg.addColorStop(0, 'rgba(' + G.flashColor + ',' + (G.flash * 0.25) + ')'); fg.addColorStop(1, 'rgba(' + G.flashColor + ',' + G.flash + ')');
    c.fillStyle = fg; c.fillRect(0, 0, cv.width, cv.height);
    G.flash -= (rdt || 0.016) * 1.2;
  }
}

function builderAttack() {
  if (G.mode !== 'play') return;
  G.mode = 'x';
  jumpscare(0.9, function () {
    G.sim.state = 'dead'; G.sim.cause = 'builder';
    save.dead.push({ name: G.name, lvl: G.n, cause: 'builder' }); persist();
    G.deadShown = true; showResult();
  });
}

function handleEvents() {
  var ev = G.sim.events; if (!ev.length) return;
  var h = G.sim.hero;
  for (var i = 0; i < ev.length; i++) {
    var e = ev[i];
    if (e.t === 'coin') {
      SFX.coin(); save.coins += e.n; $('coinN').textContent = save.coins;
      if (Math.random() < 0.5) addFx((h.x + 5) * CELL, h.y * CELL, 2, G.info.teeth ? '#f4efe0' : '#ffe680', 90, 0.5, 4);
      if (Math.random() < 0.35 && G.fx.length < 220) addFly((h.x + 5) * CELL, h.y * CELL);
    } else if (e.t === 'sizzle') {
      if (Math.random() < 0.15) SFX.sizzle();
      if (Math.random() < 0.3) addFx(LW / 2 + (Math.random() - 0.5) * 200, 300, 1, 'rgba(255,255,255,0.7)', 30, 0.8, 6, -60);
    } else if (e.t === 'burn') {
      if (Math.random() < 0.1) noise(0.2, 0.1, 1500);
      if (Math.random() < 0.4) addFx(LW / 2 + (Math.random() - 0.5) * 250, 200 + Math.random() * 300, 2, '#ffb030', 90, 0.5, 5, -120);
    } else if (e.t === 'enemyDead') {
      SFX.burn(); vib(60);
      var en = e.e;
      addFx((en.x + 6) * CELL, (en.y + 7) * CELL, 25, '#555', 140, 0.9, 6, -40);
      blood((en.x + 6) * CELL, (en.y + 7) * CELL, G.info.rot >= 1 ? 40 : 15, 260);
      G.shake = 10;
    } else if (e.t === 'dead') {
      G.mode = 'ending'; G.endT = 0; G.deadShown = false;
      var hx = (h.x + 5) * CELL, hy = (h.y + 4) * CELL;
      if (e.cause === 'enemy') {
        SFX.enemy(); setTimeout(SFX.splat, 150);
        G.headless = true;
        G.atkX = e.e.x;
        G.head = { x: hx, y: hy - 4, vx: (e.e.x < h.x ? 160 : -160), vy: -420, a: 0, va: 8 };
        blood(hx, hy + 6, 50, 340);
      } else if (e.cause === 'gas') {
        G.headless = false; SFX.dead(); noise(0.8, 0.12, 300);
        addFx(hx, hy, 30, 'rgba(120,220,80,0.7)', 60, 1.4, 8, -40, true);
        blood(hx, hy + 2, 8, 120);
      } else {
        G.headless = false;
        setTimeout(SFX.dead, 0); SFX.burn();
        blood(hx, hy, G.info.rot >= 1 ? 35 : 12, 300);
        addFx(hx, hy, 25, '#ff6a1f', 160, 0.8, 5);
      }
      vib([80, 60, 200]);
      G.shake = 22; G.slow = 0.7; G.flash = 0.9; G.flashColor = e.cause === 'lava' ? '255,60,0' : e.cause === 'gas' ? '60,200,40' : '200,0,20';
      if (!G.info.final && !G.info.intro) { save.dead.push({ name: G.name, lvl: G.n, cause: e.cause }); if (save.dead.length > 40) save.dead.shift(); }
      persist();
    } else if (e.t === 'win') {
      G.mode = 'ending'; G.endT = 0; G.deadShown = false;
      SFX.win(); vib(40); G.flash = 0.5; G.flashColor = '255,240,150';
      if (G.n === 1 && !save.l1time && !G.special) save.l1time = Math.round((performance.now() - G.startTime) / 100) / 10;
      persist();
    } else if (e.t === 'fail') {
      G.mode = 'ending'; G.endT = 0; G.deadShown = false; SFX.click();
    }
  }
  G.sim.events.length = 0;
}

// ---------- input ----------
function toCells(ev) { var r = cv.getBoundingClientRect(); return { x: (ev.clientX - r.left) / scale / CELL, y: (ev.clientY - r.top) / scale / CELL }; }
cv.addEventListener('pointerdown', function (ev) {
  ev.preventDefault();
  audioInit();
  if (G.info && G.info.intro) { if (G.mode === 'play') { G.mode = 'x'; introCTA(); } return; }
  if (G.mode !== 'play') return;
  var q = toCells(ev);
  G.light = { x: q.x * CELL, y: q.y * CELL };
  var cl = G.clue;
  if (cl && !cl.taken && Math.abs(q.x - (cl.x + 4)) < 8 && Math.abs(q.y - (cl.y + 3)) < 8) {
    cl.taken = true; takeClue(cl.id); return;
  }
  var p = G.sim.pinAt(q.x, q.y, 7);
  if (p) {
    G.sim.pull(p.id); SFX.pull(); vib(15); G.shake = 5;
    var horiz = p.w > p.h;
    for (var k = 0; k < 10; k++) {
      var px = horiz ? (p.x + Math.random() * p.w) * CELL : (p.x + 1) * CELL, py = horiz ? (p.y + 1.5) * CELL : (p.y + Math.random() * p.h) * CELL;
      addFx(px, py, 1, '#fff2a8', 80, 0.35, 4, 0);
    }
    updateHint();
  }
});
cv.addEventListener('pointermove', function (ev) { if (G.info && G.info.flashlight) { var q = toCells(ev); G.light = { x: q.x * CELL, y: q.y * CELL }; } });

function takeClue(id, cb) {
  if (save.clues.indexOf(id) < 0) save.clues.push(id);
  persist(); SFX.paper(); updateBottom();
  var was = G.mode; if (G.mode === 'play') G.mode = 'paused';
  var C = CLUES[id];
  sheet('<div class="sheet"><h2 class="disp stroke" style="font-size:26px">INDIZIO TROVATO</h2><div class="clue"><small>' + esc(C.t.toUpperCase()) + '</small>' + esc(C.x).replace(/\n/g, '<br>') + '</div><div class="sub">Salvato nel taccuino (' + save.clues.length + ')</div><button id="gOk" class="btn green cta disp">OK</button></div>', function () {
    $('gOk').onclick = function () { SFX.click(); closeSheet(); if (G.mode === 'paused') G.mode = was; if (cb) cb(); };
  });
}

// ---------- overlays ----------
function ov(id, on) { $(id).classList.toggle('on', on); }
function sheet(html, onReady) { var g = $('gen'); g.innerHTML = html; g.classList.add('dim'); ov('gen', true); if (onReady) onReady(g); }
function closeSheet() { ov('gen', false); $('gen').innerHTML = ''; }
function esc(t) { return String(t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

function showNotebook() {
  var was = G.mode; if (G.mode === 'play') G.mode = 'paused';
  var html = '<div class="sheet"><h2 class="disp stroke" style="font-size:30px">TACCUINO</h2><div class="sub">Chi è il Costruttore?</div>';
  var any = false;
  for (var i = 0; i < CLUE_ORDER.length; i++) {
    var id = CLUE_ORDER[i];
    if (save.clues.indexOf(id) >= 0) { any = true; html += '<div class="clue"><small>' + esc(CLUES[id].t.toUpperCase()) + '</small>' + esc(CLUES[id].x).replace(/\n/g, '<br>') + '</div>'; }
  }
  if (!any) html += '<div class="sub">Ancora niente. Guarda bene le stanze.</div>';
  html += '<div class="sub">Indizi: ' + save.clues.length + ' / ' + CLUE_ORDER.length + '</div><button id="gOk" class="btn green cta disp">CHIUDI</button></div>';
  sheet(html, function () { $('gOk').onclick = function () { SFX.click(); closeSheet(); if (G.mode === 'paused') G.mode = was; }; });
}

function showResult() {
  var sim = G.sim, st = sim.state;
  if (G.info.final) { finalOutcome(st); return; }
  if (G.info.intro) { introCTA(); return; }
  var title = $('resTitle'), sm = $('resSmall'), btn = $('resBtn'), share = $('resShare');
  var mood, stars = $('resStars').children;
  share.style.display = 'none';
  for (var k = 0; k < 3; k++) stars[k].className = 'rstar';
  $('resStars').style.display = st === 'win' ? 'flex' : 'none';
  if (st === 'win') {
    title.textContent = G.special === 'daily' ? 'RISOLTA!' : ['FANTASTICO!', 'GENIALE!', 'PERFETTO!', 'SEI UN GENIO!'][G.n % 4];
    if (G.info.rot >= 3) title.textContent = 'ANCORA VIVO';
    mood = G.info.rot >= 2 ? 'stare' : 'happy';
    sm.textContent = winLine();
    var nst = G.attempt === 1 ? 3 : G.attempt === 2 ? 2 : 1;
    for (k = 0; k < 3; k++) (function (k) { setTimeout(function () { stars[k].className = 'rstar pop' + (k < nst ? ' on' : ''); if (k < nst) tone(880 + k * 220, 0.12, 'square', 0.1); }, 250 + k * 220); })(k);
    $('rays').style.display = G.info.rot >= 2 ? 'none' : 'block';
    if (G.special === 'daily') {
      btn.textContent = 'MENU'; btn.onclick = function () { SFX.click(); closeRes(); G.special = ''; toTitle(); };
      share.style.display = 'flex'; share.onclick = shareDaily;
      save.daily[G.info.daily] = G.attempt; persist();
    } else { btn.textContent = 'AVANTI'; btn.onclick = afterWin; }
  } else if (st === 'dead') {
    title.textContent = G.info.rot >= 2 ? 'MORTO' : 'OH NO!';
    mood = sim.cause === 'lava' ? 'skeleton' : sim.cause === 'enemy' ? 'headless' : 'dead';
    sm.textContent = deathLine();
    btn.textContent = 'RIPROVA'; btn.onclick = function () { SFX.click(); closeRes(); startLevel(G.n); };
  } else {
    title.textContent = sim.cause === 'coins' ? 'NIENTE TESORO!' : 'IL MOSTRO C\'È ANCORA!'; mood = 'scared';
    sm.textContent = '';
    btn.textContent = 'RIPROVA'; btn.onclick = function () { SFX.click(); closeRes(); startLevel(G.n, true); };
  }
  var rc = $('resCv').getContext('2d');
  rc.setTransform(1, 0, 0, 1, 0, 0); rc.clearRect(0, 0, 120, 140);
  rc.fillStyle = mood === 'skeleton' ? '#444' : 'rgba(0,0,0,0)'; if (mood === 'skeleton') { rr(rc, 20, 20, 80, 110, 12); rc.fill(); }
  drawHero(rc, 30, 40, mood, G.t, G.name, 0, 1.5, G.info.rot);
  ov('res', true);
}
function closeRes() { ov('res', false); $('rays').style.display = 'none'; }
function deathLine() {
  if (G.sim.cause === 'builder') return 'Ti aveva detto di sbrigarti.';
  if (G.sim.cause === 'gas') return G.n < 4 && !G.special ? 'Ha respirato il gas!' : G.name + ' ha smesso di respirare.';
  if (G.n < 4 && !G.special) return G.sim.cause === 'enemy' ? 'Gli ha staccato la testa!' : 'Si è sciolto!';
  var l = DEATH_LINES[(G.n + G.attempt) % DEATH_LINES.length];
  return l.replace('{n}', G.name);
}
function winLine() {
  if (G.special === 'daily') return 'Tentativi: ' + G.attempt + '. Sfida i tuoi amici!';
  if (G.clue && !G.clue.taken) return 'Ti sei perso qualcosa nella stanza...';
  var L = ['', '+ monete! Sei nel 1%?', 'Chi ha scritto sul muro?', 'Continua così!', 'Il mostro aveva un collare...', 'Non guardare troppo a lungo.', 'Chi è T.?', 'Quelle ossa erano di plastica.', 'Il costume era vuoto.', 'Elena sapeva.', 'Ti stava guardando.', 'Si è fermato. Per ora.'];
  return L[G.n] || 'Ancora uno.';
}

// ---------- after-win chain ----------
function afterWin() {
  SFX.click(); closeRes();
  var info = G.info, n = G.n, next = n + 1;
  persist();
  var q = [];
  var go = function () {
    if (!q.length) { persist(); startLevel(next); return; }
    q.shift()(go);
  };
  if (info.jumpWin && !save.seen.j1) q.push(function (cb) { save.seen.j1 = 1; jumpscare(0.7, cb); });
  (info.after || []).forEach(function (a) {
    if (a === 'lb') q.push(function (cb) { showLeaderboard(1, cb); });
    if (a === 'lb2') q.push(function (cb) { showLeaderboard(2, cb); });
    if (a === 'rate' && !save.seen.rate) q.push(function (cb) { save.seen.rate = 1; showRating(cb); });
    if (a === 'offer' && !save.seen.offer) q.push(function (cb) { save.seen.offer = 1; showOffer(cb); });
    if (a === 'notif' && !save.seen.notif) q.push(function (cb) { save.seen.notif = 1; showNotifOffer(cb); });
    if (a === 'upd' && !save.seen.upd) q.push(function (cb) { save.seen.upd = 1; showUpdate(cb); });
    if (a === 'recruit') q.push(function (cb) { showAd('recruit', function () { takeClue('ANNUNCIO', cb); }); });
    if (a === 'voice') q.push(function (cb) { var L = ['Mi stai cercando, ' + P() + '.']; var b = battery(), dn = deviceName(); L.push('Sono le ' + hhmm() + '.' + (b ? '\nHai il ' + b + '% di batteria.' : '') + (dn ? '\nBel telefono, il tuo ' + dn + '.' : '')); L.push('Anch\'io, una volta, cercavo.', 'Poi ho capito che l\'unico modo per uscire è che qualcun altro entri.'); voice(L, cb); });
    if (a === 'accuse') q.push(function () { voice(['Si è fermato.', 'Hai abbastanza indizi per dire chi è?'], accusation); });
  });
  go();
}

var adTimer = null;
function showAd(kind, cb) {
  musicStop();
  var body = $('adBody'), close = $('adClose'), box = $('adBox');
  box.style.background = '#111';
  if (kind === 'recruit') {
    var tm = save.l1time ? String(save.l1time).replace('.', ',') : '4';
    body.innerHTML = '<div style="text-align:left;width:100%">Hai risolto il livello 1 in <b>' + tm + ' secondi</b>.<br>Non lo fa quasi nessuno.<br><br><span style="color:#ff6b6b;font-size:24px">Ci servi, ' + esc(P()) + '.</span></div>';
  } else {
    box.style.background = 'linear-gradient(180deg,#00b3ff,#42d66b)';
    body.innerHTML = '<div class="disp stroke" style="font-size:36px">FATTORIA FELICE</div><div style="font-size:54px">☀ ✿ ☀</div><div class="disp" style="font-size:20px;color:#fff">Coltiva, raccogli, sorridi!</div>';
  }
  var n = 4;
  close.textContent = 'Chiudi tra ' + n; close.disabled = true;
  ov('ad', true);
  clearInterval(adTimer);
  adTimer = setInterval(function () { n--; if (n <= 0) { clearInterval(adTimer); close.textContent = '✕ CHIUDI'; close.disabled = false; } else close.textContent = 'Chiudi tra ' + n; }, 1000);
  close.onclick = function () { if (close.disabled) return; SFX.click(); ov('ad', false); cb(); };
}

function showLeaderboard(v, cb) {
  musicStop();
  var deadNames = [], seen = {};
  for (var i = save.dead.length - 1; i >= 0; i--) { var nm = save.dead[i].name; if (!seen[nm] && nm !== P() && nm !== 'Tommaso') { seen[nm] = 1; deadNames.push(nm); } }
  var base = ['Giulia', 'Marco', 'Sara', 'Elena', 'Luca'];
  var names = deadNames.concat(base.filter(function (b) { return !seen[b]; })).slice(0, 4);
  var html = '<div class="sheet"><h2 class="disp stroke" style="font-size:30px">CLASSIFICA MONDIALE</h2>';
  if (v === 1) {
    html += '<div class="sub">Sei tra i migliori del mondo!</div>';
    html += '<div class="row"><span class="rk">#1</span>Tommaso<span class="sc">9999 · dal 2016</span></div>';
    html += '<div class="row me"><span class="rk">#2</span>' + esc(P()) + '<span class="sc">TOP 1%</span></div>';
    for (i = 0; i < 4; i++) html += '<div class="row"><span class="rk">#' + (i + 3) + '</span>' + esc(names[i]) + '<span class="sc">' + (8800 - i * 1270) + '</span></div>';
  } else {
    html += '<div class="sub" style="color:#c00">Aggiornata alle ' + new Date().toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }) + '</div>';
    html += '<div class="row"><span class="rk">#1</span>Tommaso<span class="sc">NON È MAI MORTO</span></div>';
    for (i = 0; i < 4; i++) html += '<div class="row gone"><span class="rk">#' + (i + 2) + '</span>' + esc(names[i]) + '<span class="sc">SCOMPARSO</span></div>';
    html += '<div class="row me"><span class="rk">#6</span>' + esc(P()) + '<span class="sc">IL PROSSIMO</span></div>';
  }
  html += '<button id="gOk" class="btn green cta disp" style="margin-top:6px">' + (v === 1 ? 'GRANDE!' : 'OK') + '</button></div>';
  sheet(html, function () {
    if (v === 2) SFX.glitch(); else SFX.win();
    $('gOk').onclick = function () { SFX.click(); closeSheet(); if (v === 1 && save.clues.indexOf('LB') < 0) takeClue('LB', cb); else cb(); };
  });
}
function showRating(cb) {
  musicStop();
  var html = '<div class="sheet" style="text-align:center"><h2 class="disp stroke" style="font-size:30px">TI PIACE IL GIOCO?</h2><div class="sub">Lascia 5 stelle!</div><div class="stars">';
  for (var i = 1; i <= 5; i++) html += '<button class="star" data-s="' + i + '" aria-label="' + i + ' stelle">★</button>';
  html += '</div></div>';
  sheet(html, function (g) {
    var bs = g.querySelectorAll('.star');
    for (var i = 0; i < bs.length; i++) bs[i].onclick = function () {
      var s = +this.getAttribute('data-s');
      for (var j = 0; j < bs.length; j++) bs[j].classList.toggle('on', j < s);
      SFX.click(); setTimeout(function () { showReviews(cb); }, 500);
    };
  });
}
function showReviews(cb) {
  var dn = save.dead.map(function (d) { return d.name; }).filter(function (n, i, a) { return a.indexOf(n) === i && n !== P() && n !== 'Tommaso'; });
  var who = dn.concat(['Sara', 'Marco', 'Giulia']).slice(0, 3).concat(['Tommaso']);
  var texts = [[1, 'fa caldo qui sotto'], [1, 'non riesco a uscire dal livello'], [1, 'perché mi hai lasciato lì'], [5, 'gioco perfetto. ' + P() + ' è bravissimo. Lo voglio.']];
  var html = '<div class="sheet"><h2 class="disp stroke" style="font-size:28px">GRAZIE!</h2><div class="sub">Ecco cosa dicono gli altri giocatori:</div>';
  for (var i = 0; i < 4; i++) {
    var st = ''; for (var k = 0; k < 5; k++) st += '<span style="color:' + (k < texts[i][0] ? '#f2a900' : '#ccc') + '">★</span>';
    html += '<div class="rev"><b>' + esc(who[i] || 'Anonimo') + '</b>' + st + ' ' + esc(texts[i][1]) + '</div>';
  }
  html += '<button id="gOk" class="btn green cta disp">CONTINUA</button></div>';
  sheet(html, function () { SFX.glitch(); $('gOk').onclick = function () { SFX.click(); closeSheet(); cb(); }; });
}
function showUpdate(cb) {
  musicStop();
  var html = '<div class="upd"><h3>Aggiornamento disponibile</h3><div style="color:#666;font-size:14px;margin-bottom:6px">Versione 1.0.1 · 2,4 MB</div><b>Novità</b><ul><li>Migliorate le prestazioni</li><li>Corretti alcuni bug</li><li>Elena non può più scrivere sui muri</li></ul><div class="bar"><div id="ubar"></div></div><div id="utxt" style="font-size:13px;color:#666;margin-top:6px">&nbsp;</div><button id="ubtn" class="ubtn">AGGIORNA</button></div>';
  sheet(html, function () {
    $('ubtn').onclick = function () {
      var b = this; b.disabled = true; b.textContent = 'Aggiornamento in corso...';
      var p = 0, bar = $('ubar'), tx = $('utxt');
      var iv = setInterval(function () {
        p += p < 60 ? 6 : p < 99 ? 3 : 0; if (p > 99) p = 99;
        bar.style.width = p + '%'; tx.textContent = p + '%';
        if (p === 99) {
          clearInterval(iv);
          setTimeout(function () { tx.textContent = 'Rimozione di: elena_messaggi.dat'; SFX.glitch(); document.body.classList.add('glitch'); }, 1400);
          setTimeout(function () { tx.textContent = 'Errore: file in uso'; }, 2600);
          setTimeout(function () { document.body.classList.remove('glitch'); bar.style.width = '100%'; tx.textContent = 'Completato'; b.textContent = 'APRI'; b.disabled = false; b.onclick = function () { closeSheet(); cb(); }; }, 3800);
        }
      }, 120);
    };
  });
}
function fakeCrash() {
  save.seen.crash = 1; persist();
  G.mode = 'paused'; musicStop(); G.glitchT = 0.7; SFX.glitch();
  if (NA) {
    window.__dlg = function (i) {
      var bo = $('blackout'); bo.textContent = ''; bo.classList.add('on'); SFX.glitch(); vib([0, 80, 40, 80]);
      setTimeout(function () { bo.textContent = i === 0 ? 'Non puoi chiudere.' : 'Grazie per aver aspettato, ' + P() + '.'; }, 1500);
      setTimeout(function () { bo.classList.remove('on'); jumpscare(0.35, function () { startLevel(G.n, true); $('whisper').textContent = 'non te ne andare'; }); }, 3400);
    };
    setTimeout(function () { nat('dialog', 'Solo l\'1% non risponde', 'Vuoi chiudere l\'app?', 'Chiudi app', 'Attendi'); }, 700);
    return;
  }
  setTimeout(function () {
    sheet('<div class="android"><h3>Solo l\'1% non risponde</h3><p>Vuoi chiudere l\'app?</p><div class="ab"><button id="cClose">Chiudi app</button><button id="cWait">Attendi</button></div></div>', function () {
      $('gen').classList.remove('dim');
      function go(msg) {
        closeSheet();
        var bo = $('blackout'); bo.textContent = ''; bo.classList.add('on'); SFX.glitch();
        setTimeout(function () { bo.textContent = msg; }, 1500);
        setTimeout(function () { bo.classList.remove('on'); jumpscare(0.35, function () { startLevel(G.n, true); $('whisper').textContent = 'non te ne andare'; }); }, 3400);
      }
      $('cClose').onclick = function () { go('Non puoi chiudere.'); };
      $('cWait').onclick = function () { go('Grazie per aver aspettato, ' + P() + '.'); };
    });
  }, 700);
}

// ---------- story text ----------
function typeLines(lines, done) {
  var el = $('storyText'); el.textContent = '';
  var li = 0, ci = 0;
  function tick() {
    if (li >= lines.length) { done(); return; }
    var L = lines[li];
    if (ci <= L.length) { el.textContent = lines.slice(0, li).join('\n\n') + (li ? '\n\n' : '') + L.slice(0, ci); ci++; if (ci % 3 === 0) tone(90 + Math.random() * 30, 0.03, 'square', 0.03); setTimeout(tick, 36); }
    else { li++; ci = 0; setTimeout(tick, 850); }
  }
  tick();
}
function voice(lines, cb) {
  musicStop(); droneStart(); SFX.glitch();
  ov('story', true); $('storyBtns').style.display = 'none';
  typeLines(lines, function () { setTimeout(function () { ov('story', false); droneStop(); cb(); }, 1200); });
}

// ---------- accusation & endings ----------
function accusation() {
  musicStop(); droneStart();
  var sus = [['Tommaso', 'il primo omino'], ['Elena', 'quella dei muri'], ['Spillo', 'la mascotte'], [P(), 'tu']];
  var html = '<div class="sheet"><h2 class="disp stroke" style="font-size:28px">CHI È IL COSTRUTTORE?</h2><div class="sub">Hai ' + save.clues.length + ' indizi. Puoi riguardarli.</div><button id="aNote" class="btn yellow disp" style="height:48px;font-size:18px;color:#2b145c">TACCUINO</button><div class="sus">';
  for (var i = 0; i < sus.length; i++) html += '<button data-i="' + i + '">' + esc(sus[i][0]) + '<br><span style="font-size:12px;color:#7b6ca8">' + esc(sus[i][1]) + '</span></button>';
  html += '</div></div>';
  sheet(html, function (g) {
    $('aNote').onclick = function () { SFX.click(); var keep = g.innerHTML; showNotebookThen(accusation); };
    var bs = g.querySelectorAll('.sus button');
    for (var i = 0; i < bs.length; i++) bs[i].onclick = function () { SFX.click(); motive(+this.getAttribute('data-i')); };
  });
}
function showNotebookThen(cb) {
  var html = '<div class="sheet"><h2 class="disp stroke" style="font-size:30px">TACCUINO</h2>';
  for (var i = 0; i < CLUE_ORDER.length; i++) { var id = CLUE_ORDER[i]; if (save.clues.indexOf(id) >= 0) html += '<div class="clue"><small>' + esc(CLUES[id].t.toUpperCase()) + '</small>' + esc(CLUES[id].x).replace(/\n/g, '<br>') + '</div>'; }
  html += '<button id="gOk" class="btn green cta disp">TORNA</button></div>';
  sheet(html, function () { $('gOk').onclick = function () { SFX.click(); cb(); }; });
}
function motive(who) {
  var mots = ['Vuole qualcuno che prenda il suo posto, per poter uscire', 'Si vuole vendicare di Elena', 'Lo pagano per i video delle morti'];
  var html = '<div class="sheet"><h2 class="disp stroke" style="font-size:28px">PERCHÉ LO FA?</h2><div class="mot">';
  for (var i = 0; i < mots.length; i++) html += '<button data-i="' + i + '">' + esc(mots[i]) + '</button>';
  html += '</div></div>';
  sheet(html, function (g) {
    var bs = g.querySelectorAll('.mot button');
    for (var i = 0; i < bs.length; i++) bs[i].onclick = function () { SFX.click(); closeSheet(); verdict(who, +this.getAttribute('data-i')); };
  });
}
function verdict(who, why) {
  if (who === 0 && why === 0) {
    voice(['Hai ragione.', 'Mi chiamo Tommaso. Ho vinto il test nel 2016.', 'Da allora costruisco stanze. Ogni anno mi metto nel primo livello e faccio la vittima.', 'Cerco l\'1%. Quello che non esita.', 'Adesso sono io nella stanza, ' + P() + '.\nDecidi tu.'], function () {
      G.special = 'final'; startLevel(12);
    });
  } else if (who === 3) {
    voice(['Tu?', 'Interessante. Forse hai ragione.', 'Forse lo diventerai.', 'Ma non ancora.'], wrongAccusation);
  } else {
    var w = ['Tommaso', 'Elena', 'Spillo'][who] || '';
    voice([who === 1 ? 'Elena ha provato ad avvisarti. Era una vittima, come gli altri.' : who === 2 ? 'Il costume era vuoto da anni. Non lo indossa nessuno.' : 'Il motivo è sbagliato.', 'Sbagliato, ' + P() + '.', 'Ora sei tu nella stanza.'], wrongAccusation);
  }
}
function wrongAccusation() {
  jumpscare(0.6, function () {
    var title = $('resTitle'), sm = $('resSmall'), btn = $('resBtn');
    $('resStars').style.display = 'none'; $('resShare').style.display = 'none';
    title.textContent = 'SBAGLIATO';
    sm.textContent = P() + ' non tornerà a casa.';
    var rc = $('resCv').getContext('2d'); rc.setTransform(1, 0, 0, 1, 0, 0); rc.clearRect(0, 0, 120, 140);
    drawHero(rc, 30, 40, 'headless', 0, P(), 0, 1.5, 3);
    btn.textContent = 'RIPROVA L\'ACCUSA'; btn.onclick = function () { SFX.click(); closeRes(); accusation(); };
    ov('res', true);
  });
}
function finalOutcome(st) {
  var killed = st === 'dead';
  save.ending = killed ? 'costruttore' : 'libero'; persist();
  var lines = killed
    ? ['Tommaso non urla.', 'Prima di sparire sorride:\n«Grazie. Finalmente.»', 'Le luci si accendono. Le stanze sono pulite, colorate, nuove.', 'Sul muro c\'è una scritta fresca:\n«COSTRUZIONI ' + P().charAt(0).toUpperCase() + '. — dal ' + new Date().getFullYear() + '»', 'Il 99% fallisce.\nTu no.\n\nFINALE: IL NUOVO COSTRUTTORE']
    : ['Le monete coprono Tommaso. È vivo.', 'Piange. «Nessuno l\'aveva mai fatto.»', 'Le stanze si spengono una alla volta.\nNei corridoi, gli omini si rialzano.', 'Elena è la prima a uscire. Ti saluta con la mano.', 'Solo l\'1% lo risolve.\nTu l\'hai risolto davvero.\n\nFINALE: L\'1%'];
  if (NA) { lines.push('Adesso guarda l\'icona del gioco, sul tuo telefono.'); }
  lines.push('Creato da AgonyApp');
  nat('torch', false); nat('brightness', -1);
  nat('scheduleNote', 9, 6 * 3600, killed ? 'Costruzioni ' + P().charAt(0).toUpperCase() + '.' : 'Elena', killed ? 'C\'è una stanza nuova da costruire.' : 'Grazie. Siamo tutti fuori.');
  musicStop(); droneStart();
  ov('story', true); $('storyBtns').style.display = 'none';
  typeLines(lines, function () {
    nat('setIcon', killed ? 'costruttore' : 'libero');
    var b = $('storyBtns'); b.style.display = 'flex';
    $('sA').textContent = 'NUOVA PARTITA'; $('sB').textContent = 'MENU';
    $('sA').onclick = function () { SFX.click(); ov('story', false); droneStop(); save = freshSave(save); save.ending = killed ? 'costruttore' : 'libero'; persist(); G.special = ''; startLevel(1); };
    $('sB').onclick = function () { SFX.click(); ov('story', false); droneStop(); G.special = ''; toTitle(); };
  });
}

// ---------- fake ad intro ----------
function drawHand(c, t) {
  var p = G.sim.pins[0], tx = (p.x + 6) * CELL, ty = (p.y + 1) * CELL;
  var u = Math.min(1, t / 1.6), e = 1 - Math.pow(1 - u, 3);
  var x = LW * 0.55 + (tx - LW * 0.55) * e, y = LH * 0.95 + (ty - LH * 0.95) * e;
  if (p.pulled) x -= Math.min(140, (t - 1.9) * 400);
  c.save(); c.translate(x, y); c.rotate(-0.35);
  c.fillStyle = '#fff'; c.strokeStyle = '#2b145c'; c.lineWidth = 3.5;
  rr(c, -9, -4, 18, 46, 9); c.fill(); c.stroke();
  rr(c, -24, 26, 48, 40, 16); c.fill(); c.stroke();
  c.restore();
}
function introCTA() {
  musicStop();
  save.seen.intro = 1; persist();
  sheet('<div class="sheet" style="text-align:center;align-items:center"><div class="sub" style="align-self:flex-end;font-size:11px">Annuncio</div><h2 class="disp stroke" style="font-size:40px">IL 99% FALLISCE!</h2><div class="sub" style="font-size:17px;color:#2b145c">Tu sei più furbo di così?</div><button id="ctaGo" class="btn green cta disp" style="animation:pulse2 .8s infinite">GIOCA ORA</button></div>', function () {
    $('ctaGo').onclick = function () {
      audioInit(); goFS(); SFX.click(); closeSheet(); G.special = '';
      ensureName(function () { startLevel(1); });
    };
  });
}

// ---------- fake offers ----------
function showOffer(cb) {
  musicStop();
  sheet('<div class="sheet" style="text-align:center;align-items:center;background:linear-gradient(180deg,#fff7c2,#ffe14d)"><h2 class="disp stroke" style="font-size:34px">OFFERTA SPECIALE!</h2><div class="disp" style="font-size:22px;color:#e8202a">PACCHETTO SALVA-OMINI</div><div style="font-weight:900;color:#2b145c">500 monete + nessuna morte per 24 ore</div><div><s style="color:#999;font-weight:900">€9,99</s> <b class="disp" style="font-size:34px;color:#2b145c">€0,99</b></div><button id="oBuy" class="btn green cta disp">COMPRA ORA</button><button id="oNo" style="background:none;border:none;color:#7b6ca8;font-weight:700;font-size:13px;min-height:44px">No grazie, lascio morire gli omini</button></div>', function () {
    $('oBuy').onclick = function () {
      SFX.click();
      var victim = NAMES[(save.dead.length * 5 + 3) % NAMES.length];
      sheet('<div class="sheet" style="text-align:center"><h2 class="disp stroke" style="font-size:30px">ACQUISTO RIUSCITO!</h2><div class="sub">+500 monete</div><div class="clue"><small>RICEVUTA</small>Prezzo pagato: 1 omino<br>(' + esc(victim) + ', 24 anni)</div><button id="gOk" class="btn green cta disp">GRAZIE!</button></div>', function () {
        save.coins += 500; save.dead.push({ name: victim, lvl: G.n, cause: 'venduto' }); persist(); $('coinN').textContent = save.coins; SFX.glitch();
        $('gOk').onclick = function () { SFX.click(); closeSheet(); cb(); };
      });
    };
    $('oNo').onclick = function () { SFX.click(); closeSheet(); cb(); };
  });
}
function showNotifOffer(cb) {
  musicStop();
  sheet('<div class="sheet" style="text-align:center;align-items:center"><h2 class="disp stroke" style="font-size:30px">MONETE GRATIS!</h2><div style="font-weight:900;color:#2b145c;font-size:17px">Attiva le notifiche e ricevi<br><span class="disp" style="font-size:30px;color:#e8202a">300 MONETE</span><br>subito!</div><button id="nYes" class="btn green cta disp">ATTIVA</button><button id="nNo" style="background:none;border:none;color:#7b6ca8;font-weight:700;font-size:13px;min-height:44px">Più tardi</button></div>', function () {
    var done = false;
    function finish(ok) { if (done) return; done = true; if (ok) { save.notif = true; save.coins += 300; $('coinN').textContent = save.coins; SFX.win(); } persist(); closeSheet(); cb(); }
    $('nYes').onclick = function () {
      SFX.click();
      if (NA) { window.__notifResult = function (g) { finish(!!g); }; nat('requestNotif'); setTimeout(function () { finish(true); }, 12000); }
      else { try { if (window.Notification && Notification.requestPermission) { Notification.requestPermission().then(function (r) { finish(r === 'granted' || true); }, function () { finish(true); }); return; } } catch (e) {} finish(true); }
    };
    $('nNo').onclick = function () { SFX.click(); finish(false); };
  });
}
function scheduleVoices() {
  if (!NA || !save.notif || save.ending || (save.level || 1) < 4) return;
  nat('cancelNotes');
  var dn = save.dead.map(function (d) { return d.name; }).filter(function (n) { return n !== P() && n !== 'Tommaso'; });
  var a = dn.length ? dn[dn.length - 1] : 'Sara', b = dn.length > 1 ? dn[dn.length - 2] : 'Marco';
  nat('scheduleNote', 1, 150, 'Tommaso', 'Dove sei andato, ' + P() + '? Il livello ' + save.level + ' ti aspetta.');
  nat('scheduleNote', 2, 3 * 3600, a, 'Fa ancora caldo qui sotto.');
  nat('scheduleNote', 3, 9 * 3600, b, 'Perché mi hai lasciato lì?');
  nat('scheduleNote', 4, 22 * 3600, 'Elena', 'Non finire il livello 10.');
}

// ---------- daily ----------
function startDaily() { G.special = 'daily'; startLevel(0); }
function shareDaily() {
  var d = new Date(), dd = ('0' + d.getDate()).slice(-2) + '/' + ('0' + (d.getMonth() + 1)).slice(-2);
  var sk = ''; for (var i = 1; i < G.attempt; i++) sk += '💀'; sk += '✅';
  var txt = 'SOLO L\'1% LO RISOLVE\nStanza del ' + dd + ': ' + sk + '\nRisolta al ' + G.attempt + '° tentativo. Tu ci riesci?';
  try { if (navigator.share) { navigator.share({ text: txt }).catch(function () {}); return; } } catch (e) {}
  try { navigator.clipboard.writeText(txt); $('resSmall').textContent = 'Copiato! Incollalo dove vuoi.'; } catch (e) { $('resSmall').textContent = txt; }
}

// ---------- buttons ----------
$('retry').onclick = function () { audioInit(); SFX.click(); if (G.mode === 'play' || G.mode === 'ending') { var alive = G.sim && G.sim.state !== 'dead'; G.mode = 'x'; closeRes(); startLevel(G.n, alive); } };
$('skip').onclick = function () {
  audioInit(); SFX.click();
  if (G.info && G.info.intro) { if (G.mode !== 'x') { G.mode = 'x'; introCTA(); } return; }
  if (G.mode !== 'play') return;
  if (G.info.skip && !G.special) {
    G.mode = 'x';
    save.dead.push({ name: G.name, lvl: G.n, cause: 'abbandonato' }); persist();
    showAd('skip', function () { startLevel(G.n + 1); });
    return;
  }
  showNotebook();
};
var prevMode = 'play';
function openPause() { if ($('pause').classList.contains('on') || G.mode === 'title') return; prevMode = G.mode; if (G.mode === 'play') G.mode = 'paused'; ov('pause', true); }
function closePause() { ov('pause', false); if (G.mode === 'paused') G.mode = prevMode; }
$('menuBtn').onclick = function () { audioInit(); SFX.click(); openPause(); };
$('pResume').onclick = function () { SFX.click(); closePause(); };
$('pSound').onclick = function () { save.sound = !save.sound; persist(); if (master) master.gain.value = save.sound ? 0.5 : 0; $('pSound').textContent = 'AUDIO: ' + (save.sound ? 'SÌ' : 'NO'); };
$('pFs').onclick = function () { goFS(); closePause(); };
$('pMenu').onclick = function () { SFX.click(); ov('pause', false); G.special = ''; toTitle(); };
$('pSound').textContent = 'AUDIO: ' + (save.sound ? 'SÌ' : 'NO');
try { history.pushState({ g: 1 }, ''); } catch (e) {}
function onBack() {
  if (G.info && G.info.intro) return;
  if ($('gen').classList.contains('on') || $('story').classList.contains('on') || $('jump').classList.contains('on')) return;
  if ($('pause').classList.contains('on')) closePause(); else openPause();
}
window.__onBack = onBack;
window.addEventListener('popstate', function () { try { history.pushState({ g: 1 }, ''); } catch (e) {} onBack(); });

// ---------- title ----------
function toTitle() {
  G.mode = 'title'; musicStop(); droneStop(); nat('torch', false); nat('brightness', -1);
  document.body.classList.remove('rot1', 'rot2', 'rot3', 'dark');
  if (save.level >= 7) document.body.classList.add('rot1');
  $('logo2').textContent = save.ending === 'costruttore' ? 'LO COSTRUISCE' : save.ending === 'libero' ? 'L\'HA RISOLTO' : 'LO RISOLVE';
  var dk = (function () { var d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); })();
  $('dailyBtn').textContent = save.daily[dk] ? 'STANZA DEL GIORNO ✓' : 'STANZA DEL GIORNO';
  $('contTxt').textContent = save.level > 1 ? 'Continua dal livello ' + save.level : '';
  $('resetBtn').style.display = save.level > 1 || save.dead.length || save.player ? 'block' : 'none';
  $('playBtn').textContent = save.level > 1 ? 'CONTINUA' : 'GIOCA';
  ov('title', true);
}
function drawTitleHero() {
  var c = $('titleCv').getContext('2d');
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 160, 200);
  var mood = save.ending ? 'stare' : save.level >= 7 ? 'stare' : (Math.sin(G.t * 1.3) > 0 ? 'happy' : 'scared');
  drawHero(c, 50, 50, mood, G.t, null, 0, 1.6, save.level >= 7 ? 2 : 0);
}
function ensureName(cb) {
  if (save.player) { cb(); return; }
  ov('nameOv', true);
  var inp = $('nameIn'); inp.value = '';
  setTimeout(function () { try { inp.focus(); } catch (e) {} }, 100);
  $('nameOk').onclick = function () {
    var v = inp.value.replace(/[^A-Za-zÀ-ÿ' ]/g, '').trim().slice(0, 12);
    if (!v) v = 'Anonimo';
    v = v.charAt(0).toUpperCase() + v.slice(1);
    save.player = v; persist(); SFX.click();
    try { inp.blur(); } catch (e) {}
    ov('nameOv', false); goFS(); cb();
  };
}
$('nameIn').addEventListener('keydown', function (e) { if (e.key === 'Enter') $('nameOk').click(); });
$('playBtn').onclick = function () {
  audioInit(); goFS(); SFX.click(); G.special = '';
  ensureName(function () { ov('title', false); setTimeout(function () { startLevel(Math.min(save.level || 1, STORY.length)); }, 60); });
};
$('dailyBtn').onclick = function () {
  audioInit(); goFS(); SFX.click();
  ensureName(function () { ov('title', false); setTimeout(startDaily, 60); });
};
$('resetBtn').onclick = function () {
  audioInit(); SFX.click();
  sheet('<div class="sheet" style="text-align:center"><h2 class="disp stroke" style="font-size:30px">RICOMINCIARE?</h2><div class="sub">Cancella tutti i progressi, il nome, gli indizi e i morti.</div><button id="rYes" class="btn red cta disp">SÌ, DA CAPO</button><button id="rNo" class="btn yellow cta disp" style="color:#2b145c">NO</button></div>', function () {
    $('rYes').onclick = function () {
      var snd = save.sound;
      save = freshSave(); save.sound = snd;
      try { localStorage.removeItem(SKEY); localStorage.removeItem('unopercento_v1'); } catch (e) {}
      nat('setIcon', 'default'); nat('cancelNotes');
      persist(); G.special = ''; closeSheet(); toTitle();
    };
    $('rNo').onclick = function () { SFX.click(); closeSheet(); };
  });
};

window.addEventListener('resize', function () { setTimeout(function () { resize(); updateHint(); }, 60); });
document.addEventListener('visibilitychange', function () {
  if (document.hidden) {
    if (AC) AC.suspend(); if (G.mode === 'play') openPause();
    scheduleVoices();
  } else { if (AC) AC.resume(); nat('cancelNotes'); }
});
document.addEventListener('contextmenu', function (e) { e.preventDefault(); });
document.addEventListener('dblclick', function (e) { e.preventDefault(); });
document.addEventListener('gesturestart', function (e) { e.preventDefault(); });
if (!NA && 'serviceWorker' in navigator && location.protocol === 'https:') {
  window.addEventListener('load', function () { try { navigator.serviceWorker.register('sw.js').catch(function () {}); } catch (e) {} });
}

if (!save.seen.intro) { G.special = 'intro'; ov('title', false); startLevel(1); } else toTitle();
requestAnimationFrame(frame);
})();
