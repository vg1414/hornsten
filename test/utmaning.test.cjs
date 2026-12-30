// Provar utmaningar mot låtsasservern. Kör: node test/utmaning.test.cjs <port> <bildmapp>
const assert = require('assert/strict'), { chromium } = require(require('os').homedir() + '/.local/lib/pw/node_modules/playwright-core');
const [, , port, ut] = process.argv, bas = `http://localhost:${port}/?testnat`;
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/chromium' }), fel = [];
  const c = await b.newContext({ reducedMotion: 'reduce', viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  await c.addInitScript(() => { // eget minne per flik, och delningsrutan sparas i stället för att visas
    for (const f of ['getItem', 'setItem', 'removeItem']) { const g = Storage.prototype[f]; Storage.prototype[f] = function (k, ...r) { return g.call(String(k).startsWith('hs-') ? sessionStorage : this, k, ...r); }; }
    window.delat = []; navigator.share = async (d) => { window.delat.push(d); };
  });
  const ny = async (u = bas) => { const s = await c.newPage(); s.on('pageerror', (e) => fel.push(e.stack)); await s.goto(u); return s; };
  const vanta = (s) => s.waitForTimeout(300), bild = (s, n) => s.screenshot({ path: `${ut}/${n}.png` });
  const utmana = async (s, namn, antal) => { await s.bringToFront(); await s.tap('#tillNat'); await s.fill('#namn', namn); await s.tap(`#utmanAntal button:text("${antal}")`); await s.tap('#utmana'); await s.locator('#lobbyLista .plats').first().waitFor(); await vanta(s); return s.evaluate(() => window.delat.at(-1)); };
  const anta = async (url, namn) => { const s = await ny(url); await s.locator('#utmanadRubrik:has-text("utmanar dig")').waitFor(); if (namn) await s.fill('#utmanadNamn', namn); await s.tap('#anta'); await vanta(s); return s; };
  const rubrik = async (url, text) => { const s = await ny(url); await s.locator(`#utmanadRubrik:has-text("${text}")`).waitFor(); assert.ok(await s.locator('#utmanadForm').isHidden()); await s.close(); };

  // Två spelare, utmanaren har gått till startsidan
  const d = await ny(); await d.tap('#tillNat'); await bild(d, 'utm-nat'); await d.tap('#nat [data-till=start]');
  const l1 = await utmana(d, 'David', 2); console.log(l1); assert.match(l1.text, /^David utmanar dig/); assert.match(l1.url, /#[A-Z]{5}-utmaning$/); await bild(d, 'utm-lobby'); await d.tap('#lamnaLobby'); await vanta(d);
  assert.equal(await d.locator('.parti .lage').textContent(), 'Väntar på svar');
  { const kodD = l1.url.match(/#([A-Z]{5})/)[1], tid = () => d.locator('.parti .tid').textContent(); assert.equal(await tid(), 'nyss'); // hur länge den har väntat
    await d.evaluate((k) => { const r = JSON.parse(localStorage.getItem('rum' + k)); r.skapad -= 3 * 3600000; localStorage.setItem('rum' + k, JSON.stringify(r)); }, kodD); await d.reload(); await vanta(d); assert.equal(await tid(), '3 tim'); await bild(d, 'utm-vantar'); }
  const k = await ny(l1.url); await k.locator('#utmanadRubrik:has-text("David utmanar dig")').waitFor(); await bild(k, 'utm-mottagare'); await k.tap('#anta'); assert.match(await k.locator('#utmanadInfo').textContent(), /namn/);
  await k.fill('#utmanadNamn', 'Kim'); await k.tap('#anta'); await vanta(k); assert.match(await k.locator('#lobbyInfo').textContent(), /David börjar/); await rubrik(l1.url, 'Alla platser är tagna');
  await d.bringToFront(); await vanta(d); assert.match(await d.locator('.parti.min').textContent(), /Kim.*Alla är med/); await d.tap('.oppna'); await d.locator('#status:has-text("Din tur")').waitFor(); await k.locator('#status:has-text("David spelar")').waitFor();
  await k.reload(); await k.locator('#hylla button').first().waitFor(); // länken i adressfältet leder tillbaka till partiet
  const k2 = await ny(l1.url); await k2.locator('#utmanadRubrik:has-text("tagna")').waitFor(); await k2.close();

  // Notistipset kommer en gång efter första draget
  await d.bringToFront(); await d.locator('#hylla button:not(.nej)').first().dispatchEvent('click'); await d.tap('#lagg'); await d.locator('#ark h3:has-text("Få veta när")').waitFor({ timeout: 5000 }); await d.waitForTimeout(500); await bild(d, 'utm-tips'); await d.tap('#ark .knapp:has-text("Klar")'); assert.ok(await d.locator('#ark').isHidden());
  // Fyra spelare med rummet öppet: startar av sig själv, utmanaren först
  const e = await ny(), l2 = await utmana(e, 'Eva', 4); const f = []; for (const n of ['Fia', 'Gun']) f.push(await anta(l2.url, n));
  assert.match(await f[1].locator('#lobbyInfo').textContent(), /Väntar på 1 till/); await e.bringToFront(); await vanta(e); assert.ok(await e.locator('#startaNat').isVisible());
  const h = await ny(l2.url); await h.locator('#utmanadVilka:has-text("Redan med: Fia, Gun")').waitFor(); await h.fill('#utmanadNamn', 'Hans'); await h.tap('#anta'); await e.locator('#hylla button').first().waitFor();
  assert.equal(await e.locator('#lappar .n').allTextContents().then((x) => x.join()), 'Eva,Fia,Gun,Hans');

  // Starta ändå: datorn tar resten, respektive bara de som är med
  const g = await ny(), l3 = await utmana(g, 'Gösta', 4); await anta(l3.url, 'Ida'); await g.bringToFront(); await vanta(g); await g.tap('#startaNat'); await g.waitForTimeout(500); await bild(g, 'utm-anda'); await g.tap('text=Fyll på med datorn'); await g.locator('#hylla button').first().waitFor();
  assert.equal(await g.locator('#lappar .n').allTextContents().then((x) => x.join()), 'Gösta,Ida,Medeldator,Medeldator 2'); await rubrik(l3.url, 'Alla platser är tagna');
  const i = await ny(), l4 = await utmana(i, 'Ivar', 3); await anta(l4.url, 'Jan'); await i.bringToFront(); await vanta(i); await i.tap('#startaNat'); await i.tap('text=Spela utan dem'); await i.locator('#hylla button').first().waitFor(); assert.equal(new Set(await i.locator('#lappar .n').allTextContents()).size, 2);

  // Dra tillbaka
  const m = await ny(), l5 = await utmana(m, 'Mia', 3), o = await anta(l5.url, 'Olle'); await m.bringToFront(); await m.tap('#lamnaLobby'); await vanta(m); await m.tap('.parti .ikon'); assert.match(await m.locator('#ark h3').textContent(), /Dra tillbaka/); await m.tap('#ark .knapp.ljus'); await vanta(m); assert.ok(await m.locator('#partier').isHidden());
  await o.bringToFront(); await vanta(o); assert.match(await o.locator('#lobbyInfo').textContent(), /tillbakadragen/); await rubrik(l5.url, 'tillbakadragen'); await rubrik(bas + '#QQQQQ-utmaning', 'finns inte längre');

  // Två svarar samtidigt på den sista platsen: en får den, den andra får veta det
  const q = await ny(), l6 = await utmana(q, 'Quy', 2); await q.tap('#lamnaLobby'); const r = await ny(l6.url), s = await ny(l6.url); for (const [x, n] of [[r, 'Rut'], [s, 'Sam']]) { await x.locator('#anta:enabled').waitFor(); await x.fill('#utmanadNamn', n); }
  await Promise.all([r, s].map((x) => x.evaluate(() => document.getElementById('anta').click()))); await vanta(r); const inne = []; for (const x of [r, s]) { await x.bringToFront(); await vanta(x); inne.push(await x.locator('#lobby').isVisible()); } console.log('samtidigt, inne:', inne); assert.equal(inne.filter(Boolean).length, 1);

  for (const [w, hh] of [[360, 640], [375, 667], [1280, 800]]) { const z = await ny(); await z.setViewportSize({ width: w, height: hh }); await z.tap('#tillNat'); await vanta(z); assert.ok(await z.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'spill ' + w); await bild(z, 'utm-nat-' + w); await z.close(); }
  console.log('fel:', fel); assert.equal(fel.length, 0); await b.close(); console.log('Utmaningar klara');
})().catch((e) => { console.error(String(e.stack).slice(0, 900)); process.exit(1); });
