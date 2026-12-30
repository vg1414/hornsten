// Tre spelare: den delade färgen märks ut varje gång. Kör: node test/delad.test.cjs <port> <bildmapp>
const assert = require('assert/strict'), { chromium } = require(require('os').homedir() + '/.local/lib/pw/node_modules/playwright-core');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/chromium' }), s = await (await b.newContext({ reducedMotion: 'reduce', viewport: { width: 360, height: 640 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true })).newPage(), fel = [];
  s.on('pageerror', (e) => fel.push(e.stack)); await s.goto(`http://localhost:${process.argv[2]}/`); await s.tap('#tillLokal'); await s.locator('.typ').nth(2).tap(); await s.tap('#startaLokal');
  const lagg = async () => { await s.locator('#hylla button:not(.nej)').first().dispatchEvent('click'); await s.tap('#lagg'); await s.waitForTimeout(120); }, status = () => s.locator('#status').textContent();
  for (let varv = 0; varv < 2; varv++) {
    for (let i = 0; i < 3; i++) { assert.doesNotMatch(await status(), /delad/); assert.equal(await s.locator('#spel.delar').count(), 0); await lagg(); }
    assert.match(await status(), /delad färg, räknas inte/); assert.equal(await s.locator('#lagg').textContent(), 'Lägg delad'); assert.match(await s.locator('#banderoll').textContent(), /ger inga poäng/); await s.waitForTimeout(200); await s.screenshot({ path: `${process.argv[3]}/delad-${varv}.png` });
    assert.ok(await s.evaluate(() => { const l = document.querySelector('.lapp.delad'); return l.scrollWidth <= l.clientWidth && l.offsetHeight === document.querySelector('.lapp').offsetHeight && l.offsetHeight < 56 && document.getElementById('status').scrollWidth <= document.getElementById('status').clientWidth; }), 'får plats'); await lagg();
  }
  // Tryck på namn: spelarens egna kvarvarande bitar
  const antal = () => s.locator('.kvarbitar canvas').count(), stang = async () => { await s.touchscreen.tap(180, 5); assert.ok(await s.locator('#ark').isHidden()); };
  await s.locator('.lapp').nth(1).tap(); assert.equal(await s.locator('.kvar h3').textContent(), 'Spelare 2'); assert.equal(await antal(), 19); assert.match(await s.locator('.kvarrad').textContent(), /19 bitar kvar, 79 rutor/); await stang();
  await s.locator('.lapp.delad').tap(); assert.equal(await s.locator('.kvar h3').textContent(), 'Den delade färgen'); await stang();
  await s.tap('#tillLobby'); await s.tap('#tillLokal'); await s.locator('.typ').nth(2).tap(); await s.locator('.typ').nth(2).tap(); await s.locator('.typ').nth(2).tap(); await s.locator('.typ').nth(2).tap(); await s.tap('#startaLokal'); await lagg(); await s.locator('.lapp').nth(2).tap(); // två spelare: båda färgerna
  assert.equal(await s.locator('.kvar h3').textContent(), 'Spelare 1'); assert.equal(await antal(), 41); assert.equal((await s.locator('.kvarbitar .antal').allTextContents()).join(), '5,4,1–3,5,4,1–3'); await s.waitForTimeout(400); await s.screenshot({ path: `${process.argv[3]}/kvar.png` });
  assert.ok(await s.evaluate(() => { const a = document.getElementById('ark'); return a.scrollWidth <= a.clientWidth; })); await stang();
  assert.deepEqual(fel, []); await b.close(); console.log('Delad färg tydlig');
})().catch((e) => { console.error(String(e).slice(0, 500)); process.exit(1); });
