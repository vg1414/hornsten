// Startar notiserna för Hörnsten och Passbit i samma program, så att servern bara behöver ha Node igång en gång.
// Varje spel har egen kod, eget konto och egna nycklar. Passbits kod ligger i repot passbit och får aldrig stoppa Hörnsten.
process.on('unhandledRejection', (e) => console.log('oväntat fel:', e?.message || e));
import('./hornsten-notis.js').catch((e) => { console.log('hornsten:', e.message); process.exit(1); }); // systemd startar om efter en minut
import('/opt/passbit/tjanst/passbit-notis.js').catch((e) => console.log('passbit:', e.message));
