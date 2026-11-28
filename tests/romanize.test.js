'use strict';
const test = require('node:test');
const assert = require('node:assert');
const R = require('../assets/romanize.js');

const cmn = (s, sys) => R.convert('cmn', s, sys);
const yue = (s, sys) => R.convert('yue', s, sys);

// Golden values checked against published comparison tables (Wikipedia romanization tables, LSHK, CPIME).
const CMN_GOLDEN = [
  // pinyin num, pinyin, zhuyin, wade-giles, yale, tongyong
  ['ni3', 'nǐ', 'ㄋㄧˇ', 'ni³', 'nǐ', 'nǐ'],
  ['hao3', 'hǎo', 'ㄏㄠˇ', 'hao³', 'hǎu', 'hǎo'],
  ['zhong1', 'zhōng', 'ㄓㄨㄥ', 'chung¹', 'jūng', 'jhong'],
  ['guo2', 'guó', 'ㄍㄨㄛˊ', 'kuo²', 'gwó', 'guó'],
  ['xie4', 'xiè', 'ㄒㄧㄝˋ', 'hsieh⁴', 'syè', 'siè'],
  ['lv4', 'lǜ', 'ㄌㄩˋ', 'lü⁴', 'lyù', 'lyù'],
  ['shi4', 'shì', 'ㄕˋ', 'shih⁴', 'shr̀', 'shìh'],
  ['si4', 'sì', 'ㄙˋ', 'ssŭ⁴', 'sz̀', 'sìh'],
  ['zi4', 'zì', 'ㄗˋ', 'tzŭ⁴', 'dz̀', 'zìh'],
  ['ri4', 'rì', 'ㄖˋ', 'jih⁴', 'r̀', 'rìh'],
  ['er2', 'ér', 'ㄦˊ', 'êrh²', 'ér', 'ér'],
  ['yi1', 'yī', 'ㄧ', 'i¹', 'yī', 'yi'],
  ['you3', 'yǒu', 'ㄧㄡˇ', 'yu³', 'yǒu', 'yǒu'],
  ['yuan4', 'yuàn', 'ㄩㄢˋ', 'yüan⁴', 'ywàn', 'yuàn'],
  ['qu4', 'qù', 'ㄑㄩˋ', 'chʻü⁴', 'chyù', 'cyù'],
  ['xiong2', 'xióng', 'ㄒㄩㄥˊ', 'hsiung²', 'syúng', 'syóng'],
  ['feng1', 'fēng', 'ㄈㄥ', 'fêng¹', 'fēng', 'fong'],
  ['dui4', 'duì', 'ㄉㄨㄟˋ', 'tui⁴', 'dwèi', 'duèi'],
  ['gui4', 'guì', 'ㄍㄨㄟˋ', 'kuei⁴', 'gwèi', 'guèi'],
  ['duo1', 'duō', 'ㄉㄨㄛ', 'to¹', 'dwō', 'duo'],
  ['ge1', 'gē', 'ㄍㄜ', 'ko¹', 'gē', 'ge'],
  ['jiu3', 'jiǔ', 'ㄐㄧㄡˇ', 'chiu³', 'jyǒu', 'jiǒu'],
  ['xue2', 'xué', 'ㄒㄩㄝˊ', 'hsüeh²', 'sywé', 'syué'],
  ['wen4', 'wèn', 'ㄨㄣˋ', 'wên⁴', 'wèn', 'wùn'],
  ['bo1', 'bō', 'ㄅㄛ', 'po¹', 'bwō', 'bo'],
  ['chun1', 'chūn', 'ㄔㄨㄣ', 'chʻun¹', 'chwūn', 'chun'],
  ['ma5', 'ma', '˙ㄇㄚ', 'ma', 'ma', 'må'],
  ['ma0', 'ma', '˙ㄇㄚ', 'ma', 'ma', 'må'],
  ['e4', 'è', 'ㄜˋ', 'o⁴', 'è', 'è']
];

test('Mandarin: pinyin, zhuyin, Wade-Giles, Yale, Tongyong', () => {
  for (const [s, py, zy, wg, yl, ty] of CMN_GOLDEN) {
    assert.strictEqual(cmn(s, 'pinyin'), py.normalize('NFC'), s + ' pinyin');
    assert.strictEqual(cmn(s, 'zhuyin'), zy, s + ' zhuyin');
    assert.strictEqual(cmn(s, 'wadeGiles'), wg, s + ' wade-giles');
    assert.strictEqual(cmn(s, 'yale'), yl.normalize('NFC'), s + ' yale');
    assert.strictEqual(cmn(s, 'tongyong'), ty.normalize('NFC'), s + ' tongyong');
  }
});

