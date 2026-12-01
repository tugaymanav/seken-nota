'use strict';
// Ana ekran, ayarlar, giriş ve günlük hediye (2 Aralık 2026). oyun.js'ten SONRA yüklenir; onun yardımcılarını kullanır.
// - Ana ekran (scene 'title'): Oyna, Ayarlar, Giriş; sağ üstte 🎁 günlük hediye.
// - Ayarlar (scene 'settings'): dil, nota adları (Otomatik = dilin sistemi), ses (kilitli sesler dinlenir/satın alınır).
// - Giriş (scene 'login'): prototip. Apple/Google düğmeleri yalnız bilgi verir, kimlik bilgisi istenmez; ilerleme cihazda.
// - Günlük hediye: 7 günlük döngü (save.daily = { n: alınan gün sayısı, last: 'YYYY-MM-DD' }), günde bir kez.

const DAILY = ['hint', 'bomb', 'mirror', 'finder', 'sun', 'hint', 'solve'];
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const daily = () => (save.daily = save.daily || { n: 0, last: '' });
const dailyReady = () => daily().last !== today();
let dailyPanel = null, menuTip = null;
const showTip = (msg, col = '#8ce99a') => { menuTip = { msg, col, at: performance.now() }; };
function drawTip(now, y = H - 96) {
  if (!menuTip) return;
  const k = (now - menuTip.at) / 2600; if (k > 1) { menuTip = null; return; }
  ctx.globalAlpha = Math.min(1, (1 - k) * 4); rr(24, y - 22, W - 48, 34, 17); ctx.fillStyle = '#000000aa'; ctx.fill();
  text(menuTip.msg, W / 2, y + 1, 14, menuTip.col, 700, 'center', W - 64); ctx.globalAlpha = 1;
}
function secondaryButton(x, y, w, h, label, fn) {
  rr(x, y + 4, w, h, h / 2); ctx.fillStyle = '#0c0a1e'; ctx.fill();
  rr(x, y, w, h, h / 2); ctx.fillStyle = '#3a3270'; ctx.fill();
  text(label, x + w / 2, y + h / 2 + 7, 19, TEXT, 700, 'center', w - 24);
  region(x, y, w, h, fn);
}

// ================= ANA EKRAN =================
function drawTitle(now) {
  drawSky(now);
  const t0 = now / 1000;
  ctx.save(); ctx.shadowColor = '#b197fc'; ctx.shadowBlur = 24;
  text('Bouncing', W / 2, 170, 60, TEXT, 800);
  text('Notes', W / 2, 232, 60, GOLD, 800);
  ctx.restore();
  text(tr('guide the ball · play the tune'), W / 2, 266, 15, MUTED, 500);
  // nota kareleri üstünde seken top (seçili nota sistemiyle)
  const notes = ['Do', 'Re', 'Mi', 'Fa', 'Sol'], s = 52, x0 = W / 2 - s * 2.5, y0 = 350;
  const per = 0.42, ph = t0 / per, i = Math.floor(ph) % 5, f = ph - Math.floor(ph);
  notes.forEach((n, k) => {
    const hit = k === i && f < 0.25, lift = hit ? 4 * (1 - f / 0.25) : 0;
    rr(x0 + k * s + 4, y0 + 4 + lift, s - 8, s - 8, 12); ctx.fillStyle = shade(COL[n], -0.45); ctx.fill();
    rr(x0 + k * s + 4, y0 + lift, s - 8, s - 8, 12); ctx.fillStyle = hit ? shade(COL[n], 0.3) : COL[n]; ctx.fill();
    ntext(n, x0 + k * s + s / 2, y0 + s / 2 + 1 + lift, 15, INK(n), 700);
  });
  const bx = x0 + (i + f) * s + s / 2, by = y0 - 18 - Math.sin(f * Math.PI) * 46;
  ctx.save(); ctx.shadowColor = '#fff'; ctx.shadowBlur = 18; circle(bx, by, 9); ctx.fillStyle = '#fff'; ctx.fill(); ctx.restore();
  // Oyna
  const pulse = 1 + Math.sin(t0 * 3) * 0.03;
  ctx.save(); ctx.translate(W / 2, 492); ctx.scale(pulse, pulse);
  bigButton(-120, -34, 240, 68, tr('Play'), GOLD);
  ctx.restore();
  if (!dailyPanel) region(W / 2 - 120, 458, 240, 68, () => { ac(); playPop(); browse = null; go(() => { mapSong = currentSong(); scene = 'map'; }); });
  secondaryButton(W / 2 - 120, 560, 240, 54, '⚙️ ' + tr('Settings'), () => { ac(); playClick(); go(() => { scene = 'settings'; }); });
  secondaryButton(W / 2 - 120, 630, 240, 54, '👤 ' + tr('Sign in'), () => { ac(); playClick(); go(() => { scene = 'login'; }); });
  text(tr('Playing as guest'), W / 2, 706, 12, '#6f69a0', 600);
  // günlük hediye
  const ready = dailyReady();
  roundIcon(W - 40, 40, 22, '🎁', () => { ac(); playPop(); dailyPanel = { at: performance.now() }; }, ready ? '#ffd43b33' : '#ffffff18');
  if (ready) { circle(W - 24, 24, 7); ctx.fillStyle = '#ff6b6b'; ctx.fill(); }
  text(tr('{0} songs · {1} levels · prototype', MAIN_SONGS.length, MAIN_LV.length), W / 2, H - 22, 12, '#5d5788', 500);
  if (ALL_OPEN) text(tr('TEST MODE · everything unlocked'), W / 2, H - 40, 12, GOLD, 700);
  drawTip(now, 756 - 60);
  if (dailyPanel) drawDaily(now);
}

