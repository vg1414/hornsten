// "Dina partier" på startsidan.
import { ritaFlyttTips } from './enhet.js';
import { visaUtmanad } from './utmaning.js';
import * as Notis from './notis.js';
import { $, el, lampa, minne } from './bas.js';
import { notis, oppnaArk, stangArk, visa } from './skal.js';
import { borja, deltagare, p, ritaStyr } from './spelplan.js';
import { kod, oppnaRum } from './rum.js';
import { SYNK, anslut, vakna } from './nat.js';
import { figurBit } from './delar.js';
import { arBjuden, folkI, lokalRad, radNyckel, rumsRad, sedan } from './partier.js';

// Rummen sparas som { KOD: { tid, rad, nyckel, synkad } }. Raden sparas också, så att listan syns direkt.
if (minne.las('rum')) { minne.spara('rumlista', { [minne.las('rum')]: { tid: Date.now() } }); minne.bort('rum'); } // från äldre version
if (minne.las('parti')) { minne.spara('partier', [{ id: Date.now(), tid: Date.now(), omgang: 1, ...minne.las('parti') }]); minne.bort('parti'); }
const lasRummen = () => minne.las('rumlista') || {}, lasLokala = () => minne.las('partier') || [];
function andraRum(k, andring) {
  const alla = lasRummen();
  if (andring) alla[k] = { ...alla[k], ...andring }; else delete alla[k];
  minne.spara('rumlista', alla);
  if (andring?.rad) minnsFolk(andring.rad);
}
// De man har spelat med: { uid: { namn, tid } }. Samma namn på två enheter blir en, den senaste.
function minnsFolk(rad) {
  if (!rad?.folk) return;
  const alla = minne.las('kanda') || {};
  for (const d of rad.folk) if (d.uid) { for (const [u, q] of Object.entries(alla)) if (u !== d.uid && q.namn === d.namn && q.tid < Date.now() - 60000) delete alla[u]; alla[d.uid] = { namn: d.namn, tid: Date.now() }; }
  minne.spara('kanda', alla);
}
for (const v of Object.values(lasRummen())) minnsFolk(v.rad); // partier från före listan fanns
const kanda = () => Object.entries(minne.las('kanda') || {}).sort((a, b) => b[1].tid - a[1].tid).slice(0, 8).map(([id, q]) => ({ uid: id, namn: q.namn }));
function glomRum(k) { if (!lasRummen()[k]) return; andraRum(k, null); if (SYNK) anslut().then((n) => n.mina(k, null)).catch(() => {}); }
function sparaLokalt() {
  const andra = lasLokala().filter((s) => s.id !== p.id);
  minne.spara('partier', p.spel.klar ? andra : [{ id: p.id, tid: Date.now(), omgang: p.omgang, snabbt: p.snabbt, deltagare: p.deltagare, drag: p.drag, rad: lokalRad(p.deltagare, p.spel) }, ...andra]);
}

