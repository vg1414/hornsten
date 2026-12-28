// Bilderna på startsidan och i menyn.
import { $ } from './bas.js';
import { bitBild, duk, ritaBit, ritaMotiv } from './glas.js';
import { stilla } from './effekter.js';

let hjalteNr = 0;
function ritaHjalte(fran = 0) { // bitarna faller på plats, sedan sveper ljus genom glaset då och då
  const c = $('hjalte'), t0 = performance.now(), nr = ++hjalteNr, bild = document.createElement('canvas');
  let klar = false, b, h, x;
  const steg = (nu) => {
    if (nr !== hjalteNr || !c.clientWidth) return;
    const ms = nu - t0;
    if (!klar) {
      const t = stilla ? 1 : Math.min(1, fran + Math.max(0, ms) / 1500);
      b = c.clientWidth; h = c.clientHeight; x = duk(c, b, h); x.save(); ritaMotiv(x, b, h, t); x.restore();
      if (t === 1) { klar = true; bild.width = c.width; bild.height = c.height; bild.getContext('2d').drawImage(c, 0, 0); if (stilla) return; }
    } else {
      const s = ((ms - 1500) % 4200) / 1300;
      if (s < 1.1) {
        x.globalCompositeOperation = 'copy'; x.drawImage(bild, 0, 0, b, h); x.globalCompositeOperation = 'source-atop';
        const m = -h + s * (b + 2 * h), g = x.createLinearGradient(m - 70, 0, m + 70, 70);
        g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,.62)'); g.addColorStop(1, 'rgba(255,255,255,0)');
        x.fillStyle = g; x.fillRect(0, 0, b, h); x.globalCompositeOperation = 'source-over';
      }
    }
    requestAnimationFrame(steg);
  };
  requestAnimationFrame(steg);
}
// Regler visar grundregeln, hörn mot hörn. Installera visar en bit på väg ner.
for (const [id, bitar] of [['tillRegler', [[[0, 0], [0, 1], [1, 1]], [[2, 2], [3, 2], [3, 3]]]], ['installera', [[[0, 0], [1, 0], [2, 0], [1, 1], [1, 2]]]]]) {
  const r = id === 'tillRegler' ? 9 : 11, ruta = document.createElement('span'); ruta.className = 'kbild'; ruta.setAttribute('aria-hidden', 'true');
  for (const b of bitar) { const c = bitBild(b, r, id === 'tillRegler' ? 2 : 0); c.style.left = b[0][0] * r + 'px'; c.style.top = b[0][1] * r + 'px'; ruta.append(c); }
  $(id).append(ruta);
}
// Menyns knappar: små bräden med spelets egna bitar.
function ritaMenybilder() {
  const bild = (id, rita) => { const c = $(id), b = c.clientWidth, h = c.clientHeight; if (b) rita(duk(c, b, h), b, h); };
  bild('menyRegler', (x, b, h) => { const r = h / 5; x.translate((b - 4 * r) / 2, r / 2); ritaBit(x, [[0, 0], [0, 1], [1, 1]], r, 3); ritaBit(x, [[2, 2], [2, 3], [3, 2]], r, 3); });
  bild('menyStart', (x, b, h) => { x.translate(0, 4); ritaMotiv(x, b, h - 8); });
}

export { ritaHjalte, ritaMenybilder };
