// Chatt, tid och byte av enhet mot riktiga Firebase. Kör: node test/chatt.test.cjs <port>
const assert = require('assert/strict'), { chromium } = require(require('os').homedir() + '/.local/lib/pw/node_modules/playwright-core');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/chromium' }), fel = [];
  const ny = async (hash = '') => { const c = await b.newContext({ reducedMotion: 'reduce', viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); await c.addInitScript(() => localStorage.setItem('hs-notistips', 'true')); const s = await c.newPage(); s.on('pageerror', (e) => fel.push(e.stack)); await s.goto(`http://localhost:${process.argv[2]}/${hash}`); return s; };
  const x = await ny(); await x.tap('#tillNat'); await x.fill('#namn', '§Xena'); await x.tap('#skapaRum'); await x.locator('#lobbyLista .plats').first().waitFor();
  const kod = await x.locator('#visaKod').textContent(), y = await ny('#' + kod); await y.fill('#namn', '§Ylva'); await y.tap('#gaMed');
  await x.locator('#lobbyLista .plats:has-text("Ylva")').waitFor(); await x.tap('#startaNat'); await y.locator('#hylla button').first().waitFor();
  await x.locator('#hylla button:not(.nej)').first().dispatchEvent('click'); await x.tap('#lagg'); await x.locator('#status:has-text("Ylva spelar")').waitFor();
  await x.tap('#chattKnapp'); await x.fill('#chattText', 'Hej Ylva'); await x.press('#chattText', 'Enter'); await x.locator('.bubbla.min').waitFor();
  await y.locator('#chattKnapp.nytt').waitFor({ timeout: 8000 }); assert.match(await y.locator('#notis').textContent(), /§Xena: Hej Ylva/);
  await y.tap('[data-ark=meny]'); await y.tap('#lamna'); await y.locator('.parti.nytt').waitFor({ timeout: 8000 }); assert.equal(await y.locator('.parti .tid').textContent(), 'nyss');
  await y.tap('.oppna'); await y.tap('#chattKnapp'); await y.locator('.bubbla').waitFor(); await y.waitForTimeout(800); await y.touchscreen.tap(195, 10); await y.tap('[data-ark=meny]'); await y.tap('#lamna'); await y.waitForTimeout(1500); assert.equal(await y.locator('.parti.nytt').count(), 0, 'läst');
  // Ylva byter enhet
  await y.tap('#tillNat'); await y.tap('#tillEnhet'); await y.tap('#nyFlytt'); await y.locator('#flyttRuta').waitFor(); const f = await y.locator('#flyttVisad').textContent(); assert.match(f, /^[A-Z]{8}$/);
  const z = await ny(); await z.tap('#tillNat'); await z.tap('#tillEnhet'); await z.fill('#flyttKod', f); await z.tap('#hamtaFlytt'); await z.locator('.parti:has-text("Xena")').waitFor({ timeout: 15000 });
  await z.tap('.oppna'); await z.locator('#status:has-text("Din tur")').waitFor(); await z.locator('#hylla button:not(.nej)').first().dispatchEvent('click'); await z.tap('#lagg'); await x.touchscreen.tap(195, 10); await x.locator('#status:has-text("Din tur")').waitFor({ timeout: 8000 });
  const o = await ny(); await o.tap('#tillNat'); await o.tap('#tillEnhet'); await o.fill('#flyttKod', f); await o.tap('#hamtaFlytt'); await o.locator('#enhetInfo:has-text("stämmer inte")').waitFor({ timeout: 8000 }); // koden gäller en gång
  assert.deepEqual(fel, []); await b.close(); console.log('Chatt, tid och enhetsbyte fungerar på riktigt');
})().catch((e) => { console.error(String(e).slice(0, 600)); process.exit(1); });
