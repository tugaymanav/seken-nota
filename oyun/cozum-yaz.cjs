// Joker çözümleri: her bölümün en az aynalı 3★ çözümünü cozumler.js'e yazar (oyun ipucu ve tam çözüm jokeri kullanır).
// Kullanım: node cozum-yaz.cjs [bölüm-id ...]   (id verilirse yalnız onlar yeniden çözülür, diğerleri korunur)
// Harita değiştiğinde (uret.cjs) ilgili bölümler için yeniden çalıştır. Tamamı 10+ dakika sürer.
const fs = require('fs');
const path = require('path');
const { solveLevel } = require('../izgara/solver.cjs');
const { LEVELS } = require('./bolumler.js');

const FILE = path.join(__dirname, 'cozumler.js');
const only = process.argv.slice(2).filter(a => !a.startsWith('--'));
let sols = {};
try { sols = require('./cozumler.js'); } catch (e) {}

function write() {
  const ids = LEVELS.map(l => l.id).filter(id => sols[id]);
  const body = ids.map(id => `  '${id}': ${JSON.stringify(sols[id])},`).join('\n');
  fs.writeFileSync(FILE,
    `'use strict';\n// cozum-yaz.cjs ile üretildi: bölüm id → 3★ çözümün aynaları ("satır,sütun": yön).\n(function (root) {\n  const SOLS = {\n${body}\n  };\n` +
    `  if (typeof module !== 'undefined' && module.exports) module.exports = SOLS;\n  else root.SN_SOLS = SOLS;\n})(this);\n`);
}

let bad = 0;
for (const lv of LEVELS) {
  if (only.length && !only.includes(lv.id)) continue;
  if (!lv.map) { console.log(`${lv.id}: harita yok`); bad++; continue; }
  const t0 = Date.now();
  const three = solveLevel(lv).filter(s => s.stars === 3).sort((a, b) => a.used - b.used);
  if (!three.length) { console.log(`${lv.id}: 3★ çözüm YOK`); bad++; delete sols[lv.id]; continue; }
  sols[lv.id] = three[0].btn ? { ...three[0].mirrors, btn: three[0].btn } : three[0].mirrors;   // düğmeli düette düğmenin karesi de
  console.log(`${lv.id}: ${Object.keys(three[0].mirrors).length} ayna · ${Date.now() - t0} ms`);
  write();
}
write();
console.log(bad ? `${bad} sorunlu bölüm` : 'bitti');
