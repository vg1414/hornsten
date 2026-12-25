// Regelmotorn. Känner inte till skärm eller nät, så den kan testas för sig.
// Ett helt parti kan alltid byggas upp igen från listan med drag.

export const STORLEK = 20;
export const FARGER = 4;
// Hörnen i turordning, medsols från övre vänstra.
export const STARTHORN = [[0, 0], [19, 0], [19, 19], [0, 19]];

// Snabbt spel: mindre bräde och de bitar som ger mest spel. Provat fram med tusentals partier mellan datorspelare:
// ungefär hälften så många drag, lika trångt, och den som börjar har inte större fördel än i det vanliga.
const SNABBA_BITAR = [0, 1, 3, 5, 6, 8, 11, 13, 17, 18, 19], SNABB_STORLEK = 14;

// Alla former av 1–5 rutor som hänger ihop kant mot kant: 1+1+2+5+12 = 21 st, 89 rutor.
const FORMER = [
  '#', '##', '###', '##/#.', '####', '###/#..', '###/.#.', '##/##', '.##/##.',
  '#####', '####/#...', '####/.#..', '.###/##..', '###/##.', '###/#.#', '###/.#./.#.',
  '###/#../#..', '##./.##/..#', '##./.#./.##', '.##/##./.#.', '.#./###/.#.',
];

const tolka = (s) => s.split('/').flatMap((rad, y) => [...rad].flatMap((c, x) => (c === '#' ? [[x, y]] : [])));
const normera = (celler) => {
  const mx = Math.min(...celler.map((c) => c[0])), my = Math.min(...celler.map((c) => c[1]));
  return celler.map(([x, y]) => [x - mx, y - my]).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
};

// Läge 0–3 = kvartsvarv medsols, 4–7 = samma sak för den spegelvända biten.
export const BITAR = FORMER.map((s) => {
  const lagen = [];
  for (const vand of [false, true]) {
    let c = tolka(s);
    if (vand) c = c.map(([x, y]) => [-x, y]);
    for (let r = 0; r < 4; r++) {
      lagen.push(normera(c));
      c = c.map(([x, y]) => [-y, x]);
    }
  }
  const sedda = new Set(), unika = [];
  lagen.forEach((l, i) => {
    const k = JSON.stringify(l);
    if (!sedda.has(k)) { sedda.add(k); unika.push(i); }
  });
  return { antal: lagen[0].length, lagen, unika };
});

export const cellerFor = ({ bit, lage, x, y }) => BITAR[bit].lagen[lage].map(([cx, cy]) => [cx + x, cy + y]);

const SIDOR = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const DIAGONALER = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
const inne = (spel, x, y) => x >= 0 && y >= 0 && x < spel.storlek && y < spel.storlek;
const ar = (spel, x, y, farg) => inne(spel, x, y) && spel.brade[y * spel.storlek + x] === farg;

export function nyttSpel(antalDeltagare, snabbt = false) {
  if (![2, 3, 4].includes(antalDeltagare)) throw new Error('2–4 deltagare');
  const storlek = snabbt ? SNABB_STORLEK : STORLEK, bitar = snabbt ? SNABBA_BITAR : [...BITAR.keys()];
  return {
    antalDeltagare, storlek, bitar,
    starthorn: STARTHORN.map((h) => h.map((v) => (v ? storlek - 1 : 0))),
    brade: new Int8Array(storlek * storlek).fill(-1),
    kvar: Array.from({ length: FARGER }, () => new Set(bitar)),
    sistaBit: [null, null, null, null],
    fast: [false, false, false, false], // färgen kan inte lägga mer
    tur: 0,
    delade: 0, // hur många gånger den delade färgen spelats (3 deltagare)
    klar: false,
  };
}

export const kopia = (s) => ({
  ...s, brade: s.brade.slice(), kvar: s.kvar.map((k) => new Set(k)), sistaBit: [...s.sistaBit], fast: [...s.fast],
});

// Vem spelar färgen just nu? 2 deltagare: två färger var. 3: fjärde färgen går runt.
export function agare(spel, farg) {
  if (spel.antalDeltagare === 2) return farg % 2;
  if (spel.antalDeltagare === 3 && farg === 3) return spel.delade % 3;
  return farg;
}

// null = tillåtet, annars orsaken till att det inte går.
export function hinder(spel, farg, celler) {
  if (celler.some(([x, y]) => !inne(spel, x, y))) return 'utanfor';
  if (celler.some(([x, y]) => spel.brade[y * spel.storlek + x] !== -1)) return 'upptaget';
  if (spel.kvar[farg].size === spel.bitar.length) {
    const [hx, hy] = spel.starthorn[farg];
    return celler.some(([x, y]) => x === hx && y === hy) ? null : 'start';
  }
  if (celler.some(([x, y]) => SIDOR.some(([dx, dy]) => ar(spel, x + dx, y + dy, farg)))) return 'kant';
  return celler.some(([x, y]) => DIAGONALER.some(([dx, dy]) => ar(spel, x + dx, y + dy, farg))) ? null : 'horn';
}

