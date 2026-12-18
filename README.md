# 图册One (tuceone.com) 全量逆向 · 模板 / 编辑器 / 素材

> 目标软件: 图册One — 桌面启动器 `C:\Program Files\Google\Chrome\Application\chrome_proxy.exe`
> `--profile-directory="Profile 2" --app-id=iognbbaldljhjfmffikkeamlbnniilhd`
> 实际前端: https://web.tuceone.com (Vite + React + IndexedDB + WASM 模板解密)

## 仓库结构

| 目录 | 内容 |
|------|------|
| `app/` | web.tuceone.com 前端产物（index js/css、vendor、wasm、去混淆 js、懒加载 chunk） |
| `data/init-bundle.json` | `POST /api/v2/web/init-bundle` 原始响应（含 catalog） |
| `data/catalog.json` | 分类 9 / 菜单 375 / 模板 6787 的元数据 |
| `data/templates/<imagesId>.json` | 每个模板解密后的完整 JSON（WASM `tuce-seal` 解封） |
| `data/legacy-templates/` | `target=/images/pages/...` 的旧版静态模板 JSON |
| `assets/client-assets/` | 前端静态素材（`/client-assets/**` 图片/字体/css） |
| `assets/menu/` | 菜单图标（`/client-assets/menu/<iconFile>`） |
| `assets/template/` | 模板内引用的资源（`/api/v2/assets/<sha256>.<ext>`） |
| `tools/` | 协议客户端、爬虫、WASM 解封器、资源清单 |
| `docs/` | 协议逆向笔记 + Write-up |

## 关键逆向结论

1. **启动链**: `chrome_proxy.exe --app-id=iognbbaldljhjfmffikkeamlbnniilhd` → Chrome PWA `https://web.tuceone.com/`（Profile 2 的 Web Applications 目录下只有图标，逻辑全在远端）。
2. **会话语义**: 每次会话要先 ECDH P-256 握手（`/api/v2/web/bootstrap`），HKDF-SHA256(info=`tuce-client-api-v2`) 导出 AES-256-GCM + HMAC-SHA256 密钥，请求/响应包成信封。
3. **登录**: `/auth/login {username,password}` → Bearer token（浏览器里 token 存 localStorage `tuce_auth_token`，账号密码存 IndexedDB `tuce_next_local_v1/kv_meta` 的 `vault_cred_v1::default`，AES-GCM 加密）。
4. **模板目录**: `/init-bundle` 返回 9 分类 / 375 菜单 / 6787 模板条目。
5. **模板内容**: `/templates/item {imagesId,format:"v2s"}` 返回 `sealed`（base64，魔数 `TSL1`），用 `/assets/tuce-seal-QfdhZOBI.wasm` 的导出函数 `c(sealedPtr,sealedLen,keyPtr,keyLen,nowSec)` 解封，**key 就是 userId 字符串 "385"**。
6. **素材 URL 规则**:
   - 模板资产: `tuce-asset://<sha256>.<ext>` → `https://web.tuceone.com/api/v2/assets/<sha256>.<ext>`
   - 字体: `/api/v2/assets/fonts/<sha256>`
   - 菜单图标: `/client-assets/menu/<encodeURIComponent(iconFile)>`
   - 旧图: `./assets/images/xxx` → `/client-assets/legacy-assets/images/xxx`
7. **反爬坑**: 请求必须带 `Referer: https://web.tuceone.com/`；带 `Origin` 的 GET 会被 Cloudflare 判 403 (`You have been blocked.`)；高频请求先 429 1015，再 `IP_TEMP_BANNED`。

## 复现

```bash
cd tools
node crawl.js bundle      # 拉目录
node crawl.js templates   # 6787 个模板 → data/templates/
node static.js            # 菜单图标 + client-assets + chunk
node legacy.js            # /images/pages 旧版模板
node crawl.js assets      # 模板引用资产 → assets/template/
```

`config.json` 里是本次逆向使用的账号（`STNY666`）与可刷新 token。

## 文档

- [docs/protocol.md](docs/protocol.md) — 加密传输协议逐字段说明
- [docs/writeup.md](docs/writeup.md) — 完整逆向 Write-up

## 抓取状态（2026-12-18 UTC）

| 项目 | 数量 | 状态 |
|------|------|------|
| 目录 categories / menus / templates | 9 / 375 / 6787 | ✅ 完整（`data/catalog.json`） |
| 模板正文 data/templates/*.json | 358 / 6787 | ⚠️ 部分（WASM 解封成功，结构与官方一致） |
| 菜单图标 assets/menu | 288 / 288 | ✅ 完整 |
| client-assets 静态素材 | 11 / 694 | ⚠️ 部分 |
| 模板引用资源 assets/template | 0 / 688（已识别） | ⏳ 待拉（`tools/assets_static.js`） |
| 懒加载 chunk | 0 / 23 | ⏳ 待拉 |
| legacy 模板 /images/pages | 0 / 202 | ⏳ 待拉 |

### ⚠️ 抓取期间触发的风控（真实记录）

- 连续高频请求 → Cloudflare **429 error 1015**（retry_after 30s）
- 继续请求 → 应用层 `IP_TEMP_BANNED`（"当前网络触发了临时安全保护"）
- 仍不停 → Cloudflare **error 1006**（"The owner of this website has banned your IP address"），
  同时账号被自动封禁：`ACCOUNT_BANNED`（"账号已被封禁，封禁原因：触发安全保护机制"）
- 被封期间：CF 边缘缓存命中的资源仍 200，未命中资源全部 403 → 极易误判为"文件坏了"
- 代理池数据：`IP_TEMP_BANNED` 对部分代理 IP 同样生效；数据中心的 IP 拉静态资源会被
  `You have been blocked.`(22B) 拦掉

### 续爬（IP 解封后）

```bash
cd tools
node crawl.js bundle
node crawl.js templates          # 断点续爬，已存在的会跳过
node assets_static.js            # 菜单图标 + client-assets + chunk + legacy + 模板资产
node crawl.js assets             # (等价的纯 node 版本)
```

`tools/auto_resume.js` 会在后台每 3 分钟探测一次，解封后自动跑完上述步骤。
