// Det som lagts sedan ens förra drag skimrar. Kör: node test/skimmer.test.cjs <port> <bildmapp>
const assert = require('assert/strict'), { chromium } = require(require('os').homedir() + '/.local/lib/pw/node_modules/playwright-core');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/chromium' }), fel = [];
  for (const lugn of ['no-preference', 'reduce']) {
    const s = await (await b.newContext({ reducedMotion: lugn, viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true })).newPage(); s.on('pageerror', (e) => fel.push(e.stack));
    await s.goto(`http://localhost:${process.argv[2]}/`); await s.tap('#tillLokal'); await s.tap('#startaLokal');
    // Hur mycket som är målat ovanpå de fem översta raderna, till vänster (första färgen) och till höger (andra).
    const malat = () => s.evaluate(() => { const c = document.getElementById('lager'), x = c.getContext('2d'), h = c.height / 4 | 0, sum = (v) => { const d = x.getImageData(v, 0, c.width / 4 | 0, h).data; let n = 0; for (let i = 3; i < d.length; i += 4) n += d[i] > 40; return n; }; return [sum(0), sum(c.width * 3 / 4 | 0)]; });
    const lagg = async () => { await s.locator('#hylla button:not(.nej)').first().dispatchEvent('click'); await s.tap('#lagg'); await s.waitForTimeout(900); };
    await lagg(); const ett = await malat(); await lagg(); const tva = await malat(); console.log(lugn, ett, tva);
    assert.ok(ett[0] > 300, 'första biten skimrar'); assert.ok(tva[1] > 300, 'andra biten skimrar'); assert.ok(tva[0] < 50, 'första biten har slutat');
    if (lugn !== 'reduce') for (let i = 0; i < 4; i++) { await s.locator('#brade').screenshot({ path: `${process.argv[3]}/skimmer-${i}.png` }); await s.waitForTimeout(350); }
  }
  { // fyra spelare på samma mobil: när första spelaren är på tur igen skimrar de tre andras bitar, inte ens egen
    const s = await (await b.newContext({ reducedMotion: 'reduce', viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true })).newPage(); s.on('pageerror', (e) => fel.push(e.stack));
    await s.goto(`http://localhost:${process.argv[2]}/`); await s.tap('#tillLokal'); for (const i of [2, 3]) await s.locator('.typ').nth(i).tap(); await s.tap('#startaLokal');
    for (let i = 0; i < 4; i++) { await s.locator('#hylla button:not(.nej)').first().dispatchEvent('click'); await s.tap('#lagg'); await s.waitForTimeout(900); }
    const horn = () => s.evaluate(() => { const c = document.getElementById('lager'), x = c.getContext('2d'), r = c.width / 20, vit = (cx, cy) => { const d = x.getImageData(cx, cy, r * 3, r * 3).data; let n = 0; for (let i = 0; i < d.length; i += 4) n += d[i + 3] > 90 && Math.min(d[i], d[i + 1], d[i + 2]) > 235; return n > 60; }; return [vit(0, 0), vit(r * 17, 0), vit(r * 17, r * 17), vit(0, r * 17)]; });
    const h = await horn(); console.log('fyra spelare', h); await s.locator('#brade').screenshot({ path: `${process.argv[3]}/skimmer-fyra.png` }); assert.deepEqual(h, [false, true, true, true]);
  }
  assert.deepEqual(fel, []); await b.close(); console.log('Skimret stämmer');
})().catch((e) => { console.error(String(e).slice(0, 400)); process.exit(1); });
