// Nätdelen: ett rum per parti. Servern sparar bara deltagarna och listan med drag,
// varje mobil räknar själv fram brädet ur listan.
const SDK = 'https://www.gstatic.com/firebasejs/10.12.0/';
let lager;
// Slås på när reglerna i Firebase är uppdaterade för notiser.
export const NOTISER = true;

async function firebase() {
  const config = (await import('./firebase-config.js')).default;
  if (!config) throw new Error('Spel på var sin mobil är inte påkopplat än.');
  const [{ initializeApp }, A, D] = await Promise.all(['app', 'auth', 'database'].map((m) => import(`${SDK}firebase-${m}.js`)));
  const app = initializeApp(config), auth = A.getAuth(app), db = D.getDatabase(app);
  await auth.authStateReady();
  const uid = (auth.currentUser || (await A.signInAnonymously(auth)).user).uid;
  const rum = (kod, vag = '') => D.ref(db, `rum/${kod}${vag && '/' + vag}`);
  return {
    uid,
    skriv: (kod, andring) => D.update(rum(kod), andring),
    las: async (kod) => (await D.get(rum(kod))).val(),
    lyssna: (kod, cb) => D.onValue(rum(kod), (s) => cb(s.val())),
    // Väcker tjänsten som skickar notiser. Spelet fungerar även om den inte svarar.
    signal: (kod) => NOTISER && D.set(D.ref(db, 'signal/' + kod), Date.now()).catch(() => {}),
    sparaPush: (m) => D.set(D.ref(db, 'push/' + uid), m),
    taBortPush: () => D.remove(D.ref(db, 'push/' + uid)),
    // Säger till servern att markera oss som borta om uppkopplingen bryts.
    narvaro: (kod) => {
      const jag = rum(kod, `online/${uid}`);
      // "Framme" = appen syns på skärmen. Annars kan de andra säga till när det är ens tur.
      const satt = () => (document.visibilityState === 'visible' ? D.set(jag, true) : D.remove(jag)).catch(() => {});
      const av = D.onValue(D.ref(db, '.info/connected'), async (s) => {
        if (s.val()) { await D.onDisconnect(jag).remove(); satt(); }
      });
      document.addEventListener('visibilitychange', satt);
      return () => { av(); document.removeEventListener('visibilitychange', satt); D.onDisconnect(jag).cancel(); D.remove(jag); };
    },
  };
}

export async function anslut() {
  lager ??= (new URLSearchParams(location.search).has('testnat')
    ? import('../test/latsasnat.js').then((m) => m.default()) : firebase()).catch((e) => { lager = null; throw e; });
  return lager;
}

const TECKEN = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; // utan I och O, som liknar siffror
const nyKod = () => Array.from(crypto.getRandomValues(new Uint32Array(5)), (n) => TECKEN[n % TECKEN.length]).join('');

export async function skapaRum(namn) {
  const n = await anslut();
  for (let i = 0; ; i++) {
    const kod = nyKod();
    try {
      await n.skriv(kod, { vard: n.uid, skapad: Date.now(), [`spelare/${n.uid}`]: { namn, tid: Date.now() } });
      return kod;
    } catch (e) { if (i > 2) throw e; } // koden var upptagen, prova en ny
  }
}

export async function gaMed(kod, namn) {
  const n = await anslut(), rum = await n.las(kod);
  if (!rum?.vard) throw new Error('Det finns inget rum med den koden.');
  if (rum.spelare?.[n.uid]) return;
  if (rum.spel) throw new Error('Partiet har redan börjat. Är du med i det? Öppna spelet där du gick med, till exempel från hemskärmen.');
  if (Object.keys(rum.spelare || {}).length + (rum.bottar?.length || 0) >= 4) throw new Error('Rummet är fullt.');
  await n.skriv(kod, { [`spelare/${n.uid}`]: { namn, tid: Date.now() } });
}
