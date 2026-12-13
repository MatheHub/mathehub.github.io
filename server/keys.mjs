// Crea la coppia di chiavi VAPID del server.
// La chiave pubblica va in wrangler.toml (VAPID_PUBLIC) e nell'app; quella privata
// esce solo su stdout, da passare direttamente a «wrangler secret put VAPID_PRIVATE».
import { writeFileSync } from 'node:fs';
const k = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
const raw = new Uint8Array(await crypto.subtle.exportKey('raw', k.publicKey));
const pub = Buffer.from(raw).toString('base64url');
writeFileSync(new URL('./vapid-public.txt', import.meta.url), pub + '\n');
const jwk = await crypto.subtle.exportKey('jwk', k.privateKey);
process.stdout.write(JSON.stringify({ kty: jwk.kty, crv: jwk.crv, x: jwk.x, y: jwk.y, d: jwk.d }));
