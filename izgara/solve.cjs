// Doğrulayıcı: her bölümün 3★ çözümünü bulur, en iyisini solutions.js'e yazar.
// Kullanım: node solve.cjs [--write]
const fs = require('fs');
const path = require('path');
const { LEVELS } = require('./levels.js');
const { solveLevel } = require('./solver.cjs');

const out = {};
let bad = 0;
LEVELS.forEach((lv, i) => {
  if (!lv.map) { console.log(`${i + 1}. ${lv.id}: HARİTA YOK (node gen.cjs)`); bad++; return; }
  const sols = solveLevel(lv);
  const three = sols.filter(s => s.stars === 3);
  const best = sols.slice().sort((a, b) => b.stars - a.stars || a.used - b.used || a.steps - b.steps)[0];
  const minUsed = three.length ? Math.min(...three.map(s => s.used)) : '-';
  const flag = three.length ? '' : '  <-- 3★ YOK';
  if (!three.length) bad++;
  console.log(`${String(i + 1).padStart(2)}. ${lv.id.padEnd(7)} ${lv.bpm ? 'BPM ' : '    '}${lv.notes.length} nota · ayna ${lv.mirrors}, par ${lv.par} · 3★ çözüm ${three.length} (en az ${minUsed} ayna)${best ? ` · ${best.bpm} BPM` : ''}${flag}`);
  if (best) out[i] = { m: best.mirrors, bpm: best.bpm };
});
console.log(bad ? `${bad} sorunlu bölüm` : 'Tüm bölümler 3★ ile çözülebiliyor');
if (process.argv.includes('--write')) {
  fs.writeFileSync(path.join(__dirname, 'solutions.js'),
    '// solve.cjs --write ile üretildi. Her bölüm için doğrulanmış en iyi çözüm (m: aynalar, bpm: top hızı).\nwindow.SN_SOLUTIONS = ' + JSON.stringify(out, null, 1) + ';\n');
  console.log('solutions.js yazıldı');
}
