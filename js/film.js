// Regelfilmen. Ingen videofil: varje bild räknas ut ur en enda tidpunkt T, så att man kan
// pausa, hoppa och backa fritt. Allt som visas kommer från ett och samma riktiga parti.
import { FARG, ritaBit, duk } from './glas.js';
import * as R from './regler.js';

export const PARTI = (
  '17,0,0,0 17,1,17,0 10,3,18,16 19,2,0,17 10,0,3,3 15,1,14,3 11,2,14,14 15,1,3,16 13,7,4,5 12,5,12,5 16,3,11,12 17,3,6,13 16,3,6,7 13,7,10,9 13,0,12,10 ' +
  '10,0,6,11 14,2,9,7 11,4,8,6 17,0,8,14 11,1,4,7 11,2,12,8 14,0,10,3 15,1,15,11 12,5,6,3 12,3,3,8 18,5,15,6 19,5,6,16 20,0,1,6 19,1,16,9 20,0,12,0 ' +
  '9,0,2,19 16,0,2,14 20,0,1,11 10,0,8,0 18,4,10,17 13,7,1,3 9,1,18,4 19,6,5,0 6,1,18,13 8,0,8,1 15,0,4,13 9,1,19,3 12,2,13,17 14,3,0,11 5,4,10,5 6,0,2,0 ' +
  '0,0,16,19 3,3,0,8 18,1,13,2 5,1,18,9 6,2,3,1 6,2,10,1 8,4,8,12 7,0,7,7 8,0,6,15 1,1,16,0 1,0,4,4 3,3,9,16 0,0,8,3 0,0,0,16 7,0,11,15 1,0,13,17 4,1,0,2 ' +
  '2,1,1,14 0,0,2,17'
).split(' ').map(R.textTillDrag);
// Scen 5: samma bit som drag 12, två rutor för högt. Då ligger den kant mot kant.
export const NEJ = { nr: 12, drag: { ...PARTI[12], y: PARTI[12].y - 2 } };
const PRESS = 19, SMIT = 23, STOPP = 50; // turkos trycker sig intill blå, smiter förbi, korall står över

export const SCENER = [
  { langd: 6, still: 5.8, text: 'Få plats med så många av dina bitar som möjligt.' },
  { langd: 4.6, still: 2.45, text: 'Din första bit ska täcka färgens eget hörn.' },
  { langd: 4.2, still: 3.9, text: 'Är ni två spelare har ni två färger var.' },
  { langd: 6, still: 5.4, text: 'Varje ny bit ska snudda en egen, hörn mot hörn.' },
  { langd: 6.2, still: 2.3, text: 'Egna bitar får aldrig ligga kant mot kant.' },
  { langd: 6.7, still: 6.1, text: 'Andras bitar får du ligga intill och smita förbi.' },
  { langd: 8.2, still: 3.75, text: 'Kan du lägga måste du göra det, annars står du över.' },
  { langd: 8.4, still: 8.4, text: 'Rutor du har kvar ger minus. Högst poäng vinner.' },
];
let summa = 0;
for (const s of SCENER) { s.start = summa; summa += s.langd; }
export const LANGD = summa;
const [S1, S2, S3, S4, S5, S6, S7, S8] = SCENER.map((s) => s.start);

// ---------- Tid och rörelse ----------
const klam = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const del = (t, fran, langd) => klam((t - fran) / langd);
const mjuk = (p) => p * p * p * (p * (p * 6 - 15) + 10);
const ut = (p) => 1 - (1 - p) ** 4;
const mix = (a, b, p) => a + (b - a) * p;
const fram = (t, a, b, inn = 0.35, utt = 0.35) => mjuk(del(t, a, inn)) * (1 - mjuk(del(t, b, utt))); // tonar in vid a och ut vid b
const slump = (n) => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };

// ---------- Partiet, uppspelat genom regelmotorn ----------
const mitten = (c) => [0, 1].map((k) => (Math.min(...c.map((q) => q[k])) + Math.max(...c.map((q) => q[k])) + 1) / 2);
function byggParti() {
  const spel = R.nyttSpel(4), rutor = [89, 89, 89, 89], drag = [], efter = [{ tur: 0, fast: [...spel.fast], rutor: [...rutor] }];
  for (const d of PARTI) {
    const c = R.cellerFor(d), farg = R.utfor(spel, d), egna = new Set(drag.filter((q) => q.farg === farg).flatMap((q) => q.c.map(String)));
    const moten = c.flatMap(([x, y]) => [[1, 1], [1, -1], [-1, 1], [-1, -1]].filter(([dx, dy]) => egna.has(`${x + dx},${y + dy}`)).map(([dx, dy]) => [x + (dx + 1) / 2, y + (dy + 1) / 2]));
    rutor[farg] -= c.length;
    drag.push({ ...d, farg, c, m: mitten(c), moten });
    efter.push({ tur: spel.klar ? -1 : spel.tur, fast: [...spel.fast], rutor: [...rutor] });
  }
  return { spel, drag, efter, resultat: R.resultat(spel) };
}
// Kantbitarna där två former ligger mot varandra, som streck [x0,y0,x1,y1].
export function deladKant(c, d) {
  const har = new Set(d.map(String)), k = [];
  for (const [x, y] of c) {
    if (har.has(`${x + 1},${y}`)) k.push([x + 1, y, x + 1, y + 1]);
    if (har.has(`${x - 1},${y}`)) k.push([x, y, x, y + 1]);
    if (har.has(`${x},${y + 1}`)) k.push([x, y + 1, x + 1, y + 1]);
    if (har.has(`${x},${y - 1}`)) k.push([x, y, x + 1, y]);
  }
  return k;
}

// När varje drag landar, hur länge det flyger och varifrån det kommer (i rutor).
const UTIFRAN = [[-5, -5], [5, -5], [5, 5], [-5, 5]];
const land = PARTI.map((_, i) => {
  const v = UTIFRAN[i % 4]; // skrivs över av färgens riktning nedan
  if (i === 0) return { t: S2 + 2.05, d: 1.15, v: [4.5, 4.5] };
  if (i < 4) return { t: S2 + 3.35 + i * 0.27, d: 0.7, v: v.map((q) => -q) };
  if (i === 4) return { t: S4 + 2.35, d: 1.35, v: [5, 1.5] };
  if (i < 8) return { t: S4 + 2.6 + i * 0.05, d: 0.5 };
  if (i === 8) return { t: S4 + 4.5, d: 1.35, v: [4, 4.5] };
  if (i < 12) return { t: S4 + 4.7 + i * 0.05, d: 0.5 };
  if (i === 12) return { t: S5 + 4.75, d: 0 }; // flyger enligt egen bana, se nejBit
  if (i < PRESS) return { t: S6 + 0.45 + (i - 13) * 0.17, d: 0.5 };
  if (i === PRESS) return { t: S6 + 2.75, d: 1.05, v: [-3.5, 3.5] };
  if (i < SMIT) return { t: S6 + 3.0 + (i - PRESS) * 0.12, d: 0.4 };
  if (i === SMIT) return { t: S6 + 4.8, d: 1.15, v: [4, -2.5] };
  if (i < STOPP) return { t: S7 + 0.75 + (i - SMIT) * 0.077, d: 0.42 };
  return { t: S7 + 4.75 + (i - STOPP) * 0.125 + (i === PARTI.length - 1 ? 0.35 : 0), d: i === PARTI.length - 1 ? 0.7 : 0.42 };
});

