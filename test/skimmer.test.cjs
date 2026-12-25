// Bara den senast lagda biten skimrar. Kör: node test/skimmer.test.cjs <port> <bildmapp>
const assert = require('assert/strict'), { chromium } = require(require('os').homedir() + '/.local/lib/pw/node_modules/playwright-core');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/chromium' }), fel = [];
  for (const lugn of ['no-preference', 'reduce']) {
    const s = await (await b.newContext({ reducedMotion: lugn, viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true })).newPage(); s.on('pageerror', (e) => fel.push(e.stack));
    await s.goto(`http://localhost:${process.argv[2]}/`); await s.tap('#tillLokal'); await s.tap('#startaLokal');
    // Hur mycket som är målat ovanpå de fem översta raderna, till vänster (första färgen) och till höger (andra).
    const malat = () => s.evaluate(() => { const c = document.getElementById('lager'), x = c.getContext('2d'), h = c.height / 4 | 0, sum = (v) => { const d = x.getImageData(v, 0, c.width / 4 | 0, h).data; let n = 0; for (let i = 3; i < d.length; i += 4) n += d[i] > 40; return n; }; return [sum(0), sum(c.width * 3 / 4 | 0)]; });
    const lagg = async () => { await s.locator('#hylla button:not(.nej)').first().tap(); await s.tap('#lagg'); await s.waitForTimeout(900); };
    await lagg(); const ett = await malat(); await lagg(); const tva = await malat(); console.log(lugn, ett, tva);
    assert.ok(ett[0] > 300, 'första biten skimrar'); assert.ok(tva[1] > 300, 'andra biten skimrar'); assert.ok(tva[0] < 50, 'första biten har slutat');
    if (lugn !== 'reduce') for (let i = 0; i < 4; i++) { await s.locator('#brade').screenshot({ path: `${process.argv[3]}/skimmer-${i}.png` }); await s.waitForTimeout(350); }
  }
  assert.deepEqual(fel, []); await b.close(); console.log('Skimret stämmer');
})().catch((e) => { console.error(String(e).slice(0, 400)); process.exit(1); });
