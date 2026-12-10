/* Learn Languages — the one language registry. Views loop over the languages the learner studies; nothing else
 * hard-codes a language list. ES5, UMD: window.Languages in the browser, module.exports in Node tests. */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Languages = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* script: 'han' (characters with per-character romanization rows) or 'latin'. tones: has lexical tones. */
  var LANGS = [
    { id: 'yue', name: 'Cantonese', native: '粵語', short: '粵', family: 'zh', script: 'han', tones: true,
      voices: ['zh-hk', 'yue'], ttsLang: 'zh-HK', htmlLang: { trad: 'zh-HK', simp: 'zh-Hans-HK' } },
    { id: 'cmn', name: 'Mandarin', native: '普通话', short: '普', family: 'zh', script: 'han', tones: true,
      voices: ['zh-cn', 'cmn', 'zh-tw'], ttsLang: 'zh-CN', htmlLang: { trad: 'zh-TW', simp: 'zh-CN' } },
    /* Spanish: Latin script, no tones; voices and lang tag follow the chosen variety (Latin America or Spain). */
    { id: 'es', name: 'Spanish', native: 'Español', short: 'Es', family: 'es', script: 'latin', tones: false,
      voices: ['es-mx', 'es-us', 'es-419', 'es'], voicesSpain: ['es-es', 'es'], ttsLang: 'es-MX', ttsLangSpain: 'es-ES',
      htmlLang: { latam: 'es-419', spain: 'es-ES' } }
  ];
  var DEFAULT_STUDY = ['yue', 'cmn'];

  function ids() { return LANGS.map(function (l) { return l.id; }); }
  function byId(id) {
    for (var i = 0; i < LANGS.length; i++) if (LANGS[i].id === id) return LANGS[i];
    return null;
  }

  /* Known ids, each once, in registry order; null when nothing valid is left. */
  function normalize(list) {
    if (!list || typeof list !== 'object' || typeof list.length !== 'number') return null;
    var out = ids().filter(function (id) { return list.indexOf(id) >= 0; });
    return out.length ? out : null;
  }
  function fromParam(str) {
    if (typeof str !== 'string') return null;
    return normalize(str.toLowerCase().split(',').map(function (s) { return s.trim(); }));
  }
  function toParam(list) { return (normalize(list) || DEFAULT_STUDY).join(','); }

  function label(list) { return (normalize(list) || []).map(function (id) { return byId(id).name; }).join(' + '); }
  function shortLabel(list) { return (normalize(list) || []).map(function (id) { return byId(id).short; }).join(' · '); }

  /* One preset per language, then the combinations people pick most. */
  function presets() {
    var out = LANGS.map(function (l) { return { id: l.id, langs: [l.id] }; });
    out.push({ id: 'yue+cmn', langs: ['yue', 'cmn'] });
    return out.map(function (p) { p.label = label(p.langs); return p; });
  }

  /* Phrase packs write "Cantonese / Mandarin" in English where the line names the language being spoken.
   * Show only the studied languages there ("Your Mandarin is really good!"). */
  var LANG_SLOT = /Cantonese \/ Mandarin/g;
  function localizeEn(text, study) {
    var names = (normalize(study) || DEFAULT_STUDY).map(function (id) { return byId(id).name; });
    var st = normalize(study) || DEFAULT_STUDY;
    var out = String(text || '').replace(LANG_SLOT, names.join(' / '));
    // The family name 陳 / 陈 is Chan in Hong Kong and Chen in pinyin: a Mandarin learner without Cantonese meets Mr Chen.
    if (st.indexOf('cmn') >= 0 && st.indexOf('yue') < 0) out = out.replace(/\bMr Chan\b/g, 'Mr Chen');
    return out;
  }

  /* Notes split by language: the shared note, one per studied language, and the Cantonese/Mandarin comparison
   * (note_both) only when both are studied. Same rule as scripts/content.js notesFor. */
  function notesFor(p, study, key) {
    var k = key || 'note', st = normalize(study) || [], out = [];
    // The shared phrase note is about the Chinese lines; a shared blurb is about the setting, so it shows for everyone.
    if (p[k] && (k !== 'note' || st.some(function (id) { return byId(id).family === 'zh'; }))) out.push({ lang: null, text: p[k] });
    // blurb_zh: detail for anyone studying Cantonese or Mandarin (Chinese customs the neutral blurb leaves out)
    if (p[k + '_zh'] && st.some(function (id) { return byId(id).family === 'zh'; })) out.push({ lang: 'zh', text: p[k + '_zh'] });
    LANGS.forEach(function (l) { if (st.indexOf(l.id) >= 0 && p[k + '_' + l.id]) out.push({ lang: l.id, text: p[k + '_' + l.id] }); });
    if (p[k + '_both'] && st.indexOf('yue') >= 0 && st.indexOf('cmn') >= 0) out.push({ lang: 'both', text: p[k + '_both'] });
    return out;
  }
  /* A blurb_es replaces the shared blurb when no Chinese language is studied (the shared one may speak of Chinese customs). */
  function blurbFor(o, study) {
    if (o && o.blurb_es && !hasChinese(study)) return o.blurb_es;
    return notesFor(o, study, 'blurb').map(function (n) { return n.text; }).join(' ');
  }

  function hasChinese(study) {
    return (normalize(study) || []).some(function (id) { return byId(id).family === 'zh'; });
  }
  /* The English for a line: en_es (written for Spanish) when no Chinese language is studied, else en with the slot filled. */
  function enFor(p, study) {
    if (p.en_es && !hasChinese(study)) return p.en_es;
    return localizeEn(p.en, study);
  }

  function others(lang, study) { return (normalize(study) || []).filter(function (id) { return id !== lang; }); }

  return { LANGS: LANGS, DEFAULT_STUDY: DEFAULT_STUDY, ids: ids, byId: byId, normalize: normalize, fromParam: fromParam,
    toParam: toParam, label: label, shortLabel: shortLabel, presets: presets, others: others, localizeEn: localizeEn,
    notesFor: notesFor, blurbFor: blurbFor, hasChinese: hasChinese, enFor: enFor };
});