let foljNr = 0, slutaFoljaAlla = null, fornyad = false, visaAlla = false, ritad = '';
const rumData = {};
let foljs = false;
const farska = new Set(); // rum som servern har svarat om sedan listan öppnades
function slutaFolja() { foljNr++; foljs = false; farska.clear(); for (const k of Object.keys(rumData)) delete rumData[k].online; slutaFoljaAlla?.(); slutaFoljaAlla = null; }
// Medan startsidan syns följs alla rum, så att ställning och tur ändras av sig själva.
async function foljPartier() {
  if (!Object.keys(lasRummen()).length && !(SYNK && minne.las('namn'))) return;
  const nr = foljNr; let n;
  try { n = await anslut(); } catch { return; } // utan nät visas det som är sparat
  if (nr !== foljNr) return;
  if (!fornyad && Object.keys(lasRummen()).length) { fornyad = true; Notis.fornya(); }
  foljs = true;
  const foljda = new Map(), sista = {};
  const markera = (k) => { // prick på partiet om någon har skrivit något jag inte har läst
    const m = sista[k], olast = !!m && !!rumData[k] && m.uid !== n.uid && m.tid > (rumData[k].last?.[n.uid] || 0);
    if (lasRummen()[k] && !!lasRummen()[k].olast !== olast) { andraRum(k, { olast }); ritaPartier(); }
  };
  const folj = () => { for (const k of Object.keys(lasRummen())) if (!foljda.has(k)) {
    const chattAv = SYNK && n.lyssnaChatt(k, 1, (l) => { if (nr !== foljNr) return; sista[k] = l[0]; markera(k); });
    const av = n.lyssna(k, (r) => {
    if (nr !== foljNr || !lasRummen()[k]) return;
    if (!r?.spelare?.[n.uid] && !arBjuden(r, n.uid)) { delete rumData[k]; glomRum(k); return ritaPartier(); } // raderat rum, eller inte med längre
    const forut = JSON.stringify(rumData[k]?.online); rumData[k] = r; markera(k);
    if (forut !== JSON.stringify(r.online)) ritaPartier();
    if (r.skapad && r.skapad !== lasRummen()[k].skapad) { andraRum(k, { skapad: r.skapad }); ritaPartier(); }
    if (r.senast && r.senast !== lasRummen()[k].senast) { andraRum(k, { senast: r.senast }); ritaPartier(); }
    const plats = motPlats(r, n.uid); if (plats !== lasRummen()[k].plats) { andraRum(k, { plats }); ritaPartier(); }
    const nyckel = radNyckel(r), nyss = !farska.has(k); farska.add(k);
    if (lasRummen()[k].nyckel === nyckel) { if (nyss) ritaPartier(); return; }
    try { andraRum(k, { nyckel, rad: rumsRad(r, n.uid, k), tid: Date.now() }); } catch { return; }
    ritaPartier();
    });
    foljda.set(k, () => { av(); if (chattAv) chattAv(); });
  } };
  folj();
  const minaAv = SYNK && n.lyssnaMina((mina) => {
    if (nr !== foljNr) return;
    for (const [k, tid] of Object.entries(mina)) andraRum(k, lasRummen()[k] ? { synkad: true } : { tid, synkad: true });
    for (const [k, v] of Object.entries(lasRummen())) if (!(k in mina)) { if (v.synkad) andraRum(k, null); else n.mina(k, v.tid); }
    folj(); ritaPartier();
  });
  slutaFoljaAlla = () => { foljda.forEach((av) => av()); if (minaAv) minaAv(); };
}
setInterval(() => { if (!$('start').hidden) ritaPartier(); if (p?.kod && !$('spel').hidden) ritaStyr(); }, 30000); // håller tiderna aktuella
const foljOm = () => { if (!$('start').hidden) { slutaFolja(); ritaPartier(); foljPartier(); } };
addEventListener('online', foljOm);
let somnade = 0;
document.addEventListener('visibilitychange', () => { // appen har legat i bakgrunden
  if (document.visibilityState !== 'visible') { somnade = Date.now(); return; }
  if (somnade && Date.now() - somnade > 5000) { vakna().catch(() => {}); foljOm(); }
  somnade = 0;
});

