// Håller appen uppdaterad. GitHub Pages stämplar alla filer med tiden för senaste publiceringen, så det räcker
// att jämföra sidans egen tid med serverns. Omladdningen sker bara när den inte stör.
import { $ } from './bas.js';
import { dra, p, vald } from './spelplan.js';

const min = Date.parse(document.lastModified); // när den version som körs publicerades
let nyare = 0, somnade = 0, kollade = 0;

async function kolla() {
  if (document.visibilityState !== 'visible' || Date.now() - kollade < 4000) return;
  kollade = Date.now();
  try {
    const tid = Date.parse((await fetch('./', { method: 'HEAD', cache: 'no-store' })).headers.get('last-modified'));
    if (tid > min + 2000) nyare = tid;
  } catch { /* inget nät, prova nästa gång */ }
}
// vaknade: appen kom just fram igen, då stör det inte att ladda om ett parti som ligger på servern.
function uppdateraOmDetGar(vaknade = false) {
  if (!nyare || !$('ark').hidden) return;
  if ($('start').hidden && !(vaknade && !$('spel').hidden && p?.kod && !vald && !dra)) return;
  if (+sessionStorage.getItem('hs-forsokt') >= nyare) return; // servern hann inte med, fastna inte i omladdningar
  sessionStorage.setItem('hs-forsokt', nyare); location.reload();
}
document.addEventListener('visibilitychange', async () => {
  if (document.visibilityState !== 'visible') { somnade = Date.now(); return; }
  const lange = Date.now() - somnade > 5000, spel = p?.drag.length; await kolla(); uppdateraOmDetGar(lange && p?.drag.length === spel);
});
const rutin = async () => { await kolla(); uppdateraOmDetGar(); };
setTimeout(rutin, 3000); setInterval(rutin, 5 * 60000);

export { uppdateraOmDetGar };
