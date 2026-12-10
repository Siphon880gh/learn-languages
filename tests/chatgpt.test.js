'use strict';
const test = require('node:test');
const assert = require('node:assert');
const G = require('../assets/chatgpt.js');

test('chatgptUrl puts the prompt in ?m= by default (it sends even logged out) and encodes it', () => {
  const u = G.chatgptUrl('說 & 讲?\nok');
  assert.strictEqual(u, 'https://chatgpt.com/?m=' + encodeURIComponent('說 & 讲?\nok'));
  const parsed = new URL(u);
  assert.strictEqual(parsed.searchParams.get('m'), '說 & 讲?\nok');
});

test('chatgptUrl can switch the parameter, but only to known ones', () => {
  assert.ok(G.chatgptUrl('hi', 'q').startsWith('https://chatgpt.com/?q=hi'));
  assert.ok(G.chatgptUrl('hi', 'prompt').startsWith('https://chatgpt.com/?prompt=hi'));
  assert.ok(G.chatgptUrl('hi', 'evil').startsWith('https://chatgpt.com/?m=hi'));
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

test('grammar links always prefill through ?m=', () => {
  assert.strictEqual(G.GRAMMAR_PARAM, 'm');
  const u = G.grammarUrl('分析 & explain?');
  assert.ok(u.startsWith('https://chatgpt.com/?m='));
  assert.strictEqual(new URL(u).searchParams.get('m'), '分析 & explain?');
});

test('grammar prompt asks for sentence-level and phrase-level analysis of the phrase', () => {
  const p = G.grammarPrompt({ lang: 'yue', compare: ['Mandarin'], text: '可唔可以講慢少少呀？', other: '可唔可以讲慢少少呀？', readings: [{ name: 'Jyutping', value: 'ho2 m4 ho2 ji5 gong2 maan6 siu2 siu2 aa3' }], en: 'Could you say that a little more slowly?', scenario: 'Family & holidays' });
  assert.match(p, /^Analyze and explain the grammar of this Cantonese sentence \(Family & holidays\)/);
  assert.match(p, /可唔可以講慢少少呀？  \(可唔可以讲慢少少呀？\)/);
  assert.match(p, /Jyutping: ho2 m4/);
  assert.match(p, /Sentence level:/);
  assert.match(p, /Phrase level:/);
  assert.match(p, /how Mandarin would phrase/);
  assert.match(p, /Traditional characters and Jyutping/);
  const m = G.grammarPrompt({ lang: 'cmn', compare: ['Cantonese'], text: '可以说慢一点吗？' });
  assert.match(m, /Mandarin sentence/);
  assert.match(m, /how Cantonese would phrase/);
  assert.match(m, /Pinyin with tone marks/);
});

test('dialogue grammar prompt lists every line with speaker and meaning', () => {
  const p = G.dialogueGrammarPrompt({ lang: 'cmn', title: 'At the desk', scenario: 'Service', lines: [{ who: 'them', text: '您好！', en: 'Hello!' }, { who: 'you', text: '我想问一下。', en: 'I have a question.' }] });
  assert.match(p, /Mandarin conversation, "At the desk" \(Service\)/);
  assert.match(p, /1\. Them: 您好！  \("Hello!"\)/);
  assert.match(p, /2\. Me: 我想问一下。/);
  assert.match(p, /Sentence level:/);
  assert.match(p, /Phrase level:/);
});

test('prompts compare only with the languages the learner studies', () => {
  const solo = G.grammarPrompt({ lang: 'yue', text: '你好', compare: [] });
  assert.doesNotMatch(solo, /Mandarin|Spanish/);
  assert.match(solo, /politeness or register/);
  const two = G.grammarPrompt({ lang: 'cmn', text: '你好', compare: ['Cantonese', 'Spanish'] });
  assert.match(two, /how Cantonese and Spanish would phrase/);
  const ch = G.charPrompt({ lang: 'cmn', char: '好', readings: [{ name: 'Pinyin', value: 'hǎo' }] });
  assert.doesNotMatch(ch, /Cantonese/);
});

test('Spanish phrase practice covers stress, pure vowels, r/rr, b/v, d and linking, with a 1-10 score', () => {
  const p = G.phrasePrompt({ lang: 'es', variety: 'latam', text: '¿Podría hablar un poco más despacio?', readings: [{ name: 'Stress', value: '¿po·DRÍ·a ha·BLAR un PO·co más des·PA·cio?' }, { name: 'IPA', value: 'poˈðɾi.a aˈβlaɾ um ˈpo.ko mas ðesˈpa.sjo' }], en: 'Could you say that a little more slowly?', scenario: 'Family & holidays' });
  assert.match(p, /^Help me practice saying this Spanish phrase \(Family & holidays\):/);
  assert.match(p, /Latin American Spanish/);
  assert.match(p, /Stress: ¿po·DRÍ·a/);
  assert.match(p, /IPA: poˈðɾi\.a/);
  for (const re of [/stress/i, /pure vowels/i, /\br\b.*\brr\b/, /b and v/i, /soft d/i, /link/i, /1 to 10/]) assert.match(p, re);
  assert.doesNotMatch(p, /tone|character/i);
  const sp = G.phrasePrompt({ lang: 'es', variety: 'spain', text: 'Gracias.' });
  assert.match(sp, /Spanish from Spain/);
  assert.match(sp, /θ/);
});

test('Spanish word practice prompt works like the character prompt', () => {
  const p = G.charPrompt({ lang: 'es', variety: 'latam', char: 'despacio', readings: [{ name: 'Syllables', value: 'des·PA·cio' }, { name: 'IPA', value: 'desˈpa.sjo' }], phrase: { text: '¿Podría hablar un poco más despacio?', en: 'Could you say that a little more slowly?' } });
  assert.match(p, /Help me practice the Spanish pronunciation of one word: despacio\./);
  assert.match(p, /Syllables: des·PA·cio \| IPA: desˈpa\.sjo/);
  assert.match(p, /stressed syllable/);
  assert.doesNotMatch(p, /tone|Traditional|Pinyin/);
});

test('Spanish grammar prompt covers gender and agreement, conjugation, ser/estar, object pronouns, subjunctive and usted', () => {
  const p = G.grammarPrompt({ lang: 'es', text: '¿Me lo puede repetir?', en: 'Could you repeat it?', scenario: 'Family & holidays', compare: [] });
  assert.match(p, /^Analyze and explain the grammar of this Spanish sentence \(Family & holidays\)/);
  assert.match(p, /Sentence level:/);
  assert.match(p, /Phrase level:/);
  for (const re of [/gender and agreement/, /conjugat/, /ser.*estar/, /object pronouns/, /subjunctive/, /usted/]) assert.match(p, re);
  assert.doesNotMatch(p, /characters|romanization|Pinyin|Jyutping|Mandarin|Cantonese/);
  const d = G.dialogueGrammarPrompt({ lang: 'es', title: 'Arriving', lines: [{ who: 'you', text: '¡Hola, abuela!', en: 'Hi Grandma!' }, { who: 'them', text: '¡Cuánto tiempo!', en: 'Long time no see!' }] });
  assert.match(d, /Spanish conversation, "Arriving"/);
  assert.doesNotMatch(d, /romanization|characters/);
});
