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
    { id: 'star', title: 'Parlak Yıldız', tempo: 100, order: ['A', 'B', 'C', 'C', 'A', 'B'],
      phrases: {
        A: [['Do', 1], ['Do', 1], ['Sol', 1], ['Sol', 1], ['La', 1], ['La', 1], ['Sol', 2]],
        B: [['Fa', 1], ['Fa', 1], ['Mi', 1], ['Mi', 1], ['Re', 1], ['Re', 1], ['Do', 2]],
        C: [['Sol', 1], ['Sol', 1], ['Fa', 1], ['Fa', 1], ['Mi', 1], ['Mi', 1], ['Re', 2]],
      } },
    { id: 'moon', title: 'Ay Işığında', tempo: 96, order: ['A', 'B', 'A', 'B'],
      phrases: {
        A: [['Do', 1], ['Do', 1], ['Do', 1], ['Re', 1], ['Mi', 2], ['Re', 2]],
        B: [['Do', 1], ['Mi', 1], ['Re', 1], ['Re', 1], ['Do', 4]],
      } },
    { id: 'lamb', title: 'Mary\'nin Kuzusu', tempo: 105, order: ['A', 'B', 'C', 'D'],
      phrases: {
        A: [['Mi', 1], ['Re', 1], ['Do', 1], ['Re', 1], ['Mi', 1], ['Mi', 1], ['Mi', 2]],
        B: [['Re', 1], ['Re', 1], ['Re', 2], ['Mi', 1], ['Sol', 1], ['Sol', 2]],
        C: [['Mi', 1], ['Re', 1], ['Do', 1], ['Re', 1], ['Mi', 1], ['Mi', 1], ['Mi', 1], ['Mi', 1]],
        D: [['Re', 1], ['Re', 1], ['Mi', 1], ['Re', 1], ['Do', 4]],
      } },
    { id: 'fj', title: 'Tembel Çocuk', tempo: 100, order: ['A', 'B', 'C', 'C'],
      phrases: {
        A: [['Do', 1], ['Re', 1], ['Mi', 1], ['Do', 1], ['Do', 1], ['Re', 1], ['Mi', 1], ['Do', 1]],
        B: [['Mi', 1], ['Fa', 1], ['Sol', 2], ['Mi', 1], ['Fa', 1], ['Sol', 2]],
        C: [['Sol', 0.5], ['La', 0.5], ['Sol', 0.5], ['Fa', 0.5], ['Mi', 1], ['Do', 1]],
      } },
    { id: 'ode', title: 'Neşeye Övgü', tempo: 110, order: ['A', 'B', 'A', 'C'],
      phrases: {
        A: [['Mi', 1], ['Mi', 1], ['Fa', 1], ['Sol', 1], ['Sol', 1], ['Fa', 1], ['Mi', 1], ['Re', 1]],
        B: [['Do', 1], ['Do', 1], ['Re', 1], ['Mi', 1], ['Mi', 1.5], ['Re', 0.5], ['Re', 2]],
        C: [['Do', 1], ['Do', 1], ['Re', 1], ['Mi', 1], ['Re', 1.5], ['Do', 0.5], ['Do', 2]],
      } },
    { id: 'jb', title: 'Çan Sesleri', tempo: 120, order: ['A', 'B', 'C', 'A', 'B', 'D'],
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
  SONGS.push({ id: 'usta', title: 'Usta Turu', tempo: 100, order: ['A', 'B', 'C', 'D', 'E'],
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
  SONGS.push({ id: 'iki', title: 'İki Ses', tempo: 100, order: ['A', 'B', 'C', 'D', 'E', 'F'],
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

  // Bölüm kurucu: notalar/vuruşlar şarkı cümlesinden.
  // k = bir vuruş kaç kare: cümlede yarım vuruş varsa en az 2. İleri bölümlerde k = 2 ile notalar
  // arasında boş kareler açılır, yol ızgaraya yayılır (top da o oranda hızlı gider: tempo × k).
  // Aynalar 4 yönlü: / — \ | (dokundukça bu sırayla döner, sonra kalkar).
  const MIRROR_SET = ['/', '-', '\\', '|'];
  function L(o) {
    const s = SONG[o.song], ph = s.phrases[o.phrase];
    const half = ph.some(x => !Number.isInteger(x[1]));
    const k = Math.max(o.k || 1, half ? 2 : 1);
    const lv = { rhythm: true, bpm: false, mirrorSet: MIRROR_SET, ...o, k, fast: k > 1 };
    lv.tempo = s.tempo * k;
    lv.notes = ph.map(x => x[0]);
    lv.beats = ph.slice(0, -1).map(x => x[1] * k);
    const h = s.harm && s.harm[o.phrase];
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
    L({ id: 'v1', song: 'star', phrase: 'A', title: 'İlk Işık', mirrors: 1, par: 1,
        intro: ['Top okun yönünde gider,', 'üstünden geçtiği notayı çalar.', 'Boş kareye dokun: ayna. Tekrar dokun: döner.'],
        map: ['..m..', '>..l.', '..d..', '..d..', '..s..', '..s..'] }),
    L({ id: 'v2', song: 'star', phrase: 'A', title: 'Parlak Yıldız', mirrors: 4, par: 3, isNew: true,
        intro: ['Yeni: ayna nota karesine de konabilir.', 'Top önce notayı çalar, sonra döner.', 'Notalar arasında boşluk kalmasın!'],
        map: ['v.....', 'd..s..', 'dss.l.', 'm.l...', '..lsm.', '..r...'] }),
    L({ id: 'star-B', song: 'star', phrase: 'B', title: 'Yıldız İner', isNew: true,
        intro: ['Ayna dört yöne döner: / — \\ |', 'Düz aynanın yüzüne çarpan top geri döner,', 'kenarına çarpan top kırılır!'],
        gen: { rows: 6, cols: 6, turns: [2, 3], par: 2, decoys: 3, walls: 0, spread: 0.65, lead: [1, 4], seed: 101 } }),
    L({ id: 'star-C', song: 'star', phrase: 'C', title: 'Gökyüzü', intro: ['Şarkının son cümlesi.', 'Tuzak notalara dikkat!'],
        gen: { rows: 6, cols: 6, turns: [3, 3], par: 3, decoys: 4, walls: 0, spread: 0.7, lead: [1, 4], seed: 102 } }),

    // ---- 2. Ay Işığında: duvarlar, uzun notalar ----
    L({ id: 'moon-A', song: 'moon', phrase: 'A', title: 'Ay Doğuyor', isNew: true,
        intro: ['Yeni: taş bloklar duvardır,', 'top içinden geçemez.', 'Mi uzun: arkasından bir boş kare.'],
        gen: { rows: 6, cols: 7, turns: [2, 3], par: 2, decoys: 4, walls: 2, spread: 0.7, lead: [2, 5], seed: 201 } }),
    L({ id: 'moon-B', song: 'moon', phrase: 'B', title: 'Gece Yarısı', intro: ['Do Mi Re Re Do', 'Kısa ama sinsi.'],
        gen: { rows: 7, cols: 7, turns: [3, 3], par: 3, decoys: 5, walls: 2, spread: 0.7, lead: [2, 5], seed: 202 } }),

    // ---- 3. Mary'nin Kuzusu: sekme, sabit ayna ----
    L({ id: 'lamb-A', song: 'lamb', phrase: 'A', title: 'Kuzu', isNew: true,
        intro: ['Yeni: top duvara ya da kenara çarpınca seker.', 'Sekerken bulunduğu karenin notası', 'yeniden çalar, top geri döner.'],
        gen: { rows: 7, cols: 7, turns: [2, 3], par: 2, bounce: true, decoys: 5, walls: 1, spread: 0.7, lead: [2, 5], seed: 301 } }),
    L({ id: 'lamb-B', song: 'lamb', phrase: 'B', title: 'Çayır', intro: ['Re Re Re-, Mi Sol Sol-', 'Uzun notalardan sonra boşluk.'],
        gen: { rows: 7, cols: 7, turns: [3, 4], par: 3, bounce: true, decoys: 5, walls: 2, spread: 0.7, lead: [2, 5], seed: 302 } }),
    L({ id: 'lamb-C', song: 'lamb', phrase: 'C', title: 'Okul Yolu', intro: ['Dört Mi art arda.', 'Düz bir sıra mı, sekme mi?'],
        gen: { rows: 7, cols: 7, turns: [3, 4], par: 3, decoys: 6, walls: 2, spread: 0.75, lead: [2, 6], seed: 303 } }),
    L({ id: 'lamb-D', song: 'lamb', phrase: 'D', title: 'Eve Dönüş', isNew: true,
        intro: ['Yeni: gri aynalar sabittir,', 'yerinden oynamaz, çevrilemez.', 'Onları yolunun parçası yap.'],
        gen: { rows: 7, cols: 8, turns: [3, 4], par: 3, decoys: 6, walls: 2, fixed: 1, fixedDecoys: 1, spread: 0.75, lead: [2, 6], seed: 304 } }),

    // ---- 4. Tembel Çocuk: geniş ızgara, her vuruş 2 kare ----
    L({ id: 'fj-A', song: 'fj', phrase: 'A', k: 2, title: 'Uyan!', isNew: true,
        intro: ['Yeni: top hızlandı! Artık her vuruş 2 kare,', 'notaların arasında boş kareler var.', 'Dönüşleri o boşluklarda yap.'],
        gen: { rows: 8, cols: 8, turns: [3, 5], par: 4, decoys: 6, walls: 2, fixed: 1, spread: 0.75, lead: [2, 6], seed: 401 } }),
    L({ id: 'fj-B', song: 'fj', phrase: 'B', k: 2, title: 'Çanlar Çalıyor', intro: ['Mi Fa Sol-, Mi Fa Sol-', 'Uzun Sol\'den sonra üç boş kare.'],
        gen: { rows: 8, cols: 8, turns: [4, 5], par: 4, decoys: 7, walls: 3, fixed: 1, fixedDecoys: 1, spread: 0.75, lead: [2, 6], seed: 402 } }),
    L({ id: 'fj-C', song: 'fj', phrase: 'C', k: 2, title: 'Ding Dang Dong', intro: ['Sol La Sol Fa hızlı: yan yana kareler.', 'Mi ve Do arasında bir kare boşluk.'],
        gen: { rows: 8, cols: 8, turns: [3, 4], par: 3, decoys: 6, walls: 2, fixed: 1, spread: 0.7, lead: [2, 6], seed: 403 } }),

    // ---- 5. Neşeye Övgü: uzun cümleler ----
    L({ id: 'ode-A', song: 'ode', phrase: 'A', k: 2, title: 'Neşe', intro: ['Sekiz nota, tek nefes.'],
        gen: { rows: 8, cols: 8, turns: [4, 6], par: 4, decoys: 7, walls: 3, fixed: 1, spread: 0.8, lead: [2, 6], seed: 501 } }),
    L({ id: 'ode-B', song: 'ode', phrase: 'B', k: 2, title: 'Kardeşlik', intro: ['Mi uzun (3 kare),', 'ardından Re hemen gelir (1 kare).'],
        gen: { rows: 8, cols: 8, turns: [4, 5], par: 4, decoys: 7, walls: 3, fixed: 1, fixedDecoys: 1, spread: 0.8, lead: [2, 6], seed: 502 } }),
    L({ id: 'ode-C', song: 'ode', phrase: 'C', k: 2, title: 'Marş', intro: ['Son cümle.', 'Sabit aynalar hem yardım hem tuzak.'],
        gen: { rows: 8, cols: 8, turns: [4, 6], par: 4, decoys: 8, walls: 3, fixed: 1, fixedDecoys: 2, spread: 0.8, lead: [2, 6], seed: 503 } }),

    // ---- 6. Çan Sesleri: final, 9×9 ----
    L({ id: 'jb-A', song: 'jb', phrase: 'A', k: 2, title: 'Kızak', intro: ['On bir nota!', 'Mi Mi Mi-  Mi Mi Mi-  Mi Sol Do Re Mi'],
        gen: { rows: 9, cols: 9, turns: [4, 6], par: 5, decoys: 8, walls: 3, spread: 0.8, lead: [2, 7], seed: 601 } }),
    L({ id: 'jb-B', song: 'jb', phrase: 'B', k: 2, title: 'Kar Yağıyor', intro: ['Beş Fa, üç Mi.', 'Uzun düz sıralar ara.'],
        gen: { rows: 9, cols: 9, turns: [4, 6], par: 5, decoys: 9, walls: 3, fixed: 1, spread: 0.8, lead: [2, 7], seed: 602 } }),
    L({ id: 'jb-C', song: 'jb', phrase: 'C', k: 2, title: 'Rüzgâr', intro: ['Mi Re Re Mi Re- Sol', 'Dar geçitler, çok tuzak.'],
        gen: { rows: 9, cols: 9, turns: [5, 6], par: 5, decoys: 9, walls: 4, fixed: 1, fixedDecoys: 2, spread: 0.8, lead: [2, 7], seed: 603 } }),
    L({ id: 'jb-D', song: 'jb', phrase: 'D', k: 2, title: 'Final', intro: ['Son bölüm!', 'Mi Mi Sol Sol Fa Re Do'],
        gen: { rows: 9, cols: 9, turns: [5, 7], par: 5, decoys: 10, walls: 4, fixed: 2, fixedDecoys: 2, spread: 0.85, lead: [2, 7], seed: 604 } }),

    // ---- 7. Usta Turu: sis (kısıtlı önizleme) + kesişen yollar + düz aynayla geri dönüşler ----
    L({ id: 'u1', song: 'usta', fog: true, phrase: 'A', k: 2, title: 'Kavşak', isNew: true,
        intro: ['Yeni: sis! Yol yalnızca ilk aynaya kadar', 'görünür, gerisini kafanda çiz.', 'Yol kendini keser; ayna her geçişte çalışır.', 'Her ▶ bir deneme · ilk denemede ★★★'],
        gen: { hard: true, cross: 0.5, rev: 0.08, minCross: 1, rows: 8, cols: 8, turns: [3, 5], par: 4, spare: 1, decoys: 4, walls: 1, spread: 0.75, lead: [2, 6], seed: 701, pool: 30 } }),
    L({ id: 'u2', song: 'usta', fog: true, phrase: 'B', k: 2, title: 'Düğüm', intro: ['Kuzu\'nun iki cümlesi, tek nefeste.', 'Aynı nota karesine iki kez uğramak', 'gerekebilir.'],
        gen: { hard: true, cross: 0.6, rev: 0.08, minCross: 2, rows: 9, cols: 9, turns: [4, 6], par: 5, spare: 1, decoys: 4, walls: 1, spread: 0.8, lead: [2, 6], seed: 702, tries: 120000, pool: 20 } }),
    L({ id: 'u3', song: 'usta', fog: true, phrase: 'C', k: 2, title: 'Sarmal', intro: ['Yedek ayna yok.', 'Her aynayı koymadan önce', 'topun tüm yolunu kafanda izle.'],
        gen: { hard: true, cross: 0.6, rev: 0.08, minCross: 2, rows: 9, cols: 9, turns: [4, 6], par: 5, spare: 0, decoys: 5, walls: 2, spread: 0.8, lead: [2, 6], seed: 703, tries: 120000, pool: 20 } }),
    L({ id: 'u4', song: 'usta', fog: true, phrase: 'D', k: 2, title: 'Gece Yolu', intro: ['İki cümle tek nefeste:', 'Fa Fa Mi Mi Re Re Do · Sol Sol Fa Fa Mi Mi Re'],
        gen: { hard: true, cross: 0.6, rev: 0.08, minCross: 2, rows: 9, cols: 9, turns: [4, 7], par: 5, spare: 0, decoys: 5, walls: 2, spread: 0.8, lead: [2, 6], seed: 704, tries: 150000, pool: 20 } }),
    L({ id: 'u5', song: 'usta', fog: true, phrase: 'E', title: 'Labirent', intro: ['Usta Turu\'nun sonu.', 'On dokuz nota, yedek ayna yok.'],
        gen: { hard: true, cross: 0.6, rev: 0.08, minCross: 3, rows: 9, cols: 9, turns: [5, 8], par: 6, spare: 0, decoys: 6, walls: 2, spread: 0.8, lead: [2, 6], seed: 705, tries: 200000, pool: 15 } }),

    // ---- 8. İki Ses: iki top, ortak aynalar (minShare: 2. top 1.'nin karelerinden en az kaç kez geçer) ----
    L({ id: 'i1', song: 'iki', phrase: 'A', title: 'Düet', isNew: true,
        intro: ['Yeni: iki top! Beyaz top melodiyi,', 'altın top armoniyi çalar.', 'Aynalar ortak: biri için koyduğun ayna', 'ötekini de çevirir.'],
        gen: { cross: 0.5, minShare: 1, turnsEach: [1, 2], rows: 7, cols: 7, turns: [3, 4], par: 3, decoys: 3, walls: 1, spread: 0.7, lead: [1, 3], seed: 801 } }),
    L({ id: 'i2', song: 'iki', phrase: 'B', title: 'Yıldız Düeti', intro: ['Fa Fa Mi Mi Re Re Do', 'üstünde La La Sol Sol Fa Fa Mi.'],
        gen: { cross: 0.5, minShare: 1, turnsEach: [1, 3], rows: 7, cols: 7, turns: [3, 5], par: 4, decoys: 4, walls: 1, spread: 0.75, lead: [1, 4], seed: 802 } }),
    L({ id: 'i3', song: 'iki', phrase: 'C', title: 'Kuzu ve Gölgesi', intro: ['İki top aynı kareden geçebilir;', 'orada ayna varsa ikisini de çevirir.'],
        gen: { cross: 0.9, minShare: 2, turnsEach: [1, 3], rows: 8, cols: 8, turns: [3, 6], par: 4, tries: 150000, decoys: 4, walls: 2, spread: 0.75, lead: [1, 4], seed: 803 } }),
    L({ id: 'i4', song: 'iki', phrase: 'D', title: 'Neşe Korosu', isNew: true, intro: ['Yeni nota: Si.', 'Mi Mi Fa Sol Sol Fa Mi Re', 'üstünde Sol Sol La Si Si La Sol Sol.'],
        gen: { cross: 0.9, minShare: 2, turnsEach: [1, 4], rows: 8, cols: 8, turns: [4, 7], par: 5, tries: 150000, decoys: 5, walls: 2, fixed: 1, spread: 0.8, lead: [1, 4], seed: 804 } }),
    L({ id: 'i5', song: 'iki', phrase: 'E', title: 'Kanon', isNew: true,
        intro: ['Yeni: kanon! Altın top aynı melodiye', '8 vuruş geriden girer.', 'Beyaz Mi Fa Sol çalarken', 'altın Do Re Mi Do çalar.'],
        gen: { cross: 0.5, minShare: 2, turnsEach: [2, 4], rows: 9, cols: 9, turns: [4, 7], par: 5, decoys: 5, walls: 2, fixed: 1, spread: 0.8, lead: [1, 4], seed: 805, tries: 80000 } }),
    L({ id: 'i6', song: 'iki', phrase: 'F', title: 'Çan Korosu', intro: ['Final: on bir notalık iki ses.', 'Mi Mi Mi- üstünde Sol Sol Sol-'],
        gen: { cross: 0.9, minShare: 1, turnsEach: [2, 4], rows: 9, cols: 9, turns: [4, 8], par: 6, decoys: 6, walls: 2, fixed: 1, fixedDecoys: 1, spread: 0.75, lead: [1, 4], seed: 806, tries: 150000 } }),
  ];
  // v1 yalnızca cümlenin ilk yarısı: Do Do Sol Sol
  const v1 = LEVELS[0]; v1.notes = ['Do', 'Do', 'Sol', 'Sol']; v1.beats = [1, 1, 1];

  const api = { LEVELS, SONGS, SONG };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else { root.SN_LEVELS = LEVELS; root.SN_SONGS = SONGS; root.SN_SONG = SONG; }
})(this);
