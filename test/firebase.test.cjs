// Spelar ett parti mot riktiga Firebase och provar säkerhetsreglerna. Kör: node test/firebase.test.cjs <port> <bildmapp>
const os = require('os'), assert = require('assert/strict');
const { chromium } = require(os.homedir() + '/.local/lib/pw/node_modules/playwright-core');
const [, , port, ut] = process.argv;
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/chromium' }), fel = [], sidor = [];
  const ny = async (hash = '') => {
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }), s = await c.newPage();
    s.on('pageerror', (e) => fel.push(e.stack)); s.on('console', (m) => m.type() === 'error' && fel.push(m.text()));
    await s.goto(`http://localhost:${port}/${hash}`); return s;
  };
  const lobby = async (s) => { try { await s.locator('#lobbyLista .plats').first().waitFor({ timeout: 15000 }); } catch { throw new Error('Kom inte in: ' + (await s.locator('#natInfo').textContent()) + ' ' + fel.join('\n')); } };
  const a = await ny(); sidor.push(a); await a.tap('#tillNat'); await a.fill('#namn', 'Anna'); await a.tap('#skapaRum'); await lobby(a);
  const kod = await a.locator('#visaKod').textContent(); console.log('rum', kod);
  for (const n of ['Bosse', 'Cim']) { const s = await ny('#' + kod); await s.fill('#namn', n); await s.tap('#gaMed'); await lobby(s); sidor.push(s); }
  await a.locator('#lobbyLista .plats:has-text("Cim")').waitFor(); await a.locator('text=Lägg till dator').first().tap();
  await a.locator('#lobbyLista .plats:has-text("Lätt dator")').waitFor(); await a.tap('#startaNat');
  for (const s of sidor) await s.locator('#hylla button').first().waitFor();
  const kvar = (s) => s.locator('#lappar').textContent();
  let drag = 0, omladdad = false; const tider = [], slut = Date.now() + 240000;
  while (Date.now() < slut && (await a.locator('#lagg').textContent()) === 'Lägg') {
    let spelade = false;
    for (const s of sidor) if (/^Din tur/.test(await s.locator('#status').textContent())) {
      const annan = sidor.find((q) => q !== s), fore = await kvar(annan);
      await s.locator('#hylla button:not(.nej)').first().tap(); await s.locator('#lagg').tap(); const t = Date.now();
      while ((await kvar(annan)) === fore) { assert.ok(Date.now() - t < 10000, 'draget kom inte fram'); await s.waitForTimeout(10); }
      tider.push(Date.now() - t); drag++; spelade = true; break;
    }
    if (drag === 9 && !omladdad) { omladdad = true; await sidor[1].reload(); await sidor[1].locator('#hylla button').first().waitFor(); }
    if (!spelade) await a.waitForTimeout(60);
  }
  await a.waitForTimeout(1800); const t = []; for (const s of sidor) t.push(await kvar(s));
  console.log(drag, 'mänskliga drag,', t[0], 'median ms till annan mobil', tider.sort((x, y) => x - y)[tider.length >> 1]);
  assert.equal(new Set(t).size, 1); assert.match(await a.locator('#lagg').textContent(), /resultat/);
  await a.screenshot({ path: ut + '/firebase-slut.png' }); console.log('fel under partiet:', fel); assert.equal(fel.length, 0);

  { // Säg till: den andra lägger undan mobilen, då dyker knappen upp
    const x = await ny(), delat = []; await x.exposeFunction('delat', (d) => delat.push(d)); await x.evaluate(() => { navigator.share = async (d) => window.delat(d); });
    await x.tap('#tillNat'); await x.fill('#namn', 'Xena'); await x.tap('#skapaRum'); await lobby(x);
    const y = await ny('#' + (await x.locator('#visaKod').textContent())); await y.fill('#namn', 'Ylva'); await y.tap('#gaMed'); await lobby(y);
    await x.locator('#lobbyLista .plats:has-text("Ylva")').waitFor(); await x.tap('#startaNat'); await x.locator('#hylla button').first().waitFor();
    await x.locator('#hylla button:not(.nej)').first().tap(); await x.locator('#lagg').tap(); await x.locator('#status:has-text("Ylva spelar")').waitFor();
    await x.waitForTimeout(500); assert.equal(await x.locator('#lagg').textContent(), 'Lägg');
    await y.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
    await x.locator('#lagg:has-text("Säg till Ylva")').waitFor({ timeout: 5000 }); await x.screenshot({ path: ut + '/sagtill.png' }); await x.tap('#lagg');
    await x.waitForTimeout(200); console.log('säg till:', JSON.stringify(delat)); assert.equal(delat.length, 1);
    await y.evaluate(() => { delete document.visibilityState; document.dispatchEvent(new Event('visibilitychange')); });
    await x.locator('#lagg:has-text("Lägg")').waitFor({ timeout: 5000 });
  }
  // Regler: en utomstående, en medspelare och en oinloggad försöker göra otillåtna saker.
  const utom = await ny(); 
  const prova = (s, andring) => s.evaluate(async ([kod, andring]) => { const n = await (await import('/js/nat.js')).anslut(); const vag = JSON.parse(JSON.stringify(andring).replaceAll('MIG', n.uid)); try { await n.skriv(kod, vag); return 'TILLÅTET'; } catch (e) { return /PERMISSION/i.test(e.message + e.code) ? 'nekat' : e.message; } }, [kod, andring]);
  const fall = [
    ['utomstående lägger drag', utom, { 'drag/1/90': '0,0,5,5' }], ['utomstående tar över rummet', utom, { vard: 'MIG' }], ['utomstående ändrar partiet', utom, { 'spel/omgang': 9 }],
    ['medspelare skriver över drag', sidor[1], { 'drag/1/0': '0,0,5,5' }], ['medspelare raderar drag', sidor[1], { 'drag/1/0': null }], ['medspelare ändrar partiet', sidor[1], { 'spel/omgang': 9 }],
    ['skräptext som drag', sidor[1], { 'drag/1/91': 'hej' }], ['ändra annans namn', sidor[1], { 'spelare/nagonannan': { namn: 'X', tid: 1 } }], ['för långt namn', sidor[1], { 'spelare/MIG': { namn: 'x'.repeat(50), tid: 1 } }],
  ];
  let daligt = 0; for (const [n, s, x] of fall) { const r = await prova(s, x); if (r !== 'nekat') daligt++; console.log(' ', n + ':', r); }
  const url = (await import('../js/firebase-config.js')).default.databaseURL;
  for (const v of ['.json', 'rum.json', `rum/${kod}.json`]) { const r = await fetch(`${url}/${v}?shallow=true`); if (r.status !== 401) daligt++; console.log('  oinloggad läser', v, r.status); }
  assert.equal(daligt, 0);
  // Omgång två, sedan städas partiet bort så långt värden får.
  await a.locator('#ark .knapp.ljus').tap(); await sidor[1].locator('#hylla button').nth(20).waitFor(); console.log('ny omgång ok');
  await b.close(); console.log('Allt klart');
})().catch((e) => { console.error(e); process.exit(1); });
