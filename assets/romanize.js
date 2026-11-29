/**
 * Romanization engine for Mandarin (from numbered Hanyu Pinyin) and Cantonese (from Jyutping).
 * Pure functions, ES5, no dependencies. Works in the browser (window.Romanize) and in Node (module.exports).
 *
 * Mandarin systems: pinyin (tone marks), pinyinNum, zhuyin, wadeGiles, yale, tongyong, ipa
 * Cantonese systems: jyutping, yale, cantonesePinyin (教院式), sidneyLau, yaleNum, ipa
 * Every syllable is split into initial + final + tone; each system is a table over those parts.
 */
(function (global) {
  'use strict';

  var SUP = { '0': '\u2070', '1': '\u00b9', '2': '\u00b2', '3': '\u00b3', '4': '\u2074', '5': '\u2075', '6': '\u2076', '7': '\u2077', '8': '\u2078', '9': '\u2079' };
  function sup(n) { return String(n).split('').map(function (c) { return SUP[c] || c; }).join(''); }
  function nfc(s) { return s.normalize ? s.normalize('NFC') : s; }

  // ---------------------------------------------------------------- Mandarin
  var CMN_INITIALS = ['zh', 'ch', 'sh', 'b', 'p', 'm', 'f', 'd', 't', 'n', 'l', 'g', 'k', 'h', 'j', 'q', 'x', 'r', 'z', 'c', 's'];
  var CMN_FINALS = ['a', 'o', 'e', 'ai', 'ei', 'ao', 'ou', 'an', 'en', 'ang', 'eng', 'ong', 'er', 'i', 'ia', 'io', 'ie', 'iao', 'iu', 'ian', 'in', 'iang', 'ing', 'iong',
    'u', 'ua', 'uo', 'uai', 'ui', 'uan', 'un', 'uang', 'ueng', '\u00fc', '\u00fce', '\u00fcan', '\u00fcn', '-ir', '-iz'];
  var Y_ZERO = { yi: 'i', ya: 'ia', yo: 'io', ye: 'ie', yao: 'iao', you: 'iu', yan: 'ian', yin: 'in', yang: 'iang', ying: 'ing', yong: 'iong', yu: '\u00fc', yue: '\u00fce', yuan: '\u00fcan', yun: '\u00fcn' };
  var W_ZERO = { wu: 'u', wa: 'ua', wo: 'uo', wai: 'uai', wei: 'ui', wan: 'uan', wen: 'un', wang: 'uang', weng: 'ueng' };

  /** 'lv4' | 'lu:4' | 'lü4' | 'ma' | 'ma5' | 'ma0' -> { spelled, initial, final, tone } or null. */
  function parsePinyin(raw) {
    if (!raw) return null;
    var s = String(raw).toLowerCase().trim().replace(/u:/g, '\u00fc').replace(/v/g, '\u00fc');
    var m = /^([a-z\u00fc\u00ea]+?)([0-5]?)$/.exec(s);
    if (!m) return null;
    var body = m[1];
    var tone = m[2] === '' || m[2] === '0' ? 5 : +m[2];
    var initial = '', fin = body;
    if (body === 'er') return { spelled: 'er', initial: '', final: 'er', tone: tone };
    if (body.charAt(0) === 'y') { fin = Y_ZERO[body]; if (!fin) return null; }
    else if (body.charAt(0) === 'w') { fin = W_ZERO[body]; if (!fin) return null; }
    else {
      for (var i = 0; i < CMN_INITIALS.length; i++) {
        if (body.indexOf(CMN_INITIALS[i]) === 0) { initial = CMN_INITIALS[i]; fin = body.slice(initial.length); break; }
      }
      if (/^[jqx]$/.test(initial) && fin.charAt(0) === 'u') fin = '\u00fc' + fin.slice(1);
      if (fin === 'i' && /^(zh|ch|sh|r)$/.test(initial)) fin = '-ir';
      else if (fin === 'i' && /^[zcs]$/.test(initial)) fin = '-iz';
    }
    if (CMN_FINALS.indexOf(fin) < 0) return null;
    if (fin === '') return null;
    // Phonotactics: j/q/x only before i/ü finals; g/k/h and the retroflex/dental series never before them; ü only after n, l, j, q, x.
    var front = fin.charAt(0) === 'i' || fin.charAt(0) === '\u00fc';
    if (/^[jqx]$/.test(initial) && !front) return null;
    if (/^(g|k|h|zh|ch|sh|r|z|c|s)$/.test(initial) && front) return null;
    if (fin.charAt(0) === '\u00fc' && initial && !/^[nljqx]$/.test(initial)) return null;
    var spelled = body;
    if (/^[jqxy]/.test(spelled)) spelled = spelled.replace(/\u00fc/g, 'u');
    return { spelled: spelled, initial: initial, final: fin, tone: tone };
  }

  var MARKS = { 1: '\u0304', 2: '\u0301', 3: '\u030c', 4: '\u0300' };
  /** Put a combining tone mark on the right vowel (a/e first, then the o of ou, else the last vowel). */
  function placeMark(word, mark) {
    if (!mark) return word;
    var idx = -1;
    var w = word;
    if (w.indexOf('a') >= 0) idx = w.indexOf('a');
    else if (w.indexOf('e') >= 0) idx = w.indexOf('e');
    else if (w.indexOf('\u00ea') >= 0) idx = w.indexOf('\u00ea');
    else if (w.indexOf('ou') >= 0) idx = w.indexOf('ou');
    else {
      for (var i = w.length - 1; i >= 0; i--) { if ('iou\u00fc'.indexOf(w.charAt(i)) >= 0) { idx = i; break; } }
    }
    if (idx < 0) idx = w.length - 1;
    return nfc(w.slice(0, idx + 1) + mark + w.slice(idx + 1));
  }

  var ZY_INIT = { b: '\u3105', p: '\u3106', m: '\u3107', f: '\u3108', d: '\u3109', t: '\u310a', n: '\u310b', l: '\u310c', g: '\u310d', k: '\u310e', h: '\u310f',
    j: '\u3110', q: '\u3111', x: '\u3112', zh: '\u3113', ch: '\u3114', sh: '\u3115', r: '\u3116', z: '\u3117', c: '\u3118', s: '\u3119' };
  var ZY_FIN = { a: '\u311a', o: '\u311b', e: '\u311c', ai: '\u311e', ei: '\u311f', ao: '\u3120', ou: '\u3121', an: '\u3122', en: '\u3123', ang: '\u3124', eng: '\u3125',
    ong: '\u3128\u3125', er: '\u3126', i: '\u3127', ia: '\u3127\u311a', io: '\u3127\u311b', ie: '\u3127\u311d', iao: '\u3127\u3120', iu: '\u3127\u3121', ian: '\u3127\u3122',
    'in': '\u3127\u3123', iang: '\u3127\u3124', ing: '\u3127\u3125', iong: '\u3129\u3125', u: '\u3128', ua: '\u3128\u311a', uo: '\u3128\u311b', uai: '\u3128\u311e',
    ui: '\u3128\u311f', uan: '\u3128\u3122', un: '\u3128\u3123', uang: '\u3128\u3124', ueng: '\u3128\u3125', '\u00fc': '\u3129', '\u00fce': '\u3129\u311d',
    '\u00fcan': '\u3129\u3122', '\u00fcn': '\u3129\u3123', '-ir': '', '-iz': '' };
  var ZY_TONE = { 1: '', 2: '\u02ca', 3: '\u02c7', 4: '\u02cb' };

  var WG_INIT = { b: 'p', p: 'p\u02bb', m: 'm', f: 'f', d: 't', t: 't\u02bb', n: 'n', l: 'l', g: 'k', k: 'k\u02bb', h: 'h', j: 'ch', q: 'ch\u02bb', x: 'hs',
    zh: 'ch', ch: 'ch\u02bb', sh: 'sh', r: 'j', z: 'ts', c: 'ts\u02bb', s: 's' };
  var WG_FIN = { a: 'a', o: 'o', e: '\u00ea', ai: 'ai', ei: 'ei', ao: 'ao', ou: 'ou', an: 'an', en: '\u00ean', ang: 'ang', eng: '\u00eang', ong: 'ung', er: '\u00earh',
    i: 'i', ia: 'ia', io: 'io', ie: 'ieh', iao: 'iao', iu: 'iu', ian: 'ien', 'in': 'in', iang: 'iang', ing: 'ing', iong: 'iung', u: 'u', ua: 'ua', uo: 'uo', uai: 'uai',
    ui: 'ui', uan: 'uan', un: 'un', uang: 'uang', ueng: 'ung', '\u00fc': '\u00fc', '\u00fce': '\u00fceh', '\u00fcan': '\u00fcan', '\u00fcn': '\u00fcn', '-ir': 'ih', '-iz': '\u016d' };
  var WG_ZERO = { a: 'a', o: 'o', e: 'o', ai: 'ai', ei: 'ei', ao: 'ao', ou: 'ou', an: 'an', en: '\u00ean', ang: 'ang', eng: '\u00eang', er: '\u00earh', i: 'i', ia: 'ya', io: 'yo',
    ie: 'yeh', iao: 'yao', iu: 'yu', ian: 'yen', 'in': 'yin', iang: 'yang', ing: 'ying', iong: 'yung', u: 'wu', ua: 'wa', uo: 'wo', uai: 'wai', ui: 'wei', uan: 'wan',
    un: 'w\u00ean', uang: 'wang', ueng: 'w\u00eang', '\u00fc': 'y\u00fc', '\u00fce': 'y\u00fceh', '\u00fcan': 'y\u00fcan', '\u00fcn': 'y\u00fcn' };

  var YALE_INIT = { b: 'b', p: 'p', m: 'm', f: 'f', d: 'd', t: 't', n: 'n', l: 'l', g: 'g', k: 'k', h: 'h', j: 'j', q: 'ch', x: 'sy', zh: 'j', ch: 'ch', sh: 'sh', r: 'r', z: 'dz', c: 'ts', s: 's' };
  var YALE_FIN = { a: 'a', o: 'wo', e: 'e', ai: 'ai', ei: 'ei', ao: 'au', ou: 'ou', an: 'an', en: 'en', ang: 'ang', eng: 'eng', ong: 'ung', er: 'er', i: 'i', ia: 'ya', io: 'yo',
    ie: 'ye', iao: 'yau', iu: 'you', ian: 'yan', 'in': 'in', iang: 'yang', ing: 'ing', iong: 'yung', u: 'u', ua: 'wa', uo: 'wo', uai: 'wai', ui: 'wei', uan: 'wan', un: 'wun',
    uang: 'wang', ueng: 'weng', '\u00fc': 'yu', '\u00fce': 'ywe', '\u00fcan': 'ywan', '\u00fcn': 'yun' };
  var YALE_ZERO = { a: 'a', o: 'o', e: 'e', ai: 'ai', ei: 'ei', ao: 'au', ou: 'ou', an: 'an', en: 'en', ang: 'ang', eng: 'eng', er: 'er', i: 'yi', ia: 'ya', io: 'yo', ie: 'ye',
    iao: 'yau', iu: 'you', ian: 'yan', 'in': 'yin', iang: 'yang', ing: 'ying', iong: 'yung', u: 'wu', ua: 'wa', uo: 'wo', uai: 'wai', ui: 'wei', uan: 'wan', un: 'wen',
    uang: 'wang', ueng: 'weng', '\u00fc': 'yu', '\u00fce': 'ywe', '\u00fcan': 'ywan', '\u00fcn': 'yun' };

  var TY_INIT = { b: 'b', p: 'p', m: 'm', f: 'f', d: 'd', t: 't', n: 'n', l: 'l', g: 'g', k: 'k', h: 'h', j: 'j', q: 'c', x: 's', zh: 'jh', ch: 'ch', sh: 'sh', r: 'r', z: 'z', c: 'c', s: 's' };
  var TY_FIN = { a: 'a', o: 'o', e: 'e', ai: 'ai', ei: 'ei', ao: 'ao', ou: 'ou', an: 'an', en: 'en', ang: 'ang', eng: 'eng', ong: 'ong', er: 'er', i: 'i', ia: 'ia', io: 'io',
    ie: 'ie', iao: 'iao', iu: 'iou', ian: 'ian', 'in': 'in', iang: 'iang', ing: 'ing', iong: 'yong', u: 'u', ua: 'ua', uo: 'uo', uai: 'uai', ui: 'uei', uan: 'uan', un: 'un',
    uang: 'uang', ueng: 'ong', '\u00fc': 'yu', '\u00fce': 'yue', '\u00fcan': 'yuan', '\u00fcn': 'yun', '-ir': 'ih', '-iz': 'ih' };
  var TY_ZERO = { a: 'a', o: 'o', e: 'e', ai: 'ai', ei: 'ei', ao: 'ao', ou: 'ou', an: 'an', en: 'en', ang: 'ang', eng: 'eng', er: 'er', i: 'yi', ia: 'ya', io: 'yo', ie: 'ye',
    iao: 'yao', iu: 'you', ian: 'yan', 'in': 'yin', iang: 'yang', ing: 'ying', iong: 'yong', u: 'wu', ua: 'wa', uo: 'wo', uai: 'wai', ui: 'wei', uan: 'wan', un: 'wun',
    uang: 'wang', ueng: 'wong', '\u00fc': 'yu', '\u00fce': 'yue', '\u00fcan': 'yuan', '\u00fcn': 'yun' };

  var IPA_CMN_INIT = { b: 'p', p: 'p\u02b0', m: 'm', f: 'f', d: 't', t: 't\u02b0', n: 'n', l: 'l', g: 'k', k: 'k\u02b0', h: 'x', j: 't\u0255', q: 't\u0255\u02b0', x: '\u0255',
    zh: '\u0288\u0282', ch: '\u0288\u0282\u02b0', sh: '\u0282', r: '\u0290', z: 'ts', c: 'ts\u02b0', s: 's' };
  var IPA_CMN_FIN = { a: 'a', o: 'u\u032fo', e: '\u0264', ai: 'ai\u032f', ei: 'ei\u032f', ao: 'au\u032f', ou: 'ou\u032f', an: 'an', en: '\u0259n', ang: '\u0251\u014b', eng: '\u0259\u014b',
    ong: '\u028a\u014b', er: 'a\u025a', i: 'i', ia: 'ja', io: 'jo', ie: 'j\u025b', iao: 'jau\u032f', iu: 'jou\u032f', ian: 'j\u025bn', 'in': 'in', iang: 'j\u0251\u014b', ing: 'i\u014b',
    iong: 'j\u028a\u014b', u: 'u', ua: 'wa', uo: 'wo', uai: 'wai\u032f', ui: 'wei\u032f', uan: 'wan', un: 'w\u0259n', uang: 'w\u0251\u014b', ueng: 'w\u0259\u014b', '\u00fc': 'y',
    '\u00fce': '\u0265\u025b', '\u00fcan': '\u0265\u025bn', '\u00fcn': 'yn', '-ir': '\u027b\u0329', '-iz': '\u0279\u0329' };
  var CMN_CHAO = { 1: '\u02e5', 2: '\u02e7\u02e5', 3: '\u02e8\u02e9\u02e6', 4: '\u02e5\u02e9', 5: '' };

  var CMN = {
    pinyin: function (p) { return placeMark(p.spelled, MARKS[p.tone]); },
    pinyinNum: function (p) { return p.spelled.replace(/\u00fc/g, 'v') === p.spelled ? p.spelled + p.tone : p.spelled + p.tone; },
    zhuyin: function (p) {
      var s = (p.initial ? ZY_INIT[p.initial] : '') + ZY_FIN[p.final];
      return p.tone === 5 ? '\u02d9' + s : s + ZY_TONE[p.tone];
    },
    wadeGiles: function (p) {
      var f = p.final, s;
      if (!p.initial) s = WG_ZERO[f];
      else {
        var ini = WG_INIT[p.initial];
        if (f === '-iz') ini = { z: 'tz', c: 'tz\u02bb', s: 'ss' }[p.initial];
        var fin = WG_FIN[f];
        if (f === 'e' && /^[gkh]$/.test(p.initial)) fin = 'o';
        if (f === 'uo' && /^(d|t|n|l|z|c|s|zh|ch|r)$/.test(p.initial)) fin = 'o';
        if (f === 'ui' && /^[gk]$/.test(p.initial)) fin = 'uei';
        s = ini + fin;
      }
      return s + (p.tone === 5 ? '' : sup(p.tone));
    },
    yale: function (p) {
      var f = p.final, s;
      if (!p.initial) s = YALE_ZERO[f];
      else if (f === '-ir') s = { zh: 'jr', ch: 'chr', sh: 'shr', r: 'r' }[p.initial];
      else if (f === '-iz') s = { z: 'dz', c: 'tsz', s: 'sz' }[p.initial];
      else {
        var ini = YALE_INIT[p.initial], fin = YALE_FIN[f];
        if (f === 'o' && !/^[bpmf]$/.test(p.initial)) fin = 'o';
        if (ini.charAt(ini.length - 1) === 'y' && fin.charAt(0) === 'y') fin = fin.slice(1);
        if (ini === 'sy' && fin.charAt(0) !== 'i' && fin.charAt(0) !== 'y' && fin.charAt(0) !== 'u' && fin.charAt(0) !== 'w') fin = fin; // x only precedes i/ü finals
        s = ini + fin;
      }
      return markYale(s, p.tone);
    },
    tongyong: function (p) {
      var f = p.final, s;
      if (!p.initial) s = TY_ZERO[f];
      else {
        var fin = TY_FIN[f];
        if (f === 'eng' && /^[bpmf]$/.test(p.initial)) fin = 'ong';
        if (f === '\u00fc' || f === '\u00fce' || f === '\u00fcan' || f === '\u00fcn' || f === 'iong') { /* jyu, cyu, syu, nyu, lyu, jyong */ }
        s = TY_INIT[p.initial] + fin;
      }
      if (p.tone === 1) return s;
      if (p.tone === 5) return placeMark(s, '\u030a');
      return placeMark(s, MARKS[p.tone]);
    },
    ipa: function (p) {
      var s = (p.initial ? IPA_CMN_INIT[p.initial] : '') + IPA_CMN_FIN[p.final];
      if (!p.initial && p.final === 'o') s = 'o';
      if (p.final === 'o' && /^[bpmf]$/.test(p.initial)) s = IPA_CMN_INIT[p.initial] + 'wo';
      return s + CMN_CHAO[p.tone];
    }
  };
  function markYale(s, tone) {
    if (tone === 5) return s;
    if (!/[aeiou]/.test(s)) return nfc(s + MARKS[tone]);
    return placeMark(s, MARKS[tone]);
  }

  // ---------------------------------------------------------------- Cantonese
  var YUE_INITIALS = ['gw', 'kw', 'ng', 'b', 'p', 'm', 'f', 'd', 't', 'n', 'l', 'g', 'k', 'h', 'z', 'c', 's', 'j', 'w'];
  var YUE_NUCLEI = ['aa', 'eo', 'oe', 'yu', 'a', 'e', 'i', 'o', 'u'];
  var YUE_CODAS = ['', 'i', 'u', 'm', 'n', 'ng', 'p', 't', 'k'];

  /** 'nei5' -> { initial:'n', nucleus:'e', coda:'i', final:'ei', tone:5, syllabic:false, checked:false } or null. */
  function parseJyutping(raw) {
    if (!raw) return null;
    var m = /^([a-z]+)([1-6])$/.exec(String(raw).toLowerCase().trim());
    if (!m) return null;
    var body = m[1], tone = +m[2];
    if (body === 'm' || body === 'ng') return { initial: '', nucleus: body, coda: '', final: body, tone: tone, syllabic: true, checked: false };
    var initial = '', rest = body;
    for (var i = 0; i < YUE_INITIALS.length; i++) {
      var ini = YUE_INITIALS[i];
      if (body.indexOf(ini) === 0 && body.length > ini.length) {
        var r = body.slice(ini.length);
        if (YUE_NUCLEI.some(function (n) { return r.indexOf(n) === 0; })) { initial = ini; rest = r; break; }
      }
    }
    var nucleus = null;
    for (var k = 0; k < YUE_NUCLEI.length; k++) { if (rest.indexOf(YUE_NUCLEI[k]) === 0) { nucleus = YUE_NUCLEI[k]; break; } }
    if (!nucleus) return null;
    var coda = rest.slice(nucleus.length);
    if (YUE_CODAS.indexOf(coda) < 0) return null;
    if (nucleus === 'a' && coda === '') return null; // short a always has a coda
    return { initial: initial, nucleus: nucleus, coda: coda, final: nucleus + coda, tone: tone, syllabic: false, checked: /^[ptk]$/.test(coda) };
  }

  function yaleBody(p) {
    var ini = { z: 'j', c: 'ch', j: 'y' }[p.initial] || p.initial;
    var nuc = { aa: p.coda === '' ? 'a' : 'aa', eo: 'eu', oe: 'eu' }[p.nucleus] || p.nucleus;
    if (ini === 'y' && nuc === 'yu') ini = '';
    return { ini: ini, nuc: nuc };
  }
  var YUE_YALE_MARK = { 1: '\u0304', 2: '\u0301', 3: '', 4: '\u0300', 5: '\u0301', 6: '' };
  var YUE_IPA_INIT = { b: 'p', p: 'p\u02b0', m: 'm', f: 'f', d: 't', t: 't\u02b0', n: 'n', l: 'l', g: 'k', k: 'k\u02b0', ng: '\u014b', h: 'h', gw: 'k\u02b7', kw: 'k\u02b7\u02b0',
    w: 'w', z: 'ts', c: 'ts\u02b0', s: 's', j: 'j' };
  var YUE_IPA_NUC = { aa: 'a\u02d0', a: '\u0250', e: '\u025b\u02d0', i: 'i\u02d0', o: '\u0254\u02d0', u: 'u\u02d0', oe: '\u0153\u02d0', eo: '\u0275', yu: 'y\u02d0' };
  var YUE_CHAO = { 1: '\u02e5', 2: '\u02e7\u02e5', 3: '\u02e7', 4: '\u02e8\u02e9', 5: '\u02e9\u02e7', 6: '\u02e8' };
  var LAU = { aa: 'a', am: 'um', an: 'un', ap: 'up', at: 'ut', o: 'oh', ou: 'o', u: 'oo', ui: 'ooi', un: 'oon', ut: 'oot', oe: 'euh', oeng: 'eung', oek: 'euk',
    eoi: 'ui', eon: 'un', eot: 'ut', yu: 'ue', yun: 'uen', yut: 'uet' };

  var YUE = {
    jyutping: function (p) { return (p.syllabic ? p.final : p.initial + p.final) + p.tone; },
    yaleNum: function (p) {
      if (p.syllabic) return p.final + p.tone;
      var b = yaleBody(p);
      return b.ini + b.nuc + p.coda + p.tone;
    },
    yale: function (p) {
      var mark = YUE_YALE_MARK[p.tone], low = p.tone >= 4;
      if (p.syllabic) {
        var head = p.final.charAt(0);
        return nfc(head + mark + p.final.slice(1) + (low ? 'h' : ''));
      }
      var b = yaleBody(p);
      var vowelCoda = p.coda === 'i' || p.coda === 'u';
      var vowels = b.nuc + (vowelCoda ? p.coda : '');
      var cons = vowelCoda ? '' : p.coda;
      var vi = vowels.search(/[aeiou]/);
      if (b.nuc === 'yu') vi = vowels.indexOf('u');
      var marked = vowels.slice(0, vi + 1) + mark + vowels.slice(vi + 1);
      return nfc(b.ini + marked + (low ? 'h' : '') + cons);
    },
    cantonesePinyin: function (p) {
      var t = p.tone;
      if (p.checked) t = { 1: 7, 3: 8, 6: 9 }[p.tone] || p.tone;
      if (p.syllabic) return p.final + t;
      var ini = { z: 'dz', c: 'ts' }[p.initial] || p.initial;
      var fin = p.final.replace(/^eo/, 'oe').replace(/^yu/, 'y');
      if (fin === 'oei') fin = 'oey';
      return ini + fin + t;
    },
    sidneyLau: function (p) {
      if (p.syllabic) return p.final + sup(p.tone);
      var ini = { z: 'j', c: 'ch', j: 'y' }[p.initial] || p.initial;
      var fin = LAU[p.final] || p.final;
      if (ini === 'y' && fin.charAt(0) === 'u' && p.nucleus === 'yu') { /* yue, yuen */ }
      return ini + fin + sup(p.tone);
    },
    ipa: function (p) {
      if (p.syllabic) return (p.final === 'm' ? 'm\u0329' : '\u014b\u030d') + YUE_CHAO[p.tone];
      var nuc = YUE_IPA_NUC[p.nucleus];
      var f = p.final;
      if (f === 'ing') nuc = '\u026a'; else if (f === 'ik') nuc = '\u026a'; else if (f === 'ung' || f === 'uk') nuc = '\u028a';
      else if (f === 'ei') nuc = 'e'; else if (f === 'ou') nuc = 'o';
      var coda = { '': '', i: 'i\u032f', u: 'u\u032f', m: 'm', n: 'n', ng: '\u014b', p: 'p\u031a', t: 't\u031a', k: 'k\u031a' }[p.coda];
      if (p.coda === 'i' && (p.nucleus === 'o' || p.nucleus === 'u' || p.nucleus === 'eo')) coda = 'y\u032f';
      return (p.initial ? YUE_IPA_INIT[p.initial] : '') + nuc + coda + YUE_CHAO[p.tone];
    }
  };

  // ---------------------------------------------------------------- Public API
  var SYSTEMS = {
    cmn: [
      { id: 'pinyin', name: 'Hanyu Pinyin', short: 'Pinyin', note: 'The international standard (mainland China, textbooks, phone keyboards).', top: true },
      { id: 'zhuyin', name: 'Zhuyin (Bopomofo)', short: 'Zhuyin', note: 'Phonetic symbols used in Taiwan schools and Taiwanese phone keyboards.', top: true },
      { id: 'wadeGiles', name: 'Wade\u2013Giles', short: 'Wade\u2013Giles', note: 'Older English-language system behind names like Peking, Tsingtao and Kuomintang.', top: true },
      { id: 'pinyinNum', name: 'Pinyin with tone numbers', short: 'Pinyin 1\u20135', note: 'Pinyin with digits instead of marks; what you type in many dictionaries.' },
      { id: 'yale', name: 'Yale (Mandarin)', short: 'Yale', note: 'Mid-20th-century US teaching romanization.' },
      { id: 'tongyong', name: 'Tongyong Pinyin', short: 'Tongyong', note: 'Taiwan\u2019s official system 2002\u20132008; still on some street signs.' },
      { id: 'ipa', name: 'IPA', short: 'IPA', note: 'International Phonetic Alphabet with Chao tone letters.' }
    ],
    yue: [
      { id: 'jyutping', name: 'Jyutping (\u7cb5\u62fc)', short: 'Jyutping', note: 'The Linguistic Society of Hong Kong standard; used by most modern dictionaries and keyboards.', top: true },
      { id: 'yale', name: 'Yale', short: 'Yale', note: 'Classic textbook system; tone marks plus a silent h for the low tones.', top: true },
      { id: 'cantonesePinyin', name: 'Cantonese Pinyin (\u6559\u9662\u5f0f)', short: 'Canto Pinyin', note: 'Hong Kong Education Bureau system; checked tones written 7, 8, 9.', top: true },
      { id: 'sidneyLau', name: 'Sidney Lau', short: 'Sidney Lau', note: 'Yale-based system from the Hong Kong government course books.' },
      { id: 'yaleNum', name: 'Yale with tone numbers', short: 'Yale 1\u20136', note: 'Yale spelling with digits.' },
      { id: 'ipa', name: 'IPA', short: 'IPA', note: 'International Phonetic Alphabet with Chao tone letters.' }
    ]
  };
  var TONES = {
    cmn: { 1: { name: 'first tone', contour: [5, 5], chao: '55', hint: 'high and flat' }, 2: { name: 'second tone', contour: [3, 5], chao: '35', hint: 'rising, like a question' },
      3: { name: 'third tone', contour: [2, 1, 4], chao: '214', hint: 'low dip (often just low before another syllable)' }, 4: { name: 'fourth tone', contour: [5, 1], chao: '51', hint: 'sharp fall' },
      5: { name: 'neutral tone', contour: [3], chao: '\u2013', hint: 'short and light' } },
    yue: { 1: { name: 'tone 1', contour: [5, 5], chao: '55', hint: 'high flat' }, 2: { name: 'tone 2', contour: [3, 5], chao: '35', hint: 'mid rising' },
      3: { name: 'tone 3', contour: [3, 3], chao: '33', hint: 'mid flat' }, 4: { name: 'tone 4', contour: [2, 1], chao: '21', hint: 'low falling' },
      5: { name: 'tone 5', contour: [1, 3], chao: '23', hint: 'low rising' }, 6: { name: 'tone 6', contour: [2, 2], chao: '22', hint: 'low flat' } }
  };

  function parse(lang, syl) { return lang === 'cmn' ? parsePinyin(syl) : parseJyutping(syl); }
  /** Convert one syllable (numbered pinyin or jyutping) to a system. Returns null if the syllable is invalid. */
  function convert(lang, syl, system) {
    var p = parse(lang, syl);
    if (!p) return null;
    var table = lang === 'cmn' ? CMN : YUE;
    var fn = table[system];
    if (!fn) return null;
    return fn(p);
  }
  function toneOf(lang, syl) { var p = parse(lang, syl); return p ? p.tone : null; }

  // Isolated initials and finals per system, so a guide can chart the symbols themselves (Mandarin keys are Pinyin units).
  function identity(list) { var o = {}; list.forEach(function (k) { o[k] = k; }); return o; }
  var PARTS = {
    cmn: {
      pinyin: { initial: identity(CMN_INITIALS), final: (function () { var o = identity(CMN_FINALS); o['-ir'] = 'i'; o['-iz'] = 'i'; return o; })() },
      zhuyin: { initial: ZY_INIT, final: ZY_FIN },
      wadeGiles: { initial: WG_INIT, final: WG_FIN },
      yale: { initial: YALE_INIT, final: YALE_FIN },
      tongyong: { initial: TY_INIT, final: TY_FIN },
      ipa: { initial: IPA_CMN_INIT, final: IPA_CMN_FIN }
    },
    yue: {
      jyutping: { initial: identity(YUE_INITIALS) },
      yale: { initial: { z: 'j', c: 'ch', j: 'y' } },
      cantonesePinyin: { initial: { z: 'dz', c: 'ts' } },
      sidneyLau: { initial: { z: 'j', c: 'ch', j: 'y' } },
      ipa: { initial: YUE_IPA_INIT, nucleus: YUE_IPA_NUC }
    }
  };

  var api = { SYSTEMS: SYSTEMS, PARTS: PARTS, TONES: TONES, parsePinyin: parsePinyin, parseJyutping: parseJyutping, parse: parse, convert: convert, toneOf: toneOf, placeMark: placeMark,
    defaults: function (lang) { return SYSTEMS[lang].filter(function (s) { return s.top; }).map(function (s) { return s.id; }); } };
  global.Romanize = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
