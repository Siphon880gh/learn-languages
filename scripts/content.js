/**
 * Phrase-pack parser shared by scripts/build-data.mjs and the tests.
 * Format (content/*.txt):
 *   # scenario: <id>        then key: value lines (title, zh, blurb, notice, order)
 *   ## topic: <id>          then title, blurb
 *   > phrase: <id>          then en, yue, cmn, es, note, who (you|them), replies (comma list)
 *                           Notes by language: note (shared; no characters, no language names), note_yue, note_cmn,
 *                           note_es, and note_both (a Cantonese/Mandarin comparison, shown only when both are studied).
 *                           Topic and scenario blurbs split the same way (blurb, blurb_yue, blurb_cmn, blurb_es).
 *   es: <Spanish text>      no syllables: assets/spanish.js derives syllables, stress and IPA.
 *   @ dialogue: <id>        then title, then lines "- you: <English>" / "- them: <English>" followed by "  yue: ..." "  cmn: ..."
 *                           or "- you: =<phrase id>" to reuse a phrase from the same scenario (it links to that phrase)
 * Language lines: "<chars> | <syllables>" or "<chars> / <other script> | <syllables>".
 * yue is written in Traditional (the optional second form is Simplified); cmn in Simplified (second form is Traditional).
 */
'use strict';

var HAN = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\u{20000}-\u{2ffff}]/u;

function isHan(ch) { return HAN.test(ch); }

function parseLangLine(value) {
  var bar = value.lastIndexOf('|');
  if (bar < 0) return { error: 'missing "|" between characters and syllables' };
  var text = value.slice(0, bar).trim();
  var rom = value.slice(bar + 1).trim().split(/\s+/).filter(Boolean);
  var alt = null;
  var slash = text.indexOf(' / ');
  if (slash >= 0) { alt = text.slice(slash + 3).trim(); text = text.slice(0, slash).trim(); }
  return { text: text, alt: alt, rom: rom };
}

/** Split text into tokens, giving each Han character the next syllable. Returns { tokens, error }. */
function align(text, rom) {
  var chars = Array.from(text);
  var tokens = [], i = 0;
  chars.forEach(function (ch) {
    if (isHan(ch)) { tokens.push({ c: ch, r: rom[i] }); i++; }
    else tokens.push({ p: ch });
  });
  var han = tokens.filter(function (t) { return t.c; }).length;
  if (han !== rom.length) return { tokens: tokens, error: han + ' characters but ' + rom.length + ' syllables' };
  return { tokens: tokens, error: null };
}

