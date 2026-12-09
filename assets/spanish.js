/* Spanish pronunciation engine: syllables, stress (and why), respelling (po·DRÍ·a) and IPA for Latin America or Spain.
 * Rule-based, no dictionary. ES5, UMD: window.Spanish in the browser, module.exports in Node tests (tests/spanish.test.js). */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Spanish = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var ACUTE = 'áéíóú';
  var VOWELS = 'aeiouáéíóúü';
  var STRONG = 'aeoáéíóú'; // accented i/u act as strong vowels: they break a diphthong (dí·a)
  var BASE = { 'á': 'a', 'é': 'e', 'í': 'i', 'ó': 'o', 'ú': 'u', 'ü': 'u' };
  var ONSETS = ['pl', 'pr', 'bl', 'br', 'fl', 'fr', 'cl', 'cr', 'gl', 'gr', 'tr', 'dr', 'kl', 'kr', 'tl'];
  var WORD_RE = /[A-Za-zÀ-ÖØ-öø-ÿ]+/g;
  var ALLOWED = /^[a-zA-ZáéíóúüñÁÉÍÓÚÜÑ]$/;
  var X_AS_J = { 'méxico': 1, 'mexico': 1, 'mexicano': 1, 'mexicana': 1, 'mexicanos': 1, 'mexicanas': 1, 'texas': 1, 'oaxaca': 1 };

  function isVowel(ch) { return !!ch && VOWELS.indexOf(ch) >= 0; }

  /* Letter units: digraphs ch, ll, rr, qu/gu before e/i (silent u) are one consonant; y is a vowel unless a vowel follows. */
  function units(word) {
    var lo = word.toLowerCase(), out = [], i = 0;
    while (i < lo.length) {
      var c = lo[i], n = lo[i + 1] || '', n2 = lo[i + 2] || '';
      if ((c === 'c' && n === 'h') || (c === 'l' && n === 'l') || (c === 'r' && n === 'r')) { out.push({ k: c + n, v: false, s: i, e: i + 2 }); i += 2; continue; }
      if ((c === 'q' || c === 'g') && n === 'u' && 'eéií'.indexOf(n2) >= 0) { out.push({ k: c + 'u', v: false, s: i, e: i + 2 }); i += 2; continue; }
      if (c === 'y') {
        var vowelNext = isVowel(n);
        out.push({ k: 'y', v: !vowelNext, s: i, e: i + 1 });
        i++; continue;
      }
      out.push({ k: c, v: isVowel(c), s: i, e: i + 1 });
      i++;
    }
    return out;
  }
  function strong(u) { return u.v && STRONG.indexOf(u.k) >= 0; }

  /* Split units into syllables; returns arrays of units. */
  function unitSyllables(us) {
    // nuclei: runs of vowels, split where two strong vowels meet (hiatus)
    var nuclei = [], cur = null;
    us.forEach(function (u, i) {
      if (!u.v) { cur = null; return; }
      if (cur && !(strong(us[i - 1]) && strong(u))) cur.push(i);
      else { cur = [i]; nuclei.push(cur); }
    });
    if (!nuclei.length) return [us];
    var cuts = []; // index in us where each syllable after the first starts
    for (var k = 1; k < nuclei.length; k++) {
      var a = nuclei[k - 1][nuclei[k - 1].length - 1], b = nuclei[k][0];
      var cons = b - a - 1, start;
      if (cons <= 0) start = b;
      else if (cons === 1) start = a + 1;
      else if (cons === 2) start = ONSETS.indexOf(us[a + 1].k + us[a + 2].k) >= 0 ? a + 1 : a + 2;
      else if (cons === 3) start = ONSETS.indexOf(us[a + 2].k + us[a + 3].k) >= 0 ? a + 2 : a + 3;
      else start = a + 3;
      cuts.push(start);
    }
    var out = [], from = 0;
    cuts.forEach(function (c) { out.push(us.slice(from, c)); from = c; });
    out.push(us.slice(from));
    return out;
  }

  function syllabify(word) {
    var w = String(word || '');
    return unitSyllables(units(w)).map(function (sy) { return w.slice(sy[0].s, sy[sy.length - 1].e); });
  }

  /* Which syllable carries the stress, and why: a written accent, the default rules, or a single syllable. */
  function stress(word) {
    var syl = syllabify(word);
    if (syl.length <= 1) return { index: 0, reason: 'single' };
    for (var i = 0; i < syl.length; i++) {
      var lo = syl[i].toLowerCase();
      for (var j = 0; j < lo.length; j++) if (ACUTE.indexOf(lo[j]) >= 0) return { index: i, reason: 'accent' };
    }
    var last = String(word).toLowerCase().slice(-1);
    if ('aeiouns'.indexOf(last) >= 0) return { index: syl.length - 2, reason: 'vowel-n-s' };
    return { index: syl.length - 1, reason: 'consonant' };
  }

  function respell(word) {
    var syl = syllabify(word).map(function (s) { return s.toLowerCase(); });
    if (syl.length > 1) { var st = stress(word).index; syl[st] = syl[st].toUpperCase(); }
    return syl.join('·');
  }

  /* Words with syllables and stress, punctuation (and spaces, digits) as separate tokens marked p. */
  function tokens(text) {
    var s = String(text || ''), out = [], last = 0, m;
    WORD_RE.lastIndex = 0;
    while ((m = WORD_RE.exec(s))) {
      if (m.index > last) out.push({ t: s.slice(last, m.index), p: true });
      var st = stress(m[0]);
      out.push({ t: m[0], syl: syllabify(m[0]), stress: st.index, reason: st.reason });
      last = m.index + m[0].length;
    }
    if (last < s.length) out.push({ t: s.slice(last), p: true });
    return out;
  }

  function respellText(text) {
    return tokens(text).map(function (t) { return t.p ? t.t : respell(t.t); }).join('');
  }

  /* ---------- IPA ---------- */
  var FRONT = 'eéií';
  // consonant sound of a unit, before context rules: used for lookahead (nasal assimilation)
  function soundClass(u, next) {
    if (!u) return '';
    var k = u.k;
    if (k === 'b' || k === 'v' || k === 'p' || k === 'm') return 'labial';
    if (k === 'qu' || k === 'k' || k === 'gu' || k === 'j') return 'velar';
    if (k === 'c') return next && FRONT.indexOf(next.k) >= 0 ? '' : 'velar';
    if (k === 'g') return 'velar';
    return '';
  }

  /* One word's IPA syllables. ctx: { prev: last sound ('' = after a pause), next: first unit of the next word or null } */
  function wordIpa(word, variety, ctx) {
    var us = units(word), sylls = unitSyllables(us), lo = word.toLowerCase();
    var spain = variety === 'spain';
    var prev = ctx.prev;
    var out = [];
    var firstReal = true;
    sylls.forEach(function (sy, si) {
      // glides: the peak is the first strong vowel, else the last weak vowel that is not y
      var vs = sy.filter(function (u) { return u.v; });
      var peak = null;
      vs.forEach(function (u) { if (!peak && strong(u)) peak = u; });
      if (!peak) { var cand = vs.filter(function (u) { return u.k !== 'y'; }); peak = cand[cand.length - 1] || vs[vs.length - 1]; }
      var seenPeak = false, phones = '';
      sy.forEach(function (u) {
        var ui = us.indexOf(u), nx = us[ui + 1] || null, nextU = nx || ctx.next;
        var p = '';
        if (u.v) {
          var b = BASE[u.k] || (u.k === 'y' ? 'i' : u.k);
          if (u === peak) { p = b; seenPeak = true; }
          else if (!seenPeak && (b === 'i' || b === 'u')) p = b === 'i' ? 'j' : 'w';
          else if (seenPeak && (b === 'i' || b === 'u')) p = b + '̯';
          else p = b;
        } else {
          var k = u.k;
          var afterNasal = /[mnŋ]$/.test(prev), stop = prev === '' || afterNasal;
          if (k === 'b' || k === 'v') p = stop ? 'b' : 'β';
          else if (k === 'd') p = stop || /l$/.test(prev) ? 'd' : 'ð';
          else if (k === 'g') p = nx && FRONT.indexOf(nx.k) >= 0 ? 'x' : (stop ? 'ɡ' : 'ɣ');
          else if (k === 'gu') p = stop ? 'ɡ' : 'ɣ';
          else if (k === 'c') p = nx && FRONT.indexOf(nx.k) >= 0 ? (spain ? 'θ' : 's') : 'k';
          else if (k === 'z') p = spain ? 'θ' : 's';
          else if (k === 'qu' || k === 'k') p = 'k';
          else if (k === 'ch') p = 'tʃ';
          else if (k === 'll' || k === 'y') p = 'ʝ';
          else if (k === 'ñ') p = 'ɲ';
          else if (k === 'j') p = 'x';
          else if (k === 'h') p = '';
          else if (k === 'rr') p = 'r';
          else if (k === 'r') p = firstReal || /[nls]$/.test(prev) ? 'r' : 'ɾ';
          else if (k === 'x') p = X_AS_J[lo] ? 'x' : 'ks';
          else if (k === 'n') {
            var cls = soundClass(nextU, nextU === nx ? us[ui + 2] : null);
            p = cls === 'labial' ? 'm' : cls === 'velar' ? 'ŋ' : 'n';
          } else p = k;
        }
        if (p) { phones += p; prev = p; firstReal = false; }
      });
      out.push(phones);
    });
    // x between vowels: [k] closes the syllable before, [s] opens the next (ta·xi -> tak.si)
    for (var i = 1; i < out.length; i++) {
      if (out[i].indexOf('ks') === 0 && /[aeiou]$/.test(out[i - 1])) { out[i - 1] += 'k'; out[i] = out[i].slice(1); }
    }
    var st = stress(word).index;
    var text = out.length > 1 ? out.map(function (s, i) { return (i === st ? 'ˈ' : (i > 0 ? '.' : '')) + s; }).join('') : out.join('');
    return { text: text, last: prev };
  }

  function ipa(word, variety) {
    return wordIpa(String(word || ''), variety || 'latam', { prev: '', next: null }).text;
  }

  /* A whole line: sounds link across words (b/d/g soften after a vowel, n assimilates); punctuation is a pause. */
  function ipaText(text, variety) {
    var toks = tokens(text), out = [], prev = '';
    for (var i = 0; i < toks.length; i++) {
      var t = toks[i];
      if (t.p) { if (/[^\s]/.test(t.t)) prev = ''; continue; }
      var next = null;
      if (toks[i + 1] && toks[i + 1].p && !/[^\s]/.test(toks[i + 1].t) && toks[i + 2] && !toks[i + 2].p) {
        var nu = units(toks[i + 2].t);
        next = nu[0] && nu[0].k === 'h' ? nu[1] || null : nu[0] || null;
      }
      var r = wordIpa(t.t, variety || 'latam', { prev: prev, next: next });
      out.push(r.text);
      prev = r.last;
    }
    return out.join(' ');
  }

  /* Letters the engine does not know (anything but Spanish letters): reported so the content build can flag them. */
  function unknownLetters(text) {
    var seen = {}, out = [];
    String(text || '').replace(WORD_RE, function (w) {
      for (var i = 0; i < w.length; i++) if (!ALLOWED.test(w[i]) && !seen[w[i]]) { seen[w[i]] = 1; out.push(w[i]); }
      return w;
    });
    return out;
  }

  return { syllabify: syllabify, stress: stress, respell: respell, respellText: respellText, tokens: tokens,
    ipa: ipa, ipaText: ipaText, unknownLetters: unknownLetters };
});
