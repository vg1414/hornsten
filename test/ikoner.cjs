// Ritar appens ikoner och delningsbild. Kör: node test/ikoner.cjs <port>
const { chromium } = require(require('os').homedir() + '/.local/lib/pw/node_modules/playwright-core');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/chromium' }), s = await b.newPage(); await s.goto(`http://localhost:${process.argv[2]}/`);
  for (const [namn, w, h] of [['h-180', 180, 180], ['h-192', 192, 192], ['h-512', 512, 512], ['dela', 1200, 630]]) {
    const u = await s.evaluate(async ([w, h]) => {
      const { ritaMarke } = await import('/js/glas.js'), c = document.createElement('canvas'); c.width = w; c.height = h;
      const x = c.getContext('2d'), m = Math.min(w, h), g = x.createRadialGradient(w / 2, h * 0.42, 0, w / 2, h / 2, Math.max(w, h) * 0.72);
      g.addColorStop(0, '#3b4152'); g.addColorStop(1, '#101115'); x.fillStyle = g; x.fillRect(0, 0, w, h);
      const st = m * (w === h ? 0.6 : 0.56), vid = w === h ? (w - st) / 2 : 110;
      x.save(); x.translate(vid, (h - st) / 2); ritaMarke(x, st); x.restore();
      if (w !== h) { x.fillStyle = '#f1efea'; x.font = '680 104px system-ui'; x.fillText('Hörnsten', 520, 325); x.fillStyle = '#a3a19c'; x.font = '34px system-ui'; x.fillText('Bygg hörn mot hörn. 2–4 spelare.', 525, 392); }
      return c.toDataURL().split(',')[1];
    }, [w, h]);
    require('fs').writeFileSync(`${namn}.png`, Buffer.from(u, 'base64'));
  }
  await b.close();
})();
