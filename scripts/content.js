/**
 * Phrase-pack parser shared by scripts/build-data.mjs and the tests.
 *
 * Content lives in two places (see AGENTS.md):
 *   context/*.txt            the language-neutral source: scenarios, topics, phrases (English intent) and conversations.
 *   languages/<id>/*.txt     what one language adds on top, keyed by the same ids: its line and its notes.
 *                            yue = Cantonese, cmn = Mandarin, es = Spanish, zh = shared by Cantonese and Mandarin
 *                            (the Chinese scenario name and Cantonese–Mandarin comparison notes).
 * A language file has the same name as its context file (languages/es/1-family.txt goes with context/1-family.txt).
 *
 * Context format:
 *   # scenario: <id>        then key: value lines (title, blurb, notice, order)
 *   ## topic: <id>          then title, blurb
 *   > phrase: <id>          then en, note (shared; no characters, no language names), who (you|them), replies (comma list)
 *   @ dialogue: <id>        then title, blurb, then lines "- you: <English>" / "- them: <English>",
 *                           or "- you: =<phrase id>" to reuse a phrase from the same scenario (it links to that phrase)
 *
 * Language format: the same headers (# scenario, ## topic, > phrase, @ dialogue) to say where a key goes, and
 * "- line <n>" (1-based) for a conversation line written out in the dialogue. Keys a language may set:
 *   yue:  yue, note_yue, blurb_yue, title_yue     "<Traditional> [/ <Simplified>] | <Jyutping>"
 *   cmn:  cmn, note_cmn, blurb_cmn, title_cmn     "<Simplified> [/ <Traditional>] | <Pinyin with numbers>"
 *   es:   es, en_es, note_es, blurb_es, title_es  es: plain Spanish; assets/spanish.js derives syllables, stress, IPA.
 *                                                 en_es: the English of the Spanish line where it differs from en.
 *   zh:   zh (scenario name in characters), blurb_zh (shown when Cantonese or Mandarin is studied), note_both,
 *         blurb_both (Cantonese–Mandarin comparisons, shown only when both are studied)
 * The build fails if a context file sets a language key, a language file sets another language's key,
 * or a language file names an id the context does not have.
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

/** Which folder owns a key: 'yue' | 'cmn' | 'es' | 'zh', or null for the context. */
function owner(key) {
  if (key === 'yue' || key === 'cmn' || key === 'es') return key;
  if (key === 'zh' || key === 'blurb_zh' || /_both$/.test(key)) return 'zh';
  if (key === 'en_es') return 'es';
  var m = /^[a-z]+_(yue|cmn|es)$/.exec(key);
  return m ? m[1] : null;
}

/** Set one key on a parsed object, the way the build expects it (language lines become text, alt, rom, tokens). */
function setKey(target, key, val, err) {
  if (key === 'yue' || key === 'cmn') {
    var L = parseLangLine(val);
    if (L.error) return err(L.error);
    var a = align(L.text, L.rom);
    if (a.error) err(key + ': ' + a.error);
    target[key] = { text: L.text, alt: L.alt, rom: L.rom, tokens: a.tokens };
    return;
  }
  if (key === 'es') { target.es = { text: val }; return; }
  if (key === 'replies') { target.replies = val.split(',').map(function (s) { return s.trim(); }).filter(Boolean); return; }
  if (key === 'order') { target.order = +val; return; }
  target[key] = val;
}

function parse(source, fileName, opts) {
  var context = !!(opts && opts.context);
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
      if (context && owner(key)) return err(n, '"' + key + '" belongs in languages/' + owner(key) + '/, not the context');
      setKey(target, key, val, function (msg) { err(n, msg); });
      return;
    }
    err(n, 'unrecognised line: ' + line);
  });
  return { scenarios: scenarios, errors: errors };
}

/**
 * Lay one language file over the parsed context. Returns a list of errors.
 * scenarios: from parse(..., { context: true }); lang: the folder name (yue, cmn, es, zh).
 */
