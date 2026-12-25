// Räknar ut raderna i "Dina partier": vem man möter, ställningen och vems tur det är.
import * as R from './regler.js';

const genitiv = (namn) => (/[sxz]$/i.test(namn) ? namn : namn + (/\d$/.test(namn) ? ':s' : 's'));

// jag = min plats i listan över deltagare, eller -1 när flera delar på mobilen.
export function sammanfatta(deltagare, spel, jag) {
  const ordning = deltagare.map((_, i) => i).sort((a, b) => (b === jag) - (a === jag) || a - b);
  const res = R.resultat(spel), summa = (i) => res.find((r) => r.deltagare === i).summa;
  const rad = { namn: ordning.filter((i) => i !== jag).map((i) => deltagare[i].namn).join(', '), poang: ordning.map(summa), jag: jag >= 0, min: false, slut: spel.klar };
  if (spel.klar) {
    const v = res.filter((r) => r.plats === 1).map((r) => r.deltagare);
    rad.lage = v.length > 1 ? 'Slut, delad seger' : v[0] === jag ? 'Slut, du vann' : `Slut, ${deltagare[v[0]].namn} vann`;
  } else {
    const tur = R.agare(spel, spel.tur);
    rad.min = tur === jag;
    rad.lage = rad.min ? 'Din tur' : `${genitiv(deltagare[tur].namn)} tur`;
  }
  return rad;
}

// Ett parti på samma mobil. Är bara en av deltagarna en människa är det "jag".
export function lokalRad(deltagare, spel) {
  const folk = deltagare.flatMap((d, i) => (d.dator ? [] : [i]));
  const rad = sammanfatta(deltagare, spel, folk.length === 1 ? folk[0] : -1);
  return { ...rad, namn: 'Samma mobil: ' + rad.namn };
}

export function rumsRad(rum, uid, kod) {
  const l = R.lasRum(rum);
  if (l) return sammanfatta(l.deltagare, l.spel, l.deltagare.findIndex((d) => d.uid === uid));
  const andra = Object.entries(rum.spelare).filter(([id]) => id !== uid).map(([, s]) => s.namn), antal = 1 + andra.length + Object.keys(rum.bottar || {}).length;
  return { namn: andra.join(', ') || `Rum ${kod}`, poang: [], min: false, slut: false, lage: antal < 2 ? 'Väntar på spelare' : rum.vard === uid ? 'Redo att starta' : 'Väntar på start' };
}
