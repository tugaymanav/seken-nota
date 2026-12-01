// Doğrulayıcı: her bölümün 3★ çözümünü bulur, zorluk özetini yazar.
// Kullanım: node check.cjs [--json]   (--json: bölüm id → en iyi 3★ aynalar, testler için)
const SN = require('../izgara/core.js');
const { solveLevel } = require('../izgara/solver.cjs');
const { LEVELS } = require('./bolumler.js');

const out = {};
let bad = 0;
for (const lv of LEVELS) {
  if (!lv.map) { if (!process.argv.includes('--json')) console.log(`${lv.id}: HARİTA YOK (node uret.cjs)`); bad++; continue; }
  const g = SN.parse(lv);
  const sols = solveLevel(lv);
  const three = sols.filter(s => s.stars === 3).sort((a, b) => a.used - b.used);
  const walls = lv.map.join('').split('#').length - 1;
  const fixed = lv.map.join('').replace(/[^/\\]/g, '').length;
  const decoys = [...lv.map.join('')].filter(ch => SN.NOTES[ch]).length - lv.notes.length;
  if (!three.length) bad++;
  out[lv.id] = three.length ? (three[0].btn ? { ...three[0].mirrors, btn: three[0].btn } : three[0].mirrors) : null;
  if (!process.argv.includes('--json'))
    console.log(`${lv.id.padEnd(7)} ${g.rows}x${g.cols} · ${String(lv.notes.length).padStart(2)} nota${lv.fast ? ' ⚡' : '  '} · ayna ${lv.mirrors} par ${lv.par} · duvar ${walls} sabit ${fixed} fazla-nota ~${decoys} · 3★ çözüm ${three.length}${three.length ? '' : '  <-- YOK'}`);
}
if (process.argv.includes('--json')) console.log(JSON.stringify(out));
else console.log(bad ? `${bad} sorunlu bölüm` : `Tüm ${LEVELS.length} bölüm 3★ ile çözülebiliyor`);
