// Byggdelar som flera vyer delar: spelarraden, kodens brickor, kronan och kedjan av bitar hörn mot hörn.
import { el } from './bas.js';
import { bitBild } from './glas.js';

const farg = (f) => `var(--f${f})`;
// Varje plats har sin egen bit, så att man känns igen på både form och färg. Tillsammans bildar de en kedja hörn mot hörn.
const FIGUR = [[[0, 1], [1, 1], [1, 2], [2, 2]], [[3, 1], [4, 1], [5, 1], [4, 0]], [[6, 2], [7, 2], [8, 2], [6, 3]], [[9, 1], [10, 1], [10, 0], [11, 0]]];

const figurBit = (plats, r, tom) => bitBild(FIGUR[plats], r, plats, { lage: tom ? 'nej' : 'lagd' });

// En plats: q = { plats: 0–3, namn, under, tom, tva (två spelare har två färger var), knapp, tryck }. ny: den kom in nu.
function platsRad(q, ny) {
  const rad = el('div', 'plats' + (q.tom ? ' tom' : '') + (ny ? ' ny' : '')), figur = el('div', 'figur' + (q.tva ? ' tva' : '')), text = el('div', 't');
  rad.style.setProperty('--c', farg(q.plats)); rad.style.setProperty('--i', q.plats); if (q.tva) rad.style.setProperty('--c2', farg(q.plats + 2));
  figur.setAttribute('aria-hidden', 'true'); figur.append(...(q.tva ? [q.plats, q.plats + 2] : [q.plats]).map((f) => figurBit(f, q.tva ? 10 : 15, q.tom)));
  text.append(q.falt || el('span', 'n', q.namn)); if (q.under) text.append(el('small', '', q.under));
  rad.append(figur, text);
  if (q.knapp) { const k = el('button', 'typ', q.knapp); k.onclick = q.tryck; rad.append(k); }
  return rad;
}

function visaKod(ruta, kod) { // en bricka per bokstav
  if (ruta.textContent === kod) return;
  ruta.replaceChildren(...[...kod].map((b, i) => { const e = el('b', '', b); e.style.setProperty('--i', i); return e; }));
}

function krona() {
  const k = el('span', 'krona');
  k.innerHTML = '<svg viewBox="0 0 34 26" aria-hidden="true"><path d="M3 23.500 1.200 6.500a1.600 1.600 0 0 1 2.700-1.300L10 11l5.600-9.300a1.650 1.650 0 0 1 2.800 0L24 11l6.100-5.800a1.600 1.600 0 0 1 2.700 1.300L31 23.500a2 2 0 0 1-2 1.800H5a2 2 0 0 1-2-1.800Z"/></svg>';
  return k;
}

// Utmaningen som en kedja: en bit per spelare, hörn mot hörn. De som inte har svarat är streckade.
function kedja(antal, med, { bredd = 320, din = -1, nya = [] } = {}) { // din: platsen som svävar in om man antar
  const rutan = el('div', 'kedja'), r = Math.min(38, bredd / (antal * 3)), kant = Math.ceil(r / 2), lagg = (i, klass, opt) => {
    const c = bitBild(FIGUR[i], r, i, opt, kant); c.className = klass; c.style.left = i * 3 * r - kant + 'px'; c.style.top = Math.min(...FIGUR[i].map((q) => q[1])) * r - kant + 'px'; c.style.setProperty('--i', i); rutan.append(c);
  };
  rutan.style.width = antal * 3 * r + 'px'; rutan.style.height = (antal > 2 ? 4 : 3) * r + 'px'; rutan.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < antal; i++) { if (i < med) lagg(i, nya.includes(i) ? 'ny' : ''); else lagg(i, 'vantar', { lage: 'nej' }); if (i === din) lagg(i, 'din'); }
  return rutan;
}

export { farg, figurBit, kedja, krona, platsRad, visaKod };
