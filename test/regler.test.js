import assert from 'node:assert/strict';
import * as R from '../js/regler.js';
import { valjDrag } from '../js/dator.js';
import { MOTIV } from '../js/glas.js';

const d = (bit, x, y, lage = 0) => ({ bit, lage, x, y });
let n = 0;
const test = (namn, f) => { f(); n++; console.log('ok  ' + namn); };

test('21 olika bitar, 89 rutor, 91 lägen', () => {
  assert.equal(R.BITAR.length, 21);
  assert.equal(R.BITAR.reduce((s, b) => s + b.antal, 0), 89);
  assert.equal(R.BITAR.reduce((s, b) => s + b.unika.length, 0), 91);
  const former = new Set(R.BITAR.map((b) => b.lagen.map((l) => JSON.stringify(l)).sort()[0]));
  assert.equal(former.size, 21);
});
test('första biten måste täcka eget hörn', () => {
  const s = R.nyttSpel(4);
  assert.equal(R.hinder(s, 0, [[1, 1]]), 'start');
  assert.equal(R.hinder(s, 0, [[19, 0]]), 'start');
  assert.equal(R.hinder(s, 0, [[0, 0]]), null);
  assert.equal(R.hinder(s, 0, [[-1, 0], [0, 0]]), 'utanfor');
});
test('turordning medsols', () => {
  const s = R.nyttSpel(4);
  R.utfor(s, d(0, 0, 0)); assert.equal(s.tur, 1);
  R.utfor(s, d(0, 19, 0)); assert.equal(s.tur, 2);
  R.utfor(s, d(0, 19, 19)); assert.equal(s.tur, 3);
  R.utfor(s, d(0, 0, 19)); assert.equal(s.tur, 0);
});
test('hörn krävs, egen kant förbjuden, andras kant tillåten', () => {
  const s = R.nyttSpel(4);
  R.placera(s, 0, d(0, 0, 0));
  assert.equal(R.hinder(s, 0, [[1, 0]]), 'kant');
  assert.equal(R.hinder(s, 0, [[5, 5]]), 'horn');
  assert.equal(R.hinder(s, 0, [[1, 1]]), null);
  assert.equal(R.hinder(s, 0, [[1, 1], [1, 0]]), 'kant');
  assert.equal(R.hinder(s, 0, [[0, 0]]), 'upptaget');
  s.brade[1 * 20 + 2] = 1;
  assert.equal(R.hinder(s, 0, [[1, 1]]), null);
});
test('samma bit kan inte läggas två gånger', () => {
  const s = R.nyttSpel(4);
  [d(0, 0, 0), d(0, 19, 0), d(0, 19, 19), d(0, 0, 19)].forEach((x) => R.utfor(s, x));
  assert.throws(() => R.utfor(s, d(0, 1, 1)), /redan lagd/);
});
test('poäng: minus per ruta, +15 för alla, +5 om ettan var sist', () => {
  const s = R.nyttSpel(4);
  assert.equal(R.fargpoang(s, 0).summa, -89);
  s.kvar[0].clear(); s.sistaBit[0] = 5;
  assert.equal(R.fargpoang(s, 0).summa, 15);
  s.sistaBit[0] = 0;
  assert.equal(R.fargpoang(s, 0).summa, 20);
});
test('2 deltagare: två färger var och summerad poäng', () => {
  const s = R.nyttSpel(2);
  assert.deepEqual([0, 1, 2, 3].map((f) => R.agare(s, f)), [0, 1, 0, 1]);
  assert.deepEqual(R.resultat(s).map((r) => r.summa), [-178, -178]);
  assert.deepEqual(R.resultat(s).map((r) => r.plats), [1, 1]);
});
test('3 deltagare: fjärde färgen går runt och räknas inte', () => {
  const s = R.nyttSpel(3), vem = [];
  for (let i = 0; i < 16; i++) { if (s.tur === 3) vem.push(R.agare(s, 3)); R.utfor(s, valjDrag(s, 'medel')); }
  assert.deepEqual(vem, [0, 1, 2, 0]);
  assert.ok(R.resultat(s).every((r) => r.delar.length === 1 && r.delar[0].farg < 3));
});

