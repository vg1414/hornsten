// Samma spelare på flera enheter.
import * as Notis from './notis.js';
import { $, el, minne } from './bas.js';
import { visa } from './skal.js';
import { lasLokala, lasRummen } from './partilista.js';
import { SYNK, anslut } from './nat.js';

$('tillEnhet').hidden = !SYNK;
// På iPhone har webbläsaren och appen på hemskärmen var sitt minne. Då visas bara den halva man behöver:
// 'ut' = webbläsaren visar koden, 'in' = appen tar emot den, 'bada' = alla andra fall.
let halva = 'bada', fran = 'nat';
const vagen = () => (!SYNK || !Notis.iphone ? null : !Notis.installerad ? (Object.keys(lasRummen()).length && !minne.las('flyttad') ? 'ut' : null) : !Object.keys(lasRummen()).length && !lasLokala().length ? 'in' : null);
function ritaFlyttTips() {
  const v = vagen(); $('flyttTips').hidden = !v;
  $('flyttTips').textContent = v === 'ut' ? 'Flytta partierna till appen' : 'Har du partier i webbläsaren? Hämta dem hit';
}
$('flyttTips').onclick = () => { halva = vagen() || 'bada'; fran = 'start'; visa('enhet'); };
$('tillEnhet').onclick = () => { halva = vagen() || 'bada'; fran = 'nat'; };
$('enhetTvartom').onclick = () => { halva = 'bada'; ritaEnhet(); };
const STEG = {
  ut: ['Flytta till appen', 'Partierna följer med och fortsätter där de är.', ['Har du inte appen? Tryck på <b>Dela</b> och <b>Lägg till på hemskärmen</b>.', 'Tryck på <b>Visa en kod</b> här nedanför och kopiera den.', 'Öppna appen och tryck på <b>Har du partier i webbläsaren?</b> eller på <b>Var sin mobil</b> och <b>Spela på flera enheter</b>. Skriv in koden där.']],
  in: ['Hämta dina partier', 'De fortsätter precis där de är.', ['Öppna spelet i webbläsaren, där du har partierna.', 'Tryck på <b>Flytta partierna till appen</b> under listan och sedan på <b>Visa en kod</b>.', 'Skriv in koden här nedanför inom 10 minuter.']],
  bada: ['Flera enheter', 'Spelet har inga konton, så varje mobil, dator och webbläsare räknas som en egen spelare. Koppla ihop två av dem, så får de samma partier.', ['Visa en kod där du <b>redan har</b> dina partier.', 'Skriv in koden där du <b>vill ha</b> dem.']],
};
function ritaEnhet() {
  const [rubrik, text, steg] = STEG[halva], lista = el('ol', 'regler');
  lista.append(...steg.map((s) => { const li = el('li'); li.innerHTML = s; return li; })); // bara fasta texter härifrån
  $('enhetRubrik').textContent = rubrik; $('enhetText').replaceChildren(el('p', 'info', text), lista); $('enhetBak').dataset.till = fran;
  $('hamtaDel').hidden = halva === 'ut'; $('hamtaRubrik').hidden = halva === 'in'; $('enhetTvartom').hidden = halva === 'bada';
  $('enhetInfo').textContent = ''; $('flyttKod').value = ''; $('nyFlytt').hidden = halva === 'in'; $('flyttRuta').hidden = true;
  $('enhetVarning').hidden = !Object.keys(lasRummen()).length;
}
$('nyFlytt').onclick = async () => {
  $('nyFlytt').disabled = true; $('enhetInfo').textContent = '';
  try { $('flyttVisad').textContent = await (await anslut()).skapaFlytt(minne.las('namn') || 'Spelare'); $('nyFlytt').hidden = true; $('flyttRuta').hidden = false; minne.spara('flyttad', true); }
  catch { $('enhetInfo').textContent = 'Ingen kontakt med servern. Försök igen.'; }
  $('nyFlytt').disabled = false;
};
async function taOver(k, info) { // info: var svaret skrivs
  info.textContent = 'Hämtar …';
  try {
    const namn = await (await anslut()).taOver(k);
    minne.spara('namn', namn); minne.bort('rumlista'); history.replaceState(null, '', location.pathname + location.search); location.reload(); // laddas om som den andra spelaren
  } catch (e) { info.textContent = /^Koden/.test(e.message) ? e.message : 'Ingen kontakt med servern. Försök igen.'; }
}
$('hamtaFlytt').onclick = async () => {
  const k = $('flyttKod').value.replace(/\s/g, '').toUpperCase();
  if (/^[A-HJ-NP-Z]{5}$/.test(k)) { $('enhetInfo').textContent = 'Det där är en rumskod. Koden du behöver har åtta bokstäver och visas i webbläsaren under Spela på flera enheter.'; return; }
  if (!/^[A-HJ-NP-Z]{8}$/.test(k)) { $('enhetInfo').textContent = 'Koden har åtta bokstäver.'; return; }
  $('hamtaFlytt').disabled = true; await taOver(k, $('enhetInfo')); $('hamtaFlytt').disabled = false;
};

export { ritaEnhet, ritaFlyttTips, taOver };
