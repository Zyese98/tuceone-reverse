// proxy_fetch.js — 通过 HTTP 代理(CONNECT 隧道)发起 HTTPS 请求，返回 fetch() 风格对象
const net = require('net');
const tls = require('tls');
const http = require('http');

function requestViaProxy(proxy, url, opts = {}) {
  return new Promise((resolve, reject) => {
    const u = new URL(url);
    const host = u.hostname, port = Number(u.port || 443), path = u.pathname + u.search;
    const [ph, pp] = proxy.split(':');
    const sock = net.connect(Number(pp), ph);
    let connected = false;
    const to = setTimeout(() => { try { sock.destroy(); } catch (e) { } reject(new Error('PROXY_TIMEOUT')); }, opts.timeout || 30000);
    sock.on('error', (e) => { clearTimeout(to); reject(e); });
    sock.on('connect', () => {
      sock.write('CONNECT ' + host + ':' + port + ' HTTP/1.1\r\nHost: ' + host + ':' + port + '\r\nProxy-Connection: Keep-Alive\r\n\r\n');
    });
    let buf = Buffer.alloc(0);
    const onData = (d) => {
      buf = Buffer.concat([buf, d]);
      const idx = buf.indexOf('\r\n\r\n');
      if (idx === -1) return;
      const head = buf.subarray(0, idx).toString('latin1');
      sock.removeListener('data', onData);
      if (!/^HTTP\/1\.[01] 200/.test(head)) { clearTimeout(to); sock.destroy(); return reject(new Error('PROXY_CONNECT_FAIL ' + head.split('\r\n')[0])); }
      const rest = buf.subarray(idx + 4);
      if (rest.length) sock.unshift(rest);
      const tlsSock = tls.connect({ socket: sock, servername: host }, () => {
        const body = opts.body != null ? Buffer.from(opts.body) : null;
        const headers = Object.assign({}, opts.headers || {});
        if (body) headers['content-length'] = body.length;
        const req = http.request({ host, port, path, method: opts.method || 'GET', headers, createConnection: () => tlsSock }, (res) => {
          const chunks = [];
          res.on('data', c => chunks.push(c));
          res.on('end', () => {
            clearTimeout(to);
            const b = Buffer.concat(chunks);
            const hmap = {};
            for (const [k, v] of Object.entries(res.headers)) hmap[k.toLowerCase()] = Array.isArray(v) ? v.join(', ') : v;
            resolve({
              ok: res.statusCode >= 200 && res.statusCode < 300, status: res.statusCode,
              headers: { get: (k) => hmap[String(k).toLowerCase()] ?? null },
              arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength),
              text: async () => b.toString('utf8'),
              json: async () => JSON.parse(b.toString('utf8')),
              _buf: b
            });
          });
        });
        req.on('error', (e) => { clearTimeout(to); reject(e); });
        if (body) req.write(body);
        req.end();
      });
      tlsSock.on('error', (e) => { clearTimeout(to); reject(e); });
    };
    sock.on('data', onData);
  });
}
module.exports = { requestViaProxy };
