# Ändringar

## 2026-12-25
- Första versionen: regler, datorspelare, spel på samma mobil och var sin mobil (Firebase kopplas på när projektet finns).
- Firebase-inställningarna tillagda och ett test mot den riktiga servern (`test/firebase.test.cjs`).
- Var sin mobil är påkopplat och testat mot Firebase: helt parti, ny omgång och säkerhetsreglerna.
- Publicerat på https://vg1414.github.io/hornsten/.
- Ny ikon (ett H av tre glasbitar) och delningsbild. Mer liv: tryckvåg, splitter och ljusglimt när en bit läggs, turbanderoll, färgat sken runt brädet, segerregn och ljussvep på startsidan.
- Regler har fått en egen knapp på startsidan och ett frågetecken i spelet. Knapp för att gå tillbaka till sitt rum.
- Knappen "Säg till" skickar ett meddelande med länken till den som står på tur men inte har spelet framme. Ingen server och ingen kvot. Automatiska notiser via Pi:n eller Cloudflare valdes bort.
- Knappen "Till startsidan" i resultatrutan.
- Guide för att installera spelet på iPhone, Android och dator. Samma färg på alla val på startsidan.
- Automatiska notiser när det är ens tur, med knapp på startsidan. Skickas av en avskild tjänst på Oracle-servern, som också lägger datorspelarnas drag när alla stängt appen.
- Alla filer sparas vid första besöket, så att spel på samma mobil säkert fungerar utan nät. Test: `test/offline.test.cjs`.
- Städning i Firebase: färdiga partier och rum som inte används raderas av tjänsten.
- Notiser bekräftade på riktig iPhone.
- En testnotis skickas när man slår på notiser (tidigare kunde det komma två). Därefter visas bara en liten rad där man kan stänga av dem.
- Notiser slås på och av med en strömbrytare.
- iPhone: namnen överst ligger under systemets glasoskärpa, och inget flyttar sig när man går med i ett rum eller partiet startar.
- "Dina partier" på startsidan: flera partier samtidigt, med motståndare, poäng och vems tur det är. "Till startsidan" och bakåtpilen i rummet lämnar inte längre partiet, det görs med krysset i listan.
- Flera partier på samma mobil sparas var för sig i stället för att skrivas över.
- Förberett men avstängt: engångskod för att använda samma spelare på flera enheter, och ifyllning av äldre partier i listan. Väntar på nya regler i Firebase och uppdaterad tjänst på Oracle.
- Knappen "Säg till" är borttagen, notiserna gör samma jobb.
- Ljudet slås av och på med en högtalare i menyns hörn i stället för en stor knapp.
- Förberett men avstängt: chatt per parti med prick för olästa och notiser. I partier på var sin mobil tar pratbubblan frågetecknets plats, reglerna finns kvar i menyn.
- Partilistan visar hur länge sedan det senaste draget lades i stället för poängen.
- Fristående adminsida (`admin.html`) som visar partier och spelare. Kräver att enheten är godkänd i Firebase, och läser inga chattar.
- Chatten, tiden sedan senaste draget, adminsidan och samma spelare på flera enheter är påslagna: reglerna ligger i Firebase och tjänsten på Oracle är uppdaterad.
