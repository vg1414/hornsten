// Nätdelen: ett rum per parti. Servern sparar bara deltagarna och listan med drag,
// varje mobil räknar själv fram brädet ur listan.
const SDK = 'https://www.gstatic.com/firebasejs/10.12.0/';
let lager;
// Slås på när reglerna i Firebase är uppdaterade för notiser.
export const NOTISER = true;
// Slås på när reglerna för mina, flytt och chatt ligger i Firebase: chatten, tiden för senaste draget, och listan som följer med mellan enheter.
export const SYNK = true;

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
    // Draget och tiden sparas i samma steg, så att ingen hinner se det nya draget med den gamla tiden.
    lagg: (kod, vag, text) => D.update(rum(kod), { [vag]: text, senast: D.serverTimestamp() }),
    las: async (kod) => (await D.get(rum(kod))).val(),
    lyssna: (kod, cb) => D.onValue(rum(kod), (s) => cb(s.val())),
    // Efter att mobilen sovit kan uppkopplingen vara död utan att det märks. Då börjar vi om direkt.
    vakna: () => { D.goOffline(db); D.goOnline(db); },
    async rakna(dag, uppgifter, forsta) { // räknar spelaren till adminsidan, med ett vanligt anrop i stället för en öppen anslutning
      const nu = { '.sv': 'timestamp' }, svar = await fetch(`${config.databaseURL}/.json?auth=${await auth.currentUser.getIdToken()}`, { method: 'PATCH', body: JSON.stringify({
        ...(forsta ? { [`besok/${uid}/forst`]: nu } : {}), [`besok/${uid}/senast`]: nu, ...Object.fromEntries(Object.entries(uppgifter).map(([k, v]) => [`besok/${uid}/${k}`, v])), [`dagar/${dag}/${uid}`]: true }) });
      return svar.ok;
    },
    meddela: (dag, m) => D.set(D.ref(db, `meddelanden/${uid}/${dag}`), { ...m, tid: D.serverTimestamp() }),
    // Väcker tjänsten som skickar notiser. Spelet fungerar även om den inte svarar.
    signal: (kod) => NOTISER && D.set(D.ref(db, 'signal/' + kod), Date.now()).catch(() => {}),
    // Har spelaren notiser på? Tjänsten håller listan. Svarar inte databasen (äldre regler) vet vi inte: undefined.
    lyssnaNotis: (uid, cb) => D.onValue(D.ref(db, 'harnotis/' + uid), (s) => cb(s.val() === true), () => cb(undefined)),
    // Samma väg som signal, men ett negativt tal betyder påminnelse. Tjänsten håller spärren.
    paminn: (kod) => D.set(D.ref(db, 'signal/' + kod), -Date.now()),
    senast: (kod) => SYNK && D.set(rum(kod, 'senast'), D.serverTimestamp()).catch(() => {}), // när det senaste draget lades
    sparaPush: (m) => D.set(D.ref(db, 'push/' + uid), m),
    taBortPush: () => D.remove(D.ref(db, 'push/' + uid)),
    // Vilka rum jag är med i, så att alla enheter med samma spelare har samma lista.
    mina: (kod, tid) => SYNK && D.set(D.ref(db, `mina/${uid}/${kod}`), tid).catch(() => {}),
    lyssnaMina: (cb) => D.onValue(D.ref(db, 'mina/' + uid), (s) => cb(s.val() || {}), () => {}),
    // Chatten ligger utanför rummet, så att den inte skickas med varje gång ett drag läggs.
    lyssnaChatt: (kod, antal, cb) => D.onValue(D.query(D.ref(db, 'chatt/' + kod), D.orderByKey(), D.limitToLast(antal)), (s) => {
      const l = []; s.forEach((m) => { l.push({ id: m.key, ...m.val() }); }); cb(l);
    }, () => {}),
    async skickaChatt(kod, text) {
      await D.set(D.push(D.ref(db, 'chatt/' + kod)), { uid, text, tid: D.serverTimestamp() });
      D.set(D.ref(db, 'chattsignal/' + kod), D.serverTimestamp()).catch(() => {}); // väcker notisen
    },
    chattLast: (kod) => D.set(rum(kod, 'last/' + uid), D.serverTimestamp()),
    // En engångskod som gör en annan enhet till samma spelare. Reglerna låter den gälla i tio minuter.
    async skapaFlytt(namn) {
      const k = nyKod(8);
      await D.set(D.ref(db, 'flytt/' + k), { uid, token: auth.currentUser.refreshToken, namn, tid: D.serverTimestamp() });
      return k;
    },
    async taOver(k) {
      const v = await D.get(D.ref(db, 'flytt/' + k)).then((s) => s.val(), (e) => { if (/permission/i.test(e.message + e.code)) return null; throw e; });
      if (!v) throw new Error('Koden stämmer inte eller har gått ut.');
      if (v.uid === uid) throw new Error('Koden kommer från den här enheten. Skriv in den på den andra.');
      await D.remove(D.ref(db, 'push/' + uid)).catch(() => {}); // annars får den gamla spelaren notiser hit
      await D.remove(D.ref(db, 'flytt/' + k)); // före bytet: efter utloggningen nekas raderingen och koden skulle gå att använda igen
      await bytSpelare(A, auth, config.apiKey, v.uid, v.token);
      return v.namn;
    },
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

