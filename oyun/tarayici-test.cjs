// Tarayıcı testi: oyunu başsız Chrome/Edge'de açar, Chrome DevTools Protokolü ile sürer (ek paket gerekmez).
// Kullanım: node tarayici-test.cjs <çıktı-klasörü> [--cozumler cozumler.json] [--oyna id,id] [--ara id,id] [--resim]
//   --cozumler: `node check.cjs --json > cozumler.json` çıktısı; her bölüm bu aynalarla oyunun kendi
//               kurallarına göre denetlenir (3★ mı, çizim hata veriyor mu).
//   --oyna:     bu bölümler gerçek zamanlı oynatılır, kazanma ekranı beklenir.
//   --resim:    başlık, harita, tanıtım kartları ve bölümlerden ekran görüntüleri alınır.
//   Her durumda: yükleme hataları ve enstrümanların çevrimdışı ses ölçümü.
const fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const out = path.resolve(process.argv[2] || 'test-cikti');
const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
fs.mkdirSync(out, { recursive: true });
const BROWSERS = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'];
const exe = BROWSERS.find(p => fs.existsSync(p));
if (!exe) { console.error('Chrome/Edge bulunamadı'); process.exit(1); }
const PORT = 9300 + Math.floor(Math.random() * 500);
const prof = path.join(out, 'profil');
const br = spawn(exe, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${prof}`, '--no-first-run',
  '--autoplay-policy=no-user-gesture-required', '--allow-file-access-from-files', '--window-size=420,780', 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let ws, seq = 0; const pending = {}, errors = [];
function send(method, params = {}) {
  const id = ++seq; ws.send(JSON.stringify({ id, method, params }));
  return new Promise((res, rej) => { pending[id] = { res, rej }; });
}
async function ev(expr) {                                      // sayfada çalıştır, sonucu döndür
  const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error((r.exceptionDetails.exception && r.exceptionDetails.exception.description) || r.exceptionDetails.text);
  return r.result.value;
}
async function shot(name) {
  await sleep(120);
  const r = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(out, name + '.png'), Buffer.from(r.data, 'base64'));
}
(async () => {
  let targets;
  for (let i = 0; i < 50; i++) { try { targets = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); if (targets.length) break; } catch (e) {} await sleep(200); }
  const page = targets.find(t => t.type === 'page');
  ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise(r => ws.addEventListener('open', r));
  ws.addEventListener('message', m => {
    const d = JSON.parse(m.data);
    if (d.id && pending[d.id]) { (d.error ? pending[d.id].rej(new Error(d.error.message)) : pending[d.id].res(d.result)); delete pending[d.id]; }
    else if (d.method === 'Runtime.exceptionThrown') errors.push(d.params.exceptionDetails.exception ? d.params.exceptionDetails.exception.description : d.params.exceptionDetails.text);
    else if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') errors.push(d.params.args.map(a => a.value || a.description).join(' '));
  });
  await send('Runtime.enable'); await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 420, height: 780, deviceScaleFactor: 1, mobile: false });
  const url = 'file:///' + path.join(__dirname, 'index.html').replace(/\\/g, '/');
  await send('Page.navigate', { url });
  await sleep(1500);
  const report = { yukleme: errors.slice() };
  console.log(`Yükleme: ${errors.length ? errors.length + ' HATA\n  ' + errors.join('\n  ') : 'hatasız'}`);
  // temiz kayıt: tüm bölümler açık olsun diye ilerleme yerine kilit atlanır
  await ev(`localStorage.clear(); save = { best: {}, layouts: {}, tries: {}, assisted: {} }; true`);

  // ---- enstrümanlar: çevrimdışı işle, tepe ve RMS ölç ----
  const ins = await ev(`(async () => {
    const res = [];
    const keep = [AC, master];
    for (const it of INSTRUMENTS) {
      for (const [n, f] of [['Do', FREQ.Do], ['La', FREQ.La], ["Mi'", FREQ["Mi'"] || 659.25], ['Sol,', FREQ['Sol,']]]) {
        AC = new OfflineAudioContext(1, 44100 * 2.5, 44100); master = AC.createGain(); master.connect(AC.destination);
        SYNTH[it.id](AC, f, 0.42 * (typeof LOUD !== 'undefined' ? LOUD[it.id] : 1), 0.01, 0.5);   // oyundaki denge çarpanıyla
        const buf = await AC.startRendering(), d = buf.getChannelData(0);
        let pk = 0, sq = 0, nan = 0; for (const v of d) { if (!isFinite(v)) nan++; pk = Math.max(pk, Math.abs(v)); sq += v * v; }
        // ilk 0.6 sn'nin RMS'i (algılanan yükseklik için kaba ölçü)
        let s2 = 0; const m = Math.floor(44100 * 0.6); for (let i = 0; i < m; i++) s2 += d[i] * d[i];
        res.push({ id: it.id, note: n, peak: +pk.toFixed(3), rms: +Math.sqrt(s2 / m).toFixed(4), nan });
      }
    }
    [AC, master] = keep;
    return res;
  })()`);
  const byIns = {};
  for (const r of ins) (byIns[r.id] = byIns[r.id] || []).push(r);
  console.log('Enstrümanlar (tepe / RMS, 4 nota):');
  for (const [id, rs] of Object.entries(byIns)) {
    const bad = rs.filter(r => r.nan || r.peak > 1 || r.peak < 0.02);
    console.log(`  ${id.padEnd(8)} ${rs.map(r => `${r.note}:${r.peak}/${r.rms}`).join('  ')}${bad.length ? '  <-- SORUN' : ''}`);
  }
  report.enstruman = ins;

  // ---- ödül çalımı: her şarkı eşlikle çevrimdışı işlenir (hata, tepe, akor sırası) ----
  const odul = await ev(`(async () => {
    const res = [], keep = [AC, master];
    for (const s of SONGS) {
      try {
        const len = 1.5 + s.order.reduce((a, p) => a + s.phrases[p].reduce((x, n) => x + n[1], 0) + (s.harm && s.harm[p] ? 16 : 0), 0) * 60 / s.tempo + 3;
        AC = new OfflineAudioContext(1, Math.ceil(44100 * len), 44100); AC.resume = () => Promise.resolve();
        master = AC.createGain(); master.gain.value = 0.9; master.connect(AC.destination);
        startReward(s.id, false);
        const acc = reward.acc, d = (await AC.startRendering()).getChannelData(0);
        let pk = 0, nan = 0, sq = 0; for (const v of d) { if (!isFinite(v)) nan++; pk = Math.max(pk, Math.abs(v)); sq += v * v; }
        // yalnız eşlik (melodi susturulur): eşliğin toplam içindeki payı
        const pn = playNote; playNote = () => {};
        AC = new OfflineAudioContext(1, Math.ceil(44100 * len), 44100); AC.resume = () => Promise.resolve();
        master = AC.createGain(); master.gain.value = 0.9; master.connect(AC.destination);
        startReward(s.id, false); playNote = pn;
        let sa = 0; for (const v of (await AC.startRendering()).getChannelData(0)) sa += v * v;
        res.push({ id: s.id, peak: +pk.toFixed(3), nan, meter: s.meter || 4, accRms: +Math.sqrt(sa / sq).toFixed(2),
          chords: acc.win.map(w => (w.first ? '|' : '') + w.ch.name).join(' ') });
      } catch (e) { res.push({ id: s.id, err: String(e && e.stack || e) }); }
    }
    [AC, master] = keep; silence(); scene = 'title';
    return res;
  })()`);
  console.log('Ödül çalımı (tepe, ölçü, akorlar):');
  for (const r of odul) console.log(`  ${r.id.padEnd(8)} ${r.err ? 'HATA ' + r.err : r.peak + (r.nan || r.peak > 1 ? ' <-- SORUN' : '') + '  eşlik ' + r.accRms + '  ' + r.meter + '  ' + r.chords}`);
  report.odul = odul;

  // ---- çözümler: oyunun kendi denetimiyle 3★ ----
  const solFile = arg('--cozumler');
  if (solFile) {
    const sols = JSON.parse(fs.readFileSync(solFile, 'utf8'));
    const res = await ev(`(() => {
      const sols = ${JSON.stringify(sols)}, out = [];
      LEVELS.forEach((l, i) => {
        try {
          startLevel(i); intro = null;
          const m = sols[l.id];
          if (!m) { out.push({ id: l.id, i, err: 'çözüm yok' }); return; }
          mirrors = { ...m }; refresh();
          const ok = pvs.every(r => r.outcome === 'ok');
          const rh = rhythmAll(pvs);
          drawGame(performance.now(), 0.016);                    // çizim hata vermemeli
          out.push({ id: l.id, i, ok, rh, used: used(), par: LV.par, stars: ok ? 1 + (rh ? 1 : 0) + (used() <= LV.par ? 1 : 0) : 0 });
        } catch (e) { out.push({ id: l.id, i, err: String(e && e.stack || e) }); }
      });
      scene = 'title';
      return out;
    })()`);
    const bad = res.filter(r => r.err || r.stars !== 3);
    console.log(`Çözümler: ${res.length - bad.length}/${res.length} bölüm oyunda 3★`);
    bad.forEach(r => console.log('  SORUN', r.i + 1, r.id, r.err || JSON.stringify(r)));
    report.cozumler = res;
  }

  // ---- gerçek zamanlı oynatma ----
  const play = arg('--oyna');
  if (play && solFile) {
    const sols = JSON.parse(fs.readFileSync(solFile, 'utf8'));
    for (const id of play.split(',')) {
      const r = await ev(`(() => { const i = LEVELS.findIndex(l => l.id === '${id}'); startLevel(i); intro = null; mirrors = ${JSON.stringify(sols[id])}; refresh(); startRun(); return { i, end: run.end }; })()`);
      await sleep(r.end * 1000 + 1500);
      const w = await ev(`win ? { stars: win.stars, st: win.st } : { banner: banner && banner.msg, mode }`);
      console.log(`Oynatma ${r.i + 1} ${id}: ${w.stars ? w.stars + '★' : 'KAZANILMADI ' + JSON.stringify(w)}`);
      if (w.stars) await shot(`kazan-${id}`);
    }
  }

  // ---- oynatma ortasından ekran görüntüleri: --ara pr-1,pr-3 → oynatmanın %25, %50, %75'inde ----
  const mid = arg('--ara');
  if (mid && solFile) {
    const sols = JSON.parse(fs.readFileSync(solFile, 'utf8'));
    for (const id of mid.split(',')) {
      const r = await ev(`(() => { const i = LEVELS.findIndex(l => l.id === '${id}'); startLevel(i); intro = null; mirrors = ${JSON.stringify(sols[id])}; refresh(); startRun(); return { end: run.end }; })()`);
      let prev = 0;
      for (const f of [0.25, 0.5, 0.75]) { await sleep((r.end * f - prev) * 1000); prev = r.end * f; await shot(`ara-${id}-${Math.round(f * 100)}`); }
      await sleep((r.end - prev) * 1000 + 1200);
    }
  }

  // ---- ödül ekranı gerçek zamanlı: --odul saints,ab → kurulum süresi, ses saati, nota ilerlemesi ----
  for (const sid of (arg('--odul') || '').split(',').filter(Boolean)) {
    const r0 = await ev(`(() => { const p0 = performance.now(); startReward('${sid}', false); return { kur: Math.round(performance.now() - p0), ac0: AC.currentTime, state: AC.state, n: reward.ev.length, end: reward.end }; })()`);
    const seen = [];
    for (let i = 0; i < 6; i++) {
      await sleep(1000);
      seen.push(await ev(`(() => { const t = (performance.now() - reward.start) / 1000; let cur = -1; reward.ev.forEach((e, i) => { if (t >= e.t) cur = i; }); return { t: +t.toFixed(1), ac: +AC.currentTime.toFixed(1), cur, scene }; })()`));
    }
    console.log(`Ödül ${sid}: kurulum ${r0.kur} ms, ${r0.n} nota, ${r0.end.toFixed(1)} sn, ses ${r0.state} · ` + seen.map(x => `${x.t}s→nota ${x.cur} (ses ${x.ac})`).join(', '));
    await shot(`odul-canli-${sid}`);
  }

  // ---- kulak modu (--kulak): ilk şarkı bitmiş kayıtla harita, renksiz bölüm, dinleme aracı, çözüm → ayrı yıldız ----
  if (process.argv.includes('--kulak')) {
    const sols = solFile ? JSON.parse(fs.readFileSync(solFile, 'utf8')) : {};
    const ids = Object.keys(sols).filter(id => ['v2', 'pr-1'].includes(id));
    await ev(`(() => { save = { best: {}, layouts: {}, tries: {}, assisted: {}, ear: {} };
      LEVELS.forEach(l => { if (l.song === SONGS[0].id || ${JSON.stringify(ids)}.includes(l.id)) save.best[l.id] = { stars: 3 }; });
      __sn.setEar(true); mapSong = 0; scene = 'map'; return true; })()`);
    await sleep(500); await shot('kulak-1-harita');
    for (const id of ids) {
      const r = await ev(`(() => { const i = LEVELS.findIndex(l => l.id === '${id}'); startLevel(i); return { intro: !!intro, earOn: earOn() }; })()`);
      await sleep(400); await shot(`kulak-2-${id}-bos`);
      const heard = await ev(`(() => { __sn.setHear(true); let n = null; for (let r = 0; r < G.rows && !n; r++) for (let c = 0; c < G.cols && !n; c++) if (G.cells[r][c].note) { tapCell(r, c); n = { r, c, m: Object.keys(mirrors).length }; } return n; })()`);
      await sleep(150); await shot(`kulak-3-${id}-dinle`);
      await ev(`__sn.setHear(false); mirrors = ${JSON.stringify(sols[id])}; refresh(); true`);
      await sleep(300); await shot(`kulak-4-${id}-cozum`);
      const end = await ev(`(() => { startRun(); return run.end; })()`);
      await sleep(end * 1000 + 1800); await shot(`kulak-5-${id}-kazanma`);
      const s = await ev(`({ ear: save.ear['${id}'], best: save.best['${id}'], win: !!win })`);
      console.log(`Kulak ${id}: tanıtım ${r.intro ? 'VAR (hata)' : 'yok'}, earOn ${r.earOn}, dinleme ayna koymadı: ${heard && heard.m === 0}, kazandı ${s.win}, kulak yıldızı ${s.ear ? s.ear.stars : '-'}, normal kayıt ${JSON.stringify(s.best)}`);
    }
    await ev(`win = null; scene = 'map'; true`); await sleep(400); await shot('kulak-6-harita-sonra');
    // rozet: Twinkle'ın tüm bölümleri kulakla 3★ → haritada 🏅, ödül altın düzenle (gitar bas + arp)
    const b = await ev(`(() => { LEVELS.filter(l => l.song === 'star').forEach(l => save.ear[l.id] = { stars: 3 }); mapSong = 0; scene = 'map'; return songEarDone('star'); })()`);
    await sleep(400); await shot('kulak-7-rozet');
    errors.length = 0;
    await ev(`(() => { startReward('star', false, true); return true; })()`); await sleep(3500); await shot('kulak-8-altin-duzen');
    console.log(`Rozet: Twinkle ${b ? 'var' : 'YOK'}, altın düzen ${errors.length ? 'HATA ' + errors.join(' | ') : 'hatasız'}`);
    // Kulak Ustası: eşikler, harita, sınırlı dinleme
    const u = await ev(`(() => { silence(); LEVELS.slice(0, 12).forEach(l => save.ear[l.id] = { stars: 3 }); scene = 'map'; mapSong = SONGS.length - 1;
      const ids = LEVELS.map((l, i) => ({ l, i })).filter(x => x.l.earOnly);
      return { es: earStars(), open: ids.map(x => x.l.id + (earPlayable(x.i) ? '+' : '-')).join(' '), sounds: INSTRUMENTS.filter(it => it.ear && soundOpen(it)).map(it => it.id).join(',') }; })()`);
    await sleep(400); await shot('kulak-9-usta-harita');
    console.log(`Kulak Ustası: ${u.es} kulak yıldızı · açık ${u.open} · kulak sesleri ${u.sounds || '-'}`);
    for (const id of Object.keys(sols).filter(k => k.startsWith('ek-'))) {
      const h = await ev(`(() => { const i = LEVELS.findIndex(l => l.id === '${id}'); startLevel(i); const h0 = hearsLeft; __sn.setHear(true);
        let cell = null; for (let r = 0; r < G.rows && !cell; r++) for (let c = 0; c < G.cols && !cell; c++) if (G.cells[r][c].note) cell = [r, c];
        for (let k = 0; k < h0 + 1; k++) tapCell(cell[0], cell[1]); return { h0, left: hearsLeft, banner: banner && banner.msg, earMode }; })()`);
      if (id === 'ek-1') { await sleep(200); await shot('kulak-10-ek-1'); }
      await ev(`__sn.setHear(false); mirrors = ${JSON.stringify(sols[id])}; refresh(); true`);
      const end = await ev(`(() => { startRun(); return run.end; })()`);
      await sleep(end * 1000 + 1500);
      const s = await ev(`({ ear: save.ear['${id}'], best: save.best['${id}'], win: !!win })`);
      if (id === 'ek-6') await shot('kulak-11-ek-6-kazanma');
      console.log(`  ${id}: dinleme ${h.h0} → ${h.left} (${h.banner}), kazandı ${s.win}, kulak ★${s.ear ? s.ear.stars : '-'}, normal kayıt ${s.best ? 'VAR (hata)' : 'yok'}`);
      await ev(`win = null; true`);
    }
    await ev(`scene = 'title'; save.instrument = 'choir'; true`); await sleep(300); await shot('kulak-12-baslik-koro');
    await ev(`__sn.setEar(false); save.instrument = 'box'; true`);
  }

  // ---- jokerler (--joker): v2'de yanlış ayna + ipucu, kilit, tam çözüm, gri yıldız, temiz kaydın korunması ----
  if (process.argv.includes('--joker')) {
    const id = 'v2';
    const a = await ev(`(() => { save = { best: { v1: { stars: 3 } }, layouts: {}, tries: {}, assisted: {}, ear: {} };
      const i = LEVELS.findIndex(l => l.id === '${id}'); startLevel(i); intro = null;
      const sol = SN_SOLS['${id}']; if (!sol) return { nosol: true };
      let wrong = null; for (let r = 0; r < G.rows && !wrong; r++) for (let c = 0; c < G.cols && !wrong; c++) { const k = r + ',' + c; if (!sol[k] && SN.placeable(G, r, c)) wrong = k; }
      const [wr, wc] = wrong.split(',').map(Number); tapCell(wr, wc);
      jokerPanel = { at: performance.now() - 1000 }; return { sol, wrong, j0: { ...jokers() } }; })()`);
    if (a.nosol) { console.log('Joker: v2 çözümü cozumler.js\'te yok'); }
    else {
      await sleep(300); await shot('joker-1-panel');
      const b = await ev(`(() => { jokerPanel = null; useHint(); const k = Object.keys(hinted)[0], before = mirrors[k];
        const [r, c] = k.split(',').map(Number); tapCell(r, c); return { k, ok: before === SN_SOLS['${id}'][k], locked: mirrors[k] === before, j: { ...jokers() }, used: used() }; })()`);
      await sleep(300); await shot('joker-2-ipucu');
      const c = await ev(`(() => { useSolve(); startRun(); return { end: run.end, j: { ...jokers() } }; })()`);
      await sleep(c.end * 1000 + 1500); await shot('joker-3-kazanma');
      const d = await ev(`(() => { const w = { win: !!win, assisted: win && win.assisted, stars: win && win.stars, best: save.best['${id}'] };
        // temiz kayıt varken jokerli giriş onu ezmemeli
        save.best['${id}'] = { stars: 2, assisted: false }; win = null; startLevel(LEVELS.findIndex(l => l.id === '${id}')); intro = null;
        useSolve(); startRun(); return { w, end: run.end }; })()`);
      await sleep(d.end * 1000 + 1500);
      const e = await ev(`({ best: save.best['${id}'] })`);
      console.log(`Joker: başta ${JSON.stringify(a.j0)} · ipucu doğru ayna ${b.ok}, kilitli ${b.locked}, ${b.used} ayna, stok ${JSON.stringify(b.j)} · tam çözüm sonrası ${JSON.stringify(c.j)}`);
      console.log(`  kazandı ${d.w.win}, gri ${d.w.assisted}, yıldız ${d.w.stars}, kayıt ${JSON.stringify(d.w.best)} · temiz 2★ kayıt jokerli 3★ sonrası ${JSON.stringify(e.best)}`);
    }
  }

  // ---- ses kilitleri ve satın alma (--magaza): temiz kayıtta yalnız 2 ses açık; Harp'a göz at, satın al ----
  if (process.argv.includes('--magaza')) {
    const r = await ev(`(() => {
      save = { best: {}, layouts: {}, tries: {}, assisted: {} }; scene = 'title'; browse = null; shop = null;
      const open0 = INSTRUMENTS.filter(soundOpen).map(x => x.id);
      cycleInstrument(1); cycleInstrument(1); const b = browse && browse.id, sel0 = instrument().id;
      return { open0, b, sel0 };
    })()`);
    await sleep(400); await shot('magaza-1-kilitli');
    await ev(`shop = { it: browse, at: performance.now() - 1000 }; true`); await sleep(300); await shot('magaza-2-panel');
    const r2 = await ev(`(() => { save.owned = { harp: true }; save.instrument = 'harp'; shop = null; browse = null;
      const a = instrument().id; cycleInstrument(1, true); const b = instrument().id;
      LEVELS.slice(0, 7).forEach(l => save.best[l.id] = { stars: 3 }); const c = INSTRUMENTS.filter(soundOpen).map(x => x.id);
      save = { best: {}, layouts: {}, tries: {}, assisted: {} }; return { a, b, c }; })()`);
    console.log(`Mağaza: başta açık ${r.open0.join(',')} · göz atılan ${r.b} (seçili kaldı: ${r.sel0}) · satın alınca ${r2.a}, harita simgesi sonraki açık ses ${r2.b} · 21★ ile açık ${r2.c.join(',')}`);
  }

  // ---- ekran görüntüleri ----
  if (process.argv.includes('--resim')) {
    const sols = solFile ? JSON.parse(fs.readFileSync(solFile, 'utf8')) : {};
    await ev(`scene = 'title'; true`); await sleep(400); await shot('01-baslik');
    const ids = (arg('--bolumler') || 'v2,fj-D,jb-B,i4,ab-A,row-K,fe-1,mk-1,mk-4,yd-1,nk-3,sp-1,gs-1,en-1').split(',');
    for (const id of ids) {
      const ok = await ev(`(() => { const i = LEVELS.findIndex(l => l.id === '${id}'); if (i < 0) return false; startLevel(i); return true; })()`);
      if (!ok) continue;
      await sleep(700); await shot(`tanitim-${id}`);
      await ev(`intro = null; mirrors = ${JSON.stringify(sols[id] || {})}; refresh(); true`);
      await sleep(300); await shot(`bolum-${id}`);
    }
    for (const sid of (arg('--haritalar') || 'star,elise,green').split(',')) {
      await ev(`mapSong = SONGS.findIndex(s => s.id === '${sid}'); scene = 'map'; mapSlide = 0; true`); await sleep(500); await shot(`harita-${sid}`);
    }
    await ev(`startReward('mk', true); true`); await sleep(2500); await shot('odul-mk');
  }
  const after = errors.slice(report.yukleme.length);
  console.log(`Çalışma sırasında hata: ${after.length ? after.length + '\n  ' + after.slice(0, 10).join('\n  ') : 'yok'}`);
  fs.writeFileSync(path.join(out, 'rapor.json'), JSON.stringify(report, null, 1));
  ws.close(); br.kill();
  process.exit(0);
})().catch(e => { console.error('TEST HATASI:', e.stack || e); br.kill(); process.exit(1); });
