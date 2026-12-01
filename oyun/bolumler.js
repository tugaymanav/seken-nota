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
  SONG.moon.phrases.CD = cat(SONG.moon.phrases.C, SONG.moon.phrases.D);
  SONG.moon.order = ['A', 'B', 'A', 'B', 'CD', 'A', 'B'];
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
  SONG.dd.order = ['AB', 'AC', 'D', 'E', 'AC'];
  add({ id: 'lb', title: 'London Bridge', tempo: 104, order: ['A', 'B', 'A', 'C'],
    phrases: {
      A: line('Sol:1.5 La:0.5 Sol Fa Mi Fa Sol:2'),
      B: line('Re Mi Fa:2 Mi Fa Sol:2'),
      C: line('Re:2 Sol:2 Mi Do:2'),
    } });
  SONG.lb.phrases.AC = cat(SONG.lb.phrases.A, SONG.lb.phrases.C);
  SONG.lb.order = ['A', 'B', 'AC'];
  add({ id: 'ab', title: 'Old MacDonald', tempo: 112, order: ['A', 'B', 'A', 'B', 'C', 'D', 'A', 'B'],
    phrases: {
      A: line('Do Do Do Sol, La, La, Sol,:2'),
      B: line('Mi Mi Re Re Do:4'),                                   // E-I-E-I-O: son O 4 vuruş
      C: line('Sol,:0.5 Sol,:0.5 Do Do Do:2 Do Do Do:2'),              // with a moo moo here, moo moo there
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
      C: line('Mi Mi Re Do:3 Do Mi:2 Sol:2 Sol:2 Fa:4'),       // oh Lord I want-- to be- in- that- number
      D: line('Mi Fa Sol:2 Mi:2 Do:2 Re:2 Do:4'),
    },
    harm: {
      A: { line: line('Do Mi Fa Sol:4'), delay: 4 },
      B: { line: line('Mi Sol La Si:2 Sol:2 Mi:2 Sol:2 Fa:4'), delay: 0 },
      C: { line: line('Sol Sol Fa Mi:3 Mi Sol:2 Si:2 Si:2 La:4'), delay: 0 },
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

  // ======== TONLAR: 10 kamu malı şarkı, farklı tonlarda (Do, Re, Fa, Sol, Mi majör, La minör) ========
  // chords: ödül çalımında eşlik akorları (ilk akor = tonik). Kalın Fa# (Fa#,) ve ince Fa (Fa') bu bölümde gelir.
  add({ id: 'auld', title: 'Auld Lang Syne', tempo: 92, order: ['A', 'B', 'C', 'D'],
    phrases: {
      A: line('Sol, Do:1.5 Do:0.5 Do Mi Re:1.5 Do:0.5 Re Mi'),
      B: line('Do:1.5 Do:0.5 Mi Sol La:3'),
      C: line('La Sol:1.5 Mi:0.5 Mi Do Re:1.5 Do:0.5 Re Mi:0.5 Re:0.5'),
      D: line('Do:1.5 La,:0.5 La, Sol, Do:3'),
    } });
  SONG.auld.phrases.CD = cat(SONG.auld.phrases.C, SONG.auld.phrases.D);
  SONG.auld.order = ['A', 'B', 'CD'];
  add({ id: 'lullaby', title: "Brahms' Lullaby", tempo: 100, order: ['A', 'B', 'C', 'D'],
    phrases: {
      A: line('Mi:0.5 Mi:0.5 Sol:2 Mi:0.5 Mi:0.5 Sol:2 Mi:0.5 Sol:0.5 Do\' Si:1.5 La:0.5 La Sol:2'),
      B: line('Re:0.5 Mi:0.5 Fa:2 Re:0.5 Mi:0.5 Fa:2 Re:0.5 Fa:0.5 Si:0.5 La Sol Si Do\':2'),
      C: line('Do:0.5 Do:0.5 Do\':2 La:0.5 Fa:0.5 Sol:2 Mi:0.5 Do:0.5 Fa Sol La Sol:2'),
      D: line('Do:0.5 Do:0.5 Do\':2 La:0.5 Fa:0.5 Sol:2 Mi:0.5 Do:0.5 Fa Mi Re Do:2'),
    } });
  add({ id: 'grace', title: 'Amazing Grace', tempo: 84, order: ['A', 'B', 'C', 'D'],
    phrases: {
      A: line('Sol, Do:2 Mi:0.5 Do:0.5 Mi:2 Re Do:2 La, Sol,:2'),
      B: line('Sol, Do:2 Mi:0.5 Do:0.5 Mi:2 Re Sol:3'),
      C: line('Mi:1.5 Sol:0.5 Mi:0.5 Sol:0.5 Mi:2 Do Sol,:1.5 La,:0.5 Do:0.5 La,:0.5 Sol,:2'),
      D: line('Sol, Do:2 Mi:0.5 Do:0.5 Mi:2 Re Do:3'),
    } });
  // Re majör: Fa# ve Do#
  add({ id: 'yankee', title: 'Yankee Doodle', tempo: 120, chords: ['D', 'G', 'A'], order: ['A', 'B', 'C', 'D'],
    phrases: {
      A: line('Re Re Mi Fa# Re Fa# Mi La,'),
      B: line('Re Re Mi Fa# Re:2 Do#:2'),
      C: line('Re Re Mi Fa# Sol Fa# Mi Re'),
      D: line('Do# La, Si, Do# Re:2 Re:2'),
    } });
  SONG.yankee.phrases.CD = cat(SONG.yankee.phrases.C, SONG.yankee.phrases.D);
  SONG.yankee.phrases.AB = cat(SONG.yankee.phrases.A, SONG.yankee.phrases.B);
  SONG.yankee.order = ['A', 'B', 'CD'];
  // Fa majör: Sib
  add({ id: 'clem', title: 'Clementine', tempo: 104, chords: ['F', 'Bb', 'C'], order: ['A', 'B', 'C', 'D'],
    phrases: {
      A: line('Fa:0.5 Fa:0.5 Fa Do La:0.5 La:0.5 La Fa'),
      B: line("Fa:0.5 La:0.5 Do':1.5 Do':0.5 Sib La Sol:3"),
      C: line('Sol:0.5 La:0.5 Sib Sib La:0.5 Sol:0.5 La Fa'),
      D: line('Fa:0.5 La:0.5 Sol:1.5 Do:0.5 Mi Sol Fa:3'),
    } });
  SONG.clem.phrases.CD = cat(SONG.clem.phrases.C, SONG.clem.phrases.D);
  SONG.clem.order = ['A', 'B', 'CD'];
  // Sol majör (bir oktav aşağıda): Fa# ve kalın Fa#
  add({ id: 'minuet', title: 'Minuet in G', tempo: 108, chords: ['G', 'C', 'D'], order: ['A', 'B', 'C', 'D'],
    phrases: {
      A: line('Re Sol,:0.5 La,:0.5 Si,:0.5 Do:0.5 Re Sol, Sol,'),
      B: line('Mi Do:0.5 Re:0.5 Mi:0.5 Fa#:0.5 Sol Sol, Sol,'),
      C: line('Do Re:0.5 Do:0.5 Si,:0.5 La,:0.5 Si, Do:0.5 Si,:0.5 La,:0.5 Sol,:0.5'),
      D: line('Fa#, Sol,:0.5 La,:0.5 Si,:0.5 Sol,:0.5 La,:3'),
    } });
  SONG.minuet.phrases.AB = cat(SONG.minuet.phrases.A, SONG.minuet.phrases.B);
  SONG.minuet.phrases.CD = cat(SONG.minuet.phrases.C, SONG.minuet.phrases.D);
  SONG.minuet.order = ['A', 'B', 'CD'];
  // Sol majör: akor notalarından oluşan cümleler, her aralıkta kanon uyumlu
  add({ id: 'nacht', title: 'Eine kleine Nachtmusik', tempo: 112, chords: ['G', 'C', 'D'], order: ['A', 'B'],
    phrases: {
      A: line("Sol:1.5 Re:0.5 Sol:1.5 Re:0.5 Sol:0.5 Re:0.5 Sol:0.5 Si:0.5 Re':2"),
      B: line("Do':1.5 La:0.5 Do':1.5 La:0.5 Do':0.5 La:0.5 Fa#:0.5 La:0.5 Re:2"),
    } });
  SONG.nacht.phrases.AB = cat(SONG.nacht.phrases.A, SONG.nacht.phrases.B);
  // Mi majör: Sol#, Fa#, Re#
  add({ id: 'spring', title: 'Spring', tempo: 100, chords: ['E', 'A', 'B'], order: ['A', 'B', 'C'],
    phrases: {
      A: line('Mi Sol# Sol# Sol# Fa#:0.5 Mi:0.5 Si:1.5 Si:0.25 La:0.25'),
      B: line('Sol# Sol# Sol# Fa#:0.5 Mi:0.5 Si:1.5 Si:0.25 La:0.25'),
      C: line('Sol# La Si La Sol# Fa#:2'),
    } });
  // La minör: Sol ve Sol# birlikte, ince Fa
  add({ id: 'green', title: 'Greensleeves', tempo: 112, chords: ['Am', 'G', 'F', 'E', 'C'], order: ['A', 'B', 'A', 'C'],
    phrases: {
      A: line("La Do':2 Re' Mi':1.5 Fa':0.5 Mi' Re':2 Si"),
      B: line("Sol:1.5 La:0.5 Si Do':2 La La:1.5 Sol#:0.5 La Si:2 Sol# Mi:2"),
      C: line("Sol:1.5 La:0.5 Si Do':1.5 Si:0.5 La Sol# Fa# Sol# La:3"),
    } });
  // Kromatik ve senkoplu (ragtime), on altılıklar
  add({ id: 'ent', title: 'The Entertainer', tempo: 76, order: ['A', 'B'],
    phrases: {
      A: line("Re:0.25 Re#:0.25 Mi:0.25 Do':0.5 Mi:0.25 Do':0.5 Mi:0.25 Do':1.5"),
      B: line("Do':0.25 Re':0.25 Re#':0.25 Mi':0.25 Do':0.25 Re':0.25 Mi':0.5 Si:0.25 Re':0.5 Do':1.5"),
    } });
  SONG.ent.phrases.AB = cat(SONG.ent.phrases.A, SONG.ent.phrases.B);

  // ======== PRİZMA (The Entertainer'dan sonra) ========
  // Tek top yola çıkar, prizmada ikiye ayrılır: altın top ayrıldıktan sonra girer (delay > 0).
  // A, B, D: altın top birkaç nota sonra üstten üçlü armoniyle katılır. C, E: kanon (round).
  add({ id: 'prizma', title: 'Prism', tempo: 100, order: ['A', 'B', 'C', 'D', 'E'],
    phrases: {
      A: SONG.star.phrases.A,
      B: line('Mi Re Do Re Mi Mi Mi:2'),
      C: SONG.mice.phrases.AB,
      D: line('Mi Mi Fa Sol Sol Fa Mi Re'),
      E: cat(SONG.fj.phrases.A, SONG.fj.phrases.B),
    },
    harm: {
      A: { line: line('Mi Mi Fa Fa Mi:2'), delay: 2 },
      B: { line: line('Mi Fa Sol Sol Sol:2'), delay: 2 },
      C: { line: SONG.mice.phrases.AB, delay: 4 },
      D: { line: line('La Si Si La Sol Sol'), delay: 2 },
      E: { line: SONG.fj.phrases.A, delay: 8 },
    } });

  // ======== YENİ ŞARKILAR (27 Kasım 2026, Prism'den sonra) ========
  // Sakura: Japon halk şarkısı, Miyako-bushi dizisi (La Si Do Mi Fa), 4/4.
  add({ id: 'sakura', title: 'Sakura', tempo: 76, chords: ['Am', 'Dm', 'E', 'F'], order: ['A', 'B', 'C', 'B', 'C', 'A', 'D'],
    phrases: {
      A: line('La La Si:2 La La Si:2'),
      B: line("La Si Do' Si La Si:0.5 La:0.5 Fa:2"),
      C: line('Mi Do Mi Fa Mi Mi:0.5 Do:0.5 Si,:2'),
      D: line('Mi Fa Si La:0.5 Fa:0.5 Mi:4'),
    } });
  SONG.sakura.phrases.AB = cat(SONG.sakura.phrases.A, SONG.sakura.phrases.B);
  SONG.sakura.phrases.AD = cat(SONG.sakura.phrases.A, SONG.sakura.phrases.D);
  SONG.sakura.order = ['AB', 'C', 'B', 'C', 'AD'];
  // Wedding March (Mendelssohn, Bir Yaz Gecesi Rüyası, 1842): 6–13. ölçüler, bir oktav aşağı (giriş borusu üçlemeli, alınmadı).
  add({ id: 'wedding', title: 'Wedding March', tempo: 96, chords: ['C', 'G', 'F', 'Am', 'D'], order: ['A', 'B', 'A', 'C'],
    phrases: {
      A: line("Do':2 Si:1.5 Fa#:0.5 La Sol Fa Re"),                      // 6–7. ölçüler (10–11 aynı)
      B: line('Do:2 Re Sol,:0.75 Re:0.25 Mi:2.5 Do:0.5 Mi:0.5 Sol:0.5'),     // 8–9
      C: line('Do:2 Mi Re:0.75 Mi:0.25 Re:2 Do:3'),                            // 12–13
    } });
  // We Wish You a Merry Christmas (İngiliz halk şarkısı), Do majöre aktarıldı, 3/4, ön vuruşlu.
  add({ id: 'wish', title: 'We Wish You a Merry Christmas', tempo: 120, meter: 3, pickup: 1, chords: ['C', 'F', 'G', 'D', 'Am'], order: ['A', 'B', 'C', 'D'],
    phrases: {
      A: line("Sol Do' Do':0.5 Re':0.5 Do':0.5 Si:0.5 La La"),
      B: line("La Re' Re':0.5 Mi':0.5 Re':0.5 Do':0.5 Si Sol"),
      C: line("Sol Mi' Mi':0.5 Fa':0.5 Mi':0.5 Re':0.5 Do' La"),
      D: line("Sol:0.5 Sol:0.5 La Re' Si Do':3"),
    } });
  SONG.wish.phrases.CD = cat(SONG.wish.phrases.C, SONG.wish.phrases.D);
  // Silent Night (Gruber, 1818): 6/8, vuruş = sekizlik (Row Your Boat gibi). D'de altın top alto partisi (alttan üçlü).
  add({ id: 'silent', title: 'Silent Night', tempo: 150, unit: 0.5, meter: 6, chords: ['C', 'G', 'F'],
    order: ['A', 'A', 'B', 'C', 'D', 'A', 'D', 'A', 'F', 'G', 'H'],
    phrases: {
      A: line('Sol:3 La Sol:2 Mi:6'),
      B: line("Re':4 Re':2 Si:6"),
      C: line("Do':4 Do':2 Sol:6"),
      D: line("La:4 La:2 Do':3 Si La:2"),
      F: line("Re':4 Re':2 Fa':3 Re' Si:2"),
      G: line("Do':6 Mi':6"),
      H: line("Do':3 Sol Mi:2 Sol:3 Fa Re:2 Do:6"),
    } });
  Object.assign(SONG.silent.phrases, {
    AA: cat(SONG.silent.phrases.A, SONG.silent.phrases.A),
    BC: cat(SONG.silent.phrases.B, SONG.silent.phrases.C),
    DA: cat(SONG.silent.phrases.D, SONG.silent.phrases.A),
    FGH: cat(SONG.silent.phrases.F, SONG.silent.phrases.G, SONG.silent.phrases.H),
  });
  SONG.silent.order = ['AA', 'BC', 'DA', 'DA', 'FGH'];
  // Turkish March (Mozart, Rondo alla Turca): la minör, bir oktav aşağı aktarıldı. On altılıklar (k = 4), 2/4.
  // Yeni nota: kalın Sol# (Sol#,).
  add({ id: 'turca', title: 'Turkish March', tempo: 80, meter: 2, pickup: 1, chords: ['Am', 'E', 'C'], order: ['A', 'B', 'C'],
    phrases: {
      A: line('Si,:0.25 La,:0.25 Sol#,:0.25 La,:0.25 Do:1'),
      B: line('Re:0.25 Do:0.25 Si,:0.25 Do:0.25 Mi:1'),
      C: line("Fa:0.25 Mi:0.25 Re#:0.25 Mi:0.25 Si:0.25 La:0.25 Sol#:0.25 La:0.25 Si:0.25 La:0.25 Sol#:0.25 La:0.25 Do':1"),
    } });
  SONG.turca.phrases.AB = cat(SONG.turca.phrases.A, SONG.turca.phrases.B);
  SONG.turca.phrases.ABC = cat(SONG.turca.phrases.AB, SONG.turca.phrases.C);
  // Canon in D (Pachelbel): bir oktav aşağı. A dörtlüklerle tema, B sekizliklerle varyasyon.
  // Kanonda 2. ses aynı ezgiye 2 ölçü (8 vuruş) geriden girer; tüm sesler aynı bas döngüsüne oturur.
  add({ id: 'canon', title: 'Canon in D', tempo: 66, chords: ['D', 'A', 'Bm', 'F#m', 'G'], order: ['A', 'B'],
    phrases: {
      A: line('Fa# Mi Re Do# Si, La, Si, Do#'),
      B: line('Re:0.5 Fa#:0.5 La:0.5 Sol:0.5 Fa#:0.5 Re:0.5 Fa#:0.5 Mi:0.5 Re:0.5 Si,:0.5 Re:0.5 La,:0.5 Sol,:0.5 Si,:0.5 La,:0.5 Sol,:0.5'),
    },
    harm: { B: { line: line('Fa# Mi Re Do# Si, La, Si, Do#'), delay: 0 } } });
  SONG.canon.phrases.AB = cat(SONG.canon.phrases.A, SONG.canon.phrases.B);


  // ======== 35–50. YENİ ŞARKILAR (27 Kasım 2026, 2. parti; hepsi kamu malı) ========
  add({ id: 'oldman', title: 'This Old Man', tempo: 108, chords: ['C', 'F', 'G'], order: ['A', 'B', 'C', 'D'],
    phrases: {
      A: line('Sol Mi Sol:2 Sol Mi Sol:2'),
      B: line('La Sol Fa Mi Re Mi Fa'),
      C: line('Mi:0.5 Fa:0.5 Sol Do Do:0.5 Do:0.5 Do Do:0.5 Re:0.5 Mi:0.5 Fa:0.5 Sol:2'),
      D: line('Sol Re Re Fa Mi Re Do:2'),
    } });
  SONG.oldman.phrases.AB = cat(SONG.oldman.phrases.A, SONG.oldman.phrases.B);
  SONG.oldman.phrases.CD = cat(SONG.oldman.phrases.C, SONG.oldman.phrases.D);
  SONG.oldman.order = ['AB', 'C', 'D'];
  // Für Elise II (Beethoven, WoO 59): 9–13. ölçüler, ara bölüm. Ön vuruş 0.75.
  add({ id: 'fe2', title: 'Für Elise II', tempo: 66, meter: 1.5, pickup: 0.75, chords: ['C', 'G', 'Am', 'E'], series: 'elise', part: 2, order: ['A', 'B'],
    phrases: {
      A: line("Si:0.25 Do':0.25 Re':0.25 Mi':0.75 Sol:0.25 Fa':0.25 Mi':0.25 Re':0.75"),
      B: line("Fa:0.25 Mi':0.25 Re':0.25 Do':0.75 Mi:0.25 Re':0.25 Do':0.25 Si:0.75"),
    } });
  SONG.fe2.phrases.AB = cat(SONG.fe2.phrases.A, SONG.fe2.phrases.B);
  // Alouette (Fransız-Kanada halk şarkısı)
  add({ id: 'alouette', title: 'Alouette', tempo: 104, chords: ['C', 'G'], order: ['A', 'B'],
    phrases: {
      A: line('Do:1.5 Re:0.5 Mi Mi Re:0.5 Do:0.5 Re:0.5 Mi:0.5 Do Sol,'),
      B: line('Do:1.5 Re:0.5 Mi Mi Re:0.5 Do:0.5 Re:0.5 Mi:0.5 Do:2'),
    } });
  SONG.alouette.phrases.AB = cat(SONG.alouette.phrases.A, SONG.alouette.phrases.B);
  // Itsy Bitsy Spider: 6/8, vuruş = sekizlik
  add({ id: 'spider', title: 'Itsy Bitsy Spider', tempo: 200, unit: 0.5, meter: 6, pickup: 1, rebar: true, chords: ['C', 'G', 'F'], order: ['A', 'B', 'C', 'D'],
    phrases: {
      A: line('Sol Do:2 Do Do:2 Re Mi:3 Mi:2 Mi Re:2 Do Re:2 Mi Do:6'),
      B: line('Mi:3 Mi:2 Fa Sol:6 Sol:2 Fa Mi:2 Fa Sol:3 Mi:3'),
      C: line('Do:3 Do:2 Re Mi:6 Mi:2 Re Do:2 Re Mi:3 Do'),
      D: line('Sol Sol Do:2 Do Do:2 Re Mi:3 Mi:2 Mi Re:2 Do Re:2 Mi Do:6'),
    } });
  SONG.spider.phrases.CD = cat(SONG.spider.phrases.C, SONG.spider.phrases.D);
  SONG.spider.order = ['A', 'B', 'CD'];
  SONG.spider.pick = { B: 0, CD: 0 };                              // B ve C güçlü vuruşta başlar (ön vuruş yok)
  // Michael, Row the Boat Ashore (spiritüel)
  add({ id: 'michael', title: 'Michael Row the Boat', tempo: 100, chords: ['C', 'F', 'G', 'Am'], order: ['A', 'B', 'C', 'D'],
    phrases: {
      A: line('Do Mi Sol:1.5 Mi:0.5 Sol La Sol:2'),
      B: line('Mi Sol La:2 Sol:4'),
      C: line('Mi Sol Sol:1.5 Mi:0.5 Fa Mi Re:2'),
      D: line('Do Re Mi:2 Re:2 Do:4'),
    } });
  Object.assign(SONG.michael.phrases, { AB: cat(SONG.michael.phrases.A, SONG.michael.phrases.B), CD: cat(SONG.michael.phrases.C, SONG.michael.phrases.D) });
  SONG.michael.phrases.ABCD = cat(SONG.michael.phrases.AB, SONG.michael.phrases.CD);
  SONG.michael.order = ['AB', 'CD'];
  // The Blue Danube (Johann Strauss II, 1866): vals teması, Sol majöre aktarıldı. Yeni nota ince Sol (Sol').
  add({ id: 'danube1', title: 'The Blue Danube', tempo: 150, meter: 3, chords: ['G', 'D', 'A', 'C'], series: 'danube', part: 1, order: ['A', 'B', 'C', 'D'],
    phrases: {
      A: line("Sol, Sol, Si, Re Re:2 Re' Re':2 Si Si:2"),
      B: line("Sol, Sol, Si, Re Re:2 Re' Re':2 Do' Do':2"),
      C: line("Fa#, Fa#, La, Mi Mi:2 Mi' Mi':2 Do' Do':2"),
      D: line("Fa#, Fa#, La, Mi Mi:2 Mi' Mi':2 Si Si:2"),
    } });
  // Happy Birthday: Sol majör, 3/4, ön vuruşlu
  add({ id: 'birthday', title: 'Happy Birthday', tempo: 100, meter: 3, pickup: 1, chords: ['G', 'D', 'C'], order: ['A', 'B', 'C', 'D'],
    phrases: {
      A: line('Re:0.5 Re:0.5 Mi Re Sol Fa#:2'),
      B: line('Re:0.5 Re:0.5 Mi Re La Sol:2'),
      C: line("Re:0.5 Re:0.5 Re' Si Sol Fa# Mi:2"),
      D: line("Do':0.5 Do':0.5 Si Sol La Sol:2"),
    } });
  Object.assign(SONG.birthday.phrases, { AB: cat(SONG.birthday.phrases.A, SONG.birthday.phrases.B), CD: cat(SONG.birthday.phrases.C, SONG.birthday.phrases.D) });
  SONG.birthday.phrases.ABCD = cat(SONG.birthday.phrases.AB, SONG.birthday.phrases.CD);
  SONG.birthday.order = ['AB', 'CD'];
  // Camptown Races (Foster, 1850)
  add({ id: 'camptown', title: 'Camptown Races', tempo: 112, chords: ['C', 'G', 'F'], order: ['A', 'B', 'C', 'B'],
    phrases: {
      A: line('Sol:0.5 Sol:0.5 Mi:0.5 Sol:0.5 La:0.5 Sol:0.5 Mi Mi:0.5 Re:1.5 Mi:0.5 Re:1.5'),
      B: line('Sol:0.5 Sol:0.5 Mi:0.5 Sol:0.5 La:0.5 Sol:0.5 Mi Re Mi:0.5 Re:0.5 Do:2'),
      C: line("Do:1.5 Do:0.5 Mi Sol Do':4 La:1.5 La:0.5 Do' La Sol:4"),
    } });
  // The Entertainer II (Joplin, 1902): A bölümünün devamı. Mutopia Project MIDI'sinden, oktav ikilemesinin alt sesi.
  add({ id: 'ent2', title: 'The Entertainer II', tempo: 76, meter: 2, rebar: true, series: 'ent', part: 2, order: ['A', 'B', 'C'],
    pick: { A: 0.5, B: 0.5, C: 0.75 },
    phrases: {
      A: line("La:0.25 Sol:0.25 Fa#:0.25 La:0.25 Do':0.25 Mi':0.5 Re':0.25 Do':0.25 La:0.25 Re':1.5"),
      B: line("Do':0.25 Re':0.25 Mi':0.25 Do':0.25 Re':0.25 Mi':0.5 Do':0.25 Re':0.25 Do':0.25 Mi':0.25 Do':0.25 Re':0.25 Mi':0.5"),
      C: line("Do':0.25 Re':0.25 Do':0.25 Mi':0.25 Do':0.25 Re':0.25 Mi':0.5 Si:0.25 Re':0.5 Do':1.5"),
      X: line("Re:0.25 Re#:0.25 Mi:0.25 Do':0.5 Mi:0.25 Do':0.5 Mi:0.25 Do':1.75"),   // tam eser için: A'nın uzun bitişli tekrarı
    } });
  // Mountain King II (Grieg): 10–13. ölçüler, tema bir üst bölgede (la minöre aktarıldı).
  add({ id: 'mk2', title: 'Mountain King II', tempo: 120, chords: ['E', 'Am', 'Dm'], series: 'mk', part: 2, order: ['A', 'B'],
    phrases: {
      A: line("Mi:0.5 Fa#:0.5 Sol#:0.5 La:0.5 Si:0.5 Sol#:0.5 Si Do':0.5 Sol#:0.5 Do' Si:0.5 Sol#:0.5 Si"),
      B: line("Mi:0.5 Fa#:0.5 Sol#:0.5 La:0.5 Si:0.5 Sol#:0.5 Si Do':0.5 Sol#:0.5 Do' Si:2"),
    } });
  SONG.mk2.phrases.AB = cat(SONG.mk2.phrases.A, SONG.mk2.phrases.B);
  // Deck the Halls (Gal halk şarkısı)
  add({ id: 'deck', title: 'Deck the Halls', tempo: 120, chords: ['C', 'G', 'F', 'D'], order: ['A', 'B', 'A', 'B', 'C', 'D', 'A', 'B'],
    phrases: {
      A: line('Sol:1.5 Fa:0.5 Mi Re Do Re Mi Do'),
      B: line('Re:0.5 Mi:0.5 Fa:0.5 Re:0.5 Mi:1.5 Re:0.5 Do Si, Do:2'),
      C: line('Re:1.5 Mi:0.5 Fa Re Mi:1.5 Fa:0.5 Sol Re'),
      D: line("Mi:0.5 Fa#:0.5 Sol La:0.5 Si:0.5 Do' Si La Sol:2"),
    } });
  SONG.deck.phrases.CD = cat(SONG.deck.phrases.C, SONG.deck.phrases.D);
  SONG.deck.order = ['A', 'B', 'A', 'B', 'CD', 'A', 'B'];
  // Joy to the World (Handel/Mason, 1839): 2/4, vuruş = sekizlik
  add({ id: 'joy', title: 'Joy to the World', tempo: 176, unit: 0.5, meter: 4, chords: ['C', 'G', 'F'], order: ['A', 'B', 'C'],
    phrases: {
      A: line("Do':2 Si:1.5 La:0.5 Sol:3 Fa Mi:2 Re:2 Do:3"),
      B: line("Sol La:3 La Si:3 Si Do':6"),
      C: line("Do' Do' Si La Sol Sol:1.5 Fa:0.5 Mi:2"),
    } });
  SONG.joy.phrases.BC = cat(SONG.joy.phrases.B, SONG.joy.phrases.C);
  SONG.joy.order = ['A', 'BC'];
  // La Cucaracha (Meksika halk şarkısı), Fa majör
  add({ id: 'cucaracha', title: 'La Cucaracha', tempo: 120, pickup: 1.5, rebar: true, chords: ['F', 'C', 'Bb'], order: ['A', 'B', 'C', 'D'],
    phrases: {
      A: line('Do:0.5 Do:0.5 Do:0.5 Fa:1.5 La:2 Do:0.5 Do:0.5 Do:0.5 Fa:1.5 La:2'),
      B: line('Fa:0.5 Fa:0.5 Mi:0.5 Mi:0.5 Re:0.5 Re:0.5 Do:3'),
      C: line('Do:0.5 Do:0.5 Do:0.5 Mi:1.5 Sol:2 Do:0.5 Do:0.5 Do:0.5 Mi:1.5 Sol:2'),
      D: line("Do':0.5 Re':0.5 Do':0.5 Sib:0.5 La:0.5 Sol:0.5 Fa:3"),
    } });
  Object.assign(SONG.cucaracha.phrases, { AB: cat(SONG.cucaracha.phrases.A, SONG.cucaracha.phrases.B), CD: cat(SONG.cucaracha.phrases.C, SONG.cucaracha.phrases.D) });
  SONG.cucaracha.order = ['AB', 'CD'];
  // Turkish March II (Mozart, K. 331): 5–16. ölçüler. Yeni nota kalın Mi (Mi,). Mutopia Project MIDI'sinden, bir oktav aşağı.
  add({ id: 'turca2', title: 'Turkish March II', tempo: 80, meter: 2, pickup: 1, chords: ['Am', 'E', 'C', 'G', 'Dm'], series: 'turca', part: 2, order: ['A', 'B', 'C'],
    phrases: {
      A: line("La:0.5 Do':0.5 Si:0.5 La:0.5 Sol:0.5 La:0.5 Si:0.5 La:0.5 Sol:0.5 La:0.5 Si:0.5 La:0.5 Sol:0.5 Fa#:0.5 Mi:1"),
      B: line('Mi:0.5 Fa:0.5 Sol:0.5 Sol:0.5 La:0.25 Sol:0.25 Fa:0.25 Mi:0.25 Re:0.5 Sol,:0.5 Mi:0.5 Fa:0.5 Sol:0.5 Sol:0.5 La:0.25 Sol:0.25 Fa:0.25 Mi:0.25 Re:1'),
      C: line('Do:0.5 Re:0.5 Mi:0.5 Mi:0.5 Fa:0.25 Mi:0.25 Re:0.25 Do:0.25 Si,:0.5 Mi,:0.5 Do:0.5 Re:0.5 Mi:0.5 Mi:0.5 Fa:0.25 Mi:0.25 Re:0.25 Do:0.25 Si,:1'),
    } });
  // Minuet in G II (Petzold, BWV Anh. 114): 17–32. ölçüler. Yeni nota kalın Re (Re,).
  add({ id: 'minuet2', title: 'Minuet in G II', tempo: 108, meter: 3, chords: ['G', 'D', 'A', 'C', 'Em'], series: 'minuet', part: 2, order: ['A', 'B', 'C', 'D'],
    phrases: {
      A: line('Si Sol:0.5 La:0.5 Si:0.5 Sol:0.5 La Re:0.5 Mi:0.5 Fa#:0.5 Re:0.5 Sol Mi:0.5 Fa#:0.5 Sol:0.5 Re:0.5 Do# Si,:0.5 Do#:0.5 La,'),
      B: line('La,:0.5 Si,:0.5 Do#:0.5 Re:0.5 Mi:0.5 Fa#:0.5 Sol Fa# Mi Fa# La, Do# Re:3'),
      C: line('Re Sol,:0.5 Fa#,:0.5 Sol, Mi Sol,:0.5 Fa#,:0.5 Sol, Re Do Si, La,:0.5 Sol,:0.5 Fa#,:0.5 Sol,:0.5 La,'),
      D: line('Re,:0.5 Mi,:0.5 Fa#,:0.5 Sol,:0.5 La,:0.5 Si,:0.5 Do Si, La, Si,:0.5 Re:0.5 Sol, Fa#, Sol,:3'),
    } });
  // Drunken Sailor (denizci şarkısı), Re Dorian
  add({ id: 'sailor', title: 'Drunken Sailor', tempo: 120, chords: ['Dm', 'C'], order: ['A', 'B', 'C', 'D'],
    phrases: {
      A: line('La La:0.5 La:0.5 La La:0.5 La:0.5 La Re Fa La'),
      B: line('Sol Sol:0.5 Sol:0.5 Sol Sol:0.5 Sol:0.5 Sol Do Mi Sol'),
      C: line("La La:0.5 La:0.5 La La:0.5 La:0.5 La Si Do' Re'"),
      D: line("Do' La Sol Mi Re:2 Re:2"),
    } });
  Object.assign(SONG.sailor.phrases, { AB: cat(SONG.sailor.phrases.A, SONG.sailor.phrases.B), CD: cat(SONG.sailor.phrases.C, SONG.sailor.phrases.D) });
  SONG.sailor.order = ['A', 'B', 'CD'];
  // Scarborough Fair (İngiliz halk şarkısı), Re Dorian, 3/4
  add({ id: 'scarborough', title: 'Scarborough Fair', tempo: 96, meter: 3, rebar: true, chords: ['Dm', 'C', 'F', 'G'], order: ['A', 'B', 'D'],
    phrases: {
      A: line('Re:2 Re La:2 La Mi:1.5 Fa:0.5 Mi Re:3'),
      B: line("La Do':2 Re':2 Do' La Si Sol La:3"),
      D: line('Re La Sol Fa Mi Re Do:2 Re:3'),
    } });
  SONG.scarborough.phrases.BD = cat(SONG.scarborough.phrases.B, SONG.scarborough.phrases.D);
  // Goin' Home: Dvořák, Yeni Dünya Senfonisi, Largo (1893). Pentatonik.
  add({ id: 'goinhome', title: "Goin' Home", tempo: 72, chords: ['C', 'G', 'Am', 'F'], order: ['A', 'B'],
    phrases: {
      A: line('Mi:1.5 Sol:0.5 Sol:2 Mi:1.5 Re:0.5 Do:2 Re Mi Sol:1.5 Mi:0.5 Re:4'),
      B: line('Mi:1.5 Sol:0.5 Sol:2 Mi:1.5 Re:0.5 Do:2 Re Mi Re:1.5 Do:0.5 Do:4'),
    } });
  // Ave Maria (Gounod, 1853, Bach'ın Do majör prelüdü üstüne): 5–15. ölçüler, Fa majör.
  add({ id: 'ave1', title: 'Ave Maria', tempo: 66, chords: ['F', 'C', 'Bb', 'Dm', 'G', 'Gm'], series: 'ave', part: 1, order: ['A', 'B', 'C', 'D'],
    phrases: {
      A: line("La:4 Sib:3.5 Sib:0.5 Do':3 Sol La:2"),
      B: line("La:2 Re':2 Re':0.5 Re:0.5 Mi:0.5 Fa:0.5 Sol:1.5 La:0.5 Sol:2"),
      C: line("Do':2 Do':0.5 Do:0.5 Re:0.5 Mi:0.5 Fa:1.5 Sol:0.5 Fa:2"),
      D: line("Fa':2 Fa':0.5 Fa:0.5 Sol:0.5 La:0.5 Si:1.5 La:0.5 Sol Re Mi:3 Sol"),
    } });
  // Swan Lake (Çaykovski, 1876): kuğu teması, la minöre aktarıldı.
  add({ id: 'swan', title: 'Swan Lake', tempo: 76, chords: ['Am', 'Dm', 'F', 'E'], order: ['A'],
    phrases: {
      X: line("Mi:2 La:0.5 Si:0.5 Do':0.5 Re':0.5 Mi':1.5 Do':0.5 Mi':1.5 Do':0.5"),
      Y: line("Mi':1.5 La:0.5 Do' La Fa Do' La:4"),
    } });
  SONG.swan.phrases.A = cat(SONG.swan.phrases.X, SONG.swan.phrases.Y);
  // The Entertainer III (Joplin): B bölümü (37–52. ölçüler), oktav ikilemesinin alt sesi.
  add({ id: 'ent3', title: 'The Entertainer III', tempo: 76, meter: 2, rebar: true, series: 'ent', part: 3, order: ['A', 'B', 'C', 'A', 'D', 'E'],
    pick: { A: 0.75, B: 0, C: 0, D: 0, E: 0.75 },
    phrases: {
      A: line('Mi:0.25 Fa:0.25 Fa#:0.25 Sol:0.5 La:0.25 Sol:0.5 Mi:0.25 Fa:0.25 Fa#:0.25 Sol:0.5 La:0.25 Sol:0.5 Mi:0.25 Do:0.25 Sol,:0.25'),
      B: line('La,:0.25 Si,:0.25 Do:0.25 Re:0.25 Mi:0.25 Re:0.25 Do:0.25 Re:0.25 Sol,:0.25 Mi:0.25 Fa:0.25 Sol:0.25 La:0.25 Sol:0.25 Mi:0.25 Fa:0.25'),
      C: line('Sol:0.5 La:0.25 Sol:0.5 Mi:0.25 Fa:0.25 Fa#:0.25 Sol:0.5 La:0.25 Sol:0.5 Sol:0.25 La:0.25 Sib:0.25 Si:0.25 Si:0.5 Si:0.5 La:0.25 Fa#:0.25 Re:0.25 Sol:1.25'),
      D: line('La,:0.25 Si,:0.25 Do:0.25 Re:0.25 Mi:0.25 Re:0.25 Do:0.25 Re:0.25 Do:1.25'),
      E: line('Sol,:0.25 Fa#,:0.25 Sol,:0.25 Do:0.5 La,:0.25 Do:0.5 La,:0.25 Do:0.25 La,:0.25 Sol,:0.25 Do:0.25 Mi:0.25 Sol:0.5 Mi:0.25 Do:0.25 Sol,:0.25 La,:0.5 Do:0.5 Mi:0.25 Re:0.5 Do:1.5'),
    } });
  // Can-Can (Offenbach, Cehennem Galobu, 1858)
  add({ id: 'cancan', title: 'Can-Can', tempo: 120, chords: ['C', 'G', 'F'], order: ['A', 'B', 'A', 'B'],
    phrases: {
      A: line('Do:2 Re:0.5 Fa:0.5 Mi:0.5 Re:0.5 Sol Sol Sol:0.5 La:0.5 Mi:0.5 Fa:0.5 Re Re'),
      B: line("Re:0.5 Fa:0.5 Mi:0.5 Re:0.5 Do:0.5 Do':0.5 Si:0.5 La:0.5 Sol:0.5 Fa:0.5 Mi:0.5 Re:0.5 Do:2"),
    } });
  SONG.cancan.phrases.AB = cat(SONG.cancan.phrases.A, SONG.cancan.phrases.B);
  // The Blue Danube II: 17–33. ölçüler.
  add({ id: 'danube2', title: 'The Blue Danube II', tempo: 150, meter: 3, chords: ['G', 'D', 'A', 'C', 'Am'], series: 'danube', part: 2, order: ['A', 'B', 'C', 'D'],
    phrases: {
      A: line("Sol, Sol, Si, Re Sol:2 Sol' Sol':2 Re' Re':2"),
      B: line("Sol, Sol, Si, Re Sol:2 Sol' Sol':2 Mi' Mi':2"),
      C: line('La, La, Do Mi Mi:4 Do# Re Si:4'),
      D: line('Sol Si, Si,:2 La, Mi:2 Re Sol,:1.5 Sol:0.5 Sol Sol'),
    } });
  // Prelude in C (Bach, BWV 846): arpejler; on altılıklar sekizlik olarak.
  add({ id: 'prelude', title: 'Prelude in C', tempo: 90, chords: ['C', 'Dm', 'G'], order: ['A', 'A', 'B', 'B', 'C', 'C', 'A', 'A'],
    phrases: {
      A: line("Do:0.5 Mi:0.5 Sol:0.5 Do':0.5 Mi':0.5 Sol:0.5 Do':0.5 Mi':0.5"),
      B: line("Do:0.5 Re:0.5 La:0.5 Re':0.5 Fa':0.5 La:0.5 Re':0.5 Fa':0.5"),
      C: line("Si,:0.5 Re:0.5 Sol:0.5 Re':0.5 Fa':0.5 Sol:0.5 Re':0.5 Fa':0.5"),
    } });
  SONG.prelude.phrases.BC = cat(SONG.prelude.phrases.B, SONG.prelude.phrases.C);
  // Beethoven 5. Senfoni (1808), do minör. Yeni notalar: Mi♭, La♭, ince Mi♭.
  add({ id: 'fifth', title: "Beethoven's Fifth", tempo: 100, chords: ['Cm', 'G', 'Fm', 'Ab'], order: ['A', 'B'],
    phrases: {
      A: line('Sol:0.5 Sol:0.5 Sol:0.5 Mib:3.5 Fa:0.5 Fa:0.5 Fa:0.5 Re:3.5'),
      B: line("Sol:0.5 Sol:0.5 Sol:0.5 Mib:0.5 Lab:0.5 Lab:0.5 Lab:0.5 Sol:0.5 Mib':0.5 Mib':0.5 Mib':0.5 Do':2"),
    } });
  SONG.fifth.phrases.AB = cat(SONG.fifth.phrases.A, SONG.fifth.phrases.B);

  // Turkish March III (Mozart, K. 331): 21–32. ölçüler. Temanın bitişi (sondaki süsleme sadeleştirildi) ve
  // La majör "alla Turca" marşı. Yeni nota ince Do# (Do#').
  add({ id: 'turca3', title: 'Turkish March III', tempo: 80, meter: 2, pickup: 1, chords: ['A', 'E', 'D', 'Am', 'F#m'], series: 'turca', part: 3, order: ['A', 'B', 'C'],
    phrases: {
      A: line("La:0.5 Si:0.5 Do':0.5 Si:0.5 La:0.5 Sol#:0.5 La:0.5 Mi:0.5 Fa:0.5 Re:0.5 Do Si, La,:1"),
      B: line("La:0.5 Si:0.5 Do#' La:0.5 Si:0.5 Do#':0.5 Si:0.5 La:0.5 Sol#:0.5 Fa#:0.5 Sol#:0.5 La:0.5 Si:0.5 Sol#:0.5 Mi:0.5"),
      C: line("La:0.5 Si:0.5 Do#' La:0.5 Si:0.5 Do#':0.5 Si:0.5 La:0.5 Sol#:0.5 Fa#:0.5 Si:0.5 Sol#:0.5 Mi:0.5 La:2"),
    } });
  // Ave Maria II: 16–30. ölçüler.
  add({ id: 'ave2', title: 'Ave Maria II', tempo: 66, chords: ['F', 'C', 'Bb', 'Dm', 'G', 'Gm', 'A'], series: 'ave', part: 2, order: ['A', 'B', 'C', 'D', 'E', 'F', 'G'],
    phrases: {
      A: line("La:2 La:0.5 La:0.5 Sib:0.5 Do':0.5 Re':1.75 Re:0.25 Re:2"),
      B: line("Sol:2 Sol:0.5 Sol:0.5 La:0.5 Sib:0.5 Do':2 Do:2"),
      C: line("Fa:2 Fa:0.5 Fa:0.5 Sol:0.5 La:0.5 Sib:2 Sib:0.5 Sib:0.5 Do':0.5 Re':0.5 Mi':1.5 Re':0.5 Do' Sol"),
      D: line("La:2 La:2 Do':2 La:1.75 La:0.25"),
      E: line("Re':2 Re:2 Re':2 Fa:1.75 Re':0.25"),
      F: line("Fa':2 Sol#:1.75 Fa':0.25 Fa':2 Sol:2"),
      G: line("Sol:2 Sol:0.5 Sol:0.5 Fa:0.5 Mi:0.5 Do':1.5 La:0.5 Fa:4"),
    } });
  // Turkish March IV (Mozart, K. 331): 33–40. ölçüler, fa diyez minör bölüm (on altılıklar), bir oktav aşağı.
  add({ id: 'turca4', title: 'Turkish March IV', tempo: 80, meter: 2, pickup: 1, chords: ['F#m', 'C#', 'A', 'D', 'E', 'B'], series: 'turca', part: 4, order: ['A', 'B', 'C', 'D'],
    phrases: {
      A: line("Do#':0.25 Re':0.25 Do#':0.25 Si:0.25 La:0.25 Si:0.25 La:0.25 Sol#:0.25 Fa#:0.25 La:0.25 Sol#:0.25 Fa#:0.25 Fa:0.25 Fa#:0.25 Sol#:0.25 Fa:0.25"),
      B: line("Do#:0.25 Re#:0.25 Fa:0.25 Do#:0.25 Fa#:0.25 Fa:0.25 Fa#:0.25 Sol#:0.25 La:0.25 Sol#:0.25 La:0.25 Si:0.25 Do#':0.25 Do':0.25 Do#':0.25 Do':0.25"),
      C: line("Do#':0.25 Re':0.25 Do#':0.25 Si:0.25 La:0.25 Si:0.25 La:0.25 Sol#:0.25 Fa#:0.25 La:0.25 Sol#:0.25 Fa#:0.25 Mi:0.25 Fa#:0.25 Sol#:0.25 Mi:0.25"),
      D: line('Do#:0.25 Re#:0.25 Mi:0.25 Do#:0.25 Re#:0.25 Mi:0.25 Fa#:0.25 Re#:0.25 Do:0.25 Do#:0.25 Re#:0.25 Do:0.25 Do#'),
    } });
  // Turkish March V: 41–48. ölçüler, La majör.
  add({ id: 'turca5', title: 'Turkish March V', tempo: 80, meter: 2, pickup: 1, chords: ['A', 'E', 'D', 'F#m'], series: 'turca', part: 5, order: ['A', 'B', 'A', 'C'],
    phrases: {
      A: line('Mi:0.25 Re:0.25 Do#:0.25 Si,:0.25 La,:0.25 Si,:0.25 Do#:0.25 Re:0.25 Mi:0.25 Fa#:0.25 Sol#:0.25 La:0.25 La:0.25 Sol#:0.25 Fa#:0.25 Mi:0.25'),
      B: line('Mi:0.25 Re:0.25 Do#:0.25 Si,:0.25 La,:0.25 Si,:0.25 Do#:0.25 Re:0.25 Mi:0.25 Fa#:0.25 Sol#:0.25 La:0.25 Sib:0.5 Si:0.5'),
      C: line('Mi:0.25 Re:0.25 Do#:0.25 Si,:0.25 Do#:0.25 Mi:0.25 La,:0.25 Do#:0.25 Si,:0.25 Re:0.25 Sol#,:0.25 Si,:0.25 La,:2'),
    } });
  SONG.turca.series = 'turca'; SONG.turca.part = 1; SONG.ent.series = 'ent'; SONG.ent.part = 1;
  SONG.elise.series = 'elise'; SONG.elise.part = 1; SONG.minuet.series = 'minuet'; SONG.minuet.part = 1; SONG.mk.series = 'mk'; SONG.mk.part = 1;
  const fullOf = (id, keys) => keys.map(k => [id, k]);
  // Çok parçalı eserler: bütün parçalar bitince eserin tamamı çalar (full: [şarkı, cümle] sırası) ve çıkartması kazanılır
  const SERIES = {
    turca: { title: 'Turkish March', parts: ['turca', 'turca2', 'turca3', 'turca4', 'turca5'],
      full: [['turca', 'A'], ['turca', 'B'], ['turca', 'C'], ['turca2', 'A'], ['turca2', 'B'], ['turca2', 'C'],
             ['turca', 'A'], ['turca', 'B'], ['turca', 'C'], ['turca3', 'A'], ['turca3', 'B'], ['turca3', 'C'],
             ...fullOf('turca4', ['A', 'B', 'C', 'D']), ...fullOf('turca5', ['A', 'B', 'A', 'C'])] },
    ent: { title: 'The Entertainer', parts: ['ent', 'ent2', 'ent3'],
      full: [['ent', 'A'], ['ent', 'B'], ['ent2', 'X'], ['ent2', 'A'], ['ent', 'A'], ['ent', 'B'], ['ent2', 'B'], ['ent2', 'C'],
             ...fullOf('ent3', ['A', 'B', 'C', 'A', 'D', 'E'])] },
    elise: { title: 'Für Elise', parts: ['elise', 'fe2'],
      full: [...fullOf('elise', ['A', 'B', 'C', 'A', 'B', 'D']), ...fullOf('fe2', ['A', 'B']), ...fullOf('elise', ['A', 'B', 'C', 'A', 'B', 'D'])] },
    minuet: { title: 'Minuet in G', parts: ['minuet', 'minuet2'],
      full: [...fullOf('minuet', ['A', 'B', 'CD']), ...fullOf('minuet2', ['A', 'B', 'C', 'D'])] },
    mk: { title: 'In the Hall of the Mountain King', parts: ['mk', 'mk2'],
      full: [...fullOf('mk', ['A', 'B', 'C', 'D']), ...fullOf('mk2', ['A', 'B'])] },
    danube: { title: 'The Blue Danube', parts: ['danube1', 'danube2'],
      full: [...fullOf('danube1', ['A', 'B', 'C', 'D']), ...fullOf('danube2', ['A', 'B', 'C', 'D'])] },
    ave: { title: 'Ave Maria', parts: ['ave1', 'ave2'],
      full: [...fullOf('ave1', ['A', 'B', 'C', 'D']), ...fullOf('ave2', ['A', 'B', 'C', 'D', 'E', 'F', 'G'])] },
  };

  // Kulak Ustası (Golden Ear): yalnız kulak modunda, kulak yıldızıyla açılır (earStars). İlk nota ipucu yok,
  // 👂 Hear dokunuşu sınırlı (hears). Melodiler önceki şarkılardan; normal haritada görünmez (earOnly).
  add({ id: 'kulak', title: 'Golden Ear', tempo: 100, earOnly: true, order: ['A', 'B', 'C', 'D', 'E', 'F'],
    phrases: {
      A: SONG.star.phrases.A,
      B: cat(SONG.lamb.phrases.A, SONG.lamb.phrases.B),
      C: cat(SONG.fj.phrases.A, SONG.fj.phrases.B),
      D: cat(SONG.ode.phrases.A, SONG.ode.phrases.C),
      E: cat(SONG.jb.phrases.A, SONG.jb.phrases.D),
      F: cat(SONG.star.phrases.A, SONG.star.phrases.B, SONG.star.phrases.C),
    } });

  // Üretim tarifi kalıpları (2. parti): G9 orta, G10 büyük, GH kesişen yol / yedeksiz
  const G9 = (seed, o) => ({ rows: 9, cols: 9, turns: [4, 6], par: 4, decoys: 10, walls: 4, fixed: 1, fixedDecoys: 2, spread: 0.65, lead: [3, 8], seed, tries: 150000, ...o });
  const G10 = (seed, o) => ({ rows: 10, cols: 10, turns: [4, 7], par: 5, decoys: 12, walls: 5, fixed: 2, fixedDecoys: 3, spread: 0.75, lead: [2, 7], seed, tries: 150000, ...o });
  const GH = (seed, o) => ({ hard: true, cross: 0.6, rev: 0.1, minCross: 2, rows: 10, cols: 10, turns: [4, 7], par: 5, spare: 0, decoys: 8, walls: 3, fixed: 1, spread: 0.75, lead: [2, 6], seed, tries: 200000, pool: 15, ...o });

  // Ödül eşliğinin ölçüsü (bölümleri etkilemez). Verilmeyen şarkılar 4/4, ön vuruşsuz.
  //   meter: ölçüdeki vuruş (cümle birimiyle; Row 6/8 sekizlik, Für Elise 3/8 = 1.5 dörtlük)
  //   pickup: ilk güçlü vuruştan önceki ön vuruş · pick: cümleye özel ön vuruş
  //   rebar: ölçü her cümlenin başından yeniden kurulur (verideki esler kısaltıldığı için ızgara kayıyor)
  const METER = {
    row: { meter: 6 }, morning: { meter: 6, rebar: true }, ab: { rebar: true, pick: { C: 1 } }, mice: { rebar: true },
    saints: { pickup: 3, rebar: true, pick: { C: 3, D: 2 } }, sus: { pickup: 2 }, auld: { pickup: 1 },
    elise: { meter: 1.5, pickup: 0.5 }, lullaby: { meter: 3, pickup: 1, rebar: true }, grace: { meter: 3, pickup: 1 },
    clem: { meter: 3, pickup: 1, rebar: true }, minuet: { meter: 3 }, spring: { pickup: 1, rebar: true, pick: { B: 0, C: 0 } },
    green: { meter: 3, pickup: 1 }, ent: { meter: 2, pickup: 0.75 },
  };
  for (const [id, m] of Object.entries(METER)) Object.assign(SONG[id], m);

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
    lv.lastBeat = ph[ph.length - 1][1] * k;                // son notanın süresi (kare), uzun notayı tutmak için
    const h = o.solo ? null : o.harm || (s.harm && s.harm[o.phrase]);   // o.harm: yalnızca bu bölüme ait 2. ses; solo: tek top
    if (h) {                                              // iki top: parts[0] melodi, parts[1] 2. ses
      lv.parts = [
        { notes: lv.notes, beats: lv.beats, delay: 0, lastBeat: lv.lastBeat },
        { notes: h.line.map(x => x[0]), beats: h.line.slice(0, -1).map(x => x[1] * k), delay: h.delay * k, lastBeat: h.line[h.line.length - 1][1] * k },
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
    L({ id: 'moon-CD', song: 'moon', phrase: 'CD', title: 'Low Moon', isNew: true,
        intro: ['New: low notes! A comma means', 'one octave lower: A, and G, sound', 'deeper than A and G.', "(An apostrophe, like C', is higher.)"],
        gen: { rows: 7, cols: 7, turns: [3, 4], par: 3, decoys: 5, walls: 2, spread: 0.75, lead: [2, 5], seed: 203 } }),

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
    L({ id: 'fj-D', song: 'fj', phrase: 'DD', k: 2, title: 'Ding Dang Dong',
        intro: ['The bells ring low:', 'G, (with a comma) is below C.', 'C G, C-  C G, C-'],
        gen: { rows: 8, cols: 8, turns: [3, 4], par: 3, decoys: 6, walls: 2, fixed: 1, spread: 0.7, lead: [2, 6], seed: 404 } }),

    // ---- 5. Neşeye Övgü: uzun cümleler ----
    L({ id: 'ode-A', song: 'ode', phrase: 'A', k: 2, title: 'Joy', intro: ['Eight notes, one breath.'],
        gen: { rows: 8, cols: 8, turns: [4, 6], par: 4, decoys: 7, walls: 3, fixed: 1, spread: 0.8, lead: [2, 6], seed: 501 } }),
    L({ id: 'ode-B', song: 'ode', phrase: 'B', k: 2, title: 'Brotherhood', intro: ['E is long (3 squares),', 'then D comes right away (1 square).'],
        gen: { rows: 8, cols: 8, turns: [4, 5], par: 4, decoys: 7, walls: 3, fixed: 1, fixedDecoys: 1, spread: 0.8, lead: [2, 6], seed: 502 } }),
    L({ id: 'ode-C', song: 'ode', phrase: 'C', k: 2, title: 'March', intro: ['The last line.', 'Fixed mirrors both help and trick.'],
        gen: { rows: 8, cols: 8, turns: [4, 6], par: 4, decoys: 8, walls: 3, fixed: 1, fixedDecoys: 2, spread: 0.8, lead: [2, 6], seed: 503 } }),
    L({ id: 'ode-D', song: 'ode', phrase: 'D', k: 2, title: 'Joyful Bridge', intro: ['The middle part: fifteen notes,', 'quick E F pairs, down to low G,.'],
        gen: { rows: 9, cols: 9, turns: [4, 6], par: 4, decoys: 8, walls: 3, fixed: 1, fixedDecoys: 1, spread: 0.8, lead: [2, 6], seed: 504, tries: 80000 } }),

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
        intro: ['New: two balls! White plays the tune,', 'gold the harmony. Mirrors are shared.', 'Gold waits until white rolls over the', '🔘 button. You place it: tap 🔘 below.'],
        gen: { cross: 0.5, minShare: 1, turnsEach: [1, 2], rows: 7, cols: 7, turns: [3, 4], par: 3, decoys: 3, walls: 1, spread: 0.7, lead: [1, 3], seed: 811 } }),
    L({ id: 'i2', song: 'iki', phrase: 'B', title: 'Star Duet', intro: ['F F E E D D C', 'with A A G G F F E above.'],
        gen: { cross: 0.5, minShare: 1, turnsEach: [1, 3], rows: 7, cols: 7, turns: [3, 5], par: 4, decoys: 4, walls: 1, spread: 0.75, lead: [1, 4], seed: 812 } }),
    L({ id: 'i3', song: 'iki', phrase: 'C', title: 'Lamb and Shadow', intro: ['Both balls can cross the same square;', 'a mirror there turns them both.'],
        gen: { cross: 0.9, minShare: 2, turnsEach: [1, 3], rows: 8, cols: 8, turns: [3, 6], par: 4, tries: 150000, decoys: 4, walls: 2, spread: 0.75, lead: [1, 4], seed: 803 } }),
    L({ id: 'i4', song: 'iki', phrase: 'D', title: 'Joy Choir', isNew: true, intro: ['New note: B.', 'E E F G G F E D', 'with G G A B B A G G above.'],
        gen: { cross: 0.9, minShare: 2, turnsEach: [1, 4], rows: 8, cols: 8, turns: [4, 7], par: 5, tries: 150000, decoys: 5, walls: 2, fixed: 1, spread: 0.8, lead: [1, 4], seed: 814 } }),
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
    L({ id: 'ab-C', song: 'ab', phrase: 'C', title: 'Moo Moo', intro: ['G, G, C C C-  C C C-', 'The path crosses itself.'],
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
    L({ id: 'saints-C', song: 'saints', solo: true, k: 2, phrase: 'C', title: 'In That Number', intro: ['A solo, for a breather.', 'E E D C-- C E- G- G- F---'],
        gen: { hard: true, cross: 0.6, rev: 0.1, minCross: 2, rows: 10, cols: 10, turns: [4, 7], par: 5, spare: 0, decoys: 8, walls: 3, fixed: 1, spread: 0.8, lead: [2, 6], seed: 1303, tries: 150000, pool: 20 } }),
    L({ id: 'saints-D', song: 'saints', phrase: 'D', title: 'Saints Go Marching', intro: ['Last line, in two voices.', 'Long notes: lots of empty squares.'],
        gen: { cross: 0.9, minShare: 2, turnsEach: [1, 4], rows: 9, cols: 9, turns: [4, 7], par: 5, decoys: 6, walls: 2, fixed: 1, spread: 0.8, lead: [1, 4], seed: 1304, tries: 150000 } }),

    // ---- 14. Oh! Susanna: üstten üçlü armoni, kalabalık ızgara ----
    L({ id: 'sus-A', song: 'sus', solo: true, phrase: 'A', k: 2, title: 'Alabama', intro: ['C D E G G A G E', 'Learn the tune alone first.'],
        gen: { rows: 10, cols: 10, turns: [4, 7], par: 5, decoys: 12, walls: 5, fixed: 2, fixedDecoys: 3, spread: 0.85, lead: [2, 7], seed: 1401, tries: 80000 } }),
    L({ id: 'sus-B', song: 'sus', phrase: 'B', title: 'Banjo', intro: ['Gold sings a third above.', 'C D E E D C D-', 'with E F G G F E F- above.'],
        gen: { cross: 0.7, minShare: 1, turnsEach: [1, 3], rows: 9, cols: 9, turns: [3, 6], par: 5, decoys: 6, walls: 2, fixed: 1, spread: 0.75, lead: [1, 4], seed: 1422, tries: 200000 } }),
    L({ id: 'sus-C', song: 'sus', phrase: 'C', title: 'Two Banjos', intro: ['Same tune, new ending:', 'C D E E D D C-', 'with E F G G F F E- above.'],
        gen: { cross: 0.9, minShare: 2, turnsEach: [1, 4], rows: 9, cols: 9, turns: [4, 7], par: 5, decoys: 6, walls: 2, fixed: 1, spread: 0.8, lead: [1, 4], seed: 1413, tries: 150000 } }),
    L({ id: 'sus-D', song: 'sus', phrase: 'D', title: "Don't You Cry", intro: ['The chorus, in two voices.', 'Ten notes each, shared mirrors.'],
        gen: { cross: 0.9, minShare: 2, turnsEach: [2, 4], rows: 10, cols: 10, turns: [5, 8], par: 6, decoys: 8, walls: 3, fixed: 1, fixedDecoys: 1, spread: 0.8, lead: [1, 4], seed: 1414, tries: 200000 } }),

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
        gen: { cross: 0.9, minShare: 2, turnsEach: [2, 4], rows: 10, cols: 10, turns: [5, 8], par: 6, decoys: 8, walls: 3, fixed: 1, fixedDecoys: 1, spread: 0.8, lead: [1, 4], seed: 1814, tries: 250000 } }),

    // ======== TONLAR: 10 şarkı, farklı tonlar ========
    // ---- 19. Auld Lang Syne (Do majör) ----
    L({ id: 'als-1', song: 'auld', phrase: 'A', title: 'Old Friends', isNew: true,
        intro: ['A new chapter: songs in many keys.', 'G, C. C C E  D. C D E', 'Dotted notes: long-short.'],
        gen: { rows: 10, cols: 10, turns: [4, 7], par: 5, decoys: 12, walls: 5, fixed: 2, fixedDecoys: 3, spread: 0.8, lead: [2, 7], seed: 1901, tries: 100000 } }),
    L({ id: 'als-2', song: 'auld', phrase: 'CD', title: 'Days Gone By', intro: ['Fifteen notes in one breath.', 'The path crosses itself.'],
        gen: { hard: true, cross: 0.6, rev: 0.1, minCross: 2, rows: 10, cols: 10, turns: [4, 7], par: 5, spare: 0, decoys: 8, walls: 3, fixed: 1, spread: 0.75, lead: [2, 6], seed: 1902, tries: 150000, pool: 20 } }),
    L({ id: 'als-3', song: 'auld', phrase: 'B', title: 'Hand in Hand', harm: { line: line('Mi:2 Sol Do\' Do\':3'), delay: 0 },
        intro: ['Duet: gold sings above.', 'C C E G A  with  E G C\' C\''],
        gen: { cross: 0.5, minShare: 1, turnsEach: [1, 3], rows: 8, cols: 8, turns: [3, 5], par: 4, decoys: 6, walls: 2, spread: 0.7, lead: [1, 4], seed: 1903, tries: 120000 } }),

    // ---- 20. Brahms' Lullaby (Do majör, 3/4) ----
    L({ id: 'bl-1', song: 'lullaby', phrase: 'A', title: 'Good Night', intro: ['3/4 time: a gentle waltz.', "E E G-  E E G-  E G C' B A A G-"],
        gen: { rows: 10, cols: 10, turns: [4, 7], par: 5, decoys: 12, walls: 5, fixed: 2, fixedDecoys: 3, spread: 0.8, lead: [2, 7], seed: 2001, tries: 100000 } }),
    L({ id: 'bl-4', song: 'lullaby', phrase: 'B', title: 'Rock-a-bye', intro: ["D E F-  D E F-  D F B A G B C'-", 'The second line climbs to high C.'],
        gen: { rows: 10, cols: 10, turns: [4, 7], par: 5, decoys: 12, walls: 5, fixed: 2, fixedDecoys: 3, spread: 0.8, lead: [2, 7], seed: 2004, tries: 100000 } }),
    L({ id: 'bl-2', song: 'lullaby', phrase: 'C', title: 'Lay Thee Down', intro: ["C C C'-  A F G-  E C F G A G-", 'Big leaps: an octave up.'],
        gen: { hard: true, cross: 0.6, rev: 0.1, minCross: 2, rows: 10, cols: 10, turns: [4, 7], par: 5, spare: 0, decoys: 8, walls: 3, fixed: 1, spread: 0.75, lead: [2, 6], seed: 2002, tries: 150000, pool: 20 } }),
    L({ id: 'bl-3', song: 'lullaby', phrase: 'D', title: 'Sweet Dreams',
        harm: { line: line('La,:0.5 La,:0.5 La:2 Fa:0.5 Re:0.5 Mi:2 Do:0.5 La,:0.5 Re Do Si, Do:2'), delay: 0 },
        intro: ['Duet: gold sings a third below.', 'The tune settles home on C.'],
        gen: { cross: 0.9, minShare: 2, turnsEach: [2, 4], rows: 10, cols: 10, turns: [5, 8], par: 6, decoys: 8, walls: 3, fixed: 1, fixedDecoys: 1, spread: 0.8, lead: [1, 4], seed: 2003, tries: 200000 } }),

    // ---- 21. Amazing Grace (Do majör, 3/4) ----
    L({ id: 'ag-1', song: 'grace', phrase: 'A', title: 'Amazing Grace', intro: ['G, C- E C E- D C- A, G,-', 'Down to the low notes.'],
        gen: { rows: 10, cols: 10, turns: [4, 7], par: 5, decoys: 12, walls: 5, fixed: 2, fixedDecoys: 3, spread: 0.8, lead: [2, 7], seed: 2101, tries: 100000 } }),
    L({ id: 'ag-2', song: 'grace', phrase: 'C', title: 'Once Was Lost', intro: ['Eleven notes, fog-free,', 'but the path crosses itself.'],
        gen: { hard: true, cross: 0.6, rev: 0.1, minCross: 2, rows: 10, cols: 10, turns: [4, 7], par: 5, spare: 0, decoys: 8, walls: 3, fixed: 1, spread: 0.75, lead: [2, 6], seed: 2102, tries: 150000, pool: 20 } }),
    L({ id: 'ag-3', song: 'grace', phrase: 'B', title: 'Now I See',
        harm: { line: line('Si, Mi:2 Sol:0.5 Mi:0.5 Sol:2 Fa Si:3'), delay: 0 },
        intro: ['Duet: gold sings a third above.', 'G, C E C E D G', 'with B, E G E G F B.'],
        gen: { cross: 0.7, minShare: 1, turnsEach: [1, 3], rows: 9, cols: 9, turns: [3, 6], par: 5, decoys: 7, walls: 2, fixed: 1, spread: 0.75, lead: [1, 4], seed: 2103, tries: 150000 } }),
    L({ id: 'ag-4', song: 'grace', phrase: 'D', title: 'Was Blind', intro: ['The last line comes home:', 'G, C- E C E- D C--'],
        gen: { rows: 10, cols: 10, turns: [4, 7], par: 5, decoys: 12, walls: 5, fixed: 2, fixedDecoys: 3, spread: 0.8, lead: [2, 7], seed: 2104, tries: 100000 } }),

    // ---- 22. Yankee Doodle (Re majör) ----
    L({ id: 'yd-1', song: 'yankee', phrase: 'A', k: 2, title: 'New Key: D', isNew: true,
        intro: ['New key: D major!', 'Its F and C are sharp: F♯ and C♯.', 'D D E F♯ D F♯ E A,'],
        gen: { rows: 10, cols: 10, turns: [4, 7], par: 5, decoys: 12, walls: 5, fixed: 2, fixedDecoys: 3, spread: 0.8, lead: [2, 7], seed: 2201, tries: 100000 } }),
    L({ id: 'yd-2', song: 'yankee', phrase: 'CD', k: 2, title: 'Macaroni', intro: ['D D E F♯ G F♯ E D', 'C♯ A, B, C♯ D- D-'],
        gen: { hard: true, cross: 0.6, rev: 0.1, minCross: 2, rows: 10, cols: 10, turns: [4, 7], par: 5, spare: 0, decoys: 8, walls: 3, fixed: 1, spread: 0.75, lead: [2, 6], seed: 2202, tries: 150000, pool: 20 } }),
    L({ id: 'yd-3', song: 'yankee', phrase: 'B', title: 'Fife and Drum',
        harm: { line: line('Fa# Fa# Sol La Fa#:2 Mi:2'), delay: 0 },
        intro: ['Duet: the fife plays a third above.', 'D D E F♯ D- C♯-', 'with F♯ F♯ G A F♯- E-.'],
        gen: { cross: 0.7, minShare: 1, turnsEach: [1, 3], rows: 9, cols: 9, turns: [3, 6], par: 5, decoys: 7, walls: 2, fixed: 1, spread: 0.75, lead: [1, 4], seed: 2213, tries: 200000 } }),

    // ---- 23. Clementine (Fa majör, 3/4) ----
    L({ id: 'cl-1', song: 'clem', phrase: 'B', title: 'New Key: F', isNew: true,
        intro: ['New key: F major!', 'Its B is flat: B♭.', "F A C'- C' B♭ A G--"],
        gen: { rows: 10, cols: 10, turns: [4, 7], par: 5, decoys: 12, walls: 5, fixed: 2, fixedDecoys: 3, spread: 0.8, lead: [2, 7], seed: 2301, tries: 100000 } }),
    L({ id: 'cl-2', song: 'clem', phrase: 'CD', title: 'Forty-Niner', intro: ['G A B♭ B♭ A G A F', 'F A G- C E G F--'],
        gen: { hard: true, cross: 0.6, rev: 0.1, minCross: 2, rows: 10, cols: 10, turns: [4, 7], par: 5, spare: 0, decoys: 8, walls: 3, fixed: 1, spread: 0.75, lead: [2, 6], seed: 2302, tries: 150000, pool: 20 } }),
    L({ id: 'cl-3', song: 'clem', phrase: 'A', title: 'Oh My Darling',
        harm: { line: line("La:0.5 La:0.5 La Mi Do':0.5 Do':0.5 Do' La"), delay: 0 },
        intro: ['Duet: gold a third above.', "F F F C A A A F", "with A A A E C' C' C' A."],
        gen: { cross: 0.5, minShare: 1, turnsEach: [1, 3], rows: 8, cols: 8, turns: [3, 5], par: 4, decoys: 6, walls: 2, spread: 0.7, lead: [1, 4], seed: 2303, tries: 150000 } }),

    // ---- 24. Minuet in G (Sol majör, kalın oktav) ----
    L({ id: 'mg-1', song: 'minuet', phrase: 'A', title: 'New Key: G', isNew: true,
        intro: ['New key: G major! Its F is sharp.', 'D G, A, B, C D G, G,', 'Eighth notes climb up the scale.'],
        gen: { rows: 9, cols: 9, turns: [4, 6], par: 4, decoys: 10, walls: 4, fixed: 1, fixedDecoys: 2, spread: 0.6, lead: [3, 8], seed: 2401, tries: 150000 } }),
    L({ id: 'mg-2', song: 'minuet', phrase: 'CD', title: 'Courtly Steps', isNew: true,
        intro: ['New note: low F♯ (F♯,).', 'Sixteen notes, the path crosses itself.'],
        gen: { hard: true, cross: 0.6, rev: 0.1, minCross: 2, rows: 10, cols: 10, turns: [4, 7], par: 5, spare: 0, decoys: 8, walls: 3, fixed: 1, spread: 0.75, lead: [2, 6], seed: 2402, tries: 150000, pool: 20 } }),
    L({ id: 'mg-3', song: 'minuet', phrase: 'B', title: 'The Dance', harm: { line: line('Sol Mi:0.5 Fa#:0.5 Sol:0.5 La:0.5 Si Si, Si,'), delay: 0 },
        intro: ['Duet: gold plays a third above.', 'E C D E F♯ G G, G,', 'with G E F♯ G A B B, B,.'],
        gen: { cross: 0.7, minShare: 1, turnsEach: [1, 3], rows: 9, cols: 9, turns: [3, 6], par: 5, decoys: 7, walls: 2, fixed: 1, spread: 0.75, lead: [1, 4], seed: 2413, tries: 200000 } }),

    // ---- 25. Eine kleine Nachtmusik (Sol majör, kanon) ----
    L({ id: 'nk-1', song: 'nacht', phrase: 'A', title: 'Little Night Music', intro: ["G- D G- D G D G B D'-", 'Only chord notes: G, B, D.'],
        gen: { rows: 9, cols: 9, turns: [4, 6], par: 4, decoys: 10, walls: 4, fixed: 1, fixedDecoys: 2, spread: 0.6, lead: [3, 8], seed: 2501, tries: 150000 } }),
    L({ id: 'nk-2', song: 'nacht', phrase: 'B', title: 'Echo', harm: { line: SONG.nacht.phrases.B, delay: 2 },
        intro: ['Canon: gold follows 2 beats behind.', "C'- A C'- A C' A F♯ A D-"],
        gen: { cross: 0.7, minShare: 1, turnsEach: [1, 3], rows: 9, cols: 9, turns: [3, 6], par: 5, decoys: 7, walls: 2, fixed: 1, spread: 0.75, lead: [1, 4], seed: 2512, tries: 150000 } }),
    L({ id: 'nk-3', song: 'nacht', phrase: 'AB', title: 'Serenade', isNew: true, harm: { line: SONG.nacht.phrases.AB, delay: 1 },
        intro: ['A tight canon: just 1 beat behind.', 'Eighteen notes each!'],
        gen: { cross: 0.9, minShare: 1, turnsEach: [1, 4], rows: 10, cols: 10, turns: [4, 8], par: 6, decoys: 7, walls: 3, fixed: 1, fixedDecoys: 1, spread: 0.75, lead: [1, 5], seed: 2523, tries: 400000 } }),

    // ---- 26. Spring (Mi majör) ----
    L({ id: 'sp-1', song: 'spring', phrase: 'A', title: 'New Key: E', isNew: true,
        intro: ['New key: E major! Four sharps:', 'F♯ C♯ G♯ D♯.', 'E G♯ G♯ G♯ F♯ E B- B A'],
        gen: { rows: 9, cols: 9, turns: [4, 6], par: 4, decoys: 10, walls: 4, fixed: 1, fixedDecoys: 2, spread: 0.6, lead: [3, 8], seed: 2601, tries: 150000 } }),
    L({ id: 'sp-2', song: 'spring', phrase: 'B', title: 'Birdsong', intro: ['G♯ G♯ G♯ F♯ E B- B A', 'Sixteenths at the end: fly!'],
        gen: { rows: 9, cols: 9, turns: [4, 6], par: 4, decoys: 10, walls: 4, fixed: 1, fixedDecoys: 2, spread: 0.6, lead: [3, 8], seed: 2602, tries: 150000 } }),
    L({ id: 'sp-3', song: 'spring', phrase: 'C', title: 'Spring Breeze', harm: { line: line('Mi Fa# Sol# Fa# Mi Re#:2'), delay: 0 },
        intro: ['Duet: gold a third below.', 'G♯ A B A G♯ F♯', 'with E F♯ G♯ F♯ E D♯.'],
        gen: { cross: 0.5, minShare: 1, turnsEach: [1, 3], rows: 8, cols: 8, turns: [3, 5], par: 4, decoys: 6, walls: 2, spread: 0.7, lead: [1, 4], seed: 2603, tries: 150000 } }),

    // ---- 27. Greensleeves (La minör) ----
    L({ id: 'gs-1', song: 'green', phrase: 'A', title: 'Greensleeves', isNew: true,
        intro: ['A minor, and a new note:', "high F (F'). A C'- D' E' F' E' D'- B"],
        gen: { rows: 10, cols: 10, turns: [4, 7], par: 5, decoys: 12, walls: 5, fixed: 2, fixedDecoys: 3, spread: 0.8, lead: [2, 7], seed: 2701, tries: 100000 } }),
    L({ id: 'gs-2', song: 'green', phrase: 'B', title: 'Lady Green', intro: ['G natural going up,', 'G♯ coming home. Eleven notes.'],
        gen: { hard: true, cross: 0.6, rev: 0.1, minCross: 2, rows: 10, cols: 10, turns: [4, 7], par: 5, spare: 0, decoys: 8, walls: 3, fixed: 1, spread: 0.75, lead: [2, 6], seed: 2702, tries: 150000, pool: 20 } }),
    L({ id: 'gs-3', song: 'green', phrase: 'C', title: 'Lute Duet', harm: { line: line('Mi:1.5 Fa:0.5 Sol La:1.5 Sol:0.5 Fa Mi Re Mi Do:3'), delay: 0 },
        intro: ['The last line, with a lute part', 'a third below the tune.', "G A B C' B A G♯ F♯ G♯ A"],
        gen: { cross: 0.7, minShare: 1, turnsEach: [1, 3], rows: 9, cols: 9, turns: [3, 6], par: 5, decoys: 7, walls: 2, fixed: 1, spread: 0.75, lead: [1, 4], seed: 2713, tries: 200000 } }),

    // ---- 28. The Entertainer (kromatik, senkop) ----
    L({ id: 'en-1', song: 'ent', phrase: 'A', title: 'Ragtime', isNew: true,
        intro: ['Ragtime! Chromatic notes:', 'D D♯ E  C\' E C\' E C\'', 'Off-beat notes: syncopation.'],
        gen: { rows: 9, cols: 9, turns: [4, 6], par: 4, decoys: 10, walls: 4, fixed: 1, fixedDecoys: 2, spread: 0.6, lead: [3, 8], seed: 2801, tries: 150000 } }),
    L({ id: 'en-2', song: 'ent', phrase: 'B', title: 'Piano Roll', intro: ["C' D' D♯' E' C' D' E' B D' C'", 'Ten fast notes, high up.'],
        gen: { rows: 9, cols: 9, turns: [4, 6], par: 4, decoys: 10, walls: 4, fixed: 1, fixedDecoys: 2, spread: 0.6, lead: [3, 8], seed: 2802, tries: 150000 } }),
    L({ id: 'en-3', song: 'ent', phrase: 'AB', title: 'The Entertainer', intro: ['The whole theme!', 'Eighteen notes, no spares.'],
        gen: { hard: true, cross: 0.6, rev: 0.1, minCross: 2, rows: 10, cols: 10, turns: [4, 7], par: 5, spare: 0, decoys: 8, walls: 3, fixed: 1, spread: 0.75, lead: [2, 6], seed: 2803, tries: 200000, pool: 15 } }),

    // ---- 29. Prizma: tek top ikiye ayrılır (prism: altın top prizmada doğar, giriş vuruşu yola bağlı) ----
    L({ id: 'pr-1', song: 'prizma', phrase: 'A', title: 'Split', isNew: true,
        intro: ['New: the prism! The white ball', 'splits in two as it passes through:', 'white rolls straight on, gold turns', "off along the prism's slant."],
        gen: { prism: true, prismGap: [1, 3], cross: 0.5, minShare: 0, turnsEach: [1, 2], rows: 7, cols: 7, turns: [2, 4], par: 3, decoys: 3, walls: 1, spread: 0.7, lead: [1, 3], seed: 2901 } }),
    L({ id: 'pr-2', song: 'prizma', phrase: 'B', title: 'Rainbow', isNew: true,
        intro: ['Gold joins on the 3rd note.', 'The split decides when it starts:', 'route white so the prism comes', 'at just the right moment.'],
        gen: { prism: true, prismGap: [1, 4], cross: 0.5, minShare: 1, turnsEach: [1, 3], rows: 7, cols: 7, turns: [3, 5], par: 4, decoys: 4, walls: 1, spread: 0.75, lead: [1, 4], seed: 2902, tries: 80000 } }),
    L({ id: 'pr-3', song: 'prizma', phrase: 'C', title: 'Prism Round', isNew: true,
        intro: ['A round from one ball!', 'Gold sings Three Blind Mice', 'again, one line (4 beats) behind.'],
        gen: { prism: true, prismGap: [1, 5], cross: 0.6, minShare: 1, turnsEach: [1, 3], rows: 8, cols: 8, turns: [3, 6], par: 4, decoys: 5, walls: 2, spread: 0.75, lead: [1, 4], seed: 2903, tries: 100000 } }),
    L({ id: 'pr-4', song: 'prizma', phrase: 'D', title: 'Joyful Light', intro: ['Ode to Joy, harmony from the', 'third note. A fixed mirror helps,', 'or tricks.'],
        gen: { prism: true, prismGap: [1, 4], cross: 0.7, minShare: 1, turnsEach: [1, 3], rows: 8, cols: 8, turns: [4, 6], par: 5, decoys: 5, walls: 2, fixed: 1, spread: 0.75, lead: [1, 4], seed: 2904, tries: 120000 } }),
    L({ id: 'pr-5', song: 'prizma', phrase: 'E', title: 'Spectrum', intro: ['Finale: Are You Sleeping as a round.', 'Gold enters 8 beats after white.'],
        gen: { prism: true, prismGap: [1, 14], cross: 0.7, minShare: 1, turnsEach: [2, 4], rows: 9, cols: 9, turns: [4, 7], par: 5, decoys: 6, walls: 2, fixed: 1, spread: 0.8, lead: [1, 4], seed: 2905, tries: 150000 } }),

    // ---- 30. Sakura (beş notalı dizi) ----
    L({ id: 'sak-1', song: 'sakura', phrase: 'B', title: 'Sakura', isNew: true,
        intro: ['A Japanese folk song.', "Its scale has five notes: A B C' E F.", "A B C' B A B-A F"],
        gen: { rows: 9, cols: 9, turns: [4, 6], par: 4, decoys: 10, walls: 4, fixed: 1, fixedDecoys: 2, spread: 0.6, lead: [3, 8], seed: 3001, tries: 150000 } }),
    L({ id: 'sak-2', song: 'sakura', phrase: 'C', title: 'Spring Mist', intro: ['E C E F E E-C B,', 'Ends on a low B.'],
        gen: { rows: 9, cols: 9, turns: [4, 6], par: 5, decoys: 10, walls: 4, fixed: 1, fixedDecoys: 2, spread: 0.65, lead: [3, 8], seed: 3002, tries: 150000 } }),
    L({ id: 'sak-3', song: 'sakura', phrase: 'AB', title: 'Hanami', intro: ['Two lines in one breath.', 'Paths cross, no spare mirrors.'],
        gen: { hard: true, cross: 0.6, rev: 0.1, minCross: 2, rows: 10, cols: 10, turns: [4, 7], par: 5, spare: 0, decoys: 8, walls: 3, fixed: 1, spread: 0.75, lead: [2, 6], seed: 3003, tries: 150000, pool: 20 } }),
    L({ id: 'sak-4', song: 'sakura', phrase: 'AD', title: 'Full Bloom', intro: ['Sakura, sakura, hana zakari:', 'the last line ends on a long E.'],
        gen: { rows: 10, cols: 10, turns: [4, 7], par: 5, decoys: 12, walls: 5, fixed: 2, fixedDecoys: 3, spread: 0.75, lead: [2, 7], seed: 3004, tries: 150000 } }),

    // ---- 31. We Wish You a Merry Christmas (3/4) ----
    // ---- Wedding March ----
    L({ id: 'wed-1', song: 'wedding', phrase: 'A', title: 'Here Comes the Bride', isNew: true, intro: ['Mendelssohn\'s Wedding March.', "C'- B. F♯ A G F D", 'Dotted notes: long-short.'], gen: G9(6011, { spread: 0.7 }) }),
    L({ id: 'wed-2', song: 'wedding', phrase: 'B', title: 'The Vows', intro: ['C- D G,. D E-- C E G', 'A quick sixteenth after a dot.'], gen: G10(6012) }),
    L({ id: 'wed-3', song: 'wedding', phrase: 'C', title: 'Just Married', intro: ['The happy ending:', 'C- E D. E D- C--'], gen: G10(6013) }),
    L({ id: 'wish-1', song: 'wish', phrase: 'A', title: 'Merry Christmas', isNew: true,
        intro: ['Waltz time: 3 beats a bar.', "G C' C'-D'-C'-B A A", 'Four quick notes in the middle.'],
        gen: { rows: 9, cols: 9, turns: [4, 6], par: 4, decoys: 10, walls: 4, fixed: 1, fixedDecoys: 2, spread: 0.65, lead: [3, 8], seed: 3101, tries: 150000 } }),
    L({ id: 'wish-2', song: 'wish', phrase: 'B', title: 'Good Tidings', intro: ["A D' D'-E'-D'-C' B G", 'One step higher.'],
        gen: { rows: 9, cols: 9, turns: [4, 6], par: 5, decoys: 10, walls: 4, fixed: 1, fixedDecoys: 2, spread: 0.65, lead: [3, 8], seed: 3102, tries: 150000 } }),
    L({ id: 'wish-3', song: 'wish', phrase: 'C', title: 'Figgy Pudding', intro: ["G E' E'-F'-E'-D' C' A", 'Up to the high F.'],
        gen: { rows: 10, cols: 10, turns: [4, 7], par: 5, decoys: 12, walls: 5, fixed: 2, fixedDecoys: 3, spread: 0.75, lead: [2, 7], seed: 3103, tries: 150000 } }),
    L({ id: 'wish-4', song: 'wish', phrase: 'CD', title: 'Happy New Year', intro: ['The whole ending, fourteen notes.', 'Crossing paths, no spares.'],
        gen: { hard: true, cross: 0.6, rev: 0.1, minCross: 2, rows: 10, cols: 10, turns: [4, 7], par: 5, spare: 0, decoys: 8, walls: 3, fixed: 1, spread: 0.75, lead: [2, 6], seed: 3104, tries: 200000, pool: 15 } }),

    // ---- 32. Silent Night (6/8, uzun notalar; prizmalı alto) ----
    L({ id: 'sil-1', song: 'silent', phrase: 'AA', title: 'Silent Night', isNew: true,
        intro: ['Slow and long: each square', 'is an eighth note.', 'G- A G- E----- (twice)'],
        gen: { rows: 9, cols: 9, turns: [4, 6], par: 4, decoys: 9, walls: 4, fixed: 1, fixedDecoys: 2, spread: 0.7, lead: [2, 6], seed: 3201, tries: 150000 } }),
    L({ id: 'sil-2', song: 'silent', phrase: 'BC', title: 'All Is Calm', intro: ["D'-- D' B----- · C'-- C' G-----", 'Long gaps: room for many turns.'],
        gen: { rows: 9, cols: 9, turns: [5, 7], par: 5, decoys: 9, walls: 4, fixed: 1, fixedDecoys: 2, spread: 0.75, lead: [2, 6], seed: 3202, tries: 150000 } }),
    L({ id: 'sil-3', song: 'silent', phrase: 'DA', title: 'Holy Night', harm: { line: line('Fa:2 La:3 Sol Fa:2 Mi:3 Fa Mi:2 Do:6'), delay: 4 },
        intro: ['Prism duet: gold sings the alto,', 'a third below, from the 2nd note.'],
        gen: { prism: true, prismGap: [1, 6], cross: 0.6, minShare: 1, turnsEach: [1, 3], rows: 9, cols: 9, turns: [4, 6], par: 5, decoys: 7, walls: 2, fixed: 1, spread: 0.75, lead: [1, 4], seed: 3203, tries: 150000 } }),
    L({ id: 'sil-4', song: 'silent', phrase: 'FGH', title: 'Heavenly Peace', intro: ['The last lines, fourteen notes.', 'Sleep in heavenly peace.'],
        gen: { rows: 10, cols: 10, turns: [5, 8], par: 6, decoys: 12, walls: 5, fixed: 2, fixedDecoys: 3, spread: 0.8, lead: [2, 6], seed: 3204, tries: 150000 } }),

    // ---- 33. Turkish March (on altılıklar, kalın Sol#) ----
    L({ id: 'tur-1', song: 'turca', phrase: 'AB', title: 'Turkish March', isNew: true,
        intro: ['Mozart! New note: low G♯ (G♯,).', 'B, A, G♯, A, C · D C B, C E', 'Sixteenths: notes side by side.'],
        gen: { rows: 9, cols: 9, turns: [4, 6], par: 4, decoys: 10, walls: 4, fixed: 1, fixedDecoys: 2, spread: 0.6, lead: [3, 8], seed: 3301, tries: 150000 } }),
    L({ id: 'tur-2', song: 'turca', phrase: 'C', title: 'Janissary', intro: ['Thirteen notes in a rush:', 'F E D♯ E B A G♯ A B A G♯ A C\''],
        gen: { rows: 9, cols: 9, turns: [4, 6], par: 4, decoys: 10, walls: 4, fixed: 1, fixedDecoys: 2, spread: 0.6, lead: [3, 8], seed: 3302, tries: 150000 } }),
    L({ id: 'tur-3', song: 'turca', phrase: 'ABC', title: 'Rondo', intro: ['The whole opening!', 'Twenty-three notes, no spares.'],
        gen: { hard: true, cross: 0.6, rev: 0.1, minCross: 2, rows: 10, cols: 10, turns: [4, 7], par: 5, spare: 0, decoys: 8, walls: 3, fixed: 1, spread: 0.75, lead: [2, 6], seed: 3303, tries: 200000, pool: 15 } }),

    // ---- 34. Canon in D (final: prizmayla gerçek kanon) ----
    L({ id: 'can-1', song: 'canon', phrase: 'A', k: 2, title: 'Canon', isNew: true,
        intro: ['Pachelbel, in D major.', 'F♯ E D C♯ B, A, B, C♯', 'Every note fits the same bass loop.'],
        gen: { rows: 9, cols: 9, turns: [4, 6], par: 4, decoys: 10, walls: 4, fixed: 1, fixedDecoys: 2, spread: 0.7, lead: [2, 6], seed: 3401, tries: 150000 } }),
    L({ id: 'can-2', song: 'canon', phrase: 'B', solo: true, title: 'Variation', intro: ['Sixteen eighth notes,', 'D F♯ A G F♯ D F♯ E …'],
        gen: { rows: 10, cols: 10, turns: [4, 7], par: 5, decoys: 12, walls: 5, fixed: 2, fixedDecoys: 3, spread: 0.75, lead: [2, 7], seed: 3402, tries: 150000 } }),
    L({ id: 'can-3', song: 'canon', phrase: 'AB', title: 'Canon in D', harm: { line: SONG.canon.phrases.A, delay: 8 },
        intro: ['Finale: a true canon from one ball.', 'Gold enters 2 bars behind white:', 'theme against variation.'],
        gen: { prism: true, prismGap: [1, 16], cross: 0.7, minShare: 1, turnsEach: [2, 4], rows: 10, cols: 10, turns: [4, 7], par: 5, decoys: 8, walls: 3, fixed: 1, spread: 0.8, lead: [1, 4], seed: 3403, tries: 150000 } }),

    // ---- 35. This Old Man ----
    L({ id: 'om-1', song: 'oldman', phrase: 'AB', title: 'This Old Man', isNew: true, intro: ['A counting song.', 'G E G-  G E G-', 'A G F E D E F'], gen: G9(3501) }),
    L({ id: 'om-2', song: 'oldman', phrase: 'C', title: 'Knick-Knack', intro: ['Paddy-whack: four quick C\'s,', 'then up the scale to G.'], gen: G9(3502, { par: 5 }) }),
    L({ id: 'om-3', song: 'oldman', phrase: 'D', title: 'Rolling Home', intro: ['This old man came rolling home:', 'G D D F E D C-'], gen: G9(3504, { par: 5 }) }),

    // ---- 36. Alouette ----
    // ---- Für Elise II ----
    L({ id: 'fe2-1', song: 'fe2', phrase: 'A', title: 'Elise Sings', isNew: true, intro: ['Für Elise, part II.', "B C' D' E'- G F' E' D'-", 'The tune climbs, then falls.'], gen: G9(6101, { spread: 0.7 }) }),
    L({ id: 'fe2-2', song: 'fe2', phrase: 'B', title: 'Falling Leaves', intro: ["F E' D' C'- E D' C' B-", 'One step lower each time.'], gen: G9(6102, { par: 5 }) }),
    L({ id: 'fe2-3', song: 'fe2', phrase: 'AB', title: 'Elise Dreams', intro: ['Both lines, sixteen notes.', 'Crossing paths, no spares.'], gen: GH(6103) }),
    L({ id: 'al-1', song: 'alouette', phrase: 'A', title: 'Alouette', isNew: true, intro: ['A French-Canadian song.', "C- D E E · D C D E C G,", 'Ends on a low G.'], gen: G9(3601) }),
    L({ id: 'al-2', song: 'alouette', phrase: 'AB', title: 'Gentille', intro: ['The whole chorus, twice round.', 'Twenty notes, no spares.'], gen: GH(3602) }),

    // ---- 37. Itsy Bitsy Spider (6/8) ----
    L({ id: 'its-1', song: 'spider', phrase: 'A', title: 'Itsy Bitsy', isNew: true, intro: ['Each square is an eighth note.', 'G C- C C- D E-- E- E', 'Climb up the water spout!'], gen: G9(3701, { spread: 0.7 }) }),
    L({ id: 'its-2', song: 'spider', phrase: 'B', title: 'Down Came the Rain', intro: ['E-- E- F G-----', 'Long G: room to turn.'], gen: G9(3702, { turns: [5, 7], par: 5, spread: 0.75 }) }),
    L({ id: 'its-3', song: 'spider', phrase: 'CD', title: 'Out Came the Sun', intro: ['Sun comes out, spider climbs again.', 'Crossing paths, no spares.'], gen: GH(3703) }),

    // ---- 38. Michael Row the Boat ----
    L({ id: 'mr-1', song: 'michael', phrase: 'AB', title: 'Michael Row', isNew: true, intro: ['C E G- E G A G-', 'Hallelujah: E G A- G---'], gen: G9(3801) }),
    L({ id: 'mr-2', song: 'michael', phrase: 'CD', title: 'Hallelujah', intro: ['E G G- E F E D-', 'C D E- D- C---'], gen: G9(3802, { par: 5 }) }),
    L({ id: 'mr-3', song: 'michael', phrase: 'ABCD', title: 'Ashore', intro: ['The whole song in one go.', 'Twenty-three notes, two lines.'], gen: G10(3808, { turns: [5, 8], par: 6 }) }),

    // ---- 39. Happy Birthday (3/4) ----
    // ---- The Blue Danube I ----
    L({ id: 'bd1-1', song: 'danube1', phrase: 'A', k: 2, title: 'Blue Danube', isNew: true, intro: ['A Viennese waltz: ONE-two-three.', "G, G, B, D D- D' D'- B B-", "New note: high G (G')."], gen: G9(6201, { spread: 0.7 }) }),
    L({ id: 'bd1-2', song: 'danube1', phrase: 'B', k: 2, title: 'River Waves', intro: ["G, G, B, D D- D' D'- C' C'-", 'Same start, new ending.'], gen: G9(6202, { par: 5 }) }),
    L({ id: 'bd1-3', song: 'danube1', phrase: 'C', k: 2, title: 'Ballroom', intro: ["F♯, F♯, A, E E- E' E'- C' C'-", 'One step up.'], gen: G10(6203) }),
    L({ id: 'bd1-4', song: 'danube1', phrase: 'D', k: 2, title: 'Spin', intro: ["F♯, F♯, A, E E- E' E'- B B-", 'Back down to B.'], gen: G10(6204) }),
    L({ id: 'hb-1', song: 'birthday', phrase: 'AB', title: 'Happy Birthday', isNew: true, intro: ['Waltz time, in G major (F♯).', 'D D E D G F♯-', 'D D E D A G-'], gen: G9(3901) }),
    L({ id: 'hb-2', song: 'birthday', phrase: 'CD', title: 'Dear Friend', intro: ["D D D' B G F♯ E-", "C' C' B G A G-"], gen: G9(3902, { par: 5, fixed: 2 }) }),
    L({ id: 'hb-3', song: 'birthday', phrase: 'ABCD', title: 'Many Happy Returns', intro: ['The whole song!', 'Twenty-five notes, no spares.'], gen: GH(3903, { tries: 250000 }) }),

    // ---- 40. Camptown Races ----
    L({ id: 'ct-1', song: 'camptown', phrase: 'A', title: 'Camptown Races', isNew: true, intro: ['Quick notes sit side by side.', 'G G E G A G E-', 'Doo-dah, doo-dah!'], gen: G9(4001) }),
    L({ id: 'ct-2', song: 'camptown', phrase: 'B', title: 'Five Miles Long', intro: ['G G E G A G E- D-', 'Oh, doo-dah day!'], gen: G9(4002, { par: 5 }) }),
    L({ id: 'ct-3', song: 'camptown', phrase: 'C', title: 'Run All Night', intro: ["The chorus: up to a long C'.", "C C E G C'---  A A C' A G---"], gen: G10(4003) }),

    // ---- 41. Deck the Halls ----
    // ---- The Entertainer II (A bölümünün devamı) ----
    L({ id: 'e2-1', song: 'ent2', phrase: 'A', title: 'Ragtime Returns', isNew: true, intro: ['The Entertainer goes on!', "A G F♯ A C' E'- D' C' A D'"], gen: G9(4051, { spread: 0.6, lead: [3, 8] }) }),
    L({ id: 'e2-2', song: 'ent2', phrase: 'B', title: 'Honky-Tonk', intro: ["C' D' E' C' D' E'- (and again)", 'Thirteen fast notes, high up.'], gen: G10(4052) }),
    L({ id: 'e2-3', song: 'ent2', phrase: 'C', title: 'Big Finish', intro: ["C' D' C' E' C' D' E'- B D'- C'", 'The end of the strain. Finish both', 'parts for the whole piece!'], gen: G10(4053) }),
    // ---- Mountain King II ----
    L({ id: 'mk2-1', song: 'mk2', phrase: 'A', title: 'Higher Hall', isNew: true, intro: ['Mountain King, part II:', 'the trolls climb higher.', 'E F♯ G♯ A B G♯ B-'], gen: G10(6301) }),
    L({ id: 'mk2-2', song: 'mk2', phrase: 'B', title: 'Troll Chase', intro: ["E F♯ G♯ A B G♯ B- C' G♯ C'- B--", 'Ends on a long B.'], gen: G10(6302) }),
    L({ id: 'mk2-3', song: 'mk2', phrase: 'AB', title: 'Trolls Everywhere', intro: ['Both lines, twenty-five notes.', 'Crossing paths, no spares.'], gen: GH(6303, { tries: 300000 }) }),
    L({ id: 'dk-1', song: 'deck', phrase: 'A', title: 'Deck the Halls', isNew: true, intro: ['A Welsh carol.', 'G- F E D C D E C'], gen: G9(4101) }),
    L({ id: 'dk-2', song: 'deck', phrase: 'B', title: 'Fa La La', intro: ['Fa la la la la, la la la la:', 'D E F D E- D C B, C-'], gen: G9(4102, { par: 5 }) }),
    L({ id: 'dk-3', song: 'deck', phrase: 'CD', title: 'Gay Apparel', intro: ['Up the scale with F♯', "all the way to C'."], gen: G10(4103) }),

    // ---- 42. Joy to the World ----
    L({ id: 'joy-1', song: 'joy', phrase: 'A', title: 'Joy to the World', isNew: true, intro: ['Each square is an eighth note.', "Down the whole scale: C' to C."], gen: G9(4201, { spread: 0.75 }) }),
    L({ id: 'joy-2', song: 'joy', phrase: 'BC', title: 'Heaven and Nature', intro: ["Climb up to C', then", 'come back down again.'], gen: G10(4202) }),

    // ---- 43. La Cucaracha ----
    L({ id: 'cuc-1', song: 'cucaracha', phrase: 'AB', title: 'La Cucaracha', isNew: true, intro: ['A Mexican folk song in F.', 'C C C F- A-  (twice)', 'F F E E D D C'], gen: G10(4301) }),
    L({ id: 'cuc-2', song: 'cucaracha', phrase: 'CD', title: 'Caminar', intro: ['C C C E- G- (twice)', "C' D' C' B♭ A G F"], gen: G10(4302, { fixed: 3 }) }),

    // ---- 44. Drunken Sailor ----
    // ---- Turkish March II (5–16. ölçüler) ----
    L({ id: 't2-1', song: 'turca2', phrase: 'A', title: 'March On', isNew: true, intro: ['Turkish March, part II.', "A C' B A G A B A G A B A G F♯ E-", 'Eighth notes: one square apart.'], gen: G9(4351, { spread: 0.7 }) }),
    L({ id: 't2-2', song: 'turca2', phrase: 'B', title: 'Cymbals', intro: ['E F G G A G F E D G,', 'Nineteen notes, sixteenths again.'], gen: G10(4352) }),
    L({ id: 't2-3', song: 'turca2', phrase: 'C', title: 'Janissary Band', isNew: true, intro: ['New note: low E (E,).', 'C D E E F E D C B, E, …'], gen: G10(4353) }),
    // ---- Minuet in G II ----
    L({ id: 'mg2-1', song: 'minuet2', phrase: 'A', title: 'Second Dance', isNew: true, intro: ['Minuet in G, part II.', 'B G A B G  A D E F♯ D …', 'Sixteen notes.'], gen: G10(6401) }),
    L({ id: 'mg2-2', song: 'minuet2', phrase: 'B', title: 'Up to D', intro: ['A, B, C♯ D E F♯ G F♯ E F♯ A, C♯ D--', 'Climb, then home to D.'], gen: G10(6402) }),
    L({ id: 'mg2-3', song: 'minuet2', phrase: 'C', title: 'Curtsy', intro: ['D G, F♯, G,  E G, F♯, G, …', 'Back down to the low notes.'], gen: G10(6403) }),
    L({ id: 'mg2-4', song: 'minuet2', phrase: 'D', title: 'Last Bow', isNew: true, intro: ['New note: low D (D,).', 'D, E, F♯, G, A, B, C B, A, …', 'Finish both parts for the whole minuet!'], gen: GH(6404) }),
    L({ id: 'ds-1', song: 'sailor', phrase: 'A', title: 'Drunken Sailor', isNew: true, intro: ['A sea shanty.', 'Seven A\'s, then A D F A.', 'Bounce or go straight?'], gen: G9(4401, { bounce: true }) }),
    L({ id: 'ds-2', song: 'sailor', phrase: 'CD', title: 'Early Morning', intro: ["A A A A A A A B C' D'", "C' A G E D- D-"], gen: G10(4402) }),
    L({ id: 'ds-3', song: 'sailor', phrase: 'B', title: 'Way Hay', intro: ['Way hay and up she rises:', "seven G's, then G C E G.", 'Crossing paths, no spares.'], gen: GH(4413) }),

    // ---- 45. Scarborough Fair (3/4) ----
    L({ id: 'sc-1', song: 'scarborough', phrase: 'A', title: 'Scarborough Fair', isNew: true, intro: ['An old English ballad.', 'D- D A- A E F E D--'], gen: G9(4501, { spread: 0.7 }) }),
    L({ id: 'sc-2', song: 'scarborough', phrase: 'B', title: 'Parsley, Sage', intro: ["A C'- D'- C' A B G A--", 'Up high, then back to A.'], gen: G9(4502, { par: 5 }) }),
    L({ id: 'sc-3', song: 'scarborough', phrase: 'BD', title: 'True Love', intro: ['Herbs, then the last line', 'all the way down to D.'], gen: G10(4503) }),

    // ---- 46. Goin' Home (Dvořák; prizmalı armoni) ----
    L({ id: 'gh-1', song: 'goinhome', phrase: 'A', k: 2, title: "Goin' Home", isNew: true, intro: ['Dvořák, New World Symphony.', 'Only five notes: C D E G A.', 'E- G G- E- D C-'], gen: G10(4601) }),
    L({ id: 'gh-2', song: 'goinhome', phrase: 'B', k: 2, title: 'Still Day', intro: ['Same start, a new ending:', 'D E D- C C---'], gen: G10(4602) }),
    L({ id: 'gh-3', song: 'goinhome', phrase: 'B', title: 'Largo', harm: { line: line('Mi:2 Do:1.5 Si,:0.5 La,:2 Si, Do Si,:1.5 Do:0.5 Mi:4'), delay: 2 },
        intro: ['Prism duet: gold sings', 'a third below, from the 3rd note.'],
        gen: { prism: true, prismGap: [1, 6], cross: 0.6, minShare: 1, turnsEach: [1, 3], rows: 9, cols: 9, turns: [4, 6], par: 5, decoys: 7, walls: 2, fixed: 1, spread: 0.75, lead: [1, 4], seed: 4603, tries: 150000 } }),

    // ---- 47. Swan Lake ----
    // ---- Ave Maria I ----
    L({ id: 'av1-1', song: 'ave1', phrase: 'A', title: 'Ave Maria', isNew: true, intro: ["Gounod's Ave Maria: long, slow notes.", "A---- B♭--- C'-- G A-", 'Lots of room for turns.'], gen: G10(6501, { turns: [5, 8] }) }),
    L({ id: 'av1-2', song: 'ave1', phrase: 'B', title: 'Gratia Plena', intro: ["A- D'- D' D E F G. A G-", 'Quick notes after long ones.'], gen: G10(6502) }),
    L({ id: 'av1-3', song: 'ave1', phrase: 'C', title: 'Dominus Tecum', intro: ["C'- C' C D E F. G F-", 'An octave leap down.'], gen: G10(6503) }),
    L({ id: 'av1-4', song: 'ave1', phrase: 'D', title: 'Benedicta', intro: ["F'- F' F G A B. A G D E-- G", 'From high F down to E.'], gen: GH(6504) }),
    L({ id: 'sw-1', song: 'swan', phrase: 'X', title: 'Swan Lake', isNew: true, intro: ['Tchaikovsky, in A minor.', "E- A B C' D' E'-C' E'-C'", 'A long E, then a quick climb.'], gen: G9(4701, { spread: 0.7 }) }),
    L({ id: 'sw-2', song: 'swan', phrase: 'Y', title: 'White Swan', intro: ["E'- A C' A F C' A---", 'Down to rest on A.'], gen: G9(4702, { par: 5, spread: 0.7 }) }),
    L({ id: 'sw-3', song: 'swan', phrase: 'A', title: 'Odette', intro: ['The whole theme.', 'Thirteen notes, long and short.'], gen: G10(4703, { turns: [5, 8], par: 6 }) }),

    // ---- 48. Can-Can ----
    // ---- The Entertainer III (B bölümü) ----
    L({ id: 'e3-1', song: 'ent3', phrase: 'A', title: 'Second Strain', isNew: true, intro: ['The Entertainer, part III:', 'the second tune.', 'E F F♯ G- A G- E F F♯ …'], gen: G10(6601) }),
    L({ id: 'e3-2', song: 'ent3', phrase: 'B', title: 'Stride', intro: ['A, B, C D E D C D', 'G, E F G A G E F'], gen: G10(6602) }),
    L({ id: 'e3-3', song: 'ent3', phrase: 'C', title: 'Syncopation', intro: ['G- A G- E F F♯ G- A G- …', 'B♭ and B side by side.'], gen: G10(6603) }),
    L({ id: 'e3-4', song: 'ent3', phrase: 'D', title: 'Little Run', intro: ['A, B, C D E D C D C---', 'A short run home.'], gen: G9(6604, { par: 5 }) }),
    L({ id: 'e3-5', song: 'ent3', phrase: 'E', title: 'Stomp', intro: ['The end of the strain:', 'G, F♯, G, C- A, C- A, …', 'Twenty-one notes, no spares.'], gen: GH(6605, { tries: 300000 }) }),
    L({ id: 'cc-1', song: 'cancan', phrase: 'A', title: 'Can-Can', isNew: true, intro: ['Offenbach: a fast dance!', 'C-- D F E D G G G A E F D D'], gen: G9(4801) }),
    L({ id: 'cc-2', song: 'cancan', phrase: 'B', title: 'Galop', intro: ["D F E D, C C' B A G F E D", 'A whole octave in a rush.'], gen: G9(4802, { par: 5 }) }),
    L({ id: 'cc-3', song: 'cancan', phrase: 'AB', title: 'Infernal', intro: ['The whole dance, 27 notes.', 'Crossing paths, no spares.'], gen: GH(4803, { tries: 250000 }) }),

    // ---- 49. Prelude in C ----
    // ---- The Blue Danube II ----
    L({ id: 'bd2-1', song: 'danube2', phrase: 'A', k: 2, title: 'Up the River', isNew: true, intro: ["G, G, B, D G- G' G'- D' D'-", 'The waltz leaps up to high G.'], gen: G10(6701) }),
    L({ id: 'bd2-2', song: 'danube2', phrase: 'B', k: 2, title: 'High Water', intro: ["G, G, B, D G- G' G'- E' E'-", 'Same start, new ending.'], gen: G10(6702) }),
    L({ id: 'bd2-3', song: 'danube2', phrase: 'C', k: 2, title: 'Long Notes', intro: ['A, A, C E E--- C♯ D B---', 'Two long notes: plan the turns.'], gen: G10(6703) }),
    L({ id: 'bd2-4', song: 'danube2', phrase: 'D', k: 2, title: 'Last Waltz', intro: ['G B, B,- A, E- D G,. G G G', 'Finish both parts for the whole waltz!'], gen: GH(6704) }),
    L({ id: 'pre-1', song: 'prelude', phrase: 'A', title: 'Prelude in C', isNew: true, intro: ['Bach: broken chords.', "C E G C' E' G C' E'", 'Notes repeat in a pattern.'], gen: G9(4901) }),
    L({ id: 'pre-2', song: 'prelude', phrase: 'B', title: 'D Minor', intro: ["C D A D' F' A D' F'", "Up to the high F'."], gen: G9(4902, { par: 5 }) }),
    L({ id: 'pre-3', song: 'prelude', phrase: 'BC', title: 'Well-Tempered', intro: ['Two bars, sixteen notes.', 'Crossing paths, no spares.'], gen: GH(4903) }),

    // ---- 50. Beethoven's Fifth (final) ----
    L({ id: 'b5-1', song: 'fifth', phrase: 'A', title: 'Fate Knocks', isNew: true, intro: ['New notes: flats! E♭ is', 'between D and E.', 'G G G E♭---- F F F D----'], gen: G9(5001, { spread: 0.7 }) }),
    L({ id: 'b5-2', song: 'fifth', phrase: 'B', title: 'Imitation', intro: ["New: A♭ and high E♭'.", "G G G E♭ A♭ A♭ A♭ G E♭' E♭' E♭' C'"], gen: G10(5002) }),
    L({ id: 'b5-3', song: 'fifth', phrase: 'AB', title: 'Symphony No. 5', intro: ['Grand finale: the whole opening.', 'Twenty notes, no spares.'], gen: GH(5003, { tries: 250000 }) }),
  ];
  // ---- Kulak Ustası (yalnız kulak modu) ----
  const E = o => L({ song: 'kulak', earOnly: true, ...o });
  LEVELS.push(
    // ---- Turkish March III (21–32. ölçüler, La majör marş) ----
    L({ id: 't3-1', song: 'turca3', phrase: 'A', title: 'Rondo Close', isNew: true, intro: ['Turkish March, part III.', "A B C' B A G♯ A E F D C B, A,-"], gen: G9(5101, { spread: 0.7 }) }),
    L({ id: 't3-2', song: 'turca3', phrase: 'B', title: 'Alla Turca', isNew: true, intro: ["New note: high C♯ (C♯').", "A B C♯'-  A B C♯' B A G♯ F♯ …", 'The famous march in A major!'], gen: G10(5102) }),
    L({ id: 't3-3', song: 'turca3', phrase: 'C', title: 'Grand March', intro: ['The march ends at home on A.', 'Two more parts of the', 'Turkish March come later!'], gen: G10(5103) }),
    // ---- Ave Maria II ----
    L({ id: 'av2-1', song: 'ave2', phrase: 'A', title: 'Sancta Maria', isNew: true, intro: ['Ave Maria, part II.', "A- A A B♭ C' D'.. D D-"], gen: G10(6801) }),
    L({ id: 'av2-2', song: 'ave2', phrase: 'B', title: 'Mater Dei', intro: ["G- G G A B♭ C'- C-", 'Another octave leap.'], gen: G10(6802) }),
    L({ id: 'av2-3', song: 'ave2', phrase: 'C', title: 'Ora Pro Nobis', intro: ["F- F F G A B♭- B♭ B♭ C' D' E'. D' C' G", 'Fourteen notes, up to high E.'], gen: GH(6803) }),
    L({ id: 'av2-4', song: 'ave2', phrase: 'D', title: 'Peccatoribus', intro: ["A- A- C'- A.. A", 'Five notes, a long path.'], gen: G10(6804, { turns: [5, 8] }) }),
    L({ id: 'av2-5', song: 'ave2', phrase: 'E', title: 'Nunc', intro: ["D'- D- D'- F.. D'", 'Big leaps, a long path.'], gen: G10(6805, { turns: [5, 8] }) }),
    L({ id: 'av2-6', song: 'ave2', phrase: 'F', title: 'Et in Hora', intro: ["F'- G♯.. F' F'- G-", 'High F and G♯.'], gen: G10(6806, { turns: [5, 8] }) }),
    L({ id: 'av2-7', song: 'ave2', phrase: 'G', title: 'Amen', intro: ["G- G G F E C'. A F---", 'Finish both parts for the whole song!'], gen: GH(6807) }),
    // ---- Turkish March IV (fa diyez minör) ----
    L({ id: 't4-1', song: 'turca4', phrase: 'A', title: 'Minor Storm', isNew: true, intro: ['Turkish March, part IV:', 'the F♯ minor section.', "C♯' D' C♯' B A B A G♯ F♯ …"], gen: G10(6901) }),
    L({ id: 't4-2', song: 'turca4', phrase: 'B', title: 'Spiral Run', intro: ['C♯ D♯ F C♯ F♯ F F♯ G♯ …', "Up to C♯' and C' side by side."], gen: G10(6902) }),
    L({ id: 't4-3', song: 'turca4', phrase: 'C', title: 'Second Storm', intro: ['Like the first run,', 'but it lands on E.'], gen: G10(6903) }),
    L({ id: 't4-4', song: 'turca4', phrase: 'D', title: 'Cadence', intro: ['C♯ D♯ E C♯ D♯ E F♯ D♯ C C♯ D♯ C C♯-', 'Thirteen notes, no spares.'], gen: GH(6904) }),
    // ---- Turkish March V (La majör) ----
    L({ id: 't5-1', song: 'turca5', phrase: 'A', title: 'Bright March', isNew: true, intro: ['Turkish March, part V:', 'back to A major.', 'E D C♯ B, A, B, C♯ D E F♯ G♯ A …'], gen: G10(7001) }),
    L({ id: 't5-2', song: 'turca5', phrase: 'B', title: 'Drum Roll', intro: ['The same run up,', 'then B♭ and B, slower.'], gen: G10(7002) }),
    L({ id: 't5-3', song: 'turca5', phrase: 'C', title: 'Finale', intro: ['The very end: home to low A.', 'Finish all five parts', 'for the whole Turkish March!'], gen: GH(7003) }),
    E({ id: 'ek-1', phrase: 'A', title: 'First Echo', earStars: 6, hears: 6,
        gen: { rows: 7, cols: 7, turns: [2, 4], par: 3, decoys: 8, walls: 1, spread: 0.7, lead: [1, 4], seed: 5101 } }),
    E({ id: 'ek-2', phrase: 'B', title: 'Little Lamb', earStars: 24, hears: 6, gen: G9(5102, { decoys: 12 }) }),
    E({ id: 'ek-3', phrase: 'C', title: 'Morning Bells', earStars: 54, hears: 5, gen: G9(5103, { par: 5, decoys: 12 }) }),
    E({ id: 'ek-4', phrase: 'D', title: 'Joyful', earStars: 96, hears: 5, gen: G10(5104) }),
    E({ id: 'ek-5', phrase: 'E', title: 'Sleigh Ride', earStars: 150, hears: 4, gen: G10(5105, { turns: [5, 8], par: 6 }) }),
    E({ id: 'ek-6', phrase: 'F', title: 'Golden Ear', earStars: 220, hears: 3, gen: G10(5106, { turns: [5, 8], par: 6 }) }),
  );

  // v1 yalnızca cümlenin ilk yarısı: Do Do Sol Sol
  const v1 = LEVELS[0]; v1.notes = ['Do', 'Do', 'Sol', 'Sol']; v1.beats = [1, 1, 1];

  const api = { LEVELS, SONGS, SONG, SERIES };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else { root.SN_LEVELS = LEVELS; root.SN_SONGS = SONGS; root.SN_SONG = SONG; root.SN_SERIES = SERIES; }
})(this);
