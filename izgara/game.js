'use strict';
// Seken Nota — ızgara prototipi. Kurallar core.js'te, bölümler levels.js'te.

const W = 420, H = 720, TOP = 150;
const DEFAULT_BPM = 120;                  // topun başlangıç hızı (dakikada kare); oyuncu değiştirir
const FREQ = { Do: 261.63, Re: 293.66, Mi: 329.63, Fa: 349.23, Sol: 392.0, La: 440.0, Si: 493.88 };
const COL  = { Do: '#ff6b6b', Re: '#ffa94d', Mi: '#ffd43b', Fa: '#69db7c', Sol: '#4dabf7', La: '#9775fa', Si: '#f783ac' };
const LEVELS = window.SN_LEVELS, SOLUTIONS = window.SN_SOLUTIONS || {};

// ---------- Kayıt ----------
const KEY = 'sekenNota.grid.v2';         // v2: kayıtlar bölüm id'siyle
function loadSave() {
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.best) return { layouts: {}, assisted: {}, bpm: {}, ...s }; } catch (e) {}
  return { best: {}, layouts: {}, assisted: {}, bpm: {} };
}
function persist() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} }
let save = loadSave();
const idOf = i => LEVELS[i].id;
const unlocked = i => i === 0 || !!save.best[idOf(i - 1)];

// ---------- Durum ----------
let li = 0, LV = null, G = null;
let mirrors = {};                 // "r,c" -> '/' | '\'
let mode = 'edit';                // 'edit' | 'play'
let run = null, result = null, toast = null, listen = null, pv = null;
let playerMirrors = null, playerBpm = null, showingSol = false;
let flashes = {};                 // "r,c" -> {c, at}
let bpm = DEFAULT_BPM;            // topun hızı: dakikada kaç kare
const spb = () => 60 / bpm;       // bir adımın süresi (sn)

const used = () => Object.keys(mirrors).length;
function refresh() { pv = SN.simulate(LV, G, mirrors); }
const rhy = res => SN.rhythm(LV, res, bpm);

function loadLevel(i) {
  li = i; LV = LEVELS[i]; G = SN.parse(LV);
  mode = 'edit'; run = null; result = null; listen = null; flashes = {};
  playerMirrors = null; playerBpm = null; showingSol = false;
  mirrors = { ...(save.layouts[idOf(i)] || {}) };
  bpm = LV.bpm ? (save.bpm[LV.id] || LV.tempo) : LV.tempo;      // BPM özelliği yoksa top şarkı temposunda sabit
  refresh(); layout(); updateUI();
}
function saveLayout() {
  save.layouts[LV.id] = { ...(showingSol ? playerMirrors : mirrors) };
  save.bpm[LV.id] = showingSol ? playerBpm : bpm;
  persist();
}
function setBpm(v) {
  if (mode === 'play' || !LV.bpm) return;
  v = Math.max(SN.BPM_MIN, Math.min(SN.BPM_MAX, Math.round(v / SN.BPM_STEP) * SN.BPM_STEP));
  if (v === bpm) return;
  bpm = v; result = null;
  if (showingSol) { showingSol = false; playerMirrors = null; playerBpm = null; }
  saveLayout(); updateUI();
}

// "Çözümü göster": ileride ödüllü reklam boost'u. Görülen bölüm kalıcı olarak işaretlenir.
function toggleSolution() {
  if (mode === 'play' || !SOLUTIONS[li]) return;
  if (showingSol) { mirrors = playerMirrors; bpm = playerBpm; playerMirrors = playerBpm = null; showingSol = false; }
  else {
    playerMirrors = mirrors; playerBpm = bpm;
    mirrors = { ...SOLUTIONS[li].m }; bpm = SOLUTIONS[li].bpm; showingSol = true;
    if (!save.assisted[LV.id]) { save.assisted[LV.id] = true; persist(); showToast('💡 Reklam izlenmiş sayılır · bu bölümün skoru işaretlenir'); }
  }
  result = null; refresh(); updateUI();
}

