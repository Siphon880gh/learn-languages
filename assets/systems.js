/**
 * System guides: turns assets/systems-data.js plus the Romanize engine into everything the guide modal shows
 * (symbol charts, tone rows, comparison tables, a mini quiz, the ChatGPT prompt). ES5, no DOM.
 * Browser: window.SystemGuides. Node: module.exports.
 */
(function (global) {
  'use strict';
  var R = global.Romanize || (typeof require === 'function' ? require('./romanize.js') : null);
  var D = global.SystemData || (typeof require === 'function' ? require('./systems-data.js') : null);
  var Chat = global.ChatGPT || (typeof require === 'function' ? require('./chatgpt.js') : null);

  var LANG_NAME = { cmn: 'Mandarin', yue: 'Cantonese' };
  var BASE = { cmn: { id: 'pinyin', label: 'Pinyin' }, yue: { id: 'jyutping', label: 'Jyutping' } };

  function keyFor(lang, id) { return lang + ':' + id; }
  function parseKey(key) {
    var m = /^(cmn|yue):([A-Za-z]+)$/.exec(String(key || ''));
    if (!m) return null;
    return systemOf(m[1], m[2]) ? { lang: m[1], id: m[2] } : null;
  }
  function systemOf(lang, id) {
    var list = R.SYSTEMS[lang] || [];
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }
  /** Every guide key, Mandarin systems then Cantonese, in the order the Romanization page lists them. */
  function keys() {
    var out = [];
    ['cmn', 'yue'].forEach(function (l) { R.SYSTEMS[l].forEach(function (s) { out.push(keyFor(l, s.id)); }); });
    return out;
  }

  function spell(lang, syl, id) { return R.convert(lang, syl, id) || ''; }
  function stripTone(syl) { return String(syl).replace(/[0-9]$/, ''); }

  /* ---------------------------------------------------------------- charts */
  function partsFor(lang, id) {
    var P = R.PARTS[lang] || {};
    if (lang === 'cmn' && id === 'pinyinNum') return P.pinyin;
    if (lang === 'yue' && id === 'yaleNum') return P.yale;
    return P[id] || null;
  }
  function rowsFor(lang, id, inventory, kind) {
    var parts = partsFor(lang, id), map = parts && parts[kind] ? parts[kind] : null;
    return inventory.map(function (r) {
      var sym = null;
      if (map) {
        sym = Object.prototype.hasOwnProperty.call(map, r[0]) ? map[r[0]] : (lang === 'yue' ? r[0] : null);
      }
      return { unit: r[0], sym: sym, hint: r[1], key: r[2], char: r[3], spelling: spell(lang, r[2], id) };
    });
  }
  function showsSymbols(rows) {
    // The buzzed vowels (-ir, -iz) are always written "i" in Pinyin, so they do not count as a different symbol set.
    return rows.some(function (r) { return r.unit.charAt(0) !== '-' && r.sym !== null && r.sym !== r.unit; });
  }
  /** {baseLabel, initials:[row], finals:[row], symbols:bool} where row = {unit, sym, hint, key, char, spelling}. */
  function chart(key) {
    var k = parseKey(key); if (!k) return null;
    var inv = k.lang === 'cmn' ? { i: D.CMN_INITIALS, f: D.CMN_FINALS } : { i: D.YUE_INITIALS, f: D.YUE_FINALS };
    var initials = rowsFor(k.lang, k.id, inv.i, 'initial');
    var finals = rowsFor(k.lang, k.id, inv.f, 'final');
    return { baseLabel: BASE[k.lang].label, initials: initials, finals: finals, symbols: showsSymbols(initials) || showsSymbols(finals) };
  }

  /** Each tone with its spelling in this system, the contour numbers, and an example character. */
  function toneRows(key) {
    var k = parseKey(key); if (!k) return [];
    return D.TONE_ROWS[k.lang].map(function (r) {
      var t = R.toneOf(k.lang, r[1]), info = R.TONES[k.lang][t] || { name: '', hint: '', chao: '' };
      return { tone: t, name: info.name, hint: info.hint, chao: info.chao, key: r[1], char: r[0], spelling: spell(k.lang, r[1], k.id), checked: /[ptk]\d$/.test(r[1]) };
    });
  }

  /** The same syllables in every system of one language: {systems:[{id,short}], rows:[{char,key,cells:{id:spelling}}]}. */
  function compare(lang) {
    var systems = R.SYSTEMS[lang].map(function (s) { return { id: s.id, short: s.short, name: s.name }; });
    return {
      systems: systems,
      rows: D.COMPARE[lang].map(function (r) {
        var cells = {};
        systems.forEach(function (s) { cells[s.id] = spell(lang, r[1], s.id); });
        return { char: r[0], key: r[1], cells: cells };
      })
    };
  }

  /* ---------------------------------------------------------------- guide */
  function guide(key) {
    var k = parseKey(key); if (!k) return null;
    var g = D.GUIDES[key]; if (!g) return null;
    var sys = systemOf(k.lang, k.id);
    return {
      key: key, lang: k.lang, id: k.id, langName: LANG_NAME[k.lang], name: sys.name, short: sys.short, note: sys.note,
      base: BASE[k.lang].label, isBase: BASE[k.lang].id === k.id,
      tagline: g.tagline, facts: g.facts, about: g.about, symbolsIntro: g.symbolsIntro, tonesIntro: g.tonesIntro, tonesNotes: g.tonesNotes,
      tips: g.tips, compare: g.compare, watch: g.watch
    };
  }
  function samples(key, n) {
    var k = parseKey(key); if (!k) return [];
    return D.WORDS[k.lang].slice(0, n || 4).map(function (w) { return { char: w[0], spelling: spell(k.lang, w[1], k.id) }; });
  }
  function prompt(key) {
    var g = guide(key); if (!g) return '';
    return Chat.systemPrompt({ lang: g.lang, name: g.name, short: g.short, base: g.isBase ? 'the other systems' : g.base, samples: samples(key, 5) });
  }

  /* ---------------------------------------------------------------- mini quiz */
  function shuffle(arr, rnd) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function toneChoices(lang, checked) {
    var all = Object.keys(R.TONES[lang]).map(Number);
    if (lang === 'yue' && checked) return [1, 3, 6];
    if (lang === 'cmn') return all; // 1-5
    return all;
  }
  function toneLabel(lang, t) {
    var info = R.TONES[lang][t];
    return info ? info.name + ' (' + info.hint + ')' : 'tone ' + t;
  }
  function spellQuestion(k, w, words, rnd) {
    var correct = spell(k.lang, w[1], k.id);
    var base = stripTone(w[1]), checked = /[ptk]\d$/.test(w[1]);
    var seen = {}; seen[correct] = true;
    var wrong = [];
    shuffle(toneChoices(k.lang, checked), rnd).forEach(function (t) {
      if (wrong.length >= 2) return;
      var s = spell(k.lang, base + t, k.id);
      if (s && !seen[s] && R.parse(k.lang, base + t)) { seen[s] = true; wrong.push(s); }
    });
    shuffle(words, rnd).forEach(function (o) {
      if (wrong.length >= 3) return;
      var s = spell(k.lang, o[1], k.id);
      if (s && !seen[s]) { seen[s] = true; wrong.push(s); }
    });
    var options = shuffle([correct].concat(wrong), rnd);
    return {
      kind: 'spell', char: w[0], audio: { lang: k.lang, text: w[0] },
      ask: 'Which spelling is ' + w[0] + ' (' + w[2] + ')?', options: options, answer: options.indexOf(correct),
      explain: w[0] + ' is written \u201c' + correct + '\u201d.'
    };
  }
  function toneQuestion(k, w, rnd) {
    var spelled = spell(k.lang, w[1], k.id), t = R.toneOf(k.lang, w[1]);
    var checked = /[ptk]\d$/.test(w[1]);
    var pool = toneChoices(k.lang, checked).filter(function (x) { return x !== t; });
    var picks = shuffle(pool, rnd).slice(0, 3);
    var options = shuffle([t].concat(picks), rnd).map(function (x) { return { tone: x, label: toneLabel(k.lang, x) }; });
    var idx = 0; options.forEach(function (o, i) { if (o.tone === t) idx = i; });
    return {
      kind: 'tone', char: w[0], audio: { lang: k.lang, text: w[0] },
      ask: 'Which tone does \u201c' + spelled + '\u201d show?', options: options.map(function (o) { return o.label; }), answer: idx,
      explain: '\u201c' + spelled + '\u201d is ' + toneLabel(k.lang, t) + '.'
    };
  }
  /** Three words taken apart: initial + final + tone in the base system, then how this system writes it. */
  function walkthrough(key) {
    var k = parseKey(key); if (!k) return [];
    return D.WORDS[k.lang].slice(0, 3).map(function (w) {
      var p = R.parse(k.lang, w[1]), t = R.toneOf(k.lang, w[1]), info = R.TONES[k.lang][t] || { name: 'tone ' + t, hint: '' };
      var parts = [];
      if (p.initial) parts.push(p.initial); else parts.push('(no initial)');
      parts.push(p.final);
      return { char: w[0], gloss: w[2], key: w[1], parts: parts.join(' + ') + ' + ' + info.name + ' (' + info.hint + ')', spelling: spell(k.lang, w[1], k.id) };
    });
  }

  /** n questions (default 5): spelling and tone questions interleaved. rnd() returns [0,1) (injectable for tests). */
  function buildQuiz(key, n, rnd) {
    var k = parseKey(key); if (!k) return null;
    rnd = rnd || Math.random; n = n || 5;
    var words = D.WORDS[k.lang];
    var order = shuffle(words, rnd), qs = [];
    for (var i = 0; i < n && i < order.length; i++) {
      qs.push(i % 2 === 1 ? toneQuestion(k, order[i], rnd) : spellQuestion(k, order[i], words, rnd));
    }
    return { key: key, questions: qs };
  }
  function gradeQuiz(quiz, picks) {
    var score = 0, answered = 0;
    var per = quiz.questions.map(function (q, i) {
      var p = picks[i];
      if (p === null || p === undefined) return null;
      answered++;
      var ok = p === q.answer; if (ok) score++;
      return ok;
    });
    var total = quiz.questions.length;
    return { score: score, total: total, answered: answered, per: per, passed: total > 0 && score / total >= 0.6 };
  }

  var api = { LANG_NAME: LANG_NAME, keys: keys, keyFor: keyFor, parseKey: parseKey, systemOf: systemOf, guide: guide, chart: chart, toneRows: toneRows,
    compare: compare, walkthrough: walkthrough, samples: samples, prompt: prompt, buildQuiz: buildQuiz, gradeQuiz: gradeQuiz };
  global.SystemGuides = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
