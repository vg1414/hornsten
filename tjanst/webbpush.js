// Skickar en notis till en webbläsare (Web Push, RFC 8291 och 8292) utan extra paket.
import crypto from 'node:crypto';

const b64 = (b) => Buffer.from(b).toString('base64url'), bin = (s) => Buffer.from(s, 'base64url');
const hkdf = (salt, nyckel, info, langd) => Buffer.from(crypto.hkdfSync('sha256', nyckel, salt, info, langd));

export function nyaNycklar() {
  const jwk = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' }).privateKey.export({ format: 'jwk' });
  return { jwk, publik: b64(Buffer.concat([Buffer.from([4]), bin(jwk.x), bin(jwk.y)])) };
}

// Innehållet krypteras så att bara mottagarens mobil kan läsa det.
export function kryptera(text, { p256dh, auth }) {
  const mottagare = bin(p256dh), ecdh = crypto.createECDH('prime256v1'), min = ecdh.generateKeys(), salt = crypto.randomBytes(16);
  const ikm = hkdf(bin(auth), ecdh.computeSecret(mottagare), Buffer.concat([Buffer.from('WebPush: info\0'), mottagare, min]), 32);
  const c = crypto.createCipheriv('aes-128-gcm', hkdf(salt, ikm, 'Content-Encoding: aes128gcm\0', 16), hkdf(salt, ikm, 'Content-Encoding: nonce\0', 12));
  const huvud = Buffer.alloc(5); huvud.writeUInt32BE(4096); huvud[4] = min.length;
  return Buffer.concat([salt, huvud, min, c.update(text), c.update(Buffer.from([2])), c.final(), c.getAuthTag()]);
}

// Bara kända notistjänster. Adressen kommer från spelarna och får inte kunna peka in i hemnätet.
export function tillaten(adress) {
  try {
    const u = new URL(adress);
    return u.protocol === 'https:' && !u.port && !u.username &&
      (u.hostname === 'fcm.googleapis.com' || /\.(push\.apple\.com|push\.services\.mozilla\.com|notify\.windows\.com)$/.test(u.hostname));
  } catch { return false; }
}

export async function skicka(mottagare, innehall, nycklar, avsandare) {
  if (!tillaten(mottagare.endpoint)) return 410;
  const krav = [{ typ: 'JWT', alg: 'ES256' }, { aud: new URL(mottagare.endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: avsandare }]
    .map((d) => b64(JSON.stringify(d))).join('.');
  const sign = crypto.sign('sha256', Buffer.from(krav), { key: crypto.createPrivateKey({ key: nycklar.jwk, format: 'jwk' }), dsaEncoding: 'ieee-p1363' });
  const svar = await fetch(mottagare.endpoint, {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(15000), body: kryptera(JSON.stringify(innehall), mottagare),
    headers: { TTL: '86400', Urgency: 'high', 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', Authorization: `vapid t=${krav}.${b64(sign)}, k=${nycklar.publik}` },
  });
  if (!svar.ok) console.log('notistjänsten svarade', svar.status, (await svar.text()).slice(0, 200));
  return svar.status;
}
