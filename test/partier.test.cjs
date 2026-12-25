// Provar "Dina partier" mot låtsasservern. Kör: node test/partier.test.cjs <port> <bildmapp>
const assert = require('assert/strict'), { chromium } = require(require('os').homedir() + '/.local/lib/pw/node_modules/playwright-core');
const [, , port, ut] = process.argv, bas = `http://localhost:${port}/`;
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/chromium' }), fel = [];
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  // Flikarna är olika personer: spelets eget minne läggs per flik, bara låtsasserverns rum delas.
  await c.addInitScript(() => { for (const f of ['getItem', 'setItem', 'removeItem']) { const g = Storage.prototype[f]; Storage.prototype[f] = function (k, ...r) { return g.call(String(k).startsWith('hs-') ? sessionStorage : this, k, ...r); }; } });
  const ny = async (u = '?testnat') => { const s = await c.newPage(); s.on('pageerror', (e) => fel.push(e.stack)); await s.goto(bas + u); return s; };
  const skapa = async (s, namn) => { await s.bringToFront(); await s.tap('#tillNat'); await s.fill('#namn', namn); await s.tap('#skapaRum'); await s.locator('#lobbyLista .plats').first().waitFor(); return s.locator('#visaKod').textContent(); };
  const med = async (s, namn, kod) => { await s.bringToFront(); await s.tap('#tillNat'); await s.fill('#namn', namn); await s.fill('#kod', kod); await s.tap('#gaMed'); await s.locator('#lobby').waitFor(); };
  const lagg = async (s) => { await s.bringToFront(); await s.locator('#hylla button:not(.nej)').first().tap(); await s.locator('#lagg').tap(); await s.waitForTimeout(250); };
  const hem = async (s) => { await s.bringToFront(); await s.tap('[data-ark=meny]'); await s.tap('#lamna'); await s.waitForTimeout(250); };
  const rader = (s) => s.$$eval('.parti', (r) => r.map((e) => [e.querySelector('.n').textContent, e.querySelector('.lage').textContent, e.querySelector('.poang').textContent, e.classList.contains('min')]));

  const a = await ny(), k = await ny(), e = await ny();
  const r1 = await skapa(a, 'Anna'); await a.tap('#lamnaLobby'); await a.waitForTimeout(200);
  assert.deepEqual(await rader(a), [[`Rum ${r1}`, 'Väntar på spelare', '', false]]);
  await med(k, 'Kim', r1); await a.bringToFront(); await a.waitForTimeout(200);
  assert.deepEqual(await rader(a), [['Kim', 'Redo att starta', '', false]], 'listan följer med live');
  await a.tap('.oppna'); await a.tap('#startaNat'); await a.locator('#hylla button').first().waitFor(); await lagg(a); await hem(a);
  let r = await rader(a); console.log(r); assert.equal(r[0][1], 'Kims tur'); assert.match(r[0][2], /^−17\d \/ −178$/);
  await lagg(k); await a.bringToFront(); await a.waitForTimeout(250); r = await rader(a); console.log(r); assert.equal(r[0][1], 'Din tur'); assert.ok(r[0][3]);
  await hem(k); r = await rader(k); assert.equal(r[0][0], 'Anna'); assert.equal(r[0][1], 'Annas tur');
  // Andra partiet samtidigt, fyra spelare med långa namn
  const r2 = await skapa(e, 'Alexander Joha'); await med(k, 'Kim', r2); await med(a, 'Anna', r2);
  await e.bringToFront(); await e.locator('text=Lägg till dator').first().tap(); await e.waitForTimeout(200); await e.tap('#startaNat'); await e.waitForTimeout(400); await a.waitForTimeout(200); await hem(a);
  r = await rader(a); console.log(r); assert.equal(r.length, 2); assert.equal(r[0][0], 'Kim'); assert.match(r[1][0], /Alexander Joha, Kim, Lätt dator/); assert.equal((r[1][2].match(/−89/g) || []).length, 4);
  // Rätt parti öppnas, och tillbaka
  await a.tap('.parti:nth-child(2) .oppna'); assert.match(await a.locator('#lappar').textContent(), /Alexander/); await hem(a);
  await a.tap('.parti:nth-child(1) .oppna'); assert.doesNotMatch(await a.locator('#lappar').textContent(), /Alexander/); assert.equal(await a.locator('#hylla button').count() > 0, true); await hem(a);
  // Två partier på samma mobil sparas var för sig
  for (let i = 0; i < 2; i++) { await a.tap('#tillLokal'); if (i) await a.locator('.typ').nth(1).tap(); await a.tap('#startaLokal'); await lagg(a); if (!i) await lagg(a); else await a.waitForTimeout(1200); await hem(a); }
  r = await rader(a); console.log(r); assert.equal(r.length, 4); assert.equal(r.filter((x) => /^Samma mobil/.test(x[0])).length, 2);
  for (const [w, h] of [[390, 844], [375, 667], [360, 640], [1280, 800]]) {
    await a.setViewportSize({ width: w, height: h }); await a.waitForTimeout(1700); await a.screenshot({ path: `${ut}/partier-${w}.png`, fullPage: true });
    const m = await a.evaluate(() => [document.documentElement.scrollWidth - innerWidth, ...[...document.querySelectorAll('.parti')].map((p) => p.querySelector('.poang').getBoundingClientRect().right - p.querySelector('.ikon').getBoundingClientRect().left)]);
    assert.ok(m.every((x) => x <= 0.5), w + ' spill ' + m);
  }
  await a.setViewportSize({ width: 390, height: 844 });
  await a.tap('.parti:has-text("Alexander") .ikon'); await a.waitForTimeout(500); await a.screenshot({ path: `${ut}/tabort.png` }); await a.tap('#ark .knapp:has-text("Avbryt")'); assert.equal((await rader(a)).length, 4);
  await a.tap('.parti:has-text("Alexander") .ikon'); await a.tap('#ark .knapp.ljus'); assert.equal((await rader(a)).length, 3);
  await a.reload(); await a.waitForTimeout(500); assert.equal((await rader(a)).length, 3, 'borttaget kommer inte tillbaka');
  await a.tap('.parti:has-text("Samma mobil") .ikon'); await a.tap('#ark .knapp.ljus'); assert.equal((await rader(a)).length, 2);
  // Rummet raderas av städningen: raden försvinner
  const r3 = await skapa(a, 'Anna'); await a.tap('#lamnaLobby'); await a.waitForTimeout(200); assert.equal((await rader(a)).length, 3);
  await a.evaluate((x) => localStorage.removeItem('rum' + x), r3); await a.reload(); await a.waitForTimeout(500); assert.equal((await rader(a)).length, 2);
  // Annan enhet blir samma spelare
  await a.tap('#tillNat'); await a.tap('#tillEnhet'); await a.tap('#nyFlytt'); await a.locator('#flyttRuta').waitFor(); const kod = await a.locator('#flyttVisad').textContent(); await a.waitForTimeout(400); await a.screenshot({ path: `${ut}/enhet.png` });
  const z = await ny(); await z.tap('#tillNat'); await z.tap('#tillEnhet'); await z.fill('#flyttKod', 'QQQQQQQQ'); await z.tap('#hamtaFlytt'); await z.waitForTimeout(200); assert.match(await z.locator('#enhetInfo').textContent(), /stämmer inte/);
  await z.fill('#flyttKod', kod.toLowerCase()); await z.tap('#hamtaFlytt'); await z.locator('.parti').first().waitFor(); await z.waitForTimeout(300);
  r = await rader(z); console.log('andra enheten', r); assert.deepEqual(r.map((x) => x[0]), ['Kim']); await z.tap('.oppna'); assert.match(await z.locator('#status').textContent(), /^Din tur/);
  // Sparat från den äldre versionen, och många partier
  const g = await ny('?tom'); await g.evaluate(() => { localStorage.setItem('hs-parti', JSON.stringify({ deltagare: [{ namn: 'Bo' }, { namn: 'Li' }], drag: [] })); }); await g.reload(); await g.tap('.oppna'); assert.equal(await g.locator('#hylla button').count(), 21); await lagg(g); await hem(g);
  assert.equal((await rader(g)).length, 1); await g.evaluate(() => { const p = JSON.parse(localStorage.getItem('hs-partier'))[0]; localStorage.setItem('hs-partier', JSON.stringify([1, 2, 3, 4, 5, 6].map((id) => ({ ...p, id })))); }); await g.reload();
  assert.equal((await rader(g)).length, 3); await g.tap('text=Visa alla 6 st'); assert.equal((await rader(g)).length, 6);
  console.log('fel:', fel); assert.equal(fel.length, 0); await b.close(); console.log('Partilistan klar');
})().catch((e) => { console.error(e); process.exit(1); });
