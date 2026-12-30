// Svep från vänsterkanten för att backa. Kör: node test/svep.test.cjs <port> <bildmapp>
const assert = require('assert/strict'), { chromium } = require(require('os').homedir() + '/.local/lib/pw/node_modules/playwright-core');
const [, , port, ut] = process.argv;
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/chromium' }), fel = [];
  const c = await b.newContext({ viewport: { width: 375, height: 700 }, hasTouch: true, isMobile: true }), s = await c.newPage(); s.on('pageerror', (e) => fel.push(e.stack));
  await s.goto(`http://localhost:${port}/?testnat`); const cdp = await c.newCDPSession(s);
  const skicka = (type, ...p) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p.map(([x, y], id) => ({ x, y, id })) });
  const svep = async (x, y, x2, y2 = y, { ms = 16, mitt, avbryt } = {}) => {
    await skicka('touchStart', [x, y]);
    for (let i = 1; i <= 10; i++) { await skicka('touchMove', [x + (x2 - x) * i / 10, y + (y2 - y) * i / 10]); await s.waitForTimeout(ms); }
    if (mitt) await mitt(); await skicka(avbryt ? 'touchCancel' : 'touchEnd'); await s.waitForTimeout(450);
  };
  const vy = () => s.evaluate(() => [...document.querySelectorAll('.vy')].filter((v) => !v.hidden).map((v) => v.id).join()), stil = (id) => s.evaluate((q) => { const t = document.getElementById(q).style; return t.transform + t.opacity + t.transition; }, id);

  await svep(10, 300, 300); assert.equal(await vy(), 'start', 'startsidan har inget att backa till');
  for (const [knapp, id] of [['#tillLokal', 'lokal'], ['#tillNat', 'nat']]) { await s.tap(knapp); await s.waitForTimeout(400); assert.equal(await vy(), id); await svep(12, 420, 260); assert.equal(await vy(), 'start', id); assert.equal(await stil(id), ''); }
  await s.tap('#tillNat'); await s.fill('#namn', 'Bo'); await s.tap('#skapaRum'); await s.locator('#lobbyLista .plats').first().waitFor(); await s.waitForTimeout(400);
  await svep(12, 420, 260); assert.equal(await vy(), 'start', 'rummet'); assert.equal(await s.evaluate(() => location.hash), ''); assert.ok(await s.locator('#partier button').count(), 'rummet finns kvar i listan');

  await s.tap('#tillLokal'); await s.tap('#startaLokal'); await s.waitForTimeout(1500); assert.equal(await vy(), 'spel');
  const br = await s.locator('#lager').boundingBox(), by = br.y + br.height / 2;
  await svep(10, by, 250, by, { mitt: async () => { assert.match(await stil('spel'), /translateX\(240px\)/, 'följer fingret'); assert.deepEqual(await s.evaluate(() => [innerWidth, visualViewport.width, visualViewport.scale, scrollX]), [375, 375, 1, 0], 'sidan zoomas eller flyttas inte'); await s.screenshot({ path: `${ut}/svep-mitt.png` }); } });
  assert.equal(await vy(), 'start', 'från partiet'); await s.locator('#partier button', { hasText: /Rum|mobil|Bo|Spelare|dator/i }).last().waitFor();
  await s.screenshot({ path: `${ut}/svep-klar.png` });

  await s.tap('#tillLokal'); await s.tap('#startaLokal'); await s.waitForTimeout(1500);
  const kvar = async (vad) => { assert.equal(await vy(), 'spel', vad); assert.equal(await stil('spel'), '', vad + ': står rätt efteråt'); assert.equal(await s.evaluate(() => document.documentElement.className), '', vad); };
  await svep(10, by, 70, by, { ms: 40 }); await kvar('kort långsamt drag');
  await svep(10, by, 250, by, { avbryt: true }); await kvar('avbrutet av systemet');
  await svep(150, by, 350); await kvar('mitt på skärmen');
  await svep(10, by, 40, by + 200); await kvar('neråt');
  await skicka('touchStart', [10, by]); await skicka('touchMove', [120, by]); await skicka('touchStart', [120, by], [200, by + 60]); await skicka('touchEnd'); await s.waitForTimeout(450); await kvar('två fingrar');
  const hy = await s.locator('#hylla button').first().boundingBox(); await svep(20, hy.y + hy.height / 2, 260); await kvar('i hyllan');
  if (await s.locator('#avbryt').isEnabled()) await s.locator('#avbryt').evaluate((k) => k.click());
  await s.locator('#hylla button:not(.nej)').last().dispatchEvent('click'); await s.waitForTimeout(400);
  assert.ok(await s.evaluate(() => import('/js/spelplan.js').then((m) => !!m.vald)), 'en bit är vald'); await svep(10, by, 200); await kvar('vald bit på brädet');
  await s.tap('#spel [data-ark=meny]'); await s.waitForTimeout(300); await svep(10, 600, 300); assert.ok(await s.locator('#ark').isVisible(), 'menyn är öppen'); await kvar('med menyn öppen');
  await s.touchscreen.tap(180, 30); await s.waitForTimeout(400); await svep(10, 30, 300); assert.equal(await vy(), 'start', 'med vald bit, från översta raden');
  await s.tap('#tillLokal'); await s.waitForTimeout(400); assert.equal(await vy(), 'lokal', 'knappar fungerar efteråt');
  assert.deepEqual(fel, []); await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
