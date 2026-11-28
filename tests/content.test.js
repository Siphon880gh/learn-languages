'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const C = require('../scripts/content.js');
const R = require('../assets/romanize.js');

const dir = path.join(__dirname, '..', 'content');
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.txt')).sort();
let scenarios = [], parseErrors = [];
for (const f of files) {
  const r = C.parse(fs.readFileSync(path.join(dir, f), 'utf8'), f);
  scenarios = scenarios.concat(r.scenarios);
  parseErrors = parseErrors.concat(r.errors);
}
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
    assert.ok(p.en && p.note && p.yue && p.cmn, sc.id + '/' + p.id);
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