// ---- günlük hediye paneli ----
function drawDaily(now) {
  const k = back((now - dailyPanel.at) / 350), w = 370, h = 330, x = (W - w) / 2, y = 200 + (1 - k) * 40;
  ctx.fillStyle = 'rgba(8,6,20,0.75)'; ctx.fillRect(0, 0, W, H);
  rr(x, y + 6, w, h, 26); ctx.fillStyle = '#0c0a1e'; ctx.fill();
  rr(x, y, w, h, 26); ctx.fillStyle = '#251f4d'; ctx.fill();
  text(tr('Daily gift'), W / 2, y + 44, 24, TEXT, 800);
  text(tr('A new gift every day'), W / 2, y + 68, 13, MUTED, 600);
  modal(() => { dailyPanel = null; });
  const d = daily(), ready = dailyReady(), cur = d.n % 7, cw = (w - 28) / 7;
  DAILY.forEach((b, i) => {
    const last = (d.n - 1 + 7) % 7, cx0 = x + 14 + i * cw + cw / 2;
    const isToday = ready ? i === cur : i === last, done = ready ? i < cur : i <= last;
    rr(cx0 - cw / 2 + 3, y + 96, cw - 6, 84, 12); ctx.fillStyle = isToday ? '#ffd43b33' : '#ffffff0d'; ctx.fill();
    if (isToday) { ctx.strokeStyle = GOLD; ctx.lineWidth = 2; ctx.stroke(); }
    text(tr('Day {0}', i + 1), cx0, y + 116, 10, MUTED, 700, 'center', cw - 8);
    text(BOOST_ICON[b], cx0, y + 150, 24, TEXT, 500);
    if (done && !isToday) text('✓', cx0, y + 172, 13, '#69db7c', 800);
  });
  const today0 = DAILY[ready ? cur : (d.n - 1 + 7) % 7];
  text(`${BOOST_ICON[today0]} ${boostName(today0)}`, W / 2, y + 214, 16, TEXT, 700);
  if (ready) {
    bigButton(x + 40, y + h - 90, w - 80, 58, tr('Claim'), GOLD);
    region(x + 40, y + h - 90, w - 80, 58, () => {
      jokers()[today0]++; d.n++; d.last = today(); persist(); playStar(2);
      showTip(tr('🎁 +1 {0}', boostName(today0))); dailyPanel = null;
    });
  } else text(tr('Come back tomorrow for the next gift'), W / 2, y + h - 56, 14, '#8ce99a', 700);
}

