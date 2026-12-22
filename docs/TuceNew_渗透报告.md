# 图册New（https://www.tuceenew.com）渗透测试报告

- 时间：2026-12-19（UTC+8）
- 目标：`https://www.tuceenew.com`（入口 `/#/login`），前端 SPA + PHP 单入口 API，前置 Cloudflare
- 解析：`www.tuceenew.com` → `www.tuceenew.com.fallback.gnamess.com` → 172.64.151.126 / 104.18.36.130（CF）
- 工作目录：`C:\Users\Administrator\Documents\图册\tuceenew_recon`

## 1. 架构与入口指纹

| 入口 | 说明 |
| --- | --- |
| `/api/index.php?p=/xxx` | 主 API 单入口路由器（`/api.php?p=` 亦可）——前端全部请求走这里 |
| `/api/template-studio.php?action=xxx` | 模板工作台专用 PHP API（action=status / font-catalog / fonts / font-upload） |
| `/admin/`、`/admin/index.php` | 总后台（图册New），API = `/api/index.php?p=/api/admin/<action>`，Bearer `adminToken` |
| `/admin/template-studio.php` | 模板工作台前端（606 KB 单文件） |
| `/pc/` | 落地页；`/manifest.json` PWA |
| 前端运行时 | `static/runtime/tuce-v27-20261030/*`，`__TUCE_WEB_CONFIG__.apiBase = origin + "/api/v2/web"`（该路径实测 404，真实落地是 index.php 路由） |

## 2. 已确认情报泄露（无需认证）

`GET /api/index.php?p=/web-config` → 200，泄露：

- 腾讯地图 JS Key：`ZAVBZ-HXUK4-44QUF-FPPOI-EMMX7-NBFA5`（+ `https://map.qq.com/api/gljs?v=1.exp`）
- USDT 收款地址：`TTYBH4qSbyJT4Hze93vtYbrhifMK6hauEj`
- `applyQuota=5`、`applyPrice=10`
- 迁移配置 `cutover`：`mode=redirect`、`officialUrl=https://tuceone.com`、冻结公告、导出迁移包提示

`GET /api/index.php?p=/announcement` → 200（站点公告，当前 content 为空，含 sha256 version 字段）。
`GET /api/index.php?p=/auth/logout` → 200（未带 token 也直接「已退出」）。

泄露文件均已落盘：`web-config.json`、`index.html`、`studio.html`、`assets/*.js`、`admin/*.js`。

## 3. 全局迁移冻结（POST 全封）

除 `POST /auth/login`、`POST /api/admin/login`、`POST /auth/rebind/confirm` 之外，所有 POST 路由返回：

```json
{"ok":false,"success":false,"code":"MIGRATION_FREEZE","msg":"系统正在升级迁移中，更新期间暂停注册、充值与开卡等操作，已注册用户可正常登录使用。"}
```

（HTTP 503）注册、重置密码、充值、开卡、模板授权全部不可用 → 无法自助开号。

绕过尝试（全部仍 503）：
`/auth/register`、`/auth/register/`、`/AUTH/REGISTER`、`/auth/register%20`、`//auth/register`、`/auth//register`、`/auth/%72egister`、`/auth/register%00`、`?p=...&x=1`、`/api.php?p=/auth/register`、`%2Fauth%2Fregister`、重复 `p` 参数。
结论：冻结在路由解析之前命中，大小写/编码/入口切换均无法绕过。

## 4. 认证面

- 用户登录：`POST /api/index.php?p=/auth/login`，JSON 字段 **`username` + `password`**（可带 `operationId`、`device`）。字段传 `account` 会 400 `VALIDATION_ERROR`「账号密码不能为空」。
- Token 载体：`Authorization: Bearer <token>` **或** Cookie `tuce_token`（两种都生效）。
  - 无 token → `TOKEN_REQUIRED`；错误 token → `TOKEN_INVALID`「登录已失效」（用户侧）/ `UNAUTHORIZED`（后台侧）。
