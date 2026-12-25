// Notis när det är din tur. Mobilen lämnar sin notisadress i databasen, och ett litet
// program på en egen server (tjanst/hornsten-notis.js) skickar notisen.
import { anslut, NOTISER } from './nat.js';
const NYCKEL = 'BBrfhH9l8-708TVmP7t1QsCO6PiKSsM4EtG0W_D3g2_csS5-wNU_8MYcDhQ64qVcJetI6BFcpgKUU4uLNObSEOQ';
export const installerad = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
export const iphone = /iPhone|iPad/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const stod = 'PushManager' in window && 'serviceWorker' in navigator && 'Notification' in window;

export function lage() {
  if (!NOTISER) return 'saknas';
  if (iphone && !installerad) return 'installera';
  if (!stod || !isSecureContext) return 'saknas';
  return { granted: 'pa', denied: 'nekad', default: 'av' }[Notification.permission];
}
async function prenumerera(test) {
  const reg = await navigator.serviceWorker.ready;
  const s = (await reg.pushManager.getSubscription()) || (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: NYCKEL }));
  const { endpoint, keys } = s.toJSON();
  const n = await anslut();
  if (test) await n.taBortPush(); // en adress som läggs in på nytt får en testnotis
  await n.sparaPush({ endpoint, p256dh: keys.p256dh, auth: keys.auth });
}
// Körs när man går in i ett rum: är notiser redan godkända behövs inget tryck.
export const fornya = () => { if (lage() === 'pa') prenumerera().catch(() => {}); };
export const stada = async () => { if (stod && isSecureContext) (await (await navigator.serviceWorker.getRegistration())?.getNotifications?.())?.forEach((n) => n.close()); };

const klocka = '<svg aria-hidden="true"><use href="#i-klocka"/></svg>';
export function ritaVal(ruta) {
  const l = lage(), knapp = l !== 'nekad' && l !== 'saknas', rad = document.createElement(knapp ? 'button' : 'p');
  rad.className = knapp ? 'knapp bred notisknapp' : 'info notisrad';
  const skriv = (text) => { rad.innerHTML = klocka; rad.append(text); };
  skriv({ saknas: '', nekad: 'Notiser är avstängda. Du slår på dem i mobilens inställningar.', pa: 'Skicka en testnotis' }[l] ?? 'Få notis när det är min tur');
  if (l === 'installera') rad.dataset.ark = 'hem'; // visar hur man lägger spelet på hemskärmen
  if (l === 'av') rad.onclick = async () => {
    rad.disabled = true;
    try { if ((await Notification.requestPermission()) === 'granted') await prenumerera(); ritaVal(ruta); }
    catch { rad.disabled = false; skriv('Det gick inte, försök igen'); }
  };
  if (l === 'pa') rad.onclick = async () => {
    rad.disabled = true;
    try { await prenumerera(true); skriv('Kommer om 5 sekunder, lås mobilen'); } catch { skriv('Det gick inte, försök igen'); }
    setTimeout(() => { if (rad.isConnected) ritaVal(ruta); }, 9000);
  };
  ruta.replaceChildren(rad); ruta.hidden = l === 'saknas';
}
