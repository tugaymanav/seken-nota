'use strict';
// Seken Nota — dikey dilim. Oyunun ilk iki bölümü, "gerçek oyun" sunumuyla:
// başlık ekranı → bölüm haritası → bölüm (tanıtım kartı, efektler, kazanma ekranı) → ödül.
// Kurallar ve simülasyon ../izgara/core.js'ten (SN) gelir.

const W = 420, H = 780;
const LEVELS = window.SN_LEVELS, SONGS = window.SN_SONGS, SONG = window.SN_SONG;
// Notalar: Do..Si + diyez (#) / bemol (b) + oktav işareti (' ince, , kalın). Kimlikler SN.NOTES'tan gelir.
const STEP = { Do: 0, Re: 2, Mi: 4, Fa: 5, Sol: 7, La: 9, Si: 11 };
const BASE_COL = { Do: '#ff6b6b', Re: '#ffa94d', Mi: '#ffd43b', Fa: '#69db7c', Sol: '#4dabf7', La: '#b197fc', Si: '#f783ac' };
const LETTER = { Do: 'C', Re: 'D', Mi: 'E', Fa: 'F', Sol: 'G', La: 'A', Si: 'B' };
const ORDER = ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Si'];
const parseNote = n => { const m = /^(Do|Re|Mi|Fa|Sol|La|Si)(#|b)?([',])?$/.exec(n); return m && { base: m[1], acc: m[2] || '', oct: m[3] === "'" ? 1 : m[3] === ',' ? -1 : 0 }; };
const mixHex = (a, b, k) => { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); const x = p(a), y = p(b);
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
const FREQ = {}, COL = {};
for (const n of Object.values(SN.NOTES)) {
  const p = parseNote(n), semi = STEP[p.base] + (p.acc === '#' ? 1 : p.acc === 'b' ? -1 : 0) + 12 * p.oct;
  FREQ[n] = 261.63 * Math.pow(2, semi / 12);
  let c = BASE_COL[p.base];
  if (p.acc) c = mixHex(c, BASE_COL[ORDER[(ORDER.indexOf(p.base) + (p.acc === '#' ? 1 : 6)) % 7]], 0.5);   // komşu notanın rengine yarı yarıya
  COL[n] = p.oct > 0 ? mixHex(c, '#ffffff', 0.6) : p.oct < 0 ? mixHex(c, '#1b1530', 0.35) : c;         // ince: açık, kalın: koyu
}
// Ekranda gösterilen nota adı: C D E… ♯ ♭, ince oktav C', kalın oktav G,
const INK = n => { const p = parseNote(n); return p && p.oct < 0 ? '#ffffff' : '#1b1530'; };   // kalın notalar koyu: yazı beyaz
// nota adı seçili sisteme göre (dil.js): C D E / Do Re Mi / C D H / До Ре Ми / ハニホ / 다라마 / 1 2 3 / Sa Re Ga
const NN = n => { const p = parseNote(n); return p ? DIL.noteName(p.base, p.acc, p.oct, notation(), lang()) : n; };
function ntext(n, x, y, size, col, weight = 800, align = 'center') { text(NN(n), x, y, size, col, weight, align, size * 2.2); }   // uzun adlar küçülür
const GOLD = '#ffd43b', TEXT = '#f1efff', MUTED = '#9d97c7';

// ---------- Kayıt ----------
const KEY = 'sekenNota.dilim.v1';
let save = (() => { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.best) return { layouts: {}, tries: {}, assisted: {}, ear: {}, ...s }; } catch (e) {} return { best: {}, layouts: {}, tries: {}, assisted: {}, ear: {} }; })();
const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} };
// ---- Dil ve nota sistemi (dil.js, dil-metin.js, dil-tr.js) ----
const DIL = window.SN_DIL;
if (!save.lang) { const nav = ((typeof navigator !== 'undefined' && navigator.language) || 'en').slice(0, 2).toLowerCase(); save.lang = DIL.LANGS.some(l => l.id === nav) ? nav : 'en'; }
const lang = () => save.lang || 'en';
const notation = () => save.notation || (DIL.LANGS.find(l => l.id === lang()) || DIL.LANGS[0]).notation;
function tr(s, ...a) { const tb = DIL.STR[lang()]; let r = (tb && tb[s]) || s; a.forEach((v, i) => { r = r.split('{' + i + '}').join(String(v)); }); return r; }
const tx = s => DIL.convertNotes(s, notation(), lang());        // metindeki harf notalarını seçili sisteme çevir
function lvText(L) { const tb = DIL.LEVEL_TEXT[lang()], e = tb && tb[L.id]; return { title: e ? e[0] : L.title, intro: (e ? e.slice(1) : L.intro || []).map(tx) }; }
const MUSIC_FACTS = () => (window.SN_MUSIC ? window.SN_MUSIC.FACTS : []);
const factText = i => tx(((DIL.FACTS_TEXT[lang()] || [])[i]) || MUSIC_FACTS()[i] || '');
// açık: öncekini bitirdiysen, ya da bu ya da sonraki bir bölümü bitirdiysen (araya yeni bölüm eklenince ilerleme kilitlenmesin)
// Test modu: index.html?all → tüm bölümler, şarkılar ve sesler açık. Kayda yazılmaz; adresten kaldırınca normale döner.
const ALL_OPEN = (() => { try { return new URLSearchParams(location.search).has('all'); } catch (e) { return false; } })();
// earOnly: Kulak Ustası şarkısı ve bölümleri yalnız kulak modunda görünür
const MAIN_SONGS = SONGS.filter(s => !s.earOnly), MAIN_LV = LEVELS.filter(l => !l.earOnly);
const unlocked = i => !LEVELS[i].earOnly && (ALL_OPEN || i === 0 || !!save.best[LEVELS[i - 1].id] || LEVELS.slice(i).some(l => save.best[l.id]));
const totalStars = () => LEVELS.reduce((a, l) => a + (save.best[l.id] ? save.best[l.id].stars : 0), 0);

// ---------- Ses ----------
let AC = null, master = null;
function ac() {
  if (!AC) {
    AC = new (window.AudioContext || window.webkitAudioContext)();
    master = AC.createGain(); master.gain.value = 0.9; master.connect(AC.destination);
    // çok hafif oda hissi: kısa, az geri beslemeli gecikme
    const d = AC.createDelay(), fb = AC.createGain(), wet = AC.createGain(), lp = AC.createBiquadFilter();
    d.delayTime.value = 0.11; fb.gain.value = 0.12; wet.gain.value = 0.07; lp.type = 'lowpass'; lp.frequency.value = 2000;
    master.connect(d); d.connect(lp); lp.connect(fb); fb.connect(d); lp.connect(wet); wet.connect(AC.destination);
  }
  if (AC.state === 'suspended') AC.resume();
  return AC;
}
let voices = [];
function tone(type, f, vol, attack, decay, when = 0) {
  const a = ac(), t = a.currentTime + Math.max(0, when);
  const g = a.createGain(); g.connect(master);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
  const o = a.createOscillator(); o.type = type; o.frequency.value = f; o.connect(g);
  o.start(t); o.stop(t + decay + 0.05);
  voices.push(g);
}
// ---------- Enstrümanlar ----------
// Hepsi Web Audio ile sentezlenir (ses dosyası yok, indirme boyutu değişmez).
// Her biri (f, vol, t, dur): f frekans, t mutlak zaman (AC saati), dur notanın süresi (sn; sürekli sesler için).
// Kilit: ilk ikisi bedava; diğerleri toplam yıldız `stars`'a ulaşınca açılır ya da `price` ile satın alınır
// (prototip: satın alma gerçek ödeme yapmaz, yalnızca save.owned'a yazar). En çok 306 yıldız var.
const INSTRUMENTS = [
  { id: 'box', name: 'Music Box', icon: '🎶', stars: 0 },
  { id: 'piano', name: 'Piano', icon: '🎹', stars: 0 },
  { id: 'guitar', name: 'Guitar', icon: '🎸', stars: 20, price: '$0.99' },
  { id: 'harp', name: 'Harp', icon: '✨', stars: 40, price: '$0.99' },
  { id: 'marimba', name: 'Marimba', icon: '🥢', stars: 60, price: '$0.99' },
  { id: 'flute', name: 'Flute', icon: '🌬️', stars: 90, price: '$0.99' },
  { id: 'violin', name: 'Violin', icon: '🎻', stars: 120, price: '$0.99' },
  { id: 'organ', name: 'Organ', icon: '⛪', stars: 160, price: '$0.99' },
  { id: 'trumpet', name: 'Trumpet', icon: '🎺', stars: 200, price: '$0.99' },
  { id: 'chip', name: '8-bit', icon: '👾', stars: 250, price: '$0.99' },
  // yalnız kulak yıldızıyla açılır, satılmaz
  { id: 'celesta', name: 'Celesta', icon: '🔔', ear: 30 },
  { id: 'kalimba', name: 'Kalimba', icon: '🪵', ear: 70 },
  { id: 'steel', name: 'Steel Drum', icon: '🥁', ear: 120 },
  { id: 'choir', name: 'Choir', icon: '🎤', ear: 180 },
];
const soundOpen = it => ALL_OPEN || (it.ear ? earStars() >= it.ear : !it.stars || totalStars() >= it.stars || !!(save.owned && save.owned[it.id]));
const instrument = () => { const it = INSTRUMENTS.find(x => x.id === save.instrument); return it && soundOpen(it) ? it : INSTRUMENTS[0]; };
// zarf: 0'dan vol'e attack'te çıkar, sustain'e iner, rel ile söner; dönen gain'e kaynak bağlanır
function env(a, t, vol, attack, hold, rel, sustain = 1) {
  const g = a.createGain(); g.connect(master); voices.push(g);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + attack);
  if (sustain < 1) g.gain.exponentialRampToValueAtTime(Math.max(0.0001, vol * sustain), t + attack + hold * 0.5);
  g.gain.setValueAtTime(Math.max(0.0001, vol * sustain), t + attack + hold);
  g.gain.exponentialRampToValueAtTime(0.0001, t + attack + hold + rel);
  return g;
}
function osc(a, type, f, t, end, dest, detune = 0) {
  const o = a.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = detune;
  o.connect(dest); o.start(t); o.stop(end); return o;
}
function vibrato(a, o, f, t, end, rate, depth, delay) {      // gecikmeli titreşim (keman, flüt, trompet)
  const l = a.createOscillator(), g = a.createGain(); l.frequency.value = rate;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(f * depth, t + delay);
  l.connect(g); g.connect(o.frequency); l.start(t); l.stop(end);
}
let NOISE = null;
function noise(a) {                                         // kısa beyaz gürültü (çekiç, nefes)
  if (!NOISE || NOISE.sampleRate !== a.sampleRate) {
    NOISE = a.createBuffer(1, a.sampleRate * 0.5, a.sampleRate);
    const d = NOISE.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  return NOISE;
}
// Karplus-Strong telli çalgı: gürültü patlaması, gecikme döngüsünde süzülür (gitar, arp). Frekans başına önbellek.
const KS = {};
function pluck(a, f, bright, decay) {
  const key = a.sampleRate + ':' + f.toFixed(2) + ':' + bright;
  if (KS[key]) return KS[key];
  const sr = a.sampleRate, len = Math.floor(sr * decay), buf = a.createBuffer(1, len, sr), d = buf.getChannelData(0);
  const N = Math.max(2, Math.round(sr / f)), ring = new Float32Array(N);
  for (let i = 0; i < N; i++) ring[i] = Math.random() * 2 - 1;
  let prev = 0; for (let i = 0; i < N; i++) { prev = prev + (ring[i] - prev) * bright; ring[i] = prev; }   // tını: yumuşak tel
  const loss = Math.pow(0.001, 1 / (f * decay));             // decay saniyede ~-60 dB
  for (let i = 0, p = 0; i < len; i++) {
    const nx = (p + 1) % N, v = ring[p];
    d[i] = v; ring[p] = (v + ring[nx]) * 0.5 * loss; p = nx;
  }
  let mx = 0; for (let i = 0; i < Math.min(len, N * 4); i++) mx = Math.max(mx, Math.abs(d[i]));
  if (mx > 0) for (let i = 0; i < len; i++) d[i] /= mx;
  return (KS[key] = buf);
}
// uzun nota (0.6 sn üstü): vurmalı/telli seslerde ana ses süre boyunca hafifçe tutulur, sonra söner
const ringHold = dur => (dur > 0.6 ? dur - 0.3 : 0);
const SYNTH = {
  box(a, f, vol, t, dur) {                                   // müzik kutusu: çan gibi sinüsler
    const h = ringHold(dur);
    osc(a, 'sine', f, t, t + 1.4 + h, env(a, t, vol, 0.004, h, 1.3, h ? 0.45 : 1));
    osc(a, 'sine', f * 4, t, t + 0.25, env(a, t, vol * 0.2, 0.002, 0, 0.18));
    osc(a, 'triangle', f * 2, t, t + 0.55, env(a, t, vol * 0.1, 0.003, 0, 0.5));
  },
  piano(a, f, vol, t, dur) {                                 // piyano: harmonikler, tizler hızlı söner, çekiç sesi
    const h = ringHold(dur);
    const lp = a.createBiquadFilter(); lp.type = 'lowpass';
    lp.frequency.setValueAtTime(Math.min(9000, f * 9), t); lp.frequency.exponentialRampToValueAtTime(Math.max(400, f * 2.5), t + 0.6);
    const g = env(a, t, vol * 0.9, 0.003, h, 2.4, h ? 0.5 : 1); lp.connect(g);
    const hold = h;
    [[1, 1], [2, 0.5], [3, 0.22], [4, 0.12], [5, 0.05]].forEach(([hm, amp], i) => {
      const pg = a.createGain(); pg.gain.setValueAtTime(amp, t); pg.gain.exponentialRampToValueAtTime(amp * 0.02, t + 2.2 / (1 + i * 0.8) + hold * 0.6);
      pg.connect(lp); osc(a, i ? 'sine' : 'triangle', f * hm, t, t + 2.5 + hold, pg, i ? 0 : 3);
      if (!i) osc(a, 'sine', f, t, t + 2.5 + hold, pg, -3);
    });
    const n = a.createBufferSource(), bp = a.createBiquadFilter(); n.buffer = noise(a); bp.type = 'bandpass'; bp.frequency.value = 2600;
    n.connect(bp); bp.connect(env(a, t, vol * 0.08, 0.001, 0, 0.03)); n.start(t); n.stop(t + 0.05);
  },
  guitar(a, f, vol, t) {                                     // naylon telli gitar
    const src = a.createBufferSource(); src.buffer = pluck(a, f, 0.45, 1.8);
    const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3200;
    src.connect(lp); lp.connect(env(a, t, vol * 1.1, 0.002, 0.2, 1.5)); src.start(t);
  },
  harp(a, f, vol, t, dur) {                                  // arp: parlak tel, uzun tını
    const src = a.createBufferSource(), h = ringHold(dur); src.buffer = pluck(a, f, 0.8, 2.6);
    src.connect(env(a, t, vol * 0.9, 0.002, 0.3, 2.2)); src.start(t);
    osc(a, 'sine', f, t, t + 2 + h, env(a, t, vol * 0.25, 0.01, h, 1.8, h ? 0.6 : 1));
  },
  violin(a, f, vol, t, dur) {                                // keman: testere dişi, yavaş giriş, titreşim
    const hold = Math.max(0.12, dur - 0.1), end = t + 0.09 + hold + 0.3;
    const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = Math.min(4200, f * 7); lp.Q.value = 2;
    const pk = a.createBiquadFilter(); pk.type = 'peaking'; pk.frequency.value = 2800; pk.gain.value = 5; pk.Q.value = 1.2;
    lp.connect(pk); pk.connect(env(a, t, vol * 0.42, 0.09, hold, 0.25, 0.8));
    [-6, 6].forEach(dt => vibrato(a, osc(a, 'sawtooth', f, t, end, lp, dt), f, t, end, 5.6, 0.007, 0.25));
  },
  flute(a, f, vol, t, dur) {                                 // flüt: sinüs + nefes
    const hold = Math.max(0.1, dur - 0.08), end = t + 0.06 + hold + 0.2;
    const g = env(a, t, vol * 0.6, 0.06, hold, 0.15, 0.85);
    vibrato(a, osc(a, 'sine', f, t, end, g), f, t, end, 5, 0.005, 0.3);
    osc(a, 'triangle', f * 2, t, end, env(a, t, vol * 0.06, 0.06, hold, 0.12, 0.8));
    const n = a.createBufferSource(), bp = a.createBiquadFilter(); n.buffer = noise(a); bp.type = 'bandpass'; bp.frequency.value = f * 2; bp.Q.value = 3;
    n.connect(bp); bp.connect(env(a, t, vol * 0.12, 0.03, 0.04, 0.1)); n.start(t); n.stop(t + 0.3);
  },
  trumpet(a, f, vol, t, dur) {                               // trompet: açılan süzgeçli testere dişi
    const hold = Math.max(0.1, dur - 0.08), end = t + 0.05 + hold + 0.2;
    const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 1.5;
    lp.frequency.setValueAtTime(f * 1.2, t); lp.frequency.exponentialRampToValueAtTime(Math.min(6000, f * 7), t + 0.06);
    lp.frequency.exponentialRampToValueAtTime(Math.min(4000, f * 4.5), t + 0.3);
    lp.connect(env(a, t, vol * 0.38, 0.04, hold, 0.12, 0.85));
    vibrato(a, osc(a, 'sawtooth', f, t, end, lp), f, t, end, 5.2, 0.004, 0.35);
  },
  organ(a, f, vol, t, dur) {                                 // org: çekmeceler (alt oktav, temel, harmonikler)
    const hold = Math.max(0.12, dur - 0.05), end = t + hold + 0.2;
    const g = env(a, t, vol * 0.3, 0.012, hold, 0.08);
    [[0.5, 0.5], [1, 1], [2, 0.6], [3, 0.35], [4, 0.2]].forEach(([h, amp]) => {
      const pg = a.createGain(); pg.gain.value = amp; pg.connect(g); osc(a, 'sine', f * h, t, end, pg);
    });
  },
  marimba(a, f, vol, t, dur) {                               // marimba: tahta tını, kısa
    const h = ringHold(dur);
    osc(a, 'sine', f, t, t + 0.8 + h, env(a, t, vol, 0.002, h, 0.7, h ? 0.35 : 1));
    osc(a, 'sine', f * 4, t, t + 0.15, env(a, t, vol * 0.25, 0.001, 0, 0.09));
    osc(a, 'sine', f * 10, t, t + 0.05, env(a, t, vol * 0.05, 0.001, 0, 0.03));
  },
  celesta(a, f, vol, t, dur) {                               // çelesta: yumuşak çan, oktav üstü hafif
    const h = ringHold(dur);
    osc(a, 'sine', f, t, t + 1.3 + h, env(a, t, vol * 0.8, 0.003, h, 1.2, h ? 0.45 : 1));
    osc(a, 'sine', f * 2, t, t + 0.6, env(a, t, vol * 0.3, 0.002, 0, 0.5));
    osc(a, 'sine', f * 3.01, t, t + 0.2, env(a, t, vol * 0.08, 0.001, 0, 0.15));
  },
  kalimba(a, f, vol, t, dur) {                               // kalimba: tıngırtı + uyumsuz üst ses
    const h = ringHold(dur);
    const o = osc(a, 'sine', f, t, t + 1 + h, env(a, t, vol, 0.002, h, 0.9, h ? 0.4 : 1));
    o.frequency.setValueAtTime(f * 1.01, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.02);
    osc(a, 'sine', f * 5.4, t, t + 0.1, env(a, t, vol * 0.18, 0.001, 0, 0.07));
    osc(a, 'triangle', f * 2, t, t + 0.3, env(a, t, vol * 0.08, 0.002, 0, 0.25));
  },
  steel(a, f, vol, t, dur) {                                 // çelik davul: parlak, hafif kayık harmonikler
    const h = ringHold(dur);
    osc(a, 'sine', f, t, t + 1.3 + h, env(a, t, vol * 0.7, 0.004, Math.max(0.05, h), 1.1, h ? 0.5 : 1));
    osc(a, 'sine', f * 2.005, t, t + 0.9, env(a, t, vol * 0.4, 0.004, 0.02, 0.8));
    osc(a, 'sine', f * 3.02, t, t + 0.4, env(a, t, vol * 0.15, 0.003, 0, 0.35));
    osc(a, 'sine', f * 0.5, t, t + 0.25, env(a, t, vol * 0.12, 0.003, 0, 0.2));
  },
  choir(a, f, vol, t, dur) {                                 // koro: üç kayık testere dişi, "aa" biçimleyicileri
    vol *= Math.min(1, Math.pow(440 / f, 0.9));                  // tiz notalar ilk biçimleyiciye oturur: dengele
    const hold = Math.max(0.15, dur - 0.1), end = t + 0.12 + hold + 0.35;
    const out = env(a, t, vol * 0.5, 0.12, hold, 0.3, 0.9);
    [[700, 2.2, 1], [1150, 3, 0.5], [2600, 4, 0.2]].forEach(([fq, q, amp]) => {
      const bp = a.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = fq; bp.Q.value = q;
      const g = a.createGain(); g.gain.value = amp * 1.3; bp.connect(g); g.connect(out);
      [-9, 0, 9].forEach(dt => vibrato(a, osc(a, 'sawtooth', f, t, end, bp, dt), f, t, end, 5, 0.004, 0.2));
    });
  },
  chip(a, f, vol, t, dur) {                                  // 8-bit: kare dalga, kısa kayma
    const hold = Math.min(0.5, Math.max(0.06, dur * 0.7)), end = t + hold + 0.1;
    const o = osc(a, 'square', f, t, end, env(a, t, vol * 0.16, 0.002, hold, 0.05, 0.7));
    o.frequency.setValueAtTime(f * 1.02, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.03);
  },
};
// tüm nota çalımları buradan geçer; dur = notanın süresi (sn)
// ses düzeyi dengesi: tarayici-test.cjs'teki RMS ölçümüne göre (müzik kutusu = 1)
const LOUD = { box: 1, piano: 0.6, guitar: 1.8, harp: 1.8, violin: 1.15, flute: 0.8, trumpet: 1.7, organ: 1, marimba: 1.3, chip: 2.2, celesta: 1.1, kalimba: 1.1, steel: 1, choir: 1.2 };
function playNote(f, vol = 0.42, when = 0, dur = 0.45, inst) {
  const a = ac(), t = a.currentTime + Math.max(0, when), id = inst || instrument().id;
  SYNTH[id](a, f, vol * LOUD[id], t, Math.min(4, dur));
}
const playShatter = when => { [2600, 3400, 4100, 5300].forEach((f, i) => tone('square', f, 0.03, 0.001, 0.12 + i * 0.03, when + i * 0.018)); tone('sawtooth', 90, 0.1, 0.005, 0.2, when); };
const playBuzz = when => { tone('sawtooth', 98, 0.1, 0.01, 0.3, when); tone('sawtooth', 104, 0.08, 0.01, 0.3, when); };
const playSplit = when => { [1568, 1976, 2349, 3136].forEach((f, i) => tone('sine', f, 0.05, 0.002, 0.35, when + i * 0.03)); };   // prizma: ışıltı
const playKnock = when => tone('triangle', 150, 0.16, 0.002, 0.08, when);
const playPress = when => { tone('square', 520, 0.04, 0.002, 0.05, when); tone('sine', 880, 0.08, 0.002, 0.14, when + 0.03); };   // düğmeye basıldı
const playClick = (when = 0) => tone('square', 1900, 0.02, 0.001, 0.03, when);
const playPop = (when = 0) => { tone('sine', 660, 0.12, 0.002, 0.09, when); tone('sine', 990, 0.06, 0.002, 0.07, when + 0.03); };
const playStar = (i, when = 0) => { playNote(FREQ.Do * [2, 2.5, 3][i], 0.3, when); tone('sine', FREQ.Do * [4, 5, 6][i], 0.06, 0.002, 0.6, when); };
function silence() { voices.forEach(g => { try { g.disconnect(); } catch (e) {} }); voices = []; }
function playPad(freqs, when, dur, vol = 0.05) {         // ödül eşliği: yumuşak akor
  freqs.forEach(f => { tone('triangle', f, vol, 0.08, dur, when); tone('sine', f / 2, vol * 0.8, 0.05, dur, when); });
}

// ---------- Tuval ----------
const cv = document.getElementById('c'), ctx = cv.getContext('2d');
let scale = 1;
function resize() {
  scale = Math.min(window.innerWidth / W, window.innerHeight / H);
  const dpr = window.devicePixelRatio || 1;
  cv.style.width = W * scale + 'px'; cv.style.height = H * scale + 'px';
  cv.width = Math.round(W * scale * dpr); cv.height = Math.round(H * scale * dpr);
  ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
}
window.addEventListener('resize', resize);
const rr = (x, y, w, h, r) => { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); };
const circle = (x, y, r) => { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); };
const ease = k => 1 - Math.pow(1 - Math.min(1, Math.max(0, k)), 3);
const back = k => { k = Math.min(1, Math.max(0, k)); const c = 1.7; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };
function shade(hex, k) {                                 // k<0 koyulaştır, k>0 açar
  const n = parseInt(hex.slice(1), 16), t = k < 0 ? 0 : 255, p = Math.abs(k);
  const f = v => Math.round(v + (t - v) * p);
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}
function text(s, x, y, size, col, weight = 600, align = 'center', maxW) {
  ctx.font = `${weight} ${size}px "Segoe UI", system-ui, sans-serif`; ctx.fillStyle = col; ctx.textAlign = align;
  // ekrandan taşmasın (uzun çeviriler): ortalı metin en çok ekran genişliği, verilirse maxW
  const mw = maxW || (align === 'center' ? W - 20 : W - x - 10), tw = ctx.measureText(s).width;
  if (tw > mw && mw > 0) ctx.font = `${weight} ${size * mw / tw}px "Segoe UI", system-ui, sans-serif`;
  ctx.fillText(s, x, y);
}
// sözcük kaydırma: metni en çok maxW genişliğinde satırlara böler
function wrapText(s, maxW, size, weight = 500) {
  ctx.font = `${weight} ${size}px "Segoe UI", system-ui, sans-serif`;
  const out = []; let ln = '';
  for (const w of s.split(' ')) { const t = ln ? ln + ' ' + w : w; if (ln && ctx.measureText(t).width > maxW) { out.push(ln); ln = w; } else ln = t; }
  if (ln) out.push(ln);
  return out;
}

