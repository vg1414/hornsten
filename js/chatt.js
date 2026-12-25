// Chatten i ett parti.
import { $, el } from './bas.js';
import { notis } from './skal.js';
import { kod, rum, uid } from './rum.js';
import { andraRum } from './partilista.js';
import { anslut } from './nat.js';

// chatt: de 50 senaste [{ id, uid, text, tid }]. Vad man har läst sparas i rummet, så att det gäller på alla ens enheter.
let chatt = [], chattKand = null;
const chattOppen = () => !$('ark').hidden && !!$('chattLista');
const olasta = () => chatt.filter((m) => m.uid !== uid && m.tid > (rum?.last?.[uid] || 0));
const namnPa = (id) => rum?.spelare?.[id]?.namn || 'Spelare';
function nollstallChatt() { chatt = []; chattKand = null; }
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

export { chattOppen, nollstallChatt, nyChatt, oppnaChatt, ritaPrick };
