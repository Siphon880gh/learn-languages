'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const R = require('../assets/romanize.js');
const D = require('../assets/systems-data.js');
const S = require('../assets/systems.js');
const G = require('../assets/chatgpt.js');

function seeded(seed) { let s = seed; return () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; }; }

test('there is a guide for every one of the 13 systems, 7 Mandarin and 6 Cantonese', () => {
  const keys = S.keys();
  assert.strictEqual(keys.length, 13);
  assert.strictEqual(keys.filter((k) => k.startsWith('cmn:')).length, 7);
  assert.strictEqual(keys.filter((k) => k.startsWith('yue:')).length, 6);
  keys.forEach((k) => assert.ok(D.GUIDES[k], 'content for ' + k));
  assert.deepStrictEqual(Object.keys(D.GUIDES).sort(), keys.slice().sort(), 'no orphan guides');
});

test('every guide is rich: facts, about, tips, tone notes, comparison and cautions', () => {
  S.keys().forEach((k) => {
    const g = S.guide(k);
    assert.ok(g.tagline.length > 20, k + ' tagline');
    assert.ok(g.facts.length >= 4, k + ' facts');
    assert.ok(g.about.length >= 2 && g.about.join(' ').length > 300, k + ' about');
    assert.ok(g.symbolsIntro.length > 30, k + ' symbols intro');
    assert.ok(g.tonesIntro.length > 30 && g.tonesNotes.length >= 3, k + ' tones');
    assert.ok(g.tips.length >= 5, k + ' tips');
    assert.ok(g.compare.length >= 2, k + ' compare');
    assert.ok(g.watch.length >= 3, k + ' watch');
    const words = JSON.stringify(g).split(/\s+/).length;
    assert.ok(words > 330, k + ' has ' + words + ' words');
  });
});

test('chart examples are valid and each row\'s unit really is in its example syllable', () => {
  S.keys().forEach((k) => {
    const { lang } = S.parseKey(k);
    const c = S.chart(k);
    assert.ok(c.initials.length >= 19 && c.finals.length >= 30, k + ' chart size');
    c.initials.forEach((r) => {
      const p = R.parse(lang, r.key);
      assert.ok(p, k + ' parses ' + r.key);
      assert.strictEqual(p.initial, r.unit, k + ' initial of ' + r.key);
      assert.ok(r.spelling, k + ' spelling of ' + r.key);
    });
    c.finals.forEach((r) => {
      const p = R.parse(lang, r.key);
      assert.ok(p, k + ' parses ' + r.key);
      assert.strictEqual(p.final, r.unit, k + ' final of ' + r.key);
      assert.ok(r.spelling, k + ' spelling of ' + r.key);
      assert.ok(r.char && r.hint, k + ' row text');
    });
  });
});

test('symbol columns come from the engine: Zhuyin, Wade-Giles, Tongyong, Yale and IPA differ from the base', () => {
  const sym = (key, unit) => S.chart(key).initials.concat(S.chart(key).finals).find((r) => r.unit === unit).sym;
  assert.strictEqual(sym('cmn:zhuyin', 'b'), '\u3105');
  assert.strictEqual(sym('cmn:zhuyin', 'ong'), '\u3128\u3125');
  assert.strictEqual(sym('cmn:wadeGiles', 'p'), 'p\u02bb');
  assert.strictEqual(sym('cmn:wadeGiles', 'x'), 'hs');
  assert.strictEqual(sym('cmn:tongyong', 'zh'), 'jh');
  assert.strictEqual(sym('cmn:yale', 'x'), 'sy');
  assert.strictEqual(sym('cmn:ipa', 'sh'), '\u0282');
  assert.strictEqual(sym('yue:yale', 'z'), 'j');
  assert.strictEqual(sym('yue:cantonesePinyin', 'z'), 'dz');
  assert.strictEqual(sym('yue:sidneyLau', 'c'), 'ch');
  assert.strictEqual(sym('yue:ipa', 'ng'), '\u014b');
  assert.strictEqual(S.chart('cmn:pinyin').symbols, false);
  assert.strictEqual(S.chart('yue:jyutping').symbols, false);
  assert.strictEqual(S.chart('cmn:zhuyin').symbols, true);
  assert.strictEqual(sym('cmn:zhuyin', '-ir'), '', 'the buzzed vowel has no Zhuyin symbol');
});

