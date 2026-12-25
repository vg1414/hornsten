// Regelfilmen: stämmer lägena med regelmotorn, och fungerar rutan? Startar en egen server på en ledig port.
// Kör: node test/film.test.cjs [bildmapp]
const os = require('os'), fs = require('fs'), path = require('path'), http = require('http'), assert = require('assert/strict');
const { chromium } = require(os.homedir() + '/.local/lib/pw/node_modules/playwright-core');
const rot = path.join(__dirname, '..'), ut = process.argv[2];
const TYP = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };

async function regler() {
  const F = await import(path.join(rot, 'js/film.js')), R = await import(path.join(rot, 'js/regler.js'));
  const spel = R.nyttSpel(4), farg = [], lagen = [], par = (a, b) => F.deladKant(a, b).length;
  const celler = (i) => R.cellerFor(F.PARTI[i]), blå = (n) => [...Array(n).keys()].filter((i) => farg[i] === 0).flatMap(celler);
  for (const [i, d] of F.PARTI.entries()) {
    if (i === F.NEJ.nr) assert.equal(R.hinder(spel, spel.tur, R.cellerFor(F.NEJ.drag)), 'kant', 'nejet ska vara kant mot kant');
    assert.equal(R.hinder(spel, spel.tur, celler(i)), null, 'drag ' + i);
    farg.push(R.utfor(spel, d)); lagen.push([...spel.fast]);
  }
  assert.deepEqual(farg.slice(0, 13), [0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3, 0]);
  [0, 1, 2, 3].forEach((f) => assert.ok(celler(f).some((c) => String(c) === String(R.STARTHORN[f])), 'första biten täcker hörnet'));
  assert.equal(farg[19], 3); assert.ok(par(celler(19), blå(19)) >= 4, 'turkos ligger kant mot kant med blå');
  assert.equal(farg[23], 3); // turkos går hörn mot hörn genom punkten 6,7, där två blå bitar möts hörn mot hörn
  const har = (i, c) => celler(i).some((q) => String(q) === c);
  assert.ok(har(19, '5,7') && har(23, '6,6') && har(8, '5,6') && har(12, '6,7'), 'korsningen');
  assert.ok(!lagen[48][2] && lagen[49][2] && farg[50] === 3, 'korall står över efter drag 49');
  assert.ok(spel.klar); assert.deepEqual(R.resultat(spel).map((r) => [r.deltagare, r.summa]), [[0, 20], [1, -19], [3, -21], [2, -34]]);
  assert.deepEqual([0, 1, 2, 3].map((f) => R.agare(R.nyttSpel(2), f)), [0, 1, 0, 1], 'två färger var');
  console.log('regler ok, filmen är', F.LANGD.toFixed(1), 's'); return F;
}

