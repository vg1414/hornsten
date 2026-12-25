import * as R from './regler.js';
import { valjDrag } from './dator.js';
import { FARG, ritaBit, ritaMotiv, duk } from './glas.js';
import { splitter, segerregn, stilla } from './effekter.js';
import * as Notis from './notis.js';
import { anslut, skapaRum, gaMed, SYNK } from './nat.js';
import { lokalRad, rumsRad, sedan, farPaminna, folkI } from './partier.js';

const $ = (id) => document.getElementById(id);
const el = (tagg, klass, text) => { const e = document.createElement(tagg); if (klass) e.className = klass; if (text != null) e.textContent = text; return e; };
const minne = { las: (k) => { try { return JSON.parse(localStorage.getItem('hs-' + k)); } catch { return null; } }, spara: (k, v) => localStorage.setItem('hs-' + k, JSON.stringify(v)), bort: (k) => localStorage.removeItem('hs-' + k) };
const NIVA = { latt: 'Lätt dator', medel: 'Medeldator', svar: 'Svår dator' };
const prick = (f) => { const p = el('i', 'prick'); p.style.setProperty('--c', `var(--f${f})`); return p; };

// ---------- Vyer, ark och notis ----------
function visa(vy) {
  // Fäll ihop tangentbordet innan vyn byts, annars skjuter iPhone runt sidan när fältet försvinner.
  document.activeElement?.blur?.(); scrollTo(0, 0);
  document.querySelectorAll('.vy').forEach((v) => { v.hidden = v.id !== vy; });
  stangArk();
  slutaFolja();
  if (vy === 'start') { ritaPartier(); foljPartier(); ritaHjalte(); }
  if (vy === 'enhet') ritaEnhet();
  if (vy === 'lokal') ritaPlatser();
  if (!['spel', 'lokal', 'enhet', 'utmanad'].includes(vy)) Notis.ritaVal($(vy).querySelector('.notisval'));
  if (vy !== 'spel') document.title = 'Hörnsten';
  if (vy === 'spel') { matt(); ritaAllt(); }
}
let notisTid;
function notis(text) {
  $('notis').textContent = text; $('notis').classList.add('syns');
  clearTimeout(notisTid); notisTid = setTimeout(() => $('notis').classList.remove('syns'), 2600);
}
let stoppaFilm = null; // filmen ska inte rulla vidare när rutan är stängd
async function visaFilm() {
  let F; try { F = await import('./film.js'); } catch { return notis('Filmen kunde inte laddas'); }
  if ($('ark').hidden || !$('filmKnapp')) return; // hann stänga
  const ruta = el('div'); oppnaArk(ruta); stoppaFilm = F.startaFilm(ruta, { klar: stangArk });
}
function oppnaArk(mall) {
  stoppaFilm?.(); stoppaFilm = null;
  $('arkInnehall').replaceChildren(typeof mall === 'string' ? $('t-' + mall).content.cloneNode(true) : mall);
  $('ark').style.transform = ''; $('ark').hidden = $('skugga').hidden = false; $('ark').scrollTop = 0;
  if (mall === 'regler') { ritaRegelbild(); $('filmKnapp').onclick = visaFilm; }
  if (mall === 'meny') fyllMeny();
  if (mall === 'chatt') oppnaChatt();
  if (mall === 'hem') fyllInstallera();
}
function stangArk() { stoppaFilm?.(); stoppaFilm = null; document.activeElement?.closest?.('#ark')?.blur(); $('ark').style.bottom = $('ark').style.maxHeight = ''; $('ark').hidden = $('skugga').hidden = true; }
{ // Svep ner för att stänga: arket följer fingret, långt eller snabbt drag stänger.
  const ark = $('ark'); let y0 = null, t0, dy = 0;
  ark.addEventListener('touchstart', (e) => { y0 = (e.target.closest?.('#chattLista') || ark).scrollTop <= 0 ? e.touches[0].clientY : null; t0 = Date.now(); dy = 0; }, { passive: true });
  ark.addEventListener('touchmove', (e) => {
    if (y0 === null) return;
    dy = e.touches[0].clientY - y0;
    if (dy > 0) { e.preventDefault(); ark.classList.add('drar'); ark.style.transform = `translateY(${dy}px)`; }
  }, { passive: false });
  const slut = () => {
    if (y0 === null) return;
    y0 = null; ark.classList.remove('drar');
    if (dy > 110 || (dy > 30 && dy / (Date.now() - t0) > 0.5)) { ark.style.transform = 'translateY(100%)'; setTimeout(stangArk, 220); } else ark.style.transform = '';
  };
  ark.addEventListener('touchend', slut); ark.addEventListener('touchcancel', slut);
  $('skugga').addEventListener('click', stangArk);
  $('skugga').addEventListener('touchmove', (e) => { e.preventDefault(); stangArk(); }, { passive: false });
}
document.addEventListener('click', (e) => {
  const k = e.target.closest('[data-ark],[data-till]');
  if (k?.dataset.ark) oppnaArk(k.dataset.ark);
  if (k?.dataset.till) visa(k.dataset.till);
});

// ---------- Installera ----------
let installation = null; // Chrome och Edge låter sidan öppna installationsrutan själv
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installation = e; });
addEventListener('appinstalled', () => { $('installera').hidden = true; stangArk(); });
if (Notis.installerad) $('installera').hidden = true;
function fyllInstallera() {
  const enhet = Notis.iphone ? 'iphone' : /Android/.test(navigator.userAgent) ? 'android' : 'dator';
  const rutor = [...$('arkInnehall').querySelectorAll('details')], min = rutor.find((d) => d.dataset.enhet === enhet);
  min.open = true; rutor[0].before(min); // den egna enheten först
  $('arkInnehall').querySelectorAll('.synk').forEach((e) => { e.hidden = !SYNK; });
  $('installeraNu').hidden = !installation;
  $('installeraNu').onclick = async () => { const i = installation; installation = null; i.prompt(); await i.userChoice; stangArk(); };
}