// tıklanabilir bölgeler: her karede yeniden kurulur; modal açılınca alttakiler silinir
let regions = [];
const region = (x, y, w, h, fn) => regions.push({ x, y, w, h, fn });
const modal = fn => { regions = []; region(0, 0, W, H, fn || (() => {})); };

// ---------- Arka plan: yıldızlı gece ----------
const STARS = Array.from({ length: 110 }, (_, i) => ({ x: (i * 97.13) % W, y: (i * 151.7 + i * i * 3.1) % H, r: 0.4 + ((i * 7) % 10) / 9, p: i * 1.37 }));
function drawSky(now, dim = 0) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#1a1340'); g.addColorStop(0.55, '#120e2c'); g.addColorStop(1, '#0a0818');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const t = now / 1000;
  STARS.forEach(s => {
    const a = (0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 1.3 + s.p))) * (1 - dim);
    ctx.globalAlpha = a; circle(s.x, s.y, s.r); ctx.fillStyle = '#fff'; ctx.fill();
  });
  ctx.globalAlpha = 1;
}
// beş köşeli yıldız
function star(x, y, r, fill, stroke) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? r * 0.45 : r;
    ctx.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
  }
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke(); }
}

// ---------- Parçacıklar ----------
let parts = [];
function burst(x, y, col, n = 14, speed = 160) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = speed * (0.4 + Math.random() * 0.8);
    parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.5 + Math.random() * 0.4, age: 0, col, r: 2 + Math.random() * 2.5 });
  }
  parts.push({ ring: true, x, y, col, age: 0, life: 0.45 });
}
function drawParts(dt) {
  parts = parts.filter(p => (p.age += dt) < p.life);
  parts.forEach(p => {
    const k = p.age / p.life;
    ctx.globalAlpha = 1 - k;
    if (p.ring) { circle(p.x, p.y, 10 + k * 46); ctx.strokeStyle = p.col; ctx.lineWidth = 3 * (1 - k) + 0.5; ctx.stroke(); }
    else {
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt; p.vx *= 0.98;
      circle(p.x, p.y, p.r * (1 - k * 0.6)); ctx.fillStyle = p.col; ctx.fill();
    }
  });
  ctx.globalAlpha = 1;
}

// ---------- Sahne yönetimi ----------
let scene = 'title', fade = null;
function go(fn) {                                        // karartarak sahne değiştir
  if (fade) return;
  fade = { start: performance.now(), fn, done: false };
}
function drawFade(now) {
  if (!fade) return;
  const t = (now - fade.start) / 1000, D = 0.28;
  if (t >= D && !fade.done) { fade.done = true; fade.fn(); }
  const a = t < D ? t / D : 1 - (t - D) / D;
  if (t > D * 2) { fade = null; return; }
  ctx.fillStyle = `rgba(8,6,20,${Math.max(0, Math.min(1, a))})`; ctx.fillRect(0, 0, W, H);
}

// ================= BAŞLIK: ana ekran menu.js'te (drawTitle) =================
let browse = null, shop = null;                            // browse: başlıkta göz atılan ses (kilitli olabilir)
const arpeggio = id => ['Do', 'Mi', 'Sol', "Do'"].forEach((x, k) => playNote(FREQ[x], 0.38, 0.03 + k * 0.16, k === 3 ? 0.6 : 0.16, id));
function cycleInstrument(d, onlyOpen = false) {           // onlyOpen: harita simgesi yalnız açık sesleri gezer
  const list = onlyOpen ? INSTRUMENTS.filter(soundOpen) : INSTRUMENTS;
  const i = Math.max(0, list.indexOf(browse || instrument())), n = list[(i + d + list.length) % list.length];
  browse = soundOpen(n) ? null : n;
  if (soundOpen(n)) { save.instrument = n.id; persist(); }
  silence(); arpeggio(n.id);
}
function drawShop(now) {                                   // satın alma paneli (prototip: ödeme yok)
  const it = shop.it, k = back((now - shop.at) / 350), w = 320, h = 250, x = (W - w) / 2, y = 250 + (1 - k) * 40;
  ctx.fillStyle = 'rgba(8,6,20,0.75)'; ctx.fillRect(0, 0, W, H);
  rr(x, y + 6, w, h, 26); ctx.fillStyle = '#0c0a1e'; ctx.fill();
  rr(x, y, w, h, 26); ctx.fillStyle = '#251f4d'; ctx.fill();
  text(it.icon, W / 2, y + 62, 40, TEXT, 500);
  text(it.name, W / 2, y + 100, 24, TEXT, 800);
  text(tr('Unlocks free at ★ {0} · you have {1}', it.stars, totalStars()), W / 2, y + 128, 13, MUTED, 600);
  text(tr('prototype: no real payment'), W / 2, y + 150, 11, '#6f69a0', 600);
  modal(() => { shop = null; });
  rr(x + 20, y + h - 76, 110, 52, 26); ctx.fillStyle = '#3a3270'; ctx.fill(); text(tr('Cancel'), x + 75, y + h - 43, 16, TEXT, 700);
  region(x + 20, y + h - 76, 110, 52, () => { playClick(); shop = null; });
  bigButton(x + 142, y + h - 76, w - 162, 52, tr('Buy {0}', it.price), GOLD);
  region(x + 142, y + h - 76, w - 162, 52, () => {
    save.owned = save.owned || {}; save.owned[it.id] = true; save.instrument = it.id; persist();
    shop = null; browse = null; silence(); arpeggio(it.id); playStar(2, 0.7);
  });
  region(W / 2 - 40, y + 30, 80, 50, () => { silence(); arpeggio(it.id); });   // simgeye dokun: yeniden dinle
}
function bigButton(x, y, w, h, label, col, tcol = '#1b1530') {
  rr(x, y + 5, w, h, h / 2); ctx.fillStyle = shade(col, -0.45); ctx.fill();
  rr(x, y, w, h, h / 2); ctx.fillStyle = col; ctx.fill();
  rr(x + 8, y + 5, w - 16, h * 0.35, h / 4); ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fill();
  ctx.font = `800 24px "Segoe UI", system-ui, sans-serif`;
  const sz = Math.min(24, 24 * (w - 28) / Math.max(1, ctx.measureText(label).width));   // uzun çeviriler sığsın
  text(label, x + w / 2, y + h / 2 + sz / 3, sz, tcol, 800);
}

// ================= HARİTA =================
// Her şarkı bir sayfa (bölge); oklarla şarkılar arasında gezilir.
const SONG_HUE = { star: '#b197fc', moon: '#74c0fc', lamb: '#8ce99a', fj: '#ffa94d', ode: '#f783ac', jb: '#66d9e8', usta: '#ff8787', iki: '#ffc94d',
  dd: '#a9e34b', lb: '#4dd4ac', ab: '#ffd8a8', row: '#91a7ff', saints: '#ffc078', sus: '#e599f7', mice: '#c0eb75', morning: '#ffe066', elise: '#99e9f2', mk: '#ff922b',
  prizma: '#e599f7', sakura: '#fcc2d7', wish: '#ff8787', silent: '#a5d8ff', turca: '#ffa94d', canon: '#d0bfff',
  oldman: '#ffd43b', alouette: '#ffa8a8', spider: '#b2f2bb', michael: '#74c0fc', birthday: '#f783ac', camptown: '#ffc078', deck: '#69db7c', joy: '#ffe066',
  cucaracha: '#ff922b', sailor: '#4dabf7', scarborough: '#a9e34b', goinhome: '#e9c46a', swan: '#e7f5ff', cancan: '#ff6b6b', prelude: '#91a7ff', fifth: '#ff8787',
  ent2: '#ffd8a8', turca2: '#ffa94d', turca3: '#ffa94d', 'full:turca': '#ffa94d', 'full:ent': '#ffd8a8' };
const songLevels = id => LEVELS.map((l, i) => ({ l, i })).filter(x => x.l.song === id);
const songDone = id => songLevels(id).every(x => save.best[x.l.id]);
const songOpen = si => ALL_OPEN || !!SONGS[si].earOnly || si === 0 || songDone(SONGS[si - 1].id) || SONGS.slice(si).some(x => songLevels(x.id).some(y => save.best[y.l.id]));
let mapSong = 0, mapSlide = 0, mapTip = null;

