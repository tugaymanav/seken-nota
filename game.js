'use strict';
// Seken Nota — prototip. Top düşer, çubuklara çarptığı yerdeki şerit notayı çalar.

// ---------- Sabitler ----------
const W = 420, H = 720, TOP = 140;            // mantıksal boyut, oyun alanı TOP'tan başlar
const NOTE = {
  Do:  { f: 261.63, c: '#ff6b6b' },
  Re:  { f: 293.66, c: '#ffa94d' },
  Mi:  { f: 329.63, c: '#ffd43b' },
  Fa:  { f: 349.23, c: '#69db7c' },
  Sol: { f: 392.00, c: '#4dabf7' },
};
const G = 1500;              // yerçekimi px/s²
const R = 9;                 // top yarıçapı
const SUB = 1 / 480;         // fizik alt adımı
const MAX_T = 15;            // bir denemenin süre sınırı (s)
const SNAP = Math.PI / 12;   // çubuk açısı 15°'lik adımlara oturur
const TOL = 0.08;            // ritim toleransı: her aralıkta %8'e kadar sapma kusursuz sayılır

// Ode to Joy (Neşeye Övgü) — ilk cümle, vuruş süreleriyle
const ODE   = ['Mi','Mi','Fa','Sol','Sol','Fa','Mi','Re','Do','Do','Re','Mi','Mi','Re','Re'];
const ODE_B = [ 1,   1,   1,   1,    1,    1,   1,   1,   1,   1,   1,   1,  1.5, 0.5,  2 ];
const TRIAD = ['Do', 'Mi', 'Sol'], FIVE = ['Do', 'Re', 'Mi', 'Fa', 'Sol'];

// E: sekme katsayısı (düşük = top enerji kaybeder, daha kontrollü)
// preview: 'full' tüm yol görünür, 'short' ilk sekmeden sonraki kavise kadar, 'none' hiç
// rhythm: false ise ritim puanı gösterilmez, bitirmek 3 yıldız
function level(o) {
  const lv = { maxBars: 6, E: 1, preview: 'full', rhythm: true, ...o };
  lv.beats = o.beats || lv.notes.map(() => 1);
  lv.laneW = W / lv.lanes.length;
  lv.spawnX = (lv.lanes.indexOf(lv.notes[0]) + 0.5) * lv.laneW;
  return lv;
}
const ode = (part, n, lanes, E, preview, sub) => level({
  title: `Neşeye Övgü ${part}`, sub, lanes, E, preview,
  notes: ODE.slice(0, n), beats: ODE_B.slice(0, n), maxBars: Math.max(6, n + 2),
});
const LEVELS = [
  level({ title: 'Isınma 1 · Tek nota', sub: 'Topun düşeceği yere bir çubuk çiz', lanes: TRIAD, notes: ['Mi'], E: 0.8, rhythm: false, maxBars: 3 }),
  level({ title: 'Isınma 2 · Yana sek', sub: 'Eğik çubuk topu yana yollar', lanes: TRIAD, notes: ['Mi', 'Sol'], E: 0.8, rhythm: false, maxBars: 4 }),
  level({ title: 'Isınma 3 · Aynı nota iki kez', sub: 'Top aynı çubukta birden fazla sekebilir', lanes: TRIAD, notes: ['Mi', 'Mi'], E: 0.8, rhythm: false, maxBars: 4 }),
  level({ title: 'Isınma 4 · Merdiven', sub: 'Sırayla aşağı in: Sol, Mi, Do', lanes: TRIAD, notes: ['Sol', 'Mi', 'Do'], E: 0.8, rhythm: false, maxBars: 5 }),
  ode(1, 4,  ['Mi', 'Fa', 'Sol'],       0.8,  'full',  'İlk dört nota'),
  ode(2, 6,  ['Mi', 'Fa', 'Sol'],       0.85, 'full',  'Geri dönüş'),
  ode(3, 8,  ['Re', 'Mi', 'Fa', 'Sol'], 0.9,  'full',  'Yarım cümle · yeni şerit: Re'),
  ode(4, 11, FIVE,                      1,    'short', 'Do\'ya iniş · önizleme kısaldı'),
  ode(5, 15, FIVE,                      1,    'short', 'Tam cümle'),
];

// ---------- Kayıt ----------
const KEY = 'sekenNota.v2';
function loadSave() {
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.best) return { assisted: {}, ...s }; } catch (e) {}
  return { best: {}, layouts: {}, assisted: {} };
}
function persist() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} }
let save = loadSave();
const unlocked = i => i === 0 || !!save.best[i - 1];

// ---------- Durum ----------
let li = 0, LV = LEVELS[0];
let bars = [];            // {x1,y1,x2,y2}
let mode = 'edit';        // 'edit' | 'play'
let ball = null, sim = null, ghost = null, result = null, toast = null, listen = null;
let drag = null, acc = 0, lastFrame = 0, preview = null, previewKey = '', selected = null;
let playerBars = null, showingSol = false;      // çözüm gösterilirken oyuncunun kendi düzeni saklanır
const SOLUTIONS = window.SN_SOLUTIONS || {};

