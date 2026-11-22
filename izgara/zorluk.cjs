// Zorluk ölçümü: "açgözlü oyuncu" benzetimi.
// Oyuncunun tipik davranışını taklit eder: önizlemeye bakar ve melodinin doğru kısmını
// (doğru notalar + doğru aralıklar) uzatan bir ayna koyar. Tek ayna yetmiyorsa iki aynalık
// hamle dener. Yanlış hamle sayılmaz; her adımda uzatan hamlelerden biri rastgele seçilir.
// ease = bu oyuncunun bölümü çözme olasılığı (tam hesap, ezberli özyineleme).
//   ease ≈ 1  → önizlemeyi takip etmek yetiyor (kolay)
//   ease ≈ 0  → ileriyi düşünmek gerekiyor: erken bir karar sonraki bir geçişi bozuyor (zor)
const SN = require('./core.js');

function goodPrefix(lv, res) {
  let n = 0;
  for (let i = 0; i < res.hits.length; i++) {
    if (!res.hits[i].ok) break;
    if (i > 0 && lv.rhythm && res.hits[i].t - res.hits[i - 1].t !== lv.beats[i - 1]) break;
    n++;
  }
  return n;
}

// topun girdiği, ayna konabilecek boş kareler (sırayla, tekrarsız)
function pathKeys(g, res, mirrors) {
  const out = [], seen = new Set();
  for (const s of res.steps) {
    if (s.bounce || s.t === 0) continue;
    const k = s.r + ',' + s.c;
    if (seen.has(k)) continue;
    seen.add(k);
    if (SN.placeable(g, s.r, s.c) && !mirrors[k]) out.push(k);
  }
  return out;
}

const keyOf = m => Object.keys(m).sort().map(k => k + m[k]).join(';');

function greedyEase(lv, g, budget) {
  const SET = lv.mirrorSet || ['/', '\\'];
  const memo = new Map();
  let states = 0;
  function moves(mirrors, base) {
    const res = SN.simulate(lv, g, mirrors), out = [];
    for (const k of pathKeys(g, res, mirrors)) for (const m of SET) {
      const m2 = { ...mirrors, [k]: m };
      if (goodPrefix(lv, SN.simulate(lv, g, m2)) > base) out.push(m2);
    }
    return out;
  }
  function P(mirrors) {
    const key = keyOf(mirrors);
    if (memo.has(key)) return memo.get(key);
    if (++states > 20000) return 0;                       // güvenlik sınırı
    const res = SN.simulate(lv, g, mirrors), base = goodPrefix(lv, res);
    let p = 0;
    if (res.outcome === 'ok' && base === lv.notes.length) p = 1;
    else {
      const used = Object.keys(mirrors).length;
      let c = used < budget ? moves(mirrors, base) : [];
      if (!c.length && used + 2 <= budget) {                // iki aynalık hamle
        const res0 = SN.simulate(lv, g, mirrors), seen = new Set();
        for (const k of pathKeys(g, res0, mirrors)) for (const m of SET)
          for (const m2 of moves({ ...mirrors, [k]: m }, base)) { const kk = keyOf(m2); if (!seen.has(kk)) { seen.add(kk); c.push(m2); } }
      }
      if (c.length) p = c.reduce((a, m2) => a + P(m2), 0) / c.length;
    }
    memo.set(key, p);
    return p;
  }
  return P({});
}

module.exports = { greedyEase, goodPrefix };
