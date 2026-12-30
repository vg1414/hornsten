// Vyer, bottenark, korta meddelanden, installationsguiden och ljudet.
import { ritaKanda } from './rum.js';
import { uppdateraOmDetGar } from './uppdatera.js';
import * as Notis from './notis.js';
import { $, el, minne } from './bas.js';
import { fyllMeny, matt, ritaAllt, vald } from './spelplan.js';
import { ritaPlatser } from './lokal.js';
import { oppnaChatt } from './chatt.js';
import { foljPartier, ritaPartier, slutaFolja } from './partilista.js';
import { ritaEnhet } from './enhet.js';
import { ritaKontakt } from './kontakt.js';
import { ritaHjalte } from './bilder.js';
import { startaRegelbilder } from './regelbild.js';
import { SYNK } from './nat.js';

let bakat = false; // sant medan ett svep byter vy, då glider nästa vy in från vänster
function visa(vy) {
  document.documentElement.classList.toggle('bakat', bakat);
  // Fäll ihop tangentbordet innan vyn byts, annars skjuter iPhone runt sidan när fältet försvinner.
  document.activeElement?.blur?.(); scrollTo(0, 0);
  document.querySelectorAll('.vy').forEach((v) => { v.hidden = v.id !== vy; });
  stangArk();
  slutaFolja();
  if (vy === 'start') { ritaPartier(); foljPartier(); ritaHjalte(); uppdateraOmDetGar(); Notis.ritaVal($('start').querySelector('.notisval')); }
  if (vy === 'enhet') ritaEnhet();
  if (vy === 'kontakt') ritaKontakt();
  if (vy === 'nat') ritaKanda();
  if (vy === 'lokal') ritaPlatser();
  if (vy !== 'spel') document.title = 'Hörnsten';
  if (vy === 'spel') { matt(); ritaAllt(); }
}
let notisTid;
function notis(text) { // i partiet mitt på brädet, annars en bit ovanför skärmens nederkant
  const ruta = $('notis'), b = $('spel').hidden || !$('ark').hidden ? null : $('brade').getBoundingClientRect();
  ruta.classList.toggle('mitt', !!b); ruta.style.left = b ? b.left + b.width / 2 + 'px' : ''; ruta.style.top = b ? b.top + b.height / 2 + 'px' : '';
  ruta.textContent = text; ruta.classList.add('syns');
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
  if (mall === 'regler') { startaRegelbilder($('arkInnehall')); $('filmKnapp').onclick = visaFilm; }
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
{ // Svep åt höger från vänsterkanten för att backa: vyn följer fingret och gör sedan samma sak som tillbakapilen.
  const KANT = 44; let s = null;
  const flytta = (vy, x, ms) => { vy.style.transition = ms ? `transform ${ms}ms var(--ut), opacity ${ms}ms` : 'none'; vy.style.transform = x ? `translateX(${x}px)` : ''; vy.style.opacity = x ? 1 - 0.6 * x / innerWidth : ''; };
  const stada = (vy) => { vy.style.transition = vy.style.transform = vy.style.opacity = ''; document.documentElement.classList.remove('sveper'); };
  const slut = (e) => {
    if (!s) return;
    const { vy, pil, dx, tid, drar } = s; s = null;
    if (!drar) return;
    const ja = e?.type === 'touchend' && (dx > innerWidth * 0.3 || (dx > 40 && dx / (e.timeStamp - tid) > 0.5));
    flytta(vy, ja ? innerWidth : 0, 200);
    setTimeout(() => {
      if (s?.vy === vy) return; // ett nytt svep hann börja
      stada(vy);
      if (ja && !vy.hidden) { bakat = true; try { pil.click(); } finally { bakat = false; } }
    }, 200);
  };
  document.addEventListener('touchstart', (e) => {
    if (s || e.touches.length > 1) return slut(); // två fingrar vrider en bit
    const f = e.touches[0], vy = e.target.closest?.('.vy'), pil = vy?.querySelector('header .ikon, #tillLobby');
    // I hyllan och på brädet med en vald bit flyttar fingret biten i stället.
    if (!pil || vy.style.transform || f.clientX > KANT || e.target.closest('#hylla') || (vald && e.target.id === 'lager')) return;
    s = { vy, pil, x: f.clientX, y: f.clientY, dx: 0, tid: e.timeStamp, drar: false };
  }, { passive: true });
  document.addEventListener('touchmove', (e) => {
    if (!s) return;
    const dx = e.touches[0].clientX - s.x, dy = e.touches[0].clientY - s.y;
    if (!s.drar) {
      if (Math.hypot(dx, dy) < 8) return;
      if (dx < Math.abs(dy) * 1.3 || !e.cancelable) { s = null; return; } // skrollning
      s.drar = true; document.documentElement.classList.add('sveper');
    }
    if (e.cancelable) e.preventDefault();
    s.dx = Math.max(0, dx); flytta(s.vy, s.dx);
  }, { passive: false });
  document.addEventListener('touchend', slut); document.addEventListener('touchcancel', slut);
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
