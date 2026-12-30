// Öppnar spelet en enda gång med nät, stänger av nätet och spelar mot datorn. Kör: node test/offline.test.cjs <port>
const assert = require('assert/strict'), { chromium } = require(require('os').homedir() + '/.local/lib/pw/node_modules/playwright-core');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/chromium' }), c = await b.newContext({ reducedMotion: 'reduce', viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const url = `http://localhost:${process.argv[2]}/`, s = await c.newPage();
  await s.goto(url); await s.evaluate(() => navigator.serviceWorker.ready); await s.waitForTimeout(1500); await s.close();
  await c.setOffline(true);
  const o = await c.newPage(); await o.goto(url); await o.tap('#tillLokal'); await o.locator('.typ').nth(1).tap(); await o.tap('#startaLokal');
  for (let i = 0; i < 4; i++) { await o.locator('#status:has-text("Din tur")').waitFor({ timeout: 8000 }); await o.locator('#hylla button:not(.nej)').first().dispatchEvent('click'); await o.locator('#lagg').tap(); await o.waitForTimeout(200); }
  await o.reload(); await o.tap('#partiLista .oppna'); assert.ok(await o.locator('#hylla button').count() > 0);
  await o.goto(url); await o.tap('#tillNat'); await o.fill('#namn', 'Kim'); await o.tap('#skapaRum'); await o.waitForTimeout(3000); console.log('var sin mobil utan nät:', await o.locator('#natInfo').textContent());
  await b.close(); console.log('Offline fungerar');
})().catch((e) => { console.error(String(e).slice(0, 400)); process.exit(1); });
