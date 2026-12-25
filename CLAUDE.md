# Hörnsten

- Läs bara filen som ändringen gäller. Filkartan står i README.md under Teknik. En ny fil i `js/` måste också in i listan i `sw.js`.
- Test: `node test/kor.cjs` (en minut) efter varje ändring, `allt` före större, `firebase` när nätet, reglerna eller tjänsten ändrats. Ren text eller färg: `node test/kor.cjs laddar` och en skärmbild räcker.
- Moduler får läsa varandras variabler, men bara filen som äger en variabel får ändra den. Lägg en liten funktion där i så fall.
- Tjänsten på Oracle har egna kopior av `tjanst/` samt `js/regler.js`, `dator.js`, `partier.js` och `firebase-config.js`. Ändras de: fråga David, kopiera till `/opt/hornsten`, starta om bara `hornsten` och kontrollera att Bokis och kc-notify har samma processnummer.
- Testspelare i riktiga Firebase ska heta något på § (t.ex. §Anna).
