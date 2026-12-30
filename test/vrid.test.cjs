// Vrider, vänder och drar bitar med pekhändelser. Kör: node test/vrid.test.cjs <port> <bildmapp>
const assert = require('assert/strict'), { chromium } = require(require('os').homedir() + '/.local/lib/pw/node_modules/playwright-core');
const [, , port, ut] = process.argv, bas = `http://localhost:${port}/`;
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/chromium' }), fel = [];
  const R = await import('../js/regler.js'), form = (bit, lage) => String(R.BITAR[bit].lagen[lage]);
  const varv = (l, n) => (l & 4) | ((l + n + 8) & 3), vand = (l) => ((l ^ 4) & 4) | ((4 - (l & 3)) & 3);
  for (const [width, height, snabbt, reducedMotion] of [[375, 667, false, 'no-preference'], [360, 740, true, 'no-preference'], [390, 844, false, 'reduce']]) {
    const c = await b.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true, reducedMotion }), s = await c.newPage(), hit = (t) => `${t} (${width}${snabbt ? ' snabbt' : ''})`;
    s.on('pageerror', (e) => fel.push(e.stack));
    await s.addInitScript((v) => { localStorage.setItem('hs-snabbt', v); }, String(snabbt)); await s.goto(bas); await s.tap('#tillLokal'); await s.tap('#startaLokal'); await s.waitForTimeout(1500); // banderollen
    const d = await c.newCDPSession(s), skicka = (type, p) => d.send('Input.dispatchTouchEvent', { type, touchPoints: p.map(([x, y], id) => ({ x, y, id })) });
    const lage = () => s.evaluate(async () => {
      const S = await import('/js/spelplan.js'), q = document.querySelector('#lager').getBoundingClientRect();
      return { vald: S.vald, dra: S.dra && { lage: S.dra.lage, mal: S.dra.mal }, ruta: S.ruta, b: [q.left + 4, q.top + 4], syn: !!S.syn, drag: S.p.drag.length, hylla: Object.fromEntries([...document.querySelectorAll('#hylla button')].map((k) => { const r = k.getBoundingClientRect(); return [k.dataset.bit, { lage: +k.dataset.lage, x: r.x + r.width / 2, y: r.y + r.height / 2, h: r.height, t: k.firstChild.style.transform }]; })) };
    });
    const lugn = async () => { for (let i = 0, t; ; i++) { t = await lage(); if (!t.syn) return t; assert.ok(i < 60, hit('biten stannar aldrig')); await s.waitForTimeout(50); } };
    const vila = () => s.waitForTimeout(300); // längre än klickspärren
    const par = (x, y, r, g) => [[x - r * Math.cos(g), y - r * Math.sin(g)], [x + r * Math.cos(g), y + r * Math.sin(g)]], GR = Math.PI / 180;
    async function vrid(x, y, r, fran, till) {
      const p0 = par(x, y, r, fran * GR); await skicka('touchStart', [p0[0]]); await skicka('touchStart', p0);
      for (let k = 1; k <= 8; k++) await skicka('touchMove', par(x, y, r, (fran + (till - fran) * k / 8) * GR));
      await skicka('touchEnd', []); await vila(); return lugn();
    }
    const mitten = (t) => { const f = R.BITAR[t.vald.bit].lagen[t.vald.lage], m = (i) => (Math.max(...f.map((q) => q[i])) + 1) / 2; return [t.b[0] + (t.vald.x + m(0)) * t.ruta, t.b[1] + (t.vald.y + m(1)) * t.ruta]; };
    const paBiten = (t) => { const [x, y] = R.cellerFor(t.vald)[0]; return [t.b[0] + (x + 0.5) * t.ruta, t.b[1] + (y + 0.5) * t.ruta]; };
    const BIT = 11, GRANNE = 8; // finns i båda spelen, och BIT ligger mitt i hyllan och ser olika ut i alla lägen
    let t = await lage(); const radhojd = t.hylla[BIT].h, start = t.hylla;

    // I hyllan: medsols, motsols, ett halvt varv, en för liten vridning och ett brett grepp med fingrarna i grannfacken.
    for (const [r, fran, till, n] of [[22, 0, 80, 1], [22, 20, -60, -1], [30, 0, 180, 2], [30, 90, 100, 0], [60, 0, 85, 1]]) {
      const f = await lage(), q = f.hylla[BIT]; t = await vrid(q.x, q.y, r, fran, till);
      assert.equal(form(BIT, t.hylla[BIT].lage), form(BIT, varv(q.lage, n)), hit(`hyllan ${fran} till ${till}`)); assert.equal(t.hylla[BIT].t, '', hit('ligger rakt efteråt'));
      for (const g in t.hylla) if (+g !== BIT) assert.equal(t.hylla[g].lage, start[g].lage, hit('grannen får inte vridas'));
      assert.equal(t.vald, null, hit('greppet är inget tryck')); assert.equal(t.hylla[BIT].h, radhojd, hit('hyllan ändrar inte höjd'));
    }
    // Raka biten på högkant får plats utan att hyllan hoppar
    if (!snabbt) { const q = t.hylla[9]; t = await vrid(q.x, q.y, 22, 0, 90); assert.equal(t.hylla[9].h, radhojd); assert.ok(await s.evaluate(() => { const k = document.querySelector('#hylla button[data-bit="9"]'), a = k.getBoundingClientRect(), e = k.firstChild.getBoundingClientRect(); return e.height - 8 <= a.height + 1 && Math.abs(e.y + e.height / 2 - a.y - a.height / 2) < 1; }), hit('får plats i facket')); }
    // Håll inne vänder, och när man släpper händer inget mer
    const hall = async (x, y, ms = 520) => { await skicka('touchStart', [[x, y]]); await s.waitForTimeout(ms); await skicka('touchEnd', []); await vila(); return lugn(); };
    { const q = t.hylla[BIT]; t = await hall(q.x, q.y); assert.equal(form(BIT, t.hylla[BIT].lage), form(BIT, vand(q.lage)), hit('håll inne vänder')); assert.equal(t.vald, null); }
    if (ut) await s.screenshot({ path: `${ut}/vrid-hylla-${width}.png` });
    // Tryck i hyllan roterar biten där den ligger, fyra tryck ger samma läge
    for (let i = 0; i < 4; i++) { const q = t.hylla[BIT]; await s.touchscreen.tap(q.x, q.y); t = await lugn(); assert.equal(form(BIT, t.hylla[BIT].lage), form(BIT, varv(q.lage, 1)), hit('tryck i hyllan roterar')); assert.equal(t.vald, null, hit('trycket ställer inte ut biten')); }
    // Tangentbordet ställer biten på brädet, vriden som i hyllan
    for (let i = 0; !R.BITAR[BIT].lagen[t.hylla[BIT].lage].some((q) => q[0] + q[1] === 0); i++) { assert.ok(i < 3); const q = t.hylla[BIT]; t = await vrid(q.x, q.y, 22, 0, 90); } // den första biten måste täcka hörnet
    { const q = t.hylla[BIT]; await s.locator(`#hylla button[data-bit="${BIT}"]`).dispatchEvent('click'); t = await lugn(); assert.equal(t.vald.bit, BIT); assert.equal(form(BIT, t.vald.lage), form(BIT, q.lage), hit('samma läge på brädet')); }

    // Flytta biten till mitten, så att den har plats runt om
    const flytta = async (x, y) => { t = await lage(); const m = mitten(t), p0 = paBiten(t), dx = x - m[0], dy = y - m[1]; await skicka('touchStart', [p0]); for (const k of [0.1, 0.5, 1]) await skicka('touchMove', [[p0[0] + dx * k, p0[1] + dy * k]]); await skicka('touchEnd', []); await vila(); return lugn(); };
    const n = snabbt ? 14 : 20, centrum = [t.b[0] + n / 2 * t.ruta, t.b[1] + n / 2 * t.ruta], fore = t.vald.lage; t = await flytta(...centrum);
    assert.equal(t.vald.lage, fore, hit('drag ändrar inte läget')); assert.ok(Math.hypot(mitten(t)[0] - centrum[0], mitten(t)[1] - centrum[1]) < t.ruta, hit('biten följer fingret'));
    // Tryck på biten roterar, fyra tryck ger samma plats. Tryck långt bredvid gör inget.
    const foreFyra = t.vald; for (let i = 1; i <= 4; i++) { await s.touchscreen.tap(...paBiten(t)); t = await lugn(); assert.equal(t.vald.lage, varv(foreFyra.lage, i), hit('tryck roterar')); } assert.deepEqual(t.vald, foreFyra, hit('biten vandrar inte'));
    await s.touchscreen.tap(centrum[0], centrum[1] - 5 * t.ruta); assert.deepEqual((await lugn()).vald, foreFyra, hit('tryck bredvid')); t = await hall(centrum[0], centrum[1] - 5 * t.ruta); assert.deepEqual(t.vald, foreFyra, hit('håll inne bredvid'));
    { const l = t.vald.lage; t = await hall(...paBiten(t)); assert.equal(t.vald.lage, vand(l), hit('håll inne vänder på brädet')); }
    // Två fingrar var som helst på brädet
    for (const [r, fran, till, k] of [[50, 0, 85, 1], [40, 30, -150, -2], [60, 90, 95, 0]]) { const f = t.vald, m = mitten(t); t = await vrid(centrum[0], centrum[1] + 20, r, fran, till); assert.equal(t.vald.lage, varv(f.lage, k), hit(`brädet ${fran} till ${till}`)); assert.ok(Math.hypot(mitten(t)[0] - m[0], mitten(t)[1] - m[1]) <= t.ruta * 1.01, hit('ligger kvar')); }
    // Mitt i vridningen följer biten fingrarna
    { const l = t.vald.lage; await skicka('touchStart', [par(...centrum, 50, 0)[0]]); await skicka('touchStart', par(...centrum, 50, 0)); for (const g of [10, 20, 30, 40]) await skicka('touchMove', par(...centrum, 50, g * GR)); await s.waitForTimeout(250);
      const vink = await s.evaluate(async () => (await import('/js/spelplan.js')).syn.vink); assert.ok(Math.abs(vink - 40 * GR) < 0.05, hit(`följer fingrarna: ${vink}`)); if (ut) await s.screenshot({ path: `${ut}/vrid-mitt-${width}.png` });
      await skicka('touchMove', par(...centrum, 50, 5 * GR)); await skicka('touchEnd', []); await vila(); t = await lugn(); assert.equal(t.vald.lage, l, hit('ångrad vridning')); }
    // Andra fingret på en knapp: vrider, men trycker inte på knappen
    { const l = t.vald.lage, k = await s.locator('#avbryt').boundingBox(), kx = k.x + k.width / 2, ky = k.y + k.height / 2, h = [centrum[0], centrum[1]]; await skicka('touchStart', [h]); await skicka('touchStart', [h, [kx, ky]]); for (const x of [30, 80, 140, 200]) await skicka('touchMove', [h, [kx + x, ky]]); await skicka('touchEnd', []); await vila(); t = await lugn(); assert.ok(t.vald, hit('knappen trycktes')); assert.notEqual(t.vald.lage, l); }
    // Knapparna finns kvar
    { const l = t.vald.lage; await s.tap('#rotera'); await s.tap('#vand'); t = await lugn(); assert.equal(t.vald.lage, vand(varv(l, 1)), hit('knapparna')); await s.tap('#avbryt'); assert.equal((await lage()).vald, null); }

    // Medan man drar från hyllan: första fingret håller biten, det andra vrider
    { t = await lage(); const q = t.hylla[GRANNE], y = centrum[1] + 76; await skicka('touchStart', [[q.x, q.y]]); await skicka('touchMove', [[q.x, q.y - 30]]); await skicka('touchMove', [[centrum[0], y]]);
      const h = [centrum[0], y]; await skicka('touchStart', [h, [h[0] + 90, y]]); for (const g of [20, 40, 60, 85]) await skicka('touchMove', [h, [h[0] + 90 * Math.cos(g * GR), y + 90 * Math.sin(g * GR)]]);
      await s.waitForTimeout(200); if (ut) await s.screenshot({ path: `${ut}/vrid-drar-${width}.png` }); t = await lage(); assert.equal(form(GRANNE, t.dra.lage), form(GRANNE, varv(q.lage, 1)), hit('vridning under drag')); assert.equal(t.dra.mal.lage, t.dra.lage, hit('platsen på brädet följer med'));
      await skicka('touchEnd', []); await vila(); t = await lugn(); assert.equal(t.vald.bit, GRANNE); assert.equal(t.vald.lage, varv(q.lage, 1)); assert.ok(Math.hypot(mitten(t)[0] - centrum[0], mitten(t)[1] - centrum[1]) < t.ruta, hit('under det första fingret')); }
    // Ett snabbt drag vänder aldrig, och ett avbrutet grepp lämnar inget efter sig
    { const l = t.vald.lage; t = await flytta(centrum[0] - 40, centrum[1]); assert.equal(t.vald.lage, l); await skicka('touchStart', [paBiten(t)]); await skicka('touchCancel', []); await s.waitForTimeout(500); assert.deepEqual((await lugn()).vald, t.vald, hit('avbrutet')); }
    // Ett finger som vilar bredvid stoppar inte ett tryck i hyllan
    await s.tap('#avbryt'); { const q = (await lage()).hylla[BIT], vilar = [centrum[0], centrum[1]]; await skicka('touchStart', [vilar]); await skicka('touchStart', [vilar, [q.x, q.y]]); await skicka('touchEnd', []); await vila(); t = await lugn(); assert.equal(t.hylla[BIT].lage, q.lage, hit('vilande finger')); }
    // Spela vidare som vanligt
    await s.locator('#hylla button:not(.nej)').first().dispatchEvent('click'); await s.tap('#lagg'); await s.waitForTimeout(900); assert.equal((await lage()).drag, 1, hit('lägga efteråt'));
    { const tal = (v) => s.locator(v).allTextContents().then((l) => l.map(Number)), k = await tal('.lapp b'); assert.deepEqual(await tal('.totalt b'), [k[0] + k[2], k[1] + k[3]], hit('summan av båda färgerna')); assert.ok(k[0] < k[1]); }
    await c.close();
  }
  // På dator: mus, håll inne, R och F, även medan man drar
  const c = await b.newContext({ viewport: { width: 1280, height: 800 } }), s = await c.newPage(); s.on('pageerror', (e) => fel.push(e.stack)); await s.goto(bas); await s.click('#tillLokal'); await s.click('#startaLokal'); await s.waitForTimeout(1500);
  const vald = () => s.evaluate(async () => { const S = await import('/js/spelplan.js'); return S.dra ? S.dra.lage : S.vald?.lage ?? null; }), k = await s.locator('#hylla button[data-bit="13"]').boundingBox(), br = await s.locator('#lager').boundingBox(), mx = br.x + br.width / 2, my = br.y + br.height / 2;
  await s.mouse.move(k.x + k.width / 2, k.y + k.height / 2); await s.mouse.down(); await s.mouse.move(mx, my, { steps: 5 }); const l = await vald(); await s.keyboard.press('r'); assert.equal(await vald(), varv(l, 1), 'R under drag'); await s.keyboard.press('f'); assert.equal(await vald(), vand(varv(l, 1)), 'F under drag'); await s.mouse.up(); await s.waitForTimeout(400);
  const l2 = await vald(); await s.mouse.click(mx, my); await s.waitForTimeout(400); assert.equal(await vald(), varv(l2, 1), 'klick på biten'); await s.mouse.down(); await s.waitForTimeout(500); await s.mouse.up(); assert.equal(await vald(), vand(varv(l2, 1)), 'håll inne med musen');
  if (ut) await s.screenshot({ path: `${ut}/vrid-dator.png` });
  assert.deepEqual(fel, []); await b.close(); console.log('Vridtestet klart');
})().catch((e) => { console.error(String(e.stack).slice(0, 900)); process.exit(1); });
