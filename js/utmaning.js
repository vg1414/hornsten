// Utmana någon med en länk.
import * as Notis from './notis.js';
import { $, el, minne } from './bas.js';
import { notis, oppnaArk, stangArk, visa } from './skal.js';
import { p } from './spelplan.js';
import { platser } from './lokal.js';
import { fyllLobby, kod, oppnaRum, rum, stangRum, startaNat, uid } from './rum.js';
import { kedja } from './delar.js';
import { stilla } from './effekter.js';
import { glomRum, kanda } from './partilista.js';
import { anslut, gaMed } from './nat.js';
import { folkI } from './partier.js';

// Ett rum med bestämt antal platser. Är alla fyllda startar partiet så fort utmanaren har rummet öppet.
let startar = null;
const kedjebredd = () => Math.min(440, innerWidth) - 40;
function ritaUtmaning(utm) {
  const folk = folkI(rum), vard = rum.vard === uid, kvar = utm.antal - folk.length;
  if (!vard && !folk.some(([id]) => id === uid)) { // två svarade samtidigt på den sista platsen
    const k = kod; anslut().then((n) => n.skriv(k, { [`spelare/${n.uid}`]: null })).catch(() => {});
    glomRum(k); stangRum(); visa('start'); return notis('Alla platser är tagna');
  }
  const vantar = Object.keys(utm.bjudna || {}).filter((u) => !rum.spelare?.[u]), namnen = Object.fromEntries(kanda().map((q) => [q.uid, q.namn]));
  const nya = fyllLobby(Array.from({ length: utm.antal }, (_, i) => {
    const [id, s] = folk[i] || [], bjuden = vard && namnen[vantar[i - folk.length]];
    return id ? { nyckel: id, plats: i, tva: utm.antal === 2, namn: s.namn, under: id === uid ? 'Du' : id === rum.vard ? 'Utmanar' : 'Är med' }
      : { plats: i, tom: true, namn: bjuden ? `Väntar på ${bjuden}` : 'Väntar på svar', under: bjuden ? 'Har fått en notis' : '' };
  }));
  const bild = `${kod}/${folk.length}/${utm.antal}/${!!utm.avbruten}`;
  if ($('utmBild').dataset.bild !== bild) { $('utmBild').dataset.bild = bild; $('utmBild').replaceChildren(kedja(utm.antal, folk.length, { bredd: kedjebredd() - 30, nya }), el('small', '', utm.avbruten ? 'Tillbakadragen' : kvar ? `${folk.length} av ${utm.antal} är med` : 'Alla är med')); }
  $('utmBild').hidden = false;
  $('delaKod').hidden = true; $('skickaUtm').hidden = !vard || !kvar || !!utm.avbruten; $('startaNat').classList.remove('ljus');
  $('skickaUtm').textContent = vantar.length >= kvar ? 'Skicka en länk också' : 'Skicka utmaningen'; $('skickaUtm').classList.toggle('ljus', vantar.length < kvar);
  $('lobbyInfo').textContent = (utm.avbruten ? 'Utmaningen är tillbakadragen.' : !kvar ? (vard ? 'Alla är med, partiet startar …' : `Alla är med. ${rum.spelare[rum.vard]?.namn || 'Utmanaren'} börjar.`)
    : vard ? 'Partiet startar när alla har svarat. Du kan stänga sidan så länge.' : `Du är med! Väntar på ${kvar} till. Du kan stänga sidan så länge.`);
  $('startaNat').hidden = !vard || !kvar || !!utm.avbruten; $('startaNat').disabled = false; $('startaNat').textContent = 'Starta ändå';
  $('startaNat').onclick = startaAnda;
  if (vard && !kvar && !utm.avbruten && startar !== kod) { startar = kod; startaNat(folk, [], { utmaning: utm }).then((gick) => { if (!gick) startar = null; }); }
}
function startaAnda() {
  const ut = el('div'), utm = rum.spel.utmaning, folk = folkI(rum), kvar = utm.antal - folk.length;
  const val = (ikon, farg, rubrik, text, bottar) => {
    const k = el('button', 'knapp val litet'), t = el('span', '', rubrik);
    k.style.setProperty('--k', `var(--f${farg})`); k.innerHTML = `<svg aria-hidden="true"><use href="#i-${ikon}"/></svg>`; t.append(el('small', '', text)); k.append(t);
    k.onclick = () => { stangArk(); if (rum?.spel?.utmaning && !rum.spel.deltagare) startaNat(folkI(rum), bottar, { utmaning: utm }); };
    return k;
  };
  const namn = folk.map(([id, s]) => (id === uid ? 'Du' : s.namn)), val2 = el('div', 'knappar'), nej = el('button', 'lank bred', 'Vänta på svar');
  if (folk.length > 1) val2.append(val('folk', 3, 'Spela utan dem', `${namn.slice(0, -1).join(', ')} och ${namn.at(-1)}`, []));
  val2.append(val('dator', 1, 'Fyll på med datorn', kvar === 1 ? 'Datorn tar den tomma platsen' : `Datorn tar ${kvar} tomma platser`, Array(kvar).fill('medel')));
  nej.onclick = stangArk;
  ut.append(el('h3', '', 'Starta ändå?'), el('p', 'info', 'De som inte har svarat kan inte gå med efteråt.'), val2, nej); oppnaArk(ut);
}
// Den som öppnar en utmaningslänk ser vem som utmanar innan den går med.
async function visaUtmanad(k) {
  visa('utmanad'); $('utmanadBild').replaceChildren(); $('utmanadForm').hidden = false; $('utmanadRubrik').textContent = 'Du är utmanad!'; $('utmanadVilka').textContent = '';
  $('harApp').hidden = !(Notis.iphone && !Notis.installerad); $('harAppKod').textContent = k;
  $('utmanadBild').classList.remove('landar'); $('utmanadNamn').value = minne.las('namn') || ''; $('utmanadInfo').textContent = ''; $('anta').disabled = true;
  const stopp = (text) => { $('harApp').hidden = true; $('utmanadBild').replaceChildren(); $('utmanadRubrik').textContent = text; $('utmanadForm').hidden = true; };
  try {
    const n = await anslut(), r = await n.las(k), u = r?.spel?.utmaning;
    if (r?.spelare?.[n.uid]) return await oppnaRum(k, r);
    if (!r?.vard) return stopp('Utmaningen finns inte längre');
    if (u?.avbruten) return stopp('Utmaningen är tillbakadragen');
    if (r.spel?.deltagare || folkI(r).length >= (u?.antal || 4)) return stopp('Alla platser är tagna');
    $('utmanadRubrik').textContent = `${r.spelare?.[r.vard]?.namn || 'Någon'} utmanar dig`;
    const med = folkI(r).length; $('utmanadBild').replaceChildren(kedja(u?.antal || Math.max(2, med + 1), med, { bredd: kedjebredd(), din: med })); // din bit svävar vid sin plats
    const andra = folkI(r).filter(([id]) => id !== r.vard).map(([, s]) => s.namn);
    $('utmanadVilka').textContent = (r.spel?.snabbt ? 'Snabbt spel. ' : '') + (u?.antal > 2 ? `Ni blir ${u.antal} spelare.${andra.length ? ' Redan med: ' + andra.join(', ') + '.' : ''}` : 'Ett brädspel där man bygger hörn mot hörn. Inget att installera.');
    $('anta').disabled = false;
  } catch { $('utmanadInfo').textContent = 'Ingen kontakt med servern. Ladda om sidan och försök igen.'; }
  $('anta').onclick = async () => {
    const namn = $('utmanadNamn').value.trim(); if (!namn) { $('utmanadInfo').textContent = 'Skriv ditt namn först.'; return $('utmanadNamn').focus(); }
    minne.spara('namn', namn); $('namn').value = namn; $('anta').disabled = true; $('utmanadInfo').textContent = 'Ansluter …';
    try { await gaMed(k, namn); if (!stilla) { $('utmanadBild').classList.add('landar'); await new Promise((klar) => setTimeout(klar, 620)); } await oppnaRum(k); } catch (e) { if (/^(Alla|Utmaningen)/.test(e.message)) stopp(e.message.replace(/\.$/, '')); $('utmanadInfo').textContent = /^(Alla|Utmaningen|Det finns)/.test(e.message) ? '' : 'Ingen kontakt med servern. Försök igen.'; $('anta').disabled = false; }
  };
}
// En gång, efter första draget: den som inte har notiser får veta att de finns.
function tipsaOmNotiser() {
  if (minne.las('notistips') || !['av', 'installera'].includes(Notis.lage())) return;
  minne.spara('notistips', true);
  setTimeout(() => {
    if (!p?.kod || p.spel.klar || $('spel').hidden || !$('ark').hidden) return;
    const ut = el('div'), val = el('div', 'notisval'), ok = el('button', 'knapp bred', 'Klar');
    ut.append(el('h3', '', 'Få veta när det är din tur'), el('p', 'info', 'Då kan du stänga spelet så länge.' + (Notis.iphone && !Notis.installerad ? ' På iPhone behöver spelet ligga på hemskärmen först.' : '')), val, ok);
    ok.onclick = stangArk; Notis.ritaVal(val); oppnaArk(ut);
  }, 1500);
}

export { ritaUtmaning, tipsaOmNotiser, visaUtmanad };