// ================= AYARLAR =================
function drawSettings(now) {
  drawSky(now, 0.6);
  roundIcon(36, 39, 18, '‹', () => { playClick(); browse = null; go(() => { scene = 'title'; }); });
  text(tr('Settings'), W / 2, 50, 26, TEXT, 800);
  const card = (y, h, label) => { rr(20, y, W - 40, h, 20); ctx.fillStyle = '#ffffff0d'; ctx.fill(); text(label, 40, y + 28, 13, MUTED, 700, 'left'); };
  const chooser = (y, label, onPrev, onNext, onMid) => {
    rr(40, y, W - 80, 46, 23); ctx.fillStyle = '#ffffff12'; ctx.fill();
    text('‹', 62, y + 31, 24, MUTED, 700); text('›', W - 62, y + 31, 24, MUTED, 700);
    text(label, W / 2, y + 30, 17, TEXT, 700, 'center', W - 170);
    region(40, y, 70, 46, onPrev); region(W - 110, y, 70, 46, onNext); if (onMid) region(110, y, W - 220, 46, onMid);
  };
  // dil
  card(92, 104, tr('Language'));
  const li = Math.max(0, DIL.LANGS.findIndex(l => l.id === lang()));
  const setLang = d => { save.lang = DIL.LANGS[(li + d + DIL.LANGS.length) % DIL.LANGS.length].id; persist(); playClick(); };
  chooser(134, DIL.LANGS[li].name, () => setLang(-1), () => setLang(1), () => setLang(1));
  // nota adları: Otomatik (dilin sistemi) + 8 sistem
  card(212, 172, tr('Note names'));
  const opts = ['auto', ...DIL.NOTATIONS.map(n => n.id)], ni = Math.max(0, opts.indexOf(save.notation || 'auto'));
  const setNot = d => { const v = opts[(ni + d + opts.length) % opts.length]; if (v === 'auto') delete save.notation; else save.notation = v; persist(); playClick(); };
  const nd = DIL.NOTATIONS.find(n => n.id === notation());
  chooser(254, (save.notation ? '' : tr('Auto') + ' · ') + nd.name, () => setNot(-1), () => setNot(1), () => setNot(1));
  text(nd.where, W / 2, 324, 12, MUTED, 600, 'center', W - 80);
  ['Do', 'Re', 'Mi', 'Fa#', 'Sol', 'La', 'Sib', "Do'"].forEach((n, k) => {
    const px = W / 2 + (k - 3.5) * 40, py = 354;
    circle(px, py, 17); ctx.fillStyle = COL[n]; ctx.fill(); ntext(n, px, py + 4, 11, INK(n), 800);
  });
  // ses
  card(400, 130, tr('Sound'));
  const ins = browse || instrument(), open = soundOpen(ins);
  chooser(442, `${open ? ins.icon : '🔒'} ${tr(ins.name)}`, () => cycleInstrument(-1), () => cycleInstrument(1),
    () => open ? cycleInstrument(1) : ins.ear ? (silence(), arpeggio(ins.id)) : (playPop(), shop = { it: ins, at: performance.now() }));
  if (open) text(tr('{0}/{1} sounds unlocked', INSTRUMENTS.filter(soundOpen).length, INSTRUMENTS.length), W / 2, 510, 12, '#6f69a0', 600);
  else if (ins.ear) text(tr('👂 {0} ear stars to unlock ({1} now) · Ear mode only', ins.ear, earStars()), W / 2, 510, 12, '#8ce99a', 600);
  else text(tr('★ {0} to unlock ({1} now) · tap to buy {2}', ins.stars, totalStars(), ins.price), W / 2, 510, 12, '#ffd8a8', 600);
  // bilgi
  text(tr('Octave marks: {0} is one octave higher, {1} one lower.', NN("Do'"), NN('Do,')), W / 2, 566, 12, MUTED, 600, 'center', W - 40);
  text(tr('Progress is saved on this device.'), W / 2, 588, 12, MUTED, 600, 'center', W - 40);
  if (shop) drawShop(now);
}

// ================= GİRİŞ (prototip) =================
function drawLogin(now) {
  drawSky(now, 0.6);
  roundIcon(36, 39, 18, '‹', () => { playClick(); go(() => { scene = 'title'; }); });
  text(tr('Account'), W / 2, 50, 26, TEXT, 800);
  rr(20, 96, W - 40, 110, 20); ctx.fillStyle = '#ffffff0d'; ctx.fill();
  text('👤', 66, 160, 36, TEXT, 500);
  text(tr('Guest'), 104, 144, 20, TEXT, 800, 'left');
  text(tr('Progress is saved on this device.'), 104, 168, 12, MUTED, 600, 'left', W - 140);
  text(tr('Sign in to keep it on every device.'), 104, 186, 12, MUTED, 600, 'left', W - 140);
  const btn2 = (y, label, bg, fg, fn) => {
    rr(40, y + 4, W - 80, 56, 28); ctx.fillStyle = '#0c0a1e'; ctx.fill();
    rr(40, y, W - 80, 56, 28); ctx.fillStyle = bg; ctx.fill();
    text(label, W / 2, y + 36, 18, fg, 700, 'center', W - 120); region(40, y, W - 80, 56, fn);
  };
  const soon = () => { playClick(); showTip(tr('Prototype: sign-in is not connected yet'), '#ffd8a8'); };
  btn2(250, tr('Continue with Apple'), '#000000', '#ffffff', soon);
  btn2(326, 'G  ' + tr('Continue with Google'), '#ffffff', '#1b1530', soon);
  btn2(402, '✉️  ' + tr('Continue with email'), '#3a3270', TEXT, soon);
  text(tr('or'), W / 2, 500, 13, MUTED, 600);
  btn2(522, tr('Keep playing as guest'), GOLD, '#1b1530', () => { playPop(); go(() => { scene = 'title'; }); });
  drawTip(now, H - 120);
}
