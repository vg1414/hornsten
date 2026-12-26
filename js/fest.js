// Det lite festligare: när en färg låses in, när bonusarna delas ut och när partiet är slut.
// Allt läggs i kö så att det spelas upp ett i taget. Inget av det hindrar den som vill fortsätta spela.
import { $, el } from './bas.js';
import { ritaBit } from './glas.js';
import { scen, slackEffekter, splitter } from './effekter.js';

export const GULD = '#ffd76a';
let ko = [], timer = null, turVisas = false;
// En post är en funktion som startar något och svarar hur många ms den tar (0 = hoppa över).
export function iKo(...poster) { ko.push(...poster); if (!timer) nasta(); }
// Vems tur det är: ersätter förra turens text direkt, men väntar på det som är festligt.
export function visaTur(post) {
  if (turVisas) { clearTimeout(timer); timer = null; }
  iKo(() => { const ms = post(); turVisas = !!ms; return ms; });
}
function nasta() {
  timer = null; turVisas = false;
  while (ko.length) { const ms = ko.shift()(); if (ms) { timer = setTimeout(nasta, ms); return; } }
}
export function avbrytFest() { ko = []; clearTimeout(timer); timer = null; turVisas = false; slackEffekter(); $('banderoll').className = ''; }

export function banderoll(rubrik, liten, farg, klass = '', ms = 1150) {
  const b = $('banderoll');
  b.replaceChildren(rubrik); if (liten) b.append(el('small', '', liten));
  b.style.setProperty('--c', farg); b.style.setProperty('--ms', ms + 'ms');
  b.className = klass; void b.offsetWidth; b.classList.add('syns');
  return ms;
}

// plan = { x, y, r }: brädets övre vänstra ruta på skärmen och rutans storlek.
export function frost(plan, celler, [hx, hy]) { // iskristaller växer ut från färgens hörn
  const langst = Math.max(...celler.map(([x, y]) => Math.hypot(x - hx, y - hy)), 1);
  scen(2100, (ctx, t) => {
    const b = $('brade').getBoundingClientRect(), h2 = $('banderoll').offsetHeight; // frosten går bakom texten
    ctx.beginPath(); ctx.rect(0, 0, innerWidth, innerHeight); ctx.rect(b.left, b.top + (b.height - h2) / 2, b.width, h2); ctx.clip('evenodd');
    for (const [x, y] of celler) {
      const d = Math.hypot(x - hx, y - hy) / langst * 620, a = Math.min(1, Math.max(0, (t - d) / 160)) * Math.min(1, Math.max(0, (2100 - t) / 420)); if (!a) continue;
      const cx = plan.x + (x + 0.5) * plan.r, cy = plan.y + (y + 0.5) * plan.r, h = plan.r * (0.36 + 0.13 * a);
      ctx.globalAlpha = a * 0.74; ctx.fillStyle = '#d9e9fb'; ctx.beginPath(); ctx.roundRect(cx - h, cy - h, h * 2, h * 2, plan.r * 0.18); ctx.fill();
      ctx.globalAlpha = a; ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(1, plan.r * 0.06); ctx.beginPath();
      for (let i = 0; i < 3; i++) { const v = i * Math.PI / 3 + (x * 7 + y * 3) % 5, l = h * 0.8 * a; ctx.moveTo(cx - Math.cos(v) * l, cy - Math.sin(v) * l); ctx.lineTo(cx + Math.cos(v) * l, cy + Math.sin(v) * l); }
      ctx.stroke();
    }
  });
}
export function guldglans(plan, former, farg) { // varje bit i färgen blixtrar till i den ordning de lades
  former.forEach((celler, i) => {
    const x = plan.x + (celler.reduce((s, c) => s + c[0], 0) / celler.length + 0.5) * plan.r, y = plan.y + (celler.reduce((s, c) => s + c[1], 0) / celler.length + 0.5) * plan.r;
    setTimeout(() => splitter(x, y, farg, 9), i * 38);
  });
  scen(1300, (ctx, t) => {
    former.forEach((celler, i) => {
      const a = Math.max(0, 1 - Math.abs(t - 150 - i * 38) / 260); if (!a) return;
      ctx.globalAlpha = a * 0.8; ctx.fillStyle = GULD;
      for (const [x, y] of celler) { ctx.beginPath(); ctx.roundRect(plan.x + (x + 0.06) * plan.r, plan.y + (y + 0.06) * plan.r, plan.r * 0.88, plan.r * 0.88, plan.r * 0.2); ctx.fill(); }
    });
  });
}
export function ras(plan, bitar) { // bitarna skakar till, lossnar och faller av brädet, de nedersta först
  const lost = bitar.map(({ celler, farg }) => {
    const xs = celler.map((c) => c[0]), ys = celler.map((c) => c[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), b = Math.max(...xs) - x0 + 1, h = Math.max(...ys) - y0 + 1, m = plan.r * 0.5, s = Math.min(3, devicePixelRatio || 1);
    const bild = document.createElement('canvas'); bild.width = (b * plan.r + 2 * m) * s; bild.height = (h * plan.r + 2 * m) * s;
    const k = bild.getContext('2d'); k.scale(s, s); k.translate(m, m); ritaBit(k, celler.map(([x, y]) => [x - x0, y - y0]), plan.r, farg);
    return { bild, w: bild.width / s, h: bild.height / s, x: plan.x + (x0 + b / 2) * plan.r, y: plan.y + (y0 + h / 2) * plan.r, vanta: 260 + (1 - y0 / 20) * 520 + Math.random() * 200, vx: (Math.random() - 0.5) * 150, snurr: (Math.random() - 0.5) * 5 };
  });
  scen(2300, (ctx, t) => {
    for (const q of lost) {
      const f = Math.max(0, t - q.vanta) / 1000, skak = f ? 0 : Math.sin(t / 17 + q.x) * Math.min(1, t / 260) * 1.6, y = q.y + 1050 * f * f - 90 * f; if (y > innerHeight + 80) continue;
      ctx.save(); ctx.translate(q.x + q.vx * f + skak, y); ctx.rotate(q.snurr * f); ctx.drawImage(q.bild, -q.w / 2, -q.h / 2, q.w, q.h); ctx.restore();
    }
  });
}
