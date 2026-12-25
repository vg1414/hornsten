// Bilderna på startsidan och i reglerna.
import { $ } from './bas.js';
import { duk, ritaBit, ritaMotiv } from './glas.js';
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
function ritaRegelbild() {
  const c = $('regelbild'), b = c.clientWidth, x = duk(c, b, 130), r = 20;
  const bild = (mx, celler, lage, text) => {
    x.save(); x.translate(mx - 2 * r, 8);
    ritaBit(x, [[0, 0], [0, 1], [1, 1]], r, 3); ritaBit(x, celler, r, 3, { lage }); x.restore();
    x.fillStyle = '#a3a19c'; x.font = '13px system-ui'; x.textAlign = 'center'; x.fillText(text, mx, 122);
  };
  bild(b * 0.27, [[2, 2], [3, 2], [3, 3]], 'lagd', 'Hörn mot hörn: ja');
  bild(b * 0.75, [[2, 1], [2, 2], [3, 2]], 'nej', 'Kant mot kant: nej');
}

export { ritaHjalte, ritaRegelbild };
