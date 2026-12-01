// Bölüm üretici çekirdeği (izgara/gen.cjs ve oyun/uret.cjs kullanır).
// Yöntem: melodiye uyan rastgele bir yol çizilir (dönüşler = oyuncunun koyacağı aynalar),
// notalar yolun üstüne doğru adımlara yerleştirilir, dönüş noktalarının düz devamına tuzak
// notalar, boş yerlere duvar ve sabit ayna serpilir. Her aday çözücüyle doğrulanır.
const SN = require('./core.js');
const { solveLevel } = require('./solver.cjs');

const CH = Object.fromEntries(Object.entries(require('./core.js').NOTES).map(([ch, n]) => [n, ch]));   // nota adı → harita harfi
const START = { '1,0': '>', '-1,0': '<', '0,-1': '^', '0,1': 'v' };
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

function rngOf(seed) {                         // mulberry32
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const pick = (rng, arr) => arr[Math.floor(rng() * arr.length)];
const mirrorFor = (d, e) => (e[0] === -d[1] && e[1] === -d[0] ? '/' : '\\');   // d yönünden e yönüne çeviren ayna

// sekme ile bitirilebilir mi: b. nota (b-1)'in sekmeyle tekrarı, sonrası yolun geri sarılması
function bounceIndex(notes, T) {
  const n = notes.length;
  for (let b = n - 1; b >= 1; b--) {
    if (notes[b] !== notes[b - 1] || T[b] - T[b - 1] !== 1) continue;
    let ok = true;
    for (let m = 1; b + m < n; m++) {
      const j = b - 1 - m;
      if (j < 0 || notes[j] !== notes[b + m] || T[b + m] - T[b] !== T[b - 1] - T[j]) { ok = false; break; }
    }
    if (ok) return b;
  }
  return -1;
}

// Kendini kesebilen yol. Kurallar yürürken zorlanır, böylece aday tutarlı olur:
//  - Bir kareye yeniden girilirse, oradaki davranış ilk geçişteki gibidir: aynalıysa aynı ayna
//    yeni yönü belirler, düz geçildiyse yine düz geçilir.
//  - Bir kareye yalnızca aynı "nota rolüyle" yeniden girilebilir: iki geçiş de aynı notanın
//    çalındığı anlarsa (aynı nota karesi iki kez kullanılır) ya da ikisi de notasız anlarsa.
// st0 (çok toplu): önceki topların kare durumları; yeni top onlarla aynı kurallara uyar
// (ortak kareden aynı ayna davranışıyla ve aynı nota rolüyle geçer). shared: diğer topun
// karelerine kaç kez girildi (topların etkileşimi).
// fixed (prizma): {r, c, d} altın top bu kareden bu yönle doğar (kare beyazın durumunda zaten var)
function walkCross(spec, R, C, pathLen, T, notes, want, rng, st0, ball = 0, fixed = null) {
  const noteAt = {}; T.forEach((t, i) => { noteAt[t] = notes[i]; });
  const K = (r, c) => r + ',' + c;
  let start = fixed ? { r: fixed.r, c: fixed.c } : { r: Math.floor(rng() * R), c: Math.floor(rng() * C) };
  for (let i = 0; !fixed && st0 && st0.has(K(start.r, start.c)) && i < 30; i++) start = { r: Math.floor(rng() * R), c: Math.floor(rng() * C) };
  if (!fixed && st0 && st0.has(K(start.r, start.c))) return null;
  let d = fixed ? fixed.d : pick(rng, DIRS);
  const st = st0 || new Map();
  if (!fixed) st.set(K(start.r, start.c), { m: null, note: null, b: ball, start: true });
  const cells = [start], turns = [];
  let revisits = 0, shared = 0, again = false;
  const seen = e => { const cur = cells[cells.length - 1]; return st.has(K(cur.r + e[1], cur.c + e[0])) ? 1 : 0; };
  for (let s = 1; s <= pathLen; s++) {
    const cur = cells[s - 1], cs = st.get(K(cur.r, cur.c));
    let order;
    if (s === 1 || again) {                              // yeniden girilen kare: ilk geçişteki ayna yönü belirler
      const fd = cs.m ? SN.turn(d[0], d[1], cs.m) : d;
      if (!fd) return null;                              // düz aynanın kenarına geldi: kırılır
      order = [fd];
    } else {
      const left = pathLen - s + 1, need = want - turns.length;
      const pTurn = Math.min(0.9, Math.max(0.05, need / left));
      const side = rng() < 0.5 ? [[d[1], -d[0]], [-d[1], d[0]]] : [[-d[1], d[0]], [d[1], -d[0]]];
      order = rng() < pTurn ? [...side, d] : [d, ...side];
      if (rng() < spec.cross) order = order.slice().sort((a, b) => seen(b) - seen(a));
      if (spec.rev && rng() < spec.rev) order = [[-d[0], -d[1]], ...order];   // düz aynayla geri dönüş
    }
    let moved = false;
    for (const e of order) {
      const nr = cur.r + e[1], nc = cur.c + e[0];
      if (nr < 0 || nc < 0 || nr >= R || nc >= C) continue;
      const key = K(nr, nc), ex = st.get(key), nt = noteAt[s] || null;
      if (ex && ex.note !== nt) continue;
      if (ex && ex.start && ex.b !== ball) continue;          // diğer topun başlangıç karesine girme
      if (!again && s > 1 && (e[0] !== d[0] || e[1] !== d[1])) {
        const back = e[0] === -d[0] && e[1] === -d[1];
        cs.m = back ? (d[0] ? '|' : '-') : mirrorFor(d, e);
        turns.push({ r: cur.r, c: cur.c, m: cs.m, d, back });
      }
      d = e; cells.push({ r: nr, c: nc });
      if (ex) { revisits++; if (ex.b !== ball) shared++; again = true; } else { st.set(key, { m: null, note: nt, b: ball }); again = false; }
      moved = true; break;
    }
    if (!moved) return null;
  }
  return { cells, turns, revisits, shared, d, st };
}

// İki Ses: iki top, ortak aynalar. 1. topun yolu çizilir, 2. top onun kare durumlarına uyarak
// yürür; spec.minShare: 2. topun 1.'nin karelerinden en az kaç kez geçmesi gerektiği.
// Prizmanın yeri: beyazın ilk kez girdiği, notasız, düz geçtiği bir kare; altın topun ilk notasından
// en az spec.prismGap[0] (varsayılan 1) adım önce. Altın top prizmanın eğimine göre sapar.
function pickSplit(w, gFirst, spec, rng) {
  const K = (r, c) => r + ',' + c, firstAt = new Map(), gap = spec.prismGap || [1, 99];
  w.cells.forEach((p, i) => { if (!firstAt.has(K(p.r, p.c))) firstAt.set(K(p.r, p.c), i); });
  const cand = [];
  for (let s = 1; s + 1 < w.cells.length; s++) {
    const a = w.cells[s - 1], p = w.cells[s], n = w.cells[s + 1], key = K(p.r, p.c), e = w.st.get(key);
    if (firstAt.get(key) !== s || !e || e.note || e.m || e.start) continue;
    if (n.r - p.r !== p.r - a.r || n.c - p.c !== p.c - a.c) continue;   // düz geçiş
    if (gFirst - s < gap[0] || gFirst - s > gap[1]) continue;
    cand.push({ s, r: p.r, c: p.c, d: [p.c - a.c, p.r - a.r] });
  }
  if (!cand.length) return null;
  const x = pick(rng, cand), m = rng() < 0.5 ? '/' : '\\';
  return { ...x, m, gd: SN.turn(x.d[0], x.d[1], m) };
}
const START2 = { '1,0': 'E', '-1,0': 'W', '0,-1': 'N', '0,1': 'S' };
function buildMulti(lv, spec, palette, rng) {
  const R = spec.rows, C = spec.cols, L0 = spec.lead || [1, 3];
  const walks = [];
  let st = null;
  let prism = null;                                      // spec.prism: altın top beyazın yolundaki prizmada doğar
  for (let b = 0; b < lv.parts.length; b++) {
    const p = lv.parts[b];
    let T = [L0[0] + Math.floor(rng() * (L0[1] - L0[0] + 1))];
    if (spec.prism && b) T = [walks[0].T[0] + p.delay];   // giriş vuruşu beyazın ilk notasına göre sabit
    else if (b && T[0] > walks[0].T[0] + p.delay) return null;   // düğme: altın top beyazdan önce kalkamaz
    for (let i = 1; i < p.notes.length; i++) T.push(T[i - 1] + p.beats[i - 1]);
    const tr = spec.turnsEach || [1, 3];
    const want = tr[0] + Math.floor(rng() * (tr[1] - tr[0] + 1));
    let fixed = null;
    if (spec.prism && b) {
      prism = pickSplit(walks[0], T[0], spec, rng);
      if (!prism) return null;
      fixed = { r: prism.r, c: prism.c, d: prism.gd };
      T = T.map(x => x - prism.s);                         // altın topun saati doğuşundan başlar
    }
    const w = walkCross(spec, R, C, T[T.length - 1], T, p.notes, want, rng, st, b, fixed);
    if (!w) return null;
    w.T = T; walks.push(w); st = w.st;
  }
  const shared = walks.slice(1).reduce((a, w) => a + w.shared, 0);
  if (shared < (spec.minShare || 0)) return null;
  const turns = walks.flatMap(w => w.turns);
  if (turns.length < spec.turns[0] || turns.length > spec.turns[1]) return null;
  if (spec.spread) {
    const all = walks.flatMap(w => w.cells), rs = all.map(p => p.r), cl = all.map(p => p.c);
    if (Math.max(...rs) - Math.min(...rs) + 1 < Math.ceil(spec.spread * R)) return null;
    if (Math.max(...cl) - Math.min(...cl) + 1 < Math.ceil(spec.spread * C)) return null;
  }
  const vis = new Set(walks.flatMap(w => w.cells.map(p => p.r + ',' + p.c)));
  const grid = Array.from({ length: R }, () => Array(C).fill('.'));
  const free = (r, c) => r >= 0 && c >= 0 && r < R && c < C && grid[r][c] === '.' && !vis.has(r + ',' + c);
  walks.forEach((w, b) => {
    const a = w.cells[0], n1 = w.cells[1], key = `${n1.c - a.c},${n1.r - a.r}`;
    if (prism && b) grid[a.r][a.c] = prism.m === '/' ? 'P' : 'Q';
    else grid[a.r][a.c] = (b ? START2 : START)[key];
  });
  for (let b = 0; b < walks.length; b++) {
    const w = walks[b], p = lv.parts[b];
    for (let i = 0; i < p.notes.length; i++) {
      const q = w.cells[w.T[i]], ch = CH[p.notes[i]];
      if (grid[q.r][q.c] !== '.' && grid[q.r][q.c] !== ch) return null;
      grid[q.r][q.c] = ch;
    }
  }
  const fixedTurns = new Set();
  for (let f = 0; f < (spec.fixed || 0) && fixedTurns.size < turns.length - 1; f++) {
    const t = pick(rng, turns); const key = t.r + ',' + t.c;
    if (fixedTurns.has(key) || grid[t.r][t.c] !== '.') continue;
    fixedTurns.add(key); grid[t.r][t.c] = t.m;
  }
  let decoys = 0;
  for (const t of turns) {
    const ar = t.r + t.d[1], ac = t.c + t.d[0];
    if (free(ar, ac) && rng() < 0.75 && decoys < spec.decoys) { grid[ar][ac] = CH[pick(rng, palette)]; decoys++; }
  }
  for (let guard = 0; decoys < spec.decoys && guard < 200; guard++) {
    const r = Math.floor(rng() * R), c = Math.floor(rng() * C);
    if (free(r, c)) { grid[r][c] = CH[pick(rng, palette)]; decoys++; }
  }
  for (let w = 0, guard = 0; w < (spec.walls || 0) && guard < 200; guard++) {
    const r = Math.floor(rng() * R), c = Math.floor(rng() * C);
    if (free(r, c)) { grid[r][c] = '#'; w++; }
  }
  for (let w = 0, guard = 0; w < (spec.fixedDecoys || 0) && guard < 200; guard++) {
    const r = Math.floor(rng() * R), c = Math.floor(rng() * C);
    if (free(r, c)) { grid[r][c] = SN.MIRRORS[Math.floor(rng() * 4)]; w++; }
  }
  const intended = {};
  turns.forEach(t => { if (!fixedTurns.has(t.r + ',' + t.c)) intended[t.r + ',' + t.c] = t.m; });
  return { map: grid.map(row => row.join('')), intended, turns: turns.length, revisits: shared };
}

function build(lv, spec, palette, rng) {
  const R = spec.rows, C = spec.cols, k = spec.k || 1, n = lv.notes.length;
  const gaps = lv.beats.map(b => b * k);
  if (gaps.some(x => !Number.isInteger(x))) throw new Error(`${lv.id}: k=${k} ile aralıklar tam sayı değil`);
  // spec.lead [a, b]: top ilk notaya kaç adımda varır (uzak başlangıç alanı genişletir)
  const L0 = spec.lead || [1, 2];
  const T = [L0[0] + Math.floor(rng() * (L0[1] - L0[0] + 1))];
  for (let i = 1; i < n; i++) T.push(T[i - 1] + gaps[i - 1]);
  const bi = spec.bounce ? bounceIndex(lv.notes, T) : -1;
  const pathLen = bi >= 0 ? T[bi - 1] : T[n - 1];
  const want = spec.turns[0] + Math.floor(rng() * (spec.turns[1] - spec.turns[0] + 1));

  // spec.cross (0-1): yol kendini kesebilir (bkz. walkCross); spec.minCross: en az kaç tekrar ziyaret.
  const cross = spec.cross || 0;
  let revisits = 0, start, d, pathCells, vis, turns;
  if (cross) {
    const w = walkCross(spec, R, C, pathLen, T, lv.notes, want, rng);
    if (!w) return null;
    ({ cells: pathCells, turns, revisits, d } = w);
    start = pathCells[0];
    vis = new Set(pathCells.map(p => p.r + ',' + p.c));
  } else {
    start = { r: Math.floor(rng() * R), c: Math.floor(rng() * C) };
    d = pick(rng, DIRS);
    pathCells = [start]; vis = new Set([start.r + ',' + start.c]); turns = [];
    for (let s = 1; s <= pathLen; s++) {
      const cur = pathCells[s - 1];
      const left = pathLen - s + 1, need = want - turns.length;
      const pTurn = s === 1 ? 0 : Math.min(0.9, Math.max(0.05, need / left));
      const side = rng() < 0.5 ? [[d[1], -d[0]], [-d[1], d[0]]] : [[-d[1], d[0]], [d[1], -d[0]]];
      const order = rng() < pTurn ? [...side, d] : [d, ...side];
      let moved = false;
      for (const e of order) {
        if (s === 1 && e !== d) continue;                 // başlangıç karesine ayna konmaz
        const nr = cur.r + e[1], nc = cur.c + e[0];
        if (nr < 0 || nc < 0 || nr >= R || nc >= C || vis.has(nr + ',' + nc)) continue;
        if (e !== d) turns.push({ r: cur.r, c: cur.c, m: mirrorFor(d, e), d });
        d = e; pathCells.push({ r: nr, c: nc }); vis.add(nr + ',' + nc); moved = true; break;
      }
      if (!moved) return null;
    }
  }
  const nTurns = turns.length;
  if (nTurns < spec.turns[0] || nTurns > spec.turns[1]) return null;
  if (revisits < (spec.minCross || 0)) return null;
  if (spec.spread) {                                     // yol ızgaranın en az bu oranına yayılmalı (her iki eksende)
    const rs = pathCells.map(p => p.r), cl = pathCells.map(p => p.c);
    if (Math.max(...rs) - Math.min(...rs) + 1 < Math.ceil(spec.spread * R)) return null;
    if (Math.max(...cl) - Math.min(...cl) + 1 < Math.ceil(spec.spread * C)) return null;
  }

  const grid = Array.from({ length: R }, () => Array(C).fill('.'));
  const free = (r, c) => r >= 0 && c >= 0 && r < R && c < C && grid[r][c] === '.' && !vis.has(r + ',' + c);
  grid[start.r][start.c] = START[turnsDir(pathCells)];
  for (let i = 0; i < n && T[i] <= pathLen; i++) {
    const p = pathCells[T[i]], ch = CH[lv.notes[i]];
    if (grid[p.r][p.c] !== '.' && grid[p.r][p.c] !== ch) return null;   // kesişen yolda aynı kareye farklı nota düşmesin
    grid[p.r][p.c] = ch;
  }
  if (bi >= 0) {                                         // sekme: son karenin önü kapalı olmalı
    const last = pathCells[pathLen], ar = last.r + d[1], ac = last.c + d[0];
    if (ar >= 0 && ac >= 0 && ar < R && ac < C) { if (!free(ar, ac)) return null; grid[ar][ac] = '#'; }
  }
  // sabit aynalar: yoldaki bazı dönüşler hazır gelir
  const fixedTurns = new Set();
  for (let f = 0; f < (spec.fixed || 0) && fixedTurns.size < turns.length - 1; f++) {
    const t = pick(rng, turns); const key = t.r + ',' + t.c;
    if (fixedTurns.has(key) || grid[t.r][t.c] !== '.') continue;   // sabit ayna nota karesine gelmesin
    fixedTurns.add(key); grid[t.r][t.c] = t.m;
  }
  // tuzaklar: dönüşlerin düz devamı
  let decoys = 0;
  for (const t of turns) {
    const ar = t.r + t.d[1], ac = t.c + t.d[0];
    if (free(ar, ac) && rng() < 0.75 && decoys < spec.decoys) { grid[ar][ac] = CH[pick(rng, palette)]; decoys++; }
  }
  for (let guard = 0; decoys < spec.decoys && guard < 200; guard++) {
    const r = Math.floor(rng() * R), c = Math.floor(rng() * C);
    if (free(r, c)) { grid[r][c] = CH[pick(rng, palette)]; decoys++; }
  }
  for (let w = 0, guard = 0; w < (spec.walls || 0) && guard < 200; guard++) {
    const r = Math.floor(rng() * R), c = Math.floor(rng() * C);
    if (free(r, c)) { grid[r][c] = '#'; w++; }
  }
  for (let w = 0, guard = 0; w < (spec.fixedDecoys || 0) && guard < 200; guard++) {
    const r = Math.floor(rng() * R), c = Math.floor(rng() * C);
    if (free(r, c)) { grid[r][c] = spec.m4 ? SN.MIRRORS[Math.floor(rng() * 4)] : rng() < 0.5 ? '/' : '\\'; w++; }
  }
  const map = grid.map(row => row.join(''));
  const intended = {};
  turns.forEach(t => { if (!fixedTurns.has(t.r + ',' + t.c)) intended[t.r + ',' + t.c] = t.m; });
  return { map, intended, turns: nTurns, revisits };

  function turnsDir(cells) { const a = cells[0], b = cells[1]; return `${b.c - a.c},${b.r - a.r}`; }
}

function evaluate(lv, cand) {
  const test = { ...lv, map: cand.map };
  const g = SN.parse(test);
  const used = Object.keys(cand.intended).length;
  const vs = SN.views(test, g), all = SN.simAll(vs, cand.intended);
  if (vs[1] && vs[1].prism && SN.entryOff(test, all[0], all[1]) !== 0) return null;
  for (let b = 0; b < vs.length; b++) {                  // her top amaçlanan yolla melodisini çalmalı
    const v = vs[b], res = all[b];
    if (res.outcome !== 'ok') return null;
    const bpm = test.bpm ? SN.bestBpm(v.lv, res) : test.tempo;
    if (bpm === null || !SN.rhythm(v.lv, res, bpm).ok) return null;
  }
  if (vs[1] && vs[1].trig && !SN.buttonFor(test, all[0], all[1])) return null;   // düğme konabilecek kare olmalı
  const target = lv.gen.par;
  if (lv.gen.quick && target) {
    // Hızlı mod: yalnızca "hedef ayna sayısıyla tek çözüm var mı" sorulur. Arama hedefle sınırlı
    // (used+1 yerine) ve 2. çözüm bulunca durur: iki çözüm = ya tek değil ya da par hedeften düşük.
    if (used < target) return null;
    const qs = solveLevel({ ...test, mirrors: target }, target, 2);
    if (qs.length !== 1 || qs[0].used !== target) return null;
    return { par: target, atPar: 1, total: 1, used, score: -(used - target) * 4 + (cand.revisits || 0) };
  }
  const sols = solveLevel({ ...test, mirrors: used + 1 }, used + 1, 3000);
  if (!sols.length) return null;
  const par = Math.min(...sols.map(s => s.used));
  if (par === 0) return null;
  const atPar = sols.filter(s => s.used === par).length;
  // ödül: par yüksek (amaçlanana yakın), par'da az çözüm, ek ayna ile de çok çözüm olmasın
  // spec.par verilmişse o zorluğa en yakın aday seçilir (zorluk eğrisi)
  const score = (target ? -Math.abs(par - target) * 30 : par * 10) - Math.log2(atPar) * 3 - Math.log2(sols.length) - (used - par) * 4;
  return { par, atPar, total: sols.length, used, score };
}

function generate(lv, palette) {
  const spec = lv.gen, rng = rngOf(spec.seed * 7919 + 17);
  if (spec.hard) return generateHard(lv, palette, rng);
  let best = null, tries = 0, valid = 0;
  const maxTries = spec.quick ? (spec.tries || 40000) : 4000, maxValid = spec.quick ? (spec.valid || 12) : 120;
  while (tries < maxTries && valid < maxValid) {
    tries++;
    const cand = (lv.parts && lv.parts.length > 1 ? buildMulti : build)(lv, spec, palette, rng);
    if (!cand) continue;
    const ev = evaluate(lv, cand);
    if (!ev) continue;
    valid++;
    if (!best || ev.score > best.ev.score) best = { cand, ev };
  }
  return best;
}

// Zor bölüm: hedef par'da tek çözümlü adaylar toplanır, aralarından açgözlü oyuncunun
// en az başardığı (ease en düşük) seçilir; eşitlikte daha çok kesişme.
function generateHard(lv, palette, rng) {
  const spec = lv.gen, spare = spec.spare ?? 1, pool = [];
  const { greedyEase } = require('./zorluk.cjs');
  for (let tries = 0; tries < (spec.tries || 30000) && pool.length < (spec.pool || 60); tries++) {
    const cand = (lv.parts && lv.parts.length > 1 ? buildMulti : build)(lv, spec, palette, rng);
    if (!cand) continue;
    const ev = evaluate(lv, cand);
    if (!ev || ev.par !== spec.par || ev.atPar !== 1) continue;
    const test = { ...lv, map: cand.map, mirrors: ev.par + spare };
    ev.ease = greedyEase(test, SN.parse(test), ev.par + spare);
    ev.revisits = cand.revisits;
    pool.push({ cand, ev });
  }
  pool.sort((a, b) => a.ev.ease - b.ev.ease || b.ev.revisits - a.ev.revisits || b.ev.score - a.ev.score);
  if (pool[0]) pool[0].ev.pool = pool.length;
  return pool[0] || null;
}

module.exports = { generate, build, buildMulti, evaluate, rngOf, CH };
