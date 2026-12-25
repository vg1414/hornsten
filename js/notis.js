// Notis när det är din tur. Mobilen lämnar sin notisadress i databasen, och ett litet
// program på en egen server (tjanst/hornsten-notis.js) skickar notisen.
import { anslut, NOTISER } from './nat.js';
const NYCKEL = 'BBrfhH9l8-708TVmP7t1QsCO6PiKSsM4EtG0W_D3g2_csS5-wNU_8MYcDhQ64qVcJetI6BFcpgKUU4uLNObSEOQ';
const installerad = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
const iphone = /iPhone|iPad/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const stod = 'PushManager' in window && 'serviceWorker' in navigator && 'Notification' in window;

export function lage() {
  if (!NOTISER) return 'saknas';
  if (iphone && !installerad) return 'installera';
  if (!stod || !isSecureContext) return 'saknas';
  return { granted: 'pa', denied: 'nekad', default: 'av' }[Notification.permission];
}
async function prenumerera() {
  const reg = await navigator.serviceWorker.ready;
  const s = (await reg.pushManager.getSubscription()) || (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: NYCKEL }));
  const { endpoint, keys } = s.toJSON();
  await (await anslut()).sparaPush({ endpoint, p256dh: keys.p256dh, auth: keys.auth });
}
// Körs när man går in i ett rum: är notiser redan godkända behövs inget tryck.
export const fornya = () => { if (lage() === 'pa') prenumerera().catch(() => {}); };
export const stada = async () => { if (stod && isSecureContext) (await (await navigator.serviceWorker.getRegistration())?.getNotifications?.())?.forEach((n) => n.close()); };

export function ritaVal(ruta) {
  const l = lage(), rad = document.createElement(l === 'av' ? 'button' : 'p');
  rad.className = l === 'av' ? 'knapp bred' : 'info';
  rad.textContent = {
    installera: 'Vill du få notis när det är din tur? Tryck på Dela i Safari, välj Lägg till på hemskärmen och gå med från appen i stället.',
    saknas: '', nekad: 'Notiser är avstängda. Du slår på dem i mobilens inställningar.', pa: 'Du får en notis när det är din tur.', av: 'Få notis när det är min tur',
  }[l];
  if (l === 'av') rad.onclick = async () => {
    rad.disabled = true;
    try { if ((await Notification.requestPermission()) === 'granted') await prenumerera(); ritaVal(ruta); }
    catch { ritaVal(ruta); ruta.firstChild.textContent = 'Notiserna kunde inte slås på. Försök igen senare.'; }
  };
  ruta.replaceChildren(rad); ruta.hidden = l === 'saknas';
}
