// Själva partiet: brädet, hyllan, dra och lägga bitar, menyn och resultatet.
import * as R from './regler.js';
import * as Notis from './notis.js';
import { $, el, lampa, minne, prick } from './bas.js';
import { klang, ljudPa, vaxlaLjud, notis, oppnaArk, stangArk, visa } from './skal.js';
import { harNotis, rum, stangRum, uid, vack } from './rum.js';
import { tipsaOmNotiser } from './utmaning.js';
import { chattOppen } from './chatt.js';
import { andraRum, lasRummen, sparaLokalt } from './partilista.js';
import { ritaHjalte } from './bilder.js';
import { SYNK, anslut } from './nat.js';
import { nyaDrag, paminnNar, radNyckel, rumsRad } from './partier.js';
import { valjDrag } from './dator.js';
import { FARG, duk, ritaBit, ritaSkimmer } from './glas.js';
import { segerregn, splitter, stilla } from './effekter.js';
import { GULD, avbrytFest, banderoll, frost, guldglans, iKo, ras, visaTur } from './fest.js';

// p: { deltagare: [{ namn, dator?, uid? }], spel, drag: [text], kod?, omgang }
let p = null, vald = null, dra = null, datorTid = null, datorNyckel = '', visatSlut = false;
let lovliga = new Set(), lovligaNyckel = '';

const deltagare = (f = p.spel.tur) => p.deltagare[R.agare(p.spel, f)];
// Tre spelare turas om med den fjärde färgen, som inte räknas. Det ska synas varje gång den läggs.
const arDelad = (f) => p.spel.antalDeltagare === 3 && f === 3;
const styrJag = (f) => { const d = deltagare(f); return !d.dator && (!p.kod || d.uid === uid); };
const minTur = () => !p.spel.klar && styrJag(p.spel.tur);
function minFarg() { // färgen vars bitar visas i hyllan: min nästa färg som kan spela
  for (let i = 0; i < 4; i++) { const f = (p.spel.tur + i) % 4; if (!p.spel.fast[f] && styrJag(f)) return f; }
  return [0, 1, 2, 3].find(styrJag) ?? p.spel.tur;
}

function borja(deltagare, drag = [], extra = {}) {
  clearTimeout(datorTid); datorNyckel = '';
  p = { deltagare, spel: R.nyttSpel(deltagare.length, !!extra.snabbt), drag: [], farger: [], vem: [], ...extra };
  avbrytFest(); gomda = null; vald = dra = null; visatSlut = false; lovligaNyckel = ''; // annars kan hyllan visa förra partiets bitar
  $('spel').classList.toggle('snabbt', !!p.snabbt);
  for (const t of drag) { p.vem.push(R.agare(p.spel, p.spel.tur)); p.farger.push(R.utfor(p.spel, R.textTillDrag(t))); p.drag.push(t); }
  $('chattKnapp').hidden = !(p.kod && SYNK); $('regelKnapp').hidden = !$('chattKnapp').hidden;
  visa('spel');
}

function utforDrag(text) {
  const d = R.textTillDrag(text), vem = R.agare(p.spel, p.spel.tur), fore = [...p.spel.fast], farg = R.utfor(p.spel, d);
  p.drag.push(text); p.vem.push(vem);
  if (vald && (vald.farg !== minFarg() || !p.spel.kvar[vald.farg].has(vald.bit))) vald = null;
  if (dra && !p.spel.kvar[dra.farg].has(dra.bit)) slappDra();
  animera(d, farg);
  klang([[523, 587, 659, 784][farg]]);
  firaDrag(farg, fore);
}

async function lagg(drag) {
  const text = R.dragTillText(drag);
  if (p.kod) {
    vald = null;
    const n = await anslut();
    try { await n.lagg(p.kod, `drag/${p.omgang}/${p.drag.length}`, text); if (p) n.signal(p.kod); tipsaOmNotiser(); }
    catch { if (p && !p.drag.includes(text)) notis('Draget kom inte fram. Försök igen.'); }
    return;
  }
  utforDrag(text);
  sparaLokalt();
  ritaAllt();
}

function skotDator() {
  if (p.spel.klar || !deltagare().dator) return;
  const nyckel = `${p.omgang}/${p.drag.length}`;
  if (nyckel === datorNyckel) return;
  datorNyckel = nyckel; clearTimeout(datorTid);
  // På nätet räknar rummets skapare ut draget. Är den borta tar nästa mobil över.
  let vanta = 650;
  if (p.kod) vanta += Object.keys(rum.spelare).sort((a, b) => (b === rum.vard) - (a === rum.vard) || (a < b ? -1 : 1)).indexOf(uid) * 3000;
  datorTid = setTimeout(() => { if (p && nyckel === `${p.omgang}/${p.drag.length}`) lagg(valjDrag(p.spel, deltagare().dator)); }, vanta);
}

