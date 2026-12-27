// Räknar spelare till adminsidan (repot spelkollen): en gång per dag och enhet, utan namn. Går via ett vanligt anrop, så det tar ingen av databasens anslutningar.
import { minne } from './bas.js';
import { anslut } from './nat.js';
const PA = false; // slås på när reglerna för besok och dagar ligger i Firebase
const dagNr = () => Date.parse(new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Stockholm' }).format(new Date()) + 'T00:00:00Z') / 864e5;
async function besok() {
  if (!PA || !location.hostname.endsWith('.github.io')) return; // förhandsvisning och tester räknas inte
  const dag = dagNr(), app = !!(matchMedia('(display-mode: standalone)').matches || navigator.standalone), notis = 'Notification' in window && Notification.permission === 'granted' && localStorage.getItem('hs-notiser') !== 'av', nyckel = [dag, app, notis].join();
  if (minne.las('besok') === nyckel) return; // inget nytt sedan sist
  if (await (await anslut()).rakna?.(dag, { app, notis }, !minne.las('besok'))) minne.spara('besok', nyckel);
}
setTimeout(() => besok().catch(() => {}), 4000); // när spelet har hunnit starta
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') besok().catch(() => {}); });
