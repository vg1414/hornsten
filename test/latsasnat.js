// Låtsasserver för test: flikar i samma webbläsare delar rum via localStorage.
// Laddas bara med ?testnat i adressen.
export default async function () {
  if (sessionStorage.seg) await new Promise((r) => setTimeout(r, +sessionStorage.seg)); // låtsas att nätet är segt
  const uid = (sessionStorage.uid ??= 'u' + Math.random().toString(36).slice(2));
  const kanal = new BroadcastChannel('hornsten'), lyssnare = new Set();
  const las = (kod) => JSON.parse(localStorage.getItem('rum' + kod));
  const meddela = () => lyssnare.forEach((f) => f());
  kanal.onmessage = meddela;
  addEventListener('storage', meddela); // lagringen kan komma fram efter meddelandet
  return {
    uid,
    vakna() {}, async meddela(dag, m) { const k = 'brev' + uid + dag; if (localStorage.getItem(k)) throw new Error('PERMISSION_DENIED'); localStorage.setItem(k, JSON.stringify({ ...m, tid: Date.now() })); },
    lyssnaNotis(id, cb) { const f = () => { const v = localStorage.getItem('harnotis' + id); cb(v === null ? undefined : v === 'true'); }; lyssnare.add(f); setTimeout(f); return () => lyssnare.delete(f); },
    async lagg(kod, vag, text) { return this.skriv(kod, { [vag]: text, senast: Date.now() }); },
    signal() {}, async sparaPush() {}, async taBortPush() {}, async paminn(kod) { localStorage.setItem('paminnd', (localStorage.getItem('paminnd') || '') + kod + ' '); }, async senast(kod) { return this.skriv(kod, { senast: Date.now() }); }, async sparaPush() {},
    async mina(kod, tid) { const m = las('mina' + uid) || {}; if (tid) m[kod] = tid; else delete m[kod]; localStorage.setItem('rummina' + uid, JSON.stringify(m)); kanal.postMessage(1); setTimeout(meddela); },
    lyssnaMina(cb) { const f = () => cb(las('mina' + uid) || {}); lyssnare.add(f); setTimeout(f); return () => lyssnare.delete(f); },
    lyssnaChatt(kod, antal, cb) { const f = () => cb((las('chatt' + kod) || []).slice(-antal)); lyssnare.add(f); setTimeout(f); return () => lyssnare.delete(f); },
    async skickaChatt(kod, text) { const l = las('chatt' + kod) || []; l.push({ id: 'm' + l.length, uid, text, tid: Date.now() }); localStorage.setItem('rumchatt' + kod, JSON.stringify(l)); kanal.postMessage(1); setTimeout(meddela); },
    async chattLast(kod) { return this.skriv(kod, { ['last/' + uid]: Date.now() }); },
    async skapaFlytt(namn) { localStorage.rumflytt = JSON.stringify({ uid, namn }); return 'ABCDEFGH'; },
    async taOver(k) { const v = las('flytt'); if (!v || k !== 'ABCDEFGH') throw new Error('Koden stämmer inte eller har gått ut.'); localStorage.removeItem('rumflytt'); sessionStorage.uid = v.uid; return v.namn; },
    las: async (kod) => las(kod),
    // En i taget: varje flik skriver hela rummet, annars kan två samtidiga skrivningar ta ut varandra.
    skriv: (kod, andring) => navigator.locks.request('rum' + kod, async () => {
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
      await new Promise((r) => setTimeout(r, 25)); // hinner fram till de andra flikarna
    }),
    lyssna(kod, cb) { const f = () => cb(las(kod)); lyssnare.add(f); setTimeout(f); return () => lyssnare.delete(f); },
    narvaro(kod) { this.skriv(kod, { ['online/' + uid]: true }); return () => this.skriv(kod, { ['online/' + uid]: null }); },
  };
}