// ---------- Rita ----------
let sida = 0, ruta = 0, bctx, lctx, anim = null;
function matt() {
  sida = $('brade').clientWidth; ruta = (sida - 8) / p.spel.storlek;
  bctx = duk($('botten'), sida, sida); lctx = duk($('lager'), sida, sida);
  bctx.translate(4, 4); lctx.translate(4, 4);
}
let gomda = null; // drag som inte ritas medan bitarna rasar av brädet
function ritaBotten(utan) {
  bctx.clearRect(-4, -4, sida, sida);
  for (let y = 0; y < p.spel.storlek; y++) for (let x = 0; x < p.spel.storlek; x++) {
    const g = bctx.createLinearGradient(0, y * ruta, 0, (y + 1) * ruta);
    g.addColorStop(0, '#191a1e'); g.addColorStop(1, '#25262b');
    bctx.fillStyle = g; bctx.beginPath(); bctx.roundRect(x * ruta + ruta * 0.05, y * ruta + ruta * 0.05, ruta * 0.9, ruta * 0.9, ruta * 0.18); bctx.fill();
  }
  p.spel.starthorn.forEach(([x, y], f) => { // färgens hörn
    bctx.strokeStyle = `rgb(${FARG[f].bas})`; bctx.lineWidth = 1.4;
    bctx.beginPath(); bctx.roundRect((x + 0.16) * ruta, (y + 0.16) * ruta, ruta * 0.68, ruta * 0.68, ruta * 0.16); bctx.stroke();
  });
  p.drag.forEach((t, i) => { if (i !== utan && !gomda?.has(i)) ritaBit(bctx, R.cellerFor(R.textTillDrag(t)), ruta, p.farger[i]); });
}
// På samma mobil är "jag" den enda människan, eller den som står på tur om ni är flera.
function minPlats() {
  if (p.kod) return p.deltagare.findIndex((d) => d.uid === uid);
  const folk = p.deltagare.flatMap((d, i) => (d.dator ? [] : [i])), tur = R.agare(p.spel, p.spel.tur);
  return folk.length === 1 ? folk[0] : folk.includes(tur) ? tur : -1;
}
function ritaLager() {
  lctx.clearRect(-4, -4, sida, sida);
  if (p.spel.klar) return;
  if (!anim) nyaDrag(p.vem, minPlats()).forEach((nr, i) => ritaSkimmer(lctx, R.cellerFor(R.textTillDrag(p.drag[nr])), ruta, stilla ? null : performance.now() / 1000 - i * 0.4)); // i den ordning de lades
  const f = minFarg(), aktiv = dra?.mal || vald;
  if (minTur() || aktiv) { // små ljuspunkter där nästa bit får börja
    for (const [x, y] of R.horn(p.spel, f)) {
      const v = stilla ? 0.5 : 0.5 + 0.5 * Math.sin(performance.now() / 380 - (x + y) * 0.5), px = (x + 0.5) * ruta, py = (y + 0.5) * ruta;
      lctx.fillStyle = `rgba(${FARG[f].bas},${0.1 + 0.14 * v})`; lctx.beginPath(); lctx.arc(px, py, ruta * (0.24 + 0.16 * v), 0, 7); lctx.fill();
      lctx.fillStyle = `rgba(${FARG[f].bas},.95)`; lctx.beginPath(); lctx.arc(px, py, ruta * (0.1 + 0.05 * v), 0, 7); lctx.fill();
    }
  }
  if (aktiv) {
    const c = R.cellerFor(aktiv), fel = R.hinder(p.spel, aktiv.farg, c);
    lctx.globalAlpha = dra?.mal ? 0.55 : 1;
    ritaBit(lctx, c, ruta, aktiv.farg, { lage: fel ? 'nej' : 'lyft' });
    lctx.globalAlpha = 1;
  }
}
function animera(d, farg) { // biten landar med en liten studs och en ljusglimt
  if (anim) cancelAnimationFrame(anim.id);
  p.farger.push(farg);
  const nr = p.drag.length - 1, start = performance.now(), c = R.cellerFor(d);
  const mx = (c.reduce((s, q) => s + q[0], 0) / c.length + 0.5) * ruta, my = (c.reduce((s, q) => s + q[1], 0) / c.length + 0.5) * ruta;
  ritaBotten(nr);
  // Punkterna där biten möter egen färg hörn mot hörn blixtrar till.
  const egna = new Set(p.drag.slice(0, -1).flatMap((t, i) => (p.farger[i] === farg ? R.cellerFor(R.textTillDrag(t)).map(String) : [])));
  const moten = c.flatMap(([x, y]) => [[1, 1], [1, -1], [-1, 1], [-1, -1]].filter(([dx, dy]) => egna.has(`${x + dx},${y + dy}`)).map(([dx, dy]) => [(x + (dx + 1) / 2) * ruta, (y + (dy + 1) / 2) * ruta]));
  const br = $('lager').getBoundingClientRect(); splitter(br.left + 4 + mx, br.top + 4 + my, farg);
  anim = {};
  const parti = p, steg = (nu) => {
    if (p !== parti) { anim = null; if (p) { ritaBotten(); ritaLager(); } return; } // partiet stängdes eller byttes mitt i
    const t = Math.min(1, Math.max(0, (nu - start) / 560)), e = 1 + 0.32 * (1 - t) ** 3 * Math.cos(t * 7);
    if (t === 1) { anim = null; ritaBotten(); ritaLager(); return; }
    ritaLager();
    lctx.save(); lctx.globalAlpha = Math.min(1, t * 5); lctx.translate(mx, my); lctx.scale(e, e); lctx.translate(-mx, -my);
    ritaBit(lctx, c, ruta, farg, { ljus: 0.6 * (1 - t) }); lctx.restore();
    if (!stilla) {
      lctx.strokeStyle = `rgba(${FARG[farg].bas},${0.75 * (1 - t)})`; lctx.lineWidth = ruta * 0.22 * (1 - t); // tryckvåg
      lctx.beginPath(); lctx.arc(mx, my, ruta * (1 + 4.5 * (1 - (1 - t) ** 3)), 0, 7); lctx.stroke();
      const l = ruta * 1.5 * Math.sin(Math.PI * Math.min(1, t * 1.25)); lctx.fillStyle = '#fff';
      for (const [sx, sy] of moten) { lctx.beginPath(); for (let i = 0; i < 8; i++) { const v = i * Math.PI / 4 + t, q = i % 2 ? l * 0.09 : l; lctx.lineTo(sx + Math.cos(v) * q, sy + Math.sin(v) * q); } lctx.fill(); }
    }
    anim.id = requestAnimationFrame(steg);
  };
  anim.id = requestAnimationFrame(steg);
}

