// 后台管理 API（/api/admin/*，用 X-Admin: <SECRET> 鉴权）
import crypto from 'node:crypto';
export async function adminRoutes({ req, res, u, p, m, db, json, readBody, SECRET }) {
  const isAdmin = () => (req.headers['x-admin'] || '') === SECRET;
  const now = () => new Date().toISOString();
  if (!isAdmin()) return json(res, 403, { ok: false, msg: 'admin key required (X-Admin)' });

  // 概览
  if (p === '/api/admin/stats' && m === 'GET') {
    const g = (q) => db.prepare(q).get();
    return json(res, 200, {
      ok: true,
      users: g('SELECT COUNT(*) c FROM users').c,
      subs: g('SELECT COUNT(*) c FROM subscriptions').c,
      activeSubs: g("SELECT COUNT(*) c FROM subscriptions WHERE ends_at > '" + now() + "'").c,
      cardsTotal: g('SELECT COUNT(*) c FROM cards').c,
      cardsUsed: g("SELECT COUNT(*) c FROM cards WHERE status='used'").c,
      brands: g('SELECT COUNT(*) c FROM brands').c,
      templates: g('SELECT COUNT(*) c FROM templates').c,
      groups: g('SELECT COUNT(*) c FROM groups').c,
      releases: g('SELECT COUNT(*) c FROM releases').c
    });
  }

  // 品牌列表 / 更新
  if (p === '/api/admin/brands' && m === 'GET') {
    const rows = db.prepare('SELECT key,name,package_id,theme,copy,card_prefix,active FROM brands ORDER BY key').all();
    return json(res, 200, { ok: true, items: rows });
  }
  let mb = p.match(/^\/api\/admin\/brand\/([a-z0-9\-]+)$/i);
  if (mb && m === 'POST') {
    const k = mb[1]; const b = await readBody(req);
    const cur = db.prepare('SELECT * FROM brands WHERE key=?').get(k);
    if (!cur) return json(res, 404, { ok: false, msg: 'brand not found' });
    db.prepare('UPDATE brands SET name=?, theme=?, copy=?, card_prefix=?, active=? WHERE key=?')
      .run(b.name || cur.name, b.theme ? JSON.stringify(b.theme) : cur.theme, b.copy ? JSON.stringify(b.copy) : cur.copy, b.cardPrefix || cur.card_prefix, b.active === undefined ? cur.active : (b.active ? 1 : 0), k);
    return json(res, 200, { ok: true });
  }

  // 卡密：批量生成
  if (p === '/api/admin/cards' && m === 'POST') {
    const { brand, plan = 'm30', count = 1 } = await readBody(req);
    const b = brand ? db.prepare('SELECT key,card_prefix FROM brands WHERE key=?').get(brand) : null;
    const pre = b ? b.card_prefix : 'GEN';
    const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const out = [];
    for (let i = 0; i < Math.min(1000, Number(count) || 1); i++) {
      let raw = ''; for (let k = 0; k < 16; k++) raw += A[crypto.randomInt(A.length)];
      const code = pre + '-' + raw.match(/.{4}/g).join('-');
      db.prepare('INSERT INTO cards(code,plan_code,brand_key,status,created_at) VALUES(?,?,?,?,?)').run(code, plan, brand || null, 'unused', now());
      out.push(code);
    }
    return json(res, 200, { ok: true, cards: out });
  }

  // 卡密：列表
  if (p === '/api/admin/cards' && m === 'GET') {
    const brand = u.searchParams.get('brand') || '';
    const status = u.searchParams.get('status') || '';
    const page = Math.max(1, Number(u.searchParams.get('page') || 1));
    const size = Math.min(200, Number(u.searchParams.get('size') || 50));
    const w = [], a = [];
    if (brand) { w.push('brand_key = ?'); a.push(brand); }
    if (status) { w.push('status = ?'); a.push(status); }
    const where = w.length ? 'WHERE ' + w.join(' AND ') : '';
    const total = db.prepare('SELECT COUNT(*) c FROM cards ' + where).get(...a).c;
    const rows = db.prepare('SELECT code,plan_code,brand_key,status,used_by,used_at,created_at FROM cards ' + where + ' ORDER BY rowid DESC LIMIT ? OFFSET ?').all(...a, size, (page - 1) * size);
    return json(res, 200, { ok: true, total, page, size, items: rows });
  }
  // 卡密：作废
  if (p === '/api/admin/cards/void' && m === 'POST') {
    const { code } = await readBody(req);
    const r = db.prepare("UPDATE cards SET status='void' WHERE code=? AND status='unused'").run(code || '');
    return json(res, 200, { ok: true, changed: r.changes });
  }
  // 卡密：导出 CSV
  if (p === '/api/admin/cards/export' && m === 'GET') {
    const brand = u.searchParams.get('brand') || '';
    const rows = brand ? db.prepare('SELECT code,plan_code,brand_key,status FROM cards WHERE brand_key=? ORDER BY rowid').all(brand)
      : db.prepare('SELECT code,plan_code,brand_key,status FROM cards ORDER BY rowid').all();
    const csv = 'code,plan,brand,status\n' + rows.map((r) => [r.code, r.plan_code, r.brand_key || '', r.status].join(',')).join('\n');
    res.writeHead(200, { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename=cards.csv', 'Access-Control-Allow-Origin': '*' });
    return res.end(csv);
  }

  // 用户
  if (p === '/api/admin/users' && m === 'GET') {
    const q = (u.searchParams.get('q') || '').trim();
    const page = Math.max(1, Number(u.searchParams.get('page') || 1));
    const size = Math.min(200, Number(u.searchParams.get('size') || 50));
    const where = q ? 'WHERE email LIKE ?' : '';
    const args = q ? ['%' + q + '%'] : [];
    const total = db.prepare('SELECT COUNT(*) c FROM users ' + where).get(...args).c;
    const rows = db.prepare('SELECT u.id,u.email,u.role,u.created_at,(SELECT ends_at FROM subscriptions s WHERE s.user_id=u.id ORDER BY ends_at DESC LIMIT 1) AS ends_at FROM users u ' + where + ' ORDER BY u.id DESC LIMIT ? OFFSET ?').all(...args, size, (page - 1) * size);
    return json(res, 200, { ok: true, total, page, size, items: rows });
  }
  // 用户：改到期 / 封禁
  if (p === '/api/admin/user' && m === 'POST') {
    const { id, days, ban } = await readBody(req);
    if (days !== undefined) {
      const ends = new Date(Date.now() + Number(days) * 864e5).toISOString();
      db.prepare('INSERT INTO subscriptions(user_id,plan_code,card_code,starts_at,ends_at) VALUES(?,?,?,?,?)').run(id, 'admin', 'ADMIN', now(), ends);
    }
    if (ban !== undefined) db.prepare('UPDATE users SET role=? WHERE id=?').run(ban ? 'banned' : 'user', id);
    return json(res, 200, { ok: true });
  }

  // 套餐
  if (p === '/api/admin/plans' && m === 'GET') return json(res, 200, { ok: true, items: db.prepare('SELECT * FROM plans').all() });
  if (p === '/api/admin/plans' && m === 'POST') {
    const { code, name, days, price_cents } = await readBody(req);
    db.prepare('INSERT INTO plans(code,name,days,price_cents) VALUES(?,?,?,?) ON CONFLICT(code) DO UPDATE SET name=excluded.name, days=excluded.days, price_cents=excluded.price_cents').run(code, name, days, price_cents);
    return json(res, 200, { ok: true });
  }

  // 发布
  if (p === '/api/admin/releases' && m === 'GET') return json(res, 200, { ok: true, items: db.prepare('SELECT * FROM releases ORDER BY id DESC LIMIT 200').all() });
  if (p === '/api/admin/releases' && m === 'POST') {
    const b = await readBody(req);
    const list = b.brands && b.brands.length ? b.brands : [b.brand];
    const out = [];
    for (const bk of list) {
      if (!bk) continue;
      db.prepare('INSERT INTO releases(brand_key,os,version,url,sha256,size,mandatory,notes,ts,signature) VALUES(?,?,?,?,?,?,?,?,?,?)')
        .run(bk, b.os || 'win', b.version, b.url || '', b.sha256 || '', Number(b.size || 0), b.mandatory ? 1 : 0, b.notes || '', now(), b.signature || '');
      out.push(bk);
    }
    return json(res, 200, { ok: true, brands: out });
  }

  // 模板分类纠正
  if (p === '/api/admin/template' && m === 'POST') {
    const { id, l1, grp } = await readBody(req);
    if (l1) db.prepare('UPDATE templates SET l1=? WHERE id=?').run(l1, id);
    if (grp) db.prepare('UPDATE templates SET grp=? WHERE id=?').run(grp, id);
    return json(res, 200, { ok: true });
  }

  return json(res, 404, { ok: false, msg: 'admin route not found: ' + p });
}