// ---------- Ses ----------
let AC = null;
function ac() {
  if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)();
  if (AC.state === 'suspended') AC.resume();
  return AC;
}
let voices = [];                  // planlanmış sesler (durdurunca kesilir)
function tone(type, f, vol, attack, decay, when = 0) {
  const a = ac(), t = a.currentTime + when;
  const g = a.createGain(); g.connect(a.destination);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
  const o = a.createOscillator(); o.type = type; o.frequency.value = f; o.connect(g);
  o.start(t); o.stop(t + decay + 0.05);
  voices.push(g);
}
function playNote(f, vol = 0.45, when = 0) {      // marimba benzeri
  tone('sine', f, vol, 0.005, 1.1, when);
  tone('sine', f * 4, vol * 0.22, 0.003, 0.16, when);
  tone('triangle', f * 2, vol * 0.12, 0.004, 0.4, when);
}
const playBuzz = when => { tone('sawtooth', 98, 0.12, 0.01, 0.25, when); tone('sawtooth', 104, 0.1, 0.01, 0.25, when); };
const playKnock = when => tone('triangle', 140, 0.18, 0.002, 0.07, when);
const playClick = when => tone('square', 1800, 0.025, 0.001, 0.03, when);
function playWin(when) { ['Do', 'Mi', 'Sol'].forEach((n, i) => playNote(FREQ[n] * 2, 0.25, when + i * 0.09)); }
function silence() { voices.forEach(g => { try { g.disconnect(); } catch (e) {} }); voices = []; }

function playTarget() {
  silence();
  let t = 0; const times = [];
  LV.notes.forEach((n, i) => { times.push(t); playNote(FREQ[n], 0.45, t); t += (LV.beats[i] || 1) * 60 / LV.tempo; });
  listen = { start: performance.now(), times, end: t };
}

// ---------- Oynatma ----------
function startRun() {
  if (mode === 'play') { stopRun(true); return; }
  songPlay = null; silence(); ac();
  const res = SN.simulate(LV, G, mirrors);
  const lead = 0.15, SPB = spb();
  res.steps.forEach(s => {
    const when = lead + s.t * SPB;
    if (s.hit !== undefined) {
      const h = res.hits[s.hit];
      playNote(FREQ[h.note], 0.45, when);
      if (!h.ok) playBuzz(when);
    }
    if (s.bounce) playKnock(when - SPB / 2 + 0.02);
    else if (s.turn && s.hit === undefined) playClick(when);
  });
  const endT = lead + (res.steps.length - 1) * SPB;
  if (res.outcome === 'ok') playWin(endT + 0.35);
  run = { res, spb: SPB, start: performance.now() + lead * 1000, end: endT - lead + (res.outcome === 'ok' ? 1.0 : 0.6), lastStep: -1 };
  result = null; listen = null; flashes = {}; mode = 'play';
  updateUI();
}
function stopRun(cancelled) {
  if (cancelled) silence();
  const res = run.res;
  mode = 'edit'; run = null;
  if (!cancelled) result = buildResult(res);
  updateUI();
}
const runTime = now => (now - run.start) / 1000;

function buildResult(res) {
  const n = LV.notes.length, u = used();
  if (res.outcome !== 'ok') return { ok: false, reason: reasonText(res), got: res.got, n };
  const stars = SN.score(LV, res, u, bpm), q = rhy(res);
  const r = { ok: true, stars, used: u, bpm, rhythmOk: q.ok, idealBpm: q.idealBpm, assisted: !!save.assisted[LV.id], wasLocked: !unlocked(li + 1) };
  const old = save.best[LV.id];
  const better = !old || stars > old.stars || (stars === old.stars && u < old.used);
  const keepClean = old && !old.assisted && r.assisted;        // yardımsız rekor, yardımlı skorla ezilmez
  if (better && !keepClean) { save.best[LV.id] = { stars, used: u, bpm, assisted: r.assisted }; r.record = !!old && !r.assisted; persist(); }
  r.newUnlock = r.wasLocked && li + 1 < LEVELS.length;
  if (LV.song && r.wasLocked && songDone(LV.song)) r.songDone = SONGS[LV.song].title;   // şarkının son cümlesi şimdi bitti
  return r;
}

// ---------- Şarkılar ----------
const SONGS = window.SN_SONGS || {};
const songLevels = id => LEVELS.filter(l => l.song === id);
const songDone = id => songLevels(id).every(l => save.best[l.id]);
// şarkının tamamı: cümleler `order` sırasıyla arka arkaya, şarkının temposunda
function playSong() {
  if (mode === 'play' || !LV.song || !songDone(LV.song)) return;
  silence(); ac();
  const s = SONGS[LV.song], spbS = 60 / s.tempo, ev = [];
  let t = 0.2;
  s.order.forEach((p, pi) => s.phrases[p].forEach(([note, dur]) => { ev.push({ t, note, pi }); playNote(FREQ[note], 0.45, t); t += dur * spbS; }));
  songPlay = { start: performance.now(), ev, end: t + 0.6, title: s.title, order: s.order };
  updateUI();
}
let songPlay = null;
function stopSong() { silence(); songPlay = null; updateUI(); }
function reasonText(res) {
  if (res.outcome === 'wrong') {
    const h = res.hits[res.hits.length - 1];
    return `${res.hits.length}. notada ${LV.notes[res.hits.length - 1]} yerine ${h.note} çaldı`;
  }
  if (res.outcome === 'stuck') return 'Top sıkıştı';
  return res.hits.length ? 'Top döngüye giriyor, melodi bitmiyor' : 'Top hiçbir notaya uğramıyor';
}