let forraRutor = [];
function ritaLappar() {
  $('lappar').replaceChildren(...[0, 1, 2, 3].map((f) => {
    const d = deltagare(f), k = el('button', 'lapp'), delad = arDelad(f);
    k.onclick = () => visaKvar(f); k.setAttribute('aria-haspopup', 'dialog');
    k.classList.toggle('delad', delad);
    k.style.setProperty('--c', `var(--f${f})`);
    k.classList.toggle('tur', !p.spel.klar && p.spel.tur === f);
    k.classList.toggle('fast', p.spel.fast[f]);
    const n = el('span', 'n', delad ? 'Delad' : d.namn);
    if (!delad && p.kod && d.uid && d.uid !== uid && rum.online?.[d.uid]) n.prepend(lampa());
    k.append(n, el('b', forraRutor[f] > R.fargpoang(p.spel, f).rutor ? 'hopp' : '', delad ? '' : R.fargpoang(p.spel, f).rutor), el('small', '', delad ? 'räknas ej' : p.spel.fast[f] ? ' klar' : ' kvar'));
    return k;
  }));
  forraRutor = [0, 1, 2, 3].map((f) => R.fargpoang(p.spel, f).rutor);
}
const STORST_FORST = [...R.BITAR.keys()].sort((a, b) => R.BITAR[b].antal - R.BITAR[a].antal || b - a);
function bitBild(bit, f, r) { // den liggande varianten, så att raderna blir låga
  const lage = R.BITAR[bit].unika.find((l) => Math.max(...R.BITAR[bit].lagen[l].map((c) => c[1])) <= 2);
  const form = R.BITAR[bit].lagen[lage], b = Math.max(...form.map((c) => c[0])) + 1, h = Math.max(...form.map((c) => c[1])) + 1, c = el('canvas');
  c.style.width = b * r + 8 + 'px'; c.style.height = h * r + 8 + 'px';
  const x = duk(c, b * r + 8, h * r + 8); x.translate(4, 4); ritaBit(x, form, r, f);
  return [c, lage];
}
// Tryck på ett namn: alla bitar den spelaren har kvar, i båda färgerna om ni är två.
let kvarFarg = null;
function visaKvar(f) { kvarFarg = f; oppnaArk(el('div', 'kvar')); ritaKvar(); }
function ritaKvar() { // ritas om när någon lägger medan rutan är öppen
  const ut = $('arkInnehall').querySelector('.kvar'); if (!ut || $('ark').hidden) return;
  const farger = p.spel.antalDeltagare === 2 ? [kvarFarg % 2, kvarFarg % 2 + 2] : [kvarFarg], r = Math.min(13, ((ut.clientWidth || 300) - 90) / 30);
  ut.replaceChildren(el('h3', '', arDelad(kvarFarg) ? 'Den delade färgen' : deltagare(kvarFarg).namn), ...farger.flatMap((f) => {
    const rad = el('p', 'info kvarrad'), bitar = STORST_FORST.filter((b) => p.spel.kvar[f].has(b)), ruta = el('div', 'kvarbitar');
    rad.append(prick(f), el('span', '', bitar.length ? `${bitar.length} bitar kvar, ${R.fargpoang(p.spel, f).rutor} rutor${p.spel.fast[f] ? ' · kan inte lägga mer' : ''}` : 'Alla bitar är lagda'));
    for (const [namn, storlekar] of [['5', [5]], ['4', [4]], ['1–3', [3, 2, 1]]]) { // en rad per storlek, störst först
      const har = bitar.filter((b) => storlekar.includes(R.BITAR[b].antal)); if (!har.length) continue;
      const grupp = el('div', 'storlek'); grupp.append(...har.map((b) => bitBild(b, f, r)[0])); ruta.append(el('span', 'antal', namn), grupp);
    }
    return [rad, ruta];
  }));
}
function ritaHylla() {
  const f = minFarg(), nyckel = `${p.omgang}/${p.drag.length}/${f}`;
  if (nyckel !== lovligaNyckel || !$('hylla').children.length) {
    lovligaNyckel = nyckel;
    lovliga = new Set([...p.spel.kvar[f]].filter((b) => R.allaDrag(p.spel, f, { bitar: [b], forsta: true }).length));
    // Alla bitar syns samtidigt och behåller sin plats. En lagd bit lämnar en lucka. Snabbt spel har plats för större.
    const bred = innerWidth >= 900, w = $('hylla').clientWidth - 16, r = p.snabbt ? Math.min(bred ? 19 : 16, w / (bred ? 4 : 6) / 4.7) : Math.min(17, w / (bred ? 5 : 7) / 5.5);
    $('hylla').replaceChildren(...STORST_FORST.filter((bit) => p.spel.bitar.includes(bit)).map((bit) => {
      if (!p.spel.kvar[f].has(bit)) return el('i');
      const k = el('button'), [c, lage] = bitBild(bit, f, r);
      k.dataset.bit = bit; k.dataset.lage = lage; k.setAttribute('aria-label', `Bit med ${R.BITAR[bit].antal} rutor`);
      k.classList.toggle('nej', !lovliga.has(bit));
      k.append(c); return k;
    }));
  }
  for (const k of $('hylla').children) k.classList.toggle('vald', +k.dataset.bit === (dra?.bit ?? vald?.bit));
}
const ORSAK = {
  utanfor: 'Biten hamnar utanför brädet', upptaget: 'Det ligger redan en bit där', kant: 'Får inte ligga kant mot kant med egen färg',
  horn: 'Måste snudda en egen bit hörn mot hörn', start: 'Första biten ska täcka ditt hörn',
};
// Den som står på tur, om det är en annan människa som inte har spelet framme.
const dragNyckel = () => `${p.omgang}/${p.drag.length}`;
function paminnVem() {
  if (!p.kod || p.spel.klar || minTur()) return null;
  const d = deltagare();
  return d.dator || rum.online?.[d.uid] ? null : d;
}
const paminnTid = () => paminnNar(rum.senast, lasRummen()[p.kod]?.paminnd, dragNyckel());
const omTid = (ms) => { const min = Math.ceil(ms / 60000); return min < 60 ? `${min} min` : `${Math.ceil(min / 60)} tim`; };
const redanPamind = () => lasRummen()[p.kod]?.paminnd?.nyckel === dragNyckel() && paminnTid() > Date.now();
$('paminn').onclick = async () => {
  const d = paminnVem(), k = p.kod, nyckel = dragNyckel(); if (!d) return ritaStyr();
  if (harNotis[d.uid] === false) return notis(`${d.namn} har inte slagit på notiser`);
  const kvar = paminnTid() - Date.now(), om = omTid(kvar);
  if (kvar > 0) return notis(redanPamind() ? `${d.namn} är påmind. Du kan påminna igen om ${om}` : `Du kan påminna ${d.namn} om ${om}`);
  $('paminn').disabled = true;
  try { await (await anslut()).paminn(k); andraRum(k, { paminnd: { nyckel, tid: Date.now() } }); notis(`Påminnelse skickad till ${d.namn}`); }
  catch { notis('Ingen kontakt med servern. Försök igen.'); }
  $('paminn').disabled = false; if (p) ritaStyr();
};
function ritaStyr() {
  const f = minFarg(), aktiv = dra?.mal || vald, fel = aktiv && R.hinder(p.spel, aktiv.farg, R.cellerFor(aktiv)), min = minTur();
  let text;
  if (p.spel.klar) text = 'Partiet är slut';
  else if (aktiv && fel) text = ORSAK[fel];
  else if (min) {
    const flera = p.deltagare.filter((d) => !d.dator).length > 1 && !p.kod;
    text = `${flera ? 'Tur: ' + deltagare().namn : 'Din tur'} · ${arDelad(f) ? 'delad färg, räknas inte' : FARG[f].namn}`;
  } else text = arDelad(p.spel.tur) ? `${deltagare().namn} lägger den delade färgen` : `${deltagare().namn} spelar ${FARG[p.spel.tur].namn.toLowerCase()}`;
  $('spel').classList.toggle('delar', arDelad(f) && !p.spel.klar);
  $('status').textContent = text; $('status').classList.toggle('min', min || !!aktiv);
  const vantas = paminnVem();
  $('paminn').hidden = !vantas;
  if (vantas) {
    $('paminn').classList.toggle('vantar', harNotis[vantas.uid] === false || paminnTid() > Date.now()); $('paminn').style.setProperty('--c', `var(--f${p.spel.tur})`);
    $('paminn').setAttribute('aria-label', `Påminn ${vantas.namn}`);
  }
  for (const id of ['avbryt', 'rotera', 'vand']) $(id).disabled = !vald;
  const redo = !!vald && !fel && min;
  $('lagg').disabled = !redo && !p.spel.klar; $('lagg').classList.toggle('redo', redo || p.spel.klar);
  $('lagg').style.setProperty('--c', p.spel.klar ? '#f1efea' : `var(--f${f})`);
  $('lagg').textContent = p.spel.klar ? 'Visa resultatet' : arDelad(f) ? 'Lägg delad' : 'Lägg';
}
function ritaAllt() {
  if (!p || $('spel').hidden) return;
  ritaLappar(); ritaHylla(); ritaStyr(); ritaKvar();
  $('spel').style.setProperty('--sken', `var(--f${p.spel.tur})`);
  document.title = p.kod && minTur() ? 'Din tur · Hörnsten' : 'Hörnsten';
  // Banderollen visas när turen går över till en person.
  const vem = p.spel.klar || deltagare().dator || (p.kod && !minTur()) ? '' : `${p.omgang}/${p.drag.length}`;
  if (vem && vem !== banderNyckel) {
    const flera = !p.kod && p.deltagare.filter((d) => !d.dator).length > 1, namn = flera ? deltagare().namn : 'Din tur', f = p.spel.tur, delad = arDelad(f), nr = p.drag.length, q = p;
    visaTur(() => (p !== q || p.drag.length !== nr ? 0 : banderoll(namn, delad && 'Delad färg · ger inga poäng', `var(--f${f})`)));
  }
  banderNyckel = vem; pulsera();
  if (!anim) { ritaBotten(); ritaLager(); }
  skotDator();
  if (p.spel.klar && !visatSlut) { visatSlut = true; avsluta(); }
}
let banderNyckel = '', pulsar = false, pulsTid = 0;
function pulsera() { // prickarna andas på din tur och senaste biten skimrar (30 bilder/s räcker, 20 när man väntar)
  if (pulsar || stilla) return;
  pulsar = true;
  const steg = (nu) => {
    if (!p || $('spel').hidden || p.spel.klar) { pulsar = false; return; }
    if (!anim && nu - pulsTid > (minTur() ? 32 : 48)) { pulsTid = nu; ritaLager(); }
    requestAnimationFrame(steg);
  };
  requestAnimationFrame(steg);
}
const ritaVal = () => { ritaLager(); ritaStyr(); ritaHylla(); };

