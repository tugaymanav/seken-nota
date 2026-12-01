// Ortak çözücü: bir bölümün (verilen ayna sınırına kadar) tüm çözümlerini bulur.
// Ritim puanlanan bölümlerde ritmi tutturamayan yollar erkenden budanır, yani bulunanlar
// hep ritmi doğru (3★'a aday) çözümlerdir. Ritimsiz bölümlerde tüm bitiren yollar sayılır.
// Prizmalı bölümde altın top, beyazın prizmada ayrıldığı yerden doğar ve kanona tam vuruşunda girmeli.
// Çok toplu bölümlerde (lv.parts) toplar sırayla benzetilir: aynalar ortak olduğundan 1. topun
// yolundaki kararlar 2. topun yolunu da etkiler; tüm toplar bitirirse çözüm sayılır.
const SN = require('./core.js');

function solveLevel(lv, maxMirrors = lv.mirrors, cap = 20000) {
  const g = SN.parse(lv);
  const vs = SN.views(lv, g).map(v => ({ ...v, prune: SN.makePrune(v.lv, v.g) }));
  const SET = lv.mirrorSet || ['/', '\\'];               // oyuncunun kullanabileceği ayna yönleri
  const all = [];
  (function rec(mirrors, decided, used) {
    if (all.length >= cap) return;
    let last = null, white = null, btn = null;
    for (const v of vs) {
      let res;
      if (v.prism) {                                      // prizma: altın top beyazın ayrıldığı yerden doğar
        const t0 = white.split ? white.split.t : 0, want = white.hits[0].t + lv.parts[1].delay - t0;
        const base = v.prune;                                // giriş vuruşu: ilk notası tam want adımında
        const prune = (hits, t) => (hits.length ? hits[0].t !== want : t >= want) || (base ? base(hits, t) : false);
        res = SN.simPrism(v, g, white, mirrors, { decided, prune });
        if (res.outcome === 'nosplit') return;
      } else res = SN.simulate(v.lv, v.g, mirrors, { decided, prune: v.prune });
      if (res.pruned) return;
      if (res.undecided) {
        const k = res.undecided;
        const d2 = new Set(decided); d2.add(k);
        rec(mirrors, d2, used);
        if (used < maxMirrors) for (const m of SET) rec({ ...mirrors, [k]: m }, d2, used + 1);
        return;
      }
      if (res.outcome !== 'ok') return;
      if (v.lv.bpm) { if (SN.bestBpm(v.lv, res) === null) return; }
      else if (v.lv.rhythm && !SN.rhythm(v.lv, res, v.lv.tempo).ok) return;
      if (v.prism && SN.entryOff(lv, white, res) !== 0) return;
      if (v.trig && !(btn = SN.buttonFor(lv, white, res))) return;   // düğmeli düet: düğme için uygun kare olmalı
      if (!white) white = res;
      last = res;
    }
    const bpm = lv.bpm ? SN.bestBpm(lv, last) : lv.tempo;
    if (lv.rhythm && bpm === null) return;                   // orantılı ama seçilebilir BPM yok
    const b = bpm || lv.tempo;
    const stars = vs.length > 1 ? 2 + (used <= lv.par ? 1 : 0) : SN.score(lv, last, used, b);   // çok topluda ritim zaten doğrulandı
    all.push({ mirrors, used, bpm: b, stars, steps: last.steps.length - 1, ...(btn ? { btn } : {}) });
  })({}, new Set(), 0);
  return all;
}

module.exports = { solveLevel };