// ---------- Yerleşim ----------
const cv = document.getElementById('c');
const ctx = cv.getContext('2d');
let scale = 1, cs = 60, ox = 0, oy = 0;
function layout() {
  cs = Math.floor(Math.min(64, (W - 24) / G.cols, (H - TOP - 130) / G.rows));
  ox = Math.round((W - cs * G.cols) / 2); oy = TOP + 16;
}
const cx = c => ox + (c + 0.5) * cs, cy = r => oy + (r + 0.5) * cs;
function toLocal(e) { const b = cv.getBoundingClientRect(); return { x: (e.clientX - b.left) / scale, y: (e.clientY - b.top) / scale }; }
function showToast(msg) { toast = { msg, at: performance.now() }; }

function cellAt(p) {
  const c = Math.floor((p.x - ox) / cs), r = Math.floor((p.y - oy) / cs);
  return r >= 0 && c >= 0 && r < G.rows && c < G.cols ? { r, c } : null;
}
function tapCell(r, c, remove) {
  if (!SN.placeable(G, r, c)) { if (G.cells[r][c].fixed) showToast('Bu ayna sabit'); return; }
  const k = r + ',' + c, m = mirrors[k];
  if (remove) { if (!m) return; delete mirrors[k]; }
  else if (!m) {
    if (used() >= LV.mirrors) { showToast('Ayna kalmadı · bir aynaya dokunup kaldırabilirsin'); return; }
    mirrors[k] = '/';
  } else if (m === '/') mirrors[k] = '\\';
  else delete mirrors[k];
  if (showingSol) { showingSol = false; playerMirrors = playerBpm = null; }   // çözüm üzerinde oynanırsa artık oyuncunun düzeni
  playClick(0);
  refresh(); saveLayout(); updateUI();
}
cv.addEventListener('pointerdown', e => {
  if (songPlay) { stopSong(); return; }
  if (mode === 'play') return;
  if (result) { result = null; return; }
  const hit = cellAt(toLocal(e));
  if (hit) tapCell(hit.r, hit.c, e.button === 2);
});
cv.addEventListener('contextmenu', e => e.preventDefault());

