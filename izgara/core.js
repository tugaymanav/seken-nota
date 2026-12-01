'use strict';
// Seken Nota (ızgara sürümü) — kurallar ve simülasyon. Tarayıcı ve Node (çözücü) aynı kodu kullanır.
//
// Kurallar:
//  - Top her vuruşta tam bir kare ilerler.
//  - Nota karesine girince o nota çalar. Beklenmeyen nota çalarsa deneme biter.
//  - Aynaya (/ ya da \) girince 90° döner. Ayna nota karesinin üstüne de konabilir.
//  - Duvara ya da kenara gelince top seker: o vuruşu yerinde geçirir, bulunduğu karenin
//    notası (varsa) yeniden çalar ve top geldiği yoldan geri döner.
//  - Topun hızı oyuncunun seçtiği BPM'dir (dakikada kaç kare). Ritim gerçek zamanla ölçülür:
//    notalar arasındaki süre şarkının temposundaki süreyle eşleşmeli (bkz. rhythm).
(function (root) {
  const NOTES = {
    d: 'Do', r: 'Re', m: 'Mi', f: 'Fa', s: 'Sol', l: 'La', t: 'Si', D: "Do'",   // D: ince (üst oktav) Do
    // kalın oktav (virgül), ince oktav (kesme), diyez (#) ve bemol (b)
    g: 'Sol,', a: 'La,', b: 'Si,', j: 'Sib,',
    1: 'Do#', 3: 'Re#', 4: 'Fa#', 5: 'Sol#', 6: 'Sib',
    R: "Re'", 8: "Re#'", M: "Mi'", F: "Fa'", 7: 'Fa#,', 2: 'Sol#,',
    e: 'Mib', A: 'Lab', X: "Mib'",
    i: 'Mi,', c: "Do#'", k: 'Re,', G: "Sol'",
  };
  const DIRS = { '>': [1, 0], '<': [-1, 0], '^': [0, -1], 'v': [0, 1] };
  const MAX_STEPS = 200;
  const MIRRORS = ['/', '-', '\\', '|'];          // döndürme sırası (oyun 4 yönü kullanır, ızgara sürümü yalnız / ve \)

  // 2. topun başlangıcı (İki Ses): E doğu, W batı, N kuzey, S güney
  const DIRS2 = { E: [1, 0], W: [-1, 0], N: [0, -1], S: [0, 1] };
  // Prizma (sabit): beyaz top içinden ilk geçişinde ikiye ayrılır. Beyaz düz devam eder, altın top
  // prizmanın eğimindeki aynadan sekmiş gibi 90° sapar (P: '/', Q: '\'). Ayrıldıktan sonra prizma
  // her iki topu da düz geçirir. Altın top prizmada doğar: kanona girişi beyazın yoluna bağlıdır.
  const PRISMS = { P: '/', Q: '\\' };

  // harita: '.' boş, '#' duvar, NOTES'taki harfler notalar, '/' '\' '|' '-' sabit ayna,
  //         > < ^ v başlangıç (1. top), E W N S başlangıç (2. top)
  function parse(lv) {
    const rows = lv.map.length, cols = lv.map[0].length;
    const cells = [];
    let start = null, start2 = null;
    const prisms = [];
    for (let r = 0; r < rows; r++) {
      if (lv.map[r].length !== cols) throw new Error(`${lv.title}: satır ${r} uzunluğu farklı`);
      const row = [];
      for (let c = 0; c < cols; c++) {
        const ch = lv.map[r][c];
        const cell = { wall: ch === '#', note: NOTES[ch] || null, fixed: MIRRORS.includes(ch) ? ch : null, prism: PRISMS[ch] || null };
        if (cell.prism) prisms.push({ r, c, m: cell.prism });
        else if (DIRS[ch]) { start = { r, c, dx: DIRS[ch][0], dy: DIRS[ch][1] }; cell.start = ch; }
        else if (DIRS2[ch]) { start2 = { r, c, dx: DIRS2[ch][0], dy: DIRS2[ch][1] }; cell.start = ch; cell.ball = 1; }
        else if (ch !== '.' && !cell.wall && !cell.note && !cell.fixed && !cell.prism) throw new Error(`${lv.title}: bilinmeyen karakter ${ch}`);
        row.push(cell);
      }
      cells.push(row);
    }
    if (!start) throw new Error(`${lv.title}: başlangıç yok`);
    return { rows, cols, cells, start, starts: start2 ? [start, start2] : [start], prisms };
  }

  // Çok toplu bölüm (lv.parts): her top kendi melodisini çalar, aynalar ortaktır, toplar birbirini
  // etkilemez. Her top için "görünüm" üretilir: {lv: notaları/vuruşları o topunki, g: başlangıcı o topunki};
  // böylece simulate/rhythm/makePrune değişmeden her top için ayrı çalışır.
  function views(lv, g) {
    if (!lv.parts || lv.parts.length < 2) return [{ lv, g }];
    // prizmalı bölüm: altın topun başlangıcı beyazın yoluna bağlı (prismG), görünümde g yer tutucu
    if (g.prisms && g.prisms.length) return lv.parts.map((p, b) => ({ lv: { ...lv, notes: p.notes, beats: p.beats, lastBeat: p.lastBeat }, g, prism: b > 0 }));
    // düğmeli düet: altın top kendi okundan, beyaz top düğmeye ilk girdiğinde kalkar (trig)
    return lv.parts.map((p, b) => ({ lv: { ...lv, notes: p.notes, beats: p.beats, lastBeat: p.lastBeat }, g: { ...g, start: g.starts[b] }, trig: b > 0 }));
  }

  // Prizma: beyaz topun sonucundan altın topun ızgara görünümü (prizmada, sapmış yönle doğar).
  // Altın topun adımları kendi doğuşuna göre (t = 0 prizmada); res.t0 beyazın saatinde doğuş anı.
  function prismG(g, res) {
    const s = res.split;
    return s ? { ...g, start: { r: s.r, c: s.c, dx: s.dx, dy: s.dy }, spent: true } : null;
  }
  const NOSPLIT = () => ({ steps: [], hits: [], outcome: 'nosplit', gaps: [], got: 0, t0: 0 });
  function simPrism(v, g, white, mirrors, opts) {
    const g2 = prismG(g, white);
    if (!g2) return NOSPLIT();
    const res = simulate(v.lv, g2, mirrors, opts);
    if (!res.pruned && !res.undecided) res.t0 = white.split.t;
    return res;
  }
  // Düğme (düet): oyuncu beyazın yoluna bir düğme koyar; altın top, beyaz top düğmenin karesine
  // İLK girdiği adımda kalkar (res.t0, beyazın saatinde). Düğme yoksa ya da beyaz üstünden geçmezse
  // altın top kalkmaz (outcome 'notrig'). Senkron bulmacanın parçası (prizmadaki giriş vuruşu gibi).
  const NOTRIG = () => ({ steps: [], hits: [], outcome: 'notrig', gaps: [], got: 0, t0: 0 });
  function firstEntry(white, key) {
    if (!key) return null;
    for (const s of white.steps) if (!s.bounce && s.r + ',' + s.c === key) return s.t;
    return null;
  }
  // iki topun yolu verildiğinde düğmenin olması gereken kare (yoksa null): altın topun ilk notası
  // beyazın ilk notasından tam `delay` adım sonra gelmeli ve beyaz o kareye o adımda ilk kez girmeli
  function buttonFor(lv, white, gold) {
    if (!white.hits.length || !gold.hits.length) return null;
    const t0 = white.hits[0].t + lv.parts[1].delay - gold.hits[0].t;
    if (t0 < 0) return null;
    const s = white.steps.find(x => x.t === t0);
    if (!s || s.bounce) return null;
    const key = s.r + ',' + s.c;
    return firstEntry(white, key) === t0 ? key : null;
  }
  // tüm topları benzet (oyun ve üretici): prizmalı bölümde altın top beyazdan sonra.
  // Düğmeli düette btn = düğmenin karesi ("r,c"); btn verilmezse (undefined) altın top serbest benzetilir.
  function simAll(vs, mirrors, btn) {
    const out = [];
    vs.forEach(v => {
      if (v.prism) { out.push(simPrism(v, v.g, out[0], mirrors)); return; }
      const res = simulate(v.lv, v.g, mirrors);
      if (v.trig && btn !== undefined) {
        const t0 = firstEntry(out[0], btn);
        if (t0 === null) { out.push(NOTRIG()); return; }
        res.t0 = t0;
      }
      out.push(res);
    });
    return out;
  }
  // prizmalı bölümde altın top kanona doğru vuruşta mı giriyor: ilk notalar arası = gecikme (adım)
  // dönen değer: 0 doğru, >0 altın top geç, <0 erken, null karşılaştırılamaz
  function entryOff(lv, white, gold) {
    if (!white.hits.length || !gold.hits.length) return null;
    return gold.t0 + gold.hits[0].t - white.hits[0].t - lv.parts[1].delay;
  }

  // oyuncunun ayna koyabileceği kare mi
  const placeable = (g, r, c) => { const k = g.cells[r][c]; return !k.wall && !k.fixed && !k.start && !k.prism; };
  // Ayna yönleri: '/' ve '\' topu 90° çevirir. '|' ve '-' düz aynalardır:
  // top yüzüne dik gelirse geri döner (aynı yoldan geri), kenarına gelirse (aynaya paralel) kırılır.
  // turn() null dönerse top kırıldı demektir.
  function turn(dx, dy, m) {
    if (m === '/') return [-dy, -dx];
    if (m === '\\') return [dy, dx];
    if (m === '|') return dx ? [-dx, dy] : null;
    if (m === '-') return dy ? [dx, -dy] : null;
    return [dx, dy];
  }

  // mirrors: { "r,c": "/" | "\\" | "|" | "-" }
  // opts.decided: Set — çözücü için; karar verilmemiş boş kareye girilince durur ve onu bildirir
  function simulate(lv, g, mirrors, opts = {}) {
    const notes = lv.notes;
    let { r, c, dx, dy } = g.start;
    const steps = [{ r, c, t: 0 }];
    const hits = [];
    const seen = new Set();
    let idx = 0, outcome = 'loop', bounceRun = 0;
    let split = null;                      // prizmada ayrılma (yalnız beyaz top, ilk geçiş)
    for (let t = 1; t <= MAX_STEPS; t++) {
      const nr = r + dy, nc = c + dx;
      const blocked = nr < 0 || nc < 0 || nr >= g.rows || nc >= g.cols || g.cells[nr][nc].wall;
      if (blocked) {
        if (++bounceRun >= 2) { outcome = 'stuck'; break; }
        dx = -dx; dy = -dy;
        const step = { r, c, t, bounce: true, bx: -dx, by: -dy };     // bx,by: duvarın yönü
        steps.push(step);
        const here = g.cells[r][c].note;                                // sekince bulunduğu karenin notası yeniden çalar
        if (here) {
          const ok = here === notes[idx];
          hits.push({ r, c, t, note: here, ok, bounce: true });
          step.hit = hits.length - 1;
          if (!ok) { outcome = 'wrong'; break; }
          if (++idx === notes.length) { outcome = 'ok'; break; }
        }
        if (opts.prune && opts.prune(hits, t)) return { pruned: true };
        continue;
      }
      bounceRun = 0;
      r = nr; c = nc;
      const key = r + ',' + c, cell = g.cells[r][c];
      if (opts.decided && placeable(g, r, c) && !opts.decided.has(key)) return { undecided: key };
      const step = { r, c, t };
      steps.push(step);
      if (cell.note) {
        const ok = cell.note === notes[idx];
        hits.push({ r, c, t, note: cell.note, ok });
        step.hit = hits.length - 1;
        if (!ok) { outcome = 'wrong'; break; }
        if (++idx === notes.length) { outcome = 'ok'; break; }
      }
      if (cell.prism && !g.spent && !split) { const nd = turn(dx, dy, cell.prism); split = { r, c, t, dx: nd[0], dy: nd[1] }; step.split = true; }
      const m = cell.fixed || mirrors[key];
      if (m) {
        const nd = turn(dx, dy, m);
        step.turn = m;
        if (!nd) { step.broken = true; outcome = 'broken'; break; }
        [dx, dy] = nd;
      }
      const sk = `${r},${c},${dx},${dy},${idx}`;
      if (seen.has(sk)) { outcome = 'loop'; break; }
      seen.add(sk);
      if (opts.prune && opts.prune(hits, t)) return { pruned: true };
    }
    const gaps = [];                       // art arda iki nota arasındaki adım sayısı
    for (let i = 0; i + 1 < hits.length; i++) gaps.push(hits[i + 1].t - hits[i].t);
    return { steps, hits, outcome, gaps, got: idx, split };
  }

  // Ritim gerçek zamanla ölçülür: top bpm hızında gider (adım = 60/bpm sn), şarkı lv.tempo'da.
  // Her aralık, şarkının vuruşuna çevrilir (adım × tempo / bpm) ve hedef vuruşla %TOL içinde eşleşmeli.
  const TOL = 0.04, BPM_MIN = 60, BPM_MAX = 240, BPM_STEP = 5;
  function rhythm(lv, res, bpm) {
    const beats = res.gaps.map(g => g * lv.tempo / bpm);
    const okEach = beats.map((b, i) => Math.abs(b / lv.beats[i] - 1) <= TOL);
    const ok = res.outcome === 'ok' && okEach.every(Boolean);
    // aralıklar hedefle orantılıysa doğru tempo (yalnız tempo yanlışsa ipucu için)
    let idealBpm = null;
    if (res.outcome === 'ok' && res.gaps.length) {
      const k = res.gaps[0] / lv.beats[0];
      if (res.gaps.every((g, i) => Math.abs(g / lv.beats[i] - k) < 1e-9)) idealBpm = lv.tempo * k;
    }
    return { ok, beats, okEach, idealBpm };
  }
  // seçilebilir bir BPM ile ritim tutuyor mu (çözücü için)
  function bestBpm(lv, res) {
    const r = rhythm(lv, res, lv.tempo);
    if (r.idealBpm === null) return null;
    const b = Math.round(r.idealBpm / BPM_STEP) * BPM_STEP;
    return b >= BPM_MIN && b <= BPM_MAX && rhythm(lv, res, b).ok ? b : null;
  }

  // Çözücü/üretici için budama: ritmi artık tutturamayacak bir yolu erkenden keser.
  // BPM ayarı yoksa top şarkı temposunda gider (k = 1 kare/vuruş); varsa k ilk aralıktan çıkar.
  function makePrune(lv, g) {
    if (!lv.rhythm) return null;
    const kMin = BPM_MIN / lv.tempo, kMax = BPM_MAX / lv.tempo, lead = g.rows * g.cols;
    return (hits, t) => {
      if (!hits.length) return t > lead;
      let k = lv.bpm ? null : 1;
      if (k === null && hits.length >= 2) {
        k = (hits[1].t - hits[0].t) / lv.beats[0];
        if (k < kMin - 1e-9 || k > kMax + 1e-9) return true;
      }
      if (k !== null) for (let i = 1; i < hits.length; i++)
        if (Math.abs(hits[i].t - hits[i - 1].t - lv.beats[i - 1] * k) > 1e-9) return true;
      const i = hits.length - 1;
      if (i >= lv.notes.length - 1) return false;
      return t - hits[i].t > lv.beats[i] * (k === null ? kMax : k) + 1e-9;
    };
  }

  function score(lv, res, used, bpm) {
    if (res.outcome !== 'ok') return 0;
    return 1 + (!lv.rhythm || rhythm(lv, res, bpm).ok ? 1 : 0) + (used <= lv.par ? 1 : 0);
  }

  const api = { NOTES, MIRRORS, DIRS2, PRISMS, turn, views, prismG, simPrism, simAll, entryOff, firstEntry, buttonFor, parse, simulate, rhythm, bestBpm, makePrune, score, placeable, MAX_STEPS, TOL, BPM_MIN, BPM_MAX, BPM_STEP };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SN = api;
})(this);
