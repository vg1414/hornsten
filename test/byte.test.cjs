// Provar mot riktiga Firebase att en annan enhet kan ta över en spelare. Kör: node test/byte.test.cjs <port>
const assert = require('assert/strict'), { chromium } = require(require('os').homedir() + '/.local/lib/pw/node_modules/playwright-core');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/chromium' });
  const ny = async () => { const s = await (await b.newContext()).newPage(); await s.goto(`http://localhost:${process.argv[2]}/`); return s; };
  const auth = `const SDK='https://www.gstatic.com/firebasejs/10.12.0/'; const n = await (await import('/js/nat.js')).anslut(); const A = await import(SDK+'firebase-auth.js'); const auth = A.getAuth();`;
  const kor = (s, kod, arg) => s.evaluate(([k, x]) => new (Object.getPrototypeOf(async () => {}).constructor)('x', k)(x), [auth + kod, arg]);
  const ett = await ny(), tva = await ny();
  const v = await kor(ett, 'return { uid: n.uid, token: auth.currentUser.refreshToken }'), fore = await kor(tva, 'return n.uid'); assert.notEqual(v.uid, fore);
  await kor(tva, "const N = await import('/js/nat.js'); await N.bytSpelare(A, auth, auth.config.apiKey, x.uid, x.token)", v);
  for (let i = 0; i < 2; i++) { await tva.reload(); assert.equal(await kor(tva, 'await auth.currentUser.getIdToken(true); return n.uid'), v.uid); }
  const kod = await kor(tva, "return (await import('/js/nat.js')).skapaRum('§Test')");
  assert.ok(await kor(ett, "await auth.currentUser.getIdToken(true); const r = await n.las(x); await n.skriv(x, { ['spelare/' + n.uid]: null }); return r.vard === n.uid", kod));
  await b.close(); console.log('Båda enheterna är samma spelare');
})().catch((e) => { console.error(String(e).slice(0, 500)); process.exit(1); });