test('Mandarin: tone marks follow a/e first, then the o of ou, else the last vowel', () => {
  assert.strictEqual(cmn('liu2', 'pinyin'), 'liú');
  assert.strictEqual(cmn('gui1', 'pinyin'), 'guī');
  assert.strictEqual(cmn('lou4', 'pinyin'), 'lòu');
  assert.strictEqual(cmn('nü3', 'pinyin'), 'nǚ');
  assert.strictEqual(cmn('ju2', 'pinyin'), 'jú');
  assert.strictEqual(cmn('lü4', 'pinyinNum'), 'lü4');
});

test('Mandarin IPA uses Chao tone letters', () => {
  assert.strictEqual(cmn('ni3', 'ipa'), 'ni˨˩˦');
  assert.strictEqual(cmn('shi4', 'ipa'), 'ʂɻ̩˥˩');
  assert.strictEqual(cmn('ma1', 'ipa'), 'ma˥');
});

test('Mandarin: invalid syllables return null', () => {
  for (const bad of ['', 'xa1', 'bü2', 'zhü1', 'ngo5', 'abc', 'ma9']) assert.strictEqual(cmn(bad, 'pinyin'), null, bad);
});

const YUE_GOLDEN = [
  // jyutping, yale, cantonese pinyin, sidney lau
  ['nei5', 'néih', 'nei5', 'nei⁵'],
  ['hou2', 'hóu', 'hou2', 'ho²'],
  ['m4', 'm̀h', 'm4', 'm⁴'],
  ['goi1', 'gōi', 'goi1', 'goi¹'],
  ['gwong2', 'gwóng', 'gwong2', 'gwong²'],
  ['waa2', 'wá', 'waa2', 'wa²'],
  ['jam2', 'yám', 'jam2', 'yum²'],
  ['caa4', 'chàh', 'tsaa4', 'cha⁴'],
  ['sik6', 'sihk', 'sik9', 'sik⁶'],
  ['faan6', 'faahn', 'faan6', 'faan⁶'],
  ['jyu4', 'yùh', 'jy4', 'yue⁴'],
  ['seoi2', 'séui', 'soey2', 'sui²'],
  ['hoeng1', 'hēung', 'hoeng1', 'heung¹'],
  ['ze6', 'jeh', 'dze6', 'je⁶'],
  ['zoeng1', 'jēung', 'dzoeng1', 'jeung¹'],
  ['hok6', 'hohk', 'hok9', 'hok⁶'],
  ['jau5', 'yáuh', 'jau5', 'yau⁵'],
  ['ceot1', 'chēut', 'tsoet7', 'chut¹'],
  ['syu1', 'syū', 'sy1', 'sue¹'],
  ['sam1', 'sām', 'sam1', 'sum¹'],
  ['baak3', 'baak', 'baak8', 'baak³'],
  ['jyut6', 'yuht', 'jyt9', 'yuet⁶'],
  ['ng5', 'ńgh', 'ng5', 'ng⁵'],
  ['lei4', 'lèih', 'lei4', 'lei⁴']
];

test('Cantonese: Yale, Cantonese Pinyin (checked tones 7/8/9), Sidney Lau', () => {
  for (const [s, yl, cp, lau] of YUE_GOLDEN) {
    assert.strictEqual(yue(s, 'jyutping'), s, s + ' jyutping');
    assert.strictEqual(yue(s, 'yale'), yl.normalize('NFC'), s + ' yale');
    assert.strictEqual(yue(s, 'cantonesePinyin'), cp, s + ' cantonese pinyin');
    assert.strictEqual(yue(s, 'sidneyLau'), lau, s + ' sidney lau');
  }
});

test('Cantonese: Yale numbers and IPA', () => {
  assert.strictEqual(yue('caa4', 'yaleNum'), 'cha4');
  assert.strictEqual(yue('jyu4', 'yaleNum'), 'yu4');
  assert.strictEqual(yue('sik6', 'ipa'), 'sɪk̚˨');
  assert.strictEqual(yue('seoi2', 'ipa'), 'sɵy̯˧˥');
  assert.strictEqual(yue('gwong2', 'ipa'), 'kʷɔːŋ˧˥');
});

test('Cantonese: invalid syllables return null', () => {
  for (const bad of ['', 'nei7', 'xa1', 'sa1', 'hello2', 'nei']) assert.strictEqual(yue(bad, 'jyutping'), null, bad);
});

test('Top three systems per language are the defaults', () => {
  assert.deepStrictEqual(R.defaults('cmn'), ['pinyin', 'zhuyin', 'wadeGiles']);
  assert.deepStrictEqual(R.defaults('yue'), ['jyutping', 'yale', 'cantonesePinyin']);
});

test('Every listed system converts a sample syllable', () => {
  for (const s of R.SYSTEMS.cmn) assert.ok(cmn('zhong1', s.id), s.id);
  for (const s of R.SYSTEMS.yue) assert.ok(yue('gwong2', s.id), s.id);
});