// Kameran: varje rad säger när den börjar röra sig, hur länge, och vad den ska rama in.
// b = plats i bildpunkter som hålls fri nertill.
const KAMERA = [
  { t: 0, d: 0, x: 10, y: 32.2, w: 21 },
  { t: 1.5, d: 2, x: 10, y: 10, w: 21.6 },
  { t: S2 + 0.1, d: 1.5, x: 3.2, y: 3.3, w: 7.8 },
  { t: S2 + 2.55, d: 1.5, x: 10, y: 10, w: 21.6 },
  { t: S4 + 0.05, d: 1.4, x: 3.9, y: 4.2, w: 9.4 },
  { t: S4 + 2.7, d: 1.3, x: 4.1, y: 4.5, w: 8.9 },
  { t: S5 + 0.05, d: 1.1, x: 6.6, y: 6.6, w: 8.6 },
  { t: S5 + 2.75, d: 1.2, x: 6.4, y: 7.1, w: 8.6 },
  { t: S6 + 0.05, d: 1.1, x: 7.6, y: 8.2, w: 15 },
  { t: S6 + 1.35, d: 1.2, x: 5.6, y: 7.7, w: 8.4 },
  { t: S6 + 3.4, d: 1.2, x: 6, y: 6.9, w: 7.8 },
  { t: S7 + 0.05, d: 1.4, x: 10, y: 10, w: 21.6, b: 60 },
  { t: S8 + 0.05, d: 1.3, x: 10, y: 10, w: 25, b: 0 },
];

const TYPSNITT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
const rgb = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const VIT = [255, 255, 255], FEL = [255, 92, 80];
const tal = (n) => (n < 0 ? '−' : n > 0 ? '+' : '') + Math.abs(Math.round(n));