function loadLevel(i) {
  li = i; LV = LEVELS[i]; mode = 'edit'; sim = null; ghost = null; result = null; listen = null; previewKey = ''; selected = null;
  playerBars = null; showingSol = false;
  bars = (save.layouts[i] || []).map(b => ({ ...b }));
  updateUI();
}
function saveLayout() {
  save.layouts[li] = (showingSol ? playerBars : bars).map(({ x1, y1, x2, y2 }) => ({ x1, y1, x2, y2 }));
  persist();
}
// "Çözümü göster": ileride ödüllü reklam boost'u. Görülen seviye kalıcı olarak işaretlenir.
function toggleSolution() {
  if (mode === 'play' || !SOLUTIONS[li]) return;
  if (showingSol) { bars = playerBars; playerBars = null; showingSol = false; }
  else {
    playerBars = bars; bars = SOLUTIONS[li].map(b => ({ ...b })); showingSol = true;
    if (!save.assisted[li]) { save.assisted[li] = true; persist(); showToast('💡 Reklam izlenmiş sayılır · bu seviyenin skoru işaretlenir'); }
  }
  selected = null; ghost = null; result = null;
  updateUI();
}

// ---------- Ses ----------
let AC = null;
function ac() {
  if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)();
  if (AC.state === 'suspended') AC.resume();
  return AC;
}
function tone(type, f, vol, attack, decay, when = 0) {
  const a = ac(), t = a.currentTime + when;
  const g = a.createGain(); g.connect(a.destination);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
  const o = a.createOscillator(); o.type = type; o.frequency.value = f; o.connect(g);
  o.start(t); o.stop(t + decay + 0.05);
}
function playNote(f, vol = 0.45, when = 0) {      // marimba benzeri: gövde + kısa parlak tını
  tone('sine', f, vol, 0.005, 1.1, when);
  tone('sine', f * 4, vol * 0.22, 0.003, 0.16, when);
  tone('triangle', f * 2, vol * 0.12, 0.004, 0.4, when);
}
function playBuzz() { tone('sawtooth', 98, 0.12, 0.01, 0.25); tone('sawtooth', 104, 0.1, 0.01, 0.25); }
function playWin() { ['Do', 'Mi', 'Sol'].forEach((n, i) => playNote(NOTE[n].f * 2, 0.25, 0.25 + i * 0.09)); }

function playTarget() {
  const spb = 0.6;   // 100 BPM
  let t = 0; const times = [];
  LV.notes.forEach((n, i) => { times.push(t); playNote(NOTE[n].f, 0.45, t); t += LV.beats[i] * spb; });
  listen = { start: performance.now(), times, end: t };
}

// ---------- Geometri ----------
function closest(b, px, py) {
  const ux = b.x2 - b.x1, uy = b.y2 - b.y1, L2 = ux * ux + uy * uy || 1;
  let t = ((px - b.x1) * ux + (py - b.y1) * uy) / L2; t = Math.max(0, Math.min(1, t));
  return { x: b.x1 + ux * t, y: b.y1 + uy * t };
}
const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
const noteAt = x => LV.lanes[Math.max(0, Math.min(LV.lanes.length - 1, Math.floor(x / LV.laneW)))];

// ---------- Fizik (canlı oyun ve önizleme aynı kodu kullanır) ----------
function physStep(b, list, t, last, onHit) {
  b.vy += G * SUB; b.x += b.vx * SUB; b.y += b.vy * SUB;
  for (const bar of list) {
    const cp = closest(bar, b.x, b.y);
    const dx = b.x - cp.x, dy = b.y - cp.y, d = Math.hypot(dx, dy);
    if (d >= R) continue;
    let nx, ny;
    if (d < 1e-6) {
      const ux = bar.x2 - bar.x1, uy = bar.y2 - bar.y1, L = Math.hypot(ux, uy) || 1;
      nx = -uy / L; ny = ux / L;
      if (nx * b.vx + ny * b.vy > 0) { nx = -nx; ny = -ny; }
    } else { nx = dx / d; ny = dy / d; }
    b.x = cp.x + nx * R; b.y = cp.y + ny * R;
    const vn = b.vx * nx + b.vy * ny;
    if (vn < 0) {
      b.vx -= (1 + LV.E) * vn * nx; b.vy -= (1 + LV.E) * vn * ny;
      if (-vn > 80 && t - (last.get(bar) ?? -1) > 0.05) { last.set(bar, t); onHit(bar, cp); }
    }
  }
}
const offStage = b => b.y > H + 30 || b.x < -40 || b.x > W + 40;

