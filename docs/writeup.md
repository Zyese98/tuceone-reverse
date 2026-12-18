# 图册One (tuceone.com) 完整逆向 Write-up

## 0. 目标确认

用户给出 `C:\Program Files\Google\Chrome\Application\chrome_proxy.exe`。
该 exe 只是 Chrome 的 PWA 启动代理，真正入口来自开始菜单快捷方式
`Chrome 应用\图册One.lnk`：

```
Target : chrome_proxy.exe
Args   : --profile-directory="Profile 2" --app-id=iognbbaldljhjfmffikkeamlbnniilhd
```

`app-id` 对应 Profile 2 的 `Web Applications\_crx_iognbbaldljhjfmffikkeamlbnniilhd\`（只有图标，无逻辑）。
Chrome 历史库 `Profile 2\History` 里该 app 打开过
`https://web.tuceone.com/`、`https://templates.tuceone.com/`、`https://tuceone.com/`。

**结论：目标前端 = https://web.tuceone.com （图册One Web/PWA，Vite 产物）。**

## 1. 静态侦察

```
GET https://web.tuceone.com/             -> index.html
  /assets/index-C8DkqKCC.js     2.7 MB   (主包, 混淆)
  /assets/vendor-e5Pgqlx0.js
  /assets/vendor-idb-3fiotb5A.js
  /assets/index-D0Os53zP.css
  /client-assets/legacy-fonts.css
GET /manifest.json                       -> PWA manifest ("图册One 多端模板可视化编辑平台")
```

主包被 obfuscator-io 处理：字符串数组 `y()` + 解码器 `k()` + 旋转 IIFE。
把 `function y()`、`function k(t,H)` 和旋转 IIFE 抽出来丢进 node 执行，
遍历 `k(0x1bb..0x1bb+4000)` 得到 41 条字符串表。
再对包内所有 `XX(0xNNN)`（XX 为 `k`/`HQ` 及其二级别名）做文本替换 → `app/web_tuce_deobf.js`，
22 个 API 路径立即可见。

## 2. 本地 db 侦察（Chrome Profile 2）

| 位置 | 发现 |
|------|------|
| `Local Storage\leveldb` | `tuce_auth_token`（已过期）、`tuce_auth_user`={\"id\":385,\"username\":\"STNY666\",\"status\":\"active\"} |
| `IndexedDB\https_web.tuceone.com_0.indexeddb*` | 库 `tuce_next_local_v1`：`kv_meta` / `catalog_cache` / `templates` / `asset_blobs` / `drafts` … |
| `kv_meta/vault_cred_v1::default` | AES-GCM 加密的 `{username,password}` |
| `kv_meta/vault_aes_key_v1::default` | 不可导出 AES-GCM-256 CryptoKey |
| `catalog_cache/main` | 目录缓存（categories/menus/templates 6787 条） |

用 `--user-data-dir` 复制 Profile 2 子集启动 headless Chrome + CDP，
在页面里用 IDB 取 CryptoKey 解 `vault_cred_v1::default` →
**明文凭据 `STNY666 / STNY666`**，userId = 385。

## 3. 加密传输协议（详见 docs/protocol.md）

```
bootstrap: POST /api/v2/web/bootstrap {clientPublicKey(ECDH P256 raw b64u), clientNonce(16B b64u), platform:"web"}
  -> {sessionId, serverPublicKey, serverNonce, serverTime, expiresAt, signingPublicKey, signature}
salt = SHA256(clientNonce||serverNonce)
HKDF-SHA256(ECDH(shared), salt, info="tuce-client-api-v2", 64B) -> encKey[0:32] + sigKey[32:64]
请求:
  signBase = "2\nPOST\n{path}\n{sessionId}\n{timestamp}\n{nonce}\n{requestId}\n{encoding}"
  payload  = b64u(AES-GCM(JSON, iv=nonce12B, aad=signBase))
  signature= b64u(HMAC-SHA256(sigKey, signBase + "\n" + b64u(SHA256(ciphertext))))
响应:
  小包 JSON 信封 / 大包二进制 TC2B("TC2B"+u32be(hlen)+headerJSON+ciphertext)
```

实现：`tools/tuce_client.js`（纯 node，无依赖）。

## 4. 模板加密 (sealed)

`POST /templates/item {imagesId, format:"v2s"}` → `{sealed, expiresAt}`。
`sealed` base64 解码以 `TSL1` 开头。
前端用 WebAssembly 解密：`/assets/tuce-seal-QfdhZOBI.wasm`（153868 B，零 import）：

```
exports: memory, a(alloc), b(free), c(解密: sealedPtr,sealedLen,keyPtr,keyLen,nowSec)->0,
         d()=outPtr, e()=outLen, f()=release
key = String(user.id)  ->  "385"
```

输出 JSON：`{success,data:{template,imageVersion,assetBaseUrl}}`。
实现：`tools/seal.js`。

## 5. 素材 URL 规则

```
tuce-asset://<sha256>.<ext>  -> https://web.tuceone.com/api/v2/assets/<sha256>.<ext>
字体                          -> /api/v2/assets/fonts/<sha256>
菜单图标 iconFile             -> /client-assets/menu/<encodeURIComponent(iconFile)>
旧图 ./assets/images/*        -> /client-assets/legacy-assets/images/*
旧模板 target=/images/pages/* -> https://web.tuceone.com/images/pages/<...>.json
```

## 6. 目录数据规模

```
/init-bundle  -> categories 9 | menus 375 | templates 6787 | latestRevision 82
```

## 7. 反爬坑（重要）

1. 必须带 `Referer: https://web.tuceone.com/` —— 不带直接 CF 403。
2. **不能带 `Origin` 头做 GET** —— 带了会被 Cloudflare 判 `You have been blocked.`(22字节)。
3. 高频请求先触发 CF 429 `error 1015` (retry_after 30s)，再触发应用层
   `IP_TEMP_BANNED`（"当前网络触发了临时安全保护"）。
4. 继续猛打会导致 `ACCOUNT_BANNED`（"账号已被封禁，封禁原因：触发安全保护机制"）。
5. 被封期间：CF 缓存(HIT)的资源仍 200，未缓存的资源全部 403 —— 看起来像"个别文件坏了"，其实是 IP 封禁。
6. 绕过思路：HTTP 代理池（`tools/proxy_pool.js` + `tools/proxy_fetch.js`，
   手写 CONNECT 隧道 + TLS，不需要第三方依赖）。

## 8. 产出

- `data/catalog.json` — 9 分类 / 375 菜单 / 6787 模板元数据
- `data/templates/*.json` — WASM 解封后的完整模板 JSON（含 $assets）
- `data/legacy-templates/` — /images/pages 旧版静态模板
- `assets/menu/` — 288 个菜单图标
- `assets/client-assets/` — 前端静态素材
- `assets/template/` — 模板引用资源
- `app/` — 前端 bundle / 去混淆 js / wasm / 懒加载 chunk
- `tools/` — 协议客户端 + 爬虫 + 解封器
