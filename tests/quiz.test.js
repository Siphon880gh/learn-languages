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

// ---- Spanish (L4): meaning, stressed syllable, missing written accent
const S = require('../assets/spanish.js');
const envEs = (seed) => Object.assign(env(seed), { S, langs: ['es'] });

test('Spanish meaning question reads the Spanish line and offers English', () => {
  const q = Q.fromId('meaning:family.speak-slowly:es', envEs(1));
  assert.strictEqual(q.lang, 'es');
  assert.strictEqual(q.answer, 'Could you say that a little more slowly?');
  assert.strictEqual(q.options.length, 4);
});

test('Spanish stress question: pick the stressed syllable of a word, answer is its index', () => {
  // ¿Podría hablar un poco más despacio?  words: Podría(0) hablar(1) un(2) poco(3) más(4) despacio(5)
  const q = Q.fromId('stress:family.speak-slowly:es:0', envEs(2));
  assert.strictEqual(q.word, 'Podría');
  assert.deepStrictEqual(q.syl, ['Po', 'drí', 'a']);
  assert.deepStrictEqual(q.options, ['0', '1', '2']);
  assert.strictEqual(q.answer, '1');
  assert.strictEqual(q.reason, 'hiatus'); // Podría: the accent splits í from a
  const d = Q.fromId('stress:family.speak-slowly:es:5', envEs(2));
  assert.strictEqual(d.answer, '1'); // des·PA·cio
  assert.strictEqual(d.reason, 'vowel-n-s');
  assert.strictEqual(Q.fromId('stress:family.speak-slowly:es:2', envEs(2)), null, 'one-syllable words have no stress question');
});

test('Spanish accent question: pick the right spelling among the word without its accent and with a wrong one', () => {
  const q = Q.fromId('accent:family.speak-slowly:es:0', envEs(3));
  assert.strictEqual(q.answer, 'Podría');
  assert.ok(q.options.includes('Podria'));
  assert.ok(q.options.length >= 3 && new Set(q.options).size === q.options.length);
  q.options.filter((o) => o !== 'Podría').forEach((o) => assert.notStrictEqual(o, 'Podría'));
  assert.strictEqual(Q.fromId('accent:family.speak-slowly:es:1', envEs(3)), null, 'hablar has no written accent');
});

test('idsFor and build cover Spanish with its own question types', () => {
  const p = byId['family.speak-slowly'];
  const ids = Q.idsFor(p, ['es'], S);
  assert.ok(ids.includes('meaning:family.speak-slowly:es'));
  // Podría has a written accent, so it gets an accent question, not a give-away stress question; hablar (1) gets stress.
  assert.ok(!ids.includes('stress:family.speak-slowly:es:0'));
  assert.ok(ids.includes('stress:family.speak-slowly:es:1'));
  assert.ok(ids.includes('accent:family.speak-slowly:es:0'));
  assert.ok(!ids.some((id) => /^(rom|tone):/.test(id)));
  const qs = Q.build(pool, {}, 9, envEs(4));
  assert.strictEqual(qs.length, 9);
  assert.ok(qs.every((x) => x.lang === 'es'));
  assert.deepStrictEqual([...new Set(qs.map((x) => x.type))].sort(), ['accent', 'meaning', 'stress']);
  const mix = Q.build(pool, {}, 8, Object.assign(envEs(5), { langs: ['yue', 'es'] }));
  assert.deepStrictEqual([...new Set(mix.map((x) => x.lang))].sort(), ['es', 'yue']);
});

test('a Spanish meaning question answers with the line\'s own English (en_es), even beside Chinese', () => {
  const hosp = data.scenarios.find((s) => s.id === 'hospital');
  const hp = [].concat(...hosp.topics.map((t) => t.phrases));
  const hb = Object.fromEntries(hp.map((p) => [p.id, p]));
  const p = hp.find((x) => x.en_es && x.en_es !== x.en);
  const q = Q.fromId('meaning:' + p.id + ':es', { phrase: (id) => hb[id], pool: hp, R, S, rnd: seeded(4), langs: ['yue', 'es'], system: () => 'jyutping' });
  assert.strictEqual(q.answer, p.en_es);
  assert.ok(q.options.includes(p.en_es) && !q.options.includes(p.en));
});
