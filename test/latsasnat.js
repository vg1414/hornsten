// Låtsasserver för test: flikar i samma webbläsare delar rum via localStorage.
// Laddas bara med ?testnat i adressen.
export default function () {
  const uid = (sessionStorage.uid ??= 'u' + Math.random().toString(36).slice(2));
  const kanal = new BroadcastChannel('hornsten'), lyssnare = new Set();
  const las = (kod) => JSON.parse(localStorage.getItem('rum' + kod));
  const meddela = () => lyssnare.forEach((f) => f());
  kanal.onmessage = meddela;
  addEventListener('storage', meddela); // lagringen kan komma fram efter meddelandet
  return {
    uid,
    signal() {}, async sparaPush() {},
    las: async (kod) => las(kod),
    async skriv(kod, andring) {
      const rum = las(kod) || {};
      for (const [vag, v] of Object.entries(andring)) {
        const delar = vag.split('/'), sist = delar.pop();
        let o = rum;
        for (const d of delar) o = o[d] ??= {};
        if (delar[0] === 'drag' && o[sist]) throw new Error('PERMISSION_DENIED');
        if (v === null) delete o[sist]; else o[sist] = v;
      }
      localStorage.setItem('rum' + kod, JSON.stringify(rum));
      kanal.postMessage(1); setTimeout(meddela);
    },
    lyssna(kod, cb) { const f = () => cb(las(kod)); lyssnare.add(f); setTimeout(f); return () => lyssnare.delete(f); },
    narvaro(kod) { this.skriv(kod, { ['online/' + uid]: true }); return () => this.skriv(kod, { ['online/' + uid]: null }); },
  };
}
