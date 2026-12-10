'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const C = require('../scripts/content.js');
const R = require('../assets/romanize.js');

const loaded = C.load(path.join(__dirname, '..'), fs, path);
const scenarios = loaded.scenarios, parseErrors = loaded.errors;
const data = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'phrases.json'), 'utf8'));
const chars = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'chars.json'), 'utf8')).chars;

test('content parses with no errors and every syllable is valid', () => {
  assert.deepStrictEqual(parseErrors, []);
  assert.deepStrictEqual(C.validate(scenarios, R), []);
});

test('all four scenarios exist, in order', () => {
  assert.deepStrictEqual(scenarios.map((s) => s.id), ['family', 'travel', 'hospital', 'service']);
});

test('content is not thin: 4+ topics per scenario, 6+ phrases per topic, 150+ phrases in all', () => {
  let total = 0;
  for (const sc of scenarios) {
    assert.ok(sc.topics.length >= 4, sc.id + ' has ' + sc.topics.length + ' topics');
    for (const t of sc.topics) {
      assert.ok(t.phrases.length >= 6, sc.id + '/' + t.id + ' has ' + t.phrases.length + ' phrases');
      total += t.phrases.length;
    }
  }
  assert.ok(total >= 150, 'total phrases ' + total);
});

test('every phrase has English, a usage note, and both languages', () => {
  for (const sc of scenarios) for (const t of sc.topics) for (const p of t.phrases) {
    assert.ok(p.en && C.notesFor(p, ["yue", "cmn"]).length && p.yue && p.cmn, sc.id + "/" + p.id);
  }
});

test('the hospital pack carries the basic-care notice and teaches the interpreter phrase first', () => {
  const h = scenarios.find((s) => s.id === 'hospital');
  assert.match(h.notice, /interpreter/i);
  assert.strictEqual(h.topics[0].phrases[0].id, 'get-interpreter');
});

test('every phrase offers common replies somewhere in its scenario (replies resolve)', () => {
  let withReplies = 0;
  for (const sc of scenarios) for (const t of sc.topics) for (const p of t.phrases) if (p.replies.length) withReplies++;
  assert.ok(withReplies >= 15, 'phrases with replies: ' + withReplies);
});

test('compiled data is up to date with the content files', () => {
  const count = (list) => list.reduce((n, s) => n + s.topics.reduce((m, t) => m + t.phrases.length, 0), 0);
  assert.strictEqual(count(data.scenarios), count(scenarios), 'run npm run build:data');
  for (const sc of data.scenarios) for (const t of sc.topics) for (const p of t.phrases) {
    for (const lang of ['yue', 'cmn']) {
      assert.strictEqual(Array.from(p[lang].trad).length, Array.from(p[lang].simp).length, p.id + ' ' + lang);
      for (const tok of p[lang].tokens) if (tok.t) assert.ok(chars[tok.t] && chars[tok.s], 'char data for ' + tok.t);
    }
  }
});

test('Cantonese defaults to Traditional and Mandarin to Simplified in the source', () => {
  const p = data.scenarios[0].topics[0].phrases.find((x) => x.id === 'family.speak-slowly');
  assert.ok(p.yue.trad.includes('講') && p.yue.simp.includes('讲'));
  assert.ok(p.cmn.simp.includes('说') && p.cmn.trad.includes('說'));
});

test('align gives each Han character one syllable and skips punctuation and Latin', () => {
  const a = C.align('「OK」你好！', ['nei5', 'hou2']);
  assert.strictEqual(a.error, null);
  assert.deepStrictEqual(a.tokens.filter((t) => t.c).map((t) => t.r), ['nei5', 'hou2']);
  assert.ok(C.align('你好', ['nei5']).error);
});

test('every topic has a dialogue of 3+ lines, and phrase references resolve', () => {
  for (const sc of data.scenarios) for (const t of sc.topics) {
    assert.ok(t.dialogues.length >= 1, sc.id + '/' + t.id + ' has no dialogue');
    for (const d of t.dialogues) {
      assert.ok(d.title, d.id + ' title');
      assert.ok(d.lines.length >= 3, d.id + ' lines');
      for (const l of d.lines) {
        assert.ok(l.en && l.yue && l.cmn, d.id + ' line');
        assert.ok(l.who === 'you' || l.who === 'them');
        if (l.ref) assert.ok(data.scenarios.some((s) => s.topics.some((tt) => tt.phrases.some((p) => p.id === l.ref))), l.ref);
      }
    }
  }
});

