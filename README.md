# Hörnsten

Ett brädspel för 2–4 spelare i mobilen. Man bygger ut sin färg hörn mot hörn och försöker få plats med så många bitar som möjligt.

**Spela:** https://vg1414.github.io/hornsten/

## Funktioner
- **Var sin mobil:** skapa ett rum, dela länken eller koden. Tappar någon nätet kommer den tillbaka till samma parti.
- **Dina partier:** flera partier samtidigt, i en lista på startsidan med motståndare, vems tur det är och hur länge sedan det senaste draget lades. Uppdateras av sig själv.
- **Flera enheter:** en engångskod gör en annan enhet till samma spelare med samma lista.
- **Utmana direkt:** de man spelat med förut väljs vid namn, utan länk. `spel/utmaning/bjudna` i rummet säger vilka, tjänsten skickar notisen (som öppnar appen, inte webbläsaren) och lägger rummet i deras `mina`. Inga egna regler behövs i Firebase.
- **Vanligt eller snabbt:** snabbt spel har 14 × 14 rutor och 11 bitar per färg, ungefär hälften så många drag. Väljs när man startar och sparas som `spel/snabbt` i rummet. Bitarna och storleken står överst i `js/regler.js`.
- **Utmana någon:** välj 2–4 spelare och skicka en länk. Mottagarna behöver inte ha spelet. Partiet startar när alla har svarat, eller med datorspelare på de tomma platserna. Obesvarade ligger kvar i sju dygn. Lagras som `spel/utmaning` i rummet.
- **Notis när det är din tur:** slås på från startsidan (raden visas också för den som väntar på svar på en utmaning utan att ha notiser på). På iPhone måste spelet ligga på hemskärmen.
- **Chatt:** en per parti på var sin mobil, med prick för olästa och notis till den som inte har spelet framme.
- **Påminn (klockan bredvid Lägg):** skickar en notis till den som står på tur men inte har spelet framme. Tidigast fem minuter efter senaste draget, sedan högst var femte minut per parti (`PAMINN_PAUS`). Spärren ligger i tjänsten.
- **Regelfilm:** 50 sekunder, ritad live med spelets egna bitar (`js/film.js`, `film.css`), under Regler.
- **Rummet och samma mobil:** varje spelare har en egen glasbit i sin färg. Den som kommer in glider på plats, inget annat rör sig. Är ni två visas båda färgerna.
- **Utmaningen som en kedja:** en bit per spelare, hörn mot hörn. De som inte har svarat är streckade, och den som antar ser sin bit landa.
- **Resultatet:** bitarna som blev kvar ramlar in medan poängen räknas, med krona till vinnaren.
- **Menyn i partiet** visar hur många rutor var och en har fått ut på brädet.
- **Regler:** sex små rörliga bilder med en mening var (`js/regelbild.js`).
- **Bitar kvar:** tryck på ett namn i partiet för att se vad den spelaren har kvar.
- **Samma mobil:** skicka runt mobilen. Partierna sparas var för sig och fungerar utan internet.
- **Datorspelare** i tre nivåer på valfria platser.
- **Rutor kvar totalt:** är ni två står summan av båda färgerna på var sida om "Din tur", din egen till vänster på var sin mobil.
- Dra biten till brädet. Tryck på biten för att rotera, håll inne för att vända eller vrid med två fingrar, i hyllan, på brädet och medan man drar (samma grepp som i Passbit). På dator: R och F, och Enter på en bit i hyllan ställer ut den. Otillåtna lägen förklaras direkt.

## Regler
- 21 bitar per färg (alla former med 1–5 rutor), bräde 20 × 20, medsols turordning.
- Första biten täcker färgens hörn. Därefter: hörn mot hörn med egen färg, aldrig kant mot kant.
- Den som kan lägga måste lägga. Partiet slutar när ingen färg kan lägga.
- Poäng: −1 per ruta kvar, +15 om alla lagts, +5 till om den minsta lades sist.
- Två spelare har två färger var. Tre spelare turas om med den fjärde färgen, som inte räknas.

## Teknik
Vanlig HTML, CSS och JavaScript utan byggsteg.
- `js/app.js` startar, `js/bas.js` små hjälpare, `js/skal.js` vyer, svep för att backa och bottenark, `js/spelplan.js` själva partiet.
- `js/lokal.js` samma mobil, `js/rum.js` var sin mobil och lobbyn, `js/utmaning.js`, `js/chatt.js`, `js/partilista.js`, `js/enhet.js`, `js/bilder.js` (startsidan och menyn), `js/delar.js` (delat mellan vyerna: spelarraden, kodens brickor, kronan, kedjan), `js/fest.js` (inlåst, bonusar och finalen, spelas upp i kö), `js/uppdatera.js` laddar om appen när en ny version är publicerad.
- `js/regler.js` regelmotorn, `js/dator.js` datorspelaren, `js/partier.js` ren logik som även tjänsten använder, `js/glas.js` ritar bitarna, `js/nat.js` Firebase.
- Firebase Realtime Database sparar bara deltagare och listan med drag. Varje mobil räknar själv fram brädet.
- `database.rules.json` klistras in i Firebase, `js/firebase-config.js` fylls i med projektets värden.
- `admin.html` med `js/admin.js`: fristående översikt över partierna. Bara enheter vars id finns under `admin/` i databasen får läsa.
- `js/besok.js` räknar spelarna en gång per dag och enhet, utan namn, och `js/kontakt.js` är Skriv till David. Båda läses i den gemensamma adminsidan (repot spelkollen), som också importerar `js/regler.js`, `js/partier.js` och `js/firebase-config.js` härifrån.
- `test/ikoner.cjs` ritar ikonerna.
- `tjanst/`: notiser när det är ens tur. Körs på Oracle-servern i `/opt/hornsten` som systemd-tjänsten `hornsten`, avskild från Bokis och kc-notify (minnestak 120 MB, lägst prioritet). Lyssnar på Firebase, inget är öppet utåt. Lägger också datorspelarnas drag när alla mobiler är stängda. Städar var sjätte timme: färdiga partier och aldrig startade rum raderas efter ett dygn utan aktivitet, övergivna partier efter 14 dygn. Logg: `journalctl -u hornsten`. Pi:n når servern med nyckeln `~/.ssh/oracle-bokis` (David har valt att behålla den där). Sedan 2026-12-26 startar `tjanst/start.js` även Passbits notiser (`/opt/passbit`, repot passbit) i samma program. Ta bort: `sudo systemctl disable --now hornsten`. Det stänger av notiserna i båda spelen.

## Test
- `test/fest.html` (https://vg1414.github.io/hornsten/test/fest.html): prova festeffekterna med knappar. Rör aldrig riktiga partier.
- `node test/kor.cjs`: snabbt, ungefär en minut. Räcker för små ändringar.
- `node test/kor.cjs chatt`: bara testerna vars namn innehåller ordet.
- `node test/kor.cjs allt`: allt utan nät, ungefär tre och en halv minut. Före större ändringar.
- `node test/kor.cjs vyer`: rummet, samma mobil, utmaningen, menyn, reglerna och resultatet. `node test/kor.cjs vrid`: vridningen med pekhändelser.
- `node test/kor.cjs firebase`: mot riktiga Firebase, när `js/nat.js`, reglerna eller tjänsten ändrats. Testspelarna heter något på §, så att adminsidan hoppar över dem.