// Firebase läser den inloggade spelaren ur webbläsarens lagring vid nästa sidladdning.
export async function bytSpelare(A, auth, apiKey, uid, refreshToken) {
  await A.signOut(auth);
  localStorage.setItem(`firebase:authUser:${apiKey}:[DEFAULT]`, JSON.stringify({
    uid, emailVerified: false, isAnonymous: true, providerData: [], apiKey, appName: '[DEFAULT]',
    stsTokenManager: { refreshToken, accessToken: '', expirationTime: 0 },
  }));
}

export const vakna = async () => { if (lager) (await lager).vakna(); }; // bara om vi redan har anslutit

export async function anslut() {
  lager ??= (new URLSearchParams(location.search).has('testnat')
    ? import('../test/latsasnat.js').then((m) => m.default()) : firebase()).catch((e) => { lager = null; throw e; });
  return lager;
}

const TECKEN = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; // utan I och O, som liknar siffror
const nyKod = (langd = 5) => Array.from(crypto.getRandomValues(new Uint32Array(langd)), (n) => TECKEN[n % TECKEN.length]).join('');

export async function skapaRum(namn, utmana = 0, snabbt = false, bjudna = []) { // bjudna: uid för dem som ska få en notis // utmana: antal spelare om rummet är en utmaning
  const n = await anslut();
  for (let i = 0; ; i++) {
    const kod = nyKod();
    try {
      await n.skriv(kod, { vard: n.uid, skapad: Date.now(), [`spelare/${n.uid}`]: { namn, tid: Date.now() } });
      if (utmana || snabbt) await n.skriv(kod, { spel: { ...(snabbt ? { snabbt } : {}), ...(utmana ? { utmaning: { antal: utmana, ...(bjudna.length ? { bjudna: Object.fromEntries(bjudna.map((u) => [u, true])) } : {}) } } : {}) } });
      if (bjudna.length) await n.signal(kod); // tjänsten skickar notisen och lägger utmaningen i deras lista
      return kod;
    } catch (e) { if (i > 2) throw e; } // koden var upptagen, prova en ny
  }
}

export async function gaMed(kod, namn) {
  const n = await anslut(), rum = await n.las(kod);
  if (!rum?.vard) throw new Error('Det finns inget rum med den koden.');
  if (rum.spelare?.[n.uid]) return;
  const u = rum.spel?.utmaning, antal = Object.keys(rum.spelare || {}).length;
  if (u?.avbruten) throw new Error('Utmaningen är tillbakadragen.');
  if (u && (rum.spel.deltagare || antal >= u.antal)) throw new Error('Alla platser är tagna.');
  if (rum.spel?.deltagare) throw new Error('Partiet har redan börjat. Är du med i det? Öppna spelet där du gick med, till exempel från hemskärmen.');
  if (antal + (rum.bottar?.length || 0) >= 4) throw new Error('Rummet är fullt.');
  await n.skriv(kod, { [`spelare/${n.uid}`]: { namn, tid: Date.now() } });
  if (u) n.signal(kod); // utmanaren får en notis när alla är med
}
