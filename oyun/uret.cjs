// Bölüm üretici: bolumler.js'teki `gen` tarifli bölümlere harita üretir, haritalar.js'e yazar.
// Kullanım: node uret.cjs [bölüm-id ...]   (id verilmezse haritası olmayanlar; --hepsi ile tümü)
const fs = require('fs');
const path = require('path');
const { generate } = require('../izgara/genlib.cjs');

const FILE = path.join(__dirname, 'haritalar.js');
const args = process.argv.slice(2), all = args.includes('--hepsi'), only = args.filter(a => !a.startsWith('--'));
const { LEVELS, SONG } = require('./bolumler.js');
let maps = {};
try { maps = require('./haritalar.js'); } catch (e) {}

function write() {
  const body = Object.entries(maps).map(([id, m]) =>
    `  '${id}': { par: ${m.par}, mirrors: ${m.mirrors}, map: [\n${m.map.map(r => `    '${r.replace(/\\/g, '\\\\')}',`).join('\n')}\n  ] },`).join('\n');
  fs.writeFileSync(FILE,
    `'use strict';\n// uret.cjs ile üretildi.\n(function (root) {\n  const MAPS = {\n${body}\n  };\n` +
    `  if (typeof module !== 'undefined' && module.exports) module.exports = MAPS;\n  else root.SN_MAPS = MAPS;\n})(this);\n`);
}

for (const lv of LEVELS) {
  if (!lv.gen) continue;
  if (only.length ? !only.includes(lv.id) : (!all && maps[lv.id])) continue;
  const song = SONG[lv.song];
  // tuzak notalar: şarkının notaları; enstrüman bölümünde o enstrümanın partilerindeki notalar da
  const arrNotes = lv.inst && song.arr && song.arr[lv.inst] ? Object.values(song.arr[lv.inst]).join(' ').split(/\s+/).map(x => x.split(':')[0]).filter(n => n !== 'r') : [];
  const palette = [...new Set([...Object.values(song.phrases).flat().map(x => x[0]), ...arrNotes])];
  const t0 = Date.now();
  const best = generate({ ...lv, map: undefined }, palette);
  if (!best) { console.log(`${lv.id}: geçerli aday bulunamadı`); continue; }
  const { cand, ev } = best;
  maps[lv.id] = { map: cand.map, par: ev.par, mirrors: ev.par + (lv.gen.spare ?? 1) };
  console.log(`${lv.id}: par ${ev.par} (hedef ${lv.gen.par}) · par'da ${ev.atPar} çözüm, toplam ${ev.total}${ev.ease !== undefined ? ` · ease ${ev.ease.toFixed(2)} · kesişme ${ev.revisits} · havuz ${ev.pool}` : ''} · ${Date.now() - t0} ms`);
  cand.map.forEach(row => console.log('    ' + row));
  write();                                   // her bölümden sonra kaydet (uzun sürebilir)
}
console.log('bitti');