// Själva målaren. Ger tillbaka rita(T) som ritar exakt den bilden.
function malare(canvas) {
  const { drag, efter, resultat, spel } = byggParti(), sista = drag.length - 1;
  land.forEach((l, i) => { l.v ??= UTIFRAN[drag[i].farg]; });
  let W = 0, H = 0, dpr = 1, ctx, A = 0, B = 0, cache = new Map(), ko = [];
  const minne = {};
  let sk = 1, ox = 0, oy = 0; // kameran just nu: skärm = värld * sk + o

  // Scen 1: isblås 21 bitar står uppradade nedanför brädet innan de flyger upp.
  const brickor = new Map();
  {
    const egna = drag.map((d, i) => i).filter((i) => drag[i].farg === 0), mall = egna.map((i) => {
      const xs = drag[i].c.map((q) => q[0]), ys = drag[i].c.map((q) => q[1]);
      return { i, x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs) + 1, h: Math.max(...ys) - Math.min(...ys) + 1 };
    }).sort((a, b) => b.h - a.h || b.w - a.w);
    const rader = []; let rad = [], b = 0;
    for (const m of mall) { if (b + m.w > 18.6) { rader.push(rad); rad = []; b = 0; } rad.push(m); b += m.w + 0.8; }
    rader.push(rad);
    const hojd = rader.reduce((s, r) => s + Math.max(...r.map((m) => m.h)) + 0.9, -0.9);
    let y = 32.2 - hojd / 2;
    rader.forEach((r) => {
      const h = Math.max(...r.map((m) => m.h)), bredd = r.reduce((s, m) => s + m.w, 0), luft = Math.min(1.5, (18.6 - bredd) / Math.max(1, r.length - 1));
      let x = 10 - (bredd + luft * (r.length - 1)) / 2;
      for (const m of r) { brickor.set(m.i, [x - m.x, y + (h - m.h) / 2 - m.y]); x += m.w + luft; }
      y += h + 0.9;
    });
  }
  const upp = (i) => 1.75 + (i / sista) ** 0.85 * 3; // när bit i landar i scen 1

  // ----- Glasbitarna ritas en gång var och återanvänds sedan som bilder -----
  const M = 0.6; // luft runt om för skuggan
  function bild(nyckel, w, h, px, mala) {
    let b = cache.get(nyckel);
    if (!b) {
      b = document.createElement('canvas'); b.width = Math.ceil((w + 2 * M) * px); b.height = Math.ceil((h + 2 * M) * px);
      const x = b.getContext('2d'); x.translate(M * px, M * px); mala(x); cache.set(nyckel, b);
    }
    return b;
  }
  function glas(bit, lage, farg, typ, px) {
    const c = R.BITAR[bit].lagen[lage], w = Math.max(...c.map((q) => q[0])) + 1, h = Math.max(...c.map((q) => q[1])) + 1;
    return bild(`${bit},${lage},${farg},${typ},${px}`, w, h, px, (x) => {
      if (typ === 'skugga') { // bara skuggan: själva biten ritas utanför bilden
        const L = 4000; x.shadowColor = 'rgba(0,0,0,.62)'; x.shadowBlur = px * 0.75; x.shadowOffsetX = L; x.fillStyle = '#000';
        x.beginPath(); for (const [cx, cy] of c) x.rect(cx * px - L, cy * px, px * 1.01, px * 1.01); x.fill(); return;
      }
      ritaBit(x, c, px, farg, { lage: typ === 'nej' ? 'nej' : 'lagd' });
      if (typ === 'vit') { x.globalCompositeOperation = 'source-atop'; x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#fff'; x.fillRect(0, 0, 9999, 9999); }
    });
  }
  const platta = (px) => bild('platta' + px, 1, 1, px, (x) => {
    const g = x.createLinearGradient(0, 0, 0, px); g.addColorStop(0, '#191a1e'); g.addColorStop(1, '#26272c');
    x.fillStyle = g; x.beginPath(); x.roundRect(px * 0.05, px * 0.05, px * 0.9, px * 0.9, px * 0.18); x.fill();
    x.strokeStyle = 'rgba(255,255,255,.035)'; x.lineWidth = Math.max(1, px * 0.02); x.stroke();
  });
  const helaBradet = () => bild('brade', 20, 20, A, (x) => {
    const p = platta(A); for (let y = 0; y < 20; y++) for (let k = 0; k < 20; k++) x.drawImage(p, (k - M) * A, (y - M) * A);
  });
  const sken = (c) => { // mjuk ljusfläck
    const k = 'sken' + c; let b = cache.get(k);
    if (!b) {
      b = document.createElement('canvas'); b.width = b.height = 128; const x = b.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
      g.addColorStop(0, rgb(c)); g.addColorStop(0.25, rgb(c, 0.45)); g.addColorStop(0.6, rgb(c, 0.1)); g.addColorStop(1, rgb(c, 0));
      x.fillStyle = g; x.fillRect(0, 0, 128, 128); cache.set(k, b);
    }
    return b;
  };
  function glod(x, y, r, c, a) { if (a <= 0) return; ctx.save(); ctx.globalAlpha = a; ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(sken(c), x - r, y - r, 2 * r, 2 * r); ctx.restore(); }

  // Ritar bit i i världens rutnät. h = höjd över brädet (0–1), s = storlek runt mitten.
  function rita(i, { dx = 0, dy = 0, h = 0, s = 1, a = 1, ljus = 0, nej = 0, drag: d = drag[i] } = {}) {
    if (a <= 0.004) return;
    const f = R.BITAR[d.bit].lagen[d.lage], w = Math.max(...f.map((q) => q[0])) + 1, hh = Math.max(...f.map((q) => q[1])) + 1;
    const k = sk * s * (1 + 0.13 * h), cx = (d.x + dx + w / 2) * sk + ox, cy = (d.y + dy + hh / 2 - 0.35 * h) * sk + oy;
    const b = (w + 2 * M) * k, g = (hh + 2 * M) * k, x = cx - b / 2, y = cy - g / 2, farg = drag[i].farg;
    if (x > W || y > H || x + b < 0 || y + g < 0) return;
    const nara = sk * dpr > A * 1.3 && (cache.has(`${d.bit},${d.lage},${farg},lagd,${B}`) || NARA.includes(i)), px = nara ? B : A;
    ctx.globalAlpha = a;
    if (h > 0.01) { ctx.globalAlpha = a * Math.min(1, h * 1.6); ctx.drawImage(glas(d.bit, d.lage, farg, 'skugga', A), x + 0.12 * h * sk, y + (0.35 + 0.75 * h) * sk, b, g); ctx.globalAlpha = a; }
    if (nej < 1) ctx.drawImage(glas(d.bit, d.lage, farg, 'lagd', px), x, y, b, g);
    if (nej > 0) { ctx.globalAlpha = a * nej; ctx.drawImage(glas(d.bit, d.lage, farg, 'nej', px), x, y, b, g); }
    if (ljus > 0.004) { ctx.globalAlpha = a * ljus; ctx.drawImage(glas(d.bit, d.lage, farg, 'vit', A), x, y, b, g); }
    ctx.globalAlpha = 1;
  }
  const NARA = [0, 4, 8, 12, 13, 15, 16, 17, 19, 20, 23]; // bitar som syns i närbild

  function kamera(T) {
    const mal = (k) => { const s = Math.min(W / k.w, (H - (k.b || 0)) / k.w); return { s, x: k.x, y: k.y, m: (H - (k.b || 0)) / 2 }; };
    let nu = mal(KAMERA[0]);
    for (const k of KAMERA) {
      if (T <= k.t) break;
      const till = mal(k), p = k.d ? mjuk(del(T, k.t, k.d)) : 1, s = nu.s * (till.s / nu.s) ** p;
      // Mitten följer zoomen, så att rörelsen går rakt mot målet i stället för i en båge.
      const q = Math.abs(Math.log(till.s / nu.s)) < 0.08 ? p : (1 / s - 1 / nu.s) / (1 / till.s - 1 / nu.s);
      nu = { s, x: mix(nu.x, till.x, q), y: mix(nu.y, till.y, q), m: mix(nu.m, till.m, p) };
    }
    sk = nu.s * (1 + 0.009 * Math.sin(T * 0.55)); // en knapp andning så att bilden aldrig står helt still
    ox = W / 2 - (nu.x + 0.05 * Math.sin(T * 0.41)) * sk; oy = nu.m - (nu.y + 0.05 * Math.cos(T * 0.47)) * sk;
  }
  const X = (x) => x * sk + ox, Y = (y) => y * sk + oy;

  // Vems färg som lyser runt brädet.
  function stamning(T) {
    if (T < S6) return FARG[0].bas;
    if (T < S7) return FARG[3].bas.map((v, k) => mix(FARG[0].bas[k], v, mjuk(del(T, S6 + 1.4, 0.8))));
    return FARG[0].bas;
  }
  function brade(T) {
    const c = stamning(T), x = X(-0.35), y = Y(-0.35), b = 20.7 * sk, r = 0.55 * sk;
    ctx.drawImage(sken(c), x - b * 0.3, y - b * 0.3, b * 1.6, b * 1.6);
    ctx.fillStyle = '#101114'; ctx.beginPath(); ctx.roundRect(x, y, b, b, r); ctx.fill();
    ctx.strokeStyle = rgb(c, 0.42); ctx.lineWidth = 1; ctx.stroke();
    if (sk * dpr <= A * 1.3) ctx.drawImage(helaBradet(), X(-M), Y(-M), (20 + 2 * M) * sk, (20 + 2 * M) * sk);
    else {
      const p = platta(B), k = (1 + 2 * M) * sk;
      for (let j = Math.max(0, Math.floor(-oy / sk)); j < Math.min(20, (H - oy) / sk); j++) for (let i = Math.max(0, Math.floor(-ox / sk)); i < Math.min(20, (W - ox) / sk); i++) ctx.drawImage(p, X(i - M), Y(j - M), k, k);
    }
    glod(W / 2, H * 0.42, Math.max(W, H) * 0.75, [150, 165, 200], 0.13); // lampan ovanför bordet
    R.STARTHORN.forEach(([hx, hy], f) => ram(hx, hy, FARG[f].bas, 0.75, 0.035));
  }
  function ram(x, y, c, a, tjock, storre = 0) {
    ctx.strokeStyle = rgb(c, a); ctx.lineWidth = Math.max(1, tjock * sk); const m = 0.16 - storre;
    ctx.beginPath(); ctx.roundRect(X(x + m), Y(y + m), (1 - 2 * m) * sk, (1 - 2 * m) * sk, 0.18 * sk); ctx.stroke();
  }

  // Landningen: ring och några glasflisor. Allt följer av åldern, inget sparas mellan bilderna.
  function landning(x, y, farg, alder, kraft = 1) {
    if (alder < 0 || alder > 0.9) return;
    const c = FARG[farg].bas, p = alder / 0.9, q = 1 - (1 - p) ** 3;
    ctx.strokeStyle = rgb(c, 0.5 * (1 - p) ** 1.5 * kraft); ctx.lineWidth = Math.min(3.5, 0.1 * sk) * (1 - p); ctx.beginPath(); ctx.arc(X(x), Y(y), (1 + 2.6 * q) * sk, 0, 7); ctx.stroke();
    if (kraft < 1) return;
    for (let i = 0; i < 12; i++) {
      const v = (i + slump(i + x)) * 0.52, l = (1.2 + 2.6 * slump(i * 3 + y)) * q, r = (0.05 + 0.07 * slump(i * 7)) * sk * (1 - p * 0.5);
      ctx.save(); ctx.translate(X(x + Math.cos(v) * l), Y(y + Math.sin(v) * l + 1.5 * p * p)); ctx.rotate(v + p * 4); ctx.globalAlpha = (1 - p) * 0.85;
      ctx.fillStyle = rgb(c); ctx.fillRect(-r, -r, 2 * r, 2 * r); ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.moveTo(-r, -r); ctx.lineTo(r, -r); ctx.lineTo(-r, r); ctx.fill(); ctx.restore();
    }
  }
  // Punkten där två hörn snuddar: en glimt som lägger sig till en lugn lysande punkt.
  function hornljus(x, y, c, alder, a = 1) {
    if (alder < 0 || a <= 0) return;
    const p = del(alder, 0, 0.7), puls = 0.5 + 0.5 * Math.sin(alder * 3.4), px = X(x), py = Y(y);
    glod(px, py, (1.5 - 0.35 * ut(p)) * sk, c, a * mix(1, 0.62 + 0.16 * puls, p));
    ctx.save(); ctx.translate(px, py); ctx.globalAlpha = a;
    const l = sk * mix(1.75, 0.5, ut(p)) * Math.min(1, alder * 9);
    ctx.fillStyle = '#fff'; ctx.beginPath();
    for (let i = 0; i < 8; i++) { const v = i * Math.PI / 4, q = i % 2 ? l * 0.075 : l; ctx.lineTo(Math.cos(v) * q, Math.sin(v) * q); }
    ctx.fill(); ctx.beginPath(); ctx.arc(0, 0, 0.085 * sk, 0, 7); ctx.fill();
    const r = del(alder % 1.9, 0, 1.3); // en ring som sprider sig och försvinner, om och om igen
    ctx.strokeStyle = `rgba(255,255,255,${0.7 * (1 - r) ** 1.5})`; ctx.lineWidth = Math.max(1, 0.03 * sk);
    ctx.beginPath(); ctx.arc(0, 0, sk * mix(0.1, 0.85, ut(r)), 0, 7); ctx.stroke(); ctx.restore();
  }
  function kantljus(streck, c, a, p = 1) {
    if (a <= 0) return;
    ctx.save(); ctx.lineCap = 'round'; ctx.beginPath();
    for (const [x0, y0, x1, y1] of streck) { const mx = (x0 + x1) / 2, my = (y0 + y1) / 2; ctx.moveTo(X(mix(mx, x0, p)), Y(mix(my, y0, p))); ctx.lineTo(X(mix(mx, x1, p)), Y(mix(my, y1, p))); }
    for (const [t, v] of [[0.62, 0.14], [0.36, 0.22], [0.15, 1]]) { ctx.strokeStyle = rgb(c, a * v); ctx.lineWidth = t * sk; ctx.stroke(); }
    ctx.strokeStyle = `rgba(255,255,255,${a * 0.75})`; ctx.lineWidth = 0.045 * sk; ctx.stroke(); ctx.restore();
  }
  function text(s, x, y, storlek, { vikt = 600, c = '#f1efea', a = 1, justera = 'center' } = {}) {
    ctx.globalAlpha = a; ctx.font = `${vikt} ${storlek}px ${TYPSNITT}`; ctx.textAlign = justera; ctx.textBaseline = 'middle'; ctx.fillStyle = c; ctx.fillText(s, x, y); ctx.globalAlpha = 1;
  }
  function skylt(s, x, y, a, prickar = []) {
    if (a <= 0) return;
    ctx.save(); ctx.globalAlpha = a; ctx.font = `600 14px ${TYPSNITT}`;
    const pb = prickar.length * 16, b = ctx.measureText(s).width + 28 + pb + (pb ? 2 : 0), h = 34, x0 = x - b / 2;
    ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 18 * dpr; ctx.shadowOffsetY = 6 * dpr;
    ctx.fillStyle = '#2b2c31'; ctx.beginPath(); ctx.roundRect(x0, y - h / 2, b, h, 12); ctx.fill(); ctx.shadowColor = 'transparent';
    ctx.strokeStyle = 'rgba(255,255,255,.14)'; ctx.lineWidth = 1; ctx.stroke();
    prickar.forEach((f, i) => { ctx.fillStyle = rgb(FARG[f].bas); ctx.beginPath(); ctx.roundRect(x0 + 13 + i * 16, y - 6, 12, 12, 3.5); ctx.fill(); });
    ctx.fillStyle = '#f1efea'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(s, x0 + 14 + pb + (pb ? 2 : 0), y + 0.5); ctx.restore();
  }

  const mxy = (i, dx, dy) => Math.max(0, drag[i].m[0] + dx + (drag[i].m[1] + dy - 24) * 1.2); // ordning snett över hyllan
  // ----- Scen 1: från hyllan till ett fullt bräde -----
  function malet(T) {
    const bort = T - S2, flyger = [];
    for (let i = 0; i <= sista; i++) {
      const d = drag[i], tid = upp(i) - T, dur = d.farg === 0 ? 1.15 : 0.7;
      const slut = bort > 0 ? mjuk(del(bort, 0.55 * slump(i) * 0.7, 0.5)) : 0; // brädet töms inför nästa scen
      if (slut === 1) continue;
      const dina = d.farg ? 1 - 0.7 * fram(T, 4.95, S2, 0.6, 0.3) : 1; // till sist lyser bara dina bitar
      if (tid <= 0) rita(i, { ljus: 0.55 * (1 - del(-tid, 0, 0.45)) ** 2, a: (1 - slut) * dina, h: slut, s: 1 - 0.25 * slut });
      else if (tid < dur || d.farg === 0) flyger.push([i, tid, dur]);
    }
    for (const [i, tid, dur] of flyger.reverse()) {
      const p = 1 - Math.min(1, tid / dur), e = mjuk(klam(p / 0.9)), blå = drag[i].farg === 0;
      const [dx, dy] = blå ? brickor.get(i) : UTIFRAN[drag[i].farg].map((q) => q * 1.4);
      const inn = blå ? ut(del(T, 0.012 * mxy(i, dx, dy), 0.6)) : del(p, 0, 0.35), h = blå ? Math.sin(Math.PI * Math.min(1, p * 1.02)) ** 0.8 || 0 : 1 - p ** 3;
      const mx = drag[i].m[0] + dx, my = drag[i].m[1] + dy, svep = blå && p === 0 ? Math.max(0, 1 - Math.abs((T - 0.4) * 30 - (mx + (my - 24) * 0.7)) / 3.2) : 0; // ljuset stryker över glaset
      rita(i, { dx: dx * (1 - e) + (blå ? 1.6 * Math.sin(Math.PI * e) * (slump(i) - 0.5) : 0), dy: dy * (1 - e), h, a: inn, s: blå ? mix(0.88, 1, inn) : 1, ljus: 0.38 * svep });
    }
  }

  // ----- Partiet drag för drag -----
  function bana(i, T) { // en bit på väg in: glider fram, svävar en stund och sänks
    const l = land[i], p = del(T, l.t - l.d, l.d), e = ut(klam(p / 0.86));
    return { dx: l.v[0] * (1 - e), dy: l.v[1] * (1 - e), h: 1 - klam((p - 0.6) / 0.4) ** 2.4, a: del(p, 0, 0.3) };
  }
  function nejBit(T) { // scen 5: fel plats, tillbaka, rätt plats
    const t = T - S5, fel = NEJ.drag.y - drag[12].y; if (t < 0.45) return null;
    const inn = ut(del(t, 0.45, 1.15)), nej = fram(t, 1.62, 2.75, 0.2, 0.5), hem = mjuk(del(t, 2.75, 0.95)), om = mjuk(del(t, 3.7, 0.75)), ner = del(t, 4.25, 0.5) ** 2.4;
    const skak = t > 1.6 ? 0.13 * Math.sin((t - 1.6) * 34) * Math.exp(-(t - 1.6) * 5.5) : 0, ut1 = 1 - inn + hem * (1 - om);
    return { dx: 3.4 * ut1 + skak, dy: mix(fel, 0, om) + 0.4 * ut1, h: Math.max(1 - del(t, 1.05, 0.5) ** 2 * 0.9, hem) * (1 - ner), a: del(t, 0.45, 0.35), nej };
  }
  function partiet(T) {
    // Det som inte förklaras just nu tonas ner.
    const par = [fram(T, S3 + 0.35, S3 + 2.1), fram(T, S3 + 2.1, S3 + 3.35)], fokus = fram(T, S6 + 1.6, S7 + 0.1, 0.7, 0.7);
    const stopp = fram(T, land[STOPP - 1].t + 0.35, land[STOPP].t - 0.55, 0.4, 0.4), flyger = [];
    for (let i = 0; i <= sista; i++) {
      const l = land[i];
      if (T < l.t - l.d) { if (i === 12) { const q = nejBit(T); if (q) flyger.push([i, q]); } continue; }
      if (T < l.t) { flyger.push([i, i === 12 ? nejBit(T) : bana(i, T)]); continue; }
      let a = 1 - 0.78 * (i < 4 ? par[1 - (i % 2)] : 0);
      if (![4, 8, 12, 15, PRESS, SMIT].includes(i)) a *= 1 - 0.76 * fokus;
      if (drag[i].farg !== 2) a *= 1 - 0.7 * stopp;
      const alder = T - l.t;
      rita(i, { a, ljus: 0.5 * (1 - del(alder, 0, 0.6)) ** 2, s: 1 + 0.045 * Math.exp(-alder * 9) * Math.cos(alder * 26) });
    }
    under(T);
    for (const [i, q] of flyger) rita(i, q);
    for (let i = 0; i <= sista; i++) { const stor = [0, 1, 2, 3, 4, 8, 12, PRESS, SMIT, sista].includes(i); landning(...drag[i].m, drag[i].farg, T - land[i].t, stor ? 1 : 0.55); }
    over(T);
  }
  // Tecken som ligger på brädet, under biten som svävar.
  function under(T) {
    const a0 = fram(T, S2 + 0.5, S2 + 2.05, 0.5, 0.2); // eget hörn
    if (a0 > 0) { const v = 0.5 + 0.5 * Math.sin(T * 5); glod(X(0.5), Y(0.5), (2 + 0.5 * v) * sk, FARG[0].bas, a0 * 0.75); ram(0, 0, FARG[0].bas, a0, 0.07, 0.06 * v); }
    // Lediga hörn där nästa bit får börja, precis som ljuspunkterna i spelet.
    for (const [start, slut, nr] of [[S4 + 0.7, S4 + 2.2, 4], [S4 + 2.95, S4 + 4.35, 8]]) {
      const a = fram(T, start, slut, 0.5, 0.25); if (a <= 0) continue;
      for (const [x, y] of lediga(nr)) {
        const v = 0.5 + 0.5 * Math.sin(T * 4 - (x + y) * 0.5), r = (0.24 + 0.14 * v) * sk;
        ctx.fillStyle = rgb(FARG[0].bas, a * (0.12 + 0.14 * v)); ctx.beginPath(); ctx.arc(X(x + 0.5), Y(y + 0.5), r, 0, 7); ctx.fill();
        ctx.fillStyle = rgb(FARG[0].bas, a * 0.95); ctx.beginPath(); ctx.arc(X(x + 0.5), Y(y + 0.5), (0.1 + 0.03 * v) * sk, 0, 7); ctx.fill();
      }
    }
  }
  const lediga = (nr) => { // hörnrutorna före drag nr
    const k = 'lediga' + nr; if (!minne[k]) { const s = R.nyttSpel(4); PARTI.slice(0, nr).forEach((d) => R.utfor(s, d)); minne[k] = R.horn(s, 0); } return minne[k];
  };
  Object.assign(minne, {
    nej: deladKant(R.cellerFor(NEJ.drag), drag.slice(0, 12).filter((d) => d.farg === 0).flatMap((d) => d.c)),
    press: deladKant(drag[PRESS].c, drag.slice(0, PRESS).filter((d) => d.farg === 0).flatMap((d) => d.c)),
  });
  // Tecken som ligger ovanpå allt.
  function over(T) {
    [0, 1, 2, 3].forEach((i) => { // första biten täcker hörnet
      const [x, y] = R.STARTHORN[i], t = T - land[i].t, a = fram(T, land[i].t, i ? S3 + 0.2 : S2 + 3.1, 0.12, 0.5);
      if (a > 0) { glod(X(x + 0.5), Y(y + 0.5), 1.5 * sk, VIT, a * mix(0.6, 0.28, del(t, 0, 0.8))); ram(x, y, VIT, a * 0.95, 0.06, 0.1 + 0.25 * (1 - ut(del(t, 0, 0.5)))); }
    });
    [[0, 2], [1, 3]].forEach(([p, q], nr) => { // två färger var
      const t = S3 + 0.45 + nr * 1.75, a = fram(T, t, S4 + 0.05, 0.3, 0.45); if (a <= 0) return;
      const fr = drag[p].m, ti = drag[q].m, g = mjuk(del(T, t, 0.95)), gr = ctx.createLinearGradient(X(fr[0]), Y(fr[1]), X(ti[0]), Y(ti[1]));
      gr.addColorStop(0, rgb(FARG[p].bas)); gr.addColorStop(1, rgb(FARG[q].bas));
      ctx.save(); ctx.globalAlpha = a * (1 - 0.55 * (nr ? 0 : par2(T))); ctx.strokeStyle = gr; ctx.lineCap = 'round';
      const p1 = [mix(fr[0], ti[0], 0.1), mix(fr[1], ti[1], 0.1)], p2 = [mix(fr[0], ti[0], 0.1 + 0.8 * g), mix(fr[1], ti[1], 0.1 + 0.8 * g)];
      for (const [b, v] of [[9, 0.12], [2, 0.9]]) { ctx.globalAlpha *= v; ctx.lineWidth = b; ctx.beginPath(); ctx.moveTo(X(p1[0]), Y(p1[1])); ctx.lineTo(X(p2[0]), Y(p2[1])); ctx.stroke(); ctx.globalAlpha /= v; }
      ctx.restore(); if (g < 1) glod(X(p2[0]), Y(p2[1]), 14, VIT, a * 0.8);
      const k = nr ? 0.71 : 0.29; skylt('Spelare ' + (nr + 1), X(mix(fr[0], ti[0], k)), Y(mix(fr[1], ti[1], k)) - 6 * (1 - mjuk(del(T, t + 0.3, 0.45))), a * mjuk(del(T, t + 0.3, 0.45)), [p, q]);
    });
    for (const nr of [4, 8, 12]) { // hörn mot hörn
      const slut = nr === 12 ? S6 + 0.1 : S5 + 0.1;
      for (const [x, y] of drag[nr].moten) hornljus(x, y, FARG[0].bas, T - land[nr].t, 1 - mjuk(del(T, slut, 0.4)));
    }
    { // kant mot kant: nej
      const t = S5 + 1.55, a = fram(T, t, S5 + 2.8, 0.16, 0.35);
      if (a > 0) {
        kantljus(minne.nej, FEL, a, ut(del(T, t, 0.35)));
        const k = minne.nej, mx = k.reduce((s, q) => s + q[0] + q[2], 0) / k.length / 2, my = Math.min(...k.map((q) => q[1])), s = ut(del(T, t + 0.05, 0.4)), r = 15 * (0.7 + 0.3 * s);
        const px = X(mx), py = Y(my) - 0.75 * sk;
        ctx.save(); ctx.globalAlpha = a; ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 12 * dpr; ctx.fillStyle = rgb(FEL); ctx.beginPath(); ctx.arc(px, py, r, 0, 7); ctx.fill(); ctx.shadowColor = 'transparent';
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.6; ctx.lineCap = 'round'; const l = r * 0.36 * s; ctx.beginPath(); ctx.moveTo(px - l, py - l); ctx.lineTo(px + l, py + l); ctx.moveTo(px + l, py - l); ctx.lineTo(px - l, py + l); ctx.stroke(); ctx.restore();
      }
    }
    kantljus(minne.press, [190, 240, 230], fram(T, land[PRESS].t, S6 + 4.1, 0.2, 0.5) * 0.95, ut(del(T, land[PRESS].t, 0.5))); // intill andras: ja
    { // en ljusstråle följer vägen mellan de blå
      const t = land[SMIT].t + 0.1, a = fram(T, t, S7 + 0.05, 0.2, 0.4);
      if (a > 0) {
        const vag = [[5.5, 9.6], [5.5, 7.5], [6.5, 6.5], [7.5, 5.5], [7.5, 3.6]], g = mjuk(del(T, t, 1.15)) * 4, n = Math.floor(Math.min(3.999, g)), p = g - n;
        const spets = [mix(vag[n][0], vag[n + 1][0], p), mix(vag[n][1], vag[n + 1][1], p)];
        ctx.save(); ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(X(vag[0][0]), Y(vag[0][1])); for (let i = 1; i <= n; i++) ctx.lineTo(X(vag[i][0]), Y(vag[i][1])); ctx.lineTo(X(spets[0]), Y(spets[1]));
        for (const [b, v] of [[0.32, 0.12], [0.17, 0.2], [0.06, 0.92]]) { ctx.strokeStyle = `rgba(255,255,255,${a * v})`; ctx.lineWidth = b * sk; ctx.stroke(); }
        ctx.restore(); glod(X(spets[0]), Y(spets[1]), 0.62 * sk, VIT, a * 0.55);
        ctx.fillStyle = `rgba(255,255,255,${a})`; ctx.beginPath(); ctx.arc(X(spets[0]), Y(spets[1]), 0.12 * sk, 0, 7); ctx.fill();
      }
    }
  }
  const par2 = (T) => fram(T, S3 + 2.1, S3 + 3.35);

  // ----- Scen 7: turen vandrar mellan färgerna -----
  function turrad(T) {
    const a = fram(T, S7 + 0.8, S8 + 0.02, 0.5, 0.35); if (a <= 0) return;
    let n = 0; while (n <= sista && T >= land[n].t) n++;
    const g = 6, m = 8, b = (W - 2 * m - 3 * g) / 4, h = 46, y = H - h - 8 + 14 * (1 - mjuk(del(T, S7 + 0.8, 0.5)));
    const paus = T > land[STOPP - 1].t + 0.15 && T < land[STOPP].t - 0.55; // ljuset stannar till hos korall, som inte kan lägga
    const tur = paus ? 2 : efter[n].tur;
    for (let f = 0; f < 4; f++) {
      const x = m + f * (b + g), fast = efter[n].fast[f] && !(f === 2 && T < land[STOPP - 1].t + 0.55), c = FARG[f].bas, tonad = fast && tur !== f ? 0.5 : 1;
      ctx.globalAlpha = a; ctx.fillStyle = '#222327'; ctx.beginPath(); ctx.roundRect(x, y, b, h, 12); ctx.fill();
      if (tur === f) { ctx.fillStyle = rgb(c, 0.2); ctx.fill(); ctx.strokeStyle = rgb(c, 0.95); ctx.lineWidth = 1.5; ctx.stroke(); glod(x + b / 2, y + h, b * 0.55, c, a * 0.35); }
      text(String(efter[n].rutor[f]), x + b / 2, y + 17, 17, { vikt: 620, c: rgb(c), a: a * tonad });
      text(!efter[n].rutor[f] ? 'klar' : fast ? 'står över' : 'kvar', x + b / 2, y + 34, 12, { vikt: 500, c: fast ? '#f1efea' : '#a3a19c', a: a * (fast ? Math.max(tonad, 0.75) : 1) });
    }
    const over = fram(T, land[STOPP - 1].t + 0.45, land[STOPP].t - 0.5, 0.3, 0.3), xk = m + 2 * (b + g) + b / 2;
    if (over > 0) { // korall kan inte lägga
      skylt('Kan inte lägga', xk, y - 26 + 6 * (1 - over), over, [2]);
    }
    skylt('Ingen kan lägga mer', X(10), Y(10), fram(T, land[sista].t + 0.4, S8, 0.35, 0.3));
  }

  // ----- Scen 8: poängen -----
  const poang = resultat.map((r) => ({ f: r.deltagare, ...r.delar[0], ...lagg([...spel.kvar[r.deltagare]].sort((p, q) => q - p)) }));
  function rakning(T) {
    const t = T - S8, a = mjuk(del(t, 0.1, 0.7)); if (a <= 0) return;
    ctx.fillStyle = `rgba(20,21,25,${0.97 * a})`; ctx.fillRect(0, 0, W, H);
    const topp = 44, g = 8, m = 8, h = (H - topp - m - 3 * g) / 4, byt = mjuk(del(t, 6.1, 0.9)), vinst = mjuk(del(t, 6.6, 0.7));
    [['−1 för varje ruta du har kvar', 0.5, 3.15], ['+15 om alla bitar är lagda', 3.3, 4.65], ['+5 till om den minsta lades sist', 4.8, 6.2], ['Isblå vinner', 6.4, 99]].forEach(([s, fr, ti]) => {
      const q = fram(t, fr, ti, 0.3, 0.2); if (q > 0) text(s, W / 2, topp / 2 + 3 + 5 * (1 - mjuk(del(t, fr, 0.3))), Math.min(17, W / 18), { a: q });
    });
    const bredast = Math.max(...poang.flatMap((p) => p.rader.map((r) => r.b))), hogst = Math.max(...poang.map((p) => p.hojd));
    for (let i = 3; i >= 0; i--) {
      const p = poang[i], c = FARG[p.f].bas, inn = ut(del(t, 0.25 + p.f * 0.09, 0.7)), y = topp + mix(p.f, i, byt) * (h + g) + 26 * (1 - inn), b = W - 2 * m, vann = i === 0 ? vinst : 0;
      ctx.save(); ctx.globalAlpha = inn; ctx.fillStyle = '#222327'; ctx.beginPath(); ctx.roundRect(m, y, b, h, 16); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.08)'; ctx.lineWidth = 1; ctx.stroke();
      if (vann) { ctx.globalAlpha = vann; ctx.fillStyle = rgb(c, 0.17); ctx.fill(); ctx.strokeStyle = rgb(c, 0.95); ctx.lineWidth = 1.6; ctx.stroke(); ctx.save(); ctx.clip(); glod(m + b - 34, y + h / 2, h * 1.5, c, 0.4 * vann); ctx.restore(); }
      ctx.globalAlpha = inn * (i ? 1 - 0.4 * vinst : 1);
      ctx.fillStyle = rgb(c); ctx.beginPath(); ctx.roundRect(m + 14, y + h / 2 - 7, 14, 14, 4); ctx.fill();
      // Kvarvarande bitar. Varje ruta räknas av med en liten glimt.
      const x0 = m + 42, plats = b - 42 - 82, u = Math.min((h - 16) / hogst, plats / bredast, 13), raknat = mjuk(del(t, 1.15, 1.9)) * p.rutor;
      let nr = 0, yr = y + (h - p.hojd * u) / 2;
      for (const r of p.rader) {
        let x = x0;
        for (const n of r.bitar) {
          const q = matt(n), px = Math.ceil(13 * dpr), yy = yr + (r.h - q.h) * u / 2, g0 = ctx.globalAlpha;
          const traff = t < 3.2 && t > 1.1 ? 0.8 * Math.max(0, 1 - Math.abs(raknat - nr - q.n / 2) / (q.n / 2 + 0.6)) : 0;
          for (const [typ, al] of [['lagd', 1], ['vit', traff]]) if (al > 0) { ctx.globalAlpha = g0 * al; ctx.drawImage(glas(n, q.lage, p.f, typ, px), x - M * u, yy - M * u, (q.w + 2 * M) * u, (q.h + 2 * M) * u); }
          ctx.globalAlpha = g0; x += (q.w + 0.7) * u; nr += q.n;
        }
        yr += (r.h + 0.8) * u;
      }
      const ga = ctx.globalAlpha; let varde = -Math.round(raknat);
      if (p.rutor === 0) {
        const e1 = ut(del(t, 3.4, 0.5)), e2 = ut(del(t, 4.9, 0.5)); varde = Math.round(p.alla * ut(del(t, 3.5, 0.9)) + p.liten * ut(del(t, 5, 0.7)));
        ctx.font = `560 15px ${TYPSNITT}`; const kol = x0 + ctx.measureText('Minsta sist').width + 12;
        text('Alla lagda', x0, y + h / 2 - 11 * e2, 15, { vikt: 560, a: ga * del(t, 0.6, 0.4), justera: 'left' });
        text('+15', kol, y + h / 2 - 11 * e2, 15, { c: rgb(c), a: ga * e1, justera: 'left' });
        text('Minsta sist', x0, y + h / 2 + 11, 15, { vikt: 560, a: ga * e2, justera: 'left' });
        text('+5', kol, y + h / 2 + 11, 15, { c: rgb(c), a: ga * e2, justera: 'left' });
      }
      const studs = p.rutor === 0 ? 1 + 0.12 * (Math.sin(Math.PI * del(t, 3.5, 0.5)) + Math.sin(Math.PI * del(t, 5, 0.5))) : 1;
      text(tal(varde), m + b - 14, y + h / 2 + 1, Math.min(25, W / 13.5) * studs, { vikt: 640, a: ga, justera: 'right' });
      ctx.restore();
      if (i === 0) for (let k = 0; k < 26; k++) { // glasflisor från vinnaren
        const al = t - 6.75 - 0.25 * slump(k), lang = 1.15; if (al <= 0 || al > lang) continue;
        const v = slump(k * 5) * 6.28, l = (40 + 130 * slump(k * 9)) * (1 - (1 - al / lang) ** 3), r = 1.6 + 2.6 * slump(k * 3);
        ctx.save(); ctx.translate(m + b - 38 + Math.cos(v) * l * 1.3, y + h / 2 + Math.sin(v) * l * 0.7 + 60 * al * al); ctx.rotate(v + al * 3); ctx.scale(1, 0.35 + 0.65 * Math.abs(Math.cos(v + al * 5))); ctx.globalAlpha = Math.min(1, (lang - al) * 1.8) * 0.9;
        ctx.fillStyle = rgb(k % 3 ? FARG[0].bas : VIT); ctx.beginPath(); ctx.roundRect(-r, -r, 2 * r, 2 * r, r * 0.4); ctx.fill(); ctx.restore();
      }
    }
  }
  function lagg(bitar) { // kvarvarande bitar på en eller två rader
    const bredd = (l) => l.reduce((v, n) => v + matt(n).w + 0.7, -0.7), rader = [[]];
    for (const n of bitar) { if (rader.length === 1 && bredd([...rader[0], n]) > 21) rader.push([]); rader.at(-1).push(n); }
    const r = rader.filter((l) => l.length).map((l) => ({ bitar: l, b: bredd(l), h: Math.max(...l.map((n) => matt(n).h)) }));
    return { bitar, rader: r, hojd: r.reduce((v, l) => v + l.h + 0.8, -0.8) };
  }
  function matt(n) { // liggande läge: så brett och lågt som möjligt
    if (minne[n]) return minne[n];
    const l = R.BITAR[n].unika.map((k) => { const c = R.BITAR[n].lagen[k]; return { lage: k, w: Math.max(...c.map((q) => q[0])) + 1, h: Math.max(...c.map((q) => q[1])) + 1, n: c.length }; });
    return (minne[n] = l.sort((p, q) => p.h - q.h)[0]);
  }

  function bygg(b, h) {
    W = b; H = h; ctx = duk(canvas, W, H); dpr = canvas.width / W; ctx.imageSmoothingQuality = 'low'; // bilderna ligger redan nära rätt storlek, och det är mycket billigare
    cache = new Map();
    A = Math.ceil(Math.min(W, H) / 20 * dpr); B = Math.min(120, Math.ceil(Math.min(W, H) / 8.2 * dpr));
    ko = [() => helaBradet(), () => platta(B)];
    drag.forEach((d, i) => ko.push(() => glas(d.bit, d.lage, d.farg, 'lagd', A), () => glas(d.bit, d.lage, d.farg, 'vit', A), () => glas(d.bit, d.lage, d.farg, 'skugga', A)));
    NARA.forEach((i) => ko.push(() => glas(drag[i].bit, drag[i].lage, drag[i].farg, 'lagd', B)));
    for (const p of poang) for (const n of p.bitar) for (const typ of ['lagd', 'vit']) ko.push(() => glas(n, matt(n).lage, p.f, typ, Math.ceil(13 * dpr)));
    ko.push(() => glas(drag[12].bit, drag[12].lage, 0, 'nej', B));
  }
  function bildruta(T) {
    ctx.globalAlpha = 1; ctx.fillStyle = '#17181b'; ctx.fillRect(0, 0, W, H);
    kamera(T);
    if (T < S2) { ctx.globalAlpha = 0.16; ctx.drawImage(sken(FARG[0].bas), X(-6), Y(18), 32 * sk, 28 * sk); ctx.globalAlpha = 1; }
    brade(T);
    if (T < S2 + 1.1) malet(T);
    if (T >= S2) partiet(T);
    // Kanterna mörknar lite, så att ögat dras inåt.
    const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.42, W / 2, H / 2, Math.hypot(W, H) * 0.56);
    g.addColorStop(0, 'rgba(15,16,19,0)'); g.addColorStop(1, 'rgba(15,16,19,.62)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    turrad(T); rakning(T);
  }
  // Förbereder glasbitar i småportioner mellan bilderna, så att inget hackar när de behövs.
  function varm(ms) { const t = performance.now(); while (ko.length && performance.now() - t < ms) ko.shift()(); }
  return { bygg, bildruta, varm, slapp() { cache.clear(); ko = []; canvas.width = canvas.height = 0; } };
}