function predict(list) {
  const b = { x: LV.spawnX, y: TOP + 14, vx: 0, vy: 0 }, last = new Map();
  const path = [{ x: b.x, y: b.y }], hits = [];
  const maxHits = LV.preview === 'short' ? 2 : LV.notes.length;
  let t = 0, still = 0, stop = false;
  for (let i = 0; i < MAX_T / SUB && !stop; i++) {     // canlı denemeyle aynı süre sınırı
    t += SUB;
    physStep(b, list, t, last, (bar, cp) => { hits.push({ x: cp.x, y: cp.y, note: noteAt(cp.x), t }); if (hits.length >= maxHits) stop = true; });
    if (i % 4 === 0) path.push({ x: b.x, y: b.y });
    if (offStage(b)) break;
    if (Math.hypot(b.vx, b.vy) < 30) { if ((still += SUB) > 0.5) break; } else still = 0;
  }
  path.push({ x: b.x, y: b.y });
  if (LV.preview === 'short') hits.length = Math.min(hits.length, 1);   // ikinci çarpışmanın notası gizli
  return { path, hits };
}
function currentPreview() {
  if (LV.preview === 'none') return null;
  const list = drag && drag.type === 'new' && dist(drag.x1, drag.y1, drag.x2, drag.y2) >= 20 ? [...bars, drag] : bars;
  const key = JSON.stringify(list.map(b => [b.x1, b.y1, b.x2, b.y2]));
  if (key !== previewKey) { previewKey = key; preview = predict(list); }
  return preview;
}

// ---------- Canlı deneme ----------
function startRun() {
  if (mode === 'play') { finish('Durduruldu'); sim.endAt = sim.t; return; }
  ac();
  bars.forEach(b => { b.flash = null; });
  ball = { x: LV.spawnX, y: TOP + 14, vx: 0, vy: 0 };
  sim = { t: 0, idx: 0, hits: [], path: [{ x: ball.x, y: ball.y }], last: new Map(), done: false, endAt: 0,
          failed: false, errIdx: -1, reason: '', endReason: '', still: 0 };
  result = null; listen = null; mode = 'play'; acc = 0;
  updateUI();
}
function finish(endReason = '') {
  if (sim.done) return;
  sim.done = true; sim.endReason = endReason;
  const ok = !sim.failed && sim.idx === LV.notes.length;
  sim.endAt = sim.t + (ok ? 0.7 : 0.4);
  if (ok) playWin();
}
function stopRun() {
  ghost = { path: sim.path, hits: sim.hits };
  result = buildResult();
  mode = 'edit'; ball = null;
  updateUI();
}
// Yanlış nota denemeyi bitirmez: kırmızı işaretlenir, top yoluna devam eder.
function onHit(bar, cp) {
  if (sim.done) return;
  const note = noteAt(cp.x), want = LV.notes[sim.idx], ok = note === want;
  sim.hits.push({ x: cp.x, y: cp.y, note, ok, t: sim.t });
  bar.flash = { c: ok ? NOTE[note].c : '#ff4d4f', at: performance.now() };
  playNote(NOTE[note].f);
  if (!ok) {
    playBuzz();
    if (!sim.failed) { sim.failed = true; sim.errIdx = sim.idx; sim.reason = `${sim.hits.length}. çarpışmada ${want} yerine ${note} çaldı`; }
    if (sim.hits.length > LV.notes.length + 6) finish();
    return;
  }
  sim.idx++;
  if (sim.idx === LV.notes.length) finish();
}
function step() {
  sim.t += SUB;
  physStep(ball, bars, sim.t, sim.last, onHit);
  if (sim.done) return;
  if (offStage(ball)) finish('Top sahneden çıktı');
  else if (sim.t > MAX_T) finish('Süre doldu');
  else if (Math.hypot(ball.vx, ball.vy) < 30) { if ((sim.still += SUB) > 0.8) finish('Top durdu'); }
  else sim.still = 0;
}

// ---------- Ritim puanı ----------
function rhythm(hits, beats) {
  if (hits.length < 2) return { acc: 100, bpm: 0 };
  const r = [];
  for (let i = 0; i < hits.length - 1; i++) r.push((hits[i + 1].t - hits[i].t) / beats[i]);
  const s = [...r].sort((a, b) => a - b), m = s.length >> 1;
  const tempo = s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;   // saniye / vuruş (tempo serbest)
  const err = r.reduce((a, x) => a + Math.max(0, Math.abs(x / tempo - 1) - TOL), 0) / r.length;
  return { acc: Math.round(Math.max(0, 1 - err * 3) * 100), bpm: Math.round(60 / tempo), devs: r.map(x => x / tempo - 1) };
}
// Ritim göstergesi: son deneme (çubuklar değişmediyse) ya da tam önizleme üzerinden hesaplanır
function meterData() {
  if (!LV.rhythm) return null;
  let hits;
  if (ghost) hits = ghost.hits;
  else if (LV.preview === 'full') { const pv = currentPreview(); hits = pv ? pv.hits : []; }
  else return { off: true };
  const good = [];                           // melodiyle uyuşan ilk notalar
  for (let i = 0; i < hits.length && i < LV.notes.length; i++) {
    if (hits[i].note !== LV.notes[i] || hits[i].ok === false) break;
    good.push(hits[i]);
  }
  if (good.length < 2) return { devs: [], complete: false, fromRun: !!ghost };
  const q = rhythm(good, LV.beats);
  return { devs: q.devs, complete: good.length === LV.notes.length, acc: q.acc, bpm: q.bpm, fromRun: !!ghost };
}
function buildResult() {
  const n = LV.notes.length;
  const ok = !sim.failed && sim.idx === n;
  if (!ok) return { ok: false, reason: sim.failed ? sim.reason : (sim.endReason || 'Melodi tamamlanmadı'), got: sim.idx, n, failed: sim.failed };
  const res = { ok: true, bars: bars.length, rhythmShown: LV.rhythm, wasLocked: !unlocked(li + 1) };
  if (LV.rhythm) {
    const { acc, bpm } = rhythm(sim.hits, LV.beats);
    res.acc = acc; res.bpm = bpm; res.tempoOk = bpm >= 40 && bpm <= 240;
    res.stars = 1 + (res.tempoOk && acc >= 75 ? 1 : 0) + (res.tempoOk && acc >= 90 ? 1 : 0);
  } else { res.acc = 100; res.stars = 3; }
  res.assisted = !!save.assisted[li];
  const old = save.best[li];
  const better = !old || res.stars > old.stars || (res.stars === old.stars && (res.acc > old.acc || (res.acc === old.acc && res.bars < old.bars)));
  const keepClean = old && !old.assisted && res.assisted;      // yardımsız rekor, yardımlı skorla ezilmez
  if (better && !keepClean) {
    save.best[li] = { stars: res.stars, acc: res.acc, bars: res.bars, assisted: res.assisted }; res.record = !!old && !res.assisted; persist();
  }
  res.newUnlock = res.wasLocked && li + 1 < LEVELS.length;
  return res;
}

