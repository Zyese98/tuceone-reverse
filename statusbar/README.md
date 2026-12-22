# 原站手机状态栏（手机框架）· 1:1 clone 包

用无头 Edge + CDP 从原站真渲染页面 `#/images/pages/gongshang/page6` 里整段 clone 下来的，**不是描数字**。

## 文件
| 文件 | 说明 |
| --- | --- |
| `statusbar_host.html` | 原站 `[data-tuce-private-top-host]` 的完整 outerHTML，2705 字符，一字未改 |
| `statusbar.css` | 原站 scoped CSS：`.statusMain[data-v-0eb90656], .statusMain[data-v-c4ca57e6]{position:absolute;z-index:100;width:100%;height:120px;display:flex}` 等 4 条 |
| `index.html` | 可直接双击看的 1:1 demo（1300 画布 + 自适应缩放 + 原站 CSS + 原站 DOM + 本地图片） |
| `showimage.html` | 整个 `#showImage` 的 150 KB HTML（含模板内容，作参照） |
| `imgs.json` | 这一页用到的图片 URL 清单 |

图片本体在 `C:\Users\Administrator\Documents\图册\图册模板站\images\sb\`（原站 `/assets/images/` 全量 1353 张）。

## 复用方法（做站 / 做软件都一样）
1. 页面放一个 `width:1300px` 的容器，按 `scale = 视口宽/1300` 做 `transform:scale()`（原站就是这么缩的，实测 `0.27102` = 视口 352px）。
2. 把 `statusbar.css` 两条 `.statusMain` 规则带上（其它都是 inline style，DOM 自带）。
3. 把 `statusbar_host.html` 整段塞进容器最顶上；它自身 `height:171px`，占位（**流式**）。
4. 页面内容紧接其后，`margin-top:-2px` → 内容起点 y=169（原站实测，bg 图 top=169 验证过）。
5. 图片按 `imgs.json` / DOM 里的文件名取，同名替换路径即可。

## clone 里量到的关键数值（与 DOM inline style 完全一致）
- host：`height:171px`，`position:relative; z-index:99999999`
- `.statusMain`：`position:absolute; z-index:100; width:100%; height:120px; display:flex`
- 时间：`margin-top:60; font-size:54; margin-left:166; font-weight:600`，`span{font-family:tuceStatusTimeFont}`
- 信号盒：`margin-top:42; width:94`，主卡 `img width:90; height:65; position:absolute`，副卡 `width:81; margin-top:4; margin-left:4; position:absolute`
- WiFi 盒：`margin-top:56; width:85`，内层 `margin-top:-6`，`img width:70`
- 电池盒：`background-color:#bdbdbd; width:86; height:46; margin-right:3; margin-top:64; border-radius:14; overflow:hidden; text-align:center; font-size:42; font-weight:600`
  - 数字层：`width:100%; color:#fff; position:absolute; z-index:2; top:2px`
  - 填充条：`width:<电量>%; background:#000; height:100%; position:absolute; z-index:1; top:0`（≤20% → `#e84e3d`，充电 `#34c659`，省电 `#fdd50a`）
- 正极：`width:6; height:15; margin-top:80; margin-right:123; border-radius:999px`
- SmartGuide 层：`position:absolute; width:100%; height:80px; text-align:center; z-index:9999999`

## 说明
- 这是 **style 1（黑字浅底）+ 双卡 + WiFi + 25% 电量** 的一种状态快照；不同数据/机型的分支在原站组件里由 `v-if` 切换，clone 里保留的是本次渲染命中的分支（其余是 `<!---->` 占位）。
- 电池这块我上一版按代码里的另一分支写成「4px `#989898` 描边盒」，与真渲染不符 —— 以 clone 为准（灰底 + 数字 top:2 + 填充宽度=电量%）。
- 字体 `tuceStatusTimeFont` 文件未公开，`font-family` 名先留着，本地回退系统字体。
