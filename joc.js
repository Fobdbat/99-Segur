/* «99% segur» (U.P) — joc musical, versió 3: avís i resposta, trets a la caixa (2n i 4t temps), cor fàcil
   La portada pren vida: 99 NO i un cor. Una columna parpelleja dues vegades i al tercer cop toques:
   el noi dispara i el NO cau. Als «potser» el cor batega i, si mantens premut, creix i es menja els NO.
   Sense res que caigui, sense perdre: al final, «Estic X % segur».
   © EMS – www.europemultimediaservice.com */
'use strict';
(function () {
const N = window.NIVELL, C = window.NUCLI, P = C.P;

/* ---------------- configuració ---------------- */
const LINKS = { spotify: 'https://open.spotify.com/track/2YFloDbqb36yzSThlV9doi', youtube: 'https://youtu.be/MBcqofbBYkM' };
C.init({ mp3: '99-segur.mp3', bytes: 7605265, refFirst: N.refFirst, key: 'segur99' });
const WIN = { perf: 0.07, be: 0.14 };                     // finestres de temps dels trets (s)
const HOLD = { early: 0.35, late: 0.45, perf: 0.10, need: 0.6 }; // cor: es pot començar fins a 0,35 s abans i 0,45 s després; cal mantenir el 60 %
const HEART_MAX = 9;                                       // mida màxima del cor (9 × 9 caselles)
const BEAT = 60 / N.bpm, T0 = N.t0;
const beatT = k => T0 + k * BEAT, beatAt = t => (t - T0) / BEAT;
const COLS = 10, FY0 = 1, PROW = 15, ROWS = 18;
const INK = '#e9e3d3', DIM = '#8f8a7e', RED = '#c8231a', RED2 = '#ff4a3a', BG = '#0b0b09', LINE = '#3a3833';
const FONT = "'VT323', ui-monospace, monospace";
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, u) => a + (b - a) * u;
const ease = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
function mulberry(s) { return function () { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* ---------------- partitura ---------------- */
const CUES = N.senyals.map((c, i) => Object.assign({}, c, { i, ct: c.c.map(beatT), R: c.r[0][0], tR: c.rt != null ? c.rt : beatT(c.r[0][0]), tEnd: c.r[0][1] ? beatT(c.r[0][1]) : 0 }));
const RESP = CUES.map(c => ({ c, t: c.tR, hold: c.t === 'cor', tEnd: c.tEnd, res: null }));
CUES.forEach((c, i) => { c.resp = RESP[i]; c.w0 = c.ct[0] - 2 * BEAT; c.w1 = (c.tEnd || c.tR) + 0.6; });
const T_END = N.dur - 0.4;
let lineT = N.linies.slice(), LYR = [];

/* ---------------- estat ---------------- */
const G = { state: 'load', auto: false, showLyr: C.store.get('segur99.lyr', true), t: 0, holdUntil: -9, pausedT: 0, pressed: false, holding: null, respI: 0 };
function resetGame(from) {
  G.grid = new Array(100).fill(null);
  for (let r = 0; r < 10; r++) for (let c = 0; c < 10; c++) if (!(r === 5 && c === 4)) G.grid[r * 10 + c] = { k: 'no' };
  G.heart = { r: 5, c: 4, n: 1 };
  for (const r of RESP) { r.res = r.t < from - 0.05 ? 'skip' : null; r.tj = null; r.short = false; r.done = false; r.acc = 0; }
  for (const c of CUES) { c.col = null; c.row = null; }
  Object.assign(G, { t: from, holdUntil: -9, pressed: false, holding: null, respI: 0, parts: [], texts: [], shots: [], pulses: [], rng: mulberry(99),
    col: 4, px: 4, armsUp: -9, ended: false, ptrs: new Set(), color: 0, stats: { me: 0, heart: 0 }, judge: null, missT: -9, lastCol: -1 });
}
const cellAt = (r, c) => G.grid[r * 10 + c];
const inHeart = (r, c) => { const h = G.heart; return r >= h.r && r < h.r + h.n && c >= h.c && c < h.c + h.n; };
const countNO = () => { let n = 0; for (const x of G.grid) if (x) n++; return n; };

/* ---------------- tria de la columna de cada senyal ---------------- */
function lowestNO(c) { for (let r = 9; r >= 0; r--) if (cellAt(r, c)) return r; return -1; }
function assignTarget(cue) {
  if (cue.col !== null) return;
  if (cue.t === 'cor') { const h = G.heart; cue.col = h.c + Math.floor((h.n - 1) / 2); cue.row = -1; return; }
  let best = null;
  for (let c = 0; c < 10; c++) {
    if (c === G.lastCol) continue;
    const r = lowestNO(c); if (r < 0) continue;
    const sc = r * 10 - Math.abs(c - G.col) * 2 + G.rng() * 12;
    if (!best || sc > best.sc) best = { c, r, sc };
  }
  if (!best) { const h = G.heart; cue.col = h.c + Math.floor((h.n - 1) / 2); cue.row = -1; }   // ja no queden NO: dispara al cor
  else { cue.col = best.c; cue.row = best.r; }
  G.lastCol = cue.col;
}

/* ---------------- judici ---------------- */
function activeHold(t) { const r = G.holding; return r && t < r.tEnd ? r : null; }
function press(t) {
  if (G.state !== 'play' || t < G.holdUntil - 0.05) return;
  G.pressed = true;
  // 1) el cor: finestra ampla; si ja l'estaves mantenint i havies aixecat el dit, el tornes a agafar
  if (activeHold(t)) return;
  for (let i = Math.max(0, G.respI - 2); i < RESP.length; i++) {
    const r = RESP[i]; if (r.t > t + HOLD.early) break;
    if (!r.hold || r.res) continue;
    if (t >= r.t - HOLD.early && t <= r.t + HOLD.late) { const d = t - r.t; judge(r, Math.abs(d) <= HOLD.perf ? 'p' : 'b'); G.holding = r; return; }
  }
  // 2) els trets
  let best = null;
  for (let i = Math.max(0, G.respI - 2); i < RESP.length; i++) {
    const r = RESP[i]; if (r.t > t + WIN.be) break;
    if (r.res || r.hold) continue;
    const d = Math.abs(t - r.t); if (d <= WIN.be && (!best || d < Math.abs(t - best.t))) best = r;
  }
  if (!best) { addText(G.px + 0.5, PROW - 1.2, 'ESPERA EL 1, 2…', DIM, 0.7); return; }
  const d = t - best.t, perf = Math.abs(d) <= WIN.perf;
  if (P.dt) addText(G.px + 0.5, PROW - 2.2, (d >= 0 ? '+' : '') + Math.round(d * 1000) + ' ms', DIM, 0.9);
  judge(best, perf ? 'p' : 'b');
}
function release(t) { G.pressed = false; }   // el cor no falla en aixecar el dit: només deixa d'omplir-se
function judge(r, res) {
  r.res = res; r.tj = G.t;
  const c = r.c;
  G.judge = { s: res === 'p' ? 'PERFECTE' : 'BÉ', col: res === 'p' ? RED2 : INK, t: G.t };
  C.blip(res === 'p' ? 1320 : 880, 0.05, 0.03);
  if (c.t === 'tret') fire(c);
  else { G.pulses.push({ t: G.t, big: true }); r.acc = 0; }
}
function fire(c) {
  G.armsUp = G.t;
  if (c.row >= 0 && cellAt(c.row, c.col)) {
    G.grid[c.row * 10 + c.col] = null; G.stats.me++;
    G.shots.push({ c: c.col, y1: FY0 + c.row + 0.5, t: G.t });
    burst(c.col + 0.5, FY0 + c.row + 0.5, INK, 10);
  } else {
    const h = G.heart; G.shots.push({ c: c.col, y1: FY0 + h.r + h.n - 0.2, t: G.t });
    G.pulses.push({ t: G.t, big: true }); burst(c.col + 0.5, FY0 + h.r + h.n - 0.5, RED2, 8);
  }
}
function growHeart(label) {
  const h = G.heart; if (h.n >= HEART_MAX) { G.pulses.push({ t: G.t, big: true, strong: true }); if (label) addText(heartC().x, FY0 + 11.3, label, RED2, 2.4, true); return; }
  const n = h.n + 1; let best = null;
  for (const [nr, nc] of [[h.r, h.c], [h.r - 1, h.c], [h.r, h.c - 1], [h.r - 1, h.c - 1]]) {
    if (nr < 0 || nc < 0 || nr + n > 10 || nc + n > 10) continue;
    const d = Math.abs(nr + n / 2 - 5) + Math.abs(nc + n / 2 - 4.5);
    if (!best || d < best.d) best = { nr, nc, d };
  }
  if (!best) return;
  Object.assign(h, { r: best.nr, c: best.nc, n });
  for (let r = h.r; r < h.r + n; r++) for (let c = h.c; c < h.c + n; c++) if (cellAt(r, c)) { G.grid[r * 10 + c] = null; G.stats.heart++; burst(c + 0.5, FY0 + r + 0.5, RED2, 4); }
  G.pulses.push({ t: G.t, big: true, strong: true });
  if (label) addText(heartC().x, FY0 + 11.3, label, RED2, 2.4, true);
  C.blip(110, 0.25, 0.12, 'sine');
}
function update(now) {
  const st = Math.max(now, G.holdUntil), dt = clamp(st - G.t, 0, 0.1);
  G.t = st;
  if (now < G.holdUntil) return;
  // cada senyal tria la seva columna dos cops abans del primer parpelleig
  for (const c of CUES) { if (c.w0 > st) break; if (c.col === null && st < c.tR) assignTarget(c); }
  if (G.auto) for (const r of RESP) { if (r.res || r.t > st) continue; if (st - r.t < 0.25) { judge(r, 'p'); if (r.hold) { G.holding = r; G.pressed = true; } } }
  // si el dit ja era a la pantalla quan arriba el cop del cor, també compta
  for (let i = G.respI; i < RESP.length; i++) { const r = RESP[i]; if (r.t > st) break; if (r.hold && !r.res && G.pressed && st - r.t < HOLD.late) { judge(r, 'b'); G.holding = r; } }
  while (G.respI < RESP.length && RESP[G.respI].t < st - (RESP[G.respI].hold ? HOLD.late : WIN.be)) {
    const r = RESP[G.respI++];
    if (!r.res) { r.res = 'm'; G.missT = st; G.lastMiss = r; if (r.c.t === 'tret' && r.c.row >= 0) addText(r.c.col + 0.5, FY0 + r.c.row + 0.5, 'NO!', RED2, 0.8); }
  }
  // el cor s'omple mentre el dit és a la pantalla; al final, creix si s'ha mantingut com a mínim el 60 %
  const hr = G.holding;
  if (hr && G.pressed && st > hr.t) hr.acc += Math.min(dt, st - hr.t);
  if (hr && st >= hr.tEnd) {
    G.holding = null; hr.done = true; if (G.auto) G.pressed = false;
    if (hr.acc >= HOLD.need * (hr.tEnd - hr.t)) growHeart(hr.c.lab);
    else { hr.short = true; addText(heartC().x, FY0 + 11.3, 'EL COR DUBTA… MANTÉN MÉS ESTONA', DIM, 1.4); }
  }
  if (st >= beatAt(0) && N.pont && beatAt(st) >= N.pont[0]) G.color = clamp((beatAt(st) - N.pont[0]) / (N.pont[1] - N.pont[0]) * 5, G.color, 5);
  if (!G.ended && st >= T_END) { G.ended = true; showEnd(); }
}

/* ---------------- dibuix ---------------- */
const cv = document.getElementById('c'), g = cv.getContext('2d');
let W = 0, H = 0, DPR = 1;
const L = { cell: 30, fx: 0, fy: 0, sat: 0, sab: 0, lyrTop: 60 };
function safe() { const d = document.createElement('div'); d.style.cssText = 'position:fixed;top:0;left:0;padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom);visibility:hidden'; document.body.appendChild(d); const cs = getComputedStyle(d); const r = [parseFloat(cs.paddingTop) || 0, parseFloat(cs.paddingBottom) || 0]; d.remove(); return r; }
function layout() {
  W = innerWidth; H = innerHeight; DPR = Math.min(2, devicePixelRatio || 1);
  cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR); g.setTransform(DPR, 0, 0, DPR, 0, 0);
  [L.sat, L.sab] = safe();
  const hud = 62 + L.sat, lyr = 54, availH = H - hud - lyr - L.sab - 8;
  L.cell = Math.max(14, Math.floor(Math.min((W - 20) / (COLS + 1.7), availH / ROWS)));
  L.fx = Math.round((W - L.cell * (COLS + 1.7)) / 2 + L.cell * 1.7);
  L.fy = Math.round(hud + lyr + Math.max(0, (availH - L.cell * ROWS) / 2));
  L.hud = hud; L.lyrTop = Math.max(hud + 2, L.fy - 50);
  const ly = $('lyric'); ly.style.top = L.lyrTop + 'px'; ly.style.fontSize = Math.round(clamp(W / 17, 20, 30)) + 'px';
}
addEventListener('resize', layout);
const sx = c => L.fx + c * L.cell, sy = r => L.fy + r * L.cell;
const heartC = () => { const h = G.heart; return { x: h.c + h.n / 2, y: FY0 + h.r + h.n / 2 }; };
let grain = null, grainPat = null;
function makeGrain() {
  grain = document.createElement('canvas'); grain.width = grain.height = 128;
  const q = grain.getContext('2d'), im = q.createImageData(128, 128), r = mulberry(7);
  for (let i = 0; i < im.data.length; i += 4) { const v = r() * 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 10; }
  q.putImageData(im, 0, 0); for (let y = 0; y < 128; y += 3) { q.fillStyle = 'rgba(0,0,0,0.18)'; q.fillRect(0, y, 128, 1); }
}
const HEART = ['..XX...XX..', '.XXXX.XXXX.', 'XXXXXXXXXXX', 'XXXXXXXXXXX', 'XXXXXXXXXXX', '.XXXXXXXXX.', '..XXXXXXX..', '...XXXXX...', '....XXX....', '.....X.....'];
function drawPixHeart(cx, cy, size, col) {
  const px = size / 11, x0 = cx - size / 2, y0 = cy - size * 0.47; g.fillStyle = col;
  for (let r = 0; r < 10; r++) for (let c = 0; c < 11; c++) if (HEART[r][c] === 'X') { const xa = Math.round(x0 + c * px), xb = Math.round(x0 + (c + 1) * px), ya = Math.round(y0 + r * px), yb = Math.round(y0 + (r + 1) * px); g.fillRect(xa, ya, xb - xa, yb - ya); }
}
const MAN = ['..XXX..', '..XXX..', '...X...', '.XXXXX.', 'X.XXX.X', 'X.XXX.X', '..X.X..', '..X.X..', '.XX.XX.'];
const MAN_UP = ['X.XXX.X', 'X.XXX.X', 'X..X..X', '.XXXXX.', '..XXX..', '..XXX..', '..X.X..', '..X.X..', '.XX.XX.'];
function drawMan(cx, by, size, col, up) { const p = size / 9, S = up ? MAN_UP : MAN; g.fillStyle = col; for (let r = 0; r < 9; r++) for (let c = 0; c < 7; c++) if (S[r][c] === 'X') g.fillRect(Math.round(cx - 3.5 * p + c * p), Math.round(by - 9 * p + r * p), Math.ceil(p), Math.ceil(p)); }
function noColor(i, t) { if (G.color <= 0.05) return INK; const s = G.color / 5, hue = (i * 37 + t * 20) % 360; return `hsl(${hue},${Math.round(70 * s)}%,${Math.round(lerp(88, 66, s))}%)`; }
function font(sz) { g.font = `${Math.round(sz)}px ${FONT}`; }
function boxText(s, x, y, sz, fg, bg) { font(sz); const w = g.measureText(s).width + sz * 0.8; g.fillStyle = bg; g.fillRect(x - w / 2, y - sz * 0.55, w, sz * 1.1); g.fillStyle = fg; g.fillText(s, x, y); }

function curCue(t) { let cur = null; for (const c of CUES) { if (c.w0 > t) break; if (t <= c.w1) { cur = c; if (!c.resp.res || t < c.tR + 0.3) break; } } return cur; }
function draw(now) {
  const t = G.state === 'play' || G.state === 'pause' || G.state === 'end' ? G.t : now;
  g.setTransform(DPR, 0, 0, DPR, 0, 0);
  g.fillStyle = BG; g.fillRect(0, 0, W, H);
  const cs = L.cell, cue = curCue(t), kb = beatAt(t);
  // barra de percentatge (com a la portada)
  drawBar();
  // NO
  const fsz = Math.round(cs * 0.82); font(fsz); g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let r = 0; r < 10; r++) for (let c = 0; c < 10; c++) {
    const x = cellAt(r, c); if (!x) continue;
    let X = sx(c) + cs / 2, Y = sy(FY0 + r) + cs / 2, col = noColor(r * 10 + c, t);
    if (cue && cue.t === 'tret' && cue.col === c && cue.row === r) {
      // l'objectiu: parpelleja als dos avisos i tremola si falles
      let fl = 0; for (const ct of cue.ct) { const d = t - ct; if (d >= -0.01 && d < 0.22) fl = 1; }
      if (cue.resp.res === 'm' && t - cue.tR < 0.7) { X += Math.sin(t * 70) * 3; col = RED2; }
      else if (fl) { g.fillStyle = RED; g.fillRect(sx(c) + 2, sy(FY0 + r) + 2, cs - 4, cs - 4); col = INK; }
      else col = RED2;
    }
    g.fillStyle = col; g.fillText('NO', X, Y);
  }
  // raig de la columna objectiu
  if (cue && G.state === 'play') {
    const y0 = cue.row >= 0 ? sy(FY0 + cue.row + 1) : sy(FY0 + G.heart.r + G.heart.n), y1 = sy(PROW);
    const a = t < cue.tR + 0.1 ? 0.10 : 0;
    if (a > 0 && cue.t === 'tret') { g.fillStyle = `rgba(233,227,211,${a})`; g.fillRect(sx(cue.col) + 2, y0, cs - 4, y1 - y0); }
    if (cue.lab && t < cue.tR + 0.4 && cue.row >= 0) boxText(cue.lab, clamp(sx(cue.col) + cs / 2, sx(0) + 70, sx(10) - 70), sy(FY0 + cue.row) - cs * 0.45, cs * 0.6, INK, RED);
  }
  drawHeart(t, cue);
  // trets
  for (const s of G.shots) {
    const a = 1 - (t - s.t) / 0.18; if (a <= 0) continue;
    const X = sx(s.c) + cs / 2, y0 = sy(PROW) - cs * 0.1, y1 = sy(s.y1);
    g.globalAlpha = a; g.fillStyle = RED2; g.fillRect(X - 2, y1, 4, y0 - y1); g.fillStyle = INK; g.fillRect(X - 1, y1, 2, y0 - y1); g.globalAlpha = 1;
  }
  G.shots = G.shots.filter(s => t - s.t < 0.2);
  // el noi va cap a la columna de la senyal
  if (cue && cue.col !== null) G.col = cue.col;
  G.px += (G.col - G.px) * 0.18; if (Math.abs(G.col - G.px) < 0.01) G.px = G.col;
  const holdingNow = G.holding && t < G.holding.tEnd;
  drawMan(sx(G.px) + cs / 2, sy(PROW + 1) - 1, cs * 0.95, t - G.missT < 0.5 ? DIM : INK, t - G.armsUp < 0.15 || holdingNow);
  // compte: 1, 2… i TOCA
  if (cue && G.state === 'play') drawCount(cue, t);
  // partícules i textos
  for (const p of G.parts) { const u = (t - p.t0) / p.life; if (u >= 1 || u < 0) { p.dead = true; continue; } const x = p.x + p.vx * (t - p.t0), y = p.y + p.vy * (t - p.t0) + 3 * (t - p.t0) ** 2; g.globalAlpha = 1 - u; g.fillStyle = p.col; g.fillRect(sx(x) - 2, sy(y) - 2, 4, 4); g.globalAlpha = 1; }
  G.parts = G.parts.filter(p => !p.dead);
  for (const q of G.texts) {
    const u = (t - q.t0) / q.life; if (u >= 1 || u < -0.05) { q.dead = true; continue; }
    g.globalAlpha = u < 0.75 ? 1 : (1 - u) / 0.25; const X = clamp(sx(q.x), sx(0) + 80, sx(10) - 80);
    if (q.big) boxText(q.s, X, sy(q.y), cs * 0.72, INK, RED); else { font(cs * 0.62); g.fillStyle = q.col; g.fillText(q.s, X, sy(q.y) - u * cs * 0.6); }
    g.globalAlpha = 1;
  }
  G.texts = G.texts.filter(q => !q.dead);
  if (G.judge && t - G.judge.t < 0.45) { g.globalAlpha = 1 - (t - G.judge.t) / 0.45; font(cs * 0.62); g.fillStyle = G.judge.col; g.fillText(G.judge.s, clamp(sx(G.px) + cs / 2, sx(0) + 50, sx(10) - 50), sy(PROW) - cs * 1.9); g.globalAlpha = 1; }
  // «Estic X % segur» a les tornades
  for (const kb0 of N.segur) { const d = kb - kb0; if (d >= 0 && d < 8) { g.globalAlpha = d < 6 ? 1 : (8 - d) / 2; boxText(`ESTIC ${countNO()}% SEGUR`, sx(5), sy(FY0) - cs * 0.55, cs * 0.72, INK, RED); g.globalAlpha = 1; } }
  // indicacions fixes a sota
  drawHint(t, cue);
  if (G.state === 'play' && now < G.holdUntil) { const n = Math.ceil((G.holdUntil - now) / BEAT); boxText(n <= 4 ? String(n) : 'PREPARA\'T', sx(5), sy(12.5), cs * 1.1, INK, RED); }
  drawHud(t);
  if (!grainPat) grainPat = g.createPattern(grain, 'repeat');
  g.globalAlpha = 0.9; g.fillStyle = grainPat; g.fillRect(0, 0, W, H); g.globalAlpha = 1;
}
function drawCount(cue, t) {
  const cs = L.cell, X = sx(G.px) + cs / 2, Y = sy(PROW) - cs * 0.95;
  if (t < cue.ct[0] - 2 * BEAT || t > cue.tR + 0.35) return;
  const hold = cue.t === 'cor';
  if (hold) return;   // el compte del cor es dibuixa al cor
  // tres marques: 1, 2 i el tret
  for (let i = 0; i < 3; i++) {
    const tt = i < 2 ? cue.ct[i] : cue.tR, on = t >= tt - 0.02, x = X + (i - 1) * cs * 0.9;
    g.strokeStyle = i === 2 ? RED2 : INK; g.lineWidth = 2;
    g.beginPath(); g.arc(x, Y, i === 2 ? cs * 0.32 : cs * 0.22, 0, Math.PI * 2);
    if (on) { g.fillStyle = i === 2 ? RED2 : INK; g.fill(); } else g.stroke();
  }
  font(cs * 0.6); g.fillStyle = INK;
  let s = '';
  if (t >= cue.ct[0] - 0.02 && t < cue.ct[1] - 0.02) s = '1';
  else if (t >= cue.ct[1] - 0.02 && t < cue.tR - 0.12) s = '2';
  if (s) g.fillText(s, X, Y - cs * 0.8);
  // anell que es tanca just al cop del tret
  if (t >= cue.ct[1] && t <= cue.tR + 0.05) {
    const u = clamp((t - cue.ct[1]) / (cue.tR - cue.ct[1]), 0, 1), R = lerp(cs * 1.6, cs * 0.55, u);
    g.strokeStyle = RED2; g.lineWidth = 3; g.globalAlpha = 0.4 + 0.6 * u; g.beginPath(); g.arc(X, sy(PROW) + cs * 0.45, R, 0, Math.PI * 2); g.stroke(); g.globalAlpha = 1;
  }
  if (Math.abs(t - cue.tR) < 0.16 && !cue.resp.res) boxText('TOCA!', X, Y - cs * 0.8, cs * 0.75, INK, RED);
}
function drawHeart(t, cue) {
  const h = G.heart, cs = L.cell;
  const X = sx(h.c) + h.n * cs / 2, Y = sy(FY0 + h.r) + h.n * cs / 2;
  let sc = 1, glow = 0;
  // el cor batega a la meitat del tempo (79 BPM)
  const kb = beatAt(t) - (beatAt(t) >= N.cinc + 5 ? 1 : 0), ph = kb - 2 * Math.floor(kb / 2); sc += 0.05 * Math.exp(-ph * 6);
  for (const p of G.pulses) { const d = t - p.t; if (d < 0 || d > 0.6) continue; const k = Math.exp(-d / 0.12); sc += (p.strong ? 0.2 : 0.1) * k; if (p.strong) glow = Math.max(glow, k); }
  G.pulses = G.pulses.filter(p => t - p.t < 0.8);
  const hc = cue && cue.t === 'cor' ? cue : null;
  if (hc) { for (const ct of hc.ct) { const d = t - ct; if (d >= -0.01 && d < 0.25) { sc += 0.15; glow = Math.max(glow, 1 - d / 0.25); } } }
  if (glow > 0.01) { const rg = g.createRadialGradient(X, Y, 0, X, Y, h.n * cs * 1.2); rg.addColorStop(0, `rgba(255,74,58,${(0.35 * glow).toFixed(3)})`); rg.addColorStop(1, 'rgba(255,74,58,0)'); g.fillStyle = rg; g.fillRect(X - h.n * cs * 2, Y - h.n * cs * 2, h.n * cs * 4, h.n * cs * 4); }
  drawPixHeart(X, Y, h.n * cs * 0.92 * sc, RED);
  if (!hc || G.state !== 'play') return;
  // compte del cor i anell de «mantén»
  const R0 = h.n * cs * 0.75 + cs * 0.4;
  if (t >= hc.ct[0] - 0.02 && t < hc.tR - 0.1) { font(cs * 0.75); g.fillStyle = INK; g.fillText(t < hc.ct[1] - 0.02 ? '1' : '2', X, Y - R0 - cs * 0.3); }
  if (t >= hc.ct[1] && t < hc.tR) { const u = clamp((t - hc.ct[1]) / (hc.tR - hc.ct[1]), 0, 1); g.strokeStyle = RED2; g.lineWidth = 3; g.globalAlpha = 0.4 + 0.6 * u; g.beginPath(); g.arc(X, Y, lerp(R0 * 2, R0, u), 0, Math.PI * 2); g.stroke(); g.globalAlpha = 1; }
  if (t >= hc.tR - HOLD.early && t <= hc.tEnd + 0.1) {
    const r = hc.resp, holding = G.holding === r, need = HOLD.need * (hc.tEnd - hc.tR), u = clamp(r.acc / need, 0, 1);
    g.strokeStyle = LINE; g.lineWidth = 6; g.beginPath(); g.arc(X, Y, R0, 0, Math.PI * 2); g.stroke();
    if (r.res && r.res !== 'm') { g.strokeStyle = RED2; g.beginPath(); g.arc(X, Y, R0, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * u); g.stroke(); }
    if (holding && G.pressed) { const rg = g.createRadialGradient(X, Y, 0, X, Y, R0 * 1.3); rg.addColorStop(0, 'rgba(255,74,58,0.28)'); rg.addColorStop(1, 'rgba(255,74,58,0)'); g.fillStyle = rg; g.fillRect(X - R0 * 1.4, Y - R0 * 1.4, R0 * 2.8, R0 * 2.8); }
    let s = '';
    if (!r.res) s = 'ARA: PREM I MANTÉN!';
    else if (holding) s = u >= 1 ? 'JA HO TENS!' : G.pressed ? 'MANTÉN…' : 'TORNA A PRÉMER!';
    if (s) boxText(s, X, Y + R0 + cs * 0.6, cs * 0.75, INK, RED);
  }
}
function drawHint(t, cue) {   // indicació fixa a sota, dins d'un requadre ben visible
  if (G.state !== 'play') return;
  const cs = L.cell, y = sy(PROW + 2.3);
  let s, hot = false;
  const hc = cue && cue.t === 'cor' ? cue : null;
  if (hc && G.holding === hc.resp) { s = G.pressed ? 'MANTÉN EL DIT A LA PANTALLA' : 'TORNA A PRÉMER I MANTÉN'; hot = true; }
  else if (hc) { s = 'EL COR BATEGA: 1, 2… I MANTÉN PREMUT'; hot = true; }
  else if (beatAt(t) < 26) s = cue && cue.c[0] < 30 ? 'MIRA: 1, 2… I AL 3r COP, TOCA' : 'UNA COLUMNA PARPELLEJARÀ';
  else s = '1, 2… I TOCA AL TERCER COP';
  let sz = cs * 0.72; font(sz);
  const maxW = Math.min(W - 16, sx(COLS) - sx(0) + cs * 1.6), tw = g.measureText(s).width;
  if (tw + sz * 1.4 > maxW) { sz *= (maxW - sz * 1.4) / tw; font(sz); }
  const w = Math.min(maxW, g.measureText(s).width + sz * 1.4), h = Math.max(sz, cs * 0.6) * 1.45, x = sx(5) - w / 2;
  const col = hot ? RED2 : INK;
  g.fillStyle = hot ? 'rgba(200,35,26,0.22)' : 'rgba(233,227,211,0.10)'; g.fillRect(x, y - h / 2, w, h);
  g.strokeStyle = col; g.lineWidth = 2; g.strokeRect(x + 1, y - h / 2 + 1, w - 2, h - 2);
  g.fillStyle = col; g.fillText(s, sx(5), y + 1);
}
function drawBar() {
  const cs = L.cell, x = L.fx - cs * 1.35, w = Math.max(8, cs * 0.62), y0 = sy(FY0), y1 = sy(FY0 + 10), h = y1 - y0;
  const pct = countNO();
  g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.roundRect ? g.roundRect(x, y0, w, h, 6) : g.rect(x, y0, w, h); g.stroke();
  const fh = (h - 8) * pct / 100; g.fillStyle = RED; g.fillRect(x + 4, y1 - 4 - fh, w - 8, fh);
  g.fillStyle = 'rgba(0,0,0,0.28)'; for (let yy = y1 - 4 - fh; yy < y1 - 4; yy += 3) g.fillRect(x + 4, yy, w - 8, 1);
}
function drawHud(t) {
  const pct = G.grid ? countNO() : 99, top = L.sat + 8;
  const zh = L.lyrTop - L.sat, tall = zh > 140 && W < 700;
  const big = Math.round(tall ? clamp(zh * 0.36, 48, 92) : clamp(W / 10, 34, 48));
  g.textBaseline = 'alphabetic'; g.textAlign = 'left';
  font(big); const s1 = pct + '%', w1 = g.measureText(s1).width; font(big * 0.78); const w2 = g.measureText(' segur').width;
  const tx = tall ? (W - w1 - w2) / 2 : 14, ty = tall ? L.sat + zh * 0.62 : top + 36;
  font(big); g.fillStyle = RED2; g.fillText(s1, tx, ty); font(big * 0.78); g.fillStyle = INK; g.fillText(' segur', tx + w1, ty);
  g.textBaseline = 'middle'; g.textAlign = 'center';
}
function burst(x, y, col, n) { for (let i = 0; i < n; i++) { const a = G.rng() * Math.PI * 2, v = 1 + G.rng() * 2.5; G.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1, t0: G.t, life: 0.5 + G.rng() * 0.3, col }); } }
function addText(x, y, s, col, life, big) { G.texts.push({ x, y, s, col, t0: G.t, life: life || 1, big }); }

