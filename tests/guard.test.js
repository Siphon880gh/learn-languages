'use strict';
// The upload guard must refuse files, multipart bodies, oversized bodies and non-GET methods on PHP 7.4 and 8.x.
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const fs = require('fs');
const http = require('http');
const { execFileSync, spawn } = require('child_process');
const { phpBins } = require('./php-bins.js');

const root = path.join(__dirname, '..');
const bins = phpBins();

test('at least one PHP binary is available', () => {
  assert.ok(bins.length > 0, 'no php found');
});

for (const { bin, version } of bins) {
  test('guard unit cases on PHP ' + version, () => {
    const out = JSON.parse(execFileSync(bin, [path.join(__dirname, 'guard-check.php')], { encoding: 'utf8' }));
    assert.deepStrictEqual(out.cases, { plain_get: 0, head: 0, files: 413, big_body: 413, big_get: 413, multipart: 413, small_post: 405, put: 405 });
  });

  test('live server refuses uploads with 413 on PHP ' + version, async () => {
    const port = 18000 + Math.floor(Math.random() * 1000);
    const server = spawn(bin, ['-S', '127.0.0.1:' + port, '-t', root], { cwd: root, stdio: 'ignore' });
    try {
      await waitFor(port);
      const get = await request(port, 'GET', '/index.php', null, {});
      assert.strictEqual(get.status, 200);
      assert.match(get.body, /Learn Languages/);

      const boundary = 'xBOUNDARYx';
      const multipart = '--' + boundary + '\r\nContent-Disposition: form-data; name="f"; filename="shell.php"\r\nContent-Type: application/x-php\r\n\r\n<?php echo 1; ?>\r\n--' + boundary + '--\r\n';
      const up = await request(port, 'POST', '/index.php', multipart, { 'Content-Type': 'multipart/form-data; boundary=' + boundary });
      assert.strictEqual(up.status, 413);

      const big = await request(port, 'POST', '/index.php', 'a='.padEnd(70000, 'x'), { 'Content-Type': 'application/x-www-form-urlencoded' });
      assert.strictEqual(big.status, 413);

      const small = await request(port, 'POST', '/index.php', 'a=1', { 'Content-Type': 'application/x-www-form-urlencoded' });
      assert.strictEqual(small.status, 405);
    } finally {
      server.kill();
    }
  });
}

test('.user.ini and .htaccess turn uploads off without any routing', () => {
  const ini = fs.readFileSync(path.join(root, '.user.ini'), 'utf8');
  assert.match(ini, /^file_uploads\s*=\s*Off/m);
  assert.match(ini, /^upload_max_filesize\s*=\s*1K/m);
  assert.match(ini, /^post_max_size\s*=\s*64K/m);
  assert.match(ini, /^max_file_uploads\s*=\s*0/m);
  const ht = fs.readFileSync(path.join(root, '.htaccess'), 'utf8');
  assert.doesNotMatch(ht, /RewriteRule|RewriteEngine|FallbackResource/i);
  // every php_value / php_flag line sits inside an <IfModule mod_php...> block
  let depth = null;
  for (const line of ht.split('\n')) {
    const t = line.trim();
    if (/^<IfModule mod_php/i.test(t)) depth = 'php';
    else if (/^<\/IfModule>/i.test(t)) depth = null;
    else if (/^php_(value|flag)\b/.test(t)) assert.strictEqual(depth, 'php', 'unguarded: ' + t);
  }
  assert.match(ht, /php_flag file_uploads Off/);
});

function waitFor(port) {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    (function tryOnce() {
      const req = http.get({ host: '127.0.0.1', port, path: '/index.php' }, (res) => { res.resume(); resolve(); });
      req.on('error', () => (Date.now() - start > 8000 ? reject(new Error('php -S did not start')) : setTimeout(tryOnce, 120)));
    })();
  });
}

function request(port, method, p, body, headers) {
  return new Promise((resolve, reject) => {
    const h = Object.assign({}, headers);
    if (body != null) h['Content-Length'] = Buffer.byteLength(body);
    const req = http.request({ host: '127.0.0.1', port, path: p, method, headers: h }, (res) => {
      let data = '';
      res.setEncoding('utf8');
      res.on('data', (c) => (data += c));
      res.on('end', () => resolve({ status: res.statusCode, body: data }));
    });
    req.on('error', reject);
    if (body != null) req.write(body);
    req.end();
  });
}
