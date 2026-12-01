# Seken Nota: Devam Notu

Bu dosya her çalışma oturumunun sonunda güncellenir ve commit'lenir. Ev ve iş bilgisayarı arasında "nerede kalmıştık?" sorusunun cevabı burada.

## Oyun nedir?
Top okun yönünde gider, üstünden geçtiği notayı çalar. Oyuncu ızgaraya ayna koyar (dokundukça döner: / — \ |, sonra kalkar). Amaç: şarkı cümlesini doğru sırada ve doğru ritimde çaldırmak. Yıldızlar: 1★ doğru notalar, 2★ doğru ritim, 3★ en fazla "par" kadar ayna. Arayüz İngilizce (23 Kasım 2026'dan beri; oyunun ekrandaki adı "Bouncing Notes"); vanilla JS ve canvas kullanılıyor, derleme adımı yok.

## Klasörler
- `oyun/`: asıl oyun. Tarayıcıda `oyun/index.html` dosyasını aç.
  - `bolumler.js`: şarkılar ve bölümler (zorluk eğrisi burada).
  - `haritalar.js`: üretilmiş haritalar (elle düzenleme, `uret.cjs` yazar).
  - `oyun.js`: çizim, ses, sahneler, kayıt (localStorage `sekenNota.dilim.v1`).
- **Test modu:** `oyun/index.html?all` → tüm bölümler, şarkılar ve sesler açık, başlıkta "TEST MODE" yazar. Kayda yazılmaz (`oyun.js` `ALL_OPEN`); `?all` kaldırılınca normal ilerleme. Bu modda bitirilen bölümler yine kayda geçer.
- `izgara/`: kurallar (`core.js`), çözücü, harita üretici (`genlib.cjs`), zorluk ölçümü (`zorluk.cjs`). Hem tarayıcı hem Node kullanır.
- Kök dizindeki `index.html` ve `game.js`: ilk fizik prototipi (artık kullanılmıyor).

## Araçlar
- `node oyun/cozum-yaz.cjs [id ...]`: joker çözümlerini `cozumler.js`'e yazar (harita değişince çalıştır).
- `node oyun/check.cjs`: her bölümün 3★ ile çözülebildiğini doğrular. Değişiklikten sonra mutlaka çalıştır.
- `node oyun/uret.cjs <bölüm-id ...>`: `gen` tarifi olan bölümlere harita üretir. Sırayla çalıştır, paralel çalıştırma (hepsi `haritalar.js`'e yazar). Büyük ve zor bölümler dakikalar sürebilir. Tarif değişirse ya da beğenilmezse `seed` değiştirip yeniden üret.
- Bölüm tarifinin (`gen`) alanları: `rows/cols`, `turns` (yoldaki dönüş sayısı), `par`, `decoys` (tuzak notalar), `walls`, `fixed`/`fixedDecoys` (sabit aynalar), `spread`, `lead`, `bounce` (sekme), `hard` + `cross`/`minCross`/`rev` (kendini kesen yol), `spare` (yedek ayna), `fog` (bölüm alanı, sis), iki top için `minShare`/`turnsEach`.

## İlerleme (64 şarkı, 227 bölüm + kulak modunda Golden Ear, 6 bölüm)
**2 Aralık 2026 değişiklikleri: en alttaki "Oturum: 2 Aralık 2026" bölümü (ana ekran, diller, nota sistemleri, bonuslar, yeni eserler, doldurulmuş haritalar).** **1 Aralık 2026 değişiklikleri için aşağıdaki "Oturum: 1 Aralık 2026" bölümüne bak** (bölüm numaraları kaydı: Ay Işığında'ya bölüm eklendiği için eski 51. bölüm şimdi 53.).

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

29. **Prism (27 Kasım 2026'da eklendi, `pr-1..5`):** tek top prizmada ikiye ayrılır. pr-1 Twinkle, pr-2 Mary's Lamb, pr-4 Ode to Joy: altın top 2 vuruş sonra üstten üçlü armoniyle girer. pr-3 Three Blind Mice round (4 vuruş), pr-5 Frère Jacques round (8 vuruş). Izgara 7×7'den 9×9'a kadar, hepsi par'da tek çözümlü.

30–34. **Yeni şarkılar (27 Kasım 2026, Prism'den sonra), 17 bölüm:**
   - Sakura (`sak-1..3`): Miyako-bushi beş notalı dizi (La Si Do Mi Fa), La minör akorlar; sak-3 kesişen yol, yedek yok.
   - We Wish You a Merry Christmas (`wish-1..4`): 3/4, ön vuruşlu, ince Fa'ya çıkar; wish-4 kesişen yol (14 nota).
   - Silent Night (`sil-1..4`): 6/8, vuruş = sekizlik, uzun notalar; sil-3 prizmalı düet (altın top alttan üçlü alto, 4 vuruş geriden).
   - Turkish March (`tur-1..3`): on altılıklar (⚡⚡), **yeni nota kalın Sol# (`Sol#,`, harita harfi `2`)**; tur-3 23 nota, kesişen yol.
   - Canon in D (`can-1..3`): Re majör, can-2 sekizlik varyasyon; can-3 final prizmalı gerçek kanon (altın top tema, 8 vuruş geriden, beyaz varyasyon).

35–50. **2. parti (27 Kasım 2026), 45 bölüm, hepsi tek 3★ çözümlü:** This Old Man (`om`), Alouette (`al`), Itsy Bitsy Spider (`its`, 6/8; `sp-` Spring'in kimliği), Michael Row the Boat (`mr`), Happy Birthday (`hb`, 3/4), Camptown Races (`ct`), Deck the Halls (`dk`), Joy to the World (`joy`, sekizlik birim), La Cucaracha (`cuc`), Drunken Sailor (`ds`, Dorian), Scarborough Fair (`sc`, Dorian 3/4), Goin' Home (`gh`, Dvořák; gh-3 prizmalı alto, 2 vuruş geriden), Swan Lake (`sw`), Can-Can (`cc`), Prelude in C (`pre`, Bach arpejleri), Beethoven's Fifth (`b5`, final).
   - **Yeni notalar: bemoller** Mi♭ (`e`), La♭ (`A`), ince Mi♭ (`X`). Ekranda E♭ A♭ E♭'.
   - Tarif kalıpları `bolumler.js`'te: `G9` (orta), `G10` (büyük), `GH` (kesişen yol, yedeksiz); ikinci argüman alanları ezer.
   - mr-3 (23 nota) `GH` ile üretilemedi; `G10(3808, { turns: [5, 8], par: 6 })` ile üretildi (kesişen yol değil).
   - Melodiler hafızadan yazıldı, kulakla doğrulanmadı. En az emin olunanlar: This Old Man D cümlesi, Scarborough Fair son satır ritmi, La Cucaracha ölçüsü, Can-Can B'nin bitişi, Alouette hece dağılımı.

## Prizma (27 Kasım 2026)
- Harita harfleri: `P` (/ eğimli), `Q` (\ eğimli). Sabit parça, oyuncu ayna koyamaz.
- Kural: beyaz top prizmadan **ilk** geçişinde ikiye ayrılır. Beyaz düz devam eder, altın top prizmanın eğimindeki aynadan sekmiş gibi 90° sapar. Sonra prizma iki topu da düz geçirir. Beyaz prizmaya varmadan şarkısını bitirirse altın top doğmaz (`outcome: 'nosplit'`).
- Altın top prizmada doğduğu için **girişi beyazın yoluna bağlı**: altın topun ilk notası, beyazın ilk notasından tam `delay` adım sonra gelmeli. Yanlışsa ritim yıldızı gider, ipucu "Gold ball comes in N squares too late/early". Eski düetlerde toplar ayrı kalkıp oyun tarafından hizalanıyordu; prizmada hizalama bulmacanın parçası.
- Kod: `core.js` `PRISMS`, `simulate` → `res.split`, `prismG` / `simPrism` / `simAll` / `entryOff`. Altın topun adımları kendi doğuşundan sayılır, `res.t0` beyazın saatinde doğuş anı. Çözücü giriş vuruşuna göre budar. Üretici: tarifte `prism: true` ve `prismGap: [en az, en çok]` (prizma ile altın topun ilk notası arası adım); `pickSplit` beyazın yolunda notasız, düz geçilen, ilk kez girilen bir kare seçer. Bölümün `harm` gecikmesi > 0 olmalı.
- Oyun: gökkuşağı elmas (`drawPrism`), ayrılmada ışıltı sesi (`playSplit`) ve parçacık; altın top ayrılana dek görünmez. Tarayıcı testi: `rhythmAll` giriş vuruşunu da sayar; yeni `--ara id,id` oynatmanın %25/50/75'inden ekran görüntüsü alır.
- k=1 kanonlarda beyazın yolu neredeyse hep nota olduğundan prizmaya uygun kare az: pr-5 `prismGap: [1, 8]` ile üretilemedi, `[1, 14]` ile üretildi.

## Enstrümanlar
- `oyun.js` `SYNTH`: Music Box, Piano, Guitar ve Harp (Karplus-Strong tel), Violin, Flute, Trumpet, Organ, Marimba, 8-bit. Hepsi Web Audio sentezi, ses dosyası yok. Hepsi aynı melodiyi çalar, yalnız tını değişir. Seçim başlık ekranında (‹ ad ›) ve harita üst çubuğundaki simgede; `save.instrument`'a kaydedilir.
- **Ses kilitleri (23 Kasım 2026):** Music Box ve Piano bedava. Diğer 8 ses toplam yıldızla açılır: Guitar 20, Harp 40, Marimba 60, Flute 90, Violin 120, Organ 160, Trumpet 200, 8-bit 250 (en çok 507 yıldız var, 50 şarkıyla). Her biri $0.99'a hemen satın alınabilir. Prototipte ödeme yok, satın alma yalnızca `save.owned`'a yazar. Başlıktaki seçici kilitli sesleri de gezer ve dinletir (önce duy, sonra al); kilitli seste ortaya dokununca satın alma paneli açılır. Harita simgesi yalnız açık sesleri gezer. Yıldızla yeni ses açılınca kazanma ekranında "🔓 New sound" yazar. Eşikler ve fiyat `INSTRUMENTS` dizisinde (`stars`, `price`).
- `playNote(f, vol, when, dur)`: dur ile keman/flüt/trompet/org notayı süresi kadar tutar. `LOUD` = enstrüman başına ses dengesi (testteki RMS ölçümüne göre).
- Yankı: `ac()` içindeki tek gecikme hattı (master'a bağlı, tüm enstrümanları etkiler). 23 Kasım 2026'dan beri 0.11 sn, geri besleme 0.12, ıslak 0.07 (eskisi 0.23 / 0.32 / 0.22, fazla yankılıydı).
- Ödül eşliği (şarkının tamamı / Hear the song): `accompany()` şarkının ölçüsüne göre çalar: güçlü vuruşta bas (aynı akorda ikinci yarıda beşli), zayıf vuruşlarda hafif akor vuruşu (4/4: 2 ve 4, 3/4: 2 ve 3, 6/8: 2-3-5-6), altta yumuşak tutulan akor; son ölçüde tutulan tonik. Akor her yarım ölçüde (4/4, 6/8) ya da ölçüde (3/4) o aralıktaki notalara göre `chords` listesinden seçilir (`chordOf` adı çözer: C, Am, Bb, F#m…). Ölçü bilgisi `bolumler.js` `METER` tablosunda: `meter`, `pickup` (ön vuruş), `rebar` (ölçü her cümlede yeniden kurulur; verideki esler kısaltılmış şarkılar için), `pick` (cümleye özel ön vuruş).

## Tarayıcı testi
- `node oyun/check.cjs --json > cozumler.json` sonra `node oyun/tarayici-test.cjs <çıktı> --cozumler cozumler.json [--oyna id,id] [--resim]`.
- Başsız Chrome/Edge'i DevTools protokolüyle sürer (paket gerekmez): yükleme hataları, enstrümanların çevrimdışı ses ölçümü, her bölümün çözümü oyunun kendi kurallarıyla 3★ mı, gerçek zamanlı oynatma, ekran görüntüleri.
- Git Bash'te Node'a yol verirken `cygpath -m` kullan.

## Nota sistemi
- Harita harfleri (`izgara/core.js` NOTES): d r m f s l t = Do..Si, D = Do', kalın g a b j = Sol, La, Si, Sib,; diyez/bemol 1 3 4 5 6 = Do# Re# Fa# Sol# Sib; ince R 8 M = Re' Re#' Mi'; 7 = Fa#,, 2 = Sol#,, F = Fa', e A X = Mib Lab Mib'; **1 Aralık 2026: i = Mi, (kalın Mi), c = Do#' (ince Do#)**.
- Ekrandaki işaretler: kesme (C') bir oktav ince, virgül (G,) bir oktav kalın. İlk kez Ay Işığında'nın yeni bölümünde (moon-CD) anlatılır; ince/kalın nota olan her bölümün tanıtım kartının altında kısa açıklama satırı var.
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

## Orkestra denemesi: kaldırıldı (23 Kasım 2026, ev)
Keman (karşı ezgi), çello (bas) ve flüt (üst ses) partileriyle 59 enstrüman bölümü, harita sekmeleri ve ödülde orkestra yapıldı (commit c3b6ba2). Kullanıcı dinledi: eklenen partiler şarkıların orijinalini çok bozuyordu. Commit geri alındı (fa5d859). Yerine aynı notalar için satın alınabilir/kilidi açılabilir ses seçenekleri geldi (Enstrümanlar bölümüne bak). Kod geri lazım olursa: `git show c3b6ba2`.

## Oturum: 27 Kasım 2026 (iş)
- **4. tur (aynı gün):** Repo çekildi (iş bilgisayarından 4 commit). Kulak modu eklendi (yukarıdaki bölüme bak). Tarayıcı testi `--kulak`: v2 ve pr-1 kulak modunda 3★, normal kayıt değişmedi, çalışma hatası yok.
- Repo çekildi (ev bilgisayarından 3 commit: orkestra denemesi, geri alınması, ses kilitleri). Prizma mekaniği ve 5 bölümlük Prism şarkısı eklendi. check: 107/107 3★. Tarayıcı testi: 107/107 bölüm oyunda 3★, pr-1..5 gerçek zamanlı 3★, Prism ödül çalımı hatasız, ara ekran görüntülerinde altın top prizmada doğuyor ve kanona doğru vuruşta giriyor.

- Aynı gün (2. tur): 5 yeni şarkı, 17 bölüm (toplam 124), hepsi tek 3★ çözümlü. Tam `check.cjs` artık 10 dakikadan uzun sürüyor (çıktıyı `tail`'e bağlama, arka planda çalıştır; yeni bölümlerden en yavaşı sak-2, yaklaşık 40 sn). Tarayıcı testi: 124/124 bölüm oyunda 3★, yeni 17 bölüm gerçek zamanlı 3★, 5 yeni şarkının ödül çalımı hatasız, sil-3 ve can-3 ara görüntülerinde altın top prizmada doğuyor. Haritada 34 şarkı noktası sığıyor ama sınırda; daha fazla şarkı eklenirse nokta satırı küçültülmeli ya da sayfalanmalı.

- Aynı gün (3. tur): 16 şarkı, 45 bölüm daha (toplam 50 şarkı, 169 bölüm). Üretim hızlıydı (en uzunu pre-3, 87 sn). Harita sayfasında şarkı noktaları 30'u geçince iki satır (`oyun.js` harita noktaları). Tarayıcı testi: 169/169 oyunda 3★, yeni 45 bölüm gerçek zamanlı 3★, 16 ödül çalımı hatasız. Küçük not: Happy Birthday ödül eşliğinde ön vuruş C akoruyla başlıyor (G olmalı); gerekirse `chords` sırası ya da akor seçimi ayarlanır.

## Kulak modu (27 Kasım 2026)
- Haritanın üst çubuğunda 👂 anahtarı (ilk şarkı bitince görünür; test modunda hep). Açıkken yalnız **normal modda bitirilmiş** bölümler oynanır; yıldız sayacı kulak yıldızlarını gösterir.
- Bölümde: nota kareleri gri ve harfsiz (♪), melodi şeridi gri daireler (ritim ve süre simgeleri görünür), önizleme rozetleri, durum satırı ipuçları ve ▶ nabzı yok. Yol önizlemesi (çizgi) görünür.
- Alt çubuk: 🎧 Listen, **👂 Hear** (açıkken kareye dokunmak ayna koymaz, yalnız notayı çalar), ▶, ↺.
- Başarısızlıkta nota adı yok ("Note 3 was the wrong note", ritim ipucu "Note 2 → 3 needs N squares"). Oynatmada parçacıklar nötr renk.
- Yıldızlar normal kurallarla (sisli bölümde deneme sayısı), ayrı kayıt: `save.ear[id]`. Sis önizleme yardımı ayrı anahtar (`save.assisted['ear:'+id]`). Kazanınca renkler açılır, başlık "Golden ear!"; Next sonraki kulakla oynanabilir bölüme gider; şarkı ödül çalımı tetiklenmez.
- Kod: `oyun.js` `earMode`, `hearOn`, `earOn()`, `earPlayable()`, `bestOf()`, `akey()`. `earMode` kaydedilmez (sayfa yenilenince kapalı).
- Test: `node oyun/tarayici-test.cjs <çıktı> --cozumler <json> --kulak` (v2 ve pr-1 çözümleri json'da olmalı): harita, gri bölüm, dinleme, çözüm, kazanma ekranı görüntüleri.
- Melodi şeridinde her topun **ilk notası** renkli ve harfli (başlangıç ipucu, kullanıcı istedi).
- **Kulak yıldızlarının ödülleri** (kullanıcı üçünü seçti, normal yıldızdan ayrı):
  1. **Yalnız kulakla açılan sesler** (satılmaz): Celesta 30, Kalimba 70, Steel Drum 120, Choir 180 kulak yıldızı (`INSTRUMENTS` `ear` alanı). Başlıkta kilitliyken dinlenir, satın alma paneli açılmaz.
  2. **Şarkı rozeti + altın düzen:** bir şarkının bütün bölümleri kulakla 3★ → başlıkta 🏅, haritada altın nokta, "🏅 Hear the song" şarkıyı **altın düzenle** çalar (`accompany(..., gold)`: gitar bas, yarım vuruşlarda arp akoru; 6/8'de sekizlik). Rozet kazanılınca kazanma ekranında yazar, düğme ödül çalımına gider.
  3. **Kulak Ustası (Golden Ear) şarkısı** (`kulak`, `earOnly: true`, `ek-1..6`): yalnız kulak modu haritasında, son şarkıdan sonra. Eşikler 6 / 24 / 54 / 96 / 150 / 220 kulak yıldızı (`earStars`). İlk nota ipucu yok, 👂 Hear dokunuşu sınırlı (6 / 6 / 5 / 5 / 4 / 3, `hears`). Melodiler: Twinkle A, Lamb A+B, Frère Jacques A+B, Ode A+C, Jingle A+D, Twinkle tamamı (21 nota). Haritalar G9/G10, hepsi par'da tek çözümlü (ek-6 üretimi ~50 sn).
- Kod: `MAIN_SONGS` / `MAIN_LV` normal liste (earOnly hariç; yıldız paydası, şarkı sayısı, harita). `songEarDone()`, `hearsLeft`, `levelNo()` (Kulak Ustası kendi içinde 1..6).
- Koro sesi: tiz notalar ilk biçimleyiciye (700 Hz) oturup çok yükseliyordu; frekansa göre kısılıyor. Tepe 0.37–0.48.
- Test `--kulak` artık rozet, altın düzen, Kulak Ustası eşikleri, sınırlı dinleme ve ek-1..6 çözümlerini de dener (json'da v2, pr-1, star bölümleri ve ek-1..6 olmalı).

## Jokerler (27 Kasım 2026)
- Bölümde üst çubukta 💡 düğmesi (rozet: toplam joker) → joker paneli:
  - **💡 Mirror hint:** çözümdeki ilk eksik aynayı doğru yere koyar, altın halkalı ve **kilitli** (dokununca kalkmaz, Clear da tutar). Ayna sınırı doluysa yanlış bir aynayı kaldırır. Bütün doğru aynalar yerindeyse fazlalıkları kaldırır.
  - **🔑 Full solution:** bütün çözüm aynalarını kilitli koyar.
- Joker kullanılan girişte yıldızlar **gri** (`assisted`), kazanma başlığı "Solved!", ipucu "Joker used · grey stars, not ranked". Temiz (renkli) kayıt jokerli daha çok yıldızla ezilmez; jokersiz çözüm gri kaydı her zaman ezer. Kulak modunda da çalışır.
- Stok `save.jokers`: başta 3 💡 + 1 🔑; bir şarkı ilk kez bitince +1 💡; panelde "📺 Watch an ad: +1 💡" ve "5 💡 + 2 🔑 · $0.99" (prototip: reklam ve ödeme yok). Test modunda (`?all`) sınırsız.
- Çözümler `oyun/cozumler.js` (`window.SN_SOLS`), `node oyun/cozum-yaz.cjs [id ...]` üretir (tamamı 10+ dk). **Harita yeniden üretilince (uret.cjs) o bölüm için cozum-yaz.cjs'i de çalıştır**, yoksa ipucu eski haritanın aynasını koyar.
- Test: `node oyun/tarayici-test.cjs <çıktı> --joker` (v2: panel, ipucu, kilit, tam çözüm, gri yıldız, temiz kaydın korunması).
- Karar bekleyen: gri yıldızlar ses kilitlerine sayılıyor (şu an sayılıyor); joker fiyatları ve şarkı başı ödül miktarı.

## Fikir havuzu (karar verilmedi, 23 Kasım 2026)
Kullanıcı düşünüp karar verecek. Sıralama Claude'un önerisi.

**Önerilen sıra:** 1) Diyez/bemol kapısı. (Prizma ve Kulak modu 27 Kasım 2026'da yapıldı.)

Yeni mekanikler (bölüm içi):
- ~~Prizma (bölücü)~~: yapıldı (29. şarkı, yukarıdaki Prizma bölümüne bak).
- Diyez/bemol kapısı: içinden geçen top bir sonraki notayı yarım ses (ya da oktav) kaydırır; aynı nota karesi iki farklı nota olur.
- Hız karesi: top bundan sonra yarım/çift hızla gider; ritim yıldızı hız karelerinin yerleşimiyle kazanılır (noktalı ritim, on altılık).
- Dönen ayna: her çarpışta 90° döner; kendini kesen yollarda ilk ve ikinci geçiş farklı yöne gider.
- Kilitli kapı: belli bir nota çalınınca açılan duvar.
- Işınlayıcı çifti.

Zorluk seviyeleri (mevcut 102 bölümün üstüne):
- ~~Kulak modu~~: yapıldı (yukarıdaki Kulak modu bölümüne bak).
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
- **1 Aralık 2026 değişikliklerini dene** (aşağıdaki oturum bölümü): düet düğmesi (i1'den başlayarak) anlaşılır ve keyifli mi; uzun notalar müzik kutusu/piyanoda yeterince uzun mu; yeni bölümler (moon-CD, ode-D, bl-4, ag-4, sak-4) ve Turkish March II–III, The Entertainer II; çıkartma albümü (haritada 📒) ve kazanma ekranındaki bilgiler.
- **Kullanıcıya sorulan:** Eine kleine Nachtmusik için "4 bölüm var, 3 çalınıyor" denmişti; şarkıda 2 cümle (A, B) ve 3 bölüm var (A, B kanon, AB final). Kastedilen gerçek eserin devamıysa (5–8. ölçüler) Mutopia'dan eklenebilir.
- Itsy Bitsy Spider: perdeler yaygın sürümle aynı (E E F G / G F E F G E; C C D E / E D C D E C). Sorun uzun "rain"/"sun" notasının kısa çalıp cümlenin ortasında boşluk bırakmasıydı (uzun nota düzeltmesiyle giderildi). Kullanıcı hâlâ farklı duyarsa hangi sürümü bildiğini sor.
- **Jokerleri dene:** 💡 ipucunun koyduğu ayna yeterince yardımcı mı, stok ve kazanma hızı (başta 3+1, şarkı başı +1 💡) dengeli mi?
- **Kulak ödüllerini dene:** yeni 4 sesin tınısı, altın düzen (arp + bas) kulağa nasıl geliyor, Kulak Ustası eşikleri ve dinleme sınırları uygun mu? Test için `?all` her şeyi açar.
- **Kulak modunu dene:** haritada 👂 → bitirdiğin bir bölüm. Zorluk doğru mu (Twinkle gibi kısa cümlelerde kolay, uzunlarda çok mu zor)? 👂 Hear aracı anlaşılır mı? Karar bekleyenler Kulak modu bölümünde.
- **16 yeni şarkıyı dinle (Hear the song):** melodi ya da ritim yanlışı varsa `bolumler.js`'te cümle düzeltilir, ilgili bölümler `uret.cjs` ile yeniden üretilir. Ses kilidi eşikleri (en çok 250) 507 yıldıza göre yeniden düşünülebilir.
- **Yeni 5 şarkıyı tarayıcıda dinle ve oyna:** Sakura'nın dizisi ve akorları, Silent Night'ın 6/8 ödül eşliği (eşlik oranı 0.37, en yüksek), Turkish March'ın hızı, Canon in D finalinin (can-3) kanonu kulağa iyi geliyor mu?
- **Prizmayı tarayıcıda oyna:** kural pr-1 tanıtım kartından anlaşılıyor mu? Altın topun giriş vuruşu bulmacası keyifli mi, fazla mı zorlayıcı? Gerekirse giriş farkı daha görünür yapılabilir (ör. melodi şeridinde altın satırın kayması).
- Prizma için ileri fikirler: oyuncunun koyabileceği prizma (sınırlı sayıda), bir bölümde iki prizma (üç ses), prizmalı sisli bölüm.
- **Ses kilitlerini dene:** eşikler (20…250 yıldız) ve fiyat uygun mu? Sırada ne yapılacağına kullanıcı karar verecek (orkestra kaldırıldı, fikir havuzuna bak).
- Test: `node oyun/tarayici-test.cjs <çıktı> --magaza` (kilitli ses, satın alma paneli ekran görüntüsü).
- Fikir havuzundan (yukarıda) hangilerinin yapılacağına kullanıcı karar verecek.
- Ödül eşliğini dinle (Hear the song): ritme oturuyor mu, yüksekliği iyi mi? 3/4 şarkılar (Lullaby, Amazing Grace, Clementine, Greensleeves) ve ön vuruşlular (Auld Lang Syne, Saints, Spring) özellikle. Akor seçimi kulağa yanlış gelen yer olursa `METER`/`chords` ayarlanır.
- Yeni yankı ayarını dinle: hâlâ fazlaysa ıslak sinyal 0.04'e inebilir, tamamen kuru isteniyorsa yankı hattı kaldırılabilir.
- Tarayıcıda dene: süre simgeleri yerinde mi, kalın notalar okunuyor mu, ⚡⚡ on altılık hızı oynanabilir mi?
- Yeni düet/kanon bölümlerini tarayıcıda oyna: kanonlar kulağa iyi geliyor mu (özellikle Three Blind Mice round'u ve 2 vuruşluk Morning Mood)? 13 notalı mice-C fazla uzun mu?
- İngilizce metinleri tarayıcıda kontrol et: uzun satırlar kartlara sığıyor mu?
- Yeni 16 bölümü tarayıcıda oyna: zorluk sırası doğru mu, haritalar okunaklı mı (10×10'da kareler yaklaşık 38 px)? İnce Do'nun rengi (açık pembe) Si'den ayırt ediliyor mu?
- Beğenilmeyen haritaları `seed` değiştirip yeniden üret.
- Fikirler: zor şarkılar için yeni bir mekanik; Sür Sür Kayığı ödül çalımını kanon olarak çalmak; ana menüde zor bölüme geçiş göstergesi.

## Telefonda oynama: PWA (30 Kasım 2026)
- `oyun/` artık PWA: `manifest.webmanifest`, `sw.js` (service worker), `ikon/` (180/192/512 PNG). `index.html` service worker'ı yalnız http(s) üzerinde kaydeder (file:// ile açınca eskisi gibi çalışır).
- Yayın: GitHub Pages → `https://tugaymanav.github.io/seken-nota/oyun/`. iPhone Safari'de bir kez internetle aç → Paylaş → Ana Ekrana Ekle → sonra uçak modunda da açılır.
- `sw.js` önce ağı dener (3 sn), olmazsa önbellekten açar; yani push'tan sonra telefon bir sonraki internetli açılışta yeni sürümü alır, sürüm numarası değiştirmek gerekmez.
- **Oyuna yeni JS/dosya eklenirse `oyun/sw.js` içindeki `DOSYALAR` listesine de ekle**, yoksa çevrimdışıyken o dosya bulunamaz.
- Ana ekrandaki uygulamanın kaydı (localStorage) Safari'dekinden ayrıdır; ilerleme Safari'den taşınmaz.

## Oturum: 1 Aralık 2026 (kullanıcı 29. bölüme kadar oynadı, geri bildirimler)
- **Her kısım bir bölüm:** ödül ekranındaki şerit kutuları artık o kısmı çalan **bölümün numarasını** gösterir (`oyun.js` `partLabel`). Şarkının `order`'ı bölüm cümleleriyle eşleşecek biçimde gruplandı (ör. Clementine `['A','B','CD']`, Silent Night `['AA','BC','DA','DA','FGH']`). Kural: şeritteki her farklı kutunun bir bölümü olmalı. Tamamı-şarkı finalleri (ör. mr-3 ABCD, nk-3 AB, en-3 AB, tur-3 ABC) ek bölüm olarak kalır.
- Yeni bölümler: moon-CD (kalın notaları artık o tanıtır, fj-D değil), ode-D (orta bölüm), bl-4 (Lullaby B), ag-4 (Amazing Grace D), sak-4 (Sakura AD). Değişenler: sus-C A → C, yd-3 AB → B, mg-3 AB → B (üstten üçlü), nk-2 A → B (kanon), gs-3 A → C (alttan üçlü lavta), om-3 CD → D, ds-3 AB → B.
- **When the Saints C** ritmi düzeltildi: `Mi Mi Re Do:3 Do Mi:2 Sol:2 Sol:2 Fa:4` (önce Do:2 ve Mi:1 idi), ön vuruş 3.
- **Uzun notalar:** müzik kutusu, piyano, marimba, çelesta, kalimba, çelik davul ve arp artık 0.6 sn'den uzun notayı süresi boyunca tutar (`ringHold`), üst sınır 1.6 → 4 sn. Son notanın süresi de doğru (`lv.lastBeat`, düette `parts[].lastBeat`; eskiden hep 2 kare).
- **Kazanma ekranı:** mesajlar (ritim ipucu, +1 💡, rozet, çıkartma, yeni ses) alt alta, artık 3. yıldız kuralıyla üst üste binmiyor. Altta "💡 Did you know?" kutusu.
- **Müzik bilgileri** (`oyun/muzik.js` `FACTS`, 50 tane): bir bölüm ilk kez bitince sıradaki bilgi (`save.facts` sayacı), tekrar oynayınca açılmışlardan biri.
- **Çıkartmalar** (`muzik.js` `STICKERS`, `GROUPS`): şarkı başına bir çıkartma (47), gruplar Mozart, Beethoven, Baroque, Romantic, Americas, British Isles, France & Canada, Around the world, Christmas. Şarkının bütün bölümleri bitince kazanılır; çok parçalı eserde bütün parçalar bitince. Haritada 📒 → albüm sahnesi (`drawAlbum`). Turlar (Master Tour, Two Voices, Prism) ve Golden Ear çıkartma vermez.
- **Çok parçalı eserler** (`bolumler.js` `SERIES`): Turkish March I (`turca`, 33. şarkı) + II (`turca2`, La Cucaracha'dan sonra; 5–16. ölçüler) + III (`turca3`, en sonda; 21–32. ölçüler, La majör marş). The Entertainer I (`ent`) + II (`ent2`, Camptown'dan sonra; A bölümünün kalanı). Notalar **Mutopia Project** MIDI'sinden çıkarıldı (hafızadan değil). Son parça bitince kazanma düğmesi "Whole piece 🎼" eserin tamamını çalar (`SONG['full:turca']`, oyun yüklenirken kurulur); haritada parçalarda "This part / Whole piece" düğmeleri. Yeni notalar: kalın Mi (t2-3), ince Do# (t3-2). Turkish March'a ön vuruş 1 eklendi (ödül eşliği), Entertainer A ve B'nin son notası 1.5 vuruş (gerçek süre; en-3 yeniden üretildi).
- **Düet düğmesi** (bütün iki toplu bölümler, prizmalılar hariç): altın top okunda bekler, beyaz top 🔘 düğmenin karesine **ilk girdiği** anda kalkar. Düğmeyi oyuncu koyar (alt çubukta 🔘 → kareye dokun; aynı kareye dokununca kalkar; duvar hariç her kare, not/ayna karesi de olur). Senkron bulmacanın parçası: düğme yanlış yerdeyse "Gold ball comes in N squares too late/early · move the 🔘". Kod: `core.js` `firstEntry`, `buttonFor` (çözümde düğmenin olması gereken tek kare), görünümde `trig`; çözücü düğme konamayan çözümü saymaz, üretici adayda `buttonFor` arar ve altın topun ilk notası beyazınkinden `delay`'den fazla önce olamaz. `oyun.js` `trigLv`, `btn`, `btnMode`, `simNow`, `drawButton`, `playPress`. Çözümler (`cozumler.js`) düğmeli bölümde `btn` alanını da taşır; 💡 ipucu aynalar doğruysa düğmeyi koyar, 🔑 hepsini. Testler `applySol()` kullanır.
- Eski haritalarla düğme konamayan düetler yeniden üretildi: i1, i2, i4, sus-B, sus-D, mk-4, nk-3 (gs-3 zaten değişti).
- Kaynak: Mutopia Project, KV331 Rondo alla Turca ve Joplin The Entertainer (kamu malı). Çıkarma betiği oturum dışı (scratchpad); gerekirse MIDI'nin üst sesini vuruşa göre listelemek yeterli.
- **Testler (1 Aralık 2026):** `check.cjs`: 189/189 bölüm 3★ ile çözülebiliyor, hepsinde tek 3★ çözüm. Tarayıcı testi: 189/189 oyunda 3★; i1 (düğmeli), moon-CD, t3-2, e2-1, gs-3 gerçek zamanlı 3★; turca3, ent2, saints, moon ödül çalımı hatasız; çalışma hatası yok. Uzun nota ölçümü: 2 sn'lik müzik kutusu notası 1.2 sn'de başlangıç düzeyinin %51'i (eskiden %0.1). Ekran görüntüleriyle bakıldı: düğme aracı, düğmeli düet, kazanma kartı (çıkartma + bilgi), eserin tamamı (12 kutu, 141 nota, 50 sn), albüm, parça haritası.
- 1 Aralık değişiklikleri 2 Aralık oturumuyla birlikte commit edildi.

## Oturum: 2 Aralık 2026 (kullanıcı isteği: devam eserleri, daha çok şarkı, dolu haritalar, bonuslar, ana ekran, diller)
- **Yeni çok parçalı eserler** (hepsi Mutopia Project MIDI'lerinden, `bolumler.js` `SERIES`): Für Elise II (`fe2`, 9–13. ölçüler), The Entertainer III (`ent3`, B bölümü), Turkish March IV (`turca4`, fa diyez minör, 33–40) ve V (`turca5`, La majör, 41–48), Minuet in G II (`minuet2`, 17–32), Mountain King II (`mk2`, 10–13), The Blue Danube I–II (`danube1/2`, Sol majöre aktarıldı), Ave Maria I–II (`ave1/2`, Gounod), Wedding March (`wedding`, tek parça; A1 A2 A1 B2). Seriler: turca 5 parça, ent 3, elise 2, minuet 2, mk 2, danube 2, ave 2. Toplam 64 şarkı, 227 bölüm.
  - Elenenler (süsleme/ritim oyuna sadık aktarılamıyor): Chopin Nocturne op.9/2, Bach Air, Toccata BWV 565, Maple Leaf Rag. Canon in D'nin Mutopia sürümü sadeleştirilmiş, devamı eklenmedi.
  - Yeni notalar: `k` = Re, (kalın Re), `G` = Sol' (ince Sol).
  - MIDI'den nota çıkarma aracı oturum dışında (scratchpad `midi2.cjs`): her başlangıçta en tiz nota, dörtlük = 1, transpoze ve bemol adları seçilebilir.
- **Haritalar dolduruldu** (`oyun/doldur.cjs`, yeni araç): çözüm yoluna dokunmadan boş karelere tuzak nota ekler (yola komşu kareler önce; nota çoğunlukla yolun o noktasında beklenen sıradaki nota). Her eklemeden sonra çözücü tek 3★ çözümü doğrular. Hedef boş oranı ilerledikçe %62'den %30'a iner. Oyunun %45'inden sonra **yedek ayna yok** (mirrors = par). Çözümler (`cozumler.js`) değişmez. Harita yeniden üretilirse `doldur.cjs <id>` tekrar çalıştırılmalı.
- **Bonuslar** (jokerlerle aynı envanter `save.jokers`, aynı panel 💡): 💥 nota bombası (çözüm yolu dışındaki notaların yarısını patlatır), 🪞 ek ayna (bu giriş +1), 🎯 nota bulucu (çözümün ilk 3 notasının karesi), ☀️ sisi kaldır (sisli bölümde; eski "👁 Full preview (ad)" düğmesinin yerine). Hepsi o girişte yıldızları griler. Paket ve reklam prototip (ödeme/reklam yok).
- **Hediyeler:** şarkı başına +1 💡 kaldırıldı. Yeni bölüm sayacı `save.clears`: her 50'de +1 💡, her 10'da rastgele +1 bonus. **Günlük hediye** (ana ekranda 🎁): 7 günlük döngü 💡 💥 🪞 🎯 ☀️ 💡 🔑, günde bir kez (`save.daily`).
- **Ana ekran** (`oyun/menu.js`, oyun.js'ten sonra yüklenir): Oyna, Ayarlar, Giriş, 🎁. **Ayarlar:** dil, nota adları (Otomatik = dilin sistemi), ses (eskiden başlıktaydı). **Giriş:** prototip; Apple/Google/e-posta düğmeleri yalnız "henüz bağlı değil" der, kimlik bilgisi istemez; ilerleme cihazda.
- **Diller ve nota sistemleri** (`oyun/dil.js`, `dil-metin.js`, `dil-tr.js`; oyun.js'ten önce yüklenir): 11 dil (English, Türkçe, Deutsch, Español, Français, Italiano, Русский, 日本語, 한국어, 中文, हिन्दी), ilk açılışta tarayıcı dili. 8 nota sistemi: harf (C D E), solfej (Do Re Mi; Fransızcada Ré), Almanca (H, Cis, Es, B), Kiril (До Ре Ми), Japon iroha (ハ ニ ホ), Kore (다 라 마), sayılı/jianpu (1 2 3, oktav noktası), Hint sargam (Sa Re Ga). Oktav işareti her sistemde ' ve ,.
  - Arayüz metinleri `tr('İngilizce metin', ...)` ile (oyun.js ve menu.js). **Çeviri fonksiyonunun adı `tr`** (çizim fonksiyonlarındaki yerel `t` zaman değişkeni yüzünden). Yeni metin eklenirse `dil-metin.js` KEYS listesinin sonuna ve her dilin dizisinin sonuna aynı sırayla eklenmeli; eksikler İngilizce görünür.
  - Bölüm adları/tanıtımları ve 50 müzik bilgisi yalnız **Türkçeye** çevrildi (`dil-tr.js`); diğer dillerde İngilizce. Metindeki harf notaları seçili sisteme çevrilir (`convertNotes`; İngilizce "A" artikeli korunur; Türkçede "G'den" gibi ekler yeni ada göre uyumlanır: Sol'dan, Si'ye).
  - Uzun nota adları dairelere sığsın diye `ntext()` küçültür; `text()` ve `bigButton()` taşan metni küçültür.
- Oyun döngüsü artık sayfa yüklenince başlar (menu.js'ten önce çizilen ilk kare döngüyü durduruyordu).
- **Testler (2 Aralık 2026):** `check.cjs`: 233/233 bölüm 3★ ile çözülebiliyor, hepsinde tek 3★ çözüm (doldurmadan sonra). Doldurucu 225 haritaya tuzak nota ekledi. Tarayıcı testi: 233/233 oyunda 3★; wed-1, t4-1, av1-1, bd1-1, mg2-4, e3-5, i1 gerçek zamanlı 3★; danube2, ave2, turca5, wedding ödül çalımı hatasız; çalışma hatası yok. Ekran görüntüleriyle bakıldı: ana ekran (EN/TR), günlük hediye, ayarlar (TR/DE/JA), giriş, Türkçe tanıtım (Do-Re-Mi ve ekler), bonus paneli, bomba + bulucu, Çince (jianpu), Korece, Hintçe, Rusça kazanma ekranı, Fransızca tanıtım.
- Test aracı: tarayıcı testi oynatmadan önce `earMode = false` yapar (Golden Ear bölümleri denetlenince kulak modu açık kalıyordu).
- 1 ve 2 Aralık değişiklikleri commit edildi ve gönderildi. Yeni dosyalar: `oyun/muzik.js`, `dil.js`, `dil-metin.js`, `dil-tr.js`, `menu.js`, `doldur.cjs`.
