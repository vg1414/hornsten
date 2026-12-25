// Datorspelaren. Lätt: slumpar bland rimliga drag. Medel: tänker ett drag.
// Svår: provar de bästa dragen och räknar hur mycket utrymme alla får efteråt.
import { BITAR, FARGER, allaDrag, cellerFor, horn, kopia, placera, agare } from './regler.js';

const sammaLag = (spel, a, b) => spel.antalDeltagare === 2 && a % 2 === b % 2;

function grund(spel, farg, drag, motHorn) {
  const celler = cellerFor(drag), lagda = spel.bitar.length - spel.kvar[farg].size, mitt = (spel.storlek - 1) / 2;
  let p = BITAR[drag.bit].antal * 3;
  if (lagda < Math.round(spel.bitar.length / 3)) { // ta sig mot mitten tidigt
    p -= Math.min(...celler.map(([x, y]) => Math.hypot(x - mitt, y - mitt))) * 0.9;
  }
  for (const [x, y] of celler) p += motHorn.has(y * spel.storlek + x) ? 1.6 : 0;
  return p;
}

// Hur många tomma rutor färgen kan nå via sina hörn (några steg bort).
function utrymme(spel, farg) {
  const start = horn(spel, farg);
  const sedda = new Set(start.map(([x, y]) => y * spel.storlek + x));
  let kant = start;
  for (let steg = 0; steg < 4; steg++) {
    const nasta = [];
    for (const [x, y] of kant) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, k = ny * spel.storlek + nx;
      if (nx < 0 || ny < 0 || nx >= spel.storlek || ny >= spel.storlek || sedda.has(k) || spel.brade[k] !== -1) continue;
      sedda.add(k); nasta.push([nx, ny]);
    }
    kant = nasta;
  }
  return start.length * 1.2 + sedda.size * 0.35;
}

export function valjDrag(spel, niva, slump = Math.random) {
  const farg = spel.tur, drag = allaDrag(spel, farg);
  if (niva === 'latt') {
    const stora = drag.filter((d) => BITAR[d.bit].antal >= 3);
    const val = stora.length && slump() < 0.7 ? stora : drag;
    return val[Math.floor(slump() * val.length)];
  }
  // Den delade färgen (3 deltagare) ger inga poäng: använd den för att störa de andra.
  const delad = spel.antalDeltagare === 3 && farg === 3, jag = agare(spel, farg);
  const mot = [0, 1, 2, 3].filter((f) => f !== farg && !sammaLag(spel, f, farg) && !(delad && f === jag) &&
    !(spel.antalDeltagare === 3 && f === 3));
  const motHorn = new Set(mot.flatMap((f) => horn(spel, f)).map(([x, y]) => y * spel.storlek + x));
  const lista = drag.map((d) => ({ d, p: grund(spel, farg, d, motHorn) + slump() * (niva === 'medel' ? 3 : 0.4) }))
    .sort((a, b) => b.p - a.p);
  if (niva === 'medel') return lista[0].d;
  let bast = null;
  for (const { d, p } of lista.slice(0, 28)) {
    const s = kopia(spel);
    placera(s, farg, d);
    let v = p;
    for (let f = 0; f < FARGER; f++) {
      if (f === farg) v += delad ? 0 : utrymme(s, f);
      else if (mot.includes(f)) v -= utrymme(s, f) * 0.45;
      else if (sammaLag(spel, f, farg) || (delad && f === jag)) v += utrymme(s, f) * 0.6;
    }
    if (!bast || v > bast.v) bast = { d, v };
  }
  return bast.d;
}
