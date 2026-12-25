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
  await text('Få notis'); await r.locator('button').tap(); await text('En testnotis kommer'); await text('Notiser är på');
  await s.waitForTimeout(1500); await s.screenshot({ path: process.argv[3] + '/notispa.png' });
  await s.reload(); await text('Notiser är på'); await r.locator('button').tap(); await text('Få notis'); await s.reload(); await text('Få notis');
  await r.locator('button').tap(); await text('En testnotis kommer'); await s.waitForTimeout(7000);
  await b.close(); console.log('Notisvalet fungerar');
})().catch((e) => { console.error(String(e).slice(0, 500)); process.exit(1); });
