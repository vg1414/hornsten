// Provar reglerna för chatt, mina, flytt, senast och admin mot riktiga Firebase, i ett eget testrum. Kör: node test/nyaregler.test.cjs <port>
const assert = require('assert/strict'), { chromium } = require(require('os').homedir() + '/.local/lib/pw/node_modules/playwright-core');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/chromium' });
  const ny = async () => { const s = await (await b.newContext()).newPage(); await s.goto(`http://localhost:${process.argv[2]}/`); return s; };
  // op: [metod, väg, värde]. MIG byts mot eget id, TID mot serverns tid.
  const prova = (s, op) => s.evaluate(async ([metod, vag, varde]) => {
    const n = await (await import('/js/nat.js')).anslut(), D = await import('https://www.gstatic.com/firebasejs/10.12.0/firebase-database.js'), db = D.getDatabase();
    const byt = (v) => (v === 'MIG' ? n.uid : v === 'TID' ? D.serverTimestamp() : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, byt(x)])) : v);
    const r = D.ref(db, vag.replaceAll('MIG', n.uid));
    try { if (metod === 'las') await D.get(r); else await D.set(r, byt(varde)); return true; } catch (e) { if (/permission/i.test(e.message + e.code)) return false; throw e; }
  }, op);
  const a = await ny(), k = await ny(), u = await ny();
  const kod = await a.evaluate(async () => (await import('/js/nat.js')).skapaRum('§Test A')); await k.evaluate(async (x) => (await import('/js/nat.js')).gaMed(x, '§Test K'), kod);
  const uidA = await a.evaluate(async () => (await (await import('/js/nat.js')).anslut()).uid), f = 'QX' + Array.from({ length: 6 }, () => 'ABCDEFGH'[Math.random() * 8 | 0]).join('');
  const m = { uid: 'MIG', text: 'Hej', tid: 'TID' }, flytt = { uid: 'MIG', token: 't', namn: 'A', tid: 'TID' };
  let fel = 0, antal = 0;
  for (const [namn, s, vantat, ...op] of [
    ['medlem skriver', a, true, 'satt', `chatt/${kod}/m1`, m], ['medlem läser', k, true, 'las', `chatt/${kod}`], ['medlem väcker notis', a, true, 'satt', `chattsignal/${kod}`, 'TID'],
    ['utomstående läser chatt', u, false, 'las', `chatt/${kod}`], ['utomstående skriver', u, false, 'satt', `chatt/${kod}/m2`, m], ['utomstående väcker notis', u, false, 'satt', `chattsignal/${kod}`, 1],
    ['ändra meddelande', a, false, 'satt', `chatt/${kod}/m1`, { ...m, text: 'Annat' }], ['radera meddelande', a, false, 'satt', `chatt/${kod}/m1`, null], ['skriva i annans namn', k, false, 'satt', `chatt/${kod}/m3`, { ...m, uid: uidA }],
    ['för långt', a, false, 'satt', `chatt/${kod}/m4`, { ...m, text: 'x'.repeat(201) }], ['falsk tid', a, false, 'satt', `chatt/${kod}/m5`, { ...m, tid: 1 }], ['extra fält', a, false, 'satt', `chatt/${kod}/m6`, { ...m, x: 1 }], ['läsa alla chattar', a, false, 'las', 'chatt'],
    ['egen läst', a, true, 'satt', `rum/${kod}/last/MIG`, 'TID'], ['annans läst', k, false, 'satt', `rum/${kod}/last/${uidA}`, 'TID'], ['senast', k, true, 'satt', `rum/${kod}/senast`, 'TID'], ['utomstående senast', u, false, 'satt', `rum/${kod}/senast`, 'TID'],
    ['egen lista', a, true, 'satt', `mina/MIG/${kod}`, 5], ['läsa egen lista', a, true, 'las', 'mina/MIG'], ['läsa annans lista', k, false, 'las', `mina/${uidA}`], ['tömma egen rad', a, true, 'satt', `mina/MIG/${kod}`, null],
    ['skapa flyttkod', a, true, 'satt', `flytt/${f}`, flytt], ['skriva över flyttkod', k, false, 'satt', `flytt/${f}`, flytt], ['lista flyttkoder', k, false, 'las', 'flytt'], ['läsa med rätt kod', k, true, 'las', `flytt/${f}`], ['ta bort använd kod', k, true, 'satt', `flytt/${f}`, null],
    ['läsa om någon har notiser', k, true, 'las', `harnotis/${uidA}`], ['ändra vem som har notiser', a, false, 'satt', 'harnotis/MIG', true], ['lista alla med notiser', a, false, 'las', 'harnotis'], ['göra sig till admin', a, false, 'satt', 'admin/MIG', true], ['läsa sin adminrad', a, true, 'las', 'admin/MIG'], ['läsa alla rum', a, false, 'las', 'rum'],
  ]) { antal++; const r = await prova(s, op); if (r !== vantat) { fel++; console.log('FEL', namn, r); } }
  for (const s of [a, k]) await prova(s, ['satt', `rum/${kod}/spelare/MIG`, null]);
  await b.close(); assert.equal(fel, 0); console.log(antal, 'regelprov stämmer');
})().catch((e) => { console.error(String(e).slice(0, 500)); process.exit(1); });
