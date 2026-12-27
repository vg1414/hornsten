// Meddelande till David. Sparas i databasen, där bara adminsidan (repot spelkollen) kan läsa det. Högst fem per dag och spelare.
import { $, minne } from './bas.js';
import { anslut } from './nat.js';
export const KONTAKT = false; // slås på när reglerna för meddelanden ligger i Firebase
const dagNr = () => Date.parse(new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Stockholm' }).format(new Date()) + 'T00:00:00Z') / 864e5;
$('tillKontakt').hidden = !KONTAKT;
const MAX = 5, antal = () => { const s = minne.las('skrivit'); return s?.dag === dagNr() ? s.antal : 0; };
export function ritaKontakt() {
  const slut = antal() >= MAX; $('kontaktForm').hidden = slut; $('kontaktInfo').textContent = slut ? `Du har skickat ${MAX} meddelanden idag. Du kan skriva igen i morgon.` : '';
  if (!$('kontaktNamn').value) $('kontaktNamn').value = minne.las('namn') || '';
}
$('kontaktSkicka').onclick = async () => {
  const text = $('kontaktText').value.trim(), namn = $('kontaktNamn').value.trim(), dag = dagNr(), k = $('kontaktSkicka'); if (!text) return $('kontaktText').focus();
  k.disabled = true; $('kontaktInfo').textContent = 'Skickar …';
  try {
    const n = await anslut();
    for (let nr = antal(); ; nr++) { // varje dag har fem platser. Är en redan tagen provas nästa.
      if (nr >= MAX) { minne.spara('skrivit', { dag, antal: MAX }); $('kontaktInfo').textContent = `Det gick inte att skicka. Du kan skriva högst ${MAX} meddelanden per dag.`; break; }
      try { await n.meddela(`${dag}-${nr}`, { text, dag, ...(namn ? { namn } : {}) }); } catch (e) { if (/permission/i.test(e.message + e.code)) continue; throw e; }
      minne.spara('skrivit', { dag, antal: nr + 1 }); $('kontaktText').value = ''; ritaKontakt(); $('kontaktInfo').textContent = 'Tack! Ditt meddelande har kommit fram. ' + $('kontaktInfo').textContent; break;
    }
  } catch { $('kontaktInfo').textContent = 'Det gick inte att skicka. Kolla nätet och försök igen.'; } // texten ligger kvar
  k.disabled = false;
};
