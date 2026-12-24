# Hörnsten

Ett brädspel för 2–4 spelare i mobilen. Man bygger ut sin färg hörn mot hörn och försöker få plats med så många bitar som möjligt.

**Spela:** https://vg1414.github.io/hornsten/

## Funktioner
- **Var sin mobil:** skapa ett rum, dela länken eller koden. Tappar någon nätet kommer den tillbaka till samma parti.
- **Samma mobil:** skicka runt mobilen. Partiet sparas och fungerar utan internet.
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
- `js/regler.js` regelmotorn, `js/dator.js` datorspelaren, `js/glas.js` ritar bitarna, `js/nat.js` rummen, `js/app.js` skärmen.
- Firebase Realtime Database sparar bara deltagare och listan med drag. Varje mobil räknar själv fram brädet.
- `database.rules.json` klistras in i Firebase, `js/firebase-config.js` fylls i med projektets värden.
- `tjanst/` skickar notiser och lägger datorspelarnas drag när alla mobiler är stängda. Inte igång än.
- `test/ikoner.cjs` ritar ikonerna.

## Test
- `npm test`: reglerna mot ett oberoende facit.
- `node test/webb.test.cjs <port> <bildmapp>`: spelar appen i Chromium, även var sin mobil mot en låtsasserver.
- `node test/firebase.test.cjs <port> <bildmapp>`: spelar ett parti mot riktiga Firebase och provar säkerhetsreglerna.