function parse(source, fileName) {
  var lines = source.split(/\r?\n/);
  var scenarios = [], errors = [];
  var sc = null, topic = null, item = null, dline = null;
  function err(n, msg) { errors.push((fileName || 'content') + ':' + (n + 1) + ': ' + msg); }
  lines.forEach(function (raw, n) {
    var line = raw.replace(/\s+$/, '');
    if (!line.trim() || /^\s*\/\//.test(line)) return;
    var m;
    if ((m = /^# scenario:\s*(\S+)/.exec(line))) {
      sc = { id: m[1], title: '', zh: '', blurb: '', notice: '', order: scenarios.length + 1, topics: [] };
      scenarios.push(sc); topic = null; item = null; dline = null; return;
    }
    if ((m = /^## topic:\s*(\S+)/.exec(line))) {
      if (!sc) return err(n, 'topic before scenario');
      topic = { id: m[1], title: '', blurb: '', phrases: [], dialogues: [] };
      sc.topics.push(topic); item = null; dline = null; return;
    }
    if ((m = /^> phrase:\s*(\S+)/.exec(line))) {
      if (!topic) return err(n, 'phrase before topic');
      item = { kind: 'phrase', id: m[1], line: n + 1, en: '', note: '', who: 'you', replies: [], yue: null, cmn: null };
      topic.phrases.push(item); dline = null; return;
    }
    if ((m = /^@ dialogue:\s*(\S+)/.exec(line))) {
      if (!topic) return err(n, 'dialogue before topic');
      item = { kind: 'dialogue', id: m[1], line: n + 1, title: '', lines: [] };
      topic.dialogues.push(item); dline = null; return;
    }
    if ((m = /^- (you|them):\s*=(\S+)$/.exec(line))) {
      if (!item || item.kind !== 'dialogue') return err(n, 'dialogue line outside a dialogue');
      dline = { who: m[1], ref: m[2], en: '', yue: null, cmn: null, line: n + 1 };
      item.lines.push(dline); return;
    }
    if ((m = /^- (you|them):\s*(.+)$/.exec(line))) {
      if (!item || item.kind !== 'dialogue') return err(n, 'dialogue line outside a dialogue');
      dline = { who: m[1], en: m[2].trim(), yue: null, cmn: null, line: n + 1 };
      item.lines.push(dline); return;
    }
    if ((m = /^\s*([a-z_-]+):\s*(.*)$/.exec(line))) {
      var key = m[1], val = m[2].trim();
      var target = dline && /^\s/.test(line) ? dline : (item || topic || sc);
      if (!target) return err(n, 'key outside any block');
      if (key === 'yue' || key === 'cmn') {
        var L = parseLangLine(val);
        if (L.error) return err(n, L.error);
        var a = align(L.text, L.rom);
        if (a.error) err(n, key + ': ' + a.error);
        target[key] = { text: L.text, alt: L.alt, rom: L.rom, tokens: a.tokens };
        return;
      }
      if (key === 'es') { target.es = { text: val }; return; }
      if (key === 'replies') { target.replies = val.split(',').map(function (s) { return s.trim(); }).filter(Boolean); return; }
      if (key === 'order') { target.order = +val; return; }
      target[key] = val;
      return;
    }
    err(n, 'unrecognised line: ' + line);
  });
  return { scenarios: scenarios, errors: errors };
}

var NOTE_LANGS = ['yue', 'cmn', 'es'];
var NAMES = { yue: 'Cantonese', cmn: 'Mandarin', es: 'Spanish' };
var NEUTRAL_BAD = /Cantonese|Mandarin|[\u3400-\u9fff]|\bboth languages\b|side by side|Hong Kong|mainland|Taiwan|Macau/i;

/** The notes a learner studying `study` sees: the shared note, one per studied language, and the comparison when both
 * Chinese languages are studied. Returns [{ lang: null | id | 'both', text }]. */
function notesFor(p, study, prefix) {
  var k = prefix || 'note', out = [];
  if (p[k]) out.push({ lang: null, text: p[k] });
  NOTE_LANGS.forEach(function (l) { if (study.indexOf(l) >= 0 && p[k + '_' + l]) out.push({ lang: l, text: p[k + '_' + l] }); });
  if (p[k + '_both'] && study.indexOf('yue') >= 0 && study.indexOf('cmn') >= 0) out.push({ lang: 'both', text: p[k + '_both'] });
  return out;
}

/** Spanish line checks: paired ¿? and ¡!, and only letters Spanish uses. */
function checkEs(where, es, S) {
  var errs = [], t = es.text;
  if (!t) return [where + ': es: empty'];
  function count(ch) { return t.split(ch).length - 1; }
  if (count('¿') > count('?')) errs.push(where + ': es: "¿" without "?"');
  if (count('?') > count('¿')) errs.push(where + ': es: "?" without "¿"');
  if (count('¡') > count('!')) errs.push(where + ': es: "¡" without "!"');
  if (count('!') > count('¡')) errs.push(where + ': es: "!" without "¡"');
  var bad = S ? S.unknownLetters(t) : [];
  if (bad.length) errs.push(where + ': es: letters Spanish does not use: ' + bad.join(' '));
  return errs;
}

/** Structural checks across every scenario. Returns a list of error strings. */
function validate(scenarios, R, S) {
  S = S || require('../assets/spanish.js');
  var errors = [];
  var ids = {};
  scenarios.forEach(function (sc) {
    if (!sc.title) errors.push(sc.id + ': scenario has no title');
    sc.topics.forEach(function (t) {
      if (!t.title) errors.push(sc.id + '/' + t.id + ': topic has no title');
      t.phrases.forEach(function (p) {
        var key = sc.id + '/' + p.id;
        if (ids[key]) errors.push(key + ': duplicate phrase id');
        ids[key] = true;
        if (!p.en) errors.push(key + ': missing en');
        if (p.note && NEUTRAL_BAD.test(p.note)) errors.push(key + ': the shared note names a language or uses characters');
        ['yue', 'cmn'].forEach(function (l) { if (!notesFor(p, [l]).length) errors.push(key + ': no note for ' + NAMES[l]); });
        if (p.es) errors = errors.concat(checkEs(key, p.es, S));
        ['yue', 'cmn'].forEach(function (lang) {
          if (!p[lang]) { errors.push(key + ': missing ' + lang); return; }
          p[lang].rom.forEach(function (s) { if (R && !R.parse(lang, s)) errors.push(key + ': invalid ' + lang + ' syllable "' + s + '"'); });
        });
      });
      t.dialogues.forEach(function (d) {
        if (!d.title) errors.push(sc.id + '/' + d.id + ': dialogue has no title');
        if (d.lines.length < 3) errors.push(sc.id + '/' + d.id + ': a dialogue needs at least 3 lines');
        d.lines.forEach(function (l) {
          if (l.ref) return;
          if (l.es) errors = errors.concat(checkEs(sc.id + '/' + d.id + ' line ' + l.line, l.es, S));
          ['yue', 'cmn'].forEach(function (lang) {
            if (!l[lang]) { errors.push(sc.id + '/' + d.id + ' line ' + l.line + ': missing ' + lang); return; }
            l[lang].rom.forEach(function (s) { if (R && !R.parse(lang, s)) errors.push(sc.id + '/' + d.id + ': invalid ' + lang + ' syllable "' + s + '"'); });
          });
        });
      });
    });
    sc.topics.forEach(function (t) {
      t.phrases.forEach(function (p) {
        p.replies.forEach(function (r) { if (!ids[sc.id + '/' + r]) errors.push(sc.id + '/' + p.id + ': reply "' + r + '" not found'); });
      });
      t.dialogues.forEach(function (d) {
        d.lines.forEach(function (l) { if (l.ref && !ids[sc.id + '/' + l.ref]) errors.push(sc.id + '/' + d.id + ' line ' + l.line + ': phrase "' + l.ref + '" not found'); });
      });
    });
  });
  return errors;
}

module.exports = { parse: parse, validate: validate, align: align, isHan: isHan, parseLangLine: parseLangLine, notesFor: notesFor, checkEs: checkEs };
