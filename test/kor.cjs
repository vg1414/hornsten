// Kör testerna samtidigt mot en egen tillfällig server och skriver bara ut det som är fel.
//   node test/kor.cjs            snabbt: räcker för små ändringar
//   node test/kor.cjs allt       alla tester utan nät: före större publiceringar
//   node test/kor.cjs utmaning   bara de tester vars namn innehåller ordet
//   node test/kor.cjs firebase   mot riktiga Firebase: när js/nat.js, reglerna eller tjänsten ändrats
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), { spawn } = require('child_process');
const rot = path.join(__dirname, '..'), typ = process.argv[2] || 'snabb', ut = fs.mkdtempSync(path.join(os.tmpdir(), 'hornsten-'));
// Regeltestet spelar hundratals partier och behövs bara när reglerna eller datorspelaren ändrats.
const regler = typ === 'allt' || /js\/(regler|dator)\.js/.test(require('child_process').execSync('git status --porcelain', { cwd: rot }) + '');
const SNABB = [...(regler ? ['regler.test.js'] : []), 'notis.test.js', 'webb.test.cjs 360', 'webb.test.cjs dator', 'partier.test.cjs', 'utmaning.test.cjs', 'bjud.test.cjs', 'delad.test.cjs', 'skimmer.test.cjs', 'vrid.test.cjs', 'vyer.test.cjs', 'svep.test.cjs', 'snabbt.test.cjs', 'uppdatera.test.cjs', 'fest.test.cjs'];
const ALLT = {  snabb: SNABB, allt: ['webb.test.cjs 390', 'webb.test.cjs nat', ...SNABB, 'webb.test.cjs 375', 'offline.test.cjs', 'admin.test.cjs', 'film.test.cjs'],
  firebase: ['nyaregler.test.cjs', 'byte.test.cjs', 'chatt.test.cjs', 'utmaning-firebase.test.cjs', 'bjud-firebase.test.cjs', 'hopp.test.cjs', 'notiskedja.test.cjs', 'firebase.test.cjs'] };
const LISTA = ALLT[typ] || [...ALLT.allt, 'regler.test.js', ...ALLT.firebase].filter((t, i, l) => t.includes(typ) && l.indexOf(t) === i);
if (!LISTA.length && typ !== 'laddar') { console.error('Inget test heter så'); process.exit(2); }
const MIME = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
// Varje test tar en egen webbläsare. Är minnet knappt går det fortare att köra två i taget än fyra.
const ledigt = +(/MemAvailable:\s+(\d+)/.exec(fs.readFileSync('/proc/meminfo', 'utf8'))?.[1] || 8e6) / 1e6;
const START = new Date().toUTCString();
const server = http.createServer((q, s) => {
  const f = path.join(rot, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!f.startsWith(rot + path.sep) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Last-Modified': START, 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(s);
}).listen(0, '127.0.0.1', async () => {
  const port = server.address().port, start = Date.now(), ko = [...LISTA]; let fel = 0;
  const sek = (t) => Math.round((Date.now() - t) / 1000) + ' s';
  const en = (rad) => new Promise((klar) => {
    const [fil, del] = rad.split(' '), t = Date.now(), arg = fil === 'film.test.cjs' ? [ut] : [port, ut, ...(del ? [del] : [])];
    const p = spawn(process.execPath, [path.join(__dirname, fil), ...arg], { cwd: rot }); let text = '';
    p.stdout.on('data', (d) => { text += d; }); p.stderr.on('data', (d) => { text += d; });
    const vakt = setTimeout(() => p.kill(), 300000);
    p.on('close', (kod) => { clearTimeout(vakt); console.log(kod === 0 ? 'ok ' : 'FEL', rad, sek(t)); if (kod !== 0) { fel++; console.log(text.replace(/\x1b\[\d+m/g, '').split('\n').filter((r) => r.trim() && !/^\s+(['\d-]|at .*node:)|^\s+- (waiting|retrying|element)/.test(r)).filter((r, i, l) => i >= l.findIndex((q) => /Error|exceeded|FEL/.test(q))).slice(0, 8).join('\n').slice(0, 700)); } klar(); });
  });
  await en('laddar.test.cjs');
  if (fel) { server.close(); process.exit(1); }
  await Promise.all(Array.from({ length: typ === 'firebase' || ledigt < 3.5 ? 2 : 4 }, async () => { while (ko.length) await en(ko.shift()); }));
  console.log(fel ? `${fel} FEL` : 'Allt klart', sek(start), 'bilder:', ut); server.close(); process.exit(fel ? 1 : 0);
});
