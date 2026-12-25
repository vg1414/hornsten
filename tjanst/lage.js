// Räknar ut vems tur det är i ett rum, ur samma draglista som mobilerna använder.
import * as R from '../js/regler.js';

export function lasRum(rum) {
  if (!rum?.spel?.deltagare) return null;
  const deltagare = Object.values(rum.spel.deltagare), omgang = rum.spel.omgang, spel = R.nyttSpel(deltagare.length);
  const drag = rum.drag?.[omgang] || {};
  let nr = 0, senast = null;
  for (; drag[nr]; nr++) { senast = deltagare[R.agare(spel, spel.tur)]; R.utfor(spel, R.textTillDrag(drag[nr])); }
  return { spel, deltagare, omgang, nr, senast, tur: spel.klar ? null : deltagare[R.agare(spel, spel.tur)] };
}

const kort = (s) => String(s ?? '').slice(0, 20);
export function notistext(l, kod) {
  if (l.spel.klar) {
    const v = R.resultat(l.spel).filter((r) => r.plats === 1).map((r) => kort(l.deltagare[r.deltagare].namn));
    return { titel: 'Partiet är slut', text: v.length > 1 ? `Delad seger: ${v.join(' och ')}` : `${v[0]} vann`, kod };
  }
  return { titel: 'Din tur i Hörnsten', text: l.senast ? `${kort(l.senast.namn)} har lagt sin bit` : 'Partiet har börjat, du lägger först', kod };
}
