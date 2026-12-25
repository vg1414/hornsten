// Laddas sidorna utan fel? Körs först, så att ett enkelt fel syns på ett par sekunder. Kör: node test/laddar.test.cjs <port>
const { chromium } = require(require('os').homedir() + '/.local/lib/pw/node_modules/playwright-core');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/chromium' }), fel = [];
  for (const u of ['', 'admin.html?testadmin']) { const s = await b.newPage(); s.on('pageerror', (e) => fel.push(e.stack || String(e))); await s.goto(`http://localhost:${process.argv[2]}/${u}`); await s.waitForTimeout(400); if (!u) { await s.click('#tillLokal', { timeout: 2000 }).catch(() => {}); if (!(await s.locator('.typ').count())) fel.push('Knapparna på startsidan svarar inte'); } }
  await b.close(); if (fel.length) { console.log(fel.join('\n').slice(0, 900)); process.exit(1); }
})();