- 注入尝试：token 传 `' OR '1'='1`、` OR 1=1 -- -`、`null`、`undefined`、`1`、`0`、`*`、`['a']` 均被拒 → Token 查询未见拼接注入。
- 后台登录：`POST /api/index.php?p=/api/admin/login`，`{username,password}` → 401 `LOGIN_FAILED`。
- 后台 API 全量 401（33 个已测动作 + 77 个枚举动作，无未授权可达端点）。

## 5. 限速与爆破窗口

| 面 | 限速 | 码值 | 键 |
| --- | --- | --- | --- |
| 用户登录 | 触发后 5 分钟 | `TOO_MANY_ATTEMPTS` | 客户端真实 IP（CF-Connecting-IP） |
| 后台登录 | 触发后 15 分钟 | `LOGIN_RATE_LIMIT` | 同上 |

实测：后台登录窗口解锁后再打 6 次即再次 429（约 5–6 次失败/15 分钟/出口 IP）；用户登录累计约 18–20 次失败后锁 5 分钟，且锁定期内的每次尝试都会续期。

后台登录注入已测（均 401，无延时 → 未见 SQL 注入）：`admin' -- -`、`' or 1=1 -- -`、`admin' or '1'='1' -- -`、`admin' AND SLEEP(2) -- -`（0.10s 无 sleep）、密码位 `' OR '1'='1`。
绕过测试：`X-Forwarded-For`、`X-Real-IP`、`X-Client-IP`、`True-Client-IP`、`Forwarded` 换 IP 全部无效（仍 429）→ 限速不可绕，爆破只能慢速（≤ 前 10 次/15 分钟/出口 IP）。
附带发现：客户端自带 `CF-Connecting-IP` 会被 Cloudflare 边缘当来源 IP 处理，直接返回 403 `Error 1000 dns_loop`（可用于把任意请求打成 403）。

## 6. CORS 过于宽松（中危）

```
GET /api/index.php?p=/web-config
Origin: https://evil.example → Access-Control-Allow-Origin: https://evil.example, Access-Control-Allow-Credentials: true
Origin: null               → ACAO: null, ACAC: true
预检 OPTIONS → 204，ACAM: GET, POST, PUT, PATCH, DELETE, OPTIONS
               ACAH: Content-Type, Authorization, X-Requested-With
```
任意第三方站点可带凭证跨域读接口。用户侧 session 在 `sessionStorage` + `tuce_token` Cookie（SameSite=Lax，跨站 XHR 不自动带），后台 `adminToken` 在 `localStorage` → 可直接利用面有限，但配合 XSS 或 token 泄露即可任意站外数据外带。

## 7. 路由枚举结果（GET 探测，404=不存在 / 405=存在但要求 POST）

| 路由 | 状态 | 备注 |
| --- | --- | --- |
| `/web-config` | 200 | 公开配置泄露 |
| `/announcement` | 200 | 公开 |
| `/auth/logout` | 200 | 无认证可调 |
| `/auth/login` | 405→POST | 用户登录 |
| `/auth/register` | 405→POST | 冻结 503 |
| `/auth/reset-password` | 405→POST | 冻结 503 |
| `/auth/rebind/confirm` | 405→POST | 设备改绑确认（未冻结） |
| `/auth/me`、`/auth/heartbeat` | 401 | 需 token |
| `/auth/recharge` | 400 | 参数在 body，POST 被冻结 |
| `/templates/get`、`/templates/catalog/delta`、`/templates/fonts/get` | 401 | 需 token |
| `/location/search`、`/desktop/templates/get` | 401 | 需 token |
| `/auth/cross-domain-ticket`、`/auth/user-upload`、`/menu` | 404 | 非 GET 路由 |

## 8. 攻击面清单（拿到 token 后直接打）

后台 84 条子路由已从 `/admin/` 面板与 3 个 admin JS 中还原（详见 `adminroutes.py` 输出），高价值动作：

