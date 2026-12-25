// Adminsida: läser alla rum en gång (och vid "Uppdatera"). Skriver och raderar ingenting, läser inga chattar.
import { anslut } from './nat.js';
import * as R from './regler.js';
import { arTest, sedan } from './partier.js';

const TEST = new URLSearchParams(location.search).has('testadmin');
const SDK = 'https://www.gstatic.com/firebasejs/10.12.0/firebase-database.js';
const $ = (id) => document.getElementById(id);

// Det enda som pratar med databasen. Testläget (?testadmin) använder window.__admin = { uid, admin, rum }.
async function hamta() {
  if (TEST) {
    const t = window.__admin || {};
    if (t.fel) throw new Error(t.fel);
    return { uid: t.uid || 'testuid', admin: t.admin !== false, rum: t.rum || null };
  }
  const { uid } = await anslut();
  const D = await import(SDK), db = D.getDatabase();
  const ar = await D.get(D.ref(db, 'admin/' + uid)).then((s) => s.val() === true, () => false);
  if (!ar) return { uid, admin: false };
  return { uid, admin: true, rum: (await D.get(D.ref(db, 'rum'))).val() };
}

const el = (tagg, klass, text) => { const e = document.createElement(tagg); if (klass) e.className = klass; if (text != null) e.textContent = text; return e; };
const genitiv = (n) => (/[sxz]$/i.test(n) ? n : n + (/\d$/.test(n) ? ':s' : 's'));
const nr = (v) => (typeof v === 'number' && isFinite(v) ? v : null);
const lista = (v) => (v && typeof v === 'object' ? Object.values(v) : []);

// Gör om ett rum till en rad. Kastar om rummet är trasigt.
export function tolka(kod, rum, nu = Date.now()) {
  const online = rum.online && typeof rum.online === 'object' ? rum.online : {};
  const framme = (uid) => !!uid && online[uid] === true;
  const senast = nr(rum.senast), skapad = nr(rum.skapad);
  const l = R.lasRum(rum);
  if (l) {
    const namn = l.deltagare.map((d) => ({ text: String(d.namn) + (d.dator ? ' (dator)' : ''), framme: framme(d.uid) }));
    const rad = { kod, namn, snabbt: !!rum.spel.snabbt, drag: l.nr, senast, skapad, uids: l.deltagare.filter((d) => d.uid && !d.dator).map((d) => d.uid) };
    if (l.spel.klar) {
      const v = R.resultat(l.spel).filter((r) => r.plats === 1).map((r) => l.deltagare[r.deltagare].namn);
      return { ...rad, del: 'slut', lage: v.length > 1 ? 'Delad seger: ' + v.join(', ') : `${v[0]} vann` };
    }
    return { ...rad, del: 'pagar', lage: `${genitiv(String(l.tur.namn))} tur` };
  }
  const utm = rum.spel?.utmaning;
  if (rum.spel && !utm && !rum.spel.snabbt) throw new Error('trasigt spel');
  const sp = Object.entries(rum.spelare && typeof rum.spelare === 'object' ? rum.spelare : {});
  const namn = sp.map(([uid, s]) => ({ text: String(s?.namn ?? '?'), framme: framme(uid) }));
  const bottar = Array.isArray(rum.bottar) ? rum.bottar.length : lista(rum.bottar).length;
  if (bottar) namn.push({ text: bottar === 1 ? '1 dator' : `${bottar} datorer`, framme: false });
  if (!namn.length) throw new Error('tomt rum');
  return { kod, del: 'vantar', namn, snabbt: !!rum.spel?.snabbt, lage: utm ? (utm.avbruten ? 'Tillbakadragen utmaning' : `Utmaning, ${sp.length} av ${utm.antal} är med`) : sp.length + bottar < 2 ? 'Väntar på spelare' : 'Väntar på start', drag: null, senast: null, skapad, uids: sp.map(([u]) => u) };
}

export function bygg(rum, nu = Date.now()) {
  const delar = { pagar: [], vantar: [], slut: [], trasiga: [] }, online = new Set(), spelare = new Set();
  for (const [kod, r] of Object.entries(rum || {})) {
    if (arTest(r)) continue;
    if (r && typeof r === 'object' && !r.spel && !lista(r.spelare).length) continue; // alla har gått ur, städas bort av tjänsten
    try {
      if (!r || typeof r !== 'object') throw new Error('inte ett rum');
      for (const [u, v] of Object.entries(r.online && typeof r.online === 'object' ? r.online : {})) if (v === true) online.add(u);
      const rad = tolka(kod, r, nu);
      if (rad.del === 'pagar') rad.uids.forEach((u) => spelare.add(u));
      delar[rad.del].push(rad);
    } catch { delar.trasiga.push({ kod }); }
  }
  const tidAv = (r) => r.senast ?? r.skapad ?? 0;
  for (const d of [delar.pagar, delar.vantar, delar.slut]) d.sort((a, b) => tidAv(b) - tidAv(a));
  return { delar, siffror: { pagar: delar.pagar.length, spelare: spelare.size, online: online.size, vantar: delar.vantar.length, slut: delar.slut.length } };
}

