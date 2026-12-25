# Hörnsten

Ett brädspel för 2–4 spelare i mobilen. Man bygger ut sin färg hörn mot hörn och försöker få plats med så många bitar som möjligt.

**Spela:** https://vg1414.github.io/hornsten/

## Funktioner
- **Var sin mobil:** skapa ett rum, dela länken eller koden. Tappar någon nätet kommer den tillbaka till samma parti.
- **Dina partier:** flera partier samtidigt, i en lista på startsidan med motståndare, vems tur det är och hur länge sedan det senaste draget lades. Uppdateras av sig själv.
- **Flera enheter:** en engångskod gör en annan enhet till samma spelare med samma lista.
- **Utmana någon:** välj 2–4 spelare och skicka en länk. Mottagarna behöver inte ha spelet. Partiet startar när alla har svarat, eller med datorspelare på de tomma platserna. Obesvarade ligger kvar i sju dygn. Lagras som `spel/utmaning` i rummet.
- **Notis när det är din tur:** slås på från startsidan. På iPhone måste spelet ligga på hemskärmen.
- **Chatt:** en per parti på var sin mobil, med prick för olästa och notis till den som inte har spelet framme.
- **Påminn:** skickar en notis till den som står på tur men inte har spelet framme. Tidigast en timme efter senaste draget, sedan högst var tolfte timme per parti. Spärren ligger i tjänsten.
- **Regelfilm:** 50 sekunder, ritad live med spelets egna bitar (`js/film.js`, `film.css`), under Regler.
- **Samma mobil:** skicka runt mobilen. Partierna sparas var för sig och fungerar utan internet.
- **Datorspelare** i tre nivåer på valfria platser.
- Dra biten till brädet eller tryck på den. Rotera, vänd, lägg. Otillåtna lägen förklaras direkt.

## Regler
- 21 bitar per färg (alla former med 1–5 rutor), bräde 20 × 20, medsols turordning.
- Första biten täcker färgens hörn. Därefter: hörn mot hörn med egen färg, aldrig kant mot kant.
- Den som kan lägga måste lägga. Partiet slutar när ingen färg kan lägga.
- Poäng: −1 per ruta kvar, +15 om alla lagts, +5 till om den minsta lades sist.
- Två spelare har två färger var. Tre spelare turas om med den fjärde färgen, som inte räknas.

## Teknik
Vanlig HTML, CSS och JavaScript utan byggsteg.
- `js/regler.js` regelmotorn, `js/dator.js` datorspelaren, `js/glas.js` ritar bitarna, `js/nat.js` rummen, `js/partier.js` raderna i partilistan, `js/app.js` skärmen.
- Firebase Realtime Database sparar bara deltagare och listan med drag. Varje mobil räknar själv fram brädet.
- `database.rules.json` klistras in i Firebase, `js/firebase-config.js` fylls i med projektets värden.
- `admin.html` med `js/admin.js`: fristående översikt över partierna. Bara enheter vars id finns under `admin/` i databasen får läsa.
- `test/ikoner.cjs` ritar ikonerna.
- `tjanst/`: notiser när det är ens tur. Körs på Oracle-servern i `/opt/hornsten` som systemd-tjänsten `hornsten`, avskild från Bokis och kc-notify (minnestak 120 MB, lägst prioritet). Lyssnar på Firebase, inget är öppet utåt. Lägger också datorspelarnas drag när alla mobiler är stängda. Städar var sjätte timme: färdiga partier och aldrig startade rum raderas efter ett dygn utan aktivitet, övergivna partier efter 14 dygn. Logg: `journalctl -u hornsten`. Pi:n når servern med nyckeln `~/.ssh/oracle-bokis` (David har valt att behålla den där). Ta bort: `sudo systemctl disable --now hornsten`.

## Test
- `npm test`: reglerna mot ett oberoende facit.
- `node test/webb.test.cjs <port> <bildmapp>`: spelar appen i Chromium, även var sin mobil mot en låtsasserver.
- `node test/partier.test.cjs <port> <bildmapp>`: partilistan och byte av enhet mot en låtsasserver.
- `node test/byte.test.cjs <port>`: att två enheter blir samma spelare i riktiga Firebase.
- `node test/chatt.test.cjs <port>`, `node test/utmaning-firebase.test.cjs <port>` och `node test/nyaregler.test.cjs <port>`: chatten, enhetsbytet, utmaningar och säkerhetsreglerna i riktiga Firebase.
- `node test/utmaning.test.cjs <port> <bildmapp>` och `node test/delad.test.cjs <port> <bildmapp>`: utmaningar, och den delade färgen vid tre spelare.
- `node test/film.test.cjs [bildmapp]`: regelfilmen, inklusive att allt den visar stämmer med regelmotorn.
- `node test/firebase.test.cjs <port> <bildmapp>`: spelar ett parti mot riktiga Firebase och provar säkerhetsreglerna.
- `node test/notiskedja.test.cjs <port>`: provar notiskedjan genom Firebase och tjänsten.
