// Vyer, bottenark, korta meddelanden, installationsguiden och ljudet.
import { ritaKanda } from './rum.js';
import { uppdateraOmDetGar } from './uppdatera.js';
import * as Notis from './notis.js';
import { $, el, minne } from './bas.js';
import { fyllMeny, matt, ritaAllt } from './spelplan.js';
import { ritaPlatser } from './lokal.js';
import { oppnaChatt } from './chatt.js';
import { foljPartier, ritaPartier, slutaFolja } from './partilista.js';
import { ritaEnhet } from './enhet.js';
import { ritaKontakt } from './kontakt.js';
import { ritaHjalte, ritaRegelbild } from './bilder.js';
import { SYNK } from './nat.js';

function visa(vy) {
  // Fäll ihop tangentbordet innan vyn byts, annars skjuter iPhone runt sidan när fältet försvinner.
  document.activeElement?.blur?.(); scrollTo(0, 0);
  document.querySelectorAll('.vy').forEach((v) => { v.hidden = v.id !== vy; });
  stangArk();
  slutaFolja();
  if (vy === 'start') { ritaPartier(); foljPartier(); ritaHjalte(); uppdateraOmDetGar(); }
  if (vy === 'enhet') ritaEnhet();
  if (vy === 'kontakt') ritaKontakt();
  if (vy === 'nat') ritaKanda();
  if (vy === 'lokal') ritaPlatser();
  if (!['spel', 'lokal', 'enhet', 'utmanad', 'kontakt'].includes(vy)) Notis.ritaVal($(vy).querySelector('.notisval'));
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
function vaxlaLjud() { ljudPa = !ljudPa; minne.spara('ljud', ljudPa); }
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

export { klang, ljudPa, notis, oppnaArk, stangArk, visa, vaxlaLjud };
