// Räknar ut raderna i "Dina partier": vem man möter, vems tur det är och när det senaste draget lades.
import * as R from './regler.js';

const genitiv = (namn) => (/[sxz]$/i.test(namn) ? namn : namn + (/\d$/.test(namn) ? ':s' : 's'));

// Påminnelse till den som står på tur: tidigast fem minuter efter senaste draget, sedan var femte minut.
// forra = { nyckel, tid } för den senaste påminnelsen, nyckel = vilket drag den gällde. Används även av tjänsten.
export const PAMINN_PAUS = 5 * 60000;
export function paminnNar(senast, forra, nyckel) { // tidigaste tidpunkten
  return Math.max((senast || 0) + PAMINN_PAUS, forra?.nyckel === nyckel ? forra.tid + PAMINN_PAUS : 0);
}
export const farPaminna = (senast, forra, nyckel, nu = Date.now()) => nu >= paminnNar(senast, forra, nyckel);

// Vilka drag som ska skimra: de som lagts sedan jag la senast. vem = vem som la varje drag, jag = min plats (-1: ingen).
// Har ingen annan lagt än skimrar mitt eget. Högst tre, annars växer det för den som inte kan lägga mer.
export function nyaDrag(vem, jag) {
  const nr = vem.map((_, i) => i), nya = jag < 0 ? [] : nr.slice(vem.lastIndexOf(jag) + 1);
  return (nya.length ? nya : nr.slice(-1)).slice(-3);
}

export function sedan(tid, nu = Date.now()) {
  const min = Math.floor((nu - tid) / 60000), tim = Math.floor(min / 60), dagar = Math.floor(tim / 24);
  return min < 1 ? 'nyss' : min < 60 ? `${min} min sedan` : tim < 24 ? `${tim} tim sedan` : dagar === 1 ? '1 dag sedan' : `${dagar} dagar sedan`;
}

// jag = min plats i listan över deltagare, eller -1 när flera delar på mobilen.
export function sammanfatta(deltagare, spel, jag) {
  const rad = { namn: deltagare.filter((_, i) => i !== jag).map((d) => d.namn).join(', '), folk: deltagare.flatMap((d, i) => (i === jag ? [] : [{ namn: d.namn, uid: d.uid || null }])), startat: true, min: false, slut: spel.klar, snabbt: spel.storlek < R.STORLEK };
  if (spel.klar) {
    const v = R.resultat(spel).filter((r) => r.plats === 1).map((r) => r.deltagare);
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
  return { ...rad, folk: null, namn: 'Samma mobil: ' + rad.namn };
}

// De som har en plats i rummet, den som skapade det först. En utmaning har lika många platser som skaparen valde.
export function folkI(rum) {
  return Object.entries(rum.spelare || {}).sort((a, b) => (b[0] === rum.vard) - (a[0] === rum.vard) || a[1].tid - b[1].tid).slice(0, rum.spel?.utmaning?.antal || 4);
}

// Testernas spelare heter något på §. De räknas inte på adminsidan och städas bort snabbt.
export const arTest = (rum) => { const s = Object.values(rum?.spelare || {}); return s.length > 0 && s.every((q) => String(q?.namn).startsWith('§')); };

// Märker vilket läge en rad gäller, så att den räknas om när något har hänt.
export const radNyckel = (r) => JSON.stringify([3, r.spel, Object.keys(r.drag?.[r.spel?.omgang] || {}).length, r.spel?.deltagare ? 0 : [r.spelare, r.bottar]]);

// Utmanad direkt av någon man spelat med förut, men har inte svarat än.
export function arBjuden(rum, uid) {
  const u = rum?.spel?.utmaning;
  return !!u?.bjudna?.[uid] && !rum.spelare?.[uid] && !!rum.spelare?.[rum.vard] && !u.avbruten && !rum.spel.deltagare && folkI(rum).length < u.antal;
}

export function rumsRad(rum, uid, kod) {
  const l = R.lasRum(rum);
  if (l) return sammanfatta(l.deltagare, l.spel, l.deltagare.findIndex((d) => d.uid === uid));
  const u = rum.spel?.utmaning;
  if (arBjuden(rum, uid)) return { namn: rum.spelare[rum.vard]?.namn || 'Någon', folk: [{ namn: rum.spelare[rum.vard]?.namn || 'Någon', uid: rum.vard }], startat: false, min: true, slut: false, inbjudan: true, snabbt: !!rum.spel.snabbt, lage: 'Utmanar dig, tryck och svara' };
  if (u) {
    const folk = folkI(rum), kvar = u.antal - folk.length, min = rum.vard === uid;
    const rad = { namn: folk.filter(([id]) => id !== uid).map(([, s]) => s.namn).join(', ') || 'Utmaning', folk: folk.flatMap(([id, s]) => (id === uid ? [] : [{ namn: s.namn, uid: id }])), startat: false, min: false, slut: false, utmanare: min, snabbt: !!rum.spel.snabbt };
    if (u.avbruten) return { ...rad, slut: true, lage: 'Utmaningen är tillbakadragen' };
    if (!kvar) return { ...rad, min, lage: min ? 'Alla är med, tryck och börja' : 'Väntar på start' };
    return { ...rad, lage: folk.length < 2 ? 'Väntar på svar' : `Väntar på ${kvar} till` };
  }
  const folk = Object.entries(rum.spelare).flatMap(([id, s]) => (id === uid ? [] : [{ namn: s.namn, uid: id }])), andra = folk.map((d) => d.namn), antal = 1 + andra.length + Object.keys(rum.bottar || {}).length;
  return { namn: andra.join(', ') || `Rum ${kod}`, folk, startat: false, min: false, slut: false, snabbt: !!rum.spel?.snabbt, lage: antal < 2 ? 'Väntar på spelare' : rum.vard === uid ? 'Redo att starta' : 'Väntar på start' };
}
