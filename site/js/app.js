(function () {
  'use strict';
  var D = window.TUCE_TEMPLATES || [];
  var G = window.TUCE_GROUPS || [];
  var byId = {};
  D.forEach(function (t) { byId[t.id] = t; });
  var byGroup = {};
  D.forEach(function (t) { (byGroup[t.g] = byGroup[t.g] || []).push(t); });

  var MODELS = [
    { type: 'iphone14', title: '苹果 14', h: 171 }, { type: 'iphone16', title: '苹果 16', h: 171 },
    { type: 'iphone11', title: '苹果 11', h: 171 }, { type: 'iphoneX', title: '苹果 X', h: 171 },
    { type: 'iphone7', title: '苹果 7', h: 95 }, { type: 'iPhone17PM', title: '苹果 17 PM', h: 180 },
    { type: 'huawei1', title: '华为 1', h: 120 }, { type: 'huawei2', title: '华为 2', h: 109 },
    { type: 'xiaomi1', title: '小米 1', h: 116 }, { type: 'xiaomi2', title: '小米 2', h: 109 },
    { type: 'oppo1', title: 'OPPO', h: 111 }, { type: 'vivo1', title: 'VIVO 1', h: 101 },
    { type: 'vivo2', title: 'VIVO 2', h: 101 }, { type: 'vivo3', title: 'VIVO 3', h: 148 },
    { type: 'iqoo1', title: 'iQOO 1', h: 114 }, { type: 'iqoo2', title: 'iQOO 2', h: 146 },
    { type: 'chunzhi', title: '锤子', h: 109 }, { type: 'hongmo', title: '红魔', h: 105 },
    { type: 'meizhu', title: '魅族 1', h: 106 }, { type: 'meizhu2', title: '魅族 2', h: 106 },
    { type: 'shanxin', title: '三星 1', h: 101 }, { type: 'shanxin2', title: '三星 2', h: 101 },
    { type: 'sanxingyingwen', title: '三星英文', h: 130 }, { type: 'rongyao1', title: '荣耀', h: 111 }
  ];
  var HEIGHTS = {};
  /* 每个机型状态栏的几何参数（原站组件里扒出来的：根块高度 / 时间 margin-top / font-size / margin-left） */
  var SBM = {
    iphone14: { h: 171, top: 60, font: 54, left: 166 }, iphone16: { h: 171, top: 60, font: 54, left: 166 },
    iphone11: { h: 171, top: 60, font: 54, left: 90 }, iphoneX: { h: 171, top: 60, font: 54, left: 166 },
    iphone7: { h: 95, top: 60, font: 54, left: 166 }, iPhone17PM: { h: 180, top: 60, font: 54, left: 166 },
    huawei1: { h: 120, top: 34, font: 55, left: 92 }, huawei2: { h: 109, top: 32, font: 43, left: 48 },
    iqoo1: { h: 114, top: 32, font: 43, left: 48 }, iqoo2: { h: 146, top: 30, font: 48, left: 176 },
    oppo1: { h: 111, top: 34, font: 41, left: 148 }, xiaomi1: { h: 116, top: 34, font: 41, left: 70 },
    xiaomi2: { h: 109, top: 28, font: 37, left: 123 }, chunzhi: { h: 109, top: 28, font: 40, left: 60 },
    hongmo: { h: 105, top: 28, font: 40, left: 60 }, meizhu: { h: 106, top: 28, font: 45, left: 79 },
    meizhu2: { h: 106, top: 28, font: 45, left: 79 }, shanxin: { h: 101, top: 28, font: 45, left: 79 },
    shanxin2: { h: 101, top: 30, font: 46, left: 34 }, sanxingyingwen: { h: 130, top: 28, font: 45, left: 79 },
    vivo1: { h: 101, top: 30, font: 46, left: 88 }, vivo2: { h: 101, top: 30, font: 46, left: 88 },
    vivo3: { h: 148, top: 30, font: 48, left: 350 }, rongyao1: { h: 111, top: 60, font: 54, left: 90 }
  };
  /* 原站状态栏图标资源（/assets/images/*.png，已下载到 images/sb/） */
  var SBICON = {
    1: {   // style 1：黑色图标
      sig: { 1: 'xinhao1-a9910384.png', 2: 'xinhao2-93431a17.png', 3: 'xinhao3-909218fc.png', 4: 'xinhao4-612d1218.png' },
      wifi: { 1: 'wifi-eb5794b0.png', 2: 'wifi2-218a7afa.png', 3: 'wifi3-b5390da0.png' },
      gg: { 1: '4g-9bbf8a79.png', 2: '5g-932263ab.png', 3: 'led-c1270f5c.png' },
      dw: 'dingwei-0d680de7.png', chong: 'congdian2-c87d7b8e.png',
      sig2: { 1: 'xinhao2_1-ebd4ef86.png', 2: 'xinhao2_2-c163881d.png', 3: 'xinhao2_3-deb8c453.png', 4: 'xinhao2_4-19123aab.png' },
      ka2: { 1: 'ka2_1-78c0817e.png', 2: 'ka2_2-3ffdceb8.png', 3: 'ka2_3-9ea38988.png', 4: 'ka2_4-b758c7c6.png' },
      moshi: ['', 'gongzhuo-0fe7e907.png', 'geren-99fbb7cf.png', 'shuimian-6d844142.png', 'jiashi-734d3fce.png', 'zhanglian-04551fa9.png', 'youxi-40be4d62.png', 'yundong-9e1e8aad.png', 'yuedou-9056ea33.png', 'jingying-30654f16.png']
    },
    2: {   // style 2：白色图标
      sig: { 1: 'xinhao1-0b2ad21a.png', 2: 'xinhao2-3c55edff.png', 3: 'xinhao3-e891121a.png', 4: 'xinhao4-0a064acb.png' },
      wifi: { 1: 'wifi-4943a350.png', 2: 'wifi2-1b0b3ed6.png', 3: 'wifi3-b052fd46.png' },
      gg: { 1: '4g-29faec86.png', 2: '5g-7d6e0c6d.png', 3: 'led-84f41282.png' },
      dw: 'dingwei-d3f3e4cf.png', chong: 'congdian2-cd792baf.png',
      sig2: { 1: 'xinhao2_1-74ff8433.png', 2: 'xinhao2_2-74ff8433.png', 3: 'xinhao2_3-a5730823.png', 4: 'xinhao2_4-882900b3.png' },
      ka2: { 1: 'ka2_1-07058084.png', 2: 'ka2_2-e143f3f5.png', 3: 'ka2_3-9ea38988.png', 4: 'ka2_4-64c30935.png' },
      moshi: ['', 'gongzhuo-72291dca.png', 'geren-46d60742.png', 'shuimian-e53cf027.png', 'jiashi-2e43436c.png', 'zhanglian-c6639f6c.png', 'youxi-b0f6e426.png', 'yundong-f8e52d97.png', 'yuedou-88234e2a.png', 'jingying-f7788033.png']
    }
  };
  MODELS.forEach(function (m) { HEIGHTS[m.type] = m.h; });

  var app = document.getElementById('app');
  var cur = null;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c];
    });
  }
  function q(id) { return document.getElementById(id); }
  function go(h) { location.hash = h; }

  /* ================= 顶栏 ================= */
  function topbar() {
    return '<div class="top"><div class="in">' +
      '<a class="logo" href="#/"><i></i>图册模板库</a>' +
      '<nav><a href="#/">首页</a><a href="#/c/0">全部分类</a><a href="#/r">随机一套</a></nav>' +
      '<div class="search"><span>⌕</span><input id="q" placeholder="搜索分类 / 标题 / imagesId"></div>' +
      '</div></div>';
  }
  function wireTop() {
    var el = q('q');
    if (!el) return;
    el.value = state.q || '';
    el.onkeydown = function (e) {
      if (e.key === 'Enter') {
        var v = el.value.trim();
        state.q = v;
        go(v ? '#/s/' + encodeURIComponent(v) : '#/');
      }
    };
  }

  /* ================= 首页 ================= */
  function viewHome() {
    var totalFields = D.reduce(function (s, t) { return s + t.n; }, 0);
    var withSb = D.filter(function (t) { return t.hasSb; }).length;
    var h = topbar();
    h += '<div class="wrap">';
    h += '<div class="hero"><div>' +
      '<h1>图册模板库 · <b>' + D.length + '</b> 套可编辑模板</h1>' +
      '<p>全套页面底图 + 绝对定位字段已本地化：点开即改字，状态栏 / 通知栏都能调，改完直接导 JSON。分类按品牌与场景分好，' + G.length + ' 个分类一键直达。</p>' +
      '<div class="kpis">' +
      '<div class="kpi"><b>' + D.length + '</b><span>模板总数</span></div>' +
      '<div class="kpi"><b>' + G.length + '</b><span>分类</span></div>' +
      '<div class="kpi"><b>' + totalFields + '</b><span>可编辑字段</span></div>' +
      '<div class="kpi"><b>' + withSb + '</b><span>内置状态栏</span></div>' +
      '</div></div>' +
      '<div class="go"><button class="btn" onclick="location.hash=\'#/r\'">随机看一套</button>' +
      '<button class="btn ghost" onclick="location.hash=\'#/c/0\'">按分类逛</button></div>' +
      '</div>';

    h += '<h2 class="h"><span class="bar"></span>分类总览 <small>' + G.length + ' 个分类 · 按数量排序</small></h2>';
    h += '<div class="ggrid">';
    G.forEach(function (g, i) {
      h += '<a class="gcard" href="#/g/' + encodeURIComponent(g.g) + '">' +
        '<div class="th">' + (g.cover ? '<img loading="lazy" src="' + g.cover + '">' : '<div class="none">无封面</div>') + '</div>' +
        '<div class="cap"><b>' + esc(g.g) + '</b><span>' + g.n + ' 套</span></div></a>';
    });
    h += '</div></div>';
    app.innerHTML = h;
    wireTop();
  }

  /* ================= 分类索引 ================= */
  function viewCats() {
    var h = topbar() + '<div class="wrap"><div class="crumb"><a href="#/">首页</a> / <em>全部分类</em></div>';
    h += '<h2 class="h"><span class="bar"></span>全部分类 <small>共 ' + G.length + ' 个</small></h2><div class="ggrid">';
    G.forEach(function (g) {
      h += '<a class="gcard" href="#/g/' + encodeURIComponent(g.g) + '">' +
        '<div class="th">' + (g.cover ? '<img loading="lazy" src="' + g.cover + '">' : '<div class="none">无封面</div>') + '</div>' +
        '<div class="cap"><b>' + esc(g.g) + '</b><span>' + g.n + ' 套 / ' + g.fields + ' 字段</span></div></a>';
    });
    h += '</div></div>';
    app.innerHTML = h; wireTop();
  }

  /* ================= 分类页 ================= */
  function viewGroup(name) {
    var list = byGroup[name] || [];
    var h = topbar() + '<div class="wrap">';
    h += '<div class="crumb"><a href="#/">首页</a> / <a href="#/c/0">全部分类</a> / <em>' + esc(name) + '</em></div>';
    h += '<h2 class="h"><span class="bar"></span>' + esc(name) + ' <small>' + list.length + ' 套模板</small></h2>';
    h += tgridHtml(list);
    h += '</div>';
    app.innerHTML = h; wireTop();
  }

  /* ================= 搜索页 ================= */
  function viewSearch(kw) {
    var k = kw.toLowerCase();
    var list = D.filter(function (t) { return (t.g + ' ' + t.t + ' ' + t.id).toLowerCase().indexOf(k) >= 0; });
    var h = topbar() + '<div class="wrap">';
    h += '<div class="crumb"><a href="#/">首页</a> / <em>搜索：' + esc(kw) + '</em></div>';
    h += '<h2 class="h"><span class="bar"></span>搜索结果 <small>' + list.length + ' 套</small></h2>';
    h += list.length ? tgridHtml(list) : '<div class="empty">没有匹配的模板</div>';
    h += '</div>';
    app.innerHTML = h; wireTop();
  }

  function tgridHtml(list) {
    var h = '<div class="tgrid">';
    list.forEach(function (t) {
      h += '<a class="tcard" href="#/t/' + t.id + '">' +
        '<div class="th">' + (t.bg ? '<img loading="lazy" src="' + t.bg + '">' : '<div class="empty">无底图</div>') + '</div>' +
        '<div class="cap"><b>' + esc(t.t) + '</b><span>' + esc(t.g) + ' · ' + t.id + ' · ' + t.n + ' 字段</span></div></a>';
    });
    return h + '</div>';
  }

  /* ================= 详情页 ================= */
  function viewDetail(t) {
    cur = {
      t: t,
      vals: t.f.map(function (f) { return f.v; }),
      sb: (function () { var s = JSON.parse(JSON.stringify(t.sb)); s.pad = 0; s.push = true; s.bgMode = 'tpl'; s.gg = 1; s.dw = 0; s.moshi = 0; s.icon = 0; s.on = !!t.hasSb; s.dual = 2; s.chong = s.chong ? 1 : 0; s.sheng = s.sheng ? 1 : 0; return s; })(),
      notice: { on: false, title: '微信', body: '微信支付 · 收款到账通知', time: 'now' }
    };
    var h = topbar() + '<div class="wrap">';
    h += '<div class="crumb"><a href="#/">首页</a> / <a href="#/g/' + encodeURIComponent(t.g) + '">' + esc(t.g) + '</a> / <em>' + esc(t.t) + '</em></div>';
    h += '<div class="detail">';
    h += '<div class="phoneWrap"><div class="phone" id="phone"><div class="stage" id="stage"></div></div>' +
      '<div class="meta" style="margin-top:8px;text-align:center">' + Math.round(t.w || 0) + ' × ' + Math.round(t.h || 0) + ' · ' + t.id + '</div></div>';
    h += '<div class="panel">';
    /* 状态栏控制 */
    h += '<div class="card"><h3>状态栏 <small>' + (t.hasSb ? '本站 31 套自带状态栏之一，默认开' : '该模板未带状态栏数据，原站默认关，可手动开') + '</small></h3><div class="rows">' +
      '<label class="row"><input type="checkbox" id="sbOn"' + (cur.sb.on ? ' checked' : '') + '> 显示状态栏</label>' +
      '<label class="row">机型 <select id="sbModel">' + MODELS.map(function (m) {
        return '<option value="' + m.type + '"' + (m.type === cur.sb.model ? ' selected' : '') + '>' + m.title + '（' + m.h + '）</option>';
      }).join('') + '</select></label>' +
      '<label class="row">时间 <input type="text" id="sbDate" value="' + esc(cur.sb.date) + '" size="8"></label>' +
      '<label class="row">电量 <input type="number" id="sbBat" value="' + cur.sb.bat + '" min="0" max="100" style="width:76px"></label>' +
      '<label class="row">信号 <select id="sbSig">' + [0, 1, 2, 3, 4].map(function (n) {
        return '<option value="' + n + '"' + (n === cur.sb.sig ? ' selected' : '') + '>' + (n === 0 ? '无' : n + ' 格') + '</option>';
      }).join('') + '</select></label>' +
      '<label class="row">WiFi <select id="sbWifi">' + [['0', '无'], ['1', '1 格'], ['2', '2 格'], ['3', '3 格']].map(function (p) {
        return '<option value="' + p[0] + '"' + (Number(cur.sb.wifi) === Number(p[0]) ? ' selected' : '') + '>' + p[1] + '</option>';
      }).join('') + '</select></label>' +
      '<label class="row">前景色 <select id="sbFg">' + [['auto', '自动'], ['white', '白色'], ['black', '黑色']].map(function (p) {
        return '<option value="' + p[0] + '"' + (p[0] === cur.sb.fg ? ' selected' : '') + '>' + p[1] + '</option>';
      }).join('') + '</select></label>' +
      '<label class="row">网络 <select id="sbGg">' + [['0', '无'], ['1', '4G'], ['2', '5G'], ['3', 'LED']].map(function (p) {
        return '<option value="' + p[0] + '">' + p[1] + '</option>';
      }).join('') + '</select></label>' +
      '<label class="row">专注模式 <select id="sbMoshi">' + ['无', '工作', '个人', '睡眠', '驾驶', '专注5', '游戏', '运动', '阅读', '静音'].map(function (n, i) {
        return '<option value="' + i + '">' + n + '</option>';
      }).join('') + '</select></label>' +
      '<label class="row">通知图标 <select id="sbIcon">' + [['0','无'],['1','1 个'],['2','2 个'],['3','3 个']].map(function (p) {
        return '<option value="' + p[0] + '">' + p[1] + '</option>';
      }).join('') + '</select></label>' +
      '<label class="row"><input type="checkbox" id="sbDw"> 定位图标</label>' +
      '<label class="row">双卡 <select id="sbDual">' + ['无', '1', '2', '3', '4'].map(function (n, i) {
        return '<option value="' + i + '">' + (i === 0 ? '无' : n + ' 格') + '</option>';
      }).join('') + '</select></label>' +
      '<label class="row"><input type="checkbox" id="sbChong"> 充电图标</label>' +
      '<label class="row"><input type="checkbox" id="sbSheng"> 省电(黄)</label>' +
      '<label class="row">上边距 <input type="number" id="sbPad" value="0" min="-80" max="160" step="4" style="width:76px"></label>' +
      '<label class="row">底色 <select id="sbBgMode">' +
        [['none', '透明（原站默认）'], ['tpl', '模板色'], ['white', '白色'], ['black', '黑色']].map(function (p) {
          return '<option value="' + p[0] + '">' + p[1] + '</option>';
        }).join('') + '</select></label>' +
      '<label class="row" title="原站状态栏是流式块（height 171/120…），内容 margin-top:-2px 紧接其后；这里同样把整页下移"><input type="checkbox" id="sbPush"> 页面整体下移（原站默认）</label>' +
      '</div></div>';
    /* 通知栏控制 */
    h += '<div class="card"><h3>通知栏 <small>可选的顶部通知横幅</small></h3><div class="rows">' +
      '<label class="row"><input type="checkbox" id="ntOn"> 显示通知栏</label>' +
      '<label class="row">标题 <input type="text" id="ntTitle" value="' + esc(cur.notice.title) + '"></label>' +
      '<label class="row">内容 <input type="text" id="ntBody" value="' + esc(cur.notice.body) + '" size="34"></label>' +
      '</div></div>';
    /* 字段 */
    h += '<div class="card"><h3>字段编辑 <small>' + t.n + ' 个 · 改完左侧实时生效</small></h3><div class="fields" id="fields">';
    t.f.forEach(function (f, i) {
      if (f.img) {
        h += '<div class="frow"><label>' + esc(f.ti || '图片') + '</label><input value="[图片字段] ' + esc(basename(f.img)) + '" readonly><span class="ty">file</span></div>';
      } else {
        h += '<div class="frow"><label title="' + esc(f.ti) + '">' + esc(f.ti || f.key || ('字段' + (i + 1))) + '</label>' +
          '<input data-i="' + i + '" value="' + esc(cur.vals[i]) + '">' +
          '<span class="ty">' + esc(f.ty || 'text') + '</span></div>';
      }
    });
    h += '</div></div>';
    /* 操作 */
    h += '<div class="card"><div class="acts">' +
      '<button class="btn" id="fill">随机填充</button>' +
      '<button class="btn ghost" id="reset">还原模板</button>' +
      '<button class="btn ghost" id="dl">下载当前 JSON</button>' +
      '<button class="btn ghost" id="prev">← 上一套</button>' +
      '<button class="btn ghost" id="next">下一套 →</button>' +
      '</div></div>';
    h += '</div></div></div>';
    app.innerHTML = h;
    wireTop();
    wireDetail();
    renderStage();
  }

  function basename(p) { return String(p || '').split('/').pop(); }

  /* ---------- 状态栏 / 通知栏 HTML ---------- */
  function crop(h) { return Math.max(0, Math.min(100, h)); }

  function lum(hex) {
    var m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(hex || '').trim());
    if (!m) return 1;
    var s = m[1];
    if (s.length === 3) s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2];
    var r = parseInt(s.slice(0, 2), 16) / 255, g = parseInt(s.slice(2, 4), 16) / 255, b = parseInt(s.slice(4, 6), 16) / 255;
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }
  /* 把附加图标（专注/定位）插进 left flex 尾部：让 moshi/dinwei 能与 w×s×d 交叉叠加 */
  /* iconList（通知栏小图标）：按 bundle 里的规则自绘 —— 外层 div margin-left:10px;margin-top:2px，每项 div display:inline-grid;width:60px;text-align:center，img 45×45 */
  var NOTIFY_ICONS = ['yunshanfu-aa007b40.png', 'xianyu-6feb93f4.png', 'baidu-b630a66d.png'];
  function notifyIconsHtml(n) {
    var out = '<div style="margin-left:10px;margin-top:2px">';
    for (var i = 0; i < Math.min(n, NOTIFY_ICONS.length); i++) {
      out += '<div style="display:inline-grid;width:60px;text-align:center"><img src="images/sb/' + NOTIFY_ICONS[i] + '" style="width:45px;height:45px"></div>';
    }
    return out + '</div>';
  }
  function insertLeftIcon(h, imgHtml) {
    var re = /<div[^>]*style="[^"]*display:\s*flex[^"]*"[^>]*>/g, m = null, pick = null;
    while ((m = re.exec(h))) {
      if (m[0].indexOf('margin-left: auto') >= 0) continue;
      if (m[0].indexOf('z-index: 999') >= 0) continue;
      pick = m; break;
    }
    if (!pick) return h;
    var start = pick.index + pick[0].length;
    var depth = 1, i = start;
    while (i < h.length && depth > 0) {
      if (h.substr(i, 4) === '<div') depth++;
      else if (h.substr(i, 6) === '</div>') { depth--; if (depth === 0) break; }
      i++;
    }
    return h.slice(0, i) + imgHtml + h.slice(i);
  }
  function sbHtml() {
    var t = cur.t, W = t.w || 1300, sb = cur.sb;
    if (!sb.on) return '';
    /* 优先用原站 1:1 克隆 DOM（24 机型 × style1/2 共 48 份，CDP 从原站切机型抓的） */
    var SBMODELS = window.TUCE_SB_MODELS || {};
    var kk = W / 1300;
    /* 底色先算，前景色（字色 + style1/2 图标集）再按"实际底色"的亮度自适应 */
    var bgSel = 'transparent';
    if (sb.bgMode === 'tpl') bgSel = (sb.bg && sb.bg !== 'none' && sb.bg !== '') ? sb.bg : (t.bgc || '#ffffff');
    else if (sb.bgMode === 'white') bgSel = '#ffffff';
    else if (sb.bgMode === 'black') bgSel = '#000000';
    var effBg = (bgSel === 'transparent') ? (t.bgc || '#ffffff') : bgSel;
    var autoD = lum(effBg) > 0.55;
    var fg2 = sb.fg === 'auto' ? (autoD ? '#000000' : '#ffffff') : (sb.fg === 'white' ? '#ffffff' : '#000000');
    var stN = (fg2 === '#ffffff') ? 2 : 1;
    var _w = Number(sb.wifi) || 0, _s = Number(sb.sig) || 1, _d = Number(sb.dual) || 0, _g = Number(sb.gg) || 0;
    var pfx = sb.model + '|1';
    var CL = null;
    /* 1) iphone14：交叉 + 附加轴（moshi / xinghaogg / dinwei） */
    var _tag = Number(sb.moshi) ? ('m' + Number(sb.moshi)) : (_g !== 1 ? ('g' + _g) : (Number(sb.dw) ? 'dw' : ''));
    var _tagKey = Number(sb.moshi) ? ('moshi' + Number(sb.moshi)) : (_g !== 1 ? ('xinghaogg' + _g) : (Number(sb.dw) ? 'dinwei1' : ''));
    if (Number(sb.icon)) CL = SBMODELS[pfx + '|icon' + Number(sb.icon)] || null;
    var _is14 = (sb.model === 'iphone14');
    var _ICONS = (window.TUCE_SB_ICONS || {})[sb.model] || {};
    var _iconTag = Number(sb.moshi) ? ((_ICONS.moshi || {})[String(Number(sb.moshi))] || null) : (Number(sb.dw) ? ((_ICONS.dinwei || {})['1'] || null) : null);
    if (!_iconTag && Number(sb.dw)) {
      /* 原站定位图标只在白/黑前景不同分支给；没有专属抓取时按当前前景色给同色 dingwei */
      _iconTag = (stN === 2)
        ? '<img src="images/sb/dingwei-0d680de7.png" style="width:50px;margin-left:10px;margin-top:65px;pointer-events:none">'
        : '<img src="images/sb/dingwei-d3f3e4cf.png" style="width:50px;margin-left:10px;margin-top:65px;pointer-events:none">';
    }
    if (_tag) {
      if (_is14) CL = SBMODELS[pfx + '|w' + _w + '-s' + _s + '-d' + _d + '-' + _tag] || null;
      else if (!_iconTag) CL = SBMODELS[pfx + '|' + _tagKey] || null;
    }
    if (!CL && _tag && _is14 === false && _iconTag) CL = null;
    if (!CL) CL = SBMODELS[pfx + '|w' + _w + '-s' + _s + '-d' + _d] || null;
    if (!CL && _tag) CL = SBMODELS[pfx + '|' + _tagKey] || null;
    /* 2) 单轴变体（其它机型） */
    if (!CL && _w !== 1 && SBMODELS[pfx + '|w' + _w]) CL = SBMODELS[pfx + '|w' + _w];
    if (!CL && _s !== 1 && SBMODELS[pfx + '|s' + _s]) CL = SBMODELS[pfx + '|s' + _s];
    if (!CL && _d !== 2 && SBMODELS[pfx + '|d' + _d]) CL = SBMODELS[pfx + '|d' + _d];
    if (!CL && _g !== 1 && SBMODELS[pfx + '|g' + _g]) CL = SBMODELS[pfx + '|g' + _g];
    if (!CL && _g !== 1 && SBMODELS[pfx + '|xinghaogg' + _g]) CL = SBMODELS[pfx + '|xinghaogg' + _g];
    if (!CL && Number(sb.moshi) && SBMODELS[pfx + '|moshi' + Number(sb.moshi)]) CL = SBMODELS[pfx + '|moshi' + Number(sb.moshi)];
    if (!CL && Number(sb.dw) && SBMODELS[pfx + '|dinwei' + Number(sb.dw)]) CL = SBMODELS[pfx + '|dinwei' + Number(sb.dw)];
    if (!CL && _w === 4 && SBMODELS[pfx + '|wifi4']) CL = SBMODELS[pfx + '|wifi4'];
    /* 3) 基线 */
    if (!CL) CL = SBMODELS[pfx] || SBMODELS[sb.model + '|2'] || null;
    if (CL) {
      var bg2 = bgSel;
      var h = CL;
      h = h.replace(/(height:\s*\d+px;\s*background-color:\s*)rgb\([^)]*\)/, '$1' + bg2);
      h = h.replace(/(;\s*color:\s*)rgb\([^)]*\)/, '$1' + fg2);
      h = h.replace(/(>\s*)\d{1,2}:\d{2}(\s*<)/, '$1' + sb.date + '$2');
      var pct2 = Math.max(0, Math.min(100, Number(sb.bat) || 0));
      /* 电量：捕获基线是 8%，按比例换算填充条宽度；数字文本同步 */
      h = h.replace(/width:\s*([\d.]+)%([^"]*background-color)/g, function (m0, p1, p2) {
        var v = parseFloat(p1);
        if (v >= 99.5) return m0;
        return 'width: ' + (Math.round(v / 8 * pct2 * 100) / 100) + '%' + p2;
      });
      h = h.replace(/(top:\s*2px;[^"]*"\s*>)\s*\d+/, '$1' + pct2);
      /* moshi / dinwei 与 w×s×d 交叉：轴克隆里抠附属 img 插左栏（cross+tag 命中时不插） */
      if (Number(sb.icon) > 0) h = insertLeftIcon(h, notifyIconsHtml(Number(sb.icon)));
      if (_iconTag && !( _is14 && _tag && SBMODELS[pfx + '|w' + _w + '-s' + _s + '-d' + _d + '-' + _tag] )) {
        h = insertLeftIcon(h, _iconTag);
      }
      if (false) {
        var _axk = pfx + '|' + (Number(sb.moshi) ? ('moshi' + Number(sb.moshi)) : 'dinwei1');
        var _ax = SBMODELS[_axk];
        if (_ax) {
          var axImgs = _ax.match(/<img[^>]+>/g) || [];
          for (var ii = 0; ii < axImgs.length; ii++) {
            var sm2 = axImgs[ii].match(/images\/sb\/([a-z0-9_\-]+\.png)/);
            if (sm2 && h.indexOf(sm2[1]) < 0) { h = insertLeftIcon(h, axImgs[ii]); break; }
          }
        }
      }
      /* 电量颜色：≤20% 红 / 充电绿 / 省电黄 / 否则黑(白前景时白)；充电图标按开关显隐 */
      var fill2 = pct2 <= 20 ? '#e84e3d' : (sb.chong ? '#34c659' : (sb.sheng ? '#fdd50a' : (stN === 2 ? '#ffffff' : '#000000')));
      h = h.replace(/(width:\s*[\d.]+%;\s*)background-color:\s*rgb\([^)]*\)/, '$1background-color:' + fill2);
      if (!sb.chong) h = h.replace(/(<img[^>]*congdian2[^>]*style=")/, '$1display:none;');
      var isW = (stN === 2);
      return '<div class="sb' + (isW ? ' sb-white' : '') + '" style="position:absolute;left:0;top:0;width:100%;display:block;z-index:100;pointer-events:none;transform-origin:top left' + (kk !== 1 ? ';transform:scale(' + kk + ')' : '') + '">' + h + '</div>';
    }
    var k = W / 1300;
    var GM = SBM[sb.model] || SBM.iphone14;
    var hh = GM.h || 171;
    var fg = fg2;
    var white = fg === '#fff' || fg === '#ffffff';
    var IC = SBICON[white ? 2 : 1];
    var bgc = bgSel;
    var pad = Number(sb.pad || 0);
    var img = function (n, st) { return '<img src="images/sb/' + n + '" style="pointer-events:none;' + st + '">'; };

    /* 左：时间（margin-top:60 / font-size:54 / margin-left:166 / 600 / font-family:tuceStatusTimeFont） */
    var left = '<div style="display:flex">' +
      '<div style="margin-top:' + (GM.top * k + pad) + 'px;font-size:' + (GM.font * k) + 'px;margin-left:' + (GM.left * k) + 'px;font-weight:600"><span>' + esc(sb.date) + '</span></div>';
    if (Number(sb.moshi)) left += img(IC.moshi[Number(sb.moshi)] || '', 'width:' + (60 * k) + 'px;margin-top:' + (62 * k) + 'px;margin-left:' + (4 * k) + 'px');
    if (Number(sb.dw)) left += img(IC.dw, 'width:' + (50 * k) + 'px;margin-top:' + (65 * k) + 'px;margin-left:' + (10 * k) + 'px');
    left += '</div>';

    /* 右：margin-left:auto; display:flex */
    var right = '<div style="margin-left:auto;display:flex">';
    /* 信号盒：margin-top:42; width:94 —— 单卡 img 90×? / 双卡叠 xinhao2_* 90×65 + ka2_* 81×81(mt4 ml4) */
    if (Number(sb.sig)) {
      if (Number(sb.dual)) {
        right += '<div style="margin-top:' + (42 * k) + 'px;width:' + (94 * k) + 'px">' +
          img(IC.sig2[Number(sb.sig)], 'width:' + (90 * k) + 'px;height:' + (65 * k) + 'px;position:absolute') +
          img(IC.ka2[Number(sb.dual)], 'width:' + (81 * k) + 'px;position:absolute;margin-top:' + (4 * k) + 'px;margin-left:' + (4 * k) + 'px') +
          '</div>';
      } else {
        right += '<div style="margin-top:' + (42 * k) + 'px;width:' + (94 * k) + 'px">' + img(IC.sig[Number(sb.sig)], 'width:' + (90 * k) + 'px') + '</div>';
      }
    }
    /* WiFi 或 4G/5G：margin-top:56; width:85；内层 margin-top:-6 */
    if (Number(sb.wifi)) right += '<div style="margin-top:' + (56 * k) + 'px;width:' + (85 * k) + 'px"><div style="margin-top:' + (-6 * k) + 'px">' + img(IC.wifi[Math.min(3, Math.max(1, Number(sb.wifi)))], 'width:' + (70 * k) + 'px') + '</div></div>';
    else if (Number(sb.gg)) right += '<div style="margin-top:' + (56 * k) + 'px;width:' + (85 * k) + 'px"><div style="margin-top:' + (-6 * k) + 'px">' + img(IC.gg[Number(sb.gg)], 'width:' + ((Number(sb.gg) === 3 ? 88 : Number(sb.gg) === 1 ? 73 : 70) * k) + 'px') + '</div></div>';

    /* 电池（照原站 clone 的 DOM）：灰底 86×46 圆角14 overflow hidden margin-top:64 margin-right:3 字号42/600
       数字层 width:100% 绝对定位 z-index:2 top:2px   填充条 width:电量% height:100% z-index:1 top:0 */
    var bw = 86 * k, bh = 46 * k;
    var pct = Math.max(0, Math.min(100, Number(sb.bat) || 0));
    var boxBg = white ? 'rgba(255,255,255,.5)' : '#bdbdbd';
    var fill = pct <= 20 ? '#e84e3d' : (sb.chong ? '#34c659' : (sb.sheng ? '#fdd50a' : (white ? '#fff' : '#000')));
    var numColor = white ? '#000' : '#fff';
    right += '<div style="background-color:' + boxBg + ';position:relative;width:' + bw + 'px;height:' + bh + 'px;margin-right:' + (3 * k) + 'px;margin-top:' + (64 * k) + 'px;border-radius:' + (14 * k) + 'px;overflow:hidden;text-align:center;font-size:' + (42 * k) + 'px;font-weight:600">' +
      '<div style="width:100%;color:' + numColor + ';position:absolute;z-index:2;top:' + (2 * k) + 'px;line-height:1">' + pct + '</div>' +
      '<div style="width:' + pct + '%;background-color:' + fill + ';height:100%;position:absolute;z-index:1;top:0"></div>' +
      '</div>' +
      '<div style="background-color:' + boxBg + ';height:' + (15 * k) + 'px;width:' + (6 * k) + 'px;margin-top:' + (80 * k) + 'px;margin-right:' + (123 * k) + 'px;border-bottom-right-radius:999px;border-top-right-radius:999px"></div>';
    right += '</div>';

    return '<div class="sb" style="position:absolute;left:0;top:0;width:100%;height:' + hh + 'px;background-color:' + bgc + ';color:' + fg + ';z-index:100;pointer-events:none">' +
      '<div style="position:absolute;width:100%;height:' + (80 * k) + 'px;text-align:center;z-index:9999999"></div>' +
      '<div class="statusMain" style="position:absolute;left:0;top:0;width:100%;height:' + (120 * k) + 'px;display:flex;z-index:100">' + left + right + '</div>' +
      '</div>';
  }

  /* 原站通知横幅（imageMessage / data-v-3b9fe97e 实测 DOM）：容器 absolute top:180px; z-index:2147483647; 居中;
     banner: font-size55; width96%; color#fff; padding40; radius80; background#949494
     icon 170×170 圆角40 → margin-left22 → 标题行(970宽, 右侧「现在」#e3e3e3) → 正文 53px 两行截断 line-height84 margin-top20 */
  function noticeHtml() {
    var nt = cur.notice;
    if (!nt.on) return '';
    var t = cur.t, W = t.w || 1300, k = W / 1300;
    var top = 180 * k;
    return '<div style="position:absolute;left:0;top:' + top + 'px;width:100%;display:flex;align-items:center;justify-content:center;z-index:2147483647;pointer-events:none">' +
      '<div style="font-size:' + (55 * k) + 'px;width:96%;color:#fff;padding:' + (40 * k) + 'px;position:relative;z-index:6;border-radius:' + (80 * k) + 'px;background-color:#949494;box-sizing:border-box">' +
        '<div style="display:flex;align-items:center;position:relative;z-index:2">' +
          '<div><img src="images/sb/yunshanfu-aa007b40.png" style="width:' + (170 * k) + 'px;height:' + (170 * k) + 'px;border-radius:' + (40 * k) + 'px"></div>' +
          '<div style="margin-left:' + (22 * k) + 'px;flex:1;min-width:0">' +
            '<div style="display:flex;width:' + (970 * k) + 'px"><div>' + esc(nt.title) + '</div><div style="margin-left:auto;color:#e3e3e3">现在</div></div>' +
            '<div style="display:-webkit-box;-webkit-box-orient:vertical;overflow:hidden;-webkit-line-clamp:2;line-height:' + (84 * k) + 'px;word-break:break-all;margin-top:' + (20 * k) + 'px;font-size:' + (53 * k) + 'px">' + esc(nt.body) + '</div>' +
          '</div>' +
        '</div>' +
      '</div></div>';
  }

  /* ---------- 渲染舞台 ---------- */
  function renderStage() {
    var t = cur.t;
    var W = t.w || 1080, H = t.h || 1920;
    var scale = 420 / W;
    var stage = q('stage'), phone = q('phone');
    stage.style.width = W + 'px';
    stage.style.height = H + 'px';
    stage.style.transform = 'scale(' + scale + ')';
    stage.style.background = t.bgc || '#fff';
    phone.style.height = (H * scale) + 'px';

    var sbOn = cur.sb.on;
    var sbH = sbOn ? (HEIGHTS[cur.sb.model] || 171) : 0;
    var push = (sbOn && cur.sb.push) ? Math.max(0, sbH - 2) : 0;
    stage.style.height = (H + push) + 'px';
    phone.style.height = ((H + push) * scale) + 'px';
    var h = '';
    if (t.bg) h += '<img class="bg" src="' + t.bg + '" style="z-index:1;top:' + push + 'px;height:' + H + 'px">';
    t.f.forEach(function (f, i) {
      if (f.img) {
        h += '<img class="fimg" data-i="' + i + '" src="' + f.img + '" style="left:' + f.l + 'px;top:' + (f.tp + push) + 'px;width:' + f.w + 'px;height:' + f.h + 'px;z-index:2">';
        return;
      }
      var st = 'left:' + f.l + 'px;top:' + (f.tp + push) + 'px;';
      if (f.w) st += 'width:' + f.w + 'px;';
      if (f.h) st += 'height:' + f.h + 'px;';
      if (f.fs) st += 'font-size:' + f.fs + 'px;';
      if (f.fw) st += 'font-weight:' + f.fw + ';';
      st += 'color:' + (f.c || '#000') + ';text-align:' + (f.ta || 'left') + ';';
      if (f.lh) st += 'line-height:' + f.lh + ';';
      if (f.ff) st += 'font-family:' + f.ff + ';';
      if (f.ls) st += 'letter-spacing:' + f.ls + 'px;';
      h += '<div class="f" data-i="' + i + '" contenteditable="true" spellcheck="false" style="' + st + 'z-index:3">' + esc(cur.vals[i] == null ? '' : cur.vals[i]) + '</div>';
    });
    h += sbHtml() + noticeHtml();
    stage.innerHTML = h;
  }

  /* ---------- 详情事件 ---------- */
  function wireDetail() {
    var stage = q('stage');

    function bind(id, ev, fn) { var el = q(id); if (el) el.addEventListener(ev, fn); }

    bind('sbOn', 'change', function () { cur.sb.on = this.checked; renderStage(); });
    bind('sbModel', 'change', function () { cur.sb.model = this.value; renderStage(); });
    bind('sbDate', 'input', function () { cur.sb.date = this.value; renderStage(); });
    bind('sbBat', 'input', function () { cur.sb.bat = Number(this.value) || 0; renderStage(); });
    bind('sbSig', 'change', function () { cur.sb.sig = Number(this.value); renderStage(); });
    bind('sbWifi', 'change', function () { cur.sb.wifi = Number(this.value); renderStage(); });
    bind('sbFg', 'change', function () { cur.sb.fg = this.value; renderStage(); });
    bind('sbPad', 'input', function () { cur.sb.pad = Number(this.value) || 0; renderStage(); });
    bind('sbBgMode', 'change', function () { cur.sb.bgMode = this.value; renderStage(); });
    bind('sbGg', 'change', function () { cur.sb.gg = Number(this.value); renderStage(); });
    bind('sbMoshi', 'change', function () { cur.sb.moshi = Number(this.value); renderStage(); });
    bind('sbDw', 'change', function () { cur.sb.dw = this.checked ? 1 : 0; renderStage(); });
    bind('sbIcon', 'change', function () { cur.sb.icon = Number(this.value); renderStage(); });
    bind('sbDual', 'change', function () { cur.sb.dual = Number(this.value); renderStage(); });
    bind('sbChong', 'change', function () { cur.sb.chong = this.checked ? 1 : 0; renderStage(); });
    bind('sbSheng', 'change', function () { cur.sb.sheng = this.checked ? 1 : 0; renderStage(); });
    bind('sbPush', 'change', function () { cur.sb.push = this.checked; renderStage(); });

    bind('ntOn', 'change', function () { cur.notice.on = this.checked; renderStage(); });
    bind('ntTitle', 'input', function () { cur.notice.title = this.value; renderStage(); });
    bind('ntBody', 'input', function () { cur.notice.body = this.value; renderStage(); });

    var fields = q('fields');
    if (fields) {
      fields.addEventListener('input', function (e) {
        var el = e.target;
        if (!el || el.getAttribute('data-i') == null) return;
        var i = Number(el.getAttribute('data-i'));
        cur.vals[i] = el.value;
        var node = stage.querySelector('.f[data-i="' + i + '"]');
        if (node) node.textContent = el.value;
      });
    }
    stage.addEventListener('input', function (e) {
      var el = e.target;
      if (!el || el.getAttribute('data-i') == null) return;
      var i = Number(el.getAttribute('data-i'));
      cur.vals[i] = el.textContent;
      var inp = fields ? fields.querySelector('input[data-i="' + i + '"]') : null;
      if (inp) inp.value = el.textContent;
    });

    bind('fill', 'click', function () {
      cur.t.f.forEach(function (f, i) {
        if (f.img) return;
        var title = (f.ti || '') + ' ' + (f.key || '');
        var r = Math.random();
        if (/金额|amount|price|数量|余额|value|价值/i.test(title)) cur.vals[i] = (Math.floor(Math.random() * 99000) + 1000).toLocaleString('en-US');
        else if (/时间|time|date|日期/i.test(title)) cur.vals[i] = new Date().toLocaleString('zh-CN', { hour12: false }).replace(/\//g, '-');
        else if (/单号|订单|编号|no\.|id|卡号|账号|哈希|hash|hash|tx/i.test(title)) cur.vals[i] = Math.floor(Math.random() * 1e16).toString(36).toUpperCase().slice(0, 14);
        else if (/地址|address/i.test(title)) cur.vals[i] = '0x' + Math.floor(Math.random() * 1e16).toString(16).toUpperCase() + Math.floor(Math.random() * 1e16).toString(16).toUpperCase();
        else if (cur.vals[i]) cur.vals[i] = String(cur.vals[i]).replace(/\d/g, function () { return Math.floor(Math.random() * 10); });
      });
      syncInputs();
      renderStage();
    });
    bind('reset', 'click', function () {
      cur.vals = cur.t.f.map(function (f) { return f.v; });
      cur.sb = JSON.parse(JSON.stringify(cur.t.sb));
      syncInputs();
      renderStage();
    });
    bind('dl', 'click', function () {
      var t = cur.t;
      var out = {
        imagesId: t.id, group: t.g, title: t.t, width: t.w, height: t.h,
        statusBar: cur.sb, notice: cur.notice,
        fields: t.f.map(function (f, i) {
          return { key: f.key, title: f.ti, type: f.ty, left: f.l, top: f.tp, width: f.w, height: f.h, value: f.img ? f.img : cur.vals[i] };
        })
      };
      var blob = new Blob([JSON.stringify(out, null, 2)], { type: 'application/json' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = '模板_' + t.id + '.json';
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 3000);
    });
    bind('prev', 'click', function () { step(-1); });
    bind('next', 'click', function () { step(1); });
  }

  function syncInputs() {
    var fields = q('fields');
    if (!fields) return;
    fields.querySelectorAll('input[data-i]').forEach(function (inp) {
      inp.value = cur.vals[Number(inp.getAttribute('data-i'))] || '';
    });
    var map = { sbOn: 'checked', sbDate: 'value', sbBat: 'value', sbWifi: 'checked', sbFg: 'value', sbModel: 'value', sbSig: 'value', ntOn: 'checked', ntTitle: 'value', ntBody: 'value' };
    Object.keys(map).forEach(function (id) {
      var el = q(id);
      if (!el) return;
      if (id === 'sbOn') el.checked = cur.sb.on;
      else if (id === 'sbDate') el.value = cur.sb.date;
      else if (id === 'sbBat') el.value = cur.sb.bat;
      else if (id === 'sbWifi') el.value = String(cur.sb.wifi || 0);
      else if (id === 'sbFg') el.value = cur.sb.fg;
      else if (id === 'sbModel') el.value = cur.sb.model;
      else if (id === 'sbSig') el.value = cur.sb.sig;
      else if (id === 'sbPad') el.value = cur.sb.pad || 0;
      else if (id === 'sbBgMode') el.value = cur.sb.bgMode;
      else if (id === 'sbPush') el.checked = !!cur.sb.push;
      else if (id === 'sbGg') el.value = String(cur.sb.gg || 0);
      else if (id === 'sbMoshi') el.value = String(cur.sb.moshi || 0);
      else if (id === 'sbDw') el.checked = !!cur.sb.dw;
      else if (id === 'sbIcon') el.value = String(cur.sb.icon || 0);
      else if (id === 'sbDual') el.value = String(cur.sb.dual || 0);
      else if (id === 'sbChong') el.checked = !!cur.sb.chong;
      else if (id === 'sbSheng') el.checked = !!cur.sb.sheng;
      else if (id === 'ntOn') el.checked = cur.notice.on;
      else if (id === 'ntTitle') el.value = cur.notice.title;
      else if (id === 'ntBody') el.value = cur.notice.body;
    });
  }

  function step(d) {
    var i = D.indexOf(cur.t);
    i = (i + d + D.length) % D.length;
    go('#/t/' + D[i].id);
    window.scrollTo(0, 0);
  }

  /* ================= 路由 ================= */
  var state = { q: '' };
  function route() {
    var h = location.hash.replace(/^#/, '') || '/';
    if (h === '/r') {
      var t = D[Math.floor(Math.random() * D.length)];
      location.replace('#/t/' + t.id);
      return;
    }
    if (h === '/' || h === '') return viewHome();
    if (h === '/c/0' || h === '/c') return viewCats();
    if (h.indexOf('/g/') === 0) return viewGroup(decodeURIComponent(h.slice(3)));
    if (h.indexOf('/s/') === 0) return viewSearch(decodeURIComponent(h.slice(3)));
    if (h.indexOf('/t/') === 0) {
      var t2 = byId[h.slice(3)];
      if (t2) return viewDetail(t2);
    }
    viewHome();
  }
  window.addEventListener('hashchange', function () { window.scrollTo(0, 0); route(); });
  route();
})();