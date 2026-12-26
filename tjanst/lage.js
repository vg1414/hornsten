// Räknar ut vems tur det är i ett rum, ur samma draglista som mobilerna använder.
import * as R from '../js/regler.js';
import { arBjuden, arTest, farPaminna, folkI } from '../js/partier.js';

export const lasRum = R.lasRum;

const kort = (s) => String(s ?? '').slice(0, 20);
export function notistext(l, kod) {
  if (l.spel.klar) {
    const v = R.resultat(l.spel).filter((r) => r.plats === 1).map((r) => kort(l.deltagare[r.deltagare].namn));
    return { titel: 'Partiet är slut', text: v.length > 1 ? `Delad seger: ${v.join(' och ')}` : `${v[0]} vann`, kod };
  }
  return { titel: 'Din tur i Hörnsten', text: l.senast ? `${kort(l.senast.namn)} har lagt sin bit` : 'Partiet har börjat, du lägger först', kod };
}

// Alla har antagit utmaningen, men utmanaren har inte startat partiet än.
export function utmaningsnotis(rum, kod) {
  const u = rum?.spel?.utmaning;
  if (!u || u.avbruten || rum.spel.deltagare || !rum.spelare?.[rum.vard]) return null;
  const folk = folkI(rum);
  if (folk.length < u.antal) return null;
  const andra = folk.filter(([id]) => id !== rum.vard).map(([, s]) => kort(s.namn));
  return { titel: 'Hörnsten', text: andra.length === 1 ? `${andra[0]} antog din utmaning. Du börjar!` : 'Alla har antagit din utmaning. Du börjar!', kod };
}

// De som utmanats direkt och inte har fått veta det än. meddelade: { uid: true } för rummet.
export function inbjudningar(rum, meddelade, kod) {
  return Object.keys(rum?.spel?.utmaning?.bjudna || {}).slice(0, 3).filter((u) => /^[A-Za-z0-9]{20,40}$/.test(u) && !meddelade[u] && arBjuden(rum, u))
    .map((uid) => ({ uid, innehall: { titel: `${kort(rum.spelare[rum.vard].namn)} utmanar dig!`, text: rum.spel.snabbt ? 'Ett snabbt parti Hörnsten. Tryck för att svara.' : 'Ett parti Hörnsten. Tryck för att svara.', kod, utmaning: true } }));
}

// Påminnelse till den som står på tur. Ger null om den inte får skickas just nu.
export function paminnelse(l, rum, forra, kod, nu = Date.now()) {
  const nyckel = `${l?.omgang}/${l?.nr}`;
  if (!l?.tur?.uid || rum.online?.[l.tur.uid] || !farPaminna(rum.senast, forra, nyckel, nu)) return null;
  const andra = l.deltagare.filter((d) => d.uid && d.uid !== l.tur.uid);
  return { uid: l.tur.uid, nyckel, innehall: { titel: 'Din tur i Hörnsten', text: andra.length === 1 ? `${kort(andra[0].namn)} väntar på ditt drag` : 'De andra väntar på ditt drag', kod } };
}

// Vilka som ska få en notis om det senaste meddelandet: de som inte har spelet framme och som
// inte redan fått en sedan de läste chatten. notifierad: spelare → tiden för den senaste notisen.
export function chattnotiser(rum, meddelande, notifierad) {
  if (!rum?.spelare || !meddelande) return [];
  return Object.keys(rum.spelare).filter((u) => {
    const last = rum.last?.[u] || 0;
    return u !== meddelande.uid && !rum.online?.[u] && meddelande.tid > last && !(notifierad[u] > last);
  });
}

const DYGN = 24 * 3600000;
// Rum som ska raderas: färdiga partier och rum som aldrig startades efter ett dygn utan
// aktivitet, övergivna partier efter 14 dygn. Aldrig medan någon har spelet framme.
export function skaBort(rum, stilla) {
  if (Object.keys(rum?.online || {}).length || stilla < (arTest(rum) ? DYGN / 24 : DYGN)) return false;
  if (arTest(rum)) return true;
  if (stilla >= 14 * DYGN) return true;
  const u = rum?.spel?.utmaning;
  if (u && !u.avbruten && !rum.spel.deltagare) return stilla >= 7 * DYGN; // obesvarad utmaning
  try { const l = lasRum(rum); return !l || l.spel.klar; } catch { return true; } // trasigt rum
}