// ---- Çıkartmalar ve çok parçalı eserler (muzik.js; bolumler.js SERIES) ----
// Çıkartma şarkı başına; çok parçalı eserde (Turkish March I–III, The Entertainer I–II) seri başına, bütün parçalar bitince.
const MUSIC = window.SN_MUSIC || { FACTS: [], GROUPS: [], STICKERS: {} }, SERIES = window.SN_SERIES || {};
const stickerKey = id => (SONG[id] && SONG[id].series) || id;
const stickerDone = key => (SERIES[key] ? SERIES[key].parts.every(songDone) : !!SONG[key] && songDone(key));
const stickerTitle = key => (SERIES[key] ? SERIES[key].title : SONG[key] ? SONG[key].title : key);
const stickerCount = () => Object.keys(MUSIC.STICKERS).filter(stickerDone).length;
// Eserin tamamı: parçaların cümleleri art arda; ödül çalımı için yapay şarkı ('full:turca'), SONGS listesinde yok
for (const [id, se] of Object.entries(SERIES)) {
  const first = SONG[se.parts[0]], phrases = {}, order = [], partOf = [];
  se.full.forEach(([sid, p], i) => { phrases['p' + i] = SONG[sid].phrases[p]; order.push('p' + i); partOf.push(se.parts.indexOf(sid) + 1); });
  const chords = [...new Set(se.parts.slice().reverse().flatMap(sid => SONG[sid].chords || []))];   // ilk akor = bitişin toniği (son parça)
  SONG['full:' + id] = { id: 'full:' + id, title: se.title, tempo: first.tempo, meter: first.meter, pickup: first.pickup,
    chords: chords.length ? chords : undefined, phrases, order, partOf, full: id };
}
const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V'];
// ödül şeridindeki kutu etiketi: o kısmı çalan bölümün numarası (yoksa cümle harfi); eserin tamamında parça no.
function partLabel(s, p, i) {
  if (s.partOf) return ROMAN[s.partOf[i]] || String(s.partOf[i]);
  const L = LEVELS.findIndex(l => l.song === s.id && l.phrase === p && !l.earOnly);
  return L >= 0 ? String(levelNo(L)) : p;
}
const showMapTip = msg => { mapTip = { msg, at: performance.now() }; };
const earStars = () => { const e = save.ear || (save.ear = {}); return LEVELS.reduce((a, l) => a + (e[l.id] ? e[l.id].stars : 0), 0); };
function currentSong() {                                   // ilk bitmemiş şarkı
  const i = MAIN_SONGS.findIndex(s => !songDone(s.id));
  return i < 0 ? MAIN_SONGS.length - 1 : i;
}
function nodePos(k, n) {                                   // aşağıdan yukarı zikzak
  const y = 640 - k * (n > 1 ? 440 / (n - 1) : 0);
  const x = n === 1 ? W / 2 : [210, 120, 290, 150, 270][k % 5];
  return [x, y];
}
function drawMap(now) {
  const MS = earMode ? SONGS : MAIN_SONGS; if (mapSong >= MS.length) mapSong = MS.length - 1;
  const t = now / 1000, s = SONGS[mapSong], hue = SONG_HUE[s.id] || '#b197fc', open = songOpen(mapSong);
  drawSky(now);
  // bölge rengi: hafif bir ışıma
  const g = ctx.createRadialGradient(W / 2, 420, 20, W / 2, 420, 380);
  g.addColorStop(0, hue + '22'); g.addColorStop(1, hue + '00'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.translate(mapSlide * 60, 0); ctx.globalAlpha = 1 - Math.abs(mapSlide);
  mapSlide *= 0.8; if (Math.abs(mapSlide) < 0.01) mapSlide = 0;
  text(s.title + (songEarDone(s.id) ? ' 🏅' : ''), W / 2, 112, 28, TEXT, 800);
  text(s.earOnly ? tr('Ear Master · unlocked with ear stars') : tr('Song {0}/{1}', mapSong + 1, MS.length), W / 2, 138, 14, hue, 700);
  const lvls = songLevels(s.id), n = lvls.length;
  const pts = lvls.map((_, k) => nodePos(k, n));
  ctx.save(); ctx.setLineDash([2, 10]); ctx.lineCap = 'round'; ctx.lineWidth = 5; ctx.strokeStyle = '#ffffff30';
  ctx.beginPath(); pts.forEach(([x, y], i) => {
    if (!i) ctx.moveTo(x, y); else { const [px, py] = pts[i - 1]; ctx.bezierCurveTo(px, py - 60, x, y + 60, x, y); }
  }); ctx.stroke(); ctx.restore();
  const cur = earMode ? LEVELS.findIndex((l, i) => earPlayable(i) && !save.ear[l.id]) : LEVELS.findIndex((l, i) => unlocked(i) && !save.best[l.id]);
  lvls.forEach(({ l, i }, k) => {
    const [x, y] = pts[k], op = earMode ? earPlayable(i) : unlocked(i), best = bestOf(l.id);
    const bob = i === cur ? Math.sin(t * 3) * 4 : 0, r = 32;
    if (i === cur) { circle(x, y + bob, r + 10 + Math.sin(t * 3) * 3); ctx.fillStyle = '#ffd43b22'; ctx.fill(); }
    circle(x, y + 6 + bob, r); ctx.fillStyle = op ? shade(best ? GOLD : hue, -0.5) : '#1d1838'; ctx.fill();
    circle(x, y + bob, r); ctx.fillStyle = op ? (best ? GOLD : hue) : '#2a2450'; ctx.fill();
    if (op) text(String(levelNo(i)), x, y + bob + 10, 26, '#1b1530', 800);
    else if (l.earOnly) { text('🔒', x, y - 2, 16, '#fff', 500); text(`👂${l.earStars}`, x, y + 18, 12, '#8ce99a', 800); }
    else text('🔒', x, y + 8, 20, '#fff', 500);
    text(lvText(l).title, x, y + r + (best ? 40 : 22), 12, op ? '#cfc9f2' : '#4d4778', 600);
    if (best) for (let q = 0; q < 3; q++) star(x - 20 + q * 20, y + r + 16, 8, q < best.stars ? (best.assisted ? '#8d88ad' : GOLD) : '#3a3360');
    if (l.isNew && op && !best && !earMode) { rr(x + 16, y - r - 6, 44, 18, 9); ctx.fillStyle = GOLD; ctx.fill(); text('NEW', x + 38, y - r + 7, 10, '#1b1530', 800); }
    if (op && !fade) region(x - r, y - r, r * 2, r * 2, () => { playPop(); go(() => startLevel(i)); });
    if (i === cur) text('▼', x, y - 48 + Math.sin(t * 4) * 5, 20, GOLD, 800);
  });
  if (!open) {
    rr(50, 330, W - 100, 90, 20); ctx.fillStyle = '#0c0a1ee0'; ctx.fill();
    text(tr('🔒 Locked'), W / 2, 365, 20, TEXT, 800);
    text(tr('Finish "{0}" first', SONGS[mapSong - 1].title), W / 2, 395, 14, MUTED, 600);
  }
  ctx.restore();
  // şarkı bitince tamamını dinle
  const badge = songEarDone(s.id);
  const wholeOk = s.series && !earMode && stickerDone(s.series);   // çok parçalı eser bitti: tamamını da dinle
  if (wholeOk) {
    rr(W / 2 - 184, 724, 176, 42, 21); ctx.fillStyle = '#ffffff14'; ctx.fill();
    text(tr('🎵 This part'), W / 2 - 96, 751, 15, GOLD, 700);
    region(W / 2 - 184, 724, 176, 42, () => { playPop(); go(() => startReward(s.id, false, false)); });
    rr(W / 2 + 8, 724, 176, 42, 21); ctx.fillStyle = '#ffd43b22'; ctx.fill();
    text(tr('🎼 Whole piece'), W / 2 + 96, 751, 15, GOLD, 700);
    region(W / 2 + 8, 724, 176, 42, () => { playPop(); go(() => startReward('full:' + s.series, false, false)); });
  } else if (songDone(s.id) || badge) {
    rr(W / 2 - 92, 698, 184, 46, 23); ctx.fillStyle = badge ? '#ffd43b22' : '#ffffff14'; ctx.fill();
    text(badge ? tr('🏅 Hear the song') : tr('🎵 Hear the song'), W / 2, 727, 16, GOLD, 700);
    region(W / 2 - 92, 698, 184, 46, () => { playPop(); go(() => startReward(s.id, false, badge)); });
  } else if (s.series && !earMode) text(tr('Part {0} of {1} · finish all for the whole piece', ROMAN[s.part], SERIES[s.series].parts.length), W / 2, 727, 12, MUTED, 600);
  // üst çubuk
  roundIcon(36, 39, 18, '‹', () => go(() => { scene = 'title'; }));
  roundIcon(80, 39, 18, instrument().icon, () => cycleInstrument(1, true));   // ses: dokun → sıradaki açık ses
  if (!earMode) roundIcon(earUnlocked() ? 168 : 124, 39, 18, '📒', () => { playPop(); album = { at: performance.now(), sel: null }; go(() => { scene = 'album'; }); });
  if (earUnlocked()) {                                       // kulak modu anahtarı
    roundIcon(124, 39, 18, '👂', () => { earMode = !earMode; playPop(); showMapTip(earMode ? tr('Ear mode · replay solved levels without colours') : tr('Ear mode off')); }, earMode ? '#2f9e44' : '#ffffff18');
  }
  rr(W - 104, 22, 86, 34, 17); ctx.fillStyle = earMode ? '#2f9e4433' : '#ffffff12'; ctx.fill();
  if (earMode) { text('👂', W - 84, 45, 15, TEXT, 600); text(`${earStars()}/${LEVELS.length * 3}`, W - 52, 45, 15, TEXT, 700); }
  else { star(W - 84, 39, 10, GOLD); text(`${totalStars()}/${MAIN_LV.length * 3}`, W - 52, 45, 15, TEXT, 700); }
  if (mapTip) { const k = (now - mapTip.at) / 2200; if (k > 1) mapTip = null; else { ctx.globalAlpha = Math.min(1, (1 - k) * 4); rr(40, 176, W - 80, 30, 15); ctx.fillStyle = '#000000aa'; ctx.fill(); text(mapTip.msg, W / 2, 196, 13, '#8ce99a', 700); ctx.globalAlpha = 1; } }
  // şarkılar arası oklar + noktalar
  if (mapSong > 0) roundIcon(34, 420, 22, '‹', () => { mapSong--; mapSlide = -1; playClick(); });
  if (mapSong < MS.length - 1) roundIcon(W - 34, 420, 22, '›', () => { mapSong++; mapSlide = 1; playClick(); });
  // şarkı noktaları: 30'dan çok şarkı varsa iki satır; aralık ekrana göre sıkışır
  const rowsN = MS.length > 30 ? 2 : 1, perRow = Math.ceil(MS.length / rowsN);
  const gap = Math.min(16, (W - 60) / perRow);
  MS.forEach((so, k) => {
    const r = Math.floor(k / perRow), c = k % perRow, n = Math.min(perRow, MS.length - r * perRow);
    circle(W / 2 + (c - (n - 1) / 2) * gap, rowsN === 1 ? 160 : 152 + r * 11, k === mapSong ? 4.5 : Math.min(3.5, gap * 0.25));
    ctx.fillStyle = k === mapSong ? hue : earMode ? (songEarDone(so.id) ? GOLD : so.earOnly ? '#2f9e44' : '#4d4778') : songDone(so.id) ? GOLD : '#4d4778'; ctx.fill();
  });
}
function roundIcon(x, y, r, label, fn, col = '#ffffff18') {
  circle(x, y, r); ctx.fillStyle = col; ctx.fill();
  text(label, x, y + r * 0.4, r * 1.2, TEXT, 700);
  region(x - r, y - r, r * 2, r * 2, fn);
}

// ================= BÖLÜM =================
let li = 0, LV = null, G = null, mirrors = {}, placedAt = {}, pv = null;
// ---- Jokerler: 💡 ayna ipucu (çözümdeki bir aynayı doğru yere kilitli koyar), 🔑 tam çözüm (hepsini koyar).
// Çözümler cozumler.js'te (cozum-yaz.cjs üretir). Joker kullanılan girişte yıldızlar gri (sıralamaya girmez).
// Stok save.jokers; başta 3 💡 + 1 🔑, şarkı bitince +1 💡, ödüllü reklam +1 💡, paket $0.99 (prototip: ödeme yok).
const SOLS = window.SN_SOLS || {};
let hinted = {}, jokerUsed = false, jokerPanel = null;
// Jokerler ve bonuslar tek envanterde (save.jokers). Bonuslar (2 Aralık 2026): 💥 bomba fazla notaların yarısını patlatır,
// 🪞 bu girişte +1 ayna, 🎯 çözümün ilk 3 notasının karesini gösterir, ☀️ sisli bölümde sisi kaldırır.
// Hepsi bu girişte yıldızları griler (sıralamaya girmez). Hediye: her 10 yeni bölümde rastgele bonus, her 50'de 💡; günlük hediye menu.js.
const BOOSTS = ['bomb', 'mirror', 'finder', 'sun'];
const jokers = () => { const j = save.jokers = save.jokers || { hint: 3, solve: 1 }; BOOSTS.forEach(k => { if (j[k] === undefined) j[k] = 1; }); return j; };
let extraMirrors = 0, finderOn = false, fogCleared = false;
const lim = () => LV.mirrors + extraMirrors;                // ayna sınırı (🪞 bonusla artar)
const jokerCount = k => (ALL_OPEN ? Infinity : jokers()[k]);
const jokerTake = k => { if (!ALL_OPEN) jokers()[k]--; jokerUsed = true; persist(); };
function useHint() {
  const full = SOLS[LV.id]; if (!full) { showBanner(tr('No hint for this level'), MUTED); return false; }
  const sol = solMirrors(full), btnWrong = trigLv() && full.btn && btn !== full.btn;
  const need = Object.keys(sol).filter(k => mirrors[k] !== sol[k]);
  const extra = Object.keys(mirrors).filter(k => sol[k] !== mirrors[k]);
  if (!need.length && !extra.length && !btnWrong) { showBanner(tr('Already solved · press ▶'), '#8ce99a'); return false; }
  jokerTake('hint');
  if (!need.length && extra.length) { extra.forEach(k => delete mirrors[k]); showBanner(tr('💡 Removed the extra mirrors'), GOLD); }
  else if (!need.length) {                                    // aynalar doğru: düğmeyi yerine koy
    btn = full.btn; const [r, c] = btn.split(',').map(Number); burst(cx(c), cy(r), GOLD, 18, 180);
    showBanner(tr('💡 The 🔘 button is in place'), GOLD);
  } else {
    const k = need[0];                                       // yol sırasıyla ilk eksik ayna
    if (!mirrors[k] && used() >= lim() && extra.length) delete mirrors[extra.find(e => e !== k) || extra[0]];
    mirrors[k] = sol[k]; hinted[k] = true; placedAt[k] = performance.now();
    const [r, c] = k.split(',').map(Number); burst(cx(c), cy(r), GOLD, 18, 180);
    showBanner(tr('💡 One mirror placed · it is locked'), GOLD);
  }
  win = null; lastRun = null; refresh(); playStar(1); return true;
}
function useSolve() {
  const full = SOLS[LV.id]; if (!full) { showBanner(tr('No solution for this level'), MUTED); return false; }
  jokerTake('solve');
  const sol = solMirrors(full); if (trigLv() && full.btn) btn = full.btn;
  mirrors = { ...sol }; hinted = {}; Object.keys(sol).forEach(k => { hinted[k] = true; placedAt[k] = performance.now(); });
  win = null; lastRun = null; refresh(); playStar(2); showBanner(tr('🔑 Full solution · press ▶'), GOLD);
  return true;
}
// ---- Bonuslar ----
const boostName = k => ({ hint: tr('Mirror hint'), solve: tr('Full solution'), bomb: tr('Note bomb'), mirror: tr('Extra mirror'), finder: tr('Note finder'), sun: tr('Clear the fog') })[k];
const BOOST_ICON = { hint: '💡', solve: '🔑', bomb: '💥', mirror: '🪞', finder: '🎯', sun: '☀️' };
// çözüm yolunun kareleri ve notaları (bomba ve bulucu için)
function solPath() {
  const full = SOLS[LV.id]; if (!full) return null;
  const rs = SN.simAll(VS, solMirrors(full));
  return rs.every(r => r.outcome === 'ok') ? rs : null;
}
function useBomb() {
  const rs = solPath(); if (!rs) { showBanner(tr('Not available on this level'), MUTED); return false; }
  const keep = new Set(rs.flatMap(r => r.steps.map(s => s.r + ',' + s.c)));
  const cand = [];
  for (let r = 0; r < G.rows; r++) for (let c = 0; c < G.cols; c++) if (G.cells[r][c].note && !keep.has(r + ',' + c)) cand.push([r, c]);
  if (!cand.length) { showBanner(tr('No extra notes to clear'), MUTED); return false; }
  jokerTake('bomb');
  cand.sort(() => Math.random() - 0.5).slice(0, Math.ceil(cand.length / 2)).forEach(([r, c], i) => {
    const col = COL[G.cells[r][c].note]; G.cells[r][c].note = null; delete mirrors[r + ',' + c];
    setTimeout(() => { burst(cx(c), cy(r), col, 16, 200); playShatter(0); }, i * 60);
  });
  shake = 0.6; win = null; lastRun = null; refresh();
  showBanner(tr('💥 Half of the extra notes are gone'), GOLD); return true;
}
function useMirrorBoost() { jokerTake('mirror'); extraMirrors++; playStar(1); showBanner(tr('🪞 +1 mirror for this level'), GOLD); return true; }
function useFinder() {
  if (!solPath()) { showBanner(tr('Not available on this level'), MUTED); return false; }
  jokerTake('finder'); finderOn = true; playStar(1); showBanner(tr('🎯 The first 3 notes are marked'), GOLD); return true;
}
function useSun() {
  if (!LV.fog || !fogOn()) { showBanner(tr('Only on foggy levels'), MUTED); return false; }
  jokerTake('sun'); fogCleared = true; playStar(2); showBanner(tr('☀️ The fog has lifted'), GOLD); return true;
}
// 🎯: çözümde beyaz topun çaldığı ilk 3 notanın karesi, sırayla numaralı altın halka
function drawFinder(now) {
  const rs = solPath(); if (!rs) return;
  rs[0].hits.slice(0, 3).forEach((h, i) => {
    const x = cx(h.c), y = cy(h.r), k = 0.5 + Math.sin(now / 250 + i) * 0.5;
    circle(x, y, cs * 0.44); ctx.strokeStyle = `rgba(255,212,59,${0.55 + k * 0.45})`; ctx.lineWidth = 3; ctx.stroke();
    circle(x - cs * 0.3, y - cs * 0.3, 9); ctx.fillStyle = GOLD; ctx.fill(); text(String(i + 1), x - cs * 0.3, y - cs * 0.3 + 4, 11, '#1b1530', 800);
  });
}
function drawJokerPanel(now) {
  const k = back((now - jokerPanel.at) / 350), w = 350, rowsH = 56, items = ['hint', 'solve', 'bomb', 'mirror', 'finder', 'sun'];
  const h = 104 + items.length * rowsH + 128, x = (W - w) / 2, y = Math.max(40, (H - h) / 2) + (1 - k) * 40;
  ctx.fillStyle = 'rgba(8,6,20,0.75)'; ctx.fillRect(0, 0, W, H);
  rr(x, y + 6, w, h, 26); ctx.fillStyle = '#0c0a1e'; ctx.fill();
  rr(x, y, w, h, 26); ctx.fillStyle = '#251f4d'; ctx.fill();
  text(tr('Jokers & boosts'), W / 2, y + 42, 22, TEXT, 800);
  text(tr('Stars for this try turn grey'), W / 2, y + 64, 12, MUTED, 600);
  modal(() => { jokerPanel = null; });
  const SUB = { hint: tr('One mirror in the right spot'), solve: tr('Places every mirror'), bomb: tr('Blows up half of the extra notes'),
    mirror: tr('One more mirror for this level'), finder: tr('Marks the first 3 notes of the path'), sun: tr('Lifts the fog (foggy levels)') };
  const FN = { hint: useHint, solve: useSolve, bomb: useBomb, mirror: useMirrorBoost, finder: useFinder, sun: useSun };
  items.forEach((key, i) => {
    const yy = y + 84 + i * rowsH, n = jokerCount(key), usable = key !== 'sun' || (LV.fog && fogOn()), ok = n > 0 && usable;
    rr(x + 16, yy, w - 32, rowsH - 8, 16); ctx.fillStyle = ok ? '#3a3270' : '#2a2450'; ctx.fill();
    text(BOOST_ICON[key], x + 44, yy + 32, 22, TEXT, 500);
    text(boostName(key), x + 70, yy + 21, 15, ok ? TEXT : MUTED, 700, 'left');
    text(SUB[key], x + 70, yy + 38, 11, MUTED, 600, 'left');
    rr(x + w - 64, yy + 12, 34, 24, 12); ctx.fillStyle = ok ? GOLD : '#4d4778'; ctx.fill();
    text(n === Infinity ? '∞' : String(n), x + w - 47, yy + 29, 13, '#1b1530', 800);
    region(x + 16, yy, w - 32, rowsH - 8, () => { if (!ok) { playClick(); if (!usable) showBanner(tr('Only on foggy levels'), MUTED); return; } if (FN[key]()) jokerPanel = null; });
  });
  // stok: ödüllü reklam ve paket (prototip: reklam ve ödeme yok)
  const fy = y + 84 + items.length * rowsH + 6;
  rr(x + 16, fy, w - 32, 42, 21); ctx.fillStyle = '#ffffff12'; ctx.fill();
  text(tr('📺 Watch an ad: +1 random boost'), W / 2, fy + 27, 14, '#cfc9f2', 700);
  region(x + 16, fy, w - 32, 42, () => { const b = BOOSTS[Math.floor(Math.random() * BOOSTS.length)]; jokers()[b]++; persist(); playPop(); showBanner(tr('+1 {0} (prototype: no real ad)', BOOST_ICON[b] + ' ' + boostName(b)), GOLD); });
  bigButton(x + 16, fy + 52, w - 32, 50, tr('Pack: 5 💡 + 2 🔑 + 2 of each boost · $1.99'), GOLD);
  region(x + 16, fy + 52, w - 32, 50, () => { const j = jokers(); j.hint += 5; j.solve += 2; BOOSTS.forEach(b => j[b] += 2); persist(); playStar(2); showBanner(tr('Pack added (prototype: no payment)'), GOLD); });
}
let mode = 'edit', run = null, win = null, banner = null, intro = null, listen = null;
let flashes = {}, shake = 0, cs = 60, ox = 0, oy = 0, enterAt = 0;
const used = () => Object.keys(mirrors).length;
// ---- Sis (Usta Turu): yol yalnızca ilk dönüşe (ayna/sekme) kadar görünür, rozet ve uyarı yok.
// Her ▶ bir deneme; yıldızlar deneme sayısından. Tam önizleme opsiyonel yardım (ödüllü reklam) → gri yıldız.
let lastRun = null, tries = 0;                         // tries: bu girişteki deneme sayısı                                   // sisli bölümde son başarısız denemenin yolu
// ---- Kulak modu: bitirilmiş bölümler renksiz ve harfsiz yeniden oynanır. Nota kareleri ve melodi şeridi gri,
// önizleme rozeti ve "hangi nota yanlış" ipucu yok; 👂 Hear aracıyla kareye dokununca yalnız sesi duyulur.
// Yıldızlar ayrı tutulur (save.ear), kazanınca renkler açılır. İlk şarkı bitince açılır.
let earMode = false, hearOn = false;
const earUnlocked = () => ALL_OPEN || songDone(SONGS[0].id);
const earOn = () => earMode && scene === 'game' && !win;       // kazanınca renkler görünür
const EAR_TILE = '#6f68a8', EAR_PILL = '#8f88c8';
const akey = () => (earMode ? 'ear:' : '') + LV.id;            // sis önizleme yardımı moda göre ayrı
const bestOf = id => (earMode ? save.ear : save.best)[id];
const earPlayable = i => { const l = LEVELS[i]; return l.earOnly ? ALL_OPEN || earStars() >= l.earStars : unlocked(i) && !!save.best[l.id]; };
const songEarDone = id => !!save.ear && songLevels(id).every(x => save.ear[x.l.id] && save.ear[x.l.id].stars === 3);   // altın kulak rozeti
const levelNo = i => (LEVELS[i].earOnly ? LEVELS.slice(0, i + 1).filter(l => l.earOnly).length : i + 1);   // Kulak Ustası kendi içinde 1..6
let hearsLeft = Infinity;                                       // Kulak Ustası: sınırlı dinleme
const fogOn = () => !!LV && !!LV.fog && !save.assisted[akey()] && !fogCleared;
function fogSteps(steps) {
  const out = [];
  for (const st of steps) { out.push(st); if (st.t > 0 && (st.turn || st.bounce)) break; }
  return out;
}
LEVELS.forEach(l => { if (l.fog && save.best[l.id] && !save.best[l.id].fog) delete save.best[l.id]; });
persist();
// İki Ses: VS = her top için {lv, g} görünümü (core.views); pvs = her topun önizlemesi, pv = 1. top
let VS = [], pvs = [];
const GOLD2 = '#ffc94d';
const duet = () => VS.length > 1;
const ballName = b => (b ? tr('Gold ball') : tr('White ball'));
// Düğme (düet): altın top kendi okunda bekler, beyaz top 🔘 düğmenin karesine ilk girdiğinde kalkar.
// Düğmeyi oyuncu koyar (alt çubukta 🔘 → kareye dokun); senkronu yani altın topun girişini o ayarlar.
// Altın topun yolu düğmeden bağımsız benzetilir; res.t0 = kalkış anı (beyazın saatinde), res.notrig = kalkmadı.
const trigLv = () => VS.length > 1 && !!VS[1].trig;
let btn = null, btnMode = false;
const simNow = () => {
  const rs = SN.simAll(VS, mirrors);
  if (trigLv()) { const t0 = SN.firstEntry(rs[0], btn); rs[1].t0 = t0 === null ? 0 : t0; rs[1].notrig = t0 === null; }
  return rs;
};
const refresh = () => { pvs = simNow(); pv = pvs[0]; };
// Prizma: altın top beyazın prizmada ayrıldığı yerde doğar; giriş farkı adım olarak (0 = doğru vuruş)
const prismLv = () => VS.length > 1 && !!VS[1].prism;
const entryOf = rs => ((prismLv() || trigLv()) && rs[0].outcome === 'ok' && rs[1].outcome === 'ok' && !rs[1].notrig ? SN.entryOff(LV, rs[0], rs[1]) : 0);
const entryTip = d => (d > 0 ? tr('Gold ball comes in {0} squares too late', Math.abs(d)) : tr('Gold ball comes in {0} squares too early', Math.abs(d))) + (trigLv() ? tr(' · move the 🔘') : '');
// tüm toplar ritimde mi (prizmada ve düğmede giriş vuruşu dahil); tarayıcı testi de kullanır
const rhythmAll = rs => rs.every((r, b) => !LV.rhythm || SN.rhythm(VS[b].lv, r, LV.tempo).ok) && !(trigLv() && rs[1].notrig) && entryOf(rs) === 0;
const solMirrors = s => { const o = { ...s }; delete o.btn; return o; };   // cozumler.js: düğmeli düette çözümde btn de var
function applySol(s) { mirrors = solMirrors(s || {}); btn = (s && s.btn) || null; refresh(); }   // testler için: çözümü yerleştir

function startLevel(i) {
  scene = 'game'; li = i; LV = LEVELS[i]; G = SN.parse(LV); VS = SN.views(LV, G);
  mirrors = {}; placedAt = {}; tries = 0; hinted = {}; jokerUsed = false; jokerPanel = null;          // yalnızca sabit (gri) aynalar başta yerinde
  btn = null; btnMode = false;
  mode = 'edit'; run = null; win = null; banner = null; listen = null; flashes = {}; parts = [];
  cs = Math.floor(Math.min(66, (W - 40) / G.cols, (H - 190 - 170) / G.rows));
  ox = Math.round((W - cs * G.cols) / 2); oy = 186 + Math.round(((H - 190 - 170) - cs * G.rows) / 2);
  if (LV.earOnly) earMode = true;
  extraMirrors = 0; finderOn = false; fogCleared = false;
  refresh(); lastRun = null; hearOn = false; hearsLeft = LV.hears || Infinity;
  enterAt = performance.now();
  intro = save.best[LV.id] || earMode ? null : { at: performance.now() };   // ilk girişte tanıtım kartı
  if (!intro) setTimeout(playTarget, 350);
}
const toMap = () => { mapSong = Math.max(0, SONGS.findIndex(x => x.id === LV.song)); scene = 'map'; };
const cx = c => ox + (c + 0.5) * cs, cy = r => oy + (r + 0.5) * cs;

function playTarget() {
  if (mode === 'play') return;
  silence(); ac();
  const spb = 60 / LV.tempo, parts = LV.parts || [{ notes: LV.notes, beats: LV.beats, delay: 0 }];
  const times = parts.map(() => []); let end = 0;
  parts.forEach((p, b) => {
    let t = 0.05 + p.delay * spb;
    p.notes.forEach((n, i) => { times[b].push(t); playNote(FREQ[n], b ? 0.3 : 0.42, t, (p.beats[i] || p.lastBeat || 2) * spb); t += (p.beats[i] || 1) * spb; });
    end = Math.max(end, t);
  });
  listen = { start: performance.now(), times: times[0], times2: times[1] || [], end };
}

const SET = () => LV.mirrorSet || ['/', '\\'];
function tapCell(r, c) {
  if (earOn() && hearOn) {                                   // kulak modu: kareyi yalnız dinle
    const n = G.cells[r][c].note;
    if (n && hearsLeft <= 0) { showBanner(tr('No listens left on this level'), '#ffa94d'); return; }
    if (n) { hearsLeft--; silence(); ac(); playNote(FREQ[n], 0.42, 0, 0.5); flashes[r + ',' + c] = { at: performance.now(), ok: true }; }
    else playClick();
    return;
  }
  if (btnMode) {                                             // düğme aracı: kareye düğme koy / taşı / kaldır
    const k = r + ',' + c;
    if (G.cells[r][c].wall) { showBanner(tr('The button cannot go on a wall'), MUTED); return; }
    btn = btn === k ? null : k; btnMode = false; playPop();
    if (btn) { burst(cx(c), cy(r), '#ff8787', 10, 140); showBanner(tr('🔘 Gold starts when white rolls over it'), GOLD2); }
    win = null; lastRun = null; refresh(); return;
  }
  if (hinted[r + ',' + c]) { showBanner(tr('Hint mirrors are locked'), GOLD); return; }
  if (!SN.placeable(G, r, c)) { if (G.cells[r][c].fixed) showBanner(tr('This mirror is fixed'), MUTED); return; }
  const k = r + ',' + c, m = mirrors[k];
  if (!m) {
    if (used() >= lim()) { showBanner(tr('No mirrors left · tap one to remove it'), '#ffa94d'); return; }
    mirrors[k] = SET()[0]; placedAt[k] = performance.now(); playPop();
  } else {
    const i = SET().indexOf(m);
    if (i + 1 < SET().length) { mirrors[k] = SET()[i + 1]; placedAt[k] = performance.now(); playClick(); }
    else { delete mirrors[k]; playClick(); tone('sine', 420, 0.07, 0.002, 0.08); }
  }
  win = null; lastRun = null; refresh();

}
function showBanner(msg, col = TEXT, dur = 1.8) { banner = { msg, col, at: performance.now(), dur }; }

// ---------- Oynatma ----------
function startRun() {
  if (mode === 'play') { silence(); mode = 'edit'; run = null; return; }
  silence(); ac(); win = null; banner = null; listen = null;
  if (LV.fog) tries++;
  btnMode = false;
  const resAll = simNow(), res = resAll[0], SPB = 60 / LV.tempo, lead = 0.35;
  if (trigLv() && resAll[1].notrig) resAll[1] = { steps: [], hits: [], outcome: 'notrig', gaps: [], got: 0, t0: 0, notrig: true };
  let off = resAll.map(() => 0);                      // her topun kalkış gecikmesi (adım)
  if (prismLv() || trigLv()) off = [0, resAll[1].t0]; // altın top ayrıldığı / düğmeye basıldığı anda kalkar
  else if (resAll.length > 1) {
    const first = resAll.map(r => (r.hits.length ? r.hits[0].t : 0));
    const want = resAll.map((r, b) => first[0] + LV.parts[b].delay - first[b]);
    const mn = Math.min(...want); off = want.map(x => x - mn);
  }
  resAll.forEach((r, b) => r.steps.forEach(s => {
    const when = lead + (off[b] + s.t) * SPB;
    if (s.hit !== undefined) { const h = r.hits[s.hit], L2 = VS[b] ? VS[b].lv : LV, nb = L2.beats[s.hit]; playNote(FREQ[h.note], b ? 0.3 : 0.42, when, (nb || L2.lastBeat || 2) * SPB); if (!h.ok) playBuzz(when); }
    if (b === 0 && trigLv() && btn && s.t === off[1] && !resAll[1].notrig) playPress(when);
    if (s.broken) playShatter(when);
    if (s.split && !b) playSplit(when);
    if (s.bounce) playKnock(when - SPB / 2 + 0.02);
    else if (s.turn && s.hit === undefined) playClick(when);
  }));
  const endSteps = Math.max(...resAll.map((r, b) => off[b] - off[0] + r.steps.length - 1));
  run = { res, resAll, off, spb: SPB, start: performance.now() + (lead + off[0] * SPB) * 1000, end: endSteps * SPB + 0.5, last: -1, last2: -1 };
  mode = 'play'; flashes = {};
}
function finishRun() {
  let res = run.res, lvv = LV; const resAll = run.resAll; mode = 'edit'; run = null;
  if (resAll.length > 1) {
    const bad = resAll.findIndex(r => r.outcome !== 'ok');
    if (bad >= 0) { showBanner(`${ballName(bad)}: ${failText(resAll[bad], VS[bad].lv)}`, '#ff8787', 2.6); return; }
    const qb = resAll.findIndex((r, b) => !SN.rhythm(VS[b].lv, r, LV.tempo).ok);   // ritmi tutmayan top (ipucu için)
    if (qb > 0) { res = resAll[qb]; lvv = VS[qb].lv; }
  }
  let q0 = res.outcome === 'ok' ? SN.rhythm(lvv, res, LV.tempo) : null;
  const eo = q0 && q0.ok ? entryOf(resAll) : 0;
  if (eo) q0 = { ...q0, ok: false, entry: eo };          // prizma: altın top yanlış vuruşta girdi
  if (LV.fog && q0 && !q0.ok) {                     // sisli bölümde ritimsiz bitiş = başarısız deneme
    showBanner(tr('Rhythm off: {0}', rhythmTip(q0, res)), '#ff8787', 3);
    if (fogOn()) lastRun = res.steps;
    return;
  }
  if (res.outcome === 'ok') {
    const q = q0, u = used();
    // sisli bölüm: yıldızlar bu girişteki deneme sayısından; ilk çözümün deneme sayısı ayrıca saklanır (sıralama için)
    const assisted = !!save.assisted[akey()] || jokerUsed, book = earMode ? save.ear : save.best;
    const wasDone = songDone(LV.song), wasBadge = songEarDone(LV.song), old = book[LV.id], first = !old;
    const stk = stickerKey(LV.song), hadStk = stickerDone(stk);
    const st = LV.fog ? [true, tries <= 3, tries === 1] : [true, !LV.rhythm || q.ok, u <= LV.par];
    if (LV.fog && first && !assisted && !earMode) { save.firstSolve = save.firstSolve || {}; save.firstSolve[LV.id] = tries; }
    const stars = st.filter(Boolean).length, wasOpen = INSTRUMENTS.filter(soundOpen);
    if (!old || (old.assisted && !assisted) || (stars > old.stars && (assisted === !!old.assisted))) { book[LV.id] = { stars, fog: !!LV.fog, assisted }; }
    // hediyeler: yeni bölüm sayacı (save.clears); her 50'de 💡, her 10'da rastgele bonus
    let gift = null;
    if (first && !earMode) {
      save.clears = (save.clears || 0) + 1;
      if (save.clears % 50 === 0) { jokers().hint++; gift = tr('🎁 Free 💡 hint · every 50 levels'); }
      else if (save.clears % 10 === 0) { const b = BOOSTS[Math.floor(Math.random() * BOOSTS.length)]; jokers()[b]++; gift = tr('🎁 Gift: +1 {0}', boostName(b)); }
    }
    const sticker = !earMode && MUSIC.STICKERS[stk] && !hadStk && stickerDone(stk) ? stk : null;
    // müzik bilgisi: ilk kez biten bölümde sıradaki bilgi, tekrar oynayınca açılmış bilgilerden biri
    const nf = MUSIC.FACTS.length; let fact = null;
    if (nf && first && !earMode) { fact = (save.facts || 0) % nf; save.facts = (save.facts || 0) + 1; }
    else if (nf) fact = Math.floor(Math.random() * Math.min(nf, Math.max(1, save.facts || 0)));
    persist();
    const newSounds = INSTRUMENTS.filter(it => soundOpen(it) && !wasOpen.includes(it));   // yıldızla yeni açılan sesler
    win = { at: performance.now(), songJustDone: !wasDone && songDone(LV.song), badge: earMode && !wasBadge && songEarDone(LV.song), st, stars, first, record: old && stars > old.stars, q, res, lvv, u, tries, assisted, shown: 0, newSounds, sticker, fact, gift };
    // kazanma fanfarı
    const a = 0.0;
    ['Do', 'Mi', 'Sol'].forEach((n, i) => playNote(FREQ[n] * 2, 0.22, a + i * 0.08));
  } else {
    showBanner(failText(res), '#ff8787', 2.4);
    if (fogOn()) lastRun = res.steps;
  }
}
function failText(res, L2 = LV) {
  if (res.outcome === 'wrong') {
    const n = res.hits.length, h = res.hits[n - 1];
    return earMode ? tr('Note {0} was the wrong note', n) : tr('Note {0} should be {1}, it played {2}', n, NN(L2.notes[n - 1]), NN(h.note));
  }
  if (res.outcome === 'nosplit') return tr('the white ball must pass through the prism first');
  if (res.outcome === 'notrig') return btn ? tr('never started: white did not roll over the 🔘') : tr('never started: place the 🔘 button on the white path');
  if (res.outcome === 'stuck') return tr('The ball got stuck');
  if (res.outcome === 'broken') return tr('The ball hit a mirror edge and shattered');
  return res.hits.length ? tr('Tune unfinished: {0}/{1} notes', res.got, L2.notes.length) : tr('The ball missed every note');
}
function rhythmTip(q, res, L2 = LV) {
  if (q.entry) return entryTip(q.entry);
  const i = q.okEach.findIndex(x => !x);
  if (i < 0) return '';
  const need = L2.beats[i], got = res.gaps[i];
  return (L2 !== LV ? tr('Gold ball') + ': ' : '') + tr('{0} needs {1} squares (you have {2})', earMode ? tr('Note {0} → {1}', i + 1, i + 2) : NN(L2.notes[i]) + ' → ' + NN(L2.notes[i + 1]), need, got);
}

// ---------- Bölüm çizimi ----------
function ballPos(steps, t, SPB) {
  const i = Math.floor(t / SPB), f = t / SPB - i;
  if (i >= steps.length - 1) { const s = steps[steps.length - 1]; return { x: cx(s.c), y: cy(s.r) }; }
  const a = steps[i], b = steps[i + 1];
  if (b.bounce) { const k = (f < 0.5 ? f : 1 - f) * cs; return { x: cx(a.c) + b.bx * k, y: cy(a.r) + b.by * k }; }
  return { x: cx(a.c) + (cx(b.c) - cx(a.c)) * f, y: cy(a.r) + (cy(b.r) - cy(a.r)) * f };
}
function pathPoints(steps, upto = steps.length - 1) {
  const pts = [];
  for (let i = 0; i <= upto && i < steps.length; i++) {
    const s = steps[i];
    if (s.bounce) { pts.push({ x: cx(s.c) + s.bx * cs * 0.4, y: cy(s.r) + s.by * cs * 0.4 }); pts.push({ x: cx(s.c), y: cy(s.r) }); }
    else pts.push({ x: cx(s.c), y: cy(s.r) });
  }
  return pts;
}
function polyline(pts) { ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); }