function radEl(r, nu) {
  const rad = el('div', 'parti'), i = el('div', 'oppna');
  const n = el('div', 'n');
  r.namn.forEach((p, k) => {
    const s = el('span', 'sp');
    if (p.framme) { const pr = el('i', 'framme'); pr.title = 'Spelar just nu'; s.append(pr); }
    s.append(p.text + (k === r.namn.length - 1 ? '' : r.del === 'vantar' ? ',' : ' mot'));
    n.append(s);
  });
  const under = el('div', 'under'), tid = r.senast ?? r.skapad;
  under.append(el('span', 'lage', r.lage));
  if (r.senast != null) under.append(el('span', 'tid', sedan(r.senast, nu)));
  else if (r.del === 'vantar' && r.skapad != null) under.append(el('span', 'tid', 'skapad ' + sedan(r.skapad, nu)));
  const liten = el('div', 'liten', [r.snabbt && 'Snabbt', r.drag != null ? `${r.drag} drag` : '', r.kod].filter(Boolean).join(' · '));
  i.append(n, under, liten); rad.append(i);
  return rad;
}

function visa(data, nu) {
  const { delar, siffror } = bygg(data.rum, nu);
  const s = $('siffror'); s.replaceChildren();
  for (const [v, t] of [[siffror.pagar, 'Pågående partier'], [siffror.spelare, 'Spelare i dem'], [siffror.online, 'Spelar just nu'], [siffror.vantar, 'Väntande rum'], [siffror.slut, 'Färdiga']]) {
    const d = el('div', 'siffra'); d.append(el('b', '', String(v)), el('span', '', t)); s.append(d);
  }
  const L = $('listor'); L.replaceChildren();
  const delasRubrik = [['pagar', 'Pågår'], ['vantar', 'Väntar på start'], ['slut', 'Slut'], ['trasiga', 'Kunde inte läsas']];
  for (const [nyckel, rubrik] of delasRubrik) {
    if (!delar[nyckel].length) continue;
    const sek = el('section'), h = el('h2', '', rubrik), lst = el('div', 'lista');
    h.append(el('small', '', String(delar[nyckel].length)));
    for (const r of delar[nyckel]) {
      if (nyckel === 'trasiga') { const p = el('div', 'parti trasig'), o = el('div', 'oppna'); o.append(el('div', 'n', 'Rum ' + r.kod), el('div', 'under', 'Rummet går inte att tolka')); p.append(o); lst.append(p); }
      else lst.append(radEl(r, nu));
    }
    sek.append(h, lst); L.append(sek);
  }
  if (!L.children.length) L.append(el('p', 'tomt', 'Inga rum just nu.'));
}

async function kor() {
  $('uppdatera').disabled = true; $('igen').disabled = true;
  let d;
  try { d = await hamta(); } catch (e) {
    $('laddar').hidden = true;
    if ($('innehall').hidden && $('nekad').hidden) { $('nekad').hidden = false; $('mittId').textContent = '–'; $('kopiera').hidden = true; }
    const m = $('innehall').hidden ? $('nekMed') : $('felrad');
    m.hidden = false; m.textContent = 'Kunde inte hämta: ' + (e.message || e);
    $('uppdatera').disabled = false; $('igen').disabled = false; return;
  }
  $('laddar').hidden = true; $('felrad').hidden = true; $('nekMed').hidden = true;
  $('uppdatera').disabled = false; $('igen').disabled = false;
  if (!d.admin) {
    $('innehall').hidden = true; $('nekad').hidden = false; $('kopiera').hidden = false; $('mittId').textContent = d.uid;
    return;
  }
  $('nekad').hidden = true; $('innehall').hidden = false;
  const nu = Date.now();
  visa(d, nu);
  $('hamtad').textContent = 'Hämtades ' + new Date(nu).toLocaleTimeString('sv-SE', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

$('uppdatera').onclick = kor;
$('igen').onclick = kor;
$('kopiera').onclick = async () => {
  const t = $('mittId').textContent;
  try { await navigator.clipboard.writeText(t); } catch {
    const r = document.createRange(); r.selectNodeContents($('mittId')); getSelection().removeAllRanges(); getSelection().addRange(r); document.execCommand?.('copy');
  }
  $('kopiera').textContent = 'Kopierat'; setTimeout(() => { $('kopiera').textContent = 'Kopiera id'; }, 1500);
};
kor();