// ---------- Ljud ----------
let ljudPa = minne.las('ljud') ?? true, ac;
function klang(toner, styrka = 0.07) {
  if (!ljudPa) return;
  try {
    ac ??= new AudioContext(); if (ac.state === 'suspended') ac.resume();
    toner.forEach((hz, i) => [1, 2.76].forEach((del, j) => { // övertonen ger glasklangen
      const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * 0.09;
      o.frequency.value = hz * del; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(styrka / (1 + j * 3), t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45 / (1 + j)); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + 0.5);
    }));
  } catch { /* ljud är aldrig nödvändigt */ }
}

// ---------- Partiet ----------
// p: { deltagare: [{ namn, dator?, uid? }], spel, drag: [text], kod?, omgang }
let p = null, vald = null, dra = null, uid = null, rum = null, datorTid = null, datorNyckel = '', visatSlut = false;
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
  p = { deltagare, spel: R.nyttSpel(deltagare.length), drag: [], farger: [], ...extra };
  vald = dra = null; visatSlut = false;
  for (const t of drag) { p.farger.push(R.utfor(p.spel, R.textTillDrag(t))); p.drag.push(t); }
  $('chattKnapp').hidden = !(p.kod && SYNK); $('regelKnapp').hidden = !$('chattKnapp').hidden;
  visa('spel');
}

function utforDrag(text) {
  const d = R.textTillDrag(text), farg = R.utfor(p.spel, d);
  p.drag.push(text);
  if (vald && (vald.farg !== minFarg() || !p.spel.kvar[vald.farg].has(vald.bit))) vald = null;
  if (dra && !p.spel.kvar[dra.farg].has(dra.bit)) slappDra();
  animera(d, farg);
  klang([[523, 587, 659, 784][farg]]);
}

async function lagg(drag) {
  const text = R.dragTillText(drag);
  if (p.kod) {
    vald = null;
    const n = await anslut();
    try { await n.skriv(p.kod, { [`drag/${p.omgang}/${p.drag.length}`]: text }); n.signal(p.kod); n.senast(p.kod); tipsaOmNotiser(); }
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
  sida = $('brade').clientWidth; ruta = (sida - 8) / 20;
  bctx = duk($('botten'), sida, sida); lctx = duk($('lager'), sida, sida);
  bctx.translate(4, 4); lctx.translate(4, 4);
}
function ritaBotten(utan) {
  bctx.clearRect(-4, -4, sida, sida);
  for (let y = 0; y < 20; y++) for (let x = 0; x < 20; x++) {
    const g = bctx.createLinearGradient(0, y * ruta, 0, (y + 1) * ruta);
    g.addColorStop(0, '#191a1e'); g.addColorStop(1, '#25262b');
    bctx.fillStyle = g; bctx.beginPath(); bctx.roundRect(x * ruta + ruta * 0.05, y * ruta + ruta * 0.05, ruta * 0.9, ruta * 0.9, ruta * 0.18); bctx.fill();
  }
  R.STARTHORN.forEach(([x, y], f) => { // färgens hörn
    bctx.strokeStyle = `rgb(${FARG[f].bas})`; bctx.lineWidth = 1.4;
    bctx.beginPath(); bctx.roundRect((x + 0.16) * ruta, (y + 0.16) * ruta, ruta * 0.68, ruta * 0.68, ruta * 0.16); bctx.stroke();
  });
  p.drag.forEach((t, i) => { if (i !== utan) ritaBit(bctx, R.cellerFor(R.textTillDrag(t)), ruta, p.farger[i]); });
}
function ritaLager() {
  lctx.clearRect(-4, -4, sida, sida);
  if (p.spel.klar) return;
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
  const steg = (nu) => {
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
    const d = deltagare(f), k = el('div', 'lapp'), delad = arDelad(f);
    k.classList.toggle('delad', delad);
    k.style.setProperty('--c', `var(--f${f})`);
    k.classList.toggle('tur', !p.spel.klar && p.spel.tur === f);
    k.classList.toggle('fast', p.spel.fast[f]);
    k.classList.toggle('borta', !!(p.kod && d.uid && !rum.online?.[d.uid]));
    k.append(el('span', 'n', delad ? 'Delad färg' : d.namn), el('b', forraRutor[f] > R.fargpoang(p.spel, f).rutor ? 'hopp' : '', delad ? '' : R.fargpoang(p.spel, f).rutor), el('small', '', delad ? 'räknas inte' : p.spel.fast[f] ? ' klar' : ' kvar'));
    return k;
  }));
  forraRutor = [0, 1, 2, 3].map((f) => R.fargpoang(p.spel, f).rutor);
}
function ritaHylla() {
  const f = minFarg(), nyckel = `${p.omgang}/${p.drag.length}/${f}`;
  if (nyckel !== lovligaNyckel || !$('hylla').children.length) {
    lovligaNyckel = nyckel;
    lovliga = new Set([...p.spel.kvar[f]].filter((b) => R.allaDrag(p.spel, f, { bitar: [b], forsta: true }).length));
    // Alla 21 bitar syns samtidigt och behåller sin plats. En lagd bit lämnar en lucka.
    const bred = innerWidth >= 900, r = Math.min(17, ($('hylla').clientWidth - 16) / (bred ? 5 : 7) / 5.5);
    $('hylla').replaceChildren(...[...R.BITAR.keys()].sort((a, b) => R.BITAR[b].antal - R.BITAR[a].antal || b - a).map((bit) => {
      // visa den liggande varianten så att två rader får plats
      const lage = R.BITAR[bit].unika.find((l) => Math.max(...R.BITAR[bit].lagen[l].map((c) => c[1])) <= 2);
      const form = R.BITAR[bit].lagen[lage], b = Math.max(...form.map((c) => c[0])) + 1, h = Math.max(...form.map((c) => c[1])) + 1;
      if (!p.spel.kvar[f].has(bit)) return el('i');
      const k = el('button'), c = el('canvas');
      k.dataset.bit = bit; k.dataset.lage = lage; k.setAttribute('aria-label', `Bit med ${R.BITAR[bit].antal} rutor`);
      k.classList.toggle('nej', !lovliga.has(bit));
      c.style.width = b * r + 8 + 'px'; c.style.height = h * r + 8 + 'px';
      const x = duk(c, b * r + 8, h * r + 8); x.translate(4, 4); ritaBit(x, form, r, f);
      k.append(c); return k;
    }));
  }
  for (const k of $('hylla').children) k.classList.toggle('vald', +k.dataset.bit === (dra?.bit ?? vald?.bit));
}
const ORSAK = {
  utanfor: 'Biten hamnar utanför brädet', upptaget: 'Det ligger redan en bit där', kant: 'Får inte ligga kant mot kant med egen färg',
  horn: 'Måste snudda en egen bit hörn mot hörn', start: 'Första biten ska täcka ditt hörn',
};
// Den som står på tur, om det är en annan människa som inte har spelet framme och har väntat länge nog.
const dragNyckel = () => `${p.omgang}/${p.drag.length}`;
function paminnVem() {
  if (!p.kod || p.spel.klar || minTur()) return null;
  const d = deltagare();
  return d.dator || rum.online?.[d.uid] || !farPaminna(rum.senast, lasRummen()[p.kod]?.paminnd, dragNyckel()) ? null : d;
}
$('paminn').onclick = async () => {
  const d = paminnVem(), k = p.kod, nyckel = dragNyckel(); if (!d) return ritaStyr();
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
  $('paminn').hidden = !paminnVem();
  for (const id of ['avbryt', 'rotera', 'vand']) $(id).disabled = !vald;
  const redo = !!vald && !fel && min;
  $('lagg').disabled = !redo && !p.spel.klar; $('lagg').classList.toggle('redo', redo || p.spel.klar);
  $('lagg').style.setProperty('--c', p.spel.klar ? '#f1efea' : `var(--f${f})`);
  $('lagg').textContent = p.spel.klar ? 'Visa resultatet' : arDelad(f) ? 'Lägg delad' : 'Lägg';
}
function ritaAllt() {
  if (!p || $('spel').hidden) return;
  ritaLappar(); ritaHylla(); ritaStyr();
  $('spel').style.setProperty('--sken', `var(--f${p.spel.tur})`);
  document.title = p.kod && minTur() ? 'Din tur · Hörnsten' : 'Hörnsten';
  // Banderollen visas när turen går över till en person.
  const vem = p.spel.klar || deltagare().dator || (p.kod && !minTur()) ? '' : `${p.omgang}/${p.drag.length}`;
  if (vem && vem !== banderNyckel) {
    const b = $('banderoll'), flera = !p.kod && p.deltagare.filter((d) => !d.dator).length > 1;
    b.replaceChildren(flera ? deltagare().namn : 'Din tur'); if (arDelad(p.spel.tur)) b.append(el('small', '', 'Delad färg · ger inga poäng')); b.style.setProperty('--c', `var(--f${p.spel.tur})`);
    b.classList.remove('syns'); void b.offsetWidth; b.classList.add('syns');
  }
  banderNyckel = vem; pulsera();
  if (!anim) { ritaBotten(); ritaLager(); }
  skotDator();
  if (p.spel.klar && !visatSlut) { visatSlut = true; const q = p; setTimeout(function slut() { if (p === q) { if (chattOppen()) return setTimeout(slut, 500); visaSlut(); segerregn(R.resultat(p.spel).filter((r) => r.plats === 1).flatMap((r) => r.delar.map((d) => d.farg))); klang([523, 659, 784, 1047]); } }, 900); }
}
let banderNyckel = '', pulsar = false, pulsTid = 0;
function pulsera() { // prickarna andas medan det är din tur (30 bilder/s räcker)
  if (pulsar || stilla) return;
  pulsar = true;
  const steg = (nu) => {
    if (!p || $('spel').hidden || !minTur()) { pulsar = false; return; }
    if (!anim && nu - pulsTid > 32) { pulsTid = nu; ritaLager(); }
    requestAnimationFrame(steg);
  };
  requestAnimationFrame(steg);
}
const ritaVal = () => { ritaLager(); ritaStyr(); ritaHylla(); };

