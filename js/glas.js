// Ritar bitarna som slipat glas. Varje bit blir en enda form med rundade hörn.
export const FARG = [
  { namn: 'Isblå', bas: [134, 182, 255], mork: [52, 96, 190] },
  { namn: 'Bärnsten', bas: [243, 176, 74], mork: [178, 96, 16] },
  { namn: 'Korall', bas: [244, 124, 107], mork: [172, 48, 52] },
  { namn: 'Turkos', bas: [63, 205, 178], mork: [10, 118, 112] },
];
const GRA = { bas: [150, 150, 152], mork: [84, 84, 88] };
const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

// Går runt formens ytterkant och ger hörnpunkterna i ordning, medsols.
function kontur(celler) {
  const har = new Set(celler.map(([x, y]) => x + ',' + y)), fran = new Map();
  const kant = (x, y, dx, dy) => fran.set(x + ',' + y, [x + dx, y + dy]);
  for (const [x, y] of celler) {
    if (!har.has(x + ',' + (y - 1))) kant(x, y, 1, 0);
    if (!har.has(x + 1 + ',' + y)) kant(x + 1, y, 0, 1);
    if (!har.has(x + ',' + (y + 1))) kant(x + 1, y + 1, -1, 0);
    if (!har.has(x - 1 + ',' + y)) kant(x, y + 1, 0, -1);
  }
  const start = [...fran.keys()][0], p = [];
  let k = start;
  do { p.push(k.split(',').map(Number)); k = fran.get(k).join(','); } while (k !== start);
  return p.filter((b, i) => {
    const a = p[(i + p.length - 1) % p.length], c = p[(i + 1) % p.length];
    return !((a[0] === b[0] && b[0] === c[0]) || (a[1] === b[1] && b[1] === c[1]));
  });
}

function vag(punkter, r, indrag, radie) {
  const n = punkter.length, q = punkter.map((b, i) => {
    const a = punkter[(i + n - 1) % n], c = punkter[(i + 1) % n];
    const i1 = [Math.sign(b[0] - a[0]), Math.sign(b[1] - a[1])], i2 = [Math.sign(c[0] - b[0]), Math.sign(c[1] - b[1])];
    return [b[0] * r + (-i1[1] - i2[1]) * indrag, b[1] * r + (i1[0] + i2[0]) * indrag];
  });
  const v = new Path2D(), s = q[0], e = q[n - 1];
  v.moveTo((s[0] + e[0]) / 2, (s[1] + e[1]) / 2);
  q.forEach((b, i) => { const c = q[(i + 1) % n]; v.arcTo(b[0], b[1], (b[0] + c[0]) / 2, (b[1] + c[1]) / 2, radie); });
  v.closePath();
  return v;
}

// celler = rutor, r = rutans storlek. lage: 'lagd' | 'lyft' | 'nej'
export function ritaBit(ctx, celler, r, farg, { lage = 'lagd', ljus = 0 } = {}) {
  const f = lage === 'nej' ? GRA : FARG[farg], punkter = kontur(celler);
  const yttre = vag(punkter, r, r * 0.045, r * 0.24), inre = vag(punkter, r, r * 0.13, r * 0.17);
  const xs = celler.map((c) => c[0]), ys = celler.map((c) => c[1]);
  const x0 = Math.min(...xs) * r, y0 = Math.min(...ys) * r, x1 = (Math.max(...xs) + 1) * r, y1 = (Math.max(...ys) + 1) * r;
  ctx.save();
  if (lage === 'nej') ctx.globalAlpha *= 0.72;

  ctx.save(); // skugga med lite färg, som ljus genom glas
  ctx.shadowColor = rgba(f.mork, 0.55); ctx.shadowBlur = r * 0.35 * ctx.getTransform().a; ctx.shadowOffsetY = r * 0.1 * ctx.getTransform().a;
  ctx.fillStyle = rgba(f.mork, 1); ctx.fill(yttre); ctx.restore();

  let g = ctx.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, rgba(f.bas, 0.98)); g.addColorStop(0.55, rgba(f.bas, 0.74)); g.addColorStop(1, rgba(f.bas, 0.9));
  ctx.fillStyle = g; ctx.fill(yttre);

  ctx.save(); ctx.clip(inre); // slipad ovansida: varje ruta bryter ljuset
  for (const [x, y] of celler) {
    const cx = x * r, cy = y * r;
    g = ctx.createLinearGradient(cx, cy, cx + r, cy + r);
    g.addColorStop(0, 'rgba(255,255,255,.30)'); g.addColorStop(0.48, 'rgba(255,255,255,.05)');
    g.addColorStop(0.52, rgba(f.mork, 0.10)); g.addColorStop(1, rgba(f.mork, 0.34));
    ctx.fillStyle = g; ctx.fillRect(cx, cy, r, r);
  }
  const har = new Set(celler.map(([x, y]) => x + ',' + y));
  ctx.lineWidth = Math.max(0.5, r * 0.035); ctx.strokeStyle = rgba(f.mork, 0.42); ctx.beginPath();
  for (const [x, y] of celler) {
    if (har.has(x + 1 + ',' + y)) { ctx.moveTo((x + 1) * r, y * r); ctx.lineTo((x + 1) * r, (y + 1) * r); }
    if (har.has(x + ',' + (y + 1))) { ctx.moveTo(x * r, (y + 1) * r); ctx.lineTo((x + 1) * r, (y + 1) * r); }
  }
  ctx.stroke(); ctx.restore();

  g = ctx.createLinearGradient(x0, y0, x0 + (x1 - x0) * 0.3, y1); // blank fasad kant
  g.addColorStop(0, 'rgba(255,255,255,.85)'); g.addColorStop(0.5, 'rgba(255,255,255,.16)'); g.addColorStop(1, rgba(f.mork, 0.75));
  ctx.strokeStyle = g; ctx.lineWidth = Math.max(0.6, r * 0.055); ctx.stroke(inre);
  if (ljus > 0) { ctx.fillStyle = `rgba(255,255,255,${ljus})`; ctx.fill(yttre); }
  if (lage === 'lyft') { ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = Math.max(1.2, r * 0.09); ctx.stroke(yttre); }
  if (lage === 'nej') { ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.setLineDash([r * 0.2, r * 0.18]); ctx.lineWidth = 1; ctx.stroke(yttre); }
  ctx.restore();
}

