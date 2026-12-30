// Appen laddar om sig när en ny version är publicerad, men aldrig när det stör. Kör: node test/uppdatera.test.cjs <port>
const assert = require('assert/strict'), { chromium } = require(require('os').homedir() + '/.local/lib/pw/node_modules/playwright-core');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/chromium' }), fel = [];
  const ny = async (u = '') => {
    const s = await (await b.newContext({ reducedMotion: 'reduce', viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })).newPage(); let laddat = 0, publicerad = null; s.on('pageerror', (e) => fel.push(e.stack)); s.on('load', () => laddat++);
    await s.route((x) => x.pathname === '/', async (r) => (r.request().method() === 'HEAD' && publicerad ? r.fulfill({ status: 200, headers: { 'last-modified': publicerad.toUTCString() } }) : r.continue()));
    await s.goto(`http://localhost:${process.argv[2]}/${u}`); return { s, antal: () => laddat, publicera: () => { publicerad = new Date(Date.now() + 3600000); } };
  };
  const vakna = async (s, ms = 5200) => { const syn = (v) => s.evaluate((v) => { Object.defineProperty(document, 'visibilityState', { value: v, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }, v); await syn('hidden'); await s.waitForTimeout(ms); await syn('visible'); await s.waitForTimeout(900); };
  const tva = async (a) => { for (let i = 0; i < 40 && a.antal() < 2; i++) await a.s.waitForTimeout(200); assert.equal(a.antal(), 2); await a.s.waitForTimeout(500); };
  await Promise.all([
    (async () => { // startsidan: ingen omladdning utan ny version, en enda när den finns
      const a = await ny(); await a.s.waitForTimeout(3600); await vakna(a.s); assert.equal(a.antal(), 1); a.publicera(); await vakna(a.s); await tva(a); await a.s.waitForTimeout(3600); await vakna(a.s); assert.equal(a.antal(), 2, 'fastnar inte');
    })(),
    (async () => { // samma mobil: stör inte partiet, uppdaterar när man går till startsidan och partiet är kvar
      const a = await ny(); await a.s.tap('#tillLokal'); await a.s.tap('#startaLokal'); await a.s.locator('#hylla button:not(.nej)').first().dispatchEvent('click'); await a.s.tap('#lagg'); a.publicera(); await vakna(a.s); assert.equal(a.antal(), 1); await a.s.tap('#tillLobby'); await a.s.waitForTimeout(900); await tva(a); assert.equal(await a.s.locator('.parti').count(), 1);
    })(),
    (async () => { // var sin mobil: inte medan man placerar en bit eller har en ruta öppen, annars direkt vid uppvaknandet och tillbaka i partiet
      const a = await ny('?testnat'); await a.s.evaluate(() => localStorage.setItem('hs-notistips', 'true')); await a.s.tap('#tillNat'); await a.s.fill('#namn', 'Anna'); await a.s.tap('#skapaRum'); await a.s.locator('text=Lägg till dator').first().tap(); await a.s.locator('#startaNat:enabled').tap(); await a.s.locator('#hylla button').first().waitFor(); a.publicera();
      await a.s.locator('#hylla button:not(.nej)').first().dispatchEvent('click'); await vakna(a.s); assert.equal(a.antal(), 1); await a.s.tap('#avbryt'); await a.s.tap('#spel [data-ark=meny]'); await vakna(a.s); assert.equal(a.antal(), 1); await a.s.touchscreen.tap(195, 5); await vakna(a.s); await tva(a); await a.s.locator('#hylla button').first().waitFor({ timeout: 8000 });
    })(),
  ]);
  assert.deepEqual(fel, []); await b.close(); console.log('Uppdateringen fungerar');
})().catch((e) => { console.error(String(e.stack).slice(0, 600)); process.exit(1); });