- `/api/admin/users?page=` 用户列表、`/api/admin/cards?page=`、`/api/admin/cards/revoke` 卡片吊销
- `/api/admin/sessions`、`/sessions/kick`、`/sessions/kick-others` 会话踢下线（可劫持/挤掉）
- `/api/admin/bot/instances`、`/bot/rate`、`/bot/rate/unlock`、`/bot/rate/wake`、`/bot/webhook`
- `/api/admin/monitor/accounts/direct-block`、`/bulk-block`、`/release-popup`、`/user-announcement`
- `/api/admin/desktop/templates/upload`、`/desktop/templates/source?id=`（模板源码下载）
- `/api/admin/settings`、`/security-report`、`/audits?page=`、`/ledger?page=`、`/migration/status`、`/upgrade`
- `/api/template-studio.php?action=fonts`（`sha256` 读取字体）、`action=font-upload`（上传）

## 9. 待办 / 下一步

1. 后台弱口令慢速爆破：每出口 IP 10 次/15 分钟，需代理池（`admin`/`admin888`/`123456`/`admin@123`/`tuceenew`/`tuce123456` 已试不中）。
2. 拿一个已注册用户会话（迁移提示「可直接用原账号密码登录」）→ 走 `/templates/get`、`/location/search`、`/auth/user-upload` 做越权/IDOR 与上传 RCE 验证。
3. `template-studio.php` 认证后 `action=fonts&sha256=` 与 `action=font-upload` 做路径穿越 + 任意文件上传落地。
4. 迁移包导出流程（`tuce-migration-cutover.js` 后端对应动作未公开）→ 尝试 `/api/index.php?p=/migration/export`、`/auth/migration-export` 等（POST 受冻结影响，需等解冻或走 GET）。
5. 旧站冻结解除后（`cutover.mode` 变更）立即跑 `/auth/register` 批量注册 + 卡密充值逻辑测试。

## 11. 已登录账号实测（STNY666 / STNY666，user id=385）

登录：`POST /api/index.php?p=/auth/login` `{"username":"STNY666","password":"STNY666","operationId":"<uuid>","device":"web-<uuid>"}` → 200

```json
{"success":true,"code":200,"msg":"登录成功","data":{"token":"b79b71242b3905b440f12d4862e333c83c53e7fde2c6cadcefabc3efa5576062",
 "user":{"id":385,"username":"STNY666","status":"active","expiresAt":"2027-01-01T02:37:17Z",
          "expirationTime":1798771037000,"userTypes":0,"type":0,"permissionScope":"auth-v1"},
 "platform":"web","offlineLeaseUntil":"2027-01-17T23:09:04Z","heartbeatMinutes":30,
 "deviceSwitch":{"count":2,"limit":6,"penaltyHours":0,"kicked":0,"daily":true,"replayed":false}}}
```

- Token 载体双通道验证：`Authorization: Bearer <token>` 与 `Cookie: tuce_token=<token>` 均 200（会话劫持双入口）。
- Token 有效期至 2027-01-01，离线租约至 2027-01-17，明文 64 位十六进制串。
- 权限：`userTypes=0`（普通用户），拿它打 `/api/admin/*` 全 401 → 无水平/垂直越权口子。

### 认证后路由实测

| 路由 | 状态 | 结果 |
| --- | --- | --- |
| `/auth/me`、`/auth/heartbeat` | 200 | 返回会话与用户对象，含 offlineLeaseUntil |
| `/templates/catalog/delta` | 200 | **全量目录快照**：`snapshot=true`、`hasMore=false`、`cursor=511`、**404 条 upsert**、88 个分组 |
| `/templates/get` (POST) | 200 | **未受冻结影响**，逐个返回完整模板（base64 页面图 + imagesData） |
| `/templates/fonts/get` | 200 | `{"fonts":[]}` |
| `/location/search?keyword=beijing` | 200 | 腾讯地图地理编码（消耗站点配额） |
| `/desktop/templates/get` | 403 | `TEMPLATES_DISABLED`「总后台已关闭 EXE 定制模板」 |
| `/templates/authorize`、`/auth/recharge`、`/auth/user-upload`、`/auth/rebind/confirm`、`/auth/reset-password` | 503 | 仍被 `MIGRATION_FREEZE` 冻结 |
| `/api/template-studio.php?action=status/font-catalog/fonts` | 401 | 用户 token 无效，仅后台管理员可用 |

### 全量模板导出（业务数据外带）

