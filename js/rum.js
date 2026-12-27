// Var sin mobil: skapa rum, gå med, lobbyn och dela länken.
import { taOver } from './enhet.js';
import * as Notis from './notis.js';
import { $, DATORN, NIVA, el, minne } from './bas.js';
import { platsRad, visaKod } from './delar.js';
import { notis, oppnaArk, visa } from './skal.js';
import { borja, deltagare, p, ritaAllt, utforDrag } from './spelplan.js';
import { antalText, datorNamn, snabbt } from './lokal.js';
import { ritaUtmaning } from './utmaning.js';
import { nollstallChatt, nyChatt, ritaPrick } from './chatt.js';
import { andraRum, glomRum, kanda } from './partilista.js';
import { SYNK, anslut, gaMed, skapaRum } from './nat.js';

let slutaLyssna = null, kod = null, uid = null, rum = null, oppnaChattI = null;
const oppnaChattSen = (k) => { oppnaChattI = k; };
const vack = async () => { const n = await anslut(); n.signal(kod); n.senast(kod); };
$('namn').value = minne.las('namn') || '';
$('tillNat').onclick = () => { $('natInfo').textContent = ''; visa('nat'); };
async function tillRum(hamtaKod) {
  const namn = $('namn').value.trim();
  document.activeElement?.blur?.();
  if (!namn) { $('natInfo').textContent = 'Skriv ditt namn först.'; $('namn').focus(); return; }
  minne.spara('namn', namn); $('natInfo').textContent = 'Ansluter …'; $('utmana').disabled = $('skapaRum').disabled = $('gaMed').disabled = true;
  try { await oppnaRum(await hamtaKod(namn)); $('natInfo').textContent = ''; }
  catch (e) { if (/inget rum/.test(e.message)) glomRum($('kod').value.trim().toUpperCase()); $('natInfo').textContent = /PERMISSION|network|fetch/i.test(e.message) ? 'Ingen kontakt med servern. Försök igen.' : SYNK && /tagna|fullt|redan börjat/.test(e.message) ? 'Partiet är fullt. Är du redan en av spelarna? Tryck på Spela på flera enheter här nedanför, så flyttar du det hit.' : e.message; }
  $('utmana').disabled = $('skapaRum').disabled = $('gaMed').disabled = false;
}
$('skapaRum').onclick = () => tillRum((namn) => skapaRum(namn, 0, snabbt));
let utmanAntal = 2;
document.querySelectorAll('#utmanAntal button').forEach((b) => { b.onclick = () => {
  sattAntal(+b.textContent); valda = valda.slice(0, utmanAntal - 1); ritaKanda();
}; });
function sattAntal(antal) {
  utmanAntal = antal; document.querySelectorAll('#utmanAntal button').forEach((q) => q.setAttribute('aria-pressed', +q.textContent === antal));
}
// De man har spelat med går att utmana direkt, utan länk. Notisen öppnar deras app.
let valda = [];
function ritaKanda() {
  const alla = kanda(); valda = valda.filter((u) => alla.some((q) => q.uid === u)); $('kandaRad').hidden = !alla.length;
  $('kanda').replaceChildren(...alla.map((q) => {
    const k = el('button', 'namnval', q.namn), vald = valda.includes(q.uid); k.setAttribute('aria-pressed', vald);
    k.onclick = () => { valda = vald ? valda.filter((u) => u !== q.uid) : [...valda, q.uid].slice(-3); if (valda.length >= utmanAntal) sattAntal(valda.length + 1); ritaKanda(); };
    return k;
  }));
  const namn = valda.map((u) => alla.find((q) => q.uid === u).namn);
  $('utmana').textContent = namn.length ? `Utmana ${namn.length > 1 ? namn.slice(0, -1).join(', ') + ' och ' : ''}${namn.at(-1)}` : 'Utmana någon';
  $('utmanaInfo').textContent = !namn.length ? 'Skicka en länk. De andra svarar när de vill, utan att installera något.' : namn.length < utmanAntal - 1 ? 'De får en notis som öppnar appen. Till resten skickar du en länk.' : 'Utmaningen kommer som en notis och hamnar i listan på startsidan.';
}
$('utmana').onclick = async () => {
  const bjudna = valda, alla = bjudna.length === utmanAntal - 1;
  await tillRum((namn) => skapaRum(namn, utmanAntal, snabbt, bjudna));
  if (kod && !$('lobby').hidden) { valda = []; if (alla) notis('Utmaningen är skickad'); else bjudIn(true); } // en del webbläsare kräver ett nytt tryck, då finns rutan med koden
};
$('gaMed').onclick = () => {
  const lang = $('kod').value.replace(/\s/g, '').toUpperCase();
  if (SYNK && /^[A-HJ-NP-Z]{8}$/.test(lang)) return taOver(lang, $('natInfo')); // koden för att flytta partier hit
  return tillRum(async (namn) => {
  const k = $('kod').value.trim().toUpperCase();
  if (!/^[A-HJ-NP-Z]{5}$/.test(k)) throw new Error('Koden har fem bokstäver.');
  await gaMed(k, namn); return k;
  });
};
// Vilka i rummet som har notiser på: true, false eller undefined när vi inte vet.
const harNotis = {}; let notisAv = {};
function foljNotiser(n) {
  for (const u of Object.keys(rum?.spelare || {})) if (u !== uid && !notisAv[u]) notisAv[u] = n.lyssnaNotis(u, (v) => { if (harNotis[u] !== v) { harNotis[u] = v; if (p?.kod) ritaAllt(); } });
}
async function oppnaRum(k, data) { // data: rummet om det redan är läst, då visas partiet direkt
  const n = await anslut(); uid = n.uid; kod = k; history.replaceState(null, '', '#' + k); andraRum(k, { tid: Date.now() }); n.mina(k, Date.now()); Notis.fornya();
  if (data) nyttLage(data); else visa('lobby'); // före lyssnaren, som kan byta till spelet direkt
  const av = n.lyssna(k, nyttLage), bort = n.narvaro(k);
  nollstallChatt();
  const chattAv = SYNK && n.lyssnaChatt(k, 50, nyChatt);
  slutaLyssna = () => { av(); bort(); if (chattAv) chattAv(); for (const sluta of Object.values(notisAv)) sluta(); notisAv = {}; };
  if (rum) foljNotiser(n);
}
// Partiet ligger kvar i listan på startsidan.
function stangRum() { slutaLyssna?.(); slutaLyssna = null; kod = rum = notisRum = null; history.replaceState(null, '', location.pathname + location.search); }
$('lamnaLobby').onclick = () => { stangRum(); visa('start'); };

