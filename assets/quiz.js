/* Quick checks: pure question builders, shared by the browser (window.Quiz) and Node tests. ES5.
 * Question ids are stable so a missed question can come back for spaced review (1, 3, 7 days):
 *   meaning:<phraseId>:<lang>     read the phrase, pick the English
 *   rom:<phraseId>:<lang>         read the English and characters, pick the romanization
 *   tone:<phraseId>:<lang>:<i>    pick the tone of the i-th character in the phrase */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Quiz = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var TYPES = ['meaning', 'rom', 'tone'];
  var PASS = 0.75;

  function shuffle(list, rnd) {
    var a = list.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function hanIndexes(side) {
    var out = [];
    side.tokens.forEach(function (t, i) { if (t.t) out.push(i); });
    return out;
  }
  /** Pick `n` distinct items from `pool` (excluding `not`) whose key differs from the answer's. */
  function distractors(pool, answerKey, keyOf, n, rnd) {
    var seen = {}; seen[answerKey] = true;
    var out = [];
    shuffle(pool, rnd).forEach(function (p) {
      if (out.length >= n) return;
      var k = keyOf(p);
      if (!k || seen[k]) return;
      seen[k] = true; out.push(k);
    });
    return out;
  }

  /**
   * Build one question from its id.
   * env: { phrase(id) -> phrase, pool: [phrase] (same scenario, for distractors), R: Romanize, system(lang) -> system id, rnd }
   */
  function fromId(qid, env) {
    var parts = String(qid).split(':');
    var type = parts[0], pid = parts[1], lang = parts[2];
    var p = env.phrase(pid);
    if (!p || TYPES.indexOf(type) < 0 || (lang !== 'yue' && lang !== 'cmn')) return null;
    var R = env.R, rnd = env.rnd || Math.random, sys = env.system(lang);
    function line(ph) { return ph[lang].rom.map(function (s) { return R.convert(lang, s, sys) || s; }).join(' '); }
    var q = { id: qid, type: type, lang: lang, phraseId: pid, phrase: p };
    if (type === 'meaning') {
      q.ask = 'What does this mean?';
      q.answer = p.en;
      q.options = shuffle([p.en].concat(distractors(env.pool, p.en, function (x) { return x.id === pid ? null : x.en; }, 3, rnd)), rnd);
      return q.options.length >= 2 ? q : null;
    }
    if (type === 'rom') {
      q.ask = 'Which romanization matches?';
      q.answer = line(p);
      q.options = shuffle([q.answer].concat(distractors(env.pool, q.answer, function (x) { return x.id === pid ? null : line(x); }, 3, rnd)), rnd);
      return q.options.length >= 2 ? q : null;
    }
    // tone
    var idxs = hanIndexes(p[lang]);
    var i = parts.length > 3 ? parseInt(parts[3], 10) : idxs[0];
    var tok = p[lang].tokens[i];
    if (!tok || !tok.t) return null;
    var tone = R.toneOf(lang, tok.r);
    var parsed = R.parse(lang, tok.r);
    var checked = lang === 'yue' && /[ptk]$/.test(tok.r.replace(/\d$/, ''));
    q.ask = 'Which tone is this character?';
    q.index = i;
    q.token = tok;
    q.bare = tok.r.replace(/\d$/, '');
    q.answer = String(tone);
    q.options = (lang === 'cmn' ? ['1', '2', '3', '4', '5'] : checked ? ['1', '3', '6'] : ['1', '2', '3', '4', '5', '6']);
    q.parsed = parsed;
    return q;
  }

  /** Every question id a phrase can produce (one tone question per character position). */
  function idsFor(p, langs) {
    var out = [];
    (langs && langs.length ? langs : ['yue', 'cmn']).forEach(function (lang) {
      out.push('meaning:' + p.id + ':' + lang);
      out.push('rom:' + p.id + ':' + lang);
      hanIndexes(p[lang]).forEach(function (i) { out.push('tone:' + p.id + ':' + lang + ':' + i); });
    });
    return out;
  }

  /**
   * A quick check of `n` questions for a scenario: prefer phrases you have practiced, then the first phrases in order.
   * Mixes types and alternates the studied languages (env.langs, default Cantonese and Mandarin) so each gets equal weight.
   */
  function build(scenarioPhrases, practiced, n, env) {
    var rnd = env.rnd || Math.random;
    n = n || 8;
    var done = scenarioPhrases.filter(function (p) { return practiced[p.id]; });
    var rest = scenarioPhrases.filter(function (p) { return !practiced[p.id]; });
    var chosen = shuffle(done, rnd).concat(rest).slice(0, n);
    while (chosen.length < n && scenarioPhrases.length) chosen.push(scenarioPhrases[chosen.length % scenarioPhrases.length]);
    var out = [];
    var langs = env.langs && env.langs.length ? env.langs : ['yue', 'cmn'];
    chosen.forEach(function (p, k) {
      var lang = langs[k % langs.length];
      var type = TYPES[k % 3];
      var id;
      if (type === 'tone') {
        var idxs = hanIndexes(p[lang]);
        id = 'tone:' + p.id + ':' + lang + ':' + idxs[Math.floor(rnd() * idxs.length)];
      } else id = type + ':' + p.id + ':' + lang;
      var q = fromId(id, env);
      if (q) out.push(q);
    });
    return shuffle(out, rnd);
  }

  function grade(q, choice) { return String(choice) === String(q.answer); }
  function passed(correct, total) { return total > 0 && correct / total >= PASS; }

  return { TYPES: TYPES, PASS: PASS, fromId: fromId, idsFor: idsFor, build: build, grade: grade, passed: passed, shuffle: shuffle };
});