// ---------- Flytta bitar ----------
const mitt = (form) => [(Math.max(...form.map((c) => c[0])) + 1) / 2, (Math.max(...form.map((c) => c[1])) + 1) / 2];
function klampa(v) {
  const [mx, my] = mitt(R.BITAR[v.bit].lagen[v.lage]);
  v.x = Math.max(0, Math.min(p.spel.storlek - mx * 2, v.x)); v.y = Math.max(0, Math.min(p.spel.storlek - my * 2, v.y));
  return v;
}
function byt(nyttLage) { // rotera/vänd runt bitens mitt
  if (!vald) return;
  const [ax, ay] = mitt(R.BITAR[vald.bit].lagen[vald.lage]), [bx, by] = mitt(R.BITAR[vald.bit].lagen[nyttLage]);
  // Avrunda åt olika håll varannan gång så att biten inte vandrar när man snurrar.
  const rund = nyttLage % 2 ? Math.floor : Math.ceil;
  vald = klampa({ ...vald, lage: nyttLage, x: vald.x + rund(ax - bx), y: vald.y + rund(ay - by) });
  klang([880], 0.02); ritaVal();
}
const rotera = () => vald && byt((vald.lage & 4) | ((vald.lage + 1) & 3));
const vand = () => vald && byt((vald.lage ^ 4) & 4 | ((4 - (vald.lage & 3)) & 3)); // spegla i sidled oavsett varv