// ---------- Rutan med reglage ----------
const IKON = { bak: 'M15 5l-7 7 7 7', nasta: 'M9 5l7 7-7 7', paus: 'M9 6v12M15 6v12', spela: 'M8 5.500l10 6.500-10 6.500z' };
const ikon = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true"${n === 'spela' ? ' class="fylld"' : ''}><path d="${IKON[n]}"/></svg>`;

export function startaFilm(ruta, { klar } = {}) {
  const stilla = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rot = document.createElement('div'); rot.className = 'film';
  rot.innerHTML = `
    <div class="film-delar" aria-hidden="true">${SCENER.map(() => '<i><b></b></i>').join('')}</div>
    <div class="film-bild"><canvas role="img"></canvas><span class="film-tecken" aria-hidden="true">${ikon('spela')}</span></div>
    <p class="film-text" aria-live="polite"></p>
    <div class="film-knappar">
      <button type="button" class="film-ikon" data-gor="bak" aria-label="Föregående scen">${ikon('bak')}</button>
      <button type="button" class="film-ikon" data-gor="spela"></button>
      <button type="button" class="film-ikon" data-gor="nasta" aria-label="Nästa scen">${ikon('nasta')}</button>
      <button type="button" class="film-knapp" data-gor="om">Se igen</button>
      <button type="button" class="film-knapp ljus" data-gor="klar">Börja spela</button>
    </div>`;
  ruta.replaceChildren(rot);
  const $ = (s) => rot.querySelector(s), bild = $('.film-bild'), canvas = $('canvas'), staplar = [...rot.querySelectorAll('.film-delar b')], spelknapp = $('[data-gor=spela]');
  const film = malare(canvas);
  let T = stilla ? SCENER[0].still : 0, spelar = !stilla, scen = -1, id = 0, forra = 0, klart = false, storlek = '', stoppad = false;

  const slut = () => (stilla ? scen === SCENER.length - 1 : T >= LANGD);
  function visa() {
    const ny = Math.max(0, SCENER.findLastIndex((s) => T >= s.start));
    if (ny !== scen) {
      scen = ny; const rad = document.createElement('span'); rad.textContent = SCENER[scen].text; $('.film-text').replaceChildren(rad);
      canvas.setAttribute('aria-label', `Regelfilm, scen ${scen + 1} av ${SCENER.length}`); $('[data-gor=bak]').disabled = scen === 0;
    }
    staplar.forEach((b, i) => { b.style.transform = `scaleX(${i < scen || (stilla && i === scen) ? 1 : i > scen ? 0 : klam((T - SCENER[i].start) / SCENER[i].langd)})`; });
    if (slut() !== klart) { klart = slut(); rot.classList.toggle('slut', klart); }
    if (storlek) film.bildruta(T);
  }
  function knapp() {
    spelknapp.innerHTML = ikon(spelar ? 'paus' : 'spela'); spelknapp.setAttribute('aria-label', spelar ? 'Pausa' : 'Spela');
    rot.classList.toggle('pausad', !spelar && !stilla && !slut());
  }
  function steg(nu) {
    id = 0;
    if (!rot.isConnected) return stoppa(); // rutan togs bort utan att filmen stoppades
    T = Math.min(LANGD, T + Math.min(0.1, (nu - forra) / 1000)); forra = nu;
    visa(); film.varm(3);
    if (T >= LANGD) { spelar = false; knapp(); } else ga();
  }
  function ga() { if (!id && spelar && storlek && !document.hidden) id = requestAnimationFrame(steg); }
  function kor(pa) { spelar = pa && !stilla; knapp(); cancelAnimationFrame(id); id = 0; forra = performance.now(); ga(); }
  function till(nr) {
    nr = klam(nr, 0, SCENER.length - 1); T = SCENER[nr].start + (stilla ? SCENER[nr].still : 0);
    if (!stilla) { bild.classList.remove('byt'); void bild.offsetWidth; bild.classList.add('byt'); }
    visa(); kor(true);
  }
  function klick(e) {
    const gor = e.target.closest('[data-gor]')?.dataset.gor || (e.target.closest('.film-bild') && !stilla ? 'spela' : '');
    if (gor === 'spela') { if (!slut()) kor(!spelar); }
    else if (gor === 'bak') till(!stilla && T - SCENER[scen].start > 1.5 ? scen : scen - 1); // en bit in i scenen: börja om den först
    else if (gor === 'nasta') { if (scen < SCENER.length - 1) till(scen + 1); else { T = LANGD; visa(); kor(false); } }
    else if (gor === 'om') { till(0); spelknapp.focus({ preventScroll: true }); }
    else if (gor === 'klar') klar?.();
  }
  const dold = () => { cancelAnimationFrame(id); id = 0; forra = performance.now(); ga(); };
  const matare = new ResizeObserver(() => {
    const b = bild.clientWidth, h = bild.clientHeight, ny = b && h ? `${b}x${h}x${devicePixelRatio}` : '';
    if (!ny || ny === storlek) return;
    storlek = ny; film.bygg(b, h); visa(); dold();
  });
  function stoppa() {
    if (stoppad) return; stoppad = true; spelar = false;
    cancelAnimationFrame(id); id = 0; matare.disconnect(); document.removeEventListener('visibilitychange', dold); rot.removeEventListener('click', klick);
    storlek = ''; film.slapp(); rot.remove();
  }
  rot.classList.toggle('stilla', stilla);
  rot.addEventListener('click', klick); document.addEventListener('visibilitychange', dold); matare.observe(bild);
  visa(); knapp();
  // För stillbilder och tester: hoppa(sek) pausar och ritar exakt den tidpunkten.
  stoppa.hoppa = (sek) => { if (stoppad) return; kor(false); T = klam(sek, 0, LANGD); visa(); knapp(); };
  stoppa.lage = () => ({ tid: T, scen, spelar, langd: LANGD, igang: id !== 0 });
  return stoppa;
}
