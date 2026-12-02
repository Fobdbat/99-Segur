/* «99% segur» (U.P) — joc musical
   La portada pren vida: 99 NO i un cor en una graella de 10 × 10. El noi de baix dispara al ritme
   (158 BPM), cada NO trencat treu un 1 %, i el cor creix quan té lloc. El cor batega a 79 BPM
   i s'accelera als «potser».
   © EMS – www.europemultimediaservice.com */
'use strict';
(function () {
const N = window.NIVELL, C = window.NUCLI, P = C.P;

/* ---------------- configuració ---------------- */
const LINKS = { spotify: 'https://open.spotify.com/track/2YFloDbqb36yzSThlV9doi', youtube: 'https://youtu.be/MBcqofbBYkM' };   // enllaços de la pantalla final (buits = no surten)
C.init({ mp3: '99-segur.mp3', bytes: 7605265, refFirst: N.refFirst, key: 'segur99' });

const BEAT = 60 / N.bpm, T0 = N.t0, BAR = 4 * BEAT;
const COLS = 10, ROWS = 18, PROW = 17, DANGER = 16, FY0 = 2;
const WIN = { perf: 0.065, be: 0.13 };
// vida de cada NO: un tret «bé» en treu 1, un de perfecte en treu 3 (la precisió compta molt)
const HP = { no: 6, back: 3, alarm: 6, humor: 3, rao: 3, tel: 3, auri: 8, cas: 6, audio: 12 };
const DMG = { be: 1, perf: 3 };
const INK = '#e9e3d3', DIM = '#8f8a7e', RED = '#c8231a', RED2 = '#ff4a3a', BG = '#0b0b09', LINE = '#3a3833';
const FONT = "'VT323', ui-monospace, monospace";
const beatT = k => T0 + k * BEAT, beatAt = t => (t - T0) / BEAT, barT = b => T0 + (b - 1) * BAR;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, u) => a + (b - a) * u;
const ease = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
function mulberry(s) { return function () { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* ---------------- temps dels versos i esdeveniments ---------------- */
let lineT = N.linies.slice();
const TAGS = N.tags;
let LYR = [];                    // text de la lletra (lletra.txt)
const RECORDS = {
  llit: 'EL TEU COS ADORMIT', sol: 'POSTA DE SOL AL TRABUCADOR', baf: 'EL TEU COS ENTRE EL BAF', pell: 'PELL AMB PELL',
  ma: "M'AGAFES SUAU DE LA MÀ", despertar: 'EL MEU MAL DESPERTAR', cafe: 'EL PRIMER CAFÈ DEL DIA', riure: 'RIUS DE LES MEVES TONTERIES',
  colors: 'COLORS EN UN DIA GRIS', pit: 'EL CAP AL MEU PIT'
};
const TINTS = { llit: '#1d2b5a', sol: '#d9682a', pell: '#c2526b', ma: '#c8231a', despertar: '#e9d9a6', cafe: '#7a4a2a', riure: '#f2c84b', colors: '#3fa7d6', pit: '#c8231a' };
const BRIDGE = ['despertar', 'cafe', 'riure', 'colors', 'pit'];
const CP_LINES = N.seccions.map(s => s[0]).filter(i => i < 63);
let EV = [], CPT = [], T_FI = 0;
const lineEnd = i => i + 1 < lineT.length ? lineT[i + 1] : lineT[i] + 2 * BAR;

function buildEvents() {
  EV = []; let chorus = -1;
  const add = (t, o) => EV.push(Object.assign({ t }, o));
  for (let i = 0; i < TAGS.length; i++) {
    const tag = TAGS[i], t = lineT[i];
    if (!tag) continue;
    if (tag === 'segur' && (i === 0 || TAGS[i - 1] !== 'onada' && TAGS[i - 1] !== 'segur')) chorus++;
    const [kind, arg] = tag.split(':');
    switch (kind) {
      case 'verb': add(t + 2 * BEAT, { ty: 'bomb', k: 'no' }); add(t + 4 * BEAT, { ty: 'bomb', k: 'no' }); break;
      case 'despertador': add(t, { ty: 'spec', sp: 'alarm', n: 2, msg: 'DESPERTADORS' }); break;
      case 'llencol': add(t, { ty: 'sheet' }); break;
      case 'humor': add(t, { ty: 'spec', sp: 'humor', n: 3, msg: 'NOMÉS QUAN RIU' }); break;
      case 'rao': add(t, { ty: 'spec', sp: 'rao', n: 2, msg: 'TÉ RAÓ: NOMÉS TRETS PERFECTES' }); break;
      case 'perdo': add(t + BEAT, { ty: 'perdo' }); break;
      case 'trucada': add(t, { ty: 'spec', sp: 'tel', n: 3, msg: "S'ESQUIVEN" }); break;
      case 'audio': add(t, { ty: 'audio' }); break;
      case 'armaris': case 'roba': for (const b of [1, 3, 5]) add(t + b * BEAT, { ty: 'bomb', k: 'roba' }); break;
      case 'auriculars': add(t, { ty: 'spec', sp: 'auri', n: 3, msg: 'NO ESCOLTEN' }); break;
      case 'notes': for (const b of [0, 2, 4, 6]) add(t + b * BEAT, { ty: 'bomb', k: 'nota' }); break;
      case 'tard': for (const b of [1.5, 3.5, 5.5]) add(t + b * BEAT, { ty: 'bomb', k: 'tard' }); break;
      case 'casset': add(t, { ty: 'spec', sp: 'cas', n: 2, msg: 'MAL GUST MUSICAL' }); break;
      case 'potser': {
        let j = i + 2; while (j < TAGS.length && TAGS[j] === '') j++;
        let until = j < lineT.length ? lineT[j] : lineT[i] + 4 * BAR;
        add(t, { ty: 'potser', until }); break;
      }
      case 'record': add(t, { ty: 'record', key: arg, bridge: BRIDGE.includes(arg) }); if (arg === 'baf') add(t, { ty: 'fog', until: lineEnd(i + 1) + BAR }); break;
      case 'segur': add(t, { ty: 'segur' }); add(t + 2 * BEAT, { ty: 'bomb', k: 'no' }); break;
      case 'onada': { const n = 2 + Math.max(0, chorus); for (let b = 0; b < n; b++) add(t + b * 2 * BEAT, { ty: 'bomb', k: 'no' }); break; }
      case 'dubte': add(t, { ty: 'dubte' }); break;
      case 'batec': add(t + 2 * BEAT, { ty: 'batec' }); break;
      case 'pont': add(t, { ty: 'pont' }); add(t, { ty: 'potser', until: lineT[54] }); break;   // al pont el cor va accelerat fins a la tornada
      case 'final': add(t, { ty: 'calma' }); break;
    }
  }
  for (const b of N.baixades) add(barT(b), { ty: 'baixa', bar: b });
  EV.sort((a, b) => a.t - b.t || (a.ty === 'baixa' ? -1 : 1));
  CPT = [0].concat(CP_LINES.filter(i => i > 0).map(i => lineT[i]));
  T_FI = Math.max(lineT[64] + 2 * BAR, N.dur - 8);
}

/* ---------------- estat ---------------- */
const G = {
  state: 'load', auto: P.demo, showLyr: C.store.get('segur99.lyr', true),
  t: 0, grid: [], groups: {}, gid: 0, heart: { r: 5, c: 4, n: 1 }, fy: FY0, fyAnim: FY0,
  col: 4, px: 4, bombs: [], recs: [], gags: [], shots: [], parts: [], texts: [],
  sheet: null, evI: 0, lastBeat: -1, usedBeat: -9e9, stunUntil: -9, potserUntil: -9, fogUntil: -9,
  tint: null, color: 0, calm: false, helpCp: -1,
  cp: 0, cpNext: 1, snaps: [], fails: 0, attempts: 1, holdUntil: -9,
  stats: { me: 0, heart: 0, shots: 0, perf: 0, streak: 0, best: 0 },
  potserFrom: -9, pulses: [], ecg: [], beatFlash: 0, fogFrom: -9, heartStops: false, segurFlash: -9, warn: false, ending: false, endT: 0, finalPct: 99,
  banner: null, rng: mulberry(99), judge: null, armsUp: -9, hurt: -9, shake: 0
};
const cellAt = (r, c) => G.grid[r * 10 + c];
const inHeart = (r, c) => { const h = G.heart; return r >= h.r && r < h.r + h.n && c >= h.c && c < h.c + h.n; };
const countNO = () => { let n = 0; for (const x of G.grid) if (x) n++; return n; };

function resetGame() {
  G.grid = new Array(100).fill(null);
  for (let r = 0; r < 10; r++) for (let c = 0; c < 10; c++) if (!(r === 5 && c === 4)) G.grid[r * 10 + c] = { k: 'no', hp: HP.no };
  Object.assign(G, { groups: {}, gid: 0, heart: { r: 5, c: 4, n: 1 }, fy: FY0, fyAnim: FY0, col: 4, px: 4, bombs: [], recs: [], gags: [], shots: [], parts: [], texts: [],
    sheet: null, evI: 0, lastBeat: Math.floor(beatAt(0)) - 1, usedBeat: -9e9, stunUntil: -9, potserFrom: -9, potserUntil: -9, fogUntil: -9, tint: null, color: 0, calm: false, helpCp: -1,
    cp: 0, cpNext: 1, snaps: [], fails: 0, attempts: 1, holdUntil: -9, pulses: [], ecg: [], segurFlash: -9, warn: false, ending: false, endT: 0, banner: null, heartStops: false, fogFrom: -9,
    rng: mulberry(99), judge: null, armsUp: -9, hurt: -9, shake: 0 });
  G.stats = { me: 0, heart: 0, shots: 0, perf: 0, streak: 0, best: 0 };
}
function snapshot(i) {
  G.snaps[i] = JSON.parse(JSON.stringify({ grid: G.grid, groups: G.groups, gid: G.gid, heart: G.heart, fy: G.fy, sheet: G.sheet, color: G.color, calm: G.calm, stats: G.stats }));
}
function restore(i) {
  const s = JSON.parse(JSON.stringify(G.snaps[i]));
  Object.assign(G, s);
  G.fyAnim = G.fy; G.ecg = []; G.pulses = []; G.bombs = []; G.recs = []; G.gags = []; G.shots = []; G.parts = []; G.texts = [];
  const cpT = CPT[i]; G.cp = i; G.cpNext = i + 1;
  G.evI = EV.findIndex(e => e.t >= cpT); if (G.evI < 0) G.evI = EV.length;
  G.lastBeat = Math.ceil(beatAt(cpT) - 1e-6) - 1; G.usedBeat = -9e9; G.stunUntil = -9; G.potserFrom = -9; G.potserUntil = -9; G.fogUntil = -9; G.tint = null;
  G.holdUntil = cpT; G.warn = false; G.banner = null; G.rng = mulberry(99 + i * 7 + G.fails * 131);
  G.state = 'play'; G.t = cpT;
  C.play(Math.max(0, cpT - 2 * BAR));
}

/* ---------------- el cor ---------------- */
function heartFieldBottom(h) { return G.fy + h.r + h.n - 1; }
function tryGrow() {
  const h = G.heart; if (h.n >= 10) return false;
  const n = h.n + 1; let best = null;
  for (const [nr, nc] of [[h.r, h.c], [h.r, h.c - 1], [h.r - 1, h.c], [h.r - 1, h.c - 1]]) {
    if (nr < 0 || nc < 0 || nr + n > 10 || nc + n > 10) continue;
    if (G.fy + nr + n - 1 > DANGER - 1) continue;
    let ok = true;
    for (let r = nr; r < nr + n && ok; r++) for (let c = nc; c < nc + n; c++) if (!inHeart(r, c) && cellAt(r, c)) { ok = false; break; }
    if (!ok) continue;
    const sc = (nr === h.r ? 0 : 10) + Math.abs(nc + n / 2 - 5);
    if (!best || sc < best.sc) best = { nr, nc, sc };
  }
  if (!best) return false;
  Object.assign(h, { r: best.nr, c: best.nc, n });
  G.pulses.push({ t: G.t, big: true });
  addText(heartTop(), 'EL COR CREIX', INK, 1.1, true);
  C.blip(110, 0.25, 0.12, 'sine');
  return true;
}
// batec fort: trenca fins a 3 NO que toquen el cor (primer els de sobre) i intenta créixer
function strongBeat(label) {
  const h = G.heart, cand = [];
  for (let c = h.c; c < h.c + h.n; c++) { if (h.r - 1 >= 0 && cellAt(h.r - 1, c)) cand.push([h.r - 1, c, 0]); }
  for (let r = h.r; r < h.r + h.n; r++) { if (h.c - 1 >= 0 && cellAt(r, h.c - 1)) cand.push([r, h.c - 1, 1]); if (h.c + h.n < 10 && cellAt(r, h.c + h.n)) cand.push([r, h.c + h.n, 1]); }
  for (let c = h.c; c < h.c + h.n; c++) { if (h.r + h.n < 10 && cellAt(h.r + h.n, c)) cand.push([h.r + h.n, c, 2]); }
  cand.sort((a, b) => a[2] - b[2] || G.rng() - 0.5);
  let k = 0;
  for (const [r, c] of cand) { if (k >= 3) break; if (breakCell(r * 10 + c, 'heart')) k++; }
  G.pulses.push({ t: G.t, big: true, strong: true });
  if (label) addText(heartTop(), label, INK, 1.6, true);
  C.blip(70, 0.35, 0.16, 'sine');
  tryGrow();
}
function hitHeart(c) {
  const h = G.heart;
  G.pulses.push({ t: G.t, hurt: true });
  addText(heartTop(), 'AI!', RED2, 0.9, true);
  C.blip(160, 0.2, 0.08, 'sawtooth');
  if (h.n > 1) {
    const n = h.n - 1, freed = [];
    for (let r = h.r; r < h.r + h.n; r++) for (let cc = h.c; cc < h.c + h.n; cc++) if (!(r < h.r + n && cc < h.c + n)) freed.push([r, cc]);
    h.n = n;
    let pick = freed.find(([r, cc]) => cc === c && r === h.r + n) || freed[Math.floor(G.rng() * freed.length)];
    G.grid[pick[0] * 10 + pick[1]] = { k: 'no', hp: HP.back, born: G.t };
  } else respawn();
}
function respawn() {
  const empty = [];
  for (let r = 0; r < 10; r++) for (let c = 0; c < 10; c++) if (!cellAt(r, c) && !inHeart(r, c) && G.fy + r < DANGER - 1) empty.push(r * 10 + c);
  if (!empty.length) return;
  const i = empty[Math.floor(G.rng() * empty.length)];
  G.grid[i] = { k: 'no', hp: HP.back, born: G.t };
  addText(cellCenter(Math.floor(i / 10), i % 10), '+1%', DIM, 0.8);
}

/* ---------------- NO i especials ---------------- */
function breakCell(i, by) {
  const x = G.grid[i]; if (!x) return false;
  if (x.g !== undefined) { const gr = G.groups[x.g]; if (gr) { for (const j of gr.cells) { G.grid[j] = null; burst(Math.floor(j / 10), j % 10, INK); } delete G.groups[x.g]; if (by === 'heart') G.stats.heart += 3; else G.stats.me += 3; return true; } }
  G.grid[i] = null; burst(Math.floor(i / 10), i % 10, by === 'heart' ? RED2 : INK);
  if (by === 'heart') G.stats.heart++; else G.stats.me++;
  return true;
}
function frontline(i) {
  const r = Math.floor(i / 10), c = i % 10;
  for (let rr = r + 1; rr < 10; rr++) if (cellAt(rr, c) || inHeart(rr, c)) return false;
  return true;
}
function pickCells(n, onlyNo) {
  const all = []; for (let i = 0; i < 100; i++) { const x = G.grid[i]; if (x && (!onlyNo || (x.k === 'no' && x.g === undefined))) all.push(i); }
  const fl = all.filter(frontline), out = [], usedC = new Set();
  const pool = fl.length >= n ? fl : fl.concat(all.filter(i => !fl.includes(i)).sort((a, b) => b - a).slice(0, 12));
  const sh = pool.slice().sort(() => G.rng() - 0.5);
  for (const i of sh) { if (out.length >= n) break; if (usedC.has(i % 10)) continue; usedC.add(i % 10); out.push(i); }
  for (const i of sh) { if (out.length >= n) break; if (!out.includes(i)) out.push(i); }
  return out;
}
function makeSpecial(sp, n, msg) {
  const cells = pickCells(n, true);
  for (const i of cells) {
    const x = { k: sp, hp: HP[sp] || 2, max: HP[sp] || 2, born: G.t };
    if (sp === 'humor') x.ph = Math.floor(G.rng() * 2);
    G.grid[i] = x; burst(Math.floor(i / 10), i % 10, RED2, 4);
  }
  if (msg && cells.length) banner(msg);
}
function makeAudio() {
  for (let r = 9; r >= 0; r--) for (let c = 0; c <= 7; c++) {
    const ids = [r * 10 + c, r * 10 + c + 1, r * 10 + c + 2];
    if (ids.every(i => G.grid[i] && G.grid[i].k === 'no' && G.grid[i].g === undefined && frontline(i))) {
      const g = ++G.gid; G.groups[g] = { hp: HP.audio, cells: ids, max: HP.audio };
      ids.forEach((i, j) => { G.grid[i] = { k: 'audio', g, part: j, hp: 1, born: G.t }; });
      banner('ÀUDIO LLARG'); return;
    }
  }
  makeSpecial('cas', 1);
}
function makeSheet() {
  let row = -1; for (let r = 9; r >= 0 && row < 0; r--) for (let c = 0; c < 10; c++) if (cellAt(r, c)) { row = r; break; }
  if (row < 0) return;
  G.sheet = { r: row, hp: 4, t0: G.t, until: G.t + 6 * BAR };
  banner("M'HAS ROBAT EL LLENÇOL: 4 TRETS");
}

/* ---------------- trets ---------------- */
function shoot(t, perfOverride) {
  if (G.state !== 'play' || G.ending || t < G.holdUntil - 0.02) return;
  if (t < G.stunUntil) { addText(playerPos(), 'ATORDIT', DIM, 0.6); return; }
  const k = Math.round(beatAt(t)), d = t - beatT(k), sl = slotOf(k);
  if (sl === G.usedBeat) return;
  G.usedBeat = sl; G.stats.shots++; G.armsUp = G.t;
  const ad = Math.abs(d), j = perfOverride ? 2 : ad <= WIN.perf ? 2 : ad <= WIN.be ? 1 : 0;
  if (P.dt) addText(playerPos(-1.6), (d >= 0 ? '+' : '') + Math.round(d * 1000) + ' ms', DIM, 0.9);
  if (j === 0) {
    G.stats.streak = 0;
    G.shots.push({ c: G.col, y1: PROW - 1.6, t: G.t, kind: 0 });
    G.judge = { txt: 'FORA DE TEMPS', col: DIM, t: G.t };
    C.blip(300, 0.04, 0.02);
    return;
  }
  if (j === 2) G.stats.perf++;
  G.stats.streak++; G.stats.best = Math.max(G.stats.best, G.stats.streak);
  G.judge = { txt: j === 2 ? 'PERFECTE' : 'BÉ', col: j === 2 ? RED2 : INK, t: G.t };
  fireColumn(G.col, j === 2);
}
function fireColumn(c, perf) {
  C.blip(perf ? 1320 : 880, 0.05, 0.03);
  const objs = [];
  for (const b of G.bombs) if (b.x === c && !b.dead) objs.push({ y: bombY(b), b });
  if (G.sheet) objs.push({ y: G.fy + G.sheet.r + 0.5, sheet: true });
  for (let r = 9; r >= 0; r--) {
    if (inHeart(r, c)) { objs.push({ y: G.fy + r + 0.5, heart: true }); continue; }
    if (cellAt(r, c)) objs.push({ y: G.fy + r + 0.5, i: r * 10 + c });
  }
  objs.sort((a, b) => b.y - a.y);
  let pierced = false;
  for (const o of objs) {
    if (o.y > PROW - 0.3) continue;
    if (o.b) { o.b.dead = true; burstXY(c + 0.5, o.y, o.b.k === 'nota' ? INK : RED2, 5); G.shots.push({ c, y1: o.y, t: G.t, kind: perf ? 2 : 1 }); return; }
    if (o.sheet) { G.sheet.hp--; burstXY(c + 0.5, o.y, INK, 6); G.shots.push({ c, y1: o.y, t: G.t, kind: perf ? 2 : 1 }); if (G.sheet.hp <= 0) { banner('LLENÇOL RECUPERAT'); G.sheet = null; } return; }
    if (o.heart) {
      if (perf) { if (!pierced) { pierced = true; G.pulses.push({ t: G.t, pass: true }); addText(heartTop(), 'TRAVESSA', INK, 0.7, true); } continue; }
      G.shots.push({ c, y1: o.y, t: G.t, kind: 1 }); hitHeart(c); G.stats.streak = 0; return;
    }
    G.shots.push({ c, y1: o.y, t: G.t, kind: perf ? 2 : 1 });
    hitCell(o.i, perf); return;
  }
  G.shots.push({ c, y1: -1, t: G.t, kind: perf ? 2 : 1 });
}
function hitCell(i, perf) {
  const x = G.grid[i], r = Math.floor(i / 10), c = i % 10;
  if (x.k === 'humor' && !happy(x)) { addText(cellCenter(r, c), 'ARA NO', DIM, 0.7); return; }
  if (x.k === 'rao' && !perf) {
    addText(cellCenter(r, c), 'TINC RAÓ', RED2, 0.8);
    G.bombs.push({ x: c, y0: G.fy + r + 0.6, t0: G.t, k: 'no', speed: 1.5 / BEAT });
    return;
  }
  if (x.k === 'tel' && !perf) {
    const opts = [c - 1, c + 1].filter(cc => cc >= 0 && cc < 10 && !cellAt(r, cc) && !inHeart(r, cc));
    if (opts.length) { const cc = opts[Math.floor(G.rng() * opts.length)]; G.grid[r * 10 + cc] = x; G.grid[i] = null; addText(cellCenter(r, cc), 'BZZZ', INK, 0.6); return; }
  }
  if (x.g !== undefined) {
    const gr = G.groups[x.g]; if (!gr) return;
    gr.hp -= perf ? DMG.perf : DMG.be; burstXY(c + 0.5, G.fy + r + 0.5, INK, 3);
    if (gr.hp <= 0) breakCell(i, 'me');
    C.blip(330, 0.05, 0.04, 'triangle'); return;
  }
  x.hp -= perf ? DMG.perf : DMG.be;
  if (x.hp > 0) { burstXY(c + 0.5, G.fy + r + 0.5, INK, 3); C.blip(330, 0.05, 0.04, 'triangle'); return; }
  breakCell(i, 'me'); C.blip(220, 0.08, 0.06, 'triangle');
}
const happy = x => ((G.lastBeat + x.ph) & 1) === 0;
const inPotser = k => beatT(k) >= G.potserFrom - 0.01 && beatT(k) < G.potserUntil;
const slotOf = k => 's' + Math.floor(k / 2);   // un tret cada dos cops: el ritme del cor (79 BPM)

/* ---------------- coses que cauen ---------------- */
const bombY = b => b.y0 + (G.t - b.t0) * b.speed;
function spawnBomb(k) {
  if (G.calm) return;
  const cols = [];
  for (let c = 0; c < 10; c++) { let low = -1; for (let r = 9; r >= 0; r--) if (cellAt(r, c)) { low = r; break; } if (low >= 0) cols.push([c, low]); }
  if (!cols.length) return;
  cols.sort((a, b) => Math.abs(a[0] - G.col) - Math.abs(b[0] - G.col) + (G.rng() - 0.5) * 5);
  const [c, low] = cols[0];
  G.bombs.push({ x: c, y0: G.fy + low + 0.7, t0: G.t, k, speed: 1 / BEAT, wob: G.rng() * 6 });
}
function spawnRecord(key, bridge) {
  const h = G.heart, x = h.c + Math.floor((h.n - 1) / 2 + (h.n % 2 ? 0 : (G.rng() < 0.5 ? 0 : 1)));
  const y0 = G.fy + h.r + h.n - 0.2;
  G.recs.push({ key, label: RECORDS[key] || '', x, y0, t0: G.t, t1: G.t + 6 * BEAT, bridge });
  G.pulses.push({ t: G.t, big: true });
  if (TINTS[key]) G.tint = { c: TINTS[key], t0: G.t, t1: G.t + 2 * BAR, key };
}

/* ---------------- bucle de simulació ---------------- */
function update(now) {
  const st = Math.max(now, G.holdUntil);
  G.t = st;
  if (now < G.holdUntil) return;
  while (G.cpNext < CPT.length && st >= CPT[G.cpNext]) { G.cp = G.cpNext; snapshot(G.cpNext); G.cpNext++; G.fails = 0; }
  const kNow = Math.floor(beatAt(st) + 1e-6);
  while (G.lastBeat < kNow) { G.lastBeat++; onBeat(G.lastBeat); if (G.state !== 'play') return; }
  while (G.evI < EV.length && EV[G.evI].t <= st) { apply(EV[G.evI++]); if (G.state !== 'play') return; }
  // bombes
  for (const b of G.bombs) {
    if (b.dead) continue;
    const y = bombY(b);
    if (y >= PROW - 0.45 && y < PROW + 0.4 && !b.checked) {
      b.checked = true;
      if (G.col === b.x && st >= G.stunUntil) {
        b.dead = true; G.stunUntil = st + 2 * BEAT; G.hurt = st; G.shake = 1;
        burstXY(b.x + 0.5, PROW, RED2, 10); C.blip(90, 0.25, 0.08, 'sawtooth');
        addText(playerPos(-1.2), 'UF!', RED2, 0.9); respawn(); G.stats.streak = 0;
      }
    }
    if (y > ROWS + 1) b.dead = true;
  }
  G.bombs = G.bombs.filter(b => !b.dead);
  // records
  for (const r of G.recs) {
    if (r.done || st < r.t1) continue;
    r.done = true; r.doneT = st;
    if (G.col === r.x) { r.caught = true; addText(playerPos(-2), r.label, RED2, 2.2, true); C.blip(660, 0.12, 0.06, 'sine'); C.blip(990, 0.15, 0.05, 'sine'); strongBeat(); }
    else { r.lost = true; }
    if (r.bridge) G.color = Math.min(5, G.color + 1);
  }
  G.recs = G.recs.filter(r => !r.done || st - r.doneT < 1.2);
  G.gags = G.gags.filter(g => st - g.t0 < 8 * BEAT);
  if (G.sheet && st > G.sheet.until) { G.sheet = null; }
  // perill
  checkDanger();
  if (!G.ending && st >= T_FI) startEnding();
  if (G.ending && (st >= Math.min(N.dur - 0.3, G.endT + 9) || (!C.virtual && !C.playing && st > G.endT + 2))) showEnd();
}
function onBeat(k) {
  const t = beatT(k), pot = t < G.potserUntil;
  if (pot || (k & 1) === 0) { G.pulses.push({ t, big: pot }); G.ecg.push(t); if (G.ecg.length > 24) G.ecg.shift(); }
  G.beatFlash = t;
  if (G.ending) return;
  // despertadors: sonen a cada compàs
  if (((k % 4) + 4) % 4 === 0 && !G.calm) {
    let n = 0;
    for (let i = 0; i < 100 && n < 2; i++) { const x = G.grid[i]; if (x && x.k === 'alarm') { n++; x.ring = t; G.bombs.push({ x: i % 10, y0: G.fy + Math.floor(i / 10) + 0.7, t0: t, k: 'ring', speed: 1 / BEAT }); } }
  }
  if (k >= 0 && (((k % 8) + 8) % 8 === 0 || (pot && k % 4 === 0))) tryGrow();
  // avís de baixada: un compàs abans
  const nb = EV.slice(G.evI).find(e => e.ty === 'baixa');
  G.warn = !!(nb && nb.t - t <= BAR + 0.01 && nb.t > t && lowestRow() + 1 >= DANGER && G.helpCp !== G.cp);
  if (G.auto) autoAct(k, t);
}
function lowestRow() { for (let r = 9; r >= 0; r--) for (let c = 0; c < 10; c++) if (cellAt(r, c)) return G.fy + r; return -1; }
function apply(e) {
  switch (e.ty) {
    case 'bomb': spawnBomb(e.k); break;
    case 'spec': if (!G.calm) makeSpecial(e.sp, e.n, e.msg); break;
    case 'sheet': if (!G.calm) makeSheet(); break;
    case 'audio': if (!G.calm) makeAudio(); break;
    case 'perdo': G.gags.push({ t0: G.t, x: clamp(G.col + (G.rng() < 0.5 ? -2 : 2), 0, 9) }); break;
    case 'potser': G.potserFrom = e.t; G.potserUntil = e.until; G.pulses.push({ t: G.t, big: true, strong: true }); break;
    case 'record': spawnRecord(e.key, e.bridge); break;
    case 'fog': G.fogFrom = G.t; G.fogUntil = e.until; break;
    case 'segur': G.segurFlash = G.t; break;
    case 'dubte': for (let i = 0; i < 4; i++) G.parts.push({ x: G.heart.c + G.heart.n / 2 + (G.rng() - 0.5) * G.heart.n, y: G.fy + G.heart.r, vx: (G.rng() - 0.5) * 1.2, vy: -1.5 - G.rng(), t0: G.t, life: 1.6, q: true, col: INK }); break;
    case 'batec': strongBeat('EL COR BATEGA'); break;
    case 'pont': G.color = Math.max(G.color, 1); banner('POTSER I NOMÉS POTSER…'); break;
    case 'calma': G.calm = true; G.bombs = []; break;
    case 'baixa': descend(); break;
  }
}
function descend() {
  if (G.helpCp === G.cp) return;
  const h = G.heart;
  if (G.fy + 1 + h.r + h.n - 1 > DANGER - 1) { if (!G.heartStops) { G.heartStops = true; banner('EL COR ATURA ELS NO'); } return; }
  G.fy++; G.shake = 0.6; C.blip(60, 0.3, 0.1, 'triangle');
  checkDanger();
}
function checkDanger() {
  if (G.state !== 'play' || G.ending) return;
  if (lowestRow() >= DANGER) fail();
}
function fail() {
  G.state = 'fail'; C.stop(0.5); G.fails++; G.attempts++;
  if (G.fails >= 3) G.helpCp = G.cp;
  $('failMsg').textContent = G.fails >= 3 ? 'T\'ajudo: en aquest tros els NO no baixaran.' : 'Trenca primer els NO de baix de tot, abans que baixin.';
  show('fail'); C.keepAwake(false);
}

/* ---------------- final ---------------- */
function startEnding() {
  G.ending = true; G.endT = G.t; G.finalPct = countNO(); G.bombs = []; G.recs = []; G.sheet = null;
  G.pulses.push({ t: G.t, big: true, strong: true });
}
function showEnd() {
  if (G.state === 'end') return;
  G.state = 'end'; C.stop(1.2); C.keepAwake(false);
  const p = G.finalPct;
  $('endPct').textContent = p + '%';
  $('endLine').textContent = p === 0 ? 'Ni un sol NO. T\'estimo.' : p <= 20 ? 'Ja no n\'estic tan segur.' : p <= 50 ? 'Potser i només potser…' : 'Però no sé explicar per què em pregunto on estaràs.';
  const s = G.stats;
  $('endStats').textContent = `NO trencats: ${s.me} pel noi, ${s.heart} pel cor · trets perfectes: ${s.perf} de ${s.shots} · ratxa: ${s.best} · intents: ${G.attempts}`;
  show('end');
}

/* ---------------- jugador automàtic (mode passeig i proves) ---------------- */
function firstInColumn(c) {
  for (const b of G.bombs) if (b.x === c && !b.dead && bombY(b) < PROW - 0.5) return { bomb: true };
  if (G.sheet) return { sheet: true };
  let heart = false;
  for (let r = 9; r >= 0; r--) { if (inHeart(r, c)) { heart = true; continue; } const x = cellAt(r, c); if (x) return { r, x, heart }; }
  return null;
}
function autoAct(k, t) {
  if (G.state !== 'play' || G.ending || t < G.holdUntil) return;
  const arrive = b => b.t0 + (PROW - 0.45 - b.y0) / b.speed;
  const danger = col => G.bombs.some(b => !b.dead && b.x === col && arrive(b) > t - 0.05 && arrive(b) - t < 1.6 * BEAT);
  let target = null, fire = true;
  const rec = G.recs.find(r => !r.done && r.t1 > t && r.t1 - t <= 3.2 * BEAT);
  if (rec) { target = rec.x; }
  else {
    let best = null;
    for (let c = 0; c < 10; c++) {
      const f = firstInColumn(c); if (!f || f.bomb) continue;
      let sc = f.sheet ? 50 : (G.fy + f.r) * 10 - (f.heart ? 30 : 0) - Math.abs(c - G.col) * 0.5;
      if (f.x && f.x.k === 'humor' && !((k + f.x.ph) % 2 === 0)) sc -= 40;
      if (!best || sc > best.sc) best = { c, sc };
    }
    target = best ? best.c : G.col;
  }
  if (danger(target)) { for (const dd of [1, -1, 2, -2, 3, -3]) { const c = target + dd; if (c >= 0 && c < 10 && !danger(c)) { target = c; fire = false; break; } } }
  G.col = target;
  if (fire && !(rec && rec.x !== target)) shoot(t, true);
}

/* ---------------- dibuix ---------------- */
const cv = $('c'), g = cv.getContext('2d');
let W = 0, H = 0, DPR = 1;
const L = { cell: 30, fx: 0, fy: 0, sat: 0, sab: 0 };
function safe() { const d = document.createElement('div'); d.style.cssText = 'position:fixed;top:0;left:0;padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom);visibility:hidden'; document.body.appendChild(d); const cs = getComputedStyle(d); const r = [parseFloat(cs.paddingTop) || 0, parseFloat(cs.paddingBottom) || 0]; d.remove(); return r; }
function layout() {
  W = innerWidth; H = innerHeight; DPR = Math.min(2, devicePixelRatio || 1);
  cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR); g.setTransform(DPR, 0, 0, DPR, 0, 0);
  [L.sat, L.sab] = safe();
  const hud = 58 + L.sat, lyr = 56, availH = H - hud - lyr - L.sab - 10;
  L.cell = Math.max(14, Math.floor(Math.min((W - 20) / (COLS + 1.7), availH / ROWS)));
  const tw = L.cell * (COLS + 1.7);
  L.fx = Math.round((W - tw) / 2 + L.cell * 1.7);
  L.fy = Math.round(hud + lyr + Math.max(0, (availH - L.cell * ROWS) / 2));
  L.hud = hud;
  L.lyrTop = Math.max(hud + 4, L.fy + L.cell * 1.1 - 50);
  const ly = $('lyric'); ly.style.top = L.lyrTop + 'px'; ly.style.fontSize = Math.round(clamp(W / 17, 20, 30)) + 'px';
}
addEventListener('resize', layout);
const sx = c => L.fx + c * L.cell, sy = r => L.fy + r * L.cell;
function cellCenter(r, c) { return { x: c + 0.5, y: G.fy + r + 0.5 }; }
function heartTop() { const h = G.heart; return { x: h.c + h.n / 2, y: G.fy + h.r - 0.4 }; }
function heartCenter() { const h = G.heart; return { x: h.c + h.n / 2, y: G.fy + h.r + h.n / 2 }; }
function playerPos(dy) { return { x: G.px + 0.5, y: PROW + (dy || -1) }; }

let grain = null, grainPat = null;
function makeGrain() {
  grain = document.createElement('canvas'); grain.width = grain.height = 128;
  const q = grain.getContext('2d'), im = q.createImageData(128, 128), r = mulberry(7);
  for (let i = 0; i < im.data.length; i += 4) { const v = r() * 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 10; }
  q.putImageData(im, 0, 0);
  for (let y = 0; y < 128; y += 3) { q.fillStyle = 'rgba(0,0,0,0.18)'; q.fillRect(0, y, 128, 1); }
}
const HEART = ['..XX...XX..', '.XXXX.XXXX.', 'XXXXXXXXXXX', 'XXXXXXXXXXX', 'XXXXXXXXXXX', '.XXXXXXXXX.', '..XXXXXXX..', '...XXXXX...', '....XXX....', '.....X.....'];
function drawPixHeart(cx, cy, size, col) {
  const px = size / 11, x0 = cx - size / 2, y0 = cy - size * 0.47; g.fillStyle = col;
  for (let r = 0; r < 10; r++) for (let c = 0; c < 11; c++) if (HEART[r][c] === 'X') {
    const xa = Math.round(x0 + c * px), xb = Math.round(x0 + (c + 1) * px), ya = Math.round(y0 + r * px), yb = Math.round(y0 + (r + 1) * px);
    g.fillRect(xa, ya, xb - xa, yb - ya);
  }
}
const MAN = ['..XXX..', '..XXX..', '...X...', '.XXXXX.', 'X.XXX.X', 'X.XXX.X', '..X.X..', '..X.X..', '.XX.XX.'];
const MAN_UP = ['X.XXX.X', 'X.XXX.X', 'X..X..X', '.XXXXX.', '..XXX..', '..XXX..', '..X.X..', '..X.X..', '.XX.XX.'];
function drawMan(cx, by, size, col, up) {
  const p = size / 9, S = up ? MAN_UP : MAN; g.fillStyle = col;
  for (let r = 0; r < 9; r++) for (let c = 0; c < 7; c++) if (S[r][c] === 'X') g.fillRect(Math.round(cx - 3.5 * p + c * p), Math.round(by - 9 * p + r * p), Math.ceil(p), Math.ceil(p));
}
function hsl(h, s, l) { return `hsl(${h},${s}%,${l}%)`; }
function noColor(i, t) {
  if (G.color <= 0) return INK;
  const s = G.color / 5, hue = (i * 37 + t * 20) % 360;
  return hsl(hue, Math.round(70 * s), Math.round(lerp(88, 66, s)));
}

function draw(now) {
  const t = G.state === 'play' || G.state === 'pause' || G.state === 'fail' || G.state === 'end' ? G.t : now;
  g.save();
  g.fillStyle = BG; g.fillRect(0, 0, W, H);
  if (G.shake > 0) { g.translate((Math.random() - 0.5) * 6 * G.shake, (Math.random() - 0.5) * 6 * G.shake); G.shake = Math.max(0, G.shake - 0.06); }
  const cs = L.cell;
  G.fyAnim += (G.fy - G.fyAnim) * 0.25;
  const fyOff = (G.fyAnim - G.fy) * cs;
  const kb = Math.floor(beatAt(t) + 1e-6), sinceBeat = t - beatT(kb);
  // tint (records)
  if (G.tint && t < G.tint.t1) {
    const a = 0.35 * Math.sin(Math.PI * clamp((t - G.tint.t0) / (G.tint.t1 - G.tint.t0), 0, 1));
    const gr = g.createLinearGradient(0, H, 0, H * 0.35); gr.addColorStop(0, G.tint.c); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.globalAlpha = a; g.fillStyle = gr; g.fillRect(0, 0, W, H); g.globalAlpha = 1;
  }
  // zona de joc
  g.strokeStyle = LINE; g.lineWidth = 1;
  // línia de perill
  const dy = sy(DANGER);
  g.setLineDash([4, 6]);
  g.strokeStyle = G.warn && (Math.floor(t * 6) & 1) ? RED2 : LINE;
  g.beginPath(); g.moveTo(sx(0), dy + 0.5); g.lineTo(sx(10), dy + 0.5); g.stroke(); g.setLineDash([]);
  if (G.warn) { g.fillStyle = RED2; g.font = `${Math.round(cs * 0.7)}px ${FONT}`; g.textAlign = 'right'; g.fillText('BAIXEN!', sx(10), dy - 4); }
  // marques de ritme sota el jugador
  for (let c = 0; c < 10; c++) {
    const a = 0.18 + 0.6 * Math.max(0, 1 - sinceBeat / 0.18) * ((kb & 1) === 0 ? 1 : 0.6);
    g.fillStyle = `rgba(233,227,211,${a.toFixed(3)})`; g.fillRect(sx(c) + cs * 0.3, sy(ROWS) - 3, cs * 0.4, 2);
  }
  // barra de percentatge (com a la portada)
  drawBar(t);
  // cel·les
  const fsz = Math.round(cs * 0.82);
  g.font = `${fsz}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  const endFade = G.ending ? clamp((t - G.endT) / 3, 0, 1) : 0;
  for (let r = 0; r < 10; r++) for (let c = 0; c < 10; c++) {
    const x = cellAt(r, c); if (!x) continue;
    const X = sx(c) + cs / 2, Y = sy(G.fy + r) + cs / 2 + fyOff + (((c + r + kb) & 1) && sinceBeat < 0.12 ? -1 : 0);
    const born = x.born !== undefined ? clamp((t - x.born) / 0.25, 0, 1) : 1;
    g.globalAlpha = (1 - endFade * 0.75) * born;
    drawCell(x, r, c, X, Y, cs, t);
    g.globalAlpha = 1;
  }
  if (G.sheet) {
    const Y = sy(G.fy + G.sheet.r) + fyOff, wv = Math.sin(t * 6) * 2;
    g.fillStyle = 'rgba(240,236,226,0.93)';
    g.beginPath(); g.moveTo(sx(0) - 4, Y - 2);
    g.lineTo(sx(10) + 4, Y - 2);
    for (let i = 10; i >= 0; i--) g.lineTo(sx(i), Y + cs + 3 + (i & 1 ? wv : -wv));
    g.closePath(); g.fill();
    g.fillStyle = BG; g.font = `${Math.round(cs * 0.62)}px ${FONT}`;
    g.fillText('LLENÇOL ' + '■'.repeat(G.sheet.hp), sx(5), Y + cs / 2);
    g.font = `${fsz}px ${FONT}`;
  }
  // cor
  drawHeart(t, fyOff, endFade);
  // boira (baf)
  if (t < G.fogUntil) {
    const a = 0.82 * clamp((G.fogUntil - t) / BAR, 0, 1) * clamp((t - G.fogFrom) / BEAT, 0, 1);
    g.globalAlpha = a; g.fillStyle = '#d9d6ce'; g.fillRect(sx(0) - 6, sy(G.fy) - 6, cs * 10 + 12, cs * 10 + 12);
    g.globalAlpha = a * 0.6; g.drawImage(grain, sx(0), sy(G.fy), cs * 10, cs * 10); g.globalAlpha = 1;
    drawHeart(t, fyOff, endFade, true);
  }
  // records
  for (const r of G.recs) {
    const u = clamp((t - r.t0) / (r.t1 - r.t0), 0, 1), y = lerp(r.y0, PROW - 0.5, u);
    const X = sx(r.x) + cs / 2, Y = sy(y);
    g.globalAlpha = r.done ? clamp(1 - (t - r.doneT) / 1.2, 0, 1) : 1;
    g.fillStyle = r.caught ? RED : INK; g.fillRect(X - cs * 0.42, Y - cs * 0.42, cs * 0.84, cs * 0.84);
    drawPixHeart(X, Y + cs * 0.02, cs * 0.55, r.caught ? INK : RED);
    if (!r.done) { g.strokeStyle = 'rgba(255,74,58,0.5)'; g.setLineDash([2, 4]); g.beginPath(); g.moveTo(X, Y + cs * 0.5); g.lineTo(X, sy(PROW) - 2); g.stroke(); g.setLineDash([]); }
    g.globalAlpha = 1;
  }
  // bombes
  for (const b of G.bombs) {
    const y = bombY(b), X = sx(b.x) + cs / 2, Y = sy(y);
    if (y < 0) continue;
    drawBomb(b, X, Y, cs, t);
  }
  // perdó (no arriba mai)
  for (const q of G.gags) {
    const u = (t - q.t0) / (8 * BEAT), y = lerp(0.5, 12, u), X = sx(q.x) + cs / 2;
    g.globalAlpha = u < 0.75 ? 1 : clamp((1 - u) / 0.25, 0, 1) * ((Math.floor(t * 12) & 1) ? 1 : 0.3);
    g.fillStyle = INK; g.font = `${Math.round(cs * 0.7)}px ${FONT}`; g.fillText(u < 0.85 ? 'PERDÓ' : '…', X, sy(y));
    g.globalAlpha = 1; g.font = `${fsz}px ${FONT}`;
  }
  // trets
  for (const s of G.shots) {
    const a = 1 - (t - s.t) / 0.16; if (a <= 0) continue;
    const X = sx(s.c) + cs / 2, y0 = sy(PROW) - cs * 0.15, y1 = s.y1 < 0 ? sy(0) : sy(s.y1);
    g.globalAlpha = a;
    if (s.kind === 0) { g.fillStyle = DIM; g.fillRect(X - 1, sy(s.y1), 2, y0 - sy(s.y1)); }
    else { g.fillStyle = s.kind === 2 ? RED2 : INK; g.fillRect(X - (s.kind === 2 ? 2 : 1), y1, s.kind === 2 ? 4 : 2, y0 - y1); g.fillStyle = INK; g.fillRect(X - 1, y1, 2, y0 - y1); }
    g.globalAlpha = 1;
  }
  G.shots = G.shots.filter(s => t - s.t < 0.2);
  // jugador
  G.px += (G.col - G.px) * 0.45; if (Math.abs(G.col - G.px) < 0.01) G.px = G.col;
  const stunned = t < G.stunUntil;
  if (G.state === 'play' && !G.ending && !stunned) {
    const kn = Math.round(beatAt(t)), ready = slotOf(kn) !== G.usedBeat || slotOf(kn + 1) !== G.usedBeat;
    g.fillStyle = ready ? RED2 : LINE; g.fillRect(sx(G.px) + cs / 2 - 2, sy(PROW) - cs * 0.1, 4, 4);
  }
  if (!(stunned && (Math.floor(t * 14) & 1))) drawMan(sx(G.px) + cs / 2, sy(PROW + 1) - 1, cs * 0.95, stunned ? DIM : INK, t - G.armsUp < 0.14);
  if (G.ending) {
    const u = clamp((t - G.endT - 3) / 3, 0, 1);
    if (u > 0) { g.globalAlpha = u; drawPixHeart(sx(G.px) + cs / 2, sy(PROW) - cs * 0.3, cs * 0.6, RED); g.globalAlpha = 1; }
  }
  // partícules
  for (const p of G.parts) {
    const u = (t - p.t0) / p.life; if (u >= 1 || u < 0) { p.dead = true; continue; }
    const x = p.x + p.vx * (t - p.t0), y = p.y + p.vy * (t - p.t0) + (p.q ? 0 : 3 * (t - p.t0) * (t - p.t0));
    g.globalAlpha = 1 - u; g.fillStyle = p.col;
    if (p.q) { g.font = `${Math.round(cs * 0.9)}px ${FONT}`; g.fillText('?', sx(x), sy(y)); g.font = `${fsz}px ${FONT}`; }
    else g.fillRect(sx(x) - 2, sy(y) - 2, 4, 4);
    g.globalAlpha = 1;
  }
  G.parts = G.parts.filter(p => !p.dead);
  // textos flotants
  for (const q of G.texts) {
    const u = (t - q.t0) / q.life; if (u >= 1 || u < -0.05) { q.dead = true; continue; }
    g.globalAlpha = u < 0.75 ? 1 : (1 - u) / 0.25;
    g.fillStyle = q.col; g.font = `${Math.round(cs * (q.big ? 0.75 : 0.62))}px ${FONT}`;
    const X = clamp(sx(q.x), sx(0) + 60, sx(10) - 60);
    if (q.big) { const w = g.measureText(q.s).width + 16; g.fillStyle = 'rgba(11,11,9,0.85)'; g.fillRect(X - w / 2, sy(q.y) - u * cs * 0.8 - cs * 0.42, w, cs * 0.84); g.fillStyle = q.col; }
    g.fillText(q.s, X, sy(q.y) - u * cs * 0.8);
    g.globalAlpha = 1;
  }
  G.texts = G.texts.filter(q => !q.dead);
  // judici
  if (G.judge && t - G.judge.t < 0.45) {
    g.globalAlpha = 1 - (t - G.judge.t) / 0.45; g.fillStyle = G.judge.col; g.font = `${Math.round(cs * 0.6)}px ${FONT}`;
    g.fillText(G.judge.txt, clamp(sx(G.px) + cs / 2, sx(0) + 50, sx(10) - 50), sy(PROW) - cs * 0.55); g.globalAlpha = 1;
  }
  // rètol
  if (G.banner && t - G.banner.t < 2.2) {
    const a = clamp(Math.min((t - G.banner.t) / 0.15, (2.2 - (t - G.banner.t)) / 0.4), 0, 1);
    g.globalAlpha = a; g.font = `${Math.round(cs * 0.72)}px ${FONT}`;
    const w = g.measureText(G.banner.s).width + 24, X = sx(5), Y = sy(G.fy + 10) + cs * 0.9 + fyOff;
    g.fillStyle = RED; g.fillRect(X - w / 2, Y - cs * 0.42, w, cs * 0.84); g.fillStyle = INK; g.fillText(G.banner.s, X, Y);
    g.globalAlpha = 1;
  }
  // pistes d'inici
  if (G.state === 'play' && t < lineT[0] && !G.ending && G.cp === 0) {
    const s = t < barT(5) ? 'TOCA SOTA UNA COLUMNA, AL RITME' : 'NO DISPARIS AL COR';
    g.globalAlpha = 0.55 + 0.45 * Math.max(0, 1 - sinceBeat / 0.25); g.fillStyle = INK; g.font = `${Math.round(cs * 0.62)}px ${FONT}`;
    g.fillText(s, sx(5), sy(14.2)); g.globalAlpha = 1;
  }
  // compte enrere en tornar-hi
  if (G.state === 'play' && now < G.holdUntil) {
    const left = G.holdUntil - now, n = Math.ceil(left / BEAT);
    const msg = n <= 4 ? String(n) : 'PREPARA\'T';
    g.font = `${Math.round(cs * 1.1)}px ${FONT}`; const w = g.measureText(msg).width + 30;
    g.fillStyle = RED; g.fillRect(sx(5) - w / 2, sy(PROW - 0.55) - cs * 0.55, w, cs * 1.1);
    g.fillStyle = INK; g.fillText(msg, sx(5), sy(PROW - 0.55));
  }
  if (G.ending) {
    const u = clamp((t - G.endT - 1) / 1.5, 0, 1);
    if (u > 0) { g.globalAlpha = u; g.font = `${Math.round(cs * 0.85)}px ${FONT}`; const s = 'ON ESTARÀS?', w = g.measureText(s).width + 28; g.fillStyle = BG; g.fillRect(sx(5) - w / 2, sy(PROW - 1.6) - cs * 0.5, w, cs); g.fillStyle = INK; g.fillText(s, sx(5), sy(PROW - 1.6)); g.globalAlpha = 1; }
  }
  g.restore();
  drawHud(t);
  if (!grainPat) grainPat = g.createPattern(grain, 'repeat');
  g.globalAlpha = 0.9; g.fillStyle = grainPat; g.fillRect(0, 0, W, H); g.globalAlpha = 1;
}
function drawCell(x, r, c, X, Y, cs, t) {
  const col = noColor(r * 10 + c, t);
  switch (x.k) {
    case 'no': g.fillStyle = col; g.fillText('NO', X, Y); if (x.hp < HP.no && x.hp < (x.max || HP.no)) crack(X, Y, cs, x.hp); break;
    case 'alarm': {
      const ring = x.ring !== undefined && t - x.ring < 0.3, j = ring ? Math.sin(t * 80) * 1.5 : 0;
      g.strokeStyle = ring ? RED2 : INK; g.lineWidth = 2;
      g.beginPath(); g.arc(X + j, Y + 1, cs * 0.3, 0, Math.PI * 2); g.stroke();
      g.fillStyle = ring ? RED2 : INK; g.fillRect(X + j - cs * 0.34, Y - cs * 0.36, cs * 0.16, cs * 0.1); g.fillRect(X + j + cs * 0.18, Y - cs * 0.36, cs * 0.16, cs * 0.1);
      g.fillRect(X + j - 1, Y - cs * 0.17, 2, cs * 0.18); g.fillRect(X + j, Y, cs * 0.14, 2);
      if (x.hp < HP.alarm) crack(X, Y, cs, x.hp);
      break;
    }
    case 'humor': {
      const h = happy(x); g.strokeStyle = h ? INK : DIM; g.fillStyle = h ? INK : DIM; g.lineWidth = 2;
      g.beginPath(); g.arc(X, Y, cs * 0.34, 0, Math.PI * 2); g.stroke();
      g.fillRect(X - cs * 0.14, Y - cs * 0.1, 3, 3); g.fillRect(X + cs * 0.1, Y - cs * 0.1, 3, 3);
      g.beginPath(); if (h) g.arc(X, Y + cs * 0.02, cs * 0.17, 0.15 * Math.PI, 0.85 * Math.PI); else g.arc(X, Y + cs * 0.24, cs * 0.15, 1.15 * Math.PI, 1.85 * Math.PI); g.stroke();
      break;
    }
    case 'rao': {
      g.strokeStyle = RED2; g.lineWidth = 2; const w = cs * 0.4, h = cs * 0.44;
      g.beginPath(); g.moveTo(X - w, Y - h); g.lineTo(X + w, Y - h); g.lineTo(X + w, Y); g.quadraticCurveTo(X + w, Y + h * 0.7, X, Y + h); g.quadraticCurveTo(X - w, Y + h * 0.7, X - w, Y); g.closePath(); g.stroke();
      g.fillStyle = INK; g.font = `${Math.round(cs * 0.6)}px ${FONT}`; g.fillText('NO', X, Y - 1); g.font = `${Math.round(cs * 0.82)}px ${FONT}`;
      break;
    }
    case 'tel': {
      const j = Math.sin(t * 60) * 1.2; g.strokeStyle = INK; g.lineWidth = 2;
      g.strokeRect(X - cs * 0.17 + j, Y - cs * 0.33, cs * 0.34, cs * 0.66); g.fillStyle = RED2; g.fillRect(X - 2 + j, Y + cs * 0.2, 4, 3);
      if ((Math.floor(t * 8) & 1)) { g.fillStyle = INK; g.fillRect(X - cs * 0.36, Y - cs * 0.15, 2, cs * 0.3); g.fillRect(X + cs * 0.34, Y - cs * 0.15, 2, cs * 0.3); }
      break;
    }
    case 'audio': {
      if (x.part !== 0) break;
      const gr = G.groups[x.g]; if (!gr) break;
      const x0 = X - cs * 0.46, w = cs * 2.92, h = cs * 0.78;
      g.fillStyle = INK; g.fillRect(x0, Y - h / 2, w, h);
      g.fillStyle = BG; g.beginPath(); g.moveTo(x0 + cs * 0.22, Y - cs * 0.17); g.lineTo(x0 + cs * 0.42, Y); g.lineTo(x0 + cs * 0.22, Y + cs * 0.17); g.fill();
      for (let i = 0; i < 14; i++) { const hh = (0.2 + 0.8 * Math.abs(Math.sin(i * 1.7 + t * 3))) * h * 0.55; g.fillStyle = i / 14 < 1 - gr.hp / gr.max ? RED : BG; g.fillRect(x0 + cs * 0.6 + i * cs * 0.12, Y - hh / 2, cs * 0.07, hh); }
      g.fillStyle = BG; g.font = `${Math.round(cs * 0.5)}px ${FONT}`; g.textAlign = 'right'; g.fillText('4:32', x0 + w - 3, Y + 1); g.textAlign = 'center'; g.font = `${Math.round(cs * 0.82)}px ${FONT}`;
      break;
    }
    case 'auri': {
      g.fillStyle = INK; g.fillText('NO', X, Y + 2);
      if (x.hp > HP.auri / 2) { g.strokeStyle = RED2; g.lineWidth = 2; g.beginPath(); g.arc(X, Y, cs * 0.38, Math.PI * 1.05, Math.PI * 1.95); g.stroke(); g.fillStyle = RED2; g.fillRect(X - cs * 0.44, Y - cs * 0.08, cs * 0.12, cs * 0.24); g.fillRect(X + cs * 0.32, Y - cs * 0.08, cs * 0.12, cs * 0.24); }
      break;
    }
    case 'cas': {
      g.strokeStyle = INK; g.lineWidth = 2; g.strokeRect(X - cs * 0.4, Y - cs * 0.26, cs * 0.8, cs * 0.52);
      const a = t * 4; for (const dx of [-0.17, 0.17]) { g.beginPath(); g.arc(X + dx * cs, Y - cs * 0.02, cs * 0.09, a, a + 5); g.stroke(); }
      g.fillStyle = x.hp < HP.cas ? RED2 : INK; g.fillRect(X - cs * 0.2, Y + cs * 0.13, cs * 0.4, 2);
      break;
    }
  }
}
function crack(X, Y, cs, hp) {   // els NO es desgasten a cada tret
  g.fillStyle = BG; const k = hp <= 1 ? 3 : hp <= 3 ? 2 : 1, s = cs * 0.08;
  g.fillRect(X - cs * 0.2, Y - cs * 0.05, cs * 0.12, s);
  if (k >= 2) { g.fillRect(X + cs * 0.06, Y + cs * 0.06, cs * 0.14, s); g.fillRect(X - cs * 0.02, Y - cs * 0.22, s, cs * 0.16); }
  if (k >= 3) { g.fillRect(X - cs * 0.3, Y + cs * 0.12, cs * 0.16, s); g.fillRect(X + cs * 0.2, Y - cs * 0.2, s, cs * 0.2); }
}
function drawHeart(t, fyOff, endFade, onTop) {
  const h = G.heart, cs = L.cell;
  let n = h.n, r = h.r, c = h.c;
  if (G.ending) { const u = ease((t - G.endT - 0.5) / 2.5); n = lerp(h.n, 10, u); r = lerp(h.r, 0, u); c = lerp(h.c, 0, u); }
  const X = sx(c) + n * cs / 2, Y = sy(G.fy + r) + n * cs / 2 + fyOff;
  let sc = 1, glow = 0, hurt = false, pass = false;
  for (const p of G.pulses) {
    const dt = t - p.t; if (dt < 0 || dt > 0.6) continue;
    const k = Math.exp(-dt / (p.big ? 0.12 : 0.08));
    sc += (p.strong ? 0.22 : p.big ? 0.13 : 0.07) * k; if (p.strong) glow = Math.max(glow, k);
    if (p.hurt && dt < 0.35) hurt = true; if (p.pass && dt < 0.25) pass = true;
  }
  G.pulses = G.pulses.filter(p => t - p.t < 0.8);
  const pot = t < G.potserUntil;
  if (glow > 0.01 || pot) {
    const rg = g.createRadialGradient(X, Y, 0, X, Y, n * cs * (0.9 + glow));
    rg.addColorStop(0, `rgba(255,74,58,${(0.25 * glow + (pot ? 0.12 : 0)).toFixed(3)})`); rg.addColorStop(1, 'rgba(255,74,58,0)');
    g.fillStyle = rg; g.fillRect(X - n * cs * 2, Y - n * cs * 2, n * cs * 4, n * cs * 4);
  }
  const size = n * cs * 0.92 * sc;
  if (hurt && (Math.floor(t * 20) & 1)) return;
  drawPixHeart(X, Y, size, pass ? INK : RED);
  if (pass) { g.strokeStyle = INK; g.lineWidth = 2; g.strokeRect(X - size / 2 - 3, Y - size / 2 - 3, size + 6, size + 6); }
}
function drawBomb(b, X, Y, cs, t) {
  g.font = `${Math.round(cs * 0.6)}px ${FONT}`;
  switch (b.k) {
    case 'no': g.fillStyle = RED2; g.fillText('NO', X, Y); g.globalAlpha = 0.35; g.fillText('NO', X, Y - cs * 0.35); g.globalAlpha = 1; break;
    case 'ring': g.fillStyle = RED2; g.fillText('RING', X, Y); break;
    case 'tard': g.fillStyle = RED2; g.fillText('TARD', X, Y); break;
    case 'nota': {
      const w = Math.sin(t * 7 + b.wob) * cs * 0.12; g.fillStyle = INK;
      g.beginPath(); g.ellipse(X + w - cs * 0.08, Y + cs * 0.14, cs * 0.13, cs * 0.09, -0.4, 0, Math.PI * 2); g.fill();
      g.fillRect(X + w + cs * 0.03, Y - cs * 0.26, 2, cs * 0.4); g.fillRect(X + w + cs * 0.03, Y - cs * 0.26, cs * 0.16, 3);
      break;
    }
    case 'roba': {
      g.fillStyle = INK; const s = cs * 0.1;
      g.fillRect(X - s, Y - 3 * s, 2 * s, 3.5 * s); g.fillRect(X - s, Y + 0.5 * s, 3.2 * s, 1.6 * s); g.fillStyle = RED2; g.fillRect(X - s, Y - 3 * s, 2 * s, s * 0.7);
      break;
    }
  }
  g.font = `${Math.round(cs * 0.82)}px ${FONT}`;
}
function drawBar(t) {
  const cs = L.cell, x = L.fx - cs * 1.35, w = Math.max(8, cs * 0.62), y0 = sy(1), y1 = sy(DANGER), h = y1 - y0;
  const pct = G.ending ? G.finalPct : countNO();
  g.strokeStyle = INK; g.lineWidth = 2;
  g.beginPath(); g.roundRect ? g.roundRect(x, y0, w, h, 6) : g.rect(x, y0, w, h); g.stroke();
  const fh = (h - 8) * pct / 100;
  g.fillStyle = RED; g.fillRect(x + 4, y1 - 4 - fh, w - 8, fh);
  g.fillStyle = 'rgba(0,0,0,0.28)'; for (let yy = y1 - 4 - fh; yy < y1 - 4; yy += 3) g.fillRect(x + 4, yy, w - 8, 1);
  g.fillStyle = INK; g.font = `${Math.round(cs * 0.62)}px ${FONT}`; g.textAlign = 'center';
  g.fillText(pct + '%', x + w / 2, y0 - cs * 0.4);
}
function drawHud(t) {
  const pct = G.ending ? G.finalPct : (G.grid.length ? countNO() : 99);
  const top = L.sat + 10, cs = L.cell;
  g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  const fl = G.segurFlash > 0 && t - G.segurFlash < BAR ? 1 - (t - G.segurFlash) / BAR : 0;
  const zh = L.lyrTop - L.sat, tall = zh > 150 && W < 700;   // al mòbil, si sobra lloc a dalt, el percentatge es fa gran (com a la portada)
  const big = Math.round((tall ? clamp(zh * 0.34, 48, 92) : clamp(W / 10, 34, 48)) * (1 + 0.2 * fl));
  g.font = `${big}px ${FONT}`; const s1 = pct + '%', w1 = g.measureText(s1).width;
  g.font = `${Math.round(big * 0.78)}px ${FONT}`; const w2 = g.measureText(' segur').width;
  const tx = tall ? (W - w1 - w2) / 2 : 14, ty = tall ? L.sat + zh * 0.5 : top + 34;
  g.font = `${big}px ${FONT}`; g.fillStyle = RED2; g.fillText(s1, tx, ty);
  g.font = `${Math.round(big * 0.78)}px ${FONT}`; g.fillStyle = INK; g.fillText(' segur', tx + w1, ty);
  // traç del cor (monitor)
  let ex1 = W - 66, ex0 = Math.max(14 + w1 + w2 + 14, W * 0.42, ex1 - 300), ey = top + 22;
  if (tall) { const ew = Math.min(300, W - 80); ex0 = (W - ew) / 2; ex1 = ex0 + ew; ey = ty + 34; }
  if (ex1 - ex0 > 40) {
    const span = 2.4; g.strokeStyle = RED2; g.lineWidth = 1.5; g.beginPath();
    const pot = t < G.potserUntil, beats = G.ecg.filter(bt => bt <= t && bt > t - span - 0.2);
    for (let i = 0; i <= 120; i++) {
      const tt = t - span + span * i / 120, X = lerp(ex0, ex1, i / 120);
      let v = 0; for (const bt of beats) { const d = tt - bt; if (d > 0 && d < 0.18) v += Math.sin(d / 0.18 * Math.PI * 2) * (d < 0.09 ? 1 : 0.35) * Math.exp(-d * 8); }
      const Y = ey - v * 14 * (pot ? 1.3 : 1);
      i ? g.lineTo(X, Y) : g.moveTo(X, Y);
    }
    g.stroke();
    g.fillStyle = RED2; g.beginPath(); g.arc(ex1, ey, 2.5, 0, Math.PI * 2); g.fill();
    g.fillStyle = DIM; g.font = `${Math.round(cs * 0.5)}px ${FONT}`; g.textAlign = 'right'; g.fillText(pot ? '158 BPM' : '79 BPM', ex1, ey + 22); g.textAlign = 'left';
  }
  if (fl > 0) {
    g.textAlign = 'center'; g.font = `${Math.round(cs * 0.75)}px ${FONT}`;
    g.globalAlpha = Math.min(1, fl * 2); g.fillStyle = RED; const s = `ESTIC ${pct}% SEGUR`, w = g.measureText(s).width + 20;
    const by = sy(0.9); g.fillRect(sx(5) - w / 2, by - cs * 0.45, w, cs * 0.9); g.fillStyle = INK; g.textBaseline = 'middle'; g.fillText(s, sx(5), by); g.globalAlpha = 1;
  }
  g.textBaseline = 'middle'; g.textAlign = 'center';
}
function burst(r, c, col, n) { burstXY(c + 0.5, G.fy + r + 0.5, col, n || 8); }
function burstXY(x, y, col, n) { for (let i = 0; i < n; i++) { const a = G.rng() * Math.PI * 2, v = 1 + G.rng() * 2.5; G.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1, t0: G.t, life: 0.5 + G.rng() * 0.3, col }); } }
function addText(p, s, col, life, big) { G.texts.push({ x: p.x, y: p.y, s, col, t0: G.t, life: life || 1, big }); }
function banner(s) { G.banner = { s, t: G.t }; }

/* ---------------- lletra en pantalla ---------------- */
let lyrShown = -2;
function updateLyric(t) {
  const el = $('lyric');
  if (!G.showLyr || !LYR.length || (G.state !== 'play' && G.state !== 'pause')) { if (lyrShown !== -2) { el.innerHTML = ''; lyrShown = -2; } return; }
  let i = -1; for (let k = 0; k < lineT.length; k++) if (lineT[k] <= t + 0.05) i = k; else break;
  if (i >= 0 && t > lineEnd(i) + BAR) i = -1;
  if (i === lyrShown) return;
  lyrShown = i;
  el.innerHTML = i >= 0 && LYR[i] ? esc(LYR[i]).replace(/99%/g, '<b>99%</b>').replace(/^(No|Potser)\b/, '<b>$1</b>') : '';
}
const esc = s => s.replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

/* ---------------- interfície ---------------- */
function $(id) { return document.getElementById(id); }
const OVS = ['title', 'how', 'calib', 'pause', 'fail', 'end'];
function show(id) { for (const o of OVS) $(o).hidden = o !== id; $('btnPause').hidden = !(id === null && G.state === 'play'); }
function startGame() {
  C.unlock(); resetGame(); buildEvents(); snapshot(0);
  G.auto = $('optAuto').checked || P.demo; G.state = 'play';
  const from = P.t || 0;
  if (from > 0) { G.evI = EV.findIndex(e => e.t >= from); if (G.evI < 0) G.evI = EV.length; G.lastBeat = Math.floor(beatAt(from)) - 1; for (let i = 1; i < CPT.length; i++) if (CPT[i] <= from) { G.cp = i; G.cpNext = i + 1; snapshot(i); } }
  G.t = from; show(null); C.play(from); C.keepAwake(true);
}
function pauseGame() {
  if (G.state !== 'play') return;
  G.state = 'pause'; G.pausedT = Math.max(C.time(), G.holdUntil); C.stop(0.15); C.keepAwake(false);
  $('adjV').textContent = C.ajust + ' ms'; show('pause');
}
function resumeGame() {
  if (G.state !== 'pause') return;
  C.unlock(); G.state = 'play'; G.holdUntil = G.pausedT; show(null);
  C.play(Math.max(0, G.pausedT - BAR)); C.keepAwake(true);
}
C.onHidden(() => { if (G.state === 'play') pauseGame(); });

function bindUi() {
  $('btnPlay').onclick = () => startGame();
  $('btnHow').onclick = () => show('how');
  $('btnHowOk').onclick = () => show('title');
  $('btnPause').onclick = () => pauseGame();
  $('btnResume').onclick = () => resumeGame();
  $('btnRestart').onclick = () => { C.stop(0.1); show(null); startGame(); };
  $('btnRetry').onclick = () => {
    C.unlock(); restore(G.cp);
    if (G.fy > FY0) { G.fy--; G.fyAnim = G.fy + 1; banner('ELS NO PUGEN UNA FILA'); }   // una fila de marge per tornar-hi
    show(null); C.keepAwake(true);
  };
  $('btnAgain').onclick = () => { show(null); startGame(); };
  $('btnShare').onclick = async () => {
    const url = location.href.split(/[?#]/)[0], text = `Estic ${G.finalPct}% segur. Juga a «99% segur» de U.P:`;
    try { if (navigator.share) { await navigator.share({ title: '99% segur', text, url }); return; } } catch (e) { return; }
    try { await navigator.clipboard.writeText(text + ' ' + url); $('btnShare').textContent = 'Enllaç copiat'; } catch (e) {}
  };
  const links = $('endLinks');
  if (LINKS.spotify) { const a = document.createElement('button'); a.className = 'sec'; a.textContent = 'Escolta-la a Spotify'; a.onclick = () => open(LINKS.spotify, '_blank', 'noopener'); links.appendChild(a); }
  if (LINKS.youtube) { const a = document.createElement('button'); a.className = 'sec'; a.textContent = 'Mira-la a YouTube'; a.onclick = () => open(LINKS.youtube, '_blank', 'noopener'); links.appendChild(a); }
  const fx = v => { C.setFx(v); $('optFx').checked = $('optFx2').checked = v; };
  const ly = v => { G.showLyr = v; C.store.set('segur99.lyr', v); $('optLyr').checked = $('optLyr2').checked = v; lyrShown = -3; };
  fx(C.fx); ly(G.showLyr); $('optAuto').checked = P.demo;
  $('optFx').onchange = e => fx(e.target.checked); $('optFx2').onchange = e => fx(e.target.checked);
  $('optLyr').onchange = e => ly(e.target.checked); $('optLyr2').onchange = e => ly(e.target.checked);
  $('adjM').onclick = () => { C.setAjust(C.ajust - 10); $('adjV').textContent = C.ajust + ' ms'; };
  $('adjP').onclick = () => { C.setAjust(C.ajust + 10); $('adjV').textContent = C.ajust + ' ms'; };
  // calibratge
  let cal = null;
  $('btnCal').onclick = () => { $('calMsg').innerHTML = 'Ajust actual: ' + C.ajust + ' ms'; $('calDots').textContent = '· '.repeat(16); show('calib'); };
  $('btnCalGo').onclick = () => {
    if (cal) cal.cancel(); let dots = Array(16).fill('·');
    $('calDots').textContent = dots.join(' '); $('calMsg').textContent = 'Escolta i toca…';
    cal = C.calibrate({
      onBeat: i => { $('calPad').classList.add('on'); setTimeout(() => $('calPad').classList.remove('on'), 90); dots[i] = '○'; $('calDots').textContent = dots.join(' '); },
      onTap: n => { const k = dots.indexOf('○'); if (k >= 0) dots[k] = '●'; $('calDots').textContent = dots.join(' '); },
      onDone: ms => { cal = null; $('calMsg').textContent = ms === null ? 'No he pogut mesurar-ho: torna-ho a provar tocant a cada clic.' : 'Fet. Ajust desat en aquest aparell: ' + ms + ' ms'; }
    });
  };
  $('calPad').addEventListener('pointerdown', e => { e.preventDefault(); if (cal) cal.tap(e.timeStamp); });
  $('btnCalOk').onclick = () => { if (cal) { cal.cancel(); cal = null; } show('title'); };
  // joc
  let drag = null;
  const colFromX = x => clamp(Math.floor((x - L.fx) / L.cell), 0, 9);
  cv.addEventListener('pointerdown', e => {
    if (G.state !== 'play' || G.auto) return; e.preventDefault();
    const t = C.timeAt(e.timeStamp); G.col = colFromX(e.clientX); drag = e.pointerId; shoot(t);
  });
  cv.addEventListener('pointermove', e => { if (drag === e.pointerId && G.state === 'play' && !G.auto) G.col = colFromX(e.clientX); });
  const up = e => { if (drag === e.pointerId) drag = null; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  addEventListener('keydown', e => {
    if (G.state === 'calib') return;
    const k = e.key;
    if ((k === 'p' || k === 'P' || k === 'Escape') && G.state === 'play') { pauseGame(); e.preventDefault(); return; }
    if ((k === 'p' || k === 'P') && G.state === 'pause') { resumeGame(); e.preventDefault(); return; }
    if (G.state !== 'play' || G.auto) return;
    if (k === 'ArrowLeft' || k === 'a' || k === 'A') { G.col = clamp(G.col - 1, 0, 9); e.preventDefault(); }
    else if (k === 'ArrowRight' || k === 'd' || k === 'D') { G.col = clamp(G.col + 1, 0, 9); e.preventDefault(); }
    else if ((k === ' ' || k === 'ArrowUp' || k === 'w' || k === 'W' || k === 'Enter') && !e.repeat) { shoot(C.timeAt(e.timeStamp)); e.preventDefault(); }
  });
}

/* ---------------- eina ?lletra: marcar l'inici de cada vers ---------------- */
function syncTool() {
  const ov = document.createElement('div'); ov.className = 'ov'; ov.id = 'sync';
  ov.innerHTML = '<h1>Sincronitza la lletra</h1><p class="dim">Toca (o prem espai) just quan comenci cada vers.</p>' +
    '<p id="syNow" style="font-size:30px;min-height:1.2em"></p><p id="syNext" class="dim"></p>' +
    '<div class="row"><button id="syGo" class="red">Comença</button><button id="syUndo" class="sec">Desfés</button></div>' +
    '<div id="calPad" style="width:min(90vw,520px);height:150px;border-radius:6px;box-shadow:inset 0 0 0 2px #e9e3d3;display:flex;align-items:center;justify-content:center;font-size:30px">toca aquí</div>' +
    '<textarea id="syncBox" readonly></textarea><button id="syCopy" class="sec">Copia els temps</button>';
  $('stage').appendChild(ov); show(null); ov.hidden = false;
  const marks = []; let running = false;
  const fmt = s => { const m = Math.floor(s / 60), r = s - 60 * m; return m + ':' + r.toFixed(2).padStart(5, '0'); };
  const refresh = () => {
    $('syNow').textContent = marks.length ? (LYR[marks.length - 1] || '') : '';
    $('syNext').textContent = marks.length < 65 ? 'Següent: ' + (LYR[marks.length] || ('vers ' + (marks.length + 1))) : 'Fet!';
    $('syncBox').value = marks.map((t, i) => fmt(t) + '  ' + (LYR[i] || '')).join('\n');
  };
  const mark = ts => { if (!running || marks.length >= 65) return; marks.push(Math.max(0, C.timeAt(ts))); refresh(); };
  $('syGo').onclick = () => { C.unlock(); marks.length = 0; running = true; C.play(0); refresh(); };
  $('syUndo').onclick = () => { marks.pop(); refresh(); };
  ov.querySelector('#calPad').addEventListener('pointerdown', e => { e.preventDefault(); mark(e.timeStamp); });
  addEventListener('keydown', e => { if (e.key === ' ') { e.preventDefault(); mark(e.timeStamp); } });
  $('syCopy').onclick = () => { const s = marks.map(fmt).join('\n'); navigator.clipboard && navigator.clipboard.writeText(s); $('syCopy').textContent = 'Copiat: desa-ho com a temps.txt'; };
  refresh();
}

/* ---------------- arrencada ---------------- */
function parseTimes(txt) {
  const out = [];
  for (const raw of txt.split(/\r?\n/)) {
    const m = raw.trim().match(/^\[?(\d+):(\d{1,2}(?:[.,]\d+)?)\]?/); if (!m) continue;
    out.push(parseInt(m[1], 10) * 60 + parseFloat(m[2].replace(',', '.')));
  }
  return out;
}
async function boot() {
  makeGrain(); layout(); bindUi(); resetGame();
  try { const r = await fetch('lletra.txt', { cache: 'no-cache' }); if (r.ok) { const buf = await r.arrayBuffer(); let txt; try { txt = new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch (e) { txt = new TextDecoder('windows-1252').decode(buf); } LYR = txt.split(/\r?\n/).map(s => s.trim()).filter(s => s && !/^\[.*\]$/.test(s)); } } catch (e) {}
  try { const r = await fetch('temps.txt', { cache: 'no-cache' }); if (r.ok) { const tt = parseTimes(await r.text()); if (tt.length === 65 && tt.every((v, i) => !i || v > tt[i - 1])) lineT = tt; } } catch (e) {}
  buildEvents();
  if (document.fonts && document.fonts.load) { try { await Promise.race([document.fonts.load('20px VT323'), new Promise(r => setTimeout(r, 2500))]); } catch (e) {} }
  const btn = $('btnPlay');
  try {
    await C.load(p => { btn.textContent = 'Carregant la cançó… ' + Math.round(p * 100) + '%'; });
    btn.disabled = false; btn.textContent = 'Juga';
  } catch (e) { btn.textContent = 'No s\'ha pogut carregar la cançó'; }
  G.state = 'title';
  if (P.lletra) syncTool();
  else if (P.demo && P.rapid) startGame();
  requestAnimationFrame(loop);
}
function loop() {
  requestAnimationFrame(loop);
  const now = C.time();
  if (G.state === 'play') update(now);
  updateLyric(G.state === 'play' ? G.t : now);
  if (G.state === 'title' || G.state === 'load') { g.setTransform(DPR, 0, 0, DPR, 0, 0); g.fillStyle = BG; g.fillRect(0, 0, W, H); return; }
  draw(now);
}
window.JOC = { G, get EV() { return EV; }, get lineT() { return lineT; }, start: startGame, countNO };   // per a proves
boot();
})();