// ---------- Girdi ----------
const cv = document.getElementById('c');
const ctx = cv.getContext('2d');
let scale = 1;
function toLocal(e) { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / scale, y: (e.clientY - r.top) / scale }; }
const clampY = y => Math.max(TOP + 4, Math.min(H - 4, y));
const clampX = x => Math.max(2, Math.min(W - 2, x));
function showToast(msg) { toast = { msg, at: performance.now() }; }
// (ax,ay) sabit uç; p'yi açısı 15°'nin katı olacak şekilde yerleştir, uzunluğu koru
function snapped(ax, ay, px, py) {
  const len = dist(ax, ay, px, py);
  if (len < 1) return { x: px, y: py };
  const a = Math.round(Math.atan2(py - ay, px - ax) / SNAP) * SNAP;
  return { x: clampX(ax + Math.cos(a) * len), y: clampY(ay + Math.sin(a) * len) };
}
function tiltDeg(b) {                // yataya göre eğim, -90..90
  let a = Math.atan2(b.y2 - b.y1, b.x2 - b.x1) * 180 / Math.PI;
  if (a > 90) a -= 180; if (a < -90) a += 180;
  return Math.round(a);
}

cv.addEventListener('pointerdown', e => {
  if (mode === 'play') return;
  if (result) { result = null; return; }
  const p = toLocal(e);
  cv.setPointerCapture(e.pointerId);
  for (let i = bars.length - 1; i >= 0; i--) {
    const b = bars[i];
    if (dist(p.x, p.y, b.x1, b.y1) < 14) { drag = { type: 'end', bar: b, k: 1 }; selected = b; updateUI(); return; }
    if (dist(p.x, p.y, b.x2, b.y2) < 14) { drag = { type: 'end', bar: b, k: 2 }; selected = b; updateUI(); return; }
  }
  for (let i = bars.length - 1; i >= 0; i--) {
    const b = bars[i], cp = closest(b, p.x, p.y);
    if (dist(p.x, p.y, cp.x, cp.y) < 10) { drag = { type: 'move', bar: b, sx: p.x, sy: p.y, o: { ...b }, moved: false }; selected = b; updateUI(); return; }
  }
  if (p.y > TOP) drag = { type: 'new', x1: clampX(p.x), y1: clampY(p.y), x2: clampX(p.x), y2: clampY(p.y) };
});
cv.addEventListener('pointermove', e => {
  if (!drag) return;
  const p = toLocal(e);
  if (drag.type === 'new') { const s = snapped(drag.x1, drag.y1, clampX(p.x), clampY(p.y)); drag.x2 = s.x; drag.y2 = s.y; }
  else if (drag.type === 'end') {
    const b = drag.bar, o = drag.k === 1 ? 2 : 1;
    const s = snapped(b['x' + o], b['y' + o], clampX(p.x), clampY(p.y));
    b['x' + drag.k] = s.x; b['y' + drag.k] = s.y; ghost = null;
  } else {
    const dx = p.x - drag.sx, dy = p.y - drag.sy;
    if (Math.hypot(dx, dy) > 4) drag.moved = true;
    if (drag.moved) {
      const b = drag.bar, o = drag.o;
      b.x1 = clampX(o.x1 + dx); b.x2 = clampX(o.x2 + dx); b.y1 = clampY(o.y1 + dy); b.y2 = clampY(o.y2 + dy);
      ghost = null;
    }
  }
});
cv.addEventListener('pointerup', () => {
  if (!drag) return;
  if (drag.type === 'new') {
    const len = dist(drag.x1, drag.y1, drag.x2, drag.y2);
    if (len >= 20) {
      if (bars.length < LV.maxBars) { selected = { x1: drag.x1, y1: drag.y1, x2: drag.x2, y2: drag.y2 }; bars.push(selected); ghost = null; }
      else showToast(`Bu seviyede en fazla ${LV.maxBars} çubuk`);
    } else selected = null;            // boşluğa dokunmak seçimi kaldırır
  }
  drag = null; saveLayout(); updateUI();
});

