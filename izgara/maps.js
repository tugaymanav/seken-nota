'use strict';
// gen.cjs ile üretildi (elle düzeltilebilir; yeniden üretmek istenmeyen bölümü gen.cjs'e id vermeden çalıştırma).
(function (root) {
  const MAPS = {
  'star-A': { par: 2, mirrors: 3, map: [
    '....>d',
    '..s..d',
    '..#lss',
    'r....l',
    '......',
    '....s#',
  ] },
  'star-B': { par: 3, mirrors: 4, map: [
    '..lf..',
    '...mmr',
    's..f.r',
    '...frd',
    '..r.<.',
    '..#...',
  ] },
  'star-C': { par: 3, mirrors: 4, map: [
    '......',
    '.lr..\\',
    '...#.#',
    'r....s',
    'fmmr.s',
    'fv...d',
    'ss....',
  ] },
  'lamb-A': { par: 3, mirrors: 4, map: [
    '......d',
    'm.d.#..',
    '...d...',
    '...mm..',
    '#..m..v',
    '.ddrdrm',
  ] },
  'lamb-B': { par: 3, mirrors: 4, map: [
    '.....s.',
    '.mrrr..',
    '.....^r',
    'r.mss.#',
    '..d..s.',
    '...#...',
  ] },
  'lamb-C': { par: 4, mirrors: 5, map: [
    '.#...s.',
    '..ss...',
    '.mmm...',
    '#..m...',
    '...rs.<',
    '..sdrm#',
    '.d...sd',
  ] },
  'lamb-D': { par: 3, mirrors: 4, map: [
    '..m..m.',
    '..d....',
    '.#.#./.',
    '.m.....',
    'rm.vs..',
    'drr/.rs',
  ] },
  'ode-A': { par: 4, mirrors: 5, map: [
    '......m',
    '.s.d.^m',
    '......f',
    'r#.#r.s',
    '..ssmfs',
    'f....ff',
    '.#...f.',
  ] },
  'ode-B': { par: 4, mirrors: 5, map: [
    '...rd...',
    '.m.r..s.',
    '..#.mf..',
    '..#..mv.',
    '...m...d',
    '#....mm.',
    '..fm.r.d',
  ] },
  'ode-C': { par: 4, mirrors: 5, map: [
    '.md...#.',
    '##.d<s.m',
    'r.r.d..r',
    '....d..s',
    '..m....s',
    'f.\\r...f',
    './f.....',
  ] },
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = MAPS;
  else root.SN_MAPS = MAPS;
})(this);