test('tone rows show every tone, and checked Cantonese tones, spelled in the chosen system', () => {
  assert.deepStrictEqual(S.toneRows('cmn:pinyin').map((r) => r.spelling), ['m\u0101', 'm\u00e1', 'm\u01ce', 'm\u00e0', 'ma']);
  assert.deepStrictEqual(S.toneRows('cmn:zhuyin').map((r) => r.spelling), ['\u3107\u311a', '\u3107\u311a\u02ca', '\u3107\u311a\u02c7', '\u3107\u311a\u02cb', '\u02d9\u3107\u311a']);
  assert.deepStrictEqual(S.toneRows('yue:jyutping').map((r) => r.spelling), ['si1', 'si2', 'si3', 'si4', 'si5', 'si6', 'bat1', 'baat3', 'baak6']);
  assert.deepStrictEqual(S.toneRows('yue:cantonesePinyin').slice(6).map((r) => r.spelling), ['bat7', 'baat8', 'baak9']);
  S.keys().forEach((k) => S.toneRows(k).forEach((r) => { assert.ok(r.spelling && r.name && r.hint, k + ' ' + r.key); }));
  assert.ok(S.toneRows('yue:yale').slice(6).every((r) => r.checked));
});

test('the comparison table covers every system of the language and agrees with the engine', () => {
  ['cmn', 'yue'].forEach((lang) => {
    const c = S.compare(lang);
    assert.strictEqual(c.systems.length, R.SYSTEMS[lang].length);
    assert.strictEqual(c.rows.length, 8);
    c.rows.forEach((r) => c.systems.forEach((s) => { assert.strictEqual(r.cells[s.id], R.convert(lang, r.key, s.id)); assert.ok(r.cells[s.id]); }));
  });
});

test('every quiz word parses and converts in every system of its language', () => {
  ['cmn', 'yue'].forEach((lang) => D.WORDS[lang].forEach((w) => {
    assert.ok(R.parse(lang, w[1]), w[1]);
    R.SYSTEMS[lang].forEach((s) => assert.ok(R.convert(lang, w[1], s.id), lang + ' ' + w[1] + ' ' + s.id));
  }));
});

test('mini quiz: five questions, four distinct options, one correct answer that matches the engine', () => {
  S.keys().forEach((k, ki) => {
    const { lang, id } = S.parseKey(k);
    for (let seed = 1; seed <= 6; seed++) {
      const quiz = S.buildQuiz(k, 5, seeded(seed * 97 + ki));
      assert.strictEqual(quiz.questions.length, 5, k);
      const chars = quiz.questions.map((q) => q.char);
      assert.strictEqual(new Set(chars).size, 5, 'no repeated word');
      quiz.questions.forEach((q) => {
        assert.ok(q.options.length >= 3 && q.options.length <= 4, k + ' option count ' + q.options.length);
        assert.strictEqual(new Set(q.options).size, q.options.length, k + ' options distinct');
        assert.ok(q.answer >= 0 && q.answer < q.options.length);
        assert.ok(q.audio && q.audio.lang === lang && q.audio.text);
        if (q.kind === 'spell') {
          const w = D.WORDS[lang].find((x) => x[0] === q.char);
          assert.strictEqual(q.options[q.answer], R.convert(lang, w[1], id));
        }
      });
      assert.deepStrictEqual(quiz.questions.map((q) => q.kind), ['spell', 'tone', 'spell', 'tone', 'spell']);
    }
  });
});