// ---------- İnce ayar (seçili çubuk) ----------
function nudge(dx, dy) {
  const b = selected; if (!b || mode === 'play') return;
  const ys = [b.y1 + dy, b.y2 + dy], xs = [b.x1 + dx, b.x2 + dx];
  if (ys.some(y => y < TOP + 4 || y > H - 4) || xs.some(x => x < 2 || x > W - 2)) return;
  b.x1 = xs[0]; b.x2 = xs[1]; b.y1 = ys[0]; b.y2 = ys[1];
  ghost = null; saveLayout();
}
function rotateSel(dir) {             // merkez etrafında 15° döndür, açı yine 15°'nin katına oturur
  const b = selected; if (!b || mode === 'play') return;
  const mx = (b.x1 + b.x2) / 2, my = (b.y1 + b.y2) / 2, h = dist(b.x1, b.y1, b.x2, b.y2) / 2;
  const a = Math.round(Math.atan2(b.y2 - b.y1, b.x2 - b.x1) / SNAP) * SNAP + dir * SNAP;
  const nb = { x1: mx - Math.cos(a) * h, y1: my - Math.sin(a) * h, x2: mx + Math.cos(a) * h, y2: my + Math.sin(a) * h };
  if ([nb.y1, nb.y2].some(y => y < TOP + 4 || y > H - 4) || [nb.x1, nb.x2].some(x => x < 2 || x > W - 2)) return;
  Object.assign(b, nb); ghost = null; saveLayout();
}
function deleteSel() {
  if (!selected || mode === 'play') return;
  bars = bars.filter(b => b !== selected); selected = null; ghost = null; saveLayout(); updateUI();
}

// ---------- Arayüz ----------
const $ = id => document.getElementById(id);
$('play').onclick = startRun;
$('listen').onclick = () => { if (mode !== 'play') playTarget(); };
$('clear').onclick = () => { if (mode === 'play') return; bars = []; selected = null; ghost = null; result = null; saveLayout(); updateUI(); };
// basılı tutunca tekrar eden ince ayar butonları
function holdRepeat(id, fn) {
  const el = $(id); let t1 = null, t2 = null;
  const stop = () => { clearTimeout(t1); clearInterval(t2); };
  el.addEventListener('pointerdown', e => { e.preventDefault(); fn(); t1 = setTimeout(() => { t2 = setInterval(fn, 45); }, 320); });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => el.addEventListener(ev, stop));
}
holdRepeat('nl', () => nudge(-1, 0)); holdRepeat('nr', () => nudge(1, 0));
holdRepeat('nu', () => nudge(0, -1)); holdRepeat('nd', () => nudge(0, 1));
$('rl').onclick = () => rotateSel(-1); $('rr').onclick = () => rotateSel(1);
$('del').onclick = deleteSel;
$('sol').onclick = toggleSolution;
$('prev').onclick = () => { if (mode !== 'play' && li > 0) loadLevel(li - 1); };
$('next').onclick = () => { if (mode !== 'play' && li + 1 < LEVELS.length && unlocked(li + 1)) loadLevel(li + 1); };
window.addEventListener('keydown', e => {
  if (e.code === 'Space') { e.preventDefault(); startRun(); return; }
  const step = e.shiftKey ? 5 : 1;
  const arrows = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
  if (arrows[e.key] && selected) { e.preventDefault(); nudge(...arrows[e.key]); }
  else if (e.key === 'q' || e.key === 'Q') rotateSel(-1);
  else if (e.key === 'e' || e.key === 'E') rotateSel(1);
  else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); deleteSel(); }
  else if (e.key === 'Escape') { selected = null; updateUI(); }
});

function updateUI() {
  const playing = mode === 'play';
  $('play').textContent = playing ? '■ Durdur' : '▶ Oynat';
  $('lvl').textContent = `Seviye ${li + 1}/${LEVELS.length}`;
  $('prev').disabled = playing || li === 0;
  $('next').disabled = playing || li + 1 >= LEVELS.length || !unlocked(li + 1);
  $('listen').disabled = $('clear').disabled = playing;
  $('sol').disabled = playing || !SOLUTIONS[li];
  $('sol').textContent = showingSol ? '↩ Düzenim' : '💡 Çözüm';
  const noSel = playing || !selected || !bars.includes(selected);
  ['nl', 'nr', 'nu', 'nd', 'rl', 'rr', 'del'].forEach(id => { $(id).disabled = noSel; });
}

function resize() {
  const avail = window.innerHeight - $('controls').offsetHeight - 4;
  scale = Math.min(window.innerWidth / W, avail / H);
  const dpr = window.devicePixelRatio || 1;
  cv.style.width = W * scale + 'px'; cv.style.height = H * scale + 'px';
  cv.width = Math.round(W * scale * dpr); cv.height = Math.round(H * scale * dpr);
  ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
}
window.addEventListener('resize', resize);