test('a dialogue line can reuse a phrase with =id, and a bad reference is an error', () => {
  const src = '# scenario: s\ntitle: S\n## topic: t\ntitle: T\n> phrase: hi\nen: Hi\nyue: 你好 | nei5 hou2\ncmn: 你好 | ni3 hao3\nnote: n\n@ dialogue: d\ntitle: D\n- you: =hi\n- them: =hi\n- you: =nope\n';
  const r = C.parse(src, 'x.txt');
  assert.deepStrictEqual(r.errors, []);
  const errs = C.validate(r.scenarios, R);
  assert.strictEqual(errs.length, 1);
  assert.match(errs[0], /phrase "nope" not found/);
});

test('es lines parse (Spanish text) and are checked for paired ¿? ¡! and unknown letters', () => {
  const src = [
    '# scenario: s', 'title: S', '## topic: t', 'title: T',
    '> phrase: a', 'en: Hi', 'yue: 你好 | nei5 hou2', 'cmn: 你好 | ni3 hao3', 'es: ¡Hola!', 'note_es: Works with anyone.', 'note: n',
    '> phrase: b', 'en: Bad', 'yue: 你好 | nei5 hou2', 'cmn: 你好 | ni3 hao3', 'es: ¿Dónde está', 'note: n',
    '> phrase: c', 'en: Bad', 'yue: 你好 | nei5 hou2', 'cmn: 你好 | ni3 hao3', 'es: Hola!', 'note: n',
    '> phrase: d', 'en: Bad', 'yue: 你好 | nei5 hou2', 'cmn: 你好 | ni3 hao3', 'es: naïve', 'note: n',
    '@ dialogue: dl', 'title: D', '- you: =a', '- them: Hello', '  yue: 你好 | nei5 hou2', '  cmn: 你好 | ni3 hao3', '  es: Hola.', '- you: =a'
  ].join('\n');
  const r = C.parse(src, 't.txt');
  assert.deepStrictEqual(r.errors, []);
  const ps = r.scenarios[0].topics[0].phrases;
  assert.deepStrictEqual(ps[0].es, { text: '¡Hola!' });
  assert.strictEqual(ps[0].note_es, 'Works with anyone.');
  assert.deepStrictEqual(r.scenarios[0].topics[0].dialogues[0].lines[1].es, { text: 'Hola.' });
  const errs = C.validate(r.scenarios, R).join('\n');
  assert.match(errs, /s\/b: es: "¿" without "\?"/);
  assert.match(errs, /s\/c: es: "!" without "¡"/);
  assert.match(errs, /s\/d: es: letters Spanish does not use: ï/);
  assert.doesNotMatch(errs, /s\/a:/);
});

test('notes and blurbs can be split by language; the shared note must not name a language or use characters', () => {
  const src = [
    '# scenario: s', 'title: S', 'blurb: For everyone.', '## topic: t', 'title: T', 'blurb: Shared.', 'blurb_cmn: Use 您.',
    '> phrase: a', 'en: Hi', 'yue: 你好 | nei5 hou2', 'cmn: 你好 | ni3 hao3', 'note: Polite.', 'note_yue: Add 呀.', 'note_cmn: Use 您.', 'note_both: Same word.',
    '> phrase: b', 'en: Hi', 'yue: 你好 | nei5 hou2', 'cmn: 你好 | ni3 hao3', 'note: In Mandarin use 您.',
    '> phrase: c', 'en: Hi', 'yue: 你好 | nei5 hou2', 'cmn: 你好 | ni3 hao3', 'note_yue: Only Cantonese.'
  ].join('\n');
  const r = C.parse(src, 't.txt');
  assert.deepStrictEqual(r.errors, []);
  const t = r.scenarios[0].topics[0];
  assert.strictEqual(t.blurb_cmn, 'Use 您.');
  assert.strictEqual(t.phrases[0].note_both, 'Same word.');
  const errs = C.validate(r.scenarios, R).join('\n');
  assert.match(errs, /s\/b: the shared note names a language or uses characters/);
  assert.match(errs, /s\/c: no note for Mandarin/);
  assert.doesNotMatch(errs, /s\/a:/);
  assert.deepStrictEqual(C.notesFor(t.phrases[0], ['yue']), [{ lang: null, text: 'Polite.' }, { lang: 'yue', text: 'Add 呀.' }]);
  assert.deepStrictEqual(C.notesFor(t.phrases[0], ['yue', 'cmn']).map((n) => n.lang), [null, 'yue', 'cmn', 'both']);
});

