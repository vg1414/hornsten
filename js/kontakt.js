// Meddelande till David. Sparas i databasen, där bara adminsidan (repot spelkollen) kan läsa det. Högst ett per dag och spelare.
import { $, minne } from './bas.js';
import { anslut } from './nat.js';
export const KONTAKT = false; // slås på när reglerna för meddelanden ligger i Firebase
const dagNr = () => Date.parse(new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Stockholm' }).format(new Date()) + 'T00:00:00Z') / 864e5;
$('tillKontakt').hidden = !KONTAKT;
export function ritaKontakt() {
  const skickat = minne.las('skrivit') === dagNr(); $('kontaktForm').hidden = skickat; $('kontaktInfo').textContent = skickat ? 'Tack! Ditt meddelande har kommit fram. Du kan skriva igen i morgon.' : '';
  if (!$('kontaktNamn').value) $('kontaktNamn').value = minne.las('namn') || '';
}
$('kontaktSkicka').onclick = async () => {
  const text = $('kontaktText').value.trim(), namn = $('kontaktNamn').value.trim(), dag = dagNr(), k = $('kontaktSkicka'); if (!text) return $('kontaktText').focus();
  k.disabled = true; $('kontaktInfo').textContent = 'Skickar …';
  try { await (await anslut()).meddela(dag, { text, dag, ...(namn ? { namn } : {}) }); minne.spara('skrivit', dag); $('kontaktText').value = ''; ritaKontakt(); } catch (e) {
    if (/permission/i.test(e.message + e.code)) $('kontaktInfo').textContent = 'Det gick inte att skicka. Du kan bara skriva en gång per dag.'; else $('kontaktInfo').textContent = 'Det gick inte att skicka. Kolla nätet och försök igen.'; // texten ligger kvar
  }
  k.disabled = false;
};
