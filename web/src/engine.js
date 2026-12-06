// ===== ENGINE: falling-sand sim =====
var GW = 90, GH = 150;
var T_E = 0, T_WALL = 1, T_PIN = 2, T_LAVA = 3, T_WATER = 4, T_COIN = 5, T_STONE = 6, T_SOLID = 7, T_GAS = 8;

function makeRng(seed) {
  var s = (seed >>> 0) || 123456789;
  return function () {
    s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

function Sim(def, seed) {
  this.def = def;
  this.rng = makeRng(seed || 1);
  var g = this.g = new Uint8Array(GW * GH);
  this.moved = new Uint8Array(GW * GH);
  var x, y;
  function rect(t, rx, ry, rw, rh, onlyEmpty) {
    for (y = ry; y < ry + rh; y++) for (x = rx; x < rx + rw; x++) {
      if (x < 0 || y < 0 || x >= GW || y >= GH) continue;
      var i = y * GW + x;
      if (onlyEmpty && g[i] !== T_E) continue;
      g[i] = t;
    }
  }
  rect(T_WALL, 0, 0, GW, 2); rect(T_WALL, 0, GH - 2, GW, 2);
  rect(T_WALL, 0, 0, 2, GH); rect(T_WALL, GW - 2, 0, 2, GH);
  var k;
  for (k = 0; k < def.walls.length; k++) { var w = def.walls[k]; rect(T_WALL, w[0], w[1], w[2], w[3]); }
  this.pins = [];
  for (k = 0; k < def.pins.length; k++) {
    var p = def.pins[k];
    this.pins.push({ id: p.id, x: p.x, y: p.y, w: p.w, h: p.h, knob: p.knob, pulled: false, anim: 0 });
    rect(T_PIN, p.x, p.y, p.w, p.h);
  }
  var hero = def.hero;
  this.hero = { x: hero.x, y: hero.y, w: hero.w, h: hero.h };
  rect(T_SOLID, hero.x, hero.y, hero.w, hero.h);
  this.enemies = [];
  var elist = def.enemies || (def.enemy ? [def.enemy] : []);
  for (k = 0; k < elist.length; k++) {
    var e = elist[k];
    this.enemies.push({ x: e.x, y: e.y, w: e.w, h: e.h, alive: true, idx: k });
    rect(T_SOLID, e.x, e.y, e.w, e.h);
  }
  this.enemy = this.enemies[0] || null;
  for (k = 0; k < def.fills.length; k++) { var f = def.fills[k]; rect(f[0], f[1], f[2], f[3], f[4], true); }
  var tc = 0;
  for (k = 0; k < g.length; k++) if (g[k] === T_COIN) tc++;
  this.totalCoins = tc;
  this.need = Math.max(1, Math.ceil(tc * (def.target || 0.3)));
  this.collected = 0;
  this.state = 'play';
  this.cause = '';
  this.quiet = 0;
  this.frame = 0;
  this.pinsLeft = this.pins.length;
  this.events = [];
}

Sim.prototype.pull = function (id) {
  for (var k = 0; k < this.pins.length; k++) {
    var p = this.pins[k];
    if (p.id === id && !p.pulled) {
      p.pulled = true;
      for (var y = p.y; y < p.y + p.h; y++) for (var x = p.x; x < p.x + p.w; x++) {
        var i = y * GW + x;
        if (this.g[i] === T_PIN) this.g[i] = T_E;
      }
      this.pinsLeft--;
      this.quiet = 0; this.dquiet = 0; this.sincePull = 0;
      return true;
    }
  }
  return false;
};

Sim.prototype.pinAt = function (cx, cy, margin) {
  var best = null, bd = 1e9;
  for (var k = 0; k < this.pins.length; k++) {
    var p = this.pins[k];
    if (p.pulled) continue;
    var dx = Math.max(p.x - cx, 0, cx - (p.x + p.w));
    var dy = Math.max(p.y - cy, 0, cy - (p.y + p.h));
    var d = Math.max(dx, dy);
    // knob area counts too
    var kx = p.knob === 'l' ? p.x - 3 : p.knob === 'r' ? p.x + p.w + 3 : p.x + p.w / 2;
    var ky = p.knob === 't' ? p.y - 3 : p.knob === 'b' ? p.y + p.h + 3 : p.y + p.h / 2;
    var kd = Math.hypot(kx - cx, ky - cy) - 6;
    d = Math.min(d, kd);
    if (d <= margin && d < bd) { bd = d; best = p; }
  }
  return best;
};

Sim.prototype.step = function () {
  if (this.state !== 'play') return;
  var g = this.g, mv = this.moved, rng = this.rng;
  mv.fill(0);
  var act = 0, react = 0, dang = 0, burn = 0;
  var fr = this.frame++;
  for (var y = GH - 3; y >= 2; y--) {
    var ltr = ((y + fr) & 1) === 0;
    for (var xi = 2; xi < GW - 2; xi++) {
      var x = ltr ? xi : GW - 1 - xi;
      var i = y * GW + x;
      var c = g[i];
      if (c < T_LAVA || c === T_SOLID || mv[i]) continue;
      var b = i + GW, d;
      if (c === T_WATER) {
        // reaction with lava
        var r = g[i - 1] === T_LAVA ? i - 1 : g[i + 1] === T_LAVA ? i + 1 : g[i - GW] === T_LAVA ? i - GW : g[b] === T_LAVA ? b : -1;
        if (r >= 0) { g[r] = rng() < 0.45 ? T_STONE : T_E; g[i] = T_E; mv[r] = 1; act++; react++; continue; }
        if (g[b] === T_E || g[b] === T_GAS) { g[i] = g[b]; g[b] = c; mv[b] = 1; mv[i] = 1; act++; continue; }
        d = rng() < 0.5 ? -1 : 1;
        if (g[b + d] === T_E && g[i + d] === T_E) { g[b + d] = c; g[i] = T_E; mv[b + d] = 1; act++; continue; }
        if (g[b - d] === T_E && g[i - d] === T_E) { g[b - d] = c; g[i] = T_E; mv[b - d] = 1; act++; continue; }
        var t = i, s;
        for (s = 1; s <= 3; s++) { if (g[i + d * s] === T_E) t = i + d * s; else break; }
        if (t === i) for (s = 1; s <= 3; s++) { if (g[i - d * s] === T_E) t = i - d * s; else break; }
        if (t !== i) { g[t] = c; g[i] = T_E; mv[t] = 1; }
      } else if (c === T_LAVA) {
        if (rng() < 0.45) continue;
        if (g[b] === T_GAS) { g[b] = T_E; burn++; }
        if (g[b] === T_E) { g[b] = c; g[i] = T_E; mv[b] = 1; act++; dang++; continue; }
        d = rng() < 0.5 ? -1 : 1;
        if (g[b + d] === T_E && g[i + d] === T_E) { g[b + d] = c; g[i] = T_E; mv[b + d] = 1; act++; dang++; continue; }
        if (g[b - d] === T_E && g[i - d] === T_E) { g[b - d] = c; g[i] = T_E; mv[b - d] = 1; act++; dang++; continue; }
        if (g[i + d] === T_E) { g[i + d] = c; g[i] = T_E; mv[i + d] = 1; }
        else if (g[i - d] === T_E) { g[i - d] = c; g[i] = T_E; mv[i - d] = 1; }
      } else if (c === T_GAS) {
        if (g[i - 1] === T_LAVA || g[i + 1] === T_LAVA || g[i - GW] === T_LAVA || g[b] === T_LAVA) { g[i] = T_E; burn++; act++; dang++; continue; }
        if (rng() < 0.0006) { g[i] = T_E; continue; }
        var a = i - GW;
        if (g[a] === T_E) { g[a] = c; g[i] = T_E; mv[a] = 1; continue; }
        d = rng() < 0.5 ? -1 : 1;
        if (g[a + d] === T_E && g[i + d] === T_E) { g[a + d] = c; g[i] = T_E; mv[a + d] = 1; continue; }
        if (g[a - d] === T_E && g[i - d] === T_E) { g[a - d] = c; g[i] = T_E; mv[a - d] = 1; continue; }
        if (rng() < 0.6) { if (g[i + d] === T_E) { g[i + d] = c; g[i] = T_E; mv[i + d] = 1; } else if (g[i - d] === T_E) { g[i - d] = c; g[i] = T_E; mv[i - d] = 1; } }
      } else { // COIN or STONE: heavy granular, sinks in liquids
        var bt = g[b];
        if (bt === T_E || bt === T_WATER || bt === T_LAVA || bt === T_GAS) { g[i] = bt; g[b] = c; mv[b] = 1; mv[i] = 1; act++; continue; }
        d = rng() < 0.5 ? -1 : 1;
        var ok = false;
        for (var z = 0; z < 2 && !ok; z++) {
          var dd = z ? -d : d, tg = b + dd, tt = g[tg], st = g[i + dd];
          if ((tt === T_E || tt === T_WATER || tt === T_LAVA || tt === T_GAS) && (st === T_E || st === T_WATER || st === T_LAVA || st === T_GAS)) {
            g[i] = tt; g[tg] = c; mv[tg] = 1; mv[i] = 1; act++; ok = true;
          }
        }
        if (ok) continue;
        if (c === T_COIN && rng() < 0.5) {
          var sd = g[i + d];
          if (sd === T_E || sd === T_WATER) { g[i] = sd; g[i + d] = c; mv[i + d] = 1; mv[i] = 1; }
        }
      }
    }
  }
  if (react) { dang += react; this.events.push({ t: 'sizzle', n: react }); }
  if (burn) this.events.push({ t: 'burn', n: burn });
  // hero ring
  var h = this.hero, col = 0, x2, y2, j;
  for (y2 = h.y - 1; y2 <= h.y + h.h; y2++) for (x2 = h.x - 1; x2 <= h.x + h.w; x2++) {
    if (y2 > h.y - 1 && y2 < h.y + h.h && x2 > h.x - 1 && x2 < h.x + h.w) continue;
    j = y2 * GW + x2;
    if (g[j] === T_LAVA) { this.state = 'dead'; this.cause = 'lava'; this.events.push({ t: 'dead', cause: 'lava' }); return; }
    if (g[j] === T_GAS) { this.state = 'dead'; this.cause = 'gas'; this.events.push({ t: 'dead', cause: 'gas' }); return; }
    if (g[j] === T_COIN) { g[j] = T_E; col++; }
  }
  if (col) { this.collected += col; this.events.push({ t: 'coin', n: col }); }
  var enemyOk = true;
  for (var ei = 0; ei < this.enemies.length; ei++) {
    var e = this.enemies[ei];
    if (!e.alive) continue;
    var kill = '';
    for (y2 = e.y - 1; y2 <= e.y + e.h && !kill; y2++) for (x2 = e.x - 1; x2 <= e.x + e.w; x2++) {
      if (y2 > e.y - 1 && y2 < e.y + e.h && x2 > e.x - 1 && x2 < e.x + e.w) continue;
      j = y2 * GW + x2;
      if (g[j] === T_LAVA) { kill = 'lava'; break; }
      if (g[j] === T_GAS) { kill = 'gas'; break; }
      if (g[j] === T_STONE && y2 === e.y - 1) { kill = 'stone'; break; }
    }
    if (kill) {
      e.alive = false;
      for (y2 = e.y; y2 < e.y + e.h; y2++) for (x2 = e.x; x2 < e.x + e.w; x2++) g[y2 * GW + x2] = T_E;
      this.events.push({ t: 'enemyDead', cause: kill, e: e });
      act++;
    } else if (this.pathOpen(e)) {
      this.state = 'dead'; this.cause = 'enemy'; this.attacker = e;
      this.events.push({ t: 'dead', cause: 'enemy', e: e });
      return;
    } else enemyOk = false;
  }
  if (act) this.quiet = 0; else this.quiet++;
  if (dang) this.dquiet = 0; else this.dquiet = (this.dquiet || 0) + 1;
  this.sincePull = (this.sincePull || 0) + 1;
  if (this.collected >= this.need && enemyOk && this.dquiet >= 45) {
    this.state = 'win'; this.events.push({ t: 'win' }); return;
  }
  if (this.pinsLeft === 0 && (this.quiet >= 110 || this.sincePull > 1500)) {
    this.state = 'fail'; this.cause = (this.collected < this.need) ? 'coins' : 'enemy';
    this.events.push({ t: 'fail' });
  }
};

Sim.prototype.pathOpen = function (e) {
  var h = this.hero, g = this.g;
  if (e.y + e.h < h.y + 4 || e.y > h.y + h.h) return false;
  var x0, x1;
  if (e.x + e.w <= h.x) { x0 = e.x + e.w; x1 = h.x - 1; } else { x0 = h.x + h.w; x1 = e.x - 1; }
  var rows = [e.y + e.h - 2, e.y + (e.h >> 1)];
  for (var r = 0; r < 2; r++) {
    var yy = rows[r];
    for (var x = x0; x <= x1; x++) {
      var t = g[yy * GW + x];
      if (t === T_WALL || t === T_PIN || t === T_STONE || t === T_SOLID) return false;
    }
  }
  return true;
};

// headless solver check: returns final state
function simulate(def, moves, seed, maxFrames) {
  var s = new Sim(def, seed);
  var mi = 0, f = 0, max = maxFrames || 4000;
  while (s.state === 'play' && f < max) {
    if (mi < moves.length && (f === 0 || s.quiet >= 50)) { s.pull(moves[mi++]); }
    s.step(); f++;
    if (mi >= moves.length && s.pinsLeft > 0 && s.quiet >= 200) break;
  }
  return { state: s.state, cause: s.cause, collected: s.collected, need: s.need, frames: f };
}
