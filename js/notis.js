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
  if (Notification.permission === 'granted') return localStorage.getItem('hs-notiser') === 'av' ? 'av' : 'pa';
  return Notification.permission === 'denied' ? 'nekad' : 'av';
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

const klocka = '<svg aria-hidden="true"><use href="#i-klocka"/></svg>';
async function stangAv() {
  await (await anslut()).taBortPush();
  localStorage.setItem('hs-notiser', 'av');
  await (await (await navigator.serviceWorker.ready).pushManager.getSubscription())?.unsubscribe();
}

async function slaPa() {
  if ((await Notification.requestPermission()) !== 'granted') return false;
  await prenumerera(); localStorage.removeItem('hs-notiser');
  return true;
}

// En rad med strömbrytare, likadan i alla lägen så att inget hoppar när man slår om.
export function ritaVal(ruta) {
  ruta.hidden = lage() === 'saknas';
  const rad = document.createElement('button'), text = document.createElement('span'), reglage = document.createElement('i');
  rad.className = 'notisrad'; rad.setAttribute('role', 'switch'); rad.innerHTML = klocka; rad.append(text, reglage);
  const visa = (tillfallig) => {
    const l = lage();
    rad.setAttribute('aria-checked', l === 'pa'); rad.disabled = l === 'nekad';
    text.textContent = tillfallig || (l === 'nekad' ? 'Notiser är blockerade i mobilens inställningar' : 'Notis när det är min tur');
    if (l === 'installera') rad.dataset.ark = 'hem'; // visar hur man lägger spelet på hemskärmen
    if (tillfallig) setTimeout(() => { if (text.textContent === tillfallig) visa(); }, 7000);
  };
  rad.onclick = async () => {
    const l = lage();
    if (l === 'installera') return;
    rad.disabled = true;
    try {
      if (l === 'pa') { await stangAv(); visa(); } else visa((await slaPa()) && 'Testnotis om 5 sekunder, lås mobilen');
    } catch { visa('Det gick inte, försök igen'); }
  };
  visa(); ruta.replaceChildren(rad);
}
