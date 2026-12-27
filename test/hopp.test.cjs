// Mäter hur mycket skärmen rör sig när man går med i ett rum och när partiet startar (riktiga Firebase). Kör: node test/hopp.test.cjs <port>
const assert = require('assert/strict'), { chromium } = require(require('os').homedir() + '/.local/lib/pw/node_modules/playwright-core');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/chromium' });
  const ny = async (hash = '') => { const c = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }), s = await c.newPage(); await s.goto(`http://localhost:${process.argv[2]}/${hash}`); return s; };
  // Räknar riktningsbyten och omstartade animationer, bildruta för bildruta.
  const mat = (s) => s.evaluate(() => {
    const m = window.m = { omstarter: {}, lagen: {} };
    document.addEventListener('animationstart', (e) => { const n = (e.target.closest('.lista')?.id || e.target.id || e.target.className) + ':' + e.animationName; m.omstarter[n] = (m.omstarter[n] || 0) + 1; }, true);
    (function f() { for (const q of ['#lobbyLista > :first-child', '#lobby header', '#lappar', '#brade', '#hylla']) { const e = document.querySelector(q), r = e?.getBoundingClientRect(); if (r?.height) { const l = m.lagen[q] ??= [], v = Math.round(r.top) + '/' + Math.round(r.height); if (l.at(-1) !== v) l.push(v); } } requestAnimationFrame(f); })();
  });
  const visa = async (s, n) => { const m = await s.evaluate(() => window.m); console.log(n, JSON.stringify(m)); return m; };
  const a = await ny(); await a.tap('#tillNat'); await a.fill('#namn', '§Anna'); await a.tap('#skapaRum'); await a.locator('#lobbyLista .plats').first().waitFor();
  const e = await ny('#' + (await a.locator('#visaKod').textContent())); await e.fill('#namn', '§Bosse'); await mat(e); await e.tap('#gaMed'); await e.waitForTimeout(3000); const m1 = await visa(e, 'gå med:');
  await a.locator('#lobbyLista .plats:has-text("Bosse")').waitFor(); await mat(e); await a.tap('#startaNat'); await e.waitForTimeout(3000); const m2 = await visa(e, 'start:');
  await b.close();
  assert.ok(Object.entries(m1.omstarter).filter(([k]) => /lobbyLista:(?!andas)/.test(k)).length === 0, 'listan animeras om'); for (const m of [m1, m2]) for (const [q, l] of Object.entries(m.lagen)) assert.equal(l.length, 1, q + ' flyttar sig: ' + l); console.log('Inget hopp');
})().catch((e) => { console.error(String(e).slice(0, 300)); process.exit(1); });
