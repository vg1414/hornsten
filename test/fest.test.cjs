// Inlåst, bonusar och finalen, på partier som spelas fram till rätt ögonblick. Kör: node test/fest.test.cjs <port> <bildmapp>
const assert = require('assert/strict'), { chromium } = require(require('os').homedir() + '/.local/lib/pw/node_modules/playwright-core');
const [, , port, ut] = process.argv;
(async () => {
  const R = await import('../js/regler.js'), { valjDrag } = await import('../js/dator.js');
  // Leta fram partier: någon låses in mitt i, någon lägger allt med minsta sist innan partiet är slut.
  const hitta = (villkor) => { for (let n = 0; n < 6000; n++) { const s = R.nyttSpel(2, true), drag = []; while (!s.klar) { const fore = [...s.fast], d = valjDrag(s, n % 3 ? 'medel' : 'latt'); drag.push(R.dragTillText(d)); const f = R.utfor(s, d); if (villkor(s, f, fore)) return drag; } } throw new Error('hittade inget parti'); };
  const last = hitta((s, f, fore) => !s.klar && s.kvar[f].size && s.fast.filter((x, i) => x && !fore[i] && s.kvar[i].size).length === 1);
  const bonus = hitta((s, f) => !s.klar && !s.kvar[f].size && s.sistaBit[f] === 0);
  const slut = hitta((s) => s.klar && R.resultat(s)[0].summa !== R.resultat(s)[1].summa);
  const b = await chromium.launch({ executablePath: '/usr/bin/chromium' }), fel = [];
  const oppna = async (drag, jag, lugn = 'no-preference') => { // rummet finns redan, sista draget läggs av den andra medan sidan är öppen
    const c = await b.newContext({ reducedMotion: lugn, viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }), s = await c.newPage(); s.on('pageerror', (e) => fel.push(e.stack));
    await c.addInitScript(([drag, jag]) => { if (localStorage.getItem('rumFESTA')) return; localStorage.setItem('hs-notistips', 'true'); localStorage.setItem('hs-namn', '"David"'); sessionStorage.uid = 'u' + jag;
      localStorage.setItem('rumFESTA', JSON.stringify({ vard: 'u0', skapad: 1, senast: 1, spelare: { u0: { namn: 'David', tid: 1 }, u1: { namn: 'Kim', tid: 2 } }, spel: { omgang: 1, snabbt: true, deltagare: [{ namn: 'David', uid: 'u0' }, { namn: 'Kim', uid: 'u1' }] }, drag: { 1: Object.fromEntries(drag.slice(0, -1).map((d, i) => [i, d])) } })); }, [drag, jag]);
    await s.goto(`http://localhost:${port}/?testnat#FESTA`); await s.locator('#hylla > *').first().waitFor(); await s.waitForTimeout(1600);
    await s.evaluate(async ([nr, d]) => (await (await import('/js/nat.js')).anslut()).skriv('FESTA', { ['drag/1/' + nr]: d }), [drag.length - 1, drag.at(-1)]); return s;
  };
  const text = (s) => s.locator('#banderoll').innerText(), bild = (s, n) => s.screenshot({ path: `${ut}/${n}.png` });
  { const s = await oppna(last, 0); await s.locator('#banderoll.last.syns').waitFor({ timeout: 4000 }); const t = await text(s); console.log(t); await s.waitForTimeout(700); await bild(s, 'fest-last'); assert.match(t, /är inlåst[\s\S]*(David|Kim|Du) har \d+ rut/); await s.waitForTimeout(3500); assert.ok(await s.locator('#effekter').isHidden(), 'effekterna slutar'); }
  { const s = await oppna(bonus, 1); await s.locator('#banderoll.bonus.syns').waitFor({ timeout: 4000 }); const t = await text(s); console.log(t); await s.waitForTimeout(450); await bild(s, 'fest-bonus'); assert.match(t, /^\+15/); await s.locator('#banderoll:has-text("+5")').waitFor({ timeout: 4000 }); await s.waitForTimeout(450); await bild(s, 'fest-minsta'); }
  { const spel = R.nyttSpel(2, true); slut.forEach((d) => R.utfor(spel, R.textTillDrag(d))); const vann = R.resultat(spel)[0].deltagare;
    const s = await oppna(slut, vann); await s.locator('#banderoll.final.syns').waitFor({ timeout: 9000 }); const vad = await text(s); for (const [i, ms] of [[0, 350], [1, 450], [2, 700]]) { await s.waitForTimeout(ms); await bild(s, 'fest-final-' + i); } console.log(vad); assert.match(vad, /^Du vann!/);
    await s.locator('#ark .res').first().waitFor({ timeout: 6000 }); await s.waitForTimeout(1500); await bild(s, 'fest-resultat'); await s.reload(); const t = Date.now(); await s.locator('#ark .res').first().waitFor({ timeout: 6000 }); assert.equal(await s.locator('#banderoll.final').count(), 0, 'finalen spelas bara en gång'); console.log('resultat direkt efter', Date.now() - t, 'ms');
    const f = await oppna(slut, 1 - vann); await f.locator('#banderoll.final.syns').waitFor({ timeout: 9000 }); assert.match(await text(f), /^(David|Kim) vann!/); await f.tap('#lagg'); await f.locator('#ark .res').first().waitFor({ timeout: 1000 }); assert.equal(await f.locator('#banderoll.syns').count(), 0, 'otålig: resultatet direkt'); await f.touchscreen.tap(195, 5); await f.waitForTimeout(3500); assert.ok(await f.locator('#ark').isHidden(), 'öppnas inte igen'); await f.tap('#tillLobby'); await f.waitForTimeout(300); assert.ok(await f.locator('#start').isVisible());
    const l = await oppna(slut, vann, 'reduce'); await l.locator('#ark .res').first().waitFor({ timeout: 4000 }); }
  assert.deepEqual(fel, []); await b.close(); console.log('Festen fungerar');
})().catch((e) => { console.error(String(e.stack).slice(0, 800)); process.exit(1); });