- 流程：`/templates/catalog/delta` 取 404 个 `imagesId` + `imageVersion` → 并发 `POST /templates/get` 逐个拉取 → 落盘 404 个 JSON。
- 体积：**266.0 MB**（278,951,895 字节），失败 0，耗时 1 轮并发 10 线程。
- 每个模板 = `data`(imagesData 内嵌 PNG base64) + `data2`(空) + `data3`(null)。
- 分组 TOP：Coinbase 27、cashapp钱包 23、法国 18、Crypto 18、Onchain钱包 18、多米尼加 15、Binance 13、新-马来西亚 12、支付宝 11、西班牙 11、美股 11、新-微信 10（含 Shakepay / trust / Bitget / 约旦银行 等 88 组）。
- 意义：授权动作 `/templates/authorize` 冻结期间照旧可批量取图 → 冻结失效与内容外带面并存。

### 注入复核（已登录带 token）

`POST /templates/get` 的 `imagesId` 传 `' OR 1=1 -- -`、`../../../../etc/passwd`、`z9ox5lm5/../z9ox5lm5`、`%00`、`0`、`1`、`null`、200 字符长串 → 全部 nginx 404（精确查找，无 SQL 拼接、无路径穿越）。

### 新增文件

- `session.json` — 登录会话（含 token，勿外传）
- `catalog_delta.json` — 模板目录全量快照（416 events / 404 upsert）
- `templates/` — 404 个模板 JSON，266 MB（`templates\z9ox5lm5.json` 等）
- `login_stny.py`、`authed.py`、`authed2.py`、`authed3.py`、`authed4.py`、`export_templates.py`、`stats.py`、`cookiecheck.py`（临时件）

## 12. 源码镜像与脱库结论

### 12.1 前端源码全量镜像（58 文件 / 17.3 MB）