export function duk(canvas, b, h) {
  const s = Math.min(3, window.devicePixelRatio || 1);
  canvas.width = Math.round(b * s); canvas.height = Math.round(h * s);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(s, 0, 0, s, 0, 0);
  return ctx;
}

// Ett litet läge på ett bräde med 8 × 7 rutor som följer spelets regler: varje färg
// börjar i sitt hörn och bygger hörn mot hörn. Startsidan och ikonen använder det.
export const MOTIV = [
  [0, [[0, 0], [1, 0], [1, 1], [1, 2]]], [1, [[7, 0], [6, 0], [6, 1], [5, 1]]], [2, [[7, 6], [6, 6], [6, 5], [5, 5]]], [3, [[0, 6], [0, 5], [1, 5]]],
  [0, [[2, 3], [2, 4], [3, 4]]], [1, [[4, 2], [3, 2], [3, 1], [2, 1]]], [2, [[4, 4], [4, 3], [5, 3]]], [3, [[2, 6], [3, 6], [3, 5], [4, 5]]],
];
export function ritaMotiv(ctx, b, h, tid = 1) {
  const r = Math.min(b / 8.4, h / 7.4);
  ctx.translate((b - 8 * r) / 2, (h - 7 * r) / 2);
  MOTIV.forEach(([f, c], i) => {
    const t = Math.min(1, Math.max(0, tid * 2.1 - i * 0.155)), e = 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2; // liten studs
    if (t === 0) return;
    ctx.save(); ctx.globalAlpha = Math.min(1, t * 3); ctx.translate(0, (1 - e) * -r * 3); ritaBit(ctx, c, r, f, { ljus: 0.5 * (1 - t) }); ctx.restore();
  });
}

// Ikonen: fyra bitar i en snurra. Varje färg möter sig själv hörn mot hörn i mitten.
export function ritaMarke(ctx, s) {
  const r = s / 4, bit = [[0, 0], [1, 0], [1, 1]];
  for (let i = 0; i < 4; i++) { ritaBit(ctx, bit.map(([x, y]) => { for (let k = 0; k < i; k++) [x, y] = [3 - y, x]; return [x, y]; }), r, i % 2); }
  const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, r * 0.95);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.16, 'rgba(255,250,235,.75)'); g.addColorStop(1, 'rgba(255,240,210,0)');
  ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = g; ctx.fillRect(0, 0, s, s); ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = 'rgba(255,255,255,.95)'; ctx.beginPath(); // stjärnglimt
  for (let i = 0; i < 8; i++) { const v = i * Math.PI / 4, l = i % 2 ? r * 0.07 : r * 0.62; ctx.lineTo(s / 2 + Math.cos(v) * l, s / 2 + Math.sin(v) * l); }
  ctx.fill();
}
