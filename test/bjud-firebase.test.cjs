// Direkt utmaning på riktigt: tjänsten på Oracle ska lägga utmaningen i den andras lista. Kör: node test/bjud-firebase.test.cjs <port>
const assert = require('assert/strict'), { chromium } = require(require('os').homedir() + '/.local/lib/pw/node_modules/playwright-core');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/chromium' }), fel = [];
  const ny = async (u = '') => { const c = await b.newContext({ reducedMotion: 'reduce', viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); const s = await c.newPage(); s.on('pageerror', (e) => fel.push(e.stack)); await s.goto(`http://localhost:${process.argv[2]}/${u}`); return s; };
  const d = await ny(); await d.tap('#tillNat'); await d.fill('#namn', '§David'); await d.tap('#skapaRum'); await d.locator('#visaKod:not(:empty)').waitFor(); const e = await ny('#' + await d.locator('#visaKod').textContent()); await e.fill('#namn', '§Emma'); await e.tap('#gaMed');
  await d.locator('#startaNat:enabled').tap(); await d.locator('#hylla button').first().waitFor(); await e.locator('#hylla button').first().waitFor(); await d.tap('#tillLobby'); await e.tap('#tillLobby');
  await d.tap('#tillNat'); await d.tap('.namnval:text("Emma")'); await d.tap('#utmana'); const t = Date.now(); await e.locator('.parti:has-text("Utmanar dig")').waitFor({ timeout: 20000 }); console.log('i listan efter', Date.now() - t, 'ms');
  await e.tap('.parti:has-text("Utmanar dig") .oppna'); await e.locator('#anta:enabled').tap(); await d.locator('#hylla button').first().waitFor({ timeout: 10000 }); await e.locator('#hylla button').first().waitFor({ timeout: 10000 });
  assert.deepEqual(fel, []); await b.close(); console.log('Direkt utmaning fungerar i Firebase');
})().catch((e) => { console.error(String(e).slice(0, 500)); process.exit(1); });
