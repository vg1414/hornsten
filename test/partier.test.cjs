// Provar "Dina partier" mot låtsasservern. Kör: node test/partier.test.cjs <port> <bildmapp>
const assert = require('assert/strict'), { chromium } = require(require('os').homedir() + '/.local/lib/pw/node_modules/playwright-core');
const [, , port, ut] = process.argv, bas = `http://localhost:${port}/`;
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/chromium' }), fel = [];
  const c = await b.newContext({ reducedMotion: 'reduce', viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  // Flikarna är olika personer: spelets eget minne läggs per flik, bara låtsasserverns rum delas.
  await c.addInitScript(() => { for (const f of ['getItem', 'setItem', 'removeItem']) { const g = Storage.prototype[f]; Storage.prototype[f] = function (k, ...r) { return g.call(String(k).startsWith('hs-') ? sessionStorage : this, k, ...r); }; } });
  const ny = async (u = '?testnat') => { const s = await c.newPage(); s.on('pageerror', (e) => fel.push(e.stack)); await s.goto(bas + u); return s; };
  const skapa = async (s, namn) => { await s.bringToFront(); await s.tap('#tillNat'); await s.fill('#namn', namn); await s.tap('#skapaRum'); await s.locator('#lobbyLista .plats').first().waitFor(); return s.locator('#visaKod').textContent(); };
  const med = async (s, namn, kod) => { await s.bringToFront(); await s.tap('#tillNat'); await s.fill('#namn', namn); await s.fill('#kod', kod); await s.tap('#gaMed'); await s.locator('#lobby').waitFor(); };
  const lagg = async (s) => { await s.bringToFront(); await s.locator('#hylla button:not(.nej)').first().dispatchEvent('click'); await s.locator('#lagg').tap(); await s.waitForTimeout(350); };
  const hem = async (s) => { await s.bringToFront(); await s.tap('[data-ark=meny]'); await s.tap('#lamna'); await s.waitForTimeout(350); };
  const rader = (s) => s.$$eval('.parti', (r) => r.map((e) => [e.querySelector('.n').textContent, e.querySelector('.lage').textContent, e.querySelector('.tid').textContent, e.classList.contains('min')]));

  const a = await ny(), k = await ny(), e = await ny();
  const r1 = await skapa(a, 'Anna'); await a.tap('#lamnaLobby'); await a.waitForTimeout(350);
  assert.deepEqual(await rader(a), [[`Rum ${r1}`, 'Väntar', 'nyss', false]]);
  await med(k, 'Kim', r1); await a.bringToFront(); await a.waitForTimeout(350);
  assert.deepEqual(await rader(a), [['Kim', 'Redo att starta', 'nyss', false]], 'listan följer med live');
  await a.tap('.oppna'); await a.tap('#startaNat'); await a.locator('#hylla button').first().waitFor(); await lagg(a); await hem(a);
  let r = await rader(a); console.log(r); assert.equal(r[0][1], 'Väntar'); assert.equal(r[0][2], 'nyss');
  await lagg(k); await a.bringToFront(); await a.waitForTimeout(350); r = await rader(a); console.log(r); assert.equal(r[0][1], 'Din tur'); assert.ok(r[0][3]);
  await hem(k); r = await rader(k); assert.equal(r[0][0], 'Anna'); assert.equal(r[0][1], 'Väntar');
  { // Chatt: prick i listan och i spelet, läst-markering, skydd mot html, tangenter styr inte brädet
    const prick = (s) => s.$$eval('.parti.nytt', (x) => x.length), skriv = async (s, t) => { await s.fill('#chattText', t); await s.tap('#chattSkicka'); await s.waitForTimeout(300); };
    await a.bringToFront(); await a.tap('.oppna'); await a.tap('#chattKnapp'); await skriv(a, 'Hej <b>Kim</b>!'); await a.fill('#chattText', '   '); await a.press('#chattText', 'Enter'); assert.equal(await a.locator('.bubbla').count(), 1);
    await k.bringToFront(); await k.waitForTimeout(350); assert.equal(await prick(k), 1); await k.screenshot({ path: `${ut}/chattprick.png` });
    await k.tap('.oppna'); await k.waitForTimeout(350); assert.ok(await k.locator('#chattKnapp.nytt').count()); await k.screenshot({ path: `${ut}/chattspel.png` });
    await k.tap('#chattKnapp'); await k.waitForTimeout(350); assert.equal(await k.locator('.bubbla span').textContent(), 'Hej <b>Kim</b>!'); assert.equal(await k.locator('.bubbla b').count(), 0);
    await skriv(k, 'Snyggt drag, men nu tar jag hörnet'); await skriv(k, 'x'.repeat(230)); assert.equal((await k.locator('.bubbla span').last().textContent()).length, 200);
    await a.bringToFront(); await a.waitForTimeout(350); await a.fill('#chattText', 'Vi får väl se'); await a.press('#chattText', 'Enter'); await a.waitForTimeout(500); assert.equal(await a.locator('.bubbla').count(), 4); await a.screenshot({ path: `${ut}/chatt.png` });
    await a.setViewportSize({ width: 360, height: 400 }); await a.waitForTimeout(350); const g = await a.locator('#chattSkicka').boundingBox(); assert.ok(g.y + g.height <= 400, 'skicka syns när ytan är låg ' + JSON.stringify(g)); await a.setViewportSize({ width: 390, height: 844 });
    await a.touchscreen.tap(195, 10); assert.ok(await a.locator('#ark').isHidden());
    await a.tap('[data-ark=meny]'); await a.waitForTimeout(500); await a.screenshot({ path: `${ut}/meny.png` }); await a.tap('#ljud'); assert.equal(await a.locator('#ljud').getAttribute('aria-pressed'), 'false'); await a.screenshot({ path: `${ut}/tyst.png` }); await a.tap('#ljud'); await a.tap('#lamna'); await a.waitForTimeout(350); assert.equal(await prick(a), 0);
    await k.bringToFront(); await k.touchscreen.tap(195, 10); await hem(k); assert.equal(await prick(k), 0);
  }
  { // Påminn: syns först efter en timme när motståndaren är borta, och bara en gång per drag
    const aldra = (tim) => a.evaluate(([x, t]) => { const r = JSON.parse(localStorage.getItem('rum' + x)); r.senast = Date.now() - t * 3600000; localStorage.setItem('rum' + x, JSON.stringify(r)); }, [r1, tim]);
    await aldra(5); await a.bringToFront(); await a.tap('.oppna'); await a.waitForTimeout(350); assert.match(await a.locator('#status').textContent(), /^Din tur/); assert.ok(await a.locator('#paminn').isHidden(), 'inte när det är min tur'); await hem(a);
    await a.bringToFront(); await a.tap('.oppna'); await a.waitForTimeout(350); const min = /^Din tur/.test(await a.locator('#status').textContent()); if (min) await lagg(a);
    await a.waitForTimeout(350); assert.ok(await a.locator('#paminn.vantar').isVisible()); await a.tap('#paminn'); assert.match(await a.locator('#notis').textContent(), /Du kan påminna Kim om [45] min/); assert.equal(await a.evaluate(() => localStorage.getItem('paminnd')), null, 'ingen skickas i förtid'); await aldra(2); await a.reload(); await a.locator('#paminn:not(.vantar)').waitFor(); assert.equal(await a.locator('#paminn').getAttribute('aria-label'), 'Påminn Kim'); { // utan notiser är klockan grå och säger varför
      const kim = await k.evaluate(() => sessionStorage.uid), satt = (v) => a.evaluate(([u, v]) => { localStorage.setItem('harnotis' + u, v); }, [kim, v]); await satt('false'); await k.evaluate(() => new BroadcastChannel('hornsten').postMessage(1)); await a.locator('#paminn.vantar').waitFor({ timeout: 4000 }); await a.tap('#paminn'); assert.match(await a.locator('#notis').textContent(), /Kim har inte slagit på notiser/); assert.equal(await a.evaluate(() => localStorage.getItem('paminnd')), null);
      await satt('true'); await k.evaluate(() => new BroadcastChannel('hornsten').postMessage(1)); await a.locator('#paminn:not(.vantar)').waitFor({ timeout: 4000 }); } await a.screenshot({ path: `${ut}/paminn.png` });
    await a.tap('#paminn'); await a.waitForTimeout(350); assert.match(await a.locator('#notis').textContent(), /Påminnelse skickad till Kim/); assert.ok(await a.locator('#paminn.vantar').isVisible()); await a.tap('#paminn'); assert.match(await a.locator('#notis').textContent(), /är påmind.*om 5 min/); assert.equal(await a.evaluate(() => localStorage.getItem('paminnd').trim()), r1);
    await a.reload(); await a.locator('#hylla button').first().waitFor(); assert.ok(await a.locator('#paminn.vantar').isVisible(), 'spärren finns kvar'); await a.waitForTimeout(400); await a.screenshot({ path: `${ut}/pamind.png` }); await a.setViewportSize({ width: 360, height: 640 }); await a.waitForTimeout(300); await a.screenshot({ path: `${ut}/pamind-360.png` }); await a.setViewportSize({ width: 390, height: 844 }); await a.tap('#tillLobby'); assert.ok(await a.locator('#start').isVisible()); await a.waitForTimeout(350);
    await k.bringToFront(); await k.tap('.oppna'); await lagg(k); await hem(k); await a.bringToFront();
  }
  { // Grön lampa: när motståndaren har partiet öppet, i listan och i partiet, aldrig på en själv
    const listlampa = () => a.locator('.parti .lampa').count(); await a.waitForTimeout(350); assert.equal(await listlampa(), 0);
    await k.bringToFront(); await k.tap('.oppna'); await k.waitForTimeout(350); await a.bringToFront(); await a.waitForTimeout(350); assert.equal(await listlampa(), 1); await a.screenshot({ path: `${ut}/lampa-lista.png` });
    await a.tap('.oppna'); await a.waitForTimeout(350); assert.equal(await a.locator('.lapp .lampa').count(), 2); assert.equal(await a.locator('.lapp:has-text("Anna") .lampa').count(), 0); await a.screenshot({ path: `${ut}/lampa-spel.png` });
    await hem(k); await a.bringToFront(); await a.waitForTimeout(350); assert.equal(await a.locator('.lapp .lampa').count(), 0); await hem(a);
  }
  { // En gammal sparad rad får aldrig påstå att det är min tur: den gäller först när servern har svarat
    const fuska = () => a.evaluate((x) => { const l = JSON.parse(localStorage.getItem('hs-rumlista')); l[x].rad = { ...l[x].rad, min: true, lage: 'Din tur' }; l[x].nyckel = 'gammal'; localStorage.setItem('hs-rumlista', JSON.stringify(l)); }, r1);
    await a.tap('.oppna'); if (/^Din tur/.test(await a.locator('#status').textContent())) await lagg(a); await fuska(); await hem(a); assert.equal((await rader(a))[0][1], 'Väntar', 'läget följer med från partiet');
    await fuska(); await a.evaluate(() => { sessionStorage.seg = 1500; }); await a.reload(); await a.locator('.parti').waitFor(); assert.deepEqual((await rader(a))[0].slice(1, 4).filter((_, i) => i !== 1), ['Hämtar …', false]);
    await a.locator('.lage:has-text("Väntar")').waitFor({ timeout: 5000 }); await a.evaluate(() => { delete sessionStorage.seg; });
    await k.bringToFront(); await k.tap('.oppna'); await lagg(k); await hem(k); await a.bringToFront(); await a.waitForTimeout(350); assert.equal((await rader(a))[0][1], 'Din tur');
  }
  // Andra partiet samtidigt, fyra spelare med långa namn
  const r2 = await skapa(e, 'Alexander Joha'); await med(k, 'Kim', r2); await med(a, 'Anna', r2);
  await e.bringToFront(); await e.locator('text=Lägg till dator').first().tap(); await e.waitForTimeout(350); await e.tap('#startaNat'); await e.waitForTimeout(400); await a.waitForTimeout(350); await hem(a);
  r = await rader(a); console.log(r); assert.equal(r.length, 2); assert.equal(r[0][0], 'Kim'); assert.match(r[1][0], /Alexander Joha, Kim, Lätt dator/); assert.equal(r[1][2], 'nyss');
  // Rätt parti öppnas, och tillbaka
  await a.tap('.parti:nth-child(2) .oppna'); assert.match(await a.locator('#lappar').textContent(), /Alexander/); await hem(a);
  await a.tap('.parti:nth-child(1) .oppna'); assert.doesNotMatch(await a.locator('#lappar').textContent(), /Alexander/); assert.equal(await a.locator('#hylla button').count() > 0, true); await hem(a);
  // Två partier på samma mobil sparas var för sig
  for (let i = 0; i < 2; i++) { await a.tap('#tillLokal'); if (i) await a.locator('.typ').nth(1).tap(); await a.tap('#startaLokal'); await lagg(a); if (!i) await lagg(a); else await a.waitForTimeout(1200); await hem(a); }
  r = await rader(a); console.log(r); assert.equal(r.length, 4); assert.equal(await a.locator('.typen:has-text("Samma mobil")').count(), 2);
  await a.evaluate(() => { for (const [i, k] of Object.keys(localStorage).filter((k) => /^rum[A-Z]{5}$/.test(k)).entries()) { const r = JSON.parse(localStorage.getItem(k)); r.senast = Date.now() - [7, 200][i] * 60000; localStorage.setItem(k, JSON.stringify(r)); } }); await a.reload(); await a.waitForTimeout(400); assert.deepEqual((await rader(a)).map((x) => x[2]).sort(), ['3 tim sedan', '7 min sedan', 'nyss', 'nyss']);
  for (const [w, h] of [[390, 844], [375, 667], [360, 640], [1280, 800]]) {
    await a.setViewportSize({ width: w, height: h }); await a.waitForTimeout(1700); await a.screenshot({ path: `${ut}/partier-${w}.png`, fullPage: true });
    const m = await a.evaluate(() => [document.documentElement.scrollWidth - innerWidth, ...[...document.querySelectorAll('.parti')].map((p) => Math.max(p.querySelector('.kant').getBoundingClientRect().right - p.querySelector('.pil').getBoundingClientRect().left, p.querySelector('.vem').getBoundingClientRect().right - p.querySelector('.kant').getBoundingClientRect().left))]);
    assert.ok(m.every((x) => x <= 0.5), w + ' spill ' + m);
  }
  await a.setViewportSize({ width: 390, height: 844 });
  await a.tap('.parti:has-text("Alexander") .ikon'); await a.waitForTimeout(500); await a.screenshot({ path: `${ut}/tabort.png` }); await a.tap('#ark .knapp:has-text("Avbryt")'); assert.equal((await rader(a)).length, 4);
  await a.tap('.parti:has-text("Alexander") .ikon'); await a.tap('#ark .knapp.ljus'); assert.equal((await rader(a)).length, 3);
  await a.reload(); await a.waitForTimeout(500); assert.equal((await rader(a)).length, 3, 'borttaget kommer inte tillbaka');
  await a.tap('.parti:has-text("Samma mobil") .ikon'); await a.tap('#ark .knapp.ljus'); assert.equal((await rader(a)).length, 2);
  assert.equal(await a.locator('.grupp').count(), 0, 'inga rubriker när alla pågår');
  // Rummet raderas av städningen: raden försvinner
  const r3 = await skapa(a, 'Anna'); await a.tap('#lamnaLobby'); await a.waitForTimeout(350); assert.equal((await rader(a)).length, 3);
  assert.deepEqual(await a.locator('.grupp').allTextContents(), ['Pågår', 'Väntar på spelare']); assert.equal((await rader(a))[2][1], 'Väntar'); await a.waitForTimeout(400); await a.screenshot({ path: `${ut}/grupper.png`, fullPage: true });
  await a.evaluate((x) => localStorage.removeItem('rum' + x), r3); await a.reload(); await a.waitForTimeout(500); assert.equal((await rader(a)).length, 2);
  // Annan enhet blir samma spelare
  await a.tap('#tillNat'); await a.tap('#tillEnhet'); await a.tap('#nyFlytt'); await a.locator('#flyttRuta').waitFor(); const kod = await a.locator('#flyttVisad').textContent(); await a.waitForTimeout(400); await a.screenshot({ path: `${ut}/enhet.png` });
  const z = await ny(); await z.tap('#tillNat'); await z.tap('#tillEnhet'); await z.fill('#flyttKod', 'QQQQQQQQ'); await z.tap('#hamtaFlytt'); await z.waitForTimeout(350); assert.match(await z.locator('#enhetInfo').textContent(), /stämmer inte/);
  await z.fill('#flyttKod', kod.toLowerCase()); await z.tap('#hamtaFlytt'); await z.locator('.parti').first().waitFor(); await z.waitForTimeout(300);
  r = await rader(z); console.log('andra enheten', r); assert.deepEqual(r.map((x) => x[0]), ['Kim']); await z.tap('.oppna'); assert.match(await z.locator('#status').textContent(), /^Din tur/);
  // Sparat från den äldre versionen, och många partier
  const g = await ny('?tom'); await g.evaluate(() => { localStorage.setItem('hs-parti', JSON.stringify({ deltagare: [{ namn: 'Bo' }, { namn: 'Li' }], drag: [] })); }); await g.reload(); await g.tap('.oppna'); assert.equal(await g.locator('#hylla button').count(), 21); await lagg(g); await hem(g);
  assert.equal((await rader(g)).length, 1); await g.evaluate(() => { const p = JSON.parse(localStorage.getItem('hs-partier'))[0]; localStorage.setItem('hs-partier', JSON.stringify([1, 2, 3, 4, 5, 6].map((id) => ({ ...p, id })))); }); await g.reload();
  assert.equal((await rader(g)).length, 3); await g.tap('text=Visa alla 6 st'); assert.equal((await rader(g)).length, 6);
  console.log('fel:', fel); assert.equal(fel.length, 0); await b.close(); console.log('Partilistan klar');
})().catch((e) => { console.error(e); process.exit(1); });
