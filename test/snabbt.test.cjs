// Snabbt spel: valet, brädet, hyllan, listan och utmaningen. Kör: node test/snabbt.test.cjs <port> <bildmapp>
const assert = require('assert/strict'), { chromium } = require(require('os').homedir() + '/.local/lib/pw/node_modules/playwright-core');
const [, , port, ut] = process.argv, bas = `http://localhost:${port}/`;
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/chromium' }), fel = [];
  const c = await b.newContext({ reducedMotion: 'reduce', viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  await c.addInitScript(() => { for (const f of ['getItem', 'setItem', 'removeItem']) { const g = Storage.prototype[f]; Storage.prototype[f] = function (k, ...r) { return g.call(String(k).startsWith('hs-') ? sessionStorage : this, k, ...r); }; } localStorage.setItem('hs-notistips', 'true'); window.delat = []; navigator.share = async (d) => { window.delat.push(d); }; });
  const ny = async (u = '') => { const s = await c.newPage(); s.on('pageerror', (e) => fel.push(e.stack)); await s.goto(bas + u); return s; };
  const lagg = async (s) => { await s.locator('#hylla button:not(.nej)').first().dispatchEvent('click'); await s.tap('#lagg'); await s.waitForTimeout(60); }, bild = async (s, n) => { await s.waitForTimeout(300); await s.screenshot({ path: `${ut}/${n}.png` }); };
  const bitar = (s) => s.locator('#hylla button').count(), valj = (s, vy, typ) => s.tap(`#${vy} .speltyp button:text("${typ}")`);

  // Samma mobil: hela partiet till slut, revansch är också snabb
  const s = await ny(); await s.tap('#tillLokal'); await valj(s, 'lokal', 'Snabbt'); await bild(s, 'snabbt-lokal'); await s.tap('#startaLokal'); assert.equal(await bitar(s), 11);
  let drag = 0; while ((await s.locator('#lagg').textContent()) === 'Lägg') { await lagg(s); if (++drag === 9) { await s.locator('#hylla button:not(.nej)').first().dispatchEvent('click'); await bild(s, 'snabbt-390'); await s.tap('#avbryt'); await s.setViewportSize({ width: 360, height: 640 }); await bild(s, 'snabbt-360'); await s.setViewportSize({ width: 1280, height: 800 }); await bild(s, 'snabbt-1280'); await s.setViewportSize({ width: 390, height: 844 }); } assert.ok(drag < 60); }
  console.log('drag', drag); await s.locator('#ark h3').waitFor(); await s.tap('#ark .knapp.ljus'); assert.equal(await bitar(s), 11);
  // Sparas och läses in igen som snabbt, även bredvid ett vanligt med lika många drag
  await lagg(s); await lagg(s); await s.tap('#tillLobby'); assert.equal(await s.locator('.parti .typen').textContent(), 'Samma mobil, snabbt'); await s.tap('#tillLokal'); await valj(s, 'lokal', 'Vanligt'); await s.tap('#startaLokal'); assert.equal(await bitar(s), 21); await lagg(s); await lagg(s); await s.tap('#tillLobby');
  await s.tap('.parti:has-text("Snabbt") .oppna'); assert.equal(await bitar(s), 11); await s.tap('#tillLobby'); await s.tap('.parti:not(:has-text("Snabbt")) .oppna'); assert.equal(await bitar(s), 21, 'hyllan byter parti'); await s.reload(); await s.tap('.parti:has-text("Snabbt") .oppna'); assert.equal(await bitar(s), 11);

  // Utmaning
  const d = await ny('?testnat'); await d.tap('#tillNat'); await d.fill('#namn', 'David'); await valj(d, 'nat', 'Snabbt'); await bild(d, 'snabbt-nat'); await d.tap('#utmana'); await d.waitForFunction(() => window.delat.length); assert.ok(await d.locator('#lobbyTyp:has-text("Snabbt spel")').isVisible());
  const url = (await d.evaluate(() => window.delat[0].url)).split('/').pop(), k = await ny(url); await k.locator('#utmanadVilka:has-text("Snabbt spel")').waitFor(); await k.fill('#utmanadNamn', 'Kim'); await k.tap('#anta'); await d.bringToFront(); await d.locator('#hylla button').first().waitFor(); assert.equal(await bitar(d), 11); await k.bringToFront(); await k.locator('#hylla button').first().waitFor(); assert.equal(await bitar(k), 11);
  await d.bringToFront(); await lagg(d); await k.bringToFront(); await k.locator('#status:has-text("Din tur")').waitFor(); await lagg(k); await k.reload(); await k.locator('#hylla button').first().waitFor(); assert.equal(await bitar(k), 11);
  // Vanligt rum där man bjuder in med kod
  const r = await ny('?testnat'); await r.tap('#tillNat'); await r.fill('#namn', 'Rut'); await valj(r, 'nat', 'Snabbt'); await r.tap('#skapaRum'); await r.locator('#lobbyTyp:has-text("Snabbt spel")').waitFor(); await r.locator('text=Lägg till dator').first().tap(); await r.locator('#startaNat:enabled').tap(); await r.locator('#hylla button').first().waitFor(); assert.equal(await bitar(r), 11); await lagg(r); await r.locator('#lappar .lapp:nth-child(3).tur').waitFor({ timeout: 8000 }); // datorn lägger rätt
  assert.deepEqual(fel, []); await b.close(); console.log('Snabbt spel fungerar');
})().catch((e) => { console.error(String(e.stack).slice(0, 700)); process.exit(1); });