function drawMirror(r, c, m, now, fixed) {
  if (!fixed && hinted[r + ',' + c]) { circle(cx(c), cy(r), cs * 0.42); ctx.fillStyle = '#ffd43b26'; ctx.fill(); ctx.strokeStyle = '#ffd43b88'; ctx.lineWidth = 2; ctx.stroke(); }
  const k = r + ',' + c, pa = placedAt[k], s = pa ? back((now - pa) / 260) : 1;
  const x = cx(c), y = cy(r), L = cs * 0.34 * s;
  const [ax, ay, bx, by] = m === '/' ? [-L, L, L, -L] : m === '\\' ? [-L, -L, L, L] : m === '|' ? [0, -L * 1.25, 0, L * 1.25] : [-L * 1.25, 0, L * 1.25, 0];
  ctx.save(); ctx.lineCap = 'round';
  ctx.strokeStyle = '#00000066'; ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(x + ax, y + ay + 3); ctx.lineTo(x + bx, y + by + 3); ctx.stroke();
  ctx.shadowColor = fixed ? 'transparent' : '#bfe6ff'; ctx.shadowBlur = 12;
  const g = ctx.createLinearGradient(x - L, y - L, x + L, y + L);
  g.addColorStop(0, fixed ? '#8d88ad' : '#ffffff'); g.addColorStop(1, fixed ? '#5d5788' : '#a5d8ff');
  ctx.strokeStyle = g; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(x + ax, y + ay); ctx.lineTo(x + bx, y + by); ctx.stroke();
  ctx.restore();
}

