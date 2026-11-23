# Seken Nota: Devam Notu

Bu dosya her çalışma oturumunun sonunda güncellenir ve commit'lenir. Ev ve iş bilgisayarı arasında "nerede kalmıştık?" sorusunun cevabı burada.

## Oyun nedir?
Top okun yönünde gider, üstünden geçtiği notayı çalar. Oyuncu ızgaraya ayna koyar (dokundukça döner: / — \ |, sonra kalkar). Amaç: şarkı cümlesini doğru sırada ve doğru ritimde çaldırmak. Yıldızlar: 1★ doğru notalar, 2★ doğru ritim, 3★ en fazla "par" kadar ayna. Arayüz İngilizce (23 Kasım 2026'dan beri; oyunun ekrandaki adı "Bouncing Notes"); vanilla JS ve canvas kullanılıyor, derleme adımı yok.

## Klasörler
- `oyun/`: asıl oyun. Tarayıcıda `oyun/index.html` dosyasını aç.
  - `bolumler.js`: şarkılar ve bölümler (zorluk eğrisi burada).
  - `haritalar.js`: üretilmiş haritalar (elle düzenleme, `uret.cjs` yazar).
  - `oyun.js`: çizim, ses, sahneler, kayıt (localStorage `sekenNota.dilim.v1`).
- `izgara/`: kurallar (`core.js`), çözücü, harita üretici (`genlib.cjs`), zorluk ölçümü (`zorluk.cjs`). Hem tarayıcı hem Node kullanır.
- Kök dizindeki `index.html` ve `game.js`: ilk fizik prototipi (artık kullanılmıyor).

## Araçlar
- `node oyun/check.cjs`: her bölümün 3★ ile çözülebildiğini doğrular. Değişiklikten sonra mutlaka çalıştır.
- `node oyun/uret.cjs <bölüm-id ...>`: `gen` tarifi olan bölümlere harita üretir. Sırayla çalıştır, paralel çalıştırma (hepsi `haritalar.js`'e yazar). Büyük ve zor bölümler dakikalar sürebilir. Tarif değişirse ya da beğenilmezse `seed` değiştirip yeniden üret.
- Bölüm tarifinin (`gen`) alanları: `rows/cols`, `turns` (yoldaki dönüş sayısı), `par`, `decoys` (tuzak notalar), `walls`, `fixed`/`fixedDecoys` (sabit aynalar), `spread`, `lead`, `bounce` (sekme), `hard` + `cross`/`minCross`/`rev` (kendini kesen yol), `spare` (yedek ayna), `fog` (bölüm alanı, sis), iki top için `minShare`/`turnsEach`.

## İlerleme (28 şarkı, 102 bölüm)
1–6. Parlak Yıldız, Ay Işığında, Mary'nin Kuzusu, Tembel Çocuk, Neşeye Övgü, Çan Sesleri: ana yol, mekanikler sırayla açılır (ayna, es, duvar, sekme, sabit ayna, hızlı top).
7. Usta Turu: sis ve kesişen yollar.
8. İki Ses: iki top, düet ve kanon.
9–12. **Zor şarkılar (23 Kasım 2026'da eklendi):**
   - Daha Dün Annemizin (`dd-1..4`): 9×9 ve 10×10, 11–12 tuzak, çok sabit ayna.
   - Londra Köprüsü (`lb-A..C`): sissiz kesişen yollar, noktalı ritim.
   - Ali Baba'nın Çiftliği (`ab-A, C, D, E`): tekrar eden notalar, sekme; sonuncusu sisli.
   - Sür Sür Kayığı (`row-A..D`, `row-K`): **yeni nota ince Do (`Do'`, harita harfi `D`)**, 6/8 (vuruş = sekizlik), sisli bölüm, final iki toplu kanon.

13–16. **Düet ve kanon şarkıları (23 Kasım 2026'da eklendi):** 16 bölüm, 13'ü iki toplu.
   - When the Saints (`saints-A..D`): A çağrı-cevap (altın top 4 vuruş geriden), B ve D üstten üçlü armoni, C solo (`solo: true`, şarkının armonisini kapatır).
   - Oh! Susanna (`sus-A..D`): A solo, B, C ve D üstten üçlü armoni (altın top ince Do'ya çıkar).
   - Three Blind Mice (`mice-A..D`): A solo, B, C ve D round (altın top bir cümle geriden girer).
   - Morning Mood (`morn-A..C`, `morn-K`): pentatonik kanon, gecikme 2 → 3 → 7 → 4 vuruş.

17–18. **Diyez ve bemol (23 Kasım 2026'da eklendi):**
   - Für Elise (`fe-1..4`): diyezler (G♯, D♯'), on altılık = çeyrek vuruş (`k: 4`, "⚡⚡ very fast ball"); fe-4 sisli.
   - Mountain King (`mk-1..4`): bemol (B♭,) ve D♯; mk-4 final düet, altın top bas partisini çalar. Ödül çalımında La minör akorlar (`chords`).

19–28. **Tonlar (23 Kasım 2026'da eklendi), şarkı başına 3 bölüm (2 solo + 1 düet/kanon):** Auld Lang Syne, Brahms' Lullaby, Amazing Grace (Do majör) · Yankee Doodle (Re majör, F♯ C♯) · Clementine (Fa majör, B♭) · Minuet in G (Sol majör, kalın F♯) · Eine kleine Nachtmusik (Sol majör, akor notalarından kanon) · Spring (Mi majör) · Greensleeves (La minör, ince F) · The Entertainer (kromatik, senkop, on altılık).

## Enstrümanlar
- `oyun.js` `SYNTH`: Music Box, Piano, Guitar ve Harp (Karplus-Strong tel), Violin, Flute, Trumpet, Organ, Marimba, 8-bit. Hepsi Web Audio sentezi, ses dosyası yok. Seçim başlık ekranında (‹ ad ›) ve harita üst çubuğundaki simgede; `save.instrument`'a kaydedilir.
- `playNote(f, vol, when, dur)`: dur ile keman/flüt/trompet/org notayı süresi kadar tutar. `LOUD` = enstrüman başına ses dengesi (testteki RMS ölçümüne göre).
- Yankı: `ac()` içindeki tek gecikme hattı (master'a bağlı, tüm enstrümanları etkiler). 23 Kasım 2026'dan beri 0.11 sn, geri besleme 0.12, ıslak 0.07 (eskisi 0.23 / 0.32 / 0.22, fazla yankılıydı).
- Ödül eşliği (şarkının tamamı / Hear the song): `accompany()` şarkının ölçüsüne göre çalar: güçlü vuruşta bas (aynı akorda ikinci yarıda beşli), zayıf vuruşlarda hafif akor vuruşu (4/4: 2 ve 4, 3/4: 2 ve 3, 6/8: 2-3-5-6), altta yumuşak tutulan akor; son ölçüde tutulan tonik. Akor her yarım ölçüde (4/4, 6/8) ya da ölçüde (3/4) o aralıktaki notalara göre `chords` listesinden seçilir (`chordOf` adı çözer: C, Am, Bb, F#m…). Ölçü bilgisi `bolumler.js` `METER` tablosunda: `meter`, `pickup` (ön vuruş), `rebar` (ölçü her cümlede yeniden kurulur; verideki esler kısaltılmış şarkılar için), `pick` (cümleye özel ön vuruş).

## Tarayıcı testi
- `node oyun/check.cjs --json > cozumler.json` sonra `node oyun/tarayici-test.cjs <çıktı> --cozumler cozumler.json [--oyna id,id] [--resim]`.
- Başsız Chrome/Edge'i DevTools protokolüyle sürer (paket gerekmez): yükleme hataları, enstrümanların çevrimdışı ses ölçümü, her bölümün çözümü oyunun kendi kurallarıyla 3★ mı, gerçek zamanlı oynatma, ekran görüntüleri.
- Git Bash'te Node'a yol verirken `cygpath -m` kullan.

## Nota sistemi
- Harita harfleri (`izgara/core.js` NOTES): d r m f s l t = Do..Si, D = Do', kalın g a b j = Sol, La, Si, Sib,; diyez/bemol 1 3 4 5 6 = Do# Re# Fa# Sol# Sib; ince R 8 M = Re' Re#' Mi'.
- Ekranda harf adları (C D E…, ♯ ♭, ince C', kalın G,), `oyun.js` `NN()`; frekans ve renk nota adından hesaplanır (kalın: koyu renk + beyaz yazı).
- Süreler: `lv.durs` (1 = dörtlük, şarkıda `unit` ile ölçeklenir; Sür Sür Kayığı unit 0.5). Tanıtım kartında ve tek satırlı melodi çubuğunda süre simgesi çizilir (`noteGlyph`).
- Kilit: bir bölüm, öncekini ya da kendisini/sonrakilerden birini bitirdiysen açık (araya bölüm eklenince ilerleme kilitlenmez).

## Oturum geçmişi
- **22 Kasım 2026 (ev):** Fizik prototipi, ızgara sürümü, oyun dilimi (31 bölüm). Devam notu yazılmamıştı.
- **23 Kasım 2026 (iş):** Repo iş bilgisayarına çekildi. İnce Do eklendi (core, genlib, check, oyun: ses, renk, ödül akoru). 4 yeni şarkı ve 16 zor bölüm eklendi. Bölüm başına 2. ses tanımlanabiliyor (`L({ harm })`).

  - Üretim notları: row-B ve row-D ilk denemede üretilemedi (kısa aralıklar 10×10'a yayılamıyor), `k: 2` ile çözüldü. lb-A'nın kolaylık değeri 1.00, yani kendi grubuna göre kolay; bölümün başı olduğu için bilerek bırakıldı. En uzun üretimler lb-C, ab-C ve ab-D (her biri yaklaşık 4–5 dk). `check.cjs`: 47 bölümün hepsi 3★ ile çözülebiliyor, her birinin tek bir 3★ çözümü var.
  - Tarayıcıda henüz oynanıp test edilmedi.

  - Aynı gün: oyunun tamamı İngilizceye çevrildi (arayüz, şarkı/bölüm adları, tanıtım metinleri). Nota adları ekranda harf olarak görünür (C D E F G A B, ince Do = C'); kodda ve haritalarda kimlikler Do/Re/Mi olarak kaldı, çeviri `oyun.js`'teki `NN()` fonksiyonunda. Kayıt anahtarı değişmedi, ilerleme korunur. Şarkılar: Twinkle Twinkle, By the Moonlight, Mary Had a Little Lamb, Are You Sleeping?, Ode to Joy, Jingle Bells, Master Tour, Two Voices, Lightly Row, London Bridge, Old MacDonald, Row Your Boat.
  - Bölüm 39 (ab-A, The Farm) çözümü kullanıcıya verildi: aynalar (satır,sütun 1'den) (2,8) \, (4,8) /, (4,7) /, (8,7) \, (10,9) /.

  - Aynı gün: 4 düet/kanon şarkısı eklendi (16 bölüm, toplam 63). `L()` artık `solo: true` alıyor. İlk üretimde saints-C, sus-B, mice-A ve morn-B üretilemedi. Solo olan ikisi `k: 2` ile, düet olan ikisi gevşek tarifle (minShare 1, turnsEach [1, 3], yeni seed) üretildi. En uzun üretimler: mice-D yaklaşık 6,5 dk, morn-C yaklaşık 6,5 dk. `check.cjs`: 63 bölümün hepsi 3★ ile çözülebiliyor.

  - Aynı gün (3. tur): melodi düzeltmeleri (Old MacDonald kalın oktava iner, Jingle Bells noktalı ritim + eksik Mi + ikinci bitiş, Morning Mood 3–4. cümle, Frère Jacques'a ding dang dong, Ay Işığında ve Neşeye Övgü'ye orta bölüm). Usta Turu (u5) ve İki Ses (i6) eski sade cümleleri tutar, haritaları değişmedi. Yeni bölüm fj-D (kalın notaları tanıtır). Yeniden üretilen haritalar: jb-A, jb-B, jb-D, ab-A, ab-C, ab-E, morn-B, morn-C, morn-K. fe-2, mk-1 ve mk-2 yan yana notalar yüzünden ilk denemede üretilemedi, spread 0.55–0.6 ile çözüldü. `check.cjs`: 72 bölümün hepsi 3★ ile çözülebiliyor.

  - Aynı gün (4. tur): 10 yeni şarkı, 30 bölüm (toplam 102), hepsi ilk denemede üretildi. Yeni notalar: kalın Fa# (`7`), ince Fa (`F`). Ödül akorları tona göre (`chords`: D, Bb, A, B, Em… eklendi). 10 enstrüman. Tarayıcı testi eklendi ve çalıştırıldı: yükleme hatasız, 102/102 bölüm oyunda 3★, 9 bölüm gerçek zamanlı oynatıldı (hepsi 3★), enstrümanların tepe değeri 1'in altında. Testte bulunup düzeltilenler: haritada 28 şarkı noktası ekrandan taşıyordu; uzun düetlerde melodi çubuğundaki harfler üst üste biniyordu (çok küçük dairede artık yalnız renk).

  - Aynı gün (5. tur): kullanıcı enstrümanları dinledi, tınılar iyi ama yankı fazlaydı. Yankı belirgin azaltıldı (Enstrümanlar bölümüne bak). check ve tarayıcı testi temiz. Test çıktısı (`oyun/test-cikti/`) yanlışlıkla commit'lenmişti, depodan çıkarıldı ve .gitignore'a eklendi.

  - Aynı gün (6. tur): ödül çalımında ritimden bağımsız "davul" duyuluyordu: eski akor altlığındaki kalın sinüs bas her 2 vuruşta, ölçüye bakmadan vuruyordu (3/4 ve ön vuruşlu şarkılarda kayık). Yerine ölçüye oturan eşlik yazıldı (Enstrümanlar bölümüne bak). Aynı turda bulunan hata: akor tablosunda D, A, Bb, B yoktu; Yankee Doodle, Clementine, Minuet ve Spring ödül çalımında hata veriyordu (artık akorlar addan üretiliyor). Tarayıcı testine ödül çalımı bölümü eklendi: 28 şarkı hatasız, tepe 0.47–0.68, eşlik toplamın RMS olarak 0.20–0.33'ü, akor sırası yazdırılır.

  - Aynı gün (7. tur, kullanıcının bulduğu hatalar): Old MacDonald B'nin son notası (E-I-E-I-O'nun O'su) 2 → 4 vuruş, sonraki cümleye erken geçmesin. C (Moo Moo) 'G, G, C C C- C C C-' oldu (ikinci G, G, kalktı; ab-C haritası yeniden üretildi, 8 nota). When the Saints ödül ekranı: altın topun cevabı sırasında ekran donuk kalıyordu (yalnız melodi izleniyordu); artık iki sesli şarkılarda altın topun notası altın halkalı ikinci dairede gösterilir. Tarayıcı testine `--odul id,id` eklendi (ödül ekranı gerçek zamanlı: kurulum süresi, ses saati, nota ilerlemesi). 102/102 bölüm oyunda 3★, ab-C gerçek zamanlı 3★.

  - **23 Kasım 2026 (ev):** Orkestra özelliği kuruldu (aşağıya bak). 59 enstrüman bölümü üretildi, `check.cjs` 161/161, tarayıcı testi 161/161 oyunda 3★, gerçek zamanlı oynatılan enstrüman bölümleri 3★, hata yok. Üretimde v2~fl, lamb-A~fl, lamb-D~fl ilk denemede üretilemedi (2 adımlık yol); partileri uzatıldı. Kural: partinin yolu 4 adımdan kısaysa k iki katına çıkar.

## Orkestra (çoklu enstrüman): sistem ve ilk 6 şarkı YAPILDI (23 Kasım 2026, ev)
Nasıl çalışıyor:
- `bolumler.js` `ORCH`: Piyano, Keman (`at: 50`), Çello (`at: 80`, bir oktav aşağı çalar), Flüt (`at: 100`, bir oktav yukarı). Flüt eşiği 110 yerine 100 (piyanoda 102 bölüm var).
- `ARR`: şarkı → enstrüman → cümle → `'Sol:2 Mi:2 r:2 Fa'` (r = es). Toplam süre cümleye eşit değilse yükleme hata verir. Birleşik cümlelerin (DD, AB…) partisi tek cümlelerden kurulur (`splitKey`, nota ve süre eşleşmesiyle).
- Enstrüman bölümleri otomatik kurulur (`<piyano-id>~vn/~vc/~fl`, `LEVELS`'in sonuna eklenir; piyano sırası değişmez). En az 3 nota gerekir (moon-A flütü 2 nota, kurulmadı). v1 (`noArr`) atlanır, Twinkle A için v2 kullanılır. Tarif piyano bölümünden: yeni seed (`seed × 10 + 1/2/3`), iki top alanları çıkarılır. Toplam 59 bölüm (keman 20, çello 20, flüt 19).
- Oyunda: top partiyi enstrümanın sesiyle çalar, piyano melodisi (ve varsa altın topun sesi) eşlik eder. Partinin baştaki esi (`lv.delay`) kadar sonra girmesi gerekir; top erken notaya varırsa kalkışı geciktirilir. Başarısız denemede eşlik susar.
- Harita: üstte sekmeler (Piano / Violin / Cello / Flute), kilitli sekmede eşik görünür. Enstrüman bölümü, enstrüman açık ve piyano karşılığı bitmişse açılır. "Next" aynı sekmede ilerler. Yıldız sayacı sekmeye göre.
- 10'lu ses seçici kaldırıldı. Başlık ekranında orkestra satırı var (dokununca örnek arpej). `SYNTH`'e `cello` eklendi.
- Ödül çalımı: bitirilen enstrüman bölümlerinin partileri ilgili cümlelerde çalar. Bir enstrümanın şarkıdaki tüm bölümleri bitince bölümü olmayan cümleler (moon C/D, ode D, jb B2…) de çalar. Çello çalarken sentez bas susar. Ekranda çalan enstrümanların simgeleri parlar.
- Test için: `oyun/index.html?acik` tüm enstrümanları ve ödül partilerini açar. Tarayıcı testinde `--acik` ve `--sekmeler violin,cello,flute`.

## Orkestra planı (ilk karar notları, 23 Kasım 2026, iş)
Kullanıcı kodlamayı ve yapılandırmayı ev bilgisayarında yapmak istedi. Aşağıdaki plan uygulandı (yukarıya bak); 7. şarkıdan sonrasının düzenlemesi henüz yazılmadı.

**Kullanıcının kararları:**
- Her şarkı çoklu enstrümanla çalınabilir olacak. Şarkılar buna uygun düzenlenecek (bestelenecek).
- Başta yalnızca piyano açık, oyuncu piyano melodisini çalar (bugünkü bölümler).
- Belli bir noktada sırayla yeni enstrümanlar açılır: **Piyano → Keman (50. bölüm) → Çello (~80) → Flüt (~110)**. Her biri şarkıda ayrı bir rol üstlenir: piyano melodi, keman karşı ezgi, çello bas, flüt üst ses. Eşikler sonra ayarlanabilir; piyanoda şu an 102 bölüm olduğundan flüt eşiği yeniden düşünülmeli. Davul, bonus ritim bölümlerine kalır (Fikir havuzuna bak).
- Oyuncu, piyanosunu bitirdiği şarkıların üzerine yeni enstrümanın partisini çalar.
- Yerleşim: **şarkı haritasında enstrüman sekmeleri** (Piyano / Keman / Çello / Flüt). Kilitli sekmede kilit ve eşik gösterilir. Ana ilerleme bozulmaz.
- **10'lu ses seçici kalkacak** (başlık ekranı ve harita üst çubuğundaki simge). Enstrüman, partinin rolünden gelir.
- **Bölüm sayısı besteye göre:** her bölümde her enstrüman olmak zorunda değil. Örnek: 4 cümlelik bir şarkıda keman 2. ve 3. cümlede, flüt 1. ve 3. cümlede, çello 2. ve 4. cümlede olabilir; ya da hepsi her cümlede.

**Uygulama planı (kod incelenerek çıkarıldı):**
1. Veri (`bolumler.js`): şarkıya `arr = { violin: { A: '...', B: '...' }, cello: {...}, flute: {...} }` eklenir. Anahtarlar cümle anahtarları, değerler `line()` biçiminde ama es (`r:2`) destekli. Baştaki es = gecikme (`delay`, harm'daki gibi), aradaki es = önceki notanın süresine eklenir. Birleşik cümleler (AB, CD, AAB…) tek cümlelerin partileri art arda eklenerek kurulur. Birleşik anahtarın hangi cümlelerden oluştuğu nota dizilerinin eşleşmesinden (DP) bulunabilir ya da `cat` çağrıları kaydedilebilir.
2. Yazım aralığı: partiler ızgaranın nota kümesinde (SN.NOTES) yazılır, çalarken enstrümana göre oktav kaydırılır: çello −12 (f/2), flüt +12, keman yazıldığı gibi. Yeni nota harfi gerekmez.
3. Bölümler: her piyano bölümünün cümlesi için, düzenlemede o enstrümanın partisi varsa (en az 2–3 nota) bir enstrüman bölümü otomatik kurulur. Kimlik `<piyano-id>~vn` / `~vc` / `~fl`, alanları `inst`, `base` (piyano bölümü). (Şarkı, cümle, enstrüman) başına tek bölüm olur (v1 ile v2 aynı cümle, çift kurulmasın). Usta Turu ve İki Ses (derleme şarkılar) `arr` almaz.
4. Üretim: enstrüman bölümünün `gen` tarifi piyano bölümünden türetilir (yeni seed; iki top alanları minShare/turnsEach çıkarılır; elle çizilmiş v1/v2 için varsayılan küçük tarif). `uret.cjs` palette'ine `arr` notaları da eklenir. check.cjs ve uret.cjs LEVELS'i dolaştığı için kendiliğinden kapsar.
5. Oynanış: enstrüman bölümünde top partiyi çalar, piyano melodisi (ve varsa altın topun 2. sesi) **eşlik olarak otomatik** çalar. Hizalama: topun ilk notası zamanı − delay × k adım = cümlenin başı. Gecikme büyükse `lead` artırılır. `playTarget` (Listen) de partiyi eşlikle birlikte çalar.
6. İlerleme kodu: `unlocked(i)`, `songLevels`, `songDone`, `currentSong`, `totalStars`, harita düğümleri, kazanma ekranındaki "Next" (`li + 1`) ve başlıktaki "Level N" bugün tüm LEVELS dizisine bakıyor. Bunlar piyano bölümleri (`!l.inst`) üzerinden çalışacak şekilde ayrılmalı, enstrüman bölümleri için ayrı sıra ve "sonraki" mantığı kurulmalı. Kilit: enstrüman açık (piyanoda bitirilen bölüm sayısı ≥ eşik) VE piyano karşılığı bitmiş.
7. Ses: `playNote` enstrümanı parametre olarak alır, piyano bölümleri 'piano' kullanır. `SYNTH`'e çello eklenir (koyu, yavaş girişli yaylı). Ödül çalımında melodi, harm ve **oyuncunun bitirdiği enstrüman bölümlerinin partileri** birlikte çalar (parça parça kilit açılımı). Çello açıldığında sentez bas susturulur, akor vuruşu ve altlık kalabilir.
8. Beste: 28 şarkı × 3 enstrüman. Önerilen sıra: önce sistem + ilk 6 şarkı (star, moon, lamb, fj, ode, jb) tam düzenleme ile denenir, beğenilirse kalan şarkılar sonraki oturumlarda yazılır.
9. Test: tarayıcı testine enstrüman bölümü oynatma (eşlik hizası), sekmeler ve kilitler için ekran görüntüsü eklenir. Ödül testi yeni partilerle tepe ve hata ölçer.

## Fikir havuzu (karar verilmedi, 23 Kasım 2026)
Kullanıcı düşünüp karar verecek. Sıralama Claude'un önerisi.

**Önerilen sıra:** 1) Kulak modu, 2) Prizma, 3) Diyez/bemol kapısı.

Yeni mekanikler (bölüm içi):
- Prizma (bölücü): top ikiye ayrılır, tek toptan düet/armoni çıkar. İki Ses'in doğal devamı.
- Diyez/bemol kapısı: içinden geçen top bir sonraki notayı yarım ses (ya da oktav) kaydırır; aynı nota karesi iki farklı nota olur.
- Hız karesi: top bundan sonra yarım/çift hızla gider; ritim yıldızı hız karelerinin yerleşimiyle kazanılır (noktalı ritim, on altılık).
- Dönen ayna: her çarpışta 90° döner; kendini kesen yollarda ilk ve ikinci geçiş farklı yöne gider.
- Kilitli kapı: belli bir nota çalınınca açılan duvar.
- Işınlayıcı çifti.

Zorluk seviyeleri (mevcut 102 bölümün üstüne):
- Kulak modu: renkler ve harfler gizli, kareye dokununca yalnız ses. Yeni harita gerekmez.
- Kör koşu: yol önizlemesi kapalı; başarana 4. "usta yıldızı".
- Kolay mod: fazladan ayna, ilk aynanın yeri ipucu.

İçerik ve tekrar oynanabilirlik:
- Günlük bulmaca: tarihten seed, `uret.cjs` ile; seri sayacı.
- Şarkı turu: bir şarkının tüm bölümleri arka arkaya, sonunda şarkı tek parça.
- Serbest mod / bölüm editörü: oyuncu melodi yazar, üretici harita kurar, paylaşım kodu.
- Ödül olarak enstrüman açma (şu an 10'u da baştan açık).

Kullanıcının fikirleri:
- Şarkıları daha çok enstrümanla çalmak (topluluk/orkestra düzenlemesi). Uygulama notu: `accompany()` bas, akor vuruşu ve altlık olaylarını zaten üretiyor. Bunlar ham `tone()` yerine `SYNTH` enstrümanlarına yönlendirilebilir (bas: gitar/marimba, akor: piyano/arp, altlık: org/keman) ve ölçüye oturan hafif bir davul (gürültüden sentez: kick, snare, hi-hat) eklenebilir. Şarkıya göre hazır düzenler olabilir (klasik: yaylı + arp, halk: gitar + flüt, 8-bit). Yıldız topladıkça "orkestraya" yeni çalgı katılabilir. Hepsi sentez, indirme boyutu değişmez.
- Bonus ritim bölümleri: şarkı çalarken oyuncu ritme tıklayarak eşlik eder, isabete göre puan/para kazanır. Notlar: zamanlama AC saatiyle ölçülür (Mükemmel ±50 ms, İyi ±100 ms); kulaklık/telefon gecikmesi için kalibrasyon ekranı gerekir (`AudioContext.outputLatency` + "vuruşa dokun" ayarı). Zorluk: vuruş (kolay), 2. ve 4. vuruşa alkış (orta), melodinin ritmi (zor). Oyunun kimliğine uygun görsel: top aynalara doğru gider, dokununca seker. Oyunda henüz para yok; ne işe yarayacağı (enstrüman, tema, ipucu) birlikte tasarlanmalı.

## Sıradaki adım
- **Orkestrayı dinle ve oyna** (`oyun/index.html?acik`): partiler kulağa iyi geliyor mu (özellikle Frère Jacques'ta kemanın kanonu), çello sesi, ödül çalımında dört enstrüman birlikte. Gecikmeli girişli flüt bölümleri (v2~fl, jb-A~fl 8 vuruş) anlaşılır mı? Melodi şeridinde baştaki es henüz gösterilmiyor, yalnız tanıtım kartında yazıyor.
- Beğenilirse: kalan 22 şarkının (Usta Turu ve İki Ses hariç) düzenlemesini `ARR`'a yazmak, sonra `node oyun/uret.cjs` (haritası olmayanları üretir).
- Eşikler (50 / 80 / 100) ve çello simgesi (dik çizilmiş keman) sonra ayarlanabilir.
- Fikir havuzundan (yukarıda) hangilerinin yapılacağına kullanıcı karar verecek.
- Ödül eşliğini dinle (Hear the song): ritme oturuyor mu, yüksekliği iyi mi? 3/4 şarkılar (Lullaby, Amazing Grace, Clementine, Greensleeves) ve ön vuruşlular (Auld Lang Syne, Saints, Spring) özellikle. Akor seçimi kulağa yanlış gelen yer olursa `METER`/`chords` ayarlanır.
- Yeni yankı ayarını dinle: hâlâ fazlaysa ıslak sinyal 0.04'e inebilir, tamamen kuru isteniyorsa yankı hattı kaldırılabilir.
- Tarayıcıda dene: süre simgeleri yerinde mi, kalın notalar okunuyor mu, ⚡⚡ on altılık hızı oynanabilir mi?
- Yeni düet/kanon bölümlerini tarayıcıda oyna: kanonlar kulağa iyi geliyor mu (özellikle Three Blind Mice round'u ve 2 vuruşluk Morning Mood)? 13 notalı mice-C fazla uzun mu?
- İngilizce metinleri tarayıcıda kontrol et: uzun satırlar kartlara sığıyor mu?
- Yeni 16 bölümü tarayıcıda oyna: zorluk sırası doğru mu, haritalar okunaklı mı (10×10'da kareler yaklaşık 38 px)? İnce Do'nun rengi (açık pembe) Si'den ayırt ediliyor mu?
- Beğenilmeyen haritaları `seed` değiştirip yeniden üret.
- Fikirler: zor şarkılar için yeni bir mekanik; Sür Sür Kayığı ödül çalımını kanon olarak çalmak; ana menüde zor bölüme geçiş göstergesi.
