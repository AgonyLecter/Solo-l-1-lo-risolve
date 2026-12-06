// ===== LEVEL TEMPLATES =====
function LB(mirror) {
  var d = { walls: [], pins: [], fills: [], hero: null, enemies: [], target: 0.3 };
  function mx(x, w) { return mirror ? GW - x - w : x; }
  function mk(k) { if (!mirror) return k; return k === 'l' ? 'r' : k === 'r' ? 'l' : k; }
  return {
    d: d,
    wall: function (x, y, w, h) { d.walls.push([mx(x, w), y, w, h]); },
    pin: function (id, x, y, w, h, knob) { d.pins.push({ id: id, x: mx(x, w), y: y, w: w, h: h, knob: mk(knob) }); },
    fill: function (t, x, y, w, h) { d.fills.push([t, mx(x, w), y, w, h]); },
    hero: function (x) { d.hero = { x: mx(x, 10), y: 130, w: 10, h: 18 }; },
    enemy: function (x, y) { d.enemies.push({ x: mx(x, 12), y: y || 134, w: 12, h: 14 }); }
  };
}
function ri(rng, a, b) { return a + Math.floor(rng() * (b - a + 1)); }

var TEMPLATES = {
  // coins vs lava
  scelta: function (rng, m) {
    var b = LB(m);
    b.wall(44, 2, 2, 60);
    var y0 = ri(rng, 24, 32); b.fill(T_LAVA, 2, y0, 42, 58 - y0);
    b.pin('A', 2, 58, 42, 3, 'l');
    var y1 = ri(rng, 30, 38); b.fill(T_COIN, 46, y1, 42, 58 - y1);
    b.pin('B', 46, 58, 42, 3, 'r');
    b.hero(ri(rng, 52, 74));
    b.d.target = 0.25;
    return { def: b.d, sol: ['B'], wrong: [['A']] };
  },
  // coins / water / lava stack
  pila: function (rng, m) {
    var b = LB(m);
    b.wall(22, 2, 2, 96); b.wall(54, 2, 2, 96);
    b.fill(T_COIN, 24, 4, 30, 20);
    b.pin('C', 24, 24, 30, 3, 'l');
    var lt = ri(rng, 12, 15);
    b.fill(T_WATER, 24, 27, 30, 26);
    b.pin('B', 24, 53, 30, 3, 'r');
    b.fill(T_LAVA, 24, 70 - lt, 30, lt);
    b.pin('A', 24, 70, 30, 3, 'l');
    b.hero(ri(rng, 68, 76));
    b.d.target = 0.15;
    return { def: b.d, sol: ['B', 'A', 'C'], wrong: [['A'], ['C', 'A']] };
  },
  // enemy + lava, vertical pin
  mostro: function (rng, m) {
    var b = LB(m);
    b.wall(44, 2, 2, 98);
    b.pin('D', 44, 100, 2, 48, 't');
    var y0 = ri(rng, 26, 34); b.fill(T_LAVA, 2, y0, 42, 58 - y0);
    b.pin('A', 2, 58, 42, 3, 'l');
    var y1 = ri(rng, 30, 38); b.fill(T_COIN, 46, y1, 42, 58 - y1);
    b.pin('B', 46, 58, 42, 3, 'r');
    b.enemy(ri(rng, 10, 24));
    b.hero(ri(rng, 56, 74));
    b.d.target = 0.25;
    return { def: b.d, sol: ['A', 'B'], wrong: [['D'], ['B', 'D']] };
  },
  // three chambers, enemy behind low wall
  tre: function (rng, m) {
    var b = LB(m);
    b.wall(28, 2, 2, 59); b.wall(60, 2, 2, 59);
    var y0 = ri(rng, 40, 44); b.fill(T_LAVA, 2, y0, 26, 58 - y0);
    b.pin('L', 2, 58, 26, 3, 'l');
    var y1 = ri(rng, 28, 34); b.fill(T_COIN, 30, y1, 30, 58 - y1);
    b.pin('C', 30, 58, 30, 3, 'b');
    var y2 = ri(rng, 36, 42); b.fill(T_LAVA, 62, y2, 26, 58 - y2);
    b.pin('R', 62, 58, 26, 3, 'r');
    b.wall(28, 61, 2, 87);
    b.enemy(ri(rng, 6, 12));
    b.hero(ri(rng, 38, 44));
    b.d.target = 0.25;
    return { def: b.d, sol: ['L', 'C'], wrong: [['R']] };
  },
  // water runs on a shelf into the lava basin
  cascata: function (rng, m) {
    var b = LB(m);
    b.wall(38, 2, 2, 32); b.wall(62, 2, 2, 32);
    b.fill(T_COIN, 2, 6, 36, 25);
    b.pin('C', 2, 31, 36, 3, 'l');
    b.fill(T_WATER, 64, 4, 24, 27);
    b.pin('W', 64, 31, 24, 3, 'r');
    b.wall(40, 50, 48, 2);
    b.wall(18, 40, 2, 44);
    b.wall(61, 52, 2, 32);
    var lt = ri(rng, 10, 13);
    b.fill(T_LAVA, 20, 81 - lt, 41, lt);
    b.pin('A', 20, 81, 41, 3, 'b');
    b.hero(ri(rng, 4, 7));
    b.d.target = 0.2;
    return { def: b.d, sol: ['W', 'A', 'C'], wrong: [['A'], ['C', 'A']] };
  },
  // rocks crush the monster
  frana: function (rng, m) {
    var b = LB(m);
    b.wall(44, 2, 2, 98);
    b.pin('D', 44, 100, 2, 48, 't');
    var y0 = ri(rng, 22, 30); b.fill(T_STONE, 2, y0, 42, 58 - y0);
    b.pin('S', 2, 58, 42, 3, 'l');
    var y1 = ri(rng, 30, 38); b.fill(T_COIN, 46, y1, 42, 58 - y1);
    b.pin('B', 46, 58, 42, 3, 'r');
    b.enemy(ri(rng, 12, 24));
    b.hero(ri(rng, 56, 74));
    b.d.target = 0.25;
    return { def: b.d, sol: ['S', 'B'], wrong: [['D'], ['B', 'D']] };
  },
  // poison gas kills the monster on the shelf
  veleno: function (rng, m) {
    var b = LB(m);
    b.wall(44, 2, 2, 146);
    b.wall(2, 30, 42, 2);
    b.wall(2, 60, 22, 2);
    b.pin('G', 24, 60, 20, 2, 'b');
    b.enemy(ri(rng, 6, 20), 46);
    b.fill(T_GAS, 2, ri(rng, 80, 86), 42, 68);
    b.wall(66, 2, 2, 59);
    var y1 = ri(rng, 26, 34); b.fill(T_COIN, 46, y1, 20, 58 - y1);
    b.pin('B', 46, 58, 20, 3, 'l');
    var y2 = ri(rng, 34, 40); b.fill(T_LAVA, 68, y2, 20, 58 - y2);
    b.pin('X', 68, 58, 20, 3, 'r');
    b.hero(ri(rng, 49, 54));
    b.d.target = 0.25;
    return { def: b.d, sol: ['G', 'B'], wrong: [['X']] };
  },
  // two monsters, three chambers
  gemelli: function (rng, m) {
    var b = LB(m);
    b.wall(28, 2, 2, 98); b.wall(60, 2, 2, 98);
    b.pin('P', 28, 100, 2, 48, 't'); b.pin('Q', 60, 100, 2, 48, 't');
    var y0 = ri(rng, 38, 44); b.fill(T_LAVA, 2, y0, 26, 58 - y0);
    b.pin('L', 2, 58, 26, 3, 'l');
    var y1 = ri(rng, 26, 32); b.fill(T_COIN, 30, y1, 30, 58 - y1);
    b.pin('C', 30, 58, 30, 3, 'b');
    var y2 = ri(rng, 38, 44); b.fill(T_LAVA, 62, y2, 26, 58 - y2);
    b.pin('R', 62, 58, 26, 3, 'r');
    b.enemy(ri(rng, 6, 12)); b.enemy(ri(rng, 68, 72));
    b.hero(ri(rng, 38, 42));
    b.d.target = 0.25;
    return { def: b.d, sol: ['L', 'R', 'C'], wrong: [['P'], ['Q']] };
  },
  // lava pool behind a dam: water first, then coins overflow
  diga: function (rng, m) {
    var b = LB(m);
    b.wall(25, 2, 2, 62);
    b.fill(T_COIN, 2, ri(rng, 18, 22), 23, 44);
    b.pin('C', 2, 61, 23, 3, 'l');
    b.fill(T_WATER, 27, ri(rng, 16, 20), 23, 45);
    b.pin('W', 27, 61, 23, 3, 'b');
    b.wall(50, 2, 2, 62);
    b.wall(50, 136, 2, 12);
    b.fill(T_LAVA, 2, 140, 48, 8);
    b.hero(ri(rng, 64, 74));
    b.d.target = 0.08;
    return { def: b.d, sol: ['W', 'C'], wrong: [['C']] };
  },
  // vent the gas up the chimney before opening the door
  camino: function (rng, m) {
    var b = LB(m);
    b.wall(22, 2, 2, 86);
    b.pin('C', 24, 88, 20, 2, 'b');
    b.pin('T', 2, 88, 20, 2, 'l');
    b.wall(44, 2, 2, 98);
    b.pin('V', 44, 100, 2, 48, 't');
    b.fill(T_GAS, 2, 90, 42, 58);
    b.fill(T_COIN, 24, ri(rng, 50, 56), 20, 38);
    b.wall(46, 98, 42, 2);
    b.wall(66, 100, 2, 48);
    b.hero(ri(rng, 47, 52));
    b.d.target = 0.1;
    return { def: b.d, sol: ['T', 'C', 'V'], wrong: [['V']] };
  },
  // read the layers: which chamber is safe?
  strati: function (rng, m) {
    var b = LB(m);
    b.wall(28, 2, 2, 60); b.wall(60, 2, 2, 60);
    b.fill(T_COIN, 2, 14, 26, 22); b.fill(T_LAVA, 2, 36, 26, 22);
    b.pin('L', 2, 58, 26, 3, 'l');
    b.fill(T_COIN, 30, 14, 30, 22); b.fill(T_WATER, 30, 36, 30, 22);
    b.pin('M', 30, 58, 30, 3, 'b');
    b.fill(T_LAVA, 62, 14, 26, 20); b.fill(T_COIN, 62, 34, 26, 24);
    b.pin('R', 62, 58, 26, 3, 'r');
    b.hero(ri(rng, 38, 44));
    b.d.target = 0.15;
    return { def: b.d, sol: ['M'], wrong: [['L'], ['R']] };
  }
};
var TEMPLATE_NAMES = ['scelta', 'pila', 'mostro', 'tre', 'cascata', 'frana', 'veleno', 'gemelli', 'diga', 'camino', 'strati'];

function buildLevel(tname, seed, mirror) {
  var rng = makeRng(seed);
  var r = TEMPLATES[tname](rng, mirror);
  r.tname = tname; r.seed = seed; r.mirror = mirror;
  return r;
}

function verifyLevel(L) {
  var ok = simulate(L.def, L.sol, L.seed + 7);
  if (ok.state !== 'win') return false;
  for (var k = 0; k < L.wrong.length; k++) {
    var w = simulate(L.def, L.wrong[k], L.seed + 11);
    if (w.state === 'win') return false;
  }
  return true;
}

// endless: random template, validated
function genLevel(n, baseSeed) {
  for (var tries = 0; tries < 30; tries++) {
    var rng = makeRng(baseSeed * 7919 + n * 104729 + tries * 31);
    var tn = TEMPLATE_NAMES[Math.floor(rng() * TEMPLATE_NAMES.length)];
    var L = buildLevel(tn, Math.floor(rng() * 1e9), rng() < 0.5);
    if (verifyLevel(L)) return L;
  }
  return buildLevel('scelta', n, n % 2 === 1);
}
