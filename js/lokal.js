// Samma mobil: välja spelare och starta.
import { $, DATORN, NIVA, el, minne } from './bas.js';
import { platsRad } from './delar.js';
import { visa } from './skal.js';
import { borja } from './spelplan.js';

const TYPER = ['person', 'latt', 'medel', 'svar', 'tom'];
let platser = minne.las('platser') || [{ namn: '', typ: 'person' }, { namn: '', typ: 'person' }, { namn: '', typ: 'tom' }, { namn: '', typ: 'tom' }];
function ritaPlatser(andrad = -1) { // andrad: raden man nyss tryckte på, bara den rör sig
  const med = platser.filter((q) => q.typ !== 'tom'), lediga = platser.filter((q) => q.typ === 'tom');
  $('platser').replaceChildren(...platser.map((q, i) => {
    const tom = q.typ === 'tom', plats = tom ? med.length + lediga.indexOf(q) : med.indexOf(q); // färgerna delas ut i ordning, lediga platser hoppas över
    let falt = null;
    if (q.typ === 'person') {
      falt = el('input'); falt.value = q.namn; falt.placeholder = `Spelare ${i + 1}`; falt.maxLength = 14; falt.autocomplete = 'off'; falt.setAttribute('aria-label', `Namn på spelare ${i + 1}`);
      falt.oninput = () => { q.namn = falt.value; };
    }
    return platsRad({ plats, tom, falt, tva: !tom && med.length === 2, namn: tom ? 'Ledig plats' : NIVA[q.typ], under: DATORN[q.typ], knapp: tom ? 'Lägg till' : 'Byt',
      tryck: () => { q.typ = TYPER[(TYPER.indexOf(q.typ) + 1) % TYPER.length]; ritaPlatser(i); } }, i === andrad && !tom);
  }));
  const antal = platser.filter((q) => q.typ !== 'tom').length;
  $('lokalInfo').textContent = antalText(antal); $('startaLokal').disabled = antal < 2;
}
const antalText = (n) => ['Lägg till minst två spelare.', 'Lägg till minst en till.', 'Två spelare: två färger var.', 'Tre spelare: en färg var, den fjärde turas ni om med.', 'Fyra spelare: en färg var.'][n];
const datorNamn = (lista) => { const n = {}; return lista.map((d) => (d.dator ? { ...d, namn: NIVA[d.dator] + ((n[d.dator] = (n[d.dator] || 0) + 1) > 1 ? ' ' + n[d.dator] : '') } : d)); };
$('tillLokal').onclick = () => visa('lokal');
$('startaLokal').onclick = () => {
  minne.spara('platser', platser);
  borja(datorNamn(platser.map((q, i) => (q.typ === 'tom' ? null : q.typ === 'person' ? { namn: q.namn.trim() || `Spelare ${i + 1}` } : { dator: q.typ })).filter(Boolean)), [], { omgang: 1, id: Date.now(), snabbt });
};

// Vanligt eller snabbt. Valet är gemensamt för samma mobil och var sin mobil, och sparas till nästa gång.
let snabbt = !!minne.las('snabbt');
function ritaSpeltyp() {
  document.querySelectorAll('.speltyp').forEach((ruta) => {
    const text = el('span', '', 'Spel'), val = el('div', 'segment');
    text.append(el('small', '', snabbt ? '11 bitar, halva tiden' : '21 bitar, stort bräde')); val.setAttribute('role', 'group'); val.setAttribute('aria-label', 'Spel');
    val.append(...['Vanligt', 'Snabbt'].map((namn, i) => { const k = el('button', '', namn); k.setAttribute('aria-pressed', snabbt === !!i); k.onclick = () => { snabbt = !!i; minne.spara('snabbt', snabbt); ritaSpeltyp(); }; return k; }));
    ruta.replaceChildren(text, val);
  });
}
ritaSpeltyp();

export { snabbt, antalText, datorNamn, platser, ritaPlatser };
