import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { kryptera, tillaten } from '../tjanst/webbpush.js';
import { lasRum, notistext } from '../tjanst/lage.js';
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
console.log('notistest klara');
