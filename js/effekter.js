// Glassplitter och ljus ovanpå hela skärmen. Kör bara när något faktiskt rör sig.
import { FARG, duk } from './glas.js';
export const stilla = matchMedia('(prefers-reduced-motion: reduce)').matches;
const c = document.getElementById('effekter');
let bitar = [], scener = [], ctx = null, igang = false, forra = 0;
function steg(nu) {
  const dt = Math.min(0.04, (nu - forra) / 1000); forra = nu;
  ctx.clearRect(0, 0, innerWidth, innerHeight);
  bitar = bitar.filter((b) => (b.liv -= dt) > 0 && b.y < innerHeight + 30);
  for (const b of bitar) {
    b.vy += b.tyngd * dt; b.vx *= 1 - 1.1 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vrid += b.snurr * dt;
    ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.vrid); ctx.scale(1, 0.35 + 0.65 * Math.abs(Math.cos(b.vrid * 1.7)));
    ctx.globalAlpha = Math.min(1, b.liv * 2.2); ctx.fillStyle = `rgb(${FARG[b.farg].bas})`;
    ctx.beginPath(); ctx.roundRect(-b.r, -b.r, b.r * 2, b.r * 2, b.r * 0.45); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.moveTo(-b.r * 0.8, -b.r * 0.8); ctx.lineTo(b.r * 0.7, -b.r * 0.8); ctx.lineTo(-b.r * 0.8, b.r * 0.7); ctx.fill();
    ctx.restore();
  }
  scener = scener.filter((s) => { const t = nu - s.start; if (t > s.ms) return false; if (t >= 0) { ctx.save(); s.rita(ctx, t); ctx.restore(); } return true; });
  if (bitar.length || scener.length) requestAnimationFrame(steg); else { igang = false; c.hidden = true; }
}
function starta() {
  if (igang) return;
  igang = true; c.hidden = false; ctx = duk(c, innerWidth, innerHeight); forra = performance.now(); requestAnimationFrame(steg);
}
// Ritar något eget ovanpå allt en viss tid. rita(ctx, ms sedan start).
export function scen(ms, rita) { if (stilla) return; scener.push({ start: performance.now(), ms, rita }); starta(); }
export function slackEffekter() { bitar = []; scener = []; }
export function splitter(x, y, farg, antal = 14) {
  if (stilla) return;
  for (let i = 0; i < antal; i++) {
    const v = Math.random() * 6.28, f = 60 + Math.random() * 190;
    bitar.push({ x, y, vx: Math.cos(v) * f, vy: Math.sin(v) * f - 60, tyngd: 420, vrid: v, snurr: 8 * (Math.random() - 0.5), r: 1.5 + Math.random() * 2.6, liv: 0.45 + Math.random() * 0.45, farg });
  }
  starta();
}
export function segerregn(farger) {
  if (stilla) return;
  for (let i = 0; i < 130; i++) bitar.push({ x: Math.random() * innerWidth, y: -20 - Math.random() * innerHeight * 0.9, vx: (Math.random() - 0.5) * 90, vy: 120 + Math.random() * 130, tyngd: 60, vrid: Math.random() * 6, snurr: 5 * (Math.random() - 0.5), r: 3 + Math.random() * 5, liv: 4 + Math.random() * 2, farg: farger[i % farger.length] });
  starta();
}