// 🔘 düğme: karenin sol üst köşesinde, karenin çevresinde ince halka; basılınca söner
function drawButton(now, pressed) {
  const [r, c] = btn.split(',').map(Number), x0 = ox + c * cs, y0 = oy + r * cs;
  rr(x0 + 3, y0 + 3, cs - 6, cs - 6, 10); ctx.strokeStyle = pressed ? '#ff878744' : '#ff8787aa'; ctx.lineWidth = 2; ctx.stroke();
  const bx = x0 + 13, by = y0 + 13, R = Math.max(7, cs * 0.15);
  circle(bx, by + 2, R); ctx.fillStyle = '#5c1a1a'; ctx.fill();
  circle(bx, by + (pressed ? 2 : 0), R); ctx.fillStyle = pressed ? '#c92a2a' : '#ff6b6b'; ctx.fill();
  if (!pressed) { circle(bx - R * 0.3, by - R * 0.3, R * 0.3); ctx.fillStyle = '#ffffffaa'; ctx.fill(); }
}
function drawGame(now, dt) {
  drawSky(now, 0.4);
  const res = mode === 'play' ? run.res : pv;
  const t = mode === 'play' ? (now - run.start) / 1000 : 0;
  const curStep = mode === 'play' ? Math.floor(t / run.spb) : -1;

  // oynatırken yeni adım: kare parlaması + parçacık + sarsıntı
  if (mode === 'play' && curStep > run.last) {
    for (let s = run.last + 1; s <= curStep && s < res.steps.length; s++) {
      if (s < 0) continue;
      const st = res.steps[s];
      if (st.hit !== undefined) {
        const h = res.hits[st.hit];
        flashes[st.r + ',' + st.c] = { at: now, ok: h.ok };
        burst(cx(st.c), cy(st.r), h.ok ? (earOn() ? '#d0ebff' : COL[h.note]) : '#ff4d4f', h.ok ? 14 : 22);
        if (!h.ok) shake = 1;
      }
      if (st.broken) { burst(cx(st.c), cy(st.r), '#d0ebff', 26, 220); shake = 1; }
      if (st.split) ['#74c0fc', '#b197fc', '#f783ac', '#ffd43b'].forEach(c => burst(cx(st.c), cy(st.r), c, 6, 160));   // prizma

    }
    run.last = curStep;
  }
  const t2 = mode === 'play' && run.resAll.length > 1 ? t + (run.off[0] - run.off[1]) * run.spb : 0;
  if (mode === 'play' && run.resAll.length > 1) {
    const r2 = run.resAll[1], c2 = Math.floor(t2 / run.spb);
    for (let s = run.last2 + 1; s <= c2 && s < r2.steps.length; s++) {
      if (s < 0) continue;
      const st = r2.steps[s];
      if (st.hit !== undefined) { const h = r2.hits[st.hit]; flashes[st.r + ',' + st.c] = { at: now, ok: h.ok }; burst(cx(st.c), cy(st.r), h.ok ? (earOn() ? GOLD2 : COL[h.note]) : '#ff4d4f', h.ok ? 12 : 22); if (!h.ok) shake = 1; }
      if (st.broken) { burst(cx(st.c), cy(st.r), GOLD2, 26, 220); shake = 1; }
    }
    run.last2 = Math.max(run.last2, c2);
  }

  ctx.save();
  if (shake > 0) { ctx.translate((Math.random() - 0.5) * 12 * shake, (Math.random() - 0.5) * 12 * shake); shake = Math.max(0, shake - dt * 3); }

  // ---- üst çubuk ----
  roundIcon(34, 38, 18, '‹', () => { silence(); go(toMap); });
  if (mode !== 'play') {
    roundIcon(78, 38, 18, '💡', () => { playPop(); jokerPanel = { at: performance.now() }; }, jokerUsed ? '#ffd43b44' : '#ffffff18');
    const jn = jokerCount('hint') + jokerCount('solve');
    circle(92, 24, 8); ctx.fillStyle = jn ? GOLD : '#4d4778'; ctx.fill(); text(jn === Infinity ? '∞' : String(Math.min(99, jn)), 92, 28, 10, '#1b1530', 800);
  }
  text(lvText(LV).title, W / 2, 36, 20, TEXT, 800, 'center', W - 200);
  text(`${earMode ? '👂 ' : ''}${SONG[LV.song].title} · ${tr('Level {0}', levelNo(li))}${LV.k >= 4 ? ' · ⚡⚡ ' + tr('very fast ball') : LV.fast ? ' · ⚡ ' + tr('fast ball') : ''}`, W / 2, 56, 12, LV.fast ? '#ffd8a8' : MUTED, 600);
  // ayna sayacı
  const left = lim() - used();
  rr(W - 70, 22, 54, 34, 17); ctx.fillStyle = '#ffffff14'; ctx.fill();
  ctx.save(); ctx.lineCap = 'round'; ctx.lineWidth = 5; ctx.strokeStyle = left ? '#d0ebff' : '#4d4778';
  ctx.beginPath(); ctx.moveTo(W - 59, 47); ctx.lineTo(W - 47, 31); ctx.stroke(); ctx.restore();
  text(String(left), W - 30, 45, 17, left ? TEXT : '#ff8787', 800);

  // ---- melodi şeridi: boşluklar ritimle orantılı ----
  const fog = mode === 'edit' && fogOn(), ear = earOn(), blind = { hits: [], gaps: [], steps: [], outcome: 'fog', got: 0 };
  const hide = mode === 'edit' && (fog || ear);
  if (duet()) drawDuet(now, mode === 'play' ? run.resAll : hide ? pvs.map(() => blind) : pvs, t, t2);
  else drawMelody(now, hide ? blind : res);

  // ---- ızgara ----
  rr(ox - 10, oy - 10, cs * G.cols + 20, cs * G.rows + 20, 18); ctx.fillStyle = '#ffffff0a'; ctx.fill();
  const q = SN.rhythm(LV, res, LV.tempo);
  for (let r = 0; r < G.rows; r++) for (let c = 0; c < G.cols; c++) drawCell(r, c, now);

  // önizleme yolu: akan noktalar
  if (fog && lastRun) {                                       // son denemede topun gerçek yolu (soluk kırmızı)
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#ff878755'; ctx.lineWidth = 4;
    polyline(pathPoints(lastRun)); ctx.stroke(); ctx.restore();
  }
  const pts = mode === 'play' ? pathPoints(res.steps, curStep) : pathPoints(fog ? fogSteps(res.steps) : res.steps);
  if (pts.length > 1) {
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (mode === 'play') { ctx.strokeStyle = '#ffffff26'; ctx.lineWidth = 5; polyline(pts); ctx.stroke(); }
    else {
      ctx.setLineDash([0.1, 11]); ctx.lineDashOffset = -now / 40; ctx.strokeStyle = '#ffffffb0'; ctx.lineWidth = 4.5;
      polyline(pts); ctx.stroke();
    }
    ctx.restore();
  }
  if (trigLv() && btn) drawButton(now, mode === 'play' && !run.resAll[1].notrig && t >= run.off[1] * run.spb);
  for (let r = 0; r < G.rows; r++) for (let c = 0; c < G.cols; c++) {
    const k = G.cells[r][c], m = k.fixed || mirrors[r + ',' + c];
    if (m) drawMirror(r, c, m, now, !!k.fixed);
  }
  if (finderOn && mode === 'edit') drawFinder(now);
  if (duet()) drawBall2(now, t2);
  // önizlemede nota sırası rozetleri
  if (mode === 'edit' && !fog && !ear) {
    const count = {}, seen = {};
    res.hits.forEach(h => { const k = h.r + ',' + h.c; count[k] = (count[k] || 0) + 1; });
    res.hits.forEach((h, i) => {
      const key = h.r + ',' + h.c, j = seen[key] = (seen[key] || 0) + 1;
      const bx = ox + h.c * cs + cs - 12 - (count[key] - j) * 16, by = oy + h.r * cs + 12;
      circle(bx, by, 8); ctx.fillStyle = h.ok ? '#2f9e44' : '#e03131'; ctx.fill();
      text(String(i + 1), bx, by + 4, 11, '#fff', 700);
    });
  }

  const lastStep = res.steps[res.steps.length - 1];
  if (mode === 'edit' && !fog && lastStep && lastStep.broken) { const x = cx(lastStep.c), y = cy(lastStep.r); circle(x, y, 12); ctx.fillStyle = '#e03131'; ctx.fill(); text('✕', x, y + 5, 15, '#fff', 800); }
  if (fog && pts.length > 1) { const e = pts[pts.length - 1]; circle(e.x, e.y, 11); ctx.fillStyle = '#0c0a1ecc'; ctx.fill(); text('?', e.x, e.y + 5, 14, '#cfc9f2', 800); }
  // top
  let bp;
  if (mode === 'play') bp = ballPos(res.steps, Math.max(0, t), run.spb);
  else { const s = G.start, bob = Math.sin(now / 300) * 2; bp = { x: cx(s.c), y: cy(s.r) + bob }; }
  if (mode === 'play') {                                     // kuyruk
    for (let k = 1; k <= 6; k++) {
      const p = ballPos(res.steps, Math.max(0, t - k * 0.03), run.spb);
      ctx.globalAlpha = 0.25 * (1 - k / 7); circle(p.x, p.y, cs * 0.15 * (1 - k / 9)); ctx.fillStyle = '#d0ebff'; ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  ctx.save(); ctx.shadowColor = '#d0ebff'; ctx.shadowBlur = 20;
  circle(bp.x, bp.y, cs * 0.16); ctx.fillStyle = '#fff'; ctx.fill(); ctx.restore();
  circle(bp.x - cs * 0.05, bp.y - cs * 0.05, cs * 0.05); ctx.fillStyle = '#ffffffcc'; ctx.fill();

  if (!win) drawParts(dt);
  ctx.restore();

  if (mode === 'play' && t >= run.end) finishRun();

  // ---- durum satırı ----
  const sy = oy + cs * G.rows + 36;
  if (banner) {
    const k = (now - banner.at) / 1000 / banner.dur;
    if (k > 1) banner = null;
    else { ctx.globalAlpha = Math.min(1, (1 - k) * 4, k * 12); rr(24, sy - 22, W - 48, 34, 17); ctx.fillStyle = '#00000088'; ctx.fill(); text(banner.msg, W / 2, sy + 1, 15, banner.col, 700); ctx.globalAlpha = 1; }
  } else if (fog) {
    text(tr('🌫 Fog · path hidden after the first mirror · try {0}', tries + 1), W / 2, sy, 13, MUTED, 600);
    rr(W / 2 - 104, sy + 14, 208, 30, 15); ctx.fillStyle = '#ffffff12'; ctx.fill();
    text(tr('☀️ Clear the fog ({0})', jokerCount('sun') === Infinity ? '∞' : jokerCount('sun')), W / 2, sy + 34, 13, '#cfc9f2', 700, 'center', 200);
    region(W / 2 - 104, sy + 14, 208, 30, () => { if (jokerCount('sun') > 0) useSun(); else { playPop(); jokerPanel = { at: performance.now() }; } });
  } else if (mode === 'edit' && ear) {
    text(hearOn ? tr('👂 Tap a square to hear it · tap 👂 again for mirrors') : tr('👂 Ear mode · no colours · tap 👂 Hear to listen'), W / 2, sy, 13, hearOn ? '#8ce99a' : MUTED, 600);
  } else if (mode === 'edit' && duet()) {
    const bad = pvs.findIndex(r => r.outcome !== 'ok');
    let msg, col;
    if (bad < 0) {
      const ok = rhythmAll(pvs), eo = entryOf(pvs);
      msg = ok ? tr('Both balls ready · rhythm perfect') : eo && pvs.every((r, b) => SN.rhythm(VS[b].lv, r, LV.tempo).ok) ? entryTip(eo) : tr('Both tunes complete · rhythm off');
      col = ok ? '#8ce99a' : '#ffd43b';
      if (trigLv() && pvs[1].notrig) { msg = btn ? tr('White never rolls over the 🔘 · move it') : tr('Paths ready · now place the 🔘 button'); col = '#ffd43b'; }
      if (ok && used() <= LV.par) msg += ' · ★★★';
    } else {
      const r = pvs[bad], L2 = VS[bad].lv;
      msg = ballName(bad) + ': ' + (r.outcome === 'nosplit' ? tr('white must pass through the prism') : r.outcome === 'wrong' ? tr('note {0} will play {1}, needs {2}', r.hits.length, NN(r.hits[r.hits.length - 1].note), NN(L2.notes[r.hits.length - 1]))
        : r.outcome === 'broken' ? tr('will hit a mirror edge and shatter') : tr('{0}/{1} notes on the path', r.got, L2.notes.length));
      col = r.outcome === 'wrong' || r.outcome === 'broken' ? '#ffa8a8' : MUTED;
    }
    text(msg, W / 2, sy, 14, col, 600);
  } else if (mode === 'edit' && !(li === 0 && !earMode && !win && !intro)) {
    let msg, col;
    if (res.outcome === 'ok') {
      const st = 1 + (q.ok ? 1 : 0) + (used() <= LV.par ? 1 : 0);
      msg = q.ok ? tr('Path ready · rhythm perfect') : tr('Tune complete · rhythm off'); col = q.ok ? '#8ce99a' : '#ffd43b';
      if (st === 3) msg += ' · ★★★';
    } else if (res.outcome === 'wrong') { const n = res.hits.length; msg = tr('Note {0} will play {1}, needs {2}', n, NN(res.hits[n - 1].note), NN(LV.notes[n - 1])); col = '#ffa8a8'; }
    else if (res.outcome === 'broken') { msg = tr('The ball will hit a mirror edge and shatter'); col = '#ffa8a8'; }
    else { msg = tr('{0}/{1} notes on the path', res.got, LV.notes.length); col = MUTED; }
    text(msg, W / 2, sy, 14, col, 600);
  }

  // ---- alt düğmeler ----
  const byy = H - 70;
  const playing = mode === 'play';
  if (ear) {
    smallButton(48, byy, 28, '🎧', tr('Listen'), () => playTarget(), playing);
    smallButton(124, byy, 28, '👂', (hearOn ? tr('Hear: on') : tr('Hear')) + (hearsLeft < Infinity ? ` · ${hearsLeft}` : ''), () => { hearOn = !hearOn; playClick(); }, playing);
    if (hearOn && !playing) { circle(124, byy, 32); ctx.strokeStyle = '#8ce99a'; ctx.lineWidth = 3; ctx.stroke(); }
  } else if (trigLv()) {                                   // düğmeli düet: 🎧 ve 🔘 yan yana
    smallButton(48, byy, 26, '🎧', tr('Listen'), () => playTarget(), playing);
    smallButton(126, byy, 26, '', btnMode ? tr('Tap a square') : btn ? tr('Move') : tr('Button'), () => { btnMode = !btnMode; playClick(); if (btnMode) showBanner(btn ? tr('Tap a square to move it · tap it to remove') : tr('Tap a square on the white path'), GOLD2, 2.4); }, playing);
    ctx.globalAlpha = playing ? 0.35 : 1;                    // simge: ızgaradaki kırmızı düğmenin aynısı
    circle(126, byy + 2, 11); ctx.fillStyle = '#5c1a1a'; ctx.fill(); circle(126, byy, 11); ctx.fillStyle = '#ff6b6b'; ctx.fill();
    circle(122.5, byy - 3.5, 3.3); ctx.fillStyle = '#ffffffaa'; ctx.fill(); ctx.globalAlpha = 1;
    if (btnMode && !playing) { circle(126, byy, 30); ctx.strokeStyle = '#ff8787'; ctx.lineWidth = 3; ctx.stroke(); }
  } else smallButton(80, byy, 30, '🎧', tr('Listen'), () => playTarget(), playing);
  smallButton(W - 80, byy, 30, '↺', tr('Clear'), () => { if (used() <= Object.keys(hinted).length) return; const keep = {}; Object.keys(hinted).forEach(k => keep[k] = mirrors[k]); mirrors = keep; placedAt = {}; btn = null; btnMode = false; refresh(); playClick(); }, playing);
  // oynat
  const ready = !playing && !fog && !ear && pvs.every(r => r.outcome === 'ok'), pul = ready ? 1 + Math.sin(now / 160) * 0.04 : 1;
  ctx.save(); ctx.translate(W / 2, byy); ctx.scale(pul, pul);
  circle(0, 6, 42); ctx.fillStyle = shade(playing ? '#ff8787' : GOLD, -0.45); ctx.fill();
  circle(0, 0, 42); ctx.fillStyle = playing ? '#ff8787' : GOLD; ctx.fill();
  ctx.fillStyle = '#1b1530';
  if (playing) { rr(-12, -12, 24, 24, 4); ctx.fill(); }
  else { ctx.beginPath(); ctx.moveTo(-10, -16); ctx.lineTo(18, 0); ctx.lineTo(-10, 16); ctx.closePath(); ctx.fill(); }
  ctx.restore();
  region(W / 2 - 42, byy - 42, 84, 84, startRun);

  // ızgara dokunuşu
  if (!playing) region(ox, oy, cs * G.cols, cs * G.rows, p => {
    const c = Math.floor((p.x - ox) / cs), r = Math.floor((p.y - oy) / cs);
    if (r >= 0 && c >= 0 && r < G.rows && c < G.cols) tapCell(r, c);
  });

  // öğretici el (1. bölüm)
  if (li === 0 && !earMode && !playing && !win && !intro) drawTutorial(now);

  if (jokerPanel && !win && !intro) drawJokerPanel(now);
  if (intro) drawIntro(now);
  if (win) drawWin(now);
}

function smallButton(x, y, r, icon, label, fn, disabled) {
  ctx.globalAlpha = disabled ? 0.35 : 1;
  circle(x, y + 4, r); ctx.fillStyle = '#0c0a1e'; ctx.fill();
  circle(x, y, r); ctx.fillStyle = '#2c2558'; ctx.fill();
  text(icon, x, y + 8, 22, TEXT, 600);
  text(label, x, y + r + 20, 12, MUTED, 600);
  ctx.globalAlpha = 1;
  if (!disabled) region(x - r, y - r, r * 2, r * 2, fn);
}

function drawMelody(now, res) {
  // uzun melodiler (12+ nota) iki satıra bölünür; her satırda aralıklar ritimle orantılı
  const n = LV.notes.length, wOf = b => 0.55 + 0.45 * b, two = n > 11, split = two ? Math.ceil(n / 2) : n;
  const rowOf = i => (i < split ? 0 : 1), rowY = two ? [95, 139] : [112];
  const span = (a, b) => { let t = 0; for (let i = a; i < b - 1; i++) t += wOf(LV.beats[i]); return t; };
  const tot = [span(0, split), span(split, n)], unit = Math.min(64, (W - (two ? 130 : 90)) / Math.max(1, ...tot));
  const R = Math.min(two ? 14 : 19, unit * 0.44);
  rr(16, 70, W - 32, 92, 20); ctx.fillStyle = '#ffffff0d'; ctx.fill();
  const xs = [], ys = [];
  for (let i = 0; i < n; i++) {
    const r0 = rowOf(i), first = r0 ? split : 0, x0 = W / 2 - (tot[r0] * unit) / 2;
    xs.push(x0 + span(first, i + 1) * unit); ys.push(rowY[r0]);
  }
  const q = SN.rhythm(LV, res, LV.tempo);
  let li2 = -1;
  if (listen) { const lt = (now - listen.start) / 1000; if (lt > listen.end + 0.5) listen = null; else listen.times.forEach((s, i) => { if (lt >= s) li2 = i; }); }
  const played = mode === 'play' ? res.hits.filter(h => h.t <= Math.floor((now - run.start) / 1000 / run.spb)).length : 0;
  // bağlantılar + vuruş noktaları
  for (let i = 0; i < n - 1; i++) {
    const known = res.hits[i + 1] && res.hits[i + 1].ok && res.hits[i].ok;
    const col = !known ? '#4a4378' : q.okEach[i] ? '#69db7c' : '#ff8787';
    const b = LV.beats[i], y = ys[i], dy = two ? R + 7 : R + 12, dr = two || b > 3 ? 2.2 : 3;
    if (rowOf(i) !== rowOf(i + 1)) {                      // satır sonu: vuruş noktaları sağa, ok işareti
      for (let k = 0; k < b; k++) { circle(xs[i] + R + 7 + k * 7, y, dr); ctx.fillStyle = col; ctx.fill(); }
      text('↵', xs[i] + R + 12 + b * 7, y + 5, 13, col, 700);
      continue;
    }
    ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(xs[i] + R, y); ctx.lineTo(xs[i + 1] - R, y); ctx.stroke();
    for (let k = 0; k < b; k++) { circle(xs[i] + (xs[i + 1] - xs[i]) * (k + 0.5) / b, y + dy, dr); ctx.fillStyle = col; ctx.fill(); }
  }
  for (let i = 0; i < n; i++) {
    const note = LV.notes[i], ear = earOn() && (i > 0 || !!LV.earOnly), c = ear ? EAR_PILL : COL[note], y = ys[i];
    const lit = (mode === 'play' && i < played && res.hits[i].ok) || li2 === i;
    const bad = (mode === 'play' && i < played && !res.hits[i].ok) || (mode === 'edit' && res.hits[i] && !res.hits[i].ok);
    const pop = li2 === i ? 1 + 0.15 * (1 - Math.min(1, ((now - listen.start) / 1000 - listen.times[i]) * 4)) : 1;
    circle(xs[i], y + 3, R * pop); ctx.fillStyle = shade(c, -0.55); ctx.fill();
    circle(xs[i], y, R * pop); ctx.fillStyle = lit ? shade(c, 0.25) : shade(c, -0.15); ctx.fill();
    if (!lit) { circle(xs[i], y, R * pop - 3); ctx.fillStyle = shade(c, -0.62); ctx.fill(); }
    if (bad) { circle(xs[i], y, R + 3); ctx.strokeStyle = '#ff4d4f'; ctx.lineWidth = 3; ctx.stroke(); }
    if (!ear) ntext(note, xs[i], y + 4, R < 13 ? 9 : R < 16 ? 11 : 13, lit ? INK(note) : c, 800);
    if (!two && LV.durs && LV.durs[i]) noteGlyph(xs[i], y - R - 7, LV.durs[i], 0.8, lit ? '#fff' : '#8d88ad');
  }
}

function drawCell(r, c, now) {
  const k = G.cells[r][c], x = ox + c * cs, y = oy + r * cs, p = 3;
  if (k.wall) {
    // taş blok: tuğla desenli, koyu yan yüzlü
    const s = cs - p * 2;
    rr(x + p, y + p + 6, s, s, 8); ctx.fillStyle = '#0e0b1f'; ctx.fill();
    rr(x + p, y + p, s, s, 8); ctx.fillStyle = '#6b6499'; ctx.fill();
    ctx.save(); rr(x + p, y + p, s, s, 8); ctx.clip();
    ctx.strokeStyle = '#3d3768'; ctx.lineWidth = 2.5;
    for (let row = 1; row < 3; row++) { ctx.beginPath(); ctx.moveTo(x + p, y + p + s * row / 3); ctx.lineTo(x + p + s, y + p + s * row / 3); ctx.stroke(); }
    [[0, 0.5], [1, 0.25], [1, 0.75], [2, 0.5]].forEach(([row, fx]) => {
      ctx.beginPath(); ctx.moveTo(x + p + s * fx, y + p + s * row / 3); ctx.lineTo(x + p + s * fx, y + p + s * (row + 1) / 3); ctx.stroke();
    });
    ctx.restore();
    return;
  }
  const fl = flashes[r + ',' + c];
  let fk = 0;
  if (fl) { fk = 1 - (now - fl.at) / 450; if (fk <= 0) { delete flashes[r + ',' + c]; fk = 0; } }
  if (k.note) {
    const ear = earOn(), col = ear ? EAR_TILE : COL[k.note], lift = fk * 5;
    rr(x + p, y + p + 5, cs - p * 2, cs - p * 2, 12); ctx.fillStyle = shade(col, -0.55); ctx.fill();
    rr(x + p, y + p - lift, cs - p * 2, cs - p * 2, 12);
    ctx.fillStyle = fk ? (fl.ok ? shade(col, 0.35 * fk) : '#ff6b6b') : col; ctx.fill();
    rr(x + p + 6, y + p + 4 - lift, cs - p * 2 - 12, (cs - p * 2) * 0.3, 8); ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fill();
    const m = k.fixed || mirrors[r + ',' + c];
    if (ear) { if (!m) text('♪', x + cs / 2, y + cs / 2 + cs * 0.1 - lift, Math.round(cs * 0.26), '#ffffff40', 700); }
    else if (m) ntext(k.note, x + 9, (m === '\\' ? y + cs - 11 : y + 22) - lift, Math.round(cs * 0.2), INK(k.note), 800, 'left');
    else ntext(k.note, x + cs / 2, y + cs / 2 + cs * 0.1 - lift, Math.round(cs * 0.27), INK(k.note), 800);
  } else {
    rr(x + p, y + p, cs - p * 2, cs - p * 2, 12); ctx.fillStyle = fk ? '#ffffff30' : '#1e1940'; ctx.fill();
    rr(x + p, y + p, cs - p * 2, cs - p * 2, 12); ctx.strokeStyle = '#2d2760'; ctx.lineWidth = 1.5; ctx.stroke();
  }
  if (k.prism) drawPrism(x, y, k.prism, now);
  if (k.start) {                                         // fırlatıcı
    const { dx, dy } = k.ball ? G.starts[1] : G.start, mx = x + cs / 2, my = y + cs / 2, a = cs * 0.36;
    circle(mx, my, cs * 0.28); ctx.fillStyle = k.ball ? '#4a3a12' : '#2c2558'; ctx.fill();
    ctx.fillStyle = k.ball ? GOLD2 + 'cc' : '#d0ebff88'; ctx.beginPath();
    ctx.moveTo(mx + dx * a, my + dy * a);
    ctx.lineTo(mx + dx * a * 0.55 - dy * a * 0.35, my + dy * a * 0.55 - dx * a * 0.35);
    ctx.lineTo(mx + dx * a * 0.55 + dy * a * 0.35, my + dy * a * 0.55 + dx * a * 0.35);
    ctx.fill();
  }
}

// Prizma: gökkuşağı renkli elmas; içindeki beyaz çizgi altın topun sapacağı eğim (/ ya da \)
function drawPrism(x, y, m, now) {
  const mx = x + cs / 2, my = y + cs / 2, a = cs * 0.34, glow = 0.6 + 0.4 * Math.sin(now / 420);
  ctx.save();
  ctx.shadowColor = '#e599f7'; ctx.shadowBlur = 14 * glow;
  const g = ctx.createLinearGradient(mx - a, my - a, mx + a, my + a);
  ['#74c0fc', '#b197fc', '#f783ac', '#ffd43b'].forEach((c, i) => g.addColorStop(i / 3, c));
  ctx.beginPath(); ctx.moveTo(mx, my - a); ctx.lineTo(mx + a, my); ctx.lineTo(mx, my + a); ctx.lineTo(mx - a, my); ctx.closePath();
  ctx.fillStyle = g; ctx.globalAlpha = 0.85; ctx.fill(); ctx.globalAlpha = 1; ctx.shadowBlur = 0;
  ctx.strokeStyle = '#ffffffaa'; ctx.lineWidth = 1.5; ctx.stroke();
  const L = a * 0.62, [ax, ay, bx, by] = m === '/' ? [-L, L, L, -L] : [-L, -L, L, L];
  ctx.lineCap = 'round'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.moveTo(mx + ax, my + ay); ctx.lineTo(mx + bx, my + by); ctx.stroke();
  ctx.restore();
}

// ---------- İki Ses: 2. top, iki satırlı melodi şeridi, tanıtım ----------
function drawBall2(now, t2) {
  const r2 = mode === 'play' ? run.resAll[1] : pvs[1];
  if (!r2.steps.length && !(trigLv() && r2.notrig)) return;   // prizmaya varılmadı: altın top yok (düğmede okunda bekler)
  const cur = mode === 'play' ? Math.floor(t2 / run.spb) : -1;
  const pts = mode === 'play' ? pathPoints(r2.steps, cur) : pathPoints(r2.steps);
  if (pts.length > 1) {
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (mode === 'play') { ctx.strokeStyle = GOLD2 + '30'; ctx.lineWidth = 5; polyline(pts); ctx.stroke(); }
    else { ctx.setLineDash([0.1, 11]); ctx.lineDashOffset = -now / 40 + 5; ctx.strokeStyle = GOLD2 + 'c0'; ctx.lineWidth = 4.5; polyline(pts); ctx.stroke(); }
    ctx.restore();
  }
  if (mode === 'edit' && !earOn()) {
    // rozetler hücrenin sol altında (1. topunkiler sağ üstte)
    const count = {}, seen = {};
    r2.hits.forEach(h => { const k = h.r + ',' + h.c; count[k] = (count[k] || 0) + 1; });
    r2.hits.forEach((h, i) => {
      const key = h.r + ',' + h.c, j = seen[key] = (seen[key] || 0) + 1;
      const bx = ox + h.c * cs + 12 + (j - 1) * 16, by = oy + h.r * cs + cs - 12;
      circle(bx, by, 8); ctx.fillStyle = h.ok ? '#b08900' : '#e03131'; ctx.fill();
      text(String(i + 1), bx, by + 4, 11, '#fff', 700);
    });
    const ls = r2.steps[r2.steps.length - 1];
    if (ls && ls.broken) { const x = cx(ls.c), y = cy(ls.r); circle(x, y, 12); ctx.fillStyle = '#e03131'; ctx.fill(); text('✕', x, y + 5, 15, '#fff', 800); }
  }
  let bp;
  if (mode === 'play' && r2.steps.length) bp = ballPos(r2.steps, Math.max(0, t2), run.spb);
  else if (prismLv()) return;                            // prizma: altın top ayrılana dek beyazın içinde
  else { const st = G.starts[1], bob = Math.sin(now / 300 + 1.5) * 2; bp = { x: cx(st.c), y: cy(st.r) + bob }; }
  if (mode === 'play' && prismLv() && t2 < 0) return;
  const waiting = mode === 'play' && trigLv() && (r2.notrig || t2 < 0);   // düğme: altın top okunda bekler
  if (waiting) { const st = G.starts[1], bob = Math.sin(now / 300 + 1.5) * 2; bp = { x: cx(st.c), y: cy(st.r) + bob }; }
  if (mode === 'play' && !waiting) for (let k = 1; k <= 6; k++) {
    const p = ballPos(r2.steps, Math.max(0, t2 - k * 0.03), run.spb);
    ctx.globalAlpha = 0.25 * (1 - k / 7); circle(p.x, p.y, cs * 0.15 * (1 - k / 9)); ctx.fillStyle = GOLD2; ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.save(); ctx.shadowColor = GOLD2; ctx.shadowBlur = 20;
  circle(bp.x, bp.y, cs * 0.16); ctx.fillStyle = GOLD2; ctx.fill(); ctx.restore();
  circle(bp.x - cs * 0.05, bp.y - cs * 0.05, cs * 0.05); ctx.fillStyle = '#fff3bfcc'; ctx.fill();
}

// iki satır, zamana göre hizalı: kanonda 2. satır gecikme kadar sağdan başlar
function drawDuet(now, resAll, t, t2) {
  const P = LV.parts, rowY = [96, 140];
  const span = Math.max(...P.map(p => p.delay + p.beats.reduce((a, b) => a + b, 0)));
  const unit = Math.min(48, (W - 96) / Math.max(1, span)), R = Math.min(14, unit * 0.46);
  const x0 = W / 2 - (span * unit) / 2 + 10;
  rr(16, 70, W - 32, 92, 20); ctx.fillStyle = '#ffffff0d'; ctx.fill();
  let lt = -1;
  if (listen) { lt = (now - listen.start) / 1000; if (lt > listen.end + 0.5) { listen = null; lt = -1; } }
  P.forEach((p, b) => {
    const r = resAll[b], y = rowY[b], L2 = VS[b].lv, q = SN.rhythm(L2, r, LV.tempo);
    const tb = b ? t2 : t, step = mode === 'play' ? Math.floor(tb / run.spb) : -1;
    const played = mode === 'play' ? r.hits.filter(h => h.t <= step).length : 0;
    const lts = listen ? (b ? listen.times2 : listen.times) : [];
    let li2 = -1; if (lt >= 0) lts.forEach((s0, i) => { if (lt >= s0) li2 = i; });
    // satır başında top simgesi
    circle(30, y, 6); ctx.fillStyle = b ? GOLD2 : '#fff'; ctx.fill();
    const xs = []; let acc = p.delay;
    p.notes.forEach((_, i) => { xs.push(x0 + acc * unit); acc += p.beats[i] || 0; });
    for (let i = 0; i < p.notes.length - 1; i++) {
      const known = r.hits[i + 1] && r.hits[i + 1].ok && r.hits[i].ok;
      ctx.strokeStyle = !known ? '#4a4378' : q.okEach[i] ? '#69db7c' : '#ff8787'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(xs[i] + R, y); ctx.lineTo(xs[i + 1] - R, y); ctx.stroke();
    }
    p.notes.forEach((note, i) => {
      const ear = earOn() && (i > 0 || !!LV.earOnly), c = ear ? EAR_PILL : COL[note], lit = (mode === 'play' && i < played && r.hits[i].ok) || li2 === i;
      const bad = (mode === 'play' && i < played && !r.hits[i].ok) || (mode === 'edit' && r.hits[i] && !r.hits[i].ok);
      circle(xs[i], y + 2, R); ctx.fillStyle = shade(c, -0.55); ctx.fill();
      circle(xs[i], y, R); ctx.fillStyle = lit ? shade(c, 0.25) : shade(c, -0.15); ctx.fill();
      if (!lit) { circle(xs[i], y, R - 2.5); ctx.fillStyle = shade(c, -0.62); ctx.fill(); }
      if (bad) { circle(xs[i], y, R + 2.5); ctx.strokeStyle = '#ff4d4f'; ctx.lineWidth = 2.5; ctx.stroke(); }
      else if (b) { circle(xs[i], y, R + 1.5); ctx.strokeStyle = GOLD2 + '88'; ctx.lineWidth = 1.5; ctx.stroke(); }
      if (R >= 7 && !ear) ntext(note, xs[i], y + 4, R < 12 ? 8 : R < 14 ? 10 : 11, lit ? INK(note) : c, 800);   // çok küçükse yalnız renk
    });
  });
}

function drawIntroDuet(y) {
  const P = LV.parts, span = Math.max(...P.map(p => p.delay + p.beats.reduce((a, b) => a + b, 0)));
  const unit = Math.min(36, 270 / Math.max(1, span)), R = Math.min(13, unit * 0.45), x0 = W / 2 - (span * unit) / 2 + 8;
  P.forEach((p, b) => {
    const py = y + 106 + b * 32; let acc = p.delay;
    circle(x0 - 22, py, 5); ctx.fillStyle = b ? GOLD2 : '#fff'; ctx.fill();
    p.notes.forEach((no, i) => {
      const px = x0 + acc * unit; acc += p.beats[i] || 0;
      circle(px, py, R); ctx.fillStyle = COL[no]; ctx.fill();
      if (b) { circle(px, py, R + 1.5); ctx.strokeStyle = GOLD2; ctx.lineWidth = 1.5; ctx.stroke(); }
      ntext(no, px, py + 4, R < 12 ? 8 : 10, INK(no), 800);
    });
  });
}

// ---------- Süre simgesi ----------
const GLYPH_Q = [6, 4, 3, 2, 1.5, 1, 0.75, 0.5, 0.375, 0.25];
function noteGlyph(x, y, q, k, col) {
  q = GLYPH_Q.reduce((a, b) => Math.abs(b - q) < Math.abs(a - q) ? b : a);
  const dotted = [6, 3, 1.5, 0.75, 0.375].includes(q), base = dotted ? q / 1.5 : q;
  const hw = 4.2 * k, hh = 3.1 * k, sh = 13 * k;
  ctx.save(); ctx.translate(x - 2 * k, y);
  ctx.beginPath(); ctx.ellipse(0, 0, hw, hh, -0.35, 0, Math.PI * 2);
  ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 1.6 * k;
  if (base >= 2) ctx.stroke(); else ctx.fill();
  if (base < 4) {
    ctx.beginPath(); ctx.moveTo(hw - 0.8 * k, -0.5 * k); ctx.lineTo(hw - 0.8 * k, -sh); ctx.stroke();
    const flags = base <= 0.25 ? 2 : base <= 0.5 ? 1 : 0;
    for (let i = 0; i < flags; i++) {
      const fy = -sh + i * 4 * k;
      ctx.beginPath(); ctx.moveTo(hw - 0.8 * k, fy); ctx.quadraticCurveTo(hw + 5 * k, fy + 3 * k, hw + 4 * k, fy + 8 * k); ctx.stroke();
    }
  }
  if (dotted) { ctx.beginPath(); ctx.arc(hw + 4 * k, -1 * k, 1.5 * k, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}

// ---------- Öğretici ----------
function drawTutorial(now) {
  const target = { r: 1, c: 2 }, m = mirrors['1,2'];
  let hx, hy, msg;
  if (pv.outcome === 'ok') { hx = W / 2 + 18; hy = H - 60; msg = tr('Great! Now press play'); }
  else if (m && m !== '\\') { hx = cx(target.c) + 8; hy = cy(target.r) + 8; msg = m === '/' ? tr('The path goes up · tap again to turn the mirror') : m === '-' ? tr('The ball hits the mirror edge · tap again') : tr('The ball bounces back · tap again to turn it'); }
  else if (used() && !m) { hx = W - 80; hy = H - 70; msg = tr('Mirror is in the wrong spot · clear or remove it'); }
  else { hx = cx(target.c) + 8; hy = cy(target.r) + 8; msg = tr('The dashed line is the ball path · tap here: mirror'); }
  // balon
  const by = oy + cs * G.rows + 34;
  ctx.font = '600 14px "Segoe UI", system-ui'; const tw = ctx.measureText(msg).width + 32;
  rr(W / 2 - tw / 2, by - 22, tw, 36, 18); ctx.fillStyle = '#fff'; ctx.fill();
  text(msg, W / 2, by + 1, 14, '#1b1530', 700);
  // el
  const b = Math.sin(now / 220) * 6;
  ctx.save(); ctx.translate(hx + b * 0.5, hy + b); ctx.rotate(-0.35);
  text('👆', 0, 30, 34, '#fff', 500); ctx.restore();
  if (pv.outcome !== 'ok' && ((m && m !== '\\') || !used())) {
    const k = (now / 900) % 1;
    circle(cx(target.c), cy(target.r), cs * 0.3 + k * cs * 0.3); ctx.strokeStyle = `rgba(255,212,59,${1 - k})`; ctx.lineWidth = 3; ctx.stroke();
  }
}

// ---------- Tanıtım kartı ----------
function drawIntro(now) {
  const k = back((now - intro.at) / 450);
  ctx.fillStyle = `rgba(8,6,20,${0.75 * Math.min(1, (now - intro.at) / 300)})`; ctx.fillRect(0, 0, W, H);
  const w = 340, h = 384, x = (W - w) / 2, y = 190 + (1 - k) * 60;
  ctx.save(); ctx.globalAlpha = Math.min(1, (now - intro.at) / 250);
  rr(x, y + 6, w, h, 26); ctx.fillStyle = '#0c0a1e'; ctx.fill();
  rr(x, y, w, h, 26); ctx.fillStyle = '#251f4d'; ctx.fill();
  text(`${SONG[LV.song].title} · ${tr('Level {0}', levelNo(li))}`, W / 2, y + 44, 15, MUTED, 600, 'center', w - 24);
  const LT = lvText(LV);
  text(LT.title, W / 2, y + 80, 30, TEXT, 800, 'center', w - 30);
  // notalar
  if (duet()) drawIntroDuet(y); else {
  const n = LV.notes.length, split = n > 11 ? Math.ceil(n / 2) : n, per = Math.max(split, n - split);
  const s = Math.min(38, 300 / per);
  LV.notes.forEach((no, i) => {
    const row = i < split ? 0 : 1, m = row ? n - split : split, j = row ? i - split : i;
    const px = W / 2 - (m * s) / 2 + j * s + s / 2, py = split < n ? y + 100 + row * 40 : y + 116;
    circle(px, py, s * 0.4); ctx.fillStyle = COL[no]; ctx.fill();
    ntext(no, px, py + 4, s < 30 ? 9 : s < 34 ? 10 : 12, INK(no), 800);
    if (LV.durs && LV.durs[i]) noteGlyph(px, py + s * 0.4 + 15, LV.durs[i], s < 30 ? 0.8 : 1, '#cfc9f2');
  });
  }
  LT.intro.forEach((l, i) => text(l, W / 2, y + 180 + i * 24, 15, i === 0 && LV.isNew ? GOLD : '#d6d2f5', 600, 'center', w - 24));
  // nota adındaki işaretlerin anlamı: ' bir oktav ince, , bir oktav kalın
  const allN = (LV.parts || [LV]).flatMap(p => p.notes), hi = allN.some(n => n.endsWith("'")), lo = allN.some(n => n.endsWith(','));
  if (hi || lo) text([hi ? tr('{0} = one octave higher', NN("Do'")) : '', lo ? tr('{0} = one octave lower', NN('Sol,')) : ''].filter(Boolean).join(' · '), W / 2, y + h - 100, 12, MUTED, 600);
  ctx.restore();
  bigButton(x + 60, y + h - 86, w - 120, 58, tr('Start'), GOLD);
  modal();
  region(x + 60, y + h - 86, w - 120, 58, () => { playPop(); intro = null; setTimeout(playTarget, 250); });
}

// ---------- Kazanma ----------
function drawWin(now) {
  const t = (now - win.at) / 1000, k = back(t / 0.5);
  ctx.fillStyle = `rgba(8,6,20,${0.7 * Math.min(1, t / 0.3)})`; ctx.fillRect(0, 0, W, H);
  const w = 350, h = 530, x = (W - w) / 2, y = 112 + (1 - k) * 80;
  rr(x, y + 6, w, h, 28); ctx.fillStyle = '#0c0a1e'; ctx.fill();
  rr(x, y, w, h, 28); ctx.fillStyle = '#251f4d'; ctx.fill();
  text(win.assisted && jokerUsed ? tr('Solved!') : win.stars === 3 ? (earMode ? tr('Golden ear!') : tr('Flawless!')) : win.record ? tr('New record!') : tr('Well done!'), W / 2, y + 52, 32, TEXT, 800);
  if (earMode) text(tr('👂 Ear mode'), W / 2, y + 174, 13, '#8ce99a', 700);
  // yıldızlar sırayla
  const labels = LV.fog ? [tr('Tune complete'), tr('Within 3 tries'), tr('First try')] : [tr('Tune complete'), tr('Perfect rhythm'), tr('At most {0} mirrors', LV.par)];
  for (let i = 0; i < 3; i++) {
    const at = 0.45 + i * 0.35, kk = t - at, sx = W / 2 + (i - 1) * 84, sy = y + 120 - (i === 1 ? 14 : 0);
    star(sx, sy, 34, '#1a1538');
    if (kk > 0 && win.st[i]) {
      if (win.shown <= i) { win.shown = i + 1; playStar(i); burst(sx, sy, GOLD, 18, 200); }
      const s = back(kk / 0.35);
      ctx.save(); ctx.translate(sx, sy); ctx.scale(s, s); star(0, 0, 34, win.assisted ? '#8d88ad' : GOLD, '#fff3bf'); ctx.restore();
    }
  }
  labels.forEach((l, i) => {
    const ok = win.st[i], yy = y + 196 + i * 34, show = t > 0.45 + i * 0.35;
    ctx.globalAlpha = show ? 1 : 0.25;
    text(ok ? '✓' : '✗', x + 52, yy, 18, ok ? '#69db7c' : '#ff8787', 800);
    text(l, x + 78, yy, 16, ok ? TEXT : MUTED, 600, 'left');
    ctx.globalAlpha = 1;
  });
  let tip = '';
  if (jokerUsed) tip = tr('💡 Joker used · grey stars, not ranked');
  else if (LV.fog) tip = win.assisted ? tr('👁 Solved with preview · not ranked') : win.stars === 3 ? tr('Solved on try {0}!', win.tries) : tr('Try {0} · re-enter the level to reset the count', win.tries);
  else if (!win.st[1]) tip = rhythmTip(win.q, win.res, win.lvv);
  else if (!win.st[2]) tip = tr('You used {0} mirrors · {1} is enough', win.u, LV.par);
  // mesajlar yıldız kurallarının altında, alt alta (üst üste binmesin)
  const msgs = [];
  if (tip) msgs.push([tip, 13, '#ffd8a8', 600, 0]);
  if (win.gift) msgs.push([win.gift, 14, '#8ce99a', 800, 1.2]);
  if (win.badge) msgs.push([tr('🏅 Golden Ear badge: {0}', SONG[LV.song].title), 14, GOLD, 800, 1.2]);
  if (win.sticker) msgs.push([MUSIC.STICKERS[win.sticker][0] + ' ' + tr('New sticker: {0}!', stickerTitle(win.sticker)), 14, GOLD, 800, 1.3]);
  if (win.newSounds.length) msgs.push([tr('🔓 New sound: {0}', win.newSounds.map(it => it.icon + ' ' + tr(it.name)).join(', ')), 14, '#8ce99a', 700, 1.5]);
  msgs.slice(0, 3).forEach(([m, sz, col, wt, at], i) => { if (t > at) text(m, W / 2, y + 304 + i * 22, sz, col, wt); });
  // müzik bilgisi
  if (win.fact !== null && win.fact !== undefined && t > 0.9) {
    ctx.globalAlpha = Math.min(1, (t - 0.9) * 3);
    rr(x + 18, y + 362, w - 36, 82, 14); ctx.fillStyle = '#ffffff0d'; ctx.fill();
    text(tr('💡 Did you know?'), x + 32, y + 384, 13, GOLD, 800, 'left');
    wrapText(factText(win.fact), w - 64, 12.5).slice(0, 3).forEach((ln, i) => text(ln, x + 32, y + 404 + i * 17, 12.5, '#d6d2f5', 500, 'left'));
    ctx.globalAlpha = 1;
  }
  drawParts(DT);
  // düğmeler
  const songEnd = (win.songJustDone && !earMode) || win.badge, last = !LEVELS.slice(li + 1).some(l => !l.earOnly);
  const whole = win.sticker && SERIES[win.sticker];       // çok parçalı eserin son parçası: eserin tamamı çalar
  const by = y + h - 84;
  rr(x + 24, by + 4, 120, 56, 28); ctx.fillStyle = '#0c0a1e'; ctx.fill();
  rr(x + 24, by, 120, 56, 28); ctx.fillStyle = '#3a3270'; ctx.fill();
  text(tr('↻ Retry'), x + 84, by + 35, 18, TEXT, 700);
  bigButton(x + 156, by, w - 180, 56, songEnd ? (whole ? tr('Song') + ' 🎼' : tr('Song') + ' 🎵') : last ? tr('Map') : tr('Next ▶'), GOLD);
  modal();
  region(x + 24, by, 120, 56, () => { playClick(); win = null; });
  region(x + 156, by, w - 180, 56, () => {
    playPop(); silence();
    if (songEnd) go(() => win.badge ? startReward(LV.song, false, true) : startReward(whole ? 'full:' + win.sticker : LV.song, true));
    else if (earMode) { const nx = LEVELS.findIndex((l, j) => j > li && earPlayable(j)); go(nx < 0 ? toMap : () => startLevel(nx)); }
    else if (last) go(toMap);
    else go(() => startLevel(li + 1));
  });
}

// ================= ÖDÜL: şarkının tamamı, ritme oturan eşlikle =================
// Eşlik şarkının ölçüsüne göre çalar (bolumler.js METER): güçlü vuruşta bas, zayıf vuruşlarda hafif akor vuruşu,
// altta yumuşak tutulan akor. Akor her yarım ölçüde (4/4, 6/8) ya da ölçüde (3/4) o aralıkta çalan notalara göre seçilir.
const PC = n => { const p = parseNote(n); return (STEP[p.base] + (p.acc === '#' ? 1 : p.acc === 'b' ? -1 : 0) + 12) % 12; };
function chordOf(name) {                                  // 'C', 'Am', 'Bb', 'F#m' → kök ve üç nota (perde sınıfı)
  const m = /^([A-G])(#|b)?(m)?$/.exec(name);
  const r = ({ C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12) % 12;
  return { name, root: r, pcs: [r, (r + (m[3] ? 3 : 4)) % 12, (r + 7) % 12] };
}
const pcFreq = (pc, lo) => { let f = 261.63 * Math.pow(2, pc / 12); while (f >= lo * 2) f /= 2; while (f < lo) f *= 2; return f; };
function swell(f, vol, when, dur) {                       // yumuşak girip tutulan, yavaş sönen ses (eşlik altlığı)
  const a = ac(), t = a.currentTime + Math.max(0, when), at = Math.min(0.25, dur * 0.4);
  const g = a.createGain(), o = a.createOscillator(); g.connect(master); o.type = 'sine'; o.frequency.value = f; o.connect(g);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + at); g.gain.setValueAtTime(vol, t + Math.max(at, dur));
  g.gain.linearRampToValueAtTime(0, t + dur + 0.35);
  o.start(t); o.stop(t + dur + 0.4); voices.push(g);
}
const STABS = { 4: [1, 3], 3: [1, 2], 6: [1, 2, 4, 5], 2: [1], 1.5: [0.5, 1] };   // ölçü içinde akor vuruşları
function accompany(s, notes, phr, total, t0, spb, gold) {
  const m = s.meter || 4, hu = m === 4 ? 2 : m === 6 ? 3 : m, E = 1e-6;
  let downs = [];                                          // güçlü vuruşlar (vuruş cinsinden)
  if (s.rebar) phr.forEach(p => { const pk = s.pick && p.key in s.pick ? s.pick[p.key] : (s.pickup || 0); for (let d = p.b0 + pk; d < p.b1 - E; d += m) downs.push(d); });
  else for (let d = s.pickup || 0; d < total - E; d += m) downs.push(d);
  downs = [...new Set(downs.map(d => +d.toFixed(4)))].sort((a, b) => a - b);
  const keys = (s.chords || ['C', 'G', 'F']).map(chordOf), home = keys[0], last = notes.filter(n => !n.h).pop();
  const win = []; let prev = home;
  downs.forEach((a, i) => {
    const e = i + 1 < downs.length ? downs[i + 1] : total;
    for (let wa = a; wa < e - E; wa += hu) {
      const wb = Math.min(e, wa + hu);
      let best = null, bs = -1e9;
      keys.forEach(c => {
        let sc = c === prev ? 0.2 : 0;
        notes.forEach(n => {
          const ov = Math.min(n.b + n.d, wb) - Math.max(n.b, wa); if (ov <= E) return;
          const w = ov * (Math.abs(n.b - wa) < E ? 1.5 : 1) * (n.h ? 0.6 : 1);
          sc += c.pcs.includes(n.pc) ? w : -0.3 * w;
        });
        if (sc > bs + E) { bs = sc; best = c; }
      });
      if (wb >= total - E && home.pcs.includes(last.pc)) best = home;       // bitiş: tonikte otur
      win.push({ wa, wb, ch: best, bar: a, end: e, first: wa === a, chg: best !== prev });
      prev = best;
    }
  });
  const T = b => t0 + b * spb, lastBar = downs[downs.length - 1];
  win.forEach((w, i) => {
    const len = (w.wb - w.wa) * spb, fin = w.bar === lastBar;
    const bf = pcFreq(w.first || w.chg ? w.ch.root : (w.ch.root + 7) % 12, 65.4);
    const bl = fin ? Math.max(1.6, len) : Math.min(1.4, len * 0.95);
    if (gold) {                                           // altın kulak: gitar bas + yarım vuruşlarda arp akoru
      playNote(bf, fin ? 0.3 : 0.24, T(w.wa), bl, 'guitar');
      const pat = [0, 1, 2, 1], step = m === 6 ? 1 : 0.5;
      if (!fin) for (let b = w.wa, j = 0; b < w.wb - E; b += step, j++) playNote(pcFreq(w.ch.pcs[pat[j % 4]], 220), 0.075, T(b), step * spb, 'harp');
      else w.ch.pcs.forEach((pc, j) => playNote(pcFreq(pc, 220), 0.08, T(w.wa) + j * 0.06, 1.5, 'harp'));
    } else { tone('triangle', bf, fin ? 0.13 : 0.11, 0.012, bl, T(w.wa)); tone('sine', bf * 2, 0.035, 0.01, bl * 0.6, T(w.wa)); }
    if (!fin && !gold) (STABS[m] || []).forEach(o => {
      for (let k = 0; w.bar + o + k * m < w.end - E; k++) {
        const b = w.bar + o + k * m;
        if (b >= w.wa - E && b < w.wb - E) w.ch.pcs.forEach(pc => tone('triangle', pcFreq(pc, 174.6), 0.026, 0.006, Math.min(0.3, 0.7 * spb), T(b)));
      }
    });
    if (i > 0 && win[i - 1].ch === w.ch && !fin) return;   // altlık: aynı akor sürüyorsa önceki tutulur
    let j = i; while (j + 1 < win.length && win[j + 1].ch === w.ch && win[j + 1].bar !== lastBar) j++;
    const dur = fin ? Math.max(1.8, len) : (win[j].wb - w.wa) * spb;
    w.ch.pcs.forEach(pc => swell(pcFreq(pc, 130.8), fin ? 0.028 : 0.016, T(w.wa), dur));
  });
  return { downs, win };
}
let reward = null;
function startReward(songId, fresh, gold) {
  scene = 'reward'; silence(); ac(); parts = [];
  const s = SONG[songId], spb = 60 / s.tempo, t0 = 0.7, ev = [], hev = [], notes = [], phr = [];
  let beat = 0;
  s.order.forEach((p, pi) => {
    const b0 = beat;
    s.phrases[p].forEach(([n, d]) => { ev.push({ t: t0 + beat * spb, n, pi, beat }); notes.push({ b: beat, d, pc: PC(n) }); playNote(FREQ[n], 0.4, t0 + beat * spb, d * spb); beat += d; });
    const h = s.harm && s.harm[p];
    if (h) {                                            // 2. ses (armoni ya da kanon)
      let b2 = b0 + h.delay;
      h.line.forEach(([n, d]) => { hev.push({ t: t0 + b2 * spb, n, pi }); notes.push({ b: b2, d, pc: PC(n), h: true }); playNote(FREQ[n], 0.28, t0 + b2 * spb, d * spb); b2 += d; });
      beat = Math.max(beat, b2);
    }
    phr.push({ key: p, b0, b1: beat });
  });
  const acc = accompany(s, notes, phr, beat, t0, spb, gold);
  reward = { start: performance.now(), ev, hev: hev.sort((a, b) => a.t - b.t), end: t0 + beat * spb + 1, song: s, fresh, acc, gold };
}
function drawReward(now) {
  drawSky(now);
  const t = (now - reward.start) / 1000, s = reward.song, hue = SONG_HUE[s.id] || GOLD;
  text(reward.gold ? tr('🏅 Golden Ear') : reward.fresh ? tr('Song complete!') : '🎵', W / 2, 110, 30, reward.gold ? GOLD : TEXT, 800);
  text(s.title, W / 2, 146, 20, hue, 800);
  const at = list => { let c = -1; list.forEach((e, i) => { if (t >= e.t) c = i; }); return c; };
  const cur = at(reward.ev), curH = at(reward.hev), duo = reward.hev.length > 0;
  // cümle harfleri: en son başlayan sesin (beyaz ya da altın top) cümlesi
  const ord = s.order, bw = Math.min(46, (W - 24) / ord.length), gx = (W - ord.length * bw) / 2;
  const e0 = curH >= 0 && (cur < 0 || reward.hev[curH].t > reward.ev[cur].t) ? reward.hev[curH] : reward.ev[Math.max(0, cur)];
  ord.forEach((p, i) => {
    const on = cur >= 0 && e0.pi === i, past = cur >= 0 && i < e0.pi;
    const pad = bw > 30 ? 5 : 2, lab = partLabel(s, p, i);
    rr(gx + i * bw + pad, 176, bw - pad * 2, 32, 8); ctx.fillStyle = on ? hue : past ? '#3a3360' : '#1d1838'; ctx.fill();
    text(lab, gx + i * bw + bw / 2, 198, lab.length > 2 || bw < 36 ? 12 : 15, on ? '#1b1530' : '#a39dcf', 700);
  });
  if (cur >= 0 && reward.lastBurst !== cur) {
    reward.lastBurst = cur;
    burst(W / 2 + (Math.random() - 0.5) * 240, 300 + Math.random() * 160, COL[reward.ev[cur].n], 14, 170);
  }
  if (curH >= 0 && reward.lastBurstH !== curH) {
    reward.lastBurstH = curH;
    burst(W / 2 + 80 + (Math.random() - 0.5) * 120, 330 + Math.random() * 120, COL[reward.hev[curH].n], 9, 140);
  }
  const ball = (e, x, y, r, gold) => {                  // çalan nota dairesi (altın top: altın halka)
    const age = t - e.t, k = 1 + Math.max(0, 1 - age * 5) * 0.18;
    ctx.save(); ctx.shadowColor = COL[e.n]; ctx.shadowBlur = 40;
    circle(x, y, r * k); ctx.fillStyle = COL[e.n]; ctx.fill(); ctx.restore();
    if (gold) { circle(x, y, r * k + 5); ctx.strokeStyle = GOLD; ctx.lineWidth = 4; ctx.stroke(); }
    ntext(e.n, x, y + r * 0.2, r * 0.49, INK(e.n), 800);
  };
  if (cur >= 0) ball(reward.ev[cur], duo ? W / 2 - 62 : W / 2, duo ? 370 : 380, duo ? 66 : 78, false);
  if (curH >= 0) ball(reward.hev[curH], W / 2 + 92, 410, 46, true);
  drawParts(DT);
  // ilerleme
  const k = Math.min(1, t / reward.end);
  rr(70, 500, W - 140, 6, 3); ctx.fillStyle = '#2a2450'; ctx.fill();
  rr(70, 500, (W - 140) * k, 6, 3); ctx.fillStyle = hue; ctx.fill();
  // şarkının yıldızları
  if (s.full) text(tr('🎼 The whole piece · {0} parts', SERIES[s.full].parts.length), W / 2, 232, 13, MUTED, 600);
  else if (s.series) text(tr('Part {0} of {1}', ROMAN[s.part], stickerTitle(s.series)), W / 2, 232, 13, MUTED, 600);
  const base = s.full ? SONG[SERIES[s.full].parts[SERIES[s.full].parts.length - 1]] : s;   // eserin tamamı: son parçanın yerinden devam
  const lv = s.full ? SERIES[s.full].parts.flatMap(songLevels) : songLevels(s.id), bk = reward.gold ? save.ear : save.best, got = lv.reduce((a, x) => a + (bk[x.l.id] ? bk[x.l.id].stars : 0), 0);
  if (reward.gold) text('👂', W / 2 - 40, 562, 15, TEXT, 600); else star(W / 2 - 40, 556, 12, GOLD); text(`${got}/${lv.length * 3}`, W / 2 - 20, 562, 16, TEXT, 700, 'left');
  const si = SONGS.indexOf(base), next = SONGS[si + 1] && !SONGS[si + 1].earOnly ? SONGS[si + 1] : null;
  if (reward.fresh && (next || MAIN_SONGS.every(x => songDone(x.id)))) text(next ? tr('New song unlocked: {0}', next.title) : tr('All songs done! 🎉'), W / 2, 604, 15, next ? '#8ce99a' : GOLD, 700);
  if (t > 1.2) {
    bigButton(W / 2 - 110, 650, 220, 60, reward.fresh && next ? tr('Next ▶') : tr('Map'), GOLD);
    region(W / 2 - 110, 650, 220, 60, () => {
      playPop(); silence();
      go(() => { mapSong = reward.fresh && next ? si + 1 : si; if (reward.fresh && next) mapSlide = 1; scene = 'map'; });
    });
  }
}

// ================= ÇIKARTMA ALBÜMÜ =================
// Gruplar (muzik.js GROUPS) alt alta; kazanılan çıkartma renkli simge, kazanılmayan gri kilit. Dokununca adı ve durumu.
let album = null;
function drawAlbum(now) {
  drawSky(now, 0.6);
  roundIcon(36, 39, 18, '‹', () => { playClick(); go(() => { scene = 'map'; }); });
  text(tr('Stickers'), W / 2, 48, 26, TEXT, 800);
  const all = Object.keys(MUSIC.STICKERS);
  text(`${stickerCount()}/${all.length}`, W - 40, 46, 15, GOLD, 800, 'right');
  const per = 7, cw = (W - 32) / per, ch = 38;
  let y = 80;
  MUSIC.GROUPS.forEach(gr => {
    const ids = all.filter(id => MUSIC.STICKERS[id][1] === gr.id);
    if (!ids.length) return;
    const got = ids.filter(stickerDone).length;
    text(tr(gr.title), 20, y + 12, 14, '#cfc9f2', 800, 'left');
    text(`${got}/${ids.length}`, W - 20, y + 12, 12, got === ids.length ? GOLD : MUTED, 700, 'right');
    y += 18;
    ids.forEach((id, k) => {
      const cx0 = 16 + (k % per) * cw + cw / 2, cy0 = y + Math.floor(k / per) * ch + ch / 2, ok = stickerDone(id), sel = album && album.sel === id;
      circle(cx0, cy0 + 2, 16); ctx.fillStyle = '#0c0a1e'; ctx.fill();
      circle(cx0, cy0, 16); ctx.fillStyle = ok ? (sel ? '#ffd43b55' : '#ffffff1f') : '#1d1838'; ctx.fill();
      if (sel) { ctx.strokeStyle = GOLD; ctx.lineWidth = 2; ctx.stroke(); }
      if (ok) text(MUSIC.STICKERS[id][0], cx0, cy0 + 6, 17, TEXT, 500);
      else text('?', cx0, cy0 + 6, 16, '#4d4778', 800);
      region(cx0 - cw / 2, cy0 - ch / 2, cw, ch, () => { playClick(); album.sel = id; });
    });
    y += Math.ceil(ids.length / per) * ch + 4;
  });
  // seçilen çıkartma
  const id = album && album.sel;
  rr(20, H - 64, W - 40, 46, 23); ctx.fillStyle = '#00000066'; ctx.fill();
  if (id) {
    const ok = stickerDone(id), se = SERIES[id];
    const how = ok ? tr('✓ collected') : se ? tr('finish all {0} parts', se.parts.length) : tr('finish every level of the song');
    text(`${ok ? MUSIC.STICKERS[id][0] + ' ' : '🔒 '}${stickerTitle(id)} · ${how}`, W / 2, H - 35, 14, ok ? GOLD : MUTED, 700);
  } else text(tr('Finish a song to collect its sticker'), W / 2, H - 35, 14, MUTED, 600);
}

// ---------- Girdi ----------
cv.addEventListener('pointerdown', e => {
  const b = cv.getBoundingClientRect(), p = { x: (e.clientX - b.left) / scale, y: (e.clientY - b.top) / scale };
  if (fade) return;
  for (let i = regions.length - 1; i >= 0; i--) {
    const g = regions[i];
    if (p.x >= g.x && p.x <= g.x + g.w && p.y >= g.y && p.y <= g.y + g.h) { g.fn(p); return; }
  }
});
cv.addEventListener('contextmenu', e => e.preventDefault());
window.addEventListener('keydown', e => {
  if (scene === 'game' && e.code === 'Space' && !intro && !win) { e.preventDefault(); startRun(); }
});

// ---------- Döngü ----------
let lastNow = performance.now(), DT = 1 / 60;
function frame(now) {
  const dt = Math.min(0.05, (now - lastNow) / 1000); lastNow = now; DT = dt;
  regions = [];
  if (scene === 'title') drawTitle(now);
  else if (scene === 'map') drawMap(now);
  else if (scene === 'game') drawGame(now, dt);
  else if (scene === 'reward') drawReward(now);
  else if (scene === 'album') drawAlbum(now);
  else if (scene === 'settings') drawSettings(now);
  else if (scene === 'login') drawLogin(now);
  if (scene !== 'reward' && scene !== 'game') drawParts(dt);
  drawFade(now);
  requestAnimationFrame(frame);
}
window.__sn = { startLevel, tapCell, startRun, get scene() { return scene; }, get win() { return win; }, get mode() { return mode; }, get preview() { return pv; }, get save() { return save; }, get mirrors() { return mirrors; }, go, startReward, setEar(v) { earMode = !!v; }, setHear(v) { hearOn = !!v; }, useHint, useSolve, get hinted() { return hinted; } };
resize();
// döngü bütün betikler (menu.js dahil) yüklenince başlar
if (document.readyState === 'complete') requestAnimationFrame(frame); else window.addEventListener('load', () => requestAnimationFrame(frame));
