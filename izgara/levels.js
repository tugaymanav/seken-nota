'use strict';
// Şarkılar ve bölümler.
// Harita: '.' boş, '#' duvar, d r m f s l = Do Re Mi Fa Sol La, '/' '\' sabit ayna, > < ^ v başlangıç.
// Bir bölüm ya elle çizilmiş `map` taşır ya da `gen` tarifiyle maps.js'ten gelir (gen.cjs üretir).
//
// Özellikler sırayla açılır (feature): bölümün alt yazısında "Yeni:" diye tanıtılır.
//   ayna → sıra → es (boş kare) → sekme → sabit ayna → top hızı (BPM)
// bpm: true ise oyuncu topun hızını ayarlar; değilse top şarkının temposunda sabit gider
// (o zaman bir kare = bir vuruş ve ritim kare sayısıyla birebir tutmalı).
(function (root) {
  const MAPS = (typeof module !== 'undefined' && module.exports)
    ? (() => { try { return require('./maps.js'); } catch (e) { return {}; } })()
    : (root.SN_MAPS || {});

  // Şarkılar: cümleler [nota, süre(vuruş)] listesi; order = şarkının tamamında cümlelerin sırası.
  const SONGS = {
    star: {
      title: 'Parlak Yıldız', tempo: 100, order: ['A', 'B', 'C', 'C', 'A', 'B'],
      phrases: {
        A: [['Do', 1], ['Do', 1], ['Sol', 1], ['Sol', 1], ['La', 1], ['La', 1], ['Sol', 2]],
        B: [['Fa', 1], ['Fa', 1], ['Mi', 1], ['Mi', 1], ['Re', 1], ['Re', 1], ['Do', 2]],
        C: [['Sol', 1], ['Sol', 1], ['Fa', 1], ['Fa', 1], ['Mi', 1], ['Mi', 1], ['Re', 2]],
      },
    },
    lamb: {
      title: 'Mary\'nin Kuzusu', tempo: 105, order: ['A', 'B', 'C', 'D'],
      phrases: {
        A: [['Mi', 1], ['Re', 1], ['Do', 1], ['Re', 1], ['Mi', 1], ['Mi', 1], ['Mi', 2]],
        B: [['Re', 1], ['Re', 1], ['Re', 2], ['Mi', 1], ['Sol', 1], ['Sol', 2]],
        C: [['Mi', 1], ['Re', 1], ['Do', 1], ['Re', 1], ['Mi', 1], ['Mi', 1], ['Mi', 1], ['Mi', 1]],
        D: [['Re', 1], ['Re', 1], ['Mi', 1], ['Re', 1], ['Do', 4]],
      },
    },
    ode: {
      title: 'Neşeye Övgü', tempo: 110, order: ['A', 'B', 'A', 'C'],
      phrases: {
        A: [['Mi', 1], ['Mi', 1], ['Fa', 1], ['Sol', 1], ['Sol', 1], ['Fa', 1], ['Mi', 1], ['Re', 1]],
        B: [['Do', 1], ['Do', 1], ['Re', 1], ['Mi', 1], ['Mi', 1.5], ['Re', 0.5], ['Re', 2]],
        C: [['Do', 1], ['Do', 1], ['Re', 1], ['Mi', 1], ['Re', 1.5], ['Do', 0.5], ['Do', 2]],
      },
    },
  };

  function L(o) {
    const lv = { rhythm: true, bpm: false, tempo: 100, ...o };
    if (o.song) {
      const s = SONGS[o.song], ph = s.phrases[o.phrase];
      lv.tempo = s.tempo;
      lv.notes = ph.map(x => x[0]);
      lv.beats = ph.slice(0, -1).map(x => x[1]);
    } else lv.beats = o.beats || lv.notes.slice(1).map(() => 1);
    if (!lv.map) {
      const m = MAPS[lv.id];
      if (m) { lv.map = m.map; lv.mirrors = lv.mirrors || m.mirrors; lv.par = lv.par || m.par; }
    }
    return lv;
  }

  const LEVELS = [
    // ---- Isınma: top sabit hızda, BPM yok ----
    L({
      id: 'w1', title: 'Isınma 1 · Ayna', sub: 'Boş kareye dokun: ayna koy',
      notes: ['Mi'], mirrors: 1, par: 1, rhythm: false, tempo: 90,
      map: [
        '..m..',
        '.....',
        '>...s',
        '.....',
        '.....',
      ],
    }),
    L({
      id: 'w2', title: 'Isınma 2 · Sıra önemli', sub: 'Önce Mi, sonra Sol · aynaya tekrar dokun: yön değişir',
      notes: ['Mi', 'Sol'], mirrors: 2, par: 2, rhythm: false, tempo: 90,
      map: [
        '.....',
        '.s.m.',
        '.....',
        '>....',
        '.....',
      ],
    }),
    L({
      id: 'w3', title: 'Isınma 3 · Kare = vuruş', sub: 'Yeni: ritim · Do ile Sol arası 2 vuruş = 2 adım',
      notes: ['Do', 'Sol'], beats: [2], mirrors: 1, par: 1, tempo: 90,
      map: [
        '......',
        '...s..',
        '>.d..s',
        '......',
        '......',
      ],
    }),
    L({
      id: 'w4', title: 'Isınma 4 · Sek', sub: 'Yeni: duvara sekince karenin notası yeniden çalar',
      notes: ['Mi', 'Sol', 'Sol', 'Mi'], mirrors: 2, par: 2, tempo: 100,
      map: [
        '.....',
        '..ms#',
        '.....',
        '.....',
        '>...d',
      ],
    }),

    // ---- Şarkı 1: Parlak Yıldız (yeni nota: La) ----
    L({ id: 'star-A', song: 'star', phrase: 'A', title: 'Parlak Yıldız 1', sub: 'Yeni nota: La · tekrar eden notaya sekmeyle de ulaşılır',
        gen: { rows: 6, cols: 6, turns: [2, 3], par: 2, bounce: true, decoys: 4, walls: 1, seed: 11 } }),
    L({ id: 'star-B', song: 'star', phrase: 'B', title: 'Parlak Yıldız 2', sub: 'İkili notalar yan yana',
        gen: { rows: 6, cols: 6, turns: [3, 3], par: 3, decoys: 5, walls: 1, seed: 12 } }),
    L({ id: 'star-C', song: 'star', phrase: 'C', title: 'Parlak Yıldız 3', sub: 'Yeni: gri aynalar sabit, yerinden oynamaz · son cümle',
        gen: { rows: 7, cols: 6, turns: [3, 4], par: 3, decoys: 6, walls: 2, fixed: 1, fixedDecoys: 1, seed: 13 } }),

    // ---- Şarkı 2: Mary'nin Kuzusu (es: boş kare = bekleme) ----
    L({ id: 'lamb-A', song: 'lamb', phrase: 'A', title: 'Mary\'nin Kuzusu 1', sub: 'Mi Mi Mi: üç kare art arda',
        gen: { rows: 6, cols: 7, turns: [3, 3], par: 3, decoys: 6, walls: 2, seed: 21 } }),
    L({ id: 'lamb-B', song: 'lamb', phrase: 'B', title: 'Mary\'nin Kuzusu 2', sub: 'Uzun nota (2 vuruş): arkasından bir boş kare gelmeli',
        gen: { rows: 6, cols: 7, turns: [3, 4], par: 3, decoys: 6, walls: 2, seed: 22 } }),
    L({ id: 'lamb-C', song: 'lamb', phrase: 'C', title: 'Mary\'nin Kuzusu 3', sub: 'Dört Mi',
        gen: { rows: 7, cols: 7, turns: [4, 5], par: 4, decoys: 8, walls: 3, fixed: 1, seed: 23 } }),
    L({ id: 'lamb-D', song: 'lamb', phrase: 'D', title: 'Mary\'nin Kuzusu 4', sub: 'Kapanış',
        gen: { rows: 6, cols: 7, turns: [4, 4], par: 3, decoys: 7, walls: 2, fixed: 1, fixedDecoys: 1, seed: 24 } }),

    // ---- Şarkı 3: Neşeye Övgü (top hızı açılır) ----
    L({ id: 'ode-A', song: 'ode', phrase: 'A', title: 'Neşeye Övgü 1', sub: 'Sekiz nota, tek nefes',
        gen: { rows: 7, cols: 7, turns: [4, 5], par: 4, decoys: 9, walls: 3, fixed: 1, seed: 31 } }),
    L({ id: 'ode-B', song: 'ode', phrase: 'B', title: 'Neşeye Övgü 2', bpm: true,
        sub: 'Yeni: top hızı! Uzun-kısa notalar için topu hızlandır (her kare yarım vuruş)',
        gen: { rows: 7, cols: 8, turns: [4, 4], par: 4, k: 2, decoys: 9, walls: 3, seed: 32 } }),
    L({ id: 'ode-C', song: 'ode', phrase: 'C', title: 'Neşeye Övgü 3', bpm: true, sub: 'Son cümle · tempoyu kulağınla bul',
        gen: { rows: 7, cols: 8, turns: [4, 5], par: 4, k: 2, decoys: 10, walls: 3, fixed: 1, fixedDecoys: 1, seed: 33 } }),
  ];

  const api = { LEVELS, SONGS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else { root.SN_LEVELS = LEVELS; root.SN_SONGS = SONGS; }
})(this);
