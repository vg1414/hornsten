// Utmana någon man spelat med, utan länk. Testet gör tjänstens del (lägger rummet i den bjudnas lista). Kör: node test/bjud.test.cjs <port> <bildmapp>
const assert = require('assert/strict'), { chromium } = require(require('os').homedir() + '/.local/lib/pw/node_modules/playwright-core');
const [, , port, ut] = process.argv, bas = `http://localhost:${port}/?testnat`;
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/chromium' }), fel = [];
  const c = await b.newContext({ reducedMotion: 'reduce', viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  await c.addInitScript(() => { for (const f of ['getItem', 'setItem', 'removeItem']) { const g = Storage.prototype[f]; Storage.prototype[f] = function (k, ...r) { return g.call(String(k).startsWith('hs-') ? sessionStorage : this, k, ...r); }; } localStorage.setItem('hs-notistips', 'true'); window.delat = []; navigator.share = async (d) => { window.delat.push(d); }; });
  const ny = async (u = bas) => { const s = await c.newPage(); s.on('pageerror', (e) => fel.push(e.stack)); await s.goto(u); return s; }, vanta = (s) => s.waitForTimeout(400), bild = (s, n) => s.screenshot({ path: `${ut}/${n}.png` });
  const tjanst = (s, kod) => s.evaluate((kod) => { const r = JSON.parse(localStorage.getItem('rum' + kod)); for (const u of Object.keys(r.spel.utmaning.bjudna)) { const m = JSON.parse(localStorage.getItem('rummina' + u) || '{}'); m[kod] = Date.now(); localStorage.setItem('rummina' + u, JSON.stringify(m)); } new BroadcastChannel('hornsten').postMessage(1); return Object.keys(r.spel.utmaning.bjudna).length; }, kod);
  const rad = (s, t) => s.locator(`.parti:has-text("${t}")`), kod = (s) => s.evaluate(() => location.hash.slice(1, 6));

  // Första gången med länk, sedan känner de varandra
  const d = await ny(), e = await ny(); await d.bringToFront(); await d.tap('#tillNat'); assert.ok(await d.locator('#kandaRad').isHidden()); await d.fill('#namn', 'David'); await d.tap('#skapaRum'); await d.locator('#visaKod:not(:empty)').waitFor(); const k1 = await d.locator('#visaKod').textContent();
  await e.bringToFront(); await e.tap('#tillNat'); await e.fill('#namn', 'Emma'); await e.fill('#kod', k1); await e.tap('#gaMed'); await e.locator('#lobby').waitFor(); await d.bringToFront(); await d.locator('#startaNat:enabled').tap(); await d.locator('#hylla button').first().waitFor(); await d.tap('#tillLobby'); await vanta(d);
  await e.bringToFront(); await e.locator('#hylla button').first().waitFor(); await e.tap('#tillLobby'); await vanta(e);
  // David utmanar Emma direkt
  await d.bringToFront(); await d.tap('#tillNat'); assert.equal(await d.locator('#utmana').textContent(), 'Utmana någon'); await d.tap('.namnval:text("Emma")'); assert.equal(await d.locator('#utmana').textContent(), 'Utmana Emma'); await bild(d, 'bjud-valj');
  await d.tap('#utmana'); await d.locator('#lobbyLista:has-text("Väntar på Emma")').waitFor(); assert.equal(await d.evaluate(() => window.delat.length), 0, 'ingen länk behövs'); await bild(d, 'bjud-lobby'); const k2 = await kod(d); assert.equal(await tjanst(d, k2), 1); await d.tap('#lamnaLobby');
  await e.bringToFront(); await rad(e, 'Utmanar dig').waitFor({ timeout: 5000 }); await vanta(e); assert.equal(await e.locator('.grupp').first().textContent(), 'Utmaningar till dig'); await bild(e, 'bjud-lista');
  await rad(e, 'Utmanar dig').locator('.oppna').tap(); await e.locator('#utmanadRubrik:has-text("David utmanar dig")').waitFor(); assert.equal(await e.locator('#utmanadNamn').inputValue(), 'Emma'); assert.ok(await e.locator('#harApp').isHidden()); await e.tap('#anta'); await e.locator('#lobbyInfo:has-text("David börjar")').waitFor();
  await d.bringToFront(); await rad(d, 'Alla är med').locator('.oppna').tap(); await d.locator('#hylla button').first().waitFor(); await e.bringToFront(); await e.locator('#hylla button').first().waitFor(); await e.tap('#tillLobby'); await vanta(e); assert.equal(await e.locator('.parti').count(), 2); assert.equal(await rad(e, 'Utmanar dig').count(), 0);

  // Tacka nej, och tre spelare varav en med länk
  await d.bringToFront(); await d.tap('#tillLobby'); await d.tap('#tillNat'); assert.equal(await d.locator('.namnval').count(), 1, 'valet nollställs, inga dubbletter'); await d.tap('#utmanAntal button:text("3")'); await d.tap('.namnval:text("Emma")'); assert.match(await d.locator('#utmanaInfo').textContent(), /Till resten/); await d.tap('#utmana'); await d.locator('#skickaUtm').waitFor(); await vanta(d); assert.equal(await d.evaluate(() => window.delat.length), 1); const k3 = await kod(d); await tjanst(d, k3);
  await e.bringToFront(); await rad(e, 'Utmanar dig').waitFor({ timeout: 5000 }); await rad(e, 'Utmanar dig').locator('.ikon').tap(); assert.equal(await e.locator('#ark h3').textContent(), 'Tacka nej?'); await e.tap('#ark .knapp.ljus'); await vanta(e); await e.reload(); await vanta(e); assert.equal(await rad(e, 'Utmanar dig').count(), 0);
  assert.deepEqual(await e.evaluate((k) => Object.keys(JSON.parse(localStorage.getItem('rum' + k)).spelare).length, k3), 1);
  // Dras utmaningen tillbaka försvinner den hos den andra
  await tjanst(d, k3); await e.reload(); await rad(e, 'Utmanar dig').waitFor({ timeout: 5000 }); await d.bringToFront(); await d.tap('#lamnaLobby'); await vanta(d); await rad(d, 'Utmaning').first().locator('.ikon').tap(); await d.tap('#ark .knapp.ljus'); await e.bringToFront(); await vanta(e); assert.equal(await rad(e, 'Utmanar dig').count(), 0);
  // Safari på iPhone: tips om appen
  const i = await (await b.newContext({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 Safari/604.1', viewport: { width: 375, height: 667 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true })).newPage();
  await i.goto(bas); await i.evaluate(() => localStorage.setItem('rumABCDE', JSON.stringify({ vard: 'x', skapad: 1, spelare: { x: { namn: 'David', tid: 1 } }, spel: { utmaning: { antal: 2 } } }))); await i.goto(bas + '#ABCDE-utmaning'); await i.reload(); await i.locator('#utmanadRubrik:has-text("David")').waitFor(); await i.tap('#harApp summary'); assert.equal(await i.locator('#harAppKod').textContent(), 'ABCDE'); await i.waitForTimeout(400); await bild(i, 'bjud-safari');
  await d.tap('#tillNat'); await d.tap('#tillEnhet'); await bild(d, 'bjud-enhet');
  assert.deepEqual(fel, []); await b.close(); console.log('Direkta utmaningar fungerar');
})().catch((e) => { console.error(String(e.stack).slice(0, 800)); process.exit(1); });
