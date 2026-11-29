/**
 * Teaching content for every romanization system (13 guides: 7 Mandarin, 6 Cantonese).
 * Plain data, ES5. The symbol charts, tone rows, comparison tables and quizzes are generated from
 * assets/romanize.js by assets/systems.js, so the examples can never disagree with the engine.
 * Chart rows: [unit in the base system (Pinyin / Jyutping), how it sounds, example syllable (numbered), example character].
 */
(function (global) {
  'use strict';

  var CMN_INITIALS = [
    ['b', 'like p in \u201cspin\u201d: no puff of air', 'ba1', '\u516b'],
    ['p', 'like p in \u201cpie\u201d: a strong puff of air', 'pa4', '\u6015'],
    ['m', 'like m in \u201cmom\u201d', 'ma1', '\u5988'],
    ['f', 'like f in \u201cfun\u201d', 'fan4', '\u996d'],
    ['d', 'like t in \u201cstop\u201d: no puff', 'da4', '\u5927'],
    ['t', 'like t in \u201ctop\u201d: a strong puff', 'ta1', '\u4ed6'],
    ['n', 'like n in \u201cno\u201d', 'na3', '\u54ea'],
    ['l', 'like l in \u201clove\u201d', 'lai2', '\u6765'],
    ['g', 'like k in \u201csky\u201d: no puff', 'ge4', '\u4e2a'],
    ['k', 'like k in \u201ckey\u201d: a strong puff', 'ke3', '\u53ef'],
    ['h', 'a rasp at the back of the throat, like \u201cloch\u201d but softer', 'he3', '\u559d'],
    ['j', 'like \u201cj\u201d in \u201cjeep\u201d with the tongue flat and lips spread', 'ji1', '\u9e21'],
    ['q', 'like \u201cch\u201d in \u201ccheese\u201d with a puff; lips spread', 'qi1', '\u4e03'],
    ['x', 'like \u201csh\u201d in \u201cshe\u201d with the lips spread', 'xi1', '\u897f'],
    ['zh', 'like \u201cj\u201d in \u201cjump\u201d with the tongue tip curled back', 'zhong1', '\u4e2d'],
    ['ch', 'like \u201cch\u201d in \u201cchurch\u201d with the tongue curled back and a puff', 'chi1', '\u5403'],
    ['sh', 'like \u201csh\u201d in \u201cshirt\u201d with the tongue curled back', 'shi4', '\u662f'],
    ['r', 'like the s in \u201cmeasure\u201d with the tongue curled back', 'ri4', '\u65e5'],
    ['z', 'like \u201cds\u201d in \u201ckids\u201d: no puff', 'zai4', '\u5728'],
    ['c', 'like \u201cts\u201d in \u201ccats\u201d with a puff', 'cai4', '\u83dc'],
    ['s', 'like s in \u201csun\u201d', 'si4', '\u56db']
  ];

  var CMN_FINALS = [
    ['a', 'like \u201cah\u201d in \u201cfather\u201d', 'ma1', '\u5988'],
    ['o', 'like \u201caw\u201d in \u201cmore\u201d with rounded lips (after b p m f it is heard as \u201cwo\u201d)', 'bo1', '\u6ce2'],
    ['e', 'like \u201cuh\u201d said at the back of the throat', 'he2', '\u6cb3'],
    ['ai', 'like \u201ceye\u201d', 'ai4', '\u7231'],
    ['ei', 'like \u201cay\u201d in \u201cday\u201d', 'mei3', '\u7f8e'],
    ['ao', 'like \u201cow\u201d in \u201ccow\u201d', 'hao3', '\u597d'],
    ['ou', 'like \u201coh\u201d', 'dou1', '\u90fd'],
    ['an', 'like \u201cahn\u201d', 'shan1', '\u5c71'],
    ['en', 'like \u201cun\u201d in \u201copen\u201d', 'ren2', '\u4eba'],
    ['ang', 'like \u201cahng\u201d', 'mang2', '\u5fd9'],
    ['eng', 'like \u201cung\u201d in \u201clung\u201d', 'feng1', '\u98ce'],
    ['ong', 'like \u201coong\u201d with rounded lips', 'dong1', '\u4e1c'],
    ['er', 'like \u201care\u201d with the tongue curled back', 'er2', '\u513f'],
    ['i', 'like \u201cee\u201d in \u201csee\u201d', 'ni3', '\u4f60'],
    ['ia', 'a quick \u201cee\u201d into \u201cah\u201d', 'jia1', '\u5bb6'],
    ['ie', 'a quick \u201cee\u201d into \u201ceh\u201d', 'xie4', '\u8c22'],
    ['iao', '\u201cee\u201d into \u201cow\u201d', 'xiao3', '\u5c0f'],
    ['iu', '\u201cee\u201d into \u201coh\u201d (spelled iu, heard as iou)', 'liu4', '\u516d'],
    ['ian', '\u201cee\u201d into \u201cen\u201d (the a is open, like \u201cyen\u201d)', 'tian1', '\u5929'],
    ['in', 'like \u201ceen\u201d', 'xin1', '\u5fc3'],
    ['iang', '\u201cee\u201d into \u201cahng\u201d', 'xiang1', '\u9999'],
    ['ing', 'like \u201ceeng\u201d', 'ming2', '\u660e'],
    ['iong', '\u201cee\u201d into \u201coong\u201d', 'xiong1', '\u718a'],
    ['u', 'like \u201coo\u201d in \u201cmoon\u201d', 'shu1', '\u4e66'],
    ['ua', 'a quick \u201coo\u201d into \u201cah\u201d', 'hua1', '\u82b1'],
    ['uo', 'a quick \u201coo\u201d into \u201caw\u201d', 'wo3', '\u6211'],
    ['uai', '\u201coo\u201d into \u201ceye\u201d', 'kuai4', '\u5feb'],
    ['ui', 'like \u201cway\u201d (spelled ui, heard as uei)', 'gui4', '\u8d35'],
    ['uan', '\u201coo\u201d into \u201cahn\u201d', 'guan1', '\u5173'],
    ['un', '\u201coo\u201d into \u201cun\u201d (spelled un, heard as uen)', 'chun1', '\u6625'],
    ['uang', '\u201coo\u201d into \u201cahng\u201d', 'huang2', '\u9ec4'],
    ['\u00fc', 'say \u201cee\u201d, then round your lips without moving your tongue', 'n\u00fc3', '\u5973'],
    ['\u00fce', '\u00fc into \u201ceh\u201d', 'yue4', '\u6708'],
    ['\u00fcan', '\u00fc into \u201cen\u201d (like \u201cywen\u201d)', 'quan2', '\u5168'],
    ['\u00fcn', '\u00fc then \u201cn\u201d', 'jun1', '\u519b'],
    ['-ir', 'the \u201cbuzzed\u201d vowel after zh ch sh r: no ee sound, just hold the consonant and voice it', 'zhi1', '\u77e5'],
    ['-iz', 'the \u201cbuzzed\u201d vowel after z c s: hold the s and voice it', 'zi4', '\u5b57']
  ];

  var YUE_INITIALS = [
    ['b', 'like p in \u201cspin\u201d: no puff', 'baa1', '\u7238'],
    ['p', 'like p in \u201cpie\u201d: a strong puff', 'paa3', '\u6015'],
    ['m', 'like m in \u201cmom\u201d', 'maa4', '\u9ebb'],
    ['f', 'like f in \u201cfun\u201d', 'faan6', '\u98ef'],
    ['d', 'like t in \u201cstop\u201d: no puff', 'dou1', '\u90fd'],
    ['t', 'like t in \u201ctop\u201d: a strong puff', 'tin1', '\u5929'],
    ['n', 'like n in \u201cno\u201d', 'nei5', '\u4f60'],
    ['l', 'like l in \u201clove\u201d', 'loi4', '\u4f86'],
    ['g', 'like k in \u201csky\u201d: no puff', 'go3', '\u500b'],
    ['k', 'like k in \u201ckey\u201d: a strong puff', 'keoi5', '\u4f62'],
    ['ng', 'like \u201cng\u201d in \u201csing\u201d, but at the start of the word', 'ngo5', '\u6211'],
    ['h', 'like h in \u201chat\u201d', 'hou2', '\u597d'],
    ['gw', 'g and w together, like \u201cgw\u201d in \u201cGwen\u201d', 'gwok3', '\u570b'],
    ['kw', 'k and w together with a puff, like \u201cqu\u201d in \u201cqueen\u201d', 'kwan4', '\u88d9'],
    ['z', 'like \u201cds\u201d in \u201ckids\u201d: no puff', 'zou6', '\u505a'],
    ['c', 'like \u201cts\u201d in \u201ccats\u201d with a puff', 'cin4', '\u9322'],
    ['s', 'like s in \u201csun\u201d', 'sam1', '\u5fc3'],
    ['j', 'like y in \u201cyes\u201d (not the English j)', 'jan4', '\u4eba'],
    ['w', 'like w in \u201cwe\u201d', 'wai6', '\u4f4d']
  ];

  var YUE_FINALS = [
    ['aa', 'long \u201cah\u201d, like \u201cfather\u201d', 'maa1', '\u5ab3'],
    ['aai', 'long \u201cah\u201d into \u201cee\u201d: like \u201cwhy\u201d', 'gaai1', '\u8857'],
    ['aau', 'long \u201cah\u201d into \u201coo\u201d: like \u201cow\u201d in \u201ccow\u201d', 'maau1', '\u8c93'],
    ['aam', 'long \u201cah\u201d + m', 'saam1', '\u4e09'],
    ['aan', 'long \u201cah\u201d + n', 'saan1', '\u5c71'],
    ['aang', 'long \u201cah\u201d + ng', 'saang1', '\u751f'],
    ['aap', 'long \u201cah\u201d + p (the lips close but do not pop)', 'daap3', '\u7b54'],
    ['aat', 'long \u201cah\u201d + t (the tongue stops, no release)', 'baat3', '\u516b'],
    ['aak', 'long \u201cah\u201d + k (cut off in the throat)', 'baak6', '\u767d'],
    ['ai', 'short \u201cuh\u201d into \u201cee\u201d, like \u201cay\u201d in \u201cday\u201d but shorter and lower', 'sai3', '\u7d30'],
    ['au', 'short \u201cuh\u201d into \u201coo\u201d', 'gau2', '\u72d7'],
    ['am', 'short \u201cuh\u201d + m', 'sam1', '\u5fc3'],
    ['an', 'short \u201cuh\u201d + n', 'jan4', '\u4eba'],
    ['ang', 'short \u201cuh\u201d + ng', 'dang2', '\u7b49'],
    ['ap', 'short \u201cuh\u201d + p, cut off', 'sap6', '\u5341'],
    ['at', 'short \u201cuh\u201d + t, cut off', 'bat1', '\u4e0d'],
    ['ak', 'short \u201cuh\u201d + k, cut off', 'dak1', '\u5f97'],
    ['e', 'like \u201ce\u201d in \u201cbed\u201d, held a little longer', 'ze2', '\u59d0'],
    ['ei', 'like \u201cay\u201d in \u201cday\u201d', 'nei5', '\u4f60'],
    ['i', 'like \u201cee\u201d in \u201csee\u201d', 'si1', '\u8a69'],
    ['iu', '\u201cee\u201d into \u201coo\u201d', 'siu2', '\u5c0f'],
    ['im', '\u201cee\u201d + m', 'dim2', '\u9ede'],
    ['in', '\u201cee\u201d + n', 'tin1', '\u5929'],
    ['ing', 'like \u201cing\u201d in \u201csing\u201d, with a short, lax i', 'ming4', '\u660e'],
    ['it', '\u201cee\u201d + t, cut off', 'jit6', '\u71b1'],
    ['ik', 'short i + k, cut off', 'sik6', '\u98df'],
    ['o', 'like \u201caw\u201d in \u201claw\u201d', 'go1', '\u6b4c'],
    ['oi', 'like \u201coy\u201d in \u201cboy\u201d', 'oi3', '\u611b'],
    ['ou', 'like \u201coh\u201d', 'hou2', '\u597d'],
    ['on', '\u201caw\u201d + n', 'hon4', '\u5bd2'],
    ['ong', '\u201caw\u201d + ng', 'tong4', '\u7cd6'],
    ['ok', '\u201caw\u201d + k, cut off', 'hok6', '\u5b78'],
    ['u', 'like \u201coo\u201d in \u201cmoon\u201d', 'fu6', '\u7236'],
    ['ui', '\u201coo\u201d into \u201cee\u201d', 'bui1', '\u676f'],
    ['un', '\u201coo\u201d + n', 'bun2', '\u672c'],
    ['ung', 'like \u201coong\u201d, with a short, lax u', 'dung1', '\u6771'],
    ['ut', '\u201coo\u201d + t, cut off', 'wut6', '\u6d3b'],
    ['uk', 'short u + k, cut off', 'luk6', '\u516d'],
    ['oe', 'like the vowel in French \u201ccoeur\u201d: say \u201ceh\u201d with rounded lips', 'hoe1', '\u9774'],
    ['oeng', '\u201coe\u201d + ng', 'soeng2', '\u60f3'],
    ['oek', '\u201coe\u201d + k, cut off', 'joek6', '\u85e5'],
    ['eoi', 'a short rounded vowel into \u201cee\u201d', 'seoi2', '\u6c34'],
    ['eon', 'a short rounded vowel + n', 'seon3', '\u4fe1'],
    ['eot', 'a short rounded vowel + t, cut off', 'ceot1', '\u51fa'],
    ['yu', 'like German \u00fc: say \u201cee\u201d with rounded lips', 'syu1', '\u66f8'],
    ['yun', '\u00fc + n', 'jyun4', '\u5143'],
    ['yut', '\u00fc + t, cut off', 'jyut6', '\u6708'],
    ['m', 'a humming m as a whole syllable', 'm4', '\u5514'],
    ['ng', 'a humming ng as a whole syllable', 'ng5', '\u4e94']
  ];

  var WORDS = {
    cmn: [
      ['\u597d', 'hao3', 'good'], ['\u5988', 'ma1', 'mom'], ['\u9ebb', 'ma2', 'hemp'], ['\u9a6c', 'ma3', 'horse'], ['\u9a82', 'ma4', 'to scold'],
      ['\u4f60', 'ni3', 'you'], ['\u8c22', 'xie4', 'to thank'], ['\u6c34', 'shui3', 'water'], ['\u4e2d', 'zhong1', 'middle'], ['\u5b66', 'xue2', 'to study'],
      ['\u5403', 'chi1', 'to eat'], ['\u996d', 'fan4', 'meal'], ['\u4eba', 'ren2', 'person'], ['\u5973', 'n\u00fc3', 'woman'], ['\u65e5', 'ri4', 'sun, day'],
      ['\u56db', 'si4', 'four'], ['\u53bb', 'qu4', 'to go'], ['\u5bb6', 'jia1', 'home'], ['\u7231', 'ai4', 'love'], ['\u6211', 'wo3', 'me'],
      ['\u94b1', 'qian2', 'money'], ['\u670b', 'peng2', 'friend'], ['\u518d', 'zai4', 'again'], ['\u89c1', 'jian4', 'to see'], ['\u8d35', 'gui4', 'expensive'],
      ['\u5c71', 'shan1', 'mountain'], ['\u516d', 'liu4', 'six'], ['\u5929', 'tian1', 'sky, day']
    ],
    yue: [
      ['\u597d', 'hou2', 'good'], ['\u5ab3', 'maa1', 'mom'], ['\u9ebb', 'maa4', 'hemp'], ['\u99ac', 'maa5', 'horse'], ['\u7f75', 'maa6', 'to scold'],
      ['\u4f60', 'nei5', 'you'], ['\u6211', 'ngo5', 'me'], ['\u4e09', 'saam1', 'three'], ['\u4eba', 'jan4', 'person'], ['\u6c34', 'seoi2', 'water'],
      ['\u66f8', 'syu1', 'book'], ['\u98df', 'sik6', 'to eat'], ['\u98ef', 'faan6', 'meal'], ['\u570b', 'gwok3', 'country'], ['\u5b78', 'hok6', 'to study'],
      ['\u5929', 'tin1', 'sky, day'], ['\u5c71', 'saan1', 'mountain'], ['\u5fc3', 'sam1', 'heart'], ['\u516b', 'baat3', 'eight'], ['\u767d', 'baak6', 'white'],
      ['\u4e0d', 'bat1', 'not (formal)'], ['\u8a69', 'si1', 'poem'], ['\u53f2', 'si2', 'history'], ['\u8a66', 'si3', 'to try'], ['\u6642', 'si4', 'time'],
      ['\u5e02', 'si5', 'market'], ['\u4e8b', 'si6', 'matter'], ['\u9322', 'cin4', 'money'], ['\u5514', 'm4', 'not'], ['\u4e94', 'ng5', 'five'], ['\u6708', 'jyut6', 'moon, month']
    ]
  };

  /** Compare-table samples: chosen to hit the places the systems disagree most. */
  var COMPARE = {
    cmn: [['\u597d', 'hao3'], ['\u4e2d', 'zhong1'], ['\u5b66', 'xue2'], ['\u5973', 'n\u00fc3'], ['\u5403', 'chi1'], ['\u94b1', 'qian2'], ['\u56db', 'si4'], ['\u8c22', 'xie4']],
    yue: [['\u597d', 'hou2'], ['\u570b', 'gwok3'], ['\u5b78', 'hok6'], ['\u6c34', 'seoi2'], ['\u66f8', 'syu1'], ['\u98df', 'sik6'], ['\u4f60', 'nei5'], ['\u5514', 'm4']]
  };

  /** One syllable shown in all tones: Mandarin 1-4 plus neutral; Cantonese 1-6, then the three checked tones. */
  var TONE_ROWS = {
    cmn: [['\u5988', 'ma1'], ['\u9ebb', 'ma2'], ['\u9a6c', 'ma3'], ['\u9a82', 'ma4'], ['\u5417', 'ma5']],
    yue: [['\u8a69', 'si1'], ['\u53f2', 'si2'], ['\u8a66', 'si3'], ['\u6642', 'si4'], ['\u5e02', 'si5'], ['\u4e8b', 'si6'], ['\u4e0d', 'bat1'], ['\u516b', 'baat3'], ['\u767d', 'baak6']]
  };

  var GUIDES = {};
  function G(key, guide) { GUIDES[key] = guide; }

  /* ================================================================== Mandarin */
  G('cmn:pinyin', {
    tagline: 'The standard way to write Mandarin with the Latin alphabet.',
    facts: [['Used in', 'Mainland China, Singapore, textbooks worldwide, phone keyboards'], ['Written with', 'Latin letters, with tone marks over the vowel'], ['Tones shown by', '\u0101 \u00e1 \u01ce \u00e0 (and nothing for the neutral tone)'], ['Created', '1950s; adopted in China in 1958; ISO 7098 in 1982'], ['Learn it for', 'Everything: it is the default in dictionaries, apps and subtitles']],
    about: [
      'Pinyin spells each Mandarin syllable as an initial (the opening consonant), a final (the vowel and anything after it) and a tone. \u201cZh\u014dng\u201d is zh + ong + tone 1. Learn those three parts and you can read any syllable.',
      'The letters are borrowed from English, but they do not always sound like English. Pinyin was designed to be economical, so a few letters carry sounds you would not guess: c is \u201cts\u201d, q is \u201cch\u201d, x is \u201csh\u201d and z is \u201cdz\u201d.'
    ],
    symbolsIntro: 'Twenty-one initials and the finals. Pinyin is the base here, so the first column is simply what you will see written.',
    tonesIntro: 'Pinyin puts a mark above the vowel that carries the tone. The mark draws the pitch: flat, rising, dipping, falling.',
    tonesNotes: ['Where the mark goes: on a if there is one; otherwise on e or o; in iu and ui it goes on the second vowel (li\u00f9, hu\u00ec).', 'The neutral tone has no mark: ma, de, le. It is short and light, and its pitch depends on the tone before it.', 'Two third tones in a row: the first one becomes a rising second tone when spoken (n\u01d0 h\u01ceo is said ni2 hao3), but the spelling keeps the third-tone mark.'],
    tips: [
      'Do not read the letters as English. Say c as \u201cts\u201d, q as \u201cch\u201d, x as \u201csh\u201d, z as \u201cdz\u201d. These four cause most beginner mistakes.',
      'The letter i is two different vowels. In xi, ni, ji it is \u201cee\u201d. After zh, ch, sh, r, z, c, s (zhi, si) it is a buzzed vowel with no \u201cee\u201d in it.',
      'After j, q, x and y, a written u is really \u00fc: ju, qu, xu, yu are pronounced j\u00fc, q\u00fc, x\u00fc, y\u00fc. The dots appear only after n and l (n\u00fc, l\u00fc), where u and \u00fc are different words.',
      'Hidden sounds: ui is really uei, iu is iou, un is uen. The middle vowel is heard but not written.',
      'An apostrophe splits syllables that would blur together: xi\u2019an (\u897f\u5b89, two syllables) is not xian (\u5148, one).',
      'Aspirated and unaspirated pairs: b/p, d/t, g/k, z/c, zh/ch, j/q. The only difference is a puff of air. Hold your hand in front of your mouth: p, t, k, c, ch, q puff; b, d, g, z, zh, j do not.'
    ],
    compare: [
      'Pinyin is the pivot: every other Mandarin system in this app can be read by mapping back to it. The tables above show the same syllables in each system.',
      'Zhuyin uses symbols for the same sounds (\u3105 for b). Wade\u2013Giles is the old English-language system: its p is Pinyin b, its p\u02bb (with an apostrophe) is Pinyin p, and hs is Pinyin x.',
      'Tongyong Pinyin differs only in a few letters (zh is jh, q is c, x is s) and is mostly historical.'
    ],
    watch: ['Pinyin is a spelling, not a pronunciation guide: some letters do not sound like English.', 'Taiwan mostly teaches Zhuyin, so Taiwanese family members may not recognize Pinyin.', 'Names in English news are often shown without tone marks (Beijing, Shanghai). The marks matter when you speak.']
  });

  G('cmn:pinyinNum', {
    tagline: 'Pinyin with the tone written as a digit after the syllable.',
    facts: [['Used in', 'Typing, dictionaries, flashcard apps, plain-text chat'], ['Written with', 'Latin letters plus the digits 1\u20135 at the end of each syllable'], ['Tones shown by', 'ma1 ma2 ma3 ma4 ma5'], ['\u00fc typed as', 'v or u: (l\u00fc is lv or lu:)'], ['Learn it for', 'Searching dictionaries and typing Chinese fast']],
    about: [
      'The spelling is exactly the same as Pinyin; only the tone changes. Instead of a mark over a vowel, you add a digit at the end: ma1, ma2, ma3, ma4. The neutral tone is 5 (or 0, or nothing).',
      'It exists because marks are awkward to type. Many dictionaries and input methods accept numbered pinyin, and CC-CEDICT stores every reading this way.'
    ],
    symbolsIntro: 'The letters are Pinyin\u2019s, so the chart matches Pinyin; only the tone is a digit.',
    tonesIntro: 'The digit goes after the whole syllable, not after the vowel: zhong1, not zho1ng.',
    tonesNotes: ['1 = high flat, 2 = rising, 3 = dipping, 4 = falling, 5 or 0 = neutral.', 'In the dictionary spelling the digit is always the dictionary tone, even when speech changes it: ni3 hao3 is spoken ni2 hao3, but you still write ni3 hao3.', 'Some tools write \u00fc as v (nv3) or u: (nu:3). If a search fails on l\u00fc or n\u00fc, try lv or nv.'],
    tips: [
      'Write the digit after the last letter every time. A syllable without a digit is read as neutral by some tools and ambiguous by others.',
      'Type ma3 into most phone keyboards or Pleco and you get the right characters without any marks.',
      'Do not mix this up with Cantonese numbers. Jyutping tone 3 is a mid-level tone; Mandarin tone 3 is a low dip. The same digit means a different tone in each language.',
      'Practice by sounding the digit as a pitch picture: 1 flat on high, 2 slide up, 3 down then up, 4 sharp drop.',
      'When you read a transcript with numbers, say the tone aloud as you go; it builds the habit of hearing the tone, not skipping it.'
    ],
    compare: ['Pinyin with marks is easier to read quickly; numbers are easier to type. They convert one to one.', 'Wade\u2013Giles also writes tones as digits, but raised (ma\u00b9), and uses different letters.'],
    watch: ['The digit is easy to forget, and then the syllable means something else.', 'Digits mean different tones in Cantonese systems.', 'Some apps want v for \u00fc and some want u:.']
  });

  G('cmn:zhuyin', {
    tagline: 'Thirty-seven phonetic symbols, the Taiwan standard.',
    facts: [['Also called', 'Bopomofo (\u3105\u3106\u3107\u3108), Mandarin Phonetic Symbols'], ['Used in', 'Taiwan: school books, dictionaries, phone keyboards, children\u2019s books'], ['Written with', '37 symbols: 21 initials, 3 medials, 13 finals'], ['Tones shown by', '\u02ca \u02c7 \u02cb and \u02d9 (the first tone has no mark)'], ['Created', '1912\u20131913; official 1918']],
    about: [
      'Zhuyin is a small phonetic alphabet made for Mandarin, so each symbol stands for one sound and has no English baggage. Most symbols were taken from simplified forms of old Chinese characters.',
      'Taiwanese schoolchildren learn it first, and children\u2019s books print it beside each character, often down the right-hand side. Phone keyboards in Taiwan type with it.'
    ],
    symbolsIntro: 'Initials come first in the alphabet order (\u3105\u3106\u3107\u3108\u2026). Finals include three \u201cmedials\u201d (\u3127 \u3128 \u3129) that glide before another vowel.',
    tonesIntro: 'Tone marks sit to the right of the symbols. The first tone is left blank, and the neutral tone gets a dot before the syllable.',
    tonesNotes: ['\u02ca second tone (rising)   \u02c7 third tone (dipping)   \u02cb fourth tone (falling).', 'The neutral tone is marked with a dot above and before the syllable (\u02d9\u3107\u311a), because it is short and weak.', 'The first tone is unmarked, so a syllable with no mark is high and flat. It is the default.'],
    tips: [
      'Learn the symbols in dictionary order, and say them out loud as a song: \u3105\u3106\u3107\u3108, \u3109\u310a\u310b\u310c, \u310d\u310e\u310f. The order is also the order dictionaries use.',
      'A syllable is initial + medial + final + tone, written left to right. m\u0101 is \u3107\u311a. mi\u00e0o is \u3107\u3127\u3120\u02cb.',
      'Seven initials (\u3113 \u3114 \u3115 \u3116 \u3117 \u3118 \u3119) can stand alone, because the buzzed vowel is implied. \u77e5 is just \u3113.',
      'Look-alikes to watch: \u3127 (\u201cee\u201d) looks like the character \u4e00, \u3128 (\u201coo\u201d) looks like \u4e42, and \u3129 (\u201c\u00fc\u201d) is a \u3127 with a bend.',
      '\u3128\u3125 is ong and \u3129\u3125 is iong; the symbol before \u3125 decides the sound.',
      'Typing: learn the Zhuyin keyboard layout on your phone and you will recall the symbols faster than by looking at a chart.'
    ],
    compare: [
      'Zhuyin and Pinyin can be mapped one to one: \u3105 = b, \u3106 = p, \u3113 = zh, \u3127 = i, \u3128 = u, \u3129 = \u00fc.',
      'Because Zhuyin does not use Latin letters, it never tempts you to read a sound as English. That is its biggest advantage for learners.',
      'Wade\u2013Giles and Yale are for English readers; Zhuyin is for people who already read Chinese.'
    ],
    watch: ['Ruby text in Zhuyin appears to the right of vertical characters in Taiwan; in horizontal text it sits on the right as well.', 'The neutral tone dot comes first, which surprises new learners.', 'Mainland materials do not use it; use Pinyin there.']
  });

  G('cmn:wadeGiles', {
    tagline: 'The old English-language system behind \u201cPeking\u201d and \u201cMao Tse-tung\u201d.',
    facts: [['Used in', 'Older English books, library catalogs, many place and personal names'], ['Written with', 'Latin letters with apostrophes marking puffs of air'], ['Tones shown by', 'Raised numbers: ma\u00b9 ma\u00b2 ma\u00b3 ma\u2074'], ['Created', 'Thomas Wade (1859), refined by Herbert Giles (1892)'], ['Learn it for', 'Reading older books, names and Taiwanese romanizations']],
    about: [
      'Wade\u2013Giles dominated English writing about China for a century. Names like Mao Tse-tung, Tai Chi and Kuomintang come from it, as do many library catalog entries.',
      'Its big idea is the apostrophe: p, t, k, ch, ts with an apostrophe mean the sound is puffed; without it, not puffed. That is the reverse of the English intuition that p is the puffed one, so the Pinyin letters look \u201cwrong\u201d when you first map them.'
    ],
    symbolsIntro: 'The initials carry the biggest differences. Watch p vs p\u02bb: the apostrophe means \u201cwith a puff\u201d.',
    tonesIntro: 'Tones are small raised numbers after the syllable. Tone 1 is often written, tone 5 usually omitted.',
    tonesNotes: ['Superscripts: ma\u00b9 high flat, ma\u00b2 rising, ma\u00b3 dipping, ma\u2074 falling.', 'In ordinary English writing the tone numbers are dropped altogether: Mao Tse-tung, not Mao\u00b2 Tse\u2074-tung\u00b9.', 'The neutral tone is usually unmarked.'],
    tips: [
      'Read p, t, k, ch, ts as unpuffed (Pinyin b, d, g, zh/j, z) and p\u02bb, t\u02bb, k\u02bb, ch\u02bb, ts\u02bb as puffed (Pinyin p, t, k, ch/q, c).',
      'Memorize the odd ones: hs is Pinyin x, j is Pinyin r, ts is Pinyin z, ss, tz and tz\u02bb are Pinyin si, zi and ci.',
      'ch stands for both Pinyin zh and j, and ch\u02bb for both ch and q; the vowel after it decides which.',
      'The vowel \u00ea is the \u201ceh\u201d in en and eng (\u00ean, \u00eang), and \u016d and ih are the buzzed vowels after s-type and sh-type initials.',
      'Wade\u2013Giles puts a hyphen between the syllables of a given name (Chiang Ching-kuo). That hyphen is a clue the name is Wade\u2013Giles.',
      'When you meet a Wade\u2013Giles spelling, look at the first letters first: apostrophe or not, hs, j, ts.'
    ],
    compare: [
      'Pinyin replaced Wade\u2013Giles in China (1958) and in international use; Taiwan used Wade\u2013Giles in many places until the 2000s.',
      'Peking is from an older postal-map spelling and Beijing is Pinyin; Wade\u2013Giles would write the same city Pei-ching.',
      'Zhuyin is what Taiwan teaches children; Wade\u2013Giles is what older Taiwanese names are written in on passports and business cards.'
    ],
    watch: ['Apostrophes disappear in print, so you cannot always tell puffed from unpuffed.', 'The same spelling can map to several Pinyin ones (ch, hs).', 'Tone numbers are raised, small and easy to overlook.']
  });

  G('cmn:yale', {
    tagline: 'A mid-century teaching system for English speakers.',
    facts: [['Used in', 'Older Yale and U.S. Mandarin textbooks'], ['Written with', 'Latin letters with tone marks (like Pinyin)'], ['Tones shown by', '\u0101 \u00e1 \u01ce \u00e0 and nothing for neutral'], ['Created', '1940s at Yale, for American students of Chinese'], ['Learn it for', 'Reading older U.S. textbooks and dictionaries']],
    about: [
      'Yale romanization was built so that an English reader could pronounce Mandarin more naturally than from Wade\u2013Giles. It uses ordinary letters instead of apostrophes, which is why r, sy, dz and ts appear.',
      'It has tone marks like Pinyin, but the letters differ for the series that Pinyin writes with j, q, x, z, c and the buzzed vowels.',
      'In practice you will meet it in a few older textbooks and in dictionaries that list several romanizations side by side. Treat it as a translation exercise: read the Yale spelling, convert it to Pinyin in your head, then say the Pinyin.'
    ],
    symbolsIntro: 'Compare these with Pinyin: j, q, x, z and c are where Yale differs most.',
    tonesIntro: 'Tone marks are the same as in Pinyin: macron, acute, caron, grave.',
    tonesNotes: ['Marks go on the main vowel, like Pinyin: m\u0101, m\u00e1, m\u01ce, m\u00e0.', 'The neutral tone has no mark.', 'Syllables with no vowel (the buzzed ones) carry the mark on the consonant: jr, dz.'],
    tips: [
      'Yale j covers Pinyin zh and j; ch covers Pinyin ch and q. The vowel that follows decides which.',
      'Yale sy is Pinyin x. Think \u201cs + y\u201d: syi is x\u012b.',
      'dz is Pinyin z, ts is Pinyin c: dz\u00e0i, ts\u00e0i.',
      'The vowels w and y are spelled out: wo, yu for Pinyin wo and \u00fc.',
      'Pinyin \u00fc after j, q, x is written yu in Yale.',
      'If you already know Pinyin, you only need to memorize these six initial pairs to read Yale.',
      'Check yourself on the Compare tab: the same eight words are shown in Pinyin, Yale and the other systems.'
    ],
    compare: ['Yale and Pinyin both use tone marks, so reading is easy once you map the initials.', 'Do not confuse Mandarin Yale with Cantonese Yale: they are different systems that share a name and a few letters.', 'Wade\u2013Giles needs apostrophes for puffs; Yale does not.'],
    watch: ['Yale (Mandarin) and Yale (Cantonese) are different systems; the tone marks look alike but mean different tones.', 'Rare outside older textbooks.', 'Ambiguities like j and ch depend on the vowel.']
  });

  G('cmn:tongyong', {
    tagline: 'Taiwan\u2019s home-grown Pinyin, visible on street signs.',
    facts: [['Used in', 'Taiwan: some street signs, place names and older official documents'], ['Written with', 'Latin letters with tone marks'], ['Tones shown by', 'Marks like Pinyin; this app shows neutral with a small ring'], ['Created', 'Adopted in Taiwan in 2002; Hanyu Pinyin became the standard in 2009'], ['Learn it for', 'Reading Taiwanese signs and addresses']],
    about: [
      'Tongyong Pinyin was designed in Taiwan to be a middle path between Hanyu Pinyin and older Taiwanese spellings. It was the official standard from 2002 to 2008.',
      'Many local governments kept their Tongyong signs, so you will see Jhongshan, Cianjhen, Ciaotou on road signs in Taiwan next to the Hanyu spelling Zhongshan, Qianzhen, Qiaotou.'
    ],
    symbolsIntro: 'Most letters match Pinyin; the differences cluster in zh, q, x and a few finals.',
    tonesIntro: 'Tone marks follow Pinyin. First tone is often left unmarked, and this app shows the neutral tone with a small ring.',
    tonesNotes: ['Marks go on the main vowel, as in Pinyin.', 'First tone is usually left bare, which is why signs show unmarked letters for it.', 'In running text on signs, tone marks are usually not written at all.'],
    tips: [
      'The big three differences: zh is jh, q is c, x is s. Jhongshan is Zhongshan; Cian is Qian; Sin is Xin.',
      'After b, p, m and f the final eng is written ong (Pinyin feng is Tongyong fong), matching how it is heard.',
      'Pinyin \u00fc finals are written yu: n\u00fc is nyu, l\u00fc is lyu, j\u00fc is jyu.',
      'The buzzed vowels after zh/ch/sh/r and z/c/s are written ih: jhih, chih, shih.',
      'Tongyong c covers both Pinyin c and q, and the vowel tells you which: cih is Pinyin ci, ci is Pinyin qi, cian is Pinyin qian.',
      'Signs are the best practice material: read the Tongyong spelling aloud, then compare with the Hanyu spelling underneath.'
    ],
    compare: ['Pinyin is the standard everywhere now; Tongyong is mostly local to Taiwan.', 'Zhuyin is what Taiwan teaches; Tongyong is for visitors and street signs.', 'Wade\u2013Giles gave Taiwan names like Taipei and Kaohsiung; Tongyong replaced some of those on signs.'],
    watch: ['Signs are inconsistent: Tongyong, Hanyu and Wade\u2013Giles can appear on the same street.', 'Do not read c as \u201cts\u201d automatically: it is Pinyin c or q.', 'Fewer learner resources exist for it.']
  });

  G('cmn:ipa', {
    tagline: 'The International Phonetic Alphabet applied to Mandarin.',
    facts: [['Used in', 'Linguistics, Wiktionary, pronunciation dictionaries'], ['Written with', 'Phonetic symbols, with tone letters instead of marks'], ['Tones shown by', 'Chao tone letters: \u02e5 \u02e7\u02e5 \u02e8\u02e9\u02e6 \u02e5\u02e9'], ['Created', 'IPA since 1886; Chao tone letters 1930'], ['Learn it for', 'Exact sounds, not just spelling']],
    about: [
      'IPA is not a spelling system for one language; it is a way to write any sound. For Mandarin it shows differences Pinyin hides: the retroflex series (\u0288\u0282, \u0282, \u0290), the alveolo-palatal series (t\u0255, \u0255), the aspiration marks, and the vowel in a given syllable.',
      'The tone is shown with tone letters, which are little line graphs. \u02e5 means high and flat, \u02e7\u02e5 is a rise from middle to high, \u02e8\u02e9\u02e6 dips, and \u02e5\u02e9 falls from high to low.'
    ],
    symbolsIntro: 'Each symbol stands for exactly one sound. This is a broad transcription, enough for learning.',
    tonesIntro: 'Tone letters draw the pitch on a five-level scale (Chao\u2019s system). The line shows how the voice moves.',
    tonesNotes: ['\u02e5 = 55 high flat; \u02e7\u02e5 = 35 rising; \u02e8\u02e9\u02e6 = 214 dipping; \u02e5\u02e9 = 51 falling.', 'The neutral tone has no letter here: it depends on the tone before it.', 'Aspiration is a small raised h: p\u02b0, t\u02b0, k\u02b0, ts\u02b0, t\u0255\u02b0.'],
    tips: [
      'Learn the symbols that differ from English letters: \u0255 (like sh with spread lips), \u0282 (retroflex sh), \u0288\u0282 (retroflex j), \u0290 (retroflex r), \u0264 (back unrounded e), y (like \u00fc).',
      'The raised \u02b0 means a puff of air, matching Pinyin p t k ch q c.',
      'Use IPA to check what Pinyin hides: \u201ci\u201d in zhi is \u027b\u0329, a buzzed vowel, not i.',
      'Read tone letters left to right as a line: the first letter is the start of the pitch, the last is the end.',
      'Wiktionary shows Mandarin IPA for any word; compare it with your teacher\u2019s pronunciation as you learn.'
    ],
    compare: ['Pinyin is easier to read; IPA is more exact. Learners use Pinyin day to day and IPA to check difficult sounds.', 'Zhuyin and IPA both use special symbols, but Zhuyin is specific to Mandarin and IPA is universal.'],
    watch: ['This is a simplified (broad) transcription; different books make slightly different choices.', 'The tone letters are small and easy to misread at phone size.', 'IPA does not show the neutral tone\u2019s pitch.']
  });

  /* ================================================================== Cantonese */
  G('yue:jyutping', {
    tagline: 'The modern standard for writing Cantonese sounds.',
    facts: [['Used in', 'Dictionaries, keyboards, Wiktionary, learner apps'], ['Written with', 'Latin letters plus a tone number 1\u20136'], ['Tones shown by', 'nei5 hou2 (digit after the syllable)'], ['Created', 'Linguistic Society of Hong Kong, 1993'], ['Learn it for', 'The clearest and most widely used Cantonese system']],
    about: [
      'Jyutping (\u7cb5\u62fc, \u201cYue spelling\u201d) writes each Cantonese syllable as an initial, a final and a tone number. It uses only letters and digits, so it works anywhere you can type.',
      'It is regular and unambiguous. The same letters always mean the same sound, and long and short a are separate: aa is long (as in \u201cfather\u201d), a is short (like \u201cuh\u201d).'
    ],
    symbolsIntro: 'Jyutping is the base for Cantonese in this app, so the first column is what you will see written.',
    tonesIntro: 'Six tones, written as the digits 1\u20136 after the syllable. Syllables that end in p, t or k (\u201cchecked\u201d syllables) use only tones 1, 3 and 6.',
    tonesNotes: ['1 high flat, 2 mid rising, 3 mid flat, 4 low falling, 5 low rising, 6 low flat.', 'Checked syllables are short and cut off, and only use 1, 3 and 6 (bat1, baat3, baak6).', 'Some systems number the checked tones 7, 8, 9 (Cantonese Pinyin does); Jyutping reuses 1, 3, 6.'],
    tips: [
      'Do not read j as English j. In Jyutping j is the y sound: jan4 (\u4eba) starts like \u201cyawn\u201d.',
      'z is a sound like \u201cds\u201d and c is \u201cts\u201d with a puff: zou6 and cou3 are a pair.',
      'aa is a long sound and a is short. baat3 (\u516b, long) is different from bat1 (\u4e0d, short).',
      'yu is like German \u00fc (say \u201cee\u201d with rounded lips). oe and eo are two different rounded vowels: hoe1 (\u9774) vs seoi2 (\u6c34).',
      'The stops -p, -t, -k at the end are not released: shape your lips or tongue and stop, no puff.',
      'Learn the six tones by singing a flat \u201cmaa\u201d on each: high, rising, middle, low falling, low rising, low. Then say them in the order si1 si2 si3 si4 si5 si6.'
    ],
    compare: [
      'Yale marks tones with accents and a silent h; Jyutping uses digits. Yale writes z as j and c as ch; Jyutping keeps z and c.',
      'Cantonese Pinyin is nearly the same as Jyutping with different spellings for a few sounds and tones 7, 8, 9 for the checked tones.',
      'IPA gives the exact sounds if you need to compare with a recording.'
    ],
    watch: ['j and z are not what English readers expect.', 'The same digit is a different tone from Mandarin: tone 3 is mid-flat here.', 'Some old dictionaries use other systems; check which one before reading.']
  });

  G('yue:yale', {
    tagline: 'The classic American textbook system, with tone marks and a silent h.',
    facts: [['Used in', 'Yale Cantonese textbooks, some dictionaries, learner apps'], ['Written with', 'Latin letters, tone marks, and a silent h for the low tones'], ['Tones shown by', 'Marks: \u0101 \u00e1 a \u00e0h \u00e1h ah'], ['Created', '1950s at Yale (Parker Huang and Gerard Kok)'], ['Learn it for', 'Many English-language Cantonese courses']],
    about: [
      'Yale writes tones with marks that look like Pinyin\u2019s, but Cantonese has six tones. To fit them in, Yale adds an h after the vowel for the three low tones. The h is not pronounced; it is part of the tone mark.',
      'It also changes a few letters: Jyutping z is Yale j, c is ch, j is y, and the rounded vowels oe and eo are written eu.'
    ],
    symbolsIntro: 'The initials differ from Jyutping in three places: z \u2192 j, c \u2192 ch, j \u2192 y.',
    tonesIntro: 'Three marks for the high tones, no mark for mid, and an h for the low tones.',
    tonesNotes: ['High flat \u0101, high rising \u00e1, mid flat (no mark): s\u012b, s\u00ed, si.', 'Low falling s\u00ech (written with a grave accent and an h), low rising s\u00edh, low flat sih.', 'The h comes right after the vowel and before any final consonant: sihk (\u98df).'],
    tips: [
      'The h is silent. It tells you the tone is low: s\u00ech and si are the same sounds in different tones.',
      'Yale j sounds like \u201cds\u201d (Jyutping z); Yale y sounds like y (Jyutping j).',
      'Yale ch is the puffed \u201cts\u201d (Jyutping c).',
      'Yale eu is the rounded vowel Jyutping writes as oe or eo.',
      'Long aa is written a when it ends the syllable (ma, ga) and aa before a final (saam, baat); short a is always a (sam, bat).',
      'Say the low tones by lowering your voice, then read the h as a signal that the pitch is low.'
    ],
    compare: ['Yale and Jyutping are close in spirit. If you know Jyutping, convert z, c, j and the tones and you can read Yale.', 'Do not confuse it with Mandarin Yale: a different system that shares the name.', 'Yale (with numbers) drops the marks and h and uses digits.'],
    watch: ['The h looks like part of the sound but is not.', 'Some books write the high falling variant of tone 1 with a grave accent; this app uses the macron.', 'j means \u201cds\u201d here, not English j or y.']
  });

  G('yue:cantonesePinyin', {
    tagline: 'The Hong Kong education system, with checked tones 7, 8, 9.',
    facts: [['Used in', 'Hong Kong education and teacher-training materials'], ['Written with', 'Latin letters plus a tone number 1\u20139'], ['Tones shown by', 'Digits 1\u20136, with 7, 8, 9 for the checked tones'], ['Also called', '\u6559\u9662\u5f0f (Jiaoyuan)'], ['Learn it for', 'Hong Kong school textbooks']],
    about: [
      'Cantonese Pinyin is close to Jyutping. It uses tone numbers and almost the same letters, with a few different choices: dz instead of z, ts instead of c, oe instead of eo, and y instead of yu.',
      'Its distinctive feature is that the three checked tones, the ones on syllables ending in p, t or k, get their own numbers: 7, 8 and 9.',
      'Unlike Yale it needs no accents and no silent h, so it is easy to type. Unlike Jyutping, its 7, 8 and 9 make the short, cut-off syllables visible at a glance.',
      'You may meet it in teacher guides, older school pronunciation notes and word lists compiled for Hong Kong classrooms.'
    ],
    symbolsIntro: 'Compare with Jyutping: z is dz, c is ts, and the rounded vowels are spelled oe and y.',
    tonesIntro: 'Nine numbers: 1\u20136 for the normal tones, 7\u20139 for the checked tones.',
    tonesNotes: ['7 = high checked (Jyutping 1), 8 = mid checked (Jyutping 3), 9 = low checked (Jyutping 6).', 'Normal tones 1\u20136 match Jyutping exactly.', 'Seeing 7, 8 or 9 tells you the syllable ends in -p, -t or -k.'],
    tips: [
      'Convert quickly: dz \u2192 z, ts \u2192 c, then 7\u21921, 8\u21923, 9\u21926 for checked syllables.',
      'oe covers both Jyutping oe and eo: soey is Jyutping seoi.',
      'A single y is the \u00fc vowel: sy is Jyutping syu.',
      'A digit 7, 8 or 9 means the syllable is short and cut off, so say it crisply.',
      'Use the digit to learn the checked syllables: sik9, saat8, bat7.',
      'If you already know Jyutping, treat this as Jyutping with six small rules.'
    ],
    compare: ['Jyutping is the modern standard; Cantonese Pinyin is its close cousin from school materials.', 'Yale and Sidney Lau are older English-oriented systems; Cantonese Pinyin is Latin-letter and digit based like Jyutping.', 'IPA is for exact sounds.'],
    watch: ['7, 8, 9 are not new tones; they are the checked-tone versions of 1, 3, 6.', 'dz and ts look odd but mean z and c.', 'Fewer apps support it than Jyutping.']
  });

  G('yue:sidneyLau', {
    tagline: 'An English-friendly system from Hong Kong government textbooks.',
    facts: [['Used in', 'Older learner textbooks and dictionaries from Hong Kong'], ['Written with', 'Yale-like Latin letters with raised tone numbers'], ['Tones shown by', 'Raised numbers: si\u00b9 si\u00b2 si\u00b3 \u2026'], ['Created', 'Sidney Lau, 1970s (Elementary Cantonese)'], ['Learn it for', 'Old textbooks and some phrasebooks']],
    about: [
      'Sidney Lau\u2019s system aims to be easy for English speakers: oo for the \u201cu\u201d sound, oh for \u201co\u201d, euh for the rounded vowel, ue for the \u00fc sound. It looks like English spellings, which is both its strength and its trap.',
      'Tones are small raised numbers after the syllable.',
      'The system grew out of Cantonese courses published in Hong Kong for English-speaking learners, which is why it prefers familiar English spelling patterns over symbols. You may meet it in second-hand phrasebooks and older dictionaries.',
      'Because it looks like English, the safest way to read it is to learn its few non-obvious spellings (listed under Tips) and treat the consonants as you would in Yale.'
    ],
    symbolsIntro: 'Initials are Yale-like (j for z, ch for c, y for j); the vowels change more.',
    tonesIntro: 'Raised numbers 1\u20136 after the syllable.',
    tonesNotes: ['Tones are numbered 1\u20136 like Jyutping, shown as superscripts.', 'Checked syllables use 1, 3 and 6 as well.', 'Because the digits are tiny, copy-and-paste often turns them into ordinary numbers.'],
    tips: [
      'Common swaps: oo is Jyutping u, oh is o, o is ou, euh is oe, eung is oeng.',
      'ue is the \u00fc vowel: sue is syu, yuen is jyun.',
      'j is z (\u201cds\u201d), ch is c, y is j.',
      'ui in this system is Jyutping eoi, so it can look like English \u201cwe\u201d.',
      'Read it as English-looking and then correct: ngoh (\u6211) is Jyutping ngo, with the o of \u201claw\u201d.',
      'Say the word aloud, then check against audio; English spelling can fool you here.',
      'If a spelling looks odd, check it against the Compare tab: the same word is shown in Jyutping, Yale and Sidney Lau side by side.'
    ],
    compare: ['Yale is more systematic with its marks; Sidney Lau is easier to read at a glance if you are English-first.', 'Jyutping is the modern standard and avoids the English-spelling traps.', 'Cantonese Pinyin keeps Latin letters but uses different choices for the vowels.'],
    watch: ['English-looking spellings can mislead: oh and o are different here.', 'Raised numbers are tiny.', 'Fewer current resources use it.']
  });

  G('yue:yaleNum', {
    tagline: 'Yale spelling with tone numbers instead of marks.',
    facts: [['Used in', 'Typing and online Cantonese resources that want Yale spelling'], ['Written with', 'Yale letters plus the digits 1\u20136'], ['Tones shown by', 'si1 si2 si3 si4 si5 si6'], ['Created', 'A digital adaptation of Yale'], ['Learn it for', 'Typing Yale without special marks']],
    about: [
      'This keeps Yale\u2019s spelling (j for z, ch for c, y for j, eu for oe and eo) but replaces the accents and the low-tone h with digits. That makes it easy to type and search.',
      'Because the tone is a digit, the silent h is not needed: low-tone syllables are marked 4, 5 or 6.',
      'Where you will meet it: online word lists, vocabulary spreadsheets and learner forums that need plain text. Copy a word from a Yale textbook into a cell and the accents often break; the numbered form survives any font or keyboard.',
      'How to read a word: read the letters as Yale, then take the tone from the digit. Hóu in Yale with marks is hou2 here, and sìuh is siu6.'
    ],
    symbolsIntro: 'Yale letters, Jyutping-style tones.',
    tonesIntro: 'Digits 1\u20136 after the syllable, the same numbers as Jyutping.',
    tonesNotes: ['The tone numbers match Jyutping: 1 high flat \u2026 6 low flat.', 'No h is written, because 4, 5, 6 already say the tone is low.', 'Checked syllables use 1, 3, 6.'],
    tips: [
      'Read the letters as Yale and the digit as Jyutping tone.',
      'j is \u201cds\u201d, ch is \u201cts\u201d with a puff, y is y.',
      'eu is the rounded vowel.',
      'If you meet h in the middle of a syllable, you are probably reading Yale with marks, not this system.',
      'Use it as a bridge: the letters are Yale, the numbers are Jyutping.',
      'Typing tip: on a phone, digits are faster than long-pressing a vowel for each accent mark.'
    ],
    compare: ['Yale (with marks) is nicer to read; numbered Yale is easier to type.', 'Jyutping uses the same digits but different letters.', 'Sidney Lau also numbers the tones, but with raised digits and English-looking vowels (oo, oh, euh).'],
    watch: ['Not every dictionary accepts it.', 'The letters differ from Jyutping: j and z are swapped in meaning.', 'A digit is easy to drop when copying; without it a syllable could be any of six different words.']
  });

  G('yue:ipa', {
    tagline: 'The International Phonetic Alphabet applied to Cantonese.',
    facts: [['Used in', 'Linguistics, Wiktionary, speech therapy, pronunciation dictionaries'], ['Written with', 'Phonetic symbols with Chao tone letters'], ['Tones shown by', '\u02e5 \u02e7\u02e5 \u02e7 \u02e8\u02e9 \u02e9\u02e7 \u02e8'], ['Created', 'IPA since 1886; Chao tone letters 1930'], ['Learn it for', 'Exact sounds, long vs short vowels, unreleased stops']],
    about: [
      'IPA shows what Jyutping and Yale simplify: the vowel length (a\u02d0 long, \u0250 short), the rounded vowels (\u0153\u02d0, \u0275, y\u02d0), the labialized k\u02b7, and the unreleased stops (p\u031a, t\u031a, k\u031a).',
      'Tone letters draw the pitch as a line. For example \u02e5 is high flat and \u02e8\u02e9 is a low fall.',
      'Where you will meet it: Wiktionary lists Cantonese IPA beside every word, and linguistics papers use it throughout. If you only need to speak, Jyutping is enough; reach for IPA when two words sound the same to you and you want to know why.',
      'Minimal pairs to try: aa against a (saam, three, against sam, heart), and a stop that is cut off against a nasal (sik, eat, against sing, star).'
    ],
    symbolsIntro: 'Each symbol is one sound. Vowel length and unreleased stops are shown explicitly.',
    tonesIntro: 'Six tones drawn as lines on a five-level scale. Checked syllables use the same shapes, shortened.',
    tonesNotes: ['\u02e5 = 55 high flat; \u02e7\u02e5 = 35 mid rising; \u02e7 = 33 mid flat; \u02e8\u02e9 = 21 low falling; \u02e9\u02e7 = 23 low rising; \u02e8 = 22 low flat.', 'Checked tones are written with the same letters as 1, 3, 6.', 'The raised \u02b0 is a puff of air: p\u02b0, t\u02b0, ts\u02b0.'],
    tips: [
      'The length mark \u02d0 matters: a\u02d0 (as in baa) is long, \u0250 (as in ba) is short.',
      'The little corner \u031a means the stop is unreleased: lips or tongue close and stay closed.',
      'The rounded vowels: \u0153\u02d0 (oe), \u0275 (eo), y\u02d0 (yu). Round your lips while saying \u201ceh\u201d, \u201cuh\u201d, \u201cee\u201d.',
      'The labialized stops k\u02b7 and k\u02b7\u02b0 are gw and kw.',
      'Read the tone letters as a line from first to last letter.'
    ],
    compare: ['Jyutping is for everyday reading; IPA for checking exact sounds.', 'Yale and Sidney Lau show approximate sounds in English letters; IPA shows the real ones.'],
    watch: ['Different books transcribe a few vowels differently.', 'Tone letters are small on phones.', 'Cantonese IPA marks the tone with a letter after the syllable, the opposite of marks above.']
  });

  var api = { GUIDES: GUIDES, WORDS: WORDS, COMPARE: COMPARE, TONE_ROWS: TONE_ROWS, CMN_INITIALS: CMN_INITIALS, CMN_FINALS: CMN_FINALS, YUE_INITIALS: YUE_INITIALS, YUE_FINALS: YUE_FINALS };
  global.SystemData = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
