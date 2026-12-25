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
const element = (tagg, klass, text, ikon) => {
  const e = document.createElement(tagg); e.className = klass;
  if (ikon) e.innerHTML = klocka;
  e.append(text); return e;
};
async function stangAv() {
  await (await anslut()).taBortPush();
  localStorage.setItem('hs-notiser', 'av');
  await (await (await navigator.serviceWorker.ready).pushManager.getSubscription())?.unsubscribe();
}

export function ritaVal(ruta) {
  const l = lage(), igen = () => ritaVal(ruta);
  ruta.hidden = l === 'saknas';
  if (l === 'nekad') ruta.replaceChildren(element('p', 'info notisrad', 'Notiser är avstängda. Du slår på dem i mobilens inställningar.', true));
  if (l === 'pa') { // diskret rad när det väl är på
    const rad = element('p', 'info notisrad', 'Notiser är på', true), av = element('button', 'notisav', 'Stäng av');
    av.onclick = async () => { av.disabled = true; try { await stangAv(); igen(); } catch { av.disabled = false; av.textContent = 'Försök igen'; } };
    rad.append(av); ruta.replaceChildren(rad);
  }
  if (l !== 'av' && l !== 'installera') return;
  const knapp = element('button', 'knapp bred notisknapp', 'Få notis när det är min tur', true);
  ruta.replaceChildren(knapp);
  if (l === 'installera') { knapp.dataset.ark = 'hem'; return; } // visar hur man lägger spelet på hemskärmen
  knapp.onclick = async () => {
    knapp.disabled = true;
    try {
      if ((await Notification.requestPermission()) !== 'granted') return igen();
      await prenumerera(); localStorage.removeItem('hs-notiser');
      ruta.replaceChildren(element('p', 'info notisrad', 'En testnotis kommer om 5 sekunder, lås mobilen', true));
      setTimeout(igen, 8000);
    } catch { knapp.disabled = false; knapp.lastChild.textContent = 'Det gick inte, försök igen'; }
  };
}
