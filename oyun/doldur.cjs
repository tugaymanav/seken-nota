// Harita doldurucu (2 Aralık 2026): boş kareleri tuzak notalarla azaltır, haritayı zorlaştırır.
// - Çözüm yolunun (her topun) geçtiği karelere dokunmaz; bu yüzden cozumler.js'teki çözüm geçerli kalır.
// - Önce yola komşu boş kareler doldurulur; nota çoğunlukla yolun o noktasında beklenen "sıradaki nota"
//   (yanlış dönüşte oyuncuyu kandırır), bazen şarkının rastgele bir notası.
// - Her eklemeden sonra çözücü: par aynayla tek 3★ çözüm kalmalı (yeni çözüm doğuran nota geri alınır).
// - Hedef boş oranı oyunda ilerledikçe düşer (ilk şarkılar hafif). İlerlemenin YEDEKSIZ oranından sonra
//   yedek ayna kalkar (mirrors = par).
// Kullanım: node doldur.cjs [bölüm-id ...] [--hepsi] [--kuru]   (--kuru: yazmadan dene)
const fs = require('fs'), path = require('path');
const SN = require('../izgara/core.js');
const { solveLevel } = require('../izgara/solver.cjs');
const { rngOf } = require('../izgara/genlib.cjs');
const { LEVELS, SONG } = require('./bolumler.js');
const SOLS = require('./cozumler.js');
const FILE = path.join(__dirname, 'haritalar.js');
let maps = require('./haritalar.js');
const args = process.argv.slice(2), only = args.filter(a => !a.startsWith('--')), dry = args.includes('--kuru');
const CH = Object.fromEntries(Object.entries(SN.NOTES).map(([ch, n]) => [n, ch]));
const MAIN = LEVELS.filter(l => !l.earOnly);
const YEDEKSIZ = 0.45;                                       // bu ilerlemeden sonra yedek ayna yok
const emptyTarget = p => Math.max(0.3, 0.62 - 0.34 * p);     // haritada boş kalabilecek en çok oran

function write() {
  const body = Object.entries(maps).map(([id, m]) =>
    `  '${id}': { par: ${m.par}, mirrors: ${m.mirrors}, map: [\n${m.map.map(r => `    '${r.replace(/\\/g, '\\\\')}',`).join('\n')}\n  ] },`).join('\n');
  fs.writeFileSync(FILE, `'use strict';\n// uret.cjs ile üretildi (doldur.cjs ile tuzak notalar eklendi).\n(function (root) {\n  const MAPS = {\n${body}\n  };\n` +
    `  if (typeof module !== 'undefined' && module.exports) module.exports = MAPS;\n  else root.SN_MAPS = MAPS;\n})(this);\n`);
}
const unique = (lv, map, par) => {
  const qs = solveLevel({ ...lv, map, mirrors: par }, par, 2);
  return qs.length === 1 && qs[0].used === par;
};

for (const lv of MAIN) {
  if (!maps[lv.id] || !SOLS[lv.id]) continue;
  if (only.length ? !only.includes(lv.id) : !args.includes('--hepsi')) continue;
  const t0 = Date.now(), m = maps[lv.id], p = MAIN.indexOf(lv) / (MAIN.length - 1);
  const test = { ...lv, map: m.map };
  const g = SN.parse(test), sol = { ...SOLS[lv.id] }; delete sol.btn;
  const rs = SN.simAll(SN.views(test, g), sol);
  if (rs.some(r => r.outcome !== 'ok')) { console.log(`${lv.id}: çözüm haritada çalışmıyor, atlandı`); continue; }
  const onPath = new Set(rs.flatMap(r => r.steps.map(s => s.r + ',' + s.c)));
  // her yol karesinde beklenen sıradaki nota (o kareden sonra çalınacak ilk nota)
  const expect = new Map();
  rs.forEach((r, b) => { const notes = b ? test.parts[b].notes : (test.parts ? test.parts[0].notes : test.notes);
    let hi = 0; r.steps.forEach(s => { if (s.hit !== undefined) hi = s.hit + 1; if (hi < notes.length) expect.set(s.r + ',' + s.c, notes[hi]); }); });
  const palette = [...new Set(Object.values(SONG[lv.song].phrases).flat().map(x => x[0]))].filter(n => CH[n]);
  const grid = m.map.map(row => row.split(''));
  const R = g.rows, C = g.cols, total = R * C;
  const empties = () => { const out = []; for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) if (grid[r][c] === '.' && !onPath.has(r + ',' + c)) out.push([r, c]); return out; };
  const emptyCount = () => grid.flat().filter(ch => ch === '.').length;
  const want = Math.floor(total * emptyTarget(p));
  const rng = rngOf(lv.id.split('').reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7) % 100000);
  const near = (r, c) => [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dr, dc]) => (r + dr) + ',' + (c + dc)).find(k => expect.has(k));
  let added = 0, tried = 0;
  const par = m.par;
  let cand = empties().sort((a, b) => (near(...b) ? 1 : 0) - (near(...a) ? 1 : 0) || rng() - 0.5);
  while (emptyCount() > want && cand.length && tried < 60) {
    const [r, c] = cand.shift(); tried++;
    const k = near(r, c), n = k && rng() < 0.75 ? expect.get(k) : palette[Math.floor(rng() * palette.length)];
    if (!CH[n]) continue;
    grid[r][c] = CH[n];
    const map = grid.map(row => row.join(''));
    if (unique(test, map, par)) added++; else grid[r][c] = '.';
  }
  const spare0 = p >= YEDEKSIZ && m.mirrors > par;
  if (!added && !spare0) { console.log(`${lv.id}: değişmedi (boş ${emptyCount()}/${total})`); continue; }
  maps[lv.id] = { ...m, map: grid.map(row => row.join('')), mirrors: spare0 ? par : m.mirrors };
  console.log(`${lv.id}: +${added} tuzak nota (${tried} deneme) · boş ${emptyCount()}/${total} (hedef ${want})${spare0 ? ' · yedek ayna kalktı' : ''} · ${Date.now() - t0} ms`);
  if (!dry) write();
}
console.log('bitti');
