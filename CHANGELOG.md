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
- Knappen "Påminn" skickar en notis till den som dröjer med sitt drag, med spärr mot för många.
- Var sin mobil och Samma mobil har fått bilder och en kort förklaring på startsidan.
- Regelfilm: knappen "Se filmen" under Regler förklarar reglerna i rörliga bilder.
- Utmana någon: en länk för 2, 3 eller 4 spelare som mottagaren öppnar utan att installera något. Notis till utmanaren när alla har svarat.
- Den fjärde färgen vid tre spelare märks ut som delad och utan poäng varje gång den läggs.
- Efter första draget får den som saknar notiser veta att de finns, en gång.
- Nya knappar: huvudknapparna ser ut som spelets glasbitar, övriga har en tunn kant.
- Rutan "Starta ändå" har tydligare val med ikon och förklaring.
- Menyvalet att låta datorn spela för någon som är borta är borttaget.
- Koden är uppdelad i mindre filer och testerna körs samtidigt med ett kommando. Spelet fungerar som förut.
- Påminn-knappen kan inte längre blinka till precis efter ett drag: draget och tiden sparas i samma steg.
- Adminsidan hoppar över testpartier.
- Att gå till startsidan medan en bit landar ger inte längre ett fel i bakgrunden.
- Adminsidan visar inte längre tomma rum som "Kunde inte läsas".
- Adminsidan: "Framme just nu" heter nu "Spelar just nu".
- Partilistan visar hur länge en utmaning eller ett rum har väntat.
- Partilistan är uppdelad i Pågår, Väntar på spelare och Slut när det finns mer än en sort.
- Grön lampa vid namnet när motspelaren har partiet öppet, både i partiet och i partilistan.
- Bitarna som lagts sedan ens förra drag skimrar svagt, i den ordning de lades.
- Partilistan kan inte längre visa en gammal "Din tur": läget tas från partiet man lämnar och bekräftas av servern. Snabbare återanslutning när appen vaknar.
- Tillbakapil uppe till vänster i partiet, så att man inte behöver gå via menyn till startsidan.
- Påminn-knappen syns hela tiden när man väntar på någon som är borta, och berättar när det går att påminna.
- Påminn är nu en liten klocka bredvid Lägg, nedtonad tills det går att påminna igen.
- Det går att påminna var femte minut (tidigare en timme och sedan var tolfte).
- Tryck på ett namn i partiet för att se vilka bitar den spelaren har kvar.
- Bitarna i rutan "kvar" är grupperade efter storlek.
- Mer luft mellan tillbakapilen och namnen.

## 2026-12-26
- Snabbt spel: välj Vanligt eller Snabbt när du startar, på samma mobil eller var sin mobil. Mindre bräde (14 × 14) och 11 bitar per färg.
- Rättat: öppnade man två partier med lika många drag efter varandra kunde hyllan visa fel bitar.
- Appen uppdaterar sig själv till senaste versionen när den öppnas eller vaknar, utan att störa ett pågående drag.
- Provat på riktigt: en öppen sida märker nästa publicering och laddar om sig själv.
- Mer fest: frost när en färg låses in, guld för +15 och +5, och när partiet är slut rasar förlorarnas bitar av brädet.
- Finalen visar bara hur många poäng det skilde, utan omdömen.
- Provsida för effekterna: `test/fest.html`. Frosten går nu bakom texten.
- Ny frost: bitarna bleknar till is och isfjädrar växer in från kanterna.
- Frosten syns nu även bakom textrutan.
- Utmana någon man spelat med förut utan länk: välj namnet, så får den en notis som öppnar appen och utmaningen i sin lista.
- Den som öppnar en länk i Safari på iPhone får veta hur utmaningen öppnas i appen i stället.
- "Spela på flera enheter" (tidigare "Spelar du redan på en annan enhet?") förklarar vad det är och hur man gör.
- iPhone: "Flytta partierna till appen" i webbläsaren och "Har du partier i webbläsaren?" i appen, med steg för steg. Varje sida visar bara sin halva.
- Kodrutan förstår både rumskoden och koden för att flytta partier, och säger vad man gör om partiet är fullt och man redan är med.
- Klockan är grå om motspelaren inte har notiser på, och säger det när man trycker.
- Tjänsten på Oracle startar nu även Passbits notiser i samma program (`tjanst/start.js`), så att servern bara behöver köra Node en gång. Hörnsten fungerar som förut.

## 2026-12-27
- Den grå klockan är påslagen: regeln för vilka som har notiser ligger i Firebase och tjänsten på Oracle är uppdaterad.
- Räknare för hur många som spelar (utan namn) och Skriv till David på startsidan, högst fem meddelanden per dag. Siffrorna och meddelandena visas i Spelkollen.
- Skriv till David ser ut som ett brev med frimärke, som flyger iväg när man skickar.
- Bitarna vrids som i Passbit: tryck på biten för att rotera, håll inne för att vända, eller vrid med två fingrar. Fungerar i hyllan, på brädet och medan man drar, och biten följer fingrarna mjukt.
- Rättat: ett tryck på Rotera eller Lägg strax efter att man dragit en bit kunde försvinna.
- Rummet, utmaningen och Samma mobil har fått liv: varje spelare får en egen glasbit i sin färg, koden visas som brickor, och den som kommer in glider på plats.
- Utmaningen visas som en kedja av bitar, hörn mot hörn. Den som antar ser sin bit landa.
- Resultatet: bitarna som blev kvar ramlar in medan poängen räknas, och vinnaren får en krona. Bonusarna står under varandra. Den som väntar på nästa omgång ser vem som kan starta den.
- Menyn i partiet visar hur många rutor var och en har på brädet, och knapparna har fått bilder.
- Reglerna är sex korta kort med rörliga bilder i stället för lång text.
- Raden om notiser finns nu bara på startsidan, och för den som väntar på svar på en utmaning och inte har slagit på notiser.

## 2026-12-28
- Tydligare knappar: det man trycker på är ljusare och upphöjt, skrivfält och val är nedsänkta. Regler och Installera har fått färg och bild.
- "Dina partier" är omgjord: motspelarens bit och färg till vänster, läget och en pil till höger (grönt din tur, guld vinst, grått väntan). Mot en enda motspelare står det "Väntar" i stället för namnet en gång till.
- Svep åt höger från skärmens vänstra kant för att backa, till exempel från ett parti till startsidan. Vyn följer fingret och fjädrar tillbaka om man ångrar sig. Tillbakapilen finns kvar.

## 2026-12-30
- Är ni två visas hur många rutor var och en har kvar totalt, båda färgerna ihop, på var sida om "Din tur".
- Ett tryck på en bit i hyllan roterar den i stället för att ställa ut den på brädet. Man drar den dit man vill ha den, och första gången visas ett tips om det.
- Meddelanden under partiet visas mitt på brädet, så att de inte täcker knapparna och summorna.
