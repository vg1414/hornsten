// Körs på Oracle-servern som en egen, avskild tjänst (se tjanst/hornsten.service). Lyssnar på Firebase (bara utgående trafik) och
//  1. skickar notis till den som står på tur men inte har spelet framme,
//  2. lägger datorspelarnas drag om ingen mobil gör det,
//  3. skickar notis om nya chattmeddelanden,
//  4. raderar rum som inte används längre.
// Stannar programmet fungerar spelet ändå, men utan notiser.
import fs from 'node:fs';
import os from 'node:os';
import config from '../js/firebase-config.js';
import { valjDrag } from '../js/dator.js';
import { dragTillText } from '../js/regler.js';
import { skicka, nyaNycklar } from './webbpush.js';
import { lasRum, notistext, skaBort, chattnotiser, paminnelse, utmaningsnotis, inbjudningar } from './lage.js';

const FIL = (process.env.STATE_DIRECTORY || os.homedir() + '/.config/hornsten') + '/notis.json', SIDA = 'https://vg1414.github.io/hornsten/';
const vanta = (ms) => new Promise((r) => setTimeout(r, ms));
let h = fs.existsSync(FIL) ? JSON.parse(fs.readFileSync(FIL)) : { vapid: nyaNycklar() };
const spara = () => fs.writeFileSync(FIL, JSON.stringify(h), { mode: 0o600 });