// Tomma rutor som snuddar egen färg hörn mot hörn men inte kant mot kant.
export function horn(spel, farg) {
  if (spel.kvar[farg].size === spel.bitar.length) return [spel.starthorn[farg]];
  const ut = [];
  for (let y = 0; y < spel.storlek; y++) for (let x = 0; x < spel.storlek; x++) {
    if (spel.brade[y * spel.storlek + x] === -1 && !hinder(spel, farg, [[x, y]])) ut.push([x, y]);
  }
  return ut;
}

// Alla tillåtna drag. Varje drag måste täcka minst ett av hörnen ovan.
export function allaDrag(spel, farg, { bitar = spel.kvar[farg], forsta = false } = {}) {
  const ankare = horn(spel, farg), ut = [], sedda = new Set();
  for (const bit of bitar) {
    if (!spel.kvar[farg].has(bit)) continue;
    for (const lage of BITAR[bit].unika) {
      const form = BITAR[bit].lagen[lage];
      for (const [ax, ay] of ankare) for (const [cx, cy] of form) {
        const x = ax - cx, y = ay - cy, nyckel = ((bit * 8 + lage) * 32 + x + 5) * 32 + y + 5;
        if (sedda.has(nyckel)) continue;
        sedda.add(nyckel);
        if (hinder(spel, farg, form.map(([fx, fy]) => [fx + x, fy + y]))) continue;
        ut.push({ bit, lage, x, y });
        if (forsta) return ut;
      }
    }
  }
  return ut;
}

export const kanLagga = (spel, farg) => allaDrag(spel, farg, { forsta: true }).length > 0;

// Lägger biten utan att räkna ut vems tur det blir (används av datorspelaren).
export function placera(spel, farg, drag) {
  for (const [x, y] of cellerFor(drag)) spel.brade[y * spel.storlek + x] = farg;
  spel.kvar[farg].delete(drag.bit);
  spel.sistaBit[farg] = drag.bit;
}

export function utfor(spel, drag) {
  const farg = spel.tur;
  if (spel.klar) throw new Error('Partiet är slut');
  if (!spel.kvar[farg].has(drag.bit)) throw new Error('Biten är redan lagd');
  const fel = hinder(spel, farg, cellerFor(drag));
  if (fel) throw new Error('Otillåtet drag: ' + fel);
  placera(spel, farg, drag);
  if (spel.antalDeltagare === 3 && farg === 3) spel.delade++;
  // Den som inte kan lägga står över. Den som kan måste lägga.
  for (let i = 1; i <= FARGER; i++) {
    const nasta = (farg + i) % FARGER;
    if (!spel.fast[nasta] && kanLagga(spel, nasta)) { spel.tur = nasta; return farg; }
    spel.fast[nasta] = true;
  }
  spel.klar = true;
  return farg;
}

export function fargpoang(spel, farg) {
  const rutor = [...spel.kvar[farg]].reduce((s, b) => s + BITAR[b].antal, 0);
  const alla = rutor === 0 ? 15 : 0, liten = rutor === 0 && spel.sistaBit[farg] === 0 ? 5 : 0;
  return { rutor, alla, liten, summa: alla + liten - rutor };
}

// Den delade färgen vid 3 deltagare räknas inte. Lika poäng = delad seger.
export function resultat(spel) {
  const rader = Array.from({ length: spel.antalDeltagare }, (_, deltagare) => {
    const farger = [0, 1, 2, 3].filter((f) =>
      spel.antalDeltagare === 2 ? f % 2 === deltagare : f === deltagare);
    const delar = farger.map((f) => ({ farg: f, ...fargpoang(spel, f) }));
    return { deltagare, delar, summa: delar.reduce((s, d) => s + d.summa, 0) };
  }).sort((a, b) => b.summa - a.summa);
  rader.forEach((r) => { r.plats = rader.findIndex((q) => q.summa === r.summa) + 1; });
  return rader;
}

export const dragTillText = (d) => [d.bit, d.lage, d.x, d.y].join(',');
export const textTillDrag = (t) => { const [bit, lage, x, y] = t.split(',').map(Number); return { bit, lage, x, y }; };

// Läser ett rum från databasen: brädet, deltagarna och vems tur det är.
export function lasRum(rum) {
  if (!rum?.spel?.deltagare) return null;
  const deltagare = Object.values(rum.spel.deltagare), omgang = rum.spel.omgang, spel = nyttSpel(deltagare.length, !!rum.spel.snabbt);
  const drag = rum.drag?.[omgang] || {};
  let nr = 0, senast = null;
  for (; drag[nr]; nr++) { senast = deltagare[agare(spel, spel.tur)]; utfor(spel, textTillDrag(drag[nr])); }
  return { spel, deltagare, omgang, nr, senast, tur: spel.klar ? null : deltagare[agare(spel, spel.tur)] };
}