function tryckBit(bit, lage) { // tryck i hyllan: ställ biten på en plats där den får ligga
  const farg = minFarg(), alla = R.allaDrag(p.spel, farg, { bitar: [bit] });
  if (!alla.length) return notis('Biten får inte plats just nu');
  const langt = (d) => Math.hypot(d.x - p.spel.storlek / 2 + 1, d.y - p.spel.storlek / 2 + 1) + (d.lage === lage ? 0 : 40);
  vald = { ...alla.reduce((a, b) => (langt(b) < langt(a) ? b : a)), farg };
  klang([740], 0.025); ritaVal();
}

function borjaDra(e, bit, lage, farg, grepp) {
  const form = R.BITAR[bit].lagen[lage], [mx, my] = mitt(form);
  dra = { bit, lage, farg, id: e.pointerId, mx, my, grepp, mal: null };
  vald = null;
  const b = mx * 2 * ruta + 12, h = my * 2 * ruta + 12, c = $('flyt');
  c.style.width = b + 'px'; c.style.height = h + 'px';
  const x = duk(c, b, h); x.translate(6, 6); ritaBit(x, form, ruta, farg);
  c.hidden = false; klang([740], 0.025); flyttaDra(e);
}
function flyttaDra(e) {
  // Bitens mitt. Från hyllan svävar biten ovanför fingret så att den syns.
  const cx = e.clientX + dra.grepp[0], cy = e.clientY + dra.grepp[1], b = $('lager').getBoundingClientRect();
  $('flyt').style.transform = `translate(${cx - dra.mx * ruta - 6}px,${cy - dra.my * ruta - 6}px)`;
  const x = Math.round((cx - b.left - 4) / ruta - dra.mx), y = Math.round((cy - b.top - 4) / ruta - dra.my);
  const inne = cx > b.left - ruta && cx < b.right + ruta && cy > b.top - ruta && cy < b.bottom + ruta;
  const mal = inne ? klampa({ bit: dra.bit, lage: dra.lage, farg: dra.farg, x, y }) : null;
  if (mal?.x !== dra.mal?.x || mal?.y !== dra.mal?.y || !mal !== !dra.mal) { dra.mal = mal; ritaVal(); }
}
function slappDra() { if (dra?.mal) vald = dra.mal; dra = null; $('flyt').hidden = true; ritaVal(); }