// Lamporna gäller bara medan rummen följs, aldrig det som är sparat sedan förra gången.
const online = ({ kod: k, rad }) => (k && foljs && rad.folk ? rad.folk.map((d) => !!(d.uid && rumData[k]?.online?.[d.uid])) : []);
function namnrad(q) {
  const n = el('span', 'n'), inne = online(q);
  if (!inne.some(Boolean)) { n.textContent = q.rad.namn.replace(/^Samma mobil: /, ''); return n; }
  q.rad.folk.forEach((d, i) => { if (i) n.append(', '); if (inne[i]) n.append(lampa()); n.append(d.namn); });
  return n;
}
// Motspelarens plats 0–3 bestämmer radens bit och färg, samma som i rummet. Är de flera visas den första.
function motPlats(r, uid) {
  const i = (r.spel?.deltagare ? Object.values(r.spel.deltagare).map((d) => d.uid) : folkI(r).map(([id]) => id)).findIndex((u) => u !== uid);
  return i < 0 ? 1 : i;
}
// Kort text till högerkanten. Med en enda motspelare står namnet redan på raden, då räcker "Väntar".
function kortLage({ kod: k, rad }) {
  if (rad.slut) { const t = rad.lage.replace(/^Slut, |^Utmaningen är /, ''); return t[0].toUpperCase() + t.slice(1); }
  if (rad.startat && !rad.min && k && rad.folk?.length === 1 || rad.lage === 'Väntar på spelare') return 'Väntar';
  return rad.lage.split(', tryck')[0];
}
// Startade partier: när det senaste draget lades. Rum som väntar: hur länge de har väntat.
const tidText = ({ drag, vantat }) => (drag ? sedan(drag) : vantat ? sedan(vantat).replace(' sedan', '') : '');
// En fylld utmaning som bara ska startas räknas som pågående, den väntar inte på någon annan.
const GRUPPER = ['Utmaningar till dig', 'Pågår', 'Väntar på spelare', 'Slut'], grupp = ({ lokalt, rad }) => (rad.slut ? 3 : rad.inbjudan ? 0 : lokalt || rad.startat || rad.min ? 1 : 2);
function ritaPartier() {
  const alla = [
    ...Object.entries(lasRummen()).map(([k, v]) => ({ kod: k, tid: v.senast || v.tid, plats: v.plats ?? 1, drag: v.rad?.startat && v.senast, vantat: v.rad && !v.rad.startat && !v.rad.min && !v.rad.slut && v.skapad, olast: !!v.olast, rad: v.rad || { namn: `Rum ${k}`, lage: 'Hämtar …' } })),
    ...lasLokala().map((s) => ({ lokalt: s, plats: Math.max(0, s.deltagare.findIndex((d) => d.dator)), tid: s.tid, drag: s.tid, rad: s.rad || { namn: 'Samma mobil: ' + s.deltagare.map((d) => d.namn).join(', '), lage: 'Fortsätt' } })),
  ].map((q) => (q.kod && q.rad.startat && !q.rad.slut && !farska.has(q.kod) ? { ...q, vantarSvar: true } : q)).sort((a, b) => grupp(a) - grupp(b) || !!b.rad.min - !!a.rad.min || b.tid - a.tid);
  const nyckel = JSON.stringify([visaAlla, alla.map((q) => [q.kod || q.lokalt.id, q.rad, q.olast, q.plats, tidText(q), online(q), q.vantarSvar])]);
  $('partier').hidden = !alla.length; $('start').classList.toggle('harPartier', !!alla.length);
  ritaFlyttTips();
  if (nyckel === ritad) return; // rita inte om i onödan, då kan ett tryck gå förlorat
  ritad = nyckel;
  const visas = visaAlla || alla.length <= 4 ? alla : alla.slice(0, 3);
  const flera = grupp(alla[0] || { rad: {} }) !== grupp(alla.at(-1) || { rad: {} });
  $('partiLista').replaceChildren(...visas.flatMap((q, i) => {
    const { kod: k, lokalt, rad, olast, vantarSvar } = q, spel = rad.snabbt ? 'Snabbt spel' : 'Vanligt spel';
    const ruta = el('div', 'parti' + (rad.min && !vantarSvar ? ' min' : '') + (rad.slut ? ' slut' : '') + (rad.slut && /du vann$/.test(rad.lage) ? ' vann' : '')), oppna = el('button', 'oppna'), vem = el('span', 'vem'), kant = el('span', 'kant');
    const lage = !vantarSvar ? kortLage(q) : navigator.onLine ? 'Hämtar …' : 'Inget nät', bit = figurBit(q.plats, 12.5, k && !rad.startat && !rad.folk?.length);
    bit.setAttribute('aria-hidden', 'true');
    vem.append(namnrad(q), el('small', 'typen', lokalt ? 'Samma mobil' + (rad.snabbt ? ', snabbt' : '') : spel)); kant.append(el('span', 'lage', lage), el('small', 'tid', tidText(q)));
    oppna.append(bit, vem, kant, el('i', 'pil'));
    oppna.setAttribute('aria-label', [rad.namn, vantarSvar ? lage : rad.lage, spel, tidText(q), olast && 'nytt meddelande'].filter(Boolean).join(', '));
    if (olast) ruta.classList.add('nytt');
    oppna.onclick = () => (rad.inbjudan ? visaUtmanad(k) : k ? oppnaFranLista(k, oppna) : oppnaLokalt(lokalt));
    const bort = el('button', 'ikon'); bort.setAttribute('aria-label', `Ta bort partiet mot ${rad.namn}`); bort.innerHTML = '<svg><use href="#i-kryss"/></svg>';
    bort.onclick = () => fragaBort(k, lokalt, rad);
    ruta.append(oppna, bort);
    return flera && (!i || grupp(visas[i - 1]) !== grupp(q)) ? [el('h3', 'grupp', GRUPPER[grupp(q)]), ruta] : [ruta];
  }));
  if (visas.length < alla.length) { const m = el('button', 'lank', `Visa alla ${alla.length} st`); m.onclick = () => { visaAlla = true; ritaPartier(); }; $('partiLista').append(m); }
}
function oppnaLokalt(s) {
  try { borja(s.deltagare, s.drag, { omgang: s.omgang, id: s.id, snabbt: s.snabbt }); } catch { notis('Partiet kunde inte läsas in'); visa('start'); }
}
async function oppnaFranLista(k, knapp) {
  knapp.disabled = true;
  try {
    const n = await anslut(), r = rumData[k] || await n.las(k);
    if (!r?.spelare?.[n.uid]) { glomRum(k); ritaPartier(); return notis('Partiet finns inte längre'); }
    if (!$('start').hidden) await oppnaRum(k, r);
  } catch { notis('Ingen kontakt med servern. Försök igen.'); } finally { knapp.disabled = false; }
}
function fragaBort(k, lokalt, rad) {
  const ut = el('div'), startat = !!rad.startat, min = rad.utmanare && !rad.slut;
  ut.append(el('h3', '', rad.inbjudan ? 'Tacka nej?' : min ? 'Dra tillbaka utmaningen?' : k && !startat ? 'Lämna rummet?' : 'Ta bort partiet?'), el('p', 'info',
    rad.inbjudan ? `Utmaningen från ${rad.namn} försvinner ur din lista.` : lokalt ? 'Partiet raderas och går inte att få tillbaka.' : min ? 'Länken du skickade slutar fungera.' : !startat ? 'Du går ur rummet. De andra kan starta utan dig.'
      : rad.slut ? 'Det försvinner bara ur din lista.' : `Det försvinner bara ur din lista. De andra väntar fortfarande på dig. Rumskoden ${k} tar dig tillbaka.`));
  const ja = el('button', 'knapp ljus bred', rad.inbjudan ? 'Tacka nej' : min ? 'Dra tillbaka' : k && !startat ? 'Lämna' : 'Ta bort'), nej = el('button', 'knapp bred', 'Avbryt');
  nej.onclick = stangArk;
  ja.onclick = () => {
    if (lokalt) minne.spara('partier', lasLokala().filter((s) => s.id !== lokalt.id));
    else { glomRum(k); if (!startat && !rad.inbjudan) anslut().then((n) => n.skriv(k, { [`spelare/${n.uid}`]: null, ...(min ? { spel: { utmaning: { antal: 4, avbruten: true } } } : {}) })).catch(() => {}); }
    stangArk(); ritaPartier();
  };
  ut.append(ja, nej); oppnaArk(ut);
}

export { andraRum, foljPartier, glomRum, kanda, lasLokala, lasRummen, ritaPartier, slutaFolja, sparaLokalt };