test('every content note shown alone is language-neutral, and each studied language gets a note', () => {
  for (const sc of scenarios) {
    assert.ok(!/Cantonese|Mandarin|[\u4e00-\u9fff]/.test(sc.blurb), sc.id + ' blurb');
    for (const t of sc.topics) {
      assert.ok(!/Cantonese|Mandarin|[\u4e00-\u9fff]/.test(t.blurb || ''), sc.id + '/' + t.id + ' blurb');
      for (const p of t.phrases) {
        assert.ok(!/Cantonese|Mandarin|[\u4e00-\u9fff]|both languages|side by side|Hong Kong|mainland|Taiwan|Macau/i.test(p.note || ''), sc.id + '/' + p.id + ' shared note: ' + p.note);
        for (const lang of ['yue', 'cmn']) assert.ok(C.notesFor(p, [lang]).length > 0, sc.id + '/' + p.id + ' has no note for ' + lang);
      }
    }
  }
});

// Scenarios whose Spanish is written (L3 adds one at a time; all four when done).
const ES_DONE = ['family', 'travel', 'hospital', 'service'];
test('Spanish: every phrase and conversation line in a finished scenario has es, and the engine reads every word', () => {
  const S = require('../assets/spanish.js');
  for (const sc of scenarios) {
    if (ES_DONE.indexOf(sc.id) < 0) continue;
    for (const t of sc.topics) {
      for (const p of t.phrases) {
        assert.ok(p.es && p.es.text, sc.id + '/' + p.id + ' has no es');
        assert.deepStrictEqual(S.unknownLetters(p.es.text), [], sc.id + '/' + p.id);
        S.tokens(p.es.text).forEach((k) => { if (!k.p) assert.ok(k.syl.length >= 1 && k.stress < k.syl.length, sc.id + '/' + p.id + ' word ' + k.t); });
        assert.doesNotMatch(p.es.text, /\b(the|and|you|please)\b/i, sc.id + '/' + p.id + ' looks like English');
      }
      for (const d of t.dialogues) for (const l of d.lines) if (!l.ref) assert.ok(l.es && l.es.text, sc.id + '/' + d.id + ' line ' + l.line + ' has no es');
    }
  }
});

// ---- context/ + languages/: one language-neutral source, each language laid over it by id
test('the context holds every scenario, topic, phrase and conversation, with no language lines', () => {
  const ctx = [];
  for (const f of fs.readdirSync(path.join(__dirname, '..', 'context')).filter((x) => x.endsWith('.txt')).sort()) {
    const r = C.parse(fs.readFileSync(path.join(__dirname, '..', 'context', f), 'utf8'), f, { context: true });
    assert.deepStrictEqual(r.errors, [], f);
    ctx.push(...r.scenarios);
  }
  const count = (k) => ctx.reduce((n, s) => n + s.topics.reduce((m, t) => m + t[k].length, 0), 0);
  assert.strictEqual(count('phrases'), data.scenarios.reduce((n, s) => n + s.topics.reduce((m, t) => m + t.phrases.length, 0), 0));
  assert.strictEqual(count('dialogues'), data.scenarios.reduce((n, s) => n + s.topics.reduce((m, t) => m + t.dialogues.length, 0), 0));
  for (const s of ctx) for (const t of s.topics) for (const p of t.phrases) {
    assert.ok(p.en, p.id);
    assert.strictEqual(p.yue, null, p.id + ' has no Cantonese in the context');
    assert.ok(!p.es, p.id + ' has no Spanish in the context');
  }
});

