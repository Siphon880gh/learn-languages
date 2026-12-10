/* Quick checks: pure question builders, shared by the browser (window.Quiz) and Node tests. ES5.
 * Question ids are stable so a missed question can come back for spaced review (1, 3, 7 days):
 *   meaning:<phraseId>:<lang>     read the phrase, pick the English
 *   rom:<phraseId>:<lang>         read the English and characters, pick the romanization
 *   tone:<phraseId>:<lang>:<i>    pick the tone of the i-th character in the phrase
 * Spanish (lang es, needs env.S = assets/spanish.js):
 *   meaning:<phraseId>:es         read the Spanish, pick the English
 *   stress:<phraseId>:es:<w>      pick the stressed syllable of the w-th word (2+ syllables)
 *   accent:<phraseId>:es:<w>      pick the right spelling of the w-th word (it has a written accent) */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Quiz = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var TYPES = ['meaning', 'rom', 'tone', 'stress', 'accent'];
  var ZH_TYPES = ['meaning', 'rom', 'tone'], ES_TYPES = ['meaning', 'stress', 'accent'];
  var ACUTE = { 'á': 'a', 'é': 'e', 'í': 'i', 'ó': 'o', 'ú': 'u', 'Á': 'A', 'É': 'E', 'Í': 'I', 'Ó': 'O', 'Ú': 'U' };
  var ADD = { a: 'á', e: 'é', i: 'í', o: 'ó', u: 'ú', A: 'Á', E: 'É', I: 'Í', O: 'Ó', U: 'Ú' };

  /* Spanish words of a line, as engine tokens (no punctuation). */
  function esWords(p, S) { return S.tokens(p.es.text).filter(function (t) { return !t.p; }); }
  /* The English for a Spanish line: its own en_es where the Chinese-context English does not fit it. */
  function esEn(p) { return p.en_es || p.en; }
  function hasAccent(w) { return /[áéíóú]/i.test(w); }
  function stripAccent(w) { return w.replace(/[áéíóúÁÉÍÓÚ]/g, function (c) { return ACUTE[c]; }); }
  /* Wrong spellings: no accent, and the accent moved to the main vowel of another syllable. */
  function accentOptions(word, S) {
    var bare = stripAccent(word), out = [bare], syl = S.syllabify(bare), pos = 0;
    syl.forEach(function (sy) {
      var m = /[aeo]/i.exec(sy) || /[iu]/i.exec(sy);
      if (m) {
        var at = pos + m.index, cand = bare.slice(0, at) + ADD[bare[at]] + bare.slice(at + 1);
        if (cand !== word && out.indexOf(cand) < 0) out.push(cand);
      }
      pos += sy.length;
    });
    return out;
  }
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
    if (!p || TYPES.indexOf(type) < 0) return null;
    if (lang === 'es') return fromIdEs(qid, parts, p, env);
    if ((lang !== 'yue' && lang !== 'cmn') || ZH_TYPES.indexOf(type) < 0) return null;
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

  function fromIdEs(qid, parts, p, env) {
    var type = parts[0], pid = parts[1], S = env.S, rnd = env.rnd || Math.random;
    if (!S || !p.es || ES_TYPES.indexOf(type) < 0) return null;
    var q = { id: qid, type: type, lang: 'es', phraseId: pid, phrase: p };
    if (type === 'meaning') {
      q.ask = 'What does this mean?';
      q.answer = esEn(p);
      q.options = shuffle([esEn(p)].concat(distractors(env.pool, esEn(p), function (x) { return x.id === pid ? null : esEn(x); }, 3, rnd)), rnd);
      return q.options.length >= 2 ? q : null;
    }
    var w = parseInt(parts[3], 10), word = esWords(p, S)[w];
    if (!word) return null;
    q.index = w; q.word = word.t; q.syl = word.syl;
    if (type === 'stress') {
      if (word.syl.length < 2) return null;
      q.ask = 'Which syllable is stressed?';
      q.answer = String(word.stress);
      q.reason = word.reason;
      q.options = word.syl.map(function (x, i) { return String(i); });
      return q;
    }
    if (!hasAccent(word.t)) return null;
    q.ask = 'Which spelling is right?';
    q.answer = word.t;
    q.options = shuffle([word.t].concat(accentOptions(word.t, S).slice(0, 3)), rnd);
    return q;
  }

  /** Every question id a phrase can produce (one tone question per character position; Spanish: per word). */
  function idsFor(p, langs, S) {
    var out = [];
    (langs && langs.length ? langs : ['yue', 'cmn']).forEach(function (lang) {
      if (lang === 'es') {
        if (!p.es || !S) return;
        out.push('meaning:' + p.id + ':es');
        esWords(p, S).forEach(function (w, i) {
          if (w.loan) return; // loanwords do not follow Spanish rules
          // a written accent would give the stressed syllable away, so those words get the accent question instead
          if (w.syl.length > 1 && !hasAccent(w.t)) out.push('stress:' + p.id + ':es:' + i);
          if (hasAccent(w.t)) out.push('accent:' + p.id + ':es:' + i);
        });
        return;
      }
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
      var round = Math.floor(k / langs.length);
      var id;
      if (lang === 'es') {
        var ids = idsFor(p, ['es'], env.S);
        var want = ES_TYPES[round % 3];
        var pick = ids.filter(function (x) { return x.indexOf(want + ':') === 0; });
        if (!pick.length) pick = ids.filter(function (x) { return x.indexOf('stress:') === 0; });
        if (!pick.length) pick = ids;
        if (!pick.length) return;
        var qe = fromId(pick[Math.floor(rnd() * pick.length)], env);
        if (qe) out.push(qe);
        return;
      }
      var type = ZH_TYPES[k % 3];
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