/* ---------------- final ---------------- */
function showEnd() {
  if (G.state === 'end') return;
  G.state = 'end'; C.stop(1.2); C.keepAwake(false);
  const p = countNO(); let hit = 0, perf = 0, tot = 0;
  for (const r of RESP) { if (r.res === 'skip') continue; tot++; if (r.res === 'p') { perf++; hit++; } else if (r.res === 'b') hit++; }
  $('endPct').textContent = p + '%';
  $('endLine').textContent = p === 0 ? 'Ni un sol NO. T\'estimo.' : p <= 20 ? 'Ja no n\'estic tan segur.' : p <= 50 ? 'Potser i només potser…' : 'Però no sé explicar per què em pregunto on estaràs.';
  $('endStats').textContent = `Encerts: ${hit} de ${tot} · perfectes: ${perf} · NO trencats pel noi: ${G.stats.me}, pel cor: ${G.stats.heart}`;
  G.finalPct = p; show('end');
}

/* ---------------- lletra ---------------- */
let lyrShown = -2;
const lineEnd = i => i + 1 < lineT.length ? lineT[i + 1] : lineT[i] + 4;
function updateLyric(t) {
  const el = $('lyric');
  if (!G.showLyr || !LYR.length || (G.state !== 'play' && G.state !== 'pause')) { if (lyrShown !== -2) { el.innerHTML = ''; lyrShown = -2; } return; }
  let i = -1; for (let k = 0; k < lineT.length; k++) if (lineT[k] <= t + 0.05) i = k; else break;
  if (i >= 0 && t > lineEnd(i) + 3) i = -1;
  if (i === lyrShown) return; lyrShown = i;
  el.innerHTML = i >= 0 && LYR[i] ? esc(LYR[i]).replace(/99%/g, '<b>99%</b>').replace(/^(No|Potser)\b/, '<b>$1</b>') : '';
}
const esc = s => s.replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