test('a language key in the context is an error', () => {
  const r = C.parse('# scenario: s\ntitle: S\n## topic: t\ntitle: T\n> phrase: p\nen: Hi\nes: Hola\n', 'x.txt', { context: true });
  assert.ok(r.errors.some((e) => /belongs in languages\/es/.test(e)));
});

test('a language file can only set its own keys, on ids the context has', () => {
  const ctx = C.parse('# scenario: s\ntitle: S\n## topic: t\ntitle: T\n> phrase: p\nen: Hi\n@ dialogue: d\ntitle: D\n- you: Hi\n  \n- them: =p\n- you: =p\n', 'x.txt', { context: true }).scenarios;
  assert.deepStrictEqual(C.overlay(ctx, '# scenario: s\n## topic: t\n> phrase: p\nes: Hola\nen_es: Hello\n', 'x.txt', 'es'), []);
  assert.strictEqual(ctx[0].topics[0].phrases[0].es.text, 'Hola');
  assert.ok(C.overlay(ctx, '# scenario: s\n## topic: t\n> phrase: p\nyue: 你好 | nei5 hou2\n', 'x.txt', 'es')[0].includes('does not belong in languages/es/'));
  assert.ok(C.overlay(ctx, '# scenario: s\n## topic: t\n> phrase: nope\nes: Hola\n', 'x.txt', 'es')[0].includes('"nope" is not in the context'));
  assert.deepStrictEqual(C.overlay(ctx, '# scenario: s\n## topic: t\n@ dialogue: d\n- line 1\n  es: Hola\n', 'x.txt', 'es'), []);
  assert.strictEqual(ctx[0].topics[0].dialogues[0].lines[0].es.text, 'Hola');
  assert.strictEqual(C.owner('note_both'), 'zh');
  assert.strictEqual(C.owner('en_es'), 'es');
  assert.strictEqual(C.owner('note'), null);
});

test('a context blurb that names a language fails the build', () => {
  const r = C.parse('# scenario: s\ntitle: S\nblurb: Stay in Chinese.\n## topic: t\ntitle: T\n', 'x.txt', { context: true });
  assert.ok(C.validate(r.scenarios, R).some((e) => /shared blurb names a language/.test(e)));
});

test('context/research-log.json parses, has unique ids, and every added candidate points at real context ids', () => {
  const log = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'context', 'research-log.json'), 'utf8'));
  assert.strictEqual(log.version, 1);
  assert.ok(/^\d{4}-\d{2}-\d{2}$/.test(log.updated));
  const srcIds = log.sources.map((s) => s.id);
  assert.strictEqual(new Set(srcIds).size, srcIds.length, 'source ids are unique');
  const TYPES = ['primary', 'secondary', 'app', 'tutorial', 'review'];
  for (const s of log.sources) assert.ok(TYPES.includes(s.type) && s.title && s.checked, s.id);
  const known = new Set();
  for (const sc of scenarios) {
    known.add(sc.id);
    for (const t of sc.topics) { known.add(t.id); t.phrases.forEach((p) => known.add(p.id)); t.dialogues.forEach((d) => known.add(d.id)); }
  }
  const candIds = log.candidates.map((c) => c.kind + ':' + c.id);
  assert.strictEqual(new Set(candIds).size, candIds.length, 'candidate ids are unique');
  for (const c of log.candidates) {
    assert.ok(['scenario', 'topic', 'conversation'].includes(c.kind) && ['proposed', 'added', 'rejected'].includes(c.status), c.id);
    c.sources.forEach((s) => assert.ok(srcIds.includes(s), c.id + ' cites unknown source ' + s));
    if (c.status === 'added') { assert.ok(c.ids && c.ids.length, c.id + ' lists the ids it became'); c.ids.forEach((id) => assert.ok(known.has(id), c.id + ': ' + id + ' is not in the context')); }
    if (c.status === 'rejected') assert.ok(c.reason, c.id + ' says why it was rejected');
  }
});
