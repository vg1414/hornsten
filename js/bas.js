// Små hjälpare som alla delar använder.

const $ = (id) => document.getElementById(id);
const el = (tagg, klass, text) => { const e = document.createElement(tagg); if (klass) e.className = klass; if (text != null) e.textContent = text; return e; };
const minne = { las: (k) => { try { return JSON.parse(localStorage.getItem('hs-' + k)); } catch { return null; } }, spara: (k, v) => localStorage.setItem('hs-' + k, JSON.stringify(v)), bort: (k) => localStorage.removeItem('hs-' + k) };
const NIVA = { latt: 'Lätt dator', medel: 'Medeldator', svar: 'Svår dator' };
const DATORN = { latt: 'Bra att börja med', medel: 'Ger motstånd', svar: 'Svår att slå' };
const prick = (f) => { const p = el('i', 'prick'); p.style.setProperty('--c', `var(--f${f})`); return p; };
// Grön lampa: personen har partiet öppet på skärmen just nu.
const lampa = () => { const l = el('i', 'lampa'); l.setAttribute('role', 'img'); l.setAttribute('aria-label', 'online'); return l; };

export { $, DATORN, NIVA, el, lampa, minne, prick };