// ---------- Çizim ----------
function rrect(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function stars(n) { return '★'.repeat(n) + '☆'.repeat(3 - n); }
function polyline(path) { ctx.beginPath(); path.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.stroke(); }

function draw(now) {
  const lw = LV.laneW;
  ctx.fillStyle = '#12131c'; ctx.fillRect(0, 0, W, H);

  // şeritler
  LV.lanes.forEach((n, i) => {
    ctx.fillStyle = NOTE[n].c + '12'; ctx.fillRect(i * lw, TOP, lw, H - TOP);
    ctx.fillStyle = NOTE[n].c; ctx.fillRect(i * lw, H - 4, lw, 4);
    ctx.fillStyle = NOTE[n].c + 'aa'; ctx.font = '600 13px system-ui'; ctx.textAlign = 'center';
    ctx.fillText(n, (i + 0.5) * lw, H - 12);
    if (i) { ctx.fillStyle = '#ffffff0d'; ctx.fillRect(i * lw, TOP, 1, H - TOP); }
  });

  // üst panel
  ctx.fillStyle = '#171927'; ctx.fillRect(0, 0, W, TOP);
  ctx.fillStyle = '#2a2d42'; ctx.fillRect(0, TOP - 1, W, 1);
  ctx.textAlign = 'left'; ctx.fillStyle = '#e9ecf5'; ctx.font = '700 17px system-ui';
  ctx.fillText(LV.title, 14, 28);
  ctx.fillStyle = '#8a90a8'; ctx.font = '13px system-ui'; ctx.fillText(LV.sub, 14, 47);
  ctx.textAlign = 'right'; ctx.fillStyle = '#8a90a8';
  ctx.fillText(`Çubuk ${bars.length}/${LV.maxBars}`, W - 14, 47);
  const best = save.best[li];
  ctx.fillStyle = !best ? '#3a3e58' : best.assisted ? '#6b7090' : '#ffd43b'; ctx.font = '17px system-ui';
  ctx.fillText(LV.rhythm ? stars(best ? best.stars : 0) : (best ? '✓' : '○'), W - 14, 28);

  // melodi hapları
  const n = LV.notes.length, gap = 3, pw = Math.min(46, (W - 28 - gap * (n - 1)) / n);
  const total = pw * n + gap * (n - 1), x0 = (W - total) / 2, py = 62, ph = 40;
  let listenIdx = -1;
  if (listen) {
    const t = (now - listen.start) / 1000;
    if (t > listen.end + 0.3) listen = null;
    else listen.times.forEach((s, i) => { if (t >= s) listenIdx = i; });
  }
  LV.notes.forEach((note, i) => {
    const x = x0 + i * (pw + gap), c = NOTE[note].c;
    const lit = (sim && i < sim.idx) || listenIdx === i;
    const wrong = sim && sim.failed && i === sim.errIdx;
    rrect(x, py, pw, ph, 6); ctx.fillStyle = lit ? c : c + '22'; ctx.fill();
    if (wrong) { ctx.strokeStyle = '#ff4d4f'; ctx.lineWidth = 2.5; ctx.stroke(); }
    else if (mode === 'play' && sim && i === sim.idx) { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5; ctx.stroke(); }
    ctx.fillStyle = lit ? '#15161f' : c; ctx.textAlign = 'center';
    ctx.font = `600 ${pw < 30 ? 10 : 12}px system-ui`;
    ctx.fillText(note, x + pw / 2, py + 18);
    if (LV.rhythm) {
      const bw = pw * Math.min(1, LV.beats[i]);
      ctx.fillStyle = lit ? '#15161faa' : c + '88';
      ctx.fillRect(x + (pw - bw * 0.7) / 2, py + ph - 10, bw * 0.7, 3);      // ritim işareti
      if (LV.beats[i] > 1) ctx.fillRect(x + pw / 2 - 1.5, py + ph - 16, 3, 3);   // uzun nota
    }
  });

  // ritim göstergesi: her aralık için ölçek; nokta solda = aralık kısa, sağda = uzun
  const md = mode === 'edit' ? meterData() : null;
  if (md) {
    ctx.textAlign = 'center'; ctx.font = '12px system-ui';
    if (md.off) { ctx.fillStyle = '#5c6180'; ctx.fillText('Bu seviyede canlı ritim göstergesi kapalı', W / 2, 127); }
    else {
      for (let j = 1; j < n; j++) {
        const xc = x0 + j * (pw + gap) + pw / 2, half = pw / 2 - 3, yy = 110;
        ctx.fillStyle = '#2a2d42'; ctx.fillRect(xc - half, yy - 1, half * 2, 2);
        ctx.fillStyle = '#3d4160'; ctx.fillRect(xc - half * TOL / 0.3, yy - 3, half * 2 * TOL / 0.3, 6);   // tolerans bölgesi
        const d = md.devs[j - 1];
        if (d === undefined) continue;
        const ad = Math.abs(d);
        ctx.beginPath(); ctx.arc(xc + Math.max(-1, Math.min(1, d / 0.3)) * half, yy, 3.5, 0, 7);
        ctx.fillStyle = ad <= TOL ? '#51cf66' : ad <= 0.2 ? '#fcc419' : '#ff6b6b'; ctx.fill();
      }
      let txt, col = '#8a90a8';
      if (md.complete) {
        const st = md.bpm < 40 || md.bpm > 240 ? 1 : md.acc >= 90 ? 3 : md.acc >= 75 ? 2 : 1;
        txt = `${md.fromRun ? 'Son deneme' : 'Tahmini'} ritim %${md.acc} · ${md.bpm} BPM  ${stars(st)}`;
        col = st === 3 ? '#51cf66' : st === 2 ? '#fcc419' : '#ff8787';
        if (md.bpm < 40 || md.bpm > 240) txt = `Tempo çok uç (${md.bpm} BPM), 40–240 arası olmalı`;
      } else txt = md.devs.length ? 'Nokta solda: aralık kısa · sağda: uzun · ortada: tam' : 'Melodi doğru çalınca ritim ölçülür';
      ctx.fillStyle = col; ctx.fillText(txt, W / 2, 130);
    }
  }

  // başlangıç noktası
  ctx.fillStyle = NOTE[LV.notes[0]].c; ctx.beginPath();
  ctx.moveTo(LV.spawnX - 8, TOP + 2); ctx.lineTo(LV.spawnX + 8, TOP + 2); ctx.lineTo(LV.spawnX, TOP + 10); ctx.fill();

  // düzenleme modunda: son deneme (çubuklar değişmediyse) ya da canlı önizleme
  if (mode === 'edit') {
    if (ghost && ghost.path.length > 1) {
      ctx.save(); ctx.setLineDash([4, 5]); ctx.strokeStyle = '#ffffff30'; ctx.lineWidth = 1.5; polyline(ghost.path); ctx.restore();
      ghost.hits.forEach((h, i) => {
        ctx.beginPath(); ctx.arc(h.x, h.y, 8, 0, 7); ctx.fillStyle = h.ok ? '#2f9e44' : '#e03131'; ctx.fill();
        ctx.fillStyle = '#fff'; ctx.font = '600 10px system-ui'; ctx.textAlign = 'center'; ctx.fillText(i + 1, h.x, h.y + 3.5);
      });
    } else {
      const pv = currentPreview();
      if (pv && pv.path.length > 1) {
        ctx.save(); ctx.setLineDash([2, 6]); ctx.lineCap = 'round'; ctx.strokeStyle = '#ffffff70'; ctx.lineWidth = 2.5; polyline(pv.path); ctx.restore();
        pv.hits.forEach(h => {
          ctx.beginPath(); ctx.arc(h.x, h.y, 6, 0, 7); ctx.fillStyle = NOTE[h.note].c; ctx.fill();
          ctx.strokeStyle = '#12131c'; ctx.lineWidth = 2; ctx.stroke();
        });
      }
    }
  }

  // çubuklar
  const drawBar = (b, col, w) => {
    ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(b.x1, b.y1); ctx.lineTo(b.x2, b.y2); ctx.stroke();
  };
  bars.forEach(b => {
    let col = '#dfe3f0';
    if (b.flash) { const k = (now - b.flash.at) / 350; if (k < 1) col = b.flash.c; else b.flash = null; }
    if (b === selected && mode === 'edit') drawBar(b, '#ffd43b55', 14);   // seçili çubuk vurgusu
    drawBar(b, col, 6);
    if (mode === 'edit') {
      [[b.x1, b.y1], [b.x2, b.y2]].forEach(([x, y]) => { ctx.beginPath(); ctx.arc(x, y, 4, 0, 7); ctx.fillStyle = '#8a90a8'; ctx.fill(); });
    }
  });
  if (drag && drag.type === 'new') drawBar(drag, '#ffffff66', 6);
  // sürüklerken açı etiketi
  const ab = drag && (drag.type === 'new' ? drag : drag.type === 'end' ? drag.bar : null);
  if (ab && dist(ab.x1, ab.y1, ab.x2, ab.y2) >= 20) {
    const mx = (ab.x1 + ab.x2) / 2, my = (ab.y1 + ab.y2) / 2 - 16;
    const txt = `${Math.abs(tiltDeg(ab))}°`;
    ctx.font = '600 12px system-ui'; ctx.textAlign = 'center';
    rrect(mx - 20, my - 13, 40, 18, 9); ctx.fillStyle = '#2a2d42'; ctx.fill();
    ctx.fillStyle = '#e9ecf5'; ctx.fillText(txt, mx, my);
  }

  // top ve iz
  if (ball) {
    const p = sim.path; ctx.strokeStyle = '#ffffff22'; ctx.lineWidth = 2;
    ctx.beginPath(); p.slice(-80).forEach((q, i) => i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)); ctx.stroke();
    ctx.shadowColor = '#fff'; ctx.shadowBlur = 14;
    ctx.beginPath(); ctx.arc(ball.x, ball.y, R, 0, 7); ctx.fillStyle = '#fff'; ctx.fill();
    ctx.shadowBlur = 0;
  }

  // ipucu
  if (mode === 'edit' && !bars.length && !result && !(drag && drag.type === 'new')) {
    ctx.fillStyle = '#8a90a8'; ctx.textAlign = 'center'; ctx.font = '14px system-ui';
    const lines = li === 0
      ? ['Kesikli çizgi topun yolunu gösterir', 'Sürükleyerek çizginin üstüne bir çubuk çiz', 'Sonra ▶ Oynat']
      : ['Sürükleyerek çubuk çiz', 'Çubuğa dokun: seç · sürükle: taşı', 'Uçlarını sürükle: açıyı ayarla', 'Seçili çubuk: ok tuşları / alttaki butonlar', 'Top çarptığı şeridin notasını çalar'];
    rrect(40, 448, W - 80, lines.length * 24 + 16, 12); ctx.fillStyle = '#171927e6'; ctx.fill();
    ctx.fillStyle = '#a3a9c2';
    lines.forEach((t, i) => ctx.fillText(t, W / 2, 470 + i * 24));
  }

  // bildirim
  if (toast) {
    const k = (now - toast.at) / 1800;
    if (k > 1) toast = null;
    else { ctx.globalAlpha = Math.min(1, (1 - k) * 3); ctx.fillStyle = '#e9ecf5'; ctx.textAlign = 'center'; ctx.font = '14px system-ui'; ctx.fillText(toast.msg, W / 2, H - 40); ctx.globalAlpha = 1; }
  }

  if (result && mode === 'edit') drawResult(result);
}

