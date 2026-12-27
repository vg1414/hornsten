// Startar spelet: läser länken i adressen och kopplar in notiserna.
import * as Notis from './notis.js';
import { $ } from './bas.js';
import { oppnaArk, visa } from './skal.js';
import { kod, oppnaChattSen } from './rum.js';
import { visaUtmanad } from './utmaning.js';
import './spelplan.js';
import './lokal.js';
import './chatt.js';
import './partilista.js';
import './enhet.js';
import './bilder.js';
import './uppdatera.js';
import './besok.js';

const viaChatt = /^#[A-Z]{5}-chatt$/i.test(location.hash); // tryck på en chattnotis
if (/^#[A-Z]{5}-utmaning$/i.test(location.hash)) visaUtmanad(location.hash.slice(1, 6).toUpperCase());
else if (viaChatt || /^#[A-Z]{5}$/i.test(location.hash)) { // inbjudningslänk, eller tillbaka till ett pågående rum
  const k = location.hash.slice(1, 6).toUpperCase(); oppnaChattSen(viaChatt ? k : null); $('kod').value = k; visa('nat');
  if ($('namn').value) $('gaMed').click(); else $('natInfo').textContent = 'Skriv ditt namn och tryck på Gå med.';
} else visa('start');
if ('serviceWorker' in navigator && isSecureContext) {
  navigator.serviceWorker.register('sw.js');
  navigator.serviceWorker.addEventListener('message', (e) => { // tryck på en notis när appen redan är öppen
    if (!e.data?.kod) return;
    if (e.data.kod !== kod) { location.hash = e.data.kod + (e.data.chatt ? '-chatt' : e.data.utmaning ? '-utmaning' : ''); location.reload(); } else if (e.data.chatt && !$('spel').hidden) oppnaArk('chatt');
  });
  const stada = () => { if (document.visibilityState === 'visible') Notis.stada(); };
  document.addEventListener('visibilitychange', stada); stada();
}