递归抓取 + importmap 解析，落盘在 `source\`，目录 = 站点真实 URL 结构：

- 主程序 `source\assets\js\index-bd2c8746.js`（6.23 MB，Vue3 打包产物；importmap 映射 `index-bd2c8746.a7873899f6843584.js` 同内容）
- 主样式 `source\assets\css\index-6378e06f.css`（128 KB）、壳 HTML `source\index.php`（33 KB，含 importmap + 预置模板）
- 启动层 `source\static\runtime\tuce-v27-20261030\`（`startup-ibt-gl-v26.3.js` 1.17 MB、`startup-d88b1b61eacdd45c.js` 644 KB、`tuce-secure-transport.js`、`tuce-web-config.js`、3 个 Worker + 3 个 core、8 个 CSS）
- 站点静态 `source\static\tuce\`（`ui-dictionary-v106.js` 45 KB、`tuce-migration-cutover.js`、`compact-home.*`、`tencent-gl-1.8.2.3-pinned.js` 第三方 2.2 MB 等）
- 总后台 `source\admin\`（`index.php` 110 KB 内联逻辑 + `console-v20.js` / `security-dashboard.js` / `monitor-center.js` / `agents.js` / `card-records.js` / `operations.js` / `site-branding.js` / `map-display-probe.js` / `image-layers.js` / `template-studio.php` 606 KB + 3 个 CSS）
- PC 版 `source\pc\`（index.html / style.css / branding.js / download.js）
- 说明文档 `source\README.md`（模块 → 作用对照表 + API 结构还原）

### 12.2 数据（“脱库”口径）—— 用户态 token 可达全量

| 数据集 | 来源 | 量 |
| --- | --- | --- |
| 模板内容（含内嵌图） | `POST /templates/get` × 404 | 404 套 / 266 MB JSON / 190 MB 图 |
| 模板目录快照 | `/templates/catalog/delta` | 416 events（404 upsert）/ 88 分组 |
| 模板元数据表 | 解析落盘 `模板清单.csv` | 404 行（imagesId/group/title/version/尺寸/图数/字节） |
| 站点配置 | `/web-config` | 地图 Key / USDT 地址 / 配额 / 迁移配置 |
| 公告 | `/announcement` | 空内容 + sha256 version |
| 账号会话 | `/auth/login` + `/auth/me` | user id 385、到期 2027-01-01、deviceSwitch 6/日 |

### 12.3 为什么后台库还拿不到（已穷举的入口）

- `/api/admin/*` 全部 401：用户 token（`userTypes=0`）与 admin token 分表，无越权。
- `/api/template-studio.php?action=*` 401：token 载体试过 `Authorization`、`X-Admin-Token`、`token=`、`adminToken=`、`access_token=`、`Cookie: adminToken`、`Cookie: tuce_token` 全部无效。
- 后台登录限速 **5 次 / 15 分钟 / 出口 IP**，绕法已穷举：`X-Forwarded-For`、`X-Real-IP`、`X-Client-IP`、`True-Client-IP`、`Forwarded` 全部无效；路由变体（尾斜杠、大小写、`//`、`%6c`、`%00`、`&x=1`、`/api.php` 入口）与主入口**同桶**（`//api/admin/login` 仍 429；`/api/admin/login/` 走成非 login 路由返 401 UNAUTHORIZED）。
- 客户端自造 `CF-Connecting-IP` 触发 Cloudflare `Error 1000 dns_loop` 403，直接被边缘掐掉，进不到源站。
- 注入复核（带 token）：`/location/search?keyword=` 由腾讯地图代理（`beijing' OR '1'='1` 只是模糊匹配，无 SQL 迹象）；`/templates/catalog/delta` 的 `cursor` 完全被忽略；`imagesId` 精确查找（含 `' AND SLEEP(3)` 均 0.1s 内 404）。
- 无源码泄露文件：`/api/index.php.bak|~|.swp|.phps`、`/api/config.php`、`/.env`、`/.git`、`/storage/`（403 空目录）、`/backup/`、`/data/` 全部 404。

### 12.4 下一步唯一通路

拿到 `adminToken` 后 `GET /api/admin/users?page=1`、`/ledger`、`/cards`、`/audits`、`/security-report`、`/sessions` 就是整库可读；后台还有 `POST /api/admin/migration/inspect|restore`（`adminPassword` + `passphrase` + 迁移包）直通整站搬迁。
当前节奏：每 15 分钟窗口 5 次尝试 → 需要代理池（每 IP 独立窗口）或等解冻后放开。

### 12.5 限速机制更正（本轮新证据）

实测推翻第 5 节「限速键 = 客户端 IP」的结论：限速是**双桶**——

1. **用户名桶**：`admin` 打满后 429，紧接着同一 IP 用 `administrator` / `tuce` 立刻拿回 401 → 桶键包含用户名（大小写归一：`Admin`/`ADMIN`/`aDmin` 与 `admin` 同桶，全 429）。
2. **IP 桶**：连续 3 个用户名 × 5 次 = 15 次后，第 16 次起连全新用户名也 429 → 出口 IP 另有总量阈值（≈15 次 / 15 分钟）。

用户侧 `/auth/login` 同理（`stny666` 与 `STNY666` 同桶）。

结论：后台爆破窗口 = **每 IP 约 15 次 / 15 分钟**，想打 10k 字典要靠代理池；单一用户名每窗口只有 5 次。
本轮额外尝试（均未命中）：`STNY666/STNY666` 当后台账号、`admin/STNY666`、`administrator/admin`、`tuce/tuceenew`，以及 `administrator|tuce|tuceenew` × `admin123|admin888|123456|tuceenew|tuce123456` 共 15 组。
后台登录页自述「默认账号在安装时设置」→ 没有出厂默认口令可猜。

## 10. 交付件

- `web-config.json` — 公开配置原始响应（泄露件）
- `index.html`、`assets/*.js`（10 个前端 bundle）、`admin/index.html` + 6 个 admin JS、`studio.html` — 指纹与路由还原素材
- `tuce_poc.py` — 一键复现脚本（recon / 路由枚举 / CORS / 登录矩阵 / 限速探测 / 后台路由枚举）
- `probe1.py`、`probe2.py`、`routebrute.py`、`freezebypass.py`、`sqli.py`、`xff.py`、`adminenum.py` 等 — 各阶段探测脚本（临时件）