// ---------- Arayüz ----------
const $ = id => document.getElementById(id);
$('play').onclick = startRun;
$('listen').onclick = () => { if (mode !== 'play') playTarget(); };
$('clear').onclick = () => {
  if (mode === 'play') return;
  mirrors = {}; showingSol = false; playerMirrors = playerBpm = null; result = null; refresh(); saveLayout(); updateUI();
};
$('bpm').oninput = e => setBpm(+e.target.value);
function holdRepeat(id, fn) {                    // basılı tutunca tekrar eder
  const el = $(id); let t1 = null, t2 = null;
  const stop = () => { clearTimeout(t1); clearInterval(t2); };
  el.addEventListener('pointerdown', e => { e.preventDefault(); fn(); t1 = setTimeout(() => { t2 = setInterval(fn, 70); }, 350); });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => el.addEventListener(ev, stop));
}
holdRepeat('bdown', () => setBpm(bpm - SN.BPM_STEP));
holdRepeat('bup', () => setBpm(bpm + SN.BPM_STEP));
$('sol').onclick = toggleSolution;
$('song').onclick = () => (songPlay ? stopSong() : playSong());
$('prev').onclick = () => { if (mode !== 'play' && li > 0) loadLevel(li - 1); };
$('next').onclick = () => { if (mode !== 'play' && li + 1 < LEVELS.length && unlocked(li + 1)) loadLevel(li + 1); };
window.addEventListener('keydown', e => {
  if (e.code === 'Space') { e.preventDefault(); startRun(); }
  else if (e.key === '+' || e.key === '=') setBpm(bpm + SN.BPM_STEP);
  else if (e.key === '-') setBpm(bpm - SN.BPM_STEP);
  else if (e.key === 'Escape') result = null;
});
function updateUI() {
  const playing = mode === 'play';
  $('play').textContent = playing ? '■ Durdur' : '▶ Oynat';
  $('lvl').textContent = `Bölüm ${li + 1}/${LEVELS.length}`;
  $('prev').disabled = playing || li === 0;
  $('next').disabled = playing || li + 1 >= LEVELS.length || !unlocked(li + 1);
  $('listen').disabled = $('clear').disabled = playing;
  $('sol').disabled = playing || !SOLUTIONS[li];
  $('sol').textContent = showingSol ? '↩ Düzenim' : '💡 Çözüm';
  $('bpm').value = bpm; $('bpmv').textContent = `${bpm} BPM`;
  ['bpm', 'bdown', 'bup'].forEach(id => { $(id).disabled = playing; });
  // top hızı ayarı yalnızca BPM özelliği açılmış bölümlerde görünür
  const bar2 = $('bar2'), hide = !LV.bpm;
  if (bar2.classList.contains('hidden') !== hide) { bar2.classList.toggle('hidden', hide); resize(); }
  const done = LV.song && songDone(LV.song);
  $('song').style.display = LV.song ? '' : 'none';
  $('song').disabled = playing || !done;
  $('song').classList.toggle('ready', !!done && !songPlay);
  $('song').textContent = songPlay ? '■ Şarkı' : '🎵 Şarkı';
  $('song').title = done ? 'Şarkının tamamını dinle' : 'Şarkının bütün cümlelerini bitirince açılır';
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
const stars = n => '★'.repeat(n) + '☆'.repeat(3 - n);

function drawMirror(r, c, m, col, w) {
  const x = ox + c * cs, y = oy + r * cs, p = cs * 0.2;
  ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round';
  ctx.beginPath();
  if (m === '/') { ctx.moveTo(x + p, y + cs - p); ctx.lineTo(x + cs - p, y + p); }
  else { ctx.moveTo(x + p, y + p); ctx.lineTo(x + cs - p, y + cs - p); }
  ctx.stroke();
}

// topun yolu: adım listesinden nokta dizisi (sekmeler duvara doğru kısa bir çentik)
function pathPoints(steps, upto = steps.length - 1) {
  const pts = [];
  for (let i = 0; i <= upto && i < steps.length; i++) {
    const s = steps[i];
    if (s.bounce) {
      pts.push({ x: cx(s.c) + s.bx * cs * 0.38, y: cy(s.r) + s.by * cs * 0.38 });
      pts.push({ x: cx(s.c), y: cy(s.r) });
    } else pts.push({ x: cx(s.c), y: cy(s.r) });
  }
  return pts;
}
function polyline(pts) { ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.stroke(); }

// sabit hız: top her vuruşta bir kare gider, hiç yavaşlamaz.
// sekmede yarım vuruşta duvara (yarım kare) gidip yarım vuruşta geri döner — hız yine aynı.
function ballPos(steps, t, SPB) {
  const i = Math.floor(t / SPB), f = t / SPB - i;
  if (i >= steps.length - 1) { const s = steps[steps.length - 1]; return { x: cx(s.c), y: cy(s.r) }; }
  const a = steps[i], b = steps[i + 1];
  if (b.bounce) {
    const k = (f < 0.5 ? f : 1 - f) * cs;
    return { x: cx(a.c) + b.bx * k, y: cy(a.r) + b.by * k };
  }
  return { x: cx(a.c) + (cx(b.c) - cx(a.c)) * f, y: cy(a.r) + (cy(b.r) - cy(a.r)) * f };
}
// ritim ipucu: tempoyu söylemez, yalnızca yön verir (oyuncu kulağıyla bulsun)
function rhythmHint(q, long) {
  if (q.ok || q.rhythmOk) return 'ritim tam';
  const ideal = q.idealBpm;
  if (!LV.bpm) return long ? 'Notalar arasındaki kare sayısını hedefe eşitle' : 'aralıklar tutmuyor';
  if (ideal === null || ideal === undefined) return long ? 'Aralıklar şarkıyla orantılı değil · yolu değiştir' : 'aralıklar orantısız';
  if (ideal > SN.BPM_MAX) return long ? 'Aralıklar orantılı ama çok uzun · yolu kısalt' : 'aralıklar çok uzun';
  if (ideal < SN.BPM_MIN) return long ? 'Aralıklar orantılı ama çok kısa · yolu uzat' : 'aralıklar çok kısa';
  return bpm < ideal ? (long ? 'Aralıklar doğru · topu hızlandır' : 'topu hızlandır')
                     : (long ? 'Aralıklar doğru · topu yavaşlat' : 'topu yavaşlat');
}
const fmt = x =>(Math.round(x * 100) / 100).toLocaleString('tr-TR');

function draw(now) {
  ctx.fillStyle = '#12131c'; ctx.fillRect(0, 0, W, H);
  const res = mode === 'play' ? run.res : pv;
  const t = mode === 'play' ? runTime(now) : 0;
  const curStep = mode === 'play' ? Math.max(-1, Math.floor(t / run.spb)) : -1;
  const q = rhy(res);
  const playedHits = mode === 'play' ? res.hits.filter(h => h.t <= curStep).length : 0;

  // oynatırken yeni adıma girildiyse kareyi parlat
  if (mode === 'play' && curStep !== run.lastStep && curStep >= 0 && curStep < res.steps.length) {
    for (let s = run.lastStep + 1; s <= curStep && s < res.steps.length; s++) {
      const st = res.steps[s];
      if (st.hit !== undefined) { const h = res.hits[st.hit]; flashes[st.r + ',' + st.c] = { c: h.ok ? COL[h.note] : '#ff4d4f', at: now }; }
    }
    run.lastStep = curStep;
  }

  // üst panel
  ctx.fillStyle = '#171927'; ctx.fillRect(0, 0, W, TOP);
  ctx.fillStyle = '#2a2d42'; ctx.fillRect(0, TOP - 1, W, 1);
  ctx.textAlign = 'left'; ctx.fillStyle = '#e9ecf5'; ctx.font = '700 17px system-ui';
  ctx.fillText(LV.title, 14, 28);
  ctx.fillStyle = LV.sub.startsWith('Yeni') ? '#ffd43b' : '#8a90a8';   // yeni özellik tanıtımı vurgulu
  fitText(LV.sub, 14, 47, W - 28, 13);
  const best = save.best[LV.id];
  ctx.textAlign = 'right'; ctx.fillStyle = !best ? '#3a3e58' : best.assisted ? '#6b7090' : '#ffd43b'; ctx.font = '17px system-ui';
  ctx.fillText(stars(best ? best.stars : 0), W - 14, 28);

  // melodi hapları + altlarında ritim (iki nota arası adım)
  const n = LV.notes.length, gap = 10, pw = Math.min(44, (W - 28 - gap * (n - 1)) / n);
  const total = pw * n + gap * (n - 1), x0 = (W - total) / 2, py = 62, ph = 38;
  let listenIdx = -1;
  if (listen) {
    const lt = (now - listen.start) / 1000;
    if (lt > listen.end + 0.3) listen = null;
    else listen.times.forEach((s, i) => { if (lt >= s) listenIdx = i; });
  }
  const pvGood = mode === 'edit' ? res.hits.filter(h => h.ok).length : 0;
  LV.notes.forEach((note, i) => {
    const x = x0 + i * (pw + gap), c = COL[note];
    const lit = (mode === 'play' && i < playedHits && res.hits[i].ok) || listenIdx === i;
    const wrong = mode === 'play' && i < playedHits && !res.hits[i].ok || (mode === 'edit' && res.hits[i] && !res.hits[i].ok);
    rrect(x, py, pw, ph, 7); ctx.fillStyle = lit ? c : c + '22'; ctx.fill();
    if (wrong) { ctx.strokeStyle = '#ff4d4f'; ctx.lineWidth = 2.5; ctx.stroke(); }
    else if (mode === 'edit' && i < pvGood) { ctx.strokeStyle = c + 'aa'; ctx.lineWidth = 1.5; ctx.stroke(); }
    ctx.fillStyle = lit ? '#15161f' : c; ctx.textAlign = 'center';
    ctx.font = `600 ${pw < 34 ? 11 : 13}px system-ui`;
    ctx.fillText(note, x + pw / 2, py + ph / 2 + 4);
    // ritim etiketi: hedef vuruş; önizlemede bu aralık şarkının temposunda kaç vuruşa denk geliyor
    if (LV.rhythm && i < n - 1) {
      const gx = x + pw + gap / 2, target = LV.beats[i], got = q.beats[i];
      ctx.font = '600 11px system-ui';
      let txt = fmt(target), col = '#5c6180';
      if (got !== undefined && res.hits[i + 1] && res.hits[i + 1].ok) {
        col = q.okEach[i] ? '#51cf66' : '#ff8787';
        txt = q.okEach[i] ? `${fmt(target)}✓` : got > target ? 'uzun' : 'kısa';   // oranı söylemez, yön verir
      }
      ctx.fillStyle = col; ctx.fillText(txt, gx, py + ph + 16);
    }
  });
  ctx.font = '12px system-ui'; ctx.textAlign = 'center'; ctx.fillStyle = '#6b7090';
  ctx.fillText(LV.rhythm ? `Sayılar: notalar arası vuruş  ·  şarkının temposu ${LV.tempo} BPM` : 'Ritim bu bölümde serbest', W / 2, py + ph + 36);

  // ızgara
  for (let r = 0; r < G.rows; r++) for (let c = 0; c < G.cols; c++) {
    const k = G.cells[r][c], x = ox + c * cs, y = oy + r * cs;
    if (k.wall) {                                    // duvar: taralı, belirgin blok
      rrect(x + 1, y + 1, cs - 2, cs - 2, 6); ctx.fillStyle = '#5a6080'; ctx.fill();
      ctx.save(); ctx.clip(); ctx.strokeStyle = '#3a3e58'; ctx.lineWidth = 4;
      for (let d = -cs; d < cs * 2; d += 12) { ctx.beginPath(); ctx.moveTo(x + d, y + cs); ctx.lineTo(x + d + cs, y); ctx.stroke(); }
      ctx.restore(); continue;
    }
    rrect(x + 2, y + 2, cs - 4, cs - 4, 8);
    const fl = flashes[r + ',' + c];
    let fk = 0;
    if (fl) { fk = 1 - (now - fl.at) / 380; if (fk <= 0) { delete flashes[r + ',' + c]; fk = 0; } }
    if (k.note) {
      ctx.fillStyle = fk ? fl.c : COL[k.note] + '30'; ctx.fill();
      ctx.strokeStyle = COL[k.note] + '88'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = fk ? '#15161f' : COL[k.note];
      if (k.fixed || mirrors[r + ',' + c]) {          // aynalı nota karesi: ad köşeye küçülür
        const m = k.fixed || mirrors[r + ',' + c];
        ctx.font = `600 ${Math.round(cs * 0.19)}px system-ui`; ctx.textAlign = 'left';
        ctx.fillText(k.note, x + 7, m === '/' ? y + cs * 0.3 : y + cs - 9);
      } else {
        ctx.font = `600 ${Math.round(cs * 0.24)}px system-ui`; ctx.textAlign = 'center';
        ctx.fillText(k.note, x + cs / 2, y + cs / 2 + cs * 0.09);
      }
    } else { ctx.fillStyle = fk ? '#ffffff30' : '#1b1d2b'; ctx.fill(); }
    if (k.start) {                                   // başlangıç oku
      const { dx, dy } = G.start, mx = x + cs / 2, my = y + cs / 2, a = cs * 0.2;
      ctx.fillStyle = '#e9ecf5aa'; ctx.beginPath();
      ctx.moveTo(mx + dx * a, my + dy * a);
      ctx.lineTo(mx - dx * a * 0.6 - dy * a * 0.8, my - dy * a * 0.6 - dx * a * 0.8);
      ctx.lineTo(mx - dx * a * 0.6 + dy * a * 0.8, my - dy * a * 0.6 + dx * a * 0.8);
      ctx.fill();
    }
  }

  // önizleme yolu (düzenlerken tamamı, oynatırken geçilen kısım)
  const pts = mode === 'play' ? pathPoints(res.steps, curStep) : pathPoints(res.steps);
  if (pts.length > 1) {
    ctx.save(); ctx.setLineDash(mode === 'play' ? [] : [3, 6]); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = mode === 'play' ? '#ffffff35' : '#ffffff80'; ctx.lineWidth = mode === 'play' ? 4 : 2.5;
    polyline(pts); ctx.restore();
  }

  // aynalar
  for (let r = 0; r < G.rows; r++) for (let c = 0; c < G.cols; c++) {
    const k = G.cells[r][c], m = k.fixed || mirrors[r + ',' + c];
    if (!m) continue;
    drawMirror(r, c, m, '#00000055', 9);
    drawMirror(r, c, m, k.fixed ? '#8a90a8' : showingSol ? '#ffd43b' : '#f1f3fa', 5);
  }

  // önizlemede nota sırası rozetleri
  if (mode === 'edit') {
    const count = {}, seen = {};                     // aynı karedeki rozetler soldan sağa sırayla
    res.hits.forEach(h => { const k = h.r + ',' + h.c; count[k] = (count[k] || 0) + 1; });
    res.hits.forEach((h, i) => {
      const key = h.r + ',' + h.c, j = seen[key] = (seen[key] || 0) + 1;
      const bx = ox + h.c * cs + cs - 11 - (count[key] - j) * 15, by = oy + h.r * cs + 11;
      ctx.beginPath(); ctx.arc(bx, by, 7.5, 0, 7); ctx.fillStyle = h.ok ? '#2f9e44' : '#e03131'; ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = '600 10px system-ui'; ctx.textAlign = 'center'; ctx.fillText(i + 1, bx, by + 3.5);
    });
  }

  // top
  if (mode === 'play') {
    const p = ballPos(res.steps, Math.max(0, t), run.spb);
    ctx.shadowColor = '#fff'; ctx.shadowBlur = 14;
    ctx.beginPath(); ctx.arc(p.x, p.y, cs * 0.16, 0, 7); ctx.fillStyle = '#fff'; ctx.fill();
    ctx.shadowBlur = 0;
    if (t >= run.end) stopRun(false);
  }

  // alt bilgi: ayna sayısı + önizleme sonucu
  const by0 = oy + G.rows * cs + 26;
  ctx.textAlign = 'center'; ctx.font = '600 14px system-ui'; ctx.fillStyle = '#c5cae0';
  const left = LV.mirrors - used();
  ctx.fillText(`Ayna: ${left} kaldı  ·  3★ için en fazla ${LV.par}`, W / 2, by0);
  if (mode === 'edit' && !result) {
    let txt, col;
    if (res.outcome === 'ok') {
      const st = SN.score(LV, res, used(), bpm);
      txt = `Melodi tamam · ${LV.rhythm ? rhythmHint(q) : 'ritim serbest'} · ${stars(st)}`;
      col = st === 3 ? '#51cf66' : '#fcc419';
    } else { txt = reasonText(res); col = '#ff8787'; }
    ctx.font = '13px system-ui'; ctx.fillStyle = col; ctx.fillText(txt, W / 2, by0 + 22);
  }

  // ilk bölüm ipucu
  if (mode === 'edit' && !result && li < 2 && !used()) {
    const lines = li === 0
      ? ['Kesikli çizgi topun yolunu gösterir', 'Boş bir kareye dokun: ayna koy', 'Aynaya tekrar dokun: yönü değişir, bir daha: kalkar', 'Hazır olunca ▶ Oynat']
      : ['Top bir notaya uğradığında o nota çalar', 'Yanlış notaya uğrarsa deneme biter', 'Sağ tık: aynayı direkt kaldır'];
    const y0 = by0 + 46;
    rrect(30, y0 - 18, W - 60, lines.length * 22 + 12, 12); ctx.fillStyle = '#1c1e2be6'; ctx.fill();
    ctx.fillStyle = '#a3a9c2'; ctx.font = '13px system-ui';
    lines.forEach((s, i) => ctx.fillText(s, W / 2, y0 + i * 22));
  }

  if (toast) {
    const k = (now - toast.at) / 1800;
    if (k > 1) toast = null;
    else { ctx.globalAlpha = Math.min(1, (1 - k) * 3); ctx.fillStyle = '#e9ecf5'; ctx.textAlign = 'center'; ctx.font = '14px system-ui'; ctx.fillText(toast.msg, W / 2, H - 20); ctx.globalAlpha = 1; }
  }
  if (result && mode === 'edit') drawResult(result);
  if (songPlay) drawSong(now);
}

function fitText(s, x, y, maxW, size) {          // sığmazsa yazıyı küçült
  let f = size;
  do { ctx.font = `${f}px system-ui`; } while (ctx.measureText(s).width > maxW && --f > 9);
  ctx.fillText(s, x, y);
}

// tam şarkı çalarken: cümle sırası, çalan nota ve ilerleme
function drawSong(now) {
  const t = (now - songPlay.start) / 1000;
  if (t > songPlay.end) { songPlay = null; updateUI(); return; }
  let cur = -1; songPlay.ev.forEach((e, i) => { if (t >= e.t) cur = i; });
  const e = songPlay.ev[Math.max(0, cur)];
  ctx.fillStyle = '#0b0c14ee'; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center'; ctx.fillStyle = '#e9ecf5'; ctx.font = '700 24px system-ui';
  ctx.fillText(`🎵 ${songPlay.title}`, W / 2, 150);
  // cümle harfleri
  const ord = songPlay.order, bw = 44, gx = (W - ord.length * bw) / 2;
  ord.forEach((p, i) => {
    const on = cur >= 0 && e.pi === i, past = cur >= 0 && i < e.pi;
    rrect(gx + i * bw + 4, 190, bw - 8, 34, 8); ctx.fillStyle = on ? '#ffd43b' : past ? '#3a3e58' : '#1c1e2b'; ctx.fill();
    ctx.fillStyle = on ? '#15161f' : '#a3a9c2'; ctx.font = '600 15px system-ui'; ctx.fillText(p, gx + i * bw + bw / 2, 212);
  });
  // çalan nota: büyük renkli daire, vuruşta nabız atar
  if (cur >= 0) {
    const age = t - e.t, pulse = Math.max(0, 1 - age * 4);
    ctx.beginPath(); ctx.arc(W / 2, 360, 70 + pulse * 14, 0, 7); ctx.fillStyle = COL[e.note]; ctx.fill();
    ctx.fillStyle = '#15161f'; ctx.font = '700 34px system-ui'; ctx.fillText(e.note, W / 2, 372);
  }
  // ilerleme çubuğu
  const k = Math.min(1, t / songPlay.end);
  rrect(60, 480, W - 120, 6, 3); ctx.fillStyle = '#2a2d42'; ctx.fill();
  rrect(60, 480, (W - 120) * k, 6, 3); ctx.fillStyle = '#ffd43b'; ctx.fill();
  ctx.fillStyle = '#5c6180'; ctx.font = '12px system-ui'; ctx.fillText('durdurmak için dokun', W / 2, 520);
}

function drawResult(r) {
  const w = 336, h = r.ok ? 190 : 150, x = (W - w) / 2, y = 260;
  ctx.fillStyle = '#000a'; ctx.fillRect(0, TOP, W, H - TOP);
  rrect(x, y, w, h, 16); ctx.fillStyle = '#1c1e2b'; ctx.fill(); ctx.strokeStyle = '#2e3147'; ctx.lineWidth = 1; ctx.stroke();
  ctx.textAlign = 'center';
  if (r.ok) {
    ctx.fillStyle = '#e9ecf5'; ctx.font = '700 22px system-ui'; ctx.fillText(r.record ? 'Yeni rekor!' : 'Bravo!', W / 2, y + 38);
    ctx.fillStyle = r.assisted ? '#6b7090' : '#ffd43b'; ctx.font = '30px system-ui'; ctx.fillText(stars(r.stars), W / 2, y + 78);
    ctx.fillStyle = '#c5cae0'; ctx.font = '15px system-ui';
    ctx.fillText(`${r.used} ayna  ·  ${r.bpm} BPM  ·  ${LV.rhythm ? (r.rhythmOk ? 'ritim tam' : 'ritim tutmadı') : 'ritim serbest'}`, W / 2, y + 108);
    ctx.fillStyle = '#8a90a8'; ctx.font = '13px system-ui';
    const tip = r.assisted ? '💡 Çözüm görüldü · skor sıralamaya girmez'
      : LV.rhythm && !r.rhythmOk ? rhythmHint(r, true)
      : r.used > LV.par ? `3★ için en fazla ${LV.par} ayna kullan` : 'Kusursuz!';
    ctx.fillText(tip, W / 2, y + 134);
    if (r.songDone) { ctx.fillStyle = '#ffd43b'; ctx.font = '600 14px system-ui'; ctx.fillText(`🎵 ${r.songDone} tamam! Alttan dinle`, W / 2, y + 160); }
    else if (r.newUnlock) { ctx.fillStyle = '#69db7c'; ctx.fillText('Sonraki bölüm açıldı  ▶', W / 2, y + 158); }
  } else {
    ctx.fillStyle = '#e9ecf5'; ctx.font = '700 21px system-ui'; ctx.fillText('Olmadı', W / 2, y + 38);
    ctx.fillStyle = '#ff8787'; ctx.font = '15px system-ui'; ctx.fillText(r.reason, W / 2, y + 68);
    ctx.fillStyle = '#c5cae0'; ctx.fillText(`${r.got}/${r.n} nota doğru sırada`, W / 2, y + 94);
  }
  ctx.fillStyle = '#5c6180'; ctx.font = '12px system-ui'; ctx.fillText('kapatmak için dokun', W / 2, y + h - 12);
}

// ---------- Döngü ----------
function frame(now) { draw(now); requestAnimationFrame(frame); }

// test/geliştirme için
window.__sn = { LEVELS, loadLevel, startRun, tapCell, setBpm, playSong, get songPlay() { return songPlay; },get bpm() { return bpm; },get mirrors() { return mirrors; }, get result() { return result; }, get mode() { return mode; }, get preview() { return pv; } };

resize();
let first = 0;                                   // ilk bitirilmemiş bölümden başla
while (first < LEVELS.length - 1 && save.best[idOf(first)]) first++;
loadLevel(first);
requestAnimationFrame(frame);
