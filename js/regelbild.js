// De små rörliga bilderna i reglerna. Varje scen ritar sig själv från tiden t (sekunder) och börjar om efter SLINGA sekunder.
import { FARG, duk, ritaBit } from './glas.js';
import { stilla } from './effekter.js';

const SLINGA = 4, R = 15, B = 96, H = 81;
const mellan = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a))), mjuk = (t) => t * t * (3 - 2 * t);
const rutnat = (x) => { for (let j = 0; j < 5; j++) for (let i = 0; i < 6; i++) { x.fillStyle = '#1b1c20'; x.beginPath(); x.roundRect(i * R + 0.8, j * R + 0.8, R - 1.6, R - 1.6, 3); x.fill(); } };
const mitten = (c) => [0, 1].map((i) => (Math.min(...c.map((q) => q[i])) + Math.max(...c.map((q) => q[i])) + 1) / 2 * R);
function bit(x, celler, farg, { a = 1, dx = 0, dy = 0, skala = 1, vink = 0, speg = 1, lage, ljus } = {}) {
  if (a <= 0) return; const [mx, my] = mitten(celler);
  x.save(); x.globalAlpha = a; x.translate(mx + dx, my + dy); x.scale(skala * (Math.abs(speg) < 0.04 ? 0.04 : speg), skala); x.rotate(vink); x.translate(-mx, -my); ritaBit(x, celler, R, farg, { lage, ljus }); x.restore();
}
const landar = (t, fran) => { const e = mellan(t, fran, fran + 0.45); return { a: mellan(t, fran, fran + 0.2), skala: 1 + 0.6 * (1 - e) ** 2 - 0.08 * Math.sin(Math.PI * e), ljus: 0.5 * (1 - e) }; };
function blixt(x, px, py, t) { // punkten där två hörn möts
  if (t <= 0 || t >= 1) return; const l = 13 * Math.sin(Math.PI * t); x.fillStyle = '#fff'; x.beginPath();
  for (let i = 0; i < 8; i++) { const v = i * Math.PI / 4 + t, q = i % 2 ? l * 0.12 : l; x.lineTo(px + Math.cos(v) * q, py + Math.sin(v) * q); } x.fill();
}
function finger(x, px, py, styrka) { // ett fingertryck
  if (styrka <= 0) return; x.strokeStyle = `rgba(255,255,255,${0.75 * styrka})`; x.fillStyle = `rgba(255,255,255,${0.22 * styrka})`; x.lineWidth = 1.5; x.beginPath(); x.arc(px, py, 8 + 3 * (1 - styrka), 0, 7); x.fill(); x.stroke();
}
function siffra(x, text, px, py, storlek, fyll, skala = 1) { x.save(); x.translate(px, py); x.scale(skala, skala); x.font = `700 ${storlek}px system-ui, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = fyll; x.fillText(text, 0, 1); x.restore(); }

const FORSTA = [[0, 1], [1, 1], [1, 2]];
const SCENER = { // still: bilden för den som har valt bort rörelser
  start: { still: 2, rita(x, t) {
    rutnat(x); x.strokeStyle = `rgba(${FARG[0].bas},${0.6 + 0.4 * Math.sin(t * 6)})`; x.lineWidth = 1.6; x.beginPath(); x.roundRect(3, 3, R - 6, R - 6, 3); x.stroke();
    bit(x, [[0, 0], [1, 0], [1, 1], [2, 1]], 0, landar(t, 1));
  } },
  horn: { still: 2, rita(x, t) {
    rutnat(x); bit(x, FORSTA, 3); const v = 0.5 + 0.5 * Math.sin(t * 7); if (t < 1.1) { x.fillStyle = `rgba(${FARG[3].bas},${0.4 + 0.5 * v})`; x.beginPath(); x.arc(2.5 * R, 3.5 * R, 3 + 1.5 * v, 0, 7); x.fill(); }
    bit(x, [[2, 3], [3, 3], [4, 3], [3, 4]], 3, landar(t, 1.1)); blixt(x, 2 * R, 3 * R, mellan(t, 1.35, 2));
  } },
  kant: { still: 1.4, rita(x, t) { // biten kommer in, tar emot, skakar och åker ut igen
    rutnat(x); bit(x, FORSTA, 2); const inn = mjuk(mellan(t, 0.3, 0.9)), ut = mjuk(mellan(t, 2.3, 2.9)), nej = t > 0.9 && t < 2.3;
    bit(x, [[2, 1], [2, 2], [3, 2]], 2, { a: Math.min(inn, 1 - ut), dx: 42 * (1 - inn + ut) + (nej ? 3 * Math.sin(t * 38) * (1 - mellan(t, 0.9, 1.4)) : 0), lage: nej || ut > 0 ? 'nej' : 'lagd' });
  } },
  vrid: { still: 0.2, rita(x, t) { // ett tryck, och sedan hålla inne
    rutnat(x); const celler = [[1, 1], [1, 2], [1, 3], [2, 3], [3, 3]], v = mjuk(mellan(t, 0.65, 1)), s = mjuk(mellan(t, 2.5, 2.85)), [mx, my] = mitten(celler);
    x.save(); x.translate(mx, my); x.scale(Math.cos(Math.PI * s) || 0.04, 1); x.rotate(v * Math.PI / 2); x.translate(-mx, -my); ritaBit(x, celler, R, 1, { lage: 'lyft' }); x.restore();
    if (!stilla) finger(x, mx, my, Math.max(mellan(t, 0.4, 0.55) - mellan(t, 0.65, 0.85), mellan(t, 1.9, 2.1) - mellan(t, 2.75, 2.95)));
  } },
  tur: { still: 1.7, rita(x, t) { // turen går runt och hoppar över den som inte kan lägga
    const ordning = [0, 1, 3], nu = ordning[Math.floor(t / SLINGA * 6) % 3], takt = (t / SLINGA * 6) % 1;
    [[0, 0], [1, 0], [1, 1], [0, 1]].forEach(([i, j], f) => {
      const px = 28 + i * 40, py = 20 + j * 40, z = f === nu && !stilla ? 1 + 0.16 * Math.sin(Math.PI * Math.min(1, takt * 1.6)) : 1;
      x.save(); x.globalAlpha = f === nu ? 1 : f === 2 ? 0.3 : 0.55; x.translate(px, py); x.scale(z, z); x.translate(-R, -R); ritaBit(x, [[0, 0]], R * 2, f, { lage: f === 2 ? 'nej' : f === nu ? 'lyft' : 'lagd' }); x.restore();
    });
  } },
  poang: { still: 1.3, rita(x, t) { // rutorna räknas, sedan bonusen
    const celler = [[1, 0], [2, 0], [3, 0], [4, 0], [2, 1]], n = Math.min(5, Math.floor(mellan(t, 0.2, 1.2) * 5.99)), bort = mellan(t, 1.9, 2.15);
    if (bort < 1) { bit(x, celler, 2, { a: 1 - bort }); x.save(); x.globalAlpha = 1 - bort; celler.slice(0, n).forEach(([i, j]) => { x.fillStyle = 'rgba(255,255,255,.42)'; x.beginPath(); x.roundRect(i * R + 3, j * R + 3, R - 6, R - 6, 3); x.fill(); }); siffra(x, n ? '−' + n : '0', 45, 54, 25, '#f1efea'); x.restore(); }
    for (const [text, fran, py] of [['+15', 2.15, 21], ['+5', 2.65, 55]]) { const e = mellan(t, fran, fran + 0.35); if (e > 0) { x.save(); x.shadowColor = 'rgba(255,205,80,.7)'; x.shadowBlur = 14; siffra(x, text, 45, py, 28, '#ffd76a', 1 + 0.35 * Math.sin(Math.PI * e) - (1 - e) * 0.6); x.restore(); } }
  } },
};
function startaRegelbilder(rot) {
  const bilder = [...rot.querySelectorAll('canvas[data-scen]')].map((c) => { c.style.width = B + 'px'; c.style.height = H + 'px'; const x = duk(c, B, H); x.translate(3, 3); return { c, x, ...SCENER[c.dataset.scen] }; });
  const rita = (b, t) => { b.x.clearRect(-3, -3, B, H); b.x.save(); b.x.globalAlpha = stilla ? 1 : mellan(t, 0, 0.2) * (1 - mellan(t, SLINGA - 0.25, SLINGA)); b.rita(b.x, t); b.x.restore(); };
  if (stilla) { for (const b of bilder) rita(b, b.still); return; }
  const t0 = performance.now(); let forra = 0;
  requestAnimationFrame(function steg(nu) {
    if (!bilder[0]?.c.isConnected || !bilder[0].c.offsetParent) return; // rutan är stängd
    if (nu - forra > 30) { forra = nu; bilder.forEach((b, i) => { const r = b.c.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight) rita(b, Math.max(0, (nu - t0) / 1000 + i * 0.35) % SLINGA); }); } // lite förskjutna, bara de som syns
    requestAnimationFrame(steg);
  });
}

export { startaRegelbilder };
