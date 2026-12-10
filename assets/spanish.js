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

  /* Words from other languages that Spanish rules would misread: fixed syllables, stress and IPA (Latin America, Spain). */
  var LOAN = {
    shenzhen: { syl: ['Shen', 'zhen'], stress: 1, ipa: 'ʃenˈdʒen' },
    dumplings: { syl: ['dum', 'plings'], stress: 0, ipa: 'ˈdam.pliŋs' },
    proud: { syl: ['proud'], stress: 0, ipa: 'pɾaud' },
    weng: { syl: ['Weng'], stress: 0, ipa: 'weŋ' },
    wifi: { syl: ['wi', 'fi'], stress: 0, ipa: 'ˈwai.fai', spain: 'ˈwi.fi' },
    erh: { syl: ['erh'], stress: 0, ipa: 'eɾ' }
  };
  function loan(word) { var l = LOAN[String(word || '').toLowerCase()]; return l || null; }
  function caseLike(word, syl) {
    var out = [], pos = 0, w = String(word);
    syl.forEach(function (x) { out.push(w.slice(pos, pos + x.length)); pos += x.length; });
    return out;
  }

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
    if (loan(w)) return caseLike(w, loan(w).syl);
    return unitSyllables(units(w)).map(function (sy) { return w.slice(sy[0].s, sy[sy.length - 1].e); });
  }

  /* Which syllable carries the stress, and why: a written accent, the default rules, or a single syllable. */
  /* A written accent that falls where the rules already put the stress (qué, más, sí, cómo) only tells two words apart:
   * its reason is 'diacritic'. Loanwords have reason 'loan'. */
  // Words whose accent only tells them apart from a twin (qué / que); one-syllable accented words are all of this kind.
  var DIACRITIC = { 'qué': 1, 'cómo': 1, 'dónde': 1, 'adónde': 1, 'cuándo': 1, 'cuánto': 1, 'cuánta': 1, 'cuántos': 1, 'cuántas': 1, 'cuál': 1, 'cuáles': 1, 'quién': 1, 'quiénes': 1 };
  function stress(word) {
    var l = loan(word);
    if (l) return { index: l.stress, reason: 'loan' };
    var syl = syllabify(word);
    for (var i = 0; i < syl.length; i++) {
      var lo = syl[i].toLowerCase();
      for (var j = 0; j < lo.length; j++) if (ACUTE.indexOf(lo[j]) >= 0) {
        var diac = syl.length === 1 || DIACRITIC[String(word).toLowerCase()] === 1;
        // í or ú beside another vowel: the accent breaks what would be a diphthong (dí·as, pa·ís, Po·drí·a)
        // (letter units, so the silent u of qu/gu does not count and a silent h does not separate: a·quí, bú·ho)
        var us = units(String(word)).filter(function (u) { return u.k !== 'h'; }), at = -1;
        us.forEach(function (u, x) { if (at < 0 && (u.k === 'í' || u.k === 'ú')) at = x; });
        var hiatus = at >= 0 && ((us[at - 1] && us[at - 1].v) || (us[at + 1] && us[at + 1].v));
        return { index: i, reason: diac ? 'diacritic' : hiatus ? 'hiatus' : 'accent' };
      }
    }
    if (syl.length <= 1) return { index: 0, reason: 'single' };
    var last = String(word).toLowerCase().slice(-1);
    if ('aeiouns'.indexOf(last) >= 0) return { index: syl.length - 2, reason: 'vowel-n-s' };
    return { index: syl.length - 1, reason: 'consonant' };
  }


  function respell(word) {
    var syl = syllabify(word).map(function (s) { return s.toLowerCase(); });
    if (syl.length > 1) { var st = stress(word).index; syl[st] = syl[st].toUpperCase(); }
    // keep a capital letter at the start (sentence starts, names): Po·DRÍ·a, Shen·ZHEN
    if (/^[A-ZÁÉÍÓÚÜÑ]/.test(String(word))) syl[0] = syl[0].charAt(0).toUpperCase() + syl[0].slice(1);
    return syl.join('·');
  }

  /* Words with syllables and stress, punctuation (and spaces, digits) as separate tokens marked p. */
  function tokens(text) {
    var s = String(text || ''), out = [], last = 0, m;
    WORD_RE.lastIndex = 0;
    while ((m = WORD_RE.exec(s))) {
      if (m.index > last) out.push({ t: s.slice(last, m.index), p: true });
      var st = stress(m[0]);
      out.push({ t: m[0], syl: syllabify(m[0]), stress: st.index, reason: st.reason, loan: !!loan(m[0]) });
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
    var l = loan(word);
    if (l) { var li = variety === 'spain' && l.spain ? l.spain : l.ipa; return { text: li, last: li.slice(-1) }; }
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
      // u + final y (muy, cuy): the y is the peak, the u a glide [mwi]
      if (vs.length === 2 && vs[0].k === 'u' && vs[1].k === 'y' && !strong(vs[0])) peak = vs[1];
      var seenPeak = false, phones = '';
      sy.forEach(function (u) {
        var ui = us.indexOf(u), nx = us[ui + 1] || null, nextU = nx || ctx.next;
        var p = '';
        if (u.v) {
          var b = BASE[u.k] || (u.k === 'y' ? 'i' : u.k);
          if (u === peak) { p = b; seenPeak = true; }
          // word-initial hie-, hia-, hio- (hielo, hierba): the i hardens to [ʝ]
          else if (b === 'i' && ui === 1 && us[0].k === 'h' && !seenPeak) p = 'ʝ';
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
          // xc before e/i (excelente, excepto): the c already gives the s, so x is just [k]
          else if (k === 'x') p = X_AS_J[lo] ? 'x' : (nx && nx.k === 'c' && us[ui + 2] && FRONT.indexOf(us[ui + 2].k) >= 0 && !spain ? 'k' : 'ks');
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
      if (out[i].indexOf('ks') === 0 && /[aeiou]\u032F?$/.test(out[i - 1])) { out[i - 1] += 'k'; out[i] = out[i].slice(1); }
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
