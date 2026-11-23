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
  // Fa majör: Sib
  add({ id: 'clem', title: 'Clementine', tempo: 104, chords: ['F', 'Bb', 'C'], order: ['A', 'B', 'C', 'D'],
    phrases: {
      A: line('Fa:0.5 Fa:0.5 Fa Do La:0.5 La:0.5 La Fa'),
      B: line("Fa:0.5 La:0.5 Do':1.5 Do':0.5 Sib La Sol:3"),
      C: line('Sol:0.5 La:0.5 Sib Sib La:0.5 Sol:0.5 La Fa'),
      D: line('Fa:0.5 La:0.5 Sol:1.5 Do:0.5 Mi Sol Fa:3'),
    } });
  SONG.clem.phrases.CD = cat(SONG.clem.phrases.C, SONG.clem.phrases.D);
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
      A: line("Re:0.25 Re#:0.25 Mi:0.25 Do':0.5 Mi:0.25 Do':0.5 Mi:0.25 Do':1.25"),
      B: line("Do':0.25 Re':0.25 Re#':0.25 Mi':0.25 Do':0.25 Re':0.25 Mi':0.5 Si:0.25 Re':0.5 Do':1"),
    } });
  SONG.ent.phrases.AB = cat(SONG.ent.phrases.A, SONG.ent.phrases.B);

  // Ödül eşliğinin ölçüsü (bölümleri etkilemez). Verilmeyen şarkılar 4/4, ön vuruşsuz.
  //   meter: ölçüdeki vuruş (cümle birimiyle; Row 6/8 sekizlik, Für Elise 3/8 = 1.5 dörtlük)
  //   pickup: ilk güçlü vuruştan önceki ön vuruş · pick: cümleye özel ön vuruş
  //   rebar: ölçü her cümlenin başından yeniden kurulur (verideki esler kısaltıldığı için ızgara kayıyor)
  const METER = {
    row: { meter: 6 }, morning: { meter: 6, rebar: true }, ab: { rebar: true, pick: { C: 1 } }, mice: { rebar: true },
    saints: { pickup: 3, rebar: true, pick: { C: 2, D: 2 } }, sus: { pickup: 2 }, auld: { pickup: 1 },
    elise: { meter: 1.5, pickup: 0.5 }, lullaby: { meter: 3, pickup: 1, rebar: true }, grace: { meter: 3, pickup: 1 },
    clem: { meter: 3, pickup: 1, rebar: true }, minuet: { meter: 3 }, spring: { pickup: 1, rebar: true, pick: { B: 0, C: 0 } },
    green: { meter: 3, pickup: 1 }, ent: { meter: 2, pickup: 0.75 },
  };
  for (const [id, m] of Object.entries(METER)) Object.assign(SONG[id], m);

  // ======== ORKESTRA: enstrüman partileri ========
  // Piyano melodiyi çalar (bugünkü bölümler). Diğer enstrümanlar belli sayıda piyano bölümü bitince açılır;
  // her biri şarkıda ayrı bir rol çalar. at: açılması için bitirilmesi gereken piyano bölümü sayısı.
  // oct: çalınırken oktav kaydırma (partiler ızgaranın nota kümesinde yazılır; çello bir oktav aşağıda, flüt yukarıda çalar).
  const ORCH = [
    { id: 'piano', name: 'Piano', icon: '🎹' },
    { id: 'violin', name: 'Violin', icon: '🎻', tag: 'vn', at: 50, oct: 0, role: 'counter-melody' },
    { id: 'cello', name: 'Cello', icon: '🎻', tag: 'vc', at: 80, oct: -1, role: 'bass line' },
    { id: 'flute', name: 'Flute', icon: '🎶', tag: 'fl', at: 100, oct: 1, role: 'high voice' },
  ];
  // arr: { enstrüman: { cümle: 'nota:süre ...' } }, süreler vuruş; 'r:N' es. Baştaki es = parti cümlenin
  // başından o kadar sonra girer; aradaki es önceki notanın süresine eklenir. Partinin toplam süresi
  // cümleninkine eşit olmalı (aşağıda denetlenir). Birleşik cümleler (DD, AB…) tek cümlelerden kurulur.
  const ARR = {
    star: {
      violin: { A: 'Sol:2 Mi:2 Fa:2 Mi:2', B: 'La:2 Sol:2 Fa Sol Mi:2', C: 'Mi:2 Re:2 Do Mi Si,:2' },
      cello: { A: 'Do:2 Mi:2 Fa:2 Do:2', B: 'Fa:2 Do:2 Sol:2 Do:2', C: 'Do:2 Fa:2 Do:2 Sol,:2' },
      flute: { A: 'r:2 Mi Fa Fa La Sol:2', B: "Do':2 Sol:2 Si Sol Do':2", C: 'r:2 La:2 Sol:2 Fa:2' },
    },
    moon: {
      violin: { A: 'Mi:2 Sol:2 Sol:2 Fa:2', B: 'Sol Sol Sol Fa Mi:4', C: 'Fa:2 La:2 Do:2 Mi:2', D: 'Si,:2 Re:2 Si,:4' },
      cello: { A: 'Do:2 Mi:2 Do:2 Sol,:2', B: 'Do:2 Sol,:2 Do Sol, Do:2', C: 'Re:4 La,:4', D: 'Sol,:2 Re:2 Sol,:4' },
      flute: { A: "r:4 Do':2 Si:2", B: "Do' Si La Si Do':4", C: 'r:2 Fa:2 Mi:4', D: 'Re:2 Do:2 Si,:4' },
    },
    lamb: {
      violin: { A: 'Sol:2 Mi:2 Do Mi Sol:2', B: 'Si,:2 Si,:2 Do:2 Mi:2', C: "Sol:2 Mi:2 Sol:2 Do':2", D: 'Fa:2 Si,:2 Do Mi Sol:2' },
      cello: { A: 'Do:2 Sol,:2 Do:2 Mi:2', B: 'Sol,:2 Si,:2 Do:2 Mi:2', C: 'Do:2 Mi:2 Do:2 Sol,:2', D: 'Sol,:2 Si,:2 Do:2 Sol,:2' },
      flute: { A: "r:2 Sol Fa Sol Si Do':2", B: "Si:2 Sol:2 Sol:2 Do':2", C: "Sol:4 Do':2 Sol:2", D: 'Si:2 Sol Fa Mi:4' },
    },
    fj: {   // kanon: keman B'de melodinin A'sını, D'de C'sini çalar (Frère Jacques bir round)
      violin: { A: 'Mi:2 Sol:2 Mi:2 Sol:2', B: 'Do Re Mi Do Do Re Mi Do', C: 'Mi Fa Sol:2', D: 'Sol:0.5 La:0.5 Sol:0.5 Fa:0.5 Mi Do' },
      cello: { A: 'Do:2 Sol,:2 Do:2 Sol,:2', B: 'Do Re Mi:2 Do Re Mi:2', C: 'Do Sol, Do:2', D: 'Do Sol, Do:2' },
      flute: { A: 'r:4 Sol Fa Mi:2', B: "Do':2 Si:2 Do':2 Si:2", C: "Do' Si Do':2", D: 'Sol Sol Mi:2' },
    },
    ode: {
      violin: { A: 'Do:2 Mi:2 Re:2 Si,:2', B: 'Mi:2 Sol:2 Sol:2 Si,:2', C: 'Mi:2 Sol:2 Fa:2 Mi:2', D: 'Si,:2 Do:2 Si,:2 Do:2 Si,:2 Sol:2 Mi:2 Re:2' },
      cello: { A: 'Do:2 Mi:2 Sol,:2 Si,:2', B: 'Do:2 Mi:2 Sol,:2 Si,:2', C: 'Do:2 Mi:2 Sol,:2 Do:2', D: 'Sol,:2 Do:2 Sol,:2 Do:2 Sol,:2 Si,:2 Do:2 Sol,:2' },
      flute: { A: "Sol:2 Do':2 Si:2 Sol:2", B: 'r:2 Sol Sol Si:2 Si:2', C: "r:2 Sol Sol Si:2 Do':2", D: "Si:4 Do':4 Si:4 Sol:4" },
    },
    jb: {
      violin: { A: 'Do:2 Sol:2 Do:2 Sol:2 Do:2 Mi:2 Sol:4', B: "La:2 Do':2 Sol:2 Sol:2", B2: 'La:2 La:2 Sol:3', C: 'Do:2 Do:2 Si,:2 Fa:2', D: 'r:1 Mi Mi Re Si, Do:4' },
      cello: { A: 'Do:4 Sol,:4 Do:4 Sol,:2 Do:2', B: 'Fa:2 Fa:2 Do:2 Sol,:2', B2: 'Fa:2 Fa:2 Do:3', C: 'Re:2 La,:2 Sol,:2 Si,:2', D: 'r:1 Sol, Si, Re Sol, Do:4' },
      flute: { A: "r:8 Sol Do' Mi':2 Sol:4", B: "Do':2 La:2 Sol:2 Do':2", B2: "Do':2 La:2 Sol:3", C: "La:2 Fa:2 Re':2 Si:2", D: "r:1 Si Si Si Sol Do':4" },
    },
  };
  const total = ln => ln.reduce((a, x) => a + x[1], 0);
  function parsePart(str) {                               // → { delay, line }
    let delay = 0; const ln = [];
    for (const x of str.trim().split(/\s+/)) {
      const [n, d0] = x.split(':'), d = d0 ? +d0 : 1;
      if (n === 'r') { if (ln.length) ln[ln.length - 1][1] += d; else delay += d; }
      else ln.push([n, d]);
    }
    return { delay, line: ln };
  }
  // birleşik cümle anahtarını tek cümlelere böler (nota ve süre eşleşmesiyle): 'DD' → ['D', 'D']
  function splitKey(s, key) {
    const ph = s.phrases[key], keys = Object.keys(s.phrases).filter(k => k !== key && s.phrases[k].length < ph.length);
    const memo = {};
    const rec = i => {
      if (i === ph.length) return [];
      if (i in memo) return memo[i];
      memo[i] = null;
      for (const k of keys) {
        const q = s.phrases[k];
        if (q.every((x, j) => ph[i + j] && ph[i + j][0] === x[0] && ph[i + j][1] === x[1])) {
          const rest = rec(i + q.length);
          if (rest) return (memo[i] = [k, ...rest]);
        }
      }
      return null;
    };
    return rec(0);
  }
  // bir cümlenin enstrüman partisi (birleşik cümlede parçalar art arda eklenir)
  function partOf(s, inst, key) {
    const A = s.arr && s.arr[inst];
    if (!A) return null;
    const seq = A[key] ? [key] : splitKey(s, key);
    if (!seq || !seq.every(k => A[k])) return null;
    let out = null;
    for (const k of seq) {
      const p = parsePart(A[k]);
      if (!out) out = { delay: p.delay, line: p.line.map(x => [...x]) };
      else { out.line[out.line.length - 1][1] += p.delay; out.line.push(...p.line.map(x => [...x])); }
    }
    return out;
  }
  for (const [id, a] of Object.entries(ARR)) {
    const s = SONG[id]; s.arr = a;
    for (const [inst, ps] of Object.entries(a)) for (const [k, str] of Object.entries(ps)) {
      const p = parsePart(str), want = total(s.phrases[k] || []), got = p.delay + total(p.line);
      if (!s.phrases[k]) throw new Error(`${id} ${inst}: cümle ${k} yok`);
      if (Math.abs(want - got) > 1e-9) throw new Error(`${id} ${inst} ${k}: parti ${got} vuruş, cümle ${want}`);
    }
  }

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
      lv.h2 = h;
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

    // ---- 22. Yankee Doodle (Re majör) ----
    L({ id: 'yd-1', song: 'yankee', phrase: 'A', k: 2, title: 'New Key: D', isNew: true,
        intro: ['New key: D major!', 'Its F and C are sharp: F♯ and C♯.', 'D D E F♯ D F♯ E A,'],
        gen: { rows: 10, cols: 10, turns: [4, 7], par: 5, decoys: 12, walls: 5, fixed: 2, fixedDecoys: 3, spread: 0.8, lead: [2, 7], seed: 2201, tries: 100000 } }),
    L({ id: 'yd-2', song: 'yankee', phrase: 'CD', k: 2, title: 'Macaroni', intro: ['D D E F♯ G F♯ E D', 'C♯ A, B, C♯ D- D-'],
        gen: { hard: true, cross: 0.6, rev: 0.1, minCross: 2, rows: 10, cols: 10, turns: [4, 7], par: 5, spare: 0, decoys: 8, walls: 3, fixed: 1, spread: 0.75, lead: [2, 6], seed: 2202, tries: 150000, pool: 20 } }),
    L({ id: 'yd-3', song: 'yankee', phrase: 'AB', title: 'Fife and Drum',
        harm: { line: line('Fa# Fa# Sol La Fa# La Sol Mi Fa# Fa# Sol La Fa#:2 Mi:2'), delay: 0 },
        intro: ['Duet: the fife plays a third above.', 'Fourteen notes each.'],
        gen: { cross: 0.9, minShare: 2, turnsEach: [2, 4], rows: 10, cols: 10, turns: [5, 8], par: 6, decoys: 8, walls: 3, fixed: 1, fixedDecoys: 1, spread: 0.8, lead: [1, 4], seed: 2203, tries: 200000 } }),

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
    L({ id: 'mg-3', song: 'minuet', phrase: 'AB', title: 'The Dance', harm: { line: line("Sol:2 La Si:3 Do':3 Si:3"), delay: 0 },
        intro: ['Duet: gold plays the slow line', 'above: G- A B--  C\'--  B--'],
        gen: { cross: 0.9, minShare: 2, turnsEach: [2, 4], rows: 10, cols: 10, turns: [5, 8], par: 6, decoys: 8, walls: 3, fixed: 1, fixedDecoys: 1, spread: 0.8, lead: [1, 4], seed: 2403, tries: 200000 } }),

    // ---- 25. Eine kleine Nachtmusik (Sol majör, kanon) ----
    L({ id: 'nk-1', song: 'nacht', phrase: 'A', title: 'Little Night Music', intro: ["G- D G- D G D G B D'-", 'Only chord notes: G, B, D.'],
        gen: { rows: 9, cols: 9, turns: [4, 6], par: 4, decoys: 10, walls: 4, fixed: 1, fixedDecoys: 2, spread: 0.6, lead: [3, 8], seed: 2501, tries: 150000 } }),
    L({ id: 'nk-2', song: 'nacht', phrase: 'A', title: 'Echo', harm: { line: SONG.nacht.phrases.A, delay: 2 },
        intro: ['Canon: gold follows 2 beats behind.', 'Chord notes always fit together.'],
        gen: { cross: 0.7, minShare: 1, turnsEach: [1, 3], rows: 9, cols: 9, turns: [3, 6], par: 5, decoys: 7, walls: 2, fixed: 1, spread: 0.75, lead: [1, 4], seed: 2502, tries: 150000 } }),
    L({ id: 'nk-3', song: 'nacht', phrase: 'AB', title: 'Serenade', isNew: true, harm: { line: SONG.nacht.phrases.AB, delay: 1 },
        intro: ['A tight canon: just 1 beat behind.', 'Eighteen notes each!'],
        gen: { cross: 0.9, minShare: 2, turnsEach: [2, 4], rows: 10, cols: 10, turns: [5, 8], par: 6, decoys: 8, walls: 3, fixed: 1, fixedDecoys: 1, spread: 0.8, lead: [1, 4], seed: 2503, tries: 250000 } }),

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
    L({ id: 'gs-3', song: 'green', phrase: 'A', title: 'Lute Duet', harm: { line: line("Mi La:2 Si Do':1.5 Re':0.5 Do' Si:2 Sol#"), delay: 0 },
        intro: ['Duet: gold plays the lute', 'part, below the tune.'],
        gen: { cross: 0.7, minShare: 1, turnsEach: [1, 3], rows: 9, cols: 9, turns: [3, 6], par: 5, decoys: 7, walls: 2, fixed: 1, spread: 0.75, lead: [1, 4], seed: 2703, tries: 150000 } }),

    // ---- 28. The Entertainer (kromatik, senkop) ----
    L({ id: 'en-1', song: 'ent', phrase: 'A', title: 'Ragtime', isNew: true,
        intro: ['Ragtime! Chromatic notes:', 'D D♯ E  C\' E C\' E C\'', 'Off-beat notes: syncopation.'],
        gen: { rows: 9, cols: 9, turns: [4, 6], par: 4, decoys: 10, walls: 4, fixed: 1, fixedDecoys: 2, spread: 0.6, lead: [3, 8], seed: 2801, tries: 150000 } }),
    L({ id: 'en-2', song: 'ent', phrase: 'B', title: 'Piano Roll', intro: ["C' D' D♯' E' C' D' E' B D' C'", 'Ten fast notes, high up.'],
        gen: { rows: 9, cols: 9, turns: [4, 6], par: 4, decoys: 10, walls: 4, fixed: 1, fixedDecoys: 2, spread: 0.6, lead: [3, 8], seed: 2802, tries: 150000 } }),
    L({ id: 'en-3', song: 'ent', phrase: 'AB', title: 'The Entertainer', intro: ['The whole theme!', 'Eighteen notes, no spares.'],
        gen: { hard: true, cross: 0.6, rev: 0.1, minCross: 2, rows: 10, cols: 10, turns: [4, 7], par: 5, spare: 0, decoys: 8, walls: 3, fixed: 1, spread: 0.75, lead: [2, 6], seed: 2803, tries: 200000, pool: 15 } }),
  ];
  // v1 yalnızca cümlenin ilk yarısı: Do Do Sol Sol
  const v1 = LEVELS[0]; v1.notes = ['Do', 'Do', 'Sol', 'Sol']; v1.beats = [1, 1, 1]; v1.noArr = true;

  // ---- Enstrüman bölümleri: her piyano bölümünün cümlesi için, düzenlemede o enstrümanın partisi
  // (en az 3 nota) varsa bir bölüm kurulur. Kimlik <piyano-id>~vn / ~vc / ~fl. Top partiyi çalar,
  // piyano melodisi (ve varsa 2. ses) eşlik olarak kendiliğinden çalar. (şarkı, cümle, enstrüman) başına tek bölüm.
  // Tarif piyano bölümünden türetilir (yeni seed, tek top); elle çizilmiş bölümler için varsayılan tarif.
  const DEFAULT_GEN = { rows: 7, cols: 7, turns: [3, 4], par: 3, decoys: 4, walls: 1, spread: 0.7, lead: [1, 4], seed: 100 };
  const INST_LEVELS = [];
  ORCH.slice(1).forEach((o, oi) => {
    const seen = new Set();
    let first = true;
    for (const base of LEVELS) {
      const s = SONG[base.song];
      if (base.noArr || !s.arr || seen.has(base.song + '|' + base.phrase)) continue;
      const p = partOf(s, o.id, base.phrase);
      if (!p || p.line.length < 3) continue;
      seen.add(base.song + '|' + base.phrase);
      const need = p.line.every(x => Number.isInteger(x[1])) ? 1 : p.line.every(x => Number.isInteger(x[1] * 2)) ? 2 : 4;
      let k = Math.max(base.k || 1, need);
      while (p.line.slice(0, -1).reduce((a, x) => a + x[1], 0) * k < 4) k *= 2;   // çok kısa yol: top hızlanır, yol uzar
      const { minShare, turnsEach, m4, quick, ...g } = base.gen || DEFAULT_GEN;
      if (base.parts && !g.hard) delete g.cross;          // iki toplu tarif tek topa uyarlanır
      g.seed = g.seed * 10 + oi + 1;
      const id = `${base.id}~${o.tag}`, h = base.h2;
      const lv = {
        id, song: base.song, phrase: base.phrase, inst: o.id, base: base.id, title: base.title,
        rhythm: true, bpm: false, mirrorSet: MIRROR_SET, k, fast: k > 1, fog: base.fog,
        tempo: s.tempo * k, notes: p.line.map(x => x[0]), durs: p.line.map(x => x[1] * (s.unit || 1)),
        beats: p.line.slice(0, -1).map(x => x[1] * k),
        delay: p.delay,                                    // parti cümlenin başından kaç vuruş sonra girer
        acc: [{ line: s.phrases[base.phrase], delay: 0 }].concat(h ? [{ line: h.line, delay: h.delay }] : []),   // eşlik (vuruş)
        gen: { m4: true, quick: true, ...g },
        isNew: first,
        intro: first
          ? [`New: the ${o.name.toLowerCase()} joins in!`, 'The piano plays the tune by itself;', `your ball plays the ${o.role}.`, p.delay ? `Wait ${p.delay} beats, then come in.` : 'You start together with the tune.']
          : [`${o.name}: the ${o.role}.`, p.delay ? `The ${o.name.toLowerCase()} comes in after ${p.delay} beats.` : 'You start together with the tune.'],
      };
      const m = MAPS[id];
      if (m) { lv.map = m.map; lv.mirrors = m.mirrors; lv.par = m.par; }
      INST_LEVELS.push(lv); first = false;
    }
  });
  LEVELS.push(...INST_LEVELS);

  const api = { LEVELS, SONGS, SONG, ORCH, partOf, splitKey };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else { root.SN_LEVELS = LEVELS; root.SN_SONGS = SONGS; root.SN_SONG = SONG; root.SN_ORCH = ORCH; root.SN_PART = partOf; root.SN_SPLIT = splitKey; }
})(this);