function overlay(scenarios, source, fileName, lang) {
  var errors = [];
  var sc = null, topic = null, item = null, dline = null;
  function err(n, msg) { errors.push('languages/' + lang + '/' + (fileName || '?') + ':' + (n + 1) + ': ' + msg); }
  function find(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; }
  source.split(/\r?\n/).forEach(function (raw, n) {
    var line = raw.replace(/\s+$/, '');
    if (!line.trim() || /^\s*\/\//.test(line)) return;
    var m;
    if ((m = /^# scenario:\s*(\S+)/.exec(line))) {
      sc = find(scenarios, m[1]); topic = null; item = null; dline = null;
      if (!sc) err(n, 'scenario "' + m[1] + '" is not in the context');
      return;
    }
    if ((m = /^## topic:\s*(\S+)/.exec(line))) {
      topic = sc ? find(sc.topics, m[1]) : null; item = null; dline = null;
      if (!topic) err(n, 'topic "' + m[1] + '" is not in the context');
      return;
    }
    if ((m = /^> phrase:\s*(\S+)/.exec(line))) {
      item = topic ? find(topic.phrases, m[1]) : null; dline = null;
      if (!item) err(n, 'phrase "' + m[1] + '" is not in the context');
      return;
    }
    if ((m = /^@ dialogue:\s*(\S+)/.exec(line))) {
      item = topic ? find(topic.dialogues, m[1]) : null; dline = null;
      if (!item) err(n, 'dialogue "' + m[1] + '" is not in the context');
      return;
    }
    if ((m = /^- line\s+(\d+)$/.exec(line))) {
      dline = item && item.kind === 'dialogue' ? item.lines[+m[1] - 1] : null;
      if (!dline) err(n, 'no conversation line ' + m[1] + ' here');
      return;
    }
    if ((m = /^\s*([a-z_-]+):\s*(.*)$/.exec(line))) {
      var key = m[1], val = m[2].trim();
      if (owner(key) !== lang) return err(n, '"' + key + '" does not belong in languages/' + lang + '/');
      var target = dline && /^\s/.test(line) ? dline : (item || topic || sc);
      if (!target) return; // the missing header was already reported
      setKey(target, key, val, function (msg) { err(n, msg); });
      return;
    }
    err(n, 'unrecognised line: ' + line);
  });
  return errors;
}

/**
 * Read context/*.txt and every languages/<id>/*.txt under root. Returns { scenarios, errors }.
 * fs and path are passed in so the browser never needs this file.
 */
function load(root, fs, path) {
  var errors = [], scenarios = [];
  var cdir = path.join(root, 'context');
  var files = fs.readdirSync(cdir).filter(function (f) { return /\.txt$/.test(f); }).sort();
  files.forEach(function (f) {
    var r = parse(fs.readFileSync(path.join(cdir, f), 'utf8'), 'context/' + f, { context: true });
    scenarios = scenarios.concat(r.scenarios);
    errors = errors.concat(r.errors);
  });
  var ldir = path.join(root, 'languages');
  fs.readdirSync(ldir).filter(function (l) { return fs.statSync(path.join(ldir, l)).isDirectory(); }).sort().forEach(function (lang) {
    if (['yue', 'cmn', 'es', 'zh'].indexOf(lang) < 0) { errors.push('languages/' + lang + '/: unknown language folder'); return; }
    fs.readdirSync(path.join(ldir, lang)).filter(function (f) { return /\.txt$/.test(f); }).sort().forEach(function (f) {
      if (files.indexOf(f) < 0) errors.push('languages/' + lang + '/' + f + ': no matching context/' + f);
      errors = errors.concat(overlay(scenarios, fs.readFileSync(path.join(ldir, lang, f), 'utf8'), f, lang));
    });
  });
  return { scenarios: scenarios, errors: errors };
}

var NOTE_LANGS = ['yue', 'cmn', 'es'];
var NAMES = { yue: 'Cantonese', cmn: 'Mandarin', es: 'Spanish' };
var NEUTRAL_BAD = /Cantonese|Mandarin|Chinese|Spanish|[\u3400-\u9fff]|\bboth languages\b|side by side|Hong Kong|mainland|Taiwan|Macau/i;

/** The notes a learner studying `study` sees: the shared note, one per studied language, and the comparison when both
 * Chinese languages are studied. Returns [{ lang: null | id | 'both', text }]. */
function notesFor(p, study, prefix) {
  var k = prefix || 'note', out = [];
  if (p[k]) out.push({ lang: null, text: p[k] });
  if (p[k + '_zh'] && (study.indexOf('yue') >= 0 || study.indexOf('cmn') >= 0)) out.push({ lang: 'zh', text: p[k + '_zh'] });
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
  // The context is the language-neutral source: its blurbs and notes may not name a language or use characters.
  function neutral(where, text) { if (text && NEUTRAL_BAD.test(text)) errors.push(where + ': the shared blurb names a language or uses characters (use blurb_zh, blurb_yue, blurb_cmn or blurb_es)'); }
  scenarios.forEach(function (sc) {
    if (!sc.title) errors.push(sc.id + ': scenario has no title');
    neutral(sc.id, sc.blurb);
    sc.topics.forEach(function (t) { neutral(sc.id + '/' + t.id, t.blurb); t.dialogues.forEach(function (d) { neutral(sc.id + '/' + d.id, d.blurb); }); });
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

module.exports = { parse: parse, overlay: overlay, load: load, owner: owner, validate: validate, align: align, isHan: isHan, parseLangLine: parseLangLine, notesFor: notesFor, checkEs: checkEs };