function nyttLage(r) { // körs varje gång något i rummet ändras
  if (!r || !kod) return;
  rum = r; ritaPrick();
  if (slutaLyssna) anslut().then((n) => { if (kod && rum) foljNotiser(n); }).catch(() => {});
  if (!r.spel?.deltagare) return ritaLobby();
  if (!r.spelare?.[uid]) { glomRum(kod); stangRum(); visa('start'); return notis('Du är inte med i rummet längre'); }
  const lista = Object.values(r.spel.deltagare), drag = [];
  for (let i = 0; r.drag?.[r.spel.omgang]?.[i]; i++) drag.push(r.drag[r.spel.omgang][i]);
  if (!p || p.kod !== kod || p.omgang !== r.spel.omgang) {
    try { borja(lista, drag, { kod, omgang: r.spel.omgang, snabbt: !!r.spel.snabbt }); if (SYNK && oppnaChattI === kod) oppnaArk('chatt'); oppnaChattI = null; } catch { notis('Partiet kunde inte läsas in'); }
    return;
  }
  p.deltagare = lista;
  try { drag.slice(p.drag.length).forEach(utforDrag); } catch { notis('Ett ogiltigt drag stoppades'); }
  ritaAllt();
}
// Raderna ritas bara om när något har ändrats, och bara den som kom in sedan sist rör sig: inget får flytta sig när rummet laddas.
let ritad = '', inne = { kod: null, vilka: [] };
function fyllLobby(platser) { // svarar med de nya platsernas nummer
  const nu = JSON.stringify([kod, platser]), vilka = platser.flatMap((q) => q.nyckel || []); if (nu === ritad) return [];
  const nya = inne.kod === kod ? platser.filter((q) => q.nyckel && !inne.vilka.includes(q.nyckel)).map((q) => q.plats) : []; ritad = nu; inne = { kod, vilka };
  $('lobbyLista').replaceChildren(...platser.map((q) => platsRad(q, nya.includes(q.plats)))); return nya;
}
// Notisraden finns på startsidan. Här visas den bara för den som väntar på svar på en utmaning och inte har notiser på.
// Det bestäms en gång när rummet öppnas, så att raden inte försvinner när man slår på den.
let notisRum = null;
function ritaNotisrad(vantar) {
  if (notisRum === kod) return; notisRum = kod;
  const rad = $('lobby').querySelector('.notisval'); rad.hidden = true;
  if (vantar && ['av', 'installera'].includes(Notis.lage())) Notis.ritaVal(rad);
}
function ritaLobby() {
  if ($('lobby').hidden) visa('lobby');
  visaKod($('visaKod'), kod); $('lobbyTyp').hidden = !rum.spel?.snabbt;
  const utm = rum.spel?.utmaning;
  $('lobbyRubrik').textContent = utm ? 'Utmaning' : 'Rummet';
  ritaNotisrad(utm && !utm.avbruten);
  if (utm) return ritaUtmaning(utm);
  $('delaKod').hidden = false; $('utmBild').hidden = $('skickaUtm').hidden = true; $('startaNat').textContent = 'Starta'; $('startaNat').classList.add('ljus');
  const vard = rum.vard === uid, bottar = Object.values(rum.bottar || {});
  const folk = Object.entries(rum.spelare || {}).sort((a, b) => a[1].tid - b[1].tid).slice(0, 4), n = folk.length + bottar.length;
  const satt = async (b) => (await anslut()).skriv(kod, { bottar: b.length ? b : null });
  const tva = n === 2, byt = { latt: 'medel', medel: 'svar' };
  fyllLobby([
    ...folk.map(([id, s], i) => ({ nyckel: id, plats: i, tva, namn: s.namn, under: id === uid ? 'Du' : id === rum.vard ? 'Skapade rummet' : 'Är med' })),
    ...bottar.map((b, i) => ({ nyckel: 'dator' + i, plats: folk.length + i, tva, namn: NIVA[b], under: DATORN[b], ...(vard ? { knapp: 'Byt', tryck: () => satt(byt[b] ? bottar.with(i, byt[b]) : bottar.toSpliced(i, 1)) } : {}) })),
    ...Array.from({ length: Math.max(0, 4 - n) }, (_, i) => ({ plats: n + i, tom: true, namn: 'Ledig plats', ...(vard ? { knapp: 'Lägg till dator', tryck: () => satt([...bottar, 'latt']) } : {}) })),
  ]);
  $('lobbyInfo').textContent = vard ? (n < 2 ? 'Bjud in någon, eller lägg till en dator.' : antalText(Math.min(4, n))) : 'Väntar på att den som skapade rummet startar.';
  $('startaNat').hidden = !vard; $('startaNat').disabled = n < 2 || n > 4;
  $('startaNat').onclick = () => startaNat(folk, bottar);
}
async function startaNat(folk, bottar, extra = {}) {
  const deltagare = datorNamn([...folk.map(([id, s]) => ({ namn: s.namn, uid: id })), ...bottar.map((dator) => ({ dator }))]);
  try { await (await anslut()).skriv(kod, { spel: { omgang: 1, deltagare, ...(rum?.spel?.snabbt ? { snabbt: true } : {}), ...extra } }); vack(); return true; } catch { notis('Kunde inte starta. Försök igen.'); return false; }
}

async function dela(text, url) { // mobilens egen delningsruta, annars kopieras texten
  if (navigator.share) return navigator.share({ title: 'Hörnsten', text, url }).catch(() => {});
  try { await navigator.clipboard.writeText(`${text} ${url}`); notis('Kopierat, klistra in i ett meddelande'); } catch { prompt('Kopiera länken', url); }
}
function bjudIn(sjalv) {
  const bas = location.href.split('#')[0];
  if (!rum?.spel?.utmaning && !sjalv) return dela(`Spela Hörnsten med mig! Rumskod ${kod}`, `${bas}#${kod}`);
  if (sjalv && !navigator.share) return; // på datorn kopieras länken först när man trycker
  dela(`${minne.las('namn')} utmanar dig i Hörnsten! Tryck här för att spela:`, `${bas}#${kod}-utmaning`);
}
$('delaKod').onclick = $('skickaUtm').onclick = () => bjudIn();

export { fyllLobby, harNotis, kod, nyttLage, oppnaChattSen, oppnaRum, ritaKanda, rum, stangRum, startaNat, uid, vack };
