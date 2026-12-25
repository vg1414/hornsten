// Provar adminsidan med påhittad data (?testadmin). Kör: node test/admin.test.cjs <port> <bildmapp>
const assert = require('assert/strict'), os = require('os'), path = require('path'), { pathToFileURL } = require('url');
const { chromium } = require(os.homedir() + '/.local/lib/pw/node_modules/playwright-core');
const [, , port, ut = '/tmp'] = process.argv, bas = `http://localhost:${port}/admin.html?testadmin`;
const rot = path.join(__dirname, '..', 'js');

(async () => {
  const R = await import(pathToFileURL(path.join(rot, 'regler.js'))), Dt = await import(pathToFileURL(path.join(rot, 'dator.js')));
  // Spelar ett parti med datorn. Returnerar dragen som text; stannar efter "max" drag om det anges.
  const spela = (n, max = 999) => {
    const s = R.nyttSpel(n), drag = {}; let i = 0;
    while (!s.klar && i < max) { const d = Dt.valjDrag(s, 'latt'); drag[i++] = R.dragTillText(d); R.utfor(s, d); }
    return { drag, klar: s.klar };
  };
  const nu = Date.now(), min = 60000;
  const rum = (spelare, o = {}) => ({ vard: Object.keys(spelare)[0], skapad: nu - 5 * 60 * min, spelare: Object.fromEntries(Object.entries(spelare).map(([u, namn]) => [u, { namn, tid: nu }])), ...o });
  const parti = (delt, drag, o = {}) => ({ spel: { omgang: 1, deltagare: delt }, drag: { 1: drag }, ...o });
  const pagar = spela(2, 7).drag, klart = spela(2), tre = spela(3, 12).drag;
  assert.ok(klart.klar);
  const data = {
    PAGAR: rum({ u1: 'Anna', u2: 'Kim' }, { ...parti([{ namn: 'Anna', uid: 'u1' }, { namn: 'Kim', uid: 'u2' }], pagar), senast: nu - 3 * min, online: { u1: true } }),
    TREEE: rum({ u3: 'Lisa', u4: 'Max' }, { ...parti([{ namn: 'Lisa', uid: 'u3' }, { namn: 'Max', uid: 'u4' }, { namn: 'Robo', dator: 'medel' }], tre), senast: nu - 90 * min, online: { u3: true, u4: true } }),
    GAMLA: rum({ u1: 'Anna', u5: 'Sven' }, { ...parti([{ namn: 'Anna', uid: 'u1' }, { namn: 'Sven', uid: 'u5' }], pagar) }), // utan senast
    VANTA: rum({ u6: 'Olle' }, { skapad: nu - 20 * min, online: { u6: true } }),
    VANTB: rum({ u7: 'Eva', u8: 'Per' }, { skapad: nu - 2 * min }),
    SLUTA: rum({ u1: 'Anna', u2: 'Kim' }, { ...parti([{ namn: 'Anna', uid: 'u1' }, { namn: 'Kim', uid: 'u2' }], klart.drag), senast: nu - 600 * min }),
    TRASA: { vard: 'x', spel: { omgang: 1, deltagare: [{ namn: 'A' }, { namn: 'B' }] }, drag: { 1: { 0: 'sönder' } } },
    TRASB: 'inte ett rum',
    HTMLA: rum({ u9: '<img src=x onerror="window.hackad=1">', u10: '<b>fet</b>' }, { ...parti([{ namn: '<img src=x onerror="window.hackad=1">', uid: 'u9' }, { namn: '<b>fet</b>', uid: 'u10' }], pagar), senast: nu - 8 * min }),
  };
  const b = await chromium.launch({ executablePath: '/usr/bin/chromium' }), fel = [];
  const sida = async (bredd, d, o = {}) => {
    const c = await b.newContext({ reducedMotion: 'reduce', viewport: { width: bredd, height: bredd > 700 ? 900 : 844 }, deviceScaleFactor: bredd > 700 ? 1 : 2 });
    const p = await c.newPage(); p.on('pageerror', (e) => fel.push(e.stack)); p.on('console', (m) => m.type() === 'error' && fel.push(m.text()));
    await p.addInitScript((x) => { window.__admin = x; }, { rum: d, ...o });
    await p.goto(bas); await p.locator('#innehall:not([hidden]), #nekad:not([hidden])').waitFor(); return p;
  };
  const sidled = (p) => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  const tx = (p, s) => p.locator(s).allTextContents();

  // 1. Full data
  let p = await sida(360, data);
  assert.equal(await sidled(p), 0, 'spill i sidled på 360');
  assert.deepEqual(await tx(p, '.siffra b'), ['4', '7', '4', '2', '1'], 'siffrorna');
  assert.deepEqual(await tx(p, 'section h2'), ['Pågår4', 'Väntar på start2', 'Slut1', 'Kunde inte läsas2'], 'delarna');
  const rubriker = await p.$$eval('section', (ss) => ss.map((s) => [...s.querySelectorAll('.parti')].map((r) => r.innerText.replace(/\s+/g, ' ').trim())));
  console.log(JSON.stringify(rubriker, null, 1));
  const pag = rubriker[0];
  assert.ok(/^Anna mot Kim Kims tur 3 min sedan 7 drag · PAGAR$/.test(pag[0]), 'pågående först (senast aktiv): ' + pag[0]);
  assert.ok(pag[1].includes('HTMLA'), pag[1]);
  assert.ok(pag[2].includes('(dator)') && pag[2].includes('1 tim sedan') && pag[2].includes('TREEE') && pag[2].includes('12 drag'), pag[2]);
  assert.ok(pag.some((r) => r.includes('GAMLA') && !/sedan/.test(r)), 'rum utan senast skriver ingen tid');
  assert.ok(pag[pag.length - 1].includes('GAMLA'), 'rum utan senast sist');
  assert.ok(rubriker[1][0].includes('VANTB') && rubriker[1][0].includes('Väntar på start') && rubriker[1][1].includes('VANTA') && rubriker[1][1].includes('Väntar på spelare'), rubriker[1].join('|'));
  assert.ok(/vann|Delad seger/.test(rubriker[2][0]) && rubriker[2][0].includes('SLUTA'), rubriker[2][0]);
  assert.equal(await p.locator('.framme').count(), 4, 'prickar: u1, u3, u4, u6');
  assert.equal(await p.evaluate(() => window.hackad), undefined, 'html i namn kördes');
  assert.equal(await p.locator('.parti img, .parti b').count(), 0, 'html i namn tolkades');
  assert.ok((await p.locator('#listor').innerText()).includes('<b>fet</b>'));
  assert.ok(!/chatt/i.test(await p.locator('body').innerText()), 'chatt nämns');
  assert.match(await p.locator('#hamtad').innerText(), /Hämtades \d\d:\d\d:\d\d/);
  await p.screenshot({ path: `${ut}/admin-360.png`, fullPage: true });
  await p.close();
  p = await sida(390, data); assert.equal(await sidled(p), 0); await p.screenshot({ path: `${ut}/admin-390.png`, fullPage: true }); await p.close();
  p = await sida(1280, data); await p.screenshot({ path: `${ut}/admin-1280.png`, fullPage: true }); await p.close();

  // 2. Uppdatera hämtar på nytt
  p = await sida(390, { PAGAR: data.PAGAR });
  assert.equal(await p.locator('.parti').count(), 1);
  await p.evaluate((d) => { window.__admin.rum = d; }, data);
  await p.click('#uppdatera'); await p.locator('.parti').nth(5).waitFor();
  assert.equal(await p.locator('.parti').count(), 9); await p.close();

  // 3. Inte admin: bara texten, id och knappar
  p = await sida(390, data, { admin: false, uid: 'minuid123' });
  assert.equal(await p.locator('#innehall').isVisible(), false);
  assert.equal(await p.locator('#mittId').innerText(), 'minuid123');
  assert.deepEqual((await p.locator('#nekad').innerText()).split('\n').map((x) => x.trim()).filter(Boolean), ['Hörnsten', 'Den här enheten har inte tillgång', 'Ditt id', 'minuid123', 'Kopiera id', 'Försök igen']);
  assert.ok(!(await p.locator('body').innerText()).includes('PAGAR'), 'rum läcker');
  await p.screenshot({ path: `${ut}/ejadmin-390.png`, fullPage: true });
  await p.close();

  // 4. Tomt och fel
  p = await sida(390, {}); assert.match(await p.locator('#listor').innerText(), /Inga rum just nu/); assert.deepEqual(await tx(p, '.siffra b'), ['0', '0', '0', '0', '0']);
  await p.screenshot({ path: `${ut}/tomt-390.png`, fullPage: true }); await p.close();
  p = await sida(390, null, { fel: 'nätet låg nere' }); assert.ok((await p.locator('#nekad').innerText()).includes('nätet låg nere')); await p.close();

  // 5. 30 rum
  const m = {}; for (let i = 0; i < 30; i++) m['R' + String(i).padStart(4, '0')] = i % 3 ? data.PAGAR : i % 2 ? data.VANTB : data.SLUTA;
  p = await sida(360, m); assert.equal(await p.locator('.parti').count(), 30); assert.equal(await sidled(p), 0);
  await p.screenshot({ path: `${ut}/trettio-360.png`, fullPage: true }); await p.close();

  // 6. Mycket långa namn i sidled
  const lang = rum({ ua: 'Långtnamnnnnn', ub: 'Långtnamnnnnn', uc: 'Långtnamnnnnn', ud: 'Långtnamnnnnn' }, { ...parti(['ua', 'ub', 'uc', 'ud'].map((u) => ({ namn: 'Långtnamnnnnn', uid: u })), spela(4, 9).drag), senast: nu });
  p = await sida(360, { LANGA: lang }); assert.equal(await sidled(p), 0, 'spill med fyra långa namn'); await p.screenshot({ path: `${ut}/lang-360.png` }); await p.close();

  assert.deepEqual(fel, [], 'fel i konsolen');
  await b.close(); console.log('Alla admin-tester klara');
})().catch((e) => { console.error(e); process.exit(1); });
