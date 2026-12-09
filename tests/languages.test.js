'use strict';
const test = require('node:test');
const assert = require('node:assert');
const L = require('../assets/languages.js');

test('registry lists Cantonese and Mandarin with what views need', () => {
  assert.deepStrictEqual(L.ids(), ['yue', 'cmn']);
  const y = L.byId('yue');
  assert.strictEqual(y.name, 'Cantonese');
  assert.strictEqual(y.short, '粵');
  assert.strictEqual(y.script, 'han');
  assert.strictEqual(y.tones, true);
  assert.strictEqual(L.byId('cmn').ttsLang, 'zh-CN');
  assert.strictEqual(L.byId('xx'), null);
});

test('normalize keeps known ids once, in registry order, and rejects empty', () => {
  assert.deepStrictEqual(L.normalize(['cmn', 'yue', 'cmn', 'zz']), ['yue', 'cmn']);
  assert.deepStrictEqual(L.normalize(['cmn']), ['cmn']);
  assert.strictEqual(L.normalize([]), null);
  assert.strictEqual(L.normalize('yue'), null);
  assert.strictEqual(L.normalize(null), null);
});

test('study param parses comma lists and ignores junk', () => {
  assert.deepStrictEqual(L.fromParam('yue'), ['yue']);
  assert.deepStrictEqual(L.fromParam('cmn,yue'), ['yue', 'cmn']);
  assert.deepStrictEqual(L.fromParam(' CMN '), ['cmn']);
  assert.strictEqual(L.fromParam('<script>'), null);
  assert.strictEqual(L.fromParam(''), null);
  assert.strictEqual(L.toParam(['yue', 'cmn']), 'yue,cmn');
});

test('default study is Cantonese + Mandarin, so existing learners see no change', () => {
  assert.deepStrictEqual(L.DEFAULT_STUDY, ['yue', 'cmn']);
});

test('presets cover each language alone and the pair, with readable labels', () => {
  const ps = L.presets();
  assert.deepStrictEqual(ps.map((p) => p.langs), [['yue'], ['cmn'], ['yue', 'cmn']]);
  assert.strictEqual(L.label(['yue']), 'Cantonese');
  assert.strictEqual(L.label(['yue', 'cmn']), 'Cantonese + Mandarin');
  assert.strictEqual(L.shortLabel(['yue', 'cmn']), '粵 · 普');
});

test('others lists only the other studied languages', () => {
  assert.deepStrictEqual(L.others('yue', ['yue', 'cmn']), ['cmn']);
  assert.deepStrictEqual(L.others('yue', ['yue']), []);
});

test('English lines that say "Cantonese / Mandarin" name only the studied languages', () => {
  const t = 'Your Cantonese / Mandarin is really good!';
  assert.strictEqual(L.localizeEn(t, ['yue']), 'Your Cantonese is really good!');
  assert.strictEqual(L.localizeEn(t, ['cmn']), 'Your Mandarin is really good!');
  assert.strictEqual(L.localizeEn(t, ['yue', 'cmn']), t);
  assert.strictEqual(L.localizeEn('How do you say "proud" in Cantonese / Mandarin?', ['cmn']), 'How do you say "proud" in Mandarin?');
  assert.strictEqual(L.localizeEn('Plain line.', ['yue']), 'Plain line.');
  assert.strictEqual(L.localizeEn('', ['yue']), '');
});
