// Slår på, laddar om, stänger av och slår på notiser igen med en påhittad notisadress. Kör: node test/notisval.test.cjs <port> <bildmapp>
const assert = require('assert/strict'), crypto = require('crypto'), { chromium } = require(require('os').homedir() + '/.local/lib/pw/node_modules/playwright-core');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/chromium' }), c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }), s = await c.newPage();
  const e = crypto.createECDH('prime256v1'), k = { endpoint: 'https://fcm.googleapis.com/fcm/send/pahittad-' + Date.now(), keys: { p256dh: e.generateKeys().toString('base64url'), auth: crypto.randomBytes(16).toString('base64url') } };
  await s.addInitScript((k) => {
    Object.defineProperty(Notification, 'permission', { get: () => localStorage.lov || 'default' }); Notification.requestPermission = async () => (localStorage.lov = 'granted');
    PushManager.prototype.getSubscription = async () => ({ toJSON: () => k, unsubscribe: async () => true });
  }, k);
  await s.goto(`http://localhost:${process.argv[2]}/`); const r = s.locator('#start .notisval'), text = async (t) => { await s.locator(`#start .notisval:has-text("${t}")`).waitFor({ timeout: 15000 }); };
  const lage = async (v) => s.locator(`#start .notisrad[aria-checked=${v}]:not([disabled])`).waitFor({ timeout: 15000 }), bild = (n) => s.screenshot({ path: `${process.argv[3]}/${n}.png` });
  await lage(false); const h = (await r.boundingBox()).height; await s.waitForTimeout(1800); await bild('notisav'); await r.locator('button').tap();
  await lage(true); await text('Testnotis om 5'); await text('Notis när det'); assert.equal((await r.boundingBox()).height, h); await bild('notispa');
  await s.reload(); await lage(true); await r.locator('button').tap(); await lage(false); await s.reload(); await lage(false);
  await r.locator('button').tap(); await lage(true); await s.waitForTimeout(6500);
  await b.close(); console.log('Notisvalet fungerar');
})().catch((e) => { console.error(String(e).slice(0, 500)); process.exit(1); });