function drawResult(r) {
  const w = 336, h = r.ok ? 196 : 160, x = (W - w) / 2, y = 250;
  ctx.fillStyle = '#000a'; ctx.fillRect(0, TOP, W, H - TOP);
  rrect(x, y, w, h, 16); ctx.fillStyle = '#1c1e2b'; ctx.fill(); ctx.strokeStyle = '#2e3147'; ctx.lineWidth = 1; ctx.stroke();
  ctx.textAlign = 'center';
  if (r.ok) {
    ctx.fillStyle = '#e9ecf5'; ctx.font = '700 22px system-ui'; ctx.fillText(r.record ? 'Yeni rekor!' : 'Bravo!', W / 2, y + 38);
    ctx.fillStyle = r.assisted ? '#6b7090' : '#ffd43b'; ctx.font = '30px system-ui'; ctx.fillText(r.rhythmShown ? stars(r.stars) : '✓', W / 2, y + 78);
    ctx.fillStyle = '#c5cae0'; ctx.font = '15px system-ui';
    ctx.fillText(r.rhythmShown ? `Ritim %${r.acc}  ·  ${r.bpm} BPM  ·  ${r.bars} çubuk` : `${r.bars} çubukla tamamladın`, W / 2, y + 110);
    ctx.fillStyle = '#8a90a8'; ctx.font = '13px system-ui';
    const tip = r.assisted ? '💡 Çözüm görüldü · skor sıralamaya girmez'
      : !r.rhythmShown ? 'Mekaniği kaptın, devam!'
      : !r.tempoOk ? 'Tempo çok uç: 40–240 BPM arası olmalı'
      : r.stars < 3 ? 'Üstteki noktaları yeşil bölgeye getir: ★★★ için %90' : 'Şimdi daha az çubukla dene';
    ctx.fillText(tip, W / 2, y + 136);
    if (r.newUnlock) { ctx.fillStyle = '#69db7c'; ctx.fillText('Sonraki seviye açıldı  ▶', W / 2, y + 162); }
    ctx.fillStyle = '#5c6180'; ctx.font = '12px system-ui'; ctx.fillText('kapatmak için dokun', W / 2, y + h - 12);
  } else {
    ctx.fillStyle = '#e9ecf5'; ctx.font = '700 21px system-ui'; ctx.fillText('Olmadı', W / 2, y + 38);
    ctx.fillStyle = '#ff8787'; ctx.font = '15px system-ui'; ctx.fillText(r.reason, W / 2, y + 68);
    ctx.fillStyle = '#c5cae0'; ctx.fillText(`${r.got}/${r.n} nota doğru sırada`, W / 2, y + 94);
    ctx.fillStyle = '#8a90a8'; ctx.font = '13px system-ui';
    ctx.fillText(r.failed ? 'Kırmızı daire hatalı çarpışmayı gösteriyor' : 'Kesikli çizgi son denemeni gösteriyor', W / 2, y + 118);
    ctx.fillStyle = '#5c6180'; ctx.font = '12px system-ui'; ctx.fillText('kapatmak için dokun', W / 2, y + h - 10);
  }
}

// ---------- Döngü ----------
function frame(now) {
  const dt = Math.min(0.05, (now - (lastFrame || now)) / 1000); lastFrame = now;
  if (mode === 'play' && ball) {
    acc += dt; let k = 0;
    while (acc >= SUB) {
      step(); acc -= SUB;
      if (++k % 4 === 0) sim.path.push({ x: ball.x, y: ball.y });
      if (sim.done && sim.t >= sim.endAt) { stopRun(); break; }
    }
  }
  draw(now);
  requestAnimationFrame(frame);
}

// test/geliştirme için
window.__sn = { LEVELS, get bars() { return bars; }, set bars(v) { bars = v; ghost = null; }, startRun, loadLevel,
  predict: list => predict(list), get result() { return result; }, get mode() { return mode; } };

resize();
let start = 0;                                   // ilk bitirilmemiş seviyeden başla
while (start < LEVELS.length - 1 && save.best[start]) start++;
loadLevel(start);
requestAnimationFrame(frame);
