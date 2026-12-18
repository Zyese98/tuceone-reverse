// seal.js — 图册One 模板密封解密（tuce-seal.wasm, exports a/b/c/d/e/f）
// sealed base64 -> wasm c(sealedPtr, sealedLen, keyPtr, keyLen, nowSec) == 0 -> JSON {success,data:{template,imageVersion,assetBaseUrl}}
const fs = require('fs');
class SealDecoder {
  constructor(exports) { this.ex = exports; }
  static async fromFile(wasmPath) {
    const buf = fs.readFileSync(wasmPath);
    const mod = await WebAssembly.compile(buf);
    const inst = await WebAssembly.instantiate(mod, {});
    return new SealDecoder(inst.exports);
  }
  static async fromUrl(url) {
    const r = await fetch(url);
    const buf = Buffer.from(await r.arrayBuffer());
    const mod = await WebAssembly.compile(buf);
    const inst = await WebAssembly.instantiate(mod, {});
    return new SealDecoder(inst.exports);
  }
  decrypt(sealedB64, keyStr, nowMs = Date.now()) {
    const ex = this.ex;
    const sealed = Buffer.from(sealedB64, 'base64');
    const key = Buffer.from(String(keyStr), 'utf8');
    const p1 = ex.a(sealed.length), p2 = ex.a(key.length);
    try {
      new Uint8Array(ex.memory.buffer, p1, sealed.length).set(sealed);
      new Uint8Array(ex.memory.buffer, p2, key.length).set(key);
      const rc = ex.c(p1, sealed.length, p2, key.length, Math.floor(nowMs / 1000));
      if (rc !== 0) throw new Error('SEAL_DECRYPT_RC_' + rc);
      const outP = ex.d(), outL = ex.e();
      const out = Buffer.from(new Uint8Array(ex.memory.buffer, outP, outL)).toString('utf8');
      ex.f();
      return JSON.parse(out).data;
    } finally { try { ex.b(p1, sealed.length); ex.b(p2, key.length); } catch (e) { } }
  }
}
module.exports = { SealDecoder };