let token, giltigTill = 0;
async function logga() { // tjänsten har ett eget anonymt konto som reglerna känner igen
  if (Date.now() < giltigTill) return token;
  const post = async (url, data) => {
    const s = await fetch(`${url}?key=${config.apiKey}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data), signal: AbortSignal.timeout(15000) });
    const j = await s.json(); if (!s.ok) throw new Error('inloggning: ' + j.error?.message); return j;
  };
  if (h.refresh) token = (await post('https://securetoken.googleapis.com/v1/token', { grant_type: 'refresh_token', refresh_token: h.refresh })).id_token;
  else {
    const j = await post('https://identitytoolkit.googleapis.com/v1/accounts:signUp', { returnSecureToken: true });
    token = j.idToken; h.refresh = j.refreshToken; h.uid = j.localId; spara();
  }
  giltigTill = Date.now() + 50 * 60000;
  return token;
}
async function db(metod, vag, data, extra = '') {
  const s = await fetch(`${config.databaseURL}/${vag}.json?auth=${await logga()}${extra}`, { method: metod, body: data === undefined ? undefined : JSON.stringify(data), signal: AbortSignal.timeout(15000) });
  if (!s.ok) throw new Error(`${metod} ${vag.split('/')[0]}: ${s.status}`);
  return s.json();
}

const meddela = (l, kod, uid) => notis(uid, notistext(l, kod), `${kod} ${l.spel.klar ? 'slut' : 'tur'} drag ${l.nr}`);
async function notis(uid, innehall, logg) {
  const m = await db('GET', `push/${uid}`);
  if (!m) return;
  const status = await skicka(m, innehall, h.vapid, SIDA);
  console.log(logg, 'notis', status);
  if (status === 404 || status === 410) await db('DELETE', `push/${uid}`); // mobilen har stängt av notiser
}

const igang = new Map(); // kod → senaste signalen, så att en äldre körning avbryts
async function skot(kod, signal) {
  if (!/^[A-HJ-NP-Z]{5}$/.test(kod) || igang.get(kod) === signal) return;
  igang.set(kod, signal);
  h.aktiv = { ...h.aktiv, [kod]: Date.now() };
  const aktuell = () => igang.get(kod) === signal;
  try {
    let nyckel = null;
    for (let varv = 0; varv < 90 && aktuell(); varv++) {
      const rum = await db('GET', `rum/${kod}`), l = lasRum(rum);
      for (const q of inbjudningar(rum, h.bjudna?.[kod] || {}, kod)) { // utmaningen hamnar i deras lista även utan notis
        await db('PUT', `mina/${q.uid}/${kod}`, Date.now());
        h.bjudna = { ...h.bjudna, [kod]: { ...h.bjudna?.[kod], [q.uid]: true } }; spara();
        await notis(q.uid, q.innehall, `${kod} inbjudan`).catch((e) => console.log(e.message));
      }
      if (!l && utmaningsnotis(rum, kod)) {
        if (rum.online?.[rum.vard]) await vanta(20000); // har utmanaren rummet öppet startar det själv
        const r2 = await db('GET', `rum/${kod}`), q = aktuell() && utmaningsnotis(r2, kod);
        if (q) await notis(r2.vard, q, `${kod} utmaning`);
        break;
      }
      if (!l || !aktuell()) break;
      if (l.tur?.dator) {
        const nu = `${l.omgang}/${l.nr}`;
        // Mobilerna får första chansen. Efter att ha tagit över fortsätter tjänsten i lugn takt.
        if (nu !== nyckel) { nyckel = nu; await vanta(varv ? 1500 : 11000); continue; }
        await db('PUT', `rum/${kod}/drag/${l.omgang}/${l.nr}`, dragTillText(valjDrag(l.spel, l.tur.dator)))
          .then(() => db('PUT', `rum/${kod}/senast`, { '.sv': 'timestamp' })).catch(() => {});
        continue;
      }
      const mal = l.spel.klar ? l.deltagare.map((d) => d.uid).filter(Boolean) : [l.tur.uid];
      const framme = mal.filter((u) => rum.online?.[u]);
      for (const u of mal) if (!framme.includes(u)) await meddela(l, kod, u).catch((e) => console.log(e.message));
      if (framme.length && !l.spel.klar) { // en mobil som dött utan att säga till ser ut att vara framme en stund
        await vanta(75000);
        if (!aktuell()) return;
        const r2 = await db('GET', `rum/${kod}`), l2 = lasRum(r2);
        if (l2 && l2.nr === l.nr && l2.omgang === l.omgang && !r2.online?.[l.tur.uid]) await meddela(l2, kod, l.tur.uid);
      }
      break;
    }
    if (aktuell()) await db('DELETE', `signal/${kod}`);
  } catch (e) { console.log(kod, e.message); }
  if (aktuell()) igang.delete(kod);
}

// Någon har tryckt på Påminn. Spärren sparas på disk, så att den gäller även efter en omstart.
async function paminn(kod) {
  if (!/^[A-HJ-NP-Z]{5}$/.test(kod)) return;
  try {
    const rum = await db('GET', `rum/${kod}`), q = paminnelse(lasRum(rum), rum, h.paminnda?.[kod], kod);
    if (q) { h.paminnda = { ...h.paminnda, [kod]: { nyckel: q.nyckel, tid: Date.now() } }; spara(); await notis(q.uid, q.innehall, `${kod} påminnelse`); }
    await db('DELETE', `signal/${kod}`);
  } catch (e) { console.log(kod, 'påminnelse', e.message); }
}

// Högst en chattnotis per spelare tills chatten har öppnats. Innehållet loggas aldrig.
const chattat = new Map(); // kod → { spelare: tid }
async function skotChatt(kod) {
  if (!/^[A-HJ-NP-Z]{5}$/.test(kod)) return;
  h.aktiv = { ...h.aktiv, [kod]: Date.now() };
  try {
    const [rum, sista] = await Promise.all([db('GET', `rum/${kod}`), db('GET', `chatt/${kod}`, undefined, '&orderBy="$key"&limitToLast=1')]);
    const m = Object.values(sista || {})[0], sedan = chattat.get(kod) || {};
    chattat.set(kod, sedan);
    for (const u of chattnotiser(rum, m, sedan)) {
      sedan[u] = m.tid;
      await notis(u, { titel: `${String(rum.spelare[m.uid]?.namn || 'Någon').slice(0, 20)} i Hörnsten`, text: String(m.text).slice(0, 200), kod, chatt: true }, `${kod} chatt`).catch((e) => console.log(e.message));
    }
    await db('DELETE', `chattsignal/${kod}`);
  } catch (e) { console.log(kod, 'chatt', e.message); }
}

// Den som slår på notiser får en testnotis. Bara nya adresser räknas, inte de som förnyas.
const kanda = new Map(); // spelare → märke för den senaste aktiveringen
async function testa(uid, m) {
  const marke = Symbol(); kanda.set(uid, marke);
  await vanta(5000); // så att man hinner låsa mobilen
  if (kanda.get(uid) !== marke) return; // hann stänga av igen
  try {
    const status = await skicka(m, { titel: 'Notiserna är på', text: 'Så här ser det ut när det är din tur.' }, h.vapid, SIDA);
    console.log('testnotis', status);
    if (status === 404 || status === 410) await db('DELETE', `push/${uid}`);
  } catch (e) { console.log('testnotis', e.message); }
}

async function lyssna(gren, nytt) {
  const stopp = new AbortController(); let vakt;
  const levande = () => { clearTimeout(vakt); vakt = setTimeout(() => stopp.abort(), 90000); }; // servern hörs var 30:e sekund
  levande();
  try {
    const s = await fetch(`${config.databaseURL}/${gren}.json?auth=${await logga()}`, { headers: { Accept: 'text/event-stream' }, signal: stopp.signal });
    if (!s.ok) throw new Error('lyssna: ' + s.status);
    console.log('lyssnar på', gren);
    let buf = '';
    for await (const bit of s.body.pipeThrough(new TextDecoderStream())) {
      levande(); buf += bit;
      const delar = buf.split('\n\n'); buf = delar.pop();
      for (const d of delar) {
        const typ = d.match(/^event: (.*)$/m)?.[1], data = d.match(/^data: (.*)$/m)?.[1];
        if (typ === 'auth_revoked' || typ === 'cancel') { giltigTill = 0; return; }
        if (typ !== 'put' && typ !== 'patch') continue;
        const { path, data: v } = JSON.parse(data);
        nytt(path, v);
      }
    }
  } finally { clearTimeout(vakt); }
}

await logga(); spara();
console.log('konto', h.uid, 'publik nyckel', h.vapid.publik); // inget av detta är hemligt
// En gång: lägger in rum från tiden före "Dina partier" i spelarnas listor.
async function fyllListor() {
  if (h.listor) return;
  for (const kod of Object.keys((await db('GET', 'rum', undefined, '&shallow=true')) || {}))
    for (const uid of Object.keys((await db('GET', `rum/${kod}/spelare`)) || {})) await db('PUT', `mina/${uid}/${kod}`, Date.now());
  h.listor = true; spara(); console.log('listorna ifyllda');
}
// Koder för att byta enhet går inte att läsa efter tio minuter, här raderas de också.
async function stadaKoder() {
  for (const [k, v] of Object.entries((await db('GET', 'flytt')) || {})) if (Date.now() - v.tid > 600000) await db('DELETE', `flytt/${k}`);
}
// Går igenom rummen var sjätte timme. Tiden räknas från senaste signalen, eller från första
// gången rummet syns här.
async function stada() {
  const koder = Object.keys((await db('GET', 'rum', undefined, '&shallow=true')) || {}), nu = Date.now(), gammal = h.aktiv || {};
  h.aktiv = Object.fromEntries(koder.map((k) => [k, gammal[k] || nu]));
  h.bjudna = Object.fromEntries(Object.entries(h.bjudna || {}).filter(([k]) => k in h.aktiv));
  h.paminnda = Object.fromEntries(Object.entries(h.paminnda || {}).filter(([k]) => k in h.aktiv));
  let bort = 0;
  for (const kod of koder) {
    if (nu - h.aktiv[kod] < 3600000) continue; // inget rum städas tidigare än så
    const rum = await db('GET', `rum/${kod}`);
    if (!skaBort(rum, nu - h.aktiv[kod])) continue;
    for (const uid of Object.keys({ ...rum?.spelare, ...rum?.spel?.utmaning?.bjudna })) await db('DELETE', `mina/${uid}/${kod}`).catch(() => {});
    await db('DELETE', `chatt/${kod}`).catch(() => {}); chattat.delete(kod); // chatten först: utan rummet hittas den inte igen
    await db('DELETE', `rum/${kod}`); delete h.aktiv[kod]; bort++;
  }
  spara(); console.log('städning:', koder.length, 'rum,', bort, 'raderade');
}
(async () => { for (;;) { for (const f of [fyllListor, stadaKoder, stada]) await f().catch((e) => console.log(f.name, e.message)); await vanta(6 * 3600000); } })();

async function halligang(gren, nytt) {
  for (let paus = 2000; ;) {
    const t = Date.now();
    try { await lyssna(gren, nytt); } catch (e) { if (e.name !== 'AbortError') console.log(e.message); }
    paus = Date.now() - t > 60000 ? 2000 : Math.min(paus * 2, 300000);
    await vanta(paus);
  }
}
halligang('signal', (vag, v) => {
  for (const [kod, sig] of Object.entries(vag === '/' ? v || {} : { [vag.slice(1)]: v })) if (sig < 0) paminn(kod); else if (sig) skot(kod, sig);
});
halligang('chattsignal', (vag, v) => {
  for (const [kod, sig] of Object.entries(vag === '/' ? v || {} : { [vag.slice(1)]: v })) if (sig) skotChatt(kod);
});
// Hela listan kommer vid anslutning och ger inga notiser, bara det som läggs till sedan.
// Berättar för de andra vilka som har notiser på (bara ja, aldrig adressen).
const harNotis = (metod, vag, v) => db(metod, 'harnotis' + vag, v).catch((e) => console.log(e.message));
halligang('push', (vag, v) => {
  if (vag === '/') harNotis('PUT', '', Object.fromEntries(Object.keys(v || {}).map((u) => [u, true])));
  else if (vag.split('/').length === 2) harNotis(v ? 'PUT' : 'DELETE', vag, v ? true : undefined);
  if (vag === '/') { for (const uid of Object.keys(v || {})) if (!kanda.has(uid)) kanda.set(uid, null); return; }
  const [, uid, del] = vag.split('/');
  if (del) return;
  if (!v) kanda.delete(uid); else if (!kanda.has(uid)) testa(uid, v);
});
