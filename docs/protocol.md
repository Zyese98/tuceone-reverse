# 图册One Web API v2 加密传输协议

来源: `https://web.tuceone.com/assets/index-C8DkqKCC.js`（混淆字符串表 `HQ(n)` 解出 22 个端点）

## 1. 握手 `POST /api/v2/web/bootstrap`

请求（明文 JSON）:

```json
{ "clientPublicKey": "<ECDH P-256 raw pubkey(65B) base64url>", "clientNonce": "<16B base64url>", "platform": "web" }
```

响应 `data`:

```json
{ "protocolVersion":"2", "keyId":"...", "sessionId":"...",
  "serverPublicKey":"<raw 65B b64u>", "serverNonce":"<b64u>",
  "serverTime":1797620397726, "expiresAt":..., "signingPublicKey":"<SPKI b64u>", "signature":"<ECDSA P-256 SHA-256 b64u>" }
```

服务端签名原文（`td()`）:

```
2\n{keyId}\n{sessionId}\n{clientNonce}\n{serverNonce}\n{serverPublicKey}\n{serverTime}\n{expiresAt}
```

### 会话密钥派生

```
shared   = ECDH-P256(clientPriv, serverPub)            // 32B
salt     = SHA-256(clientNonce || serverNonce)
HKDF-SHA256(ikm=shared, salt, info="tuce-client-api-v2", len=64B)
encKey   = out[0:32]   -> AES-256-GCM
sigKey   = out[32:64]  -> HMAC-SHA256
```

## 2. 请求信封

```json
{ "protocolVersion":"2", "sessionId":"...", "timestamp":<ms 服务器时间+偏移>, "nonce":"<12B iv b64u>",
  "requestId":"<16B b64u>", "encoding":"identity|gzip",
  "payload":"<b64u(AES-GCM(JSON body, iv=nonce, aad=signBase))>",
  "signature":"<b64u(HMAC-SHA256(sigKey, signBase + '\n' + b64u(SHA-256(ciphertext))))>" }
```

```
signBase = "2\nPOST\n" + path + "\n" + sessionId + "\n" + timestamp + "\n" + nonce + "\n" + requestId + "\n" + encoding
```

`path` 是相对 `/api/v2/web` 的路径，例如 `/init-bundle`。带 token 时加 `Authorization: Bearer <token>`。
请求头还需 `Accept: application/vnd.tuce.v2+bin, application/json`。

## 3. 响应

- 小响应: JSON 明文 `{success,code,msg,data}` 或同构信封 `{payload,signature,...}`（按同一 signBase 验签后 AES-GCM 解密）。
- 大响应: 二进制信封 `TC2B`:

```
"TC2B" | uint32be(headerLen) | headerJSON | ciphertext
```

header 里就是 `{sessionId,timestamp,nonce,requestId,encoding,signature}`，`aad` 规则同请求（第一段用响应里的字段）。

## 4. 端点表

| path | 说明 |
|------|------|
| `/auth/login` | `{username,password,webIdentity?}` → `data.token` |
| `/auth/register` | `{username,password}` + `idempotency-key` |
| `/auth/heartbeat` | 保活 |
| `/auth/web-offline-lease` | 离线租约 |
| `/init-bundle` | 全量目录（categories/menus/templates） |
| `/catalog/sync` | `{afterRevision}` |
| `/templates/catalog/delta` | `{afterRevision,limit:500}` 增量事件 |
| `/templates/groups` | 模板分组 |
| `/templates/item` | `{imagesId,format:"v2s"}` → `{sealed,expiresAt}` |
| `/templates/fonts/get` | `{hashes:[...]}` |
| `/announcement` | 公告 |
| `/cards/redeem` | 卡密充值 |
| `/tickets/super-editor` | 超级编辑器票据 |
| `/tickets/cross-domain` | 跨域票据（templates.tuceone.com） |
| `/auth/web-rebind/status|confirm` | 换绑设备 |

## 5. 模板解封 (WASM)

```
GET https://web.tuceone.com/assets/tuce-seal-QfdhZOBI.wasm   (153868 B, 无 import)
exports: memory, a(alloc,n)->ptr, b(free,ptr,n), c(ptr, n, keyPtr, keyLen, nowSec)->0,
         d()->outPtr, e()->outLen, f()->release
```

- `sealed` = base64 → 字节以 `TSL1` 开头
- `key` = `String(user.id)`（本账号 = `"385"`）
- `nowSec` = 当前 Unix 秒（`sealedExp` 里是过期时间）
- 输出 JSON: `{success,data:{template,imageVersion,assetBaseUrl}}`，`template` 内自带 `$assets`（sha256/contentType/bytes）

## 6. 浏览器端存储

| 位置 | key | 值 |
|------|-----|----|
| localStorage | `tuce_auth_token` | Bearer token（会过期） |
| localStorage | `tuce_auth_user` | 当前用户 JSON |
| IndexedDB `tuce_next_local_v1` | `kv_meta/vault_cred_v1::default` | AES-GCM 加密的 `{username,password}` |
| IndexedDB `tuce_next_local_v1` | `kv_meta/vault_aes_key_v1::default` | 不可导出 AES-GCM CryptoKey |
| IndexedDB `tuce_next_local_v1` | `catalog_cache/main` | 目录缓存 |
| IndexedDB `tuce_next_local_v1` | `templates/<imagesId>` | 模板缓存（sealed + 解封结果） |
| IndexedDB `tuce_transport_session_v2` | `sessions/v2:same-origin` | 传输层会话 |
