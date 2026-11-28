'use strict';
const test = require('node:test');
const assert = require('node:assert');
const G = require('../assets/chatgpt.js');

test('chatgptUrl puts the prompt in ?prompt= by default and encodes it', () => {
  const u = G.chatgptUrl('說 & 讲?\nok');
  assert.strictEqual(u, 'https://chatgpt.com/?prompt=' + encodeURIComponent('說 & 讲?\nok'));
  const parsed = new URL(u);
  assert.strictEqual(parsed.searchParams.get('prompt'), '說 & 讲?\nok');
});

test('chatgptUrl can switch the parameter, but only to known ones', () => {
  assert.ok(G.chatgptUrl('hi', 'q').startsWith('https://chatgpt.com/?q=hi'));
  assert.ok(G.chatgptUrl('hi', 'm').startsWith('https://chatgpt.com/?m=hi'));
  assert.ok(G.chatgptUrl('hi', 'evil').startsWith('https://chatgpt.com/?prompt=hi'));
});

test('character prompt asks ChatGPT to run pronunciation practice and score me', () => {
  const p = G.charPrompt({ lang: 'yue', char: '講', other: '讲', readings: [{ name: 'Jyutping', value: 'gong2' }, { name: 'Yale', value: 'góng' }], gloss: 'to speak', phrase: { text: '講慢啲', en: 'Speak slower' }, otherLang: { name: 'Mandarin', reading: 'jiǎng' } });
  assert.match(p, /Cantonese/);
  assert.match(p, /講 \(讲\)/);
  assert.match(p, /Jyutping: gong2 \| Yale: góng/);
  assert.match(p, /Have me say it out loud/);
  assert.match(p, /score me/i);
  assert.match(p, /Mandarin reading \(jiǎng\)/);
});

test('phrase prompt includes the phrase, readings, meaning and the scoring request', () => {
  const p = G.phrasePrompt({ lang: 'cmn', text: '请说慢一点', other: '請說慢一點', readings: [{ name: 'Pinyin', value: 'qǐng shuō màn yì diǎn' }], en: 'Please speak slower', note: 'Polite.', scenario: 'Family' });
  assert.match(p, /Mandarin phrase \(Family\)/);
  assert.match(p, /请说慢一点  \(請說慢一點\)/);
  assert.match(p, /Pinyin: qǐng shuō màn yì diǎn/);
  assert.match(p, /Score me/);
});

test('parseThreadUrl accepts only ChatGPT conversation links', () => {
  assert.strictEqual(G.parseThreadUrl('https://chatgpt.com/c/abc-123'), 'https://chatgpt.com/c/abc-123');
  assert.strictEqual(G.parseThreadUrl(' chatgpt.com/c/abc?model=x '), 'https://chatgpt.com/c/abc');
  assert.strictEqual(G.parseThreadUrl('https://chat.openai.com/share/xyz/'), 'https://chat.openai.com/share/xyz');
  assert.strictEqual(G.parseThreadUrl('https://www.chatgpt.com/g/g-abc/c/123'), 'https://chatgpt.com/g/g-abc/c/123');
  assert.strictEqual(G.parseThreadUrl('https://chatgpt.com/'), null);
  assert.strictEqual(G.parseThreadUrl('https://evil.com/c/abc'), null);
  assert.strictEqual(G.parseThreadUrl('https://chatgpt.com.evil.com/c/abc'), null);
  assert.strictEqual(G.parseThreadUrl('javascript:alert(1)'), null);
  assert.strictEqual(G.parseThreadUrl(''), null);
});

test('thread keys separate characters by language and phrases by language', () => {
  assert.strictEqual(G.threadKey('char', 'yue', '講'), 'char:yue:講');
  assert.strictEqual(G.threadKey('phrase', 'family.speak-slowly', 'cmn'), 'phrase:family.speak-slowly:cmn');
});

test('thread store falls back to memory when IndexedDB is missing', async () => {
  const rec = await G.saveThread('char:yue:講', 'https://chatgpt.com/c/one');
  assert.strictEqual(rec.url, 'https://chatgpt.com/c/one');
  assert.strictEqual((await G.getThread('char:yue:講')).url, 'https://chatgpt.com/c/one');
  assert.strictEqual(await G.saveThread('x', 'https://evil.com/c/1'), null);
  await G.deleteThread('char:yue:講');
  assert.strictEqual(await G.getThread('char:yue:講'), null);
});
