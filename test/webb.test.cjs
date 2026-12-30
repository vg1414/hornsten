// Spelar appen på riktigt i Chromium. Kör: node test/webb.test.cjs <port> <bildmapp> [390|375|360|nat|dator]
const os = require('os'), assert = require('assert/strict');
const { chromium } = require(os.homedir() + '/.local/lib/pw/node_modules/playwright-core');
const [, , port, ut, del] = process.argv, bas = `http://localhost:${port}/`;
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/chromium' });
  const fel = [], ny = async (ctx, u = '') => { const s = await ctx.newPage(); s.on('pageerror', (e) => fel.push(e.stack)); s.on('console', (m) => m.type() === 'error' && fel.push(m.text())); await s.goto(bas + u); return s; };
  const mobil = async (w, h, lugn) => { const c = await b.newContext({ reducedMotion: lugn ? 'reduce' : 'no-preference', viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }); await c.addInitScript(() => localStorage.setItem('hs-notistips', 'true')); return c; };
  const bild = (s, n) => s.screenshot({ path: `${ut}/${n}.png` });
  const passar = async (s, n) => { const o = await s.evaluate(() => [document.documentElement.scrollWidth - innerWidth, document.documentElement.scrollHeight - innerHeight]); assert.ok(o[0] <= 0, n + ' sidled ' + o); return o; };
  const lagg = async (s) => { // tryck på första möjliga biten och lägg den
    await s.locator('#hylla button:not(.nej)').first().dispatchEvent('click'); await s.locator('#lagg').tap();
  };
  const antal = (s) => s.evaluate(() => JSON.parse(localStorage['hs-partier'] || '[]')[0]?.drag.length ?? 0);

  for (const [w, h] of [[390, 844], [375, 667], [360, 640]].filter(([w]) => !del || del === String(w))) {
    const ctx = await mobil(w, h), s = await ny(ctx); await s.waitForTimeout(1600);
    console.log(w, 'start spill', await passar(s, 'start')); await bild(s, `start-${w}`);
    await s.tap('#start [data-ark=regler]'); await s.waitForTimeout(500); await bild(s, `regler-${w}`);
    await s.touchscreen.tap(w / 2, 8); assert.ok(await s.locator('#ark').isHidden());
    await s.tap('#start [data-ark=regler]'); await s.tap('#filmKnapp'); await s.locator('#ark canvas').first().waitFor(); await s.waitForTimeout(900); await passar(s, 'film'); await bild(s, `film-${w}`); await s.touchscreen.tap(w / 2, 8); assert.ok(await s.locator('#ark').isHidden());
    await s.tap('#tillLokal'); await bild(s, `lokal-${w}`);
    await s.tap('#startaLokal'); await s.waitForTimeout(300);
    console.log(w, 'spel spill', await passar(s, 'spel'), 'bräde', await s.evaluate(() => document.getElementById('brade').clientWidth));
    // dra en bit från hyllan till brädet med fingret
    const cdp = await ctx.newCDPSession(s), k = await s.locator('#hylla button:not(.nej)').first().boundingBox(), br = await s.locator('#brade').boundingBox();
    const pek = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
    const x0 = k.x + k.width / 2, y0 = k.y + k.height / 2;
    await pek('touchStart', x0, y0); for (let i = 1; i <= 12; i++) await pek('touchMove', x0 + (br.x + 30 - x0) * i / 12, y0 + (br.y + 100 - y0) * i / 12);
    await bild(s, `drar-${w}`); await pek('touchEnd');
    assert.ok(await s.locator('#rotera').isEnabled(), 'biten ska ligga på brädet efter drag');
    await s.tap('#rotera'); await s.tap('#vand'); await s.tap('#avbryt');
    for (let i = 0; i < 26; i++) { await lagg(s); await s.waitForTimeout(30); }
    assert.equal(await antal(s), 26); await s.waitForTimeout(600);
    await s.locator('#hylla button:not(.nej)').first().dispatchEvent('click'); await bild(s, `spel-${w}`);
    if (w === 390) { // ladda om och fortsätt, spela klart
      await s.reload(); await s.tap('#partiLista .oppna'); assert.equal(await antal(s), 26);
      for (let i = 0; i < 80 && (await s.locator('#lagg').textContent()) === 'Lägg'; i++) { await lagg(s); await s.waitForTimeout(20); }
      await s.waitForTimeout(1900); await bild(s, 'slut-390'); assert.match(await s.locator('#ark h3').textContent(), /vann|seger/);
      await s.locator('#ark .knapp').first().tap(); assert.equal(await s.locator('#hylla button').count(), 21);
      for (let i = 0; i < 90 && (await s.locator('#lagg').textContent()) === 'Lägg'; i++) { await lagg(s); await s.waitForTimeout(20); }
      await s.waitForTimeout(1500); await s.tap('#ark >> text=Till startsidan'); assert.ok(await s.locator('#start').isVisible() && await s.locator('#ark').isHidden() && await s.locator('#partier').isHidden());
    }
    await ctx.close();
  }

  if (!del || del === 'nat') { // var sin mobil: tre personer + en dator, mot låtsasservern
    const ctx = await mobil(390, 844, true), sidor = [];
    const a = await ny(ctx, '?testnat'); await a.tap('#tillNat'); await a.fill('#namn', 'Anna'); await a.tap('#skapaRum');
    await a.locator('#lobbyLista .plats').first().waitFor(); const kod = await a.locator('#visaKod').textContent(); sidor.push(a);
    for (const n of ['Bosse', 'Cim']) { const s = await ny(ctx, '?testnat'); await s.tap('#tillNat'); await s.fill('#namn', n); await s.fill('#kod', kod.toLowerCase()); await s.tap('#gaMed'); await s.locator('#lobbyLista .plats').first().waitFor(); sidor.push(s); }
    await a.locator('text=Lägg till dator').first().tap(); await a.waitForTimeout(200); await bild(a, 'lobby');
    const d = await ny(ctx, '?testnat'); await d.tap('#tillNat'); await d.fill('#namn', 'Dan'); await d.fill('#kod', kod); await d.tap('#gaMed');
    await d.waitForTimeout(200); assert.match(await d.locator('#natInfo').textContent(), /fullt/); await d.close();
    await a.tap('#startaNat'); await a.waitForTimeout(400);
    const lage = () => a.evaluate((k) => { const r = JSON.parse(localStorage['rum' + k]); return Object.values(r.drag?.[r.spel.omgang] || {}); }, kod);
    let omladdad = false;
    for (let v = 0; v < 900; v++) {
      if ((await a.locator('#lagg').textContent()) !== 'Lägg') break;
      let spelade = false;
      for (const s of sidor) if (/^Din tur/.test(await s.locator('#status').textContent())) {
        const f = (await lage()).length; await s.bringToFront(); await lagg(s); spelade = true;
        for (let i = 0; i < 40 && (await lage()).length === f; i++) await s.waitForTimeout(25);
        assert.ok((await lage()).length > f, 'draget sparades'); await s.waitForTimeout(80); break; // låt fliken rita draget innan turen läses igen
      }
      if (!omladdad && (await lage()).length > 14) { omladdad = true; await sidor[1].reload(); await sidor[1].locator('#hylla button').first().waitFor(); }
      if (!spelade) { await a.bringToFront(); await a.waitForTimeout(100); }
    }
    await a.waitForTimeout(1700);
    for (const s of sidor) console.log(await s.locator('#status').textContent(), '|', await s.locator('#notis').textContent());
    const t = []; for (const s of sidor) t.push(await s.locator('#lappar').textContent());
    console.log('nätparti', (await lage()).length, 'drag', t[0]); assert.equal(new Set(t).size, 1); assert.match(await a.locator('#lagg').textContent(), /resultat/);
    await a.bringToFront(); await a.locator('#ark .knapp.ljus').tap(); await a.waitForTimeout(400);
    assert.equal(await sidor[1].locator('#hylla button').count(), 21);
    await a.tap('[data-ark=meny]'); await a.tap('#lamna'); assert.ok(await a.locator('#start').isVisible() && await a.locator('#partiLista .parti').count() === 1); await ctx.close();
  }
  if (!del || del === 'dator') { const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 }), s = await ny(ctx); await s.click('#tillLokal');
    await s.locator('.typ').nth(1).click(); await s.click('#startaLokal');
    for (let i = 0; i < 7; i++) { await s.locator('#status:has-text("Din tur")').waitFor(); await s.locator('#hylla button:not(.nej)').first().dispatchEvent('click'); await s.keyboard.press('Enter'); await s.waitForTimeout(200); }
    await s.locator('#status:has-text("Din tur")').waitFor(); await s.waitForTimeout(500); await passar(s, 'dator'); await bild(s, 'dator'); }
  await b.close();
  const riktiga = fel.filter((f) => !/404/.test(f)); console.log('fel:', riktiga); assert.equal(riktiga.length, 0); console.log('Allt klart');
})().catch((e) => { console.error(e); process.exit(1); });
