'use strict';
const test = require('node:test');
const assert = require('node:assert');
const M = require('../assets/storage-migrate.js');

function store(init) {
  const m = Object.assign({}, init);
  return { getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, dump: () => m };
}

test('old learn-chinese keys are copied to learn-languages keys once', () => {
  const s = store({ 'learn-chinese-prefs-v1': '{"a":1}', 'learn-chinese-retention-v1': '{"r":2}', 'learn-chinese-toc-v1': 'x', 'learn-chinese-windows-v1': 'w', 'weng-learning-hub-v1:learn-chinese': 'h' });
  const n = M.migrateLocal(s);
  assert.strictEqual(n, 5);
  const d = s.dump();
  assert.strictEqual(d['learn-languages-prefs-v1'], '{"a":1}');
  assert.strictEqual(d['learn-languages-retention-v1'], '{"r":2}');
  assert.strictEqual(d['learn-languages-toc-v1'], 'x');
  assert.strictEqual(d['learn-languages-windows-v1'], 'w');
  assert.strictEqual(d['weng-learning-hub-v1:learn-languages'], 'h');
  assert.strictEqual(d['learn-chinese-prefs-v1'], '{"a":1}', 'old keys are kept as a backup');
  assert.strictEqual(d[M.DONE_KEY], '1');
  assert.strictEqual(M.migrateLocal(s), 0, 'runs only once');
});

test('newer data under the new key is never overwritten', () => {
  const s = store({ 'learn-chinese-prefs-v1': 'old', 'learn-languages-prefs-v1': 'new' });
  M.migrateLocal(s);
  assert.strictEqual(s.dump()['learn-languages-prefs-v1'], 'new');
});

test('migration survives a storage that throws', () => {
  const bad = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('denied'); } };
  assert.strictEqual(M.migrateLocal(bad), 0);
  assert.strictEqual(M.migrateLocal(null), 0);
});