test('mini quiz is repeatable with a seed and grades picks', () => {
  const a = S.buildQuiz('cmn:pinyin', 5, seeded(7)), b = S.buildQuiz('cmn:pinyin', 5, seeded(7));
  assert.deepStrictEqual(a, b);
  const perfect = S.gradeQuiz(a, a.questions.map((q) => q.answer));
  assert.deepStrictEqual([perfect.score, perfect.total, perfect.passed], [5, 5, true]);
  const none = S.gradeQuiz(a, a.questions.map((q) => (q.answer + 1) % q.options.length));
  assert.deepStrictEqual([none.score, none.passed], [0, false]);
  const partial = S.gradeQuiz(a, [a.questions[0].answer, null]);
  assert.strictEqual(partial.answered, 1);
});

test('tone questions only offer Cantonese tones 1, 3 and 6 for checked syllables', () => {
  const rnd = seeded(3);
  let seen = 0;
  for (let i = 0; i < 40; i++) {
    const quiz = S.buildQuiz('yue:jyutping', 5, rnd);
    quiz.questions.filter((q) => q.kind === 'tone' && /(sik|baat|baak|bat|jyut)/.test(q.ask.replace(/\d/g, ''))).forEach((q) => {
      seen++;
      assert.ok(q.options.length === 3, 'checked syllables offer three tones');
      q.options.forEach((o) => assert.match(o, /tone (1|3|6) /));
    });
  }
  assert.ok(seen > 0, 'checked tone questions occurred');
});

test('ChatGPT prompt for a system names it, lists examples and asks for scoring', () => {
  const p = S.prompt('cmn:zhuyin');
  assert.match(p, /Teach me Zhuyin \(Bopomofo\)/);
  assert.match(p, /Mandarin/);
  assert.match(p, /\u597d = \u310f\u3120\u02c7/);
  assert.match(p, /score me from 1 to 10/);
  assert.strictEqual(G.threadKey('system', 'yue:yale'), 'system:yue:yale');
  assert.ok(G.chatgptUrl(S.prompt('yue:ipa')).startsWith('https://chatgpt.com/?prompt='));
});

test('keys are validated', () => {
  assert.strictEqual(S.parseKey('cmn:pinyin').id, 'pinyin');
  assert.strictEqual(S.parseKey('cmn:jyutping'), null);
  assert.strictEqual(S.parseKey('<script>'), null);
  assert.strictEqual(S.guide('nope'), null);
});

test('browser files stay ES5 so every phone can run them', () => {
  ['systems-data.js', 'systems.js', 'systems-ui.js'].forEach((f) => {
    const src = fs.readFileSync(path.join(__dirname, '..', 'assets', f), 'utf8');
    assert.ok(!/=>/.test(src), f + ' has no arrow functions');
    assert.ok(!/\b(const|let)\s/.test(src), f + ' has no const/let');
    assert.ok(!/`/.test(src), f + ' has no template literals');
  });
});

test('index.php loads the guide scripts in dependency order', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.php'), 'utf8');
  const order = ['romanize.js', 'chatgpt.js', 'systems-data.js', 'systems.js', 'systems-ui.js', 'app.js'].map((f) => html.lastIndexOf('assets/' + f));
  order.forEach((i) => assert.ok(i > 0));
  assert.deepStrictEqual(order.slice().sort((a, b) => a - b), order);
});

test('each guide walks through three words: parts, tone and the spelling in that system', () => {
  S.keys().forEach((k) => {
    const { lang, id } = S.parseKey(k);
    const w = S.walkthrough(k);
    assert.strictEqual(w.length, 3);
    w.forEach((x) => {
      assert.strictEqual(x.spelling, R.convert(lang, x.key, id));
      assert.match(x.parts, / \+ .*\(.+\)$/);
    });
  });
  assert.strictEqual(S.walkthrough('yue:yale')[0].parts, 'h + ou + tone 2 (mid rising)');
});
