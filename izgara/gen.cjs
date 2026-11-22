// Bölüm üretici: levels.js'teki `gen` tarifli bölümler için harita üretir ve maps.js'e yazar.
// Kullanım: node gen.cjs [bölüm-id ...]   (id verilmezse hepsi; verilmeyenlerin eski haritası korunur)
// Üretim çekirdeği genlib.cjs'te.
const fs = require('fs');
const path = require('path');
const { generate } = require('./genlib.cjs');

const MAPS_FILE = path.join(__dirname, 'maps.js');
// ---- çalıştır ----
const only = process.argv.slice(2);
delete require.cache[require.resolve('./levels.js')];
const { LEVELS, SONGS } = require('./levels.js');
let maps = {};
try { maps = require('./maps.js'); } catch (e) {}

for (const lv of LEVELS) {
  if (!lv.gen || (only.length && !only.includes(lv.id))) continue;
  const song = SONGS[lv.song];
  const palette = [...new Set(Object.values(song.phrases).flat().map(x => x[0]))];
  const t0 = Date.now();
  const best = generate({ ...lv, map: undefined }, palette);
  if (!best) { console.log(`${lv.id}: geçerli aday bulunamadı`); continue; }
  const { cand, ev } = best;
  maps[lv.id] = { map: cand.map, par: ev.par, mirrors: ev.par + 1 };
  console.log(`${lv.id}: par ${ev.par} (yolda ${ev.used} ayna) · par'da ${ev.atPar} çözüm, toplam ${ev.total} · ${Date.now() - t0} ms`);
  cand.map.forEach(row => console.log('    ' + row));
}

const body = Object.entries(maps).map(([id, m]) =>
  `  '${id}': { par: ${m.par}, mirrors: ${m.mirrors}, map: [\n${m.map.map(r => `    '${r.replace(/\\/g, '\\\\')}',`).join('\n')}\n  ] },`).join('\n');
fs.writeFileSync(MAPS_FILE,
  `'use strict';\n// gen.cjs ile üretildi (elle düzeltilebilir; yeniden üretmek istenmeyen bölümü gen.cjs'e id vermeden çalıştırma).\n` +
  `(function (root) {\n  const MAPS = {\n${body}\n  };\n` +
  `  if (typeof module !== 'undefined' && module.exports) module.exports = MAPS;\n  else root.SN_MAPS = MAPS;\n})(this);\n`);
console.log('maps.js yazıldı');
