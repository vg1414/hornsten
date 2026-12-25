// Samma spelare på flera enheter.
import { $, minne } from './bas.js';
import { lasRummen } from './partilista.js';
import { SYNK, anslut } from './nat.js';

$('tillEnhet').hidden = !SYNK;
function ritaEnhet() {
  $('enhetInfo').textContent = ''; $('flyttKod').value = ''; $('nyFlytt').hidden = false; $('flyttRuta').hidden = true;
  $('enhetVarning').hidden = !Object.keys(lasRummen()).length;
}
$('nyFlytt').onclick = async () => {
  $('nyFlytt').disabled = true; $('enhetInfo').textContent = '';
  try { $('flyttVisad').textContent = await (await anslut()).skapaFlytt(minne.las('namn') || 'Spelare'); $('nyFlytt').hidden = true; $('flyttRuta').hidden = false; }
  catch { $('enhetInfo').textContent = 'Ingen kontakt med servern. Försök igen.'; }
  $('nyFlytt').disabled = false;
};
$('hamtaFlytt').onclick = async () => {
  const k = $('flyttKod').value.replace(/\s/g, '').toUpperCase(), info = $('enhetInfo');
  if (!/^[A-HJ-NP-Z]{8}$/.test(k)) { info.textContent = 'Koden har åtta bokstäver.'; return; }
  $('hamtaFlytt').disabled = true; info.textContent = 'Hämtar …';
  try {
    const namn = await (await anslut()).taOver(k);
    minne.spara('namn', namn); minne.bort('rumlista'); location.reload(); // laddas om som den andra spelaren
  } catch (e) { info.textContent = /^Koden/.test(e.message) ? e.message : 'Ingen kontakt med servern. Försök igen.'; $('hamtaFlytt').disabled = false; }
};

export { ritaEnhet };
