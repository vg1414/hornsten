// Rummet, samma mobil, utmaningen, menyn, reglerna och resultatet: rätt innehåll, och bara det nya rör sig. Kör: node test/vyer.test.cjs <port> <bildmapp>
const assert = require('assert/strict'), { chromium } = require(require('os').homedir() + '/.local/lib/pw/node_modules/playwright-core');
const [, , port, ut] = process.argv, bas = `http://localhost:${port}/?testnat`;
(async () => {
  const R = await import('../js/regler.js'), { valjDrag } = await import('../js/dator.js'), b = await chromium.launch({ executablePath: '/usr/bin/chromium' }), fel = [];
  const kontext = async (reducedMotion, viewport = { width: 390, height: 844 }) => {
    const c = await b.newContext({ reducedMotion, viewport, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
    await c.addInitScript(() => { // eget minne per flik, och en räknare för rörelser
      for (const f of ['getItem', 'setItem', 'removeItem']) { const g = Storage.prototype[f]; Storage.prototype[f] = function (k, ...r) { return g.call(String(k).startsWith('hs-') ? sessionStorage : this, k, ...r); }; }
      Object.defineProperty(Notification, 'permission', { get: () => localStorage.lov || 'default' }); Notification.requestPermission = async () => (localStorage.lov = 'granted'); // låtsas att mobilen säger ja till notiser
      PushManager.prototype.getSubscription = async () => ({ toJSON: () => ({ endpoint: 'https://exempel.invalid/', keys: { p256dh: 'x', auth: 'x' } }), unsubscribe: async () => true });
      localStorage.setItem('hs-notistips', 'true'); navigator.share = async () => {}; window.ror = []; document.addEventListener('animationstart', (e) => { const rad = e.target.closest?.('.plats'); if (rad && e.animationName !== 'andas') window.ror.push(e.animationName + ':' + rad.querySelector('.n, input')?.textContent); }, true);
    }); return c;
  };
  const ny = async (c, u = bas) => { const s = await c.newPage(); s.on('pageerror', (e) => fel.push(e.stack)); await s.goto(u); return s; }, bild = (s, n) => s.screenshot({ path: `${ut}/${n}.png` });
  const c = await kontext('no-preference'), rader = (s, id = '#lobbyLista') => s.locator(id + ' .plats').evaluateAll((l) => l.map((r) => [r.querySelector('.n, input').textContent || r.querySelector('input')?.placeholder, r.querySelector('small')?.textContent || '', r.style.getPropertyValue('--c'), r.querySelectorAll('.figur canvas').length].join('|')));

  // Rummet: inget rör sig när det laddas, bara den som kommer in efteråt
  const d = await ny(c); await d.tap('#tillNat'); await d.fill('#namn', 'David'); await d.tap('#skapaRum'); await d.locator('#lobbyLista .plats').first().waitFor(); await d.waitForTimeout(700);
  assert.deepEqual(await rader(d), ['David|Du|var(--f0)|1', 'Ledig plats||var(--f1)|1', 'Ledig plats||var(--f2)|1', 'Ledig plats||var(--f3)|1']); assert.deepEqual(await d.evaluate(() => window.ror), []); assert.ok(await d.locator('#startaNat').isDisabled());
  const kod = await d.locator('#visaKod').textContent(); assert.match(kod, /^[A-Z]{5}$/); assert.equal(await d.locator('#visaKod b').count(), 5);
  const k = await ny(c); await k.tap('#tillNat'); await k.fill('#namn', 'Kim'); await k.fill('#kod', kod); await k.tap('#gaMed'); await k.locator('#lobbyLista .plats:has-text("Kim")').waitFor();
  assert.deepEqual((await rader(k)).slice(0, 2), ['David|Skapade rummet|var(--f0)|2', 'Kim|Du|var(--f1)|2'], 'två spelare har två färger var'); assert.equal(await k.locator('#lobbyLista .typ').count(), 0, 'bara den som skapade rummet ändrar');
  assert.equal(await d.locator('.notisrad:visible').count(), 0, 'ingen notisrad i Rummet');
  await d.bringToFront(); await d.waitForTimeout(150); await bild(d, 'vyer-kommer-in'); await d.waitForTimeout(700); assert.ok((await d.evaluate(() => window.ror)).every((x) => /:Kim$/.test(x)) && (await d.evaluate(() => window.ror.length)) > 0, 'bara Kim rör sig');
  await d.evaluate(() => { window.ror = []; document.querySelector('#lobbyLista .plats').dataset.kvar = 1; }); await k.evaluate((q) => import('/js/nat.js').then((n) => n.anslut()).then((n) => n.skriv(q, { ['online/' + n.uid]: null })), kod); await d.waitForTimeout(300); assert.equal(await d.locator('#lobbyLista [data-kvar]').count(), 1, 'ritas inte om i onödan');
  await d.locator('text=Lägg till dator').first().tap(); await d.locator('#lobbyLista .plats:has-text("Lätt dator")').waitFor(); assert.deepEqual((await rader(d)).slice(0, 3), ['David|Du|var(--f0)|1', 'Kim|Är med|var(--f1)|1', 'Lätt dator|Bra att börja med|var(--f2)|1']);
  for (const namn of ['Medeldator', 'Svår dator']) { await d.locator('#lobbyLista .typ:text("Byt")').tap(); await d.locator(`#lobbyLista .plats:has-text("${namn}")`).waitFor(); } await d.locator('#lobbyLista .typ:text("Byt")').tap(); await d.locator('#lobbyLista .plats:has-text("dator"):not(.tom)').waitFor({ state: 'detached' }); assert.equal(await d.locator('#lobbyLista .tom').count(), 2);

  // Samma mobil: färgerna delas ut i ordning även om en plats i mitten är ledig
  const l = await ny(c); await l.tap('#tillLokal'); await l.evaluate(() => { window.ror = []; }); await l.locator('.typ').nth(3).tap(); assert.deepEqual((await rader(l, '#platser')).map((x) => x.split('|').slice(2).join()), ['var(--f0),1', 'var(--f1),1', 'var(--f3),1', 'var(--f2),1']); await l.waitForTimeout(300); assert.equal(new Set((await l.evaluate(() => window.ror))).size > 0, true); await bild(l, 'vyer-lokal');
  await l.locator('#platser input').first().fill('Bo'); await l.locator('.typ').nth(3).tap(); assert.equal(await l.locator('#platser input').first().inputValue(), 'Bo', 'namnet finns kvar'); await l.tap('#startaLokal'); assert.match(await l.locator('#lappar').textContent(), /Bo[\s\S]*Spelare 2[\s\S]*Lätt dator/);
  // Menyn: staplarna visar rutorna på brädet
  await l.waitForTimeout(1300); await l.locator('#hylla button:not(.nej)').first().dispatchEvent('click'); await l.tap('#lagg'); await l.waitForTimeout(300); await l.tap('#spel [data-ark=meny]'); assert.equal(await l.locator('.stapelrad').count(), 3); assert.equal(await l.locator('.stapelrad .antal').first().textContent(), '5'); assert.ok(await l.locator('#visaResultat').isHidden());

  // Reglerna: alla bilder ritas och rör sig, och stannar när rutan stängs
  await l.tap('#ark [data-ark=regler]'); const matt = () => l.evaluate(() => [...document.querySelectorAll('.regelkort canvas')].map((q) => q.toDataURL().length + q.toDataURL().slice(-400))); await l.waitForTimeout(600); const m1 = await matt(); await l.waitForTimeout(900); const m2 = await matt(); assert.equal(m1.length, 6); assert.ok(m1.filter((x, i) => x !== m2[i]).length >= 3, 'bilderna rör sig'); await bild(l, 'vyer-regler');
  await l.evaluate(() => { window.antal = 0; const f = CanvasRenderingContext2D.prototype.clearRect; CanvasRenderingContext2D.prototype.clearRect = function (...a) { if (this.canvas.dataset.scen) window.antal++; return f.apply(this, a); }; }); await l.touchscreen.tap(195, 8); await l.waitForTimeout(300); await l.evaluate(() => { window.antal = 0; }); await l.waitForTimeout(400); assert.equal(await l.evaluate(() => window.antal), 0, 'stannar');

  // Utmaningen: kedjan har rätt antal bitar, och biten landar när man antar
  const e = await ny(c); await e.tap('#tillNat'); await e.fill('#namn', 'Eva'); await e.tap('#utmanAntal button:text("3")'); await e.tap('#utmana'); await e.locator('#utmBild:has-text("1 av 3 är med")').waitFor(); assert.equal(await e.locator('#utmBild .vantar').count(), 2); assert.ok(await e.locator('#delaKod').isHidden());
  const ek = (await e.evaluate(() => location.hash)).slice(1, 6), f = await ny(c, bas + '#' + ek + '-utmaning'); await f.locator('#utmanadRubrik:has-text("Eva utmanar dig")').waitFor(); assert.equal(await f.locator('#utmanadBild .din').count(), 1); assert.equal(await f.locator('#utmanadBild canvas').count(), 4); await f.waitForTimeout(500); await bild(f, 'vyer-utmanad');
  await f.fill('#utmanadNamn', 'Fia'); await f.tap('#anta'); await f.locator('#utmanadBild.landar').waitFor({ timeout: 3000 }); await f.locator('#utmBild:has-text("2 av 3 är med")').waitFor(); assert.deepEqual((await rader(f)).slice(0, 2), ['Eva|Utmanar|var(--f0)|1', 'Fia|Du|var(--f1)|1']);
  await e.bringToFront(); await e.locator('#utmBild:has-text("2 av 3 är med")').waitFor(); assert.equal(await e.locator('#utmBild .ny').count(), 1, 'den nya biten landar i kedjan');
  // Notisraden: finns på startsidan, och för den som väntar på en utmaning utan notiser. Den står kvar när man slår på den.
  const rad = e.locator('#lobby .notisrad'); assert.ok(await rad.isVisible()); assert.equal(await rad.getAttribute('aria-checked'), 'false'); await bild(e, 'vyer-utmaning-notis'); await rad.tap(); await e.locator('#lobby .notisrad[aria-checked=true]:has-text("Testnotis om 5")').waitFor();
  await f.evaluate(() => 1); await e.tap('#lamnaLobby'); assert.ok(await e.locator('#start .notisrad').isVisible()); await e.locator('#partier button').first().tap(); await e.locator('#utmBild:has-text("2 av 3 är med")').waitFor(); assert.equal(await e.locator('.notisrad:visible').count(), 0, 'har man notiser på behövs ingen rad');
  await e.tap('#lamnaLobby'); await e.tap('#tillNat'); assert.equal(await e.locator('.notisrad:visible').count(), 0, 'inte på Var sin mobil');
  await c.close();

  // Resultatet: poängen räknas till rätt summa, alla kvarvarande bitar visas, och bara den som skapade rummet kan starta igen
  const parti = (n, vill) => { for (let i = 0; i < 4000; i++) { const spel = R.nyttSpel(n, true), drag = []; while (!spel.klar) { const v = valjDrag(spel, 'latt'); drag.push(R.dragTillText(v)); R.utfor(spel, v); } const res = R.resultat(spel); if (vill(res, spel)) return { drag, res, spel }; } throw new Error('hittade inget parti'); };
  const fall = [['bonus', 2, (r) => r.some((x) => x.delar.some((q) => q.alla)) && r[0].summa !== r[1].summa, 'jag', 'no-preference'], ['minsta', 4, (r) => r[0].delar[0].liten && r[1].plats !== 1, 'jag', 'no-preference'], ['delad', 3, (r) => r[1].plats === 1, 'g1', 'no-preference'], ['lugn', 4, (r) => r[1].plats !== 1, 'jag', 'reduce']];
  await Promise.all(fall.map(async ([namn, n, vill, vard, lugn]) => {
    const { drag, res, spel } = parti(n, vill), folk = ['David', 'Kim', 'Alexandra Maj', 'Elis'].slice(0, n), c2 = await kontext(lugn, { width: 360, height: 640 }), s = await c2.newPage(); s.on('pageerror', (x) => fel.push(x.stack));
    await c2.addInitScript(([namn, drag, folk, vard]) => { if (localStorage.getItem('rumFESTA')) return; const id = (i) => (i ? 'g' + i : 'jag'); sessionStorage.uid = 'jag'; localStorage.setItem('hs-namn', '"David"'); localStorage.setItem('hs-rumlista', JSON.stringify({ FESTA: { tid: 1, festad: 1 } }));
      localStorage.setItem('rumFESTA', JSON.stringify({ vard, skapad: 1, senast: 1, spelare: Object.fromEntries(folk.map((q, i) => [id(i), { namn: q, tid: i + 1 }])), spel: { omgang: 1, snabbt: true, deltagare: folk.map((q, i) => ({ namn: q, uid: id(i) })) }, drag: { 1: Object.fromEntries(drag.map((q, i) => [i, q])) } })); }, [namn, drag, folk, vard]);
    await s.goto(bas + '#FESTA'); await s.locator('#ark .res').first().waitFor({ timeout: 8000 }); await s.waitForTimeout(lugn === 'reduce' ? 300 : 900); await bild(s, `vyer-resultat-${namn}-1`); await s.waitForTimeout(lugn === 'reduce' ? 0 : 4200); await bild(s, `vyer-resultat-${namn}-2`);
    const tal = (x) => (x < 0 ? '−' + -x : x > 0 ? '+' + x : '0'), forst = res.filter((x) => x.plats === 1);
    assert.deepEqual(await s.locator('.res').evaluateAll((l) => l.map((r) => [r.querySelector('.n').textContent, r.querySelector('.s').textContent, r.querySelectorAll('.kvarna canvas').length, r.querySelectorAll('.krona').length])), res.map((x) => [folk[x.deltagare], tal(x.summa), x.delar.reduce((t, q) => t + spel.kvar[q.farg].size, 0), x.plats === 1 ? 1 : 0]), namn);
    assert.equal(await s.locator('.res .bonus').count(), res.reduce((t, x) => t + x.delar.filter((q) => q.alla).length + x.delar.filter((q) => q.liten).length, 0)); assert.match(await s.locator('#ark h3').textContent(), forst.length > 1 ? /^Delad seger/ : new RegExp(`vann med ${res[0].summa - res[1].summa} poäng`));
    const lador = await s.locator('.bonusar').evaluateAll((l) => l.map((q) => [...q.children].map((x) => { const m = x.getBoundingClientRect(); return [Math.round(m.left), Math.round(m.width), Math.round(m.top)]; }))); for (const l of lador) for (let i = 1; i < l.length; i++) { assert.deepEqual(l[i].slice(0, 2), l[0].slice(0, 2), 'bonusarna står rakt under varandra'); assert.ok(l[i][2] > l[i - 1][2]); }
    assert.equal(await s.locator('.bonusar .prick').count(), n === 2 ? await s.locator('.bonus').count() : 0);
    assert.equal(await s.locator('#ark .knapp:has-text("Spela igen")').count(), vard === 'jag' ? 1 : 0); assert.equal(await s.locator('#ark .vantar:has-text("Kim kan starta en ny omgång")').count(), vard === 'jag' ? 0 : 1);
    const o = await s.evaluate(() => { const a = document.querySelector('#ark'); return a.scrollWidth - a.clientWidth; }); assert.equal(o, 0, 'ryms i sidled'); await c2.close();
  }));
  assert.deepEqual(fel, []); await b.close(); console.log('Vyerna stämmer');
})().catch((e) => { console.error(String(e.stack).slice(0, 900)); process.exit(1); });
