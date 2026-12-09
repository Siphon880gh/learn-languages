'use strict';
const test = require('node:test');
const assert = require('node:assert');
const Q = require('../assets/quiz.js');
const R = require('../assets/romanize.js');
const data = require('../data/phrases.json');

function seeded(seed) { let s = seed; return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; }; }
const family = data.scenarios[0];
const pool = [].concat(...family.topics.map((t) => t.phrases));
const byId = Object.fromEntries(pool.map((p) => [p.id, p]));
const env = (seed) => ({ phrase: (id) => byId[id], pool, R, system: (l) => (l === 'yue' ? 'jyutping' : 'pinyin'), rnd: seeded(seed) });

test('meaning question: 4 distinct English options including the answer', () => {
  const q = Q.fromId('meaning:family.speak-slowly:yue', env(1));
  assert.strictEqual(q.answer, 'Could you say that a little more slowly?');
  assert.strictEqual(q.options.length, 4);
  assert.strictEqual(new Set(q.options).size, 4);
  assert.ok(q.options.includes(q.answer));
});

test('romanization question uses the chosen system', () => {
  const q = Q.fromId('rom:family.speak-slowly:cmn', env(2));
  assert.strictEqual(q.answer, 'kě yǐ shuō màn yì diǎn ma');
  assert.ok(q.options.includes(q.answer));
  assert.strictEqual(new Set(q.options).size, q.options.length);
});

test('tone question: answer is the tone number; checked Cantonese syllables offer 1, 3, 6', () => {
  const q = Q.fromId('tone:family.speak-slowly:yue:4', env(3)); // 講 gong2
  assert.strictEqual(q.token.t, '講');
  assert.strictEqual(q.answer, '2');
  assert.strictEqual(q.bare, 'gong');
  assert.deepStrictEqual(q.options, ['1', '2', '3', '4', '5', '6']);
  const m = Q.fromId('tone:family.speak-slowly:cmn:2', env(3)); // 说 shuo1
  assert.strictEqual(m.answer, '1');
  assert.strictEqual(m.options.length, 5);
  const eat = pool.find((p) => p.yue.tokens.some((t) => t.r === 'sik6'));
  const i = eat.yue.tokens.findIndex((t) => t.r === 'sik6');
  const c = Q.fromId('tone:' + eat.id + ':yue:' + i, env(3));
  assert.deepStrictEqual(c.options, ['1', '3', '6']);
  assert.strictEqual(c.answer, '6');
});

test('bad ids return null', () => {
  assert.strictEqual(Q.fromId('meaning:nope:yue', env(1)), null);
  assert.strictEqual(Q.fromId('weird:family.speak-slowly:yue', env(1)), null);
  assert.strictEqual(Q.fromId('meaning:family.speak-slowly:fr', env(1)), null);
  assert.strictEqual(Q.fromId('tone:family.speak-slowly:yue:99', env(1)), null);
});

test('build: 8 questions, both languages, practiced phrases first, every id rebuilds', () => {
  const practiced = { 'family.bye': true, 'family.im-full': true };
  const qs = Q.build(pool, practiced, 8, env(5));
  assert.strictEqual(qs.length, 8);
  const langs = new Set(qs.map((q) => q.lang));
  assert.ok(langs.has('yue') && langs.has('cmn'));
  const ids = qs.map((q) => q.phraseId);
  assert.ok(ids.includes('family.bye') && ids.includes('family.im-full'));
  for (const q of qs) assert.ok(Q.fromId(q.id, env(9)), q.id);
});

test('grade and pass mark (75%)', () => {
  const q = Q.fromId('tone:family.speak-slowly:yue:4', env(3));
  assert.ok(Q.grade(q, '2'));
  assert.ok(!Q.grade(q, 3));
  assert.ok(Q.passed(6, 8));
  assert.ok(!Q.passed(5, 8));
  assert.ok(!Q.passed(0, 0));
});

test('idsFor covers meaning, romanization and every character in both languages', () => {
  const p = byId['family.long-time'];
  const ids = Q.idsFor(p);
  assert.strictEqual(ids.length, 2 + 4 + 2 + 4);
  for (const id of ids) assert.ok(Q.fromId(id, env(1)), id);
});

test('build: studying one language asks only that language', () => {
  for (const only of ['yue', 'cmn']) {
    const qs = Q.build(pool, {}, 8, Object.assign(env(3), { langs: [only] }));
    assert.strictEqual(qs.length, 8);
    assert.ok(qs.every((q) => q.lang === only), only);
  }
});

test('idsFor can be limited to the studied languages', () => {
  const ids = Q.idsFor(pool[0], ['cmn']);
  assert.ok(ids.length > 0 && ids.every((id) => id.split(':')[2] === 'cmn'));
});