test('titelbilden följer reglerna', () => {
  const vem = new Map(), start = ['0,0', '7,0', '7,6', '0,6'];
  for (const [f, c] of MOTIV) {
    const egen = (x, y) => vem.get(x + ',' + y) === f, forst = ![...vem.values()].includes(f);
    assert.ok(c.every((q) => !vem.has(q.join())));
    assert.ok(!c.some(([x, y]) => egen(x + 1, y) || egen(x - 1, y) || egen(x, y + 1) || egen(x, y - 1)));
    assert.ok(forst ? c.some((q) => q.join() === start[f]) : c.some(([x, y]) => egen(x + 1, y + 1) || egen(x - 1, y - 1) || egen(x + 1, y - 1) || egen(x - 1, y + 1)));
    c.forEach((q) => vem.set(q.join(), f));
  }
});

// Oberoende facit: prova varje bit, läge och ruta på hela brädet.
function facit(s, f) {
  const ut = [], forst = !s.brade.includes(f);
  const b = (x, y) => (x < 0 || y < 0 || x > 19 || y > 19 ? -9 : s.brade[y * 20 + x]);
  for (const bit of s.kvar[f]) for (const lage of R.BITAR[bit].unika) for (let y = 0; y < 20; y++) for (let x = 0; x < 20; x++) {
    const c = R.BITAR[bit].lagen[lage].map(([q, w]) => [q + x, w + y]);
    if (!c.every(([q, w]) => b(q, w) === -1)) continue;
    if (c.some(([q, w]) => b(q + 1, w) === f || b(q - 1, w) === f || b(q, w + 1) === f || b(q, w - 1) === f)) continue;
    const [hx, hy] = R.STARTHORN[f];
    const ok = forst ? c.some(([q, w]) => q === hx && w === hy)
      : c.some(([q, w]) => [b(q + 1, w + 1), b(q - 1, w + 1), b(q + 1, w - 1), b(q - 1, w - 1)].includes(f));
    if (ok) ut.push([bit, lage, x, y].join());
  }
  return ut.sort();
}
test('hela partier stämmer med oberoende facit', () => {
  for (const antal of [2, 3, 4]) for (let p = 0; p < 4; p++) {
    const s = R.nyttSpel(antal), logg = [];
    while (!s.klar) {
      for (let f = 0; f < 4; f++) {
        const f1 = facit(s, f);
        assert.deepEqual(R.allaDrag(s, f).map(R.dragTillText).sort(), f1);
        if (s.fast[f]) assert.equal(f1.length, 0);
      }
      const drag = valjDrag(s, ['latt', 'medel', 'latt', 'medel'][s.tur]);
      logg.push(R.dragTillText(drag)); R.utfor(s, drag);
    }
    assert.ok([0, 1, 2, 3].every((f) => facit(s, f).length === 0));
    const igen = R.nyttSpel(antal);
    logg.forEach((t) => R.utfor(igen, R.textTillDrag(t)));
    assert.deepEqual(igen, s);
  }
});
test('svårare datorspelare vinner oftare', () => {
  const niv = ['latt', 'medel', 'svar'], sum = { latt: 0, medel: 0, svar: 0 }; let tid = 0, max = 0;
  for (let p = 0; p < 12; p++) {
    const s = R.nyttSpel(4), vem = [0, 1, 2, 3].map((f) => niv[(f + p) % 3]);
    while (!s.klar) { const t = performance.now(); const x = valjDrag(s, vem[s.tur]); max = Math.max(max, performance.now() - t); R.utfor(s, x); }
    const ant = {}; vem.forEach((v) => { ant[v] = (ant[v] || 0) + 1; });
    vem.forEach((v, f) => { sum[v] += R.fargpoang(s, f).summa / ant[v] / 12; });
  }
  console.log('    snittpoäng', sum, 'längsta betänketid', Math.round(max), 'ms');
  assert.ok(sum.svar > sum.medel && sum.medel > sum.latt);
});
console.log(n + ' test klara');