{
  let tryck = null;
  $('hylla').addEventListener('pointerdown', (e) => {
    const k = e.target.closest('button'); if (!k || p.spel.klar) return;
    tryck = { id: e.pointerId, x: e.clientX, y: e.clientY, bit: +k.dataset.bit, lage: +k.dataset.lage, mus: e.pointerType === 'mouse' };
  });
  $('hylla').addEventListener('click', (e) => { // tryck och tangentbord
    const k = e.target.closest('button'); if (k && !p.spel.klar && !dra) tryckBit(+k.dataset.bit, +k.dataset.lage);
  });
  addEventListener('pointermove', (e) => {
    if (dra?.id === e.pointerId) return flyttaDra(e);
    if (tryck?.id !== e.pointerId) return;
    const dx = e.clientX - tryck.x, dy = e.clientY - tryck.y;
    if (Math.hypot(dx, dy) > 8) {
      if (!lovliga.has(tryck.bit)) { notis('Biten får inte plats just nu'); tryck = null; return; }
      borjaDra(e, tryck.bit, tryck.lage, minFarg(), [0, tryck.mus ? 0 : -76]); tryck = null;
    }
  });
  addEventListener('pointerup', (e) => { tryck = null; if (dra?.id === e.pointerId) slappDra(); });
  addEventListener('pointercancel', (e) => { tryck = null; if (dra?.id === e.pointerId) slappDra(); });
  $('lager').addEventListener('pointerdown', (e) => { // flytta biten på brädet: fingret kan ligga var som helst
    if (!vald || dra) return;
    const b = $('lager').getBoundingClientRect(), [mx, my] = mitt(R.BITAR[vald.bit].lagen[vald.lage]), v = vald;
    borjaDra(e, v.bit, v.lage, v.farg, [b.left + 4 + (v.x + mx) * ruta - e.clientX, b.top + 4 + (v.y + my) * ruta - e.clientY]);
  });
}
$('rotera').onclick = rotera; $('vand').onclick = vand;
$('avbryt').onclick = () => { vald = null; ritaVal(); };
$('lagg').onclick = () => {
  if (p.spel.klar) return visaSlut();
  if (vald && minTur() && !R.hinder(p.spel, vald.farg, R.cellerFor(vald))) lagg(vald);
};
addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !$('ark').hidden) return stangArk();
  if ($('spel').hidden || !vald || !$('ark').hidden) return;
  const pil = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
  if (pil) { vald = klampa({ ...vald, x: vald.x + pil[0], y: vald.y + pil[1] }); ritaVal(); e.preventDefault(); }
  else if (e.key === 'r') rotera(); else if (e.key === 'f') vand();
  else if (e.key === 'Escape') $('avbryt').click();
  else if (e.key === 'Enter') { e.preventDefault(); $('lagg').click(); }
});
let storlekTid;
addEventListener('resize', () => { clearTimeout(storlekTid); storlekTid = setTimeout(() => { if (!$('spel').hidden) { lovligaNyckel = ''; matt(); ritaAllt(); } else if (!$('start').hidden) ritaHjalte(1); }, 80); });

