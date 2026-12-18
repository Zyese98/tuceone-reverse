// tuceone_client.js — 图册One Web API v2 加密传输客户端（逆向自 web.tuceone.com /assets/index-C8DkqKCC.js）
// 协议: ECDH P-256 握手 -> HKDF-SHA256(info="tuce-client-api-v2") -> AES-256-GCM + HMAC-SHA256 信封
const crypto = require('crypto');
const { webcrypto: wc } = crypto;

const b64u = (b) => Buffer.from(b).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
const unb64u = (s) => Buffer.from(String(s).replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - String(s).length % 4) % 4), 'base64');
const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest();
const HKDF_INFO = Buffer.from('tuce-client-api-v2', 'utf8');

async function makeClient(baseUrl, token, ua) {
  const UA = ua || 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36';
  const kp = await wc.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const clientPub = b64u(Buffer.from(await wc.subtle.exportKey('raw', kp.publicKey)));
  const clientNonce = b64u(crypto.randomBytes(16));
  const bh = { 'content-type': 'application/json', 'user-agent': UA, 'origin': baseUrl, 'referer': baseUrl + '/' };
  if (token) bh['authorization'] = 'Bearer ' + token;
  const r = await fetch(baseUrl + '/api/v2/web/bootstrap', {
    method: 'POST', headers: bh,
    body: JSON.stringify({ clientPublicKey: clientPub, clientNonce, platform: 'web' })
  });
  const j = await r.json();
  if (!j || !j.success) throw new Error('bootstrap failed: ' + JSON.stringify(j));
  const d = j.data;
  const srvKey = await wc.subtle.importKey('raw', unb64u(d.serverPublicKey), { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const shared = Buffer.from(await wc.subtle.deriveBits({ name: 'ECDH', public: srvKey }, kp.privateKey, 256));
  const salt = sha256(Buffer.concat([unb64u(clientNonce), unb64u(d.serverNonce)]));
  const ikm = await wc.subtle.importKey('raw', shared, 'HKDF', false, ['deriveBits']);
  const bits = Buffer.from(await wc.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info: HKDF_INFO }, ikm, 512));

  const C = {
    baseUrl, token: token || null, sessionId: d.sessionId, keyId: d.keyId,
    aesKey: await wc.subtle.importKey('raw', bits.subarray(0, 32), 'AES-GCM', false, ['encrypt', 'decrypt']),
    hmacKey: await wc.subtle.importKey('raw', bits.subarray(32, 64), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']),
    skew: d.serverTime - Date.now(), expiresAt: d.expiresAt, bootstrap: d
  };

  C.rawCall = async (pathname, body, opts = {}) => {
    const ts = Date.now() + C.skew;
    const nb = crypto.randomBytes(12), nonce = b64u(nb);
    const rid = b64u(crypto.randomBytes(16));
    const enc = 'identity';
    const m = ['2', 'POST', pathname, C.sessionId, ts, nonce, rid, enc].join('\n');
    const plain = Buffer.from(JSON.stringify(body || {}), 'utf8');
    const cipher = Buffer.from(await wc.subtle.encrypt({ name: 'AES-GCM', iv: nb, additionalData: Buffer.from(m, 'utf8') }, C.aesKey, plain));
    const sig = Buffer.from(await wc.subtle.sign('HMAC', C.hmacKey, Buffer.from(m + '\n' + b64u(sha256(cipher)), 'utf8')));
    const h = { 'content-type': 'application/json', accept: 'application/vnd.tuce.v2+bin, application/json', 'user-agent': UA, referer: baseUrl + '/' };
    if (C.token) h['authorization'] = 'Bearer ' + C.token;
    if (opts.idempotencyKey) h['idempotency-key'] = opts.idempotencyKey;
    const res = await fetch(baseUrl + '/api/v2/web' + pathname, {
      method: 'POST', headers: h,
      body: JSON.stringify({ protocolVersion: '2', sessionId: C.sessionId, timestamp: ts, nonce, requestId: rid, encoding: enc, payload: b64u(cipher), signature: b64u(sig) }),
      signal: opts.signal
    });
    const ct = res.headers.get('content-type') || '';
    if (!ct.includes('json')) {
      const buf = Buffer.from(await res.arrayBuffer());
      // 二进制信封 TC2B: "TC2B" + u32be(headerLen) + headerJSON + ciphertext
      if (buf.length > 8 && buf.subarray(0, 4).toString('latin1') === 'TC2B') {
        const hlen = buf.readUInt32BE(4);
        const hdr = JSON.parse(buf.subarray(8, 8 + hlen).toString('utf8'));
        const cipherBuf = buf.subarray(8 + hlen);
        const encd = hdr.encoding || 'identity';
        const rm = ['2', 'POST', pathname, String(hdr.sessionId || C.sessionId), Number(hdr.timestamp || 0), String(hdr.nonce), String(hdr.requestId), encd].join('\n');
        let pt = Buffer.from(await wc.subtle.decrypt({ name: 'AES-GCM', iv: unb64u(hdr.nonce), additionalData: Buffer.from(rm, 'utf8') }, C.aesKey, cipherBuf));
        if (encd === 'gzip') { try { pt = require('zlib').gunzipSync(pt); } catch (e) { } }
        return JSON.parse(pt.toString('utf8'));
      }
      return { __binary: true, status: res.status, buf };
    }
    const jj = await res.json();
    if (jj && typeof jj.payload === 'string' && typeof jj.signature === 'string') {
      const rm = ['2', 'POST', pathname, String(jj.sessionId || C.sessionId), Number(jj.timestamp || 0), String(jj.nonce), String(jj.requestId), jj.encoding || 'identity'].join('\n');
      const c = unb64u(jj.payload);
      let pt = Buffer.from(await wc.subtle.decrypt({ name: 'AES-GCM', iv: unb64u(jj.nonce), additionalData: Buffer.from(rm, 'utf8') }, C.aesKey, c));
      if ((jj.encoding || 'identity') === 'gzip') { try { pt = require('zlib').gunzipSync(pt); } catch (e) { } }
      return JSON.parse(pt.toString('utf8'));
    }
    return jj;
  };

  return C;
}

async function login(baseUrl, username, password) {
  const C = await makeClient(baseUrl).catch(() => null);
  const D = C || (await makeClient(baseUrl));
  const r = await D.rawCall('/auth/login', { username, password });
  if (!r || !r.success) throw new Error('login failed: ' + JSON.stringify(r));
  D.token = r.data.token;
  return D;
}

module.exports = { makeClient, login, b64u, unb64u, sha256 };
