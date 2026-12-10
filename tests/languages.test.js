'use strict';
const test = require('node:test');
const assert = require('node:assert');
const L = require('../assets/languages.js');

test('registry lists Cantonese, Mandarin and Spanish with what views need', () => {
  assert.deepStrictEqual(L.ids(), ['yue', 'cmn', 'es']);
  const e = L.byId('es');
  assert.strictEqual(e.name, 'Spanish');
  assert.strictEqual(e.script, 'latin');
  assert.strictEqual(e.tones, false);
  assert.strictEqual(e.family, 'es');
  assert.strictEqual(e.ttsLang, 'es-MX');
  assert.deepStrictEqual(e.htmlLang, { latam: 'es-419', spain: 'es-ES' });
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

test('presets cover each language alone and the Chinese pair, with readable labels', () => {
  const ps = L.presets();
  assert.deepStrictEqual(ps.map((p) => p.langs), [['yue'], ['cmn'], ['es'], ['yue', 'cmn']]);
  assert.strictEqual(L.label(['yue', 'es']), 'Cantonese + Spanish');
  assert.deepStrictEqual(L.normalize(['es', 'yue']), ['yue', 'es']);
  assert.deepStrictEqual(L.fromParam('es'), ['es']);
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

test('notesFor shows the shared note, the studied languages\' notes, and the comparison only when both Chinese are studied', () => {
  const p = { note: 'Shared.', note_yue: 'Y.', note_cmn: 'C.', note_both: 'B.' };
  assert.deepStrictEqual(L.notesFor(p, ['cmn']), [{ lang: null, text: 'Shared.' }, { lang: 'cmn', text: 'C.' }]);
  assert.deepStrictEqual(L.notesFor(p, ['yue', 'cmn']).map((n) => n.lang), [null, 'yue', 'cmn', 'both']);
  assert.deepStrictEqual(L.notesFor({ note_yue: 'Y.' }, ['cmn']), []);
});

test('blurbFor joins the shared blurb with the studied languages\' parts', () => {
  const t = { blurb: 'Order food.', blurb_yue: 'HK speaks Cantonese.', blurb_cmn: 'Mainland speaks Mandarin.' };
  assert.strictEqual(L.blurbFor(t, ['yue']), 'Order food. HK speaks Cantonese.');
  assert.strictEqual(L.blurbFor(t, ['yue', 'cmn']), 'Order food. HK speaks Cantonese. Mainland speaks Mandarin.');
  assert.strictEqual(L.blurbFor({ blurb: '' }, ['yue']), '');
});

test('Spanish in English lines: "Cantonese / Mandarin" names Spanish too, and en_es replaces a Chinese-only line when no Chinese is studied', () => {
  assert.strictEqual(L.localizeEn('Your Cantonese / Mandarin is really good!', ['es']), 'Your Spanish is really good!');
  assert.strictEqual(L.localizeEn('Your Cantonese / Mandarin is really good!', ['yue', 'es']), 'Your Cantonese / Spanish is really good!');
  const p = { en: 'Do you speak Cantonese or Mandarin?', en_es: 'Do you speak Spanish or English?' };
  assert.strictEqual(L.enFor(p, ['es']), 'Do you speak Spanish or English?');
  assert.strictEqual(L.enFor(p, ['yue', 'es']), 'Do you speak Cantonese or Mandarin?');
  assert.strictEqual(L.enFor({ en: 'Hi, Cantonese / Mandarin.' }, ['cmn']), 'Hi, Mandarin.');
  assert.strictEqual(L.hasChinese(['es']), false);
  assert.strictEqual(L.hasChinese(['es', 'cmn']), true);
});

test('the shared note is about the Chinese lines, so Spanish alone shows only note_es', () => {
  const p = { note: 'Greet every elder by title.', note_yue: 'Y.', note_es: 'Abuela for both.' };
  assert.deepStrictEqual(L.notesFor(p, ['es']), [{ lang: 'es', text: 'Abuela for both.' }]);
  assert.deepStrictEqual(L.notesFor(p, ['yue', 'es']).map((n) => n.lang), [null, 'yue', 'es']);
  // blurbs are about the setting, so the shared blurb shows for everyone
  assert.strictEqual(L.blurbFor({ blurb: 'Order food.', blurb_yue: 'HK.' }, ['es']), 'Order food.');
});

test('陳 / 陈 is Chan in Hong Kong and Chen in pinyin: Mandarin without Cantonese meets Mr Chen', () => {
  assert.strictEqual(L.localizeEn('Mr Chan, how can I help you today?', ['cmn']), 'Mr Chen, how can I help you today?');
  assert.strictEqual(L.localizeEn('Mr Chan, how can I help you today?', ['yue', 'cmn']), 'Mr Chan, how can I help you today?');
  assert.strictEqual(L.localizeEn('Mr Chan, how can I help you today?', ['es']), 'Mr Chan, how can I help you today?');
});
