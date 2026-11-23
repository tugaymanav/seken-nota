'use strict';
// Şarkılar ve bölümler. Kurallar ../izgara/core.js ile aynı.
// Her şarkı haritada bir bölge; cümleleri sırayla bölüm olur. Şarkılar ilerledikçe zorlaşır:
// ızgara büyür, tuzak nota / duvar / sabit ayna artar, yeni mekanikler sırayla açılır:
//   ayna → notaya ayna + es → duvar → sekme → sabit ayna → hızlı top (kare = yarım vuruş)
// Haritası elle çizilmeyen bölümler `gen` tarifiyle uret.cjs tarafından haritalar.js'e üretilir.
// Tüm şarkılar kamu malı (public domain).
(function (root) {
  const MAPS = (typeof module !== 'undefined' && module.exports)
    ? (() => { try { return require('./haritalar.js'); } catch (e) { return {}; } })()
    : (root.SN_MAPS || {});

  // cümleler: [nota, süre(vuruş)]; order: şarkının tamamında cümle sırası (ödül çalımı)
  const SONGS = [
    { id: 'star', title: 'Twinkle Twinkle', tempo: 100, order: ['A', 'B', 'C', 'C', 'A', 'B'],
      phrases: {
        A: [['Do', 1], ['Do', 1], ['Sol', 1], ['Sol', 1], ['La', 1], ['La', 1], ['Sol', 2]],
        B: [['Fa', 1], ['Fa', 1], ['Mi', 1], ['Mi', 1], ['Re', 1], ['Re', 1], ['Do', 2]],
        C: [['Sol', 1], ['Sol', 1], ['Fa', 1], ['Fa', 1], ['Mi', 1], ['Mi', 1], ['Re', 2]],
      } },
    { id: 'moon', title: 'By the Moonlight', tempo: 96, order: ['A', 'B', 'A', 'B'],
      phrases: {
        A: [['Do', 1], ['Do', 1], ['Do', 1], ['Re', 1], ['Mi', 2], ['Re', 2]],
        B: [['Do', 1], ['Mi', 1], ['Re', 1], ['Re', 1], ['Do', 4]],
      } },
    { id: 'lamb', title: 'Mary Had a Little Lamb', tempo: 105, order: ['A', 'B', 'C', 'D'],
      phrases: {
        A: [['Mi', 1], ['Re', 1], ['Do', 1], ['Re', 1], ['Mi', 1], ['Mi', 1], ['Mi', 2]],
        B: [['Re', 1], ['Re', 1], ['Re', 2], ['Mi', 1], ['Sol', 1], ['Sol', 2]],
        C: [['Mi', 1], ['Re', 1], ['Do', 1], ['Re', 1], ['Mi', 1], ['Mi', 1], ['Mi', 1], ['Mi', 1]],
        D: [['Re', 1], ['Re', 1], ['Mi', 1], ['Re', 1], ['Do', 4]],
      } },
    { id: 'fj', title: 'Are You Sleeping?', tempo: 100, order: ['A', 'B', 'C', 'C'],
      phrases: {
        A: [['Do', 1], ['Re', 1], ['Mi', 1], ['Do', 1], ['Do', 1], ['Re', 1], ['Mi', 1], ['Do', 1]],
        B: [['Mi', 1], ['Fa', 1], ['Sol', 2], ['Mi', 1], ['Fa', 1], ['Sol', 2]],
        C: [['Sol', 0.5], ['La', 0.5], ['Sol', 0.5], ['Fa', 0.5], ['Mi', 1], ['Do', 1]],
      } },
    { id: 'ode', title: 'Ode to Joy', tempo: 110, order: ['A', 'B', 'A', 'C'],
      phrases: {
        A: [['Mi', 1], ['Mi', 1], ['Fa', 1], ['Sol', 1], ['Sol', 1], ['Fa', 1], ['Mi', 1], ['Re', 1]],
        B: [['Do', 1], ['Do', 1], ['Re', 1], ['Mi', 1], ['Mi', 1.5], ['Re', 0.5], ['Re', 2]],
        C: [['Do', 1], ['Do', 1], ['Re', 1], ['Mi', 1], ['Re', 1.5], ['Do', 0.5], ['Do', 2]],
      } },
    { id: 'jb', title: 'Jingle Bells', tempo: 120, order: ['A', 'B', 'C', 'A', 'B', 'D'],
      phrases: {
        A: [['Mi', 1], ['Mi', 1], ['Mi', 2], ['Mi', 1], ['Mi', 1], ['Mi', 2], ['Mi', 1], ['Sol', 1], ['Do', 1], ['Re', 1], ['Mi', 4]],
        B: [['Fa', 1], ['Fa', 1], ['Fa', 1], ['Fa', 1], ['Fa', 1], ['Mi', 1], ['Mi', 1], ['Mi', 1]],
        C: [['Mi', 1], ['Re', 1], ['Re', 1], ['Mi', 1], ['Re', 2], ['Sol', 2]],
        D: [['Mi', 1], ['Mi', 1], ['Sol', 1], ['Sol', 1], ['Fa', 1], ['Re', 1], ['Do', 4]],
      } },
  ];
  const SONG = Object.fromEntries(SONGS.map(s => [s.id, s]));
  // Usta Turu: tanıdık cümleler, kendini kesen yollar. Cümleler diğer şarkılardan alınır;
  // iki cümle tek bölümde birleşebilir (uzun yol).
  const cat = (...p) => [].concat(...p);
  SONGS.push({ id: 'usta', title: 'Master Tour', tempo: 100, order: ['A', 'B', 'C', 'D', 'E'],
    phrases: {
      A: SONG.star.phrases.A,
      B: cat(SONG.lamb.phrases.A, SONG.lamb.phrases.B),
      C: cat(SONG.fj.phrases.A, SONG.fj.phrases.B),
      D: cat(SONG.star.phrases.B, SONG.star.phrases.C),
      E: cat(SONG.jb.phrases.A, SONG.jb.phrases.B),
    } });
  SONG.usta = SONGS[SONGS.length - 1];

  // İki Ses: iki top, ortak aynalar. phrases = 1. ses (melodi), harm = 2. ses ve gecikmesi (vuruş).
  // Gecikme 0: iki top aynı anda çalar (akor). Gecikme > 0: kanon (2. top aynı melodiye geriden girer).
  const line = s => s.split(' ').map(x => { const [n, d] = x.split(':'); return [n, d ? +d : 1]; });
  SONGS.push({ id: 'iki', title: 'Two Voices', tempo: 100, order: ['A', 'B', 'C', 'D', 'E', 'F'],
    phrases: {
      A: SONG.star.phrases.A,
      B: SONG.star.phrases.B,
      C: SONG.lamb.phrases.A,
      D: SONG.ode.phrases.A,
      E: cat(SONG.fj.phrases.A, SONG.fj.phrases.B),
      F: SONG.jb.phrases.A,
    },
    harm: {
      A: { line: line('Mi Mi Mi Mi Fa Fa Mi:2'), delay: 0 },
      B: { line: line('La La Sol Sol Fa Fa Mi:2'), delay: 0 },
      C: { line: line('Sol Fa Mi Fa Sol Sol Sol:2'), delay: 0 },
      D: { line: line('Sol Sol La Si Si La Sol Sol'), delay: 0 },
      E: { line: SONG.fj.phrases.A, delay: 8 },                      // Frère Jacques kanonu
      F: { line: line('Sol Sol Sol:2 Sol Sol Sol:2 Sol Si Mi Fa Sol:4'), delay: 0 },
    } });
  SONG.iki = SONGS[SONGS.length - 1];

  // ---- Melodi düzeltmeleri: şarkıların asıl hâline daha yakın ----
  // Usta Turu ve İki Ses yukarıda eski (sade ritimli) cümleleri aldı; onların haritaları değişmesin diye
  // cümleler burada yeniden atanır (yerinde değiştirilmez).
  // Ay Işığında: orta bölüm kalın oktava iner (Re Re Re Re La, La, · Re Do Si, La, Sol,).
  Object.assign(SONG.moon.phrases, { C: line('Re Re Re Re La,:2 La,:2'), D: line('Re Do Si, La, Sol,:4') });
  SONG.moon.order = ['A', 'B', 'A', 'B', 'C', 'D', 'A', 'B'];
  // Frère Jacques: eksik "ding dang dong" (Do Sol, Do) eklendi; her cümle iki kez.
  SONG.fj.phrases.D = line('Do Sol, Do:2');
  SONG.fj.phrases.DD = cat(SONG.fj.phrases.D, SONG.fj.phrases.D);
  SONG.fj.order = ['A', 'B', 'C', 'C', 'D', 'D'];
  // Neşeye Övgü: eksik orta bölüm eklendi.
  SONG.ode.phrases.D = line('Re Re Mi Do Re Mi:0.5 Fa:0.5 Mi Do Re Mi:0.5 Fa:0.5 Mi Re Do Re Sol,:2');
  SONG.ode.order = ['A', 'B', 'A', 'C', 'D', 'A', 'C'];
  // Jingle Bells: "jingle all the way" noktalı (Do. Re), nakaratta eksik Mi eklendi, ikinci bitiş ayrı.
  Object.assign(SONG.jb.phrases, {
    A: line('Mi Mi Mi:2 Mi Mi Mi:2 Mi Sol Do:1.5 Re:0.5 Mi:4'),
    B: line('Fa Fa Fa:1.5 Fa:0.5 Fa Mi Mi Mi:0.5 Mi:0.5'),
    B2: line('Fa Fa Fa:1.5 Fa:0.5 Fa Mi Mi'),
    D: line('Mi:0.5 Mi:0.5 Sol Sol Fa Re Do:4'),
  });
  SONG.jb.order = ['A', 'B', 'C', 'A', 'B2', 'D'];

  // ---- Zor şarkılar (İki Ses'ten sonra): 10×10'a varan ızgara, çok tuzak, sabit ayna, kesişen yol, sis ----
  // Fazladan cümleler (order'da olmayan, ör. 'AB') yalnızca bölümlerde kullanılır: iki cümle tek nefeste.
  const add = s => { SONGS.push(s); SONG[s.id] = s; };
  add({ id: 'dd', title: 'Lightly Row', tempo: 110, order: ['A', 'B', 'A', 'C', 'D', 'E', 'A', 'C'],
    phrases: {
      A: line('Sol Mi Mi:2 Fa Re Re:2'),
      B: line('Do Re Mi Fa Sol Sol Sol:2'),
      C: line('Do Mi Sol Sol Do:4'),
      D: line('Re Re Re Re Re Mi Fa:2'),
      E: line('Mi Mi Mi Mi Mi Fa Sol:2'),
    } });
  SONG.dd.phrases.AB = cat(SONG.dd.phrases.A, SONG.dd.phrases.B);
  SONG.dd.phrases.AC = cat(SONG.dd.phrases.A, SONG.dd.phrases.C);
  add({ id: 'lb', title: 'London Bridge', tempo: 104, order: ['A', 'B', 'A', 'C'],
    phrases: {
      A: line('Sol:1.5 La:0.5 Sol Fa Mi Fa Sol:2'),
      B: line('Re Mi Fa:2 Mi Fa Sol:2'),
      C: line('Re:2 Sol:2 Mi Do:2'),
    } });
  SONG.lb.phrases.AC = cat(SONG.lb.phrases.A, SONG.lb.phrases.C);
  add({ id: 'ab', title: 'Old MacDonald', tempo: 112, order: ['A', 'B', 'A', 'B', 'C', 'D', 'A', 'B'],
    phrases: {
      A: line('Do Do Do Sol, La, La, Sol,:2'),
      B: line('Mi Mi Re Re Do:2'),
      C: line('Sol,:0.5 Sol,:0.5 Do Do Do:2 Sol,:0.5 Sol,:0.5 Do Do Do:2'),
      D: line('Do:0.5 Do:0.5 Do Do:0.5 Do:0.5 Do Do:0.5 Do:0.5 Do:0.5 Do:0.5 Do Do'),
    } });
  SONG.ab.phrases.AB = cat(SONG.ab.phrases.A, SONG.ab.phrases.B);
  // 6/8: bir vuruş = sekizlik (tempo sekizlik/dk). C cümlesinde ince Do (Do').
  add({ id: 'row', title: 'Row Your Boat', tempo: 180, unit: 0.5, order: ['A', 'B', 'C', 'D'],
    phrases: {
      A: line('Do:3 Do:3 Do:2 Re Mi:3'),
      B: line('Mi:2 Re Mi:2 Fa Sol:6'),
      C: line("Do' Do' Do' Sol Sol Sol Mi Mi Mi Do Do Do"),
      D: line('Sol:2 Fa Mi:2 Re Do:6'),
    } });
  SONG.row.phrases.AB = cat(SONG.row.phrases.A, SONG.row.phrases.B);

  // ======== DÜET VE KANON ŞARKILARI (Sür Sür Kayığı'ndan sonra) ========
  // Hepsi tek oktava (Do–Do') sığar, diyez/bemol yok. harm = şarkının 2. sesi (ödül çalımında da çalar).
  // When the Saints: çağrı-cevap (A'da altın top 4 vuruş geriden yankılar), diğer cümlelerde üstten üçlü armoni.
  add({ id: 'saints', title: 'When the Saints', tempo: 116, order: ['A', 'A', 'B', 'C', 'D'],
    phrases: {
      A: line('Do Mi Fa Sol:4'),
      B: line('Do Mi Fa Sol:2 Mi:2 Do:2 Mi:2 Re:4'),
      C: line('Mi Mi Re Do:2 Do Mi Sol:2 Sol Fa:4'),
      D: line('Mi Fa Sol:2 Mi:2 Do:2 Re:2 Do:4'),
    },
    harm: {
      A: { line: line('Do Mi Fa Sol:4'), delay: 4 },
      B: { line: line('Mi Sol La Si:2 Sol:2 Mi:2 Sol:2 Fa:4'), delay: 0 },
      C: { line: line('Sol Sol Fa Mi:2 Mi Sol Si:2 Si La:4'), delay: 0 },
      D: { line: line('Sol La Si:2 Sol:2 Mi:2 Fa:2 Mi:4'), delay: 0 },
    } });
  // Oh! Susanna (Stephen Foster, 1848): noktalı ritim sadeleştirildi; altın top üstten üçlü çalar.
  add({ id: 'sus', title: 'Oh! Susanna', tempo: 126, order: ['A', 'B', 'A', 'C', 'D', 'A', 'C'],
    phrases: {
      A: line('Do Re Mi Sol Sol La Sol Mi'),
      B: line('Do Re Mi Mi Re Do Re:2'),
      C: line('Do Re Mi Mi Re Re Do:2'),
      D: line('Fa Fa La La:2 La Sol Sol Mi Do Re:2'),
    },
    harm: {
      A: { line: line("Mi Fa Sol Si Si Do' Si Sol"), delay: 0 },
      B: { line: line('Mi Fa Sol Sol Fa Mi Fa:2'), delay: 0 },
      C: { line: line('Mi Fa Sol Sol Fa Fa Mi:2'), delay: 0 },
      D: { line: line("La La Do' Do':2 Do' Si Si Sol Mi Fa:2"), delay: 0 },
    } });
  // Three Blind Mice: bir "round"; kanon bölümlerinde altın top bir cümle geriden girer.
  add({ id: 'mice', title: 'Three Blind Mice', tempo: 112, order: ['A', 'A', 'B', 'B', 'C', 'C', 'A'],
    phrases: {
      A: line('Mi Re Do:2'),
      B: line('Sol Fa Fa Mi:2'),
      C: line("Sol Do' Do' Si La Si Do' Sol Sol"),
    } });
  SONG.mice.phrases.AB = cat(SONG.mice.phrases.A, SONG.mice.phrases.B);
  SONG.mice.phrases.BC = cat(SONG.mice.phrases.B, SONG.mice.phrases.C);
  SONG.mice.phrases.AAB = cat(SONG.mice.phrases.A, SONG.mice.phrases.A, SONG.mice.phrases.B);
  // Morning Mood (Grieg, Peer Gynt): pentatonik, hangi aralıkla kanon yapılsa uyumlu.
  add({ id: 'morning', title: 'Morning Mood', tempo: 96, order: ['A', 'A', 'B', 'C'],
    phrases: {
      A: line('Sol Mi Re Do Re Mi:2'),
      B: line('Sol Mi Sol La Mi La:2'),
      C: line('Sol Mi Re Do:4'),
    } });
  SONG.morning.phrases.AB = cat(SONG.morning.phrases.A, SONG.morning.phrases.B);
  SONG.morning.phrases.BC = cat(SONG.morning.phrases.B, SONG.morning.phrases.C);

  // ======== DİYEZ VE BEMOL ========
  // Für Elise (Beethoven): la minör, diyezler (Re#', Sol#), on altılıklar (çeyrek vuruş → k = 4).
  // Nota sonrasındaki esler bir önceki notanın süresine katıldı (La:0.75 = sekizlik + on altılık es).
  add({ id: 'elise', title: 'Für Elise', tempo: 66, chords: ['Am', 'E', 'Dm'], order: ['A', 'B', 'C', 'A', 'B', 'D'],
    phrases: {
      A: line("Mi':0.25 Re#':0.25 Mi':0.25 Re#':0.25 Mi':0.25 Si:0.25 Re':0.25 Do':0.25 La:0.75"),
      B: line('Do:0.25 Mi:0.25 La:0.25 Si:0.75'),
      C: line("Mi:0.25 Sol#:0.25 Si:0.25 Do':0.75 Mi:0.25"),
      D: line("Mi:0.25 Do':0.25 Si:0.25 La:1.5"),
    } });
  SONG.elise.phrases.AB = cat(SONG.elise.phrases.A, SONG.elise.phrases.B);
  SONG.elise.phrases.CA = cat(SONG.elise.phrases.C, SONG.elise.phrases.A);
  // Dağ Kralının Sarayında (Grieg): la minör, Re# ve Sib, (bemol), sekizlikler.
  add({ id: 'mk', title: 'Mountain King', tempo: 120, chords: ['Am', 'E', 'Dm'], order: ['A', 'B', 'C', 'D'],
    phrases: {
      A: line('La,:0.5 Si,:0.5 Do:0.5 Re:0.5 Mi:0.5 Do:0.5 Mi'),
      B: line('Re#:0.5 Si,:0.5 Re# Re:0.5 Sib,:0.5 Re'),
      C: line('La,:0.5 Si,:0.5 Do:0.5 Re:0.5 Mi:0.5 Do:0.5 Mi:0.5 La:0.5'),
      D: line('Sol:0.5 Mi:0.5 Do:0.5 Mi:0.5 Sol:2'),
    } });
  SONG.mk.phrases.AB = cat(SONG.mk.phrases.A, SONG.mk.phrases.B);
  SONG.mk.phrases.CD = cat(SONG.mk.phrases.C, SONG.mk.phrases.D);

  // Bölüm kurucu: notalar/vuruşlar şarkı cümlesinden.
  // k = bir vuruş kaç kare: cümlede yarım vuruş varsa en az 2. İleri bölümlerde k = 2 ile notalar
  // arasında boş kareler açılır, yol ızgaraya yayılır (top da o oranda hızlı gider: tempo × k).
  // Aynalar 4 yönlü: / — \ | (dokundukça bu sırayla döner, sonra kalkar).
  const MIRROR_SET = ['/', '-', '\\', '|'];
  function L(o) {
    const s = SONG[o.song], ph = s.phrases[o.phrase];
    // k = bir vuruş kaç kare: yarım vuruş varsa en az 2, çeyrek vuruş (on altılık) varsa en az 4
    const need = ph.every(x => Number.isInteger(x[1])) ? 1 : ph.every(x => Number.isInteger(x[1] * 2)) ? 2 : 4;
    const k = Math.max(o.k || 1, need);
    const lv = { rhythm: true, bpm: false, mirrorSet: MIRROR_SET, ...o, k, fast: k > 1 };
    lv.tempo = s.tempo * k;
    lv.notes = ph.map(x => x[0]);
    lv.durs = ph.map(x => x[1] * (s.unit || 1));         // nota değerleri (1 = dörtlük), süre simgeleri için
    lv.beats = ph.slice(0, -1).map(x => x[1] * k);
    const h = o.solo ? null : o.harm || (s.harm && s.harm[o.phrase]);   // o.harm: yalnızca bu bölüme ait 2. ses; solo: tek top
    if (h) {                                              // iki top: parts[0] melodi, parts[1] 2. ses
      lv.parts = [
        { notes: lv.notes, beats: lv.beats, delay: 0 },
        { notes: h.line.map(x => x[0]), beats: h.line.slice(0, -1).map(x => x[1] * k), delay: h.delay * k },
      ];
    }
    if (lv.gen) lv.gen = { m4: true, quick: true, ...lv.gen };
    if (!lv.map) {
      const m = MAPS[lv.id];
      if (m) { lv.map = m.map; lv.mirrors = m.mirrors; lv.par = m.par; }
    }
    return lv;
  }

  // Zorluk eğrisi: ızgara 6×6 → 9×9, spread = yolun kapladığı alan oranı (her eksende),
  // lead = topun ilk notaya uzaklığı, k = 2 ile notalar seyrekleşir.
  const LEVELS = [
    // ---- 1. Parlak Yıldız: ayna, notaya ayna, 4 yönlü ayna ----
    L({ id: 'v1', song: 'star', phrase: 'A', title: 'First Light', mirrors: 1, par: 1,
        intro: ['The ball follows the arrow and', 'plays every note it rolls over.', 'Tap an empty square: mirror.', 'Tap again: it turns.'],
        map: ['..m..', '>..l.', '..d..', '..d..', '..s..', '..s..'] }),
    L({ id: 'v2', song: 'star', phrase: 'A', title: 'Bright Star', mirrors: 4, par: 3, isNew: true,
        intro: ['New: mirrors can go on note squares.', 'The ball plays the note, then turns.', 'No gaps between the notes!'],
        map: ['v.....', 'd..s..', 'dss.l.', 'm.l...', '..lsm.', '..r...'] }),
    L({ id: 'star-B', song: 'star', phrase: 'B', title: 'Falling Star', isNew: true,
        intro: ['Mirrors turn four ways: / — \\ |', 'A ball hitting a flat mirror face-on', 'bounces back; hit an edge and it breaks!'],
        gen: { rows: 6, cols: 6, turns: [2, 3], par: 2, decoys: 3, walls: 0, spread: 0.65, lead: [1, 4], seed: 101 } }),
    L({ id: 'star-C', song: 'star', phrase: 'C', title: 'Night Sky', intro: ['The last line of the song.', 'Watch out for decoy notes!'],
        gen: { rows: 6, cols: 6, turns: [3, 3], par: 3, decoys: 4, walls: 0, spread: 0.7, lead: [1, 4], seed: 102 } }),

    // ---- 2. Ay Işığında: duvarlar, uzun notalar ----
    L({ id: 'moon-A', song: 'moon', phrase: 'A', title: 'Moonrise', isNew: true,
        intro: ['New: stone blocks are walls,', 'the ball cannot pass through.', 'E is long: one empty square after it.'],
        gen: { rows: 6, cols: 7, turns: [2, 3], par: 2, decoys: 4, walls: 2, spread: 0.7, lead: [2, 5], seed: 201 } }),
    L({ id: 'moon-B', song: 'moon', phrase: 'B', title: 'Midnight', intro: ['C E D D C', 'Short but sneaky.'],
        gen: { rows: 7, cols: 7, turns: [3, 3], par: 3, decoys: 5, walls: 2, spread: 0.7, lead: [2, 5], seed: 202 } }),

    // ---- 3. Mary'nin Kuzusu: sekme, sabit ayna ----
    L({ id: 'lamb-A', song: 'lamb', phrase: 'A', title: 'Little Lamb', isNew: true,
        intro: ['New: balls bounce off walls and edges.', 'On a bounce, the note under it', 'plays again and the ball heads back.'],
        gen: { rows: 7, cols: 7, turns: [2, 3], par: 2, bounce: true, decoys: 5, walls: 1, spread: 0.7, lead: [2, 5], seed: 301 } }),
    L({ id: 'lamb-B', song: 'lamb', phrase: 'B', title: 'Meadow', intro: ['D D D-, E G G-', 'Leave a gap after long notes.'],
        gen: { rows: 7, cols: 7, turns: [3, 4], par: 3, bounce: true, decoys: 5, walls: 2, spread: 0.7, lead: [2, 5], seed: 302 } }),
    L({ id: 'lamb-C', song: 'lamb', phrase: 'C', title: 'Way to School', intro: ['Four E\'s in a row.', 'A straight line, or a bounce?'],
        gen: { rows: 7, cols: 7, turns: [3, 4], par: 3, decoys: 6, walls: 2, spread: 0.75, lead: [2, 6], seed: 303 } }),
    L({ id: 'lamb-D', song: 'lamb', phrase: 'D', title: 'Homeward', isNew: true,
        intro: ['New: grey mirrors are fixed,', 'they can\'t be moved or turned.', 'Make them part of your path.'],
        gen: { rows: 7, cols: 8, turns: [3, 4], par: 3, decoys: 6, walls: 2, fixed: 1, fixedDecoys: 1, spread: 0.75, lead: [2, 6], seed: 304 } }),

    // ---- 4. Tembel Çocuk: geniş ızgara, her vuruş 2 kare ----
    L({ id: 'fj-A', song: 'fj', phrase: 'A', k: 2, title: 'Wake Up!', isNew: true,
        intro: ['New: fast ball! Each beat is 2 squares,', 'so there are gaps between notes.', 'Make your turns in those gaps.'],
        gen: { rows: 8, cols: 8, turns: [3, 5], par: 4, decoys: 6, walls: 2, fixed: 1, spread: 0.75, lead: [2, 6], seed: 401 } }),
    L({ id: 'fj-B', song: 'fj', phrase: 'B', k: 2, title: 'Brother John', intro: ['E F G-, E F G-', 'Three empty squares after the long G.'],
        gen: { rows: 8, cols: 8, turns: [4, 5], par: 4, decoys: 7, walls: 3, fixed: 1, fixedDecoys: 1, spread: 0.75, lead: [2, 6], seed: 402 } }),
    L({ id: 'fj-C', song: 'fj', phrase: 'C', k: 2, title: 'Morning Bells', intro: ['G A G F are quick: side by side.', 'One empty square between E and C.'],
        gen: { rows: 8, cols: 8, turns: [3, 4], par: 3, decoys: 6, walls: 2, fixed: 1, spread: 0.7, lead: [2, 6], seed: 403 } }),
    L({ id: 'fj-D', song: 'fj', phrase: 'DD', k: 2, title: 'Ding Dang Dong', isNew: true,
        intro: ['New: low notes! A comma means', 'one octave lower: G, is below C.', 'C G, C-  C G, C-'],
        gen: { rows: 8, cols: 8, turns: [3, 4], par: 3, decoys: 6, walls: 2, fixed: 1, spread: 0.7, lead: [2, 6], seed: 404 } }),

    // ---- 5. Neşeye Övgü: uzun cümleler ----
    L({ id: 'ode-A', song: 'ode', phrase: 'A', k: 2, title: 'Joy', intro: ['Eight notes, one breath.'],
        gen: { rows: 8, cols: 8, turns: [4, 6], par: 4, decoys: 7, walls: 3, fixed: 1, spread: 0.8, lead: [2, 6], seed: 501 } }),
    L({ id: 'ode-B', song: 'ode', phrase: 'B', k: 2, title: 'Brotherhood', intro: ['E is long (3 squares),', 'then D comes right away (1 square).'],
        gen: { rows: 8, cols: 8, turns: [4, 5], par: 4, decoys: 7, walls: 3, fixed: 1, fixedDecoys: 1, spread: 0.8, lead: [2, 6], seed: 502 } }),
    L({ id: 'ode-C', song: 'ode', phrase: 'C', k: 2, title: 'March', intro: ['The last line.', 'Fixed mirrors both help and trick.'],
        gen: { rows: 8, cols: 8, turns: [4, 6], par: 4, decoys: 8, walls: 3, fixed: 1, fixedDecoys: 2, spread: 0.8, lead: [2, 6], seed: 503 } }),

    // ---- 6. Çan Sesleri: final, 9×9 ----
    L({ id: 'jb-A', song: 'jb', phrase: 'A', k: 2, title: 'Sleigh Ride', intro: ['Eleven notes!', 'E E E-  E E E-  E G C D E'],
        gen: { rows: 9, cols: 9, turns: [4, 6], par: 5, decoys: 8, walls: 3, spread: 0.8, lead: [2, 7], seed: 601 } }),
    L({ id: 'jb-B', song: 'jb', phrase: 'B', k: 2, title: 'Snowfall', intro: ["Five F's, four E's.", 'Short notes sit side by side.'],
        gen: { rows: 9, cols: 9, turns: [4, 6], par: 5, decoys: 9, walls: 3, fixed: 1, spread: 0.8, lead: [2, 7], seed: 602 } }),
    L({ id: 'jb-C', song: 'jb', phrase: 'C', k: 2, title: 'Wind', intro: ['E D D E D- G', 'Narrow passages, many decoys.'],
        gen: { rows: 9, cols: 9, turns: [5, 6], par: 5, decoys: 9, walls: 4, fixed: 1, fixedDecoys: 2, spread: 0.8, lead: [2, 7], seed: 603 } }),
    L({ id: 'jb-D', song: 'jb', phrase: 'D', k: 2, title: 'Finale', intro: ['The finale!', 'E E G G F D C'],
        gen: { rows: 9, cols: 9, turns: [5, 7], par: 5, decoys: 10, walls: 4, fixed: 2, fixedDecoys: 2, spread: 0.85, lead: [2, 7], seed: 604 } }),

    // ---- 7. Usta Turu: sis (kısıtlı önizleme) + kesişen yollar + düz aynayla geri dönüşler ----
    L({ id: 'u1', song: 'usta', fog: true, phrase: 'A', k: 2, title: 'Crossroads', isNew: true,
        intro: ['New: fog! The path shows only up to', 'the first mirror. Picture the rest.', 'Paths cross; mirrors act on every pass.', 'Each ▶ is a try · first try for ★★★'],
        gen: { hard: true, cross: 0.5, rev: 0.08, minCross: 1, rows: 8, cols: 8, turns: [3, 5], par: 4, spare: 1, decoys: 4, walls: 1, spread: 0.75, lead: [2, 6], seed: 701, pool: 30 } }),
    L({ id: 'u2', song: 'usta', fog: true, phrase: 'B', k: 2, title: 'Knot', intro: ['Both Lamb lines in one breath.', 'You may need to visit the same', 'note square twice.'],
        gen: { hard: true, cross: 0.6, rev: 0.08, minCross: 2, rows: 9, cols: 9, turns: [4, 6], par: 5, spare: 1, decoys: 4, walls: 1, spread: 0.8, lead: [2, 6], seed: 702, tries: 120000, pool: 20 } }),
    L({ id: 'u3', song: 'usta', fog: true, phrase: 'C', k: 2, title: 'Spiral', intro: ['No spare mirrors.', 'Before placing each mirror,', 'trace the whole path in your head.'],
        gen: { hard: true, cross: 0.6, rev: 0.08, minCross: 2, rows: 9, cols: 9, turns: [4, 6], par: 5, spare: 0, decoys: 5, walls: 2, spread: 0.8, lead: [2, 6], seed: 703, tries: 120000, pool: 20 } }),
    L({ id: 'u4', song: 'usta', fog: true, phrase: 'D', k: 2, title: 'Night Road', intro: ['Two lines in one breath:', 'F F E E D D C · G G F F E E D'],
        gen: { hard: true, cross: 0.6, rev: 0.08, minCross: 2, rows: 9, cols: 9, turns: [4, 7], par: 5, spare: 0, decoys: 5, walls: 2, spread: 0.8, lead: [2, 6], seed: 704, tries: 150000, pool: 20 } }),
    L({ id: 'u5', song: 'usta', fog: true, phrase: 'E', title: 'Labyrinth', intro: ['The end of the Master Tour.', 'Nineteen notes, no spare mirrors.'],
        gen: { hard: true, cross: 0.6, rev: 0.08, minCross: 3, rows: 9, cols: 9, turns: [5, 8], par: 6, spare: 0, decoys: 6, walls: 2, spread: 0.8, lead: [2, 6], seed: 705, tries: 200000, pool: 15 } }),

    // ---- 8. İki Ses: iki top, ortak aynalar (minShare: 2. top 1.'nin karelerinden en az kaç kez geçer) ----
    L({ id: 'i1', song: 'iki', phrase: 'A', title: 'Duet', isNew: true,
        intro: ['New: two balls! The white ball plays', 'the tune, the gold ball the harmony.', 'Mirrors are shared: one placed for', 'one ball turns the other too.'],
        gen: { cross: 0.5, minShare: 1, turnsEach: [1, 2], rows: 7, cols: 7, turns: [3, 4], par: 3, decoys: 3, walls: 1, spread: 0.7, lead: [1, 3], seed: 801 } }),
    L({ id: 'i2', song: 'iki', phrase: 'B', title: 'Star Duet', intro: ['F F E E D D C', 'with A A G G F F E above.'],
        gen: { cross: 0.5, minShare: 1, turnsEach: [1, 3], rows: 7, cols: 7, turns: [3, 5], par: 4, decoys: 4, walls: 1, spread: 0.75, lead: [1, 4], seed: 802 } }),
    L({ id: 'i3', song: 'iki', phrase: 'C', title: 'Lamb and Shadow', intro: ['Both balls can cross the same square;', 'a mirror there turns them both.'],
        gen: { cross: 0.9, minShare: 2, turnsEach: [1, 3], rows: 8, cols: 8, turns: [3, 6], par: 4, tries: 150000, decoys: 4, walls: 2, spread: 0.75, lead: [1, 4], seed: 803 } }),
    L({ id: 'i4', song: 'iki', phrase: 'D', title: 'Joy Choir', isNew: true, intro: ['New note: B.', 'E E F G G F E D', 'with G G A B B A G G above.'],
        gen: { cross: 0.9, minShare: 2, turnsEach: [1, 4], rows: 8, cols: 8, turns: [4, 7], par: 5, tries: 150000, decoys: 5, walls: 2, fixed: 1, spread: 0.8, lead: [1, 4], seed: 804 } }),
    L({ id: 'i5', song: 'iki', phrase: 'E', title: 'Canon', isNew: true,
        intro: ['New: canon! The gold ball enters', 'the same tune 8 beats later.', 'While white plays E F G,', 'gold plays C D E C.'],
        gen: { cross: 0.5, minShare: 2, turnsEach: [2, 4], rows: 9, cols: 9, turns: [4, 7], par: 5, decoys: 5, walls: 2, fixed: 1, spread: 0.8, lead: [1, 4], seed: 805, tries: 80000 } }),
    L({ id: 'i6', song: 'iki', phrase: 'F', title: 'Bell Choir', intro: ['Finale: two eleven-note voices.', 'E E E- with G G G- above.'],
        gen: { cross: 0.9, minShare: 1, turnsEach: [2, 4], rows: 9, cols: 9, turns: [4, 8], par: 6, decoys: 6, walls: 2, fixed: 1, fixedDecoys: 1, spread: 0.75, lead: [1, 4], seed: 806, tries: 150000 } }),

    // ======== ZOR ŞARKILAR: buradan sonrası İki Ses'ten de zor ========
    // ---- 9. Daha Dün Annemizin: kalabalık ızgara (çok tuzak, çok sabit ayna), 10×10 ----
    L({ id: 'dd-1', song: 'dd', phrase: 'AB', k: 2, title: 'Crowded', isNew: true,
        intro: ['The hard songs begin!', 'Bigger grid, more decoys.', 'G E E-  F D D-  C D E F G G G-'],
        gen: { rows: 9, cols: 9, turns: [5, 7], par: 5, decoys: 11, walls: 4, fixed: 2, fixedDecoys: 2, spread: 0.85, lead: [2, 7], seed: 901, tries: 80000 } }),
    L({ id: 'dd-2', song: 'dd', phrase: 'D', k: 2, title: 'Five Ds', intro: ['D D D D D E F-', 'Five D\'s: which D square?'],
        gen: { rows: 10, cols: 10, turns: [4, 6], par: 5, bounce: true, decoys: 11, walls: 5, fixed: 2, fixedDecoys: 2, spread: 0.8, lead: [2, 7], seed: 902, tries: 80000 } }),
    L({ id: 'dd-3', song: 'dd', phrase: 'E', k: 2, title: 'Five Es', intro: ['E E E E E F G-', 'Fixed mirrors may lead to the wrong E.'],
        gen: { rows: 10, cols: 10, turns: [5, 7], par: 5, decoys: 12, walls: 5, fixed: 2, fixedDecoys: 3, spread: 0.85, lead: [2, 7], seed: 903, tries: 80000 } }),
    L({ id: 'dd-4', song: 'dd', phrase: 'AC', k: 2, title: 'The Way Home', intro: ['G E E-  F D D-  C E G G C--', 'Eleven notes, twelve decoys.'],
        gen: { rows: 10, cols: 10, turns: [5, 8], par: 6, decoys: 12, walls: 5, fixed: 2, fixedDecoys: 3, spread: 0.85, lead: [2, 7], seed: 904, tries: 100000 } }),

    // ---- 10. Londra Köprüsü: kesişen yollar (sissiz), noktalı ritim ----
    L({ id: 'lb-A', song: 'lb', phrase: 'A', k: 2, title: 'Bridge', isNew: true,
        intro: ['The path crosses itself again,', 'but no fog this time: all is visible.', 'G is long, A very short: side by side.'],
        gen: { hard: true, cross: 0.6, rev: 0.08, minCross: 2, rows: 9, cols: 9, turns: [4, 6], par: 5, spare: 1, decoys: 7, walls: 2, fixed: 1, spread: 0.8, lead: [2, 6], seed: 1011, tries: 250000, pool: 20 } }),
    L({ id: 'lb-B', song: 'lb', phrase: 'B', k: 2, title: 'Falling Down', intro: ['D E F-  E F G-', 'No spare mirrors.'],
        gen: { hard: true, cross: 0.6, rev: 0.1, minCross: 2, rows: 10, cols: 10, turns: [4, 6], par: 5, spare: 0, decoys: 8, walls: 3, fixed: 1, spread: 0.8, lead: [2, 6], seed: 1002, tries: 150000, pool: 20 } }),
    L({ id: 'lb-C', song: 'lb', phrase: 'AC', k: 2, title: 'My Fair Lady', intro: ['Two lines in one breath;', 'the path crosses itself 3+ times.'],
        gen: { hard: true, cross: 0.6, rev: 0.08, minCross: 3, rows: 10, cols: 10, turns: [5, 8], par: 6, spare: 0, decoys: 8, walls: 3, fixed: 1, spread: 0.85, lead: [2, 6], seed: 1003, tries: 200000, pool: 15 } }),

    // ---- 11. Ali Baba'nın Çiftliği: tekrar eden notalar, sekme, sis ----
    L({ id: 'ab-A', song: 'ab', phrase: 'A', k: 2, title: 'The Farm', intro: ['C C C G, A, A, G,-', 'Low notes: the tune goes down!'],
        gen: { rows: 10, cols: 10, turns: [4, 6], par: 5, decoys: 12, walls: 5, fixed: 2, fixedDecoys: 3, spread: 0.85, lead: [2, 7], seed: 1101, tries: 80000 } }),
    L({ id: 'ab-C', song: 'ab', phrase: 'C', title: 'Moo Moo', intro: ['G, G, C C C-, twice.', 'The path crosses itself.'],
        gen: { hard: true, cross: 0.6, rev: 0.1, minCross: 2, rows: 10, cols: 10, turns: [4, 7], par: 5, spare: 0, decoys: 8, walls: 3, fixed: 1, spread: 0.8, lead: [2, 6], seed: 1102, tries: 150000, pool: 20 } }),
    L({ id: 'ab-D', song: 'ab', phrase: 'D', title: 'Cs Everywhere', intro: ['Twelve C\'s!', 'Think about bouncing and revisiting', 'the same C square.'],
        gen: { hard: true, cross: 0.7, rev: 0.1, minCross: 2, bounce: true, rows: 10, cols: 10, turns: [4, 7], par: 5, spare: 0, decoys: 7, walls: 3, fixed: 1, spread: 0.75, lead: [2, 6], seed: 1103, tries: 150000, pool: 20 } }),
    L({ id: 'ab-E', song: 'ab', fog: true, phrase: 'AB', k: 2, title: 'Foggy Farm', intro: ['The fog is back.', 'C C C G, A, A, G,-  E E D D C-'],
        gen: { hard: true, cross: 0.6, rev: 0.08, minCross: 2, rows: 10, cols: 10, turns: [5, 7], par: 5, spare: 0, decoys: 7, walls: 3, fixed: 1, spread: 0.8, lead: [2, 6], seed: 1104, tries: 200000, pool: 15 } }),

    // ---- 12. Sür Sür Kayığı: ince Do, uzun 6/8 notalar, sis, final kanon ----
    L({ id: 'row-A', song: 'row', phrase: 'A', title: 'Boat', intro: ['6/8: long notes, wide gaps.', 'C--- C--- C-- D E'],
        gen: { rows: 10, cols: 10, turns: [4, 6], par: 4, decoys: 11, walls: 5, fixed: 2, fixedDecoys: 3, spread: 0.85, lead: [2, 7], seed: 1201, tries: 80000 } }),
    L({ id: 'row-B', song: 'row', phrase: 'B', k: 2, title: 'Stream', intro: ['E-- D E-- F G------', 'The path goes on after the long G.'],
        gen: { rows: 10, cols: 10, turns: [4, 7], par: 5, decoys: 12, walls: 5, fixed: 2, fixedDecoys: 3, spread: 0.85, lead: [2, 7], seed: 1202, tries: 80000 } }),
    L({ id: 'row-C', song: 'row', phrase: 'C', title: 'High C', isNew: true,
        intro: ['New note: high C (C\').', 'One octave above C, light pink.', 'C\' C\' C\'  G G G  E E E  C C C'],
        gen: { hard: true, cross: 0.6, rev: 0.1, minCross: 2, rows: 10, cols: 10, turns: [4, 7], par: 5, spare: 0, decoys: 8, walls: 3, fixed: 1, spread: 0.8, lead: [2, 6], seed: 1203, tries: 150000, pool: 20 } }),
    L({ id: 'row-D', song: 'row', fog: true, phrase: 'D', k: 2, title: 'Dream', intro: ['Life is but a dream.', 'G-- F E-- D C-----', 'Foggy, no spares.'],
        gen: { hard: true, cross: 0.6, rev: 0.08, minCross: 2, rows: 10, cols: 10, turns: [4, 7], par: 5, spare: 0, decoys: 8, walls: 3, fixed: 1, spread: 0.8, lead: [2, 6], seed: 1204, tries: 200000, pool: 15 } }),
    L({ id: 'row-K', song: 'row', phrase: 'AB', title: 'Grand Canon', isNew: true,
        harm: { line: cat(SONG.row.phrases.A, SONG.row.phrases.B), delay: 12 },
        intro: ['Finale: Row Your Boat as a canon!', 'The gold ball enters the same song', 'two bars later.', 'Shared mirrors, crowded grid.'],
        gen: { cross: 0.9, minShare: 2, turnsEach: [2, 4], rows: 10, cols: 10, turns: [5, 8], par: 6, decoys: 8, walls: 3, fixed: 1, fixedDecoys: 1, spread: 0.8, lead: [1, 4], seed: 1205, tries: 200000 } }),

    // ======== DÜET VE KANON ŞARKILARI ========
    // ---- 13. When the Saints: çağrı-cevap, armoni ----
    L({ id: 'saints-A', song: 'saints', phrase: 'A', title: 'Call and Answer', isNew: true,
        intro: ['Two balls are back!', 'The gold ball answers the white one:', 'the same tune, 4 beats later.'],
        gen: { cross: 0.5, minShare: 1, turnsEach: [1, 3], rows: 8, cols: 8, turns: [3, 5], par: 4, decoys: 5, walls: 2, spread: 0.75, lead: [1, 4], seed: 1301, tries: 80000 } }),
    L({ id: 'saints-B', song: 'saints', phrase: 'B', title: 'Marching In', intro: ['Harmony: gold plays a third above.', 'C E F G- E- C- E- D---'],
        gen: { cross: 0.9, minShare: 2, turnsEach: [1, 4], rows: 9, cols: 9, turns: [4, 7], par: 5, decoys: 6, walls: 2, fixed: 1, spread: 0.8, lead: [1, 4], seed: 1302, tries: 150000 } }),
    L({ id: 'saints-C', song: 'saints', solo: true, k: 2, phrase: 'C', title: 'In That Number', intro: ['A solo, for a breather.', 'E E D C- C E G- G F---'],
        gen: { hard: true, cross: 0.6, rev: 0.1, minCross: 2, rows: 10, cols: 10, turns: [4, 7], par: 5, spare: 0, decoys: 8, walls: 3, fixed: 1, spread: 0.8, lead: [2, 6], seed: 1303, tries: 150000, pool: 20 } }),
    L({ id: 'saints-D', song: 'saints', phrase: 'D', title: 'Saints Go Marching', intro: ['Last line, in two voices.', 'Long notes: lots of empty squares.'],
        gen: { cross: 0.9, minShare: 2, turnsEach: [1, 4], rows: 9, cols: 9, turns: [4, 7], par: 5, decoys: 6, walls: 2, fixed: 1, spread: 0.8, lead: [1, 4], seed: 1304, tries: 150000 } }),

    // ---- 14. Oh! Susanna: üstten üçlü armoni, kalabalık ızgara ----
    L({ id: 'sus-A', song: 'sus', solo: true, phrase: 'A', k: 2, title: 'Alabama', intro: ['C D E G G A G E', 'Learn the tune alone first.'],
        gen: { rows: 10, cols: 10, turns: [4, 7], par: 5, decoys: 12, walls: 5, fixed: 2, fixedDecoys: 3, spread: 0.85, lead: [2, 7], seed: 1401, tries: 80000 } }),
    L({ id: 'sus-B', song: 'sus', phrase: 'B', title: 'Banjo', intro: ['Gold sings a third above.', 'C D E E D C D-', 'with E F G G F E F- above.'],
        gen: { cross: 0.7, minShare: 1, turnsEach: [1, 3], rows: 9, cols: 9, turns: [3, 6], par: 5, decoys: 6, walls: 2, fixed: 1, spread: 0.75, lead: [1, 4], seed: 1412, tries: 200000 } }),
    L({ id: 'sus-C', song: 'sus', phrase: 'A', title: 'Two Banjos', intro: ["G A G over B C' B:", 'gold reaches high C.'],
        gen: { cross: 0.9, minShare: 2, turnsEach: [1, 4], rows: 9, cols: 9, turns: [4, 7], par: 5, decoys: 6, walls: 2, fixed: 1, spread: 0.8, lead: [1, 4], seed: 1403, tries: 150000 } }),
    L({ id: 'sus-D', song: 'sus', phrase: 'D', title: "Don't You Cry", intro: ['The chorus, in two voices.', 'Ten notes each, shared mirrors.'],
        gen: { cross: 0.9, minShare: 2, turnsEach: [2, 4], rows: 10, cols: 10, turns: [5, 8], par: 6, decoys: 8, walls: 3, fixed: 1, fixedDecoys: 1, spread: 0.8, lead: [1, 4], seed: 1404, tries: 200000 } }),

    // ---- 15. Three Blind Mice: kanon (round) ----
    L({ id: 'mice-A', song: 'mice', k: 2, phrase: 'C', title: 'See How They Run', intro: ["G C' C' B A B C' G G", 'Solo, high and fast.'],
        gen: { rows: 10, cols: 10, turns: [4, 7], par: 5, decoys: 12, walls: 5, fixed: 2, fixedDecoys: 3, spread: 0.85, lead: [2, 7], seed: 1501, tries: 80000 } }),
    L({ id: 'mice-B', song: 'mice', phrase: 'AB', title: 'The Round', isNew: true,
        harm: { line: SONG.mice.phrases.AB, delay: 4 },
        intro: ['A round: the gold ball sings', 'the same song one line behind.', 'White: E D C- G F F E-', 'Gold enters with E D C-'],
        gen: { cross: 0.5, minShare: 1, turnsEach: [1, 3], rows: 8, cols: 8, turns: [3, 5], par: 4, decoys: 5, walls: 2, spread: 0.75, lead: [1, 4], seed: 1502, tries: 120000 } }),
    L({ id: 'mice-C', song: 'mice', phrase: 'BC', title: 'They All Ran', harm: { line: SONG.mice.phrases.BC, delay: 5 },
        intro: ['Gold starts G F F E', 'while white climbs to high C.'],
        gen: { cross: 0.9, minShare: 2, turnsEach: [2, 4], rows: 10, cols: 10, turns: [5, 8], par: 6, decoys: 8, walls: 3, fixed: 1, fixedDecoys: 1, spread: 0.8, lead: [1, 4], seed: 1503, tries: 200000 } }),
    L({ id: 'mice-D', song: 'mice', phrase: 'AAB', title: 'Farmer\'s Wife', harm: { line: SONG.mice.phrases.AAB, delay: 4 },
        intro: ['A longer round.', 'Ten notes each, one line apart.'],
        gen: { cross: 0.9, minShare: 2, turnsEach: [2, 4], rows: 10, cols: 10, turns: [5, 8], par: 6, decoys: 8, walls: 3, fixed: 1, fixedDecoys: 1, spread: 0.8, lead: [1, 4], seed: 1504, tries: 200000 } }),

    // ---- 16. Morning Mood: pentatonik kanon, final ----
    L({ id: 'morn-A', song: 'morning', phrase: 'A', title: 'Sunrise', harm: { line: SONG.morning.phrases.A, delay: 2 },
        intro: ['New song: Morning Mood.', 'A close canon: gold follows', 'only 2 beats behind.'],
        gen: { cross: 0.5, minShare: 1, turnsEach: [1, 3], rows: 8, cols: 8, turns: [3, 5], par: 4, decoys: 5, walls: 2, spread: 0.75, lead: [1, 4], seed: 1601, tries: 120000 } }),
    L({ id: 'morn-B', song: 'morning', phrase: 'B', title: 'Dew', harm: { line: SONG.morning.phrases.B, delay: 3 },
        intro: ['G E G A E A-', 'Gold follows 3 beats behind.'],
        gen: { cross: 0.7, minShare: 1, turnsEach: [1, 3], rows: 9, cols: 9, turns: [3, 6], par: 5, decoys: 6, walls: 2, fixed: 1, spread: 0.75, lead: [1, 4], seed: 1612, tries: 200000 } }),
    L({ id: 'morn-C', song: 'morning', phrase: 'AB', title: 'Birdsong', harm: { line: SONG.morning.phrases.AB, delay: 7 },
        intro: ['Gold starts the tune', 'just as white moves to the next line.'],
        gen: { cross: 0.9, minShare: 2, turnsEach: [2, 4], rows: 10, cols: 10, turns: [5, 8], par: 6, decoys: 8, walls: 3, fixed: 1, fixedDecoys: 1, spread: 0.8, lead: [1, 4], seed: 1603, tries: 200000 } }),
    L({ id: 'morn-K', song: 'morning', phrase: 'BC', title: 'Full Morning', isNew: true, harm: { line: SONG.morning.phrases.BC, delay: 4 },
        intro: ['The final canon!', 'Twelve notes each, crowded grid,', 'every mirror shared.'],
        gen: { cross: 0.9, minShare: 2, turnsEach: [2, 4], rows: 10, cols: 10, turns: [5, 8], par: 6, decoys: 8, walls: 3, fixed: 1, fixedDecoys: 1, spread: 0.8, lead: [1, 4], decoys: 9, seed: 1604, tries: 250000 } }),

    // ======== DİYEZ VE BEMOL ========
    // ---- 17. Für Elise: diyez, on altılık (çeyrek vuruş, k = 4) ----
    L({ id: 'fe-1', song: 'elise', phrase: 'C', title: 'Sharp', isNew: true,
        intro: ['New: sharps! G♯ is a half step above G.', 'New: ¼ beats! One square is now', 'a sixteenth note: the ball flies.'],
        gen: { rows: 8, cols: 8, turns: [3, 4], par: 3, decoys: 6, walls: 2, fixed: 1, spread: 0.7, lead: [2, 6], seed: 1701, tries: 80000 } }),
    L({ id: 'fe-2', song: 'elise', phrase: 'A', title: 'For Elise', intro: ["E' D♯' E' D♯' E' B D' C' A", 'The famous trill, high and fast.'],
        gen: { rows: 9, cols: 9, turns: [4, 6], par: 4, decoys: 10, walls: 4, fixed: 1, fixedDecoys: 2, spread: 0.6, lead: [3, 8], seed: 1712, tries: 150000 } }),
    L({ id: 'fe-3', song: 'elise', phrase: 'AB', title: 'Trill and Climb', intro: ['Thirteen notes in one breath.', 'The path crosses itself, no spares.'],
        gen: { hard: true, cross: 0.6, rev: 0.1, minCross: 2, rows: 10, cols: 10, turns: [4, 7], par: 5, spare: 0, decoys: 8, walls: 3, fixed: 1, spread: 0.8, lead: [2, 6], seed: 1703, tries: 150000, pool: 20 } }),
    L({ id: 'fe-4', song: 'elise', fog: true, phrase: 'CA', title: 'Moonlit Keys', intro: ['Fog again.', "E G♯ B C'-  E  E' D♯' E' D♯' …"],
        gen: { hard: true, cross: 0.6, rev: 0.1, minCross: 2, rows: 10, cols: 10, turns: [4, 7], par: 5, spare: 0, decoys: 8, walls: 3, fixed: 1, spread: 0.8, lead: [2, 6], rev: 0.08, seed: 1704, tries: 200000, pool: 15 } }),

    // ---- 18. Mountain King: bemol, final ----
    L({ id: 'mk-1', song: 'mk', phrase: 'B', title: 'Flat', isNew: true,
        intro: ['New: flats! ♭ is a half step lower.', 'B♭, sits between A, and B,.', 'D♯ B, D♯-  D B♭, D-'],
        gen: { rows: 8, cols: 8, turns: [3, 5], par: 4, decoys: 8, walls: 3, fixed: 1, spread: 0.55, lead: [3, 7], seed: 1811, tries: 150000 } }),
    L({ id: 'mk-2', song: 'mk', phrase: 'A', title: 'The Hall', intro: ['A, B, C D E C E-', 'Creeping up, step by step.'],
        gen: { rows: 9, cols: 9, turns: [4, 6], par: 4, decoys: 10, walls: 4, fixed: 1, fixedDecoys: 2, spread: 0.6, lead: [3, 8], seed: 1812, tries: 150000 } }),
    L({ id: 'mk-3', song: 'mk', phrase: 'CD', title: 'Trolls Awake', intro: ['A, B, C D E C E A  G E C E G--', 'The path crosses itself.'],
        gen: { hard: true, cross: 0.6, rev: 0.1, minCross: 2, rows: 10, cols: 10, turns: [4, 7], par: 5, spare: 0, decoys: 8, walls: 3, fixed: 1, spread: 0.8, lead: [2, 6], seed: 1803, tries: 150000, pool: 20 } }),
    L({ id: 'mk-4', song: 'mk', phrase: 'AB', title: 'The Mountain King', isNew: true,
        harm: { line: line('La, Mi La, Mi Si, Re# Sib, Re'), delay: 0 },
        intro: ['Grand finale!', 'The gold ball plays the bass:', 'A, E A, E  B, D♯ B♭, D', 'Every mirror is shared.'],
        gen: { cross: 0.9, minShare: 2, turnsEach: [2, 4], rows: 10, cols: 10, turns: [5, 8], par: 6, decoys: 8, walls: 3, fixed: 1, fixedDecoys: 1, spread: 0.8, lead: [1, 4], seed: 1804, tries: 250000 } }),
  ];
  // v1 yalnızca cümlenin ilk yarısı: Do Do Sol Sol
  const v1 = LEVELS[0]; v1.notes = ['Do', 'Do', 'Sol', 'Sol']; v1.beats = [1, 1, 1];

  const api = { LEVELS, SONGS, SONG };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else { root.SN_LEVELS = LEVELS; root.SN_SONGS = SONGS; root.SN_SONG = SONG; }
})(this);
