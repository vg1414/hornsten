// Provar kedjan mobil → Firebase → tjänsten → notistjänst, och att tjänsten lägger datorns drag.
// Notisadressen är påhittad: Google svarar 404/410 och tjänsten ska då ta bort den. Kör: node test/notiskedja.test.cjs <port>
const os = require('os'), assert = require('assert/strict'), crypto = require('crypto');
const { chromium } = require(os.homedir() + '/.local/lib/pw/node_modules/playwright-core');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/chromium' }), fel = [];
  const ny = async (hash = '') => { const c = await b.newContext({ reducedMotion: 'reduce', viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); await c.addInitScript(() => localStorage.setItem('hs-notistips', 'true')); const s = await c.newPage(); s.on('pageerror', (e) => fel.push(e.stack)); await s.goto(`http://localhost:${process.argv[2]}/${hash}`); return s; };
  const gomd = (s) => s.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
  const x = await ny(); await x.tap('#tillNat'); await x.fill('#namn', '§Xena'); await x.tap('#skapaRum'); await x.locator('#lobbyLista .plats').first().waitFor();
  const kod = await x.locator('#visaKod').textContent(), y = await ny('#' + kod); await y.fill('#namn', '§Ylva'); await y.tap('#gaMed'); await y.locator('#lobbyLista .plats').first().waitFor();
  const e = crypto.createECDH('prime256v1'), m = { endpoint: 'https://fcm.googleapis.com/fcm/send/pahittad-' + Date.now(), p256dh: e.generateKeys().toString('base64url'), auth: crypto.randomBytes(16).toString('base64url') };
  await y.evaluate(async (m) => (await (await import('/js/nat.js')).anslut()).sparaPush(m), m); console.log('notisadress sparad');
  // Utomstående får varken läsa adresser eller skicka signaler.
  const u = await ny(); console.log('utomstående:', await u.evaluate(async (kod) => {
    const n = await (await import('/js/nat.js')).anslut(), D = await import('https://www.gstatic.com/firebasejs/10.12.0/firebase-database.js'), db = D.getDatabase(), ut = [];
    for (const f of [() => D.get(D.ref(db, 'push')), () => D.get(D.ref(db, 'signal')), () => D.set(D.ref(db, 'signal/' + kod), 1), () => D.set(D.ref(db, 'push/nagonannan'), { endpoint: 'https://a', p256dh: 'a', auth: 'a' })]) ut.push(await f().then(() => 'TILLÅTET', () => 'nekat'));
    return ut.join(' ');
  }, kod));
  await x.locator('#lobbyLista .plats:has-text("Ylva")').waitFor(); await x.locator('text=Lägg till dator').first().tap(); await x.locator('#lobbyLista .plats:has-text("Lätt dator")').waitFor();
  await x.tap('#startaNat'); await x.locator('#hylla button').first().waitFor(); await gomd(y); await x.waitForTimeout(800);
  const lagg = async (s) => { await s.locator('#hylla button:not(.nej)').first().dispatchEvent('click'); await s.locator('#lagg').tap(); };
  await lagg(x); await x.locator('#status:has-text("Ylva spelar")').waitFor({ timeout: 8000 });
  await x.waitForTimeout(5000); console.log('Xena har lagt i', kod, '– Ylva är borta');
  // Ylva lägger och alla stänger direkt: tjänsten ska lägga datorns drag.
  await lagg(y); await y.waitForTimeout(400); await x.context().close(); await y.context().close();
  let antal = 0; const t = Date.now();
  while (Date.now() - t < 40000 && antal < 3) { await u.waitForTimeout(1500); antal = await u.evaluate(async (k) => Object.keys((await (await (await import('/js/nat.js')).anslut()).las(k)).drag?.[1] || {}).length, kod); }
  console.log('drag efter att alla stängt:', antal, 'efter', Math.round((Date.now() - t) / 1000), 's'); assert.ok(antal >= 3); assert.deepEqual(fel, []);
  await b.close(); console.log('Kedjan fungerar');
})().catch((e) => { console.error(e); process.exit(1); });