/* ---------------- interfície ---------------- */
function $(id) { return document.getElementById(id); }
const OVS = ['title', 'how', 'calib', 'pause', 'end'];
function show(id) { for (const o of OVS) $(o).hidden = o !== id; $('btnPause').hidden = !(id === null && G.state === 'play'); }
function startGame() {
  C.unlock(); const from = P.t || 0; resetGame(from);
  G.auto = $('optAuto').checked || P.demo; G.state = 'play';
  show(null); C.play(from); C.keepAwake(true);
}
function pauseGame() {
  if (G.state !== 'play') return;
  G.state = 'pause'; G.pausedT = Math.max(C.time(), G.holdUntil); C.stop(0.15); C.keepAwake(false);
  if (G.holding) { G.holding.short = true; G.holding.done = true; G.holding = null; }
  G.pressed = false; G.ptrs.clear();
  $('adjV').textContent = C.ajust + ' ms'; show('pause');
}
function resumeGame() {
  if (G.state !== 'pause') return;
  C.unlock(); G.state = 'play'; G.holdUntil = G.pausedT; show(null);
  C.play(Math.max(0, G.pausedT - 4 * BEAT)); C.keepAwake(true);
}
C.onHidden(() => { if (G.state === 'play') pauseGame(); });

function bindUi() {
  $('btnPlay').onclick = () => startGame();
  $('btnHow').onclick = () => show('how');
  $('btnHowOk').onclick = () => show('title');
  $('btnPause').onclick = () => pauseGame();
  $('btnResume').onclick = () => resumeGame();
  $('btnRestart').onclick = () => { C.stop(0.1); startGame(); };
  $('btnAgain').onclick = () => startGame();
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
  let cal = null;
  $('btnCal').onclick = () => { $('calMsg').innerHTML = 'Ajust actual: ' + C.ajust + ' ms'; $('calDots').textContent = '· '.repeat(16); show('calib'); };
  $('btnCalGo').onclick = () => {
    if (cal) cal.cancel(); const dots = Array(16).fill('·');
    $('calDots').textContent = dots.join(' '); $('calMsg').textContent = 'Escolta i toca…';
    cal = C.calibrate({
      onBeat: i => { $('calPad').classList.add('on'); setTimeout(() => $('calPad').classList.remove('on'), 90); dots[i] = '○'; $('calDots').textContent = dots.join(' '); },
      onTap: () => { const k = dots.indexOf('○'); if (k >= 0) dots[k] = '●'; $('calDots').textContent = dots.join(' '); },
      onDone: ms => { cal = null; $('calMsg').textContent = ms === null ? 'No he pogut mesurar-ho: torna-ho a provar tocant a cada clic.' : 'Fet. Ajust desat en aquest aparell: ' + ms + ' ms'; }
    });
  };
  $('calPad').addEventListener('pointerdown', e => { e.preventDefault(); if (cal) cal.tap(e.timeStamp); });
  $('btnCalOk').onclick = () => { if (cal) { cal.cancel(); cal = null; } show('title'); };
  // pantalla tàctil: es compten els dits que hi ha a sobre; un «pointercancel» del mòbil no deixa anar el cor
  cv.addEventListener('pointerdown', e => {
    if (G.state !== 'play' || G.auto) return; e.preventDefault();
    try { cv.setPointerCapture(e.pointerId); } catch (er) {}
    const first = G.ptrs.size === 0; G.ptrs.add(e.pointerId); if (first) press(C.timeAt(e.timeStamp));
  });
  const up = e => { if (!G.ptrs.delete(e.pointerId)) return; if (G.ptrs.size === 0 && G.state === 'play' && !G.auto) release(C.timeAt(e.timeStamp)); };
  cv.addEventListener('pointerup', up);
  cv.addEventListener('lostpointercapture', up);
  cv.addEventListener('contextmenu', e => e.preventDefault());
  const isKey = k => k === ' ' || k === 'Enter' || k === 'ArrowUp';
  addEventListener('keydown', e => {
    const k = e.key;
    if ((k === 'p' || k === 'P' || k === 'Escape') && G.state === 'play') { pauseGame(); e.preventDefault(); return; }
    if ((k === 'p' || k === 'P') && G.state === 'pause') { resumeGame(); e.preventDefault(); return; }
    if (G.state === 'play' && !G.auto && isKey(k)) { e.preventDefault(); if (!e.repeat) press(C.timeAt(e.timeStamp)); }
  });
  addEventListener('keyup', e => { if (G.state === 'play' && !G.auto && isKey(e.key)) release(C.timeAt(e.timeStamp)); });
}

/* ---------------- arrencada ---------------- */
async function boot() {
  makeGrain(); layout(); bindUi(); resetGame(0);
  try { const r = await fetch('lletra.txt', { cache: 'no-cache' }); if (r.ok) { const buf = await r.arrayBuffer(); let tx; try { tx = new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch (e) { tx = new TextDecoder('windows-1252').decode(buf); } LYR = tx.split(/\r?\n/).map(s => s.trim()).filter(Boolean); } } catch (e) {}
  if (document.fonts && document.fonts.load) { try { await Promise.race([document.fonts.load('20px VT323'), new Promise(r => setTimeout(r, 2500))]); } catch (e) {} }
  const btn = $('btnPlay');
  try { await C.load(p => { btn.textContent = 'Carregant la cançó… ' + Math.round(p * 100) + '%'; }); btn.disabled = false; btn.textContent = 'Juga'; }
  catch (e) { btn.textContent = 'No s\'ha pogut carregar la cançó'; }
  G.state = 'title';
  if (P.demo && P.rapid) startGame();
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
window.JOC = { G, RESP, CUES, start: startGame, countNO, beatT };
boot();
})();
