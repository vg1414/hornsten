// En utmaning för tre mot riktiga Firebase. Kör: node test/utmaning-firebase.test.cjs <port>
const assert = require('assert/strict'), { chromium } = require(require('os').homedir() + '/.local/lib/pw/node_modules/playwright-core');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/chromium' }), fel = [];
  const ny = async (u) => { const c = await b.newContext({ reducedMotion: 'reduce', viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); await c.addInitScript(() => { window.delat = []; navigator.share = async (d) => { window.delat.push(d); }; }); const s = await c.newPage(); s.on('pageerror', (e) => fel.push(e.stack)); await s.goto(u); return s; };
  const d = await ny(`http://localhost:${process.argv[2]}/`); await d.tap('#tillNat'); await d.fill('#namn', '§Test D'); await d.tap('#utmanAntal button:text("3")'); await d.tap('#utmana'); await d.locator('#skickaUtm').waitFor();
  await d.waitForFunction(() => window.delat.length); const { url } = await d.evaluate(() => window.delat[0]); await d.tap('#lamnaLobby');
  for (const n of ['§Test K', '§Test L']) { const s = await ny(url); await s.locator('#anta:enabled').waitFor(); assert.match(await s.locator('#utmanadRubrik').textContent(), /Test D utmanar dig/); await s.fill('#utmanadNamn', n); await s.tap('#anta'); await s.locator('#lobby').waitFor(); }
  const o = await ny(url); await o.locator('#utmanadRubrik:has-text("Alla platser är tagna")').waitFor({ timeout: 15000 });
  await d.locator('.parti.min:has-text("Alla är med")').waitFor({ timeout: 10000 }); await d.tap('.oppna'); await d.locator('#status:has-text("Din tur")').waitFor({ timeout: 10000 });
  assert.equal(await d.locator('.lapp.delad').count(), 1); assert.deepEqual(fel, []); await b.close(); console.log('Utmaningen fungerar i Firebase');
})().catch((e) => { console.error(String(e).slice(0, 500)); process.exit(1); });
