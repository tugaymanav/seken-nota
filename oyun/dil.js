'use strict';
// Diller ve nota adlandırma sistemleri (2 Aralık 2026). oyun.js'ten ÖNCE yüklenir.
// - LANGS: arayüz dilleri; her dilin varsayılan nota sistemi var (ayarlardan ayrıca seçilebilir).
// - NOTATIONS: nota adları. Oktav işareti her sistemde aynı: ' ince (bir oktav üst), , kalın (bir oktav alt);
//   sayılı (jianpu) sistemde nokta: üstte nokta ince, altta nokta kalın.
// - STR: arayüz metinleri, İngilizce metin anahtar (çevirisi yoksa İngilizcesi görünür). {0} {1} yer tutucu.
// - LEVEL_TEXT / FACTS_TEXT: bölüm adı + tanıtım satırları ve müzik bilgileri (şimdilik Türkçe; diğer dillerde İngilizce).
// - convertNotes: İngilizce/Türkçe metinlerdeki harf notalarını (C D♯ G, B') seçili sisteme çevirir.
(function (root) {
  const LANGS = [
    { id: 'en', name: 'English', notation: 'letter' },
    { id: 'tr', name: 'Türkçe', notation: 'solfege' },
    { id: 'de', name: 'Deutsch', notation: 'german' },
    { id: 'es', name: 'Español', notation: 'solfege' },
    { id: 'fr', name: 'Français', notation: 'solfege' },
    { id: 'it', name: 'Italiano', notation: 'solfege' },
    { id: 'ru', name: 'Русский', notation: 'cyrillic' },
    { id: 'ja', name: '日本語', notation: 'iroha' },
    { id: 'ko', name: '한국어', notation: 'korean' },
    { id: 'zh', name: '中文', notation: 'jianpu' },
    { id: 'hi', name: 'हिन्दी', notation: 'sargam' },
  ];
  const BASES = ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Si'];
  const NAMES = {
    letter: ['C', 'D', 'E', 'F', 'G', 'A', 'B'],
    solfege: ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Si'],
    german: ['C', 'D', 'E', 'F', 'G', 'A', 'H'],
    cyrillic: ['До', 'Ре', 'Ми', 'Фа', 'Соль', 'Ля', 'Си'],
    iroha: ['ハ', 'ニ', 'ホ', 'ヘ', 'ト', 'イ', 'ロ'],
    korean: ['다', '라', '마', '바', '사', '가', '나'],
    jianpu: ['1', '2', '3', '4', '5', '6', '7'],
    sargam: ['Sa', 'Re', 'Ga', 'Ma', 'Pa', 'Dha', 'Ni'],
  };
  const NOTATIONS = [
    { id: 'letter', name: 'C D E F G A B', where: 'English' },
    { id: 'solfege', name: 'Do Re Mi Fa Sol', where: 'Türkçe · Español · Français · Italiano' },
    { id: 'german', name: 'C D E F G A H', where: 'Deutsch (Cis, Es, B…)' },
    { id: 'cyrillic', name: 'До Ре Ми Фа', where: 'Русский' },
    { id: 'iroha', name: 'ハ ニ ホ ヘ ト', where: '日本語' },
    { id: 'korean', name: '다 라 마 바 사', where: '한국어' },
    { id: 'jianpu', name: '1 2 3 4 5 6 7', where: '中文 (简谱)' },
    { id: 'sargam', name: 'Sa Re Ga Ma Pa', where: 'हिन्दी (सरगम)' },
  ];
  // Almanca: diyez -is, bemol -es (E♭ = Es, A♭ = As, B♭ = B, H♯ = His)
  const GERMAN_FLAT = { C: 'Ces', D: 'Des', E: 'Es', F: 'Fes', G: 'Ges', A: 'As', H: 'B' };
  function noteName(base, acc, oct, sys, lang) {
    const i = BASES.indexOf(base), names = NAMES[sys] || NAMES.letter;
    let s = names[i];
    if (sys === 'solfege' && lang === 'fr' && s === 'Re') s = 'Ré';
    if (sys === 'german') { if (acc === '#') s += 'is'; else if (acc === 'b') s = GERMAN_FLAT[s]; }
    else if (sys === 'jianpu') s = (acc === '#' ? '♯' : acc === 'b' ? '♭' : '') + s;
    else s += acc === '#' ? '♯' : acc === 'b' ? '♭' : '';
    if (sys === 'jianpu') return oct > 0 ? s + '̇' : oct < 0 ? s + '̣' : s;
    return s + (oct > 0 ? "'" : oct < 0 ? ',' : '');
  }
  // Metindeki harf notalarını çevir: "E E D C-- C" → "Mi Mi Re Do-- Do". Cümle başındaki İngilizce "A" (artikel) korunur.
  // Kesmeden sonra küçük harf gelirse ek sayılır (Türkçe "G'den", İngilizce "E's"); Türkçede ek yeni ada göre uyumlanır.
  const LET = { C: 'Do', D: 'Re', E: 'Mi', F: 'Fa', G: 'Sol', A: 'La', B: 'Si' };
  const TOK = /^([(]?)([A-G])(♯|♭)?(?:('[a-zçğıöşü]+)|(['",]))?(-*|\.{1,2})?([).!?:;]*)$/;
  // Türkçe ek uyumu: ad (okunuşu) → ek türü (yönelme, bulunma, ayrılma, ilgi, belirtme)
  function trSuffix(spoken, suf) {
    const v = (spoken.match(/[aeıioöuü]/g) || ['e']).pop(), back = 'aıou'.includes(v), endV = /[aeıioöuü]$/.test(spoken);
    const four = { a: 'ı', ı: 'ı', e: 'i', i: 'i', o: 'u', u: 'u', ö: 'ü', ü: 'ü' }[v], two = back ? 'a' : 'e';
    const hard = /[çfhkpsşt]$/.test(spoken), dd = hard ? 't' : 'd', x = suf.slice(1);
    if (/^[dt][ae]n$/.test(x)) return "'" + dd + two + 'n';
    if (/^[dt][ae]$/.test(x)) return "'" + dd + two;
    if (/^n?[ıiuü]n$/.test(x)) return "'" + (endV ? 'n' : '') + four + 'n';
    if (/^y?[ae]$/.test(x)) return "'" + (endV ? 'y' : '') + two;
    if (/^y?[ıiuü]$/.test(x)) return "'" + (endV ? 'y' : '') + four;
    return suf;
  }
  const SPOKEN_ACC = { '#': ' diyez', b: ' bemol' };
  function convertNotes(str, sys, lang) {
    if (!sys || sys === 'letter') return str;
    const w = str.split(' ');
    return w.map((word, i) => {
      const m = TOK.exec(word);
      if (!m) return word;
      if (lang !== 'tr' && m[2] === 'A' && !m[3] && !m[4] && !m[5] && !m[6] && !m[7]) {      // "A counting song" → artikel; "A minor" → nota
        const nx = w[i + 1] || '';
        if (/^[A-Za-z]{2,}/.test(nx) && !/^(minor|major|minör|majör)/i.test(nx) && !TOK.test(nx)) return word;
      }
      const acc = m[3] === '♯' ? '#' : m[3] === '♭' ? 'b' : '', oct = m[5] === "'" ? 1 : m[5] === ',' ? -1 : 0;
      const name = noteName(LET[m[2]], acc, oct, sys, lang);
      let suf = m[4] || '';
      if (suf && lang === 'tr' && (sys === 'solfege' || sys === 'german'))
        suf = trSuffix((sys === 'german' ? name.toLowerCase() : name.toLowerCase()) + (sys === 'solfege' ? (SPOKEN_ACC[acc] || '') : ''), suf);
      return m[1] + name + suf + (m[6] || '') + m[7];
    }).join(' ');
  }

  const STR = {};          // dil → { İngilizce metin: çeviri }
  const LEVEL_TEXT = {};   // dil → { bölüm id: [ad, satır, …] }
  const FACTS_TEXT = {};   // dil → [bilgi, …] (FACTS sırasıyla)
  const api = { LANGS, NOTATIONS, noteName, convertNotes, STR, LEVEL_TEXT, FACTS_TEXT };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SN_DIL = api;
})(this);
