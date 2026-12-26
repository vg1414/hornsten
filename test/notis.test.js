import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { kryptera, tillaten } from '../tjanst/webbpush.js';
import { lasRum, notistext, skaBort, chattnotiser, paminnelse, utmaningsnotis } from '../tjanst/lage.js';
// Mottagarens sida: avkryptera enligt RFC 8291 och jämför.
const e = crypto.createECDH('prime256v1'), pub = e.generateKeys(), auth = crypto.randomBytes(16);
const k = kryptera('Hej å', { p256dh: pub.toString('base64url'), auth: auth.toString('base64url') });
const salt = k.subarray(0, 16), as = k.subarray(21, 86), hk = (s, i, info, l) => Buffer.from(crypto.hkdfSync('sha256', i, s, info, l));
const ikm = hk(auth, e.computeSecret(as), Buffer.concat([Buffer.from('WebPush: info\0'), pub, as]), 32);
const d = crypto.createDecipheriv('aes-128-gcm', hk(salt, ikm, 'Content-Encoding: aes128gcm\0', 16), hk(salt, ikm, 'Content-Encoding: nonce\0', 12));
d.setAuthTag(k.subarray(-16)); assert.equal(Buffer.concat([d.update(k.subarray(86, -16)), d.final()]).toString(), 'Hej å\x02');
assert.ok(tillaten('https://web.push.apple.com/abc') && tillaten('https://fcm.googleapis.com/fcm/send/x'));
for (const u of ['http://fcm.googleapis.com/x', 'https://192.168.1.1/', 'https://push.apple.com.ond.se/', 'https://hemmaserver:8080/', 'https://a@web.push.apple.com/']) assert.ok(!tillaten(u), u);
const rum = { spel: { omgang: 2, deltagare: [{ namn: 'A', uid: 'a' }, { namn: 'B', uid: 'b' }] }, drag: { 2: ['0,0,0,0'] } };
assert.equal(lasRum(rum).tur.uid, 'b'); assert.equal(notistext(lasRum(rum), 'ABCDE').text, 'A har lagt sin bit');
const D = 24 * 3600000, slut = { spel: rum.spel, drag: { 2: [] } };
{ // spela ett parti till slut
  const { valjDrag } = await import('../js/dator.js'), R = await import('../js/regler.js'), s = R.nyttSpel(2);
  while (!s.klar) { const d = valjDrag(s, 'latt'); slut.drag[2].push(R.dragTillText(d)); R.utfor(s, d); }
}
console.log('ett färdigt parti:', JSON.stringify(slut).length + 300, 'tecken');
assert.deepEqual([skaBort(slut, D - 1), skaBort(slut, D), skaBort({ ...slut, online: { a: true } }, 20 * D)], [false, true, false]); // färdigt
assert.deepEqual([skaBort(rum, 13 * D), skaBort(rum, 14 * D)], [false, true]); // pågående
assert.deepEqual([skaBort({ vard: 'a' }, D - 1), skaBort({ vard: 'a' }, D)], [false, true]); // aldrig startat
{ // chatt: högst en notis tills chatten lästs, aldrig till avsändaren eller den som har spelet framme
  const r = { spelare: { a: {}, b: {}, c: {} }, online: { c: true }, last: {} }, m = { uid: 'a', tid: 10 };
  assert.deepEqual(chattnotiser(r, m, {}), ['b']); assert.deepEqual(chattnotiser(r, { uid: 'a', tid: 20 }, { b: 10 }), []);
  assert.deepEqual(chattnotiser({ ...r, last: { b: 15 } }, { uid: 'a', tid: 20 }, { b: 10 }), ['b']); assert.deepEqual(chattnotiser({ ...r, last: { b: 25 } }, { uid: 'a', tid: 20 }, {}), []);
}
{ // påminnelse: tidigast efter fem minuter, sedan var femte, ny räkning efter nästa drag
  const M = 60000, r = { ...rum, senast: 100 * M }, l = lasRum(r), f = (nu, forra, x = r) => paminnelse(l, x, forra, 'ABCDE', nu * M);
  assert.equal(f(104.9), null); assert.equal(f(105).uid, 'b'); assert.equal(f(105).innehall.text, 'A väntar på ditt drag');
  const forra = { nyckel: f(105).nyckel, tid: 105 * M };
  assert.equal(f(109.9, forra), null); assert.ok(f(110, forra)); assert.ok(f(106, { nyckel: '2/0', tid: 105 * M })); assert.equal(f(105, null, { ...r, online: { b: true } }), null);
  assert.equal(paminnelse(lasRum(slut), slut, null, 'ABCDE'), null); assert.equal(paminnelse(null, {}, null, 'ABCDE'), null);
}
{ // utmaning: notis först när alla platser är fyllda, och obesvarade ligger kvar en vecka
  const u = (antal, n, x = {}) => ({ vard: 'v', spelare: Object.fromEntries(['v', 'k', 'l'].slice(0, n).map((id, i) => [id, { namn: id.toUpperCase(), tid: 10 - i }])), spel: { utmaning: { antal, ...x } } });
  assert.equal(utmaningsnotis(u(2, 1), 'ABCDE'), null); assert.equal(utmaningsnotis(u(2, 2), 'ABCDE').text, 'K antog din utmaning. Du börjar!'); assert.equal(utmaningsnotis(u(3, 2), 'ABCDE'), null);
  assert.match(utmaningsnotis(u(3, 3), 'ABCDE').text, /^Alla har/); assert.equal(utmaningsnotis(u(2, 2, { avbruten: true }), 'ABCDE'), null); assert.equal(lasRum(u(2, 2)), null);
  assert.deepEqual([skaBort(u(2, 1), 6 * D), skaBort(u(2, 1), 7 * D), skaBort(u(2, 1, { avbruten: true }), D)], [false, true, true]);
}
assert.deepEqual([skaBort({ spelare: { a: { namn: '§A' } } }, D / 24), skaBort({ spelare: { a: { namn: '§A' }, b: { namn: 'B' } } }, D / 24)], [true, false]); // testrum
{ // vilka klossar som skimrar
  const { nyaDrag } = await import('../js/partier.js');
  assert.deepEqual([nyaDrag([], 0), nyaDrag([0], 0), nyaDrag([0, 1], 0), nyaDrag([0, 1, 2, 3], 0), nyaDrag([1, 2], 3)], [[], [0], [1], [1, 2, 3], [0, 1]]);
  assert.deepEqual([nyaDrag([0, 1, 2, 3, 1, 2, 3], 0), nyaDrag([0, 1, 0], -1)], [[4, 5, 6], [2]]); // kan inte lägga mer, och åskådare
}
{ // direkt utmaning: bara den som är bjuden, en gång, och inte när platserna är tagna
  const { inbjudningar } = await import('../tjanst/lage.js'), K = 'k'.repeat(28), L = 'l'.repeat(28), r = (antal, x = {}, sp = {}) => ({ vard: 'v', spelare: { v: { namn: 'David', tid: 1 }, ...sp }, spel: { snabbt: true, utmaning: { antal, bjudna: { [K]: true, [L]: true, '../ond': true }, ...x } } });
  assert.deepEqual(inbjudningar(r(3), {}, 'ABCDE').map((q) => q.uid), [K, L]); assert.equal(inbjudningar(r(3), {}, 'ABCDE')[0].innehall.titel, 'David utmanar dig!');
  assert.deepEqual(inbjudningar(r(3), { [K]: true }, 'ABCDE').map((q) => q.uid), [L]); assert.equal(inbjudningar(r(3, { avbruten: true }), {}, 'ABCDE').length, 0);
  assert.equal(inbjudningar(r(2, {}, { [K]: { namn: 'Kim', tid: 2 } }), {}, 'ABCDE').length, 0); assert.equal(inbjudningar(null, {}, 'ABCDE').length, 0);
}
console.log('notistest klara');