// ---------- Flytta bitar ----------
const mitt = (form) => [(Math.max(...form.map((c) => c[0])) + 1) / 2, (Math.max(...form.map((c) => c[1])) + 1) / 2];
function klampa(v) {
  const [mx, my] = mitt(R.BITAR[v.bit].lagen[v.lage]);
  v.x = Math.max(0, Math.min(20 - mx * 2, v.x)); v.y = Math.max(0, Math.min(20 - my * 2, v.y));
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
  const langt = (d) => Math.hypot(d.x - 9, d.y - 9) + (d.lage === lage ? 0 : 40);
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
function visaSlut() {
  const ut = el('div'), res = R.resultat(p.spel), vinnare = res.filter((r) => r.plats === 1).map((r) => p.deltagare[r.deltagare].namn);
  ut.append(el('h3', '', vinnare.length > 1 ? `Delad seger: ${vinnare.join(' och ')}` : `${vinnare[0]} vann`));
  for (const r of res) {
    const rad = el('div', 'res' + (r.plats === 1 ? ' vann' : '')), d = el('div', 'd');
    for (const q of r.delar) {
      const x = el('div'); x.append(prick(q.farg), el('span', '', q.rutor ? `${q.rutor} rutor kvar` : `Alla lagda +15${q.liten ? ' · minsta sist +5' : ''}`)); d.append(x);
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
    if (!p.kod) return borja(nasta, [], { omgang: p.omgang + 1, id: Date.now() });
    (await anslut()).skriv(p.kod, { spel: { omgang: p.omgang + 1, deltagare: nasta } }).then(vack).catch(() => notis('Kunde inte starta. Försök igen.'));
  };
  const hem = el('button', 'knapp bred', 'Till startsidan'); hem.onclick = tillStart;
  ut.append(k, hem); oppnaArk(ut);
}
function tillStart() { if (p.kod) stangRum(); clearTimeout(datorTid); p = null; visa('start'); }
function fyllMeny() {
  $('menyRubrik').textContent = p.kod ? `Rum ${p.kod}` : 'Meny';
  const l = $('ljud'); l.setAttribute('aria-pressed', ljudPa); l.querySelector('use').setAttribute('href', ljudPa ? '#i-ljud' : '#i-tyst');
  l.onclick = () => { ljudPa = !ljudPa; minne.spara('ljud', ljudPa); fyllMeny(); klang([659]); };
  $('visaResultat').hidden = !p.spel.klar; $('visaResultat').onclick = visaSlut;
  if (p.kod) Notis.ritaVal($('arkInnehall').querySelector('.notisval'));
  $('ersatt').replaceChildren();
  if (p.kod && rum.vard === uid && !p.spel.klar) p.deltagare.forEach((d, i) => { // någon tappade nätet för gott
    if (d.dator || rum.online?.[d.uid]) return;
    const k = el('button', 'knapp', `Låt datorn spela för ${d.namn}`);
    k.onclick = async () => { stangArk(); (await anslut()).skriv(p.kod, { [`spel/deltagare/${i}`]: { namn: d.namn, dator: 'medel' } }).then(vack); };
    $('ersatt').append(k);
  });
  $('lamna').onclick = tillStart;
}

// ---------- Samma mobil ----------
const TYPER = ['person', 'latt', 'medel', 'svar', 'tom'];
let platser = minne.las('platser') || [{ namn: '', typ: 'person' }, { namn: '', typ: 'person' }, { namn: '', typ: 'tom' }, { namn: '', typ: 'tom' }];
function ritaPlatser() {
  $('platser').replaceChildren(...platser.map((q, i) => {
    const rad = el('div', 'plats' + (q.typ === 'tom' ? ' tom' : ''));
    if (q.typ === 'person') {
      const f = el('input'); f.value = q.namn; f.placeholder = `Spelare ${i + 1}`; f.maxLength = 14; f.autocomplete = 'off'; f.setAttribute('aria-label', `Namn på spelare ${i + 1}`);
      f.oninput = () => { q.namn = f.value; }; rad.append(f);
    } else rad.append(el('span', 'n', q.typ === 'tom' ? 'Ledig plats' : NIVA[q.typ]));
    const k = el('button', 'typ', q.typ === 'tom' ? 'Lägg till' : 'Byt');
    k.onclick = () => { q.typ = TYPER[(TYPER.indexOf(q.typ) + 1) % TYPER.length]; ritaPlatser(); };
    rad.append(k); return rad;
  }));
  const antal = platser.filter((q) => q.typ !== 'tom').length;
  $('lokalInfo').textContent = antalText(antal); $('startaLokal').disabled = antal < 2;
}
const antalText = (n) => ['Lägg till minst två spelare.', 'Lägg till minst en till.', 'Två spelare: två färger var.', 'Tre spelare: en färg var, den fjärde turas ni om med.', 'Fyra spelare: en färg var.'][n];
const datorNamn = (lista) => { const n = {}; return lista.map((d) => (d.dator ? { ...d, namn: NIVA[d.dator] + ((n[d.dator] = (n[d.dator] || 0) + 1) > 1 ? ' ' + n[d.dator] : '') } : d)); };
$('tillLokal').onclick = () => visa('lokal');
$('startaLokal').onclick = () => {
  minne.spara('platser', platser);
  borja(datorNamn(platser.map((q, i) => (q.typ === 'tom' ? null : q.typ === 'person' ? { namn: q.namn.trim() || `Spelare ${i + 1}` } : { dator: q.typ })).filter(Boolean)), [], { omgang: 1, id: Date.now() });
};

// ---------- Var sin mobil ----------
let slutaLyssna = null, kod = null, oppnaChattI = null;
const vack = async () => { const n = await anslut(); n.signal(kod); n.senast(kod); };
$('namn').value = minne.las('namn') || '';
$('tillNat').onclick = () => { $('natInfo').textContent = ''; visa('nat'); };
async function tillRum(hamtaKod) {
  const namn = $('namn').value.trim();
  document.activeElement?.blur?.();
  if (!namn) { $('natInfo').textContent = 'Skriv ditt namn först.'; $('namn').focus(); return; }
  minne.spara('namn', namn); $('natInfo').textContent = 'Ansluter …'; $('utmana').disabled = $('skapaRum').disabled = $('gaMed').disabled = true;
  try { await oppnaRum(await hamtaKod(namn)); $('natInfo').textContent = ''; }
  catch (e) { if (/inget rum/.test(e.message)) glomRum($('kod').value.trim().toUpperCase()); $('natInfo').textContent = /PERMISSION|network|fetch/i.test(e.message) ? 'Ingen kontakt med servern. Försök igen.' : e.message; }
  $('utmana').disabled = $('skapaRum').disabled = $('gaMed').disabled = false;
}
$('skapaRum').onclick = () => tillRum((namn) => skapaRum(namn));
let utmanAntal = 2;
document.querySelectorAll('#utmanAntal button').forEach((b) => { b.onclick = () => {
  utmanAntal = +b.textContent; document.querySelectorAll('#utmanAntal button').forEach((q) => q.setAttribute('aria-pressed', q === b));
}; });
$('utmana').onclick = async () => {
  await tillRum((namn) => skapaRum(namn, utmanAntal));
  if (kod && !$('lobby').hidden) bjudIn(true); // en del webbläsare kräver ett nytt tryck, då finns rutan med koden
};
$('gaMed').onclick = () => tillRum(async (namn) => {
  const k = $('kod').value.trim().toUpperCase();
  if (!/^[A-HJ-NP-Z]{5}$/.test(k)) throw new Error('Koden har fem bokstäver.');
  await gaMed(k, namn); return k;
});
async function oppnaRum(k, data) { // data: rummet om det redan är läst, då visas partiet direkt
  const n = await anslut(); uid = n.uid; kod = k; history.replaceState(null, '', '#' + k); andraRum(k, { tid: Date.now() }); n.mina(k, Date.now()); Notis.fornya();
  if (data) nyttLage(data); else visa('lobby'); // före lyssnaren, som kan byta till spelet direkt
  const av = n.lyssna(k, nyttLage), bort = n.narvaro(k);
  chatt = []; chattKand = null;
  const chattAv = SYNK && n.lyssnaChatt(k, 50, nyChatt);
  slutaLyssna = () => { av(); bort(); if (chattAv) chattAv(); };
}
// Partiet ligger kvar i listan på startsidan.
function stangRum() { slutaLyssna?.(); slutaLyssna = null; kod = rum = null; history.replaceState(null, '', location.pathname + location.search); }
$('lamnaLobby').onclick = () => { stangRum(); visa('start'); };

function nyttLage(r) { // körs varje gång något i rummet ändras
  if (!r || !kod) return;
  rum = r; ritaPrick();
  if (!r.spel?.deltagare) return ritaLobby();
  if (!r.spelare?.[uid]) { glomRum(kod); stangRum(); visa('start'); return notis('Du är inte med i rummet längre'); }
  const lista = Object.values(r.spel.deltagare), drag = [];
  for (let i = 0; r.drag?.[r.spel.omgang]?.[i]; i++) drag.push(r.drag[r.spel.omgang][i]);
  if (!p || p.kod !== kod || p.omgang !== r.spel.omgang) {
    try { borja(lista, drag, { kod, omgang: r.spel.omgang }); if (SYNK && oppnaChattI === kod) oppnaArk('chatt'); oppnaChattI = null; } catch { notis('Partiet kunde inte läsas in'); }
    return;
  }
  p.deltagare = lista;
  try { drag.slice(p.drag.length).forEach(utforDrag); } catch { notis('Ett ogiltigt drag stoppades'); }
  ritaAllt();
}
function ritaLobby() {
  if ($('lobby').hidden) visa('lobby');
  $('visaKod').textContent = kod;
  const utm = rum.spel?.utmaning;
  $('lobbyRubrik').textContent = utm ? 'Utmaning' : 'Rummet';
  if (utm) return ritaUtmaning(utm);
  $('delaKod').hidden = false; $('skickaUtm').hidden = true; $('startaNat').textContent = 'Starta'; $('startaNat').classList.add('ljus');
  const vard = rum.vard === uid, bottar = Object.values(rum.bottar || {});
  const folk = Object.entries(rum.spelare || {}).sort((a, b) => a[1].tid - b[1].tid).slice(0, 4), n = folk.length + bottar.length;
  const satt = async (b) => (await anslut()).skriv(kod, { bottar: b.length ? b : null });
  const rader = folk.map(([id, s]) => { const r = el('div', 'plats'); r.append(el('span', 'n', s.namn + (id === uid ? ' (du)' : ''))); return r; });
  bottar.forEach((b, i) => {
    const r = el('div', 'plats'); r.append(el('span', 'n', NIVA[b]));
    if (vard) { const k = el('button', 'typ', 'Byt'); k.onclick = () => { const nasta = { latt: 'medel', medel: 'svar' }[b]; satt(nasta ? bottar.with(i, nasta) : bottar.toSpliced(i, 1)); }; r.append(k); }
    rader.push(r);
  });
  for (let i = n; i < 4; i++) {
    const r = el('div', 'plats tom'); r.append(el('span', 'n', 'Ledig plats'));
    if (vard) { const k = el('button', 'typ', 'Lägg till dator'); k.onclick = () => satt([...bottar, 'latt']); r.append(k); }
    rader.push(r);
  }
  $('lobbyLista').replaceChildren(...rader);
  $('lobbyInfo').textContent = vard ? antalText(Math.min(4, n)) : 'Väntar på att den som skapade rummet startar.';
  $('startaNat').hidden = !vard; $('startaNat').disabled = n < 2 || n > 4;
  $('startaNat').onclick = () => startaNat(folk, bottar);
}
async function startaNat(folk, bottar, extra = {}) {
  const deltagare = datorNamn([...folk.map(([id, s]) => ({ namn: s.namn, uid: id })), ...bottar.map((dator) => ({ dator }))]);
  try { await (await anslut()).skriv(kod, { spel: { omgang: 1, deltagare, ...extra } }); vack(); return true; } catch { notis('Kunde inte starta. Försök igen.'); return false; }
}

// ---------- Utmaning ----------
// Ett rum med bestämt antal platser. Är alla fyllda startar partiet så fort utmanaren har rummet öppet.
let startar = null;
function ritaUtmaning(utm) {
  const folk = folkI(rum), vard = rum.vard === uid, kvar = utm.antal - folk.length;
  if (!vard && !folk.some(([id]) => id === uid)) { // två svarade samtidigt på den sista platsen
    const k = kod; anslut().then((n) => n.skriv(k, { [`spelare/${n.uid}`]: null })).catch(() => {});
    glomRum(k); stangRum(); visa('start'); return notis('Alla platser är tagna');
  }
  $('lobbyLista').replaceChildren(...Array.from({ length: utm.antal }, (_, i) => {
    const r = el('div', 'plats' + (folk[i] ? '' : ' tom')); r.append(el('span', 'n', folk[i] ? folk[i][1].namn + (folk[i][0] === uid ? ' (du)' : '') : 'Väntar på svar')); return r;
  }));
  $('delaKod').hidden = true; $('skickaUtm').hidden = !vard || !kvar || !!utm.avbruten; $('startaNat').classList.remove('ljus');
  $('lobbyInfo').textContent = utm.avbruten ? 'Utmaningen är tillbakadragen.' : !kvar ? (vard ? 'Alla är med, partiet startar …' : `Alla är med. ${rum.spelare[rum.vard]?.namn || 'Utmanaren'} börjar.`)
    : vard ? 'Partiet startar när alla har svarat. Du kan stänga sidan så länge.' : `Du är med! Väntar på ${kvar} till. Du kan stänga sidan så länge.`;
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
  visa('utmanad'); $('utmanadNamn').value = minne.las('namn') || ''; $('utmanadInfo').textContent = ''; $('anta').disabled = true;
  const stopp = (text) => { $('utmanadRubrik').textContent = text; $('utmanadForm').hidden = true; };
  try {
    const n = await anslut(), r = await n.las(k), u = r?.spel?.utmaning;
    if (r?.spelare?.[n.uid]) return await oppnaRum(k, r);
    if (!r?.vard) return stopp('Utmaningen finns inte längre');
    if (u?.avbruten) return stopp('Utmaningen är tillbakadragen');
    if (r.spel?.deltagare || folkI(r).length >= (u?.antal || 4)) return stopp('Alla platser är tagna');
    $('utmanadRubrik').textContent = `${r.spelare?.[r.vard]?.namn || 'Någon'} utmanar dig`;
    const andra = folkI(r).filter(([id]) => id !== r.vard).map(([, s]) => s.namn);
    $('utmanadVilka').textContent = u?.antal > 2 ? `Ni blir ${u.antal} spelare.${andra.length ? ' Redan med: ' + andra.join(', ') + '.' : ''}` : 'Ett brädspel där man bygger hörn mot hörn. Inget att installera.';
    $('anta').disabled = false;
  } catch { $('utmanadInfo').textContent = 'Ingen kontakt med servern. Ladda om sidan och försök igen.'; }
  $('anta').onclick = async () => {
    const namn = $('utmanadNamn').value.trim(); if (!namn) { $('utmanadInfo').textContent = 'Skriv ditt namn först.'; return $('utmanadNamn').focus(); }
    minne.spara('namn', namn); $('namn').value = namn; $('anta').disabled = true; $('utmanadInfo').textContent = 'Ansluter …';
    try { await gaMed(k, namn); await oppnaRum(k); } catch (e) { if (/^(Alla|Utmaningen)/.test(e.message)) stopp(e.message.replace(/\.$/, '')); $('utmanadInfo').textContent = /^(Alla|Utmaningen|Det finns)/.test(e.message) ? '' : 'Ingen kontakt med servern. Försök igen.'; $('anta').disabled = false; }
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

// ---------- Chatt ----------
// chatt: de 50 senaste [{ id, uid, text, tid }]. Vad man har läst sparas i rummet, så att det gäller på alla ens enheter.
let chatt = [], chattKand = null;
const chattOppen = () => !$('ark').hidden && !!$('chattLista');
const olasta = () => chatt.filter((m) => m.uid !== uid && m.tid > (rum?.last?.[uid] || 0));
const namnPa = (id) => rum?.spelare?.[id]?.namn || 'Spelare';
function nyChatt(lista) {
  const nya = chattKand && lista.filter((m) => !chattKand.has(m.id) && m.uid !== uid);
  chatt = lista; chattKand = new Set([...(chattKand || []), ...lista.map((m) => m.id)]);
  if (chattOppen()) ritaChatt();
  else if (nya?.length && !$('spel').hidden) { const m = nya.at(-1); notis(`${namnPa(m.uid)}: ${m.text.length > 60 ? m.text.slice(0, 59) + '…' : m.text}`); }
  ritaPrick();
}
function ritaPrick() {
  if (chattOppen() && document.visibilityState === 'visible' && olasta().length) { const k = kod; anslut().then((n) => n.chattLast(k)).catch(() => {}); andraRum(k, { olast: false }); }
  const nytt = olasta().length > 0 && !chattOppen();
  $('chattKnapp').classList.toggle('nytt', nytt); $('chattKnapp').setAttribute('aria-label', nytt ? 'Chatt, nytt meddelande' : 'Chatt');
}
document.addEventListener('visibilitychange', () => { if (kod) ritaPrick(); });
function ritaChatt() {
  const l = $('chattLista'); let forra = null;
  l.replaceChildren(...(chatt.length ? chatt.map((m) => {
    const min = m.uid === uid, r = el('div', 'bubbla' + (min ? ' min' : ''));
    if (!min && forra !== m.uid) r.append(el('small', '', namnPa(m.uid)));
    forra = m.uid; r.append(el('span', '', m.text)); return r;
  }) : [el('p', 'info', 'Inga meddelanden än.')]));
  l.scrollTop = l.scrollHeight;
}
function oppnaChatt() {
  ritaChatt(); ritaPrick(); ovanTangenter();
  $('chattSkicka').onpointerdown = (e) => e.preventDefault(); // tangentbordet ska stanna uppe
  $('chattForm').onsubmit = async (e) => {
    e.preventDefault();
    const f = $('chattText'), text = f.value.trim(), k = kod;
    if (!text || !k) return;
    f.value = '';
    try { await (await anslut()).skickaChatt(k, text); } catch { if (!f.value) f.value = text; notis('Meddelandet kom inte fram. Försök igen.'); }
  };
}
// Tangentbordet täcker annars rutans nederdel på iPhone.
function ovanTangenter() {
  const v = window.visualViewport; if (!v || !chattOppen()) return;
  $('ark').style.bottom = Math.max(0, innerHeight - v.height - v.offsetTop) + 'px'; $('ark').style.maxHeight = v.height * 0.88 + 'px';
  $('chattLista').scrollTop = $('chattLista').scrollHeight;
}
window.visualViewport?.addEventListener('resize', ovanTangenter); window.visualViewport?.addEventListener('scroll', ovanTangenter);

// ---------- Dina partier ----------
// Rummen sparas som { KOD: { tid, rad, nyckel, synkad } }. Raden sparas också, så att listan syns direkt.
if (minne.las('rum')) { minne.spara('rumlista', { [minne.las('rum')]: { tid: Date.now() } }); minne.bort('rum'); } // från äldre version
if (minne.las('parti')) { minne.spara('partier', [{ id: Date.now(), tid: Date.now(), omgang: 1, ...minne.las('parti') }]); minne.bort('parti'); }
const lasRummen = () => minne.las('rumlista') || {}, lasLokala = () => minne.las('partier') || [];
function andraRum(k, andring) {
  const alla = lasRummen();
  if (andring) alla[k] = { ...alla[k], ...andring }; else delete alla[k];
  minne.spara('rumlista', alla);
}
function glomRum(k) { if (!lasRummen()[k]) return; andraRum(k, null); if (SYNK) anslut().then((n) => n.mina(k, null)).catch(() => {}); }
function sparaLokalt() {
  const andra = lasLokala().filter((s) => s.id !== p.id);
  minne.spara('partier', p.spel.klar ? andra : [{ id: p.id, tid: Date.now(), omgang: p.omgang, deltagare: p.deltagare, drag: p.drag, rad: lokalRad(p.deltagare, p.spel) }, ...andra]);
}

let foljNr = 0, slutaFoljaAlla = null, fornyad = false, visaAlla = false, ritad = '';
const rumData = {};
function slutaFolja() { foljNr++; slutaFoljaAlla?.(); slutaFoljaAlla = null; }
// Medan startsidan syns följs alla rum, så att ställning och tur ändras av sig själva.
async function foljPartier() {
  if (!Object.keys(lasRummen()).length && !(SYNK && minne.las('namn'))) return;
  const nr = foljNr; let n;
  try { n = await anslut(); } catch { return; } // utan nät visas det som är sparat
  if (nr !== foljNr) return;
  if (!fornyad && Object.keys(lasRummen()).length) { fornyad = true; Notis.fornya(); }
  const foljda = new Map(), sista = {};
  const markera = (k) => { // prick på partiet om någon har skrivit något jag inte har läst
    const m = sista[k], olast = !!m && !!rumData[k] && m.uid !== n.uid && m.tid > (rumData[k].last?.[n.uid] || 0);
    if (lasRummen()[k] && !!lasRummen()[k].olast !== olast) { andraRum(k, { olast }); ritaPartier(); }
  };
  const folj = () => { for (const k of Object.keys(lasRummen())) if (!foljda.has(k)) {
    const chattAv = SYNK && n.lyssnaChatt(k, 1, (l) => { if (nr !== foljNr) return; sista[k] = l[0]; markera(k); });
    const av = n.lyssna(k, (r) => {
    if (nr !== foljNr || !lasRummen()[k]) return;
    if (!r?.spelare?.[n.uid]) { delete rumData[k]; glomRum(k); return ritaPartier(); } // raderat rum, eller inte med längre
    rumData[k] = r; markera(k);
    if (r.senast && r.senast !== lasRummen()[k].senast) { andraRum(k, { senast: r.senast }); ritaPartier(); }
    const nyckel = JSON.stringify([2, r.spel, Object.keys(r.drag?.[r.spel?.omgang] || {}).length, r.spel?.deltagare ? 0 : [r.spelare, r.bottar]]);
    if (lasRummen()[k].nyckel === nyckel) return;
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
addEventListener('online', () => { if (!$('start').hidden) { slutaFolja(); foljPartier(); } });

function ritaPartier() {
  const alla = [
    ...Object.entries(lasRummen()).map(([k, v]) => ({ kod: k, tid: v.senast || v.tid, drag: v.rad?.startat && v.senast, olast: !!v.olast, rad: v.rad || { namn: `Rum ${k}`, lage: 'Hämtar …' } })),
    ...lasLokala().map((s) => ({ lokalt: s, tid: s.tid, drag: s.tid, rad: s.rad || { namn: 'Samma mobil: ' + s.deltagare.map((d) => d.namn).join(', '), lage: 'Fortsätt' } })),
  ].sort((a, b) => !!b.rad.min - !!a.rad.min || !!a.rad.slut - !!b.rad.slut || b.tid - a.tid);
  const nyckel = JSON.stringify([visaAlla, alla.map((q) => [q.kod || q.lokalt.id, q.rad, q.olast, q.drag && sedan(q.drag)])]);
  $('partier').hidden = !alla.length; $('start').classList.toggle('harPartier', !!alla.length);
  if (nyckel === ritad) return; // rita inte om i onödan, då kan ett tryck gå förlorat
  ritad = nyckel;
  const visas = visaAlla || alla.length <= 4 ? alla : alla.slice(0, 3);
  $('partiLista').replaceChildren(...visas.map(({ kod: k, lokalt, rad, olast, drag }) => {
    const ruta = el('div', 'parti' + (rad.min ? ' min' : '') + (rad.slut ? ' slut' : '')), oppna = el('button', 'oppna'), under = el('span', 'under');
    under.append(el('span', 'lage', rad.lage), el('span', 'tid', drag ? sedan(drag) : '')); oppna.append(el('span', 'n', rad.namn), under);
    if (olast) { ruta.classList.add('nytt'); oppna.setAttribute('aria-label', `${rad.namn}, ${rad.lage}, nytt meddelande`); }
    oppna.onclick = () => (k ? oppnaFranLista(k, oppna) : oppnaLokalt(lokalt));
    const bort = el('button', 'ikon'); bort.setAttribute('aria-label', `Ta bort partiet mot ${rad.namn}`); bort.innerHTML = '<svg><use href="#i-kryss"/></svg>';
    bort.onclick = () => fragaBort(k, lokalt, rad);
    ruta.append(oppna, bort); return ruta;
  }));
  if (visas.length < alla.length) { const m = el('button', 'lank', `Visa alla ${alla.length} st`); m.onclick = () => { visaAlla = true; ritaPartier(); }; $('partiLista').append(m); }
}
function oppnaLokalt(s) {
  try { borja(s.deltagare, s.drag, { omgang: s.omgang, id: s.id }); } catch { notis('Partiet kunde inte läsas in'); visa('start'); }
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
  ut.append(el('h3', '', min ? 'Dra tillbaka utmaningen?' : k && !startat ? 'Lämna rummet?' : 'Ta bort partiet?'), el('p', 'info',
    lokalt ? 'Partiet raderas och går inte att få tillbaka.' : min ? 'Länken du skickade slutar fungera.' : !startat ? 'Du går ur rummet. De andra kan starta utan dig.'
      : rad.slut ? 'Det försvinner bara ur din lista.' : `Det försvinner bara ur din lista. De andra väntar fortfarande på dig. Rumskoden ${k} tar dig tillbaka.`));
  const ja = el('button', 'knapp ljus bred', min ? 'Dra tillbaka' : k && !startat ? 'Lämna' : 'Ta bort'), nej = el('button', 'knapp bred', 'Avbryt');
  nej.onclick = stangArk;
  ja.onclick = () => {
    if (lokalt) minne.spara('partier', lasLokala().filter((s) => s.id !== lokalt.id));
    else { glomRum(k); if (!startat) anslut().then((n) => n.skriv(k, { [`spelare/${n.uid}`]: null, ...(min ? { spel: { utmaning: { antal: 4, avbruten: true } } } : {}) })).catch(() => {}); }
    stangArk(); ritaPartier();
  };
  ut.append(ja, nej); oppnaArk(ut);
}

// ---------- Samma spelare på flera enheter ----------
$('tillEnhet').hidden = !SYNK;
function ritaEnhet() {
  $('enhetInfo').textContent = ''; $('flyttKod').value = ''; $('nyFlytt').hidden = false; $('flyttRuta').hidden = true;
  $('enhetVarning').hidden = !Object.keys(lasRummen()).length;
}
$('nyFlytt').onclick = async () => {
  $('nyFlytt').disabled = true; $('enhetInfo').textContent = '';
  try { $('flyttVisad').textContent = await (await anslut()).skapaFlytt(minne.las('namn') || 'Spelare'); $('nyFlytt').hidden = true; $('flyttRuta').hidden = false; }
  catch { $('enhetInfo').textContent = 'Ingen kontakt med servern. Försök igen.'; }
  $('nyFlytt').disabled = false;
};
$('hamtaFlytt').onclick = async () => {
  const k = $('flyttKod').value.replace(/\s/g, '').toUpperCase(), info = $('enhetInfo');
  if (!/^[A-HJ-NP-Z]{8}$/.test(k)) { info.textContent = 'Koden har åtta bokstäver.'; return; }
  $('hamtaFlytt').disabled = true; info.textContent = 'Hämtar …';
  try {
    const namn = await (await anslut()).taOver(k);
    minne.spara('namn', namn); minne.bort('rumlista'); location.reload(); // laddas om som den andra spelaren
  } catch (e) { info.textContent = /^Koden/.test(e.message) ? e.message : 'Ingen kontakt med servern. Försök igen.'; $('hamtaFlytt').disabled = false; }
};

// ---------- Bilder på startsidan och i reglerna ----------
let hjalteNr = 0;
function ritaHjalte(fran = 0) { // bitarna faller på plats, sedan sveper ljus genom glaset då och då
  const c = $('hjalte'), t0 = performance.now(), nr = ++hjalteNr, bild = document.createElement('canvas');
  let klar = false, b, h, x;
  const steg = (nu) => {
    if (nr !== hjalteNr || !c.clientWidth) return;
    const ms = nu - t0;
    if (!klar) {
      const t = stilla ? 1 : Math.min(1, fran + Math.max(0, ms) / 1500);
      b = c.clientWidth; h = c.clientHeight; x = duk(c, b, h); x.save(); ritaMotiv(x, b, h, t); x.restore();
      if (t === 1) { klar = true; bild.width = c.width; bild.height = c.height; bild.getContext('2d').drawImage(c, 0, 0); if (stilla) return; }
    } else {
      const s = ((ms - 1500) % 4200) / 1300;
      if (s < 1.1) {
        x.globalCompositeOperation = 'copy'; x.drawImage(bild, 0, 0, b, h); x.globalCompositeOperation = 'source-atop';
        const m = -h + s * (b + 2 * h), g = x.createLinearGradient(m - 70, 0, m + 70, 70);
        g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,.62)'); g.addColorStop(1, 'rgba(255,255,255,0)');
        x.fillStyle = g; x.fillRect(0, 0, b, h); x.globalCompositeOperation = 'source-over';
      }
    }
    requestAnimationFrame(steg);
  };
  requestAnimationFrame(steg);
}
function ritaRegelbild() {
  const c = $('regelbild'), b = c.clientWidth, x = duk(c, b, 130), r = 20;
  const bild = (mx, celler, lage, text) => {
    x.save(); x.translate(mx - 2 * r, 8);
    ritaBit(x, [[0, 0], [0, 1], [1, 1]], r, 3); ritaBit(x, celler, r, 3, { lage }); x.restore();
    x.fillStyle = '#a3a19c'; x.font = '13px system-ui'; x.textAlign = 'center'; x.fillText(text, mx, 122);
  };
  bild(b * 0.27, [[2, 2], [3, 2], [3, 3]], 'lagd', 'Hörn mot hörn: ja');
  bild(b * 0.75, [[2, 1], [2, 2], [3, 2]], 'nej', 'Kant mot kant: nej');
}

// ---------- Start ----------
const viaChatt = /^#[A-Z]{5}-chatt$/i.test(location.hash); // tryck på en chattnotis
if (/^#[A-Z]{5}-utmaning$/i.test(location.hash)) visaUtmanad(location.hash.slice(1, 6).toUpperCase());
else if (viaChatt || /^#[A-Z]{5}$/i.test(location.hash)) { // inbjudningslänk, eller tillbaka till ett pågående rum
  const k = location.hash.slice(1, 6).toUpperCase(); oppnaChattI = viaChatt ? k : null; $('kod').value = k; visa('nat');
  if ($('namn').value) $('gaMed').click(); else $('natInfo').textContent = 'Skriv ditt namn och tryck på Gå med.';
} else visa('start');
if ('serviceWorker' in navigator && isSecureContext) {
  navigator.serviceWorker.register('sw.js');
  navigator.serviceWorker.addEventListener('message', (e) => { // tryck på en notis när appen redan är öppen
    if (!e.data?.kod) return;
    if (e.data.kod !== kod) { location.hash = e.data.kod + (e.data.chatt ? '-chatt' : ''); location.reload(); } else if (e.data.chatt && !$('spel').hidden) oppnaArk('chatt');
  });
  const stada = () => { if (document.visibilityState === 'visible') Notis.stada(); };
  document.addEventListener('visibilitychange', stada); stada();
}