// ---------- Meny och resultat ----------
const tal = (n) => (n < 0 ? '−' + -n : n > 0 ? '+' + n : '0');
// ---------- Fest ----------
const plan = () => { const b = $('lager').getBoundingClientRect(); return { x: b.left + 4, y: b.top + 4, r: ruta }; };
const formerna = (f) => p.drag.flatMap((t, i) => (p.farger[i] === f ? [R.cellerFor(R.textTillDrag(t))] : []));
function firaDrag(farg, fore) { // körs direkt efter ett drag: fick någon bonus, och låstes någon in?
  const q = p, sa = (rubrik, liten, visa) => { if (stilla) return notis(`${rubrik} ${liten}`); iKo(() => (p !== q || $('spel').hidden ? 0 : visa())); };
  const agaren = (f) => { const d = deltagare(f); return p.kod && d.uid === uid ? null : d.namn; }, tva = p.spel.antalDeltagare === 2;
  if (!p.spel.kvar[farg].size && !arDelad(farg)) {
    const namn = agaren(farg), liten = p.spel.sistaBit[farg] === 0;
    sa('+15', `${namn ? namn + ' har' : 'Du har'} lagt alla bitar!`, () => { guldglans(plan(), formerna(farg), farg); klang([523, 659, 784, 1047, 1319]); return banderoll('+15', `${namn ? namn + ' har' : 'Du har'} lagt alla bitar!`, GULD, 'bonus', 1900); });
    if (liten) sa('+5', 'Den minsta biten sist!', () => { klang([1047, 1319, 1568]); return banderoll('+5', 'Den minsta biten sist!', GULD, 'bonus', 1500); });
  }
  if (p.spel.klar) return; // då tar finalen över
  const nya = [0, 1, 2, 3].filter((f) => p.spel.fast[f] && !fore[f] && p.spel.kvar[f].size);
  for (const f of nya) {
    const namn = agaren(f), rutor = R.fargpoang(p.spel, f).rutor;
    const rubrik = arDelad(f) ? 'Delade färgen är inlåst' : tva ? `${FARG[f].namn} är inlåst` : namn ? `${namn} är inlåst` : 'Du är inlåst';
    const liten = arDelad(f) ? 'Den räknas ändå inte' : `${namn ? namn + ' har' : 'Du har'} ${rutor} ${rutor === 1 ? 'ruta' : 'rutor'} kvar${tva ? ' i den färgen' : ''}`;
    sa(rubrik, `· ${liten}`, () => { frost(plan(), formerna(f), p.spel.starthorn[f], f); klang([784, 622, 494, 392], 0.05); return banderoll(rubrik, liten, '#bfe0ff', 'last', 2000); });
  }
}
function avsluta() { // finalen spelas en gång per parti och mobil, sedan visas resultatet
  const q = p, klart = () => { if (p !== q) return; if (chattOppen()) return setTimeout(klart, 500); gomda = null; if (!anim) ritaBotten(); if ($('ark').hidden) visaSlut(true); };
  const sedd = p.kod && lasRummen()[p.kod]?.festad === p.omgang;
  if (stilla || sedd) { setTimeout(klart, sedd ? 300 : 900); return; }
  if (p.kod) andraRum(p.kod, { festad: p.omgang });
  setTimeout(() => iKo(() => {
    if (p !== q || $('spel').hidden || !$('ark').hidden) return 0;
    const res = R.resultat(p.spel), forst = res.filter((x) => x.plats === 1), mig = p.kod && forst.some((x) => p.deltagare[x.deltagare].uid === uid), skillnad = forst.length < res.length ? res[0].summa - res[forst.length].summa : 0;
    const farger = forst.flatMap((x) => x.delar.map((y) => y.farg)), rasar = p.drag.flatMap((t, i) => (farger.includes(p.farger[i]) ? [] : [i]));
    gomda = new Set(rasar); ritaBotten(); ras(plan(), rasar.map((i) => ({ celler: R.cellerFor(R.textTillDrag(p.drag[i])), farg: p.farger[i] })));
    const rubrik = forst.length > 1 ? 'Delad seger!' : mig ? 'Du vann!' : `${p.deltagare[forst[0].deltagare].namn} vann!`;
    const liten = forst.length > 1 ? 'Exakt lika många poäng' : `Med ${skillnad} poäng`;
    if (p.kod && !mig) klang([523, 440, 349], 0.06); else { klang([523, 659, 784, 1047, 784, 1047, 1319]); setTimeout(() => { if (p === q) segerregn(farger); }, 700); }
    return banderoll(rubrik, liten, `var(--f${farger[0]})`, 'final', 2700);
  }, () => { klart(); return 0; }), 700);
}
function visaSlut(efterFinal) {
  if (!efterFinal) { avbrytFest(); if (gomda) { gomda = null; ritaBotten(); } }
  const ut = el('div'), res = R.resultat(p.spel), vinnare = res.filter((r) => r.plats === 1).map((r) => p.deltagare[r.deltagare].namn);
  ut.append(el('h3', '', vinnare.length > 1 ? `Delad seger: ${vinnare.join(' och ')}` : `${vinnare[0]} vann`));
  for (const r of res) {
    const rad = el('div', 'res' + (r.plats === 1 ? ' vann' : '')), d = el('div', 'd');
    for (const q of r.delar) {
      const x = el('div'); x.append(prick(q.farg), el('span', '', q.rutor ? `${q.rutor} ${q.rutor === 1 ? 'ruta' : 'rutor'} kvar` : 'Alla lagda')); if (!q.rutor) x.append(el('b', 'bonus', '+15')); if (q.liten) x.append(el('span', '', 'Minsta sist'), el('b', 'bonus', '+5')); d.append(x);
    }
    const s = el('span', 's', tal(r.summa)), t0 = performance.now();
    rad.append(el('span', 'p', r.plats), el('span', 'n', p.deltagare[r.deltagare].namn), s, d);
    if (!stilla) requestAnimationFrame(function rakna(nu) { const t = Math.min(1, Math.max(0, nu - t0) / 900); s.textContent = tal(Math.round(r.summa * (1 - (1 - t) ** 3))); if (t < 1) requestAnimationFrame(rakna); });
    ut.append(rad);
  }
  const k = el('button', 'knapp ljus bred', 'Spela igen');
  // Den som började flyttas sist, så att alla får börja.
  const nasta = [...p.deltagare.slice(1), p.deltagare[0]];
  if (p.kod && rum.vard !== uid) { k.disabled = true; k.textContent = 'Väntar på att värden startar igen'; }
  k.onclick = async () => {
    if (!p.kod) return borja(nasta, [], { omgang: p.omgang + 1, id: Date.now(), snabbt: p.snabbt });
    (await anslut()).skriv(p.kod, { spel: { omgang: p.omgang + 1, deltagare: nasta, ...(p.snabbt ? { snabbt: true } : {}) } }).then(vack).catch(() => notis('Kunde inte starta. Försök igen.'));
  };
  const hem = el('button', 'knapp bred', 'Till startsidan'); hem.onclick = tillStart;
  ut.append(k, hem); oppnaArk(ut);
}
function tillStart() {
  avbrytFest(); gomda = null;
  if (p.kod) { // listan ska visa samma läge som partiet man nyss lämnade
    if (rum?.spel?.deltagare) andraRum(p.kod, { rad: rumsRad(rum, uid, p.kod), nyckel: radNyckel(rum) });
    stangRum();
  }
  clearTimeout(datorTid); p = null; visa('start'); }
$('tillLobby').onclick = tillStart;
function fyllMeny() {
  $('menyRubrik').textContent = p.kod ? `Rum ${p.kod}` : 'Meny';
  const l = $('ljud'); l.setAttribute('aria-pressed', ljudPa); l.querySelector('use').setAttribute('href', ljudPa ? '#i-ljud' : '#i-tyst');
  l.onclick = () => { vaxlaLjud(); fyllMeny(); klang([659]); };
  $('visaResultat').hidden = !p.spel.klar; $('visaResultat').onclick = () => visaSlut();
  if (p.kod) Notis.ritaVal($('arkInnehall').querySelector('.notisval'));
  $('lamna').onclick = tillStart;
}

export { borja, deltagare, dra, fyllMeny, matt, p, ritaAllt, ritaStyr, ruta, utforDrag, vald };