(async () => {
  const F = await regler();
  const server = http.createServer((q, s) => {
    const f = path.join(rot, decodeURIComponent(q.url.split('?')[0]));
    if (!f.startsWith(rot) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
    s.writeHead(200, { 'content-type': TYP[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(s);
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const b = await chromium.launch({ executablePath: '/usr/bin/chromium' }), fel = [];
  const ny = async (w, h, mer = {}) => {
    const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, ...mer }), s = await c.newPage();
    s.on('pageerror', (e) => fel.push(e.stack)); s.on('console', (m) => ['error', 'warning'].includes(m.type()) && fel.push(m.text()));
    await s.addInitScript(() => { // räknar bildrutor och lyssnare, så att städningen kan kontrolleras
      window.rakna = { raf: 0, lyss: 0 }; const r = requestAnimationFrame; window.requestAnimationFrame = (f) => { rakna.raf++; return r(f); };
      const a = document.addEventListener.bind(document), t = document.removeEventListener.bind(document);
      document.addEventListener = (n, ...q) => { if (n === 'visibilitychange') rakna.lyss++; a(n, ...q); }; document.removeEventListener = (n, ...q) => { if (n === 'visibilitychange') rakna.lyss--; t(n, ...q); };
    });
    await s.goto(`http://127.0.0.1:${server.address().port}/test/film.html`); await s.waitForTimeout(700); return s;
  };
  const lage = (s) => s.evaluate(() => film.lage()), hoppa = (s, t) => s.evaluate((x) => film.hoppa(x), t);
  try {
    for (const [w, h] of [[320, 640], [360, 640], [390, 844], [480, 640], [480, 900], [320, 568]]) { // får plats, inget hoppar
      const s = await ny(w, h), matt = new Set();
      for (const sc of [...F.SCENER, { start: F.LANGD, still: 0 }]) {
        await hoppa(s, sc.start + sc.still);
        const m = await s.evaluate(() => {
          const a = document.getElementById('ark'), t = document.querySelector('.film-text span'), k = [...document.querySelectorAll('.film button')].filter((x) => x.offsetWidth).map((x) => x.getBoundingClientRect());
          return { sida: document.documentElement.scrollWidth - innerWidth, ark: a.scrollWidth - a.clientWidth, lod: a.scrollHeight - a.clientHeight, text: t.offsetHeight, knapp: Math.min(...k.map((x) => Math.min(x.width, x.height))), spill: Math.max(...k.map((x) => x.right)) - innerWidth, hojd: document.querySelector('.film').offsetHeight, bild: document.querySelector('.film-bild').offsetHeight };
        });
        assert.ok(m.sida <= 0 && m.ark <= 0 && m.spill < 0, `${w}: spill i sidled ${JSON.stringify(m)}`); assert.ok(m.lod <= 0, `${w}×${h}: arket behöver skrollas ${m.lod}`);
        assert.ok(m.text <= 48, `${w}: texten blir för hög: ${sc.text}`); assert.ok(m.knapp >= 44, 'för liten knapp'); matt.add(m.hojd + '/' + m.bild);
      }
      assert.equal(matt.size, 1, 'höjden ändras mellan scenerna'); console.log(w, h, 'höjd/bild', [...matt][0]); await s.context().close();
    }

    const s = await ny(390, 844);
    if (ut) for (const [i, sc] of F.SCENER.entries()) { // en stillbild per scen
      await hoppa(s, Math.min(F.LANGD, sc.start + sc.still)); await s.addStyleTag({ content: '.film-tecken{display:none!important}' }); await s.waitForTimeout(500);
      await s.locator('#ark').screenshot({ path: path.join(ut, `film-scen${i + 1}-390.png`) });
    }
    await s.reload(); await s.waitForTimeout(700);
    let l = await lage(s); assert.ok(l.spelar && l.tid > 0.1, 'startar av sig själv');
    await s.tap('.film-bild'); l = await lage(s); assert.ok(!l.spelar && !l.igang, 'tryck på bilden pausar'); await s.waitForTimeout(200); assert.equal((await lage(s)).tid, l.tid);
    assert.equal(await s.getAttribute('[data-gor=spela]', 'aria-label'), 'Spela'); await s.tap('[data-gor=spela]'); await s.waitForTimeout(250); assert.ok((await lage(s)).tid > l.tid);
    await s.tap('[data-gor=nasta]'); assert.equal((await lage(s)).scen, 1); await s.tap('[data-gor=nasta]'); assert.equal((await lage(s)).scen, 2);
    await s.tap('[data-gor=bak]'); assert.equal((await lage(s)).scen, 1); await s.tap('[data-gor=bak]'); assert.equal((await lage(s)).scen, 0); assert.ok(await s.locator('[data-gor=bak]').isDisabled());
    // dolt dokument
    const dolj = (v) => s.evaluate((x) => { Object.defineProperty(document, 'hidden', { value: x, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }, v);
    await dolj(true); l = await lage(s); assert.ok(!l.igang); await s.waitForTimeout(300); assert.equal((await lage(s)).tid, l.tid); await dolj(false); await s.waitForTimeout(200); assert.ok((await lage(s)).tid > l.tid);
    // lodräta svep lämnas i fred och pausar inte
    await s.evaluate(() => { window.stoppat = 0; document.addEventListener('touchmove', (e) => { stoppat += e.defaultPrevented ? 1 : 0; }); });
    const cdp = await s.context().newCDPSession(s), r = await s.locator('.film-bild').boundingBox(), x = r.x + r.width / 2;
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y: r.y + 60 }] }); for (let i = 1; i < 8; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: r.y + 60 + i * 20 }] }); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    assert.equal(await s.evaluate(() => stoppat), 0); assert.ok((await lage(s)).spelar, 'svepet ska inte pausa');
    // slutet
    for (let i = 0; i < 8; i++) await s.tap('[data-gor=nasta]'); // det åttonde går till slutet
    assert.ok(await s.locator('[data-gor=klar]').isVisible()); assert.ok(!(await lage(s)).igang);
    await s.tap('[data-gor=klar]'); assert.equal(await s.evaluate(() => window.klar), 1);
    await s.tap('[data-gor=om]'); l = await lage(s); assert.ok(l.spelar && l.scen === 0); assert.ok(await s.locator('[data-gor=klar]').isHidden());
    // städning, både med funktionen och om rutan bara försvinner
    await s.evaluate(() => { film(); film(); }); await s.waitForTimeout(100);
    let n = await s.evaluate(() => ({ ...rakna, barn: document.getElementById('arkInnehall').childElementCount })); await s.waitForTimeout(300);
    assert.deepEqual([n.lyss, n.barn, await s.evaluate(() => rakna.raf)], [0, 0, n.raf]);
    await s.evaluate(() => { starta(); }); await s.waitForTimeout(300); await s.evaluate(() => document.getElementById('arkInnehall').replaceChildren()); await s.waitForTimeout(150);
    n = await s.evaluate(() => ({ ...rakna })); await s.waitForTimeout(300); assert.deepEqual(await s.evaluate(() => ({ ...rakna })), { raf: n.raf, lyss: 0 });
    await s.context().close();

    const lugn = await ny(390, 844, { reducedMotion: 'reduce' }); // minskad rörelse: stillbilder
    for (let i = 0; i < F.SCENER.length; i++) {
      l = await lage(lugn); assert.deepEqual([l.scen, l.spelar, l.igang], [i, false, false]); assert.ok(await lugn.locator('[data-gor=spela]').isHidden());
      if (i < F.SCENER.length - 1) await lugn.tap('[data-gor=nasta]');
    }
    assert.ok(await lugn.locator('[data-gor=klar]').isVisible()); await lugn.tap('[data-gor=bak]'); assert.equal((await lage(lugn)).scen, F.SCENER.length - 2);
    assert.deepEqual(fel, []); console.log('film ok');
  } finally { await b.close(); server.close(); }
})().catch((e) => { console.error(e); process.exit(1); });
