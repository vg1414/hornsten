// Det lite festligare: när en färg låses in, när bonusarna delas ut och när partiet är slut.
// Allt läggs i kö så att det spelas upp ett i taget. Inget av det hindrar den som vill fortsätta spela.
import { $, el } from './bas.js';
import { bitKant, ritaBit } from './glas.js';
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
export function avbrytFest() { ko = []; clearTimeout(timer); timer = null; turVisas = false; slackEffekter(); document.querySelectorAll('.isen').forEach((c) => c.remove()); $('banderoll').className = ''; }

export function banderoll(rubrik, liten, farg, klass = '', ms = 1150) {
  const b = $('banderoll');
  b.replaceChildren(rubrik); if (liten) b.append(el('small', '', liten));
  b.style.setProperty('--c', farg); b.style.setProperty('--ms', ms + 'ms');
  b.className = klass; void b.offsetWidth; b.classList.add('syns');
  return ms;
}

// plan = { x, y, r }: brädets övre vänstra ruta på skärmen och rutans storlek.
// En isfjäder: en krökt stam med tätt ställda sidogrenar i 60 grader, kortare mot spetsen.
// Strecken samlas i tre banor efter tjocklek, så att ett helt lager ritas med tre drag.
function fjader(banor, x, y, v, langd, b, niva = 0) {
  const steg = Math.max(4, Math.round(langd / (b * (niva ? 4 : 3)))), krok = (Math.random() - 0.5) * 0.5 / steg, bana = banor[niva];
  bana.moveTo(x, y);
  for (let i = 1; i <= steg; i++) {
    x += Math.cos(v) * langd / steg; y += Math.sin(v) * langd / steg; bana.lineTo(x, y); v += krok;
    if (niva < 2) for (const s of [-1, 1]) if (Math.random() < 0.9) { const g = langd * (niva ? 0.3 : 0.36) * (1 - i / (steg + 1)) * (0.6 + Math.random() * 0.6); if (g > b * 2) fjader(banor, x, y, v + s * (1.02 + Math.random() * 0.1), g, b * 0.62, niva + 1); bana.moveTo(x, y); }
  }
}
// Biten sedd genom frost: färgen dör ut mot kallt isblått, rimfrosten är tätast vid kanten och isfjädrar växer in över glaset.
function frusen(k, celler, r, farg) {
  const kant = bitKant(celler, r), har = new Set(celler.map(String)), slump = (a, b) => a + Math.random() * (b - a);
  const xs = celler.map((c) => c[0]), ys = celler.map((c) => c[1]), x0 = Math.min(...xs) * r, y0 = Math.min(...ys) * r, b = (Math.max(...xs) + 1) * r - x0, h = (Math.max(...ys) + 1) * r - y0;
  const ytor = celler.flatMap(([x, y]) => [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => !har.has(`${x + dx},${y + dy}`)).map(([dx, dy]) => [x, y, dx, dy]));
  ritaBit(k, celler, r, farg);
  k.save(); k.clip(kant);
  k.globalCompositeOperation = 'saturation'; k.fillStyle = 'rgba(128,128,128,.86)'; k.fillRect(x0, y0, b, h); // färgen fryser bort
  k.globalCompositeOperation = 'multiply'; k.fillStyle = '#a9cdf0'; k.fillRect(x0, y0, b, h);
  k.globalCompositeOperation = 'screen'; const g = k.createLinearGradient(x0, y0, x0 + b, y0 + h); g.addColorStop(0, '#5f86ad'); g.addColorStop(0.45, '#2b4a6b'); g.addColorStop(1, '#4d7398'); k.fillStyle = g; k.fillRect(x0, y0, b, h);
  k.globalCompositeOperation = 'source-over'; k.lineCap = 'round';
  for (const [antal, a, tjock, langd] of [[3, 0.3, 0.022, 0.95], [1, 0.72, 0.04, 1.35]]) { // ett tätt fint lager bakom, några tydliga framför
    const banor = [new Path2D(), new Path2D(), new Path2D()];
    for (const [x, y, dx, dy] of ytor) for (let i = 0; i < antal; i++) {
      if (antal === 1 && Math.random() < 0.35) continue;
      const s = (i + Math.random()) / antal, px = (x + (dx ? (dx + 1) / 2 : s)) * r, py = (y + (dy ? (dy + 1) / 2 : s)) * r;
      fjader(banor, px, py, Math.atan2(-dy, -dx) + slump(-0.8, 0.8), r * langd * slump(0.55, 1.05), r * tjock);
    }
    banor.forEach((bana, i) => { k.strokeStyle = `rgba(236,247,255,${a * [1, 0.8, 0.6][i]})`; k.lineWidth = r * tjock * [0.85, 0.55, 0.38][i]; k.stroke(bana); });
  }
  for (let i = 0; i < celler.length * 22; i++) { const [x, y] = celler[Math.floor(Math.random() * celler.length)]; k.fillStyle = `rgba(255,255,255,${slump(0.15, 0.6)})`; k.beginPath(); k.arc((x + Math.random()) * r, (y + Math.random()) * r, r * slump(0.006, 0.02), 0, 7); k.fill(); }
  for (let i = 1; i <= 9; i++) { k.strokeStyle = `rgba(241,249,255,${0.03 + i * 0.011})`; k.lineWidth = r * 0.72 * (1 - i / 10); k.stroke(kant); } // mjuk övergång, tätast ytterst
  k.restore();
}
export function frost(plan, former, [hx, hy], farg) { // kylan kryper ut från färgens hörn
  const s = Math.min(3, devicePixelRatio || 1), n = Math.max(...former.flat(2), hx, hy) + 1, sida = n * plan.r, ny = () => { const c = document.createElement('canvas'); c.width = c.height = Math.ceil(sida * s); const k = c.getContext('2d'); k.scale(s, s); return [c, k]; };
  const [is, k] = ny(), [lager, l] = ny();
  const cx = (hx + 0.5) * plan.r, cy = (hy + 0.5) * plan.r, langst = Math.max(...former.flat().map(([x, y]) => Math.hypot(x - hx, y - hy))) * plan.r + plan.r * 2;
  // Bitarna fryses en och en strax innan kylan når dem, så att inget hackar.
  const vantar = former.map((c) => ({ c, d: Math.min(...c.map(([x, y]) => Math.hypot(x - hx, y - hy))) * plan.r })).sort((a, b) => a.d - b.d);
  const glitter = former.flat().filter(() => Math.random() < 0.3).map(([x, y]) => ({ x: (x + 0.2 + Math.random() * 0.6) * plan.r, y: (y + 0.2 + Math.random() * 0.6) * plan.r, t: 700 + Math.random() * 1100 }));
  const duken = el('canvas', 'isen'), bredd = $('brade').clientWidth, isen = duken.getContext('2d'); duken.width = duken.height = Math.ceil(bredd * s); isen.scale(s, s); isen.translate(4, 4);
  $('banderoll').before(duken); setTimeout(() => duken.remove(), 2600);
  scen(2500, (ctx, t) => {
    ctx = isen; ctx.clearRect(-4, -4, bredd, bredd); // ritas på brädet, under textrutan
    const fram = 1 - (1 - Math.min(1, t / 1050)) ** 2, R = Math.max(1, fram * (langst + plan.r * 3)), mjuk = plan.r * 2.6;
    if (vantar.length && vantar[0].d < R + plan.r * 6) frusen(k, vantar.shift().c, plan.r, farg);
    l.globalCompositeOperation = 'source-over'; l.clearRect(0, 0, sida, sida); l.drawImage(is, 0, 0, sida, sida);
    const m = l.createRadialGradient(cx, cy, Math.max(0, R - mjuk), cx, cy, R); m.addColorStop(0, '#000'); m.addColorStop(1, 'transparent');
    l.globalCompositeOperation = 'destination-in'; l.fillStyle = m; l.fillRect(0, 0, sida, sida);
    ctx.globalAlpha = Math.min(1, (2500 - t) / 550); ctx.drawImage(lager, 0, 0, sida, sida);
    ctx.globalAlpha = 1; ctx.fillStyle = '#fff'; for (const q of glitter) { const a = 1 - Math.abs(t - q.t) / 260; if (a <= 0) continue; const h = plan.r * 0.34 * a; ctx.beginPath(); for (let i = 0; i < 8; i++) { const v = i * Math.PI / 4, d = i % 2 ? h * 0.12 : h; ctx.lineTo(q.x + Math.cos(v) * d, q.y + Math.sin(v) * d); } ctx.fill(); }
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
